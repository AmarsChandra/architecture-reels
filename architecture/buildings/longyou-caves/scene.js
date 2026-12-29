// Longyou Caves, Zhejiang — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: a siltstone hill (top y = 38) is shown as a cutaway with its section face on the plane z = 0, looking out over
// a river valley (ground y = -2, z > 0). The carved hall sits inside: x -15..15, floor y = 0, ceiling y = 31, back wall z = -28.
// Three pillars carry the roof; the entrance opening cuts the roof at x 3..15, z -28..-16 and a rock stair climbs the right wall.
import { instBoxes, instGeo, canvasTex, withFollow, placeHud, local, headPivot, tbox } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, sun, hemi } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f4f7a, 0x8a3b4a, 0xd9a441, 0x3f6e5a, 0xe8e2d4, 0x6a4f8a, 0xc06a3a, 0x30343a];
  const WORK = [0x5a6f8a, 0x7a5a3a, 0x4a5a4a, 0x8a7a5a, 0x3a4a6a];

  const VY = -2, HT = 38, CEIL = 31, HX = 15, ZB = -28;
  const OPX = [3, 15], OPZ = [-28, -16];
  const PIL = [[-7, -9], [7, -9], [-5, -21]];
  const PRESENT = T0(11);
  const occ = [];

  // ---------------- textures + materials ----------------
  const R0 = rng(77);
  const sectionTex = canvasTex(256, 256, (g, w, h) => {
    const cols = ['#b5654a', '#a85a44', '#c47a58', '#9c5245', '#b86d52', '#a4604c', '#c98a66', '#94503f'];
    let y = 0, k = 0; while (y < h) { const t = 10 + Math.floor(R0() * 26); g.fillStyle = cols[k++ % cols.length]; g.fillRect(0, y, w, t); g.fillStyle = 'rgba(60,25,20,0.35)'; g.fillRect(0, y, w, 2); y += t; }
    for (let i = 0; i < 500; i++) { g.fillStyle = R0() > 0.5 ? 'rgba(255,220,190,0.18)' : 'rgba(70,30,20,0.2)'; g.fillRect(R0() * w, R0() * h, 2 + R0() * 6, 1 + R0() * 2); }
  });
  const roughTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a5540'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = R0() * w, y = R0() * h, r = 8 + R0() * 18; g.fillStyle = R0() > 0.5 ? 'rgba(70,30,20,0.18)' : 'rgba(220,160,120,0.16)'; g.beginPath(); g.ellipse(x, y, r, r * 0.5, R0() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++) { const x = R0() * w, y = R0() * h, a = R0() * 6.28, l = 3 + R0() * 6; g.strokeStyle = R0() > 0.4 ? 'rgba(55,22,15,0.55)' : 'rgba(235,180,140,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let y = 0; y < h; y += 26) { g.fillStyle = 'rgba(60,25,18,0.3)'; g.fillRect(0, y + R0() * 6, w, 2); }
  });
  // chisel finish: 4 bands per 2.4 m tile, each band 0.6 m, strokes at 60 degrees to the band
  const stripeTex = canvasTex(256, 256, (g, w, h) => {
    const bh = h / 4;
    for (let b = 0; b < 4; b++) {
      const y0 = b * bh; g.fillStyle = b % 2 ? '#a9654a' : '#9f5d44'; g.fillRect(0, y0, w, bh);
      g.save(); g.beginPath(); g.rect(0, y0 + 2, w, bh - 4); g.clip();
      const dx = bh / Math.tan(Math.PI / 3), dir = b % 2 ? 1 : 1;
      for (let x = -bh; x < w + bh; x += 8) { g.strokeStyle = 'rgba(50,20,14,0.8)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y0 + bh); g.lineTo(x + dx * dir, y0); g.stroke();
        g.strokeStyle = 'rgba(240,190,150,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 2, y0 + bh); g.lineTo(x + 2 + dx * dir, y0); g.stroke(); }
      g.restore(); g.fillStyle = 'rgba(40,15,10,0.9)'; g.fillRect(0, y0, w, 4);
    }
  });
  const grassTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8fbf62'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = R0() > 0.5 ? 'rgba(60,110,40,0.25)' : 'rgba(200,230,140,0.25)'; g.fillRect(R0() * w, R0() * h, 3, 3); }
  });
  const sectionM = new THREE.MeshStandardMaterial({ map: sectionTex, roughness: 0.9 });
  const roughM = new THREE.MeshStandardMaterial({ map: roughTex, roughness: 0.95 });
  const floorTex = roughTex.clone(); floorTex.needsUpdate = true;
  const floorM = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95, color: 0xf0e0d0 });
  const stripeM = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.9 });
  const pilTex = stripeTex.clone(); pilTex.needsUpdate = true; pilTex.repeat.set(1 / 2.4, 1 / 2.4);
  const pilStripeM = new THREE.MeshStandardMaterial({ map: pilTex, roughness: 0.9 });
  const pilRoughTex = roughTex.clone(); pilRoughTex.needsUpdate = true; pilRoughTex.repeat.set(1 / 6, 1 / 6);
  const pilRoughM = new THREE.MeshStandardMaterial({ map: pilRoughTex, roughness: 0.95 });
  const grassM = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
  const waterM = new THREE.MeshStandardMaterial({ color: 0x4f8f9a, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.88 });
  const pondM = new THREE.MeshStandardMaterial({ color: 0x5e9fae, roughness: 0.2, metalness: 0.1 });

  // ---------------- valley: ground, river, fields, road, distant hills ----------------
  const flat = (w, d, x, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  flat(5000, 5000, 0, VY - 0.02, 0, kit.mat(0x9cc77a));
  flat(1200, 26, 0, VY + 0.01, 92, kit.mat(0x5fa3bf, { roughness: 0.3 }));                // Qu river
  flat(1200, 7, 0, VY + 0.02, 48, kit.mat(0x6b6e72));                                     // valley road
  { const L = []; for (let x = -600; x < 600; x += 7) L.push({ p: [x, VY + 0.05, 48], s: [3, 0.02, 0.2] }); instBoxes(scene, kit.mat(0xf2f0e8), L, false); }
  { const r = rng(12), greens = [0x7fb85a, 0xa6cf6a, 0x6aa84f, 0xc2d982, 0x8cc06a]; const lists = greens.map(() => []);
    for (let x = -300; x < 300; x += 14) for (let z = 4; z < 250; z += 12) { if (z > 44 && z < 53) continue; if (z > 78 && z < 106) continue; lists[Math.floor(r() * 5)].push({ p: [x + 7, VY + 0.04, z + 6], s: [13, 0.08, 11] }); }
    lists.forEach((l, k) => instBoxes(scene, kit.mat(greens[k]), l, false));
    const B = []; for (let x = -300; x < 300; x += 14) for (let z = 4; z < 250; z += 12) { if (z > 44 && z < 53) continue; if (z > 78 && z < 106) continue; B.push({ p: [x, VY + 0.1, z + 6], s: [0.5, 0.25, 11] }); } instBoxes(scene, kit.mat(0x7a6a4a), B, false); }
  { const r = rng(21); const geo = new THREE.IcosahedronGeometry(1, 1); const L = [];
    for (let k = 0; k < 26; k++) { const a = -1.4 + k * 0.11; const d = 520 + r() * 200; L.push({ p: [Math.sin(a) * d, VY - 20, Math.cos(a) * d + 100], s: [90 + r() * 80, 60 + r() * 70, 90 + r() * 60] }); }
    for (let k = 0; k < 14; k++) L.push({ p: [(k % 2 ? 1 : -1) * (260 + r() * 140), VY - 15, -200 - k * 40], s: [90, 50 + r() * 50, 90] });
    instGeo(scene, geo, kit.mat(0x7aa866), L, false); }
  // trees along the river and fields
  { const r = rng(5); for (let k = 0; k < 46; k++) { const x = -260 + k * 11.5 + r() * 4; if (Math.abs(x) < 30) continue; kit.tree(scene, [x, VY, 74 + r() * 3], 1.6 + r() * 0.6); }
    for (let k = 0; k < 20; k++) { const x = (k % 2 ? 1 : -1) * (28 + r() * 200); kit.tree(scene, [x, VY, 8 + r() * 30], 1.5 + r() * 0.8); } }

  // hilltop trees (kept clear of the opening, the ponds and the village lane)
  const hillTrees = []; { const r = rng(17); for (let k = 0; k < 400 && hillTrees.length < 60; k++) { const x = -150 + r() * 300, z = -170 + r() * 166;
      if (x > -22 && x < 60 && z > -40) continue; if (Math.abs(z + 46) < 5) continue; if (hillTrees.some(q => Math.abs(q[0] - x) < 9 && Math.abs(q[1] - z) < 9)) continue; hillTrees.push([x, z]); }
    hillTrees.forEach(([x, z], k) => kit.tree(scene, [x, HT, z], 1.6 + (k % 4) * 0.3));
    for (let x = -150; x < 150; x += 9) { if (x > -24 && x < 24) continue; kit.tree(scene, [x + (x * 7 % 3), HT, -3 - (Math.abs(x) % 4)], 1.3 + (Math.abs(x) % 3) * 0.25); } }

  // ---------------- the hill (cutaway) ----------------
  // faces: [px, nx, py, ny, pz, nz]
  const hillL = tbox(scene, [-160, VY, -180], [-HX, HT, 0], [roughM, roughM, grassM, roughM, sectionM, roughM], 8); occ.push(hillL);
  const hillR = tbox(scene, [HX, VY, -180], [160, HT, 0], [roughM, roughM, grassM, roughM, sectionM, roughM], 8); occ.push(hillR);
  const hillB = tbox(scene, [-HX, VY, -180], [HX, HT, ZB], [roughM, roughM, grassM, roughM, roughM, roughM], 8); occ.push(hillB);
  const hillF = tbox(scene, [-HX, VY, ZB], [HX, 0, 0], [roughM, roughM, floorM, roughM, sectionM, roughM], 8);
  const roofMats = [roughM, roughM, grassM, roughM, sectionM, roughM];
  const roofMain = tbox(scene, [-HX, CEIL, OPZ[1]], [HX, HT, 0], roofMats, 8, [24, 1, 12]); occ.push(roofMain);
  const roofBack = tbox(scene, [-HX, CEIL, ZB], [OPX[0], HT, OPZ[1]], roofMats, 8); occ.push(roofBack);
  const plug = tbox(scene, [OPX[0], CEIL, ZB], [OPX[1], HT, OPZ[1]], roofMats, 8);
  // opening shaft walls get rough rock; rim stones around the opening
  { const L = []; for (let x = OPX[0]; x <= OPX[1]; x += 1.5) { L.push({ p: [x, HT + 0.2, OPZ[1] + 0.5], s: [1.3, 0.5, 0.9] }); L.push({ p: [x, HT + 0.2, ZB - 0.5], s: [1.3, 0.5, 0.9] }); }
    for (let z = ZB; z <= OPZ[1]; z += 1.5) { L.push({ p: [OPX[0] - 0.5, HT + 0.2, z], s: [0.9, 0.5, 1.3] }); L.push({ p: [OPX[1] + 0.5, HT + 0.2, z], s: [0.9, 0.5, 1.3] }); }
    instBoxes(scene, kit.mat(0x9a8a78), L, false); }
  // roof sag (vertex displacement)
  const rp = roofMain.geometry.attributes.position, rp0 = rp.array.slice();
  const setSag = s => { for (let i = 0; i < rp.count; i++) { const x = rp0[i * 3] + roofMain.position.x, z = rp0[i * 3 + 2] + roofMain.position.z; const f = Math.sin(Math.PI * clamp((x + HX) / (2 * HX))) * (0.75 + 0.25 * Math.sin(Math.PI * clamp(-z / 16))); rp.array[i * 3 + 1] = rp0[i * 3 + 1] - s * f; } rp.needsUpdate = true; roofMain.geometry.computeVertexNormals(); };
  // cracks + falling chunks under the sagging roof
  const cracks = []; for (let k = 0; k < 7; k++) { const m = kit.box(scene, [0.25, 0.05, 6 + (k % 3) * 2], 0x3a1d14, [-9 + k * 3, CEIL - 0.1, -6 - (k % 2) * 4], { center: true }); m.rotation.y = 0.5 * Math.sin(k * 2.3); m.visible = false; cracks.push(m); }
  const chunks = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + (k % 3) * 0.35, 0), roughM); m.castShadow = true; scene.add(m); m.visible = false; chunks.push({ m, x: -10 + (k * 7.3) % 20, z: -3 - (k * 5.1) % 12, d: (k % 5) * 0.18 }); }

  // pillars: slim shafts whose tops flare out like a fish tail into the ceiling
  const pilShape = new THREE.Shape(); { const b = 1.6, t = 4.6, yF = 23.5;
    pilShape.moveTo(-b, 0); pilShape.lineTo(b, 0); pilShape.lineTo(b, yF); pilShape.quadraticCurveTo(b + 0.3, CEIL - 2.5, t, CEIL + 0.3); pilShape.lineTo(-t, CEIL + 0.3); pilShape.quadraticCurveTo(-b - 0.3, CEIL - 2.5, -b, yF); pilShape.lineTo(-b, 0); }
  const pilGeo = new THREE.ExtrudeGeometry(pilShape, { depth: 3.2, bevelEnabled: false }); pilGeo.translate(0, 0, -1.6);
  const pillars = PIL.map(([x, z], i) => { const m = new THREE.Mesh(pilGeo, pilRoughM); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; scene.add(m); occ.push(m); return m; });

  // fill rock: the hill before you carve it (instanced blocks)
  const NX = 12, NY = 12, NZ = 11, BW = 2 * HX / NX, BH = CEIL / NY, BD = -ZB / NZ;
  const fillList = [];
  for (let ix = 0; ix < NX; ix++) for (let iy = 0; iy < NY; iy++) for (let iz = 0; iz < NZ; iz++) {
    const x = -HX + (ix + 0.5) * BW, y = (iy + 0.5) * BH, z = -(iz + 0.5) * BD;
    let tr;
    const cx = Math.abs(x) / HX;
    if (iz === 0 && cx < 0.45 && iy < 7) tr = 1.0 + cx * 2.4 + iy * 0.22 + (ix * 7 + iy * 3) % 5 * 0.05;   // first bite during the hook
    else tr = T0(1) + 0.2 + iz * 0.24 + cx * 0.5 + (iy / NY) * 0.4 + ((ix * 13 + iy * 7 + iz * 5) % 9) * 0.03;
    fillList.push({ x, y, z, tr });
  }
  const fill = new THREE.InstancedMesh(new THREE.BoxGeometry(BW * 0.995, BH * 0.995, BD * 0.995), roughM, fillList.length);
  fill.castShadow = true; fill.receiveShadow = true; fill.frustumCulled = false; scene.add(fill);
  { const c = new THREE.Color(); fillList.forEach((o, i) => { c.setHSL(0.04, 0.42, 0.62 + ((i * 37) % 11) * 0.012); fill.setColorAt(i, c); }); }
  // front face of the fill shows the section texture: a thin skin of quads in front of the first layer
  const skinGeo = new THREE.PlaneGeometry(BW, BH);
  const skins = fillList.map((o, i) => o.z > -BD ? i : -1).filter(i => i >= 0);
  const skin = new THREE.InstancedMesh(skinGeo, sectionM, skins.length); skin.frustumCulled = false; skin.receiveShadow = true; scene.add(skin);
  const _o = new THREE.Object3D();
  let fillDone = false;
  const setFill = t => {
    fillList.forEach((o, i) => { const k = clamp((t - o.tr) / 0.55); const kk = ease.in(k);
      _o.position.set(o.x + kk * Math.sign(o.x) * 1.5, o.y - kk * (o.y + 1) * 0.7 + Math.sin(k * Math.PI) * 1.2, o.z + kk * 9);
      _o.rotation.set(kk * 1.6, kk * 0.8, 0); _o.scale.setScalar(k >= 1 ? 0.0001 : 1 - 0.6 * kk); _o.updateMatrix(); fill.setMatrixAt(i, _o.matrix); });
    fill.instanceMatrix.needsUpdate = true;
    skins.forEach((fi, j) => { const o = fillList[fi]; const k = clamp((t - o.tr) / 0.55); _o.position.set(o.x, o.y, 0.03); _o.rotation.set(0, 0, 0); _o.scale.setScalar(k > 0 ? 0.0001 : 1); _o.updateMatrix(); skin.setMatrixAt(j, _o.matrix); });
    skin.instanceMatrix.needsUpdate = true;
  };
  // flying chips
  const chipM = kit.mat(0xc98a66);
  const chips = []; for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.22 + (k % 4) * 0.08, 0), chipM); m.castShadow = false; scene.add(m); m.visible = false; chips.push({ m, ph: (k * 0.137) % 1, a: k * 2.39, sp: 0.8 + (k % 5) * 0.12 }); }

  // ---------------- people: ancient workers ----------------
  const hat = (p, c = 0xd8c08a) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 10), kit.mat(c)); h.position.y = 1.78; p.add(h); return h; };
  const mkWorker = (pos, col, hammer = true) => {
    const p = local(kit, scene, pos, col, 1); hat(p);
    let arm = null; if (hammer) { arm = new THREE.Group(); arm.position.set(0.18, 1.2, 0.1); p.add(arm); kit.box(arm, [0.06, 0.06, 0.62], 0x6a4a2a, [0, 0, 0.3], { center: true }); kit.box(arm, [0.16, 0.16, 0.24], 0x5a5f66, [0, 0, 0.6], { center: true }); }
    return { p, arm };
  };
  const faceWorkers = [[-3.5, 0, 2.6], [-0.8, 0, 2.2], [1.8, 0, 2.7], [4.4, 0, 2.3], [-6.2, 0, 3.4], [6.6, 0, 3.0]].map(([x, y, z], k) => ({ ...mkWorker([x, VY, z], WORK[k % 5]), x, z, ph: k * 0.7 }));
  faceWorkers.forEach(w => { w.p.rotation.y = Math.PI; });
  // dressers along the walls (S9-S10) on light pole scaffolds
  const woodM = kit.mat(0x8a6a42);
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  for (const x of [-12, -6, 0, 6]) { kit.rod(scaff, [x, 0, ZB + 1.4], [x, 14, ZB + 1.4], 0.1, 0, { material: woodM }); kit.rod(scaff, [x, 0, ZB + 2.6], [x, 14, ZB + 2.6], 0.1, 0, { material: woodM }); }
  for (const y of [4.5, 9, 13.5]) kit.box(scaff, [19, 0.15, 1.5], 0, [-3, y, ZB + 2], { material: woodM });
  const dressers = [[-10, 0], [-4.5, 4.6], [1, 9.1], [-8, 9.1], [3.5, 0], [-1, 13.6]].map(([x, y], k) => { const w = mkWorker([x, y, ZB + 2], WORK[(k + 2) % 5]); w.p.rotation.y = Math.PI; return { ...w, x, y, ph: k * 0.9 }; });
  // lamp worker (S5)
  const lampW = mkWorker([2, 0, -12], WORK[1]); lampW.p.rotation.y = Math.PI * 0.85;
  const lampM = new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffb040, emissiveIntensity: 2 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampM); lamp.position.set(-0.3, 1.05, 0.3); lampW.p.add(lamp);
  const lampL = new THREE.PointLight(0xffb870, 0, 26, 1.4); lampL.position.set(1.6, 1.6, -11.6); scene.add(lampL);

  // stair cut into the right wall
  const STEPS = 42, stepList = [];
  for (let k = 0; k < STEPS; k++) stepList.push({ y: (k + 1) * 0.91, z: -1 - k * 0.55 });
  const stepGeo = new THREE.BoxGeometry(2.2, 1, 0.62);
  const steps = new THREE.InstancedMesh(stepGeo, roughM, STEPS); steps.castShadow = true; steps.receiveShadow = true; steps.frustumCulled = false; scene.add(steps);
  const setSteps = (t, t0) => { stepList.forEach((s, k) => { const u = t0 == null ? 1 : prog(t, t0 + k * 0.045, 0.3, ease.back); _o.position.set(HX - 1.1, (s.y) / 2, s.z); _o.rotation.set(0, 0, 0); _o.scale.set(1, Math.max(0.001, s.y * u), 1); _o.updateMatrix(); steps.setMatrixAt(k, _o.matrix); }); steps.instanceMatrix.needsUpdate = true; };
  const stairPt = s => { const k = clamp(s) * (STEPS - 1); const a = stepList[Math.floor(k)], b = stepList[Math.min(STEPS - 1, Math.floor(k) + 1)], f = k - Math.floor(k); return V3(HX - 1.1, lerp(a.y, b.y, f), lerp(a.z, b.z, f)); };
  // daylight shaft through the opening
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const shaftG = new THREE.BoxGeometry(11, 40, 10); shaftG.translate(0, -20, 0);
  const shaft = new THREE.Mesh(shaftG, shaftM); shaft.position.set(9, HT, -22); shaft.rotation.x = 0.32; shaft.rotation.z = -0.12; scene.add(shaft); shaft.visible = false;
  // basket carriers (S7)
  const carriers = []; for (let k = 0; k < 9; k++) { const w = mkWorker([0, 0, 0], WORK[k % 5], false);
    const pole = kit.box(w.p, [0.06, 0.06, 1.9], 0x8a6a42, [0, 1.42, 0], { center: true });
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.42, 8), kit.mat(0xc9a86a)); b.position.set(0, 0.85, s * 0.9); w.p.add(b); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), chipM); c.position.set(0, 1.12, s * 0.9); w.p.add(c); }
    carriers.push({ ...w, ph: k / 9 }); }
  // spoil heap on the hilltop (S7-S8)
  const heapG = new THREE.ConeGeometry(1, 1, 16, 5); heapG.translate(0, 0.5, 0);
  { const pa = heapG.attributes.position, hr = rng(8); for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y > 0.02 && y < 0.98) { const j = 1 + (hr() - 0.5) * 0.22; pa.setX(i, pa.getX(i) * j); pa.setZ(i, pa.getZ(i) * j); pa.setY(i, y + (hr() - 0.5) * 0.05); } } heapG.computeVertexNormals(); }
  const heap = new THREE.Mesh(heapG, new THREE.MeshStandardMaterial({ color: 0xb87a5c, roughness: 1, flatShading: true })); heap.position.set(42, HT, -24); heap.castShadow = true; heap.receiveShadow = true; scene.add(heap); heap.visible = false;

  // chisel bands appearing on the walls (S9-S10): strips anchored on the left edge, growing across
  const bandsOf = (w, n) => { const g = new THREE.PlaneGeometry(1, 0.6); g.translate(0.5, 0, 0); const tex = stripeTex.clone(); tex.needsUpdate = true; tex.repeat.set(w / 2.4, 0.25);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), n); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const NB = Math.ceil(CEIL / 0.6);
  const walls = [
    { m: bandsOf(2 * HX, NB), w: 2 * HX, at: (k, s) => [-HX + 0.0, k, ZB + 0.04], rot: [0, 0, 0], d: 0 },
    { m: bandsOf(-ZB, NB), w: -ZB, at: (k, s) => [-HX + 0.04, k, 0], rot: [0, Math.PI / 2, 0], d: 0.5 },
    { m: bandsOf(-ZB, NB), w: -ZB, at: (k, s) => [HX - 0.04, k, ZB], rot: [0, -Math.PI / 2, 0], d: 0.9 },
  ];
  const tDress = T0(9) + 0.6;
  const setBands = (t, done) => { walls.forEach(W => { for (let k = 0; k < NB; k++) { const y = CEIL - 0.3 - k * 0.6;
      const u = done ? 1 : prog(t, tDress + W.d + k * 0.11, 0.6, ease.out);
      _o.position.set(...W.at(y)); _o.rotation.set(...W.rot); _o.scale.set(Math.max(0.001, W.w * u), 1, 1); _o.updateMatrix(); W.m.setMatrixAt(k, _o.matrix); }
    W.m.instanceMatrix.needsUpdate = true; }); };
  // 60 cm dimension bracket (S10)
  const dimM = kit.mat(0xffd34a, { emissive: 0xffd34a, emissiveIntensity: 0.6 });
  const dim60 = new THREE.Group(); scene.add(dim60); dim60.visible = false;
  { const x = -3, z = ZB + 0.35, yb = 6.0; kit.box(dim60, [0.08, 0.6, 0.08], 0, [x, yb + 0.3, z], { material: dimM, center: true });
    kit.box(dim60, [0.5, 0.06, 0.08], 0, [x, yb, z], { material: dimM, center: true }); kit.box(dim60, [0.5, 0.06, 0.08], 0, [x, yb + 0.6, z], { material: dimM, center: true }); }

  // 30+ m dimension rod beside the cutaway (S13)
  const dim30 = new THREE.Group(); scene.add(dim30); dim30.visible = false;
  const dimRod = kit.rod(dim30, [-HX - 1.2, 0, 0.6], [-HX - 1.2, CEIL, 0.6], 0.22, 0, { material: dimM });
  const dimT0 = kit.box(dim30, [3, 0.3, 0.3], 0, [-HX - 1.2, 0, 0.6], { material: dimM, center: true }), dimT1 = kit.box(dim30, [3, 0.3, 0.3], 0, [-HX - 1.2, CEIL, 0.6], { material: dimM, center: true });

  // ---------------- present day: village, ponds, pumps, vehicles ----------------
  const village = new THREE.Group(); scene.add(village); village.visible = false;
  const houseRoofG = new THREE.CylinderGeometry(1, 1, 1, 3); houseRoofG.rotateZ(Math.PI / 2); houseRoofG.rotateX(Math.PI / 2); houseRoofG.rotateY(Math.PI / 2);
  const ponds = [];
  { const r = rng(41); let n = 0, guard = 0;
    while (n < 23 && guard++ < 2000) { const x = -140 + r() * 280, z = -170 + r() * 160, w = 8 + r() * 7, d = 7 + r() * 6;
      if (x > -32 && x < 34 && z > -48) continue; if (ponds.some(p => Math.abs(p.x - x) < 18 && Math.abs(p.z - z) < 16)) continue;
      ponds.push({ x, z, w, d }); n++; } }
  const pondMeshes = ponds.map(p => { const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), pondM); m.rotation.x = -Math.PI / 2; m.position.set(p.x, HT + 0.06, p.z); village.add(m);
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(p.w + 1.6, p.d + 1.6), kit.mat(0xb9a88a)); rim.rotation.x = -Math.PI / 2; rim.position.set(p.x, HT + 0.03, p.z); village.add(rim); return m; });
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffd34a });
  const rings = ponds.map(p => { const m = new THREE.Mesh(new THREE.TorusGeometry(Math.max(p.w, p.d) * 0.62, 0.7, 6, 28), ringM); m.rotation.x = -Math.PI / 2; m.position.set(p.x, HT + 0.6, p.z); scene.add(m); m.visible = false; return m; });
  const houses = [];
  { const r = rng(43), wallC = [0xf2efe6, 0xe9e4d8, 0xf6f3ec], L = [];
    for (let k = 0; k < 300 && houses.length < 34; k++) { const x = -150 + r() * 300, z = -175 + r() * 168;
      if (x > -40 && x < 46 && z > -52) continue; if (ponds.some(p => Math.abs(p.x - x) < p.w / 2 + 7 && Math.abs(p.z - z) < p.d / 2 + 7)) continue; if (houses.some(h => Math.abs(h.x - x) < 11 && Math.abs(h.z - z) < 10)) continue;
      const w = 7 + r() * 4, d = 5.5 + r() * 2, h = 4 + Math.floor(r() * 2) * 2.8;
      houses.push({ x, z }); const ry = (r() > 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.2;
      const g = new THREE.Group(); g.position.set(x, HT, z); g.rotation.y = ry; village.add(g);
      kit.box(g, [w, h, d], wallC[k % 3], [0, 0, 0]);
      const rf = new THREE.Mesh(houseRoofG, kit.mat(0x3a3e44)); rf.scale.set(w + 0.8, 1.9, d * 0.62); rf.position.y = h + 0.45; rf.castShadow = true; g.add(rf);
      kit.box(g, [1.1, 2, 0.1], 0x5a3a2a, [0, 0, d / 2 + 0.03]); kit.box(g, [1.2, 1, 0.1], 0x3a4858, [w * 0.3, h * 0.55, d / 2 + 0.03]); kit.box(g, [1.2, 1, 0.1], 0x3a4858, [-w * 0.3, h * 0.55, d / 2 + 0.03]); }
    // valley houses (both sides, clear of the central view)
    for (let k = 0; k < 18; k++) { const x = (k % 2 ? 1 : -1) * (40 + Math.floor(k / 2) * 16 + r() * 4), z = 22 + r() * 14;
      const g = new THREE.Group(); g.position.set(x, VY, z); village.add(g); const w = 8, d = 6, h = 6.8;
      kit.box(g, [w, h, d], wallC[k % 3], [0, 0, 0]); const rf = new THREE.Mesh(houseRoofG, kit.mat(0x3a3e44)); rf.scale.set(w + 0.8, 1.9, d * 0.62); rf.position.y = h + 0.45; rf.castShadow = true; g.add(rf);
      kit.box(g, [1.1, 2, 0.1], 0x5a3a2a, [0, 0, d / 2 + 0.03]); kit.box(g, [1.2, 1, 0.1], 0x3a4858, [2.4, 3.8, d / 2 + 0.03]); } }
  // hilltop lane + vehicles
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(400, 5), kit.mat(0x8a8478)); p.rotation.x = -Math.PI / 2; p.position.set(0, HT + 0.04, -46); village.add(p); }
  const mkScooter = (parent, col, rider) => { const g = new THREE.Group(); parent.add(g);
    kit.box(g, [1.7, 0.5, 0.45], col, [0, 0.35, 0]); kit.box(g, [0.15, 0.8, 0.15], 0x333333, [0.7, 0.6, 0]);
    for (const x of [-0.6, 0.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, 0); g.add(w); }
    const p = local(kit, g, [-0.1, 0.55, 0], rider, 0.85); p.scale.y = 0.65; return g; };
  const vehicles = [];
  { const cc = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
    for (let k = 0; k < 14; k++) { const lane = k % 2, dirn = k % 4 < 2 ? 1 : -1;
      const g = k % 5 === 0 ? kit.car(village, [0, 0, 0], cc[k % 6], 0) : mkScooter(village, cc[k % 6], CLOTH[k % 8]);
      vehicles.push({ g, y: lane ? HT : VY, z: lane ? -46 + dirn * 1.2 : 48 + dirn * 1.6, x0: -200 + k * 29, v: dirn * (7 + (k % 3) * 2.5) }); }
    // a small tractor in the fields
    const tr = new THREE.Group(); village.add(tr); kit.box(tr, [2.2, 1.2, 1.4], 0xd04a3a, [0, 0.5, 0]); kit.box(tr, [1, 1.1, 1.2], 0x3a4858, [-0.6, 1.7, 0]);
    for (const [x, rr] of [[-0.7, 0.75], [0.8, 0.45]]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, rr, s * 0.8); tr.add(w); }
    vehicles.push({ g: tr, y: VY + 0.05, z: 30, x0: -60, v: 2.2, range: 40 }); }
  // villagers (present day)
  const folk = []; { const r = rng(61); for (let k = 0; k < 26; k++) { const onTop = k < 16; const p = local(kit, village, [0, 0, 0], CLOTH[k % 8], 1);
      folk.push({ p, onTop, x0: onTop ? -120 + r() * 240 : -120 + r() * 240, z: onTop ? -50 - r() * 4 : 41 + r() * 2, v: (r() > 0.5 ? 1 : -1) * (0.9 + r() * 0.7), ph: r() * 8 }); } }
  // the pond over our cave + pumps (S11-S12)
  const pumpGrp = new THREE.Group(); scene.add(pumpGrp); pumpGrp.visible = false;
  const pumpers = [];
  const outlets = [];
  [[5, -14.2], [10, -14.2], [16.8, -20], [16.8, -25]].forEach(([x, z], k) => {
    const g = new THREE.Group(); g.position.set(x, HT, z); pumpGrp.add(g);
    kit.box(g, [1.3, 0.9, 0.9], 0x3f7a5a, [0, 0, 0]); kit.box(g, [0.6, 0.4, 0.6], 0x2a2e33, [0, 0.9, 0]);
    const lx = k < 2 ? x : x - 2.5, lz = k < 2 ? z - 4 : z;
    kit.rod(pumpGrp, [lx, HT - 1, lz], [x, HT + 0.5, z], 0.14, 0x222222);           // intake hose into the pond
    const ox = -1 + k * 5.5, oz = 0.6;
    kit.rod(pumpGrp, [x, HT + 0.4, z], [ox, HT + 0.4, oz], 0.16, 0x2a5aa0);           // outlet hose to the cliff edge
    outlets.push(V3(ox, HT + 0.4, oz));
    const p = local(kit, pumpGrp, [x + 1.4, HT, z + 0.8], CLOTH[(k * 3 + 1) % 8], 1); pumpers.push({ p, ph: k * 1.3 });
  });
  const sprayM = new THREE.MeshStandardMaterial({ color: 0xb8e2f0, transparent: true, opacity: 0.85, roughness: 0.2 });
  const spray = []; for (let k = 0; k < 80; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), sprayM); pumpGrp.add(m); spray.push({ m, o: k % 4, ph: (k * 0.173) % 1 }); }
  // flood water: hall + shaft
  const hallWater = new THREE.Mesh(new THREE.BoxGeometry(2 * HX - 0.1, 1, -ZB - 0.1), waterM); hallWater.position.set(0, 0, ZB / 2); scene.add(hallWater); hallWater.visible = false;
  const shaftWater = new THREE.Mesh(new THREE.BoxGeometry(OPX[1] - OPX[0], 1, OPZ[1] - OPZ[0]), waterM); shaftWater.position.set((OPX[0] + OPX[1]) / 2, 0, (OPZ[0] + OPZ[1]) / 2); scene.add(shaftWater); shaftWater.visible = false;
  const setWater = lv => { const a = Math.min(lv, CEIL); hallWater.visible = a > 0.05; hallWater.scale.y = Math.max(0.01, a); hallWater.position.y = a / 2;
    shaftWater.visible = lv > CEIL; const b = Math.max(0.01, lv - CEIL); shaftWater.scale.y = b; shaftWater.position.y = CEIL + b / 2; };
  // pottery shards (S14)
  const shardMs = [kit.mat(0x6f8a5a, { roughness: 0.4 }), kit.mat(0x8a6a3a, { roughness: 0.5 }), kit.mat(0x9aa07a, { roughness: 0.4 })];
  const shards = []; for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.55, 12, 1, true, 0, 1.4 + (k % 3) * 0.5), shardMs[k % 3]); m.material.side = THREE.DoubleSide; m.castShadow = true;
    m.position.set(-2 + (k % 4) * 1.15 + (k > 3 ? 0.5 : 0), 0.22, -4.5 - Math.floor(k / 4) * 1.3 - (k % 2) * 0.3); m.rotation.set(1.2 + k * 0.3, k * 1.1, 0.3 * k); scene.add(m); m.visible = false; shards.push({ m, d: k * 0.18 }); }
  // interior lights (keep the hall readable)
  const inner = [V3(-6, 12, -8), V3(6, 18, -18), V3(0, 6, -22), V3(-8, 4, -3)].map(p => { const l = new THREE.PointLight(0xffe2c4, 0, 60, 1.1); l.position.copy(p); scene.add(l); return l; });

  // ---------------- Gus + the missing poster (S16) ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const posterTex = canvasTex(300, 400, (g, w, h) => {
    g.fillStyle = '#f6efdc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#c0392b'; g.font = '800 58px Poppins'; g.textAlign = 'center'; g.fillText('MISSING', w / 2, 78);
    g.fillStyle = '#8a8f96'; g.beginPath(); g.moveTo(40, 300); g.lineTo(110, 150); g.lineTo(165, 210); g.lineTo(215, 130); g.lineTo(265, 300); g.closePath(); g.fill();
    g.strokeStyle = '#4a4f56'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#2a2a2a'; g.font = '800 44px Poppins'; g.fillText('ROCK', w / 2, 352); g.font = '700 26px Poppins'; g.fillText('(VERY BIG)', w / 2, 384);
  });
  posterTex.wrapS = posterTex.wrapT = THREE.ClampToEdgeWrapping;
  const posterM = new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.8, side: THREE.DoubleSide });
  const posters = [[PIL[0][0] - 0.75, 1.5, PIL[0][1] + 1.62], [PIL[0][0] + 0.75, 1.5, PIL[0][1] + 1.62]].map(([x, y, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.8), posterM); m.position.set(x, y, z); scene.add(m); m.visible = false; return m; });
  const passer = local(kit, scene, [0, 0, 0], 0x2f4f7a, 1); passer.visible = false;
  const GSF = 1.2, GUSP = V3(-7.6, 0.02, -5.9), GUSP2 = V3(-6.0, 0.02, -5.9);
  const GSE = 1.55, GUSF = V3(-4, VY + 0.02, 10);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.1, Y2 = 0.62;
  const YEL = '#ffd34a', ORG = '#ff7a5c', BLU = '#8fd0ff';
  const wn = {
    carve: wAt(/^carve/i, 0), hand: wAt(/^hand/i, 0), scoop: wAt(/^scoop/i, 1), enorm: wAt(/^enorm/i, 1),
    sag: wAt(/^sag/i, 2), fall: wAt(/^fall/i, 2), pillars: wAt(/^pillar/i, 3), flares: wAt(/^flare/i, 4), fish: wAt(/^fish/i, 4),
    dark: wAt(/^dark/i, 5), entrance: wAt(/^entrance/i, 6), stairs: wAt(/^stair/i, 6), carried: wAt(/^carried/i, 7), dumped: wAt(/^dump/i, 7),
    million: wAt(/^million/i, 8), dressed: wAt(/^dressed/i, 9), hand9: wAt(/^hand/i, 9), bands: wAt(/^band/i, 10), sixty: wAt(/^(60|sixty)/i, 10), angle: wAt(/^angle/i, 10),
    y1992: wAt(/^(1992|nineteen)/i, 11), drained: wAt(/^drain/i, 11), d17: wAt(/^(17|seventeen)/i, 12), appeared: wAt(/^appear/i, 12),
    c24: wAt(/^(24|twenty)/i, 13), m30: wAt(/^(30|thirty)/i, 13), pottery: wAt(/^potter/i, 14), y2000: wAt(/^(2|two)/i, 14),
    who: wAt(/^who/i, 15), why: wAt(/^why/i, 15), rock15: wAt(/^rock/i, 15), missing: wAt(/^missing/i, 16), nobody16: wAt(/^nobody/i, 16),
    quarry: wAt(/^quarry/i, 17), storage: wAt(/^storage/i, 17), prove: wAt(/^prove/i, 17), longyou: wAt(/^long/i, 18),
  };
  const tSag = (wn.sag ?? T0(2) + 3.3) - 1.6, tPil = (wn.pillars ?? T0(3) + 2.7) - 0.7, tOpen = (wn.entrance ?? T0(6) + 0.8) - 0.4, tStairs = (wn.stairs ?? T0(6) + 2.5) - 0.6;
  const tDrain = T0(12) + 0.1, tPoster = (wn.missing ?? T0(16) + 0.7) - 0.1, tPass = (wn.nobody16 ?? T0(16) + 2.5) - 0.9;
  H(lbl('HAND TOOLS ONLY', { color: YEL }), wn.hand ?? 3.5, T0(1), 0, Y1, 0.075);
  H(lbl('SCOOP IT ALL', { color: YEL }), wn.scoop ?? T0(1) + 1.4, T0(2), 0, Y1, 0.085);
  H(lbl('SAG!', { color: ORG }), wn.sag ?? T0(2) + 3, T0(3), 0, Y1, 0.13);
  H(lbl('PILLARS', { color: YEL }), wn.pillars ?? T0(3) + 2.7, T0(4), 0, Y1, 0.11);
  H(lbl('FISH TAIL', { color: YEL }), wn.fish ?? T0(4) + 2.4, T0(5), 0, Y1, 0.1);
  H(lbl('PITCH DARK', { color: ORG }), wn.dark ?? T0(5) + 2.2, T0(6), 0, Y1, 0.1);
  H(lbl('ENTRANCE', { color: YEL }), wn.entrance ?? T0(6) + 0.8, (wn.stairs ?? T0(6) + 2.5) - 0.05, 0, Y1, 0.1);
  H(lbl('STAIRS', { color: BLU }), wn.stairs ?? T0(6) + 2.5, T0(7), 0, Y1, 0.11);
  H(lbl('HAUL IT OUT', { color: YEL }), wn.carried ?? T0(7) + 2, T0(8), 0, Y1, 0.09);
  H(lbl('~1,000,000 m³', { color: YEL }), wn.million ?? T0(8) + 1.6, T0(9), 0, Y1, 0.08);
  H(lbl('BY HAND', { color: YEL }), wn.dressed ?? T0(9) + 2.8, T0(10), 0, Y1, 0.11);
  H(lbl('60 cm BANDS', { color: YEL }), wn.sixty ?? T0(10) + 2, T0(11), 0, Y1, 0.09);
  H(lbl('SAME ANGLE', { color: BLU }), wn.angle ?? T0(10) + 4.2, T0(11), 0, Y2, 0.08);
  H(lbl('1992', { color: YEL }), wn.y1992 ?? T0(11) + 1.2, T0(12), 0, Y1, 0.12);
  H(lbl('17 DAYS', { color: YEL }), wn.d17 ?? T0(12) + 0.2, T0(13), 0, Y1, 0.11);
  H(lbl('30+ m TALL', { color: BLU }), wn.m30 ?? T0(13) + 2.6, T0(14), 0, Y2, 0.085);
  H(lbl('24 CAVES', { color: YEL }), wn.c24 ?? T0(13) + 0.1, T0(14), 0, Y1, 0.11);
  H(lbl('2,000+ YEARS', { color: YEL }), wn.y2000 ?? T0(14) + 2.4, T0(15), 0, Y1, 0.09);
  H(lbl('WHO?', { color: ORG }), wn.who ?? T0(15) + 0.9, wn.why ?? T0(15) + 1.6, 0, Y1, 0.12);
  H(lbl('WHY?', { color: ORG }), wn.why ?? T0(15) + 1.6, (wn.rock15 ?? T0(15) + 3) - 0.6, 0, Y1, 0.12);
  H(lbl('THE ROCK?', { color: ORG }), (wn.rock15 ?? T0(15) + 3) - 0.6, T0(16), 0, Y1, 0.11);
  H(lbl('NO SIGHTINGS', { color: BLU }), wn.nobody16 ?? T0(16) + 2.5, T0(17), 0, Y1, 0.085);
  H(lbl('QUARRY?', { color: YEL }), wn.quarry ?? T0(17) + 2.2, wn.storage ?? T0(17) + 2.8, 0, Y1, 0.11);
  H(lbl('STORAGE?', { color: YEL }), wn.storage ?? T0(17) + 2.8, T0(18), 0, Y1, 0.11);
  H(lbl('NOBODY KNOWS', { color: BLU }), wn.prove ?? T0(17) + 4, T0(18), 0, Y2, 0.08);
  H(lbl('LONGYOU CAVES'), T0(18) + 0.3, END + 1, 0, 1.3, 0.075);
  H(lbl('Zhejiang, China', { color: '#ffe9c2' }), T0(18) + 0.8, T0(19), 0, 0.92, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.5, END + 1, 0.3, -0.42, 0.085);
  const nope = kit.bubble(scene, 'Nope.', [0, 0, 0], 0.55); nope.visible = false;

  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });

  // ---------------- per-frame update ----------------
  let stepsDone = false, bandsDone = false;
  on(t => {
    const present = t >= PRESENT;
    const gold = t < T0(18) ? 0 : lerp(0.3, 1, prog(t, T0(18), 1.4));
    setGolden(gold);
    // darkness in S5, then daylight through the new entrance
    const dark = t >= T0(5) && t < T0(6) + 1 ? prog(t, T0(5) + 0.3, 1.2) * (1 - prog(t, tOpen + 0.2, 0.8)) : 0;
    hemi.intensity = (1.5 - 0.5 * gold) * (1 - 0.6 * dark);
    sun.intensity = 2.6 * (1 - 0.7 * dark);
    camera.near = 0.1;
    const inHall = t >= T0(1) && t < T0(18);
    inner.forEach(l => { l.intensity = inHall ? 28 * (1 - 0.85 * dark) : t >= T0(18) ? 60 : 0; l.color.setHex(t >= T0(18) ? 0xffc27a : 0xffe2c4); });
    lampL.intensity = t >= T0(5) && t < T0(7) ? 70 * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7)) : 0;
    lampW.p.visible = t >= T0(5) && t < T0(7);
    lampW.arm.rotation.x = -0.4 - 0.7 * Math.abs(Math.sin(t * 6));
    lampW.p.rotation.y = Math.PI * 0.85 + 0.4 * Math.sin(t * 1.7);

    // fill rock (hook + naive scoop)
    if (t < T0(2) + 0.2) { fill.visible = skin.visible = true; setFill(t); fillDone = false; }
    else if (!fillDone) { fill.visible = skin.visible = false; fillDone = true; }
    faceWorkers.forEach(w => { const v = t < T0(2); w.p.visible = v; if (!v) return; const inz = t > T0(1) ? (t - T0(1)) * 2.2 : 0;
      w.p.position.set(w.x, t > T0(1) ? 0 : VY, w.z - Math.min(20, inz)); w.arm.rotation.x = -0.3 - 0.9 * Math.abs(Math.sin(t * 7 + w.ph)); });
    chips.forEach(c => { const act = t < T0(2) || (t >= T0(9) && t < T0(10)); c.m.visible = act; if (!act) return;
      const u = (t * c.sp + c.ph) % 1; let bx, by, bz;
      if (t < T0(2)) { const fw = faceWorkers[Math.floor(c.ph * 6)]; bx = fw.p.position.x; by = fw.p.position.y + 1.4; bz = fw.p.position.z - 0.8; }
      else { const dw = dressers[Math.floor(c.ph * 6)]; bx = dw.x + 0.3; by = dw.y + 1.4; bz = ZB + 1.0; }
      c.m.position.set(bx + Math.cos(c.a) * u * 2.2, by + Math.sin(u * Math.PI) * 1.4 - u * 1.2, bz + Math.abs(Math.sin(c.a)) * u * 2.4); c.m.rotation.set(u * 9, u * 7, 0); });

    // roof sag (S2), fixed by pillars (S3)
    const sagK = t >= T0(2) && t < T0(4) ? prog(t, tSag, 1.6, ease.in) * (1 - prog(t, tPil + 0.2, 1.0)) : 0;
    setSag(2.6 * sagK);
    cracks.forEach((c, k) => { c.visible = sagK > 0.35 + k * 0.05; });
    chunks.forEach(c => { const act = t >= T0(2) && t < T0(3); c.m.visible = false; if (!act) return; const u = clamp((t - (wn.fall ?? T0(2) + 3.4) + 0.4 - c.d) / 0.9); if (u <= 0) return; c.m.visible = u < 1; c.m.position.set(c.x, CEIL - 2.6 - u * u * (CEIL - 3), c.z); c.m.rotation.set(u * 5, u * 3, 0); });
    // pillars: present except during the naive version
    pillars.forEach((m, i) => { let k = 1; if (t < T0(3)) k = t < T0(1) ? 1 : 0; else if (t < T0(4)) k = prog(t, tPil + i * 0.25, 0.9, ease.back);
      m.visible = k > 0.01; m.scale.set(1, Math.max(0.01, k), 1); m.material = t >= tDress + 1.4 ? pilStripeM : pilRoughM; });
    // during the hook the pillars hide inside the fill (only visible once the fill is gone)
    // entrance + stairs
    const opened = t >= tOpen + 0.6;
    plug.visible = !(t >= tOpen) ; if (t >= tOpen && t < tOpen + 0.8) { plug.visible = true; const u = prog(t, tOpen, 0.8, ease.in); plug.position.y = (CEIL + HT) / 2 + u * 14; plug.scale.setScalar(1 - 0.7 * u); } else { plug.position.y = (CEIL + HT) / 2; plug.scale.setScalar(1); }
    shaft.visible = t >= tOpen && t < PRESENT; shaftM.opacity = 0.16 * prog(t, tOpen + 0.3, 0.8) * (1 - 0.5 * prog(t, T0(7), 1));
    steps.visible = t >= T0(6);
    if (t >= T0(6) && t < T0(7) + 0.1) { setSteps(t, tStairs); stepsDone = false; } else if (t >= T0(7) && !stepsDone) { setSteps(t, null); stepsDone = true; }
    // carriers climb, dump, return (S7-S8)
    carriers.forEach(c => { const v = t >= T0(7) && t < T0(9); c.p.visible = v; if (!v) return; const u = (t * 0.09 + c.ph) % 1;
      let p, ry;
      if (u < 0.7) { p = stairPt(u / 0.7); ry = Math.PI / 2; }
      else { const k = (u - 0.7) / 0.3, a = stairPt(1); p = V3(lerp(a.x, 38, k), HT + 0.1, lerp(a.z, -24, k)); ry = 0; }
      c.p.position.copy(p); c.p.position.y += Math.abs(Math.sin(t * 7 + c.ph * 9)) * 0.08; c.p.rotation.y = ry; });
    const heapK = t < T0(7) ? 0 : t < T0(8) ? 0.15 + 0.2 * prog(t, T0(7), T1(7) - T0(7), ease.linear) : 0.35 + 0.65 * prog(t, (wn.million ?? T0(8) + 1.6) - 1.0, 1.6, ease.out);
    heap.visible = heapK > 0.01 && t < T0(9); heap.scale.set(60 * heapK, 46 * heapK, 60 * heapK); heap.position.set(30 + 62 * heapK, HT, -14 - 74 * heapK);
    // dressing the walls (S9-S10)
    scaff.visible = t >= T0(9) && t < T0(11);
    dressers.forEach(d => { d.p.visible = scaff.visible; d.arm.rotation.x = -0.3 - 0.9 * Math.abs(Math.sin(t * 7 + d.ph)); });
    const bandsOn = t >= T0(9); walls.forEach(W => W.m.visible = bandsOn);
    if (bandsOn && t < T1(10)) { setBands(t, false); bandsDone = false; } else if (bandsOn && !bandsDone) { setBands(t, true); bandsDone = true; }
    roughM.color.setHex(0xffffff);
    hillB.material[4] = t >= tDress + 1.4 ? stripeM : roughM;
    roofMain.material[3] = roofBack.material[3] = t >= tDress + 1.4 ? stripeM : roughM;
    dim60.visible = t >= (wn.sixty ?? T0(10) + 2) - 0.2 && t < T0(11);
    // present day
    village.visible = present;
    vehicles.forEach(o => { const R = o.range || 220; const x = ((o.x0 + t * o.v + R) % (2 * R) + 2 * R) % (2 * R) - R; o.g.position.set(o.range ? -70 + x : x, o.y, o.z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; });
    folk.forEach(o => { const x = ((o.x0 + t * o.v + 130) % 260 + 260) % 260 - 130; o.p.position.set(x, (o.onTop ? HT : VY) + Math.abs(Math.sin(t * 6 + o.ph)) * 0.07, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // flood + pumping (S11-S12)
    const lv = t < PRESENT || t >= T0(13) ? 0 : t < tDrain ? HT - 0.25 : lerp(HT - 0.25, 0.2, prog(t, tDrain, T1(12) - tDrain - 0.4, ease.inOut));
    setWater(lv);
    if (t >= PRESENT && t < T0(13)) plug.visible = false;
    pumpGrp.visible = t >= PRESENT && t < T0(13);
    pumpers.forEach(o => { o.p.rotation.y = 0.5 * Math.sin(t * 1.4 + o.ph); o.p.position.y = HT + Math.abs(Math.sin(t * 5 + o.ph)) * 0.05; });
    spray.forEach(s => { const u = (t * 1.1 + s.ph) % 1, o = outlets[s.o]; s.m.position.set(o.x + Math.sin(s.ph * 40) * 0.4, o.y - 9 * u * u + 1.2 * u, o.z + 4.5 * u); s.m.scale.setScalar(0.6 + u * 1.2); });
    // 24 caves: rings pop over every pond (S13)
    rings.forEach((r, k) => { const v = t >= T0(13) && t < T0(14); r.visible = v; if (!v) return; const kk = prog(t, (wn.c24 ?? T0(13)) + 0.15 + k * 0.07, 0.35, ease.back); r.visible = kk > 0.01; r.scale.setScalar(Math.max(0.01, kk)); });
    dim30.visible = t >= T0(13) && t < T0(14);
    if (dim30.visible) { const k = prog(t, (wn.m30 ?? T0(13) + 2.5) - 0.9, 0.9, ease.out); kit.growRod(dimRod, k); dimT1.position.y = CEIL * k; dimT1.visible = k > 0.02; }
    // pottery (S14)
    shards.forEach(s => { const v = t >= T0(14) && t < T0(15); s.m.visible = v; if (!v) return; const k = prog(t, (wn.pottery ?? T0(14)) + s.d, 0.5, ease.back); s.m.scale.setScalar(Math.max(0.01, 1.7 * k)); s.m.position.y = 0.3 + 0.6 * Math.sin(Math.PI * clamp((t - (wn.pottery ?? T0(14)) - s.d) / 0.5)); });
    // posters + passer-by (S16)
    posters.forEach((p, i) => { const tp = i === 0 ? tPoster : tPoster + 1.25; const v = t >= T0(16) && t < T0(18) && t >= tp; p.visible = v; if (!v) return; const k = prog(t, tp, 0.35, ease.back); p.scale.set(k, k, 1); p.rotation.z = 0.06 * (i ? -1 : 1); });
    passer.visible = t >= T0(16) && t < T0(17);
    if (passer.visible) { const u = prog(t, tPass - 0.6, 1.2, ease.out); passer.position.set(lerp(-0.5, -4.8, u), Math.abs(Math.sin(t * 7)) * 0.06 * (u < 1), lerp(-3.8, -5.1, u)); passer.rotation.y = 0.4 * Math.sin(clamp(t - tPass - 0.6) * 6);
      passer.position.y += t > tPass + 0.7 ? Math.abs(Math.sin((t - tPass) * 9)) * 0.12 * (t < tPass + 1.6) : 0; }
    nope.visible = t >= tPass + 0.7 && t < T0(17);
    if (nope.visible) { nope.position.set(passer.position.x + 0.1, 2.0, passer.position.z + 0.2); kit.popScale(nope, ease.back(clamp((t - tPass - 0.7) / 0.3))); }

    // ---------------- Gus ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; gus.scale.setScalar(GSF);
      // hops from the first pillar to the second with a fresh poster, then droops when the passer-by says nope
      const hop = prog(t, tPoster + 0.55, 0.5, ease.inOut);
      gus.position.set(lerp(GUSP.x, GUSP2.x, hop), 0.02 + Math.sin(hop * Math.PI) * 0.9, GUSP.z);
      gus.userData.flap(t, hop > 0.02 && hop < 0.98);
      if (!(hop > 0.02 && hop < 0.98)) fold();
      gus.rotation.y = Math.PI / 2 - 0.25;
      const peck = (t > tPoster - 0.2 && t < tPoster + 0.4) || (t > tPoster + 1.2 && t < tPoster + 1.7);
      head.rotation.z = peck ? -0.5 * Math.abs(Math.sin(t * 26)) : 0.15 * Math.sin(t * 2);
      if (t > tPass + 0.9) { gus.rotation.y = lerp(Math.PI / 2 - 0.25, -1.0, prog(t, tPass + 0.9, 0.4)); head.rotation.z = -0.45 * prog(t, tPass + 1.1, 0.4); }
    } else if (t >= T0(19) - 0.01) {
      gOn = true; gus.scale.setScalar(GSE);
      const land = prog(t, T0(19), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(-1.6 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 0.8;
      head.rotation.y = -0.25 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.55, 0.05, clamp((t - T0(19)) / (END - T0(19))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  // hook: dive from over the river toward the cutaway face where workers start cutting
  const hookP = new THREE.CatmullRomCurve3([V3(-46, 66, 40), V3(-24, 48, 16), V3(-9, 30, 9), V3(-3, 12, 8), V3(1.5, 2.2, 7.5)]);
  const hookL = new THREE.CatmullRomCurve3([V3(-6, 36, -30), V3(-2, 30, -10), V3(0, 18, -2), V3(0, 6, -4), V3(0, 2, -6)]);

  const dropP = new THREE.CatmullRomCurve3([V3(9 + Math.sin(0.35) * 26, 50, -22 + Math.cos(0.35) * 26), V3(11, 46, -12), V3(9, 33, -21), V3(6, 14, -20), V3(1, 7, -13)]);
  const dropL = new THREE.CatmullRomCurve3([V3(9, HT, -20), V3(9, 28, -22), V3(2, 14, -18), V3(-6, 8, -12), V3(-10, 6, -6)]);
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const P = v => [v.x, v.y, v.z];
  dir
    // S0 hook
    .follow(0, (t, u) => { const k = 1 - Math.pow(1 - u, 1.6); return { pos: P(hookP.getPoint(k)), look: P(hookL.getPoint(k)) }; }, { fov: 64 })
    // S1 naive: the whole hall scooped out, camera sliding back from inside
    .follow(T0(1), (t, u) => ({ pos: [lerp(4, -6, u), lerp(4, 12, u), lerp(-6, 20, u)], look: [0, lerp(6, 14, u), -16] }), { fov: 66 })
    // S2 under the sagging roof
    .follow(T0(2), (t, u) => ({ pos: [lerp(-20, 10, u), lerp(10, 22, u), lerp(40, 30, u)], look: [lerp(-3, 2, u), lerp(18, 25, u), -10] }), { fov: 62 })
    // S3 pillars rise back up (seen through the cutaway)
    .follow(T0(3), (t, u) => ({ pos: [lerp(14, -8, u), lerp(22, 8, u), lerp(34, 20, u)], look: [lerp(2, -3, u), lerp(20, 13, u), -12] }), { fov: 62 })
    // S4 up the shaft of a pillar to its fish-tail top
    .follow(T0(4), (t, u) => { const e = ease.inOut(u), a = lerp(0.9, -0.3, u), r = lerp(9, 7, e);
      return { pos: [PIL[0][0] + Math.sin(a) * r, lerp(14, 26, e), PIL[0][1] + Math.cos(a) * r], look: [PIL[0][0], lerp(22, 28.8, e), PIL[0][1]] }; }, { fov: 64 })
    // S5 dark: low beside the lamp worker
    .follow(T0(5), (t, u) => ({ pos: [lerp(-1, 4.5, u), lerp(2.4, 2.8, u), lerp(-6.5, -7.5, u)], look: [2, lerp(1.8, 2.4, u), -12.5] }), { fov: 62 })
    // S6 the entrance opens, light pours in, stairs pop out of the wall
    .follow(T0(6), (t, u) => ({ pos: [lerp(-8, -4, u), lerp(8, 14, u), lerp(2, -2, u)], look: [lerp(10, 12, u), lerp(24, 16, u), lerp(-22, -12, u)] }), { fov: 66 })
    // S7-S8 carriers climb; follow them up and out, then pull up high over the growing heap
    .follow(T0(7), (t, u) => { const k = clamp((t - T0(7)) / (T1(8) - T0(7))), e = ease.inOut(k);
      return { pos: [lerp(4, -36, e), lerp(14, 84, e), lerp(-4, 40, e) + 30 * Math.sin(e * Math.PI) ], look: [lerp(14, 60, e), lerp(18, HT + 12, e), lerp(-12, -60, e)] }; }, { fov: 66 })
    // S9-S10 dressing crews on the back wall, then close on the chisel bands and the 60 cm bracket
    .follow(T0(9), (t, u) => { const k = clamp((t - T0(9)) / (T1(10) - T0(9))), e = ease.inOut(k);
      return { pos: [lerp(6, -1.6, e), lerp(7, 6.8, e), lerp(-8, -24.6, e)], look: [lerp(-2, -3, e), lerp(8, 6.3, e), ZB] }; }, { fov: 64 })
    // S11-S12 present day: the village pond being pumped, then down the opening as the water drains
    .follow(T0(11), (t, u) => { const k = clamp((t - T0(11)) / (T1(12) - T0(11)));
      if (t < T0(12)) { const kk = ease.inOut(clamp((t - T0(11)) / (T1(11) - T0(11)))); const a = lerp(-0.6, 0.35, kk); return { pos: [9 + Math.sin(a) * 26, lerp(58, 50, kk), -22 + Math.cos(a) * 26], look: [9, HT, -20] }; }
      const kk = ease.inOut(clamp((t - T0(12)) / (T1(12) - T0(12))));
      return { pos: P(dropP.getPoint(kk)), look: P(dropL.getPoint(kk)) }; }, { fov: 66 })
    // S13 rise up the cutaway face (30+ m), then over the hilltop ponds (24 caves)
    .follow(T0(13), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(10, -10, e), lerp(150, 12, e), lerp(60, 40, e)], look: [lerp(0, -4, e), lerp(HT, 17, e), lerp(-80, -6, e)] }; }, { fov: 64 })
    // S14 low across the floor to the pottery
    .follow(T0(14), (t, u) => ({ pos: [lerp(3.5, 1.5, u), lerp(1.1, 1.6, u), lerp(0.5, -1.5, u)], look: [-0.5, 0.3, -5.5] }), { fov: 60 })
    // S15 glide through the empty hall between the pillars
    .follow(T0(15), (t, u) => ({ pos: [lerp(-12, 10, u), lerp(3, 7, u), lerp(-2, -6, u)], look: [lerp(-3, 4, u), lerp(10, 14, u), -20] }), { fov: 66 })
    // S16 Gus and the posters
    .follow(T0(16), (t, u) => ({ pos: [lerp(-3.9, -5.1, u), lerp(2.0, 1.8, u), lerp(-2.0, -2.6, u)], look: [lerp(-6.7, -6.3, u), 1.25, -7.2] }), { fov: 60 })
    // S17 grand finale: rise through the hall and up the entrance to the sky
    .follow(T0(17), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(-4, 9, e), lerp(3, 50, e), lerp(-10, -24, e)], look: [lerp(6, -4, e), lerp(24, HT - 6, e), lerp(-22, -70, e)] }; }, { fov: 66 })
    // S18 golden-hour reveal of the cutaway from the valley
    .follow(T0(18), (t, u) => { const a = lerp(-0.75, 0.15, u), r = lerp(50, 40, u); return { pos: [Math.sin(a) * r, lerp(12, 32, u), -10 + Math.cos(a) * r], look: [0, lerp(18, 16, u), -12] }; }, { fov: 62 })
    // S19 Gus in front of the cutaway, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(11.6, 11.0, clamp((t - T0(19)) / (END - T0(19)))), cy = GUSF.y + 0.6 * GSE;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.207 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.207 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.hand, wn.enorm, wn.sag, wn.pillars, wn.fish, wn.dark, wn.stairs, wn.million, wn.hand9, wn.sixty, wn.y1992, wn.d17, wn.c24, wn.m30, wn.y2000, wn.who, wn.missing, wn.quarry, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: (wn.fall ?? T0(2) + 3.4), type: 'thud' }, { t: tPil + 0.5, type: 'thud' }, { t: tOpen + 0.4, type: 'thud' }, { t: (wn.million ?? T0(8) + 1.6), type: 'thud' },
    { t: tPoster + 0.2, type: 'ding' }, { t: (wn.appeared ?? T0(12) + 2.2), type: 'ding' });

  scene.updateMatrixWorld(true);
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 11, GUSF.y + 3, GUSF.z + dz * 11], [GUSF.x, GUSF.y + 1, GUSF.z], 1.0)) console.error('longyou-caves: blocked final view'); }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

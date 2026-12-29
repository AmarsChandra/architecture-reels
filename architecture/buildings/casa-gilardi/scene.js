// Casa Gilardi, Mexico City — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (1 unit = 1 m): the lot runs x -5..5, z -18..18; the street is in front (z > 18).
// Front block z 6..18, courtyard z -6..6 around the jacaranda at (2, 0, 0), corridor along the west side (x -5..-2.2),
// back block z -18..-6 holds the dining room (z -6.3..-9.6) and the indoor pool (z -9.6..-17.8) with the red column.
import { instBoxes, instGeo, canvasTex, withFollow, placeHud, local, headPivot, pbox, pboxMM } from './lib.js';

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
  const occ = [];

  // ---------------- textures + materials ----------------
  const stucco = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let k = 0; k < 900; k++) { const v = 205 + Math.floor(r() * 50); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
    g.strokeStyle = 'rgba(150,150,150,0.35)'; g.lineWidth = 1;
    for (let k = 0; k < 6; k++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 30; y += r() * 20; g.lineTo(x, y); } g.stroke(); }
  });
  const SM = (color, o = {}) => new THREE.MeshStandardMaterial({ map: stucco, color, roughness: 0.92, ...o });
  const facadeTex = (base, trim) => canvasTex(128, 112, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(base.length * 7 + trim.length);
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = trim; g.fillRect(36, 16, 56, 74);
    g.fillStyle = '#2d3640'; g.fillRect(42, 22, 44, 62);
    g.fillStyle = '#7d93a5'; g.fillRect(45, 25, 18, 26); g.fillRect(65, 25, 18, 26);
    g.fillStyle = '#20262c'; g.fillRect(34, 84, 60, 4); for (let x = 36; x < 94; x += 6) g.fillRect(x, 74, 2, 12);
    g.fillStyle = '#3e6a3a'; g.fillRect(40, 70, 48, 5);
  });
  const FAC = [['#e9c46a', '#f6ead0'], ['#e07a5f', '#f2dcc8'], ['#5fa8a0', '#e8efe6'], ['#f1e3c6', '#c9b27c'], ['#c98bb9', '#f3e3ee'], ['#8fb8de', '#f0f0ea'], ['#d96a4a', '#f4e2c2']]
    .map(([a, b]) => new THREE.MeshStandardMaterial({ map: facadeTex(a, b), roughness: 0.9 }));
  const roofM = kit.mat(0xb9ada0);
  const tileTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#cdb89a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9a383'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(6, 6, 20, 20); });
  const floorM = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.8 });
  const stoneTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#a79c8b'; g.fillRect(0, 0, w, h); const r = rng(5); for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(60,50,40,${r() * 0.25})`; g.fillRect(r() * w, r() * h, 3, 3); } g.fillStyle = '#8f8574'; g.fillRect(0, 31, w, 2); g.fillRect(31, 0, 2, 31); g.fillRect(12, 33, 2, 31); });
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 });
  const waterTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1f7fa8'; g.fillRect(0, 0, w, h);
    const r = rng(21); g.lineWidth = 3;
    for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(200,245,255,${0.25 + r() * 0.5})`; g.beginPath(); const x = r() * w, y = r() * h, l = 20 + r() * 50; g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y - 8, x + l * 0.7, y + 8, x + l, y); g.stroke(); }
  });
  waterTex.repeat.set(2.5, 2.5);
  const waterM = new THREE.MeshStandardMaterial({ map: waterTex, emissive: 0x1f5f78, emissiveMap: waterTex, emissiveIntensity: 0.3, roughness: 0.15, metalness: 0.1 });

  const PINK = 0xe27ba6, LILAC = 0x9d86cf, ORANGEW = 0xe8955b, WHITEW = 0xf3efe8, YELLOWW = 0xf4c534, BLUEW = 0x2c62d2, REDC = 0xd8264a;
  const pinkM = SM(PINK), lilacM = SM(LILAC), orangeM = SM(ORANGEW), whiteM = SM(WHITEW), blueM = SM(BLUEW, { emissive: 0x0a1f55, emissiveIntensity: 0.4 });
  const yellowM = SM(YELLOWW, { emissive: 0x6b4800, emissiveIntensity: 0.55 });
  const redM = SM(REDC, { emissive: 0x3a0612, emissiveIntensity: 0.5 });
  const greyM = kit.mat(0x9da3a8);

  // ---------------- ground, street, city ----------------
  const flat = (w, d, x, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  flat(4000, 4000, 0, -0.6, 0, kit.mat(0xcbbfa8));
  flat(600, 8, 0, 0.0, 25, kit.mat(0x4d4f54));                         // road z 21..29
  { const L = []; for (let x = -300; x < 300; x += 6) L.push({ p: [x, 0.02, 25], s: [3, 0.02, 0.2] }); instBoxes(scene, kit.mat(0xf2f0e8), L, false); }
  for (const z of [19.5, 30.5]) kit.box(scene, [600, 0.15, 3], 0, [0, 0, z], { material: kit.mat(0xd8d2c6) });
  const lotGround = flat(10, 36, 0, 0.01, 0, kit.mat(0x9b7d5a));         // the bare lot (dirt)
  // row houses along both sides of the street (party walls touch the lot)
  const rowHouse = (x0, x1, z0, z1, h, mi, front = 'z+') => {
    const m = FAC[mi % FAC.length];
    const mats = [m, m, roofM, roofM, m, m];
    const b = pboxMM(scene, [x0, 0, z0], [x1, h, z1], mats, 4); occ.push(b);
    // re-map UVs to 4 m x 3.5 m bays
    const uv = b.geometry.attributes.uv, dims = [[z1 - z0, h], [z1 - z0, h], [x1 - x0, z1 - z0], [x1 - x0, z1 - z0], [x1 - x0, h], [x1 - x0, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, (k % 2) * dims[f][0] / 4, Math.floor(k / 2) === 0 ? dims[f][1] / 3.5 : 0); }
    kit.box(scene, [x1 - x0 + 0.3, 0.45, z1 - z0 + 0.3], 0, [(x0 + x1) / 2, h, (z0 + z1) / 2], { material: kit.mat(0xefe6d6) });
    { const r = rng(Math.round(x0 * 13 + z0 * 7 + 1000)); for (let k = 0; k < 4; k++) { const tx = x0 + 1.2 + r() * (x1 - x0 - 2.4), tz = z0 + 1.5 + r() * (z1 - z0 - 3); (r() > 0.4 ? TANKS : SHEDS).push({ p: [tx, h + 0.45, tz], s: [1, 0.8 + r() * 0.6, 1], r: r() * 3 }); } }
    return b;
  };
  const TANKS = [], SHEDS = [];
  { const r = rng(4);
    // lot neighbours (taller, so the courtyard is enclosed)
    rowHouse(-15, -5, -18, 18, 9.5, 0); rowHouse(5, 15, -18, 18, 10.5, 1);
    let x = -15; let k = 2; while (x > -160) { const w = 8 + Math.floor(r() * 3) * 3; rowHouse(x - w, x, -18, 18, 7 + Math.floor(r() * 4) * 1.5, k++); x -= w; }
    x = 15; while (x < 160) { const w = 8 + Math.floor(r() * 3) * 3; rowHouse(x, x + w, -18, 18, 7 + Math.floor(r() * 4) * 1.5, k++); x += w; }
    x = -160; while (x < 160) { const w = 8 + Math.floor(r() * 3) * 3; rowHouse(x, x + w, 32, 50, 7 + Math.floor(r() * 4) * 1.5, k++); x += w; }
    x = -160; while (x < 160) { const w = 9 + Math.floor(r() * 3) * 3; rowHouse(x, x + w, -40, -18.2, 7 + Math.floor(r() * 4) * 1.5, k++); x += w; } }
  { const tg = new THREE.CylinderGeometry(0.55, 0.55, 1.3, 10); tg.translate(0, 0.65, 0); instGeo(scene, tg, kit.mat(0x2a2c2e), TANKS);
    const sg = new THREE.BoxGeometry(2.2, 2.1, 1.8); sg.translate(0, 1.05, 0); instGeo(scene, sg, kit.mat(0xd9cbb4), SHEDS);
  }
  // far city fill
  { const r = rng(9), L = [], R = []; for (let x = -300; x < 300; x += 22) for (let z = -300; z < 300; z += 22) {
      if (z > -60 && z < 70) continue;
      const h = 8 + r() * 14; L.push({ p: [x + 11, h / 2, z + 11], s: [18, h, 18] }); R.push({ p: [x + 11, h + 0.3, z + 11], s: [18.4, 0.6, 18.4] }); }
    instBoxes(scene, kit.mat(0xe6d2b4), L); instBoxes(scene, kit.mat(0xcab79a), R); }
  // street jacarandas (purple canopies), none right in front of the lot
  const jacM = kit.mat(0x9a7ad8), jacM2 = kit.mat(0xb79ae6), trunkM = kit.mat(0x6e5641);
  { const TL = [], C1 = [], C2 = []; const r = rng(17);
    for (let x = -150; x < 150; x += 9) for (const z of [20.4, 29.6]) { if (Math.abs(x) < 10) continue; const s = 0.85 + r() * 0.3; TL.push({ p: [x + r() * 2, 0, z], s: [s, s, s] }); }
    const tg = new THREE.CylinderGeometry(0.16, 0.24, 3.6, 6); tg.translate(0, 1.8, 0);
    const cg1 = new THREE.IcosahedronGeometry(2.1, 0); cg1.translate(0, 4.6, 0); const cg2 = new THREE.IcosahedronGeometry(1.5, 0); cg2.translate(1.1, 5.4, 0.6);
    instGeo(scene, tg, trunkM, TL); instGeo(scene, cg1, jacM, TL); instGeo(scene, cg2, jacM2, TL); }
  // lamp posts
  { const LP = []; for (let x = -150; x < 150; x += 18) if (Math.abs(x + 4) > 9) LP.push({ p: [x + 4, 2.4, 18.6], s: [0.12, 4.8, 0.12] }, { p: [x + 13, 2.4, 31.4], s: [0.12, 4.8, 0.12] }); instBoxes(scene, kit.mat(0x2a2d30), LP, false); }
  const walkers = []; { const r = rng(18); for (let k = 0; k < 50; k++) { const side = k % 2; walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), z: side ? 30.2 + r() * 1.2 : 19.0 + r() * 1.0, x0: -150 + r() * 300, v: (r() > 0.5 ? 1 : -1) * (1.0 + r() * 0.8), ph: r() * 9 }); } }
  const cars = []; { const cc = [0x2f4f7a, 0xe8e2d4, 0x3a3f47, 0x7a8a95, 0xd9a441, 0x5a7a5a, 0x1e8a6a, 0xf2f2f2]; for (let k = 0; k < 16; k++) { const dirn = k % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], cc[k % cc.length], dirn > 0 ? 0 : Math.PI); cars.push({ c, z: dirn > 0 ? 23.2 : 26.8, x0: -150 + k * 19, v: dirn * (10 + (k % 3) * 2) }); } }

  // ---------------- the old jacaranda ----------------
  const TREE = V3(2, 0, 0);
  const tree = new THREE.Group(); tree.position.copy(TREE); scene.add(tree);
  { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 5.2, 7), trunkM); tr.position.y = 2.6; tr.rotation.z = 0.05; tr.castShadow = true; tree.add(tr);
    for (const [a, l] of [[0.7, 2.4], [-0.8, 2.2], [2.4, 2.0]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, l, 5), trunkM); b.position.set(Math.cos(a) * 0.6, 4.9, Math.sin(a) * 0.6); b.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); tree.add(b); }
    const r = rng(23);
    for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = r() * 2.4, s = 1.1 + r() * 0.9; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), k % 3 ? jacM : jacM2); m.position.set(Math.cos(a) * d, 6.2 + r() * 2.6, Math.sin(a) * d); m.castShadow = true; tree.add(m); } }
  // falling petals around the tree
  const PET = 160, petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.12), new THREE.MeshStandardMaterial({ color: 0xb08ae8, side: THREE.DoubleSide, roughness: 0.7 }), PET);
  petals.frustumCulled = false; scene.add(petals);
  const petalD = []; { const r = rng(31); for (let k = 0; k < PET; k++) petalD.push({ a: r() * 6.28, d: 0.5 + r() * 3.6, ph: r(), sp: 0.12 + r() * 0.1, sw: r() * 6 }); }
  const _o = new THREE.Object3D();
  const setPetals = (t, vis, c = TREE, sc = 1) => { petals.visible = vis; if (!vis) return; petalD.forEach((p, i) => { const u = (t * p.sp + p.ph) % 1; _o.position.set(c.x + (Math.cos(p.a + u * 1.5) * p.d + 0.3 * Math.sin(t * 2 + p.sw)) * sc, 8.5 * (1 - u) + 0.05, c.z + Math.sin(p.a + u * 1.5) * p.d * (sc > 1 ? 0.45 : 1)); _o.rotation.set(t * 2 + p.sw, t * 1.3 + p.sw, 0); _o.updateMatrix(); petals.setMatrixAt(i, _o.matrix); }); petals.instanceMatrix.needsUpdate = true; };
  // the clients who love the tree (S3)
  const clients = [0xd9a441, 0x2f4f7a].map((c, k) => ({ p: local(kit, scene, [0, 0, 0], c, 1), ph: k * Math.PI }));
  // light shafts in the courtyard (S5)
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
  const yardShafts = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 12, 0.7), shaftM); m.position.set(0.5 + k * 1.2, 6, -3 + k * 1.8); m.rotation.set(0.35, 0, 0.25); m.visible = false; scene.add(m); yardShafts.push({ m, ph: k * 1.7 }); }

  // ---------------- naive box (S1-S2) ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  { const gm = SM(0xb9bcc0);
    pboxMM(naive, [-5, 0, 17.7], [5, 6, 18], gm); pboxMM(naive, [-5, 0, -18], [5, 6, -17.7], gm);
    pboxMM(naive, [-5, 0, -18], [-4.7, 6, 18], gm); pboxMM(naive, [4.7, 0, -18], [5, 6, 18], gm);
    for (const z of [-12, -6, 0, 6, 12]) pboxMM(naive, [-4.7, 0, z - 0.1], [4.7, 6, z + 0.1], gm); }
  const naiveRoof = pboxMM(naive, [-5, 6, -18], [5, 6.3, 18], SM(0xa9adb2));
  const darkTex = canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.16, '#8a7a5a'); gr.addColorStop(0.32, '#121212'); gr.addColorStop(0.68, '#121212'); gr.addColorStop(0.84, '#8a7a5a'); gr.addColorStop(1, '#fff3c4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  darkTex.wrapS = darkTex.wrapT = THREE.ClampToEdgeWrapping;
  const darkFloor = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 35.4), new THREE.MeshBasicMaterial({ map: darkTex, transparent: true, opacity: 0 }));
  darkFloor.rotation.x = -Math.PI / 2; darkFloor.position.set(0, 0.12, 0); naive.add(darkFloor);
  // measuring bars
  const barM = kit.mat(0xffd34a, { emissive: 0x806000 });
  const barW = kit.rod(scene, [-5, 0.35, 18.4], [5, 0.35, 18.4], 0.09, 0, { material: barM });
  const barD = kit.rod(scene, [5.6, 6.6, 18], [5.6, 6.6, -18], 0.16, 0, { material: barM });
  const barFar = kit.rod(scene, [0, 9.5, 19], [0, 9.5, -12], 0.2, 0, { material: barM });

  // ---------------- the house ----------------
  // front block (street facade pink, courtyard face lilac)
  const front = new THREE.Group(); scene.add(front);
  occ.push(pboxMM(front, [-5, 0, 6], [5, 7.2, 18], [pinkM, pinkM, roofM, roofM, pinkM, lilacM]));
  pboxMM(front, [-5, 7.2, 17.7], [5, 8.2, 18], pinkM); pboxMM(front, [-5, 7.2, 6], [5, 8.2, 6.3], lilacM);       // roof terrace parapets
  pboxMM(front, [-5, 7.2, 6], [-4.7, 8.2, 18], pinkM); pboxMM(front, [4.7, 7.2, 6], [5, 8.2, 18], pinkM);
  kit.box(front, [3.0, 2.6, 0.12], 0x6a4a34, [-2.6, 0, 18.04]);             // garage door
  { const L = []; for (let x = -4.0; x < -1.2; x += 0.3) L.push({ p: [x, 1.3, 18.12], s: [0.05, 2.5, 0.04] }); instBoxes(front, kit.mat(0x553a28), L, false); }
  kit.box(front, [1.1, 2.4, 0.12], 0x4a3626, [2.2, 0, 18.04]);              // front door
  kit.box(front, [3.2, 1.2, 0.12], 0x2b3138, [1.6, 4.5, 18.04]);            // one small upper window
  kit.box(front, [0.6, 2.8, 0.12], 0x2b3138, [-3.6, 3.6, 18.04]);           // one tall slit
  kit.box(front, [2.4, 2.2, 0.08], 0x2b3138, [2.4, 3.2, 5.98]);             // courtyard windows
  kit.box(front, [2.4, 2.2, 0.08], 0x2b3138, [2.4, 0.4, 5.98]);
  // back block: walls with the corridor doorway, pool room inside
  const back = new THREE.Group(); scene.add(back);
  const HB = 6.0;
  occ.push(pboxMM(back, [-5, -0.3, -6.3], [-4.8, HB, -6], [orangeM, whiteM, roofM, roofM, orangeM, whiteM]));
  occ.push(pboxMM(back, [-2.6, -0.3, -6.3], [5, HB, -6], [orangeM, whiteM, roofM, roofM, orangeM, whiteM]));
  occ.push(pboxMM(back, [-4.8, 3.2, -6.3], [-2.6, HB, -6], [orangeM, whiteM, roofM, roofM, orangeM, whiteM]));
  occ.push(pboxMM(back, [-5, -0.3, -18], [5, HB, -17.8], [whiteM, whiteM, roofM, roofM, blueM, orangeM]));
  occ.push(pboxMM(back, [-5, -0.3, -17.8], [-4.8, HB, -6.3], [whiteM, orangeM, roofM, roofM, whiteM, whiteM]));
  occ.push(pboxMM(back, [4.8, -0.3, -17.8], [5, HB, -6.3], [orangeM, whiteM, roofM, roofM, whiteM, whiteM]));
  kit.box(back, [1.6, 3.0, 0.08], 0x2b3138, [1.6, 0.6, -5.96]);              // a window onto the courtyard
  // dining floor, pool, water
  pboxMM(back, [-4.8, -0.25, -9.6], [4.8, 0.03, -6.3], floorM, 1.2);
  pboxMM(back, [-4.8, -0.25, -9.75], [4.8, 0.06, -9.6], whiteM);            // coping
  pboxMM(back, [-4.8, -1.8, -17.8], [4.8, -1.6, -9.75], kit.mat(0x2f7fa6));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 8.05), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.005, -13.78); water.receiveShadow = true; back.add(water);
  // dining table + chairs + two diners
  kit.box(back, [2.6, 0.08, 1.1], 0x5a3d2a, [1.4, 0.76, -7.8]);
  for (const [x, z] of [[0.6, -7.8], [2.2, -7.8]]) kit.box(back, [0.12, 0.76, 0.6], 0x5a3d2a, [x, 0, z]);
  for (const x of [0.6, 1.4, 2.2]) for (const s of [1]) { kit.box(back, [0.45, 0.45, 0.45], 0x7a5236, [x, 0, -7.8 + s * 0.85]); kit.box(back, [0.45, 0.6, 0.08], 0x7a5236, [x, 0.45, -7.8 + s * 1.05]); }
  const diners = [[0.6, -6.95, 0x8a3b4a], [2.2, -6.95, 0x3f6e5a]].map(([x, z, c]) => { const p = local(kit, back, [x, 0, z], c, 1); p.scale.y = 0.72; return p; });
  // ceiling: roof with a skylight slot along the blue wall, hidden behind a soffit
  const roof = new THREE.Group(); back.add(roof);
  occ.push(pboxMM(roof, [-5, HB, -16.6], [5, HB + 0.3, -6], [roofM, roofM, roofM, whiteM, roofM, roofM]));
  pboxMM(roof, [-4.8, HB - 0.9, -16.6], [4.8, HB, -16.3], whiteM);                 // soffit hides the slot
  const slotPanel = pboxMM(roof, [-5, HB, -17.8], [5, HB + 0.3, -16.6], [roofM, roofM, roofM, whiteM, roofM, roofM]);
  const glassSky = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.2), new THREE.MeshBasicMaterial({ color: 0xfff6dc })); glassSky.rotation.x = Math.PI / 2; glassSky.position.set(0, HB + 0.25, -17.2); roof.add(glassSky);
  // the red column: free-standing in the water, stops short of the ceiling
  const COL = V3(1.2, 0, -13.8), COLTOP = 4.4;
  const column = pboxMM(back, [COL.x - 0.45, -1.6, COL.z - 0.45], [COL.x + 0.45, COLTOP, COL.z + 0.45], redM, 1.5);
  // light from the skylight: a sheet of light + a bright patch on the water + a spotlight
  const skyShaftM = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const skyShaft = new THREE.Mesh(new THREE.BoxGeometry(9.4, 1, 0.9), skyShaftM); back.add(skyShaft);
  const patchM = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.6), patchM); patch.rotation.x = -Math.PI / 2; back.add(patch);
  const wallPatch = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.4), patchM); wallPatch.position.set(0, 3, -17.78); back.add(wallPatch);
  const spot = new THREE.SpotLight(0xfff0d0, 0, 22, 0.75, 0.6, 1.0); spot.position.set(0, HB + 0.5, -17.2); back.add(spot); back.add(spot.target);
  const roomL = new THREE.PointLight(0xfff4e4, 30, 18, 1.3); roomL.position.set(0, 4.6, -10); back.add(roomL);
  // ripple rings around the column and across the pool
  const ripM = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const ripples = []; for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), ripM()); m.rotation.x = -Math.PI / 2; m.position.set(k < 3 ? COL.x : -3.5 + k * 1.3, 0.01, k < 3 ? COL.z : -11 - (k % 3) * 2.2); m.visible = false; back.add(m); ripples.push({ m, ph: k * 0.33, col: k < 3 }); }

  // corridor (drops in at S6): x -5..-2.2, z -6..6, slits in the courtyard wall
  const corr = new THREE.Group(); scene.add(corr);
  const CX0 = -4.8, CX1 = -2.6, CH = 4.4;
  pboxMM(corr, [-5, -0.1, -6], [CX0, CH, 6], [yellowM, orangeM, roofM, roofM, yellowM, yellowM]);
  pboxMM(corr, [CX0, -0.1, -6], [CX1, 0.03, 6], stoneM, 1);
  occ.push(pboxMM(corr, [-5, CH, -6], [-2.2, CH + 0.3, 6], [orangeM, orangeM, roofM, yellowM, orangeM, orangeM]));
  const wallMats = [pinkM, yellowM, roofM, roofM, pinkM, pinkM];
  pboxMM(corr, [CX1, -0.1, -6], [-2.2, 0.5, 6], wallMats); pboxMM(corr, [CX1, 3.7, -6], [-2.2, CH, 6], wallMats);
  const SLZ = []; for (let k = 0; k < 11; k++) SLZ.push(-5.2 + k * 1.04);
  { let z = -6; for (const sz of SLZ) { pboxMM(corr, [CX1, 0.5, z], [-2.2, 3.7, sz - 0.11], wallMats); z = sz + 0.11; } pboxMM(corr, [CX1, 0.5, z], [-2.2, 3.7, 6], wallMats); }
  const fillers = SLZ.map(z => pboxMM(corr, [CX1, 0.5, z - 0.11], [-2.2, 3.7, z + 0.11], wallMats));
  const panes = SLZ.map(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.2, 0.22), new THREE.MeshStandardMaterial({ color: 0xcfe2e8, roughness: 0.2, emissive: 0xffc21a, emissiveIntensity: 0 })); m.position.set(-2.4, 2.1, z); corr.add(m); return m; });
  // stripes of yellow light on the corridor floor + thin shafts
  const stripeM = new THREE.MeshBasicMaterial({ color: 0xffc92e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const stripes = SLZ.map(z => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.3), stripeM); m.rotation.set(-Math.PI / 2, 0, 0.35); m.position.set(-3.7, 0.05, z - 0.25); corr.add(m); return m; });
  const cShaftM = new THREE.MeshBasicMaterial({ color: 0xffd860, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const cShafts = SLZ.map(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 0.2), cShaftM); m.position.set(-3.6, 1.8, z - 0.15); m.rotation.set(0, 0.25, -0.62); corr.add(m); return m; });
  const corrL = new THREE.PointLight(0xffd36b, 0, 10, 1.4); corrL.position.set(-3.7, 3.6, -1); corr.add(corrL);
  const corrL2 = new THREE.PointLight(0xffd36b, 0, 10, 1.4); corrL2.position.set(-3.7, 3.6, 4); corr.add(corrL2);
  // a lilac wall on the courtyard side of the east neighbour
  kit.box(scene, [0.06, 9, 12], 0, [4.97, 0, 0], { material: lilacM });
  const strip = flat(2.8, 12, -3.6, 0.01, 0, stoneM); strip.visible = false;
  const yardFloor = flat(7.2, 12, 1.4, 0.02, 0, stoneM); { const uv = yardFloor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 6); } yardFloor.visible = false;
  const lost = local(kit, scene, [-3.7, 0, 3.2], 0x6a4f8a, 1);

  // ---------------- Gus + interview desk (S14) ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GI = V3(2.4, 0, -8.85), GSI = 0.5, GSF = 1.4, GUSF = V3(-1.2, 0.15, 19.9);
  const desk = new THREE.Group(); desk.position.set(GI.x + 0.6, 0, GI.z - 0.3); back.add(desk); desk.visible = false;
  kit.box(desk, [0.9, 0.05, 0.36], 0x8a6a4a, [0, 0.55, 0]); for (const [x, z] of [[-0.4, -0.14], [0.4, -0.14], [-0.4, 0.14], [0.4, 0.14]]) kit.box(desk, [0.05, 0.55, 0.05], 0x5a4030, [x, 0, z]);
  kit.box(desk, [0.32, 0.03, 0.42], 0x9a6a3a, [0.12, 0.6, 0.02]); kit.box(desk, [0.28, 0.02, 0.36], 0xffffff, [0.12, 0.63, 0.02]);
  const stamp = new THREE.Group(); desk.add(stamp); kit.box(stamp, [0.14, 0.08, 0.14], 0x30343a, [0, 0, 0]); kit.box(stamp, [0.05, 0.16, 0.05], 0x8a6a4a, [0, 0.08, 0]);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.1, Y2 = 0.62;
  const YEL = '#ffd34a', ORG = '#ff9a5c', BLU = '#8fd0ff', PUR = '#d9c2ff';
  const wn = {
    ten: wAt(/^(ten|10)/i, 0), wide: wAt(/^wide/i, 0), tree0: wAt(/^tree/i, 0),
    chop: wAt(/^chop/i, 1), box: wAt(/^box/i, 1),
    three: wAt(/^(three|3)/i, 2), dark: wAt(/^dark/i, 2),
    love: wAt(/^love/i, 3), jac: wAt(/^(jacaranda|haka|jaca)/i, 3), anywhere: wAt(/^anywhere/i, 3),
    split: wAt(/^split/i, 4), front: wAt(/^front/i, 4), back4: wAt(/^back/i, 4),
    courtyard: wAt(/^courtyard/i, 5), light5: wAt(/^light/i, 5),
    joining: wAt(/^join/i, 6), corridor: wAt(/^corridor/i, 6),
    slits: wAt(/^slit/i, 7), painted: wAt(/^paint/i, 7), yellow7: wAt(/^yellow/i, 7), fun: wAt(/^fun/i, 7),
    stripes: wAt(/^stripe/i, 8), yellow8: wAt(/^yellow/i, 8),
    dining: wAt(/^dining/i, 9), pool: wAt(/^pool/i, 9),
    back10: wAt(/^back/i, 10), street: wAt(/^street/i, 10),
    skylight: wAt(/^sky/i, 11), see: wAt(/^see/i, 11),
    red: wAt(/^red/i, 12), column: wAt(/^column/i, 12), nothing: wAt(/^nothing/i, 12),
    colour: wAt(/^colou?r/i, 13), pleasure: wAt(/^pleasure/i, 13),
    interview: wAt(/^interview/i, 14), hires: wAt(/^hire/i, 14), spot: wAt(/^spot/i, 14), perch: wAt(/^perch/i, 14),
    shifts: wAt(/^shift/i, 15), day: wAt(/^day/i, 15),
    last: wAt(/^last/i, 16), tree16: wAt(/^tree/i, 16),
  };
  const tFall = (wn.chop ?? T0(1) + 1.1) - 0.1, tBox = (wn.box ?? T0(1) + 3) - 0.9;
  const tDark = (wn.dark ?? T0(2) + 3.8) - 1.2;
  const tUp = T0(3) + 0.1;
  const tRise = (wn.split ?? T0(4) + 1.2) - 0.2;
  const tCorr = (wn.corridor ?? T0(6) + 2.4) - 0.4;
  const tSlit = (wn.slits ?? T0(7) + 2.2) - 0.6, tPaint = (wn.painted ?? T0(7) + 3.4) - 0.5;
  const tSky = (wn.skylight ?? T0(11) + 1.2) - 0.5;
  const tCol = (wn.column ?? T0(12) + 1.0) - 0.4;
  const tAsk = (wn.interview ?? T0(14) + 1) - 0.2, tHire = (wn.hires ?? T0(14) + 2.4) - 0.1, tFly = (wn.spot ?? T0(14) + 3) + 0.1;
  H(lbl('10 M WIDE', { color: YEL }), wn.ten ?? 1.6, T0(1), 0, Y1, 0.11);
  H(lbl('ONE LONG BOX'), wn.box ?? T0(1) + 2.8, T0(2), 0, Y1, 0.09);
  H(lbl('3× DEEPER', { color: YEL }), wn.three ?? T0(2) + 1.4, T0(3), 0, Y1, 0.1);
  H(lbl('DARK MIDDLE', { color: ORG }), wn.dark ?? T0(2) + 3.6, T0(3), 0, Y2, 0.085);
  H(lbl('KEEP THE TREE', { color: PUR }), wn.love ?? T0(3) + 1, T0(4), 0, Y1, 0.09);
  H(lbl('FRONT', { color: YEL }), wn.front ?? T0(4) + 2.2, T0(5), -0.45, Y1, 0.08);
  H(lbl('BACK', { color: BLU }), wn.back4 ?? T0(4) + 3, T0(5), 0.45, Y1, 0.08);
  H(lbl('COURTYARD', { color: PUR }), wn.courtyard ?? T0(5) + 1, T0(6), 0, Y1, 0.09);
  H(lbl('GAP', { color: ORG }), (wn.joining ?? T0(6) + 1) - 0.2, tCorr + 0.3, 0, Y1, 0.1);
  H(lbl('CORRIDOR', { color: YEL }), tCorr + 0.3, T0(7), 0, Y1, 0.1);
  H(lbl('SLITS', { color: BLU }), wn.slits ?? T0(7) + 2, tPaint + 0.2, 0, Y1, 0.1);
  H(lbl('PAINTED GLASS', { color: YEL }), tPaint + 0.2, T0(8), 0, Y1, 0.085);
  H(lbl('YELLOW LIGHT', { color: YEL }), wn.stripes ?? T0(8) + 1.4, T0(9), 0, Y1, 0.09);
  H(lbl('INDOOR POOL', { color: BLU }), wn.pool ?? T0(9) + 3, T0(10), 0, Y1, 0.09);
  H(lbl('FAR FROM STREET', { color: ORG }), wn.back10 ?? T0(10) + 1.2, T0(11), 0, Y1, 0.08);
  H(lbl('HIDDEN SKYLIGHT', { color: YEL }), wn.skylight ?? T0(11) + 1.2, T0(12), 0, Y1, 0.08);
  H(lbl('HOLDS UP NOTHING', { color: YEL }), wn.nothing ?? T0(12) + 3, T0(13), 0, Y1, 0.08);
  H(lbl('JUST FOR PLEASURE', { color: PUR }), wn.pleasure ?? T0(13) + 3.6, T0(14), 0, Y1, 0.08);
  H(kit.bubble(scene, 'Skills?', [0, 0, 0], 1), tAsk + 0.1, tHire, -0.15, -0.45, 0.08);
  H(lbl('HIRED!', { color: YEL }), tHire + 0.15, T0(15), 0, Y1, 0.12);
  H(lbl('MORNING', { color: BLU }), T0(15) + 0.4, T0(15) + 2.4, 0, Y1, 0.09);
  H(lbl('EVENING', { color: ORG }), T0(15) + 2.4, T0(16), 0, Y1, 0.09);
  H(lbl('HIS LAST HOUSE', { color: YEL }), wn.last ?? T0(16) + 1, T0(17), 0, Y1, 0.085);
  H(lbl('CASA GILARDI'), T0(17) + 0.3, END + 1, 0, 1.3, 0.075);
  H(lbl('Mexico City', { color: '#ffe9c2' }), T0(17) + 0.8, T0(18), 0, 0.92, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.5, END + 1, 0.3, -0.47, 0.085);

  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });

  on(t => {
    const gold = t < T0(16) ? 0 : t < T0(17) ? 0.4 * prog(t, T0(16) + 0.3, 3) : lerp(0.4, 1, prog(t, T0(17), 1.2));
    setGolden(gold);
    camera.near = 0.1;
    // street life
    const quiet = t >= T0(17);
    cars.forEach(o => { const x = ((o.x0 + t * o.v + 150) % 300 + 300) % 300 - 150; o.c.position.set(x, 0, o.z); o.c.visible = !(quiet && Math.abs(x) < 22); });
    walkers.forEach(o => { const x = ((o.x0 + t * o.v + 150) % 300 + 300) % 300 - 150; o.p.position.set(x, 0.15 + Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; o.p.visible = !(t >= T0(18) - 0.01 && Math.abs(x - GUSF.x) < 9 && o.z < 21); });
    // phases
    const naiveOn = t >= T0(1) && t < T0(3) + 0.6;
    const houseK = t < T0(4) ? 0 : prog(t, tRise, 1.4, ease.out);
    const houseOn = houseK > 0.001;
    // tree: falls in S1, springs back in S3
    const fallK = t >= T0(1) && t < T0(3) ? prog(t, tFall, 0.9, ease.in) : 0;
    const upK = t >= T0(3) && t < T0(4) ? 1 - prog(t, tUp, 0.8, ease.back) : 0;
    tree.rotation.set((Math.PI / 2 - 0.08) * Math.max(fallK, upK), 0, 0.02 * Math.sin(t * 1.3));
    tree.visible = !(t >= T0(1) && t < T0(3) && fallK > 0.99 && t > tBox + 0.4);
    if (t >= T0(17)) setPetals(t, true, V3(GUSF.x + 1, 0, 21.5), 2.2); else setPetals(t, tree.visible && fallK < 0.2 && !(t >= T0(8) && t < T0(16)));
    // naive box
    naive.visible = naiveOn;
    if (naiveOn) {
      const inK = t < T0(3) ? prog(t, tBox, 0.9, ease.out) : 1 - prog(t, T0(3), 0.5, ease.in);
      naive.position.y = 22 * (1 - inK) * (t < T0(3) ? 1 : 0); naive.scale.y = t < T0(3) ? 1 : Math.max(0.01, 1 - prog(t, T0(3), 0.5, ease.in)); naive.visible = inK > 0.01;
      const dk = t >= T0(2) ? prog(t, T0(2) + 0.3, 0.8) : 0;
      naiveRoof.visible = dk < 0.5;
      darkFloor.material.opacity = t >= T0(2) && t < T0(3) ? prog(t, tDark, 0.8) : 0;
    }
    lotGround.visible = !houseOn;
    // bars
    kit.growRod(barW, t < T0(1) ? prog(t, (wn.ten ?? 1.6) - 0.5, 0.8, ease.out) : 0);
    kit.growRod(barD, t >= T0(2) && t < T0(3) ? prog(t, (wn.three ?? T0(2) + 1.4) - 0.6, 1.0, ease.out) : 0);
    kit.growRod(barFar, t >= T0(10) && t < T0(11) ? prog(t, (wn.back10 ?? T0(10) + 1) - 0.6, 1.0, ease.out) : 0);
    // clients circle the tree (S3)
    clients.forEach(o => { const v = t >= T0(3) && t < T0(4); o.p.visible = v; if (!v) return; const a = t * 1.4 + o.ph; o.p.position.set(TREE.x + Math.cos(a) * 1.6, Math.abs(Math.sin(t * 7 + o.ph)) * 0.1, TREE.z + Math.sin(a) * 1.6); o.p.rotation.y = -a; });
    // front + back blocks rise (S4)
    front.visible = back.visible = houseOn;
    front.scale.y = Math.max(0.01, houseK); back.scale.y = Math.max(0.01, t < T0(4) ? 0 : prog(t, tRise + 0.6, 1.4, ease.out));
    yardFloor.visible = strip.visible = houseOn;
    yardShafts.forEach(o => { const v = t >= T0(5) && t < T0(7); o.m.visible = v; if (v) { o.m.material.opacity = 0.12 + 0.05 * Math.sin(t * 2 + o.ph); o.m.rotation.z = 0.25 + 0.05 * Math.sin(t * 0.7 + o.ph); } });
    // corridor drops in (S6)
    const cK = t < T0(6) ? 0 : prog(t, tCorr, 0.8, ease.out);
    corr.visible = cK > 0.001; corr.position.y = 14 * (1 - cK);
    lost.visible = t >= T0(6) && t < tCorr + 0.2; if (lost.visible) { lost.rotation.y = 0.8 * Math.sin(t * 3); lost.position.y = Math.abs(Math.sin(t * 6)) * 0.08; }
    // slits open, glass turns yellow (S7)
    SLZ.forEach((z, k) => {
      const op = t < T0(7) ? 0 : prog(t, tSlit + k * 0.06, 0.4, ease.out);
      fillers[k].visible = op < 0.99; fillers[k].scale.y = Math.max(0.01, 1 - op);
      const py = t < T0(7) ? 0 : prog(t, tPaint + k * 0.12, 0.35);
      panes[k].visible = op > 0.01; panes[k].material.color.setHex(py > 0.5 ? 0xffc928 : 0xcfe2e8); panes[k].material.emissiveIntensity = 0.9 * py;
    });
    const glowC = t < T0(7) ? 0 : prog(t, tPaint + 0.6, 1.2);
    stripeM.opacity = glowC * (0.5 + 0.12 * Math.sin(t * 3)); cShaftM.opacity = glowC * (0.1 + 0.04 * Math.sin(t * 2.3));
    stripes.forEach((m, k) => { m.position.x = -3.7 + 0.25 * Math.sin(t * 0.8 + k); });
    corrL.intensity = corrL2.intensity = 14 * glowC;
    // pool room: skylight, light sheet, column, ripples
    const skyK = t < T0(11) ? 0 : prog(t, tSky, 0.9);
    slotPanel.position.x = 10 * skyK; slotPanel.visible = skyK < 0.99; glassSky.visible = skyK > 0.01;
    roof.visible = !(t >= T0(10) && t < T0(11));
    const day = t >= T0(15) ? prog(t, T0(15) + 0.2, T1(15) - T0(15) - 0.3, ease.inOut) : 0.3;
    const lz = lerp(-16.4, -11.6, day) + 0.2 * Math.sin(t * 0.9);        // where the light lands on the water
    { const top = V3(0, HB, -17.2), bot = V3(0, 0, lz), mid = top.clone().add(bot).multiplyScalar(0.5), len = top.distanceTo(bot);
      skyShaft.position.copy(mid); skyShaft.scale.set(1, len, 1); skyShaft.rotation.set(Math.atan2(bot.z - top.z, top.y - bot.y), 0, 0);
      patch.position.set(0, 0.012, lz); spot.target.position.set(COL.x, 0, lz); }
    const warm = new THREE.Color(0xfff6e6).lerp(new THREE.Color(0xff9a50), day);
    skyShaftM.color.copy(warm); patchM.color.copy(warm); spot.color.copy(warm);
    skyShaftM.opacity = skyK * (0.13 + 0.03 * Math.sin(t * 2.1)); patchM.opacity = skyK * (0.35 + 0.1 * Math.sin(t * 3.3));
    wallPatch.position.y = lerp(4.2, 1.6, day); wallPatch.scale.y = 1;
    spot.intensity = 160 * skyK;
    blueM.emissive.setHex(t >= T0(15) ? 0x0a1f55 : 0x0a1f55); blueM.emissiveIntensity = 0.35 + 0.35 * skyK * (t >= T0(15) ? 1 - day * 0.6 : 0.6);
    redM.emissiveIntensity = 0.45 + (t >= T0(15) ? 0.5 * day : 0);
    const colK = t < T0(12) ? 0 : prog(t, tCol, 1.3, ease.out);
    column.visible = colK > 0.01; column.position.y = (COLTOP + 1.6) / 2 - 1.6 - (1 - colK) * 6;
    waterTex.offset.set(t * 0.035, t * 0.022);
    const ripOn = t >= T0(9) && t < T0(16);
    ripples.forEach(rp => { rp.m.visible = ripOn && (!rp.col || colK > 0.5); if (!rp.m.visible) return; const p = (t * 0.5 + rp.ph) % 1; const s = (rp.col ? 0.6 : 0.2) + p * (rp.col ? 2.6 : 1.6); rp.m.scale.set(s, s, 1); rp.m.material.opacity = 0.5 * (1 - p); });
    diners.forEach((p, i) => { p.rotation.y = 0.4 * Math.sin(t * 1.4 + i * 2); });

    // ---------------- Gus: interview (S14), perched (S15), ending (S18) ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    desk.visible = t >= T0(14) && t < T0(15);
    stamp.position.set(-0.2, 0.6 + (t > tHire - 0.3 && t < tHire + 0.1 ? 0.25 * (1 - prog(t, tHire - 0.3, 0.4, ease.in)) : 0), 0.05);
    if (t >= T0(14) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(GSI);
      const top = V3(COL.x - 0.05, COLTOP, COL.z);
      const fk = t < tFly ? 0 : prog(t, tFly, 1.1, ease.inOut);
      const p = GI.clone().lerp(top, fk); p.y += Math.sin(fk * Math.PI) * 1.4;
      gus.position.copy(p);
      gus.rotation.y = fk >= 1 ? -1.7 + 0.15 * Math.sin(t * 1.5) : Math.PI / 2 - 1.2;
      if (fk > 0 && fk < 1) { gus.userData.flap(t, true); }
      else fold();
      if (t < tFly) { head.rotation.z = t < tHire ? -0.15 + 0.12 * Math.sin(t * 5) : 0.35 * Math.abs(Math.sin(t * 9)); head.rotation.x = 0.2 * Math.sin(t * 2.7); }
      else if (fk >= 1) { head.rotation.y = 0.35 * Math.sin(t * 1.6); gus.position.y += Math.abs(Math.sin(t * 2.4)) * 0.03; }
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 1.1;
      head.rotation.y = -0.35 + 0.15 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.85, -0.45, clamp((t - T0(18)) / (END - T0(18))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  // hook: fast and low along the street, then swing up over the empty lot
  const hookP = new THREE.CatmullRomCurve3([V3(-95, 2.4, 22.9), V3(-55, 2.4, 22.9), V3(-22, 2.7, 23.4), V3(-6, 5.5, 26), V3(3, 10, 28)]);
  const hookL = new THREE.CatmullRomCurve3([V3(-60, 2.6, 22.2), V3(-20, 2.8, 21.8), V3(-4, 3, 18), V3(0, 2.5, 6), V3(1, 2.5, 0)]);

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.006 * Math.sin(t * 4.7) + 0.0035 * Math.sin(t * 11.3)); cam.rotateX(0.005 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const P = v => [v.x, v.y, v.z];
  dir
    // S0 hook
    .follow(0, (t, u) => { const k = ease.out(clamp(u * 1.0)); const kk = clamp(0.55 * u + 0.45 * k); return { pos: P(hookP.getPoint(kk)), look: P(hookL.getPoint(Math.min(1, kk + 0.05))) }; }, { fov: 66 })
    // S1-S2 tree falls, the long box slides in; rise to a top-down view as the middle goes dark
    .follow(T0(1), (t, u) => { const k = clamp((t - T0(1)) / (T1(2) - T0(1))), e = ease.inOut(k); const a = lerp(0.5, -1.2, e);
      return { pos: [Math.sin(a) * lerp(26, 6, e), lerp(14, 52, e), lerp(2, 0, e) + Math.cos(a) * lerp(26, 6, e)], look: [0, lerp(3, 0, e), lerp(0, -1, e)] }; }, { fov: 62 })
    // S3 close on the tree springing back, clients circling
    .follow(T0(3), (t, u) => { const a = lerp(0.5, -1.1, u), r = lerp(5.2, 4.6, u); return { pos: [TREE.x + Math.sin(a) * r, lerp(2.4, 4.2, u), TREE.z + Math.cos(a) * r], look: [TREE.x, lerp(3.5, 5.0, u), TREE.z] }; }, { fov: 66 })
    // S4 the two blocks rise: high orbit
    .follow(T0(4), (t, u) => { const a = lerp(0.75, 0.2, u), r = lerp(32, 27, u); return { pos: [Math.sin(a) * r, lerp(20, 17, u), Math.cos(a) * r], look: [0, 3, 0] }; }, { fov: 62 })
    // S5 crane down into the courtyard corner, looking up at the jacaranda
    .follow(T0(5), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(4.3, 4.1, e), lerp(15, 1.8, e), lerp(5.3, 5.1, e)], look: [lerp(1, 1.4, e), lerp(2, 6.5, e), lerp(-1, -2, e)] }; }, { fov: 66 })
    // S6 the gap, then the corridor drops in
    .follow(T0(6), (t, u) => ({ pos: [4.2, lerp(2.6, 3.4, u), lerp(-5.0, 5.0, u)], look: [-3.4, lerp(3.0, 2.0, u), lerp(-3, 3, u)] }), { fov: 66 })
    // S7 track along the slit wall from the courtyard
    .follow(T0(7), (t, u) => ({ pos: [lerp(0.6, 0.0, u), lerp(1.4, 2.4, u), lerp(4.8, -4.6, u)], look: [-2.3, lerp(2.0, 2.4, u), lerp(2.6, -5.8, u)] }), { fov: 64 })
    // S8 inside the corridor: through the bars of yellow light
    .follow(T0(8), (t, u) => ({ pos: [lerp(-3.4, -3.9, u), lerp(2.6, 1.5, u), lerp(5.4, -2.6, u)], look: [lerp(-3.0, -4.2, u), lerp(0.6, 1.2, u), lerp(0.5, -7, u)] }), { fov: 68 })
    // S9 out of the corridor into the dining room, the pool ahead
    .follow(T0(9), (t, u) => ({ pos: [lerp(-3.7, -2.7, u), lerp(1.8, 2.1, u), lerp(-3.2, -8.4, u)], look: [lerp(-3.7, 1.2, u), lerp(1.6, 1.4, u), lerp(-10, -14.5, u)] }), { fov: 68 })
    // S10 overhead, roof off: the room sits at the back, far from the street
    .follow(T0(10), (t, u) => ({ pos: [lerp(19, 3, u), lerp(20, 27, u), lerp(29, 0, u)], look: [0, 0, lerp(-4, -10, u)] }), { fov: 60 })
    // S11 inside, tilt up to the hidden slot
    .follow(T0(11), (t, u) => ({ pos: [lerp(-3.8, -1.4, u), lerp(1.6, 1.4, u), lerp(-6.9, -9.0, u)], look: [lerp(0, 0.5, u), lerp(2.2, 5.2, ease.inOut(u)), lerp(-14, -16.8, u)] }), { fov: 70 })
    // S12-S13 the column rises; then a low orbit at water level
    .follow(T0(12), (t, u) => {
      const a0 = 0.9, r0 = 2.8, start = V3(COL.x + Math.sin(a0) * r0, 0.35, COL.z + Math.cos(a0) * r0);
      if (t < T0(13)) { const k = ease.cruise(clamp((t - T0(12)) / (T0(13) - T0(12)))); const p = V3(4.0, 2.4, -7.2).lerp(start, k); return { pos: P(p), look: [COL.x, lerp(1.2, 2.0, k), COL.z] }; }
      const k = clamp((t - T0(13)) / (T0(14) - T0(13))), a = lerp(a0, -2.0, ease.cruise(k));
      return { pos: [COL.x + Math.sin(a) * r0, lerp(0.35, 0.6, k), COL.z + Math.cos(a) * r0], look: [COL.x, lerp(2.0, 3.0, k), COL.z] };
    }, { fov: 70 })
    // S14 the job interview, then Gus flies to the top of the column
    .follow(T0(14), (t, u) => { const fk = t < tFly ? 0 : prog(t, tFly, 1.1, ease.inOut); return { pos: [lerp(4.55, 3.5, u), lerp(1.8, 2.4, fk), lerp(-6.55, -7.4, u)], look: [lerp(1.9, COL.x + 0.2, fk), lerp(1.2, 3.8, fk), lerp(-10.8, -13.2, fk)] }; }, { fov: 52 })
    // S15 time-lapse: the light slides across the blue wall and the red column
    .follow(T0(15), (t, u) => ({ pos: [lerp(-4.2, -1.8, u), lerp(1.6, 3.4, u), lerp(-6.7, -9.2, u)], look: [lerp(-1, 2.5, u), lerp(2.0, 3.4, u), -16] }), { fov: 70 })
    // S16 rise over the house
    .follow(T0(16), (t, u) => ({ pos: [lerp(13, 7, u), lerp(9, 30, u), lerp(30, 22, u)], look: [0, lerp(5, 2, u), lerp(8, -4, u)] }), { fov: 62 })
    // S17 golden hour reveal from the street
    .follow(T0(17), (t, u) => ({ pos: [lerp(-32, -5, u), lerp(2.7, 3.0, u), 27.6], look: [lerp(-6, 0, u), lerp(5, 6.5, u), 18] }), { fov: 64 })
    // S18 Gus on the pavement, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(11.0, 10.4, clamp((t - T0(18)) / (END - T0(18)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.22 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.22 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.ten, wn.box, wn.three, wn.dark, wn.love, wn.split, wn.courtyard, wn.corridor, wn.yellow7, wn.stripes, wn.pool, wn.street, wn.skylight, wn.nothing, wn.pleasure, wn.hires, wn.shifts, wn.last, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tFall + 0.8, type: 'thud' }, { t: tBox + 0.8, type: 'thud' }, { t: tRise + 1.2, type: 'thud' }, { t: tCorr + 0.7, type: 'thud' }, { t: tPaint + 1.2, type: 'ding' }, { t: tSky + 0.8, type: 'ding' }, { t: tCol + 1.1, type: 'thud' }, { t: tHire + 0.1, type: 'ding' });

  scene.updateMatrixWorld(true);
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 10.4, GUSF.y + 3.2, GUSF.z + dz * 10.4], [GUSF.x, GUSF.y + 1, GUSF.z], 1.0)) console.error('casa-gilardi: blocked final view'); }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

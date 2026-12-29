// Barcelona Pavilion (1929) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the travertine plinth spans x -28..28, z -10..10 (top at PY). Front steps at z 10..12.8 face the fair avenue
// (z 16..46, fountains along z 31). The main roof covers x -6.5..20.5, z -7.5..6.5 on eight chrome cross columns.
// Large pool front-left, small walled pool + statue back-right. A hill with a domed palace rises behind (z < -40).
// The stone-yard flashback (S9) is a separate little set at x = HX.
import { instBoxes, instGeo, canvasTex, withFollow, placeHud, local, headPivot } from './lib.js';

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
  const PY = 1.1, WH = 3.1, RB = PY + WH, HX = 600;
  const occ = [];

  // ---------------- textures + materials ----------------
  const envTex = canvasTex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb2e0'); gr.addColorStop(0.45, '#e9f2fb'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.52, '#b9ad98'); gr.addColorStop(1, '#6d6255');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(3); for (let k = 0; k < 40; k++) { g.fillStyle = r() > 0.5 ? '#3d4650' : '#d9cdb5'; const x = r() * w, bw = 2 + r() * 8, bh = 6 + r() * 20; g.fillRect(x, 64 - bh, bw, bh); }
  });
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  const travTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const r = rng(7); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(150,140,120,${0.15 + r() * 0.3})`; g.fillRect(0, r() * h, w, 1 + r() * 2); }
    g.fillStyle = 'rgba(120,110,95,0.6)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
  });
  const veinTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h);
    const r = rng(11); g.lineWidth = 1.5;
    for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(255,255,255,${0.4 + r() * 0.5})`; g.beginPath(); let x = r() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (r() - 0.5) * 18; y += 8; g.lineTo(x, y); } g.stroke(); }
    for (let k = 0; k < 10; k++) { g.strokeStyle = 'rgba(60,60,60,0.5)'; g.beginPath(); let x = 0, y = r() * h; g.moveTo(x, y); while (x < w) { y += (r() - 0.5) * 14; x += 8; g.lineTo(x, y); } g.stroke(); }
  });
  const onyxTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 16; k++) { g.strokeStyle = k % 2 ? 'rgba(255,255,255,0.8)' : 'rgba(150,150,150,0.55)'; g.lineWidth = 2 + (k % 3); g.beginPath(); g.ellipse(64, 64, 6 + k * 4.2, 4 + k * 3.4, 0.3, 0, Math.PI * 2); g.stroke(); }
  });
  const winTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#58606a'; g.fillRect(18, 14, 28, 36); g.fillStyle = '#c9c9c9'; g.fillRect(14, 50, 36, 4); });
  const M = (o) => new THREE.MeshStandardMaterial(o);
  const travM = M({ map: travTex, color: 0xf0e3c8, roughness: 0.8 });
  const greenM = M({ map: veinTex, color: 0x3d7a62, roughness: 0.3, metalness: 0.05, envMap: envTex, envMapIntensity: 0.4 });
  const onyxM = M({ map: onyxTex, color: 0xf7c35e, roughness: 0.25, emissive: 0xffa83a, emissiveMap: onyxTex, emissiveIntensity: 0.15, envMap: envTex, envMapIntensity: 0.4 });
  const glassM = M({ color: 0x55656d, transparent: true, opacity: 0.6, roughness: 0.08, metalness: 0.3, envMap: envTex, depthWrite: false });
  const milkM = M({ color: 0xeef3f2, transparent: true, opacity: 0.82, roughness: 0.2, envMap: envTex, envMapIntensity: 0.5 });
  const plasterM = M({ color: 0xf4f0e8, roughness: 0.9 });
  const chromeM = M({ color: 0xe9edf2, metalness: 1, roughness: 0.12, envMap: envTex, envMapIntensity: 1.2 });
  const roofM = M({ color: 0xf6f4ef, roughness: 0.85, emissive: 0xb8b2a6, emissiveIntensity: 0.55 });
  const waterM = M({ color: 0x5aa9c8, roughness: 0.12, metalness: 0.25, envMap: envTex, transparent: true, opacity: 0.92 });
  const blackPoolM = M({ color: 0x1a2026, roughness: 0.08, metalness: 0.4, envMap: envTex });
  const bronzeM = M({ color: 0x8a5d33, metalness: 0.7, roughness: 0.35, envMap: envTex });
  const basinM = kit.mat(0x8c8a84);
  const brickM = M({ map: winTex, color: 0xa65a42, roughness: 0.9 });
  const paleM = M({ map: winTex, color: 0xece2cc, roughness: 0.9 });
  winTex.repeat.set(1, 1);

  const flat = (w, d, x, y, z, m, par = scene) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; par.add(p); return p; };
  // facade box with window texture repeated per bay
  const wbox = (par, [w, h, d], [x, y, z], m, bay = 4, bayH = 4) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / bay, uv.getY(i) * dims[f][1] / bayH); }
    const tx = m.map; const mm = m; const mesh = new THREE.Mesh(g, mm); mesh.position.set(x, y + h / 2, z); mesh.castShadow = mesh.receiveShadow = true; par.add(mesh); return mesh;
  };
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;

  // ---------------- the fairground ----------------
  const groundTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d2c8b4'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); g.fillStyle = '#ece6da'; g.fillRect(34, 34, 30, 30); });
  groundTex.repeat.set(1000, 1000);
  flat(4000, 4000, 0, -0.02, 0, M({ map: groundTex, color: 0xd8ccb2, roughness: 0.9 }));
  const paveTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); g.fillStyle = '#aaaaaa'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(0, 31, w, 2); g.fillRect(31, 0, 2, h); });
  paveTex.repeat.set(140, 10);
  flat(420, 30, 0, 0.0, 31, M({ map: paveTex, color: 0xf2e6d0, roughness: 0.85 }));   // the avenue
  { const L = []; for (let x = -210; x < 210; x += 3) for (const z of [17, 45]) L.push({ p: [x, 0.03, z], s: [2.6, 0.05, 1.2] }); instBoxes(scene, kit.mat(0xb7a88c), L, false); }
  const gravel = flat(60, 26, 0, 0.01, 0, kit.mat(0xc2b49a));                    // the empty plot
  { const L = []; for (const [x, z] of [[-28, -11], [28, -11], [-28, 11], [28, 11]]) L.push({ p: [x, 0.5, z], s: [0.15, 1, 0.15] });
    L.push({ p: [0, 0.8, 11], s: [56, 0.03, 0.03] }, { p: [0, 0.8, -11], s: [56, 0.03, 0.03] }, { p: [-28, 0.8, 0], s: [0.03, 0.03, 22] }, { p: [28, 0.8, 0], s: [0.03, 0.03, 22] });
    const stakes = instBoxes(scene, kit.mat(0xd9a441), L, false); stakes.userData.plot = true; var plotStakes = stakes; }
  // fountains down the avenue
  const jets = [];
  const jetM = M({ color: 0xdff2fb, transparent: true, opacity: 0.75, roughness: 0.1, emissive: 0x9fd6f0, emissiveIntensity: 0.2 });
  for (let x = -150; x <= 150; x += 25) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.7, 20), basinM); b.position.set(x, 0.35, 31); b.castShadow = b.receiveShadow = true; scene.add(b);
    const wv = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.05, 20), waterM); wv.position.set(x, 0.66, 31); scene.add(wv);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, r = k === 0 ? 0 : 1.6; const j = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 1, 8), jetM); j.geometry.translate(0, 0.5, 0); j.position.set(x + Math.cos(a) * r * (k ? 1 : 0), 0.66, 31 + Math.sin(a) * r * (k ? 1 : 0)); scene.add(j); jets.push({ j, h: k === 0 ? 5 : 2.4, ph: x * 0.1 + k }); }
  }
  // lamps + trees along the avenue
  { const LP = [], LH = []; for (let x = -200; x < 200; x += 12) for (const z of [18.5, 43.5]) { LP.push({ p: [x, 2.2, z], s: [0.14, 4.4, 0.14] }); LH.push({ p: [x, 4.5, z], s: [0.5, 0.5, 0.5] }); }
    instBoxes(scene, kit.mat(0x2a2d30), LP, false); instBoxes(scene, kit.mat(0xfff1c8, { emissive: 0xffe0a0, emissiveIntensity: 0.4 }), LH, false);
    const tr = new THREE.CylinderGeometry(0.2, 0.28, 2.4, 6); tr.translate(0, 1.2, 0); const cr = new THREE.IcosahedronGeometry(2.2, 0); cr.translate(0, 4.0, 0);
    const TL = []; for (let x = -200; x < 200; x += 9) { if (Math.abs(x) < 34) continue; TL.push({ p: [x, 0, 14.5] }); } for (let x = -200; x < 200; x += 9) TL.push({ p: [x + 4, 0, 48] });
    instGeo(scene, tr, kit.mat(0x8a6a4a), TL); instGeo(scene, cr, kit.mat(0x6f9e55), TL); }
  // other exhibition halls across the avenue and beside the plot
  { const r = rng(5); for (let x = -190; x < 190; x += 38) { const w = 28 + r() * 6, h = 10 + r() * 6;
      occ.push(wbox(scene, [w, h, 22], [x + 19, 0, 66], r() > 0.5 ? paleM : brickM, 4, 4));
      kit.box(scene, [w + 1, 1, 23], 0xe6dccb, [x + 19, h, 66]);
      const C = []; for (let k = 0; k < 8; k++) C.push({ p: [x + 19 - w / 2 + 2 + k * (w - 4) / 7, h / 2 - 0.5, 54.6], s: [0.7, h - 1, 0.7] }); instBoxes(scene, kit.mat(0xf1eadb), C);
      // bunting of plain coloured pennants
      const P = [[], [], []]; for (let k = 0; k < 14; k++) P[k % 3].push({ p: [x + 19 - w / 2 + 1 + k * (w - 2) / 13, h - 1.2, 54.2], s: [0.9, 0.9, 0.05] });
      [0xd9a441, 0x2f6fa8, 0x3f8f6a].forEach((c, i) => instBoxes(scene, kit.mat(c), P[i], false)); } }
  for (const sx of [-1, 1]) { occ.push(wbox(scene, [30, 12, 26], [sx * 52, 0, -2], paleM, 4, 4)); kit.box(scene, [31, 1, 27], 0xe6dccb, [sx * 52, 12, -2]); }
  // two tall brick towers at the far end of the avenue
  for (const z of [22, 40]) { kit.box(scene, [6, 44, 6], 0xb0613f, [125, 0, z]); const p = new THREE.Mesh(new THREE.ConeGeometry(4.4, 8, 4), kit.mat(0x8a4a33)); p.rotation.y = Math.PI / 4; p.position.set(125, 48, z); scene.add(p);
    const B = []; for (let y = 6; y < 42; y += 5) B.push({ p: [125, y, z], s: [6.3, 0.4, 6.3] }); instBoxes(scene, kit.mat(0xe6dccb), B, false); }
  // the hill behind with a domed palace on top
  { const hill = new THREE.Mesh(new THREE.BoxGeometry(600, 2, 160), kit.mat(0x8fb36a)); hill.rotation.x = 0.26; hill.position.set(0, 18, -110); hill.receiveShadow = true; scene.add(hill);
    kit.box(scene, [600, 40, 200], 0x8fb36a, [0, 0, -270]);
    const r = rng(9), tr = new THREE.CylinderGeometry(0.3, 0.4, 3, 6); tr.translate(0, 1.5, 0); const cr = new THREE.IcosahedronGeometry(3, 0); cr.translate(0, 5, 0); const TL = [];
    for (let k = 0; k < 160; k++) { const x = (r() - 0.5) * 400, z = -45 - r() * 140; if (Math.abs(x) < 26 && z > -160) continue; const y = clamp((-z - 30) * Math.tan(0.26), 0, 40); TL.push({ p: [x, y, z], s: [1, 0.8 + r() * 0.6, 1] }); }
    instGeo(scene, tr, kit.mat(0x7a5f45), TL); instGeo(scene, cr, kit.mat(0x5f8f4a), TL);
    const ST = []; for (let k = 0; k < 40; k++) { const z = -40 - k * 3, y = clamp((-z - 30) * Math.tan(0.26), 0, 40); ST.push({ p: [0, y / 2, z], s: [16, y + 0.2, 3.2] }); } instBoxes(scene, kit.mat(0xe2d6bd), ST);
    occ.push(wbox(scene, [110, 22, 40], [0, 40, -190], paleM, 5, 5));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xb9b2a3)); dome.position.set(0, 66, -190); scene.add(dome);
    kit.box(scene, [26, 4, 26], 0xe6dccb, [0, 62, -190]);
    for (const [x, z] of [[-50, -172], [50, -172], [-50, -208], [50, -208]]) { kit.box(scene, [8, 36, 8], 0xe6dccb, [x, 40, z]); const c = new THREE.Mesh(new THREE.ConeGeometry(4, 8, 8), kit.mat(0xb9b2a3)); c.position.set(x, 80, z); scene.add(c); } }
  // fair visitors and a few cars on the service road
  const walkers = []; { const r = rng(18); for (let k = 0; k < 90; k++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), z: 19 + r() * 24, x0: -200 + r() * 400, v: (r() > 0.5 ? 1 : -1) * (1 + r() * 0.8), ph: r() * 9 }); }
  flat(420, 7, 0, 0.012, 50.5, kit.mat(0x5a5d62));
  const cars = []; { const cc = [0x2f4f7a, 0x1d1f22, 0x6b2f3a, 0x3f5e4a, 0xd9c9a1]; for (let k = 0; k < 10; k++) { const d = k % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, 0], cc[k % 5], d > 0 ? 0 : Math.PI), z: d > 0 ? 49 : 52, x0: -200 + k * 41, v: d * 7 }); } }

  // ---------------- the closed hall (S1-S3) ----------------
  const hall = new THREE.Group(); scene.add(hall);
  const hallInner = new THREE.Group(); hall.add(hallInner);
  const HW = 20, HD = 9, HH = 8;
  const hallM = kit.mat(0xe9e1d0);
  const hallWalls = [];
  const mkHW = (pos, size, axis, sgn) => { const p = new THREE.Group(); p.position.set(...pos); hallInner.add(p); const m = kit.box(p, size, 0, [0, 0, 0], { material: hallM }); hallWalls.push({ p, axis, sgn }); return p; };
  const fw = mkHW([0, 0, HD], [HW * 2, HH, 0.4], 'x', 1), bw = mkHW([0, 0, -HD], [HW * 2, HH, 0.4], 'x', -1);
  mkHW([-HW, 0, 0], [0.4, HH, HD * 2], 'z', 1); mkHW([HW, 0, 0], [0.4, HH, HD * 2], 'z', -1);
  kit.box(fw, [HW * 2 - 6, 1.4, 0.2], 0x2b4f7a, [0, HH - 2.4, 0.25]);
  const doors = []; for (const x of [-1.6, 1.6]) { const d = new THREE.Group(); d.position.set(x * 2, 0, 0.3); fw.add(d); kit.box(d, [3.2, 4.4, 0.15], 0x5a3b2a, [-Math.sign(x) * 1.6, 0, 0]); doors.push({ d, s: Math.sign(x) }); }
  const hallRoof = kit.box(hallInner, [HW * 2 + 0.6, 0.5, HD * 2 + 0.6], 0xb9b2a3, [0, HH, 0]);
  const caseList = [], cases = new THREE.Group(); hallInner.add(cases);
  { const B = [], G = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = -12 + i * 6, z = -4.5 + j * 4.5; B.push({ p: [x, 0.45, z], s: [2.4, 0.9, 1.4] }); G.push({ p: [x, 1.4, z], s: [2.3, 1.0, 1.3] }); }
    instBoxes(cases, kit.mat(0x6b4a33), B); instBoxes(cases, M({ color: 0xcfe6f0, transparent: true, opacity: 0.35, roughness: 0.05, envMap: envTex, depthWrite: false }), G, false); }
  const hallFolk = [[-9, 2.2, 0x2f4f7a], [-3, -2.2, 0xd9a441], [4, 2.2, 0x8a3b4a], [10, -2.2, 0x3f6e5a]].map(([x, z, c], k) => ({ p: local(kit, hallInner, [x, 0, z], c, 1), x, z, k }));

  // ---------------- the pavilion ----------------
  const pav = new THREE.Group(); scene.add(pav);
  const plinthG = new THREE.Group(); pav.add(plinthG);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(56, PY, 20), travM); plinth.geometry.translate(0, PY / 2, 0); plinth.castShadow = plinth.receiveShadow = true; plinthG.add(plinth); occ.push(plinth);
  { const uv = plinth.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 2); }
  // steps (front, x -2.5..2.5)
  const steps = []; for (let k = 0; k < 3; k++) steps.push(kit.box(plinthG, [5, PY * (3 - k) / 3, 1], 0, [-0.25, 0, 10.5 + k * 1.0], { material: travM }));
  // floor tiles (pop in as a wave)
  const inPool = (x, z) => (x > -25.2 && x < -7.3 && z > -1.2 && z < 8.7) || (x > 18.8 && x < 27.4 && z > -9.2 && z < -0.3);
  const TILES = []; for (let x = -27; x < 28; x += 2) for (let z = -9; z < 10; z += 2) if (!inPool(x, z)) TILES.push({ x, z });
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1.94, 0.06, 1.94), travM, TILES.length); tiles.receiveShadow = true; tiles.frustumCulled = false; pav.add(tiles);
  const _o = new THREE.Object3D();
  const setTiles = (t, t0) => { TILES.forEach((o, i) => { const k = t0 == null ? 1 : prog(t, t0 + (o.x + 28) / 56 * 1.0 + ((o.z + 10) % 4) * 0.03, 0.3, ease.back); _o.position.set(o.x, PY + 0.03 - (1 - k) * 0.4, o.z); _o.scale.setScalar(Math.max(0.001, k)); _o.rotation.set(0, 0, 0); _o.updateMatrix(); tiles.setMatrixAt(i, _o.matrix); }); tiles.instanceMatrix.needsUpdate = true; };
  // pool basins + curbs
  const poolFloor = flat(17.8, 9.6, -16.25, PY + 0.006, 3.75, kit.mat(0x7d8a8c), pav);
  { const L = [[-16.25, -1.15, 17.9, 0.3], [-16.25, 8.65, 17.9, 0.3]]; L.forEach(([x, z, w, d]) => kit.box(pav, [w, 0.12, d], 0, [x, PY, z], { material: travM })); kit.box(pav, [0.3, 0.12, 9.8], 0, [-25.2, PY, 3.75], { material: travM }); kit.box(pav, [0.3, 0.12, 9.8], 0, [-7.3, PY, 3.75], { material: travM }); }
  const bigWaterG = new THREE.Group(); bigWaterG.position.set(-7.4, PY + 0.03, 3.75); pav.add(bigWaterG);
  const bigWater = new THREE.Mesh(new THREE.PlaneGeometry(17.7, 9.6), waterM); bigWater.geometry.translate(-17.7 / 2, 0, 0); bigWater.rotation.x = -Math.PI / 2; bigWaterG.add(bigWater);
  const smallPool = flat(8.4, 8.6, 23.1, PY + 0.03, -4.75, blackPoolM, pav);
  kit.box(pav, [8.6, 0.12, 0.3], 0, [23.1, PY, -0.35], { material: travM });
  // ripple rings
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
  const rings = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 28), ringM.clone()); m.rotation.x = -Math.PI / 2; pav.add(m); rings.push({ m, small: k >= 10, x: k >= 10 ? 21 + (k - 10) * 1.6 : -23 + (k * 3.7) % 15, z: k >= 10 ? -2 - (k % 2) * 4 : 0.5 + (k * 2.3) % 7.5, ph: (k * 0.37) % 1 }); }

  // pavilion parts that are taken apart (1930) and rebuilt (1986): each an outer group at its centre
  const parts = [];
  const part = (cx, cy, cz, d) => { const g = new THREE.Group(); g.position.set(cx, cy, cz); pav.add(g); const r = rng(parts.length * 7 + 3); parts.push({ g, home: V3(cx, cy, cz), dir: V3(r() - 0.5, 0, r() - 0.5).normalize(), spin: (r() - 0.5) * 4, d: d ?? r() * 0.9, d2: 0 }); return g; };
  // travertine perimeter walls + service block (appear with the platform)
  const travParts = [];
  { const tw = (x0, x1, z0, z1, h = WH) => { const g = part((x0 + x1) / 2, PY, (z0 + z1) / 2); const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), travM); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m); occ.push(m); travParts.push(g); return g; };
    tw(-27.6, -8, -9.8, -9.4); tw(-27.9, -27.5, -9.8, -1.5); tw(-26.8, -21.2, -9.3, -4.2); }
  // roofs
  const roofG = part(7, RB, -0.5, 0.0);
  { const r = new THREE.Mesh(new THREE.BoxGeometry(27, 0.36, 14), roofM); r.position.y = 0.18; r.castShadow = r.receiveShadow = true; roofG.add(r); occ.push(r);
    const e = new THREE.Mesh(new THREE.BoxGeometry(27.1, 0.12, 14.1), kit.mat(0xd9d4c8)); e.position.y = 0.3; roofG.add(e); }
  const roof2 = part(-23.75, RB, -6.4, 0.1);
  { const r = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.36, 7.4), roofM); r.position.y = 0.18; r.castShadow = true; roof2.add(r); occ.push(r); }
  // eight chrome cross columns
  const COLX = [-2, 4.5, 11, 17.5], COLZ = [-3.5, 3.5];
  const cols = [];
  COLX.forEach((x, i) => COLZ.forEach((z, j) => {
    const g = part(x, PY, z); const inner = new THREE.Group(); g.add(inner);
    const geoA = new THREE.BoxGeometry(0.34, 1, 0.07), geoB = new THREE.BoxGeometry(0.07, 1, 0.34); geoA.translate(0, 0.5, 0); geoB.translate(0, 0.5, 0);
    for (const gg of [geoA, geoB]) { const m = new THREE.Mesh(gg, chromeM); m.scale.y = WH; m.castShadow = true; inner.add(m); }
    // little flanges of the cross (rounded tips)
    for (const [dx, dz] of [[0.17, 0], [-0.17, 0], [0, 0.17], [0, -0.17]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, WH, 8), chromeM); c.position.set(dx, WH / 2, dz); inner.add(c); }
    cols.push({ g, inner, d: (i + j * 4) * 0.07 });
  }));
  // free-standing walls (plaster first, dressed in stone/glass in S8). axis 'x' = runs along x.
  const WALLS = [
    { id: 'backGreen', axis: 'x', a0: 9, a1: 16, c: -6.8, fin: greenM, amp: 2.2 },
    { id: 'glassFront', axis: 'x', a0: 1, a1: 8, c: 5.5, fin: glassM, amp: 2.0, thick: 0.1 },
    { id: 'milkBack', axis: 'x', a0: -5, a1: 2, c: -5.5, fin: milkM, amp: 2.4, thick: 0.14 },
    { id: 'shortGreen', axis: 'x', a0: -4.5, a1: -1.5, c: 5.5, fin: greenM, amp: 1.6 },
    { id: 'longGreen', axis: 'x', a0: 14, a1: 27.2, c: 4.6, fin: greenM, amp: 1.2, out: -6.5 },
    { id: 'crossMilk', axis: 'z', a0: -3, a1: 1, c: 13.6, fin: milkM, amp: 1.4, thick: 0.14 },
    { id: 'courtBack', axis: 'x', a0: 17.2, a1: 28, c: -9.6, fin: greenM, amp: 0 },
    { id: 'courtSide', axis: 'z', a0: -9.6, a1: 4.6, c: 27.8, fin: greenM, amp: 0 },
    { id: 'courtInner', axis: 'z', a0: -9.6, a1: -4, c: 18.3, fin: greenM, amp: 0.9 },
  ];
  WALLS.forEach((w, i) => {
    const len = w.a1 - w.a0, mid = (w.a0 + w.a1) / 2, th = w.thick ?? 0.26;
    const g = w.axis === 'x' ? part(mid, PY, w.c) : part(w.c, PY, mid);
    const slide = new THREE.Group(); g.add(slide);
    const piv = new THREE.Group(); piv.position.y = WH / 2; slide.add(piv);
    const m = new THREE.Mesh(w.axis === 'x' ? new THREE.BoxGeometry(len, WH, th) : new THREE.BoxGeometry(th, WH, len), plasterM); m.castShadow = true; m.receiveShadow = true; piv.add(m);
    if (w.fin === greenM) { const uv = m.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len / 3, uv.getY(k)); }
    w.g = g; w.slide = slide; w.piv = piv; w.m = m; w.k = i; w.len = len; if (w.fin !== glassM) occ.push(m);
  });
  const W = Object.fromEntries(WALLS.map(w => [w.id, w]));
  // the onyx wall: four book-matched slabs
  const onyxG = part(7.75, PY, 0);
  const slabs = []; for (let k = 0; k < 4; k++) { const sx = k % 2, sy = Math.floor(k / 2); const m = new THREE.Mesh(new THREE.BoxGeometry(2.35, WH / 2, 0.22), onyxM); m.castShadow = true; m.receiveShadow = true;
    if (sx) m.scale.x = -1; if (sy) m.scale.y = -1; onyxG.add(m); slabs.push({ m, home: V3(-1.175 + sx * 2.35, WH / 4 + sy * WH / 2, 0), from: V3(-30 + k * 12, 26 + k * 4, -24 + k * 6), r: k }); occ.push(m); }
  // the bronze statue in the small pool
  const statueG = part(25.4, PY, -7.4);
  const statue = new THREE.Group(); statueG.add(statue);
  { kit.box(statue, [0.9, 0.5, 0.9], 0, [0, -0.1, 0], { material: travM });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.1, 10), bronzeM); b.position.y = 1.0; b.rotation.z = 0.12; statue.add(b);
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.8, 8), bronzeM); lg.position.set(0.08, 0.6 - 0.15, 0.08); statue.add(lg); const lg2 = lg.clone(); lg2.position.set(-0.1, 0.45, -0.06); statue.add(lg2);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bronzeM); h.position.set(-0.05, 1.72, 0); statue.add(h);
    for (const s of [1, -1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.75, 8), bronzeM); a.position.set(-0.02 + 0.18 * s * 0.2, 1.75, 0.2 * s); a.rotation.x = -s * 0.9; statue.add(a); }
    statue.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  // visitors strolling on the terrace (S7 on)
  const PATHS = [[[-3, 9.5], [-5.6, 6.5], [-5.6, 2.5], [2, 1.8], [4, -2], [12, -2.2]], [[24, 2.6], [16, 2.6], [12.6, 2.2], [9, 2.6], [3, 2.6], [-3, 3.8]], [[-6, -3], [-10, -7.5], [-20, -7.4]], [[2, -2.5], [-1, -1.5], [-4, 1.5]], [[13, -4.6], [16, -4.6], [17, -1]], [[-6.5, 9], [-14, 9.3], [-24, 9.4]]];
  const strollers = []; for (let k = 0; k < 12; k++) strollers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(k * 3 + 1) % 8], 1), path: PATHS[k % 6], ph: k * 0.29, sp: 0.06 + (k % 3) * 0.015 });
  const along = (path, u) => { const segs = []; let L = 0; for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(l); L += l; }
    let d = clamp(u) * L; for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) { const k = clamp(d / segs[i]); const a = path[i], b = path[i + 1]; return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), ang: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } d -= segs[i]; } };

  // ---------------- the stone yard (S9) ----------------
  const yard = new THREE.Group(); yard.position.set(HX, 0, 0); scene.add(yard);
  flat(140, 140, 0, 0.005, 0, kit.mat(0xa39c90), yard);
  { const r = rng(21), cols2 = [0xe8e4dc, 0xb9b5ad, 0x8d8a84, 0xd8cdb5, 0x6f7072], lists = cols2.map(() => []);
    for (let k = 0; k < 60; k++) { const x = (r() - 0.5) * 40, z = -4 - r() * 18; if (Math.abs(x) < 4 && z > -8) continue; const w = 1.2 + r() * 2, h = 0.8 + r() * 1.6, d = 1 + r() * 1.6; lists[k % 5].push({ p: [x, h / 2 + (k % 4 === 0 ? 1.8 : 0), z], s: [w, h, d], r: r() * 0.4 }); }
    for (let k = 0; k < 24; k++) { const x = (k % 2 ? 1 : -1) * (6 + r() * 10), z = 2 + r() * 10; const w = 1.2 + r() * 2, h = 0.8 + r() * 1.4; lists[(k + 2) % 5].push({ p: [x, h / 2, z], s: [w, h, 1.4], r: r() * 0.5 }); }
    lists.forEach((l, i) => instBoxes(yard, kit.mat(cols2[i]), l)); }
  for (const [x, z, w] of [[-30, -34, 40], [20, -36, 40], [-46, 0, 16], [44, 2, 16]]) wbox(yard, [w, 14, 16], [x, 0, z], brickM, 4, 4);
  // gantry with the hoisted onyx block
  for (const x of [-4, 4]) { kit.box(yard, [0.4, 7, 0.4], 0x2f3438, [x, 0, -1.2]); kit.box(yard, [0.4, 7, 0.4], 0x2f3438, [x, 0, 1.2]); }
  kit.box(yard, [9, 0.6, 0.6], 0xd9a441, [0, 7, 0]);
  const cable = kit.rod(yard, [0, 7, 0], [0, 4, 0], 0.05, 0x222222);
  const block = new THREE.Group(); yard.add(block);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 1.6), onyxM); m.castShadow = true; block.add(m); for (const s of [-1, 1]) kit.box(block, [0.08, 1.7, 1.7], 0x2a2a2a, [s * 1.1, -0.85, 0]); }
  const dealer = local(kit, yard, [-2.6, 0, 2.2], 0x6b4a33, 1), archi = local(kit, yard, [2.4, 0, 2.6], 0x30343a, 1);
  { const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 10), kit.mat(0x1d1f22)); hat.position.y = 1.72; archi.add(hat); }

  // ---------------- photo prints (S15) ----------------
  const photoTex = canvasTex(160, 128, (g, w, h) => {
    g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#9a9a9a'; g.fillRect(8, 8, w - 16, h - 28);
    g.fillStyle = '#cfcfcf'; g.fillRect(8, 8, w - 16, 40); g.fillStyle = '#3a3a3a'; g.fillRect(8, 82, w - 16, 18);
    g.fillStyle = '#eeeeee'; g.fillRect(36, 44, 104, 6); g.fillStyle = '#5a5a5a'; for (const x of [52, 78, 104, 128]) g.fillRect(x, 50, 3, 32);
    g.fillStyle = '#bdbdbd'; g.fillRect(70, 52, 24, 30); g.fillStyle = '#2a2a2a'; g.fillRect(20, 56, 30, 26); g.fillStyle = '#777'; g.fillRect(20, 84, 52, 8);
  });
  const photos = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.8), M({ map: photoTex, side: THREE.DoubleSide, roughness: 0.6 })); m.castShadow = true; scene.add(m); m.visible = false;
    photos.push({ m, x: -14 + (k % 4) * 8 + (k > 3 ? 3 : 0), z: (k > 3 ? -3 : 4) + (k % 3) * 0.6, d: k * 0.22, r: (k * 0.7) % 1.2 - 0.6 }); }

  // ---------------- Gus + ribbon (S13) ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GSG = 0.95, GSF = 1.3;
  const GAPL = -1.5, GAPR = 1.0, GAPZ = 5.66;
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(1, 0.16, 0.04), kit.mat(0xf2c230, { emissive: 0x6a4a00, emissiveIntensity: 0.3 })); ribbon.geometry.translate(0.5, 0, 0);
  const ribbonG = new THREE.Group(); ribbonG.position.set(GAPL, PY + 1.0, GAPZ); scene.add(ribbonG); ribbonG.add(ribbon); ribbonG.visible = false;
  const bow = new THREE.Group(); bow.position.set((GAPR - GAPL) / 2, 0, 0.05); ribbonG.add(bow);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 4), kit.mat(0xf2c230)); c.rotation.z = s * Math.PI / 2; c.position.x = s * 0.2; bow.add(c); }
  const GUSG = V3(-0.1, PY, 6.9);
  const gagFolk = []; for (let k = 0; k < 5; k++) gagFolk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(k * 5 + 2) % 8], 1), k });
  const GPATH = k => [[-2.6 - k * 0.7, 9.6], [-1.2 - k * 0.5, 7.9], [-5.4, 7.2], [-5.6, 4.4], [-2.4 + k * 0.9, 3.0]];
  const GUSF = V3(-0.4, PY, 7.7);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.1, Y2 = 0.62;
  const YEL = '#ffd34a', ORG = '#ff7a5c', BLU = '#8fd0ff', WHT = '#ffffff';
  const wn = {
    nothing: wAt(/^nothing/i, 0), y1929: wAt(/^(1929|nineteen)/i, 0), hall: wAt(/^hall/i, 1), cases: wAt(/^(display|cases)/i, 1),
    empty: wAt(/^empty/i, 2), box: wAt(/^box/i, 2), exhibit: wAt(/^exhibit/i, 3), building: wAt(/^building/i, 3), whole: wAt(/^whole/i, 3),
    trav: wAt(/^travertine/i, 4), float: wAt(/^float/i, 4), roof4: wAt(/^roof/i, 4), eight: wAt(/^(eight|8)/i, 4), columns: wAt(/^column/i, 4),
    cross: wAt(/^cross/i, 5), chrome: wAt(/^chrome/i, 5), vanish: wAt(/^vanish/i, 5),
    walls6: wAt(/^walls/i, 6), nothing6: wAt(/^nothing/i, 6), stand: wAt(/^stand/i, 6), slide: wAt(/^slide/i, 7), flows: wAt(/^flows/i, 7), doors7: wAt(/^doors/i, 7),
    cheap: wAt(/^cheap/i, 8), marble: wAt(/^marble/i, 8), tinted: wAt(/^tinted/i, 8),
    onyx9: wAt(/^onyx/i, 9), hamburg: wAt(/^hamburg/i, 9), golden: wAt(/^golden/i, 9),
    cut: wAt(/^cut/i, 10), wall10: wAt(/^wall/i, 10), glowing: wAt(/^glowing/i, 10),
    fun: wAt(/^fun/i, 11), pool: wAt(/^pool/i, 11), shallow: wAt(/^shallow/i, 11),
    smaller: wAt(/^smaller/i, 12), single: wAt(/^single/i, 12), statue: wAt(/^statue/i, 12),
    ribbon: wAt(/^ribbon/i, 13), opening: wAt(/^opening/i, 13), doors13: wAt(/^doors/i, 13), strolls: wAt(/^strolls/i, 13),
    temporary: wAt(/^temporary/i, 14), y1930: wAt(/^(1930|nineteen)/i, 14), apart: wAt(/^apart/i, 14),
    decades: wAt(/^decades/i, 15), photos: wAt(/^photos/i, 15), black: wAt(/^black/i, 15),
    y1986: wAt(/^(1986|nineteen)/i, 16), footings: wAt(/^footings/i, 16), same: wAt(/^same/i, 16),
  };
  // ---------------- timeline ----------------
  const tHall = T0(1) + 0.15, tFold = (wn.building ?? T0(3) + 1) - 0.4;
  const tPlat = T0(4) + 0.1, tRoof = (wn.float ?? T0(4) + 1.6) - 0.2, tCols = (wn.eight ?? T0(4) + 3) - 0.4;
  const tWalls = T0(6) + 0.1, tOut = (wn.slide ?? T0(7) + 0.3);
  const tFlip = (wn.marble ?? T0(8) + 1.5) - 1.0;
  const tLift = T0(9) + 0.4;
  const tSlabs = T0(10) + 0.2;
  const tFill = (wn.shallow ?? T0(11) + 1.2) - 0.5;
  const tStatue = (wn.single ?? T0(12) + 2.6) - 1.3;
  const tTie = T0(13) + 0.15, tTied = tTie + 1.5, tWalk = (wn.doors13 ?? T0(13) + 2.2) - 0.9, tDrop = T1(13) - 0.9;
  const tTear = (wn.y1930 ?? T0(14) + 2) - 0.3, tBW = T0(15) - 0.05, tBuild = T0(16) + 0.2;
  H(lbl('1929', { color: YEL }), wn.y1929 ?? 1.5, T0(1), 0, Y1, 0.11);
  H(lbl('NOTHING TO SHOW', { color: ORG }), wn.nothing ?? 4, T0(1), 0, Y2, 0.08);
  H(lbl('BIG HALL'), wn.hall ?? T0(1) + 1.6, T0(2), 0, Y1, 0.1);
  H(lbl('EMPTY BOX', { color: ORG }), wn.empty ?? T0(2) + 2.2, T0(3), 0, Y1, 0.1);
  H(lbl('THE EXHIBIT', { color: YEL }), wn.exhibit ?? T0(3) + 2.2, T0(4), 0, Y1, 0.1);
  H(lbl('TRAVERTINE', { color: YEL }), wn.trav ?? T0(4) + 0.6, (wn.eight ?? T0(4) + 3) - 0.05, 0, Y1, 0.09);
  H(lbl('8 COLUMNS', { color: YEL }), wn.eight ?? T0(4) + 3, T0(5), 0, Y1, 0.1);
  H(lbl('CHROME', { color: BLU }), wn.chrome ?? T0(5) + 2, T0(6), 0, Y1, 0.1);
  H(lbl('FREE WALLS', { color: YEL }), wn.walls6 ?? T0(6) + 0.3, T0(7), 0, Y1, 0.1);
  H(lbl('NO DOORS', { color: BLU }), wn.doors7 ?? T0(7) + 2.6, T0(8), 0, Y1, 0.1);
  H(lbl('GREEN MARBLE', { color: YEL }), wn.marble ?? T0(8) + 2, T0(9), 0, Y1, 0.09);
  H(lbl('TINTED GLASS', { color: BLU }), wn.tinted ?? T0(8) + 3, T0(9), 0, Y2, 0.08);
  H(lbl('GOLDEN ONYX', { color: YEL }), wn.golden ?? T0(9) + 2.4, T0(10), 0, Y1, 0.09);
  H(lbl('HAMBURG', { color: WHT }), wn.hamburg ?? T0(9) + 3.6, T0(10), 0, Y2, 0.08);
  H(lbl('ONYX WALL', { color: YEL }), wn.wall10 ?? T0(10) + 2.2, T0(11), 0, Y1, 0.1);
  H(lbl('SHALLOW POOL', { color: BLU }), wn.shallow ?? T0(11) + 1.2, T0(12), 0, Y1, 0.09);
  H(lbl('1 STATUE', { color: YEL }), wn.single ?? T0(12) + 2.6, T0(13), 0, Y1, 0.1);
  H(lbl('GRAND OPENING', { color: YEL }), wn.opening ?? T0(13) + 1, tWalk + 0.6, 0, Y1, 0.085);
  H(lbl('NO DOORS!', { color: ORG }), wn.strolls ?? T0(13) + 3.6, T0(14), 0, Y1, 0.1);
  H(lbl('1930', { color: ORG }), wn.y1930 ?? T0(14) + 2, T0(15), 0, Y1, 0.12);
  H(lbl('B&W PHOTOS', { color: WHT }), wn.black ?? T0(15) + 1.8, T0(16), 0, Y1, 0.1);
  H(lbl('1986', { color: YEL }), wn.y1986 ?? T0(16) + 1.2, T0(17), 0, Y1, 0.12);
  H(lbl('SAME SPOT', { color: BLU }), wn.same ?? T0(16) + 4.4, T0(17), 0, Y2, 0.08);
  H(lbl('BARCELONA PAVILION'), T0(17) + 0.3, END + 1, 0, 1.32, 0.07);
  H(lbl('Barcelona · 1929', { color: '#ffe9c2' }), T0(17) + 0.8, T0(18), 0, 0.92, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.5, END + 1, 0.3, -0.42, 0.085);

  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });

  // B&W: every material gets a grey twin colour
  const mats = new Map();
  const grayBg = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#b5b5b5'); gr.addColorStop(0.55, '#e6e6e6'); gr.addColorStop(1, '#e6e6e6'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  let lastBg = null;
  const lum = c => { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return new THREE.Color(l, l, l); };

  on(t => {
    const gold = t < T0(17) ? 0 : lerp(0.15, 1, prog(t, T0(17), 1.2));
    setGolden(gold);
    // black and white flashback
    const bw = t >= tBW && t < T0(16) + 0.4 ? prog(t, tBW, 0.35) * (1 - prog(t, T0(16), 0.4)) : 0;
    mats.forEach((o, m) => { m.color.copy(o.c).lerp(o.g, bw); if (o.e) m.emissive.copy(o.e).lerp(o.eg, bw); });
    if (bw > 0.5) { if (scene.background !== grayBg) { lastBg = scene.background; scene.background = grayBg; } } else if (scene.background === grayBg && lastBg) scene.background = lastBg;

    // fair life
    jets.forEach(o => { o.j.scale.set(1, o.h * (0.8 + 0.25 * Math.sin(t * 5 + o.ph)), 1); });
    walkers.forEach(o => { const x = ((o.x0 + t * o.v + 200) % 400 + 400) % 400 - 200; o.p.position.set(x, Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    cars.forEach(o => { const x = ((o.x0 + t * o.v + 200) % 400 + 400) % 400 - 200; o.c.position.set(x, 0, o.z); });

    // hall (S1-S3)
    const hallOn = t >= T0(1) && t < T0(4);
    hall.visible = hallOn;
    const plot = t < tPlat + 0.3; gravel.visible = plot; plotStakes.visible = t < T0(4);
    if (hallOn) {
      const up = prog(t, tHall, 0.7, ease.back); hallInner.scale.set(1, Math.max(0.01, up), 1);
      doors.forEach(o => { o.d.rotation.y = o.s * (Math.PI / 2) * (1 - prog(t, tHall + 0.9, 0.35, ease.in)); });
      hallRoof.visible = t < T0(2);
      const fall = prog(t, tFold, 0.7, ease.in), gone = prog(t, tFold + 0.9, 0.6);
      hallWalls.forEach(w => { if (w.axis === 'x') w.p.rotation.x = w.sgn * fall * Math.PI / 2; else w.p.rotation.z = w.sgn * fall * Math.PI / 2; w.p.visible = gone < 0.98; w.p.scale.setScalar(Math.max(0.01, 1 - gone)); });
      cases.position.y = -1.6 * prog(t, tFold + 0.2, 0.9); cases.visible = cases.position.y > -1.55;
      hallFolk.forEach(o => { o.p.visible = t < tFold + 0.4; o.p.rotation.z = t >= T0(2) ? 0.18 * Math.sin(t * 5 + o.k) : 0; o.p.position.x = o.x + (t < T0(2) ? 1.5 * Math.sin(t * 0.8 + o.k) : 0); o.p.rotation.y = t >= T0(2) ? Math.PI * 0.5 * Math.sin(t * 2 + o.k) : Math.PI / 2; });
    }

    // pavilion build-up
    const pavOn = t >= tPlat;
    pav.visible = pavOn;
    if (pavOn) {
      plinthG.scale.y = Math.max(0.01, prog(t, tPlat, 0.6, ease.back));
      if (t < T0(5) + 0.1) setTiles(t, tPlat + 0.4); else if (!tiles.userData.done) { setTiles(t, null); tiles.userData.done = true; }
      poolFloor.visible = t >= tPlat + 0.5;
    }
    travParts.forEach((g, i) => { g.children[0].scale.y = Math.max(0.01, prog(t, tPlat + 0.9 + i * 0.15, 0.5, ease.back)); });
    roofG.visible = t >= tRoof; roof2.visible = t >= tRoof;
    const roofHover = t < tCols + 0.9 ? 1.6 + 0.25 * Math.sin(t * 3) : 0;
    const roofIn = prog(t, tRoof, 0.7, ease.out);
    cols.forEach(o => { const k = prog(t, tCols + o.d, 0.45, ease.back); o.inner.scale.set(1, Math.max(0.01, k), 1); o.g.visible = t >= tCols; });
    const settle = prog(t, tCols + 0.5, 0.45, ease.in);
    const roofY = lerp(RB + (1 - roofIn) * 14 + roofHover, RB, settle);
    // walls
    WALLS.forEach(w => {
      const vis = t >= tWalls; w.g.visible = vis; if (!vis) return;
      const up = prog(t, tWalls + w.k * 0.07, 0.5, ease.back); w.slide.scale.y = Math.max(0.01, up);
      let off = 0;
      if (t < T0(7) + 0.6) off = w.amp * Math.sin((t - tWalls) * 2.6 + w.k * 1.3) * (1 - prog(t, T1(6) - 0.4, 0.9));
      if (w.out != null) off += w.out * (1 - prog(t, tOut, 1.3, ease.inOut));
      if (w.axis === 'x') w.slide.position.x = off; else w.slide.position.z = off;
      const f = prog(t, tFlip + w.k * 0.12, 0.6, ease.inOut);
      if (w.axis === 'x') w.piv.rotation.x = f * Math.PI; else w.piv.rotation.z = f * Math.PI;
      w.m.material = f > 0.5 ? w.fin : plasterM;
    });
    // onyx slabs fly in and glow
    onyxG.visible = t >= T0(10);
    slabs.forEach((s, k) => { const u = prog(t, tSlabs + k * 0.35, 0.9, ease.out); s.m.position.copy(s.from).sub(onyxG.position).lerp(s.home, u); s.m.rotation.set((1 - u) * 2.5, (1 - u) * (k + 1), (1 - u) * 1.2); });
    onyxM.emissiveIntensity = t < T0(10) ? 0.35 : t < T0(11) ? lerp(0.12, 0.6, prog(t, (wn.glowing ?? T0(10) + 2) - 0.3, 0.8)) : t >= T0(17) ? 0.55 : 0.25;
    // pools
    const fill = t < T0(11) ? 0 : prog(t, tFill, 1.8, ease.inOut);
    bigWaterG.visible = fill > 0.01; bigWater.scale.x = Math.max(0.01, fill); bigWaterG.position.y = PY + 0.02 + 0.03 * fill;
    smallPool.visible = t >= T0(12) || t < tPlat; if (t < T0(12)) smallPool.visible = false;
    rings.forEach(o => { const act = o.small ? t >= T0(12) : t >= tFill + 0.6; o.m.visible = act && t < T0(14) + 1 || (act && t >= T0(16) + 2); if (!o.m.visible) return; const u = (t * 0.45 + o.ph) % 1; o.m.position.set(o.x, PY + 0.07, o.z); o.m.scale.setScalar(0.3 + u * 2.2); o.m.material.opacity = 0.55 * (1 - u); });
    // statue rises out of the water
    statueG.visible = t >= T0(12);
    statue.position.y = -2.2 * (1 - prog(t, tStatue, 1.2, ease.out)); statue.rotation.y = 0.8 * (1 - prog(t, tStatue, 1.4, ease.out)) + 0.6;

    // teardown (1930) and rebuild (1986)
    parts.forEach((p, i) => {
      let k = 0;
      if (t >= tTear && t < T0(16)) k = prog(t, tTear + p.d * 1.1, 1.2, ease.in);
      else if (t >= T0(16)) k = 1 - prog(t, tBuild + (parts.length - i) * 0.08, 1.3, ease.out);
      const y0 = p.g === roofG || p.g === roof2 ? roofY : p.home.y;
      p.g.position.set(p.home.x + p.dir.x * k * 45, y0 + k * k * 55 + k * 6, p.home.z + p.dir.z * k * 45);
      p.g.rotation.set(k * p.spin, k * p.spin * 0.7, k * 0.8);
      if (k > 0.97) p.g.visible = false;
    });

    // photo prints flutter down onto the empty platform
    photos.forEach(o => { const v = t >= T0(15) - 0.1 && t < T0(16) + 0.2; o.m.visible = v; if (!v) return; const u = prog(t, T0(15) + o.d, 1.6, ease.out);
      o.m.position.set(o.x + Math.sin(u * 9 + o.r) * (1 - u) * 1.5, PY + 0.1 + o.d * 0.02 + (1 - u) * 16, o.z); o.m.rotation.set(-Math.PI / 2 + (1 - u) * 1.1 * Math.sin(t * 4 + o.d), 0, o.r + (1 - u) * 2); });

    // strollers on the terrace
    const strollOn = (t >= T0(7) + 0.3 && t < tTear + 0.5) || t >= T0(16) + 2.5;
    strollers.forEach(o => { const v = strollOn && !(t >= T0(13) && t < T0(14)); o.p.visible = v; if (!v) return; const u = ((t * o.sp + o.ph) % 1); const q = along(o.path, u); o.p.position.set(q.x, PY + Math.abs(Math.sin(t * 7 + o.ph * 10)) * 0.06, q.z); o.p.rotation.y = q.ang; });
    // stone yard
    yard.visible = t >= T0(9) - 0.1 && t < T0(10) + 0.1;
    if (yard.visible) { const lift = prog(t, tLift, 1.8, ease.inOut); const by = 0.8 + lift * 2.6 + 0.05 * Math.sin(t * 3); block.position.set(0, by, 0); block.rotation.y = 0.25 * Math.sin(t * 0.9); cable.position.set(0, by + 0.8, 0); cable.scale.y = Math.max(0.01, 7 - by - 0.8);
      archi.rotation.y = -0.6 + 0.2 * Math.sin(t * 2); dealer.rotation.y = 0.8; dealer.position.y = Math.abs(Math.sin(t * 5)) * 0.05; }

    // ---------------- Gus: ribbon gag (S13) and the ending (S18) ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    ribbonG.visible = t >= T0(13) && t < T0(14);
    gagFolk.forEach(o => o.p.visible = false);
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; gus.scale.setScalar(GSG);
      const fly = prog(t, tTie, 1.3, ease.inOut);
      if (t < tTied) {
        gus.position.set(lerp(GAPL, GAPR, fly), PY + 0.75 + 0.35 * Math.sin(fly * Math.PI), GAPZ + 0.25);
        gus.userData.flap(t, true); gus.rotation.y = 0;
        ribbon.scale.x = Math.max(0.01, (GAPR - GAPL) * fly); bow.visible = false; ribbonG.rotation.x = 0;
      } else {
        const land = prog(t, tTied, 0.5, ease.out);
        gus.position.set(lerp(GAPR, GUSG.x, land), PY + 0.75 * (1 - land), lerp(GAPZ + 0.25, GUSG.z, land));
        gus.userData.flap(t, land < 0.95); if (land >= 0.95) fold();
        ribbon.scale.x = GAPR - GAPL; bow.visible = true; bow.scale.setScalar(prog(t, tTied, 0.4, ease.back));
        // proud pose, then turns to watch the visitors walk round the wall
        const look = prog(t, tWalk + 0.6, 0.6);
        gus.rotation.y = lerp(-0.7, -2.6, look);
        head.rotation.y = look * (0.4 + 0.25 * Math.sin(t * 3));
        head.rotation.z = t < tWalk ? 0.25 + 0.1 * Math.sin(t * 6) : -0.3 * prog(t, tDrop, 0.4);
        gus.position.y += t < tWalk ? Math.abs(Math.sin(t * 6)) * 0.08 : 0;
        ribbonG.rotation.x = 1.3 * prog(t, tDrop, 0.5, ease.in); ribbonG.position.y = PY + 1.0 - 0.6 * prog(t, tDrop, 0.5, ease.in);
      }
      gagFolk.forEach(o => { const u = prog(t, tWalk + o.k * 0.35, 3.2, ease.linear); o.p.visible = true; const q = along(GPATH(o.k), u); o.p.position.set(q.x, PY + (u > 0 && u < 1 ? Math.abs(Math.sin(t * 7 + o.k)) * 0.06 : 0), q.z); o.p.rotation.y = u > 0 && u < 1 ? q.ang : Math.PI; });
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 1.0;
      head.rotation.y = -0.5 + 0.12 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.42, 0.12, clamp((t - T0(18)) / (END - T0(18))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const hookP = new THREE.CatmullRomCurve3([V3(150, 2.4, 27.6), V3(105, 2.2, 27.6), V3(60, 2.4, 27.2), V3(28, 3.4, 24), V3(9, 6.5, 19.5), V3(2, 8.5, 18.5)]);
  const hookL = new THREE.CatmullRomCurve3([V3(125, 0.6, 28.4), V3(80, 0.6, 28.4), V3(36, 1, 27), V3(6, 1.5, 14), V3(0, 1, 2), V3(0, 0.5, 0)]);
  const glideP = new THREE.CatmullRomCurve3([V3(-20, 15, 26), V3(-12, 10, 20), V3(-3, 4.2, 14), V3(-0.3, 2.9, 9.5), V3(-0.25, 2.8, 5.5), V3(1.5, 2.8, 2.2), V3(6, 2.9, 2.3)]);
  const glideL = new THREE.CatmullRomCurve3([V3(5, 2, 0), V3(5, 2, 0), V3(-0.25, 2.4, 4), V3(-0.25, 2.5, 0), V3(3, 2.5, -2), V3(10, 2.6, 0), V3(16, 2.6, 2)]);

  const dir = withFollow(new Director(camera, { push: 0.14, drift: 0.24 }));
  dir.post.push((t, cam) => { if (t < T0(1)) cam.rotateZ(0.09 * Math.sin(t * 1.9)); cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const P = v => [v.x, v.y, v.z];
  dir
    // S0 hook: swoop down the fair avenue over fountains and crowds to the empty plot
    .follow(0, (t, u) => { const k = clamp(u * 1.02 - 0.02 * u * u); return { pos: P(hookP.getPoint(k)), look: P(hookL.getPoint(Math.min(1, k + 0.03))) }; }, { fov: 66 })
    // S1 the closed hall pops up, doors slam
    .follow(T0(1), (t, u) => { const a = lerp(-1.0, 0.25, u); return { pos: [Math.sin(a) * 27, lerp(3, 7, u), 4 + Math.cos(a) * 24], look: [0, lerp(3.5, 4.5, u), 0] }; }, { fov: 64 })
    // S2-S3 roof off: down into the empty hall, then the walls fall open
    .follow(T0(2), (t, u) => { const k = clamp((t - T0(2)) / (T0(4) - T0(2))), e = ease.cruise(k); return { pos: [lerp(-16, 8, e), lerp(12, 17, e), lerp(14, 26, e)], look: [lerp(-4, 2, e), lerp(1, 2, e), 0] }; }, { fov: 64 })
    // S4 platform, roof hovering, columns shoot up
    .follow(T0(4), (t, u) => ({ pos: [lerp(-20, 12, u), lerp(3.5, 6.5, u), lerp(17, 16, u)], look: [lerp(-6, 7, u), lerp(1.5, 4.5, u), 0] }), { fov: 62 })
    // S5 close orbit round a chrome cross column
    .follow(T0(5), (t, u) => { const a = lerp(0.2, 1.9, u), r = lerp(2.4, 1.9, u); return { pos: [4.5 + Math.sin(a) * r, lerp(PY + 0.7, PY + 2.6, u), 3.5 + Math.cos(a) * r], look: [4.5, lerp(PY + 1.6, PY + 2.4, u), 3.5] }; }, { fov: 60 })
    // S6-S7 walls slide like screens, then glide in through a gap
    .follow(T0(6), (t, u) => { const k = clamp((t - T0(6)) / (T0(8) - T0(6))), e = ease.cruise(k); return { pos: P(glideP.getPoint(e)), look: P(glideL.getPoint(e)) }; }, { fov: 64 })
    // S8 track along the walls as they flip to marble and glass
    .follow(T0(8), (t, u) => ({ pos: [lerp(-7, 13, u), lerp(2.6, 3.3, u), lerp(10.5, 9.5, u)], look: [lerp(-3, 15, u), 2.6, lerp(0, -2, u)] }), { fov: 62 })
    // S9 the stone yard: push in as the onyx block is hoisted
    .follow(T0(9), (t, u) => ({ pos: [HX + lerp(10, 4.6, u), lerp(2.2, 3.6, u), lerp(11, 6.2, u)], look: [HX, lerp(1.8, 3.2, u), 0] }), { fov: 60 })
    // S10 slabs fly in and book-match into the glowing wall
    .follow(T0(10), (t, u) => ({ pos: [lerp(2.6, 12.6, u), lerp(PY + 2.0, PY + 1.6, u), 4.7], look: [lerp(6.8, 8.6, u), PY + 1.3, 0] }), { fov: 64 })
    // S11 low along the filling pool
    .follow(T0(11), (t, u) => ({ pos: [lerp(-4, -19, u), lerp(5.2, 6.4, u), lerp(12.5, 12, u)], look: [lerp(-10, -17, u), PY - 1.2, 3] }), { fov: 62 })
    // S12 round the marble wall into the small court, statue rises
    .follow(T0(12), (t, u) => ({ pos: [lerp(19.0, 25.8, u), lerp(PY + 3.0, PY + 1.8, u), lerp(2.0, -2.6, u)], look: [lerp(22.5, 25.4, u), PY + lerp(0.6, 1.3, u), -7.4] }), { fov: 58 })
    // S13 Gus and the ribbon
    .follow(T0(13), (t, u) => ({ pos: [lerp(6.6, 2.6, u), lerp(PY + 2.6, PY + 2.0, u), lerp(12.4, 10.6, u)], look: [lerp(-0.6, -2.8, u), PY + 0.9, 6.2] }), { fov: 60 })
    // S14-S15 high orbit: the pavilion is taken apart, photos flutter down in black and white
    .follow(T0(14), (t, u) => { const k = clamp((t - T0(14)) / (T0(16) - T0(14))), e = ease.cruise(k); const a = lerp(0.65, -0.1, e), r = lerp(50, 24, e); return { pos: [Math.sin(a) * r, lerp(30, 14, e), Math.cos(a) * r], look: [0, lerp(8, 0, e), 0] }; }, { fov: 62 })
    // S16 colour returns, everything flies back
    .follow(T0(16), (t, u) => ({ pos: [lerp(30, 6, u), lerp(12, 4.5, u), lerp(26, 16, u)], look: [lerp(6, 2, u), lerp(4, 2.4, u), 0] }), { fov: 62 })
    // S17 golden hour reveal across the pool
    .follow(T0(17), (t, u) => ({ pos: [lerp(-27, -9, u), lerp(8.5, 6, u), lerp(16, 14, u)], look: [lerp(-6, 4, u), lerp(0.6, 1.2, u), 0] }), { fov: 62 })
    // S18 Gus on the terrace, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(11.4, 10.7, clamp((t - T0(18)) / (END - T0(18)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.215 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.215 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.y1929, wn.nothing, wn.empty, wn.exhibit, wn.eight, wn.chrome, wn.walls6, wn.doors7, wn.marble, wn.golden, wn.wall10, wn.shallow, wn.single, wn.opening, wn.strolls, wn.y1930, wn.black, wn.y1986, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tHall + 0.5, type: 'thud' }, { t: tFold + 0.7, type: 'thud' }, { t: tCols + 0.9, type: 'thud' }, { t: tFlip + 0.8, type: 'ding' }, { t: tSlabs + 1.8, type: 'thud' }, { t: tStatue + 1.0, type: 'ding' }, { t: tTied + 0.2, type: 'ding' }, { t: tTear + 0.6, type: 'thud' }, { t: tBuild + 1.8, type: 'thud' });

  scene.updateMatrixWorld(true);
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 10.7, GUSF.y + 3.1, GUSF.z + dz * 10.7], [GUSF.x, GUSF.y + 1, GUSF.z], 1.0)) console.error('barcelona-pavilion: blocked final view'); }

  scene.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material)) { const m = o.material; if (m.color && !mats.has(m)) mats.set(m, { c: m.color.clone(), g: lum(m.color), e: m.emissive ? m.emissive.clone() : null, eg: m.emissive ? lum(m.emissive) : null }); } });
  for (const w of WALLS) { const m = w.fin; if (!mats.has(m)) mats.set(m, { c: m.color.clone(), g: lum(m.color), e: m.emissive.clone(), eg: lum(m.emissive) }); }
  if (!mats.has(plasterM)) mats.set(plasterM, { c: plasterM.color.clone(), g: lum(plasterM.color), e: plasterM.emissive.clone(), eg: lum(plasterM.emissive) });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

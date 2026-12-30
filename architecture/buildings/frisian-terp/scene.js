// Frisian terp (wierde), Hogebeintum: living on a salt marsh the sea floods, before dikes.
// Marsh hook, a farmhouse on the flat (flooded), a low mound of clay and sods (~1 m above the floods, ~2,500 years ago),
// layer on layer (section), neighbouring mounds merging into a village terp, radial lanes, cattle under the same roof,
// salt water everywhere, a rain-fed pond on top, Gus knits a scarf straight off a sheep, the tallest (~8.8 m), dikes (~1200),
// terp digging for fertiliser, finds in the cut face, ~1,200 terps, golden reveal, Gus at the foot of the mound.
// One block per script sentence (T0(i) = start of sentence i).
import { speckTex, instYXZ, withFollow, placeHud, headPivot, thatchTex, setRod, profile, moundMesh, ribbonGeo, sectionGeo, canvasTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;

  const SN = { hook: 0, naive: 1, flood: 2, mound: 3, first: 4, layers: 5, merge: 6, rings: 7, cattle: 8, salt: 9, pond: 10, gag1: 11, gag2: 12, tall: 13, dikes: 14, dig: 15, muck: 16, finds: 17, count: 18, reveal: 19, follow: 20 };

  // ---------------- constants (metres) ----------------
  const SEA_Z = -120, DIKE_Z = -106;
  const GS = 0.4;
  const occ = [];                               // dynamic no-go boxes for the camera check

  // mound layer profiles [h, rt, rb] (inner first); the hero mound passes through them over time
  const LAY = [[1.2, 6, 12], [2.2, 7, 15], [3.2, 8, 17], [4.2, 9, 19], [6.0, 12, 30], [7.4, 13, 35], [8.8, 14, 40]];
  const LAYCOL = [0x8a8270, 0x4a3a2a, 0x9a8c6e, 0x54422e, 0x8c8068, 0x4e3e2c, 0x968a6c];

  // ---------------- materials ----------------
  // blotchy grass: soft light/dark patches give the eye (and the motion metric) something to track
  const blotchTex = (seed, base, n = 70, a = 0.16, size = 256) => { const r = rng(seed); return canvasTex(size, size, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rr = (0.04 + r() * 0.12) * w, dark = r() > 0.5, al = a * (0.5 + r() * 0.5);
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr); gr.addColorStop(0, dark ? `rgba(40,60,20,${al})` : `rgba(235,245,200,${al})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + dx - rr, y + dy - rr, 2 * rr, 2 * rr); } }
    for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } }); };
  const gTex = blotchTex(11, '#7f9a5c', 90, 0.32); gTex.repeat.set(900, 450);
  const moundTex = blotchTex(12, '#86a061', 80, 0.3);
  const planeCut = new THREE.Plane(V3(0, 0, -1), 1e4);
  const moundMat = new THREE.MeshStandardMaterial({ map: moundTex, roughness: 1, clippingPlanes: [planeCut] });
  const nbMat = new THREE.MeshStandardMaterial({ map: moundTex, roughness: 1 });
  const farMat = new THREE.MeshStandardMaterial({ map: moundTex, color: 0xf2f2ea, roughness: 1 });
  const thTex = thatchTex(3); thTex.repeat.set(3, 1.5);
  const roofMat = new THREE.MeshStandardMaterial({ map: thTex, color: 0xc29d5e, roughness: 0.95, side: THREE.DoubleSide });
  const wallMat = new THREE.MeshStandardMaterial({ map: speckTex(21, '#9a8268', 700, 0.06, 128), roughness: 1 });
  const wallMat2 = new THREE.MeshStandardMaterial({ map: speckTex(22, '#8c7a66', 700, 0.06, 128), roughness: 1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 1 });
  const waterTex = (seed, base) => { const r = rng(seed); return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 110; n++) { const x = r() * w, y = r() * h, l = 20 + r() * 50; g.strokeStyle = r() > 0.5 ? `rgba(235,245,250,${0.16 + r() * 0.12})` : `rgba(40,80,100,${0.13 + r() * 0.1})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 5, x + dx + l, y + dy); g.stroke(); } } }); };
  const lTex = waterTex(3, '#7ea4b0'); lTex.repeat.set(120, 120);
  const floodMat = new THREE.MeshStandardMaterial({ map: lTex, color: 0xffffff, roughness: 0.75, metalness: 0.0 });
  const seaMat = new THREE.MeshStandardMaterial({ map: lTex, color: 0xf0f6f8, roughness: 0.75, metalness: 0.0 });
  const cTex = waterTex(5, '#86aab4'); cTex.repeat.set(1, 6);
  const creekMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.7, side: THREE.DoubleSide });

  // ---------------- ground, mudflat, sea, creeks ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, SEA_Z + 1500); ground.receiveShadow = true; scene.add(ground);
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(6000, 16), new THREE.MeshStandardMaterial({ map: (() => { const t = speckTex(13, '#9a9682', 900, 0.04); t.repeat.set(300, 1); return t; })(), roughness: 1 }));
  mud.rotation.x = -Math.PI / 2; mud.position.set(0, 0.01, SEA_Z - 4); scene.add(mud);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.04, SEA_Z - 10 - 1500); sea.receiveShadow = true; scene.add(sea);
  const foam = kit.box(scene, [6000, 0.05, 1.6], 0xeef0ea, [0, 0.03, SEA_Z - 11]);
  // clouds
  { const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xd6dee8, emissiveIntensity: 0.4, flatShading: true, fog: false }); const r = rng(97);
    for (let n = 0; n < 120; n++) { const a = r() * Math.PI * 2, d = 230 + r() * 650, g = new THREE.Group(); g.position.set(d * Math.cos(a), 55 + r() * 100 + d * 0.06, d * Math.sin(a)); scene.add(g);
      const k = 3 + Math.floor(r() * 3); for (let i = 0; i < k; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cm); m.scale.set(26 + r() * 22, 9 + r() * 6, 18 + r() * 12); m.position.set((i - k / 2) * 24 + r() * 8, r() * 6, r() * 10); g.add(m); } } }
  const CREEKS = [
    [[-70, SEA_Z - 6], [-62, -90], [-74, -60], [-58, -30], [-66, 0], [-50, 30], [-56, 60], [-44, 100]],
    [[-20, SEA_Z - 6], [-28, -95], [-14, -72], [-30, -55]],
    [[60, SEA_Z - 6], [70, -92], [56, -64], [74, -40], [62, -10], [80, 20], [70, 50]],
    [[-130, SEA_Z - 6], [-120, -80], [-140, -40], [-118, 10], [-132, 60]],
    [[140, SEA_Z - 6], [128, -70], [146, -30], [130, 20]],
  ];
  const creeks = CREEKS.map((p, k) => { const m = new THREE.Mesh(ribbonGeo(p, k === 0 ? 4.5 : 3.2, 0.03), creekMat); m.receiveShadow = true; scene.add(m); return m; });
  const creekDist = (x, z) => { let m = 1e9; for (const P of CREEKS) for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - ax - k * dx, z - az - k * dz)); } return m; };

  // ---------------- marsh tufts (low contrast), sea lavender ----------------
  const GEND = V3(-3, 0, 60);                  // Gus at the end, on the flat at the foot of the mound
  const HOOK = [[-92, 140], [-82, 100], [-72, 60], [-60, 20], [-50, -20], [-40, -66]];
  const hookDist = (x, z) => { let m = 1e9; for (let i = 0; i < HOOK.length - 1; i++) { const [ax, az] = HOOK[i], [bx, bz] = HOOK[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - ax - k * dx, z - az - k * dz)); } return m; };
  const tuftL = [];
  const rT = rng(17);
  for (let n = 0; n < 60000 && tuftL.length < 16000; n++) {
    const near = n % 2 === 0;
    let x, z;
    if (near) { const i = Math.floor(rT() * (HOOK.length - 1)), u = rT(); x = lerp(HOOK[i][0], HOOK[i + 1][0], u) + (rT() - 0.5) * 24; z = lerp(HOOK[i][1], HOOK[i + 1][1], u) + (rT() - 0.5) * 24; }
    else if (n % 4 === 1) { const a = rT() * 6.283, d = 41 + rT() * 50; x = d * Math.cos(a); z = d * Math.sin(a); }
    else { x = -200 + rT() * 400; z = SEA_Z + 6 + rT() * 300; }
    if (Math.hypot(x, z) < 41 || creekDist(x, z) < 3 || z < SEA_Z + 4 || Math.abs(z - DIKE_Z) < 12) continue;
    if (Math.hypot(x - GEND.x, z - GEND.z) < 2.2) continue;
    const hd = hookDist(x, z); if (hd < 0.5) continue;
    const h = 0.18 + rT() * (hd < 8 ? 0.5 : 0.3), k = rT();
    tuftL.push({ p: [x, h / 2, z], s: [0.4 + rT() * 0.35, h, 0.4 + rT() * 0.35], ry: rT() * 3, c: k < 0.18 ? 0x9a86a8 : k < 0.55 ? 0x76905a : k < 0.85 ? 0x8a9c62 : 0x6d8452 });
  }
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), tuftL, false, new THREE.ConeGeometry(0.5, 1, 5));

  // sheep and grazing cattle on the marsh (context)
  const mkSheep = (parent) => {
    const g = new THREE.Group(); parent.add(g);
    const fleece = new THREE.Group(); g.add(fleece);
    const fm = new THREE.MeshStandardMaterial({ color: 0xf1ede2, roughness: 1, flatShading: true });
    for (const [x, y, z, s] of [[0, 0.55, 0, 0.36], [0.22, 0.58, 0.1, 0.26], [-0.22, 0.56, -0.08, 0.28], [0.05, 0.72, -0.1, 0.24], [-0.15, 0.7, 0.12, 0.22]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), fm); m.position.set(x, y, z); m.castShadow = true; fleece.add(m); }
    const bald = kit.box(g, [0.62, 0.36, 0.34], 0xe8c8bc, [0, 0.38, 0]);
    for (const [dx, dz] of [[0.2, 0.1], [0.2, -0.1], [-0.2, 0.1], [-0.2, -0.1]]) kit.box(g, [0.07, 0.3, 0.07], 0x2a2a2a, [dx, 0, dz]);
    const hd = new THREE.Group(); hd.position.set(0.36, 0.6, 0); g.add(hd); kit.box(hd, [0.26, 0.24, 0.2], 0x2a2a2a, [0.1, -0.08, 0]);
    for (const s of [-1, 1]) kit.box(hd, [0.04, 0.12, 0.1], 0x2a2a2a, [0.02, 0.06, s * 0.13]);
    return { g, hd, fleece, bald };
  };
  const flock = [];
  { const P = [[-34, 64], [-30, 70], [-38, 72], [-22, 34], [-12, 38], [-18, 28], [20, 70], [26, 74], [-50, 20], [-46, 14], [-86, 128], [-95, 122], [-84, 117], [-79, 108], [-90, 112], [-77, 95], [-88, 96]];
    P.forEach(([x, z], n) => { const s = mkSheep(scene); s.g.scale.setScalar(1.5); s.g.position.set(x, 0, z); s.g.rotation.y = n * 1.9; flock.push({ ...s, ph: n }); }); }
  const mkCow = (parent, col) => {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [1.7, 0.8, 0.75], col, [0, 0.7, 0]);
    const legs = [];
    for (const [dx, dz] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) { const l = new THREE.Group(); l.position.set(dx, 0.7, dz); g.add(l); kit.box(l, [0.16, 0.7, 0.16], col, [0, -0.7, 0]); legs.push(l); }
    const hd = new THREE.Group(); hd.position.set(0.9, 1.05, 0); g.add(hd); kit.box(hd, [0.5, 0.42, 0.42], col, [0.2, -0.2, 0]);
    for (const s of [-1, 1]) { const h = kit.box(hd, [0.06, 0.22, 0.06], 0xe8e0cc, [0.1, 0.08, s * 0.2]); h.rotation.x = s * 0.6; }
    return { g, hd, legs };
  };

  // ---------------- houses ----------------
  const prismGeo = (hw, h, len) => { const sh = new THREE.Shape(); sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, h); sh.lineTo(-hw, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); return g; };
  const WH = 2.2;
  const makeHouse = (parent, L, W, RH = 2.6, alt = false) => {
    const g = new THREE.Group(); parent.add(g);
    const w = new THREE.Mesh(new THREE.BoxGeometry(L, WH + 3, W), alt ? wallMat2 : wallMat); w.position.y = (WH - 3) / 2; w.castShadow = w.receiveShadow = true; g.add(w);
    const r = new THREE.Mesh(prismGeo(W / 2 + 0.45, RH, L + 0.6), roofMat); r.position.y = WH - 0.05; r.castShadow = r.receiveShadow = true; g.add(r);
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 0.08), darkMat); d.position.set(L * 0.3, 0.95, W / 2 + 0.02); g.add(d);
    const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.08), darkMat); d2.position.set(-L * 0.25, 0.8, -W / 2 - 0.02); g.add(d2);
    g.userData = { L, W, top: WH + RH };
    return g;
  };

  // ---------------- hero mound ----------------
  const hero = moundMesh(moundMat, 44, 96); scene.add(hero); hero.visible = false;
  // single farmstead at the centre (naive house -> mound house)
  const farm = makeHouse(scene, 10, 5, 3.0); farm.visible = false; const FZ = -2.8;
  // neighbouring farm mounds (S6)
  const ringC = []; for (let k = 0; k < 8; k++) for (const s of [-1, 1]) ringC.push(THREE.MathUtils.degToRad(22.5 + k * 45 + s * 12));
  const NBA = [ringC[1], ringC[7], ringC[12]];   // angles of the three neighbours
  const NBR = 23;
  const nbs = NBA.map(a => { const m = moundMesh(nbMat, 18, 40); m.position.set(NBR * Math.cos(a), 0, NBR * Math.sin(a)); m.visible = false; scene.add(m); return m; });
  // ring houses
  const houses = [];
  const addRing = (r, angs, L, W, ring, alt) => angs.forEach((a, k) => { const g = makeHouse(scene, L, W, 2.4, alt ^ (k % 2 === 1)); g.visible = false; houses.push({ g, r, a, L, W, ring, k }); });
  const D2R = THREE.MathUtils.degToRad;
  addRing(9.5, [22.5, 67.5, 292.5, 337.5].map(D2R), 6, 4, 0, false);
  addRing(16, [0, 1, 2, 3, 4, 5, 6, 7].map(k => D2R(22.5 + 45 * k)), 8, 4.5, 1, true);
  addRing(23, ringC, 6.5, 4, 2, false);
  const nbHouse = NBA.map(a => houses.find(h => h.ring === 2 && Math.abs(h.a - a) < 1e-6));
  // pond (dobbe) on the crown
  const PA = D2R(202.5), PR = 8.6, PX = PR * Math.cos(PA), PZ = PR * Math.sin(PA);
  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.06, 28), new THREE.MeshStandardMaterial({ color: 0x5e5a44, roughness: 1 })); scene.add(pondRim);
  const pondMat = new THREE.MeshStandardMaterial({ color: 0x6a5a44, roughness: 0.3, metalness: 0.1, emissive: 0x9fd8ff, emissiveIntensity: 0 });
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.06, 28), pondMat); scene.add(pond);
  // radial lanes (8 spokes) as ribbons draped over the current profile
  const NSP = 8, LN = 40;
  const lanes = [];
  const laneMat = new THREE.MeshStandardMaterial({ color: 0xb8a684, roughness: 1, clippingPlanes: [planeCut] });
  for (let k = 0; k < NSP; k++) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((LN + 1) * 2 * 3), 3));
    const idx = []; for (let i = 0; i < LN; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    const m = new THREE.Mesh(g, laneMat); m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); lanes.push({ m, a: D2R(k * 45) });
  }
  // section faces: S5 cutaway (plane z = 0) and dig cut (plane x = c)
  const secMats = LAYCOL.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide }));
  const sec5 = LAY.slice(0, 4).map(([h, rt, rb], k) => { const m = new THREE.Mesh(sectionGeo(profile(h, rt, rb), rb, 0), secMats[k]); m.position.z = 0.02 * (5 - k); m.visible = false; scene.add(m); return m; });
  const digSec = LAY.map((L, k) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), secMats[k]); m.rotation.y = Math.PI / 2; m.visible = false; scene.add(m); return m; });

  // ---------------- flood water, waves ----------------
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), floodMat); flood.rotation.x = -Math.PI / 2; flood.receiveShadow = true; scene.add(flood);
  const _o = new THREE.Object3D();
  const NWV = 140;
  const waveIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: 0xf4f6f2, transparent: true, opacity: 0.45 }), NWV);
  waveIM.frustumCulled = false; scene.add(waveIM);
  const rW = rng(44), waves = []; for (let n = 0; n < NWV; n++) waves.push({ a: rW() * Math.PI * 2, r: rW(), x: rW(), ph: rW(), v: 0.7 + rW() * 0.6 });

  // ---------------- sods (S3), rain (S10), dike (S14), carts + fields (S15-16), finds (S17) ----------------
  const NSOD = 70;
  const sodIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.35, 0.6), new THREE.MeshStandardMaterial({ map: speckTex(31, '#6f7f4c', 400, 0.08, 64), roughness: 1 }), NSOD);
  sodIM.frustumCulled = false; sodIM.castShadow = true; scene.add(sodIM);
  const rS = rng(51), sods = []; for (let n = 0; n < NSOD; n++) { const a = rS() * Math.PI * 2, r = Math.sqrt(rS()) * 10.5; sods.push({ x: r * Math.cos(a), z: r * Math.sin(a), ry: rS() * 3, ph: rS(), clay: rS() < 0.4 }); }
  const NRN = 220;
  const rainIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.5, 0.03), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.7 }), NRN);
  rainIM.frustumCulled = false; scene.add(rainIM);
  const rR = rng(5), drops = []; for (let n = 0; n < NRN; n++) drops.push({ x: (rR() - 0.5) * 22, z: (rR() - 0.5) * 22, ph: rR(), v: 0.8 + rR() * 0.4 });
  // dike: trapezoid section, grows along x
  const DL = 900;
  const dike = (() => { const sh = new THREE.Shape(); sh.moveTo(-8, 0); sh.lineTo(-1.6, 4.2); sh.lineTo(1.6, 4.2); sh.lineTo(8, 0); sh.lineTo(-8, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: DL, bevelEnabled: false }); geo.rotateY(Math.PI / 2);   // extrusion along +x from x = 0
    const t = speckTex(32, '#86a061', 700, 0.045, 128); t.repeat.set(1, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.position.set(-DL / 2, 0, DIKE_Z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; })();
  const dikeH = (x, z, k) => { const xf = -DL / 2 + DL * k; if (x > xf) return 0; const dz = Math.abs(z - DIKE_Z); return dz < 1.6 ? 4.2 : dz < 8 ? 4.2 * (8 - dz) / 6.4 : 0; };
  // carts with horses
  const carts = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.2, 0.5, 1.3], 0x7a5a3a, [0, 0.55, 0]);
    const load = kit.box(g, [2.0, 0.5, 1.1], 0x3e3226, [0, 1.0, 0]);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 12), darkMat); w.rotation.x = Math.PI / 2; w.position.set(-0.2, 0.45, s * 0.72); g.add(w); }
    const horse = new THREE.Group(); horse.position.x = 2.6; g.add(horse);
    kit.box(horse, [1.6, 0.7, 0.55], 0x6a4a32, [0, 1.0, 0]);
    for (const [dx, dz] of [[0.6, 0.18], [0.6, -0.18], [-0.6, 0.18], [-0.6, -0.18]]) kit.box(horse, [0.14, 0.75, 0.14], 0x5a3e2a, [dx, 0, dz]);
    const hh = kit.box(horse, [0.4, 0.75, 0.32], 0x6a4a32, [0.95, 1.2, 0]); hh.rotation.z = -0.5;
    const driver = kit.person(g, [0.4, 0.8, 0]); driver.children[0].material = kit.mat([0x4f6f8f, 0x6f8a5a, 0x8a6a4a, 0x5a5a6a][n]);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    carts.push({ g, load, ph: n / 4 });
  }
  const FIELD = { x0: 62, x1: 118, z0: -26, z1: 26 };
  const NPATCH = 10;
  const patches = []; for (let k = 0; k < NPATCH; k++) { const m = kit.box(scene, [7, 0.08, 3.2], 0x4a3c2e, [FIELD.x0 + 4 + (k % 5) * 11, 0.04, FIELD.z0 + 8 + Math.floor(k / 5) * 26]); m.visible = false; patches.push(m); }
  const sproutL = []; { const r = rng(71); for (let n = 0; n < 700; n++) { const k = n % NPATCH, P = patches[k].position; sproutL.push({ p: [P.x + (r() - 0.5) * 6.6, 0.08, P.z + (r() - 0.5) * 3.0], s: [0.3, 0.6, 0.3], ry: r() * 3, c: [0x6fa04a, 0x7fb055, 0x5e9440][n % 3] }); } }
  const sproutIM = instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), sproutL, false, new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0)); sproutIM.visible = false;
  const farmers = [0, 1, 2].map(n => { const p = kit.person(scene, [FIELD.x0 + 8 + n * 16, 0, FIELD.z0 + 18 + n * 4]); p.children[0].material = kit.mat([0x7a5a8a, 0x5a7a8a, 0x8a7a4a][n]); p.visible = false; return p; });
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xf2c24a, metalness: 0.6, roughness: 0.3, emissive: 0x6a4a10 });
  const coins = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14), coinMat); m.visible = false; scene.add(m); coins.push(m); }
  // finds: pots, combs, bones, beads
  const findMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: 0xffd27a, emissiveIntensity: 0 });
  const finds = [];
  const potGeo = new THREE.LatheGeometry([[0, 0], [0.32, 0.05], [0.42, 0.3], [0.34, 0.62], [0.22, 0.72], [0.26, 0.82]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  for (let n = 0; n < 12; n++) {
    const kind = n % 4, g = new THREE.Group(); scene.add(g); let m;
    if (kind === 0) { m = new THREE.Mesh(potGeo, findMat(0x8a5a3a)); m.scale.setScalar(1.1); }
    else if (kind === 1) { m = new THREE.Group(); const mm = findMat(0xd8cbb0); kit.box(m, [0.9, 0.22, 0.08], null, [0, 0, 0], { material: mm }); for (let i = 0; i < 9; i++) kit.box(m, [0.05, 0.22, 0.06], null, [-0.4 + i * 0.1, -0.2, 0], { material: mm }); m.children.forEach(c => c.material = mm); m.userData.mat = mm; }
    else if (kind === 2) { m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 6), findMat(0xe8e0cc)); m.rotation.z = 1.2; }
    else { m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), findMat([0x4a8a9a, 0xc08a3a, 0x7a9a5a][n % 3])); }
    g.add(m); g.visible = false;
    finds.push({ g, m, mat: m.material || m.userData.mat, y: 1.0 + (n % 6) * 1.1, s: -10 + (n * 7.3) % 20, kind });
  }
  // distant terps (S18 on): mound + 1-3 farmhouses each
  const farT = [];
  { const r = rng(83); let tries = 0;
    while (farT.length < 34 && tries++ < 2000) {
      const a = r() * Math.PI * 2, d = 75 + r() * 360, x = d * Math.cos(a), z = d * Math.sin(a) * 0.9 + 40;
      if (z < DIKE_Z + 18 || (x > FIELD.x0 - 20 && x < FIELD.x1 + 20 && z > FIELD.z0 - 20 && z < FIELD.z1 + 20)) continue;
      const h = 2 + r() * 3, rt = 4 + r() * 5, rb = rt + 9 + r() * 8;
      if (farT.some(o => Math.hypot(o.x - x, o.z - z) < o.rb + rb + 6)) continue;
      if (hookDist(x, z) < rb + 6 || Math.hypot(x - GEND.x, z - GEND.z) < rb + 12) continue;
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      const m = moundMesh(farMat, 14, 32); m.userData.set(h, rt, rb); g.add(m);
      const nh = 1 + Math.floor(r() * 3);
      for (let i = 0; i < nh; i++) { const hs = makeHouse(g, 7, 4, 2.4, i % 2 === 1); const aa = r() * 6.28, rr = nh > 1 ? rt * 0.5 : 0; hs.position.set(rr * Math.cos(aa), h, rr * Math.sin(aa)); hs.rotation.y = r() * 3; }
      g.visible = false; farT.push({ g, x, z, h, rt, rb, f: profile(h, rt, rb), d });
    } }

  // ---------------- people on the terp ----------------
  const folk = [0, 1, 2, 3, 4].map(n => { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x4f6f8f, 0x8a5a4a, 0x6f8a5a, 0x5a5a6a, 0x7a6a4a][n]); p.visible = false; return p; });
  const terpSheep = [0, 1, 2].map(n => { const s = mkSheep(scene); s.g.scale.setScalar(1.4); s.g.visible = false; return s; });
  const cows = [0x4a3a30, 0x7a4e32, 0x2e2a28, 0x8a6a4a].map(c => mkCow(scene, c));

  // ---------------- Gus + knitting ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const knit = new THREE.Group(); knit.position.set(0.95, 0.72, 0); gus.add(knit);
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xd8c08a, roughness: 0.6 });
  const needles = [-1, 1].map(s => { const p = new THREE.Group(); knit.add(p); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), needleMat); m.rotation.z = Math.PI / 2; m.position.x = 0.1; p.add(m); p.userData.s = s; return p; });
  const stripeTex = canvasTex(32, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e0b040' : '#3f8f8a'; g.fillRect(0, i * h / 8, w, h / 8); } });
  const scarfMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 1 });
  const scarfHang = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.05).translate(0, -0.5, 0), scarfMat); scarfHang.position.set(0.3, 0, 0); knit.add(scarfHang);
  const NFOLD = 26;
  const folds = []; for (let i = 0; i < NFOLD; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe0b040 : 0x3f8f8a, roughness: 1 })); m.castShadow = true; m.visible = false; scene.add(m); folds.push(m); }
  const yarn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xf1ede2 })); yarn.userData.r = 1; scene.add(yarn);
  const gagSheep = mkSheep(scene); gagSheep.g.visible = false;
  // Gus gag spot on the crown (between the farmhouse and the pond), facing the camera side
  const GG = V3(-7.0, 0, 1.8), GSH = V3(-8.5, 0, 1.2), GROT = Math.atan2(0.6, -1.5);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    marsh: wAt(/^marsh/i, 0, 1.6), storm0: wAt(/^storm/i, 0, T1(0) - 1.4),
    farmhouse: wAt(/^farmhouse/i, 1, T0(1) + 1.4), flat: wAt(/^flat/i, 1, T1(1) - 1.0),
    tide2: wAt(/^tide/i, 2, T0(2) + 1.3), floods2: wAt(/^flood/i, 2, T1(2) - 0.8),
    mound3: wAt(/^mound/i, 3, T0(3) + 1.5), clay: wAt(/^clay/i, 3, T0(3) + 2.0), top3: wAt(/^top/i, 3, T1(3) - 0.4),
    years: wAt(/^years|^thousand/i, 4, T0(4) + 2.0), metre: wAt(/^met/i, 4, T1(4) - 1.2),
    rising: wAt(/^rising/i, 5, T0(5) + 1.2), layer: wAt(/^layer/i, 5, T0(5) + 2.4), dung: wAt(/^dung/i, 5, T1(5) - 1.2),
    merge: wAt(/^merge/i, 6, T0(6) + 1.0), terp6: wAt(/^terp/i, 6, T1(6) - 0.5),
    ring: wAt(/^ring/i, 7, T0(7) + 0.5), slopes: wAt(/^slope/i, 7, T0(7) + 1.6), spokes: wAt(/^spoke/i, 7, T1(7) - 0.5), lanes: wAt(/^lane/i, 7, T0(7) + 2.2),
    cattle: wAt(/^cattle/i, 8, T0(8) + 0.4), roof8: wAt(/^roof/i, 8, T0(8) + 1.6), dry: wAt(/^dry/i, 8, T1(8) - 0.4),
    seawater: wAt(/^seawater|^sea/i, 9, T0(9) + 1.8), drink: wAt(/^drink/i, 9, T1(9) - 0.6),
    pond: wAt(/^pond/i, 10, T0(10) + 1.0), rain: wAt(/^rain/i, 10, T0(10) + 1.8), people: wAt(/^people/i, 10, T1(10) - 1.2),
    knit: wAt(/^knit/i, 11, T0(11) + 1.6), wool: wAt(/^wool/i, 11, T1(11) - 1.2), sheep11: wAt(/^sheep/i, 11, T1(11) - 0.4),
    longer: wAt(/^longer/i, 12, T0(12) + 1.0), bald: wAt(/^bald/i, 12, T1(12) - 0.5),
    tallest: wAt(/^tallest/i, 13, T0(13) + 1.3), n88: wAt(/^(8|eight)/i, 13, T1(13) - 1.6),
    n1200: wAt(/^(1200|twelve)/i, 14, T0(14) + 0.7), dikes: wAt(/^dike/i, 14, T0(14) + 1.6), stopped: wAt(/^stopp/i, 14, T1(14) - 0.4),
    n1800: wAt(/^(1800|eighteen)/i, 15, T0(15) + 2.0), dug: wAt(/^dug/i, 15, T1(15) - 1.4), fert: wAt(/^fertili/i, 15, T1(15) - 0.7),
    muck: wAt(/^muck/i, 16, T0(16) + 1.2), bought: wAt(/^bought/i, 16, T1(16) - 0.6),
    finds: wAt(/^finds/i, 17, T0(17) + 1.6), n1000: wAt(/^(thousand|1000|a)$/i, 17, T1(17) - 1.2),
    n1200b: wAt(/^(1200|twelve)/i, 18, T0(18) + 0.4), groningen: wAt(/^groningen/i, 18, T1(18) - 0.5),
  };
  { const th = words.find(w => /thousand/i.test(w.w) && w.s >= T0(17)); if (th) wn.n1000 = th.s - 0.3; }
  Hh(lbl('FERTILE SALT MARSH', GRN), Math.max(0.4, wn.marsh - 0.2), T0(1), 0, YA, 0.11);
  Hh(lbl('STORM TIDES', BLU), wn.storm0 - 0.1, T0(1), 0, YB, 0.12);
  Hh(lbl('ON THE FLAT', WRM), wn.flat - 0.2, T0(2), 0, YA, 0.13);
  Hh(lbl('FLOODED!', ORG), wn.floods2 - 0.1, T0(3), 0, YA, 0.14);
  Hh(lbl('CLAY + SODS', YEL), wn.clay - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('≈ 2,500 YEARS AGO', WRM), wn.years - 0.1, T0(5), 0, YA, 0.11);
  Hh(lbl('≈ 1 M ABOVE THE FLOODS', BLU), wn.metre - 0.1, T0(5), 0, YB, 0.1);
  Hh(lbl('LAYER ON LAYER', YEL), wn.layer - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('DUNG + RUBBISH', WRM), wn.dung - 0.1, T0(6), 0, YB, 0.11);
  Hh(lbl('VILLAGE TERP', YEL), wn.terp6 - 0.15, T0(7), 0, YA, 0.13);
  Hh(lbl('HOUSES IN RINGS', WRM), wn.ring - 0.1, T0(8), 0, YA, 0.12);
  Hh(lbl('LANES LIKE SPOKES', YEL), wn.spokes - 0.25, T0(8), 0, YB, 0.11);
  Hh(lbl('COWS UNDER YOUR ROOF', WRM), wn.roof8 - 0.1, T0(9), 0, YA, 0.1);
  Hh(lbl('HIGH + DRY', GRN), wn.dry - 0.15, T0(9), 0, YB, 0.12);
  Hh(lbl('SALT WATER', BLU), wn.seawater - 0.1, T0(10), 0, YA, 0.13);
  Hh(lbl('UNDRINKABLE', ORG), wn.drink - 0.1, T0(10), 0, YB, 0.12);
  Hh(lbl('RAINWATER POND', BLU), wn.pond - 0.1, T0(11), 0, YA, 0.12);
  Hh(kit.bubble(scene, 'Just one more row!', [0, 0, 0], 1), wn.bald - 0.1, T0(13), -0.1, YB + 0.05, 0.19);
  Hh(lbl('TALLEST: ≈ 8.8 M', YEL), wn.n88 - 0.1, T0(14), 0, YA, 0.12);
  Hh(lbl('DIKES ≈ 1200', GRN), wn.n1200 - 0.1, T0(15), 0, YA, 0.13);
  Hh(lbl('TERP DIGGING', ORG), wn.n1800 - 0.1, T0(16), 0, YA, 0.13);
  Hh(lbl('= FERTILISER', GRN), wn.fert - 0.15, T0(16), 0, YB, 0.12);
  Hh(lbl('MADE OF MUCK', WRM), wn.muck - 0.15, T0(17), 0, YA, 0.13);
  Hh(lbl('BOUGHT BACK', YEL), wn.bought - 0.15, T0(17), 0, YB, 0.12);
  Hh(lbl('COUNTLESS FINDS', YEL), wn.finds - 0.1, T0(18), 0, YA, 0.12);
  Hh(lbl('1,000+ YEARS IN ONE MOUND', WRM), wn.n1000 - 0.1, T0(18), 0, YB, 0.1);
  Hh(lbl('≈ 1,200 TERPS', YEL), wn.n1200b - 0.1, T0(19), 0, YA, 0.13);
  Hh(lbl('FRIESLAND + GRONINGEN', WRM), wn.groningen - 0.3, T0(19), 0, YB, 0.1);
  Hh(lbl('FRISIAN TERP'), T0(SN.reveal) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Dwelling mound · Hogebeintum, Netherlands', WRM), T0(SN.reveal) + 0.8, T0(SN.follow), 0, 0.88, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(SN.follow) + 0.6, END + 1, 0.45, -0.4, 0.12);

  // ---------------- timeline: hero profile, water, dig ----------------
  const lerpP = (A, B, k) => A.map((v, i) => lerp(v, B[i], k));
  const tMound = wn.mound3 - 0.3, MOUND_D = 2.4;
  const tLay = [wn.rising - 0.2, wn.layer - 0.1, wn.dung - 0.3];
  const heroP = t => {
    if (t < tMound) return null;
    let p = lerpP([0.01, 6, 12], LAY[0], prog(t, tMound, MOUND_D, ease.out));
    for (let k = 0; k < 3; k++) p = lerpP(p, LAY[k + 1], prog(t, tLay[k], 0.9, ease.out));
    p = lerpP(p, LAY[4], prog(t, T0(SN.merge) + 0.2, D6(), ease.inOut));
    p = lerpP(p, LAY[6], prog(t, T0(SN.tall) + 0.3, 3.4, ease.inOut));
    return p;
  };
  function D6() { return Math.max(1, wn.terp6 - T0(SN.merge) - 0.2); }
  const nbK = t => t < T0(SN.merge) ? 0 : prog(t, T0(SN.merge) - 0.05, 0.6, ease.back) * (1 - prog(t, T0(SN.merge) + D6() * 0.6, D6() * 0.5, ease.inOut));
  const waterY = t => {
    if (t < T0(SN.flood)) return -1;
    if (t < T0(SN.mound)) return lerp(-0.3, 1.1, prog(t, wn.tide2 - 0.4, 2.2, ease.inOut));
    if (t < T0(SN.first)) return lerp(1.1, -0.4, prog(t, T0(SN.mound), 0.8));
    if (t < T0(SN.layers)) return lerp(-0.3, 0.2, prog(t, T0(SN.first) + 0.3, 2.0, ease.out));
    if (t < T0(SN.cattle)) return -1;
    if (t < T0(SN.dikes)) return lerp(-0.3, 0.9, prog(t, T0(SN.cattle) + 1.2, 2.2, ease.inOut));
    if (t < T0(SN.dig)) return lerp(0.9, -0.4, prog(t, T0(SN.dikes) + 0.3, 1.8, ease.inOut));
    return -1;
  };
  const dikeK = t => { if (t < T0(SN.dikes)) return 0; if (t >= T0(SN.dig)) return 1; const xf = lerp(-150, 70, prog(t, T0(SN.dikes), T1(SN.dikes) - T0(SN.dikes) + 0.3, ease.linear)); return (xf + DL / 2) / DL; };
  const digOn = t => t >= T0(SN.dig) && t < T0(SN.count);
  const digC = t => lerp(41, 24, prog(t, T0(SN.dig) + 0.4, wn.fert - T0(SN.dig), ease.inOut));
  const pondK = t => t < T0(SN.pond) ? 0 : prog(t, wn.pond - 0.2, 2.6, ease.out);

  // terrain height (hero + neighbours + far terps + dike), for houses, people and the camera check
  let curF = null, curP = null;
  const groundH = (x, z, t) => {
    let h = 0;
    if (curF && hero.visible) { const cut = (digOn(t) && x > digC(t)) || (t >= T0(SN.layers) && t < T0(SN.merge) && z > 0); if (!cut) h = curF(Math.hypot(x, z)); }
    nbs.forEach((m, i) => { if (m.visible) h = Math.max(h, m.userData.f(Math.hypot(x - m.position.x, z - m.position.z))); });
    for (const o of farT) if (o.g.visible) h = Math.max(h, o.f(Math.hypot(x - o.x, z - o.z)) * o.g.scale.y);
    h = Math.max(h, dikeH(x, z, dikeK(t)));
    return h;
  };
  const footY = (x, z, a, L, W, t) => { const tx = -Math.sin(a), tz = Math.cos(a), rx = Math.cos(a), rz = Math.sin(a); let m = 1e9; for (const [u, v] of [[0, 0], [L / 2, W / 2], [L / 2, -W / 2], [-L / 2, W / 2], [-L / 2, -W / 2]]) m = Math.min(m, groundH(x + tx * u + rx * v, z + tz * u + rz * v, t)); return m; };
  const popT = h => h.ring === 0 ? wn.ring - 0.3 + h.k * 0.12 : h.ring === 1 ? wn.slopes - 0.5 + h.k * 0.1 : wn.slopes + 0.1 + h.k * 0.06;
  const houseOn = (h, t) => nbHouse.includes(h) ? t >= T0(SN.merge) - 0.05 : t >= popT(h);

  // ---------------- per-frame update ----------------
  const sunOff = [120, 200, 140];
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + sunOff[0], y + sunOff[1], z + sunOff[2]); sun.target.updateMatrixWorld(); };
  let wl = -1;
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 260; scene.fog.far = t >= T0(SN.count) && t < T0(SN.reveal) ? 2600 : 1500;
    lTex.offset.set(t * 0.006, t * 0.012); cTex.offset.set(0, -t * 0.12);
    foam.position.z = SEA_Z - 11 + 0.6 * Math.sin(t * 1.3);
    if (t < T0(SN.naive)) focusSun(0, 0, 0); else if (t >= T0(SN.dig) && t < T0(SN.finds) + 0.01 && t >= T0(SN.muck)) focusSun(85, 0, 0); else if (t >= T0(SN.dikes) && t < T0(SN.dig)) focusSun(0, 0, DIKE_Z); else focusSun(0, 0, 0);
    flock.forEach(o => { o.hd.rotation.z = -0.5 + 0.3 * Math.sin(t * 1.4 + o.ph); });

    // ---- hero mound ----
    curP = heroP(t);
    hero.visible = !!curP;
    if (curP) { hero.userData.set(...curP); curF = profile(...curP); } else curF = null;
    // section planes
    const s5 = t >= T0(SN.layers) && t < T0(SN.merge);
    const dig = digOn(t);
    if (s5) { planeCut.normal.set(0, 0, -1); planeCut.constant = 0; }
    else if (dig) { planeCut.normal.set(-1, 0, 0); planeCut.constant = digC(t); }
    else planeCut.constant = 1e4;
    sec5.forEach((m, k) => { const kk = k === 0 ? 1 : prog(t, tLay[k - 1], 0.9, ease.out); m.visible = s5 && kk > 0.01; m.scale.y = Math.max(0.01, kk); });
    digSec.forEach((m, k) => {
      const [h, rt, rb] = LAY[k], c = digC(t);
      m.visible = dig && rb > c + 0.05;
      if (!m.visible) return;
      if (m.userData.c !== c) { m.geometry.dispose(); m.geometry = sectionGeo(profile(h, rt, rb), rb, c, 40); m.userData.c = c; }
      m.position.set(c + 0.02 * (8 - k), 0, 0);
    });
    // neighbours
    const nk = nbK(t);
    nbs.forEach(m => { m.visible = nk > 0.01 && t < T0(SN.rings); const p = [3.0 * nk, 4.5, 11]; m.userData.set(...p); m.userData.f = profile(...p); });

    // ---- farm (centre) ----
    farm.visible = t >= wn.farmhouse - 0.35;
    if (farm.visible) {
      const pk = ease.back(clamp((t - wn.farmhouse + 0.35) / 0.5));
      farm.scale.set(1, Math.max(0.01, pk), 1);
      farm.position.set(0, footY(0, FZ, Math.PI / 2, 10, 5, t), FZ); farm.rotation.y = 0;
      if (dig && 5 > digC(t) - 2) farm.visible = false;
    }
    // ---- ring houses ----
    houses.forEach(h => {
      const vis = houseOn(h, t) && !(dig && h.r * Math.cos(h.a) + h.L / 2 > digC(t) - 1.0);
      h.g.visible = vis; if (!vis) return;
      const x = h.r * Math.cos(h.a), z = h.r * Math.sin(h.a);
      const pk = nbHouse.includes(h) && t < T0(SN.rings) ? ease.back(clamp((t - T0(SN.merge) + 0.05) / 0.5)) : ease.back(clamp((t - popT(h)) / 0.45));
      h.g.scale.set(1, Math.max(0.01, t >= T0(SN.rings) + 3 ? 1 : pk), 1);
      h.g.position.set(x, footY(x, z, h.a, h.L, h.W, t), z); h.g.rotation.y = -(h.a + Math.PI / 2);
    });
    // ---- lanes ----
    const laneK = t < T0(SN.rings) ? 0 : prog(t, wn.lanes - 0.4, 1.2, ease.inOut);
    lanes.forEach(({ m, a }, k) => {
      m.visible = laneK > 0.01 && !!curF; if (!m.visible) return;
      const rb = curP[2], r0 = 5.8, r1 = lerp(r0, rb + 1, laneK), p = m.geometry.attributes.position, ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i <= LN; i++) { const r = lerp(r0, r1, i / LN), y = curF(r) + 0.06, x = r * ca, z = r * sa; p.setXYZ(i * 2, x - sa * 0.9, y, z + ca * 0.9); p.setXYZ(i * 2 + 1, x + sa * 0.9, y, z - ca * 0.9); }
      p.needsUpdate = true; m.geometry.computeVertexNormals();
    });
    // ---- pond ----
    const pk = pondK(t), onTop = t >= T0(SN.rings) && !!curF;
    pondRim.visible = pond.visible = onTop;
    if (onTop) {
      const y = curF(PR);
      pondRim.position.set(PX, y + 0.01, PZ);
      pond.position.set(PX, y + 0.03 + 0.03 * pk, PZ); pond.scale.set(lerp(0.25, 1, t >= T0(SN.pond) ? pk : 1), 1, lerp(0.25, 1, t >= T0(SN.pond) ? pk : 1));
      const kk = t < T0(SN.pond) ? 1 : pk;
      pondMat.color.setHex(0x6a5a44).lerp(new THREE.Color(0x7fb2c8), kk);
      pondMat.emissiveIntensity = t >= T0(SN.pond) && t < T0(SN.gag1) ? 0.35 * pk * (0.6 + 0.4 * Math.sin(t * 6)) : 0;
    }
    // ---- water ----
    wl = waterY(t);
    flood.visible = wl > -0.5; flood.position.y = wl;
    creeks.forEach(m => { m.visible = wl < 0.05; });
    // ---- people + sheep on the terp ----
    const life = t >= T0(SN.rings) + 1.0 && !!curF && t < T0(SN.dig) || t >= T0(SN.count);
    folk.forEach((p, n) => {
      p.visible = life && !(t >= T0(SN.gag1) && t < T0(SN.tall) && n < 2); if (!p.visible) return;
      const a = D2R(n * 45) + 0.02 * Math.sin(t * 0.5 + n), r = 12 + 10 * (0.5 + 0.5 * Math.sin(t * 0.35 + n * 1.7)), x = r * Math.cos(a) + Math.sin(a) * 0.4, z = r * Math.sin(a) - Math.cos(a) * 0.4;
      p.position.set(x, groundH(x, z, t), z); p.rotation.y = -a + (Math.cos(t * 0.35 + n * 1.7) > 0 ? Math.PI : 0);
    });
    terpSheep.forEach((s, n) => {
      s.g.visible = life; if (!life) return;
      const a = D2R(70 + n * 110), r = 13 + n * 2.5, x = r * Math.cos(a), z = r * Math.sin(a);
      s.g.position.set(x, groundH(x, z, t), z); s.g.rotation.y = a + n; s.hd.rotation.z = -0.5 + 0.3 * Math.sin(t * 1.3 + n);
    });
    // ---- cattle walk up lane 0 into a ring-B house ----
    cows.forEach((c, n) => {
      const ta = T0(SN.cattle) - 0.2 + n * 0.45, u = clamp((t - ta) / 3.0);
      c.g.visible = t >= T0(SN.cattle) - 0.3 && t < T0(SN.salt) && u < 0.98;
      if (!c.g.visible) return;
      const r = lerp(28 + n * 1.5, 15.2, ease.inOut(clamp(u / 0.8))), side = (n % 2 ? 1 : -1) * 0.35;
      let x = r, z = side;
      if (u > 0.8) { const v = (u - 0.8) / 0.2; x = 15.2; z = side + 4.0 * v; }
      c.g.position.set(x, groundH(x, z, t), z);
      c.g.rotation.y = u > 0.8 ? -Math.PI / 2 : Math.PI;
      c.g.scale.setScalar(u > 0.9 ? Math.max(0.01, (0.98 - u) / 0.08) : 1);
      c.legs.forEach((l, i) => { l.rotation.z = 0.4 * Math.sin(t * 9 + i * 1.7); });
      c.hd.rotation.z = -0.1 + 0.1 * Math.sin(t * 2 + n);
    });
    // ---- dike ----
    const dk = dikeK(t);
    dike.visible = dk > 0.001; dike.scale.x = Math.max(0.001, dk);
    // ---- carts, fields, coins ----
    const cartsOn = t >= T0(SN.dig) && t < T0(SN.finds);
    carts.forEach((c, n) => {
      c.g.visible = cartsOn; if (!cartsOn) return;
      const c0 = digC(t), u = ((t - T0(SN.dig)) / 7 + c.ph) % 1, x = lerp(c0 + 3.5, FIELD.x0 + 6 + n * 9, u), z = -9 + n * 6;
      c.g.position.set(x, groundH(x, z, t), z); c.g.rotation.y = 0; c.load.visible = u < 0.92;
      c.g.position.y += 0.05 * Math.abs(Math.sin(t * 7 + n));
    });
    const fieldOn = t >= T0(SN.dig) + 1 && t < T0(SN.count);
    patches.forEach((m, k) => { const kk = prog(t, T0(SN.muck) - 0.6 + k * 0.18, 0.4, ease.back); m.visible = fieldOn && kk > 0.01; m.scale.set(Math.max(0.01, kk), 1, Math.max(0.01, kk)); });
    { const k = prog(t, wn.muck - 0.2, 2.0, ease.out); sproutIM.visible = fieldOn && k > 0.01; sproutIM.scale.set(1, Math.max(0.01, k), 1); }
    farmers.forEach((p, n) => { p.visible = fieldOn; p.rotation.y = Math.PI / 2 + 0.3 * Math.sin(t * 2 + n); });
    coins.forEach((m, n) => {
      const ta = wn.bought - 0.4 + n * 0.12, u = (t - ta) / 0.9;
      m.visible = t >= T0(SN.muck) && u > 0 && u < 1;
      if (!m.visible) return;
      const f = farmers[n % 3].position, cp = carts[n % 4].g.position, A = V3(f.x, 1.4, f.z), B = V3(cp.x, 1.5, cp.z);
      m.position.copy(A.lerp(B, u)); m.position.y += 3 * Math.sin(Math.PI * u); m.rotation.set(t * 8 + n, 0, t * 5);
    });
    // ---- finds pop out of the cut face ----
    finds.forEach((f, n) => {
      const ta = wn.finds - 0.6 + n * 0.16, u = clamp((t - ta) / 0.6);
      f.g.visible = t >= T0(SN.finds) && t < T0(SN.count) && u > 0;
      if (!f.g.visible) return;
      const c = digC(t), q = ease.back(u);
      f.g.position.set(c + 0.3 + 1.4 * q, f.y + 0.25 * Math.sin(t * 2 + n) * u, f.s);
      f.g.rotation.set(0.3 * n, t * 1.2 + n, 0.2);
      f.g.scale.setScalar(Math.max(0.01, q) * 1.3);
      if (f.mat) f.mat.emissiveIntensity = 0.25 + 0.2 * Math.sin(t * 5 + n);
    });
    // ---- far terps ----
    farT.forEach((o, n) => {
      const ta = T0(SN.count) - 0.1 + (o.d / 435) * 2.2, k = t < T0(SN.count) ? 0 : ease.back(clamp((t - ta) / 0.5));
      o.g.visible = k > 0.01; o.g.scale.set(1, Math.max(0.01, k), 1);
    });

    // ---- Gus ----
    let gOn = false;
    gagSheep.g.visible = false; yarn.visible = false; folds.forEach(m => { m.visible = false; });
    if (t >= T0(SN.gag1) && t < T0(SN.tall)) {
      gOn = true; fold(); knit.visible = true;
      const y = curF ? curF(Math.hypot(GG.x, GG.z)) : 0;
      gus.position.set(GG.x, y + 0.01, GG.z); gus.rotation.set(0, GROT, 0);
      // knitting: needles click, scarf grows
      const kn = t >= wn.knit - 0.3;
      needles.forEach(p => { p.rotation.set(0, p.userData.s * (0.35 + (kn ? 0.25 * Math.sin(t * 16) : 0)), p.userData.s * 0.25); });
      const grow = prog(t, wn.knit - 0.3, T1(SN.gag2) - wn.knit, ease.linear);
      const nF = Math.floor(grow * NFOLD);
      scarfHang.scale.y = 0.75 * 0.999;
      const fx = GG.x + 0.42 * Math.cos(GROT) + 0.25, fz = GG.z - 0.42 * Math.sin(GROT) + 0.3;
      folds.forEach((m, i) => { m.visible = i < nF; m.position.set(fx + 0.04 * Math.sin(i * 2.1), y + 0.015 + i * 0.032, fz + 0.05 * Math.cos(i * 1.7)); m.rotation.y = -0.35 + 0.18 * Math.sin(i * 1.3); });
      head.rotation.set(0, -0.15, -0.35 + (kn ? 0.06 * Math.sin(t * 16) : 0));
      // sheep: fleece shrinks as the scarf grows
      gagSheep.g.visible = true;
      gagSheep.g.position.set(GSH.x, curF ? curF(Math.hypot(GSH.x, GSH.z)) : 0, GSH.z); gagSheep.g.scale.setScalar(1.25);
      const shrink = prog(t, T0(SN.gag2) + 0.2, wn.bald - T0(SN.gag2) - 0.2, ease.inOut);
      gagSheep.fleece.scale.setScalar(Math.max(0.01, 1 - shrink)); gagSheep.fleece.visible = shrink < 0.99;
      gagSheep.g.rotation.set(0, -0.4 + (t > wn.bald ? 0.05 * Math.sin(t * 40) : 0), 0);
      gagSheep.hd.rotation.set(0, t > wn.bald - 0.3 ? 0.6 : 0, t > wn.bald - 0.3 ? 0.15 : -0.3 + 0.2 * Math.sin(t * 1.3));
      // yarn from the fleece to the needles
      gus.updateMatrixWorld(true); gagSheep.g.updateMatrixWorld(true);
      const A = V3(0.05, 0.62 * (1 - shrink) + 0.4 * shrink, 0).applyMatrix4(gagSheep.g.matrixWorld), B = V3(0.15, 0, 0).applyMatrix4(knit.matrixWorld);
      setRod(yarn, A, B); yarn.visible = shrink < 0.99 && kn;
      if (t > wn.bald) { head.rotation.set(0, 0.3, 0.1 * Math.sin(t * 9)); }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; knit.visible = false;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GEND).add(V3(-0.8 * (1 - landK), 0.25 * Math.sin(landK * Math.PI), 0.5 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.01 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(1.12, 1.28, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 3.3 : 2.8; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) { cam.rotateX(-0.2); cam.rotateZ(0.14 * Math.sin(t * 2.6)); cam.rotateY(0.28 * Math.sin(t * 4.3)); cam.rotateX(0.05 * Math.sin(t * 4.1)); } if (t < T0(SN.follow)) { cam.rotateZ(0.035 * Math.sin(t * 1.9)); if (!(t >= T0(SN.gag1) && t < T0(SN.tall))) cam.rotateX(-0.1); } cam.updateMatrixWorld(); });
  // waves, sods, rain (need the camera)
  dir.post.push((t, cam) => {
    // wave crests: on the sea during the hook, on the flood otherwise
    const wm = t < T0(1) || (t >= T0(SN.dikes) && t < T0(SN.dig)) ? 'sea' : (wl > -0.2 ? 'flood' : null);
    waveIM.visible = !!wm;
    if (wm) waves.forEach((o, n) => {
      const p = (o.ph + t * 0.25 * o.v) % 1; let x, y, z, ry;
      if (wm === 'sea') { x = cam.position.x + (o.x - 0.5) * 120; z = SEA_Z - 14 - o.r * 70 + p * 18; y = 0.07; ry = 0; }
      else { const r = lerp(70, 8, p) * (0.6 + 0.6 * o.r); x = r * Math.cos(o.a); z = r * Math.sin(o.a); y = wl + 0.04; ry = -o.a + Math.PI / 2; if (groundH(x, z, t) > wl - 0.05) { y = -5; } }
      const sc = Math.min(clamp(p / 0.15), clamp((1 - p) / 0.15));
      _o.position.set(x, y, z); _o.rotation.set(0, ry, 0); _o.scale.set(1, 1, Math.max(0.02, sc)); _o.updateMatrix(); waveIM.setMatrixAt(n, _o.matrix);
    });
    waveIM.instanceMatrix.needsUpdate = true;
    // sods flying onto the growing mound
    const sodOn = t >= T0(SN.mound) && t < T0(SN.first) + 0.5;
    sodIM.visible = sodOn;
    if (sodOn) sods.forEach((o, n) => {
      const ta = tMound - 0.2 + o.ph * MOUND_D, u = (t - ta) / 0.7;
      let y, s = 1;
      const gy = curF ? curF(Math.hypot(o.x, o.z)) : 0;
      if (u < 0) { s = 0; y = 0; } else if (u < 1) { y = gy + 6 * (1 - u) * (1 - u) + 0.15; } else { y = gy + 0.12 - Math.min(0.3, (u - 1) * 0.2); }
      _o.position.set(o.x, y, o.z); _o.rotation.set(0, o.ry + (u < 1 ? u * 4 : 0), 0); _o.scale.setScalar(s); _o.updateMatrix(); sodIM.setMatrixAt(n, _o.matrix);
    });
    if (sodOn) sodIM.instanceMatrix.needsUpdate = true;
    // rain over the crown
    const rainOn = t >= wn.rain - 0.6 && t < T0(SN.gag1);
    rainIM.visible = rainOn;
    if (rainOn) { const top = curF ? curF(0) : 6; drops.forEach((d, n) => { const p = (d.ph + t * 0.9 * d.v) % 1; _o.position.set(PX + d.x, top + 14 * (1 - p), PZ + d.z); _o.rotation.set(0.15, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); rainIM.setMatrixAt(n, _o.matrix); }); rainIM.instanceMatrix.needsUpdate = true; }
  });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));

  const hookPos = cat([[-92, 0.9, 140], [-82, 0.9, 100], [-72, 1.0, 60], [-60, 1.1, 20], [-50, 1.6, -20], [-40, 3.0, -66]]);
  const hookLook = cat([[-82, 0.8, 100], [-72, 0.9, 60], [-60, 0.9, 20], [-50, 0.8, -20], [-40, 0.6, -66], [-34, 0.2, -135]]);
  const sweep = cat([[78, 3, 50], [58, 3.6, 36], [42, 6, 24]]);
  dir
    // S0 hook: skim low over the marsh toward the sea
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(Math.min(1, k + 0.05)).toArray() }; }, { fov: 74 })
    // S1-S2 farmhouse on the flat, then the storm tide floods it
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(2.3, 1.75, k), R = lerp(19, 14, k); return { pos: [Math.cos(a) * R, lerp(4.5, 3.2, k), Math.sin(a) * R], look: [0, lerp(2.0, 1.4, k), 0] }; }, { fov: 60 })
    // S3-S4 sods pile into a low mound, the house rides up, then the water stops below it
    .follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(0.6, 1.05, k), R = lerp(26, 19, k); return { pos: [Math.cos(a) * R, lerp(8, 4.5, k), Math.sin(a) * R], look: [0, lerp(1.0, 1.4, k), 0] }; }, { fov: 60 })
    // S5 section: layer on layer
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(3, -2, k), lerp(2.0, 2.8, k), lerp(11.5, 9.5, k)], look: [0, lerp(1.1, 1.9, k), 0] }; }, { fov: 64 })
    // S6 high: neighbours merge into one village mound
    .follow(T0(6), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, 1.25, k), R = lerp(62, 50, k); return { pos: [Math.cos(a) * R, lerp(30, 24, k), Math.sin(a) * R], look: [0, 2, 0] }; }, { fov: 62 })
    // S7 top-down orbit: rings of houses, radial lanes
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(-0.4, 0.5, k), R = lerp(24, 18, k); return { pos: [Math.cos(a) * R, lerp(52, 44, k), Math.sin(a) * R], look: [0, 4, 0] }; }, { fov: 66 })
    // S8 behind the cows walking up lane 0 as the water rises
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(50, 33, k), lerp(5.5, 8.5, k), lerp(-7, -6, k)], look: [lerp(30, 16, k), lerp(2.5, 5.5, k), lerp(0, 2, k)] }; }, { fov: 58 })
    // S9-S10 sweep over the salt flood, up to the pond on the crown
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), p = sweep.getPoint(k); return { pos: p.toArray(), look: [lerp(20, 4, k), lerp(2, 4, k), lerp(8, 0, k)] }; }, { fov: 60 })
    // S10 on the crown: rain fills the pond
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), a = D2R(lerp(232, 218, k)), r = lerp(13, 10.5, k), y = curF ? curF(r) : 6; return { pos: [r * Math.cos(a), y + lerp(3.2, 2.4, k), r * Math.sin(a)], look: [PX, y + 0.2, PZ + 0.5] }; }, { fov: 60 })
    // S11-S12 Gus knits a scarf straight off a sheep
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), y = curF ? curF(7.5) : 6; return { pos: [GG.x + lerp(0.7, 0.4, k), y + lerp(0.75, 0.7, k), GG.z + lerp(3.2, 2.9, k)], look: [GG.x - 0.45, y + 0.3, GG.z - 0.15] }; }, { fov: 32 })
    // S13 rise up the flank of the tallest terp
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-20, -12, k), lerp(2.6, 15, k), lerp(-52, -40, k)], look: [lerp(-8, -3, k), lerp(3, 8, k), lerp(-26, -12, k)] }; }, { fov: 60 })
    // S14 along the dike as it grows
    .follow(T0(14), (t, u) => { const xf = -DL / 2 + DL * dikeK(t); return { pos: [xf - 24, lerp(13, 11, u), DIKE_Z + lerp(34, 30, u)], look: [xf - 4, 1.5, DIKE_Z - 14] }; }, { fov: 62 })
    // S15 the cut face eats into the terp, carts haul the soil away
    .follow(T0(15), (t, u) => { const k = ease.cruise(u), c = digC(t); return { pos: [c + lerp(17, 13, k), lerp(7, 6, k), lerp(19, 15, k)], look: [c + 2, 3.0, 0] }; }, { fov: 60 })
    // S16 out to the fields: soil spread, crops sprout, coins change hands
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(70, 82, k), lerp(7, 5.5, k), lerp(26, 20, k)], look: [lerp(80, 90, k), 1, lerp(2, -2, k)] }; }, { fov: 60 })
    // S17 close on the cut face: finds pop out
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), c = digC(t); return { pos: [c + lerp(13, 9, k), lerp(4.5, 5.0, k), lerp(9, -4, k)], look: [c + 1, 3.6, lerp(2, -3, k)] }; }, { fov: 58 })
    // S18 pull up high: terps everywhere
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(40, 120, k), lerp(28, 150, k), lerp(70, 330, k)], look: [lerp(0, 0, k), 0, lerp(0, -40, k)] }; }, { fov: 62 })
    // S19 golden orbit around the village terp
    .follow(T0(19), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 0.95, k), R = lerp(78, 66, k); return { pos: [Math.cos(a) * R, lerp(20, 15, k), Math.sin(a) * R], look: [0, 5, 0] }; }, { fov: 60 })
    // S20 Gus at the foot of the mound, camera gliding alongside
    .follow(T0(20), (t, u) => {
      const d = lerp(3.65, 3.35, clamp((t - T0(20)) / (END - T0(20)))), cy = GEND.y + 0.83;
      const [dx, dz] = camDirF(t);
      return { pos: [GEND.x + dx * d, cy, GEND.z + dz * d], look: [GEND.x, cy, GEND.z] };
    }, { fov: 34 });

  dir.punch([wn.storm0, wn.farmhouse, wn.floods2, wn.clay, wn.years, wn.metre, wn.layer, wn.terp6, wn.spokes, wn.dry, wn.drink, wn.pond, wn.bald, wn.n88, wn.n1200, wn.n1800, wn.bought, wn.n1000, wn.n1200b, T0(SN.reveal) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.tide2, type: 'whoosh' }, { t: tMound + 0.5, type: 'thud' }, { t: wn.years, type: 'ding' }, { t: wn.n88, type: 'ding' }, { t: wn.n1200, type: 'ding' }, { t: wn.bald, type: 'ding' }, { t: wn.bought, type: 'ding' }, { t: wn.n1200b, type: 'ding' }, { t: T0(SN.reveal) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    const g = groundH(p.x, p.z, t);
    if (p.y < g + 0.35) return `ground(${g.toFixed(1)})`;
    if (flood.visible && p.y < wl + 0.3) return 'water';
    const hs = houses.filter(h => h.g.visible).map(h => h.g).concat(farm.visible ? [farm] : []).concat(farT.filter(o => o.g.visible).flatMap(o => o.g.children.filter(c => c.isGroup)));
    for (const g2 of hs) { const b = new THREE.Box3().setFromObject(g2).expandByScalar(0.4); if (b.containsPoint(p)) return 'house'; }
    if (gus.visible && p.distanceTo(gus.position) < 0.5) return 'gus';
    for (const c of carts) if (c.g.visible && p.distanceTo(c.g.position) < 3.5) return 'cart';
    return null;
  };
  let nBlk = 0; const blkR = [];
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (!blkR.length || t - blkR[blkR.length - 1].b > 0.11 || blkR[blkR.length - 1].why !== why) blkR.push({ a: t, b: t, why, p: camera.position.toArray().map(v => v.toFixed(1)).join(',') }); else blkR[blkR.length - 1].b = t; }
  }
  blkR.forEach(r => console.error(`frisian-terp: camera blocked (${r.why}) t=${r.a.toFixed(2)}-${r.b.toFixed(2)} at ${r.p}`));
  console.error(`frisian-terp: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`frisian-terp: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

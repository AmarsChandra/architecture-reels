// Very Large Array, Plains of San Agustin, New Mexico: a radio "dish" many kilometres wide.
// One impossible giant dish, a 100 m dish for scale, 27 medium dishes whose signals are combined, laid out in a Y,
// railway tracks + transporter, spread out vs huddle, four layouts, radio noise vs a ring of mountains,
// Gus whispers gossip and every dish swings round to listen, zoom lens / 36 km, 1980, golden-hour reveal.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod, desertTex, makeAntenna, antennaMats } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  camera.far = 16000; camera.updateProjectionMatrix();

  const SN = { hook: 0, giant: 1, small: 2, twist: 3, combine: 4, y: 5, rail: 6, spread: 7, layouts: 8, noise: 9, fix: 10, gag1: 11, gag2: 12, finale: 13, since: 14, reveal: 15, follow: 16 };

  // ---------------- layout ----------------
  const ARM = [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6].map(a => ({ x: Math.cos(a), z: Math.sin(a), a }));   // arm 0 runs -z ("north")
  const CFG = { D: 296, C: 650, B: 1200, A: 2200 };
  const station = (L, k) => 40 + 32 * k + Math.max(0, L - 296) * Math.pow(k / 8, 2);
  const ROADZ = 520;
  const PAD = 0.4;           // pad beam top: antenna base height
  const GAG = { arm: 1, k: 8 };
  const N1 = { x: -ARM[1].z, z: ARM[1].x };   // perpendicular to arm 1 (toward +z side)

  // ---------------- ground ----------------
  const dTex = desertTex(5); dTex.repeat.set(900, 900);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshStandardMaterial({ map: dTex, color: 0xf0e6d2, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // scrub: instanced low bushes (denser near the hook path and the array)
  const rS = rng(11), bushes = [];
  const GUSF = { x: 16, z: -100, top: 0.9 };    // final perch
  const nearArm = (x, z, m) => ARM.some(A => { const d = x * A.x + z * A.z; if (d < 20 || d > 2260) return false; return Math.abs(-x * A.z + z * A.x) < m; });
  const addBush = (x, z, s) => { if (nearArm(x, z, 9) || Math.hypot(x, z) < 30 || Math.abs(z - ROADZ) < 9 || Math.hypot(x - GUSF.x, z - GUSF.z) < 14 || Math.hypot(x - GUSF.x + 2, z - GUSF.z - 9) < 4) return; bushes.push({ x, z, s }); };
  for (let n = 0; n < 22000; n++) addBush(-45 + rS() * 90, 950 + rS() * 800, 0.45 + rS() * 0.8);
  for (let n = 0; n < 40000; n++) { const r = 30 + Math.pow(rS(), 0.8) * 2600, a = rS() * 6.283; addBush(Math.cos(a) * r, Math.sin(a) * r, 0.5 + rS() * 1.2); }
  for (let n = 0; n < 6000; n++) { const r = 2600 + rS() * 3000, a = rS() * 6.283; addBush(Math.cos(a) * r, Math.sin(a) * r, 1 + rS() * 2); }
  for (let n = 0; n < 500; n++) addBush(GUSF.x - 40 + rS() * 80, GUSF.z - 90 + rS() * 110, 0.5 + rS() * 0.9);
  // denser scrub where the camera flies low
  { const s9 = (() => { const d = 40 + 192 + (2200 - 296) * 0.5625; return [Math.cos(Math.PI * 5 / 6) * d + 160, Math.sin(Math.PI * 5 / 6) * d + 50]; })();
    for (const [cx, cz, R, N] of [[520, 1250, 300, 11000], [s9[0], s9[1], 260, 10000], [-260, 150, 420, 14000], [256, 148, 130, 5000], [0, -170, 230, 11000], [90, 260, 120, 3500]])
      for (let n = 0; n < N; n++) { const r = R * Math.sqrt(rS()), a = rS() * 6.283; addBush(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.4 + rS() * 0.9); } }
  {
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), bushes.length);
    const d = new THREE.Object3D(), c = new THREE.Color(), cols = [0x5f6b3a, 0x6b7444, 0x74703f, 0x58603a, 0x86804e];
    bushes.forEach((o, i) => { d.position.set(o.x, o.s * 0.3, o.z); d.rotation.set(0, i, 0); d.scale.set(o.s, o.s * 0.6, o.s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(cols[i % 5])); });
    im.instanceColor.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
  // ranch fence along the hook path
  const fenceX = -3.5;
  instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 1 }), Array.from({ length: 170 }, (_, i) => ({ p: [fenceX, 0.7, 900 + i * 5], s: [0.16, 1.4, 0.16] })));
  for (const y of [0.7, 1.15]) kit.box(scene, [0.04, 0.04, 850], 0x5c5a55, [fenceX, y, 900 + 425]);

  // highway with pickups crossing the plain
  kit.box(scene, [14000, 0.06, 11], 0x6d6c69, [0, 0, ROADZ]);
  for (let x = -7000; x < 7000; x += 12) kit.box(scene, [4, 0.08, 0.25], 0xeee8d6, [x, 0, ROADZ]);
  const cars = [];
  for (let n = 0; n < 16; n++) { const w = n % 2 === 0; const c = kit.car(scene, [0, 0.05, ROADZ + (w ? -2.7 : 2.7)], style.PALETTE.cars[n % 7], w ? 0 : Math.PI); cars.push({ c, w, x0: n * 230 + (n % 3) * 40, v: 26 + (n % 4) * 3 }); }
  const carX = (o, t) => -1800 + ((((o.x0 + (o.w ? 1 : -1) * o.v * t) % 3600) + 3600) % 3600);

  // cattle grazing between the arms
  const cows = [], rC = rng(29);
  while (cows.length < 34) {
    const r = 120 + rC() * 900, a = rC() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (nearArm(x, z, 40) || Math.abs(z - ROADZ) < 25) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rC() * 6.28; scene.add(g);
    const col = [0x4a3426, 0x6b4a32, 0x2f2a27, 0x8a6a4e][cows.length % 4];
    kit.box(g, [2.2, 1.0, 0.95], col, [0, 0.85, 0]); const hd = new THREE.Group(); hd.position.set(1.2, 1.2, 0); g.add(hd); kit.box(hd, [0.7, 0.5, 0.5], col, [0.25, -0.2, 0]);
    for (const lx of [-0.8, 0.8]) for (const lz of [-0.3, 0.3]) kit.box(g, [0.2, 0.85, 0.2], col, [lx, 0, lz]);
    cows.push({ g, hd, ph: rC() * 6 });
  }

  // control building + visitors at the centre of the Y
  const hub = new THREE.Group(); scene.add(hub);
  meshBox(hub, uvBox(24, 7, 14), new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.9 }), [0, 3.5, 0]);
  for (let x = -10; x <= 10; x += 2.5) kit.box(hub, [1.4, 1.2, 0.1], 0x2e3a44, [x, 4.2, 7.02]);
  kit.box(hub, [26, 0.5, 16], 0xb9b2a6, [0, 7, 0]);
  const visitors = [];
  for (let n = 0; n < 10; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a][n % 5]); visitors.push({ p, ph: n * 0.7, r: 12 + (n % 4) * 2 }); }

  // ---------------- tracks (three arms, double track) + station pads ----------------
  const trackGrp = new THREE.Group(); scene.add(trackGrp);
  const armGrp = ARM.map(A => { const g = new THREE.Group(); g.rotation.y = -A.a; trackGrp.add(g); return g; });   // local +x along the arm
  const railMat = kit.mat(0x6a6058), tieMat = new THREE.MeshStandardMaterial({ color: 0x6e5a46, roughness: 1 }), padMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.95 });
  const TL0 = 30, TL1 = 2260;
  armGrp.forEach(g => {
    meshBox(g, new THREE.BoxGeometry(TL1 - TL0, 0.06, 40), new THREE.MeshStandardMaterial({ color: 0xb8a88c, roughness: 1 }), [(TL0 + TL1) / 2, 0.03, 0], false);
    meshBox(g, new THREE.BoxGeometry(TL1 - TL0, 0.08, 13), new THREE.MeshStandardMaterial({ color: 0x9a907f, roughness: 1 }), [(TL0 + TL1) / 2, 0.05, 0], false);
    for (const zr of [-3.22, -1.78, 1.78, 3.22]) meshBox(g, new THREE.BoxGeometry(TL1 - TL0, 0.18, 0.16), railMat, [(TL0 + TL1) / 2, 0.27, zr], false);
    const ties = []; for (let x = TL0; x < TL1; x += 2.2) for (const zc of [-2.5, 2.5]) ties.push({ p: [x, 0.12, zc], s: [0.35, 0.16, 2.7] });
    instBoxes(g, tieMat, ties, false);
    const pads = []; for (const L of [CFG.D, CFG.C, CFG.B, CFG.A]) for (let k = 0; k < 9; k++) for (const zs of [-4.2, 4.2]) pads.push({ p: [station(L, k), PAD / 2, zs], s: [10, PAD, 1.8] });
    instBoxes(g, padMat, pads, false);
  });

  // ---------------- antennas ----------------
  const M = antennaMats(THREE);
  const panelTex = (rep, base = '#f4f2ec') => { const tx = canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(110,112,118,0.55)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 5, h); for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 5); const r = rnd(7); for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '150,150,150'},0.18)`; g.fillRect(Math.floor(r() * 4) * 64 + 5, Math.floor(r() * 4) * 64 + 5, 59, 59); } }); tx.repeat.set(...rep); return tx; };
  M.dish.map = panelTex([6, 1]); M.dish.needsUpdate = true;
  const ants = [];
  const rP = rng(5), scatter = [[90, 260]];
  while (scatter.length < 27) { const r = 60 + rP() * 400, a = rP() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - ROADZ) < 40) continue; if (scatter.every(p => Math.hypot(p[0] - x, p[1] - z) > 48)) scatter.push([x, z]); }
  for (let i = 0; i < 27; i++) { const a = makeAntenna(THREE, M); scene.add(a); ants.push({ g: a, U: a.userData, arm: Math.floor(i / 9), k: i % 9, sc: scatter[i], pop: 0 }); }
  const popOrder = ants.map((o, i) => i).sort((a, b) => Math.hypot(scatter[a][0] - 90, scatter[a][1] - 260) - Math.hypot(scatter[b][0] - 90, scatter[b][1] - 260));
  popOrder.forEach((i, n) => { ants[i].pop = n; });
  const big = makeAntenna(THREE, M, 4); big.position.set(380, 0, 1100); scene.add(big); big.visible = false;
  big.userData.point(0.3, 0.8, 0.5);
  // transporter
  const tr = new THREE.Group(); scene.add(tr); tr.visible = false;
  {
    const yel = kit.mat(0xd9a93a), dk = kit.mat(0x3c3f44);
    meshBox(tr, uvBox(12, 1.6, 6.2), yel, [0, 1.7, 0]);
    meshBox(tr, uvBox(2.6, 2.2, 6.2), yel, [-7.2, 1.9, 0]);
    kit.box(tr, [0.1, 0.9, 5.4], 0x2d3a46, [-8.52, 2.6, 0]);
    for (const x of [-4.5, 4.5]) for (const z of [-2.5, 2.5]) meshBox(tr, new THREE.BoxGeometry(2.4, 0.9, 1.8), dk, [x, 0.75, z]);
    for (const x of [-5.2, -3.8, 3.8, 5.2]) for (const z of [-3.22, -1.78, 1.78, 3.22]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 10), dk); w.rotation.x = Math.PI / 2; w.position.set(x, 0.62, z); tr.add(w); }
    for (const x of [-3, 3]) kit.box(tr, [0.6, 0.6, 5.6], 0x8a8f96, [x, 2.5, 0]);
  }
  const TRK = { arm: 1, k: 8 };

  // ---------------- giant impossible dish (6 wedges) ----------------
  const giant = new THREE.Group(); scene.add(giant); giant.visible = false;
  const GR = 900, GF = 720, GV = 30;
  const wedges = [];
  const giantTex = panelTex([4, 4]);
  {
    const pts = []; for (let i = 0; i <= 16; i++) { const r = GR * i / 16; pts.push(new THREE.Vector2(r, GV + r * r / (4 * GF))); }
    for (let k = 0; k < 6; k++) {
      const piv = new THREE.Group(); piv.rotation.y = k * Math.PI / 3; giant.add(piv);
      const tilt = new THREE.Group(); piv.add(tilt);
      const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 10, -Math.PI / 6, Math.PI / 3), new THREE.MeshStandardMaterial({ map: giantTex, color: 0xf3f1eb, roughness: 0.55, side: THREE.DoubleSide, flatShading: true }));
      m.castShadow = true; m.receiveShadow = true; tilt.add(m);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(GR, 5, 5, 12, Math.PI / 3), kit.mat(0xd8d4cc)); rim.rotation.x = -Math.PI / 2; rim.rotation.z = -2 * Math.PI / 3; rim.position.y = GV + GR * GR / (4 * GF); tilt.add(rim);
      wedges.push({ piv, tilt });
    }
    const legM = kit.mat(0xb9b4aa);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, r = 450, h = GV + r * r / (4 * GF); const l = new THREE.Mesh(new THREE.CylinderGeometry(7, 10, h, 8).translate(0, h / 2, 0), legM); l.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); l.castShadow = true; giant.add(l); }
    const c = new THREE.Mesh(new THREE.CylinderGeometry(40, 55, GV, 12).translate(0, GV / 2, 0), legM); giant.add(c);
  }

  // ---------------- signal lines + ghost dish ----------------
  const sigMat = new THREE.MeshBasicMaterial({ color: 0x7fe7ff, transparent: true, opacity: 0.85, depthWrite: false });
  const sig = ants.map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0), sigMat); m.userData.r = 0.9; m.visible = false; scene.add(m); return m; });
  const pulseIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 81); pulseIM.frustumCulled = false; scene.add(pulseIM);
  const ghost = new THREE.Mesh((() => { const p = []; for (let i = 0; i <= 10; i++) { const r = 520 * i / 10; p.push(new THREE.Vector2(r, 60 + r * r / 1664)); } return new THREE.LatheGeometry(p, 36); })(), new THREE.MeshBasicMaterial({ color: 0xbff4ff, wireframe: true, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(ghost); ghost.visible = false;

  // hook ring and the 36 km ring (flat bands on the ground)
  const mkRing = (r, w, segs, color) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - w / 2, r + w / 2, segs, 1, -Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.4; m.renderOrder = 2; m.userData.segs = segs; scene.add(m); m.visible = false; return m; };
  const ringHook = mkRing(GR, 22, 256, 0xffd34a), ring36 = mkRing(2250, 60, 256, 0xffd34a);
  const drawRing = (m, k) => { m.visible = k > 0.002; m.geometry.setDrawRange(0, Math.floor(m.userData.segs * clamp(k)) * 6); };

  // ---------------- mountains + town + radio noise ----------------
  const mts = [], rM = rng(91);
  {
    const geo = new THREE.ConeGeometry(1, 1, 7, 1).translate(0, 0.5, 0);
    for (let n = 0; n < 90; n++) {
      const a = n / 90 * 6.283 + rM() * 0.05, r = 3900 + rM() * 1300, h = 260 + rM() * 520, w = 600 + rM() * 700;
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: [0x9c7f68, 0x8f7a6a, 0xa48a70, 0x8a7766][n % 4], roughness: 1, flatShading: true }));
      m.position.set(Math.cos(a) * r, -2, Math.sin(a) * r); m.rotation.y = rM() * 6; m.visible = false; scene.add(m);
      mts.push({ m, h, w, d: (n * 7) % 13 * 0.12, a, r });
    }
  }
  const TOWN = V3(-5800, 0, 300);
  {
    const list = [], rT = rng(13);
    for (let n = 0; n < 110; n++) { const x = TOWN.x + (rT() - 0.5) * 700, z = TOWN.z + (rT() - 0.5) * 500, h = 6 + rT() * 22; list.push({ p: [x, h / 2, z], s: [14 + rT() * 16, h, 12 + rT() * 14], c: [0xe6dccb, 0xd9cdb8, 0xf0ebe0, 0xc9b9a0][n % 4] }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), list);
    kit.box(scene, [6, 120, 6], 0xc0533f, [TOWN.x + 80, 0, TOWN.z - 40]);
    kit.box(scene, [4, 90, 4], 0xc0533f, [TOWN.x - 160, 0, TOWN.z + 90]);
  }
  const waveMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const noiseW = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 160, 1, true).translate(0, 0.5, 0), waveMat.clone()); m.position.copy(TOWN); m.visible = false; scene.add(m); return m; });

  // ---------------- Gus + friend ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const pal = kit.pigeon(scene, 0.95); pal.visible = false;
  pal.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHex() === 0x8d95a3) { o.material = o.material.clone(); o.material.color.set(0xc2a48a); } });
  const palHead = headPivot(pal);
  pal.children.filter(c => c.userData.side).forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const perch = meshBox(scene, uvBox(1.7, GUSF.top, 1.7, 1, 1), padMat, [GUSF.x, GUSF.top / 2, GUSF.z]);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    km: wAt(/^kilomet/i, 0, 2.6), space0: wAt(/^space/i, 0, 5.7),
    giant1: wAt(/^giant/i, 1, T0(1) + 1.4),
    n100: wAt(/^100|^hundred/i, 2, T0(2) + 3.4), giant2: wAt(/^giant/i, 2, T1(2) - 1.2),
    medium: wAt(/^medium/i, 3, T0(3) + 1.8), n27: wAt(/^27|^twenty/i, 3, T0(3) + 3.4), n25: wAt(/^25/i, 3, T0(3) + 4.6),
    combine: wAt(/^combine/i, 4, T0(4) + 0.2), enormous: wAt(/^enormous/i, 4, T1(4) - 1.0),
    y: wAt(/^y$/i, 5, T0(5) + 1.7), arms: wAt(/^arms/i, 5, T1(5) - 0.7),
    railway: wAt(/^railway/i, 6, T0(6) + 2.0), transporter: wAt(/^transporter/i, 6, T0(6) + 3.4), lift: wAt(/^lift/i, 6, T0(6) + 4.2), n230: wAt(/^230/i, 6, T0(6) + 4.5), move: wAt(/^move/i, 6, T1(6) - 0.6),
    spread: wAt(/^spread/i, 7, T0(7) + 0.2), sharp: wAt(/^sharp/i, 7, T0(7) + 1.1), huddle: wAt(/^huddle/i, 7, T0(7) + 2.3), broad: wAt(/^broad/i, 7, T1(7) - 0.6),
    four: wAt(/^four/i, 8, T0(8) + 0.6), every: wAt(/^every/i, 8, T1(8) - 1.0),
    noise9: wAt(/^noise/i, 9, T0(9) + 1.2), faint: wAt(/^faint/i, 9, T1(9) - 1.3),
    high: wAt(/^high/i, 10, T0(10) + 1.0), n2000: wAt(/^2|^two/i, 10, T0(10) + 2.8), mountains: wAt(/^mountain/i, 10, T1(10) - 1.6), block: wAt(/^block/i, 10, T1(10) - 0.9),
    lands: wAt(/^lands/i, 11, T0(11) + 0.8), whisper: wAt(/^whisper/i, 11, T0(11) + 1.8),
    swings: wAt(/^swings/i, 12, T0(12) + 1.4), listen: wAt(/^listen/i, 12, T0(12) + 2.3),
    zooms: wAt(/^zoom/i, 13, T0(13) + 1.4), widest: wAt(/^widest/i, 13, T0(13) + 3.6), n36: wAt(/^36/i, 13, T1(13) - 1.6),
    n1980: wAt(/^1980|^nineteen/i, 14, T0(14) + 0.7), listening: wAt(/^listening/i, 14, T1(14) - 0.8),
  };
  Hh(lbl('KILOMETRES WIDE?', YEL), wn.km - 0.1, T0(1), 0, YA, 0.1);
  Hh(lbl('ONE GIANT DISH?', WRM), wn.giant1 - 0.2, T0(2), 0, YA, 0.11);
  Hh(lbl('MAX ≈ 100 M', BLU), wn.n100 - 0.1, T0(3), 0, YA, 0.12);
  Hh(lbl('IMPOSSIBLE', ORG), wn.giant2 - 0.1, T0(3), 0, YB, 0.12);
  Hh(lbl('27 DISHES', YEL), wn.n27 - 0.1, T0(4), 0, YA, 0.12);
  Hh(lbl('25 M EACH', WRM), wn.n25 - 0.1, T0(4), 0, YB, 0.11);
  Hh(lbl('SIGNALS COMBINED', BLU), wn.combine, T0(5), 0, YA, 0.09);
  Hh(lbl('= ONE HUGE DISH', YEL), wn.enormous - 0.1, T0(5), 0, YB, 0.1);
  Hh(lbl('Y SHAPE', YEL), wn.y - 0.1, T0(6), 0, YA, 0.13);
  Hh(lbl('3 ARMS', WRM), wn.arms - 0.2, T0(6), 0, YB, 0.12);
  Hh(lbl('RAILWAY TRACKS', WRM), wn.railway - 0.1, T0(7), 0, YA, 0.1);
  Hh(lbl('230 TONS', YEL), wn.n230 - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('SPREAD = SHARP', GRN), wn.spread, T0(8), 0, YA, 0.1);
  Hh(lbl('HUDDLE = WIDE VIEW', BLU), wn.huddle - 0.1, T0(8), 0, YB, 0.09);
  Hh(lbl('4 LAYOUTS', YEL), wn.four - 0.1, T0(9), 0, YA, 0.12);
  Hh(lbl('MOVE ≈ EVERY 4 MONTHS', WRM), wn.every - 0.2, T0(9), 0, YB, 0.08);
  Hh(lbl('RADIO NOISE', ORG), wn.noise9 - 0.2, T0(10), 0, YA, 0.12);
  Hh(lbl('OVER 2,000 M UP', YEL), wn.n2000 - 0.2, T0(11), 0, YA, 0.1);
  Hh(lbl('MOUNTAIN SHIELD', GRN), wn.mountains - 0.1, T0(11), 0, YB, 0.1);
  Hh(lbl('PSST...', WRM), wn.whisper - 0.1, T0(12), 0, YA, 0.12);
  Hh(kit.bubble(scene, 'Do you mind?!', [0, 0, 0], 1), wn.listen - 0.1, T0(13), -0.15, 0.55, 0.15);
  Hh(lbl('LIKE A ZOOM LENS', WRM), wn.zooms - 0.1, T0(14), 0, YA, 0.09);
  Hh(lbl('≈ 36 KM WIDE', YEL), wn.n36 - 0.2, T0(14), 0, YB, 0.11);
  Hh(lbl('SINCE 1980', YEL), wn.n1980 - 0.1, T0(15), 0, YA, 0.12);
  Hh(lbl('VERY LARGE ARRAY'), T0(15) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Plains of San Agustin, New Mexico', WRM), T0(15) + 0.8, T0(16), 0, 0.84, 0.065);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(16) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  // arm length (config) over time
  const Lof = t => {
    if (t < T0(SN.spread)) return CFG.D;
    if (t < T0(SN.layouts)) return lerp(lerp(CFG.D, CFG.A, prog(t, wn.spread - 0.1, 1.5)), CFG.D, prog(t, wn.huddle - 0.1, 1.4));
    if (t < T0(SN.gag1)) { const s0 = T0(SN.layouts) + 0.25; let L = CFG.D; [CFG.C, CFG.B, CFG.A].forEach((c, i) => { L = lerp(L, c, prog(t, s0 + i * 0.95, 0.7)); }); return L; }
    if (t < T0(SN.finale)) return CFG.D;
    if (t < T0(SN.since)) return lerp(CFG.D, CFG.A, prog(t, wn.zooms - 0.2, 2.9));
    return CFG.C;
  };
  const mixY = t => t < T0(SN.y) ? 0 : prog(t, T0(SN.y) + 0.3, 1.7);
  const trackK = t => t < T0(SN.y) ? 0 : prog(t, wn.y - 0.4, 1.0);
  const popK = (o, t) => t < T0(SN.twist) ? 0 : prog(t, T0(SN.twist) + 0.2 + o.pop * 0.08, 0.45, ease.back);
  const trS = t => t < wn.lift ? lerp(CFG.D + 40, CFG.D, prog(t, T0(SN.rail) + 0.2, wn.lift - T0(SN.rail) - 0.3, ease.out)) : lerp(CFG.D, CFG.D + 60, prog(t, wn.lift + 0.7, T1(SN.rail) - wn.lift - 0.5, ease.inOut));
  const trLift = t => prog(t, wn.lift, 0.5) * 1.2;
  const armPos = (arm, d) => V3(ARM[arm].x * d, 0, ARM[arm].z * d);
  const antPos = (o, t) => {
    const L = Lof(t), A = ARM[o.arm];
    let d = station(L, o.k);
    if (t >= T0(SN.rail) && t < T0(SN.spread) && o.arm === TRK.arm && o.k === TRK.k) d = Math.max(d, trS(t));
    const y = V3(A.x * d, 0, A.z * d), m = mixY(t);
    return m >= 1 ? y : V3(lerp(o.sc[0], y.x, m), 0, lerp(o.sc[1], y.z, m));
  };
  const skyDir = (t, i) => { const e = (t >= T0(SN.since) ? lerp(38, 72, prog(t, T0(SN.since), 3.2)) : 56 + 5 * Math.sin(t * 0.35)) * Math.PI / 180, a = 0.7 + 0.04 * Math.sin(t * 0.2) + (t >= T0(SN.reveal) ? 0.4 : 0); return V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
  const gagDish = ants[GAG.arm * 9 + GAG.k];
  const gagDir = (() => { const e = 12 * Math.PI / 180; return V3(N1.x * Math.cos(e), Math.sin(e), N1.z * Math.cos(e)); })();
  const pigeonSpot = V3();   // filled each frame during the gag
  const GG = T0(SN.gag1);
  const listenK = t => t < T0(SN.gag2) ? 0 : prog(t, wn.swings - 0.15, 1.0, ease.inOut);
  const _v = V3(), _w = V3();
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    const far = t >= T0(SN.finale) && t < T0(SN.since) ? 24000 : t >= T0(SN.spread) && t < T0(SN.layouts) ? 16000 : 9500;
    scene.fog.near = 1500; scene.fog.far = far;
    if (t >= T0(SN.follow)) focusSun(GUSF.x, 2, GUSF.z - 60);
    else if (t >= T0(SN.gag1) && t < T0(SN.finale)) focusSun(gagDish.g.position.x - 60, 5, gagDish.g.position.z);
    else if (t >= T0(SN.rail) && t < T0(SN.spread)) { const p = armPos(TRK.arm, CFG.D); focusSun(p.x - 40, 0, p.z - 20); }
    else if (t < T0(SN.twist)) focusSun(0, 0, 1150);
    else focusSun(60, 0, 120);

    cars.forEach(o => { o.c.position.x = carX(o, t); });
    cows.forEach(o => { o.hd.rotation.z = -0.5 + 0.25 * Math.sin(t * 1.3 + o.ph); });
    visitors.forEach((o, i) => { const a = o.ph + t * 0.12 * (i % 2 ? 1 : -1); o.p.position.set(Math.cos(a) * o.r, 0, 10 + Math.sin(a) * 4); o.p.rotation.y = -a; });

    // hook ring
    drawRing(ringHook, t < T0(SN.giant) ? prog(t, 0.25, 4.2, ease.inOut) : 0);
    // giant dish: rises, then cracks and sinks
    giant.visible = t >= T0(SN.giant) && t < T0(SN.twist);
    if (giant.visible) {
      giant.position.y = lerp(-340, 0, prog(t, T0(SN.giant) + 0.1, 1.6, ease.out));
      const c = prog(t, wn.giant2 - 0.5, 1.6, ease.in);
      wedges.forEach((w, k) => { w.tilt.rotation.x = c * (0.35 + 0.06 * k); w.tilt.position.y = -c * (180 + k * 25); w.piv.rotation.z = 0; w.tilt.position.z = c * 60; });
    }
    big.visible = t >= T0(SN.small) && t < T0(SN.twist);
    if (big.visible) { const k = prog(t, wn.n100 - 0.4, 0.5, ease.back); big.scale.setScalar(4 * Math.max(0.01, k)); big.userData.point(0.3 + 0.1 * Math.sin(t), 0.8, 0.5); }

    // antennas
    const tk = trackK(t);
    trackGrp.visible = tk > 0.01; armGrp.forEach(g => g.scale.set(Math.max(0.01, tk), 1, 1));
    const lk = listenK(t);
    if (t >= T0(SN.gag1) && t < T0(SN.finale)) {
      gagDish.g.position.copy(antPos(gagDish, t)); gagDish.g.position.y = PAD; gagDish.g.rotation.y = -ARM[gagDish.arm].a; gagDish.U.point(gagDir.x, gagDir.y, gagDir.z);
      gagDish.g.updateMatrixWorld(true);
      // lowest rim point
      const el = gagDish.U.el, a1 = el.localToWorld(V3(0, 5.9, 12.72)), a2 = el.localToWorld(V3(0, 5.9, -12.72)), b1 = el.localToWorld(V3(12.72, 5.9, 0)), b2 = el.localToWorld(V3(-12.72, 5.9, 0));
      pigeonSpot.copy([a1, a2, b1, b2].sort((p, q) => p.y - q.y)[0]);
    }
    ants.forEach((o, i) => {
      const k = popK(o, t);
      o.g.visible = k > 0.01;
      if (!o.g.visible) return;
      if (o === gagDish && t >= T0(SN.gag1) && t < T0(SN.finale)) return;
      const p = antPos(o, t); o.g.position.set(p.x, PAD, p.z); o.g.scale.setScalar(Math.max(0.01, k));
      if (o.arm === TRK.arm && o.k === TRK.k && t >= T0(SN.rail) && t < T0(SN.spread)) o.g.position.y = PAD + trLift(t);
      o.g.rotation.y = mixY(t) > 0.5 ? -ARM[o.arm].a : o.arm * 0.7 + o.k * 0.4;
      const d = skyDir(t, i);
      if (lk > 0) { _w.copy(pigeonSpot).sub(o.g.position).setY(pigeonSpot.y - (PAD + 16)).normalize(); _w.y = Math.max(-0.12, _w.y); _w.normalize(); d.lerp(_w, lk).normalize(); }
      o.U.point(d.x, d.y, d.z);
    });
    // transporter
    tr.visible = t >= T0(SN.rail) && t < T0(SN.spread);
    if (tr.visible) { const p = armPos(TRK.arm, trS(t)); tr.position.set(p.x, 0, p.z); tr.rotation.y = -ARM[TRK.arm].a; }
    // signal lines
    const sk = t >= T0(SN.combine) && t < T0(SN.y) ? prog(t, wn.combine - 0.1, 1.0) : 0;
    sig.forEach((m, i) => { if (sk <= 0) { m.visible = false; return; } const o = ants[i]; setRod(m, V3(o.g.position.x, 2.5, o.g.position.z), V3(0, 3, 0), clamp(sk * 1.4 - (o.pop % 9) * 0.04)); });
    for (let j = 0; j < 81; j++) {
      const i = j % 27, o = ants[i], ph = ((t * 0.9 + Math.floor(j / 27) / 3 + i * 0.13) % 1);
      if (sk < 0.6) { pulseIM.setMatrixAt(j, new THREE.Matrix4().makeScale(0, 0, 0)); continue; }
      _v.set(lerp(o.g.position.x, 0, ph), lerp(2.6, 3, ph), lerp(o.g.position.z, 0, ph));
      pulseIM.setMatrixAt(j, new THREE.Matrix4().compose(_v, new THREE.Quaternion(), V3(2.4, 2.4, 2.4)));
    }
    pulseIM.instanceMatrix.needsUpdate = true;
    ghost.visible = t >= T0(SN.combine) && t < T0(SN.y);
    if (ghost.visible) { ghost.material.opacity = 0.55 * prog(t, wn.enormous - 0.6, 0.8); ghost.rotation.y = t * 0.15; ghost.visible = ghost.material.opacity > 0.01; }

    // mountains rise in S10 and stay
    const mk0 = t < T0(SN.fix) ? 0 : 1;
    mts.forEach(o => { const k = mk0 ? (t < T1(SN.fix) ? prog(t, wn.high - 0.4 + o.d, 1.4, ease.out) : 1) : 0; o.m.visible = k > 0.01; o.m.scale.set(o.w, o.h * Math.max(0.01, k), o.w); });
    // radio-noise walls from the town
    noiseW.forEach((m, i) => {
      let r = -1, op = 0.35;
      if (t >= T0(SN.noise) && t < T0(SN.fix)) { const age = t - T0(SN.noise) - i * 0.55; r = age * 1700; op = 0.38; }
      else if (t >= T0(SN.fix) && t < T0(SN.gag1)) { const age = ((t - T0(SN.fix)) + i * 0.6) % 4.2; r = Math.min(age * 1500, 1300); op = 0.38 * (age * 1500 > 1300 ? Math.max(0, 1 - (age - 1300 / 1500) * 1.4) : 1) * (t > wn.mountains - 0.6 ? 1 : 0.8); }
      m.visible = r > 5 && op > 0.01; if (!m.visible) return;
      m.scale.set(r, 70, r); m.material.opacity = op;
    });
    drawRing(ring36, t >= T0(SN.finale) && t < T0(SN.since) ? prog(t, wn.widest - 0.2, 1.8, ease.inOut) : 0);

    // ---- Gus ----
    gus.visible = false; pal.visible = false;
    if (t >= GG && t < T0(SN.finale)) {
      const A1 = V3(ARM[GAG.arm].x, 0, ARM[GAG.arm].z);
      const gS = pigeonSpot.clone().addScaledVector(A1, 0.9); gS.y += 0.2;
      const pS = pigeonSpot.clone().addScaledVector(A1, -0.9); pS.y += 0.2;
      pal.visible = true; pal.position.copy(pS); pal.rotation.set(0, Math.atan2(-A1.z, A1.x), 0);
      gus.visible = true;
      const landK = prog(t, GG + 0.1, Math.max(0.6, wn.lands + 0.3 - GG), ease.out);
      gus.position.copy(gS).add(V3(A1.x * 7 + N1.x * 5, 6, A1.z * 7 + N1.z * 5).multiplyScalar(1 - landK)); gus.position.y += Math.sin(landK * Math.PI) * 1.2;
      gus.rotation.set(0, Math.atan2(A1.z, -A1.x), 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      const lean = prog(t, wn.whisper - 0.2, 0.4) * (1 - lk);
      gus.rotation.z = -0.22 * lean;
      const look = lk;   // both turn to the dishes
      head.rotation.set(0.15 * lean * Math.sin(t * 9), look * -0.9 + 0.08 * Math.sin(t * 2.4), -0.25 * lean);
      palHead.rotation.set(0, look * 0.9 + 0.1 * Math.sin(t * 1.7), 0.2 * lean);
      if (lk > 0.5) { gus.position.y += Math.abs(Math.sin(t * 9)) * 0.08; }
    } else if (t >= T0(SN.follow) - 0.01) {
      gus.visible = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.set(GUSF.x - 2.0 * (1 - landK), GUSF.top + 0.5 * Math.sin(landK * Math.PI), GUSF.z + 0.3 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
  });

  // ---------------- camera ----------------
  const fA = t => lerp(1.86, 1.46, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const A1 = ARM[1], gB = () => gagDish.g.position;          // gag dish base
  const gU = (u, v, y) => { const b = armPos(GAG.arm, CFG.D); return [b.x + A1.x * u + N1.x * v, y, b.z + A1.z * u + N1.z * v]; };
  const trU = (u, v, y) => { const b = armPos(TRK.arm, CFG.D); return [b.x + A1.x * u + N1.x * v, y, b.z + A1.z * u + N1.z * v]; };
  const a0 = (d, v, y) => [v, y, -d];   // arm 0 frame: d along the arm (-z), v sideways (+x)

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.8 : 1, hk = t < T0(1) ? 2.6 : 1; cam.rotateY(end * hk * (0.02 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.016 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.22 * Math.sin(t * 4.2)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPosUnused = cat([[6, 3.6, 1700], [3, 3.8, 1480], [1, 4.4, 1280], [0, 34, 1120], [0, 230, 1190]]);
  const hookLookUnused = cat([[0, 1, 1500], [-6, 1, 1250], [0, 0, 1000], [0, 0, 700], [0, 0, 300]]);
  dir
    // S0 hook: skim low over the scrub along a ranch fence, then rise to see the ring on the ground
    .follow(T0(0), (t, u) => { const r = prog(u, 0.55, 0.45, ease.inOut), z = lerp(1700, 1180, Math.min(u, 0.64) / 0.64) - r * 40, y = 2.8 + 0.35 * Math.sin(t * 3) + r * 240, w = Math.sin(t * 2.3) * 1.6 * (1 - r); return { pos: [1 + w, y, z], look: [-w * 2, lerp(0.8, 0, r), lerp(z - 150, 300, r)] }; }, { fov: 60 })
    // S1 giant dish rises out of the plain
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, -0.45, k), R = lerp(1300, 760, k); return { pos: [Math.sin(a) * R, lerp(400, 560, k), Math.cos(a) * R], look: [0, lerp(80, 30, k), lerp(0, -200, k)] }; }, { fov: 66 })
    // S2 a 100 m dish beside it; the giant cracks and sinks
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(720, 380, k), lerp(8, 90, k), lerp(1200, 1360, k)], look: [lerp(380, 160, k), lerp(60, 100, k), lerp(1100, 680, k)] }; }, { fov: 66 })
    // S3 medium dishes pop up; orbit the first one
    .follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(-0.7, 3.3, k), R = lerp(30, 46, k); return { pos: [90 + Math.sin(a) * R, lerp(7, 22, k), 260 + Math.cos(a) * R], look: [90, lerp(14, 11, k), 260] }; }, { fov: 66 })
    // S4 signal lines to the centre + ghost dish
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(1.35, 0.2, k); return { pos: [Math.sin(a) * lerp(240, 330, k), lerp(25, 150, k), Math.cos(a) * lerp(250, 330, k)], look: [0, lerp(10, 60, k), 0] }; }, { fov: 66 })
    // S5 dishes slide into a Y; tracks shoot out
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(0.95, -0.6, k); return { pos: [Math.sin(a) * lerp(220, 300, k), lerp(200, 330, k), Math.cos(a) * lerp(220, 300, k)], look: [0, 0, -40] }; }, { fov: 64 })
    // S6 skim along the tracks to the transporter
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: trU(lerp(-240, 22, k), lerp(-20, -30, k), lerp(3.5, 9, k)), look: trU(lerp(-40, 40, k), 0, lerp(7, 12, k)) }; }, { fov: 66 })
    // S7 spread out / huddle close, seen from high up
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(-0.8, 1.5, k); return { pos: [Math.sin(a) * 460, lerp(320, 540, k), Math.cos(a) * 460], look: [0, 0, -60] }; }, { fov: 70 })
    // S8 along arm 0 as the dishes step out through four layouts
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: a0(lerp(-40, 60, k), lerp(36, 20, k), lerp(34, 22, k)), look: a0(lerp(300, 1100, k), 0, 0) }; }, { fov: 62 })
    // S9 radio noise rolling in from a town
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), b = armPos(2, station(CFG.A, 6)); return { pos: [b.x + lerp(300, 35, k), lerp(5, 26, k), b.z + lerp(120, 4, k)], look: [b.x - 600, lerp(4, 28, k), b.z - 120] }; }, { fov: 64 })
    // S10 mountains rise around the plain
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), A = ARM[2], d = lerp(40, 760, k), v = lerp(34, 30, k); return { pos: [A.x * d - A.z * v, lerp(6, 34, k), A.z * d + A.x * v], look: [A.x * 4200, lerp(60, 150, k), A.z * 4200 - 300] }; }, { fov: 66 })
    // S11 Gus lands on a dish rim beside his friend
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: gU(lerp(16, -1.5, k), lerp(17.5, 14.4, k), lerp(10, 6.6, k)), look: [pigeonSpot.x, pigeonSpot.y + 1.0, pigeonSpot.z] }; }, { fov: 48, push: 0, drift: 0 })
    // S12 every dish nearby swings round to listen
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: gU(lerp(2.5, 17, k), lerp(9.8, 21, k), lerp(6.4, 12, k)), look: gU(-60, lerp(3, 1, k), lerp(9, 12, k)) }; }, { fov: 66, push: 0, drift: 0 })
    // S13 zoom out: the Y stretches to its widest, 36 km ring
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), e = prog(u, 0.05, 0.75, ease.inOut), a = lerp(0.1, 3.4, k), R = lerp(380, 1600, e); return { pos: [Math.sin(a) * R, lerp(150, 5200, e), Math.cos(a) * R], look: [0, 0, 0] }; }, { fov: 64 })
    // S14 low glide along a line of dishes tilting together
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: a0(lerp(50, 230, k), 28, lerp(5, 8, k)), look: a0(lerp(240, 400, k), 0, 22) }; }, { fov: 64 })
    // S15 golden hour sweep along the arm toward the mountains
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: a0(lerp(70, 340, k), lerp(42, 24, k), lerp(50, 26, k)), look: a0(lerp(500, 800, k), 0, 30) }; }, { fov: 62 })
    // S16 Gus on his perch, camera gliding toward him
    .follow(T0(16), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(16)) / (END - T0(16)))), cy = GUSF.top + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy, GUSF.z + dz * d], look: [GUSF.x, cy, GUSF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.km, wn.n100, wn.giant2, wn.n27, wn.n25, wn.enormous, wn.y, wn.n230, wn.spread, wn.four, wn.noise9, wn.n2000, wn.swings, wn.n36, wn.n1980, T0(15) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.giant1 + 0.3, type: 'thud' }, { t: wn.giant2, type: 'thud' }, { t: wn.lift + 0.3, type: 'thud' }, { t: wn.swings, type: 'ding' }, { t: wn.n36, type: 'ding' }, { t: wn.n1980, type: 'ding' }, { t: T0(15) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const _q = V3();
  const antBlocked = (g, p) => {
    if (!g.visible) return false;
    const U = g.userData;
    _q.copy(p); g.worldToLocal(_q); if (Math.abs(_q.x) < 6.5 && Math.abs(_q.z) < 6.5 && _q.y < 17.5) return true;
    _q.copy(p); U.el.worldToLocal(_q); const r = Math.hypot(_q.x, _q.z), sy = 2 + r * r / 40;
    if (r < 13.6 && _q.y > sy - 2.5 && _q.y < sy + 1.2) return true;
    if (r < 2.6 && _q.y > -1 && _q.y < 13) return true;
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, A = V3(Math.cos(a) * 11, 5.4, Math.sin(a) * 11), B = V3(0, 11.6, 0), AB = B.clone().sub(A), f = clamp(_q.clone().sub(A).dot(AB) / AB.lengthSq()); if (A.clone().addScaledVector(AB, f).distanceTo(_q) < 1.2) return true; }
    return false;
  };
  const blocked = (p, t) => {
    if (p.y < (t < T0(1) ? 2.2 : 3)) return 'ground';
    for (const o of ants) if (antBlocked(o.g, p)) return 'antenna' + o.arm + '/' + o.k;
    if (big.visible && antBlocked(big, p)) return 'bigdish';
    if (giant.visible && Math.hypot(p.x, p.z) < GR + 60 && p.y < giant.position.y + 330) return 'giant';
    if (Math.abs(p.x) < 15 && Math.abs(p.z) < 10 && p.y < 9) return 'hub';
    if (tr.visible) { _q.copy(p); tr.worldToLocal(_q); if (Math.abs(_q.x) < 10 && Math.abs(_q.z) < 5 && _q.y < 4) return 'transporter'; }
    for (const o of cars) { const x = carX(o, t); if (Math.abs(p.x - x) < 4 && Math.abs(p.z - ROADZ) < 6 && p.y < 3) return 'car'; }
    for (const o of mts) if (o.m.visible) { const dd = Math.hypot(p.x - o.m.position.x, p.z - o.m.position.z); if (dd < o.w && p.y < o.m.scale.y * (1 - dd / o.w) + 20) return 'mountain'; }
    if (gus.visible && p.distanceTo(gus.position) < 1.5) return 'gus';
    if (pal.visible && p.distanceTo(pal.position) < 1.5) return 'pal';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`very-large-array: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`very-large-array: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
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
      console.error(`very-large-array: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

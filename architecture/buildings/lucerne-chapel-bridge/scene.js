// Chapel Bridge (Kapellbruecke), Lucerne — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: Lake Lucerne lies to the south (z < -40). The river Reuss leaves it northwards (+z) between two quays at x = ±85.
// The covered bridge slants across the river mouth from A (west quay) to a bend at B and on to C (east quay), ~200 m.
// The octagonal Water Tower stands in the river beside the bend, on the lake side. A tiny open plank bridge for the
// "rot in the rain" beat sits in its own diorama far out on the lake (DX, DZ).
import { withFollow, placeHud, screenOf, SY, checkLabels, inst, setInst, canvasTex, stripeTex, triGeo } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after && re.test(w.w)); return w ? w.s : fb; };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  scene.fog.near = 320; scene.fog.far = 1600;

  // ---------------- key dimensions ----------------
  const QX = 85, LAKEZ = -40, BANK = 3.0, ZS = 20;              // quays, lake edge, quay height
  const DY = 3.2, EY = DY + 3.0, RY = EY + 2.3, W2 = 2.05; // deck top, eaves, ridge, half width at the walls
  const A = { x: -QX, z: 70 }, B = { x: -10, z: 5 }, C = { x: QX, z: -28 };
  const segs = [[A, B], [B, C]].map(([p, q]) => { const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz); return { p, q, L, hx: dx / L, hz: dz / L }; });
  const L1 = segs[0].L, LTOT = segs[0].L + segs[1].L;
  function pt(s) {
    const g = s <= L1 ? segs[0] : segs[1], u = s <= L1 ? s : s - L1;
    return { x: g.p.x + g.hx * u, z: g.p.z + g.hz * u, hx: g.hx, hz: g.hz, nx: g.hz, nz: -g.hx };   // n = lake side
  }
  const yawOf = p => Math.atan2(-p.hz, p.hx);

  // ---------------- materials ----------------
  const woodTex = stripeTex('#a27a4f', '#7e5b38', 6, false);
  const deckTex = stripeTex('#9c7650', '#6f5034', 8, false);
  const tileTex = stripeTex('#a4503a', '#7a3424', 7, true); tileTex.repeat.set(2, 1);
  const charTex = stripeTex('#3b2f2a', '#1d1714', 7, true);
  const wallM = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });
  const deckM = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.9 });
  const roofM = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.85 });
  const charM = new THREE.MeshStandardMaterial({ map: charTex, roughness: 1 });
  const beamM = kit.mat(0x7a5634), pileM = kit.mat(0x5e4630), stoneM = kit.mat(0xb8ad9a), paveM = kit.mat(0xd9cdb5), charBeamM = kit.mat(0x2a221d);
  const waterM = kit.mat(0x5fa6c4, { roughness: 0.3, metalness: 0.1, unique: true });

  // ---------------- water, quays, town ----------------
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterM); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  for (const sg of [-1, 1]) {
    kit.box(scene, [520, BANK + 6, 1100], 0, [sg * (QX + 260), -6, LAKEZ + 550], { material: paveM });
    kit.box(scene, [1.4, BANK + 0.4, 1100], 0, [sg * (QX + 0.7), -0.4, LAKEZ + 550], { material: stoneM });
  }
  // lake promenade edge
  for (const sg of [-1, 1]) kit.box(scene, [520, BANK + 0.4, 1.4], 0, [sg * (QX + 260), -0.4, LAKEZ - 0.7], { material: stoneM });
  // houses: instanced walls, roofs and windows; gaps for the bridge ends
  const hr = rng(11), walls = [], roofs = [], wins = [], trees = [];
  const wallCols = [0xf1e3c6, 0xe8c9a8, 0xd9e1e8, 0xf3d6c6, 0xe6e0b8, 0xcfd9c4, 0xf4efe4, 0xe9b9a0, 0xc9d6e3];
  const roofCols = [0x9a4a35, 0x8a3f2e, 0xa65a3c, 0x7c4a3a, 0x6f5f58];
  const gap = (sg, z) => (sg < 0 && z > 58 && z < 82) || (sg > 0 && z > -40 && z < -16);
  for (const sg of [-1, 1]) for (let r = 0; r < 7; r++) {
    let z = LAKEZ + 6 + hr() * 4;
    while (z < 520) {
      const w = 7 + hr() * 6, d = 11 + hr() * 4, h = (r === 0 ? 11 : 9) + hr() * (r < 2 ? 9 : 14), xc = sg * (QX + 8 + d / 2 + r * 21);
      if (!(r === 0 && gap(sg, z + w / 2)) && hr() > 0.05) {
        const zc = z + w / 2, c = wallCols[Math.floor(hr() * wallCols.length)];
        walls.push({ p: [xc, BANK + h / 2, zc], s: [d, h, w], c });
        roofs.push({ p: [xc, BANK + h, zc], s: [d + 0.6, 3 + hr() * 3, w + 0.6], c: roofCols[Math.floor(hr() * roofCols.length)] });
        if (r === 0) for (let fy = BANK + 2.2; fy < BANK + h - 1.5; fy += 3) for (let wz = zc - w / 2 + 1.6; wz < zc + w / 2 - 1; wz += 2.2) wins.push({ p: [xc - sg * (d / 2 + 0.04), fy, wz], s: [0.12, 1.4, 0.95] });
        if (r === 0 && zc < LAKEZ + 12) for (let fy = BANK + 2.2; fy < BANK + h - 1.5; fy += 3) for (let wx = -d / 2 + 1.6; wx < d / 2 - 1; wx += 2.4) wins.push({ p: [xc + wx, fy, zc - w / 2 - 0.04], s: [0.95, 1.4, 0.12] });
      }
      z += w + 0.3 + (hr() > 0.85 ? 8 : 0);
    }
  }
  inst(scene, kit.mat(0xffffff), walls, boxG);
  const prismGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); return g; })();
  // prism: ridge along x (gable ends face the river? no: ridge parallel to the quay looks better from the water) -> rotate so ridge runs along z
  const prismZ = prismGeo.clone(); prismZ.rotateY(Math.PI / 2);
  inst(scene, kit.mat(0xffffff), roofs, prismZ);
  inst(scene, kit.mat(0x3e4852), wins, boxG, false);
  // quay-side trees and lamp posts
  for (const sg of [-1, 1]) for (let z = LAKEZ + 8; z < 420; z += 13) if (!gap(sg, z)) trees.push([sg * (QX + 4), z]);
  trees.forEach(([x, z], i) => kit.tree(scene, [x, BANK, z], 1.3 + (i % 3) * 0.2));
  // distant mountains around the lake
  const mr = rng(5);
  const mtnM = [kit.mat(0x7f8f86), kit.mat(0x8a9590), kit.mat(0x6f8278)], snowM = kit.mat(0xf4f6f8);
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + (i / 15) * Math.PI * 0.9, r = 820 + mr() * 260, h = 220 + mr() * 260, rad = 200 + mr() * 160;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8 - 120;
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6 + (i % 3)), mtnM[i % 3]); m.position.set(x, h / 2 - 10, z); m.rotation.y = mr() * 3; scene.add(m);
    const sc = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.28, h * 0.28, 6 + (i % 3)), snowM); sc.position.set(x, h - 10 - h * 0.14 + 1, z); sc.rotation.y = m.rotation.y; scene.add(sc);
  }
  // north hills behind the town (fill the sky on reverse shots)
  for (let i = 0; i < 9; i++) { const x = -800 + i * 200, h = 120 + (i % 3) * 50; const m = new THREE.Mesh(new THREE.ConeGeometry(260, h, 7), mtnM[(i + 1) % 3]); m.position.set(x, h / 2 - 5, 900 + (i % 2) * 120); scene.add(m); }

  // river foam (flows north, +z)
  const foam = [], fr = rng(21);
  for (let i = 0; i < 260; i++) foam.push({ x: (fr() - 0.5) * 160, z0: fr() * 420, l: 1.5 + fr() * 3, v: 2.5 + fr() * 2 });
  const foamM = inst(scene, kit.mat(0xeaf4f8), foam.map(() => ({ p: [0, -9, 0], s: [0.25, 0.06, 1] })), boxG, false);
  on(t => { foam.forEach((f, i) => { const z = LAKEZ - 20 + ((f.z0 + t * f.v) % 420); setInst(foamM, i, [f.x + Math.sin(t + i) * 0.5, 0.04, z], [0.25, 0.06, f.l]); }); foamM.instanceMatrix.needsUpdate = true; });
  // wave chips: static ripples on the water give the low shots texture and parallax
  { const wr = rng(23), chips = [];
    for (let i = 0; i < 2600; i++) { const x = (wr() - 0.5) * 300, z = -230 + wr() * 400; if (z > LAKEZ && Math.abs(x) > QX - 1) continue; chips.push({ p: [x, 0.03, z], s: [0.9 + wr() * 1.4, 0.04, 0.18 + wr() * 0.12], r: (wr() - 0.5) * 0.5, c: wr() > 0.5 ? 0x86c4dc : 0x4d90b0 }); }
    for (let i = 0; i < 700; i++) { const x = (wr() - 0.5) * 60 + (wr() - 0.5) * 100, z = ZS + (wr() - 0.5) * 16; chips.push({ p: [x, 0.03, z], s: [0.7 + wr(), 0.04, 0.16], r: (wr() - 0.5) * 0.6, c: wr() > 0.5 ? 0x9ad0e4 : 0x4d90b0 }); }
    for (let i = 0; i < 900; i++) chips.push({ p: [(wr() - 0.5) * 90, 0.03, -175 + wr() * 135], s: [0.9 + wr() * 1.2, 0.04, 0.2], r: (wr() - 0.5) * 0.5, c: wr() > 0.5 ? 0x86c4dc : 0x4d90b0 });
    const cm = inst(scene, kit.mat(0xffffff), chips, boxG, false); cm.receiveShadow = false; }
  // swans
  const swanM = kit.mat(0xfbfbf8), beakM = kit.mat(0xf08a3a);
  const swans = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), swanM); b.scale.set(1.5, 0.7, 0.9); b.position.y = 0.25; b.castShadow = true;
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.9, 6), swanM); n.position.set(0.55, 0.75, 0); n.rotation.z = -0.25;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), swanM); hd.position.set(0.68, 1.2, 0);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), beakM); bk.rotation.z = -Math.PI / 2; bk.position.set(0.86, 1.18, 0);
    g.add(b, n, hd, bk); scene.add(g);
    swans.push({ g, x: -70 + (i * 37) % 140, z: -20 + (i * 53) % 120, a: i * 1.7 });
  }
  on(t => swans.forEach((s, i) => { const a = s.a + t * 0.12 * (i % 2 ? 1 : -1); s.g.position.set(s.x + Math.cos(a) * 6, 0, s.z + Math.sin(a) * 6); s.g.rotation.y = -a + (i % 2 ? -Math.PI / 2 : Math.PI / 2); }));

  // ---------------- naive straight bridge (S0-S4) ----------------
  const straight = new THREE.Group(); scene.add(straight);
  const sPiles = [];
  for (let x = -QX + 3; x <= QX - 3; x += 6) for (const dz of [-1.8, 1.8]) sPiles.push({ p: [x, 0.3, ZS + dz], s: [0.45, DY + 2.2, 0.45] });
  inst(straight, pileM, sPiles, new THREE.CylinderGeometry(0.5, 0.5, 1, 7));
  const sCaps = []; for (let x = -QX + 3; x <= QX - 3; x += 6) sCaps.push({ p: [x, DY - 0.55, ZS], s: [0.4, 0.4, 4.4] });
  inst(straight, beamM, sCaps, boxG);
  const NPL = 170, sPlanks = inst(straight, deckM, Array.from({ length: NPL }, (_, i) => ({ p: [-QX + 0.5 + i, DY - 0.15, ZS], s: [0.92, 0.3, 4.0] })), boxG);
  const sWalls = [];
  for (const dz of [-2.0, 2.0]) { const m = new THREE.Mesh(boxG, wallM); m.scale.set(NPL, 1.8, 0.16); m.position.set(0, DY + 0.9, ZS + dz); m.castShadow = m.receiveShadow = true; straight.add(m); sWalls.push(m); }
  const sWallTex = woodTex.clone(); sWallTex.repeat.set(60, 1); sWallTex.needsUpdate = true; const sWallM = new THREE.MeshStandardMaterial({ map: sWallTex, roughness: 0.9 }); sWalls.forEach(m => (m.material = sWallM));
  const guards = [0, 1, 2].map(i => { const p = kit.person(straight, [0, DY, ZS], 1); const sp = kit.box(p, [0.06, 2.2, 0.06], 0x444444, [0.35, 0.2, 0]); return p; });

  // ---------------- the Chapel Bridge: bays along the path ----------------
  const bays = [];
  const panelTexs = [];
  const PAL = ['#e9d8a6', '#c8d8c0', '#d7c4a8', '#cfdce6'];
  function paintScene(g, w, h, seed) {
    const r = rng(seed);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, ['#8fb3c9', '#d9a66b', '#9db8a4', '#c9b48a'][seed % 4]); gr.addColorStop(1, PAL[seed % 4]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = ['#6d8a5a', '#7a6a4a', '#5f7c6a'][seed % 3]; g.beginPath(); g.moveTo(0, h * 0.75); for (let x = 0; x <= w; x += w / 8) g.lineTo(x, h * (0.62 + r() * 0.12)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    for (let k = 0; k < 4; k++) { const x = w * (0.2 + r() * 0.6), tw = 18 + r() * 20, th = 40 + r() * 60; g.fillStyle = ['#b98b5e', '#d8c6a4', '#a1683f'][k % 3]; g.fillRect(x, h * 0.72 - th, tw, th); g.fillStyle = '#7a3424'; g.beginPath(); g.moveTo(x - 4, h * 0.72 - th); g.lineTo(x + tw / 2, h * 0.72 - th - 22); g.lineTo(x + tw + 4, h * 0.72 - th); g.fill(); }
    for (let k = 0; k < 5; k++) { const x = w * (0.15 + r() * 0.7), y = h * (0.78 + r() * 0.12); g.fillStyle = ['#7a2e2a', '#2f4a6a', '#5a3d6a', '#a0702a'][k % 4]; g.fillRect(x - 6, y - 26, 12, 26); g.fillStyle = '#e8c9a8'; g.beginPath(); g.arc(x, y - 32, 6, 0, 7); g.fill(); }
    if (seed % 2) { g.fillStyle = '#5a4030'; g.beginPath(); g.moveTo(w * 0.6, h * 0.9); g.lineTo(w * 0.85, h * 0.9); g.lineTo(w * 0.8, h * 0.96); g.lineTo(w * 0.64, h * 0.96); g.fill(); }
  }
  function triFrame(g, w, h) { g.strokeStyle = '#3a2a1e'; g.lineWidth = 14; g.beginPath(); g.moveTo(4, h - 4); g.lineTo(w - 4, h - 4); g.lineTo(w / 2, 6); g.closePath(); g.stroke(); }
  for (let k = 0; k < 6; k++) panelTexs.push(canvasTex(256, 160, (g, w, h) => { paintScene(g, w, h, k + 3); triFrame(g, w, h); }));
  const panelMs = panelTexs.map(t => new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
  const charPanelM = new THREE.MeshStandardMaterial({ color: 0x2b211b, side: THREE.DoubleSide, roughness: 1 });
  const TRI_Y0 = EY + 0.14, TRI_Y1 = RY - 0.4, TRI_HW = 2.25;
  const panelGeo = triGeo(TRI_HW, 0, TRI_Y1 - TRI_Y0);
  const slope = Math.atan2(RY - EY, 2.75), slabL = Math.hypot(2.75, RY - EY) + 0.25;
  let bi = 0;
  for (const [gi, g] of segs.entries()) {
    const n = Math.round(g.L / 4), bl = g.L / n;
    for (let j = 0; j < n; j++) {
      const s = (gi ? L1 : 0) + (j + 0.5) * bl, p = pt(s);
      const grp = new THREE.Group(); grp.position.set(p.x, 0, p.z); grp.rotation.y = yawOf(p); scene.add(grp);
      const base = new THREE.Group(), wl = new THREE.Group(), roof = new THREE.Group(); grp.add(base, wl, roof);
      kit.box(base, [bl + 0.06, 0.4, 4.3], 0, [0, DY - 0.4, 0], { material: deckM });
      for (const z of [-1.7, 0, 1.7]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, DY + 1.6, 7), pileM); m.position.set(-bl / 2 + 0.2, (DY - 0.6) / 2 - 0.5, z); m.castShadow = true; base.add(m); }
      kit.box(base, [0.4, 0.4, 4.8], 0, [-bl / 2 + 0.2, DY - 0.8, 0], { material: beamM });
      for (const z of [-W2, W2]) { kit.box(wl, [bl + 0.04, 1.1, 0.16], 0, [0, DY, z], { material: wallM }); kit.box(wl, [bl + 0.04, 0.12, 0.34], 0, [0, DY + 1.1, z], { material: beamM }); }
      // roof: posts, tie beam, slabs, ridge, painting
      const posts = [];
      for (const z of [-W2, W2]) posts.push(kit.box(roof, [0.22, EY - DY - 1.1, 0.22], 0, [-bl / 2 + 0.2, DY + 1.1, z], { material: beamM }));
      const tie = kit.box(roof, [0.26, 0.26, 4.6], 0, [-bl / 2 + 0.2, EY - 0.13, 0], { material: beamM });
      const slabs = [];
      for (const sg of [-1, 1]) { const m = kit.box(roof, [bl + 0.04, 0.2, slabL], 0, [0, (EY + RY) / 2 + 0.12, sg * 1.38], { material: roofM, center: true }); m.rotation.x = sg * slope; slabs.push(m); }
      const ridge = kit.box(roof, [bl + 0.04, 0.22, 0.4], 0, [0, RY + 0.08, 0], { material: kit.mat(0x6e2f22) });
      // rafters on the truss
      for (const sg of [-1, 1]) { const rf = kit.box(roof, [0.2, 0.2, slabL - 0.3], 0, [-bl / 2 + 0.2, (EY + RY) / 2 - 0.08, sg * 1.38], { material: beamM, center: true }); rf.rotation.x = sg * slope; }
      const piv = new THREE.Group(); piv.position.set(-bl / 2 + 0.36, TRI_Y0, 0); roof.add(piv);
      const panel = new THREE.Mesh(panelGeo, panelMs[bi % panelMs.length]); panel.castShadow = false; panel.receiveShadow = true; piv.add(panel);
      bays.push({ i: bi, s, s0: s - bl / 2, bl, p, grp, base, wl, roof, slabs, ridge, posts, tie, piv, panel, pm: panel.material, seg: gi });
      bi++;
    }
  }
  const NB = bays.length;
  // bend filler pad and end ramps
  { const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.4, 8), deckM); pad.position.set(B.x, DY - 0.2, B.z); scene.add(pad); bays.forEach(b => {}); var bendPad = pad; }
  // flower boxes on the outer face of both walls (global instanced, from S7 on)
  const fboxes = [], flowers = [], flr = rng(31);
  bays.forEach(b => { for (const sg of [-1, 1]) {
    const lp = V3(0, DY + 0.82, sg * (W2 + 0.32)); const w = b.grp.localToWorld(lp.clone()); b.grp.updateMatrixWorld();
    const ww = new THREE.Vector3(0, DY + 0.82, sg * (W2 + 0.32)).applyMatrix4(b.grp.matrixWorld);
    fboxes.push({ p: [ww.x, ww.y, ww.z], s: [b.bl * 0.7, 0.34, 0.42], r: b.grp.rotation.y });
    for (let k = 0; k < 6; k++) { const fl = new THREE.Vector3(-b.bl * 0.3 + k * b.bl * 0.12, DY + 1.08, sg * (W2 + 0.32 + (flr() - 0.5) * 0.2)).applyMatrix4(b.grp.matrixWorld); flowers.push({ p: [fl.x, fl.y, fl.z], s: [0.26, 0.26, 0.26], c: [0xe8344a, 0xf06292, 0xd81b3c, 0xff8aa0][k % 4] }); }
  } });
  const fboxM = inst(scene, kit.mat(0x6b4a2e), fboxes, boxG), flowerM = inst(scene, kit.mat(0xffffff), flowers, new THREE.IcosahedronGeometry(0.75, 0));
  // walkers on the bridge (S16-S19)
  const walkers = []; const wkr = rng(41);
  for (let i = 0; i < 16; i++) { const p = kit.person(scene, [0, DY, 0], 0.95); p.children.forEach(c => (c.material = kit.mat([0x2c3e50, 0x7b3f3f, 0x355c4a, 0x5a4a7a, 0x8a6a3a][i % 5]))); walkers.push({ p, s0: wkr() * LTOT, v: (wkr() > 0.5 ? 1 : -1) * (1.1 + wkr() * 0.5), off: (wkr() - 0.5) * 2.2 }); }

  // ---------------- Water Tower ----------------
  const nB = (() => { const a = pt(L1 - 1), b = pt(L1 + 1); const x = a.nx + b.nx, z = a.nz + b.nz, l = Math.hypot(x, z); return { x: x / l, z: z / l }; })();
  const TW = { x: B.x + nB.x * 10.2, z: B.z + nB.z * 10.2 }, TR = 6.0, TH = 27, TROOF = 7.5;   // 27 + 7.5 = 34.5 m
  const tower = new THREE.Group(); tower.position.set(TW.x, 0, TW.z); scene.add(tower);
  const stoneTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c2b49a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8f816a'; g.lineWidth = 3; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 16) % 2 ? 0 : 16; x < w; x += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } } });
  stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; stoneTex.repeat.set(2, 9);
  const towerM = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.95 });
  const faceW = 2 * TR * Math.sin(Math.PI / 8) + 0.05, apo = TR * Math.cos(Math.PI / 8);
  const faces = [];
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4, f = new THREE.Group(); f.rotation.y = a; tower.add(f);
    kit.box(f, [faceW, TH, 1.1], 0, [0, 0, apo - 0.55], { material: towerM });
    for (const y of [8, 15, 22]) kit.box(f, [0.5, 1.6, 0.2], 0x2e2a26, [0, y, apo + 0.02]);
    faces.push({ f, a });
  }
  kit.box(tower, [TR * 2.05, 0.6, TR * 2.05], 0, [0, TH, 0], { material: stoneM }).visible = false;
  const troof = new THREE.Mesh(new THREE.CylinderGeometry(0.25, TR + 0.9, TROOF, 8), kit.mat(0x8a3f2e)); troof.rotation.y = Math.PI / 8; troof.position.y = TH + TROOF / 2; troof.castShadow = true; tower.add(troof);
  const finial = kit.box(tower, [0.15, 1.6, 0.15], 0x3a3a3a, [0, TH + TROOF, 0]);
  // floors + contents (cutaway in S10)
  const inner = new THREE.Group(); tower.add(inner);
  const floorM = kit.mat(0x8c6c4c);
  for (const y of [7, 14, 21]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(apo - 1.0, apo - 1.0, 0.4, 8), floorM); fl.rotation.y = Math.PI / 8; fl.position.y = y; fl.receiveShadow = true; inner.add(fl); }
  // treasury (top floor): chests + gold stacks
  const gold = kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.35 });
  const chest = new THREE.Group(); chest.position.set(0, 21.2, 0.6); inner.add(chest);
  kit.box(chest, [2.2, 1.1, 1.3], 0x6b4226, [0, 0, 0]); const lid = kit.box(chest, [2.25, 0.3, 1.35], 0x7d5030, [0, 1.1, 0]);
  kit.box(chest, [2.0, 0.25, 1.1], 0, [0, 1.05, 0], { material: gold });
  for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.4 + (k % 3) * 0.3, 10), gold); c.position.set(-2.4 + (k % 4) * 0.7 + (k > 3 ? 3.2 : 0), 21.4 + (0.4 + (k % 3) * 0.3) / 2, -1 + (k % 2) * 0.8); inner.add(c); }
  // archive (middle floor): shelves with scrolls
  for (const sx of [-2.2, 0, 2.2]) {
    kit.box(inner, [1.8, 4.2, 0.6], 0x5a3d26, [sx, 14.2, -1.6]);
    for (const y of [14.9, 16.1, 17.3]) for (let k = 0; k < 4; k++) { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 8), kit.mat(0xf1e6c8)); sc.rotation.x = Math.PI / 2; sc.position.set(sx - 0.6 + k * 0.4, y, -1.2); inner.add(sc); }
  }
  // prison (lower floor): barred cell
  for (let k = 0; k < 9; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.6, 6), kit.mat(0x3a3d42, { metalness: 0.6 })); r.position.set(-2 + k * 0.5, 9.5, 0.8); inner.add(r); }
  kit.box(inner, [4.6, 0.25, 0.2], 0x3a3d42, [0.0, 11.6, 0.8]);
  kit.box(inner, [2.2, 0.5, 0.9], 0x6b4a2e, [0, 7.2, -1.2]);
  inner.visible = false;
  // lookout lantern + beam (S9)
  const beamPiv = new THREE.Group(); beamPiv.position.set(0, 24, 0); tower.add(beamPiv);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beamTilt = new THREE.Group(); beamTilt.rotation.z = -0.28; beamPiv.add(beamTilt); const lightBeam = new THREE.Mesh(new THREE.ConeGeometry(9, 70, 20, 1, true), beamMat); lightBeam.rotation.z = Math.PI / 2; lightBeam.position.x = 35; beamTilt.add(lightBeam);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1b0 })); lantern.position.set(apo + 0.6, 0, 0); beamPiv.add(lantern);
  const lookout = kit.person(beamPiv, [apo + 0.1, -1.7, 1.0], 1);
  const dimRod = kit.rod(scene, [TW.x + TR + 3, 0, TW.z - 3], [TW.x + TR + 3, TH + TROOF, TW.z - 3], 0.22, 0xff6b3d);
  // splash ring for the rising tower
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  const splash = new THREE.Mesh(new THREE.TorusGeometry(TR + 1, 0.35, 6, 24), ringM); splash.rotation.x = Math.PI / 2; splash.position.set(TW.x, 0.15, TW.z); scene.add(splash);

  // ---------------- raider boats (S2-S3), lake boats (S9) ----------------
  function boat(color) {
    const g = new THREE.Group();
    const hull = kit.box(g, [6.5, 0.9, 2.0], color, [0, -0.2, 0]);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.8, 4), kit.mat(color)); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.position.set(4.1, 0.25, 0); bow.scale.set(1, 1, 0.9); g.add(bow);
    kit.box(g, [6.6, 0.15, 2.1], 0x3c2a1c, [0, 0.7, 0]);
    const oars = [];
    for (let k = 0; k < 3; k++) { kit.person(g, [-2 + k * 1.6, 0.2, 0], 0.8); for (const sg of [-1, 1]) { const o = new THREE.Group(); o.position.set(-2 + k * 1.6, 0.9, sg * 1.0); g.add(o); const r = kit.box(o, [0.12, 0.12, 3.2], 0xc9a26b, [0, 0, sg * 1.5], { center: true }); oars.push({ o, sg, k }); } }
    const mast = kit.box(g, [0.18, 6, 0.18], 0x5a4030, [1.6, 0.7, 0]);
    const flag = kit.box(g, [1.6, 1.0, 0.06], 0x2f4a6a, [2.4, 5.6, 0]);
    scene.add(g); return { g, oars, flag };
  }
  const boats = [0x6d4c33, 0x7a5a3a, 0x5c4030, 0x6a4a2e].map(boat);
  const boatX = [-8, 5, 17, -21], boatLag = [0, 4, 9, 13];
  function rowBoat(b, t) { b.oars.forEach(({ o, sg, k }) => { const ph = t * 5 + k * 0.2; o.rotation.y = Math.sin(ph) * 0.55 * sg; o.rotation.x = Math.cos(ph) * 0.25 * sg; }); b.g.position.y = Math.sin(t * 3) * 0.08; }

  // ---------------- open bridge diorama (S5) ----------------
  const DX = -560, DZ = -460, DG = new THREE.Group(); DG.position.set(DX, 0, DZ); scene.add(DG);
  for (const sg of [-1, 1]) { kit.box(DG, [26, 2.6, 46], 0x86b862, [sg * 20, 0, 0]); kit.box(DG, [26.2, 2.0, 46.2], 0x8a7a62, [sg * 20, -0.1, 0]); }
  [[-14, -9], [-17, 6], [-12, 14], [15, -11], [18, 4], [13, 15], [-22, -2], [23, -6]].forEach(([x, z], i) => kit.tree(DG, [x, 2.6, z], 1.8 + (i % 3) * 0.3));
  const dPlanks = [], dWood = 0xb08a5a, dRot = new THREE.Color(0x4a3b2c);
  for (let k = 0; k < 16; k++) { const m = kit.box(DG, [0.86, 0.2, 2.6], 0, [-7.3 + k * 0.97, 2.55, 0], { material: kit.mat(dWood, { unique: true }) }); dPlanks.push(m); }
  for (const z of [-1.0, 1.0]) kit.box(DG, [16, 0.35, 0.3], 0x7a5a3a, [0, 2.15, z]);
  const dRails = []; for (const z of [-1.3, 1.3]) { dRails.push(kit.box(DG, [16, 0.12, 0.12], 0, [0, 3.6, z], { material: kit.mat(dWood, { unique: true }) })); for (let x = -7.5; x <= 7.6; x += 2.5) kit.box(DG, [0.14, 1.1, 0.14], 0x8a6a4a, [x, 2.6, z]); }
  const moss = []; for (let k = 0; k < 14; k++) { const m = kit.box(DG, [0.5 + (k % 3) * 0.2, 0.06, 0.5], 0x5c7a3a, [-6.5 + k * 0.95, 2.66, ((k * 7) % 5 - 2) * 0.4]); m.visible = false; moss.push(m); }
  const dSign = null;

  // ---------------- rain ----------------
  const NR = 700, rr = rng(51), rain = Array.from({ length: NR }, () => ({ x: (rr() - 0.5) * 60, y: rr() * 30, z: (rr() - 0.5) * 60 }));
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xcfe2f0, transparent: true, opacity: 0.6, depthWrite: false });
  const rainM = inst(scene, rainMat, rain.map(() => ({ p: [0, -50, 0], s: [0.04, 1.1, 0.04] })), boxG, false);
  const rainC = V3(0, 0, 0);
  function updRain(t, onR) {
    rainM.visible = onR; if (!onR) return;
    rain.forEach((d, i) => { const y = ((d.y - t * 22) % 30 + 30) % 30; setInst(rainM, i, [rainC.x + d.x, rainC.y + y, rainC.z + d.z], [0.04, 1.1, 0.04]); });
    rainM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- interior extras: painter + ladder, Gus panel, crown ----------------
  const GB = bays.find(b => b.seg === 0 && b.s > 60) || bays[14];   // Gus's panel
  const PB = bays[GB.i + 2];                                         // painter's panel in S12
  // Gus portrait texture, revealed left->right by redrawing
  const heroTex = canvasTex(256, 160, () => {});
  function drawHero(k) {
    const { g } = heroTex.userData, w = 256, h = 160;
    g.clearRect(0, 0, w, h); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, w * k, h); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f2c27a'); gr.addColorStop(1, '#f6e3b4'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7d9a5a'; g.fillRect(0, h * 0.8, w, h * 0.2);
    // heroic pigeon
    g.fillStyle = '#8d95a3'; g.beginPath(); g.ellipse(w * 0.5, h * 0.7, 34, 22, 0, 0, 7); g.fill();
    g.fillStyle = '#5f8f88'; g.beginPath(); g.arc(w * 0.56, h * 0.56, 13, 0, 7); g.fill();
    g.fillStyle = '#7b8392'; g.beginPath(); g.arc(w * 0.6, h * 0.46, 12, 0, 7); g.fill();
    g.fillStyle = '#f2b632'; g.beginPath(); g.moveTo(w * 0.64, h * 0.44); g.lineTo(w * 0.7, h * 0.47); g.lineTo(w * 0.64, h * 0.5); g.fill();
    g.fillStyle = '#ff8a2b'; g.beginPath(); g.arc(w * 0.615, h * 0.44, 2.6, 0, 7); g.fill();
    g.fillStyle = '#6f7785'; g.beginPath(); g.moveTo(w * 0.44, h * 0.62); g.lineTo(w * 0.3, h * 0.48); g.lineTo(w * 0.4, h * 0.72); g.fill();
    g.strokeStyle = '#5a4030'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.36, h * 0.86); g.lineTo(w * 0.36, h * 0.5); g.stroke();
    g.fillStyle = '#c0392b'; g.fillRect(w * 0.36, h * 0.5, 20, 12);
    g.restore(); triFrame(g, w, h);
    heroTex.needsUpdate = true;
  }
  drawHero(0);
  const heroM = new THREE.MeshStandardMaterial({ map: heroTex, side: THREE.DoubleSide, roughness: 0.8 });
  let heroStep = -1;
  // crown: 3D, pops onto the painted pigeon's head
  const crown = new THREE.Group(); scene.add(crown);
  { const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10, 1, true), gold); crown.add(cb); for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), gold); const a = k / 5 * Math.PI * 2; sp.position.set(Math.cos(a) * 0.15, 0.13, Math.sin(a) * 0.15); crown.add(sp); } }
  const panelPt = (b, u, v) => b.grp.localToWorld(V3(-b.bl / 2 + 0.36 + 0.05, TRI_Y0 + v * (TRI_Y1 - TRI_Y0), (0.5 - u) * 2 * TRI_HW));  // u: 0 left..1 right seen from +x
  // painter on a ladder
  const painter = new THREE.Group(); scene.add(painter);
  const ladder = new THREE.Group(); painter.add(ladder);
  for (const z of [-0.35, 0.35]) kit.box(ladder, [0.1, 3.4, 0.1], 0x8a6a4a, [0, 0, z]);
  for (let y = 0.4; y < 3.3; y += 0.45) kit.box(ladder, [0.08, 0.06, 0.7], 0x8a6a4a, [0, y, 0]);
  ladder.rotation.z = 0.12;
  const pBody = kit.person(painter, [0.1, 2.05, 0], 1.0); pBody.children.forEach(c => (c.material = kit.mat(0x2f4a6a)));
  const pHat = kit.box(pBody, [0.36, 0.14, 0.36], 0xf4efe4, [0, 1.68, 0]);
  const pArm = new THREE.Group(); pArm.position.set(0.1, 3.3, 0); painter.add(pArm);
  kit.box(pArm, [0.11, 0.95, 0.11], 0x2f4a6a, [0, 0, 0]); const brush = kit.box(pArm, [0.06, 0.4, 0.06], 0x8a5a3a, [0, 0.95, 0]);
  kit.box(pArm, [0.1, 0.14, 0.1], 0xd8343a, [0, 1.35, 0]);
  // visitors inside (S11-S12)
  const visitors = [0, 1, 2, 3].map(i => { const p = kit.person(scene, [0, DY, 0], 0.95); p.children.forEach(c => (c.material = kit.mat([0x7b3f3f, 0x355c4a, 0x5a4a7a, 0x8a6a3a][i]))); return p; });
  // Gus + his brush
  const gus = kit.pigeon(scene, 0.45);
  const gBrush = new THREE.Group(); gus.add(gBrush); gBrush.position.set(1.15, 1.15, 0);
  kit.box(gBrush, [0.7, 0.06, 0.06], 0x8a5a3a, [0, 0, 0], { center: true }); kit.box(gBrush, [0.16, 0.1, 0.1], 0xd8343a, [0.4, 0, 0], { center: true });
  const ilight = new THREE.PointLight(0xfff0dc, 0, 40, 1.4); scene.add(ilight);

  // ---------------- fire (S15) ----------------
  const FC = Math.round(NB * 0.52), FR = 5;                // fire around bay FC (just past the bend)
  const fireBays = bays.filter(b => Math.abs(b.i - FC) <= FR);
  const flameM = new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a10, emissiveIntensity: 1.6, transparent: true, opacity: 0.92 });
  const flameM2 = new THREE.MeshStandardMaterial({ color: 0xffd060, emissive: 0xffb020, emissiveIntensity: 1.8, transparent: true, opacity: 0.9 });
  const flames = [];
  fireBays.forEach((b, k) => { for (let q = 0; q < 3; q++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.7 + ((k + q) % 3) * 0.3, 2.2 + ((k * 3 + q) % 4) * 0.7, 6), q % 2 ? flameM2 : flameM); m.position.set((q - 1) * 1.1 + ((k * 7) % 3 - 1) * 0.4, RY - 0.3 + ((k + q) % 2) * 0.5, ((k * 5 + q * 3) % 5 - 2) * 0.7); b.grp.add(m); m.visible = false; flames.push({ m, b, q, k }); } });
  const smokeM = new THREE.MeshStandardMaterial({ color: 0x6d6a68, transparent: true, opacity: 0.55, depthWrite: false });
  const smoke = Array.from({ length: 26 }, (_, k) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), smokeM); scene.add(m); m.visible = false; return m; });
  const fireOrder = b => Math.abs(b.i - FC);

  // ---------------- HUD ----------------
  const HUD = [];
  const lab = (txt, opts) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opts); s.visible = false; s.name = txt; return s; };
  const hud = (txt, t0, t1, f, frac, opts) => { const s = lab(txt, opts); HUD.push({ s, t0, t1, sx: 0, sy: SY(f), frac: frac * 1.2 }); return s; };
  const t20 = at(/^20/, T0(5), T0(5) + 2.6), t100 = at(/^100/, T0(6), T0(6) + 3.5), t200 = at(/^200/, T0(7), T0(7) + 0.5), t35 = at(/^35/, T0(9), T0(9) + 0.3);
  const t17 = at(/^17/, T0(12), T0(12) + 0.6), tHund = at(/hundred|100/, T0(12) + 1, T0(12) + 2.6), t1993 = at(/^1993/, T0(15), T0(15) + 0.3), t1994 = at(/^1994/, T0(16), T0(16) + 2.4);
  const tTreas = at(/treasury/i, T0(10), T0(10) + 0.8), tArch = at(/archive/i, T0(10), T0(10) + 1.6), tPris = at(/prison/i, T0(10), T0(10) + 2.4);
  const tCrown = at(/crown/i, T0(14), T0(14) + 2.6), tFrown = at(/frowns/i, T0(14), T0(14) + 0.5), tWall = at(/wall/i, T0(3), T0(3) + 1.6);
  hud('TOWN WALL', tWall, T0(4), 0.17, 0.11);
  hud('guarded walkway', tWall + 0.7, T0(4), 0.27, 0.07, { color: '#fff1c4' });
  hud('slants across', T0(4) + 0.6, T0(5), 0.17, 0.1);
  hud('+ a bend', T0(4) + 1.6, T0(5), 0.27, 0.08, { color: '#fff1c4' });
  hud('NO ROOF', T0(5) + 0.4, T0(6), 0.17, 0.11, { color: '#ffd2c8' });
  hud('rots in ≈ 20 years', t20, T0(6), 0.27, 0.075, { color: '#ffd2c8' });
  hud('ROOF = DRY WOOD', T0(6) + 0.9, T0(7), 0.17, 0.09);
  const yrs = hud('100+ years', t100, T0(7), 0.27, 0.085, { color: '#fff1c4' });
  hud('≈ 200 m long', t200, T0(8), 0.17, 0.11);
  hud("one of Europe's oldest", t200 + 1.4, T0(8), 0.27, 0.07, { color: '#fff1c4' });
  hud('8 SIDES · STONE', T0(8) + 2.0, T0(9), 0.15, 0.09);
  hud('older than the bridge', T0(8) + 3.4, T0(9), 0.245, 0.07, { color: '#fff1c4' });
  hud('≈ 35 m', t35, T0(10), 0.15, 0.13);
  hud('LOOKOUT', t35 + 1.0, T0(10), 0.26, 0.08, { color: '#fff1c4' });
  hud('TREASURY', tTreas, tArch, 0.17, 0.11, { color: '#fff1c4' });
  hud('ARCHIVE', tArch, tPris, 0.17, 0.11, { color: '#e6f2ff' });
  hud('PRISON', tPris, T0(11), 0.17, 0.11, { color: '#ffd2c8' });
  hud('PAINTED PANELS', T0(11) + 1.6, T0(12), 0.15, 0.09);
  hud("the town's story", T0(11) + 2.4, T0(12), 0.245, 0.07, { color: '#fff1c4' });
  hud('1600s', t17, T0(13), 0.15, 0.12);
  hud('100+ panels', tHund, T0(13), 0.25, 0.08, { color: '#fff1c4' });
  hud('1993', t1993, T0(16), 0.15, 0.13, { color: '#ffd2c8' });
  hud('fire', t1993 + 0.9, T0(16), 0.255, 0.08, { color: '#ffd2c8' });
  hud('1994', t1994, T0(17), 0.15, 0.13);
  hud('rebuilt in < 1 year', T0(16) + 0.8, T0(17), 0.255, 0.07, { color: '#fff1c4' });
  hud('CHAPEL BRIDGE', T0(18) + 0.2, END + 1, 0.14, 0.1);
  hud('Lucerne · c. 1365', T0(18) + 0.8, T0(19), 0.235, 0.065, { color: '#fff1c4' });
  const bGus = kit.bubble(scene, 'Town hero!', [0, 0, 0], 1); bGus.visible = false; bGus.name = 'gus';
  const bPaint = kit.bubble(scene, 'Hmm...', [0, 0, 0], 1); bPaint.visible = false; bPaint.name = 'painter';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';

  // ---------------- timeline ----------------
  const GF = bays[Math.round(NB * 0.3)];                  // Gus's final perch (top rail, lake side)
  const gusRail = () => GF.grp.localToWorld(V3(GF.bl / 2 - 0.3, DY + 1.16, -W2));
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6);
    setGolden(gk);
    const sc = t >= T0(5) && t < T0(6) ? V3(DX, 0, DZ) : V3(0, 0, 20);
    sun.target.position.copy(sc); sun.position.set(sc.x + 120 + 100 * gk, 200 - 130 * gk, sc.z + 140); sun.target.updateMatrixWorld();

    // ---- straight bridge ----
    const sOn = t < T0(4) + 1.0;
    straight.visible = sOn;
    straight.position.y = -9 * prog(t, T0(4) + 0.1, 0.8, ease.in);
    const nPl = t < T0(1) ? 0 : Math.round(NPL * prog(t, T0(1) + 0.15, D(1) - 0.3, ease.linear));
    sPlanks.count = Math.max(0, nPl); sPlanks.visible = nPl > 0;
    const wk = t < T0(3) ? 0 : prog(t, T0(3) + 0.4, 1.4, ease.back);
    sWalls.forEach(m => { m.visible = wk > 0.01; m.scale.y = Math.max(0.01, 1.8 * wk); m.position.y = DY + 0.9 * wk; });
    guards.forEach((p, k) => { p.visible = t >= T0(3) + 0.8 && sOn; const x = -40 + k * 22 + ((t * 1.4) % 20); p.position.set(x, DY, ZS + (k - 1) * 0.6); p.rotation.y = 0; });

    // ---- chapel bridge bays ----
    const order = b => b.s / LTOT;
    bays.forEach(b => {
      let baseK = 0, roofK = 0;
      if (t >= T0(4)) baseK = t < T0(5) ? prog(t, T0(4) + 0.6 + order(b) * 1.6, 0.35, ease.back) : 1;
      if (t >= T0(6)) roofK = t < T0(7) ? prog(t, T0(6) + 0.3 + order(b) * 3.2, 0.4, ease.out) : 1;
      b.base.visible = b.wl.visible = baseK > 0.01;
      b.grp.scale.y = baseK > 0.01 ? Math.max(0.01, Math.min(1.15, baseK)) : 1;
      b.roof.visible = roofK > 0.01;
      b.roof.position.y = (1 - roofK) * 5;
      // paintings: folded flat until S11, flip up one after another
      const flipT = T0(11) + 0.3 + Math.max(0, b.i - 2) * 0.12;
      const fk = t < T0(11) ? 0 : prog(t, flipT, 0.45, ease.back);
      b.piv.rotation.z = (1 - fk) * Math.PI / 2;
      b.panel.visible = t >= T0(11) - 0.1;
    });
    // fire + rebuild
    const fireOn = t >= T0(15) && t < T0(16) + 0.1, rebuildOn = t >= T0(16) && t < T0(17);
    fireBays.forEach(b => {
      const tc = T0(15) + 0.3 + fireOrder(b) * 0.28, charred = t >= tc && t < T0(16) + 0.3 + fireOrder(b) * 0.25;
      const tr = T0(16) + 0.3 + fireOrder(b) * 0.25;
      b.slabs.forEach(m => (m.material = charred ? charM : roofM));
      b.ridge.visible = !charred;
      b.panel.material = charred ? charPanelM : (b === GB && t >= T0(13) - 0.1 ? heroM : b.pm);
      b.tie.material = charred ? charBeamM : beamM;
      if (rebuildOn) { const k = prog(t, tr, 0.55, ease.out); if (t >= tr) { b.roof.position.y = (1 - k) * 6; } }
    });
    flames.forEach(({ m, b, q, k }) => { const tc = T0(15) + 0.3 + fireOrder(b) * 0.28; m.visible = fireOn && t >= tc && t < T0(16); if (m.visible) { const f = 0.75 + 0.35 * Math.abs(Math.sin(t * 13 + k * 1.7 + q * 2.3)); m.scale.set(f, f * (1 + 0.3 * Math.sin(t * 9 + q)), f); } });
    smoke.forEach((m, k) => { const d = ((t - T0(15) - 0.4 + k * 0.17) % 4.4); m.visible = fireOn && t > T0(15) + 0.4 + (k % 6) * 0.15 && t < T0(16) + 0.4; if (m.visible) { const b = fireBays[k % fireBays.length]; const p = b.grp.position; m.position.set(p.x + Math.sin(k * 2.1) * 2 + d * 1.2, RY + 2 + d * 5, p.z + Math.cos(k * 1.3) * 2 + d * 0.8); m.scale.setScalar(0.7 + d * 0.8); } });
    if (GB && !(fireBays.includes(GB))) GB.panel.material = t >= T0(13) - 0.1 ? heroM : GB.pm;
    // hero reveal
    const hs = t < T0(13) ? 0 : Math.min(8, Math.floor(prog(t, T0(13) + 0.9, 2.6, ease.linear) * 8));
    if (hs !== heroStep) { heroStep = hs; drawHero(hs / 8); }
    crown.visible = t >= tCrown - 0.1 && t < T0(15); if (crown.visible) { crown.position.copy(panelPt(GB, 0.6, 0.63)); crown.rotation.set(0, GB.grp.rotation.y, 0.35); kit.popScale(crown, prog(t, tCrown - 0.1, 0.4, ease.back) * 1.6); }
    // flowers from S7
    fboxM.visible = flowerM.visible = t >= T0(7);
    bendPad.visible = t >= T0(4) + 1.2;

    // ---- walkers ----
    const wOn = t >= T0(16) + 1.0;
    walkers.forEach((w, k) => { w.p.visible = wOn; if (!wOn) return; const s = ((w.s0 + w.v * (t - T0(16))) % LTOT + LTOT) % LTOT; const p = pt(s); w.p.position.set(p.x - p.nx * w.off, DY + Math.abs(Math.sin(t * 6 + k)) * 0.05, p.z - p.nz * w.off); w.p.rotation.y = yawOf(p) + (w.v > 0 ? 0 : Math.PI); });

    // ---- tower ----
    const tOn = t >= T0(8);
    tower.visible = tOn;
    const rise = prog(t, T0(8) + 0.1, 2.0, ease.out);
    tower.position.y = t < T0(9) ? -(TH + TROOF + 1) * (1 - rise) : 0;
    splash.visible = t >= T0(8) && t < T0(8) + 2.6; if (splash.visible) { const k = prog(t, T0(8), 2.6, ease.out); splash.scale.setScalar(1 + k * 0.6); ringM.opacity = 0.8 * (1 - k); }
    dimRod.visible = t >= t35 - 0.3 && t < T0(10); if (dimRod.visible) kit.growRod(dimRod, prog(t, t35 - 0.3, 0.6, ease.out));
    const beamOn = t >= T0(9) + 0.3 && t < T0(10);
    beamPiv.visible = beamOn; beamPiv.rotation.y = 2.1 + Math.PI - 0.5 + Math.sin((t - T0(9)) * 1.1) * 0.5;
    // cutaway S10: hide faces toward the camera side (lake-south-east)
    const cut = t >= T0(10) && t < T0(11);
    inner.visible = cut;
    faces.forEach(fc => { const dx = Math.sin(fc.a), dz = Math.cos(fc.a); fc.f.visible = !(cut && (dx * CUTDIR.x + dz * CUTDIR.z) > 0.2); });
    troof.visible = !cut; finial.visible = !cut;
    lid.rotation.x = cut ? -0.9 * prog(t, tTreas, 0.5, ease.back) : 0;

    // ---- boats ----
    boats.forEach((b, k) => {
      let on2 = false;
      if (t >= T0(2) && t < T0(4)) {
        on2 = true; const tt = t - T0(2);
        const zIn = -150 + boatLag[k] * -1 + tt * 15;
        const turn = prog(t, T0(3) + 1.6, 1.4, ease.inOut);
        const zTop = -150 - boatLag[k] + (T0(3) + 1.6 - T0(2)) * 15;
        const z = t < T0(3) + 1.6 ? zIn : zTop + 4 * turn - (t - T0(3) - 1.6) * 6 * turn;
        b.g.position.x = boatX[k] + Math.sin(tt * 0.6 + k) * 1.5; b.g.position.z = Math.min(z, -48);
        b.g.rotation.y = -Math.PI / 2 + turn * Math.PI;
      } else if (t >= T0(9) && t < T0(10)) {
        on2 = true; const tt = t - T0(9);
        b.g.position.set(TW.x - 40 + k * 22, 0, -120 - k * 18 + tt * 6); b.g.rotation.y = -Math.PI / 2 + 0.2;
      } else if (t >= T0(17)) {
        on2 = k < 2; const tt = t - T0(17);
        b.g.position.set(-60 + k * 70 + tt * 3, 0, -95 - k * 30); b.g.rotation.y = 0.1;
      }
      b.g.visible = on2; if (on2) rowBoat(b, t + k);
      b.flag.rotation.y = Math.sin(t * 4 + k) * 0.3;
    });

    // ---- diorama: rot in the rain ----
    DG.visible = t >= T0(5) - 0.1 && t < T0(6);
    const rot = prog(t, T0(5) + 0.4, D(5) - 1.0, ease.inOut), sag = prog(t, T0(5) + 1.4, D(5) - 1.6, ease.in);
    dPlanks.forEach((m, k) => {
      const c = new THREE.Color(dWood).lerp(dRot, clamp(rot * (0.7 + ((k * 5) % 7) / 14)));
      m.material.color.copy(c);
      const mid = 1 - Math.abs(k - 7.5) / 7.5, snap = (k === 7 || k === 8) ? prog(t, T0(5) + D(5) - 0.7, 0.6, ease.in) : 0;
      m.position.y = 2.65 - mid * mid * 0.7 * sag - snap * 3;
      m.rotation.z = (k - 7.5) * -0.03 * sag + snap * (k === 7 ? -1.2 : 1.2);
    });
    dRails.forEach(m => m.material.color.copy(new THREE.Color(dWood).lerp(dRot, rot)));
    moss.forEach((m, k) => (m.visible = rot > 0.3 + k * 0.04));
    // rain: S5 at the diorama, S6 over the main bridge until the roof is done
    if (t >= T0(5) && t < T0(6)) { rainC.set(DX, 0, DZ); updRain(t, true); }
    else if (t >= T0(6) && t < T0(7)) { const p = pt(LTOT * clamp((t - T0(6)) / D(6))); rainC.set(p.x, 0, p.z); updRain(t, true); }
    else updRain(t, false);

    // ---- painter ----
    const pOn = t >= T0(12) && t < T0(15);
    painter.visible = pOn;
    if (pOn) {
      const b = t < T0(13) ? PB : GB;
      const base = b.grp.localToWorld(V3(-b.bl / 2 + (t < T0(13) ? 1.0 : 0.75), DY, t < T0(13) ? 0.9 : -1.75));
      painter.position.copy(base); painter.rotation.y = b.grp.rotation.y + Math.PI;
      const lean = t >= T0(14) ? prog(t, tFrown, 0.6, ease.out) : 0;
      pBody.rotation.z = -0.12 * lean; pBody.rotation.x = 0;
      pArm.rotation.z = (t < T0(13) ? 0.5 + Math.sin(t * 7) * 0.35 : 0.3 + lean * 0.5 + (t >= tCrown - 0.6 && t < tCrown ? Math.sin(t * 20) * 0.2 : 0));
    }
    visitors.forEach((p, k) => { const vOn = t >= T0(11) && t < T0(13); p.visible = vOn; if (!vOn) return; const s = 26 + k * 7 + (t - T0(11)) * (k % 2 ? 0.9 : -0.6); const q = pt(s); p.position.set(q.x - q.nx * (k % 2 ? 1 : -1), DY, q.z - q.nz * (k % 2 ? 1 : -1)); p.rotation.y = yawOf(q) + (k % 2 ? 0 : Math.PI); });

    // ---- Gus ----
    let gOn = false;
    if (t >= T0(13) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(0.45);
      const land = prog(t, T0(13), 0.7, ease.out);
      const seat = GB.grp.localToWorld(V3(-GB.bl / 2 + 0.62, EY + 0.02, 1.15));
      const hop = t >= tCrown ? Math.abs(Math.sin((t - tCrown) * 9)) * 0.35 * (1 - prog(t, tCrown + 1.4, 0.4)) : 0;
      gus.position.copy(seat).add(V3(0, 2.5 * (1 - land) + hop, 0));
      // faces the panel centre (-z local) turned a little toward the camera (+x local)
      gus.rotation.set(0, GB.grp.rotation.y + Math.PI / 2 + 0.55, 0);
      const painting = t >= T0(13) + 0.9 && t < T0(13) + 3.5;
      gBrush.visible = t < T0(14) + 0.2;
      gBrush.rotation.z = painting ? Math.sin(t * 16) * 0.5 : 0.2; gBrush.rotation.y = painting ? Math.sin(t * 11) * 0.4 : 0;
      gus.userData.flap(t, land < 0.98 || hop > 0.02);
    } else if (t >= T0(19) - 0.05) {
      gOn = true; gus.scale.setScalar(0.68); gBrush.visible = false;
      const k = prog(t, T0(19) - 0.05, 0.6, ease.out), s = gusRail(), p = GF.p;
      gus.position.set(s.x + p.nx * 2.5 * (1 - k), s.y + 1.6 * (1 - k), s.z + p.nz * 2.5 * (1 - k));
      // three-quarter view toward the lake-side camera
      gus.rotation.set(0, Math.atan2(p.hx, p.hz) - 0.6 + Math.sin(t * 3) * 0.12 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    // interior fill light for the inside shots
    const inside = t >= T0(11) && t < T0(15);
    ilight.intensity = inside ? 60 : 0;
  });
  const CUTDIR = (() => { const x = 0.55, z = -0.83; return { x, z }; })();

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const bp = (s, off, y) => { const p = pt(s); return [p.x + p.nx * off, y, p.z + p.nz * off]; };
  // S0 hook: skim low past the row of bare posts toward the town
  dir.follow(0, (t, u) => { const x = 64 - 22 * t; return { pos: [x, 1.25 + 0.15 * Math.sin(t * 3), ZS + 0.3 * Math.sin(t * 1.3)], look: [x - 20, 1.9, ZS + lerp(2.5, -1.5, u)] }; });
  // S1: planks roll out across; camera chases the front
  dir.follow(T0(1), (t, u) => { const f = -QX + 2 * QX * prog(t, T0(1) + 0.15, D(1) - 0.3, ease.linear); return { pos: [Math.max(f - 10, -76), 6.5 + 2 * u, ZS - 11], look: [Math.max(f + 3, -66), DY, ZS] }; });
  // S2: behind the raider boats, rowing toward the river mouth
  dir.follow(T0(2), (t, u) => { const z = Math.min(-150 + (t - T0(2)) * 15, -48); const cz = z + lerp(-27, -9, u); return { pos: [lerp(-1, 1.5, u), lerp(5.5, 3.2, u), cz], look: [lerp(-2, 3, u), 0.6, cz + 22] }; });
  // S3: from the town side, walls rise on the straight bridge, boats beyond turn back
  dir.follow(T0(3), (t, u) => ({ pos: [lerp(-22, 12, u), lerp(5.2, 6.4, u), ZS + 9.5], look: [lerp(-6, 22, u), DY + 0.5, ZS - 12] }));
  // S4: high oblique, the straight bridge sinks and the slanted one appears
  dir.follow(T0(4), (t, u) => ({ pos: [lerp(-165, -100, u), lerp(88, 40, u), lerp(140, 84, u)], look: [lerp(-14, 22, u), 0, lerp(12, -6, u)] }));
  // S5: open plank bridge rotting in the rain
  dir.follow(T0(5), (t, u) => { const a = 1.5 - 2.0 * u, r = lerp(9.5, 6.5, u); return { pos: [DX + Math.sin(a) * r, lerp(4.8, 3.4, u), DZ + Math.cos(a) * r], look: [DX, 2.4, DZ] }; });
  // S6: the roof sweeps along; camera runs beside the front on the lake side
  dir.follow(T0(6), (t, u) => { const f = LTOT * clamp(0.3 / D(6) + (t - T0(6) - 0.3) / 3.2 * 0.98); return { pos: bp(clamp(f - 10, 22, LTOT), 24, 12.5), look: bp(clamp(f + 6, 36, LTOT + 10), 0, 4.5) }; });
  // S7: fly the length of the roof
  dir.follow(T0(7), (t, u) => { const s = lerp(18, 165, u); return { pos: bp(s, -10, lerp(9.5, 7.5, u)), look: bp(s + 20, 0, 5.2) }; });
  // S8: the tower rises out of the river; camera tilts up its height
  dir.follow(T0(8), (t, u) => { const a = 2.55 - 0.5 * u, r = lerp(30, 24, u); return { pos: [TW.x + Math.sin(a) * r, lerp(2.5, 9, u), TW.z + Math.cos(a) * r], look: [TW.x, lerp(4, 20, smooth(0.15, 0.9, u)), TW.z] }; });
  // S9: lookout: rise up beside the tower, lake and boats below
  dir.follow(T0(9), (t, u) => { const a = 1.85 + 0.9 * u, r = lerp(44, 36, u); return { pos: [TW.x + Math.sin(a) * r, lerp(10, 22, u), TW.z + Math.cos(a) * r], look: [TW.x, lerp(15, 18, u), TW.z] }; });
  // S10: cutaway, camera sinks from the treasury to the prison
  dir.follow(T0(10), (t, u) => { const k = smooth(0, 1, u), y = lerp(23.5, 10.5, k); const a = Math.atan2(CUTDIR.x, CUTDIR.z) + 0.25 - 0.4 * u; return { pos: [TW.x + Math.sin(a) * 13, y + 2.2, TW.z + Math.cos(a) * 13], look: [TW.x, y - 0.6, TW.z] }; });
  // S11-S12: inside the bridge, gliding along under the paintings
  dir.follow(T0(11), (t, u) => { const tt = (t - T0(11)) / (T0(13) - T0(11)); const s = lerp(18, PB.s0 - 9, tt); return { pos: bp(s, 0.6 * Math.sin(tt * 3), DY + 1.55), look: bp(s + 10, -0.3, EY + 0.6 + 0.4 * tt) }; });
  // S13-S14: Gus paints himself into the panel
  dir.follow(T0(13), (t, u) => {
    const tt = (t - T0(13)) / (T0(15) - T0(13)), b = GB;
    const c = panelPt(b, 0.5, 0.25);
    const a = lerp(0.35, 0.05, smooth(0, 0.55, tt)) - 0.75 * smooth(0.55, 1, tt), r = lerp(3.9, 3.0, tt);
    const p = b.grp.localToWorld(V3(-b.bl / 2 + 0.36 + Math.cos(a) * r, EY - 0.6 + 0.3 * tt + 0.08 * Math.sin(t * 2), Math.sin(a) * r + 0.3));
    return { pos: [p.x, p.y, p.z], look: [c.x, c.y - 0.55, c.z] };
  });
  // S15: fire from the river, lake side
  dir.follow(T0(15), (t, u) => { const s = lerp(bays[FC].s - 30, bays[FC].s + 6, u); return { pos: bp(s, -30, lerp(9, 12, u)), look: bp(bays[FC].s, 0, 6) }; });
  // S16: rebuild, closer along the roof, people return
  dir.follow(T0(16), (t, u) => { const s = lerp(bays[FC].s + 18, bays[FC].s - 14, u); return { pos: bp(s, -14, lerp(10.5, 8, u)), look: bp(bays[FC].s + lerp(4, -4, u), 0, 6) }; });
  // S17-S18: golden orbit around the tower and the bend, title
  dir.follow(T0(17), (t, u) => { const a = lerp(-2.75, -1.15, u), r = lerp(64, 50, u); return { pos: [B.x + Math.sin(a) * r, lerp(19, 10, u), B.z + Math.cos(a) * r], look: [B.x, lerp(12, 11, u), B.z] }; });
  // S19: Gus on the rail; camera moves in from the water
  dir.follow(T0(19), (t, u) => { const g = gusRail(), p = GF.p, d = lerp(6.3, 4.9, u), al = lerp(-3.4, 0.2, u);
    return { pos: [g.x + p.nx * d + p.hx * al, g.y + 1.0, g.z + p.nz * d + p.hz * al], look: [g.x + p.hx * 0.2, g.y + 2.1, g.z + p.hz * 0.2] }; });

  dir.punch([t20, t100, t200, T0(8) + 2.0, t35, tPris, t17, tHund, tCrown, t1993, t1994, T0(18) + 0.2].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + bubbles after the camera is placed
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    const bub = (b, w, t0, t1, dx, sy, frac) => { if (t >= t0 && t < t1) { const q = screenOf(w, cam); placeHud(b, cam, clamp(q.sx + dx, -0.85, 0.3), sy, frac, prog(t, t0, 0.4, ease.back)); } else b.visible = false; };
    bub(bGus, gus.position.clone().add(V3(0, 0.6, 0)), T0(13) + 2.6, T0(14), -0.2, SY(0.3), 0.11);
    bub(bPaint, painter.position.clone().add(V3(0, 3.8, 0)), tFrown + 0.1, tCrown - 0.1, -0.35, SY(0.3), 0.11);
    if (t >= T0(19) + 0.5) { const q = screenOf(gus.position.clone().add(V3(0, 0.75, 0)), cam); placeHud(bNext, cam, clamp(q.sx + 0.2, -0.6, 0.45), clamp(q.sy, SY(0.66), SY(0.585)), 0.09, prog(t, T0(19) + 0.5, 0.4, ease.back)); }
    else bNext.visible = false;
    // interior light rides with the camera
    ilight.position.copy(cam.position).add(V3(0, 0.6, 0));
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.2, type: 'thud' }, { t: T0(5) + D(5) - 0.4, type: 'thud' }, { t: T0(8) + 0.4, type: 'whoosh' }, { t: tCrown, type: 'ding' }, { t: T0(19) + 0.5, type: 'pop' });
  bays.forEach(b => { if (b.i % 6 === 0) sfx.push({ t: T0(6) + 0.3 + (b.s / LTOT) * 3.2, type: 'pop' }); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`chapel: bays ${NB}, L ${LTOT.toFixed(1)}, GB ${GB.i}, PB ${PB.i}, FC ${FC}, GF ${GF.i}, houses ${walls.length}, windows ${wins.length}`);
  return { director: dir, update, sfx };
}

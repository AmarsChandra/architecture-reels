// Brooklyn Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 2 m. Bridge along X (Manhattan -X, Brooklyn +X), East River along Z.
import { XT, XA, SHORE, TH, SAD, DY, DW, CZ, LAND, cableY, towerGeo, archGeo, waterWithNotch, rippleTexture, chop,
  withFollow, rodInst, setRodInst, tallShip, ferry, carriage, elephant, bandGuard, hud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, renderer, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  renderer.localClippingEnabled = true;
  scene.fog.near = 360; scene.fog.far = 1500;
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- overlays registry ----------------
  const labels = [];   // {s, home: () => Vector3 | null (hud), hudArgs}
  const L = (text, home, h, o) => { const s = kit.label(scene, text, [0, 0, 0], h, o); s.visible = false; labels.push({ s, home }); return s; };
  const B = (text, home, h) => { const s = kit.bubble(scene, text, [0, 0, 0], h); s.visible = false; labels.push({ s, home }); return s; };

  // ---------------- world: river, shores, city ----------------
  const NOTCH = [-146, -97, 0, 300];                     // riverbed cutaway in front of the Manhattan tower
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1, map: rippleTexture() });
  waterWithNotch(scene, waterMat, NOTCH);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(NOTCH[1] - NOTCH[0], NOTCH[3] - NOTCH[2]), waterMat);
  patch.rotation.x = -Math.PI / 2; patch.position.set((NOTCH[0] + NOTCH[1]) / 2, -0.6, (NOTCH[2] + NOTCH[3]) / 2); patch.receiveShadow = true; scene.add(patch);
  const sea = chop(scene, 0x67acd0, 170, 52); sea.position.y = -0.45;

  for (const sx of [-1, 1]) {
    kit.box(scene, [800, 12, 1800], sx < 0 ? 0xd9cfbb : 0xd4cab5, [sx * (SHORE + 400), LAND - 12, 0]);
    kit.box(scene, [1.2, 2.6, 1800], 0x9a8f80, [sx * (SHORE + 0.6), -1.1, 0]);          // stone bulkhead
  }
  const rC = rng(18);
  for (const sx of [-1, 1]) for (const [z0, z1] of [[-320, -18], [18, 320]]) {
    const c = kit.city(scene, sx < 0 ? [-470, z0, -168, z1] : [168, z0, 470, z1], { seed: sx < 0 ? 31 + z0 : 57 + z0, minH: 5, maxH: 22, cell: 16, fill: 0.82 });
    c.position.y = LAND;
  }
  // church spires (1870s skyline)
  for (const [x, z, h] of [[-205, -70, 34], [-260, 60, 30], [220, -90, 30], [250, 70, 26]]) {
    kit.box(scene, [7, h * 0.55, 7], 0xb8a58e, [x, LAND, z]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(3.6, h * 0.5, 4), kit.mat(0x6f7c86)); sp.position.set(x, LAND + h * 0.55 + h * 0.25, z); sp.rotation.y = Math.PI / 4; sp.castShadow = true; scene.add(sp);
  }
  // wharves + warehouses
  for (const [sx, z] of [[-1, -45], [-1, -110], [-1, -170], [1, -60], [1, 40], [1, 110], [1, -140]]) {
    kit.box(scene, [22, 1.0, 8], 0x8a6a4a, [sx * (SHORE - 10), 0.2, z]);
    kit.box(scene, [16, 7, 14], 0xb5654a, [sx * (SHORE + 14), LAND, z + 10]);
  }
  const wharfCrowd = kit.crowd(scene, 30, [-158, -50, -142, -40], 1.2, 9); wharfCrowd.forEach(p => p.scale.setScalar(0.5));
  const bkCrowd = kit.crowd(scene, 24, [142, 35, 158, 45], 1.2, 4); bkCrowd.forEach(p => p.scale.setScalar(0.5));
  const rT = rng(4);
  for (let n = 0; n < 50; n++) { const sx = n % 2 ? 1 : -1; kit.tree(scene, [sx * (158 + rT() * 8), LAND, -300 + rT() * 600], 0.8 + rT() * 0.5); }

  // boats
  const shipA = tallShip(kit, scene), shipB = tallShip(kit, scene, 0x2f4f6f), shipC = tallShip(kit, scene, 0x6b3b2b), shipD = tallShip(kit, scene, 0x3d3d3d);
  [shipA, shipB, shipC, shipD].forEach(s => (s.rotation.y = Math.PI / 2));        // bows toward -z
  shipC.rotation.y = -Math.PI / 2;
  const captain = kit.person(shipB, [-9, 0.6, 0], 0.5);
  const fer1 = ferry(kit, scene), fer2 = ferry(kit, scene, 10);
  const gulls = [];
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.26, 0.3], 0xffffff, [0, 0, 0], { center: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.14; g.add(pv); kit.box(pv, [0.4, 0.05, 1.1], 0xe9edf0, [0, 0, s * 0.55], { center: true }); pv.userData.s = s; return pv; });
    gulls.push({ g, wings, r: 5 + (n % 5) * 1.8, h: 12 + (n % 4) * 1.6, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 });
  }

  // ---------------- naive viaduct (S1-S4) ----------------
  const aGeo = archGeo(), aMat = kit.mat(0xc4b8a2);
  const arches = [];
  for (let i = 0; i < 15; i++) { const m = new THREE.Mesh(aGeo, aMat); m.castShadow = m.receiveShadow = true; m.position.set(-140 + i * 20, 0, 0); m.visible = false; scene.add(m); arches.push(m); }
  const lblX = L('X', () => V3(0, 15, 9), 9, { color: '#ff4a2e', stroke: '#ffffff' });
  const bubMasts = B('My masts!', () => { const p = shipB.position; return V3(p.x + 1.5, 5.5, p.z + 9); }, 2.6);

  // ---------------- ghost span (S4-S9) ----------------
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffb48a, transparent: true, opacity: 0.6, depthWrite: false, emissive: 0xff8a50, emissiveIntensity: 0.25 });
  const ghostDeck = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 2 * DW), ghostMat); scene.add(ghostDeck); ghostDeck.visible = false;
  const ghostTowers = [-1, 1].map(sx => { const m = new THREE.Mesh(new THREE.BoxGeometry(9, TH + 1, 22), ghostMat); m.position.set(sx * XT, (TH + 1) / 2 - 0.6, 0); m.visible = false; scene.add(m); return m; });
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimRod = kit.rod(scene, [30, -0.4, 9], [30, DY - 0.6, 9], 0.25, 0, { material: dimMat });
  const dimTicks = [kit.box(scene, [3, 0.3, 0.3], 0, [30, -0.5, 9], { material: dimMat }), kit.box(scene, [3, 0.3, 0.3], 0, [30, DY - 0.75, 9], { material: dimMat })];
  const spanRod = kit.rod(scene, [-XT, DY + 3, 0], [XT, DY + 3, 0], 0.3, 0, { material: dimMat });
  [dimRod, ...dimTicks, spanRod].forEach(o => (o.visible = false));
  const lbl1600 = L('≈ 1,600 FT', () => V3(0, DY + 15, 0), 15);
  const lbl135 = L('135 FT', () => V3(30, 4.5, 11), 4);

  // ---------------- riverbed cutaway (S5-S9) ----------------
  const MX = -XT, CXH = 7.75, CZH = 12.75, CH = 4.7;    // caisson half-sizes and height (≈ 31 x 51 m, 9.4 m)
  const cut = new THREE.Group(); scene.add(cut);
  const LAY = [
    { y0: -5, y1: -0.6, c: 0x4f93bd, water: true },
    { y0: -10.5, y1: -5, c: 0x6e5236, name: 'mud' },
    { y0: -15, y1: -10.5, c: 0xd6bd84, name: 'sand' },
    { y0: -24, y1: -15, c: 0x85807a },
  ];
  const speck = (base, cols, n, seed, rep = [6, 1], lines = 0) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < lines; k++) { g.fillStyle = cols[k % cols.length]; g.fillRect(0, (k + 0.5) * 256 / lines, 256, 3 + r() * 3); }
    for (let k = 0; k < n; k++) { g.fillStyle = cols[k % cols.length]; g.beginPath(); g.ellipse(r() * 256, r() * 256, 2 + r() * 9, 1.5 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
  };
  const layMat = {
    [0x6e5236]: new THREE.MeshStandardMaterial({ map: speck('#6e5236', ['#4e3a25', '#8a6a48', '#3e2e1e'], 260, 3, [6, 1], 5), roughness: 0.95 }),
    [0xd6bd84]: new THREE.MeshStandardMaterial({ map: speck('#d6bd84', ['#b89c62', '#efdcae', '#9c8150'], 420, 5, [6, 1]), roughness: 0.95 }),
    [0x85807a]: new THREE.MeshStandardMaterial({ map: speck('#85807a', ['#6a655f', '#a09a93', '#5a5550'], 140, 7, [4, 1], 3), roughness: 0.95 }),
  };
  const wMat = new THREE.MeshStandardMaterial({ color: 0x4f93bd, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.3 });
  const colFill = [];
  const [nx0, nx1] = NOTCH, cx0 = MX - CXH, cx1 = MX + CXH;
  const bx = (g, x0, x1, y0, y1, z0, z1, col, mat) => kit.box(g, [x1 - x0, y1 - y0, z1 - z0], col, [(x0 + x1) / 2, y0, (z0 + z1) / 2], { material: mat || layMat[col] || kit.mat(col) });
  for (const l of LAY) {
    if (l.water) { bx(cut, nx0, nx1, l.y0, l.y1, -40, 0, 0, wMat).castShadow = false; continue; }
    bx(cut, nx0, cx0, l.y0, l.y1, -40, 0, l.c); bx(cut, cx1, nx1, l.y0, l.y1, -40, 0, l.c); bx(cut, cx0, cx1, l.y0, l.y1, -40, -CZH, l.c);
    if (l.name) { const m = bx(cut, cx0 + 0.05, cx1 - 0.05, l.y0, l.y1, -CZH + 0.05, -0.02, l.c); m.userData.l = l; colFill.push(m); }
    else bx(cut, cx0, cx1, l.y0, l.y1, -CZH, 0, l.c);
    for (const x of [nx0 - 1, nx1]) bx(cut, x, x + 1, l.y0, l.y1, 0, 90, l.c);       // notch side walls
  }
  for (const x of [nx0 - 1, nx1]) bx(cut, x, x + 1, -5, -0.6, 0, 90, 0x4f93bd);
  bx(cut, nx0 - 1, nx1 + 1, -25, -24, -40, 90, 0x6d6862);
  // the caisson: timber box, clipped in front (z > 0) below the waterline so we can see inside
  const clip = [new THREE.Plane(V3(0, 0, -1), 0), new THREE.Plane(V3(0, 1, 0), 0.6)];
  const cMat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, clippingPlanes: clip, clipIntersection: true, side: THREE.DoubleSide, ...extra });
  const plank = speck('#9b6a3f', ['#6e4a2a', '#b88a5c'], 60, 9, [3, 1], 8);
  const timber = cMat(0xffffff, { map: plank }), timberDark = cMat(0x7a5232, { map: plank });
  const caisson = new THREE.Group(); scene.add(caisson);
  const cBody = new THREE.Group(); cBody.position.y = -CH / 2; caisson.add(cBody);
  kit.box(cBody, [2 * CXH, CH - 1.6, 2 * CZH], 0, [0, 1.6, 0], { material: timber });
  for (const [w, d, x, z] of [[2 * CXH, 1.0, 0, CZH - 0.5], [2 * CXH, 1.0, 0, -CZH + 0.5], [1.0, 2 * CZH, CXH - 0.5, 0], [1.0, 2 * CZH, -CXH + 0.5, 0]]) kit.box(cBody, [w, 1.6, d], 0, [x, 0, z], { material: timberDark });
  for (let k = 0; k < 6; k++) kit.box(cBody, [2 * CXH + 0.1, 0.12, 2 * CZH + 0.1], 0, [0, 1.9 + k * 0.5, 0], { material: timberDark });
  const lamps = [];
  for (const [x, z] of [[-4, -4], [4, -4], [0, -9]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb340, emissiveIntensity: 2 })); m.position.set(x, 1.3, z); cBody.add(m); lamps.push(m); }
  const lampL = new THREE.PointLight(0xffc77a, 60, 30, 1.2); lampL.position.set(0, 1.0, -4); cBody.add(lampL);
  const concrete = kit.box(cBody, [2 * CXH - 2, 1.55, 2 * CZH - 2], 0, [0, 0.02, 0], { material: cMat(0xa9a59f) }); concrete.visible = false;
  const workers = [];
  for (let n = 0; n < 9; n++) { const p = kit.person(scene, [0, 0, 0], 0.42); p.userData.off = [(n % 3 - 1) * 4.2 + (n % 2) * 0.8, -2.5 - Math.floor(n / 3) * 3.2]; workers.push(p); }
  const shovels = workers.map(w => kit.rod(w, [0.25, 0.9, 0], [0.9, 0.05, 0], 0.06, 0x5a4632));
  const shafts = [-3.5, 3.5].map(dx => kit.rod(scene, [MX + dx, 0, -6], [MX + dx, 1, -6], 0.55, 0x55595e));
  const airlocks = [-3.5, 3.5].map(dx => kit.box(scene, [1.8, 1.6, 1.8], 0x44484d, [MX + dx, 0, -6]));
  const bubbles = [];
  const bubM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (n % 3) * 0.08, 8, 6), bubM); m.userData.p = [(n % 2 ? 1 : -1) * (CXH + 0.3 + (n % 4) * 0.25), -1 - (n % 7) * 1.2, -1 - (n * 1.7) % 10, n * 0.37]; scene.add(m); bubbles.push(m); }
  const ruler = new THREE.Group(); scene.add(ruler);
  kit.box(ruler, [0.35, 12, 0.35], 0xffffff, [-108.5, -12, 1]);
  for (let k = 0; k <= 12; k += 2) kit.box(ruler, [k % 4 ? 0.9 : 1.6, 0.18, 0.3], 0xffffff, [-108.5 - 0.4, -k, 1]);
  ruler.children.forEach(m => (m.castShadow = false));
  const marker = kit.box(scene, [3, 0.3, 0.3], 0, [-108.5, 0, 1], { material: dimMat }); marker.castShadow = false;
  const lblMud = L('SOFT MUD', () => V3(-136, -8.2, 1.5), 3.2);
  const lbl78 = L('78 FT', () => V3(-104, marker.position.y - 1.2, 2), 2.6);
  // crane that lowers the caisson
  const cr = kit.crane(scene, [-158, 20], 34, 46); cr.group.position.y = LAND;

  // ---------------- towers ----------------
  const tGeo = towerGeo(-7.3); tGeo.translate(0, 7.3, 0);
  const TOWER_H = TH + 7.3;
  const graniteClip = cMat(0xd2c4ab, { side: THREE.FrontSide }), granite = kit.mat(0xd2c4ab);
  const towerPlane = new THREE.Plane(V3(0, -1, 0), 1000);
  const tMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, clippingPlanes: [towerPlane], side: THREE.DoubleSide });
  const towers = [-1, 1].map(sx => {
    const g = new THREE.Group(); g.position.set(sx * XT, -7.3, 0); scene.add(g);
    const m = new THREE.Mesh(tGeo, tMat(0xd2c4ab)); m.castShadow = m.receiveShadow = true; g.add(m);
    const top = new THREE.Group(); top.position.y = TOWER_H; g.add(top);
    kit.box(top, [10.6, 1.2, 22.4], 0, [0, 0, 0], { material: tMat(0xc7b89d) });
    for (const z of CZ) kit.box(top, [3.2, 1.0, 1.4], 0, [0, 1.2, z], { material: tMat(0x6d6a66) });
    for (const y of [DY - 1.2 + 7.3, 24 + 7.3]) kit.box(g, [9.8, 0.7, 23], 0, [0, y, 0], { material: tMat(0xc0b196) });
    const cap = kit.box(scene, [10.2, 0.8, 22.8], 0xb9aa90, [sx * XT, 0, 0]);
    g.userData = { top, mesh: m, cap }; g.visible = false; return g;
  });

  const courses = [];
  for (let k = 0; k < 6; k++) { const m = kit.box(scene, [9.6 - k * 0.1, 1.1, 22.2 - k * 0.1], 0, [MX, 0, 0], { material: graniteClip }); m.geometry.translate(0, 0.55, 0); courses.push(m); }

  // ---------------- cables (S11-S12) ----------------
  const cableMat = kit.mat(0x8c7d66, { roughness: 0.6 });
  const ropeMat = kit.mat(0x2b2b2b);
  const cablePts = z => { const pts = []; for (let x = -XA; x <= XA + 0.01; x += 4) pts.push(V3(x, cableY(x), z)); return new THREE.CatmullRomCurve3(pts); };
  const RAD = [0.1, 0.18, 0.28, 0.38];
  const cables = CZ.map(z => {
    const curve = cablePts(z);
    const tubes = RAD.map(r => { const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, r, 8), cableMat); m.castShadow = true; m.visible = false; scene.add(m); return m; });
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.05, 4), ropeMat); rope.position.y = 1.1; rope.visible = false; scene.add(rope);
    return { z, tubes, rope };
  });
  const wheels = CZ.map((z, i) => {
    const g = new THREE.Group(); scene.add(g);
    const w = new THREE.Group(); g.add(w);
    w.add(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.14, 6, 18), kit.mat(0xe8402f)));
    for (let k = 0; k < 3; k++) { const s = kit.box(w, [2, 0.12, 0.12], 0x333333, [0, 0, 0], { center: true }); s.rotation.z = k * Math.PI / 3; }
    kit.box(g, [0.25, 1.4, 0.25], 0x333333, [0, -1.6, 0]);
    g.userData.w = w; g.visible = false; return g;
  });
  const wheelX = (i, t) => { const k = clamp((t - T0(11)) / (T1(12) - T0(11))); return lerp(XT + 6 + i * 14, -XT - 30 + i * 14, k); };

  // ---------------- cable cross-section callout (S13) ----------------
  const CO = V3(-XT + 20, 34, 20);
  const callout = new THREE.Group(); callout.position.copy(CO); scene.add(callout);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 3, 40), kit.mat(0x34383d)); disc.rotation.x = Math.PI / 2; disc.position.z = -1.6; callout.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.95, 0.22, 8, 48), kit.mat(0x8c7d66)); callout.add(ring);
  const NW = 5282, wireGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.3, 6); wireGeo.rotateX(Math.PI / 2);
  const wires = new THREE.InstancedMesh(wireGeo, new THREE.MeshStandardMaterial({ color: 0xe6ebf0, metalness: 0.4, roughness: 0.35 }), NW); callout.add(wires);
  {
    const strands = [[0, 0]]; for (let k = 0; k < 6; k++) strands.push([Math.cos(k * Math.PI / 3) * 1.84, Math.sin(k * Math.PI / 3) * 1.84]);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, r = k % 2 ? 3.19 : 3.68; strands.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const o = new THREE.Object3D(); let n = 0;
    strands.forEach(([sx, sy]) => { for (let k = 0; k < 278 && n < NW; k++, n++) { const r = 0.86 * Math.sqrt((k + 0.5) / 278), a = k * 2.39996; o.position.set(sx + Math.cos(a) * r, sy + Math.sin(a) * r, 0.02); o.updateMatrix(); wires.setMatrixAt(n, o.matrix); } });
    wires.count = 0;
  }
  callout.visible = false;
  const lblWires = L('5,000+ WIRES', () => CO.clone().add(V3(0, 6.3, 0)), 2.0);

  // ---------------- deck (S14+) ----------------
  const deck = new THREE.Group(); scene.add(deck); deck.visible = false;
  const NSEG = 40, SW = 2 * XT / NSEG;
  const segs = [];
  const roadMat = kit.mat(0x8e8576), girderMat = kit.mat(0x6f6a63), walkMat = kit.mat(0xb38a5c), railMat = kit.mat(0x3f4246);
  const mkSection = (g, w) => {
    kit.box(g, [w + 0.02, 0.5, 2 * DW], 0, [0, -0.5, 0], { material: roadMat });
    for (const z of [-6.3, -2.0, 2.0, 6.3]) kit.box(g, [w + 0.02, 2.2, 0.3], 0, [0, -2.7, z], { material: girderMat });
    kit.box(g, [w + 0.02, 0.3, 3.4], 0, [0, 1.2, 0], { material: walkMat });
    for (const z of [-1.7, 1.7]) kit.box(g, [w + 0.02, 0.5, 0.1], 0, [0, 1.6, z], { material: railMat });
    for (const z of [-6.45, 6.45]) kit.box(g, [w + 0.02, 0.7, 0.12], 0, [0, 0, z], { material: railMat });
  };
  for (let i = 0; i < NSEG; i++) {
    const g = new THREE.Group(); const xc = -XT + (i + 0.5) * SW; g.position.set(xc, DY, 0); deck.add(g);
    mkSection(g, SW);
    for (const z of [-6.3, 6.3]) kit.rod(g, [-SW / 2, -2.7, z + Math.sign(z) * 0.2], [SW / 2, -0.5, z + Math.sign(z) * 0.2], 0.1, 0x55524d).rotation.x = 0;
    kit.box(g, [0.25, 0.25, 0.25], 0x2a2a2a, [0, 1.35, 0]);
    if (i % 3 === 0) { kit.box(g, [0.12, 2.0, 0.12], 0x2a2a2a, [0, 1.35, 1.5]); kit.box(g, [0.4, 0.4, 0.4], 0xffe2a0, [0, 3.3, 1.5]); }
    segs.push({ g, xc });
  }
  for (const sx of [-1, 1]) {                                   // side spans + over the anchorage (static)
    const x0 = XT, x1 = XA + 30, g = new THREE.Group(); g.position.set(sx * (x0 + x1) / 2, DY, 0); deck.add(g); mkSection(g, x1 - x0);
    for (let x = x0 + 4; x < XA; x += 8) for (const z of [-6.3, 6.3]) kit.rod(deck, [sx * x, DY - 2.7, z + Math.sign(z) * 0.2], [sx * (x + 8), DY - 0.5, z + Math.sign(z) * 0.2], 0.1, 0x55524d);
    // anchorage + approach
    kit.box(scene, [30, DY - LAND - 0.8, 32], 0xcbbd9f, [sx * (XA + 15), LAND, 0]);
    kit.box(scene, [31, 1.2, 33], 0xbfae8e, [sx * (XA + 15), DY - 2.2, 0]);
    for (let k = 0; k < 4; k++) kit.box(scene, [2, 7, 0.4], 0xb5a587, [sx * (XA + 4 + k * 7), LAND + 3, 16.1]);
    const ramp = kit.box(scene, [110, 2.6, 2 * DW], 0xb5a587, [sx * (XA + 30 + 53), LAND + (DY - LAND) / 2 - 2.6, 0]);
    ramp.rotation.z = -sx * Math.atan2(DY - LAND, 106);
  }
  // suspenders + stays (instanced, updated while the deck moves)
  const hangMat = kit.mat(0x7a6d5a);
  const hangX = []; for (let x = -XA + 6; x <= XA - 6; x += 4) if (Math.abs(Math.abs(x) - XT) > 3) hangX.push(x);
  const hangers = rodInst(scene, hangX.length * 4, 0.07, hangMat); hangers.visible = false;
  const stayList = [];
  for (const sx of [-1, 1]) for (const side of [-1, 1]) for (const z of CZ) for (let j = 1; j <= 14; j++) stayList.push({ sx, side, z, j, x: sx * XT + side * sx * (4 + j * 4.8) });
  const stays = rodInst(scene, stayList.length, 0.09, kit.mat(0x6e6252)); stays.visible = false;
  let A = 0;
  const bounceAt = x => Math.abs(x) >= XT ? 0 : A * 1.4 * Math.sin(Math.PI * (x + XT) / (2 * XT));
  const twistAt = x => Math.abs(x) >= XT ? 0 : A * 0.1 * Math.sin(2 * Math.PI * (x + XT) / (2 * XT));
  let tNow = 0;
  const deckY = (x, z) => DY + bounceAt(x) * Math.sin(tNow * 3.2) - z * Math.sin(twistAt(x) * Math.sin(tNow * 2.6 + 0.5));
  const updateRods = (stayK) => {
    let n = 0;
    for (const z of CZ) for (const x of hangX) setRodInst(hangers, n++, V3(x, deckY(x, z) + 0.6, z), V3(x, cableY(x), z));
    hangers.instanceMatrix.needsUpdate = true;
    stayList.forEach((s, i) => setRodInst(stays, i, V3(s.sx * XT + s.side * s.sx * 2, SAD - 1.4, s.z), V3(s.x, deckY(s.x, s.z) + 0.6, s.z), stayK(s)));
    stays.instanceMatrix.needsUpdate = true;
  };
  updateRods(() => 1);
  const wind = [];
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [0.15, 0.15, 9 + (n % 3) * 4], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.userData.p = [-XT + 10 + ((n * 37) % 120), DY - 4 + (n % 7) * 2.2, n * 0.61]; m.visible = false; wind.push(m); }
  const lblStays = L('DIAGONAL STAYS', () => V3(XT - 6, SAD + 5, 0), 3.6);

  // traffic + promenade walkers
  const carts = [];
  for (let n = 0; n < 16; n++) { const c = carriage(kit, scene, [0x3a3f47, 0x6b3b2b, 0x2f4f6f, 0x1e1e1e][n % 4]); carts.push({ c, dir: n % 2 ? 1 : -1, x0: (n * 61) % (2 * XA), z: n % 2 ? -4.2 : 4.2 }); }
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 0.5), dir: n % 2 ? 1 : -1, x0: (n * 47) % (2 * XA), z: (n % 3 - 1) * 0.9 });
  // elephants (S18)
  const herd = [];
  for (let n = 0; n < 21; n++) { const e = elephant(kit, scene, n === 20 ? 1.25 : 1); e.visible = false; herd.push(e); }
  const fans = [];
  for (let n = 0; n < 60; n++) { const p = kit.person(scene, [0, 0, 0], 0.5); p.userData.pos = [-70 + (n % 30) * 4.5 + (n % 2), n < 30 ? -6.0 : 0.6]; p.visible = false; fans.push(p); }
  const lbl21 = L('21 ELEPHANTS', null, 1);

  // Gus + finale overlays
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const bubExit = B('Exit?', () => gus.position.clone().add(V3(0.5, 2.0, 0)), 2.2);
  const title = L('BROOKLYN BRIDGE', null, 1), sub = L('New York · 1883', null, 1);
  const bubNext = B('Next?', () => gus.position.clone().add(V3(0.4, 2.1, 0)), 1.6);

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const shipPath = {
    A: t => V3(40, 0, 100 - 5 * t),
    B: t => { let z = 200 - 4 * t; if (t >= T0(2) - 3) z = lerp(95, 30, prog(t, T0(2) - 3, T0(3) + 2 - (T0(2) - 3), ease.out)); if (t >= T0(4) + 1.2) z = 30 - 7 * (t - T0(4) - 1.2); return V3(0, 0, z); },
    C: t => V3(-75, 0, 40 + 4 * t),
    D: t => V3(90, 0, -40 - 4 * t),
  };
  const caisBottom = t => {
    if (t < T0(7) + 1.5) return 9 - CH / 2;
    if (t < T0(8)) return lerp(9 - CH / 2, -5, prog(t, T0(7) + 1.5, T1(7) - T0(7) - 1.5));
    if (t < T0(9)) return lerp(-5, -10, prog(t, T0(8) + 0.3, D(8) - 0.3, ease.linear));
    return lerp(-10, -12, prog(t, T0(9), 2.5, ease.out));
  };

  // ---------------- timeline ----------------
  on(t => {
    tNow = t;
    const gold = prog(t, T0(19) - 0.3, 1.6); setGolden(gold);

    // boats
    const pa = shipPath.A(t), pb = shipPath.B(t);
    shipA.position.copy(pa); shipB.position.copy(pb); shipC.position.copy(shipPath.C(t)); shipD.position.copy(shipPath.D(t));
    [shipA, shipB, shipC, shipD].forEach((s, n) => { s.rotation.z = Math.sin(t * 1.3 + n) * 0.025; s.position.y = Math.sin(t * 1.7 + n) * 0.15; s.userData.flag.scale.x = 0.8 + 0.2 * Math.sin(t * 9 + n); });
    const f1 = ((t * 7) % 560), f2 = ((t * 6 + 200) % 560);
    fer1.position.set(f1 < 280 ? -140 + f1 : 140 - (f1 - 280), 0, 52); fer1.rotation.y = f1 < 280 ? 0 : Math.PI;
    fer2.position.set(f2 < 280 ? 140 - f2 : -140 + (f2 - 280), 0, -60); fer2.rotation.y = f2 < 280 ? Math.PI : 0;
    [fer1, fer2].forEach(f => f.userData.pax.forEach((p, n) => (p.position.y = 3.0 + Math.abs(Math.sin(t * 6 + n)) * 0.1)));
    gulls.forEach(g => { const a = t * g.w + g.ph, c = shipA.position; g.g.position.set(c.x + Math.cos(a) * g.r, g.h + Math.sin(t * 2 + g.ph) * 0.8, c.z - 4 + Math.sin(a) * g.r); g.g.rotation.y = -a - (g.w > 0 ? 0 : Math.PI); g.wings.forEach(w => (w.rotation.x = Math.sin(t * 14 + g.ph) * 0.6 * w.userData.s)); g.g.visible = t < T0(2); });
    [...wharfCrowd, ...bkCrowd].forEach((p, n) => (p.position.y = 1.2 + Math.abs(Math.sin(t * 5 + n)) * 0.08));
    captain.rotation.y = Math.sin(t * 3) * 0.6;

    // water: chop patch follows the camera's view; the notch closes outside the cutaway
    const cutOn = t >= T0(5) && t < T0(10);
    patch.visible = !cutOn; cut.visible = cutOn;
    sea.visible = !cutOn;

    // S1-S4 viaduct
    arches.forEach((m, i) => {
      const t0 = T0(1) + 0.2 + i * (D(1) - 0.8) / 15;
      m.visible = t >= t0 && t < T0(4) + 2.2;
      if (!m.visible) return;
      const up = prog(t, t0, 0.4, ease.back), down = prog(t, T0(4) + 0.3 + i * 0.05, 1.2, ease.in);
      m.scale.y = Math.max(0.01, up); m.position.y = -16 * down;
    });
    vis(lblX, t, T0(3) + 0.5, T0(4)); if (lblX.visible) kit.popScale(lblX, popK(t, T0(3) + 0.5));
    vis(bubMasts, t, T0(3) + 1.2, T0(4)); if (bubMasts.visible) kit.popScale(bubMasts, popK(t, T0(3) + 1.2));

    // S4 ghost span
    const gOn = t >= T0(4) + 0.8 && t < T0(6);
    const gk = prog(t, T0(4) + 0.8, 1.2, ease.out);
    ghostDeck.visible = gOn; ghostDeck.scale.x = Math.max(0.01, gk * (2 * XA)); ghostDeck.position.set(-XA + gk * XA, DY - 0.6, 0);
    ghostTowers.forEach(m => { m.visible = gOn && t >= T0(4) + 1.4 && t < T0(6); m.scale.y = Math.max(0.01, prog(t, T0(4) + 1.4, 0.8, ease.out)); m.position.y = (TH + 1) * m.scale.y / 2 - 0.6; });
    ghostMat.opacity = 0.6;
    const at1600 = W.at(/600/) ?? T0(4) + 1.5, at135 = W.at(/^135/) ?? T0(4) + 3;
    vis(spanRod, t, at1600 - 0.2, T0(6)); if (spanRod.visible) kit.growRod(spanRod, prog(t, at1600 - 0.2, 0.6, ease.out));
    vis(lbl1600, t, at1600, at135 - 0.2); if (lbl1600.visible) kit.popScale(lbl1600, popK(t, at1600));
    vis(dimRod, t, at135 - 0.3, T0(5)); if (dimRod.visible) kit.growRod(dimRod, prog(t, at135 - 0.3, 0.5, ease.out));
    dimTicks.forEach(m => vis(m, t, at135 - 0.3, T0(5)));
    vis(lbl135, t, at135, T0(5)); if (lbl135.visible) kit.popScale(lbl135, popK(t, at135));

    // S5-S9 cutaway + caisson
    vis(lblMud, t, T0(5) + 1.2, T0(6)); if (lblMud.visible) kit.popScale(lblMud, popK(t, T0(5) + 1.2));
    const cb = caisBottom(t);
    caisson.visible = t >= T0(6);
    caisson.position.set(MX, cb + CH / 2, 0);
    caisson.rotation.z = t < T0(7) + 0.2 ? Math.PI : Math.PI * (1 - prog(t, T0(7) + 0.2, 1.2, ease.inOut));
    if (t < T0(7)) caisson.position.y += Math.sin(t * 2.4) * 0.4;
    cr.group.visible = t >= T0(6) && t < T0(8);
    if (cr.group.visible) cr.aim(MX, cb + CH + 0.6 + (t < T0(7) + 1.4 ? 0.4 : 0), 0);
    colFill.forEach(m => { const l = m.userData.l, top = Math.min(l.y1, cb), h = top - l.y0; m.visible = cutOn && h > 0.02; m.scale.y = Math.max(0.001, h / (l.y1 - l.y0)); m.position.y = l.y0 + h / 2; });
    const digOn = t >= T0(8) && t < T1(9) - 1.6;
    workers.forEach((p, n) => { p.visible = digOn; const [ox, oz] = p.userData.off; p.position.set(MX + ox, cb + 0.02 + Math.abs(Math.sin(t * 5 + n)) * 0.12, oz); p.rotation.y = n; shovels[n].rotation.z = Math.sin(t * 6 + n) * 0.5; });
    lampL.visible = t >= T0(8) && t < T0(10);
    lamps.forEach((m, n) => (m.material.emissiveIntensity = 1.6 + 0.6 * Math.sin(t * 11 + n * 2)));
    concrete.visible = t >= T1(9) - 1.8; concrete.scale.y = Math.max(0.01, prog(t, T1(9) - 1.8, 1.2, ease.out)); concrete.position.y = 0.02 + 1.55 * concrete.scale.y / 2;
    const roofTop = cb + CH;
    shafts.forEach((r, n) => { r.visible = t >= T0(8) && t < T0(10); r.position.set(MX + (n ? 3.5 : -3.5), roofTop, -6); r.scale.y = Math.max(0.01, 2.5 - roofTop); });
    airlocks.forEach((b, n) => { b.visible = t >= T0(8) && t < T0(10); b.position.set(MX + (n ? 3.5 : -3.5), 2.5 + 0.8, -6); });
    bubbles.forEach(b => { const [x, y0, z, ph] = b.userData.p; const k = ((t * 0.6 + ph) % 1); b.visible = t >= T0(8) && t < T0(9) + 2; b.position.set(MX + x, Math.min(-0.8, cb + 1.2 + k * 9), z); });
    ruler.visible = t >= T0(9) && t < T0(10); marker.visible = ruler.visible; marker.position.y = cb;
    vis(lbl78, t, W.at(/^78/) ?? T0(9) + 1.5, T0(10)); if (lbl78.visible) kit.popScale(lbl78, popK(t, W.at(/^78/) ?? T0(9) + 1.5));

    // stone courses on the caisson roof (S8-S9), then both towers rise out of the river (S10)
    courses.forEach((m, k) => { const t0 = T0(8) + 0.6 + k * (T1(9) - T0(8) - 1.2) / courses.length; m.visible = t >= t0 && t < T0(10); m.position.y = roofTop + k * 1.1; m.scale.y = Math.max(0.01, prog(t, t0, 0.35, ease.out)); });
    const full = prog(t, T0(10) + 0.1, 1.7, ease.inOut);
    const hT = lerp(-1, TH + 2.6, full); towerPlane.constant = full >= 1 ? 1000 : hT;
    towers.forEach(g => { g.visible = t >= T0(10); const c = g.userData.cap; c.visible = g.visible && full < 1 && hT < TH; c.position.y = hT - 0.4; });
    // S11-S12 cable spinning
    const spinOn = t >= T0(11) && t < T0(13);
    const thick = prog(t, T0(12), D(12) + 0.2, ease.linear);
    const ri = t < T0(11) ? -1 : t >= T1(12) ? 3 : Math.min(3, Math.floor(thick * 4));
    cables.forEach(c => { c.tubes.forEach((m, k) => (m.visible = k === ri)); c.rope.visible = spinOn; });
    wheels.forEach((g, i) => { g.visible = spinOn; const x = wheelX(i, t); g.position.set(x, cableY(x) + 2.6, CZ[i]); g.userData.w.rotation.z = -t * 9; });

    // S13 callout
    callout.visible = t >= T0(13) - 0.05 && t < T0(14);
    if (callout.visible) { wires.count = Math.floor(NW * prog(t, T0(13) + 0.1, D(13) * 0.7, ease.out)); callout.rotation.z = t * 0.15; }
    const at5000 = W.at(/000/) ?? T0(13) + 1.5;
    vis(lblWires, t, at5000, T0(14)); if (lblWires.visible) kit.popScale(lblWires, popK(t, at5000));

    // S14-S16 deck, wobble, stays
    deck.visible = hangers.visible = t >= T0(14);
    A = prog(t, T0(14) + 0.2, 0.8) * (1 - prog(t, T0(16) + 1.2, 2.6));
    segs.forEach(s => { s.g.position.y = deckY(s.xc, 0); s.g.rotation.x = twistAt(s.xc) * Math.sin(t * 2.6 + 0.5); });
    const stayOn = t >= T0(16);
    stays.visible = stayOn;
    const sk = s => (stayOn ? prog(t, T0(16) + 0.3 + (s.j - 1) * 0.12 + (s.side > 0 ? 0.4 : 0), 0.6, ease.out) : 0);
    if (t >= T0(14) && t < T1(16) + 1) updateRods(sk); else updateRods(() => (t >= T0(16) ? 1 : 0));
    wind.forEach(m => { const [x, y, ph] = m.userData.p; m.visible = t >= T0(14) && t < T0(15) + 0.3; m.position.set(x, y, 40 - ((t * 45 + ph * 30) % 80)); });
    vis(lblStays, t, T0(16) + 1.0, T0(17)); if (lblStays.visible) kit.popScale(lblStays, popK(t, T0(16) + 1.0));

    // traffic: on from S15, cleared for the elephants in S18
    const trafficOn = t >= T0(15) && !(t >= T0(18) && t < T0(19));
    carts.forEach(c => { c.c.visible = trafficOn; const x = -XA + (((c.x0 + c.dir * t * 6) % (2 * XA)) + 2 * XA) % (2 * XA); c.c.position.set(x, deckY(x, c.z), c.z); c.c.rotation.y = c.dir > 0 ? 0 : Math.PI; });
    walkers.forEach((w, n) => { w.p.visible = trafficOn; const x = -XA + (((w.x0 + w.dir * t * 1.6) % (2 * XA)) + 2 * XA) % (2 * XA); w.p.position.set(x, deckY(x, w.z) + 1.5 + Math.abs(Math.sin(t * 6 + n)) * 0.06, w.z); });

    // S18 elephants
    const eOn = t >= T0(18) && t < T0(19);
    const lead = -28 + 3.2 * (t - T0(18));
    herd.forEach((e, n) => { e.visible = eOn; const x = lead - n * 3.6; e.position.set(x, deckY(x, -3.6), -3.6); e.userData.walk(t, n * 0.9); });
    fans.forEach((p, n) => { p.visible = eOn; const [x, z] = p.userData.pos; p.position.set(x, DY + (z > 0 ? 1.5 : 0) + Math.abs(Math.sin(t * 7 + n)) * 0.25, z); });

    // Gus: the birdcage gag (S17), then perched on the Brooklyn tower (S19-S20)
    let gOn2 = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn2 = true; const u = (t - T0(17)) / D(17);
      const ent = prog(u, 0, 0.18, ease.out);
      const x = XT - 26 + 7 * Math.sin(u * 4.5), y = 31 + 1.0 * Math.sin(u * 7), z = lerp(16, 4.5 + 0.9 * Math.sin(u * 9), ent);
      const dx = Math.cos(u * 4.5);
      gus.position.set(x, y, z); gus.rotation.y = dx > 0 ? 0 : Math.PI; gus.rotation.z = 0.15 * Math.sin(u * 30);
      gus.userData.flap(t, true);
    } else if (t >= T0(19) + 0.4) {
      gOn2 = true; const k = prog(t, T0(19) + 0.4, 2.4, ease.out);
      gus.position.set(XT + lerp(-26, 4, k), TH + 1.2 + lerp(14, 0, k), lerp(26, 0.5, k)); gus.rotation.set(0, k > 0.98 ? -0.6 + Math.sin(t * 2) * 0.2 : 0.4, 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn2;
    vis(bubExit, t, T0(17) + 1.8, T0(18)); if (bubExit.visible) kit.popScale(bubExit, popK(t, T0(17) + 1.8));
    vis(bubNext, t, T0(20) + 0.5, 1e9); if (bubNext.visible) kit.popScale(bubNext, popK(t, T0(20) + 0.5));

    // sun follows the action
    if (t < T0(5)) focusSun(0, 20); else if (t < T0(10)) focusSun(MX, 0); else focusSun(t >= T0(17) && t < T0(19) ? XT : 0, 0);

    // ---- overlays: place after the camera is set for this frame; keep everything out of the caption band
    dir.apply(t); camera.updateMatrixWorld();
    if (sea.visible) { const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize(); sea.position.set(Math.round((camera.position.x + f.x * 70) / 4) * 4, -0.45, Math.round((camera.position.z + f.z * 70) / 4) * 4); sea.userData.update(t, 0.8); }
    labels.forEach(({ s, home }) => { if (s.visible && home) { s.position.copy(home()); s.updateMatrixWorld(); } });
    const hudPop = (s, t0, nx, ny, frac, t1) => { s.visible = t >= t0 && t < t1; if (s.visible) hud(camera, s, nx, ny, frac * Math.max(0.001, popK(t, t0))); };
    hudPop(lbl21, W.at(/^21$/) ?? T0(18) + 1.5, 0, 0.66, 0.085, T0(19));
    hudPop(title, T0(19) + 0.6, 0, 0.74, 0.11, T0(20));
    hudPop(sub, T0(19) + 1.1, 0, 0.52, 0.06, T0(20));
    labels.forEach(({ s, home }) => { if (s.visible && home) bandGuard(camera, s); });
  });

  // ---------------- camera ----------------
  const W = { at: re => { const w = (words || []).find(w => re.test(String(w.w).replace(/[^\d,.a-zA-Z]/g, '').replace(/^,/, ''))); return w ? w.s : null; } };
  const dir = withFollow(new Director(camera));
  const mv = (a, b, u, e = ease.cruise) => { const k = e(u); return a.map((v, i) => lerp(v, b[i], k)); };
  dir
    // S0 hook: skim the river beside a tall ship, ferries and gulls around
    .follow(0, (t, u) => { const p = shipPath.A(t), a = lerp(-0.5, 1.15, u), r = lerp(20, 27, u); return { pos: [p.x + Math.sin(a) * r, lerp(3, 7, u), p.z - 2 - Math.cos(a) * r * -1], look: [p.x, 8, p.z - 2] }; })
    // S1 the viaduct marches across
    .follow(T0(1), (t, u) => ({ pos: mv([-175, 24, 64], [40, 20, 56], u), look: mv([-120, 3, 0], [70, 3, 0], u) }))
    // S2-S3 the ship meets the arches
    .follow(T0(2), (t, u) => { const p = shipPath.B(t), a = lerp(0.9, -0.15, ease.cruise(u)), r = lerp(36, 24, u); return { pos: [Math.sin(a) * r, lerp(6, 11, u), p.z + Math.cos(a) * r], look: [0, 10, p.z - 14] }; })
    // S4 one span: low view from the Brooklyn side
    .follow(T0(4), (t, u) => ({ pos: mv([-30, 36, 265], [40, 6, 48], u, ease.inOut), look: mv([0, 17, 0], [12, 9, 0], u, ease.inOut) }))
    // S5 riverbed cutaway
    .follow(T0(5), (t, u) => ({ pos: mv([MX + 22, 7, 52], [MX - 16, -3, 30], u), look: mv([MX + 4, -8, -8], [MX - 2, -10, -8], u) }))
    // S6-S7 the timber box flips and sinks
    .follow(T0(6), (t, u) => ({ pos: mv([MX + 32, 16, 44], [MX - 12, 1, 26], u), look: mv([MX, 6, 0], [MX, -3, -2], u) }))
    // S8 inside the chamber
    .follow(T0(8), (t, u) => { const b = caisBottom(t); return { pos: [MX + lerp(9, -7, ease.cruise(u)), b + 1.3, lerp(10, 7, u)], look: [MX + lerp(-2, 2, u), b + 0.5, -6] }; })
    // S9 depth gauge
    .follow(T0(9), (t, u) => ({ pos: mv([MX + 24, -3, 30], [MX - 4, -9, 19], u), look: mv([MX + 4, -9, -4], [MX + 8, -11, -4], u) }))
    // S10 towers rise
    .follow(T0(10), (t, u) => { const top = lerp(-1, TH + 2.6, prog(t, T0(10) + 0.1, 1.7, ease.inOut)); const y = Math.max(5, top + 3); return { pos: [XT - 20 + 8 * u, y, 27 - 3 * u], look: [XT, Math.max(4, top - 3), 0] }; })
    // S11-S12 ride with the spinning wheel
    .follow(T0(11), (t, u) => { const x = wheelX(3, t), y = cableY(x) + 2.6; return { pos: [x + 9, y + 3.5, CZ[3] + 12], look: [x - 4, y - 1.5, 2] }; })
    // S13 cable cross-section
    .follow(T0(13), (t, u) => ({ pos: mv([CO.x + 11, CO.y + 4, CO.z + 19], [CO.x + 3, CO.y + 1.5, CO.z + 11], u), look: [CO.x, CO.y + 0.8, CO.z] }))
    // S14 wind on the bare deck
    .follow(T0(14), (t, u) => ({ pos: mv([-XT + 16, DY + 7, 27], [-XT + 44, DY + 5, 21], u), look: mv([10, DY + 1, 0], [35, DY + 2, 0], u) }))
    // S15-S16 fly along the deck as the stays fan out
    .follow(T0(15), (t, u) => ({ pos: mv([-40, DY + 5, 13], [XT - 34, DY + 11, 24], u), look: mv([40, DY + 8, 0], [XT, 32, 0], u) }))
    // S17 Gus in the "birdcage"
    .follow(T0(17), (t, u) => { const g = gus.position; return { pos: [XT - 30 + 8 * u, 33, 12.5], look: [lerp(XT - 26, g.x, 0.6), 31.6, 4.5] }; })
    // S18 elephants on parade
    .follow(T0(18), (t, u) => { const x = -28 + 3.2 * (t - T0(18)); return { pos: [x + 13 - 3 * u, DY + 3.2, -12 + 2 * u], look: [x - 6, DY + 1.6, -3] }; })
    // S19-S20 golden-hour reveal, ending on Gus atop the Brooklyn tower
    .follow(T0(19), (t, u) => ({ pos: mv([-80, 12, 62], [XT + 9, TH + 5, 13], u, ease.inOut), look: mv([20, 28, 0], [XT, TH + 2, 0], u, ease.inOut) }));
  // the reveal ease must not stop: add a gentle drift at the end
  const _apply = dir.apply.bind(dir);
  dir.apply = t => { const i = _apply(t); if (t > T1(19)) { const a = (t - T1(19)) * 0.12; const c = V3(XT, TH + 2, 0), r = camera.position.clone().sub(c).applyAxisAngle(V3(0, 1, 0), a); camera.position.copy(c).add(r); camera.lookAt(c); } return i; };

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), W.at(/600/), W.at(/^135/), T0(6), W.at(/^78/), T0(11), W.at(/000/), T0(15), W.at(/^21$/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.3, T0(3) + 0.5, W.at(/600/), W.at(/^135/), T0(5) + 1.2, W.at(/^78/), W.at(/000/), T0(16) + 1.0, T0(17) + 1.8, W.at(/^21$/), T0(19) + 0.6, T0(20) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T1(7) - 0.1, type: 'thud' }, { t: T1(9) - 1.8, type: 'thud' }, { t: T0(10) + 1.8, type: 'thud' }, { t: T0(16) + 1.6, type: 'ding' }, { t: T0(4) + 2, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`brooklyn: ${hangX.length * 4} suspenders, ${stayList.length} stays, ${NW} wires`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

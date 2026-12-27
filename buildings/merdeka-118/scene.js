// Merdeka 118 (Kuala Lumpur) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, tower at the origin (1 unit ≈ 2 m up the tower, ~1 m for street props).
// The hook street runs north along x = 0 from z = 520 to the lot; Gus's final rooftop is south-east.
// Foundation cutaway diorama far away at z ≈ 3000 (S4–S6).
import { withFollow, screenPlace, toScreen, inst, setRod, unitRod, rodInst, setRodI, mixer } from './lib.js';

const DEBUG = false;   // logs Gus's screen box in the final shot (console.error) when true

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 1) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const setI = (m, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) => { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); m.setMatrixAt(i, _m4); };
  const whiteStd = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  scene.fog.near = 500; scene.fog.far = 1900;

  // ---------------- tower dimensions ----------------
  const TB = 250, TC = 260, TS = 340, R0 = 19, NS = 8, NK = 12;
  const rC = y => (y <= TB ? R0 * (1 - 0.5 * Math.pow(Math.max(0, y) / TB, 1.5)) : lerp(R0 * 0.5, 3.2, clamp((y - TB) / (TC - TB))));
  const ringY = k => (k <= NK ? TB * k / NK : TC);
  const ringA = (k, j) => (2 * Math.PI * j) / NS + (k % 2) * Math.PI / NS;
  const ringP = (k, j, out = 0) => { const y = ringY(k), r = rC(y) + out, a = ringA(k, j); return V3(Math.cos(a) * r * 1.08, y, Math.sin(a) * r * 0.94); };

  // ---------------- textures ----------------
  const canvasTex = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const triTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#cfe0ec'); gr.addColorStop(0.5, '#8fb2cc'); gr.addColorStop(1, '#b9d0e0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const rr = rng(4);
    for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) {      // triangles: rows of 64 px, alternating up / down
      for (const up of [0, 1]) { const x0 = c * 64 + (r % 2) * 32 + up * 32, y0 = r * 64; g.beginPath(); if (up) { g.moveTo(x0, y0); g.lineTo(x0 + 64, y0); g.lineTo(x0 + 32, y0 + 64); } else { g.moveTo(x0, y0 + 64); g.lineTo(x0 + 64, y0 + 64); g.lineTo(x0 + 32, y0); } g.closePath(); const v = rr(); g.fillStyle = v < 0.25 ? 'rgba(255,255,255,0.35)' : v < 0.45 ? 'rgba(40,70,100,0.25)' : 'rgba(0,0,0,0)'; g.fill(); g.strokeStyle = '#f4f7f8'; g.lineWidth = 4; g.stroke(); }
    }
  });
  const winTex = (base, line, rep) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = line; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 4); for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 3, 64); }, rep);

  // ---------------- sky + weather tones ----------------
  const skyTex = (top, hor) => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const stormTex = skyTex('#4d5866', '#9aa4ae'), flashTex = skyTex('#a9b6d6', '#e6ecff');
  let baseBg = scene.background;
  const fogDay = new THREE.Color(P.skyHorizon), fogGold = new THREE.Color('#ffe2b8'), fogStorm = new THREE.Color('#9aa4ae');

  // ---------------- ground + roads ----------------
  { const g = new THREE.PlaneGeometry(5000, 5000); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, kit.mat(0xd3cdbf)); m.receiveShadow = true; scene.add(m); }
  const offMats = new Map();
  const offMat = (c, o) => { const k = c + '_' + o; if (!offMats.has(k)) offMats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -4 * o })); return offMats.get(k); };
  const pl = (x0, z0, x1, z1, y, c, o = 2) => { const m = kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]); m.material = offMat(c, o); return m; };
  const ASPH = 0x5c6066;
  pl(-8, 62, 8, 900, 0.04, ASPH, 2);                       // hook street (north-south)
  pl(-900, 46, 900, 62, 0.05, ASPH);                    // ring road south of the lot
  pl(-900, -62, 900, -46, 0.05, ASPH);
  pl(-62, -900, -46, 900, 0.06, ASPH, 3); pl(46, -900, 62, 900, 0.06, ASPH, 3);
  pl(-10, 62, -8, 900, 0.06, 0xbdb6a8, 3); pl(8, 62, 10, 900, 0.06, 0xbdb6a8, 3);      // sidewalks
  const lotPave = pl(-44, -44, 44, 44, 0.03, 0xcfc8ba, 2);
  pl(-0.25, 62, 0.25, 900, 0.07, 0xf2f0e8, 4);              // centre line
  { const n = 80, dm = inst(scene, new THREE.BoxGeometry(0.25, 0.04, 3), offMat(0xf2f0e8, 4), n * 2, false); for (let i = 0; i < n; i++) { setI(dm, i, -4, 0.07, 66 + i * 10); setI(dm, n + i, 4, 0.07, 66 + i * 10); } }
  // lot hoarding (S0–S1)
  const hoard = new THREE.Group(); scene.add(hoard);
  { const hm = kit.mat(0x3f7f5f); for (const [w, d, x, z] of [[88, 0.4, 0, 44], [88, 0.4, 0, -44], [0.4, 88, 44, 0], [0.4, 88, -44, 0]]) kit.box(hoard, [w, 4, d], 0, [x, 0, z], { material: hm }); kit.box(hoard, [16, 4.2, 0.6], 0xf2f0e8, [0, 0, 44.2]); }

  // ---------------- shophouses along the hook street ----------------
  const shop = [], rSh = rng(11);
  for (const side of [-1, 1]) for (let z = 66; z < 560;) { const w = 5 + rSh() * 2, h = 8 + Math.floor(rSh() * 3) * 3.2; shop.push({ x: side * 17.5, z: z + w / 2, w, h, side, c: rSh() }); z += w + 0.15; }
  const shopCols = [0xf2e6c9, 0xe8b9a0, 0xb9d6c4, 0xf4d68a, 0xd7c4e8, 0xf6f2ea, 0xe39a7a, 0xa9cbe0];
  { const n = shop.length, body = inst(scene, new THREE.BoxGeometry(1, 1, 1), whiteStd(), n);
    const roofGeo = new THREE.CylinderGeometry(0.75, 0.75, 1, 3); roofGeo.rotateX(Math.PI / 2); roofGeo.rotateY(Math.PI / 2); roofGeo.rotateZ(0); const roof = inst(scene, roofGeo, kit.mat(0xa14d36), n, false);
    const cols = inst(scene, new THREE.BoxGeometry(0.45, 3.2, 0.45), kit.mat(0xf6f2ea), n * 2, true);
    const win = inst(scene, new THREE.BoxGeometry(0.12, 1.4, 1.1), kit.mat(0x2d3a46, { roughness: 0.4 }), n * 4, false);
    const sh = inst(scene, new THREE.BoxGeometry(0.3, 0.5, 1), whiteStd(), n, false);
    shop.forEach((s, i) => { setI(body, i, s.x, s.h / 2, s.z, 15, s.h, s.w); body.setColorAt(i, _c.set(shopCols[Math.floor(s.c * 8)]));
      setI(roof, i, s.x, s.h + 1.2, s.z, 15 / 1.3, 2.4, s.w * 0.98);
      const fx = s.x - s.side * 7.6; setI(cols, i * 2, fx - s.side * 1.2, 1.6, s.z - s.w / 2 + 0.3); setI(cols, i * 2 + 1, fx - s.side * 1.2, 1.6, s.z + s.w / 2 - 0.3);
      for (let k = 0; k < 4; k++) { const fl = Math.floor(k / 2), y = 4.8 + fl * 3.2; if (y > s.h - 1) { setI(win, i * 4 + k, 0, -50, 0, 0.01, 0.01, 0.01); continue; } setI(win, i * 4 + k, fx - s.side * 0.06, y, s.z + (k % 2 ? 1.2 : -1.2)); }
      setI(sh, i, fx - s.side * 1.6, 3.4, s.z, 3.4, 1.2, s.w * 0.9); sh.setColorAt(i, _c.set([0xd9534f, 0x3a7fc2, 0xf2b632, 0x3f9f6f][i % 4])); });
    // arcade canopy strip
    for (const side of [-1, 1]) kit.box(scene, [3, 0.4, 494], 0xe6dccb, [side * 9.6, 3.2, 313]).castShadow = false;
  }
  // low-rise filler + generic city towers
  const nearLine = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); return Math.hypot(x - ax - vx * k, z - az - vz * k); };
  const GUSB = { x: 112, z: 150, w: 30, h: 36 };                    // Gus's rooftop (final shot)
  const freeSpot = (x, z, pad) => !(Math.abs(x) < 30 + pad && z > 30) && Math.hypot(x, z) > 70 + pad && nearLine(x, z, GUSB.x, GUSB.z, 0, 0) > 26 + pad && Math.hypot(x - GUSB.x, z - GUSB.z) > 30 + pad;
  { const rL = rng(21), list = [];
    for (let n = 0; n < 900 && list.length < 520; n++) { const a = rL() * 6.283, d = 64 + Math.pow(rL(), 0.8) * 760, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!freeSpot(x, z, 4)) continue; list.push([x, z, 8 + rL() * 10, 6 + rL() * 16, 8 + rL() * 10, rL()]); }
    const m = inst(scene, new THREE.BoxGeometry(1, 1, 1), whiteStd(), list.length);
    list.forEach(([x, z, w, h, d, r], i) => { setI(m, i, x, h / 2, z, w, h, d, r * 0.4); m.setColorAt(i, _c.set([0xe9e2d4, 0xd8d2c6, 0xf2e6c9, 0xc9d3dc, 0xe8c9b0][Math.floor(r * 5)])); }); }
  const towerMats = [winTex('#9fb8c9', '#e9eef0', [3, 10]), winTex('#c7ccd1', '#7f8a94', [3, 12]), winTex('#7fa3bd', '#d9e4ea', [2, 14]), winTex('#d9d1c2', '#8f8574', [3, 9])].map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  const cityTowers = [];
  { const rT = rng(31);
    for (let n = 0; n < 400 && cityTowers.length < 78; n++) { const a = rT() * 6.283, d = 110 + Math.pow(rT(), 0.9) * 700, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!freeSpot(x, z, 16) || (d > 250 && d < 350)) continue; const h = 30 + Math.pow(rT(), 1.6) * 120, w = 14 + rT() * 14, dp = 14 + rT() * 12;
      const m = kit.box(scene, [w, h, dp], 0, [x, 0, z], { material: towerMats[n % 4] }); m.rotation.y = rT() * 0.5; kit.box(scene, [w * 0.6, 3, dp * 0.6], 0x8e959c, [x, h, z]).rotation.y = m.rotation.y; cityTowers.push({ x, z, h, w }); } }
  // Gus's rooftop building with a parapet rail
  const gusBld = new THREE.Group(); gusBld.position.set(GUSB.x, 0, GUSB.z); scene.add(gusBld);
  { kit.box(gusBld, [GUSB.w, GUSB.h, GUSB.w], 0, [0, 0, 0], { material: towerMats[3] }); kit.box(gusBld, [GUSB.w + 0.6, 0.6, GUSB.w + 0.6], 0xbfb7a8, [0, GUSB.h, 0]);
    kit.box(gusBld, [6, 3, 6], 0x9aa1a8, [5, GUSB.h + 0.6, 5]); for (let i = 0; i < 4; i++) kit.box(gusBld, [1.6, 1.4, 1.6], 0x6f777f, [-8 + i * 2.6, GUSB.h + 0.6, 8]); }
  const gDir = V3(-GUSB.x, 0, -GUSB.z).normalize();                           // rooftop -> tower
  const railMid = V3(GUSB.x, GUSB.h + 0.6, GUSB.z).add(gDir.clone().multiplyScalar(GUSB.w / 2 - 1.2));
  const railSide = V3(-gDir.z, 0, gDir.x);
  { const a = railMid.clone().addScaledVector(railSide, -9), b = railMid.clone().addScaledVector(railSide, 9); for (const y of [0.55, 1.1]) kit.rod(scene, [a.x, a.y + y, a.z], [b.x, b.y + y, b.z], 0.07, 0x5a6168); for (let i = 0; i <= 12; i++) { const p = a.clone().lerp(b, i / 12); kit.rod(scene, [p.x, p.y, p.z], [p.x, p.y + 1.1, p.z], 0.05, 0x5a6168); } }
  // palms
  const palms = []; { const rP = rng(41); for (let z = 70; z < 560; z += 9) palms.push([0, z, rP()]); for (let i = 0; i < 70; i++) { const a = rP() * 6.283, d = 50 + rP() * 18; palms.push([Math.cos(a) * d, Math.sin(a) * d, rP()]); } for (let i = 0; i < 16; i++) { const a = rP() * 6.283, d = 5 + rP() * 9; palms.push([GUSB.x + Math.cos(a) * d - 30 * gDir.x, GUSB.z + Math.sin(a) * d - 30 * gDir.z, rP()]); } }
  const palmTrunk = inst(scene, new THREE.CylinderGeometry(0.2, 0.32, 1, 6), kit.mat(0x8a6a4a), palms.length);
  const frondGeo = new THREE.BoxGeometry(3.2, 0.08, 0.7); frondGeo.translate(1.6, 0, 0);
  const palmFr = inst(scene, frondGeo, kit.mat(0x4f9a4a), palms.length * 7, false);
  const palmH = palms.map(([, , r]) => 7 + r * 4);
  palms.forEach(([x, z, r], i) => setI(palmTrunk, i, x, palmH[i] / 2, z, 1, palmH[i], 1, 0, 0, (r - 0.5) * 0.12));
  const updPalms = (t, wind) => { palms.forEach(([x, z, r], i) => { for (let k = 0; k < 7; k++) setI(palmFr, i * 7 + k, x, palmH[i], z, 1, 1, 1, k * 0.9 + r * 3, 0, -0.35 - 0.15 * Math.sin(t * (2 + wind * 4) + i + k) * (0.4 + wind)); }); palmFr.instanceMatrix.needsUpdate = true; };

  // ---------------- traffic + people ----------------
  const cars = []; for (let n = 0; n < 26; n++) { const lane = n % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), lane, ph: n * 23.7, v: 9 + (n % 3) * 2 }); }
  const makeScooter = col => { const g = new THREE.Group(); scene.add(g); kit.box(g, [1.6, 0.5, 0.5], col, [0, 0.45, 0]); for (const dx of [-0.65, 0.65]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.15, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, 0); g.add(w); } kit.person(g, [-0.1, 0.55, 0], 0.85); const hl = kit.box(g, [0.5, 0.35, 0.35], 0xf2f0e8, [-0.1, 1.75, 0]); void hl; return g; };
  const scoots = []; for (let n = 0; n < 22; n++) scoots.push({ g: makeScooter([0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff][n % 5]), lane: n % 2 ? 1 : -1, ph: n * 17.3, v: 11 + (n % 4) * 1.5, off: (n % 3 - 1) * 0.9 });
  const walkers = []; for (let n = 0; n < 60; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1), side: n % 2 ? 1 : -1, ph: n * 9.1, v: (n % 3 ? 1 : -1) * (1.1 + (n % 5) * 0.12), off: (n % 4) * 0.35 });
  const ringCars = []; for (let n = 0; n < 24; n++) ringCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length]), ph: n * 41, v: 10 + (n % 3) * 2, k: n % 4 });
  const plazaPeople = []; for (let n = 0; n < 40; n++) { const a = n * 2.399, d = 26 + (n * 7.3) % 14; plazaPeople.push({ p: kit.person(scene, [Math.cos(a) * d, 0, Math.sin(a) * d], 1), a, d, v: (n % 2 ? 1 : -1) * 0.03 }); }

  // ---------------- naive box tower ----------------
  const BH = 292, BW = 34;
  const boxM = new THREE.MeshStandardMaterial({ map: winTex('#a9b2ba', '#e3e7ea', [6, 48]), roughness: 0.7 });
  const boxG = new THREE.BoxGeometry(BW, BH, BW); boxG.translate(0, BH / 2, 0);
  const box = new THREE.Mesh(boxG, boxM); box.castShadow = true; box.receiveShadow = true; scene.add(box); box.visible = false;

  // ---------------- crystal tower: tiers of triangular facets ----------------
  const facadeM = new THREE.MeshStandardMaterial({ map: triTex, roughness: 0.35, metalness: 0.25, flatShading: true });
  const tierMesh = k => {
    const pos = [], uv = [];
    const push = (p, a) => { pos.push(p.x, p.y, p.z); uv.push(a / (2 * Math.PI) * NS * 2, p.y / 14); };
    for (let j = 0; j < NS; j++) {
      const lo = (jj) => ringP(k, jj), hi = (jj) => ringP(k + 1, jj);
      const aL = jj => ringA(k, jj), aH = jj => ringA(k + 1, jj);
      if (k % 2 === 0) {   // lower ring at j, upper ring at j + 0.5
        push(lo(j), aL(j)); push(hi(j), aH(j)); push(lo(j + 1), aL(j + 1));
        push(hi(j), aH(j)); push(hi(j + 1), aH(j + 1)); push(lo(j + 1), aL(j + 1));
      } else {             // lower ring at j + 0.5, upper ring at j
        push(lo(j), aL(j)); push(hi(j + 1), aH(j + 1)); push(lo(j + 1), aL(j + 1));
        push(lo(j), aL(j)); push(hi(j), aH(j)); push(hi(j + 1), aH(j + 1));
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, facadeM); m.castShadow = true; m.receiveShadow = true; m.visible = false;
    m.userData.y0 = ringY(k); scene.add(m); return m;
  };
  const tiers = []; for (let k = 0; k <= NK; k++) tiers.push(tierMesh(k));
  // tier edge ribs (bright mullion lines along the facet edges) for detail
  const ribs = []; for (let k = 0; k <= NK; k++) for (let j = 0; j < NS; j++) { ribs.push([k, j, k + 1, j]); ribs.push([k, j, k + 1, k % 2 === 0 ? j - 1 : j + 1]); ribs.push([k + 1, j, k + 1, j + 1]); }
  const ribM = rodInst(scene, kit.mat(0xeef3f6, { roughness: 0.4 }), ribs.length, 5, false);
  const setRibs = vis => ribs.forEach(([k1, j1, k2, j2], i) => { if (!vis(Math.min(k1, k2 - 1))) { setRodI(ribM, i, V3(0, -99, 0), V3(0, -98.9, 0), 0.001); return; } setRodI(ribM, i, ringP(k1, j1, 0.15), ringP(k2, j2, 0.15), 0.32); });
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.4, 1.2, 8), kit.mat(0xd9dee2)); crownCap.position.y = TC + 0.6; scene.add(crownCap); crownCap.visible = false;

  // ---------------- x-ray structure: core, mega-columns, outriggers, slabs ----------------
  const xr = new THREE.Group(); scene.add(xr); xr.visible = false;
  const NSEG = 26, SEGH = 10;
  const coreM = inst(xr, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xb9b3a8), NSEG);
  const colA = j => (Math.PI / 4) * j + Math.PI / 8;
  const colM = rodInst(xr, kit.mat(0x8d8a84), 8 * NSEG, 8);
  const OUTL = [78, 146, 206], OUTH = 7;
  const outM = rodInst(xr, kit.mat(0xff8a3d, { emissive: 0xff5a10, emissiveIntensity: 0.25 }), 3 * 8 * 4, 5);
  const NSL = 50, slabM = inst(xr, new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshStandardMaterial({ color: 0xe8edf0, roughness: 0.6, transparent: true, opacity: 0.85 }), NSL, false);
  const cw = y => 7.5 - 3 * (y / TB);
  const bendX = (y, B) => B * Math.pow(y / TB, 2), bendS = (y, B) => 2 * B * y / (TB * TB);
  const colP = (j, y, B) => { const r = rC(y) * 0.8, a = colA(j); return V3(Math.cos(a) * r * 1.08 + bendX(y, B), y, Math.sin(a) * r * 0.94); };
  const coreP = (j, y, B) => { const a = colA(j), c = Math.cos(a), s = Math.sin(a), m = cw(y) / Math.max(Math.abs(c), Math.abs(s)); return V3(c * m + bendX(y, B), y, s * m); };
  const hide = (m, i) => setI(m, i, 0, -500, 0, 0.001, 0.001, 0.001);
  const updXR = (B, coreK, colK, outK, slabK) => {
    for (let j = 0; j < NSEG; j++) { const y0 = j * SEGH, H = coreK * TB; if (y0 >= H) { hide(coreM, j); continue; } const hh = Math.min(SEGH, H - y0), ym = y0 + hh / 2, w = 2 * cw(ym); setI(coreM, j, bendX(ym, B), ym, 0, w, hh + 0.02, w, 0, 0, -Math.atan(bendS(ym, B))); }
    for (let c = 0; c < 8; c++) for (let j = 0; j < NSEG; j++) { const y0 = j * SEGH, H = colK * TB, i = c * NSEG + j; if (y0 >= H) { setRodI(colM, i, V3(0, -500, 0), V3(0, -499.9, 0), 0.001); continue; } const y1 = Math.min(y0 + SEGH, H); setRodI(colM, i, colP(c, y0, B), colP(c, y1, B), 1.7 - 0.8 * (y0 / TB)); }
    OUTL.forEach((L, l) => { for (let c = 0; c < 8; c++) { const k = outK[l], base = (l * 8 + c) * 4; const cb = coreP(c, L, B), ct = coreP(c, L + OUTH, B), pb = colP(c, L, B), pt = colP(c, L + OUTH, B);
      if (k < 0.01) { for (let q = 0; q < 4; q++) setRodI(outM, base + q, V3(0, -500, 0), V3(0, -499.9, 0), 0.001); continue; }
      setRodI(outM, base, cb, cb.clone().lerp(pb, k), 0.55); setRodI(outM, base + 1, ct, ct.clone().lerp(pt, k), 0.55); setRodI(outM, base + 2, cb, cb.clone().lerp(pt, k), 0.4); setRodI(outM, base + 3, ct, ct.clone().lerp(pb, k), 0.4); } });
    for (let j = 0; j < NSL; j++) { const y = 2 + j * 5; if (y > slabK * TB) { hide(slabM, j); continue; } const r = rC(y) * 0.93; setI(slabM, j, bendX(y, B), y, 0, r * 1.08, 0.5, r * 0.94, Math.PI / 8, 0, -Math.atan(bendS(y, B))); }
    coreM.instanceMatrix.needsUpdate = true; colM.instanceMatrix.needsUpdate = true; outM.instanceMatrix.needsUpdate = true; slabM.instanceMatrix.needsUpdate = true;
  };

  // ---------------- spire: lower lattice frame + two telescoping sections ----------------
  const spire = new THREE.Group(); scene.add(spire); spire.visible = false;
  const FR_T = 7, FR_H = 6, FR_TOP = TC + FR_T * FR_H;             // lower frame: 7 tiers of 6 = 42 units
  const frR = y => lerp(3.2, 1.9, clamp((y - TC) / (FR_T * FR_H)));
  const spM = kit.mat(0xe4e8ec, { roughness: 0.4, metalness: 0.3 });
  const frRods = rodInst(spire, spM, FR_T * 12, 5, false);
  const frP = (q, y) => { const a = q * Math.PI / 2 + Math.PI / 4, r = frR(y); return V3(Math.cos(a) * r, y, Math.sin(a) * r); };
  const setFrame = n => { let i = 0; for (let k = 0; k < FR_T; k++) { const y0 = TC + k * FR_H, y1 = y0 + FR_H, vis = k < n; for (let q = 0; q < 4; q++) { const sc = vis ? 1 : 0; if (!sc) { for (let z = 0; z < 3; z++) setRodI(frRods, i++, V3(0, -500, 0), V3(0, -499.9, 0), 0.001); continue; } setRodI(frRods, i++, frP(q, y0), frP(q, y1), 0.22); setRodI(frRods, i++, frP(q, y1), frP(q + 1, y1), 0.14); setRodI(frRods, i++, frP(q, y0), frP(q + 1, y1), 0.1); } } frRods.instanceMatrix.needsUpdate = true; };
  const secA = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 22, 8), spM); secA.geometry.translate(0, 11, 0); spire.add(secA);
  const secB = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.75, 20, 8), spM); secB.geometry.translate(0, 10, 0); spire.add(secB);
  const bandA = []; for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.45 - i * 0.13, 1.45 - i * 0.13, 0.5, 8), kit.mat(0x9aa3ab)); b.position.y = 3 + i * 5; secA.add(b); }
  const jacks = []; for (let q = 0; q < 4; q++) { const j = kit.box(spire, [0.7, 1.4, 0.7], 0xf2b632, [0, 0, 0], { center: true }); jacks.push(j); }
  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), kit.mat(0xffffff, { emissive: 0xffeeaa, emissiveIntensity: 0.6 })); spire.add(tipBall);
  // telescope state: e1 lifts A (and B with it) 20 units, e2 lifts B another 18
  const setTele = (e1, e2) => { secA.position.y = TC + 20 + 20 * e1; secB.position.y = TC + 22 + 20 * e1 + 18 * e2; tipBall.position.y = secB.position.y + 20; jacks.forEach((j, q) => { const p = frP(q, FR_TOP); j.position.set(p.x * 0.8, FR_TOP + 0.4, p.z * 0.8); }); };

  // ---------------- foundation diorama (S4–S6) ----------------
  const CX = V3(0, 0, 3000), DD = 70, FZ = CX.z - DD / 2, DWX = 170;
  const dio = new THREE.Group(); scene.add(dio); dio.visible = false;
  const lay = (y0, y1, c, x0 = -DWX / 2, x1 = DWX / 2) => kit.box(dio, [x1 - x0, y0 - y1, DD], c, [(x0 + x1) / 2, y1, CX.z]);
  lay(0, -5, 0x7a5a3c, -DWX / 2, -42); lay(0, -5, 0x7a5a3c, 42, DWX / 2); const topMid = lay(0, -5, 0x7a5a3c, -42, 42);
  lay(-5, -55, 0xc9a77c); lay(-55, -95, 0x9a9690);
  kit.box(dio, [600, 1, 400], 0x8fc070, [0, -0.98, CX.z + DD / 2 + 200]).castShadow = false;
  kit.box(dio, [DWX + 60, 2, DD + 60], 0x3a3f47, [0, -98, CX.z]);
  { const rC2 = rng(9), n = 260, ch = inst(dio, new THREE.BoxGeometry(1, 1, 0.3), whiteStd(), n, false); for (let i = 0; i < n; i++) { const deep = i > 200, y = deep ? -58 - rC2() * 34 : -6 - rC2() * 47; setI(ch, i, -DWX / 2 + 2 + rC2() * (DWX - 4), y, FZ - 0.1, 0.8 + rC2() * 2.2, 0.5 + rC2() * 1.2, 1, 0, 0, (rC2() - 0.5) * 0.6); ch.setColorAt(i, _c.set(deep ? [0x86827c, 0xb0aca5][i % 2] : [0xa88760, 0xdcc196, 0x8f7050, 0xe5d3b0][i % 4])); } }
  const stub = kit.box(dio, [BW, 170, BW], 0, [0, 0, CX.z], { material: boxM });
  const cracks = []; { const rK = rng(13); for (let i = 0; i < 12; i++) { const m = kit.box(dio, [1, 0.35, 0.2], 0x2a2018, [0, 0, 0], { center: true }); m.geometry.translate(0.5, 0, 0); const sx = (i % 2 ? 1 : -1) * (6 + rK() * 14); m.position.set(sx, -5.5 - rK() * 10, FZ - 0.25); m.rotation.z = (sx > 0 ? -1 : 1) * (0.5 + rK() * 0.9) + (sx > 0 ? 0 : Math.PI); m.userData.L = 8 + rK() * 14; cracks.push(m); } }
  const PILES = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) PILES.push({ x: -36 + c * 9, z: FZ + r * 12 + (r ? 4 : 0), n: r * 9 + c });
  const pileM = rodInst(dio, kit.mat(0x9fa4a8), PILES.length, 10);
  const RAFT_Y0 = -7, RAFT_H = 5;
  const raft = kit.box(dio, [84, 1, DD + 0.3], 0, [0, 0, CX.z + 0.15], { material: kit.mat(0x8d9298) }); raft.geometry.translate(0, 0.5, 0);
  const raftEdge = kit.box(dio, [84.4, 0.3, 0.3], 0xd9dde0, [0, 0, FZ - 0.2], { center: true });
  const mixers = []; for (let n = 0; n < 6; n++) { const m = mixer(kit, dio, [0xf2b632, 0xe86a5c, 0x4f8fd6][n % 3]); mixers.push(m); }
  const pumpM = kit.mat(0xf2b632);
  const boom = [unitRod(dio, 0.45, pumpM), unitRod(dio, 0.38, pumpM), unitRod(dio, 0.25, kit.mat(0x3a3f47))];
  const pour = []; for (let n = 0; n < 24; n++) { const m = kit.box(dio, [0.9, 0.9, 0.9], 0x9aa0a6, [0, 0, 0], { center: true }); m.castShadow = false; pour.push({ m, ph: n / 24 }); }
  const dioCars = []; for (let n = 0; n < 5; n++) dioCars.push(kit.car(dio, [0, 0, 0], P.cars[n]));
  const dioPeople = []; for (let n = 0; n < 10; n++) dioPeople.push(kit.person(dio, [0, 0, 0], 1));

  // ---------------- weather: clouds, rain, lightning, wind ----------------
  const clouds = []; { const rCl = rng(51); for (let n = 0; n < 90; n++) { const a = rCl() * 6.283, d = 120 + rCl() * 900; clouds.push([Math.cos(a) * d, 430 + rCl() * 80, Math.sin(a) * d, 40 + rCl() * 60, rCl()]); } for (let n = 0; n < 30; n++) clouds.push([-400 + rCl() * 800, 120 + rCl() * 140, -700 - rCl() * 400, 60 + rCl() * 60, rCl()]); }
  const cloudM = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0x9aa3ad, { roughness: 1, emissive: 0x4a525c, emissiveIntensity: 0.8 }), clouds.length, false);
  clouds.forEach(([x, y, z, s, r], i) => { setI(cloudM, i, x, y, z, s * 1.5, s * 0.6, s * 1.2, r * 3, (r - 0.5) * 0.6); cloudM.setColorAt(i, _c.set([0x9aa3ad, 0x868f99, 0xaab2bb][Math.floor(r * 3)])); });
  const NR = 1600;
  const rain = inst(scene, new THREE.BoxGeometry(0.05, 1.8, 0.05), kit.mat(0xdde6ee, { transparent: true, opacity: 0.55 }), NR, false);
  const rRn = rng(71), rainP = []; for (let n = 0; n < NR; n++) rainP.push([rRn() * 2 - 1, rRn(), rRn() * 2 - 1, 0.7 + rRn() * 0.6]);
  const boltM = new THREE.MeshBasicMaterial({ color: 0xf4f6ff, fog: false });
  const bolts = []; for (let b = 0; b < 3; b++) { const segs = []; for (let s = 0; s < 9; s++) segs.push(unitRod(scene, 1, boltM, 5)); segs.forEach(m => { m.castShadow = false; m.visible = false; }); bolts.push(segs); }
  const boltGlow = new THREE.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.35, fog: false, depthWrite: false });
  const boltsG = bolts.map(() => { const segs = []; for (let s = 0; s < 9; s++) { const m = unitRod(scene, 1, boltGlow, 5); m.castShadow = false; m.visible = false; segs.push(m); } return segs; });
  const drawBolt = (b, from, to, seed, w, k) => {
    const r = rng(seed), pts = [from.clone()]; for (let s = 1; s < 9; s++) { const u = s / 9, p = from.clone().lerp(to, u); const sp = from.distanceTo(to) * 0.07; p.x += (r() - 0.5) * sp; p.z += (r() - 0.5) * sp; pts.push(p); } pts.push(to.clone());
    const n = Math.max(0, Math.min(9, Math.ceil(k * 9)));
    bolts[b].forEach((m, s) => { m.visible = s < n; if (m.visible) { setRod(m, pts[s], pts[s + 1]); m.scale.x = m.scale.z = w; } });
    boltsG[b].forEach((m, s) => { m.visible = s < n; if (m.visible) { setRod(m, pts[s], pts[s + 1]); m.scale.x = m.scale.z = w * 4; } });
  };
  const hideBolt = b => { bolts[b].forEach(m => (m.visible = false)); boltsG[b].forEach(m => (m.visible = false)); };
  // down-conductor glow (S15): along the even-ring vertex line facing the camera side
  const condPts = [V3(0, TS, 0), V3(0, FR_TOP, 0), V3(0, TC, 0)]; for (let k = NK; k >= 0; k -= 2) condPts.push(ringP(k, 1, 0.5)); condPts.push(V3(ringP(0, 1, 0.5).x, 0.2, ringP(0, 1, 0.5).z));
  condPts[1] = V3(frP(0, FR_TOP).x, FR_TOP, frP(0, FR_TOP).z); condPts[2] = V3(frP(0, TC).x, TC, frP(0, TC).z);
  const condM = rodInst(scene, new THREE.MeshBasicMaterial({ color: 0xfff2a0, fog: false }), condPts.length - 1, 6, false);
  const condG = rodInst(scene, new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.35, fog: false, depthWrite: false }), condPts.length - 1, 6, false);
  const condLen = []; { let L = 0; condLen.push(0); for (let i = 1; i < condPts.length; i++) { L += condPts[i].distanceTo(condPts[i - 1]); condLen.push(L); } }
  const setCond = k => { const Lk = k * condLen[condLen.length - 1]; for (let i = 0; i < condPts.length - 1; i++) { const a = condPts[i], b = condPts[i + 1]; if (Lk <= condLen[i]) { setRodI(condM, i, V3(0, -500, 0), V3(0, -499.9, 0), 0.001); setRodI(condG, i, V3(0, -500, 0), V3(0, -499.9, 0), 0.001); continue; } const f = Math.min(1, (Lk - condLen[i]) / (condLen[i + 1] - condLen[i])), e = a.clone().lerp(b, f); setRodI(condM, i, a, e, 0.45); setRodI(condG, i, a, e, 1.6); } condM.instanceMatrix.needsUpdate = true; condG.instanceMatrix.needsUpdate = true; };
  // wind streaks + swirls
  const NW = 120, windM = inst(scene, new THREE.BoxGeometry(1, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, fog: false }), NW, false);
  const rWd = rng(61), windP = []; for (let n = 0; n < NW; n++) windP.push([rWd(), rWd(), rWd(), 14 + rWd() * 26, rWd()]);
  const swirlGeo = new THREE.TorusGeometry(1, 0.16, 5, 28, Math.PI * 1.55); swirlGeo.rotateX(Math.PI / 2);
  const NSW = 40, swirlM = inst(scene, swirlGeo, new THREE.MeshBasicMaterial({ color: 0xe9f6ff, transparent: true, opacity: 0.95, fog: false, side: THREE.DoubleSide }), NSW, false);

  // ---------------- Gus + lift (S16) ----------------
  const GS = 0.7, GF = 0.48;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const tubeP = y => V3(0, y, rC(y) + 1.8);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); tube.geometry.translate(0, 0.5, 0); scene.add(tube); tube.visible = false; setRod(tube, tubeP(130), tubeP(TB));
  const tubeRails = [unitRod(scene, 0.12, kit.mat(0xdfe6ea)), unitRod(scene, 0.12, kit.mat(0xdfe6ea))]; tubeRails.forEach((m, i) => { setRod(m, tubeP(130).add(V3(i ? 1.2 : -1.2, 0, 0)), tubeP(TB).add(V3(i ? 1.2 : -1.2, 0, 0))); m.visible = false; });
  const tubeRings = []; for (let i = 0; i < 24; i++) { const y = 130 + i * 5; const m = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.08, 4, 12), kit.mat(0xdfe6ea)); m.rotation.x = Math.PI / 2; m.position.copy(tubeP(y)); scene.add(m); m.visible = false; tubeRings.push(m); }
  const car = new THREE.Group(); scene.add(car); car.visible = false;
  kit.box(car, [1.5, 2.0, 1.5], 0xf6f2ea, [0, -1.0, 0]); kit.box(car, [1.55, 1.1, 1.55], 0x3a5a78, [0, -0.25, 0], { emissive: 0x335577, emissiveIntensity: 0.6 }); kit.box(car, [1.6, 0.25, 1.6], 0xff8a3d, [0, 1.0, 0], { emissive: 0xff5a10, emissiveIntensity: 0.5 }); kit.person(car, [-0.3, -1.0, 0.2], 0.6); kit.person(car, [0.35, -1.0, -0.1], 0.6);
  const carStreak = []; for (let i = 0; i < 6; i++) { const m = kit.box(scene, [0.12, 3, 0.12], 0xffffff, [0, 0, 0], { center: true }); m.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }); m.visible = false; carStreak.push(m); }
  const LIFT_T0 = () => wt(/races/i, 16, 0.3) + 0.6;
  const carY = t => 130 + (TB - 3 - 130) * ease.inOut(clamp((t - LIFT_T0()) / 1.7));
  const gusGagP = t => { const u = clamp((t - T0(16)) / D(16)); const y = 150 + 14 * u; return V3(4.2 + Math.sin(t * 2.1) * 0.25, y + Math.sin(t * 7) * 0.25, rC(y) + 3.4); };
  const GUS_FINAL = railMid.clone().add(V3(0, 1.1, 0));

  // ---------------- overlays ----------------
  const lab = (txt, h = 2) => kit.label(scene, txt, [0, 0, 0], h);
  const L = {
    most: lab('MOST DAYS'), plain: lab('PLAIN BOX'), weak: lab('WEAK ROCK'), raft: lab('4 m RAFT'), piles: lab('DEEP PILES'),
    m3: lab('20,000 m³'), pools: lab('≈ 8 OLYMPIC POOLS'), cols: lab('8 MEGA-COLUMNS'), core: lab('CONCRETE CORE'), outr: lab('OUTRIGGERS'), lv3: lab('3 LEVELS'),
    tri: lab('TRIANGULAR GLASS'), spire: lab('160 m SPIRE'), tele: lab('TELESCOPING'), ms: lab('10 m/s'), m679: lab('679 m'),
    warn: kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }),
    title: kit.label(scene, 'MERDEKA 118', [0, 0, 0], 4),
    sub: kit.label(scene, 'Kuala Lumpur, Malaysia', [0, 0, 0], 2, { weight: 700 }),
  };
  const B = { re: kit.bubble(scene, 'Rematch?', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  Object.values(L).concat(Object.values(B)).forEach(o => (o.visible = false));
  const dimRod = unitRod(scene, 0.35, kit.mat(0xff6b3d)); dimRod.visible = false; dimRod.castShadow = false;
  const raftDim = unitRod(dio, 0.35, kit.mat(0xff6b3d)); raftDim.visible = false;
  const pk = (t, t0, d = 0.4) => (t < t0 ? 0 : prog(t, t0, d, ease.back));
  const shownL = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };

  // ---------------- timeline helpers ----------------
  const stormAt = t => (t < T0(2) || inS(t, 15) ? 1 : 0);
  const rainAt = t => (inS(t, 1) || inS(t, 15) ? 1 : 0);
  const strikes = [
    { t: T0(1) + 0.35, b: 0, to: () => { const c = cityTowers[3]; return V3(c.x, c.h + 3, c.z); }, from: V3(-120, 470, -360), seed: 3 },
    { t: wt(/lightning/i, 1, 1.2), b: 1, to: () => { const c = cityTowers[8]; return V3(c.x, c.h + 3, c.z); }, from: V3(60, 470, -420), seed: 7 },
    { t: T0(1) + 2.4, b: 2, to: () => { const c = cityTowers[14]; return V3(c.x, c.h + 3, c.z); }, from: V3(-260, 470, -200), seed: 11 },
    { t: wt(/lightning/i, 15, 0.8), b: 0, to: () => V3(0, TS + 0.5, 0), from: V3(-90, 520, -120), seed: 17 },
    { t: wt(/strikes/i, 15, 2.2), b: 1, to: () => V3(0, TS + 0.5, 0), from: V3(110, 520, -80), seed: 23 },
  ];
  const flashAt = t => { let f = 0; strikes.forEach(s => { const d = t - s.t; if (d > 0 && d < 0.35) f = Math.max(f, 1 - d / 0.35); }); return f; };
  const towerPhase = t => (t < T0(2) ? 'lot' : t < T0(4) ? 'box' : t < T0(7) ? 'dio' : t < T0(11) ? 'xray' : 'crystal');
  const swayBox = t => (inS(t, 3) ? Math.sin((t - T0(3)) * 3.0) * 0.03 * prog(t, T0(3) + 0.5, 1.2) : 0);

  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6); setGolden(gk);
    const st = stormAt(t), fl = flashAt(t);
    if (scene.background !== stormTex && scene.background !== flashTex) baseBg = scene.background;
    scene.background = st ? (fl > 0.4 ? flashTex : stormTex) : baseBg;
    scene.fog.color.copy(fogDay).lerp(fogGold, gk).lerp(fogStorm, st);
    hemi.intensity = (1.5 - 0.5 * gk) * (st ? 0.7 + fl * 0.9 : 1); sun.intensity = 2.6 * (st ? 0.45 : 1);
    cloudM.visible = !!st;
    const ph = towerPhase(t);
    hoard.visible = ph === 'lot'; lotPave.visible = true;

    // naive box
    box.visible = ph === 'box' || (inS(t, 11) && t < T0(11) + 2.6);
    if (inS(t, 2)) { const k = prog(t, T0(2) + 0.2, 2.6, ease.out); box.position.y = -BH * (1 - Math.floor(k * 60) / 60); box.rotation.z = 0; }
    else if (inS(t, 3)) { box.position.y = 0; box.rotation.z = swayBox(t); }
    else if (inS(t, 11)) { const k = prog(t, T0(11) + 0.3, 2.2, ease.inOut), yc = k * BH; box.position.y = yc; box.scale.y = Math.max(0.001, 1 - k); box.rotation.z = 0; }
    if (!inS(t, 11)) box.scale.y = 1;

    // crystal tiers
    const tierK = k => (t < T0(11) ? 0 : inS(t, 11) ? prog(t, T0(11) + 0.35 + k * 0.17, 0.45, ease.back) : 1);
    tiers.forEach((m, k) => { const s = tierK(k); m.visible = s > 0.001; m.scale.set(Math.max(0.001, s), 1, Math.max(0.001, s)); });
    const tierOn = k => tierK(k) > 0.99;
    ribM.visible = ph === 'crystal'; if (ribM.visible) { setRibs(tierOn); ribM.instanceMatrix.needsUpdate = true; }
    crownCap.visible = tierOn(NK);

    // x-ray structure
    xr.visible = ph === 'xray';
    if (xr.visible) {
      let B = 0, coreK = 1, colK = 0, outK = [0, 0, 0], slabK = 1;
      if (inS(t, 7)) { B = Math.sin((t - T0(7)) * 3.4) * 20 * prog(t, T0(7) + 0.2, 0.6); }
      else if (inS(t, 8)) { coreK = prog(t, T0(8) + 0.1, 1.3, ease.out); slabK = coreK; colK = prog(t, wt(/eight|8/i, 8, 1.9) - 0.3, 1.4, ease.out); }
      else if (inS(t, 9, 10)) { colK = 1; outK = [inS(t, 10) ? prog(t, T0(10) + 0.2, 0.6, ease.back) : 0, prog(t, wt(/trusses/i, 9, 1.3), 1.0, ease.out), inS(t, 10) ? prog(t, T0(10) + 0.5, 0.6, ease.back) : 0];
        if (inS(t, 10)) B = Math.sin((t - T0(10)) * 4) * 1.2; }
      updXR(B, coreK, colK, outK, slabK);
      outM.material.emissiveIntensity = inS(t, 10) ? 0.4 + 0.4 * Math.sin(t * 8) : 0.25;
    }

    // spire
    spire.visible = t >= T0(13);
    if (spire.visible) {
      const nT = inS(t, 13) ? Math.floor(clamp((t - T0(13) - 0.2) / 2.2) * FR_T + 0.999) : FR_T; setFrame(nT);
      const e1 = t < T0(14) ? 0 : inS(t, 14) ? prog(t, T0(14) + 0.5, 1.4, ease.inOut) : 1, e2 = t < T0(14) ? 0 : inS(t, 14) ? prog(t, T0(14) + 2.0, 1.4, ease.inOut) : 1;
      setTele(e1, e2); secA.visible = t >= T0(14); secB.visible = t >= T0(14); tipBall.visible = t >= T0(14);
      const pumping = inS(t, 14) && ((e1 > 0 && e1 < 1) || (e2 > 0 && e2 < 1)); jacks.forEach((j, q) => { j.visible = inS(t, 13, 14); j.scale.y = pumping ? 1 + 0.5 * Math.sin(t * 14 + q) : 1; });
    }

    // diorama
    dio.visible = ph === 'dio';
    if (dio.visible) {
      stub.visible = inS(t, 4); topMid.visible = inS(t, 4);
      const sink = inS(t, 4) ? prog(t, T0(4) + 0.9, 2.4, ease.inOut) : 0;
      stub.position.y = -6 * sink + 85; stub.rotation.z = -0.05 * sink;
      cracks.forEach((m, i) => { const k = inS(t, 4) ? prog(t, T0(4) + 1.2 + i * 0.12, 0.9, ease.out) : 0; m.visible = k > 0.01; m.scale.x = Math.max(0.01, m.userData.L * k); });
      PILES.forEach((p, i) => { const k = inS(t, 4) ? 0 : inS(t, 5) ? prog(t, T0(5) + 0.5 + p.n * 0.055, 0.55, ease.in) : 1; const top = lerp(RAFT_Y0 + 42, RAFT_Y0, k); setRodI(pileM, i, V3(p.x, top - 30, p.z), V3(p.x, top, p.z), 1.1); });
      pileM.instanceMatrix.needsUpdate = true; pileM.visible = !inS(t, 4);
      const rf = inS(t, 4) ? 0 : inS(t, 5) ? 0.6 * prog(t, wt(/raft/i, 5, 1.0) + 0.6, 1.8, ease.out) : 0.6 + 0.4 * prog(t, T0(6) + 0.6, 3.6, ease.inOut);
      raft.visible = rf > 0.01; raft.position.y = RAFT_Y0; raft.scale.y = Math.max(0.01, rf * RAFT_H); raftEdge.visible = raft.visible; raftEdge.position.y = RAFT_Y0 + rf * RAFT_H;
      mixers.forEach((m, n) => { m.visible = inS(t, 5, 6); const u = inS(t, 6) ? clamp((t - T0(6)) / D(6)) : 0; m.position.set(50 + n * 11 - u * 14 * (n ? 1 : 0), 0, FZ + 10 + (n % 2) * 4); m.rotation.y = 0; m.userData.drum.rotation.x = t * 3 + n; });
      boom.forEach(m => (m.visible = inS(t, 6)));
      if (inS(t, 6)) { const a = V3(48, 3.5, FZ + 10), b = V3(28, 22 + Math.sin(t * 1.3) * 0.8, FZ + 12), c = V3(6 + Math.sin(t * 0.9) * 6, 14, FZ + 12), d = V3(c.x, RAFT_Y0 + RAFT_H * 0.95, FZ + 12); setRod(boom[0], a, b); setRod(boom[1], b, c); setRod(boom[2], c, d);
        pour.forEach((p, n) => { p.m.visible = true; const u = (t * 1.6 + p.ph) % 1; p.m.position.set(c.x + Math.sin(n) * 0.2, lerp(c.y, raft.position.y + raft.scale.y, u), c.z + Math.cos(n) * 0.2); }); }
      else pour.forEach(p => (p.m.visible = false));
      dioCars.forEach((c, n) => { const L0 = 300, x = -150 + (((n * 61 + t * (n % 2 ? 9 : -8)) % L0) + L0) % L0; c.position.set(x, 0, FZ + 30 + (n % 2) * 4); c.rotation.y = n % 2 ? 0 : Math.PI; c.visible = Math.abs(x) > 46 || inS(t, 4); });
      dioPeople.forEach((p, n) => { const x = -80 + n * 6 + Math.sin(t * 0.8 + n) * 2; p.position.set(x, 0, FZ + 4 + (n % 3) * 2); p.visible = Math.abs(x) > 44; });
    }

    // lightning
    [0, 1, 2].forEach(hideBolt);
    strikes.forEach(s => { const d = t - s.t; if (d >= -0.06 && d < 0.32) drawBolt(s.b, s.from, s.to(), s.seed + Math.floor(t * 20), 0.9 + 0.5 * Math.sin(t * 60), clamp((d + 0.06) / 0.08)); });
    const condK = inS(t, 15) ? prog(t, wt(/lightning/i, 15, 0.8) + 0.05, 1.3, ease.out) : 0;
    condM.visible = condG.visible = condK > 0.01; if (condM.visible) { setCond(condK); condG.material.opacity = 0.25 + 0.2 * Math.sin(t * 30); }

    // wind streaks + swirls
    const windOn = inS(t, 3) || inS(t, 7) || inS(t, 10) || inS(t, 12);
    windM.visible = windOn;
    if (windOn) {
      const yc = inS(t, 3) ? 150 : inS(t, 7) ? 170 : inS(t, 10) ? 150 : 140, ys = inS(t, 12) ? 200 : 230;
      windP.forEach(([a, b, c, len, r], i) => { const x = -160 + (((a * 320 + t * (70 + r * 50)) % 320) + 320) % 320, y = yc + (b - 0.5) * ys, side = c < 0.5 ? -1 : 1, z = side * (rC(clamp(y, 0, TB)) + 6 + (c < 0.5 ? c : c - 0.5) * 70); setI(windM, i, x, y, z, len, 1, 1); });
      windM.instanceMatrix.needsUpdate = true;
    }
    const swOn = inS(t, 3) || inS(t, 12);
    swirlM.visible = swOn;
    if (swOn) {
      for (let n = 0; n < NSW; n++) {
        if (inS(t, 3)) {   // regular street of alternating vortices behind the box
          const per = 1.1, idx = n % 8, lvl = Math.floor(n / 8), u = (((t - T0(3)) / per + idx / 8) % 1 + 1) % 1, side = (Math.floor((t - T0(3)) / per + idx / 8) + idx) % 2 ? 1 : -1;
          const y = 50 + lvl * 50, x = BW / 2 + 4 + u * 110, s = 8 + u * 12;
          setI(swirlM, n, x, y, side * (BW / 2 + 2 + u * 10), s, s, s, t * 4 * side);
        } else {           // scattered small swirls of all sizes
          const r = rng(n + 90), ox = r(), oy = r(), oz = r(), sp = 0.6 + r() * 0.8, u = ((t * sp * 0.5 + ox) % 1);
          const y = 20 + oy * 220, x = rC(y) + 3 + u * 60, s = 3 + r() * 3.5;
          setI(swirlM, n, x, y, (oz - 0.5) * (rC(y) * 2 + 24 * u), s, s, s, t * (5 + r() * 4) * (oz < 0.5 ? 1 : -1));
        }
      }
      swirlM.instanceMatrix.needsUpdate = true;
    }

    // palms + traffic + people
    updPalms(t, st ? 1 : windOn ? 0.6 : 0.15);
    const far = ph === 'dio';
    cars.forEach((c, n) => { const L0 = 470, v = c.lane > 0 ? c.v : -c.v, z = 62 + (((c.ph * 7 + v * t) % L0) + L0) % L0; c.c.position.set(c.lane * 4, 0, z); c.c.rotation.y = c.lane > 0 ? -Math.PI / 2 : Math.PI / 2; c.c.visible = !far; });
    scoots.forEach((s, n) => { const L0 = 470, v = s.lane > 0 ? s.v : -s.v, z = 62 + (((s.ph * 9 + v * t) % L0) + L0) % L0; s.g.position.set(s.lane * (5.6 + s.off * 0.6), 0, z); s.g.rotation.y = s.lane > 0 ? -Math.PI / 2 : Math.PI / 2; s.g.rotation.x = Math.sin(t * 3 + n) * 0.04; s.g.visible = !far; });
    walkers.forEach((w, n) => { const L0 = 480, z = 64 + (((w.ph * 5 + w.v * t) % L0) + L0) % L0; w.p.position.set(w.side * (11 + w.off), Math.abs(Math.sin(t * 6 + n)) * 0.05, z); w.p.visible = !far; });
    ringCars.forEach((c, n) => { const L0 = 1200, d = -600 + (((c.ph * 3 + c.v * t) % L0) + L0) % L0; const k = c.k; if (k === 0) { c.c.position.set(d, 0, 50); c.c.rotation.y = 0; } else if (k === 1) { c.c.position.set(-d, 0, 58); c.c.rotation.y = Math.PI; } else if (k === 2) { c.c.position.set(50, 0, d); c.c.rotation.y = -Math.PI / 2; } else { c.c.position.set(58, 0, -d); c.c.rotation.y = Math.PI / 2; } c.c.visible = !far; });
    plazaPeople.forEach((q, n) => { const a = q.a + q.v * t; q.p.position.set(Math.cos(a) * q.d, 0, Math.sin(a) * q.d); q.p.visible = !far && t >= T0(11); });

    // lift + Gus gag
    const liftOn = inS(t, 16);
    tube.visible = liftOn; tubeRails.forEach(m => (m.visible = liftOn)); tubeRings.forEach(m => (m.visible = liftOn)); car.visible = liftOn;
    if (liftOn) { const y = carY(t); car.position.copy(tubeP(y)); const v = (carY(t + 0.03) - y) / 0.03; carStreak.forEach((m, i) => { m.visible = v > 15; m.position.copy(tubeP(y - 3 - i * 1.8)).add(V3((i % 3 - 1) * 0.6, 0, 0.9)); m.scale.y = clamp(v / 50, 0.3, 1.6); }); }
    else carStreak.forEach(m => (m.visible = false));
    let gOn = false;
    if (liftOn) {
      gOn = true; gus.scale.setScalar(GS); gus.position.copy(gusGagP(t));
      const looking = t > LIFT_T0() + 0.2;
      gus.rotation.set(0, 0.1 + (looking ? 0.2 : 0), looking ? 0.55 : 0.75);  // body pitched up (climbing), turning toward the lift
      gus.userData.flap(t, true);
    } else if (inS(t, 19)) {
      gOn = true; gus.scale.setScalar(GF); gus.position.copy(GUS_FINAL); gus.position.y += Math.abs(Math.sin((t - T0(19)) * 3.2)) * 0.03;
      const uf = t - T0(19); gus.rotation.set(0, gusYawEnd + Math.sin(t * 1.6) * 0.12, 0); gus.userData.flap(t, (uf > 0.9 && uf < 1.3) || (uf > 2.3 && uf < 2.7));
    }
    gus.visible = gOn;
  });

  // final camera geometry (S19): Gus front three-quarter on the parapet, camera gliding in, tower behind him
  const baseA = Math.atan2(-gDir.x, -gDir.z);                          // camera on the far side from the tower
  const finA = u => baseA + lerp(0.24, 0.08, u), finD = u => lerp(4.7, 4.3, u);
  const gusYawEnd = (() => { const a = finA(0.5) - 0.7; return Math.atan2(-Math.cos(a), Math.sin(a)); })();

  // ---------------- overlays + rain (after the camera moves) ----------------
  const post = (t, cam) => {
    const rOn = rainAt(t);
    rain.visible = !!rOn;
    if (rOn) { rainP.forEach(([a, b, c, s], i) => { const y = ((b - t * 1.9 * s) % 1 + 1) % 1; setI(rain, i, cam.position.x + a * 22, cam.position.y - 11 + y * 24, cam.position.z + c * 22, 1, 1, 1, 0, 0.12, 0.08); }); rain.instanceMatrix.needsUpdate = true; }

    shownL(L.most, t, wt(/most/i, 1, 1.8), T0(2), 0, 0.72, 0.065, cam);
    shownL(L.plain, t, wt(/box/i, 2, 1.8), T0(3), 0, 0.72, 0.065, cam);
    shownL(L.warn, t, wt(/sways/i, 3, 3.4), T0(4), 0, 0.64, 0.13, cam);
    shownL(L.weak, t, wt(/weak/i, 4, 2.0), T0(5), 0, 0.72, 0.065, cam);
    shownL(L.raft, t, wt(/four|^4/i, 5, 2.0), T0(6), 0, 0.72, 0.065, cam);
    shownL(L.piles, t, wt(/piles/i, 5, 3.6), T0(6), 0, -0.72, 0.06, cam);
    shownL(L.m3, t, wt(/thousand|20/i, 6, 1.2), T0(7), 0, 0.74, 0.065, cam);
    shownL(L.pools, t, wt(/olympic/i, 6, 3.6), T0(7), 0, -0.72, 0.06, cam);
    shownL(L.core, t, T0(8) + 0.6, T0(9), 0, -0.72, 0.06, cam);
    shownL(L.cols, t, wt(/eight|8/i, 8, 1.9), T0(9), 0, 0.72, 0.065, cam);
    shownL(L.outr, t, wt(/trusses/i, 9, 1.3), T0(10), 0, 0.72, 0.065, cam);
    shownL(L.lv3, t, wt(/three|3/i, 10, 0.6), T0(11), 0, 0.72, 0.065, cam);
    shownL(L.tri, t, wt(/triangular/i, 11, 2.6), T0(12), 0, 0.72, 0.065, cam);
    shownL(L.spire, t, wt(/hundred|160/i, 13, 2.4), T0(14), 0, 0.72, 0.065, cam);
    shownL(L.tele, t, wt(/telescope/i, 14, 3.2), T0(15), 0, 0.72, 0.065, cam);
    shownL(L.ms, t, wt(/ten|10/i, 16, 1.6), T0(16) + 3.0, 0, 0.72, 0.065, cam);
    shownL(L.title, t, T0(17) + 0.4, T0(19), 0, 0.74, 0.075, cam);
    shownL(L.sub, t, T0(17) + 0.9, T0(19), 0, 0.55, 0.05, cam);
    shownL(L.m679, t, wt(/six|679/i, 17, 1.4), T0(18), 0, -0.72, 0.065, cam);
    // 160 m dimension line beside the spire (S13)
    const dOn = inS(t, 13) && t >= wt(/hundred|160/i, 13, 2.4) - 0.2;
    dimRod.visible = dOn; if (dOn) { const k = prog(t, wt(/hundred|160/i, 13, 2.4) - 0.2, 0.7, ease.out); setRod(dimRod, V3(7, TC, 0), V3(7, TC + (TS - TC) * k, 0)); }
    const rOn2 = inS(t, 5) && t >= wt(/four|^4/i, 5, 2.0) - 0.1;
    raftDim.visible = rOn2; if (rOn2) setRod(raftDim, V3(-44, RAFT_Y0, FZ - 1), V3(-44, RAFT_Y0 + RAFT_H * raft.scale.y / RAFT_H, FZ - 1));
    if (inS(t, 16) && t >= T0(16) + 3.1) { const hp = gus.position.clone().add(V3(0, 1.0, 0)); let [x, y] = toScreen(hp, cam); x = clamp(x + 0.06, -0.8, 0.45); y = clamp(y > 0 ? Math.max(y, 0.22) : Math.min(y, -0.36), -0.9, 0.76); screenPlace(B.re, cam, x, y, 0.07, pk(t, T0(16) + 3.1)); } else B.re.visible = false;
    if (t >= T0(19) + 0.6) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, clamp(hx + 0.12, -0.8, 0.5), Math.min(hy - 0.02, -0.33), 0.07, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
    if (DEBUG && inS(t, 19)) {
      gus.updateMatrixWorld(true);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const pv = V3();
      gus.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { pv.fromBufferAttribute(a, i); o.localToWorld(pv); pv.project(cam); x0 = Math.min(x0, pv.x); x1 = Math.max(x1, pv.x); y0 = Math.min(y0, pv.y); y1 = Math.max(y1, pv.y); } });
      const bc = gus.localToWorld(V3(0, 0.6, 0)).project(cam);
      const clear = kit.isClear(scene.children.filter(o => o.isMesh && o !== gus), cam.position.toArray(), GUS_FINAL.toArray(), 1.0);
      console.error(`GUS t=${t.toFixed(2)} width=${((x1 - x0) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - y1) / 2 * 100).toFixed(1)}% clear=${clear}`);
    }
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1) => (t, u) => { const k = K(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  // S0 hook: fast low run up the shophouse street toward the empty lot, scooters streaming past
  dir.follow(0, (t, u) => { const z = lerp(330, 150, u), x = 2.6 + 1.2 * Math.sin(t * 1.4); return { pos: [x, 2.4 + Math.sin(t * 3) * 0.15 + u * 1.2, z], look: [x * 0.4 - 1, 4 + u * 3, z - 40] }; });
  // S1 storm: low by the lot, looking up at towers and clouds, bolts hitting the skyline
  dir.follow(T0(1), lin([10, 3, 120], [-6, 9, 96], [-30, 60, -200], [10, 90, -220]));
  // S2 the box shoots up: camera at the plaza edge tilting up with it
  dir.follow(T0(2), (t, u) => { const k = K(u), kb = prog(t, T0(2) + 0.2, 2.6, ease.out), top = Math.max(10, BH * Math.floor(kb * 60) / 60); return { pos: [lerp(22, 64, k), lerp(4, 16, k), lerp(68, 44, k)], look: [0, Math.min(top * 0.42, 120), 0] }; });
  // S3 mid-height orbit round the rocking box, swirls peeling off
  dir.follow(T0(3), (t, u) => { const k = K(u), a = lerp(1.15, 0.55, k), r = lerp(150, 120, k); return { pos: [Math.sin(a) * r, lerp(130, 160, k), Math.cos(a) * r], look: [30, 140, 0] }; });
  // S4 the cutaway: the box sinks into weak rock, cracks spread
  dir.follow(T0(4), (t, u) => { const k = K(u); return { pos: [lerp(-34, 18, k), lerp(-12, -20, k), FZ - lerp(64, 50, k)], look: [lerp(-12, 6, k), lerp(-16, -22, k), FZ] }; });
  // S5 piles drop, the raft fills
  dir.follow(T0(5), (t, u) => { const k = K(u); return { pos: [lerp(42, -26, k), lerp(8, -6, k), FZ - lerp(50, 38, k)], look: [lerp(16, -10, k), -14, FZ + 8] }; });
  // S6 mixer convoy, pump boom, raft rises
  dir.follow(T0(6), (t, u) => { const k = K(u); return { pos: [lerp(104, 46, k), lerp(7, 10, k), FZ - lerp(14, 8, k)], look: [lerp(76, 16, k), 1, FZ + 12] }; });
  // S7 x-ray tower whipping like a fishing rod
  dir.follow(T0(7), (t, u) => { const k = K(u), a = lerp(0.7, -0.2, k), r = lerp(175, 145, k); return { pos: [Math.sin(a) * r, lerp(120, 150, k), Math.cos(a) * r], look: [0, 160, 0] }; });
  // S8 low at the base: core rises, mega-columns climb
  dir.follow(T0(8), (t, u) => { const k = K(u), a = lerp(0.2, 0.9, k), r = lerp(70, 58, k); return { pos: [Math.sin(a) * r, lerp(8, 30, k), Math.cos(a) * r], look: [0, lerp(40, 110, k), 0] }; });
  // S9–S10 close at an outrigger floor, then up and out to see all three levels
  dir.follow(T0(9), (t, u) => {
    if (t < T0(10)) { const k = K(clamp((t - T0(9)) / D(9))), a = lerp(0.25, 0.85, k), r = lerp(36, 31, k); return { pos: [Math.sin(a) * r, lerp(136, 155, k), Math.cos(a) * r], look: [0, 149, 0] }; }
    const k = K(clamp((t - T0(10)) / (T0(11) - T0(10)))), a = lerp(0.85, 1.1, k), r = lerp(70, 200, k), bl = prog(t, T0(10), 0.8, ease.inOut);
    return { pos: [Math.sin(a) * lerp(40, r, bl), lerp(155, 140, bl), Math.cos(a) * lerp(40, r, bl)], look: [0, lerp(149, 140, bl), 0] };
  });
  // S11–S12 rising alongside as the facets flip on, then the wind scatters
  dir.follow(T0(11), (t, u) => {
    if (t < T0(12)) { const k = K(clamp((t - T0(11)) / D(11))), a = lerp(-0.5, -0.15, k); return { pos: [Math.sin(a) * 75, lerp(30, 200, k), Math.cos(a) * 75], look: [0, lerp(40, 190, k), 0] }; }
    const k = K(clamp((t - T0(12)) / (T0(13) - T0(12)))), a = lerp(-0.15, 0.45, k), r = lerp(75, 150, prog(t, T0(12), 1.0));
    return { pos: [Math.sin(a) * r, lerp(200, 150, k), Math.cos(a) * r], look: [20, lerp(190, 140, k), 0] };
  });
  // S13–S14 up the crown: the frame climbs, then the top sections telescope out
  dir.follow(T0(13), (t, u) => {
    if (t < T0(14)) { const k = K(clamp((t - T0(13)) / D(13))), a = lerp(-0.1, 0.9, k); return { pos: [Math.sin(a) * lerp(46, 36, k), lerp(236, 286, k), Math.cos(a) * lerp(46, 36, k)], look: [0, lerp(250, 290, k), 0] }; }
    const k = K(clamp((t - T0(14)) / (T0(15) - T0(14)))), a = lerp(0.9, 2.5, k);
    return { pos: [Math.sin(a) * lerp(30, 34, k), lerp(334, 344, k), Math.cos(a) * lerp(30, 34, k)], look: [0, lerp(292, 300, k), 0] };
  });
  // S15 storm returns: bolt to the spire, current races down to the ground
  dir.follow(T0(15), (t, u) => { const k = K(u), a = lerp(0.95, 0.75, k), r = lerp(210, 180, k); return { pos: [Math.sin(a) * r, lerp(150, 120, k), Math.cos(a) * r], look: [0, lerp(220, 170, k), 0] }; });
  // S16 Gus vs the lift: below Gus, looking up along the facade and the glass shaft
  dir.follow(T0(16), (t, u) => { const g = gusGagP(t); return { pos: [g.x + 3.2 - u * 0.5, g.y - 0.5, g.z + 4.6 - u * 0.4], look: [g.x - 1.3, g.y + 1.7, g.z - 1.6] }; });
  // S17 golden reveal: sweep round the tower over the rooftops
  dir.follow(T0(17), (t, u) => { const k = 0.3 * K(u) + 0.7 * u, a = lerp(1.45, 0.3, k), r = lerp(320, 285, k); return { pos: [Math.sin(a) * r, lerp(100, 140, k), Math.cos(a) * r], look: [0, lerp(170, 185, k), 0] }; });
  // S18 golden close glide up the faceted glass toward the spire
  dir.follow(T0(18), (t, u) => { const k = K(u), y = lerp(150, 236, k), a = lerp(0.3, 0.55, k), r = rC(y) + 16; return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, y + 40, 0] }; });
  // S19 final: Gus on the parapet, front three-quarter, camera gliding in; Gus low in frame, tower behind
  dir.follow(T0(19), (t, u) => {
    const g = GUS_FINAL.clone(); g.y += 0.6 * GF;
    const a = finA(u), d = finD(u);
    const pos = g.clone().add(V3(Math.sin(a) * d, lerp(0.3, 0.12, u) * d, Math.cos(a) * d));
    pos.add(V3(Math.sin(t * 2.3) * 0.12, Math.sin(t * 3.1) * 0.05, Math.cos(t * 1.9) * 0.08));
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(0.44 * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  const punchT = [0.15, wt(/most/i, 1, 1.8), wt(/box/i, 2, 1.8), wt(/sways/i, 3, 3.4), wt(/weak/i, 4, 2.0), wt(/four|^4/i, 5, 2.0), wt(/thousand|20/i, 6, 1.2), wt(/olympic/i, 6, 3.6), wt(/rod/i, 7, 2.6), wt(/eight|8/i, 8, 1.9), wt(/twist/i, 9, 0.5), wt(/three|3/i, 10, 0.6), wt(/triangular/i, 11, 2.6), wt(/hundred|160/i, 13, 2.4), wt(/telescope/i, 14, 3.2), wt(/lightning/i, 15, 0.8), wt(/ten|10/i, 16, 1.6), T0(16) + 3.1, wt(/six|679/i, 17, 1.4), T0(17) + 0.4];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/most/i, 1, 1.8), wt(/box/i, 2, 1.8), wt(/sways/i, 3, 3.4), wt(/weak/i, 4, 2.0), wt(/four|^4/i, 5, 2.0), wt(/piles/i, 5, 3.6), wt(/thousand|20/i, 6, 1.2), wt(/olympic/i, 6, 3.6), T0(8) + 0.6, wt(/eight|8/i, 8, 1.9), wt(/trusses/i, 9, 1.3), wt(/three|3/i, 10, 0.6), wt(/triangular/i, 11, 2.6), wt(/hundred|160/i, 13, 2.4), wt(/telescope/i, 14, 3.2), wt(/ten|10/i, 16, 1.6), T0(16) + 3.1, T0(17) + 0.4, wt(/six|679/i, 17, 1.4), T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  strikes.forEach(s => sfx.push({ t: s.t, type: 'thud' }));
  sfx.push({ t: T0(2) + 2.8, type: 'thud' }, { t: wt(/fix/i, 5, 0.3), type: 'ding' }, { t: LIFT_T0() + 1.7, type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

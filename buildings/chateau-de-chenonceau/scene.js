// Château de Chenonceau (Cher, Loire Valley) — scene + shot list.
// One block per script sentence (T0(i) = start of sentence i).
// World: river Cher along x (flows toward +x), water y = 0, north bank z < -40, south bank z > 44 (ground y = 2.5).
// Main block on old mill piers at x -10..10, z -38..-20. Bridge (5 arches) z -20..44, gallery z -20..40 on top (deck y = 8).
import { withFollow, screenPlace, toScreen, inst, setRod, unitRod } from './lib.js';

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
  const boxGeo = (w, h, d, y0 = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y0 + h / 2, 0); return g; };
  const gableRoof = (parent, w, len, h, [x, y, z], alongX, material) => { const sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); if (alongX) g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // ---------------- palette ----------------
  const tufa = kit.mat(0xefe6d0), tufaD = kit.mat(0xd9ceb4), slate = kit.mat(0x4d5866), slateD = kit.mat(0x3e4753);
  const glassM = kit.mat(0x2f3e4f, { roughness: 0.25 }), woodD = kit.mat(0x4a3626), lead = kit.mat(0x6d7682);
  const grassM = kit.mat(0x9ccf7a), lawnM = kit.mat(0x8fc56c), gravelM = kit.mat(0xe8dcc0), bedM = kit.mat(0x7a5a3e);
  const GY = 2.5, ZN = -40, ZSB = 44;

  // ---------------- ground, river ----------------
  const landBox = (x0, x1, z0, z1, top = GY, m = grassM, bot = -4) => { const b = kit.box(scene, [x1 - x0, top - bot, z1 - z0], 0, [(x0 + x1) / 2, bot, (z0 + z1) / 2], { material: m }); b.castShadow = false; return b; };
  landBox(-900, 900, -900, ZN);                 // north bank
  landBox(-900, 900, ZSB, 900);                 // south bank
  landBox(-900, 900, ZN, ZSB, -3, kit.mat(0x8a7a5e), -6);   // riverbed
  const waterM = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true });
  const wPlane = (m, x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const w = new THREE.Mesh(g, m); w.receiveShadow = true; scene.add(w); return w; };
  const XF = 46;                                // fill line (S3)
  const upW = wPlane(waterM, -900, XF, ZN - 0.01, ZSB + 0.01), dnW = wPlane(waterM, XF, 900, ZN - 0.01, ZSB + 0.01);
  const floodM = kit.mat(0x7fb6cf, { roughness: 0.3, metalness: 0.1, unique: true });
  const floodW = wPlane(floodM, -900, XF, -500, 500); floodW.visible = false;

  // wavelets (instanced) on the river near the château
  const wv = [], rW = rng(5);
  for (let n = 0; n < 1500; n++) wv.push({ x: -160 + rW() * 320, z: ZN + 1 + rW() * (ZSB - ZN - 2), s: 0.4 + rW() * 0.8, ph: rW() * 6.28, w: 1.5 + rW() * 1.5, ry: rW() * 6.28, white: rW() < 0.35 });
  const wvGeo = new THREE.ConeGeometry(1, 0.4, 3); wvGeo.scale(1.6, 1, 0.6);
  const wvM = inst(scene, wvGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), wv.length, false);
  wv.forEach((w, i) => wvM.setColorAt(i, _c.set(w.white ? 0xf4fbff : 0x9fd0e6)));
  // current streaks
  const streaks = []; for (let n = 0; n < 160; n++) { const m = kit.box(scene, [3.5, 0.06, 0.18], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; streaks.push({ m, x0: (n * 37.7) % 200, z: ZN + 2 + (n * 13.37) % (ZSB - ZN - 4), v: 9 + (n % 5) * 2 }); }

  // ---------------- avenue of plane trees (hook), forecourt ----------------
  const AV = []; for (let z = -78; z > -470; z -= 7) for (const x of [-7.5, 7.5]) AV.push([x, z]);
  const trunkI = inst(scene, new THREE.CylinderGeometry(0.32, 0.45, 6, 7).translate(0, 3, 0), kit.mat(0xb5a690), AV.length);
  const crownI = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0x5f9c4a), AV.length * 2);
  AV.forEach(([x, z], i) => { setI(trunkI, i, x, GY, z); setI(crownI, i * 2, x, GY + 7.5, z, 3.6, 3.0, 3.6, i); setI(crownI, i * 2 + 1, x * 0.75, GY + 9.2, z + 2, 2.6, 2.2, 2.6, i * 2); });
  kit.box(scene, [8, 0.1, 400], 0, [0, GY, -270], { material: gravelM }).castShadow = false;
  [-10.5, 10.5].forEach(x => kit.box(scene, [3, 0.12, 400], 0, [x, GY, -270], { material: lawnM }).castShadow = false);
  // forecourt + Marques tower
  kit.box(scene, [44, 0.12, 34], 0, [0, GY, -57], { material: gravelM }).castShadow = false;
  const marques = new THREE.Group(); marques.position.set(-16, GY, -54); scene.add(marques);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 15, 16), tufa); c.position.y = 7.5; c.castShadow = true; marques.add(c);
    const r = new THREE.Mesh(new THREE.ConeGeometry(4.6, 7, 16), slate); r.position.y = 18.5; r.castShadow = true; marques.add(r);
    for (let k = 0; k < 6; k++) { const a = k * 1.05; kit.box(marques, [1.0, 1.6, 0.3], 0, [Math.sin(a) * 4.1, 9 + (k % 2) * 3, Math.cos(a) * 4.1], { material: glassM }).rotation.y = a; } }
  // visitors walking the avenue / forecourt
  const walkers = []; for (let n = 0; n < 26; n++) walkers.push({ p: kit.person(scene, [0, GY, 0], 1), x: (n % 2 ? 1 : -1) * (0.8 + (n % 3) * 0.9), z0: -80 - (n * 13.7) % 360, v: (n % 3 === 0 ? -1 : 1) * (1.2 + (n % 4) * 0.15) });

  // ---------------- gardens (north bank): parterres, topiary, forest ----------------
  const topi = [];
  const parterre = (x0, x1, z0, z1) => {
    kit.box(scene, [x1 - x0, 0.15, z1 - z0], 0, [(x0 + x1) / 2, GY, (z0 + z1) / 2], { material: gravelM }).castShadow = false;
    const nx = 4, nz = 3, gw = (x1 - x0) / nx, gd = (z1 - z0) / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const cx = x0 + gw * (a + 0.5), cz = z0 + gd * (b + 0.5);
      kit.box(scene, [gw - 2.4, 0.4, gd - 2.4], 0, [cx, GY, cz], { material: lawnM }).castShadow = false;
      kit.box(scene, [gw - 5, 0.5, 0.8], 0, [cx, GY, cz], { material: bedM }).castShadow = false;
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) topi.push([cx + dx * (gw / 2 - 1.2), cz + dz * (gd / 2 - 1.2)]);
    }
  };
  parterre(22, 90, -110, -46);      // east garden
  parterre(-74, -26, -100, -64);    // west garden
  const topiI = inst(scene, new THREE.ConeGeometry(0.7, 2.2, 6).translate(0, 1.1, 0), kit.mat(0x3f7a3c), topi.length);
  topi.forEach(([x, z], i) => setI(topiI, i, x, GY, z));
  // fountain
  { const f = kit.box(scene, [6, 0.6, 6], 0xd9ceb4, [56, GY, -78]); void f; }
  const jets = []; for (let n = 0; n < 14; n++) { const m = kit.box(scene, [0.25, 0.25, 0.25], 0xeaf6ff, [0, 0, 0], { center: true }); m.castShadow = false; jets.push(m); }
  // forest
  const forest = [], rF = rng(17);
  const addForest = (x0, x1, z0, z1, n) => { for (let k = 0; k < n; k++) { const x = x0 + rF() * (x1 - x0), z = z0 + rF() * (z1 - z0); forest.push([x, z, 1.6 + rF() * 1.4]); } };
  addForest(-260, -80, -200, -48, 220); addForest(100, 300, -220, -48, 220); addForest(-40, 100, -230, -120, 90);
  addForest(-260, -40, 60, 260, 240); addForest(40, 300, 60, 260, 240); addForest(-40, 40, 110, 260, 60);
  const fTr = inst(scene, new THREE.CylinderGeometry(0.2, 0.3, 2, 6).translate(0, 1, 0), kit.mat(P.trunk), forest.length);
  const fCr = inst(scene, new THREE.IcosahedronGeometry(1.6, 0), kit.mat(P.tree), forest.length);
  forest.forEach(([x, z, s], i) => { setI(fTr, i, x, GY, z, s, s, s); setI(fCr, i, x, GY + 3.2 * s, z, s, s * 1.1, s, i); fCr.setColorAt(i, _c.set([0x6faa55, 0x5f9c4a, 0x7fb662, 0x4f8a42][i % 4])); });
  // west-garden trees that topple in S2 (separate objects)
  const topple = []; for (let n = 0; n < 9; n++) { const g = new THREE.Group(); g.position.set(-30 - (n % 3) * 7, GY, -68 - Math.floor(n / 3) * 9); scene.add(g); kit.tree(g, [0, 0, 0], 2.2); topple.push({ g, d: n * 0.13, dir: n % 2 ? 1 : -1 }); }

  // ---------------- village (north-west) + road with cars (south bank) ----------------
  const rH = rng(19);
  const cottage = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; scene.add(g); const w = 6 + rH() * 3, h = 4 + rH() * 2; kit.box(g, [w, h, 7], [0xefe6d0, 0xe5dac2, 0xf2ecdd][Math.floor(rH() * 3)], [0, 0, 0]); gableRoof(g, w + 0.6, 7.6, 3.6, [0, h, 0], false, slate); return g; };
  for (let n = 0; n < 26; n++) cottage(-150 - (n % 5) * 14, -240 - Math.floor(n / 5) * 16, (rH() - 0.5) * 0.3);
  kit.box(scene, [1800, 0.1, 7], 0x6c6f73, [0, GY, 92]).castShadow = false;
  const cars = []; for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, GY, 0], P.cars[n % P.cars.length]), x0: n * 70, v: n % 2 ? 13 : -11, z: n % 2 ? 90.5 : 93.5 });
  // south-bank meadow path to the gallery
  kit.box(scene, [5, 0.12, 50], 0, [0, GY, 70], { material: gravelM }).castShadow = false;

  // ---------------- main block on the old mill piers ----------------
  // mill-pier platform: section in z-y extruded along x (flow), with two mill-race arches
  const platform = (() => {
    const sh = new THREE.Shape(); sh.moveTo(-38.5, -3); sh.lineTo(-19.5, -3); sh.lineTo(-19.5, 4.2); sh.lineTo(-38.5, 4.2); sh.lineTo(-38.5, -3);
    for (const zc of [-33.5, -24.5]) { const h = new THREE.Path(); h.moveTo(zc - 2.4, -2); h.lineTo(zc + 2.4, -2); h.lineTo(zc + 2.4, 1.2); h.absarc(zc, 1.2, 2.4, 0, Math.PI, false); h.lineTo(zc - 2.4, -2); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 22, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(11, 0, 0);   // shape x -> world z, extrusion -> world x
    const m = new THREE.Mesh(g, tufaD); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  })();
  const pierGlowM = kit.mat(0xffc46b, { unique: true, emissive: 0xff9a2b, emissiveIntensity: 0 });
  const pierGlow = [-36, -29, -22].map(z => { const b = kit.box(scene, [22.4, 0.5, 1.0], 0, [0, 4.0, z], { material: pierGlowM }); b.castShadow = false; return b; });
  // castle body (moves as a group in S5)
  const castle = new THREE.Group(); scene.add(castle);
  { const g = castle;
    kit.box(g, [20, 11, 18], 0, [0, 4.2, -29], { material: tufa });
    kit.box(g, [20.4, 0.6, 18.4], 0, [0, 15.0, -29], { material: tufaD });
    // hipped roof
    const rg = new THREE.ConeGeometry(1, 1, 4, 1); rg.rotateY(Math.PI / 4); const rf = new THREE.Mesh(rg, slate); rf.scale.set(14.6, 10, 13.2); rf.position.set(0, 15.6 + 5, -29); rf.castShadow = true; g.add(rf);
    kit.box(g, [9, 1.4, 0.5], 0, [0, 25.0, -29], { material: lead });
    // corner turrets
    for (const [x, z] of [[-10, -38], [10, -38], [-10, -20], [10, -20]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 12.5, 14), tufa); c.position.set(x, 4.2 + 6.25 + 1, z); c.castShadow = true; g.add(c);
      const k = new THREE.Mesh(new THREE.ConeGeometry(2.7, 7.5, 14), slate); k.position.set(x, 17.7 + 3.75, z); k.castShadow = true; g.add(k);
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 5), lead); fin.position.set(x, 26, z); g.add(fin);
    }
    // windows (mullioned), dormers, chimneys
    for (const z of [-38.05, -19.95]) for (const x of [-5.5, 0, 5.5]) for (const y of [6.2, 10.6]) kit.box(g, [1.9, 2.8, 0.2], 0, [x, y, z], { material: glassM });
    for (const x of [-10.05, 10.05]) for (const z of [-33, -29, -25]) for (const y of [6.2, 10.6]) kit.box(g, [0.2, 2.8, 1.9], 0, [x, y, z], { material: glassM });
    for (const [x, z, ry] of [[-4.5, -36.6, 0], [4.5, -36.6, 0], [-4.5, -21.4, 0], [4.5, -21.4, 0]]) { const d = new THREE.Group(); d.position.set(x, 15.6, z); d.rotation.y = ry; g.add(d); kit.box(d, [2.2, 3.0, 1.6], 0, [0, 0, 0], { material: tufa }); kit.box(d, [1.3, 1.8, 0.1], 0, [0, 0.5, z < -29 ? -0.82 : 0.82], { material: glassM }); const p = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.2, 4), slate); p.rotation.y = Math.PI / 4; p.position.y = 4.1; p.castShadow = true; d.add(p); }
    for (const [x, z] of [[-6, -31], [6, -27]]) kit.box(g, [1.4, 5, 1.4], 0, [x, 20, z], { material: tufaD });
    // chapel bump (east), front door
    kit.box(g, [5, 9, 7], 0, [12.5, 4.2, -31], { material: tufa });
    kit.box(g, [2.4, 3.6, 0.2], 0, [0, 4.2, -38.15], { material: woodD });
    // short bridge to forecourt
    kit.box(g, [6, 0.8, 4], 0, [0, 3.6, -40], { material: tufaD });
  }
  // the old mill (S5)
  const mill = new THREE.Group(); mill.position.set(0, 4.2, -29); scene.add(mill); mill.visible = false;
  { kit.box(mill, [14, 6, 12], 0xb88a5a, [0, 0, 0]); gableRoof(mill, 13, 15, 5, [0, 6, 0], true, kit.mat(0x8f4a3a));
    kit.box(mill, [2, 3, 0.2], 0x4a3626, [0, 0, -6.05]); }
  const wheel = new THREE.Group(); wheel.position.set(12.6, 1.2, -24.5); scene.add(wheel); wheel.visible = false;
  { const rimM = kit.mat(0x6b4a2e); wheel.add(new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.25, 6, 18), rimM));
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; const p = kit.box(wheel, [1.2, 0.18, 1.8], 0x7a5434, [0, 0, 0], { center: true }); p.position.set(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0); p.rotation.z = a; const sp = kit.box(wheel, [3.4, 0.2, 0.2], 0x6b4a2e, [0, 0, 0], { center: true }); sp.position.set(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0); sp.rotation.z = a; } }

  // ---------------- bridge: 4 river piers + 5 arches ----------------
  const PZ = [-7.2, 5.6, 18.4, 31.2], PW = 3.0, BX = 3.6, DECK = 8;
  const spanEdges = [[-19.5, PZ[0] - PW / 2], [PZ[0] + PW / 2, PZ[1] - PW / 2], [PZ[1] + PW / 2, PZ[2] - PW / 2], [PZ[2] + PW / 2, PZ[3] - PW / 2], [PZ[3] + PW / 2, 44.5]];
  const piers = PZ.map(z => {
    const g = new THREE.Group(); g.position.set(0, 0, z); scene.add(g);
    kit.box(g, [BX * 2, DECK + 4, PW], 0, [0, -4, 0], { material: tufaD });
    return g;
  });
  // cutwaters: triangular prisms (upstream -x, downstream +x), with caps
  const cwShape = new THREE.Shape([new THREE.Vector2(0, -PW / 2), new THREE.Vector2(0, PW / 2), new THREE.Vector2(2.8, 0)]);
  const cwGeo = new THREE.ExtrudeGeometry(cwShape, { depth: 9, bevelEnabled: false }); cwGeo.rotateX(Math.PI / 2); cwGeo.translate(0, 5, 0);  // y from -4 to 5
  const capGeo = new THREE.ConeGeometry(1.0, 1.0, 3);
  const cutwaters = [];
  piers.forEach(g => {
    for (const s of [-1, 1]) {
      const c = new THREE.Group(); c.position.set(s * BX, 0, 0); c.rotation.y = s < 0 ? Math.PI : 0; g.add(c);
      const m = new THREE.Mesh(cwGeo, tufaD); m.castShadow = true; m.receiveShadow = true; c.add(m);
      const cap = kit.box(c, [2.9, 0.35, PW + 0.3], 0, [1.1, 5, 0], { material: tufa });
      void capGeo; void cap;
      cutwaters.push({ c, up: s < 0 });
    }
  });
  const archMeshes = spanEdges.map(([a, b]) => {
    const yS = 1.6, r = (b - a) / 2, sh = new THREE.Shape();
    sh.moveTo(a, DECK); sh.lineTo(a, yS); sh.absarc((a + b) / 2, yS, r, Math.PI, 0, true); sh.lineTo(b, DECK); sh.lineTo(a, DECK);
    // absarc clockwise from left springing over the crown to the right springing
    const g = new THREE.ExtrudeGeometry(sh, { depth: BX * 2, bevelEnabled: false, curveSegments: 18 });
    g.rotateY(-Math.PI / 2); g.translate(BX, 0, 0);
    const m = new THREE.Mesh(g, tufa); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const mid = (a + b) / 2; return { m, mid, a, b };
  });
  // deck cornice + south abutment
  const cornice = kit.box(scene, [BX * 2 + 0.6, 0.5, 64.5], 0, [0, DECK - 0.5, 12.2], { material: tufaD });
  const abut = kit.box(scene, [BX * 2 + 2, DECK + 5, 5], 0, [0, -5, 46], { material: tufaD });

  // ---------------- the gallery (two storeys) ----------------
  const G0 = -20, G1 = 40, GL = G1 - G0, F1 = DECK, F2 = 14.5, F3 = 19.5;
  const gal = new THREE.Group(); scene.add(gal);
  const lower = new THREE.Group(), upper = new THREE.Group(), roof = new THREE.Group();
  gal.add(lower, upper, roof);
  const NW = 9, WSP = GL / NW, WW = 2.2, WY0 = 9.2, WY1 = 13.4;
  const WZ = []; for (let k = 0; k < NW; k++) WZ.push(G0 + WSP * (k + 0.5));
  for (const s of [-1, 1]) {
    const x = s * 3.25;
    kit.box(lower, [0.5, WY0 - F1, GL], 0, [x, F1, (G0 + G1) / 2], { material: tufa });
    kit.box(lower, [0.5, F2 - WY1, GL], 0, [x, WY1, (G0 + G1) / 2], { material: tufa });
    for (let k = 0; k <= NW; k++) {
      const z0 = k === 0 ? G0 : WZ[k - 1] + WW / 2, z1 = k === NW ? G1 : WZ[k] - WW / 2;
      kit.box(lower, [0.5, WY1 - WY0, z1 - z0], 0, [x, WY0, (z0 + z1) / 2], { material: tufa });
      if (k < NW) kit.box(lower, [0.7, 0.3, WW + 0.4], 0, [x + s * 0.1, WY0 - 0.3, WZ[k]], { material: tufaD });
    }
    // upper floor: solid wall with small window panes, cornice
    kit.box(upper, [0.5, F3 - F2, GL], 0, [x, F2, (G0 + G1) / 2], { material: tufa });
    WZ.forEach(z => kit.box(upper, [0.12, 2.2, 1.6], 0, [x + s * 0.27, 16.0, z], { material: glassM }));
    kit.box(upper, [0.9, 0.45, GL + 0.4], 0, [x + s * 0.15, F3 - 0.1, (G0 + G1) / 2], { material: tufaD });
    kit.box(upper, [0.8, 0.35, GL + 0.4], 0, [x + s * 0.1, F2 - 0.1, (G0 + G1) / 2], { material: tufaD });
  }
  // glass panes (lower windows, thin, no shadow)
  const paneM = kit.mat(0xbfe3f2, { transparent: true, opacity: 0.18, roughness: 0.1, unique: true });
  for (const s of [-1, 1]) WZ.forEach(z => { const p = kit.box(lower, [0.05, WY1 - WY0, WW], 0, [s * 3.25, WY0, z], { material: paneM }); p.castShadow = false; });
  // ceiling (underside of the upper floor), beams, end wall + fireplace
  { const c = kit.box(lower, [6.0, 0.3, GL], 0, [0, F2 - 0.3, (G0 + G1) / 2], { material: kit.mat(0x6b4f3a) }); c.castShadow = false;
    for (let z = G0 + 1.5; z < G1; z += 3) kit.box(lower, [6.0, 0.35, 0.35], 0, [0, F2 - 0.65, z], { material: kit.mat(0x4e3828) }).castShadow = false; }
  kit.box(gal, [7.0, F3 - F1, 0.5], 0, [0, F1, G1 + 0.25], { material: tufa });
  kit.box(gal, [2.6, 2.4, 0.3], 0, [0, F1, G1 - 0.1], { material: kit.mat(0x2a2522) });
  kit.box(gal, [3.4, 0.4, 0.6], 0, [0, F1 + 2.4, G1 - 0.2], { material: tufaD });
  kit.box(gal, [1.6, 3.2, 0.1], 0, [0, F1, G0 + 0.08], { material: woodD });
  // roof: triangle section along z + dormers
  { const sh = new THREE.Shape([new THREE.Vector2(-4.1, 0), new THREE.Vector2(4.1, 0), new THREE.Vector2(0, 4.6)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: GL + 0.6, bevelEnabled: false }); g.translate(0, F3, G0 - 0.3);
    const m = new THREE.Mesh(g, slate); m.castShadow = true; roof.add(m);
    for (const s of [-1, 1]) WZ.forEach(z => { const d = new THREE.Group(); d.position.set(s * 2.6, F3, z); roof.add(d); kit.box(d, [1.6, 2.4, 1.4], 0, [0, 0, 0], { material: tufa }); kit.box(d, [0.1, 1.3, 0.8], 0, [s * 0.82, 0.6, 0], { material: glassM }); const p = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 4), slateD); p.rotation.y = Math.PI / 4; p.position.y = 3.1; p.castShadow = true; d.add(p); });
    for (const z of [G0 + 12, G1 - 6]) kit.box(roof, [1.2, 6, 1.4], 0, [0, F3 + 1, z], { material: tufaD }); }
  // south pavilion on the bank
  kit.box(gal, [9, F3 - F1 + 1, 6], 0, [0, F1 - 1, G1 + 3], { material: tufa });
  { const p = new THREE.Mesh(new THREE.ConeGeometry(6.6, 5, 4), slate); p.rotation.y = Math.PI / 4; p.position.set(0, F3 + 2.5, G1 + 3); p.castShadow = true; gal.add(p); }
  const galMeshes = []; gal.traverse(o => o.isMesh && galMeshes.push(o));

  // shutters (inside, two leaves per lower window) and light beams
  const shutters = [];
  for (const s of [-1, 1]) WZ.forEach((z, k) => {
    for (const side of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(s * 2.95, WY0, z + side * WW / 2); scene.add(piv);
      const leaf = kit.box(piv, [0.1, WY1 - WY0, WW / 2], 0, [0, 0, -side * WW / 4], { material: woodD }); leaf.castShadow = true;
      shutters.push({ piv, s, side, k });
    }
  });
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beams = WZ.map(z => { const g = new THREE.PlaneGeometry(1, 1); const m = new THREE.Mesh(g, beamM); m.castShadow = false; scene.add(m);
    // quad from the window (x = 3, y 9.2..13.4) down to the floor (x ~ -0.8)
    const pos = g.attributes.position; const pts = [[3.0, WY1, z - 1.0], [3.0, WY1, z + 1.0], [-1.6, F1 + 0.05, z - 0.2], [-1.6, F1 + 0.05, z + 1.8]];
    // PlaneGeometry vertex order: (-,+), (+,+), (-,-), (+,-)
    pts.forEach((p, i) => pos.setXYZ(i, ...p)); pos.needsUpdate = true; g.computeVertexNormals(); return m; });

  // checkerboard floor tiles (6 x 60)
  const TILES = []; for (let iz = 0; iz < 60; iz++) for (let ix = 0; ix < 6; ix++) TILES.push({ x: -2.5 + ix, z: G0 + 0.5 + iz, black: (ix + iz) % 2 === 0 });
  const tileI = inst(scene, new THREE.BoxGeometry(0.98, 0.08, 0.98), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }), TILES.length, false);
  tileI.castShadow = false; TILES.forEach((tl, i) => tileI.setColorAt(i, _c.set(0xd6cbb6)));
  // gallery visitors
  const galPeople = []; for (let n = 0; n < 14; n++) galPeople.push({ p: kit.person(scene, [0, F1, 0], 1), x: n % 2 ? 1.6 : -1.3, z0: (n * 9.3) % 58, v: (n % 2 ? 1 : -1) * (1.0 + (n % 3) * 0.2) });

  // ---------------- naive props: new wing (S1–S2), earth fill (S3), sweep line (S4) ----------------
  const wing = new THREE.Group(); scene.add(wing);
  { kit.box(wing, [30, 10, 12], 0, [0, 0, 0], { material: tufa }); gableRoof(wing, 13, 30.6, 6, [0, 10, 0], true, slate);
    for (let k = 0; k < 6; k++) for (const y of [2.5, 6.2]) kit.box(wing, [1.6, 2.4, 0.2], 0, [-12.5 + k * 5, y, 6.05], { material: glassM }); }
  wing.visible = false;
  const fill = new THREE.Group(); scene.add(fill);
  const fillM = kit.mat(0x9a7b52);
  { const sh = new THREE.Shape([new THREE.Vector2(-9, -3), new THREE.Vector2(9, -3), new THREE.Vector2(3, 3.6), new THREE.Vector2(-3, 3.6)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: ZSB - ZN + 4, bevelEnabled: false }); g.translate(0, 0, ZN - 2); const m = new THREE.Mesh(g, fillM); m.castShadow = true; m.receiveShadow = true; fill.add(m); }
  fill.position.set(XF + 3, -8, 0);
  const clods = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + (n % 3) * 0.4, 0), fillM); m.castShadow = true; m.visible = false; scene.add(m); clods.push({ m, z: ZN + 2 + (n * 11.3) % (ZSB - ZN - 4), ph: (n * 0.137) % 1 }); }
  const sweepM = kit.mat(0xffb347, { unique: true, emissive: 0xff8a2b, emissiveIntensity: 0.9 });
  const sweep = unitRod(scene, 0.6, sweepM); sweep.visible = false;
  const sweepDots = []; for (let n = 0; n < 12; n++) { const m = kit.box(scene, [1.2, 1.2, 1.2], 0, [0, 0, 0], { center: true, material: sweepM }); m.visible = false; sweepDots.push(m); }

  // ---------------- boats, logs, ducks ----------------
  const makeBoat = (col, len = 6, canopy = false) => {
    const g = new THREE.Group(); scene.add(g); const body = new THREE.Group(); g.add(body);
    kit.box(body, [len, 0.9, 2.0], col, [0, -0.4, 0]);
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.9, 3), kit.mat(col)); bow.position.set(len / 2 + 0.25, 0.05, 0); bow.scale.set(0.9, 1, 1); bow.rotation.y = Math.PI / 2 * 0; body.add(bow);
    kit.box(body, [len - 0.6, 0.15, 1.6], 0xf1ece2, [0, 0.5, 0]);
    if (canopy) { for (const [dx, dz] of [[-len / 2 + 0.6, -0.8], [-len / 2 + 0.6, 0.8], [len / 2 - 1.2, -0.8], [len / 2 - 1.2, 0.8]]) kit.box(body, [0.08, 1.6, 0.08], 0xdddddd, [dx, 0.5, dz]); kit.box(body, [len - 1.2, 0.12, 2.0], 0xf3efe6, [-0.3, 2.1, 0]); }
    const crew = [kit.person(body, [-0.8, 0.2, 0.3], 0.85), kit.person(body, [0.9, 0.2, -0.3], 0.85)];
    return { g, body, crew };
  };
  const boats = [
    { b: makeBoat(0xe86a5c, 6, true), z: PZ[1] + 6.4, x0: -120, v: 3.2 },
    { b: makeBoat(0x4f8fd6, 5), z: -14, x0: -40, v: 2.4 },
    { b: makeBoat(0x6cc3a0, 5), z: 38.6, x0: 30, v: -2.0 },
    { b: makeBoat(0xf2c14e, 7, true), z: 24.8, x0: -200, v: 3.0 },
  ];
  const stuckBoat = makeBoat(0x8f3a3a, 6, true);
  // canoes (thin)
  const canoes = [0, 1, 2].map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [4.2, 0.4, 0.8], [0xf2c14e, 0xe86a5c, 0x4f8fd6][n], [0, -0.1, 0]); kit.person(g, [0, 0.0, 0], 0.8); const pad = kit.box(g, [0.08, 0.08, 2.4], 0x3a3f47, [0, 1.0, 0], { center: true }); return { g, pad, z: [-33.5, -0.8, 31.2 + 7.4][n], x0: n * 60 - 90, v: 2.2 + n * 0.3 }; });
  const LOGS = []; const logGeo = new THREE.CylinderGeometry(0.45, 0.5, 7, 7); logGeo.rotateZ(Math.PI / 2);
  for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); const m = new THREE.Mesh(logGeo, kit.mat(0x6b4a2e)); m.castShadow = true; g.add(m); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.2, 5), kit.mat(0x6b4a2e)); b.position.set(s * 1.5, 0.7, 0.3 * s); b.rotation.z = s * 0.7; g.add(b); } const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), kit.mat(0x4f7a3a)); crown.position.set(3.6, 0.4, 0); g.add(crown); g.visible = false; LOGS.push({ g, lane: n % 4, ph: n * 0.9, dz: ((n * 7) % 5 - 2) * 0.35 }); }
  const ducks = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.7, 0.35, 0.4], 0xffffff, [0, 0, 0]); kit.box(g, [0.25, 0.35, 0.25], 0xffffff, [0.3, 0.3, 0]); kit.box(g, [0.18, 0.08, 0.12], 0xf2b632, [0.5, 0.5, 0]); ducks.push({ g, ph: n * 0.8, cx: 14 + (n % 3) * 3, cz: -8 + n * 3 }); }

  // ---------------- crowds (payoff) ----------------
  const crowd = []; const rC = rng(23);
  for (let n = 0; n < 70; n++) { const zone = n % 3; const x = zone === 0 ? -16 + rC() * 32 : zone === 1 ? 26 + rC() * 60 : -6 + rC() * 12; const z = zone === 0 ? -72 + rC() * 28 : zone === 1 ? -108 + rC() * 60 : 50 + rC() * 40; crowd.push({ p: kit.person(scene, [x, GY, z], 1), x, z, ph: rC() * 6.28, r: 1 + rC() * 3 }); }

  // ---------------- clouds ----------------
  const cloudM = kit.mat(0xffffff, { unique: true, roughness: 1 });
  const clouds = []; const rCl = rng(31);
  for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudM); m.scale.set(30 + rCl() * 40, 8 + rCl() * 8, 20 + rCl() * 25); m.castShadow = false; scene.add(m); clouds.push({ m, x: -600 + rCl() * 1200, y: 110 + rCl() * 60, z: 300 + rCl() * 500, v: 3 + rCl() * 3 }); }
  clouds.forEach((c, n) => { if (n % 2) c.z = -300 - rCl() * 500; });

  // Gus
  const GS = 0.42, GF = 0.5, gus = kit.pigeon(scene, GS); gus.visible = false;
  const gusHead = gus.children.filter(o => o.isMesh && o.position.x > 0.6 && o.position.y > 1.1); gusHead.forEach(o => (o.userData.x0 = o.position.x));
  // final perch: top of the downstream cutwater cap of pier 2
  const GUS_FINAL = V3(BX + 1.6, 5.36, PZ[1]);

  // ---------------- overlays ----------------
  const lab = (txt, h = 2) => kit.label(scene, txt, [0, 0, 0], h);
  const L = {
    river: lab('ONLY WATER LEFT'), noRoom: lab('NO ROOM'), flood: lab('FLOOD'),
    warn: kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }),
    across: lab('BUILD ACROSS'), mill: lab('OLD MILL PIERS'), arches: lab('5 ARCHES'), cut: lab('POINTED CUTWATERS'),
    boats: lab('BOATS PASS UNDER'), storeys: lab('2 STOREYS'), m60: lab('60 m'), dark: lab('DARK TUNNEL?'), win: lab('18 WINDOWS'),
    visitors: lab('≈ 800,000 A YEAR'),
    title: kit.label(scene, 'CHÂTEAU DE CHENONCEAU', [0, 0, 0], 4),
    sub: kit.label(scene, 'Loire Valley, France', [0, 0, 0], 2, { weight: 700 }),
  };
  const B = { rules: kit.bubble(scene, 'Rules are rules.', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  Object.values(L).concat(Object.values(B)).forEach(o => (o.visible = false));
  const dimM = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimRod = unitRod(scene, 0.22, dimM); dimRod.visible = false;
  const dimTicks = [0, 1].map(() => { const m = kit.box(scene, [0.4, 2.4, 0.4], 0, [0, 0, 0], { center: true, material: dimM }); m.visible = false; return m; });
  const pk = (t, t0, d = 0.4) => (t < t0 ? 0 : prog(t, t0, d, ease.back));
  const shownL = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const bubbleAt = (o, t, a, b, wp, cam, frac = 0.07) => {
    if (!(t >= a && t < b)) { o.visible = false; return; }
    let [x, y] = toScreen(wp, cam); x = clamp(x, -0.8, 0.45);
    if (y > -0.2 - 2 * frac && y < 0.22) y = y > -0.05 ? 0.22 : -0.22 - 2 * frac;
    y = clamp(y, -0.92, 0.9 - 2 * frac);
    screenPlace(o, cam, x, y, frac, pk(t, a));
  };

  // ---------------- timeline state ----------------
  const pierRise = (i, t) => { if (t < T0(6)) return 0; if (inS(t, 6)) return prog(t, T0(6) + 0.3 + i * 0.55, 0.6, ease.back); return 1; };
  const archPop = (j, t) => { if (t < T0(6)) return 0; if (inS(t, 6)) return prog(t, T0(6) + 0.6 + j * 0.55, 0.5, ease.back); return 1; };
  const cutK = t => (t < T0(8) ? 0 : inS(t, 8) ? prog(t, wt(/pointed/i, 8, 1.2), 0.9, ease.back) : 1);
  const galK = t => (t < T0(10) ? [0, 0, 0] : inS(t, 10) ? [prog(t, wt(/stack/i, 10, 2.2) - 0.3, 0.9, ease.out), prog(t, wt(/two/i, 10, 3.2) - 0.2, 0.8, ease.out), prog(t, wt(/stor/i, 10, 3.6), 0.7, ease.out)] : [1, 1, 1]);
  const riverLv = t => (inS(t, 7, 9) ? 1.0 : 0);
  const inside = t => inS(t, 12, 15);
  const shutterOpen = (k, s, t) => { if (t < T0(13)) return 0; if (inS(t, 13)) return prog(t, wt(/open/i, 13, 0.6) + k * 0.22 + (s > 0 ? 0 : 0.11), 0.5, ease.out); return 1; };
  const tileFlip = (tile, t) => (t < T0(14) ? 0 : inS(t, 14) ? prog(t, T0(14) + 0.4 + (tile.z - G0) / GL * 2.2 + Math.abs(tile.x) * 0.04, 0.45, ease.inOut) : 1);
  // Gus gag (S15): diagonal hops on black squares, zigzag across the six columns
  const HOP = 0.36;
  const gusHop = t => {
    const u = Math.max(0, t - T0(15) - 0.3), n = Math.floor(u / HOP), f = (u % HOP) / HOP;
    const col = k => { const m = k % 10; return m <= 5 ? m : 10 - m; };   // 0..5..0
    const c0 = col(n + 1), c1 = col(n + 2);
    const x = lerp(-2.5 + c0, -2.5 + c1, ease.inOut(f)), z = lerp(G0 + 5.5 + n, G0 + 6.5 + n, ease.inOut(f));
    return { pos: V3(x, F1 + 0.08 + Math.sin(f * Math.PI) * 0.7, z), dx: c1 - c0, n, f };
  };

  // ---------------- per-frame update ----------------
  const sunBase = V3();
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6); setGolden(gk);
    // follow the hook camera with the shadow frustum
    const off = t < T0(1) ? clamp(lerp(-300, -60, t / D(0)), -300, 0) : 0;
    sunBase.copy(sun.position); sun.target.position.set(0, 0, off);
    sun.position.set(120 + 120 * gk, 200 - 140 * gk, 140 + off);
    // inside light (S12 dark -> S13 bright)
    let dim = 0;
    if (inS(t, 12)) dim = 0.85; else if (inS(t, 13)) dim = 0.85 - 0.85 * prog(t, wt(/open/i, 13, 0.6), 2.6, ease.inOut);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.82 * dim); sun.intensity = 2.6 * (1 - 0.55 * dim);
    beamM.opacity = inS(t, 13, 15) ? 0.22 * (1 - dim) : 0;

    // water
    const lv = riverLv(t);
    let up = lv, dn = lv;
    if (inS(t, 3)) { const k = prog(t, wt(/backs/i, 3, 1.8), 2.2, ease.inOut); up = lerp(0, 3.4, k); dn = lerp(0, -1.4, k); }
    if (inS(t, 4)) { const k = prog(t, T0(4) + 0.2, 1.4, ease.inOut); up = lerp(3.4, 0, k); dn = lerp(-1.4, 0, k); }
    upW.position.y = Math.min(up, 2.4); dnW.position.y = dn; floodW.visible = up > GY + 0.02; floodW.position.y = up;
    const amp = inS(t, 7, 9) ? 1.6 : 0.6;
    wv.forEach((w, i) => {
      const x = -160 + ((((w.x + 160) + (inS(t, 7, 9) ? 6 : 1.4) * t) % 320) + 320) % 320;
      const y = (x < XF ? up : dn) - 0.2 + amp * (0.14 + 0.16 * Math.sin(t * w.w + w.ph)), s = w.s * (0.6 + 0.4 * amp);
      setI(wvM, i, x, Math.min(y, 2.6), w.z, s, Math.max(0.05, amp * 0.7), s, w.ry);
    });
    wvM.instanceMatrix.needsUpdate = true;
    const stOn = inS(t, 7, 9) || inS(t, 3) || inS(t, 0, 1);
    streaks.forEach(s => { s.m.visible = stOn; if (!stOn) return; const sp = inS(t, 7, 9) ? 2.0 : 0.7; const x = -100 + (((s.x0 + s.v * sp * t) % 200) + 200) % 200; s.m.position.set(x, (x < XF ? up : dn) + 0.08, s.z); s.m.scale.x = sp; });

    // wing (S1–S2)
    wing.visible = inS(t, 1, 2) || (inS(t, 3) && t < T0(3) + 0.8);
    if (inS(t, 1)) wing.position.set(lerp(-95, -34, prog(t, T0(1) + 0.4, 2.0, ease.out)), GY, -58);
    else if (inS(t, 2)) wing.position.set(lerp(-34, -44, prog(t, T0(2) + 0.6, 1.2, ease.inOut)), GY, lerp(-58, -76, prog(t, T0(2) + 0.6, 1.2, ease.inOut)));
    else if (inS(t, 3)) wing.position.set(-44, GY - 30 * prog(t, T0(3), 0.8, ease.in), -76);
    topple.forEach(o => { const k = inS(t, 2) ? prog(t, T0(2) + 0.9 + o.d, 0.7, ease.in) : t >= T0(3) && t < T0(5) ? 1 : 0; o.g.rotation.set(o.dir * 1.35 * k * 0.3, 0, -1.35 * k); o.g.visible = t < T0(5) || t >= T0(16); if (t >= T0(16)) o.g.rotation.set(0, 0, 0); });

    // fill (S3) and the sweep line (S4)
    fill.visible = inS(t, 3, 4);
    if (inS(t, 3)) fill.position.y = lerp(-8, 0, prog(t, T0(3) + 0.2, 1.6, ease.out)); else if (inS(t, 4)) fill.position.y = lerp(0, -9, prog(t, T0(4) + 0.1, 1.2, ease.in));
    clods.forEach(c => { const on3 = inS(t, 3) && t < T0(3) + 2.4; c.m.visible = on3; if (!on3) return; const ph = (t * 1.3 + c.ph) % 1; c.m.position.set(XF + 3 + Math.sin(c.ph * 20) * 3, 30 - 30 * ph * ph, c.z); c.m.rotation.set(ph * 5, ph * 3, 0); });
    const sw = inS(t, 4) ? prog(t, T0(4) + 1.2, 1.8, ease.inOut) : 0;
    sweep.visible = inS(t, 4) && sw > 0.01;
    if (sweep.visible) setRod(sweep, V3(0, 6, -20), V3(0, 6, lerp(-20, 46, sw)));
    sweepDots.forEach((m, n) => { m.visible = sweep.visible && n / 11 <= sw; m.position.set(0, 6 + Math.sin(t * 6 + n) * 0.3, -20 + n * 6); });

    // mill (S5): castle lifts, mill + wheel appear, piers glow, castle settles
    const u5 = inS(t, 5) ? t - T0(5) : -1;
    const lift = u5 < 0 ? 0 : u5 < 0.9 ? 18 * ease.inOut(u5 / 0.9) : u5 < D(5) - 0.9 ? 18 : 18 * (1 - ease.inOut(clamp((u5 - (D(5) - 0.9)) / 0.8)));
    castle.position.y = lift;
    const millK = u5 < 0 ? 0 : u5 < 0.7 ? 0 : u5 < 2.0 ? prog(u5, 0.7, 0.4, ease.back) : 1 - prog(u5, 2.0, 0.5, ease.in);
    mill.visible = millK > 0.01; mill.scale.setScalar(Math.max(0.01, millK)); wheel.visible = mill.visible; wheel.scale.setScalar(Math.max(0.01, millK));
    wheel.rotation.z = -t * 2.2;
    pierGlowM.emissiveIntensity = u5 > 1.9 ? 0.9 * (0.6 + 0.4 * Math.sin(t * 8)) * (1 - prog(u5, D(5) - 0.5, 0.4)) : 0;
    pierGlow.forEach(b => (b.visible = pierGlowM.emissiveIntensity > 0.01));

    // bridge
    piers.forEach((g, i) => { const k = pierRise(i, t); g.visible = k > 0.001; g.position.y = lerp(-13, 0, Math.min(1.1, k)); });
    archMeshes.forEach((a, j) => { const k = archPop(j, t); a.m.visible = k > 0.001; a.m.scale.set(1, Math.max(0.001, k), 1); });
    cornice.visible = archPop(4, t) > 0.99; abut.visible = t >= T0(6);
    const ck = cutK(t);
    cutwaters.forEach(c => { c.c.visible = ck > 0.001; c.c.scale.set(Math.max(0.001, ck), 1, 1); });

    // gallery
    const [k1, k2, k3] = galK(t);
    lower.visible = k1 > 0.001; lower.scale.y = Math.max(0.001, k1); lower.position.y = F1 * (1 - Math.max(0.001, k1));
    upper.visible = k2 > 0.001; upper.position.y = lerp(10, 0, k2);
    roof.visible = k3 > 0.001; roof.position.y = lerp(14, 0, k3);
    gal.children.forEach(o => { if (o !== lower && o !== upper && o !== roof) o.visible = k1 > 0.5; });
    const galOn = t >= T0(10);
    shutters.forEach(sh => { sh.piv.visible = inside(t) || (galOn && t >= T0(13)); const o = shutterOpen(sh.k, sh.s, t); sh.piv.rotation.y = sh.side * sh.s * 2.95 * o; if (!inside(t)) sh.piv.visible = false; });
    beams.forEach(b => (b.visible = inS(t, 13, 15)));
    // tiles
    tileI.visible = galOn;
    if (galOn) { TILES.forEach((tl, i) => { const f = tileFlip(tl, t); const col = f < 0.5 ? 0xd6cbb6 : tl.black ? 0x26282e : 0xf3f0ea; tileI.setColorAt(i, _c.set(col)); setI(tileI, i, tl.x, F1 + 0.04 + Math.sin(f * Math.PI) * 0.35, tl.z, 1, 1, 1, 0, f * Math.PI); }); tileI.instanceMatrix.needsUpdate = true; tileI.instanceColor.needsUpdate = true; }
    galPeople.forEach((g, n) => { g.p.visible = t >= T0(11) && k1 > 0.99; const z = G0 + 1 + (((g.z0 + g.v * t) % 58) + 58) % 58; g.p.position.set(g.x, F1 + 0.08, z); g.p.rotation.y = g.v > 0 ? 0 : Math.PI; });

    // boats, canoes, ducks
    boats.forEach((o, n) => { let x = -150 + ((((o.x0 + 150) + o.v * t) % 300) + 300) % 300; if (n === 0 && inS(t, 9)) x = lerp(-26, 22, (t - T0(9)) / (D(9) + 0.4)); if (n === 0 && inS(t, 18)) x = lerp(-34, 24, (t - T0(18)) / (D(18) + 0.7)); if (n === 2 && inS(t, 17)) x = lerp(52, 30, (t - T0(17)) / D(17)); o.b.g.position.set(x, (x < XF ? up : dn) + Math.sin(t * 1.4 + n) * 0.08, o.z); o.b.g.rotation.y = o.v > 0 ? 0 : Math.PI; o.b.body.rotation.z = Math.sin(t * 1.3 + n) * 0.03; o.b.g.visible = !inS(t, 3) && !inS(t, 7, 8) && t >= T0(0) && !(n === 0 && t < T0(9) && t >= T0(6)); });
    stuckBoat.g.visible = inS(t, 3);
    if (inS(t, 3)) { const bump = Math.abs(Math.sin((t - T0(3)) * 3.2)); stuckBoat.g.position.set(XF - 7.5 - bump * 1.4, up + 0.1, 4); stuckBoat.body.rotation.z = -bump * 0.06; stuckBoat.body.rotation.x = Math.sin(t * 2.6) * 0.05; }
    canoes.forEach((c, n) => { const x = -120 + ((((c.x0 + 120) + c.v * t) % 240) + 240) % 240; c.g.position.set(x, (x < XF ? up : dn) + 0.15, c.z); c.pad.rotation.x = Math.sin(t * 3 + n) * 0.6; c.g.visible = !inS(t, 3) && !inS(t, 7, 9); });
    ducks.forEach((d, n) => { const a = d.ph + t * 0.35; d.g.position.set(d.cx + Math.cos(a) * 3, up + 0.05, d.cz + Math.sin(a) * 2); d.g.rotation.y = -a - Math.PI / 2; d.g.visible = !inS(t, 3, 4) && !inS(t, 7, 9); });
    // logs (S7–S8): race downstream in the pier lanes; flat piers jam them, cutwaters split them
    const logsOn = inS(t, 7, 8);
    LOGS.forEach((l, n) => {
      l.g.visible = logsOn; if (!logsOn) return;
      const pz = PZ[l.lane], cut = ck > 0.6;
      const per = 4.2, u = ((t - T0(7)) * 1 + l.ph) % per;
      let x = -70 + u * 24, z = pz + l.dz, ry = 0.15 * Math.sin(n), rz = 0;
      const face = -BX - 5.2;
      if (!cut && x > face) { x = face + Math.sin((x - face) * 0.3) * 0.4; ry = 0.15 * Math.sin(n) + Math.min(1.2, (u * 24 - (face + 70)) * 0.03) * (n % 2 ? 1 : -1); rz = Math.sin(t * 9 + n) * 0.06; }
      if (cut && x > -BX - 13) { const k = clamp((x + BX + 13) / 7); z = pz + (n % 2 ? 1 : -1) * lerp(Math.abs(l.dz), PW / 2 + 1.9, ease.out(k)); ry = (n % 2 ? -1 : 1) * 0.35 * Math.sin(k * Math.PI); }
      if (x > 22) l.g.visible = false;
      l.g.position.set(x, up + 0.15 + Math.sin(t * 3 + n) * 0.08, z); l.g.rotation.set(0, ry, rz);
    });

    // land life
    walkers.forEach((w, n) => { const L0 = 360, z = -80 - (((w.z0 * -1 - 80) + w.v * t) % L0 + L0) % L0; w.p.position.set(w.x, GY + Math.abs(Math.sin(t * 6 + n)) * 0.05, z); w.p.rotation.y = w.v > 0 ? Math.PI : 0; });
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.c.position.set(x, GY, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });
    crowd.forEach((c, n) => { c.p.visible = t >= T0(16); const a = c.ph + t * 0.4; c.p.position.set(c.x + Math.cos(a) * c.r, GY, c.z + Math.sin(a) * c.r); c.p.rotation.y = -a; });
    jets.forEach((m, n) => { const ph = (t * 1.2 + n / 14) % 1, a = n * 0.45; m.position.set(56 + Math.cos(a) * ph * 2.2, GY + 0.6 + 5 * ph * (1 - ph) * 2, -78 + Math.sin(a) * ph * 2.2); });
    clouds.forEach(c => c.m.position.set(c.x + c.v * t, c.y, c.z));

    // Gus
    let gOn = false;
    if (inS(t, 15)) {
      gOn = true; gus.scale.setScalar(GS); const h = gusHop(t); gus.position.copy(h.pos);
      gus.rotation.set(0, 0, 0);
      // face along the hop direction (+z with dx sideways): forward (+x local) -> (dx, 0, 1)
      gus.rotation.y = Math.atan2(-1, h.dx);
      gus.userData.flap(t, h.f > 0.2 && h.f < 0.7);
    } else if (inS(t, 18)) {
      gOn = true; gus.scale.setScalar(GF); gus.position.copy(GUS_FINAL);
      gus.position.y += Math.abs(Math.sin((t - T0(18)) * 3.2)) * 0.04;
      const uu = t - T0(18); gus.rotation.set(0, gusYawEnd + Math.sin(t * 2.1) * 0.16, 0); gus.userData.flap(t, (uu > 0.3 && uu < 0.75) || (uu > 2.0 && uu < 2.4)); gusHead.forEach(o => (o.position.x = o.userData.x0 + 0.12 * Math.max(0, Math.sin(t * 7))));
    }
    gus.visible = gOn;
  });

  // final camera geometry (S18): Gus front three-quarter on the cutwater cap, camera gliding in from downstream
  const finA = u => lerp(3.05, 2.4, u), finD = u => lerp(6.0, 3.9, u);   // angle around y (0 = +z), distance
  const gusYawEnd = (() => { const ph = finA(0.5) - 0.65; return Math.atan2(-Math.cos(ph), Math.sin(ph)); })();

  // ---------------- overlays (after the camera moves) ----------------
  const post = (t, cam) => {
    shownL(L.river, t, wt(/water/i, 0, 4.2), T0(1), 0, 0.72, 0.065, cam);
    shownL(L.noRoom, t, wt(/packed/i, 2, 2.0), T0(3), 0, 0.72, 0.075, cam);
    shownL(L.flood, t, wt(/floods/i, 3, 2.6), T0(4), 0, 0.72, 0.075, cam);
    if (inS(t, 3)) bubbleAt(L.warn, t, wt(/stuck/i, 3, 3.8), T0(4), stuckBoat.g.position.clone().add(V3(0, 4, 0)), cam, 0.09);
    shownL(L.across, t, wt(/across/i, 4, 2.6), T0(5), 0, 0.72, 0.07, cam);
    shownL(L.mill, t, wt(/mill/i, 5, 3.2), T0(6), 0, -0.72, 0.065, cam);
    shownL(L.arches, t, wt(/five/i, 6, 2.8), T0(7), 0, 0.72, 0.075, cam);
    if (inS(t, 7)) bubbleAt(L.warn, t, wt(/hurls/i, 7, 2.0), T0(8), V3(-BX - 4, 5, PZ[1]), cam, 0.09); else if (!inS(t, 3)) L.warn.visible = false;
    shownL(L.cut, t, wt(/pointed/i, 8, 1.2), T0(9), 0, 0.72, 0.06, cam);
    shownL(L.boats, t, wt(/boats/i, 9, 2.4), T0(10), 0, 0.72, 0.065, cam);
    shownL(L.storeys, t, wt(/stor/i, 10, 3.6), T0(11), 0, 0.72, 0.07, cam);
    shownL(L.m60, t, wt(/sixty|60/i, 11, 0.8), T0(12), 0, 0.72, 0.075, cam);
    shownL(L.dark, t, wt(/dark/i, 12, 2.0), T0(13), 0, 0.72, 0.065, cam);
    shownL(L.win, t, wt(/eighteen|18/i, 13, 1.0), T0(14), 0, 0.72, 0.07, cam);
    if (inS(t, 15)) bubbleAt(B.rules, t, T0(15) + 2.8, T0(16), gus.position.clone().add(V3(0, 0.8, 0)), cam, 0.065); else B.rules.visible = false;
    shownL(L.visitors, t, wt(/eight|800/i, 16, 3.0), T0(17), 0, 0.72, 0.065, cam);
    shownL(L.title, t, T0(17) + 0.4, T0(18), 0, 0.76, 0.068, cam);
    shownL(L.sub, t, T0(17) + 0.9, T0(18), 0, 0.56, 0.048, cam);
    // 60 m dimension along the gallery (S11), above the roof on the camera side
    const dOn = inS(t, 11) && t >= wt(/sixty|60/i, 11, 0.8);
    dimRod.visible = dOn; dimTicks.forEach(m => (m.visible = dOn));
    if (dOn) { const k = prog(t, wt(/sixty|60/i, 11, 0.8), 0.8, ease.out), a = V3(5.0, 27, G0), b = V3(5.0, 27, lerp(G0, G1, k)); setRod(dimRod, a, b); dimTicks[0].position.copy(a); dimTicks[1].position.copy(b); }
    if (t >= T0(18) + 0.6) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, clamp(hx + 0.2, -0.8, 0.45), Math.min(hy - 0.02, -0.33), 0.07, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
    if (DEBUG && inS(t, 18)) {
      gus.updateMatrixWorld(true);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const pv = V3();
      gus.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { pv.fromBufferAttribute(a, i); o.localToWorld(pv); pv.project(cam); x0 = Math.min(x0, pv.x); x1 = Math.max(x1, pv.x); y0 = Math.min(y0, pv.y); y1 = Math.max(y1, pv.y); } });
      const bc = gus.localToWorld(V3(0, 0.6, 0)).project(cam);
      const clear = kit.isClear(scene.children.filter(o => o.isMesh && o !== gus), cam.position.toArray(), GUS_FINAL.toArray(), 0.5);
      console.error(`GUS t=${t.toFixed(2)} width=${((x1 - x0) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - y1) / 2 * 100).toFixed(1)}% clear=${clear}`);
    }
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const K = u => ease.cruise(u);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const lin = (p0, p1, l0, l1) => (t, u) => { const k = K(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  // S0 hook: race down the plane-tree avenue, then burst out over the forecourt to the castle at the river
  dir.follow(0, (t, u) => {
    const T = D(0), a = clamp(t / (T * 0.62));
    const z = lerp(-420, -96, a), x = 4.4 + Math.sin(t * 2.2) * 0.8;
    if (t < T * 0.62) return { pos: [x, GY + 1.9 + Math.sin(t * 5) * 0.12, z], look: [x * 0.6, GY + 2.4, z + 25] };
    const b = ease.out(clamp((t - T * 0.62) / (T * 0.38)));
    return { pos: [lerp(x, 22, b), lerp(GY + 1.9, 22, b), lerp(-96, -82, b)], look: [lerp(x * 0.6, 0, b), lerp(GY + 2.4, 6, b), lerp(-71, -22, b)] };
  });
  // S1 wing slides in: high orbit over the forecourt and west garden
  dir.follow(T0(1), orbitF(-30, GY, -55, 70, 58, 38, 30, -0.9, -0.45, 2));
  // S2 trees topple: low near the west garden
  dir.follow(T0(2), lin([-14, 4.5, -88], [-21, 4, -104], [-38, 6, -70], [-44, 5, -74]));
  // S3 fill + flood: high, moving along the river
  dir.follow(T0(3), (t, u) => { const k = K(u); return { pos: [lerp(110, 62, k), lerp(16, 26, k), lerp(30, 70, k)], look: [lerp(40, 10, k), 0, lerp(0, -10, k)] }; });
  // S4 twist: orbit over the river as the line sweeps across
  dir.follow(T0(4), orbitF(0, 2, 8, 74, 56, 40, 30, 1.45, 0.45, 0));
  // S5 mill: low on the water, castle lifts above
  dir.follow(T0(5), (t, u) => { const k = K(u); return { pos: [lerp(34, 26, k), lerp(3.5, 5, k), lerp(-12, -6, k)], look: [0, lerp(6, 9, k), -28] }; });
  // S6 piers + arches: tracking along the bridge line from downstream
  dir.follow(T0(6), (t, u) => { const k = K(u), z = lerp(-14, 34, k); return { pos: [lerp(30, 26, k), lerp(9, 7, k), z - 6], look: [0, 3, z + 4] }; });
  // S7–S8 logs + cutwaters: low upstream, close to the piers
  dir.follow(T0(7), (t, u) => { const k = K(u); const b = prog(t, T0(8), 1.0, ease.inOut); return { pos: [lerp(-24, -19, k), lerp(4.0, 9.5, b), lerp(-2, 13, k) - 5 * b], look: [lerp(-4, -5, k), 1.2, lerp(4, 10, k)] }; });
  // S9 boat under the arch
  dir.follow(T0(9), (t, u) => { const k = K(u), bx = boats[0].b.g.position.x; return { pos: [lerp(20, 11, k), lerp(2.6, 2.0, k), PZ[1] + lerp(19, 12, k)], look: [bx * 0.6, 2.4, PZ[1] + 6.4] }; });
  // S10–S11 gallery rises, then track along it
  dir.follow(T0(10), (t, u) => {
    if (t < T0(11)) { const k = K(clamp((t - T0(10)) / D(10))); const a = lerp(1.25, 0.95, k), r = lerp(52, 46, k); return { pos: [Math.sin(a) * r, lerp(18, 22, k), 10 + Math.cos(a) * r], look: [0, 13, 10] }; }
    const k = K(clamp((t - T0(11)) / (T0(12) - T0(11)))), a0 = 0.95, r0 = 46;
    const p0 = [Math.sin(a0) * r0, 22, 10 + Math.cos(a0) * r0], p1 = [lerp(36, 32, k), lerp(6, 8, k), lerp(-14, 46, k)];
    const b = prog(t, T0(11), 0.6, ease.inOut);
    return { pos: p0.map((v, i) => lerp(v, p1[i], b)), look: [0, lerp(13, 15, b), lerp(10, lerp(-4, 52, k), b)] };
  });
  // S12–S13 interior: dark tunnel, then the shutters open
  dir.follow(T0(12), (t, u) => { const a = Math.min(t, T0(13)) - T0(12), b = Math.max(0, t - T0(13)), z = G1 - 2 - 6.5 * a - 2.6 * b, k = K(u); return { pos: [lerp(-2.2, -1.2, k), lerp(10.2, 11.2, k), z], look: [lerp(0.6, 0.8, k), 10.2, z - 22] }; });
  // S14 checkerboard: high in the gallery looking down the length
  dir.follow(T0(14), (t, u) => { const k = K(u); return { pos: [lerp(1.8, -1.2, k), lerp(12.8, 12.3, k), lerp(G0 + 3, G0 + 12, k)], look: [0, F1, lerp(G0 + 16, G0 + 30, k)] }; });
  // S15 Gus gag: low behind/side, following the hops
  dir.follow(T0(15), (t, u) => { const g = gusHop(t).pos; const k = K(u); return { pos: [lerp(1.6, 1.2, k), F1 + lerp(2.3, 1.9, k), g.z - lerp(5.0, 4.0, k)], look: [g.x * 0.4, F1 + 0.5, g.z + 2] }; });
  // S16 payoff: busy château from the garden side
  dir.follow(T0(16), (t, u) => { const k = K(u), a = lerp(-0.25, 0.25, k), r = lerp(84, 70, k); return { pos: [40 + Math.sin(a) * r, lerp(30, 24, k), -60 + Math.cos(a) * -r * 0.2], look: [0, 8, 0] }; });
  // S17 golden reveal: downstream, high-ish, the whole château spanning the river
  dir.follow(T0(17), (t, u) => { const k = K(u); return { pos: [lerp(60, 50, k), lerp(7, 13, k), lerp(56, -8, k)], look: [0, 11, lerp(20, -10, k)] }; });
  // S18 final: Gus on the cutwater cap, front three-quarter, camera gliding in; Gus low in frame
  dir.follow(T0(18), (t, u) => {
    const g = GUS_FINAL.clone(); g.y += 0.6 * GF;
    const a = finA(u), d = finD(u);
    const pos = g.clone().add(V3(Math.sin(a) * d, 0.22 * d, Math.cos(a) * d));
    pos.add(V3(Math.sin(t * 2.3) * 0.08, Math.sin(t * 3.1) * 0.04, Math.cos(t * 1.9) * 0.08));
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(0.44 * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([0.15, wt(/water/i, 0, 4.2), wt(/packed/i, 2, 2.0), wt(/floods/i, 3, 2.6), wt(/twist/i, 4, 0.5), wt(/across/i, 4, 2.6), wt(/mill/i, 5, 3.2), wt(/five/i, 6, 2.8), wt(/hurls/i, 7, 2.0), wt(/fix/i, 8, 0.5), wt(/pointed/i, 8, 1.2), wt(/boats/i, 9, 2.4), wt(/stor/i, 10, 3.6), wt(/sixty|60/i, 11, 0.8), wt(/dark/i, 12, 2.0), wt(/eighteen|18/i, 13, 1.0), wt(/checkerboard/i, 14, 2.5), T0(15) + 2.8, wt(/eight|800/i, 16, 3.0), T0(17) + 0.4].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/water/i, 0, 4.2), wt(/packed/i, 2, 2.0), wt(/floods/i, 3, 2.6), wt(/stuck/i, 3, 3.8), wt(/across/i, 4, 2.6), wt(/mill/i, 5, 3.2), wt(/five/i, 6, 2.8), wt(/hurls/i, 7, 2.0), wt(/pointed/i, 8, 1.2), wt(/boats/i, 9, 2.4), wt(/stor/i, 10, 3.6), wt(/sixty|60/i, 11, 0.8), wt(/dark/i, 12, 2.0), wt(/eighteen|18/i, 13, 1.0), T0(15) + 2.8, wt(/eight|800/i, 16, 3.0), T0(17) + 0.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 2.2, type: 'thud' }, { t: T0(2) + 1.5, type: 'thud' }, { t: T0(3) + 1.0, type: 'thud' }, { t: wt(/hurls/i, 7, 2.0) + 0.3, type: 'thud' }, { t: T0(5) + 3.2, type: 'thud' }, { t: wt(/fix/i, 8, 0.5), type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Oosterscheldekering (Eastern Scheldt storm surge barrier, Zeeland) — scene + shot list.
// One block per script sentence (T0(i) = start of sentence i).
// World: barrier line along x at z = 0, North Sea at z < 0, estuary at z > 0, water level y = 0.
// Roompot channel x -697.5..697.5 (32 pillars, hero gate at x = 0), work island, Schaar, island, Hammen.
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
  const mergeG = gs => { let n = 0; gs.forEach(g => (n += g.attributes.position.count)); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = []; let o = 0; gs.forEach(g => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; }); const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setIndex(idx); return m; };
  const boxGeo = (w, h, d, y0 = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y0 + h / 2, 0); return g; };
  const whiteStd = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

  // ---------------- sky / storm ----------------
  const skyTex = (top, hor) => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const stormTex = skyTex('#6f7d8c', '#aab3bc'), midTex = skyTex('#93a9bd', '#d3dbe2');
  let baseBg = scene.background;
  const fogDay = new THREE.Color(P.skyHorizon), fogGold = new THREE.Color('#ffe2b8'), fogStorm = new THREE.Color('#9aa4ad');

  // ---------------- water: sea (z < -2.1) and estuary (z > -2.1), hole for the dock pit ----------------
  const ZS = -2.1;
  const seaM = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true });
  const estM = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true });
  const wPlane = (m, x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const w = new THREE.Mesh(g, m); w.receiveShadow = true; scene.add(w); return w; };
  const seaW = [wPlane(seaM, -6000, 6000, -6000, ZS)];
  const estW = [wPlane(estM, -6000, 812, ZS, 6000), wPlane(estM, 980, 6000, ZS, 6000), wPlane(estM, 812, 980, ZS, 40), wPlane(estM, 812, 980, 160, 6000)];
  const pitM = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true });
  const pitW = wPlane(pitM, 812, 980, 40, 160);

  // ---------------- land ----------------
  const grassM = kit.mat(0x9ccf7a), sandM = kit.mat(0xe6d3a3), dikeM = kit.mat(0x8fbf6a), concM = kit.mat(0xcfcac0), concD = kit.mat(0xa9a49a);
  const landBox = (x0, x1, z0, z1, top = 3, m = grassM, bot = -36) => { const b = kit.box(scene, [x1 - x0, top - bot, z1 - z0], 0, [(x0 + x1) / 2, bot, (z0 + z1) / 2], { material: m }); b.castShadow = false; return b; };
  landBox(-3000, -720, -400, 3000);             // south shore (harbour side)
  landBox(2820, 5000, -400, 3000);              // north shore
  landBox(1845, 2100, -200, 200, 3, sandM);     // island between Schaar and Hammen
  // work island with the dry dock pit (x 820..980, z 40..160), opening to the Roompot at x = 812..820, z 75..125
  landBox(720, 820, -250, 75, 3, sandM); landBox(720, 820, 125, 300, 3, sandM);
  landBox(980, 1080, -250, 300, 3, sandM); landBox(820, 980, -250, 40, 3, sandM); landBox(820, 980, 160, 300, 3, sandM);
  const pitFloor = kit.box(scene, [168, 5, 120], 0, [896, -35, 100], { material: concD }); pitFloor.castShadow = false;
  const dockGate = kit.box(scene, [8, 39, 50], 0, [816, -36, 100], { material: concM });
  // land behind the cutaway tank (far inland, z ~ 2600)
  landBox(-400, 400, 2450, 2800, 0, grassM, -6);

  // dikes along the south shore + road
  kit.box(scene, [14, 6, 3400], 0, [-735, 3, 1300], { material: dikeM }).castShadow = false;
  kit.box(scene, [5, 0.1, 3400], 0x6c6f73, [-735, 9, 1300]).castShadow = false;

  // ---------------- wave field (instanced wavelets on both waters) ----------------
  const waveRegions = [
    { side: 'est', x0: -660, x1: -200, z0: 90, z1: 540, n: 1700 },
    { side: 'sea', x0: -260, x1: 260, z0: -280, z1: -4, n: 1400 },
    { side: 'est', x0: -260, x1: 260, z0: 1, z1: 240, n: 1000 },
  ];
  const wv = [], rW = rng(5);
  waveRegions.forEach((r, ri) => { for (let n = 0; n < r.n; n++) wv.push({ x: r.x0 + rW() * (r.x1 - r.x0), z: r.z0 + rW() * (r.z1 - r.z0), s: 0.7 + rW() * 1.3, ph: rW() * 6.28, w: 1.5 + rW() * 1.5, ry: rW() * 6.28, sea: r.side === 'sea', white: rW() < 0.3 }); });
  const wvGeo = new THREE.ConeGeometry(1, 0.5, 3); wvGeo.scale(1.4, 1, 0.7);
  const wvM = inst(scene, wvGeo, whiteStd(), wv.length, false);
  wv.forEach((w, i) => wvM.setColorAt(i, _c.set(w.white ? 0xf4fbff : 0x9fd0e6)));

  // ---------------- oyster / mussel plots: marker stakes + exposed beds ----------------
  const stakes = [], rS = rng(9);
  for (let px = -650; px < -260; px += 42) for (let pz = 130; pz < 520; pz += 28) {
    for (let a = 0; a < 42; a += 3.2) { stakes.push([px + a, pz, rS()]); stakes.push([px + a, pz + 24, rS()]); }
    for (let a = 3; a < 24; a += 3.2) { stakes.push([px, pz + a, rS()]); }
  }
  const stakeGeo = boxGeo(0.14, 1, 0.14, 0);
  const stakeM = inst(scene, stakeGeo, kit.mat(0x6b5038), stakes.length, false);
  stakes.forEach(([x, z, r], i) => setI(stakeM, i, x + (r - 0.5) * 0.6, -1, z + (r - 0.5) * 0.6, 1, 3.2 + r * 2.2, 1, 0, (r - 0.5) * 0.2, (r - 0.5) * 0.2));
  const twigs = inst(scene, new THREE.IcosahedronGeometry(0.45, 0), kit.mat(0x5a4632), stakes.length, false);
  stakes.forEach(([x, z, r], i) => setI(twigs, i, x + (r - 0.5) * 0.6, 2.2 + r * 2.2 + 0.1, z + (r - 0.5) * 0.6, 0.45, 0.8, 0.45, r * 3));
  const bedM = kit.mat(0xd8c7a0, { unique: true });
  const beds = [], rB = rng(13);
  for (let n = 0; n < 1600; n++) beds.push([-650 + rB() * 390, 130 + rB() * 390, 0.5 + rB() * 1.1]);
  const bedI = inst(scene, new THREE.IcosahedronGeometry(1, 0), bedM, beds.length, false);
  beds.forEach(([x, z, s], i) => setI(bedI, i, x, 0.05, z, s * 1.4, s * 0.35, s, s * 7));

  // ---------------- boats ----------------
  const makeBoat = (col, len = 16) => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [len, 2.6, 5], col, [0, -1.2, 0]);
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 2.6, 3), kit.mat(col)); bow.rotation.y = Math.PI / 2; bow.position.set(len / 2 + 0.6, 0.1, 0); bow.scale.set(1, 1, 0.9); body.add(bow);
    kit.box(body, [len + 0.2, 0.35, 5.2], 0xf1ece2, [0, 1.25, 0]);
    kit.box(body, [3.8, 3.0, 3.6], 0xf4f1ea, [-len / 2 + 3, 1.4, 0]);
    kit.box(body, [3.9, 0.9, 3.7], 0x2d3a46, [-len / 2 + 3, 3.4, 0]);
    kit.box(body, [4.2, 0.25, 4.0], 0xe86a5c, [-len / 2 + 3, 4.4, 0]);
    const mast = kit.rod(body, [1, 1.4, 0], [1, 9, 0], 0.15, 0xdddddd);
    const booms = [-1, 1].map(s => kit.rod(body, [1, 6.5, 0], [3.5, 3.2, s * 5.5], 0.1, 0xdddddd));
    const dredges = [-1, 1].map(s => kit.box(body, [2.2, 0.9, 1.2], 0x3a3f47, [3.5, 1.6, s * 5.9]));
    const crew = [kit.person(body, [2.5, 1.4, 1.2], 1), kit.person(body, [-1, 1.4, -1.3], 1)];
    void mast; void booms;
    return { g, body, dredges, crew };
  };
  const boatCols = [0x2f6b4a, 0x2f4f6b, 0x8f3a3a, 0x3a3f47, 0x2f6b4a, 0x2f4f6b];
  const moored = [0, 1, 2, 3, 4].map(n => { const b = makeBoat(boatCols[n]); b.g.position.set(-706, 0, 200 + n * 22); b.g.rotation.y = Math.PI / 2; return b; });
  const workers = [0, 1, 2, 3, 4, 5].map(n => ({ b: makeBoat(boatCols[(n + 2) % 6], 15), cx: -520 + (n % 3) * 110, cz: 200 + Math.floor(n / 3) * 170, r: 30 + n * 6, w: (n % 2 ? 1 : -1) * 0.12, ph: n * 1.7 }));
  // hook boat (fast past camera)
  const hookBoat = makeBoat(0x8f3a3a, 17);

  // ---------------- harbour village on the south shore ----------------
  const rH = rng(19), brick = [0xa8553f, 0xb8664a, 0x8f4a3a, 0xc27a56, 0xe9e2d4], roofC = [0x3a3f47, 0x7a3b2e, 0x4b4f55];
  const gable = (parent, x, z, w, d, h, ry, col, rc) => {
    const g = new THREE.Group(); g.position.set(x, 3, z); g.rotation.y = ry; parent.add(g);
    kit.box(g, [w, h, d], col, [0, 0, 0]);
    const geo = new THREE.CylinderGeometry(w * 0.6, w * 0.6, d + 0.4, 3); geo.rotateX(-Math.PI / 2);
    const rf = new THREE.Mesh(geo, kit.mat(rc)); rf.position.set(0, h + w * 0.15, 0); rf.scale.set(1.0, 0.55, 1); rf.castShadow = true; g.add(rf);
    for (let k = 0; k < 2; k++) kit.box(g, [0.1, 1.3, 1.1], 0x2d3a46, [w / 2 + 0.02, 1.2 + k * 2.4, -d / 4]);
    return g;
  };
  for (let n = 0; n < 44; n++) { const x = -770 - (n % 4) * 14 - rH() * 3, z = 160 + Math.floor(n / 4) * 26 + rH() * 5; gable(scene, x, z, 7 + rH() * 2, 9, 5 + rH() * 4, Math.PI / 2 + (rH() - 0.5) * 0.1, brick[Math.floor(rH() * 5)], roofC[Math.floor(rH() * 3)]); }
  { const ch = new THREE.Group(); ch.position.set(-815, 3, 330); scene.add(ch); kit.box(ch, [8, 32, 8], 0x9a5a44, [0, 0, 0]); const sp = new THREE.Mesh(new THREE.ConeGeometry(5.6, 15, 4), kit.mat(0x3a3f47)); sp.position.y = 39.5; sp.rotation.y = Math.PI / 4; sp.castShadow = true; ch.add(sp); kit.box(ch, [14, 12, 26], 0x9a5a44, [0, 0, 16]); }
  kit.box(scene, [12, 0.4, 300], 0xbdb5a5, [-726, 2.8, 310]).castShadow = false;          // quay
  const quayPeople = []; for (let n = 0; n < 16; n++) quayPeople.push({ p: kit.person(scene, [0, 3.2, 0], 1), ph: n * 17.3, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.2), x: -728 + (n % 3) * 2.2 });
  // lighthouse at the barrier's south end
  { const lh = new THREE.Group(); lh.position.set(-760, 3, -60); scene.add(lh); for (let k = 0; k < 6; k++) kit.box(lh, [4.2 - k * 0.3, 4, 4.2 - k * 0.3], k % 2 ? 0xffffff : 0xd94a3a, [0, k * 4, 0]); kit.box(lh, [3, 2.5, 3], 0x2d3a46, [0, 24, 0]); }
  const rT = rng(8);
  for (let n = 0; n < 60; n++) kit.tree(scene, [-760 - rT() * 160, 3, 100 + rT() * 500], 1.6 + rT() * 1.2);

  // ---------------- clouds + gulls ----------------
  const cloudM = kit.mat(0xffffff, { unique: true, roughness: 1 });
  const clouds = []; const rCl = rng(31);
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudM); m.scale.set(30 + rCl() * 40, 8 + rCl() * 8, 20 + rCl() * 25); m.castShadow = false; scene.add(m); clouds.push({ m, x: -700 + rCl() * 1400, y: 80 + rCl() * 60, z: -250 - rCl() * 650, v: 3 + rCl() * 3 }); }
  const gulls = []; for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.7, 0.18, 0.22], 0xffffff, [0, 0, 0], { center: true }); const wl = [-1, 1].map(sd => { const w = kit.box(g, [0.3, 0.04, 0.8], 0xe8e8e8, [0, 0, 0], { center: true }); w.geometry.translate(0, 0, sd * 0.4); return w; }); gulls.push({ g, wl, ph: n * 1.7, r: 10 + n * 2.6, h: 9 + (n % 4) * 2.5 }); }

  // ---------------- the barrier ----------------
  const SP = 45;
  const PX = [];                                        // pillar x positions
  const sections = [[-697.5, 32], [1102.5, 17], [2122.5, 16]];
  sections.forEach(([x0, n]) => { for (let i = 0; i < n; i++) PX.push(x0 + i * SP); });
  const NP = PX.length;                                 // 65
  const BAYS = []; { let k = 0; sections.forEach(([, n]) => { for (let i = 0; i < n - 1; i++) BAYS.push([k + i, k + i + 1]); k += n; }); }
  const NB = BAYS.length;                               // 62
  const HP = 16, HB = 15;                               // hero: pillar 16 at x = 22.5, bay 15 between x -22.5 and 22.5
  const gateM = kit.mat(0x8fb0c8, { metalness: 0.15, roughness: 0.6 }), girdM = kit.mat(0x7393ad, { metalness: 0.15, roughness: 0.55 });
  const housM = kit.mat(0xeeeae2), roofM = kit.mat(0x5c636b), roadM = kit.mat(0x4a4f55), railM = kit.mat(0xdddddd), rodM = kit.mat(0xd8dde2, { metalness: 0.6, roughness: 0.3 });
  // pillar parts (local, origin at pillar centre on the water line)
  const pParts = [
    { g: boxGeo(18, 8, 40, -30), m: concD },
    { g: boxGeo(6, 36, 16, -22), m: concM },
    { g: boxGeo(7.5, 1.2, 17, 14), m: concD },
    { g: (() => { const g = boxGeo(6.5, 4, 8, 15.2); g.translate(0, 0, -3.5); return g; })(), m: housM },
    { g: (() => { const g = new THREE.CylinderGeometry(4.0, 4.0, 8.4, 3); g.rotateX(-Math.PI / 2); g.scale(1, 0.55, 1); g.translate(0, 19.2 + 1.1, -3.5); return g; })(), m: roofM },
    { g: (() => { const g = boxGeo(1.4, 0.8, 0.1, 16.6); g.translate(-1.5, 0, -7.56); return g; })(), m: kit.mat(0x2d3a46) },
  ];
  const pInst = pParts.map(p => inst(scene, p.g, p.m, NP));
  // bay parts (local, origin at bay centre x, water line)
  const BW = SP - 6;
  const bParts = [
    { g: boxGeo(BW, 9.7, 2.5, 3.5), m: concM },                                            // upper beam
    { g: (() => { const gs = [-13, 0, 13].map(x => { const g = boxGeo(0.35, 9.7, 0.12, 3.5); g.translate(x, 0, -1.3); return g; }); const g = boxGeo(BW, 0.5, 0.5, 8.0); g.translate(0, 0, -1.4); return mergeG([...gs, g]); })(), m: concD },
    { g: (() => { const g = boxGeo(SP, 2.5, 12, 13.2); g.translate(0, 0, 6); return g; })(), m: concD },   // road box girder
    { g: (() => { const g = boxGeo(SP, 0.08, 10, 15.7); g.translate(0, 0, 6.5); return g; })(), m: roadM },
    { g: (() => { const g = boxGeo(SP, 0.9, 0.2, 15.7); g.translate(0, 0, 0.3); return g; })(), m: railM },
    { g: (() => { const g = boxGeo(SP, 0.9, 0.2, 15.7); g.translate(0, 0, 11.7); return g; })(), m: railM },
    { g: (() => { const g = boxGeo(SP * 0.3, 0.1, 0.25, 15.75); g.translate(0, 0, 6.5); return g; })(), m: railM },
  ];
  const bInst = bParts.map(p => inst(scene, p.g, p.m, NB));
  // gates (local origin: bay centre x, gate bottom y)
  const gParts = [
    { g: (() => { const g = boxGeo(BW - 0.4, 12, 1.0, 0); g.translate(0, 0, -2.1); return g; })(), m: gateM },
    ...[1.5, 5.5, 9.5].map(y => ({ g: (() => { const g = boxGeo(BW - 0.4, 0.9, 0.8, y); g.translate(0, 0, -3.0); return g; })(), m: girdM })),
    ...[-12, -4, 4, 12].map(x => ({ g: (() => { const g = boxGeo(0.6, 12, 0.6, 0); g.translate(x, 0, -2.9); return g; })(), m: girdM })),
  ];
  const gInst = gParts.map(p => inst(scene, p.g, p.m, NB));
  const rodGeo = new THREE.CylinderGeometry(0.45, 0.45, 1, 8); rodGeo.translate(0, -0.5, 0);
  const rodI = inst(scene, rodGeo, rodM, NB * 2);
  // state, updated every frame
  const pK = new Float32Array(NP).fill(0);   // pillar rise 0..1
  const gY = new Float32Array(NB).fill(60);  // gate bottom y
  const GOPEN = 3.6, GSHUT = -8.4;
  const writeBarrier = () => {
    for (let i = 0; i < NP; i++) {
      const k = pK[i], y = -48 * (1 - k), vis = k > 0.001 ? 1 : 0.0001;
      pInst.forEach(m => setI(m, i, PX[i], y, 0, vis, vis, vis));
    }
    for (let j = 0; j < NB; j++) {
      const [a, b] = BAYS[j], k = Math.min(pK[a], pK[b]), x = (PX[a] + PX[b]) / 2, y = -48 * (1 - k), vis = k > 0.001 ? 1 : 0.0001;
      bInst.forEach(m => setI(m, j, x, y, 0, vis, vis, vis));
      const gy = gY[j], gv = gy < 59 && k > 0.99 ? 1 : 0.0001;
      gInst.forEach(m => setI(m, j, x, gy, 0, gv, gv, gv));
      for (let s = 0; s < 2; s++) { const len = Math.max(0.05, 18.8 - (gy + 12)); setI(rodI, j * 2 + s, x + (s ? 1 : -1) * (BW / 2 - 3), 18.8, -2.1, gv, gv < 1 ? 0.0001 : len, gv); }
    }
    [...pInst, ...bInst, ...gInst, rodI].forEach(m => (m.instanceMatrix.needsUpdate = true));
  };
  // cars on the road deck (Roompot section)
  const cars = []; for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, 15.8, 0], P.cars[n % P.cars.length]), x0: n * 140, v: n % 2 ? 16 : -14, z: n % 2 ? 4.0 : 9.0 });

  // ---------------- naive solid dam (S1–S3) ----------------
  const damSegs = [];
  {
    const sh = new THREE.Shape([[-34, -22], [-7, 8], [7, 8], [34, -22]].map(([z, y]) => new THREE.Vector2(z, y)));
    const damM = kit.mat(0x7f786d);
    for (let k = 0; k < 18; k++) {
      const x0 = -720 + k * 200, len = 200;
      const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
      const m = new THREE.Mesh(g, damM); m.castShadow = true; m.receiveShadow = true; scene.add(m);
      const top = kit.box(scene, [len, 0.3, 6], 0x6c6f73, [x0 + len / 2, 8, 0]); top.castShadow = false; m.add(top); top.position.set(x0 + len / 2, 8, 0);
      scene.remove(top); m.add(top);
      const posts = inst(m, boxGeo(0.35, 5, 0.35, 8), kit.mat(0xd8dde2), 20, true), ribs = inst(m, new THREE.BoxGeometry(1.2, 0.5, 14), kit.mat(0x5f594f), 20, false);
      for (let q = 0; q < 10; q++) for (const sd of [-1, 1]) { const qi = q * 2 + (sd > 0 ? 1 : 0), xq = x0 + 10 + q * 20; setI(posts, qi, xq, 0, sd * 6.2); setI(ribs, qi, xq + 10, 2.5, sd * 11.5, 1, 1, 1, 0, sd * 0.84); }
      for (const y of [2.5, 5.5]) for (const sd of [-1, 1]) { const st = kit.box(m, [len, 0.5, 1.6], 0x5f594f, [x0 + len / 2, y, sd * (7 + (8 - y) * 0.9)], { center: true }); st.rotation.x = sd * 0.84; st.castShadow = false; }
      damSegs.push({ m, x: x0 + len / 2 });
    }
  }
  const damCars = []; for (let n = 0; n < 8; n++) damCars.push({ c: kit.car(scene, [0, 8, 0], P.cars[n % P.cars.length]), x0: n * 70, v: n % 2 ? 14 : -12, z: n % 2 ? -1.4 : 1.4 });
  const rocks = []; const rR = rng(44);
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + rR() * 1.6, 0), kit.mat(0x8a857c)); m.castShadow = true; scene.add(m); rocks.push({ m, x: -70 + rR() * 140, z: -8 + rR() * 16, d: rR() * 2.6, s: rR() * 6 }); }

  // ---------------- dry dock: pillars, apartment block, workers, ship ----------------
  const pillarGroup = (parent) => {
    const g = new THREE.Group(); parent.add(g);
    pParts.forEach(p => { const m = new THREE.Mesh(p.g, p.m); m.castShadow = true; m.receiveShadow = true; g.add(m); });
    return g;
  };
  const DOCK = [[868, 140], [928, 140], [950, 60]];
  const dockPillars = DOCK.map(([x, z]) => { const g = pillarGroup(scene); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; return g; });
  const HERO_D = V3(880, 0, 100);
  const heroDock = pillarGroup(scene); heroDock.position.copy(HERO_D); heroDock.rotation.y = Math.PI / 2;
  // formwork scaffolding around one pillar
  const scaff = new THREE.Group(); scene.add(scaff);
  for (let k = 0; k < 6; k++) for (const [dx, dz] of [[-10, -5], [10, -5], [-10, 5], [10, 5]]) kit.box(scaff, [0.3, 7, 0.3], 0xf2b632, [928 + dx, -30 + k * 7, 135 + dz]);
  for (let k = 1; k < 6; k++) { kit.box(scaff, [20.3, 0.3, 0.3], 0xf2b632, [928, -30 + k * 7, 130]); kit.box(scaff, [20.3, 0.3, 0.3], 0xf2b632, [928, -30 + k * 7, 140]); }
  // apartment block for scale
  const flat = new THREE.Group(); flat.position.set(925, -30, 100); scene.add(flat);
  kit.box(flat, [18, 42, 14], 0xd9c7a8, [0, 0, 0]);
  kit.box(flat, [18.6, 0.8, 14.6], 0x8a7a68, [0, 42, 0]);
  { const wins = []; for (let f = 0; f < 12; f++) for (let c = 0; c < 5; c++) { wins.push([-7.2 + c * 3.6, 1.6 + f * 3.4, -7.05]); } for (let f = 0; f < 12; f++) for (let c = 0; c < 4; c++) wins.push([-9.05, 1.6 + f * 3.4, -5 + c * 3.3]);
    const wi = inst(flat, new THREE.BoxGeometry(1.6, 1.6, 0.15), kit.mat(0x2d3a46, { roughness: 0.3 }), wins.length, false);
    wins.forEach(([x, y, z], i) => setI(wi, i, x, y, z, 1, 1, 1, Math.abs(x) > 9 ? Math.PI / 2 : 0));
    const bal = inst(flat, new THREE.BoxGeometry(3.0, 0.25, 1.2), kit.mat(0xf1ece2), 60, false);
    for (let f = 0; f < 12; f++) for (let c = 0; c < 5; c++) setI(bal, f * 5 + c, -7.2 + c * 3.6, 0.4 + f * 3.4, -7.6);
  }
  const dockPeople = []; for (let n = 0; n < 14; n++) dockPeople.push({ p: kit.person(scene, [0, -30, 0], 1), x: 840 + (n * 37) % 120, z: 50 + (n * 23) % 100, ph: n * 1.3, r: 2 + (n % 4) });
  const dockCars = [0, 1, 2].map(n => ({ c: kit.car(scene, [0, -30, 0], [0xf2c14e, 0xffffff, 0xe86a5c][n]), ph: n * 2.1 }));
  const crn = kit.crane(scene, [995, 150], 40, 46);
  const foam = []; for (let n = 0; n < 90; n++) { const m = kit.box(scene, [1.2, 1.2, 1.2], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; foam.push(m); }
  // the lifting ship: U-shaped twin hull with a tall portal
  const ship = new THREE.Group(); scene.add(ship);
  { const yel = 0xf2c14e;
    for (const s of [-1, 1]) { kit.box(ship, [84, 6, 8], yel, [0, -4, s * 15]); kit.box(ship, [84, 0.4, 8.2], 0x3a3f47, [0, 2, s * 15]); }
    kit.box(ship, [9, 6, 38], yel, [46, -4, 0]);
    kit.box(ship, [8, 6, 12], 0xf4f1ea, [46, 2, 0]); kit.box(ship, [8.2, 1.5, 12.2], 0x2d3a46, [46, 5.5, 0]);
    for (const x of [-16, 16]) for (const s of [-1, 1]) kit.box(ship, [3, 34, 3], 0xf1ece2, [x, 2, s * 15]);
    for (const x of [-16, 16]) kit.box(ship, [3.4, 3.4, 33], 0xf1ece2, [x, 36, 0]);
    for (const s of [-1, 1]) kit.box(ship, [35, 2.6, 2.6], 0xf1ece2, [0, 37, s * 15]);
  }
  const shipCables = [[-16, -4], [-16, 4], [16, -4], [16, 4]].map(() => unitRod(scene, 0.25, kit.mat(0x222222)));
  ship.visible = false;

  // ---------------- cutaway tank (S9–S11), far inland at z ~ 2600 ----------------
  const TK = V3(0, 0, 2600), TW = 120, TD = 50;
  const tank = new THREE.Group(); tank.position.copy(TK); scene.add(tank);
  kit.box(tank, [TW + 6, 2, TD + 6], 0x4b4f55, [0, -2, 0]);
  kit.box(tank, [TW, 6, TD], 0xc9a36b, [0, 0, 0]);
  kit.box(tank, [TW, 4, TD], 0xd8b57a, [0, 6, 0]);
  const topM = [0, 1, 2, 3, 4, 5].map(() => kit.mat(0xe6c88f, { unique: true }));
  const topSeg = topM.map((m, k) => { const b = kit.box(tank, [TW / 6, 2, TD], 0, [-TW / 2 + TW / 12 + k * TW / 6, 10, 0], { material: m }); b.geometry.translate(0, 1, 0); b.position.y = 10; return b; });
  const backW = kit.box(tank, [TW, 30, 0.5], 0x2f6f95, [0, 12, TD / 2]); backW.castShadow = false;
  const tankWaterM = new THREE.MeshStandardMaterial({ color: 0x5fa8cf, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.2 });
  const tankWater = new THREE.Mesh(new THREE.BoxGeometry(TW, 30, TD), tankWaterM); tankWater.position.set(0, 27, 0); tank.add(tankWater);
  const surfM = new THREE.MeshStandardMaterial({ color: 0x8fd0ec, transparent: true, opacity: 0.55, roughness: 0.2 });
  const surf = new THREE.Mesh(new THREE.BoxGeometry(TW, 0.4, TD), surfM); surf.position.set(0, 42, 0); tank.add(surf);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(tank, [1.2, 44, 1.2], 0x3a3f47, [sx * TW / 2, 0, sz * TD / 2]);
  for (const sz of [-1, 1]) kit.box(tank, [TW + 1.2, 1.2, 1.2], 0x3a3f47, [0, 43, sz * TD / 2]);
  for (const sx of [-1, 1]) kit.box(tank, [1.2, 1.2, TD], 0x3a3f47, [sx * TW / 2, 43, 0]);
  // pillar in the tank (S9): pivot at the downstream foot edge
  const tPiv = new THREE.Group(); tPiv.position.set(20, 12, 0); tank.add(tPiv);
  const tPil = pillarGroup(tPiv); tPil.position.set(-20, 30, 0); tPil.rotation.y = Math.PI / 2;
  const fish = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); tank.add(g); kit.box(g, [1.6, 0.7, 0.4], n % 2 ? 0xff8a2b : 0xc0c8d0, [0, 0, 0], { center: true }); kit.box(g, [0.6, 0.8, 0.15], 0xff6b3d, [-1.0, 0, 0], { center: true }); fish.push({ g, ph: n * 0.8, y: 18 + (n % 4) * 4.5, z: -12 + (n % 3) * 8 }); }
  const streaksT = []; for (let n = 0; n < 50; n++) { const m = kit.box(tank, [5, 0.18, 0.18], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; streaksT.push({ m, x0: (n * 37) % TW, y: 14 + (n * 7.3) % 26, z: -20 + (n * 11) % 40 }); }
  const grains = []; for (let n = 0; n < 160; n++) { const m = kit.box(tank, [0.7, 0.7, 0.7], [0xe6c88f, 0xd8b57a, 0xc9a36b][n % 3], [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; grains.push({ m, ph: (n * 0.137) % 1, x: -18 + (n * 7.7) % 36, z: -20 + (n * 13.1) % 40, vy: 4 + (n % 5) * 2 }); }
  // compaction pontoon + needles (S10), mat drum (S11)
  const pont = new THREE.Group(); tank.add(pont);
  kit.box(pont, [28, 3, 20], 0xf2c14e, [0, -1.5, 0]); kit.box(pont, [8, 5, 8], 0xf4f1ea, [-8, 1.5, 0]); kit.box(pont, [8.2, 1.2, 8.2], 0x2d3a46, [-8, 4.5, 0]);
  kit.box(pont, [1.2, 14, 1.2], 0xdddddd, [6, 1.5, -6]); kit.box(pont, [1.2, 14, 1.2], 0xdddddd, [6, 1.5, 6]); kit.box(pont, [1.4, 1.4, 14], 0xdddddd, [6, 15, 0]);
  const needles = [-9, -3, 3, 9].map(x => { const r = unitRod(tank, 0.7, kit.mat(0xc9ced3, { metalness: 0.4 })); r.userData.x = x; return r; });
  const rings = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.6 })); m.rotation.x = -Math.PI / 2; m.castShadow = false; tank.add(m); rings.push(m); }
  const drumGeo = new THREE.CylinderGeometry(1, 1, TD - 6, 18); drumGeo.rotateX(Math.PI / 2);
  const drum = new THREE.Mesh(drumGeo, kit.mat(0x7d766e)); drum.castShadow = true; tank.add(drum);
  const drumEnds = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.5, 18), kit.mat(0xf2c14e)); m.rotation.x = Math.PI / 2; m.position.z = s * (TD / 2 - 3); drum.add(m); return m; });
  void drumEnds;
  const matLayers = [[0xe3c58a, 0], [0xa89f94, 0.7], [0x6f6860, 1.4]].map(([c, y]) => { const b = kit.box(tank, [1, 0.7, TD - 6], c, [0, 0, 0]); b.geometry.translate(0.5, 0, 0); b.userData.y = y; return b; });
  const matCables = [-1, 1].map(() => unitRod(tank, 0.15, kit.mat(0x222222)));

  // ---------------- storm effects ----------------
  const rain = inst(scene, new THREE.BoxGeometry(0.05, 1.6, 0.05), kit.mat(0xdde6ee, { transparent: true, opacity: 0.6 }), 700, false);
  const rRn = rng(71), rainP = []; for (let n = 0; n < 700; n++) rainP.push([rRn() * 2 - 1, rRn(), rRn() * 2 - 1, 0.7 + rRn() * 0.6]);
  const splash = []; for (let n = 0; n < 70; n++) { const m = kit.box(scene, [0.8, 0.8, 0.8], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; splash.push({ m, x: -150 + (n * 47) % 300, ph: (n * 0.173) % 1, vy: 6 + (n % 5) * 1.6 }); }
  // inflow streaks through the bays (S3, S14)
  const flow = []; for (let n = 0; n < 260; n++) { const m = kit.box(scene, [0.45, 0.1, 6], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; flow.push({ m, x: -130 + (n * 31.7) % 260, z0: (n * 17.3) % 90, v: 9 + (n % 4) * 2 }); }
  const feather = kit.box(scene, [0.5, 0.1, 2.2], 0xd5dae2, [0, 0, 0], { center: true }); feather.visible = false;
  // tide gauges (S15)
  const gauge = (x, z) => { const g = new THREE.Group(); g.position.set(x, -4, z); scene.add(g); for (let k = 0; k < 10; k++) kit.box(g, [0.7, 1, 0.7], k % 2 ? 0xffffff : 0xd94a3a, [0, k, 0]); return g; };
  const gIn = gauge(-14, 20), gOut = gauge(-8, -14);

  // Gus
  const GS = 0.6, GF = 0.5, gus = kit.pigeon(scene, GS); gus.visible = false;
  const GUS_FINAL = V3(PX[HP], 22.5, -3.5);   // on the ridge of the hero pillar's housing roof

  // ---------------- overlays ----------------
  const lab = (txt, h = 2) => kit.label(scene, txt, [0, 0, 0], h);
  const L = {
    surge: lab('STORM SURGE'), dam: lab('SOLID DAM'), noTide: lab('NO TIDE'),
    warn: kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }),
    km: lab('≈ 9 km'), pillars: lab('65 PILLARS'), gates: lab('62 GATES'), w42: lab('42 m'),
    tonnes: lab('18,000 t'), dock: lab('DRY DOCK'), needles: lab('VIBRATING NEEDLES'), m200: lab('200 m MATS'),
    min75: lab('≈ 75 MIN'), tide: lab('3/4 OF THE TIDE'),
    title: kit.label(scene, 'OOSTERSCHELDEKERING', [0, 0, 0], 4),
    sub: kit.label(scene, 'Zeeland, Netherlands', [0, 0, 0], 2, { weight: 700 }),
  };
  const B = { worth: kit.bubble(scene, 'Worth it.', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  Object.values(L).concat(Object.values(B)).forEach(o => (o.visible = false));
  const dimRod = unitRod(scene, 0.25, kit.mat(0xff6b3d)); dimRod.visible = false;
  const dimTicks = [-1, 1].map(() => { const m = kit.box(scene, [0.4, 2.4, 0.4], 0xff6b3d, [0, 0, 0], { center: true }); m.visible = false; return m; });
  const pk = (t, t0, d = 0.4) => (t < t0 ? 0 : prog(t, t0, d, ease.back));
  const shownL = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const bubbleAt = (o, t, a, b, wp, cam, frac = 0.07) => {
    if (!(t >= a && t < b)) { o.visible = false; return; }
    let [x, y] = toScreen(wp, cam); x = clamp(x, -0.8, 0.5);
    if (y > -0.2 - 2 * frac && y < 0.22) y = y > -0.05 ? 0.22 : -0.22 - 2 * frac;
    y = clamp(y, -0.92, 0.9 - 2 * frac);
    screenPlace(o, cam, x, y, frac, pk(t, a));
  };

  // ---------------- timeline helpers ----------------
  const stormAt = t => {
    if (inS(t, 0)) return 0.6;
    if (inS(t, 1)) return lerp(0.6, 0, prog(t, T0(1), 1.5));
    if (inS(t, 12, 13)) return 1;
    if (inS(t, 14)) return 1 - prog(t, T0(14), 1.0);
    return 0;
  };
  const seaLv = t => {
    if (inS(t, 12, 13)) return lerp(0.3, 1.4, prog(t, T0(12), 2.5));
    if (inS(t, 14)) return lerp(1.6, 0.3, prog(t, T0(14) + 0.8, D(14)));
    if (inS(t, 15)) return 1.3 * Math.sin((t - T0(15)) * 2.0);
    return 0;
  };
  const estLv = t => {
    if (inS(t, 14)) return lerp(-0.6, 0.2, prog(t, T0(14) + 0.8, D(14)));
    if (inS(t, 15)) return 0.75 * 1.3 * Math.sin((t - T0(15)) * 2.0 - 0.25);
    if (inS(t, 12, 13)) return -0.6;
    return 0;
  };
  const waveAmp = (t, sea) => {
    if (inS(t, 0)) return 1.0;
    if (inS(t, 2)) return sea ? 0.6 : lerp(0.6, 0, prog(t, T0(2) + 0.3, 1.5));
    if (inS(t, 12, 13)) return sea ? 2.2 : 0.4;
    if (inS(t, 14)) return sea ? lerp(2.2, 0.8, prog(t, T0(14), 1.5)) : 0.8;
    if (inS(t, 17, 18)) return 1.0;
    return 0.6;
  };
  // pillar rise / gate positions
  const pillarRise = (i, t) => {
    if (t < T0(3)) return 0;
    const d = Math.abs(PX[i]);
    if (inS(t, 3)) return d < 300 ? prog(t, T0(3) + 0.5 + d / 300 * 1.6, 0.7, ease.back) : 0;
    if (inS(t, 4)) { if (d < 300) return 1; const xi = PX[i]; const tt = T0(4) + 0.2 + clamp((xi - 300) / 2500) * (D(4) - 0.6) + (xi < 0 ? -2 : 0); return prog(t, tt, 0.6, ease.back); }
    return 1;
  };
  const gateBottom = (j, t) => {
    if (t < T0(5)) return 60;
    const [a, b] = BAYS[j], x = (PX[a] + PX[b]) / 2, d = Math.abs(x);
    if (inS(t, 5)) return lerp(45, GOPEN, prog(t, T0(5) + 0.3 + Math.min(d, 400) / 400 * 1.8, 0.7, ease.out));
    if (inS(t, 12)) {
      if (j === HB) return GOPEN;
      const s = T0(12) + 0.2 + (D(12) - 1.3) * (1 - Math.min(d, 420) / 420);
      return lerp(GOPEN, GSHUT, prog(t, s, 1.1, ease.inOut));
    }
    if (inS(t, 13)) {
      if (j !== HB) return GSHUT;
      const t0 = T0(13);
      if (t < t0 + 1.95) return lerp(GOPEN, 2.9, prog(t, t0 + 0.6, 1.35, ease.inOut));
      return lerp(2.9, GSHUT, prog(t, t0 + 1.95, 0.45, ease.in));
    }
    if (inS(t, 14)) return lerp(GSHUT, GOPEN, prog(t, T0(14) + 0.3 + Math.min(d, 300) / 300 * 1.2, 1.1, ease.inOut));
    return GOPEN;
  };
  // Gus in the gag (S13)
  const gusGag = t => {
    const u = t - T0(13);
    if (u < 1.95) { const k = clamp(u / 1.95); return V3(lerp(-34, 0.5, k), 1.9 + Math.sin(u * 7) * 0.1 * (1 - k), lerp(-30, -3.0, k)); }
    if (u < 2.9) { const k = (u - 1.95) / 0.95; return V3(0.5 + k * 0.5, lerp(1.9, 14.6, k), lerp(-3, 6, Math.sin(k * Math.PI))); }
    const k = prog(u, 2.9, 0.35, ease.back); return V3(1.0, lerp(14.6, 16.6, k), lerp(4, 0.4, k));
  };

  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6); setGolden(gk);
    const sk = stormAt(t);
    if (scene.background !== stormTex && scene.background !== midTex) baseBg = scene.background;
    scene.background = sk > 0.8 ? stormTex : sk > 0.3 ? midTex : baseBg;
    scene.fog.color.copy(fogDay).lerp(fogGold, gk).lerp(fogStorm, sk);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.35 * sk); sun.intensity = 2.6 * (1 - 0.5 * sk);
    cloudM.color.set(0xffffff).lerp(_c.set(0x6d7680), sk);

    // water
    const sl = seaLv(t), el = estLv(t);
    seaW.forEach(w => (w.position.y = sl)); estW.forEach(w => (w.position.y = el));
    seaM.color.set(P.water).lerp(_c.set(0x4f7489), sk);
    const dead = inS(t, 2) ? prog(t, T0(2) + 0.4, 2.2) : 0;
    estM.color.set(P.water).lerp(_c.set(0x8c9a8c), dead).lerp(_c.set(0x557c90), sk * 0.7);
    bedM.color.set(0xd8c7a0).lerp(_c.set(0x5d5d58), dead);
    // wavelets
    const aS = waveAmp(t, true), aE = waveAmp(t, false);
    wv.forEach((w, i) => {
      const a = w.sea ? aS : aE, lv = w.sea ? sl : el;
      const y = lv - 0.25 + a * (0.18 + 0.22 * Math.sin(t * w.w + w.ph)), s = w.s * (0.5 + 0.5 * a);
      setI(wvM, i, w.x + Math.sin(t * 0.5 + w.ph) * 0.8, y, w.z, s, Math.max(0.05, a), s, w.ry);
    });
    wvM.instanceMatrix.needsUpdate = true;

    // dam (S1–S3)
    damSegs.forEach((d, k) => {
      let y = -32;
      if (inS(t, 1)) y = lerp(-6.5, 0, prog(t, T0(1) + Math.abs(d.x + 60) / 3500 * 2.2, 0.9, ease.out));
      else if (inS(t, 2)) y = 0;
      else if (inS(t, 3)) y = lerp(0, -32, prog(t, T0(3) + 0.2, 1.0, ease.in));
      d.m.position.y = y; d.m.visible = inS(t, 1) || y > -31;
    });
    rocks.forEach(r => (r.m.visible = false));
    damCars.forEach(c => { const x = -280 + (((c.x0 + c.v * t) % 560) + 560) % 560, seg = damSegs[clamp(Math.floor((x + 720) / 200), 0, damSegs.length - 1)]; c.c.visible = seg.m.visible && seg.m.position.y > -1; c.c.position.set(x, 8.15 + seg.m.position.y, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });

    // barrier state
    for (let i = 0; i < NP; i++) pK[i] = pillarRise(i, t);
    for (let j = 0; j < NB; j++) gY[j] = gateBottom(j, t);
    writeBarrier();
    cars.forEach((c, n) => { const x = inS(t, 17, 18) ? -150 + (((n * 31 + c.v * t) % 300) + 300) % 300 : -690 + (((c.x0 + c.v * t) % 1380) + 1380) % 1380; c.c.position.set(x, 15.75, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.visible = t >= T0(5); });

    // boats
    const idle = inS(t, 2);
    moored.forEach((b, n) => { b.body.rotation.x = Math.sin(t * 1.1 + n) * (idle ? 0.01 : 0.04); b.g.position.y = el + Math.sin(t * 1.3 + n) * 0.15; b.crew.forEach(c => (c.visible = !idle)); });
    workers.forEach(w => { const a = w.ph + w.w * t * (idle ? 0 : 1); w.b.g.position.set(w.cx + Math.cos(a) * w.r, el + Math.sin(t * 1.6 + w.ph) * 0.2, w.cz + Math.sin(a) * w.r); w.b.g.rotation.y = -a - Math.sign(w.w) * Math.PI / 2; w.b.body.rotation.x = Math.sin(t * 1.4 + w.ph) * 0.05; w.b.dredges.forEach((d, k) => (d.position.y = 1.6 + Math.sin(t * 2 + k) * 0.8)); });
    { const k = clamp(t / Math.max(1, D(0))); hookBoat.g.visible = t < T0(1) || inS(t, 16); hookBoat.g.position.set(lerp(-420, -340, k), el + Math.sin(t * 2.2) * 0.3, lerp(330, 300, k)); hookBoat.g.rotation.y = 0.5; hookBoat.body.rotation.x = Math.sin(t * 2.6) * 0.08; hookBoat.body.rotation.z = Math.sin(t * 1.7) * 0.04;
      if (inS(t, 16)) { const u = t - T0(16); hookBoat.g.position.set(-478 + u * 13, el + Math.sin(t * 2.2) * 0.2, 238); hookBoat.g.rotation.y = 0; } }
    quayPeople.forEach((q, n) => { const L0 = 280, z = 170 + (((q.ph + q.v * t) % L0) + L0) % L0; q.p.position.set(q.x, 3.0 + Math.abs(Math.sin(t * 6 + n)) * 0.05, z); q.p.rotation.y = q.v > 0 ? 0 : Math.PI; });
    clouds.forEach(c => c.m.position.set(c.x, c.y, c.z + c.v * t + (inS(t, 17, 18) ? c.v * 3 * (t - T0(17)) : 0)));
    gulls.forEach((q, n) => { const a = q.ph + t * 0.5, hx = n < 5 ? 0 : -560, hz = n < 5 ? 8 : 300; q.g.position.set(hx + Math.sin(a) * q.r, q.h + Math.sin(t * 1.3 + q.ph) * 0.6 + (n < 5 ? 12 : 0), hz + Math.cos(a) * q.r);
      if (inS(t, 18) && n < 4) { const b = q.ph + t * (0.9 + n * 0.15); q.g.position.set(GUS_FINAL.x - 7 + Math.sin(b) * (4 + n), GUS_FINAL.y + 2.5 + n * 0.8 + Math.sin(t * 1.7 + n) * 0.4, GUS_FINAL.z - 8 + Math.cos(b) * (4 + n)); q.g.rotation.y = -b; } q.g.rotation.y = -a; q.wl.forEach(w => (w.rotation.x = Math.sin(t * 9 + q.ph) * 0.6)); });

    // dock (S6–S8)
    const dockOn = inS(t, 6, 8);
    const flood = inS(t, 7) ? prog(t, T0(7) + 0.7, D(7) - 0.5, ease.inOut) : inS(t, 8) ? 1 : 0;
    pitW.position.y = lerp(-31, 0, flood); pitW.visible = flood > 0.01;
    dockGate.position.y = inS(t, 7) ? lerp(-36, -75, prog(t, T0(7) + 0.4, 0.8, ease.in)) : inS(t, 8) ? -75 : -36;
    flat.visible = inS(t, 6); scaff.visible = t < T0(7) + 0.7;
    dockPeople.forEach((d, n) => { d.p.visible = (inS(t, 6) || (inS(t, 7) && flood < 0.05)); const a = d.ph + t * 0.4; d.p.position.set(d.x + Math.cos(a) * d.r, -30, d.z + Math.sin(a) * d.r); d.p.rotation.y = -a; });
    dockCars.forEach((c, n) => { c.c.visible = inS(t, 6); const a = c.ph + t * 0.25; c.c.position.set(900 + Math.cos(a) * 55, -30, 100 + Math.sin(a) * 40); c.c.rotation.y = -a - Math.PI / 2; });
    crn.aim(930 + Math.sin(t * 0.4) * 10, 20, 130);
    const pour = inS(t, 7) && t > T0(7) + 0.5 && flood < 0.98;
    const wake = inS(t, 8) && t > T0(8) + 1.3; foam.forEach((m, n) => { if (wake) { const ph = ((t * 1.4 + n * 0.071) % 1); m.visible = true; m.position.set(ship.position.x + 44 + ph * 30, 0.3 + Math.sin(ph * Math.PI) * 1.2, HERO_D.z + (n % 2 ? 1 : -1) * (12 + (n % 7) * 1.3 + ph * 6)); m.scale.setScalar(1.6 - ph); return; } m.visible = pour; if (!pour) return; const ph = ((t * 1.2 + n * 0.071) % 1); m.position.set(816 + ph * 30, lerp(1, pitW.position.y + 0.5, ph * ph) + Math.sin(ph * Math.PI) * 4, 78 + (n * 7.3) % 44); m.scale.setScalar(1 + ph * 2.5); });
    // ship
    ship.visible = inS(t, 7, 8);
    let sx = 770, lift = 0;
    if (inS(t, 8)) { const u = t - T0(8); sx = lerp(HERO_D.x, 740, prog(u, 1.4, D(8) + 0.2, ease.in)); lift = 3.2 * prog(u, 0.35, 0.9, ease.inOut); }
    ship.position.set(sx, Math.sin(t * 1.1) * 0.12, HERO_D.z);
    if (inS(t, 7)) ship.position.set(lerp(700, 760, prog(t, T0(7), D(7))), Math.sin(t * 1.1) * 0.12, HERO_D.z);
    heroDock.position.set(inS(t, 8) ? sx : HERO_D.x, lift, HERO_D.z);
    shipCables.forEach((c, k) => { c.visible = inS(t, 8); if (c.visible) { const dx = [-16, -16, 16, 16][k], dz = [-4, 4, -4, 4][k]; setRod(c, V3(sx + dx * 0.5, 15.2 + lift, HERO_D.z + dz), V3(sx + dx, 36.5, HERO_D.z + dz * 3.5)); } });
    dockPillars.forEach(p => (p.visible = dockOn)); heroDock.visible = dockOn;

    // tank (S9–S11)
    const tankOn = inS(t, 9, 11);
    tank.visible = tankOn;
    if (tankOn) {
      const scour = inS(t, 9) ? prog(t, T0(9) + 0.8, 2.2, ease.in) : 0;
      tPil.visible = inS(t, 9); tPiv.rotation.z = -0.16 * scour; tPiv.position.y = 12 - 2.5 * scour;
      streaksT.forEach(s => { s.m.visible = inS(t, 9, 10); s.m.position.set(-TW / 2 + 3 + (((s.x0 + 40 * t) % (TW - 6)) + (TW - 6)) % (TW - 6), s.y, s.z); });
      const dxG = drumX(t); grains.forEach(g => { const on9 = inS(t, 9) && t > T0(9) + 0.5; if (inS(t, 11)) { const ph = (t * 1.3 + g.ph) % 1; g.m.visible = true; g.m.position.set(dxG + 2 + ph * 6 * (g.x / 18), 11.5 + g.vy * ph * (1 - ph) * 1.6, g.z); g.m.rotation.set(ph * 6, ph * 4, 0); return; } g.m.visible = on9; if (!on9) return; const ph = (t * 0.9 + g.ph) % 1; g.m.position.set(g.x + ph * 40, 12 + g.vy * ph * (1.2 - ph) * 3, g.z); g.m.rotation.set(ph * 6, ph * 4, 0); });
      fish.forEach(f => { const ph = ((t * 0.12 + f.ph * 0.1) % 1); f.g.position.set(-TW / 2 + 4 + ph * (TW - 8), f.y + Math.sin(t * 2 + f.ph) * 0.6, f.z); });
      // compaction sweep (S10) + mat (S11)
      const u10 = inS(t, 10) ? clamp((t - T0(10) - 0.3) / (D(10) + 0.1)) : t >= T0(11) ? 1 : 0;
      const px = lerp(-45, 45, u10);
      pont.visible = inS(t, 10, 11); pont.position.set(px, 42.3 + Math.sin(t * 1.5) * 0.15, inS(t, 11) ? 0 : 0);
      const bob = 0.5 + 0.5 * Math.sin((t - T0(10)) * 2 * Math.PI * 1.3 - Math.PI / 2);
      needles.forEach(r => { r.visible = inS(t, 10); if (!r.visible) return; const jit = Math.sin(t * 60 + r.userData.x) * 0.2 * bob; r.quaternion.identity(); r.position.set(px + r.userData.x + jit, lerp(30, 5, bob), -4); r.scale.y = 42 - r.position.y; });
      rings.forEach((m, n) => { m.visible = inS(t, 10); if (!m.visible) return; const ph = ((t * 1.6 + n / 12) % 1); m.position.set(px + [-9, -3, 3, 9][n % 4], 11.2, -4); m.scale.setScalar(0.5 + ph * 5); m.material.opacity = 0.7 * (1 - ph); });
      topSeg.forEach((b, k) => { const xk = -TW / 2 + TW / 12 + k * TW / 6, c = t >= T0(11) ? 1 : clamp((px - xk + 10) / 10); b.scale.y = lerp(1, 0.55, c); topM[k].color.set(0xe6c88f).lerp(_c.set(0xb08850), c); b.position.x = xk + (inS(t, 10) && Math.abs(px - xk) < 10 ? Math.sin(t * 50) * 0.12 : 0); });
      const u11 = inS(t, 11) ? clamp((t - T0(11) - 0.2) / (D(11) + 0.2)) : 0;
      const dx = drumX(t), base = 11.1;
      drum.visible = inS(t, 11); const rad = lerp(3.0, 1.8, u11); drum.scale.set(rad, rad, 1); drum.position.set(dx, base + rad, 0); drum.rotation.z = (54 - dx) / 2.4;
      matLayers.forEach(b => { b.visible = inS(t, 11) && dx < 53.5; b.position.set(dx, base + b.userData.y, 0); b.scale.x = Math.max(0.01, 54 - dx); });
      if (inS(t, 11)) pont.position.x = dx;
      matCables.forEach((c, k) => { c.visible = inS(t, 11); if (c.visible) setRod(c, V3(dx, base + rad, (k ? 1 : -1) * (TD / 2 - 3)), V3(dx, 42, (k ? 1 : -1) * 6)); });
    }

    // storm (rain placed in post), splash on closed gates
    const sp = inS(t, 12, 13);
    splash.forEach(s => { const ph = (t * 0.8 + s.ph) % 1, bay = Math.floor((s.x + 22.5 + 697.5) / SP), j = clamp(bay - 0, 0, NB - 1); s.m.visible = sp && gY[j] < 0; if (!s.m.visible) return; s.m.position.set(s.x, sl + s.vy * ph * (1.3 - ph) * 2.4, -4 - ph * 6); s.m.scale.setScalar(1.5 - ph); });
    // inflow streaks
    const flowOn = (inS(t, 3) && t > T0(3) + 1.2) || inS(t, 14, 15);
    flow.forEach(f => {
      const j = Math.floor((f.x + 697.5) / SP) , bayOpen = gY[clamp(j, 0, NB - 1)] > 0;
      f.m.visible = flowOn && bayOpen && Math.abs(((f.x + 697.5) % SP) - SP / 2) < BW / 2 - 1; if (!f.m.visible) return;
      const dir = inS(t, 15) ? Math.cos((t - T0(15)) * 2.0) : 1, z = -40 + (((f.z0 + f.v * t * (inS(t, 15) ? 0.6 : 1)) % 100) + 100) % 100;
      f.m.position.set(f.x, (z < ZS ? sl : el) + 0.06, dir > 0 ? z : -z + 60 - 40); f.m.scale.z = 0.6 + Math.abs(dir);
    });
    // feather (S13)
    const fOn = inS(t, 13) && t > T0(13) + 1.95;
    feather.visible = fOn;
    if (fOn) { const gb = gY[HB]; feather.position.set(1.0, Math.max(gb, sl + 0.12) + 0.03, -3.0); feather.rotation.set(0.35 + Math.sin(t * 13) * 0.25, 0.5 + Math.sin(t * 9) * 0.3, 0); }
    gIn.visible = gOut.visible = inS(t, 14, 15);

    // Gus
    let gOn = false;
    if (inS(t, 13)) {
      gOn = true; gus.scale.setScalar(GS); gus.position.copy(gusGag(t));
      const u = t - T0(13);
      const yaw = u < 1.95 ? Math.atan2(-27, 34.5) : u < 2.9 ? Math.atan2(-1, 0) : Math.PI / 2 - 0.35;
      gus.rotation.set(0, yaw, u < 1.95 ? -0.1 : 0);
      gus.userData.flap(t, u < 3.0);
    } else if (inS(t, 18)) {
      gOn = true; gus.scale.setScalar(GF); gus.position.copy(GUS_FINAL);
      gus.position.y += Math.abs(Math.sin((t - T0(18)) * 3.2)) * 0.04;
      const uf = t - T0(18); gus.rotation.set(0, gusYawEnd + Math.sin(t * 1.6) * 0.15, 0); gus.userData.flap(t, (uf > 1.1 && uf < 1.5) || (uf > 2.5 && uf < 2.9));
    }
    gus.visible = gOn;
  });

  // final camera geometry (S18): Gus front three-quarter on the housing ridge, camera gliding in from the estuary side
  const finA = u => lerp(1.8, 0.45, u), finD = u => lerp(5.1, 4.1, u);
  const gusYawEnd = (() => { const ph = finA(0.5) + 0.8; return Math.atan2(-Math.cos(ph), Math.sin(ph)); })();

  // ---------------- overlays + rain (after the camera moves) ----------------
  const post = (t, cam) => {
    // rain around the camera
    const rOn = inS(t, 12, 13) ? 1 : 0;
    rainP.forEach(([a, b, c, s], i) => { const y = ((b - t * 1.9 * s) % 1 + 1) % 1; setI(rain, i, cam.position.x + a * 30, cam.position.y - 12 + y * 26, cam.position.z + c * 30, rOn || 0.0001, rOn || 0.0001, rOn || 0.0001, 0, 0.15, 0.1); });
    rain.instanceMatrix.needsUpdate = true;

    shownL(L.surge, t, 1.3, T0(1), 0, 0.72, 0.065, cam);
    shownL(L.dam, t, wt(/dam/i, 1, 3.2), T0(2), 0, 0.72, 0.065, cam);
    shownL(L.noTide, t, wt(/stops/i, 2, 2.2), T0(3), 0, 0.72, 0.065, cam);
    if (inS(t, 2)) shownL(L.warn, t, wt(/die/i, 2, 3.2), T0(3), 0, 0.30, 0.13, cam);
    shownL(L.km, t, wt(/nine/i, 4, 1), wt(/sixty/i, 4, 3), 0, 0.72, 0.065, cam);
    shownL(L.pillars, t, wt(/sixty/i, 4, 3), T0(5), 0, 0.72, 0.065, cam);
    shownL(L.gates, t, wt(/sixty/i, 5, 1.2), T0(6), 0, 0.72, 0.065, cam);
    shownL(L.w42, t, wt(/forty/i, 5, 2.6), T0(6), 0, -0.7, 0.06, cam);
    shownL(L.tonnes, t, wt(/eighteen/i, 6, 3.6), T0(7), 0, 0.72, 0.07, cam);
    shownL(L.dock, t, wt(/dry/i, 7, 0.9), T0(8), 0, 0.72, 0.06, cam);
    if (inS(t, 9)) bubbleAt(L.warn, t, wt(/wash/i, 9, 2.4), T0(10), tank.localToWorld(V3(0, 44, 0)), cam, 0.14);
    shownL(L.needles, t, wt(/needles/i, 10, 2.5), T0(11), 0, 0.72, 0.06, cam);
    shownL(L.m200, t, wt(/hundred/i, 11, 2), T0(12), 0, -0.72, 0.06, cam);
    shownL(L.min75, t, wt(/seventy/i, 12, 3.5), T0(13), 0, 0.72, 0.065, cam);
    if (inS(t, 13)) bubbleAt(B.worth, t, T0(13) + 3.25, T0(14), gus.position.clone().add(V3(0, 1.1, 0)), cam, 0.065); else B.worth.visible = false;
    shownL(L.tide, t, wt(/quarters/i, 15, 2), T0(16), 0, 0.72, 0.06, cam);
    shownL(L.title, t, T0(17) + 0.4, T0(18), 0, 0.74, 0.075, cam);
    shownL(L.sub, t, T0(17) + 0.9, T0(18), 0, 0.5, 0.05, cam);
    // 42 m dimension across the hero gate
    const dOn = inS(t, 5) && t >= wt(/forty/i, 5, 2.6);
    dimRod.visible = dOn; dimTicks.forEach(m => (m.visible = dOn));
    if (dOn) { const k = prog(t, wt(/forty/i, 5, 2.6), 0.5, ease.out), a = V3(-BW / 2, 1.8, -4.2), b = V3(lerp(-BW / 2, BW / 2, k), 1.8, -4.2); setRod(dimRod, a, b); dimRod.rotation.set(0, 0, -Math.PI / 2); dimRod.position.copy(a); dimRod.scale.set(1, Math.max(0.01, b.x - a.x), 1); dimTicks[0].position.copy(a); dimTicks[1].position.copy(b); }
    if (t >= T0(18) + 0.6) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, clamp(hx + 0.12, -0.8, 0.5), Math.min(hy - 0.02, -0.33), 0.07, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
    if (DEBUG && inS(t, 18)) {
      gus.updateMatrixWorld(true);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const pv = V3();
      gus.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { pv.fromBufferAttribute(a, i); o.localToWorld(pv); pv.project(cam); x0 = Math.min(x0, pv.x); x1 = Math.max(x1, pv.x); y0 = Math.min(y0, pv.y); y1 = Math.max(y1, pv.y); } });
      const bc = gus.localToWorld(V3(0, 0.6, 0)).project(cam), hd = gus.localToWorld(V3(0.68, 1.47, 0)).project(cam);
      const clear = kit.isClear(scene.children.filter(o => o.isMesh && o !== gus), cam.position.toArray(), GUS_FINAL.toArray(), 1.0);
      console.error(`GUS t=${t.toFixed(2)} width=${((x1 - x0) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% clear=${clear}`);
    }
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const K = u => ease.cruise(u);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const lin = (p0, p1, l0, l1) => (t, u) => { const k = K(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  // S0 hook: fast low skim through the oyster stakes toward the open sea mouth, storm clouds ahead
  dir.follow(0, (t, u) => {
    const z = lerp(470, 150, u), x = -455 + Math.sin(t * 1.3) * 6 + u * 70, y = 1.6 + Math.sin(t * 2.6) * 0.25 + u * 1.2;
    return { pos: [x, y, z], look: [x + 6 + u * 10, y - 0.3 + u * 2, z - 30] };
  });
  // S1 dam rises across the mouth
  dir.follow(T0(1), (t, u) => { const k = K(u), x = lerp(90, -150, k); return { pos: [x, lerp(15, 10, k), lerp(40, 30, k)], look: [x - 40, 3, 0] }; });
  // S2 dead estuary: low over the grey plots, dam on the horizon
  dir.follow(T0(2), lin([-470, 3.0, 290], [-430, 4.2, 215], [-380, 1.5, 100], [-330, 3.5, 0]));
  // S3 twist: dam sinks, pillars rise, water streams through
  dir.follow(T0(3), orbitF(0, 4, 0, 74, 46, 15, 9, 1.2, -0.15, 3));
  // S4 long fly along the line as pillars pop up
  dir.follow(T0(4), (t, u) => { const k = K(u), x = lerp(-40, 700, k); return { pos: [x, lerp(14, 20, k), lerp(40, 55, k)], look: [x + 70, 6, 0] }; });
  // S5 gates drop in; close on the hero gate face from the sea side
  dir.follow(T0(5), (t, u) => { const k = K(u), x = lerp(-75, 55, k); return { pos: [x, lerp(10, 8, k), lerp(-46, -38, k)], look: [x * 0.6 + 8, 8.5, 0] }; });
  // S6 dry dock: low at the pillar foot, looking up at pillar + apartment block
  dir.follow(T0(6), (t, u) => { const k = K(u), a = lerp(-2.9, -1.85, k), r = lerp(48, 40, k); return { pos: [903 + Math.sin(a) * r, lerp(-26, -20, k), 100 + Math.cos(a) * r], look: [903, lerp(-8, -4, k), 100] }; });
  // S7 the sea pours into the pit (high over the rim)
  dir.follow(T0(7), (t, u) => { const k = K(u), a = lerp(-1.7, -0.45, k), r = lerp(92, 68, k), c = V3(880, -12, 100); return { pos: [c.x + Math.sin(a) * r, lerp(42, 30, k), c.z + Math.cos(a) * r], look: [c.x - 20, c.y, c.z] }; });
  // S8 ship lifts the pillar and sails out (tracking)
  dir.follow(T0(8), (t, u) => { const k = K(u), sxp = ship.position.x; return { pos: [lerp(680, 905, k), lerp(9, 7, k), lerp(50, 60, k)], look: [sxp - 4, 9, HERO_D.z] }; });
  // S9 cutaway: scour under the pillar
  const TC = tank.position;
  dir.follow(T0(9), (t, u) => { const k = K(u); return { pos: [TC.x + lerp(-48, 6, k), lerp(31, 26, k), TC.z - lerp(102, 82, k)], look: [TC.x + 4, 27, TC.z] }; });
  // S10–S11 needles then the mat (one shot, tracking along the tank)
  const camS10 = t => { const px = lerp(-45, 45, clamp((t - T0(10) - 0.3) / (D(10) + 0.1))); return { pos: V3(TC.x + px * 0.15 - 8, 24, TC.z - 50), look: V3(TC.x + px * 0.5, 18, TC.z) }; };
  const drumX = t => lerp(54, -50, ease.inOut(clamp((t - T0(11) - 0.2) / (D(11) + 0.2))));
  const camS11 = t => { const dx = drumX(t); return { pos: V3(TC.x - dx * 0.35 + 6, 16, TC.z - 36), look: V3(TC.x + dx * 0.6, 12, TC.z) }; };
  dir.follow(T0(10), (t, u) => {
    if (t < T0(11)) { const c = camS10(t); return { pos: c.pos.toArray(), look: c.look.toArray() }; }
    const a = camS10(T0(11) - 0.001), c = camS11(t), b = prog(t, T0(11), 0.8, ease.inOut);
    return { pos: a.pos.lerp(c.pos, b).toArray(), look: a.look.lerp(c.look, b).toArray() };
  });
  // S12 storm: along the sea face as the gates close toward the camera
  dir.follow(T0(12), (t, u) => { const k = K(u); return { pos: [lerp(250, 120, k), lerp(14, 9, k), lerp(-58, -40, k)], look: [lerp(60, 0, k), 4, -2] }; });
  // S13 Gus gag: chase behind Gus, then hold on the gate face as he pops over the top
  dir.follow(T0(13), (t, u) => {
    const uu = t - T0(13), g = gusGag(Math.min(t, T0(13) + 1.9));
    const chase = { pos: V3(g.x - 5.5, g.y + 1.3, g.z - 4.5), look: V3(g.x + 3, g.y + 0.4, g.z + 4) };
    const stop = { pos: V3(3.5, 2.8, -12.5), look: V3(0.5, 2.6, -2) };
    const cu = clamp((uu - 2.4) / 1.9), bA = lerp(0.8, -0.6, cu), cR = lerp(12, 7.5, cu), crane = { pos: V3(1 + Math.sin(bA) * cR, lerp(13.4, 15.2, cu), 0.4 - Math.cos(bA) * cR), look: V3(1, lerp(15.0, 16.6, cu), 0) };
    const b1 = prog(uu, 1.45, 0.7, ease.inOut), b2 = prog(uu, 2.35, 0.8, ease.inOut);
    const pos = chase.pos.lerp(stop.pos, b1).lerp(crane.pos, b2), look = chase.look.lerp(stop.look, b1).lerp(crane.look, b2);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S14–S15 gates rise, tide rushes in, then sloshes in and out past the gauges
  dir.follow(T0(14), (t, u) => { const k = K(u), x = lerp(85, -85, k); return { pos: [x, lerp(7, 5.5, k), lerp(42, 34, k)], look: [x - 22, 1.5, 0] }; });
  // S16 busy estuary: skim past mussel boats and oyster stakes
  dir.follow(T0(16), (t, u) => { const k = K(u), bx = -478 + (t - T0(16)) * 13; return { pos: [lerp(-505, -455, k), lerp(5, 6.5, k), 270], look: [bx + 8, 1.5, 238] }; });
  // S17 golden reveal along the barrier
  dir.follow(T0(17), (t, u) => { const k = 0.25 * K(u) + 0.75 * u, a = lerp(1.25, 0.3, k), r = lerp(140, 72, k); return { pos: [Math.sin(a) * r, lerp(48, 22, k), Math.cos(a) * r], look: [-30, 6, 0] }; });
  // S18 final: Gus on the housing ridge, front three-quarter, camera gliding in; Gus low in frame
  dir.follow(T0(18), (t, u) => {
    const g = GUS_FINAL.clone(); g.y += 0.6 * GF;
    const a = finA(u), d = finD(u);
    const pos = g.clone().add(V3(Math.sin(a) * d, lerp(0.5, 0.15, u) * d, Math.cos(a) * d));
    pos.add(V3(Math.sin(t * 2.3) * 0.16, Math.sin(t * 3.1) * 0.07, Math.cos(t * 1.9) * 0.16));
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(0.46 * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([0.15, wt(/dam/i, 1, 3.2), wt(/die/i, 2, 3.2), wt(/twist/i, 3, 0.5), wt(/nine/i, 4, 1), wt(/sixty/i, 4, 3), wt(/sixty/i, 5, 1.2), wt(/eighteen/i, 6, 3.6), wt(/pour/i, 7, 2.6), wt(/lifts/i, 8, 1.6), wt(/wash/i, 9, 2.4), wt(/fix/i, 10, 0.5), wt(/hundred/i, 11, 2), wt(/seventy/i, 12, 3.5), T0(13) + 2.0, wt(/rushes/i, 14, 3.4), wt(/quarters/i, 15, 2), T0(17) + 0.4].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.3, wt(/dam/i, 1, 3.2), wt(/stops/i, 2, 2.2), wt(/die/i, 2, 3.2), wt(/nine/i, 4, 1), wt(/sixty/i, 4, 3), wt(/sixty/i, 5, 1.2), wt(/forty/i, 5, 2.6), wt(/eighteen/i, 6, 3.6), wt(/dry/i, 7, 0.9), wt(/wash/i, 9, 2.4), wt(/needles/i, 10, 2.5), wt(/hundred/i, 11, 2), wt(/seventy/i, 12, 3.5), T0(13) + 3.25, wt(/quarters/i, 15, 2), T0(17) + 0.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(13) + 2.4, type: 'thud' }, { t: T0(7) + 0.5, type: 'thud' }, { t: T0(1) + 1.2, type: 'thud' }, { t: wt(/fix/i, 10, 0.5), type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

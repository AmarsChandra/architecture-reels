// Heliotrop, Freiburg: a round timber house that turns on one fixed wooden mast to follow the sun.
// Hook: the house swinging its glass face into the sun; 8 buses of weight; a teased wall trick; the sun races
// over an ordinary house (one side always shady); naive glass cube freezes, leaks heat and cracks; it shatters
// and a ghost drum follows the sun; mast with spiral stairs; floors drop on; slewing ring + motor (cutaway);
// two light bulbs; dial: 15 degrees an hour; Gus DJ scratches the "turntable", garden party in slow motion;
// twist: glass half vs insulated half (roof lifts); winter/summer turning; rooftop tracking array; 4 parking
// spaces + 5x energy; golden finale; Gus on the garden fence with the house turning behind him.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, meshBox, instBoxes, withFollow, placeHud, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, buses: 1, tease: 2, sun: 3, naive: 4, fail: 5, fix: 6, mast: 7, floors: 8, ring: 9, motor: 10, dial: 11, gag1: 12, gag2: 13, twist: 14, season: 15, array: 16, park: 17, finale: 18, reveal: 19, follow: 20 };

  // ---------------- constants ----------------
  const R = 5.6;                 // drum radius
  const PH = 2.9;                // plinth height (ring sits on top)
  const FY = 3.4, FH = 3.1;      // first floor bottom, storey height
  const ROOFY = FY + 3 * FH;     // 12.7
  const MASTH = 14.2;
  const AY = 15.3;               // array pivot height
  const PLOT = 22;               // fence square half size
  const GUSF = { x: 6, y: 1.3, z: PLOT };   // final perch (fence post top)
  const STK = { x: 5.75, z: 1.75 };         // DJ speaker stack (just outside the drum edge)

  // ---------------- materials ----------------
  const plank = (seed, base, vertical = true) => { const r = rnd(seed); return canvasTex(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 16) { const k = 0.9 + r() * 0.18; g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; if (vertical) g.fillRect(x, 0, 16, h); else g.fillRect(0, x, w, 16); g.fillStyle = 'rgba(50,32,18,0.35)'; if (vertical) g.fillRect(x, 0, 2, h); else g.fillRect(0, x, w, 2); }
  }); };
  const timberTex = plank(5, [176, 128, 84]); timberTex.repeat.set(10, 2);
  const timberMat = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.85, side: THREE.DoubleSide });
  const mastTex = plank(9, [196, 150, 100], false); mastTex.repeat.set(3, 6);
  const mastMat = new THREE.MeshStandardMaterial({ map: mastTex, roughness: 0.85, side: THREE.DoubleSide });
  const glassTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#cfe6f5'); gr.addColorStop(0.5, '#8fbcdc'); gr.addColorStop(1, '#a9d0ea'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(90, 0); g.lineTo(20, h); g.lineTo(-30, h); g.fill(); g.fillStyle = '#3a4650'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, h); });
  glassTex.repeat.set(12, 1);
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTex, color: 0x4a7fb4, roughness: 0.18, metalness: 0.15, emissive: new THREE.Color(0xffe6a8), emissiveIntensity: 0, side: THREE.DoubleSide });
  const concreteTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(4); g.fillStyle = '#cfcac0'; g.fillRect(0, 0, w, h); for (let n = 0; n < 1400; n++) { g.fillStyle = r() > 0.5 ? 'rgba(80,80,80,0.12)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); } g.fillStyle = 'rgba(70,70,70,0.25)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); });
  concreteTex.repeat.set(6, 1);
  const concMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.95, side: THREE.DoubleSide });
  const insulMat = kit.mat(0xffd23f, { emissive: 0x8a6a00, emissiveIntensity: 0.35 }), skinMat = kit.mat(0x6b5a48), slabMat = kit.mat(0xd8c9a8), roofMat = kit.mat(0x7f8a72);
  const railMat = kit.mat(0x2f4a6e, { roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
  const cellTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#20345a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,220,255,0.55)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, w, h / 3); });
  cellTex.repeat.set(2, 2);
  const cellMat = new THREE.MeshStandardMaterial({ map: cellTex, roughness: 0.3, metalness: 0.4, emissive: new THREE.Color(0xffd27a), emissiveIntensity: 0 });
  const steelMat = kit.mat(0x8e959c, { metalness: 0.4, roughness: 0.5 });
  const darkMat = kit.mat(0x2b2f36);

  // ---------------- ground (grid of tiles, not one big quad) ----------------
  const grassTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(12); g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h); for (let n = 0; n < 2600; n++) { const v = 170 + r() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},0.55)`; const x = r() * w, y = r() * h; g.fillRect(x, y, 2, 4 + r() * 5); } for (let n = 0; n < 40; n++) { g.fillStyle = 'rgba(150,150,150,0.25)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 22, 6 + r() * 12, r() * 3, 0, 7); g.fill(); } });
  grassTex.repeat.set(6, 6);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x9ccf7a, map: grassTex, roughness: 1 });
  const GRASS = new THREE.Color(0x9ccf7a), SNOW = new THREE.Color(0xf2f5f8);
  {
    const T = 30, N = 30, geo = new THREE.PlaneGeometry(T, T).rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(geo, grassMat, N * N), d = new THREE.Object3D(), c = new THREE.Color(), r = rng(3);
    let i = 0;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { d.position.set(-450 + T / 2 + a * T, 0, -450 + T / 2 + b * T); d.updateMatrix(); m.setMatrixAt(i, d.matrix); const k = 0.93 + r() * 0.07; m.setColorAt(i, c.setRGB(k, k, k)); i++; }
    m.instanceColor.needsUpdate = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  }
  const lay = (w, d, color, x, z, y = 0.03, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };
  // street with lane dashes beyond the front fence, gravel path, driveway pad
  for (let x = -420; x < 420; x += 60) lay(60, 9, 0x5d6168, x + 30, 31.5);
  for (let x = -420; x < 420; x += 60) lay(60, 2.4, 0xc9c3b6, x + 30, 25.8, 0.04);
  { const list = []; for (let x = -300; x < 300; x += 6) list.push({ p: [x, 0.05, 31.5], s: [3, 0.02, 0.25] }); instBoxes(scene, kit.mat(0xf2f2ea), list, false); }
  const path = lay(2.2, 17, 0xd9cfb8, 0, PLOT - 8.5, 0.04);
  const pad = lay(12.5, 7.5, 0xbdb6a8, 14.2, -13.5, 0.04);

  // hills on the horizon
  {
    const r = rng(17), list = [];
    for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2 + r() * 0.1, d = 330 + r() * 80, h = 40 + r() * 60; list.push({ p: [Math.sin(a) * d, h / 2 - 2, Math.cos(a) * d], s: [120 + r() * 80, h, 120 + r() * 80], ry: r() * 3 }); }
    instBoxes(scene, kit.mat(0x5f8a5a), list, false, new THREE.ConeGeometry(0.5, 1, 7));
  }

  // ---------------- trees (instanced, moderate count) ----------------
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x6faa55, roughness: 0.9, flatShading: true });
  const LEAF = new THREE.Color(0x6faa55), FROST = new THREE.Color(0xe8eef2);
  const trees = [];
  {
    const r = rng(21);
    const spots = [[-17, -17], [-18, 14], [-12, -19], [18, 4], [-19, -3], [12, 18.5], [-6, -19]];
    for (const [x, z] of spots) trees.push({ x, z, s: 1.4 + r() * 0.5 });
    for (let x = -120; x <= 120; x += 13) for (const z of [27.4, 36]) if (r() > 0.3) trees.push({ x: x + r() * 4, z: z + r() * 0.6, s: 1.3 + r() * 0.6 });
    for (let k = 0; k < 18; k++) { const a = r() * Math.PI * 2, d = 40 + r() * 70; const x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 24 && z < 40) continue; trees.push({ x, z, s: 1.4 + r() * 0.8 }); }
    const tr = trees.map(o => ({ p: [o.x, 0.8 * o.s, o.z], s: [0.4 * o.s, 1.6 * o.s, 0.4 * o.s] }));
    const cr = trees.map(o => ({ p: [o.x, 2.6 * o.s, o.z], s: [2.6 * o.s, 2.9 * o.s, 2.6 * o.s], ry: o.x }));
    instBoxes(scene, kit.mat(0x8a6a4a), tr, true, new THREE.CylinderGeometry(0.4, 0.55, 1, 6));
    instBoxes(scene, crownMat, cr, true, new THREE.IcosahedronGeometry(0.5, 0));
  }
  // hedges along the side fences
  instBoxes(scene, crownMat, [{ p: [-PLOT + 1, 0.6, -6], s: [1.4, 1.2, 18] }, { p: [PLOT - 1, 0.6, 9], s: [1.4, 1.2, 12] }]);

  // ---------------- neighbourhood (plaster houses with solar roofs) ----------------
  const neigh = [];
  {
    const cols = [0xe9c46a, 0xd98c6a, 0x9cc5c9, 0xe5ddd0, 0xc7a3c9, 0xa8c686, 0xf0b98a];
    const winTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,60,80,0.75)'; g.fillRect(36, 30, 56, 64); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(36, 92, 56, 6); });
    const rows = [[-70, 50], [-42, 50], [-14, 52], [14, 50], [42, 52], [70, 50], [-58, -48], [-28, -46], [6, -48], [36, -46], [64, -48], [-52, 0], [55, -12], [55, 16]];
    rows.forEach(([x, z], i) => {
      const w = 16, d = 11, h = 9 + (i % 3) * 3;
      const mt = new THREE.MeshStandardMaterial({ color: cols[i % cols.length], map: winTex, roughness: 0.9 });
      const tx = winTex.clone(); tx.needsUpdate = true; tx.repeat.set(w / 3.2, h / 3); mt.map = tx;
      const ry = Math.abs(x) > 50 && Math.abs(z) < 20 ? Math.PI / 2 : 0;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
      meshBox(g, new THREE.BoxGeometry(w, h, d), mt, [0, h / 2, 0]);
      const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.5, 0); s.lineTo(d / 2 + 0.5, 0); s.lineTo(0, 3.6); s.closePath();
      const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: w + 1, bevelEnabled: false }).translate(0, 0, -(w + 1) / 2).rotateY(Math.PI / 2), kit.mat(0x8c4a3a)); roof.position.y = h; roof.castShadow = true; g.add(roof);
      const pv = meshBox(g, new THREE.BoxGeometry(w - 2, 0.12, 3.2), cellMat, [0, h + 1.8, (z > 0 ? -1 : 1) * 2.7]); pv.rotation.x = (z > 0 ? -1 : 1) * 0.58;
      // balconies on the garden side
      for (let k = 1; k < h / 3; k++) meshBox(g, new THREE.BoxGeometry(w - 3, 0.2, 1.3), kit.mat(0xb8bec4), [0, k * 3, (z > 0 ? -1 : 1) * (d / 2 + 0.6)]);
      neigh.push({ x, z, w: ry ? d : w, d: ry ? w : d, h: h + 4 });
    });
  }
  // street traffic
  const traffic = [0, 1, 2, 3].map(i => ({ c: kit.car(scene, [0, 0, 0], kit.PALETTE ? 0 : [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][i]), v: i % 2 ? 7 : -8, z: i % 2 ? 29.6 : 33.4, x0: -150 + i * 85 }));
  traffic.forEach((o, i) => o.c.children.slice(0, 2).forEach(ch => { ch.material = kit.mat([0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][i]); }));
  const carX = (o, t) => ((o.x0 + o.v * t + 300) % 600 + 600) % 600 - 300;

  // ---------------- garden fence (picket) ----------------
  {
    const posts = [], rails = [];
    for (let x = -PLOT; x <= PLOT; x += 2) for (const z of [-PLOT, PLOT]) if (!(z === PLOT && Math.abs(x) < 2)) posts.push({ p: [x, 0.65, z], s: [0.16, 1.3, 0.16] });
    for (let z = -PLOT + 2; z < PLOT; z += 2) for (const x of [-PLOT, PLOT]) posts.push({ p: [x, 0.65, z], s: [0.16, 1.3, 0.16] });
    for (const y of [0.45, 1.05]) {
      for (const z of [-PLOT, PLOT]) { if (z === PLOT) { rails.push({ p: [-12, y, z], s: [20, 0.09, 0.07] }); rails.push({ p: [12, y, z], s: [20, 0.09, 0.07] }); } else rails.push({ p: [0, y, z], s: [2 * PLOT, 0.09, 0.07] }); }
      for (const x of [-PLOT, PLOT]) rails.push({ p: [x, y, 0], s: [0.07, 0.09, 2 * PLOT] });
    }
    instBoxes(scene, kit.mat(0xefe9dc), posts); instBoxes(scene, kit.mat(0xefe9dc), rails);
  }

  // ---------------- sun disc (sky) + sunbeam ----------------
  const sunTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.28, 'rgba(255,240,170,1)'); gr.addColorStop(0.42, 'rgba(255,214,120,0.5)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false })); sunDisc.scale.set(150, 150, 1); scene.add(sunDisc);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(7, 3.5, 70, 20, 1, true).translate(0, 35, 0), beamMat);
  // season coin for the tease: snowflake on one face, sun on the other, flipping
  const coinFace = (draw, bg) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); draw(g); });
  const snowFace = coinFace(g => { g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, x = 128 + Math.cos(a) * 80, y = 128 + Math.sin(a) * 80; g.beginPath(); g.moveTo(128, 128); g.lineTo(x, y); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + Math.cos(a) * 50, 128 + Math.sin(a) * 50); g.lineTo(128 + Math.cos(a) * 50 + Math.cos(a + s * 0.8) * 26, 128 + Math.sin(a) * 50 + Math.sin(a + s * 0.8) * 26); g.stroke(); } } }, '#3f8fd8');
  const sunFace = coinFace(g => { g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.fill(); g.strokeStyle = '#fff3b0'; g.lineWidth = 12; g.lineCap = 'round'; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; g.beginPath(); g.moveTo(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62); g.lineTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.stroke(); } }, '#f08a24');
  const coin = new THREE.Group(); scene.add(coin);
  { const a = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ map: snowFace, transparent: true })); a.position.z = 0.03; coin.add(a);
    const b = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ map: sunFace, transparent: true })); b.rotation.y = Math.PI; b.position.z = -0.03; coin.add(b);
    coin.add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.05, 32).rotateX(Math.PI / 2), kit.mat(0xffffff))); }

  // ---------------- the Heliotrop ----------------
  const helio = new THREE.Group(); scene.add(helio);
  // plinth: full and cutaway versions
  const cutCyl = (r, h, gap, open, mat, segs = 28) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segs, 1, true, gap + open / 2, Math.PI * 2 - open).translate(0, h / 2, 0), mat);
  const plinth = new THREE.Group(); helio.add(plinth);
  const plinthFull = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, PH, 28).translate(0, PH / 2, 0), concMat); plinthFull.castShadow = plinthFull.receiveShadow = true; plinth.add(plinthFull);
  const CUTA = 0.95;                                  // cutaway opening faces this world angle (x=sin, z=cos)
  const plinthCut = new THREE.Group(); plinth.add(plinthCut);
  { const w = cutCyl(4.3, PH, CUTA, 1.5, concMat); w.receiveShadow = true; w.castShadow = true; plinthCut.add(w); const fl = new THREE.Mesh(new THREE.CircleGeometry(4.2, 28).rotateX(-Math.PI / 2), kit.mat(0x9a948a)); fl.position.y = 0.06; plinthCut.add(fl);
    const top = new THREE.Mesh(new THREE.RingGeometry(3.95, 4.3, 28, 1, -CUTA + Math.PI / 2 + 0.75, Math.PI * 2 - 1.5).rotateX(-Math.PI / 2), concMat); top.position.y = PH - 0.01; plinthCut.add(top); }
  // plinth windows (band)
  { const list = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; list.push({ p: [Math.sin(a) * 4.33, 1.6, Math.cos(a) * 4.33], s: [1.4, 0.9, 0.12], ry: a }); } instBoxes(plinthFull, darkMat, list, false); }
  // fixed mast (full + cutaway with spiral stairs)
  const mastFull = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, MASTH, 20).translate(0, MASTH / 2, 0), mastMat); mastFull.castShadow = true; helio.add(mastFull);
  const MASTCUT = 0.68;
  const mastCut = cutCyl(1.45, MASTH, MASTCUT, 1.9, mastMat, 20); mastCut.castShadow = true; helio.add(mastCut);
  const stairs = new THREE.Group(); helio.add(stairs);
  const STEPS = 64;
  const stepM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 0.42), kit.mat(0xe2c79c), STEPS); stepM.castShadow = true; stairs.add(stepM);
  { const d = new THREE.Object3D(); for (let i = 0; i < STEPS; i++) { const a = i * 0.42, y = 0.25 + i * (MASTH - 0.6) / STEPS; d.position.set(Math.sin(a) * 0.72, y, Math.cos(a) * 0.72); d.rotation.set(0, a + Math.PI / 2, 0); d.updateMatrix(); stepM.setMatrixAt(i, d.matrix); } }
  const stairPost = meshBox(stairs, new THREE.CylinderGeometry(0.12, 0.12, MASTH, 8).translate(0, MASTH / 2, 0), kit.mat(0x6b5a48), [0, 0, 0]);
  const mastCap = meshBox(helio, new THREE.CylinderGeometry(1.6, 1.6, 0.3, 20), kit.mat(0x6b5a48), [0, MASTH, 0]);
  // rotating part
  const rot = new THREE.Group(); helio.add(rot);
  // slewing ring + gear teeth (rotate with the house)
  const ringG = new THREE.Group(); rot.add(ringG);
  { const tor = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.32, 8, 40).rotateX(Math.PI / 2), steelMat); tor.position.y = PH + 0.22; tor.castShadow = true; ringG.add(tor);
    const list = []; for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; list.push({ p: [Math.sin(a) * 3.25, PH + 0.2, Math.cos(a) * 3.25], s: [0.2, 0.4, 0.5], ry: a }); } instBoxes(ringG, kit.mat(0xd8a23a, { metalness: 0.5 }), list); }
  // motor + pinion (fixed, inside the plinth near the cut)
  const motor = new THREE.Group(); helio.add(motor);
  const MA = CUTA + 0.0, MR = 2.75;
  motor.position.set(Math.sin(MA) * MR, 0, Math.cos(MA) * MR); motor.rotation.y = MA;
  meshBox(motor, new THREE.BoxGeometry(1.0, 0.9, 0.9), kit.mat(0x3c7bd0), [0, PH - 1.45, 0]);
  meshBox(motor, new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12).rotateZ(Math.PI / 2), kit.mat(0x2f62a8), [0, PH - 1.45, 0]);
  meshBox(motor, new THREE.BoxGeometry(1.3, 0.12, 1.2), steelMat, [0, PH - 1.95, 0]);
  meshBox(motor, new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), steelMat, [0, PH - 1.0, 0]);
  meshBox(motor, new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), steelMat, [0, PH - 1.95 - 0.7, 0]);
  const pinion = new THREE.Group(); pinion.position.set(0, PH + 0.2, 0.2); motor.add(pinion);
  meshBox(pinion, new THREE.CylinderGeometry(0.36, 0.36, 0.3, 12), kit.mat(0xd8a23a, { metalness: 0.4 }), [0, -0.15, 0]);
  { const list = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; list.push({ p: [Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], s: [0.14, 0.3, 0.14], ry: a }); } instBoxes(pinion, kit.mat(0xd8a23a, { metalness: 0.4 }), list); }
  const motorStand = meshBox(motor, new THREE.BoxGeometry(0.3, 1.3, 0.3), steelMat, [0, 0, 0]);

  // floors
  const floors = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); rot.add(g);
    const y0 = FY + k * FH, base = y0;
    const slab = meshBox(g, new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.3, 32), slabMat, [0, base, 0]);
    // glass half faces local +X (theta 0..PI -> x = sin >= 0)
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, FH - 0.3, 24, 1, true, 0, Math.PI).translate(0, base + 0.15 + (FH - 0.3) / 2, 0), glassMat); gl.castShadow = true; gl.receiveShadow = true; g.add(gl);
    const glIn = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.12, R - 0.12, FH - 0.3, 24, 1, true, 0, Math.PI).translate(0, base + 0.15 + (FH - 0.3) / 2, 0), kit.mat(0x46525c, { side: THREE.DoubleSide })); g.add(glIn);
    // insulated half: outer skin, inner face, thick top cap
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(R, R, FH - 0.3, 24, 1, true, Math.PI, Math.PI).translate(0, base + 0.15 + (FH - 0.3) / 2, 0), timberMat); tb.castShadow = true; tb.receiveShadow = true; g.add(tb);
    const tbIn = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.65, R - 0.65, FH - 0.3, 24, 1, true, Math.PI, Math.PI).translate(0, base + 0.15 + (FH - 0.3) / 2, 0), kit.mat(0xe8dcc6, { side: THREE.DoubleSide })); g.add(tbIn);
    const capI = new THREE.Mesh(new THREE.RingGeometry(R - 0.65, R - 0.03, 24, 1, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), insulMat); capI.position.y = base + FH - 0.15; g.add(capI);
    const capS = new THREE.Mesh(new THREE.RingGeometry(R - 0.05, R + 0.02, 24, 1, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), skinMat); capS.position.y = base + FH - 0.14; g.add(capS);
    const capG = new THREE.Mesh(new THREE.RingGeometry(R - 0.12, R + 0.01, 24, 1, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), kit.mat(0x7fd3ff, { emissive: 0x3aa0d8, emissiveIntensity: 0.4 })); capG.position.y = base + FH - 0.14; g.add(capG);
    // mullions on the glass half
    { const list = []; for (let j = 0; j <= 12; j++) { const a = j / 12 * Math.PI; list.push({ p: [Math.sin(a) * (R + 0.03), base + FH / 2, Math.cos(a) * (R + 0.03)], s: [0.12, FH - 0.3, 0.12], ry: a }); } instBoxes(g, darkMat, list, false); }
    // balcony on the glass side, solar-thermal tube railing
    const bal = new THREE.Mesh(new THREE.RingGeometry(R, R + 1.15, 24, 1, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), kit.mat(0xcfc6b2, { side: THREE.DoubleSide })); bal.position.y = base + 0.16; bal.receiveShadow = true; bal.castShadow = true; g.add(bal);
    for (const [yy, hh] of [[1.0, 0.1], [0.55, 0.06]]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.1, R + 1.1, hh, 24, 1, true, 0, Math.PI).translate(0, base + yy, 0), railMat); g.add(rail); }
    { const list = []; for (let j = 0; j <= 16; j++) { const a = j / 16 * Math.PI; list.push({ p: [Math.sin(a) * (R + 1.1), base + 0.55, Math.cos(a) * (R + 1.1)], s: [0.07, 0.95, 0.07] }); } instBoxes(g, railMat, list, false); }
    floors.push({ g, k });
  }
  // interior bits on the top floor (seen when the roof lifts)
  const furn = new THREE.Group(); rot.add(furn);
  { const y = FY + 2 * FH + 0.15; meshBox(furn, new THREE.BoxGeometry(2.2, 0.5, 1.6), kit.mat(0x9fb7c9), [2.6, y + 0.25, -1.3]); meshBox(furn, new THREE.BoxGeometry(1.4, 0.8, 1.4), kit.mat(0x8a6a4a), [2.7, y + 0.4, 1.6]); meshBox(furn, new THREE.BoxGeometry(0.9, 1.2, 2.2), kit.mat(0xc98a5a), [-3.2, y + 0.6, 0.5]); meshBox(furn, new THREE.CylinderGeometry(0.5, 0.5, 0.8, 10), kit.mat(0x6faa55), [1.0, y + 0.4, 3.4]); }
  // roof (lifts off for the twist)
  const roof = new THREE.Group(); roof.position.y = ROOFY; rot.add(roof);
  meshBox(roof, new THREE.CylinderGeometry(R + 0.7, R + 0.7, 0.35, 32), roofMat, [0, 0, 0]);
  meshBox(roof, new THREE.CylinderGeometry(R + 0.3, R + 0.5, 0.25, 32), kit.mat(0x8db06a), [0, 0.32, 0]);
  meshBox(roof, new THREE.CylinderGeometry(1.75, 1.75, 0.5, 20), kit.mat(0x6b5a48), [0, 0.3, 0]);
  // rooftop solar array: yaw + tilt on its own post above the mast
  const arrPost = meshBox(helio, new THREE.CylinderGeometry(0.28, 0.35, AY - MASTH, 10).translate(0, (AY - MASTH) / 2, 0), steelMat, [0, MASTH, 0]);
  const arrYaw = new THREE.Group(); arrYaw.position.y = AY; helio.add(arrYaw);
  const arrTilt = new THREE.Group(); arrYaw.add(arrTilt);
  const panel = meshBox(arrTilt, new THREE.BoxGeometry(7.5, 0.16, 7.2), cellMat, [0, 0, 0]);
  meshBox(arrTilt, new THREE.BoxGeometry(7.7, 0.2, 0.25), steelMat, [0, -0.15, 0]); meshBox(arrTilt, new THREE.BoxGeometry(0.25, 0.2, 7.4), steelMat, [0, -0.15, 0]);

  // ---------------- ordinary house (S3) ----------------
  const plainH = new THREE.Group(); scene.add(plainH);
  {
    const winTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#efe6d4'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a5a6a'; g.fillRect(34, 34, 60, 56); g.fillStyle = '#fff'; g.fillRect(62, 34, 4, 56); g.fillRect(34, 60, 60, 4); });
    winTex.repeat.set(3, 2);
    meshBox(plainH, new THREE.BoxGeometry(10, 6, 8), new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.9 }), [0, 3, 0]);
    const s = new THREE.Shape(); s.moveTo(-4.6, 0); s.lineTo(4.6, 0); s.lineTo(0, 3.6); s.closePath();
    const rf = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: false }).translate(0, 0, -5.5).rotateY(Math.PI / 2), kit.mat(0xa8513e)); rf.position.y = 6; rf.castShadow = true; plainH.add(rf);
    meshBox(plainH, new THREE.BoxGeometry(1.2, 2.2, 0.15), kit.mat(0x6a4a34), [1.5, 1.1, -4.05]);
    meshBox(plainH, new THREE.BoxGeometry(0.8, 2.2, 0.8), kit.mat(0xb35d3f), [3.5, 6.5, 1.5]);
  }
  const frostMat = new THREE.MeshBasicMaterial({ color: 0xbfe2ff, transparent: true, opacity: 0, depthWrite: false });
  const frostTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(8); for (let n = 0; n < 140; n++) { const x = r() * w, y = h - Math.pow(r(), 1.6) * h; g.strokeStyle = `rgba(255,255,255,${0.4 + r() * 0.5})`; g.lineWidth = 2; for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3, l = 6 + r() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } } });
  frostMat.map = frostTex;
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 6.2), frostMat); frost.position.set(0, 3.1, -4.08); frost.rotation.y = Math.PI; plainH.add(frost);
  const blueWash = new THREE.Mesh(new THREE.PlaneGeometry(10.1, 6.1), new THREE.MeshBasicMaterial({ color: 0x5a7fc0, transparent: true, opacity: 0, depthWrite: false })); blueWash.position.set(0, 3, -4.06); blueWash.rotation.y = Math.PI; plainH.add(blueWash);
  // the sad plant on the shady side
  const plant = new THREE.Group(); plant.position.set(-2.2, 0, -5.0); plainH.add(plant);
  meshBox(plant, new THREE.CylinderGeometry(0.45, 0.35, 0.7, 10), kit.mat(0xb8643c), [0, 0, 0]);
  const stem = new THREE.Group(); stem.position.y = 0.7; plant.add(stem);
  meshBox(stem, new THREE.CylinderGeometry(0.05, 0.06, 1.3, 6), kit.mat(0x4f8a3a), [0, 0, 0]);
  const flower = meshBox(stem, new THREE.SphereGeometry(0.32, 10, 8), kit.mat(0xf2c14e), [0, 1.4, 0]);
  for (const s of [1, -1]) { const lf = meshBox(stem, new THREE.BoxGeometry(0.6, 0.05, 0.25), kit.mat(0x5fa045), [0.3 * s, 0.6, 0]); lf.rotation.z = 0.4 * s; }

  // ---------------- naive glass cube (S4-S6) ----------------
  const cube = new THREE.Group(); scene.add(cube);
  const CW = 8, CH = 7;
  const paneMat = new THREE.MeshStandardMaterial({ color: 0xa9d4ee, roughness: 0.1, metalness: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const crackTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(13); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; for (let n = 0; n < 5; n++) { let x = 128 + (r() - 0.5) * 60, y = 128 + (r() - 0.5) * 60; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); } });
  const crackMat = new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const tiles = [];
  {
    const faces = [ // [centre, normal, u axis, v axis, w, h]
      [V3(0, CH / 2, CW / 2), V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0), CW, CH],
      [V3(0, CH / 2, -CW / 2), V3(0, 0, -1), V3(-1, 0, 0), V3(0, 1, 0), CW, CH],
      [V3(CW / 2, CH / 2, 0), V3(1, 0, 0), V3(0, 0, -1), V3(0, 1, 0), CW, CH],
      [V3(-CW / 2, CH / 2, 0), V3(-1, 0, 0), V3(0, 0, 1), V3(0, 1, 0), CW, CH],
      [V3(0, CH, 0), V3(0, 1, 0), V3(1, 0, 0), V3(0, 0, -1), CW, CW]];
    const r = rng(77);
    faces.forEach(([c, n, u, v, w, h], fi) => {
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const tw = w / 3, th = h / 3, p = c.clone().addScaledVector(u, (a - 1) * tw).addScaledVector(v, (b - 1) * th);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(tw - 0.12, th - 0.12), paneMat); m.lookAt(n); m.position.copy(p); m.castShadow = true;
        const q = m.quaternion.clone(); cube.add(m);
        const fr = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), crackMat); fr.position.copy(p).addScaledVector(n, 0.03); fr.quaternion.copy(q); cube.add(fr);
        tiles.push({ m, fr, p, q, n, vel: n.clone().multiplyScalar(5 + r() * 6).add(V3((r() - 0.5) * 4, 3 + r() * 5, (r() - 0.5) * 4)), spin: V3(r() * 8 - 4, r() * 8 - 4, r() * 8 - 4) });
      }
    });
    // frame edges
    const e = [], T = 0.18;
    for (const x of [-CW / 2, CW / 2]) for (const z of [-CW / 2, CW / 2]) e.push({ p: [x, CH / 2, z], s: [T, CH, T] });
    for (const y of [0.09, CH]) { for (const z of [-CW / 2, CW / 2]) e.push({ p: [0, y, z], s: [CW, T, T] }); for (const x of [-CW / 2, CW / 2]) e.push({ p: [x, y, 0], s: [T, T, CW] }); }
    cube.userData.frame = instBoxes(cube, darkMat, e);
  }
  // heat puffs + dust + shards share simple instanced spheres
  const PUFF = 70, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: 0xff6a3d, emissive: 0xff3a10, emissiveIntensity: 0.7, roughness: 0.6 }), PUFF); puffs.frustumCulled = false; scene.add(puffs);
  const DUST = 40, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0xd9cfb8), DUST); dust.frustumCulled = false; scene.add(dust);
  const SNOWN = 520, snow = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), SNOWN); snow.frustumCulled = false; scene.add(snow);
  const rP = rng(5), puffD = []; for (let i = 0; i < PUFF; i++) puffD.push({ f: i % 5, a: rP() - 0.5, b: rP() - 0.5, ph: rP(), sp: 0.55 + rP() * 0.4 });
  const rS = rng(9), snowD = []; for (let i = 0; i < SNOWN; i++) snowD.push({ x: (rS() - 0.5) * 70, z: (rS() - 0.5) * 70, y0: rS() * 26, v: 1.6 + rS() * 1.4, w: rS() * 6 });

  // ghost drum (S6)
  const ghost = new THREE.Group(); scene.add(ghost);
  { const gm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
    const gg = new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    ghost.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 3 * FH, 28, 1, true, Math.PI, Math.PI).translate(0, FY + 1.5 * FH, 0), gm));
    ghost.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 3 * FH, 28, 1, true, 0, Math.PI).translate(0, FY + 1.5 * FH, 0), gg));
    const eg = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(R, R, 3 * FH, 16, 3)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); eg.position.y = FY + 1.5 * FH; ghost.add(eg);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, MASTH, 10).translate(0, MASTH / 2, 0), gm); ghost.add(pole); }
  const ghostArrow = new THREE.Group(); scene.add(ghostArrow);
  { const am = new THREE.MeshBasicMaterial({ color: 0xffc94a }); const sh = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 0.8), am); sh.position.x = R + 3.2; ghostArrow.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.8, 3).rotateZ(-Math.PI / 2), am); hd.scale.z = 0.12; hd.rotation.x = Math.PI / 2; hd.position.x = R + 6.4; ghostArrow.add(hd); ghostArrow.position.y = 0.15; }

  // ---------------- buses (S1) ----------------
  const busG = new THREE.Group(); scene.add(busG);
  const busTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#e8b93a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d3a46'; for (let x = 14; x < w - 20; x += 26) g.fillRect(x, 10, 20, 24); g.fillStyle = '#c0392b'; g.fillRect(0, 44, w, 6); });
  const busMats = [new THREE.MeshStandardMaterial({ color: 0xd9dde0 }), new THREE.MeshStandardMaterial({ color: 0xd9dde0 }), new THREE.MeshStandardMaterial({ color: 0xe8b93a }), new THREE.MeshStandardMaterial({ color: 0x3a3f47 }), new THREE.MeshStandardMaterial({ map: busTex }), new THREE.MeshStandardMaterial({ map: busTex })];
  const BUSP = { x: -15.5, z: 3.5 };
  const buses = [];
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(12, 2.6, 2.55).translate(0, 0.2, 0), busMats); m.castShadow = m.receiveShadow = true; busG.add(m);
    for (const wx of [-3.8, 3.8]) for (const wz of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12).rotateX(Math.PI / 2), darkMat); w.position.set(wx, -1.0, wz); m.add(w); }
    const ws = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 2.3), kit.mat(0x2d3a46)); ws.position.set(6.01, 0.7, 0); m.add(ws);
    buses.push({ m, col: i % 2, row: Math.floor(i / 2) }); }

  // ---------------- bulbs (S10) ----------------
  const bulbs = [-1, 1].map(s => {
    const g = new THREE.Group(); scene.add(g);
    const glassB = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xffd36a, emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.92 })); glassB.position.y = 1.55; g.add(glassB);
    meshBox(g, new THREE.CylinderGeometry(0.32, 0.45, 0.5, 12), kit.mat(0xfff6d0), [0, 0.95, 0]);
    meshBox(g, new THREE.CylinderGeometry(0.3, 0.3, 0.55, 12), kit.mat(0xb8bcc2, { metalness: 0.6 }), [0, 0.45, 0]);
    meshBox(g, new THREE.CylinderGeometry(0.16, 0.2, 0.2, 10), darkMat, [0, 0.1, 0]);
    const fil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffb030 })); fil.position.y = 1.55; g.add(fil);
    return { g, glassB, s };
  });
  const BULB = s => { const a = CUTA + 0.62 * s, d = 2.7; return [Math.sin(a) * d, 0.06, Math.cos(a) * d]; };

  // ---------------- dial (S11) ----------------
  const dial = new THREE.Group(); scene.add(dial);
  { const rm = new THREE.Mesh(new THREE.RingGeometry(9.4, 10.2, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); rm.position.y = 0.06; dial.add(rm);
    const list = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, L = k % 6 ? 1.2 : 2.2; list.push({ p: [Math.sin(a) * (10.2 + L / 2), 0.07, Math.cos(a) * (10.2 + L / 2)], s: [0.22, 0.04, L], ry: a }); } instBoxes(dial, kit.mat(0xffffff), list, false); }
  const pointer = new THREE.Group(); scene.add(pointer);
  { const pm = new THREE.MeshBasicMaterial({ color: 0xffc94a }); const sh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.7), pm); sh.position.set(R + 2.7, 0.1, 0); pointer.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 3), pm); hd.rotation.set(0, 0, -Math.PI / 2); hd.scale.z = 0.1; hd.position.set(R + 5.5, 0.1, 0); pointer.add(hd); }
  const miniSun = new THREE.Group(); scene.add(miniSun);
  { miniSun.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd34a })));
    const list = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; list.push({ p: [Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0], s: [0.25, 0.7, 0.25], rz: a - Math.PI / 2 }); } const rays = instBoxes(miniSun, new THREE.MeshBasicMaterial({ color: 0xffb830 }), list, false); miniSun.userData.rays = rays; }

  // ---------------- garden party + DJ stack (S12-S13) ----------------
  const party = new THREE.Group(); scene.add(party);
  const dancers = [];
  { const r = rng(31), cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff9a5c, 0x3a3f47, 0xe86a9c];
    const spots = [[8.2, 3.9], [9.8, 5.4], [7.4, 6.4], [11.0, 3.6], [8.8, 7.8], [11.4, 6.8], [6.6, 8.6], [10.4, 9.2]];
    spots.forEach(([x, z], i) => { const p = kit.person(party, [x, 0, z]); p.children[0].material = kit.mat(cols[i]); const armL = meshBox(p, new THREE.BoxGeometry(0.12, 0.75, 0.12).translate(0, 0.35, 0), kit.mat(cols[i]), [0, 1.0, 0.27]); const armR = meshBox(p, new THREE.BoxGeometry(0.12, 0.75, 0.12).translate(0, 0.35, 0), kit.mat(cols[i]), [0, 1.0, -0.27]); dancers.push({ p, x, z, ph: r() * 6, armL, armR }); });
    // string lights on poles
    const poles = [[7, 2.5], [15, 4], [15, 12.5], [7, 15]];
    poles.forEach(([x, z]) => meshBox(party, new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6), kit.mat(0x5a4a3a), [x, 1.7, z]));
    const bulbM = new THREE.MeshBasicMaterial({ color: 0xffe08a }), list = [];
    for (let k = 0; k < 4; k++) { const [x0, z0] = poles[k], [x1, z1] = poles[(k + 1) % 4]; for (let j = 1; j < 9; j++) { const u = j / 9; list.push({ p: [lerp(x0, x1, u), 3.3 - Math.sin(u * Math.PI) * 0.6, lerp(z0, z1, u)], s: [0.16, 0.16, 0.16] }); } }
    instBoxes(party, bulbM, list, false, new THREE.SphereGeometry(0.5, 6, 4));
    meshBox(party, new THREE.BoxGeometry(2.4, 0.9, 1.0), kit.mat(0xf3eee2), [12.8, 0.45, 2.6]);
    meshBox(party, new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12), kit.mat(0xf28aa0), [12.6, 1.05, 2.6]);
  }
  const djG = new THREE.Group(); scene.add(djG); djG.position.set(STK.x, 0, STK.z);
  { const spk = kit.mat(0x2b2f36), cone = kit.mat(0x5a6069);
    for (const y of [0, 1.0]) { meshBox(djG, new THREE.BoxGeometry(1.25, 1.0, 1.1), spk, [0, y, 0]); const c = meshBox(djG, new THREE.CylinderGeometry(0.34, 0.34, 0.05, 14).rotateZ(Math.PI / 2), cone, [0.64, y + 0.5, 0]); }
    meshBox(djG, new THREE.BoxGeometry(0.8, 0.12, 1.4), kit.mat(0x9aa0a8), [-0.3, 1.5, 1.5]);
    meshBox(djG, new THREE.BoxGeometry(0.15, 1.5, 0.15), steelMat, [-0.3, 0, 1.5]); }
  const decks = [-1, 1].map(s => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), kit.mat(0x111111)); d.position.set(-0.3, 1.6, 1.5 + 0.36 * s); djG.add(d); const lb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.03), kit.mat(0xff6b3d)); lb.position.set(0.12, 0.02, 0); d.add(lb); return d; });
  // music notes (drawn, not glyphs)
  const noteTex = canvasTex(128, 128, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#2a2a2a'; g.lineWidth = 8; g.beginPath(); g.ellipse(42, 96, 22, 16, -0.4, 0, 7); g.fill(); g.stroke(); g.fillRect(58, 20, 10, 78); g.strokeRect(58, 20, 10, 78); g.beginPath(); g.moveTo(68, 20); g.quadraticCurveTo(100, 34, 96, 64); g.lineTo(88, 62); g.quadraticCurveTo(90, 42, 68, 36); g.fill(); g.stroke(); });
  const notes = []; { const r = rng(41); for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, transparent: true, depthWrite: false, color: [0xffd34a, 0x9fe0ff, 0xff9a5c][i % 3] })); s.scale.set(0.9, 0.9, 1); s.renderOrder = 5; scene.add(s); notes.push({ s, ph: r(), a: r() * 6, d: r() }); } }

  // ---------------- parking + energy bars (S17) ----------------
  const parkG = new THREE.Group(); scene.add(parkG);
  const PK = { x: 14.2, z: -13.5 };
  const outline = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.35, depthWrite: false })); outline.position.set(PK.x, 0.12, PK.z); parkG.add(outline);
  const outlineEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(10.8, 0.01, 5)), new THREE.LineBasicMaterial({ color: 0xffd34a })); outlineEdge.position.set(PK.x, 0.13, PK.z); parkG.add(outlineEdge);
  { const list = []; for (let k = 0; k <= 4; k++) list.push({ p: [PK.x - 5.4 + k * 2.7, 0.06, PK.z], s: [0.12, 0.02, 5] }); instBoxes(parkG, kit.mat(0xffffff), list, false); }
  const pCars = [0, 1, 2, 3].map(k => { const c = kit.car(parkG, [0, 0, 0], 0, Math.PI / 2); c.children.slice(0, 2).forEach(ch => { ch.material = kit.mat([0xe86a5c, 0x4f8fd6, 0x6cc3a0, 0xf2f2f2][k]); }); c.scale.setScalar(0.92); return c; });
  const barG = new THREE.Group(); scene.add(barG); barG.position.set(9.5, 0, -19.5);
  const barUse = meshBox(barG, new THREE.BoxGeometry(1.6, 1, 1.6).translate(0, 0.5, 0), kit.mat(0xff9a5c, { emissive: 0xff6a2a, emissiveIntensity: 0.3 }), [-1.4, 0, 0]);
  const barMake = []; for (let k = 0; k < 5; k++) barMake.push(meshBox(barG, new THREE.BoxGeometry(1.6, 1.85, 1.6).translate(0, 0.925, 0), kit.mat(0x7fe07a, { emissive: 0x3fb83a, emissiveIntensity: 0.35 }), [1.4, k * 2, 0]));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const phones = new THREE.Group(); head.add(phones);
  { const band = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 6, 20, Math.PI), kit.mat(0xff6b3d)); band.rotation.y = Math.PI / 2; band.position.set(0.12, 0.15, 0); phones.add(band);
    for (const s of [1, -1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 12), kit.mat(0x2b2f36)); cup.rotation.x = Math.PI / 2; cup.position.set(0.12, 0.15, 0.31 * s); phones.add(cup); } }

  // ---------------- word times ----------------
  const wn = {
    tonne: wAt(/^tonne/i, 0, 1.4), pole: wAt(/^pole/i, 0, T1(0) - 0.5),
    buses: wAt(/^bus/i, 1, T0(1) + 1.4), mast1: wAt(/^mast/i, 1, T1(1) - 0.5),
    trick: wAt(/^trick/i, 2, T0(2) + 1.2), winter2: wAt(/^winter/i, 2, T1(2) - 1.4), summer2: wAt(/^summer/i, 2, T1(2) - 0.6),
    still: wAt(/^still/i, 3, T0(3) + 2.4), shady: wAt(/^shad/i, 3, T1(3) - 0.6),
    glass4: wAt(/^glass/i, 4, T0(4) + 1.5),
    winter5: wAt(/^winter/i, 5, T0(5) + 0.9), bleeds: wAt(/^bleed/i, 5, T0(5) + 2.0), freezes: wAt(/^freez/i, 5, T1(5) - 0.6),
    follow6: wAt(/^follow/i, 6, T1(6) - 0.6),
    n14: wAt(/^(14|fourteen)/i, 7, T0(7) + 2.0), stairs: wAt(/^stair/i, 7, T1(7) - 0.5),
    floor8: wAt(/^floor/i, 8, T1(8) - 1.0),
    hundred9: wAt(/^hundred/i, 9, T0(9) + 1.0), ring9: wAt(/^ring/i, 9, T1(9) - 0.4),
    motor: wAt(/^motor/i, 10, T0(10) + 0.3), n120: wAt(/^(120|hundred)/i, 10, T0(10) + 1.3), bulbs: wAt(/^bulb/i, 10, T1(10) - 0.5),
    n15: wAt(/^(15|fifteen)/i, 11, T0(11) + 1.0), pacing: wAt(/^pac/i, 11, T1(11) - 0.8),
    turntable: wAt(/^turntable/i, 12, T0(12) + 1.4), headph: wAt(/^headphone/i, 12, T0(12) + 2.4), scratch: wAt(/^scratch/i, 12, T1(12) - 0.6),
    wont: wAt(/^won/i, 13, T0(13) + 1.0), slow: wAt(/^slow/i, 13, T1(13) - 1.0),
    glazed: wAt(/^glass/i, 14, T0(14) + 2.0), insul: wAt(/^insul/i, 14, T1(14) - 0.8),
    winter15: wAt(/^winter/i, 15, T0(15) + 0.2), warmth: wAt(/^warmth/i, 15, T0(15) + 2.0), summer15: wAt(/^summer/i, 15, T0(15) + 2.6),
    array: wAt(/^array/i, 16, T0(16) + 1.8), n54: wAt(/^(54|fifty)/i, 16, T0(16) + 2.4), tracks: wAt(/^track/i, 16, T1(16) - 1.0),
    parking: wAt(/^parking/i, 17, T0(17) + 0.8), five: wAt(/^(5|five)/i, 17, T0(17) + 2.6),
    n1994: wAt(/^called/i, 18, T0(18) + 1.6), plus: wAt(/^energy/i, 18, T1(18) - 1.0),
  };

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('100 TONNES', YEL), wn.tonne - 0.1, T0(1), 0, YA, 0.13);
  Hh(lbl('ON ONE POLE', WRM), wn.pole - 0.15, T0(1), 0, YB, 0.11);
  Hh(lbl('≈ 8 CITY BUSES', YEL), wn.buses - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('WINTER?', BLU), wn.winter2 - 0.1, T0(3), -0.3, YA, 0.11);
  Hh(lbl('SUMMER?', ORG), wn.summer2 - 0.1, T0(3), 0.3, YB, 0.11);
  Hh(lbl('HOUSES SIT STILL', WRM), wn.still - 0.1, T0(4), 0, YA, 0.1);
  Hh(lbl('ALWAYS SHADY', BLU), wn.shady - 0.1, T0(4), 0, YB, 0.11);
  Hh(lbl('GLASS EVERYWHERE?', WRM), wn.glass4 - 0.1, T0(5), 0, YA, 0.1);
  Hh(lbl('HEAT LEAK!', ORG), wn.bleeds - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('FREEZING', BLU), wn.freezes - 0.1, T0(6), 0, YB, 0.12);
  Hh(lbl('FOLLOW THE SUN', YEL), wn.follow6 - 0.25, T0(7), 0, YA, 0.11);
  Hh(lbl('14 M WOODEN MAST', YEL), wn.n14 - 0.1, T0(8), 0, YA, 0.1);
  Hh(lbl('SPIRAL STAIRS', WRM), wn.stairs - 0.15, T0(8), 0, YB, 0.11);
  Hh(lbl('FLOOR BY FLOOR', WRM), wn.floor8 - 0.1, T0(9), 0, YA, 0.11);
  Hh(lbl('100 TONNES', ORG), wn.hundred9 - 0.1, T0(10), 0, YA, 0.12);
  Hh(lbl('GIANT RING', YEL), wn.ring9 - 0.1, T0(10), 0, YB, 0.12);
  Hh(lbl('120 W MOTOR', YEL), wn.n120 - 0.1, T0(11), 0, YA, 0.12);
  Hh(lbl('= 2 OLD BULBS', WRM), wn.bulbs - 0.15, T0(11), 0, YB, 0.11);
  Hh(lbl('15° AN HOUR', YEL), wn.n15 - 0.1, T0(12), 0, YA, 0.12);
  Hh(lbl('SAME PACE AS THE SUN', WRM), wn.pacing - 0.15, T0(12), 0, YB, 0.09);
  Hh(kit.bubble(scene, 'Slow jam!', [0, 0, 0], 1), T1(13) - 1.15, T0(14), 0.02, 0.42, 0.15);
  Hh(lbl('TRIPLE GLAZED', BLU), wn.glazed - 0.15, T0(15), 0, YA, 0.11);
  Hh(lbl('THICK INSULATION', ORG), wn.insul - 0.15, T0(15), 0, YB, 0.1);
  Hh(lbl('WINTER: GLASS TO SUN', BLU), wn.winter15 - 0.05, wn.summer15 - 0.1, 0, YA, 0.09);
  Hh(lbl('SUMMER: TURN AWAY', ORG), wn.summer15 - 0.05, T0(16), 0, YB, 0.09);
  Hh(lbl('≈ 54 M² OF PANELS', YEL), wn.n54 - 0.1, T0(17), 0, YA, 0.1);
  Hh(lbl('TRACKS THE SUN', WRM), wn.tracks - 0.15, T0(17), 0, YB, 0.11);
  Hh(lbl('≈ 4 PARKING SPACES', YEL), wn.parking - 0.1, T0(18), 0, YA, 0.1);
  Hh(lbl('≈ 5× THE ENERGY IT USES', GRN), wn.five - 0.1, T0(18), 0, YB, 0.085);
  Hh(lbl('BUILT 1994', WRM), wn.n1994 - 0.1, T0(19), 0, YA, 0.11);
  Hh(lbl('ENERGY-PLUS HOUSE', GRN), wn.plus - 0.15, T0(19), 0, YB, 0.1);
  Hh(lbl('HELIOTROP'), T0(19) + 0.3, T0(20), 0, 1.25, 0.12);
  Hh(lbl('Freiburg, Germany', WRM), T0(19) + 0.8, T0(20), 0, 0.82, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(20) + 0.6, END + 1, 0.5, -0.44, 0.1);

  // S2 camera (shared with the coin so it can face the lens)
  const SUNA = Math.atan2(0.65, 0.76);   // world angle (x=sin,z=cos) of the default sun direction
  function s2Cam(u) { const k = ease.cruise(u), a = SUNA + lerp(-0.55, 0.55, k), r = lerp(13.5, 12.5, k); return { pos: [Math.sin(a) * r, lerp(7.0, 10.0, k), Math.cos(a) * r], look: [Math.sin(a) * 2, lerp(8.8, 10.2, k), Math.cos(a) * 2] }; }

  // ---------------- state functions ----------------
  // sun: horizontal angle psi (direction (cos psi, -sin psi)), elevation el
  const PSI0 = -0.86;
  const sunState = t => {
    if (t >= T0(SN.sun) && t < T0(SN.naive)) { const k = prog(t, T0(SN.sun) + 0.1, wn.shady - T0(SN.sun) - 0.1, ease.linear); return { psi: lerp(0.25, -3.35, k), el: 0.08 + 0.62 * Math.sin(clamp(k) * Math.PI) }; }
    if (t >= T0(SN.fix) && t < T0(SN.mast)) { const k = prog(t, T0(SN.fix) + 0.6, T1(SN.fix) - T0(SN.fix), ease.inOut); return { psi: lerp(-0.2, -2.2, k), el: 0.5 }; }
    if (t >= T0(SN.dial) && t < T0(SN.gag1)) { const k = prog(t, T0(SN.dial), T1(SN.dial) - T0(SN.dial) + 0.3, ease.linear); return { psi: lerp(0.3, -2.2, k), el: 0.8 }; }
    if (t >= T0(SN.season) && t < T0(SN.array)) { const s = prog(t, wn.summer15 - 0.1, 0.9); return { psi: lerp(-1.35, -1.75, s), el: lerp(0.26, 1.05, s) }; }
    return { psi: PSI0, el: 0.82 };
  };
  const sunVec = t => { const { psi, el } = sunState(t); return V3(Math.cos(psi) * Math.cos(el), Math.sin(el), -Math.sin(psi) * Math.cos(el)); };
  // house rotation (glass faces local +X -> world (cos th, -sin th))
  const theta = t => {
    if (t >= T0(SN.ring) && t < T0(SN.dial)) return PSI0 + 0.07 * t + 0.3 * (t - T0(SN.ring));
    if (t < T0(SN.dial)) return PSI0 - 2.9 * Math.exp(-1.25 * t) + 0.07 * t;
    if (t < T0(SN.gag1)) return sunState(t).psi;
    if (t < T0(SN.season)) return 0.07 * t - 4.5;
    if (t < T0(SN.array)) { const w = sunState(t).psi; const sum = prog(t, wn.summer15, 1.6); return lerp(lerp(w + 1.1, w, prog(t, T0(SN.season), 1.2)), w + Math.PI, sum); }
    return 0.07 * t - 2.0;
  };
  const season = t => { // 0 green, 1 snow
    if (t >= T0(SN.fail) && t < T0(SN.fix)) return prog(t, wn.winter5 - 0.3, 1.2);
    if (t >= T0(SN.fix) && t < T0(SN.fix) + 0.01) return 1;
    if (t >= T0(SN.season) && t < T0(SN.array)) return 1 - prog(t, wn.summer15 - 0.1, 0.8);
    return 0;
  };
  const snowing = t => (t >= wn.winter5 - 0.4 && t < T0(SN.fix)) || (t >= T0(SN.season) && t < wn.summer15 + 0.2);
  const helioOn = t => t < T0(SN.sun) || t >= T0(SN.mast);
  const shatterT = T0(SN.fix) + 0.12;
  const floorLand = k => T0(SN.floors) + 0.25 + k * 0.6;
  const roofLand = T0(SN.floors) + 0.25 + 3 * 0.6;
  const busLand = i => wn.buses - 0.55 + i * 0.14;
  const plinthK = t => t < T0(SN.mast) ? 1 : prog(t, T0(SN.mast) - 0.05, 0.35, ease.back);
  const mastK = t => t < T0(SN.mast) ? 1 : prog(t, T0(SN.mast) + 0.25, 1.6, ease.out);
  const cutaway = t => t >= T0(SN.ring) && t < T0(SN.dial);
  const roofLift = t => t >= T0(SN.twist) && t < T0(SN.season) ? prog(t, T0(SN.twist) + 0.1, 1.0, ease.inOut) : 0;
  const slowMo = t => prog(t, wn.slow - 0.4, 0.6);
  const golden = t => prog(t, T0(SN.finale) - 0.3, 1.4);

  const gusFinal = () => GUSF;
  const tmpC = new THREE.Color(), d0 = new THREE.Object3D();

  on(t => {
    setGolden(golden(t));
    scene.fog.near = 120; scene.fog.far = 520;
    // sun
    const sv = sunVec(t), tgt = t >= T0(SN.follow) ? V3(GUSF.x, 0, GUSF.z - 8) : V3(0, 4, 0);
    if (t < T0(SN.finale)) { sun.position.copy(tgt).addScaledVector(sv, 250); }
    else { const g = golden(t); const gs = V3(0.62, lerp(0.8, 0.28, g), 0.75).normalize(); sun.position.copy(tgt).addScaledVector(gs, 250); }
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48 }); sun.shadow.camera.updateProjectionMatrix();
    const svis = t >= T0(SN.finale) ? V3(0.62, lerp(0.8, 0.28, golden(t)), 0.75).normalize() : sv;
    sunDisc.position.copy(svis).multiplyScalar(420); sunDisc.material.color.set(t >= T0(SN.finale) ? 0xffc890 : 0xffffff);
    // season
    const sn = season(t);
    grassMat.color.copy(GRASS).lerp(SNOW, sn); crownMat.color.copy(LEAF).lerp(FROST, sn * 0.85);
    // snow
    const sOn = snowing(t);
    snow.visible = sOn;
    if (sOn) for (let i = 0; i < SNOWN; i++) { const o = snowD[i]; const y = 26 - ((o.y0 + t * o.v) % 26); d0.position.set(o.x + Math.sin(t * 0.8 + o.w) * 0.6, y, o.z); d0.rotation.set(t + o.w, t * 0.7, 0); d0.scale.setScalar(1); d0.updateMatrix(); snow.setMatrixAt(i, d0.matrix); }
    snow.instanceMatrix.needsUpdate = true;

    // ---- Heliotrop ----
    const hOn = helioOn(t); helio.visible = hOn;
    const th = theta(t); rot.rotation.y = th;
    const face = V3(Math.cos(th), 0, -Math.sin(th)), sh = V3(sv.x, 0, sv.z).normalize();
    const facing = Math.max(0, face.dot(sh));
    let glow = 0.02 + 0.35 * Math.pow(facing, 3) * (t < T0(SN.season) || t >= T0(SN.array) ? 1 : 0);
    if (t < T0(SN.buses)) { glow = 0.03 + 0.55 * Math.pow(facing, 3); glassMat.emissive.set(0xffb848); }
    if (t >= T0(SN.season) && t < T0(SN.array)) { const w = 1 - prog(t, wn.summer15, 0.8); glow = 0.05 + 0.6 * Math.pow(facing, 2) * w; glassMat.emissive.set(0xffa860); } else if (t >= T0(SN.buses)) glassMat.emissive.set(0xffe6a8);
    if (t >= T0(SN.twist) && t < T0(SN.season)) glow = 0.15 + 0.15 * Math.sin(t * 6);
    glassMat.emissiveIntensity = glow;
    // sunbeam in the hook
    beam.visible = false;
    if (beam.visible) { beam.position.set(0, FY + 1.5 * FH, 0).addScaledVector(sh, R + 0.5); beam.quaternion.setFromUnitVectors(V3(0, 1, 0), sv); beamMat.opacity = (t < T0(SN.buses) + 0.5 ? 0.16 * Math.pow(facing, 2) : 0.12) * (1 - clamp((t - T0(SN.buses)) / 0.5)); if (t >= T0(SN.season)) beamMat.opacity = 0.13; }
    // building sequence
    plinth.scale.set(1, Math.max(0.001, plinthK(t)), 1);
    const mk = mastK(t), mastBuild = t >= T0(SN.mast) && t < T0(SN.floors);
    mastFull.visible = !mastBuild; mastCut.visible = mastBuild; stairs.visible = mastBuild;
    mastCut.scale.y = Math.max(0.001, mk); stairs.scale.y = Math.max(0.001, mk);
    stepM.count = mastBuild ? Math.max(1, Math.floor(STEPS * prog(t, T0(SN.mast) + 0.4, 2.4, ease.linear))) : STEPS;
    plinthFull.visible = !cutaway(t); plinthCut.visible = cutaway(t); motor.visible = cutaway(t);
    floors.forEach(f => {
      const ft = floorLand(f.k), inB = t >= T0(SN.mast) && t < T0(SN.floors) + 4;
      if (t < T0(SN.floors) && t >= T0(SN.mast)) { f.g.visible = false; return; }
      f.g.visible = true;
      if (t >= T0(SN.floors) && t < ft + 1) { const k = prog(t, ft - 0.5, 0.5, ease.in); f.g.position.y = (1 - k) * 22 + (t > ft ? Math.sin((t - ft) * 18) * 0.25 * Math.exp(-(t - ft) * 6) : 0); f.g.visible = t >= ft - 0.5; } else f.g.position.y = 0;
    });
    const roofVis = !(t >= T0(SN.mast) && t < roofLand - 0.5);
    roof.visible = roofVis; furn.visible = t >= T0(SN.twist) && t < T0(SN.season);
    const ry = t >= T0(SN.floors) && t < roofLand + 1 ? (1 - prog(t, roofLand - 0.5, 0.5, ease.in)) * 22 : 0;
    const rl = roofLift(t);
    { const wa = 1.95 + Math.PI + 0.7, W = V3(Math.sin(wa) * 11 * rl, 0, Math.cos(wa) * 11 * rl).applyAxisAngle(V3(0, 1, 0), -th); roof.position.set(W.x, ROOFY + ry + 2.5 * rl, W.z); roof.rotation.set(0, 0, 0.35 * rl); }
    const arrOn = !(t >= T0(SN.mast) && t < roofLand - 0.3);
    arrYaw.visible = arrOn; arrPost.visible = arrOn; mastCap.visible = !mastBuild;
    arrYaw.position.y = AY + ry; arrYaw.scale.setScalar(Math.max(0.001, 1 - rl));
    { const { psi, el } = sunState(t); const tr = t >= T0(SN.array) && t < T0(SN.park) ? 1 : 0;
      arrYaw.rotation.y = psi - Math.PI / 2 + (tr ? 0.9 * Math.sin((t - T0(SN.array)) * 0.9) : 0.15 * Math.sin(t * 0.3));
      arrTilt.rotation.x = -(Math.PI / 2 - el) * 0.8 + (tr ? 0.35 * Math.sin((t - T0(SN.array)) * 1.3) : 0); }
    cellMat.emissiveIntensity = t >= T0(SN.array) && t < T0(SN.finale) ? 0.12 + 0.12 * Math.sin(t * 5) : 0;
    // pinion spins when the ring is shown
    pinion.rotation.y = -t * 2.6;

    // ---- tease coin ----
    coin.visible = t >= wn.trick - 0.2 && t < T0(SN.sun);
    if (coin.visible) { const k = prog(t, wn.trick - 0.2, 0.4, ease.back), am = SUNA + 0.05; const u2 = clamp((t - T0(SN.tease)) / (T0(SN.sun) - T0(SN.tease))); const cp = s2Cam(u2), P = V3(...cp.pos), L = V3(...cp.look); coin.position.copy(P).addScaledVector(L.clone().sub(P).normalize(), 6.0).add(V3(0, 1.9, 0)); coin.lookAt(P); coin.rotateY(t < wn.winter2 - 0.1 ? 0 : Math.PI * Math.floor((t - wn.winter2 + 0.1) / 0.5) + Math.PI * ease.inOut(((t - wn.winter2 + 0.1) / 0.5) % 1)); coin.scale.setScalar(Math.max(0.001, k)); }

    // ---- ordinary house ----
    const pOn = t >= T0(SN.sun) && t < T0(SN.naive); plainH.visible = pOn;
    if (pOn) { const sk = prog(t, wn.shady - 0.3, 0.9); blueWash.material.opacity = 0.35 * sk; frostMat.opacity = 0.9 * sk; stem.rotation.z = 1.25 * sk; flower.material = kit.mat(sk > 0.5 ? 0xb0a070 : 0xf2c14e); }

    // ---- glass cube ----
    const cOn = t >= T0(SN.naive) && t < T0(SN.fix) + 2.2; cube.visible = cOn;
    if (cOn) {
      const drop = prog(t, wn.glass4 - 0.65, 0.5, ease.in);
      const shiver = t >= wn.freezes - 0.2 && t < T0(SN.fix) ? 0.08 * Math.sin(t * 60) : 0;
      cube.position.set(shiver, (1 - drop) * 30, 0);
      const fz = t >= T0(SN.fail) ? prog(t, wn.bleeds, wn.freezes - wn.bleeds + 0.4) : 0;
      paneMat.color.setHex(0xa9d4ee).lerp(tmpC.setHex(0xf4fbff), fz * 0.8);
      crackMat.opacity = t >= T0(SN.fail) ? prog(t, wn.freezes - 0.1, 0.5) : 0;
      cube.userData.frame.visible = t < shatterT;
      tiles.forEach(o => {
        if (t < shatterT) { o.m.position.copy(o.p); o.m.quaternion.copy(o.q); o.fr.visible = true; o.m.visible = true; return; }
        const dt = t - shatterT; o.fr.visible = false;
        const p = o.p.clone().addScaledVector(o.vel, dt); p.y += -9 * dt * dt; o.m.position.copy(p);
        o.m.quaternion.copy(o.q); o.m.rotateX(o.spin.x * dt); o.m.rotateY(o.spin.y * dt);
        o.m.visible = p.y > -0.5 && dt < 2.0;
      });
    }
    // heat puffs
    const pfOn = t >= wn.bleeds - 0.3 && t < T0(SN.fix); puffs.visible = pfOn;
    if (pfOn) { const k = prog(t, wn.bleeds - 0.3, 0.5); puffD.forEach((o, i) => {
      const ph = (o.ph + t * o.sp) % 1, f = o.f; const n = [V3(0, 0, 1), V3(0, 0, -1), V3(1, 0, 0), V3(-1, 0, 0), V3(0, 1, 0)][f];
      const base = f === 4 ? V3(o.a * 7, CH, o.b * 7) : V3(0, CH / 2 + o.b * 5, 0).addScaledVector(n, CW / 2).add(f < 2 ? V3(o.a * 7, 0, 0) : V3(0, 0, o.a * 7));
      const p = base.addScaledVector(n, ph * 5).add(V3(0, ph * 3, 0)); d0.position.copy(p); d0.rotation.set(0, 0, 0); d0.scale.setScalar(Math.max(0.001, Math.sin(ph * Math.PI) * 1.1 * k)); d0.updateMatrix(); puffs.setMatrixAt(i, d0.matrix); }); puffs.instanceMatrix.needsUpdate = true; }
    // dust on landings
    const dLand = [wn.glass4 - 0.15, ...[0, 1, 2].map(floorLand)].find(x => t >= x && t < x + 1.0);
    dust.visible = dLand != null;
    if (dLand != null) { const k = (t - dLand) / 1.0, yb = dLand === wn.glass4 - 0.15 ? 0.3 : 0.5; for (let i = 0; i < DUST; i++) { const a = i / DUST * Math.PI * 2, r0 = dLand === wn.glass4 - 0.15 ? 5.5 : 5.2; d0.position.set(Math.sin(a) * (r0 + k * 4), yb + (dLand === wn.glass4 - 0.15 ? 0 : FY - 0.2 + floors.findIndex((f, j) => floorLand(j) === dLand) * FH) + k * 0.8, Math.cos(a) * (r0 + k * 4)); d0.scale.setScalar(Math.max(0.001, (1 - k) * (0.7 + (i % 3) * 0.2))); d0.updateMatrix(); dust.setMatrixAt(i, d0.matrix); } dust.instanceMatrix.needsUpdate = true; }

    // ghost drum + arrow
    const gOn = t >= shatterT + 0.25 && t < T0(SN.mast); ghost.visible = gOn; ghostArrow.visible = gOn;
    if (gOn) { const k = prog(t, shatterT + 0.25, 0.4, ease.back); ghost.scale.set(k, k, k); const ps = sunState(t).psi; ghost.rotation.y = ps; ghostArrow.rotation.y = ps; ghostArrow.scale.setScalar(Math.max(0.001, k)); }

    // buses
    busG.visible = t >= T0(SN.buses) && t < T0(SN.tease);
    if (busG.visible) buses.forEach((b, i) => { const k = prog(t, busLand(i) - 0.4, 0.4, ease.in); b.m.position.set(BUSP.x, 1.5 + b.row * 3.02 + (1 - k) * 18, BUSP.z + (b.col ? 1.4 : -1.4)); b.m.rotation.y = Math.PI / 2 * 0 + (b.col ? 0.03 : -0.02) * (b.row % 2 ? 1 : -1); b.m.visible = t >= busLand(i) - 0.4; });

    // bulbs
    bulbs.forEach((b, i) => { const on = t >= T0(SN.motor) && t < T0(SN.dial); b.g.visible = on; if (on) { const k = prog(t, wn.bulbs - 0.35 + i * 0.15, 0.4, ease.back); b.g.position.set(...BULB(b.s)); b.g.scale.setScalar(Math.max(0.001, 0.85 * k)); b.glassB.material.emissiveIntensity = k * (0.8 + 0.3 * Math.sin(t * 9 + i)); } });

    // dial
    const dOn = t >= T0(SN.dial) && t < T0(SN.gag1); dial.visible = dOn; pointer.visible = dOn; miniSun.visible = dOn;
    if (dOn) { const k = prog(t, T0(SN.dial), 0.4, ease.back); dial.scale.setScalar(Math.max(0.001, k)); pointer.rotation.y = th; const ps = sunState(t).psi; miniSun.position.set(Math.cos(ps) * 14, 9, -Math.sin(ps) * 14); miniSun.rotation.z = t * 1.5; miniSun.lookAt(camera.position); }

    // party + DJ
    const gagOn = t >= T0(SN.gag1) && t < T0(SN.twist);
    party.visible = gagOn; djG.visible = gagOn;
    if (gagOn) {
      const sm = slowMo(t), fq = lerp(7, 0.9, sm);
      dancers.forEach(o => { const ph = o.ph + (t < wn.slow - 0.4 ? t * 7 : (wn.slow - 0.4) * 7 + (t - wn.slow + 0.4) * fq); o.p.position.set(o.x, Math.abs(Math.sin(ph)) * 0.35, o.z); o.p.rotation.set(0.25 * Math.sin(ph * 0.5), ph * 0.25, 0.3 * Math.sin(ph)); o.armL.rotation.x = -2.4 + 0.6 * Math.sin(ph * 1.3); o.armR.rotation.x = 2.4 + 0.6 * Math.sin(ph * 1.1 + 1); });
      decks.forEach((d, i) => { d.rotation.y = t * (i ? 4 : -3) * (1 - 0.8 * sm); });
      notes.forEach((n, i) => { const sp = t < wn.slow - 0.4 ? 0.9 : 0.18; const ph = (n.ph + (t - T0(SN.gag1)) * sp) % 1; n.s.position.set(STK.x + 2 + Math.sin(n.a) * (1.5 + ph * 4), 2 + ph * 5, STK.z + 4 + Math.cos(n.a) * (1.5 + ph * 5)); const k = Math.sin(ph * Math.PI); n.s.scale.set(0.9 * k + 0.001, 0.9 * k + 0.001, 1); n.s.material.rotation = Math.sin(t * 3 + i) * 0.3; });
    } else notes.forEach(n => { n.s.visible = false; });
    if (gagOn) notes.forEach(n => { n.s.visible = true; });

    // parking + bars
    const pkOn = t >= T0(SN.park) && t < T0(SN.finale); parkG.visible = pkOn; barG.visible = pkOn; pad.visible = true;
    if (pkOn) {
      outline.material.opacity = 0.35 * prog(t, T0(SN.park), 0.4); outlineEdge.visible = t >= T0(SN.park) + 0.1;
      pCars.forEach((c, k) => { const a = prog(t, wn.parking - 0.3 + k * 0.17, 0.35, ease.back); c.position.set(PK.x - 4.05 + k * 2.7, (1 - Math.min(1, a)) * 3, PK.z); c.scale.setScalar(Math.max(0.001, 0.92 * a)); });
      const u = prog(t, wn.five - 0.6, 0.6, ease.back); barUse.scale.y = Math.max(0.001, u * 1.85); barUse.visible = u > 0.01;
      barMake.forEach((b, k) => { const kk = prog(t, wn.five - 0.3 + k * 0.16, 0.3, ease.back); b.scale.set(1, Math.max(0.001, kk), 1); b.visible = kk > 0.01; });
    }

    // ---- traffic ----
    traffic.forEach(o => { o.c.position.set(carX(o, t), 0, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; });

    // ---- Gus ----
    let gV = false;
    if (gagOn) {
      gV = true; phones.visible = true;
      const sm = slowMo(t);
      gus.scale.setScalar(1.0);
      const bob = t < wn.slow - 0.4 ? Math.abs(Math.sin(t * 7)) * 0.08 : Math.abs(Math.sin(t * 1.2)) * 0.1;
      gus.position.set(STK.x, 2.0 + bob, STK.z - 0.05);
      gus.rotation.set(0, Math.PI * 0.62, 0);   // faces roughly -z, rim overhead
      const scr = t >= wn.headph - 0.2 && t < T0(SN.gag2) + 1.0;
      wings.forEach(c => { c.scale.set(1, 1, 1); });
            const ws = wings.find(c => c.userData.side === 1), wo = wings.find(c => c.userData.side === -1);
      if (scr) { const sp = t < T0(SN.gag2) ? 15 : 15 * (1 - prog(t, T0(SN.gag2), 1)); wo.rotation.set(1.3, 0.55 * Math.sin(t * sp), 0); wo.scale.set(1, 1, 1.6); }
      else { wo.rotation.set(-0.75, 0, 0); wo.scale.set(1, 1, 0.5); }
      ws.rotation.set(0.75, 0, 0); ws.scale.set(1, 1, 0.5);
      head.rotation.set(0, t >= wn.slow ? -0.9 * prog(t, wn.slow, 0.5) : 0.15 * Math.sin(t * 3), t < wn.slow - 0.4 ? 0.45 + 0.15 * Math.sin(t * 14) : 0.3 + 0.15 * Math.sin(t * 1.4));
    } else if (t >= T0(SN.follow) - 0.01) {
      gV = true; phones.visible = false; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.6, ease.out);
      gus.position.set(GUSF.x - 2.0 * (1 - landK), GUSF.y + 0.9 * Math.sin(landK * Math.PI) , GUSF.z - 1.5 * (1 - landK));
      gus.rotation.set(0, finalFace(t), 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, 0.35 + 0.12 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gV;
  });

  // ---------------- camera ----------------
  // final shot: camera direction from Gus (horizontal), slowly swinging alongside him
  const fA = t => lerp(0.62, 0.42, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.sin(a), Math.cos(a)]; };     // (dx, dz)
  function finalFace(t) { const [dx, dz] = camDirF(t); const a = Math.atan2(-dz, dx); return a - 1.13; }   // turned ~65 deg away from the lens
  const ang = a => [Math.sin(a), Math.cos(a)];

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.6 : 1, hk = t < T0(1) ? 2.6 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.14 * Math.sin(t * 3.6)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const orbit = (a, r, y, lookY = 6) => { const [s, c] = ang(a); return { pos: [s * r, y, c * r], look: [0, lookY, 0] }; };
  dir
    // S0 hook: fast low orbit against the spin, glass swings into the sunbeam
    .follow(T0(0), (t, u) => { const a = SUNA + lerp(1.25, -1.35, ease.cruise(u)), r = lerp(12.5, 13.5, u); return orbit(a, r, lerp(4.5, 8.5, u), lerp(7.5, 9.5, u)); }, { fov: 66 })
    // S1 buses stack up beside the house
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4, -1, k), lerp(4, 9, k), lerp(19, 15.5, k)], look: [lerp(-12, -9, k), lerp(5, 7, k), 0] }; }, { fov: 64 })
    // S2 close skim along the glass, balconies sliding past
    .follow(T0(2), (t, u) => s2Cam(u), { fov: 66 })
    // S3 north side looking south: the sun races over, the near wall stays shady
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(7.5, 2.5, k), lerp(2.2, 1.8, k), lerp(-14.5, -9.2, k)], look: [lerp(1, -1.5, k), lerp(8.5, 2.6, k), lerp(4, -4, k)] }; }, { fov: 72 })
    // S4-S5 glass cube slams down, then freezes and leaks heat
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return orbit(lerp(1.0, 0.15, k), lerp(20, 12, k), lerp(5.5, 4.0, k), lerp(3.2, 3.8, k)); }, { fov: 64 })
    // S6 the cube shatters; a ghost drum turns to follow the sun
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return orbit(SUNA + lerp(0.9, 2.2, k), lerp(17, 21, k), lerp(5, 11, k), 6); }, { fov: 66 })
    // S7 rise up the mast, stairs spiralling up inside the cut
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), a = MASTCUT + lerp(-0.35, 0.35, k), r = lerp(6.5, 5.6, k); const [s, c] = ang(a); const y = lerp(3.8, 15.5, ease.inOut(u)); return { pos: [s * r, y, c * r], look: [0, lerp(2.4, 12.8, ease.inOut(u)), 0] }; }, { fov: 62, push: 0, drift: 0 })
    // S8 floors drop on, camera circling
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return orbit(SUNA - 0.6 + lerp(0, 0.9, k), lerp(19, 16, k), lerp(9, 7.5, k), 7.5); }, { fov: 66 })
    // S9-S10 cutaway of the base: ring, gear teeth, motor, then the bulbs
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), a = CUTA + lerp(-0.62, 0.62, k), r = lerp(8.6, 6.6, k); const [s, c] = ang(a); return { pos: [s * r, lerp(2.4, 1.3, k), c * r], look: [s * 1.2, lerp(2.6, 2.2, k), c * 1.2] }; }, { fov: 66, push: 0, drift: 0 })
    // S11 the dial: pointer and sun sweep together
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return orbit(SUNA + 2.6 + lerp(0, 0.7, k), lerp(17, 14.5, k), lerp(25, 20, k), 0); }, { fov: 70 })
    // S12 Gus at the speaker stack scratching the rim
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [STK.x + lerp(3.9, 3.0, k), lerp(3.1, 3.3, k), STK.z + lerp(-2.9, -2.1, k)], look: [STK.x, lerp(2.9, 3.2, k), STK.z] }; }, { fov: 58, push: 0, drift: 0 })
    // S13 wide: the party in slow motion, Gus bobbing on his stack
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(14.2, 12.8, k), lerp(3.6, 3.2, k), lerp(-4.2, -2.6, k)], look: [lerp(7.2, 6.6, k), 1.5, lerp(3.6, 2.8, k)] }; }, { fov: 62, push: 0, drift: 0 })
    // S14 above the top floor: roof lifts, thin glass vs thick insulation
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); const a = th0 => th0; return orbit(lerp(1.6, 2.3, k), lerp(12.5, 10.5, k), lerp(21, 19.5, k), 9.4); }, { fov: 62 })
    // S15 winter -> summer, wide orbit
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return orbit(SUNA + 1.9 + lerp(-0.3, 0.45, k), lerp(17.5, 15, k), lerp(4.5, 7.5, k), 8); }, { fov: 66 })
    // S16 up to the roof: the tracking array
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return orbit(SUNA + 0.6 + lerp(-0.5, 0.5, k), lerp(14, 12.5, k), lerp(12.5, 19, k), lerp(14, 15.5, k)); }, { fov: 64 })
    // S17 down to the parking pad and the energy bars
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(25, 22, k), lerp(9, 6.5, k), lerp(-27, -25, k)], look: [lerp(14, 12, k), lerp(1.5, 3.5, k), lerp(-13.5, -16, k)] }; }, { fov: 64 })
    // S18-S19 golden finale: orbit and glide, title
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); const a = SUNA + lerp(-1.2, 0.35, k); return orbit(a, lerp(30, 21, k), lerp(14, 6.5, k), lerp(9, 8.5, k)); }, { fov: 62 })
    // S20 Gus on the garden fence, camera gliding toward / alongside him, the house turning behind
    .follow(T0(20), (t, u) => {
      const d = lerp(8.7, 8.3, clamp((t - T0(20)) / (END - T0(20)))), cy = 3.55;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy, GUSF.z + dz * d], look: [GUSF.x, cy - 0.15, GUSF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.tonne, wn.buses, wn.shady, wn.freezes, wn.follow6, wn.n14, wn.hundred9, wn.n120, wn.n15, wn.scratch, wn.glazed, wn.n54, wn.five, wn.n1994, T0(19) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  for (let i = 0; i < 8; i++) sfx.push({ t: busLand(i), type: 'thud' });
  sfx.push({ t: wn.glass4 - 0.15, type: 'thud' }, { t: shatterT, type: 'thud' });
  [0, 1, 2].forEach(k => sfx.push({ t: floorLand(k), type: 'thud' })); sfx.push({ t: roofLand, type: 'thud' });
  sfx.push({ t: wn.n14, type: 'ding' }, { t: wn.bulbs, type: 'ding' }, { t: T1(13) - 1.15, type: 'ding' }, { t: wn.five, type: 'ding' }, { t: T0(19) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const treeHit = p => trees.find(o => Math.hypot(p.x - o.x, p.z - o.z) < 1.8 * o.s && p.y < 4.2 * o.s);
  const blocked = (p, t) => {
    if (p.y < 0.4) return 'ground';
    const rr = Math.hypot(p.x, p.z);
    if (helio.visible) {
      if (rr < 4.6 && p.y < PH + 0.4) return 'plinth';
      if (rr < 1.9 && p.y < AY + 0.5) return 'mast';
      if (rr < R + 1.5 && p.y > FY - 0.4 && p.y < ROOFY + 1.0 && floors.some(f => f.g.visible && Math.abs(p.y - (FY + f.k * FH + f.g.position.y + FH / 2)) < FH / 2 + 0.6)) return 'house';
      if (roof.visible && rr < R + 1.2 && Math.abs(p.y - roof.position.y) < 1.0 && roofLift(t) < 0.01) return 'roof';
      if (arrYaw.visible && rr < 5.6 && Math.abs(p.y - arrYaw.position.y) < 3.2) return 'array';
    }
    if (plainH.visible && Math.abs(p.x) < 5.8 && Math.abs(p.z) < 4.8 && p.y < 10) return 'plainhouse';
    if (cube.visible && t < shatterT && Math.abs(p.x) < 4.6 && Math.abs(p.z) < 4.6 && p.y < cube.position.y + CH + 0.6) return 'cube';
    if (busG.visible && Math.abs(p.x - BUSP.x) < 6.6 && Math.abs(p.z - BUSP.z) < 3.2 && p.y < 13) return 'buses';
    if (treeHit(p)) return 'tree';
    for (const n of neigh) if (Math.abs(p.x - n.x) < n.w / 2 + 1 && Math.abs(p.z - n.z) < n.d / 2 + 1.5 && p.y < n.h + 1) return 'neighbour';
    if (p.y < 1.6 && (Math.abs(Math.abs(p.z) - PLOT) < 0.4 && Math.abs(p.x) <= PLOT || Math.abs(Math.abs(p.x) - PLOT) < 0.4 && Math.abs(p.z) <= PLOT)) return 'fence';
    if (djG.visible && Math.hypot(p.x - STK.x, p.z - STK.z) < 1.6 && p.y < 3.2) return 'dj';
    if (party.visible && p.y < 3.6 && dancers.some(o => Math.hypot(p.x - o.x, p.z - o.z) < 0.8)) return 'people';
    if (gus.visible && p.distanceTo(gus.position) < 1.4) return 'gus';
    if (bulbs[0].g.visible && bulbs.some(b => Math.hypot(p.x - b.g.position.x, p.z - b.g.position.z) < 1.2 && p.y < 2.6)) return 'bulb';
    if (barG.visible && Math.abs(p.x - 9.5) < 3 && Math.abs(p.z + 19.5) < 1.5 && p.y < 10.5) return 'bars';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`freiburg-heliotrop: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`freiburg-heliotrop: camera check done, ${nBlk} blocked samples`);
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
      console.error(`freiburg-heliotrop: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

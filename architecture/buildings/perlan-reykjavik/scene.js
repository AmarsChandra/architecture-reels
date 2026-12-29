// Perlan (Reykjavik) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (1 unit = 1 m): Oskjuhlid hill centred on (0, 0) with a flat top at y = 61 (radius 36), sloping to the
// city plain (y = 2) at r ~ 250. Sea to the north (z < ~ -560), mountains across the bay. Six hot water tanks
// (r 8, 12 m tall) stand in a ring of radius 17 on the hilltop; deck level y = 73; glass dome (radius 20,
// 12 m high) sits on top; a ring viewing deck (r 19.5 - 27) wraps the tank tops.
import { withFollow, placeHud, headPivot, terrain, inst, setInst } from './lib.js';
const CAMCHECK = false, GUSCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pol = (r, a, y = 0) => V3(Math.sin(a) * r, y, Math.cos(a) * r);

  scene.fog.near = 380; scene.fog.far = 1750;

  // ---------------- dimensions ----------------
  const HT = 61, TR = 8, TH = 12, RING = 17, DY = HT + TH, DR = 20, DH = 12, DECK = DY + 0.5;
  const RAIL_R = 26.85, RAIL_TOP = DECK + 1.1;
  const tankAng = i => Math.PI / 6 + i * Math.PI / 3;
  const tankPos = i => pol(RING, tankAng(i), HT);

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.031 + z * 0.017) * 0.6 + Math.sin(x * 0.013 - z * 0.029) * 0.9 + Math.sin(x * 0.071 + z * 0.053) * 0.35;
  const coast = x => -560 + 30 * Math.sin(x / 120) + 18 * Math.sin(x / 47);
  function ground(x, z) {
    const r = Math.hypot(x, z);
    let y = 2 + (HT - 2) * (1 - sm(36, 250, r)) + nz(x, z) * sm(42, 130, r) * 1.3 * (1 - sm(200, 260, r));
    const c = coast(x);
    if (z < c) y = lerp(y, -5, sm(0, 25, c - z));
    const m = sm(-1050, -1450, z);
    if (m > 0) y += m * (300 + 70 * Math.sin(x / 170) + 40 * Math.sin(x / 61) + nz(x * 0.4, z * 0.4) * 25);
    return y;
  }
  const cols = { grass: new THREE.Color(0x9cc77a), grass2: new THREE.Color(0x8fbd6d), pave: new THREE.Color(0xd9d4cb), sand: new THREE.Color(0xcfc3a5), rock: new THREE.Color(0x7d7f80), snow: new THREE.Color(0xf4f6f8), plain: new THREE.Color(0xb7c39a), dark: new THREE.Color(0x6f8a5a) };
  const colorFn = (c, y, sl, x, z) => {
    const r = Math.hypot(x, z);
    if (r < 37) c.copy(cols.pave);
    else if (z < coast(x) + 6 && y < 3) c.copy(cols.sand);
    else if (y > 230) c.copy(cols.snow);
    else if (y > 40 && z < -900) c.copy(cols.rock);
    else if (z < -900) c.copy(cols.dark);
    else if (r < 250) c.copy((Math.floor(x / 9) + Math.floor(z / 11)) % 2 ? cols.grass : cols.grass2);
    else c.copy(cols.plain);
  };
  terrain(scene, [-2400, -2000, 2400, 1500], 28, (x, z) => (Math.abs(x) < 296 && Math.abs(z) < 296 ? ground(x, z) - 3 : ground(x, z)), colorFn);
  terrain(scene, [-300, -300, 300, 300], 4, ground, colorFn);
  // sea
  const sea = kit.water(scene, [6000, 2200], [0, -0.3, -1650]);

  // ---------------- roads + city ----------------
  const roadM = kit.mat(0x6b6e73), lineM = kit.mat(0xf2efe6);
  const RR = 262;                                                     // ring road round the hill foot
  { const list = []; for (let k = 0; k < 160; k++) { const a = k / 160 * Math.PI * 2, p = pol(RR, a); list.push({ p: [p.x, 2.05, p.z], s: [10.6, 0.1, 8], r: a + Math.PI / 2 }); } inst(scene, roadM, list, null, false); }
  const AV = [-2.36, -0.6, 0.9, 2.5];                                 // radial avenues out of the ring road
  { const list = []; for (const a of AV) for (let s = RR; s < 1000; s += 10) { const p = pol(s, a); if (p.z < coast(p.x) + 10) break; list.push({ p: [p.x, 2.06, p.z], s: [8, 0.1, 10.4], r: a }); } inst(scene, roadM, list, null, false); }
  const nearAvenue = (x, z, pad) => AV.some(a => { const d = Math.abs(x * Math.cos(a) - z * Math.sin(a)), s = x * Math.sin(a) + z * Math.cos(a); return s > RR - 10 && d < pad; });
  const HOOKA = -2.25;                                                // hook flight direction (towards the city centre)
  const nearHook = (x, z, pad) => { const s = x * Math.sin(HOOKA) + z * Math.cos(HOOKA), d = Math.abs(x * Math.cos(HOOKA) - z * Math.sin(HOOKA)); return s > 0 && d < pad; };
  const PIPES = [-2.75, -2.45, -1.95];
  const pipeEnd = 345;
  const hw = [], hr = [], winList = [[], [], []], hR = rng(5);
  const wallCols = [0xf4f1ea, 0xeee5cf, 0xe9eef2, 0xf3e9d2, 0xdfe6e8, 0xf7f3ec];
  const roofCols = [0xc8423a, 0x3f6fa6, 0x4f8a5b, 0x3b4148, 0xd4a03b, 0x8a3b52, 0x6d7780];
  for (let gx = -1000; gx < 1000; gx += 21) for (let gz = coast(gx) + 18; gz < 900; gz += 21) {
    const x = gx + (hR() - 0.5) * 6, z = gz + (hR() - 0.5) * 6, r = Math.hypot(x, z);
    if (r < 238 || Math.abs(r - RR) < 12 || nearAvenue(x, z, 12)) { hR(); hR(); hR(); continue; }
    if (z < coast(x) + 14) continue;
    const tall = hR() < 0.09 && !nearHook(x, z, 60) && r > 330;
    const w = 8 + hR() * 5, d = 7 + hR() * 4, h = tall ? 12 + hR() * 8 : 4 + hR() * 3.5, ry = (hR() - 0.5) * 0.25 + (Math.round(Math.atan2(x, z) / (Math.PI / 2)) * Math.PI / 2) * 0;
    const y = ground(x, z) - 0.4;
    hw.push({ p: [x, y + (h + 0.4) / 2, z], s: [w, h + 0.4, d], r: ry, c: wallCols[(hw.length * 7) % wallCols.length] });
    if (!tall) hr.push({ p: [x, y + h + 0.4 + h * 0.27, z], s: [w * 1.12, h * 0.55, d * 1.12], r: ry + Math.PI / 4 * 0, c: roofCols[(hr.length * 5 + (hR() * 3 | 0)) % roofCols.length] });
    else hr.push({ p: [x, y + h + 0.6, z], s: [w * 0.9, 0.6, d * 0.9], r: ry, c: 0x8b9096 });
    // window rows (lit by the hot water in S3) on houses near the pipe ends
    PIPES.forEach((a, k) => { const e = pol(pipeEnd, a); if (Math.hypot(x - e.x, z - e.z) < 70) { for (let f = 0; f < (tall ? 4 : 2); f++) winList[k].push({ p: [x, y + 1.6 + f * 2.6, z], s: [w + 0.1, 1.0, d * 0.55], r: ry }); } });
  }
  inst(scene, kit.mat(0xffffff), hw);
  const roofGeo = new THREE.ConeGeometry(0.72, 1, 4); roofGeo.rotateY(Math.PI / 4);
  inst(scene, kit.mat(0xffffff), hr.filter(o => o.s[1] > 0.7), roofGeo);
  inst(scene, kit.mat(0xffffff), hr.filter(o => o.s[1] <= 0.7));
  const winM = PIPES.map(() => kit.mat(0x3b4652, { unique: true, roughness: 0.3, emissive: 0xffb050, emissiveIntensity: 0 }));
  winList.forEach((l, k) => l.length && inst(scene, winM[k], l, null, false));

  // landmarks across town, only as small far silhouettes
  { const g = new THREE.Group(); g.position.set(-620, ground(-620, -380), -380); scene.add(g); const c = 0xd9d6cf;
    kit.box(g, [10, 70, 10], c, [0, 0, 0]); for (let k = 1; k <= 4; k++) for (const s of [-1, 1]) kit.box(g, [8, 70 - k * 13, 10], c, [s * (5 + k * 7), 0, 0]);
    kit.box(g, [14, 18, 40], c, [0, 0, 22]); const sp = new THREE.Mesh(new THREE.ConeGeometry(4, 10, 4), kit.mat(c)); sp.position.y = 75; g.add(sp); }
  { const g = new THREE.Group(); const x = -330, z = coast(-330) + 24; g.position.set(x, 1.5, z); g.rotation.y = 0.3; scene.add(g);
    kit.box(g, [70, 26, 46], 0x5c7d93, [0, 0, 0], { roughness: 0.25, metalness: 0.3 }); kit.box(g, [50, 10, 40], 0x6a8ba0, [6, 26, 0], { roughness: 0.25, metalness: 0.3 }); }
  // harbour boats
  const boats = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [14, 3, 4.5], [0xf2efe6, 0x2f5f8a, 0xc8423a][i % 3], [0, -0.5, 0]); kit.box(g, [5, 3, 3.5], 0xf2efe6, [-2, 2.5, 0]); boats.push({ g, x0: -700 + i * 230, z: coast(-700 + i * 230) - 60 - (i % 2) * 70, v: i % 2 ? 4 : -3 }); }
  on(t => boats.forEach(b => { b.g.position.set(b.x0 + b.v * t, Math.sin(t * 1.3 + b.x0) * 0.3, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // borehole huts with steam (the hook)
  const steamM = []; const puffs = [];
  const vents = [];
  for (let k = 0; k < 7; k++) { const s = 640 - k * 55, side = k % 2 ? 1 : -1; const p = pol(s, HOOKA).add(pol(22 * side, HOOKA + Math.PI / 2)); if (p.z < coast(p.x) + 20) continue; vents.push(V3(p.x, ground(p.x, p.z), p.z)); }
  vents.forEach(v => { kit.box(scene, [5, 3.4, 5], 0xe9e4da, [v.x, v.y, v.z]); kit.box(scene, [1.2, 5, 1.2], 0x8e959c, [v.x + 1.5, v.y, v.z + 1.2]); });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(puffGeo, kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.7, roughness: 1 })); m.castShadow = false; scene.add(m); puffs.push({ m, v: vents[i % vents.length], ph: (i * 0.173) % 1, dx: ((i * 37) % 7) - 3, dz: ((i * 53) % 7) - 3 }); }

  // trees on the hill (Oskjuhlid is wooded)
  const trees = [];
  const s1Path = []; { const c = pol(RING, Math.PI / 6); for (let k = 0; k <= 1.001; k += 0.05) s1Path.push(pol(lerp(44, 31, k), Math.PI / 6 + lerp(-1.05, 0.1, k)).add(c)); }
  { const tr = rng(33), crowns = [], trunks = [];
    for (let n = 0; n < 30000 && crowns.length < 4200; n++) {
      const a = tr() * Math.PI * 2, r = 41 + Math.pow(tr(), 0.75) * 195, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (PIPES.some(pa => Math.abs(Math.sin(a - pa)) * r < 6 && Math.cos(a - pa) > 0)) continue;
      if (Math.abs(Math.sin(a - HOOKA)) * r < 9 && Math.cos(a - HOOKA) > 0) continue;
      if (s1Path.some(q => Math.hypot(q.x - x, q.z - z) < 10)) continue;
      if (Math.abs(Math.sin(a - (-1.7))) * r < 26 && Math.cos(a + 1.7) > 0 && r < 160) continue;     // S2 crane-up corridor
      if (Math.abs(Math.sin(a + 1.25)) * r < 22 && Math.cos(a + 1.25) > 0 && r < 90) continue;       // S5 plaza view
      const y = ground(x, z), s = 0.8 + tr() * 0.7, birch = tr() < 0.35;
      trees.push([x, z, y + 7 * s]);
      if (birch) crowns.push({ p: [x, y + 3.2 * s, z], s: [1.5 * s, 1.9 * s, 1.5 * s], r: tr() * 3, c: 0x7fae5a });
      else crowns.push({ p: [x, y + 3.6 * s, z], s: [s, s * (1 + tr() * 0.4), s], r: tr() * 3, c: 0x3f7046, cone: true });
      trunks.push({ p: [x, y + 0.6 * s, z], s: [s, s, s] });
    }
    inst(scene, kit.mat(0xffffff), crowns.filter(c => c.cone), new THREE.ConeGeometry(1.8, 6.4, 6));
    inst(scene, kit.mat(0xffffff), crowns.filter(c => !c.cone), new THREE.IcosahedronGeometry(1, 0));
    inst(scene, kit.mat(0x8a6a4a), trunks, new THREE.CylinderGeometry(0.25, 0.3, 1.2, 5)); }

  // ---------------- hot water pipes down the hill + pulses ----------------
  const pipeM = kit.mat(0xb8bec4, { metalness: 0.3, roughness: 0.5 });
  const pipePt = (a, s) => { const p = pol(s, a); return V3(p.x, (s < 26 ? HT : ground(p.x, p.z)) + 0.9, p.z); };
  PIPES.forEach(a => { for (let s = 24; s < pipeEnd; s += 6) { const A = pipePt(a, s), B = pipePt(a, s + 6); kit.rod(scene, [A.x, A.y, A.z], [B.x, B.y, B.z], 0.45, 0, { material: pipeM }); }
    for (let s = 30; s < 240; s += 12) { const A = pipePt(a, s); kit.box(scene, [0.4, A.y - ground(A.x, A.z), 0.4], 0x777c82, [A.x, ground(A.x, A.z), A.z]); } });
  const pulseM = kit.mat(0xff9a3c, { emissive: 0xff7a1a, emissiveIntensity: 1.2 });
  const pulses = []; PIPES.forEach((a, k) => { for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), pulseM); m.visible = false; scene.add(m); pulses.push({ m, a, k, ph: i / 9 }); } });

  // ---------------- the tanks ----------------
  const tankM = kit.mat(0xc9ced3, { metalness: 0.35, roughness: 0.45 }), ribTM = kit.mat(0xa9b0b7, { metalness: 0.35, roughness: 0.5 }), lidM = kit.mat(0x9aa1a8, { roughness: 0.6 });
  const tanks = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), p = tankPos(i); g.position.copy(p); scene.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, TH, 36), tankM); c.position.y = TH / 2; c.castShadow = c.receiveShadow = true; g.add(c);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.15, TR + 0.15, 0.6, 36), lidM); lid.position.y = TH + 0.3; lid.castShadow = true; g.add(lid);
    const ribs = []; for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; ribs.push({ p: [Math.sin(a) * (TR + 0.1), TH / 2, Math.cos(a) * (TR + 0.1)], s: [0.35, TH, 0.3], r: a }); }
    inst(g, ribTM, ribs);
    for (const y of [3, 6.5, 10]) { const b = new THREE.Mesh(new THREE.TorusGeometry(TR + 0.12, 0.13, 6, 40), ribTM); b.rotation.x = Math.PI / 2; b.position.y = y; g.add(b); }
    tanks.push({ g, i, lid });
  }
  const tower = kit.box(scene, [5, 17, 5], 0xd9d4cb, [0, HT, 0]);
  const dust = new THREE.Mesh(new THREE.TorusGeometry(1, 0.6, 6, 24), kit.mat(0xe9e2d4, { unique: true, transparent: true, opacity: 0.8 })); dust.rotation.x = Math.PI / 2; dust.visible = false; scene.add(dust);

  // ---------------- dome: ribs per band + glass panels ----------------
  const NB = 5, NL = 16;
  const thB = b => Math.PI / 2 * (1 - b / NB);                       // b = 0 equator ... NB top
  const DP = (th, ph) => V3(DR * Math.sin(th) * Math.sin(ph), DY + DH * Math.cos(th), DR * Math.sin(th) * Math.cos(ph));
  const ribMats = []; for (let b = 0; b <= NB; b++) ribMats.push(kit.mat(0x8e959c, { unique: true, metalness: 0.4, roughness: 0.45, emissive: 0x000000, emissiveIntensity: 1 }));
  const merid = [], rings = [];
  for (let j = 0; j < NL; j++) { const ph = j / NL * Math.PI * 2; for (let b = 0; b < NB; b++) { const A = DP(thB(b), ph), B = DP(thB(b + 1), ph); merid.push({ b, m: kit.rod(scene, [A.x, A.y, A.z], [B.x, B.y, B.z], 0.24, 0, { material: ribMats[b] }) }); } }
  for (let b = 0; b < NB; b++) { const th = thB(b), r = DR * Math.sin(th); const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.22, 6, 64), ribMats[b]); m.rotation.x = Math.PI / 2; m.position.y = DY + DH * Math.cos(th); m.castShadow = true; scene.add(m); rings.push({ b, m }); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 6), ribMats[NB]); cap.position.y = DY + DH; cap.scale.y = 0.5; scene.add(cap);
  const glassM = new THREE.MeshStandardMaterial({ color: 0xa9d3ea, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false, emissive: 0x000000 });
  const panels = [];
  for (let b = 0; b < NB; b++) for (let j = 0; j < NL; j++) {
    const g = new THREE.SphereGeometry(DR - 0.05, 3, 3, j / NL * Math.PI * 2 + 0.01, Math.PI * 2 / NL - 0.02, thB(b + 1) + 0.005, thB(b) - thB(b + 1) - 0.01);
    g.scale(1, DH / DR, 1);
    const ctr = DP((thB(b) + thB(b + 1)) / 2, (j + 0.5) / NL * Math.PI * 2);
    g.translate(-ctr.x, -ctr.y + DY, -ctr.z);
    const m = new THREE.Mesh(g, glassM); m.position.copy(ctr); m.renderOrder = 2; scene.add(m);
    panels.push({ m, b, j });
  }
  // inner floor (with a hole for the geyser), people inside
  { const sh = new THREE.Shape(); sh.absarc(0, 0, DR - 0.3, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 3.6, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 48 }); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, kit.mat(0xd8cfbe)); m.position.y = DY; m.receiveShadow = true; scene.add(m); on(t => (m.visible = t >= T0(6))); }
  const inner = []; { const r = rng(9); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + r() * 0.2, rr = 7 + r() * 7; const p = kit.person(scene, [Math.sin(a) * rr, DECK, Math.cos(a) * rr]); p.rotation.y = a + Math.PI; inner.push(p); } }

  // ---------------- viewing deck ----------------
  const deck = new THREE.Group(); scene.add(deck);
  { const sh = new THREE.Shape(); sh.absarc(0, 0, 27.1, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 19.6, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 72 }); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, kit.mat(0xb9b2a6)); m.position.y = DY; m.castShadow = m.receiveShadow = true; deck.add(m);
    const posts = []; for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2; posts.push({ p: [Math.sin(a) * RAIL_R, DECK + 0.55, Math.cos(a) * RAIL_R], s: [0.12, 1.1, 0.12], r: a }); }
    inst(deck, kit.mat(0x5d636a), posts);
    const capSh = new THREE.Shape(); capSh.absarc(0, 0, RAIL_R + 0.2, 0, Math.PI * 2, false); const ch = new THREE.Path(); ch.absarc(0, 0, RAIL_R - 0.2, 0, Math.PI * 2, true); capSh.holes.push(ch);
    const cg = new THREE.ExtrudeGeometry(capSh, { depth: 0.12, bevelEnabled: false, curveSegments: 120 }); cg.rotateX(-Math.PI / 2);
    const capM = new THREE.Mesh(cg, kit.mat(0x4a5057)); capM.position.y = RAIL_TOP - 0.12; capM.castShadow = true; deck.add(capM);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(RAIL_R, RAIL_R, 1.0, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, roughness: 0.1 }));
    gl.position.y = DECK + 0.5; deck.add(gl); }
  const walkers = []; { const r = rng(12); for (let i = 0; i < 18; i++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, a0: r() * Math.PI * 2, v: (r() < 0.5 ? -1 : 1) * (0.035 + r() * 0.02), rr: r() < 0.5 ? 21.0 : 26.0 }); } }

  // plaza people (S5) and hill walkers
  const plaza = []; { const r = rng(14); for (let i = 0; i < 14; i++) { const a = -1.25 + (r() - 0.5) * 0.9, rr = 30 + r() * 4; const p = kit.person(scene, [Math.sin(a) * rr, HT, Math.cos(a) * rr]); p.rotation.y = a + Math.PI; plaza.push(p); } }
  { const r = rng(41); for (let i = 0; i < 22; i++) { const a = (i < 11 ? 0.2 : -3.3) + (i % 11) * 0.13, p = pol(32.5 + (i % 2) * 0.2, a); kit.car(scene, [p.x, HT, p.z], style.PALETTE.cars[(i * 5) % 7], a + Math.PI / 2 + (r() - 0.5) * 0.05); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = pol(35.2, a); kit.box(scene, [0.18, 4.5, 0.18], 0x4a5057, [p.x, HT, p.z]); kit.box(scene, [0.9, 0.2, 0.4], 0x4a5057, [p.x, HT + 4.5, p.z]); } }
  const carsRing = []; for (let i = 0; i < 16; i++) carsRing.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), a0: i / 16 * Math.PI * 2, v: i % 2 ? 0.05 : -0.045, lane: i % 2 ? 1.8 : -1.8 });
  const carsAv = []; for (let i = 0; i < 24; i++) carsAv.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[(i * 3) % 7], 0), a: AV[i % 4], s0: (i * 97) % 600, v: i % 2 ? 11 : -10 });
  on(t => {
    carsRing.forEach(o => { const a = o.a0 + o.v * t, p = pol(RR + o.lane, a); o.c.position.set(p.x, 2.1, p.z); o.c.rotation.y = a + (o.v > 0 ? 0 : Math.PI); });
    carsAv.forEach(o => { const s = RR + 15 + (((o.s0 + o.v * t) % 600) + 600) % 600, p = pol(s, o.a).add(pol(o.v > 0 ? 1.8 : -1.8, o.a + Math.PI / 2)); o.c.position.set(p.x, 2.1, p.z); o.c.rotation.y = o.a - Math.PI / 2 + (o.v > 0 ? 0 : Math.PI); o.c.visible = p.z > coast(p.x) + 12; });
  });

  // ---------------- geyser ----------------
  const jetGeo = new THREE.CylinderGeometry(1.3, 2.2, 1, 14, 1, true); jetGeo.translate(0, 0.5, 0);
  const jetM = kit.mat(0x7fd3ff, { unique: true, emissive: 0x3aa8ff, emissiveIntensity: 0.45, roughness: 0.3 });
  const jet = new THREE.Mesh(jetGeo, jetM); jet.position.y = HT; jet.visible = false; scene.add(jet);
  const spray = []; for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), jetM); m.visible = false; scene.add(m); spray.push({ m, a: i * 2.399, ph: (i * 0.137) % 1, sp: 2 + (i % 5) * 0.7 }); }

  // ---------------- wind / snow, steam off Gus ----------------
  const snowM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const snow = []; { const r = rng(17); for (let i = 0; i < 160; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), snowM); m.visible = false; m.castShadow = false; scene.add(m); snow.push({ m, y: DY - 2 + r() * 20, z: -34 + r() * 68, ph: r(), sp: 0.8 + r() * 0.6 }); } }

  // ---------------- Gus, hatch, straw ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const eyes = head.children.filter(c => c.geometry && c.geometry.parameters.radius === 0.06);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => { c.rotation.set(0.15 * c.userData.side, 0, 0); c.scale.set(1, 1, 1); });
  const PHG = -0.95, GR = 24.2, GS1 = 1.15;
  const tang = a => V3(Math.cos(a), 0, -Math.sin(a));                  // d/da of pol(): direction of increasing angle
  const GPOS = pol(GR, PHG, DECK), HATCH = GPOS.clone().addScaledVector(tang(PHG), 1.75 * GS1);
  const hatch = new THREE.Group(); hatch.position.copy(HATCH); scene.add(hatch); on(t => (hatch.visible = t >= T0(10) + 0.8));
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 16), kit.mat(0x6b7178)); c.position.y = 0.17; hatch.add(c);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 10), kit.mat(0x8e959c)); n.position.y = 0.6; hatch.add(n); }
  const strawA = kit.mat(0xff9a3c), strawB = kit.mat(0xffffff);
  const straw = new THREE.Group(); scene.add(straw); straw.visible = false;
  const strawBot = HATCH.clone().add(V3(0, 0.95, 0)), strawTop = HATCH.clone().add(V3(0, 1.95 * GS1, 0));
  const beakTip = GPOS.clone().addScaledVector(tang(PHG), 1.22 * GS1).add(V3(0, 1.17 * GS1, 0));
  for (let k = 0; k < 6; k++) { const A = strawBot.clone().lerp(strawTop, k / 6), B = strawBot.clone().lerp(strawTop, (k + 1) / 6); kit.rod(straw, [A.x, A.y, A.z], [B.x, B.y, B.z], 0.07, 0, { material: k % 2 ? strawA : strawB }); }
  kit.rod(straw, [strawTop.x, strawTop.y, strawTop.z], [beakTip.x, beakTip.y + 0.05, beakTip.z], 0.07, 0, { material: strawA });
  const sipM = kit.mat(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 0.8 });
  const sip1 = kit.rod(scene, [strawBot.x, strawBot.y, strawBot.z], [strawTop.x, strawTop.y, strawTop.z], 0.09, 0, { material: sipM }); sip1.visible = false;
  const sip2 = kit.rod(scene, [strawTop.x, strawTop.y, strawTop.z], [beakTip.x, beakTip.y + 0.05, beakTip.z], 0.09, 0, { material: sipM }); sip2.visible = false;
  const gSteam = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(puffGeo, kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8 })); m.visible = false; m.castShadow = false; scene.add(m); gSteam.push({ m, ph: i / 14, dx: ((i * 37) % 5 - 2) * 0.08 }); }
  // final perch on the rail cap
  const PHF = 2.55, GS2 = 1.38;
  const FIN = pol(RAIL_R, PHF, RAIL_TOP), FOUT = pol(1, PHF);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, opts) => kit.label(scene, text, [0, 0, 0], 1, opts);
  const YEL = '#ffd34a', ORG = '#ff8a3d', RED = '#ff4a2e', BLU = '#7fd0ff';
  const t1939 = at(/1939/, T0(2), T0(2) + 1.0), t61 = at(/^61|sixty/i, T0(2), T0(2) + 2.4), tSix = at(/^six|^6/i, T0(4), T0(4) + 3.0), tFour = at(/^four|^4/i, T0(4), T0(4) + 4.7);
  const tPost = at(/postcard/i, T0(5), T0(5) + 4.5), t80 = at(/80|eighties/i, T0(6), T0(6) + 2.7), tDome = at(/dome/i, T0(6), T0(6) + 4.3), tFridge = at(/fridge/i, T0(7), T0(7) + 3.7);
  const tHollow = at(/hollow/i, T0(8), T0(8) + 1.8), tCold = at(/cold/i, T0(9), T0(9) + 0.5), tDeck = at(/deck/i, T0(10), T0(10) + 1.7), tLunch = at(/lunch/i, T0(11), T0(11) + 3.0);
  const tSip = at(/sip/i, T0(12), T0(12) + 0.2), tSteam = at(/steam/i, T0(12), T0(12) + 1.15), tFive = at(/five/i, T0(12), T0(12) + 3.1), tGey = at(/geyser/i, T0(13), T0(13) + 1.6), tBlast = at(/blasts/i, T0(13), T0(13) + 2.4);
  const t1991 = at(/1991/, T0(14), T0(14) + 0.8);
  const Y1 = 1.18, Y2 = 0.9;
  H(lbl('HOT WATER', { color: ORG }), 1.5, T0(1), 0, Y1, 0.085);
  H(lbl('1939', { color: ORG }), t1939, T0(3), 0, 1.3, 0.09);
  H(lbl('61 m', { color: YEL }), t61, T0(3), 0, 0.72, 0.09);
  H(lbl('x6', { color: YEL }), tSix, T0(5), 0, 1.25, 0.1);
  H(lbl('4 MILLION L', { color: '#ffffff' }), tFour, T0(5), 0, 0.72, 0.07);
  H(lbl('POSTCARD?', { color: '#ffffff' }), T0(5) + 0.9, T0(6), 0, Y1, 0.085);
  H(lbl('X', { color: RED, stroke: '#ffffff' }), tPost + 0.1, T0(6), 0, 0.62, 0.11);
  H(lbl('LATE 80s', { color: ORG }), t80, T0(7), 0, Y1, 0.09);
  H(lbl('BRRR', { color: BLU }), tFridge - 0.6, T0(8), 0, Y1, 0.11);
  H(lbl('HOLLOW FRAME', { color: ORG }), tHollow, T0(9), 0, Y1, 0.075);
  H(lbl('COOL MODE', { color: BLU }), tCold, T0(10), 0, Y1, 0.085);
  H(lbl('360° VIEW', { color: YEL }), tDeck + 0.3, T0(11), 0, Y1, 0.085);
  H(kit.bubble(scene, 'Lunch!', [0, 0, 0], 1), tLunch - 0.3, T0(12), 0.05, 1.0, 0.085);
  H(lbl('HOT!', { color: RED, stroke: '#ffffff' }), tSteam - 0.4, tFive - 0.15, 0, Y1 + 0.05, 0.12);
  H(kit.bubble(scene, 'Maybe later.', [0, 0, 0], 1), tFive - 0.1, T0(13), -0.2, 0.78, 0.075);
  H(lbl('GEYSER!', { color: '#ffffff' }), tBlast, T0(14), 0, Y1, 0.1);
  H(lbl('PERLAN'), T0(14) + 0.3, T0(16), 0, 1.42, 0.095);
  H(lbl('THE PEARL', { color: '#ffe9c2' }), T0(14) + 1.6, T0(16), 0, 0.98, 0.06);
  H(lbl('Reykjavik · 1991', { color: '#ffe9c2' }), t1991, T0(16), 0, 0.6, 0.05);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(16) + 0.9, END + 1, 0.38, -0.62, 0.07);
  // height bar (sea level -> hilltop), drawn on top of the terrain
  const dimM = new THREE.MeshBasicMaterial({ color: 0xffd34a, depthTest: false, transparent: true });
  const BARP = pol(44, -1.7);
  const bar = kit.rod(scene, [BARP.x, 0, BARP.z], [BARP.x, HT, BARP.z], 0.9, 0, { material: dimM }); bar.renderOrder = 5; bar.visible = false;
  const barT = kit.box(scene, [7, 0.8, 0.8], 0, [BARP.x, HT, BARP.z], { material: dimM, center: true }), barB = kit.box(scene, [7, 0.8, 0.8], 0, [BARP.x, 0, BARP.z], { material: dimM, center: true });
  barT.renderOrder = barB.renderOrder = 5; barT.rotation.y = barB.rotation.y = -1.7;

  // ---------------- timeline ----------------
  const tDrop = at(/plant/i, T0(1), T0(1) + 2.3);
  const tankK = i => t => i === 0 ? prog(t, T0(1) + 0.1, tDrop - T0(1) - 0.1, ease.in) : prog(t, tSix - 0.9 + (i - 1) * 0.2, 0.55, ease.back);
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  on(t => {
    setGolden(prog(t, T0(14) - 0.3, 1.6));
    // tanks
    tanks.forEach(tk => {
      const p = tankPos(tk.i);
      if (t < T0(1)) { tk.g.visible = false; return; }
      if (tk.i === 0) { const k = tankK(0)(t); tk.g.visible = true; tk.g.position.set(p.x, HT + 60 * (1 - k), p.z); tk.g.scale.set(1, 1, 1); }
      else { const k = t < T0(4) ? 0 : tankK(tk.i)(t); tk.g.visible = k > 0.001; tk.g.position.copy(p); tk.g.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k)); }
      tk.lid.visible = t < T0(10);
    });
    tower.visible = t >= tDrop && t < T0(6) + 0.6;
    if (tower.visible) tower.scale.y = Math.max(0.01, t < T0(6) ? prog(t, tDrop + 0.2, 0.6, ease.out) : 1 - prog(t, T0(6), 0.6));
    const dk = t - tDrop; dust.visible = dk > 0 && dk < 1.4;
    if (dust.visible) { const p = tankPos(0); dust.position.set(p.x, HT + 0.4, p.z); dust.scale.setScalar(TR + dk * 9); dust.material.opacity = 0.8 * (1 - dk / 1.4); }

    // dome ribs grow band by band from the tank tops, then the glass pops in
    const dOn = t >= T0(6);
    const ribK = b => prog(t, T0(6) + 0.5 + b * 0.35, 0.45, ease.out);
    merid.forEach(r => { if (!dOn) { r.m.visible = false; return; } kit.growRod(r.m, ribK(r.b)); });
    rings.forEach(r => { r.m.visible = dOn && ribK(r.b) > 0.05; });
    cap.visible = dOn && ribK(NB - 1) > 0.95;
    panels.forEach(p => { const k = dOn ? prog(t, tDome - 0.4 + p.b * 0.17 + (p.j % 4) * 0.03, 0.4, ease.back) : 0; p.m.visible = k > 0.01; if (p.m.visible) p.m.scale.setScalar(Math.max(0.01, k)); });
    // frost (S7), heating glow (S8), cool blue (S9)
    const frost = t >= T0(7) && t < T0(9) ? prog(t, T0(7) + 0.8, 2.2) * (1 - prog(t, tHollow + 1.4, 2.2)) : 0;
    glassM.color.setHex(0xa9d3ea).lerp(new THREE.Color(0xf2f7fb), frost); glassM.opacity = 0.32 + 0.45 * frost - (t >= T0(13) && t < T0(14) ? 0.13 : 0);
    const gold = prog(t, T0(14) - 0.3, 1.6); glassM.emissive.setHex(0xffb060).multiplyScalar(0.18 * gold);
    ribMats.forEach((m, b) => {
      let c = 0x000000, k = 0;
      if (t >= T0(8) && t < T0(9)) { k = prog(t, tHollow - 0.2 + b * 0.35, 0.6, ease.out); c = 0xff6a1a; }
      else if (t >= T0(9) && t < T0(10)) { k = prog(t, tCold - 0.3 + (NB - b) * 0.12, 0.5, ease.out); c = 0x3aa8ff; }
      m.emissive.setHex(c); m.emissiveIntensity = k * (0.9 + 0.25 * Math.sin(t * 9 - b));
    });
    // snow streaks (S7)
    snow.forEach(s => { const on7 = t >= T0(7) && t < T0(8); s.m.visible = on7; if (!on7) return; const x = -60 + (((s.ph + (t - T0(7)) * 0.55 * s.sp) % 1) * 120); s.m.position.set(x, s.y - (x + 60) * 0.06, s.z); s.m.rotation.z = -0.06; });

    // pipes: pulses run down the hill in S3, windows glow when they arrive
    const pOn = t >= T0(3) && t < T0(4) + 1.0;
    pulses.forEach(p => { p.m.visible = pOn; if (!pOn) return; const s = 26 + ((p.ph + (t - T0(3)) * 0.2) % 1) * (pipeEnd - 26); p.m.position.copy(pipePt(p.a, s)); });
    winM.forEach((m, k) => { m.emissiveIntensity = t >= T0(3) ? 1.3 * prog(t, T0(3) + 1.8 + k * 0.5, 0.8) : 0; });

    // steam at the borehole huts
    puffs.forEach(p => { const k = (p.ph + t * 0.5) % 1; p.m.visible = t < T0(1) + 0.5; if (!p.m.visible) return; p.m.position.set(p.v.x + 1.5 + p.dx * k, p.v.y + 5 + k * 22, p.v.z + 1.2 + p.dz * k + k * 6); p.m.scale.setScalar(1.2 + k * 4); p.m.material.opacity = 0.75 * (1 - k); });

    // height bar
    const bOn = t >= t61 - 0.25 && t < T0(3);
    kit.growRod(bar, bOn ? prog(t, t61 - 0.25, 0.7, ease.out) : 0); barB.visible = bOn; barT.visible = bOn && prog(t, t61 - 0.25, 0.7) > 0.95;

    // deck slides out in S10, people walk round
    const dkK = t < T0(10) ? 0 : prog(t, T0(10) + 0.2, tDeck - T0(10) + 0.3, ease.out);
    deck.visible = dkK > 0.001; deck.scale.set(lerp(0.7, 1, dkK), 1, lerp(0.7, 1, dkK)); deck.position.y = -1.2 * (1 - dkK);
    walkers.forEach((w, i) => { const show = t >= T0(10) + 0.9; w.p.visible = show; if (!show) return; let a = w.a0 + w.v * (t - T0(10)) * 6;
      // keep clear of Gus's spots
      for (const ph of [PHG + 0.03, PHF]) { let d = Math.atan2(Math.sin(a - ph), Math.cos(a - ph)); if (Math.abs(d) < 0.22) a = ph + Math.sign(d || 1) * 0.22; }
      const p = pol(w.rr, a, DECK); w.p.position.set(p.x, DECK + Math.abs(Math.sin(t * 6 + i)) * 0.06, p.z); w.p.rotation.y = a + (w.v > 0 ? Math.PI / 2 : -Math.PI / 2); });
    plaza.forEach((p, i) => { p.visible = t >= T0(4) && t < T0(10); p.position.y = HT + (t >= tPost && t < T0(6) ? Math.abs(Math.sin(t * 7 + i)) * 0.1 : 0); });
    inner.forEach((p, i) => { p.visible = t >= T0(13); p.position.y = DECK + (t >= tBlast ? Math.abs(Math.sin(t * 8 + i)) * 0.25 : 0); });

    // geyser (S13 on)
    const gOn = t >= T0(13) + 0.2 && t < T0(16);
    jet.visible = gOn;
    let jh = 0;
    if (gOn) { const k = prog(t, tGey - 0.2, 0.35, ease.out) * 0.25 + prog(t, tBlast - 0.15, 0.5, ease.out) * 0.75; jh = Math.max(0.1, 23 * k * (1 + 0.04 * Math.sin(t * 17))); jet.scale.set(1 + 0.1 * Math.sin(t * 23), jh, 1 + 0.1 * Math.cos(t * 19)); }
    spray.forEach(s => { s.m.visible = gOn && jh > 6; if (!s.m.visible) return; const k = (s.ph + t * 0.9) % 1; const r = k * s.sp * 2.2; s.m.position.set(Math.sin(s.a) * r, HT + jh - 0.5 + k * 3 - k * k * 9, Math.cos(s.a) * r); s.m.scale.setScalar(1.2 - k * 0.8); });
    
    // Gus
    let gV = false; gus.userData.flap(t, false); unfold(); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); eyes.forEach(e => e.scale.setScalar(1));
    straw.visible = t >= T0(11) + 0.9 && t < T0(13); if (straw.visible) straw.scale.setScalar(1);
    sip1.visible = sip2.visible = false; gSteam.forEach(s => (s.m.visible = false));
    const faceTo = (dx, dz) => Math.atan2(-dz, dx);
    if (t >= T0(11) && t < T0(13)) {
      gV = true; gus.scale.setScalar(GS1);
      const land = prog(t, T0(11), 0.8, ease.out);
      const T = tang(PHG);
      gus.position.copy(GPOS).addScaledVector(FOUT.clone().set(Math.sin(PHG), 0, Math.cos(PHG)), 4 * (1 - land)).add(V3(0, 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      gus.rotation.y = faceTo(T.x, T.z);
      if (t < T0(12)) head.rotation.z = -0.1 + 0.12 * Math.sin(t * 5);
      else {
        // sip: liquid climbs the straw, eyes go wide, steam pours off his head, he hops back
        const k1 = prog(t, tSip - 0.1, 0.45, ease.inOut), k2 = prog(t, tSip + 0.35, 0.25, ease.out);
        sip1.visible = k1 > 0.01; kit.growRod(sip1, k1); sip2.visible = k2 > 0.01; kit.growRod(sip2, k2);
        const shock = prog(t, tSip + 0.55, 0.2, ease.back);
        eyes.forEach(e => e.scale.setScalar(1 + 1.1 * shock));
        const hop = prog(t, tSteam + 0.2, 0.5, ease.inOut);
        gus.position.addScaledVector(T, -0.9 * hop).add(V3(0, Math.sin(hop * Math.PI) * 0.6, 0));
        head.rotation.z = shock > 0 ? 0.25 * shock + 0.05 * Math.sin(t * 30) * (1 - hop) : 0;
        if (t > tFive) head.rotation.y = 0.5 * Math.sin((t - tFive) * 5) * Math.exp(-(t - tFive) * 1.2);
        if (t > tSip + 0.6) { sip1.visible = sip2.visible = t < tSteam + 0.2; }
        const hp = gus.position.clone().add(V3(0, 1.5 * GS1, 0));
        gSteam.forEach(s => { if (t < tSip + 0.6) return; const k = (s.ph + (t - tSip) * 1.1) % 1; s.m.visible = true; s.m.position.set(hp.x + s.dx * (1 + k * 4), hp.y + k * 2.2, hp.z + s.dx * k * 3); s.m.scale.setScalar(0.18 + k * 0.45); s.m.material.opacity = 0.85 * (1 - k); });
      }
    } else if (t >= T0(16) - 0.01) {
      gV = true; gus.scale.setScalar(GS2);
      const land = prog(t, T0(16), 0.7, ease.out);
      gus.position.copy(FIN).addScaledVector(FOUT, 2.5 * (1 - land)).add(V3(0, 2.5 * (1 - land) + 0.06, 0));
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      const [dx, dz] = camDirF(t);
      gus.rotation.y = faceTo(dx, dz) + GUSA;
      head.rotation.y = -0.3 + 0.1 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = gV;
  });

  // ---------------- camera ----------------
  const GUSA = 1.1;
  const finalA = t => lerp(0.55, 0.05, clamp((t - T0(16)) / (END - T0(16))));
  function camDirF(t) { const a = finalA(t), ang = PHF + a; return [Math.sin(ang), Math.cos(ang)]; }

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.2 }));
  dir.post.push((t, cam) => {
    cam.rotateZ(t < T0(1) ? 0.1 * Math.sin(t * 1.7) : 0);
    cam.rotateX(0.003 * Math.sin(t * 5.9 + 1)); cam.rotateY(0.004 * Math.sin(t * 4.7)); cam.updateMatrixWorld();
  });
  dir.post.push((t, cam) => hud.forEach(h => {
    if (!(t >= h.a && t < h.b)) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const _fw = new THREE.Vector3();
  dir.post.push((t, cam) => { cam.getWorldDirection(_fw); const d = Math.min(80, Math.max(20, cam.position.distanceTo(V3(0, DY, 0)) * 0.5)); const fx = cam.position.x + _fw.x * d, fz = cam.position.z + _fw.z * d, fy = cam.position.y + _fw.y * d; const gk = prog(t, T0(14) - 0.3, 1.6);
    sun.target.position.set(fx, fy, fz); sun.position.set(fx + 120 + 120 * gk, fy + 200 - 140 * gk, fz + 140); sun.target.updateMatrixWorld(); });

  const A = v => [v.x, v.y, v.z];
  const clearY = (x, z, h) => Math.max(ground(x, z) + h, 0);
  // S0 hook: race low over the roofs and up the wooded hill to the empty top
  dir.follow(0, (t, u) => {
    const s = 700 - 640 * (1 - Math.pow(1 - u, 1.7));
    const p = pol(s, HOOKA).add(pol(6 * Math.sin(t * 1.3), HOOKA + Math.PI / 2));
    const y = Math.max(clearY(p.x, p.z, s > 250 ? 19 : 15), lerp(19, 78, sm(150, 60, s)));
    const la = pol(Math.max(0, s - 60), HOOKA), ly = lerp(ground(la.x, la.z) + 4, HT + 4, sm(200, 80, s));
    return { pos: [p.x, y, p.z], look: [la.x, ly, la.z] };
  }, { fov: 68 });
  // S1 the first tank drops onto the hilltop
  { const c = tankPos(0); dir.follow(T0(1), (t, u) => { const a = tankAng(0) + lerp(-1.05, 0.1, u), r = lerp(44, 31, u); const p = pol(r, a).add(V3(c.x, 0, c.z)); return { pos: [p.x, HT + lerp(6, 9, u), p.z], look: [c.x, HT + 7 + 0.4 * (tanks[0].g.position.y - HT), c.z] }; }, { fov: 60 }); }
  // S2 crane up from the foot of the hill to the tank, height bar
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); const p = pol(lerp(185, 95, k), -1.7 + 0.12 + 0.25 * u); return { pos: [p.x, lerp(clearY(p.x, p.z, 13), 92, k), p.z], look: [BARP.x * 0.5, lerp(24, 60, k), BARP.z * 0.5] }; }, { fov: 64 });
  // S3 chase a hot water pulse down the pipe into town
  dir.follow(T0(3), (t, u) => { const a = PIPES[1], s = 40 + 290 * ease.cruise(u); const p = pipePt(a, s), q = pipePt(a, s + 40), sd = pol(8, a - Math.PI / 2); return { pos: [p.x + sd.x, Math.max(p.y + 8, ground(p.x + sd.x, p.z + sd.z) + 12), p.z + sd.z], look: [q.x, q.y - 2, q.z] }; }, { fov: 66 });
  // S4 orbit the hilltop as five more tanks pop up
  dir.add({ t0: T0(4), orbit: { center: [0, HT, 0], radius: 78, radius2: 62, height: 30, height2: 22, a0: -0.6, a1: 0.5, lookY: 6 }, push: 0, fov: 60 });
  // S5 behind the crowd staring at plain drums
  dir.follow(T0(5), (t, u) => { const p = pol(lerp(44, 37.5, u), -1.25 + lerp(-0.5, 0.45, ease.cruise(u))); return { pos: [p.x, HT + lerp(2.6, 6.5, u), p.z], look: [0, HT + lerp(6, 9, u), 0] }; }, { fov: 60 });
  // S6 dome ribs grow, glass pops in (rising orbit)
  dir.add({ t0: T0(6), orbit: { center: [0, DY, 0], radius: 56, radius2: 46, height: 2, height2: 20, a0: 0.9, a1: 1.9, lookY: 4 }, push: 0, fov: 60 });
  // S7 the storm: snow streaks past, frost spreads
  dir.add({ t0: T0(7), orbit: { center: [0, DY, 0], radius: 38, radius2: 31, height: 10, height2: 4, a0: -2.0, a1: -3.2, lookY: 4 }, push: 0, fov: 60 });
  // S8 crane up the dome skin as the frame heats
  dir.follow(T0(8), (t, u) => { const a = 1.7 + 1.0 * ease.cruise(u), p = pol(lerp(28, 24, u), a), lp = pol(lerp(17, 8, u), a - 0.2); return { pos: [p.x, lerp(75, 92, ease.cruise(u)), p.z], look: [lp.x, lerp(77, 84, u), lp.z] }; }, { fov: 62 });
  // S9 summer: other side, frame runs cool
  dir.add({ t0: T0(9), orbit: { center: [0, DY, 0], radius: 44, radius2: 38, height: 16, height2: 10, a0: -0.3, a1: 0.4, lookY: 4 }, push: 0, fov: 60 });
  // S10 walk the viewing deck as it slides out
  dir.follow(T0(10), (t, u) => { const a = 0.4 + 1.0 * ease.cruise(u), p = pol(23.4, a), l = pol(34, a + 0.55); return { pos: [p.x, DECK + lerp(2.6, 1.9, u), p.z], look: [l.x, DECK - 1.5, l.z] }; }, { fov: 66, push: 0, drift: 0 });
  // S11-S12 Gus and the straw
  const gagCam = (d, a, h) => { const o = Math.atan2(Math.sin(PHG), Math.cos(PHG)) + a; return V3(GPOS.x + Math.sin(o) * d, DECK + h, GPOS.z + Math.cos(o) * d); };
  const GL = GPOS.clone().addScaledVector(tang(PHG), 0.9 * GS1);
  dir.follow(T0(11), (t, u) => ({ pos: A(gagCam(lerp(9.5, 6.0, u), lerp(1.05, 0.4, ease.cruise(u)), lerp(4.0, 2.9, u))), look: [GL.x, DECK + 1.0, GL.z] }), { fov: 54 });
  dir.follow(T0(12), (t, u) => ({ pos: A(gagCam(lerp(6.2, 5.4, u), lerp(0.45, 0.2, u), lerp(3.0, 2.7, u))), look: [GL.x, DECK + lerp(1.2, 1.0, u), GL.z] }), { fov: 52 });
  // S13 the geyser through the glass, camera rising with the jet
  dir.follow(T0(13), (t, u) => { const a = -2.6 + 0.4 * u, p = pol(lerp(36, 32, u), a); return { pos: [p.x, lerp(DY + 8, DY + 17, ease.cruise(u)), p.z], look: [0, lerp(DY + 2, DY + 5, u), 0] }; }, { fov: 64, push: 0, drift: 0 });
  // S14 golden reveal orbit
  dir.add({ t0: T0(14), orbit: { center: [0, DY, 0], radius: 82, radius2: 64, height: 22, height2: 12, a0: 2.9, a1: 2.2, lookY: 5 }, push: 0, fov: 58 });
  // S15 glide in from over the city
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u), p = pol(lerp(190, 72, k), -2.2 + 0.25 * u); return { pos: [p.x, lerp(60, 90, k), p.z], look: [0, DY + 5, 0] }; }, { fov: 56 });
  // S16 Gus on the rail, camera gliding toward and alongside him
  dir.follow(T0(16), (t, u) => {
    const d = lerp(11.7, 10.9, clamp((t - T0(16)) / (END - T0(16)))), cy = FIN.y + 0.6 * GS2;
    const [dx, dz] = camDirF(t);
    return { pos: [FIN.x + dx * d, cy + 0.2 * d, FIN.z + dz * d], look: [FIN.x, cy + 0.2 * d, FIN.z] };
  }, { fov: 34 });

  dir.punch([1.5, tDrop, t1939, t61, tSix, tFour, tPost, tDome, tHollow, tCold, tSip + 0.55, tBlast, T0(14) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tDrop, type: 'thud' }, { t: tSix - 0.3, type: 'thud' }, { t: tDome + 0.4, type: 'ding' }, { t: tSip + 0.55, type: 'ding' }, { t: tBlast, type: 'whoosh' }, { t: T0(11) + 0.9, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));

  // ---------------- debug checks ----------------
  if (CAMCHECK) {
    const bad = new Map(), add = (k, t) => { if (!bad.has(k)) bad.set(k, []); bad.get(k).push(Math.round(t * 10) / 10); };
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); const c = camera.position, r = Math.hypot(c.x, c.z);
      if (c.y < ground(c.x, c.z) + 1.2) add('terrain', t);
      for (let i = 0; i < 6; i++) { const p = tankPos(i); if (tanks[i].g.visible && Math.hypot(c.x - p.x, c.z - p.z) < TR + 0.8 && c.y < DY + 1.2) add('tank', t); }
      if (t >= T0(6) && c.y > DY - 0.5 && Math.pow(r / DR, 2) + Math.pow((c.y - DY) / DH, 2) < 1.08) add('dome', t);
      if (deck.visible && r > 19 && r < 27.5 && c.y < DECK + 1.3 && c.y > DY - 0.5) add('deck', t);
      for (const tr of trees) if (Math.hypot(c.x - tr[0], c.z - tr[1]) < 3 && c.y < tr[2] + 1) { add('tree', t); break; }
      if (r > 235 && c.y < 22 && t < T0(1)) add('roofs', t);
    }
    for (const [k, ts] of bad) console.error(`CAMCHECK ${k}: ${ts.join(',')}`);
    if (!bad.size) console.error('CAMCHECK ok');
  }
  if (GUSCHECK) {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / camera.aspect));
    const ext = (m, v) => { const p = m.geometry.attributes.position, r = { x0: 9, x1: -9, y0: 9, y1: -9 }; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(camera); r.x0 = Math.min(r.x0, v.x); r.x1 = Math.max(r.x1, v.x); r.y0 = Math.min(r.y0, v.y); r.y1 = Math.max(r.y1, v.y); } return r; };
    for (const t of [T0(16) + 0.8, T0(16) + 1.5, 76.5, 77.4, END - 0.05]) {
      update(t); dir.apply(t); const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const v = new THREE.Vector3(), b = ext(body, v), hd = ext(headM, v), lg = legs.map(m => ext(m, v));
      const fy = y => ((1 - y) / 2 * 100).toFixed(1);
      console.error(`GUSCHECK t=${t.toFixed(2)} bodyW ${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyCy ${fy((b.y0 + b.y1) / 2)}% headTop ${fy(hd.y1)}% feet ${fy(Math.min(...lg.map(r => r.y0)))}% bodyCx ${((b.x0 + b.x1) / 4 * 100 + 50).toFixed(1)}%`);
      camera.fov = lf; camera.updateProjectionMatrix();
    }
  }
  return { director: dir, update, sfx };
}

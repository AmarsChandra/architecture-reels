// Teatro Olimpico — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sentences: 0 hook, 1 1580 scholars, 2 seats + stage wall, 3 openings/streets, 4 Palladio -> Scamozzi, 5 naive long streets,
// 6 100+ m through neighbours, 7 12 m + cost, 8 twist (squash + tilt), 9 shrink / avenue, 10 actor = giant, 11 Gus gag,
// 12 actors out front, 13 wood + stucco + lamps, 14 1585 Oedipus, 15 never taken down / oldest, 16 reveal, 17 Gus finale.
import { withFollow, screenPlace, inst, speckTex, paveTex, facadeTex, ashlarTex, plankTex, planTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;
  const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const texM = (tex, rx, ry, opts = {}) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.88, ...opts }); };
  const shadowed = m => { m.castShadow = true; m.receiveShadow = true; return m; };

  // ---------------- materials ----------------
  const ashT = ashlarTex('#ece2cc', 3), ashT2 = ashlarTex('#d9cbb0', 7);
  const plankT = plankTex('#a8743f', 4), seatT = plankTex('#b98a55', 9);
  const stoneM = kit.mat(0xeee6d3), stoneD = kit.mat(0xd8ccb3), whiteM = kit.mat(0xf6f3ec), goldM = kit.mat(0xe2b23c, { metalness: 0.3, roughness: 0.4 });
  const woodM = kit.mat(0x8a5a30), terraM = kit.mat(0xb9573a), terraD = kit.mat(0x9c4730);
  const frontM = texM(ashT, 0.25, 0.25);
  const facCols = ['#e8c88e', '#efd9b0', '#e3b49a', '#f1e4c8', '#dcc07e', '#e9c3a8'];
  const facT = facCols.map((c, k) => facadeTex(c, 11 + k));
  const facM = facT.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  const stuccoM = facCols.map(c => kit.mat(new THREE.Color(c).getHex()));

  // ---------------- ground + city ----------------
  const gTex = speckTex('#cfc2a6', ['#b9ab8c', '#a99a7c', '#dccfb2', '#c2b496'], { n: 700, rmin: 3, rmax: 10, seed: 9 }); gTex.repeat.set(2400 / 16, 2400 / 16);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  const pT = paveTex([196, 184, 164], 5);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 10), texM(pT, 400 / 4, 10 / 4)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 22); road.receiveShadow = true; scene.add(road);
  const cityHouses = [];
  const roofGeo = new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4);
  {
    const r = rng(5), cell = 13;
    for (let x = -170; x < 170; x += cell) for (let z = -190; z < 150; z += cell) {
      const cx = x + cell / 2, cz = z + cell / 2;
      if (cx > -24 && cx < 24 && cz > -26 && cz < 18) continue; // hall
      if (cz > 15 && cz < 29) continue; // main road
      if (r() > 0.86) continue;
      const w = 7 + r() * 4, d = 7 + r() * 4, h = 7 + r() * 9, k = Math.floor(r() * 6);
      const g = new THREE.Group(); g.position.set(cx + (r() - 0.5) * 2, 0, cz + (r() - 0.5) * 2); g.rotation.y = (r() - 0.5) * 0.12; scene.add(g);
      const fm = texM(facT[k], Math.max(1, Math.round(w / 6)), 1);
      const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fm)); b.position.y = h / 2; g.add(b);
      const roof = shadowed(new THREE.Mesh(roofGeo, r() > 0.5 ? terraM : terraD)); roof.scale.set(w * 1.02, 2.4 + r(), d * 1.02); roof.position.y = h + roof.scale.y / 2; g.add(roof);
      g.userData = { h, home: g.position.clone(), rot: g.rotation.y, victim: null, fall: r() > 0.5 ? 1 : -1, w: Math.max(w, d) };
      cityHouses.push(g);
    }
  }
  const trees = []; { const r = rng(8); for (let k = 0; k < 40; k++) { const x = lerp(-120, 120, r()); trees.push(kit.tree(scene, [x, 0, k % 2 ? 16.5 : 28], 0.9 + r() * 0.5)); } }
  const robeCols = [0x7a2e2a, 0x2f4f7f, 0x3f6a4a, 0x5a3f6f, 0x8a6a3a, 0x303030];
  const robe = (p, col, h = 1.0, r1 = 0.42) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.26, r1, h, 8), kit.mat(col)); m.position.y = h / 2; m.castShadow = true; p.add(m); return m; };
  const walkers = kit.crowd(scene, 50, [-120, 19, 120, 25], 0, 41);
  walkers.forEach((p, k) => robe(p, robeCols[k % robeCols.length]));
  const carts = [0, 1, 2, 3].map(k => { const g = new THREE.Group(); scene.add(g); kit.box(g, [3, 1, 1.8], 0x8a5a30, [0, 0.8, 0]); kit.box(g, [2.4, 0.7, 1.5], [0xd9a43a, 0x3f8a5a, 0xb0342c, 0xe8e0d0][k], [0, 1.8, 0]); const wh = []; for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 10), kit.mat(0x5a4030)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.6, s * 1.0); g.add(w); wh.push(w); } const horse = kit.box(g, [2.0, 1.2, 0.7], 0x6a4a30, [2.8, 0.9, 0]); kit.box(g, [0.5, 0.9, 0.4], 0x6a4a30, [3.8, 1.8, 0]); g.userData.wh = wh; return g; });

  // ---------------- the hall shell ----------------
  const HX = 16, HZF = 13, HZB = -20, HH = 16;
  const hall = new THREE.Group(); scene.add(hall);
  const wallM = texM(ashT2, 1, 1);
  const wallBox = (w, h, d, x, z, rep) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), texM(ashT2, rep[0], rep[1])); m.position.set(x, h / 2, z); hall.add(shadowed(m)); return m; };
  const wallL = wallBox(1, HH, HZF - HZB + 1, -HX - 0.5, (HZF + HZB) / 2, [8, 4]);
  const wallR = wallBox(1, HH, HZF - HZB + 1, HX + 0.5, (HZF + HZB) / 2, [8, 4]);
  const wallF = wallBox(2 * HX + 2, HH, 1, 0, HZF + 0.5, [8, 4]);
  const wallB = wallBox(2 * HX + 2, HH, 1, 0, HZB - 0.5, [8, 4]);
  const pil = { F: new THREE.Group(), B: new THREE.Group(), L: new THREE.Group(), R: new THREE.Group() }; Object.values(pil).forEach(g => hall.add(g));
  for (let x = -HX + 2; x <= HX - 2; x += 4) { kit.box(pil.F, [1.0, HH - 0.6, 0.5], 0, [x, 0, HZF + 1.1], { material: stoneD }); kit.box(pil.B, [1.0, HH - 0.6, 0.5], 0, [x, 0, HZB - 1.1], { material: stoneD }); }
  for (let z = HZB + 2; z <= HZF - 2; z += 4) { kit.box(pil.L, [0.5, HH - 0.6, 1.0], 0, [-HX - 1.1, 0, z], { material: stoneD }); kit.box(pil.R, [0.5, HH - 0.6, 1.0], 0, [HX + 1.1, 0, z], { material: stoneD }); }
  for (let x = -HX + 4; x <= HX - 4; x += 4) if (Math.abs(x) > 3) kit.box(hall, [1.4, 2.4, 0.3], 0x3a2f2a, [x, 9.5, HZF + 1.05]);
  const door = kit.box(hall, [3.2, 4.8, 0.3], 0x4a3324, [0, 0, HZF + 1.05]);
  kit.box(hall, [4.2, 0.6, 0.5], 0xf1e8d4, [0, 4.8, HZF + 1.1]);
  // cornice on top of walls
  const corn = [];
  for (const [w, d, x, z] of [[2 * HX + 2.4, 1.4, 0, HZF + 0.5], [2 * HX + 2.4, 1.4, 0, HZB - 0.5], [1.4, HZF - HZB + 2.4, -HX - 0.5, (HZF + HZB) / 2], [1.4, HZF - HZB + 2.4, HX + 0.5, (HZF + HZB) / 2]]) corn.push(kit.box(hall, [w, 0.6, d], 0, [x, HH, z], { material: stoneD }));
  const orch = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, HZF - HZB), texM(pT, 2 * HX / 3, (HZF - HZB) / 3)); orch.rotation.x = -Math.PI / 2; orch.position.set(0, 0.03, (HZF + HZB) / 2); orch.receiveShadow = true; hall.add(orch);

  // ---------------- cavea: 13 half-oval wooden tiers ----------------
  const CZ = 0.6, NT = 13, RISE = 0.42, DEP = 0.42, A0 = 8.8, B0 = 5.2;
  const cavea = new THREE.Group(); hall.add(cavea);
  const tiers = [];
  const halfRing = (a1, b1, a2, b2) => {
    const s = new THREE.Shape(), n = 40;
    for (let k = 0; k <= n; k++) { const th = Math.PI * k / n; const x = a2 * Math.cos(th), y = b2 * Math.sin(th); k ? s.lineTo(x, y) : s.moveTo(x, y); }
    for (let k = n; k >= 0; k--) { const th = Math.PI * k / n; s.lineTo(a1 * Math.cos(th), b1 * Math.sin(th)); }
    return s;
  };
  for (let k = 0; k < NT; k++) {
    const a1 = A0 + k * DEP, b1 = B0 + k * DEP, h = (k + 1) * RISE;
    const geo = new THREE.ExtrudeGeometry(halfRing(a1, b1, a1 + DEP + 0.02, b1 + DEP + 0.02), { depth: h, bevelEnabled: false, curveSegments: 4 });
    geo.rotateX(Math.PI / 2); geo.translate(0, h, 0); // shape y -> +z (toward audience), extrude up
    const m = shadowed(new THREE.Mesh(geo, texM(seatT, 0.5, 0.5))); m.position.set(0, 0, CZ); cavea.add(m);
    tiers.push(m);
  }
  const TOPY = NT * RISE, AC = A0 + NT * DEP + 0.6, BC = B0 + NT * DEP + 0.6;
  // colonnade + statues around the top
  const colGeo = new THREE.CylinderGeometry(0.22, 0.26, 1, 12).translate(0, 0.5, 0);
  const statueParts = { body: new THREE.CylinderGeometry(0.2, 0.3, 1.15, 8).translate(0, 0.58, 0), head: new THREE.SphereGeometry(0.17, 10, 8), arm: new THREE.BoxGeometry(0.12, 0.6, 0.12) };
  const statue = (parent, [x, y, z], s = 1, rotY = 0, pose = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
    kit.box(g, [0.7, 0.35, 0.6], 0, [0, 0, 0], { material: stoneD });
    const b = shadowed(new THREE.Mesh(statueParts.body, whiteM)); b.position.y = 0.35; g.add(b);
    const h = shadowed(new THREE.Mesh(statueParts.head, whiteM)); h.position.y = 1.68; g.add(h);
    const a = shadowed(new THREE.Mesh(statueParts.arm, whiteM)); a.position.set(0.28, 1.35, 0.1); a.rotation.z = pose ? 2.3 : 0.4; g.add(a);
    return g;
  };
  const colonnade = new THREE.Group(); cavea.add(colonnade);
  const topStatues = [];
  { const n = 22; let prev = null;
    for (let k = 0; k <= n; k++) {
      const th = 0.04 + (Math.PI - 0.08) * k / n, x = AC * Math.cos(th), z = CZ + BC * Math.sin(th);
      const c = shadowed(new THREE.Mesh(colGeo, stoneM)); c.position.set(x, TOPY, z); c.scale.y = 3.6; colonnade.add(c);
      if (prev) { const mx = (x + prev[0]) / 2, mz = (z + prev[1]) / 2, len = Math.hypot(x - prev[0], z - prev[1]); const e = kit.box(colonnade, [len + 0.3, 0.6, 0.7], 0, [mx, TOPY + 3.6, mz], { material: stoneD }); e.rotation.y = -Math.atan2(z - prev[1], x - prev[0]); }
      if (k % 2 === 0) topStatues.push(statue(colonnade, [x, TOPY + 4.2, z], 0.9, Math.atan2(-x, -(z - CZ)), k % 4));
      prev = [x, z];
    }
    kit.box(colonnade, [2 * AC + 1, 0.3, 0.1], 0, [0, -10, 0]); }
  // back of the cavea: solid fill to the wall
  let caveaFill;
  { const s = new THREE.Shape(), ea = AC - 0.3, eb = BC - 0.3; s.moveTo(ea, 0); s.lineTo(HX, 0); s.lineTo(HX, HZF - CZ); s.lineTo(-HX, HZF - CZ); s.lineTo(-HX, 0); s.lineTo(-ea, 0);
    const n = 40; for (let k = n - 1; k >= 1; k--) { const th = Math.PI * k / n; s.lineTo(ea * Math.cos(th), eb * Math.sin(th)); } s.lineTo(ea, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: TOPY, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, TOPY, 0);
    caveaFill = shadowed(new THREE.Mesh(geo, texM(ashT2, 0.3, 0.3))); caveaFill.position.set(0, 0, CZ); cavea.add(caveaFill); }

  // ---------------- stage + scaenae frons ----------------
  const SH = 1.4, FZ = -6.6, FD = 0.6, FW = 25, FH = 13.2;
  const stageG = new THREE.Group(); hall.add(stageG);
  const stageBox = new THREE.Mesh(new THREE.BoxGeometry(FW + 4, SH, 6.6), [frontM, frontM, texM(plankT, 4, 1.2), frontM, frontM, frontM]);
  stageBox.position.set(0, SH / 2, -3.3); stageG.add(shadowed(stageBox));
  const roomFloor = kit.box(stageG, [2 * HX, SH - 0.05, -FZ + HZB * -1 - 0.0], 0, [0, 0, (FZ + HZB) / 2], { material: stoneD });
  roomFloor.scale.z = 1; roomFloor.geometry = new THREE.BoxGeometry(2 * HX, SH - 0.05, HZB - FZ < 0 ? FZ - HZB : 1); roomFloor.position.set(0, (SH - 0.05) / 2, (FZ + HZB) / 2);
  const OPEN = [ // x, width, height (rect part), arch?
    { x: 0, w: 4.8, h: 5.2, arch: true }, { x: -7, w: 2.1, h: 4.6 }, { x: 7, w: 2.1, h: 4.6 }, { x: -11, w: 1.6, h: 4.0 }, { x: 11, w: 1.6, h: 4.0 }];
  const frontShape = (holes) => {
    const s = new THREE.Shape(); s.moveTo(-FW / 2, 0); s.lineTo(FW / 2, 0); s.lineTo(FW / 2, FH); s.lineTo(-FW / 2, FH); s.lineTo(-FW / 2, 0);
    if (holes) for (const o of OPEN) {
      const p = new THREE.Path(), x0 = o.x - o.w / 2, x1 = o.x + o.w / 2;
      p.moveTo(x0, 0.001); p.lineTo(x1, 0.001); p.lineTo(x1, o.h);
      if (o.arch) p.absarc(o.x, o.h, o.w / 2, 0, Math.PI, false); else p.lineTo(x0, o.h);
      p.lineTo(x0, 0.001); s.holes.push(p);
    }
    return s;
  };
  const mkFrons = holes => { const g = new THREE.ExtrudeGeometry(frontShape(holes), { depth: FD, bevelEnabled: false, curveSegments: 12 }); const m = shadowed(new THREE.Mesh(g, frontM)); m.position.set(0, SH, FZ); stageG.add(m); return m; };
  const frons = mkFrons(true), fronsSolid = mkFrons(false);
  const fronsDeco = new THREE.Group(); stageG.add(fronsDeco);
  const FF = FZ + FD; // front face z
  // entablatures
  for (const [y, h, d] of [[SH + 6.2, 0.8, 0.9], [SH + 10.6, 0.7, 0.8], [SH + FH - 0.2, 0.6, 1.0]]) kit.box(fronsDeco, [FW + 0.6, h, d], 0, [0, y, FF + d / 2 - 0.2], { material: stoneD });
  kit.box(fronsDeco, [FW, 0.5, 0.6], 0, [0, SH, FF + 0.1], { material: stoneD });
  const colXs = [3.3, 5.3, 8.7, 9.9, 12.2];
  const fCols = [];
  for (const s of [-1, 1]) for (const cx of colXs) {
    const x = s * cx;
    const c1 = shadowed(new THREE.Mesh(colGeo, stoneM)); c1.position.set(x, SH + 0.5, FF + 0.45); c1.scale.set(1.25, 5.7, 1.25); fronsDeco.add(c1); fCols.push(c1);
    kit.box(fronsDeco, [0.75, 0.5, 0.75], 0, [x, SH, FF + 0.45], { material: stoneD });
    const c2 = shadowed(new THREE.Mesh(colGeo, stoneM)); c2.position.set(x, SH + 6.6, FF + 0.4); c2.scale.set(1.0, 4.0, 1.0); fronsDeco.add(c2); fCols.push(c2);
  }
  const fStatues = [];
  for (const s of [-1, 1]) {
    for (const x of [4.3, 11.1]) fStatues.push(statue(fronsDeco, [s * x, SH + 6.6 + 0.1, FF + 0.35], 1.15, 0, (x > 5) ? 1 : 0));
    for (const x of [7.0, 9.3]) fStatues.push(statue(fronsDeco, [s * x, SH + (x > 8 ? 5.0 : 5.2) - (x > 8 ? 4.6 : 0), FF + 0.4], x > 8 ? 1.1 : 0.0001, 0, 0));
    for (const x of [1.4, 4.3, 7.0, 11.1]) fStatues.push(statue(fronsDeco, [s * x, SH + 11.0, FF + 0.4], 0.95, 0, x > 6 ? 1 : 0));
    fStatues.push(statue(fronsDeco, [s * 4.3, SH + 1.2, FF + 0.4], 1.25, 0, 1));
  }
  // relief panels above side doors
  for (const s of [-1, 1]) for (const x of [7, 11]) kit.box(fronsDeco, [x > 10 ? 1.6 : 2.4, 1.0, 0.15], 0, [s * x, SH + (x > 10 ? 4.6 : 5.0), FF + 0.05], { material: stoneD });
  // arch keystone + inscription band
  kit.box(fronsDeco, [0.8, 1.0, 0.3], 0, [0, SH + 7.6, FF + 0.1], { material: stoneD });
  kit.box(fronsDeco, [9, 0.9, 0.2], 0x8a7a5a, [0, SH + 12.0, FF + 0.4]);

  // ---------------- the seven perspective streets ----------------
  const STREETS = [
    { x: 0, z: FZ, phi: 0, L: 12, w: 4.0, sides: [-1, 1], gap: 2.2, depth: 1.0 },
    { x: -1.6, z: FZ - 0.2, phi: -0.6, L: 9, w: 2.2, sides: [-1], gap: 0.6, depth: 1.6 },
    { x: 1.6, z: FZ - 0.2, phi: 0.6, L: 9, w: 2.2, sides: [1], gap: 0.6, depth: 1.6 },
    { x: -7, z: FZ, phi: -0.15, L: 8, w: 2.1, sides: [-1, 1], gap: 0.3, depth: 1.4 },
    { x: 7, z: FZ, phi: 0.15, L: 8, w: 2.1, sides: [-1, 1], gap: 0.3, depth: 1.4 },
    { x: -11, z: FZ, phi: -0.3, L: 6, w: 1.6, sides: [-1, 1], gap: 0.3, depth: 1.2 },
    { x: 11, z: FZ, phi: 0.3, L: 6, w: 1.6, sides: [-1, 1], gap: 0.3, depth: 1.2 },
  ];
  const NH = 9, H0 = 8.2, KEND = 0.2, REAL = 9;
  const streetG = new THREE.Group(); hall.add(streetG);
  const floorM = texM(pT, 1, 6);
  const lampM = kit.mat(0xffd27a, { emissive: 0xffb040, emissiveIntensity: 0, unique: true });
  const lampGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const houseGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const corniceGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const streets = STREETS.map((st, si) => {
    const g = new THREE.Group(); g.position.set(st.x, SH, st.z); g.rotation.y = -st.phi; streetG.add(g);
    st.g = g; st.LR = st.L * REAL; st.rise = 1.8 * st.L / 12;
    const floor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 1).translate(0, -0.06, -0.5), floorM)); g.add(floor); st.floor = floor;
    st.houses = [];
    for (const side of st.sides) for (let i = 0; i < NH; i++) {
      const k = (si * 7 + i * 3 + (side > 0 ? 2 : 0)) % 6;
      const mats = [stuccoM[k], stuccoM[k], stuccoM[k], stuccoM[k], stuccoM[k], stuccoM[k]];
      mats[side > 0 ? 1 : 0] = facM[k];
      const hg = new THREE.Group(); g.add(hg);
      const body = shadowed(new THREE.Mesh(houseGeo, mats)); hg.add(body);
      const corn = shadowed(new THREE.Mesh(corniceGeo, stoneM)); hg.add(corn);
      const lamp = new THREE.Mesh(lampGeo, lampM); lamp.visible = false; hg.add(lamp);
      st.houses.push({ hg, body, corn, lamp, side, i });
    }
    // little arch gate at the far end
    const term = new THREE.Group(); g.add(term);
    kit.box(term, [1, 1, 0.3], 0, [0, 0, 0], { material: stoneM });
    const tA = kit.box(term, [0.36, 0.62, 0.32], 0x5a7aa0, [0, 0, 0.02]);
    st.term = term;
    return st;
  });
  // per-street geometry at morph m (0 = real long streets, 1 = forced perspective) and growth g (0..1 of real length)
  const fmap = a => 1 - Math.pow(1 - a, 1.45);
  function layoutStreet(st, m, grow = 1, opts = {}) {
    const sOf = (a) => lerp(st.gap + a * (st.LR - st.gap), st.gap + (st.L - st.gap) * fmap(a), m);
    const kOf = (a) => lerp(1, 1 - (1 - KEND) * fmap(a), m);
    const total = sOf(1), endS = Math.min(total, lerp(st.LR * grow, total, m));
    const yAt = s => m * st.rise * s / st.L;
    const tilt = Math.atan2(m * st.rise, st.L);
    st.floor.scale.set(st.w + 0.2, 1, Math.max(0.01, endS / Math.cos(tilt)));
    st.floor.rotation.x = tilt; st.floor.position.set(0, 0, 0);
    for (const h of st.houses) {
      const a0 = h.i / NH, a1 = (h.i + 1) / NH;
      const s0 = sOf(a0), s1 = sOf(a1), k = kOf((a0 + a1) / 2);
      const hw = st.w / 2 * lerp(1, 1 - 0.6 * fmap((a0 + a1) / 2), m);
      const dep = st.depth * lerp(1.8, k, m);
      const len = s1 - s0, y = yAt(s0), hgt = H0 * k * (st.L === 12 ? 1 : 0.85);
      const vis = s1 <= endS + 0.01 && !(opts.hideSide && h.side === opts.hideSide);
      const pop = grow < 1 && m < 0.01 ? clamp((endS - s1) / 6 + 0.15) : 1;
      h.hg.visible = vis;
      h.hg.position.set(h.side * (hw + dep / 2), y, -s0 - len / 2);
      h.body.scale.set(dep, Math.max(0.01, hgt * pop), len * 0.98); h.body.position.z = 0;
      h.corn.scale.set(dep * 1.08, 0.18 * Math.max(0.4, k), len * 1.0); h.corn.position.y = hgt * pop;
      h.lamp.position.set(-h.side * (dep / 2 + 0.12), hgt * 0.55, len * 0.45); h.lamp.scale.setScalar(Math.max(0.35, k));
      h.k = k; h.hgt = hgt; h.hw = hw; h.y = y; h.s0 = s0; h.s1 = s1;
    }
    const tk = KEND * m + (1 - m);
    st.term.visible = endS >= total - 0.01;
    st.term.position.set(0, yAt(total), -total - 0.1);
    st.term.scale.set(st.w * lerp(1, 0.4, m) + 0.4, H0 * tk * 0.9, 1);
    st.endS = endS; st.total = total; st.m = m;
  }
  // world point on a street at distance s, lateral x, height above street floor
  const streetPt = (st, s, lx = 0, up = 0) => { const p = V3(lx, (st.m ?? 1) * st.rise * s / st.L + up, -s); st.g.updateMatrixWorld(); return st.g.localToWorld(p); };
  const C = streets[0];

  // forced-perspective guide lines (S8): floor line and roof line on the central street's right side, meeting at the far end
  const guideM = kit.mat(0xff6b3d, { emissive: 0xff4a1a, emissiveIntensity: 0.6 });
  const guides = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.09, 0, { material: guideM }));

  // arrows through the openings (S3)
  const arrowM = kit.mat(0xffcf4a, { emissive: 0xffa020, emissiveIntensity: 0.5 });
  const arrows = streets.map(st => { const g = new THREE.Group(); st.g.add(g); const r = kit.rod(g, [0, 0.6, 0], [0, 0.6, -5.5], 0.14, 0, { material: arrowM }); const head = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 10), arrowM); head.rotation.x = -Math.PI / 2; head.position.set(0, 0.6, -5.5); g.add(head); g.userData = { r, head }; g.visible = false; return g; });

  // ---------------- naive extras: back wall slam, coins ----------------
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2 * HX, HH, 0.8), texM(ashT2, 8, 4)); backWall.position.set(0, HH / 2, FZ - 12.4); hall.add(shadowed(backWall));
  const coinGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.26, 14);
  const coins = inst(scene, coinGeo, goldM, 120);
  const coinP = []; { const r = rng(77); for (let s = 0; s < 8; s++) { const x = 18 + (s % 4) * 2.1, z = -15.5 + Math.floor(s / 4) * 2.1; for (let k = 0; k < 15; k++) coinP.push([x + (r() - 0.5) * 0.1, k * 0.27 + 0.13, z + (r() - 0.5) * 0.1, s * 0.12 + k * 0.05]); } }

  // ---------------- people ----------------
  // scholars at the door (S1)
  const scholars = [0, 1, 2, 3, 4, 5].map(k => { const p = kit.person(scene, [lerp(-4, 4, k / 5), 0, HZF + 4 + (k % 2) * 1.2], 1); robe(p, robeCols[k], 1.25, 0.5); const sc = kit.box(p, [0.12, 0.12, 0.6], 0xf1e6c8, [0.3, 1.0, 0.2]); return p; });
  // audience in the tiers (hook, S14, end)
  const audience = []; { const r = rng(15); for (let k = 0; k < NT; k += 1) { const a = A0 + k * DEP + DEP * 0.55, b = B0 + k * DEP + DEP * 0.55; const n = 8 + k; for (let j = 0; j < n; j++) { if (r() > 0.85) continue; const th = 0.08 + (Math.PI - 0.16) * (j + r() * 0.5) / n; const p = kit.person(cavea, [a * Math.cos(th), (k + 1) * RISE - 0.45, CZ + b * Math.sin(th)], 0.95); robe(p, robeCols[(k + j) % robeCols.length], 0.9, 0.38); p.rotation.y = Math.atan2(-Math.cos(th), -Math.sin(th)); p.userData.ph = r() * 6; audience.push(p); } } }
  // actors on stage (S12, S14)
  const actorCols = [0xb0342c, 0xd9a43a, 0x2f5f9f, 0xe9e1cf, 0x3f8a5a];
  const actors = actorCols.map((c, k) => { const p = kit.person(stageG, [lerp(-6, 6, k / 4), SH, -1.6 - (k % 2) * 0.8], 1.05); robe(p, c, 1.3, 0.55); const mask = kit.box(p, [0.34, 0.3, 0.1], 0xf6f0de, [0, 1.5, 0.2]); p.userData.x0 = p.position.x; return p; });
  // the walker who becomes a giant (S10)
  const walker = kit.person(scene, [0, 0, 0], 1.0); robe(walker, 0xb0342c, 1.3, 0.55);
  // drafting table (S4)
  const desk = new THREE.Group(); desk.position.set(0, SH, -2.5); hall.add(desk);
  kit.box(desk, [3.2, 0.12, 2.0], 0, [0, 1.0, 0], { material: woodM });
  for (const [x, z] of [[1.4, 0.8], [-1.4, 0.8], [1.4, -0.8], [-1.4, -0.8]]) kit.box(desk, [0.12, 1.0, 0.12], 0, [x, 0, z], { material: woodM });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshStandardMaterial({ map: planTex(), roughness: 0.9 })); plan.rotation.x = -Math.PI / 2; plan.position.set(0, 1.13, 0); plan.receiveShadow = true; desk.add(plan);
  const palladio = kit.person(desk, [-2.2, 0, 0.2], 1.05); robe(palladio, 0x2a2a2a, 1.3, 0.55); kit.box(palladio, [0.5, 0.12, 0.5], 0x2a2a2a, [0, 1.72, 0]);
  const scamozzi = kit.person(desk, [2.2, 0, 0.2], 1.0); robe(scamozzi, 0x7a2e2a, 1.3, 0.5);
  const compass = new THREE.Group(); desk.add(compass);
  kit.rod(compass, [0, 0, 0], [-0.18, -0.7, 0], 0.03, 0x444444); kit.rod(compass, [0, 0, 0], [0.18, -0.7, 0], 0.03, 0x444444);
  const quill = kit.rod(desk, [0, 0, 0], [0, 0.5, 0], 0.03, 0xf6f6f6);

  // ---------------- wooden frame behind a swinging facade (S13) ----------------
  const FH_ = C.houses.find(h => h.side === 1 && h.i === 0);
  const frame = new THREE.Group(); scene.add(frame); frame.visible = false;
  const panelPivot = new THREE.Group(); scene.add(panelPivot); panelPivot.visible = false;
  const panel = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 1), facM[2])); panelPivot.add(panel);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const gusLegs = gus.children.filter(c => c.geometry && c.geometry.parameters && c.geometry.parameters.radiusTop === 0.04);
  gusLegs.forEach(l => { l.userData.y0 = l.position.y; });

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Y = '#ffe08a';
  const Lb = {
    hook: lab('A CITY ON STAGE?', { color: Y }), y1580: lab('1580', { color: Y }),
    o5: lab('5 OPENINGS', { color: Y }), s7: lab('7 STREETS'),
    pal: lab('PALLADIO'), sca: lab('SCAMOZZI TAKES OVER', { color: Y }),
    real: lab('REAL STREETS'), m100: lab('100+ M LONG', { color: '#ff9a7a' }),
    m12: lab('ONLY ~12 M', { color: Y }), cost: lab('COSTS A FORTUNE', { color: '#ff9a7a' }),
    fake: lab('FORCED PERSPECTIVE', { color: Y }), up: lab('FLOOR RISES ↑'), down: lab('ROOFS DROP ↓'),
    looks: lab('LOOKS: 100+ M', { color: Y }), is12: lab('REALLY: 12 M'),
    giant: lab('GIANT!', { color: '#ff9a7a' }),
    front: lab('ACT OUT FRONT', { color: Y }),
    wood: lab('WOOD + STUCCO', { color: '#ffd9a8' }), lamps: lab('HIDDEN LAMPS', { color: Y }),
    y1585: lab('1585', { color: Y }), oed: lab('OEDIPUS'),
    never: lab('NEVER TAKEN DOWN', { color: Y }), oldest: lab('OLDEST SURVIVING STAGE SET'),
    title: lab('TEATRO OLIMPICO'), sub: lab('Vicenza, Italy'),
  };
  const B = { roar: kit.bubble(scene, "I'm HUGE!", [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const hookT = wt(/city/i, 0, 2.2);
  const y1580T = wt(/1580|fifteen|eighty/i, 1, 0.6);
  const romT = wt(/romans/i, 2, 1.0), wallT = wt(/wall/i, 2, 3.5);
  const fiveT = wt(/five|^5/i, 3, 0.6), sevenT = wt(/seven|^7/i, 3, 2.8);
  const palT = wt(/palladio/i, 4, 0.8), scaT = wt(/scamozzi/i, 4, 3.6);
  const realT = wt(/real/i, 5, 1.5);
  const hundT = wt(/hundred/i, 6, 2.0), neighT = wt(/neighbo/i, 6, 3.4);
  const twelveT = wt(/twelve|^12/i, 7, 1.5), costT = wt(/fortune/i, 7, 3.6);
  const fakeT = wt(/fake/i, 8, 1.0), tiltT = wt(/tilting/i, 8, 2.0), roofT = wt(/rooftops/i, 8, 3.4);
  const shrinkT = wt(/shrinks/i, 9, 0.6), avT = wt(/avenue/i, 9, 2.8);
  const giantT = wt(/giants/i, 10, 2.0);
  const monT = wt(/city/i, 11, 3.4), towT = wt(/suddenly/i, 11, 2.2);
  const frontT = wt(/front/i, 12, 1.4);
  const woodT = wt(/wood/i, 13, 1.4), lampT = wt(/lamps/i, 13, 3.6);
  const y1585T = wt(/1585|fifteen|eighty/i, 14, 1.8), oedT = wt(/oedipus/i, 14, 3.2);
  const neverT = wt(/took|nobody/i, 15, 1.6), oldT = wt(/oldest/i, 15, 3.6);

  // squash timing
  const sqA = T0(8) + 0.25, sqB = Math.min(tiltT + 0.2, T0(8) + 0.5 * D(8));

  // ---------------- update ----------------
  on(t => {
    const gold = prog(t, T0(16) - 0.3, 1.4);
    setGolden(gold);
    // dusk for lamps (S13 second half) + time-lapse flicker (S15)
    const dusk = t >= lampT - 0.4 && t < T0(14) ? prog(t, lampT - 0.4, 0.6) : 0;
    const tl = t >= T0(15) && t < T0(16) ? 0.5 + 0.5 * Math.sin((t - T0(15)) * 9) : 0;
    const sa = t >= T0(15) && t < T0(16) ? (t - T0(15)) * 9 : 0;
    sun.position.set(120 + 120 * gold + (sa ? Math.cos(sa) * 140 : 0), 200 - 140 * gold - (sa ? Math.abs(Math.sin(sa)) * 0 : 0), 140 + (sa ? Math.sin(sa) * 140 : 0));
    sun.intensity = 2.6 * (1 - 0.75 * dusk) * (1 - 0.55 * tl);
    hemi.intensity = (1.5 - 0.5 * gold) * (1 - 0.6 * dusk) * (1 - 0.45 * tl);
    lampM.emissiveIntensity = dusk * (1.6 + 0.2 * Math.sin(t * 13));

    // construction phases
    const built = t < T0(1) || t >= T0(2);
    const tierK = k => (t >= T0(2) && t < T0(3)) ? prog(t, T0(2) + 0.1 + k * 0.12, 0.45, ease.out) : (t < T0(1) || t >= T0(3) ? 1 : 0);
    tiers.forEach((m, k) => { const s = tierK(k); m.visible = s > 0.01; m.scale.y = Math.max(0.01, s); });
    const colK = (t >= T0(2) && t < T0(3)) ? prog(t, T0(2) + 1.6, 0.6, ease.out) : (built ? 1 : 0);
    colonnade.visible = colK > 0.01; caveaFill.visible = t < T0(1) || t >= T0(2); colonnade.scale.y = Math.max(0.01, colK);
    const fK = (t >= T0(2) && t < T0(3)) ? prog(t, wallT - 0.6, 0.9, ease.out) : (built ? 1 : 0);
    stageG.visible = built; frons.scale.y = fronsSolid.scale.y = Math.max(0.01, fK);
    fronsDeco.visible = fK > 0.6;
    fCols.forEach((c, k) => { const s = (t >= T0(2) && t < T0(3)) ? pk(t, wallT + 0.1 + (k % 10) * 0.07, 0.4) : 1; c.visible = s > 0.01 && fronsDeco.visible; c.scale.x = c.scale.z = (k % 2 ? 1.0 : 1.25) * Math.max(0.01, s); });
    fStatues.forEach((s, k) => { const v = (t >= T0(2) && t < T0(3)) ? pk(t, wallT + 0.6 + k * 0.08, 0.4) : 1; s.visible = v > 0.01 && fronsDeco.visible; s.userData.base ??= s.scale.x; s.scale.setScalar(s.userData.base * Math.max(0.01, v)); });
    // openings: solid wall until "five"
    const holes = t < T0(2) || t >= fiveT - 0.1 || t >= T0(4);
    frons.visible = built && holes; fronsSolid.visible = built && !holes;
    // arrows
    arrows.forEach((a, k) => { const on_ = t >= T0(3) && t < T0(4); a.visible = on_ && t >= sevenT - 0.5; if (a.visible) { const g = prog(t, sevenT - 0.5 + k * 0.1, 0.5, ease.out); kit.growRod(a.userData.r, g); a.userData.head.position.z = -5.5 * g; a.userData.head.visible = g > 0.05; } });

    // streets: phases
    const sOn = t < T0(1) || t >= T0(5);
    streetG.visible = sOn;
    let m = 1, grow = 1;
    if (t >= T0(5) && t < T0(8)) { m = 0; grow = t < T0(6) ? lerp(0.02, 0.35, prog(t, T0(5) + 0.2, D(5) - 0.2, ease.inOut)) : lerp(0.35, 1, prog(t, T0(6), D(6) * 0.8, ease.inOut)); }
    if (t >= T0(8) && t < T0(9)) { m = prog(t, sqA, sqB - sqA, ease.inOut); }
    const cut8 = t >= sqB && t < T0(9);
    streets.forEach((st, si) => {
      layoutStreet(st, m, grow, cut8 && si === 0 ? { hideSide: -1 } : {});
      st.g.visible = !(cut8 && si !== 0 && si !== 2 && si !== 4 && si !== 6);
    });
    // hall walls around the stage room hidden while streets are long; left wall cut away for the side view
    const longSt = t >= T0(5) && t < T0(8) + 0.5;
    wallB.visible = !(t >= T0(5) && t < T0(9));
    backWall.visible = t >= T0(7) && t < T0(9);
    const slam = t >= T0(7) && t < T0(8) ? prog(t, twelveT - 0.5, 0.45, ease.in) : 1;
    backWall.position.y = HH / 2 + 30 * (1 - slam);
    wallL.visible = !(longSt || cut8);
    wallR.visible = !longSt;
    pil.L.visible = wallL.visible; pil.R.visible = wallR.visible; pil.B.visible = wallB.visible; corn[1].visible = wallB.visible; corn[2].visible = wallL.visible; corn[3].visible = wallR.visible;
    // neighbours ploughed by the long streets (S6), back up from S8
    cityHouses.forEach(h => {
      const U = h.userData; if (!U.victim) return;
      let f = 0;
      if (t >= T0(5) && t < T0(8)) { const front = grow * U.victim.st.LR; f = clamp((front - U.victim.s + 4) / 5); }
      if (t >= T0(8) && t < T0(9)) f = 1 - prog(t, sqA + 0.3, 1.0, ease.out);
      h.visible = f < 0.999;
      h.rotation.set(0, U.rot, 0); h.rotation.z = U.fall * f * 1.4; h.position.y = -U.h * 0.5 * f * f;
    });
    coins.visible = t >= T0(7) && t < T0(8);
    if (coins.visible) { coinP.forEach(([x, y, z, d], i) => { const k = prog(t, costT - 0.9 + d * 0.4, 0.25, ease.out); dm.position.set(x, y + 6 * (1 - k), z); dm.scale.setScalar(Math.max(0.001, k)); dm.rotation.set(0, 0, 0); dm.updateMatrix(); coins.setMatrixAt(i, dm.matrix); }); coins.instanceMatrix.needsUpdate = true; }
    // guides (S8 second half): along the right-side houses of the central street (floor line, roof line)
    const gk = cut8 ? prog(t, sqB, 0.7, ease.out) : 0;
    guides.forEach((g, k) => {
      g.visible = gk > 0.01; if (!g.visible) return;
      const hs = C.houses.filter(h => h.side === 1), h0 = hs[0], hn = hs[hs.length - 1];
      const lx = C.w / 2 * 0.98;
      const a = k ? streetPt(C, h0.s0, lx + 0.05, h0.hgt + 0.15) : streetPt(C, h0.s0, lx + 0.05, 0.08);
      const b = k ? streetPt(C, C.total, 0.6, hn.hgt * 0.95) : streetPt(C, C.total, 0.6, 0.08);
      g.position.copy(a); g.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); g.userData.len = a.distanceTo(b); kit.growRod(g, gk);
    });
    // S9: houses pulse smaller one by one
    if (t >= T0(9) && t < T0(10)) C.houses.forEach(h => { const p = pk(t, shrinkT + h.i * 0.16, 0.35); const s = 1 + 0.25 * Math.sin(Math.min(1, p) * Math.PI); h.body.scale.y *= s; });

    // street life on the main road
    walkers.forEach((p, k) => { const v = k % 2 ? 1.3 : -1.1; p.position.x = -120 + ((((k * 13.7 + v * t) % 240) + 240) % 240); p.rotation.y = v > 0 ? Math.PI / 2 : -Math.PI / 2; p.position.y = Math.abs(Math.sin(t * 6 + k)) * 0.06; });
    carts.forEach((c, k) => { const x = -130 + ((k * 70 + t * 3.2) % 260); c.position.set(x, 0, 20 + (k % 2) * 3.5); c.userData.wh.forEach(w => (w.rotation.y = t * 3)); });
    scholars.forEach((p, k) => { p.visible = t >= T0(1) && t < T0(2); p.rotation.y = Math.PI + Math.sin(t * 1.5 + k) * 0.5; p.position.y = Math.abs(Math.sin(t * 4 + k * 1.3)) * 0.08; });
    // audience
    const audOn = t < T0(1) || (t >= T0(14) && t < T0(15)) || t >= T0(16);
    audience.forEach((p, k) => { const s = t >= T0(14) && t < T0(15) ? pk(t, T0(14) + 0.1 + (k % 40) * 0.03, 0.3) : 1; p.visible = audOn && s > 0.01; p.scale.setScalar(0.95 * Math.max(0.01, s)); p.position.y = p.position.y; p.rotation.z = Math.sin(t * 3 + p.userData.ph) * 0.04; });
    // actors
    const actOn = (t >= T0(12) && t < T0(13)) || (t >= T0(14) && t < T0(15)) || t < T0(1);
    actors.forEach((p, k) => { p.visible = actOn; const sw = t >= T0(12) && t < T0(13) ? pk(t, T0(12) + 0.2 + k * 0.12, 0.4) : 1; p.scale.setScalar(1.05 * Math.max(0.01, sw)); p.position.x = p.userData.x0 + Math.sin(t * 1.3 + k) * 0.4; p.rotation.y = Math.sin(t * 2 + k) * 0.6; });
    // walker into the street (S9-S10)
    walker.visible = t >= T0(9) + 0.5 && t < T0(11);
    if (walker.visible) { const f = prog(t, T0(9) + 0.8, T0(11) - T0(9) - 1.2, ease.inOut); const s = lerp(0.6, C.total - 0.7, f); walker.position.copy(streetPt(C, s, 0, 0)); walker.rotation.y = Math.PI; walker.position.y += Math.abs(Math.sin(t * 7)) * 0.06; }
    // desk scene (S4)
    desk.visible = t >= T0(4) && t < T0(5);
    if (desk.visible) {
      const pass = prog(t, scaT - 1.2, 1.2, ease.inOut);
      compass.position.set(lerp(-1.4, 1.4, pass), 1.85 + Math.sin(pass * Math.PI) * 0.7, 0.2);
      compass.rotation.z = Math.sin(t * 5) * 0.2 * (1 - pass) + pass * 0.3;
      const fade = prog(t, scaT - 1.5, 1.0); palladio.scale.setScalar(1.05 * Math.max(0.01, 1 - fade)); palladio.visible = fade < 0.99;
      palladio.rotation.y = Math.sin(t * 2) * 0.3;
      scamozzi.rotation.y = -0.3 + Math.sin(t * 3) * 0.2 * pass;
      quill.position.set(lerp(-0.6, 0.8, (t - T0(4)) / D(4)) + Math.sin(t * 9) * 0.15, 1.15, Math.cos(t * 7) * 0.2); quill.rotation.z = 0.5;
    }
    // facade swing + wooden frame (S13)
    const swingOn = t >= T0(13) && t < T0(14);
    frame.visible = panelPivot.visible = swingOn;
    if (FH_) { FH_.body.visible = !swingOn; FH_.corn.visible = true; }
    if (swingOn && FH_) {
      const h = FH_, st = C;
      const len = h.s1 - h.s0, dep = st.depth * h.k;
      // frame drawn in street local coords
      if (!frame.userData.built) {
        frame.userData.built = true;
        const fm = kit.mat(0xc08a4a);
        const N = 5; for (let k = 0; k <= N; k++) kit.box(frame, [0.2, 1, 0.07], 0, [0, 0, -0.5 + k / N], { material: fm }).userData.stud = true;
        for (const y of [0, 0.33, 0.66, 0.97]) kit.box(frame, [0.2, 0.03, 1], 0, [0, y, 0], { material: fm });
        const br = kit.box(frame, [0.08, 1.3, 0.08], 0, [0, -0.1, 0], { material: fm }); br.rotation.x = 0.8;
      }
      st.g.updateMatrixWorld();
      const base = st.g.localToWorld(V3(h.side * (h.hw + 0.25), h.y, h.hg.position.z));
      frame.position.copy(base); frame.rotation.set(0, -st.phi, 0); frame.scale.set(1, h.hgt, len);
      const sw = prog(t, woodT - 0.9, 0.8, ease.out);
      const hinge = st.g.localToWorld(V3(h.side * h.hw, h.y, -h.s1));
      panelPivot.position.copy(hinge); panelPivot.rotation.set(0, -st.phi - h.side * sw * 1.3, 0);
      panel.scale.set(1, h.hgt, len); panel.position.set(0, h.hgt / 2, len / 2);
    }
    // lamps visible from the lamp beat on
    const lampsOn = t >= lampT - 0.5 && t < T0(14);
    streets.forEach(st => st.houses.forEach(h => { h.lamp.visible = lampsOn; }));

    // ---------------- Gus ----------------
    let gOn = false; gus.rotation.set(0, 0, 0);
    gusLegs.forEach(l => { l.position.y = l.userData.y0; });
    if (t >= T0(11) && t < T0(12)) {
      gOn = true; gus.scale.setScalar(2.0);
      const f = prog(t, T0(11) + 0.3, towT - T0(11) - 0.1, ease.inOut);
      const s = lerp(0.6, C.total - 1.3, f);
      const p = streetPt(C, s, 0, 0); gus.position.copy(p);
      const walking = f > 0 && f < 1;
      gus.rotation.y = walking ? Math.PI / 2 : Math.PI / 2 + Math.PI * prog(t, towT, 0.5); // walk away (-z), then turn to face the audience
      const st_ = (t * 3.2) % 1;
      gusLegs.forEach((l, j) => { l.position.y = l.userData.y0 + (walking && (Math.floor(t * 6.4) + j) % 2 === 0 ? 0.12 : 0); });
      gus.position.y += walking ? Math.abs(Math.sin(t * 6.4 * Math.PI / 2)) * 0.08 : 0;
      gus.rotation.z = walking ? Math.sin(t * 6.4) * 0.12 : 0;
      const roar = t > monT - 0.3;
      gus.userData.flap(t * 0.35, roar);
      if (roar) gus.rotation.z = -0.25;
    }
    if (t >= T0(17)) {
      gOn = true; gus.scale.setScalar(GS);
      const k = prog(t, T0(17), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-1.6, 0, k), GP.y + lerp(2.2, 0, k) * 1, GP.z + lerp(-1.0, 0, k));
      const ac = lerp(FIN_A0, FIN_A1, clamp((t - T0(17)) / (timing.duration - T0(17)))); gus.rotation.set(0, ac - 0.45 + Math.sin(t * 2.1) * 0.08 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(17) + 1.2 && ((t - T0(17) - 1.2) % 1.4) < 0.4;
      gus.userData.flap(t, k < 0.98 || burst);
      gusLegs.forEach((l, j) => { l.position.y = l.userData.y0 + (k >= 1 && Math.floor(t * 3) % 2 === j ? 0.06 : 0); });
    }
    gus.visible = gOn;
  });
  // victims: city houses on the long-street paths
  { const tmp = new THREE.Vector3();
    streets.forEach(st => { layoutStreet(st, 0, 1); st.g.updateMatrixWorld(); });
    cityHouses.forEach(h => { for (const st of streets) { tmp.copy(h.position); st.g.worldToLocal(tmp); const s = -tmp.z; if (s > 14 && s < st.LR + 4 && Math.abs(tmp.x) < st.w / 2 + st.depth * 1.8 + h.userData.w / 2) { if (!h.userData.victim || s < h.userData.victim.s) h.userData.victim = { st, s }; } } }); }

  // ---------------- finale Gus spot ----------------
  const GS = 0.56, GP = V3(1.6, SH, -1.0);
  const FIN_A0 = 0.95, FIN_A1 = -0.05, FIN_E = 0.1;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.6; return Math.atan2(-Math.cos(a), Math.sin(a)); })();

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a * 1.78); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const camXY = (p, cam) => { const v = p.clone().applyMatrix4(cam.matrixWorldInverse), th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); return [v.x / (-v.z * th), v.y / (-v.z * th)]; };
  const post = (t, cam) => {
    const TOP = 1.05, T2 = 0.63;
    shown(Lb.hook, t, hookT - 0.2, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.y1580, t, y1580T - 0.1, T0(2), 0, TOP, 0.12, cam);
    shown(Lb.o5, t, fiveT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.s7, t, sevenT - 0.1, T0(4), 0, T2, 0.1, cam);
    shown(Lb.pal, t, palT - 0.1, scaT - 0.2, 0, TOP, 0.1, cam);
    shown(Lb.sca, t, scaT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.real, t, realT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.m100, t, hundT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.m12, t, twelveT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.cost, t, costT - 0.1, T0(8), 0, T2, 0.1, cam);
    shown(Lb.fake, t, fakeT - 0.1, sqB, 0, TOP, 0.1, cam);
    shown(Lb.up, t, sqB + 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.down, t, roofT - 0.1 > sqB + 0.3 ? roofT - 0.1 : sqB + 0.5, T0(9), 0, T2, 0.1, cam);
    shown(Lb.looks, t, avT - 0.3, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.is12, t, avT + 0.2, T0(10), 0, T2, 0.1, cam);
    shown(Lb.giant, t, giantT - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.front, t, frontT - 0.1, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.wood, t, woodT - 0.1, lampT - 0.3, 0, TOP, 0.1, cam);
    shown(Lb.lamps, t, lampT - 0.2, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.y1585, t, y1585T - 0.1, T0(15), 0, TOP, 0.12, cam);
    shown(Lb.oed, t, oedT - 0.1, T0(15), 0, T2, 0.1, cam);
    shown(Lb.never, t, neverT - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.oldest, t, oldT - 0.1, T0(16), 0, T2, 0.08, cam);
    shown(Lb.title, t, T0(16) + 0.4, T0(17), 0, 1.22, 0.1, cam);
    shown(Lb.sub, t, T0(16) + 0.9, T0(17), 0, 0.8, 0.075, cam);
    if (t >= monT - 0.3 && t < T0(12)) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.4, 0)); const [hx, hy] = camXY(hd, cam);
      screenPlace(B.roar, cam, clamp(hx + 0.08, -0.75, 0.2), clamp(hy + 0.25, 0.4, 1.2), fit(B.roar, 0.14), pk(t, monT - 0.3));
    } else B.roar.visible = false;
    if (t >= T0(17) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      const [hx, hy] = camXY(hd, cam), [bx] = camXY(bk, cam);
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy - 0.05, -0.55), 0.13, pk(t, T0(17) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => { const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const lin = (p0, p1, l0, l1, e = ease.cruise) => (t, u) => { const k = e(u); return { pos: L3(p0, p1, k), look: L3(l0, l1, k) }; };
  // S0 hook: rush from the back of the seats, over the audience, through the arch and down the shrinking street
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), kz = Math.pow(k, 0.85);
    const z = lerp(8.5, -15.2, kz), x = Math.sin(k * 3) * 0.35;
    const y = z > -6 ? lerp(7.4, 3.6, clamp((8.5 - z) / 14.5)) : lerp(3.6, 4.5, clamp((-6 - z) / 9));
    return { pos: [x, y, z], look: [x * 0.3, y - 0.6 + (z > -6 ? 0 : 0.3), z - 8] };
  });
  // S1 Vicenza street, scholars at the empty hall; rise up to look inside
  dir.follow(T0(1), lin([-14, 2.5, 38], [-6, 26, 30], [0, 3, 14], [0, 2, -2]));
  // S2 seats rise, then the stage wall
  dir.follow(T0(2), orbitF(0, 0, -1, 15, 15, 18, 11, 2.4, 0.9, 4));
  // S3 front of the stage wall, openings, arrows
  dir.follow(T0(3), lin([-9, 5.5, 10], [5, 8.5, 6], [0, 5, -6], [0, 4.5, -9]));
  // S4 drafting table
  dir.follow(T0(4), orbitF(0, SH + 1.1, -2.5, 5.2, 4.2, 2.8, 2.0, 0.5, -0.5, 0.3));
  // S5-S6 high view from behind: streets push out through the neighbourhood
  dir.follow(T0(5), lin([-48, 34, -2], [-40, 26, -58], [0, 2, -24], [6, 2, -60]));
  // S7 back wall slams down, coins pile up
  dir.follow(T0(7), lin([30, 34, -44], [27, 27, -30], [6, 5, -18], [16, 3, -12]));
  // S8 squash (from the left), then side view with guide lines
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: L3([-30, 30, -10], [-13.5, 6.5, -10.8], k), look: L3([0, 3, -16], [1.5, 3.4, -12.5], k) }; });
  // S9-S10 audience view: the avenue illusion, then the walker turns giant
  dir.follow(T0(9), lin([0.4, 5.2, 9.5], [0.1, 4.1, -2.0], [0, 4.2, -14], [0, 3.6, -18]));
  // S11 Gus gag: from the stage, looking down the street over his shoulder, then he looms
  dir.follow(T0(11), (t, u) => {
    const g = gus.visible ? gus.position : C.g.position, k = prog(t, towT - 0.2, 0.8, ease.inOut);
    const back = V3(g.x + 0.6, g.y + 2.4, g.z + 4.8), low = V3(0.3 + 0.3 * (t - towT), SH + 3.4, -10.2 - 0.4 * (t - towT));
    const p = back.clone().lerp(low, k), l = V3(g.x, g.y + lerp(1.0, 1.3, k), g.z - lerp(3, 0, k));
    return { pos: p.toArray(), look: l.toArray() };
  });
  // S12 actors out front: low track along the stage edge
  dir.follow(T0(12), lin([-8, 2.4, 4.5], [4, 3.2, 4.0], [-4, 2.2, -2], [3, 2.6, -4]));
  // S13 inside the central street: facade swings, then lamps glow
  dir.follow(T0(13), (t, u) => {
    const a = prog(t, T0(13), lampT - 0.4 - T0(13), ease.cruise), b = prog(t, lampT - 0.5, T1(13) + 0.15 - lampT, ease.cruise);
    const pos = L3(L3([-1.8, SH + 1.8, -4.6], [-1.1, SH + 2.1, -6.4], a), [-0.4, SH + 2.5, -8.8], b);
    const look = L3(L3([2.4, SH + 1.7, -9.4], [2.2, SH + 1.8, -9.8], a), [0.3, SH + 2.0, -17], b);
    return { pos, look };
  });
  // S14 opening night: over the crowd toward the stage
  dir.follow(T0(14), lin([-6.5, SH + 3.6, -4.8], [5.5, SH + 2.6, -3.8], [1, 2.6, 7], [-1, 3.2, 7]));
  // S15 time lapse from above
  dir.follow(T0(15), orbitF(0, 2, -6, 32, 26, 38, 30, -0.4, 0.4, 0));
  // S16 golden hero orbit
  dir.follow(T0(16), orbitF(0, 0, -4, 62, 46, 40, 30, 0.7, -0.1, 4));
  // S17 Gus finale on the stage front, camera pushes in
  dir.follow(T0(17), (t, u) => {
    const G = GP.clone().add(V3(0, 0.6 * GS, 0));
    const k = ease.linear(u), d = lerp(5.1, 4.85, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 0.29 * d, 0)).toArray() };
  });

  const punchT = [hookT, y1580T, fiveT, sevenT, scaT, hundT, twelveT, fakeT, avT, giantT, monT, woodT, y1585T, oldT, T0(16) + 0.5];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [hookT, y1580T, fiveT, sevenT, palT, scaT, realT, hundT, twelveT, costT, fakeT, sqB + 0.1, avT, giantT, frontT, woodT, lampT, y1585T, oedT, neverT, oldT, T0(16) + 0.5, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(2) + 0.2 + i * 0.3, type: 'pop' });
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(11) + 0.4 + i * 0.32, type: 'pop' });
  sfx.push({ t: twelveT - 0.05, type: 'thud' }, { t: neighT, type: 'thud' }, { t: sqB, type: 'ding' }, { t: monT, type: 'thud' }, { t: y1585T, type: 'ding' }, { t: oldT, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o.geometry && o.visible) occ.push(o); });
  { const G = GP.clone().add(V3(0, 0.3, 0)); if (!kit.isClear(occ, [G.x + 2, G.y + 0.6, G.z + 3.5], G.toArray(), 0.4)) console.error('teatro: finale shot blocked'); }
  console.error(`teatro: ${cityHouses.length} city houses, ${cityHouses.filter(h => h.userData.victim).length} victims, ${audience.length} audience`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

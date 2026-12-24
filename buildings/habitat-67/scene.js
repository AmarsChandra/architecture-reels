// Habitat 67 — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  // ---------------- world ----------------
  kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  kit.box(scene, [380, 1.2, 66], P.concrete, [10, -0.8, 0]);          // the pier (Cité du Havre)
  kit.plane(scene, [3000, 1400], P.grass, [0, -0.15, 820]);             // far shore (studio lives here)
  kit.city(scene, [-460, -560, 460, -230], { seed: 11, minH: 8, maxH: 70, cell: 24, fill: 0.8 }); // downtown across the river
  kit.plane(scene, [900, 360], P.ground, [0, -0.2, -320]);
  const rT = rng(5);
  for (let i = 0; i < 60; i++) kit.tree(scene, [-180 + rT() * 380, 0, 125 + rT() * 90], 1.2 + rT());

  // ---------------- Habitat massing generator ----------------
  const C = 6, H = 3.0;                 // grid cell (m), storey height (m)
  const clusters = [{ ci: -8, peak: 11 }, { ci: 1, peak: 9 }, { ci: 9, peak: 7 }];
  const r = rng(67), occ = [], mods = [];
  const key = (L, i, j) => `${L},${i},${j}`, occSet = new Set();
  for (let L = 0; L < 12 && mods.length < 354; L++) {
    const s = [0, 1, 1, 0][L % 4];
    const jmin = -2 + s, jmax = 1 + s;
    let placedThisLevel = 0;
    for (let a = 0; a < 900 && mods.length < 354; a++) {
      const ori = r() < 0.55 ? 'x' : 'z';
      const i = Math.round(-18 + r() * 36), j = jmin + Math.floor(r() * (jmax - jmin + 1));
      const cells = ori === 'x' ? [[i, j], [i + 1, j]] : [[i, j], [i, j + 1]];
      const ok = cells.every(([ci, cj]) => cj >= jmin && cj <= jmax &&
        clusters.some(c => Math.abs(ci - c.ci) <= (c.peak - L) * 0.85 + 1.5 && L <= c.peak) && !occSet.has(key(L, ci, cj)));
      if (!ok) continue;
      const sup = L === 0 ? 2 : cells.filter(([ci, cj]) => occSet.has(key(L - 1, ci, cj))).length;
      if (sup === 0) continue;
      if (L > 0 && sup === 2 && r() < 0.45) continue;            // prefer offsets -> exposed roofs (gardens)
      if (placedThisLevel > (L < 3 ? 60 : 42 - L * 2.2)) break;
      cells.forEach(([ci, cj]) => occSet.add(key(L, ci, cj)));
      const cx = (cells[0][0] + cells[1][0]) / 2 * C, cz = (cells[0][1] + cells[1][1]) / 2 * C;
      mods.push({ L, ori, cells, sup, final: new THREE.Vector3(cx, L * H, cz) });
      placedThisLevel++;
    }
  }
  const N = mods.length;
  const bounds = new THREE.Box3(); mods.forEach(m => bounds.expandByPoint(m.final));
  const topY = Math.max(...mods.map(m => m.L)) * H + H;

  // straight stack ("one giant apartment block")
  const ROW = 13, DEP = 2, LEV = Math.ceil(N / (ROW * DEP));
  const order = mods.map((m, k) => k).sort((a, b) => mods[a].L - mods[b].L || mods[a].final.x - mods[b].final.x);
  order.forEach((k, n) => {
    const lev = Math.floor(n / (ROW * DEP)), rem = n % (ROW * DEP), ix = rem % ROW, iz = Math.floor(rem / ROW);
    mods[k].straight = new THREE.Vector3((ix - (ROW - 1) / 2) * 12, lev * H, (iz - 0.5) * 6);
  });
  const slabW = ROW * 12, slabH = LEV * H, slabD = DEP * 6;

  // module meshes (box with recessed window band)
  const modMat = kit.mat(P.module, { unique: true });
  const winMat = kit.mat(0x6d8ea8, { roughness: 0.3, unique: true });
  const modGeo = new THREE.BoxGeometry(11.6, H - 0.1, 5.25);
  const winGeo = new THREE.BoxGeometry(8.6, 1.1, 5.35);   // window band on the long faces
  const pile = new THREE.Group(); scene.add(pile);
  mods.forEach((m, k) => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(modGeo, modMat); b.castShadow = b.receiveShadow = true; b.position.y = H / 2;
    const w = new THREE.Mesh(winGeo, winMat); w.position.y = H / 2 + 0.1;
    g.add(b, w); g.userData = { body: b, win: w }; m.g = g; m.rotY = m.ori === 'z' ? Math.PI / 2 : 0; g.visible = false; pile.add(g);
  });

  // gardens on exposed roofs
  const gardens = [];
  mods.forEach((m, k) => m.cells.forEach(([ci, cj]) => {
    if (occSet.has(key(m.L + 1, ci, cj))) return;
    const g = new THREE.Group();
    kit.box(g, [5.2, 0.35, 5.0], P.garden, [0, 0, 0]);
    kit.box(g, [5.4, 0.9, 0.2], 0xf4f1ea, [0, 0, 2.6]);              // parapet
    if (r() < 0.55) kit.tree(g, [(r() - 0.5) * 2.5, 0.3, (r() - 0.5) * 2.5], 0.7 + r() * 0.4);
    g.position.set(ci * C, (m.L + 1) * H, cj * C); g.visible = false; scene.add(g);
    gardens.push({ g, k, mod: m });
  }));

  // the slab (single mesh) used before chopping
  const slabMat = kit.mat(P.module, { unique: true, transparent: true });
  const slab = kit.box(scene, [slabW, slabH, slabD], 0, [0, 0, 0], { material: slabMat });
  const slabWin = new THREE.Group(); scene.add(slabWin);
  for (let l = 0; l < LEV; l++) kit.box(slabWin, [slabW + 0.1, 1.0, slabD + 0.1], 0x6d8ea8, [0, l * H + 1.0, 0], { roughness: 0.3 });
  // inside the slab: corridors + sad residents (x-ray beat)
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  for (let l = 1; l < LEV; l += 3) {
    kit.box(inside, [slabW - 4, 0.3, 2.2], 0x8a8f96, [0, l * H, 0]);
    for (let p = 0; p < 9; p++) kit.person(inside, [-60 + p * 15 + (l % 2) * 6, l * H + 0.3, 0], 1.3);
  }
  const sadBubbles = [kit.bubble(scene, 'So dark…', [-36, 3 * 4 + 3.2, 1], 3.2), kit.bubble(scene, 'No sky?', [-6, 3 * 10 + 3.2, 1], 3.2)];
  sadBubbles.forEach(b => (b.visible = false));

  // boats on the river
  const boats = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1.6, 3.2], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.box(g, [3.5, 1.8, 2.6], 0xf4f1ea, [-1, 1, 0]);
    const wake = kit.box(g, [14, 0.05, 2.2], 0xe8f4fa, [-11, -0.7, 0]); wake.castShadow = false;
    boats.push({ g, z: [42, 52, 62, -45, -60, -80, 48][n], v: [9, -7, 6, -8, 7, 5, 11][n], x0: n * 70 });
  }
  on(t => boats.forEach(b => { const x = -260 + (((b.x0 + b.v * t) % 520) + 520) % 520; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // crowd waiting on the pier
  const crowd = kit.crowd(scene, 140, [-70, 14, 70, 30], 0, 3);

  // ---------------- props for later beats ----------------
  // weight demo at the west end of the pier
  const WX = -150;
  const demoBox = kit.box(scene, [11.6, H - 0.1, 5.25], P.module, [WX + 6, 0, 0]);
  const carStack = [];
  for (let n = 0; n < 50; n++) {
    const lay = Math.floor(n / 10), rem = n % 10;
    carStack.push(kit.car(scene, [WX - 12 + (rem % 5) * 4.6 - 9, lay * 1.75, (Math.floor(rem / 5) - 0.5) * 2.2], P.cars[n % P.cars.length], Math.PI / 2));
  }
  carStack.forEach(c => (c.visible = false));
  const lbl90 = kit.label(scene, '≈ 90 t', [WX + 6, 6.5, 0], 3.6);
  const lbl50 = kit.label(scene, '= 50 cars', [WX - 12, 12, 0], 3.6);
  [demoBox, lbl90, lbl50].forEach(o => (o.visible = false));

  // factory at the east end
  const FX = 160, factory = new THREE.Group(); scene.add(factory); factory.position.set(FX, 0, 0);
  kit.box(factory, [60, 0.6, 26], 0x9aa1a8, [0, 14, 0]);
  kit.box(factory, [60, 14, 0.6], 0xb8bec4, [0, 0, -13]);
  for (let x = -30; x <= 30; x += 10) for (const z of [-12.6, 12.6]) kit.box(factory, [0.8, 14, 0.8], 0x7d848b, [x, 0, z]);
  kit.box(factory, [62, 0.3, 28], 0x8d9399, [0, 0, 0]);
  kit.box(factory, [60, 0.4, 4], 0x3f4347, [0, 0.3, 0]);                 // assembly track
  const moulds = []; for (let x = -24; x <= 24; x += 16) moulds.push(kit.box(factory, [12.4, 3.4, 6], 0x7d6a55, [x, 0, -7]));
  const lineMods = []; for (let n = 0; n < 4; n++) lineMods.push(kit.box(factory, [11.6, H - 0.1, 5.25], P.module, [0, 0.7, 0]));
  const factoryWorkers = kit.crowd(factory, 10, [-26, 4, 26, 10], 0, 9);
  const lblFactory = kit.label(scene, 'ON-SITE FACTORY', [FX, 19, 0], 3);

  // crane + the module it lifts (the last module of the tallest cluster)
  const liftK = mods.reduce((best, m, k) => (m.L > mods[best].L ? k : best), 0);
  const cr = kit.crane(scene, [mods[liftK].final.x + 30, 26], topY + 18, 60);
  cr.group.visible = false;
  const stagePos = new THREE.Vector3(mods[liftK].final.x + 22, 0.6, 26);

  // cantilever module for the "tip" beat: high, front-facing, supported on one cell only
  const tipK = mods.map((m, k) => k).filter(k => mods[k].sup === 1 && mods[k].L >= 5 && k !== liftK)
    .sort((a, b) => mods[b].final.z - mods[a].final.z || mods[b].L - mods[a].L)[0] ?? 0;
  const tipMat = kit.mat(0xf0b9a8, { unique: true });
  const warn = kit.label(scene, '!', [0, 0, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // post-tensioning cables
  const cables = [];
  const cableMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.25 });
  const colTop = new Map();
  mods.forEach(m => m.cells.forEach(([ci, cj]) => { const kk = ci + ',' + cj; colTop.set(kk, Math.max(colTop.get(kk) || 0, m.L)); }));
  [...colTop.entries()].filter(([, l]) => l >= 2).forEach(([kk, l], n) => {
    if (n % 2) return; const [ci, cj] = kk.split(',').map(Number);
    cables.push(kit.rod(scene, [ci * C, 0.2, cj * C], [ci * C, (l + 1) * H - 0.2, cj * C], 0.28, 0, { material: cableMat }));
  });
  for (let L = 0; L < 12; L++) for (let j = -2; j <= 3; j++) {
    const xs = mods.filter(m => m.L === L && m.cells.some(c => c[1] === j)).map(m => m.final.x);
    if (xs.length < 3) continue;
    cables.push(kit.rod(scene, [Math.min(...xs) - 5, L * H + H / 2, j * C], [Math.max(...xs) + 5, L * H + H / 2, j * C], 0.22, 0, { material: cableMat }));
  }
  cables.forEach(c => (c.visible = false));

  // elevated streets (every fourth level) + elevator cores
  const streets = new THREE.Group(); scene.add(streets);
  const xMin = bounds.min.x - 6, xMax = bounds.max.x + 6, SZ = 19;
  for (const L of [4, 8]) {
    const y = L * H;
    kit.box(streets, [xMax - xMin, 0.5, 4], 0xf1ede4, [(xMin + xMax) / 2, y - 0.5, SZ]);
    kit.box(streets, [xMax - xMin, 1.1, 0.15], 0xe9e5dc, [(xMin + xMax) / 2, y, SZ + 2]);
    for (let x = xMin + 6; x < xMax; x += 16) kit.box(streets, [0.6, y - 0.5, 0.6], 0xd0cbc2, [x, 0, SZ + 1.5]);
  }
  const coreLights = [];
  for (const c of clusters) {
    const x = c.ci * C;
    kit.box(streets, [4, 8 * H + 6, 4], 0xcfd6dc, [x, 0, SZ + 4.5]);
    for (const L of [0, 4, 8]) {
      const m = kit.box(streets, [4.3, 0.6, 4.3], 0xffc94a, [x, L * H + 2.4, SZ + 4.5], { unique: true, emissive: 0xffa400, emissiveIntensity: 0 });
      coreLights.push(m);
    }
  }
  const walkers = [];
  for (let n = 0; n < 16; n++) walkers.push({ p: kit.person(streets, [0, 0, 0]), L: n % 2 ? 4 : 8, x0: xMin + 4 + ((n * 37) % 120), v: (n % 3 ? 1 : -1) * (1.2 + (n % 4) * 0.3) });
  const lblStreets = kit.label(scene, 'STREETS IN THE SKY', [(xMin + xMax) / 2, 8 * H + 9, SZ], 3.2);
  const lblLift = kit.label(scene, 'LIFT STOPS: 0 · 4 · 8', [clusters[1].ci * C, 8 * H + 4.5, SZ + 6], 2.2);
  streets.visible = false; lblStreets.visible = false; lblLift.visible = false;

  // Gus the pigeon + the garden he steals
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  // pick a garden the camera can actually see (raycast against the finished pile, streets and cores)
  mods.forEach(m => { m.g.position.copy(m.final); m.g.rotation.y = m.rotY; m.g.visible = true; });
  gardens.forEach(gd => (gd.g.visible = true)); streets.visible = true;
  scene.updateMatrixWorld(true);
  const occluders = [];
  [pile, streets, ...gardens.map(gd => gd.g)].forEach(o => o.traverse(x => x.isMesh && occluders.push(x)));
  const camsFor = p => [[p.x + 18, p.y + 11, p.z + 24], [p.x + 14, p.y + 9, p.z + 20], [p.x + 8, p.y + 6, p.z + 14], [p.x + 3, p.y + 2.5, p.z + 8], [p.x - 30, p.y + 14, p.z + 20]];
  const gusGarden = gardens.filter(g => g.mod.L >= 3 && g.mod.L <= 8 && g.k !== liftK)
    .filter(g => { const p = g.g.position; const own = new Set(); g.g.traverse(x => own.add(x));
      const occ = occluders.filter(o => !own.has(o));
      return camsFor(p).every(c => [0.5, 1.5].every(dy => kit.isClear(occ, c, [p.x, p.y + dy, p.z], 0.3))); })
    .sort((a, b) => Math.abs(a.g.position.x) - Math.abs(b.g.position.x))[0];
  if (!gusGarden) throw new Error('no clear garden for Gus shot');
  gardens.forEach(gd => (gd.g.visible = false)); streets.visible = false;
  gusGarden.g.children.filter(o => o.isGroup).forEach(o => (o.visible = false));   // clear its tree for the gag
  const nearTrees = gardens.filter(gd => gd !== gusGarden && gd.g.position.distanceTo(gusGarden.g.position) < 16).flatMap(gd => gd.g.children.filter(o => o.isGroup));
  mods.forEach(m => (m.g.visible = false));
  const owner = kit.person(scene, [0, 0, 0], 1.2); owner.visible = false;
  const hey = kit.bubble(scene, 'Hey!', [0, 0, 0], 3); hey.visible = false;

  // 16 arrangements studio (on the far shore)
  const SX = 0, SZ2 = 600, studio = new THREE.Group(); studio.position.set(SX, 0, SZ2); scene.add(studio);
  kit.box(studio, [120, 0.4, 120], 0x9fb3c2, [0, -0.2, 0]);
  const vign = [], r16 = rng(16);
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); g.position.set(((n % 4) - 1.5) * 26, 0.2, (Math.floor(n / 4) - 1.5) * 26); studio.add(g);
    const pattern = [[0, 0, 0, 0]];
    for (let q = 1; q < 3; q++) pattern.push([Math.round((r16() - 0.5) * 2) * 5, q * H, Math.round((r16() - 0.5) * 2) * 4, r16() < 0.5 ? Math.PI / 2 : 0]);
    pattern.forEach(([x, y, z, ry]) => { const b = kit.box(g, [11.6, H - 0.1, 5.25], P.module, [x, y, z]); b.rotation.y = ry; });
    vign.push(g); g.visible = false;
  }
  const lbl16 = kit.label(scene, '1 BOX · 16 WAYS', [SX, 16, SZ2 - 10], 7); lbl16.visible = false;

  // counter + titles
  const lbl354 = kit.label(scene, '354', [0, topY + 14, 0], 14); lbl354.visible = false;
  const title = kit.label(scene, 'HABITAT 67', [0, topY + 20, 0], 16); title.visible = false;
  const sub = kit.label(scene, 'Montreal · 1967', [0, topY + 9, 0], 7); sub.visible = false;
  const lblSoon = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); lblSoon.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const setModPose = (m, pos, rotY) => { m.g.position.copy(pos); m.g.rotation.y = rotY; };

  // ---------------- timeline ----------------
  on(t => {
    focusSun(t >= T0(18) && t < T0(19) ? SX : 0, t >= T0(18) && t < T0(19) ? SZ2 : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0-S1 crowd, slab rise
    crowd.forEach((p, n) => { p.visible = t < T0(4); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -70 + (((x0 + 70) + t * (2.2 + (n % 5) * 0.35)) % 140); p.position.y = Math.abs(Math.sin(t * 9 + n)) * 0.12; });
    const rise = prog(t, T0(1) + 0.2, 1.6, ease.out);
    const slabOn = t >= T0(1) && t < T0(4) + 0.05;
    slab.visible = slabOn; slabWin.visible = slabOn;
    slab.scale.y = Math.max(0.001, rise); slabWin.scale.y = Math.max(0.001, rise);
    // S3 x-ray
    const xr = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.5) : 0;
    slabMat.opacity = 1 - 0.7 * xr; slabMat.depthWrite = xr < 0.5; slabWin.visible = slabOn && xr < 0.5;
    inside.visible = xr > 0.3;
    sadBubbles.forEach((b, n) => { vis(b, t, T0(3), T0(4)); if (b.visible) pop(b, t, T0(3) + 0.6 + n * 0.8); });

    // modules: chop (S4) -> close (S6) -> shift into Habitat (S7) -> later beats
    const chop = prog(t, T0(4) + 0.4, 1.0) * (1 - prog(t, T0(6), 0.7));
    mods.forEach((m, k) => {
      if (t < T0(4)) { m.g.visible = false; return; }
      m.g.visible = true;
      const st = m.straight.clone();
      st.x *= 1 + 0.3 * chop; st.y *= 1 + 0.6 * chop; st.z *= 1 + 2.2 * chop;
      const d0 = T0(7) + 0.2 + (order.indexOf(k) / N) * (D(7) + D(8)) * 0.55;
      let kk = prog(t, d0, 0.9);
      if (k === liftK) {                                     // crane carries this one in S11
        kk = 0; const lift = prog(t, T0(11) + 0.3, D(11) - 0.2, ease.inOut);
        if (t < T0(7) + 0.2) setModPose(m, st, 0);
        else if (t < T0(11)) setModPose(m, stagePos, m.rotY);
        else {
          const up = new THREE.Vector3(stagePos.x, topY + 10, stagePos.z), a = lift < 0.5 ? lift * 2 : 1, b = lift < 0.5 ? 0 : (lift - 0.5) * 2;
          const p = stagePos.clone().lerp(up, ease.inOut(a)); const over = m.final.clone().setY(topY + 10);
          setModPose(m, p.lerp(over, ease.inOut(Math.min(1, b * 1.6))).lerp(m.final, ease.inOut(clamp(b * 1.6 - 0.6))), m.rotY);
        }
        return;
      }
      const pos = st.clone().lerp(m.final, kk), lift = Math.sin(kk * Math.PI) * 4; pos.y += lift;
      setModPose(m, pos, lerp(0, m.rotY, kk));
      if (k === tipK) {
        const tip = t >= T0(12) && t < T0(14) + 0.6 ? Math.sin((t - T0(12)) * 7) * 0.07 * (1 - prog(t, T0(14) + 0.2, 0.5)) : 0;
        m.g.rotation.z = tip; m.g.userData.body.material = t >= T0(12) && t < T0(15) ? tipMat : modMat;
      }
    });
    gardens.forEach(gd => {
      const at = T0(7) + 0.2 + (order.indexOf(gd.k) / N) * (D(7) + D(8)) * 0.55 + 0.9;
      const tt = gd.k === liftK ? T1(11) : at;
      gd.g.visible = t >= tt; if (gd.g.visible) { const s = prog(t, tt, 0.4, ease.back); gd.g.scale.set(Math.max(0.01, s), Math.max(0.01, s), Math.max(0.01, s)); }
    });
    vis(lbl354, t, T0(8) + 0.4, T1(8) + 0.2); if (lbl354.visible) pop(lbl354, t, T0(8) + 0.4);

    // S9 weight demo
    const wOn = t >= T0(9) - 0.01 && t < T0(10);
    demoBox.visible = wOn;
    carStack.forEach((c, n) => { const ta = T0(9) + 0.6 + n * 0.05; c.visible = wOn && t > ta; const y0 = c.userData.y0 ?? (c.userData.y0 = c.position.y); c.position.y = y0 + 22 * (1 - prog(t, ta, 0.35, ease.in)); });
    vis(lbl90, t, T0(9) + 0.3, T0(10)); if (lbl90.visible) pop(lbl90, t, T0(9) + 0.3);
    vis(lbl50, t, T0(9) + 3.2, T0(10)); if (lbl50.visible) pop(lbl50, t, T0(9) + 3.2);

    // S10 factory: modules slide along the line out of the moulds
    lineMods.forEach((b, n) => { const u = ((t - T0(10)) * 0.5 + n / 4) % 1; b.position.x = lerp(-34, 34, u); b.visible = u > 0.02 && u < 0.98; });
    factoryWorkers.forEach((p, n) => (p.position.x = -26 + ((n * 7 + t * 2) % 52)));
    vis(lblFactory, t, T0(10) + 0.3, T1(10) + 0.3); if (lblFactory.visible) pop(lblFactory, t, T0(10) + 0.3);

    // S11 crane
    cr.group.visible = t >= T0(10) + 0.5 && t < T0(15);
    if (cr.group.visible) { const p = mods[liftK].g.position; cr.aim(p.x, p.y + H + 0.4, p.z); }

    // S12-S13 tip warning
    const tm = mods[tipK].g.position;
    warn.position.set(tm.x, tm.y + 7, tm.z + 2); vis(warn, t, T0(12) + 0.3, T0(14)); if (warn.visible) pop(warn, t, T0(12) + 0.3);

    // S14 cables (x-ray the pile, cables grow, then tighten flash)
    const cx = t >= T0(14) && t < T0(15) + 0.4 ? prog(t, T0(14), 0.5) * (1 - prog(t, T0(15), 0.4)) : 0;
    modMat.transparent = cx > 0; modMat.opacity = 1 - 0.75 * cx; modMat.depthWrite = cx < 0.5; winMat.transparent = cx > 0; winMat.opacity = 1 - 0.8 * cx;
    gardens.forEach(gd => { if (cx > 0.5) gd.g.visible = false; });
    const grow = prog(t, T0(14) + 0.4, D(14) * 0.55, ease.out);
    cables.forEach((c, n) => { kit.growRod(c, t >= T0(14) && t < T0(15) + 0.4 ? clamp(grow * 1.4 - (n % 7) * 0.05) : 0); });
    cableMat.emissiveIntensity = 0.25 + 1.6 * Math.max(0, Math.sin(clamp((t - (T0(14) + D(14) * 0.7)) / 0.6) * Math.PI));

    // S15-S16 streets + elevator cores
    streets.visible = t >= T0(15); streets.scale.y = Math.max(0.01, prog(t, T0(15) + 0.2, 1.0, ease.out));
    walkers.forEach(w => { const x = xMin + 4 + (((w.x0 - xMin - 4) + w.v * t) % (xMax - xMin - 8) + (xMax - xMin - 8)) % (xMax - xMin - 8); w.p.position.set(x, w.L * H - 0.25, SZ + ((w.v > 0) ? -0.8 : 0.8)); w.p.visible = t >= T0(16); });
    coreLights.forEach((m, n) => { const ph = (t - T0(16)) * 1.4 - (n % 3) * 0.6; m.material.emissiveIntensity = t >= T0(16) ? 0.4 + 1.4 * Math.max(0, Math.sin(ph * Math.PI)) : 0; });
    vis(lblStreets, t, T0(16) + 0.3, T0(17)); if (lblStreets.visible) pop(lblStreets, t, T0(16) + 0.3);
    vis(lblLift, t, T0(16) + 3.0, T0(17)); if (lblLift.visible) pop(lblLift, t, T0(16) + 3.0);

    // Gus: lands on slab (S2), steals a garden (S17), sits on top (S20)
    let gusOn = false;
    const gp = gusGarden.g.position;
    if (t >= T0(2) - 0.3 && t < T0(3)) {
      gusOn = true; const k = prog(t, T0(2) - 0.3, 1.0, ease.out);
      gus.position.set(lerp(70, 30, k), slabH + lerp(18, 0, k), lerp(30, 2, k)); gus.rotation.y = Math.PI * 0.85; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {
      gusOn = true; const k = prog(t, T0(17), 1.4, ease.out);
      gus.position.set(gp.x + lerp(-30, 0.6, k), gp.y + 0.35 + lerp(14, 0, k), gp.z + lerp(20, 0.5, k)); gus.rotation.y = -0.5; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(19) + 0.5) {
      gusOn = true; const top = mods[liftK].final; const k = prog(t, T0(19) + 0.5, 1.6, ease.out);
      gus.position.set(top.x + lerp(-40, 1, k), top.y + H + lerp(30, 0, k), top.z + lerp(30, 1, k)); gus.rotation.y = 0.4 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    owner.visible = t >= T0(17) && t < T0(18); owner.position.set(gp.x - 1.6, gp.y + 0.3, gp.z - 0.8);
    hey.position.set(gp.x - 1.6, gp.y + 2.6, gp.z - 0.8); vis(hey, t, T0(17) + 1.6, T0(18)); if (hey.visible) pop(hey, t, T0(17) + 1.6);
    if (owner.visible && gardens.length) gusGarden.g.visible = true;
    nearTrees.forEach(o => (o.visible = !(t >= T0(17) && t < T0(18))));

    // S18 studio of 16 arrangements
    vign.forEach((g, n) => { g.visible = t >= T0(18) + 0.4 + n * 0.16 && t < T0(19); if (g.visible) { const k = prog(t, T0(18) + 0.4 + n * 0.16, 0.5, ease.back); kit.popScale(g, k); g.rotation.y = (1 - k) * 2.5 + Math.sin(t * 1.5 + n) * 0.08; } });
    vis(lbl16, t, T0(18) + 0.2, T0(19)); if (lbl16.visible) pop(lbl16, t, T0(18) + 0.2);

    // S19-S20 titles
    vis(title, t, T0(19) + 0.6, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);
    const tp = mods[liftK].final; lblSoon.position.set(tp.x + 2, tp.y + H + 3, tp.z + 1);
    vis(lblSoon, t, T0(20) + 0.8, 1e9); if (lblSoon.visible) pop(lblSoon, t, T0(20) + 0.8);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const c = bounds.getCenter(new THREE.Vector3());
  const tm = mods[tipK].final, gp = gusGarden.g.position, lp = mods[liftK].final;
  dir.add({ t0: 0, from: { pos: [-62, 5, 42], look: [-40, 2, 18] }, to: { pos: [38, 14, 60], look: [22, 3, 14] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(1), from: { pos: [-155, 18, 125], look: [0, 12, 0] }, to: { pos: [-60, 42, 95], look: [0, 16, 0] } })
    .add({ t0: T0(2) - 0.3, from: { pos: [78, slabH + 20, 58], look: [30, slabH + 1, 2] }, to: { pos: [40, slabH + 4, 15], look: [30, slabH + 1, 2] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [-95, 30, 92], look: [-40, 18, 0] }, to: { pos: [-5, 26, 70], look: [5, 18, 0] } })
    .add({ t0: T0(4), from: { pos: [118, 48, 135], look: [10, 18, 0] }, to: { pos: [92, 22, 50], look: [45, 16, 0] }, drift: 0.45 })
    .add({ t0: T0(7), orbit: { center: [c.x, 0, c.z], radius: 85, radius2: 180, height: 26, height2: 100, a0: 0.55, a1: -1.6, lookY: 14 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [WX - 34, 32, 44], look: [WX - 8, 4, 0] }, to: { pos: [WX + 6, 9, 38], look: [WX - 6, 5, 0] }, push: 0.05 })
    .add({ t0: T0(10), from: { pos: [FX - 48, 10, 34], look: [FX - 22, 4, 0] }, to: { pos: [FX + 32, 15, 40], look: [FX + 10, 4, 0] } })
    .add({ t0: T0(11), from: { pos: [lp.x + 100, topY - 18, 115], look: [lp.x + 10, topY * 0.5, 5] }, to: { pos: [lp.x + 45, topY + 12, 62], look: [lp.x, topY * 0.8, 0] } })
    .add({ t0: T0(12), from: { pos: [tm.x + 32, tm.y + 11, tm.z + 42], look: [tm.x, tm.y + 1, tm.z] }, to: { pos: [tm.x - 8, tm.y + 2, tm.z + 13], look: [tm.x, tm.y + 1, tm.z] }, push: 0.05 })
    .add({ t0: T0(14), orbit: { center: [c.x, 0, c.z], radius: 125, radius2: 92, height: 62, height2: 34, a0: -1.05, a1: 0.05, lookY: 15 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [xMin - 45, 4 * H + 3, SZ + 2], look: [xMin, 4 * H + 1, SZ] }, to: { pos: [xMin + 60, 4 * H + 2, SZ + 1], look: [xMin + 110, 4 * H, SZ - 2] }, push: 0, drift: 0.05 })
    .add({ t0: T0(16), from: { pos: [c.x + 60, 30, 72], look: [c.x + 10, 16, SZ] }, to: { pos: [c.x - 35, 16, 44], look: [c.x - 40, 14, SZ] }, drift: 0.35 })
    .add({ t0: T0(17), from: { pos: [gp.x + 18, gp.y + 11, gp.z + 24], look: [gp.x, gp.y + 1, gp.z] }, to: { pos: [gp.x + 3, gp.y + 2.5, gp.z + 8], look: [gp.x, gp.y + 1, gp.z] }, push: 0, drift: 0.3 })
    .add({ t0: T0(18), orbit: { center: [SX, 0, SZ2], radius: 72, radius2: 44, height: 75, height2: 42, a0: 1.3, a1: -1.1, lookY: 0 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [c.x - 125, 38, 155], look: [c.x, 26, 0] }, to: { pos: [lp.x + 7, lp.y + 5, lp.z + 8], look: [lp.x, lp.y + H + 1.5, lp.z] }, ease: ease.inOut, push: 0, drift: 0.35 });
  // punch-zooms on the punchlines and the numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5), T0(13), T0(15), at(/354/), at(/^90/), at(/^50/), at(/^16/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(4) + 0.4, T0(8) + 0.4, T0(9) + 0.3, T0(9) + 3.2, T0(16) + 0.3, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T1(11) - 0.1, type: 'thud' }, { t: T0(13), type: 'ding' }, { t: T0(14) + D(14) * 0.7, type: 'ding' }, { t: T0(17) + 1.6, type: 'pop' });

  console.error(`habitat: ${N} modules, ${gardens.length} gardens, ${cables.length} cables`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

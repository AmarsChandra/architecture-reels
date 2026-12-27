// La Muralla Roja, Calpe — Ricardo Bofill / Taller de Arquitectura, 1973 — scene + shot list.
// Scale: 1 unit = 1 m. Plan grid cell = 5 m (one cross arm). The sea is −Z below a 30 m cliff; the land rises to +Z.
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const N = S.length;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const r0 = rng(19);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp01 = x => Math.max(0, Math.min(1, x));

  const iCliff = 0, iSlab = 1, iProb = 2, iLaun = 3, iTrick = 4, iFort = 5, iFun = 6, iCross = 7, iMaze = 8, iPris = 9,
    iRed = 10, iIn = 11, iBlue = 12, iRoof = 13, iYear = 14, iFin = 15, iPuz = 16, iGus = 17, iOut = N - 1;

  // ---------------- cliff, sea, hills, town ----------------
  kit.plane(scene, [1800, 800], 0xc8b48a, [0, 0, 350]);
  kit.water(scene, [1800, 900], [0, -30, -495]);
  const rockM = kit.mat(0x9a7a5a, { roughness: 1, flatShading: true });
  { const c = new THREE.Mesh(new THREE.BoxGeometry(1800, 32, 14), rockM); c.position.set(0, -15, -54); scene.add(c); }
  for (let k = 0; k < 70; k++) { const s = 4 + r0() * 9; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); m.position.set(-400 + r0() * 800, -30 + r0() * 26, -62 - r0() * 6); m.rotation.set(r0() * 3, r0() * 3, 0); scene.add(m); }
  { const ifac = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), kit.mat(0xa8987e, { roughness: 1, flatShading: true })); ifac.scale.set(120, 150, 90); ifac.position.set(-280, -30, -360); scene.add(ifac); }
  const hillM = kit.mat(0xb89a6a, { roughness: 1, flatShading: true });
  for (let k = 0; k < 8; k++) { const h = 60 + r0() * 60; const m = new THREE.Mesh(new THREE.ConeGeometry(160 + r0() * 80, h, 7), hillM); m.position.set(-600 + k * 170, h / 2 - 2, 420 + r0() * 80); m.scale.z = 0.6; scene.add(m); }
  kit.city(scene, [150, 40, 600, 380], { seed: 3, minH: 4, maxH: 9, cell: 22, fill: 0.35 });
  kit.city(scene, [-600, 40, -150, 380], { seed: 6, minH: 4, maxH: 9, cell: 22, fill: 0.35 });
  { const tones = [0xbca478, 0xd4c094, 0xb09870, 0xc8ac80].map(c => kit.mat(c)); for (let k = 0; k < 260; k++) { const x = -260 + r0() * 520, z = -40 + r0() * 300; if (Math.abs(x) < 45 && z < 45) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(6 + r0() * 18, 0.12, 6 + r0() * 18), tones[k % 4]); m.position.set(x, 0.06, z); m.rotation.y = r0() * 3; scene.add(m); } }
  { kit.box(scene, [1800, 0.2, 9], 0x5a5a5e, [0, 0.1, 70]); for (let k = 0; k < 60; k++) kit.box(scene, [4, 0.05, 0.4], 0xf2f2f2, [-900 + k * 30, 0.25, 70]); }
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0x222222].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, Math.PI / 2); g.userData.k = k; return g; });
  on(t => cars.forEach(c => { const k = c.userData.k; const x = ((t * 15 + k * 70) % 320) - 160; c.position.set(k % 2 ? x : -x, 0.2, k % 2 ? 68 : 72); c.rotation.y = k % 2 ? 0 : Math.PI; }));
  const shrubM = kit.mat(0x7a8a4a);
  for (let k = 0; k < 220; k++) { const x = -200 + r0() * 400, z = -40 + r0() * 200; if (Math.abs(x) < 45 && z < 45) continue; if (Math.abs(x) < 50 && z < 60) continue; const m = new THREE.Mesh(new THREE.SphereGeometry(1.2 + r0() * 1.5, 6, 5), shrubM); m.position.set(x, 0.8, z); scene.add(m); }

  // ---------------- the plan: 13 Greek crosses ----------------
  const C = 5;
  const crossCells = new Map(); const crosses = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) <= 2) {
    const cx = 3 * a - b, cz = a + 3 * b; const cr = { a, b, cx, cz, cells: [] }; crosses.push(cr);
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const key = (cx + dx) + ',' + (cz + dz); crossCells.set(key, { x: cx + dx, z: cz + dz, cr, center: dx === 0 && dz === 0 }); }
  }
  const isCross = (x, z) => crossCells.has(x + ',' + z);
  const nb = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((s, [dx, dz]) => s + (isCross(x + dx, z + dz) ? 1 : 0), 0);
  const isCourt = (x, z) => !isCross(x, z) && nb(x, z) >= 3;
  const courts = []; for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (isCourt(x, z)) courts.push({ x, z, k: courts.length });
  const POOL = crosses.find(c => c.a === 1 && c.b === 0);
  // materials
  const extM = new THREE.MeshStandardMaterial({ color: 0xc0403a, roughness: 0.9 });
  const roofM = new THREE.MeshStandardMaterial({ color: 0xd8705a, roughness: 0.9 });
  const intBase = [0x6ab0e8, 0x3a4aa8, 0x8a5ac0].map(h => new THREE.Color(h));
  const intMs = intBase.map(c => new THREE.MeshStandardMaterial({ color: c.clone(), roughness: 0.85 }));
  const floorM = new THREE.MeshStandardMaterial({ color: 0xe8a0b0, roughness: 0.9 });
  const stairM = new THREE.MeshStandardMaterial({ color: 0x8a5ac0, roughness: 0.85 });
  const darkM = kit.mat(0x3a1a18);
  const bld = new THREE.Group(); scene.add(bld);
  const cellH = c => { if (c.cr === POOL) return 15; return c.center ? 18 + Math.floor(r0() * 3) * 3 : 9 + Math.floor(r0() * 4) * 3; };
  const winGeo = new THREE.BoxGeometry(0.9, 1.6, 0.3), merGeo = new THREE.BoxGeometry(0.9, 0.9, 0.9);
  crosses.forEach(cr => {
    cr.g = new THREE.Group(); bld.add(cr.g);
    cr.home = V(0, 0, 0); const d = V(cr.cx, 0, cr.cz); cr.fly = d.lengthSq() ? d.normalize().multiplyScalar(70).add(V(0, 40, 0)) : V(0, 40, 0);
    const wins = [], mers = [];
    for (const [key, c] of crossCells) if (c.cr === cr) {
      const h = cellH(c); c.h = h;
      const sideMat = (dx, dz) => { const nx = c.x + dx, nz = c.z + dz; if (isCross(nx, nz)) return extM; if (isCourt(nx, nz)) { const ct = courts.find(q => q.x === nx && q.z === nz); return intMs[(ct.k * 7 + 3) % 3]; } return extM; };
      const geo = new THREE.BoxGeometry(C, h, C); geo.translate(0, h / 2, 0);
      const mats = [sideMat(1, 0), sideMat(-1, 0), roofM, roofM, sideMat(0, 1), sideMat(0, -1)];
      const m = new THREE.Mesh(geo, mats); m.position.set(c.x * C, 0, c.z * C); m.castShadow = m.receiveShadow = true; cr.g.add(m); cr.cells.push(m); m.userData.c = c;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = c.x + dx, nz = c.z + dz; if (isCross(nx, nz)) continue;
        const ext = !isCourt(nx, nz);
        const px = c.x * C + dx * C / 2, pz = c.z * C + dz * C / 2;
        if (ext) for (let f = 1; f < h / 3; f++) if ((f + c.x + c.z) % 2 === 0 || c.center) wins.push([px + dx * 0.1, f * 3 - 1.2, pz + dz * 0.1, dx !== 0]);
        for (const s of [-1.8, 0, 1.8]) mers.push([px - dx * 0.45 + (dz !== 0 ? s : 0), h + 0.45, pz - dz * 0.45 + (dx !== 0 ? s : 0)]);
      }
    }
    const wI = new THREE.InstancedMesh(winGeo, darkM, Math.max(1, wins.length)); const mI = new THREE.InstancedMesh(merGeo, extM, Math.max(1, mers.length));
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc1 = V(1, 1, 1);
    wins.forEach((w, k) => { q.setFromAxisAngle(V(0, 1, 0), w[3] ? Math.PI / 2 : 0); mm.compose(V(w[0], w[1], w[2]), q, sc1); wI.setMatrixAt(k, mm); });
    mers.forEach((w, k) => { mm.makeTranslation(w[0], w[1], w[2]); mI.setMatrixAt(k, mm); });
    cr.g.add(wI); cr.g.add(mI); cr.details = [wI, mI];
  });
  const CENTER = crosses.find(c => c.a === 0 && c.b === 0);
  // courtyards: floors, stairs, bridges
  const inner = new THREE.Group(); bld.add(inner);
  const stairs = [];
  courts.forEach(ct => {
    const f = kit.box(inner, [C, 0.1, C], 0xe8a0b0, [ct.x * C, 0.02, ct.z * C]); f.material = floorM;
    if (ct.k % 3 === 0) {
      const alongX = isCross(ct.x, ct.z + 1) || isCross(ct.x, ct.z - 1); const side = isCross(ct.x, ct.z - 1) ? -1 : 1;
      const st = { ct, alongX, side, steps: 8 };
      for (let k = 0; k < 8; k++) { const hh = (k + 1) * 0.75; const u = -2.2 + k * 0.62; const b = alongX ? kit.box(inner, [0.62, hh, 1.6], 0x8a5ac0, [ct.x * C + u, 0, ct.z * C + side * 1.6]) : kit.box(inner, [1.6, hh, 0.62], 0x8a5ac0, [ct.x * C + side * 1.6, 0, ct.z * C + u]); b.material = stairM; }
      stairs.push(st);
    }
    if (isCross(ct.x + 1, ct.z) && isCross(ct.x - 1, ct.z) && ct.k % 2 === 0) kit.box(inner, [C + 0.4, 0.6, 1.6], 0x8a5ac0, [ct.x * C, 8.5, ct.z * C]).material = stairM;
    else if (isCross(ct.x, ct.z + 1) && isCross(ct.x, ct.z - 1) && ct.k % 2 === 1) kit.box(inner, [1.6, 0.6, C + 0.4], 0x8a5ac0, [ct.x * C, 11.5, ct.z * C]).material = stairM;
  });
  // roof pool + sauna on the pool cross
  const poolG = new THREE.Group(); POOL.g.add(poolG);
  { const px = POOL.cx * C, pz = POOL.cz * C; kit.box(poolG, [14.6, 0.5, 4.6], 0xf2ece0, [px, 15, pz]); const w = kit.box(poolG, [13.4, 0.3, 3.6], 0x3ab0e0, [px, 15.3, pz]); w.material = new THREE.MeshStandardMaterial({ color: 0x3ab8e8, roughness: 0.15, metalness: 0.1, emissive: 0x0a3050 }); kit.box(poolG, [3, 2.6, 3], 0x8a5a3a, [px, 15, pz + 5]); kit.box(poolG, [3.4, 0.3, 3.4], 0x5a3a2a, [px, 17.6, pz + 5]); for (const s of [-1, 1]) for (const k of [0, 1]) kit.box(poolG, [0.9, 0.4, 2.0], 0xffffff, [px + s * 1.2 + k * 0.0, 15, pz - 5 + (k ? 0 : 0)]); }
  // ---------------- the "normal move": white slabs ----------------
  const slabG = new THREE.Group(); scene.add(slabG); slabG.visible = false;
  const makeSlab = (x, z, laundry) => { const g = new THREE.Group(); g.position.set(x, 0, z); slabG.add(g); kit.box(g, [64, 21, 13], 0xf2f0ea, [0, 0, 0]); for (let f = 0; f < 7; f++) { kit.box(g, [64.6, 0.5, 15.5], 0xffffff, [0, 2.6 + f * 3, 0]); kit.box(g, [62, 1.6, 13.4], 0x4a6a80, [0, 1.0 + f * 3, 0]); }
    if (laundry) for (let f = 0; f < 6; f++) for (let k = 0; k < 9; k++) { const cl = kit.box(g, [1.6, 1.4, 0.1], [0xff5a5a, 0x5ab0ff, 0xffe05a, 0xffffff, 0x6ae08a][(k + f) % 5], [-26 + k * 6.5, 3.2 + f * 3 - 1.4, 7.8]); }
    return g; };
  const mainSlab = makeSlab(0, -10, true);
  const coastSlabs = [-150, -80, 80, 150, -220, 220].map((x, k) => { const g = makeSlab(x, -12 + (k % 2) * 6, true); return g; });
  const backSlabs = [-115, -45, 45, 115].map(x => makeSlab(x, 42, false));
  // ---------------- props ----------------
  const ufo = new THREE.Group(); scene.add(ufo); ufo.visible = false;
  { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: 0.7, roughness: 0.2 })); d.scale.set(14, 3, 14); ufo.add(d); const top = new THREE.Mesh(new THREE.SphereGeometry(5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8af0ff, transparent: true, opacity: 0.7, emissive: 0x206070 })); top.position.y = 1.5; ufo.add(top); for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe05a })); l.position.set(Math.cos(k * Math.PI / 4) * 12, -0.6, Math.sin(k * Math.PI / 4) * 12); ufo.add(l); } const beam = new THREE.Mesh(new THREE.CylinderGeometry(4, 16, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xbaffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -21; ufo.add(beam); }
  const dimRod = new THREE.Group(); scene.add(dimRod); dimRod.visible = false;
  { const y = CENTER.cells[0].userData.c.h; kit.box(dimRod, [C, 0.5, 0.5], 0xffd84a, [C * 1, 22, 4.5]); kit.box(dimRod, [0.5, 2.5, 0.5], 0xffd84a, [C * 0.5, 21, 4.5]); kit.box(dimRod, [0.5, 2.5, 0.5], 0xffd84a, [C * 1.5, 21, 4.5]); }

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblCalpe = L('CALPE, SPAIN', [0, 41.8, 0], 7.8, { color: '#ffffff' });
  const lblSlab = L('WHITE SLAB', [0, 34.8, -10], 7.2, { color: '#ffffff' });
  const lblSame = L('SAME · SAME · SAME', [0, 40.4, 10], 8.5, { color: '#ffd84a' });
  const lblKasbah = L('KASBAH', [0, 36.2, 0], 7.8, { color: '#ffd84a' });
  const lblCross = L('GREEK CROSS', [0, 28, 0], 5, { color: '#ffd84a' });
  const lbl5 = L('5 M', [C, 26, 4.5], 4, { color: '#ffffff' });
  const lbl50 = L('50 FLATS', [0, 37.6, 0], 7.8, { color: '#ffd84a' });
  const lblPris = L('PRISON YARD?', [0, 33.4, 0], 6.5, { color: '#c0c4c8' });
  const lblRed = L('RED OUTSIDE', [0, 36.2, 0], 7.2, { color: '#ff5a4a', stroke: '#ffffff' });
  const lblBlue = L('BLUE INSIDE', [0, 0, 0], 3.2, { color: '#6ab0ff', stroke: '#ffffff' });
  const lblPool = L('ROOF POOL', [POOL.cx * C, 26, POOL.cz * C], 5, { color: '#6ad0ff', stroke: '#ffffff' });
  const lblSauna = L('SAUNA', [POOL.cx * C, 21.5, POOL.cz * C + 5], 2.8, { color: '#ffffff' });
  const lbl1973 = L('1973', [0, 48.8, 0], 8.5, { color: '#ffd84a' });
  const lblSci = L('SCI-FI SET?', [0, 40.4, 0], 5.2, { color: '#8af0ff' });
  const lblWall = L('ONE RED WALL', [0, 37.6, 0], 7.8, { color: '#ff5a4a', stroke: '#ffffff' });
  const lblPuz = L('...PUZZLE INSIDE', [0, 30.6, 0], 4.9, { color: '#6ab0ff', stroke: '#ffffff' });
  const title = L('LA MURALLA ROJA', [0, 44.6, 0], 8.5, { color: '#ffffff' });
  const sub = L('RICARDO BOFILL · CALPE · 1973', [0, 37.6, 0], 3.6, { color: '#ffd84a' });
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const gBub = kit.bubble(scene, 'Which way?', [0, 0, 0], 1.8); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // Gus's stair and the courtyard the camera dives into
  const GS = stairs.find(s => Math.abs(s.ct.x) + Math.abs(s.ct.z) <= 4) || stairs[0];
  const gsPos = u => { const k = Math.min(7, Math.floor(u * 8)); const hh = (k + 1) * 0.75; const v = -2.2 + u * 4.96; return GS.alongX ? V(GS.ct.x * C + v, hh, GS.ct.z * C + GS.side * 1.6) : V(GS.ct.x * C + GS.side * 1.6, hh, GS.ct.z * C + v); };
  const DC = courts.reduce((best, c) => (Math.abs(c.x) + Math.abs(c.z) < Math.abs(best.x) + Math.abs(best.z) ? c : best), courts[0]);
  lblBlue.position.set(DC.x * C, 26, DC.z * C);

  // ---------------- animation ----------------
  const sand = new THREE.Color(0xd8c8b0), grey = new THREE.Color(0x7a7a80), red = new THREE.Color(0xc0403a), roofRed = new THREE.Color(0xd8705a), pink = new THREE.Color(0xe8a0b0), violet = new THREE.Color(0x8a5ac0);
  const tmpC = new THREE.Color();
  on(t => {
    const teaser = t < T0(iSlab) - 0.15;
    setGolden(t >= T0(iFin) ? prog(t, T0(iFin), 1.5) * 0.8 : 0);
    // slabs
    vis(slabG, t, T0(iSlab) - 0.15, T0(iTrick) + D(iTrick) * 0.5);
    if (slabG.visible) { pop(mainSlab, t, T0(iSlab) - 0.15, 0.6); coastSlabs.forEach((g, k) => { g.visible = t >= T0(iLaun) + 0.2 + k * 0.12; if (g.visible) pop(g, t, T0(iLaun) + 0.2 + k * 0.12); }); backSlabs.forEach((g, k) => { g.visible = t >= T0(iLaun) + 0.5 + k * 0.12; if (g.visible) pop(g, t, T0(iLaun) + 0.5 + k * 0.12); }); const s = t >= T0(iTrick) ? 1 - prog(t, T0(iTrick) + 0.1, D(iTrick) * 0.4) : 1; slabG.scale.y = Math.max(0.001, s); }
    // building phases
    bld.visible = teaser || t >= T0(iFort);
    const rise = teaser ? 1 : prog(t, T0(iFort) + 0.1, D(iFort) * 0.85, ease.out);
    crosses.forEach((cr, ci) => {
      let s = 1, off = 0;
      if (!teaser && t < T0(iFun) + 0.01) { const dd = Math.hypot(cr.cx, cr.cz) / 10; s = clamp01(rise * 1.6 - dd * 0.6); }
      if (t >= T0(iCross) && t < T0(iMaze)) s = cr === CENTER ? 1 : 0;
      if (t >= T0(iMaze) && cr !== CENTER) { const k = prog(t, T0(iMaze) + 0.1 + ci * 0.09, 0.7, ease.out); off = 1 - k; s = k > 0 ? 1 : 0; }
      cr.g.visible = s > 0.001;
      cr.cells.forEach(m => (m.scale.y = Math.max(0.001, s)));
      cr.g.position.copy(cr.fly).multiplyScalar(off);
      const det = (teaser || (t >= T0(iFun) && (t < T0(iCross) || t >= T0(iMaze)) && off < 0.01) || (cr === CENTER && t >= T0(iFun))) && s > 0.99;
      cr.details.forEach(d => (d.visible = det));
    });
    inner.visible = teaser || t >= T0(iMaze) + D(iMaze) * 0.7 || (t >= T0(iFun) && t < T0(iCross));
    poolG.visible = teaser || t >= T0(iMaze) + D(iMaze) * 0.5;
    // colours: sand -> grey (prison) -> red outside -> blue inside
    const greyK = t >= T0(iPris) && t < T0(iRed) + 0.6 ? prog(t, T0(iPris) + 0.2, 0.8) : 0;
    const redK = teaser || t >= T0(iRed) ? (teaser ? 1 : prog(t, T0(iRed) + 0.3, 0.9)) : 0;
    const blueK = teaser || t >= T0(iBlue) ? (teaser ? 1 : prog(t, T0(iBlue) + 0.2, 1.0)) : 0;
    tmpC.copy(sand).lerp(grey, greyK).lerp(red, redK); extM.color.copy(tmpC);
    roofM.color.copy(sand).lerp(grey, greyK).lerp(roofRed, redK);
    intMs.forEach((m, k) => m.color.copy(tmpC).lerp(intBase[k], blueK));
    floorM.color.copy(sand).lerp(grey, greyK).lerp(pink, blueK); stairM.color.copy(sand).lerp(grey, greyK).lerp(violet, blueK);
    // UFO
    show(ufo, t, T0(iYear) + D(iYear) * 0.45, T0(iFin)); if (ufo.visible) { const k = prog(t, T0(iYear) + D(iYear) * 0.45, 0.8, ease.out); ufo.position.set(lerp(-80, 0, k), 64 + Math.sin(t * 3) * 1.5, lerp(-60, 0, k)); ufo.rotation.y = t * 2; }
    show(dimRod, t, T0(iCross) + D(iCross) * 0.3, T0(iMaze));
    // labels
    show(lblCalpe, t, T0(iCliff) + 0.3, T0(iSlab));
    show(lblSlab, t, T0(iSlab) + 0.4, T0(iLaun)); show(lblSame, t, T0(iLaun) + 0.4, T0(iTrick));
    show(lblKasbah, t, T0(iFort) + D(iFort) * 0.5, T0(iFun));
    show(lblCross, t, T0(iCross) + 0.3, T0(iMaze)); show(lbl5, t, T0(iCross) + D(iCross) * 0.3, T0(iMaze));
    show(lbl50, t, T0(iMaze) + D(iMaze) * 0.55, T0(iPris));
    show(lblPris, t, T0(iPris) + 0.4, T0(iRed)); show(lblRed, t, T0(iRed) + 0.5, T0(iIn));
    show(lblBlue, t, T0(iBlue) + D(iBlue) * 0.55, T0(iRoof));
    show(lblPool, t, T0(iRoof) + 0.4, T0(iYear)); show(lblSauna, t, T0(iRoof) + D(iRoof) * 0.5, T0(iYear));
    show(lbl1973, t, T0(iYear) + 0.3, T0(iFin)); show(lblSci, t, T0(iYear) + D(iYear) * 0.55, T0(iFin));
    show(lblWall, t, T0(iPuz) + 0.3, T0(iGus)); show(lblPuz, t, T0(iPuz) + D(iPuz) * 0.55, T0(iGus));
    show(title, t, T0(iOut) + 0.3, 1e9); show(sub, t, T0(iOut) + 0.8, 1e9);
    // Gus wanders the stairs, then perches on a merlon
    const gOn = t >= T0(iGus) && t < T0(iOut) || t >= T0(iOut) + D(iOut) * 0.45;
    gus.visible = gOn;
    if (t >= T0(iGus) && t < T0(iOut)) { const e = (t - T0(iGus)) / 0.9; const i0 = Math.floor(e) % 4, i1 = (i0 + 1) % 4, f = e - Math.floor(e); const A = CENTER.cells[1 + i0], B = CENTER.cells[1 + i1]; const hf = Math.min(1, f * 1.6); gus.position.set(lerp(A.position.x, B.position.x, hf), lerp(A.userData.c.h, B.userData.c.h, hf) + 0.2 + Math.sin(hf * Math.PI) * 6, lerp(A.position.z, B.position.z, hf)); gus.rotation.y = Math.atan2(B.position.x - A.position.x, B.position.z - A.position.z) + (f > 0.65 ? Math.sin(t * 8) * 0.8 : 0); gus.userData.flap(t, hf < 1); }
    else if (gOn) { const c = CENTER.cells[0]; gus.position.set(c.position.x, c.userData.c.h + 1.1, c.position.z - 1.6); gus.rotation.y = Math.PI + Math.sin(t * 2) * 0.5; gus.userData.flap(t, false); }
    gBub.position.copy(gus.position).add(V(0, 3, 0)); show(gBub, t, T0(iGus) + D(iGus) * 0.4, T0(iOut));
    next.position.copy(gus.position).add(V(0, 3.4, 0)); show(next, t, T0(iOut) + D(iOut) * 0.5, 1e9);
  });

  const CENTER_TOP = Math.max(...CENTER.cells.map(m => m.userData.c.h));
  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  const P = Math.PI;
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); const a = lerp(P + 2.2, P + 0.5, k), r = lerp(120, 62, k); return { pos: [Math.sin(a) * r, lerp(45, 24, k), Math.cos(a) * r], look: [0, lerp(4, 10, k), 0] }; });
  orb(T0(iSlab), [0, 0, 0], 75, 60, 12, 32, P + 1.6, P - 0.5, 10);
  dir.follow(T0(iProb), (t, u) => ({ pos: [lerp(34, 18, u), lerp(16, 13, u), lerp(-72, -48, u)], look: [0, 10, -10] }));
  dir.follow(T0(iLaun), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-100, 70, k), lerp(55, 40, k), lerp(110, 95, k)], look: [lerp(-30, 25, k), 8, 0] }; });
  orb(T0(iTrick), [0, 0, 0], 150, 130, 60, 45, P + 1.1, P - 0.4, 10);
  orb(T0(iFort), [0, 0, 0], 75, 55, 8, 28, P - 1.4, P + 0.7, 10);
  dir.follow(T0(iFun), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-50, -12, k), lerp(40, 100, k), lerp(-70, -40, k)], look: [0, 0, 0] }; });
  orb(T0(iCross), [0, 0, 0], 26, 20, 26, 22, -1.0, 2.6, 8);
  orb(T0(iMaze), [0, 0, 0], 70, 52, 60, 42, 0.8, 3.2, 4);
  orb(T0(iPris), [0, 0, 0], 60, 48, 30, 18, P + 1.0, P - 0.6, 8);
  orb(T0(iRed), [0, 0, 0], 85, 65, 6, 22, P - 1.3, P + 0.6, 12);
  dir.follow(T0(iIn), (t, u) => { const k = ease.inOut(u); const cx = DC.x * C, cz = DC.z * C; return { pos: [lerp(cx + 45, cx + 1, k), lerp(60, 34, k), lerp(cz - 40, cz - 1, k)], look: [cx, 0, cz] }; });
  orb(T0(iBlue), [DC.x * C, 0, DC.z * C], 16, 9, 36, 30, 0.3, 1.6, 2);
  orb(T0(iRoof), [POOL.cx * C, 0, POOL.cz * C], 32, 26, 26, 20, P - 1.0, P + 0.9, 15);
  orb(T0(iYear), [0, 0, 0], 75, 60, 20, 38, P + 1.4, P - 0.8, 20);
  dir.follow(T0(iFin), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-150, -110, k), lerp(-5, 35, k), lerp(-150, -120, k)], look: [0, 12, 0] }; });
  orb(T0(iPuz), [0, 0, 0], 85, 65, 2, 16, P - 1.4, P + 1.0, 12);
  orb(T0(iGus), [0, 0, 0], 22, 17, CENTER_TOP + 10, CENTER_TOP + 6, P + 0.4, P - 0.6, CENTER_TOP - 4);
  orb(T0(iOut), [0, 0, 0], 95, 80, 16, 36, P + 1.6, P - 0.4, 18, { ease: ease.inOut, drift: 0 });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(iCliff) + 0.3, T0(iSlab) + 0.4, T0(iLaun) + 0.4, T0(iFort) + D(iFort) * 0.5, T0(iCross) + 0.3, T0(iMaze) + D(iMaze) * 0.55, T0(iPris) + 0.4, T0(iRed) + 0.5, T0(iBlue) + D(iBlue) * 0.55, T0(iRoof) + 0.4, T0(iYear) + 0.3, T0(iPuz) + 0.3, T0(iGus) + D(iGus) * 0.4, T0(iOut) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(iProb) + 0.1, type: 'thud' }); sfx.push({ t: T0(iTrick) + 0.2, type: 'ding' }); sfx.push({ t: T0(iYear) + D(iYear) * 0.45, type: 'ding' });
  for (let k = 0; k < 12; k += 4) sfx.push({ t: T0(iMaze) + 0.1 + (k + 1) * 0.09 + 0.6, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

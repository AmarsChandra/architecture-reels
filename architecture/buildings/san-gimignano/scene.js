// San Gimignano towers: scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEBUG = false;

  // ---------------- textures / materials ----------------
  const stTower = L.stoneTex(rng, [196, 176, 142], '#6a5a46', 11, 6, 3);
  const stHouse = L.stoneTex(rng, [214, 192, 160], '#8a7660', 12, 5, 4);
  const stHouse2 = L.stoneTex(rng, [200, 160, 122], '#7a6048', 13, 5, 4);
  const roofT = L.roofTex(rng, 9), cob = L.cobbleTex(rng, 7);
  const mapMat = (tex, rx, ry, extra = {}) => { const m = new THREE.MeshStandardMaterial({ map: L.texRep(tex, rx, ry), roughness: 0.92, ...extra }); return m; };
  const darkM = L.fm(kit, 0x2b241d), woodM = L.fm(kit, 0x8a6038), woodD = L.fm(kit, 0x6b4a2e);

  // ---------------- world: hill, countryside, walls ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: L.texRep(L.grassTex(rng, 5, '#a3c46e'), 120, 120), roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -26; ground.receiveShadow = true; scene.add(ground);
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(132, 190, 26, 28), new THREE.MeshStandardMaterial({ map: L.texRep(L.grassTex(rng, 6, '#9cbb63'), 10, 2), roughness: 0.95, flatShading: true }));
  hill.position.y = -13; hill.receiveShadow = true; scene.add(hill);
  const townFloor = new THREE.Mesh(new THREE.CircleGeometry(132, 28), new THREE.MeshStandardMaterial({ map: L.texRep(cob, 60, 60), roughness: 0.95 }));
  townFloor.rotation.x = -Math.PI / 2; townFloor.position.y = 0.01; townFloor.receiveShadow = true; scene.add(townFloor);
  const rW = rng(31);
  // town walls
  const wallM = mapMat(stHouse, 3, 1);
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, R = 126;
    const w = kit.box(scene, [20.5, 8, 2.2], 0, [Math.sin(a) * R, 0, Math.cos(a) * R], { material: wallM }); w.rotation.y = a;
    for (let k = -4; k <= 4; k += 2) { const c = kit.box(scene, [1.1, 1.2, 2.2], 0, [Math.sin(a) * R + Math.cos(a) * k, 8, Math.cos(a) * R - Math.sin(a) * k], { material: wallM }); c.rotation.y = a; }
  }
  // countryside: vineyards, cypress lines, olive trees, road with carts
  const vineM = L.fm(kit, 0x5f8a3c);
  for (let p = 0; p < 26; p++) {
    const a = rW() * Math.PI * 2, R = 230 + rW() * 260, cx = Math.sin(a) * R, cz = Math.cos(a) * R, rot = rW() * 3;
    const g = new THREE.Group(); g.position.set(cx, -26, cz); g.rotation.y = rot; scene.add(g);
    for (let r = 0; r < 12; r++) { const m = new THREE.Mesh(new THREE.BoxGeometry(40, 1.3, 0.8), vineM); m.position.set(0, 0.65, r * 3 - 18); g.add(m); }
  }
  for (let i = 0; i < 70; i++) { const a = rW() * Math.PI * 2, R = 200 + rW() * 300; kit.tree(scene, [Math.sin(a) * R, -26, Math.cos(a) * R], 1.6 + rW()); }
  for (let i = 0; i < 26; i++) { L.cypress(kit, scene, [-196 + i * 0.4, -26, -200 - i * 14], 1.3); L.cypress(kit, scene, [-180 + i * 0.4, -26, -200 - i * 14], 1.3); }
  for (let i = 0; i < 40; i++) { const a = rW() * Math.PI * 2, R = 195 + rW() * 160; L.cypress(kit, scene, [Math.sin(a) * R, -26, Math.cos(a) * R], 1.2 + rW() * 0.6); }
  kit.box(scene, [10, 0.2, 600], 0xcdb48a, [-188, -26, -480]);

  // ---------------- town layout ----------------
  const HX = 14, HZ = 7, HW = 6;                       // hero family tower
  const PZ = new THREE.Vector3(-30, 0, -45);           // piazza with cistern
  const TG = { x: -64, z: -45, W: 9 };                 // Torre Grossa (town tower)
  const reserve = [
    [-125, -5, 125, 5],          // main street
    [-65, -125, -57, 125],       // cross street... (west)
    [-56, -70, -4, -20],         // piazza
    [0, -28, 34, -5],            // piazzetta south of the hero tower
    [0, 4, 36, 28],              // hero block
  ];
  const inRes = (x, z, pad = 0) => reserve.some(([x0, z0, x1, z1]) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad);

  // towers: { x, z, W, h1, h2, kind }
  const towers = [];
  const addT = (x, z, W, h1, h2, kind = 'gen', extra = {}) => { const t = { x, z, W, h1, h2, kind, ...extra }; towers.push(t); return t; };
  const N1 = addT(27.5, 7, 7, 38, 38, 'n1'), N2 = addT(14, 20, 6, 34, 34, 'n2');
  const TGt = addT(TG.x, TG.z, TG.W, 24, 24, 'tg');
  const RG = addT(-20, -78, 7, 45, 51, 'gen', { surv: true });
  const TA = addT(40, -40, 6, 30, 30, 'twin'), TB = addT(50, -40, 6, 30, 30, 'twin');
  // hook risers along the main street
  const hookXs = [-92, -80, -66, -48, -34, -20];
  hookXs.forEach((x, i) => addT(x, i % 2 ? -11 : 11, 6.5, 0, 34 + (i * 7) % 18, 'hook', { h1: 36 + (i * 5) % 12, rise: 0.15 + i * 0.42 }));
  const rT = rng(72);
  const keepOut = [[[-10, -24], [6, -7]], [[2, -9], [1, -11]], [[18, -80], [30, -70]], [[44, -51], [42, -48]], [[70, -175], [35, -125]], [[-28, -66], [-29, -60]], [[-28, -115], [-58, -55]], [[60, -175], [-28, -115]]];
  const segD = (x, z, [a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; const k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2); return Math.hypot(x - a[0] - k * dx, z - a[1] - k * dz); };
  let guard = 0;
  while (towers.length < 71 && guard++ < 5000) {
    const a = rT() * Math.PI * 2, R = Math.sqrt(rT()) * 112, x = Math.sin(a) * R, z = Math.cos(a) * R;
    if (inRes(x, z, 5)) continue;
    if (towers.some(t => Math.hypot(t.x - x, t.z - z) < 13)) continue;
    if (keepOut.some(sg => segD(x, z, sg) < 11)) continue;
    const h1 = 16 + rT() * 16; addT(x, z, 5.5 + rT() * 2.5, h1, Math.min(64, h1 + 8 + rT() * 22));
  }
  // survivors: hero (separate) + TG + RG + twins + N1 + 8 more = 14
  [TGt, TA, TB, N1].forEach(t => (t.surv = true));
  towers.filter(t => t.kind === 'gen' && !t.surv).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).filter((t, i) => i % 3 === 0).slice(0, 8).forEach(t => (t.surv = true));
  const nSurv = towers.filter(t => t.surv).length + 1;
  // build tower meshes (rise out of the ground: group.y = h - H)
  const holeGeo = new THREE.BoxGeometry(0.45, 0.45, 0.12);
  towers.forEach((t, i) => {
    const H = t.kind === 'tg' ? 54 : 64;
    const g = new THREE.Group(); g.position.set(t.x, -H, t.z); scene.add(g);
    const m = mapMat(stTower, t.W / 3, H / 3.4, { color: 0xd9d0c2 });
    kit.box(g, [t.W, H, t.W], 0, [0, 0, 0], { material: m });
    kit.box(g, [t.W + 0.5, 0.6, t.W + 0.5], 0, [0, H - 0.6, 0], { material: m });
    for (let y = 8; y < H - 3; y += 5) for (const o of [-t.W / 3, t.W / 3]) for (let f = 0; f < 4; f++) {
      const hm = new THREE.Mesh(holeGeo, darkM), n = [[0, -1], [1, 0], [0, 1], [-1, 0]][f];
      hm.position.set(n[0] * (t.W / 2 + 0.03) + (f % 2 ? 0 : o), y, n[1] * (t.W / 2 + 0.03) + (f % 2 ? o : 0)); hm.rotation.y = f % 2 ? Math.PI / 2 : 0; g.add(hm);
    }
    for (let y = 6; y < H - 6; y += 9) for (let f = 0; f < 4; f++) { const n = [[0, -1], [1, 0], [0, 1], [-1, 0]][f]; const w = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.14), darkM); w.position.set(n[0] * (t.W / 2 + 0.03), y, n[1] * (t.W / 2 + 0.03)); w.rotation.y = f % 2 ? Math.PI / 2 : 0; g.add(w); }
    t.g = g; t.H = H; t.r = rT(); t.sinkH = 8 + rT() * 5;
  });
  // town hall (palazzo) next to Torre Grossa, Rognosa's palazzo
  const palM = mapMat(stHouse2, 4, 2);
  kit.box(scene, [18, 17, 20], 0, [TG.x + 13.5, 0, TG.z + 4], { material: palM });
  for (let k = -3; k <= 3; k++) kit.box(scene, [1.2, 1.6, 20.4], 0, [TG.x + 13.5 + k * 2.4, 17, TG.z + 4], { material: palM });
  kit.box(scene, [16, 13, 14], 0, [RG.x + 11, 0, RG.z], { material: palM });

  // houses on a grid
  const houseMs = [mapMat(stHouse, 2, 2), mapMat(stHouse2, 2, 2), mapMat(stHouse, 2, 2, { color: 0xf3e6cf })];
  const roofM = new THREE.MeshStandardMaterial({ map: L.texRep(roofT, 3, 3), roughness: 0.9, flatShading: true });
  const winGeo = new THREE.BoxGeometry(0.9, 1.3, 0.14);
  const houses = [], rH = rng(19);
  for (let x = -120; x < 120; x += 11) for (let z = -120; z < 120; z += 11) {
    const cx = x + 5.5, cz = z + 5.5;
    if (Math.hypot(cx, cz) > 118 || inRes(cx, cz, 0.5)) continue;
    if (towers.some(t => Math.abs(t.x - cx) < t.W / 2 + 5 && Math.abs(t.z - cz) < t.W / 2 + 5)) continue;
    let x0 = cx - 4.3 - rH() * 0.9, x1 = cx + 4.3 + rH() * 0.9, z0 = cz - 4.3 - rH() * 0.9, z1 = cz + 4.3 + rH() * 0.9;
    for (const [rx0, rz0, rx1, rz1] of reserve) {
      if (x1 <= rx0 || x0 >= rx1 || z1 <= rz0 || z0 >= rz1) continue;
      const cut = [x1 - rx0, rx1 - x0, z1 - rz0, rz1 - z0], k = cut.indexOf(Math.min(...cut));
      if (k === 0) x1 = rx0 - 0.3; else if (k === 1) x0 = rx1 + 0.3; else if (k === 2) z1 = rz0 - 0.3; else z0 = rz1 + 0.3;
    }
    const w = x1 - x0, d = z1 - z0, h = 7 + Math.floor(rH() * 3) * 2.5;
    if (w < 5 || d < 5) continue;
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); scene.add(g);
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: houseMs[Math.floor(rH() * 3)] });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.7072, 1, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(w + 0.8, 2.2, d + 0.8); roof.position.y = h + 1.1; roof.castShadow = true; g.add(roof);
    // windows on faces that look at a street or square
    for (let f = 0; f < 4; f++) {
      const n = [[0, -1], [1, 0], [0, 1], [-1, 0]][f], px = g.position.x + n[0] * ((f % 2 ? w : d) / 2 + 2), pz = g.position.z + n[1] * ((f % 2 ? w : d) / 2 + 2);
      if (!inRes(px, pz)) continue;
      const span = f % 2 ? d : w;
      for (let y = 2; y < h - 1; y += 2.6) for (let o = -span / 2 + 1.6; o < span / 2 - 1; o += 2.4) {
        const wm = new THREE.Mesh(winGeo, darkM); wm.position.set(n[0] * ((f % 2 ? w : d) / 2 + 0.03) + (f % 2 ? 0 : o), y, n[1] * ((f % 2 ? w : d) / 2 + 0.03) + (f % 2 ? o : 0)); wm.rotation.y = f % 2 ? Math.PI / 2 : 0; g.add(wm);
      }
    }
    houses.push(g);
  }
  // cistern in the piazza
  const cisM = mapMat(stHouse, 3, 0.6, { color: 0xf0e4cc });
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 0.35, 8), cisM); cBase.position.set(PZ.x, 0.175, PZ.z); cBase.receiveShadow = cBase.castShadow = true; scene.add(cBase);
  const cis = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 1.1, 8), cisM); cis.position.set(PZ.x, 0.35 + 0.55, PZ.z); cis.castShadow = cis.receiveShadow = true; scene.add(cis);
  const cisTop = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.12, 8), L.fm(kit, 0xe8dcc4)); cisTop.position.set(PZ.x, 1.51, PZ.z); scene.add(cisTop);
  for (const s of [1, -1]) kit.box(scene, [0.5, 3.4, 0.5], 0xe8dcc4, [PZ.x + 2.3 * s, 1.45, PZ.z + 0.6]);
  kit.box(scene, [5.6, 0.5, 0.6], 0xe8dcc4, [PZ.x, 4.85, PZ.z + 0.6]);
  const cisRimY = 1.57;
  // hero lot stone pile + family (hook)
  const pile = new THREE.Group(); pile.position.set(HX, 0, HZ); scene.add(pile);
  for (let i = 0; i < 9; i++) kit.box(pile, [1.4, 0.9, 1.0], 0xd9c9a8, [(i % 3 - 1) * 1.5, Math.floor(i / 3) * 0.9, (Math.floor(i / 3) % 2) * 0.4 - 0.2]);
  const family = [[-3, 2], [-2, 3.2], [3.5, 2.6]].map(([x, z]) => kit.person(pile, [x, 0, z]));

  // street life
  const walkers = [];
  for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1; walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: (i * 41) % 240, z: side * (1.6 + (i % 3) * 0.8), v: side * (1.1 + (i % 4) * 0.25) }); }
  const plazaPeople = kit.crowd(scene, 22, [PZ.x - 18, PZ.z - 16, PZ.x + 18, PZ.z + 18], 0, 8).filter(p => { const ok = Math.hypot(p.position.x - PZ.x, p.position.z - PZ.z) > 5 && !(Math.abs(p.position.x - PZ.x) < 11 && p.position.z < PZ.z); if (!ok) p.parent.remove(p); return ok; });
  const carts = [];
  for (let i = 0; i < 5; i++) carts.push({ c: L.cart(kit, scene, i % 2 ? 0xd9c9a8 : 0xc9b48a), x0: i * 52, v: i % 2 ? -2.2 : 2.6, z: i % 2 ? 2.6 : -2.6 });

  // ---------------- hero tower ----------------
  const NC = 25, CH = 2;
  const heroM = mapMat(stTower, 1.6, 0.45, { color: 0xffe2b0 }); heroM.transparent = false;
  const solidM = kit.mat(0xffa94d, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0.35 });
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const hero = new THREE.Group(); hero.position.set(HX, 0, HZ); scene.add(hero);
  const courses = [];
  for (let c = 0; c < NC; c++) {
    const g = new THREE.Group(); g.position.y = c * CH; hero.add(g);
    const walls = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(unit, heroM); m.castShadow = m.receiveShadow = true; g.add(m); return m; });
    const y = c * CH, fin = c < 3 ? 3 : y < 20 ? 2.35 : lerp(2.35, 1.0, (y - 20) / 30);
    courses.push({ g, walls, fin });
  }
  const setThick = (cc, w) => {
    w = Math.min(w, HW / 2); const inner = Math.max(0.001, HW - 2 * w);
    cc.walls[0].scale.set(HW, CH, w); cc.walls[0].position.set(0, CH / 2, -HW / 2 + w / 2);
    cc.walls[1].scale.set(HW, CH, w); cc.walls[1].position.set(0, CH / 2, HW / 2 - w / 2);
    cc.walls[2].scale.set(w, CH, inner); cc.walls[2].position.set(-HW / 2 + w / 2, CH / 2, 0);
    cc.walls[3].scale.set(w, CH, inner); cc.walls[3].position.set(HW / 2 - w / 2, CH / 2, 0);
  };
  const capM = kit.box(hero, [HW + 0.5, 0.5, HW + 0.5], 0, [0, 0, 0], { material: heroM });
  // wooden floor + resident for the section view
  const secFloor = kit.box(hero, [1.4, 0.2, 1.4], 0xa8783e, [0, 11.6, 0]);
  const resident = kit.person(hero, [0, 11.8, 0], 0.85);
  // putlog holes, beams, planks
  const FN = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const holes = [], beams = [], planks = [];
  for (let y = 8; y <= 48; y += 4) for (let f = 0; f < 4; f++) {
    const n = FN[f];
    for (const o of [-1.9, 0, 1.9]) {
      const px = n[0] * (HW / 2 + 0.03) + (f % 2 ? 0 : o), pz = n[1] * (HW / 2 + 0.03) + (f % 2 ? o : 0);
      const h = new THREE.Mesh(holeGeo, darkM); h.position.set(px, y, pz); h.rotation.y = f % 2 ? Math.PI / 2 : 0; hero.add(h); holes.push({ m: h, y });
      const bm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1.8), woodM); bm.rotation.y = f % 2 ? Math.PI / 2 : 0; bm.castShadow = true;
      bm.userData = { y, px, pz, n }; hero.add(bm); beams.push(bm);
    }
    const pl = new THREE.Mesh(new THREE.BoxGeometry(f % 2 ? 1.5 : HW + 3, 0.16, f % 2 ? HW : 1.5), woodD); pl.castShadow = true;
    pl.position.set(n[0] * (HW / 2 + 0.85), y + 0.24, n[1] * (HW / 2 + 0.85)); pl.userData = { y }; hero.add(pl); planks.push(pl);
  }
  const masons = [0, 1, 2].map(() => kit.person(hero, [0, 0, 0], 0.95));
  const blockOnRope = kit.box(hero, [1.2, 0.7, 0.8], 0xd9c9a8, [0, 0, 0]);
  // balconies (front face y 12/24, east face y 12/24)
  const balconies = [];
  for (const [f, y] of [[0, 12], [0, 24], [1, 12], [1, 24], [3, 18]]) {
    const n = FN[f], g = new THREE.Group(); hero.add(g);
    kit.box(g, [f % 2 ? 1.6 : HW - 0.6, 0.25, f % 2 ? HW - 0.6 : 1.6], 0x9a6a3a, [0, 0, 0]);
    const rl = [f % 2 ? 0.12 : HW - 0.6, 1.0, f % 2 ? HW - 0.6 : 0.12];
    kit.box(g, rl, 0x6b4a2e, [n[0] * 0.75, 0.25, n[1] * 0.75]);
    g.userData = { n, y, f }; g.visible = false; balconies.push(g);
  }
  // street door, raised door, stair
  const door = kit.box(hero, [1.6, 2.7, 0.2], 0x3a2a1c, [0, 0, -HW / 2 - 0.02]);
  const doorFrame = kit.box(hero, [2.2, 3.1, 0.12], 0xe8dcc4, [0, 0, -HW / 2 + 0.02]);
  const doorFill = kit.box(hero, [1.75, 2.8, 0.3], 0, [0, 0, -HW / 2 - 0.05], { material: heroM });
  const upDoor = kit.box(hero, [0.2, 2.4, 1.4], 0x3a2a1c, [-HW / 2 - 0.05, 7, 0]);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), kit.mat(0xffd27a, { unique: true, emissive: 0xffb040, emissiveIntensity: 2 })); lantern.position.set(-HW / 2 - 0.4, 9.8, 1.1); hero.add(lantern);
  const lanternL = new THREE.PointLight(0xffb050, 0, 30, 1.5); lanternL.position.copy(lantern.position); hero.add(lanternL);
  const stairPiv = new THREE.Group(); stairPiv.position.set(-HW / 2 - 0.1, 7, 0); hero.add(stairPiv);
  const SL = Math.hypot(6, 7), SA = Math.atan2(7, 6);
  const stair = new THREE.Group(); stairPiv.add(stair);
  kit.box(stair, [SL, 0.25, 1.3], 0x8a6038, [-SL / 2, -0.25, 0], { center: true });
  for (let k = 1; k < 12; k++) { const s = kit.box(stair, [0.18, 0.3, 1.3], 0x6b4a2e, [-k * SL / 12, 0, 0], { center: true }); }
  // walkways to neighbours
  const walks = [
    { a: [HX + HW / 2, 12, HZ], b: [N1.x - N1.W / 2, 12, HZ] },
    { a: [HX + HW / 2, 24, HZ], b: [N1.x - N1.W / 2, 24, HZ] },
    { a: [HX, 18, HZ + HW / 2], b: [N2.x, 18, N2.z - N2.W / 2] },
  ].map((w, i) => {
    const g = new THREE.Group(); g.position.set(...w.a); scene.add(g);
    const len = Math.hypot(w.b[0] - w.a[0], w.b[2] - w.a[2]), along = new THREE.Vector3(w.b[0] - w.a[0], 0, w.b[2] - w.a[2]).normalize();
    g.rotation.y = Math.atan2(-along.z, along.x);
    const inner = new THREE.Group(); g.add(inner);
    kit.box(inner, [len, 0.25, 1.4], 0x9a6a3a, [len / 2, -0.25, 0]);
    for (const s of [1, -1]) kit.box(inner, [len, 0.1, 0.1], 0x6b4a2e, [len / 2, 1.0, 0.65 * s]);
    for (let k = 0; k <= 4; k++) for (const s of [1, -1]) kit.box(inner, [0.1, 1.0, 0.1], 0x6b4a2e, [k * len / 4, 0, 0.65 * s]);
    const p = kit.person(inner, [0, 0, 0], 0.9);
    return { g, inner, len, p, i };
  });
  // load arrows + cracks + dust (S2)
  const arrowM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const arrows = [[-1.6, -1], [1.6, -1], [0, -1]].map(([x]) => { const g = new THREE.Group(); hero.add(g); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3, 8), arrowM); sh.position.y = 1.5; const hd = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 10), arrowM); hd.rotation.x = Math.PI; g.add(sh, hd); g.position.set(x, 0, -HW / 2 - 1.0); return g; });
  const crackM = kit.mat(0x1d1814, { unique: true });
  const crackPts = [[[-2.2, 0.2], [-1.6, 1.4], [-1.9, 2.6], [-1.1, 3.8], [-1.3, 5.0]], [[1.0, 0.1], [1.5, 1.2], [0.9, 2.2], [1.6, 3.4]], [[2.5, 0.2], [2.1, 1.1], [2.6, 2.0]]];
  const cracks = [];
  crackPts.forEach(line => { for (let k = 0; k < line.length - 1; k++) cracks.push({ r: kit.rod(hero, [line[k][0], line[k][1], -HW / 2 - 0.06], [line[k + 1][0], line[k + 1][1], -HW / 2 - 0.06], 0.07, 0, { material: crackM }), k }); });
  const dust = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0xd8cbb4, { unique: true, transparent: true, opacity: 0.8 })); hero.add(m); dust.push(m); }
  // rival family (tinted)
  const rivalM = kit.mat(0x8e2f2a);
  const rivals = [0, 1, 2, 3].map(i => { const p = kit.person(scene, [0, 0, 0], i === 3 ? 0.7 : 1); p.traverse(o => o.isMesh && (o.material = rivalM)); return p; });

  // limit ceiling at 54 m
  const LIM = 54;
  const limM = new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const limit = new THREE.Group(); scene.add(limit);
  const limPlane = new THREE.Mesh(new THREE.CircleGeometry(120, 32), limM); limPlane.rotation.x = -Math.PI / 2; limPlane.position.y = LIM; limit.add(limPlane);
  const limLineM = kit.mat(0xff3b2e, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0.8 });
  for (let k = -100; k <= 100; k += 25) { const half = Math.sqrt(Math.max(0, 120 * 120 - k * k)); kit.rod(limit, [-half, LIM, k], [half, LIM, k], 0.18, 0, { material: limLineM }); kit.rod(limit, [k, LIM, -half], [k, LIM, half], 0.18, 0, { material: limLineM }); }
  const gagLine = kit.rod(scene, [TA.x - 40, LIM, TA.z + 2.5], [TA.x + 40, LIM, TA.z + 2.5], 0.16, 0, { material: limLineM }); gagLine.visible = false;
  limit.visible = false;
  scene.add(camera);
  const scr = L.scroll(camera, ['TOWN RULE', 'No tower taller', "than the town's"], 13, 7.2);
  scr.position.set(0, 12.6, -20); scr.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const gWings = gus.children.filter(o => o.isGroup);
  const GF = new THREE.Vector3(PZ.x, cisRimY, PZ.z - 2.0);   // final perch on the cistern rim

  // labels
  const lab = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const warn2 = lab('!', [HX - 4.5, 7, HZ - HW / 2 - 1], 2.6, { color: '#ff4a2e', stroke: '#ffffff' });
  const lSolid = lab('SOLID  5–6 m', [HX, 9.5, HZ - HW / 2 - 1], 1.5);
  const lWall = lab('WALLS 2 m+', [HX - 1.2, 17.0, HZ - 1.5], 1.0);
  const lRoom = lab('ROOM ~1 m', [HX + 0.3, 19.3, HZ], 1.0);
  const bWhat = kit.bubble(scene, 'Now what?', [HX + 1.2, 24.6, HZ - 1], 1.5); bWhat.visible = false;
  const warn8 = lab('!', [HX, 7.6, HZ - HW / 2 - 0.5], 1.6, { color: '#ff4a2e', stroke: '#ffffff' });
  const bKnock = kit.bubble(scene, 'Knock knock!', [0, 0, 0], 0.9); bKnock.visible = false;
  const l72 = lab('72 TOWERS', [0, 100, 0], 18);
  const lLimit = lab('LIMIT', [10, LIM + 8, -80], 9, { color: '#ff6a55' });
  const l54 = lab('54 m', [TG.x, LIM + 12, TG.z], 13);
  const l1311 = lab('1311', [TG.x, LIM + 27, TG.z], 11);
  const lUnder = lab('JUST UNDER', [(TA.x + TB.x) / 2, LIM + 7, TA.z], 4.5);
  const warnG = lab('!', [0, 0, 0], 1.4, { color: '#ff4a2e', stroke: '#ffffff' });
  const l14 = lab('14 LEFT', [0, 60, 0], 16);
  const title = lab('SAN GIMIGNANO', [0, 0, 0], 24);
  const sub = lab('Tuscany · Italy', [0, 0, 0], 11);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.9); nextB.visible = false;

  // keep close shots clear: drop any house that blocks a key camera line
  const keyLines = [
    [[-8, 22, -22], [HX, 22, HZ]], [[7, 3, -6], [HX, 3, HZ]], [[2, 6, -10], [HX, 4, HZ]], [[20, 26, -4], [HX, 12, HZ]],
    [[-2, 5, -6], [HX - 3, 6, HZ]], [[2, 7, 0], [HX - 3, 6, HZ]], [[20, 8, -6], [20, 16, 9]], [[21, 26, -2], [18, 20, 12]],
    [[GF.x, GF.y + 2, GF.z - 18], [GF.x, GF.y + 1, GF.z]], [[GF.x + 2, GF.y + 3, GF.z - 14], [GF.x, GF.y + 1, GF.z]],
    [[TA.x + 6, LIM - 1, TA.z - 10], [TA.x, LIM - 2, TA.z]],
  ];
  scene.updateMatrixWorld(true);
  let culled = 0;
  houses.forEach(h => { const ms = []; h.traverse(o => o.isMesh && ms.push(o)); if (keyLines.some(([a, b]) => !kit.isClear(ms, a, b, 0.5))) { h.visible = false; h.userData.culled = true; culled++; } });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const setOp = (m, k) => { const tr = k < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = k; m.depthWrite = k > 0.6; };
  const wrap = (v, a, b) => a + (((v - a) % (b - a)) + (b - a)) % (b - a);

  // tower height over time
  const towerH = (tw, t) => {
    if (tw.kind === 'hook') return tw.h1 * prog(t, tw.rise, 0.7, ease.out) + (tw.h2 > tw.h1 ? (tw.h2 - tw.h1) * prog(t, T0(11) + tw.r * D(11) * 0.7, 0.8, ease.out) : 0);
    if (tw.kind === 'n1') return 38 * prog(t, 2.2, 1.0, ease.out);
    if (tw.kind === 'tg') return lerp(24, 54, prog(t, T0(14) + 0.2, 1.8, ease.out));
    if (tw.kind === 'twin') { const k = prog(t, T0(15) + 0.3 + (tw === TB ? 0.35 : 0), 1.4, ease.out); return lerp(30, 51, k) + Math.sin(clamp(k) * Math.PI) * 0; }
    let h = tw.h1;
    if (tw.kind === 'gen') h = lerp(tw.h1, tw.h2, prog(t, T0(11) + 0.2 + tw.r * D(11) * 0.75, 0.9, ease.out));
    if (h > LIM - 1) h = lerp(h, LIM - 2 - tw.r * 4, prog(t, T0(13) + 1.0 + tw.r * 1.2, 0.6, ease.inOut));
    return h;
  };

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(18) - 0.3, 1.6);
    setGolden(gold);
    const night = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.6) * (1 - prog(t, T1(9) - 0.25, 0.3)) : 0;
    sun.intensity = 2.6 * (1 - 0.7 * night); hemi.intensity = (1.5 - 0.5 * gold) * (1 - 0.5 * night);
    lantern.visible = night > 0.05; lanternL.intensity = night * 40;

    // street life (hide anything right in front of the lens)
    dir.apply(t); const cp = camera.position;
    walkers.forEach((w, i) => { w.p.position.set(wrap(w.x0 + w.v * t, -118, 118), Math.abs(Math.sin(t * 8 + i)) * 0.08, w.z); w.p.visible = w.p.position.distanceTo(cp) > 7; });
    carts.forEach((c, i) => { c.c.position.set(wrap(c.x0 + c.v * t, -115, 115), 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.userData.step(t + i); c.c.visible = c.c.position.distanceTo(cp) > 7; });
    plazaPeople.forEach((p, i) => { p.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.1; });
    family.forEach((p, i) => { p.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.12; });
    pile.visible = t < T0(1) + 0.4;

    // town towers
    towers.forEach(tw => {
      let h = towerH(tw, t);
      if (!tw.surv) h = lerp(h, tw.sinkH, prog(t, T0(17) + 0.3 + tw.r * 2.6, 0.7, ease.inOut));
      tw.g.position.y = h - tw.H; tw.g.visible = h > 0.3;
    });

    // hero tower: S1 stack (thin), S3 thicken + solid, S4 section, S5 half, S6 regrow with scaffold
    let top;
    if (t < T0(1)) top = 0;
    else if (t < T0(3)) top = NC * prog(t, T0(1) + 0.1, D(1) * 0.85, ease.linear);
    else if (t < T0(4)) top = NC;
    else if (t < T0(5)) top = 7;
    else if (t < T0(6)) top = 10;
    else if (t < T0(7)) top = 10 + 15 * prog(t, T0(6) + 0.15, D(6) * 0.85, ease.linear);
    else top = NC;
    const thickK = t < T0(3) ? 0 : prog(t, T0(3) + 0.5, 1.3);
    const xr = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.35) : 0;
    setOp(heroM, 1 - 0.72 * xr);
    courses.forEach((cc, c) => {
      const shown = c < Math.ceil(top - 1e-6);
      cc.g.visible = shown;
      if (!shown) return;
      const drop = c >= top - 1 && t < T0(7) + 0.1 && t >= T0(1) ? (1 - (top - c)) * 1.5 : 0;
      cc.g.position.y = c * CH + Math.max(0, drop);
      setThick(cc, lerp(0.5, cc.fin, thickK));
      cc.walls.forEach(w => (w.material = c < 3 && t >= T0(3) && t < T0(5) ? solidM : heroM));
    });
    solidM.emissiveIntensity = 0.35 + 0.25 * Math.sin(t * 7);
    const topY = Math.ceil(top - 1e-6) * CH;
    capM.visible = top >= NC - 0.01 && t >= T0(1); capM.position.y = NC * CH;
    // S2 shake, arrows, cracks, dust
    hero.rotation.z = t >= T0(2) && t < T0(3) ? Math.sin(t * 30) * 0.004 * prog(t, T0(2) + 1.2, 0.5) : 0;
    arrows.forEach((a, i) => { a.visible = t >= T0(2) && t < T0(3); const u = ((t - T0(2)) * 0.9 + i * 0.33) % 1; a.position.y = lerp(40, 4, u); a.scale.setScalar(1.6); });
    cracks.forEach(c => { const k = t >= T0(2) && t < T0(3) ? prog(t, T0(2) + 1.2 + c.k * 0.35, 0.35, ease.out) : 0; kit.growRod(c.r, k); });
    dust.forEach((d, i) => { const tt = t - (T0(2) + 1.5 + (i % 5) * 0.4); d.visible = t < T0(3) && tt > 0 && tt < 1.6; if (!d.visible) return; const a = i * 2.4; d.position.set(Math.cos(a) * (3.4 + tt * 2.2), 0.4 + tt * 1.2, -HW / 2 - 0.6 + Math.sin(a) * 0.8 - tt); d.scale.setScalar(0.6 + tt * 1.2); d.material.opacity = 0.8 * (1 - tt / 1.6); });
    showPop(warn2, t, T0(2) + 1.4, T0(3));
    showPop(lSolid, t, T0(3) + 1.3, T0(4));
    // S4 section: resident in tiny room
    secFloor.visible = resident.visible = t >= T0(4) && t < T0(5);
    resident.rotation.y = Math.sin(t * 2) * 0.6;
    showPop(lWall, t, T0(4) + 0.9, T0(5)); showPop(lRoom, t, T0(4) + 2.4, T0(5));
    // S5-S6 masons, scaffold
    const scaf = t >= T0(5) && t < T0(7) + 1.0;
    const retract = prog(t, T0(7) + 0.15, 0.7, ease.inOut);
    beams.forEach(b => {
      const u = b.userData; b.visible = scaf && u.y < topY - 0.5 && t < T0(7) + 0.9;
      if (!b.visible) return;
      const L0 = 1.8 * (1 - retract); b.scale.z = Math.max(0.01, L0 / 1.8);
      b.position.set(u.px + u.n[0] * (L0 / 2 - 0.25), u.y, u.pz + u.n[1] * (L0 / 2 - 0.25));
    });
    planks.forEach(p => { const y = p.userData.y; p.visible = scaf && t < T0(7) + 0.2 && y < topY - 0.5 && y >= topY - 9; });
    holes.forEach(h => (h.m.visible = t >= T0(5) && h.y < topY - 0.3));
    const workY = t < T0(6) ? 20 : Math.max(12, Math.floor((topY - 2) / 4) * 4 + 0.32);
    masons.forEach((m, i) => {
      m.visible = t >= T0(5) && t < T0(7);
      if (t < T0(6)) m.position.set(-1.8 + i * 1.8, 20, -HW / 2 + 0.9 + (i % 2) * 0.2);
      else m.position.set(-2 + i * 2, workY, -HW / 2 - 0.85);
      m.position.y += Math.abs(Math.sin(t * 6 + i)) * 0.12; m.rotation.y = Math.sin(t * 2 + i) * 0.8;
    });
    blockOnRope.visible = t >= T0(6) && t < T0(7); blockOnRope.position.set(0, topY + 1.5 + Math.sin(t * 3) * 0.4, -HW / 2 - 0.9); blockOnRope.rotation.y = t;
    showPop(bWhat, t, T0(5) + 0.7, T0(6));
    // S7 balconies
    balconies.forEach((b, i) => {
      const u = b.userData, k = prog(t, T0(7) + 1.0 + i * 0.3, 0.5, ease.back);
      b.visible = t >= T0(7) + 1.0 + i * 0.3;
      const out = HW / 2 + 0.8 * k - 0.8 * (1 - k);
      b.position.set(u.n[0] * out, u.y, u.n[1] * out);
    });
    // S8 door + rivals, S9 door bricked, stair pulled in
    door.visible = doorFrame.visible = t >= T0(8);
    const fillK = prog(t, T0(9) + 0.2, 0.5, ease.out); doorFill.visible = t >= T0(9) + 0.2; doorFill.scale.y = Math.max(0.01, fillK); doorFill.position.y = 0;
    rivals.forEach((p, i) => {
      p.visible = t >= T0(8) && t < T0(9);
      const x = lerp(-6, HX - 2.2, prog(t, T0(8), D(8) * 0.8, ease.linear)) - i * 1.2;
      p.position.set(x, Math.abs(Math.sin(t * 8 + i)) * 0.12, 1.2 + (i % 2) * 1.0); p.rotation.y = 0;
    });
    showPop(warn8, t, T0(8) + 1.6, T0(9));
    bKnock.position.set(rivals[0].position.x - 0.4, 4.6, rivals[0].position.z); showPop(bKnock, t, T0(8) + 2.0, T0(9));
    upDoor.visible = t >= T0(9);
    stairPiv.visible = t >= T0(9) && t < T0(10) + 0.1;
    const pull = prog(t, T0(9) + 1.4, 1.4, ease.inOut);
    stairPiv.rotation.z = lerp(SA, -Math.PI / 2 + 0.05, pull); stair.scale.x = Math.max(0.05, 1 - 0.9 * prog(t, T0(9) + 2.8, 0.6));
    // S10 walkways slide across, people cross
    walks.forEach(w => {
      const k = prog(t, T0(10) + 0.2 + w.i * 0.4, 0.8, ease.out); w.g.visible = t >= T0(10) + 0.2 + w.i * 0.4;
      w.inner.scale.x = Math.max(0.01, k);
      w.p.visible = t >= T0(10) + 1.2 && t < T0(13); w.p.scale.set(1 / Math.max(0.01, k), 1, 1);
      const u = 0.5 + 0.45 * Math.sin((t - T0(10)) * 1.4 + w.i * 2); w.p.position.set(u * w.len, 0, 0);
    });

    // S12 72, S13 rule, S14 Torre Grossa
    showPop(l72, t, (at(/^72/) ?? T0(12) + 1.5) - 0.2, T0(13));
    scr.visible = t >= T0(13) + 0.1 && t < T0(14);
    scr.userData.unroll(prog(t, T0(13) + 0.2, 1.0, ease.out));
    limit.visible = t >= T0(13) + 0.8 && t < T0(17) + 1.5; limPlane.visible = !(t >= T0(16) && t < T0(17)); if (t >= T0(16) && t < T0(17)) limit.visible = false; gagLine.visible = t >= T0(16) && t < T0(17);
    limM.opacity = 0.13 * prog(t, T0(13) + 0.8, 0.5) * (1 - prog(t, T0(17) + 0.5, 1.0));
    limLineM.emissiveIntensity = 0.8 + (t >= T0(16) ? 2.2 * Math.max(0, Math.sin((t - T0(16) - 2.0) * 9)) * (t < T0(16) + 3.2 ? 1 : 0) : 0);
    lLimit.visible = false;
    showPop(l54, t, (at(/^54/) ?? T0(14) + 2.6) - 0.1, T0(15)); showPop(l1311, t, (at(/^1311/) ?? T0(14) + 1.5) - 0.1, T0(15));
    showPop(lUnder, t, T0(15) + 2.0, T0(16));

    // Gus: S16 gag (puff over the limit), S19 final perch
    let gOn = false; nextB.visible = false; warnG.visible = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true;
      const land = prog(t, T0(16), 0.9, ease.out), puff = prog(t, T0(16) + 1.5, 0.7, ease.back) * (1 - prog(t, T0(16) + 3.2, 0.5, ease.inOut));
      gus.scale.setScalar(1.4 * (1 + 0.95 * puff));
      gus.position.set(TA.x + (1 - land) * 8, 51 + (1 - land) * 6, TA.z - 0.6 - (1 - land) * 3);
      gus.rotation.set(0, 1.0 + Math.sin(t * 3) * 0.08 * (land >= 1), 0);
      if (land < 0.98) gus.userData.flap(t, true); else gWings.forEach(w => (w.rotation.x = (1.05 - 0.9 * puff) * w.userData.side));
      warnG.position.set(TA.x + 2.2, LIM + 5.6, TA.z - 1); showPop(warnG, t, T0(16) + 2.0, T0(16) + 3.3);
    } else if (t >= T0(19) - 0.02) {
      gOn = true; gus.scale.setScalar(1.8);
      gus.position.set(GF.x, GF.y + Math.abs(Math.sin(t * 4)) * 0.04, GF.z);
      gus.rotation.set(0, 0.95 + Math.sin(t * 2.2) * 0.07, 0); gWings.forEach(w => (w.rotation.x = (1.05 + 0.1 * Math.max(0, Math.sin(t * 5))) * w.userData.side));
      nextB.position.set(GF.x - 2.3, GF.y + 1.3, GF.z - 0.4); showPop(nextB, t, T0(19) + 0.6, 1e9);
    }
    gus.visible = gOn;

    // S17 14 left, S18 titles
    showPop(l14, t, (at(/^14$/) ?? T0(17) + 3) - 0.1, T0(18));
    title.position.set(-10, 96, -10); sub.position.set(-10, 79, -10);
    showPop(title, t, T0(18) + 0.5, T0(19)); showPop(sub, t, T0(18) + 1.0, T0(19));
  });

  // ---------------- camera ----------------
  const Wd = words || [];
  function at(re) { return (Wd.find(w => re.test(w.w)) || {}).s; }
  const dir = new Director(camera);
  const G = GF, A = TA;
  dir.add({ t0: 0, from: { pos: [-114, 2.7, 1.3], look: [-84, 7, 1.6] }, to: { pos: [-8, 4.5, -1], look: [N1.x, 18, N1.z] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [3, 22, -26], look: [HX, 24, HZ] }, to: { pos: [7, 3.2, -6.5], look: [HX, 3, HZ] }, ease: ease.inOut, push: 0, drift: 0.35 })
    .add({ t0: T0(3), orbit: { center: [HX, 0, HZ], radius: 17, radius2: 13, height: 9, height2: 11, a0: 2.3, a1: 3.9, lookY: 5 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [HX + 6, 22, HZ - 12], look: [HX, 12.8, HZ] }, to: { pos: [HX + 3, 20, HZ - 8.5], look: [HX, 12.6, HZ] }, push: 0, drift: 0.6 })
    .add({ t0: T0(5), orbit: { center: [HX, 20, HZ], radius: 13, radius2: 10, height: 3, height2: 5, a0: 3.7, a1: 2.6, lookY: 1.5 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [HX - 12, 14, HZ - 16], look: [HX, 20, HZ] }, to: { pos: [HX - 13, 46, HZ - 17], look: [HX, 46, HZ] }, ease: ease.inOut, push: 0, drift: 0.4 })
    .add({ t0: T0(7), orbit: { center: [HX, 0, HZ], radius: 24, radius2: 19, height: 9, height2: 22, a0: 3.4, a1: 2.3, lookY: 17 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-8, 2.4, -3], look: [6, 2.2, 3] }, to: { pos: [3, 2.0, -2.5], look: [HX, 2.3, HZ - 3] }, push: 0, drift: 0.2 })
    .add({ t0: T0(9), from: { pos: [HX - 16, 5, HZ - 12], look: [HX - 4, 5, HZ] }, to: { pos: [HX - 13, 8, HZ - 6], look: [HX - 4, 6.5, HZ] }, push: 0, drift: 0.4 })
    .add({ t0: T0(10), from: { pos: [20, 8, -7], look: [20, 15, HZ + 2] }, to: { pos: [22, 27, -4], look: [18, 20, HZ + 6] }, ease: ease.inOut, push: 0, drift: 0.4 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 175, radius2: 150, height: 25, height2: 135, a0: 2.7, a1: 3.9, lookY: 26 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [60, 62, -175], look: [-15, 56, -40] }, to: { pos: [-28, 34, -115], look: [TG.x, 44, TG.z] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(15), from: { pos: [A.x - 22, 34, A.z - 40], look: [A.x + 4, 38, A.z] }, to: { pos: [A.x - 10, 50, A.z - 30], look: [A.x + 4, 50, A.z] }, push: 0, drift: 0.4 })
    .add({ t0: T0(16), from: { pos: [A.x + 4, LIM - 0.3, A.z - 11], look: [A.x, LIM + 3.0, A.z] }, to: { pos: [A.x + 2.2, LIM - 0.6, A.z - 8], look: [A.x, LIM + 2.4, A.z] }, ease: ease.linear, push: 0, drift: 0.5 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 150, radius2: 125, height: 125, height2: 85, a0: 1.3, a1: 0.3, lookY: 10 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [70, 22, -175], look: [-10, 40, 0] }, to: { pos: [35, 16, -125], look: [-10, 42, 0] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(19), from: { pos: [G.x + 2.2, G.y + 2.1, G.z - 15.5], look: [G.x + 0.2, G.y + 4.55, G.z] }, to: { pos: [G.x + 1.6, G.y + 2.0, G.z - 12.5], look: [G.x + 0.15, G.y + 3.95, G.z] }, ease: ease.linear, push: 0, drift: 0.25 });
  dir.punch([T0(2), T0(3), T0(7), at(/^72/), at(/^1311/), at(/^54/), T0(16) + 2.0, at(/^14$/), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  towers.filter(t => t.kind === 'hook').forEach(t => sfx.push({ t: t.rise + 0.55, type: 'thud' }));
  [T0(2) + 1.4, T0(3) + 1.3, T0(4) + 0.9, T0(4) + 2.4, T0(5) + 0.7, T0(8) + 1.6, T0(8) + 2.0, (at(/^72/) ?? T0(12)) - 0.2, T0(13) + 1.0, (at(/^1311/) ?? T0(14)) - 0.1, (at(/^54/) ?? T0(14)) - 0.1, T0(15) + 2.0, T0(16) + 2.0, (at(/^14$/) ?? T0(17)) - 0.1, T0(18) + 0.5, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.2, type: 'thud' }, { t: T0(9) + 0.5, type: 'thud' }, { t: T0(9) + 2.6, type: 'thud' }, { t: T0(7) + 1.0, type: 'ding' }, { t: T0(14) + 1.9, type: 'ding' }, { t: T0(15) + 1.6, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`san-gimignano: ${towers.length + 1} towers, ${nSurv} survivors, ${houses.length} houses (${culled} culled)`);
  if (DEBUG) {
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(19)) { dir.apply(t); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox(t))); } });
    window.gusBox = t => { const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera)); const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: +((Math.max(...xs) - Math.min(...xs)) / 2).toFixed(3), cy: +((1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2).toFixed(3), top: +((1 - Math.max(...ys)) / 2).toFixed(3), bot: +((1 - Math.min(...ys)) / 2).toFixed(3) }; };
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

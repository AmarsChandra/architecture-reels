// Tower of Hercules (A Coruña): scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEBUG = false;

  const WL = -8;                                   // sea level (cliff tops are y = 0)
  // ---------------- world ----------------
  kit.water(scene, [4000, 4000], [0, WL - 0.4, 0]);
  const seaM = L.sea(scene, 460, 115, 0x3f86ad);
  const headland = [[-70, 62], [-96, 22], [-88, -28], [-62, -70], [-22, -92], [24, -86], [64, -60], [90, -22], [86, 30], [72, 72], [118, 112], [420, 150], [420, 950], [-420, 950], [-420, 150], [-112, 112]];
  const landM = L.land(kit, scene, headland, 14, 0x93c472, 0x8c8478);
  { const gt = L.grassTex(rng, 5); gt.repeat.set(1 / 9, 1 / 9); const gm = new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 }); landM.material = [gm, landM.material[1]]; }
  const stA = L.stoneTex(rng, [160, 144, 120], '#4d4236', 11), stS = L.stoneTex(rng, [236, 226, 204], '#a89a80', 12, 6, 3);
  const rR = rng(41);
  // boulders along the headland cliffs
  for (let e = 0; e < 11; e++) {
    const [x0, z0] = headland[e], [x1, z1] = headland[e + 1];
    const len = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / len, nz = -(x1 - x0) / len;
    for (let d = 0; d < len; d += 7 + rR() * 5) {
      const k = d / len, out = 2 + rR() * 7;
      L.rock(kit, scene, [x0 + (x1 - x0) * k - nx * out, WL - 0.5, z0 + (z1 - z0) * k - nz * out], [3 + rR() * 3, 2 + rR() * 4, 3 + rR() * 3], rR() > 0.5 ? 0x7d7a74 : 0x6c6964, rR() * 6);
    }
  }
  // sea stacks along the hook flight path
  const hookPath = s => [-80 + 55 * s, WL + 3.0 + 3 * s, -520 + 370 * s];
  Array.from({ length: 36 }, (_, i) => [0.02 + i * 0.027, (i % 2 ? 1 : -1) * (7 + (i * 7) % 5)]).forEach(([s, off], i) => {
    const p = hookPath(s); L.rock(kit, scene, [p[0] + off, WL - 1, p[2]], [3 + (i % 3), 5 + (i % 4) * 1.5, 3 + (i % 2) * 2], i % 2 ? 0x77736c : 0x66625c, i);
    L.rock(kit, scene, [p[0] + off * 1.3, WL - 1, p[2] + 4], [2, 3, 2], 0x85817a, i + 2);
  });
  for (let i = 0; i < 9; i++) L.rock(kit, scene, [-60 + rR() * 130, 0, -60 + rR() * 110], [1.5 + rR() * 2, 0.8 + rR(), 1.5 + rR() * 2], 0x8a857c, rR() * 6);

  // Roman-era village (castro round huts + tiled houses) on the neck of the headland
  const village = new THREE.Group(); scene.add(village);
  for (let i = 0; i < 14; i++) {
    const x = -90 + rR() * 150, z = 120 + rR() * 60;
    if (i % 3) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 2.4, 9), L.fm(kit, 0xbdb09a)); h.position.set(x, 1.2, z); h.castShadow = h.receiveShadow = true; village.add(h);
      const r = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.6, 9), L.fm(kit, 0xb08d55)); r.position.set(x, 3.7, z); r.castShadow = true; village.add(r);
    } else {
      kit.box(village, [7, 3, 5], 0xeadfca, [x, 0, z]);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.6, 2, 4), L.fm(kit, 0xb8523a)); r.rotation.y = Math.PI / 4; r.scale.set(1.1, 1, 0.8); r.position.set(x, 4, z); village.add(r);
    }
  }
  const villagers = kit.crowd(village, 16, [-80, 115, 50, 175], 0, 5);

  // modern A Coruña (from the 18th-century beat on): road, city, trees, platform, paths, walkers
  const modern = new THREE.Group(); scene.add(modern);
  kit.box(modern, [840, 0.2, 12], 0x55595e, [0, 0, 200]);
  kit.city(modern, [-420, 222, 420, 760], { seed: 9, minH: 8, maxH: 46, cell: 22, fill: 0.82 });
  for (let i = 0; i < 40; i++) kit.tree(modern, [-110 + rR() * 220, 0, 130 + rR() * 55], 1 + rR() * 0.8);
  const cars = [];
  for (let i = 0; i < 18; i++) cars.push({ c: kit.car(modern, [0, 0.1, 0], P.cars[i % 7], 0), dir: i % 2 ? 1 : -1, x0: i * 47, v: 11 + (i % 4) * 2 });
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(17, 17.6, 1.2, 8), L.fm(kit, 0xd9cfbd)); plat.position.y = 0.6; plat.rotation.y = Math.PI / 8; plat.castShadow = plat.receiveShadow = true; modern.add(plat);
  for (const [ang, len] of [[0, 120], [0.9, 80], [-1.1, 70], [2.6, 60]]) { const p = kit.box(modern, [3, 0.12, len], 0xe6dcc6, [0, 0, 0]); p.rotation.y = ang; p.position.set(Math.sin(ang) * (17 + len / 2), 0.02, Math.cos(ang) * (17 + len / 2)); }
  const walkers = [];
  for (let i = 0; i < 26; i++) { const ang = [0, 0.9, -1.1, 2.6][i % 4]; walkers.push({ p: kit.person(modern, [0, 0, 0]), ang, off: (i * 13) % 70, v: (i % 2 ? 1 : -1) * (1.1 + (i % 3) * 0.3), side: i % 3 - 1 }); }
  const ships = [];
  const cargo = L.cargoShip(kit, modern, P);
  for (let i = 0; i < 4; i++) ships.push({ b: L.boat(kit, modern, [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][i]), x0: [-160, 140, -60, 220][i], z: [-150, -120, -230, -190][i], v: [6, -5, 4, -7][i] });

  // ---------------- the tower ----------------
  const W = 11, CH = 34, RW = 3, A = W / 2 + RW / 2, NT = 3.5;  // Roman core width/height, ramp width, ramp centre half-width, turns
  const core = new THREE.Group(); scene.add(core);
  const cMatA = L.uniq(kit, 0xffffff), cMatB = L.uniq(kit, 0xf0ece4); cMatA.map = L.texRep(stA, W / 8, 0.5); cMatB.map = L.texRep(stA, W / 8, 0.5); cMatA.flatShading = cMatB.flatShading = false; const winM = L.fm(kit, 0x2f2a25);
  const courses = [];
  const chunks = [];
  for (let c = 0; c < 17; c++) {
    const g = new THREE.Group(); g.position.y = c * 2; core.add(g); courses.push(g);
    const mt = c % 2 ? cMatB : cMatA, w = W + (c % 3 - 1) * 0.12;
    if (c < 15) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 2, w), mt); b.position.y = 1; b.castShadow = b.receiveShadow = true; g.add(b); }
    else for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w / 2, 2, w / 2), mt); b.position.set(sx * w / 4, 1, sz * w / 4); b.castShadow = b.receiveShadow = true; g.add(b);
      chunks.push({ b, c, sx, sz, home: b.position.clone() });
    }
    if (c % 4 === 2) for (let f = 0; f < 4; f++) { const wm = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.3), winM); const n = L.SIDE_N[f]; wm.position.set(n[0] * (W / 2 + 0.05) + (f % 2 ? 0 : 1.5), 1, n[1] * (W / 2 + 0.05) + (f % 2 ? 1.5 : 0)); wm.rotation.y = f % 2 ? Math.PI / 2 : 0; g.add(wm); }
  }
  // interior: three floors of four vaulted rooms (x-ray)
  const rooms = new THREE.Group(); scene.add(rooms); const roomMat = L.uniq(kit, 0xf2c98a, { emissive: 0xffa040, emissiveIntensity: 0.0 });
  const floorsG = [];
  for (let f = 0; f < 3; f++) {
    const g = new THREE.Group(); g.position.y = f * 9.5; rooms.add(g); floorsG.push(g);
    kit.box(g, [W - 0.6, 0.4, W - 0.6], 0xb9ab92, [0, 0, 0]);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      kit.box(g, [4.2, 5, 4.2], 0, [sx * 2.5, 0.4, sz * 2.5], { material: roomMat });
      const v = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 4.2, 10, 1, false, 0, Math.PI), roomMat); v.rotation.z = Math.PI / 2; v.rotation.y = 0; v.position.set(sx * 2.5, 5.4, sz * 2.5); v.rotation.x = -Math.PI / 2; g.add(v);
    }
  }
  rooms.visible = false;
  // ramp
  const rampMat = L.uniq(kit, 0xffffff); rampMat.map = L.texRep(stA, 0.4, 2); const wallMat = L.fm(kit, 0x8f806b);
  const ramp = new THREE.Group(); scene.add(ramp);
  const rampP = L.spiralPieces(ramp, A, 0, CH - 1, NT, 5, len => new THREE.BoxGeometry(RW, 0.6, len * 1.04).translate(0, -0.3, 0), rampMat);
  const parP = L.spiralPieces(ramp, A + RW / 2 - 0.2, 0, CH - 1, NT, 5, len => new THREE.BoxGeometry(0.35, 0.9, len * 1.04).translate(0, 0.45, 0), wallMat);
  const landings = [];
  for (let k = 0; k < NT * 4; k++) { const p = L.spiral(k / (NT * 4), A, 0, CH - 1, NT); landings.push({ mesh: kit.box(ramp, [RW, 0.6, RW], 0, [Math.sign(p.x) * A, p.y - 0.6, Math.sign(p.z) * A], { material: rampMat }), u0: k / (NT * 4) }); }
  const rampAll = [...rampP.map(o => ({ ...o })), ...parP.map(o => ({ ...o })), ...landings.map(o => ({ ...o, u1: o.u0 }))];
  rampAll.forEach((o, i) => { o.home = o.mesh.position.clone(); o.rot = o.mesh.rotation.clone(); o.delay = (1 - o.u0) * 1.4 + ((i * 37) % 11) / 11 * 0.8; });
  // grooves the ramp left on the core
  const grooves = new THREE.Group(); scene.add(grooves);
  L.spiralPieces(grooves, W / 2 + 0.02, 0.5, CH - 1.5, NT, 5, len => new THREE.BoxGeometry(0.3, 0.45, len * 0.98), L.fm(kit, 0x4a4036));
  grooves.visible = false;
  // weeds of the decayed tower
  const weeds = []; for (let i = 0; i < 14; i++) { const p = L.spiral(i / 14, W / 2 + 0.3, 2, 30, NT); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), L.fm(kit, 0x6f9a4a)); m.position.set(p.x, p.y, p.z); m.visible = false; scene.add(m); weeds.push(m); }
  // fire (ground, then on top)
  const fireG = L.fire(kit, scene, 1.4);
  const flameLight = new THREE.PointLight(0xff8a30, 0, 60, 1.6); scene.add(flameLight);
  // firewood pile + workers
  const pileG = new THREE.Group(); pileG.position.set(3, 0, 13); scene.add(pileG);
  const logs = []; for (let i = 0; i < 30; i++) { const lay = Math.floor(i / 6), j = i % 6; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4, 6), L.fm(kit, 0x7a5434)); l.rotation.z = Math.PI / 2; l.position.set(0, 0.35 + lay * 0.62, (j - 2.5) * 0.72 * (1 - lay * 0.12)); l.userData.y = l.position.y; l.castShadow = true; pileG.add(l); logs.push(l); }
  const workers = [[-4, 2], [4, -1], [4, 3], [-3, -3], [1, 5], [-5, 5]].map(([x, z]) => kit.person(pileG, [x, 0, z]));
  const upBubble = kit.bubble(scene, 'Up THERE?', [8, 3, 18], 2.2); upBubble.visible = false;
  // porters and mules for the ramp
  const haulers = [];
  for (let i = 0; i < 14; i++) haulers.push({ g: i % 4 === 1 ? L.mule(kit, scene) : L.porter(kit, scene), u0: i / 14 });
  haulers.forEach(h => (h.g.visible = false));

  // 18th-century skin
  const SK = A + RW / 2;                       // skin half-width (8.5)
  const skin = new THREE.Group(); scene.add(skin);
  const skinMat = L.uniq(kit, 0xffffff); skinMat.map = L.texRep(stS, SK * 2 / 6, 34.5 / 4); const pilMat = L.uniq(kit, 0xf3ecdc), skWin = L.uniq(kit, 0x2c3a46);
  kit.box(skin, [SK * 2, 34.5, SK * 2], 0, [0, 0, 0], { material: skinMat });
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.box(skin, [1.3, 34.5, 1.3], 0, [sx * SK, 0, sz * SK], { material: pilMat });
  kit.box(skin, [SK * 2 + 1.2, 0.9, SK * 2 + 1.2], 0, [0, 33.8, 0], { material: pilMat });
  kit.box(skin, [SK * 2 + 0.8, 1.2, SK * 2 + 0.8], 0, [0, 0, 0], { material: pilMat });
  for (let f = 0; f < 4; f++) for (const y of [7, 15, 23, 29]) for (const o of [-3.2, 3.2]) {
    const n = L.SIDE_N[f], wm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.3), skWin);
    wm.position.set(n[0] * (SK + 0.06) + (f % 2 ? 0 : o), y, n[1] * (SK + 0.06) + (f % 2 ? o : 0)); wm.rotation.y = f % 2 ? Math.PI / 2 : 0; skin.add(wm);
  }
  skin.visible = false;
  const scaffold = new THREE.Group(); scene.add(scaffold);
  for (let f = 0; f < 4; f++) for (let i = -2; i <= 2; i++) { const n = L.SIDE_N[f], d = L.SIDE_DIR[f]; const x = n[0] * (SK + 2) + d[0] * i * 4, z = n[1] * (SK + 2) + d[1] * i * 4; kit.rod(scaffold, [x, 0, z], [x, 36, z], 0.15, 0x9a7b55); }
  for (let y = 4; y < 36; y += 4) for (let f = 0; f < 4; f++) { const n = L.SIDE_N[f], d = L.SIDE_DIR[f]; kit.rod(scaffold, [n[0] * (SK + 2) - d[0] * 10, y, n[1] * (SK + 2) - d[1] * 10], [n[0] * (SK + 2) + d[0] * 10, y, n[1] * (SK + 2) + d[1] * 10], 0.12, 0x9a7b55); }
  scaffold.visible = false;
  // decorative spiral band
  const band = new THREE.Group(); scene.add(band);
  const bandMat = L.uniq(kit, 0xcaa36a);
  const bandP = L.spiralPieces(band, SK + 0.2, 1.5, 32.5, NT, 6, len => new THREE.BoxGeometry(0.45, 0.8, len * 1.05), bandMat);
  band.visible = false;
  // top stages + lantern
  const stages = [];
  const stMat = L.uniq(kit, 0xffffff); stMat.map = L.texRep(stS, 4, 2);
  const mkStage = () => { const g = new THREE.Group(); scene.add(g); g.visible = false; stages.push(g); return g; };
  const sRail = mkStage();
  for (let f = 0; f < 4; f++) { const n = L.SIDE_N[f], d = L.SIDE_DIR[f]; const b = kit.box(sRail, [f % 2 ? 0.3 : SK * 2, 0.3, f % 2 ? SK * 2 : 0.3], 0xf3ecdc, [n[0] * (SK - 0.2), 35.4, n[1] * (SK - 0.2)]); for (let i = -4; i <= 4; i++) kit.box(sRail, [0.22, 1.1, 0.22], 0xf3ecdc, [n[0] * (SK - 0.2) + d[0] * i * 2, 34.3, n[1] * (SK - 0.2) + d[1] * i * 2]); }
  const s1 = mkStage(); { const m = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.4, 7, 8), stMat); m.position.y = 38; m.castShadow = m.receiveShadow = true; s1.add(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 0.7, 8), L.fm(kit, 0xf6f0e2)); c.position.y = 41.6; s1.add(c);
    for (let f = 0; f < 8; f += 2) { const a = f * Math.PI / 4 + Math.PI / 8; const w = kit.box(s1, [1.0, 2.2, 0.3], 0x2c3a46, [Math.sin(a) * 6.1, 37, Math.cos(a) * 6.1]); w.rotation.y = a; } }
  const s2 = mkStage(); { const m = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.5, 6, 8), stMat); m.position.y = 45; m.castShadow = true; s2.add(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.6, 8), L.fm(kit, 0xf6f0e2)); c.position.y = 48.1; s2.add(c); }
  const s3 = mkStage();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 3.6, 8), new THREE.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2, depthWrite: false })); glass.position.y = 50.2; s3.add(glass);
  for (let f = 0; f < 8; f++) { const a = f * Math.PI / 4; kit.box(s3, [0.15, 3.6, 0.15], 0x3a4a52, [Math.sin(a) * 2.7, 48.4, Math.cos(a) * 2.7]); }
  const s4 = mkStage();
  { const d = new THREE.Mesh(new THREE.SphereGeometry(2.95, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), L.fm(kit, 0x47606a)); d.position.y = 52; d.castShadow = true; s4.add(d);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 6), L.fm(kit, 0x47606a)); fin.position.y = 54.4; s4.add(fin); }
  stages.forEach(g => (g.userData.dropAt = 0));
  // lantern internals: fire -> oil lamp -> lens -> electric
  const LY = 49.6;
  const lfire = L.fire(kit, scene, 0.55); lfire.position.set(0, LY - 1.5, 0); lfire.visible = false;
  const lamp = new THREE.Group(); lamp.position.set(0, LY - 1.6, 0); scene.add(lamp);
  kit.box(lamp, [1.2, 0.9, 1.2], 0xb08a3a, [0, 0, 0]);
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(0xffd36a, { unique: true, emissive: 0xffc040, emissiveIntensity: 1.5 })); lampGlow.position.y = 1.3; lamp.add(lampGlow); lamp.visible = false;
  const lens = new THREE.Group(); lens.position.set(0, LY, 0); scene.add(lens);
  for (let i = 0; i < 7; i++) { const r = 1.3 * Math.sin(0.35 + i * 0.4); const tor = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.35, r), 0.14, 6, 14), kit.mat(0xd8f2ff, { unique: true, roughness: 0.1, emissive: 0x9fdcff, emissiveIntensity: 0.4 })); tor.rotation.x = Math.PI / 2; tor.position.y = (i - 3) * 0.42; lens.add(tor); }
  lens.visible = false;
  const bulbMat = kit.mat(0xffffff, { unique: true, emissive: 0xfff3c8, emissiveIntensity: 2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), bulbMat); bulb.position.set(0, LY, 0); scene.add(bulb); bulb.visible = false;
  // light beam
  const beam = new THREE.Group(); beam.position.set(0, LY, 0); scene.add(beam);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const r of [0, Math.PI]) { const g = new THREE.ConeGeometry(9, 170, 20, 1, true); g.translate(0, -85, 0); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, beamMat); m.rotation.y = r; m.rotation.z = -0.05; beam.add(m); }
  beam.visible = false;
  const glow = kit.label(scene, '●', [0, LY, 0], 7, { color: '#fffbe6', stroke: 'rgba(255,240,200,0.0)' }); glow.renderOrder = 9; glow.visible = false;
  // inner stair (x-ray) + climbers
  const stair = new THREE.Group(); scene.add(stair); stair.visible = false;
  const NST = 120; for (let i = 0; i < NST; i++) { const a = i * 0.42, y = i * (46 / NST); const s = kit.box(stair, [2.2, 0.25, 0.8], 0xd4572e, [Math.sin(a) * 1.4, y, Math.cos(a) * 1.4]); s.rotation.y = a + Math.PI / 2; }
  kit.box(stair, [0.6, 46, 0.6], 0x8a4a2e, [0, 0, 0]);
  const climbers = []; for (let i = 0; i < 7; i++) climbers.push(kit.person(stair, [0, 0, 0], 0.9));

  // ships at sea
  const gal = L.galley(kit, scene);
  const swells = [];
  for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(4.2, 4.2, 90, 3); const m = new THREE.Mesh(g, L.fm(kit, 0x3b7fa8)); m.rotation.z = Math.PI / 2; m.rotation.x = Math.PI / 6 * 0; m.position.set(0, WL, -128 + i * 13); m.visible = false; scene.add(m); swells.push(m); }

  // gulls: a flock circling the tower, and a few over the hook route
  const gulls = []; for (let i = 0; i < 14; i++) gulls.push({ g: L.gull(kit, scene), r: 24 + (i * 7) % 26, h: 14 + (i * 11) % 40, w: (i % 2 ? 1 : -1) * (0.25 + (i % 5) * 0.05), ph: i * 0.9 });
  const hookGulls = []; for (let i = 0; i < 8; i++) hookGulls.push({ g: L.gull(kit, scene), s: 0.15 + i * 0.1, off: (i % 2 ? 1 : -1) * (3 + (i % 3) * 2), dy: 1.5 + (i % 4) * 1.2 });
  on(t => {
    gulls.forEach(q => { const a = q.ph + q.w * t; q.g.position.set(Math.sin(a) * q.r, q.h + Math.sin(t * 0.7 + q.ph) * 2, Math.cos(a) * q.r); q.g.rotation.y = a + (q.w > 0 ? 0 : Math.PI); q.g.userData.flap(t + q.ph); q.g.scale.setScalar(1.3); });
    hookGulls.forEach(q => { q.g.visible = t < T0(1); const p = hookPath(q.s + t * 0.06); q.g.position.set(p[0] + q.off, p[1] + q.dy, p[2]); q.g.rotation.y = -Math.PI / 2 + 0.2; q.g.userData.flap(t * 1.2 + q.s * 10); q.g.scale.setScalar(1.2); });
  });
  // Gus
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const gWings = gus.children.filter(o => o.isGroup);

  // labels
  const lab = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const warnL = lab('!', [0, 0, 0], 5, { color: '#ff4a2e', stroke: '#ffffff' });
  const rod34 = kit.rod(scene, [-8.2, 0, 8.2], [-8.2, CH, 8.2], 0.22, 0, { material: kit.mat(P.accent, { unique: true, emissive: P.accent, emissiveIntensity: 0.3 }) }); rod34.visible = false;
  const l34 = lab('≈ 34 m', [-8.2, CH + 6, 8.2], 3.6);
  const lRooms = lab('3 FLOORS × 4 ROOMS', [0, 41, 0], 3.2);
  const lRoman = lab('ROMAN CORE', [0, 0, 0], 3);
  const rod21 = kit.rod(scene, [10.5, 34.5, 10.5], [10.5, 55, 10.5], 0.25, 0, { material: kit.mat(P.accent, { unique: true, emissive: P.accent, emissiveIntensity: 0.3 }) }); rod21.visible = false;
  const rod55 = kit.rod(scene, [-11, 0, 11], [-11, 55, 11], 0.25, 0, { material: kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.3 }) }); rod55.visible = false;
  const l21 = lab('+21 m', [13, 50, 10.5], 3.6);
  const l55 = lab('55 m', [-11, 62, 11], 4.4);
  const lPhase = ['FIRE', 'OIL LAMPS', 'LENSES', 'ELECTRIC'].map(s => lab(s, [0, LY + 3.9, 0], 1.05));
  const lFlash = lab('4 FLASHES / 20 s', [0, 72, 0], 11);
  const lRange = lab('23 NAUTICAL MILES', [0, 0, 0], 10);
  const cheese = kit.bubble(scene, 'Cheese!', [0, 0, 0], 1.3); cheese.visible = false;
  const lSteps = lab('234 STEPS', [0, 36, 0], 3.5);
  const title = lab('TOWER OF HERCULES', [0, 74, 0], 8.5);
  const sub = lab('A Coruña · Spain', [0, 66, 0], 5.4);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.25); nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const setOpacity = (m, k) => { const tr = k < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = k; m.depthWrite = k > 0.6; };
  const gusFinal = new THREE.Vector3(5, 1.0, 34);
  kit.box(modern, [2.4, 1.0, 2.4], 0xcfc6b4, [5, 0, 34]);
  const gusBal = new THREE.Vector3(1.5, 35.7, SK - 0.2);

  // ---------------- timeline ----------------
  const modernAt = T0(9);
  const decayK = t => prog(t, T0(8) + 0.2, 2.6, ease.linear);
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    // sea follows the camera (place the camera for this frame first)
    dir.apply(t);
    seaM.userData.update(t, camera.position.x, camera.position.z, WL, t < T0(1) ? 1.8 : t < T0(3) ? 1.3 : 0.9);
    const isModern = t >= modernAt;
    modern.visible = isModern; village.visible = !isModern;
    villagers.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.1; });
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.c.position.set(c.dir > 0 ? x : -x, 0.1, 200 + c.dir * 3); c.c.rotation.y = c.dir > 0 ? 0 : Math.PI; });
    walkers.forEach(w => { const d = 17 + ((w.off + w.v * t) % 90 + 90) % 90; w.p.position.set(Math.sin(w.ang) * d + Math.cos(w.ang) * w.side * 0.8, Math.abs(Math.sin(t * 8 + w.off)) * 0.08, Math.cos(w.ang) * d - Math.sin(w.ang) * w.side * 0.8); });
    ships.forEach(s => { s.b.position.set(s.x0 + s.v * t, WL + Math.sin(t * 2 + s.x0) * 0.3, s.z); s.b.rotation.y = s.v > 0 ? 0 : Math.PI; s.b.rotation.x = Math.sin(t * 1.7 + s.z) * 0.05; });
    cargo.position.set(lerp(50, -60, clamp((t - T0(13)) / 25)), WL + 0.6, -125); cargo.rotation.y = Math.PI; cargo.rotation.x = Math.sin(t * 0.9) * 0.02;

    // galley: hook, fire beat, wave beat
    gal.visible = t < T0(3);
    gal.userData.row(t);
    if (t < T0(1)) { const hp = hookPath(0.62); gal.position.set(hp[0] + 15 + 2.5 * t, WL + 0.2, hp[2]); gal.rotation.y = 0.5; }
    else if (t < T0(2)) { gal.position.set(-40 + 3 * (t - T0(1)), WL + 0.2, -150); gal.rotation.y = 0.1; }
    else { const k = t - T0(2); gal.position.set(9, WL + 0.2, -168 + 3.5 * k); gal.rotation.y = -Math.PI / 2; }
    gal.position.y += Math.sin(t * 2.3) * 0.5; gal.rotation.z = Math.sin(t * 1.9) * 0.06; gal.rotation.x = Math.sin(t * 1.5) * 0.04;
    swells.forEach((m, i) => { m.visible = t >= T0(2) && t < T0(3); m.position.y = WL - 3 + 3.2 * Math.sin((t - T0(2)) * 2.2 + i * 1.3); });
    if (t >= T0(2) && t < T0(3)) { warnL.position.set(gal.position.x, WL + 15, gal.position.z); }
    showPop(warnL, t, T0(2) + 1.6, T0(3));

    // core: courses rise in S3
    const nC = t < T0(3) ? 0 : Math.min(17, Math.floor(prog(t, T0(3) + 0.15, D(3) * 0.62, ease.linear) * 17.999) + 1);
    courses.forEach((g, c) => { g.visible = c < nC; const ta = T0(3) + 0.15 + (c / 17) * D(3) * 0.62; g.position.y = c * 2 + (t < ta + 0.25 ? 2.5 * (1 - prog(t, ta, 0.25, ease.out)) : 0); });
    const topY = nC * 2;
    // decay: chunks fall, ramp falls, darkening
    const dk = decayK(t);
    const dark = new THREE.Color(0xffffff).lerp(new THREE.Color(0x8a8a78), dk), darkB = new THREE.Color(0xf0ece4).lerp(new THREE.Color(0x7d7d6c), dk);
    cMatA.color.copy(dark); cMatB.color.copy(darkB);
    chunks.forEach((ch, i) => {
      const fall = i % 3 !== 2; const tf = T0(8) + 1.4 + (i % 4) * 0.25;
      if (!fall || t < tf) { ch.b.position.copy(ch.home); ch.b.rotation.set(0, 0, 0); ch.b.visible = true; return; }
      const dt = t - tf; ch.b.position.set(ch.home.x + ch.sx * dt * 3, ch.home.y - 4.9 * dt * dt, ch.home.z + ch.sz * dt * 3); ch.b.rotation.set(dt * 2 * ch.sz, 0, dt * 2.5 * ch.sx);
      ch.b.visible = ch.b.position.y + ch.c * 2 > 0.5 && t < T0(9) + 2;
    });
    // x-ray S4 and S15
    const xr4 = t >= T0(4) && t < T0(5) ? prog(t, T0(4), 0.4) * (1 - prog(t, T1(4) - 0.25, 0.25)) : 0;
    const xr15 = t >= T0(15) && t < T0(16) ? prog(t, T0(15), 0.4) : 0;
    const coreOp = 1 - 0.78 * Math.max(xr4, xr15);
    setOpacity(cMatA, coreOp); setOpacity(cMatB, coreOp);
    rooms.visible = xr4 > 0.2 || xr15 > 0.2;
    floorsG.forEach((g, f) => { const k = xr4 > 0 ? prog(t, T0(4) + 0.5 + f * 0.6, 0.4, ease.back) : (xr15 > 0 ? 1 : 0); g.scale.setScalar(Math.max(0.01, k)); });
    roomMat.emissiveIntensity = xr4 > 0 ? 0.3 + 0.3 * Math.sin(t * 6) : 0.15;
    showPop(lRooms, t, T0(4) + 0.7, T0(5));

    // fire: ground (S1-S2) -> core top (S3-S7) -> dies (S8)
    let fk = 0;
    if (t >= T0(1) && t < T0(3)) { fireG.position.set(0, 0, 0); fk = prog(t, T0(1) - 0.05, 0.5, ease.back); }
    else if (t >= T0(3) && t < T0(9)) { fireG.position.set(0, Math.max(topY, 0), 0); fk = (t < T0(7) ? 1 : 1.6) * (1 - prog(t, T0(8) + 0.8, 1.6)); }
    fireG.visible = fk > 0.02; fireG.userData.flick(t, Math.max(0.01, fk)); flameLight.position.copy(fireG.position).add(new THREE.Vector3(0, 3, 0)); flameLight.intensity = fk * 30;
    // villagers near the ground fire (reuse workers group in S1)
    vis(rod34, t, T0(3) + 0.8, T0(4)); if (rod34.visible) kit.growRod(rod34, prog(t, T0(3) + 0.8, 1.6, ease.out));
    showPop(l34, t, T0(3) + 2.3, T0(4));

    // S5 woodpile
    pileG.visible = t >= T0(1) && t < T0(8);
    logs.forEach((l, i) => { const ta = T0(5) + 0.2 + i * 0.07; const base = i < 6; l.visible = base || t >= ta; l.position.y = l.userData.y + (base || t > ta + 0.35 ? 0 : 10 * (1 - prog(t, ta, 0.35, ease.in))); });
    workers.forEach((w, i) => { w.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.15; w.rotation.z = t >= T0(5) && t < T0(6) ? -0.25 : 0; });
    upBubble.position.set(pileG.position.x + 4, 3.4, pileG.position.z + 1); showPop(upBubble, t, T0(5) + 1.6, T0(6));

    // S6 ramp grows; S7 haulers; S8 falls away
    const grow = prog(t, T0(6) + 0.2, D(6) * 0.85, ease.linear);
    rampAll.forEach(o => {
      if (t < T0(6)) { o.mesh.visible = false; return; }
      if (t < T0(8) + 0.3) { o.mesh.visible = o.u0 <= grow; o.mesh.position.copy(o.home); o.mesh.rotation.copy(o.rot); if (o.mesh.visible && o.u0 > grow - 0.04) { o.mesh.position.y = o.home.y + 1.5 * (1 - (grow - o.u0) / 0.04); } return; }
      const tf = T0(8) + 0.3 + o.delay, dt = Math.max(0, t - tf);
      o.mesh.position.set(o.home.x * (1 + dt * 0.25), o.home.y - 4.9 * dt * dt, o.home.z * (1 + dt * 0.25)); o.mesh.rotation.set(o.rot.x + dt * 1.5, o.rot.y, o.rot.z + dt);
      o.mesh.visible = o.mesh.position.y > 0.3 && t < T0(9);
    });
    grooves.visible = t >= T0(8) + 1.2 && t < T0(9) + 2.5;
    weeds.forEach((w, i) => { const ta = T0(8) + 1.5 + i * 0.12; w.visible = t >= ta && t < T0(9) + 2.5; if (w.visible) w.scale.setScalar(Math.max(0.01, prog(t, ta, 0.4, ease.back))); });
    haulers.forEach((h, i) => {
      const onR = t >= T0(6) + 1.2 && t < T0(8) + 0.4;
      const u = (h.u0 + (t - T0(6)) * 0.045) % 1; h.g.visible = onR && u < grow - 0.02 && u < 0.97;
      if (!h.g.visible) return;
      const p = L.spiral(u, A - 0.3 + (i % 2) * 0.7, 0, CH - 1, NT), d = L.SIDE_DIR[p.side];
      h.g.position.set(p.x, p.y + 0.02, p.z); h.g.rotation.y = Math.atan2(-d[1], d[0]); h.g.userData.step(t + i);
    });

    // S9 skin rises (scaffold), S10 band traces
    const skk = prog(t, T0(9) + 0.3, 2.2, ease.inOut);
    skin.visible = t >= T0(9) + 0.3; skin.scale.y = Math.max(0.001, skk);
    scaffold.visible = t >= T0(9) && t < T0(10) + 0.6; scaffold.scale.y = Math.max(0.01, prog(t, T0(9), 0.5, ease.out));
    core.visible = t < T0(9) + 2.6 || xr15 > 0;
    const bk = prog(t, T0(10) + 0.2, D(10) * 0.85, ease.linear);
    band.visible = t >= T0(10); bandP.forEach(o => (o.mesh.visible = o.u0 <= bk));
    const skOp = 1 - 0.8 * xr15; setOpacity(skinMat, skOp); setOpacity(pilMat, skOp); setOpacity(skWin, skOp); setOpacity(bandMat, skOp); setOpacity(stMat, skOp);

    // S11 stages drop in
    stages.forEach((g, i) => { const ta = T0(11) + 0.2 + i * 0.55; g.visible = t >= ta; g.position.y = t < ta + 0.45 ? 12 * (1 - prog(t, ta, 0.45, ease.out)) : 0; });
    vis(rod21, t, T0(11) + 1.0, T0(12)); if (rod21.visible) kit.growRod(rod21, prog(t, T0(11) + 1.0, 1.2, ease.out));
    vis(rod55, t, T0(11) + 2.4, T0(12)); if (rod55.visible) kit.growRod(rod55, prog(t, T0(11) + 2.4, 1.0, ease.out));
    showPop(l21, t, T0(11) + 1.6, T0(12)); showPop(l55, t, T0(11) + 3.0, T0(12));

    // S12 light sources in turn
    const ph = t < T0(12) ? -1 : t < T1(12) ? Math.min(3, Math.floor((t - T0(12)) / (D(12) / 4))) : 3;
    lfire.visible = ph === 0; if (lfire.visible) lfire.userData.flick(t, 1);
    lamp.visible = ph === 1; lampGlow.scale.setScalar(1 + 0.15 * Math.sin(t * 20));
    lens.visible = ph >= 2; lens.rotation.y = t * 0.8;
    bulb.visible = ph === 3;
    lPhase.forEach((l, i) => showPop(l, t, T0(12) + i * D(12) / 4 + 0.05, T0(12) + (i + 1) * D(12) / 4));
    // beam + flashes: groups of four flashes
    const bOn = ph === 3;
    beam.visible = bOn && t >= T0(12) + D(12) * 0.8; beam.rotation.y = t * 1.1;
    let fl = 0;
    if (t >= T0(13) && t < T0(14)) { const u = (t - T0(13) - 0.3) / 0.95; fl = u >= 0 && u < 4 ? Math.pow(Math.max(0, Math.sin((u % 1) * Math.PI)), 2) : 0; }
    else if (t >= T0(14) && t < T0(15)) { const tt = t - T0(14) - 0.55; const k = Math.floor(tt / 0.95); const u = tt - k * 0.95; fl = tt >= 0 && k < 4 && u < 0.3 ? Math.sin(u / 0.3 * Math.PI) : 0; }
    else fl = 0.5 + 0.5 * Math.sin(t * 2.2);
    beamMat.opacity = 0.12 + 0.3 * fl; bulbMat.emissiveIntensity = 1.5 + 4 * fl;
    glow.position.set(0, LY, 0); if (bOn) kit.popScale(glow, 0.6 + 1.3 * fl); else glow.visible = false;
    showPop(lFlash, t, T0(13) + 0.3, T0(13) + 2.6);
    lRange.position.set(0, 70, 0); showPop(lRange, t, T0(13) + 2.7, T0(14));

    // S14 Gus poses at every flash; S17 Gus final
    let gOn = false; cheese.visible = false; nextB.visible = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(1.3);
      const k = Math.max(0, Math.floor((t - T0(14) - 0.55) / 0.95) + (t >= T0(14) + 0.55 ? 1 : 0));
      const pose = Math.min(k, 4) % 5;
      gus.position.copy(gusBal); gus.rotation.set(0, -0.95, 0);
      gWings.forEach(w => (w.rotation.x = 0.15 * w.userData.side));
      if (pose === 1) { gWings.forEach(w => (w.rotation.x = -1.25 * w.userData.side)); gus.rotation.z = 0.15; }
      if (pose === 2) { gus.rotation.y = -1.9; gus.rotation.z = 0.28; gus.scale.set(1.3, 1.45, 1.3); }
      if (pose === 3) { gWings[0].rotation.x = -1.5 * gWings[0].userData.side; gus.rotation.y = -0.5; }
      if (pose === 4) { gus.rotation.y = -0.95; gus.rotation.x = 0.0; gus.scale.set(1.45, 1.2, 1.45); gWings.forEach(w => (w.rotation.x = -0.6 * w.userData.side)); }
      if (t < T0(14) + 0.55) { const a = prog(t, T0(14), 0.55, ease.out); gus.position.y += (1 - a) * 4; gus.position.x += (1 - a) * 5; gus.userData.flap(t, a < 0.98); }
      cheese.position.set(gusBal.x - 0.6, gusBal.y + 2.3, gusBal.z + 0.6); showPop(cheese, t, T0(14) + 1.0, T0(15));
    } else if (t >= T0(17) - 0.05) {
      gOn = true; gus.scale.setScalar(1.8);
      const a = 1;
      gus.position.set(gusFinal.x + (1 - a) * 4, gusFinal.y + (1 - a) * 5 + (a >= 1 ? Math.abs(Math.sin(t * 5)) * 0.06 : 0), gusFinal.z - (1 - a) * 2);
      gus.rotation.set(0, -0.9 + Math.sin(t * 2.5) * 0.08, 0); if (a < 0.98) gus.userData.flap(t, true); else gWings.forEach(w => (w.rotation.x = 1.0 * w.userData.side));
      nextB.position.set(gusFinal.x + 1.9, gusFinal.y + 1.55, gusFinal.z + 0.8); showPop(nextB, t, T0(17) + 0.9, 1e9);
    }
    gus.visible = gOn;

    // S15 stair x-ray with climbers
    stair.visible = xr15 > 0.2; lSteps.visible = false;
    climbers.forEach((c, i) => { const s = ((t - T0(15)) * 7 + i * 16) % NST, a = s * 0.42; c.position.set(Math.sin(a) * 1.4, s * (46 / NST) + 0.15, Math.cos(a) * 1.4); });
    showPop(lSteps, t, T0(15) + 1.2, T0(16));

    // S16 titles
    showPop(title, t, T0(16) + 0.5, T0(17)); showPop(sub, t, T0(16) + 1.0, T0(17));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const G = gusBal, F = gusFinal;
  const hp0 = hookPath(0), hp1 = hookPath(1);
  dir.add({ t0: 0, from: { pos: hp0, look: [-70, WL - 15, -455] }, to: { pos: hp1, look: [0, 4, 0] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 20, radius2: 11, height: 4, height2: 2.2, a0: 1.6, a1: 3.7, lookY: 2.2 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [36, WL + 3.0, -205], look: [12, 0, -110] }, to: { pos: [20, WL + 2.4, -172], look: [-6, 1, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(3), from: { pos: [24, 3, 28], look: [0, 6, 0] }, to: { pos: [20, 40, 26], look: [0, 28, 0] }, ease: ease.inOut, push: 0, drift: 0.7 })
    .add({ t0: T0(4), orbit: { center: [0, 15, 0], radius: 34, radius2: 28, height: 6, height2: 12, a0: 0.2, a1: 1.9, lookY: 2 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [16, 1.6, 24], look: [3, 2, 13] }, to: { pos: [13, 2.2, 27], look: [0, 18, 0] }, ease: ease.inOut, push: 0, drift: 0.6 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 30, radius2: 26, height: 6, height2: 34, a0: 0.0, a1: 3.0, lookY: 16 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [18, 11, 14], look: [7, 13, 0] }, to: { pos: [17, 17, -16], look: [5, 19, -4] }, push: 0, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [32, 10, 34], look: [0, 16, 0] }, to: { pos: [22, 24, 26], look: [0, 20, 0] }, push: 0.05, drift: 0.7 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 36, radius2: 30, height: 4, height2: 30, a0: -0.8, a1: 2.6, lookY: 18 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [22, 36, 26], look: [0, 42, 0] }, to: { pos: [40, 24, 50], look: [0, 30, 0] }, push: 0, drift: 0.8 })
    .add({ t0: T0(12), orbit: { center: [0, LY, 0], radius: 9, radius2: 7, height: 1.0, height2: 2.5, a0: 0.0, a1: 2.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [-6, WL + 5, -178], look: [30, 14, -90] }, to: { pos: [-30, WL + 8, -152], look: [0, 36, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [G.x + 6, G.y + 1.6, G.z + 7], look: [G.x, G.y + 1.2, G.z] }, to: { pos: [G.x + 3.6, G.y + 1.0, G.z + 4.6], look: [G.x, G.y + 1.1, G.z] }, push: 0, drift: 1.0 })
    .add({ t0: T0(15), orbit: { center: [0, 22, 0], radius: 32, radius2: 26, height: 2, height2: 10, a0: 1.7, a1: 3.2, lookY: 2 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [-90, 20, 80], look: [0, 34, 0] }, to: { pos: [-30, 12, 66], look: [0, 36, 0] }, ease: ease.linear, push: 0, drift: 0.9 })
    .add({ t0: T0(17), from: { pos: [F.x + 4.5, F.y + 2.8, F.z + 12.5], look: [F.x, F.y + 4.25, F.z] }, to: { pos: [F.x + 2.8, F.y + 2.6, F.z + 11], look: [F.x, F.y + 3.85, F.z] }, ease: ease.linear, push: 0, drift: 0.7 });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(9), at(/^2$/), at(/^34/), at(/^21/), at(/^55/), at(/^23/), at(/^234/), T0(16) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1), T0(2) + 1.6, T0(3) + 2.3, T0(4) + 0.7, T0(5) + 1.6, T0(11) + 1.6, T0(11) + 3.0, T0(13) + 0.3, T0(13) + 2.7, T0(14) + 1.0, T0(15) + 1.2, T0(16) + 0.5, T0(17) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 4; i++) sfx.push({ t: T0(11) + 0.2 + i * 0.55 + 0.45, type: 'thud' }, { t: T0(14) + 0.55 + i * 0.95, type: 'pop' });
  sfx.push({ t: T0(6), type: 'ding' }, { t: T0(8) + 1.4, type: 'thud' }, { t: T0(12) + D(12) * 0.75, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  if (DEBUG) {
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(17) + 0.75) { dir.apply(t); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox(t))); } });
    window.gusBox = t => { const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera)); const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: (Math.max(...xs) - Math.min(...xs)) / 2, cy: (1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2, top: (1 - Math.max(...ys)) / 2 }; };
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

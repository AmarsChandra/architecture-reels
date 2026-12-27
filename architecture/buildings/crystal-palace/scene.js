// The Crystal Palace (Hyde Park, 1851) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { BAY, X0, X1, Z0, Z1, TX, PITCH, RPS, HJ, SEC_X0, VAULT_R, VAULT_Y, keyed, prismGeo, glassMaterial, buildPalace, horse, carriage, glazingWagon, londonBlocks, liveLabel, sheetTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = (re, after = 0, dflt = null) => { const w = W.find(x => x.s >= after && re.test(x.w)); return w ? w.s : dflt; };

  // ---------------- Hyde Park + London ----------------
  kit.plane(scene, [2600, 2600], 0x92c46c, [0, 0, 0]);
  const lake = kit.water(scene, [380, 44], [-170, 0.05, -150]); lake.rotation.z = 0.12;
  kit.plane(scene, [2600, 11], 0xc9b48e, [0, 0.04, 80]);              // Kensington Road
  kit.plane(scene, [2600, 3], 0xe3d6b8, [0, 0.05, 88]);               // footway
  kit.plane(scene, [2600, 7], 0xd8c49a, [0, 0.04, -62]);              // Rotten Row
  for (const [x, z, w, d, ry] of [[-230, 10, 6, 150, 0.5], [230, 10, 6, 150, -0.5], [-60, 62, 4, 30, 0.2], [60, 62, 4, 30, -0.2], [0, 55, 4, 50, 0]]) {
    const m = kit.plane(scene, [w, d], 0xe3d6b8, [x, 0.03, z]); m.rotation.z = ry;
  }
  // Sydenham-style hill (far north) for the rebuild beat
  const HILL = { x: 0, z: -380, h: 26 };
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(175, 240, HILL.h, 28), kit.mat(0x86b862)); hill.position.set(HILL.x, HILL.h / 2, HILL.z); hill.receiveShadow = true; scene.add(hill);
  const nearHill = (x, z) => Math.hypot(x - HILL.x, z - HILL.z) < 260;
  londonBlocks(scene, kit, rng, { x0: -700, z0: 100, x1: 700, z1: 520, seed: 3 });
  londonBlocks(scene, kit, rng, { x0: -760, z0: -720, x1: -440, z1: 100, seed: 4, skip: nearHill });
  londonBlocks(scene, kit, rng, { x0: 440, z0: -720, x1: 760, z1: 100, seed: 5, skip: nearHill });
  londonBlocks(scene, kit, rng, { x0: -440, z0: -760, x1: 440, z1: -620, seed: 6, skip: nearHill });
  // park trees (avoid site, roads, lake, hill) + avenue along Kensington Road
  const rT = rng(21);
  const free = (x, z) => !(Math.abs(x) < 150 && Math.abs(z) < 50) && Math.abs(z - 80) > 9 && Math.abs(z + 62) > 7 && !(z < -115 && z > -185 && x > -370 && x < 30) && !nearHill(x, z) && !(x > -70 && x < 10 && z > 35 && z < 75);
  for (let n = 0; n < 170; n++) { const x = -430 + rT() * 860, z = -280 + rT() * 345; if (free(x, z)) kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.4); }
  for (let x = -420; x <= 420; x += 15) { kit.tree(scene, [x, 0, 72.5], 1.9); kit.tree(scene, [x + 7, 0, 92], 1.7); }
  // the three elms on the site
  const elms = [-17, 0, 17].map(z => kit.tree(scene, [0, 0, z], 6));

  // ---------------- traffic + people ----------------
  const carts = [], rC = rng(9);
  for (let n = 0; n < 18; n++) {
    const dirn = n % 2 ? 1 : -1, g = carriage(scene, kit, [0x2b2f3a, 0x5a2a2a, 0x23402f, 0x3a3a52][n % 4], { horses: 1 + (n % 3 === 0 ? 1 : 0), load: n % 5 === 2 ? 'crates' : 'coach' });
    carts.push({ g, v: dirn * (6 + rC() * 3), x0: rC() * 900, z: dirn > 0 ? 77.5 : 82.5 });
  }
  // hook convoy: steam engine + crates heading for the exhibition
  const convoy = [['engine', -168], ['crates', -150], ['crates', -136], ['coach', -186], ['engine', -122]].map(([load, x], n) => ({ g: carriage(scene, kit, 0x2b2f3a, { horses: 2, load }), x0: x, z: 77.5 }));
  on(t => {
    carts.forEach(c => { c.g.position.set(-450 + (((c.x0 + c.v * t) % 900) + 900) % 900, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; c.g.userData.step(t, Math.abs(c.v) / 7); });
    convoy.forEach(c => { c.g.position.set(c.x0 + 6 * t, 0, c.z); c.g.userData.step(t, 1); });
  });
  const riders = [];
  for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); horse(g, kit, [0, 0, 0], [0x6b4a32, 0x3b2a20, 0xd9d2c4][n % 3]); kit.person(g, [0, 1.5, 0], 0.85); riders.push({ g, v: (n % 2 ? 1 : -1) * (4 + n % 3), x0: n * 90, z: n % 2 ? -63.5 : -60.5 }); }
  on(t => riders.forEach(r => { r.g.position.set(-450 + (((r.x0 + r.v * t) % 900) + 900) % 900, 0, r.z); r.g.rotation.y = r.v > 0 ? 0 : Math.PI; r.g.children[0].userData.step(t, 1.2); }));
  const walkers = [];
  for (let n = 0; n < 90; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.2), x0: n * 23, z: n % 3 === 0 ? 70 : 88 + (n % 2) * 1.2 }); }
  on(t => walkers.forEach((w, n) => { w.p.position.set(-300 + (((w.x0 + w.v * t) % 600) + 600) % 600, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); }));
  const strollers = kit.crowd(scene, 70, [-150, 40, 150, 66], 0, 31);

  // ---------------- S1-S4: the brick hall ----------------
  const BH = new THREE.Group(); scene.add(BH);
  kit.box(BH, [232, 15, 46], 0xb0603e, [0, 0, 0]);
  kit.box(BH, [234, 1.2, 48], 0xeadfc8, [0, 15, 0]);
  kit.box(BH, [234, 1.0, 48], 0xeadfc8, [0, 0, 0]);
  const winList = [];
  for (let x = -112; x <= 112; x += 6) for (const y of [4.5, 10.5]) for (const z of [-23.1, 23.1]) winList.push({ p: [x, y, z], s: [2.4, 3.6, 0.4], key: 0 });
  keyed(BH, kit.mat(0x3b4654, { unique: true }), winList).set(1);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 9, 28), kit.mat(0xb0603e)); drum.position.y = 19.5; drum.castShadow = true; BH.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(22, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7d8794, { roughness: 0.5 })); dome.position.y = 24; dome.castShadow = true; BH.add(dome);
  kit.box(BH, [3, 6, 3], 0xeadfc8, [0, 45.5, 0]);
  // bricklaying corner
  const BX = -100, BZ = 27;
  const brickSite = new THREE.Group(); scene.add(brickSite);
  const bricks = [];
  for (let c = 0; c < 9; c++) for (let q = 0; q < 8; q++) bricks.push(kit.box(brickSite, [0.95, 0.42, 0.5], 0xb5653f, [BX - 3.6 + q * 1.0 + (c % 2) * 0.5, c * 0.45, BZ + 1.2], { unique: false }));
  const layers = [0, 1, 2].map(n => kit.person(brickSite, [BX - 3 + n * 3, 0, BZ + 3.2]));
  for (let n = 0; n < 14; n++) kit.box(brickSite, [0.95, 0.42, 0.5], 0xb5653f, [BX + 6 + (n % 4) * 1.0, Math.floor(n / 4) * 0.45, BZ + 4]);
  for (const x of [BX - 6, BX + 4]) for (const z of [BZ + 0.6, BZ + 2.4]) kit.rod(brickSite, [x, 0, z], [x, 9, z], 0.1, 0x8a6a4a, { shadow: true });
  for (const y of [3, 6, 9]) kit.box(brickSite, [11, 0.15, 2.2], 0x9a7a52, [BX - 1, y, BZ + 1.5]);
  const sheets = [], rS = rng(245);
  for (let n = 0; n < 46; n++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), new THREE.MeshStandardMaterial({ map: sheetTexture(n), side: THREE.DoubleSide, roughness: 0.9 }));
    m.castShadow = true; scene.add(m); m.visible = false;
    sheets.push({ m, x: BX - 10 + rS() * 24, z: BZ + 2 + rS() * 16, d: rS() * 1.8, spin: 2 + rS() * 4, y1: 0.1 + n * 0.035 });
  }
  const lbl245 = kit.label(scene, '245 REJECTED', [BX + 2, 9.5, BZ + 6], 2.8, { color: '#ff5a3c', stroke: '#ffffff' }); lbl245.visible = false;
  const lblTemp = kit.label(scene, 'TEMPORARY!', [0, 52, 0], 14); lblTemp.visible = false;

  // ---------------- S5-S6: the gardener's greenhouse ----------------
  const GX = -30, GZ = 56;
  const GH = new THREE.Group(); GH.position.set(GX, 0, GZ); scene.add(GH);
  const ghGlass = glassMaterial(0.5);
  kit.box(GH, [12.4, 0.5, 7.4], 0xe9e2d4, [0, 0, 0]);
  const ghBox = kit.box(GH, [12, 3, 7], 0, [0, 0.5, 0], { material: ghGlass }); ghBox.castShadow = false;
  for (let q = 0; q < 9; q++) { const r = new THREE.Mesh(prismGeo(12 / 9, 0.8), ghGlass); r.position.set(-6 + (q + 0.5) * 12 / 9, 3.5, 0); r.scale.z = 7; GH.add(r); }
  for (let q = 0; q <= 9; q++) { kit.box(GH, [0.12, 3, 0.12], 0xffffff, [-6 + q * 12 / 9, 0.5, 3.5]); kit.box(GH, [0.12, 3, 0.12], 0xffffff, [-6 + q * 12 / 9, 0.5, -3.5]); kit.box(GH, [0.14, 0.12, 7], 0xf4f1ea, [-6 + q * 12 / 9, 3.5, 0]); }
  const pond = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), kit.mat(0x4f9fc6, { roughness: 0.3 })); pond.rotation.x = -Math.PI / 2; pond.position.set(0, 0.56, 0); GH.add(pond);
  for (let q = 0; q < 6; q++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.6, 12), kit.mat(0x5aa04a)); l.rotation.x = -Math.PI / 2; l.position.set(Math.cos(q) * 1.5, 0.6, Math.sin(q * 1.7) * 1.4); GH.add(l); }
  const gardener = new THREE.Group(); scene.add(gardener); gardener.position.set(GX + 4, 0, GZ + 6.2);
  kit.person(gardener, [0, 0, 0], 1.05); kit.box(gardener, [0.5, 0.45, 0.5], 0x222222, [0, 1.75, 0]); kit.box(gardener, [0.8, 0.06, 0.8], 0x222222, [0, 1.73, 0]);
  const spade = kit.rod(gardener, [0.45, 0, 0.2], [0.45, 1.5, 0.2], 0.05, 0x8a6a4a);
  const bubGH = kit.bubble(scene, 'Build a greenhouse!', [GX + 4.4, 3.8, GZ + 6.2], 2.6); bubGH.visible = false;

  // ---------------- the palace ----------------
  const A = buildPalace(scene, kit, { seed: 5 });
  const Bp = buildPalace(scene, kit, { seed: 9 }); Bp.group.position.set(HILL.x, HILL.h, HILL.z); Bp.group.scale.setScalar(1.12);
  const buildAll = K => ({ cols: clamp(K * 3) * 1.05, gird: clamp(K * 3) * 1.05, glass: clamp(K * 3 - 1) * 1.01, walls: clamp(K * 3 - 1) * 1.01, vault: clamp(K * 3 - 2), flags: K >= 0.999 ? 1 : 0 });
  // S7 grid lines + the pane
  const gridLines = [], gridMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.3 });
  for (let zn = Z0; zn <= Z1; zn += BAY) { const geo = new THREE.BoxGeometry(1, 0.08, 0.4); geo.translate(0.5, 0, 0); const m = new THREE.Mesh(geo, gridMat); m.position.set(X0, 0.08, zn); m.scale.x = X1 - X0; scene.add(m); gridLines.push({ m, ax: 'x', L: X1 - X0, d: (zn - Z0) / 56 * 0.3 }); }
  for (let xn = X0; xn <= X1; xn += BAY) { const geo = new THREE.BoxGeometry(0.4, 0.08, 1); geo.translate(0, 0, 0.5); const m = new THREE.Mesh(geo, gridMat); m.position.set(xn, 0.08, Z0); m.scale.z = Z1 - Z0; scene.add(m); gridLines.push({ m, ax: 'z', L: Z1 - Z0, d: (xn - X0) / 248 }); }
  const paneG = new THREE.Group(); scene.add(paneG); paneG.position.set(-112, 5.5, 40);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 0.06), glassMaterial(0.7, 0x9fd0ee)); paneG.add(pane);
  for (const [w, h, x, y] of [[4.4, 0.12, 0, 0.53], [4.4, 0.12, 0, -0.53], [0.12, 1.18, 2.17, 0], [0.12, 1.18, -2.17, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), kit.mat(0xffffff)); f.position.set(x, y, 0); paneG.add(f); }
  const lblPane = kit.label(scene, 'ONE PANE SIZE', [-112, 8.4, 40], 1.9); lblPane.visible = false;
  const lblGrid = kit.label(scene, 'ONE GRID', [-60, 22, 0], 9); lblGrid.visible = false;
  // S8 column carts + workers
  const colCarts = [0, 1, 2, 3].map(n => ({ g: carriage(scene, kit, 0x2b2f3a, { horses: 2, load: 'columns' }), off: n * 0.25 }));
  const cartPath = [new THREE.Vector3(-210, 0, 66), new THREE.Vector3(-60, 0, 40)];
  const ang = Math.atan2(-(cartPath[1].z - cartPath[0].z), cartPath[1].x - cartPath[0].x);
  const workers = kit.crowd(scene, 40, [-120, -24, 120, 24], 0, 41);
  const lblKit = kit.label(scene, 'KIT OF PARTS', [-70, 32, 10], 7); lblKit.visible = false;
  // S9 counter
  const counter = liveLabel(scene, [-70, 30, 0], 5, { maxChars: 13 }); counter.visible = false;
  // S10 the lone glazier (section 5, last ridge, outer tier)
  const GLX = SEC_X0(5) + (RPS - 0.5) * PITCH, GLZ = 24, GLY = HJ(3);
  const glazier = new THREE.Group(); scene.add(glazier); glazier.position.set(GLX - 1.4, GLY + 0.15, GLZ);
  kit.person(glazier, [0, 0, 0], 1.0);
  const handPane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 1.2), glassMaterial(0.75, 0x9fd0ee)); handPane.position.set(0.5, 1.1, 0); glazier.add(handPane);
  const ladder = new THREE.Group(); scene.add(ladder);
  for (const dz of [-0.45, 0.45]) kit.rod(ladder, [X1 + 3.4, 0, GLZ + 2 + dz], [X1 + 0.4, GLY + 1, GLZ + 2 + dz], 0.07, 0x8a6a4a, { shadow: true });
  for (let q = 1; q < 9; q++) { const k = q / 9; kit.box(ladder, [0.08, 0.08, 0.9], 0x8a6a4a, [lerp(X1 + 3.4, X1 + 0.4, k), lerp(0, GLY + 1, k), GLZ + 2]); }
  const slowPanes = [];
  for (let q = 0; q < 6; q++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 1.25), glassMaterial(0.7, 0x9fd0ee)); m.position.set(GLX, GLY + 0.5, GLZ - 3.4 + q * 1.3); m.rotation.z = q % 2 ? 0.6 : -0.6; m.visible = false; scene.add(m); slowPanes.push(m); }
  const bubSlow = kit.bubble(scene, 'Takes forever...', [GLX - 1.4, GLY + 2.7, GLZ], 1.5); bubSlow.visible = false;
  // S11-S12 glazing wagons + partial ridges
  const wagMat = glassMaterial(0.75, 0x9fd0ee);
  const wagons = [];
  const partGeo = prismGeo(PITCH, 0.95);
  for (let s = 0; s < 6; s++) for (let j = -3; j <= 3; j++) {
    const g = glazingWagon(scene, kit, wagMat); g.visible = false;
    const part = new THREE.Mesh(partGeo, A.M.glass); part.visible = false; scene.add(part);
    wagons.push({ g, part, s, j, ph: A.phase[s][j + 3] });
  }
  const lbl18 = kit.label(scene, '18,000 PANES A WEEK', [70, 30, 2], 2.8); lbl18.visible = false;
  // S13-S14 rain + water in the hollow columns
  const NR = 500, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), new THREE.MeshBasicMaterial({ color: 0xdbefff, transparent: true, opacity: 0.75 }), NR);
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const rainSeed = Array.from({ length: NR }, (_, n) => { const r = rng(700 + n); return [r(), r(), r()]; });
  const _o = new THREE.Object3D();
  const waterMat = kit.mat(0x3aa0ff, { unique: true, emissive: 0x1a7fff, emissiveIntensity: 0.9, roughness: 0.2 });
  const pipes = [];
  for (let xn = -124; xn <= -12; xn += 8) for (const [zn, h] of [[28.45, 8]]) {
    const geo = new THREE.BoxGeometry(1.1, 1, 0.5); geo.translate(0, -0.5, 0);
    const m = new THREE.Mesh(geo, waterMat); m.position.set(xn, h, zn); m.visible = false; scene.add(m);
    const pud = new THREE.Mesh(new THREE.CircleGeometry(1.4, 16), waterMat); pud.rotation.x = -Math.PI / 2; pud.position.set(xn, 0.1, zn + 1.0); pud.visible = false; scene.add(pud);
    pipes.push({ m, pud, h, d: (xn + 124) / 112 });
  }
  const lblPipe = kit.label(scene, 'DRAINPIPES!', [-78, 12.5, 30], 2.2); lblPipe.visible = false;
  // S15 protest
  const protest = kit.crowd(scene, 44, [-16, 31, 16, 46], 0, 15);
  const signs = protest.filter((_, n) => n % 4 === 0).map((p, n) => { const s = new THREE.Group(); p.add(s); kit.rod(s, [0.3, 1.0, 0], [0.3, 2.6, 0], 0.04, 0x8a6a4a); kit.box(s, [1.1, 0.7, 0.06], n % 2 ? 0xffffff : 0xf2c14e, [0.3, 2.4, 0]); return s; });
  const bubElm1 = kit.bubble(scene, 'Save our elms!', [-3, 8, 33], 2.4); bubElm1.visible = false;
  const bubElm2 = kit.bubble(scene, 'Hands off!', [3, 8, 33], 2.4); bubElm2.visible = false;
  // Gus
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const stars = [0, 1, 2].map(() => kit.box(scene, [0.35, 0.35, 0.35], 0xffd23a, [0, 0, 0], { emissive: 0xffb000, emissiveIntensity: 0.8, unique: true, center: true }));
  stars.forEach(s => (s.visible = false));
  const bubOw = kit.bubble(scene, 'Ow!', [0, 0, 0], 2.2); bubOw.visible = false;
  const flash = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  flash.rotation.x = Math.PI / 2; flash.position.set(0, VAULT_Y + VAULT_R - 0.1, 0); scene.add(flash);
  // S18 visitors streaming to the transept entrance
  const visitors = [], rV = rng(1851);
  for (let n = 0; n < 150; n++) { const p = kit.person(scene, [0, 0, 0]); p.visible = false; const sx = -90 + rV() * 180, sz = 62 + rV() * 30; visitors.push({ p, sx, sz, ex: -10 + rV() * 20, off: rV(), sp: 0.08 + rV() * 0.05 }); }
  const lbl1851 = kit.label(scene, '1,851 FT LONG', [-20, 46, 0], 8); lbl1851.visible = false;
  const lbl6m = kit.label(scene, '6 MILLION VISITORS', [-20, 46, 0], 8); lbl6m.visible = false;
  // S19 parts flying to the hill
  const flyers = [], rF = rng(19);
  for (let n = 0; n < 70; n++) { const m = kit.box(scene, n % 3 ? [0.6, 7, 0.6] : [8, 0.9, 0.4], n % 3 ? 0x5f8fcf : 0xf3efe4, [0, 0, 0], { center: true }); m.visible = false;
    flyers.push({ m, a: new THREE.Vector3(-110 + rF() * 220, 4 + rF() * 12, -24 + rF() * 48), b: new THREE.Vector3(-120 + rF() * 240, HILL.h + 4 + rF() * 12, HILL.z - 26 + rF() * 52), t: rF(), spin: rF() * 3 }); }
  const lblHill = kit.label(scene, 'REBUILT ON A HILL', [0, 62, HILL.z], 16); lblHill.visible = false;
  // titles
  const title = kit.label(scene, 'CRYSTAL PALACE', [0, 68, 0], 15); title.visible = false;
  const sub = kit.label(scene, 'London · 1851', [0, 44, 0], 8); sub.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); bubNext.visible = false;

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wBonk = at(/hard/i, T0(17), T0(17) + D(17) * 0.5);
  on(t => {
    focusSun(t >= T0(19) && t < T0(20) ? 0 : (t < T0(1) ? -120 : 0), t >= T0(19) && t < T0(20) ? -170 : (t < T0(1) ? 60 : 0));
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // S1-S4 brick hall
    const rise = prog(t, T0(1) + 0.2, 1.8, ease.out), sink = prog(t, T0(4) + 0.4, D(4) * 0.55, ease.inOut);
    BH.visible = t >= T0(1) && t < T0(5);
    BH.scale.y = Math.max(0.001, rise); BH.position.y = -50 * sink;
    brickSite.visible = t >= T0(1) && t < T0(4);
    const nb = t < T0(2) ? 20 : Math.min(bricks.length, 20 + Math.floor((t - T0(2)) * 3));
    bricks.forEach((b, n) => (b.visible = n < nb));
    layers.forEach((p, n) => { p.rotation.z = Math.sin(t * 6 + n) * 0.12; p.position.y = Math.abs(Math.sin(t * 3 + n)) * 0.08; });
    sheets.forEach((s, n) => {
      const t0 = T0(3) + 0.2 + s.d; s.m.visible = t >= t0 && t < T0(4);
      if (!s.m.visible) return; const k = clamp((t - t0) / 1.4);
      s.m.position.set(s.x + Math.sin(t * 2 + n) * 1.5 * (1 - k), lerp(30, s.y1, ease.out(k)), s.z);
      s.m.rotation.set(k < 1 ? t * s.spin : -Math.PI / 2, k < 1 ? t * 1.3 + n : 0, k < 1 ? t * 0.7 : n);
    });
    vis(lbl245, t, at(/^245/, T0(3), T0(3) + 1.5), T0(4)); if (lbl245.visible) pop(lbl245, t, at(/^245/, T0(3), T0(3) + 1.5));
    const elmBack = prog(t, T0(4) + 0.4 + D(4) * 0.45, 0.6, ease.back);
    elms.forEach(e => { const k = t >= T0(1) && t < T0(4) ? 0 : (t >= T0(4) && t < T0(5) ? elmBack : 1); kit.popScale(e, k); });
    const tTemp = T0(4) + 0.5; vis(lblTemp, t, tTemp, T0(5)); if (lblTemp.visible) pop(lblTemp, t, tTemp);

    // S5-S6 greenhouse
    GH.visible = t >= T0(5) && t < T0(7); gardener.visible = GH.visible;
    GH.scale.setScalar(1 + 3 * prog(t, T0(6) + 1.4, 1.8, ease.inOut));
    gardener.rotation.y = -0.4 + Math.sin(t * 3) * 0.2; spade.rotation.z = Math.sin(t * 4) * 0.2;
    vis(bubGH, t, T0(6) + 0.3, T0(7)); if (bubGH.visible) pop(bubGH, t, T0(6) + 0.3);

    // palace state machine
    let K = { cols: 0, gird: 0, glass: 0, walls: 0, vault: 0, flags: 0 };
    const kitK = prog(t, T0(8) + 0.2, D(8) * 0.85, ease.inOut) * 1.06;
    const glass9 = 0.35 * prog(t, T0(9) + 0.2, D(9) - 0.3, ease.inOut);
    const glassW = 0.35 + 0.67 * prog(t, T0(11) + 0.3, T1(12) - T0(11) - 0.6, ease.linear);
    const vaultK = prog(t, T0(16) + 0.1, D(16) - 0.3, ease.inOut);
    if (t >= T0(8)) K = { ...K, cols: kitK, gird: kitK };
    if (t >= T0(9)) { K.glass = K.walls = t < T0(11) ? glass9 : glassW; }
    if (t >= T0(16)) K.vault = vaultK;
    if (t >= T0(17)) { K.vault = 1; K.flags = 1; }
    if (t >= T0(19) && t < T0(20)) K = buildAll(1 - prog(t, T0(19) + 0.2, D(19) * 0.75, ease.inOut));
    A.set(K); A.wave(t);
    Bp.group.visible = t >= T0(19) && t < T0(20);
    if (Bp.group.visible) Bp.set(buildAll(prog(t, T0(19) + 0.5, D(19) * 0.8, ease.inOut)));
    Bp.wave(t);
    elms.forEach(e => { if (t >= T0(19) && t < T0(20)) e.visible = true; });

    // S7 grid + pane
    const gk = t >= T0(7) && t < T0(19);
    gridLines.forEach(g => { const k = prog(t, T0(7) + 1.0 + g.d * 1.2, 1.0, ease.out); g.m.visible = gk && k > 0.001; if (g.ax === 'x') g.m.scale.x = Math.max(0.01, g.L * k); else g.m.scale.z = Math.max(0.01, g.L * k); });
    paneG.visible = t >= T0(7) && t < T0(8); paneG.rotation.y = 0.5 + Math.sin(t * 1.5) * 0.5; paneG.position.y = 5.5 + Math.sin(t * 2) * 0.3;
    vis(lblPane, t, T0(7) + 0.3, T0(7) + D(7) * 0.55); if (lblPane.visible) pop(lblPane, t, T0(7) + 0.3);
    vis(lblGrid, t, T0(7) + D(7) * 0.6, T0(8)); if (lblGrid.visible) pop(lblGrid, t, T0(7) + D(7) * 0.6);
    // S8 carts + workers
    colCarts.forEach(c => { const u = ((t - T0(8)) * 0.16 + c.off) % 1; c.g.visible = t >= T0(8) - 0.2 && t < T0(9); c.g.position.copy(cartPath[0]).lerp(cartPath[1], u); c.g.rotation.y = ang; c.g.userData.step(t, 1); });
    workers.forEach((p, n) => { p.visible = t >= T0(7) && t < T0(13); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -120 + (((x0 + 120) + t * (1.4 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 240 + 240) % 240; });
    vis(lblKit, t, at(/kit/i, T0(8), T0(8) + 2.5), T0(9)); if (lblKit.visible) pop(lblKit, t, at(/kit/i, T0(8), T0(8) + 2.5));
    // S9 counter
    vis(counter, t, T0(9) + 0.2, T0(10));
    if (counter.visible) { const tc = at(/^300/, T0(9), T0(9) + 1.6); counter.userData.set(Math.round(300000 * prog(t, T0(9) + 0.2, tc - T0(9) + 0.3, ease.out) / 1000) * 1000 === 0 ? '0 PANES' : `${(Math.round(300000 * prog(t, T0(9) + 0.2, tc - T0(9) + 0.3, ease.out) / 1000) * 1000).toLocaleString('en-US')} PANES`); pop(counter, t, T0(9) + 0.2); counter.position.x = lerp(-85, 10, clamp((t - T0(9)) / D(9))); }
    // S10 lone glazier
    glazier.visible = ladder.visible = t >= T0(10) && t < T0(11);
    glazier.position.y = GLY + 0.15 + Math.abs(Math.sin(t * 2.2)) * 0.1; handPane.rotation.y = Math.sin(t * 2) * 0.5;
    slowPanes.forEach((m, q) => (m.visible = glazier.visible && t > T0(10) + 0.3 + q * 0.6));
    vis(bubSlow, t, T0(10) + 0.9, T0(11)); if (bubSlow.visible) pop(bubSlow, t, T0(10) + 0.9);
    // S11-S12 wagons
    const wagOn = t >= T0(11) && t < T0(13);
    wagons.forEach(w => {
      const u = glassW * (RPS + 1) - w.ph; const done = u >= RPS;
      const r = clamp(Math.floor(Math.max(0, u)), 0, RPS - 1), f = u < 0 ? 0 : (done ? 1 : u - Math.floor(u));
      const x = SEC_X0(w.s) + (r + 0.5) * PITCH, y = HJ(w.j), z0 = w.j * 8 - 4;
      w.g.visible = wagOn; w.g.position.set(x, y + 0.75, z0 + f * 8); w.g.userData.work(t + w.s);
      w.part.visible = wagOn && !done && f > 0.02; w.part.position.set(x, y, z0 + f * 4); w.part.scale.z = Math.max(0.01, f * 8);
    });
    const t18 = at(/^18/, T0(12), T0(12) + 2.2);
    vis(lbl18, t, t18, T0(13)); if (lbl18.visible) pop(lbl18, t, t18);
    // S13-S14 rain + drains
    const rainOn = t >= T0(13) + 0.2 && t < T0(15);
    rain.visible = rainOn;
    if (rainOn) { for (let n = 0; n < NR; n++) { const [a, b, c] = rainSeed[n]; _o.position.set(-170 + a * 190, 44 - ((t * 38 + c * 44) % 44), -30 + b * 95); _o.updateMatrix(); rain.setMatrixAt(n, _o.matrix); } rain.instanceMatrix.needsUpdate = true; }
    const drainK = t >= T0(14);
    A.M.gut.color.set(t >= T0(14) && t < T0(15) ? 0x3aa0ff : 0x4b5560); A.M.gut.emissive.set(t >= T0(14) && t < T0(15) ? 0x1a7fff : 0x000000);
    pipes.forEach(p => { const k = prog(t, T0(14) + 0.8 + p.d * 1.6, 1.2, ease.in); p.m.visible = !!(drainK && t < T0(15) && k > 0.01); p.m.scale.y = Math.max(0.01, p.h * k); p.pud.visible = p.m.visible && k > 0.95; if (p.pud.visible) p.pud.scale.setScalar(0.8 + 0.25 * Math.sin(t * 6 + p.d * 9)); });
    waterMat.emissiveIntensity = 0.7 + 0.4 * Math.sin(t * 8);
    vis(lblPipe, t, T0(14) + 1.8, T0(15)); if (lblPipe.visible) pop(lblPipe, t, T0(14) + 1.8);
    // S15-S16 protest
    protest.forEach((p, n) => { p.visible = t >= T0(15) && t < T0(17); p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.35; });
    signs.forEach((s, n) => (s.rotation.z = Math.sin(t * 6 + n) * 0.25));
    vis(bubElm1, t, T0(15) + 0.6, T0(15) + D(15) * 0.55); if (bubElm1.visible) pop(bubElm1, t, T0(15) + 0.6);
    vis(bubElm2, t, T0(15) + D(15) * 0.6, T0(16) + 0.8); if (bubElm2.visible) pop(bubElm2, t, T0(15) + D(15) * 0.6);
    strollers.forEach((p, n) => { p.visible = t < T0(15) || t >= T0(17); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -150 + (((x0 + 150) + t * (1 + (n % 3) * 0.4)) % 300); });

    // S17 Gus gag (inside the transept) + S21 landing
    let gOn = false; const perch = new THREE.Vector3(0, 21.1, 0.4), apex = new THREE.Vector3(0, VAULT_Y + VAULT_R - 1.7, 0.4);
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const tUp = wBonk - 0.9;
      if (t < tUp) { gus.position.copy(perch); gus.rotation.set(0, 0.6 + Math.sin(t * 3) * 0.3, 0); gus.userData.flap(t, false); }
      else if (t < wBonk) { const k = prog(t, tUp, 0.9, ease.in); gus.position.copy(perch).lerp(apex, k); gus.rotation.set(0, 0.6, 0.9 * k); gus.userData.flap(t, true); }
      else { const k = prog(t, wBonk, 1.1, ease.out); gus.position.copy(apex).lerp(perch, ease.inOut(k)); gus.position.x += Math.sin(k * Math.PI) * 1.2; gus.rotation.set(0, 0.6, k < 1 ? 0.9 + k * 6.3 * 2 : 0); gus.userData.flap(t, k < 1); }
      const sOn = t >= wBonk && t < T1(17) + 0.2;
      stars.forEach((s, n) => { s.visible = sOn; const a = t * 6 + n * 2.1; s.position.set(gus.position.x + Math.cos(a) * 1.3, gus.position.y + 1.9, gus.position.z + Math.sin(a) * 1.3); s.rotation.set(t * 5, t * 4, 0); });
      flash.material.opacity = t >= wBonk ? 0.9 * (1 - prog(t, wBonk, 0.6, ease.out)) : 0;
    } else { stars.forEach(s => (s.visible = false)); flash.material.opacity = 0; }
    vis(bubOw, t, wBonk + 0.1, T0(18)); if (bubOw.visible) { bubOw.position.set(gus.position.x + 1.2, gus.position.y + 2.3, gus.position.z); pop(bubOw, t, wBonk + 0.1); }
    const roofTop = new THREE.Vector3(0, VAULT_Y + VAULT_R + 0.15, 6);
    if (t >= T0(21) - 0.2) { gOn = true; const k = prog(t, T0(21) - 0.2, 1.5, ease.out); gus.position.set(lerp(-30, roofTop.x, k), roofTop.y + lerp(16, 0, k), lerp(40, roofTop.z, k)); gus.rotation.set(0, 0.9 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98); }
    gus.visible = gOn;
    vis(bubNext, t, T0(21) + 1.2, 1e9); if (bubNext.visible) { bubNext.position.set(roofTop.x + 1.0, roofTop.y + 2.4, roofTop.z); pop(bubNext, t, T0(21) + 1.2); }

    // S18 visitors + labels
    visitors.forEach(v => { v.p.visible = t >= T0(18) && t < T0(19); if (!v.p.visible) return; const u = (v.off + (t - T0(18)) * v.sp) % 1; v.p.position.set(lerp(v.sx, v.ex, u), Math.abs(Math.sin(t * 8 + v.off * 20)) * 0.1, lerp(v.sz, 29, u)); });
    const t1851 = at(/851/, T0(18), T0(18) + 1.5), tMil = at(/million/i, T0(18), T0(18) + 4.5);
    vis(lbl1851, t, t1851, tMil - 0.05); if (lbl1851.visible) pop(lbl1851, t, t1851);
    vis(lbl6m, t, tMil, T0(19)); if (lbl6m.visible) pop(lbl6m, t, tMil);
    // S19 flyers
    flyers.forEach(f => { const t0 = T0(19) + 0.2 + f.t * D(19) * 0.75, k = clamp((t - t0) / 1.6); f.m.visible = t >= t0 && k < 1 && t < T0(20);
      if (f.m.visible) { f.m.position.copy(f.a).lerp(f.b, ease.inOut(k)); f.m.position.y += Math.sin(k * Math.PI) * 90; f.m.rotation.set(k * f.spin * 3, k * 4, 0); } });
    const tHill = at(/hill/i, T0(19), T0(19) + 2.5);
    vis(lblHill, t, tHill, T0(20)); if (lblHill.visible) pop(lblHill, t, tHill);

    // titles
    vis(title, t, T0(20) + 0.6, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.6);
    vis(sub, t, T0(20) + 1.1, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [-205, 3.2, 80.5], look: [-170, 3, 74] }, to: { pos: [-112, 4.5, 80], look: [-70, 4, 60] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [-190, 22, 135], look: [-20, 10, 0] }, to: { pos: [-120, 40, 110], look: [0, 18, 0] } })
    .add({ t0: T0(2), from: { pos: [BX - 2, 3.2, BZ + 11], look: [BX - 1, 1.6, BZ + 1.5] }, to: { pos: [BX + 16, 13, BZ + 34], look: [BX + 1, 6, BZ + 4] }, push: 0.02 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 55, height2: 38, a0: 1.1, a1: 0.1, lookY: 8 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [GX + 16, 2.4, GZ + 8], look: [GX, 2.6, GZ] }, to: { pos: [GX + 26, 15, GZ + 40], look: [GX - 2, 6, GZ - 4] }, ease: ease.linear, push: 0.03, drift: 0.5 })
    .add({ t0: T0(7), from: { pos: [-106, 6.4, 46], look: [-112, 5.5, 40] }, to: { pos: [-175, 70, 120], look: [-30, 0, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(8), from: { pos: [-170, 14, 62], look: [-110, 6, 10] }, to: { pos: [-60, 26, 78], look: [-10, 8, 0] } })
    .add({ t0: T0(9), from: { pos: [-165, 46, 82], look: [-80, 12, 0] }, to: { pos: [-40, 44, 80], look: [20, 12, 0] } })
    .add({ t0: T0(10), from: { pos: [GLX + 14, GLY + 5, GLZ + 12], look: [GLX - 1, GLY + 1.5, GLZ] }, to: { pos: [GLX + 7, GLY + 3, GLZ + 6.5], look: [GLX - 1, GLY + 1.5, GLZ] }, push: 0.03 })
    .add({ t0: T0(11), from: { pos: [44, 27, 30], look: [60, 19, 2] }, to: { pos: [86, 25, 24], look: [96, 18, -2] }, push: 0.02 })
    .add({ t0: T0(13), from: { pos: [-150, 26, 2], look: [-110, 20, 2] }, to: { pos: [-70, 25, 4], look: [-30, 19, 4] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(14), from: { pos: [-40, 20, 62], look: [-70, 8, 26] }, to: { pos: [-78, 11, 56], look: [-78, 6, 28] }, push: 0.02 })
    .add({ t0: T0(15), from: { pos: [18, 5, 52], look: [0, 12, 10] }, to: { pos: [50, 36, 64], look: [0, 22, 0] }, ease: ease.linear, drift: 0.45 })
    .add({ t0: T0(17), from: { pos: [9.5, 22.5, 11], look: [0, 25.5, 0.4] }, to: { pos: [7, 24, 8], look: [0, 26, 0.4] }, push: 0, drift: 0.25 })
    .add({ t0: T0(18), from: { pos: [-215, 58, 105], look: [-70, 10, 0] }, to: { pos: [30, 46, 92], look: [70, 10, 0] } })
    .add({ t0: T0(19), from: { pos: [170, 60, 150], look: [0, 10, -120] }, to: { pos: [150, 95, 30], look: [0, 30, -330] }, push: 0 })
    .add({ t0: T0(20), from: { pos: [-170, 46, 175], look: [0, 22, 0] }, to: { pos: [11, 37, 24], look: [0, 33, 6] }, ease: ease.inOut, push: 0, drift: 0.3 });
  dir.punch([T0(2), T0(5), T0(11), at(/^245/), at(/^300/), at(/^18/, T0(12)), at(/851/), at(/million/i, T0(18)), wBonk, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^245/, T0(3), T0(3) + 1.5), T0(4) + 0.5, T0(6) + 0.3, T0(7) + 0.3, at(/kit/i, T0(8), T0(8) + 2.5), T0(10) + 0.9, t18Safe(), T0(14) + 1.8, T0(15) + 0.6, T0(20) + 0.6, T0(21) + 1.2].forEach(t => sfx.push({ t, type: 'pop' }));
  function t18Safe() { return at(/^18/, T0(12), T0(12) + 2.2); }
  sfx.push({ t: T1(1) - 0.3, type: 'thud' }, { t: wBonk, type: 'thud' }, { t: T1(16) - 0.4, type: 'ding' }, { t: at(/million/i, T0(18), T0(18) + 4.5), type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

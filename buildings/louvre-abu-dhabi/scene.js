// Louvre Abu Dhabi — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Dome centre at the origin, sea to +z (south) and all around the platform, Saadiyat Island land to -z (north).
import { R, APEX, FRAME, OUT, INN, PIT, SEA, surf, underside, topside, instBoxes, instRods, latticeTexture, capGeo, ringGeo, palm, umbrella, latticeTower, sunSprite, hud, qaCheck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const world = new THREE.Group(); scene.add(world);
  const r0 = rng(17);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- sea, land, city ----------------
  kit.water(world, [3000, 3000], [0, SEA, 0]);
  const LAND = -105;                                                     // shoreline of the island (z)
  kit.box(world, [3000, 2.0, 1400], 0xe8d8b0, [0, -2.0, LAND - 700]);      // island
  kit.box(world, [3000, 0.6, 22], 0xf1e4c2, [0, -1.0, LAND + 4]);           // beach strip sloping into the sea
  kit.box(world, [3000, 0.05, 10], 0x8d8f93, [0, 0, -165]);                // coast road
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ c: kit.car(world, [0, 0, -165 + (n % 2 ? 2.4 : -2.4)], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0), x0: n * 61, v: (n % 2 ? -1 : 1) * (14 + (n % 3) * 3) });
  on(t => cars.forEach(c => { c.c.position.x = -420 + (((c.x0 + c.v * t) % 840) + 840) % 840; }));
  const palms = [];
  for (let x = -400; x <= 400; x += 16) palms.push(palm(kit, world, [x + r0() * 4, 0, -152 + r0() * 3], 1.1 + r0() * 0.3, (r0() - 0.5) * 0.12));
  kit.city(world, [-700, 420, 700, 700], { seed: 5, minH: 20, maxH: 150, cell: 34, fill: 0.7 });     // downtown across the water
  for (let i = 0; i < 40; i++) kit.box(world, [20 + r0() * 30, 6 + r0() * 18, 20 + r0() * 30], r0() < 0.5 ? 0xefe6d6 : 0xe3d8c4, [-600 + r0() * 1200, 0, -230 - r0() * 300]);  // island villas

  // ---------------- the beach (hook) ----------------
  const beach = new THREE.Group(); world.add(beach);
  const umbrellas = [], sunbathers = [];
  const UC = [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0xffffff, 0x6cc3a0];
  for (let k = 0; k < 28; k++) {
    const x = 80 + k * 6.5 + r0() * 2, z = LAND - 4.5 - (k % 2) * 4 - r0() * 3;
    umbrellas.push(umbrella(kit, beach, [x, 0, z], UC[k % 5]));
    kit.box(beach, [1.0, 0.25, 2.0], UC[(k + 2) % 5], [x + 1.4, 0, z + 0.4]);
  }
  for (let k = 0; k < 16; k++) palms.push(palm(kit, beach, [75 + k * 12 + r0() * 5, 0, LAND - 17 - r0() * 8], 1.0 + r0() * 0.4, (r0() - 0.5) * 0.2));
  for (let k = 0; k < 9; k++) palms.push(palm(kit, beach, [130 + k * 14 + r0() * 4, 0, LAND - 6.5], 0.8 + r0() * 0.3, (r0() - 0.5) * 0.25));
  for (let n = 0; n < 34; n++) { const p = kit.person(beach, [80 + r0() * 180, 0, LAND - 2.5 - r0() * 11]); sunbathers.push({ p, x0: p.position.x, v: (r0() < 0.5 ? -1 : 1) * (0.8 + r0() * 1.2), ph: r0() * 6 }); }
  const foam = []; for (let k = 0; k < 40; k++) { const m = kit.box(beach, [5 + r0() * 6, 0.12, 0.8], 0xf6fbff, [60 + k * 6.5, SEA + 0.05, LAND + 8]); m.castShadow = false; foam.push({ m, ph: r0() * 6 }); }
  const thermo = new THREE.Group(); thermo.position.set(118, 0, LAND - 2); beach.add(thermo);
  kit.box(thermo, [0.9, 5.4, 0.9], 0xffffff, [0, 0, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), kit.mat(0xe8402f)); bulb.position.y = 0.5; thermo.add(bulb);
  const mercury = kit.box(thermo, [0.5, 4.6, 0.95], 0xe8402f, [0, 0.6, 0]);
  const sunS = sunSprite(); scene.add(sunS); sunS.visible = false;

  // ---------------- platform & cells ----------------
  const cells = [];
  for (let i = -7; i <= 7; i++) for (let j = -8; j <= 7; j++) {
    const x = i * PIT, z = j * PIT, rr = Math.hypot(x, z);
    const channel = (j === 2 && i <= -2 && i >= -7) || (i === 3 && j >= 2);
    const causeway = i === 0 && j <= -7 && j >= -8;
    if (rr > 96 && !causeway) continue;
    cells.push({ i, j, x, z, rr, channel, land: !channel, inner: rr <= 80 && !channel });
  }
  const cellAt = (i, j) => cells.find(c => c.i === i && c.j === j);
  const isPier = c => Math.abs(c.i) === 4 && Math.abs(c.j) === 4;
  const isPlaza = c => Math.abs(c.i) <= 1 && Math.abs(c.j) <= 1;
  let cand = cells.filter(c => c.inner && !isPlaza(c));
  const rB = rng(55);
  while (cand.length > 55) { const k = Math.floor(rB() * cand.length); if (isPier(cand[k])) continue; cand.splice(k, 1); }
  const bset = new Set(cand);
  const tileMat = kit.mat(0xe9e2d3, { unique: true, emissive: 0xff5a1f, emissiveIntensity: 0 });
  instBoxes(world, tileMat, cells.filter(c => c.land).map(c => ({ p: [c.x, -1.0, c.z], s: [PIT + 0.02, 2.0, PIT + 0.02] })));
  // channel walls
  const cw = [];
  cells.filter(c => c.channel).forEach(c => { for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = cellAt(c.i + di, c.j + dj); if (n && n.land) cw.push({ p: [c.x + di * PIT / 2, -0.7, c.z + dj * PIT / 2], s: dj ? [PIT, 1.4, 0.4] : [0.4, 1.4, PIT] }); } });
  instBoxes(world, kit.mat(0xcfc6b4), cw);

  // ---------------- 55 buildings ----------------
  const BM = [kit.mat(0xf4f2ed, { unique: true }), kit.mat(0xebe6dc, { unique: true }), kit.mat(0xdfd6c6, { unique: true })];
  const buildings = [];
  cand.forEach((c, n) => {
    const pier = isPier(c);
    const w = pier ? 11.5 : 8.4 + rB() * 2.2, d = pier ? 11.5 : 8.4 + rB() * 2.2;
    const h = pier ? underside(c.rr) : Math.min(underside(c.rr + 6) - 3, 6 + rB() * 10);
    const g = new THREE.Group(); g.position.set(c.x, 0, c.z); world.add(g);
    const m = BM[n % 3];
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: m });
    if (!pier && rB() < 0.5) kit.box(g, [w * 0.55, 2.5, d * 0.5], 0, [w * 0.12, h, -d * 0.1], { material: m });
    kit.box(g, [w + 0.3, 0.4, d + 0.3], 0, [0, h - 0.4, 0], { material: BM[(n + 1) % 3] });     // roof edge
    const face = rB() < 0.5 ? 1 : -1;
    kit.box(g, [2.4, 3.2, 0.3], 0x4a4f55, [(rB() - 0.5) * (w - 3), 0, face * d / 2]);          // doorway
    for (let k = 0; k < 3; k++) kit.box(g, [0.5, Math.min(4, h * 0.4), 0.25], 0x6d7f8e, [-w / 3 + k * w / 3, h * 0.35, -face * d / 2]);  // slit windows
    g.userData = { c, w, h, d, pier }; buildings.push(g);
  });
  const occluders = []; buildings.forEach(b => b.traverse(o => o.isMesh && occluders.push(o)));
  // piers (inside the four corner buildings)
  const pierMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff4a1a, emissiveIntensity: 0 });
  const piers = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, underside(77.8) + 0.5, 12), pierMat);
    m.position.set(sx * 55, underside(77.8) / 2, sz * 55); m.visible = false; world.add(m); return m;
  });

  // plazas: palms, benches
  const plazaPalms = [];
  cells.filter(c => c.inner && !bset.has(c)).forEach(c => { if (isPlaza(c)) { if ((c.i + c.j) % 2 === 0 && !(c.i === 0 && c.j === 0)) plazaPalms.push(palm(kit, world, [c.x + 3, 0, c.z - 3], 0.9)); } else plazaPalms.push(palm(kit, world, [c.x, 0, c.z], 0.8 + rB() * 0.3)); });

  // people: walkers along lanes (both sides land) + plaza crowd
  const landIn = (i, j) => { const c = cellAt(i, j); return c && c.inner; };
  const runs = [];
  for (let j = -7; j <= 6; j++) { let s = null; for (let i = -7; i <= 8; i++) { const ok = landIn(i, j) && landIn(i, j + 1); if (ok && s === null) s = i; if (!ok && s !== null) { if (i - s >= 2) runs.push({ ax: 'x', a: (s - 0.5) * PIT, b: (i - 0.5) * PIT, c: (j + 0.5) * PIT }); s = null; } } }
  for (let i = -7; i <= 6; i++) { let s = null; for (let j = -7; j <= 8; j++) { const ok = landIn(i, j) && landIn(i + 1, j); if (ok && s === null) s = j; if (!ok && s !== null) { if (j - s >= 2) runs.push({ ax: 'z', a: (s - 0.5) * PIT, b: (j - 0.5) * PIT, c: (i + 0.5) * PIT }); s = null; } } }
  const walkers = [];
  for (let n = 0; n < 150; n++) { const rn = runs[n % runs.length]; const p = kit.person(world, [0, 0, 0]); walkers.push({ p, rn, u0: r0(), v: 1.1 + r0() * 0.8, off: (r0() - 0.5) * 1.6 }); }
  const plazaFolk = [];
  for (let n = 0; n < 34; n++) { const p = kit.person(world, [0, 0, 0]); let cx = (r0() - 0.5) * 34, cz = (r0() - 0.5) * 34; if (Math.hypot(cx - 9, cz - 5) < 8) cx -= 18; plazaFolk.push({ p, cx, cz, rad: 1 + r0() * 3, w: (r0() < 0.5 ? -1 : 1) * (0.25 + r0() * 0.3), ph: r0() * 6 }); }
  // kayaks in the channels
  const kayaks = [];
  for (let n = 0; n < 6; n++) { const g = new THREE.Group(); world.add(g); kit.box(g, [4, 0.5, 1.0], [0xe86a5c, 0xf2c14e, 0x4f8fd6][n % 3], [0, SEA - 0.1, 0]); kit.person(g, [0, SEA + 0.1, 0], 0.8); kayaks.push({ g, ch: n % 2, u0: n / 6, v: 0.05 + (n % 3) * 0.012 }); }
  const ripples = []; for (let n = 0; n < 90; n++) { const m = kit.box(world, [0.3, 0.04, 1.5 + r0() * 2], 0xe9f5fb, [0, SEA + 0.02, 0]); m.castShadow = false; ripples.push({ m, ch: n % 2, u0: r0(), off: (r0() - 0.5) * 10, v: 0.02 + r0() * 0.02 }); }
  const promen = []; for (let n = 0; n < 30; n++) { const p = kit.person(world, [0, 0, 0]); promen.push({ p, side: n % 2 ? 1 : -1, z0: r0() * 60, v: (r0() < 0.5 ? -1 : 1) * (1 + r0() * 0.8) }); }
  const chanPos = (ch, u, off) => ch ? V3(3 * PIT + off * 0.9, 0, lerp(2 * PIT - 4, 100, u)) : V3(lerp(-100, -2 * PIT + 4, u), 0, 2 * PIT + off * 0.9);

  // ---------------- naive sealed box ----------------
  const BOX = new THREE.Group(); world.add(BOX); BOX.visible = false;
  const BOXH = 16;
  kit.box(BOX, [166, BOXH, 166], 0xf1efe9, [0, 0, 0]);
  kit.box(BOX, [167, 0.6, 167], 0xd9d4cb, [0, BOXH - 0.6, 0]);
  for (let k = -3; k <= 3; k++) kit.box(BOX, [6, 4, 0.3], 0x4a4f55, [k * 22, 0, 83.1]);
  const boxFolk = []; for (let n = 0; n < 40; n++) { const p = kit.person(BOX, [0, 0, 87 + r0() * 4]); boxFolk.push({ p, x0: -45 + r0() * 90, v: (r0() < 0.5 ? -1 : 1) * (1.2 + r0()) }); }
  const dust = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xeadcbc, { transparent: true, opacity: 0.6, unique: true })); m.visible = false; world.add(m); const a = n / 60 * Math.PI * 2; dust.push({ m, x: -80 + (n % 20) * 8.4, z: 86 + (n % 3) * 2, s: 1.5 + r0() * 2.5 }); }
  const fans = [], acUnits = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    const g = new THREE.Group(); g.position.set(a * 26 + 6, BOXH, b * 26 + 6); BOX.add(g); acUnits.push(g);
    kit.box(g, [8, 2.6, 8], 0xb9bfc6, [0, 0, 0]);
    for (const [fx, fz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 16), kit.mat(0x4b525a)); ring.position.set(fx, 2.7, fz); g.add(ring);
      const fan = new THREE.Group(); fan.position.set(fx, 2.95, fz); g.add(fan);
      for (let q = 0; q < 3; q++) { const bl = kit.box(fan, [3.0, 0.08, 0.55], 0xe3e7ea, [0, 0, 0], { center: true }); bl.rotation.y = q * Math.PI / 3 * 2; }
      fans.push(fan);
    }
    kit.box(g, [1.2, 1.2, 14], 0x9aa1a8, [0, 0, -9]);                       // duct
  }
  const coins = []; for (let n = 0; n < 50; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.22, 14), kit.mat(0xf2c14e, { metalness: 0.5, roughness: 0.35 })); m.castShadow = true; BOX.add(m); m.visible = false; coins.push({ m, u: acUnits[n % acUnits.length], ph: (n * 0.37) % 1, dx: (r0() - 0.5) * 14, dz: (r0() - 0.5) * 14, sp: 3 + r0() * 4 }); }

  // heat particles (lanes baking)
  const heat = []; for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.4), kit.mat(0xff9a4a, { transparent: true, opacity: 0.35, emissive: 0xff7a2a, emissiveIntensity: 0.6, unique: true })); m.visible = false; world.add(m); heat.push({ m, rn: runs[n % runs.length], u: r0(), ph: r0() }); }

  // ---------------- the dome ----------------
  const dome = new THREE.Group(); world.add(dome);
  const aW = Math.PI / 4, WH = 0.55;                                     // cutaway wedge (south-east)
  const spans = { rest: [aW + WH, aW - WH + Math.PI * 2], wedge: [aW - WH, aW + WH] };
  const layers = [];
  const mkLayer = (kind, k) => {
    const tile = kind === 'out' ? 7.2 + k * 1.1 : 5.6 + k * 0.9;
    const tex = latticeTexture(kind === 'out' ? 0.05 : 0.042, k % 2); tex.repeat.set(1 / tile, 1 / tile); tex.rotation = (kind === 'out' ? 0 : 0.2) + k * 0.33;
    const m = new THREE.MeshStandardMaterial({ color: kind === 'out' ? 0xdfe3e8 : 0xc9cdd2, map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: false, metalness: 0.35, roughness: 0.45 });
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    const g = new THREE.Group(); dome.add(g);
    const parts = {};
    for (const [nm, [a0, a1]] of Object.entries(spans)) {
      const mesh = new THREE.Mesh(capGeo(0, R, a0, a1, surf, 24, nm === 'rest' ? 110 : 24), m);
      mesh.customDepthMaterial = dm; mesh.castShadow = (kind === 'out') === (k % 2 === 0); mesh.receiveShadow = false; g.add(mesh); parts[nm] = mesh;
    }
    const L = { kind, k, g, parts, mat: m, off: kind === 'out' ? OUT[k] : -(FRAME + INN[k]), spin: (k + (kind === 'out' ? 0 : 4)) * 0.09 };
    layers.push(L); return L;
  };
  for (let k = 0; k < 4; k++) mkLayer('out', k);
  for (let k = 0; k < 4; k++) mkLayer('in', k);
  // steel space frame between the cladding
  const nodes = new Map(), segs = [], SP = 9;
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const x = i * SP, z = j * SP, rr = Math.hypot(x, z); if (rr <= 88) nodes.set(i + ',' + j, { t: V3(x, surf(rr), z), b: V3(x, surf(rr) - FRAME, z) }); }
  for (const [kk, n] of nodes) {
    const [i, j] = kk.split(',').map(Number); segs.push([n.t, n.b]);
    for (const [di, dj] of [[1, 0], [0, 1]]) { const m = nodes.get((i + di) + ',' + (j + dj)); if (m) segs.push([n.t, m.t], [n.b, m.b], [n.t, m.b]); }
  }
  const frameMat = kit.mat(0x6f777f, { unique: true, metalness: 0.4, roughness: 0.5 });
  const frame = instRods(dome, frameMat, segs, 0.32); frame.visible = false; frame.castShadow = false;
  // rim fascia + rim top
  const rimMat = kit.mat(0xd4d8dd, { unique: true, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide });
  rimMat.side = THREE.DoubleSide;
  const fascia = {}, rimTop = {};
  for (const [nm, [a0, a1]] of Object.entries(spans)) {
    fascia[nm] = new THREE.Mesh(ringGeo(R, underside(R), topside(R) + 0.3, a0, a1, nm === 'rest' ? 160 : 30), rimMat); fascia[nm].castShadow = true; dome.add(fascia[nm]);
    rimTop[nm] = new THREE.Mesh(capGeo(R - 0.9, R + 0.05, a0, a1, () => topside(R) + 0.3, 2, nm === 'rest' ? 160 : 30), rimMat); rimTop[nm].castShadow = true; dome.add(rimTop[nm]);
  }
  // naive solid lid
  const lidMat = kit.mat(0x8f969e, { unique: true, transparent: true, side: THREE.DoubleSide });
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8a8f96'; g.lineWidth = 6; g.strokeRect(0, 0, 128, 128); g.fillStyle = '#c9ccd0'; g.fillRect(20, 20, 40, 40); g.fillRect(68, 68, 40, 40);
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1 / 11, 1 / 11); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; lidMat.map = tx; lidMat.color.set(0xb4b9bf); }
  lidMat.side = THREE.DoubleSide;
  const lid = new THREE.Mesh(capGeo(0, R + 0.5, 0, Math.PI * 2, r => surf(r) - 1, 20, 120), lidMat); lid.castShadow = true; lid.visible = false; world.add(lid);
  // 180 m dimension line
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimY = topside(R) + 6, dimZ = 0;
  const dimL = kit.rod(world, [0, dimY, dimZ], [-R, dimY, dimZ], 0.6, 0, { material: dimMat }), dimR = kit.rod(world, [0, dimY, dimZ], [R, dimY, dimZ], 0.6, 0, { material: dimMat });
  const ticks = [-1, 1].map(s => kit.rod(world, [s * R, dimY - 4, dimZ], [s * R, dimY + 4, dimZ], 0.6, 0, { material: dimMat }));

  // ---------------- light spots for the Gus gag ----------------
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.85, depthWrite: false });
  const gSpots = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), spotMat); m.rotation.x = -Math.PI / 2; m.visible = false; world.add(m); return m; });
  const GP = [V3(8, 0, 6), V3(10.5, 0, 9), V3(7.5, 0, 11.5), V3(4.5, 0, 9.5)];

  // ---------------- weight balance (on the island) ----------------
  const BAL = new THREE.Group(); BAL.position.set(0, 0, -300); world.add(BAL);
  kit.box(BAL, [70, 0.8, 30], 0xcfc6b4, [0, 0, 0]);
  kit.box(BAL, [3, 38, 3], 0x5a6470, [0, 0, 0]);
  const beam = new THREE.Group(); beam.position.y = 38; BAL.add(beam);
  kit.box(beam, [74, 1.6, 1.6], 0x5a6470, [0, -0.8, 0]);
  const pans = [-1, 1].map(s => { const g = new THREE.Group(); BAL.add(g); kit.box(g, [20, 0.8, 20], 0x7d868f, [0, 0, 0]); for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) kit.rod(g, [dx, 0.8, dz], [0, 18, 0], 0.12, 0x3a3f47); g.userData.s = s; return g; });
  const mini = new THREE.Group(); pans[0].add(mini); mini.position.y = 0.8;
  { const mm = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, map: (() => { const t = latticeTexture(0.08, 1); t.repeat.set(1 / 3, 1 / 3); return t; })(), transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: false, metalness: 0.3, roughness: 0.5 });
    const md = new THREE.Mesh(capGeo(0, 9, 0, Math.PI * 2, r => 4 - r * r / 30, 10, 48), mm); mini.add(md);
    const md2 = new THREE.Mesh(capGeo(0, 9, 0, Math.PI * 2, r => 3.4 - r * r / 30, 10, 48), mm); mini.add(md2);
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) kit.box(mini, [1.2, 1.4, 1.2], 0xf4f2ed, [sx * 5.5, 0, sz * 5.5]);
    for (let k = 0; k < 6; k++) kit.box(mini, [2, 1 + (k % 3) * 0.4, 2], 0xf4f2ed, [-4 + (k % 3) * 4, 0, k < 3 ? -2 : 2]); }
  const tower = latticeTower(kit, pans[1], 30); tower.position.y = 0.8;
  const balFolk = []; for (let n = 0; n < 36; n++) { const p = kit.person(BAL, [0, 0.8, 0]); balFolk.push({ p, a0: r0() * 6.28, rad: 22 + r0() * 14, w: (r0() < 0.5 ? -1 : 1) * (0.05 + r0() * 0.05) }); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; palms.push(palm(kit, BAL, [Math.cos(a) * 48, 0, Math.sin(a) * 34], 1.1)); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(world, 1.6); gus.visible = false;
  const aG = 1.2, nG = V3(Math.cos(aG), 0, Math.sin(aG)), GF = nG.clone().multiplyScalar(R - 0.4).setY(topside(R) + 0.3);

  // ---------------- labels ----------------
  const H = hud(camera);
  const hudL = (txt, t0, t1, y, frac, o) => { const s = kit.label(world, txt, [0, 0, 0], 1, o); s.userData.txt = txt; return H.add(s, t0, t1, y, frac); };
  hudL('SAADIYAT ISLAND, ABU DHABI', 0.5, T0(1), 0.84, 0.062);
  hudL('COOLING BILL: $$$', T0(3) + 1.6, T0(4), 0.1, 0.085, 0);
  hudL('55 BUILDINGS', T0(4) + 1.6, T0(5), 0.1, 0.09);
  hudL('180 m', T0(7) + 2.6, T0(8), 0.1, 0.11);
  hudL('4 OUTER LAYERS', T0(10) + 1.8, T0(11), 0.07, 0.075);
  hudL('STEEL FRAME', T0(10) + 0.7, T0(11), 0.19, 0.06);
  hudL('4 INNER LAYERS', T0(10) + 3.4, T0(11), 0.78, 0.075);
  hudL('7,850 STARS', T0(11) + 0.4, T0(12), 0.1, 0.1);
  hudL('7,500 t', T0(16) + 1.4, T0(17), 0.08, 0.1);
  hudL('≈ BIG IRON TOWER', T0(16) + 3.4, T0(17), 0.8, 0.07);
  hudL('4 HIDDEN PIERS', T0(17) + 1.6, T0(18), 0.1, 0.09);
  hudL('LOUVRE ABU DHABI', T0(18) + 0.6, T0(19), 0.06, 0.1);
  hudL('Saadiyat Island · Abu Dhabi', T0(18) + 1.1, T0(19), 0.2, 0.06, { weight: 700 });
  const hot = kit.bubble(world, 'So hot!', [0, 0, 0], 1.3); hot.userData.txt = 'hot';
  const dark = kit.bubble(world, 'Lights?', [0, 0, 0], 1.3); dark.userData.txt = 'dark';
  const crumbs = kit.bubble(world, 'Crumbs!', [0, 0, 0], 0.9); crumbs.userData.txt = 'crumbs';
  const nextB = kit.bubble(world, 'Next?', [0, 0, 0], 0.62); nextB.userData.txt = 'Next';
  [hot, dark, crumbs, nextB].forEach(b => (b.visible = false));

  // ---------------- lane shot setup (S5) ----------------
  const laneRun = runs.filter(r => r.ax === 'x').sort((a, b) => (b.b - b.a) - (a.b - a.a))[0];
  const hotP = kit.person(world, [0, 0, 0]);

  // ---------------- helpers ----------------
  const focusSun = (x, z, half = 130, az = 0, el = 1) => {
    sun.target.position.set(x, 0, z);
    const ox = 120, oz = 140, ca = Math.cos(az), sa = Math.sin(az);
    sun.position.set(x + ox * ca - oz * sa, sun.position.y * el, z + ox * sa + oz * ca);
    const c = sun.shadow.camera; if (c.right !== half) { c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.updateProjectionMatrix(); }
  };
  const E = t => t >= T0(10) && t < T0(11) + 1.0 ? lerp(3.6, 1, prog(t, T0(11), 0.9)) : 1;

  // ---------------- timeline ----------------
  on(t => {
    // light
    setGolden(prog(t, T0(18) - 0.2, 1.6));
    const atBal = t >= T0(16) && t < T0(17), atBeach = t < T0(1);
    const az = t >= T0(12) && t < T0(16) ? -0.25 + 0.5 * (t - T0(12)) / (T0(16) - T0(12)) : 0;
    focusSun(atBeach ? 150 : atBal ? 0 : 0, atBeach ? -110 : atBal ? -300 : 0, atBeach || atBal ? 110 : 115, az);
    let hi = 1.5 - 0.5 * prog(t, T0(18) - 0.2, 1.6), si = 2.6;
    if (t >= T0(5) && t < T0(6)) si = 3.3;
    if (t >= T0(8) && t < T0(9)) hi = 0.75;
    if (t >= T0(12) && t < T0(16)) { hi = 0.8; si = lerp(0.5, 3.2, prog(t, T0(12) + 0.1, 0.6)); }
    hemi.intensity = hi; sun.intensity = si;

    // beach (S0)
    beach.visible = t < T0(2);
    sunbathers.forEach(s => { s.p.position.x = s.x0 + Math.sin(t * 0.6 + s.ph) * 3 * s.v; s.p.position.y = Math.abs(Math.sin(t * 7 + s.ph)) * 0.1; });
    foam.forEach(f => { f.m.position.z = LAND + 6 + Math.sin(t * 2.2 + f.ph) * 2.5; f.m.scale.x = 0.7 + 0.3 * Math.sin(t * 3 + f.ph); });
    mercury.scale.y = lerp(0.25, 1.05, prog(t, 0.4, 3.2, ease.out)); mercury.position.y = 0.6;
    [...palms, ...plazaPalms].forEach((p, n) => { p.userData.crown.rotation.y = Math.sin(t * 1.3 + n) * 0.12; p.userData.crown.rotation.z = Math.sin(t * 1.9 + n * 0.7) * 0.05; });

    // sealed box (S1-S3)
    BOX.visible = t >= T0(1) && t < T0(4);
    BOX.scale.y = Math.max(0.001, prog(t, T0(1) + 0.1, 1.5, ease.back));
    boxFolk.forEach(f => { f.p.position.x = -45 + (((f.x0 + 45) + f.v * t) % 90 + 90) % 90; f.p.position.y = Math.abs(Math.sin(t * 8 + f.x0)) * 0.1; f.p.scale.y = 1 / Math.max(0.05, BOX.scale.y); f.p.visible = BOX.scale.y > 0.9; });
    dust.forEach(d => { const k = clamp((t - T0(1) - 1.0) / 2.4); d.m.visible = t >= T0(1) + 1.0 && t < T0(2); d.m.position.set(d.x + (d.x > 0 ? 1 : -1) * k * 6, 1 + k * 4, d.z + k * 10); d.m.scale.setScalar(d.s * (0.5 + k * 2)); d.m.material.opacity = 0.6 * (1 - k); });
    fans.forEach((f, n) => (f.rotation.y = t * (9 + (n % 3)) ));
    coins.forEach(c => {
      const u = ((t - T0(3)) * 0.55 + c.ph) % 1, on_ = t >= T0(3) + 0.5 && t < T0(4);
      c.m.visible = on_; if (!on_) return;
      c.m.position.set(c.u.position.x + c.dx * u, BOXH + 3 + c.sp * 9 * u - 30 * u * u, c.u.position.z + c.dz * u);
      c.m.rotation.set(t * 6 + c.ph * 9, 0, t * 4);
    });

    // buildings: hidden in the box, then split (S4)
    buildings.forEach(b => {
      const U = b.userData; b.visible = t >= T0(4);
      const k = prog(t, T0(4) + 0.3 + U.c.rr / 80 * 1.0, 1.0, ease.out);
      b.scale.set(lerp(PIT / U.w, 1, k), lerp(BOXH / U.h, 1, k), lerp(PIT / U.d, 1, k));
    });
    const xr = t >= T0(17) && t < T0(18) ? prog(t, T0(17) + 0.4, 0.6) : 0;
    [...BM, kit.mat(0x4a4f55), kit.mat(0x6d7f8e)].forEach(m => { if (m.transparent !== xr > 0) { m.transparent = xr > 0; m.needsUpdate = true; } m.opacity = 1 - 0.8 * xr; m.depthWrite = xr < 0.5; });
    piers.forEach(p => (p.visible = xr > 0.02));
    pierMat.emissiveIntensity = 0.6 + 0.6 * Math.sin(t * 8);
    tileMat.emissiveIntensity = t >= T0(5) && t < T0(6) ? 0.25 * prog(t, T0(5) + 0.3, 1.2) * (0.8 + 0.2 * Math.sin(t * 9)) : 0;

    // people
    const peopleOn = t >= T0(4) + 1.2;
    walkers.forEach(w => {
      const L = w.rn.b - w.rn.a, s = ((w.u0 * L * 2 + w.v * t) % (2 * L)), u = s < L ? s : 2 * L - s;
      const a = w.rn.a + u, c = w.rn.c + w.off;
      w.p.position.set(w.rn.ax === 'x' ? a : c, Math.abs(Math.sin(t * 8 + w.u0 * 9)) * 0.1, w.rn.ax === 'x' ? c : a);
      w.p.visible = peopleOn;
    });
    plazaFolk.forEach(f => { const a = f.ph + t * f.w; f.p.position.set(f.cx + Math.cos(a) * f.rad, Math.abs(Math.sin(t * 7 + f.ph)) * 0.1, f.cz + Math.sin(a) * f.rad); f.p.visible = peopleOn; });
    promen.forEach(w => { const zz = 2 * PIT - 5 + ((w.z0 + w.v * t) % 60 + 60) % 60; w.p.position.set(3 * PIT + w.side * 7.5, Math.abs(Math.sin(t * 8 + w.z0)) * 0.1, zz); w.p.visible = peopleOn; });
    kayaks.forEach(k => { const u = (k.u0 + k.v * t) % 1; k.g.position.copy(chanPos(k.ch, u, k.ch ? -4.5 : -1.5)); k.g.rotation.y = k.ch ? Math.PI / 2 : 0; k.g.visible = t >= T0(4); });
    ripples.forEach(r => { const u = (r.u0 + r.v * t) % 1; r.m.position.copy(chanPos(r.ch, u, r.off)).setY(SEA + 0.02); r.m.rotation.y = r.ch ? 0 : Math.PI / 2; r.m.visible = t >= T0(4); });

    // heat (S5)
    heat.forEach(h => { const on_ = t >= T0(5) && t < T0(6); h.m.visible = on_; if (!on_) return; const L = h.rn.b - h.rn.a, a = h.rn.a + h.u * L, yy = ((t * 1.4 + h.ph * 3) % 3); h.m.position.set(h.rn.ax === 'x' ? a : h.rn.c, 0.5 + yy * 2, h.rn.ax === 'x' ? h.rn.c : a); h.m.quaternion.copy(camera.quaternion); h.m.material.opacity = 0.35 * Math.sin(yy / 3 * Math.PI); });
    hotP.visible = t >= T0(5) && t < T0(6); hotP.position.set(laneRun.a + 30, 0, laneRun.c + 0.9);
    hot.position.set(hotP.position.x + 0.3, 3.6, hotP.position.z); vis(hot, t, T0(5) + 1.0, T0(6)); if (hot.visible) pop(hot, t, T0(5) + 1.0);

    // lid (S6-S9)
    const lidOn = t >= T0(6) && t < T0(9) + 0.9;
    lid.visible = lidOn;
    if (lidOn) {
      const drop = prog(t, T0(6), D(6) + D(7) * 0.75, ease.out), off = t < T0(9) ? 0 : prog(t, T0(9) + 0.05, 0.8, ease.in);
      lid.position.y = (1 - drop) * 150 + off * 90; lid.rotation.y = (1 - drop) * 2.2 + off * 1.2; lid.rotation.z = (1 - drop) * 0.25;
      lidMat.opacity = 1 - off; if (lidMat.transparent !== off > 0) { lidMat.transparent = off > 0; lidMat.needsUpdate = true; }
    }
    const dk = t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 2.0, 0.6, ease.out) : 0;
    [dimL, dimR].forEach(r => kit.growRod(r, dk)); ticks.forEach(r => (r.visible = dk > 0.95));
    dark.position.set(-4.5, 3.3, -3); vis(dark, t, T0(8) + 1.2, T0(9)); if (dark.visible) pop(dark, t, T0(8) + 1.2);

    // dome layers (S10 onwards)
    const e = E(t), exploded = t >= T0(10) && t < T0(11);
    frame.visible = t >= T0(10) + 0.3;
    frame.scale.set(1, t < T0(11) ? Math.max(0.01, prog(t, T0(10) + 0.3, 0.8, ease.out)) : 1, 1);
    layers.forEach(L => {
      const idx = L.kind === 'out' ? L.k : 4 + L.k;
      const tin = T0(10) + (L.kind === 'out' ? 1.2 + L.k * 0.4 : 2.9 + L.k * 0.4);
      const k = t >= T0(11) ? 1 : prog(t, tin, 0.5, ease.out);
      L.g.visible = t >= T0(10) && (t >= T0(11) || t >= tin);
      L.g.position.y = L.off * e + (L.kind === 'out' ? 1 : -1) * (1 - k) * 30;
      L.parts.wedge.visible = !exploded;
      const spin = t >= T0(11) ? lerp(-1, 0, prog(t, T0(11) + 0.2, D(11) - 0.4, ease.inOut)) : -1;
      L.g.rotation.y = L.spin * spin * 3 + (t >= T0(12) && t < T0(16) ? 0 : 0);
    });
    for (const nm of ['rest', 'wedge']) { fascia[nm].visible = rimTop[nm].visible = t >= T0(11) && !(t < T0(11) + 0.3); }

    // Gus chases spots (S14)
    const gOn14 = t >= T0(14) && t < T0(15);
    gSpots.forEach(s => (s.visible = false));
    if (gOn14) {
      const u = (t - T0(14)) / D(14) * 3, k = Math.min(2, Math.floor(u)), f = u - k;
      const A = GP[k], B = GP[k + 1], slide = prog(f, 0.45, 0.3, ease.out);
      const spot = gSpots[k]; spot.visible = true; spot.position.copy(B.clone().lerp(GP[k + 1 < 3 ? k + 2 : 3].clone().add(V3(1.5, 0, -1)), slide)).setY(0.04);
      if (k < 2) { gSpots[k + 1].visible = true; gSpots[k + 1].position.copy(GP[k + 2]).setY(0.04); }
      const fl = prog(f, 0, 0.5, ease.inOut), pos = A.clone().lerp(B, fl);
      pos.y = Math.sin(fl * Math.PI) * 2.2;
      gus.position.copy(pos); gus.rotation.set(0, Math.atan2(-(B.z - A.z), B.x - A.x), f > 0.5 ? Math.sin((f - 0.5) * 30) * 0.35 : 0);
      gus.userData.flap(t, fl > 0.02 && fl < 0.98);
    }
    vis(crumbs, t, T0(14) + 0.9, T0(15)); if (crumbs.visible) { crumbs.position.copy(gus.position).add(V3(0.4, 2.2, 0)); pop(crumbs, t, T0(14) + 0.9); }

    // balance (S16)
    BAL.visible = atBal;
    const th = 0.34 * Math.cos((t - T0(16)) * 2.6) * Math.exp(-(t - T0(16)) * 0.32);
    beam.rotation.z = th;
    balFolk.forEach(f => { const a = f.a0 + f.w * t; f.p.position.set(Math.cos(a) * f.rad, 0.8 + Math.abs(Math.sin(t * 8 + f.a0)) * 0.1, Math.sin(a) * f.rad * 0.4); });
    pans.forEach(p => { const s = p.userData.s; p.position.set(s * 35 * Math.cos(th), 38 + s * 35 * Math.sin(th) - 19, 0); });

    // Gus in the finale (S18-S19): flies in and perches on the rim
    if (t >= T0(18)) {
      const k = prog(t, T0(18) + 1.2, T0(19) - T0(18) - 1.2, ease.out);
      const from = GF.clone().add(nG.clone().multiplyScalar(30)).add(V3(-25, 22, 0));
      gus.position.copy(from.lerp(GF, k));
      gus.rotation.set(0, Math.atan2(-nG.z, nG.x) + 0.55 + (k > 0.98 ? Math.sin(t * 2.2) * 0.12 : 0), 0);
      gus.userData.flap(t, k < 0.98 || (t >= T0(19) + 0.1 && (t - T0(19)) % 0.7 < 0.3));
      if (k >= 0.98) { gus.position.y += Math.abs(Math.sin(t * 5)) * 0.25; gus.rotation.z = Math.sin(t * 7) * 0.12; }
    }
    gus.visible = gOn14 || t >= T0(18) + 1.2;
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const lz = laneRun.c, la = laneRun.a;
  const C = (r, h, a = aW) => [r * Math.cos(a), h, r * Math.sin(a)];
  dir.add({ t0: 0, from: { pos: [250, 2.4, LAND + 1.5], look: [212, 1.8, LAND - 9] }, to: { pos: [146, 3.2, LAND + 2], look: [106, 2.0, LAND - 10] }, ease: ease.linear, push: 0, drift: 0.08 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 175, radius2: 150, height: 34, height2: 46, a0: 0.35, a1: 1.05, lookY: 6 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [100, 32, 96], look: [44, BOXH + 1, 44] }, to: { pos: [44, 24, 78], look: [4, BOXH + 1, 22] }, push: 0.06, drift: 0.3 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 108, radius2: 82, height: 72, height2: 48, a0: 1.25, a1: 0.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [la - 4, 5.5, lz], look: [la + 20, 1.0, lz] }, to: { pos: [la + 20, 5.0, lz], look: [la + 44, 1.0, lz] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 180, radius2: 150, height: 64, height2: 44, a0: 0.25, a1: 2.05, lookY: 14 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-3, 4.6, 17], look: [6, 1.2, -6] }, to: { pos: [7, 4.2, 17], look: [-4, 1.2, -6] }, push: 0, drift: 0.1 })
    .add({ t0: T0(9), from: { pos: C(185, 60), look: C(40, 18) }, to: { pos: C(138, 36), look: C(48, 22) }, push: 0, drift: 0.22 })
    .add({ t0: T0(11), from: { pos: [48, 72, 62], look: [5, 30, 8] }, to: { pos: [-12, 60, 34], look: [-18, 30, -12] }, push: 0, drift: 0.3 })
    .add({ t0: T0(12), from: { pos: [-15, 5.5, -13], look: [6, 0, 6] }, to: { pos: [12, 4.2, -12], look: [-2, 0, 9] }, push: 0, drift: 0.15 })
    .add({ t0: T0(14), from: { pos: [13.5, 1.6, 0.5], look: [8, 0.7, 7.5] }, to: { pos: [11.5, 1.4, 3.5], look: [6.5, 0.8, 10] }, push: 0, drift: 0.25 })
    .add({ t0: T0(15), from: { pos: [3 * PIT + 4, 2.6, 2 * PIT - 8], look: [3 * PIT - 3, 1.0, 2 * PIT + 16] }, to: { pos: [3 * PIT + 3, 2.2, 2 * PIT + 26], look: [3 * PIT - 3, 1.2, 2 * PIT + 52] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(16), orbit: { center: [0, 0, -300], radius: 112, radius2: 94, height: 30, height2: 24, a0: -0.5, a1: 0.5, lookY: 22 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 118, radius2: 108, height: 6, height2: 5.5, a0: 0.3, a1: 1.0, lookY: 13 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [60, 30, 260], look: [0, 18, 0] }, to: { pos: [60, 30, 260], look: [0, 18, 0] } });
  const W_ = words || [];
  const at = re => (W_.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(9), T0(12), at(/^55/), at(/^180/), at(/^7,?850/), at(/^7,?500/), at(/^four$/i), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // final shot (S18-S19): one continuous glide that ends closing in on Gus (below the caption band)
  const endPull = (d, hc, side) => GF.clone().add(nG.clone().multiplyScalar(d)).add(V3(0, hc, 0)).add(V3(-nG.z, 0, nG.x).multiplyScalar(side));
  const endPos = new THREE.CatmullRomCurve3([V3(135, 38, 165), V3(75, 30, 140), endPull(15.5, 4.0, 4.5), endPull(12, 2.8, 2.8), endPull(9.3, 2.0, 0.6)]);
  const kt = [T0(18), T0(19) - 0.6, T0(19) + 0.2, END];
  const endU = t => { for (let k = 0; k < 3; k++) if (t < kt[k + 1] || k === 2) { const l = clamp((t - kt[k]) / (kt[k + 1] - kt[k])); return (k + (k === 2 ? l : ease.smooth(l) * 0.7 + l * 0.3)) / 3; } };
  const qa = qaCheck(scene, camera, (p, t) => {
    const rr = Math.hypot(p.x, p.z);
    if (t >= T0(10) && rr < R + 1 && p.y > underside(rr, E(t)) - 0.6 && p.y < topside(rr, E(t)) + 0.6) return 'dome layers';
    if (BOX.visible && Math.abs(p.x) < 84 && Math.abs(p.z) < 84 && p.y < BOXH + 3) return 'box';
    for (const b of buildings) { const U = b.userData; if (b.visible && Math.abs(p.x - U.c.x) < U.w / 2 + 0.4 && Math.abs(p.z - U.c.z) < U.d / 2 + 0.4 && p.y < U.h + 3) return 'building'; }
    return null;
  });
  const _v = new THREE.Vector3();
  const avoidBand = o => {
    if (!o.visible) return;
    camera.updateMatrixWorld(); o.updateMatrixWorld();
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), f = new THREE.Vector3(); camera.getWorldDirection(f);
    const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), d = wp.clone().sub(camera.position).dot(f); if (d <= 0) return;
    const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const ys = o.scale.y, yb = (1 - (_v.copy(wp).project(camera).y)) / 2, top = yb - ys / (2 * half), bot = yb;   // bottom-anchored bubble
    if (bot <= 0.42 || top >= 0.58) return;
    const dy = (top + bot) / 2 < 0.5 || o === nextB && false ? (bot - 0.40) : -(0.60 - top);
    o.position.addScaledVector(up, (top + bot) / 2 < 0.5 ? dy * 2 * half : dy * 2 * half);
  };
  const base = dir.apply.bind(dir);
  const popH = (t, t0) => prog(t, t0, 0.4, ease.back);
  dir.apply = t => {
    const i = base(t);
    if (t >= T0(18)) {
      const u = endU(t), cp = endPos.getPoint(u); camera.position.copy(cp);
      // look so that Gus sits low in frame (~76% height) once we are close
      const kClose = prog(t, T0(19) - 0.6, 0.8, ease.inOut);
      const toG = GF.clone().add(V3(0, 1.0, 0)).sub(cp), dist = toG.length();
      const lookFar = V3(0, 18, 0), lookNear = GF.clone().add(V3(0, 1.0, 0)).add(V3(0, dist * Math.tan(THREE.MathUtils.degToRad(14.5)), 0));
      camera.lookAt(lookFar.lerp(lookNear, kClose));
    }
    if (t >= T0(19)) {
      camera.updateMatrixWorld(); const rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      nextB.position.copy(gus.position).addScaledVector(rt, 1.25).add(V3(0, 1.2, 0));
    }
    vis(nextB, t, T0(19) + 0.25, 1e9); if (nextB.visible) pop(nextB, t, T0(19) + 0.25);
    // the sun disc in the hook
    sunS.visible = t < T0(1);
    if (sunS.visible) {
      camera.updateMatrixWorld(); const f = new THREE.Vector3(); camera.getWorldDirection(f);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      sunS.position.copy(camera.position).addScaledVector(f, 60).addScaledVector(up, 17).addScaledVector(rt, 15);
      const s = 16 + 2 * Math.sin(t * 6); sunS.scale.set(s, s, 1); sunS.material.rotation = t * 2.2;
    }
    [hot, dark, crumbs, nextB].forEach(avoidBand);
    H.place(t, popH); qa(t); return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(3) + 1.6, T0(4) + 1.6, T0(5) + 1.0, T0(7) + 2.6, T0(8) + 1.2, T0(10) + 0.7, T0(10) + 1.8, T0(10) + 3.4, T0(11) + 0.4, T0(14) + 0.9, T0(16) + 1.4, T0(16) + 3.4, T0(17) + 1.6, T0(18) + 0.6, T0(19) + 0.25].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.5, type: 'thud' }, { t: T0(7) + 1.4, type: 'thud' });
  for (let k = 0; k < 4; k++) sfx.push({ t: T0(10) + 1.6 + k * 0.4, type: 'thud' }, { t: T0(10) + 3.3 + k * 0.4, type: 'thud' });
  sfx.push({ t: T0(12) + 0.5, type: 'ding' }, { t: T0(17) + 2.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`louvre-abu-dhabi: ${buildings.length} buildings, ${segs.length} frame bars, ${runs.length} lanes, ${walkers.length} walkers`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

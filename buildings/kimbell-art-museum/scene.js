// Kimbell Art Museum: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (...a) => new THREE.Vector3(...a);
  const { W, CH, PITCH, YS, RC, TH, SLIT } = L;

  // ======================= site context =======================
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: L.speckTex('#a8c77a', '#8fb565', '#bcd68e', [600, 600], 2600, 3), roughness: 0.95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); }
  kit.box(scene, [52, 0.06, 100], 0xffffff, [0, 0, 0], { material: new THREE.MeshStandardMaterial({ map: L.speckTex('#e2d8c2', '#c9bea6', '#f2ece0', [26, 50], 2200, 3), roughness: 0.95 }) }).castShadow = false;                 // gravel court under the museum
  kit.box(scene, [5, 0.07, 34], 0xe9e1cf, [0, 0, 64]).castShadow = false;                  // entry walk across the lawn
  // roads: front avenue (along x) and two side streets (along z)
  kit.box(scene, [900, 0.05, 8], 0x5f6368, [0, 0.01, 84]).castShadow = false;
  kit.box(scene, [900, 0.07, 2.4], 0xd9d4cb, [0, 0, 79]).castShadow = false;
  kit.box(scene, [900, 0.07, 2.4], 0xd9d4cb, [0, 0, 89.2]).castShadow = false;
  for (const x of [-72, 72]) { kit.box(scene, [8, 0.05, 900], 0x5f6368, [x, 0.012, 0]).castShadow = false; kit.box(scene, [2.4, 0.07, 900], 0xd9d4cb, [x + Math.sign(x) * -5.2, 0, 0]).castShadow = false; }
  for (let x = -440; x < 440; x += 6) kit.box(scene, [3, 0.03, 0.25], 0xf2f0e8, [x, 0.04, 84]).castShadow = false;
  // reflecting pools in front of the museum
  for (const sx of [-1, 1]) {
    kit.box(scene, [20, 0.5, 5.4], 0xd8d0bf, [sx * 15, 0, 52.5]);
    kit.water(scene, [19.2, 4.6], [sx * 15, 0.52, 52.5]);
  }
  // yaupon-style grove: tight rows of small trees on the front lawn
  const crowns = [], trunks = [], tg = rng(5);
  for (let x = -38; x <= 38; x += 4.4) for (let z = 58.5; z <= 75; z += 4.2) {
    if (Math.abs(x) < 4) continue;
    const s = 0.75 + tg() * 0.2;
    crowns.push({ p: [x + (tg() - 0.5) * 0.6, 2.3 * s, z], s: [s * 1.15, s * 0.95, s * 1.15], r: tg() * 3 }); trunks.push({ p: [x, 0.8 * s, z], s: [s, s, s] });
  }
  // street trees and park trees around the site
  for (let n = 0; n < 160; n++) {
    const x = -260 + tg() * 520, z = -260 + tg() * 520;
    if (Math.abs(x) < 34 && z > -60 && z < 78) continue;
    if (Math.abs(z - 84) < 7 || Math.abs(Math.abs(x) - 72) < 7) continue;
    if (z > 92 && Math.abs(x) < 300) continue;
    const s = 1.3 + tg() * 1.2;
    crowns.push({ p: [x, 2.4 * s, z], s: [s * 1.3, s * 1.4, s * 1.3], r: tg() * 3 }); trunks.push({ p: [x, 0.8 * s, z], s: [s, s, s] });
  }
  for (let x = -300; x < 300; x += 11) for (const z of [77.3, 91]) { if (Math.abs(x) < 6) continue; const s = 1.1 + tg() * 0.4; crowns.push({ p: [x, 2.4 * s, z], s: [s * 1.2, s * 1.3, s * 1.2], r: tg() * 3 }); trunks.push({ p: [x, 0.8 * s, z], s: [s, s, s] }); }
  L.inst(scene, new THREE.IcosahedronGeometry(1.3, 0), kit.mat(0x5f9a4a), crowns);
  L.inst(scene, new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5), kit.mat(P.trunk), trunks);
  // neighbourhood + distant downtown
  kit.city(scene, [-320, 95, 320, 330], { seed: 11, minH: 5, maxH: 26, cell: 22, fill: 0.75 });
  kit.city(scene, [-330, -330, -90, 60], { seed: 12, minH: 4, maxH: 16, cell: 24, fill: 0.5 });
  kit.city(scene, [90, -330, 330, 60], { seed: 13, minH: 4, maxH: 16, cell: 24, fill: 0.5 });
  kit.city(scene, [-160, -760, 220, -560], { seed: 14, minH: 40, maxH: 190, cell: 30, fill: 0.7 });
  // neighbouring low galleries (plain, unbranded)
  kit.box(scene, [46, 9, 40], 0xe7e1d6, [-118, 0, -10]); kit.box(scene, [38, 7, 52], 0xd7d9dc, [122, 0, 6]);

  // moving cars
  const cars = [];
  for (let n = 0; n < 14; n++) {
    const along = n < 8, lane = n % 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ c, along, lane, v: (7 + (n * 37) % 6) * lane, x0: n * 61, sx: n < 11 ? -72 : 72 });
  }
  on(t => cars.forEach(k => {
    const s = (((k.x0 + k.v * t) % 600) + 600) % 600 - 300;
    if (k.along) { k.c.position.set(s, 0, 84 + k.lane * 2); k.c.rotation.y = k.v > 0 ? 0 : Math.PI; }
    else { k.c.position.set(k.sx + k.lane * 2, 0, s * 0.8 - 40); k.c.rotation.y = k.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  // pedestrians outside (sidewalk + entry walk)
  const peds = [], pr = rng(17);
  for (let n = 0; n < 22; n++) {
    const p = kit.person(scene, [0, 0, 0]);
    const kind = n < 12 ? 'side' : 'walk';
    peds.push({ p, kind, ph: pr() * 100, v: (0.9 + pr() * 0.6) * (pr() > 0.5 ? 1 : -1), z: kind === 'side' ? (pr() > 0.5 ? 79 : 89.2) : 0, x: kind === 'walk' ? (pr() - 0.5) * 3.4 : 0 });
  }
  on(t => peds.forEach(k => {
    if (k.kind === 'side') { const x = ((k.ph * 7 + k.v * t * 1.6) % 160 + 160) % 160 - 80; k.p.position.set(x, Math.abs(Math.sin(t * 7 + k.ph)) * 0.05, k.z); }
    else { const z = ((k.ph + k.v * t * 1.2) % 30 + 30) % 30 + 48; k.p.position.set(k.x, Math.abs(Math.sin(t * 7 + k.ph)) * 0.05, z); }
  }));

  // strollers along the front facade
  const strollers = [0, 1, 2, 3, 4, 5, 6].map(n => ({ p: kit.person(scene, [0, 0, 0]), z: 49.6 + (n % 3) * 0.9, v: (n % 2 ? 1 : -1) * (1.1 + n * 0.12), x0: n * 7.3 }));
  on(t => strollers.forEach((k, n) => { k.p.visible = t < T0(19); const x = ((k.x0 + k.v * t) % 44 + 44) % 44 - 22; k.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.05, k.z); }));
  // sun disc (hook + early beats)
  const sunDisc = L.sunSprite(70); scene.add(sunDisc);
  const SUN0 = new THREE.Vector3(-70, 170, -190).normalize();
  const sweep = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 40, 16, 1, true), L.beamMat(0xffb830, 0.5));
  sweep.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), SUN0); sweep.visible = false; scene.add(sweep);

  // ======================= the museum =======================
  const MUS = new THREE.Group(); scene.add(MUS);
  const UNITS = [{ n: 6, z0: 17 }, { n: 4, z0: -15 }, { n: 6, z0: -47 }];
  const concrete = new THREE.MeshStandardMaterial({ map: L.gridTex('#cdc9c1', '#a9a49b', [0.8, 0.22], { lw: 7, speck: 1 }), roughness: 0.75, side: THREE.DoubleSide });
  const demoMat = concrete.clone(); demoMat.transparent = true;
  const skinMat = new THREE.MeshStandardMaterial({ map: L.gridTex('#d2d0cb', '#aeaaa3', [0.7, 0.35], { lw: 3, holes: true, speck: 0.6 }), roughness: 0.6, emissive: 0xe4ecf4, emissiveIntensity: 0, side: THREE.DoubleSide });
  const travertine = new THREE.MeshStandardMaterial({ map: L.gridTex('#e6dcc6', '#b8ab90', [0.5, 0.9], { lw: 6, speck: 2.5 }), roughness: 0.8 });
  const glassStrip = new THREE.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0xd8efff, emissiveIntensity: 0.35, roughness: 0.2, side: THREE.DoubleSide });
  const lunetteMat = glassStrip.clone(); lunetteMat.color.setHex(0xbfe6ff); lunetteMat.emissive.setHex(0x9fd8ff);
  const sideWallMat = new THREE.MeshStandardMaterial({ map: L.gridTex('#e6dcc6', '#cbbfa6', [15, 2], { lw: 4, speck: 1.5 }), roughness: 0.8 });
  const halvesG = L.halvesGeo(), skinG = L.skinGeo(), capG = L.capGeo(3.0);
  const refTex = L.dotsTexture();
  const refMat = new THREE.MeshStandardMaterial({ map: refTex, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide, emissive: 0x4a4d50 });
  const refG = L.reflectorGeo(L.L - 1.2);
  const endG = new THREE.ExtrudeGeometry(L.endWallShape(), { depth: 0.35, bevelEnabled: false }); endG.computeVertexNormals();
  const lunG = new THREE.ShapeGeometry(L.lunetteShape());
  const vaults = [], columns = [], beams = [], walls = [], strips = [];
  UNITS.forEach((u, ui) => {
    const zc = u.z0 + 15, xs = [];
    for (let i = 0; i < u.n; i++) xs.push((i - (u.n - 1) / 2) * PITCH);
    const edge = xs[u.n - 1] + W / 2 + CH / 2;
    u.zc = zc; u.xs = xs; u.edge = edge;
    xs.forEach((x, i) => {
      const g = new THREE.Group(); g.position.set(x, 0, zc); MUS.add(g);
      const demo = ui === 0 && i === 0;
      const halves = new THREE.Mesh(halvesG, demo ? demoMat : concrete); halves.castShadow = halves.receiveShadow = true; g.add(halves);
      const skin = new THREE.Mesh(skinG, skinMat); g.add(skin);
      const caps = [];
      for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(capG, demo ? demoMat : concrete); c.position.z = -13.5 + k * 3; c.castShadow = true; g.add(c); caps.push(c); }
      const struts = [];
      for (let k = 0; k < 10; k++) { const s = kit.box(g, [2 * SLIT + 0.3, 0.16, 0.18], 0xc4c0b8, [0, YS + 2 * RC - 0.16, -13.5 + k * 3], { center: true }); s.visible = false; struts.push(s); }
      const refl = new THREE.Mesh(refG, refMat); refl.castShadow = true; refl.visible = false; g.add(refl);
      const ends = [], luns = [];
      for (const s of [1, -1]) {
        const e = new THREE.Mesh(endG, travertine); e.position.z = s > 0 ? 15 - 0.35 : -15; e.castShadow = e.receiveShadow = true; g.add(e); ends.push(e);
        const l = new THREE.Mesh(lunG, lunetteMat); l.position.z = s > 0 ? 15 - 0.17 : -15 + 0.17; g.add(l); luns.push(l);
      }
      vaults.push({ g, x, zc, ui, i, halves, skin, caps, struts, refl, ends, luns, demo, k: vaults.length });
    });
    // channels / edge beams and corner columns
    const lines = [xs[0] - PITCH / 2, ...xs.map(x => x + PITCH / 2)];
    lines.forEach(lx => {
      const b = kit.box(MUS, [CH + 0.05, 0.45, L.L], 0xc3bfb7, [lx, YS - 0.45, zc]); beams.push(b);
      for (const z of [u.z0 + 0.3, u.z0 + 30 - 0.3]) { const c = kit.box(MUS, [0.6, YS - 0.45, 0.6], 0xc9c5bd, [lx, 0, z]); columns.push({ m: c, ui, lx, z }); }
    });
    // long side walls (infill) with a glass strip on top
    for (const s of [-1, 1]) {
      const w = kit.box(MUS, [0.4, YS - 0.7, 29.2], 0xe6dcc6, [s * edge, 0, zc], { material: sideWallMat }); walls.push({ m: w, ui, s });
      const st = kit.box(MUS, [0.3, 0.25, 29.2], 0xdff2ff, [s * edge, YS - 0.7, zc], { material: glassStrip }); st.castShadow = false; strips.push({ m: st, ui, s });
    }
  });
  const UA = UNITS[0];
  const demoV = vaults[0], midV = vaults[2], gagV = vaults[3];

  // interior of unit A: floor, partitions with abstract framed works, benches, visitors
  const INT = new THREE.Group(); scene.add(INT);
  kit.box(INT, [43.4, 0.08, 29.4], 0xc8a57a, [0, 0, 32], { material: new THREE.MeshStandardMaterial({ map: L.gridTex('#c8a57a', '#9c7b52', [10, 7], { planks: true, speck: 1 }), roughness: 0.7 }) }).castShadow = false;
  const artMats = [], partitions = [];
  const partMat = new THREE.MeshStandardMaterial({ map: L.gridTex('#ece4d4', '#d3c8b2', [3, 1.5], { lw: 3, speck: 1.2 }), roughness: 0.85 });
  let seed = 0;
  for (const [pz, face] of [[24, 1], [40, -1]]) for (const px of [-15, -5, 5, 15]) {
    const p = kit.box(INT, [6.2, 3.0, 0.3], 0xece4d4, [px, 0, pz], { material: partMat }); partitions.push(p);
    for (const dx of [-1.6, 1.6]) {
      const a = L.artwork(kit, INT, 1.6 + (seed % 3) * 0.2, 1.3 + (seed % 2) * 0.3, seed++);
      a.g.position.set(px + dx, 1.75, pz + face * 0.17); a.g.rotation.y = face > 0 ? 0 : Math.PI; artMats.push(...a.mats);
    }
  }
  for (const s of [-1, 1]) for (const z of [21, 32, 43]) { const a = L.artwork(kit, INT, 2.0, 1.5, seed++); a.g.position.set(s * (UA.edge - 0.25), 1.8, z); a.g.rotation.y = -s * Math.PI / 2; artMats.push(...a.mats); }
  for (const v of vaults.filter(v => v.ui === 0 && v.i > 0 && v.i < 5)) { const a = L.artwork(kit, INT, 2.2, 1.6, seed++); a.g.position.set(v.x, 1.9, UA.z0 + 30 - 0.4); a.g.rotation.y = Math.PI; artMats.push(...a.mats); }
  for (const x of [-10, 0, 10]) kit.box(INT, [2.4, 0.45, 0.7], 0x6b4f36, [x, 0, 32]);
  const visitors = [], vr = rng(29);
  for (let n = 0; n < 12; n++) {
    const p = kit.person(INT, [0, 0, 0]);
    visitors.push({ p, z: 28.5 + vr() * 7, x0: -20 + vr() * 40, v: (0.5 + vr() * 0.5) * (vr() > 0.5 ? 1 : -1), stand: n % 4 === 0, ph: vr() * 9 });
  }
  on(t => visitors.forEach(k => {
    if (k.stand) { k.p.position.set(k.x0, 0, k.z); k.p.rotation.y = Math.sin(t * 0.7 + k.ph) * 0.4; return; }
    const x = ((k.x0 + 20 + k.v * t) % 40 + 40) % 40 - 20;
    k.p.position.set(x, Math.abs(Math.sin(t * 6 + k.ph)) * 0.05, k.z + Math.sin(t * 0.5 + k.ph) * 0.6);
  }));

  // outdoor easels on the empty plot (hook)
  const easels = [];
  [[-4.2, 38.5, 0.35], [-1.4, 37.6, 0.1], [1.4, 37.6, -0.1], [4.2, 38.5, -0.35]].forEach(([x, z, r], n) => easels.push(L.easel(kit, scene, [x, z], r, n + 1)));
  const easelMats = easels.flatMap(e => e.mats);
  easelMats.forEach(m => (m.userData.c0 = m.color.clone()));
  const faded = new THREE.Color(0xcdbfa6);

  // naive version: flat box with skylights over unit A's footprint
  const NAIVE = new THREE.Group(); scene.add(NAIVE);
  const nWalls = new THREE.Group(); NAIVE.add(nWalls);
  const NW = 44, NZ0 = 17, NZ1 = 47, NH = 5;
  kit.box(nWalls, [NW, NH, 0.4], 0xe9e3d8, [0, 0, NZ1]); kit.box(nWalls, [NW, NH, 0.4], 0xe9e3d8, [0, 0, NZ0]);
  kit.box(nWalls, [0.4, NH, 30], 0xe9e3d8, [-NW / 2, 0, 32]); kit.box(nWalls, [0.4, NH, 30], 0xe9e3d8, [NW / 2, 0, 32]);
  const nRoof = new THREE.Group(); NAIVE.add(nRoof);
  const HX = [-16, -8, 0, 8, 16], HZ = [23, 32, 41], HS = 3.6;
  { // slab with square holes
    const zb = [NZ0, ...HZ.flatMap(z => [z - HS / 2, z + HS / 2]), NZ1];
    for (let k = 0; k < zb.length - 1; k++) {
      const z0 = zb[k], z1 = zb[k + 1];
      if (k % 2 === 0) kit.box(nRoof, [NW, 0.5, z1 - z0], 0xdcd6cc, [0, NH, (z0 + z1) / 2]);
      else { const xb = [-NW / 2, ...HX.flatMap(x => [x - HS / 2, x + HS / 2]), NW / 2]; for (let j = 0; j < xb.length - 1; j += 2) kit.box(nRoof, [xb[j + 1] - xb[j], 0.5, z1 - z0], 0xdcd6cc, [(xb[j] + xb[j + 1]) / 2, NH, (z0 + z1) / 2]); }
    }
  }
  const panes = [];
  for (const x of HX) for (const z of HZ) { const p = kit.box(nRoof, [HS, 0.12, HS], 0xbfe0f2, [x, NH + 0.5, z], { transparent: true, opacity: 0.45 }); p.castShadow = false; panes.push(p); }
  const nShafts = [];
  for (const x of HX) for (const z of HZ) { const m = new THREE.Mesh(new THREE.BoxGeometry(HS * 0.95, NH, HS * 0.95), L.beamMat(0xfff1a8, 0.2)); m.position.set(x + 0.6, NH / 2, z + 0.3); m.visible = false; NAIVE.add(m); nShafts.push(m); }

  // slit shafts (direct sun through the open crowns, before the reflectors)
  const slitShafts = vaults.filter(v => v.ui === 0).map(v => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.8, L.L - 1), L.beamMat(0xfff0a0, 0.1)); m.position.set(v.x + 0.3, 2.9, v.zc); m.rotation.z = -0.08; m.visible = false; scene.add(m); return m; });

  // ghost semicircle + wheel + cycloid trail (front of the middle vault)
  const FZ = UA.z0 + 30;                                   // front face z
  const ghostG = new THREE.Group(); ghostG.position.set(midV.x, YS, FZ + 1.2); scene.add(ghostG);
  const ghost = new THREE.Mesh(new THREE.ExtrudeGeometry(L.semiShape(0.3), { depth: 2.2, bevelEnabled: false }).translate(0, -YS, 0), new THREE.MeshStandardMaterial({ color: 0xff7a5c, transparent: true, opacity: 0.55, emissive: 0x662010, depthWrite: false, side: THREE.DoubleSide }));
  ghostG.add(ghost); ghostG.visible = false;
  const scalePerson = kit.person(scene, [midV.x + 1.2, 0, FZ + 3.2]); scalePerson.visible = false;
  const wheel = new THREE.Group(); scene.add(wheel); wheel.visible = false;
  const wheelMat = kit.mat(0x3a3f47);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(RC, 0.07, 8, 40), wheelMat));
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(2 * RC, 0.06, 0.06), wheelMat); s.rotation.z = k * Math.PI / 4; wheel.add(s); }
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.6 })); dot.position.y = -RC; wheel.add(dot);
  const track = kit.rod(scene, [midV.x - W / 2 - 0.6, YS, FZ + 1.4], [midV.x + W / 2 + 0.6, YS, FZ + 1.4], 0.05, 0x3a3f47); track.visible = false;
  const trailPts = []; for (let k = 0; k <= 80; k++) { const [x, y] = L.cyc(2 * Math.PI * k / 80); trailPts.push(V3(midV.x + x, y, FZ + 1.4)); }
  const trailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trailPts), 80, 0.09, 6, false);
  const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: 0xff5a3c })); trail.visible = false; scene.add(trail);

  // load arrows (S8): cones running along the edge beams to the four corner columns, then down
  const arrowMat = kit.mat(0xff8a2b, { emissive: 0xff6a1b, emissiveIntensity: 0.6 });
  const arrows = [];
  const lxA = demoV.x - PITCH / 2, lxB = demoV.x + PITCH / 2;
  for (const lx of [lxA, lxB]) for (const zEnd of [UA.z0 + 0.3, FZ - 0.3]) for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 8), arrowMat); m.visible = false; scene.add(m);
    arrows.push({ m, lx, zEnd, k });
  }
  // post-tension cables (S9) inside the demo shell
  const cableMat = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const cables = [];
  for (const t of [0.5, 1.2, 1.9, 2.6, 2 * Math.PI - 2.6, 2 * Math.PI - 1.9, 2 * Math.PI - 1.2, 2 * Math.PI - 0.5]) {
    const [x, y] = L.cyc(t); const c = kit.rod(scene, [demoV.x + x * 0.97, y - 0.1, UA.z0 + 0.4], [demoV.x + x * 0.97, y - 0.1, FZ - 0.4], 0.07, 0xe8402f, { material: cableMat }); c.visible = false; cables.push(c);
  }
  // dimension rod (S4)
  const dimMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dimRod = kit.rod(scene, [-UA.edge - 1.6, YS + 0.6, UA.z0], [-UA.edge - 1.6, YS + 0.6, FZ], 0.12, 0xffffff, { material: dimMat }); dimRod.visible = false;
  const dimEnds = [UA.z0, FZ].map(z => { const m = kit.box(scene, [0.12, 1.6, 0.12], 0xffffff, [-UA.edge - 1.6, YS - 0.2, z], { material: dimMat }); m.visible = false; return m; });
  // light rays (S13-S14) in the plane z = RZ inside the open middle vault
  const RZ = FZ - 2.2, rayMat = new THREE.MeshBasicMaterial({ color: 0xffe066, depthTest: false, transparent: true, opacity: 0.95, fog: false });
  const softMat = new THREE.MeshBasicMaterial({ color: 0xf2f6ff, depthTest: false, transparent: true, opacity: 0.7, fog: false });
  const ray = (a, b, m = rayMat) => { const r = kit.rod(scene, a, b, 0.06, 0, { material: m }); r.renderOrder = 5; r.visible = false; return r; };
  const xm = midV.x, inner = t => { const [x, y] = L.cyc(t); return [xm + x * 0.93, y - TH - 0.05, RZ]; };
  const rayIn = ray([xm + 3.5, 13, RZ], [xm + 0.05, L.REF_Y + 0.02, RZ]);
  const rayUp = [ray([xm, L.REF_Y, RZ], inner(1.5)), ray([xm, L.REF_Y, RZ], inner(2 * Math.PI - 1.5)), ray([xm, L.REF_Y, RZ], inner(1.0)), ray([xm, L.REF_Y, RZ], inner(2 * Math.PI - 1.0))];
  const raySoft = [];
  for (const t of [1.0, 1.5, 2 * Math.PI - 1.5, 2 * Math.PI - 1.0]) for (const dx of [-1.3, 1.3]) { const a = inner(t); raySoft.push(ray(a, [a[0] + dx, 1.0, RZ], softMat)); }

  // ======================= Gus =======================
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const shades = new THREE.Group(); gus.add(shades);
  kit.box(shades, [0.08, 0.13, 0.58], 0x111111, [0.86, 1.22, 0], { center: true });
  for (const s of [-1, 1]) kit.box(shades, [0.1, 0.16, 0.2], 0x111111, [0.88, 1.25, s * 0.18], { center: true });
  const flock = [0, 1, 2, 3, 4, 5].map(n => { const b = kit.pigeon(scene, 0.9); b.visible = false; return b; });
  on(t => flock.forEach((b, n) => {
    b.visible = inS(t, 19); if (!b.visible) return;
    const u = t - T0(19), z = 66 - u * (4.5 + n * 0.6) - n * 2.6, x = 3 - n * 1.6;
    b.position.set(x, 2.8 + ((n * 2) % 5) * 0.55 + Math.sin(u * 2 + n) * 0.35, z); b.rotation.y = Math.PI / 2; b.userData.flap(t + n, true);
  }));
  const gusLight = new THREE.PointLight(0xfff4e0, 0, 7, 1); scene.add(gusLight);
  const feathers = [];
  for (let k = 0; k < 8; k++) { const f = kit.box(scene, [0.22, 0.03, 0.1], 0x8d95a3, [0, 0, 0], { center: true }); f.visible = false; feathers.push(f); }

  // ======================= labels =======================
  const lblSun = kit.label(scene, 'TEXAS SUN', [0, 0, 0], 1.0, { color: '#ffd23f' });
  const lblSoft = kit.label(scene, 'SOFT LIGHT ONLY', [0, 4.3, 37.5], 0.9);
  const lblHot = kit.label(scene, 'TOO HOT!', [0, 0, 0], 0.7, { color: '#ff5a4a' });
  const lbl30 = kit.label(scene, '≈ 30 m', [-UA.edge - 1.6, YS + 3.2, 32], 4.4);
  const lblTall = kit.label(scene, 'TOO TALL', [midV.x, 8.9, FZ + 2.4], 1.1, { color: '#ff5a4a' });
  const lblCyc = kit.label(scene, 'CYCLOID', [midV.x, 7.6, FZ + 1.6], 1.0);
  const lblNot = kit.label(scene, 'NOT A VAULT!', [demoV.x, 9.2, 32], 2.4, { color: '#ffd23f' });
  const lbl4 = kit.label(scene, '4 COLUMNS', [demoV.x, 8.6, 32], 2.4);
  const colNums = [];
  [[lxA, UA.z0 + 0.3], [lxA, FZ - 0.3], [lxB, FZ - 0.3], [lxB, UA.z0 + 0.3]].forEach(([x, z], n) => colNums.push(kit.label(scene, String(n + 1), [x, 2.0, z], 2.0, { color: '#ffd23f' })));
  const lblTight = kit.label(scene, 'PULLED TIGHT', [demoV.x, 8.2, 34], 1.6, { color: '#ff7a5c' });
  const lblSlit = kit.label(scene, 'SLIT', [0, 0, 0], 1.3);
  const lblDirect = kit.label(scene, 'DIRECT SUN!', [0, 0, 0], 0.7, { color: '#ff5a4a' });
  const lblAlu = kit.label(scene, 'ALUMINIUM REFLECTOR', [0, 0, 0], 0.3);
  const lblBounce = kit.label(scene, 'BOUNCE!', [xm, 8.0, RZ], 0.9, { color: '#ffd23f' });
  const lblSilver = kit.label(scene, 'SOFT SILVER LIGHT', [0, 0, 0], 0.8);
  const lblGlass = kit.label(scene, 'GLASS STRIP', [0, 0, 0], 0.55);
  const boing = kit.bubble(scene, 'Boing!', [0, 0, 0], 0.9);
  const lbl16 = kit.label(scene, '16 VAULTS', [0, 0, 0], 1.0);
  const title = kit.label(scene, 'KIMBELL ART MUSEUM', [0, 0, 0], 6);
  const sub = kit.label(scene, 'Fort Worth · Texas', [0, 0, 0], 3.4);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62);
  const allLabels = [lblSun, lblSoft, lblHot, lbl30, lblTall, lblCyc, lblNot, lbl4, ...colNums, lblTight, lblSlit, lblDirect, lblAlu, lblBounce, lblSilver, lblGlass, boing, lbl16, title, sub, next];

  // ======================= helpers =======================
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b, pa = a) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, pa); };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const camRight = () => new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);

  // Gus gag path (S16): fly along the gag vault's slit, dive in, hit the reflector, get flung out
  const gx = gagV.x, gz = 30;
  const gusGag = t => {
    const u = t - T0(16);
    if (u < 1.7) { const k = u / 1.7; return { p: [gx + 0.1, 7.6 + Math.sin(u * 5) * 0.15, lerp(14, gz, ease.out(k))], ry: -Math.PI / 2, rz: 0, flap: true }; }
    if (u < 2.15) { const k = (u - 1.7) / 0.45; return { p: [gx, lerp(7.6, L.REF_Y + 0.03, ease.in(k)), gz], ry: -Math.PI / 2, rz: -0.9 * k, flap: false }; }
    if (u < 2.3) { return { p: [gx, L.REF_Y + 0.03, gz], ry: -Math.PI / 2, rz: -0.9, flap: false, squash: 1 - (u - 2.15) / 0.15 * 0.4 }; }
    if (u < 3.25) { const k = (u - 2.3) / 0.95; return { p: [gx + lerp(0, 1.7, k), L.REF_Y + 0.03 + Math.sin(k * Math.PI) * 3.4 + k * 0.1, gz + k * 1.2], ry: -Math.PI / 2, rz: -0.9 + k * Math.PI * 2.4, flap: true }; }
    const ys = L.yAt(1.7);
    return { p: [gx + 1.7, ys, gz + 1.2], ry: -Math.PI / 2 + Math.sin(u * 3) * 0.3, rz: Math.sin(u * 9) * 0.15 * Math.max(0, 1 - (u - 3.25)), flap: u < 3.5 };
  };
  // final perch (S19)
  const finV = vaults[5];
  const PERCH = V3(13.5, 0.5, 50.05);   // on the near rim of the east reflecting pool

  // ======================= update =======================
  on(t => {
    L.restoreBand();
    // ---- light ----
    const gk = prog(t, T0(18) - 0.2, 1.4); setGolden(gk);
    if (gk > 0.001) sun.position.set(120 + 120 * gk, 200 - 140 * gk, 140);
    else if (t < T0(2)) sun.position.set(-70, 170, -190);
    else if (inS(t, 3) || inS(t, 11, 12)) sun.position.set(26, 280, 18);
    else sun.position.set(120, 200, 140);
    sunDisc.visible = t < T0(2);
    sunDisc.position.set(-150, 150, -420);
    sunDisc.scale.setScalar(70 + Math.sin(t * 6) * 4);

    // ---- easels + fading ----
    const easOn = t < T0(2) + 1.3;
    easels.forEach(e => (e.g.visible = easOn));
    const beamX = lerp(-7, 7, prog(t, T0(1) + 0.2, 2.6, ease.inOut));
    sweep.visible = inS(t, 1); sweep.position.set(beamX, 1.8, 38.2).addScaledVector(SUN0, 20);
    easels.forEach((e, n) => {
      const ex = e.g.position.x, k = inS(t, 1) || t >= T0(2) ? clamp((beamX - ex + 0.8) / 1.6) : 0;
      e.mats.forEach(m => m.color.copy(m.userData.c0).lerp(faded, k * 0.85));
    });

    // ---- naive building ----
    const nUp = prog(t, T0(2) + 0.1, 1.2, ease.out), nDown = prog(t, T0(4) + 0.05, 1.0, ease.in);
    NAIVE.visible = t >= T0(2) && t < T0(4) + 1.1;
    nWalls.scale.y = Math.max(0.001, nUp); NAIVE.position.y = -5.8 * nDown;
    const slide = prog(t, T0(2) + 1.2, 1.0, ease.out); nRoof.position.x = (1 - slide) * 60; nRoof.visible = t >= T0(2) + 1.2;
    panes.forEach((p, n) => kit.popScale(p, prog(t, T0(2) + 2.2 + n * 0.04, 0.3, ease.back)));
    nShafts.forEach((m, n) => { m.visible = inS(t, 3); if (m.visible) m.material.opacity = 0.14 + 0.06 * Math.sin(t * 9 + n); });

    // ---- the vault building assembly (S4) ----
    const built = t >= T0(4) + 0.6;
    MUS.visible = built; INT.visible = t >= T0(2) + 1.0;
    columns.forEach((c, n) => { const k = prog(t, T0(4) + 0.6 + (c.ui * 0.25), 0.6, ease.out); c.m.scale.y = Math.max(0.001, k); c.m.position.y = 0; });
    beams.forEach(b => (b.visible = t >= T0(4) + 1.1));
    vaults.forEach(v => {
      const k = prog(t, T0(4) + 1.0 + v.k * 0.08, 0.6, ease.out);
      v.g.position.y = (1 - k) * 14; v.g.visible = k > 0.001;
    });
    walls.forEach(w => { const k = prog(t, T0(4) + 0.9 + w.ui * 0.2, 0.7, ease.out); w.m.scale.y = Math.max(0.001, k); });
    strips.forEach(s => (s.m.visible = t >= T0(4) + 1.6));
    // demo: side wall + front end wall of the demo vault slide into the ground (S7-S8)
    const wOut = inS(t, 7, 8) ? prog(t, T0(7) + 1.4, 0.9, ease.inOut) : 0;
    walls.filter(w => w.ui === 0 && w.s < 0).forEach(w => (w.m.position.y = -3.4 * wOut));
    strips.filter(s => s.ui === 0 && s.s < 0).forEach(s => (s.m.position.y = YS - 0.7 - 3.4 * wOut));
    demoV.ends[0].position.y = -3.4 * wOut; demoV.luns[0].visible = wOut < 0.05;
    // middle vault front end wall opens for the cross-section (S13-S14)
    const cut = inS(t, 13, 14) ? 1 : 0;
    midV.ends[0].visible = !cut; midV.luns[0].visible = !cut;
    // cables (S9)
    const ten = inS(t, 9) ? prog(t, T0(9) + 0.6, 1.2, ease.out) : 0;
    demoMat.opacity = inS(t, 9) ? lerp(1, 0.35, prog(t, T0(9) + 0.2, 0.6)) : 1; demoMat.depthWrite = demoMat.opacity > 0.99;
    cables.forEach((c, n) => { c.visible = inS(t, 9); if (c.visible) kit.growRod(c, prog(t, T0(9) + 0.3 + n * 0.08, 0.6, ease.out)); });
    cableMat.emissiveIntensity = 0.5 + (inS(t, 9) ? Math.max(0, Math.sin((t - T0(9) - 1.8) * 10)) * 1.2 * (t > T0(9) + 1.8 && t < T0(9) + 2.6) : 0);
    demoV.g.position.y += inS(t, 9) ? 0.12 * Math.sin(clamp((t - T0(9) - 1.8) / 0.5) * Math.PI) : 0;
    // slit opening (S10): crown caps zip away along each vault, struts pop in
    vaults.forEach(v => {
      v.caps.forEach((c, k) => { const ko = prog(t, T0(10) + 0.3 + v.k * 0.04 + k * 0.08, 0.35, ease.in); c.visible = ko < 0.999; c.position.y = ko * 2.5; c.scale.x = Math.max(0.001, 1 - ko); });
      v.struts.forEach((s, k) => kit.popScale(s, prog(t, T0(10) + 0.9 + v.k * 0.04 + k * 0.08, 0.3, ease.back)));
      // reflectors slide in from the front end (S12)
      const kr = prog(t, T0(12) + 0.5 + (v.ui === 0 ? v.i * 0.15 : 1.2 + v.k * 0.02), 1.1, ease.out);
      v.refl.visible = kr > 0.001; v.refl.position.z = (1 - kr) * 30;
    });
    skinMat.emissiveIntensity = t >= T0(14) ? 0.55 * prog(t, T0(14) + 0.2, 1.4) + (t > T0(18) - 0.5 ? -0.25 * prog(t, T0(18) - 0.5, 1) : 0) : 0;
    lunetteMat.emissiveIntensity = inS(t, 15) ? 0.6 + 0.9 * prog(t, T0(15) + 0.4, 0.6) * (0.8 + 0.2 * Math.sin(t * 6)) : 0.35;
    glassStrip.emissiveIntensity = inS(t, 15) ? 0.35 + 0.8 * prog(t, T0(15) + 2.0, 0.6) : 0.35;
    refMat.emissiveIntensity = inS(t, 12) ? 1 + 1.2 * Math.max(0, Math.sin(t * 7)) : 1;
    slitShafts.forEach((m, n) => { m.visible = inS(t, 11, 12) && t < T0(12) + 1.0 + n * 0.15; if (m.visible) m.material.opacity = 0.08 + 0.03 * Math.sin(t * 8 + n); });

    // ---- art heat flash ----
    const hot = inS(t, 3) ? prog(t, T0(3) + 1.0, 0.6) : inS(t, 11) ? prog(t, T0(11) + 1.2, 0.6) : 0;
    artMats.forEach(m => { m.emissive = m.emissive || new THREE.Color(); m.emissive.setRGB(0.55 * hot * (0.6 + 0.4 * Math.sin(t * 10)), 0.12 * hot, 0); });

    // ---- ghost semicircle, wheel, cycloid ----
    ghostG.visible = inS(t, 5);
    if (ghostG.visible) { const up = prog(t, T0(5) + 0.2, 0.7, ease.back), sq = prog(t, T0(5) + 2.0, 0.9, ease.inOut); ghostG.scale.set(1, Math.max(0.001, up * lerp(1, (2 * RC) / (W / 2), sq)), 1); ghost.material.color.setHex(sq > 0.5 ? 0x7fc8ff : 0xff7a5c); }
    scalePerson.visible = inS(t, 5, 6);
    const wOn = inS(t, 6); wheel.visible = wOn; track.visible = inS(t, 5, 6); trail.visible = wOn;
    if (wOn) {
      const th = 2 * Math.PI * prog(t, T0(6) + 0.3, 2.6, ease.inOut);
      wheel.position.set(midV.x - W / 2 + RC * th, YS + RC, FZ + 1.4); wheel.rotation.z = -th;
      trailGeo.setDrawRange(0, 6 * 6 * Math.floor(80 * th / (2 * Math.PI)));
    }
    // ---- load arrows ----
    arrows.forEach(a => {
      a.m.visible = inS(t, 8) && t > T0(8) + 0.4;
      if (!a.m.visible) return;
      const ph = ((t - T0(8)) * 0.55 + a.k / 3) % 1, zMid = UA.zc, horiz = 0.7;
      if (ph < horiz) { const k = ph / horiz; a.m.position.set(a.lx, YS + 0.45, lerp(zMid, a.zEnd, k)); a.m.rotation.set(Math.sign(a.zEnd - zMid) * Math.PI / 2, 0, 0); }
      else { const k = (ph - horiz) / (1 - horiz); a.m.position.set(a.lx, lerp(YS - 0.2, 0.6, k), a.zEnd + Math.sign(a.zEnd - zMid) * 0.55); a.m.rotation.set(Math.PI, 0, 0); }
    });
    // ---- dimension rod ----
    const dOn = inS(t, 4) && t > T0(4) + 1.8;
    dimRod.visible = dOn; dimEnds.forEach(m => (m.visible = dOn));
    if (dOn) kit.growRod(dimRod, prog(t, T0(4) + 1.8, 0.8, ease.out));
    // ---- rays ----
    const r1 = inS(t, 13, 14);
    rayIn.visible = r1; if (r1) kit.growRod(rayIn, prog(t, T0(13) + 0.3, 0.6, ease.out));
    rayUp.forEach((r, n) => { r.visible = r1 && t > T0(13) + 0.9; if (r.visible) kit.growRod(r, prog(t, T0(13) + 0.9 + n * 0.12, 0.5, ease.out)); });
    raySoft.forEach((r, n) => { r.visible = inS(t, 14); if (r.visible) kit.growRod(r, prog(t, T0(14) + 0.3 + n * 0.06, 0.6, ease.out)); });
    rayMat.opacity = inS(t, 14) ? lerp(0.95, 0.35, prog(t, T0(14), 1.2)) : 0.95;

    // ---- Gus ----
    gus.visible = inS(t, 16) || inS(t, 19); gusLight.intensity = inS(t, 19) ? 9 : 0;
    shades.visible = inS(t, 16);
    feathers.forEach(f => (f.visible = false));
    if (inS(t, 16)) {
      const g = gusGag(t); gus.position.set(...g.p); gus.rotation.set(0, g.ry, g.rz); gus.scale.set(0.9, 0.9 * (g.squash ?? 1), 0.9);
      gus.userData.flap(t, g.flap);
      const fu = t - T0(16) - 2.2;
      if (fu > 0 && fu < 1.4) feathers.forEach((f, n) => { const a = n * 0.8; f.visible = true; f.position.set(gx + Math.cos(a) * fu * 1.4, L.REF_Y + 0.4 + fu * 1.6 - fu * fu * 1.1, gz + Math.sin(a) * fu * 1.4); f.rotation.set(fu * 5 + n, n, fu * 3); });
    } else if (inS(t, 19)) {
      gus.position.copy(PERCH); gus.scale.setScalar(1.0);
      gusLight.position.set(PERCH.x + 2.6, PERCH.y + 2.2, PERCH.z - 0.6);
      const u = t - T0(19);
      gus.rotation.set(0, finB(clamp(u / (END - T0(19)))) + 0.87 + Math.sin(u * 1.7) * 0.07, Math.max(0, Math.sin(u * 3.1)) * 0.06);
      gus.userData.flap(t, (u > 0.3 && u < 0.9) || (u > 2.4 && u < 2.9));
    }

    // ---- labels ----
    show(lblSun, t, T0(0) + 2.6, T0(1)); lblSun.position.set(0, 4.2, 38.5);
    show(lblSoft, t, T0(1) + 2.6, T0(2));
    show(lblHot, t, T0(3) + 1.2, T0(4)); lblHot.position.set(-6.5, 3.9, 30);
    show(lbl30, t, T0(4) + 2.6, T0(5));
    show(lblTall, t, T0(5) + 0.9, T0(5) + 2.1);
    show(lblCyc, t, T0(6) + 2.6, T0(7));
    show(lblNot, t, T0(7) + 0.3, T0(8));
    show(lbl4, t, T0(8) + 2.4, T0(9));
    colNums.forEach((c, n) => show(c, t, T0(8) + 0.9 + n * 0.35, T0(9)));
    show(lblTight, t, T0(9) + 1.8, T0(10));
    show(lblSlit, t, T0(10) + 1.4, T0(11)); lblSlit.position.set(vaults[3].x, 8.2, 26);
    show(lblDirect, t, T0(11) + 1.3, T0(12)); lblDirect.position.set(-10.95 + 0.2, 4.6, 27.5);
    show(lblAlu, t, T0(12) + 2.0, T0(13)); lblAlu.position.set(-10.95, 4.75, 31.5);
    show(lblBounce, t, T0(13) + 1.3, T0(14));
    show(lblSilver, t, T0(14) + 1.2, T0(15)); lblSilver.position.set(-6, 5.0, 26.5);
    show(lblGlass, t, T0(15) + 0.8, T0(16)); lblGlass.position.set(gagV.x - 0.6, 3.0, FZ - 0.6);
    show(boing, t, T0(16) + 2.2, T0(16) + 3.6); if (boing.visible) boing.position.set(gx + 0.5, L.REF_Y + 2.0, gz + 0.4);
    show(lbl16, t, T0(17) + 0.9, T0(18)); lbl16.position.set(4, 4.6, 31.5);
    title.position.set(0, 25, -8); sub.position.set(0, 18.8, -8);
    show(title, t, T0(18) + 0.5, T0(19)); show(sub, t, T0(18) + 1.0, T0(19));
    show(next, t, T0(19) + 0.5, END + 1);
  });

  // ======================= camera =======================
  const dir = L.avoidBand(L.withFollow(new Director(camera, { push: 0.14, drift: 0.3 })), scene);
  // S0: hook - fast low flight over the avenue, the grove and the pools to the easels in the sun
  const hookPos = new THREE.CatmullRomCurve3([V3(-46, 4.0, 104), V3(-26, 3.4, 84), V3(-12, 4.4, 68), V3(-4, 3.2, 55), V3(1.5, 2.3, 46.5)]);
  const hookLook = new THREE.CatmullRomCurve3([V3(-30, 2.0, 80), V3(-12, 1.6, 62), V3(-3, 1.6, 50), V3(0, 1.8, 40), V3(0, 1.8, 37)]);
  dir.follow(0, (t, u) => { const k = clamp(t / T0(1)); const e = k < 0.6 ? k * 0.75 / 0.6 : 0.75 + 0.25 * ease.out((k - 0.6) / 0.4); return { pos: hookPos.getPoint(e).toArray(), look: hookLook.getPoint(e).toArray() }; });
  // S1: close orbit around the easels as the harsh light sweeps
  dir.add({ t0: T0(1), orbit: { center: [0, 1.7, 38], radius: 6.2, radius2: 4.6, height: 0.8, height2: 1.2, a0: -1.15, a1: 1.0, lookY: 0.4 }, push: 0, drift: 0 });
  // S2: the naive box rises; mid orbit
  dir.add({ t0: T0(2), orbit: { center: [0, 2, 32], radius: 36, radius2: 28, height: 12, height2: 16, a0: 1.0, a1: -0.4, lookY: 1 }, push: 0, drift: 0 });
  // S3: inside the naive box
  dir.add({ t0: T0(3), from: { pos: [-15, 1.7, 31], look: [-3, 2.6, 25.5] }, to: { pos: [-6, 2.2, 33], look: [4, 2.4, 25] }, push: 0.05, drift: 0.3 });
  // S4: aerial - the box sinks, the vaults land
  dir.add({ t0: T0(4), orbit: { center: [-4, 2, 20], radius: 62, radius2: 44, height: 30, height2: 20, a0: -1.05, a1: -0.05, lookY: 0 }, push: 0, drift: 0 });
  // S5-S6: in front of the middle vault: ghost semicircle, then the rolling wheel
  dir.follow(T0(5), (t, u) => {
    const k = u, a = -1.42 + 2.57 * (1 - Math.pow(1 - k, 1.5)), r = lerp(11, 8.5, k);
    return { pos: [midV.x + Math.sin(a) * r, lerp(2.6, 5.6, Math.min(1, k * 1.4)), FZ + 1.2 + Math.cos(a) * r], look: [midV.x, 5.0, FZ + 1.2] };
  });
  // S7-S8: around the demo corner vault as its walls go and the loads run to the columns
  dir.follow(T0(7), (t, u) => {
    const k = ease.cruise(u), a = lerp(0.1, -1.15, k), r = lerp(32, 15, k), c = V3(lxA + 2, 2.6, FZ - 7);
    return { pos: [c.x + Math.sin(a) * r, lerp(11, 5.0, k), c.z + Math.cos(a) * r], look: [c.x, c.y, c.z - 3 * k] };
  });
  // S9: close on the translucent demo shell, cables inside
  dir.add({ t0: T0(9), from: { pos: [demoV.x - 9, 9.5, FZ + 7], look: [demoV.x, 5, 33] }, to: { pos: [demoV.x - 5.5, 7.4, FZ - 3], look: [demoV.x + 1, 5, 26] }, push: 0.05, drift: 0.4 });
  // S10: low over the roof as the crowns split open
  dir.add({ t0: T0(10), from: { pos: [-12, 11, FZ + 6], look: [0, 5.5, 26] }, to: { pos: [1, 8.6, FZ - 8], look: [8, 5.5, 14] }, push: 0.04, drift: 0.35 });
  // S11-S12: inside the gallery: sun stripe, then the reflectors slide in
  dir.follow(T0(11), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [lerp(-19, -9, k), lerp(1.7, 2.6, k), lerp(32.5, 33.6, k)], look: [lerp(-4, -10.95, k), lerp(2.6, 4.5, k), lerp(29.5, 26.5, k)] };
  });
  // S13-S14: cross-section through the open end of the middle vault, then push inside
  dir.follow(T0(13), (t, u) => { const a = lerp(1.35, 0.12, u), r = lerp(17, 6.5, u); return { pos: [xm + Math.sin(a) * r, lerp(2.8, 5.0, u), FZ + Math.cos(a) * r], look: [xm + 0.3 * (1 - u), 4.8, RZ] }; });
  dir.add({ t0: T0(14), from: { pos: [-19, 1.5, 34], look: [-8, 5.2, 26] }, to: { pos: [-6, 1.9, 33], look: [6, 5.4, 25] }, push: 0.02, drift: 0.3 });
  // S15: the glass lunette at the end wall (inside)
  dir.add({ t0: T0(15), from: { pos: [gagV.x - 10, 3.5, FZ - 7.5], look: [gagV.x - 5, 4.7, FZ] }, to: { pos: [gagV.x + 3.5, 3.5, FZ - 6.5], look: [gagV.x + 1.0, 4.9, FZ] }, push: 0.03, drift: 0.2 });
  // S16: roof level, chasing Gus
  dir.follow(T0(16), (t, u) => {
    const g = gusGag(Math.min(t, T0(16) + 3.3)).p, k = ease.cruise(u);
    return { pos: [gx + lerp(4.4, 3.4, k), lerp(8.4, 8.0, k), lerp(gz + 6.2, gz + 4.4, k)], look: [lerp(gx + 0.3, g[0], 0.6), lerp(6.6, g[1], 0.5), lerp(gz - 2, g[2], 0.6)] };
  });
  // S17: glide through the glowing gallery
  dir.add({ t0: T0(17), from: { pos: [-19, 1.9, 33.5], look: [0, 3.2, 31.5] }, to: { pos: [-3, 2.3, 32.8], look: [14, 3.4, 30] }, push: 0.02, drift: 0.3 });
  // S18: golden-hour hero
  dir.add({ t0: T0(18), orbit: { center: [0, 3, 6], radius: 84, radius2: 70, height: 28, height2: 20, a0: -0.75, a1: 0.15, lookY: 4 }, push: 0, drift: 0 });
  // S19: push toward Gus on the vault end; Gus low in frame, out of the caption band
  const finB = u => lerp(0.27, -0.3, u);
  function finalCam(t) {
    const u = clamp((t - T0(19)) / (END - T0(19))), p = PERCH.clone().add(V3(0, 0.73, 0));
    const d = lerp(8.4, 6.9, u), b = finB(u);
    const pos = V3(p.x + Math.cos(b) * d, p.y + 2.1, p.z - Math.sin(b) * d);
    const v = p.clone().sub(pos).normalize(), right = v.clone().cross(V3(0, 1, 0)).normalize();
    const w = v.clone().applyAxisAngle(right, Math.atan(0.42 * Math.tan(THREE.MathUtils.degToRad(25))));
    return { pos: pos.toArray(), look: pos.clone().add(w.multiplyScalar(10)).toArray() };
  }
  dir.follow(T0(19), t => finalCam(t));

  // the "Next?" bubble beside Gus's head (after the camera has moved this frame)
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t);
    if (next.visible) {
      camera.updateMatrixWorld();
      const hd = gus.localToWorld(V3(1.05, 1.2, 0));
      next.position.copy(hd).addScaledVector(camRight(), 0.3).add(V3(0, -0.3, 0));
      next.updateMatrixWorld();
    }
    if (inS(t, 19) && (Math.abs(t - T0(19) - 0.6) < 0.017 || Math.abs(t - END + 0.3) < 0.017)) {
      camera.updateMatrixWorld();
      gus.updateMatrixWorld(true); const xs = [], ys = [];
      gus.children.forEach(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let n = 0; n < pa.count; n++) { const q = V3().fromBufferAttribute(pa, n).applyMatrix4(o.matrixWorld).project(camera); xs.push(q.x); ys.push(q.y); } });
      const bc = V3(0, 0.6, 0).applyMatrix4(gus.matrixWorld).project(camera), nb = next.position.clone().project(camera);
      console.error(`gus t=${t.toFixed(2)} body width ${(50 * (Math.max(...xs) - Math.min(...xs))).toFixed(1)}% y ${(50 * (1 - Math.max(...ys))).toFixed(1)}-${(50 * (1 - Math.min(...ys))).toFixed(1)}% centre ${(50 * (1 - bc.y)).toFixed(1)}% next-anchor ${(50 * (1 - nb.y)).toFixed(1)}%`);
    }
    return i;
  };

  // punches on punchlines and numbers
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(3), T0(7), T0(11), at(/^30/), at(/^four/i, T0(8)), at(/^16/), T0(16) + 2.15, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 2.6, T0(1) + 2.6, T0(3) + 1.2, T0(4) + 2.6, T0(5) + 0.9, T0(6) + 2.6, T0(7) + 0.3, T0(8) + 0.9, T0(8) + 1.25, T0(8) + 1.6, T0(8) + 1.95, T0(8) + 2.4, T0(9) + 1.8, T0(10) + 1.4, T0(11) + 1.3, T0(12) + 2.0, T0(13) + 1.3, T0(14) + 1.2, T0(15) + 0.8, T0(17) + 0.9, T0(18) + 0.5, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  [T0(2) + 1.3, T0(2) + 2.2, T0(4) + 1.2, T0(4) + 1.8, T0(7) + 1.6, T0(16) + 2.15].forEach(t => sfx.push({ t, type: 'thud' }));
  sfx.push({ t: T0(7), type: 'ding' }, { t: T0(12) + 1.6, type: 'ding' }, { t: T0(14) + 0.4, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  allLabels.forEach(o => (o.visible = false));
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

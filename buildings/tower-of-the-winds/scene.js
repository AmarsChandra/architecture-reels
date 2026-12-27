// Tower of the Winds (Athens): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Compass: north = -z, east = +x, south = +z. Tower at the origin, market to the west, hill to the south.
import { withFollow, screenPlace, toScreen, setRod, unitRod, octo, stall, cart, windFigure } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const updaters = [], sfx = [], posts = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };

  // ---------------- ground, city, hill ----------------
  kit.plane(scene, [3000, 3000], 0xd8c9a8, [0, -0.05, 0]);
  kit.plane(scene, [150, 90], 0xe8dcc2, [-25, 0, 0]);                         // paved market square
  const rC = rng(21);
  const houseCols = [0xf1ebdf, 0xe9dcc4, 0xf4efe6, 0xe3cfb0];
  const houses = new THREE.Group(); scene.add(houses);
  for (let x = -200; x < 200; x += 11) for (let z = -170; z < 120; z += 11) {
    if (x > -100 && x < 45 && z > -55 && z < 50) continue;                     // keep the market open
    if (rC() > 0.72) continue;
    const w = 6 + rC() * 3.5, d = 6 + rC() * 3.5, h = 3.5 + rC() * 5;
    kit.box(houses, [w, h, d], houseCols[(rC() * 4) | 0], [x, 0, z]);
    if (rC() < 0.5) kit.box(houses, [w + 0.3, 0.5, d + 0.3], 0xc8734a, [x, h, z]);
  }
  const hillMat = kit.mat(0xc7b08a); hillMat.flatShading = true;
  const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); hill.scale.set(110, 48, 60); hill.position.set(-15, -6, 190); hill.castShadow = hill.receiveShadow = true; scene.add(hill);
  const rT = rng(9);
  for (let i = 0; i < 70; i++) { const a = rT() * Math.PI * 2, rr = 0.55 + rT() * 0.4; const x = -15 + Math.cos(a) * 110 * rr, z = 190 + Math.sin(a) * 60 * rr; if (z > 150) continue; kit.tree(scene, [x, 42 * Math.sqrt(Math.max(0, 1 - rr * rr)) - 6, z], 1.3 + rT()); }
  for (let i = 0; i < 40; i++) kit.tree(scene, [-110 + rT() * 160, 0, (rT() < 0.5 ? -48 : 48) + (rT() - 0.5) * 6], 1.0 + rT() * 0.5);

  // stoa colonnades framing the market (north and west sides)
  const colM = kit.mat(0xf0e9dc), colGeo = new THREE.CylinderGeometry(0.35, 0.4, 5, 8);
  const stoa = new THREE.Group(); scene.add(stoa);
  const colAt = (x, z) => { const c = new THREE.Mesh(colGeo, colM); c.position.set(x, 2.5, z); c.castShadow = true; stoa.add(c); };
  for (let x = -96; x <= 30; x += 4) colAt(x, -44);
  for (let z = -40; z <= 40; z += 4) colAt(-98, z);
  kit.box(stoa, [130, 0.8, 7], 0xe6dccb, [-33, 5, -46]); kit.box(stoa, [130, 5.8, 1], 0xd9cdb8, [-33, 0, -49.5]);
  kit.box(stoa, [7, 0.8, 92], 0xe6dccb, [-100, 5, 0]); kit.box(stoa, [1, 5.8, 92], 0xd9cdb8, [-103.5, 0, 0]);
  const stoaRoofN = kit.box(stoa, [131, 0.4, 8], 0xc8734a, [-33, 5.8, -46]); stoaRoofN.rotation.x = 0.12;

  // ---------------- market stalls ----------------
  const awnCols = [[0xe0533a, 0xf6efe2], [0x3d7fc4, 0xf6efe2], [0xf2b632, 0xf6efe2], [0x4f9a6b, 0xf6efe2], [0x9b5bb0, 0xf6efe2]];
  const stalls = [];
  let sn = 0;
  for (const [z, rot] of [[-13, 0], [13, Math.PI], [-27, Math.PI], [27, 0], [-33, 0]]) for (let x = -88; x <= -14; x += 5.2) {
    if (z === -33 && x > -30) continue;
    const c = awnCols[(sn * 3 + (z > 0 ? 1 : 0)) % 5];
    stalls.push(stall(kit, scene, [x, z], rot, c[0], c[1], sn)); sn++;
  }
  // stalls around the tower too (north-east and east side of the square)
  for (const [x, z, rot] of [[14, -16, Math.PI * 0.75], [20, -8, Math.PI * 0.6], [-12, -22, 0.2], [18, 12, Math.PI * 0.3], [10, 20, -0.2]]) {
    const c = awnCols[sn % 5]; stalls.push(stall(kit, scene, [x, z], rot, c[0], c[1], sn)); sn++;
  }
  const rS = rng(4);
  stalls.forEach(s => { s.ph = rS() * 6; s.openT = rS(); });

  // banners on poles (they stream downwind; flip in S13)
  const banners = [];
  for (const [x, z] of [[-60, -6], [-40, 6], [-50, -6], [-30, 6], [6, -12], [-75, 6], [12, 8], [-9.5, -3.5], [-9.5, 4.5], [-7, -9]]) {
    kit.box(scene, [0.15, 7, 0.15], 0x6d5236, [x, 0, z]);
    const piv = new THREE.Group(); piv.position.set(x, 6.2, z); scene.add(piv);
    const f = kit.box(piv, [2.4, 1.1, 0.05], [0xe0533a, 0x3d7fc4, 0xf2b632][banners.length % 3], [1.25, 0, 0], { center: true });
    banners.push({ piv, f, ph: banners.length * 1.3 });
  }

  // ---------------- people + carts ----------------
  const walkers = [];
  const rW = rng(12);
  // market lanes (along x)
  for (let n = 0; n < 150; n++) {
    const lane = [-6.5, -3.5, -1, 2, 5, -20, -18.5, 19, 20.5, -10.2, 10.2][n % 11];
    walkers.push({ p: kit.person(scene, [0, 0, 0]), kind: 'lane', z: lane + (rW() - 0.5) * 0.8, x0: rW() * 120, v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.9), ph: rW() * 6 });
  }
  // strollers circling the tower
  for (let n = 0; n < 46; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), kind: 'ring', r: 6.6 + rW() * 4.6, a0: rW() * 6.28, v: (rW() < 0.5 ? -1 : 1) * (0.08 + rW() * 0.08), ph: rW() * 6 });
  // final shot: people and a cart crossing behind Gus (perpendicular to the camera's view)
  const FWD = V3(-Math.sin(0.82), 0, Math.cos(0.82)), PERP = V3(Math.cos(0.82), 0, Math.sin(0.82));
  const bgWalk = [];
  for (let n = 0; n < 26; n++) bgWalk.push({ p: kit.person(scene, [0, 0, 0]), d: 3.2 + (n % 4) * 1.4 + rW() * 0.5, s0: rW() * 30, v: (n % 2 ? 1 : -1) * (1.4 + rW() * 1.2), ph: rW() * 6 });
  const bgCart = cart(kit, scene, 0xa0522d);
  const laneX = w => -96 + (((w.x0 + w.v * (w.tt || 0)) % 86) + 86) % 86;
  const carts = [];
  for (let n = 0; n < 4; n++) carts.push({ c: cart(kit, scene, [0xb5653a, 0x8a6a4a, 0x9a7a55, 0xa0522d][n]), z: [-4.8, 3.6, -19, 19.5][n], v: [2.4, -2.0, 1.8, -2.2][n], x0: n * 37 });

  // the shouting guy on a crate (S1-S2)
  const crier = new THREE.Group(); crier.position.set(-34, 0, -1.5); scene.add(crier);
  kit.box(crier, [1.2, 0.8, 1.2], 0x9a7a55, [0, 0, 0]);
  const crierP = kit.person(crier, [0, 0.8, 0], 1.15);
  const crierArm = unitRod(crier, 0.07, kit.mat(P.person)); setRod(crierArm, V3(0.15, 2.2, 0), V3(0.7, 3.0, 0.2));

  // ---------------- the tower ----------------
  const AP = 4, R = AP / Math.cos(Math.PI / 8), FW = 2 * AP * Math.tan(Math.PI / 8);
  const Y0 = 0.9, YW = 9.3, YC = 9.6, YA = 12;
  const tower = new THREE.Group(); scene.add(tower);
  const shellMats = [];
  const um = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); shellMats.push(m); return m; };
  const doorM = um(0x3b342c), marble = um(0xf1ebe0), marble2 = um(0xe7decd), frieze = um(0xe4d7bf), relief = um(0xb09a76), lineM = um(0x6b5f50), roofM = um(0xe9e1d2);
  for (let s = 0; s < 3; s++) octo(tower, R + 1.2 - s * 0.4, 0.3, s * 0.3, marble2);
  const wall = octo(tower, R, YW - Y0, Y0, marble);
  octo(tower, R + 0.28, YC - YW, YW, marble2);
  const nrm = k => V3(Math.sin(k * Math.PI / 4), 0, -Math.cos(k * Math.PI / 4));
  const faces = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); g.position.copy(nrm(k).multiplyScalar(AP)); g.rotation.y = Math.PI - k * Math.PI / 4; tower.add(g);
    const panel = kit.box(g, [FW - 0.12, 1.3, 0.14], 0, [0, 7.95, 0.02], { material: frieze });
    const fig = windFigure(kit, g, k, relief); fig.position.set(0, 8.6, 0.16); fig.userData.s = 1.45;
    // sundial: hour lines fanning down from the gnomon root
    const dial = new THREE.Group(); dial.position.set(0, 7.45, 0.01); g.add(dial);
    const lines = [];
    for (let h = 0; h < 9; h++) { const a = (h - 4) * 0.27; const l = kit.box(dial, [0.045, 1.7, 0.03], 0, [0, 0, 0], { material: lineM }); l.geometry = l.geometry.clone(); l.geometry.translate(0, -0.85 - 0.0, 0); l.position.set(0, 0, 0); l.rotation.z = a; lines.push(l); }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.025, 4, 24, 2.2), lineM); arc.rotation.z = -Math.PI / 2 - 1.1; dial.add(arc);
    const gn = unitRod(dial, 0.035, kit.mat(0x6e6256)); setRod(gn, V3(0, 0, 0), V3(0, -0.45, 0.75));
    faces.push({ g, panel, fig, dial, lines, gn, k });
  }
  // porches on NE and NW faces
  for (const k of [1, 7]) {
    const g = faces[k].g;
    kit.box(g, [1.3, 2.6, 0.1], 0, [0, Y0, 0.03], { material: doorM });
    for (const sx of [-1.15, 1.15]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 3.6, 8), marble); c.position.set(sx, Y0 + 1.8, 1.9); c.castShadow = true; g.add(c); }
    kit.box(g, [2.9, 0.35, 2.2], 0, [0, Y0 + 3.6, 1.0], { material: marble2 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.2, 3), marble2); ped.rotation.set(Math.PI / 2, 0, Math.PI / 2); ped.scale.set(1, 1, 0.65); ped.position.set(0, Y0 + 4.2, 1.0); ped.castShadow = true; g.add(ped);
  }
  // roof: 24 slabs (3 per face) meeting at a keystone
  const slabs = [];
  const RR = R + 0.32;
  for (let k = 0; k < 8; k++) {
    const a0 = k * Math.PI / 4 - Math.PI / 8, a1 = a0 + Math.PI / 4;
    const v0 = V3(Math.sin(a0) * RR, 0, -Math.cos(a0) * RR), v1 = V3(Math.sin(a1) * RR, 0, -Math.cos(a1) * RR);
    for (let j = 0; j < 3; j++) {
      const p1 = v0.clone().lerp(v1, j / 3), p2 = v0.clone().lerp(v1, (j + 1) / 3), ap = V3(0, YA - 0.25 - YC, 0);
      const mid = p1.clone().add(p2).add(ap).multiplyScalar(1 / 3);
      const geo = new THREE.BufferGeometry();
      const q = [p1, p2, ap].map(v => v.clone().sub(mid)), th = V3(0, -0.18, 0);
      const pts = [q[0], q[1], q[2], q[0].clone().add(th), q[1].clone().add(th), q[2].clone().add(th)];
      const idx = [0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(v => [v.x, v.y, v.z]), 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, j === 1 ? roofM : marble2); m.castShadow = m.receiveShadow = true;
      const home = mid.clone().add(V3(0, YC, 0)); m.position.copy(home); tower.add(m);
      const out = mid.clone().setY(0).normalize();
      slabs.push({ m, home, out, n: k * 3 + j });
    }
  }
  const key = new THREE.Group(); tower.add(key);
  octo(key, 0.55, 0.35, YA - 0.4, marble2);
  kit.box(key, [0.7, 0.55, 0.7], 0, [0, YA - 0.08, 0], { material: marble });
  const keyHome = 0;
  // water tank on the south wall
  const TK = V3(0, 0, AP + 1.55), TR = 1.75, TH = 6.6;
  const tankM = um(0xece4d6);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, TH - Y0, 16), tankM); tank.position.set(TK.x, Y0 + (TH - Y0) / 2, TK.z); tank.castShadow = tank.receiveShadow = true; tower.add(tank);
  const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.2, TR + 0.2, 0.3, 16), marble2); tankCap.position.set(TK.x, TH + 0.15, TK.z); tankCap.castShadow = true; tower.add(tankCap);
  const tankWater = new THREE.Mesh(new THREE.CylinderGeometry(TR - 0.15, TR - 0.15, 1, 16), kit.mat(0x4f9fd0, { unique: true, roughness: 0.25, transparent: true, opacity: 0.85 }));
  tankWater.position.set(TK.x, Y0, TK.z); tankWater.visible = false; tower.add(tankWater);
  // water clock inside (seen in x-ray)
  const clock = new THREE.Group(); tower.add(clock); clock.visible = false;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 6.2, 16, 1, true), kit.mat(0xbfe0f2, { unique: true, transparent: true, opacity: 0.35, roughness: 0.2 })); cyl.position.y = Y0 + 3.3; clock.add(cyl);
  const cWater = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1, 16), kit.mat(0x3f8fcf, { unique: true, roughness: 0.25 })); cWater.position.y = Y0 + 0.2; clock.add(cWater);
  const float = new THREE.Group(); clock.add(float);
  kit.box(float, [1.6, 0.18, 1.6], 0xc08a3e, [0, 0, 0], { center: true });
  const rodF = kit.box(float, [0.1, 2.6, 0.1], 0xc08a3e, [0, 0, 0]);
  const pointer = kit.box(float, [1.6, 0.14, 0.14], 0xe8402f, [0.8, 2.6, 0], { center: true });
  const ticks = [];
  for (let h = 0; h < 12; h++) ticks.push(kit.box(clock, [0.5, 0.08, 0.5], 0x5a5048, [1.9, Y0 + 3.0 + h * 0.42, 0], { unique: true, emissive: 0xffa400, emissiveIntensity: 0 }));
  kit.box(clock, [0.12, 5.4, 0.12], 0x5a5048, [1.9, Y0 + 2.8, 0]);
  const drops = [];
  for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0x3f8fcf)); clock.add(d); drops.push(d); }
  kit.box(clock, [0.25, 0.25, AP + 0.4], 0x8a8f96, [0, Y0 + 6.7, (AP + 0.4) / 2 - 0.2]);
  // tank cutaway extras (overflow spout + drips + inflow pipe)
  const spout = kit.box(tower, [0.25, 0.25, 0.9], 0xb8ab97, [TR - 0.2, TH - 0.5, TK.z + 0.6]); spout.rotation.y = -0.8;
  const overDrops = [], inDrops = [];
  for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), kit.mat(0x4f9fd0)); tower.add(d); overDrops.push(d); d.visible = false; }
  for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4), kit.mat(0x4f9fd0)); tower.add(d); inDrops.push(d); d.visible = false; }

  // weather vane: bronze figure on the keystone, pointer = local +x
  const vane = new THREE.Group(); vane.position.set(0, YA + 0.2, 0); tower.add(vane);
  const bronze = kit.mat(0xb07a3a, { metalness: 0.55, roughness: 0.45 });
  kit.box(vane, [0.12, 0.6, 0.12], 0, [0, 0, 0], { material: bronze });
  const vb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.3, 7), bronze); vb.position.set(-0.1, 1.15, 0); vb.rotation.z = 0.25; vb.castShadow = true; vane.add(vb);
  const vh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bronze); vh.position.set(0.05, 1.95, 0); vh.castShadow = true; vane.add(vh);
  const vtail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 3), bronze); vtail.scale.z = 0.2; vtail.rotation.z = Math.PI / 2; vtail.position.set(-0.9, 0.9, 0); vtail.castShadow = true; vane.add(vtail);
  const vrod = kit.box(vane, [1.9, 0.08, 0.08], 0, [1.0, 1.45, 0], { material: bronze, center: true });
  const vtip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 6), bronze); vtip.rotation.z = -Math.PI / 2; vtip.position.set(2.05, 1.45, 0); vane.add(vtip);

  // aqueduct from the hill to the tank
  const path = [V3(-8, 33, 140), V3(-6, 18, 96), V3(-4, 10.5, 55), V3(-1.5, 8.2, 22), V3(0, 7.4, TK.z + 0.3)];
  const segLen = []; let total = 0; for (let i = 1; i < path.length; i++) { segLen.push(path[i].distanceTo(path[i - 1])); total += segLen[i - 1]; }
  const along = s => { s = clamp(s, 0, total); for (let i = 0; i < segLen.length; i++) { if (s <= segLen[i]) return path[i].clone().lerp(path[i + 1], s / segLen[i]); s -= segLen[i]; } return path[path.length - 1].clone(); };
  const aq = new THREE.Group(); scene.add(aq);
  const aqStone = kit.mat(0xd9cbb2), waterM = kit.mat(0x4f9fd0, { roughness: 0.25 });
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const ch = unitRod(aq, 0.45, aqStone, 4); setRod(ch, a.clone().add(V3(0, -0.4, 0)), b.clone().add(V3(0, -0.4, 0)));
    const wv = unitRod(aq, 0.28, waterM, 6); setRod(wv, a.clone().add(V3(0, -0.05, 0)), b.clone().add(V3(0, -0.05, 0)));
  }
  for (let s = 6; s < total - 4; s += 5) { const p = along(s); if (p.y - 0.8 < 0.5) continue; const groundY = p.z > 128 ? 0 : 0; kit.box(aq, [0.9, Math.max(0.5, p.y - 0.8 - groundY), 0.9], 0xd2c3a8, [p.x, groundY, p.z]); }
  const pulses = [];
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), kit.mat(0x9fd6f5, { emissive: 0x4fb3ff, emissiveIntensity: 0.4 })); scene.add(m); pulses.push(m); }
  aq.visible = false;

  // compass arrows (S4)
  const arrows = new THREE.Group(); scene.add(arrows); arrows.visible = false;
  const arrowList = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); g.position.copy(nrm(k).multiplyScalar(AP + 2.4)); g.rotation.y = Math.PI - k * Math.PI / 4; arrows.add(g);
    const c = k === 0 ? 0xe8402f : 0x3d7fc4;
    kit.box(g, [0.5, 0.25, 2.6], c, [0, 0.3, 1.3]);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 4), kit.mat(c)); h.rotation.x = Math.PI / 2; h.position.set(0, 0.42, 3.2); g.add(h);
    arrowList.push(g);
  }
  // 12 m dimension rod
  const dimM = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const dimRod = unitRod(scene, 0.12, dimM); dimRod.visible = false;
  // clouds + night dome (S7)
  const clouds = [];
  const cloudM = kit.mat(0xffffff, { roughness: 1 });
  for (let k = 0; k < 6; k++) { const g = new THREE.Group(); scene.add(g); for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + (j % 2) * 1.5, 0), cloudM); m.position.set(j * 3.2 - 5, (j % 2) * 1.2, (j % 3) * 1.5); g.add(m); } clouds.push(g); g.visible = false; }
  const nightM = new THREE.MeshBasicMaterial({ color: 0x141c38, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const night = new THREE.Mesh(new THREE.SphereGeometry(900, 16, 10), nightM); night.renderOrder = -1; scene.add(night);
  // wind streaks (S14)
  const streaks = [];
  const streakM = kit.mat(0xffffff, { transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.4 });
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 3.4), streakM); scene.add(m); m.visible = false; streaks.push({ m, x: (rW() - 0.5) * 9, y: 6 + rW() * 5.5, z0: rW() * 30, v: 16 + rW() * 10 }); }
  const feathers = [];
  for (let k = 0; k < 8; k++) { const m = kit.box(scene, [0.25, 0.03, 0.12], 0x8d95a3, [0, 0, 0], { center: true }); m.visible = false; feathers.push(m); }

  // Gus + his final perch
  const GS = 1.15;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const PERCH = V3(10.5, 0, -9.5);
  kit.box(scene, [1.3, 1.3, 1.3], 0, [PERCH.x, 0, PERCH.z], { material: marble2 });
  kit.box(scene, [1.6, 0.25, 1.6], 0, [PERCH.x, 1.3, PERCH.z], { material: marble });
  const GUS_END = V3(PERCH.x, 1.55, PERCH.z);

  // ---------------- overlays (placed in screen space in post) ----------------
  const L = {
    m12: kit.label(scene, '≈ 12 m', [0, 0, 0], 1), sides: kit.label(scene, '8 SIDES', [0, 0, 0], 1), dial: kit.label(scene, 'SUNDIAL', [0, 0, 0], 1),
    clock: kit.label(scene, 'WATER CLOCK', [0, 0, 0], 1), level: kit.label(scene, 'STEADY LEVEL', [0, 0, 0], 1), north: kit.label(scene, 'NORTH WIND', [0, 0, 0], 1),
    slabs: kit.label(scene, '24 SLABS', [0, 0, 0], 1), title: kit.label(scene, 'TOWER OF THE WINDS', [0, 0, 0], 1), sub: kit.label(scene, 'Athens', [0, 0, 0], 1, { weight: 700 }),
  };
  const B = {
    time: kit.bubble(scene, 'Time?', [0, 0, 0], 1), rain: kit.bubble(scene, 'Rain?', [0, 0, 0], 1), noon: kit.bubble(scene, 'Noon-ish?', [0, 0, 0], 1),
    open: kit.bubble(scene, 'Open yet?', [0, 0, 0], 1), late: kit.bubble(scene, 'Late!', [0, 0, 0], 1), nope: kit.bubble(scene, 'Nope!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1),
  };
  Object.values(L).concat(Object.values(B)).forEach(o => { o.userData.aspect = o.scale.x / o.scale.y; o.visible = false; });

  // ---------------- helpers ----------------
  const pk = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const setTr = (m, on) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } };
  const setShell = op => shellMats.forEach(m => { setTr(m, op < 1); m.opacity = op; m.depthWrite = op > 0.6; });
  const vaneDir = t => {                       // rotation.y of the vane (pointer +x); pi/2 = points north
    if (t < T0(13) + 0.6) return 0.0 + Math.sin(t * 1.7) * 0.12;
    const u = t - (T0(13) + 0.6);
    return Math.PI / 2 + (0 - Math.PI / 2) * Math.exp(-u * 1.6) * Math.cos(u * 5.5) + Math.sin(t * 2.1) * 0.05;
  };
  const windFromNorth = t => t >= T0(13) + 0.6;
  let gusState = { pos: V3(0, -50, 0), rotY: 0, flap: false };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.4));
    // night/cloud dimming in S7
    const cloudK = inS(t, 7) ? prog(t, T0(7) + 0.2, 1.2) : 0;
    const nightK = inS(t, 7) ? prog(t, T0(7) + 2.0, 1.0) : 0;
    nightM.opacity = 0.9 * nightK; night.visible = nightK > 0.001;
    if (t < T0(16)) { sun.intensity = 2.6 * (1 - 0.55 * cloudK) * (1 - 0.6 * nightK); hemi.intensity = 1.5 * (1 - 0.25 * cloudK) * (1 - 0.55 * nightK); }
    else sun.intensity = 2.6;
    clouds.forEach((c, k) => { c.visible = inS(t, 6) || inS(t, 7); c.position.set(lerp(-40, 30, clamp((t - T0(6) - 1.5 - k * 0.15) / 7)) + k * 9 - 20, 22 + (k % 3) * 4, 10 + (k % 2) * 14 - k * 3); });

    // walkers
    walkers.forEach((w, n) => {
      if (w.kind === 'lane') { w.tt = t; w.p.position.set(laneX(w), Math.abs(Math.sin(t * 7 + w.ph)) * 0.09, w.z); }
      else { const a = w.a0 + w.v * t; w.p.position.set(Math.sin(a) * w.r, Math.abs(Math.sin(t * 7 + w.ph)) * 0.09, Math.cos(a) * w.r); }
    });
    const PER = V3(10.5, 0, -9.5);
    bgWalk.forEach(w => { w.p.visible = t >= T0(17); const s = -15 + (((w.s0 + w.v * t) % 30) + 30) % 30; w.p.position.copy(PER).addScaledVector(FWD, w.d).addScaledVector(PERP, s); w.p.position.y = Math.abs(Math.sin(t * 7 + w.ph)) * 0.09; });
    bgCart.g.visible = t >= T0(18); { const s = lerp(-14, 14, clamp((t - T0(18)) / 4.2)); bgCart.g.position.copy(PER).addScaledVector(FWD, 7.0).addScaledVector(PERP, s); bgCart.g.rotation.y = Math.atan2(-PERP.z, PERP.x); bgCart.wheels.forEach(w => (w.rotation.y = s * 1.8)); bgCart.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 8 + k * Math.PI / 2) * 0.4)); }
    carts.forEach(c => { const x = -96 + (((c.x0 + c.v * t) % 84) + 84) % 84; c.c.g.position.set(x, 0, c.z); c.c.g.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.wheels.forEach(w => (w.rotation.y = x * 1.8)); c.c.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 8 + k * Math.PI / 2) * 0.4)); });

    // awnings flutter; S2: snap shut then pop open one by one at random moments
    stalls.forEach(s => {
      let open = 1;
      if (inS(t, 2)) { const ta = T0(2) + 0.3 + s.openT * (D(2) - 0.6); open = t < T0(2) + 0.15 ? 1 - prog(t, T0(2), 0.15) : (t < ta ? 0 : prog(t, ta, 0.35, ease.back)); }
      s.awning.rotation.x = lerp(1.45, 0.28, open) + Math.sin(t * 4 + s.ph) * 0.05;
      s.goods.forEach((g, k) => (g.position.y = (g.geometry.type === 'SphereGeometry' ? 1.1 : 0.9) + Math.abs(Math.sin(t * 3 + k + s.ph)) * 0.04));
    });
    // banners: stream west (rot pi) until S13, then swing to stream south (+z)
    banners.forEach(b => { const target = windFromNorth(t) ? -Math.PI / 2 : Math.PI; const k = windFromNorth(t) ? prog(t, T0(13) + 0.6 + b.ph * 0.05, 0.8, ease.out) : 0; b.piv.rotation.y = lerp(Math.PI, target, k) + Math.sin(t * 6 + b.ph) * 0.18; b.f.rotation.x = Math.sin(t * 9 + b.ph) * 0.2; });

    // crier
    crier.visible = t < T0(3);
    crierP.position.y = 0.8 + Math.abs(Math.sin(t * 5)) * 0.15;
    crierArm.rotation.z = Math.sin(t * 6) * 0.35;

    // tower rise (S3)
    tower.visible = t >= T0(3);
    const rise = 0.04 + 0.96 * prog(t, T0(3), 1.8, ease.out);
    tower.scale.set(1, Math.max(0.001, rise), 1);
    dimRod.visible = inS(t, 3); if (dimRod.visible) setRod(dimRod, V3(-AP - 3.2, 0, 3.2), V3(-AP - 3.2, Math.max(0.01, YA * prog(t, T0(3) + 0.5, 1.6, ease.out)), 3.2));
    // S4 arrows pop out
    arrows.visible = inS(t, 4); arrowList.forEach((a, k) => kit.popScale(a, arrows.visible ? pk(t, T0(4) + 0.3 + k * 0.18, 0.4) : 0));
    // S5 friezes appear face by face (before S5: blank panels)
    faces.forEach((f, k) => {
      const kf = t < T0(5) ? 0 : pk(t, T0(5) + 0.02 + ((k + 7) % 8) * 0.2, 0.4);
      f.fig.visible = kf > 0.001; f.fig.scale.setScalar(Math.max(0.001, kf * 1.45));
      f.fig.position.x = (1 - clamp(kf)) * 1.2 * (k % 2 ? -1 : 1) + Math.sin(t * 2 + k) * 0.04;
      const kd = t < T0(6) ? 0 : prog(t, T0(6) + 0.3 + (k === 3 ? 0 : 0.6), 0.8, ease.out);
      f.lines.forEach((l, h) => { const kk = clamp(kd * 1.6 - h * 0.07); l.scale.y = Math.max(0.001, kk); l.visible = kk > 0.001; });
      f.dial.children.forEach(o => { if (!f.lines.includes(o)) o.visible = kd > 0.2; });
    });
    // S6-S7: shadow on the SE dial sweeps across the hour lines, fades with the clouds
    shadowLine.visible = t >= T0(6) + 0.8 && t < T0(8);
    const sweep = lerp(-1.0, 0.9, prog(t, T0(6) + 0.8, D(6) + 1.5, ease.linear));
    shadowLine.rotation.z = sweep; shadowM.opacity = 0.85 * (1 - cloudK);

    // S8-S11 x-ray: water clock
    const xr = t >= T0(8) && t < T0(12) ? prog(t, T0(8), 0.5) * (inS(t, 10) ? 0.35 : 1) : 0;
    setShell(1 - 0.8 * xr);
    faces.forEach(f => (f.fig.visible = f.fig.visible && xr < 0.5));
    clock.visible = xr > 0.2 || inS(t, 10) || inS(t, 11);
    const slow = inS(t, 9) ? prog(t, T0(9) + 0.3, 1.2) : 0;
    const lvl = t < T0(8) ? 0 : (t - T0(8)) * 0.55 - (inS(t, 9) ? slow * (t - T0(9) - 0.3) * 0.45 : 0) - (t >= T0(10) ? D(9) * 0.3 : 0);
    const level = 0.4 + (lvl % 5.5);
    cWater.scale.y = level; cWater.position.y = Y0 + 0.2 + level / 2; float.position.y = Y0 + 0.3 + level;
    ticks.forEach((m, h) => (m.material.emissiveIntensity = clock.visible && Y0 + 3.0 + h * 0.42 < Y0 + 0.3 + level + 2.6 ? 1.2 : 0));
    drops.forEach((d, k) => { const per = inS(t, 9) ? lerp(0.35, 1.4, slow) : 0.35; const u = ((t / per + k / drops.length) % 1); d.visible = clock.visible && !(inS(t, 9) && k % 2 && slow > 0.5); d.position.set(0, Y0 + 6.5 - u * (6.2 - level), 0); });
    // S10 pulses along the aqueduct; S11 tank cutaway
    aq.visible = t >= T0(10);
    pulses.forEach((m, k) => { m.visible = aq.visible && t < T0(12) + 2; const s = ((t - T0(10)) * 11 + k * total / pulses.length) % total; m.position.copy(along(s)); });
    const cut = inS(t, 11) ? prog(t, T0(11), 0.4) : 0;
    tankM.opacity = Math.min(1 - 0.8 * xr, 1 - 0.75 * cut); setTr(tankM, cut > 0 || xr > 0); tankM.depthWrite = cut < 0.5 && xr < 0.6;
    tankWater.visible = cut > 0.1; tankWater.scale.y = TH - Y0 - 1.0 + Math.sin(t * 5) * 0.05; tankWater.position.y = Y0 + tankWater.scale.y / 2;
    overDrops.forEach((d, k) => { const u = (t * 1.6 + k / 6) % 1; d.visible = cut > 0.1; d.position.set(TR + 0.5 + u * 0.4, TH - 0.6 - u * u * (TH - 1.2), TK.z + 1.1 + u * 0.3); });
    inDrops.forEach((d, k) => { const u = (t * 2.2 + k / 8) % 1; d.visible = cut > 0.1; d.position.set(0, 7.4 - u * 1.3, TK.z + 0.2); });

    // S12 vane drops onto the keystone; S13 it swings to the north wind
    const vDrop = t < T0(12) ? 1 : prog(t, T0(12) + 0.1, 0.9, ease.out);
    vane.visible = t >= T0(12) + 0.1;
    vane.position.y = YA + 0.2 + (1 - vDrop) * 3.5 + (t > T0(12) + 1.0 && t < T0(12) + 1.4 ? Math.sin((t - T0(12) - 1.0) / 0.4 * Math.PI) * 0.25 : 0);
    vane.rotation.y = vaneDir(t);

    // S15 roof: 24 slabs lift off, then settle back one by one, keystone (with vane) last
    slabs.forEach(s => {
      let off = 0;
      if (inS(t, 15)) { const up = prog(t, T0(15) + 0.1, 0.7, ease.out), down = prog(t, T0(15) + 1.2 + s.n * 0.1, 0.35, ease.in); off = up * (1 - down); }
      s.m.position.copy(s.home).addScaledVector(s.out, off * 3.2).add(V3(0, off * (3 + (s.n % 3) * 0.6), 0));
      s.m.rotation.set(off * 0.4 * s.out.z, 0, -off * 0.4 * s.out.x);
    });
    const kOff = inS(t, 15) ? prog(t, T0(15) + 0.1, 0.7, ease.out) * (1 - prog(t, T0(15) + 1.2 + 24 * 0.1 + 0.1, 0.4, ease.in)) : 0;
    key.position.y = keyHome + kOff * 6.5;
    if (t >= T0(12) + 0.1) vane.position.y += kOff * 6.5;

    // S14 wind streaks + Gus fighting the north wind
    streaks.forEach(s => { s.m.visible = inS(t, 14); if (!s.m.visible) return; const z = -AP - 26 + ((s.z0 + s.v * t) % 30); s.m.position.set(s.x, s.y, z); });
    let gp = null, flap = false, rotY = 0;
    if (inS(t, 14)) {
      const u = t - T0(14), k = prog(t, T0(14), 0.8, ease.out);
      const cyc = (u % 1.5) / 1.5, surge = cyc < 0.75 ? ease.inOut(cyc / 0.75) * 1.4 : 1.4 * (1 - ease.out((cyc - 0.75) / 0.25));
      gp = V3(lerp(-6, 0.3, k), 8.4 + Math.sin(t * 9) * 0.12, -AP - 4.2 + surge * k); rotY = -Math.PI / 2 + Math.sin(t * 7) * 0.12; flap = true;
      gus.rotation.z = -0.25 + Math.sin(t * 5) * 0.08;
      feathers.forEach((f, j) => { const fu = ((u * 0.9 + j / 8) % 1); f.visible = u > 0.6; f.position.set(gp.x + Math.sin(j * 2.3) * 0.6, gp.y + 0.6 - fu * 1.5 + Math.sin(j) * 0.4, gp.z - 0.5 - fu * 5); f.rotation.set(fu * 9 + j, fu * 6, j); });
    } else { gus.rotation.z = 0; feathers.forEach(f => (f.visible = false)); }
    if (t >= T0(18) - 0.01) {                           // final: Gus on his perch, upright, looking around
      gp = GUS_END.clone(); flap = false; rotY = gusEndRot + Math.sin(t * 1.8) * 0.1;
    }
    gus.visible = !!gp;
    if (gp) { gus.position.copy(gp); gus.rotation.y = rotY; gus.userData.flap(t, flap); }
    if (t >= T0(18) - 0.01) gus.children.forEach(o => { if (o.userData.side) o.rotation.x = 1.3 * o.userData.side; });
  });

  // fake sundial shadow on the SE face (face 3)
  const shadowM = new THREE.MeshBasicMaterial({ color: 0x2a241e, transparent: true, opacity: 0.85 });
  const shGeo = new THREE.BoxGeometry(0.09, 1.65, 0.02); shGeo.translate(0, -0.83, 0);
  const shadowLine = new THREE.Mesh(shGeo, shadowM); shadowLine.position.set(0, 0, 0.03); faces[3].dial.add(shadowLine);

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  // final shot: Gus front three-quarter, camera pushing in from the north-east, market + tower behind
  let gusEndRot = 0;
  const GUS_NDC = 0.48, GUS_D0 = 8.2, GUS_D1 = 7.3;
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.735 * GS;
    const a = lerp(0.9, 0.75, u), d = lerp(GUS_D0, GUS_D1, u);           // a: bearing of the camera from Gus
    const back = V3(Math.sin(a), 0, -Math.cos(a));                     // from Gus toward the camera (north-east-ish)
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.32 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  {
    // Gus faces 45 degrees off the camera so his face and one side show
    const b = V3(Math.sin(0.78), 0, -Math.cos(0.78)); const f = b.clone().applyAxisAngle(V3(0, 1, 0), -0.75);
    gusEndRot = Math.atan2(-f.z, f.x);
  }

  // post: screen-space labels and bubbles
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const DEBUG = false;
  const BAND_LO = -0.18, BAND_HI = 0.18;
  const bubbleAt = (b, t, t0, t1, wp, cam, frac = 0.07) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam);
    if (z > 1) { b.visible = false; return; }
    const h = frac * 2;
    if (y > BAND_LO - h && y < BAND_HI) y = (y > -0.1) ? BAND_HI + 0.02 : BAND_LO - h - 0.02;
    y = clamp(y, -0.92, 0.9 - h); x = clamp(x, -0.85, 0.5);
    screenPlace(b, cam, x, y, frac, pk(t, t0));
  };
  const top = (o, t, t0, t1, frac = 0.085, oy = 0.74) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, 0, oy, frac, pk(t, t0)); };
  let cam_ = camera;
  const post = (t, cam) => {
    cam_ = cam;
    bubbleAt(B.time, t, 0.35, 2.5, hookHead(t, 0), cam);
    bubbleAt(B.rain, t, 2.7, T0(1), hookHead(t, 1), cam);
    bubbleAt(B.noon, t, T0(1) + 0.6, T0(2), V3(crier.position.x, 2.9, crier.position.z), cam, 0.075);
    bubbleAt(B.open, t, T0(2) + 0.8, T0(3), V3(stalls[6].g.position.x, 2.4, stalls[6].g.position.z + 1.2), cam);
    top(L.m12, t, T0(3) + 1.4, T0(4)); top(L.sides, t, T0(4) + 0.4, T0(5)); top(L.dial, t, T0(6) + 0.6, T0(7));
    top(L.clock, t, T0(8) + 0.5, T0(9)); top(L.level, t, T0(11) + 0.6, T0(12)); top(L.north, t, T0(13) + 1.0, T0(14)); top(L.slabs, t, wt(/twenty/i, 15), T0(16));
    bubbleAt(B.late, t, T0(9) + 1.2, T0(10), lateWho.p.position.clone().add(V3(0, 2.1, 0)), cam);
    bubbleAt(B.nope, t, T0(14) + 2.6, T0(15), gus.position.clone().add(V3(0.2, 1.6 * GS, 0)), cam);
    top(L.title, t, T0(17) + 0.5, T0(18), 0.085, 0.74); top(L.sub, t, T0(17) + 1.0, T0(18), 0.065, 0.42);
    if (t >= T0(18) + 0.7) {
      const [hx, hy] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam);
      screenPlace(B.next, cam, hx + 0.1, Math.min(ty - 0.06, -0.31), 0.07, pk(t, T0(18) + 0.7));
    } else B.next.visible = false;
    if (DEBUG && t >= T0(18)) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bboxCy=${((1 - (y0 + y1) / 2) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% top=${((1 - y1) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}% x=${((x0 + 1) * 50).toFixed(0)}-${((x1 + 1) * 50).toFixed(0)}%`); }
  };
  const hookW = [walkers.find(w => w.kind === 'lane' && Math.abs(w.z + 10.2) < 0.6 && w.v > 0), walkers.find(w => w.kind === 'lane' && Math.abs(w.z + 10.2) < 0.6 && w.v < 0)];
  const hookHead = (t, i) => hookW[i].p.position.clone().add(V3(0, 2.0, 0));
  const lateWho = walkers.find(w => w.kind === 'ring');

  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  // S0 hook: fast, low run right along the stall fronts (north row faces +z at z=-13)
  dir.follow(0, (t, u) => { const x = lerp(-90, -30, u); return { pos: [x, 2.0 + Math.sin(t * 3.1) * 0.2, -7.6], look: [x + 6, 1.5, -12.5] }; });
  // place the hook walkers just ahead of the camera so their bubbles read
  hookW[0].x0 = 26 - hookW[0].v * 1.4; hookW[1].x0 = 172 + 63 - hookW[1].v * 3.6;
  // S1-S2: the crier, then up over the stalls as they open at random
  dir.follow(T0(1), (t, u) => {
    if (t < T0(2)) { const k = K((t - T0(1)) / D(1)); const a = lerp(-0.9, 0.2, k); return { pos: [crier.position.x + Math.sin(a) * 6.5, 2.6 + k * 0.6, crier.position.z + Math.cos(a) * 6.5], look: [crier.position.x, 2.2, crier.position.z] }; }
    const k = K((t - T0(2)) / (T0(3) - T0(2))); return { pos: [lerp(-46, -62, k), lerp(7, 9, k), lerp(4, -2, k)], look: [lerp(-56, -70, k), 1.5, -13] };
  });
  dir.follow(T0(3), lin([-15, 2.4, 7.6], [-9.5, 3.4, 7.2], [0, 2.5, 0], [0, 6.5, 0]));
  dir.follow(T0(4), orbitF(0, 0, 0, 17, 13.5, 30, 24, 0.7, -1.1, 0));
  dir.follow(T0(5), orbitF(0, 8.2, 0, 8.2, 7.0, 1.4, -0.2, 2.55, 0.3, 0.2));
  // S6-S7 close on the SE sundial, then pull back as clouds and night roll in
  const se = nrm(3);
  dir.follow(T0(6), (t, u) => {
    const c = V3(0, 6.8, 0).addScaledVector(se, AP);
    const tt = clamp((t - T0(6)) / (T0(8) - T0(6)));
    const k = K(tt), side = V3(se.z, 0, -se.x);
    const d = lerp(3.3, 9.5, ease.inOut(clamp((tt - 0.45) / 0.55)));
    const pos = c.clone().addScaledVector(se, d).addScaledVector(side, lerp(-3.0, 3.2, k)); pos.y += lerp(-1.0, 1.5, k);
    return { pos: pos.toArray(), look: c.clone().add(V3(0, lerp(0, 1.2, k), 0)).toArray() };
  });
  dir.follow(T0(8), orbitF(0, 0, 0, 12, 9.5, 6.5, 5.5, 2.5, 3.5, 4.2));
  dir.follow(T0(9), (t, u) => { const k = K(u); const p = lateWho.p.position; return { pos: [p.x * 1.7 + lerp(2, -2, k), 3.0, p.z * 1.7 + 3], look: [p.x * 0.6, 2.8, p.z * 0.6] }; });
  dir.follow(T0(10), (t, u) => { const s = lerp(4, total - 2, ease.inOut(u)); const p = along(s), q = along(s + 8); return { pos: [p.x + 7, p.y + 4.5, p.z + 9], look: [q.x, q.y - 1.0, q.z] }; });
  dir.follow(T0(11), orbitF(TK.x, 0, TK.z, 8.5, 6.8, 5.8, 4.8, 0.9, 0.1, 4.2));
  dir.follow(T0(12), orbitF(0, YA, 0, 7.5, 5.8, 1.8, 0.8, -0.5, 0.6, 0.6));
  dir.follow(T0(13), orbitF(0, 0, 0, 14, 11.5, 4.5, 7.5, -2.05, -0.95, 10.8));
  dir.follow(T0(14), (t, u) => { const k = K(u); return { pos: [lerp(-8.2, -6.2, k), lerp(9.6, 9.0, k), lerp(-9.2, -6.6, k)], look: [0.8, 8.5, -6.2] }; });
  dir.follow(T0(15), orbitF(0, YC, 0, 18, 15, 8, 6, -0.4, 0.9, 2.0));
  dir.follow(T0(16), orbitF(0, 0, 0, 30, 21, 9, 6, 1.9, 0.5, 6));
  dir.follow(T0(17), lin([40, 4, -32], [24, 3.2, -22], [0, 9.5, 0], [0, 9, 0], ease.inOut));
  dir.follow(T0(18), finalCam);

  dir.punch([T0(2) + 0.1, wt(/twelve|12/i, 3), wt(/eight|8/i, 4), T0(7) + 0.1, T0(8) + 0.1, T0(9) + 0.1, T0(12) + 1.0, T0(14) + 2.6, wt(/twenty|24/i, 15), T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.35, 2.7, T0(1) + 0.6, T0(2) + 0.8, T0(3) + 1.4, T0(4) + 0.4, T0(6) + 0.6, T0(8) + 0.5, T0(9) + 1.2, T0(11) + 0.6, T0(13) + 1.0, T0(14) + 2.6, wt(/twenty/i, 15), T0(17) + 0.5, T0(18) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 24; k += 3) sfx.push({ t: T0(15) + 1.2 + k * 0.1 + 0.35, type: 'thud' });
  sfx.push({ t: T0(3) + 1.8, type: 'thud' }, { t: T0(12) + 1.0, type: 'thud' }, { t: T0(13) + 0.9, type: 'ding' }, { t: T0(15) + 4.0, type: 'ding' });

  // framing checks
  scene.updateMatrixWorld(true);
  const occ = []; tower.traverse(x => x.isMesh && occ.push(x));
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.6)) console.error(`tower-of-the-winds: blocked view in ${name}`); };
  chk('dial', V3(0, 6.8, 0).addScaledVector(se, AP + 3.6).toArray(), V3(0, 6.8, 0).addScaledVector(se, AP + 0.1).toArray());

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

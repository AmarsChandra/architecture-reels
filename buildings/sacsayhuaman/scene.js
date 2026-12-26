// Sacsayhuamán — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { groundTex, stoneTex, sm, WH, LEG, WALLS, LEAN, VALLEY_Y, zigZ, zigPts, H, tessellate, blockGeo, centroid, mergeColored, stdMat,
  instanced, unitBox, prismGeo, terrainMesh, hud, makeDirector } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const tHundred = at(/hundred|^100/i, T0(9), T0(9) + 2.0), tSixty = at(/^60|sixty/i, T0(9), T0(9) + 3.2);
  const t400 = at(/^400|four/i, T0(12), T0(12) + 1.2), t6 = at(/^6$|^six/i, T0(12) + 1.5, T0(12) + 3.0), t1950 = at(/1950|nineteen/i, T0(15), T0(15) + 0.3);

  // quake windows -> camera shake amplitude
  const Q0 = [T0(0) + 3.9, T0(1) - 0.2], Q3 = [T0(2) + 0.05, T1(3) + 0.1], Q14 = [T0(14) + 2.0, T0(14) + 4.4], Q15 = [T0(15) + 1.6, T0(15) + 4.6];
  const bump = (t, [a, b]) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
  const quake = t => Math.max(0.5 * bump(t, Q0), bump(t, Q3), 0.7 * bump(t, Q14), bump(t, Q15));
  const dir = makeDirector(anim, camera, t => 0.22 * quake(t));

  const LIME = [0xb8b09f, 0xa9a190, 0xc3bba9, 0x9f998b, 0xb2a690, 0xcac2ae, 0x968f82];
  const sTex = stoneTex(); sTex.repeat.set(0.45, 0.45);
  const stoneMat = stdMat(0xffffff, { vertexColors: true, roughness: 0.95, map: sTex });
  const sMats = new Map(), smat = (c, unique = false) => { if (unique) return stdMat(c, { map: sTex, roughness: 0.95 }); if (!sMats.has(c)) sMats.set(c, stdMat(c, { map: sTex, roughness: 0.95 })); return sMats.get(c); };

  // ---------------- terrain ----------------
  const cT = new THREE.Color(), cU = new THREE.Color();
  terrainMesh(scene, -720, 720, -820, 520, 4, (x, z, y, c) => {
    const n = Math.sin(x * 0.19) * Math.sin(z * 0.23) * 0.5 + 0.5;
    if (z < -110 && y < VALLEY_Y + 25) c.set(0xc9b99c);                              // city ground
    else if (Math.abs(x) > 190 && y > 4) { c.set(0x8f8a7c); cU.set(0x8aa35e); c.lerp(cU, n * 0.5); }   // rocky shoulders
    else if (z < -43 && z > -49 && Math.abs(x) < 230) { c.set(0x9a8a6c); }
    else if (z < -44) { c.set(0x93ad5e); cU.set(0xa58f68); c.lerp(cU, clamp((18 - y) / 90) * 0.7 + n * 0.15); }
    else { c.set(0x9cbf62); cU.set(0x86ad52); c.lerp(cU, n); if (z > 6 && z < 150 && Math.abs(Math.sin(x * 0.05) * 30 - (z - 60)) < 2.5) c.set(0xcbb48c); }
    c.multiplyScalar(0.94 + ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.1);
  });

  // ---------------- the three zig-zag walls ----------------
  const segs = [];               // {k, g (outer), inner, xc, base, hero}
  const heroBlocks = [];          // individual meshes (wall 0, legs either side of x = 0)
  let giant = null;
  for (const Wl of WALLS) {
    const pts = zigPts(Wl.k);
    for (let j = 0; j < pts.length - 1; j++) {
      const [ax, az] = pts[j], [bx, bz] = pts[j + 1], L = Math.hypot(bx - ax, bz - az);
      const g = new THREE.Group(); g.position.set(ax, Wl.y0 - 0.15, az); g.rotation.y = Math.atan2(-(bz - az), bx - ax); scene.add(g);
      const inner = new THREE.Group(); inner.rotation.x = -LEAN; g.add(inner);
      const r = rng(1000 + Wl.k * 100 + j);
      const hero = Wl.k === 0 && (ax === -18 || ax === 0);
      const isGiantLeg = Wl.k === 0 && ax === 0;
      const tes = tessellate(L, WH, r, { cw: 1.85, rows: 3, giant: isGiantLeg ? { i0: 0, w: 3 } : (r() < 0.6 ? { i0: 1 + Math.floor(r() * 6), w: 2 } : null) });
      if (hero) {
        tes.blocks.forEach((b, n) => {
          const geo = blockGeo(b.pts, b.giant ? 1.9 : 1.4, b.giant ? 0.4 : 0.17), color = b.giant ? 0xb5ac98 : LIME[Math.floor(r() * LIME.length)];
          const m = new THREE.Mesh(geo, smat(color)); m.castShadow = m.receiveShadow = true; inner.add(m);
          const [cu, cv] = centroid(b.pts);
          const hb = { m, cu, cv, b, seg: g, phase: r() * 6.28, amp: 0.5 + r() * 0.5 };
          heroBlocks.push(hb); if (b.giant) giant = hb;
        });
      } else {
        const geo = mergeColored(tes.blocks.map(b => ({ geo: blockGeo(b.pts, 1.4), color: LIME[Math.floor(r() * LIME.length)] })));
        const m = new THREE.Mesh(geo, stoneMat); m.castShadow = m.receiveShadow = true; inner.add(m);
      }
      segs.push({ k: Wl.k, g, inner, xc: (ax + bx) / 2, base: Wl.y0 - 0.15, hero, tes, L });
    }
  }
  // terrace platforms (solid prisms, sunk until they rise)
  const pTex = groundTex().clone(); pTex.repeat.set(1 / 7, 1 / 7); pTex.needsUpdate = true;
  const platMat = stdMat(0x96b25e, { map: pTex });
  const plats = [0, 1, 2].map(k => {
    const s = new THREE.Shape(), xs = []; for (let x = -226; x <= 226 + 1e-6; x += 2) xs.push(x);
    const zf = x => (x >= -198 && x <= 198 ? zigZ(k, x) : zigZ(k, Math.sign(x) * 198)) - 1.1;
    const zb = k < 2 ? WALLS[k + 1].zBase - 10 : -54;
    s.moveTo(xs[0], -zf(xs[0])); xs.forEach(x => s.lineTo(x, -zf(x))); s.lineTo(226, -zb); s.lineTo(-226, -zb); s.lineTo(xs[0], -zf(xs[0]));
    const top = WH * (k + 1) - 0.12;
    const geo = new THREE.ExtrudeGeometry(s, { depth: top, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, platMat); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    return { m, top, k };
  });
  // giant block world helpers
  scene.updateMatrixWorld(true);
  const gB = giant.b, gSeg = giant.seg;
  const gUmax = Math.max(...gB.pts.map(p => p[0]));
  const segInner = gSeg.children[0];
  const wpt = (u, v, z) => segInner.localToWorld(V3(u, v, z));
  const gTop = wpt(giant.cu, WH, -0.75);                         // centre of the giant block's top
  const gFront = wpt(giant.cu, 2.8, 0.2);                       // middle of its face
  const gN = V3(Math.sin(gSeg.rotation.y), 0, Math.cos(gSeg.rotation.y));    // outward normal of that leg
  const gT = V3(Math.cos(gSeg.rotation.y), 0, -Math.sin(gSeg.rotation.y));   // along the leg
  const seamTop = wpt(gUmax, WH, -0.7);                          // top seam between the giant and its neighbour

  // ---------------- Cusco (valley + slope) ----------------
  const PLAZA = { x: 0, z: -440 }, CH = { x: 0, z: -490 };
  const STREET_X = -62;
  const houses = { walls: [], roofs: [] }, boxes = [];
  const rH = rng(77), WALLC = [0xf3eee2, 0xe9dfc9, 0xf6f1e6, 0xe3d6bc, 0xefe6d2, 0xd9c7a6], ROOFC = [0xb4573a, 0xc0653f, 0xa94e35, 0xc97446, 0x9f4a33];
  for (let gx = -380; gx < 380; gx += 13) for (let gz = -760; gz < -112; gz += 13) {
    if (((gx + 380) / 13) % 5 === 4 || ((gz + 760) / 13) % 4 === 3) continue;                 // streets
    const x = gx + 6.5 + (rH() - 0.5) * 1.5, z = gz + 6.5 + (rH() - 0.5) * 1.5;
    if (Math.abs(x - STREET_X) < 10 && z < -100) continue;
    if (Math.abs(x - PLAZA.x) < 46 && z > -478 && z < -398) continue;
    if (Math.abs(x - CH.x) < 26 && z > -512 && z < -470) continue;
    const y0 = H(x, z); if (y0 > 8 || z > -100) continue; if (z > -280 && rH() < 0.35) continue;
    const w = 8 + rH() * 3.5, d = 8 + rH() * 3.5, h = 4.5 + rH() * 4;
    const ys = [H(x - w / 2, z - d / 2), H(x + w / 2, z - d / 2), H(x - w / 2, z + d / 2), H(x + w / 2, z + d / 2)];
    const lo = Math.min(...ys) - 0.6, hi = Math.max(...ys) + h;
    houses.walls.push({ p: [x, (lo + hi) / 2, z], s: [w, hi - lo, d], c: WALLC[Math.floor(rH() * WALLC.length)] });
    houses.roofs.push({ p: [x, hi + 1.1, z], s: [w + 0.8, 2.2, d + 0.8], r: rH() < 0.5 ? 0 : Math.PI / 2, c: ROOFC[Math.floor(rH() * ROOFC.length)] });
    boxes.push([x - w / 2 - 0.5, z - d / 2 - 0.5, x + w / 2 + 0.5, z + d / 2 + 0.5, hi + 2.4]);
  }
  instanced(scene, unitBox(), stdMat(0xffffff), houses.walls);
  instanced(scene, prismGeo(), stdMat(0xffffff, { flat: true }), houses.roofs);
  // windows on the houses facing the hook street
  const wins = [];
  houses.walls.forEach(hw => { const [x, y, z] = hw.p; if (Math.abs(x - STREET_X) > 22) return;
    const face = x < STREET_X ? x + hw.s[0] / 2 + 0.05 : x - hw.s[0] / 2 - 0.05;
    for (let a = -hw.s[2] / 2 + 1.5; a < hw.s[2] / 2 - 1; a += 2.6) wins.push({ p: [face, y + hw.s[1] / 2 - 2.2, z + a], s: [0.15, 1.3, 0.9], c: 0x5a4636 }); });
  instanced(scene, unitBox(), stdMat(0xffffff), wins, { cast: false });
  // the church on Inca foundations (plaza, north side)
  const church = new THREE.Group(); church.position.set(CH.x, VALLEY_Y, CH.z); scene.add(church);
  const ry = rng(5);
  const incaBase = [];
  for (const [ux, uz, L, rot] of [[-17, 9, 34, 0], [17, 9, 16, Math.PI / 2], [-17, -7, 16, -Math.PI / 2]]) {
    const g = new THREE.Group(); g.position.set(ux, 0, uz); g.rotation.y = rot; church.add(g);
    const tes = tessellate(L, 4.2, ry, { cw: 1.6, rows: 3 });
    const m = new THREE.Mesh(mergeColored(tes.blocks.map(b => ({ geo: blockGeo(b.pts, 1.2, 0.14), color: [0x7f7a74, 0x8c867d, 0x736e68, 0x938c80][Math.floor(ry() * 4)] }))), stoneMat);
    m.castShadow = m.receiveShadow = true; g.add(m); incaBase.push(m);
  }
  kit.box(church, [33, 4.1, 15], 0x6f6a64, [0, 0, 1]);
  const nave = new THREE.Group(); church.add(nave);
  kit.box(nave, [32, 9, 14], 0xe7dcc4, [0, 4.2, 1]);
  const naveRoof = kit.box(nave, [33, 1.2, 15], 0xb4573a, [0, 13.2, 1]);
  const portal = kit.box(nave, [7, 7, 0.6], 0xcdb98f, [0, 4.2, 8.2]);
  kit.box(nave, [2.6, 4.2, 0.3], 0x4a3626, [0, 4.2, 8.55]);
  const towers = [-1, 1].map(s => {
    const piv = new THREE.Group(); piv.position.set(s * 13, 13.2, 6); nave.add(piv);
    kit.box(piv, [6, 9, 6], 0xe3d6bc, [0, 0, 0]);
    kit.box(piv, [5, 1, 5], 0xcdb98f, [0, 9, 0]);
    kit.box(piv, [4, 4, 4], 0xe7dcc4, [0, 10, 0]);
    for (const [dx, dz] of [[2.05, 0], [-2.05, 0], [0, 2.05], [0, -2.05]]) kit.box(piv, [dx ? 0.2 : 1.6, 2.4, dz ? 0.2 : 1.6], 0x3b2f27, [dx, 10.8, dz]);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xcdb98f)); dome.position.y = 14; dome.castShadow = true; piv.add(dome);
    return piv;
  });
  const cracks = [];
  for (let n = 0; n < 7; n++) { const c = kit.box(nave, [0.25, 2.5 + ry() * 3, 0.1], 0x2a211b, [-12 + n * 4 + ry(), 6 + ry() * 3, 8.06]); c.rotation.z = (ry() - 0.5) * 1.2; c.visible = false; cracks.push(c); }
  const rubble = [];
  for (let n = 0; n < 14; n++) { const m = kit.box(scene, [0.9 + ry(), 0.7 + ry() * 0.6, 0.9 + ry()], 0xe3d6bc, [0, 0, 0], { center: true }); m.visible = false; rubble.push({ m, a: ry() * 6.28, d: 2 + ry() * 7, v: 4 + ry() * 5, s: ry() }); }
  boxes.push([CH.x - 19, CH.z - 9, CH.x + 19, CH.z + 11, VALLEY_Y + 30]);

  // street life
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene), x: STREET_X + (n % 2 ? 2.6 : -2.6) + (rH() - 0.5), z0: -660 + rH() * 400, v: (n % 3 ? 1 : -1) * (1.1 + rH() * 0.5) });
  const plazaPeople = kit.crowd(scene, 60, [PLAZA.x - 38, PLAZA.z - 30, PLAZA.x + 38, PLAZA.z + 34], VALLEY_Y, 41);
  const cars = [];
  for (let n = 0; n < 18; n++) { const zRow = -760 + (4 * (1 + (n % 9)) - 1) * 13 + 6.5; const c = kit.car(scene, [0, VALLEY_Y, zRow], style.PALETTE.cars[n % 7], 0); cars.push({ c, z: zRow, x0: rH() * 700, v: (n % 2 ? 1 : -1) * (7 + rH() * 5) }); }
  // plaza fountain + trees
  kit.box(scene, [6, 1, 6], 0xcfc4ad, [PLAZA.x, VALLEY_Y, PLAZA.z]);
  for (let n = 0; n < 8; n++) kit.tree(scene, [PLAZA.x - 36 + n * 10.3, VALLEY_Y, PLAZA.z + 30], 1.3);

  // trees on the hills (instanced)
  const rTr = rng(13), trunks = [], crowns = [];
  for (let n = 0; n < 900; n++) {
    const x = -600 + rTr() * 1200, z = -300 + rTr() * 780, y = H(x, z);
    if (z > -115 && z < 150 && Math.abs(x) < 240) continue;         // keep the esplanade + walls clear
    if (z < -110 && y < VALLEY_Y + 20) continue;
    if (Math.abs(x - STREET_X) < 16 && z < -40) continue;
    const s = 1.6 + rTr() * 1.6;
    trunks.push({ p: [x, y + 1.6 * s, z], s: [0.5 * s, 3.2 * s, 0.5 * s], c: 0x8a6a4a });
    crowns.push({ p: [x, y + 4.4 * s, z], s: [2.2 * s, 3.6 * s, 2.2 * s], c: [0x5f9a50, 0x6faa55, 0x4f8a48][n % 3] });
  }
  instanced(scene, new THREE.CylinderGeometry(0.5, 0.5, 1, 6), stdMat(0xffffff), trunks);
  instanced(scene, new THREE.IcosahedronGeometry(0.6, 0), stdMat(0xffffff, { flat: true }), crowns);
  // rocky outcrop across the esplanade (Rodadero side)
  const rR = rng(3);
  for (let n = 0; n < 40; n++) { const x = -120 + rR() * 240, z = 160 + rR() * 50, s = 3 + rR() * 7;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), kit.mat(0x9a948a, { flat: true })); m.position.set(x, H(x, z) + s * 0.3, z); m.rotation.set(rR() * 3, rR() * 3, 0); m.castShadow = true; scene.add(m); }

  // summit crew waiting at the bare hilltop (hook ending)
  const CREW = { x: STREET_X + 22, z: -62 };
  const crew = kit.crowd(scene, 36, [CREW.x - 18, CREW.z - 10, CREW.x + 18, CREW.z + 12], 18, 61);
  const rawStones = [];
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 + rH() * 1.4, 0), kit.mat(LIME[n % 7], { flat: true })); m.position.set(CREW.x - 20 + rH() * 40, 18.8, CREW.z - 12 + rH() * 24); m.rotation.set(rH() * 3, rH() * 3, 0); m.castShadow = true; scene.add(m); rawStones.push(m); }
  // ---------------- esplanade demo area ----------------
  const DZ = 55;
  // naive brick wall
  const naive = [];
  for (let row = 0; row < 4; row++) for (let c = 0; c < 10 + (row % 2); c++) {
    const x = -15 + c * 3 + (row % 2 ? -1.5 : 0) + 1.5; if (x < -15 || x > 15) continue;
    const w = (row % 2 && (c === 0 || c === 10)) ? 1.45 : 2.95;
    const xx = row % 2 && c === 0 ? -14.25 : row % 2 && c === 10 ? 14.25 : x;
    const m = kit.box(scene, [w, 1.38, 1.4], 0, [0, 0, 0], { center: true, material: smat(LIME[(row * 3 + c) % LIME.length]) }); m.visible = false;
    naive.push({ m, x: xx, y: 0.7 + row * 1.4, row, n: naive.length, fall: rH(), dirS: rH() < 0.5 ? -1 : 1 });
  }
  // jigsaw demo wall (individual polygonal blocks)
  const jig = new THREE.Group(); jig.position.set(-12, 0, DZ); scene.add(jig);
  const jigIn = new THREE.Group(); jigIn.rotation.x = -LEAN; jig.add(jigIn);
  const rJ = rng(808), jt = tessellate(24, 4.8, rJ, { cw: 1.7, rows: 3 });
  const jigB = jt.blocks.map((b, n) => {
    const m = new THREE.Mesh(blockGeo(b.pts, 1.3), smat(LIME[n % LIME.length], true)); m.castShadow = m.receiveShadow = true; jigIn.add(m);
    const [cu, cv] = centroid(b.pts); return { m, b, cu, cv, n, ord: cu / 24 + cv / 4.8 * 0.6 };
  });
  // socket block = top row, near the middle
  const sock = jigB.filter(o => o.b.j0 + o.b.h === 3).sort((a, b) => Math.abs(a.cu - 12) - Math.abs(b.cu - 12))[0];
  const sockLeftU = Math.min(...sock.b.pts.map(p => p[0]));
  scene.updateMatrixWorld(true);
  const sockW = jigIn.localToWorld(V3(sock.cu, sock.cv, 0));
  const seamW = jigIn.localToWorld(V3(sockLeftU + 0.05, sock.cv - 0.2, 0.05));
  const STG = V3(sockW.x + 5, 0, DZ + 7);                      // staging spot in front of the wall
  // workers
  const workers = [0, 1, 2, 3].map(n => kit.person(scene, [0, 0, 0], 1));
  const hammer = workers.map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), kit.mat(0x4a4744, { flat: true })); m.castShadow = true; scene.add(m); return m; });
  const dust = [];
  for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xe0d2b4, transparent: true, opacity: 0.7, roughness: 1 })); m.visible = false; scene.add(m); dust.push(m); }
  const blade = new THREE.Group(); scene.add(blade);
  kit.box(blade, [0.03, 0.3, 1.5], 0xeef2f6, [0, 0, 0], { center: true, metalness: 0.6, roughness: 0.25 });
  kit.box(blade, [0.1, 0.22, 0.5], 0x3d2b1f, [0, 0, 1.05], { center: true });
  blade.visible = false;

  // giant-block demo props: stack of 60 cars
  const carStack = [];
  for (let n = 0; n < 60; n++) {
    const lay = Math.floor(n / 12), rem = n % 12;
    const p = gFront.clone().addScaledVector(gT, 7 + (rem % 3) * 4.6).addScaledVector(gN, 4.5 + Math.floor(rem / 3) * 2.3);
    const c = kit.car(scene, [p.x, lay * 1.72, p.z], style.PALETTE.cars[n % 7], gSeg.rotation.y); c.visible = false; carStack.push({ c, y: lay * 1.72, n });
  }
  // carts carrying small stones (later builders)
  const carts = [0, 1, 2].map(n => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.6, 0.5, 1.5], 0x8a6240, [0, 0.7, 0]);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.18, 10), kit.mat(0x5a3f2a)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.55, s * 0.85); g.add(w); }
    kit.box(g, [2.0, 0.12, 0.12], 0x6b4a30, [2.1, 0.9, 0.5]); kit.box(g, [2.0, 0.12, 0.12], 0x6b4a30, [2.1, 0.9, -0.5]);
    for (let q = 0; q < 4; q++) kit.box(g, [0.7, 0.5, 0.6], LIME[(q + n) % 7], [-0.8 + q * 0.5, 1.2, (q % 2 - 0.5) * 0.6]);
    const puller = kit.person(g, [3.2, 0, 0]); g.visible = false;
    return { g, n };
  });
  const pullers = [0, 1, 2, 3].map(() => kit.person(scene));
  const ropes = pullers.map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.04, 0x8a6a3a));
  const setRod = (m, a, b) => { m.position.copy(a); const d = b.clone().sub(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); };

  // esplanade tourists
  const tourists = [];
  for (let n = 0; n < 80; n++) tourists.push({ p: kit.person(scene), x0: -150 + rH() * 300, z: 6 + rH() * 26, v: (n % 2 ? 1 : -1) * (0.9 + rH() * 0.6) });

  // 6 m dimension rod + plumb line
  const dimMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.35 });
  const dimX = -72, dimP = V3(dimX, 0, zigZ(0, dimX) + 0.9);
  const dimRod = kit.rod(scene, [dimP.x, 0, dimP.z], [dimP.x, WH, dimP.z], 0.16, 0, { material: dimMat });
  const dimCaps = [0, WH].map(y => kit.box(scene, [1.6, 0.18, 0.18], 0, [dimP.x, y - 0.09, dimP.z], { material: dimMat }));
  const plumbP = wpt(0.02, 0, 0.12);
  const plumb = kit.rod(scene, [plumbP.x, 0.6, plumbP.z], [plumbP.x, WH + 0.3, plumbP.z], 0.05, 0, { material: dimMat });
  const plumbBob = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 8), dimMat); plumbBob.rotation.x = Math.PI; plumbBob.position.set(plumbP.x, 0.45, plumbP.z); scene.add(plumbBob);
  [dimRod, plumb, plumbBob, ...dimCaps].forEach(o => (o.visible = false));

  // Gus + crumb
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const crumb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), kit.mat(0xf2c14e, { flat: true })); crumb.visible = false; scene.add(crumb);

  // ---------------- labels (screen-anchored) ----------------
  const H_ = (txt, color = '#ffffff') => { const s = kit.label(scene, txt, [0, 0, 0], 1, { color }); s.visible = false; return s; };
  const L = {
    noMortar: H_('NO MORTAR · NO IRON'), slide: H_('FLAT SEAMS SLIDE', '#ff8a6b'), many: H_('MANY-SIDED JOINTS'),
    pound: H_('POUND · TEST · REPEAT'), nogap: H_('NO GAP'), t100: H_('100+ TONNES'), cars: H_('= 60 CARS'),
    zig: H_('3 ZIG-ZAG WALLS'), m400: H_('≈ 400 M LONG'), m6: H_('6 M TALL'), lean: H_('LEANS INTO THE HILL'),
    y1950: H_('1950 QUAKE'), held: H_('INCA BASE HOLDS'), still: H_('5+ CENTURIES'),
    title: H_('SACSAYHUAMÁN'), sub: H_('Cusco · Peru', '#ffe9c4'),
  };
  const huh = kit.bubble(scene, 'No crack?!', [0, 0, 0], 1); huh.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1); nextB.visible = false;

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const pend = [], hudAt = (s, t, a, b, sx, sy, frac) => pend.push([s, t, a, b, sx, sy, frac]);
  const hudNow = (s, t, a, b, sx, sy, frac) => { if (t >= a && t < b) hud(s, camera, sx, sy, frac, prog(t, a, 0.35, ease.back)); else s.visible = false; };
  const puff = (t, list) => { // list of [time, pos]
    dust.forEach((m, n) => { const e = list[n % list.length]; const k = e ? (t - e[0] - Math.floor(n / list.length) * 0.08) / 0.8 : -1;
      m.visible = k > 0 && k < 1; if (!m.visible) return; const a = n * 2.4;
      m.position.set(e[1].x + Math.cos(a) * k * 1.4, e[1].y + 0.2 + k * 0.9, e[1].z + Math.sin(a) * k * 1.4); m.scale.setScalar(0.4 + k * 1.6); m.material.opacity = 0.7 * (1 - k); });
  };

  // ---------------- timeline ----------------
  on(t => {
    dir.apply(t);
    const cp = camera.position;
    focusSun(clamp(cp.x, -200, 200), cp.z < -100 ? clamp(cp.z - 40, -560, -200) : clamp(cp.z - 30, -40, 60));
    setGolden(prog(t, T0(18) + 1.2, D(18) + 1.0));
    const qk = quake(t);

    // city life
    walkers.forEach((w, n) => { const z = -660 + ((((w.z0 + 660) + w.v * t * 1.5) % 400) + 400) % 400; w.p.position.set(w.x, VALLEY_Y + Math.abs(Math.sin(t * 8 + n)) * 0.08 + Math.max(0, H(w.x, z) - VALLEY_Y), z); w.p.visible = t < T0(1) || (t >= T0(15) && t < T0(16)); });
    cars.forEach(c => { const x = -350 + (((c.x0 + c.v * t) % 700) + 700) % 700; c.c.position.set(x, VALLEY_Y, c.z + (c.v > 0 ? 2 : -2)); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.visible = (t < T0(1) || (t >= T0(15) && t < T0(16))) && !(Math.abs(x - STREET_X) < 6) && !(Math.abs(x) < 60 && c.z > -520 && c.z < -380); });
    crew.forEach((p, n) => { p.visible = t < T0(1); p.position.y = 18 + Math.abs(Math.sin(t * 6 + n)) * 0.1 + 0.3 * bump(t, Q0) * Math.abs(Math.sin(t * 25 + n)); });
    rawStones.forEach(m => (m.visible = t < T0(1)));
    plazaPeople.forEach((p, n) => { p.position.y = VALLEY_Y + Math.abs(Math.sin(t * 6 + n * 1.7)) * 0.12 + (t > Q15[0] && t < Q15[1] ? Math.abs(Math.sin(t * 30 + n)) * 0.15 : 0); });

    // walls: wall 0's giant rises in S8; everything rises in S11
    const riseK = (k, xc) => prog(t, T0(10) + 0.05 + k * 1.15 + Math.abs(xc) / 200 * 0.9, 0.75, ease.out);
    segs.forEach(s => {
      const kk = riseK(s.k, s.xc);
      s.g.position.y = s.base - 6.6 * (1 - kk) + (qk > 0 && t > Q14[0] && t < Q14[1] ? Math.sin(t * 40 + s.xc) * 0.04 * qk : 0);
      s.g.visible = kk > 0.001 || s.hero;
    });
    plats.forEach(p => { const kk = prog(t, T0(10) + 0.05 + p.k * 1.15, 1.5, ease.out); p.m.position.y = -(p.top + 0.2) * (1 - kk); p.m.visible = kk > 0.001; });
    // hero segments: their blocks are individual; keep the giant up from S8 on
    heroBlocks.forEach(hb => {
      const kk = hb === giant ? prog(t, T0(8) + 0.25, 1.6, ease.out) : riseK(0, hb.seg.position.x + 9);
      const segK = riseK(0, hb.seg.position.x + 9);
      // segment group itself is lowered by segK; compensate for the giant so it follows its own timing
      const off = hb === giant ? 6.6 * (1 - segK) - 6.6 * (1 - kk) : 0;
      const w = t > Q14[0] && t < Q14[1] ? bump(t, Q14) : 0;
      hb.m.position.set(Math.sin(t * 31 + hb.phase) * 0.035 * w * hb.amp, off * Math.cos(LEAN) + Math.abs(Math.sin(t * 27 + hb.phase)) * 0.04 * w * hb.amp, off * Math.sin(LEAN));
      hb.m.rotation.z = Math.sin(t * 23 + hb.phase) * 0.012 * w * hb.amp;
      hb.m.visible = hb === giant ? t >= T0(8) : segK > 0.001;
    });
    if (t >= T0(8) && t < T0(9)) puff(t, [[T0(8) + 0.4, V3(gFront.x, 0, gFront.z)], [T0(8) + 0.9, gFront.clone().addScaledVector(gT, 3).setY(0)]]);

    // S1-S3 naive wall: drops in, then shakes apart
    naive.forEach(b => {
      const ta = T0(1) + 0.15 + b.n * 0.075;
      b.m.visible = t >= ta && t < T0(4);
      if (!b.m.visible) return;
      let x = b.x, y = b.y + 9 * (1 - prog(t, ta, 0.4, ease.in)), z = DZ, rx = 0, rz = 0;
      if (t > Q3[0]) {
        const k = clamp((t - Q3[0]) / 0.8);
        x += Math.sin(t * 13 + b.row * 1.7) * 0.35 * (b.row + 1) * k * (b.row % 2 ? 1 : -1);
        const tf = Q3[0] + 0.9 + b.fall * 1.8 - b.row * 0.25;
        if (b.row > 0 && t > tf) {
          const u = Math.min(t - tf, 1.4), g = 9.8 * u * u / 2;
          y = Math.max(0.7, y - g); z += u * 2.6 * (b.fall < 0.5 ? 1 : -1); x += u * 1.5 * b.dirS; rx = u * 2.2 * (b.fall < 0.5 ? 1 : -1); rz = u * 0.8 * b.dirS;
        }
      }
      b.m.position.set(x, y, z); b.m.rotation.set(rx, 0, rz);
    });
    if (t >= T0(1) && t < T0(4)) puff(t, [[T0(1) + 0.6, V3(-6, 0, DZ + 1)], [T0(1) + 1.6, V3(7, 0, DZ + 1)], [Q3[0] + 1.5, V3(-3, 0, DZ + 2.5)], [Q3[0] + 2.4, V3(5, 0, DZ + 2.5)]]);

    // S4-S7 jigsaw wall
    jig.visible = t >= T0(4) && t < T0(8) + 0.4;
    jigB.forEach(o => {
      if (!jig.visible) return;
      if (o === sock) return;
      const ta = T0(4) - 0.05 + o.ord * (D(4) * 0.2);
      const k = prog(t, ta, 0.55, ease.out);
      o.m.visible = t >= ta;
      o.m.position.set((1 - k) * (o.cu - 12) * 0.3, (1 - k) * 5, (1 - k) * 3.5);
      o.m.rotation.set((1 - k) * 1.2, 0, (1 - k) * (o.n % 2 ? 0.8 : -0.8));
    });
    if (jig.visible) {
      // socket block: flies in late (S4), hovers misfit (S5), down to staging for pounding (S6), seats (end S6)
      const m = sock.m; m.visible = t >= T0(4) + D(4) * 0.7;
      const toLocal = p => jigIn.worldToLocal(p.clone()).sub(V3(0, 0, 0));
      let pos = V3(0, 0, 0), rot = [0, 0, 0];
      const hover = V3(0.35, 0.9, 0.5);
      const stgL = jigIn.worldToLocal(STG.clone().setY(0.75)).sub(V3(sock.cu, sock.cv, 0));
      if (t < T0(5)) { const k = prog(t, T0(4) + D(4) * 0.7, 0.6, ease.out); pos = hover.clone().add(V3(0, 6 * (1 - k), 3 * (1 - k))); rot = [0, 0, 0.12]; }
      else if (t < T0(6)) { pos = hover.clone().add(V3(0, Math.sin(t * 5) * 0.12, 0)); rot = [0, 0, 0.12 + Math.sin(t * 3) * 0.04]; }
      else {
        const u = t - T0(6);
        if (u < 0.8) { const k = ease.inOut(u / 0.8); pos = hover.clone().lerp(stgL, k); pos.y += Math.sin(k * Math.PI) * 1.5; rot = [0, 0, lerp(0.12, 0.6, k)]; }
        else if (u < 2.6) { pos = stgL.clone(); rot = [0, 0, 0.6]; pos.y += Math.abs(Math.sin(u * 22)) * 0.03; }
        else { const k = ease.inOut(clamp((u - 2.6) / 1.2)); pos = stgL.clone().lerp(V3(0, 0, 0), k); pos.y += Math.sin(k * Math.PI) * 2.2; rot = [0, 0, lerp(0.6, 0, k)]; }
      }
      m.position.copy(pos); m.rotation.set(...rot);
      const misfit = t >= T0(5) && t < T0(6) + 3.4;
      m.material.color.set(misfit ? 0xe8806a : LIME[sock.n % LIME.length]);
      m.material.emissive.set(t >= T0(6) + 3.75 && t < T0(6) + 4.3 ? 0x3c6a2a : 0x000000);
    }
    // workers: carry (S1), pound (S6)
    workers.forEach((w, n) => {
      const ang = n * Math.PI / 2 + 0.6;
      let p, hy = 1.2;
      if (t < T0(4)) { p = V3(-12 + n * 8 + Math.sin(t * 1.3 + n) * 1.5, 0, DZ + 4 + (n % 2) * 2); }
      else { p = STG.clone().add(V3(Math.cos(ang) * 1.9, 0, Math.sin(ang) * 1.6)); const u = t - T0(6) - 0.8; if (u > 0 && u < 1.9) hy = 1.0 + Math.abs(Math.sin(u * 9 + n)) * 0.9; }
      w.position.set(p.x, Math.abs(Math.sin(t * 7 + n)) * 0.05, p.z); w.lookAt(STG.x, 0, STG.z);
      w.visible = t >= T0(1) && t < T0(8);
      const hm = hammer[n]; hm.visible = w.visible && t >= T0(5);
      hm.position.set(lerp(p.x, STG.x, 0.38), hy, lerp(p.z, STG.z, 0.38));
    });
    if (t >= T0(6) && t < T0(7)) puff(t, [[T0(6) + 1.0, STG.clone().setY(0.9)], [T0(6) + 1.5, STG.clone().setY(1.0)], [T0(6) + 2.0, STG.clone().setY(0.9)]]);
    if (!(t >= T0(1) && t < T0(4)) && !(t >= T0(6) && t < T0(7)) && !(t >= T0(8) && t < T0(9))) dust.forEach(m => (m.visible = false));
    // S7 blade: slides toward the seam and stops dead
    blade.visible = t >= T0(7) && t < T0(8);
    if (blade.visible) {
      const u = t - T0(7), k = ease.out(clamp(u / 1.3)), bounce = u > 1.3 ? Math.max(0, Math.sin((u - 1.3) * 9) * 0.12 * Math.exp(-(u - 1.3) * 2)) : 0;
      const tryAgain = u > 2.0 ? Math.sin((u - 2.0) * 6) * 0.08 : 0;
      blade.position.copy(seamW).add(V3(0, 0.25 + tryAgain * 0.5, 0.02 + 1.6 * (1 - k) + bounce + Math.abs(tryAgain)));
      blade.rotation.set(-0.15, 0, 0);
    }
    // S9 cars stack beside the giant
    carStack.forEach(c => { const ta = T0(9) + 0.35 + c.n * 0.045; c.c.visible = t >= ta && t < T0(10); if (c.c.visible) c.c.position.y = c.y + 18 * (1 - prog(t, ta, 0.3, ease.in)); });
    // S12 dimension rod, S14 plumb line
    [dimRod, ...dimCaps].forEach(o => (o.visible = t >= t6 - 0.2 && t < T0(13)));
    [plumb, plumbBob].forEach(o => (o.visible = t >= T0(14) + 0.2 && t < T0(15)));
    // S15 church: tower cracks and falls, Inca base stays put
    const shakeC = t > Q15[0] && t < Q15[1] ? bump(t, Q15) : 0;
    nave.position.set(Math.sin(t * 37) * 0.12 * shakeC, 0, Math.sin(t * 29) * 0.08 * shakeC);
    cracks.forEach((c, n) => (c.visible = t >= Q15[0] + 0.4 + n * 0.12 && t < T0(16)));
    const fall = prog(t, Q15[0] + 1.0, 1.4, ease.in);
    towers[0].rotation.set(fall * 0.5, 0, fall * 1.1); towers[0].position.set(-13 - fall * 3, 13.2 - fall * 9, 6 + fall * 4);
    towers[0].visible = fall < 0.98;
    rubble.forEach(rb => { const k = clamp((t - (Q15[0] + 2.2 + rb.s * 0.4)) / 0.8); rb.m.visible = k > 0 && t < T0(16);
      if (rb.m.visible) { rb.m.position.set(CH.x - 18 + Math.cos(rb.a) * rb.d * 0.6 - 2, VALLEY_Y + 0.4 + Math.max(0, rb.v * k - 4.9 * k * k * 2) , CH.z + 8 + Math.abs(Math.sin(rb.a)) * rb.d * k); rb.m.rotation.set(k * 3 + rb.a, k * 2, 0); } });
    // S16 carts + pullers
    carts.forEach(c => { const u = t - T0(16) + c.n * 1.7; c.g.visible = t >= T0(16) - 0.05 && t < T0(17);
      const p = gFront.clone().addScaledVector(gT, -26 + u * 4.2).addScaledVector(gN, 9 + c.n * 0.6); c.g.position.set(p.x, Math.abs(Math.sin(u * 9)) * 0.04, p.z); c.g.rotation.y = gSeg.rotation.y; });
    pullers.forEach((p, n) => {
      const on16 = t >= T0(16) - 0.05 && t < T0(17); p.visible = on16; ropes[n].visible = on16; if (!on16) return;
      const tug = Math.sin(t * 5 + n) * 0.2;
      const pos = gFront.clone().addScaledVector(gT, -1.2 + n * 1.4).addScaledVector(gN, 6.5 + (n % 2) * 1.2 + tug);
      p.position.set(pos.x, 0, pos.z); p.rotation.set(-0.35 - tug * 0.3, 0, 0); p.lookAt(gFront.x, 0, gFront.z); p.rotateX(-0.3);
      setRod(ropes[n], V3(pos.x, 1.05, pos.z), gFront.clone().addScaledVector(gT, -1.2 + n * 1.4).setY(1.6 + n * 0.3).addScaledVector(gN, 0.3));
    });
    // tourists on the esplanade (from S16 on)
    tourists.forEach((tp, n) => { const x = -150 + ((((tp.x0 + 150) + tp.v * t * 1.4) % 300) + 300) % 300; tp.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.07, Math.max(tp.z, zigZ(0, x) + 3)); tp.p.rotation.y = tp.v > 0 ? 0 : Math.PI; tp.p.visible = t >= T0(17) + 0.1 && t < T0(20); });

    // Gus: S17 crumb gag on the giant's top seam; lands on top for S19-S20
    let gOn = false;
    const gs = seamTop.clone().addScaledVector(gT, -0.45);
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const k = prog(t, T0(17), 0.9, ease.out), u = t - T0(17);
      gus.position.set(gs.x + lerp(-9, 0, k), gs.y + lerp(7, 0, k), gs.z + lerp(8, 0, k)); gus.userData.flap(t, k < 0.98);
      gus.rotation.set(0, gSeg.rotation.y - 0.3, 0);       // beak toward the seam
      const peck = u > 1.0 && u < 2.6 ? Math.max(0, Math.sin((u - 1.0) * 9)) : 0;
      gus.rotation.z = -peck * 0.55;
      crumb.visible = u < 3.15;
      const beak = V3(0.98, 1.17 - peck * 0.35, 0).applyEuler(gus.rotation).add(gus.position);
      if (u < 1.0) crumb.position.copy(beak); else if (u < 2.9) crumb.position.set(seamTop.x, seamTop.y + 0.12 + peck * 0.05, seamTop.z); else crumb.position.copy(beak);
    } else crumb.visible = false;
    if (t >= T0(19) + 1.2) {
      gOn = true; const k = prog(t, T0(19) + 1.2, 1.3, ease.out);
      gus.position.set(gTop.x + lerp(-10, 0, k), gTop.y + lerp(9, 0, k), gTop.z + lerp(7, 0, k));
      gus.rotation.set(0, gSeg.rotation.y - 0.5 + Math.sin(t * 3.1) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98 || (t > T0(20) && Math.sin(t * 6) > -0.3));
      if (k > 0.98) gus.position.y += Math.abs(Math.sin(t * 5)) * 0.12;
      gus.scale.setScalar(1.15);
    } else gus.scale.setScalar(1.0);
    gus.visible = gOn;

    // labels
    hudAt(L.noMortar, t, T0(0) + 2.6, T0(1), 0, 0.72, 0.075);
    hudAt(L.slide, t, T0(3) + 0.6, T0(4), 0, 0.72, 0.08);
    hudAt(L.many, t, T0(4) + 1.5, T0(5), 0, 0.72, 0.08);
    hudAt(L.pound, t, T0(6) + 0.6, T0(7), 0, 0.72, 0.075);
    hudAt(L.nogap, t, T0(7) + 1.4, T0(8), 0, 0.72, 0.1);
    hudAt(L.t100, t, tHundred - 0.1, T0(10), 0, 0.72, 0.09);
    hudAt(L.cars, t, tSixty - 0.1, T0(10), 0, -0.62, 0.09);
    hudAt(L.zig, t, T0(11) + 1.6, T0(12), 0, 0.72, 0.085);
    hudAt(L.m400, t, t400 - 0.1, T0(13), 0, 0.72, 0.09);
    hudAt(L.m6, t, t6 - 0.1, T0(13), 0, -0.62, 0.09);
    hudAt(L.lean, t, T0(14) + 0.5, T0(15), 0, 0.72, 0.075);
    hudAt(L.y1950, t, t1950 - 0.1, T0(16), 0, 0.72, 0.09);
    hudAt(L.held, t, Q15[0] + 2.6, T0(16), 0, -0.62, 0.08);
    hudAt(L.still, t, T0(18) + 0.9, T0(19), 0, 0.72, 0.09);
    hudAt(L.title, t, T0(19) + 0.5, T0(20), 0, 0.74, 0.1);
    hudAt(L.sub, t, T0(19) + 1.0, T0(20), 0, 0.56, 0.065);
    dir.apply(t); for (const a of pend.splice(0)) hudNow(...a);
    // Gus bubbles (screen-anchored next to his head, kept out of the caption band)
    if (t >= T0(17) + 2.0 && t < T0(17) + 3.1) { const hp = gus.localToWorld(V3(0.7, 1.4, 0)).project(camera); hud(huh, camera, clamp(hp.x + 0.05, -0.75, 0.45), Math.max(0.3, hp.y + 0.12), 0.1, prog(t, T0(17) + 2.0, 0.35, ease.back)); } else huh.visible = false;
    if (t >= T0(20) + 0.5) { const hp = gus.localToWorld(V3(0.7, 1.4, 0)).project(camera); hud(nextB, camera, clamp(hp.x + 0.08, -0.75, 0.5), clamp(hp.y + 0.1, 0.3, 0.75), 0.1, prog(t, T0(20) + 0.5, 0.35, ease.back)); } else nextB.visible = false;
  });

  // ---------------- camera ----------------
  const P = (x, y, z) => [x, y, z];
  // S0 hook: skim the Cusco street rooftops, then up the slope to the empty hilltop
  dir.add({ t0: 0, path: (u) => {
    const z = lerp(-600, -104, u), x = STREET_X + Math.sin(u * 5) * 1.5;
    const lift = 11 * sm((u - 0.3) / 0.35) + 14 * sm((u - 0.7) / 0.3);
    const y = Math.max(VALLEY_Y + 12.5, H(x, z) + 11) + lift, za = z + 45;
    const lA = V3(STREET_X + 4, Math.max(VALLEY_Y + 6, H(STREET_X, za) + 3), za), lB = V3(CREW.x, 19, CREW.z);
    const look = lA.lerp(lB, sm((u - 0.5) / 0.42));
    return { pos: [x, y, z], look: look.toArray() };
  } });
  // S1 naive wall drops in
  dir.add({ t0: T0(1), from: { pos: P(26, 7.5, 76), look: P(2, 2.6, DZ) }, to: { pos: P(11, 4.2, 67), look: P(-3, 2.6, DZ) }, push: 0, drift: 0.2 });
  // S2-S3 the quake
  dir.add({ t0: T0(2), from: { pos: P(-24, 5, 69), look: P(-2, 2.4, DZ) }, to: { pos: P(-9, 3.2, 64), look: P(3, 2.0, DZ) }, push: 0, drift: 0.15 });
  // S4 jigsaw wall assembles
  dir.add({ t0: T0(4), orbit: { center: [0, 2.4, DZ], radius: 14, radius2: 10.5, height: 4.5, height2: 2.8, a0: 0.8, a1: -0.5, lookY: 0 }, push: 0, drift: 0 });
  // S5-S6 misfit, pound, seat (orbit between the socket and the staging spot)
  dir.add({ t0: T0(5), orbit: { center: [sockW.x + 2.5, 1.6, DZ + 4.5], radius: 11, radius2: 7.5, height: 5.5, height2: 2.6, a0: -0.95, a1: 0.95, lookY: 0.4 }, push: 0, drift: 0 });
  // S7 macro along the seam
  dir.add({ t0: T0(7), path: (u) => { const k = ease.cruise(u), s = lerp(5.0, 0.9, k); return { pos: [seamW.x + s, seamW.y + lerp(2.0, 0.4, k), seamW.z + lerp(3.8, 1.5, k)], look: [seamW.x - 0.1, seamW.y + 0.1, seamW.z + 0.5] }; } });
  // S8 the giant rises out of the ground (low orbit, close)
  dir.add({ t0: T0(8), path: (u) => { const k = ease.cruise(u), a = lerp(-1.0, 0.25, k), r = lerp(13, 9, k);
    const c = gFront.clone().addScaledVector(gT, 0.5);
    const pos = c.clone().addScaledVector(gN, Math.cos(a) * r).addScaledVector(gT, Math.sin(a) * r).setY(lerp(1.2, 2.6, k));
    return { pos: pos.toArray(), look: [c.x, lerp(1.8, 3.6, k), c.z] }; } });
  // S9 cars stack beside it
  dir.add({ t0: T0(9), path: (u) => { const k = ease.cruise(u);
    const pos = gFront.clone().addScaledVector(gN, lerp(26, 21, k)).addScaledVector(gT, lerp(-9, 1, k)).setY(lerp(5, 7.5, k));
    const look = gFront.clone().addScaledVector(gT, lerp(7, 9, k)).addScaledVector(gN, 4).setY(lerp(3.5, 4.5, k)); return { pos: pos.toArray(), look: look.toArray() }; } });
  // S10-S11 the zig-zag walls rise: sweep sideways along them, low
  dir.add({ t0: T0(10), path: (u) => { const k = ease.cruise(u), x = lerp(46, -64, k); return { pos: [x, lerp(5, 13, k), lerp(16, 24, k)], look: [x - 22, lerp(4, 8, k), -12] }; } });
  // S12 race along the zig-zag
  dir.add({ t0: T0(12), path: (u) => { const x = lerp(-150, -58, ease.cruise(u)); return { pos: [x, 7 + u * 2, 22 - u * 3], look: [x + 42, 4, -9] }; } });
  // S13-S14 low skim along wall 0 to the leaning corner, then the quake
  dir.add({ t0: T0(13), path: (u, t) => { const k = ease.cruise(u); const x = lerp(-50, -7, k), z = zigZ(0, x) + lerp(7, 4.6, k);
    return { pos: [x, 2.3 + Math.sin(u * 3) * 0.3, z], look: [x + 13, 2.6, zigZ(0, x + 13) - 0.5] }; } });
  // S15 the church in Cusco
  dir.add({ t0: T0(15), from: { pos: P(CH.x - 36, VALLEY_Y + 4, CH.z + 52), look: P(CH.x - 8, VALLEY_Y + 9, CH.z + 4) }, to: { pos: P(CH.x - 20, VALLEY_Y + 3.2, CH.z + 30), look: P(CH.x - 9, VALLEY_Y + 6.5, CH.z + 5) }, push: 0, drift: 0.2 });
  // S16 carts roll past, the giant stays
  dir.add({ t0: T0(16), path: (u) => { const k = ease.cruise(u);
    const pos = gFront.clone().addScaledVector(gT, lerp(-30, -2, k)).addScaledVector(gN, lerp(19, 14, k)).setY(lerp(2.6, 4.0, k));
    const look = gFront.clone().addScaledVector(gT, lerp(-8, 4, k)).addScaledVector(gN, 3).setY(2.8); return { pos: pos.toArray(), look: look.toArray() }; } });
  // S17 Gus vs the seam
  dir.add({ t0: T0(17), path: (u) => { const a = lerp(-0.75, 0.35, ease.cruise(u)), r = lerp(5.2, 3.6, u);
    const c = seamTop.clone(), dirv = gN.clone().multiplyScalar(Math.cos(a)).addScaledVector(gT, Math.sin(a));
    const pos = c.clone().addScaledVector(dirv, r).setY(c.y + lerp(1.9, 1.2, u)); return { pos: pos.toArray(), look: [c.x, c.y + 0.35, c.z] }; } });
  // S18 tourists along the walls, sun going down
  dir.add({ t0: T0(18), path: (u) => { const k = ease.cruise(u), x = lerp(78, 30, k); return { pos: [x, 2.6 + u, zigZ(0, x) + 11 - u * 2], look: [x - 24, 3.2, zigZ(0, x - 24) - 2] }; } });
  // S19 golden-hour hero rise over the three walls
  dir.add({ t0: T0(19), from: { pos: P(-34, 5, 24), look: P(-8, 7, -10) }, to: { pos: P(-78, 30, 64), look: P(2, 9, -16) }, ease: ease.linear, push: 0, drift: 0.3 });
  // S20 push in on Gus on top of the giant (Gus above the caption band)
  dir.add({ t0: T0(20), path: (u) => {
    const k = u, d = lerp(7.4, 3.8, k), side = lerp(-4.2, 1.4, k), drop = lerp(2.3, 0.9, k);
    const g = gTop.clone().setY(gTop.y + 0.9);
    const pos = g.clone().addScaledVector(gN, d).addScaledVector(gT, side).setY(g.y - drop);
    const hd = Math.hypot(d, side), elev = Math.atan2(drop, hd), lookY = pos.y + hd * Math.tan(elev - 0.19);
    return { pos: pos.toArray(), look: [g.x, lookY, g.z] }; } });

  dir.punch([T0(2), T0(5), tHundred, tSixty, T0(10), t400, T0(13), t1950, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 2.6, T0(3) + 0.6, T0(4) + 1.5, T0(6) + 0.6, T0(7) + 1.4, tHundred, tSixty, T0(11) + 1.6, t400, t6, T0(14) + 0.5, t1950, T0(17) + 2.0, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 1.7, type: 'thud' }, { t: Q3[0] + 1.4, type: 'thud' }, { t: T0(6) + 4.0, type: 'ding' }, { t: T0(7) + 1.3, type: 'ding' }, { t: Q15[0] + 2.3, type: 'thud' }, { t: T0(11) + 1.0, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity check (logged to the console) ----------------
  const probs = [];
  const insideWalls = (p, t) => {
    if (t < T0(10) + 0.5 || Math.abs(p.x) > 226 || p.z < -60) return false;
    for (let k = 2; k >= 0; k--) if (p.z < zigZ(k, clamp(p.x, -198, 198)) + 0.6 && p.y < WH * (k + 1) + 0.6) return true;
    return false;
  };
  for (let t = 0; t < DUR; t += 0.1) {
    dir.apply(t); const p = camera.position;
    if (p.y < H(p.x, p.z) + 1.0) probs.push(`${t.toFixed(1)} ground`);
    if (insideWalls(p, t)) probs.push(`${t.toFixed(1)} wall`);
    if (boxes.some(b => p.x > b[0] && p.x < b[2] && p.z > b[1] && p.z < b[3] && p.y < b[4])) probs.push(`${t.toFixed(1)} house`);
    if (t >= T0(8) && Math.abs(p.clone().sub(gFront).dot(gT) - 2.7) < 4 && p.clone().sub(gFront).dot(gN) < 0.8 && p.y < 7) probs.push(`${t.toFixed(1)} giant`);
  }
  if (probs.length) console.error('CAMERA: ' + probs.slice(0, 40).join(', '));
  console.error(`sacsayhuaman: ${segs.length} wall legs, ${heroBlocks.length} hero blocks, ${houses.walls.length} houses, ${trunks.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

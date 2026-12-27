// The Iron Bridge, Coalbrookdale (1779) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The Severn flows along +Z; the bridge spans X between banks at x = ±15.3.
import { HALF, SPRING, DECK, RIB_Z, ARC_R, bankGeo, bankY, halfArc, arcPoint, stoneHalfGeo, trow, chopRect, cottage, bandGuard, hud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, i, def) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : (def ?? T0(i) + 0.3); };

  // ---------------- world: river, gorge, town ----------------
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const chopG = new THREE.Group(); scene.add(chopG);
  const chop = chopRect(chopG, 0x6a9fb5, 32, 220, 32, 110); chop.material.transparent = true;
  kit.box(scene, [33, 0.2, 900], 0x9a7a52, [0, -6.2, 0]);                     // riverbed (seen in the x-ray beat)
  const bankMat = kit.mat(0x8fbf6a, { unique: true });
  const banks = [-1, 1].map(side => { const g = new THREE.Group(); scene.add(g); const m = new THREE.Mesh(bankGeo(side), bankMat); m.castShadow = m.receiveShadow = true; g.add(m); return g; });
  const bankOf = x => banks[x < 0 ? 0 : 1];
  // towpath gravel + riverside streets
  for (const side of [-1, 1]) {
    kit.box(bankOf(side), [5, 0.1, 900], 0xcdbb98, [side * 18.5, 0.6, 0]);
    kit.box(bankOf(side), [6, 0.1, 900], 0xbfb29c, [side * 40, DECK, 0]);
    kit.box(bankOf(side), [24, 0.1, 7.6], 0xbfb29c, [side * 26, DECK, 0]);     // approach road
  }
  // stone abutments
  const stone = 0xb89c7c;
  for (const side of [-1, 1]) {
    kit.box(bankOf(side), [18.7, DECK + 5.7, 9.5], stone, [side * 24.65, -6, 0]);
    kit.box(bankOf(side), [18.7, 0.5, 9.9], 0xa58a6c, [side * 24.65, DECK - 0.5, 0]);
  }
  // trees on slopes (dense, for close parallax)
  const rT = rng(17);
  for (let n = 0; n < 520; n++) {
    const side = rT() < 0.5 ? -1 : 1, z = -330 + rT() * 660;
    const band = rT();
    const u = band < 0.45 ? 21.5 + rT() * 11 : 66 + rT() * 90;
    if (Math.abs(z) < 7 && u < 36) continue;
    kit.tree(bankOf(side), [side * u, bankY(u) - 0.2, z], 1.6 + rT() * 2.2);
  }
  for (let n = 0; n < 90; n++) { const u = 21 + rT() * 10, z = 40 + rT() * 200; kit.tree(banks[0], [-u, bankY(u) - 0.2, z], 1.8 + rT() * 2); }   // hook stretch
  // Ironbridge town: cottages on the benches and upper slopes
  const rC = rng(29), walls = [0xe9dcc4, 0xd9b48f, 0xc98e6a, 0xf0e6d2, 0xb7745a], roofs = [0x6b4a3a, 0x5a5f66, 0x7d4a36];
  for (let n = 0; n < 150; n++) {
    const side = rC() < 0.55 ? -1 : 1, z = -260 + rC() * 520;
    const u = rC() < 0.7 ? 45 + rC() * 16 : 70 + rC() * 40;
    if (Math.abs(z) < 12 && u < 62) continue;
    if (side < 0 && Math.abs(z + 110) < 26 && u < 64) continue;                 // keep the ironworks yard clear
    if (side < 0 && Math.abs(z - 40) < 16 && u < 62) continue;                  // keep the joint yard clear
    cottage(kit, bankOf(side), [side * u, bankY(u) - 0.2, z], 6 + rC() * 4, 5 + rC() * 2, 4 + rC() * 3, walls[n % 5], roofs[n % 3], rC() < 0.5 ? 0 : Math.PI / 2);
  }
  // townsfolk on the riverside street
  const folk = [];
  for (let n = 0; n < 40; n++) { const side = n % 2 ? 1 : -1; const p = kit.person(bankOf(side), [side * (38.5 + (n % 3)), DECK, 0]); folk.push({ p, side, z0: -160 + n * 8, v: (n % 3 ? 1 : -1) * (1.1 + (n % 4) * 0.25) }); }

  // ---------------- Severn trows ----------------
  const trows = [];
  [[-9.5, 5.5, 0], [6, -4.5, 90], [3.5, 4.2, 200], [9, -5, 320], [-2.5, -5, 420], [7.5, -4, 260]].forEach(([x, v, ph], n) => {
    const g = trow(kit, scene, [0xc9a77a, 0xb5684a, 0xd8c39a][n % 3]); trows.push({ g, x, v, ph });
  });
  const jam = trow(kit, scene, 0xb5684a); jam.visible = false;
  const jamBubble = kit.bubble(scene, 'Stuck!', [0, 0, 0], 2.6); jamBubble.visible = false;

  // ---------------- naive stone viaduct ----------------
  const stoneHalves = [-1, 1].map(side => {
    const piv = new THREE.Group(); piv.position.set(side * 31, 12, 0); scene.add(piv);
    const m = new THREE.Mesh(stoneHalfGeo(side), kit.mat(0xc2a888)); m.castShadow = m.receiveShadow = true; m.position.set(-side * 31, -12, 0); piv.add(m);
    kit.box(piv, [31, 0.9, 8.6], 0xa58a6c, [-side * 15.5, 0, 0]);
    piv.visible = false; return piv;
  });
  const foam = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.35, 6, 24), kit.mat(0xf4f8fa)); foam.rotation.x = Math.PI / 2; foam.visible = false; scene.add(foam);

  // ---------------- the iron bridge ----------------
  const ironMat = kit.mat(0x6e3a2c, { unique: true, roughness: 0.55, metalness: 0.35 });
  const bridge = new THREE.Group(); scene.add(bridge);
  const parts = [];                     // every casting, for the exploded beat
  const addPart = (parent, mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); parts.push({ m: mesh, home: mesh.position.clone(), rot: mesh.rotation.clone() }); return mesh; };
  const halfRibs = [];                  // groups raised during erection
  RIB_Z.forEach((z, ri) => [-1, 1].forEach(side => {
    const g = new THREE.Group(); bridge.add(g);
    ARC_R.forEach((r, k) => { const m = new THREE.Mesh(halfArc(r, k === 0 ? 0.24 : 0.17, side), ironMat); m.position.z = z; addPart(g, m); });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 5, 28), ironMat); ring.position.set(side * 11.5, 15.05, z); addPart(g, ring);
    for (const ux of [9, 14.5]) { const y0 = SPRING + Math.sqrt(16.5 ** 2 - ux * ux); const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, DECK - 0.3 - y0, 0.28), ironMat); m.position.set(side * ux, (y0 + DECK - 0.3) / 2, z); addPart(g, m); }
    halfRibs.push({ g, side, ri });
  }));
  // cross ties between ribs
  const ties = new THREE.Group(); bridge.add(ties);
  for (const a of [0.35, 0.8, 1.2, Math.PI / 2, Math.PI - 1.2, Math.PI - 0.8, Math.PI - 0.35]) {
    const [x, y] = arcPoint(15.3, a); const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 6.6), ironMat); m.position.set(x, y, 0); addPart(ties, m);
  }
  // deck plates + railings
  const top = new THREE.Group(); bridge.add(top);
  for (let x = -16; x < 16; x += 4) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.3, 7.4), ironMat); m.position.set(x + 2, DECK - 0.15, 0); addPart(top, m); }
  const roadMat = kit.mat(0x9d927f);
  const road = kit.box(top, [32, 0.08, 7.0], 0, [0, DECK, 0], { material: roadMat });
  const railPosts = [];
  for (const zz of [-3.6, 3.6]) {
    for (let x = -16; x <= 16.01; x += 1.6) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), ironMat); m.position.set(x, DECK + 0.65, zz); addPart(top, m); railPosts.push(m); }
    for (const y of [DECK + 1.25, DECK + 0.4]) { const m = new THREE.Mesh(new THREE.BoxGeometry(32.2, 0.1, 0.1), ironMat); m.position.set(0, y, zz); addPart(top, m); }
  }
  // the wedge Gus fights with (on a rail post near midspan, river side z = +3.6)
  const wedgePost = railPosts.find(p => p.position.z > 0 && Math.abs(p.position.x - 1.6) < 0.1);
  const wedgeShape = new THREE.Shape(); wedgeShape.moveTo(-0.05, 0); wedgeShape.lineTo(0.05, 0); wedgeShape.lineTo(0.14, 0.62); wedgeShape.lineTo(-0.14, 0.62); wedgeShape.lineTo(-0.05, 0);
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: 0.12, bevelEnabled: false }); wedgeGeo.translate(0, 0, -0.06);
  const gusWedge = new THREE.Mesh(wedgeGeo, ironMat); gusWedge.position.set(wedgePost.position.x, DECK + 1.1, 3.6); gusWedge.castShadow = true; gusWedge.scale.set(1.5, 1.4, 1.5); top.add(gusWedge);
  kit.box(top, [0.34, 0.2, 0.3], 0x6e3a2c, [wedgePost.position.x, DECK + 1.2, 3.6], { material: ironMat });
  const deckFolk = [];
  for (let n = 0; n < 10; n++) deckFolk.push({ p: kit.person(top, [0, DECK, (n % 2 ? 1.6 : -1.6)]), x0: n * 7, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.2) });

  // ghost arc (design sketch) + span dimension
  const ghostMat = kit.mat(0xffd27a, { unique: true, emissive: 0xffb43a, emissiveIntensity: 0.9 });
  const ghost = [];
  for (let n = 0; n < 40; n++) { const a0 = Math.PI - Math.PI * n / 40, a1 = Math.PI - Math.PI * (n + 0.8) / 40; const [x0, y0] = arcPoint(15.3, a0), [x1, y1] = arcPoint(15.3, a1); ghost.push(kit.rod(scene, [x0, y0, 0], [x1, y1, 0], 0.35, 0, { material: ghostMat })); }
  const dimL = kit.rod(scene, [0, 1.6, 4.5], [-15.3, 1.6, 4.5], 0.22, 0, { material: ghostMat }), dimR = kit.rod(scene, [0, 1.6, 4.5], [15.3, 1.6, 4.5], 0.22, 0, { material: ghostMat });
  [...ghost, dimL, dimR].forEach(o => (o.visible = false));

  // ---------------- ironworks up the valley (Coalbrookdale) ----------------
  const IX = -50, IZ = -110, IY = DECK;
  const works = new THREE.Group(); works.position.set(IX, IY, IZ); banks[0].add(works);
  kit.box(works, [10, 13, 10], 0x9a8470, [0, 0, -6]);                                    // blast furnace
  kit.box(works, [7, 3, 7], 0x8a7462, [0, 13, -6]);
  const chimney = kit.box(works, [3, 8, 3], 0x6a5a4c, [0, 16, -6]);
  const mouth = kit.box(works, [3, 2.6, 0.6], 0xff8a2b, [0, 0.4, -0.9], { unique: true, emissive: 0xff6a00, emissiveIntensity: 1.6 });
  kit.box(works, [16, 0.4, 14], 0x4b3d33, [0, 0, 7]);                                    // casting floor (sand)
  for (const x of [-8, 8]) for (const z of [0.5]) kit.box(works, [0.5, 6, 0.5], 0x6a5a4c, [x, 0, z]);
  const shedRoof = kit.box(works, [17, 0.4, 15], 0x5a5f66, [0, 7.5, 7]); shedRoof.visible = false;
  const glowMat = kit.mat(0xffa040, { unique: true, emissive: 0xff7a10, emissiveIntensity: 2 });
  const channel = kit.box(works, [0.6, 0.15, 8], 0, [0, 0.4, 2.8], { material: glowMat });
  const mould = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.28, 5, 24, Math.PI / 2), glowMat); mould.rotation.x = -Math.PI / 2; mould.position.set(-3.5, 0.45, 7.2); works.add(mould);
  const mould2 = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.28, 5, 24, Math.PI / 2), glowMat); mould2.rotation.x = -Math.PI / 2; mould2.rotation.z = Math.PI / 2; mould2.position.set(3.5, 0.45, 7.2); works.add(mould2);
  const pour = kit.rod(works, [0, 1.4, -0.6], [0, 0.45, 0.4], 0.18, 0, { material: glowMat });
  const darby = kit.person(works, [3.4, 0.4, 2.6], 1.1);
  kit.box(darby, [0.5, 0.45, 0.5], 0x111111, [0, 1.68, 0]); kit.box(darby, [0.75, 0.05, 0.75], 0x111111, [0, 1.66, 0]);
  const workers = [kit.person(works, [-3, 0.4, 2], 1), kit.person(works, [-1.4, 0.4, 4.6], 1), kit.person(works, [5.5, 0.4, 9], 1)];
  for (let n = 0; n < 14; n++) kit.box(works, [2.6, 0.35, 0.5], 0x4a2a20, [-6.5 + (n % 2) * 0.2, 0.2 + n * 0.36, 10 + (n % 3) * 0.1]);
  for (let n = 0; n < 10; n++) kit.box(works, [0.5, 0.4, 3], 0x4a2a20, [5.5 + (n % 2) * 0.1, 0.2 + n * 0.42, 11]);
  const carriers = []; for (let n = 0; n < 6; n++) { const p = kit.person(works, [0, 0.4, 0], 1); const b = kit.box(p, [0.5, 0.25, 2.2], 0x4a2a20, [0.35, 1.0, 0]); carriers.push({ p, ph: n / 6 }); }
  const sparks = [], rS = rng(9), sparkMat = kit.mat(0xffd060, { unique: true, emissive: 0xffa020, emissiveIntensity: 2.5 });
  for (let n = 0; n < 40; n++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), sparkMat); works.add(s); sparks.push({ s, vx: (rS() - 0.5) * 4, vy: 2 + rS() * 4, vz: 1 + rS() * 3, ph: rS() }); }
  const smoke = [], smokeMat = kit.mat(0x9a9a9a, { unique: true, transparent: true, opacity: 0.6 });
  for (let n = 0; n < 14; n++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), smokeMat); works.add(s); smoke.push({ s, ph: n / 14 }); }

  // ---------------- joint yard (carpentry joints in iron, shown big) ----------------
  const JX = -48, JY = DECK, JZ = 40;
  const yard = new THREE.Group(); yard.position.set(JX, JY, JZ); banks[0].add(yard);
  kit.box(yard, [16, 0.2, 12], 0x8b7a62, [0, 0, 0]);
  for (const x of [-2.3, 2.3]) kit.box(yard, [0.9, 2.4, 1.6], 0x7a5a40, [x, 0.2, 0]);   // trestles
  const jm = ironMat;
  const beamA = new THREE.Group(); beamA.position.set(0, 2.6 + 0.35, 0); yard.add(beamA);   // beam centre line y = 2.95 (local)
  const bx = (g, [w, h, d], [x, y, z], m = jm) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  bx(beamA, [2.1, 0.7, 0.8], [-1.45, 0, 0]); bx(beamA, [2.1, 0.7, 0.8], [1.45, 0, 0]);
  bx(beamA, [0.8, 0.7, 0.22], [0, 0, 0.29]); bx(beamA, [0.8, 0.7, 0.22], [0, 0, -0.29]);
  // dovetail socket block at the right end of beam A, opening toward +x and up
  const extr = (pts, h) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; };
  const sock = new THREE.Mesh(extr([[-0.6, -0.8], [0.6, -0.8], [0.6, -0.25], [-0.1, -0.45], [-0.1, 0.45], [0.6, 0.25], [0.6, 0.8], [-0.6, 0.8]], 1.3), jm);
  sock.position.set(3.1, -0.65, 0); sock.castShadow = true; beamA.add(sock);
  const tail = new THREE.Group(); beamA.add(tail);
  const tailM = new THREE.Mesh(extr([[-0.1, -0.45], [0.6, -0.25], [0.6, 0.25], [-0.1, 0.45]], 1.3), jm); tailM.castShadow = true; tail.add(tailM);
  bx(tail, [3.2, 1.3, 0.7], [2.2, 0.65, 0]);
  const tailHome = new THREE.Vector3(3.1, -0.65, 0);
  // tenon post rising through the mortise
  const post = new THREE.Group(); yard.add(post);
  bx(post, [0.8, 2.2, 0.8], [0, 1.1, 0]); bx(post, [0.5, 1.25, 0.34], [-0.15, 2.2 + 0.62, 0]);
  const postHome = new THREE.Vector3(0, 2.6 - 2.2 + 0.0, 0);              // post top at beam underside (local y 2.6)
  const wedge = new THREE.Mesh(wedgeGeo, jm); wedge.scale.set(1.1, 1.6, 2.5); yard.add(wedge); wedge.castShadow = true;
  const wedgeHome = new THREE.Vector3(0.25, 2.6 + 0.05, 0);
  // hammer + smith
  kit.box(yard, [1.4, 1.6, 1.4], 0x7a5a40, [0.25, 0.2, 3.0]);
  const smith = kit.person(yard, [0.25, 1.8, 3.0], 1.1);
  const hammer = new THREE.Group(); hammer.position.set(1.6, 2.2, 1.3); yard.add(hammer);
  bx(hammer, [0.1, 0.1, 1.6], [0, 0, -0.8], kit.mat(0x8a6a4a)); bx(hammer, [0.5, 0.35, 0.35], [0, 0, -1.6], kit.mat(0x3a3a3a));
  const warnJ = kit.label(scene, '!', [0, 0, 0], 2.2, { color: '#ff4a2e', stroke: '#ffffff' }); warnJ.visible = false;
  const yardW = new THREE.Vector3(JX, JY, JZ);

  // ---------------- timber scaffold for erection ----------------
  const scaf = new THREE.Group(); scene.add(scaf);
  const woodM = kit.mat(0x9a7650);
  for (const x of [-8, 8]) for (const z of [-5.5, 5.5]) kit.rod(scaf, [x, -2, z], [x * 0.85, 19, z * 0.8], 0.28, 0, { material: woodM, shadow: true });
  for (const x of [-8, 8]) { kit.rod(scaf, [x * 0.85, 19, -4.6], [x * 0.85, 19, 4.6], 0.24, 0, { material: woodM }); kit.rod(scaf, [x, 6, -5.5], [x, 6, 5.5], 0.2, 0, { material: woodM }); }
  kit.rod(scaf, [-6.8, 19, 0], [6.8, 19, 0], 0.24, 0, { material: woodM });
  const ropes = halfRibs.map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0x2a2a2a)); ropes.forEach(r => (r.visible = false));
  const workBoat = trow(kit, scene, 0xd8c39a); workBoat.userData.mast.visible = false; workBoat.visible = false;

  // ---------------- ground movement + strut ----------------
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const arrows = [-1, 1].map(side => {
    const g = new THREE.Group(); scene.add(g);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 7, 10), arrowMat); shaft.rotation.z = Math.PI / 2; shaft.position.x = -side * 0; g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.6, 12), arrowMat); head.rotation.z = side * Math.PI / 2; head.position.x = -side * 4.6; g.add(head);
    g.position.set(side * 20, DECK + 2.5, 5); g.visible = false; return g;
  });
  const strut = kit.box(scene, [32, 2.2, 8], 0xf2ead8, [0, -6, 0], { emissive: 0xffc070, emissiveIntensity: 0.25 }); strut.visible = false;

  // ---------------- 1795 flood: an older timber bridge upstream ----------------
  const TZ = -95, timberBits = [];
  const tb = new THREE.Group(); tb.position.set(0, 0, TZ); scene.add(tb);
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); g.position.set(-12 + k * 8, 9, 0); tb.add(g);
    kit.box(g, [8, 0.6, 5], 0x8a6a4a, [0, 0, 0]); kit.box(g, [8, 1, 0.2], 0x7a5a40, [0, 0.6, 2.4]); kit.box(g, [8, 1, 0.2], 0x7a5a40, [0, 0.6, -2.4]);
    timberBits.push({ g, home: g.position.clone(), r: [0.4, -0.7, 0.9, -0.5][k] });
  }
  const trestles = [];
  for (const x of [-8, 0, 8]) { const g = new THREE.Group(); g.position.set(x, 0, 0); tb.add(g); kit.box(g, [1, 15, 0.8], 0x6a4a30, [0, -6, -1.6]); kit.box(g, [1, 15, 0.8], 0x6a4a30, [0, -6, 1.6]); trestles.push(g); }
  tb.visible = false;
  const logs = [], rL = rng(33);
  for (let n = 0; n < 18; n++) { const m = kit.rod(scene, [0, 0, 0], [0, 0, 4 + rL() * 4], 0.35, 0x6a4a30, { shadow: true }); logs.push({ m, x: -12 + rL() * 24, ph: rL() * 300, v: 9 + rL() * 5, spin: rL() * 6 }); m.visible = false; }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;
  const hmph = kit.bubble(scene, 'Hmph!', [0, 0, 0], 1.1); hmph.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.3); nextB.visible = false;

  // ---------------- overlays ----------------
  const huds = [];   // {s, t0, t1, nx, ny, frac}
  const H = (text, t0, t1, ny, frac = 0.085, opts) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; huds.push({ s, t0, t1, nx: 0, ny, frac }); return s; };
  H('≈ 30 m SPAN', at(/^30/, 4), T1(4) + 0.1, 0.74);
  H('ABRAHAM DARBY III', at(/Darby/, 6) - 0.3, T1(6), 0.76, 0.07);
  H('CAST IRON', at(/cast/i, 6), T1(6), -0.62, 0.08);
  H('?', T0(7) + 0.4, T1(7), 0.68, 0.16, { color: '#ffd27a' });
  H('DOVETAIL', at(/dovetail/i, 10) - 0.1, at(/mortise/i, 10) - 0.05, 0.74);
  H('MORTISE + TENON', at(/mortise/i, 10) - 0.05, at(/wedges/i, 10) - 0.05, 0.74);
  H('WEDGE', at(/wedges/i, 10) - 0.05, T1(10), 0.74);
  H('ALMOST NO BOLTS', T0(11) + 0.2, T1(11), 0.74);
  H('≈ 800 CASTINGS', at(/^800/, 12), T1(12) + 0.1, 0.74);
  H('378 TONS OF IRON', at(/^378/, 12), T1(12) + 0.1, -0.66);
  H('A FEW MONTHS', T0(14) + D(14) * 0.6, T1(14), 0.76, 0.075);
  H('1973 · CONCRETE STRUT', at(/1973/, 17), T1(17) + 0.1, 0.76, 0.07);
  H('1795 FLOOD', at(/1795/, 18), T1(18) + 0.1, 0.76);
  H('THE IRON BRIDGE', T0(19) + 0.5, 1e9, 0.74, 0.1);
  H('Coalbrookdale · 1779', T0(19) + 1.0, 1e9, 0.44, 0.06);
  const worldLabels = [warnJ, jamBubble, hmph, nextB];

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const ribLift = i => T0(14) + 0.15 + i * (D(14) * 0.62 / 10);
  const waterY = t => (t >= T0(18) && t < T0(19)) ? 7.5 * prog(t, T0(18), 2.2, ease.out) : (t >= T0(3) && t < T0(4) ? 3.2 * prog(t, T0(3) + 0.5, 1.6) : 0);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.2, 1.6));
    if (t >= T0(5) && t < T0(7)) focusSun(IX, IZ); else if (t >= T0(8) && t < T0(12)) focusSun(JX, JZ); else if (t >= T0(18) && t < T0(19)) focusSun(0, -40); else focusSun(0, 0);

    // water + chop
    const wy = waterY(t); water.position.y = wy;
    const rough = t >= T0(18) && t < T0(19) ? 1.3 : (t >= T0(3) && t < T0(4) ? 0.7 : 0.18);
    chop.position.y = wy + 0.05; chop.userData.update(t, rough, t >= T0(18) && t < T0(19) ? 9 : 2.5);
    const xray = t >= T0(17) && t < T0(18) ? prog(t, T0(17), 0.5) : 0;
    waterMat.opacity = 1 - 0.6 * xray; chop.material.opacity = 1 - 0.85 * xray; waterMat.depthWrite = xray < 0.3; chop.material.depthWrite = xray < 0.3;

    // folk on the streets
    folk.forEach(f => { const z = -170 + (((f.z0 + 170) + f.v * t) % 340 + 340) % 340; f.p.position.z = z; f.p.position.y = DECK + Math.abs(Math.sin(t * 8 + f.z0)) * 0.08; });

    // trows sail through (hook, erection, reveal)
    const trowOn = t < T0(1) || (t >= T0(13) && t < T0(16)) || t >= T0(19);
    trows.forEach(b => { const z = -260 + (((b.ph + b.v * t) % 520) + 520) % 520; b.g.visible = trowOn && (t < T0(12) || Math.abs(b.x) < 7); b.g.position.set(b.x, Math.sin(t * 1.3 + b.ph) * 0.12, z); b.g.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2; b.g.rotation.z = Math.sin(t * 1.1 + b.ph) * 0.03; });

    // S1-S3 stone viaduct: rises, blocks a barge, gets scoured out
    const stoneOn = t >= T0(1) && t < T0(4);
    const rise = prog(t, T0(1) + 0.2, 1.8, ease.out);
    const fall = prog(t, T0(3) + 1.8, 1.8, ease.in);
    stoneHalves.forEach((h, k) => { const side = k ? 1 : -1; h.visible = stoneOn; h.position.y = lerp(-20, 12, rise) - 6 * fall; h.rotation.z = side * 0.32 * fall; });
    foam.visible = t >= T0(3) && t < T0(4); foam.position.set(0, wy + 0.2, 4.3); foam.rotation.z = t * 3; foam.scale.setScalar(1 + 0.15 * Math.sin(t * 6));
    jam.visible = t >= T0(1) + 1 && t < T0(4);
    if (jam.visible) {
      const k = prog(t, T0(1) + 1, T0(2) + 0.3 - (T0(1) + 1), ease.out);
      const z = lerp(70, 6.6, k);
      jam.position.set(4, wy + (t > T0(2) ? Math.sin((t - T0(2)) * 9) * 0.15 : 0), z); jam.rotation.y = Math.PI / 2;
      jam.userData.mast.rotation.z = t > T0(2) + 0.25 ? 0.15 * Math.min(1, (t - T0(2) - 0.25) * 4) + Math.sin(t * 7) * 0.02 : 0;
      jam.rotation.x = t > T0(3) + 1.8 ? -0.4 * prog(t, T0(3) + 1.8, 1.5) : 0;
    }
    jamBubble.position.set(4.6, wy + 3.4, 12); vis(jamBubble, t, T0(2) + 0.25, T0(3) + 1.6); if (jamBubble.visible) pop(jamBubble, t, T0(2) + 0.25);

    // S4 ghost arc grows, S7 it hangs there unbuilt
    const ghostOn = (t >= T0(4) && t < T0(5)) || (t >= T0(7) && t < T0(8));
    const gk = t >= T0(7) ? 1 : prog(t, T0(4) + 0.2, 1.6, ease.out);
    ghost.forEach((g, n) => (g.visible = ghostOn && n < gk * 40));
    ghostMat.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 6);
    const dk = t >= T0(4) && t < T0(5) ? prog(t, at(/^30/, 4) - 0.3, 0.6, ease.out) : 0;
    kit.growRod(dimL, dk); kit.growRod(dimR, dk);

    // ironworks: furnace glow, pour, sparks, smoke (always alive; seen S5-S6)
    mouth.material.emissiveIntensity = 1.3 + 0.6 * Math.sin(t * 11) * Math.sin(t * 3.7);
    glowMat.emissiveIntensity = 1.6 + 0.5 * Math.sin(t * 8);
    pour.scale.x = pour.scale.z = 1 + 0.25 * Math.sin(t * 20);
    sparks.forEach(sp => { const u = ((t * 0.9 + sp.ph) % 1); sp.s.position.set(sp.vx * u * 1.6, 0.6 + sp.vy * u * 1.3 - 4.9 * u * u * 1.2, 0.2 + sp.vz * u); });
    smoke.forEach(sm => { const u = (t * 0.12 + sm.ph) % 1; sm.s.position.set(Math.sin(u * 6 + sm.ph * 9) * 2 + u * 6, 24 + u * 26, -6 + u * 8); sm.s.scale.setScalar(0.6 + u * 2.2); });
    workers.forEach((w, n) => { w.rotation.y = Math.sin(t * 2 + n) * 0.6; w.position.y = 0.4 + Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    carriers.forEach(c => { const u = (t * 0.18 + c.ph) % 1, x = -7 + 14 * u; c.p.position.set(x, 0.4 + Math.abs(Math.sin(t * 7 + c.ph * 9)) * 0.1, 1.6 + Math.sin(u * Math.PI * 2) * 0.6); c.p.rotation.y = -Math.PI / 2; });
    darby.rotation.y = -0.6 + Math.sin(t * 1.5) * 0.3;

    // joint yard S8-S11
    const jOn = t >= T0(8) && t < T0(12);
    yard.visible = true;
    const tDove = at(/dovetail/i, 10), tMort = at(/mortise/i, 10), tWedge = at(/wedges/i, 10);
    // tail: hovering apart (S8-S9) -> drops into socket at "dovetails"
    const dkk = prog(t, tDove - 0.1, 0.7, ease.inOut);
    const floatA = t >= T0(8) && t < T0(10) ? 1 : (t < T0(8) ? 1 : 1 - dkk);
    tail.position.set(tailHome.x + 1.6 * floatA, tailHome.y + 2.6 * floatA + 0.25 * floatA * Math.sin(t * 3), tailHome.z);
    tail.rotation.z = 0.25 * floatA * Math.sin(t * 2.2); tail.rotation.y = 0.5 * floatA * Math.sin(t * 1.7);
    const mk = prog(t, tMort - 0.1, 0.8, ease.inOut);
    const floatP = t < T0(10) ? 1 : 1 - mk;
    post.position.set(postHome.x, postHome.y - 2.4 * floatP + 0.2 * floatP * Math.sin(t * 2.6 + 1), postHome.z - 1.2 * floatP);
    post.rotation.x = 0.2 * floatP * Math.sin(t * 2);
    // wedge: appears at "wedges", hammered home in S11 (three blows)
    const blows = [0, 1, 2].map(b => T0(11) + 0.6 + b * (D(11) - 1.0) / 3);
    let sink = 0; blows.forEach(b => (sink += prog(t, b, 0.12, ease.out)));
    const wAppear = prog(t, tWedge, 0.6, ease.out);
    wedge.visible = t >= tWedge;
    wedge.position.set(wedgeHome.x, wedgeHome.y + 2.4 * (1 - wAppear) + 0.9 - sink * 0.3, wedgeHome.z);
    // hammer swing: raised before each blow
    let swing = 1.1; blows.forEach(b => { const d = t - b; if (d > -0.5 && d < 0) swing = 1.1 * (1 - ease.in(clamp((d + 0.5) / 0.5))); else if (d >= 0 && d < 0.35) swing = 1.1 * ease.out(clamp(d / 0.35)); });
    hammer.rotation.x = t >= T0(11) ? swing : 1.1; hammer.visible = t >= T0(11) - 0.05;
    hammer.position.set(wedgeHome.x, wedge.position.y + 1.0 + 0.18, 1.6);
    smith.rotation.y = Math.PI / 2;
    warnJ.position.set(JX + 1.5, JY + 7.3, JZ); vis(warnJ, t, T0(8) + 0.4, T0(9)); if (warnJ.visible) pop(warnJ, t, T0(8) + 0.4);

    // the iron bridge: hidden until S12; exploded assembly S12; erection S13-S14
    const bridgeOn = t >= T0(12);
    bridge.visible = bridgeOn;
    const exK = n => prog(t, T0(12) + 0.15 + (n / parts.length) * D(12) * 0.62, 1.0, ease.out);
    const exploded = t >= T0(12) && t < T0(13);
    if (!parts[0].off) { const rP = rng(77); parts.forEach(p => { p.off = new THREE.Vector3((rP() - 0.5) * 70, 12 + rP() * 40, (rP() - 0.5) * 70); p.spin = new THREE.Vector3(rP() * 6, rP() * 6, rP() * 6); }); }
    parts.forEach((p, n) => {
      const k = exploded ? exK(n) : 1;
      p.m.position.copy(p.home).addScaledVector(p.off, 1 - k);
      p.m.rotation.set(p.rot.x + p.spin.x * (1 - k), p.rot.y + p.spin.y * (1 - k), p.rot.z + p.spin.z * (1 - k));
    });
    const erect = t >= T0(13) && t < T1(14);
    scaf.visible = t >= T0(13) && t < T0(15);
    scaf.scale.y = Math.max(0.01, prog(t, T0(13), 0.7, ease.out));
    halfRibs.forEach((h, i) => {
      if (!erect) { h.g.position.set(0, 0, 0); h.g.rotation.set(0, 0, 0); h.g.visible = true; ropes[i].visible = false; return; }
      const t0 = ribLift(i), k = prog(t, t0, 0.9, ease.inOut);
      h.g.visible = t >= T0(14) - 0.01 && t >= t0 - 0.6;
      h.g.position.set(-h.side * 3 * (1 - k), -15 * (1 - k), 0);
      h.g.rotation.z = h.side * 0.25 * (1 - k);
      const r = ropes[i]; r.visible = h.g.visible && k < 0.999;
      if (r.visible) { const [ax, ay] = arcPoint(15.3, h.side > 0 ? 0.9 : Math.PI - 0.9); const z = RIB_Z[h.ri]; const a = new THREE.Vector3(h.side * 6.8, 19, z), b = new THREE.Vector3(ax + h.g.position.x, ay + h.g.position.y, z); r.position.copy(a); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); r.scale.set(1, a.distanceTo(b), 1); }
    });
    const topK = erect ? prog(t, T0(14) + D(14) * 0.72, 0.8, ease.back) : 1;
    ties.visible = !erect || t > T0(14) + D(14) * 0.6; top.visible = !erect || topK > 0.01; top.scale.set(1, Math.max(0.01, topK), 1);
    if (erect) top.position.y = DECK * (1 - topK) * 0.15;
    else top.position.y = 0;
    workBoat.visible = erect; workBoat.position.set(-2, 0, -8 + Math.sin(t) * 0.3); workBoat.rotation.y = Math.PI / 2;
    deckFolk.forEach(f => { f.p.visible = t >= T0(19) - 0.01 || (t >= T0(15) && t < T0(17)); f.p.position.x = -16 + (((f.x0 + f.v * t) % 32) + 32) % 32; f.p.position.y = DECK + Math.abs(Math.sin(t * 8 + f.x0)) * 0.08; });

    // S16 ground squeeze, S17 strut holds banks apart
    const sq = t >= T0(16) && t < T0(17) + 0.8 ? prog(t, T0(16) + 0.3, 1.6) * (1 - prog(t, T0(17) + 0.3, 1.2)) : 0;
    banks[0].position.x = 1.6 * sq; banks[1].position.x = -1.6 * sq;
    bridge.scale.set(1 - 0.06 * sq, 1 + 0.05 * sq, 1);
    ironMat.emissive.setHex(0xff2010); ironMat.emissiveIntensity = t >= T0(16) && t < T0(17) ? sq * (0.35 + 0.35 * Math.sin(t * 9)) : 0;
    arrows.forEach((a, k) => { const side = k ? 1 : -1; a.visible = t >= T0(16) + 0.2 && t < T0(17); a.position.set(side * (21 - 3 * Math.abs(Math.sin(t * 3))), DECK + 2.5, 5); if (a.visible) kit.popScale(a, prog(t, T0(16) + 0.2, 0.5, ease.back)); });
    strut.visible = t >= T0(17) + 0.4; strut.scale.x = Math.max(0.01, prog(t, at(/1973/, 17), 1.4, ease.out));

    // S18 the 1795 flood: water rises, the timber bridge upstream breaks up, logs race through the iron arch
    const flood = t >= T0(18) && t < T0(19);
    tb.visible = flood;
    const tBreak = T0(18) + 2.4;
    timberBits.forEach((b, k) => { const d = Math.max(0, t - tBreak - k * 0.25); b.g.position.set(b.home.x + Math.sin(k) * d * 0.5, Math.max(wy + 0.2, b.home.y - d * d * 3), b.home.z + d * d * 1.4 + d * 4); b.g.rotation.set(b.r * Math.min(1, d) * 0.6, b.r * d * 0.3, b.r * Math.min(1, d)); });
    trestles.forEach((g, k) => { const d = Math.max(0, t - tBreak + 0.3 - k * 0.2); g.rotation.x = Math.min(1.3, d * d * 0.8); });
    logs.forEach(l => { l.m.visible = flood && t > T0(18) + 0.8; const z = -150 + ((l.ph + l.v * t) % 300); l.m.position.set(l.x + Math.sin(t + l.ph) * 1.5, wy + 0.3, z); l.m.rotation.set(Math.PI / 2, l.spin + t * 0.8, 0); });

    // Gus: tugs the wedge (S15); lands on the rail at the end (S20)
    const wp = gusWedge.position, gx = wp.x, gz = wp.z;
    let gusOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gusOn = true; const k = prog(t, T0(15), 0.9, ease.out), u = t - T0(15);
      const flop = prog(t, T1(15) - 1.1, 0.25, ease.out) * (1 - prog(t, T1(15) - 0.45, 0.3));
      const tug = u > 1.1 && t < T1(15) - 1.1 ? Math.max(0, Math.sin((u - 1.1) * 7)) : 0;
      gus.position.set(gx - 0.95 + lerp(-8, 0, k) - 0.18 * tug - 0.5 * flop, DECK + 1.3 + lerp(6, 0, k) + 0.3 * flop, gz + lerp(5, 0, k));
      gus.rotation.set(0, 0, 0.45 * tug + 1.0 * flop);
      gus.userData.flap(t, k < 0.98 || tug > 0.8);
      gusWedge.rotation.z = 0.05 * tug;
    } else if (t >= T0(19) + 1.4) {
      gusOn = true; const k = prog(t, T0(19) + 1.4, 1.5, ease.out);
      gus.position.set(gx - 0.8 + lerp(-14, 0, k), DECK + 1.32 + lerp(10, 0, k), gz + lerp(12, 0, k)); gus.rotation.set(0, -0.3 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      gusWedge.rotation.z = 0;
    } else gusWedge.rotation.z = 0;
    gus.visible = gusOn;
    hmph.position.set(gx - 0.4, DECK + 2.4, gz + 0.3); vis(hmph, t, T1(15) - 1.0, T1(15) + 0.05); if (hmph.visible) pop(hmph, t, T1(15) - 1.0);
    nextB.visible = false;
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const Y = yardW;
  const I = new THREE.Vector3(IX, IY, IZ);
  dir.add({ t0: 0, from: { pos: [-11, 3.5, 215], look: [-21, 6, 190] }, to: { pos: [-8, 6, 75], look: [-15, 7, 42] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [13, 6, 62], look: [0, 6, 0] }, to: { pos: [9, 13, 38], look: [0, 6, 0] }, drift: 0.25 })
    .add({ t0: T0(2), from: { pos: [12, 8, 24], look: [4, 6, 8] }, to: { pos: [9, 9, 30], look: [3, 6, 6] }, push: 0, drift: 0.2 })
    .add({ t0: T0(3), orbit: { center: [0, 4, 0], radius: 26, radius2: 33, height: 7, height2: 11, a0: 0.35, a1: -0.75, lookY: 1 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [-22, 10, 50], look: [0, 9, 0] }, to: { pos: [6, 14, 36], look: [0, 9, 0] }, drift: 0.2 })
    .add({ t0: T0(5), orbit: { center: [IX, IY + 1, IZ + 4], radius: 11, radius2: 14, height: 4, height2: 7, a0: 1.25, a1: -0.35, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [IX - 9, IY + 2.6, IZ + 6], look: [IX - 1, IY + 1.2, IZ + 2] }, to: { pos: [IX + 9, IY + 3.4, IZ + 7], look: [IX + 2, IY + 1.2, IZ + 3] }, push: 0, drift: 0.25 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 52, radius2: 40, height: 20, height2: 14, a0: 0.9, a1: -0.4, lookY: 9 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [Y.x + 1.5, Y.y, Y.z], radius: 12, radius2: 8, height: 7, height2: 4.5, a0: 1.3, a1: -0.2, lookY: 3.6 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [Y.x - 6, Y.y + 6.5, Y.z + 8], look: [Y.x + 1.5, Y.y + 3, Y.z] }, to: { pos: [Y.x + 7, Y.y + 5.5, Y.z + 7.5], look: [Y.x + 1.5, Y.y + 3, Y.z] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [Y.x - 4.2, Y.y + 4.6, Y.z + 2.6], look: [Y.x + 0.25, Y.y + 3.6, Y.z + 0.4] }, to: { pos: [Y.x - 3.2, Y.y + 4.2, Y.z - 2.4], look: [Y.x + 0.25, Y.y + 3.6, Y.z + 0.4] }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 62, radius2: 42, height: 34, height2: 16, a0: -0.8, a1: 0.6, lookY: 11 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [-26, 5, -36], look: [0, 9, 0] }, to: { pos: [-14, 12, -30], look: [0, 10, 0] }, drift: 0.3 })
    .add({ t0: T0(15), from: { pos: [-6, DECK + 3.2, 8.5], look: [1.4, DECK + 1.3, 3.6] }, to: { pos: [-1.5, DECK + 2, 6.4], look: [1.4, DECK + 1.3, 3.6] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(16), from: { pos: [-4, 9, 50], look: [0, 11, 0] }, to: { pos: [4, 13, 36], look: [0, 11, 0] }, drift: 0.3 })
    .add({ t0: T0(17), orbit: { center: [0, -3, 0], radius: 30, radius2: 24, height: 11, height2: 8, a0: -0.5, a1: 0.5, lookY: 4 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [20, 13, 50], look: [0, 8, -40] }, to: { pos: [9, 12, 30], look: [0, 8, -50] }, drift: 0.2 })
    .add({ t0: T0(19), from: { pos: [8, 4, 70], look: [0, 12, 0] }, to: { pos: [-3, DECK + 3.2, 9], look: [1.4, DECK + 1.3, 3.6] }, ease: ease.inOut, push: 0, drift: 0.3 });
  dir.punch([T0(2), at(/^30/, 4), T0(5), T0(9), at(/^800/, 12), at(/^378/, 12), T0(13), at(/1973/, 17), at(/1795/, 18), T0(19) + 0.5].map(t => ({ t, amount: 6 })));

  // overlays follow the camera: run after the Director has placed it
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t); camera.updateMatrixWorld();
    huds.forEach(h => { h.s.visible = t >= h.t0 && t < h.t1; if (h.s.visible) hud(camera, h.s, h.nx, h.ny, h.frac * Math.max(0.001, prog(t, h.t0, 0.35, ease.back)), 30); });
    worldLabels.forEach(s => { if (s.visible) { s.updateMatrixWorld(); bandGuard(camera, s); } });
    return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(h => h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.25, type: 'thud' }, { t: T0(3) + 1.8, type: 'thud' }, { t: at(/dovetail/i, 10) + 0.5, type: 'thud' }, { t: at(/mortise/i, 10) + 0.6, type: 'thud' });
  [0, 1, 2].forEach(b => sfx.push({ t: T0(11) + 0.6 + b * (D(11) - 1.0) / 3, type: 'thud' }));
  sfx.push({ t: T1(14) - 0.6, type: 'ding' }, { t: T1(15) - 1.0, type: 'pop' }, { t: T0(18) + 2.4, type: 'thud' }, { t: T0(20) + 0.6, type: 'whoosh' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`iron-bridge: ${parts.length} castings modelled, ${halfRibs.length} half ribs`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

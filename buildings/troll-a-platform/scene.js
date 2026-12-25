// Troll A gas platform (concrete gravity base, Norwegian North Sea): scene + shot list. One block per script sentence (T0(i)).
// World units are metres. Field: platform centre at x=z=0, sea surface y=0, seabed y=-303.
// Platform local frame: y=0 is the skirt tip; skirts 0-36, cells 36-76, shafts 76-369, deck 369+, mast top 472.
import { withFollow, liveLabel, placeHud, colorMesh, rockGeo, houseList } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const SEABED = -303, SKIRT = 36, CELL_TOP = 76, SHAFT_TOP = 369, MAST_TOP = 472;
  const inS = (t, a, b) => t >= T0(a) && t < (b >= S.length ? 1e9 : T0(b));

  // ---------------- sea: faceted swell that follows the camera ----------------
  const farSea = kit.water(scene, [9000, 9000], [0, -0.6, 0]);
  const SEG = 10, SEA_N = 220;
  const seaGeo = new THREE.PlaneGeometry(SEG * SEA_N, SEG * SEA_N, SEA_N, SEA_N); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x3f6273, roughness: 0.45, metalness: 0.05, flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.receiveShadow = true; scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaX = new Float32Array(seaPos.count), seaZ = new Float32Array(seaPos.count);
  for (let i = 0; i < seaPos.count; i++) { seaX[i] = seaPos.getX(i); seaZ[i] = seaPos.getZ(i); }
  let seaA = 5, rogue = null;     // rogue = {x0, v, t0, h}
  const waveY = (x, z, t, A = seaA) => {
    let y = A * (0.55 * Math.sin(0.05 * x + 0.02 * z - 1.6 * t) + 0.35 * Math.sin(0.03 * x - 0.06 * z - 1.2 * t + 1.3) + 0.25 * Math.sin(0.11 * x + 0.09 * z - 2.6 * t + 0.4) + 0.15 * Math.sin(0.21 * x - 0.17 * z - 3.4 * t));
    if (rogue && t > rogue.t0 - 3 && t < rogue.t0 + 3) { const xr = rogue.x0 + rogue.v * (t - rogue.t0), d = x - xr; y += rogue.h * Math.exp(-d * d / 900) * Math.exp(-z * z / 60000); }
    return y;
  };
  const seaCalm = new THREE.Color(0x4f9cc2), seaStorm = new THREE.Color(0x3f6273), seaGold = new THREE.Color(0x6a8ea6);

  // ---------------- seabed (clay box), rocks, gas seep ----------------
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x8c7a5e, roughness: 1, transparent: true, opacity: 1 });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(5000, 120, 5000), bedMat); bed.position.y = SEABED - 60; bed.receiveShadow = true; scene.add(bed);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6f6a60, roughness: 0.95, flatShading: true });
  const rR = rng(31), rockGeos = [0, 1, 2, 3, 4, 5].map(() => rockGeo(rR, 1));
  const seabedRocks = new THREE.Group(); scene.add(seabedRocks);
  for (let k = 0; k < 110; k++) {
    const a = rR() * 6.283, d = 120 + rR() * 600, r = 2 + rR() * 9;
    const m = new THREE.Mesh(rockGeos[k % 6], rockMat); m.scale.set(r, r * 0.6, r * (0.6 + rR() * 0.6)); m.position.set(Math.cos(a) * d, SEABED + r * 0.15, Math.sin(a) * d); m.rotation.y = rR() * 6; m.castShadow = m.receiveShadow = true; seabedRocks.add(m);
  }
  const NPB = 1400, pebIM = new THREE.InstancedMesh(rockGeos[0], rockMat, NPB); pebIM.receiveShadow = true;
  for (let k = 0; k < NPB; k++) { const a = rR() * 6.283, d = 75 + Math.pow(rR(), 0.7) * 420, sc = 0.8 + rR() * 2.6; tmpP.set(Math.cos(a) * d, SEABED + sc * 0.2, Math.sin(a) * d); tmpQ.setFromEuler(tmpE.set(rR(), rR() * 6, 0)); tmpS.set(sc, sc * 0.6, sc); tmpM.compose(tmpP, tmpQ, tmpS); pebIM.setMatrixAt(k, tmpM); }
  seabedRocks.add(pebIM);
  // hook rocks near the gas seep (camera dives to them)
  const SEEP = V3(-120, SEABED, 70);
  [[-130, 60, 8], [-105, 85, 6], [-140, 92, 5], [-98, 55, 7], [-150, 70, 6], [-118, 100, 4]].forEach(([x, z, r]) => { const m = new THREE.Mesh(rockGeos[(x + z) & 3], rockMat); m.scale.set(r, r * 0.8, r); m.position.set(x, SEABED + r * 0.3, z); m.castShadow = true; seabedRocks.add(m); });

  // ---------------- particles: bubbles, mud, spray, marine snow, rain ----------------
  const blobGeo = new THREE.IcosahedronGeometry(1, 0);
  const NB = 260, bubIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdff3ff, roughness: 0.2, transparent: true, opacity: 0.75 }), NB);
  scene.add(bubIM);
  const rb = rng(8), bubO = Array.from({ length: NB }, () => [rb() * 6.283, rb(), rb(), rb()]);
  let bubbleSrc = [];      // [{p, r, rise, size}]
  const NM = 320, mudIM = new THREE.InstancedMesh(blobGeo, new THREE.MeshStandardMaterial({ color: 0x9c8664, roughness: 1, flatShading: true, transparent: true, opacity: 0.85 }), NM);
  scene.add(mudIM);
  const rm = rng(9), mudO = Array.from({ length: NM }, () => [rm() * 6.283, rm(), rm(), rm()]);
  let mudSrc = [];         // [{p, r, t0, size}]
  const NSP = 220, sprayIM = new THREE.InstancedMesh(blobGeo, new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.6, flatShading: true, emissive: 0x9fb0bb, emissiveIntensity: 0.6 }), NSP);
  scene.add(sprayIM);
  const rsp = rng(10), sprayO = Array.from({ length: NSP }, () => [rsp() * 6.283, rsp(), rsp(), rsp()]);
  let spraySrc = [];       // [{p, r, h, t0, dur, size, loop}]
  const NSN = 1100, snowIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xe2f2f6, transparent: true, opacity: 0.9, fog: false }), NSN);
  scene.add(snowIM);
  const rsn = rng(11), snowO = Array.from({ length: NSN }, () => [rsn() * 90, rsn() * 60, rsn() * 90, rsn()]);
  const NR = 900, rainIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 3.2, 0.08), new THREE.MeshBasicMaterial({ color: 0xcfd8e0, transparent: true, opacity: 0.55, fog: false }), NR);
  scene.add(rainIM);
  const rrn = rng(12), rainO = Array.from({ length: NR }, () => { const a = rrn() * 6.283, d = 6 + rrn() * 40; return [Math.cos(a) * d, rrn() * 60, Math.sin(a) * d, rrn()]; });
  // fish school
  const NF = 110, fishIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.6, 0.35), new THREE.MeshStandardMaterial({ color: 0xb9c7cf, roughness: 0.4, metalness: 0.3 }), NF);
  scene.add(fishIM);
  const rf = rng(13), fishO = Array.from({ length: NF }, () => [rf() * 6.283, (rf() - 0.5) * 14, rf() * 10, rf()]);
  let fishC = null;        // {c:Vector3, R, speed}

  // ---------------- naive version: steel jacket on piles ----------------
  const jacket = new THREE.Group(); jacket.position.set(0, SEABED, 0); scene.add(jacket);
  const JY = 323, jYel = 0xf2b632;
  const legP = (sx, sz, y) => [sx * lerp(40, 14, y / JY), y, sz * lerp(40, 14, y / JY)];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  corners.forEach(([sx, sz]) => { kit.rod(jacket, legP(sx, sz, 0), legP(sx, sz, JY + 10), 1.6, jYel, { shadow: true }); kit.rod(jacket, legP(sx, sz, 0), [sx * 41, -45, sz * 41], 1.2, 0x7d8288); });
  for (let y = 0; y < JY; y += 46) {
    const y2 = Math.min(JY, y + 46);
    corners.forEach(([sx, sz], k) => {
      const [nx, nz] = corners[(k + 1) % 4];
      kit.rod(jacket, legP(sx, sz, y2), legP(nx, nz, y2), 0.7, jYel);
      kit.rod(jacket, legP(sx, sz, y), legP(nx, nz, y2), 0.55, jYel);
      kit.rod(jacket, legP(nx, nz, y), legP(sx, sz, y2), 0.55, jYel);
    });
  }
  kit.box(jacket, [44, 8, 44], 0x9aa1a8, [0, JY + 8, 0]);
  kit.box(jacket, [16, 10, 14], 0xf1ede4, [-8, JY + 16, -8]); kit.box(jacket, [12, 6, 12], 0xe86a5c, [10, JY + 16, 6]);
  const jCrane = kit.crane(jacket, [12, -12], 18, 16); jCrane.group.position.y = JY + 16;

  // ---------------- the platform ----------------
  const plat = new THREE.Group(); scene.add(plat);
  const D_CELL = 28, cells = [];
  for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) { if (Math.abs(q + r) > 2) continue; cells.push({ x: D_CELL * (q + r / 2), z: D_CELL * Math.sqrt(3) / 2 * r, q, r }); }
  cells.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z) || Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  const concrete = 0xcfc9bd;
  const cellMat = new THREE.MeshStandardMaterial({ color: concrete, roughness: 0.9, transparent: true, opacity: 1 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0xb8b1a4, roughness: 0.95, side: THREE.DoubleSide });
  const ballMat = new THREE.MeshStandardMaterial({ color: 0x29b6ff, roughness: 0.3, transparent: true, opacity: 0.85, emissive: 0x0b3555, emissiveIntensity: 0.6 });
  const cellGeo = new THREE.CylinderGeometry(13.7, 13.7, 40, 22), domeGeo = new THREE.SphereGeometry(13.7, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const skirtGeo = new THREE.CylinderGeometry(14, 14, SKIRT, 22, 1, true), ballGeo = new THREE.CylinderGeometry(12.6, 12.6, 1, 18); ballGeo.translate(0, 0.5, 0);
  const bandGeo = new THREE.CylinderGeometry(13.9, 13.9, 2.2, 22), bandMat = new THREE.MeshStandardMaterial({ color: 0x8f887c, roughness: 0.9 });
  cells.forEach(c => {
    const g = new THREE.Group(); g.position.set(c.x, 0, c.z); plat.add(g);
    const body = new THREE.Mesh(cellGeo, cellMat); body.position.y = 56; body.castShadow = body.receiveShadow = true;
    const dome = new THREE.Mesh(domeGeo, cellMat); dome.position.y = 76; dome.scale.y = 0.35; dome.castShadow = true;
    const sk = new THREE.Mesh(skirtGeo, skirtMat); sk.position.y = SKIRT / 2;
    const ball = new THREE.Mesh(ballGeo, ballMat); ball.position.y = 37; ball.visible = false;
    const band = new THREE.Mesh(bandGeo, bandMat); band.position.y = 50; const band2 = new THREE.Mesh(bandGeo, bandMat); band2.position.y = 66;
    g.add(body, dome, sk, ball, band, band2); c.g = g; c.ball = ball;
  });
  // four shafts on the outer row (r = +-2)
  const shaftXZ = [[-28, 48.5], [28, 48.5], [-28, -48.5], [28, -48.5]];
  const shaftR = y => y < 300 ? lerp(13, 7.5, clamp((y - CELL_TOP) / 224)) : y < 358 ? 7.5 : lerp(7.5, 9.5, (y - 358) / 11);
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xd6d0c4, roughness: 0.88 }), shaftMat2 = new THREE.MeshStandardMaterial({ color: 0xb3ab9c, roughness: 0.88 });
  const NSEG = 30, SEGH = (SHAFT_TOP - CELL_TOP) / NSEG;
  const shafts = shaftXZ.map(([x, z]) => {
    const segs = [];
    for (let k = 0; k < NSEG; k++) {
      const y0 = CELL_TOP + k * SEGH, geo = new THREE.CylinderGeometry(shaftR(y0 + SEGH), shaftR(y0), SEGH, 22); geo.translate(0, SEGH / 2, 0);
      const m = new THREE.Mesh(geo, k % 2 ? shaftMat : shaftMat2); m.position.set(x, y0, z); m.castShadow = m.receiveShadow = true; plat.add(m); segs.push({ m, y0 });
    }
    // waterline band marks (dark rings) for scale
    return { x, z, segs };
  });
  let shaftH = SHAFT_TOP;
  const setShaftH = h => { shaftH = h; shafts.forEach(s => s.segs.forEach(({ m, y0 }) => { const k = clamp((h - y0) / SEGH); m.visible = k > 0.002; m.scale.y = Math.max(0.002, k); })); };
  // slipform rigs (ring deck, jacks, workers, floodlights)
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffe9a8, emissiveIntensity: 0.4 });
  const rigs = shafts.map((s, n) => {
    const g = new THREE.Group(); plat.add(g);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.2, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x5b6168, roughness: 0.8, side: THREE.DoubleSide })); ring.position.y = -1.2; g.add(ring);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 24), kit.mat(0x8a6a4a)); deck.position.y = 0.6; g.add(deck);
    const jacks = [], ppl = [], lights = [];
    for (let k = 0; k < 8; k++) { const j = kit.box(g, [1.2, 3.2, 1.2], 0xe8a33a, [0, 0.8, 0]); jacks.push(j); }
    for (let k = 0; k < 5; k++) ppl.push(kit.person(g, [0, 0.85, 0], 1.1));
    for (let k = 0; k < 4; k++) { const l = kit.box(g, [1.4, 1.0, 1.4], 0, [0, 4.4, 0], { material: lightMat }); lights.push(l); kit.box(g, [0.25, 3.6, 0.25], 0x333333, [0, 0.8, 0]).userData.pole = k; }
    const poles = g.children.filter(c => c.userData.pole !== undefined);
    const bucket = kit.box(g, [3, 2.4, 3], 0x9aa1a8, [0, 0, 0]);
    return { s, g, ring, deck, jacks, ppl, lights, poles, bucket, ph: n * 1.7 };
  });
  const placeRigs = (t, show) => rigs.forEach(r => {
    r.g.visible = show; if (!show) return;
    const R = shaftR(shaftH);
    r.g.position.set(r.s.x, shaftH, r.s.z);
    r.ring.scale.set(R + 0.6, 1, R + 0.6); r.deck.scale.set(R + 4.5, 1, R + 4.5);
    r.jacks.forEach((j, k) => { const a = k / 8 * 6.283; j.position.set(Math.cos(a) * (R + 1.2), 0.8 + Math.sin(t * 9 + k) * 0.25, Math.sin(a) * (R + 1.2)); });
    r.ppl.forEach((p, k) => { const a = k / 5 * 6.283 + t * 0.35 + r.ph; p.position.set(Math.cos(a) * (R + 3), 0.85, Math.sin(a) * (R + 3)); });
    r.lights.forEach((l, k) => { const a = (k + 0.5) / 4 * 6.283; l.position.set(Math.cos(a) * (R + 4), 4.4, Math.sin(a) * (R + 4)); });
    r.poles.forEach((p, k) => { const a = (k + 0.5) / 4 * 6.283; p.position.set(Math.cos(a) * (R + 4), 2.6, Math.sin(a) * (R + 4)); });
    // concrete bucket swinging on a crane line
    r.bucket.position.set(Math.cos(t * 0.8 + r.ph) * (R + 6), 9 + Math.sin(t * 1.3 + r.ph) * 2, Math.sin(t * 0.8 + r.ph) * (R + 6));
  });

  // deck (topsides)
  const deckG = new THREE.Group(); deckG.position.y = SHAFT_TOP; plat.add(deckG);
  const dl = [];
  dl.push({ s: [96, 12, 150], p: [0, 6, 0], c: 0x8e959c });
  dl.push({ s: [97, 1.2, 151], p: [0, 12.3, 0], c: 0x5d646b });
  const modC = [0xf1ede4, 0xe2b64a, 0xb8c2cc, 0xf1ede4, 0xe86a5c, 0xc9d3dc, 0x9aa1a8];
  const rd = rng(21);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    if (i === 3 && j > 3) continue;
    const h = 6 + rd() * 16, w = 18 + rd() * 4, d = 18 + rd() * 5;
    dl.push({ s: [w, h, d], p: [-33 + i * 22, 12.6 + h / 2, -60 + j * 23], c: modC[(i * 6 + j) % modC.length] });
    dl.push({ s: [w + 0.2, 0.8, d + 0.2], p: [-33 + i * 22, 12.6 + h * 0.6, -60 + j * 23], c: 0x5d646b });
  }
  // accommodation block (front, +x end) with window bands
  dl.push({ s: [22, 26, 44], p: [36, 13 + 13, 52], c: 0xf6f2e8 });
  for (let k = 0; k < 5; k++) dl.push({ s: [22.3, 1.2, 44.3], p: [36, 16 + k * 4.5, 52], c: 0x2d3a46 });
  // helideck
  dl.push({ geo: new THREE.CylinderGeometry(1, 1, 1, 8), s: [15, 1.2, 15], p: [36, 40.5, 52], c: 0x3f4a3f });
  dl.push({ s: [2, 1.4, 9], p: [36, 41.2, 52], c: 0xf2c14e }); dl.push({ s: [2, 1.4, 9], p: [31, 41.2, 52], c: 0xf2c14e }); dl.push({ s: [7, 1.4, 2], p: [33.5, 41.2, 52], c: 0xf2c14e });
  // lifeboats along the +z edge
  for (let k = 0; k < 6; k++) dl.push({ s: [7, 3, 3.2], p: [-38 + k * 12, 9, 76.5], c: 0xff7a1a });
  // bollards on the front edge (Gus's rope)
  dl.push({ s: [1.6, 2, 1.6], p: [47, 13.6, -6], c: 0x2d2d2d });
  colorMesh(deckG, dl);
  // railings (thin) around the deck
  [[-48, -75, 48, -75], [48, -75, 48, 75], [48, 75, -48, 75], [-48, 75, -48, -75]].forEach(([a, b, c, d]) => kit.rod(deckG, [a, 14, b], [c, 14, d], 0.15, 0xe8e8e4));
  // lattice mast to the 472 m top
  const mastG = new THREE.Group(); mastG.position.set(-30, 12.6, -30); deckG.add(mastG);
  const mastH = MAST_TOP - SHAFT_TOP - 12.6, mw = y => lerp(5, 1.2, y / mastH);
  const mc = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  mc.forEach(([sx, sz]) => kit.rod(mastG, [sx * mw(0), 0, sz * mw(0)], [sx * mw(mastH), mastH, sz * mw(mastH)], 0.35, 0xd8423a));
  for (let y = 0; y < mastH - 4; y += 7) mc.forEach(([sx, sz], k) => { const [nx, nz] = mc[(k + 1) % 4]; kit.rod(mastG, [sx * mw(y), y, sz * mw(y)], [nx * mw(y + 7), y + 7, nz * mw(y + 7)], 0.18, k % 2 ? 0xf1ede4 : 0xd8423a); });
  const beacon = kit.box(mastG, [1.6, 1.6, 1.6], 0, [0, mastH, 0], { material: new THREE.MeshStandardMaterial({ color: 0xff4a3a, emissive: 0xff2a1a, emissiveIntensity: 1 }) });
  const dCrane = kit.crane(deckG, [-20, 40], 24, 30); dCrane.group.position.y = 12.6;
  const flagPole = kit.rod(deckG, [46, 13, -40], [46, 30, -40], 0.2, 0xdddddd);
  // the tow rope Gus grabs
  const gusRope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.18, 0xe8d9b0);
  gusRope.visible = false;

  // ---------------- dry dock + town (S5-S9) ----------------
  const dock = new THREE.Group(); scene.add(dock);
  const LAND = 3, PIT = -12;
  const dl2 = [];
  // land around a 200 x 220 pit, open toward +x to the harbour (gate)
  dl2.push({ s: [1400, 60, 1600], p: [-800, LAND - 30, 0], c: 0xb9b29f });            // west
  dl2.push({ s: [400, 60, 690], p: [0, LAND - 30, -455], c: 0xb9b29f });              // south
  dl2.push({ s: [400, 60, 690], p: [0, LAND - 30, 455], c: 0xb9b29f });               // north
  dl2.push({ s: [200, 2, 220], p: [0, PIT - 1, 0], c: 0x8f8a80 });                     // pit floor
  dl2.push({ s: [100, 60, 236], p: [150, LAND - 30, 0], c: 0x9b968c });                   // gate
  dl2.push({ s: [2000, 60, 1600], p: [-1900, LAND - 30, 0], c: 0x9db07a });
  colorMesh(dock, dl2);
  const harbour = kit.water(dock, [3000, 3200], [1700, -0.4, 0]);
  // town: houses in blocks, roads, cars, people, trees
  const tl = [], rT = rng(5), HC = [0xb6403a, 0xf1ede4, 0xe2b64a, 0xf1ede4, 0x8fb0c4, 0xc96a3b, 0xe9e2d4];
  for (let k = 0; k < 140; k++) {
    let x = -480 + rT() * 380, z = -480 + rT() * 960;
    if (x > -130 && Math.abs(z) < 150) continue;
    if (Math.hypot(x + 240, z + 130) < 45) continue;
    if (Math.abs(z - 160) < 10 || Math.abs(x + 200) < 9) continue;
    tl.push(...houseList(x, LAND, z, rT() < 0.5 ? 0 : Math.PI / 2, HC[k % HC.length], { L: 9 + rT() * 4, W: 6, H: 5 + rT() * 3 }));
  }
  tl.push({ s: [900, 0.4, 12], p: [-200, LAND + 0.2, 160], c: 0x4a4f55 }); tl.push({ s: [12, 0.4, 900], p: [-200, LAND + 0.2, 0], c: 0x4a4f55 });
  // skyscraper for scale (generic glass tower)
  const SKY_H = 230;
  tl.push({ s: [44, SKY_H, 44], p: [-240, LAND + SKY_H / 2, -130], c: 0x8fb8d6 });
  for (let k = 1; k < 46; k++) tl.push({ s: [44.4, 0.8, 44.4], p: [-240, LAND + k * 5, -130], c: 0xdfe6ec });
  tl.push({ s: [20, 14, 20], p: [-240, LAND + SKY_H + 7, -130], c: 0x9aa1a8 });
  // site sheds + concrete plant
  for (let k = 0; k < 5; k++) tl.push({ s: [30, 12, 18], p: [-150, LAND + 6, -150 + k * 26], c: k % 2 ? 0x2f5fa8 : 0xd9d4cb });
  for (let k = 0; k < 3; k++) tl.push({ geo: new THREE.CylinderGeometry(1, 1, 1, 12), s: [6, 24, 6], p: [-150, LAND + 12, 30 + k * 14], c: 0xe8e8e4 });
  colorMesh(dock, tl);
  for (let k = 0; k < 70; k++) kit.tree(dock, [-500 + rT() * 420, LAND, -470 + rT() * 940], 2 + rT() * 2);
  const dockCars = [0, 1, 2, 3, 4, 5, 6, 7].map(n => ({ g: kit.car(dock, [0, LAND, 0], P.cars[n % 7], 0), n }));
  const dockPeople = kit.crowd(dock, 40, [-130, -120, -110, 120], LAND, 4).concat(kit.crowd(dock, 30, [-480, 150, -150, 172], LAND, 6));
  const dockCranes = [[-125, -120], [125, -125], [-125, 125]].map(([x, z]) => { const c = kit.crane(dock, [x, z], 85, 70); c.group.position.y = LAND; return c; });
  // floodlight masts around the pit
  [[-112, -118], [112, -118], [-112, 118], [112, 118]].forEach(([x, z]) => { kit.box(dock, [1.4, 40, 1.4], 0x555b61, [x, LAND, z]); kit.box(dock, [5, 3, 2], 0, [x, LAND + 40, z], { material: lightMat }); });
  const dimRod = kit.rod(scene, [0, 0, 0], [0, 1, 0], 1.6, 0xff6b3d);
  dimRod.visible = false;

  // ---------------- fjord (S10-S12): cliffs, shore houses ----------------
  const fjord = new THREE.Group(); scene.add(fjord);
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x6f6d63, roughness: 0.95, flatShading: true });
  const fGrass = new THREE.MeshStandardMaterial({ color: 0x6e9150, roughness: 0.95, flatShading: true });
  const rFj = rng(44);
  for (const side of [-1, 1]) for (let k = 0; k < 26; k++) {
    const x = -1600 + k * 90 + rFj() * 40, z = side * (430 + rFj() * 120), h = 180 + rFj() * 220, r = 110 + rFj() * 70;
    const m = new THREE.Mesh(rockGeos[k % 6], cliffMat); m.scale.set(r, h, r * 0.8); m.position.set(x, -60, z); m.rotation.y = rFj() * 6; m.castShadow = m.receiveShadow = true; fjord.add(m);
    const g = new THREE.Mesh(rockGeos[(k + 2) % 6], fGrass); g.scale.set(r * 0.8, h * 0.35, r * 0.7); g.position.set(x, -60 + h * 0.78, z + side * 30); g.rotation.y = rFj() * 6; fjord.add(g);
  }
  const fl = [];
  for (let k = 0; k < 30; k++) { const x = -700 + rFj() * 900, z = (rFj() < 0.5 ? -1 : 1) * (330 + rFj() * 40); fl.push(...houseList(x, 2, z, rFj() * 0.5, HC[k % HC.length], { L: 10, W: 7, H: 6 })); }
  colorMesh(fjord, fl);
  // barge carrying the deck
  const barge = new THREE.Group(); scene.add(barge);
  colorMesh(barge, [{ s: [80, 10, 36], p: [0, -2, 0], c: 0x3a3f47 }, { s: [80.4, 1.5, 36.4], p: [0, 3, 0], c: 0xe86a5c }, { s: [10, 9, 10], p: [-30, 7.5, -10], c: 0x9aa1a8 }, { s: [10, 9, 10], p: [30, 7.5, 10], c: 0x9aa1a8 }]);

  // ---------------- tugboats + tow lines + route dots ----------------
  const tugList = [
    { s: [60, 9, 16], p: [0, 0.5, 0], c: 0xb8342c }, { s: [60.4, 1.4, 16.4], p: [0, 4.6, 0], c: 0xf1ede4 },
    { s: [14, 6, 13], p: [-12, 3.5, 0], c: 0xb8342c, ry: Math.PI / 4 },
    { s: [18, 7, 13], p: [12, 8.8, 0], c: 0xf1ede4 }, { s: [12, 4, 12], p: [14, 14.2, 0], c: 0xf1ede4 }, { s: [12.2, 1.6, 12.2], p: [14, 15, 0], c: 0x2d3a46 },
    { s: [3, 7, 3], p: [6, 15, 4], c: 0x2f5fa8 }, { s: [3, 7, 3], p: [6, 15, -4], c: 0x2f5fa8 },
    { s: [1.2, 10, 1.2], p: [-24, 9, 6], c: 0xf2b632 }, { s: [1.2, 10, 1.2], p: [-24, 9, -6], c: 0xf2b632 }, { s: [1.2, 1.2, 13], p: [-24, 14, 0], c: 0xf2b632 },
    { s: [0.8, 9, 0.8], p: [16, 21, 0], c: 0xdddddd },
  ];
  // bow is +x; hull pointed bow
  tugList.push({ s: [11.5, 9, 11.5], p: [30, 0.5, 0], c: 0xb8342c, ry: Math.PI / 4 });
  const convoy = new THREE.Group(); scene.add(convoy);
  const tugSlots = [];
  for (let k = 0; k < 8; k++) tugSlots.push({ x: 330 + (k % 2) * 70 + Math.abs(k - 3.5) * 14, z: (k - 3.5) * 58, front: true, k });
  tugSlots.push({ x: -250, z: 70, front: false, k: 8 }, { x: -250, z: -70, front: false, k: 9 });
  const tugs = tugSlots.map(s => {
    const g = new THREE.Group(); convoy.add(g); colorMesh(g, tugList);
    const attach = s.front ? V3(28 + 0 * s.k, 2, s.z > 0 ? 48.5 : -48.5) : V3(-28, 2, s.z > 0 ? 48.5 : -48.5);
    const from = V3(s.x + (s.front ? -27 : 27), 3, s.z);
    const line = kit.rod(convoy, from.toArray(), attach.toArray(), 0.9, 0xff8a2b);
    g.rotation.y = s.front ? Math.atan2(-(s.z - attach.z) * 0.15, 1) : Math.PI;
    return { g, s, line };
  });
  const routeDots = []; const dotMat = new THREE.MeshStandardMaterial({ color: 0xff6b3d, emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 2, 16), dotMat); m.position.set(180 + k * 95, 1, Math.sin(k * 0.3) * 40); scene.add(m); routeDots.push(m); }
  const fieldFlag = new THREE.Group(); scene.add(fieldFlag);
  kit.box(fieldFlag, [3, 90, 3], 0xdddddd, [0, 0, 0]); kit.box(fieldFlag, [40, 22, 1.5], 0xff6b3d, [21, 66, 0]);
  fieldFlag.position.set(180 + 26 * 95, 0, 0);

  // ---------------- height comparison ghosts (S18) ----------------
  const eiffel = new THREE.Group(); scene.add(eiffel);
  const EIF_H = 330, ew = y => 62 * Math.pow(1 - y / EIF_H, 1.9) + 2;
  mc.forEach(([sx, sz]) => { for (let y = 0; y < EIF_H - 20; y += 20) kit.rod(eiffel, [sx * ew(y), y, sz * ew(y)], [sx * ew(y + 20), y + 20, sz * ew(y + 20)], 2.2, 0xa8673f); });
  [57, 115, 276].forEach(y => kit.box(eiffel, [ew(y) * 2 + 8, 5, ew(y) * 2 + 8], 0xa8673f, [0, y, 0]));
  kit.rod(eiffel, [0, EIF_H - 30, 0], [0, EIF_H, 0], 1.4, 0xa8673f);
  for (let y = 0; y < 270; y += 30) mc.forEach(([sx, sz], k) => { const [nx, nz] = mc[(k + 1) % 4]; kit.rod(eiffel, [sx * ew(y), y, sz * ew(y)], [nx * ew(y + 30), y + 30, nz * ew(y + 30)], 0.9, 0xc07a4c); });
  const empire = new THREE.Group(); scene.add(empire);
  const el = [{ s: [130, 25, 60], p: [0, 12.5, 0], c: 0x7f93ad }, { s: [70, 240, 50], p: [0, 25 + 120, 0], c: 0x8aa0bb }, { s: [56, 60, 40], p: [0, 265 + 30, 0], c: 0x8aa0bb }, { s: [40, 30, 30], p: [0, 325 + 15, 0], c: 0x8aa0bb }, { s: [24, 26, 22], p: [0, 355 + 13, 0], c: 0x9fb3cc }, { s: [8, 12, 8], p: [0, 381 + 6, 0], c: 0x9fb3cc }];
  for (let k = 0; k < 20; k++) el.push({ s: [70.5, 1.2, 50.5], p: [0, 35 + k * 12, 0], c: 0x5c6f88 });
  colorMesh(empire, el);
  kit.rod(empire, [0, 393, 0], [0, 443.2, 0], 1.4, 0x9fb3cc);
  // cutaway backdrop: deep water behind the comparison
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(9000, 2400), new THREE.MeshBasicMaterial({ color: 0xcfe4f6, fog: false }));
  backdrop.position.set(0, 1200, -2400); scene.add(backdrop);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.3);

  // ---------------- overlays (HUD-placed so they stay out of the caption band, NDC |y| < 0.16) ----------------
  const hud = [];
  const LB = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 4, { color, stroke: 'rgba(12,22,34,0.9)' });
  const H = (spr, sx, sy, frac, t0, t1) => { hud.push({ spr, sx, sy, frac, t0, t1 }); spr.visible = false; return spr; };
  const t300 = at(/^300/, 0) ?? at(/^three/, 0) ?? 1.3;
  H(LB('300 m deep'), 0, 0.7, 0.11, t300, T0(1));
  H(LB('STEEL ON PILES'), 0, 0.72, 0.085, T0(1) + 0.4, T0(2));
  H(LB('SOFT CLAY', '#ffe08a'), 0, -0.62, 0.1, T0(3) + 1.6, T0(4));
  H(LB('NO PILES. JUST WEIGHT.'), 0, 0.72, 0.075, T0(4) + 1.9, T0(5));
  const cellCount = H(liveLabel(scene, [0, 0, 0], 4, { maxChars: 9, stroke: 'rgba(12,22,34,0.9)' }), 0, 0.72, 0.1, T0(5) + 0.3, T0(6));
  H(LB('4 HOLLOW LEGS', '#ffe08a'), 0, 0.3, 0.07, T0(5) + 3.2, T0(6));
  H(LB('walls 1 m+ thick'), 0, 0.72, 0.085, (at(/metre|meter/, T0(6)) ?? T0(6) + 3.4) - 0.3, T0(7));
  H(LB('SLIPFORM'), 0, 0.74, 0.1, T0(8) + 0.2, T0(9));
  H(LB('DAY & NIGHT, NONSTOP', '#ffe08a'), 0, 0.3, 0.07, (at(/day/, T0(8)) ?? T0(8) + 2.4) - 0.1, T0(9));
  const t369 = at(/^369/, T0(9)) ?? at(/^three/, T0(9)) ?? T0(9) + 1.4;
  H(LB('369 m of concrete'), 0, 0.74, 0.09, t369, T0(10));
  H(LB('DEEP FJORD'), 0, 0.74, 0.09, T0(10) + 0.4, T0(11));
  const t200 = at(/^200/, T0(12)) ?? at(/^two/, T0(12)) ?? T0(12) + 2.2;
  H(LB('≈ 200 km'), 0, 0.74, 0.11, t200 - 0.1, T0(13));
  const tugCount = H(liveLabel(scene, [0, 0, 0], 4, { maxChars: 8, stroke: 'rgba(12,22,34,0.9)' }), 0, 0.74, 0.09, T0(11) + 0.1, T0(12));
  const dayCount = H(liveLabel(scene, [0, 0, 0], 4, { maxChars: 8, stroke: 'rgba(12,22,34,0.9)' }), 0, 0.76, 0.09, T0(13) + 0.6, T0(14));
  const tTall = at(/tallest/, T0(13)) ?? T0(13) + 3;
  H(LB('TALLEST OBJECT EVER MOVED', '#ffe08a'), 0, 0.36, 0.065, tTall, T0(14));
  H(kit.bubble(scene, 'I DID THAT!', [0, 0, 0], 3), -0.3, 0.3, 0.16, (at(/credit/, T0(14)) ?? T0(14) + 2.4) - 0.2, T0(15));
  H(LB('SEAWATER IN'), 0, 0.74, 0.1, T0(16) + 0.3, T0(17));
  const t36 = at(/^36/, T0(17)) ?? at(/^thirty/, T0(17)) ?? T0(17) + 1.4;
  H(LB('36 m into clay'), 0, 0.74, 0.1, t36, T0(18));
  const t472 = at(/^472/, T0(18)) ?? at(/^four/, T0(18)) ?? T0(18) + 1.8;
  const tEif = at(/Eiffel/, T0(18)) ?? T0(18) + 4, tEmp = at(/Empire/, T0(18)) ?? T0(18) + 5.5;
  H(LB('472 m'), 0, 0.82, 0.12, t472, T0(19));
  H(LB('Eiffel Tower 330 m', '#ffc59a'), 0, -0.5, 0.065, tEif, T0(19));
  H(LB('Empire State 443 m', '#bcd6ff'), 0, -0.78, 0.065, tEmp, T0(19));
  H(LB('TROLL A'), 0, 0.8, 0.13, T0(19) + 0.4, T0(20) + 0.6);
  H(LB('Norwegian North Sea · 1995', '#ffe08a'), 0, 0.3, 0.065, T0(19) + 0.9, T0(20) + 0.6);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 3), -0.55, 0.35, 0.14, T0(20) + 0.8, 1e9);

  // ---------------- helpers ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 140, y + 230, z + 160); };
  const skyCol = new THREE.Color(P.skyHorizon), stormFog = new THREE.Color(0x8a96a2), waterFog = new THREE.Color(0x1f5c7d), nightFog = new THREE.Color(0x26324a);
  const nightSky = new THREE.Color(); let skyTex = scene.background, golden = 0, storm = 1, night = 0, cutaway = false;
  const towX = t => t < T0(13) ? 0 : t < T0(15) ? 7 * (t - T0(13)) : 0;
  const T_SLAM = T0(4) + 1.55;
  const T_HIT = T0(2) + 0.25;
  const fillK = t => prog(t, T0(16) + 0.2, D(16) - 0.4, ease.inOut);

  // ---------------- timeline ----------------
  on(t => {
    if (scene.background && scene.background.isColor) scene.background = skyTex;
    // where are we?
    const FIELD = t < T0(5) || t >= T0(15), DOCK = inS(t, 5, 10), FJORD = inS(t, 10, 13), TOW = inS(t, 13, 15);
    storm = FIELD ? (t >= T0(19) ? 0.7 : 1) : TOW ? 0.7 : 0;
    cutaway = inS(t, 18, 19);
    seaA = lerp(1.6, 5.2, storm);
    sea.visible = !DOCK; farSea.visible = !DOCK;
    dock.visible = DOCK; fjord.visible = FJORD || (TOW && towX(t) < 30 && false);
    bed.visible = !DOCK; seabedRocks.visible = FIELD;
    rogue = inS(t, 1, 3) ? { x0: -40, v: 34, t0: T_HIT, h: 9 } : null;
    golden = prog(t, T0(19) - 0.2, 1.4);
    if (t >= T0(19) - 0.3) { setGolden(golden); skyTex = scene.background; }
    night = DOCK ? Math.sin(Math.PI * prog(t, T0(8) + 0.3, D(8) - 0.2, ease.linear)) * 0.85 : 0;
    seaMat.color.copy(seaCalm).lerp(seaStorm, storm).lerp(seaGold, golden * 0.7);
    seaMat.opacity = cutaway ? 0.35 : 1;
    bedMat.color.setHex(inS(t, 17, 18) ? 0x7a5f3e : 0x8c7a5e);
    bedMat.opacity = cutaway ? 0.55 : inS(t, 17, 18) ? lerp(1, 0.45, prog(t, T0(17) + 0.1, 0.5)) : 1;
    backdrop.visible = false;
    skirtMat.color.setHex(inS(t, 17, 18) ? 0xffa060 : 0xb8b1a4); skirtMat.emissive.setHex(inS(t, 17, 18) ? 0x6a3010 : 0x000000);
    hemi.intensity = (golden > 0 ? 1.5 - 0.5 * golden : 1.5) * (1 - 0.3 * storm * (FIELD && t < T0(15) ? 1 : 0.5)) * (1 - 0.75 * night);
    sun.intensity = 2.6 * (1 - 0.45 * storm) * (1 - 0.85 * night);
    lightMat.emissiveIntensity = 0.4 + night * 3;

    // naive jacket
    jacket.visible = inS(t, 1, 5) && !(t > T_SLAM - 0.05);
    if (jacket.visible) {
      jacket.scale.y = Math.max(0.01, prog(t, T0(1), 2.6, ease.out));
      const hit = t > T_HIT ? Math.sin((t - T_HIT) * 9) * Math.exp(-(t - T_HIT) * 1.6) * 0.035 : 0;
      const lean = 0.13 * prog(t, T0(3) + 0.3, D(3) - 0.4, ease.inOut);
      const fall = prog(t, T0(4) + 0.1, 1.5, ease.in) * 1.0;
      jacket.rotation.z = hit + lean + fall;
      jacket.position.x = 0 - 18 * prog(t, T0(3) + 0.3, D(3), ease.inOut);
      jCrane.top.rotation.y = Math.sin(t * 0.7) * 1.2;
    }

    // platform state
    let off = -339, px = 0, deckOn = true, showShafts = SHAFT_TOP, rigOn = false, platOn = true, deckLocalX = 0;
    if (t < T0(4)) platOn = false;
    else if (t < T0(5)) { off = SEABED + 260 * (1 - prog(t, T0(4) + 0.35, T_SLAM - T0(4) - 0.35, ease.in)); deckOn = false; showShafts = CELL_TOP; }
    else if (DOCK) {
      off = PIT - SKIRT; deckOn = false;
      if (t < T0(6)) showShafts = lerp(CELL_TOP, 112, prog(t, T0(5) + 3.0, D(5) - 2.9, ease.out));
      else if (t < T0(7)) showShafts = lerp(112, 292, prog(t, T0(6), D(6) + 0.1, ease.inOut));
      else if (t < T0(9)) showShafts = lerp(292, 362, prog(t, T0(7), T1(8) - T0(7), ease.linear));
      else showShafts = lerp(362, SHAFT_TOP, prog(t, T0(9), 0.6));
      rigOn = t > T0(5) + 3.0 && t < T0(9) + 0.6;
    } else if (FJORD) {
      if (t < T0(11)) {
        const t10 = t - T0(10);
        off = lerp(-289, -357, prog(t10, 0.1, 1.6, ease.inOut));
        deckLocalX = lerp(240, 0, prog(t10, 1.6, 1.9, ease.inOut));
        off = lerp(off, -320, prog(t10, 3.6, 1.0, ease.inOut));
      } else off = -320;
    } else if (TOW) { off = -320; px = towX(t); }
    else if (t < T0(17)) { off = lerp(-250, SEABED, inS(t, 16, 17) ? prog(t, T0(16) + 0.3, D(16) - 0.5, ease.inOut) : 0); }
    else if (t < T0(18)) { off = lerp(SEABED, SEABED - SKIRT, prog(t, T0(17) + 0.3, D(17) - 0.5, ease.inOut)); }
    plat.visible = platOn; plat.position.set(px, off, 0);
    setShaftH(showShafts); placeRigs(t, rigOn && plat.visible);
    deckG.visible = deckOn && platOn; deckG.position.x = deckLocalX;
    beacon.material.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin(t * 5));
    dCrane.top.rotation.y = Math.sin(t * 0.5) * 0.8;
    // cell pop-in (S5) and x-ray ballast (S15-S16)
    cells.forEach((c, n) => {
      if (DOCK && t < T0(6)) { const k = prog(t, T0(5) + 0.25 + n * 0.14, 0.35, ease.back); c.g.visible = k > 0.01; c.g.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); }
      else { c.g.visible = true; c.g.scale.set(1, 1, 1); }
      const xr = inS(t, 15, 17);
      c.ball.visible = xr && fillK(t) > 0.01; c.ball.scale.y = Math.max(0.01, 39 * fillK(t) * (0.85 + 0.15 * Math.sin(n * 1.7)));
    });
    cellMat.opacity = inS(t, 15, 17) ? 0.42 : 1; cellMat.depthWrite = !inS(t, 15, 17);
    const nCells = DOCK ? cells.filter((c, n) => t >= T0(5) + 0.25 + n * 0.14).length : 19;
    cellCount.userData.set(nCells === 1 ? '1 CELL' : `${nCells} CELLS`);

    // dock life
    dockCars.forEach(c => { const u = ((t * 14 + c.n * 110) % 880) - 440; if (c.n % 2) { c.g.position.set(-200 + 3, LAND, u); c.g.rotation.y = Math.PI / 2; } else { c.g.position.set(u - 200, LAND, 160 + 3); c.g.rotation.y = 0; } });
    dockPeople.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 0.9 + n) * 4; });
    dockCranes.forEach((c, n) => { const a = t * 0.4 + n * 2; c.aim(Math.cos(a) * 60, 40 + Math.sin(t + n) * 10, Math.sin(a) * 60); });
    dimRod.visible = inS(t, 9, 10) && t > t369 - 0.2;
    if (dimRod.visible) { dimRod.position.set(-95, PIT, 95); dimRod.userData.len = SHAFT_TOP - SKIRT; kit.growRod(dimRod, prog(t, t369 - 0.2, 0.8, ease.out)); }

    // fjord barge
    barge.visible = FJORD && t < T0(11);
    if (barge.visible) { const t10 = t - T0(10); barge.position.set(lerp(240, 0, prog(t10, 1.6, 1.9, ease.inOut)) + (t10 > 3.6 ? lerp(0, 160, prog(t10, 3.8, 1.2, ease.inOut)) : 0), waveY(0, 0, t, 0.7) - 0.5 - 0 * 1, 0); }

    // tugs: pop into formation in S11, tow through S14
    convoy.visible = inS(t, 11, 15);
    convoy.position.x = px;
    tugs.forEach((g, n) => {
      const k = t < T0(13) ? prog(t, T0(11) + 0.05 + n * 0.07, 0.35, ease.back) : 1;
      const wx = px + g.s.x, wz = g.s.z;
      g.g.visible = k > 0.01; g.g.scale.setScalar(Math.max(0.01, k));
      g.g.position.set(g.s.x + (TOW ? Math.sin(t * 0.7 + n) * 3 : 0), waveY(wx, wz, t) + 0.2, g.s.z);
      g.g.rotation.x = Math.sin(t * 1.7 + n) * 0.06 * (0.3 + storm); g.g.rotation.z = Math.sin(t * 1.3 + n * 2) * 0.04 * (0.3 + storm);
      g.line.visible = k > 0.98;
    });
    routeDots.forEach((m, k) => { m.visible = inS(t, 12, 13); if (m.visible) kit.popScale(m, prog(t, T0(12) + 0.3 + k * 0.12, 0.3, ease.back)); m.position.y = 1 + Math.sin(t * 2 + k) * 0.5; });
    fieldFlag.visible = inS(t, 12, 13) && t > T0(12) + 0.3 + 26 * 0.12;

    // ghosts for the height comparison
    eiffel.visible = cutaway && t >= tEif - 0.3; empire.visible = cutaway && t >= tEmp - 0.3;
    eiffel.position.set(-205, SEABED - SKIRT, 40); empire.position.set(205, SEABED - SKIRT, 40);
    if (eiffel.visible) eiffel.scale.set(1, Math.max(0.01, prog(t, tEif - 0.3, 0.9, ease.out)), 1);
    if (empire.visible) empire.scale.set(1, Math.max(0.01, prog(t, tEmp - 0.3, 0.9, ease.out)), 1);

    // ---- particle sources per beat ----
    bubbleSrc = []; mudSrc = []; spraySrc = []; fishC = null;
    if (t < T0(1)) { bubbleSrc.push({ p: SEEP, r: 6, rise: 14, size: 0.9 }); fishC = { c: V3(-80, -270, 40), R: 22, speed: 0.6 }; }
    if (inS(t, 3, 4)) { corners.forEach(([sx, sz]) => mudSrc.push({ p: V3(sx * 41 - 18, SEABED, sz * 41), r: 6, t0: T0(3) + 0.5, size: 2.2, loop: true })); fishC = { c: V3(60, -280, 80), R: 18, speed: 0.9 }; }
    if (inS(t, 4, 5) && t > T_SLAM - 0.1) cells.forEach((c, n) => { if (n >= 7) mudSrc.push({ p: V3(c.x * 1.15, SEABED, c.z * 1.15), r: 18, t0: T_SLAM, size: 6, loop: false }); });
    if (inS(t, 15, 17)) { cells.forEach((c, n) => { if (n % 3 === 0) bubbleSrc.push({ p: V3(c.x, off + 80, c.z), r: 5, rise: 10, size: 0.8 }); }); fishC = { c: V3(150, -230, 150), R: 30, speed: 0.5 }; }
    if (inS(t, 17, 18)) fishC = { c: V3(150, -292, 110), R: 16, speed: 0.8 };
    if (inS(t, 18, 19)) fishC = { c: V3(0, -140, 420), R: 60, speed: 0.35 };
    if (inS(t, 4, 5)) fishC = { c: V3(120, -275, 95), R: 18, speed: 0.9 };
    if (inS(t, 17, 18)) cells.forEach((c, n) => { if (n >= 7) mudSrc.push({ p: V3(c.x * 1.12, SEABED, c.z * 1.12), r: 12, t0: T0(17) + 0.3, size: 4, loop: true }); });
    if (inS(t, 1, 3)) spraySrc.push({ p: V3(-12, 4, 0), r: 22, h: 45, t0: T_HIT, dur: 1.6, size: 3.2, loop: false });
    if (TOW) tugs.forEach(g => { if (g.s.front) spraySrc.push({ p: V3(px + g.s.x + 32, 2, g.s.z), r: 7, h: 9, t0: 0, dur: 0.9, size: 1.6, loop: true }); });
    if (t < T0(1)) for (let k = 0; k < 8; k++) spraySrc.push({ p: V3(-560 + k * 55, 3, 175 - k * 14), r: 12, h: 16, t0: 0, dur: 1.2, size: 1.2, loop: true });

    // Gus
    gus.visible = false; gusRope.visible = false;
    if (inS(t, 14, 15)) {
      gus.visible = true;
      const base = V3(px + 46.5, off + SHAFT_TOP + 12.9, 2);
      const tug = Math.sin(t * 6) * 0.5 + 0.5;
      gus.position.set(base.x - tug * 0.6, base.y, base.z);
      gus.rotation.set(0, 0, -0.25 - tug * 0.15); gus.userData.flap(t, tug > 0.7);
      const beak = V3(1.25, 1.5, 0).applyEuler(gus.rotation).add(gus.position);
      gusRope.visible = true; gusRope.position.copy(beak);
      const far = V3(px + 330, 3, 0); const dirv = far.clone().sub(beak); gusRope.userData.len = dirv.length(); gusRope.scale.set(1, dirv.length(), 1);
      gusRope.quaternion.setFromUnitVectors(V3(0, 1, 0), dirv.normalize());
    }
    if (t >= T0(20) - 0.05) {
      gus.visible = true; const k = prog(t, T0(20), 1.5, ease.out);
      const top = V3(-30, -339 + SHAFT_TOP + 12.6 + mastH + 0.8, -30);
      gus.position.set(top.x + lerp(-40, 0, k), top.y + lerp(22, 0, k), top.z + lerp(34, 0, k));
      gus.rotation.set(0, 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }

    // sun focus per beat
    const fx = DOCK ? [0, 60, 0] : FJORD ? [0, 0, 0] : TOW ? [px + 150, 0, 0] : inS(t, 15, 18) || t < T0(5) && t >= T0(3) ? [0, -290, 0] : inS(t, 20, 99) ? [-30, 130, -30] : [0, 0, 0];
    focusSun(...fx);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const SK = V3(-28, 0, 48.5);   // reference shaft for close shots
  // S0 hook: skim low over storm swell through rain, then dive to the empty seabed
  dir.follow(0, (t) => {
    const x = -640 + 95 * t, z = 160 - 25 * t;
    if (t < 3.0) { const y = 7 + waveY(x, z, t) * 0.7; return { pos: [x, y, z], look: [x + 90, -6 + Math.sin(t * 2.2) * 3, z - 30 + Math.sin(t * 1.7) * 12] }; }
    const k = ease.inOut(clamp((t - 3.0) / (T0(1) - 3.0)));
    const y = lerp(7 + waveY(x, z, t) * 0.7, -270, k);
    return { pos: [x, y, z], look: [lerp(x + 90, SEEP.x, k), lerp(-6, SEABED + 8, k), lerp(z - 30, SEEP.z, k)] };
  })
    // S1-S2 jacket rises through the waves; a big wave slams it
    .add({ t0: T0(1), from: { pos: [-170, 9, 140], look: [0, 90, 0] }, to: { pos: [-70, 7, 55], look: [0, 25, 0] }, ease: ease.linear, push: 0, drift: 0.7 })
    // S3 underwater: legs lean, piles pull out of the soft clay
    .add({ t0: T0(3), from: { pos: [110, -280, 130], look: [20, -296, 40] }, to: { pos: [55, -294, 85], look: [10, -298, 40] }, push: 0, drift: 0.9 })
    // S4 jacket falls, concrete base slams down
    .add({ t0: T0(4), from: { pos: [175, -270, 160], look: [0, -262, 0] }, to: { pos: [125, -292, 105], look: [0, -270, 0] }, push: 0, drift: 0.8 })
    // S5 dry dock: cells pop in
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 175, radius2: 115, height: 85, height2: 50, a0: 1.5, a1: -0.2, lookY: 5 }, push: 0 })
    // S6 from the town street: legs outgrow the skyscraper
    .add({ t0: T0(6), from: { pos: [-470, 22, 300], look: [-120, 120, -40] }, to: { pos: [-300, 34, 150], look: [-60, 200, -20] }, ease: ease.linear, push: 0, drift: 0.5 })
    // S7-S8 close on the climbing slipform rig
    .follow(T0(7), (t, u) => { const y = PIT - SKIRT + shaftH; const a = 1.6 + u * 3.4; return { pos: [SK.x + Math.cos(a) * 26, y + 9 - 3 * u, SK.z + Math.sin(a) * 26], look: [SK.x, y - 2, SK.z] }; })
    // S9 wide: the giant towers over the town
    .add({ t0: T0(9), from: { pos: [-560, 40, 420], look: [-80, 150, 0] }, to: { pos: [-380, 190, 300], look: [-40, 170, 0] }, ease: ease.linear, push: 0, drift: 0.6 })
    // S10 fjord: sink, deck slides on, rise
    .add({ t0: T0(10), from: { pos: [230, 25, 190], look: [40, 10, 0] }, to: { pos: [140, 50, 120], look: [10, 25, 0] }, ease: ease.linear, push: 0, drift: 0.7 })
    // S11-S12 aerial: tugs line up, route to the field
    .add({ t0: T0(11), from: { pos: [-150, 90, 200], look: [200, 0, 0] }, to: { pos: [-480, 620, 420], look: [1000, 0, 0] }, ease: ease.inOut, push: 0, drift: 0.5 })
    // S13 tow: low beside a lead tug looking back at the platform
    .follow(T0(13), (t, u) => { const x = towX(t); const g = tugs[4].s; return { pos: [x + g.x + lerp(60, -150, u), 11 + 5 * u + waveY(x + g.x, g.z + 34, t) * 0.4, g.z + 34], look: [x + 20, 40, 0] }; })
    // S14 Gus on the deck edge, pulling
    .follow(T0(14), (t, u) => { const x = towX(t), y = -320 + SHAFT_TOP + 12.6; const a = lerp(2.1, 0.9, u), r = lerp(11, 6.5, u); return { pos: [x + 47 + Math.cos(a) * r * 0.5, y + lerp(3.6, 2.0, u), 2 + Math.sin(a) * r], look: [x + 47, y + 1.2, 2] }; })
    // S15-S16 underwater x-ray: cells fill, the giant sinks
    .add({ t0: T0(15), orbit: { center: [0, -260, 0], radius: 175, radius2: 125, height: 35, height2: -20, a0: 0.9, a1: -0.9, lookY: 10 }, push: 0 })
    // S17 skirts cut into the clay (close at the edge)
    .add({ t0: T0(17), from: { pos: [190, -284, 150], look: [30, -315, 20] }, to: { pos: [115, -296, 80], look: [25, -318, 20] }, push: 0, drift: 0.9 })
    // S18 cutaway height comparison
    .add({ t0: T0(18), from: { pos: [-260, -40, 700], look: [0, -75, 0] }, to: { pos: [230, -90, 600], look: [0, -70, 0] }, ease: ease.linear, push: 0, drift: 0 })
    // S19 golden hero orbit
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 300, radius2: 210, height: 45, height2: 95, a0: 1.4, a1: -0.2, lookY: 55 }, ease: ease.linear, push: 0 })
    // S20 Gus lands on the mast top
    .follow(T0(20), (t, u) => { const top = V3(-30, -339 + SHAFT_TOP + 12.6 + mastH, -30); const a = 0.3 + u * 2.4; return { pos: [top.x + Math.cos(a) * lerp(20, 9, u), top.y + lerp(7, 2.5, u), top.z + Math.sin(a) * lerp(20, 9, u)], look: [top.x, top.y + 0.5, top.z] }; })
    .add({ t0: timing.duration + 0.05, from: { pos: [0, 50, 0], look: [0, 0, 0] }, to: { pos: [0, 50, 0], look: [0, 0, 0] } });

  dir.punch([T0(2), T_SLAM, t300, at(/^19$/, T0(5)), T0(7), t369, t200, at(/^10$|^ten/i, T0(13)), tTall, T0(15), t36, t472, T0(19) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: sea follows camera, underwater look, particles, HUD
  dir.post.push((t, cam) => {
    const cx = Math.round(cam.position.x / SEG) * SEG, cz = Math.round(cam.position.z / SEG) * SEG;
    sea.position.set(cx, 0, cz);
    for (let i = 0; i < seaPos.count; i++) seaPos.setY(i, waveY(seaX[i] + cx, seaZ[i] + cz, t));
    seaPos.needsUpdate = true;
    const under = cam.position.y < waveY(cam.position.x, cam.position.z, t) - 0.5 && !cutaway;
    const snowy = cam.position.y < -2;
    farSea.visible = farSea.visible && !under;
    if (under) { if (!scene.background.isColor) skyTex = scene.background; scene.background = waterFog; scene.fog.color.copy(waterFog); scene.fog.near = 20; scene.fog.far = 520; }
    else {
      scene.background = night > 0.02 ? nightSky.copy(skyCol).lerp(nightFog, night) : cutaway ? waterFog : skyTex;
      if (cutaway) { scene.fog.near = 2500; scene.fog.far = 6000; scene.fog.color.copy(skyCol); }
      else if (golden > 0) { scene.fog.near = 700; scene.fog.far = 3200; }
      else { scene.fog.color.copy(skyCol).lerp(stormFog, storm * 0.8).lerp(nightFog, night); scene.fog.near = lerp(700, 300, storm); scene.fog.far = lerp(3200, 1700, storm); }
    }
    // rain (above water, stormy field)
    const rainOn = !under && storm > 0.6 && t < T0(15) && !cutaway;
    rainIM.visible = rainOn;
    if (rainOn) { rainO.forEach((o, i) => { const y = ((o[1] - t * 55 * (0.8 + o[3] * 0.4)) % 60 + 60) % 60 - 25; tmpP.set(cam.position.x + o[0], cam.position.y + y, cam.position.z + o[2]); tmpQ.setFromEuler(tmpE.set(0.3, 0, 0.25)); tmpS.set(1, 1, 1); tmpM.compose(tmpP, tmpQ, tmpS); rainIM.setMatrixAt(i, tmpM); }); rainIM.instanceMatrix.needsUpdate = true; }
    // marine snow around an underwater camera
    snowIM.visible = snowy;
    if (snowy) { snowO.forEach((o, i) => { const wrap = (v, r) => ((v % r) + r) % r - r / 2; tmpP.set(cam.position.x + wrap(o[0] - cam.position.x + t * 1.5, 90), cam.position.y + wrap(o[1] - cam.position.y + t * (1 + o[3]), 60), cam.position.z + wrap(o[2] - cam.position.z + Math.cos(t * 0.4 + i) * 2, 90)); tmpQ.identity(); tmpS.setScalar(tmpP.distanceTo(cam.position) < 8 ? 0 : 0.6 + o[3]); tmpM.compose(tmpP, tmpQ, tmpS); snowIM.setMatrixAt(i, tmpM); }); snowIM.instanceMatrix.needsUpdate = true; }
    // bubbles
    bubO.forEach((o, i) => {
      const src = bubbleSrc[i % Math.max(1, bubbleSrc.length)];
      if (!src) { bubIM.setMatrixAt(i, zero); return; }
      const ph = ((t * (0.25 + o[1] * 0.2) + o[2]) % 1);
      tmpP.set(src.p.x + Math.cos(o[0]) * src.r * o[3] + Math.sin(t * 3 + i) * 0.8, src.p.y + ph * src.rise * 6, src.p.z + Math.sin(o[0]) * src.r * o[3]);
      tmpQ.identity(); tmpS.setScalar(src.size * (0.5 + o[3]) * (0.6 + ph)); tmpM.compose(tmpP, tmpQ, tmpS); bubIM.setMatrixAt(i, tmpM);
    });
    bubIM.instanceMatrix.needsUpdate = true;
    // mud plumes
    mudO.forEach((o, i) => {
      const src = mudSrc[i % Math.max(1, mudSrc.length)];
      if (!src || t < src.t0) { mudIM.setMatrixAt(i, zero); return; }
      let ph = (t - src.t0) / 2.2 + o[2] * (src.loop ? 1 : 0.15); if (src.loop) ph %= 1; if (ph > 1) { mudIM.setMatrixAt(i, zero); return; }
      const rr = src.r * (0.3 + ph * 1.6) * (0.5 + o[1]);
      tmpP.set(src.p.x + Math.cos(o[0]) * rr, src.p.y + 2 + ph * src.size * 4 * o[3], src.p.z + Math.sin(o[0]) * rr);
      tmpQ.setFromEuler(tmpE.set(o[0], ph * 2, 0)); tmpS.setScalar(src.size * (0.4 + o[3]) * Math.sin(Math.PI * Math.min(1, ph * 1.2 + 0.05))); tmpM.compose(tmpP, tmpQ, tmpS); mudIM.setMatrixAt(i, tmpM);
    });
    mudIM.instanceMatrix.needsUpdate = true;
    // spray
    sprayO.forEach((o, i) => {
      const src = spraySrc[i % Math.max(1, spraySrc.length)];
      if (!src || t < src.t0) { sprayIM.setMatrixAt(i, zero); return; }
      let ph = (t - src.t0) / src.dur + (src.loop ? o[2] : o[2] * 0.2); if (src.loop) ph %= 1; if (ph > 1) { sprayIM.setMatrixAt(i, zero); return; }
      const rr = src.r * (0.2 + ph) * (0.4 + o[1]);
      tmpP.set(src.p.x + Math.cos(o[0]) * rr, src.p.y + waveY(src.p.x, src.p.z, t) + src.h * (0.4 + o[3]) * 4 * ph * (1 - ph), src.p.z + Math.sin(o[0]) * rr);
      tmpQ.setFromEuler(tmpE.set(o[0], ph * 3, 0)); tmpS.setScalar(src.size * (0.5 + o[3]) * Math.pow(1 - ph, 1.2) + 0.001); tmpM.compose(tmpP, tmpQ, tmpS); sprayIM.setMatrixAt(i, tmpM);
    });
    sprayIM.instanceMatrix.needsUpdate = true;
    // fish school
    fishO.forEach((o, i) => {
      if (!fishC) { fishIM.setMatrixAt(i, zero); return; }
      const a = o[0] + t * fishC.speed, R = fishC.R + o[2];
      tmpP.set(fishC.c.x + Math.cos(a) * R, fishC.c.y + o[1] + Math.sin(t * 2 + i) * 0.6, fishC.c.z + Math.sin(a) * R);
      tmpQ.setFromEuler(tmpE.set(0, -a - Math.PI / 2 * Math.sign(fishC.speed), Math.sin(t * 8 + i) * 0.2)); tmpS.setScalar(1 + o[3] * 0.6); tmpM.compose(tmpP, tmpQ, tmpS); fishIM.setMatrixAt(i, tmpM);
    });
    fishIM.instanceMatrix.needsUpdate = true;
    // HUD
    hud.forEach(h => { if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; } placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.4, ease.back)); });
    const nt = tugs.filter((g, n) => t >= T0(11) + 0.05 + n * 0.07).length;
    tugCount.userData.set(`${nt} TUGS`);
    dayCount.userData.set(`DAY ${1 + Math.min(6, Math.floor(prog(t, T0(13) + 0.6, D(13) - 0.8, ease.linear) * 7))}`);
  });

  scene.traverse(o => { if (o.isInstancedMesh) o.frustumCulled = false; });
  sea.frustumCulled = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing checks: close shots must see their subject
  scene.updateMatrixWorld(true);
  const occ = [...seabedRocks.children];
  [['S3 feet', [100, -282, 120], [20, -296, 40]], ['S17 skirt', [105, -300, 100], [30, -318, 30]], ['S0 seep', [-640 + 95 * 4.8, -262, 160 - 25 * 4.8], [SEEP.x, SEABED + 8, SEEP.z]]]
    .forEach(([n, a, b]) => { if (!kit.isClear(occ, a, b, 2)) console.error(`framing: ${n} blocked`); });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && t < timing.duration && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T_HIT, type: 'thud' }, { t: T_SLAM, type: 'thud' }, { t: T0(17) + 0.4, type: 'thud' }, { t: t472, type: 'ding' }, { t: T0(19) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

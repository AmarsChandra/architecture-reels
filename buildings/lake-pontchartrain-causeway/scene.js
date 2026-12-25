// Lake Pontchartrain Causeway: scene + shot list. One block per script sentence (T0(i)).
// Bridge runs along x: north shore (Mandeville, factory) at +x, south shore (Metairie / New Orleans) at -x.
import { withFollow, liveLabel, placeHud, colorMesh, colorGeo, vcMat, spanList, bentList, sailboat, truck, tug, ferry, bargeCrane } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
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
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------------- layout ----------------
  const SL = 17, BW = 10, DECK = 5;               // span length (56 ft), deck width, road height
  const XN = 1400, XS = -1400;                    // north / south shorelines
  const NS = Math.round((XN - XS) / SL);          // spans per bridge (stand-in for the real 2,000+)
  const ZB = [0, -26];                            // bridge 1 (1956) and the twin (1969)
  const sx = i => XN - SL * (i + 0.5), bx = j => XN - SL * j;
  const PILE_BOTTOM = 34;                         // pile tips this far below the road (deep in the mud)
  const iB = Math.round((XN + 60) / SL - 0.5), XB = sx(iB);        // drawbridge span
  const iC = Math.round((XN - 400) / SL - 0.5), XC = sx(iC);       // crossover
  const iG = (() => { let i = Math.round((XN - 40) / SL - 0.5); while (i % 3) i++; return i; })(), XG = sx(iG);   // Gus' lamppost
  const LAMP_H = 8, LZ = BW / 2 - 0.35;
  const GUS_P = V3(XG, DECK + LAMP_H + 0.25, LZ);
  const BED = -6, ZC = 12;
  const XP = -1250;                                // the hand-built pier                         // lake bed, x-ray cut plane (z)

  // ---------------- sea: faceted animated chop that follows the camera ----------------
  const farWater = kit.water(scene, [6000, 6000], [0, -0.35, 0]);
  farWater.material = new THREE.MeshStandardMaterial({ color: 0x5ea6c6, roughness: 0.4, metalness: 0.05 });
  const SEA = 900, SEG = 150, CELL = SEA / SEG;
  const seaGeo = new THREE.PlaneGeometry(SEA, SEA, SEG, SEG); seaGeo.rotateX(-Math.PI / 2);
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6);
  renderer.localClippingEnabled = true;
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x5ea6c6, roughness: 0.42, metalness: 0.05, flatShading: true, clippingPlanes: [cutPlane], side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.receiveShadow = true; scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaLX = new Float32Array(seaPos.count), seaLZ = new Float32Array(seaPos.count);
  for (let i = 0; i < seaPos.count; i++) { seaLX[i] = seaPos.getX(i); seaLZ[i] = seaPos.getZ(i); }
  let waveA = 0.6, storm = 0;
  const waveY = (x, z, t, A) => A * (0.55 * Math.sin(0.11 * x + 0.07 * z - 2.9 * t) + 0.4 * Math.sin(0.19 * x - 0.13 * z - 3.9 * t + 1.3) + 0.35 * Math.sin(0.07 * x + 0.23 * z - 4.6 * t + 0.4) + 0.3 * Math.sin(0.31 * x + 0.27 * z - 6.8 * t) * Math.sin(0.21 * z - 0.17 * x + 2.1 * t));
  const seaCalm = new THREE.Color(0x5ea6c6), seaStorm = new THREE.Color(0x3d5f6e), seaGold = new THREE.Color(0x6f9fb6);
  function updateSea(t, cx, cz) {
    const ox = Math.round(cx / CELL) * CELL, oz = Math.round(cz / CELL) * CELL;
    sea.position.set(ox, 0, oz);
    for (let i = 0; i < seaPos.count; i++) seaPos.setY(i, waveY(seaLX[i] + ox, seaLZ[i] + oz, t, waveA));
    seaPos.needsUpdate = true; seaGeo.computeBoundingSphere();
  }

  // ---------------- x-ray cutaway (water body + soft mud), only during S4 and S8 ----------------
  const xray = new THREE.Group(); scene.add(xray); xray.visible = false;
  const waterCut = new THREE.Mesh(new THREE.BoxGeometry(3000, -BED, ZC + 80), new THREE.MeshStandardMaterial({ color: 0x4f9fc8, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.3 }));
  waterCut.position.set(0, BED / 2, (ZC - 80) / 2); waterCut.renderOrder = 2; xray.add(waterCut);
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x7a5a3c, transparent: true, opacity: 0.62, depthWrite: false, roughness: 1 });
  const mud = new THREE.Mesh(new THREE.BoxGeometry(3000, 40, ZC + 80), mudMat); mud.position.set(0, BED - 20, (ZC - 80) / 2); mud.renderOrder = 3; xray.add(mud);
  [[BED - 0.2, 0x5a3f28, 0.5], [-13, 0x6b4c32, 0.35], [-21, 0x664a30, 0.35], [-31, 0x5f442c, 0.35], [-40, 0x5a3f28, 0.35]].forEach(([y, c, h]) => kit.box(xray, [3000, h, 0.06], c, [0, y - h / 2, ZC + 0.05]));
  // little blobs of shell / silt on the cut face (detail for the close x-ray camera)
  { const r = rng(21), L = []; for (let k = 0; k < 700; k++) L.push({ s: [0.3 + r() * 0.9, 0.2 + r() * 0.35, 0.1], p: [XP - 90 + r() * 180, BED - 0.6 - r() * 30, ZC + 0.08], c: r() < 0.5 ? 0x9a7752 : 0x553c28 });
    for (let k = 0; k < 900; k++) L.push({ s: [0.4 + r() * 1.2, 0.25 + r() * 0.4, 0.1], p: [-1450 + r() * 2900, BED - 1 - r() * 38, ZC + 0.08], c: r() < 0.5 ? 0x8d6b4a : 0x5f4530 }); colorMesh(xray, L); }

  // ---------------- shores ----------------
  const GROUND = 0xa9c07e, SAND = 0xd9c9a3;
  kit.box(scene, [1200, 4, 2400], GROUND, [XN + 600, -2.5, 0]);          // north shore (Mandeville)
  kit.box(scene, [1200, 4, 2400], GROUND, [XS - 600, -2.5, 0]);          // south shore (Metairie)
  kit.box(scene, [14, 2.2, 2400], SAND, [XN + 4, -0.6, 0]); kit.box(scene, [14, 2.2, 2400], SAND, [XS - 4, -0.6, 0]);
  for (const [x0, sgn] of [[XN, 1], [XS, -1]]) {                          // approach embankments up to deck level
    kit.box(scene, [140, DECK - 1.5, 44], 0x9fb377, [x0 + sgn * 70, 1.5, -13]);
    for (const z of ZB) kit.box(scene, [140, 0.1, BW - 1], 0x4d5257, [x0 + sgn * 70, DECK - 0.02, z]);
  }
  kit.city(scene, [XS - 900, -500, XS - 120, 420], { seed: 5, minH: 8, maxH: 75, cell: 26, fill: 0.75 });   // New Orleans side
  kit.city(scene, [XN + 240, -400, XN + 900, 380], { seed: 8, minH: 4, maxH: 14, cell: 22, fill: 0.55 });   // Mandeville
  { const r = rng(3); for (let k = 0; k < 90; k++) { const x = XN + 30 + r() * 240, z = -300 + r() * 600; if (z > -45 && z < 160 && x < XN + 290) continue; kit.tree(scene, [x, 1.5, z], 1.4 + r()); } for (let k = 0; k < 40; k++) kit.tree(scene, [XS - 40 - r() * 80, 1.5, -300 + r() * 600], 1.3 + r()); }

  // ---------------- the causeway: instanced spans, bents, lampposts ----------------
  const spanGeo = colorGeo(spanList(SL, BW)), bentGeo = colorGeo(bentList(BW, PILE_BOTTOM));
  const lampGeo = colorGeo([{ s: [0.3, LAMP_H, 0.3], p: [0, LAMP_H / 2, 0], c: 0x9aa1a8 }, { s: [0.2, 0.2, 2.2], p: [0, LAMP_H - 0.2, -1.1], c: 0x9aa1a8 }, { s: [0.9, 0.35, 0.6], p: [0, LAMP_H - 0.35, -2.1], c: 0xf4e7b0 }, { s: [0.7, 0.5, 0.7], p: [0, 0.25, 0], c: 0x7d848b }]);
  const vm = vcMat();
  const B = ZB.map((z, b) => {
    const span = new THREE.InstancedMesh(spanGeo, vm, NS), bent = new THREE.InstancedMesh(bentGeo, vm, NS + 1);
    const lamps = new THREE.InstancedMesh(lampGeo, vm, Math.ceil(NS / 3));
    [span, bent, lamps].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
    return { z, span, bent, lamps, spanT: new Array(NS).fill(1e9), bentT: new Array(NS + 1).fill(1e9) };
  });
  // placement schedule (time each span / bent lands)
  const B1 = B[0], B2 = B[1];
  for (let i = 0; i < 8; i++) B1.spanT[i] = T0(5) - 1;
  for (let j = 0; j <= 8; j++) B1.bentT[j] = T0(5) - 1;
  B1.bentT[9] = T0(9);
  const N9 = 10;
  for (let k = 0; k < N9; k++) { const tt = T0(9) + 0.75 + k * (D(9) - 1.0) / N9; B1.spanT[8 + k] = tt; B1.bentT[9 + k + 1] = Math.max(T0(9), tt - 0.55); }
  const V10 = 110, XA10 = sx(8 + N9) + 30;                                // S10 camera start x and speed
  const cam10x = t => XA10 - V10 * (t - T0(10));
  for (let i = 8 + N9; i < NS; i++) { const tt = Math.max(T0(10), T0(10) + (XA10 - 120 - sx(i)) / V10); B1.spanT[i] = Math.min(tt, T1(10)); B1.bentT[i + 1] = Math.min(Math.max(T0(10), tt - 0.25), T1(10)); }
  const XT0 = 330, VT = 75;                                               // twin sweep in S13
  for (let i = 0; i < NS; i++) { const tt = Math.max(T0(13) + 0.05, T0(13) + 0.3 + (XT0 + 60 - sx(i)) / VT); B2.spanT[i] = Math.min(tt, T1(13)); }
  for (let j = 0; j <= NS; j++) B2.bentT[j] = Math.min(B2.spanT[Math.min(j, NS - 1)], B2.spanT[Math.max(0, j - 1)]) - 0.2;
  const drop = (t, tp, dur, h) => (t < tp - dur ? null : h * (1 - prog(t, tp - dur, dur, ease.in)));
  const spanUp = (b, i, t) => drop(t, b.spanT[i], b === B1 && i >= 8 && i < 8 + N9 ? 0.6 : 0.35, b === B1 && i >= 8 && i < 8 + N9 ? 10 : 7);
  const builtAt = (b, x, t) => { const i = Math.floor((XN - x) / SL); return i >= 0 && i < NS && t >= b.spanT[i]; };
  let lastKey = '';
  function updateBridges(t) {
    const key = Math.round(t * 30);
    if (key === lastKey) return; lastKey = key;
    B.forEach(b => {
      for (let i = 0; i < NS; i++) {
        const up = spanUp(b, i, t);
        if (up === null || i === iB) b.span.setMatrixAt(i, ZERO);
        else { tmpM.makeTranslation(sx(i), DECK + up, b.z); b.span.setMatrixAt(i, tmpM); }
        if (i % 3 === 0) {
          const li = i / 3;
          if (up === null) b.lamps.setMatrixAt(li, ZERO);
          else { tmpQ.setFromEuler(tmpE.set(0, b === B1 ? 0 : Math.PI, 0)); tmpP.set(sx(i), DECK + up, b.z + (b === B1 ? LZ : -LZ)); tmpS.set(1, 1, 1); tmpM.compose(tmpP, tmpQ, tmpS); b.lamps.setMatrixAt(li, tmpM); }
        }
      }
      for (let j = 0; j <= NS; j++) {
        const up = drop(t, b.bentT[j], 0.3, 12);
        if (up === null || (b === B1 && j === 9 && t < T0(9))) b.bent.setMatrixAt(j, ZERO);
        else { tmpM.makeTranslation(bx(j), DECK + up, b.z); b.bent.setMatrixAt(j, tmpM); }
      }
      b.span.instanceMatrix.needsUpdate = b.bent.instanceMatrix.needsUpdate = b.lamps.instanceMatrix.needsUpdate = true;
    });
  }

  // drawbridge leaves + bascule piers + operator house
  const leaves = B.map(b => {
    const hinge = new THREE.Group(); hinge.position.set(XB + SL / 2, DECK, b.z); scene.add(hinge);
    const leaf = new THREE.Mesh(spanGeo, vm); leaf.position.x = -SL / 2; leaf.castShadow = leaf.receiveShadow = true; hinge.add(leaf);
    const piers = new THREE.Group(); scene.add(piers);
    for (const x of [XB + SL / 2 + 2.2, XB - SL / 2 - 2.2]) { kit.box(piers, [4.4, DECK - 1 - BED, BW + 2], 0xcfcac0, [x, BED, b.z]); kit.box(piers, [4.6, 0.6, BW + 2.2], 0xe8b23a, [x, DECK - 1.1, b.z]); }
    for (const x of [XB + SL / 2 + 0.5, XB - SL / 2 - 0.5]) kit.box(piers, [0.9, 0.5, BW], 0x4d5257, [x, DECK - 0.5, b.z]);
    if (b === B1) { kit.box(piers, [4, 3.4, 4], 0xf4f1ea, [XB + SL / 2 + 2.2, DECK, b.z + BW / 2 + 2.5]); kit.box(piers, [4.1, 1, 4.1], 0x2d3a46, [XB + SL / 2 + 2.2, DECK + 2, b.z + BW / 2 + 2.5]); kit.box(piers, [4.6, 0.4, 4.6], 0xe86a5c, [XB + SL / 2 + 2.2, DECK + 3.4, b.z + BW / 2 + 2.5]); }
    return { hinge, piers, b };
  });
  // crossover between the twins
  const cross = new THREE.Group(); scene.add(cross);
  { const a = V3(XC - 14, 0, ZB[0] - 2), c = V3(XC + 14, 0, ZB[1] + 2), d = c.clone().sub(a), len = d.length();
    const g = colorMesh(cross, [{ s: [len + 6, 0.95, 7.5], p: [0, -0.5, 0], c: 0xd8d4cb }, { s: [len + 6, 0.08, 6.6], p: [0, 0.02, 0], c: 0x4d5257 }, { s: [len + 6, 0.7, 0.4], p: [0, 0.35, 3.6], c: 0xeeebe4 }, { s: [len + 6, 0.7, 0.4], p: [0, 0.35, -3.6], c: 0xeeebe4 }], vm);
    g.position.set((a.x + c.x) / 2, DECK, (a.z + c.z) / 2); g.rotation.y = Math.atan2(-d.z, d.x);
    for (const k of [0.33, 0.67]) { const p = a.clone().lerp(c, k); const bm = colorMesh(cross, bentList(7.5, PILE_BOTTOM), vm); bm.position.set(p.x, DECK, p.z); bm.rotation.y = Math.atan2(-d.z, d.x) + Math.PI / 2; } }

  // ---------------- hook props: channel markers, skiff, gulls ----------------
  const markers = [];
  Array.from({ length: 16 }, (_, k) => [270 - k * 17, (k % 2 ? -1 : 1) * (3.2 + (k % 3) * 1.6), k % 2 ? 0x3f9a5a : 0xe86a5c]).forEach(([x, z, c]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [0.7, 9, 0.7], 0x8a6a4a, [0, -3, 0]); kit.box(g, [2.2, 2.2, 0.2], c, [0, 5.2, 0]); kit.box(g, [1.4, 0.5, 1.4], 0xf4f1ea, [0, 6, 0]);
    markers.push(g);
  });
  const skiff = new THREE.Group(); scene.add(skiff);
  colorMesh(skiff, [{ s: [6, 1.2, 2.2], p: [0, 0.2, 0], c: 0xf1ede4 }, { s: [6.1, 0.3, 2.3], p: [0, 0.8, 0], c: 0x2f5fa8 }, { s: [1.4, 1.2, 1.4], p: [-1, 1.4, 0], c: 0xe8a33a }]);
  kit.person(skiff, [1.2, 0.8, 0]);
  const gulls = [];
  for (let k = 0; k < 7; k++) { const g = kit.pigeon(scene, 0.9); g.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHex() === 0x8d95a3) o.material = kit.mat(0xf4f4f0); }); gulls.push({ g, ph: k * 1.3, z: -14 + k * 5, y: 6 + (k % 3) * 2 }); }

  // ---------------- naive version: car ferry; hand-built pier ----------------
  const fer = ferry(scene, 7);
  const ferryX = t => -760 + 7 * t, FZ = 180;
  const naive = new THREE.Group(); naive.position.set(XP, 0, 0); scene.add(naive);
  const naiveBody = new THREE.Group(); naive.add(naiveBody);
  kit.box(naiveBody, [7, DECK + 1 - BED, 7], 0xcfcac0, [0, BED, 0]);
  kit.box(naiveBody, [9, 1.2, 11], 0xc4bfb4, [0, DECK, 0]);
  { const ring = []; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; ring.push({ s: [1.3, 8.5, 0.3], p: [Math.cos(a) * 8, -1.75, Math.sin(a) * 8], c: k % 2 ? 0x6b6f73 : 0x7d8287, ry: -a + Math.PI / 2 }); } colorMesh(naiveBody, ring); }
  { const sc = []; for (const x of [-5, 5]) for (const z of [-6, 6]) sc.push({ s: [0.25, 12, 0.25], p: [x, 6, z], c: 0xb08a5a }); for (const y of [3, 7, 11]) { sc.push({ s: [10.5, 0.25, 0.25], p: [0, y, 6], c: 0xb08a5a }, { s: [10.5, 0.25, 0.25], p: [0, y, -6], c: 0xb08a5a }, { s: [0.25, 0.25, 12.5], p: [5, y, 0], c: 0xb08a5a }, { s: [0.25, 0.25, 12.5], p: [-5, y, 0], c: 0xb08a5a }); } sc.push({ s: [11, 0.3, 13], p: [0, 7.2, 0], c: 0xc9a46a }); colorMesh(naiveBody, sc); }
  const naiveWorkers = [...kit.crowd(naiveBody, 6, [-4, -5, 4, 5], 7.35, 12), ...kit.crowd(naiveBody, 4, [-6, -7, 6, 7], 1.6, 13)];
  const smallBarge = new THREE.Group(); naive.add(smallBarge); smallBarge.position.set(4, 0, -16);
  colorMesh(smallBarge, [{ s: [14, 1.6, 7], p: [0, 0.2, 0], c: 0x5a5f66 }, { s: [1, 10, 1], p: [3, 5.8, 0], c: 0xf2b632 }, { s: [9, 0.6, 0.6], p: [-1, 10.5, 0], c: 0xf2b632 }, { s: [2.5, 2, 2.5], p: [4, 2, 0], c: 0xe86a5c }]);
  kit.crowd(smallBarge, 3, [-6, -2, 0, 2], 1.0, 4);

  // ---------------- the factory on the north shore ----------------
  const FZL = 70, FX0 = XN + 30, FX1 = XN + 260, GY = 1.5;
  const fac = new THREE.Group(); scene.add(fac);
  kit.box(fac, [FX1 - FX0 + 40, 0.3, 80], 0x8a857c, [(FX0 + FX1) / 2, GY, FZL + 15]);
  kit.box(fac, [16, 0.6, 140], 0xc4bfb4, [XN + 6, GY - 0.3, FZL]);                        // wharf
  for (const z of [FZL - 1.8, FZL + 1.8]) kit.box(fac, [FX1 - XN, 0.35, 0.35], 0x6b6f73, [(XN + FX1) / 2, GY + 0.3, z]);   // rails
  for (const z of [FZL + 30 - 1.2, FZL + 30 + 1.2]) kit.box(fac, [FX1 - XN, 0.35, 0.35], 0x6b6f73, [(XN + FX1) / 2, GY + 0.3, z]);
  { const L = []; for (let x = FX0 + 30; x <= FX1; x += 20) for (const z of [FZL - 14, FZL + 44]) L.push({ s: [0.9, 16, 0.9], p: [x, GY + 8, z], c: 0x7d848b });
    L.push({ s: [FX1 - FX0 - 25, 0.7, 62], p: [(FX0 + 30 + FX1) / 2, GY + 16.3, FZL + 15], c: 0x9aa1a8 });
    for (let x = FX0 + 30; x <= FX1; x += 20) L.push({ s: [0.6, 1.2, 62], p: [x, GY + 15.4, FZL + 15], c: 0x7d848b });
    colorMesh(fac, L); }
  const lineSpans = []; for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(spanGeo, vm); m.castShadow = m.receiveShadow = true; fac.add(m); lineSpans.push(m); }
  const pileGeoLying = new THREE.CylinderGeometry(0.75, 0.75, 26, 14, 1, true); pileGeoLying.rotateZ(Math.PI / 2);
  const pileMat = kit.mat(0xd6d1c6, { unique: true }); pileMat.side = THREE.DoubleSide;
  const linePiles = []; for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(pileGeoLying, pileMat); m.castShadow = true; fac.add(m); linePiles.push(m); }
  const facWorkers = kit.crowd(fac, 26, [XN + 20, FZL + 5, FX1, FZL + 24], GY + 0.2, 31);
  // gantry crane over the casting line
  const gantry = new THREE.Group(); fac.add(gantry);
  colorMesh(gantry, [{ s: [1.2, 14, 1.2], p: [0, 7, -9], c: 0xf2b632 }, { s: [1.2, 14, 1.2], p: [0, 7, 9], c: 0xf2b632 }, { s: [1.6, 1.6, 20], p: [0, 14.4, 0], c: 0xf2b632 }, { s: [2.4, 1.4, 2.4], p: [0, 13.4, 0], c: 0x555b61 }]);
  const gRope = [kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0x333333), kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0x333333)];
  const heroSpan = new THREE.Mesh(spanGeo, vm); heroSpan.castShadow = true; scene.add(heroSpan);
  const XH7 = XN + 130;
  // loading barge at the wharf
  const wharfBarge = new THREE.Group(); scene.add(wharfBarge);
  colorMesh(wharfBarge, [{ s: [36, 2.2, 13], p: [0, 0.1, 0], c: 0x5a5f66 }]);
  for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(spanGeo, vm); m.position.set(0, 2.8 + k * 1.75, 0); wharfBarge.add(m); }
  const tug1 = tug(scene, 0xe86a5c);

  // ---------------- S8: hero hollow piles being driven ----------------
  const XH8 = bx(9);
  const hero8 = new THREE.Group(); scene.add(hero8);
  const PLEN = PILE_BOTTOM - 1.6;
  const hp = [];
  for (const z of [-BW / 2 + 2.6, BW / 2 - 2.6]) {
    const g = new THREE.Group(); g.position.set(XH8, 0, z); hero8.add(g);
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, PLEN, 18, 1, true), pileMat); outer.position.y = -PLEN / 2; outer.castShadow = true; g.add(outer);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, PLEN, 18, 1, true), kit.mat(0x3a3d40, { unique: true })); inner.material.side = THREE.BackSide; inner.position.y = -PLEN / 2; g.add(inner);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 18), kit.mat(0xe6e1d6, { unique: true })); ring.material.side = THREE.DoubleSide; ring.rotation.x = -Math.PI / 2; g.add(ring);
    const hammer = kit.box(g, [1.5, 2.4, 1.5], 0x3a3f47, [0, 0.3, 0]);
    hp.push({ g, hammer });
  }
  const capH = kit.box(hero8, [1.5, 1.0, BW - 1.6], 0xc4bfb4, [XH8, DECK - 1.6, 0]);
  const crane8 = bargeCrane(scene, 30); crane8.g.position.set(XH8 - 2, 0, -17);
  const rope8 = [kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.1, 0x333333), kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.1, 0x333333)];

  // ---------------- S9: barge crane sets spans ----------------
  const crane9 = bargeCrane(scene, 30);
  const rope9 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.1, 0x333333);
  const hook9 = kit.box(scene, [1.2, 1.2, 1.2], 0x333333, [0, 0, 0], { center: true });
  const supply = new THREE.Group(); scene.add(supply);
  colorMesh(supply, [{ s: [36, 2.2, 13], p: [0, 0.1, 0], c: 0x5a5f66 }]);
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(spanGeo, vm); m.position.set(0, 2.8 + k * 1.75, 0); supply.add(m); }
  const tug2 = tug(scene, 0x4f8fd6);
  const workers9 = kit.crowd(scene, 5, [0, -3, 8, 3], DECK, 51);

  // ---------------- traffic ----------------
  const CARC = P.cars;
  const pool = [];
  for (let k = 0; k < 44; k++) pool.push({ g: kit.car(scene, [0, 0, 0], CARC[k % CARC.length], 0), b: k % 2, lane: (k >> 1) % 2, x0: (k * 97.3) % 600, v: 13 + (k * 7) % 8 });
  const jam = [];
  const XJ = 700;
  for (let k = 0; k < 36; k++) jam.push({ g: kit.car(scene, [0, 0, 0], CARC[(k * 3) % CARC.length], 0), lane: k % 2, x0: XJ - 100 + (k >> 1) * 6.2 + (k % 2) * 2.5 });
  const placeCar = (g, x, z, dirn, y = DECK) => { g.position.set(x, y, z); g.rotation.set(0, dirn > 0 ? 0 : Math.PI, 0); };
  // emergency trucks (S19)
  const trucks = [0, 1].map(k => { const tr = truck(scene, 0xe23d2e, 0xf6f4ef); const bar = kit.box(tr, [0.8, 0.5, 2.2], 0xff3a2a, [5.4, 3.3, 0], { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 }); return { g: tr, bar }; });
  // crossover beat (S17): stalled car + tow truck
  const stalled = kit.car(scene, [0, 0, 0], 0xe86a5c, 0);
  const hazards = [kit.box(stalled, [0.3, 0.3, 0.4], 0xffa400, [-2.15, 0.6, 0.6], { unique: true, emissive: 0xffa400, emissiveIntensity: 0 }), kit.box(stalled, [0.3, 0.3, 0.4], 0xffa400, [-2.15, 0.6, -0.6], { unique: true, emissive: 0xffa400, emissiveIntensity: 0 })];
  const tow = truck(scene, 0xf2c14e, 0xf2c14e); tow.scale.set(0.75, 0.75, 0.9);
  const towBar = kit.box(tow, [0.8, 0.5, 2.2], 0xffa400, [5.4, 3.3, 0], { unique: true, emissive: 0xffa400, emissiveIntensity: 0 });
  const crossPath = new THREE.CatmullRomCurve3([V3(XC + 150, DECK, 2.3), V3(XC + 40, DECK, 2.3), V3(XC - 6, DECK, 1.5), V3(XC - 16, DECK, -1.5), V3(XC - 10, DECK, -7), V3(XC, DECK, -13), V3(XC + 10, DECK, -19), V3(XC + 18, DECK, -24.5), V3(XC + 30, DECK, ZB[1] - 2.3), V3(XC + 160, DECK, ZB[1] - 2.3)]);
  const CPL = crossPath.getLength();
  const sStall = (crossPath.getUtoTmapping(0, 0), (() => { let best = 0, bd = 1e9; for (let k = 0; k <= 400; k++) { const p = crossPath.getPointAt(k / 400); const d = Math.abs(p.x - (XC + 34)) + Math.abs(p.z - 2.3) * 3; if (d < bd) { bd = d; best = k / 400; } } return best; })());
  const placeOnPath = (g, s) => { const p = crossPath.getPointAt(clamp(s, 0, 1)), tg = crossPath.getTangentAt(clamp(s, 0, 1)); g.position.copy(p); g.rotation.set(0, Math.atan2(-tg.z, tg.x), 0); };

  // drawbridge boat (S14)
  const sail = sailboat(scene, 0xffffff, 17);
  const sail2 = sailboat(scene, 0xe86a5c, 15);

  // Gus
  const gus = kit.pigeon(scene, 1.5);

  // rain (storm)
  const NR = 500, rainIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.6, 0.05), new THREE.MeshBasicMaterial({ color: 0xd8e2ea, transparent: true, opacity: 0.55 }), NR);
  rainIM.frustumCulled = false; scene.add(rainIM);
  const rR = rng(77), rainO = Array.from({ length: NR }, () => [(rR() - 0.5) * 60, rR() * 50, (rR() - 0.5) * 60, rR()]);

  // ---------------- overlays (HUD-placed, out of the caption band: NDC -0.16..0.16) ----------------
  const hud = [];
  const H = (spr, sx_, sy, frac, t0, t1) => { hud.push({ spr, sx: sx_, sy, frac, t0, t1 }); spr.visible = false; return spr; };
  const lbl = (txt, color) => kit.label(scene, txt, [0, 0, 0], 4, color ? { color } : {});
  const t56 = at(/^56/, T0(7)) ?? T0(7) + 1.5, t90 = at(/^90/, T0(8)) ?? T0(8) + 2.2;
  const t24 = at(/^24/, T0(10)) ?? T0(10) + 2, t1956 = at(/1956/, T0(10)) ?? T0(10) + 3.5, t14 = at(/^14/, T0(10)) ?? T0(10) + 5;
  const t1969 = at(/1969/, T0(13)) ?? T0(13) + 0.5, t8 = at(/^8$/, T0(16)) ?? T0(16) + 0.6;
  H(kit.bubble(scene, 'Ugh, so slow!', [0, 0, 0], 3), -0.55, 0.3, 0.13, T0(2) + 0.1, T0(3));
  const dayLbl = H(liveLabel(scene, [0, 0, 0], 4, { maxChars: 9 }), 0, 0.72, 0.1, T0(3) + 0.3, T0(4));
  H(lbl('SOFT MUD · NO ROCK'), 0, 0.74, 0.075, T0(4) + 0.8, T0(5));
  H(lbl('ASSEMBLY LINE'), 0, 0.74, 0.09, T0(6) + 0.3, T0(7));
  H(lbl('56 FT SPAN'), 0, 0.74, 0.1, t56, T0(8));
  H(lbl('CAST IN ONE PIECE', '#ffe08a'), 0, -0.7, 0.075, t56 + 1.0, T0(8));
  H(lbl('HOLLOW PILES'), 0, 0.74, 0.09, T0(8) + 0.4, T0(9));
  H(lbl('≈ 90 FT LONG', '#ffe08a'), 0, -0.7, 0.09, t90, T0(9));
  const cnt = H(liveLabel(scene, [0, 0, 0], 4, { maxChars: 12 }), 0, 0.74, 0.09, T0(9) + 0.6, T0(11));
  H(lbl('≈ 24 MILES'), 0, -0.68, 0.1, t24, t1956 - 0.05);
  H(lbl('1956 · IN 14 MONTHS', '#ffe08a'), 0, -0.68, 0.085, t1956, T0(11));
  H(kit.bubble(scene, 'HONK!', [0, 0, 0], 3), 0.05, 0.3, 0.13, T0(11) + 0.6, T0(13));
  H(lbl('TWIN BRIDGE · 1969'), 0, 0.74, 0.085, t1969, T0(14));
  H(lbl('DRAWBRIDGE'), 0, 0.74, 0.09, T0(14) + 0.4, T0(15));
  H(lbl('8 MILES · NO LAND IN SIGHT'), 0, 0.74, 0.065, t8, T0(17));
  H(lbl('CROSSOVER'), 0, 0.74, 0.09, T0(17) + 0.4, T0(18));
  const GUS_UP = T0(18) + 0.4, GUS_DOWN = T1(18) - 0.5;
  H(kit.bubble(scene, 'Land??', [0, 0, 0], 3), -0.5, 0.3, 0.13, GUS_UP + 1.0, GUS_DOWN - 0.4);
  H(kit.bubble(scene, 'Same post?!', [0, 0, 0], 3), -0.5, 0.3, 0.13, GUS_DOWN, T0(19));
  const CLEAR = T0(19) + D(19) * 0.5;
  H(lbl('HURRICANE KATRINA'), 0, 0.74, 0.08, T0(19) + 0.4, CLEAR);
  H(lbl('BACK OPEN FOR CREWS', '#ffe08a'), 0, 0.74, 0.08, CLEAR + 0.3, T0(20));
  H(lbl('LAKE PONTCHARTRAIN CAUSEWAY'), 0, 0.8, 0.065, T0(20) + 0.5, T0(21) + 0.3);
  H(lbl('Louisiana · 1956 & 1969', '#ffe08a'), 0, -0.74, 0.07, T0(20) + 1.0, T0(21) + 0.3);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 3), -0.3, 0.3, 0.13, T0(21) + 0.4, 1e9);

  // ---------------- helpers ----------------
  const fogDay = new THREE.Color(P.skyHorizon), fogStorm = new THREE.Color(0x76828c);
  let golden = 0;
  const gusPath = a => {               // big loop out over the water and back to the same lamppost
    const R = 42, phi = -Math.PI / 2 + 2 * Math.PI * a;
    return V3(XG + R * Math.cos(phi) * 1.1, GUS_P.y - 8.5 * Math.sin(Math.PI * clamp(a)), GUS_P.z + R + R * Math.sin(phi));
  };

  // ---------------- timeline ----------------
  on(t => {
    // storm (S19)
    storm = prog(t, T0(19) - 0.05, 0.4) * (1 - prog(t, CLEAR - 0.6, 1.2));
    golden = prog(t, T0(20) - 0.3, 1.6);
    setGolden(golden);
    waveA = t < T0(1) ? 0.85 : 0.6 + 2.0 * storm;
    const fogFar = t < T0(1) ? 640 : (t >= T0(15) && t < T0(17)) ? 700 : 900;
    if (golden === 0) scene.fog.color.copy(fogDay).lerp(fogStorm, storm);
    scene.fog.near = lerp(260, 70, storm); scene.fog.far = lerp(fogFar, 380, storm);
    hemi.intensity = (golden > 0 ? 1.5 - 0.5 * golden : 1.5) * (1 - 0.35 * storm);
    sun.intensity = 2.6 * (1 - 0.6 * storm);
    seaMat.color.copy(seaCalm).lerp(seaStorm, storm).lerp(seaGold, golden * 0.6); farWater.material.color.copy(seaMat.color);

    // x-ray beats
    const xr = (t >= T0(4) && t < T0(5)) || (t >= T0(8) && t < T0(9));
    xray.visible = xr; cutPlane.constant = xr ? ZC : 1e6; farWater.visible = !xr;
    seaMat.opacity = xr ? 0.55 : 1; seaMat.depthWrite = !xr;

    updateBridges(t);
    leaves.forEach(L => {
      const up = spanUp(L.b, iB, t);
      L.hinge.visible = up !== null; L.piers.visible = t >= L.b.spanT[iB] - 0.4;
      if (up !== null) L.hinge.position.y = DECK + up;
      const lift = t >= T0(14) && t < T0(15) + 0.5 ? Math.sin(Math.PI * clamp((t - T0(14) - 0.2) / (D(14) + 0.2))) : 0;
      L.hinge.rotation.z = -1.25 * ease.smooth(clamp(lift * 1.6));
    });
    cross.visible = t >= B2.spanT[iC];

    // hook props
    markers.forEach((m, k) => { m.visible = t < T0(1); m.rotation.z = Math.sin(t * 1.7 + k) * 0.04; });
    skiff.visible = t < T0(1); { const x = 150 - 5 * t, z = -5; skiff.position.set(x, waveY(x, z, t, waveA) + 0.2, z); skiff.rotation.set(Math.sin(t * 2.3) * 0.12, Math.PI, Math.sin(t * 1.7) * 0.08); }
    gulls.forEach((G, k) => { G.g.visible = t < T0(3);
      if (t >= T0(1)) { const fx = ferryX(t), a = t * (1.1 + k * 0.12) + G.ph; G.g.position.set(fx + 4 + Math.cos(a) * (6 + k), 7 + (k % 3) * 1.5 + Math.sin(t * 2 + k) * 0.6, FZ + Math.sin(a) * (6 + k)); G.g.rotation.y = -a; G.g.userData.flap(t + G.ph, true); return; } const x = 300 - 61 * t - 14 - k * 9 + Math.sin(t + G.ph) * 2; G.g.position.set(x, 2.4 + (k % 3) * 1.1 + Math.sin(t * 2 + G.ph) * 0.5, (k % 2 ? -1 : 1) * (1.6 + (k % 4) * 0.9)); G.g.rotation.y = Math.PI; G.g.userData.flap(t + G.ph, true); });

    // ferry (S1-S2)
    fer.visible = t >= T0(1) - 0.05 && t < T0(3);
    { const x = ferryX(t); fer.position.set(x, waveY(x, FZ, t, waveA) * 0.5 - 0.6, FZ); fer.rotation.set(Math.sin(t * 1.3) * 0.03, 0, Math.sin(t * 0.9) * 0.02); }

    // hand-built pier (S3-S4): workers fuss, then it sinks into the mud
    naive.visible = t >= T0(3) - 0.05 && t < T0(5);
    const sink = prog(t, T0(4) + 0.5, D(4) - 0.7, ease.inOut);
    naiveBody.position.y = -15 * sink; naiveBody.rotation.z = 0.2 * sink; naiveBody.rotation.x = -0.08 * sink;
    naiveWorkers.forEach((p, n) => { p.position.y = (n < 6 ? 7.35 : 1.6) + Math.abs(Math.sin(t * 7 + n)) * 0.25; p.rotation.y = t * (n % 2 ? 1.5 : -1.2); });
    smallBarge.position.y = waveY(XP + 4, -16, t, waveA) * 0.5 - 0.2;
    dayLbl.userData.set(`DAY ${Math.max(1, Math.round(prog(t, T0(3) + 0.3, D(3) - 0.3, ease.in) * 420))}`);

    // factory (S5-S7)
    const facOn = t >= T0(5) - 0.05 && t < T0(8);
    lineSpans.forEach((m, k) => { const u = ((t * 6 + k * 26) % 234); m.position.set(FX1 - 4 - u, GY + 0.5 + 1.6, FZL); m.visible = facOn && !(t >= T0(7) && Math.abs(m.position.x - XH7) < 18); });
    linePiles.forEach((m, k) => { const u = ((t * 7 + k * 34) % 238); m.position.set(FX1 - 13 - u, GY + 1.2, FZL + 30); });
    facWorkers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 0.9 + n) * 4; p.position.y = GY + 0.2 + Math.abs(Math.sin(t * 8 + n)) * 0.12; });
    const gx = XH7 + 34 * (1 - prog(t, T0(5), T0(7) - T0(5) + 0.2, ease.inOut));
    gantry.position.set(gx, GY, FZL);
    const lift7 = prog(t, T0(7) + 0.3, D(7) - 0.5, ease.inOut);
    heroSpan.visible = t >= T0(7) && t < T0(8);
    heroSpan.position.set(XH7, GY + 2.1 + 9 * lift7, FZL); heroSpan.rotation.y = 0.12 * Math.sin(t * 1.3) * lift7;
    gRope.forEach((r, k) => { r.visible = heroSpan.visible; if (r.visible) { const a = V3(gx + (k ? 4 : -4), GY + 13, FZL), b2 = V3(XH7 + (k ? 6 : -6), heroSpan.position.y + 0.4, FZL); r.position.copy(a); r.userData.len = a.distanceTo(b2); r.quaternion.setFromUnitVectors(V3(0, 1, 0), b2.clone().sub(a).normalize()); r.scale.y = r.userData.len; } });
    wharfBarge.position.set(XN - 14, waveY(XN - 14, FZL, t, 0.4) * 0.4 - 0.3, FZL); wharfBarge.visible = facOn;
    tug1.visible = facOn || (t >= T0(9) && t < T0(10)); { const x = XN - 42 + Math.sin(t * 0.4) * 3; tug1.position.set(x, -0.2, FZL + 12); }

    // hero piles (S8): hammered down step by step
    hero8.visible = t >= T0(8) - 0.05 && t < T0(9);
    crane8.g.visible = hero8.visible;
    const pp = prog(t, T0(8) + 0.5, D(8) - 0.9, ease.linear), NH = 9, ph = pp * NH, hit = Math.floor(ph), fr = ph - hit;
    const depth = 21 * (Math.min(NH, hit + ease.out(clamp(fr * 4))) / NH);
    hp.forEach((h, k) => {
      h.g.position.y = DECK - 1.6 + 21 - depth;
      const bounce = pp >= 1 ? 6 : 2.2 * Math.sin(Math.PI * clamp((fr - 0.25) / 0.75));
      h.hammer.position.y = 1.6 + bounce; h.hammer.visible = pp < 1 || t < T1(8) - 0.3;
    });
    capH.visible = pp >= 1; if (capH.visible) kit.popScale(capH, prog(t, T0(8) + D(8) - 0.4, 0.35, ease.back));
    { crane8.g.position.y = waveY(XH8, -17, t, waveA) * 0.3 - 0.4; crane8.turret.rotation.y = -Math.PI / 2; crane8.boom.rotation.z = 1.1;
      const tip = crane8.tip();
      rope8.forEach((r, k) => { const h = hp[k]; const a = tip.clone().add(V3(0, 0, k ? 1 : -1)), b2 = V3(XH8, h.g.position.y + h.hammer.position.y + 1.6, h.g.position.z);
        r.visible = hero8.visible; r.position.copy(a); r.quaternion.setFromUnitVectors(V3(0, 1, 0), b2.clone().sub(a).normalize()); r.scale.y = a.distanceTo(b2); }); }

    // S9: crane barge follows the front, lowering span after span
    const on9 = t >= T0(9) - 0.05 && t < T0(10);
    crane9.g.visible = on9; rope9.visible = on9; hook9.visible = on9; supply.visible = on9; tug2.visible = on9; workers9.forEach(p => (p.visible = on9));
    if (on9) {
      let k = 0; for (let q = 0; q < N9; q++) if (t >= B1.spanT[8 + q] - 0.95) k = q;
      const iN = 8 + k, xs = sx(iN), up = spanUp(B1, iN, t);
      const bx_ = lerp(sx(8) - 2, sx(8 + N9 - 1) - 2, prog(t, T0(9), D(9), ease.linear));
      crane9.g.position.set(bx_ - 8, waveY(bx_, 21, t, waveA) * 0.3 - 0.4, 21);
      const tgt = V3(xs, DECK + (up === null ? 10 : up) + 2.2, 0);
      const base = V3(crane9.g.position.x + 2, 0, 21);
      crane9.turret.rotation.y = Math.atan2(-(tgt.z - base.z), tgt.x - base.x);
      const reach = Math.hypot(tgt.x - base.x, tgt.z - base.z) - 2.5; crane9.boom.rotation.z = Math.acos(clamp(reach / 30, 0.1, 0.95));
      const tip = crane9.tip(); const hy = up === null ? DECK + 12 : DECK + up + 2.2;
      hook9.position.set(tip.x, hy, tip.z); rope9.position.copy(tip); rope9.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(0, -1, 0)); rope9.scale.y = Math.max(0.1, tip.y - hy);
      supply.position.set(bx_ + 6, waveY(bx_, -20, t, waveA) * 0.3 - 0.4, -20); tug2.position.set(bx_ + 30, -0.2, -20);
      workers9.forEach((p, n) => { p.position.set(sx(7 + B1.spanT.slice(8, 8 + N9).filter(x => t >= x).length) + 4 - n * 1.6, DECK + Math.abs(Math.sin(t * 7 + n)) * 0.15, -2 + (n % 3) * 1.8); });
    }
    const nSpans = Math.round(lerp(9, 2243, prog(t, T0(9) + 0.6, (t1956 - 0.4) - (T0(9) + 0.6), ease.in)));
    cnt.userData.set(`${nSpans.toLocaleString('en-US')} SPANS`);

    // traffic
    const camX = camera.position.x;
    const twinDone = t >= T1(13);
    const trafficOn = t >= T0(11) && !(t >= T0(19) && t < CLEAR + 0.4);
    pool.forEach(c => {
      const b = B[c.b];
      const dirn = c.b === 0 ? (twinDone ? -1 : (c.lane ? 1 : -1)) : 1;
      const z = b.z + (c.lane ? -2.3 : 2.3) * (c.b === 0 ? 1 : -1);
      const rel = ((c.x0 + dirn * c.v * t - camX + 300) % 600 + 600) % 600 - 300;
      const x = camX + rel;
      let vis = trafficOn && builtAt(b, x, t) && (c.b === 0 || twinDone) && !(t >= T0(11) && t < T0(13));
      if (t >= T0(14) && t < T0(15) + 0.5 && Math.abs(x - XB) < SL * 1.5) vis = false;
      if (t >= T0(17) && t < T0(18) && Math.abs(x - XC) < 80) vis = false;
      c.g.visible = vis; if (vis) placeCar(c.g, x, z, dirn);
    });
    jam.forEach((c, n) => { const on = t >= T0(11) - 0.05 && t < T0(13); c.g.visible = on; if (on) { const creep = 1.4 * (t - T0(11)) + 0.4 * Math.sin(t * 2 + n); placeCar(c.g, c.x0 - (c.lane ? 0 : creep), c.lane ? 2.3 : -2.3, c.lane ? -1 : 1, DECK + Math.abs(Math.sin(t * 9 + n)) * 0.05); } });

    // drawbridge boats (S14)
    const on14 = t >= T0(14) - 0.05 && t < T0(15);
    sail.visible = sail2.visible = on14;
    { const z = lerp(70, -90, prog(t, T0(14) + 0.6, D(14) - 0.4, ease.linear)), x = XB - 1; sail.position.set(x, waveY(x, z, t, waveA) * 0.6, z); sail.rotation.set(Math.sin(t * 2) * 0.06, Math.PI / 2, 0);
      const z2 = z + 34; sail2.position.set(x + 1.5, waveY(x, z2, t, waveA) * 0.6, z2); sail2.rotation.set(Math.sin(t * 2.4) * 0.06, Math.PI / 2, 0); }

    // crossover (S17)
    const on17 = t >= T0(17) - 0.05 && t < T0(18);
    stalled.visible = tow.visible = on17;
    if (on17) {
      const blink = Math.sin(t * 12) > 0 ? 2.2 : 0; hazards.forEach(h => (h.material.emissiveIntensity = blink)); towBar.material.emissiveIntensity = Math.sin(t * 9) > 0 ? 2 : 0;
      const arrive = prog(t, T0(17) + 0.1, 1.5, ease.out), go = prog(t, T0(17) + 1.8, D(17) - 1.8, ease.in);
      const dS = 7.5 / CPL, run = go * Math.min(0.6, 1 - sStall - dS - 0.02);
      placeOnPath(stalled, sStall + run);
      placeOnPath(tow, lerp(0.0, sStall + dS, arrive) + run);
      tow.position.z += go === 0 && arrive < 0.9 ? -2.6 * Math.sin(Math.PI * arrive) : 0;   // swing out to pass the stalled car
    }

    // emergency trucks (S19)
    trucks.forEach((tr, k) => { const on = t >= CLEAR - 0.2 && t < T0(20); tr.g.visible = on; if (on) { const x = -300 - 26 * (CLEAR - T0(19)) + 28 - 40 * (t - CLEAR) - k * 16; placeCar(tr.g, x, 2.3 - k * 4.6, -1); tr.bar.material.emissiveIntensity = Math.sin(t * 14 + k * 2) > 0 ? 2.5 : 0.2; } });

    // Gus: perched (S17 end), loop flight (S18), perched for the finale
    gus.visible = t >= T0(18) - 0.05;
    if (gus.visible) {
      const a = prog(t, GUS_UP, GUS_DOWN - GUS_UP, ease.smooth);
      if (t < GUS_UP || t >= GUS_DOWN) {
        gus.position.copy(GUS_P); gus.rotation.set(0, t >= GUS_DOWN ? Math.PI * 0.5 + Math.sin(t * 6) * 0.2 * (t < T0(19)) : -0.3, 0);
        gus.userData.flap(t, t >= GUS_DOWN && t < GUS_DOWN + 0.35);
        if (t >= T0(20)) { gus.rotation.y = 2.2 + Math.sin(t * 2.2) * 0.25; }
      } else {
        const p = gusPath(a), p2 = gusPath(Math.min(1, a + 0.01)); gus.position.copy(p);
        gus.rotation.set(0, Math.atan2(-(p2.z - p.z), p2.x - p.x), -0.25); gus.userData.flap(t, true);
      }
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: skim low and fast over the chop, past channel markers, a skiff and gulls: no land anywhere
  const keyed = (keys) => (t) => {            // time-keyed camera path: [[t, pos, look], ...] with smooth segments
    let k = 0; while (k < keys.length - 2 && t >= keys[k + 1][0]) k++;
    const [ta, pa, la] = keys[k], [tb, pb, lb] = keys[k + 1], u = ease.cruise(clamp((t - ta) / (tb - ta)));
    return { pos: pa.map((v, i) => lerp(v, pb[i], u)), look: la.map((v, i) => lerp(v, lb[i], u)) };
  };
  // S0 hook: skim low and fast over the chop, through a channel of markers, gulls passing the lens: no land anywhere
  dir.follow(0, t => { const x = 300 - 70 * t, bob = Math.sin(t * 3.1) * 0.25; return { pos: [x, 1.7 + bob, Math.sin(t * 0.9) * 0.8], look: [x - 60, -9 + bob, Math.sin(t * 0.9) * 0.8 - 2] }; })
    // S1-S2 the car ferry slides past, camera low at the waterline
    .follow(T0(1), (t, u) => { const fx = ferryX(t), a = lerp(1.45, 0.05, u); return { pos: [fx + 14 + 21 * Math.cos(a), 2.6 + 1.6 * u, FZ + 21 * Math.sin(a)], look: [fx + 6, 2.2, FZ] }; })
    // S3 the hand-built pier near the south shore (city behind)
    .add({ t0: T0(3), orbit: { center: [XP, 0, 0], radius: 26, radius2: 16, height: 6, height2: 3.5, a0: 1.25, a1: -0.85, lookY: 4 }, ease: ease.linear, push: 0, drift: 0 })
    // S4 x-ray: it sinks into the soft mud
    .add({ t0: T0(4), from: { pos: [XP + 38, 3, ZC + 22], look: [XP + 5, -8, 0] }, to: { pos: [XP - 22, -15, ZC + 14], look: [XP, -15, 0] }, ease: ease.linear, push: 0, drift: 0 })
    // S5-S7 whip to the factory, down the assembly line, to one span being lifted
    .follow(T0(5), keyed([[T0(5), [XN - 40, 18, FZL + 60], [XN + 60, 4, FZL]], [T0(6), [XN + 40, 7, FZL + 18], [XN + 100, 3, FZL]], [T0(7), [XN + 112, 6.5, FZL + 14], [XN + 170, 3, FZL]],
      [T0(7) + D(7) * 0.5, [XH7 + 22, 6, FZL + 24], [XH7, 5, FZL]], [T0(8), [XH7 - 18, 13, FZL + 22], [XH7, 9.5, FZL]]]))
    // S8 piles: from the hollow top, down through the water into the mud
    .add({ t0: T0(8), from: { pos: [XH8 + 10, 31, 13], look: [XH8, 21, 1.5] }, to: { pos: [XH8 + 16, -10, ZC + 34], look: [XH8, -12, 0] }, ease: ease.inOut, push: 0, drift: 0 })
    // S9 low by the waves as the barge crane sets span after span
    .follow(T0(9), (t, u) => { const x = lerp(sx(8) + 6, sx(8 + N9 - 1) + 4, u); return { pos: [x + 14, 2.4 + Math.sin(t * 1.6) * 0.3, 26], look: [x - 6, 5, 0] }; })
    // S10 race along the growing bridge, low beside the bents
    .follow(T0(10), t => { const x = cam10x(t); return { pos: [x, 4.2, 15], look: [x - 60, 4, -2] }; })
    // S11-S12 traffic jam on the single bridge
    .add({ t0: T0(11), from: { pos: [XJ + 50, DECK + 2.5, 9], look: [XJ + 10, DECK + 1, 0] }, to: { pos: [XJ - 40, DECK + 4.5, 10], look: [XJ - 70, DECK + 1, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S13 the twin races out beside it (camera low by the water)
    .follow(T0(13), t => { const x = XT0 + 50 - 45 * (t - T0(13)); return { pos: [x, 2.6, -41], look: [x - 70, 1.5, -22] }; })
    // S14 drawbridge lifts, sailboats slip through
    .follow(T0(14), (t, u) => { const x = XB + 62 - 56 * u; return { pos: [x, 2.0 + Math.sin(t * 1.7) * 0.2, 25 - 8 * u], look: [XB - 2, 6.5, -4] }; })
    // S15-S16 driver's eye: lampposts whip past, water to every horizon
    .follow(T0(15), t => { const x = 1100 - 55 * (t - T0(15)); return { pos: [x, DECK + 1.7, 2.0], look: [x - 60, DECK + 0.6, -1.5] }; })
    // S17 crossover: tow truck takes the stalled car across to the twin and home
    .add({ t0: T0(17), orbit: { center: [XC + 12, DECK, -12], radius: 36, radius2: 28, height: 26, height2: 17, a0: 0.25, a1: 1.15, lookY: 0 }, push: 0, drift: 0 })
    // S18 Gus' loop over the open water
    .follow(T0(18), (t, u) => {
      const a = prog(t, GUS_UP, GUS_DOWN - GUS_UP, ease.smooth);
      if (t < GUS_UP) return { pos: [GUS_P.x + 7, GUS_P.y + 1.5, GUS_P.z + 7], look: [GUS_P.x, GUS_P.y + 0.6, GUS_P.z] };
      const p = gusPath(a), q = gusPath(Math.min(1, a + 0.02)), h = q.clone().sub(p).setY(0).normalize();
      const out = V3(p.x - XG, 0, p.z - (GUS_P.z + 42)).normalize();
      const k = prog(t, GUS_DOWN - 0.8, 0.8);
      const cam = p.clone().addScaledVector(h, -8).addScaledVector(out, 4).add(V3(0, 2.2, 0));
      const end = V3(GUS_P.x + 6, GUS_P.y + 1.8, GUS_P.z + 8);
      return { pos: cam.lerp(end, k).toArray(), look: p.clone().addScaledVector(h, 3).lerp(GUS_P, k).toArray() };
    })
    // S19 Katrina: low by the piles in the surge, then the emergency trucks
    .follow(T0(19), t => { const x = -300 - 26 * (t - T0(19)); const y = lerp(2.3, 7, prog(t, CLEAR - 0.3, 1.5)); return { pos: [x + 16, y, 12], look: [x - 16, 3.5, 0] }; })
    // S20 golden hero: low along the twins, piles sliding past
    .follow(T0(20), t => { const x = XG + 140 - 26 * (t - T0(20)); return { pos: [x, 3.6, 15], look: [x - 45, 5.5, -10] }; })
    // S21 Gus back on his lamppost
    .add({ t0: T0(21), from: { pos: [XG + 7, GUS_P.y + 1.5, GUS_P.z + 7], look: [XG, GUS_P.y + 0.6, GUS_P.z] }, to: { pos: [XG - 4, GUS_P.y + 0.8, GUS_P.z + 6.5], look: [XG, GUS_P.y + 0.7, GUS_P.z] }, push: 0, drift: 0.3 })
    .add({ t0: timing.duration + 0.05, from: { pos: [0, 50, 0], look: [0, 0, 0] }, to: { pos: [0, 50, 0], look: [0, 0, 0] } });   // end marker

  dir.punch([T0(2), T0(5), t56, t90, at(/^2/, T0(10)), t24, t1956, t14, T0(12), t1969, t8, GUS_DOWN, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD, sea, rain and sun follow the camera (after it is placed each frame)
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back));
    });
    cam.getWorldDirection(fwd);
    const fx_ = cam.position.x + fwd.x * 120, fz_ = cam.position.z + fwd.z * 120;
    updateSea(t, (cam.position.x + fx_) / 2, (cam.position.z + fz_) / 2);
    const lx = cam.position.x + fwd.x * 50, lz = cam.position.z + fwd.z * 50;
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * golden, 200 - 140 * golden, lz + 140);
    rainIM.visible = storm > 0.25;
    if (rainIM.visible) {
      rainO.forEach((o, i) => {
        const y = ((o[1] - t * 45 * (0.8 + o[3] * 0.4)) % 50 + 50) % 50 - 20;
        tmpP.set(cam.position.x + o[0], cam.position.y + y, cam.position.z + o[2]); tmpQ.setFromEuler(tmpE.set(0.3, 0, 0.25)); tmpS.set(1, 1, 1); tmpM.compose(tmpP, tmpQ, tmpS); rainIM.setMatrixAt(i, tmpM);
      });
      rainIM.instanceMatrix.needsUpdate = true;
    }
  });

  scene.traverse(o => { if (o.isInstancedMesh) o.frustumCulled = false; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing checks: close shots must see their subject
  scene.updateMatrixWorld(true);
  const occ = [];
  [fac, naive].forEach(g => g.traverse(o => o.isMesh && occ.push(o)));
  [['S7 span', [XH7 + 22, 5.5, FZL + 24], [XH7, 4, FZL]], ['S7 end', [XH7 - 18, 13, FZL + 22], [XH7, 9.5, FZL]], ['S5 line', [XN + 190, 7.5, FZL + 13], [XN + 120, 3, FZL + 2]]].forEach(([n, a, b]) => { if (!kit.isClear(occ, a, b, 3)) console.error(`framing: ${n} blocked`); });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && t < timing.duration && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  for (let k = 0; k < N9; k++) sfx.push({ t: B1.spanT[8 + k], type: 'thud' });
  for (let k = 1; k <= 9; k++) sfx.push({ t: T0(8) + 0.5 + (D(8) - 0.9) * k / 9 - 0.02, type: 'thud' });
  sfx.push({ t: T0(4) + 1.2, type: 'thud' }, { t: t1969, type: 'ding' }, { t: GUS_DOWN, type: 'pop' }, { t: CLEAR, type: 'ding' }, { t: T0(20) + 0.5, type: 'ding' });

  console.error(`causeway: ${NS} spans per bridge, drawbridge x=${XB.toFixed(0)}, crossover x=${XC.toFixed(0)}, gus x=${XG.toFixed(0)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

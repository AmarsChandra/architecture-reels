// Castel del Monte — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sentences: 0 hook (hilltop, number eight), 1 naive square fort + moat, 2 corners cut -> octagon, 3 eight towers,
// 4 towers are octagons ~8 m, 5 octagonal courtyard ~18 m, 6 eight trapezoid rooms, 7 second floor = 16 rooms,
// 8 no river, 9 roof rain -> tower tanks, 10 rock cistern under courtyard, 11 latrines + washbasins (1240s),
// 12 limestone + coral breccia portal, 13 marble columns under ribbed vaults, 14 no moat / drawbridge / archers,
// 15 purpose debate, 16 Gus drawbridge gag, 17 on a coin, 18 golden reveal, 19 Gus finale.
// World (metres): castle centred on the origin on a hilltop plateau (y = 0, radius 55); the hill falls to the plain
// at y = -30 (radius 170). Flat faces of the octagon face +x (east, main portal), +z, -x (west, service door) ...
// Interior sets (latrine room, vaulted room) sit far away at x = 2000, outside the shadow frustum.
import { withFollow, hudPlace, aimAt, octR, octPts, ringGeo, polyGeo, octPrism, instBoxes, limestoneTexture, brecciaTexture, marbleTexture, fieldTexture, scrubTexture, rockTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- key word times ----------------
  const wHill = wAt(/hilltop/i, 0, 0.5), wEight0 = wAt(/eight/i, 0, 4.0);
  const wSquare = wAt(/square/i, 1, 1.6), wFour = wAt(/four/i, 1, 2.2), wMoat1 = wAt(/moat/i, 1, 3.2);
  const wSlice = wAt(/slice/i, 2, 1.8), wOct = wAt(/octagon/i, 2, 4.0);
  const wPlant = wAt(/plant/i, 3, 0.4), wEight3 = wAt(/eight/i, 3, 1.8), wCrown = wAt(/crown/i, 3, 2.9);
  const wTwist = wAt(/twist/i, 4, 0.4), wOctT = wAt(/octagon/i, 4, 2.2), wAcross = wAt(/eight/i, 4, 3.0);
  const wHollow = wAt(/hollow/i, 5, 1.0), w18 = wAt(/18|eighteen/i, 5, 3.0);
  const wSplit = wAt(/splits/i, 6, 1.0), wRooms = wAt(/rooms/i, 6, 1.8), wTrap = wAt(/trapezoid/i, 6, 3.0);
  const wStack = wAt(/stack/i, 7, 0.2), w16 = wAt(/16|sixteen/i, 7, 1.9), wSame = wAt(/same/i, 7, 2.9);
  const wRiver = wAt(/river/i, 8, 1.3), wWater = wAt(/water/i, 8, 2.9);
  const wRain = wAt(/rain/i, 9, 1.3), wTanks = wAt(/tanks/i, 9, 2.7), wTowers9 = wAt(/towers/i, 9, 3.5);
  const wDrains = wAt(/drains/i, 10, 0.6), wCistern = wAt(/cistern/i, 10, 1.4), wRock = wAt(/rock/i, 10, 2.4);
  const wLatr = wAt(/latrines/i, 11, 1.2), wBasin = wAt(/washbasins/i, 11, 2.0), w1240 = wAt(/1240|twelve/i, 11, 3.6);
  const wLime = wAt(/limestone/i, 12, 1.9), wPink = wAt(/pink/i, 12, 3.0), wBreccia = wAt(/breccia|bretch/i, 12, 3.6);
  const wCols = wAt(/columns/i, 13, 0.7), wVaults = wAt(/vaults/i, 13, 1.8), wMarble = wAt(/marble/i, 13, 2.6);
  const wPuzzle = wAt(/puzzle/i, 14, 1.0), wMoat = wAt(/moat/i, 14, 1.6), wDraw = wAt(/drawbridge/i, 14, 2.4), wArch = wAt(/archers/i, 14, 3.6);
  const wFort = wAt(/fortress/i, 15, 0.8), wLodge = wAt(/lodge/i, 15, 1.7), wShow = wAt(/showpiece/i, 15, 2.4), wArgue = wAt(/argue/i, 15, 3.6);
  const wInstall = wAt(/installs/i, 16, 0.8), wCrank = wAt(/cranks/i, 16, 2.2), wShut = wAt(/shut/i, 16, 2.6), wSheep = wAt(/sheep/i, 16, 3.4), wBehind = wAt(/behind/i, 16, 4.4);
  const wIconic = wAt(/iconic/i, 17, 1.1), wCoin = wAt(/coin/i, 17, 2.6);

  // ---------------- dimensions ----------------
  const AO = 17, AI = 9, TO = 2.6, TI = 2.0, H1 = 10, H2 = 10.5, HW = H1 + H2, AT = 3.95, HT = 23;
  const C8 = Math.cos(Math.PI / 8);
  const vAng = k => Math.PI / 8 + k * Math.PI / 4;            // tower k angle (x toward z)
  const towerPos = octPts(AO).map(([x, z]) => new THREE.Vector3(x, 0, z));
  const hillY = r => (r < 55 ? 0 : r < 170 ? -30 * (r - 55) / 115 : -30);
  const groundY = (x, z) => hillY(Math.hypot(x, z));

  // ---------------- materials ----------------
  const limeTex = limestoneTexture(1, 1), limeMat = new THREE.MeshStandardMaterial({ map: limeTex, roughness: 0.92 });
  const limeTex2 = limestoneTexture(1, 1, [214, 200, 172]), limeMat2 = new THREE.MeshStandardMaterial({ map: limeTex2, roughness: 0.92 });
  const brecciaMat = new THREE.MeshStandardMaterial({ map: brecciaTexture(1, 1), roughness: 0.6 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTexture(1, 2), roughness: 0.35 });
  const darkMat = kit.mat(0x2b2620);
  const glowMats = [0xffd24a, 0xff9f5a].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide }));

  // ---------------- landscape ----------------
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: fieldTexture(14, 14), roughness: 1 }));
  plain.rotation.x = -Math.PI / 2; plain.position.y = -30; plain.receiveShadow = true; scene.add(plain);
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(55, 170, 30, 32, 3, true, 0), new THREE.MeshStandardMaterial({ map: scrubTexture(14, 3), roughness: 1, flatShading: true }));
  hill.position.y = -15; hill.receiveShadow = true; scene.add(hill);
  // plateau top with a hole under the courtyard
  const topShape = new THREE.Shape(); topShape.absarc(0, 0, 55.5, 0, Math.PI * 2, false);
  { const hp = new THREE.Path(); octPts(AI).forEach(([x, z], i) => (i ? hp.lineTo(x, -z) : hp.moveTo(x, -z))); hp.closePath(); topShape.holes.push(hp); }
  const plateau = new THREE.Mesh(new THREE.ShapeGeometry(topShape, 48), new THREE.MeshStandardMaterial({ map: scrubTexture(1, 1), roughness: 1 }));
  plateau.geometry.rotateX(-Math.PI / 2); { const uv = plateau.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 12, uv.getY(i) / 12); }
  plateau.receiveShadow = true; scene.add(plateau);
  // courtyard floor (goes see-through in S10)
  const yardMat = new THREE.MeshStandardMaterial({ map: limestoneTexture(1, 1, [200, 190, 165]), roughness: 0.95, transparent: false, opacity: 1 });
  const yard = new THREE.Mesh(polyGeo(octPts(AI), 0.03), yardMat); { const uv = yard.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4); }
  yard.receiveShadow = true; scene.add(yard);
  const yard0 = new THREE.Mesh(polyGeo(octPts(AI + 0.2), 0.02), plateau.material); { const uv = yard0.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 12, uv.getY(i) / 12); } yard0.receiveShadow = true; scene.add(yard0);
  // road: straight ramp up the east slope to the portal, ring road round the foot
  const roadMat = kit.mat(0x6d6a64);
  { const pos = [], xs = [46, 55, 170, 175]; for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], ya = hillY(a) + 0.15, yb = hillY(b) + 0.15; pos.push(a, ya, -3, a, ya, 3, b, yb, 3, a, ya, -3, b, yb, 3, b, yb, -3); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.computeVertexNormals(); const g = new THREE.Mesh(rg, roadMat); g.receiveShadow = true; scene.add(g);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), roadMat); f.rotation.x = -Math.PI / 2; f.position.set(44, 0.06, 0); f.receiveShadow = true; scene.add(f);
    const ring = new THREE.Mesh(new THREE.RingGeometry(172, 178, 96), roadMat); ring.rotation.x = -Math.PI / 2; ring.position.y = -29.9; scene.add(ring);
    for (let k = -1; k <= 1; k += 2) for (let x = 58; x < 170; x += 4) kit.box(scene, [1.2, 0.5, 0.35], 0xe8e2d4, [x, hillY(x) + 0.05, k * 3.6]);   // kerb stones
  }
  // olive groves: instanced trunks + grey-green crowns, on the slopes and the plain
  {
    const rT = rng(7), trunks = [], crowns = [];
    const add = (x, z, s) => { const y = groundY(x, z); trunks.push({ p: [x, y + 0.6 * s, z], s: [0.35 * s, 1.2 * s, 0.35 * s], ry: rT() * 3 }); crowns.push({ p: [x, y + 1.9 * s, z], s: [2.6 * s, 1.5 * s, 2.6 * s], ry: rT() * 3, c: [0x8a9a6a, 0x7d8f60, 0x95a375, 0x6f8456][(rT() * 4) | 0] }); };
    for (let x = 60; x < 190; x += 4.6) for (let z = -30; z <= 30; z += 4.4) { if (Math.abs(z) < 5) continue; add(x + (rT() - 0.5) * 1.5, z + (rT() - 0.5) * 1.2, 0.9 + rT() * 0.35); }
    for (let n = 0; n < 5000; n++) {
      const r = 58 + Math.sqrt(rT()) * 112, a = rT() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (x > 30 && Math.abs(z) < 32) continue;
      if (rT() < 0.15) continue;
      add(x, z, 0.85 + rT() * 0.4);
    }
    for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) {
      const x = i * 9 + (j % 2) * 4.5, z = j * 9, r = Math.hypot(x, z);
      if (r < 182 || r > 520 || rT() < 0.45) continue;
      if (Math.abs(Math.atan2(z, x)) < 0.06 && x > 0) continue;
      add(x + (rT() - 0.5) * 2, z + (rT() - 0.5) * 2, 0.9 + rT() * 0.3);
    }
    instBoxes(scene, kit.mat(0x6b5a45), trunks, true);
    const cm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), crowns.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    crowns.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry, 0); d.scale.set(...o.s); d.updateMatrix(); cm.setMatrixAt(i, d.matrix); cm.setColorAt(i, c.set(o.c)); });
    cm.castShadow = cm.receiveShadow = true; scene.add(cm);
  }
  // distant farm buildings + a white hill town on the horizon
  { const rr = rng(13); for (let n = 0; n < 40; n++) { const a = rr() * Math.PI * 2, r = 230 + rr() * 280; kit.box(scene, [6 + rr() * 6, 4 + rr() * 3, 5 + rr() * 5], 0xf1ece0, [Math.cos(a) * r, -30, Math.sin(a) * r]); }
    for (let n = 0; n < 160; n++) { const x = -620 + rr() * 140, z = -380 + rr() * 140; kit.box(scene, [6 + rr() * 8, 6 + rr() * 14, 6 + rr() * 8], [0xf4efe4, 0xe9dfcc, 0xf7f3ea][n % 3], [x, -30, z]); } }
  // cars: up/down the ramp and round the ring road
  const carCols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
  const rampCars = [0, 1, 2, 3, 4, 5].map(n => kit.car(scene, [0, 0, 0], carCols[n], 0));
  const ringCars = [0, 1, 2, 3, 4, 5, 6, 7].map(n => kit.car(scene, [0, 0, 0], carCols[(n + 2) % 6], 0));
  const slope = Math.atan2(30, 115);
  on(t => {
    rampCars.forEach((c, n) => { const up = n % 2 === 0, v = 7; let x = 170 - (((t * v + n * 37) % 130)); if (!up) x = 40 + ((t * v + n * 37) % 130); const xx = Math.min(x, 168); c.position.set(Math.max(xx, 46), hillY(Math.max(xx, 46)) + 0.12, up ? 1.4 : -1.4); c.rotation.set(0, up ? Math.PI : 0, up ? -slope * (xx > 55 ? 1 : 0) : slope * (xx > 55 ? 1 : 0)); });
    ringCars.forEach((c, n) => { const a = n / 8 * Math.PI * 2 + t * 0.04 * (n % 2 ? 1 : -1); c.position.set(Math.cos(a) * (175 + (n % 2 ? 1.3 : -1.3)), -29.9, Math.sin(a) * (175 + (n % 2 ? 1.3 : -1.3))); c.rotation.y = -a + (n % 2 ? Math.PI : 0); });
  });
  // parked cars + a few parasol pines at the top of the ramp
  for (let k = 0; k < 7; k++) kit.car(scene, [38 + k * 2.6, 0.05, -9], carCols[(k + 1) % 6], Math.PI / 2);
  for (const [x, z] of [[40, 26], [-40, 22], [-30, -38], [-46, -8]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [0.5, 6, 0.5], 0x7a5c44, [0, 0, 0]); const c = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.4, 2.0, 9), kit.mat(0x5f7a48, { flatShading: true })); c.position.y = 6.6; c.castShadow = true; g.add(c); }

  // ---------------- tourists on the plateau ----------------
  const peds = []; { const rp = rng(41); for (let n = 0; n < 34; n++) { const p = kit.person(scene, [0, 0, 0], 0.95 + rp() * 0.1); peds.push({ p, r: 27 + rp() * 16, a0: rp() * Math.PI * 2, v: (rp() < 0.5 ? -1 : 1) * (0.03 + rp() * 0.02), ph: rp() * 6 }); } }

  // ---------------- S8 worker with an empty bucket at the plateau edge ----------------
  const worker = kit.person(scene, [47, 0, -19], 1.0);
  const bucketPiv = new THREE.Group(); bucketPiv.position.set(47.35, 1.05, -18.75); scene.add(bucketPiv);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 10, 1, true), kit.mat(0x8a6a4a, { side: THREE.DoubleSide })); b.position.y = -0.25; bucketPiv.add(b); kit.rod(bucketPiv, [-0.2, -0.05, 0], [0.2, -0.05, 0], 0.015, 0x333333); }
  const dust = [0, 1, 2, 3, 4, 5].map(n => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), kit.mat(0xc9b48a)); scene.add(m); return m; });

  // ---------------- hook: stone blocks slam onto the bare plateau ----------------
  const blocks = new THREE.Group(); blocks.position.set(28, 0, 3); scene.add(blocks);
  const blockList = [];
  for (let L = 0; L < 3; L++) for (let i = 0; i < 4 - L; i++) for (let j = 0; j < 2; j++) blockList.push(kit.box(blocks, [1.6, 0.8, 0.8], 0, [(i - (3 - L) / 2) * 1.65, L * 0.82, (j - 0.5) * 0.85], { material: limeMat }));

  // ---------------- naive square fort (S1-S2) ----------------
  const shell = new THREE.Mesh(ringGeo(octPts(AO, 1), null, HW), limeMat); shell.castShadow = shell.receiveShadow = true; scene.add(shell);
  let shellK = -1;
  const setShell = k => { if (Math.abs(k - shellK) < 1e-3) return; shellK = k; shell.geometry.dispose(); shell.geometry = ringGeo(octPts(AO, 1 - k), null, HW); };
  kit.box(shell, [0.01, 0.01, 0.01], 0xffffff);
  const sqTowers = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const m = kit.box(scene, [7.5, HT, 7.5], 0, [sx * AO, 0, sz * AO], { material: limeMat2 }); return m; });
  const moatShape = new THREE.Shape(); moatShape.moveTo(-27, -27); moatShape.lineTo(27, -27); moatShape.lineTo(27, 27); moatShape.lineTo(-27, 27); moatShape.closePath();
  { const hp = new THREE.Path(); hp.moveTo(-23, -23); hp.lineTo(-23, 23); hp.lineTo(23, 23); hp.lineTo(23, -23); hp.closePath(); moatShape.holes.push(hp); }
  const moatBed = new THREE.Mesh(new THREE.ShapeGeometry(moatShape), kit.mat(0x6e5f48)); moatBed.rotation.x = -Math.PI / 2; moatBed.position.y = 0.05; scene.add(moatBed);
  const moat = new THREE.Mesh(new THREE.ShapeGeometry(moatShape), kit.mat(0x5fa8cc, { roughness: 0.3, metalness: 0.1 })); moat.rotation.x = -Math.PI / 2; moat.position.y = 0.12; scene.add(moat);

  // ---------------- the castle ----------------
  const castle = new THREE.Group(); scene.add(castle);
  const mkStorey = (y0, h, withFloor) => {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(ringGeo(octPts(AO), octPts(AO - TO), h, y0), limeMat); outer.castShadow = outer.receiveShadow = true; g.add(outer);
    const inner = new THREE.Mesh(ringGeo(octPts(AI + TI), octPts(AI), h, y0), limeMat); inner.castShadow = inner.receiveShadow = true; g.add(inner);
    if (withFloor) { const f = new THREE.Mesh(ringGeo(octPts(AO - TO + 0.01), octPts(AI + TI - 0.01), 0.4, y0), limeMat2); f.receiveShadow = true; f.castShadow = true; g.add(f); }
    const radial = new THREE.Group(); g.add(radial);
    for (let k = 0; k < 8; k++) {
      const a = vAng(k), r1 = (AI + TI) / C8, r2 = (AO - TO) / C8, rm = (r1 + r2) / 2;
      const m = kit.box(radial, [r2 - r1 + 0.6, h - 0.4, 0.6], 0, [0, 0, 0], { material: limeMat2 }); m.position.set(Math.cos(a) * rm, y0 + 0.4 + (h - 0.4) / 2, Math.sin(a) * rm); m.rotation.y = -a;
    }
    // trapezoid room panels (room k sits on the face with normal angle 45°k, between towers k-1 and k)
    const ip = octPts(AI + TI), op = octPts(AO - TO), panels = [];
    for (let k = 0; k < 8; k++) {
      const a = (k + 7) % 8, b = k;
      const m = new THREE.Mesh(polyGeo([ip[a], op[a], op[b], ip[b]], y0 + 0.5), glowMats[k % 2].clone()); g.add(m); panels.push(m);
    }
    return { g, radial, panels };
  };
  const st1 = mkStorey(0, H1, true), st2 = mkStorey(H1, H2, true);
  castle.add(st1.g, st2.g);
  const roof2 = new THREE.Mesh(ringGeo(octPts(AO + 0.05), octPts(AI - 0.05), 0.5, HW), limeMat2); roof2.castShadow = true; roof2.receiveShadow = true; st2.g.add(roof2);
  // cornice band
  const cornice = new THREE.Mesh(ringGeo(octPts(AO + 0.35), octPts(AO - 0.2), 0.45, H1 - 0.3), limeMat2); st1.g.add(cornice);
  // towers
  const cisterns = [0, 2, 3, 5, 7];
  const cistMat = new THREE.MeshStandardMaterial({ map: limeTex, roughness: 0.92, transparent: false, opacity: 1 });
  const towers = towerPos.map((p, k) => {
    const lo = new THREE.Mesh(octPrism(AT, H1), limeMat); lo.position.copy(p); lo.castShadow = lo.receiveShadow = true;
    const hi = new THREE.Mesh(octPrism(AT, HT - H1, H1), cisterns.includes(k) ? cistMat : limeMat); hi.position.copy(p); hi.castShadow = hi.receiveShadow = true;
    const cap = new THREE.Mesh(octPrism(AT + 0.25, 0.5, HT - 0.1), limeMat2); cap.position.copy(p); hi.add(cap); cap.position.set(0, 0, 0);
    // slit windows on the outward faces
    for (let s = -1; s <= 1; s++) { const a = Math.atan2(p.z, p.x) + s * Math.PI / 4; const wpos = [Math.cos(a) * (AT + 0.03), 0, Math.sin(a) * (AT + 0.03)];
      const sl = kit.box(hi, [0.12, 1.4, 0.35], 0x2b2620, [wpos[0], 15.5, wpos[2]]); sl.rotation.y = -a;
      const sl2 = kit.box(lo, [0.12, 1.2, 0.3], 0x2b2620, [wpos[0], 5.5, wpos[2]]); sl2.rotation.y = -a; }
    const water = new THREE.Mesh(octPrism(AT - 0.7, 1, 0), kit.mat(0x3f9fd8, { roughness: 0.25, transparent: true, opacity: 0.9 })); water.position.set(p.x, 13.5, p.z); water.visible = false; castle.add(water);
    st1.g.add(lo); st2.g.add(hi);
    return { lo, hi, p, water };
  });
  // windows: storey 1 small single lights, storey 2 twin-light (bifora) windows; courtyard-side windows
  const faceN = k => new THREE.Vector3(Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4));
  for (let k = 0; k < 8; k++) {
    const n = faceN(k), a = k * Math.PI / 4;
    const put = (parent, apo, y, w, h, mat, d = 0.25) => { const m = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), mat); m.position.set(n.x * apo, y, n.z * apo); m.rotation.y = -a; parent.add(m); return m; };
    if (k !== 0 && k !== 4) { put(st1.g, AO + 0.02, 6.2, 1.1, 1.8, limeMat2, 0.3); put(st1.g, AO + 0.06, 6.2, 0.7, 1.4, darkMat); }
    put(st2.g, AO + 0.02, 15.6, 3.0, 3.6, brecciaMat, 0.3);
    for (const s of [-1, 1]) { const m = put(st2.g, AO + 0.08, 15.4, 0.8, 2.4, darkMat); m.position.addScaledVector(new THREE.Vector3(-n.z, 0, n.x), s * 0.55); }
    put(st2.g, AO + 0.1, 15.4, 0.14, 2.4, marbleMat, 0.3);
    put(st1.g, AI - 0.02, 0.05 + 1.6, 1.6, 3.2, darkMat);
    put(st2.g, AI - 0.02, 14.5, 1.2, 2.2, darkMat);
  }
  // main portal (east face, x = AO): coral breccia pilasters, lintel, pediment, door void
  const portal = new THREE.Group(); portal.position.set(AO, 0, 0); st1.g.add(portal);
  kit.box(portal, [0.2, 3.9, 2.5], 0x1e1a16, [0.02, 0, 0]);
  for (const s of [-1, 1]) { kit.box(portal, [0.7, 4.6, 0.7], 0, [0.3, 0, s * 1.75], { material: brecciaMat }); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 4.4, 12), brecciaMat); col.position.set(0.8, 2.2, s * 2.35); col.castShadow = true; portal.add(col); }
  kit.box(portal, [0.9, 0.6, 5.4], 0, [0.4, 4.6, 0], { material: brecciaMat });
  { const sh = new THREE.Shape(); sh.moveTo(-2.9, 0); sh.lineTo(2.9, 0); sh.lineTo(0, 2.1); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false }); g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, brecciaMat); m.position.set(0.05, 5.2, 0); m.castShadow = true; portal.add(m); }
  kit.box(portal, [0.4, 0.25, 6.2], 0, [0.45, 0, 0], { material: limeMat2 });
  // service door (west face): plain dark opening with a limestone frame
  kit.box(st1.g, [0.3, 3.2, 2.2], 0, [-AO - 0.02, 0, 0], { material: limeMat2 }); kit.box(st1.g, [0.3, 2.8, 1.5], 0x1e1a16, [-AO - 0.06, 0, 0]);
  // courtyard plug (solid until it is hollowed out in S5)
  const plug = new THREE.Mesh(octPrism(AI + 0.02, HW, 0), limeMat); plug.castShadow = plug.receiveShadow = true; scene.add(plug);
  // S4: gold edge rods round tower 0 top + dimension rod
  const T0p = towerPos[0];
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  const tPts = octPts(AT + 0.28).map(([x, z]) => [T0p.x + x, HT + 0.5, T0p.z + z]);
  const edges = tPts.map((p, i) => kit.rod(scene, p, tPts[(i + 1) % 8], 0.12, 0, { material: edgeMat }));
  const dimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dimT = kit.rod(scene, [T0p.x - AT, HT + 0.9, T0p.z], [T0p.x + AT, HT + 0.9, T0p.z], 0.1, 0, { material: dimMat });
  const dimY = kit.rod(scene, [-AI, 1.6, 0], [AI, 1.6, 0], 0.14, 0, { material: dimMat });
  const yardRing = octPts(AI - 0.15).map(([x, z]) => [x, 0.25, z]);
  const yardEdges = yardRing.map((p, i) => kit.rod(scene, p, yardRing[(i + 1) % 8], 0.14, 0, { material: edgeMat }));

  // ---------------- rain + roof channels + rock cistern ----------------
  const rainN = 700, rainR = rng(99), rainD = [];
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 2.0, 0.09), new THREE.MeshBasicMaterial({ color: 0xe8f2ff, transparent: true, opacity: 0.8 }), rainN);
  for (let n = 0; n < rainN; n++) rainD.push([(rainR() - 0.5) * 70, rainR() * 40, (rainR() - 0.5) * 70, 0.8 + rainR() * 0.4]);
  rain.frustumCulled = false; scene.add(rain);
  const chanMat = new THREE.MeshBasicMaterial({ color: 0x47b4ff });
  const chans = [];
  for (let k = 0; k < 8; k++) { const fa = k * Math.PI / 4, mid = [Math.cos(fa) * 13 / 1, HW + 0.6, Math.sin(fa) * 13];
    for (const tk of [(k + 7) % 8, k]) { const tp = towerPos[tk]; const end = [tp.x * 0.86, HW + 0.6, tp.z * 0.86]; chans.push(kit.rod(scene, mid, end, 0.22, 0, { material: chanMat })); } }
  const pit = new THREE.Group(); scene.add(pit);
  { const w = new THREE.Mesh(octPrism(AI - 0.02, 8, -8, true), new THREE.MeshStandardMaterial({ map: rockTexture(4, 2), side: THREE.BackSide, roughness: 1 })); pit.add(w);
    const f = new THREE.Mesh(polyGeo(octPts(AI), -8), kit.mat(0x6a5d4a)); pit.add(f); }
  const pitWater = new THREE.Mesh(octPrism(AI - 0.1, 1, 0), kit.mat(0x3a8fc4, { roughness: 0.2, transparent: true, opacity: 0.85 })); pitWater.position.y = -8; pit.add(pitWater);
  const dropsN = 120, drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), chanMat, dropsN); drops.frustumCulled = false; pit.add(drops);
  const pipes = [1, 3, 5, 7].map(k => { const a = vAng(k), r = (AI) / C8 - 0.4; return kit.rod(pit, [Math.cos(a) * r, -0.5, Math.sin(a) * r], [Math.cos(a) * r * 0.8, -6, Math.sin(a) * r * 0.8], 0.25, 0, { material: chanMat }); });

  // ---------------- red crosses (S14) ----------------
  const crossMat = new THREE.MeshBasicMaterial({ color: 0xe8402f });
  const crosses = [0, 1, 2, 3, 4, 5].map(n => { const g = new THREE.Group(); const a = -0.5 + n * 0.45; g.position.set(Math.cos(a) * 26, 0.15, Math.sin(a) * 26); scene.add(g); for (const s of [1, -1]) { const b = kit.box(g, [3.2, 0.12, 0.6], 0, [0, 0, 0], { material: crossMat }); b.rotation.y = s * Math.PI / 4; } return g; });

  // ---------------- interior set 1: tower latrine room (S11) ----------------
  const LAT = new THREE.Vector3(2000, 0, 0);
  const lat = new THREE.Group(); lat.position.copy(LAT); scene.add(lat);
  { const w = new THREE.Mesh(octPrism(2.8, 4.6, 0, true), new THREE.MeshStandardMaterial({ map: limestoneTexture(2, 1.2, [176, 160, 134]), side: THREE.BackSide, roughness: 0.9 })); lat.add(w);
    const f = new THREE.Mesh(polyGeo(octPts(2.8), 0.01), new THREE.MeshStandardMaterial({ map: limestoneTexture(1, 1, [190, 176, 150]) })); lat.add(f);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(octR(2.8), 1.8, 8, 1, true, Math.PI / 8), new THREE.MeshStandardMaterial({ map: limestoneTexture(2, 1, [170, 155, 130]), side: THREE.BackSide })); cone.position.y = 5.5; lat.add(cone);
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.6), new THREE.MeshBasicMaterial({ color: 0xfff4d8 })); slit.position.set(0.05, 3.0, -2.75); lat.add(slit);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.3), new THREE.MeshBasicMaterial({ color: 0x1e1a16 })); door.position.set(0, 1.15, 2.75); door.rotation.y = Math.PI; lat.add(door);
    const L = new THREE.PointLight(0xffe2b0, 5, 9, 1.5); L.position.set(0, 3.6, 0); lat.add(L); }
  const seat = new THREE.Group(); seat.position.set(-0.95, 0, -2.25); lat.add(seat);
  kit.box(seat, [1.5, 0.55, 0.9], 0, [0, 0, 0], { material: limeMat2 }); { const hole = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), darkMat); hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.56, 0); seat.add(hole); }
  const basin = new THREE.Group(); basin.position.set(1.0, 0, -2.45); lat.add(basin);
  kit.box(basin, [1.1, 1.6, 0.35], 0, [0, 0.9, -0.1], { material: brecciaMat });
  kit.box(basin, [0.8, 0.12, 0.55], 0, [0, 0.95, 0.2], { material: limeMat2 });
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kit.mat(0xe8e0d0, { side: THREE.DoubleSide })); b.position.set(0, 1.08, 0.2); basin.add(b);
    const wtr = new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), kit.mat(0x4aa8dc)); wtr.rotation.x = -Math.PI / 2; wtr.position.set(0, 1.0, 0.2); basin.add(wtr);
    kit.box(basin, [0.08, 0.08, 0.35], 0, [0, 1.55, 0.05], { material: limeMat2 }); }
  const drip = kit.box(basin, [0.05, 0.12, 0.05], 0x4aa8dc, [0, 1.4, 0.2]);

  // ---------------- interior set 2: upper room with marble columns + ribbed vault (S13) ----------------
  const VR = new THREE.Vector3(2000, 0, 80);
  const vr = new THREE.Group(); vr.position.copy(VR); scene.add(vr);
  { const w = new THREE.Mesh(new THREE.BoxGeometry(9, 7, 9), new THREE.MeshStandardMaterial({ map: limestoneTexture(2.2, 1.8, [178, 162, 136]), side: THREE.BackSide, roughness: 0.9 })); w.position.y = 3.5; vr.add(w);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ map: limestoneTexture(2, 2, [196, 182, 156]) })); f.rotation.x = -Math.PI / 2; f.position.y = 0.01; vr.add(f);
    const vault = new THREE.Mesh(new THREE.ConeGeometry(4.5 * Math.SQRT2, 2.8, 4, 1, true, Math.PI / 4), new THREE.MeshStandardMaterial({ map: limestoneTexture(2, 1, [200, 188, 164]), side: THREE.DoubleSide, roughness: 0.9 })); vault.position.y = 7 + 1.4; vr.add(vault);
    const ribMat = limeMat2;
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(sx * 4.3, 6.2, sz * 4.3), new THREE.Vector3(sx * 2.6, 9.4, sz * 2.6), new THREE.Vector3(0, 9.7, 0)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.2, 6), ribMat); vr.add(m); }
    for (const [sx, sz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(sx * 4.4 + sz * 4.3, 6.6, sz * 4.4 + sx * 4.3), new THREE.Vector3(sx * 4.4, 8.8, sz * 4.4), new THREE.Vector3(sx * 4.4 - sz * 4.3, 6.6, sz * 4.4 - sx * 4.3)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.17, 6), ribMat); vr.add(m); }
    const win = new THREE.Group(); win.position.set(0, 3.4, -4.48); vr.add(win);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.2), new THREE.MeshBasicMaterial({ color: 0xfff4d8 })); m.position.x = s * 0.55; win.add(m); }
    const fire = new THREE.Group(); fire.position.set(4.45, 0, 1.2); fire.rotation.y = -Math.PI / 2; vr.add(fire);
    kit.box(fire, [2.0, 2.2, 0.5], 0, [0, 0, 0], { material: limeMat2 }); kit.box(fire, [1.3, 1.3, 0.2], 0x1e1a16, [0, 0, 0.2]);
    const L = new THREE.PointLight(0xffe2b0, 6, 16, 1.4); L.position.set(0, 5, 0); vr.add(L); }
  const colMatSwap = new THREE.MeshStandardMaterial({ map: limestoneTexture(1, 2), roughness: 0.9 });
  const vCols = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const g = new THREE.Group(); g.position.set(sx * 3.9, 0, sz * 3.9); vr.add(g);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 6.0, 12), colMatSwap); c.position.set(Math.cos(a) * 0.2, 3.0, Math.sin(a) * 0.2); c.castShadow = true; g.add(c); }
    kit.box(g, [0.9, 0.35, 0.9], 0, [0, 6.0, 0], { material: limeMat2 }); kit.box(g, [0.85, 0.3, 0.85], 0, [0, 0, 0], { material: limeMat2 }); return g; });

  // ---------------- coin (S17): copper disc with an octagon relief, no text or symbols ----------------
  const coin = new THREE.Group(); scene.add(coin);
  const CR = 3.4;
  const copper = kit.mat(0xd08850, { roughness: 0.45, metalness: 0.25 });
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, 0.5, 48), copper); d.rotation.x = Math.PI / 2; d.castShadow = true; coin.add(d);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(CR - 0.12, 0.12, 6, 48), copper); rim.position.z = -0.26; coin.add(rim);
    const rel = new THREE.Group(); rel.position.z = -0.25; rel.rotation.x = -Math.PI / 2; coin.add(rel);
    const r1 = new THREE.Mesh(ringGeo(octPts(1.55), octPts(0.8), 0.18, 0), copper); rel.add(r1);
    octPts(1.55).forEach(([x, z]) => { const m = new THREE.Mesh(octPrism(0.36, 0.28, 0), copper); m.position.set(x, 0, z); rel.add(m); }); }

  // ---------------- toy drawbridge + sheep (S16) ----------------
  const GG = new THREE.Vector3(19.9, 0, 1.1);                // Gus spot in the gag
  const toy = new THREE.Group(); scene.add(toy);
  const groove = kit.box(toy, [0.45, 0.02, 2.6], 0x3a2f24, [18.9, 0.02, 0.0]);
  const plankHinge = new THREE.Group(); plankHinge.position.set(19.2, 0.08, 0); toy.add(plankHinge);
  const plank = kit.box(plankHinge, [0.95, 0.07, 0.9], 0xa77a4c, [-0.47, 0, 0]);
  for (let k = -2; k <= 2; k++) kit.box(plankHinge, [0.05, 0.08, 0.86], 0x7a5530, [-0.47 + k * 0.17, 0.01, 0]);
  const posts = [-0.55, 0.55].map(z => kit.box(toy, [0.08, 0.9, 0.08], 0x7a5530, [19.35, 0, z]));
  const wheel = new THREE.Group(); wheel.position.set(19.45, 0.62, 0.62); toy.add(wheel);
  { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), kit.mat(0x7a5530)); w.rotation.z = Math.PI / 2; wheel.add(w); kit.box(wheel, [0.06, 0.06, 0.32], 0x7a5530, [0.05, 0.16, 0]); }
  const strings = [-0.4, 0.4].map(z => kit.rod(toy, [19.35, 0.88, z], [18.3, 0.1, z], 0.012, 0x222222));
  const sheep = new THREE.Group(); scene.add(sheep);
  { const wool = kit.mat(0xf3f0e8, { flatShading: true });
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), wool); b.scale.set(1.35, 0.95, 1); b.position.y = 0.62; b.castShadow = true; sheep.add(b);
    for (const [x, y, z, r] of [[0.3, 0.8, 0.2, 0.2], [-0.25, 0.85, -0.15, 0.22], [0.05, 0.95, 0.05, 0.22]]) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), wool); p.position.set(x, y, z); sheep.add(p); }
    const head = new THREE.Group(); head.position.set(0.62, 0.78, 0); sheep.add(head); head.name = 'head';
    kit.box(head, [0.32, 0.26, 0.22], 0x2a2622, [0.05, -0.13, 0]); for (const s of [1, -1]) { const e = kit.box(head, [0.06, 0.12, 0.16], 0x2a2622, [-0.05, 0.05, s * 0.15]); e.rotation.x = s * 0.6; }
    for (const [x, z] of [[0.32, 0.18], [0.32, -0.18], [-0.32, 0.18], [-0.32, -0.18]]) kit.box(sheep, [0.08, 0.38, 0.08], 0x2a2622, [x, 0, z]); }

  // ---------------- Gus ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const bSecure = kit.bubble(scene, 'Secure!', [0, 0, 0], 0.42), bBack = kit.bubble(scene, 'Back door?!', [0, 0, 0], 0.42), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bSecure, bBack, bNext].forEach(b => (b.visible = false));
  const stone = kit.box(scene, [1.3, 1.1, 1.1], 0, [36, 0, 8.5], { material: limeMat2 });
  const GF = new THREE.Vector3(36, 1.1, 8.5);

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#9fd8ff' }, PINK = { color: '#ffb8a8' };
  H('BARE HILLTOP', wHill - 0.1, T0(1), 1.12, 1.0);
  H('THE NUMBER 8', wEight0 - 0.1, T0(1), 0.74, 1.1, 0, GOLD);
  H('SQUARE FORT', wSquare - 0.1, T0(2), 1.12, 1.0);
  H('+ MOAT', wMoat1 - 0.1, T0(2), 0.74, 1.0, 0, BLUE);
  H('OCTAGON', wOct - 0.1, T0(3), 0.74, 1.2, 0, GOLD);
  H('8 TOWERS', wEight3 - 0.1, T0(4), 0.74, 1.2, 0, GOLD);
  H('8 SIDES', wOctT - 0.1, T0(5), 1.12, 1.0);
  H('≈ 8 M', wAcross - 0.1, T0(5), 0.74, 1.3, 0, GOLD);
  H('COURTYARD', wHollow, T0(6), 1.12, 1.0);
  H('≈ 18 M', w18 - 0.1, T0(6), 0.74, 1.3, 0, GOLD);
  H('8 ROOMS', wRooms - 0.1, T0(7), 1.12, 1.1, 0, GOLD);
  H('TRAPEZOIDS', wTrap - 0.1, T0(7), 0.74, 1.0);
  H('2 FLOORS', wStack, T0(8), 1.12, 1.0);
  H('16 ROOMS', w16 - 0.1, T0(8), 0.74, 1.3, 0, GOLD);
  H('NO RIVER', wRiver - 0.1, T0(9), 0.74, 1.2, 0, RED);
  H('ROOF CATCHES RAIN', wRain - 0.2, T0(10), 1.12, 0.85, 0, BLUE);
  H('TANKS IN TOWERS', wTanks - 0.1, T0(10), 0.74, 0.95, 0, BLUE);
  H('ROCK CISTERN', wCistern - 0.1, T0(11), 0.74, 1.1, 0, BLUE);
  H('LATRINE + BASIN', wLatr - 0.1, T0(12), 1.12, 0.9);
  H('1240s!', w1240 - 0.1, T0(12), 0.74, 1.2, 0, GOLD);
  H('LIMESTONE', wLime - 0.1, T0(13), 1.12, 1.0);
  H('CORAL BRECCIA', wPink - 0.1, T0(13), 0.74, 1.0, 0, PINK);
  H('RIBBED VAULT', wVaults - 0.2, T0(14), 1.12, 0.95);
  H('MARBLE', wMarble - 0.1, T0(14), 0.74, 1.3, 0, GOLD);
  H('NO MOAT', wMoat - 0.1, wArch - 0.1, 1.12, 1.05, 0, RED);
  H('NO DRAWBRIDGE', wDraw - 0.1, wArch - 0.1, 0.74, 1.0, 0, RED);
  H('FEW ARCHER SPOTS', wArch - 0.1, T0(15), 0.93, 0.9, 0, RED);
  H('FORTRESS?', wFort - 0.1, T0(16), 1.36, 0.95);
  H('HUNTING LODGE?', wLodge - 0.1, T0(16), 0.98, 0.95);
  H('SHOWPIECE?', wShow - 0.1, T0(16), 0.60, 0.95, 0, GOLD);
  H('ON A COIN', wCoin - 0.15, T0(18), 0.74, 1.2, 0, GOLD);
  H('CASTEL DEL MONTE', T0(18) + 0.4, T0(19), 1.12, 1.0);
  H('Apulia · 1240s', T0(18) + 0.9, T0(19), 0.74, 0.75);

  // ---------------- shot paths that Gus needs to face ----------------
  const gagCam = (t, u) => { const a = lerp(0.95, -0.05, u), d = lerp(4.4, 3.7, u); const c = [GG.x - 0.6, 0.55, GG.z - 0.3]; const pos = [c[0] + Math.cos(a) * d, lerp(1.9, 1.6, u), c[2] + Math.sin(a) * d]; return { pos, look: aimAt(pos, c, 0.0, 0.42) }; };
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  const finCam = (t, u) => { const a = lerp(-0.62, 0.5, u), d = 3.15; const pos = [gc.x + Math.cos(a) * d, gc.y + 0.35, gc.z + Math.sin(a) * d]; return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.08, -0.56) }; };
  const uOf = (t, i) => clamp((t - T0(i)) / ((S[i + 1] ? T0(i + 1) : END) - T0(i)));
  const faceTo = (from, to, extra = 0) => Math.atan2(-(to[2] - from.z), to[0] - from.x) + extra;

  // ---------------- timeline ----------------
  let curSi = 0;
  const _m = new THREE.Object3D();
  on(t => {
    const si = sidx(t); curSi = si;
    const gold = prog(t, T0(18) - 0.3, 1.6); setGolden(gold);
    // tourists
    peds.forEach(q => { const a = q.a0 + q.v * t; q.p.position.set(Math.cos(a) * q.r, Math.abs(Math.sin(t * 6 + q.ph)) * 0.06, Math.sin(a) * q.r); q.p.visible = si >= 3 && si !== 16 && si !== 19 && si !== 17; });
    // S8 worker tips the bucket: nothing but dust
    worker.visible = bucketPiv.visible = si === 8;
    const tip = si === 8 ? prog(t, wRiver - 0.2, 0.5) * (1 - prog(t, wWater + 0.4, 0.4)) : 0;
    bucketPiv.rotation.x = tip * 2.4; bucketPiv.position.y = 1.05 + tip * 0.6;
    dust.forEach((d, n) => { const k = clamp((t - wRiver - 0.15 - n * 0.08) / 0.7); d.visible = si === 8 && k > 0 && k < 1; d.position.set(47.35 + (n - 2.5) * 0.06, 1.4 - k * 1.3, -18.4 + k * 0.3); });
    // hook blocks
    blocks.visible = si === 0;
    blockList.forEach((b, n) => { const ta = wEight0 - 0.9 + n * 0.07; const k = prog(t, ta, 0.35, ease.in); b.position.y = b.userData.y0 ?? (b.userData.y0 = b.position.y); b.position.y = b.userData.y0 + (1 - k) * 16; b.visible = t > ta - 0.3; });
    // naive fort (S1-S2)
    const naive = si === 1 || si === 2;
    shell.visible = naive; moat.visible = moatBed.visible = naive;
    if (naive) {
      const up = si === 1 ? popK(t, wSquare - 0.6, 0.6) : 1;
      shell.scale.set(1, Math.max(0.01, up), 1);
      setShell(si === 2 ? prog(t, wSlice - 0.1, wOct - wSlice + 0.2, ease.inOut) : 0);
      sqTowers.forEach((m, n) => { const k = si === 1 ? popK(t, wFour - 0.2 + n * 0.12, 0.4) : 1; const sink = si === 2 ? prog(t, wSlice - 0.2, 1.0, ease.in) : 0; m.visible = k > 0.01 && sink < 0.99; m.scale.set(1, Math.max(0.01, k), 1); m.position.y = -sink * HT; });
      const mk = si === 1 ? prog(t, wMoat1 - 0.3, 0.6) : 1 - prog(t, wOct - 0.4, 0.8);
      moat.position.y = 0.12 - (1 - mk) * 0.3; moat.visible = mk > 0.02; moatBed.visible = mk > 0.02;
    } else sqTowers.forEach(m => (m.visible = false));
    // castle
    castle.visible = si >= 3;
    towers.forEach((tw, k) => {
      const kk = si === 3 ? popK(t, wPlant - 0.1 + k * 0.22, 0.4) : si > 3 ? 1 : 0;
      tw.lo.visible = tw.hi.visible = kk > 0.01;
      tw.lo.scale.set(1, Math.max(0.01, kk), 1); tw.hi.scale.set(1, Math.max(0.01, kk), 1); tw.hi.position.y = (kk - 1) * H1;
    });
    plug.visible = si >= 3 && si <= 5;
    plug.position.y = si === 5 ? -HW * prog(t, wHollow - 0.1, 1.1, ease.in) : 0;
    // S4 tower edges + dimension
    edges.forEach((e, i) => { const k = si === 4 ? prog(t, wOctT - 0.4 + i * 0.07, 0.25, ease.out) : 0; kit.growRod(e, k); });
    kit.growRod(dimT, si === 4 ? prog(t, wAcross - 0.3, 0.5, ease.out) : 0);
    // S5 courtyard
    yardEdges.forEach((e, i) => kit.growRod(e, si === 5 ? prog(t, wHollow + 0.6 + i * 0.06, 0.25, ease.out) : 0));
    kit.growRod(dimY, si === 5 ? prog(t, w18 - 0.4, 0.5, ease.out) : 0);
    // S6-S7 storeys
    const lift = si === 6 ? prog(t, T0(6) + 0.05, 0.9, ease.in) : si === 7 ? 1 - prog(t, wStack - 0.1, 1.0, ease.out) : 0;
    st2.g.position.y = lift * 34; st2.g.visible = !(si === 6 && lift > 0.98);
    roof2.visible = !(si === 6 || si === 7);
    st1.radial.visible = st2.radial.visible = si === 6 || si === 7;
    st1.radial.children.forEach((m, k) => { const kk = si === 6 ? popK(t, wSplit - 0.2 + k * 0.06, 0.35) : 1; m.scale.set(1, Math.max(0.01, kk), 1); });
    st1.panels.forEach((m, k) => { const pk = si === 6 ? prog(t, wRooms - 0.2 + k * 0.12, 0.2) : si === 7 ? 1 : 0; m.visible = pk > 0.01; m.material.opacity = 0.75 * pk * (0.8 + 0.2 * Math.sin(t * 6 + k)); });
    st2.panels.forEach((m, k) => { const pk = si === 7 ? prog(t, w16 - 0.6 + k * 0.08, 0.2) : 0; m.visible = pk > 0.01; m.material.opacity = 0.75 * pk * (0.8 + 0.2 * Math.sin(t * 6 + k)); });
    // S9 rain + channels + see-through cistern towers
    const r9 = si === 9;
    rain.visible = r9 || (si === 8 && t > S[9].t0 - 0.5);
    if (rain.visible) { rainD.forEach((d, n) => { const y = ((d[1] - t * 22 * d[3]) % 40 + 40) % 40 + 4; _m.position.set(d[0], y, d[2]); _m.updateMatrix(); rain.setMatrixAt(n, _m.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    chans.forEach((c, n) => kit.growRod(c, r9 ? prog(t, wRain + 0.1 + (n % 8) * 0.05, 0.5, ease.out) : 0));
    const see = r9 ? prog(t, wTanks - 0.5, 0.4) : 0;
    if ((see > 0) !== cistMat.transparent) { cistMat.transparent = see > 0; cistMat.depthWrite = !(see > 0); cistMat.needsUpdate = true; }
    cistMat.opacity = 1 - 0.72 * see;
    towers.forEach((tw, k) => { const isC = cisterns.includes(k); tw.water.visible = r9 && isC && see > 0.05; const h = 0.2 + 7.5 * prog(t, wTanks - 0.2 + k * 0.05, 2.2, ease.out); tw.water.scale.set(1, h, 1); });
    // S10 courtyard floor see-through, rock cistern fills
    const p10 = si === 10;
    const yk = p10 ? prog(t, T0(10) + 0.1, 0.6) : 0;
    if ((yk > 0) !== yardMat.transparent) { yardMat.transparent = yk > 0; yardMat.depthWrite = !(yk > 0); yardMat.needsUpdate = true; }
    yardMat.opacity = 1 - 0.85 * yk;
    pit.visible = p10; yard.visible = si >= 3; yard0.visible = si < 3;
    if (p10) { pitWater.scale.set(1, 0.2 + 5.2 * prog(t, wDrains - 0.2, 2.6, ease.out), 1); pipes.forEach((p, i) => kit.growRod(p, prog(t, wDrains - 0.4 + i * 0.1, 0.5, ease.out)));
      for (let n = 0; n < dropsN; n++) { const k = [1, 3, 5, 7][n % 4], a = vAng(k), r = AI / C8 - 0.4; const f = ((t * 1.3 + n * 0.137) % 1); _m.position.set(Math.cos(a) * r * lerp(1, 0.8, f) + Math.sin(n) * 0.15, lerp(-0.5, -6, f), Math.sin(a) * r * lerp(1, 0.8, f) + Math.cos(n) * 0.15); _m.updateMatrix(); drops.setMatrixAt(n, _m.matrix); } drops.instanceMatrix.needsUpdate = true; }
    // S11 latrine
    const sk = si === 11 ? popK(t, wLatr - 0.3, 0.45) : 0, bk = si === 11 ? popK(t, wBasin - 0.3, 0.45) : 0;
    seat.scale.setScalar(Math.max(0.01, sk)); basin.scale.setScalar(Math.max(0.01, bk));
    drip.position.y = 1.4 - ((t * 1.2) % 1) * 0.4;
    // S12 portal pulse
    portal.scale.setScalar(si === 12 && t > wPink - 0.2 && t < wPink + 0.4 ? 1 + 0.06 * Math.sin((t - wPink + 0.2) / 0.6 * Math.PI) : 1);
    // S13 columns switch to marble
    const mk13 = si === 13 && t > wMarble - 0.25;
    vCols.forEach((g, n) => { g.children.forEach(c => { if (c.geometry.type === 'CylinderGeometry') c.material = mk13 ? marbleMat : colMatSwap; }); const pk = si === 13 && t > wMarble - 0.25 && t < wMarble + 0.35 ? 1 + 0.12 * Math.sin((t - wMarble + 0.25) / 0.6 * Math.PI) : 1; g.scale.set(pk, 1, pk); });
    // S14 crosses
    crosses.forEach((c, n) => { const k = (si === 14 ? popK(t, (n < 3 ? wMoat : wDraw) - 0.1 + (n % 3) * 0.12, 0.35) : si === 15 ? 1 : 0); c.visible = k > 0.01; c.scale.setScalar(Math.max(0.01, k)); });
    // S16 toy drawbridge + sheep
    toy.visible = si === 16;
    const up = si === 16 ? prog(t, wCrank - 0.1, wShut - wCrank + 0.5, ease.inOut) : 0;
    plankHinge.rotation.z = -up * 1.45;
    wheel.rotation.x = -up * 9;
    { plankHinge.updateMatrixWorld(true); const tip = new THREE.Vector3(-0.93, 0.04, 0); strings.forEach((s, i) => { const z = i ? 0.4 : -0.4; const a = new THREE.Vector3(19.35, 0.88, z), b = new THREE.Vector3(tip.x, tip.y, z).applyMatrix4(plankHinge.matrixWorld); s.position.copy(a); const d = b.clone().sub(a); s.scale.set(1, d.length(), 1); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }); }
    sheep.visible = si === 16 && t > wSheep - 0.9;
    if (sheep.visible) { const k = clamp((t - (wSheep - 0.9)) / 4.2); const p0 = [16.6, 0, -0.9], p1 = [22.5, 0, -2.6]; const x = lerp(p0[0], p1[0], k), z = lerp(p0[2], p1[2], k); sheep.position.set(x, Math.abs(Math.sin(t * 9)) * 0.04, z); sheep.rotation.y = Math.atan2(-(p1[2] - p0[2]), p1[0] - p0[0]); const hd = sheep.getObjectByName('head'); hd.rotation.z = Math.sin(t * 3) * 0.15 - 0.1; }
    // coin S17
    coin.visible = si === 17;
    if (si === 17) { const k = prog(t, T0(17) - 0.05, wCoin - T0(17) + 0.3, ease.out); const x = lerp(-34, -2, k); coin.position.set(x, CR, -40); coin.rotation.set(0, 0, -(x + 34) / CR); if (k >= 1) coin.rotation.z += Math.sin((t - wCoin - 0.25) * 9) * 0.05 * Math.max(0, 1 - (t - wCoin) * 0.6); }
    // Gus: gag (S16), finale (S19)
    gus.visible = si === 16 || si === 19;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    if (si === 16) {
      const camP = gagCam(t, uOf(t, 16)).pos;
      const land = prog(t, T0(16) - 0.05, 0.5, ease.out);
      gus.position.set(GG.x, Math.sin(land * Math.PI) * 0.8, GG.z + (1 - land) * 2);
      if (land < 0.98) { gus.rotation.y = faceTo(gus.position, [19.45, 0, 0.62]); gus.userData.flap(t, true); }
      else if (t < wShut + 0.4) {
        // faces the wheel and cranks it with a wing
        gus.rotation.y = faceTo(gus.position, [19.45, 0, 0.62]); foldWings();
        const cr = t > wCrank - 0.2; gusWings[0].rotation.x = cr ? (0.4 + 0.6 * Math.sin(t * 14)) * gusWings[0].userData.side : 0.75 * gusWings[0].userData.side;
        gus.position.y = cr ? Math.abs(Math.sin(t * 14)) * 0.03 : 0;
      } else if (t < wSheep + 0.5) {
        // proud: turns to the camera, chest out
        gus.rotation.y = faceTo(gus.position, camP, 0.35); gus.rotation.z = 0.12; foldWings(); gus.position.y = Math.abs(Math.sin(t * 5)) * 0.03;
      } else {
        // the sheep ambles past behind: Gus whips round to stare at it, then back at the camera
        const sp = sheep.position; const look = t < wBehind + 0.3 ? [sp.x, 0, sp.z] : camP; gus.rotation.y = faceTo(gus.position, look, t < wBehind + 0.3 ? 0 : 0.4); foldWings();
        gus.position.y = t < wSheep + 0.7 ? Math.sin(clamp((t - wSheep - 0.5) / 0.2) * Math.PI) * 0.25 : 0;
      }
    } else if (si === 19) {
      const k = prog(t, T0(19) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const camP = finCam(t, uOf(t, 19)).pos;
      gus.rotation.y = faceTo(gus.position, camP, 0.5 + Math.sin(t * 2.0) * 0.06);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bSecure, curSi === 16 && t > wShut + 0.1 && t < wSheep + 0.4 ? popK(t, wShut + 0.1, 0.3) : 0);
    kit.popScale(bBack, curSi === 16 && t > wBehind - 0.1 ? popK(t, wBehind - 0.1, 0.3) : 0);
    if (curSi === 16) { bSecure.position.copy(gus.position).addScaledVector(_u, 0.95).addScaledVector(_r, -0.15); bBack.position.copy(gus.position).addScaledVector(_u, 0.95).addScaledVector(_r, -0.3); }
    kit.popScale(bNext, curSi === 19 && t > T0(19) + 0.5 ? popK(t, T0(19) + 0.5, 0.3) : 0);
    if (curSi === 19) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.55).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // S0 hook: fast low run up the ramp road over the olive groves, swinging onto the bare plateau as the blocks land
  dir.follow(0, (t, u) => {
    const x = lerp(176, 40, ease.out(u) * 0.75 + u * 0.25), z = 9.4 + Math.sin(t * 1.7) * 1.0;
    const sw = ease.inOut(clamp((u - 0.6) / 0.4));
    const pos = [x, hillY(Math.hypot(x, z)) + lerp(5.5, 5.5, sw) + Math.sin(t * 5) * 0.12, z];
    const look = seg([x - 16, hillY(Math.max(0, x - 16)) - 1.0, 6], [28, 1.0, 3], sw);
    return { pos, look };
  });
  // S1-S2: arc round the fort as it pops up, then rises as the corners are sliced off
  dir.follow(T0(1), (t, u) => { const k = clamp((t - T0(1)) / (T0(3) - T0(1))), e = ease.inOut(k); const a = lerp(1.35, -0.75, e), r = lerp(50, 45, e); return { pos: [Math.cos(a) * r, lerp(15, 42, e), Math.sin(a) * r], look: [0, lerp(8, 4, e), 0] }; });
  // S3: orbit as the eight towers pop up
  dir.follow(T0(3), (t, u) => { const a = lerp(-0.2, 0.9, u), r = lerp(52, 45, u); return { pos: [Math.cos(a) * r, lerp(36, 28, u), Math.sin(a) * r], look: [0, 9, 0] }; });
  // S4: close round the top of tower 0
  dir.follow(T0(4), (t, u) => { const a = lerp(-1.2, 0.8, u), r = lerp(10, 7.5, u); return { pos: [T0p.x + Math.cos(a) * r, HT + lerp(7, 5, u), T0p.z + Math.sin(a) * r], look: [T0p.x, HT, T0p.z] }; });
  // S5: drop into the courtyard as the plug sinks out
  dir.follow(T0(5), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(3, -2, u), lerp(46, 13, e), lerp(16, 8, e)], look: [0, 0, lerp(0, -2, e)] }; });
  // S6-S7: high orbit over the cutaway rooms
  dir.follow(T0(6), (t, u) => { const k = clamp((t - T0(6)) / (T0(8) - T0(6))); const a = lerp(0.5, 1.9, k), r = lerp(24, 30, k); return { pos: [Math.cos(a) * r, lerp(46, 40, k), Math.sin(a) * r], look: [0, lerp(0, 8, k), 0] }; });
  // S8: plateau edge, a worker tips an empty bucket, looking out over dry slopes
  const WK = new THREE.Vector3(49, 0, -20);
  dir.follow(T0(8), (t, u) => ({ pos: [lerp(40, 44, u), lerp(3.4, 2.6, u), lerp(-12, -24, u)], look: [lerp(80, 90, u), -16, lerp(-34, -42, u)] }));
  // S9: rain over the roof, close past the east towers
  dir.follow(T0(9), (t, u) => { const a = lerp(-0.75, 0.35, u), r = lerp(32, 28, u); return { pos: [Math.cos(a) * r, lerp(31, 26, u), Math.sin(a) * r], look: [Math.cos(a) * 14, 19, Math.sin(a) * 14] }; });
  // S10: inside the courtyard, looking down through the floor at the cistern
  dir.follow(T0(10), (t, u) => { const a = lerp(-0.2, 2.0, u), r = lerp(7.2, 6.2, u); return { pos: [Math.cos(a) * r, lerp(9.5, 4.5, u), Math.sin(a) * r], look: [-Math.cos(a) * 2, -3.0, -Math.sin(a) * 2] }; });
  // S11: inside the latrine tower room
  dir.follow(T0(11), (t, u) => { const pos = [LAT.x + lerp(-1.7, 1.6, u), lerp(2.9, 1.7, u), LAT.z + lerp(0.6, 0.2, u)]; return { pos, look: [LAT.x + lerp(-1.6, 1.8, u), lerp(0.8, 1.2, u), LAT.z - 2.3] }; });
  // S12: slide along the east facade to the coral breccia portal
  dir.follow(T0(12), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(27, 24.5, e), lerp(6.5, 3.6, e), lerp(-13, 1.5, e)], look: [AO, lerp(6, 3.6, e), lerp(-7, 0.2, e)] }; });
  // S13: inside the upper room, rising up a marble column cluster to the ribbed vault
  dir.follow(T0(13), (t, u) => { const e = ease.inOut(u); const pos = [VR.x + lerp(1.2, 0.4, e), lerp(1.4, 4.6, e), VR.z + lerp(1.6, 0.6, e)]; return { pos, look: [VR.x + lerp(3.9, 2.4, e), lerp(2.2, 8.4, e), VR.z + lerp(3.9, 2.2, e)] }; });
  // S14-S15: low orbit round the base, rising as the questions pop
  dir.follow(T0(14), (t, u) => { const k = clamp((t - T0(14)) / (T0(16) - T0(14))); const a = lerp(-0.85, 1.05, k), r = lerp(34, 46, k); return { pos: [Math.cos(a) * r, lerp(2.2, 24, ease.inOut(k)), Math.sin(a) * r], look: [0, lerp(10, 12, k), 0] }; });
  // S16: Gus gag at the main portal
  dir.follow(T0(16), gagCam);
  // S17: alongside the rolling coin, castle behind
  dir.follow(T0(17), (t, u) => { const x = coin.position.x; return { pos: [x + lerp(5, 1, u), lerp(3.6, 4.2, u), -40 - lerp(11, 9.5, u)], look: [x - 0.6, CR + 0.6, -40] }; });
  // S18: golden orbit
  dir.follow(T0(18), (t, u) => { const a = lerp(1.25, -0.05, u), r = lerp(52, 46, u); return { pos: [Math.cos(a) * r, lerp(8, 20, u), Math.sin(a) * r], look: [0, lerp(9, 11, u), 0] }; });
  // S19: Gus on a stone block, camera gliding alongside at constant distance (no push)
  dir.follow(T0(19), finCam);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wHill, wEight0, wSquare, wMoat1, wOct, wEight3, wCrown, wOctT, wAcross, wHollow, w18, wRooms, wTrap, w16, wRiver, wRain, wTanks, wCistern, wLatr, w1240, wLime, wBreccia, wMarble, wMoat, wDraw, wArch, wFort, wLodge, wShow, wShut, wBehind, wCoin, T0(18) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  blockList.forEach((b, n) => n % 3 === 0 && sfx.push({ t: wEight0 - 0.55 + n * 0.07, type: 'thud' }));
  sfx.push({ t: wSquare - 0.1, type: 'thud' }, { t: wFour, type: 'thud' }, { t: wHollow + 0.4, type: 'thud' }, { t: wStack + 0.8, type: 'thud' });
  for (let k = 0; k < 8; k++) sfx.push({ t: wPlant - 0.1 + k * 0.22 + 0.15, type: 'thud' });
  sfx.push({ t: wShut + 0.3, type: 'thud' }, { t: wBehind - 0.1, type: 'pop' }, { t: wCoin + 0.2, type: 'ding' }, { t: w16, type: 'ding' }, { t: w18, type: 'ding' }, { t: wAcross, type: 'ding' }, { t: T0(18) + 0.4, type: 'ding' }, { t: T0(19) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Windcatchers of Yazd — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { fm, mergedMesh, arrow, V, pathLen, alongPath, flow, arrowTrain, particles, dustCloud, donkey, withFollow, bandGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && t < (S[i + 1] ? T0(i + 1) : 1e9);
  const W = words || [];
  const at = (re, a = 0) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  // ---------------- palette ----------------
  const MUD = [0xd8b183, 0xcfa576, 0xe0bd90, 0xc99c6c, 0xd3ab7c], MUDL = 0xe6c79c, DARK = 0x4a3426, SAND = 0xe4cca2;
  const mud = fm(kit, 0xd6ad7e), mudL = fm(kit, MUDL), mudD = fm(kit, 0xc29868), dark = fm(kit, DARK), stone = fm(kit, 0xe8ddc8);
  const waterM = kit.mat(0x58b4d6, { unique: true, roughness: 0.25, metalness: 0.1, emissive: 0x0c3a52, emissiveIntensity: 0.4 });

  // ---------------- key places ----------------
  const RX = 7, RZ = 5, RH = 6, TB = 6.7, TS = 15, TBand = 18.2, TT = 19, TW = 1.8;   // hero room + its tower
  const DX = -150, DZ = -140, DH = 33.8;                                              // Dolatabad tower (on its pavilion)
  const YX = 250, YZ = -38;                                                           // yakhchal dome centre
  const AL = 45;                                                                      // the shaded alley (along x at z = 45)
  const inF = (x, z) => x > -80 && x < 80 && z > 5 && z < 60;                         // cut-away zone in front of the section

  // camera corridors kept free of windcatchers: [a, b] (xz segments)
  const HOOK = [[138, 12.5, 104], [19, 11, 5]];
  const ROOF = [[-100, 17, 76], [-36, 15, 70]];
  const FLYIN = [[48, 25, 44], [-10, 17.5, 9]];
  const corridors = [HOOK, ROOF, FLYIN];
  const segD = (x, z, [a, b]) => { const ax = a[0], az = a[2], bx = b[0] - ax, bz = b[2] - az; const k = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)); return Math.hypot(x - ax - bx * k, z - az - bz * k); };

  // ---------------- ground (with a removable patch in front of the cut-away section) ----------------
  const gMat = fm(kit, SAND);
  const gp = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), gMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; scene.add(m); return m; };
  gp(3000, 1505, 0, 5 - 1505 / 2); gp(3000, 1440, 0, 60 + 720);
  gp(1420, 55, -80 - 710, 32.5); gp(1420, 55, 80 + 710, 32.5);
  const fGround = gp(160, 55, 0, 32.5);

  // far hills (the qanat's source) + qanat well mounds on the way in
  const rH = rng(21);
  for (let n = 0; n < 16; n++) {
    const h = 35 + rH() * 50, r = 150 + rH() * 120;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), fm(kit, [0xc7a27a, 0xb8916a, 0xd2b08a][n % 3])); c.position.set(-640 - rH() * 260, h / 2 - 2, -420 + n * 60 + rH() * 30); c.rotation.y = rH() * 3; scene.add(c);
  }
  for (let n = 0; n < 9; n++) { const h = 25 + rH() * 35, r = 120 + rH() * 90; const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), fm(kit, 0xcaa680)); c.position.set(-300 + n * 120, h / 2 - 2, -720 - rH() * 120); scene.add(c); }
  {
    const ring = new THREE.CylinderGeometry(2.6, 3.6, 1.3, 9), hole = new THREE.CylinderGeometry(1.0, 1.0, 1.35, 8);
    const xs = []; for (let x = -232; x > -600; x -= 22) xs.push(x);
    const a = new THREE.InstancedMesh(ring, fm(kit, 0xc9a77c), xs.length), b = new THREE.InstancedMesh(hole, dark, xs.length), o = new THREE.Object3D();
    xs.forEach((x, i) => { o.position.set(x, 0.65, 3 + Math.sin(i) * 2); o.updateMatrix(); a.setMatrixAt(i, o.matrix); o.position.y = 0.7; o.updateMatrix(); b.setMatrixAt(i, o.matrix); });
    a.castShadow = a.receiveShadow = true; scene.add(a, b);
  }

  // ---------------- the city: mud-brick blocks, domes, windcatchers (merged, two sets: main + front zone) ----------------
  const R = rng(1544), mainL = [], frontL = [], domesMain = [], domesFront = [];
  for (let x0 = -210; x0 < 210; x0 += 15) for (let z0 = -210; z0 < 180; z0 += 15) {
    const cx = x0 + 7.5, cz = z0 + 7.5;
    if (Math.abs(cx) < 18 && cz > -16 && cz < 30) continue;                       // hero house + courtyard
    if (cx > -205 && cx < -95 && cz > -175 && cz < -45) continue;                 // Dolatabad garden
    if (R() < 0.05 && Math.abs(cz - AL) > 10) continue;                           // the odd open square
    const alleyRow = Math.abs(cz - (AL - 7.5)) < 1 || Math.abs(cz - (AL + 7.5)) < 1;
    const w = 10.5 + R() * 1.6, d = alleyRow ? 11 : 10.5 + R() * 1.6;
    const h = alleyRow ? 6.5 + R() * 2 : 4.5 + R() * 3.5, col = MUD[Math.floor(R() * MUD.length)];
    const L = inF(cx, cz) ? frontL : mainL;
    L.push({ s: [w, h, d], p: [cx, h / 2, cz], c: col });
    L.push({ s: [w + 0.3, 0.45, d + 0.3], p: [cx, h + 0.22, cz], c: MUDL });          // parapet band
    L.push({ s: [1.2, 2.2, 0.12], p: [cx + (R() - 0.5) * (w - 3), 1.1, cz + d / 2 + 0.06], c: 0x5a3c26 });   // door
    L.push({ s: [0.12, 2.2, 1.2], p: [cx + w / 2 + 0.06, 1.1, cz + (R() - 0.5) * (d - 3)], c: 0x5a3c26 });
    for (let k = 0; k < 2; k++) L.push({ s: [0.9, 0.9, 0.12], p: [cx + (R() - 0.5) * (w - 2), h * 0.62, cz + d / 2 + 0.06], c: 0x6a4a32 });  // small high windows
    if (R() < 0.45) L.push({ s: [2.6, 0.1, 1.7], p: [cx + (R() - 0.5) * (w - 4), h + 0.5, cz + (R() - 0.5) * (d - 4)], c: [0xa8382c, 0x3f6fa8, 0xd9a23a, 0x2f6f4f, 0x7a2f5a][Math.floor(R() * 5)] });   // rugs drying on the roof
    if (R() < 0.4) L.push({ s: [1.1, 0.08, 1.1], p: [cx + (R() - 0.5) * (w - 3), h + 0.48, cz + (R() - 0.5) * (d - 3)], c: 0x5a3c26 });   // roof hatch
    if (R() < 0.3) L.push({ s: [0.12, 1.2, w * 0.5], p: [cx - w / 2 - 0.06, h * 0.5, cz], c: 0xb88a5c });   // buttress stripe
    const tw = 2.2 + R() * 1.4, th = 5 + R() * 9;
    const tx = cx + (R() < 0.5 ? -1 : 1) * (w / 2 - tw / 2 - 0.6), tz = cz + (R() < 0.5 ? -1 : 1) * (d / 2 - tw / 2 - 0.6);
    const blocked = corridors.some(c => segD(tx, tz, c) < 8);
    if (R() < 0.48 && !blocked) {
      const y0 = h, y1 = h + th, sh = Math.min(3.2, th * 0.4);
      L.push({ s: [tw, th, tw], p: [tx, (y0 + y1) / 2, tz], c: MUDL });
      L.push({ s: [tw + 0.5, 0.45, tw + 0.5], p: [tx, y1 + 0.22, tz], c: 0xd0a878 });
      const ns = tw > 3 ? 3 : 2;
      for (let s = 0; s < ns; s++) {
        const off = (s - (ns - 1) / 2) * (tw / ns);
        L.push({ s: [0.38, sh, 0.12], p: [tx + off, y1 - 0.5 - sh / 2, tz + tw / 2 + 0.05], c: DARK });
        L.push({ s: [0.38, sh, 0.12], p: [tx + off, y1 - 0.5 - sh / 2, tz - tw / 2 - 0.05], c: DARK });
        L.push({ s: [0.12, sh, 0.38], p: [tx + tw / 2 + 0.05, y1 - 0.5 - sh / 2, tz + off], c: DARK });
        L.push({ s: [0.12, sh, 0.38], p: [tx - tw / 2 - 0.05, y1 - 0.5 - sh / 2, tz + off], c: DARK });
      }
    } else if (R() < 0.35) (inF(cx, cz) ? domesFront : domesMain).push([cx + (R() - 0.5) * 3, h + 0.45, cz + (R() - 0.5) * 3, 2.4 + R() * 1.6]);
  }
  // covered stretches (sabat) over the alley
  for (const x of [38, 16, -6, -29]) { frontL.push({ s: [6, 1.4, 4.4], p: [x, 5.4, AL], c: 0xc99c6c }); frontL.push({ s: [6, 0.5, 0.6], p: [x, 4.5, AL - 1.9], c: 0xb98d60 }); frontL.push({ s: [6, 0.5, 0.6], p: [x, 4.5, AL + 1.9], c: 0xb98d60 }); }
  const cityMain = mergedMesh(scene, mainL), cityFront = mergedMesh(scene, frontL);
  const domeGeo = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const mkDomes = list => { const im = new THREE.InstancedMesh(domeGeo, fm(kit, 0xd9b68a), Math.max(1, list.length)), o = new THREE.Object3D(); list.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.scale.set(r, r * 0.8, r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.count = list.length; im.castShadow = im.receiveShadow = true; scene.add(im); return im; };
  mkDomes(domesMain); const domesF = mkDomes(domesFront);
  console.error(`yazd: ${mainL.length + frontL.length} city boxes`);

  // ---------------- the hero house ----------------
  const hero = new THREE.Group(); scene.add(hero);
  kit.box(hero, [8, RH, 10], 0, [-11, 0, 0], { material: mud });                    // west wing
  kit.box(hero, [8, RH, 10], 0, [11, 0, 0], { material: mud });                     // east wing
  kit.box(hero, [30, 6.5, 8], 0, [0, 0, -9], { material: mudD });                   // back wing
  for (const x of [-11, 11]) kit.box(hero, [8.3, 0.45, 10.3], 0, [x, RH, 0], { material: mudL });
  kit.box(hero, [30.3, 0.45, 8.3], 0, [0, 6.5, -9], { material: mudL });
  // room roof with the shaft hole
  const roof = new THREE.Group(); hero.add(roof);
  kit.box(roof, [RX - TW, 0.7, 2 * RZ], 0, [-(RX + TW) / 2, RH, 0], { material: mudL });
  kit.box(roof, [RX - TW, 0.7, 2 * RZ], 0, [(RX + TW) / 2, RH, 0], { material: mudL });
  kit.box(roof, [2 * TW, 0.7, RZ - TW], 0, [0, RH, -(RZ + TW) / 2], { material: mudL });
  kit.box(roof, [2 * TW, 0.7, RZ - TW], 0, [0, RH, (RZ + TW) / 2], { material: mudL });
  // room interior
  kit.box(hero, [2 * RX, 0.1, 2 * RZ], 0, [0, 0, 0], { material: fm(kit, 0xb98f66) });
  kit.box(hero, [4, 0.06, 5], 0, [4.6, 0.1, -1], { material: fm(kit, 0xa8382c) });
  kit.box(hero, [3.2, 0.07, 1.2], 0, [4.6, 0.12, -1], { material: fm(kit, 0xe2b04a) });
  for (const z of [-3.6, -2, -0.4]) kit.box(hero, [1.2, 0.5, 1.0], 0, [6.2, 0.1, z], { material: fm(kit, 0x3f6fa8) });
  for (const x of [-5, -3.2, 3, 5]) kit.box(hero, [1.2, 2.2, 0.2], 0, [x, 2.2, -4.92], { material: fm(kit, 0x8a6446) });   // wall niches
  for (const [x, z] of [[-6.2, -4.2], [-5.5, -4.3], [6.3, 3.8]]) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), fm(kit, 0xa8643c)); j.position.set(x, 0.5, z); j.castShadow = true; hero.add(j); }
  // pool under the tower
  for (const [w, d, x, z] of [[4.6, 0.4, 0, 2.1], [4.6, 0.4, 0, -2.1], [0.4, 4.6, 2.1, 0], [0.4, 4.6, -2.1, 0]]) kit.box(hero, [w, 0.5, d], 0, [x, 0, z], { material: stone });
  const pool = kit.box(hero, [3.8, 0.38, 3.8], 0, [0, 0.02, 0], { material: waterM });
  // front wall (with a window) — hidden for the doll-house cut
  const frontWall = new THREE.Group(); hero.add(frontWall);
  const FZ = RZ - 0.4, WX0 = 2, WX1 = 4.6, WY0 = 1.3, WY1 = 4;
  kit.box(frontWall, [RX + WX0, RH, 0.8], 0, [(-RX + WX0) / 2, 0, FZ], { material: mud });
  kit.box(frontWall, [RX - WX1, RH, 0.8], 0, [(RX + WX1) / 2, 0, FZ], { material: mud });
  kit.box(frontWall, [WX1 - WX0, WY0, 0.8], 0, [(WX0 + WX1) / 2, 0, FZ], { material: mud });
  kit.box(frontWall, [WX1 - WX0, RH - WY1, 0.8], 0, [(WX0 + WX1) / 2, WY1, FZ], { material: mud });
  kit.box(frontWall, [WX1 - WX0 + 0.5, 0.25, 1.0], 0, [(WX0 + WX1) / 2, WY0 - 0.25, FZ + 0.1], { material: mudL });
  kit.box(frontWall, [3.2, 3.6, 0.12], 0, [-3.5, 0, RZ + 0.02], { material: fm(kit, 0x5a3c26) });   // door
  const shutters = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s < 0 ? WX0 : WX1, (WY0 + WY1) / 2, RZ + 0.05); frontWall.add(piv);
    const sh = kit.box(piv, [(WX1 - WX0) / 2, WY1 - WY0, 0.12], 0, [-s * (WX1 - WX0) / 4, -(WY1 - WY0) / 2, 0], { material: fm(kit, 0x2f6f8f) });
    kit.box(piv, [0.1, WY1 - WY0 - 0.4, 0.14], 0, [-s * (WX1 - WX0) / 4, -(WY1 - WY0) / 2 + 0.2, 0.02], { material: fm(kit, 0x1f4f66) });
    piv.userData.s = s; shutters.push(piv);
  }
  // the windcatcher: walls with real slot openings at the top; the front (+z) face is a separate group for the cut
  const tower = new THREE.Group(); tower.position.y = TB; hero.add(tower);
  const towerFront = new THREE.Group(); tower.add(towerFront);
  const tH = TT - TB, slotY0 = TS - TB, slotY1 = TBand - TB;
  const face = (g, nx, nz) => {
    const along = nx ? [0, 0, 1] : [1, 0, 0], px = nx * (TW - 0.2), pz = nz * (TW - 0.2);
    const S3 = (w, h, y, a) => kit.box(g, nx ? [0.4, h, w] : [w, h, 0.4], 0, [px + along[0] * a, y, pz + along[2] * a], { material: mudL });
    S3(2 * TW, slotY0, 0, 0); S3(2 * TW, tH - slotY1, slotY1, 0);
    for (const a of [-1.575, -0.525, 0.525, 1.575]) S3(0.45, slotY1 - slotY0, slotY0, a);
  };
  face(tower, -1, 0); face(tower, 1, 0); face(tower, 0, -1); face(towerFront, 0, 1);
  kit.box(tower, [2 * TW + 0.7, 0.6, 2 * TW + 0.7], 0, [0, tH, 0], { material: fm(kit, 0xd0a878) });
  for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9], [0, -1.9], [0, 1.9], [-1.9, 0], [1.9, 0]]) kit.box(tower, [0.5, 0.6, 0.5], 0, [x, tH + 0.6, z], { material: fm(kit, 0xd0a878) });
  kit.box(tower, [2 * TW - 0.6, 0.15, 0.15], 0, [0, slotY0 - 0.6, 0], { material: fm(kit, 0x8a6446) });   // timber tie
  // courtyard (in the cut-away zone)
  const court = new THREE.Group(); scene.add(court);
  for (const s of [-1, 1]) kit.box(court, [0.8, 3.6, 22], 0, [s * 14.6, 0, 16], { material: mud });
  kit.box(court, [11, 3.6, 0.8], 0, [-9.5, 0, 26.6], { material: mud }); kit.box(court, [11, 3.6, 0.8], 0, [9.5, 0, 26.6], { material: mud });
  for (const [x, z] of [[-13.4, 7], [-13.4, 11], [13.4, 7], [13.4, 25.5], [-13.4, 25.5]]) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.35, 0.9, 8), fm(kit, 0xa8643c)); j.position.set(x, 0.45, z); j.castShadow = true; court.add(j); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), fm(kit, 0x6faa55)); b.position.set(x, 1.3, z); court.add(b); }
  kit.box(court, [8, 0.2, 3], 0, [3.3, 0, 9], { material: stone });
  // family
  const mom = kit.person(hero, [3.3, 0.1, 3.1], 1.05), kid = kit.person(hero, [-4.6, 0.1, -1.2], 0.75), dad = kit.person(hero, [4.4, 0.16, -1.6], 1.05);
  const runner = kit.person(court, [0, 0, 9], 0.7);
  const fanPiv = new THREE.Group(); fanPiv.position.set(4.75, 1.25, -1.35); hero.add(fanPiv); kit.box(fanPiv, [0.7, 0.55, 0.05], 0, [0, 0.35, 0], { material: fm(kit, 0xe2b04a) });

  // thermometers
  const thermo = (parent, [x, y, z], h) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const r = h * 0.07;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), kit.mat(0xffffff, { unique: true, roughness: 0.3 })); tube.position.y = h / 2 + r; g.add(tube);
    const fillM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(r * 1.9, 14, 10), fillM); bulb.position.y = r; g.add(bulb);
    const fg = new THREE.CylinderGeometry(r * 1.06, r * 1.06, 1, 10); fg.translate(0, 0.5, 0);
    const fill = new THREE.Mesh(fg, fillM); fill.position.y = r * 1.5; g.add(fill);
    for (let k = 1; k < 8; k++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(r * 0.9, h * 0.012, r * 0.2), kit.mat(0x333333)); tk.position.set(r * 0.8, r + k * h / 8, r * 0.75); g.add(tk); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.userData.set = (k, col) => { fill.scale.y = Math.max(0.01, k * (h - r)); if (col != null) { fillM.color.set(col); fillM.emissive.set(col); } };
    return g;
  };
  const bigTherm = thermo(scene, [5, 6.5, -9.5], 15);
  const roomTherm = thermo(hero, [-5.6, 0.1, 2.6], 2.6);

  // ---------------- underground section (qanat) ----------------
  const earth = new THREE.Group(); scene.add(earth); earth.visible = false;
  const eTop = fm(kit, 0xb08a60), eMid = fm(kit, 0x9c7a55), eLow = fm(kit, 0x8a6a4a);
  kit.box(earth, [160, 6.95, 19], 0, [0, -7, -4.5], { material: eTop });
  kit.box(earth, [160, 3.5, 15], 0, [0, -10.5, -6.5], { material: eMid });
  kit.box(earth, [160, 16, 19], 0, [0, -26.5, -4.5], { material: eLow });
  kit.box(earth, [160, 0.4, 4], 0, [0, -10.9, 3], { material: eLow });
  const rE = rng(77);
  for (let n = 0; n < 9; n++) kit.box(earth, [160, 0.35, 0.1], 0, [0, -1.2 - n * 0.65 - (n > 5 ? 4.5 : 0) - rE() * 0.2, 5.02], { material: fm(kit, [0xc39a6c, 0xa07c58, 0x8f6d4c][n % 3]) });
  for (let n = 0; n < 160; n++) { const x = -78 + rE() * 156, y = -0.8 - rE() * 22; if (y < -6.8 && y > -11) continue; kit.box(earth, [0.3 + rE() * 0.7, 0.25 + rE() * 0.5, 0.2], 0, [x, y, 5.05], { material: fm(kit, [0x7d6a55, 0xcdb48e, 0x6e5c48][n % 3]) }); }
  for (const x of [-64, -40, -18, 26, 50, 72]) kit.box(earth, [1.4, 7, 0.12], 0, [x, -7, 5.03], { material: dark });   // well shafts
  kit.box(earth, [1.6, 7.4, 0.12], 0, [0, -7.2, 5.03], { material: fm(kit, 0x3d2b1e) });                               // feed shaft to the pool
  const shaftWater = kit.box(earth, [1.0, 1, 0.14], 0, [0, -7.2, 5.06], { material: waterM });
  const tunWater = kit.box(earth, [160, 0.8, 2.2], 0, [0, -10.5, 2.1], { material: waterM });
  const waterFlow = flow(kit, earth, [-1, 0, 1].map(o => [V(-80, -9.75 + o * 0.12, 2.1 + o * 0.6), V(80, -9.75 + o * 0.12, 2.1 + o * 0.6)]), 520, { speed: 7, size: 0.16, jitter: 0.25, seed: 3 });
  const upFlow = flow(kit, earth, [[V(0.3, -9.6, 2.4), V(0, -6, 5.15), V(0, -0.6, 5.15), V(0, 0.4, 2.2)]], 60, { speed: 3, size: 0.14, jitter: 0.25, seed: 4 });

  // ---------------- air flow: streams + arrows ----------------
  const air = new THREE.Group(); scene.add(air);
  const DOWN = [-0.8, 0, 0.8].map(o => [V(-34, 16.6 + o * 0.6, o), V(-2.8, 16.6 + o * 0.5, o * 0.8), V(-0.6, 15.6, o * 0.6), V(o * 0.4, 11, o * 0.6), V(o * 0.4, 5.5, o * 0.6), V(o * 0.5, 1.8, o * 0.5), V(1.6 + o * 0.4, 0.9, 1.6), V(3.3 + o * 0.5, 2.6, 4.6), V(3.3 + o * 0.6, 3.0, 7.5)]);
  const uPool = (() => { const p = DOWN[1]; let a = 0; for (let i = 1; i <= 6; i++) a += p[i].distanceTo(p[i - 1]); return a / pathLen(p); })();
  const STACK = [-0.8, 0, 0.8].map(o => [V(-4 + o, 0.8, -2 + o), V(-1 + o * 0.3, 2.6, -0.4), V(o * 0.4, 6.4, o * 0.4), V(o * 0.4, 15.2, o * 0.4), V(1.0, 16.6 + o * 0.5, o * 0.7), V(3.2, 16.9 + o * 0.5, o * 0.8), V(18, 20 + o, o * 2)]);
  const DUST = [-1, 0, 1].map(o => [V(-30, 7 + o, 22 + o * 2), V(-9, 4 + o * 0.4, 14 + o), V(2.6 + o * 0.6, 3.0 + o * 0.5, 7.5), V(3.3 + o * 0.5, 2.8 + o * 0.5, 4.6), V(3.0 + o, 2.2, 1.5), V(0 + o, 1.6, -2.5)]);
  const HIGH = []; for (const y of [21.5, 23.5, 25.5]) for (const z of [-7, -2, 3, 8]) HIGH.push([V(-70, y + z * 0.05, z), V(70, y - z * 0.05, z)]);
  const LOW = []; for (const y of [1.5, 3, 4.5]) for (const z of [19, 23.5]) LOW.push([V(-40, y, z), V(-14, y + 2.5, z - 1), V(14, y + 2, z), V(40, y, z)]);
  const downFlow = flow(kit, air, DOWN, 260, { speed: 7, size: 0.13, jitter: 0.5, seed: 5 });
  const stackFlow = flow(kit, air, STACK, 200, { speed: 4.5, size: 0.15, jitter: 0.5, seed: 6 });
  const dustFlow = flow(kit, air, DUST, 420, { speed: 6.5, size: 0.1, jitter: 1.4, seed: 7 });
  const highFlow = flow(kit, air, HIGH, 520, { speed: 24, size: 0.12, jitter: 0.6, seed: 8 });
  const lowFlow = flow(kit, air, LOW, 360, { speed: 5, size: 0.1, jitter: 1.2, seed: 9 });
  const downArrows = arrowTrain(kit, air, DOWN[1], 7, 0xffffff, 0.42);
  const stackArrows = arrowTrain(kit, air, STACK[1], 6, 0xff5a3a, 0.34);
  const dustArrows = arrowTrain(kit, air, DUST[1], 5, 0xff8a3a, 0.4);
  const highArrows = [arrowTrain(kit, air, [V(-60, 24.5, -3), V(60, 24.5, -3)], 4, 0xdff4ff, 0.6), arrowTrain(kit, air, [V(-60, 22.5, 5), V(60, 22.5, 5)], 4, 0xdff4ff, 0.6)];
  const mist = particles(kit, scene, s => rng(s), 300, 0xdff4ff, { gravity: 1.2, opacity: 0.8 });
  for (let tt = T0(11); tt < T0(12); tt += 0.12) mist.userData.add({ t0: tt, p: [((tt * 37) % 3) - 1.5, 0.5, ((tt * 53) % 3) - 1.5], dir: [0.2, 1, 0.3], n: 5, speed: 1.2, spread: 1.2, life: 1.5, size: 0.35 });
  const feathers = particles(kit, scene, s => rng(s), 200, 0xb9c0cc, { gravity: -1.2 });

  // ---------------- people, donkeys in the lanes ----------------
  const rP = rng(9), walkers = [];
  const lanes = [{ z: AL, x0: -60, x1: 70 }, { z: AL, x0: -60, x1: 70 }, { z: 30, x0: -60, x1: 90 }, { z: 75, x0: -100, x1: 100 }, { z: 15, x0: 20, x1: 120 }, { z: -30, x0: -90, x1: 90 }, { z: 60, x0: -90, x1: 90 }, { x: 30, z0: -90, z1: 100 }, { x: -30, z0: -90, z1: 100 }, { x: 60, z0: -60, z1: 100 }];
  for (let n = 0; n < 76; n++) {
    const ln = lanes[n % lanes.length], p = kit.person(scene, [0, 0, 0], 0.95 + rP() * 0.15);
    const v = (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.6); walkers.push({ p, ln, u0: rP(), v, off: ln.z === AL ? (v > 0 ? 1.35 : -1.35) : (rP() - 0.5) * 1.6, ph: rP() * 6 });
  }
  const donkeys = []; for (let n = 0; n < 7; n++) { const g = donkey(kit, scene, n); donkeys.push({ g, ln: lanes[[0, 2, 3, 5, 7, 0, 6][n]], u0: n * 0.17 + 0.05, v: n % 2 ? -1.2 : 1.2, off: n % 2 ? 1.3 : -1.3 }); }
  // qanat diggers walking the tunnel
  const diggers = [0, 1, 2].map(n => kit.person(earth, [0, -10.5, 4.1], 0.95));
  const laneAt = (o, t) => {
    const ln = o.ln;
    if (ln.z != null) { const L = ln.x1 - ln.x0, u = (((o.u0 * L + o.v * t) % L) + L) % L; return [ln.x0 + u, ln.z + o.off, o.v > 0 ? 0 : Math.PI]; }
    const L = ln.z1 - ln.z0, u = (((o.u0 * L + o.v * t) % L) + L) % L; return [ln.x + o.off, ln.z0 + u, o.v > 0 ? -Math.PI / 2 : Math.PI / 2];
  };

  // ---------------- Dolatabad garden ----------------
  const dg = new THREE.Group(); scene.add(dg);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(104, 128), fm(kit, 0x9cbf6e)); m.rotation.x = -Math.PI / 2; m.position.set(DX, 0.03, -108); m.receiveShadow = true; dg.add(m); }
  for (const [w, d, x, z] of [[106, 1, DX, -172], [106, 1, DX, -44], [1, 128, DX - 53, -108], [1, 128, DX + 53, -108]]) kit.box(dg, [w, 4, d], 0, [x, 0, z], { material: mud });
  kit.box(dg, [26, 9, 16], 0, [DX, 0, DZ], { material: fm(kit, 0xd9b285) });                         // pavilion
  kit.box(dg, [26.6, 0.6, 16.6], 0, [DX, 9, DZ], { material: mudL });
  for (const x of [-8, -4, 0, 4, 8]) kit.box(dg, [2.4, 5.5, 0.2], 0, [DX + x, 0.5, DZ + 8.05], { material: fm(kit, 0x6a4a32) });
  kit.box(dg, [7.2, 0.6, 76], 0, [DX, 0, -92], { material: stone });
  const dPool = kit.box(dg, [6, 0.66, 75], 0, [DX, 0.02, -92], { material: waterM });
  const cyp = new THREE.ConeGeometry(1.5, 9, 7), cypM = fm(kit, 0x3f6e3a);
  for (let z = -128; z <= -54; z += 7) for (const s of [-1, 1]) { const c = new THREE.Mesh(cyp, cypM); c.position.set(DX + s * 8.5, 4.5, z); c.castShadow = true; dg.add(c); }
  for (let n = 0; n < 40; n++) kit.tree(dg, [DX + (n % 2 ? 1 : -1) * (18 + (n * 7) % 30), 0, -60 - (n * 13) % 100], 1.6 + (n % 3) * 0.4);
  // the octagonal tower
  const dT = new THREE.Group(); dT.position.set(DX, 9.6, DZ); dg.add(dT);
  const dh = DH - 9.6, dSlot0 = dh - 9.5, dSlot1 = dh - 1.4;
  const oct = (r, h, y, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), m); c.position.y = y + h / 2; c.rotation.y = Math.PI / 8; c.castShadow = c.receiveShadow = true; dT.add(c); return c; };
  oct(3.4, dSlot0, 0, mudL); oct(2.6, dSlot1 - dSlot0, dSlot0, dark); oct(3.4, dh - dSlot1 - 0.6, dSlot1, mudL); oct(3.9, 0.6, dh - 0.6, fm(kit, 0xd0a878));
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const b = kit.box(dT, [0.5, dSlot1 - dSlot0, 0.8], 0, [Math.cos(a) * 3.0, dSlot0, Math.sin(a) * 3.0], { material: mudL }); b.rotation.y = -a; }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; const b = kit.box(dT, [0.25, 0.5, 2.6], 0, [Math.cos(a) * 3.45, dSlot0 - 2.5, Math.sin(a) * 3.45], { material: fm(kit, 0x8a6446) }); b.rotation.y = -a; }
  const dBar = kit.rod(scene, [DX + 7, 0.1, DZ + 9], [DX + 7, DH, DZ + 9], 0.45, 0, { material: kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 }) });
  const dTicks = [0, DH].map(y => kit.box(scene, [2.4, 0.3, 0.3], 0, [DX + 7, y, DZ + 9], { material: kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 }) }));
  const dAir = flow(kit, scene, [-1, 0, 1].map(o => [V(DX - 40, DH - 4 + o, DZ + o * 2), V(DX - 3.5, DH - 5 + o * 0.5, DZ + o), V(DX, DH - 8, DZ), V(DX, 11, DZ), V(DX + o * 2, 2, DZ + 9), V(DX + o * 2, 1.5, DZ + 30)]), 220, { speed: 8, size: 0.4, jitter: 0.8, seed: 12 });
  const dFlowArrows = arrowTrain(kit, scene, [V(DX - 40, DH - 5, DZ), V(DX - 3.5, DH - 5, DZ), V(DX, DH - 8, DZ), V(DX, 10, DZ)], 5, 0xdff4ff, 0.8);

  // ---------------- yakhchal (ice house) ----------------
  const yk = new THREE.Group(); scene.add(yk);
  { const prof = []; const st = 7; for (let k = 0; k <= st; k++) { const y = k / st * 18, r = 11 * (1 - Math.pow(k / st, 1.25)) + 0.6; prof.push(new THREE.Vector2(r, y)); if (k < st) prof.push(new THREE.Vector2(r - 0.45, y + 0.05)); }
    const dome = new THREE.Mesh(new THREE.LatheGeometry(prof.map(p => p.clone()).sort((a, b) => a.y - b.y), 18), fm(kit, 0xcfa576)); dome.position.set(YX, 0, YZ); dome.castShadow = dome.receiveShadow = true; yk.add(dome); }
  kit.box(yk, [3, 3.6, 3], 0, [YX, 0, YZ + 10.4], { material: mudD }); kit.box(yk, [1.6, 2.6, 0.2], 0, [YX, 0, YZ + 11.95], { material: dark });
  kit.box(yk, [80, 11, 1.6], 0, [YX, 0, -2], { material: mud });
  for (let x = -36; x <= 36; x += 4.5) kit.box(yk, [2.6, 6.5, 0.2], 0, [YX + x, 2.5, -2.9], { material: fm(kit, 0xbf956a) });
  const icePools = [];
  for (const z of [-21, -16.5, -12, -7.5]) { kit.box(yk, [72, 0.35, 3.8], 0, [YX, 0, z], { material: fm(kit, 0x8a6446) }); for (let x = -33; x <= 33; x += 6) kit.box(yk, [0.3, 0.42, 3.3], 0, [YX + x, 0, z], { material: fm(kit, 0x8a6446) }); const m = kit.mat(0x58b4d6, { unique: true, roughness: 0.25 }); icePools.push({ mesh: kit.box(yk, [70, 0.38, 3.2], 0, [YX, 0.02, z], { material: m }), m, z }); }
  const iceBlocks = [], porters = [];
  for (let n = 0; n < 16; n++) { const p = kit.person(yk, [0, 0, 0], 1); const b = kit.box(yk, [0.9, 0.6, 0.7], 0xeaf8ff, [0, 0, 0], { unique: true, emissive: 0x9fd8ff, emissiveIntensity: 0.25 }); porters.push({ p, b, x0: YX - 30 + n * 4, z0: [-21, -16.5, -12, -7.5][n % 4], ph: n * 0.137 }); }
  const sparkle = particles(kit, scene, s => rng(s), 300, 0xffffff, { gravity: 0.5 });
  for (let tt = T0(16) + 0.6; tt < T0(16) + 3.2; tt += 0.1) sparkle.userData.add({ t0: tt, p: [YX - 34 + ((tt * 97) % 68), 0.5, [-21, -16.5, -12, -7.5][Math.floor(tt * 10) % 4]], dir: [0, 1, 0], n: 4, speed: 1.5, spread: 1.5, life: 0.8, size: 0.25 });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  for (let tt = 0; tt < 0.7; tt += 0.1) feathers.userData.add({ t0: T0(15) + 3.35 + tt, p: [1.2, 1.2, 2.6], dir: [0, 1, 0.2], n: 8, speed: 3.2, spread: 1.6, life: 1.4, size: 0.2 });
  for (let tt = 0; tt < 1.4; tt += 0.2) feathers.userData.add({ t0: T0(15) + 1.4 + tt, p: [-2.4, 15.9, 0], dir: [1, 0.1, 0], n: 3, speed: 2.5, spread: 0.8, life: 0.9, size: 0.18 });

  // ---------------- dust around the camera + heat shimmer ----------------
  const dust = dustCloud(scene, 1600, 36, 0.22, 0xe8c99a);
  const shimmer = dustCloud(scene, 700, 30, 0.12, 0xfff2d6); shimmer.material.opacity = 0.5;

  // ---------------- HUD labels (pinned to the frame, clear of the caption band at 42–58 % height) ----------------
  const HUD = [];
  const hud = (o, fx, fy, frac) => { HUD.push({ o, fx, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const L = (txt, fy, frac, opt = {}) => hud(kit.label(scene, txt, [0, 0, 0], 4, opt), 0, fy, frac);
  const TOP = 0.72, BOT = -0.68, HOT = { color: '#ffd2c0' }, COOL = { color: '#d2f0ff' };
  const lYazd = L('YAZD, IRAN', TOP, 0.075), l40 = L('40 °C +', BOT, 0.1, HOT);
  const lPlanA = L('PLAN A: OPEN WINDOWS', TOP, 0.062);
  const lDusty = L('HOT + DUSTY', BOT, 0.085, HOT);
  const lClean = L('CLEANER AIR UP HERE', TOP, 0.065, COOL), lBadgir = L('BADGIR (WINDCATCHER)', BOT, 0.06);
  const lWindIn = L('WIND IN', TOP, 0.085, COOL);
  const lStack = L('STACK EFFECT', TOP, 0.08, HOT), lOut = L('HOT AIR OUT', BOT, 0.075, HOT);
  const lStill = L('STILL HOT', TOP, 0.09, HOT);
  const lQanat = L('QANAT', TOP, 0.1, COOL), lHills = L('WATER FROM THE HILLS', BOT, 0.06);
  const lEvap = L('EVAPORATION', TOP, 0.085, COOL), lCool = L('COOL AIR', BOT, 0.085, COOL);
  const lMud = L('THICK MUD BRICK', TOP, 0.07), lShade = L('SHADED ALLEYS', BOT, 0.075);
  const lYakh = L('YAKHCHAL', TOP, 0.1, COOL), lIce = L('WINTER ICE, KEPT ALL SUMMER', BOT, 0.055);
  const lDolat = L('DOLATABAD GARDEN', TOP, 0.07), l338 = L('33.8 M', BOT, 0.1);
  const lUnesco = L('UNESCO WORLD HERITAGE', TOP, 0.065), l2017 = L('2017', BOT, 0.1);
  const title = L('WINDCATCHERS OF YAZD', 0.74, 0.07), sub = L('Yazd · Iran', -0.7, 0.06);
  const showHud = (o, t, a, b) => { const v = a != null && t >= a && t < b; o.visible = v; o.userData.k = v ? Math.max(0.001, prog(t, a, 0.45, ease.back)) : 0; };
  const pop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };
  const bCough = kit.bubble(scene, 'Cough!', [3.0, 4.5, 6.2], 1.5);
  const bBrrr = kit.bubble(scene, 'Brrr!', [0, 0, 0], 1.3);
  const bAh = kit.bubble(scene, 'Ahh…', [-4.4, 2.6, 1.6], 1.2);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  const BUBS = [bCough, bBrrr, bAh, bNext]; BUBS.forEach(b => (b.visible = false));

  // ---------------- helpers ----------------
  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); };
  const blast = T0(15) + 2.4;                      // Gus gets pulled into the shaft
  const gusPerch = V(-2.45, TB + slotY0 - 0.05, 0);

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    focusSun(inS(t, 16) ? YX : (inS(t, 17) || t >= T0(19)) ? DX : 0, inS(t, 16) ? -20 : (inS(t, 17) || t >= T0(19)) ? -110 : 0, gk);

    // cut-away states
    const doll = (t >= T0(6) && t < T0(12)) || (t >= blast && t < T0(16));
    const under = t >= T0(9) && t < T0(12);
    frontWall.visible = !doll; towerFront.visible = !doll;
    roof.children.forEach(m => (m.castShadow = !doll));
    earth.visible = under; fGround.visible = !under; cityFront.visible = !under; court.visible = !under; domesF.visible = !under;

    // S0 hook: big thermometer shoots up
    bigTherm.visible = t < T0(1);
    bigTherm.userData.set(0.15 + 0.85 * prog(t, 0.35, 2.2, ease.out) + 0.02 * Math.sin(t * 20) * (t > 2.5), 0xe8402f);
    bigTherm.rotation.z = t > 2.4 ? Math.sin(t * 30) * 0.03 * Math.max(0, 1 - (t - 2.4)) : 0;
    showHud(lYazd, t, 0.25, T0(1)); showHud(l40, t, at(/^40/) ?? 2.4, T0(1));

    runner.position.set(-12 + ((t * 3.2) % 24), Math.abs(Math.sin(t * 11)) * 0.25, 8.5 + Math.sin(t * 0.8) * 1.5); runner.rotation.y = 0;
    // S1 shutters swing open
    const op = prog(t, T0(1) + 1.2, 0.9, ease.back);
    hero.scale.y = t >= T0(1) && t < T0(2) ? Math.max(0.02, prog(t, T0(1) + 0.05, 1.1, ease.back)) : 1;
    shutters.forEach(p => (p.rotation.y = p.userData.s * -1.9 * op + (t > T0(1) + 1.3 && t < T0(4) ? Math.sin(t * 9 + p.userData.s) * 0.08 : 0)));
    showHud(lPlanA, t, T0(1) + 0.5, T0(2) + 0.3);

    // tower grows (S5)
    const grow = t < T0(5) ? 0 : prog(t, T0(5) + 0.3, 1.8, ease.out);
    tower.visible = grow > 0.001; tower.scale.set(1, Math.max(0.001, grow), 1);

    // S2-S3 hot dusty wind through the window
    const dk = t >= T0(2) && t < T0(4) ? prog(t, T0(2), 0.8) : 0;
    dustFlow.userData.update(t, dk, 0xd98a4a, 0xc8733a); dustArrows.update(t, dk, 6);
    lowFlow.userData.update(t, (t >= T0(2) && t < T0(4)) ? dk : (inS(t, 4) || inS(t, 5)) ? 1 : 0, 0xd98a4a, 0xd98a4a);
    pop(bCough, t, T0(3) + 1.4, T0(4)); showHud(lDusty, t, T0(3) + 0.4, T0(4));
    mom.rotation.z = inS(t, 3) ? Math.sin(t * 12) * 0.12 : 0; mom.position.y = 0.1 + (inS(t, 3) ? Math.abs(Math.sin(t * 6)) * 0.08 : 0);

    // S4-S5 fast clean wind above the roofs
    const hk = (t >= T0(4) && t < T0(6)) || (t >= T0(14) && t < T0(16)) ? 1 : 0;
    highFlow.userData.update(t, hk, 0xeaf7ff, 0xeaf7ff); highArrows.forEach(a => a.update(t, hk, 20));
    showHud(lClean, t, T0(5) + 0.4, T0(6)); showHud(lBadgir, t, T0(5) + 2.3, T0(6));

    // S6 wind down the shaft, S7 stack effect, S8 still hot, S11 cooled over the pool, S15 Gus rides it
    const dn = (t >= T0(6) && t < T0(7)) || (t >= T0(8) && t < T0(9)) || (t >= T0(11) && t < T0(12)) || (t >= T0(15) && t < T0(16)) ? 1 : 0;
    const hotC = 0xffa040, coolC = 0x5ec8ff;
    const cA = inS(t, 6) ? 0xfff3d6 : inS(t, 15) ? 0xeaf7ff : hotC, cB = inS(t, 11) ? coolC : inS(t, 15) ? 0xbfe8ff : cA;
    downFlow.userData.update(t, dn, cA, cB, uPool); downArrows.update(t, dn, 6, inS(t, 11) ? (((t * 6 / pathLen(DOWN[1])) % 1) > uPool ? coolC : hotC) : (inS(t, 6) || inS(t, 15)) ? 0xffffff : hotC);
    if (inS(t, 11)) downArrows.arrows.forEach(a => { const u = (a.position.y < 1.4 || a.position.z > 1.2) ? 1 : 0; a.userData.mat.color.set(u ? coolC : hotC); a.userData.mat.emissive.set(u ? coolC : hotC); });
    const sk = inS(t, 7) ? prog(t, T0(7), 0.6) : 0;
    stackFlow.userData.update(t, sk, 0xff5a3a, 0xff7a4a); stackArrows.update(t, sk, 4.5);
    showHud(lWindIn, t, T0(6) + 0.3, T0(7)); showHud(lStack, t, T0(7) + 0.3, T0(8)); showHud(lOut, t, T0(7) + 2.6, T0(8));
    showHud(lStill, t, T0(8) + 0.3, T0(9));
    fanPiv.rotation.x = Math.sin(t * 14) * 0.6; dad.rotation.z = inS(t, 8) ? Math.sin(t * 7) * 0.06 : 0;
    const coolK = prog(t, T0(11) + 1.2, 2.5);
    roomTherm.visible = t >= T0(6) && t < T0(12);
    roomTherm.userData.set(0.92 - 0.55 * coolK + 0.03 * Math.sin(t * 9) * (inS(t, 8) ? 1 : 0), new THREE.Color(0xe8402f).lerp(new THREE.Color(0x3aa0e8), coolK).getHex());
    pop(bAh, t, T0(11) + 3.0, T0(12));

    // S9-S11 qanat
    waterFlow.userData.update(t, under ? 1 : 0, 0xbfefff, 0x8fdcff);
    diggers.forEach((p, n) => { p.position.x = -70 + ((t * 1.6 + n * 23) % 70); p.rotation.y = 0; p.position.y = -10.5 + Math.abs(Math.sin(t * 7 + n)) * 0.06; });
    upFlow.userData.update(t, t >= T0(10) + 2 && under ? 1 : 0, 0xbfefff, 0xbfefff);
    const rise = prog(t, T0(10) + 1.5, 2.2, ease.out);
    shaftWater.scale.y = Math.max(0.01, 7.2 * rise); shaftWater.position.y = -7.2;
    pool.position.y = 0.02 + Math.sin(t * 5) * 0.03; tunWater.position.y = -10.5 + 0.4 + Math.sin(t * 3) * 0.04 - 0.4;
    showHud(lQanat, t, T0(10) + 0.3, T0(11)); showHud(lHills, t, T0(10) + 2.4, T0(11));
    showHud(lEvap, t, at(/^evapor/i, T0(11)) ?? T0(11) + 2, T0(12)); showHud(lCool, t, T0(11) + 3.2, T0(12));
    mist.userData.update(t);

    // S13 alley labels
    showHud(lMud, t, T0(13) + 0.4, T0(14)); showHud(lShade, t, T0(13) + 2.4, T0(14));

    // people + donkeys
    walkers.forEach(w => { const [x, z, ry] = laneAt(w, t); w.p.position.set(x, Math.abs(Math.sin(t * 7 + w.ph)) * 0.06, z); w.p.rotation.set(0, ry, Math.sin(t * 7 + w.ph) * 0.05); w.p.visible = !(under && inF(x, z)); });
    donkeys.forEach(d => { const [x, z, ry] = laneAt(d, t); d.g.position.set(x, 0, z); d.g.rotation.y = ry; d.g.userData.walk(t); d.g.visible = !(under && inF(x, z)); });

    // S15 Gus gag
    let gOn = false;
    if (t >= T0(14) + 0.3 && t < T0(16)) {
      gOn = true;
      if (t < T0(15) + 1.0) {                       // flies in on the wind
        const k = prog(t, T0(14) + 0.3, T0(15) + 1.0 - T0(14) - 0.3, ease.out);
        gus.position.set(lerp(-34, gusPerch.x, k), gusPerch.y + lerp(9, 0, k) + Math.sin(t * 5) * 0.3 * (1 - k), lerp(14, 0, k));
        gus.rotation.set(0, Math.PI * 0.95, 0); gus.userData.flap(t, true);
      } else if (t < blast) {                       // perched in the slot, buffeted
        gus.position.copy(gusPerch); gus.position.x += Math.sin(t * 17) * 0.05;
        gus.rotation.set(Math.sin(t * 13) * 0.12, Math.PI, Math.sin(t * 11) * 0.08 - 0.1); gus.userData.flap(t * 0.6, t > blast - 0.6);
      } else if (t < blast + 1.0) {                 // sucked in and down the shaft
        const k = prog(t, blast, 1.0, ease.in), kin = clamp((t - blast) / 0.25);
        gus.position.set(lerp(gusPerch.x, 0, kin) + lerp(0, 1.2, clamp((k - 0.85) / 0.15)), lerp(gusPerch.y, 0.75, k), lerp(0, 2.6, clamp((k - 0.8) / 0.2)));
        gus.rotation.set(t * 9, Math.PI + t * 4, t * 6); gus.userData.flap(t, true);
      } else {                                      // lands by the pool, ruffled
        const k = clamp((t - blast - 1.0) / 0.5);
        gus.position.set(1.2, 0.5 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.4 * (1 - k), 2.6);
        gus.rotation.set(0, 0.6, Math.sin(t * 20) * 0.1 * (1 - k));
        const puff = 1 + 0.25 * Math.max(0, Math.sin(t * 6)); gus.scale.set(0.9 * puff, 0.9 * (2 - puff), 0.9 * puff);
        gus.userData.flap(t * 0.5, true);
      }
      if (t < blast + 1.0) gus.scale.setScalar(0.9);
    } else if (t >= T0(19) + 1.2) {                 // finale: lands on top of Dolatabad
      gOn = true; const k = prog(t, T0(19) + 1.2, 2.2, ease.out), top = DH + 0.05;
      gus.scale.setScalar(1.4);
      gus.position.set(DX + lerp(30, 0.8, k), top + lerp(22, 0, k), DZ + lerp(30, 0.6, k)); gus.rotation.set(0, 0.7 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    feathers.userData.update(t);
    if (t >= blast + 1.3 && t < T0(16)) { bBrrr.position.set(1.4, 2.4, 2.8); pop(bBrrr, t, blast + 1.3, T0(16)); } else bBrrr.visible = false;

    // S16 yakhchal: pools freeze, ice carried in
    const ice = prog(t, T0(16) + 0.4, 2.6);
    icePools.forEach((p, n) => { const k = clamp(ice * 1.3 - n * 0.1); p.m.color.set(new THREE.Color(0x58b4d6).lerp(new THREE.Color(0xeef9ff), k)); p.m.roughness = 0.25 + 0.4 * k; });
    porters.forEach((q, n) => {
      const u = ((t * 0.16 + q.ph) % 1), there = u < 0.5, k = there ? u * 2 : (1 - u) * 2;
      const door = V(YX + (n % 2 ? 1 : -1) * 0.8, 0, YZ + 13);
      const x = lerp(q.x0, door.x, ease.inOut(k)), z = lerp(q.z0 + 1.9, door.z, ease.inOut(k));
      q.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.06, z); q.p.rotation.y = Math.atan2(-(door.z - q.z0), door.x - q.x0) + (there ? 0 : Math.PI);
      q.b.position.set(x, 1.85, z); q.b.visible = there && t > T0(16) + 1.5;
    });
    sparkle.userData.update(t);
    showHud(lYakh, t, T0(16) + 0.4, T0(17)); showHud(lIce, t, T0(16) + 3.0, T0(17));

    // S17 Dolatabad height bar
    const hb = prog(t, T0(17) + 1.2, 2.2, ease.out), barOn = inS(t, 17);
    kit.growRod(dBar, barOn ? hb : 0); dTicks[0].visible = barOn; dTicks[1].visible = barOn && hb > 0.98; dTicks[1].position.y = DH;
    dAir.userData.update(t, inS(t, 17) || t >= T0(19) ? 1 : 0, 0xeaf7ff, 0x9fe0ff, 0.5); dFlowArrows.update(t, inS(t, 17) ? 1 : 0, 9);
    dPool.position.y = 0.02 + Math.sin(t * 4) * 0.02;
    showHud(lDolat, t, T0(17) + 0.3, T0(18)); showHud(l338, t, at(/^33/, T0(17)) ?? T0(17) + 3, T0(18));
    showHud(lUnesco, t, T0(18) + 0.3, T0(19)); showHud(l2017, t, at(/^2017/, T0(18)) ?? T0(18) + 1, T0(19));

    // titles + outro
    showHud(title, t, T0(19) + 0.6, END + 1); showHud(sub, t, T0(19) + 1.1, END + 1);
    bNext.position.set(DX + 1.6, DH + 2.6, DZ + 1.2); pop(bNext, t, T0(20) + 0.5, END + 1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const fol = (t0, a, b, e = ease.cruise) => dir.follow(t0, (t, u) => { const k = e(u); return { pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) }; });
  // A · S0 hook: skim the rooftops toward the thermometer
  fol(0, { pos: HOOK[0], look: [55, 8, 36] }, { pos: HOOK[1], look: [5.5, 13, -9.5] }, ease.linear);
  // B · S1–S2 the naive house: window, shutters open, push in
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(clamp((t - T0(1)) / (T0(3) - T0(1)))); return { pos: [lerp(-15, 7.5, k), lerp(12, 2.8, ease.out(k)), lerp(31, 9.5, k)], look: [lerp(0, 3.3, k), lerp(3, 2.7, k), lerp(2, 4.6, k)] }; });
  // C · S3 hot dusty air pours through the window
  fol(T0(3), { pos: [-7, 1.7, 21], look: [1.5, 3, 4.6] }, { pos: [0.5, 2.6, 10.5], look: [3.3, 2.7, 4.2] });
  // D · S4–S5 tilt up the wall, rise beside the growing tower
  dir.follow(T0(4), (t, u) => {
    if (t < T0(5)) { const k = ease.cruise(clamp((t - T0(4)) / (T0(5) - T0(4)))); return { pos: [lerp(10, 9, k), lerp(2.2, 5, k), lerp(13, 12, k)], look: [lerp(1, 0, k), lerp(8, 9, k), 0] }; }
    const k = ease.cruise(clamp((t - T0(5)) / (T0(6) - T0(5)))), a = lerp(0.65, -0.95, k), r = lerp(12.5, 15, k);
    return { pos: [Math.sin(a) * r, lerp(9, 17, k), Math.cos(a) * r], look: [0, lerp(10, 15.5, k), 0] };
  });
  // E · S6–S7 doll-house: wind down the shaft, then the stack effect
  dir.follow(T0(6), (t, u) => {
    if (t < T0(7)) { const k = ease.cruise(clamp((t - T0(6)) / D(6))); return { pos: [lerp(-16, -2, k), lerp(10, 7, k), lerp(25, 17, k)], look: [lerp(-1.5, 0.5, k), lerp(10, 6.5, k), 0] }; }
    const k = ease.cruise(clamp((t - T0(7)) / (T0(8) - T0(7)))); return { pos: [lerp(8, 14, k), lerp(4, 19, k), lerp(15, 7, k)], look: [lerp(-1, 2.5, k), lerp(4, 16, k), 0] };
  });
  // G · S8 inside: still hot
  fol(T0(8), { pos: [11, 4, 13], look: [0, 2.2, 0] }, { pos: [-5, 2.4, 8.5], look: [-4, 1.8, 0] });
  // H · S9 dive below the floor
  fol(T0(9), { pos: [4, 4, 15], look: [0, 1, 0] }, { pos: [-2, -5, 19], look: [-8, -7.5, 4] }, ease.inOut);
  // I · S10 track along the qanat
  fol(T0(10), { pos: [-60, -8.9, 11], look: [-50, -9.6, 3] }, { pos: [-6, -5.6, 14], look: [0, -5.2, 3] });
  // J · S11 the pool: air cools as it passes
  fol(T0(11), { pos: [-9, 3.4, 14], look: [0, 1.6, 0] }, { pos: [6.5, 2.0, 9.5], look: [0.5, 1.4, 0] });
  // K · S12 sun-baked rooftops
  fol(T0(12), { pos: ROOF[0], look: [-70, 3, 40] }, { pos: ROOF[1], look: [-20, 2, 36] }, ease.linear);
  // L · S13 the shaded alley
  fol(T0(13), { pos: [52, 1.9, AL - 0.3], look: [36, 2.8, AL + 0.2] }, { pos: [-8, 1.7, AL + 0.2], look: [-24, 2.9, AL - 0.2] }, ease.linear);
  // N · S14–S15 fly over the roofs to the tower; Gus gets blasted down the shaft
  dir.follow(T0(14), (t, u) => {
    if (t < T0(15)) { const k = ease.cruise(clamp((t - T0(14)) / (T0(15) - T0(14)))); return { pos: FLYIN[0].map((v, i) => lerp(v, lerp(FLYIN[0][i], FLYIN[1][i], 0.6), k)), look: [lerp(-4, -2, k), lerp(17, 16, k), 0] }; }
    const top = { pos: [lerp(-10, -7.5, clamp((t - T0(15)) / 2.4)), 17.5, lerp(9, 7, clamp((t - T0(15)) / 2.4))], look: [-2, 15.6, 0] };
    const pre = V(...lerp3(FLYIN[0], FLYIN[1], 0.6)), k0 = clamp((t - T0(15)) / 0.8);
    if (t < T0(15) + 0.8) return { pos: pre.clone().lerp(V(...top.pos), ease.out(k0)).toArray(), look: [-2, lerp(16, 15.6, k0), 0] };
    if (t < blast) return top;
    const gy = lerp(gusPerch.y, 0.75, ease.in(clamp((t - blast) / 1.0)));
    const k = ease.inOut(clamp((t - blast) / 1.1)), d = clamp((t - blast - 1.1) / (T0(16) - blast - 1.1));
    const room = [lerp(5.5, 4.2, d), lerp(3.4, 2.6, d), lerp(12, 9.5, d)];
    return { pos: [lerp(top.pos[0], room[0], k), Math.max(room[1], lerp(17.5, 3.4, k), gy + 2.5 * (1 - d)), lerp(top.pos[2], room[2], ease.out(clamp((t - blast) / 0.5)))], look: [lerp(-2, 1, k), lerp(gy + 0.6, 1.3, d), lerp(0, 2, k)] };
  });
  // O · S16 yakhchal
  fol(T0(16), { pos: [YX + 52, 3.2, -14], look: [YX + 30, 2.5, -22] }, { pos: [YX - 6, 4.5, -10], look: [YX - 22, 6, -30] }, ease.linear);
  // P · S17 along the garden pool up to the tower top
  fol(T0(17), { pos: [DX + 3, 2.2, -50], look: [DX, 14, DZ] }, { pos: [DX + 17, 24, -110], look: [DX, 28, DZ] });
  // Q · S18 aerial over the old city
  dir.add({ t0: T0(18), orbit: { center: [-30, 0, -30], radius: 95, radius2: 70, height: 42, height2: 30, a0: 0.35, a1: -0.55, lookY: 6 }, push: 0, drift: 0 });
  // R · S19–S20 golden hour over the towers, ending on Gus atop Dolatabad
  dir.follow(T0(19), (t, u) => {
    if (t < T0(20)) { const k = ease.cruise(clamp((t - T0(19)) / D(19) )); return { pos: [lerp(10, DX + 30, k), lerp(30, 40, k), lerp(20, DZ + 30, k)], look: [lerp(-60, DX, k), lerp(10, DH - 2, k), lerp(-60, DZ, k)] }; }
    const k = ease.cruise(clamp((t - T0(20)) / (END - T0(20)))), a = lerp(0.4, 1.9, k), r = lerp(15, 11, k);
    return { pos: [DX + Math.sin(a) * r, DH + lerp(4, 2.5, k), DZ + Math.cos(a) * r], look: [DX, DH + 1, DZ] };
  });
  function lerp3(a, b, k) { return a.map((v, i) => lerp(v, b[i], k)); }

  // HUD placement + caption-band guard for bubbles + dust around the camera (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fx, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, want = frac * 2 * half * o.userData.k;
      o.scale.set(want * bs.x / bs.y, want, 1);
    }
    BUBS.forEach(b => { if (b.visible) bandGuard(camera, b); });
    const outdoorsDusty = t < T0(6) || inS(t, 12) || inS(t, 13) || inS(t, 14) || inS(t, 18);
    dust.visible = outdoorsDusty; shimmer.visible = outdoorsDusty || inS(t, 16) || inS(t, 17);
    if (dust.visible) dust.userData.update(t, camera.position, inS(t, 3) || inS(t, 2) ? 9 : 5);
    if (shimmer.visible) shimmer.userData.update(t, camera.position, 2);
    return i;
  };

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(4), T0(9), T0(14), at(/^40/), at(/^33/, T0(17)), at(/^2017/, T0(18)), blast + 0.9, T0(19) + 0.6, T0(12)]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.25, T0(1) + 0.5, T0(3) + 1.4, T0(5) + 0.4, T0(7) + 0.3, T0(10) + 0.3, T0(11) + 3.0, T0(16) + 0.4, T0(17) + 0.3, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: 2.4, type: 'ding' }, { t: T0(1) + 0.75, type: 'thud' }, { t: T1(5) - 0.6, type: 'thud' }, { t: blast + 1.0, type: 'thud' }, { t: blast + 1.3, type: 'pop' }, { t: T0(11) + 1.6, type: 'ding' }, { t: T0(16) + 2.6, type: 'ding' }, { t: (at(/^33/, T0(17)) ?? T0(17) + 3), type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

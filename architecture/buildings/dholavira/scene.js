// Dholavira (Khadir island, Rann of Kutch): a desert city that catches and stores its rain.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, stoneTex, sandTex, saltTex, waterTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot,
  villager, oxCart, rain, cloud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  // ---------------- materials ----------------
  const sTex = sandTex(); sTex.repeat.set(1 / 10, 1 / 10);
  const sandMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.95 });
  const saTex = saltTex(); 
  const saltMat = new THREE.MeshStandardMaterial({ map: saTex, roughness: 0.9 });
  const wallTex = stoneTex([206, 178, 138], 5), wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
  const pitTex = stoneTex([196, 170, 132], 8), pitMat = new THREE.MeshStandardMaterial({ map: pitTex, roughness: 0.92 });
  const hTex = stoneTex([222, 196, 158], 11); hTex.repeat.set(3, 4);
  const houseMat = new THREE.MeshStandardMaterial({ map: hTex, roughness: 0.9 });
  const roofMat = kit.mat(0xb59a74, { unique: true });
  const wTex = waterTex(2); const wMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.3, metalness: 0.1 });
  const fTex = waterTex(7); const flowMat = new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.35, metalness: 0.05 });
  const dTex = waterTex(9); const drainMat = new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.3, emissive: 0x3aa0ff, emissiveIntensity: 0.0 });
  const bedMat = new THREE.MeshStandardMaterial({ map: sTex, color: 0xa88a66, roughness: 1 });

  // ---------------- layout (metres; north = -z) ----------------
  const ISL = 520, SALT = -3;
  const WX = 150, WZ = 120, WT = 6, WH = 8;                 // city wall centre-line half extents, thickness, height
  const CIT = { x0: -50, x1: 30, z0: 10, z1: 70, h: 8 };    // citadel platform
  const SZ = 185;                                            // streams at z = +-185
  const DAMX = 200, CHX = 212, CHZ = 20;
  const WELL = V3(-20, 0, -60), WR = 1.1;
  const GUSF = V3(118, 0, -41);
  // 16 reservoirs: [x, z, w(x), l(z), depth]
  const RES = [[118, 0, 29, 73, 10]];
  for (const x of [-120, -80, 45, 85]) RES.push([x, 100, 30, 14, 6]);
  for (const x of [-120, -80, -40, 0, 40, 80]) RES.push([x, -106, 26, 12, 5]);
  for (const z of [-60, -20, 20, 60]) RES.push([-133, z, 12, 26, 5]);
  RES.push([-58, 40, 10, 20, 5]);
  const BIG = RES[0], CR = RES[15];
  const inRes = (x, z, m = 0) => RES.findIndex(([cx, cz, w, l]) => Math.abs(x - cx) < w / 2 + m && Math.abs(z - cz) < l / 2 + m);

  // ---------------- salt flat, island, ground with holes ----------------
  const saltGeo = new THREE.RingGeometry(ISL - 4, 4000, 96, 1); { const pa = saltGeo.attributes.position, uv = saltGeo.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i) / 15, pa.getY(i) / 15); }
  const salt = new THREE.Mesh(saltGeo, saltMat); salt.rotation.x = -Math.PI / 2; salt.position.y = SALT; salt.receiveShadow = true; scene.add(salt);
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(ISL, ISL + 26, -SALT, 72, 1, true), kit.mat(0x9a7a56));
  cliff.position.y = SALT / 2; cliff.receiveShadow = true; scene.add(cliff);
  const shape = new THREE.Shape(); shape.absarc(0, 0, ISL, 0, Math.PI * 2, false);
  RES.forEach(([x, z, w, l]) => { const p = new THREE.Path(); p.moveTo(x - w / 2, -z - l / 2); p.lineTo(x - w / 2, -z + l / 2); p.lineTo(x + w / 2, -z + l / 2); p.lineTo(x + w / 2, -z - l / 2); p.closePath(); shape.holes.push(p); });
  { const p = new THREE.Path(); p.absarc(WELL.x, -WELL.z, WR, 0, Math.PI * 2, true); shape.holes.push(p); }
  const ground = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), sandMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // lids over the reservoir holes until they are "cut" (same texture mapping as the ground)
  const lids = RES.map(([x, z, w, l]) => {
    const geo = new THREE.PlaneGeometry(w + 0.02, l + 0.02), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, x + pos.getX(i), -z + pos.getY(i));
    const m = new THREE.Mesh(geo, sandMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.015, z); m.receiveShadow = true; scene.add(m); return m;
  });
  const wellLid = new THREE.Mesh(new THREE.CircleGeometry(WR + 0.05, 20), sandMat); wellLid.rotation.x = -Math.PI / 2; wellLid.position.set(WELL.x, 0.015, WELL.z); scene.add(wellLid);

  // ---------------- reservoirs: stone walls, steps, water ----------------
  const occ = [];                                           // boxes the camera must never enter: [x0,y0,z0,x1,y1,z1]
  const waters = [], outlines = [], tints = [];
  const outM = []; const tintMat = kit.mat(0x2f9bff, { unique: true, transparent: true, opacity: 0, emissive: 0x2f9bff, emissiveIntensity: 0.6 });
  RES.forEach(([x, z, w, l, Dp], ri) => {
    const g = new THREE.Group(); scene.add(g); const T = 1.2;
    meshBox(g, uvBox(w + 2 * T, Dp, T), pitMat, [x, -Dp / 2, z - l / 2 - T / 2]);
    meshBox(g, uvBox(w + 2 * T, Dp, T), pitMat, [x, -Dp / 2, z + l / 2 + T / 2]);
    meshBox(g, uvBox(T, Dp, l), pitMat, [x - w / 2 - T / 2, -Dp / 2, z]);
    meshBox(g, uvBox(T, Dp, l), pitMat, [x + w / 2 + T / 2, -Dp / 2, z]);
    const fl = meshBox(g, uvBox(w, 0.4, l), pitMat, [x, -Dp - 0.2, z]); fl.castShadow = false;
    if (ri === 0) {                                          // big reservoir: 16 steps down the west wall
      const N = 16, run = 0.5, rise = Dp / N;
      for (let i = 0; i < N; i++) { const h = Dp - (i + 1) * rise; if (h > 0.01) meshBox(g, uvBox(run, h, 36), pitMat, [x - w / 2 + (i + 0.5) * run, -Dp + h / 2, z]); }
      for (const s of [-1, 1]) meshBox(g, uvBox(N * run, Dp, 1.0), pitMat, [x - w / 2 + N * run / 2, -Dp / 2, z + s * 18.5]);   // flanking cheek walls
    } else {                                                 // a flight of 8 steps at one end
      const N = 8, run = 0.6, rise = Dp / N, alongX = w > l;
      for (let i = 0; i < N; i++) {
        const h = Dp - (i + 1) * rise; if (h < 0.01) continue;
        if (alongX) meshBox(g, uvBox(run, h, 4), pitMat, [x - w / 2 + (i + 0.5) * run, -Dp + h / 2, z]);
        else meshBox(g, uvBox(4, h, run), pitMat, [x, -Dp + h / 2, z - l / 2 + (i + 0.5) * run]);
      }
    }
    const wg = new THREE.PlaneGeometry(w - 0.05, l - 0.05), uv = wg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 9, uv.getY(i) * l / 9);
    const wm = new THREE.Mesh(wg, wMat); wm.rotation.x = -Math.PI / 2; wm.position.set(x, -Dp, z); wm.receiveShadow = true; wm.visible = false; scene.add(wm);
    waters.push(wm);
    const om = kit.mat(0xffd54a, { unique: true, emissive: 0xffb020, emissiveIntensity: 0 }); outM.push(om);
    const og = new THREE.Group(); scene.add(og); og.visible = false;
    for (const [bw, bd, bx, bz] of [[w + 1.6, 0.8, 0, -l / 2 - 0.4], [w + 1.6, 0.8, 0, l / 2 + 0.4], [0.8, l, -w / 2 - 0.4, 0], [0.8, l, w / 2 + 0.4, 0]]) {
      const b = kit.box(og, [bw, 0.25, bd], 0, [x + bx, 0.05, z + bz], { material: om }); b.castShadow = false;
    }
    outlines.push(og);
    const tm = new THREE.Mesh(new THREE.PlaneGeometry(w, l), tintMat); tm.rotation.x = -Math.PI / 2; tm.position.set(x, 0.35, z); tm.visible = false; scene.add(tm); tints.push(tm);
  });
  const waterY = (ri, lv) => { const Dp = RES[ri][4]; return -Dp + 0.25 + lv * (Dp - 0.55); };

  // ---------------- the hero well ----------------
  const wellG = new THREE.Group(); scene.add(wellG); wellG.position.copy(WELL);
  const shTex = stoneTex([190, 165, 128], 14); shTex.repeat.set(4, 10);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, 14, 20, 1, true), new THREE.MeshStandardMaterial({ map: shTex, side: THREE.BackSide, roughness: 0.95 }));
  shaft.position.y = -7; wellG.add(shaft);
  const pTex = stoneTex([214, 188, 150], 15); pTex.repeat.set(4, 1);
  const parapet = new THREE.Mesh(new THREE.CylinderGeometry(WR + 0.45, WR + 0.5, 0.9, 20, 1, true), new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.9 })); parapet.position.y = 0.45; parapet.castShadow = true; wellG.add(parapet);
  const parIn = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, 0.9, 20, 1, true), new THREE.MeshStandardMaterial({ map: pTex, side: THREE.BackSide })); parIn.position.y = 0.45; wellG.add(parIn);
  const rimR = new THREE.Mesh(new THREE.RingGeometry(WR, WR + 0.5, 20), kit.mat(0xcdb28c)); rimR.rotation.x = -Math.PI / 2; rimR.position.y = 0.9; wellG.add(rimR);
  for (const s of [1, -1]) kit.box(wellG, [0.22, 2.6, 0.22], 0x6a4a30, [s * (WR + 0.25), 0, 0]);
  const beam = kit.box(wellG, [2 * WR + 0.9, 0.2, 0.2], 0x6a4a30, [0, 2.5, 0]);
  const wellWater = new THREE.Mesh(new THREE.CircleGeometry(WR - 0.02, 20), wMat); wellWater.rotation.x = -Math.PI / 2; wellG.add(wellWater);
  const rope = kit.rod(wellG, [0, 2.5, 0], [0, 1.5, 0], 0.035, 0x8a5a2b);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.42, 12), kit.mat(0x7a5236)); bucket.castShadow = true; wellG.add(bucket);
  const puller = villager(kit, scene, [WELL.x + 2.0, 0, WELL.z], 0xd9c39a, 2); puller.rotation.y = Math.PI;
  wellG.visible = false;

  // ---------------- city walls, citadel, houses ----------------
  const walls = new THREE.Group(); scene.add(walls);
  const seg = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const geo = alongX ? uvBox(len, WH, WT) : uvBox(WT, WH, len);
    meshBox(walls, geo, wallMat, [(x0 + x1) / 2, WH / 2, (z0 + z1) / 2]);
    occ.push(alongX ? [Math.min(x0, x1), 0, z0 - WT / 2, Math.max(x0, x1), WH + 0.5, z0 + WT / 2] : [x0 - WT / 2, 0, Math.min(z0, z1), x0 + WT / 2, WH + 0.5, Math.max(z0, z1)]);
  };
  const G = 7;                                               // half-width of gates
  seg(-WX - WT / 2, -WZ, -G, -WZ); seg(G, -WZ, WX + WT / 2, -WZ); seg(-WX - WT / 2, WZ, -G, WZ); seg(G, WZ, WX + WT / 2, WZ);
  seg(-WX, -WZ, -WX, -G); seg(-WX, G, -WX, WZ); seg(WX, -WZ, WX, WZ);
  const bastions = [];
  for (const x of [-WX, -WX / 2, 0, WX / 2, WX]) for (const z of [-WZ, WZ]) bastions.push([x + (x === 0 ? G + 4 : 0), z]);
  for (const z of [-WZ / 2, WZ / 2]) for (const x of [-WX, WX]) bastions.push([x, z]);
  bastions.forEach(([x, z]) => { meshBox(walls, uvBox(11, WH + 2, 11), wallMat, [x, (WH + 2) / 2, z]); occ.push([x - 5.5, 0, z - 5.5, x + 5.5, WH + 2.5, z + 5.5]); });
  // culverts where the channels pass under the east wall
  for (const s of [-1, 1]) kit.box(walls, [0.3, 1.6, 4], 0x2a2018, [WX + WT / 2 + 0.1, 0, s * CHZ]);
  // citadel
  const cit = new THREE.Group(); scene.add(cit);
  const cw = CIT.x1 - CIT.x0, cd = CIT.z1 - CIT.z0, ccx = (CIT.x0 + CIT.x1) / 2, ccz = (CIT.z0 + CIT.z1) / 2;
  meshBox(cit, uvBox(cw, CIT.h, cd), wallMat, [ccx, CIT.h / 2, ccz]);
  occ.push([CIT.x0, 0, CIT.z0, CIT.x1, CIT.h + 0.3, CIT.z1]);
  const citB = [[-42, 18, 7, 5, 6], [-18, 20, 9, 4, 7], [8, 18, 10, 5, 8], [20, 30, 8, 6, 9], [-44, 62, 8, 4, 6], [-18, 60, 9, 5, 8], [10, 62, 12, 4, 6], [-2, 30, 8, 4, 7]];
  citB.forEach(([x, z, h, w, d]) => { meshBox(cit, uvBox(w, h, d), houseMat, [x, CIT.h + h / 2, z]); occ.push([x - w / 2, CIT.h, z - d / 2, x + w / 2, CIT.h + h + 0.3, z + d / 2]); });
  // stone drains on the citadel top: main drain to a west spout + three branches
  const drains = new THREE.Group(); cit.add(drains);
  const drain = (x0, z0, x1, z1) => { const alongX = Math.abs(x1 - x0) > 0.1, len = Math.hypot(x1 - x0, z1 - z0);
    const gg = new THREE.PlaneGeometry(alongX ? len : 0.9, alongX ? 0.9 : len), uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (alongX ? len : 1) / 6, uv.getY(i) * (alongX ? 1 : len) / 6);
    const m = new THREE.Mesh(gg, drainMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, CIT.h + 0.06, (z0 + z1) / 2); drains.add(m);
    for (const s of [-1, 1]) kit.box(drains, alongX ? [len, 0.25, 0.25] : [0.25, 0.25, len], 0x8f7756, [(x0 + x1) / 2 + (alongX ? 0 : s * 0.57), CIT.h, (z0 + z1) / 2 + (alongX ? s * 0.57 : 0)]);
  };
  drain(-50, 40, 0, 40); for (const x of [-34, -12, 4]) drain(x, 14, x, 66);
  const spout = kit.box(cit, [2.2, 0.5, 1.1], 0x8f7756, [CIT.x0 - 0.9, 6.2, 40]);
  // houses (instanced)
  const rH = rng(21), houses = [];
  for (let x = -126; x <= 100; x += 11) for (let z = -96; z <= 96; z += 11) {
    const jx = x + (rH() - 0.5) * 2.5, jz = z + (rH() - 0.5) * 2.5;
    if (inRes(jx, jz, 6) >= 0) continue;
    if (jx > CIT.x0 - 6 && jx < CIT.x1 + 6 && jz > CIT.z0 - 6 && jz < CIT.z1 + 6) continue;
    if (Math.abs(jx + 5) < 6 || Math.abs(jz + 30) < 6) continue;                   // main streets
    if (Math.hypot(jx - WELL.x, jz - WELL.z) < 10) continue;
    if (jx > 92 && jz < -26 && jz > -60) continue;                                   // Gus's final spot
    if (rH() > 0.86) continue;
    const w = 6 + rH() * 3, d = 6 + rH() * 3, h = 3.4 + rH() * 2.6, c = new THREE.Color().setHSL(0.09, 0.25, 0.8 + rH() * 0.12);
    houses.push({ x: jx, z: jz, w, d, h, c, dist: Math.hypot(jx - WELL.x, jz - WELL.z) });
    occ.push([jx - w / 2 - 0.3, 0, jz - d / 2 - 0.3, jx + w / 2 + 0.3, h + 0.8, jz + d / 2 + 0.3]);
  }
  const hBody = instBoxes(scene, houseMat, houses.map(o => ({ p: [o.x, o.h / 2, o.z], s: [o.w, o.h, o.d], c: o.c })));
  const hRoof = instBoxes(scene, roofMat, houses.map(o => ({ p: [o.x, o.h + 0.2, o.z], s: [o.w + 0.4, 0.4, o.d + 0.4] })));
  const hDoor = instBoxes(scene, kit.mat(0x3a2a1e), houses.map(o => ({ p: [o.x, 1.0, o.z + o.d / 2 + 0.05], s: [1.1, 2.0, 0.15] })), false);
  const _o = new THREE.Object3D();
  const setHouses = f => {
    houses.forEach((o, i) => {
      const k = Math.max(0.001, f(o));
      _o.position.set(o.x, o.h * k / 2, o.z); _o.scale.set(o.w, o.h * k, o.d); _o.updateMatrix(); hBody.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x, o.h * k + 0.2 * k, o.z); _o.scale.set(o.w + 0.4, 0.4 * k, o.d + 0.4); _o.updateMatrix(); hRoof.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x, 1.0 * k, o.z + o.d / 2 + 0.05); _o.scale.set(1.1, 2.0 * k, 0.15); _o.updateMatrix(); hDoor.setMatrixAt(i, _o.matrix);
    });
    hBody.instanceMatrix.needsUpdate = hRoof.instanceMatrix.needsUpdate = hDoor.instanceMatrix.needsUpdate = true;
  };
  console.error(`dholavira: ${houses.length} houses`);

  // small wells being dug around town (S2)
  const smallWells = [];
  for (const [x, z] of [[-60, -40], [30, -70], [-95, 30], [60, 40], [-30, 85], [70, -10]]) {
    if (inRes(x, z, 3) >= 0) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.8, 14, 1, true), new THREE.MeshStandardMaterial({ map: pTex, side: THREE.DoubleSide })); ring.position.y = 0.4; ring.castShadow = true; g.add(ring);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.25, 14), kit.mat(0x2b2118)); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.05; g.add(hole);
    const dig = villager(kit, g, [2.0, 0, 0], 0xe9e0cc, x); dig.rotation.y = Math.PI;
    const tool = kit.box(dig.userData.arms[0], [0.08, 1.2, 0.08], 0x6a4a30, [0, -1.0, 0]);
    g.userData.dig = dig; g.visible = false; smallWells.push(g);
  }

  // rocks + shrubs outside the walls
  const rR = rng(5), rocks = [], shrubs = [];
  for (let n = 0; n < 520; n++) {
    const a = rR() * Math.PI * 2, r = Math.sqrt(rR()) * (ISL - 8), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < WX + 14 && Math.abs(z) < WZ + 14) continue;
    if (Math.abs(Math.abs(z) - SZ) < 18) continue;
    if (Math.abs(x - CHX) < 8 && Math.abs(z) < SZ) continue;
    if (n % 2) rocks.push({ p: [x, 0.3, z], s: [1 + rR() * 3, 0.6 + rR() * 1.6, 1 + rR() * 3], ry: rR() * 3, c: new THREE.Color().setHSL(0.08, 0.2, 0.42 + rR() * 0.15) });
    else shrubs.push({ p: [x, 0.6, z], s: [1.4 + rR(), 1.2 + rR(), 1.4 + rR()], c: new THREE.Color().setHSL(0.2 + rR() * 0.06, 0.25, 0.36 + rR() * 0.1) });
  }
  for (let n = 0; n < 200; n++) {                       // bigger outcrops, denser toward the west shore
    const a = Math.PI + (rR() - 0.5) * 2.4, r = 180 + rR() * (ISL - 190), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(Math.abs(z) - SZ) < 20) continue;
    if (x < -360 && Math.abs(z - 18) < 34) continue;               // keep the S1 flight path clear
    const s = 2 + rR() * 5; rocks.push({ p: [x, s * 0.25, z], s: [s * (1 + rR()), s * (0.5 + rR() * 0.6), s * (1 + rR())], ry: rR() * 3, c: new THREE.Color().setHSL(0.07, 0.22, 0.38 + rR() * 0.14) });
  }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), rocks, true, new THREE.IcosahedronGeometry(0.7, 0));
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), shrubs, true, new THREE.IcosahedronGeometry(0.6, 0));

  // ---------------- streams, dams, channels ----------------
  const streamG = new THREE.Group(); scene.add(streamG);
  const streams = [-1, 1].map(s => {
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(2 * ISL - 6, 22), bedMat); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.03, s * SZ); bed.receiveShadow = true; streamG.add(bed);
    const geo = new THREE.PlaneGeometry(1, 1), uv = geo.attributes.uv;
    const w = new THREE.Mesh(geo, flowMat); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.09, s * SZ); w.visible = false; streamG.add(w);
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flowMat); pond.rotation.x = -Math.PI / 2; pond.position.set(0, 0.1, s * SZ); pond.visible = false; streamG.add(pond);
    const spill = new THREE.Mesh(new THREE.CircleGeometry(1, 28), flowMat); spill.rotation.x = -Math.PI / 2; spill.position.set(-ISL - 30, SALT + 0.06, s * SZ); spill.visible = false; streamG.add(spill);
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), flowMat); fall.position.set(-ISL - 2, SALT / 2, s * SZ); fall.rotation.y = Math.PI / 2; fall.visible = false; streamG.add(fall);
    return { s, w, pond, spill, fall };
  });
  const setWater = (m, x0, x1, z, wd) => { m.visible = x1 - x0 > 0.2 && wd > 0.1; if (!m.visible) return; m.position.x = (x0 + x1) / 2; m.position.z = z; m.scale.set(x1 - x0, wd, 1); };
  // dam stones
  const damStones = [];
  for (const s of [-1, 1]) for (let c = 0; c < 3; c++) for (let b = 0; b < 12; b++) {
    const z = s * SZ - 15.4 + b * 2.8 + (c % 2) * 1.4; if (Math.abs(z - s * SZ) > 16) continue;
    damStones.push({ p: [DAMX, 0.55 + c * 1.05, z], s: [3.2 - c * 0.5, 1.0, 2.6], c: new THREE.Color().setHSL(0.09, 0.22, 0.62 + ((b * 7 + c * 3) % 5) * 0.04), k: c * 12 + b, side: s });
  }
  const damMesh = instBoxes(scene, kit.mat(0xffffff, { unique: true, roughness: 0.9 }), damStones);
  const setDam = t => { damStones.forEach((o, i) => { const k = Math.max(0.001, prog(t, T0(6) + 0.35 + o.k * 0.07, 0.35, ease.back)); _o.position.set(o.p[0], o.p[1] + (1 - k) * 3, o.p[2]); _o.scale.set(o.s[0] * k, o.s[1] * k, o.s[2] * k); _o.updateMatrix(); damMesh.setMatrixAt(i, _o.matrix); }); damMesh.instanceMatrix.needsUpdate = true; };
  // channels: from each stream (upstream of the dam) to the east wall, then on to the big reservoir
  const chanPath = s => [V3(CHX, 0, s * (SZ - 8)), V3(CHX, 0, s * CHZ), V3(WX + WT / 2, 0, s * CHZ), V3(BIG[0] + BIG[2] / 2, 0, s * CHZ)];
  const chans = [-1, 1].map(s => {
    const P = chanPath(s), segs = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], len = a.distanceTo(b), alongX = Math.abs(b.x - a.x) > 0.1;
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(alongX ? len + 4 : 4, alongX ? 4 : len + 4), bedMat); bed.rotation.x = -Math.PI / 2; bed.position.set((a.x + b.x) / 2, 0.035 + i * 0.002, (a.z + b.z) / 2); bed.visible = i < 2; scene.add(bed);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flowMat); w.rotation.x = -Math.PI / 2; w.visible = false; scene.add(w);
      segs.push({ a, b, len, alongX, w, bed });
    }
    const total = segs.reduce((q, x) => q + x.len, 0);
    return { s, segs, total, beds: segs.map(x => x.bed) };
  });
  const setChan = (c, L) => {
    let acc = 0;
    c.segs.forEach(sg => {
      const k = clamp((L - acc) / sg.len); acc += sg.len;
      sg.w.visible = k > 0.005; if (!sg.w.visible) return;
      const e = sg.a.clone().lerp(sg.b, k), wdt = 3;
      sg.w.position.set((sg.a.x + e.x) / 2, 0.11, (sg.a.z + e.z) / 2);
      const l = Math.max(0.01, sg.a.distanceTo(e) + (k < 1 ? 0 : 1.5));
      sg.w.scale.set(sg.alongX ? l : wdt, sg.alongX ? wdt : l, 1);
    });
  };
  const chanFront = (c, L) => { let acc = 0; for (const sg of c.segs) { if (L <= acc + sg.len) return sg.a.clone().lerp(sg.b, (L - acc) / sg.len); acc += sg.len; } return c.segs[c.segs.length - 1].b.clone(); };

  // ---------------- people, carts ----------------
  const ROBES = [0xe9e0cc, 0xd9c39a, 0x7d8fb3, 0xc9775a, 0xf2ead8, 0xa7b38a];
  const walkers = [];
  for (let n = 0; n < 34; n++) {
    const p = villager(kit, scene, [0, 0, 0], ROBES[n % ROBES.length], n, { pot: n % 3 === 0 });
    const ns = n % 2 === 0;                              // N-S main street (x = -5) or E-W street (z = -30)
    walkers.push({ p, ns, lane: (n % 4 < 2 ? -1.6 : 1.6), v: (n % 4 < 2 ? 1 : -1) * (1.2 + (n % 5) * 0.15), o: (n * 37) % 230 });
  }
  const carts = [0, 1, 2].map(i => ({ c: oxCart(kit, scene), v: i === 1 ? -2.4 : 2.0, o: i * 80, lane: i === 1 ? 2.0 : -2.0 }));
  const wrap = (o, v, t, L) => ((((o + v * t) % L) + L) % L);
  // caravan crossing the salt (S0)
  const caravan = [];
  for (let n = 0; n < 4; n++) { const c = oxCart(kit, scene); caravan.push({ o: c, dx: -n * 11, cart: true }); }
  for (let n = 0; n < 7; n++) { const p = villager(kit, scene, [0, 0, 0], ROBES[n % 6], n * 3, { pot: n % 2 === 0 }); caravan.push({ o: p, dx: -n * 6.5 - 3, dz: n % 2 ? 2.2 : -2.2 }); }
  // dust devils
  const dustMat = kit.mat(0xc8ae86, { unique: true, transparent: true, opacity: 0.38, roughness: 1 });
  const devils = [[-850, 2], [-765, -2], [-700, 78]].map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, SALT, z); scene.add(g);
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.5 + k * 1.6, 0.6 + k * 1.4, 5, 7, 1, true), dustMat); c.position.y = 2.5 + k * 4.5; g.add(c); }
    return g;
  });
  // step walkers in the big reservoir (S11, S15-S16)
  const stepFolk = [];
  for (let n = 0; n < 9; n++) { const p = villager(kit, scene, [0, 0, 0], ROBES[(n + 2) % 6], n * 5, { pot: true }); p.visible = false; stepFolk.push({ p, z: BIG[1] - 15 + n * 3.6, ph: n * 0.37 }); }
  const stepTop = x => { const i = Math.floor((x - (BIG[0] - BIG[2] / 2)) / 0.5); return -Math.min(16, Math.max(0, i + 1)) * (BIG[4] / 16); };
  // citadel folk
  const citFolk = [[-28, 34], [-6, 50], [-40, 48], [16, 44]].map(([x, z], n) => { const p = villager(kit, scene, [x, CIT.h, z], ROBES[n + 1], n * 9); return p; });

  // ---------------- weather ----------------
  const rainM = rain(scene, 1500);
  const dustM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xb89a6e, fog: false }), 360); dustM.frustumCulled = false; scene.add(dustM);
  const dustS = []; { const r = rng(77); for (let i = 0; i < 360; i++) dustS.push([r(), r(), r(), 0.7 + r() * 0.6]); }
  const storm = []; for (let n = 0; n < 9; n++) storm.push(cloud(kit, scene, n + 1, 11, 0x5f6670));
  storm.forEach(c => (c.visible = false));
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshBasicMaterial({ color: 0xcfeeff }), 60); spray.frustumCulled = false; spray.visible = false; scene.add(spray);
  const ripples = []; const ripMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8 });
  for (let n = 0; n < 14; n++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 4, 24), ripMat); r.rotation.x = Math.PI / 2; r.visible = false; scene.add(r); ripples.push({ r, x: (rng(n + 3)() - 0.5), z: (rng(n + 40)() - 0.5), ph: n / 14 }); }

  // dimension lines (S10)
  const dimMat = kit.mat(0xffd23f, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.7 });
  const dimL = kit.rod(scene, [BIG[0] - BIG[2] / 2 - 2, 0.6, BIG[1] - BIG[3] / 2], [BIG[0] - BIG[2] / 2 - 2, 0.6, BIG[1] + BIG[3] / 2], 0.35, 0, { material: dimMat });
  const dimD = kit.rod(scene, [BIG[0] + BIG[2] / 2 - 0.8, 0.3, BIG[1] - BIG[3] / 2 + 0.8], [BIG[0] + BIG[2] / 2 - 0.8, -BIG[4], BIG[1] - BIG[3] / 2 + 0.8], 0.35, 0, { material: dimMat });
  dimL.visible = dimD.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const gagCloud = cloud(kit, scene, 21, 0.7, 0xb9c0c8); gagCloud.visible = false;
  const GC = T0(14), herdT = wAt(/^herd/i, 14, GC + 3.0);
  const P1 = Math.max(GC + 1.2, Math.min(herdT - 0.6, T1(14) - 3.4)), P2 = Math.min(T1(14) - 1.5, P1 + 1.8);
  const cloudX = t => t < P1 ? lerp(121, 152, prog(t, GC, P1 - GC, ease.inOut)) : lerp(152, 118, prog(t, P1 + 0.15, P2 - P1 - 0.15, ease.inOut));
  const CLY = 21;

  // ---------------- HUD overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.66, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c';
  const wn = {
    years: wAt(/^(4,?500|four)/i, 1, T0(1) + 0.3), salt: wAt(/^salt/i, 1, T0(1) + 3),
    small: wAt(/^small/i, 3, T0(3)), lower: wAt(/^lower/i, 3, T0(3) + 2.5),
    two: wAt(/^(two|2)/i, 4, T0(4) + 2.2), rush: wAt(/^rush/i, 5, T0(5) + 1), vanish: wAt(/^vanish/i, 5, T0(5) + 2.5),
    dams: wAt(/^dams/i, 6, T0(6) + 1.2), chan: wAt(/^channel/i, 7, T0(7) + 2.5),
    twist: wAt(/^twist/i, 8, T0(8) + 0.4), ring: wAt(/^ring/i, 8, T0(8) + 2.4),
    n16: wAt(/^(16|sixteen)/i, 9, T0(9) + 0.5), rock: wAt(/^rock/i, 9, T0(9) + 2.6),
    n73: wAt(/^(73|seventy)/i, 10, T0(10) + 1.1), n10: wAt(/^(10|ten)$/i, 10, T0(10) + 2.6),
    steps: wAt(/^steps/i, 11, T0(11) + 0.3), drops: wAt(/^drops/i, 11, T0(11) + 2.5),
    fun: wAt(/^fun/i, 12, T0(12) + 0.4), drains: wAt(/^drains/i, 12, T0(12) + 1.3),
    third: wAt(/^third/i, 13, T0(13) + 1.9),
    brim: wAt(/^brim/i, 15, T0(15) + 3), year: wAt(/^year/i, 16, T1(16) - 0.5),
  };
  H(lbl('4,500 YEARS AGO', YEL), wn.years - 0.1, T0(2), 0, YA, 0.1);
  H(lbl('SALT ALL AROUND'), wn.salt - 0.2, T0(2), 0, YB, 0.09);
  H(lbl('WELLS RUN LOW', ORG), wn.lower - 0.4, T0(4), 0, YA, 0.1);
  H(lbl('2 SEASONAL STREAMS', BLU), wn.two - 0.1, T0(5), 0, YA, 0.09);
  H(lbl('LOST TO THE SALT', ORG), wn.vanish - 0.3, T0(6), 0, YA, 0.1);
  H(lbl('STONE DAMS', YEL), wn.dams - 0.1, T0(7), 0, YA, 0.11);
  H(lbl('DIVERTED', BLU), wn.chan - 0.3, T0(8), 0, YA, 0.11);
  H(lbl('RESERVOIRS', BLU), wn.ring - 0.1, T0(9), 0, YA, 0.11);
  H(lbl('16+ RESERVOIRS', YEL), wn.n16 - 0.1, T0(10), 0, YA, 0.1);
  H(lbl('CUT INTO ROCK'), wn.rock - 0.3, T0(10), 0, YB, 0.09);
  H(lbl('≈ 73 m LONG', YEL), wn.n73 - 0.1, T0(11), 0, YA, 0.1);
  H(lbl('≈ 10 m DEEP', YEL), wn.n10 - 0.1, T0(11), 0, YB, 0.1);
  H(lbl('STEPS DOWN'), wn.steps - 0.1, T0(12), 0, YA, 0.11);
  H(lbl('STONE DRAINS', BLU), wn.drains - 0.1, T0(13), 0, YA, 0.11);
  H(lbl('≈ 1/3 FOR WATER', BLU), wn.third - 0.1, T0(14), 0, YA, 0.1);
  H(kit.bubble(scene, 'Good cloud!', [0, 0, 0], 1), P2 + 0.25, T0(15), -0.15, 0.95, 0.11);
  H(lbl('FULL TO THE BRIM', BLU), wn.brim - 0.6, T0(16), 0, YA, 0.1);
  H(lbl('LASTS ALL YEAR', YEL), T0(16) + 0.4, T0(17), 0, YA, 0.1);
  H(lbl('DHOLAVIRA'), T0(17) + 0.3, END + 1, 0, 1.3, 0.15);
  H(lbl('Rann of Kutch', '#ffe9c2'), T0(17) + 0.8, T0(18), 0, 0.82, 0.085);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.5, -0.47, 0.12);

  // ---------------- timeline ----------------
  const levelAt = (ri, t) => {
    if (t < T0(8)) return 0;
    let lv = 0.16;
    if (t >= T0(9)) lv = 0.22;
    if (t >= T0(10)) lv = 0.3;
    if (t >= T0(11) && t < T0(12)) lv = ri === 0 ? lerp(0.36, 0.18, prog(t, wn.drops - 0.6, 1.6)) : 0.3;
    if (t >= T0(12) && t < T0(15)) lv = ri === 15 ? lerp(0.2, 0.62, prog(t, T0(12) + 0.6, D(12) - 0.6)) : 0.3;
    if (t >= T0(13) && t < T0(15) && ri !== 15) lv = 0.32;
    if (t >= T0(14) && t < T0(15) && ri === 0) lv = lerp(0.32, 0.42, prog(t, P2, T1(14) - P2));
    if (t >= T0(15)) lv = lerp(0.35, 0.95, prog(t, T0(15) + 0.2, D(15) - 0.4, ease.inOut));
    if (t >= T0(16)) lv = lerp(0.95, 0.3, prog(t, T0(16), D(16), ease.linear));
    if (t >= T0(17)) lv = 0.8;
    return lv;
  };
  const frontX = t => t < T0(4) ? 1e9 : t < T0(5) ? lerp(ISL - 10, 160, prog(t, T0(4) + 0.6, D(4) - 0.6, ease.inOut)) : lerp(160, -ISL - 4, prog(t, T0(5), D(5) - 0.5, ease.inOut));
  const SUN0 = new THREE.Vector3(120, 200, 140);

  on(t => {
    const gold = prog(t, T0(17) - 0.3, 1.4);
    setGolden(gold);
    if (gold === 0 && !(t >= T0(16) && t < T0(17))) sun.position.copy(SUN0);
    const far = (t < T0(2)) || (t >= T0(4) && t < T0(6)) || (t >= T0(8) && t < T0(10)) || (t >= T0(13) && t < T0(14)) || t >= T0(17) && t < T0(18);
    scene.fog.near = far ? 700 : 300; scene.fog.far = far ? 2600 : 1100;
    wTex.offset.set(t * 0.02, t * 0.035); fTex.offset.set(t * 0.9, 0); dTex.offset.set(t * 0.8, t * 0.1);

    // city exists from S2
    const built = t >= T0(2);
    const wallK = prog(t, T0(2) + 0.2, 1.4, ease.out);
    walls.visible = cit.visible = built; walls.scale.y = cit.scale.y = Math.max(0.001, built ? wallK : 0);
    citFolk.forEach((p, n) => { p.visible = built && wallK > 0.99; p.position.x = [-28, -6, -40, 16][n] + Math.sin(t * 0.6 + n) * 3; p.rotation.y = Math.cos(t * 0.6 + n) > 0 ? 0 : Math.PI; p.userData.walk(t); });
    hBody.visible = hRoof.visible = hDoor.visible = built;
    if (built && t < T0(3) + 0.1) setHouses(o => prog(t, T0(2) + 0.1 + o.dist * 0.011, 0.45, ease.back));
    else if (built && !setHouses.done) { setHouses(() => 1); setHouses.done = true; }
    smallWells.forEach((g, n) => { g.visible = built && t < T0(8); const d = g.userData.dig; d.userData.arms[0].rotation.z = 0.6 + 0.6 * Math.sin(t * 7 + n); d.userData.body.rotation.z = 0.2 + 0.15 * Math.sin(t * 7 + n); });

    // street life
    walkers.forEach((w, n) => {
      w.p.visible = built;
      const L = 220, d = wrap(w.o, w.v, t, L) - L / 2;
      if (w.ns) { w.p.position.set(-5 + w.lane, 0, d * 0.95); w.p.rotation.y = w.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { w.p.position.set(d * 1.1 - 10, 0, -30 + w.lane); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }
      w.p.userData.walk(t);
    });
    carts.forEach(c => { c.c.visible = built; const x = wrap(c.o, c.v, t, 240) - 125; c.c.position.set(x, 0, -30 + c.lane); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.userData.walk(t); });

    // S0 caravan + dust devils
    const cvOn = t < T0(2);
    caravan.forEach((c, n) => { c.o.visible = cvOn; if (!cvOn) return; c.o.position.set(-800 + t * 2.0 + c.dx, SALT, 40.5 + (c.dz || 0)); c.o.userData.walk && c.o.userData.walk(t); });
    dustM.visible = t < T0(2);
    if (dustM.visible) { const p = t < T0(1) ? V3(lerp(-862, -680, t / T0(1)), 0, 35) : V3(lerp(-590, -420, ease.cruise(clamp((t - T0(1)) / D(1)))), 0, 30); dustS.forEach(([a, b, c, sp], i) => { _o.position.set(p.x + 1.5 + (((a * 36 - t * 24 * sp) % 36) + 36) % 36, SALT + 0.15 + b * b * 4, p.z - 9 + c * 18); _o.rotation.set(0, 0, 0); _o.scale.set(1.5, 1, 1); _o.updateMatrix(); dustM.setMatrixAt(i, _o.matrix); }); dustM.instanceMatrix.needsUpdate = true; }
    devils.forEach((g, n) => { g.visible = cvOn; g.rotation.y = t * (3 + n); g.position.x += 0; g.children.forEach((c, k) => (c.position.x = Math.sin(t * 2 + k + n) * 0.8)); });

    // S2-S3 the hero well
    wellG.visible = built && t < T0(5); wellLid.visible = !wellG.visible; puller.visible = wellG.visible;
    if (wellG.visible) {
      const wk = prog(t, T0(2) + 0.4, 0.6, ease.back); wellG.scale.set(1, 1, 1); parapet.scale.y = Math.max(0.01, wk);
      const wy = t < T0(3) ? -3.2 : lerp(-3.2, -11, prog(t, T0(3) + 0.4, D(3) - 0.6, ease.inOut));
      wellWater.position.y = wy;
      // bucket: down to the water, then hauled up empty
      const cyc = t < T0(3) ? 0 : ((t - T0(3)) / 2.2) % 1;
      const by = t < T0(3) ? 1.4 : cyc < 0.45 ? lerp(1.4, wy + 0.25, ease.inOut(cyc / 0.45)) : lerp(wy + 0.25, 1.4, ease.inOut((cyc - 0.45) / 0.55));
      bucket.position.set(0, by, 0); bucket.rotation.z = cyc > 0.45 ? 0.3 * Math.sin(t * 9) : 0;
      rope.scale.y = Math.max(0.01, 2.5 - (by + 0.2)); rope.position.set(0, by + 0.2, 0); rope.quaternion.identity();
      puller.userData.arms.forEach((a, i) => (a.rotation.z = -1.2 + 0.5 * Math.sin(t * 6 + i * Math.PI)));
      puller.userData.body.rotation.z = 0.15 * Math.sin(t * 6);
    }

    // S4-S5 storm, streams, salt spill
    const stormOn = t >= T0(4) && t < T0(6);
    storm.forEach((c, n) => { c.visible = stormOn; c.position.set(lerp(560, -200, prog(t, T0(4), D(4) + D(5), ease.linear)) - n * 60, 150 + (n % 2) * 20, (n % 3 - 1) * 170); });
    const fx = frontX(t), afterDam = t >= T0(6) + 0.6;
    streams.forEach(st => {
      const z = st.s * SZ;
      if (t < T0(4)) { st.w.visible = st.pond.visible = st.spill.visible = st.fall.visible = false; return; }
      if (!afterDam) setWater(st.w, Math.max(-ISL + 3, Math.min(fx, ISL)), ISL - 3, z, lerp(6, 16, prog(t, T0(4), 1.5)));
      else { const dry = prog(t, T0(6) + 0.6, 2.4, ease.inOut); setWater(st.w, lerp(-ISL + 3, DAMX - 2, dry), DAMX - 1.5, z, lerp(16, 3, dry)); if (dry >= 1) st.w.visible = false; }
      const pk = prog(t, T0(6) + 0.8, 2.6, ease.out);
      setWater(st.pond, DAMX + 1.5, DAMX + 1.5 + 70 * pk, z, 16 + 12 * pk);
      st.pond.position.y = 0.12;
      const sp = t >= T0(5) ? prog(t, T0(5) + D(5) * 0.55, D(5) * 0.6, ease.out) * (1 - prog(t, T0(7), 2)) : 0;
      st.spill.visible = sp > 0.01; st.spill.scale.setScalar(Math.max(0.01, sp * 70)); st.spill.position.x = -ISL - 20 - sp * 40;
      st.fall.visible = fx < -ISL + 8 && !afterDam;
    });
    const rainOn = stormOn ? 1 : 0;
    if (stormOn) rainM.userData.set(t * 1.6, t < T0(5) ? [lerp(520, 400, clamp((t - T0(4)) / (T0(5) - T0(4)))) - 60, lerp(70, 20, clamp((t - T0(4)) / (T0(5) - T0(4))))] : [frontX(t) + 10, SZ], t < T0(5) ? [70, 90] : [80, 80], -2, 110, 1, 4);
    else if (t >= T0(12) && t < T0(13)) rainM.userData.set(t, [-28, 40], [34, 30], 0, 34, 0.75, 1.3);
    else if (t >= P2 && t < T0(15)) rainM.userData.set(t, [118, 0], [3.4, 3.4], waterY(0, 0.4), CLY - 2.5, 0.25, 1.1);
    else if (t >= T0(15) && t < T0(16)) rainM.userData.set(t, [118, 0], [70, 60], -9, 50, 1, 1.6);
    else rainM.visible = false;

    // S6 dam
    damMesh.visible = t >= T0(6);
    if (t >= T0(6) && t < T0(7) + 0.2) setDam(t); else if (t >= T0(7) + 0.2 && !setDam.done) { setDam(1e9); setDam.done = true; }
    // S6-S7 channel beds + water
    chans.forEach(c => { c.beds.forEach((b, i) => (b.visible = t >= T0(6) - 0 ? true : false)); setChan(c, t < T0(7) ? 0 : t < T0(8) + 1.2 ? lerp(0, c.segs[0].len + c.segs[1].len, prog(t, T0(7) + 0.2, D(7) - 0.4, ease.inOut)) : c.total); });

    // S8 reservoirs are cut (lids shrink), in a ring around the city
    const order = RES.map(([x, z], i) => ({ i, a: (Math.atan2(z, x) + Math.PI * 2.25) % (Math.PI * 2) })).sort((p, q) => p.a - q.a);
    order.forEach((o, n) => {
      const k = prog(t, T0(8) + 0.3 + n * (D(8) - 0.9) / 16, 0.5, ease.inOut);
      lids[o.i].visible = k < 0.999; lids[o.i].scale.set(Math.max(0.001, 1 - k), Math.max(0.001, 1 - k), 1);
    });
    RES.forEach((r, i) => { const lv = levelAt(i, t); waters[i].visible = lv > 0.01 && !lids[i].visible; waters[i].position.y = waterY(i, lv); });
    // S9 outlines pulse one after another
    outlines.forEach((g, i) => {
      const ti = T0(9) + 0.1 + order.findIndex(o => o.i === i) * 0.16;
      g.visible = t >= ti && t < T0(10); outM[i].emissiveIntensity = 0.5 + 1.8 * Math.max(0, 1 - (t - ti) / 0.5);
    });
    // S10 dimension lines
    dimL.visible = t >= T0(10) && t < T0(11); dimD.visible = dimL.visible;
    if (dimL.visible) { kit.growRod(dimL, prog(t, wn.n73 - 0.3, 0.9, ease.out)); kit.growRod(dimD, prog(t, wn.n10 - 0.3, 0.7, ease.out)); }

    // S11 + S15-S16 people walk down the steps to the waterline and back
    const sfOn = (t >= T0(11) && t < T0(12)) || (t >= T0(15) && t < T0(17));
    const wyB = waterY(0, levelAt(0, t)), x0 = BIG[0] - BIG[2] / 2 + 0.25;
    const xW = x0 + clamp((-wyB) / (BIG[4] / 16) * 0.5, 0, 8) - 0.5;
    stepFolk.forEach((f, n) => {
      f.p.visible = sfOn; if (!sfOn) return;
      const c = ((t * 0.22 + f.ph) % 1), k = c < 0.5 ? ease.inOut(c / 0.5) : 1 - ease.inOut((c - 0.5) / 0.5);
      const x = lerp(x0 - 1.2, Math.max(x0, xW), k), y = x < x0 ? 0 : stepTop(x);
      f.p.position.set(x, y, f.z); f.p.rotation.y = c < 0.5 ? 0 : Math.PI; f.p.userData.walk(t, true);
    });

    // S12 citadel drains glow and the spout pours into the citadel reservoir
    const drOn = t >= T0(12) && t < T0(13);
    drainMat.emissiveIntensity = drOn ? 0.5 + 0.3 * Math.sin(t * 6) : 0;
    spray.visible = drOn;
    if (drOn) {
      const wy = waterY(15, levelAt(15, t));
      for (let i = 0; i < 60; i++) {
        const life = ((t * 1.1 + i / 60) % 1), tt = life * 1.4;
        _o.position.set(CIT.x0 - 2 - 3.2 * tt, 6.2 - 4.9 * tt * tt, 40 + Math.sin(i * 7.1) * 0.35);
        if (_o.position.y < wy) _o.position.y = wy;
        _o.scale.setScalar(0.8 + 0.5 * Math.sin(i)); _o.updateMatrix(); spray.setMatrixAt(i, _o.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    }
    // ripples (spout splash S12, cloud rain S14, monsoon S15)
    const ripOn = drOn || (t >= P2 && t < T0(15)) || (t >= T0(15) && t < T0(16));
    ripples.forEach((r, n) => {
      r.r.visible = ripOn; if (!ripOn) return;
      const life = (t * 0.7 + r.ph) % 1;
      if (drOn) r.r.position.set(CIT.x0 - 6 + r.x * 3, waterY(15, levelAt(15, t)) + 0.05, 40 + r.z * 8);
      else if (t < T0(15)) r.r.position.set(118 + r.x * 6, waterY(0, levelAt(0, t)) + 0.05, r.z * 6);
      else r.r.position.set(118 + r.x * 22, waterY(0, levelAt(0, t)) + 0.05, r.z * 60);
      r.r.scale.setScalar(0.3 + life * 2.4); ripMat.opacity = 0.75;
    });

    // S13 water footprint tint
    tints.forEach(m => (m.visible = t >= T0(13) && t < T0(14)));
    tintMat.opacity = 0.75 * prog(t, wn.third - 0.6, 0.6);

    // S14 Gus herds the little rain cloud
    gagCloud.visible = t >= GC && t < T0(15);
    if (gagCloud.visible) { const cx = cloudX(t); gagCloud.position.set(cx, CLY + 0.4 * Math.sin(t * 1.7), 0); gagCloud.rotation.y = 0.1 * Math.sin(t); gagCloud.scale.setScalar(t > P2 ? 1 - 0.18 * prog(t, P2, T1(14) - P2) : 1); }
    let gOn = false;
    if (t >= GC && t < T0(15)) {
      gOn = true; gus.scale.setScalar(2.2); unfold();
      const cx = cloudX(t);
      if (t < P1) {                                        // flies in and overtakes the cloud
        const k = prog(t, GC, P1 - GC, ease.inOut);
        gus.position.set(lerp(98, cx + 8.6, k), CLY + 3 + 4 * Math.sin(k * Math.PI) - 2.2 * k, lerp(6, 0.5, k));
        gus.rotation.set(0, k < 0.8 ? -0.2 : lerp(-0.2, Math.PI, (k - 0.8) / 0.2), 0); gus.userData.flap(t, true);
      } else if (t < P2) {                                 // pushes it back with his head
        gus.position.set(cx + 6.6 + 0.25 * Math.sin(t * 9), CLY - 0.9, 0.5); gus.rotation.set(0, Math.PI, -0.35); gus.userData.flap(t, true);
        head.rotation.z = -0.3 + 0.15 * Math.sin(t * 9);
      } else {                                             // hovers beside it, pleased
        gus.position.set(cx + 7.2, CLY - 0.5 + 0.3 * Math.sin(t * 3), 0.5); gus.rotation.set(0, Math.PI - 0.5, 0);
        gus.userData.flap(t, true); head.rotation.z = 0.15;
      }
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 2.4 * (1 - land), -0.6 * (1 - land)));
      gus.rotation.set(0, finalFace(t) + 1.12, 0);
      if (land < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.5 + 0.12 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = gOn;

    // S16 a whole dry year: the sun sweeps across, shadows swing round
    if (t >= T0(16) && t < T0(17)) { const a = lerp(-1.3, 1.3, prog(t, T0(16), D(16), ease.linear)); sun.position.set(Math.sin(a) * 220, 120 + 90 * Math.cos(a), 140 * Math.cos(a)); }
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(1.95, 1.35, clamp((t - T0(18)) / (END - T0(18))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }));
  dir.post.push((t, cam) => { cam.rotateY(0.008 * Math.sin(t * 4.7) + 0.004 * Math.sin(t * 11.3)); cam.rotateX(0.007 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: skim low and fast over the cracked salt, past a caravan, toward the island
    .follow(0, (t, u) => { const k = ease.linear(u), x = lerp(-862, -680, k); return { pos: [x, SALT + lerp(1.1, 2.6, k * k), 35 + 2.5 * Math.sin(u * 4)], look: [x + 22, SALT + lerp(-9, -1, k * k), lerp(41, 24, k)] }; }, { fov: 74 })
    // S1 rise over the island edge: bare rock and sand
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-590, -420, k), lerp(3.2, 7, k), lerp(30, 4, k)], look: [lerp(-520, -330, k), lerp(-6, 0, k), lerp(20, -10, k)] }; }, { fov: 62 })
    // S2 houses and walls pop up around the well
    .follow(T0(2), (t, u) => { const a = lerp(1.2, -0.6, u), R = lerp(48, 30, u); return { pos: [WELL.x + Math.sin(a) * R, lerp(20, 11, u), WELL.z + Math.cos(a) * R], look: [WELL.x, 1, WELL.z] }; }, { fov: 60 })
    // S3 look down the well: the water sinks, the bucket comes up empty
    .follow(T0(3), (t, u) => { const a = lerp(0.5, 1.9, u), R = lerp(1.5, 0.9, u); return { pos: [WELL.x + Math.sin(a) * R, lerp(5.2, 3.6, u), WELL.z + Math.cos(a) * R], look: [WELL.x - Math.sin(a) * 0.4, -8, WELL.z - Math.cos(a) * 0.4] }; }, { fov: 64 })
    // S4 monsoon: aerial over the island, two streams fill
    .follow(T0(4), (t, u) => { return { pos: [lerp(520, 400, u), lerp(80, 58, u), lerp(70, 20, u)], look: [lerp(80, 60, u), 0, 0] }; }, { fov: 62 })
    // S5 chase the flood front past the town and out onto the salt
    .follow(T0(5), (t, u) => { const fx = frontX(t); return { pos: [fx + 34, 15, SZ + 34], look: [fx - 30, 0, SZ - 4] }; }, { fov: 60 })
    // S6 the dam rises across the stream
    .follow(T0(6), (t, u) => { const a = lerp(2.3, 1.7, u), R = lerp(36, 27, u); return { pos: [DAMX + Math.sin(a) * R, lerp(13, 8, u), SZ + Math.cos(a) * R], look: [DAMX + 4, 1.5, SZ] }; }, { fov: 60 })
    // S7 follow the diverted water along the channel to the city wall
    .follow(T0(7), (t, u) => { const c = chans[1], L = c.segs[0].len * 0 + lerp(0, c.segs[0].len + c.segs[1].len, prog(t, T0(7) + 0.2, D(7) - 0.4, ease.inOut)); const f = chanFront(c, Math.max(4, L));
      return { pos: [f.x + 22, 22, f.z + 26], look: [f.x - 6, 0, f.z - 4] }; }, { fov: 60 })
    // S8-S9 the reservoirs are cut all around the city: big orbit
    .follow(T0(8), (t, u) => { const k = clamp((t - T0(8)) / (T1(9) - T0(8))), a = lerp(0.95, -1.05, k), R = lerp(175, 135, k); return { pos: [Math.sin(a) * R, lerp(95, 62, k), Math.cos(a) * R], look: [0, -10, 0] }; }, { fov: 58 })
    // S10 the biggest reservoir with dimension lines
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(86, 94, k), lerp(19, 13, k), lerp(66, -10, k)], look: [118, -5, lerp(14, -14, k)] }; }, { fov: 62 })
    // S11 inside the reservoir: steps and people
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [124, lerp(-2.5, -4.0, k), lerp(28, 6, k)], look: [106, -6.5, lerp(16, -6, k)] }; }, { fov: 64 })
    // S12 rain on the citadel: glowing drains and the spout
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-86, -78, k), lerp(34, 26, k), lerp(74, 64, k)], look: [lerp(-36, -44, k), 5, 40] }; }, { fov: 60 })
    // S13 near plan view: a third of the city is water
    .follow(T0(13), (t, u) => { const a = lerp(0, 1.7, u), h = lerp(400, 270, u); return { pos: [Math.sin(a) * 40, h, Math.cos(a) * 40], look: [0, 0, 0] }; }, { fov: 58 })
    // S14 Gus herds the cloud
    .follow(T0(14), (t, u) => { const cx = cloudX(t); return { pos: [cx + 1.5 + 2 * u, CLY - lerp(1.5, 3.0, u), lerp(19, 16.5, u)], look: [cx + 3.2, CLY - 5.5, 0] }; }, { fov: 56 })
    // S15-S16 monsoon fills everything, then the dry year: orbit the big reservoir
    .follow(T0(15), (t, u) => { const k = clamp((t - T0(15)) / (T1(16) - T0(15))), a = lerp(-2.3, -0.85, k), R = lerp(70, 54, k); return { pos: [BIG[0] + Math.sin(a) * R, lerp(32, 20, k), BIG[1] + Math.cos(a) * R], look: [BIG[0], -3, BIG[1]] }; }, { fov: 60 })
    // S17 golden-hour reveal over the whole city
    .follow(T0(17), (t, u) => { const a = lerp(1.35, 0.25, u), R = lerp(215, 165, u); return { pos: [Math.sin(a) * R, lerp(100, 70, u), Math.cos(a) * R], look: [0, -8, 0] }; }, { fov: 58 })
    // S18 Gus on the reservoir rim, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(8.5, 8.1, clamp((t - T0(18)) / (END - T0(18)))), cy = 0.6 + 0.196 * d;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy, GUSF.z + dz * d], look: [GUSF.x, cy, GUSF.z] };
    }, { fov: 34 });

  dir.punch([T0(3) + 0.1, wn.two, T0(6) + 0.1, wn.twist, wn.n16, wn.n73, wn.n10, wn.fun, wn.third, P2 + 0.25, wn.brim, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  for (let c = 0; c < 3; c++) sfx.push({ t: T0(6) + 0.35 + c * 12 * 0.07, type: 'thud' });
  sfx.push({ t: wn.n73, type: 'ding' }, { t: wn.third, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // framing check: the camera must never sit inside walls, houses, the citadel or below ground outside a pit
  const inside = p => occ.some(b => p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]);
  const below = p => { const r = Math.hypot(p.x, p.z); if (r > ISL + 30) return p.y < SALT + 0.3; if (inRes(p.x, p.z, -0.6) >= 0) return p.y < -RES[inRes(p.x, p.z, -0.6)][4] + 0.3; return p.y < 0.3; };
  for (let t = 0.05; t < END; t += 0.25) { dir.apply(t); const p = camera.position; if (inside(p) || below(p)) console.error(`dholavira: camera blocked at t=${t.toFixed(2)} pos=${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`); }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

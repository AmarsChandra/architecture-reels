// One Vanderbilt — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit ≈ 1 m on the street (tower height compressed ~0.63 for framing).
// The tower lot sits between Madison Ave (west) and Vanderbilt Ave (east), 43rd St (north) and 42nd St (south).
// Underground is a section diorama: the cut face is at z = ZC (south curb of 42nd St), visible from below ground.
import { withFollow, plateGeo, instBoxes, frustumMesh, setFrustum, lerpRect, train, mixer, grandCentral, chrysler } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;

  // ---------------- street grid ----------------
  const AVES = [[-340, -324], [-196, -180], [-48, -32], [32, 44], [160, 174], [300, 316], [446, 462]];   // 6th, 5th, Madison, Vanderbilt, Lex, 3rd, 2nd
  const STREETS = [[-298, -288], [-232, -222], [-166, -156], [-100, -90], [-34, -24], [28, 40], [94, 104], [160, 170], [226, 236], [292, 302]];
  const ZC = 40, PIT = [-30, -22, 30, 40];                     // section face, foundation pit [x0,z0,x1,z1]
  const ASPH = 0x5f6368, WALK = 0xd6d2ca, SOIL = 0xb48f66, ROCK = 0x8d8176;
  const pitCover = new THREE.Group(); scene.add(pitCover);
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(scene, -1100, -1100, PIT[0], 1100, 0.02, WALK); pl(scene, PIT[2], -1100, 1100, 1100, 0.02, WALK);
  pl(scene, PIT[0], -1100, PIT[2], PIT[1], 0.02, WALK); pl(scene, PIT[0], PIT[3], PIT[2], 1100, 0.02, WALK);
  pl(pitCover, PIT[0], PIT[1], PIT[2], 28, 0.02, 0xcfcac0);
  for (const [a, b] of AVES) { if (a === 32) pl(scene, a, -24, b, 28, 0.05, 0xc9c1b2); else { pl(scene, a, -1100, b, 1100, 0.05, ASPH); pl(scene, (a + b) / 2 - 0.2, -1100, (a + b) / 2 + 0.2, 1100, 0.07, 0xf2c14e); } }
  for (const [a, b] of STREETS) {
    if (a === 28) { pl(scene, -1100, a, PIT[0], b, 0.05, ASPH); pl(scene, PIT[2], a, 1100, b, 0.05, ASPH); pl(pitCover, PIT[0], a, PIT[2], b, 0.05, ASPH);
      const dA = [], dB = [];
      for (const z of [31, 34, 37]) for (let x = -700; x < 700; x += 9) (x + 4 > PIT[0] && x < PIT[2] ? dB : dA).push({ p: [x + 2, 0.07, z], s: [4, 0.02, 0.24] });
      instBoxes(scene, kit.mat(0xffffff), dA, false); instBoxes(pitCover, kit.mat(0xffffff), dB, false);
    } else { pl(scene, -1100, a, 1100, b, 0.05, ASPH); }
  }
  // crosswalks around the site
  for (const [x, z, w, d] of [[-40, 26, 16, 1.6], [-40, 42, 16, 1.6], [38, 42, 12, 1.6], [-30.5, 34, 1.6, 12], [44.5, 34, 1.6, 12]])
    for (let k = 0; k < 6; k++) { if (w > d) pl(scene, x - w / 2 + k * w / 6 + 0.4, z - d / 2, x - w / 2 + (k + 0.6) * w / 6 + 0.4, z + d / 2, 0.08, 0xffffff); else pl(scene, x - w / 2, z - d / 2 + k * d / 6, x + w / 2, z - d / 2 + (k + 0.6) * d / 6, 0.08, 0xffffff); }
  // small plaza / park across 42nd St (kept empty near the section so underground cameras see nothing above)
  pl(scene, -176, 44, 156, 90, 0.04, P.grass);
  const rT = rng(42);
  for (let x = -170; x < 154; x += 9) kit.tree(scene, [x + rT() * 3, 0, 86 + rT() * 3], 1.3 + rT() * 0.5);
  for (let z = 50; z < 84; z += 9) { kit.tree(scene, [-170, 0, z], 1.4); kit.tree(scene, [150, 0, z], 1.4); }

  // ---------------- filler Manhattan ----------------
  const cityA = [], cityB = [], cityG = [], rC = rng(1913);
  const ax = [-620, ...AVES.flat(), 620], sz = [-560, ...STREETS.flat(), 500];
  const skipCell = (x0, z0, x1, z1) => {
    const hit = (a, b, c, d) => x0 < c && x1 > a && z0 < d && z1 > b;
    return hit(-33, -25, 33, 29) || hit(44, -25, 160, 29) || hit(176, -20, 226, 16) || hit(-180, 40, 160, 95) || hit(-330, 40, -180, 95) && false;
  };
  for (let i = 0; i < ax.length - 1; i += 2) for (let j = 0; j < sz.length - 1; j += 2) {
    const bx0 = ax[i] + 2, bx1 = ax[i + 1] - 2, bz0 = sz[j] + 2, bz1 = sz[j + 1] - 2;
    if (bx1 - bx0 < 8 || bz1 - bz0 < 8) continue;
    const rows = bz1 - bz0 > 40 ? 2 : 1;
    for (let rr = 0; rr < rows; rr++) {
      const z0 = bz0 + (bz1 - bz0) * rr / rows, z1 = bz0 + (bz1 - bz0) * (rr + 1) / rows;
      for (let x = bx0; x < bx1 - 6;) {
        const w = Math.min(bx1 - x, 16 + rC() * 22), cx = x + w / 2, cz = (z0 + z1) / 2, d = z1 - z0 - 1;
        x += w + 1.2;
        if (skipCell(cx - w / 2, z0, cx + w / 2, z1)) continue;
        const dist = Math.hypot(cx - 30, cz + 20);
        let h = 14 + Math.pow(rC(), 1.8) * (dist < 260 ? 120 : 150);
        if (cz > 40 && cz < 100 && cx > -330 && cx < 300) h = Math.min(h, 60);
        (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [w - 1, h, d] });
        if (h > 24) for (let y = 5; y < h - 2; y += 4.5) cityG.push({ p: [cx, y, cz], s: [w - 0.6, 1.5, d + 0.4] });
      }
    }
  }
  const cityGrp = new THREE.Group(); scene.add(cityGrp);
  const cityMeshes = [instBoxes(cityGrp, kit.mat(0xc9c6bf), cityA), instBoxes(cityGrp, kit.mat(0xb7bcc3), cityB), instBoxes(cityGrp, kit.mat(0x7f9fba, { roughness: 0.35 }), cityG, false)];
  // a MetLife-style slab north of Grand Central and a few landmark-ish towers for the skyline
  const extra = [kit.box(scene, [70, 150, 26], 0xa9b0b8, [97, 0, -62]), kit.box(scene, [60, 10, 34], 0xa9b0b8, [97, 150, -62])];
  for (let y = 6; y < 150; y += 4.5) extra.push(kit.box(scene, [70.4, 1.4, 26.4], 0x6f8ea8, [97, y, -62], { roughness: 0.35 }));

  // ---------------- landmarks ----------------
  const gct = grandCentral(kit, scene, [46, -24, 150, 22]);
  const chr = chrysler(kit, scene, [200, -2]);

  // ---------------- underground section diorama ----------------
  const ug = new THREE.Group(); scene.add(ug);
  const earthMeshes = [];
  const EB = (x0, x1, y0, y1, z0, z1, c, o) => { const m = kit.box(ug, [x1 - x0, y1 - y0, z1 - z0], c, [(x0 + x1) / 2, y0, (z0 + z1) / 2], o); earthMeshes.push(m); return m; };
  // earth behind the face (north of z = 26), with the pit cut out of its top 10 m
  EB(-300, 300, -90, -10, -300, 26, SOIL);
  EB(-300, PIT[0], -10, -0.3, -300, 26, SOIL); EB(PIT[2], 300, -10, -0.3, -300, 26, SOIL); EB(PIT[0], PIT[2], -10, -0.3, -300, PIT[1], SOIL);
  // the face layer z in [26, ZC]
  const FZ0 = 26;
  EB(-300, 300, -90, -34, FZ0, ZC, ROCK);                                       // bedrock
  EB(-300, -200, -34, -22, FZ0, ZC, SOIL); EB(240, 300, -34, -22, FZ0, ZC, SOIL);
  EB(-300, 300, -22, -10, FZ0, ZC, SOIL);                                       // between tunnels and street
  EB(-300, PIT[0], -10, -1.5, FZ0, ZC, SOIL); EB(PIT[2], 50, -10, -1.5, FZ0, ZC, SOIL); EB(250, 300, -10, -1.5, FZ0, ZC, SOIL);
  EB(-300, PIT[0], -1.5, 0, FZ0, ZC, 0x8c8f93); EB(PIT[2], 300, -1.5, 0, FZ0, ZC, 0x8c8f93);   // street crust (also roof of subway room)
  EB(50, 250, -2.6, -1.5, FZ0, ZC, 0xa3a7ab);
  // tunnel linings + lights
  EB(-200, 240, -34, -22, FZ0, FZ0 + 0.4, 0x9aa0a6);
  EB(50, 250, -10, -2.6, FZ0, FZ0 + 0.4, 0xe8e4da);
  EB(50, 250, -6.6, -5.8, FZ0 + 0.4, FZ0 + 0.6, 0x2e9b4f);
  for (let x = -195; x < 240; x += 22) EB(x, x + 9, -23.2, -22.6, FZ0 + 0.4, FZ0 + 1, 0xfff2c8, { emissive: 0xfff2c8, emissiveIntensity: 0.8 });
  for (let x = 55; x < 250; x += 18) EB(x, x + 8, -3.4, -2.8, FZ0 + 0.4, FZ0 + 1, 0xfff2c8, { emissive: 0xfff2c8, emissiveIntensity: 0.8 });
  for (const z of [30, 35.5]) for (const dz of [-0.75, 0.75]) EB(-200, 240, -34, -33.7, z + dz - 0.1, z + dz + 0.1, 0x55585c);
  EB(50, 250, -10, -9, 32.6, ZC, 0xcfcac0);                                    // subway platform
  EB(50, 250, -9, -8.95, 32.6, 33.0, 0xf2c14e);                                 // yellow edge strip
  for (let x = 70; x < 250; x += 30) EB(x, x + 0.8, -9, -2.6, 36, 36.8, 0x9aa0a6);   // platform columns
  // utility pipes poking out of the face
  for (const [y, c] of [[-13.5, 0x3d7fc4], [-16, 0xf2c14e], [-18.5, 0xe86a5c]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 600, 10), kit.mat(c)); p.rotation.z = Math.PI / 2; p.position.set(0, y, ZC + 0.1); ug.add(p); }
  // trains: commuter trains on two tracks, a subway train at the platform
  const trains = [
    { g: train(kit, ug, 8, { L: 16, h: 3.8, w: 3.2, color: 0xbfc6ce, stripe: 0x2b5fae }), y: -33.6, z: 30, x0: -200, x1: 240, v: 19, ph: 0 },
    { g: train(kit, ug, 8, { L: 16, h: 3.8, w: 3.2, color: 0xbfc6ce, stripe: 0xc8202f }), y: -33.6, z: 35.5, x0: -200, x1: 240, v: -15, ph: 180 },
    { g: train(kit, ug, 6, { L: 12, h: 3.4, w: 3, color: 0xc9ced4, stripe: 0x2e9b4f }), y: -10, z: 29.2, x0: 50, x1: 250, v: 10, ph: 40 },
  ];
  // platform crowd + new stairs
  const plat = [];
  const rP = rng(456);
  for (let n = 0; n < 80; n++) plat.push({ p: kit.person(ug, [0, 0, 0]), x0: 58 + Math.pow(rP(), 1.6) * 185, z: 33.6 + rP() * 5.6, ph: rP() * 6 });
  const STAIRX = [92, 142, 192];
  const stairs = STAIRX.map(x => { const m = kit.rod(ug, [x, -9, 38.2], [x + 12, 0, 38.2], 1.6, 0xd9d4cb, { shadow: true }); m.scale.x = 1; return m; });
  stairs.forEach(m => { m.geometry = new THREE.BoxGeometry(0.9, 1, 3.2); m.geometry.translate(0, 0.5, 0); m.scale.set(1, m.userData.len, 1); m.visible = false; });
  const climbers = [];
  for (let n = 0; n < 21; n++) climbers.push({ p: kit.person(ug, [0, 0, 0]), s: n % 3, ph: (n / 21) * 7 });
  climbers.forEach(c => (c.p.visible = false));

  // ---------------- the fat box (naive massing) ----------------
  const FH = 4, NF = 50, POD = 9;                                               // 50 floors × 4 m; podium = first 9 floors (36 m)
  const BOX = [-30, -22, 30, 26];
  const CHAMF = [[-30, -22], [30, -22], [30, 8], [12, 26], [-30, 26]], CORNER = [[30, 8], [30, 26], [12, 26]];
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const boxGlass = mk(0x8fb8d6, { roughness: 0.25, metalness: 0.2 }), boxSlab = mk(0xf4f2ec, { roughness: 0.6 });
  const redGlass = mk(0xff6b5a, { roughness: 0.4, transparent: true, opacity: 1, emissive: 0xff2a1a, emissiveIntensity: 0.35 });
  const podSlab = mk(0x9a7a55, { roughness: 0.5, metalness: 0.3 });           // bronze podium bands (after the split)
  const tower = new THREE.Group(); scene.add(tower);
  const floors = [];
  const glassFull = new THREE.BoxGeometry(60, FH - 0.5, 48); glassFull.translate(0, (FH - 0.5) / 2, 2);
  const slabFull = new THREE.BoxGeometry(60.4, 0.5, 48.4); slabFull.translate(0, FH - 0.25, 2);
  const glassCh = plateGeo(CHAMF, FH - 0.5), slabCh = plateGeo(CHAMF.map(([x, z]) => [x * 1.005, z * 1.005]), 0.5); slabCh.translate(0, FH - 0.5, 0);
  const glassCo = plateGeo(CORNER, FH - 0.5), slabCo = plateGeo(CORNER, 0.5); slabCo.translate(0, FH - 0.5, 0);
  const M = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  for (let f = 0; f < NF; f++) {
    const g = new THREE.Group(); g.position.y = f * FH; tower.add(g);
    let gl, sl, corner = null;
    if (f < POD) {
      gl = M(glassCh, boxGlass); sl = M(slabCh, boxSlab); g.add(gl, sl);
      corner = new THREE.Group(); corner.add(M(glassCo, boxGlass), M(slabCo, boxSlab)); g.add(corner);
    } else { gl = M(glassFull, boxGlass); sl = M(slabFull, boxSlab); g.add(gl, sl); }
    floors.push({ g, gl, sl, corner, f });
  }
  const towerMeshes = []; tower.traverse(o => o.isMesh && towerMeshes.push(o));

  // ---------------- the four interlocking tapering volumes ----------------
  const Y0 = POD * FH;
  const VOL = [
    { b: [-30, 0, 2, 24], t: [-27, 3, -1, 20], top: 120, c: 0xb2d4ea, o: [-1, 1], s0: 199.4 },
    { b: [-30, -22, 0, 0], t: [-26, -19, -4, -4], top: 165, c: 0x7da6c6, o: [-1, -1], s0: 199.7 },
    { b: [0, 4, 30, 22], t: [3, 6, 24, 18], top: 205, c: 0xa3c9e2, o: [1, 1], s0: 200.3 },
    { b: [-6, -22, 30, 6], t: [1, -16, 19, 0], top: 250, c: 0x6a93b6, o: [1, -1], s0: 200.6 },
  ];
  const vols = new THREE.Group(); scene.add(vols);
  VOL.forEach(v => { v.mat = mk(v.c, { roughness: 0.22, metalness: 0.25, emissive: 0xffc06b, emissiveIntensity: 0 }); v.m = frustumMesh(v.mat); vols.add(v.m); });
  const volAt = (v, k) => {                                                     // k: 0 = box quadrant, 1 = final taper
    const off = Math.sin(Math.PI * k) * 5;
    const b = v.b.map((q, i) => q + (i % 2 ? v.o[1] : v.o[0]) * off), tp = lerpRect(v.b, v.t, k).map((q, i) => q + (i % 2 ? v.o[1] : v.o[0]) * off);
    setFrustum(v.m, Y0, lerp(v.s0, v.top, k), b, tp);
  };
  VOL.forEach(v => volAt(v, 0));
  const rectAtY = (v, y) => lerpRect(v.b, v.t, (y - Y0) / (v.top - Y0));
  // spandrel bands (pearly terracotta), one instance per floor per volume
  const bands = [];
  VOL.forEach((v, vi) => { for (let y = Y0 + 3.6; y < v.top - 1; y += FH) { const r = rectAtY(v, y); bands.push({ y, vi, c: [(r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2], s: [r[2] - r[0] + 0.7, 1.1, r[3] - r[1] + 0.7] }); } });
  const bandMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mk(0xf0e2cf, { roughness: 0.55, emissive: 0x5a3a20, emissiveIntensity: 0.12 }), bands.length);
  bandMesh.castShadow = false; bandMesh.receiveShadow = true; vols.add(bandMesh);
  const _o = new THREE.Object3D();
  const setBands = kf => { bands.forEach((b, i) => { const k = kf(b); _o.position.set(...b.c); _o.scale.set(b.s[0] * (k > 0.001 ? lerp(1.25, 1, k) : 0.001), b.s[1] * Math.max(0.001, k), b.s[2] * (k > 0.001 ? lerp(1.25, 1, k) : 0.001)); _o.updateMatrix(); bandMesh.setMatrixAt(i, _o.matrix); }); bandMesh.instanceMatrix.needsUpdate = true; };
  setBands(() => 0);
  // crown tracery + spire on the tallest volume
  const DV = VOL[3], CR = [(DV.t[0] + DV.t[2]) / 2, DV.top, (DV.t[1] + DV.t[3]) / 2];
  const crown = new THREE.Group(); vols.add(crown);
  const crownMat = mk(0xe9edf0, { metalness: 0.5, roughness: 0.3, emissive: 0xfff0d0, emissiveIntensity: 0.1 });
  for (const [x, z] of [[DV.t[0], DV.t[1]], [DV.t[2], DV.t[1]], [DV.t[2], DV.t[3]], [DV.t[0], DV.t[3]]]) kit.rod(crown, [x, DV.top, z], [CR[0], DV.top + 12, CR[2]], 0.35, 0, { material: crownMat });
  kit.box(crown, [DV.t[2] - DV.t[0], 0.8, DV.t[3] - DV.t[1]], 0xdfe4e8, [CR[0], DV.top, CR[2]]);
  const spire = kit.rod(crown, [CR[0], DV.top + 8, CR[2]], [CR[0], DV.top + 24, CR[2]], 0.55, 0, { material: crownMat });
  const SPIRE_TOP = DV.top + 24;

  // SUMMIT: glass ledges on the west face of the tall volume + visitors + mirror sheen
  const LEDGE_Y = 204, faceX = y => rectAtY(DV, y)[0];
  const ledgeMat = mk(0xd8f0ff, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45, emissive: 0x9fd8ff, emissiveIntensity: 0.25 });
  const ledges = [-11, -6.5, -2].map(z => { const g = new THREE.Group(); scene.add(g); const b = kit.box(g, [2.6, 5.3, 3.7], 0, [-1.3, 0, 0], { material: ledgeMat }); b.castShadow = false; const fr = kit.box(g, [2.7, 0.25, 3.8], 0x2a3036, [-1.3, 0, 0]); const fr2 = kit.box(g, [2.7, 0.25, 3.8], 0x2a3036, [-1.3, 5.3, 0]); g.position.set(faceX(LEDGE_Y), LEDGE_Y, z); g.visible = false; return { g, z }; });
  const visitors = ledges.map(l => { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; return p; });
  const sheen = kit.box(scene, [0.3, 10, 14], 0, [0, 0, 0], { material: mk(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.9, transparent: true, opacity: 0.55 }) }); sheen.visible = false; sheen.castShadow = false;
  const mirrorMat = mk(0xdfe9f2, { roughness: 0.08, metalness: 0.55, emissive: 0x9fb8d0, emissiveIntensity: 0.45 });

  // ---------------- traffic + people ----------------
  const cabC = [0xf5c518, 0xf5c518, 0xf5c518, 0xf5c518, 0xf5c518, 0x4f8fd6, 0xffffff, 0x3a3f47, 0xe86a5c];
  const makeCar = (c) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [4.4, 0.95, 1.9], c, [0, 0.3, 0]); kit.box(g, [2.4, 0.75, 1.7], c, [-0.2, 1.25, 0]);
    kit.box(g, [2.45, 0.45, 1.74], 0x2d3a46, [-0.2, 1.38, 0]);
    for (const z of [-0.85, 0.85]) kit.box(g, [3.2, 0.62, 0.3], 0x222222, [0, 0, z]);
    if (c === 0xf5c518) kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 2.0, 0]);
    return g;
  };
  const cars = [];
  const lanes42 = [[31.2, -1, 15], [33.0, -1, 13], [35.6, 1, 16], [38.2, 1, 12.5]];
  lanes42.forEach(([z, d, v], li) => { for (let n = 0; n < 11; n++) cars.push({ g: makeCar(cabC[(n * 3 + li) % cabC.length]), ax: 'x', c: z, d, v, o: n * 82 + li * 29 + (n % 3) * 9, L: 900 }); });
  for (const [a, b] of [AVES[1], AVES[2], AVES[4]]) { const cx = (a + b) / 2; [[cx - 4, 1, 13], [cx + 4, -1, 14]].forEach(([x, d, v], li) => { for (let n = 0; n < 7; n++) cars.push({ g: makeCar(cabC[(n * 2 + li + 1) % cabC.length]), ax: 'z', c: x, d, v, o: n * 128 + li * 47, L: 900 }); }); }
  const walkers = [];
  const rW = rng(77);
  for (let n = 0; n < 46; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'x', c: n % 2 ? 27 : 42, x0: -330 + rW() * 600, v: (rW() > 0.5 ? 1 : -1) * (1.1 + rW() * 0.6), r0: -330, r1: 300 });
  for (let n = 0; n < 26; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'z', c: 34 + rW() * 9, x0: -24 + rW() * 50, v: (rW() > 0.5 ? 1 : -1) * (1.0 + rW() * 0.5), r0: -24, r1: 26 });
  const parkPeople = [];
  for (let n = 0; n < 34; n++) parkPeople.push({ p: kit.person(scene, [0, 0, 0]), x0: -160 + rW() * 300, z: 47 + rW() * 34, v: (rW() > 0.5 ? 1 : -1) * (0.9 + rW() * 0.5) });

  // ---------------- foundation pour (flashback) ----------------
  const pit = new THREE.Group(); scene.add(pit); pit.visible = false;
  const matMesh = kit.box(pit, [PIT[2] - PIT[0] - 0.4, 1, PIT[3] - PIT[1] - 0.4], 0, [0, 0, (PIT[1] + PIT[3]) / 2], { material: mk(0x7b8086, { roughness: 0.3 }) });
  matMesh.geometry.translate(0, 0.5, 0);
  const rebar = new THREE.Group(); pit.add(rebar);
  for (let x = -27; x <= 27; x += 3) kit.box(rebar, [0.15, 0.15, 60], 0xb5532f, [x, -9.4, 9]);
  for (let z = -19; z <= 38; z += 3) kit.box(rebar, [56, 0.15, 0.15], 0xb5532f, [0, -9.2, z]);
  const trucks = [[-40, -12, Math.PI / 2], [-40, 12, Math.PI / 2], [0, -29, 0], [38, 4, -Math.PI / 2]].map(([x, z, r]) => { const m = mixer(kit, pit); m.g.position.set(x, 0, z); m.g.rotation.y = r; return m; });
  const chuteMat = mk(0x7d8388, { roughness: 0.4 });
  const chutes = trucks.map(() => kit.rod(pit, [0, 0, 0], [0, 1, 0], 0.5, 0, { material: chuteMat }));
  const pours = trucks.map(() => kit.rod(pit, [0, 0, 0], [0, -1, 0], 0.35, 0, { material: mk(0x9ca1a5, { roughness: 0.3 }) }));
  const crew = [];
  for (let n = 0; n < 7; n++) crew.push({ p: kit.person(pit, [0, 0, 0]), x0: -22 + n * 7, z0: -12 + (n % 3) * 12, ph: n });
  const hard = crew.map(c => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf2c14e)); h.position.y = 1.6; c.p.add(h); return h; });
  const footprints = [];
  for (let n = 0; n < 8; n++) { const f = kit.box(pit, [0.32, 0.03, 0.22], 0x4b4f53, [0, 0, 0]); f.castShadow = false; f.visible = false; footprints.push(f); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const GUS_LAND = [2, 0, 14];
  const GUS_ROOF = [12.5, DV.top + 0.8, DV.t[3] - 0.9];
  const worker = crew[2];

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}) => { const s = kit.label(scene, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const lblHalf = lab('ONLY ½ ALLOWED', [0, 158, 10], 13, { color: '#ffd9d2' });
  const lblDouble = lab('2× IF YOU FIX THE SUBWAY', [0, 222, 6], 12, { color: '#ffd84a' });
  const packed = kit.bubble(scene, 'So packed!', [96, -6.0, 38.5], 2.6); packed.visible = false; packed.material.depthTest = false;
  const lbl220 = lab('$220M', [142, -4.5, 40], 3.6, { color: '#9dff8a' });
  const lblHidden = lab('HIDDEN', [46, 32, 22], 6, { color: '#ffd9d2' });
  const lbl100 = lab('VISIBLE AGAIN AFTER ~100 YEARS', [52, 38, 22], 5.2, { color: '#ffd84a' });
  const lbl427 = lab('427 m', [CR[0], SPIRE_TOP + 18, CR[2]], 28);
  const lblTerra = lab('TERRACOTTA', [0, 0, 0], 4.5, { color: '#ffe2c4' });
  const lblRails = lab('LIVE TRAIN TUNNELS', [20, -18.5, ZC + 1], 3.6);
  const hours = []; for (let h = 1; h <= 19; h++) hours.push(lab(`${h} HRS`, [0, 6.5, ZC + 1], 5.2, { color: h === 19 ? '#ffd84a' : '#ffffff' }));
  const mySlab = kit.bubble(scene, 'My slab!', [0, 0, 0], 0.7); mySlab.visible = false; mySlab.material.depthTest = false;
  const lbl324 = lab('324 m', [faceX(LEDGE_Y) - 12, LEDGE_Y + 9, -6.5], 7);
  const title = lab('ONE VANDERBILT', [10, SPIRE_TOP + 4, 0], 34);
  const sub = lab('New York · 2020', [10, SPIRE_TOP - 17, 0], 15);
  const next = kit.bubble(scene, 'Next?', [GUS_ROOF[0] + 0.6, GUS_ROOF[1] + 2.6, GUS_ROOF[2]], 1.6); next.visible = false; next.material.depthTest = false;

  // ---------------- helpers / key times ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const tHalf = at(/^half/i, T0(3), T0(3) + 1.6), tDouble = at(/^double/i, T0(5), T0(5) + 1.2);
  const t220 = at(/220/, T0(6), T0(6) + 1.2), tHundred = at(/^hundred/i, T0(9), T0(9) + 4.6);
  const t427 = at(/427/, T0(11), T0(11) + 5.5), t19 = at(/^19/, T0(14), T0(14) + 4.8);
  const tGus = at(/^Gus/, T0(15), T0(15)), tWet = at(/^wet/i, T0(15), T0(15) + 1.6), t324 = at(/324/, T0(16), T0(16) + 5);
  const tMirror = at(/^mirror/i, T0(16), T0(16) + 2.2), tLedge = at(/^ledge/i, T0(16), T0(16) + 3.4);
  const dropT = f => T0(1) + 0.15 + f * 0.065;
  const regrowT = f => T0(5) + D(5) * 0.45 + (f - 25) * 0.075;
  const tCut = T0(9) + 0.35;
  const morph = t => prog(t, T0(11) + 0.3, D(11) * 0.7, ease.inOut);
  const pitOn = t => t >= T0(14) && t < T0(16);
  const matH = t => lerp(0.3, 7, prog(t, T0(14) + 0.4, D(14) - 0.6, ease.linear));
  const S13y = t => (t < T0(13) ? lerp(38, 100, prog(t, T0(12), D(12), ease.linear)) : lerp(100, 238, prog(t, T0(13), D(13) + 0.12, ease.cruise)));   // camera height for S12-S13
  const S13a = t => (t < T0(13) ? lerp(-1.25, -0.55, prog(t, T0(12), D(12), ease.linear)) : lerp(-0.55, 0.45, prog(t, T0(13), D(13) + 0.12, ease.linear)));

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6);
    setGolden(gk);
    if (t >= T0(10) && t < T0(11)) { const k = prog(t, T0(10), D(10), ease.linear); sun.position.set(lerp(260, -220, k), 150, lerp(-60, -140, k)); }
    else if (gk < 1e-3) sun.position.set(120, 200, 140);
    VOL.forEach(v => (v.mat.emissiveIntensity = 0.22 * prog(t, T0(17), 1.5)));

    // ambient: traffic, walkers, trains, crowd
    const pitNow = pitOn(t);
    cars.forEach(c => {
      const s = -c.L / 2 + (((c.o + c.v * c.d * t) % c.L) + c.L) % c.L;
      if (c.ax === 'x') { c.g.position.set(s, 0, c.c); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; c.g.visible = !(pitNow && Math.abs(s) < 36); }
      else { c.g.position.set(c.c, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; c.g.visible = !(pitNow && Math.abs(c.c + 40) < 10 && Math.abs(s) < 40); }
    });
    walkers.forEach(w => { const L = w.r1 - w.r0, s = w.r0 + (((w.x0 - w.r0 + w.v * t) % L) + L) % L; if (w.ax === 'x') w.p.position.set(s, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.c); else w.p.position.set(w.c + 0 * s, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, s); if (w.ax === 'z') w.p.position.x = 33 + ((w.x0 + 24) % 10); w.p.visible = !(pitNow && w.ax === 'x' && Math.abs(s) < 32 && w.c < 30); });
    parkPeople.forEach(w => { const x = -160 + (((w.x0 + 160 + w.v * t) % 300) + 300) % 300; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    trains.forEach(tr => { const L = tr.x1 - tr.x0 + tr.g.userData.len; const s = (((tr.ph + tr.v * t) % L) + L) % L; if (tr.v > 0) { tr.g.position.set(tr.x0 + s, tr.y, tr.z); tr.g.rotation.y = 0; } else { tr.g.position.set(tr.x1 - s, tr.y, tr.z); tr.g.rotation.y = Math.PI; } const sg = tr.v > 0 ? 1 : -1; tr.g.children.forEach(m => { const x = tr.g.position.x + sg * m.position.x; m.visible = x > tr.x0 - 2 && x < tr.x1 + 2; }); });
    const thin = prog(t, T0(6) + 0.6, 2.5);
    plat.forEach((q, n) => { const jig = Math.sin(t * 3 + q.ph) * 0.4; q.p.position.set(q.x0 + jig + (t > T0(6) ? Math.sin(q.ph) * 6 * thin : 0), -9 + Math.abs(Math.sin(t * 7 + q.ph)) * 0.08, q.z); q.p.visible = n < 80 - Math.floor(34 * thin); });

    // fat box: rises (S1), top half red + vanishes (S3), regrows (S5), corner sliced (S9), replaced by volumes (S11)
    const towerVis = !pitNow;
    tower.visible = towerVis && t >= T0(1) - 0.01;
    floors.forEach(fl => {
      const f = fl.f, td = dropT(f);
      let vis = t >= td, y = f * FH + 14 * (1 - prog(t, td, 0.3, ease.out));
      if (f >= 25) {
        const gone = prog(t, tHalf + 0.15 + (49 - f) * 0.02, 0.5, ease.in);
        if (t >= tHalf && t < regrowT(f)) { fl.gl.material = redGlass; y += gone * 30; vis = vis && gone < 0.999; }
        if (t >= regrowT(f)) { fl.gl.material = boxGlass; y = f * FH + 18 * (1 - prog(t, regrowT(f), 0.3, ease.out)); }
        if (t >= T0(5) && t < regrowT(f)) vis = false;
        if (t < tHalf) fl.gl.material = boxGlass;
      }
      if (f >= POD && t >= T0(11) + 0.3) vis = false;
      fl.g.visible = vis; fl.g.position.y = y;
      if (fl.corner) {
        const k = prog(t, tCut, 0.9, ease.in);
        fl.corner.visible = k < 0.999; fl.corner.position.set(16 * k, -6 * k * k, 16 * k);
      }
      if (f < POD) fl.sl.material = t >= T0(11) ? podSlab : boxSlab;
    });
    redGlass.opacity = 1;
    const fade = t >= tHalf ? prog(t, tHalf + 0.3, 0.9) : 0;
    redGlass.emissiveIntensity = 0.35 + 0.3 * Math.sin(t * 14);
    void fade;

    // four volumes (S11 split + taper), bands (S13), crown
    vols.visible = towerVis && t >= T0(11) + 0.3;
    const mk11 = morph(t);
    VOL.forEach(v => volAt(v, mk11));
    crown.visible = mk11 > 0.98; crown.scale.y = Math.max(0.01, prog(t, T0(11) + 0.3 + D(11) * 0.7, 0.6, ease.back));
    if (t >= T0(12) && t < T1(13) + 0.3) { const camY = S13y(t); setBands(b => prog(camY, b.y - 30, 14, ease.out)); }
    else setBands(() => (t >= T1(13) ? 1 : 0));
    show(lblTerra, t, T0(13) + 1.0, T0(14)); if (lblTerra.visible) { const a = S13a(t); lblTerra.position.set(6 + Math.sin(a) * 26, S13y(t) + 5, 4 + Math.cos(a) * 26); }

    // S16 SUMMIT: mirror skin on the top volume, ledges slide out, visitors step on
    const s16 = t >= T0(16) && t < T0(17) + 1.2;
    DV.m.material = s16 && t >= tMirror - 0.3 ? mirrorMat : DV.mat;
    mirrorMat.emissiveIntensity = 0.35 + 0.25 * Math.sin(t * 9);
    ledges.forEach((l, n) => { l.g.visible = t >= tLedge - 0.4 && t < T0(18); const k = prog(t, tLedge - 0.4 + n * 0.25, 0.6, ease.back); l.g.position.x = faceX(LEDGE_Y) + 2.6 * (1 - k) - 0.2; });
    visitors.forEach((p, n) => { p.visible = t >= tLedge + 0.4 && t < T0(18); const k = prog(t, tLedge + 0.6 + n * 0.3, 0.9, ease.inOut); p.position.set(faceX(LEDGE_Y) + 0.6 - 2.2 * k, LEDGE_Y + 0.25, ledges[n].z + Math.sin(t * 2 + n) * 0.3); });
    sheen.visible = s16 && t >= tMirror - 0.3;
    if (sheen.visible) { const k = ((t - tMirror) * 0.55) % 1; const y = lerp(176, 244, k); sheen.position.set(faceX(y) - 0.3, y - 5, (rectAtY(DV, y)[1] + rectAtY(DV, y)[3]) / 2); sheen.scale.z = (rectAtY(DV, y)[3] - rectAtY(DV, y)[1]) / 14; }

    // underground beats: crowd bubble (S5), stairs + climbers (S6)
    show(packed, t, T0(5) + 0.9, T0(5) + D(5) * 0.6);
    stairs.forEach((m, n) => { const k = prog(t, T0(6) + 0.3 + n * 0.3, 0.5, ease.back); m.visible = t >= T0(6) + 0.3 + n * 0.3; m.scale.y = Math.max(0.01, m.userData.len * Math.min(1, k)); });
    climbers.forEach(c => {
      const t0 = T0(6) + 1.2; c.p.visible = t >= t0 && t < T0(7);
      if (!c.p.visible) return; const u = ((t - t0) * 0.22 + c.ph / 7) % 1, x = STAIRX[c.s];
      c.p.position.set(x + 12 * u, -9 + 9 * u + 0.3, 38.2 + ((c.ph * 3) % 1.6) - 0.8);
    });
    show(lbl220, t, t220, T0(7));

    // S3 / S5 labels
    show(lblHalf, t, tHalf, T0(4));
    show(lblDouble, t, regrowT(49) - 0.2, T0(6));

    // S7 / S9 Grand Central corner
    show(lblHidden, t, T0(7) + 1.6, T0(8));
    show(lbl100, t, tHundred - 0.4, T0(10));

    // S11 height label
    show(lbl427, t, t427, T0(12));

    // S14 foundation pour (flashback): pit opens, mat rises over the live tunnels, trucks pour
    pit.visible = pitNow; pitCover.visible = !pitNow;
    const h = matH(t);
    matMesh.scale.y = h; matMesh.position.y = -10;
    rebar.visible = h < 1.2;
    trucks.forEach((tk, n) => {
      tk.drum.rotation.x = t * 3 * (n % 2 ? 1 : -1);
      tk.g.updateMatrixWorld(true);
      const a = new THREE.Vector3(-4.6, 2.6, 0).applyMatrix4(tk.g.matrixWorld);
      const dirIn = new THREE.Vector3(-a.x, 0, (PIT[1] + PIT[3]) / 2 - a.z).normalize();
      const b = a.clone().add(dirIn.multiplyScalar(7)); b.y = 0.5;
      const sr = chutes[n]; sr.position.copy(a); const d = b.clone().sub(a); sr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); sr.scale.set(1, d.length(), 1);
      const pr = pours[n]; pr.position.copy(b); pr.visible = t < T1(14) - 0.2; pr.scale.set(1, Math.max(0.01, b.y - (-10 + h)), 1); pr.rotation.set(Math.PI, 0, 0);
    });
    crew.forEach((c, n) => { c.p.position.set(c.x0 + Math.sin(t * 1.6 + c.ph) * 3, -10 + h, c.z0 + Math.cos(t * 1.3 + c.ph) * 2); });
    hours.forEach((lb, n) => { const ta = lerp(T0(14) + 0.4, t19, n / 18); lb.visible = t >= ta && t < (n < 18 ? lerp(T0(14) + 0.4, t19, (n + 1) / 18) : T0(15)); if (lb.visible && n === 18) pop(lb, t, ta); });
    show(lblRails, t, T0(14) + 0.6, T0(14) + D(14) * 0.6);

    // S15 Gus lands in the wet concrete
    const matTop = -10 + h;
    if (t >= tGus - 0.3 && t < T0(16)) {
      gus.visible = true;
      const tl = tWet + 0.1, u = prog(t, tGus - 0.3, tl - tGus + 0.3, ease.inOut);
      if (t < tl) { gus.position.set(lerp(40, GUS_LAND[0], u), lerp(26, matTop, u) + Math.sin(u * Math.PI) * 3, lerp(46, GUS_LAND[2], u)); gus.rotation.set(0, Math.atan2(-(GUS_LAND[2] - 46), GUS_LAND[0] - 40), 0); gus.userData.flap(t, true); }
      else { const w = prog(t, tl + 0.3, T0(16) - tl - 0.5, ease.linear); gus.position.set(GUS_LAND[0] + 7 * w, matTop - 0.25 * prog(t, tl, 0.4), GUS_LAND[2] - 2 * w); gus.rotation.set(0, 0.28, Math.sin(t * 10) * 0.12); gus.userData.flap(t, false);
        footprints.forEach((f, n) => { const fw = n / 8; f.visible = w > fw + 0.04; f.position.set(GUS_LAND[0] + 7 * fw + (n % 2 ? 0.25 : -0.25) * 0.3, matTop + 0.01, GUS_LAND[2] - 2 * fw + (n % 2 ? 0.25 : -0.25)); f.rotation.y = 0.28; }); }
    } else if (t >= T0(17) + 0.4) {
      gus.visible = true; const k = prog(t, T0(17) + 0.4, 1.6, ease.out);
      gus.position.set(GUS_ROOF[0] + lerp(-40, 0, k), GUS_ROOF[1] + lerp(30, 0, k) + (t > T0(18) ? Math.abs(Math.sin((t - T0(18)) * 5)) * 0.5 : 0), GUS_ROOF[2] + lerp(30, 0, k));
      gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 3) * 0.4 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98 || (t > T0(18) && Math.sin((t - T0(18)) * 5) > 0.3));
    } else gus.visible = false;
    if (!(t >= tWet && t < T0(16))) footprints.forEach(f => (f.visible = false));
    if (pitNow) { worker.p.position.set(GUS_LAND[0] - 3, matTop, GUS_LAND[2] + 2.5); worker.p.rotation.y = Math.sin(t * 6) * 0.3; }
    mySlab.position.set(GUS_LAND[0] - 3, matTop + 2.4, GUS_LAND[2] + 2.5); show(mySlab, t, tWet + 1.0, T0(16));

    // S16 / S17 / S18 labels
    show(lbl324, t, t324, T0(17));
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
    show(next, t, T0(18) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const mv = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, ...o });
  const fl = (t0, fn) => dir.follow(t0, fn);
  const boxTop = t => { let n = 0; for (let f = 0; f < NF; f++) if (t >= dropT(f)) n = f + 1; return Math.max(16, n * FH); };

  // S0 hook: race east down 42nd Street just above the cabs, between towers, toward Grand Central and the empty lot
  fl(0, (t, u) => { const x = lerp(-420, -150, u); return { pos: [x, 6.5 + 3 * u, 35.5], look: [x + 90, 10 + 6 * u, 33] }; });
  // S1 the fat box stacks up; camera rises with it from the southwest
  fl(T0(1), (t, u) => { const h = boxTop(t), a = -0.95 + 0.55 * u, R = 150 - 20 * u; return { pos: [Math.sin(a) * R, h * 0.55 + 16, Math.cos(a) * R], look: [0, h * 0.62, 2] }; });
  // S2 push to the roof edge, S3 pull back as the top half goes red and vanishes
  fl(T0(2), (t, u) => {
    if (t < T0(3)) { const k = prog(t, T0(2), D(2) + 0.12, ease.linear); return { pos: [lerp(70, 42, k), lerp(222, 207, k), lerp(95, 58, k)], look: [lerp(14, 18, k), 199, 18] }; }
    const k = prog(t, T0(3), D(3) + 0.12, ease.inOut); return { pos: [lerp(42, 150, k), lerp(207, 150, k), lerp(58, 210, k)], look: [lerp(18, 0, k), lerp(199, 115, k), lerp(18, 5, k)] };
  });
  // S4 dive through the street into the section; S5 track along the packed platform, then rise and look up as the box regrows
  fl(T0(4), (t, u) => {
    if (t < T0(5)) { const k = prog(t, T0(4), D(4) + 0.12, ease.in); return { pos: [lerp(-20, 62, k), lerp(48, -6, k), lerp(86, 56, k)], look: [lerp(20, 108, k), lerp(5, -7.5, k), lerp(40, 35, k)] }; }
    const k = prog(t, T0(5), D(5) + 0.12, ease.linear), up = ease.inOut(clamp((k - 0.42) / 0.58));
    return { pos: [lerp(62, 150, k), lerp(-6, 26, up), lerp(56, 84, up)], look: [lerp(108, 150, k) - 120 * up, lerp(-7.5, 165, up), lerp(35, 10, up)] };
  });
  // S6 along the platform as the new stairs pop in and people climb out
  mv(T0(6), [72, -5.5, 62], [112, -6, 37], [166, -3.5, 60], [190, -4, 37], { drift: 0.1, push: 0.05 });
  // S7 street level on 42nd: the box hides Grand Central's corner
  mv(T0(7), [-95, 2.8, 45], [46, 16, 22], [-62, 3.4, 45], [46, 16, 22], { drift: 0.04, push: 0.08 });
  // S8 easy fix: fast push onto the base corner
  mv(T0(8), [78, 26, 92], [24, 14, 20], [46, 15, 54], [24, 13, 20], { ease: ease.linear, drift: 0.15, push: 0 });
  // S9 the corner slides out and the terminal's face reappears (low dolly along 42nd)
  mv(T0(9), [-105, 3, 46], [46, 18, 22], [-40, 6, 47], [52, 18, 20], { ease: ease.inOut, drift: 0.06, push: 0.05 });
  // S10 from the park: the box walls off the sky, its shadow sweeps over the street
  fl(T0(10), (t, u) => ({ pos: [lerp(-60, 30, u), 3 + 4 * u, lerp(76, 70, u)], look: [lerp(-10, 10, u), lerp(60, 130, u), 0] }));
  // S11 wide orbit: box splits into four tapering volumes, Chrysler beside it
  dir.add({ t0: T0(11), orbit: { center: [60, 0, 0], radius: 390, radius2: 330, height: 230, height2: 200, a0: -0.75, a1: 0.25, lookY: 120 }, push: 0, drift: 0 });
  // S12-S13 fast climb up the south faces, then the terracotta bands snap on just ahead of the camera
  fl(T0(12), (t, u) => { const y = S13y(t), a = S13a(t), R = t < T0(13) ? 40 : 48; return { pos: [8 + Math.sin(a) * R, y, 12 + Math.cos(a) * R], look: [6, y + 10, 4] }; });
  // S14 section under the pit: tunnels below, concrete rising, trucks above
  fl(T0(14), (t, u) => { const k = ease.inOut(u); const k2 = ease.inOut(clamp((u - 0.55) / 0.45)); return { pos: [lerp(-44, -26, k2) + 14 * u, lerp(-9, 22, k2), lerp(68, 64, k2)], look: [lerp(-2, 2, k2), lerp(-14, -6, k2), lerp(30, 15, k2)] }; });
  // S15 Gus in the wet concrete
  fl(T0(15), (t, u) => { const k = ease.cruise(u), a = lerp(1.0, -0.95, k), R = lerp(15, 8.5, k); return { pos: [GUS_LAND[0] + 3 + Math.sin(a) * R, -3 + lerp(9, 3.6, k), GUS_LAND[2] + Math.cos(a) * R], look: [GUS_LAND[0] + 2.5, -2.4, GUS_LAND[2]] }; });
  // S16 SUMMIT: close on the west face at the ledges
  fl(T0(16), (t, u) => { const a = lerp(-2.15, -1.3, u), R = lerp(50, 34, u); return { pos: [faceX(LEDGE_Y) + Math.sin(a) * R, LEDGE_Y + lerp(16, 7, u), -6.5 + Math.cos(a) * R], look: [faceX(LEDGE_Y) - 1, LEDGE_Y + 1, -6.5] }; });
  // S17 golden-hour hero with Grand Central and the Chrysler
  mv(T0(17), [-215, 165, 335], [40, 150, 0], [-150, 185, 290], [40, 160, 0], { ease: ease.inOut, push: 0.1, drift: 0.3 });
  // S18 Gus on the roof, orbit kept moving to the end
  fl(T0(18), (t, u) => { const a = lerp(-1.3, 2.1, u), R = lerp(12, 6.5, u); return { pos: [GUS_ROOF[0] + Math.sin(a) * R, GUS_ROOF[1] + lerp(7, 2.2, u), GUS_ROOF[2] + Math.cos(a) * R], look: [GUS_ROOF[0], GUS_ROOF[1] + 1.2, GUS_ROOF[2]] }; });

  // ---------------- visibility checks on the close shots ----------------
  scene.updateMatrixWorld(true);
  const occAll = [...cityMeshes, ...extra, ...gct.meshes, ...chr.meshes, ...earthMeshes];
  const check = (name, a, b, occ = occAll, n = 10) => {
    const saved = camera.position.clone(); let bad = 0;
    for (let k = 0; k <= n; k++) { const t = lerp(a, b, k / n); const s = dir.shots.find((x, i) => x.t0 <= t && (!dir.shots[i + 1] || dir.shots[i + 1].t0 > t));
      let pos, look; if (s.fn) { const t1 = dir.shots[dir.shots.indexOf(s) + 1]?.t0 ?? s.t0 + 6; ({ pos, look } = s.fn(t, clamp((t - s.t0) / (t1 - s.t0)))); } else continue;
      if (!kit.isClear(occ, pos, look, 2)) bad++; }
    camera.position.copy(saved); console.error(`ov: ${name} blocked ${bad}/${n + 1}`);
  };
  check('hook', 0.01, T0(1) - 0.05);
  check('S1 rise', T0(1), T0(2) - 0.05);
  check('S2-3 roof', T0(2), T0(4) - 0.05);
  check('S5 platform', T0(5), T0(5) + D(5) * 0.4, earthMeshes.filter(m => m.position.y < -1));
  check('S10 park', T0(10), T0(11) - 0.05);
  check('S12-13 climb', T0(12), T0(14) - 0.05);
  check('S14 section', T0(14), T0(15) - 0.05, earthMeshes.filter(m => m.position.z > 26 && !(m.position.y > -11 && Math.abs(m.position.x) < 31)));
  check('S15 gus', T0(15), T0(16) - 0.05, [...earthMeshes]);
  check('S16 ledges', T0(16), T0(17) - 0.05);
  // 7/9 street lines to the Grand Central corner (box excluded: it is meant to hide it in S7)
  for (const [nm, p] of [['S7', [-80, 3, 45]], ['S9', [-60, 5, 46.5]]]) console.error(`ov: ${nm} corner line clear of city = ${kit.isClear(occAll.filter(m => !gct.meshes.includes(m)), p, [46, 18, 22], 2)}`);

  // ---------------- punches + sfx ----------------
  dir.punch([T0(2), tHalf, T0(4), tDouble, t220, T0(8), tHundred, t427, T0(12), t19, tWet + 0.1, t324, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let f = 0; f < NF; f += 7) sfx.push({ t: dropT(f) + 0.3, type: 'thud' });
  sfx.push({ t: tCut + 0.6, type: 'thud' }, { t: tWet + 0.1, type: 'thud' });
  [tHalf, regrowT(49) - 0.2, T0(5) + 0.9, t220, T0(7) + 1.6, tHundred - 0.4, t427, T0(13) + 1.0, T0(14) + 0.6, t19, tWet + 1.0, t324, T0(17) + 0.6, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tHundred, type: 'ding' }, { t: T0(11) + 0.3 + D(11) * 0.7, type: 'ding' });

  console.error(`ov: ${bands.length} bands, ${cars.length} cars, city ${cityA.length + cityB.length} blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

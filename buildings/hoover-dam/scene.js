// Hoover Dam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { H, RIM, RW, LAKE, R, hw, thick, off, theta, SPILL, instBoxes, arrow, clock, makeBlock } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 300; scene.fog.far = 760;

  // ---------------- canyon ----------------
  const ROCK = [0xc98a5c, 0x8f4f30, 0xd9a070, 0xa35a36, 0x7a4128, 0xbf7b52];
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 1 });
  const layerTop = y => -6 + 8 * Math.ceil((y + 6) / 8 - 1e-6);
  const faceZ = y => hw(layerTop(Math.max(-5.9, y)));
  const rr = rng(36), rocks = [], chunks = [], rocksP = [], chunksP = [];
  for (let y0 = -6; y0 < RIM; y0 += 8) {
    const top = y0 + 8;
    for (let x = -768; x < 768; x += 24) {
      const nearDam = Math.abs(x + 12 - 20) < 110;
      const inSpill = x + 24 > SPILL.x0 && x < SPILL.x1 && y0 >= 74;
      for (const s of [-1, 1]) {
        const j = nearDam ? 0 : rr() * 7;
        let zin = hw(top) + j;
        if (inSpill) zin = Math.max(zin, SPILL.zOut);
        const depth = top >= RIM ? 230 : 30;
        const c = top >= RIM ? 0xc99566 : ROCK[Math.floor(rr() * ROCK.length)];
        (s > 0 ? rocksP : rocks).push({ p: [x + 12, y0 + 4, s * (zin + depth / 2)], s: [24.2, 8, depth], c });
        // chunks on the ledge of the layer below (terrace texture)
        if (top < RIM && !inSpill) for (let q = 0; q < 2; q++) {
          const w = 2 + rr() * 4;
          (s > 0 ? chunksP : chunks).push({ p: [x + rr() * 24, top + w * 0.3, s * (zin - 2.5 - rr() * 2)], s: [w, w * 0.7, w * 0.8], r: rr() * 3, c: ROCK[Math.floor(rr() * ROCK.length)] });
        }
      }
    }
  }
  const rockMesh = instBoxes(scene, rockMat, rocks), rockMeshP = instBoxes(scene, rockMat, rocksP);
  const chunkMesh = instBoxes(scene, rockMat, chunks, false), chunkMeshP = instBoxes(scene, rockMat, chunksP, false);
  const azRoad = [];
  const plateaus = [-1, 1].map(s => kit.plane(scene, [3000, 1400], 0xd3a774, [0, RIM - 0.25, s * (125 + 700)]));
  kit.plane(scene, [1700, 420], 0xa8704a, [0, -0.3, 250]);                 // canyon floor under the Arizona wall (seen when it is cut away)
  kit.box(scene, [1700, 6, 90], 0x9c7a5a, [0, -6, 0]);                    // riverbed (top at y = 0)

  // water
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 1 });
  const riverPlane = (x0, x1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 76), waterMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, RW, 0); m.receiveShadow = true; scene.add(m); return m; };
  const riverUp = riverPlane(-850, -130), riverMid = riverPlane(-130, 130), riverDown = riverPlane(130, 850);
  // reservoir: strip whose downstream edge follows the dam's upstream face
  const resMat = new THREE.MeshStandardMaterial({ color: 0x3f8ab4, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 1, side: THREE.DoubleSide });
  const NZ = 40, ZW = 89.5, resPos = new Float32Array((NZ + 1) * 2 * 3), resIdx = [];
  for (let i = 0; i < NZ; i++) { const a = i * 2; resIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const resGeo = new THREE.BufferGeometry(); resGeo.setAttribute('position', new THREE.BufferAttribute(resPos, 3)); resGeo.setIndex(resIdx);
  const resNorm = new Float32Array(resPos.length); for (let i = 1; i < resNorm.length; i += 3) resNorm[i] = 1; resGeo.setAttribute('normal', new THREE.BufferAttribute(resNorm, 3));
  const reservoir = new THREE.Mesh(resGeo, resMat); reservoir.receiveShadow = true; scene.add(reservoir);
  let resK = -1;
  const setRes = (k, edgeX = 0) => {
    if (Math.abs(k - resK) < 1e-4 && edgeX === 0) return; resK = k;
    for (let i = 0; i <= NZ; i++) { const z = -ZW + 2 * ZW * i / NZ; resPos.set([-850, 0, z, off(z, k) + edgeX - 0.4, 0, z], i * 6); }
    resGeo.attributes.position.needsUpdate = true; resGeo.computeBoundingSphere();
  };
  setRes(0);

  // foam strips on the river
  const foamMat = kit.mat(0xf4fbff, { roughness: 0.5 });
  const rF = rng(9), foam = [];
  for (let n = 0; n < 300; n++) {
    const m = kit.box(scene, [4 + rF() * 6, 0.12, 0.5 + rF() * 0.8], 0, [0, RW + 0.05, 0], { material: foamMat }); m.castShadow = false;
    foam.push({ m, x0: rF() * 1600, z: (rF() - 0.5) * 46, v: 14 + rF() * 16 });
  }
  // ripples drifting on the reservoir
  const ripMat = kit.mat(0xe6f6ff, { roughness: 0.5 }), ripples = [];
  for (let n = 0; n < 320; n++) { const m = kit.box(scene, [3 + rF() * 6, 0.12, 0.7 + rF() * 0.8], 0, [0, 0, 0], { material: ripMat }); m.castShadow = false; ripples.push({ m, x0: rF() * 420, z: (rF() - 0.5) * 170, v: 4 + rF() * 6 }); }
  // rafts (hook) and debris
  const rafts = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [6, 1.1, 2.8], [0xf2b632, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.3, 0]);
    for (let q = 0; q < 3; q++) kit.person(g, [-1.8 + q * 1.8, 0.6, (q % 2 - 0.5) * 0.9], 0.85);
    rafts.push({ g, x0: -300 + n * 38, z: [-8, 6, -2, 10, -12, 3][n], v: 21 + (n % 3) * 3 });
  }

  // ---------------- the dam: blocks (columns × lifts) ----------------
  const NL = 11, LH = H / NL, BW = 8;
  const liftMats = [], blocks = [];
  const CONC = new THREE.Color(0xe4ddcf), HOT = new THREE.Color(0xff8a3d);
  for (let L = 0; L < NL; L++) liftMats.push(kit.mat(0xe4ddcf, { unique: true, emissive: 0xff4a10, emissiveIntensity: 0 }));
  for (let L = 0; L < NL; L++) {
    const y0 = L * LH, t = thick(y0 + LH / 2), lim = hw(y0 + LH);
    const nC = Math.ceil((lim + BW / 2) / BW);
    for (let c = -nC; c < nC; c++) {
      const zc = (c + 0.5) * BW;
      if (Math.abs(zc) - BW / 2 > lim) continue;
      const m = makeBlock(t, LH, BW, liftMats[L]); m.visible = false; scene.add(m);
      blocks.push({ m, L, c, zc, y0, t, stag: (Math.abs(c) % 2) * 0.55 + ((c + 40) % 3) * 0.2 });
    }
  }
  const NB = blocks.length;
  let taperK = -1;
  const poseBlocks = (k, sx = 1) => {
    if (Math.abs(k - taperK) > 1e-4) { blocks.forEach(b => b.m.userData.taper(k)); taperK = k; }
    blocks.forEach(b => {
      const th = theta(b.zc, k), nx = Math.cos(th), nz = -Math.sin(th);
      const half = b.t * sx / 2;
      b.m.position.set(off(b.zc, k) + nx * half, b.y0 + LH / 2, b.zc + nz * half);
      b.m.rotation.set(0, th, 0); b.m.scale.set(sx, 1, 1);
    });
  };
  poseBlocks(1);

  // thin naive wall
  const thinMat = kit.mat(0xe4ddcf, { unique: true });
  const thin = kit.box(scene, [3.5, H, 2 * hw(H) + 6], 0, [1.75, 0, 0], { material: thinMat });
  const cracks = new THREE.Group(); scene.add(cracks);
  const crackMat = kit.mat(0x2a2522);
  const rC = rng(4);
  for (let n = 0; n < 7; n++) {
    let p = [0, 20 + rC() * 70, (rC() - 0.5) * 100];
    for (let q = 0; q < 4; q++) {
      const np = [0, p[1] + (rC() - 0.5) * 22, p[2] + (rC() - 0.5) * 22];
      for (const x of [-0.25, 3.75]) kit.rod(cracks, [x, p[1], p[2]], [x, np[1], np[2]], 0.45, 0, { material: crackMat });
      p = np;
    }
  }
  // ghost wall for the hook
  const ghostMat = kit.mat(0xffb347, { unique: true, transparent: true, opacity: 0.4, emissive: 0xff8a2b, emissiveIntensity: 0.4 });
  const ghost = kit.box(scene, [3, H, 2 * hw(H)], 0, [0, 0, 0], { material: ghostMat }); ghost.castShadow = false;

  // pressure arrows (S3)
  const redMat = kit.mat(0xff3b2a, { unique: true, emissive: 0xff2a10, emissiveIntensity: 0.5 });
  const pArrows = [];
  const LV1 = 80;
  for (const y of [70, 52, 34, 16]) for (const z of [-30, 0, 30]) {
    const len = (LV1 - y) * 0.5 + 3;
    pArrows.push({ g: arrow(scene, [-1.2 - len, y, z], [-1.2, y, z], 0.9, redMat), y });
  }
  // abutment arrows (S6): along the arch into the rock, plus the lake pushing on the face
  const yelMat = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const blueMat = kit.mat(0x2f8cff, { unique: true, emissive: 0x1f6fff, emissiveIntensity: 0.5 });
  const abArrows = [], lakeArrows = [];
  for (const s of [-1, 1]) for (const y of [H + 4, 70]) {
    const z0 = s * (hw(y) - 30), z1 = s * (hw(y) + 6), x0 = off(z0, 1) + 3, x1 = off(z1, 1) + 3;
    abArrows.push(arrow(scene, [x0, y, z0], [x1, y, z1], 2.2, yelMat));
  }
  for (const z of [-50, -25, 0, 25, 50]) lakeArrows.push(arrow(scene, [-34, LV1 + 4, z], [off(z, 1) - 2, LV1 + 4, z], 2, blueMat));

  // ---------------- river diversion (S8) ----------------
  const tunMat = kit.mat(0x2fb8ff, { unique: true, emissive: 0x1a8fff, emissiveIntensity: 0.8 });
  const tunnels = [], tunPaths = [];
  for (const s of [-1, 1]) for (const d of [14, 30]) {
    const zt = s * (32 + d), pts = [V3(-215, 8, s * 18), V3(-150, 8, zt), V3(150, 8, zt), V3(215, 8, s * 18)];
    const g = new THREE.Group(); scene.add(g);
    for (let i = 0; i < 3; i++) g.add(kit.rod(g, pts[i].toArray(), pts[i + 1].toArray(), 4.3, 0, { material: tunMat }));
    tunnels.push(g); tunPaths.push(pts);
  }
  const flowMat = kit.mat(0xffffff, { unique: true, emissive: 0xbfe8ff, emissiveIntensity: 1 });
  const flowBits = [];
  tunPaths.forEach((pts, n) => { for (let q = 0; q < 14; q++) flowBits.push({ m: kit.box(scene, [5, 2.2, 2.2], 0, [0, 0, 0], { material: flowMat, center: true }), pts, u0: q / 14 + n * 0.03 }); });
  const segLen = pts => [0, 1, 2].map(i => pts[i].distanceTo(pts[i + 1]));
  const along = (pts, u) => { const L = segLen(pts), tot = L[0] + L[1] + L[2]; let d = u * tot; for (let i = 0; i < 3; i++) { if (d <= L[i]) return pts[i].clone().lerp(pts[i + 1], d / L[i]); d -= L[i]; } return pts[3].clone(); };
  const cofMat = kit.mat(0xb08a62);
  const cofUp = kit.box(scene, [22, 50, 2 * hw(50) + 30], 0, [-140, 0, 0], { material: cofMat });
  const cofDn = kit.box(scene, [22, 33, 2 * hw(33) + 30], 0, [140, 0, 0], { material: cofMat });

  // ---------------- loose rock + high scalers (S9-S11) ----------------
  const fall = [], rRk = rng(21);
  for (let n = 0; n < 34; n++) {
    const m = kit.box(scene, [1.6 + rRk() * 2.2, 1.4 + rRk() * 1.8, 1.6 + rRk() * 2], ROCK[n % ROCK.length], [0, 0, 0], { center: true });
    fall.push({ m, x: -5 + rRk() * 70, y0: 70 + rRk() * 45, ph: rRk() * 3, per: 2.2 + rRk() * 1.4, spin: rRk() * 6 });
  }
  const scalers = [], ropeMat = kit.mat(0xf2e6c8);
  for (let n = 0; n < 7; n++) {
    const p = kit.person(scene, [0, 0, 0], 2.1);
    const ham = kit.box(p, [0.18, 0.9, 0.18], 0x333333, [0.35, 0.4, -0.3]); ham.rotation.x = 0.8;
    const rope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.09, 0, { material: ropeMat });
    scalers.push({ p, rope, x: 4 + n * 8.5, y: 84 + ((n * 7) % 5) * 5.2, ph: n * 1.3 });
  }
  const crew = kit.crowd(scene, 70, [-70, -20, 110, 20], 0, 5);

  // ---------------- Boulder City (S12) ----------------
  const TC = { x: 250, z: -330 };
  const town = new THREE.Group(); town.position.set(TC.x, RIM, TC.z); scene.add(town);
  kit.box(town, [130, 0.2, 6], 0x4b4b4b, [0, 0, 0]); kit.box(town, [6, 0.2, 110], 0x4b4b4b, [0, 0, 0]);
  const houses = [], rH = rng(31);
  for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
    if (i === 0 || j === 0) continue;
    const g = new THREE.Group(); g.position.set(i * 13, 0, j * 14); town.add(g);
    const col = [0xf4ead8, 0xe8d6b8, 0xf0dcc4, 0xdfe6ea][Math.floor(rH() * 4)];
    kit.box(g, [8, 4, 7], col, [0, 0, 0]);
    const roof = kit.box(g, [6.2, 6.2, 7.4], 0x9b4f3a, [0, 4 - 3.1, 0]); roof.rotation.z = Math.PI / 4; roof.scale.set(0.82, 0.82, 1); roof.position.y = 4;
    if (rH() < 0.5) kit.tree(g, [5.5, 0, 3], 1.1);
    houses.push({ g, d: Math.hypot(i, j) + rH() * 0.6 });
  }
  const tower = new THREE.Group(); tower.position.set(-50, 0, -40); town.add(tower);
  for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) kit.box(tower, [0.6, 16, 0.6], 0x8e959c, [a, 0, b]);
  kit.box(tower, [7, 6, 7], 0xd9d4cb, [0, 16, 0]);
  const townPeople = kit.crowd(town, 50, [-55, -40, 55, 40], 0, 12);
  const townTrucks = [];
  for (let n = 0; n < 6; n++) { const c = kit.car(town, [0, 0.1, 0], P.cars[n % P.cars.length], 0); c.scale.setScalar(1.3); townTrucks.push({ c, u0: n / 6, lane: n % 2 }); }
  // rim roads with trucks hauling to the dam
  const rimTrucks = [];
  for (const s of [-1, 1]) {
    const road = kit.box(scene, [1000, 0.2, 8], 0x55524d, [0, RIM, s * 135]); if (s > 0) azRoad.push(road);
    for (let n = 0; n < 7; n++) { const c = kit.car(scene, [0, RIM + 0.2, 0], P.cars[(n + 2) % P.cars.length], 0); c.scale.setScalar(1.5); rimTrucks.push({ c, s, x0: n * 140, v: s * (12 + n % 3 * 3) }); }
  }

  // ---------------- construction: heat, cableway, pipes ----------------
  const heat = [], rHt = rng(77), heatMat = kit.mat(0xffc37a, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 1, transparent: true, opacity: 0.85 });
  for (let n = 0; n < 60; n++) heat.push({ m: kit.box(scene, [1.6, 1.6, 1.6], 0, [0, 0, 0], { material: heatMat, center: true }), z: (rHt() - 0.5) * 170, x: rHt() * 40, ph: rHt() * 3, sp: 6 + rHt() * 6 });
  heat.forEach(h => (h.m.castShadow = false));
  const cableway = new THREE.Group(); scene.add(cableway);
  for (const x of [55, 18]) {
    kit.rod(cableway, [x, RIM + 30, -190], [x, RIM + 30, 190], 0.35, 0x333333);
    for (const s of [-1, 1]) { kit.box(cableway, [3, 32, 3], P.crane, [x, RIM, s * 190]); }
  }
  const bucket = new THREE.Group(); cableway.add(bucket);
  kit.box(bucket, [5, 5, 5], 0x6b6f75, [0, -2.5, 0]);
  const bucketRope = kit.rod(cableway, [0, 0, 0], [0, 1, 0], 0.12, 0x333333);
  const pipeMat = kit.mat(0x37b6ff, { unique: true, emissive: 0x1a8fff, emissiveIntensity: 0.9 });
  const pipes = [];
  poseBlocks(1); scene.updateMatrixWorld(true);
  blocks.forEach(b => {
    const th = theta(b.zc, 1), n = V3(Math.cos(th), 0, -Math.sin(th)), tg = V3(Math.sin(th), 0, Math.cos(th));
    const F = V3(off(b.zc, 1), b.y0 + LH / 2, b.zc);
    for (const fr of [0.3, 0.7]) {
      const d = b.t * fr, w = BW * Math.max(0.25, 1 - d / R) * 0.5;
      for (const dy of [-LH * 0.22, LH * 0.22]) {
        const c = F.clone().addScaledVector(n, d).setY(F.y + dy);
        const A = c.clone().addScaledVector(tg, -w), B = c.clone().addScaledVector(tg, w);
        const rod = kit.rod(scene, A.toArray(), B.toArray(), 0.55, 0, { material: pipeMat }); rod.visible = false;
        pipes.push({ rod, L: b.L });
      }
    }
  });

  // ---------------- finished site: towers, clocks, spillways, powerhouse, road, bridge ----------------
  const towerMat = kit.mat(0xe9e2d4);
  const towers = new THREE.Group(); scene.add(towers);
  const towerPos = [[-50, -48], [-50, 48], [-95, -70], [-95, 70]];
  for (const [x, z] of towerPos) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 7, H + 10, 16), towerMat); cyl.position.set(x, (H + 10) / 2, z); cyl.castShadow = cyl.receiveShadow = true; towers.add(cyl);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; kit.box(towers, [1.4, 22, 1.4], 0xd8cfbe, [x + Math.cos(a) * 6.6, H - 12, z + Math.sin(a) * 6.6]); }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(5, 6.8, 3, 16), kit.mat(0xcfc6b4)); cap.position.set(x, H + 11.5, z); cap.castShadow = true; towers.add(cap);
  }
  const clkNV = clock(towers, kit, [-50 - 6.9, H + 2, -48], 4.6), clkAZ = clock(towers, kit, [-50 - 6.9, H + 2, 48], 4.6);
  const buoys = [];
  for (let z = -84; z <= 84; z += 7) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8), kit.mat(0xff7a2a)); b.position.set(-185, LAKE, z); b.castShadow = true; scene.add(b); buoys.push(b); }
  const boom = kit.rod(scene, [-185, LAKE + 0.2, -84], [-185, LAKE + 0.2, 84], 0.25, 0x333333);

  // spillways in both rims
  const spill = new THREE.Group(); scene.add(spill);
  const spillWater = [];
  const sx0 = SPILL.x0, sx1 = SPILL.x1, sL = sx1 - sx0, sxc = (sx0 + sx1) / 2;
  const gates = [];
  for (const s of [-1, 1]) {
    kit.box(spill, [sL, 4, SPILL.zOut - 72], 0xd9d4cb, [sxc, SPILL.floor - 4, s * (72 + SPILL.zOut) / 2]);       // floor
    kit.box(spill, [sL, 96 - 74, 91 - 72], 0xb8734a, [sxc, 74, s * (72 + 91) / 2]);                               // rock under the weir
    kit.box(spill, [sL, 4, 4], 0xd9d4cb, [sxc, 96, s * 89]);                                                    // weir crest
    kit.box(spill, [4, RIM - 74, SPILL.zOut - 88], 0xb8734a, [sx0 - 2, 74, s * (88 + SPILL.zOut) / 2]);             // end wall
    kit.box(spill, [sL, RIM - SPILL.floor, 2], 0xe4ddcf, [sxc, SPILL.floor, s * (SPILL.zOut - 0.5)]);                 // concrete lining
    for (let x = sx0 + 4; x < sx1; x += 9) kit.box(spill, [1.6, RIM - SPILL.floor, 1.8], 0xc9c1b1, [x, SPILL.floor, s * (SPILL.zOut - 1.6)]);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.3, 20), kit.mat(0x1c1c1c)); shaft.position.set(sx1 - 6, SPILL.floor + 0.05, s * 104); spill.add(shaft);
    for (let x = sx0 + 6; x < sx1; x += 18.5) gates.push(kit.box(spill, [17, 4, 2.4], 0x8e959c, [x + 8, 100, s * 90.5]));
    // water (only in the finale)
    const sheet = kit.box(spill, [sL - 10, 22, 0.8], 0, [sxc, SPILL.floor, s * 92.4], { material: kit.mat(0xbfe6ff, { unique: true, transparent: true, opacity: 0.75, emissive: 0x9ad7ff, emissiveIntensity: 0.25 }) });
    const chan = kit.box(spill, [sL - 6, 1.6, SPILL.zOut - 93], 0, [sxc - 3, SPILL.floor, s * (93 + SPILL.zOut) / 2], { material: waterMat });
    spillWater.push(sheet, chan);
  }
  const spillFoam = [], rSp = rng(55);
  for (let n = 0; n < 180; n++) {
    const s = n % 2 ? 1 : -1, kind = n % 3;   // 0,1 = channel flow, 2 = falling sheet
    spillFoam.push({ m: kit.box(spill, kind === 2 ? [3, 4, 0.6] : [7, 0.4, 1.2], 0, [0, 0, 0], { material: foamMat, center: true }), s, kind, u0: rSp(), z: 95 + rSp() * 19, x: sx0 + 6 + rSp() * (sL - 12) });
  }
  spillFoam.forEach(f => (f.m.castShadow = false));
  // powerhouse at the toe
  const power = new THREE.Group(); scene.add(power);
  for (const s of [-1, 1]) {
    kit.box(power, [50, 26, 12], 0xe4ddcf, [128, 0, s * 29]);
    for (let x = 108; x < 150; x += 7) kit.box(power, [3.2, 16, 12.3], 0xc9c1b1, [x, 4, s * 29]);
    for (let x = 110; x < 150; x += 12) kit.box(power, [1.2, 10, 1.2], 0x8e959c, [x, 26, s * 29]);
  }
  // crest road cars
  const crestCars = [];
  for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, H, 0], P.cars[n % P.cars.length], 0); crestCars.push({ c, u0: n / 10, lane: n % 2 }); }
  const crestRail = new THREE.Group(); scene.add(crestRail);
  for (let z = -hw(H) + 2; z < hw(H) - 2; z += 6) for (const dx of [0.4, 7.2]) {
    const za = z, zb = z + 6; kit.rod(crestRail, [off(za, 1) + dx, H + 0.6, za], [off(zb, 1) + dx, H + 0.6, zb], 0.35, 0xf4f1ea);
  }
  // the bypass bridge downstream (context)
  const bridge = new THREE.Group(); scene.add(bridge);
  const BX = 420, BY = RIM + 8, aw = hw(55);
  for (let i = 0; i < 24; i++) {
    const za = -aw + 2 * aw * i / 24, zb = -aw + 2 * aw * (i + 1) / 24, ya = 55 + (BY - 6 - 55) * (1 - (za / aw) ** 2), yb = 55 + (BY - 6 - 55) * (1 - (zb / aw) ** 2);
    for (const dx of [-4, 4]) kit.rod(bridge, [BX + dx, ya, za], [BX + dx, yb, zb], 1.8, 0xe9e2d4, { shadow: true });
  }
  kit.box(bridge, [16, 2.2, 2 * hw(RIM) + 40], 0xe9e2d4, [BX, BY, 0]);
  for (let z = -aw + 8; z <= aw - 8; z += 14) { const ya = 55 + (BY - 6 - 55) * (1 - (z / aw) ** 2); if (BY - ya > 3) for (const dx of [-4, 4]) kit.box(bridge, [1.6, BY - ya, 1.6], 0xd9d4cb, [BX + dx, ya, z]); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.4); gus.visible = false;

  // ---------------- labels ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const lbl726 = L('726 FT', [0, H + 12, 0], 14);
  const lblP = L('45,000 LB / FT²', [-22, 26, 0], 7, { color: '#ffd6cf' });
  const lbl45 = L('45 FT', [4, H + 12, 0], 14);
  const lbl660 = L('660 FT', [50, 16, 0], 14);
  const lblTun = L('4 TUNNELS · 56 FT', [0, 52, 0], 15);
  const lblHS = L('HIGH SCALERS', [28, 97, faceZ(97) - 12], 2.6);
  const lblTown = L('BOULDER CITY', [TC.x, RIM + 36, TC.z], 13);
  const lbl125 = L('125 YEARS TO COOL', [40, H + 24, 0], 12, { color: '#ffd09a' });
  const lbl215 = L('≈ 215 BLOCKS', [40, H + 28, 0], 13);
  const lbl582 = L('582 MILES OF PIPE', [40, H + 18, 0], 9, { color: '#bfe8ff' });
  const lblNV = L('NEVADA', [-50, H + 22, -48], 6);
  const lblAZ = L('ARIZONA', [-50, H + 36, 48], 6);
  const lblSp = L('200,000 FT³/S EACH', [-95, 104, -96], 7);
  const title = L('HOOVER DAM', [0, H + 52, 0], 26);
  const sub = L('Black Canyon · 1936', [0, H + 18, 0], 12);
  const bubWhich = kit.bubble(scene, 'Which one?!', [-185, LAKE + 4.6, 0.6], 2.1); bubWhich.visible = false;
  const bubLate = kit.bubble(scene, 'Late again…', [-185, LAKE + 4.6, 0.6], 2.1); bubLate.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); bubNext.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  const atAfter = (re, t0) => (W.find(w => w.s >= t0 && re.test(w.w)) || {}).s;
  const tW = (re, i, dflt) => atAfter(re, T0(i) - 0.05) ?? (T0(i) + dflt);
  const w726 = tW(/726/, 0, 2.5), w45k = tW(/^45/, 3, 2.5), w45 = tW(/^45/, 4, 1.8), w660 = tW(/660/, 4, 3.5), w56 = tW(/^56/, 8, 2.5);
  const w125 = tW(/125/, 14, 3), w215 = tW(/215/, 15, 1.5), w582 = tW(/582/, 16, 1), w200 = tW(/^200/, 18, 2.6);

  // ---------------- timeline ----------------
  on(t => {
    const fin = t >= T0(17);
    focusSun(t >= T0(12) && t < T0(13) ? TC.x : 0, t >= T0(12) && t < T0(13) ? TC.z : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // river + foam + rafts
    const drained = t >= T0(8) + 2.2 && t < T0(17);
    const drain = t >= T0(8) && t < T0(17) ? prog(t, T0(8) + 1.2, 1.2) : 0;
    riverMid.visible = drain < 0.98; riverMid.position.y = RW - 3.6 * drain;
    foam.forEach(f => {
      const x = -800 + ((f.x0 + f.v * t) % 1600 + 1600) % 1600;
      f.m.position.set(x, RW + 0.05, f.z);
      f.m.visible = !(drained && Math.abs(x) < 140);
    });
    rafts.forEach(r => {
      const x = r.x0 + r.v * t; r.g.position.set(x, RW + Math.sin(t * 3 + r.z) * 0.25, r.z + Math.sin(t * 1.3 + r.x0) * 2);
      r.g.rotation.z = Math.sin(t * 2.6 + r.z) * 0.06;
      r.g.visible = (t < T0(1) || (t >= T0(7) && t < T0(8))) && x < 480;
    });
    if (t >= T0(7) && t < T0(8)) rafts.forEach((r, n) => { const x = -120 + n * 32 + (t - T0(7)) * r.v; r.g.position.x = x; r.g.visible = true; });

    // reservoir
    let lvl = -1, resKk = 0;
    if (t >= T0(1) && t < T0(7)) lvl = lerp(RW - 1, LV1, prog(t, T0(1) + 0.4, 2.2, ease.out));
    if (fin) lvl = LAKE + (t >= T0(18) && t < T0(19) ? 1.2 : 0);
    reservoir.visible = lvl > 0; reservoir.position.y = lvl;
    ripples.forEach(r => { const x = -430 + ((r.x0 + r.v * t) % 420); r.m.position.set(x, lvl + 0.08, r.z); r.m.visible = lvl > 0 && x < off(r.z, resKk) - 3 && !(fin && Math.hypot(x + 185, r.z) < 3); });
    const curve = t >= T0(17) ? 1 : (t >= T0(13) && t < T0(17)) ? 1 : prog(t, T0(5) + 0.15, D(5) + 2.2, ease.inOut);
    resKk = t >= T0(5) ? curve : 0;
    setRes(resKk, t < T0(4) ? 0 : 0);
    resMat.opacity = t >= T0(3) && t < T0(4) ? 1 - 0.55 * prog(t, T0(3), 0.5) : 1;
    resMat.depthWrite = resMat.opacity > 0.9;

    // ghost + 726 (hook)
    ghost.visible = t >= w726 - 0.8 && t < T0(1); ghost.scale.y = Math.max(0.01, prog(t, w726 - 0.8, 0.9, ease.out)); ghost.position.y = H / 2 * ghost.scale.y;
    ghostMat.opacity = 0.35 + 0.15 * Math.sin(t * 8);
    showLbl(lbl726, t, w726, T0(1));

    // thin wall S1-S3
    const thinOn = t >= T0(1) && t < T0(4) + 0.3;
    thin.visible = thinOn; thin.scale.y = Math.max(0.01, prog(t, T0(1) + 0.1, 1.4, ease.out)); thin.position.y = H / 2 * thin.scale.y;
    const wob = t >= T0(2) && t < T0(4) ? Math.sin((t - T0(2)) * 18) * 0.012 * (1 - 0.6 * prog(t, T0(3), 2)) : 0;
    thin.rotation.z = wob; thin.position.x = 1.75 + wob * 60;
    cracks.visible = t >= T0(2) + 0.15 && t < T0(4) + 0.3;
    cracks.children.forEach((c, n) => (c.visible = cracks.visible && t > T0(2) + 0.15 + (n % 8) * 0.07));
    cracks.rotation.z = wob; cracks.position.x = wob * 60;
    pArrows.forEach((a, n) => { const on = t >= T0(3) && t < T0(4); a.g.visible = on; if (on) a.g.userData.setK(prog(t, T0(3) + 0.25 + (3 - Math.floor(n / 3)) * 0.0 + Math.floor(n / 3) * 0.35, 0.6, ease.out) * (1 + 0.06 * Math.sin(t * 10 + n))); });
    showLbl(lblP, t, w45k, T0(4));

    // dam blocks
    const sxW = prog(t, T0(4) + 0.15, 1.6, ease.inOut);
    if (t >= T0(4) && t < T0(7)) {
      poseBlocks(t < T0(5) ? 0 : curve, lerp(3.5 / 50, 1, sxW));
      blocks.forEach(b => { b.m.visible = true; b.m.scale.y = 1; });
    } else if (t >= T0(13)) {
      poseBlocks(1);
      blocks.forEach(b => {
        if (t < T0(15)) {                                   // one monolithic pour, rising
          const lv = prog(t, T0(13) + 0.1, D(13) + 1.6, ease.inOut) * NL;
          b.m.visible = b.L < lv; b.m.scale.y = clamp(lv - b.L, 0.02, 1); b.m.position.y = b.y0 + LH * b.m.scale.y / 2;
        } else if (t < T0(17)) {                            // block by block, lift by lift
          const ta = T0(15) + 0.25 + (b.L + b.stag) * (D(15) - 0.6) / (NL + 1);
          const k = prog(t, ta, 0.35, ease.out);
          b.m.visible = k > 0.01; b.m.scale.y = Math.max(0.02, k); b.m.position.y = b.y0 + LH * b.m.scale.y / 2;
        } else { b.m.visible = true; b.m.scale.y = 1; }
      });
    } else blocks.forEach(b => (b.m.visible = false));
    // block colours: hot in S13-S15, cooling in S16
    liftMats.forEach((m, Li) => {
      let hot = 0;
      if (t >= T0(13) && t < T0(15)) hot = 1;
      else if (t >= T0(15) && t < T0(16)) hot = 0.85;
      else if (t >= T0(16) && t < T0(17)) hot = 0.85 * (1 - prog(t, T0(16) + 0.6 + Li * 0.22, 1.2));
      m.color.copy(CONC).lerp(HOT, hot);
      m.emissiveIntensity = t >= T0(13) && t < T0(15) ? 0.45 + 0.25 * Math.sin(t * 6 + Li) : hot * 0.35;
      const xr = t >= T0(16) && t < T0(17) ? prog(t, T0(16), 0.4) * (1 - prog(t, T1(16) - 0.1, 0.25)) : 0;
      if (m.transparent !== xr > 0) { m.transparent = xr > 0; m.needsUpdate = true; } m.opacity = 1 - 0.68 * xr; m.depthWrite = xr < 0.5;
    });
    pipes.forEach((p, n) => { const on = t >= T0(16) && t < T0(17); const k = on ? prog(t, T0(16) + 0.3 + p.L * 0.12, 0.6, ease.out) : 0; kit.growRod(p.rod, k); });
    pipeMat.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 7);
    heat.forEach(h => {
      const on = t >= T0(13) + 0.4 && t < T0(15) + 0.4; h.m.visible = on; if (!on) return;
      const u = ((t * 0.5 + h.ph) % 1);
      h.m.position.set(h.x + off(h.z, 1), H * 0.5 + u * 75, h.z); h.m.scale.setScalar(1.6 * (1 - u) + 0.2); h.m.rotation.set(t + h.ph, t * 1.3, 0);
    });
    showLbl(lbl45, t, w45, T0(5)); showLbl(lbl660, t, w660, T0(5));
    abArrows.forEach((a, n) => { const on = t >= T0(6) + 0.6 && t < T0(7); a.visible = on; if (on) a.userData.setK(prog(t, T0(6) + 0.6 + (n % 2) * 0.25, 0.7, ease.out)); });
    lakeArrows.forEach((a, n) => { const on = t >= T0(6) && t < T0(7); a.visible = on; if (on) { a.userData.setK(prog(t, T0(6) + n * 0.08, 0.6, ease.out)); a.position.x = -34 + Math.sin(t * 6 + n) * 0.8; } });

    // diversion S8
    const xr = t >= T0(8) && t < T0(9) ? prog(t, T0(8), 0.5) * (1 - prog(t, T1(8) - 0.15, 0.25)) : 0;
    const cut = t >= T0(4) && t < T0(5);
    rockMeshP.visible = chunkMeshP.visible = plateaus[1].visible = !cut; spill.visible = !cut; azRoad.forEach(r => (r.visible = !cut)); rimTrucks.forEach(r => { if (r.s > 0) r.c.visible = !cut; });
    rockMat.opacity = 1 - 0.72 * xr; rockMat.depthWrite = xr < 0.4; if (rockMat.transparent !== xr > 0) { rockMat.transparent = xr > 0; rockMat.needsUpdate = true; }
    const tunOn = t >= T0(8) && t < T0(9);
    tunnels.forEach((g, n) => { g.visible = tunOn; g.children.forEach(r => kit.growRod(r, tunOn ? prog(t, T0(8) + 0.4 + n * 0.25, 0.9, ease.out) : 0)); });
    flowBits.forEach(f => { f.m.visible = tunOn && t > T0(8) + 1.5; if (f.m.visible) { const u = (f.u0 + (t - T0(8)) * 0.35) % 1; f.m.position.copy(along(f.pts, u)); f.m.lookAt(along(f.pts, Math.min(1, u + 0.01))); f.m.rotateY(Math.PI / 2); } });
    tunMat.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 5);
    const cof = t >= T0(8) && t < T0(17) ? prog(t, T0(8) + 0.9, 0.9, ease.out) : 0;
    cofUp.visible = cofDn.visible = cof > 0.01; cofUp.scale.y = cofDn.scale.y = Math.max(0.01, cof); cofUp.position.y = 25 * cofUp.scale.y; cofDn.position.y = 16.5 * cofDn.scale.y;
    showLbl(lblTun, t, w56 - 0.3, T0(9));

    // loose rock S9-S11
    fall.forEach(f => {
      const on = t >= T0(9) && t < T0(12); f.m.visible = on; if (!on) return;
      const tt = ((t - T0(9) + f.ph) % f.per), y = Math.max(1, f.y0 - 0.5 * 30 * tt * tt);
      const sc = t >= T0(11) ? scalers[Math.floor(f.ph * 2.3) % scalers.length] : null;
      const x = sc ? sc.x + (f.ph - 1.5) * 2 : f.x;
      const y0 = sc ? sc.y : f.y0, yy = Math.max(1, y0 - 0.5 * 30 * tt * tt);
      f.m.position.set(x, sc ? yy : y, faceZ(sc ? yy : y) - 1.8); f.m.rotation.set(tt * f.spin, tt * 2, 0);
    });
    scalers.forEach((s, n) => {
      const on = t >= T0(10) && t < T0(12); s.p.visible = s.rope.visible = on; if (!on) return;
      const drop = prog(t, T0(10) + n * 0.08, 1.2, ease.out), y = lerp(RIM + 1, s.y, drop);
      const x = s.x + Math.sin(t * 2.2 + s.ph) * 1.6, z = faceZ(y + 1) - 1.1;
      s.p.position.set(x, y, z); s.p.rotation.set(-0.35, 0, Math.sin(t * 2.2 + s.ph) * 0.15);
      const top = V3(s.x, RIM + 0.3, faceZ(RIM - 1) - 0.4), bot = V3(x, y + 1.6, z);
      s.rope.position.copy(top); s.rope.quaternion.setFromUnitVectors(V3(0, 1, 0), bot.clone().sub(top).normalize()); s.rope.scale.y = top.distanceTo(bot);
    });
    showLbl(lblHS, t, T0(11) + 0.3, T0(11) + 1.9);
    crew.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(17); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -70 + ((x0 + 70 + t * (1.5 + (n % 4) * 0.4)) % 180); });

    // Boulder City S12
    houses.forEach(h => { const ta = T0(12) + 0.2 + h.d * 0.32; const k = t < T0(12) ? 1 : prog(t, ta, 0.45, ease.back); kit.popScale(h.g, k); });
    townPeople.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -55 + ((x0 + 55 + t * (1.4 + (n % 5) * 0.3)) % 110); });
    townTrucks.forEach(tr => { const u = (tr.u0 + t * 0.07) % 1; tr.c.position.set(lerp(-75, 75, u), 0.1, tr.lane ? 1.6 : -1.6); tr.c.rotation.y = 0; });
    rimTrucks.forEach(r => { const x = -500 + ((r.x0 + r.v * t) % 1000 + 1000) % 1000; r.c.position.set(x, RIM + 0.2, r.s * 135 + (r.v > 0 ? 2 : -2)); r.c.rotation.y = r.v > 0 ? 0 : Math.PI; });
    showLbl(lblTown, t, T0(12) + 0.5, T0(13));

    // cableway S13-S16
    cableway.visible = t >= T0(13) && t < T0(17);
    if (cableway.visible) {
      const u = (t - T0(13)) * 0.22 % 1, z = lerp(-80, 80, Math.abs(u * 2 - 1)), drop = 25 + 20 * Math.abs(Math.sin(t * 1.3));
      bucket.position.set(55, RIM + 30 - drop, z); bucketRope.position.set(55, RIM + 30 - drop, z); bucketRope.scale.y = drop;
    }
    showLbl(lbl125, t, w125, T0(15));
    showLbl(lbl215, t, w215, T0(16));
    showLbl(lbl582, t, w582, T0(17));

    // finished-site furniture
    towers.visible = fin; power.visible = fin; bridge.visible = fin; crestRail.visible = fin;
    buoys.forEach(b => { b.visible = fin; b.position.y = LAKE + Math.sin(t * 2 + b.position.z) * 0.15; }); boom.visible = fin;
    crestCars.forEach(cc => {
      cc.c.visible = fin; if (!fin) return;
      const span = hw(H) - 6, u = (cc.u0 + t * 0.06 * (cc.lane ? 1 : -1) + 10) % 1, z = lerp(-span, span, u);
      const th = theta(z, 1), dx = cc.lane ? 2.4 : 5.0;
      cc.c.position.set(off(z, 1) + Math.cos(th) * dx, H, z - Math.sin(th) * dx); cc.c.rotation.y = th - Math.PI / 2 + (cc.lane ? 0 : Math.PI);
    });
    // clocks: Nevada 3:00, Arizona 4:00 (hands whirl in as Gus arrives)
    const spin = 1 - prog(t, T0(17) + 0.3, 2.2, ease.out);
    clkNV.set(3 + spin * 7, spin * 400); clkAZ.set(4 + spin * 9, spin * 520);
    showLbl(lblNV, t, T0(17) + 1.9, T0(17) + 4.0); showLbl(lblAZ, t, T0(17) + 2.3, T0(17) + 4.0);

    // spillways S18
    const spOn = t >= T0(18) && t < T0(19);
    gates.forEach(g => { g.scale.y = spOn ? Math.max(0.05, 1 - prog(t, T0(18) + 0.1, 0.8)) : 1; g.position.y = 100; });
    const flow = spOn ? prog(t, T0(18) + 0.5, 0.8, ease.out) : 0;
    spillWater.forEach((m, n) => { m.visible = flow > 0.01; if (n % 2 === 0) { m.scale.y = Math.max(0.01, flow); m.position.y = 100 - 11 * flow; } else m.scale.y = Math.max(0.01, flow); });
    spillFoam.forEach(f => {
      f.m.visible = flow > 0.3; if (!f.m.visible) return;
      if (f.kind === 2) { const u = (f.u0 + t * 1.4) % 1; f.m.position.set(f.x, 101 - u * 22, f.s * 93.2); }
      else { const u = (f.u0 + t * 0.9) % 1; f.m.position.set(lerp(sx0 + 6, sx1 - 10, u), SPILL.floor + 1.7, f.s * f.z); }
    });
    showLbl(lblSp, t, w200, T0(19));

    // Gus: gag (S17), on the tower (S20)
    let gusOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true; const k = prog(t, T0(17), 1.5, ease.out);
      gus.position.set(lerp(-150, -185.2, k), LAKE + 1.1 + lerp(26, 0, k), lerp(-30, 0, k));
      gus.userData.flap(t, k < 0.98);
      const look = t > T0(17) + 1.7 ? Math.sign(Math.sin((t - T0(17) - 1.7) * 3.2)) * 0.95 : 0;
      gus.rotation.y = k < 0.98 ? Math.PI * 1.15 : Math.PI + look;
    } else if (t >= T0(19) + 0.4) {
      gusOn = true; const k = prog(t, T0(19) + 0.4, 1.6, ease.out), tp = towerPos[0];
      gus.position.set(tp[0] + lerp(-40, 0, k), H + 13 + lerp(30, 0, k), tp[1] + lerp(30, 0, k));
      gus.rotation.y = Math.PI + Math.sin(t * 2.5) * 0.35 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    vis(bubWhich, t, T0(17) + 1.8, T0(17) + 4.0); if (bubWhich.visible) pop(bubWhich, t, T0(17) + 1.8);
    vis(bubLate, t, T0(17) + 4.0, T0(18)); if (bubLate.visible) pop(bubLate, t, T0(17) + 4.0);
    const tp = towerPos[0]; bubNext.position.set(tp[0] + 1, H + 17.5, tp[1] + 0.5);
    vis(bubNext, t, T0(20) + 0.5, 1e9); if (bubNext.visible) pop(bubNext, t, T0(20) + 0.5);

    // titles
    showLbl(title, t, T0(19) + 0.6, T0(20)); showLbl(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.2, drift: 0.3 });
  dir.add({ t0: 0, from: { pos: [-470, 6, -23], look: [-400, 6, -14] }, to: { pos: [-140, 15, 6], look: [0, 64, 0] }, ease: ease.linear, push: 0, drift: 0 })         // S0 hook: skim the river past the wall, tilt up to the ghost dam
    .add({ t0: T0(1), from: { pos: [250, 185, 110], look: [-20, 40, 0] }, to: { pos: [170, 150, -70], look: [-25, 45, 0] } })                                           // S1 wall rises
    .add({ t0: T0(2), from: { pos: [-50, 92, -72], look: [0, 82, 0] }, to: { pos: [-90, 88, 62], look: [-6, 45, 0] } })                                                 // S2-3 cracks, pressure
    .add({ t0: T0(4), from: { pos: [-30, 116, 150], look: [10, 98, 0] }, to: { pos: [120, 38, 165], look: [60, 22, 0] }, ease: ease.linear, drift: 0.3, push: 0.1 })                                               // S4 wedge (x-ray side view)
    .add({ t0: T0(5), orbit: { center: [20, 0, 0], radius: 90, radius2: 45, height: 250, height2: 215, a0: 2.5, a1: 0.7, lookY: 45 }, push: 0 })                       // S5-6 arch (top-down)
    .add({ t0: T0(7), from: { pos: [-120, 9, -18], look: [0, 6, 4] }, to: { pos: [70, 15, 12], look: [200, 7, 0] }, push: 0, drift: 0.2 })                              // S7 river rushing
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 210, radius2: 130, height: 250, height2: 195, a0: 1.3, a1: -0.2, lookY: 5 }, push: 0 })                         // S8 tunnels (x-ray)
    .add({ t0: T0(9), from: { pos: [-70, 64, 24], look: [-40, 74, 66] }, to: { pos: [70, 74, 32], look: [80, 80, 70] } })                                               // S9-10 loose rock
    .add({ t0: T0(11), from: { pos: [60, 96, 62], look: [40, 94, 86] }, to: { pos: [5, 101, 68], look: [15, 93, 87] } })                                                // S11 high scalers
    .add({ t0: T0(12), orbit: { center: [TC.x, RIM, TC.z], radius: 120, radius2: 75, height: 72, height2: 38, a0: 0.8, a1: -0.6, lookY: 0 }, push: 0 })                 // S12 Boulder City
    .add({ t0: T0(13), from: { pos: [240, 78, 50], look: [38, 52, 0] }, to: { pos: [130, 62, -45], look: [38, 60, 0] } })                                               // S13-14 hot monolith
    .add({ t0: T0(15), orbit: { center: [30, 0, 0], radius: 190, radius2: 150, height: 116, height2: 92, a0: 1.0, a1: 2.0, lookY: 48 }, push: 0 })                     // S15 blocks
    .add({ t0: T0(16), from: { pos: [175, 95, -70], look: [34, 56, 0] }, to: { pos: [120, 70, 45], look: [32, 54, 0] } })                                              // S16 pipes (x-ray)
    .add({ t0: T0(17), orbit: { center: [-185, 101.5, 0], radius: 17, radius2: 12, height: 3.6, height2: 2.6, a0: -2.25, a1: -0.95, lookY: 2.6 }, push: 0, drift: 0 })  // S17 Gus + clocks
    .add({ t0: T0(18), from: { pos: [8, 152, -98], look: [-80, 80, -104] }, to: { pos: [-62, 142, -96], look: [-150, 78, -104] } })                                    // S18 spillways
    .add({ t0: T0(19), from: { pos: [395, 66, 2], look: [0, 78, 0] }, to: { pos: [175, 128, 42], look: [0, 96, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })           // S19 reveal
    .add({ t0: T0(20), orbit: { center: [towerPos[0][0], H + 12, towerPos[0][1]], radius: 20, radius2: 12, height: 3, height2: 7, a0: -2.4, a1: -0.75, lookY: 2.5 }, push: 0 }); // S20 Gus on the tower
  dir.punch([0.35, 1.7, T0(2), T0(5), T0(10), T0(13), w726, w45k, w660, w56, w125, w215, w582, w200, T0(17) + 1.8, T0(19) + 0.6, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w726, w45k, w45, w660, w56, T0(11) + 0.3, T0(12) + 0.5, w125, w215, w582, w200, T0(17) + 1.8, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.4, type: 'thud' }, { t: T0(8) + 1.7, type: 'thud' }, { t: T0(5), type: 'ding' }, { t: T0(10), type: 'ding' }, { t: T0(17) + 1.5, type: 'thud' });

  for (const m of [tunMat, flowMat, pipeMat]) { m.depthTest = false; m.depthWrite = false; m.transparent = true; }
  scene.traverse(o => { if (o.isMesh && [tunMat, flowMat, pipeMat].includes(o.material)) o.renderOrder = 5; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`hoover: ${NB} blocks, ${pipes.length} pipe runs, ${rocks.length + chunks.length} rock boxes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

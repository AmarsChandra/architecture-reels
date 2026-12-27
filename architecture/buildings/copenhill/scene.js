// CopenHill / Amager Bakke — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, B, slopeY, ANG, SL, R, Ra, truck, turbine, skier, steamRing, fireTexture, matTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, renderer, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  renderer.localClippingEnabled = true;
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);      // keeps z < constant (cut-away)

  // ---------------- world: flat Copenhagen, harbour, quay, road ----------------
  kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  kit.box(scene, [1600, 1.0, 760], P.ground, [0, -1.0, -318]);            // land up to the quay edge (z = 62)
  kit.box(scene, [1600, 1.6, 0.8], 0x9a948a, [0, -1.0, 62]);              // quay edge
  kit.plane(scene, [1600, 8], 0x5d6166, [0, 0.05, 40]);                    // harbour road
  for (let x = -790; x < 800; x += 12) kit.box(scene, [5, 0.04, 0.4], 0xf4f2ec, [x, 0.06, 40]);
  kit.plane(scene, [14, 30], 0x5d6166, [95, 0.02, 24]);                    // turn-in to the plant
  kit.plane(scene, [1600, 18], 0xcfc6b4, [0, 0.01, 53]);                   // quay promenade

  // flat city of homes (own materials so they can light up in the finale)
  const homeMats = [0, 1, 2, 3, 4].map(() => kit.mat(0xe2d6c2, { unique: true, emissive: 0xffb347, emissiveIntensity: 0 }));
  const homeMatsB = [0, 1, 2, 3, 4].map(() => kit.mat(0xc9ced4, { unique: true, emissive: 0xffb347, emissiveIntensity: 0 }));
  const roofMat = kit.mat(0xb0644a);
  const rc = rng(11);
  const homes = new THREE.Group(); scene.add(homes);
  const cityRect = ([x0, z0, x1, z1], cell) => {
    for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
      if (rc() > 0.82) continue;
      const w = cell * (0.55 + rc() * 0.3), d = cell * (0.55 + rc() * 0.3), h = 6 + Math.pow(rc(), 2.0) * 18;
      const cx = x + cell / 2, cz = z + cell / 2, dist = Math.hypot(cx, cz + 30);
      const band = Math.min(4, Math.floor(dist / 140));
      kit.box(homes, [w, h, d], 0, [cx, 0, cz], { material: (rc() > 0.5 ? homeMats : homeMatsB)[band] });
      if (rc() > 0.6) kit.box(homes, [w + 0.4, 1.2, d + 0.4], 0, [cx, h, cz], { material: roofMat });
    }
  };
  cityRect([-640, -640, 640, -80], 24);
  cityRect([-640, -80, -150, 30], 24);
  cityRect([150, -80, 640, 30], 24);
  const rT = rng(5);
  for (let i = 0; i < 40; i++) { const x = -300 + rT() * 600; if (x > -300 && x < 140) continue; kit.tree(scene, [x, 0, 57 + rT() * 3], 1.0 + rT() * 0.5); }

  // offshore wind turbines (Middelgrunden-style arc)
  const turbines = [];
  for (let k = 0; k < 9; k++) turbines.push(turbine(kit, scene, [-360 + k * 90, 300 + Math.pow((k - 4) / 4, 2) * 60]));
  on(t => turbines.forEach((tb, k) => (tb.rotor.rotation.z = t * 1.3 + k)));

  // boats
  const boats = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [10, 1.8, 3.4], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.box(g, [3.8, 2, 2.8], 0xf4f1ea, [-1, 1.1, 0]);
    boats.push({ g, z: [90, 120, 150, 105, 180][n], v: [7, -6, 5, -8, 6][n], x0: n * 110 });
  }
  on(t => boats.forEach(b => { const x = -300 + (((b.x0 + b.v * t) % 600) + 600) % 600; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // ---------------- the plant: one box whose roof tilts into a slope ----------------
  const massMat = kit.mat(0x9aa0a6, { unique: true }); massMat.side = THREE.DoubleSide; massMat.clippingPlanes = [clip];
  const massGeo = new THREE.BoxGeometry(B.L, B.HB, B.W); massGeo.translate(0, B.HB / 2, 0);
  const mp = massGeo.attributes.position, topIdx = [];
  for (let i = 0; i < mp.count; i++) if (mp.getY(i) > B.HB - 0.01) topIdx.push(i);
  const mass = new THREE.Mesh(massGeo, massMat); mass.castShadow = mass.receiveShadow = true; scene.add(mass);
  let lastTilt = -1;
  const setTilt = k => {
    if (Math.abs(k - lastTilt) < 1e-4) return; lastTilt = k;
    topIdx.forEach(i => mp.setY(i, lerp(B.HB, slopeY(mp.getX(i)), k)));
    mp.needsUpdate = true; massGeo.computeVertexNormals(); massGeo.computeBoundingSphere();
  };
  const door = kit.box(scene, [0.6, 9, 13], 0x2a2e33, [80.2, 0, 10]);

  // chimney + steam puffs
  const CH = { x: -66, z: -14, h: 124 };
  const chim = new THREE.Group(); chim.position.set(CH.x, 0, CH.z); scene.add(chim);
  const chBody = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, CH.h, 16), kit.mat(0xd9d4cb)); chBody.position.y = CH.h / 2; chBody.castShadow = true; chim.add(chBody);
  kit.box(chim, [7.2, 3, 7.2], 0x5a6470, [0, CH.h - 3, 0]).geometry = new THREE.CylinderGeometry(3.5, 3.5, 3, 16);
  const puffs = [];
  const puffMat = kit.mat(0xf4f4f4, { unique: true, transparent: true, opacity: 0.9, roughness: 1 });
  for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), puffMat); m.castShadow = false; scene.add(m); puffs.push(m); }

  // ---------------- machines inside (cut-away), sorted tallest -> shortest ----------------
  const MH = [74, 66, 58, 48, 40, 30, 22, 12];
  const MC = [0xe8664a, 0x4f8fd6, 0x8e959c, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xd9d4cb, 0x5a6470];
  const perm = [3, 6, 0, 5, 1, 7, 2, 4];                 // slot j initially holds machine perm[j]
  const fireTex = fireTexture();
  const fireMat = new THREE.MeshBasicMaterial({ map: fireTex, fog: false });
  const machines = MH.map((h, k) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [14, h, 24], MC[k], [0, 0, 0]);
    kit.box(g, [14.4, 1.2, 24.4], 0x3f4347, [0, h * 0.33, 0]);
    kit.box(g, [14.4, 1.2, 24.4], 0x3f4347, [0, h * 0.66, 0]);
    kit.box(g, [8, Math.min(6, h * 0.2), 10], 0xc3c9d0, [0, h, -4]);
    for (const x of [-4.5, 0, 4.5]) kit.rod(g, [x, 0, 12.6], [x, h * 0.9, 12.6], 0.7, 0xb8bec4, { shadow: true });
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(8, Math.min(10, h * 0.4)), fireMat); fire.position.set(0, Math.min(10, h * 0.4) / 2 + 2, 12.2); g.add(fire);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 12, 8), kit.mat(0x3f4347)); drum.rotation.x = Math.PI / 2; drum.position.set(0, h * 0.5, 13.5); g.add(drum);
    const j = perm.indexOf(k);
    g.visible = false;
    return { g, h, k, x0: -70 + 20 * j, x1: -70 + 20 * k, drum };
  });
  const lblTall = kit.label(scene, 'TALLEST', [-70, 86, 0], 5.5), lblShort = kit.label(scene, 'SHORTEST', [70, 24, 0], 5.5);
  // light shafts from the north-wall windows (inside view)
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const winGlowMat = kit.mat(0xfff6d8, { unique: true, emissive: 0xfff1c4, emissiveIntensity: 1.2 });
  const shafts = [], winGlows = [];
  for (let n = 0; n < 7; n++) {
    const x = -66 + n * 21, y = Math.min(slopeY(x) - 6, 45);
    const wg = kit.box(scene, [8, 3, 0.3], 0, [x + 4, y, 26.2], { material: winGlowMat }); wg.castShadow = false; wg.visible = false; winGlows.push(wg);
    const s = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 2.4), shaftMat); s.geometry.translate(0, -0.5, 0);
    s.position.set(x + 4, y, 26); s.rotation.x = 0.75; s.visible = false; scene.add(s); shafts.push({ s, len: y / Math.cos(0.75) });
  }
  const workers = kit.crowd(scene, 10, [-60, 8, 60, 9.5], 0, 21); workers.forEach(p => (p.visible = false));

  // ---------------- facade: aluminium "bricks" with window gaps (instanced) ----------------
  const brickMat = kit.mat(0xc9ced4, { unique: true, metalness: 0.35, roughness: 0.45 }); brickMat.clippingPlanes = [clip];
  const BW = 3.3, BH = 1.2, bricks = [];
  const hsh = (a, b) => { const x = Math.sin(a * 91.7 + b * 37.3 + 3.1) * 43758.5; return x - Math.floor(x); };
  const elevWin = (x, y) => Math.abs(x + 20) < 6.5 && y > 6 && y < 36;
  // long faces (z = ±W/2)
  for (const sz of [1, -1]) for (let r = 0; r * BH < B.top; r++) for (let c = -1; c * BW < B.L; c++) {
    const x = -B.L / 2 + BW / 2 + c * BW + (r % 2) * BW / 2, y = r * BH;
    if (x - BW / 2 < -B.L / 2 - 0.01 || x + BW / 2 > B.L / 2 + 0.01) continue;
    if (y + BH > slopeY(x + BW / 2)) continue;
    if (hsh(r >> 2, (c >> 1) + sz * 50) < 0.2 && y > 3) continue;        // window patches
    if (sz > 0 && elevWin(x, y)) continue;
    bricks.push({ p: V3(x, y + BH / 2, sz * (B.W / 2 + 0.35 + (r % 3) * 0.22)), ry: 0, y });
  }
  // end faces (x = ±L/2)
  for (const sx of [-1, 1]) for (let r = 0; r * BH < (sx < 0 ? B.top : B.low) - BH + 0.01; r++) for (let c = 0; c * BW < B.W; c++) {
    const z = -B.W / 2 + BW / 2 + c * BW + (r % 2) * BW / 2, y = r * BH;
    if (z + BW / 2 > B.W / 2 + 0.01) continue;
    if (sx > 0 && z > 2 && z < 18 && y < 10) continue;                   // truck door
    if (hsh(r >> 2, (c >> 1) + sx * 90) < 0.15 && y > 3 && !(sx < 0 && z > 0 && z < 16)) continue;
    bricks.push({ p: V3(sx * (B.L / 2 + 0.35 + (r % 3) * 0.22), y + BH / 2, z), ry: Math.PI / 2, y });
  }
  const brickMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(BW - 0.12, BH - 0.1, 0.5), brickMat, bricks.length);
  brickMesh.castShadow = brickMesh.receiveShadow = true; scene.add(brickMesh);
  const dummy = new THREE.Object3D();
  let brickState = -2;
  const setBricks = t => {                                    // rows drop in bottom-up during S15
    const t0 = T0(15) + 0.25, span = D(15) - 0.6;
    const key = t < t0 ? -1 : t > t0 + span + 0.5 ? 1e9 : t;
    if (key === brickState) return; brickState = key;
    brickMesh.visible = t >= t0;
    bricks.forEach((b, n) => {
      const ta = t0 + (b.y / B.top) * span, k = prog(t, ta, 0.35, ease.out);
      dummy.position.copy(b.p); dummy.position.y += (1 - k) * 5; dummy.rotation.set(0, b.ry, 0);
      dummy.scale.setScalar(k < 0.01 ? 0.001 : 1); dummy.updateMatrix(); brickMesh.setMatrixAt(n, dummy.matrix);
    });
    brickMesh.instanceMatrix.needsUpdate = true;
  };

  // climbing wall on the steep west face: colourful holds + climbers on ropes
  const holds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.45, 0), kit.mat(0xffffff, { unique: true }), 240);
  const rh = rng(85), holdCols = [0xff6b3d, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xe8402f, 0x9b7fd1];
  for (let n = 0; n < 240; n++) {
    dummy.position.set(-B.L / 2 - 1.15, 0.8 + rh() * 83, 1 + rh() * 14); dummy.rotation.set(rh() * 3, rh() * 3, 0); dummy.scale.setScalar(0.6 + rh() * 0.6); dummy.updateMatrix();
    holds.setMatrixAt(n, dummy.matrix); holds.setColorAt(n, new THREE.Color(holdCols[n % 6]));
  }
  holds.castShadow = true; scene.add(holds);
  const climbers = [0, 1, 2, 3, 4].map(n => {
    const g = new THREE.Group(); scene.add(g);
    const p = kit.person(g, [0, 0, 0], 1.3); p.rotation.z = 0.25;
    const arms = [kit.box(g, [0.2, 1.2, 0.2], 0x161616, [0.1, 1.6, 0.35]), kit.box(g, [0.2, 1.2, 0.2], 0x161616, [0.1, 1.6, -0.35])];
    kit.box(g, [0.5, 0.5, 0.6], holdCols[n], [-0.35, 1.0, 0]);
    const rope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0xff6b3d);
    return { g, arms, rope, y0: [6, 22, 38, 52, 66][n], z: [3, 12, 7, 14, 5][n], v: 0.9 + n * 0.12 };
  });

  // glass elevator on the south face, beside a window into the furnace
  const EL = { x: -20, z: B.W / 2 + 3.4 };
  const elev = new THREE.Group(); scene.add(elev);
  const glassMat = kit.mat(0xbfe0f2, { unique: true, transparent: true, opacity: 0.28, roughness: 0.1 });
  kit.box(elev, [5, 60, 5], 0, [EL.x, 0, EL.z], { material: glassMat }).castShadow = false;
  for (const dx of [-2.5, 2.5]) for (const dz of [-2.5, 2.5]) kit.box(elev, [0.4, 60, 0.4], 0x4a5058, [EL.x + dx, 0, EL.z + dz]);
  const cabin = new THREE.Group(); scene.add(cabin);
  kit.box(cabin, [4.2, 0.4, 4.2], 0xf4f2ec, [0, 0, 0]); kit.box(cabin, [4.2, 0.4, 4.2], 0xf4f2ec, [0, 3.2, 0]);
  kit.box(cabin, [4.0, 2.8, 4.0], 0, [0, 0.4, 0], { material: glassMat }).castShadow = false;
  kit.person(cabin, [0.6, 0.4, 0.8], 1.1); kit.person(cabin, [-0.8, 0.4, -0.3], 1.1);
  const fireWin = new THREE.Mesh(new THREE.PlaneGeometry(11, 28), fireMat); fireWin.position.set(EL.x, 21, B.W / 2 + 0.06); scene.add(fireWin);
  kit.box(scene, [12, 0.8, 0.6], 0x3f4347, [EL.x, 34.6, B.W / 2 + 0.2]); kit.box(scene, [12, 0.8, 0.6], 0x3f4347, [EL.x, 6.6, B.W / 2 + 0.2]);
  for (const y of [13, 20, 27]) kit.box(scene, [11, 0.3, 0.3], 0x3f4347, [EL.x, y, B.W / 2 + 0.2]);

  // ---------------- roof (local frame: u down-slope from summit, v across) ----------------
  const roof = new THREE.Group(); roof.position.set(-B.L / 2, B.top, 0); roof.rotation.z = -ANG; scene.add(roof);
  const upright = o => { o.rotation.z = ANG; return o; };
  const mtex = matTexture(); mtex.repeat.set(SL / 6, 30 / 6);
  const runMat = new THREE.MeshStandardMaterial({ map: mtex, roughness: 0.95 }); runMat.clippingPlanes = [clip];
  const runGeo = new THREE.PlaneGeometry(SL, 30); runGeo.rotateX(-Math.PI / 2); runGeo.translate(SL / 2, 0, 0);
  const run = new THREE.Mesh(runGeo, runMat); run.position.y = 0.25; run.receiveShadow = true; roof.add(run);
  const parkMat = kit.mat(0x86c26a, { unique: true }); parkMat.clippingPlanes = [clip];
  const trailMat = kit.mat(0xc8a878, { unique: true }); trailMat.clippingPlanes = [clip];
  const parks = [-1, 1].map(s => { const g = new THREE.PlaneGeometry(SL, 13); g.rotateX(-Math.PI / 2); g.translate(SL / 2, 0, s * 21.5); const m = new THREE.Mesh(g, parkMat); m.position.y = 0.2; m.receiveShadow = true; roof.add(m); return m; });
  const trailGeo = new THREE.PlaneGeometry(SL, 2.4); trailGeo.rotateX(-Math.PI / 2); trailGeo.translate(SL / 2, 0, 25.5);
  const trail = new THREE.Mesh(trailGeo, trailMat); trail.position.y = 0.3; roof.add(trail);
  const roofProps = new THREE.Group(); roof.add(roofProps);
  { const rv = rng(77); for (let n = 0; n < 30; n++) { const s = n % 2 ? 1 : -1, w = 1.5 + rv() * 2.5; const vb = kit.box(roof, [w, 1.2 + rv() * 2.2, w], 0x7d848b, [8 + rv() * (SL - 16), 0, s * (15.5 + rv() * 11)]); kit.box(roof, [w + 0.3, 0.3, w + 0.3], 0x4a5058, [vb.position.x, vb.geometry.parameters.height, vb.position.z]); } }

  // skiers
  const skiCols = [0xff6b3d, 0x4f8fd6, 0xf2c14e, 0xe8402f, 0x6cc3a0, 0x9b7fd1];
  const skiers = [];
  for (let n = 0; n < 14; n++) {
    const w = new THREE.Group(); roofProps.add(w);
    skier(kit, w, skiCols[n % 6]);
    skiers.push({ w, u0: (n * 47) % SL, v0: -8 + ((n * 5) % 16), sp: 9 + (n % 4) * 2.2, A: 2.5 + (n % 3) * 1.5, k: 0.09 + (n % 3) * 0.03 });
  }
  const skiAt = (s, t) => {
    const u = (s.u0 + s.sp * t) % SL, v = s.v0 + s.A * Math.sin(u * s.k + s.v0);
    const dv = s.A * s.k * Math.cos(u * s.k + s.v0);
    return { u, v, yaw: Math.atan2(-dv, 1) };
  };
  // the skier who reaches the bottom and wonders how to get back up (S9)
  const lone = new THREE.Group(); roofProps.add(lone); skier(kit, lone, 0xff6b3d);
  const loneBubble = kit.bubble(scene, 'Now what?', [0, 0, 0], 2.4); loneBubble.visible = false;

  // drag lift + magic carpet
  const lift = new THREE.Group(); roofProps.add(lift);
  const LV = -13.5;
  for (let u = 4; u < SL - 2; u += 24) { const pole = kit.box(lift, [0.5, 7, 0.5], 0x4a5058, [u, 0, LV - 1.2]); kit.box(lift, [0.4, 0.4, 2.2], 0x4a5058, [u, 6.8, LV - 0.3]); }
  kit.rod(lift, [3, 7, LV], [SL - 3, 7, LV], 0.09, 0x333333);
  kit.box(lift, [3, 4, 3], 0xff6b3d, [SL - 3, 0, LV - 3]); kit.box(lift, [3, 4, 3], 0xff6b3d, [3, 0, LV - 3]);
  const hangers = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); lift.add(g);
    kit.rod(g, [0, 7, 0], [0, 2.4, 0], 0.06, 0x333333); kit.box(g, [0.2, 0.2, 1.4], 0x333333, [0, 2.3, 0]);
    const rider = new THREE.Group(); rider.position.set(0.35, 0, 0); rider.rotation.y = Math.PI; g.add(rider); skier(kit, rider, skiCols[n % 6]);
    hangers.push(g);
  }
  const hangerU = (t, n) => SL - 4 - (((t - (T0(10) || 0)) * 3.4 + n * (SL - 8) / 8) % (SL - 8) + (SL - 8)) % (SL - 8);
  const carpet = kit.box(lift, [40, 0.3, 2], 0x2b2f33, [SL - 22, 0.2, 11]);
  const carpetRiders = [0, 1, 2, 3].map(n => upright(kit.person(lift, [0, 0.5, 11], 1.1)));

  // trees + bushes along both sides, trail with hikers
  const trees = [], rt2 = rng(490);
  for (let n = 0; n < 90; n++) {
    const s = n % 2 ? 1 : -1, u = 5 + rt2() * (SL - 10), v = s * (16.5 + rt2() * 7.5);
    const o = rt2() < 0.65 ? kit.tree(roofProps, [u, 0.2, v], 1.0 + rt2() * 0.6) : null;
    if (o) { upright(o); trees.push({ o, u }); continue; }
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), kit.mat(0x5f9e4c)); b.position.set(u, 0.9, v); b.castShadow = true; roofProps.add(b); trees.push({ o: b, u });
  }
  // Gus's bush
  const GB = { u: 95, v: 16.2 };
  const gbush = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), kit.mat(0x5f9e4c)); gbush.position.set(GB.u, 1.6, GB.v); gbush.castShadow = true; roofProps.add(gbush);
  trees.push({ o: gbush, u: GB.u });
  trees.forEach(tr => (tr.o.userData.base = tr.o.scale.clone()));
  const hikers = [];
  for (let n = 0; n < 9; n++) hikers.push({ p: upright(kit.person(roofProps, [0, 0.3, 25.5 + ((n % 2) - 0.5) * 1.2], 1.25)), u0: n * 19, v: 1.3 + (n % 3) * 0.3 });
  const lbl490 = kit.label(scene, '490 m TRAIL', [0, 0, 0], 4.2); lbl490.visible = false;

  // Gus belly-flop (lives in the roof frame)
  const gusS = kit.pigeon(roofProps, 1.8); gusS.visible = false;
  const oof = kit.bubble(scene, 'Oof!', [0, 0, 0], 2.6); oof.visible = false;
  const leaves = [];
  for (let n = 0; n < 16; n++) { const l = kit.box(roofProps, [0.5, 0.5, 0.5], 0x6faa55, [0, 0, 0]); l.visible = false; leaves.push({ l, dir: V3(Math.sin(n * 2.4) * 4, 5 + (n % 4) * 1.6, Math.cos(n * 2.4) * 4) }); }

  // quay crowd (they walk away in S3)
  const crowd = kit.crowd(scene, 70, [-60, 46, 50, 60], 0, 3);
  crowd.forEach(p => (p.userData.home = p.position.clone()));
  const nah = kit.bubble(scene, 'Boring.', [0, 0, 0], 1.4); nah.visible = false;
  const nahIdx = crowd.reduce((bi, p, i) => (p.position.distanceTo(V3(34, 0, 54)) < crowd[bi].position.distanceTo(V3(34, 0, 54)) && p.position.x < 36 ? i : bi), 0);

  // garbage trucks on a loop: harbour road -> turn-in -> door
  const PATH = [V3(-460, 0, 40), V3(95, 0, 40), V3(95, 0, 10), V3(55, 0, 10)];
  const segL = PATH.slice(1).map((p, i) => p.distanceTo(PATH[i])), PL = segL.reduce((a, b) => a + b, 0), LOOP = PL + 40;
  const pathAt = s => {
    for (let i = 0; i < segL.length; i++) { if (s <= segL[i]) { const d = PATH[i + 1].clone().sub(PATH[i]); return { p: PATH[i].clone().addScaledVector(d, s / segL[i]), yaw: Math.atan2(-d.z, d.x) }; } s -= segL[i]; }
    return null;
  };
  const trucks = [];
  for (let n = 0; n < 12; n++) trucks.push({ g: truck(kit, scene), s0: 150 + n * 34 });
  on(t => trucks.forEach(tk => {
    const s = ((tk.s0 + 14 * t) % LOOP + LOOP) % LOOP, a = s < PL ? pathAt(s) : null;
    tk.g.visible = !!a; if (a) { tk.g.position.copy(a.p); tk.g.rotation.y = a.yaw; }
  }));

  // finale: heat lines out to the city
  const heatMat = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a1a, emissiveIntensity: 1.2 });
  const heat = [];
  for (let n = 0; n < 9; n++) { const a = -0.9 + n * 0.225, L = 300 + (n % 3) * 90; heat.push(kit.rod(scene, [Math.sin(a) * 30, 28, -30], [Math.sin(a) * L, 28, -30 - Math.cos(a) * L], 0.9, 0, { material: heatMat })); }
  heat.forEach(h => (h.visible = false));

  // steam rings (the proposed chimney)
  const rings = [0, 1, 2, 3, 4, 5].map(() => steamRing(kit, scene));

  // labels / titles
  const dim = kit.rod(scene, [-B.L / 2 - 4, 0, B.W / 2 + 4], [-B.L / 2 - 4, B.top, B.W / 2 + 4], 0.6, 0, { material: kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 }) });
  const lbl85 = kit.label(scene, '85 m', [-B.L / 2 - 4, B.top + 12, B.W / 2 + 4], 17);
  const lbl450 = kit.label(scene, '450 m', [0, 0, 0], 6);
  const lblBrick = kit.label(scene, '1.2 m × 3.3 m', [0, 0, 0], 4);
  const lbl85w = kit.label(scene, '85 m', [-B.L / 2 - 6, B.top - 4, 8], 7);
  const lblRec = kit.label(scene, 'WORLD RECORD', [-B.L / 2 - 6, B.top - 10, 8], 3.4);
  const lblRing = kit.label(scene, '1 RING = 1 TON CO2', [CH.x, CH.h - 6, CH.z], 6, { depthTest: false });
  const lblPitch = kit.label(scene, 'PROPOSED', [CH.x, CH.h - 13, CH.z], 4, { color: '#ffd35a', depthTest: false });
  const lbl440 = kit.label(scene, '440,000 t / year', [45, 52, 0], 14);
  const lbl150 = kit.label(scene, '150,000 homes', [30, 70, -150], 30, { depthTest: false });
  const title = kit.label(scene, 'COPENHILL', [-10, 128, 10], 26);
  const sub = kit.label(scene, 'Copenhagen · 2019', [-10, 113, 10], 10);
  const gusTop = kit.pigeon(scene, 1.8); gusTop.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); nextB.visible = false;
  const allLabels = [lblTall, lblShort, dim, lbl85, lbl450, lblBrick, lbl85w, lblRec, lblRing, lblPitch, lbl440, lbl150, title, sub];
  allLabels.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const W2 = (u, h, v) => R(u, h, v);
  const tGlass = at(/^glass/i, T0(10), T0(10) + 2.2);
  const tCrash = T0(14) + 2.5;
  const gusPath = t => {                                   // roof-local position of the sliding Gus
    const tt = Math.min(t, tCrash) - T0(14);
    const u = 38 + 22.8 * tt, vk = prog(Math.min(t, tCrash), T0(14) + 1.4, tCrash - T0(14) - 1.4, ease.in);
    return { u: lerp(38, GB.u - 1.8, tt / (tCrash - T0(14))), v: lerp(0, GB.v - 1.2, vk) };
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    fireTex.paint(t);

    // S1 the box slams up, chimney grows
    const rise = prog(t, T0(1) + 0.15, 0.7, ease.back);
    mass.visible = t >= T0(1) + 0.15; mass.scale.y = Math.max(0.001, rise);
    door.visible = mass.visible && rise > 0.9;
    const cg = prog(t, T0(1) + 1.2, 1.4, ease.out); chim.visible = cg > 0.001; chim.scale.y = Math.max(0.001, cg);
    setTilt(prog(t, T0(5) + 2.7, 1.6, ease.inOut));
    // steam/smoke puffs from the chimney
    puffs.forEach((m, n) => {
      const ph = ((t * 0.45 + n / puffs.length) % 1), live = cg > 0.98 && t < T0(18) + 0.2;
      m.visible = live; if (!live) return;
      m.position.set(CH.x + ph * 26 + Math.sin(n * 3 + t) * 2, CH.h + 2 + ph * 30, CH.z + ph * 8);
      m.scale.setScalar(2.5 + ph * 6);
    });
    puffMat.color.setHex(t < T0(4) ? 0xb9b9b9 : 0xf4f4f4);

    // cut-away clip plane (S4-S5 and S16)
    let c = 1e4;
    if (t >= T0(4) && t < T0(6)) c = lerp(B.W / 2 + 2, 8, prog(t, T0(4), 0.7));
    if (t >= T0(16) && t < T0(17)) c = lerp(B.W / 2 + 2, 26.5, prog(t, T0(16), 0.3));
    clip.constant = c;

    // machines: visible from S4, sorted in S5, busy inside in S16
    machines.forEach((m, n) => {
      m.g.visible = t >= T0(4);
      const k = prog(t, T0(5) + 0.25 + n * 0.16, 1.1, ease.inOut);
      const hop = Math.sin(k * Math.PI) * (m.x1 > m.x0 ? 10 : -4);
      m.g.position.set(lerp(m.x0, m.x1, k), t < T0(5) ? Math.abs(Math.sin(t * 6 + n)) * 0.8 : 0, -8 + hop);
      m.drum.rotation.y = t * 3;
    });
    showPop(lblTall, t, T0(5) + 1.8, T0(6)); showPop(lblShort, t, T0(5) + 2.2, T0(6));
    const inS16 = t >= T0(16) && t < T0(17);
    shafts.forEach((sh, n) => { sh.s.visible = inS16; const k = prog(t, T0(16) + 0.4 + n * 0.12, 0.8, ease.out); sh.s.scale.y = Math.max(0.01, sh.len * k); });
    shaftMat.opacity = inS16 ? 0.45 + 0.1 * Math.sin(t * 7) : 0;
    winGlows.forEach(w => (w.visible = inS16));
    workers.forEach((p, n) => { p.visible = inS16; p.position.x = -60 + ((n * 13 + t * (2 + n % 3)) % 120); });

    // S3 the crowd walks off
    crowd.forEach((p, n) => {
      const h = p.userData.home, k = prog(t, T0(3) + (n % 7) * 0.12, 2.4, ease.in);
      const away = t >= T0(3) && t < T0(6) ? k : 0;
      p.visible = !(t >= T0(6) - 0.01 && t < T0(7));
      p.position.set(h.x + Math.sin(t * 0.7 + n) * 1.5 + away * (h.x > -5 ? 30 : -30), Math.abs(Math.sin(t * 9 + n)) * 0.12, h.z + away * 22);
    });
    const nahP = crowd[nahIdx].position; nah.position.set(nahP.x, 2.2, nahP.z); showPop(nah, t, T0(3) + 0.3, T0(4));

    // S6 85 m dimension line
    const t85 = at(/^85/, T0(6), T0(6) + 0.3);
    dim.visible = t >= T0(6) && t < T0(7); kit.growRod(dim, dim.visible ? prog(t, T0(6) + 0.1, Math.max(0.3, t85 - T0(6)), ease.out) : 0);
    showPop(lbl85, t, t85, T0(7));

    // S8 the ski run rolls down; skiers follow it
    const roll = prog(t, T0(7) + 0.05, T0(8) - T0(7) + 1.8, ease.out);
    run.visible = roll > 0.001; run.scale.x = Math.max(0.001, roll);
    skiers.forEach(s => {
      const a = skiAt(s, t);
      s.w.visible = t >= T0(8) && a.u < roll * SL - 2 && a.u < SL - 3 && !inS16;
      s.w.position.set(a.u, 0.3, a.v); s.w.rotation.y = a.yaw;
    });
    { // lone skier: slides down and stops at the bottom (S9)
      const k = prog(t, T0(9) - 1.2, 1.8, ease.out), u = lerp(130, 167, k);
      lone.visible = t >= T0(9) - 1.2 && t < T0(10); lone.position.set(u, 0.3, 3 + Math.sin(u * 0.15) * 2 * (1 - k)); lone.rotation.y = lerp(0, 2.6, prog(t, T0(9) + 0.6, 0.6));
      const lp = W2(u, 4.2, 3); loneBubble.position.copy(lp); showPop(loneBubble, t, T0(9) + 0.5, T0(10));
    }
    showPop(lbl450, t, at(/^450/, T0(8), T0(8) + 1), T0(9)); lbl450.position.copy(W2(90, 9, 0));

    // S10 lift, carpet, elevator
    lift.visible = t >= T0(10) && !inS16;
    hangers.forEach((g, n) => g.position.set(hangerU(t, n), 0, LV));
    carpetRiders.forEach((p, n) => p.position.set(SL - 3 - ((n * 10 + t * 1.4) % 38), 0.4, 11));
    elev.visible = cabin.visible = t >= T0(10);
    const ck = prog(t, tGlass - 0.3, T0(11) - tGlass + 0.4, ease.inOut);
    cabin.position.set(EL.x, lerp(0.5, 50, ck), EL.z);

    // S12 trees pop in, S13 hikers
    const camU = 15 + (T0(12) - T0(11)) / (T0(14) - T0(11)) * 135;
    trees.forEach(tr => {
      const ta = T0(12) + 0.05 + Math.abs(tr.u - camU) / 140, k = prog(t, ta, 0.45, ease.back);
      tr.o.visible = k > 0.001 && !inS16; tr.o.scale.copy(tr.o.userData.base).multiplyScalar(Math.max(0.001, k));
    });
    parks.forEach(p => { p.visible = t >= T0(12); p.scale.x = Math.max(0.001, prog(t, T0(12), 0.9, ease.out)); });
    trail.visible = t >= T0(12); trail.scale.x = Math.max(0.001, prog(t, T0(12) + 0.3, 0.9, ease.out));
    hikers.forEach((h, n) => { h.p.visible = t >= T0(13) && !inS16; h.p.position.x = SL - 4 - ((h.u0 + h.v * t * 3) % (SL - 8)); h.p.position.y = 0.3 + Math.abs(Math.sin(t * 7 + n)) * 0.15; });
    lbl490.position.copy(W2(70, 10, 25)); showPop(lbl490, t, at(/^490/, T0(13), T0(13) + 1), T0(14));

    // S14 Gus belly-flops into the bush
    const inGus = t >= T0(14) && t < T0(15);
    gusS.visible = inGus;
    if (inGus) {
      const g = gusPath(t), crashed = t >= tCrash;
      gusS.position.set(g.u, crashed ? 2.0 : 0.15, g.v);
      gusS.rotation.set(crashed ? 0 : 0, crashed ? 0.6 : Math.PI + Math.sin(t * 9) * 0.25, crashed ? -1.9 : 0.35);
      gusS.userData.flap(t, crashed);
      const wob = t > tCrash ? Math.sin((t - tCrash) * 30) * 0.25 * Math.max(0, 1 - (t - tCrash) / 1.0) : 0;
      gbush.scale.set(1 + wob, 1 - wob, 1 + wob);
      leaves.forEach(L => {
        const d = t - tCrash; L.l.visible = d > 0 && d < 1.4;
        if (L.l.visible) L.l.position.set(GB.u + L.dir.x * d, 1.5 + L.dir.y * d - 6 * d * d, GB.v + L.dir.z * d);
      });
      oof.position.copy(W2(GB.u - 1, 3.4, GB.v - 1)); showPop(oof, t, tCrash + 0.15, T0(15));
    } else { oof.visible = false; leaves.forEach(L => (L.l.visible = false)); gbush.scale.set(1, 1, 1); }

    // S15 bricks stack up; facade turns dark glass behind them
    setBricks(t); holds.visible = t >= T0(15) + 0.25;
    massMat.color.setHex(0x9aa0a6).lerp(new THREE.Color(0x3d4954), prog(t, T0(15) + 0.3, D(15)));
    lblBrick.position.set(-10, 34, B.W / 2 + 8); showPop(lblBrick, t, at(/^1$/, T0(15), T0(15) + 2.5), T0(16));

    // S17 climbers
    climbers.forEach((cl, n) => {
      const on17 = t >= T0(17) - 0.1;
      cl.g.visible = on17; cl.rope.visible = on17;
      const y = cl.y0 + Math.max(0, t - T0(17)) * cl.v + Math.max(0, Math.sin(t * 4 + n)) * 0.3;
      cl.g.position.set(-B.L / 2 - 1.9, y, cl.z); cl.g.rotation.y = Math.PI;
      cl.arms.forEach((a, s) => (a.rotation.x = Math.sin(t * 4 + n + s * Math.PI) * 0.5));
      cl.rope.position.set(-B.L / 2 - 1.9, y + 1.8, cl.z); cl.rope.scale.y = Math.max(0.01, B.top - y - 1.8);
    });
    showPop(lbl85w, t, at(/^85/, T0(17), T0(17) + 2.5), T0(18)); showPop(lblRec, t, at(/^85/, T0(17), T0(17) + 2.5) + 0.6, T0(18));

    // S18 steam rings
    rings.forEach((r, n) => {
      const ph = (t - T0(18) - 0.2) * 0.42 - n / rings.length;
      const k = ph - Math.floor(ph), live = t >= T0(18) + 0.2 && ph >= 0 && t < T0(19);
      r.visible = live; if (!live) return;
      r.position.set(CH.x + k * 6, CH.h + 3 + k * 56, CH.z + k * 2);
      r.scale.setScalar(2.5 + k * 8); r.material.opacity = 0.95 * (1 - k * k);
    });
    showPop(lblRing, t, T0(18) + 1.2, T0(19)); showPop(lblPitch, t, T0(18) + 0.4, T0(19));

    // S19 power + heat for the city
    const inFin = t >= T0(19) && t < T0(20) + 1;
    heat.forEach((h, n) => kit.growRod(h, inFin ? prog(t, T0(19) + 0.8 + n * 0.08, 2.0, ease.out) : 0));
    const t150 = at(/^150/, T0(19), T0(19) + 5.5);
    homeMats.concat(homeMatsB).forEach((m, n) => { const band = n % 5; m.emissiveIntensity = t >= T0(19) ? 0.9 * prog(t, T0(19) + 1.6 + band * 0.55, 0.6) : 0; });
    showPop(lbl440, t, at(/^440/, T0(19), T0(19) + 1.6), T0(20)); showPop(lbl150, t, t150, T0(20));

    // S20-S21 titles, Gus on the summit
    showPop(title, t, T0(20) + 0.4, T0(21) + 0.2); showPop(sub, t, T0(20) + 0.9, T0(21) + 0.2);
    const top = W2(3, 0.3, -3);
    const gk = prog(t, T0(20) + 1.6, 1.4, ease.out);
    gusTop.visible = t >= T0(20) + 1.6;
    gusTop.position.set(top.x + lerp(30, 0, gk), top.y + lerp(24, 0, gk), top.z + lerp(30, 0, gk)); gusTop.rotation.y = -0.6 + Math.sin(t * 2) * 0.2 * (gk > 0.98); gusTop.userData.flap(t, gk < 0.98);
    nextB.position.set(top.x + 0.5, top.y + 3.6, top.z); showPop(nextB, t, T0(21) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const A = (u, h, v) => Ra(u, h, v);
  const G0 = gusPath(tCrash);
  dir.add({ t0: 0, from: { pos: [-90, 1.8, 44], look: [-140, 3, 35] }, to: { pos: [-215, 4.8, 48], look: [-250, 2.5, 36] }, ease: ease.linear, push: 0, drift: 0.35 })   // S0 trucks race by
    .add({ t0: T0(1), from: { pos: [132, 7, 74], look: [40, 18, 8] }, to: { pos: [168, 34, 128], look: [-10, 34, 0] }, drift: 0.3 })                              // S1 box slams up
    .add({ t0: T0(2), from: { pos: [50, 2.4, 62], look: [-10, 12, 36] }, to: { pos: [36, 2.0, 60], look: [-16, 16, 30] }, push: 0.08, drift: 0.2 })                  // S2-3 quay, crowd leaves
    .add({ t0: T0(4), from: { pos: [70, 56, 128], look: [0, 34, 0] }, to: { pos: [-38, 74, 128], look: [-8, 36, -6] }, drift: 0.2 })                              // S4-5 cut-away sort + tilt
    .add({ t0: T0(6), orbit: { center: [-20, 0, 0], radius: 245, radius2: 175, height: 125, height2: 70, a0: 0.8, a1: -0.85, lookY: 38 }, push: 0 })              // S6 85 m over flat city
    .follow(T0(7), (t, u) => { const k = ease.out(u); const cu = lerp(184, 62, k); return { pos: A(cu, lerp(1.8, 12, u), lerp(21, 17, u)), look: A(cu - 34, 0, -3) }; })   // S7-8 fly up, run rolls down
    .add({ t0: T0(9), from: { pos: A(184, 2.5, 9), look: A(120, 10, -2) }, to: { pos: A(178, 5, 4), look: A(116, 8, 0) }, push: 0.05, drift: 0.18 })          // S9 bottom, looking up
    .follow(T0(10), (t, u) => { const hu = hangerU(t, 0); return { pos: A(hu + 8, 3.6, LV + 7), look: A(hu - 6, 1.8, LV) }; })                                      // S10a ride the drag lift
    .follow(tGlass, (t, u) => { const cy = cabin.position.y; return { pos: [lerp(0, -38, u), cy + 7, 62 - u * 4], look: [EL.x, cy + 1.6, EL.z - 1] }; })          // S10b glass elevator
    .follow(T0(11), (t, u) => { const cu = lerp(15, 150, u); return { pos: A(cu, 7.5, 36), look: A(cu + 18, 0, 8) }; })                                              // S11-13 bare slope -> trees -> trail
    .follow(T0(14), (t, u) => { const g = gusPath(t), d = Math.max(0, t - tCrash); return { pos: A(g.u - 10 + d * 1.4, 4.6 - d * 0.5, g.v - 7 - d * 1.2), look: A(g.u + 1.5, 0.8, g.v) }; })   // S14 Gus
    .add({ t0: T0(15), from: { pos: [52, 6, 64], look: [32, 10, 28] }, to: { pos: [2, 30, 66], look: [-16, 30, 28] }, drift: 0.12 })                             // S15 bricks stack
    .add({ t0: T0(16), from: { pos: [50, 36, 135], look: [5, 32, 0] }, to: { pos: [-35, 46, 128], look: [-30, 36, 0] }, drift: 0.1 })                          // S16 daylight inside
    .add({ t0: T0(17), from: { pos: [-120, 8, 32], look: [-80, 14, 8] }, to: { pos: [-114, 72, 26], look: [-80, 74, 8] }, push: 0.06, drift: 0.2 })             // S17 climbing wall
    .add({ t0: T0(18), orbit: { center: [CH.x, CH.h, CH.z], radius: 58, radius2: 48, height: 40, height2: 30, a0: 0.7, a1: 1.9, lookY: 16 }, push: 0 })            // S18 steam rings
    .add({ t0: T0(19), from: { pos: [150, 14, 72], look: [84, 8, 18] }, to: { pos: [200, 150, 220], look: [0, 10, -170] }, ease: ease.inOut, push: 0, drift: 0.2 })   // S19 trucks -> city lights up
    .follow(T0(20), (t, u) => {                                                                                                                                       // S20-21 golden hero -> Gus
      const top = R(3, 0.3, -3), k = ease.inOut(clamp((u - 0.42) / 0.58));
      const a = 1.2 - u * 1.3, far = V3(-10 + Math.sin(a) * 175, 62 - u * 10, Math.cos(a) * 175);
      const near = V3(top.x + Math.sin(a + 1.2) * 11, top.y + 4.5, top.z + Math.cos(a + 1.2) * 11);
      const lk = V3(-10, 72, 0).lerp(V3(top.x, top.y + 1.4, top.z), k);
      return { pos: far.lerp(near, k).toArray(), look: lk.toArray() };
    });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(7), T0(9), T0(12), at(/^85/, T0(6)), at(/^450/, T0(8)), at(/^490/, T0(13)), at(/^1$/, T0(15)), at(/^85/, T0(17)), at(/^440/, T0(19)), at(/^150/, T0(19)), tCrash, T0(20) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // visibility checks for the close shots (logged, not fatal)
  scene.updateMatrixWorld(true);
  setTilt(1);
  const occ = []; [mass, chBody].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const treeOcc = []; trees.forEach(tr => tr.o.traverse(x => x.isMesh && x !== gbush && treeOcc.push(x)));
  const check = (name, tt, target) => { dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ.concat(treeOcc), camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  for (const tt of [T0(14) + 0.5, tCrash, T0(15) - 0.3]) { const g = gusPath(tt); check('gus', tt, R(g.u, 1, g.v).toArray()); }
  for (const tt of [T0(17) + 0.5, T0(18) - 0.5]) check('climbers', tt, [-B.L / 2 - 2, 20 + (tt - T0(17)) * 14, 8]);
  check('summit', T1(21) - 0.1, R(3, 1, -3).toArray());
  setTilt(0); lastTilt = -1;

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.5, type: 'thud' }, { t: T0(5) + 2.9, type: 'thud' }, { t: T0(12), type: 'ding' }, { t: tCrash, type: 'thud' });
  [T0(3) + 0.3, at(/^85/, T0(6)), at(/^450/, T0(8)), T0(9) + 0.5, at(/^490/, T0(13)), tCrash + 0.15, at(/^85/, T0(17)), T0(18) + 1.2, at(/^440/, T0(19)), at(/^150/, T0(19)), T0(20) + 0.4, T0(21) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  console.error(`copenhill: ${bricks.length} bricks, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

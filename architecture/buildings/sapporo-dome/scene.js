// Sapporo Dome — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, placeHud, DOME, skinY, BOWL, stepR, stepY, pitchTexture, turfTexture, roofTexture, seatTexture, glowTexture, tint, standBlock } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  renderer.localClippingEnabled = true;
  const _o = new THREE.Object3D(), _c = new THREE.Color();

  // cutaway plane: keeps z <= cut.constant (1e4 = off)
  const cut = new THREE.Plane(V3(0, 0, -1), 1e4);
  const cmat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.85, metalness: o.metalness ?? 0, map: o.map || null, side: o.side ?? THREE.FrontSide, clippingPlanes: [cut], clipShadows: true });

  // ---------------- world: ground, city ----------------
  const groundMat = kit.mat(0xeef2f6, { unique: true });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; scene.add(ground);
  const SNOW = new THREE.Color(0xeef2f6), SUMMER = new THREE.Color(0xa9c98a);
  const r0 = rng(5);
  const snowCaps = [];
  // the street of the hook (along z, x in [-9, 9])
  kit.box(scene, [18, 0.12, 620], 0x5d6166, [0, 0, 640]);
  for (let z = 335; z < 950; z += 8) kit.box(scene, [0.4, 0.13, 3.5], 0xf1efe6, [0, 0.01, z]);
  kit.box(scene, [26, 0.1, 220], 0x6a6e73, [0, 0, 225]);                       // plaza approach
  const streetB = [];
  for (const sx of [-1, 1]) for (let z = 340; z < 950;) {
    const d = 14 + r0() * 16, w = 18 + r0() * 22, h = 12 + Math.pow(r0(), 1.6) * 50;
    const col = [0xc3c9d0, 0xb4bcc6, 0xd8cbb8, 0xa9b4be, 0xcdb9a6][Math.floor(r0() * 5)];
    const x = sx * (14 + w / 2);
    streetB.push(kit.box(scene, [w, h, d], col, [x, 0, z + d / 2]));
    snowCaps.push(kit.box(scene, [w + 0.4, 0.6, d + 0.4], 0xf7f9fb, [x, h, z + d / 2]));
    // window bands facing the street
    for (let y = 3; y < h - 2; y += 3.4) kit.box(scene, [0.2, 1.4, d * 0.8], 0x52687c, [sx * 14 - sx * 0.05, y, z + d / 2]);
    z += d + 1.5 + r0() * 3;
  }
  // lamp posts, parked cars and pedestrians along the street
  for (let z = 345; z < 950; z += 18) for (const sx of [-1, 1]) { kit.rod(scene, [sx * 10.5, 0, z], [sx * 10.5, 7, z], 0.15, 0x444a50); kit.box(scene, [1.6, 0.3, 0.6], 0xfff1c8, [sx * 9.8, 7, z]); }
  for (let z = 350; z < 950; z += 9) if (r0() < 0.6) { const c = kit.car(scene, [(r0() < 0.5 ? -1 : 1) * 7.6, 0, z], P.cars[Math.floor(r0() * 7)], Math.PI / 2); kit.box(c, [4.0, 0.25, 1.7], 0xf7f9fb, [0, 1.62, 0]); }
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ g: kit.person(scene, [0, 0, 0]), x: (n % 2 ? -1 : 1) * (11.5 + r0() * 1.6), z0: 340 + r0() * 600, v: (r0() < 0.5 ? -1 : 1) * (1.2 + r0()) });
  // snow plough coming down the street + traffic
  const plough = new THREE.Group(); scene.add(plough);
  kit.box(plough, [3, 3.2, 7], 0xf28c28, [0, 0.4, 0]); kit.box(plough, [2.8, 1.6, 2.6], 0x2d3a46, [0, 2.4, -2]);
  const blade = kit.box(plough, [5.5, 1.4, 0.4], 0xd8dde2, [0, 0.1, -4.4]); blade.rotation.y = 0.35;
  kit.box(plough, [0.6, 0.4, 0.6], 0xffb000, [0, 3.7, 0], { emissive: 0xff8800 });
  const traffic = [];
  for (let n = 0; n < 8; n++) traffic.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], n % 2 ? Math.PI / 2 : -Math.PI / 2), x: n % 2 ? 3 : -3, z0: 360 + n * 70, v: n % 2 ? 9 : -11 });
  // filler city
  kit.city(scene, [-1000, -1000, 1000, -300], { seed: 21, minH: 10, maxH: 70, cell: 34, fill: 0.7 });
  kit.city(scene, [-1000, -300, -430, 1000], { seed: 9, minH: 8, maxH: 50, cell: 34, fill: 0.7 });
  kit.city(scene, [380, -300, 1000, 1000], { seed: 4, minH: 8, maxH: 50, cell: 34, fill: 0.7 });
  kit.city(scene, [-430, 330, -75, 1000], { seed: 12, minH: 8, maxH: 40, cell: 30, fill: 0.7 });
  kit.city(scene, [75, 330, 380, 1000], { seed: 13, minH: 8, maxH: 40, cell: 30, fill: 0.7 });
  // pine trees around the site
  for (let n = 0; n < 160; n++) { const a = r0() * Math.PI * 2, r = 150 + r0() * 150; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 100 && Math.abs(z) < 150) continue; if (x > -90 && x < 100 && z > 120) continue; if (x < -150 && x > -400 && Math.abs(z) < 130) continue; const tr = kit.tree(scene, [x, 0, z], 2 + r0() * 1.5); tr.children[1].scale.set(0.7, 1.6, 0.7); }

  for (let z = 135; z < 320; z += 13) for (const sx of [-1, 1]) { const tr = kit.tree(scene, [sx * (40 + (z % 3)), 0, z], 2.4); tr.children[1].scale.set(0.7, 1.6, 0.7); }
  // ---------------- stadium bowl builder ----------------
  const tierA = cmat(0xffffff, { map: seatTexture('#3d6fb4', '#5a8bd0'), side: THREE.DoubleSide });
  const tierB = cmat(0xffffff, { map: seatTexture('#c94a3a', '#e0663a'), side: THREE.DoubleSide });
  const wallMat = cmat(0xdcd9d2), glassMat = cmat(0x4f667a, { roughness: 0.3, metalness: 0.3 });
  const gap = 0.64;                                                          // +x sector left open for the pitch to roll through
  function buildBowl(parent, withDoor) {
    const g = new THREE.Group(); parent.add(g);
    const tiers = [[0, 5, tierA], [5, BOWL.steps, tierB]];
    for (const [k0, k1, m] of tiers) {
      const pts = [V2(stepR(k0) - 0.01, 0), V2(stepR(k0), stepY(k0))];
      for (let k = k0; k < k1; k++) { pts.push(V2(stepR(k + 1), stepY(k))); pts.push(V2(stepR(k + 1), stepY(k + 1))); }
      pts.push(V2(stepR(k1) + 0.01, 0));
      const geo = withDoor ? new THREE.LatheGeometry(pts, 80, Math.PI / 2 + gap, Math.PI * 2 - 2 * gap) : new THREE.LatheGeometry(pts, 80);
      const mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    }
    // elliptical outer wall from segments (door gap on +x)
    const N = 150;
    for (let n = 0; n < N; n++) {
      const a0 = n / N * Math.PI * 2, a1 = (n + 1) / N * Math.PI * 2;
      const p0 = V3(Math.cos(a0) * DOME.rx, 0, Math.sin(a0) * DOME.rz), p1 = V3(Math.cos(a1) * DOME.rx, 0, Math.sin(a1) * DOME.rz);
      const m = p0.clone().add(p1).multiplyScalar(0.5);
      if (withDoor && m.x > 0 && Math.abs(m.z) < 47) continue;
      const len = p0.distanceTo(p1) + 0.3, ang = Math.atan2(p1.z - p0.z, p1.x - p0.x);
      const w = kit.box(g, [len, DOME.wallH, 2.5], 0, [m.x, 0, m.z], { material: wallMat }); w.rotation.y = -ang;
      const gl = kit.box(g, [len, 2, 2.7], 0, [m.x, 6, m.z], { material: glassMat }); gl.rotation.y = -ang;
    }
    return g;
  }
  function V2(x, y) { return new THREE.Vector2(x, y); }

  // ---------------- stadium A (becomes the dome) ----------------
  const bowlA = buildBowl(scene, true);
  // field: artificial turf disc with a baseball diamond
  const turfMat = new THREE.MeshStandardMaterial({ map: turfTexture(), roughness: 0.9 });
  const turf = new THREE.Mesh(new THREE.CircleGeometry(BOWL.r0 + 0.5, 72), turfMat); turf.rotation.x = -Math.PI / 2; turf.position.y = 0.03; turf.receiveShadow = true; scene.add(turf);
  const HP = V3(-52, 0, 0);
  const dirt = kit.mat(0xc99a68);
  const diamond = [];
  const inf = new THREE.Mesh(new THREE.CircleGeometry(30, 4), dirt); inf.rotation.x = -Math.PI / 2; inf.position.set(HP.x + 21, 0.06, 0); scene.add(inf);
  const infG = new THREE.Mesh(new THREE.CircleGeometry(17, 4), turfMat); infG.rotation.x = -Math.PI / 2; infG.position.set(HP.x + 19.4, 0.09, 0); scene.add(infG);
  [[0, 0], [19.4, 19.4], [38.8, 0], [19.4, -19.4]].forEach(([dx, dz]) => kit.box(scene, [1.2, 0.25, 1.2], 0xffffff, [HP.x + dx, 0.08, dz]));
  kit.box(scene, [4.5, 0.6, 4.5], 0xc99a68, [HP.x + 18.4, 0, 0]);
  scene.children.slice(-7).forEach(o => diamond.push(o));
  const players = [[0, 0], [18.4, 0], [19, 20], [30, 6], [19, -20], [2, 1], [62, -38], [78, 0], [62, 38]].map(([dx, dz]) => tint(kit, kit.person(scene, [HP.x + dx, 0, dz], 1.5), 0xf6f2e6, 0x2b2b2b));
  // fans
  const fans = [], rF = rng(77);
  for (let n = 0; n < 1700; n++) {
    const k = Math.floor(rF() * BOWL.steps); let a = rF() * Math.PI * 2;
    if (Math.abs(((a - Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < gap + 0.03) continue;
    fans.push({ x: Math.sin(a) * (stepR(k) + stepR(k + 1)) / 2, z: Math.cos(a) * (stepR(k) + stepR(k + 1)) / 2, y: stepY(k), ph: rF() * 6, c: [0xffffff, 0xf2c14e, 0x4f8fd6, 0xe86a5c, 0x6cc3a0, 0x3a3f47][Math.floor(rF() * 6)] });
  }
  const fanBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.4, 1.3, 6), cmat(0xffffff), fans.length);
  const fanHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), cmat(0x2b2b2b), fans.length);
  fans.forEach((f, i) => fanBody.setColorAt(i, _c.set(f.c)));
  fanBody.castShadow = fanHead.castShadow = true; scene.add(fanBody, fanHead);
  const setFans = (t, rise) => {
    fans.forEach((f, i) => {
      const y = f.y * rise + Math.max(0, Math.sin(t * 7 + f.ph)) * 0.3;
      _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1);
      _o.position.set(f.x, y + 0.65, f.z); _o.updateMatrix(); fanBody.setMatrixAt(i, _o.matrix);
      _o.position.set(f.x, y + 1.55, f.z); _o.updateMatrix(); fanHead.setMatrixAt(i, _o.matrix);
    });
    fanBody.instanceMatrix.needsUpdate = fanHead.instanceMatrix.needsUpdate = true;
  };
  // the roof: fixed elliptical shell
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTexture(), color: 0xffffff, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide, clippingPlanes: [cut], clipShadows: true });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 120, 32, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
  cap.scale.set(DOME.rx + 1.3, DOME.capH, DOME.rz + 1.3); cap.position.y = DOME.wallH; cap.castShadow = cap.receiveShadow = true; scene.add(cap);
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 120), cmat(0x8f98a2, { metalness: 0.4 })); ridge.rotation.x = Math.PI / 2; ridge.scale.set(DOME.rx + 1.3, DOME.rz + 1.3, 60); ridge.position.y = DOME.wallH; scene.add(ridge);
  // door: two panels that slide sideways
  const doorMat = cmat(0x7d8792, { metalness: 0.3 });
  const doors = [-1, 1].map(s => { const d = kit.box(scene, [1.2, DOME.wallH, 47.5], 0, [121, 0, s * 23.7], { material: doorMat }); d.userData.y0 = d.position.y; for (let k = 0; k < 6; k++) kit.box(d, [1.4, 0.3, 47], 0x5b646e, [0, -DOME.wallH / 2 + 1.5 + k * 1.8, 0]); return d; });
  // retractable seats: set A fills the door sector (folds for the entry), set B at the far end (folds in S14)
  const seatMatA = cmat(0x2f5f9f), seatMatA2 = cmat(0x4f80c4);
  const mkSeats = (w, rows, d, h) => { const g = new THREE.Group(); scene.add(g); for (let k = 0; k < rows; k++) { const b = kit.box(g, [w, h * (k + 1), d], 0, [0, 0, -k * d - d / 2], { material: k % 2 ? seatMatA : seatMatA2 }); } return g; };
  const seatsA = mkSeats(92, 7, 2.8, 1.3); seatsA.position.set(BOWL.r0, 0, 0); seatsA.rotation.y = -Math.PI / 2;
  const seatsB = mkSeats(40, 3, 2.0, 1.0); seatsB.position.set(-74, 0, 0); seatsB.rotation.y = Math.PI / 2;
  // lower stands that swing from baseball (angled, out) to football (parallel to touchline)
  const swing = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const g = mkSeats(30, 4, 2.0, 1.0);
    const fx = sx * 46, fz = sz * 22, fr = sx > 0 ? -Math.PI / 2 : Math.PI / 2;   // football pose: front edge on the touchline side
    const phi = Math.atan2(fx, fz), bx = Math.sin(phi) * 75, bz = Math.cos(phi) * 75; let br = phi + Math.PI;
    while (br - fr > Math.PI) br -= Math.PI * 2; while (fr - br > Math.PI) br += Math.PI * 2;
    swing.push({ g, f: [fx, fz, fr], b: [bx, bz, br] });
  }
  const seatFans = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 6, 5), cmat(0xffffff), 4 * 4 * 12);
  { let i = 0; const rS = rng(4); for (let s = 0; s < 4; s++) for (let k = 0; k < 4; k++) for (let j = 0; j < 12; j++) seatFans.setColorAt(i++, _c.set([0xffffff, 0xf2c14e, 0xe86a5c, 0x6cc3a0][Math.floor(rS() * 4)])); }
  seatFans.frustumCulled = false; scene.add(seatFans);
  // in-dome grass that dies (S4-S5)
  const inGrassMat = new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.95, color: 0xffffff });
  const inGrass = new THREE.Mesh(new THREE.PlaneGeometry(120, 85), inGrassMat); inGrass.rotation.x = -Math.PI / 2; inGrass.position.y = 0.2; inGrass.receiveShadow = true; scene.add(inGrass);
  const deadMat = new THREE.MeshStandardMaterial({ map: pitchTexture('#8a6a3a', '#a07e48'), roughness: 1, transparent: true, opacity: 0, depthWrite: false });
  const dead = new THREE.Mesh(new THREE.PlaneGeometry(120, 85), deadMat); dead.rotation.x = -Math.PI / 2; dead.position.y = 0.25; scene.add(dead);
  const tufts = [], rT = rng(14);
  for (let n = 0; n < 700; n++) tufts.push({ x: (rT() - 0.5) * 116, z: (rT() - 0.5) * 82, s: 0.6 + rT() * 0.6, ph: rT() * 6 });
  const tuftMat = kit.mat(0x5fae3c, { unique: true });
  const tuftMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.3, 0.9, 4), tuftMat, tufts.length); scene.add(tuftMesh);

  // ---------------- stadium B (second one, naive plan) ----------------
  const stB = new THREE.Group(); stB.position.set(-275, 0, 0); scene.add(stB);
  buildBowl(stB, false);
  const pitchB = new THREE.Mesh(new THREE.PlaneGeometry(120, 85), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.95 })); pitchB.rotation.x = -Math.PI / 2; pitchB.position.y = 0.05; stB.add(pitchB);
  const fieldB = new THREE.Mesh(new THREE.CircleGeometry(BOWL.r0 + 0.5, 64), kit.mat(0x58a84a)); fieldB.rotation.x = -Math.PI / 2; fieldB.position.y = 0.02; stB.add(fieldB);
  // snow piles inside both (S2)
  const snowMat = kit.mat(0xf7f9fb, { unique: true });
  const pileA = new THREE.Mesh(new THREE.CylinderGeometry(BOWL.r0, BOWL.r0, 1, 64), snowMat); scene.add(pileA);
  const pileB = pileA.clone(); stB.add(pileB);
  const shovelers = [];
  for (let n = 0; n < 12; n++) { const p = tint(kit, kit.person(scene, [0, 0, 0], 1.4), [0xe86a5c, 0xf2c14e, 0x4f8fd6][n % 3], 0x2b2b2b); kit.rod(p, [0.2, 0.9, 0], [0.9, 0.1, 0.4], 0.05, 0x6b4a2b); kit.box(p, [0.5, 0.05, 0.5], 0x9aa1a8, [0.95, 0.05, 0.42]); shovelers.push({ p, x: -30 + (n % 6) * 12, z: -14 + Math.floor(n / 6) * 26, ph: n * 0.7 }); }
  const flung = [], rS = rng(3); for (let n = 0; n < 160; n++) flung.push({ s: n % 12, ph: rS(), dx: rS() - 0.5, dz: rS() - 0.5 });
  const flungMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.35, 0), snowMat, flung.length); flungMesh.frustumCulled = false; scene.add(flungMesh);

  // ---------------- outdoor arena + the hovering pitch ----------------
  const OX = 235;
  const yard = kit.box(scene, [320, 0.06, 104], 0xb9bcc0, [OX - 100, 0, 0]); yard.material = kit.mat(0xb9bcc0, { unique: true });
  for (const z of [-30, -10, 10, 30]) kit.box(scene, [300, 0.1, 0.6], 0x7a7f86, [OX - 100, 0.04, z]);   // wheel tracks
  const outStand = standBlock(kit, scene, 112, 6, 2.6, 1.2, 0x3d6fb4, 0x5a8bd0); outStand.position.set(OX, 0, -54);
  const endStand = standBlock(kit, scene, 80, 6, 2.6, 1.2, 0x3d6fb4, 0x5a8bd0); endStand.position.set(304, 0, 0); endStand.rotation.y = -Math.PI / 2;
  const railY = 7.2 + 1.05, railX = 304 + 6 * 2.6 - 1.2;
  kit.rod(scene, [railX, railY, -40], [railX, railY, 40], 0.09, 0x6d7378);
  for (let z = -40; z <= 40; z += 4) kit.rod(scene, [railX, 7.2, z], [railX, railY, z], 0.06, 0x6d7378);
  const outFans = [], rO = rng(19);
  for (let n = 0; n < 260; n++) { const k = Math.floor(rO() * 6); if (n < 170) outFans.push({ x: OX - 54 + rO() * 108, z: -54 - k * 2.6 - 1.3, y: 1.2 * (k + 1) }); else outFans.push({ x: 304 + k * 2.6 + 1.3, z: -38 + rO() * 76, y: 1.2 * (k + 1) }); }
  const outBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.4, 1.3, 6), kit.mat(0xffffff, { unique: true }), outFans.length);
  const outHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), kit.mat(0x2b2b2b), outFans.length);
  outFans.forEach((f, i) => outBody.setColorAt(i, _c.set([0xffffff, 0xf2c14e, 0x4f8fd6, 0xe86a5c, 0x6cc3a0][i % 5])));
  outBody.frustumCulled = outHead.frustumCulled = false; scene.add(outBody, outHead);

  const tray = new THREE.Group(); scene.add(tray);
  const body = new THREE.Group(); tray.add(body);
  const TH = 1.3;
  kit.box(body, [120, TH - 0.35, 85], 0x9aa0a6, [0, 0.35, 0]);
  kit.box(body, [120.2, 0.35, 85.2], 0x4d545b, [0, 0, 0]);                  // dark skirt (air chamber)
  for (let x = -56; x <= 56; x += 4) for (const s of [-1, 1]) kit.box(body, [1.2, 0.5, 0.25], 0x30363c, [x, 0.55, s * 42.6]);
  for (let z = -40; z <= 40; z += 4) for (const s of [-1, 1]) kit.box(body, [0.25, 0.5, 1.2], 0x30363c, [s * 60.1, 0.55, z]);
  for (let x = -50; x <= 50; x += 10) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 12), kit.mat(0x1d1f22)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0, s * 42.2); body.add(w); }
  const pitchTop = new THREE.Mesh(new THREE.PlaneGeometry(120, 85), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.95 })); pitchTop.rotation.x = -Math.PI / 2; pitchTop.position.y = TH + 0.01; pitchTop.receiveShadow = true; body.add(pitchTop);
  for (const s of [-1, 1]) {
    const gx = s * 56.2;
    kit.rod(body, [gx, TH, -3.66], [gx, TH + 2.44, -3.66], 0.12, 0xffffff); kit.rod(body, [gx, TH, 3.66], [gx, TH + 2.44, 3.66], 0.12, 0xffffff);
    kit.rod(body, [gx, TH + 2.44, -3.66], [gx, TH + 2.44, 3.66], 0.12, 0xffffff);
    const net = kit.box(body, [2, 2.4, 7.3], 0xffffff, [gx + s * 1.1, TH, 0], { transparent: true, opacity: 0.35 }); net.castShadow = false;
  }
  // grass tufts on the tray edge (close shots)
  const edgeT = []; for (let x = -59; x <= 59; x += 0.9) for (const s of [-1, 1]) edgeT.push([x + rT() * 0.4, s * (42.1 - rT() * 0.8)]);
  const edgeMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.5, 4), kit.mat(0x4caa40), edgeT.length);
  edgeT.forEach(([x, z], i) => { _o.position.set(x, TH + 0.2, z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 0.7 + rT() * 0.6, 1); _o.updateMatrix(); edgeMesh.setMatrixAt(i, _o.matrix); }); body.add(edgeMesh);
  // sprinklers + groundskeeper + football players
  const sprinklers = [[-30, -20], [30, 20], [0, -25], [-30, 22], [30, -22]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, TH, z); body.add(g); kit.rod(g, [0, 0, 0], [0, 0.6, 0], 0.08, 0x777777); const arm = kit.box(g, [2.4, 0.12, 0.12], 0x555555, [0, 0.6, 0]); return { g, arm }; });
  const spray = [], rW = rng(6); for (let n = 0; n < 300; n++) spray.push({ s: n % 5, ph: rW(), a: rW() * 6.28 });
  const sprayMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), spray.length); sprayMesh.frustumCulled = false; body.add(sprayMesh);
  const mower = new THREE.Group(); body.add(mower); kit.box(mower, [1.4, 0.8, 1.0], 0xe8402f, [0, TH, 0]); tint(kit, kit.person(mower, [1.6, TH, 0], 1.1), 0x2f8f4f, 0x2b2b2b);
  const fPlayers = []; for (let n = 0; n < 20; n++) { const p = tint(kit, kit.person(body, [0, TH, 0], 1.6), n % 2 ? 0xe8402f : 0xf6f2e6, 0x2b2b2b); fPlayers.push({ p, x: (n % 10) * 10 - 45, z: (Math.floor(n / 10) - 0.5) * 30 + (n % 3) * 8, ph: n }); }
  const fBall = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(0xffffff)); body.add(fBall);
  // dimension lines (S7)
  const dimMat = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const dimL = kit.rod(scene, [OX - 60, 3, 46], [OX + 60, 3, 46], 0.5, 0, { material: dimMat });
  const dimW = kit.rod(scene, [OX - 63, 3, 42.5], [OX - 63, 3, -42.5], 0.5, 0, { material: dimMat });
  const dimCaps = [[OX - 60, 3, 46], [OX + 60, 3, 46], [OX - 63, 3, 42.5], [OX - 63, 3, -42.5]].map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), dimMat); m.position.set(...p); scene.add(m); return m; });
  // stack of cars (S8)
  const stack = [];
  for (let l = 0; l < 6; l++) for (let i = 0; i < 12 - l; i++) for (let j = 0; j < 4; j++) stack.push({ l, p: [OX - 26 + (i + l * 0.5) * 4.6, 0.45 + l * 1.75, 56 + j * 2.4], c: P.cars[(i * 3 + j * 5 + l) % 7] });
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.9, 1.8), kit.mat(0xffffff, { unique: true }), stack.length);
  const carCab = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.8, 1.6), kit.mat(0x2d3a46), stack.length);
  stack.forEach((s, i) => carBody.setColorAt(i, _c.set(s.c))); carBody.castShadow = carCab.castShadow = true; carBody.frustumCulled = carCab.frustumCulled = false; scene.add(carBody, carCab);
  // air jets (S9-S12)
  const jets = [], rJ = rng(8); for (let n = 0; n < 1500; n++) { const e = rJ(); jets.push({ e, u: rJ(), sp: 0.7 + rJ() * 0.6, h: rJ() }); }
  const jetMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.9 }), jets.length); jetMesh.frustumCulled = false; scene.add(jetMesh);
  // air blowers along the edge (S9-S11)
  const comps = [OX - 50, OX - 25, OX, OX + 25].map(x => { const g = new THREE.Group(); g.position.set(x, 0, 54); scene.add(g); kit.box(g, [4.5, 2.6, 3.2], 0x2f6fb4, [0, 0, 0]); kit.box(g, [4.7, 0.3, 3.4], 0x1f4f8a, [0, 2.6, 0]); for (let k = 0; k < 5; k++) kit.box(g, [0.15, 1.6, 3.3], 0x1d2a38, [-1.6 + k * 0.8, 0.5, 0]); const fan = kit.box(g, [2.2, 0.12, 0.3], 0x222222, [0, 2.95, 0], { center: true }); const hose = kit.rod(scene, [x, 0.6, 52.4], [x, 0.35, 42.9], 0.35, 0x30363c); return { g, fan, hose }; });
  // yellow gap marker (S10)
  const gapBar = kit.rod(scene, [OX + 14, 0.02, 43.2], [OX + 14, 0.5, 43.2], 0.09, 0, { material: dimMat });
  const gapCaps = [0, 1].map(() => kit.box(scene, [0.9, 0.06, 0.25], 0, [OX + 14, 0, 43.2], { material: dimMat, center: true }));
  // workers walking alongside
  const crew = []; for (let n = 0; n < 8; n++) crew.push({ p: tint(kit, kit.person(scene, [0, 0, 0], 1.2), 0xf28c28, 0xf2c14e), dx: -50 + (n % 4) * 30, s: n < 4 ? 1 : -1 });

  // ---------------- weather ----------------
  const flakes = [], rK = rng(31); for (let n = 0; n < 1600; n++) flakes.push([rK() * 60, rK() * 40, rK() * 60, 0.6 + rK() * 0.8]);
  const flakeMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), flakes.length); flakeMesh.frustumCulled = false; scene.add(flakeMesh);
  const rain = [], rR = rng(41); for (let n = 0; n < 500; n++) rain.push({ x: (rR() - 0.5) * 230, z: (rR() - 0.5) * 210, ph: rR() });
  const rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 3.5, 0.25), new THREE.MeshBasicMaterial({ color: 0x8fc4e8 }), rain.length); rainMesh.frustumCulled = false; scene.add(rainMesh);
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(16 + (n % 4) * 5, 0), kit.mat(0x9aa3ad)); m.position.set(-110 + n * 17, 118 + (n % 3) * 6, -30 + (n % 5) * 14); clouds.add(m); }
  const glowTex = glowTexture();
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, fog: false, color: 0xfff1b5 })); sun.scale.set(150, 150, 1); scene.add(sun);
  // plaza crowd heading in (S15+)
  const goers = []; for (let n = 0; n < 160; n++) goers.push({ x: (r0() - 0.5) * 90, off: r0() * 190, v: 1.6 + r0() * 0.8 });
  const goBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.4, 1.3, 6), kit.mat(0xffffff, { unique: true }), goers.length);
  const goHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), kit.mat(0x2b2b2b), goers.length);
  goers.forEach((g, i) => goBody.setColorAt(i, _c.set(P.cars[i % 7]))); goBody.frustumCulled = goHead.frustumCulled = false; scene.add(goBody, goHead);
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  [fanBody, fanHead, tuftMesh].forEach(m => (m.frustumCulled = false));

  // ---------------- overlays (HUD, kept out of the 42-58% caption band) ----------------
  const L = (txt, h = 4, o = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const B = txt => { const s = kit.bubble(scene, txt, [0, 0, 0], 3); s.center.set(0.5, 0.5); s.visible = false; return s; };
  const TOP = 0.72, BOT = -0.72;
  const huds = [
    [L('≈ 5 m OF SNOW A YEAR', 4), T0(0) + 2.9, T1(0) + 0.1, 0, TOP, 0.09],
    [L('FOOTBALL', 4), T0(1) + 1.2, T0(2), -0.45, TOP, 0.085],
    [L('BASEBALL', 4), T0(1) + 1.8, T0(2), 0.45, TOP, 0.085],
    [L('2× THE COST', 4, { color: '#ffe08a', stroke: '#6a4a00' }), T0(2) + 1.3, T0(3), 0, TOP, 0.09],
    [L('2× THE SNOW', 4, { color: '#ffffff', stroke: '#1f6fa8' }), T0(2) + 2.6, T0(3), 0, BOT, 0.09],
    [L('ARTIFICIAL TURF', 4), T0(3) + 2.4, T0(4), 0, TOP, 0.09],
    [L('NEEDS SUN + RAIN', 4, { color: '#ffffff', stroke: '#1f6fa8' }), T0(4) + 1.6, T0(5), 0, TOP, 0.09],
    [L('NO SUN = DEAD GRASS', 4, { color: '#ffd9a0', stroke: '#5a3410' }), T0(5) + 1.0, T0(6), 0, TOP, 0.09],
    [L('IT LIVES OUTSIDE', 4), T0(6) + 1.8, T0(7), 0, TOP, 0.09],
    [L('120 m', 4), T0(7) + 2.6, T0(8), 0, TOP, 0.1],
    [L('85 m', 4), T0(7) + 3.6, T0(8), 0, BOT, 0.1],
    [L('8,300 t', 4, { color: '#ffffff', stroke: '#c0392b' }), T0(8) + 1.4, T0(9), 0, TOP, 0.11],
    [L('> 4,000 CARS', 4), T0(8) + 2.6, T0(9), 0, BOT, 0.09],
    [L('AIR CUSHION', 4, { color: '#ffffff', stroke: '#1f6fa8' }), T0(9) + 1.6, T0(10), 0, TOP, 0.09],
    [L('7.5 cm', 4), T0(10) + 1.0, T0(11), 0, TOP, 0.11],
    [L('-90% WEIGHT', 4, { color: '#ffffff', stroke: '#1f6fa8' }), T0(10) + 2.6, T0(11), 0, BOT, 0.09],
    [L('4 m / MINUTE', 4), T0(11) + 2.0, T0(12), 0, TOP, 0.09],
    [B('Make way!'), T0(12) + 1.6, T0(13), 0, 0.7, 0.12],
    [L('90°', 4), T0(13) + 2.2, T0(14), 0, TOP, 0.12],
    [L('≈ 2,000 SEATS FOLD AWAY', 4), T0(14) + 2.4, T0(15), 0, TOP, 0.085],
    [L('≈ 2 HOURS', 4), T0(15) + 1.4, T0(16), 0, TOP, 0.1],
    [L('ROOF STAYS SHUT', 4, { color: '#ffffff', stroke: '#1f6fa8' }), T0(15) + 2.8, T0(16), 0, BOT, 0.09],
    [L('SAPPORO DOME', 4), T0(16) + 0.4, T0(17), 0, TOP, 0.1],
    [L('Sapporo, Hokkaido', 4, { weight: 700 }), T0(16) + 1.0, T0(17), 0, BOT, 0.075],
  ];
  const nextB = B('Next?');

  // ---------------- tray motion ----------------
  const trayX = t => t < T0(11) + 0.5 ? OX : t < T0(12) ? lerp(OX, 178, prog(t, T0(11) + 0.5, T1(11) - T0(11) - 0.3, ease.linear)) : lerp(178, 0, prog(t, T0(12), D(12) + 0.1, ease.linear));
  const trayRot = t => prog(t, T0(13) + 0.4, 3.0, ease.inOut) * Math.PI / 2;
  const hover = t => prog(t, T0(10) + 0.6, 1.6, ease.inOut) * (1 - prog(t, T0(13) + 3.5, 0.5));
  const airOn = t => t >= T0(9) + 0.4 && t < T0(13) + 3.6;
  const season = t => (t < T0(4) || t >= T0(15) ? 1 : 0);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    const sn = season(t);
    groundMat.color.copy(SUMMER).lerp(SNOW, sn); yard.material.color.set(0xb9bcc0).lerp(SNOW, sn * 0.9);
    snowCaps.forEach(m => (m.visible = sn > 0.5));
    // street life
    walkers.forEach((w, n) => { const z = 340 + ((((w.z0 - 340) + w.v * t) % 600) + 600) % 600; w.g.position.set(w.x, Math.abs(Math.sin(t * 6 + n)) * 0.1, z); w.g.visible = t < T0(1); });
    plough.position.set(-6.3, 0, 470 + 14 * t); plough.visible = t < T0(1);
    traffic.forEach(c => { const z = 340 + ((((c.z0 - 340) + c.v * t) % 600) + 600) % 600; c.g.position.set(c.x, 0, z); c.g.visible = t < T0(1); });

    // stadium A rises in S1; cap drops in S3
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.15, 1.6, ease.out);
    bowlA.visible = rise > 0.001; bowlA.scale.y = Math.max(0.001, rise);
    stB.visible = t >= T0(1) && t < T0(4);
    const sink = prog(t, T0(3) + 0.2, 1.4, ease.in);
    stB.scale.y = Math.max(0.001, rise * (1 - sink)); stB.position.y = -2 * sink;
    const fanOn = rise > 0.05 && t >= T0(1);
    fanBody.visible = fanHead.visible = fanOn; if (fanOn) setFans(t, rise);
    const capK = prog(t, T0(3) + 1.0, 1.3, ease.in);
    cap.visible = ridge.visible = t >= T0(3) + 1.0 && !(t >= T0(13) && t < T0(14));
    cap.position.y = ridge.position.y = DOME.wallH + 160 * (1 - capK);
    // snow piles (S2)
    const pk = t >= T0(2) && t < T0(3) + 1.6 ? prog(t, T0(2) + 0.2, 2.2, ease.out) : 0;
    pileA.visible = pileB.visible = pk > 0; pileA.scale.y = pileB.scale.y = Math.max(0.01, pk * 3); pileA.position.y = pileB.position.y = pk * 1.5;
    shovelers.forEach((s, n) => { s.p.visible = pk > 0 && t < T0(3); s.p.position.set(s.x, pk * 3, s.z); s.p.rotation.set(0, n + Math.sin(t * 5 + s.ph) * 0.5, Math.sin(t * 8 + s.ph) * 0.25); });
    flungMesh.visible = pk > 0 && t < T0(3);
    if (flungMesh.visible) { flung.forEach((f, i) => { const s = shovelers[f.s], u = (t * 1.3 + f.ph) % 1; _o.position.set(s.x + 1 + f.dx * 8 * u, pk * 3 + 1 + 6 * u * (1 - u) * 2, s.z + f.dz * 8 * u); _o.rotation.set(t, t, 0); _o.scale.setScalar(1 - u * 0.5); _o.updateMatrix(); flungMesh.setMatrixAt(i, _o.matrix); }); flungMesh.instanceMatrix.needsUpdate = true; }
    // baseball players (S3)
    players.forEach((p, n) => { p.visible = t >= T0(3) + 2.0 && t < T0(4); p.scale.setScalar(1.5 * prog(t, T0(3) + 2.0 + n * 0.06, 0.4, ease.back) + 0.001); p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.3; });

    diamond.forEach(o => (o.visible = t < T0(13) + 3.2));
    // cutaway on interior shots
    cut.constant = (t >= T0(4) && t < T0(7)) || (t >= T0(14) && t < T0(15)) ? 0 : 1e4;

    // S4-S5 grass inside dies, S6 it shrinks away
    const gOn = t >= T0(4) && t < T0(6) + 1.4;
    inGrass.visible = tuftMesh.visible = gOn;
    const gin = prog(t, T0(4) + 0.2, 0.8, ease.back) * (1 - prog(t, T0(6) + 0.2, 1.0, ease.in));
    inGrass.scale.set(Math.max(0.001, gin), Math.max(0.001, gin), 1); dead.scale.copy(inGrass.scale); dead.visible = gOn;
    const die = prog(t, T0(5) + 0.2, D(5) - 0.4);
    deadMat.opacity = die; tuftMat.color.set(0x5fae3c).lerp(_c.set(0x8b6a3a), die);
    if (gOn) { tufts.forEach((f, i) => { const h = f.s * (1 - 0.7 * die) * gin; _o.position.set(f.x * gin, 0.2 + h * 0.45, f.z * gin); _o.rotation.set(die * 1.0 * Math.sin(f.ph), 0, die * 1.0 * Math.cos(f.ph) + Math.sin(t * 2 + f.ph) * 0.15); _o.scale.set(1, Math.max(0.01, h), 1); _o.updateMatrix(); tuftMesh.setMatrixAt(i, _o.matrix); }); tuftMesh.instanceMatrix.needsUpdate = true; }
    // rain + clouds + sun above the dome (S4-S5)
    const rOn = t >= T0(4) && t < T0(6);
    rainMesh.visible = clouds.visible = rOn;
    clouds.position.x = rOn ? (t - T0(4)) * 3 : 0;
    if (rOn) { rain.forEach((r, i) => { const top = 112, bot = skinY(r.x, r.z); const u = (t * 1.6 + r.ph) % 1; _o.position.set(r.x, lerp(top, bot, u), r.z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); rainMesh.setMatrixAt(i, _o.matrix); }); rainMesh.instanceMatrix.needsUpdate = true; }
    sun.visible = (t >= T0(4) && t < T0(8)); sun.position.set(-160, 150 + Math.sin(t) * 2, -260);

    // tray
    tray.visible = t >= T0(6) + 1.3;
    const ts = prog(t, T0(6) + 1.3, 0.7, ease.back);
    tray.scale.set(Math.max(0.001, ts), Math.max(0.001, ts), Math.max(0.001, ts));
    tray.position.set(trayX(t), 0, 0); tray.rotation.y = trayRot(t);
    body.position.y = hover(t) * 0.45;                                  // 7.5 cm, drawn larger so it reads
    sprinklers.forEach((s, n) => { s.g.visible = t < T0(9); s.arm.rotation.y = t * 3 + n; });
    sprayMesh.visible = t < T0(9) && t >= T0(6);
    if (sprayMesh.visible) { spray.forEach((p, i) => { const s = sprinklers[p.s].g.position, u = (t * 0.9 + p.ph) % 1, a = p.a + t * 3; _o.position.set(s.x + Math.cos(a) * u * 9, s.y + 0.6 + 5 * u * (1 - u) * 2, s.z + Math.sin(a) * u * 9); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); sprayMesh.setMatrixAt(i, _o.matrix); }); sprayMesh.instanceMatrix.needsUpdate = true; }
    mower.visible = t < T0(9); mower.position.set(-50 + ((t * 4) % 100), 0, 7.5 + 5.3 * Math.floor(((t * 4) / 100) % 3));
    // football players come out in S14+
    const fpOn = t >= T0(14) + 1.6;
    fPlayers.forEach((f, n) => { f.p.visible = fpOn; f.p.position.set(f.x + Math.sin(t * 0.9 + f.ph) * 6, TH + Math.abs(Math.sin(t * 9 + n)) * 0.3, f.z + Math.cos(t * 0.7 + f.ph * 1.3) * 5); });
    fBall.visible = fpOn; fBall.position.set(Math.sin(t * 1.3) * 20, TH + 0.5 + Math.abs(Math.sin(t * 3)) * 2, Math.cos(t * 0.9) * 12);
    // dimension lines (S7)
    const dOn = t >= T0(7) && t < T0(8);
    kit.growRod(dimL, dOn ? prog(t, T0(7) + 1.6, 1.0) : 0);
    kit.growRod(dimW, dOn ? prog(t, T0(7) + 2.8, 0.8) : 0);
    dimCaps.forEach((m, n) => (m.visible = dOn && t > T0(7) + (n < 2 ? 1.6 + n : 2.8 + (n - 2) * 0.8)));
    // car stack (S8)
    const cOn = t >= T0(8) && t < T0(9);
    carBody.visible = carCab.visible = cOn;
    if (cOn) { stack.forEach((s, i) => { const k = prog(t, T0(8) + 0.1 + s.l * 0.3 + (i % 7) * 0.03, 0.4, ease.back); _o.rotation.set(0, 0, 0); _o.position.set(s.p[0], s.p[1] + 8 * (1 - clamp(k)), s.p[2]); _o.scale.setScalar(Math.max(0.001, k)); _o.updateMatrix(); carBody.setMatrixAt(i, _o.matrix); _o.position.y += 0.85 * k; _o.updateMatrix(); carCab.setMatrixAt(i, _o.matrix); }); carBody.instanceMatrix.needsUpdate = carCab.instanceMatrix.needsUpdate = true; }
    // air jets from under the edges
    const aOn = airOn(t);
    jetMesh.visible = aOn;
    if (aOn) {
      const ramp = prog(t, T0(9) + 0.4, 0.8), tx = trayX(t), rot = trayRot(t), c = Math.cos(rot), s = Math.sin(rot);
      jets.forEach((j, i) => {
        const u = (t * j.sp + j.u) % 1; const per = j.e * 410; let lx, lz, nx, nz;
        if (per < 120) { lx = per - 60; lz = 42.5; nx = 0; nz = 1; } else if (per < 205) { lx = 60; lz = per - 162.5; nx = 1; nz = 0; } else if (per < 325) { lx = per - 265; lz = -42.5; nx = 0; nz = -1; } else { lx = -60; lz = per - 367.5; nx = -1; nz = 0; }
        const d = u * 9 * ramp; lx += nx * d; lz += nz * d;
        _o.position.set(tx + lx * c + lz * s, 0.15 + u * 1.6 * j.h, -lx * s + lz * c); _o.rotation.set(t * 3 + i, t, 0); _o.scale.setScalar(Math.max(0.001, (0.6 + u * 2.2) * ramp * (1 - u * 0.6) * (t >= T0(10) && t < T0(11) ? 0.35 : 1))); _o.updateMatrix(); jetMesh.setMatrixAt(i, _o.matrix);
      });
      jetMesh.instanceMatrix.needsUpdate = true;
    }
    // door + retractable seats
    const dOpen = prog(t, T0(11) + 0.1, 1.4, ease.inOut) * (1 - prog(t, T0(14) + 0.2, 1.4, ease.inOut));
    doors.forEach(d => (d.position.y = d.userData.y0 - 12.3 * dOpen));
    const fA = prog(t, T0(11) + 0.1, 1.0) * (1 - prog(t, T0(14) + 0.4, 1.2));
    seatsA.scale.y = Math.max(0.03, 1 - fA); seatsA.position.x = BOWL.r0 + 18 * fA;
    const fB = prog(t, T0(14) + 1.8, 1.0);
    seatsB.scale.y = Math.max(0.03, 1 - fB); seatsB.position.x = -74 - 8 * fB;
    seatsA.visible = seatsB.visible = t >= T0(3);
    const sw = prog(t, T0(14) + 0.3, 1.8, ease.inOut);
    let si = 0;
    swing.forEach((s, n) => {
      s.g.visible = t >= T0(3);
      const x = lerp(s.b[0], s.f[0], sw), z = lerp(s.b[1], s.f[1], sw), r = lerp(s.b[2], s.f[2], sw);
      s.g.position.set(x, 0, z); s.g.rotation.y = r;
      for (let k = 0; k < 4; k++) for (let j = 0; j < 12; j++) {
        const lx = -13.5 + j * 2.45, lz = -k * 2 - 1, cr = Math.cos(r), sr = Math.sin(r);
        _o.position.set(x + lx * cr + lz * sr, (k + 1) * 1.0 + 0.45 + Math.max(0, Math.sin(t * 7 + j + k)) * 0.2, z - lx * sr + lz * cr); _o.rotation.set(0, 0, 0); _o.scale.setScalar(s.g.visible ? 1 : 0.001); _o.updateMatrix(); seatFans.setMatrixAt(si++, _o.matrix);
      }
    });
    seatFans.instanceMatrix.needsUpdate = true; seatFans.visible = t >= T0(3);
    // outdoor stand fans + crew
    outFans.forEach((f, i) => { const y = f.y + Math.max(0, Math.sin(t * 6 + i)) * (t >= T0(12) && t < T0(13) ? 0.6 : 0.2); _o.rotation.set(0, 0, 0); _o.scale.setScalar(t >= T0(6) && t < T0(15) ? 1 : 0.001); _o.position.set(f.x, y + 0.65, f.z); _o.updateMatrix(); outBody.setMatrixAt(i, _o.matrix); _o.position.y = y + 1.55; _o.updateMatrix(); outHead.setMatrixAt(i, _o.matrix); });
    outBody.instanceMatrix.needsUpdate = outHead.instanceMatrix.needsUpdate = true;
    const gOnB = t >= T0(10) && t < T0(11); gapBar.visible = gapCaps[0].visible = gapCaps[1].visible = gOnB;
    if (gOnB) { const h = Math.max(0.02, body.position.y); gapBar.scale.y = h; gapCaps[0].position.y = 0.02; gapCaps[1].position.y = h; }
    comps.forEach((c, n) => { c.g.visible = c.hose.visible = t >= T0(9) && t < T0(11); c.g.position.y = t >= T0(9) ? Math.abs(Math.sin(t * 37 + n)) * 0.06 : 0; c.fan.rotation.y = t * (t >= T0(9) ? 25 : 1) + n; });
    const crewOn = t >= T0(9) && t < T0(13) && !(t >= T0(10) && t < T0(11));
    crew.forEach((c, n) => { c.p.visible = crewOn; c.p.position.set(trayX(t) + c.dx, Math.abs(Math.sin(t * 7 + n)) * 0.15, c.s * 45.5); c.p.rotation.y = -Math.PI / 2; });
    // plaza crowd
    const gOnP = t >= T0(15);
    goBody.visible = goHead.visible = gOnP;
    if (gOnP) { goers.forEach((g, i) => { const z = 300 - ((g.off + g.v * t * 4) % 185); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.position.set(g.x * (0.4 + 0.6 * (z - 115) / 185), 0.65 + Math.abs(Math.sin(t * 7 + i)) * 0.12, z); _o.updateMatrix(); goBody.setMatrixAt(i, _o.matrix); _o.position.y += 0.9; _o.updateMatrix(); goHead.setMatrixAt(i, _o.matrix); }); goBody.instanceMatrix.needsUpdate = goHead.instanceMatrix.needsUpdate = true; }

    // Gus: rides the pitch in S12, final perch on the outdoor stand rail
    let gv = false;
    if (t >= T0(12) && t < T0(13)) {
      gv = true; const k = prog(t, T0(12), 0.9, ease.out);
      gus.scale.setScalar(2.2);
      gus.position.set(trayX(t) - 46, TH + body.position.y + lerp(9, 0, k), lerp(-6, 0, k));
      gus.rotation.set(0, Math.PI + Math.sin(t * 2.5) * 0.15, 0);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) { const w = gus.children.filter(o => o.userData.side); w.forEach(p => (p.rotation.x = p.userData.side > 0 ? -0.4 - 0.9 * (0.5 + 0.5 * Math.sin(t * 9)) : 0.15 * p.userData.side)); gus.position.y += Math.abs(Math.sin(t * 4.5)) * 0.25; }
    } else if (t >= T0(17)) {
      gv = true; const k = prog(t, T0(17), 0.8, ease.out);
      gus.scale.setScalar(2.2);
      gus.position.set(railX + lerp(-3, 0, k), railY + lerp(1.2, 0, k), lerp(-16, 0, k));
      gus.rotation.set(0, 0.3 + (k > 0.98 ? Math.sin(t * 2.2) * 0.12 : 0), 0);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) { gus.children.filter(o => o.userData.side).forEach(p => (p.rotation.x = p.userData.side * (0.2 + 0.35 * Math.max(0, Math.sin(t * 5)))));  gus.position.y += Math.abs(Math.sin(t * 3)) * 0.08; }
    }
    gus.visible = gv;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [-4.5, 2.6, 640], look: [-1, 4, 560] }, to: { pos: [3.5, 4.2, 430], look: [0, 6, 330] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), orbit: { center: [-135, 0, 0], radius: 440, radius2: 360, height: 150, height2: 120, a0: 0.35, a1: -0.05, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-36, 12, 44], look: [0, 4, -12] }, to: { pos: [22, 8, 34], look: [4, 3, -14] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(3), from: { pos: [120, 110, 300], look: [-60, 20, 0] }, to: { pos: [80, 70, 240], look: [-20, 15, 0] }, push: 0, drift: 0.25 })
    .add({ t0: T0(4), from: { pos: [-70, 46, 200], look: [0, 16, -10] }, to: { pos: [34, 9, 62], look: [-4, 2, -18] }, push: 0, drift: 0.25 })
    .follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: V3(-20, 40, 175).lerp(V3(160, 46, 175), k).toArray(), look: V3(0, 4, -10).lerp(V3(OX, 0, 0), k).toArray() }; })
    .add({ t0: T0(7), orbit: { center: [OX, 0, 0], radius: 98, radius2: 74, height: 24, height2: 10, a0: -0.6, a1: 0.75, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [OX - 70, 12, 118], look: [OX - 4, 6, 52] }, to: { pos: [OX + 34, 16, 112], look: [OX + 2, 5, 48] }, push: 0, drift: 0.15 })
    .add({ t0: T0(9), from: { pos: [OX - 98, 6, 57], look: [OX - 36, 0.8, 42] }, to: { pos: [OX - 60, 2.6, 47.5], look: [OX - 24, 0.8, 41] }, push: 0, drift: 0.1 })
    .add({ t0: T0(10), from: { pos: [OX + 4, 1.1, 50], look: [OX + 11, 0.6, 42.5] }, to: { pos: [OX + 15.5, 0.8, 45.8], look: [OX + 14, 0.4, 43] }, push: 0, drift: 0.1 })
    .follow(T0(11), (t, u) => { const fx = trayX(t) - 60; return { pos: [fx + lerp(18, 9, u), lerp(5, 3.8, u), lerp(66, 60, u)], look: [fx - 22, 3.5, 6] }; })
    .follow(T0(12), (t, u) => { const gx = trayX(t) - 46; return { pos: [gx + lerp(11.5, 9, u), TH + lerp(4.4, 3.8, u), lerp(4.5, 2.5, u)], look: [gx - 8, TH + 6.3, -0.5] }; })
    .follow(T0(13), (t, u) => { const a = lerp(0.3, 1.2, u); return { pos: [Math.sin(a) * 50, lerp(235, 200, u), Math.cos(a) * 50], look: [0, 0, 0] }; })
    .add({ t0: T0(14), from: { pos: [-5, 16, 72], look: [-58, 2, 0] }, to: { pos: [-22, 10, 48], look: [-62, 2, -6] }, push: 0, drift: 0.25 })
    .add({ t0: T0(15), from: { pos: [24, 4.6, 262], look: [0, 22, 0] }, to: { pos: [6, 4.2, 170], look: [0, 26, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 320, radius2: 250, height: 70, height2: 42, a0: -0.25, a1: 0.35, lookY: 22 }, push: 0 })
    .follow(T0(17), (t, u) => { const gp = V3(railX, railY, 0), k = ease.inOut(u); const a = lerp(1.15, 0.22, k), r = lerp(17.5, 11.2, k); const pos = V3(railX + Math.cos(a) * r, railY + 2.0, Math.sin(a) * r); const look = gp.clone().add(V3(0, lerp(4.95, 4.5, k), 0)); return { pos: pos.toArray(), look: look.toArray() }; });

  // weather + HUD after the camera is placed
  dir.post.push(t => {
    const snowing = season(t) > 0.5;
    flakeMesh.visible = snowing;
    if (snowing) {
      const c = camera.position, B = 60;
      flakes.forEach((f, i) => {
        const x = c.x + ((((f[0] + Math.sin(t * f[3] + i) * 1.5) - c.x) % B) + B) % B - B / 2;
        const y = c.y + ((((f[1] - t * 3.2 * f[3]) - c.y) % 40) + 40) % 40 - 20;
        const z = c.z + ((((f[2] + t * 0.8) - c.z) % B) + B) % B - B / 2;
        _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(f[3] * 1.4); _o.updateMatrix(); flakeMesh.setMatrixAt(i, _o.matrix);
      });
      flakeMesh.instanceMatrix.needsUpdate = true;
    }
  });
  dir.post.push(t => huds.forEach(([s, a, b, sx, sy, frac]) => { s.visible = t >= a && t < b; if (s.visible) placeHud(s, camera, sx, sy, frac, prog(t, a, 0.35, ease.back)); }));
  // "Next?" bubble beside Gus's head (lower half, below the caption band)
  const _h = new THREE.Vector3();
  dir.post.push(t => {
    const on = t >= T0(17) + 0.9; nextB.visible = on;
    if (on) { gus.updateMatrixWorld(); _h.set(0.68, 1.35, 0).applyMatrix4(gus.matrixWorld).project(camera); placeHud(nextB, camera, clamp(_h.x + 0.3, -0.6, 0.6), Math.min(_h.y + 0.02, -0.3), 0.11, prog(t, T0(17) + 0.9, 0.35, ease.back)); }
  });
  // punch-zooms on numbers and punchlines
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(9), T0(13), at(/^five/i), at(/^120/), at(/^8/, T0(8)), at(/^4/, T0(8)), at(/^seven/i, T0(10)), at(/^90/, T0(10)), at(/^four/i, T0(11)), at(/^90/, T0(13)), at(/^2/, T0(14)), at(/^two/i, T0(15)), T0(16) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(([, a]) => a < END && sfx.push({ t: a, type: 'pop' }));
  sfx.push({ t: T0(17) + 0.9, type: 'pop' }, { t: T0(3) + 2.3, type: 'thud' }, { t: T0(6), type: 'ding' }, { t: T0(13) + 3.4, type: 'ding' }, { t: T0(6) + 1.4, type: 'thud' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: Gus shots unobstructed
  const occ = []; [bowlA, endStand, outStand].forEach(g => g.traverse(x => x.isMesh && occ.push(x)));
  if (!kit.isClear(occ, [railX + 10, railY + 2.0, 5.2], [railX, railY + 1, 0], 0.5)) console.error('sapporo: final Gus shot may be blocked');
  console.error(`sapporo: ${fans.length} fans, ${stack.length} stacked cars`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

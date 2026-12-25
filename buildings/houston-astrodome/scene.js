// Houston Astrodome — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, placeHud, DOME, domePt, domeY, BOWL, stepR, stepY, memberMesh, facadeTexture, turfTexture, glowTexture, tint, chiller } from './lib.js';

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
  const _o = new THREE.Object3D(), _q = new THREE.Quaternion(), _c = new THREE.Color();

  // ---------------- world: lot, roads, skyline ----------------
  kit.plane(scene, [3000, 3000], 0xa9c98a, [0, -0.05, 0]);
  kit.plane(scene, [560, 560], 0x9a9c9e, [0, -0.02, 0]);                 // the parking lot
  const r0 = rng(3);
  // painted bays
  const bays = [];
  for (let x = -260; x <= 260; x += 3.2) for (const z of [-250, -205, -160, 160, 205, 250]) if (Math.abs(x) > 20) bays.push({ p: [x, 0.02, z], s: [0.15, 0.02, 5] });
  for (let z = -120; z <= 120; z += 3.2) for (const x of [-250, -205, -160, 160, 205, 250]) bays.push({ p: [x, 0.02, z], s: [5, 0.02, 0.15] });
  const inst = (mat, list, geo = new THREE.BoxGeometry(1, 1, 1)) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); if (o.c != null) m.setColorAt(i, _c.set(o.c)); });
    m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };
  inst(kit.mat(0xf1f1ea), bays).castShadow = false;
  // parked cars (instanced bodies + cabins)
  const parked = [];
  for (let x = -256; x <= 256; x += 3.2) for (const z of [-252, -248, -207, -203, -162, -158, 158, 162, 203, 207, 248, 252]) if (Math.abs(x) > 24 && r0() < 0.62) parked.push({ x, z, r: 0 });
  for (let z = -118; z <= 118; z += 3.2) for (const x of [-252, -248, -207, -203, -162, -158, 158, 162, 203, 207, 248, 252]) if (r0() < 0.62) parked.push({ x, z, r: Math.PI / 2 });
  inst(kit.mat(0xffffff), parked.map(c => ({ p: [c.x, 0.35, c.z], s: c.r ? [4.2, 0.9, 1.8] : [1.8, 0.9, 4.2], c: P.cars[Math.floor(r0() * P.cars.length)] })));
  inst(kit.mat(0x2d3a46), parked.map(c => ({ p: [c.x, 1.2, c.z], s: c.r ? [2.3, 0.8, 1.6] : [1.6, 0.8, 2.3] })));
  // light poles
  for (let x = -240; x <= 240; x += 60) for (const z of [-182, 182]) { kit.rod(scene, [x, 0, z], [x, 18, z], 0.3, 0x6d7378); kit.box(scene, [4, 0.8, 1.4], 0xe8e8e0, [x, 18, z]); }
  // highway + moving cars
  kit.box(scene, [3000, 0.3, 26], 0x6e7175, [0, 0, 330]);
  for (let x = -1500; x < 1500; x += 14) kit.box(scene, [6, 0.05, 0.4], 0xf6f2e6, [x, 0.31, 330]);
  const hwy = [];
  for (let n = 0; n < 22; n++) hwy.push({ g: kit.car(scene, [0, 0.3, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0), lane: n % 2 ? 336 : 324, x0: n * 61, v: (n % 2 ? -1 : 1) * (22 + (n % 5) * 3) });
  on(t => hwy.forEach(c => { const x = -700 + (((c.x0 + c.v * t) % 1400) + 1400) % 1400; c.g.position.set(x, 0.3, c.lane); }));
  // downtown skyline to the north
  kit.city(scene, [-420, -900, 380, -620], { seed: 21, minH: 20, maxH: 220, cell: 34, fill: 0.7 });
  kit.city(scene, [-900, -560, 900, -420], { seed: 9, minH: 6, maxH: 26, cell: 30, fill: 0.55 });
  for (let n = 0; n < 140; n++) { const a = r0() * Math.PI * 2, r = 290 + r0() * 120; if (Math.abs(r * Math.sin(a) - 330) < 30) continue; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 2 + r0() * 1.5); }

  // ---------------- the stadium ----------------
  const stadium = new THREE.Group(); scene.add(stadium);
  // field
  const grassMat = kit.mat(0x6fbf4a, { unique: true });
  const field = new THREE.Mesh(new THREE.CircleGeometry(64.5, 72), grassMat); field.rotation.x = -Math.PI / 2; field.position.y = 0.03; field.receiveShadow = true; scene.add(field);
  const HP = V3(0, 0, 44);                                                // home plate
  const dirt = kit.mat(0xc99a68);
  const inf = new THREE.Mesh(new THREE.CircleGeometry(30, 4), dirt); inf.rotation.x = -Math.PI / 2; inf.position.set(0, 0.06, HP.z - 21); scene.add(inf);
  const infG = new THREE.Mesh(new THREE.CircleGeometry(17, 4), grassMat); infG.rotation.x = -Math.PI / 2; infG.position.set(0, 0.09, HP.z - 19.4); scene.add(infG);
  const bases = [[0, HP.z], [19.4, HP.z - 19.4], [0, HP.z - 38.8], [-19.4, HP.z - 19.4]];
  bases.forEach(([x, z]) => kit.box(scene, [1.2, 0.25, 1.2], 0xffffff, [x, 0.08, z]));
  kit.box(scene, [4.5, 0.6, 4.5], 0xc99a68, [0, 0, HP.z - 18.4]);       // mound
  // grass tufts (die in S14)
  const tufts = [], rT = rng(14);
  for (let n = 0; n < 900; n++) { const a = rT() * Math.PI * 2, r = Math.sqrt(rT()) * 62; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) + Math.abs(z - (HP.z - 19.4)) < 24) continue; tufts.push({ x, z, s: 0.5 + rT() * 0.5, ph: rT() * 6 }); }
  const tuftMat = kit.mat(0x5fae3c, { unique: true });
  const tuftMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.6, 4), tuftMat, tufts.length); tuftMesh.castShadow = false; scene.add(tuftMesh);
  const setTufts = (die, t) => tufts.forEach((f, i) => { const h = f.s * (1 - 0.75 * die); _o.position.set(f.x, h * 0.5, f.z); _o.rotation.set(die * 1.1 * Math.sin(f.ph), 0, die * 1.1 * Math.cos(f.ph) + Math.sin(t * 2 + f.ph) * 0.12 * (1 - die)); _o.scale.set(1, h, 1); _o.updateMatrix(); tuftMesh.setMatrixAt(i, _o.matrix); });

  // seating bowl: stepped lathes in three colour tiers
  const bowl = new THREE.Group(); stadium.add(bowl);
  const tierCols = [0xe0663a, 0xd23b3b, 0x3d6fb4];
  for (let tier = 0; tier < 3; tier++) {
    const pts = [], k0 = tier * 6, k1 = k0 + 6;
    pts.push(new THREE.Vector2(stepR(k0) - (tier ? 0 : 2), 0));
    pts.push(new THREE.Vector2(stepR(k0) - (tier ? 0 : 2), stepY(k0)));
    for (let k = k0; k < k1; k++) { pts.push(new THREE.Vector2(stepR(k + 1), stepY(k))); pts.push(new THREE.Vector2(stepR(k + 1), stepY(k + 1))); }
    pts.push(new THREE.Vector2(stepR(k1), 0));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), kit.mat(tierCols[tier], { unique: true })); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; bowl.add(m);
  }
  // back wall above top step, concourse roof ring
  const back = new THREE.Mesh(new THREE.CylinderGeometry(98, 98, 6, 72, 1, true), kit.mat(0xcfccc4)); back.material.side = THREE.DoubleSide; back.position.y = 37.5; bowl.add(back);
  const ringRoof = new THREE.Mesh(new THREE.RingGeometry(97.5, 109, 72), kit.mat(0xe8e4dc)); ringRoof.material.side = THREE.DoubleSide; ringRoof.rotation.x = -Math.PI / 2; ringRoof.position.y = 40.2; bowl.add(ringRoof);
  // exterior wall with lattice facade
  const wallMat = new THREE.MeshStandardMaterial({ map: facadeTexture(), roughness: 0.8, transparent: true });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(108, 108, 40, 96, 1, true), wallMat); wall.position.y = 20; wall.castShadow = wall.receiveShadow = true; bowl.add(wall);
  // 72 perimeter columns (one every 5 degrees)
  const colMat = kit.mat(0xf2efe8, { unique: true, emissive: 0xffa53a, emissiveIntensity: 0 });
  const rimCols = [];
  for (let n = 0; n < 72; n++) { const a = n / 72 * Math.PI * 2; const c = kit.box(bowl, [1.6, 41, 1.6], 0, [Math.cos(a) * 108.8, 0, Math.sin(a) * 108.8], { material: colMat }); c.rotation.y = -a; rimCols.push(c); }
  // gates
  for (let n = 0; n < 8; n++) { const a = (n + 0.5) / 8 * Math.PI * 2; const g = kit.box(bowl, [9, 6, 1.5], 0x30363c, [Math.cos(a) * 108.6, 0, Math.sin(a) * 108.6]); g.rotation.y = -a + Math.PI / 2; }

  // fans (instanced)
  const fans = [], rF = rng(77);
  for (let n = 0; n < 1500; n++) { const k = Math.floor(rF() * BOWL.steps); const a = rF() * Math.PI * 2; const r = (stepR(k) + stepR(k + 1)) / 2; fans.push({ a, r, y: stepY(k), k, ph: rF() * 6, c: [0xffffff, 0xf2c14e, 0x4f8fd6, 0xe86a5c, 0x6cc3a0, 0x3a3f47][Math.floor(rF() * 6)] }); }
  // the 78 who need first aid: a section behind home plate
  const faint = fans.map((f, i) => i).filter(i => fans[i].a > 1.3 && fans[i].a < 1.85 && fans[i].k >= 2 && fans[i].k <= 12).slice(0, 78);
  faint.forEach((i, n) => (fans[i].faint = n));
  const fanBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.38, 1.25, 6), kit.mat(0xffffff, { unique: true }), fans.length);
  const fanHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 8, 6), kit.mat(0x2b2b2b, { unique: true }), fans.length);
  fans.forEach((f, i) => fanBody.setColorAt(i, _c.set(f.c)));
  fanBody.castShadow = fanHead.castShadow = true; stadium.add(fanBody, fanHead);
  const setFans = (t, rise, faintT) => {
    fans.forEach((f, i) => {
      const x = Math.cos(f.a) * f.r, z = Math.sin(f.a) * f.r;
      let tip = 0; if (f.faint != null && faintT != null) tip = prog(t, faintT + f.faint * 0.035, 0.35, ease.out) * 1.35;
      const bob = tip ? 0 : Math.max(0, Math.sin(t * 7 + f.ph)) * 0.25;
      _q.setFromAxisAngle(V3(-Math.sin(f.a), 0, Math.cos(f.a)), tip);
      const base = V3(x, f.y * rise + bob, z);
      _o.quaternion.copy(_q); _o.position.copy(base).add(V3(0, 0.62, 0).applyQuaternion(_q)); _o.scale.set(1, 1, 1); _o.updateMatrix(); fanBody.setMatrixAt(i, _o.matrix);
      _o.position.copy(base).add(V3(0, 1.5, 0).applyQuaternion(_q)); _o.updateMatrix(); fanHead.setMatrixAt(i, _o.matrix);
    });
    fanBody.instanceMatrix.needsUpdate = fanHead.instanceMatrix.needsUpdate = true;
  };
  // medics running up the aisle in S3
  const medics = []; for (let n = 0; n < 4; n++) medics.push(tint(kit, kit.person(scene, [0, 0, 0], 1.15), 0xffffff, 0xd8382f));
  const stretcher = kit.box(scene, [0.9, 0.2, 2.2], 0xd8382f, [0, 0, 0]);

  // ---------------- the dome ----------------
  // S4: the plain lid
  const lidMat = kit.mat(0xeeeae2, { unique: true, transparent: true }); lidMat.side = THREE.DoubleSide;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(DOME.R, 96, 16, 0, Math.PI * 2, 0, DOME.thMax), lidMat); lid.position.y = DOME.yc; scene.add(lid);
  // lamella lattice: rings of nodes, diamond members between rings
  const NB = 14, NPH = 72, thC = 0.035;
  const thAt = i => lerp(DOME.thMax, thC, i / NB);
  const node = (i, j) => domePt(thAt(i), (j + 0.5 * (i % 2)) / NPH * Math.PI * 2);
  const latMat = kit.mat(0x7d8690, { unique: true, transparent: true, metalness: 0.3, roughness: 0.5 });
  const bands = [];
  for (let i = 0; i < NB; i++) {
    const pairs = [];
    for (let j = 0; j < NPH; j++) { const A = node(i, j); if (i % 2 === 0) pairs.push([A, node(i + 1, j)], [A, node(i + 1, j - 1)]); else pairs.push([A, node(i + 1, j)], [A, node(i + 1, j + 1)]); }
    const m = memberMesh(scene, latMat, pairs, i < 6 ? 0.55 : 0.4); bands.push(m);
  }
  const rimRing = memberMesh(scene, latMat, Array.from({ length: NPH }, (_, j) => [node(0, j), node(0, j + 1)]), 0.9);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 1.6, 36, 1, false), kit.mat(0xd8d4cc, { unique: true, transparent: true })); crown.position.y = domePt(thC, 0).y; scene.add(crown);
  // skylight panels in each diamond
  const cells = [];
  for (let i = 0; i < NB; i++) for (let j = 0; j < NPH; j++) {
    const th = (thAt(i) + thAt(i + 1)) / 2;
    const phc = (j + 0.5) / NPH * Math.PI * 2;
    const p = domePt(th, phc, -0.2), nrm = p.clone().sub(V3(0, DOME.yc, 0)).normalize();
    const w = DOME.R * Math.sin(th) * (Math.PI * 2 / NPH) * 1.04, h = DOME.R * (thAt(i) - thAt(i + 1)) * 1.04;
    const xa = V3(-Math.sin(phc), 0, Math.cos(phc)), za = new THREE.Vector3().crossVectors(xa, nrm);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, nrm, za));
    cells.push({ p, nrm, q, ph: phc, w, h, i, order: rT() });
  }
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, fog: true });
  const panels = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.25, 1), panelMat, cells.length); scene.add(panels);
  const CLEAR = new THREE.Color(0xcdeeff), PAINT = new THREE.Color(0xd9d5cc);
  const setPanels = (popK, paintK) => {
    cells.forEach((c, n) => {
      const s = clamp(popK(c));
      _o.position.copy(c.p); _o.quaternion.copy(c.q);
      const ss = Math.max(0.001, s); _o.scale.set(c.w * ss, 1, c.h * ss); _o.updateMatrix(); panels.setMatrixAt(n, _o.matrix);
      panels.setColorAt(n, _c.copy(CLEAR).lerp(PAINT, clamp(paintK(c))));
    });
    panels.instanceMatrix.needsUpdate = true; panels.instanceColor.needsUpdate = true;
  };
  // interior columns for the "naive" S5 version
  const inCols = [];
  for (let n = 0; n < 10; n++) { const a = (n + 0.5) / 10 * Math.PI * 2, r = n % 2 ? 58 : 82; const top = domeY(r); const c = kit.box(scene, [3.2, top, 3.2], 0x9aa1a8, [Math.cos(a) * r, 0, Math.sin(a) * r], { unique: true }); inCols.push(c); }
  const sightMat = kit.mat(0xff3b2e, { unique: true, emissive: 0xff3b2e, emissiveIntensity: 0.6 });
  const sights = [];
  inCols.forEach((c, n) => { const a = (n + 0.5) / 10 * Math.PI * 2, r = n % 2 ? 58 : 82, rr = n % 2 ? 80 : 95; sights.push(kit.rod(scene, [Math.cos(a) * rr, stepY(n % 2 ? 9 : 16) + 1.6, Math.sin(a) * rr], [HP.x * 0.3, 1, HP.z * 0.3], 0.35, 0, { material: sightMat })); });
  // dimension lines (S8)
  const dimMat = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const dimSpan = kit.rod(scene, [0, 37.5, -96], [0, 37.5, 96], 1.2, 0, { material: dimMat });
  const dimH = kit.rod(scene, [-6, 0, 0], [-6, DOME.yTop - 1, 0], 0.7, 0, { material: dimMat });
  const dimCaps = [[0, 37.5, -96], [0, 37.5, 96], [-6, DOME.yTop - 1, 0], [-6, 0.4, 0]].map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), dimMat); m.position.set(...p); scene.add(m); return m; });
  // sunbeams + glare
  const glowTex = glowTexture();
  const beams = [];
  for (let n = 0; n < 7; n++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 9, 58, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    const a = n * 0.9 + 0.3, r = 10 + n * 6.5; m.position.set(Math.cos(a) * r, 29, Math.sin(a) * r - 10); m.rotation.z = 0.25; scene.add(m); beams.push(m);
  }
  const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); glare.scale.set(60, 60, 1); glare.position.set(0, 58, -18); scene.add(glare);
  // ball + fielder (S11)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), kit.mat(0xffffff)); scene.add(ball);
  const fielder = tint(kit, kit.person(scene, [0, 0, 0], 1.15), 0xf6f2e6, 0x2b2b2b);
  kit.box(fielder, [0.35, 0.35, 0.2], 0x8a5a2b, [0.35, 1.0, 0]);
  const batter = tint(kit, kit.person(scene, [HP.x + 1.5, 0, HP.z + 0.5], 1.15), 0x9fb7d6, 0x2b2b2b);
  // painters on the roof (S12-13)
  const painters = []; for (let n = 0; n < 6; n++) { const p = tint(kit, kit.person(scene, [0, 0, 0], 2.2), 0xffffff, 0xf2c14e); kit.box(p, [1.6, 0.3, 0.3], 0xf2c14e, [0.7, 0.1, 0]); painters.push(p); }
  const bucketM = []; for (let n = 0; n < 6; n++) bucketM.push(kit.box(scene, [0.7, 0.8, 0.7], 0xf6f2e6, [0, 0, 0]));
  // artificial turf + roll (S15)
  const clip = new THREE.Plane(V3(0, 0, -1), 0);
  const turfMat = new THREE.MeshStandardMaterial({ map: turfTexture(), roughness: 0.9, clippingPlanes: [clip] });
  const turf = new THREE.Mesh(new THREE.CircleGeometry(64.6, 72), turfMat); turf.rotation.x = -Math.PI / 2; turf.position.y = 0.16; turf.receiveShadow = true; scene.add(turf);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1, 16), kit.mat(0x34b846)); roll.rotation.z = Math.PI / 2; roll.castShadow = true; scene.add(roll);
  const rollers = []; for (let n = 0; n < 5; n++) rollers.push(tint(kit, kit.person(scene, [0, 0, 0], 1.15), 0xf28c28, 0x2b2b2b));
  // air conditioning (S16-17): chillers + ducts outside, cold air inside
  const chillers = [[125, 62], [125, 84], [143, 62], [143, 84]].map(([x, z]) => chiller(kit, scene, [x, z], 0));
  const ductMat = kit.mat(0xb7c3cc);
  kit.rod(scene, [117, 3, 73], [106, 3, 66], 2.4, 0, { material: ductMat, shadow: true });
  kit.rod(scene, [117, 3, 56], [117, 3, 90], 2.0, 0, { material: ductMat, shadow: true });
  const air = [], rA = rng(31);
  for (let n = 0; n < 700; n++) air.push({ a: rA() * Math.PI * 2, s: rA(), sp: 0.25 + rA() * 0.25, j: rA() * 6, y: rA() });
  const airMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.85 }), air.length); airMesh.renderOrder = 2; scene.add(airMesh);
  // vent for Gus (top of the bowl, back wall)
  const VA = -2.35, VR = 97.3, vent = new THREE.Group(); vent.position.set(Math.cos(VA) * VR, 35.2, Math.sin(VA) * VR); vent.rotation.y = -VA - Math.PI / 2; scene.add(vent);
  kit.box(vent, [7, 4.2, 0.8], 0x8c98a3, [0, 0, 0]);
  for (let k = 0; k < 7; k++) kit.box(vent, [6.4, 0.18, 0.9], 0x3a434b, [0, 0.4 + k * 0.52, 0.05]);
  const ventOut = V3(Math.cos(VA) * (VR - 1), 37, Math.sin(VA) * (VR - 1)), ventIn = V3(-Math.cos(VA), 0, -Math.sin(VA));
  const ventAir = [], rV = rng(8); for (let n = 0; n < 110; n++) ventAir.push({ u: rV(), dx: rV() - 0.5, dy: rV() - 0.5, sp: 0.5 + rV() * 0.5 });
  const ventMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xd8f4ff }), ventAir.length); scene.add(ventMesh);
  const perch = ventOut.clone().addScaledVector(ventIn, 2.2).setY(BOWL.y1);
  const side = V3(-ventIn.z, 0, ventIn.x);
  const usher = tint(kit, kit.person(scene, [0, 0, 0], 1.2), 0x2f4f8f, 0x2b2b2b);
  // fireworks (S19)
  const bursts = [], rB = rng(65);
  for (let b = 0; b < 16; b++) bursts.push({ c: V3((rB() - 0.5) * 200, 80 + rB() * 45, (rB() - 0.5) * 200), t: T0(19) + 0.1 + b * (D(19) - 0.8) / 16, col: [0xff5a4a, 0xffd23a, 0x6fd3ff, 0xffffff, 0x9b7fd1][b % 5] });
  const sparks = []; bursts.forEach((b, bi) => { for (let n = 0; n < 60; n++) { const v = V3(rB() - 0.5, rB() - 0.5, rB() - 0.5).normalize().multiplyScalar(28 + rB() * 12); sparks.push({ b: bi, v }); } });
  const sparkMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), sparks.length); scene.add(sparkMesh);
  sparks.forEach((s, i) => sparkMesh.setColorAt(i, _c.set(bursts[s.b].col)));
  // waiting crowd + mosquitoes (S0)
  const lotCrowd = kit.crowd(scene, 220, [-75, 150, 45, 205], 0, 5);
  const swarm = [], rM = rng(99); for (let n = 0; n < 230; n++) swarm.push({ r: 0.5 + rM() * 3.5, a: rM() * 6.28, b: rM() * 6.28, w: 2 + rM() * 4, y: (rM() - 0.5) * 3 });
  const mosq = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), kit.mat(0x1a1a1a), swarm.length); scene.add(mosq);
  const wingM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.07), new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.7, side: THREE.DoubleSide }), swarm.length); scene.add(wingM);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, fog: false, color: 0xfff1b5 })); sun.scale.set(260, 260, 1); scene.add(sun);
  // Gus
  const gus = kit.pigeon(scene, 1.8); gus.visible = false;

  [mosq, wingM, fanBody, fanHead, airMesh, ventMesh, sparkMesh, panels, tuftMesh].forEach(m => (m.frustumCulled = false));

  // ---------------- overlays (HUD, kept out of the 42-58% caption band) ----------------
  const L = (txt, h = 4, o = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const B = txt => { const s = kit.bubble(scene, txt, [0, 0, 0], 3); s.center.set(0.5, 0.5); s.visible = false; return s; };
  const huds = [
    // [sprite, t0, t1, sx, sy, frac]
    [B('Ugh, bugs!'), T0(0) + 1.4, T1(0), -0.35, 0.7, 0.13],
    [L('78 FANS · FIRST AID', 4, { color: '#ffffff', stroke: '#c0392b' }), T0(3) + 1.6, T0(4), 0, 0.72, 0.1],
    [L('BLOCKED VIEWS', 4, { color: '#ff5a4a', stroke: '#ffffff' }), T0(5) + 2.4, T0(6), 0, 0.72, 0.1],
    [L('LAMELLA', 4), T0(7) + 2.6, T0(8), 0, 0.72, 0.11],
    [L('≈ 200 m CLEAR SPAN', 4), T0(8) + 0.5, T0(9), 0, 0.72, 0.09],
    [L('18 STORIES UP', 4), T0(8) + 2.0, T0(9), 0, -0.7, 0.09],
    [L('72 COLUMNS · ALL AT THE RIM', 4, { stroke: '#7a3a00' }), T0(9) + 0.8, T0(10), 0, 0.72, 0.085],
    [L('≈ 4,600 SKYLIGHTS', 4), T0(10) + 3.0, T0(11), 0, 0.72, 0.1],
    [B("Where'd it go?!"), T0(11) + 2.4, T0(12), 0, 0.7, 0.13],
    [L('PAINTED OVER', 4), T0(13) + 0.3, T0(14), 0, 0.72, 0.1],
    [L('NO SUN = NO GRASS', 4, { color: '#ffd9a0', stroke: '#5a3410' }), T0(14) + 1.6, T0(15), 0, 0.72, 0.09],
    [L('ARTIFICIAL TURF', 4), T0(15) + 1.2, T0(16), 0, 0.72, 0.1],
    [L('6,000+ TONS OF COOLING', 4, { color: '#ffffff', stroke: '#1f6fa8' }), T0(17) + 0.4, T0(18), 0, 0.72, 0.085],
    [L('2.5 MILLION CU FT / MIN', 4, { color: '#ffffff', stroke: '#1f6fa8' }), T0(17) + 3.0, T0(18), 0, -0.7, 0.085],
    [B('Out, bird!'), T0(18) + 1.5, T0(18) + 2.6, 0, 0.7, 0.12],
    [B("I live here now."), T0(18) + 2.6, T0(19), 0, 0.7, 0.12],
    [L('1965', 4), T0(19) + 0.6, T0(20), 0, 0.72, 0.12],
    [L('FIRST DOMED STADIUM', 4), T0(19) + 1.6, T0(20), 0, -0.7, 0.085],
    [L('HOUSTON ASTRODOME', 4), T0(20) + 0.5, T0(21) + 0.4, 0, 0.72, 0.1],
    [L('Houston, Texas · 1965', 4, { weight: 700 }), T0(20) + 1.1, T0(21) + 0.4, 0, -0.72, 0.07],
    [B('Next?'), T0(21) + 1.0, 1e9, 0, 0.7, 0.12],
  ];

  // ---------------- helpers ----------------
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const bowlRise = t => (t < T0(1) ? 0 : prog(t, T0(1) + 0.15, 1.8, ease.out));

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    sun.position.set(320, 260, -650); sun.visible = t < T0(4);

    // S0 crowd + mosquitoes
    lotCrowd.forEach((p, n) => { p.visible = t < T0(2); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.2; p.rotation.y = Math.sin(t * 6 + n) * 0.6; });
    // S1 bowl rises; fans
    const rise = bowlRise(t);
    bowl.visible = rise > 0.001; bowl.scale.y = Math.max(0.001, rise);
    fanBody.visible = fanHead.visible = rise > 0.05;
    setFans(t, Math.max(0.001, rise), T0(3) + 0.6);
    // medics + stretcher
    const med = t >= T0(3) && t < T0(4);
    medics.forEach((m, n) => { m.visible = med; const k = prog(t, T0(3) + 0.8 + n * 0.2, 3.2, ease.linear); const st = Math.floor(lerp(0, 12, k)); const a = 1.58 + (n - 1.5) * 0.04; const r = stepR(st) + 0.8; m.position.set(Math.cos(a) * r, stepY(st) + Math.abs(Math.sin(t * 12 + n)) * 0.3, Math.sin(a) * r); });
    stretcher.visible = med; stretcher.position.copy(medics[1].position).add(V3(0.9, 0.9, 0));

    // S4 lid drops on; S7 lid fades as lamella grows
    const lidOn = t >= T0(4) && t < T0(8);
    lid.visible = lidOn;
    if (lidOn) { const k = prog(t, T0(4) + 0.1, 1.1, ease.out); lid.position.y = DOME.yc + 120 * (1 - k) + Math.sin(prog(t, T0(4) + 1.2, 0.5) * Math.PI) * 1.2; }
    const LS = T0(6) + 0.15, LD = D(6) + D(7) - 1.2;
    const lf = prog(t, LS + 0.3, 1.2);
    lidMat.opacity = t >= LS ? 1 - lf : 1; lidMat.depthWrite = lidMat.opacity > 0.6;
    // lattice
    const latOn = t >= LS;
    bands.forEach((m, i) => { const ta = LS + i * LD / NB; m.visible = latOn && t >= ta; m.position.y = m.visible ? 7 * (1 - prog(t, ta, 0.45, ease.out)) : 0; });
    crown.visible = latOn && t >= LS + LD; rimRing.visible = latOn;
    // x-ray in S16-17
    const xr = t >= T0(17) - 0.2 && t < T0(18) ? prog(t, T0(17) - 0.2, 0.8) : 0;
    latMat.opacity = 1 - 0.55 * xr; latMat.depthWrite = xr < 0.3;
    panelMat.opacity = 1 - 0.8 * xr; panelMat.depthWrite = xr < 0.3;
    wallMat.opacity = 1 - 0.0 * xr;

    // interior columns + sightlines (S5)
    const colK = t >= T0(5) && t < T0(7) ? prog(t, T0(5) + 0.3, 1.2, ease.out) * (1 - prog(t, T0(6), 0.6, ease.in)) : 0;
    inCols.forEach((c, n) => { c.visible = colK > 0.01; c.scale.y = Math.max(0.01, clamp(colK * 1.4 - n * 0.04)); });
    sights.forEach((s, n) => kit.growRod(s, t >= T0(5) + 1.6 && t < T0(6) ? prog(t, T0(5) + 1.6 + n * 0.08, 0.6) : 0));

    // S8 dimension lines, S9 rim columns glow
    const dOn = t >= T0(8) && t < T0(9);
    kit.growRod(dimSpan, dOn ? prog(t, T0(8) + 0.2, 1.0) : 0);
    kit.growRod(dimH, dOn ? prog(t, T0(8) + 1.6, 1.0) : 0);
    dimCaps.forEach((m, n) => (m.visible = dOn && t > T0(8) + (n < 2 ? 0.2 + n * 1.0 : 1.6 + (n - 2) * 1.0)));
    const cg = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.6) : 0; colMat.emissiveIntensity = 0.9 * cg; colMat.color.set(0xf2efe8).lerp(_c.set(0xff7a1a), cg);
    rimCols.forEach((c, n) => { const ta = T0(9) + 0.2 + (n / 72) * 2.0; c.scale.y = t >= T0(9) && t < T0(10) ? 1 + 0.06 * Math.max(0, Math.sin(clamp((t - ta) / 0.4) * Math.PI)) : 1; });

    // S10 skylights pop in; S13 painted over (wave by azimuth)
    const pOn = t >= T0(10);
    panels.visible = pOn;
    if (pOn) {
      const ps = T0(10) + 0.2, pd = 2.6, ws = T0(13) + 0.1, wd = D(13) + 0.6;
      if (t < ps + pd + 0.6 || (t >= ws - 0.1 && t < ws + wd + 0.5) || !panels.userData.done) {
        setPanels(c => prog(t, ps + (c.i / NB) * pd * 0.5 + c.order * pd * 0.5, 0.35, ease.back),
          c => (t < ws ? 0 : prog(t, ws + (((c.ph + 0.8) % (Math.PI * 2)) / (Math.PI * 2)) * wd, 0.25)));
        panels.userData.done = t > ws + wd + 0.5;
      }
    }
    const beamK = t >= T0(10) + 1.0 && t < T0(12) ? prog(t, T0(10) + 1.0, 1.0) : 0;
    beams.forEach((b, n) => { b.material.opacity = beamK * (0.16 + 0.06 * Math.sin(t * 3 + n)); b.visible = beamK > 0; b.rotation.y = t * 0.2 + n; });
    glare.visible = t >= T0(10) + 1.0 && t < T0(12);
    glare.material.opacity = 0.9 + 0.1 * Math.sin(t * 9); glare.scale.setScalar(34 + 5 * Math.sin(t * 5));

    // S11 fly ball
    const fOn = t >= T0(11) - 0.05 && t < T0(12);
    fielder.visible = batter.visible = ball.visible = fOn || (t >= T0(10) && t < T0(11));
    const bt0 = T0(11) + 0.3, bt1 = bt0 + 2.3, land = V3(3.2, 0.5, -44);
    if (t < bt0) ball.position.set(HP.x + 0.6, 1.2, HP.z - 1);
    else if (t < bt1) { const k = (t - bt0) / (bt1 - bt0); ball.position.set(lerp(HP.x, land.x, k), 1.2 + 58 * 4 * k * (1 - k), lerp(HP.z, land.z, k)); }
    else { const k = t - bt1; ball.position.set(land.x + k * 3, 0.5 + Math.abs(Math.sin(k * 7)) * 2.4 * Math.exp(-k * 2), land.z - k * 2); }
    const spin = prog(t, bt0 + 0.8, 1.6, ease.inOut);
    fielder.position.set(lerp(-3, 0.5, prog(t, bt0, 1.4)), 0, -45 + Math.sin(spin * Math.PI) * 1.5); fielder.rotation.y = spin * Math.PI * 2.5;
    batter.rotation.y = t > bt0 ? -1.6 : 0;

    // S12-13 painters on the roof
    const pnt = t >= T0(12) && t < T0(14);
    painters.forEach((p, n) => {
      p.visible = pnt; const ph = 0.55 + n * 0.12 + prog(t, T0(12), D(12) + D(13) + 0.2, ease.linear) * 0.9; const th = 0.16 + n * 0.03;
      const q = domePt(th, ph, 0.3); p.position.copy(q); p.position.y += Math.abs(Math.sin(t * 9 + n)) * 0.25; p.rotation.y = -ph;
      bucketM[n].visible = pnt; bucketM[n].scale.setScalar(1.6); bucketM[n].position.copy(domePt(th, ph - 0.03, 0.3));
    });

    // S14 grass dies; S15 turf rolls out
    const die = prog(t, T0(14) + 0.3, D(14) - 0.6);
    grassMat.color.set(0x6fbf4a).lerp(_c.set(0x9a7a46), die); tuftMat.color.set(0x5fae3c).lerp(_c.set(0x8b6a3a), die);
    tuftMesh.visible = t < T0(15) + D(15);
    setTufts(die, t); tuftMesh.instanceMatrix.needsUpdate = true;
    const rk = prog(t, T0(15) + 0.3, D(15) - 0.6, ease.inOut);
    const rz = lerp(66, -66, rk);
    turf.visible = t >= T0(15); clip.normal.set(0, 0, 1); clip.constant = t >= T0(16) ? 1000 : -rz;   // keep z > rz (behind the roll)
    const half = Math.sqrt(Math.max(1, 64.5 ** 2 - rz * rz));
    roll.visible = t >= T0(15) && t < T0(16); roll.position.set(0, 1.6, rz - 1.6); roll.scale.y = half * 2; roll.rotation.set(rk * 40, 0, Math.PI / 2);
    rollers.forEach((p, n) => { p.visible = roll.visible; p.position.set((n - 2) * 5, Math.abs(Math.sin(t * 10 + n)) * 0.2, rz + 1.2); });

    // S16-17 chillers + air
    chillers.forEach((c, n) => c.fans.forEach((f, m) => (f.rotation.y = t * (t >= T0(16) ? 9 : 2) + n + m)));
    const aOn = t >= T0(17) - 0.2 && t < T0(18);
    airMesh.visible = aOn;
    if (aOn) {
      air.forEach((p, i) => {
        const u = ((t - T0(17)) * p.sp + p.s) % 1; const r = lerp(96, 6, u), a = p.a + u * 1.2;
        const y = lerp(38, 3, u) + Math.sin(u * Math.PI) * 10 * p.y;
        _o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); _o.rotation.set(t + i, t * 0.7, 0); _o.scale.setScalar(Math.sin(u * Math.PI) * 1.4 + 0.2); _o.updateMatrix(); airMesh.setMatrixAt(i, _o.matrix);
      });
      airMesh.instanceMatrix.needsUpdate = true;
    }
    // S18 vent air + Gus + usher
    const vOn = t >= T0(18) && t < T0(19);
    ventMesh.visible = vOn;
    if (vOn) {
      ventAir.forEach((p, i) => { const u = ((t - T0(18)) * p.sp + p.u) % 1; const q = ventOut.clone().addScaledVector(ventIn, u * 9).add(V3(-ventIn.z * p.dx * (2 + u * 6), p.dy * 3 - u * 4, ventIn.x * p.dx * (2 + u * 6))); _o.position.copy(q); _o.rotation.set(t * 3 + i, t * 2, 0); _o.scale.setScalar(1 - u * 0.6); _o.updateMatrix(); ventMesh.setMatrixAt(i, _o.matrix); });
      ventMesh.instanceMatrix.needsUpdate = true;
    }
    usher.visible = vOn;
    usher.position.copy(perch).addScaledVector(side, lerp(9, 3.2, prog(t, T0(18) + 0.6, 1.0, ease.out))).setY(BOWL.y1);
    usher.rotation.y = Math.atan2(side.x, side.z);

    let gOn = false;
    if (vOn) {
      gOn = true; const k = prog(t, T0(18), 1.3, ease.out);
      gus.scale.setScalar(1.8);
      gus.position.copy(perch).addScaledVector(ventIn, lerp(26, 0, k)).addScaledVector(side, lerp(-14, 0, k)); gus.position.y = BOWL.y1 + lerp(10, 0, k);
      gus.rotation.y = Math.atan2(-ventIn.z, ventIn.x) + (k > 0.98 ? Math.sin(t * 3) * 0.25 : 0);
      gus.userData.flap(t, k < 0.98); if (k >= 0.98) { gus.scale.y = 1.8 * (1 + 0.06 * Math.sin(t * 14)); }
    } else if (t >= T0(21) - 0.2) {
      gOn = true; const k = prog(t, T0(21) - 0.2, 1.4, ease.out);
      gus.scale.setScalar(3.2);
      gus.position.set(lerp(-40, 0, k), DOME.yTop + 0.8 + lerp(26, 0, k), lerp(30, 0, k)); gus.rotation.y = -2.1 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;

    // S19 fireworks
    const fwOn = t >= T0(19) && t < T0(20) + 0.6;
    sparkMesh.visible = fwOn;
    if (fwOn) {
      sparks.forEach((s, i) => { const b = bursts[s.b], dt = t - b.t; const live = dt > 0 && dt < 2.2; const k = live ? 1 - dt / 2.2 : 0; _o.position.copy(b.c).addScaledVector(s.v, live ? 1 - Math.exp(-dt * 2.2) : 0); _o.position.y -= live ? 3 * dt * dt : 0; _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.001, k * 1.2)); _o.updateMatrix(); sparkMesh.setMatrixAt(i, _o.matrix); });
      sparkMesh.instanceMatrix.needsUpdate = true;
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const fa = 1.58;
  dir.add({ t0: 0, from: { pos: [-78, 1.9, 214], look: [-40, 2.2, 170] }, to: { pos: [34, 2.6, 150], look: [20, 4, 90] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 250, radius2: 185, height: 46, height2: 70, a0: 0.55, a1: 0.05, lookY: 12 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-34, 12, 18], look: [Math.cos(fa) * 78, 12, Math.sin(fa) * 78] }, to: { pos: [16, 20, 50], look: [Math.cos(fa) * 82, 14, Math.sin(fa) * 82] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(4), from: { pos: [215, 80, 225], look: [0, 40, 0] }, to: { pos: [140, 44, 140], look: [0, 36, 0] }, push: 0, drift: 0.45 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 44, radius2: 26, height: 22, height2: 12, a0: 0.2, a1: 1.5, lookY: 22 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [150, 62, 105], look: [50, 44, 25] }, to: { pos: [42, 84, 42], look: [0, 58, 0] }, push: 0, drift: 0.35 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 91, radius2: 86, height: 37, height2: 34, a0: 1.9, a1: 1.42, lookY: 28 }, push: 0, fov: 74 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 200, radius2: 168, height: 8, height2: 34, a0: -0.55, a1: 0.35, lookY: 22 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [-6, 6, 46], look: [0, 60, -20] }, to: { pos: [6, 10, 22], look: [0, 60, -45] }, push: 0, drift: 0.35 })
    .follow(T0(11), (t, u) => { const b = ball.position, f = fielder.position; const w = clamp((t - T0(11) - 0.3) / 1.0); const look = f.clone().add(V3(0, 1.4, 0)).lerp(b, 0.55 * clamp(w * (1 - clamp((t - T0(11) - 2.4) / 0.6)))); return { pos: [lerp(7, 3, u), lerp(1.0, 1.6, u), lerp(-61, -57, u)], look: look.toArray() }; })
    .follow(T0(12), (t, u) => { const p = painters[2].position; const a = lerp(0.5, -0.3, u); return { pos: [p.x + 20 * Math.cos(a + 0.8), p.y + lerp(12, 8, u), p.z + 20 * Math.sin(a + 0.8)], look: [p.x * 0.8, p.y - 1, p.z * 0.8] }; })
    .add({ t0: T0(14), from: { pos: [-34, 5, 18], look: [0, 11, -40] }, to: { pos: [14, 4, -18], look: [30, 11, -60] }, push: 0, drift: 0.1 })
    .follow(T0(15), (t, u) => {
      // stay over the field: side-on to the roll, then rise and pull back to a wide view of the turf inside the bowl
      const z = roll.position.z, k = ease.inOut(u);
      const pos = V3(lerp(30, 40, k), lerp(7, 44, k), lerp(30, -20, k));
      const rr = Math.hypot(pos.x, pos.z); if (rr > 55) { pos.x *= 55 / rr; pos.z *= 55 / rr; }   // guard: never into the bowl
      const look = V3(0, 1, z).lerp(V3(-8, 0, 5), k);
      return { pos: pos.toArray(), look: look.toArray() };
    })
    .follow(T0(16), (t, u) => { const k = ease.inOut(clamp((t - T0(16)) / (D(16) + 1.6))); const a = lerp(0.2, -0.35, u); const p = V3(150, lerp(13, 150, k), 100).lerp(V3(Math.cos(a) * 250, 150, Math.sin(a) * 250 + 40), k); const l = V3(134, 5, 73).lerp(V3(0, 20, 0), k); return { pos: p.toArray(), look: l.toArray() }; })
    .follow(T0(18), (t, u) => { const p = perch.clone().addScaledVector(ventIn, lerp(13, 9, u)).addScaledVector(side, lerp(-5, 3, u)); p.y = BOWL.y1 + lerp(5, 3.5, u); const l = perch.clone().add(V3(0, 1.6, 0)); return { pos: p.toArray(), look: l.toArray() }; })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 250, radius2: 195, height: 22, height2: 60, a0: 1.5, a1: 0.1, lookY: 58 }, push: 0 })
    .follow(T0(20), (t, u) => {
      const k = ease.inOut(clamp((t - T0(20)) / (END - T0(20)))); const a = lerp(0.9, 2.2, k), r = lerp(260, 16, k);
      return { pos: [Math.cos(a) * r, lerp(55, DOME.yTop + 7, k), Math.sin(a) * r], look: [0, lerp(30, DOME.yTop + 2, k), 0] };
    });
  // HUD overlays + mosquito swarm after the camera is placed each frame
  dir.post.push(t => {
    const sw = t < T0(1);
    mosq.visible = wingM.visible = sw;
    if (sw) {
      const fw = new THREE.Vector3(); camera.getWorldDirection(fw); const rt = V3(-fw.z, 0, fw.x).normalize(); const c = camera.position.clone().addScaledVector(fw, 6.5).addScaledVector(rt, 1.8 * Math.sin(t * 1.3)); c.y += 0.3;
      swarm.forEach((m, i) => {
        const a = m.a + t * m.w * 0.6, b = m.b + t * m.w * 0.45;
        const p = V3(c.x + Math.cos(a) * m.r + Math.sin(t * 13 + i) * 0.15, c.y + m.y + Math.sin(b) * 0.8, c.z + Math.sin(a) * m.r * 0.7);
        _o.position.copy(p); _o.rotation.set(0, a, 0); _o.scale.set(1, 1, 1.8); _o.updateMatrix(); mosq.setMatrixAt(i, _o.matrix);
        _o.position.y += 0.05; _o.rotation.set(Math.sin(t * 60 + i) * 0.8, a, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); wingM.setMatrixAt(i, _o.matrix);
      });
      mosq.instanceMatrix.needsUpdate = wingM.instanceMatrix.needsUpdate = true;
    }

  });
  dir.post.push(t => huds.forEach(([s, a, b, sx, sy, frac]) => { s.visible = t >= a && t < b; if (s.visible) placeHud(s, camera, sx, sy, frac, prog(t, a, 0.35, ease.back)); }));
  // punch-zooms on numbers and punchlines
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(12), T0(16), at(/^78/), at(/^200/), at(/^18/), at(/^72/), at(/^4/, T0(10)), at(/^6/, T0(17)), at(/^1965/), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(([, a]) => a < END && sfx.push({ t: a, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.1, type: 'thud' }, { t: T0(6), type: 'ding' }, { t: T0(13), type: 'ding' }, { t: T0(11) + 2.6, type: 'thud' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: nothing between the S18 camera and Gus's perch
  const occ = []; [bowl].forEach(g => g.traverse(x => x.isMesh && occ.push(x)));
  const pc = perch.clone().addScaledVector(ventIn, 11).setY(BOWL.y1 + 4);
  if (!kit.isClear(occ, pc.toArray(), perch.clone().add(V3(0, 1, 0)).toArray(), 0.5)) console.error('astrodome: Gus shot may be blocked');
  console.error(`astrodome: ${cells.length} skylight cells, ${bands.length} lamella bands, ${fans.length} fans`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

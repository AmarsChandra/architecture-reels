// Casa da Música (Porto) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as THREE from 'three';
import { withFollow, loftPositions, loftFlips, corrugated, grainTexture, parcelTexture, bus, inst, pavingTexture, concreteTexture, planarUVs } from './lib.js';

export default async function build({ kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const ASPH = 0x5c6066, TRAV = 0xe9dcc0, WHITE = 0xf1eee7;

  // ---------------- world: Rotunda da Boavista + streets + city ----------------
  const RC = new THREE.Vector3(0, 0, -150);                     // roundabout centre (building sits on its south edge)
  const gTex = pavingTexture(3, [222, 214, 198], 128, '#b5ab98'); gTex.repeat.set(600, 600);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0xffffff, map: gTex, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; scene.add(ground);
  const concTex = concreteTexture();
  const ring = new THREE.Mesh(new THREE.RingGeometry(68, 94, 96), kit.mat(ASPH)); ring.rotation.x = -Math.PI / 2; ring.position.set(RC.x, 0.03, RC.z); ring.receiveShadow = true; scene.add(ring);
  const park = new THREE.Mesh(new THREE.CircleGeometry(68, 64), kit.mat(P.grass)); park.rotation.x = -Math.PI / 2; park.position.set(RC.x, 0.05, RC.z); park.receiveShadow = true; scene.add(park);
  for (let k = 0; k < 3; k++) {                                   // lane marks
    const lm = new THREE.Mesh(new THREE.RingGeometry(76.8 + k * 6, 77.2 + k * 6, 96), kit.mat(0xe9e6df)); lm.rotation.x = -Math.PI / 2; lm.position.set(RC.x, 0.06, RC.z); scene.add(lm);
  }
  // monument column in the middle of the roundabout
  kit.box(scene, [10, 4, 10], 0xbdb6a8, [RC.x, 0, RC.z]);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.3, 38, 12), kit.mat(0xd8d1c2)); col.position.set(RC.x, 23, RC.z); col.castShadow = true; scene.add(col);
  const statue = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), kit.mat(0x6b7a6a)); statue.position.set(RC.x, 44, RC.z); statue.castShadow = true; scene.add(statue);
  const rT = rng(9);
  for (let i = 0; i < 70; i++) { const a = rT() * Math.PI * 2, r = 14 + rT() * 50; kit.tree(scene, [RC.x + Math.sin(a) * r, 0, RC.z + Math.cos(a) * r], 1.3 + rT() * 1.2); }
  const LN = 90, lampP = inst(scene, new THREE.BoxGeometry(0.3, 8, 0.3), kit.mat(0x4a4f55), LN), lampH = inst(scene, new THREE.BoxGeometry(2.2, 0.35, 0.6), kit.mat(0x4a4f55), LN);
  for (let i = 0; i < LN; i++) { const a = i / LN * Math.PI * 2, x = RC.x + Math.sin(a) * 100.5, z = RC.z + Math.cos(a) * 100.5; lampP.set(i, x, 4, z); lampH.set(i, x - Math.sin(a) * 1, 8, z - Math.cos(a) * 1, a + Math.PI / 2); }
  lampP.done(); lampH.done();
  for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * Math.PI * 2; kit.tree(scene, [RC.x + Math.sin(a) * 64, 0, RC.z + Math.cos(a) * 64], 1.5); }
  // straight streets
  kit.box(scene, [900, 0.06, 14], ASPH, [0, 0, 80]);              // south avenue (x)
  kit.box(scene, [14, 0.06, 900], ASPH, [112, 0, 0]);             // east street (z)
  kit.box(scene, [320, 0.06, 14], ASPH, [250, 0, -150]);
  kit.box(scene, [320, 0.06, 14], ASPH, [-250, 0, -150]);
  kit.box(scene, [14, 0.06, 200], ASPH, [0, 0, -340]);
  for (const r of [[-440, -420, -120, -164], [-440, -136, -120, 66], [-440, 92, -120, 320], [124, -420, 440, -164], [124, -136, 440, 66], [124, 92, 440, 320],
    [-104, 92, 100, 320], [-104, -440, -16, -258], [12, -440, 104, -258]]) kit.city(scene, r, { seed: 3 + r[0] + r[1], minH: 10, maxH: 46, cell: 26, fill: 0.85 });
  for (let i = 0; i < 40; i++) { const x = -96 + i * 4.9; kit.tree(scene, [x, 0, 70], 1.1 + (i % 3) * 0.2); }

  // the travertine plaza (wavy in the finale)
  const PLZ = { x0: -96, x1: 96, z0: -56, z1: 68 };
  const plazaGeo = new THREE.PlaneGeometry(PLZ.x1 - PLZ.x0, PLZ.z1 - PLZ.z0, 96, 62); plazaGeo.rotateX(-Math.PI / 2);
  plazaGeo.translate((PLZ.x0 + PLZ.x1) / 2, 0.08, (PLZ.z0 + PLZ.z1) / 2);
  const plazaBase = plazaGeo.attributes.position.array.slice();
  plazaGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(plazaGeo.attributes.position.count * 3).fill(1), 3));
  const pTex = pavingTexture(11); pTex.repeat.set(192 / 8, 124 / 8);
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: pTex, roughness: 0.8, vertexColors: true });
  const plaza = new THREE.Mesh(plazaGeo, plazaMat); plaza.receiveShadow = true; scene.add(plaza);
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const mask = (x, z) => sstep(1.05, 1.6, Math.hypot(x / 34, z / 28)) * sstep(0, 12, Math.min(x - PLZ.x0, PLZ.x1 - x, z - PLZ.z0, PLZ.z1 - z));
  let waveAmp = 0;
  const hAt = (x, z) => waveAmp * mask(x, z) * (1 + 0.6 * Math.sin(0.16 * x + 0.9) + 0.4 * Math.sin(0.13 * z + 0.07 * x));
  let lastAmp = -1;
  const setWaves = a => {
    if (Math.abs(a - lastAmp) < 1e-3) return; lastAmp = a; waveAmp = a;
    const p = plazaGeo.attributes.position;
    const cl = plazaGeo.attributes.color;
    for (let i = 0; i < p.count; i++) { const h = hAt(plazaBase[i * 3], plazaBase[i * 3 + 2]); p.setY(i, plazaBase[i * 3 + 1] + h); const v = 0.68 + 0.32 * clamp(h / 4.8); cl.setXYZ(i, v, v * 0.985, v * 0.96); }
    cl.needsUpdate = true;
    p.needsUpdate = true; plazaGeo.computeVertexNormals();
  };
  setWaves(0);

  // ---------------- traffic ----------------
  const rCars = [];
  for (let n = 0; n < 42; n++) {
    const lane = n % 3, r = 73 + lane * 6;
    const isBus = n % 9 === 4;
    const g = isBus ? bus(kit, scene, [0xf2c14e, 0x4f8fd6][n % 2]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    rCars.push({ g, r, a0: n / 42 * Math.PI * 2 + lane * 0.4, v: (isBus ? 7 : 10 + (n % 4) * 1.5) / r });
  }
  const sCars = [];
  for (let n = 0; n < 26; n++) {
    const isBus = n % 6 === 2, alongX = n < 14;
    const g = isBus ? bus(kit, scene, [0xf2c14e, 0xe86a5c][n % 2]) : kit.car(scene, [0, 0, 0], P.cars[(n * 3) % P.cars.length]);
    sCars.push({ g, alongX, dir: n % 2 ? 1 : -1, x0: n * 61, v: isBus ? 9 : 13 + (n % 3) * 2 });
  }
  on(t => {
    rCars.forEach(c => { const a = c.a0 + c.v * t; c.g.position.set(RC.x + Math.sin(a) * c.r, 0, RC.z + Math.cos(a) * c.r); c.g.rotation.y = a; });
    sCars.forEach(c => {
      const s = ((c.x0 + c.v * t * c.dir) % 700 + 700) % 700 - 350;
      if (c.alongX) { c.g.position.set(s, 0, 80 + c.dir * 3.2); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
      else { c.g.position.set(112 - c.dir * 3.2, 0, s); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
  });

  // plaza walkers (follow the plaza surface)
  const walkers = [];
  const rW = rng(21);
  for (let n = 0; n < 70; n++) {
    const p = kit.person(scene, [0, 0, 0]);
    walkers.push({ p, cx: 0, cz: 6, rx: 44 + rW() * 40, rz: 36 + rW() * 20, a0: rW() * 6.28, v: (rW() < 0.5 ? -1 : 1) * (0.025 + rW() * 0.02) });
  }

  // ---------------- the shoebox hall (group; final coords: x ±40, z ±12, y 12..34) ----------------
  const hall = new THREE.Group(); scene.add(hall);
  const HY0 = 12, HY1 = 34, HX = 40, HZ = 12;
  const concMat = kit.mat(0xdcd7cd, { unique: true });
  const floor = kit.box(hall, [80, 1, 24], 0x9b6b43, [0, HY0, 0]);
  const ceil = kit.box(hall, [80, 1, 24], 0xe9e2d4, [0, HY1 - 1, 0]);
  const swTex = concTex.clone(); swTex.repeat.set(10, 2.75); swTex.needsUpdate = true;
  const sideW = [-1, 1].map(s => { const m = kit.box(hall, [80, 22, 1], 0, [0, HY0, s * (HZ - 0.5)], { material: kit.mat(0xffffff, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 }) }); m.material.map = swTex; return m; });
  const ply = [-1, 1].map(s => kit.box(hall, [78, 20, 0.1], 0xcaa274, [0, HY0 + 1, s * (HZ - 1.06)]));
  const endMat = kit.mat(0xffffff, { unique: true, transparent: true }); endMat.map = swTex;
  const endW = [-1, 1].map(s => kit.box(hall, [1, 22, 24], 0, [s * (HX - 0.5), HY0, 0], { material: endMat }));
  // ceiling lights
  for (let x = -34; x <= 34; x += 8) kit.box(hall, [5, 0.2, 1.2], 0xfff1c9, [x, HY1 - 1.25, 0], { emissive: 0xffd590, emissiveIntensity: 0.8 });
  // gold grain sheets on the inner side walls (sweep in from x=-39)
  const grainMat = new THREE.MeshStandardMaterial({ map: grainTexture(), roughness: 0.45, metalness: 0.35 });
  const grains = [-1, 1].map(s => {
    const g = new THREE.PlaneGeometry(78, 20); g.translate(39, 0, 0);
    const m = new THREE.Mesh(g, grainMat); m.position.set(-39, HY0 + 11, s * (HZ - 1.2)); m.rotation.y = s > 0 ? Math.PI : 0;
    if (s > 0) { m.position.x = 39; }                           // mirrored wall sweeps the same way on screen
    hall.add(m); return m;
  });
  // stage + orchestra
  kit.box(hall, [13, 1.2, 22], 0x7a5434, [32.5, HY0 + 1, 0]);
  const orchestra = [];
  const rO = rng(5);
  for (let n = 0; n < 26; n++) {
    const a = -1.2 + (n % 13) / 12 * 2.4, rr = 5 + Math.floor(n / 13) * 3.2;
    const x = 38 - 1.5 - Math.cos(a) * rr, z = Math.sin(a) * rr * 1.4;
    const p = kit.person(hall, [x, HY0 + 2.2, z], 0.95); orchestra.push(p);
    kit.box(hall, [0.1, 1.1, 0.5], 0x222222, [x - 0.6, HY0 + 2.2, z]);
    if (n % 4 === 0) kit.box(hall, [0.5, 1.3, 0.3], 0x8a4b22, [x - 0.4, HY0 + 2.4, z + 0.3]); // cello-ish
  }
  const conductor = kit.person(hall, [27.5, HY0 + 2.2, 0], 1.05);
  kit.box(hall, [1.2, 0.5, 1.2], 0x3a3a3a, [27.5, HY0 + 1.7, 0]);
  // audience (instanced): rows facing +x
  const AUD = [];
  for (let x = -36; x <= 21; x += 2.1) for (let z = -10; z <= 10.01; z += 1.15) { if (Math.abs(z) < 0.8) continue; AUD.push([x, z]); }
  const seatI = inst(hall, new THREE.BoxGeometry(1, 1, 1), kit.mat(0x9c2f2f), AUD.length, false);
  const bodyI = inst(hall, new THREE.CylinderGeometry(0.22, 0.3, 0.95, 7), kit.mat(P.person), AUD.length, false);
  const headI = inst(hall, new THREE.SphereGeometry(0.21, 10, 7), kit.mat(P.person), AUD.length, false);
  const eyeI = inst(hall, new THREE.SphereGeometry(0.055, 6, 4), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), AUD.length * 2, false);
  const dS = new THREE.Object3D();
  AUD.forEach(([x, z], i) => {
    dS.position.set(x - 0.4, HY0 + 1.0 + 0.45, z); dS.scale.set(0.35, 0.9, 0.95); dS.updateMatrix(); seatI.mesh.setMatrixAt(i, dS.matrix);
    bodyI.set(i, x, HY0 + 1.0 + 0.5, z);
  });
  seatI.done(); bodyI.done();
  const audYaw = new Float32Array(AUD.length).fill(-1);
  const setAudience = (yawFn, bounce) => {
    AUD.forEach(([x, z], i) => {
      const yaw = yawFn(i, x), hy = HY0 + 2.15 + bounce(i);
      if (Math.abs(audYaw[i] - yaw) < 1e-3 && !bounce(i)) return; audYaw[i] = yaw;
      headI.set(i, x, hy, z);
      const fx = Math.cos(yaw), fz = -Math.sin(yaw);                // facing direction (yaw 0 -> +x)
      for (const s of [-1, 1]) eyeI.set(i * 2 + (s > 0 ? 1 : 0), x + fx * 0.17 + fz * 0.08 * s, hy + 0.05, z + fz * 0.17 - fx * 0.08 * s);
    });
    headI.done(); eyeI.done();
  };
  setAudience(() => 0, () => 0);
  // glass ends (double corrugated) + Gus's ledge
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfeaf5, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
  const glasses = [];
  for (const s of [-1, 1]) for (const off of [-0.55, 0.55]) {
    const g = corrugated(glassMat, 24, 22); g.position.set(s * HX + off, (HY0 + HY1) / 2, 0); hall.add(g); glasses.push(g); g.visible = false;
  }
  const mullions = new THREE.Group(); hall.add(mullions); mullions.visible = false;
  for (const s of [-1, 1]) for (const y of [HY0 + 0.2, HY1 - 0.2]) kit.box(mullions, [1.6, 0.4, 24], 0x9aa3ab, [s * HX, y - 0.2, 0]);
  kit.box(mullions, [1.8, 0.4, 12], 0xd5d0c6, [-HX - 1.1, HY0 + 1.2, -3]);        // outside ledge on the west glass

  // parcel tape + shipping label (S3)
  const tape = new THREE.Group(); hall.add(tape); tape.visible = false;
  const tapeTop = kit.box(tape, [80.6, 0.25, 4.2], 0xc49a5a, [0, HY1, 0]);
  const tapeBand = [kit.box(tape, [4.2, 0.25, 24.6], 0xc49a5a, [0, HY1, 0]), ...[-1, 1].map(s => kit.box(tape, [4.2, 22.3, 0.25], 0xc49a5a, [0, HY0, s * 12.15]))];
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 7.5), new THREE.MeshStandardMaterial({ map: parcelTexture(), roughness: 0.9 }));
  labelMesh.position.set(-20, HY0 + 12, 12.2); tape.add(labelMesh);

  // ---------------- the block / rock ----------------
  const RECT = [[40, -12], [40, 12], [40, 28], [0, 28], [-40, 28], [-40, 12], [-40, -12], [-40, -28], [0, -28], [40, -28]];
  const boxRings = [0, 12, 34, 42].map(y => RECT.map(([x, z]) => [x, y, z]));
  const R2y = [34, 34, 30, 37, 40, 34, 34, 38, 32, 29], R1y = [12, 12, 9, 14, 10, 12, 12, 15, 10, 13], R3y = [40, 38, 36, 44, 47, 45, 47, 44, 40, 38];
  const rockRings = [
    [[30, -8], [30, 8], [24, 18], [0, 22], [-26, 20], [-30, 8], [-30, -8], [-24, -20], [2, -22], [26, -18]].map(([x, z]) => [x, 0, z]),
    [[40, -12], [40, 12], [36, 28], [2, 32], [-38, 26], [-40, 12], [-40, -12], [-34, -30], [-2, -30], [38, -26]].map(([x, z], i) => [x, R1y[i], z]),
    [[40, -12], [40, 12], [32, 24], [0, 26], [-30, 30], [-40, 12], [-40, -12], [-36, -22], [4, -28], [30, -24]].map(([x, z], i) => [x, R2y[i], z]),
    [[24, -6], [24, 6], [18, 14], [0, 16], [-20, 18], [-26, 6], [-26, -6], [-20, -14], [0, -16], [18, -12]].map(([x, z], i) => [x, R3y[i], z]),
  ];
  const SKIP = [{ ring: 1, seg: 0 }, { ring: 1, seg: 5 }];
  const flips = loftFlips(rockRings, SKIP, [0, 20, 0]);
  const posBox = loftPositions(boxRings, SKIP, null, flips), posRock = loftPositions(rockRings, SKIP, null, flips);
  const rockGeo = new THREE.BufferGeometry(); rockGeo.setAttribute('position', new THREE.BufferAttribute(posBox.slice(), 3)); rockGeo.computeVertexNormals();
  const rockMat = kit.mat(0xffffff, { unique: true, transparent: true, roughness: 0.75 }); rockMat.flatShading = true; rockMat.map = concTex;
  rockGeo.setAttribute('uv', new THREE.BufferAttribute(planarUVs(posBox, 8), 2));
  const bld = new THREE.Group(); scene.add(bld);
  const rock = new THREE.Mesh(rockGeo, rockMat); rock.castShadow = rock.receiveShadow = true; bld.add(rock);
  let lastMorph = -1;
  const setMorph = k => {
    if (Math.abs(k - lastMorph) < 1e-4) return; lastMorph = k;
    const a = rockGeo.attributes.position.array;
    for (let i = 0; i < a.length; i++) a[i] = posBox[i] + (posRock[i] - posBox[i]) * k;
    rockGeo.attributes.position.needsUpdate = true; rockGeo.computeVertexNormals(); rockGeo.computeBoundingSphere();
    rockGeo.attributes.uv.array.set(planarUVs(a, 8)); rockGeo.attributes.uv.needsUpdate = true;
  };
  // chips that fly off while the block is sliced (S7)
  const chips = [], rC = rng(77);
  for (let n = 0; n < 22; n++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + rC() * 1.6, 0), rockMat); m.castShadow = true; scene.add(m);
    const c = RECT[[2, 4, 7, 9, 3, 8][n % 6]], y = [40, 42, 6, 36, 41, 4][n % 6];
    chips.push({ m, p0: new THREE.Vector3(c[0], y, c[1]), v: new THREE.Vector3(c[0] * 0.25 + (rC() - 0.5) * 10, 8 + rC() * 10, c[1] * 0.3 + (rC() - 0.5) * 10), t0: T0(7) + 0.35 + (n % 11) * 0.12 + Math.floor(n / 11) * 1.0, spin: rC() * 6 });
  }
  // cavities carved out of the block (S5-S6): second hall, foyers, roof terrace, stairs
  const cav = new THREE.Group(); scene.add(cav); cav.visible = false;
  const cavMat = kit.mat(0xffa94d, { emissive: 0xff8a1f, emissiveIntensity: 0.55 });
  const cavParts = [
    kit.box(cav, [30, 8, 20], 0, [-14, 2, 0], { material: cavMat }),
    kit.box(cav, [56, 9, 9], 0, [-4, 14, 19.5], { material: cavMat }),
    kit.box(cav, [44, 8, 9], 0, [2, 15, -19.5], { material: cavMat }),
    kit.box(cav, [24, 4.5, 14], 0, [-4, 35, 0], { material: cavMat }),
  ];
  for (let s = 0; s < 12; s++) cavParts.push(kit.box(cav, [4, 1.2, 5], 0, [-32 + s * 4.6, s * 2.6, 19.5 + (s % 2 ? 0 : 0)], { material: cavMat }));
  const cavPeople = [];
  for (let n = 0; n < 14; n++) cavPeople.push({ p: kit.person(cav, [0, 0, 0], 1.3), x0: n * 9, v: (n % 2 ? 1 : -1) * 2.4, side: n % 2 ? 19.5 : -19.5 });
  const lblHall2 = kit.label(scene, 'SECOND HALL', [-14, 4, 34], 5); lblHall2.visible = false;
  const lblFoyer = kit.label(scene, 'FOYERS + STAIRS', [0, 52, 26], 5); lblFoyer.visible = false;

  // structure x-ray (S10): red rods along the facet edges
  const edgeMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.6 });
  const edges = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) {
    const A = rockRings[r][i], B = rockRings[r][(i + 1) % 10]; edges.push(kit.rod(scene, A, B, 0.45, 0, { material: edgeMat }));
    if (r < 3) edges.push(kit.rod(scene, A, rockRings[r + 1][i], 0.45, 0, { material: edgeMat }));
  }
  edges.forEach(e => (e.visible = false));
  const lbl40 = kit.label(scene, '40 cm SHELL', [6, 62, 6], 9); lbl40.visible = false;
  const lbl1m = kit.label(scene, '1 m WALLS', [6, 24, 30], 9); lbl1m.visible = false;
  const warn = kit.label(scene, '!', [0, 62, 0], 18, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // sound rings (S13-S14)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.8, depthWrite: false });
  const sRings = [];
  for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 40), ringMat.clone()); m.rotation.y = Math.PI / 2; hall.add(m); sRings.push(m); m.visible = false; }
  const sparks = [], rS = rng(31);
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd27a })); hall.add(m); m.visible = false; sparks.push({ m, y: HY0 + 3 + rS() * 17, z: (rS() - 0.5) * 21, vx: -(4 + rS() * 6), vy: (rS() - 0.5) * 7, vz: (rS() - 0.5) * 9, ph: rS() }); }
  const lblWavy = kit.label(scene, 'WAVY GLASS', [HX - 4, HY1 - 7, 0], 2.2); lblWavy.visible = false;
  const lblDouble = kit.label(scene, 'DOUBLE GLASS', [HX + 2, 50, 0], 7); lblDouble.visible = false;
  const lbl50 = kit.label(scene, 'GRAIN × 50', [-36, HY0 + 13, -4], 2.4); lbl50.visible = false;

  // overlays: S1, S3, S11, S17, S19, finale
  const lblShoe = kit.label(scene, 'SHOEBOX', [0, 32, 0], 8); lblShoe.visible = false;
  const qBub = kit.bubble(scene, 'Who ordered this?', [-2, 4.2, 26], 2.6); qBub.visible = false;
  const sadBub = kit.bubble(scene, "Where's Porto?", [-14, HY0 + 4.2, 4], 3.4); sadBub.visible = false;
  const tap = kit.label(scene, 'TAP TAP', [-41.5, HY0 + 5.6, -3], 1.5, { color: '#ffd23a' }); tap.visible = false;
  const shh = [kit.bubble(scene, 'Shhh!', [-30, HY0 + 3.4, 5], 2.0), kit.bubble(scene, 'SHHH!!', [-24, HY0 + 7.2, -6], 2.0)]; shh.forEach(b => (b.visible = false));
  const lbl2001 = kit.label(scene, '2001', [0, 62, 0], 12), lbl2005 = kit.label(scene, '2005', [0, 62, 0], 12, { color: '#ffd23a' });
  const lblLate = kit.label(scene, '4 YEARS LATE', [0, 50, 0], 6.5);
  [lbl2001, lbl2005, lblLate].forEach(o => (o.visible = false));
  const title = kit.label(scene, 'CASA DA MÚSICA', [-6, 88, 0], 14), sub = kit.label(scene, 'Porto · 2005', [-6, 68, 0], 8);
  title.visible = sub.visible = false;

  // skaters for the finale
  const skaters = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.person(g, [0, 0.25, 0]); kit.box(g, [1.2, 0.12, 0.35], 0xe86a5c, [0, 0.08, 0]);
    skaters.push({ g, rx: 70 - (n % 3) * 6, rz: 50 - (n % 3) * 5, a0: n * 0.22 + (n % 3) * 0.05, v: -0.22 });
  }

  // Gus
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const GUSG = new THREE.Vector3(-HX - 1.4, HY0 + 1.4, -3);                    // on the outside ledge of the west glass
  const TOP = new THREE.Vector3(...rockRings[3][4]);
  const nextB = kit.bubble(scene, 'Next?', [TOP.x + 1.2, TOP.y + 2.6, TOP.z], 1.6); nextB.visible = false;

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + (sun.position.x - sun.target.position.x - 120) * 0, sun.position.y, z + 140); };
  const inside = t => t >= T0(11) && t < T0(18);
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    focusSun(t < T0(1) ? 0 : 0, t < T0(1) ? -60 : 0);

    // plaza waves (S18 on)
    setWaves(2.4 * prog(t, T0(18) + 0.2, 2.2, ease.out));
    walkers.forEach(w => {
      const a = w.a0 + w.v * t * 6, x = w.cx + Math.cos(a) * w.rx, z = w.cz + Math.sin(a) * w.rz;
      const inPlaza = x > PLZ.x0 + 2 && x < PLZ.x1 - 2 && z > PLZ.z0 + 2 && z < PLZ.z1 - 2 && Math.hypot(x / 44, z / 36) > 1;
      w.p.visible = inPlaza && !(t >= T0(19) && t < T0(20)); w.p.position.set(x, hAt(x, z) + Math.abs(Math.sin(t * 9 + a * 30)) * 0.1, z);
    });

    // hall placement: S1 rises on the ground, S4 slides out west, S5 slides through the block
    let hx = 0, hy = -12, rise = prog(t, T0(1) + 0.15, 1.6, ease.out);
    if (t >= T0(4)) { const k = prog(t, T0(4) - 0.05, 0.65, ease.inOut); hx = lerp(0, -105, k); hy = lerp(-12, 0, k); }
    if (t >= T0(5)) { const k = prog(t, T0(5) + 1.1, 2.0, ease.inOut); hx = lerp(-105, 0, k); hy = 0; }
    hall.visible = t >= T0(1);
    hall.position.set(hx, hy, 0); hall.scale.y = t < T0(2) ? Math.max(0.01, rise) : 1;
    ceil.visible = t >= T0(2);
    vis(lblShoe, t, T0(1) + 1.2, T0(2)); if (lblShoe.visible) pop(lblShoe, t, T0(1) + 1.2);
    // parcel
    tape.visible = t >= T0(3) && t < T0(4);
    tapeTop.scale.x = Math.max(0.01, prog(t, T0(3) + 0.1, 0.6, ease.out));
    tapeBand.forEach(b => (b.scale.y = b.scale.z = 1, b.visible = t > T0(3) + 0.5));
    labelMesh.scale.setScalar(Math.max(0.01, prog(t, T0(3) + 0.8, 0.4, ease.back)));
    vis(qBub, t, T0(3) + 1.3, T0(4)); if (qBub.visible) pop(qBub, t, T0(3) + 1.3);

    // block drop (S4) -> x-ray + carve (S5-S6) -> rock (S7) -> structure x-ray (S10)
    bld.visible = t >= T0(4);
    const drop = prog(t, T0(4) + 0.15, 0.7, ease.in);
    bld.position.y = lerp(90, 0, drop) + (t > T0(4) + 0.85 ? Math.sin((t - T0(4) - 0.85) * 18) * 0.8 * Math.max(0, 1 - (t - T0(4) - 0.85) * 2.5) : 0);
    const xr1 = t >= T0(5) && t < T0(7) + 0.2 ? prog(t, T0(5) + 0.5, 0.5) * (1 - prog(t, T0(7) - 0.1, 0.4)) : 0;
    const xr2 = t >= T0(10) && t < T0(11) ? prog(t, T0(10), 0.5) : 0;
    const xr = Math.max(xr1, xr2);
    rockMat.opacity = 1 - 0.82 * xr;
    const wood = xr1 > 0.05 ? 1 : 0; sideW.forEach(w => w.material.color.setHex(wood ? 0xd59a5c : 0xffffff)); endMat.color.setHex(wood ? 0xd59a5c : 0xffffff); rockMat.depthWrite = xr < 0.4; rock.castShadow = !inside(t);
    cav.visible = xr1 > 0.3 && t > T0(5) + 3.4;
    cavParts.forEach((m, n) => { if (cav.visible) pop(m, t, T0(5) + 3.4 + n * 0.09, 0.4); });
    cavPeople.forEach(c => { const x = -30 + (((c.x0 + c.v * t) % 56) + 56) % 56; c.p.position.set(x + 2, c.side > 0 ? 9.6 : 11, c.side); });
    vis(lblHall2, t, T0(6) + 0.3, T0(7)); if (lblHall2.visible) pop(lblHall2, t, T0(6) + 0.3);
    vis(lblFoyer, t, T0(6) + 1.6, T0(7)); if (lblFoyer.visible) pop(lblFoyer, t, T0(6) + 1.6);
    setMorph(prog(t, T0(7) + 0.3, 2.4, ease.inOut));
    chips.forEach(c => {
      const d = t - c.t0; c.m.visible = d > 0 && d < 2.2 && t < T0(8);
      if (c.m.visible) { c.m.position.copy(c.p0).addScaledVector(c.v, d); c.m.position.y += -9.8 * d * d * 0.5 * 1.6; c.m.rotation.set(d * c.spin, d * c.spin * 0.7, 0); }
    });
    // wobble (S8)
    const wob = t >= T0(8) && t < T0(9) + 0.3 ? Math.sin((t - T0(8)) * 9) * 0.035 * (1 - prog(t, T0(9) - 0.2, 0.5)) : 0;
    bld.rotation.z = wob; hall.rotation.z = wob;
    vis(warn, t, T0(8) + 0.3, T0(9)); if (warn.visible) pop(warn, t, T0(8) + 0.3);
    // structure (S10)
    const grow = prog(t, T0(10) + 0.3, 1.8, ease.out);
    edges.forEach((e, n) => kit.growRod(e, t >= T0(10) && t < T0(11) ? clamp(grow * 1.5 - (n % 9) * 0.06) : 0));
    sideW.forEach(w => (w.material.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.9 * prog(t, T0(10) + 2.4, 0.6) : 0));
    vis(lbl40, t, T0(10) + 1.0, T0(11)); if (lbl40.visible) pop(lbl40, t, T0(10) + 1.0);
    vis(lbl1m, t, T0(10) + 3.2, T0(11)); if (lbl1m.visible) pop(lbl1m, t, T0(10) + 3.2);

    // glass ends (S12 on): concrete end walls fade out, glass appears; corrugation from S13
    const gl = prog(t, T0(12) + 0.5, 1.0);
    endMat.opacity = 1 - gl; endMat.depthWrite = gl < 0.5; endW.forEach(w => (w.visible = gl < 0.99));
    glasses.forEach(g => (g.visible = gl > 0.01)); mullions.visible = gl > 0.01; glassMat.opacity = 0.32 * gl;
    const amp = 0.45 * prog(t, T0(13) + 1.6, 1.2, ease.out); glasses.forEach(g => { if (g.userData.amp !== amp) { g.userData.amp = amp; g.userData.setAmp(amp); } });
    vis(sadBub, t, T0(11) + 0.5, T0(12) + 0.4); if (sadBub.visible) pop(sadBub, t, T0(11) + 0.5);
    // sound rings + scattered sparks
    const sOn = t >= T0(13) && t < T0(15);
    sRings.forEach((m, n) => {
      const u = ((t - T0(13)) * 0.55 + n / 5) % 1; m.visible = sOn;
      const x = lerp(30, HX - 1, u); m.position.set(x, HY0 + 10, 0); m.scale.setScalar(2 + u * 9); m.material.opacity = 0.85 * (1 - u * 0.6);
    });
    const scat = prog(t, T0(13) + 2.2, 0.4);
    sparks.forEach(s => {
      const u = (((t - T0(13)) * 0.7 + s.ph) % 1); s.m.visible = sOn && scat > 0.5;
      s.m.position.set(HX - 1.2 + s.vx * u, s.y + s.vy * u, clamp(s.z + s.vz * u, -10.5, 10.5));
    });
    vis(lblWavy, t, T0(13) + 1.8, T0(14)); if (lblWavy.visible) pop(lblWavy, t, T0(13) + 1.8);
    vis(lblDouble, t, T0(14) + 0.5, T0(15)); if (lblDouble.visible) pop(lblDouble, t, T0(14) + 0.5);
    // orchestra sways
    orchestra.forEach((p, n) => (p.rotation.z = Math.sin(t * 4 + n) * 0.08));
    conductor.rotation.z = Math.sin(t * 6) * 0.25;
    // gold grain sweep (S16)
    const sw = prog(t, T0(16) + 0.4, 2.4, ease.inOut);
    grains.forEach((g, n) => { g.visible = sw > 0.005; g.scale.x = Math.max(0.005, sw); });
    vis(lbl50, t, T0(16) + 3.0, T0(17)); if (lbl50.visible) pop(lbl50, t, T0(16) + 3.0);

    // audience: turn round to glare at Gus (S17)
    const turnT = T0(17) + 2.2;
    if (t >= T0(17) - 0.05 && t < T0(18) + 0.05) setAudience((i, x) => Math.PI * prog(t, turnT + (x + 36) * 0.02, 0.5), i => t > turnT + 0.6 ? Math.abs(Math.sin(t * 6 + i)) * 0.06 : 0);
    else if (audYaw[0] !== 0) setAudience(() => 0, () => 0);
    vis(tap, t, T0(17) + 0.7, T0(17) + 2.4); if (tap.visible) pop(tap, t, T0(17) + 0.7);
    shh.forEach((b, n) => { vis(b, t, turnT + 0.8 + n * 0.5, T0(18)); if (b.visible) pop(b, t, turnT + 0.8 + n * 0.5); });

    // skaters (S18-S19)
    skaters.forEach(s => {
      s.g.visible = t >= T0(18) && t < T0(20);
      const a = s.a0 + s.v * (t - T0(18)), x = Math.cos(a) * s.rx, z = 6 + Math.sin(a) * s.rz;
      const h = hAt(x, z), hx = hAt(x + 0.5, z) - h;
      s.g.position.set(x, h, z); s.g.rotation.set(0, -a + (s.v > 0 ? -Math.PI / 2 : Math.PI / 2), hx * 0.8);
    });
    // S19 crowd streams in
    vis(lbl2001, t, T0(19) + 0.3, T0(19) + 2.2); if (lbl2001.visible) pop(lbl2001, t, T0(19) + 0.3);
    vis(lbl2005, t, T0(19) + 2.2, T0(20)); if (lbl2005.visible) pop(lbl2005, t, T0(19) + 2.2, 0.35);
    vis(lblLate, t, T0(19) + 2.4, T0(20)); if (lblLate.visible) pop(lblLate, t, T0(19) + 2.4);
    streamers.forEach(s => {
      const u = ((t - T0(19)) * 0.28 + s.ph) % 1; s.p.visible = t >= T0(19) && t < T0(20);
      const x = lerp(s.x0, s.x1, u), z = lerp(s.z0, s.z1, u); s.p.position.set(x, hAt(x, z) + Math.abs(Math.sin(t * 10 + s.ph * 20)) * 0.12, z);
    });

    // finale titles
    vis(title, t, T0(20) + 0.5, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.5);
    vis(sub, t, T0(20) + 1.0, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.0);
    vis(nextB, t, T0(21) + 0.7, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 0.7);

    // Gus: pecks the west glass (S17), lands on the top of the rock (S20-S21)
    let g = false;
    if (t >= T0(17) && t < T0(18)) {
      g = true; const k = prog(t, T0(17) - 0.2, 0.9, ease.out);
      gus.position.set(GUSG.x - lerp(14, 0, k), GUSG.y + lerp(9, 0, k), GUSG.z + lerp(6, 0, k)); gus.rotation.y = 0;
      gus.userData.flap(t, k < 0.98);
      const peck = t > T0(17) + 0.7 ? Math.max(0, Math.sin((t - T0(17)) * 13)) : 0;
      gus.rotation.z = -0.45 * peck;
    } else if (t >= T0(20) + 1.2) {
      g = true; const k = prog(t, T0(20) + 1.2, 1.8, ease.out);
      gus.position.set(TOP.x + lerp(-30, 0, k), TOP.y + lerp(26, 0, k), TOP.z + lerp(30, 0, k)); gus.rotation.set(0, -0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = g;
  });
  // stream of visitors walking up to the rock (S19)
  const streamers = [], rSt = rng(41);
  for (let n = 0; n < 60; n++) { const a = rSt() * Math.PI * 2; streamers.push({ p: kit.person(scene, [0, 0, 0]), x0: Math.cos(a) * 92, z0: 6 + Math.sin(a) * 58, x1: Math.cos(a) * 34, z1: Math.sin(a) * 28, ph: rSt() }); }
  streamers.forEach(s => (s.p.visible = false));

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.4 }));
  const rp = (a, r, y) => [RC.x + Math.sin(a) * r, y, RC.z + Math.cos(a) * r];
  // S0 hook: skim the roundabout against the traffic, past the lamp posts, ending on the plaza
  dir.follow(0, (t, u) => {
    const a = lerp(-1.4, 0.2, u), k = 0.3 * ease.inOut(clamp((u - 0.5) / 0.5));
    const pos = rp(a, 97, lerp(2.6, 11, ease.inOut(u)));
    const side = rp(a - 0.2, 79, 1.2);
    return { pos, look: [lerp(side[0], 0, k), lerp(side[1], 2, k), lerp(side[2], -10, k)] };
  });
  dir.add({ t0: T0(1), from: { pos: [-64, 96, 54], look: [0, 0, 0] }, to: { pos: [-30, 78, 18], look: [6, 2, 0] }, drift: 0.6 })
    .add({ t0: T0(2), from: { pos: [48, 9, 74], look: [-4, 10, 10] }, to: { pos: [2, 8, 40], look: [-16, 9, 12] }, drift: 0.5, push: 0.05 })
    // S4: the block drops, seen from low on the plaza
    .add({ t0: T0(4), from: { pos: [56, 5, 64], look: [0, 30, 0] }, to: { pos: [40, 8, 58], look: [-10, 24, 0] }, push: 0.1, drift: 0.3 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 74, radius2: 54, height: 34, height2: 22, a0: -0.1, a1: 1.5, lookY: 16 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 108, radius2: 74, height: 44, height2: 16, a0: -2.7, a1: -0.9, lookY: 22 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [92, 40, 62], look: [0, 26, 0] }, to: { pos: [58, 6, 54], look: [28, 7, 24] }, ease: ease.inOut, push: 0, drift: 0.5 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 108, radius2: 84, height: 50, height2: 30, a0: 1.5, a1: -0.4, lookY: 24 }, push: 0 })
    // S11-S12: skim along the aisle at head height towards the west end wall
    .add({ t0: T0(11), from: { pos: [30, 17.6, 0.2], look: [-40, 19, 0] }, to: { pos: [-14, 17.2, -0.2], look: [-40, 21, 0] }, push: 0, drift: 0.35 })
    .add({ t0: T0(13), from: { pos: [4, 19, 8], look: [40, 22, 0] }, to: { pos: [24, 18, 3], look: [40, 23, -1] }, push: 0, drift: 0.45 })
    .add({ t0: T0(14), from: { pos: [130, 3.5, 44], look: [40, 20, 0] }, to: { pos: [100, 10, -22], look: [40, 22, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: [82, 23, 1], look: [20, 22, 0] }, to: { pos: [-14, 20, 5], look: [-40, 22, -10] }, ease: ease.inOut, push: 0, drift: 0 });
  // S5: track the shoebox as it slides through the x-ray block
  dir.follow(T0(5), (t, u) => {
    const hx = hall.position.x, k = ease.inOut(u);
    return { pos: [lerp(30, -40, k), lerp(52, 40, k), lerp(96, 78, k)], look: [lerp(hx, 0, 0.4), 16, 0] };
  });
  dir.follow(T0(17), (t, u) => {
    const k = ease.inOut(clamp((u - 0.32) / 0.5));
    const pos = [lerp(-34.5, -37.6, k), lerp(HY0 + 4.2, HY0 + 9.5, k), lerp(0.5 + u * 1.5, 9.5, k)];
    const look = [lerp(-41.8, -6, k), lerp(HY0 + 2.4, HY0 + 2, k), lerp(-3, -3, k)];
    return { pos, look };
  });
  dir.follow(T0(18), (t, u) => {
    const s0 = skaters[0], a = s0.a0 + s0.v * (t - T0(18)), x = Math.cos(a) * s0.rx, z = 6 + Math.sin(a) * s0.rz;
    const b = a + 0.16, bx = Math.cos(b) * (s0.rx + 7), bz = 6 + Math.sin(b) * (s0.rz + 7);
    const c = a - 0.45, cx = Math.cos(c) * s0.rx * 0.9, cz = 6 + Math.sin(c) * s0.rz * 0.9;
    return { pos: [bx, hAt(bx, bz) + 3.0 + 2 * u, bz], look: [cx, hAt(cx, cz) + 1.5 + 4 * u, cz] };
  });
  // S19: low dolly through the crowd streaming in
  dir.add({ t0: T0(19), from: { pos: [86, 6, 64], look: [0, 22, 0] }, to: { pos: [56, 8, 42], look: [0, 26, 0] }, push: 0, drift: 0.45 });
  dir.follow(T0(20), (t, u) => {
    const a = lerp(-0.9, 0.6, ease.inOut(clamp(u / 0.62)));
    const wide = [Math.sin(a) * 140, 40, Math.cos(a) * 140];
    const close = [TOP.x + 4.5, TOP.y + 2.8, TOP.z + 6];
    const m = ease.inOut(clamp((u - 0.42) / 0.42));
    return { pos: [lerp(wide[0], close[0], m), lerp(wide[1], close[1], m), lerp(wide[2], close[2], m)], look: [lerp(0, TOP.x, m), lerp(40, TOP.y + 1.5, m), lerp(0, TOP.z, m)] };
  });
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(9), T0(15), at(/^(forty|40)/i), at(/^(fifty|50)/i), at(/^(twelve|1200|1,200)/i), at(/^(2001|thousand)/i), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // framing check: warn if a shot's camera can't see its subject
  setMorph(1); scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry.type === 'BoxGeometry' && o.parent === scene) occ.push(o); }); occ.push(rock);
  dir.shots.forEach((s, i) => { if (s.from && s.from.pos[1] > 30) { for (const e of [s.from, s.to]) if (!kit.isClear(occ.filter(o => o !== rock), e.pos, e.look, 2)) console.error(`casa: shot ${i} blocked`); } });
  setMorph(0);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.2, T0(3) + 1.3, T0(6) + 0.3, T0(6) + 1.6, T0(10) + 1.0, T0(10) + 3.2, T0(13) + 1.8, T0(14) + 0.5, T0(16) + 3.0, T0(19) + 0.3, T0(19) + 2.2, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.85, type: 'thud' }, { t: T0(8) + 0.3, type: 'thud' }, { t: T0(9), type: 'ding' }, { t: T0(12) + 0.5, type: 'ding' }, { t: T0(17) + 0.7, type: 'pop' }, { t: T0(21) + 0.7, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

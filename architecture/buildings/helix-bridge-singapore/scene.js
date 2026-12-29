// Helix Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { DECK_Y, X0, X1, HW, SPANS, PIER_X, AX_Y, RA, RB, PITCH, helixPt, helixTube, bendable, spanSag, personArms, withFollow, merged, boxGeo, skyline, otter, textCard, mergeGeometries } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.3 && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const Y = DECK_Y;
  scene.fog.near = 320; scene.fog.far = 1300;

  // ---------------- world: bay, quays, skyline ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), kit.mat(0x5fa3c4, { roughness: 0.3, metalness: 0.15 }));
  water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  // ripple flecks on the water (instanced, drift slowly) so low shots have texture
  const NF = 1500, fleckM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.04, 0.18), new THREE.MeshBasicMaterial({ color: 0xbfe2f0 }), NF);
  const fleckP = []; { const r = rng(11); for (let i = 0; i < NF; i++) fleckP.push([-150 + r() * 300, -250 + r() * 500, r() * 6]); }
  scene.add(fleckM);
  const landM = kit.mat(0xd8d0bf), paveM = kit.mat(0xc9bfae);
  kit.box(scene, [1400, 6, 3000], 0, [-850, -3.5, 0], { material: landM });          // west land, top y 2.5
  kit.box(scene, [1400, 6, 3000], 0, [850, -3.5, 0], { material: landM });           // east land
  kit.box(scene, [300, 6, 1200], 0, [0, -3.5, -860], { material: landM });          // north shore behind the bay
  kit.box(scene, [300, 6, 1200], 0, [0, -3.5, 1060], { material: landM });          // far south shore
  for (const sx of [-1, 1]) kit.box(scene, [3, 0.4, 3000], 0, [sx * 151.5, 2.5, 0], { material: paveM });
  kit.box(scene, [300, 0.4, 3], 0, [0, 2.5, -261.5], { material: paveM });
  const bldM = new THREE.MeshStandardMaterial({ color: 0xc3c9d0, roughness: 0.8, emissive: 0xffd08a, emissiveIntensity: 0 });
  const bldM2 = new THREE.MeshStandardMaterial({ color: 0xa9b7c6, roughness: 0.4, metalness: 0.2, emissive: 0xffe2b0, emissiveIntensity: 0 });
  skyline(scene, [[-420, -720, 420, -300, 30, 60, 240, 0.85]], bldM2, 5);              // downtown towers across the bay
  skyline(scene, [[-520, -300, -190, 420, 28, 12, 70, 0.7], [190, -300, 520, 420, 28, 12, 90, 0.7]], bldM, 9);
  skyline(scene, [[-300, 480, 300, 900, 34, 10, 50, 0.6]], bldM, 13);
  // promenade trees, lamps, benches along both quays
  for (const sx of [-1, 1]) for (let z = -255; z < 420; z += 5) {
    const x = sx * (154 + ((Math.round(z) * 7) % 2));
    kit.tree(scene, [x, 2.5, z], 1.5 + (((z * 13) % 5) + 5) % 5 * 0.12);
    kit.tree(scene, [sx * (166 + (z % 3)), 2.5, z + 3.5], 1.9);
  }
  const lampG = [];
  for (const sx of [-1, 1]) for (let z = -255; z < 420; z += 9) { lampG.push(boxGeo(0.18, 5, 0.18, sx * 151.6, 2.5, z + 4)); lampG.push(boxGeo(0.9, 0.25, 0.4, sx * 151.3, 7.5, z + 4)); }
  merged(kit, scene, lampG, 0x4a5058);
  const lampHeadM = kit.mat(0xfff1c8, { unique: true, emissive: 0xfff1c8, emissiveIntensity: 0.2 });
  const lh = []; for (const sx of [-1, 1]) for (let z = -255; z < 420; z += 9) lh.push(boxGeo(0.7, 0.12, 0.3, sx * 151.3, 7.38, z + 4));
  merged(kit, scene, lh, 0, { material: lampHeadM, cast: false });
  const benchG = []; for (const sx of [-1, 1]) for (let z = -250; z < 420; z += 18) { benchG.push(boxGeo(0.6, 0.45, 2.2, sx * 157.5, 2.5, z + 4)); benchG.push(boxGeo(2.4, 2.6, 2.4, sx * 161, 2.5, z + 11)); }
  merged(kit, scene, benchG, 0xb98b4e);
  const tileG = []; for (const sx of [-1, 1]) for (let z = -255; z < 420; z += 1.6) tileG.push(boxGeo(13, 0.04, 0.7, sx * 157, 2.5, z));
  merged(kit, scene, tileG, 0x6f655a, { cast: false });
  const bedG = []; for (const sx of [-1, 1]) for (let z = -255; z < 420; z += 5) bedG.push(boxGeo(1.6, 0.35, 1.6, sx * (154 + ((Math.round(z) * 7) % 2)), 2.5, z));
  merged(kit, scene, bedG, 0x5f8f3f, { cast: false });
  // railings at the quay edge
  const qr = []; for (const sx of [-1, 1]) { qr.push(boxGeo(0.1, 0.1, 3000, sx * 150.2, 3.6, 0)); for (let z = -1500; z < 1500; z += 3) qr.push(boxGeo(0.08, 1.1, 0.08, sx * 150.2, 2.5, z)); }
  merged(kit, scene, qr, 0x6d747c);

  // ---------------- the bridge ----------------
  // abutment plazas and stairs
  for (const sx of [-1, 1]) {
    kit.box(scene, [12, Y, 12], 0xd9d4cb, [sx * 146, 0, 0]);
    for (let k = 0; k < 6; k++) kit.box(scene, [2, 2.5 + k * 1.25, 10], 0xcfc8bb, [sx * (153 + (5 - k) * 2), 0, 0]);
  }
  const pierM = kit.mat(0xd9d4cb, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 });
  const piers = PIER_X.map(x => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, Y - 3.6, 12), pierM); c.position.y = (Y - 3.6) / 2; c.castShadow = true; g.add(c);
    kit.box(g, [3, 0.8, 7], 0, [0, Y - 3.6, 0], { material: pierM });
    return g;
  });
  // naive girder (S1-S3)
  const girderM = kit.mat(0xb4b9bf, { unique: true, emissive: 0xff4a1f, emissiveIntensity: 0 });
  const girder = kit.box(scene, [X1 - X0, 2.8, 2 * HW], 0, [0, Y - 3.2, 0], { material: girderM });
  // the deck: slim tray + rails (bendable for the sag beat)
  const deckGeos = [new THREE.BoxGeometry(X1 - X0, 0.4, 2 * HW, 280, 1, 1).translate(0, Y - 0.2, 0)];
  for (const z of [-HW + 0.1, HW - 0.1]) deckGeos.push(new THREE.BoxGeometry(X1 - X0, 0.08, 0.1, 280, 1, 1).translate(0, Y + 1.1, z));
  const deckGeo = mergeGeometries(deckGeos);
  const deckB = bendable(deckGeo);
  const deck = new THREE.Mesh(deckGeo, kit.mat(0xe4ddd0)); deck.castShadow = true; deck.receiveShadow = true; scene.add(deck);
  const deckFloor = kit.box(scene, [X1 - X0, 0.05, 2 * HW - 0.4], 0xb98b4e, [0, Y, 0]);   // timber walkway strip
  // posts under the rails (static; hidden during the sag)
  const postG = []; for (const z of [-HW + 0.1, HW - 0.1]) for (let x = X0 + 1; x < X1; x += 2.5) postG.push(boxGeo(0.06, 1.1, 0.06, x, Y, z));
  const posts = merged(kit, scene, postG, 0x8e959c);

  // helices: major = 3 tubes, minor = 2 tubes, opposite hand
  const steelM = kit.mat(0xe6eaee, { unique: true, roughness: 0.35, metalness: 0.45, emissive: 0xffffff, emissiveIntensity: 0 });
  const minorM = kit.mat(0xd5dbe1, { unique: true, roughness: 0.35, metalness: 0.45, emissive: 0xffffff, emissiveIntensity: 0 });
  const mkTube = (r, dir, ph, rad, mat, xa = X0, xb = X1) => { const g = helixTube(r, dir, ph, rad, xa, xb); const m = new THREE.Mesh(g, mat); m.castShadow = true; scene.add(m); return { m, b: bendable(g), n: g.index.count }; };
  const major = [-0.2, 0, 0.2].map(ph => mkTube(RA, 1, ph, 0.17, steelM));
  const minor = [-0.13, 0.13].map(ph => mkTube(RB, -1, ph + Math.PI, 0.15, minorM, X1, X0));   // built from the far end (it winds in the other way)
  const grow = (o, k) => { o.m.visible = k > 0.001; o.m.geometry.setDrawRange(0, Math.floor(o.n * clamp(k) / 6) * 6); };
  // night light strips along the outer helix
  const strips = [-0.2, 0, 0.2].map(ph => {
    const g = helixTube(RA + 0.22, 1, ph, 0.12, X0, X1, 3, 4);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.visible = false; scene.add(m); return m;
  });
  // struts + ties (instanced)
  const STEP = 2.5, strutX = []; for (let x = X0 + 1.25; x < X1; x += STEP) strutX.push(x);
  const NS = strutX.length;
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  const struts = new THREE.InstancedMesh(cyl, kit.mat(0xdfe3e7, { roughness: 0.4, metalness: 0.4 }), NS * 2); struts.castShadow = true; scene.add(struts);
  const strutAB = strutX.flatMap((x, i) => {
    const A = helixPt(x, RA, 1, 0), B = helixPt(x, RB, -1, Math.PI);
    const B2 = helixPt(x + STEP * 0.5, RB, -1, Math.PI);
    return [[A, B, 0.09], [A, B2, 0.045]];
  });
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = new THREE.Vector3(), _P = new THREE.Vector3(), UP = V(0, 1, 0), _d = V(0, 0, 0);
  const setStrut = (j, k) => {
    const [A, B, r] = strutAB[j];
    _d.copy(B).sub(A); const len = _d.length(); _Q.setFromUnitVectors(UP, _d.normalize());
    _S.set(k > 0 ? r : 0, Math.max(1e-3, len * k), k > 0 ? r : 0); _M.compose(A, _Q, _S); struts.setMatrixAt(j, _M);
  };
  // canopy: curved glass + mesh panels over the walkway
  const PL = 3.6, panelX = []; for (let x = X0 + PL / 2; x < X1; x += PL + 0.3) panelX.push(x);
  const arc = (r) => new THREE.CylinderGeometry(r, r, PL, 10, 1, true, Math.PI / 2 - 0.95, 1.9).rotateZ(Math.PI / 2);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fd0e8, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.2, side: THREE.DoubleSide, emissive: 0xbfe8ff, emissiveIntensity: 0 });
  const meshM = new THREE.MeshStandardMaterial({ color: 0xb4bbc2, transparent: true, opacity: 0.7, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide, emissive: 0xffe0b0, emissiveIntensity: 0 });
  const panelsG = new THREE.InstancedMesh(arc(3.7), glassM, panelX.length), panelsM = new THREE.InstancedMesh(arc(3.75), meshM, panelX.length);
  panelsG.castShadow = panelsM.castShadow = true; scene.add(panelsG, panelsM);
  const _E = new THREE.Euler();
  const setPanel = (i, k) => {
    const x = panelX[i], im = i % 2 ? panelsM : panelsG;
    _E.set((1 - k) * 1.6 * (i % 4 < 2 ? 1 : -1), 0, 0); _Q.setFromEuler(_E);
    _S.set(k > 0 ? 1 : 0, k > 0 ? 1 : 0, k > 0 ? 1 : 0); _P.set(x, AX_Y - 0.1 + (1 - k) * 6, 0);
    _M.compose(_P, _Q, _S); im.setMatrixAt(i, _M);
    // the other mesh hides this slot
    _S.set(0, 0, 0); _M.compose(_P, _Q, _S); (i % 2 ? panelsG : panelsM).setMatrixAt(i, _M);
  };
  // viewing pods
  const POD = [{ x: -70, s: 1 }, { x: -10, s: -1 }, { x: 50, s: 1 }, { x: 105, s: -1 }];
  const PZ = 10.6, PRX = 4.6, PRZ = 3.9;
  const podFloorM = kit.mat(0xe9e3d6), podRailM = kit.mat(0x9aa2aa, { metalness: 0.4, roughness: 0.4 });
  const podGlassM = new THREE.MeshStandardMaterial({ color: 0xa9d6ea, transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.1 });
  POD.forEach(p => {
    const g = new THREE.Group(); g.position.set(p.x, 0, 0); scene.add(g); p.g = g;
    const inner = new THREE.Group(); inner.position.z = p.s * PZ; g.add(inner); p.inner = inner;
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 28), podFloorM); fl.scale.set(PRX, 1, PRZ); fl.position.y = Y - 0.25; fl.castShadow = fl.receiveShadow = true; inner.add(fl);
    const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.06, 28), kit.mat(0xb98b4e)); wood.scale.set(PRX, 1, PRZ); wood.position.y = Y + 0.02; inner.add(wood);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40), podRailM); rail.rotation.x = Math.PI / 2; rail.scale.set(PRX, PRZ, 1); rail.position.y = Y + 1.12; inner.add(rail);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.05, 32, 1, true), podGlassM); gl.scale.set(PRX, 1, PRZ); gl.position.y = Y + 0.55; inner.add(gl);
    // bridge neck between deck and pod
    kit.box(g, [3, 0.5, PZ - PRZ - HW + 1.4], 0xe9e3d6, [0, Y - 0.5, p.s * (HW + (PZ - PRZ - HW + 1.4) / 2 - 0.7)]);
    // brackets under the pod back to the helix
    for (const dx of [-2.2, 2.2]) kit.rod(inner, [dx, Y - 0.4, 0], [dx * 0.6, Y - 3.2, -p.s * (PZ - 4.6)], 0.12, 0x9aa2aa);
  });
  // steel mountain on a barge (S2, S8)
  const BARGE = V(-42, 0, 32);
  const barge = kit.box(scene, [26, 1.6, 14], 0x5a6068, [BARGE.x, -0.4, BARGE.z]);
  const plates = []; { const r = rng(4); let n = 0; for (let lay = 0; lay < 14; lay++) { const w = 12 - lay * 0.8; for (let i = 0; i < 14 - lay; i++) { plates.push([BARGE.x + (r() - 0.5) * w * 1.5, 1.2 + lay * 0.9, BARGE.z + (r() - 0.5) * w * 0.8, r() * 3, n++]); } } }
  const NPl = plates.length;
  const plateM = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 0.6, 1.8), kit.mat(0x8e959c, { metalness: 0.4, roughness: 0.5 }), NPl); plateM.castShadow = true; scene.add(plateM);
  const KEEP = Math.round(NPl / 5);

  // boats on the bay
  const boats = [];
  const mkBoat = (col) => { const g = new THREE.Group(); kit.box(g, [2.6, 1.2, 9], col, [0, -0.3, 0]); kit.box(g, [2.2, 1.3, 5], 0xf4efe4, [0, 0.9, -0.5]); kit.box(g, [2.6, 0.15, 6], 0x9b3b2a, [0, 2.2, -0.5]); for (const z of [-2.5, 1.5]) for (const s of [-1, 1]) kit.box(g, [0.12, 1.3, 0.12], 0x3a3f47, [s * 1.1, 0.9, z]); scene.add(g); return g; };
  [[-120, 1], [-60, -1], [12, 1], [70, -1], [125, 1], [-100, -1], [40, 1]].forEach(([x, d], n) => boats.push({ g: mkBoat([0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][n % 4]), x, d, z0: n * 83, v: 4 + (n % 3) }));
  // hook boats: close lane beside the west quay, coming toward the camera
  const hookBoats = []; for (let n = 0; n < 10; n++) hookBoats.push({ g: mkBoat([0xf2c14e, 0x4f8fd6, 0xe86a5c, 0x6cc3a0][n % 4]), z0: -40 - n * 22, x: n % 2 ? -144.5 : -137 });
  const buoyG = []; for (let z = -250; z < 0; z += 12) buoyG.push(new THREE.CylinderGeometry(0.4, 0.5, 1.2, 8).translate(-141 + (z % 24 ? 1.5 : 0), 0.4, z));
  merged(kit, scene, buoyG, 0xf08a4b);

  // people ---------------------------------------------------------------
  const rP = rng(8), mk = n => personArms(kit, scene, n);
  const quay = []; for (let n = 0; n < 60; n++) quay.push({ p: mk(n), x: (n % 2 ? -1 : 1) * (152.6 + (n % 4) * 1.6), z0: -250 + rP() * 600, v: (n % 4 < 2 ? 1 : -1) * (1.1 + rP() * 0.5) });
  const walkers = []; for (let n = 0; n < 34; n++) walkers.push({ p: mk(n + 3), z: -2.1 + (n % 4) * 1.4, x0: X0 + 4 + rP() * 272, v: (n % 2 ? 1 : -1) * (1.0 + rP() * 0.4) });
  const sag = []; for (let n = 0; n < 16; n++) sag.push({ p: mk(n + 1), z: -2 + (n % 4) * 1.3, x: -26 + n * 3.4 });
  const sunGroup = []; for (let n = 0; n < 7; n++) sunGroup.push({ p: mk(n + 2), x: 14 + n * 1.9, z: -1.8 + (n % 3) * 1.6 });
  const podFolk = []; for (let n = 0; n < 12; n++) podFolk.push({ p: mk(n + 4), a: n / 12 * Math.PI * 2, r: 0.55 + (n % 3) * 0.12 });
  const rush = []; for (let n = 0; n < 70; n++) rush.push({ p: mk(n), z: -2.3 + (n % 5) * 1.15, side: n % 2 ? 1 : -1, d: (n / 2 | 0) * 2.2 + rP() * 1.5 });
  const allPeople = [...quay, ...walkers, ...sag, ...sunGroup, ...podFolk, ...rush];
  allPeople.forEach(o => (o.p.visible = false));

  // opposite-twist markers (S5)
  const mkA = kit.mat(0xff8a3d, { emissive: 0xff8a3d, emissiveIntensity: 0.9 }), mkB = kit.mat(0x3dd6ff, { emissive: 0x3dd6ff, emissiveIntensity: 0.9 });
  const markers = []; for (let n = 0; n < 10; n++) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), n % 2 ? mkB : mkA); a.visible = false; scene.add(a); markers.push(a); }

  // rain + sun disc
  const NR = 1400, rainM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 1.3, 0.03), new THREE.MeshBasicMaterial({ color: 0xdfeaf5, transparent: true, opacity: 0.75 }), NR);
  rainM.frustumCulled = false; scene.add(rainM); rainM.visible = false;
  const rainP = []; { const r = rng(5); for (let i = 0; i < NR; i++) rainP.push([r() * 50 - 25, r() * 30, r() * 40 - 20, 0.7 + r() * 0.6]); }
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff4c2, fog: false })); scene.add(sunDisc); sunDisc.visible = false;

  // Gus, ribbons, otter
  const gus = kit.pigeon(scene, 0.6); gus.visible = false;
  const GAG = POD[2], GAG_P = V(GAG.x - 1.2, Y + 0.05, PZ - 0.6);
  const ribbon = new THREE.Group(); scene.add(ribbon); ribbon.visible = false;
  const ribbons = [[0xff5c8a, 0], [0xffd23f, Math.PI]].map(([col, ph]) => {
    const pts = []; for (let i = 0; i <= 120; i++) { const u = i / 120, a = ph + u * Math.PI * 2 * 2.5; pts.push(V(0.55 * Math.cos(a), 0.35 + 2.3 * u, 0.55 * Math.sin(a))); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.05, 5, false);
    const m = new THREE.Mesh(g, kit.mat(col, { emissive: col, emissiveIntensity: 0.25 })); ribbon.add(m); return { m, n: g.index.count };
  });
  const ROCK = V(GAG.x + 2.5, 0, PZ + 6.5);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), kit.mat(0x8a8378)); rock.scale.set(1.3, 0.55, 1.1); rock.position.copy(ROCK); rock.castShadow = rock.receiveShadow = true; scene.add(rock);
  const rock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), kit.mat(0x7a7468)); rock2.scale.set(1.2, 0.5, 1); rock2.position.copy(ROCK).add(V(-2.2, 0, 0.8)); scene.add(rock2);
  const ott = otter(kit, scene); ott.scale.setScalar(1.25); ott.position.copy(ROCK).add(V(0, 0.75, 0));
  const card = textCard(scene, '10', 1.0, 0.75); card.visible = false;
  const waiting = []; for (let n = 0; n < 10; n++) waiting.push({ p: mk(n + 6), x: -148 + (n % 5) * 1.3, z: -3.5 + (n / 5 | 0) * 2.2 + (n % 2) * 0.6 });
  const ENDPOD = POD[0], GE = V(ENDPOD.x + 0.6, Y + 1.15, PZ + PRZ - 0.05);     // Gus on the outer rail of the first pod

  // bubbles & labels
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.42); bubNext.visible = false;
  const L = (txt, h = 5) => { const s = kit.label(scene, txt, [0, 0, 0], h); s.visible = false; return s; };
  const lbl280 = L('280 m'), lblSteel = L('TONS OF STEEL'), lbl5 = L('5 SPANS'), lbl650 = L('650 t'), lblFifth = L('1/5 THE STEEL');
  const lbl100 = L('100 PEOPLE'), lbl2010 = L('2010'), lbl16k = L('16,000'), lblDNA = L('SPIRAL'), lblTruss = L('TRUSS');
  const title = L('HELIX BRIDGE'), sub = L('Singapore · 2010');
  const rodM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const rod280 = kit.rod(scene, [X0, Y + 1.8, HW + 0.6], [X1, Y + 1.8, HW + 0.6], 0.3, 0, { material: rodM }); rod280.visible = false;

  // ---------------- sky / light overrides ----------------
  const skyDay = new THREE.Color(P.sky), skyRain = new THREE.Color(0x8d98a3), skyNight = new THREE.Color(0x141c38), skyHot = new THREE.Color(0xfff0d0);
  const fogDay = new THREE.Color(P.skyHorizon);
  let savedBg = null;
  function skyOverride(col, k) {
    if (k > 0.001) { if (!savedBg) savedBg = scene.background; scene.background = skyDay.clone().lerp(col, k); scene.fog.color.copy(fogDay.clone().lerp(col, k)); }
    else if (savedBg) { scene.background = savedBg; savedBg = null; scene.fog.color.copy(fogDay); }
  }

  // ---------------- timeline ----------------
  const wrapX = x => X0 + 3 + (((x - X0 - 3) % 274) + 274) % 274;
  const faceX = (p, v) => (p.rotation.y = v >= 0 ? 0 : Math.PI);
  const col = new THREE.Color();
  let deckBent = false;
  on(t => {
    // light: sun + rain (S9), night (S14), golden (S15+)
    const hotK = t >= T0(9) && t < T0(10) ? prog(t, T0(9), 0.3) * (1 - prog(t, T0(9) + D(9) * 0.45, 0.3)) : 0;
    const rainK = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + D(9) * 0.45, 0.35) : 0;
    const nightK = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.6) : 0;
    if (nightK > 0) skyOverride(skyNight, nightK * 0.94); else if (rainK > 0) skyOverride(skyRain, rainK * 0.8); else if (hotK > 0) skyOverride(skyHot, hotK * 0.7); else skyOverride(skyDay, 0);
    const gk = prog(t, T0(15) - 0.2, 1.4);
    if (!savedBg) setGolden(gk);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.75 * nightK) * (1 - 0.35 * rainK) * (1 + 0.25 * hotK);
    sun.intensity = 2.6 * (1 - 0.9 * nightK) * (1 - 0.6 * rainK) * (1 + 0.3 * hotK);
    bldM.emissiveIntensity = bldM2.emissiveIntensity = nightK * 0.22; lampHeadM.emissiveIntensity = 0.2 + nightK * 2;
    minorM.emissiveIntensity = nightK * 0.9; steelM.emissiveIntensity = 0;
    glassM.emissiveIntensity = nightK * 0.5; meshM.emissiveIntensity = nightK * 0.35;
    girderM.emissiveIntensity = t >= T0(2) && t < T0(3) ? 0.2 + 0.12 * Math.sin(t * 9) : 0;
    // sun target follows the action (shadow coverage)
    const fx = t < T0(1) ? -150 : t >= T0(7) && t < T0(8) ? 0 : t >= T0(16) ? ENDPOD.x : t >= T0(12) && t < T0(13) ? GAG.x : 0;
    sun.target.position.set(fx, Y, 0); sun.position.set(fx + 120 + 120 * gk, 200 - 140 * gk, 140);

    // water flecks drift
    for (let i = 0; i < NF; i++) { const [x, z, ph] = fleckP[i]; _P.set(x + Math.sin(t * 0.7 + ph) * 0.8, 0.03, z + ((t * 0.6) % 4)); _Q.identity(); _S.set(1, 1, 1); _M.compose(_P, _Q, _S); fleckM.setMatrixAt(i, _M); }
    fleckM.instanceMatrix.needsUpdate = true;

    // S1 girder slams down (until the twist)
    const gOn = t >= T0(1) + 0.5 && t < T0(3) + 0.5;
    girder.visible = gOn;
    girder.position.y = Y - 3.2 + 30 * (1 - prog(t, T0(1) + 0.5, 0.55, ease.in)) - (t >= T0(3) ? 40 * prog(t, T0(3), 0.5, ease.in) : 0);
    piers.forEach((g, i) => { const tp = T0(1) + 0.1 + i * 0.1; g.visible = t >= tp; g.scale.y = t < tp ? 0.001 : Math.max(0.001, prog(t, tp, 0.45, ease.back)); });
    pierM.emissiveIntensity = 0;
    const deckOn = t >= T0(1) + 0.5;
    deck.visible = deckFloor.visible = deckOn; posts.visible = deckOn;
    rod280.visible = false;
    const t280 = at(/^280/, T0(1)) ?? T0(1) + 2;
    if (t >= t280 - 0.2 && t < T0(2)) { rod280.visible = true; kit.growRod(rod280, prog(t, t280 - 0.2, 0.8, ease.out)); }

    // helices: S3 major winds from the west, S5 minor winds from the east
    const kA = t < T0(3) ? 0 : prog(t, T0(3) + 0.35, D(3) * 0.8, ease.inOut);
    major.forEach(o => grow(o, kA));
    const kB = t < T0(5) ? 0 : prog(t, T0(5) + 0.25, D(5) * 0.8, ease.inOut);
    minor.forEach(o => grow(o, kB));
    // S4 sag + untwist (single helix, crowd on it)
    const sagK = t >= T0(4) && t < T0(5) + 0.4 ? prog(t, T0(4) + 0.5, 1.2, ease.out) * (1 - prog(t, T0(5) + 0.2, 0.4)) : 0;
    const wob = sagK * (1 + 0.18 * Math.sin((t - T0(4)) * 7));
    if (sagK > 0.001) {
      const A = 3.6 * wob, TW = 0.5 * wob;
      const fn = (x, y, z, out) => {
        const s = spanSag(x), ang = TW * s, dy = y - AX_Y, c = Math.cos(ang), sn = Math.sin(ang), st = 1 + 0.12 * s * wob;
        out.set(x, AX_Y + (dy * c - z * sn) * st - A * s, (dy * sn + z * c) * st);
      };
      major.forEach(o => o.b.apply(fn)); deckB.apply((x, y, z, out) => out.set(x, y - A * spanSag(x), z)); deckBent = true;
      posts.visible = false; deckFloor.visible = false;
    } else if (deckBent) { major.forEach(o => o.b.reset()); deckB.reset(); deckBent = false; }
    // S6 struts pop in, spreading out from the camera spot
    const SC = -40;
    for (let j = 0; j < NS * 2; j++) {
      const x = strutX[j >> 1], ts = T0(6) + 0.3 + Math.abs(x - SC) / 70 + (j & 1) * 0.15;
      setStrut(j, t < T0(6) ? 0 : prog(t, ts, 0.35, ease.back));
    }
    struts.instanceMatrix.needsUpdate = true;
    // S7 five spans light up in turn
    if (t >= T0(7) && t < T0(8)) { const k = (t - T0(7) - 0.6) / 0.45; pierM.emissiveIntensity = k > 0 && k < 6 ? 0.5 * (1 - (k % 1)) : 0; }
    // S10 canopy panels flip in from the camera spot outward
    const PC = -20;
    for (let i = 0; i < panelX.length; i++) {
      const x = panelX[i], ts = T0(10) + 0.3 + Math.abs(x - PC) / 45;
      setPanel(i, t < T0(10) ? 0 : prog(t, ts, 0.55, ease.out));
    }
    panelsG.instanceMatrix.needsUpdate = panelsM.instanceMatrix.needsUpdate = true;
    // S11 pods slide out
    POD.forEach((p, i) => {
      const k = t < T0(11) ? 0 : prog(t, T0(11) + 0.3 + i * 0.25, 0.8, ease.back);
      p.g.visible = k > 0.001; p.g.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k));
    });
    // steel plates: pile up in S2, 4/5 fly off in S8
    for (let i = 0; i < NPl; i++) {
      const [x, y, z, r, n] = plates[i];
      const tin = T0(2) + 0.3 + n * (D(2) * 0.6 / NPl);
      let k = t < T0(2) ? 0 : prog(t, tin, 0.35, ease.out), off = 0;
      if (n >= KEEP) { const tout = T0(8) + 0.4 + (NPl - n) * (D(8) * 0.5 / NPl); off = t < T0(8) ? 0 : prog(t, tout, 0.6, ease.in); }
      if (t >= T0(9)) { k = n < KEEP ? 1 : 0; off = 0; }
      const show = k > 0 && off < 1 && (t < T0(3) || (t >= T0(8) && t < T0(9)));
      _E.set(0, r + off * 4, off * 2); _Q.setFromEuler(_E); _S.setScalar(show ? 1 : 0);
      _P.set(x + off * 30, y + 14 * (1 - k) + off * 60, z + off * 10); _M.compose(_P, _Q, _S); plateM.setMatrixAt(i, _M);
    }
    plateM.instanceMatrix.needsUpdate = true;

    // night light strips: colours race along x
    strips.forEach(m => {
      m.visible = nightK > 0.01;
      if (!m.visible) return;
      const pos = m.geometry.attributes.position, c = m.geometry.attributes.color;
      for (let i = 0; i < pos.count; i++) { const h = ((pos.getX(i) / 70 - t * 0.5) % 1 + 1) % 1; col.setHSL(h, 1.0, 0.5); c.setXYZ(i, col.r * nightK, col.g * nightK, col.b * nightK); }
      c.needsUpdate = true;
    });

    // markers (S5): orange rides the major helix one way, blue the minor the other way
    markers.forEach((m, n) => {
      m.visible = t >= T0(5) + 0.6 && t < T0(6);
      if (!m.visible) return;
      const x = ((n * 28 + (t - T0(5)) * 9) % 240) - 120;
      m.position.copy(n % 2 ? helixPt(x, RB + 0.1, -1, Math.PI) : helixPt(x, RA + 0.1, 1, 0));
      m.visible = n % 2 ? x > X1 - kB * (X1 - X0) : true;
    });

    // rain
    rainM.visible = rainK > 0.02;
    if (rainM.visible) {
      for (let i = 0; i < NR; i++) { const [x, y0, z, sp] = rainP[i]; const y = ((y0 - t * 28 * sp) % 30 + 30) % 30; _P.set(20 + x, Y - 6 + y, z); _Q.identity(); _S.set(1, 1, 1); _M.compose(_P, _Q, _S); rainM.setMatrixAt(i, _M); }
      rainM.instanceMatrix.needsUpdate = true; rainM.material.opacity = 0.75 * rainK;
    }
    sunDisc.visible = hotK > 0.05; if (sunDisc.visible) sunDisc.position.copy(camera.position).add(V(-120, 140, -260));

    // boats
    boats.forEach(b => { const z = -240 + (((b.z0 + b.d * b.v * t) % 480) + 480) % 480; b.g.position.set(b.x, 0, z); b.g.rotation.y = b.d > 0 ? 0 : Math.PI; });
    hookBoats.forEach((b, n) => { b.g.visible = t < T0(1); b.g.position.set(b.x, 0.1 + 0.15 * Math.sin(t * 3 + n), b.z0 - 7 * t); b.g.rotation.y = Math.PI; b.g.rotation.z = 0.05 * Math.sin(t * 2 + n); });

    // ---- people ----
    quay.forEach((o, n) => { o.p.visible = t < T0(1) || t >= T0(13); const z = -250 + (((o.z0 + o.v * t + 250) % 640) + 640) % 640; o.p.position.set(o.x, 2.7 + Math.abs(Math.sin(t * 7 + n)) * 0.05, z); o.p.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    const deckPeople = (t >= T0(2) && t < T0(4)) || (t >= T0(6) && t < T0(9)) || (t >= T0(10) && t < T0(12)) || t >= T0(13);
    walkers.forEach((o, n) => {
      const slow = t < T0(3) ? 0.45 : 1;
      const x = wrapX(o.x0 + o.v * slow * t);
      o.p.visible = deckPeople && !(t >= T0(16) && Math.abs(x - ENDPOD.x) < 6) && !(t >= T0(12) && t < T0(13));
      o.p.position.set(x, Y + Math.abs(Math.sin(t * 7 + n)) * 0.05, o.z); faceX(o.p, o.v);
      o.p.userData.pose(t < T0(3) ? 0 : 0, 0, t >= T0(2) && t < T0(3) && n % 3 === 0 ? 1 : 0);
    });
    sag.forEach((o, n) => {
      o.p.visible = t >= T0(4) && t < T0(5) + 0.4;
      const A = 3.6 * wob; o.p.position.set(o.x + 0.4 * (t - T0(4)), Y - A * spanSag(o.x) + 0.02, o.z); faceX(o.p, 1);
      o.p.userData.pose(sagK > 0.5 && n % 2 ? 0.8 + 0.2 * Math.sin(t * 9 + n) : 0, 0);
    });
    sunGroup.forEach((o, n) => {
      o.p.visible = t >= T0(9) && t < T0(10);
      o.p.position.set(o.x + (rainK > 0.3 ? (n % 2 ? 1 : -1) * 0.2 * Math.sin(t * 8) : 0), Y + (rainK > 0.3 ? Math.abs(Math.sin(t * 10 + n)) * 0.12 : 0), o.z); o.p.rotation.y = 1.2 + n;
      o.p.userData.pose(rainK > 0.3 ? 0.95 : 0, 0, hotK > 0.3 ? 1 : 0);
    });
    podFolk.forEach((o, n) => {
      const ts = T0(11) + 1.6 + n * 0.12;
      o.p.visible = t >= ts && t < T0(12);
      const k = prog(t, ts, 1.2, ease.out), p = POD[2];
      const tx = p.x + Math.cos(o.a) * PRX * o.r, tz = PZ + Math.sin(o.a) * PRZ * o.r;
      o.p.position.set(lerp(p.x, tx, k), Y, lerp(2, tz, k)); o.p.rotation.y = Math.atan2(-(tz - PZ), tx - p.x);
      o.p.userData.pose(n % 4 === 0 && k > 0.9 ? 0.6 : 0, 0);
    });
    rush.forEach((o, n) => {
      o.p.visible = t >= T0(13) && t < T0(14);
      const x = o.side < 0 ? X0 - 2 + 6 * (t - T0(13)) * 2.2 - o.d : X1 + 2 - 6 * (t - T0(13)) * 2.2 + o.d;
      o.p.visible = o.p.visible && x > X0 - 1 && x < X1 + 1;
      o.p.position.set(x, Y + Math.abs(Math.sin(t * 9 + n)) * 0.12, o.z); faceX(o.p, -o.side);
    });

    // ---- Gus ----
    gus.visible = false; gus.rotation.set(0, 0, 0); gus.userData.flap(t, false); gus.children.forEach(c => { if (c.userData.side) c.scale.z = 1; });
    ribbon.visible = false; ott.visible = t >= T0(11); card.visible = false;
    barge.visible = (t >= T0(2) && t < T0(3) + 0.5) || (t >= T0(8) && t < T0(9));
    waiting.forEach((o, n) => { o.p.visible = t < T0(2); o.p.position.set(o.x, Y, o.z); o.p.rotation.y = 0.3 * Math.sin(n); o.p.userData.pose(n % 4 === 1 ? 0.3 + 0.2 * Math.sin(t * 4 + n) : 0, 0); });
    const arm = ott.userData.arm;
    arm.rotation.set(0, 0, 0); card.rotation.set(0, 0, 0);
    if (t >= T0(12) && t < T0(13)) {
      gus.visible = true; const k = prog(t, T0(12) - 0.1, 0.6, ease.out);
      gus.position.copy(GAG_P).add(V(0, lerp(2.5, 0, k), lerp(-3, 0, k)));
      const lt = t - T0(12);
      gus.rotation.y = -Math.PI / 2 + 0.55 + 0.3 * Math.sin(lt * 4);          // faces +z, sways side to side
      gus.rotation.z = 0.1 * Math.sin(lt * 8);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.children.filter(c => c.isGroup).forEach(w => (w.rotation.x = w.userData.side * (-0.9 + 0.35 * Math.sin(lt * 8))));
      ribbon.visible = lt > 0.6; ribbon.position.copy(gus.position).add(V(0, 0.2, 0.25)); ribbon.rotation.y = lt * 5;
      ribbons.forEach(r => r.m.geometry.setDrawRange(0, Math.floor(r.n * prog(t, T0(12) + 0.6, 1.6, ease.out) / 6) * 6));
      // otter lifts the card, upside down
      const tc = at(/^score/i, T0(12)) ?? T0(12) + 5.2;
      const lift = prog(t, tc - 0.9, 0.5, ease.back);
      arm.rotation.z = lift * 2.4;
      ott.rotation.y = -0.75; ott.updateMatrixWorld(true);
      if (lift > 0.01) { card.visible = true; ott.userData.tip.getWorldPosition(card.position); card.position.y += 0.3; card.scale.setScalar(Math.max(0.01, lift)); }
    } else if (t >= T0(16)) {
      gus.visible = true; const k = prog(t, T0(16) - 0.05, 0.6, ease.out);
      gus.position.copy(GE).add(V(lerp(2.5, 0, k), lerp(2.2, 0, k), lerp(1.5, 0, k)));

      const hop = t > T0(16) + 1.3 ? Math.abs(Math.sin((t - T0(16) - 1.3) * 4.2)) * 0.06 : 0; gus.position.y += hop;
      gus.userData.flap(t, k < 0.98);
      gus.children.forEach(c => { if (c.userData.side) c.scale.z = 1; });
      if (k >= 0.98) gus.children.forEach(c => { if (c.userData.side) { c.rotation.x = c.userData.side * 0.55; c.scale.z = 0.38; } });
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: skim low beside the west quay past oncoming boats, then swing out toward the empty gap
  dir.follow(0, (t, u) => {
    const sw = prog(t, 3.2, 2.6, ease.inOut);
    const z = -250 + 36 * t;
    const pos = V(lerp(-158.6, -146, sw), lerp(3.9, 14, sw), z);
    const yaw = 0.45 * Math.sin(t * 2.4);
    const near = V(pos.x + Math.sin(yaw) * 6, 3.0, z + 12);
    const look = near.lerp(V(-128, Y - 2, 0), sw);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1 girder slams across
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u), x = lerp(-128, -58, k); return { pos: [x, lerp(Y - 5, Y + 1, k), 15], look: [x + 18, Y - 2, -6] }; });
  // S2 steel mountain + trudging walkers
  dir.add({ t0: T0(2), from: { pos: [-82, Y + 8, 62], look: [-42, Y - 1, 18] }, to: { pos: [-62, Y + 4, 50], look: [-40, Y, 14] }, drift: 0.25 });
  // S3 chase the winding front of the first spiral
  dir.follow(T0(3), (t, u) => {
    const kA = prog(t, T0(3) + 0.35, D(3) * 0.8, ease.inOut), fx = lerp(X0, X1, kA);
    const cx = Math.min(fx - 10, 120);
    return { pos: [cx, AX_Y + 2.5, 14], look: [cx + 12, AX_Y - 1, 0] };
  });
  // S4 sag at mid-span, low from the water side
  dir.follow(T0(4), (t, u) => { const x = lerp(26, -8, ease.cruise(u)); return { pos: [x, Y - 1.5, 21], look: [x - 9, Y - 2.5, 0] }; });
  // S5 follow the second spiral winding in from the east
  dir.follow(T0(5), (t, u) => {
    const kB = prog(t, T0(5) + 0.25, D(5) * 0.8, ease.inOut), fx = lerp(X1, X0, kB);
    const cx = Math.max(fx + 9, -120);
    return { pos: [cx, AX_Y + 4, 13], look: [cx - 12, AX_Y, 0] };
  });
  // S6 walk the deck while the struts pop in around us
  dir.follow(T0(6), (t, u) => {
    const x = lerp(-62, -40, ease.cruise(u));
    return { pos: [x, Y + 1.7, 1.2], look: [x + 10, Y + 2.6, -0.8] };
  });
  // S7 low on the water under the deck, sliding along the spans
  dir.follow(T0(7), (t, u) => {
    const x = lerp(-110, -40, ease.cruise(u));
    return { pos: [x, 2.0, 11], look: [x + 18, Y + 2, -4] };
  });
  // S8 the steel pile shrinks
  dir.add({ t0: T0(8), from: { pos: [-12, 20, 66], look: [-42, 7, 28] }, to: { pos: [-22, 15, 54], look: [-42, 6, 28] }, drift: 0.25 });
  // S9 sun then rain, orbiting a group on the deck
  dir.follow(T0(9), (t, u) => { const x = lerp(6, 10, ease.cruise(u)); return { pos: [x, Y + 1.8, 0.3 + 0.4 * Math.sin(t * 1.5)], look: [x + 12, Y + 1.6, -0.2] }; });
  // S10 canopy panels flip in overhead
  dir.follow(T0(10), (t, u) => {
    const x = lerp(-34, -14, ease.cruise(u));
    return { pos: [x, Y + 1.6, -1.4], look: [x + 10, Y + 3.6, 0.8] };
  });
  // S11 pods slide out, people fill one
  dir.add({ t0: T0(11), from: { pos: [74, Y + 5, 27], look: [50, Y + 1, 8] }, to: { pos: [60, Y + 2.8, 19.5], look: [49, Y + 1, 9] }, drift: 0.35 });
  // S12 Gus's ribbon routine, then whip down to the otter judge
  dir.follow(T0(12), (t, u) => {
    const to = (at(/^otter/i, T0(12)) ?? T0(12) + 4.2) - 0.3;
    const k = prog(t, to, 0.6, ease.inOut), lt = t - T0(12);
    const g = GAG_P;
    const posA = V(g.x + 1.6 + 0.12 * lt, g.y + 0.9, g.z + 2.3 - 0.05 * lt), lookA = V(g.x, g.y + 1.25, g.z);
    const posB = V(ROCK.x + 2.8 - 0.2 * (t - to), 2.4, ROCK.z + 3.2), lookB = V(ROCK.x, 1.8, ROCK.z);
    return { pos: posA.lerp(posB, k).toArray(), look: lookA.lerp(lookB, k).toArray() };
  });
  // S13 crowds stream on, high pass
  dir.follow(T0(13), (t, u) => { const x = lerp(-128, -84, ease.cruise(u)); return { pos: [x, Y + 4.5, 15], look: [x + 16, Y + 1, -1] }; });
  // S14 night: track alongside the glowing outer helix
  dir.follow(T0(14), (t, u) => {
    const x = lerp(-60, -14, ease.cruise(u));
    return { pos: [x, AX_Y + 2, 13], look: [x + 14, AX_Y, 0] };
  });
  // S15 golden hero
  dir.add({ t0: T0(15), from: { pos: [-42, 15, 28], look: [12, Y + 5, -6] }, to: { pos: [-26, 12.5, 20], look: [12, Y + 4, -6] }, push: 0, drift: 0.3 });
  // S16 move in beside Gus on the pod rail; he sits low in frame and faces the lens
  dir.follow(T0(16), (t, u) => {
    const k = ease.cruise(u), dist = lerp(3.8, 3.2, k), ang = lerp(0.95, 0.15, k);
    const pos = V(GE.x + Math.sin(ang) * dist, GE.y + lerp(1.1, 0.95, k), GE.z + Math.cos(ang) * dist);
    const g = GE.clone().add(V(0, 0.45, 0));
    const dv = g.clone().sub(pos).normalize(), ax = dv.clone().cross(V(0, 1, 0)).normalize();
    dv.applyAxisAngle(ax, Math.atan(0.35 * 0.829));
    return { pos: pos.toArray(), look: pos.clone().addScaledVector(dv, 10).toArray() };
  });

  dir.punch([T0(3), T0(6), at(/^280/, T0(1)), at(/^650/, T0(8)), at(/^fifth/i, T0(8)), at(/^(hundred|100)/i, T0(11)), at(/^2010/, T0(13)), at(/^16/, T0(13)), at(/^upside/i, T0(12)), T0(15) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- post-camera: HUD labels, bubbles ----------------
  const fwd = V(0, 0, 0), upV = V(0, 0, 0), rightV = V(0, 0, 0);
  dir.post.push(t => { if (t < T0(1)) { const r = 0.16 * Math.sin(t * 3.2) * (1 - prog(t, 2.6, 1.5)); camera.rotateZ(r); camera.updateMatrixWorld(); } });
  dir.post.push(t => {
    const vf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 16 / 9);
    const halfV = Math.tan(vf / 2);
    const H = (o, t0, t1, fy, hf) => { if (t0 == null || t < t0 || t >= t1) { o.visible = false; return; }
      const d = 20; camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1);
      o.position.copy(camera.position).addScaledVector(fwd, d).addScaledVector(upV, (1 - 2 * fy) * d * halfV);
      const bs = o.userData.baseScale || (o.userData.baseScale = o.scale.clone()); const asp = bs.x / bs.y;
      const k = prog(t, t0, 0.45, ease.back), h = 2 * d * halfV * hf * k; o.scale.set(Math.max(1e-3, h * asp), Math.max(1e-3, h), 1); o.visible = k > 0.001;
      const maxW = 2 * d * halfV * (9 / 16) * 0.86; if (o.scale.x > maxW) { const f = maxW / o.scale.x; o.scale.multiplyScalar(f); }
    };
    H(lbl280, at(/^280/, T0(1)) ?? T0(1) + 2, T0(2), 0.2, 0.06);
    H(lblSteel, (at(/^mountain/i, T0(2)) ?? T0(2) + 1.5) - 0.1, T0(3), 0.2, 0.045);
    H(lblDNA, T0(3) + 0.6, T0(4), 0.18, 0.05);
    H(lblTruss, (at(/^truss/i, T0(6)) ?? T0(6) + 3) - 0.3, T0(7), 0.18, 0.06);
    H(lbl5, (at(/^five/i, T0(7)) ?? T0(7) + 3) - 0.1, T0(8), 0.18, 0.06);
    H(lblFifth, (at(/^fifth/i, T0(8)) ?? T0(8) + 1) - 0.1, T0(9), 0.17, 0.045);
    H(lbl650, at(/^650/, T0(8)) ?? T0(8) + 2.5, T0(9), 0.28, 0.06);
    H(lbl100, (at(/^(hundred|100)/i, T0(11)) ?? T0(11) + 4) - 0.2, T0(12), 0.18, 0.05);
    H(lbl2010, at(/^2010/, T0(13)) ?? T0(13) + 1.2, T0(14), 0.17, 0.06);
    H(lbl16k, at(/^16/, T0(13)) ?? T0(13) + 2.5, T0(14), 0.29, 0.06);
    H(title, T0(15) + 0.4, T0(16), 0.14, 0.06);
    H(sub, T0(15) + 0.9, T0(16), 0.26, 0.04);
    if (card.visible) { rightV.setFromMatrixColumn(camera.matrixWorld, 0); const lift = card.scale.x; card.position.copy(ott.position).add(V(0, 1.55 + 0.5 * lift, 0)).addScaledVector(rightV, 0.55); card.lookAt(camera.position); card.rotateZ(Math.PI); }
    if (gus.visible && t >= T0(16)) { const c = camera.position; gus.rotation.y = Math.atan2(-(c.z - gus.position.z), c.x - gus.position.x) + 0.5 + 0.1 * Math.sin(t * 3.1); }
    if (t >= T0(16) + 0.6) {
      rightV.setFromMatrixColumn(camera.matrixWorld, 0);
      bubNext.position.copy(gus.position).add(V(0, 0.5, 0)).addScaledVector(rightV, 0.55);
      bubNext.visible = true; pop(bubNext, t, T0(16) + 0.6);
    } else bubNext.visible = false;
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^280/, T0(1)), at(/^650/, T0(8)), at(/^(hundred|100)/i, T0(11)), at(/^2010/, T0(13)), at(/^16/, T0(13)), at(/^five/i, T0(7)), T0(15) + 0.4, T0(16) + 0.6, at(/^upside/i, T0(12))].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.05, type: 'thud' }, { t: T0(6) + 0.6, type: 'ding' }, { t: T0(14) + 0.5, type: 'ding' }, { t: T0(10) + 0.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

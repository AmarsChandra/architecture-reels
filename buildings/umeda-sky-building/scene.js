// Umeda Sky Building: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, setRod, unitRod, facadeTex, texMat, inst } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // ---------------- dimensions (metres) ----------------
  const GH = 25;               // half gap between the towers (towers ~50 m apart)
  const TW = 28, TD = 36;      // tower footprint
  const TX = GH + TW / 2;      // tower centre x
  const TH = 162;              // top of tower shafts = underside of the Floating Garden (39F)
  const SH = 9;                // Floating Garden storeys (39F-40F)
  const DECK = TH + SH;        // open-air ring deck level (~171 m, rail to ~173 m)
  const FW = 48, FD = 36;      // lifted centre section footprint
  const RH = 15, RO = 19.5;    // ring hole radius / ring deck outer radius
  const FH = TH / 38;          // storey height
  const STEEL = 0x8e959c;

  // ---------------- ground + city ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.box(scene, [150, 0.2, 110], 0xd9d4cb, [0, -0.1, 0]);                 // site plaza
  const road = (w, d, x, z) => kit.box(scene, [w, 0.12, d], 0x4a4f55, [x, 0, z]);
  road(900, 14, 0, 75); road(14, 900, -120, 0); road(14, 900, 120, 0); road(900, 12, 0, -80);
  for (let x = -440; x < 440; x += 9) kit.box(scene, [4, 0.14, 0.4], 0xf4f1ea, [x, 0, 75]);   // lane dashes
  kit.box(scene, [900, 0.3, 5], 0xc9c3b8, [0, 0, 64.5]); kit.box(scene, [900, 0.3, 5], 0xc9c3b8, [0, 0, 85.5]);
  const facade = facadeTex({ bays: 4, floors: 4, seed: 3 });
  const facadeB = facadeTex({ bays: 3, floors: 3, wall: '#e3d9c8', glass: '#6c7f8e', glass2: '#8aa0ae', seed: 9 });
  // textured neighbours lining the hook street (north side faces the camera)
  const rN = rng(21), nbMats = [texMat(facadeB, 3, 4), texMat(facade, 3, 5), texMat(facadeB, 2, 6)];
  for (let x = -330; x < 330; x += 26) {
    const h = 14 + rN() * 46, w = 16 + rN() * 7, d = 18 + rN() * 6;
    const m = kit.box(scene, [w, h, d], 0, [x + rN() * 4, 0, 98 + d / 2], { material: nbMats[Math.floor(rN() * 3)] }); m.userData.solid = true;
  }
  // block of buildings behind the site, to the sides and far away
  const cityGroups = [
    kit.city(scene, [-420, -360, 420, -95], { seed: 5, minH: 12, maxH: 90, cell: 26, fill: 0.75 }),
    kit.city(scene, [-420, -95, -135, 30], { seed: 6, minH: 10, maxH: 70, cell: 24, fill: 0.8 }),
    kit.city(scene, [135, -95, 420, 30], { seed: 7, minH: 10, maxH: 70, cell: 24, fill: 0.8 }),
    kit.city(scene, [-420, 130, 420, 420], { seed: 8, minH: 10, maxH: 60, cell: 26, fill: 0.75 }),
  ];
  const rT = rng(5);
  for (let x = -330; x < 330; x += 11) { kit.tree(scene, [x + rT() * 3, 0, 61], 1.1 + rT() * 0.5); kit.tree(scene, [x + rT() * 3, 0, 88.5], 1.0 + rT() * 0.5); }
  for (let n = 0; n < 26; n++) kit.tree(scene, [-70 + (n % 13) * 11.5, 0, n < 13 ? 48 : -48], 1.3 + rT() * 0.5);

  // cars on the hook street
  const cars = [];
  for (let n = 0; n < 44; n++) {
    const dirn = n % 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI);
    cars.push({ c, z: dirn > 0 ? 71.5 : 78.5, v: dirn * (11 + (n % 5) * 1.6), x0: (n * 53) % 640 });
  }
  on(t => cars.forEach(o => { const x = -320 + (((o.x0 + o.v * t) % 640) + 640) % 640; o.c.position.set(x, 0, o.z); }));
  // pedestrians on both sidewalks
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0.3, 0]), z: n % 2 ? 63.5 + (n % 3) * 0.8 : 86.5 - (n % 3) * 0.8, v: (n % 3 ? 1 : -1) * (1.3 + (n % 4) * 0.3), x0: (n * 37) % 600 });
  on(t => walkers.forEach((w, n) => { const x = -300 + (((w.x0 + w.v * t) % 600) + 600) % 600; w.p.position.set(x, 0.3 + Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z); }));

  // ---------------- the two towers ----------------
  const towerMat = texMat(facade, 7, 9.5, { metalness: 0.25, roughness: 0.4 });
  const towers = new THREE.Group(); scene.add(towers);
  for (const s of [-1, 1]) {
    const m = kit.box(towers, [TW, TH, TD], 0, [s * TX, 0, 0], { material: towerMat }); m.userData.solid = true;
    // vertical fins on the gap-facing face and the front, for parallax
    for (let z = -TD / 2 + 3; z <= TD / 2 - 3; z += 6) kit.box(towers, [0.8, TH, 0.6], 0xe7ebee, [s * (GH - 0.3), 0, z]);
    for (let x = -TW / 2 + 2; x <= TW / 2 - 2; x += 4.6) kit.box(towers, [0.6, TH, 0.8], 0xe7ebee, [s * TX + x, 0, TD / 2 + 0.3]);
    kit.box(towers, [TW + 4, 8, TD + 4], 0xbfc6cc, [s * TX, 0, 0]);                       // podium lobby
  }

  // ---------------- S1-S3 cranes, a half-built bridge, wind ----------------
  const topRig = new THREE.Group(); topRig.position.y = TH; scene.add(topRig);
  const crL = kit.crane(topRig, [-TX - 6, -6], 26, 34), crR = kit.crane(topRig, [TX + 6, 6], 26, 34);
  const bridge = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * GH, TH - 14, 0); scene.add(g);
    for (const z of [-5, 5]) for (const y of [0, 6]) kit.box(g, [20, 0.7, 0.7], STEEL, [-s * 10, y, z]);
    for (let x = 0; x <= 20; x += 4) for (const z of [-5, 5]) {
      kit.box(g, [0.6, 6.4, 0.6], STEEL, [-s * x, 0, z]);
      if (x < 20) kit.rod(g, [-s * x, 0.3, z], [-s * (x + 4), 6.3, z], 0.25, STEEL);
    }
    kit.box(g, [20, 0.3, 10], 0xb9b2a6, [-s * 10, 0.6, 0]);
    const crew = []; for (let n = 0; n < 3; n++) crew.push(kit.person(g, [-s * (6 + n * 5), 0.9, (n - 1) * 2.5], 1));
    g.userData.crew = crew; g.visible = false; bridge.push(g);
  }
  const beam = kit.box(scene, [12, 0.9, 0.9], 0xd9603b, [0, 0, 0], { center: true }); beam.visible = false;
  const windMat = kit.mat(0xffffff, { transparent: true, opacity: 0.7, unique: true });
  const streaks = []; const rW = rng(31);
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 0.12), windMat); m.userData = { y: TH - 20 + rW() * 26, z: -8 + rW() * 30, v: 45 + rW() * 30, x0: rW() * 160 }; m.visible = false; scene.add(m); streaks.push(m); }
  const dim50 = new THREE.Group(); scene.add(dim50); dim50.visible = false;
  const dimMat = kit.mat(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.6, unique: true });
  const dimBar = unitRod(dim50, 0.5, dimMat); setRod(dimBar, V3(-GH, TH - 30, 10), V3(GH, TH - 30, 10));
  for (const s of [-1, 1]) { const e = unitRod(dim50, 0.5, dimMat); setRod(e, V3(s * GH, TH - 34, 10), V3(s * GH, TH - 26, 10)); }

  // ---------------- S4-S5 separate roofs ----------------
  const capMat = texMat(facadeTex({ bays: 6, floors: 2, wall: '#e9edf0', glass: '#4e6a84', glass2: '#6f8ba3', seed: 17 }), 3, 1, { metalness: 0.35, roughness: 0.35 });
  const caps = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * TX, TH, 0); scene.add(g);
    const m = kit.box(g, [TW, SH, TD], 0, [0, 0, 0], { material: capMat }); m.userData.solid = true;
    kit.box(g, [TW + 0.6, 0.6, TD + 0.6], 0xf4f6f7, [0, SH, 0]);
    g.visible = false; caps.push(g);
  }
  const roofPeople = [];
  for (const s of [-1, 1]) for (let n = 0; n < 7; n++) roofPeople.push({ p: kit.person(scene, [s * (GH + 1.5 + (n % 2) * 1.6), TH + SH + 0.6, -9 + n * 3], 1.6), s, n });
  roofPeople.forEach(o => (o.p.visible = false));
  const bubL = kit.bubble(scene, 'Hello?', [0, 0, 0], 3), bubR = kit.bubble(scene, 'Over here!', [0, 0, 0], 3);
  bubL.visible = bubR.visible = false;

  // ---------------- the lifted centre section (truss frame, then glass skin + ring deck) ----------------
  const spanG = new THREE.Group(); scene.add(spanG);
  const pieces = [];
  const addP = m => { pieces.push(m); return m; };
  const steelMat = kit.mat(0x7f8a94, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  const bx = (dims, pos, rotY = 0) => { const m = kit.box(spanG, dims, 0, pos, { material: steelMat }); m.rotation.y = rotY; return addP(m); };
  const rd = (a, b, r = 0.3) => addP(kit.rod(spanG, a, b, r, 0, { material: steelMat }));
  // bottom chords + bottom ring first, then posts, radials, diagonals, top
  const ringSeg = (y) => { for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * Math.PI * 2, r = RH - 0.4; bx([0.7, 0.7, 2 * Math.PI * r / 24 + 0.2], [Math.cos(a) * r, y, Math.sin(a) * r], -a); } };
  for (const z of [-FD / 2, FD / 2]) bx([FW, 0.8, 0.8], [0, 0, z]);
  for (const x of [-FW / 2, FW / 2]) bx([0.8, 0.8, FD], [x, 0, 0]);
  ringSeg(0);
  for (let x = -FW / 2; x <= FW / 2 + 0.01; x += 8) for (const z of [-FD / 2, FD / 2]) bx([0.8, SH, 0.8], [x, 0, z]);
  for (const x of [-FW / 2, FW / 2]) for (const z of [-9, 0, 9]) bx([0.8, SH, 0.8], [x, 0, z]);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; bx([0.7, SH, 0.7], [Math.cos(a) * (RH - 0.4), 0, Math.sin(a) * (RH - 0.4)]); }
  for (let k = 0; k < 12; k++) {
    const a = (k + 0.5) / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const tR = Math.min((FW / 2) / Math.abs(c || 1e-6), (FD / 2) / Math.abs(s || 1e-6));
    for (const y of [0.4, SH - 0.4]) rd([c * RH, y, s * RH], [c * tR, y, s * tR], 0.32);
  }
  for (const z of [-FD / 2, FD / 2]) for (let x = -FW / 2, n = 0; x < FW / 2 - 0.01; x += 8, n++)
    rd(n % 2 ? [x, 0.4, z] : [x, SH - 0.4, z], n % 2 ? [x + 8, SH - 0.4, z] : [x + 8, 0.4, z], 0.28);
  for (const z of [-FD / 2, FD / 2]) bx([FW, 0.8, 0.8], [0, SH - 0.8, z]);
  for (const x of [-FW / 2, FW / 2]) bx([0.8, 0.8, FD], [x, SH - 0.8, 0]);
  ringSeg(SH - 0.7);
  const NP = pieces.length;
  // glass skin: rectangle with a round hole, extruded one double storey
  const sh = new THREE.Shape(); sh.moveTo(-FW / 2, -FD / 2); sh.lineTo(FW / 2, -FD / 2); sh.lineTo(FW / 2, FD / 2); sh.lineTo(-FW / 2, FD / 2); sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, RH, 0, Math.PI * 2, true); sh.holes.push(hole);
  const skinGeo = new THREE.ExtrudeGeometry(sh, { depth: SH - 0.2, bevelEnabled: false, curveSegments: 40 }); skinGeo.rotateX(-Math.PI / 2);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xa9bfd0, metalness: 0.45, roughness: 0.28, transparent: true, opacity: 1 });
  const skin = new THREE.Mesh(skinGeo, skinMat); skin.position.y = 0.1; skin.castShadow = skin.receiveShadow = true; spanG.add(skin);
  const bands = new THREE.Group(); spanG.add(bands);
  for (const y of [0.1, SH / 2, SH - 0.5]) { kit.box(bands, [FW + 0.4, 0.4, 0.3], 0xf2f4f5, [0, y, FD / 2 + 0.1]); kit.box(bands, [FW + 0.4, 0.4, 0.3], 0xf2f4f5, [0, y, -FD / 2 - 0.1]); }
  for (let x = -FW / 2 + 4; x < FW / 2; x += 4) for (const z of [FD / 2 + 0.15, -FD / 2 - 0.15]) kit.box(bands, [0.25, SH - 0.2, 0.25], 0xf2f4f5, [x, 0.1, z]);
  // ring deck on top
  const deck = new THREE.Group(); deck.position.y = SH; spanG.add(deck);
  const deckFloor = new THREE.Mesh(new THREE.RingGeometry(RH - 0.3, RO, 64, 1), kit.mat(0xd8d2c6)); deckFloor.rotation.x = -Math.PI / 2; deckFloor.position.y = 0.05; deckFloor.receiveShadow = true; deck.add(deckFloor);
  const deckUnder = new THREE.Mesh(new THREE.RingGeometry(RH - 0.3, RO, 64, 1), kit.mat(0x9aa3ab)); deckUnder.rotation.x = Math.PI / 2; deckUnder.position.y = -0.02; deck.add(deckUnder);
  const railGlass = new THREE.MeshStandardMaterial({ color: 0xcfe6f3, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  for (const r of [RO, RH - 0.3]) {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.3, 64, 1, true), railGlass); gl.position.y = 0.7; deck.add(gl);
    const top = new THREE.Mesh(new THREE.TorusGeometry(r, 0.13, 6, 72), kit.mat(0xe9edf0)); top.rotation.x = Math.PI / 2; top.position.y = 1.35; deck.add(top);
  }
  for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; kit.box(deck, [0.12, 1.35, 0.12], 0xe9edf0, [Math.cos(a) * RO, 0, Math.sin(a) * RO]); }
  const deckPeople = [];
  for (let n = 0; n < 26; n++) { const p = kit.person(deck, [0, 0.05, 0], 1.0); deckPeople.push({ p, r: RH + 1.2 + (n % 3) * 1.1, a0: n / 26 * Math.PI * 2, v: (n % 4 ? 1 : -1) * (0.06 + (n % 5) * 0.012) }); }
  // a wide view needs the ring to read: ring deck also wraps over both caps as the sky walk
  const capDeck = [];
  for (const s of [-1, 1]) { const m = kit.box(scene, [TW - 4, 0.3, TD - 6], 0xd8d2c6, [s * TX, TH + SH + 0.6, 0]); m.visible = false; capDeck.push(m); }

  // jacks on the cap roofs + four lifting cables
  const jackPts = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) => ({ sx, sz, top: V3(sx * (GH + 3), TH + SH + 0.6, sz * 13) }));
  const jacks = jackPts.map(j => {
    const g = new THREE.Group(); g.position.copy(j.top); scene.add(g);
    kit.box(g, [3.2, 2.2, 3.2], 0xe8402f, [0, 0, 0]);
    const ram = kit.box(g, [1.2, 2.2, 1.2], 0xd9dde0, [0, 2.2, 0]);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 12), kit.mat(0x3a3f47)); reel.rotation.x = Math.PI / 2; reel.position.set(-j.sx * 2.6, 1.6, 0); g.add(reel);
    g.visible = false; return { g, ram, reel };
  });
  const cableMat = kit.mat(0x2b2f33, { unique: true });
  const cables = jackPts.map(() => { const m = unitRod(scene, 0.5, cableMat, 6); m.visible = false; return m; });
  const cableEnd = j => V3(j.sx * (FW / 2 - 2), spanG.position.y + SH, j.sz * 13);

  // ground crew, trucks, small mobile cranes
  const crew = kit.crowd(scene, 34, [-40, 22, 40, 34], 0, 13);
  const trucks = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3, 3, 2.6], [0xf2b632, 0x4f8fd6, 0xe86a5c][n], [4.8, 0.5, 0]);
    kit.box(g, [7.5, 0.8, 2.6], 0x3a3f47, [-1, 0.5, 0]);
    for (let k = 0; k < 3; k++) kit.box(g, [7.2, 0.5, 0.5], STEEL, [-1, 1.3 + k * 0.5, (k - 1) * 0.7]);
    trucks.push(g); g.visible = false;
  }
  const mcr = [kit.crane(scene, [-34, 30], 26, 30), kit.crane(scene, [34, -30], 26, 30)];
  mcr.forEach(c => (c.group.visible = false));

  // 500 cars stacked for the weight beat (instanced)
  const NC = 500, carBody = inst(scene, new THREE.BoxGeometry(4.2, 0.95, 1.8), kit.mat(0xffffff, { unique: true }), NC);
  const carTop = inst(scene, new THREE.BoxGeometry(2.3, 0.7, 1.6), kit.mat(0xffffff, { unique: true }), NC);
  const carSlots = []; const col = new THREE.Color();
  for (let n = 0; n < NC; n++) {
    const lay = Math.floor(n / 100), rem = n % 100;
    carSlots.push(V3(-22 + (rem % 10) * 4.8 + 2.4, lay * 1.75, 32 + Math.floor(rem / 10) * 2.2));
    col.setHex(P.cars[n % P.cars.length]); carBody.setColorAt(n, col); carTop.setColorAt(n, col);
  }
  carBody.visible = carTop.visible = false;
  const _o = new THREE.Object3D();
  let carsT = -1;
  const setCars = (t) => {
    if (Math.abs(t - carsT) < 1e-4) return; carsT = t;
    for (let n = 0; n < NC; n++) {
      const lay = Math.floor(n / 100), ta = T0(8) + 0.35 + lay * 0.55 + (n % 100) * 0.003;
      const k = prog(t, ta, 0.35, ease.in), p = carSlots[n];
      const y = p.y + 30 * (1 - k), sc = t < ta ? 1e-4 : 1;
      _o.position.set(p.x, y + 0.45, p.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(sc); _o.updateMatrix(); carBody.setMatrixAt(n, _o.matrix);
      _o.position.set(p.x - 0.2, y + 1.25, p.z); _o.updateMatrix(); carTop.setMatrixAt(n, _o.matrix);
    }
    carBody.instanceMatrix.needsUpdate = carTop.instanceMatrix.needsUpdate = true;
  };

  // ---------------- escalator tubes ----------------
  const tubes = [];
  const tubeGlass = new THREE.MeshStandardMaterial({ color: 0xbfe0f2, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const tubeDefs = [{ a: V3(GH, TH - 4 * FH - 0.2, 6), b: V3(-11, TH - 1, 6) }, { a: V3(-GH, TH - 4 * FH - 0.2, -6), b: V3(11, TH - 1, -6) }];
  for (const td of tubeDefs) {
    const dv = td.b.clone().sub(td.a), L = dv.length(), d = dv.clone().normalize();
    const g = new THREE.Group(); g.position.copy(td.a); { const yv = V3(0, 1, 0).addScaledVector(d, -d.y).normalize(), zv = d.clone().cross(yv); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, yv, zv)); } scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, L, 16, 1, true), tubeGlass); cyl.rotation.z = Math.PI / 2; cyl.position.x = L / 2; inner.add(cyl);
    for (let x = 1; x < L; x += 2.4) { const rib = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.1, 5, 16), kit.mat(0xe9edf0)); rib.rotation.y = Math.PI / 2; rib.position.x = x; inner.add(rib); }
    for (const z of [-1.2, 1.2]) kit.box(inner, [L, 0.25, 0.25], 0xe9edf0, [L / 2, -2.1, z], { center: true });
    kit.box(inner, [L, 0.3, 1.8], 0x6b7178, [L / 2, -1.75, 0], { center: true });
    for (const z of [-0.95, 0.95]) { kit.box(inner, [L, 0.8, 0.08], 0, [L / 2, -1.15, z], { center: true, material: railGlass }); kit.box(inner, [L, 0.12, 0.16], 0x2b2f33, [L / 2, -0.72, z], { center: true }); }
    const n = V3(0, 1, 0).applyQuaternion(g.quaternion);   // tube "up" in world space
    const riders = []; for (let k = 0; k < 9; k++) { const p = kit.person(scene, [0, 0, 0], 1); p.visible = false; riders.push({ p, s0: k * L / 9 }); }
    tubes.push({ g, inner, L, d, a: td.a, n, riders });
    g.visible = false;
  }
  const tubeAt = (tb, s, lift = -1.6) => tb.a.clone().addScaledVector(tb.d, s).addScaledVector(tb.n, lift);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const gusCap = new THREE.Group(); gus.add(gusCap);
  kit.box(gusCap, [0.5, 0.16, 0.5], 0xe8402f, [0.66, 1.42, 0]); kit.box(gusCap, [0.3, 0.05, 0.42], 0xe8402f, [0.98, 1.42, 0]);
  const ticket = kit.box(gus, [0.28, 0.02, 0.18], 0xffe066, [1.12, 1.15, 0]); ticket.visible = false;
  const attendant = kit.person(scene, [0, 0, 0], 1); kit.box(attendant, [0.5, 0.15, 0.5], 0x2f63b8, [0, 1.66, 0]);
  attendant.visible = false;

  // ---------------- overlays (placed in camera space each frame) ----------------
  const L = {
    m173: kit.label(scene, '173 m UP', [0, 0, 0], 4), m50: kit.label(scene, '≈ 50 m GAP', [0, 0, 0], 4),
    t1000: kit.label(scene, '≈ 1,000 t', [0, 0, 0], 4), c500: kit.label(scene, '= 500+ CARS', [0, 0, 0], 4),
    c4: kit.label(scene, '4 CABLES', [0, 0, 0], 4), t260: kit.label(scene, '260 t EACH', [0, 0, 0], 4),
    cm35: kit.label(scene, '35 cm / min', [0, 0, 0], 4), h7: kit.label(scene, '7 HOURS', [0, 0, 0], 4), m150: kit.label(scene, '↑ 150 m', [0, 0, 0], 4),
    f35: kit.label(scene, '35F → 39F', [0, 0, 0], 4), m40: kit.label(scene, '≈ 40 m OF SKY', [0, 0, 0], 4),
    title: kit.label(scene, 'UMEDA SKY BUILDING', [0, 0, 0], 4), sub: kit.label(scene, 'Osaka · 173 m', [0, 0, 0], 4),
  };
  const bubTicket = kit.bubble(scene, 'Ticket?', [0, 0, 0], 3), bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 3);
  Object.values(L).forEach(o => (o.visible = false)); bubTicket.visible = bubNext.visible = false;

  // ---------------- timeline ----------------
  const liftY = t => {                       // frame base height
    if (t < T0(10) + 0.6) return 1;
    if (t < T0(11)) return 1 + 8 * prog(t, T0(10) + 0.6, D(10) - 0.4, ease.inOut);
    return 9 + (TH - 9) * prog(t, T0(11), D(11) + 0.1, ease.inOut);
  };
  const spanOn = t => t >= T0(6);
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const sx = t >= T0(17) ? 60 : 0; sun.target.position.set(sx, 0, 0); sun.position.set(sx + 120, sun.position.y, 140);

    // S1-S3 rig + half bridge
    const rigOn = t >= T0(1) && t < T0(4) + 0.4;
    topRig.visible = rigOn;
    bridge.forEach((g, n) => {
      const grow = prog(t, T0(1) + 0.3 + n * 0.3, D(1) - 0.6, ease.out), gone = 1 - prog(t, T0(4) + 0.1, 0.5, ease.in);
      g.visible = rigOn && grow > 0.01 && gone > 0.01; g.scale.set(Math.max(0.01, grow * gone), Math.max(0.01, gone), 1);
      g.userData.crew.forEach((p, k) => { p.rotation.z = (t >= T0(2) && t < T0(4)) ? Math.sin(t * 6 + k * 1.7 + n) * 0.22 : 0; p.rotation.x = (t >= T0(2) && t < T0(4)) ? Math.sin(t * 4.3 + k) * 0.12 : 0; });
    });
    const swing = Math.sin(t * 2.6) * (t >= T0(2) ? 0.5 : 0.12);
    const hook = V3(-GH - 4 + Math.sin(t * 2.6) * 3.5 * (t >= T0(2) ? 1 : 0.3), TH - 4 + Math.cos(t * 5.2) * 0.6, 6 + Math.sin(t * 1.9) * 2.5);
    crL.aim(hook.x, hook.y, hook.z); crR.aim(GH + 6, TH - 6, -4 + Math.sin(t * 2) * 2);
    beam.visible = rigOn && t < T0(4) + 0.1; beam.position.set(hook.x, hook.y - 2.2, hook.z); beam.rotation.set(swing * 0.5, t * 0.6, swing);
    const windOn = t >= T0(2) && t < T0(3) + 0.8;
    streaks.forEach(m => { m.visible = windOn; if (windOn) m.position.set(-80 + ((m.userData.x0 + m.userData.v * t) % 160), m.userData.y, m.userData.z); });
    vis(dim50, t, T0(3) + 0.3, T0(4)); if (dim50.visible) dim50.scale.set(1, 1, 1);

    // S4-S5 caps + waving people
    caps.forEach((g, n) => { const k = t < T0(4) + 0.2 ? 0 : prog(t, T0(4) + 0.2 + n * 0.25, 0.5, ease.back); g.visible = k > 0.001; g.scale.set(1, Math.max(0.001, k), 1); });
    roofPeople.forEach(o => { o.p.visible = t >= T0(5) && t < T0(6); o.p.rotation.z = Math.sin(t * 9 + o.n) * 0.25 * o.s; o.p.position.y = TH + SH + 0.6 + Math.abs(Math.sin(t * 6 + o.n)) * 0.25; });

    // S6-S7 ground assembly
    const sy = liftY(t); spanG.position.y = sy; spanG.visible = spanOn(t);
    const a0 = T0(6) + 0.4, a1 = T1(7) - 0.3;
    pieces.forEach((m, k) => { const ta = a0 + (k / NP) * (a1 - a0), kk = t < ta ? 0 : prog(t, ta, 0.35, ease.back); m.visible = kk > 0.001; if (m.visible) { const b = m.userData.bs || (m.userData.bs = m.scale.clone()); m.scale.set(b.x * Math.max(0.01, kk), b.y * Math.max(0.01, kk), b.z * Math.max(0.01, kk)); } });
    // flash on docking
    steelMat.emissiveIntensity = 1.4 * Math.max(0, Math.sin(clamp((t - (T0(12) + 0.15)) / 0.7) * Math.PI));
    const sk = prog(t, T0(12) + 0.6, 1.2, ease.out);
    skin.visible = bands.visible = sk > 0.001; skin.scale.y = Math.max(0.001, sk); bands.scale.y = Math.max(0.001, sk);
    const dk = prog(t, T0(12) + 1.6, 0.8, ease.back);
    deck.visible = dk > 0.001; deck.scale.set(Math.max(0.01, dk), 1, Math.max(0.01, dk));
    capDeck.forEach(m => (m.visible = dk > 0.5));
    deckPeople.forEach((o, n) => { const a = o.a0 + o.v * (t - T0(16)) * 6; const da = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
      o.p.visible = t >= T0(16) - 0.01 && !(t >= T0(18) - 0.7 && Math.abs(da) < 0.45); o.p.position.set(Math.cos(a) * o.r, 0.05 + Math.abs(Math.sin(t * 7 + n)) * 0.05, Math.sin(a) * o.r); });

    // crew + trucks + mobile cranes
    crew.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(10); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -40 + (((x0 + 40) + t * (1.2 + (n % 4) * 0.4) * (n % 2 ? 1 : -1)) % 80 + 80) % 80; });
    trucks.forEach((g, n) => {
      g.visible = t >= T0(6) && t < T0(9);
      const u = clamp((t - T0(6) - n * 1.4) / 5.5), x = lerp(-130 + n * 6, -38 + n * 26, ease.out(u)), z = lerp(71.5, 40 + n * 2, ease.inOut(clamp(u * 1.6 - 0.3)));
      g.position.set(x, 0, z); g.rotation.y = -Math.atan2(40 - 71.5, 92) * ease.inOut(clamp(u * 1.6 - 0.3)) * (u < 0.95 ? 1 : 0);
    });
    mcr.forEach((c, n) => { c.group.visible = t >= T0(6) && t < T0(10); if (c.group.visible) { const p = pieces[Math.min(NP - 1, Math.floor(clamp((t - a0) / (a1 - a0)) * NP))]; c.aim(p.position.x + (n ? 3 : -3), Math.min(24, p.position.y + 4 + Math.sin(t * 3 + n) * 1.5), p.position.z); } });

    // S8 car stack
    const cOn = t >= T0(8) && t < T0(9);
    carBody.visible = carTop.visible = cOn; if (cOn) setCars(t);

    // S9-S11 cables + jacks
    const cabOn = t >= T0(9) && t < T0(12) + 0.6;
    jacks.forEach((j, n) => {
      j.g.visible = t >= T0(9) && t < T0(12) + 0.6;
      const pump = t >= T0(10) && t < T1(11) ? Math.abs(Math.sin((t - T0(10)) * 5 + n)) : 0;
      j.ram.position.y = 2.2 + pump * 1.4; j.reel.rotation.y = t >= T0(10) ? (t - T0(10)) * 3 : 0;
    });
    cables.forEach((m, n) => {
      const j = jackPts[n], drop = prog(t, T0(9) + 0.3 + n * 0.25, 1.1, ease.in);
      m.visible = cabOn && drop > 0.001;
      if (m.visible) { const end = cableEnd(j), a = j.top.clone().add(V3(0, 1.5, 0)); setRod(m, a, a.clone().lerp(end, Math.max(0.01, drop))); }
    });

    // S13-S15 tubes + riders
    tubes.forEach((tb, n) => {
      const g = prog(t, T0(13) + 0.3 + n * 0.5, 1.6, ease.out);
      tb.g.visible = g > 0.001; tb.inner.scale.set(Math.max(0.001, g), 1, 1);
      tb.riders.forEach((r, k) => {
        const s = ((r.s0 + (t - T0(13)) * 0.9) % tb.L);
        r.p.visible = t >= T0(13) + 1.6 && t < T0(16) && s < tb.L * g - 1 && !(n === 0 && t >= T0(15) && Math.abs(s - gusS(t)) < 1.5) && !(n === 0 && t >= T0(15) && Math.abs(s - gusS(t) - 2.4) < 1.2);
        if (r.p.visible) r.p.position.copy(tubeAt(tb, s, -1.6));
      });
    });

    // Gus: S15 in the tube with a little tourist cap; S18 perched on the ring deck rail
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const s = gusS(t), p = tubeAt(tubes[0], s, -1.6);
      gus.position.copy(p); gus.scale.setScalar(0.55 * (t > T0(15) + 1.7 && t < T0(15) + 3.2 ? 1 + 0.18 * Math.sin(clamp((t - T0(15) - 1.7) / 1.5) * Math.PI) : 1));
      const look = t < T0(15) + 1.4 ? Math.sin(t * 5) * 0.6 : (t < T0(15) + 2.2 ? 0.9 : 0.2 * Math.sin(t * 3));
      gus.rotation.set(0, Math.PI + look, 0); gus.userData.flap(t, false);
      gusCap.visible = true; ticket.visible = t >= T0(15) + 2.3;
      attendant.visible = true; attendant.position.copy(tubeAt(tubes[0], s + 2.4, -1.6)); attendant.rotation.y = 0;
    } else attendant.visible = false;
    if (t >= T0(18) - 0.6) {
      gOn = true; gusCap.visible = false; ticket.visible = false;
      const k = prog(t, T0(18) - 0.6, 1.0, ease.out);
      const perch = V3(-2.2, DECK + 1.35 + 0.02, RO);
      gus.position.set(perch.x + lerp(-8, 0, k), perch.y + lerp(5, 0, k), perch.z + lerp(4, 0, k));
      gus.scale.setScalar(0.55); gus.rotation.set(0, 0.25 + (k > 0.98 ? Math.sin(t * 2.2) * 0.12 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
  });
  function gusS(t) { return tubes[0].L * lerp(0.38, 0.55, clamp((t - T0(15)) / D(15))); }

  // ---------------- overlays in camera space ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const W = words || [];
  const atIn = (re, i) => (W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)) || {}).s;
  const wt = (re, i, d = 0.5) => atIn(re, i) ?? (T0(i) + d);
  const post = (t, cam) => {
    shown(L.m173, t, wt(/173/, 1), T0(2), 0, 0.66, 0.085, cam);
    shown(L.m50, t, wt(/^50/, 3), T0(4), 0, 0.66, 0.085, cam);
    shown(L.t1000, t, wt(/^1$|1,000|^,000/, 8), T0(9), 0, 0.72, 0.085, cam);
    shown(L.c500, t, wt(/^500/, 8), T0(9), 0, 0.46, 0.07, cam);
    shown(L.c4, t, wt(/four/i, 9), T0(10), 0, 0.72, 0.08, cam);
    shown(L.t260, t, wt(/^260/, 9), T0(10), 0, 0.47, 0.07, cam);
    shown(L.cm35, t, wt(/^35/, 10), T0(11), 0, 0.68, 0.085, cam);
    shown(L.h7, t, wt(/seven/i, 11), T0(12), 0, 0.72, 0.08, cam);
    shown(L.m150, t, wt(/^150/, 11), T0(12), 0, 0.47, 0.07, cam);
    shown(L.f35, t, T0(14) + 0.2, T0(15), 0, 0.72, 0.08, cam);
    shown(L.m40, t, wt(/^40/, 14), T0(15), 0, 0.47, 0.07, cam);
    shown(L.title, t, T0(17) + 0.5, T0(18), 0, 0.72, 0.09, cam);
    shown(L.sub, t, T0(17) + 1.0, T0(18), 0, 0.42, 0.06, cam);
    shown(bubL, t, T0(5) + 0.4, T0(6), -0.82, 0.3, 0.09, cam);
    shown(bubR, t, T0(5) + 1.1, T0(6), 0.18, 0.5, 0.09, cam);
    shown(bubTicket, t, T0(15) + 1.4, T0(16), -0.35, 0.36, 0.1, cam);
    if (t >= T0(18) + 0.3) {
      const head = V3(); gus.updateMatrixWorld(); gus.localToWorld(head.set(0.75, 1.35, 0));
      const r = V3().setFromMatrixColumn(cam.matrixWorld, 0), u = V3().setFromMatrixColumn(cam.matrixWorld, 1);
      const dist = head.distanceTo(cam.position), k = pk(t, T0(18) + 0.3);
      bubNext.position.copy(head).addScaledVector(r, 0.22).addScaledVector(u, -0.12);
      const h = 0.08 * 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * k;
      const a = bubNext.userData.aspect || (bubNext.userData.aspect = bubNext.scale.x / bubNext.scale.y);
      bubNext.scale.set(h * a, Math.max(1e-4, h), 1); bubNext.visible = k > 0.001;
    } else bubNext.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }), post);
  const ta = tubes[0];
  dir.add({ t0: 0, from: { pos: [-170, 2.4, 66.5], look: [-150, 3.2, 80] }, to: { pos: [-62, 7, 66], look: [-10, 70, 0] }, ease: k => k * k * 0.25 + k * 0.75, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [-62, TH + 14, 78], look: [0, TH - 8, 0] }, to: { pos: [-16, TH + 2, 42], look: [0, TH - 11, 0] }, drift: 0.25 })
    .add({ t0: T0(2), from: { pos: [-4, TH - 6, 24], look: [-GH - 4, TH - 9, 4] }, to: { pos: [-12, TH - 9, 17], look: [-GH - 4, TH - 10, 4] }, push: 0.04, drift: 0.2 })
    .add({ t0: T0(3), from: { pos: [0, TH + 70, 34], look: [0, 0, -4] }, to: { pos: [0, TH + 22, 16], look: [0, 0, -6] }, push: 0, drift: 0.12 })
    .add({ t0: T0(4), from: { pos: [-95, TH + 30, 105], look: [0, TH - 4, 0] }, to: { pos: [-66, TH + 18, 78], look: [0, TH, 0] }, drift: 0.2 })
    .add({ t0: T0(5), from: { pos: [-46, TH + SH + 7, 40], look: [8, TH + SH + 1, 0] }, to: { pos: [-38, TH + SH + 5, 30], look: [12, TH + SH + 1, 0] }, push: 0.03, drift: 0.12 })
    .add({ t0: T0(6), from: { pos: [-72, 36, 96], look: [0, 6, 0] }, to: { pos: [-26, 13, 54], look: [4, 4, 0] }, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [52, 22, 92], look: [0, 6, 28] }, to: { pos: [30, 13, 70], look: [-2, 6, 30] }, drift: 0.2 })
    .add({ t0: T0(9), from: { pos: [34, 9, 52], look: [0, 8, 0] }, to: { pos: [20, 5, 40], look: [0, 100, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(10), from: { pos: [-GH - 16, TH + SH + 10, 34], look: [-GH - 3, TH + SH + 1, 13] }, to: { pos: [-GH - 12, TH + SH + 8, 27], look: [-GH + 1, TH - 50, 13] }, push: 0, drift: 0.15 });
  dir.follow(T0(11), (t, u) => {
    const y = liftY(t) + SH / 2, a = lerp(0.75, -0.2, ease.cruise(u)), r = lerp(118, 92, u);
    return { pos: [Math.sin(a) * r, y + lerp(18, 10, u), Math.cos(a) * r], look: [0, y, 0] };
  });
  dir.add({ t0: T0(12), orbit: { center: [0, TH, 0], radius: 78, radius2: 62, height: 26, height2: 14, a0: -0.7, a1: 0.35, lookY: 5 }, push: 0, drift: 0 })
    .add({ t0: T0(13), from: { pos: [8, TH - 40, 92], look: [0, TH - 10, 0] }, to: { pos: [10, TH - 14, 34], look: [2, TH - 8, 4] }, drift: 0.15 });
  dir.follow(T0(14), (t, u) => {
    const s = ta.L * lerp(0.25, 0.6, u), p = tubeAt(ta, s, 0);
    return { pos: [p.x + 4, p.y + 3.5, p.z + lerp(16, 11, ease.cruise(u))], look: [p.x - 1, p.y - 0.5, p.z] };
  });
  dir.follow(T0(15), (t, u) => {
    const s = gusS(t), c = tubeAt(ta, s - lerp(2.0, 1.0, ease.cruise(u)), lerp(2.9, 2.5, u)), l = tubeAt(ta, s + 1.1, -0.2);
    return { pos: [c.x, c.y, c.z + lerp(2.6, 2.1, ease.cruise(u))], look: [l.x, l.y, l.z] };
  });
  dir.add({ t0: T0(16), orbit: { center: [0, DECK, 0], radius: 46, radius2: 33, height: 22, height2: 12, a0: 0.6, a1: -0.6, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(17), from: { pos: [-150, 70, 230], look: [0, 118, 0] }, to: { pos: [-74, 120, 140], look: [0, 132, 0] }, drift: 0.12 });
  dir.follow(T0(18), (t, u) => {
    const g = V3(); gus.updateMatrixWorld(); gus.getWorldPosition(g); g.y += 0.35;
    const d = lerp(5.6, 4.3, ease.cruise(u));
    const v = V3(0.25, 0.5, 1).normalize();
    const pos = g.clone().addScaledVector(v, d);
    const up = V3(0, 1, 0).addScaledVector(v, -v.y).normalize();
    const look = g.clone().addScaledVector(v, -d).addScaledVector(up, 0.46 * d);
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wt(/173/, 1), T0(2), wt(/^50/, 3), T0(6), wt(/^1$|1,000|^,000/, 8), wt(/^500/, 8), wt(/^260/, 9), wt(/^35/, 10), wt(/^150/, 11), T0(12) + 0.15, wt(/^40/, 14), T0(15) + 1.4, T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/173/, 1), wt(/^50/, 3), T0(4) + 0.2, T0(5) + 0.4, wt(/^1$|1,000|^,000/, 8), wt(/^500/, 8), wt(/^260/, 9), wt(/^35/, 10), wt(/^150/, 11), T0(14) + 0.2, T0(15) + 1.4, T0(17) + 0.5, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.9, type: 'thud' }, { t: T0(12) + 0.15, type: 'thud' }, { t: T0(12) + 0.4, type: 'ding' }, { t: T0(15) + 2.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera clipping check (logs any frame where the camera is inside solid geometry) ----------------
  const solids = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isMesh && (o.userData.solid || cityGroups.some(g => o.parent === g))) solids.push(new THREE.Box3().setFromObject(o).expandByScalar(0.4)); });
  const bad = [];
  const capBoxes = caps.map(g => new THREE.Box3(V3(g.position.x - TW / 2, TH, -TD / 2), V3(g.position.x + TW / 2, TH + SH, TD / 2)).expandByScalar(0.4));
  for (let t = 0; t < timing.duration; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const c = camera.position;
    const spanBox = spanG.visible ? new THREE.Box3(V3(-FW / 2, spanG.position.y, -FD / 2), V3(FW / 2, spanG.position.y + SH + 1.4, FD / 2)).expandByScalar(0.4) : null;
    if (solids.some(b => b.containsPoint(c)) || capBoxes.some((b, n) => caps[n].visible && b.containsPoint(c)) || (spanBox && spanBox.containsPoint(c)) || c.y < 0.8) bad.push(t.toFixed(1));
  }
  if (bad.length) console.error('umeda: CAMERA INSIDE GEOMETRY at', bad.join(','));
  console.error(`umeda-sky-building: ${NP} frame pieces, ${solids.length} solids, tube L=${tubes[0].L.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

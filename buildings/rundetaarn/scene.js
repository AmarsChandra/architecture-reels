// Rundetaarn (Round Tower, Copenhagen): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Tower at the origin (1 unit = 1 m). Street runs north-south (z) just west of the tower; the long hall runs east (+x).
// Ramp angle th: position (cos th * r, rampY(th), -sin th * r), th from 0 to 7.5 turns.
import { withFollow, screenPlace, toScreen, setRod, unitRod, brickTexture, helixRamp, house, horse, gallop, cart, quadrant } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const inR = (t, a, b) => t >= T0(a) && (b + 1 >= N || t < T0(b + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const pk = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));

  renderer.localClippingEnabled = true;
  const cutPlane = new THREE.Plane(V3(1, 0, 0), 1e5);      // tower cutaway (faces the camera when on)
  const hallPlane = new THREE.Plane(V3(0, 0, -1), 1e5);    // removes the hall's south side when on
  const clipT = [cutPlane], clipH = [hallPlane];

  // ---------------- dimensions ----------------
  const RO = 7.5, RI = 6.0, RC = 2.0, RCI = 1.4, H = 34.8;
  const Y0 = 0.6, PITCH = 3.74, TURNS = 7.5, THMAX = TURNS * Math.PI * 2, THICK = 0.35;
  const rampY = th => Y0 + PITCH * th / (Math.PI * 2);
  const P = (r, th, dy = 0) => V3(Math.cos(th) * r, rampY(th) + dy, -Math.sin(th) * r);
  const yawAt = th => Math.atan2(Math.cos(th), -Math.sin(th));          // local +x along increasing th
  const onRamp = (o, r, th, dir = 1, dy = 0) => {
    o.position.copy(P(r, th, dy)); o.rotation.order = 'YZX';
    o.rotation.set(0, yawAt(th) + (dir > 0 ? 0 : Math.PI), Math.atan(PITCH / (2 * Math.PI * r)));
  };

  // ---------------- materials / textures ----------------
  const wallTex = brickTexture('wall', ['#b4523a', '#a9472f', '#bf5d40', '#c96a45', '#9e4630'], '#cdb89a', 3); wallTex.repeat.set(26, 30);
  const wallTexIn = brickTexture('wall', ['#c9a35e', '#d4b06a', '#bf9550', '#cfa868'], '#d8c8a8', 5); wallTexIn.repeat.set(20, 30);
  const coreTex = brickTexture('wall', ['#c45f42', '#b4523a', '#d3a25c', '#c9984f'], '#d2c1a3', 7); coreTex.repeat.set(6, 40);
  const shaftTex = brickTexture('wall', ['#b65a3e', '#a14b33', '#c67250', '#d4a463'], '#cbb898', 9); shaftTex.repeat.set(5, 60);
  const edgeTex = brickTexture('edge', ['#c4703f', '#b8613a', '#d08048', '#a9573a', '#c98a52'], '#c8b28e', 11);
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
  const wallMat = M({ map: wallTex, side: THREE.DoubleSide, clippingPlanes: clipT, clipShadows: true });
  const wallInMat = M({ map: wallTexIn, side: THREE.DoubleSide, clippingPlanes: clipT, clipShadows: true });
  const bandMat = M({ color: 0xd7b25e, clippingPlanes: clipT, clipShadows: true });
  const winMat = M({ color: 0x2c3440, roughness: 0.4, clippingPlanes: clipT });
  const frameMat = M({ color: 0xf0ead8, clippingPlanes: clipT });
  const topMat = M({ color: 0x8f8a82, side: THREE.DoubleSide, clippingPlanes: clipT, clipShadows: true });
  const coreMat = M({ map: coreTex, side: THREE.DoubleSide });
  const shaftMat = M({ map: shaftTex, side: THREE.BackSide });
  const rampMat = M({ color: 0xb9b2a6 });
  const rampBrick = { map: edgeTex };

  // ---------------- ground + city ----------------
  kit.plane(scene, [3000, 3000], 0xcfc6b4, [0, -0.05, 0]);
  kit.plane(scene, [14, 400], 0xb8ad9a, [-14, 0.0, 0]);                       // cobbled street
  const winList = [];
  const rC = rng(21);
  const fac = [0xe3b55b, 0xc0563d, 0xf0d98c, 0xe89c7a, 0xefe6d2, 0x8fb7a8, 0xd98a4e, 0xf2e3b6, 0xb9c98f];
  const roofs = [0xa94c34, 0x8e3f2c, 0x5c636b, 0x6f8f7d];
  const town = new THREE.Group(); scene.add(town);
  const row = (x, rot, z0, z1, d) => { for (let z = z0; z < z1;) { const w = 5.5 + rC() * 3; const h = 9 + rC() * 7; if ((Math.hypot(x, z + w / 2) < 30 || Math.abs(z + w / 2) < 40) && x > -20) { z += w + 0.05; continue; } house(kit, town, [x, z + w / 2], rot, w, d, h, fac[(rC() * fac.length) | 0], roofs[(rC() * roofs.length) | 0], winList); z += w + 0.05; } };
  row(-20 - 4.5, Math.PI / 2, -180, 180, 9);                                   // west side of the street, facing east
  row(-8 + 4.5, -Math.PI / 2, -180, -13, 9);                                   // east side, north of the complex
  row(-8 + 4.5, -Math.PI / 2, 14, 180, 9);                                     // east side, south of the complex
  for (let x = -140; x < 160; x += 13) for (let z = -170; z < 170; z += 13) {
    if (x > -34 && x < 0) continue; if (x > -14 && x < 62 && Math.abs(z) < 26) continue; if (Math.hypot(x, z) < 40) continue; if (rC() > 0.8) continue;
    const w = 7 + rC() * 4, d = 8 + rC() * 3, h = 8 + rC() * 9;
    house(kit, town, [x, z], ((rC() * 4) | 0) * Math.PI / 2, w, d, h, fac[(rC() * fac.length) | 0], roofs[(rC() * roofs.length) | 0], winList);
  }
  {
    const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x2f3a48, { roughness: 0.35 }), winList.length);
    winList.forEach((m, i) => wm.setMatrixAt(i, m)); wm.instanceMatrix.needsUpdate = true; scene.add(wm);
  }
  const rT = rng(5);
  for (let i = 0; i < 26; i++) kit.tree(scene, [-60 + rT() * 30, 0, -60 + rT() * 120], 1.2 + rT() * 0.6);

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const cyl = (r, h, y, mat, open = true, seg = 64) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg, 1, open), mat); m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; tower.add(m); return m; };
  const outer = cyl(RO, H, 0, wallMat);
  wallTex.repeat.set(26, 30);
  cyl(RI, H, 0, wallInMat);
  for (const y of [0.0, 6.5, 33.6]) cyl(RO + 0.08, y === 0 ? 1.2 : 0.5, y, bandMat);
  const topRing = new THREE.Mesh(new THREE.RingGeometry(RC, RO, 64), topMat); topRing.rotation.x = -Math.PI / 2; topRing.position.y = H; topRing.receiveShadow = true; tower.add(topRing);
  // parapet with an iron rail
  const parapet = new THREE.Group(); tower.add(parapet);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(RO, RO, 1.0, 64, 1, true), wallMat); m.position.y = H + 0.5; m.castShadow = true; parapet.add(m);
    const m2 = new THREE.Mesh(new THREE.CylinderGeometry(RO - 0.45, RO - 0.45, 1.0, 64, 1, true), wallMat); m2.position.y = H + 0.5; parapet.add(m2);
    const cap = new THREE.Mesh(new THREE.RingGeometry(RO - 0.5, RO + 0.05, 64), M({ color: 0xd8cfbf, side: THREE.DoubleSide, clippingPlanes: clipT })); cap.rotation.x = -Math.PI / 2; cap.position.y = H + 1.0; parapet.add(cap);
    const ironM = M({ color: 0x2a2a2a, roughness: 0.5, metalness: 0.4, clippingPlanes: clipT });
    for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; const b = kit.box(parapet, [0.05, 0.75, 0.05], 0, [Math.cos(a) * (RO - 0.4), H + 1.0, -Math.sin(a) * (RO - 0.4)], { material: ironM }); b.castShadow = false; }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(RO - 0.4, 0.04, 4, 96), ironM); rail.rotation.x = Math.PI / 2; rail.position.y = H + 1.75; parapet.add(rail);
  }
  // windows following the ramp
  for (let th = 0.4; th < THMAX - 0.3; th += 0.9) {
    const y = rampY(th) + 1.6; if (y > H - 2) continue;
    const g = new THREE.Group(); g.position.set(Math.cos(th) * RO, y, -Math.sin(th) * RO); g.rotation.y = th + Math.PI / 2; tower.add(g);
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.25), winMat); g.add(w);
    const f = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.3), frameMat); f.position.y = 1.0; g.add(f);
  }
  // street door
  { const g = new THREE.Group(); g.position.set(-RO, 0, 0); g.rotation.y = -Math.PI / 2; tower.add(g);
    const d = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 0.4), M({ color: 0x4a2e1e, clippingPlanes: clipT })); d.position.y = 1.9; g.add(d);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 0.5), bandMat); arch.position.y = 4.0; g.add(arch); }

  // hollow core (rises in S7) + shaft interior
  const core = new THREE.Group(); tower.add(core);
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, H, 40, 1, true), coreMat); a.position.y = H / 2; a.castShadow = a.receiveShadow = true; core.add(a);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(RCI, RCI, H, 40, 1, true), shaftMat); b.position.y = H / 2; core.add(b);
    const cap = new THREE.Mesh(new THREE.RingGeometry(RCI, RC, 40), M({ color: 0xd8cfbf, side: THREE.DoubleSide })); cap.rotation.x = -Math.PI / 2; cap.position.y = H + 0.01; core.add(cap);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(RCI, 32), M({ color: 0xf2d7a0, emissive: 0xffc070, emissiveIntensity: 0.6 })); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.05; core.add(bottom);
    // rings of small lamps down the shaft (detail when looking down)
    for (let y = 3; y < 25; y += 3.2) for (let k = 0; k < 6; k++) { const a2 = k / 6 * Math.PI * 2 + y; const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.08), M({ color: 0xffe2a0, emissive: 0xffc060, emissiveIntensity: 1.2 })); l.position.set(Math.cos(a2) * (RCI - 0.05), y, -Math.sin(a2) * (RCI - 0.05)); l.rotation.y = a2 + Math.PI / 2; core.add(l); }
  }
  const glass = new THREE.Group(); tower.add(glass);
  { const g = new THREE.Mesh(new THREE.CircleGeometry(RCI, 40), M({ color: 0xbfe6ff, transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.1, depthWrite: false })); g.rotation.x = -Math.PI / 2; g.position.y = 25; glass.add(g);
    const fr = new THREE.Mesh(new THREE.TorusGeometry(RCI - 0.05, 0.07, 6, 40), M({ color: 0x3a3a3a, metalness: 0.5 })); fr.rotation.x = Math.PI / 2; fr.position.y = 25; glass.add(fr);
    for (const s of [1, -1]) { const b = kit.box(glass, [0.06, 0.06, RCI * 2], 0x3a3a3a, [0, 25, 0], { center: true }); b.rotation.y = s > 0 ? 0 : Math.PI / 2; } }
  const glassPeople = [kit.person(glass, [0.55, 25.02, 0.3], 1), kit.person(glass, [-0.5, 25.02, -0.35], 0.95)];

  // ramp (grows in S3)
  const rampGeo = helixRamp(RC, RI, Y0, PITCH, TURNS, THICK);
  const ramp = new THREE.Mesh(rampGeo, rampMat); ramp.castShadow = ramp.receiveShadow = true; tower.add(ramp);
  const rampSegs = rampGeo.userData.segs;
  const rampG = new THREE.Group(); tower.add(rampG); rampG.add(ramp);

  // naive staircase (S1-S3)
  const steps = [];
  { const stepM = M({ color: 0xa9a196 }); const newel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 29, 10), stepM); newel.position.y = 14.5; newel.castShadow = true; tower.add(newel); steps.newel = newel;
    for (let k = 0; k < 150; k++) { const a = k * Math.PI / 10, y = 0.2 + k * 0.19; const s = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.55), stepM); s.castShadow = s.receiveShadow = true;
      const home = V3(Math.cos(a) * 1.15, y, -Math.sin(a) * 1.15); s.position.copy(home); s.rotation.y = a; tower.add(s); steps.push({ s, home, a, k }); } }
  // workers jammed on the stair with a brass quadrant + book crate (S2)
  const brass = kit.mat(0xc9973a, { metalness: 0.6, roughness: 0.35 });
  const jam = new THREE.Group(); tower.add(jam);
  const stepPos = k => V3(Math.cos(k * Math.PI / 10) * 1.2, 0.29 + k * 0.19, -Math.sin(k * Math.PI / 10) * 1.2);
  const wk = [kit.person(jam, stepPos(28).toArray()), kit.person(jam, stepPos(23).toArray())];
  const quad = quadrant(kit, jam, 1.5, brass); quad.position.copy(stepPos(25.5)).add(V3(0, 1.0, 0));
  const bookCrate = kit.box(jam, [0.7, 0.55, 0.5], 0x8a5a33, [0, 0, 0], { center: true }); const wk3 = kit.person(jam, stepPos(19).toArray());

  // the long library hall to the east
  const hall = new THREE.Group(); scene.add(hall);
  const HX0 = RO - 1, HX1 = 58, HZ = 11, HW = 26;
  const hallWall = M({ map: (() => { const t = wallTex.clone(); t.repeat.set(30, 16); t.needsUpdate = true; return t; })(), clippingPlanes: clipH, clipShadows: true, side: THREE.DoubleSide });
  const hallBox = new THREE.Mesh(new THREE.BoxGeometry(HX1 - HX0, HW, HZ * 2), hallWall); hallBox.position.set((HX0 + HX1) / 2, HW / 2, 0); hallBox.castShadow = hallBox.receiveShadow = true; hall.add(hallBox);
  { const sh = new THREE.Shape(); sh.moveTo(-HZ - 0.6, 0); sh.lineTo(HZ + 0.6, 0); sh.lineTo(0, 10); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: HX1 - HX0, bevelEnabled: false });
    const rf = new THREE.Mesh(g, M({ color: 0x6f8f7d, clippingPlanes: clipH, side: THREE.DoubleSide })); rf.rotation.y = Math.PI / 2; rf.position.set(HX0, HW, 0); rf.castShadow = true; hall.add(rf);
    const winM = M({ color: 0x33404c, roughness: 0.4, clippingPlanes: clipH });
    for (let x = HX0 + 6; x < HX1 - 3; x += 6) for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9, 0.3), winM); w.position.set(x, 9, s * HZ); hall.add(w); const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.3), winM); w2.position.set(x, 22, s * HZ); hall.add(w2); } }
  const LIBY = rampY(10 * Math.PI);                                     // library floor: where the ramp passes the east side
  const lib = new THREE.Group(); hall.add(lib);
  { const fl = kit.box(lib, [HX1 - HX0 - 1, 0.4, HZ * 2 - 1], 0xb08a5a, [(HX0 + HX1) / 2, LIBY - 0.4, 0]);
    const bookC = [0xb03a2e, 0x2e5fa3, 0x3f7f4f, 0xc9973a, 0x6b3f8f, 0xe0d4b0];
    for (let x = HX0 + 5; x < HX1 - 3; x += 3.2) for (const s of [1, -1]) { const sh = kit.box(lib, [2.4, 4.5, 0.8], 0x6d4a2e, [x, LIBY, s * (HZ - 1.5)]);
      for (let r = 0; r < 4; r++) for (let b = 0; b < 6; b++) kit.box(lib, [0.32, 0.8, 0.2], bookC[(r * 3 + b + (x | 0)) % 6], [x - 1.0 + b * 0.4, LIBY + 0.25 + r * 1.1, s * (HZ - 1.5) - s * 0.42]); }
    for (let x = HX0 + 8; x < HX1 - 6; x += 6.5) kit.box(lib, [4, 0.9, 1.6], 0x8a6040, [x, LIBY, 0]); }
  const readers = []; for (let k = 0; k < 10; k++) readers.push(kit.person(lib, [HX0 + 8 + k * 4.5, LIBY, (k % 2 ? 2.2 : -2.2)]));
  const libDoor = new THREE.Group(); libDoor.position.set(RO + 0.02, LIBY, 1.3); tower.add(libDoor);
  kit.box(libDoor, [0.15, 3.0, 2.6], 0x4a2e1e, [0, 0, -1.3]);

  // observatory on top: drum, dome halves with a slit, telescope
  const obs = new THREE.Group(); obs.position.y = H; tower.add(obs);
  const drumM = M({ color: 0xe9e2d2 }), domeM = M({ color: 0x9aa4ab, metalness: 0.45, roughness: 0.45, side: THREE.DoubleSide });
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 3.0, 40), drumM); d.position.y = 1.5; d.castShadow = true; obs.add(d);
    kit.box(obs, [1.2, 2.2, 0.2], 0x4a2e1e, [0, 0, 3.2]); }
  const domeG = new THREE.Group(); domeG.position.y = 3.0; obs.add(domeG);
  const GAP = 0.32;
  const halves = [0, 1].map(s => { const piv = new THREE.Group(); domeG.add(piv);
    const m = new THREE.Mesh(new THREE.SphereGeometry(3.3, 28, 12, s ? Math.PI + GAP / 2 : GAP / 2, Math.PI - GAP, 0, Math.PI / 2), domeM); m.castShadow = true; piv.add(m); return piv; });
  const scope = new THREE.Group(); scope.position.set(0, 1.0, 0); domeG.add(scope);
  { const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 5.2, 16), M({ color: 0xe8e4da, metalness: 0.3, roughness: 0.4 })); tube.position.y = 2.2; tube.castShadow = true; scope.add(tube);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.06, 6, 16), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 4.8; scope.add(ring); }
  // deck telescope on a tripod for the Gus gag (south side of the deck)
  const deckScope = new THREE.Group(); tower.add(deckScope);
  const DS_E = V3(-2.5, H + 1.95, 6.05), DS_O = V3(-0.62, H + 2.55, 6.85);
  { const tm = M({ color: 0xc9973a, metalness: 0.6, roughness: 0.35 });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.14, 1, 14), tm); tube.geometry.translate(0, 0.5, 0); tube.castShadow = true; deckScope.add(tube); setRod(tube, DS_E, DS_O);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), M({ color: 0x9fd0ff, emissive: 0x7fb8ff, emissiveIntensity: 0.6 })); lens.position.copy(DS_O); lens.lookAt(DS_O.clone().add(DS_O.clone().sub(DS_E))); deckScope.add(lens);
    const mid = DS_E.clone().lerp(DS_O, 0.4);
    for (let k = 0; k < 3; k++) { const a = k * 2.1; const l = unitRod(deckScope, 0.04, kit.mat(0x2a2a2a)); setRod(l, V3(mid.x + Math.cos(a) * 0.8, H, mid.z + Math.sin(a) * 0.6), mid); } }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfaf6e8, fog: false })); scene.add(moon); moon.visible = false;

  // ---------------- people, carts, horses ----------------
  const walkers = [];
  const rW = rng(12);
  for (let n = 0; n < 90; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x: -18.5 + rW() * 9, z0: rW() * 300, v: (rW() < 0.5 ? -1 : 1) * (1.0 + rW() * 0.9), ph: rW() * 6 });
  const streetX = w => w.x, streetZ = (w, t) => -150 + (((w.z0 + w.v * t) % 300) + 300) % 300;
  const carts = [];
  for (let n = 0; n < 5; n++) {
    const c = cart(kit, scene, [0x9a6a3e, 0x8a5a33, 0xa8774a, 0x7d5232, 0x9a6a3e][n]);
    const h = horse(kit, c.g, [0x7a4e2d, 0xe8e0d0, 0x3b2a1e, 0x9a6a3e, 0x5a3a24][n]); h.g.position.x = 3.2;
    if (n % 2 === 0) { const q = quadrant(kit, c.load, 1.2, brass); q.position.set(-0.6, 0.1, 0); } else for (let k = 0; k < 4; k++) kit.box(c.load, [0.6, 0.5, 0.5], 0x8a5a33, [-0.7 + k * 0.48, 0, (k % 2) * 0.4 - 0.2]);
    carts.push({ c, h, x: [-12.2, -15.8, -12.2, -15.8, -12.2][n], z0: n * 60, v: n % 2 ? -3.2 : -4.2 });
  }
  // the hook worker with a crate by the tower door
  const hookP = kit.person(scene, [-10, 0, 6]);
  // ramp people (S8 onward): up along the outside, down along the core
  const rampers = [];
  for (let n = 0; n < 70; n++) rampers.push({ p: kit.person(tower, [0, 0, 0]), up: n % 5 !== 0 && n % 5 !== 3, th0: rW() * THMAX, v: 0, ph: rW() * 6, r: 0 });
  rampers.forEach(w => { w.r = w.up ? 5.0 + rW() * 0.5 : 2.6 + rW() * 0.4; w.v = (w.up ? 1 : -1) * (1.1 + rW() * 0.5) / w.r; });
  // ramp cart (S5) and royal rider (S11), brick-patch horse (S10)
  const rc = cart(kit, tower, 0x9a6a3e); const rcH = horse(kit, rc.g, 0x7a4e2d); rcH.g.position.x = 3.2;
  for (let k = 0; k < 4; k++) kit.box(rc.load, [0.6, 0.5, 0.5], 0x8a5a33, [-0.7 + k * 0.48, 0, (k % 2) * 0.4 - 0.2]);
  { const q = quadrant(kit, rc.load, 1.0, brass); q.position.set(-0.5, 0.5, 0); }
  const rcDriver = kit.person(rc.g, [4.3, 0, 0.7]);
  const royal = horse(kit, tower, 0xf2eee6, 1.0);
  const rider = kit.person(royal.g, [-0.1, 1.55, 0], 0.9);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.16, 8), kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.3 })); crown.position.set(-0.1, 1.55 + 1.62 * 0.9, 0); royal.g.add(crown);
  const cape = kit.box(royal.g, [0.5, 0.9, 0.5], 0xa3262a, [-0.3, 1.9, 0]);
  const libCart = cart(kit, tower, 0x8a5a33); const libH = horse(kit, libCart.g, 0x5a3a24); libH.g.position.x = 3.2;
  for (let k = 0; k < 4; k++) kit.box(libCart.load, [0.6, 0.5, 0.5], 0x6b3f8f, [-0.7 + k * 0.48, 0, (k % 2) * 0.4 - 0.2]);
  const deckers = []; for (let k = 0; k < 9; k++) deckers.push({ p: kit.person(tower, [0, 0, 0]), a0: k / 9 * Math.PI * 2, v: (k % 2 ? 1 : -1) * (0.18 + (k % 3) * 0.05), r: 4.2 + (k % 3) * 0.4 });
  const patchH = horse(kit, tower, 0x9a6a3e, 1.0); const patchLead = kit.person(tower, [0, 0, 0]);

  // brick patch (S10): bricks set on edge pop in row by row
  const TB = 4 * Math.PI * 2 + 1.0, BR = 34, BC = 15;           // patch start angle, rows, bricks per row
  const bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.12, 0.07), new THREE.MeshStandardMaterial({ roughness: 0.85 }), BR * BC);
  bricks.castShadow = bricks.receiveShadow = true; tower.add(bricks);
  { const bc = [0xc4703f, 0xb8613a, 0xd08048, 0xa9573a, 0xc98a52].map(c => new THREE.Color(c)); const rb = rng(3);
    for (let i = 0; i < BR * BC; i++) bricks.setColorAt(i, bc[(rb() * 5) | 0]); }
  const brickRowTh = r => TB + r * 0.085 / 4.0;
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YZX'), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const setBricks = k => {
    for (let r = 0; r < BR; r++) for (let c = 0; c < BC; c++) {
      const th = brickRowTh(r) + (c % 2) * 0.004, rr = RC + 0.25 + c * 0.25;
      const kk = clamp(k * (BR + 6) - r - (c % 3) * 0.15);
      const pop = kk <= 0 ? 0.001 : ease.back(kk);
      _p.copy(P(rr, th, 0.06 + (1 - clamp(kk)) * 0.5));
      _e.set(0, th, Math.atan(PITCH / (2 * Math.PI * rr)) * 0); _q.setFromEuler(_e);
      _s.setScalar(pop); _m4.compose(_p, _q, _s); bricks.setMatrixAt(r * BC + c, _m4);
    }
    bricks.instanceMatrix.needsUpdate = true;
  };

  // slope arrows (S8): red along the core, green along the wall
  const arrowSegs = (r, color) => { const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.5 }); const segs = []; for (let k = 0; k < 10; k++) segs.push(unitRod(tower, 0.09, m)); const head = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 8), m); tower.add(head); return { segs, head, r }; };
  const arrows = [arrowSegs(RC + 0.25, 0xe8402f), arrowSegs(RI - 0.25, 0x3fbf5f)];
  // marker that races up the ramp (S4)
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), kit.mat(0xffd23f, { emissive: 0xffb000, emissiveIntensity: 1.2 })); tower.add(marker);
  const trail = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35 - k * 0.02, 8, 6), kit.mat(0xffd23f, { emissive: 0xffb000, emissiveIntensity: 0.8 })); tower.add(m); trail.push(m); }
  // dimension rod (S13)
  const dimRod = unitRod(scene, 0.18, kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 }));
  // interior lamp that follows the camera inside the corridor
  const lamp = new THREE.PointLight(0xfff0d8, 0, 40, 1.4); scene.add(lamp);

  // Gus + flying pigeons for the final shot
  const GS = 0.72;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const flock = []; for (let k = 0; k < 4; k++) { const p = kit.pigeon(scene, 0.6); p.visible = false; flock.push(p); }
  const GA = Math.PI * 0.82;                                         // Gus's bearing on the parapet (north-west)
  const RAILY = H + 1.79;
  const GUS_END = V3(Math.cos(GA) * (RO - 0.4), RAILY, -Math.sin(GA) * (RO - 0.4));
  const GUS_GAG = V3(0.15, RAILY, 7.1);

  // ---------------- overlays ----------------
  const L = {
    turns: kit.label(scene, '7½ TURNS', [0, 0, 0], 1), m209: kit.label(scene, '209 m', [0, 0, 0], 1), core: kit.label(scene, 'HOLLOW CORE', [0, 0, 0], 1),
    steep: kit.label(scene, 'STEEP', [0, 0, 0], 1, { color: '#ff8a7a' }), gentle: kit.label(scene, 'GENTLE', [0, 0, 0], 1, { color: '#8ff0a6' }),
    bricks: kit.label(scene, 'BRICKS ON EDGE', [0, 0, 0], 1), lib: kit.label(scene, 'LIBRARY HALL', [0, 0, 0], 1), m35: kit.label(scene, '≈ 35 m', [0, 0, 0], 1),
    glass: kit.label(scene, 'GLASS FLOOR · 25 m', [0, 0, 0], 1), oldest: kit.label(scene, 'OLDEST IN EUROPE', [0, 0, 0], 1),
    title: kit.label(scene, 'RUNDETAARN', [0, 0, 0], 1), sub: kit.label(scene, 'Copenhagen', [0, 0, 0], 1, { weight: 700 }),
  };
  const B = { up: kit.bubble(scene, 'Up there?!', [0, 0, 0], 1), stuck: kit.bubble(scene, 'Stuck!', [0, 0, 0], 1), moon: kit.bubble(scene, 'Moon shrank!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1), wob: kit.bubble(scene, 'Wobbly!', [0, 0, 0], 1) };
  Object.values(L).concat(Object.values(B)).forEach(o => { o.userData.aspect = o.scale.x / o.scale.y; o.visible = false; });

  // ---------------- timeline ----------------
  let brickOn = false;
  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.4));
    // street life
    walkers.forEach(w => { w.p.position.set(streetX(w), Math.abs(Math.sin(t * 7 + w.ph)) * 0.09, streetZ(w, t)); });
    carts.forEach(c => { const z = -150 + (((c.z0 + c.v * t) % 300) + 300) % 300; c.c.g.position.set(c.x, 0, z); c.c.g.rotation.y = c.v < 0 ? Math.PI / 2 : -Math.PI / 2; c.c.wheels.forEach(w => (w.rotation.y = z * 1.6)); gallop(c.h, t + c.z0, 7, 0.4); });
    hookP.position.set(-10.5, Math.abs(Math.sin(t * 6)) * 0.12, 9);

    // staircase S1-S3: steps build up in S1, fall away in S3
    const stairOn = t < T0(4);
    steps.newel.visible = t >= T0(1) && stairOn; steps.newel.scale.y = Math.max(0.01, prog(t, T0(1), D(1) * 0.8, ease.out)); steps.newel.position.y = 14.5 * steps.newel.scale.y;
    steps.forEach(s => {
      const kb = prog(t, T0(1) + 0.1 + s.k * (D(1) * 0.75 / 150), 0.25, ease.out);
      const fall = inS(t, 3) ? clamp((t - T0(3) - 0.15 - (149 - s.k) * 0.006) / 1.0) : (t >= T0(4) ? 1 : 0);
      s.s.visible = stairOn && t >= T0(1) && kb > 0.01 && fall < 1;
      s.s.position.copy(s.home); s.s.position.y = s.home.y * (1 - fall * fall) + (1 - kb) * 2; s.s.rotation.set(fall * 2.5 * (s.k % 2 ? 1 : -1), s.a + fall * 3, fall * 1.5);
    });
    jam.visible = inS(t, 2);
    if (jam.visible) {
      const u = t - T0(2);
      quad.position.copy(stepPos(25.5)).add(V3(0, 1.1 + Math.abs(Math.sin(u * 5)) * 0.12, 0));
      quad.rotation.set(Math.sin(u * 4.3) * 0.25, 1.2 + Math.sin(u * 3.1) * 0.35, Math.sin(u * 6) * 0.15);
      wk.forEach((w, k) => { w.rotation.z = Math.sin(u * 6 + k * 2) * 0.12; w.position.y = stepPos(k ? 23 : 28).y + Math.abs(Math.sin(u * 7 + k)) * 0.06; });
      bookCrate.position.copy(stepPos(19)).add(V3(0.2, 1.75 + Math.sin(u * 5) * 0.06, 0)); bookCrate.rotation.z = Math.sin(u * 3) * 0.2; wk3.rotation.z = -0.15 + Math.sin(u * 5) * 0.1;
    }

    // ramp: grows in S3, sags in S6, snaps tight in S7
    const grow = t < T0(3) ? 0 : prog(t, T0(3) + 0.9, D(3) - 0.9, ease.inOut);
    ramp.visible = grow > 0.002; rampGeo.setDrawRange(0, Math.floor(rampSegs * grow) * 24);
    let sag = 0;
    if (inS(t, 6)) { const k = prog(t, T0(6) + 0.3, 1.0, ease.out); sag = k * (0.16 + Math.sin((t - T0(6)) * 6) * 0.07); }
    if (inS(t, 7)) { const k = 1 - prog(t, T0(7) + 1.6, 0.6, ease.back); sag = (0.16 + Math.sin((t - T0(6)) * 6) * 0.07) * k; }
    rampG.scale.y = 1 - sag; rampG.rotation.z = sag * 0.12 * Math.sin(t * 3);
    // core rises in S7
    core.visible = t >= T0(7); core.scale.y = Math.max(0.01, prog(t, T0(7) + 0.1, 1.6, ease.out));
    glass.visible = t >= T0(15);
    // ramp floor: plain stone until the brick beat
    const wantBrick = t >= T0(11);
    if (wantBrick !== brickOn) { brickOn = wantBrick; rampMat.map = wantBrick ? rampBrick.map : null; rampMat.color.set(wantBrick ? 0xffffff : 0xb9b2a6); rampMat.needsUpdate = true; }
    bricks.visible = inS(t, 10); if (bricks.visible) setBricks(clamp((t - T0(10) - 0.2) / (D(10) * 0.75)));
    // marker S4
    const mOn = inS(t, 4) || (inS(t, 3) && grow > 0.99);
    marker.visible = mOn; trail.forEach(m => (m.visible = mOn));
    if (mOn) { const k = inS(t, 4) ? prog(t, T0(4), D(4) * 0.95, ease.inOut) : 0; const th = k * THMAX; marker.position.copy(P((RC + RI) / 2, th, 0.6)); trail.forEach((m, j) => m.position.copy(P((RC + RI) / 2, Math.max(0, th - (j + 1) * 0.12), 0.5))); }
    // ramp cart S5
    rc.g.visible = inS(t, 5);
    if (rc.g.visible) { const th = 2 * Math.PI * 2.0 + 2.3 + (t - T0(5)) * 0.62; onRamp(rc.g, 4.0, th); rc.wheels.forEach(w => (w.rotation.y = th * 6)); gallop(rcH, t, 6, 0.4); }
    // arrows S8
    arrows.forEach((a, j) => {
      const vis = inS(t, 8); a.head.visible = vis; a.segs.forEach(s => (s.visible = vis)); if (!vis) return;
      const k = prog(t, T0(8) + 0.25 + j * 0.5, 0.9, ease.out), thA = ARW_TH, thB = ARW_TH + 1.3 * k;
      a.segs.forEach((s, i) => { const t0 = lerp(thA, thB, i / 10), t1 = lerp(thA, thB, (i + 1) / 10); setRod(s, P(a.r, t0, 0.25), P(a.r, t1, 0.25)); s.visible = k > 0.02; });
      const tip = P(a.r, thB, 0.25), dirv = P(a.r, thB + 0.05, 0.25).sub(tip).normalize(); a.head.position.copy(tip); a.head.quaternion.setFromUnitVectors(V3(0, 1, 0), dirv); a.head.visible = k > 0.02;
    });
    // ramp people (from S8)
    rampers.forEach(w => { w.p.visible = t >= T0(8); if (!w.p.visible) return; let th = (w.th0 + w.v * (t - T0(8))) % THMAX; if (th < 0) th += THMAX; w.p.position.copy(P(w.r, th, Math.abs(Math.sin(t * 7 + w.ph)) * 0.08)); });
    // patch horse S10 (walks over the new bricks)
    patchH.g.visible = patchLead.visible = inS(t, 10);
    if (inS(t, 10)) { const th = TB + 0.35 + (t - T0(10)) * 0.25; onRamp(patchH.g, 3.6, th); gallop(patchH, t, 5, 0.35); onRamp(patchLead, 4.9, th + 0.25); patchLead.rotation.set(0, 0, 0); }
    // royal rider S11
    royal.g.visible = inS(t, 11);
    if (royal.g.visible) { const th = ROY_TH + (t - T0(11)) * 0.5; onRamp(royal.g, 4.2, th); gallop(royal, t, 10, 0.6); cape.rotation.z = 0.3 + Math.sin(t * 9) * 0.15; }
    // library cart S12: up the ramp then through the door into the hall
    libCart.g.visible = inS(t, 12);
    if (libCart.g.visible) { const u = t - T0(12); const th = 10 * Math.PI - 1.4 + Math.min(u, 2.2) * 0.62;
      if (th < 10 * Math.PI) { onRamp(libCart.g, 4.4, th); } else { const x = RO - 3 + (u - 2.2 - (10 * Math.PI - (10 * Math.PI - 1.4 + 2.2 * 0.62)) / 0.62) * 2.4; libCart.g.position.set(Math.max(4.4, x), LIBY, 0); libCart.g.rotation.set(0, 0, 0); }
      gallop(libH, t, 6, 0.4); libCart.wheels.forEach(w => (w.rotation.y = t * 4)); }
    libDoor.rotation.y = inS(t, 12) ? -prog(t, T0(12) + 0.5, 0.7, ease.out) * 1.5 : 0;
    readers.forEach((r, k) => (r.position.y = LIBY + Math.abs(Math.sin(t * 2 + k)) * 0.05));
    // observatory S13: dome drops in, slit opens, scope rises; turns in S16
    obs.visible = t >= T0(13);
    const drop = prog(t, T0(13) + 0.1, 0.9, ease.out);
    obs.position.y = H + (1 - drop) * 14 + (t > T0(13) + 1.0 && t < T0(13) + 1.35 ? Math.sin((t - T0(13) - 1.0) / 0.35 * Math.PI) * 0.4 : 0);
    const open = t >= T0(13) ? prog(t, T0(13) + 1.3, 0.8, ease.out) : 0;
    halves[0].rotation.y = -open * 0.45; halves[1].rotation.y = open * 0.45;
    scope.rotation.x = 0; scope.rotation.z = -lerp(1.5, 0.75, prog(t, T0(13) + 1.7, 1.0, ease.out));
    scope.position.y = lerp(-1.5, 1.0, prog(t, T0(13) + 1.5, 1.0, ease.out));
    domeG.rotation.y = t >= T0(16) ? (t - T0(16)) * 0.35 : 0;
    if (t >= T0(16)) scope.rotation.z = -0.75 - Math.sin((t - T0(16)) * 1.2) * 0.15;
    dimRod.visible = inS(t, 13); if (dimRod.visible) setRod(dimRod, V3(-RO - 2.5, 0, 6), V3(-RO - 2.5, Math.max(0.01, H * prog(t, T0(13) + 0.6, 1.6, ease.out)), 6));
    // interior lamp
    const inside = inS(t, 2) || inR(t, 8, 11) || inS(t, 15);
    lamp.intensity = inside ? (inS(t, 15) ? 12 : 22) : 0;

    deckers.forEach((d, k) => { d.p.visible = t >= T0(16); if (!d.p.visible) return; const a = d.a0 + d.v * t; d.p.position.set(Math.cos(a) * d.r, H + Math.abs(Math.sin(t * 6 + k)) * 0.08, -Math.sin(a) * d.r); });
    // Gus: gag S14, final S18
    let gp = null, rotY = 0, flap = false;
    if (inS(t, 14)) {
      const u = t - T0(14);
      const land = prog(t, T0(14), 0.9, ease.out);
      gp = GUS_GAG.clone().add(V3((1 - land) * 4, (1 - land) * 3, (1 - land) * 2)); flap = land < 1; rotY = Math.PI;
      // leans in to the lens, then jerks back when the moon "shrinks"
      const lean = prog(t, T0(14) + 1.0, 0.5) * (1 - prog(t, T0(14) + 2.5, 0.25, ease.back));
      gus.rotation.z = -lean * 0.25 + (u > 2.6 ? Math.sin(u * 14) * 0.05 * Math.max(0, 1 - (u - 2.6)) : 0);
      gp.x -= lean * 0.15;
    } else gus.rotation.z = 0;
    if (t >= T0(18) - 0.01) { gp = GUS_END.clone(); flap = false; rotY = gusFaceRot(t) + Math.sin(t * 1.8) * 0.08; }
    gus.visible = !!gp;
    if (gp) { gus.position.copy(gp); gus.rotation.y = rotY; gus.userData.flap(t, flap); if (t >= T0(18)) { gus.position.y += Math.abs(Math.sin(t * 4.2)) * 0.06; gus.rotation.z = Math.sin(t * 4.2) * 0.06; } }
    if (t >= T0(18) - 0.01) gus.children.forEach(o => { if (o.userData.side) o.rotation.x = 1.3 * o.userData.side; });
    moon.visible = inS(t, 14);
    if (moon.visible) { const k = prog(t, T0(14) + 2.3, 0.6, ease.back); moon.scale.setScalar(lerp(1, 0.22, k)); }
    // flock behind Gus in the final shot
    flock.forEach((p, k) => { p.visible = t >= T0(18); if (!p.visible) return; const u = t - T0(18);
      const a = finalA(t), out = V3(Math.cos(a), 0, -Math.sin(a)), side = V3(Math.sin(a), 0, Math.cos(a));
      p.position.set(0, H + 4.5 + k * 1.3, 0).addScaledVector(out, 1 - k * 2.5).addScaledVector(side, -10 + ((u * (6 + k * 1.5) + k * 6) % 20)); p.position.y += Math.sin(u * 3 + k) * 0.4;
      p.rotation.y = Math.atan2(-side.z, side.x); p.userData.flap(t + k, true); });
  });

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const ARW_TH = 3 * Math.PI * 2 + 0.6, ROY_TH = 5 * Math.PI * 2 + 2.6;
  // inside-the-corridor camera at angle th (moving with increasing th), looking ahead
  const corridor = (th, r = 4.0, dy = 1.7, ahead = 0.8, lr = 4.0, ldy = 1.2) => ({ pos: P(r, th, dy).toArray(), look: P(lr, th + ahead, ldy).toArray() });

  let gusEndRot = 0;
  const GUS_NDC = 0.46;
  const finalU = t => K(clamp((t - T0(18)) / (timing.duration - T0(18))));
  const finalA = t => GA + lerp(-0.6, 0.5, finalU(t));                // camera bearing from Gus (outside the tower)
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.735 * GS;
    const a = finalA(t), d = lerp(5.2, 4.85, finalU(t));
    const back = V3(Math.cos(a), 0, -Math.sin(a));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.3 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  const gusFaceRot = t => { const a = finalA(t); const toCam = V3(Math.cos(a), 0, -Math.sin(a)); const f = toCam.applyAxisAngle(V3(0, 1, 0), 0.75); return Math.atan2(-f.z, f.x); };

  // post: cutaway plane, hall plane, screen-space labels and bubbles
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const BAND_LO = -0.18, BAND_HI = 0.18;
  const bubbleAt = (b, t, t0, t1, wp, cam, frac = 0.07) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam);
    if (z > 1) { b.visible = false; return; }
    const h = frac * 2;
    if (y > BAND_LO - h && y < BAND_HI) y = (y > -0.1) ? BAND_HI + 0.02 : BAND_LO - h - 0.02;
    y = clamp(y, -0.92, 0.9 - h); x = clamp(x, -0.85, 0.45);
    screenPlace(b, cam, x, y, frac, pk(t, t0));
  };
  let cam_ = camera;
  const top = (o, t, t0, t1, frac = 0.08, oy = 0.74) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, 0, oy, frac, pk(t, t0)); };
  const DEBUG = false;
  const cutOn = t => inR(t, 1, 7) || inS(t, 12);
  const post = (t, cam) => {
    cam_ = cam;
    if (cutOn(t)) { const d = V3(cam.position.x, 0, cam.position.z).normalize(); cutPlane.normal.set(-d.x, 0, -d.z); cutPlane.constant = inS(t, 12) ? 0.5 : -0.3; }
    else cutPlane.constant = 1e5;
    hallPlane.constant = inS(t, 12) ? HZ - 2.2 : 1e5;
    bubbleAt(B.up, t, 3.1, T0(1), hookP.position.clone().add(V3(0, 2.0, 0)), cam, 0.075);
    bubbleAt(B.stuck, t, T0(2) + 1.0, T0(3), wk[0].position.clone().add(V3(0, 2.0, 0)), cam, 0.075);
    bubbleAt(B.wob, t, T0(6) + 1.4, T0(7), P(4, 2 * Math.PI * 3.2, 1.0), cam, 0.07);
    top(L.turns, t, wt(/seven/i, 4), T0(5)); top(L.m209, t, wt(/hundred|209/i, 4), T0(5), 0.08, -0.74);
    top(L.core, t, T0(7) + 1.2, T0(8));
    top(L.steep, t, T0(8) + 0.6, T0(9), 0.075, 0.74); top(L.gentle, t, T0(8) + 1.1, T0(9), 0.075, -0.74);
    top(L.bricks, t, T0(10) + 0.8, T0(11)); top(L.lib, t, wt(/library/i, 12), T0(13)); top(L.m35, t, wt(/thirty|35/i, 13), T0(14));
    bubbleAt(B.moon, t, T0(14) + 2.6, T0(15), headTopW(), cam, 0.075);
    top(L.glass, t, wt(/glass/i, 15), T0(16), 0.07); top(L.oldest, t, wt(/oldest/i, 16), T0(17), 0.075);
    top(L.title, t, T0(17) + 0.5, T0(18), 0.09, 0.74); top(L.sub, t, T0(17) + 1.0, T0(18), 0.065, 0.42);
    if (t >= T0(18) + 0.7) { const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam); screenPlace(B.next, cam, hx + 0.1, Math.min(ty - 0.06, -0.31), 0.07, pk(t, T0(18) + 0.7)); }
    else B.next.visible = false;
    lamp.position.copy(cam.position);
    if (DEBUG && t >= T0(18)) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      const [, hy] = toScreen(headTopW(), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% top=${((1 - y1) * 50).toFixed(1)}% headTop=${((1 - hy) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}% x=${((x0 + 1) * 50).toFixed(0)}-${((x1 + 1) * 50).toFixed(0)}%`); }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  // S0 hook: fast low run along the west-side facades, carts and crowds, then swing up to the tower
  dir.follow(0, (t, u) => {
    const tt = t / D(0);
    const z = lerp(150, 16, ease.linear(Math.min(1, tt * 1.05)));
    const swing = ease.inOut(clamp((t - 3.1) / (D(0) - 3.1)));
    const fwd = [-21.5, 3.2, z - 9], tw = [0, 26, 0];
    return { pos: [lerp(-16.8, -15.5, swing), lerp(2.0, 3.0, swing) + Math.sin(t * 3.1) * 0.12, z], look: fwd.map((v, i) => lerp(v, tw[i], swing)) };
  });
  // S1 cutaway orbit as the stair builds; S2 close on the jam
  dir.follow(T0(1), orbitF(0, 0, 0, 30, 25, 8, 22, -0.2, -1.1, 13));
  dir.follow(T0(2), (t, u) => { const k = K(u); const c = stepPos(25); const a = lerp(1.2, 0.4, k) + 25 * Math.PI / 10; return { pos: [Math.cos(a) * 9.5, c.y + lerp(2.6, 1.6, k), -Math.sin(a) * 9.5], look: [c.x * 0.5, c.y + 1.0, c.z * 0.5] }; });
  // S3-S4: stairs collapse, ramp grows, marker races up (one rising orbit)
  dir.follow(T0(3), (t, u) => { const tt = clamp((t - T0(3)) / (T0(5) - T0(3))); const k = K(tt); const a = lerp(-0.3, -3.0, k), r = lerp(27, 22, k), h = lerp(6, 34, k);
    return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, lerp(10, 22, k), 0] }; });
  dir.follow(T0(5), (t, u) => { const th = 2 * Math.PI * 2.0 + 2.3 + (t - T0(5)) * 0.62; const a = th + lerp(-0.55, -0.2, K(u)); const c = P(4, th); return { pos: [Math.cos(a) * 13, c.y + 2.6, -Math.sin(a) * 13], look: [c.x, c.y + 1.2, c.z] }; });
  dir.follow(T0(6), orbitF(0, 0, 0, 17, 15, 10, 16, -1.2, -0.3, 12));
  dir.follow(T0(7), orbitF(0, 0, 0, 25, 19, 26, 19, -2.4, -1.5, 15));
  dir.follow(T0(8), (t, u) => { const tt = clamp((t - T0(8)) / (T0(10) - T0(8))); const th = ARW_TH - 0.9 + tt * 0.9; return corridor(th, 4.3, 1.9, 0.9, 3.0, 0.4); });
  dir.follow(T0(10), (t, u) => { const th = TB - 0.65 + K(u) * 0.55; return { pos: P(4.3, th, 0.7).toArray(), look: P(3.8, th + 0.55, 0.0).toArray() }; });
  dir.follow(T0(11), (t, u) => { const th = ROY_TH + (t - T0(11)) * 0.5 + lerp(1.1, 0.75, K(u)); const c = P(4.0, th, 1.3); const l = P(4.2, ROY_TH + (t - T0(11)) * 0.5, 1.6); return { pos: c.toArray(), look: l.toArray() }; });
  dir.follow(T0(12), lin([34, LIBY + 6, 40], [24, LIBY + 3.5, 30], [8, LIBY + 1, -1], [16, LIBY + 1.5, -1]));
  dir.follow(T0(13), orbitF(0, 0, 0, 56, 46, 30, 36, -1.1, -0.3, 19));
  // S14 gag: from the deck looking out at Gus and the lens, moon behind
  const gagCam = (t, u) => { const k = K(u); return { pos: [lerp(4.4, 2.2, k), H + lerp(3.6, 2.9, k), lerp(2.8, 4.7, k)], look: [-0.3, H + 2.5, 7.0] }; };
  dir.follow(T0(14), gagCam);
  { const c = gagCam(0, 0.5); const p = V3(...c.pos), l = V3(...c.look); const dv = l.clone().sub(p).normalize(); moon.position.copy(p).addScaledVector(dv, 260); moon.position.y += 55; }
  dir.follow(T0(15), (t, u) => { const k = K(u); const a = t * 0.5; return { pos: [0.15, lerp(32.5, 30.5, k), 0.12], look: [Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55] }; });
  dir.follow(T0(16), orbitF(0, H, 0, 19, 15, 7, 4, 2.2, 3.2, 2.5));
  dir.follow(T0(17), lin([-13.5, 4, 62], [-12.5, 3.2, 47], [0, 21, 0], [0, 19, 0], ease.inOut));
  dir.follow(T0(18), finalCam);

  dir.punch([T0(2) + 0.6, wt(/seven/i, 4), wt(/hundred|209/i, 4), T0(6) + 1.4, T0(7) + 1.2, T0(8) + 0.6, T0(10) + 0.8, wt(/library/i, 12), wt(/thirty|35/i, 13), T0(14) + 2.6, wt(/twenty|25/i, 15), wt(/oldest/i, 16), T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [3.1, T0(2) + 1.0, wt(/seven/i, 4), wt(/hundred|209/i, 4), T0(6) + 1.4, T0(7) + 1.2, T0(8) + 0.6, T0(8) + 1.1, T0(10) + 0.8, wt(/library/i, 12), wt(/thirty|35/i, 13), T0(14) + 2.6, wt(/glass/i, 15), wt(/oldest/i, 16), T0(17) + 0.5, T0(18) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(3) + 0.2 + k * 0.15, type: 'thud' });
  sfx.push({ t: T0(7) + 1.7, type: 'thud' }, { t: T0(13) + 1.0, type: 'thud' }, { t: T0(4) + D(4) * 0.95, type: 'ding' }, { t: T0(13) + 2.2, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

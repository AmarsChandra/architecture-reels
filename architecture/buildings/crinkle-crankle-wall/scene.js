// Crinkle crankle wall: a long Suffolk fruit-garden wall with as few bricks as possible. Hook: a thin straight wall
// collapsing like dominoes; tall wall blocks wind + soaks up sun; tease (tarp-covered mystery wall: longer yet fewer
// bricks); naive single-brick straight wall wobbles and topples; double wall + buttresses = twice the bricks; twist: bend
// it into waves; folded-paper analogy; self-bracing in wind; about a fifth longer; half as thick -> fewer bricks; Gus irons
// the wall ("Permanent wave!"); east-west run, south face; sun pockets with fruit trees; name from the 1700s; 100+ in
// Suffolk; Easton, longest in England; golden echo of the opening rush; Gus on the wall top.
// One block per script sentence (T0(i) = sentence start).
import { speckTex, instYXZ, withFollow, placeHud, headPivot, brickTex, boxUV, makeRibbon } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;
  const between = (t, a, b) => t >= a && t < b;

  const SN = { hook: 0, need: 1, tease: 2, naive: 3, topple: 4, fix: 5, twice: 6, twist: 7, paper: 8, brace: 9, longer: 10, half: 11, gag1: 12, gag2: 13, fun: 14, pocket: 15, name: 16, finale: 17, easton: 18, reveal: 19, follow: 20 };

  // ---------------- constants (metres) ----------------
  const H = 2.6, TH = 0.16, LAM = 6, A = LAM / (2 * Math.PI), X0 = -33, X1 = 33, NP = 22, PW = (X1 - X0) / NP;
  const zW = x => A * Math.sin(2 * Math.PI * x / LAM);           // the wave (south bays at x = -1.5 + 6k)
  const TX = 80;                                                  // teaser (tarp) site
  const PX = -48, PZ = 3;                                         // paper site
  const SX = 40, SZ = 3;                                          // brick stacks site
  const EZ = -150, EX0 = 150, EX1 = -150;                         // Easton lane wall
  const GS = 0.42, GS2 = 0.5;
  const GEND = V3(13.5, H, zW(13.5));                             // Gus at the end, on a south crest
  const BAYS = []; for (let x = -25.5; x <= 26; x += LAM) BAYS.push(x);

  // ---------------- materials ----------------
  const brickT = brickTex(7, 0.6);
  const BRICK = 0xc98a6c;
  const planeY = new THREE.Plane(V3(0, -1, 0), 1e4);             // rising wall: keep y <= h
  const panelMat = new THREE.MeshStandardMaterial({ map: brickT, color: BRICK, roughness: 0.95, clippingPlanes: [planeY], emissive: 0xff7a30, emissiveIntensity: 0 });
  const ribMat = new THREE.MeshStandardMaterial({ map: brickT, color: BRICK, roughness: 0.95, side: THREE.DoubleSide });
  const ribMat2 = new THREE.MeshStandardMaterial({ map: brickT, color: 0xbf8466, roughness: 0.95, side: THREE.DoubleSide });
  const thickMat = new THREE.MeshStandardMaterial({ map: brickT, color: 0xb87a60, roughness: 0.95 });

  // ---------------- ground, garden, lane, hills ----------------
  const grassT = speckTex(11, '#93ad68', 2600, 0.085); grassT.repeat.set(500, 500);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 160, 160), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const soilT = speckTex(12, '#a8896a', 2000, 0.09); soilT.repeat.set(110, 3);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(260, 5.5, 52, 1), new THREE.MeshStandardMaterial({ map: soilT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  bed.rotation.x = -Math.PI / 2; bed.position.set(-95, 0.08, 2.0); bed.receiveShadow = true; scene.add(bed);
  const laneT = speckTex(13, '#bba98c', 900, 0.05); laneT.repeat.set(40, 1);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(140, 4, 28, 1), new THREE.MeshStandardMaterial({ map: laneT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.08, -9); lane.receiveShadow = true; scene.add(lane);
  // patchwork fields with hedgerows (wide shots)
  const fieldL = [], hedgeL = [];
  { const r = rng(17), cols = [0x9cb86a, 0xb8c27a, 0x88a85e, 0xc9b87a, 0xa4bf72, 0x7f9f58, 0xd2c48a];
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 6; j++) {
      const cx = i * 60, cz = j * 60 - 20;
      if (Math.abs(cx) < 125 && cz > -95 && cz < 75) continue; if (Math.abs(cz - EZ) < 45) continue;
      fieldL.push({ p: [cx, 0.06, cz], s: [58, 0.1, 58], c: cols[Math.floor(r() * cols.length)] });
      hedgeL.push({ p: [cx, 0.8, cz - 30], s: [60, 1.6, 1.4], c: 0x5d7f45 }, { p: [cx + 30, 0.8, cz], s: [1.4, 1.6, 60], c: 0x5d7f45 });
    } }
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), fieldL, false);
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), hedgeL, false);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x86a06a, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(220 + rH() * 220, 25 + rH() * 35, 150 + rH() * 100); const a = n / 18 * Math.PI * 2; m.position.set(Math.cos(a) * (700 + rH() * 200), -10, Math.sin(a) * (700 + rH() * 200)); scene.add(m); }
  const occT = [];                                                // tree trunks / crowns: [x, z, r, h]
  const rTr = rng(5);
  for (let n = 0; n < 60; n++) { const a = rTr() * Math.PI * 2, r = 110 + rTr() * 90; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 2.4 + rTr() * 1.5); }
  // grass tufts and flower bushes (close-up detail)
  { const r = rng(71), L = [];
    for (let n = 0; n < 10500; n++) { const hk = n >= 5000, x = hk ? -220 + r() * 175 : -48 + r() * 98, z = hk ? 3.0 + r() * 6 : -12 + r() * 21; if (x > X0 - 1 && x < X1 + 1 && z > -1.2 && z < 3.0) continue; if (Math.abs(x - PX) < 3.6 && z > PZ - 1.4 && z < PZ + 3.6) continue; L.push({ p: [x, 0.1, z], s: [0.6 + r() * 0.8, 0.5 + r() * 1.0, 0.6 + r() * 0.8], ry: r() * 3, c: [0x7d9e52, 0x8fb05e, 0x6f9248, 0xa3bd6a][n % 4] }); }
    for (let n = 0; n < 2600; n++) { const x = EX1 + r() * (EX0 - EX1), z = EZ + 0.6 + r() * 8; L.push({ p: [x, 0.12, z], s: [0.6 + r() * 0.8, 0.5 + r() * 1.0, 0.6 + r() * 0.8], ry: r() * 3, c: [0x7d9e52, 0x8fb05e, 0x6f9248][n % 3] }); }
    instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), L, false, new THREE.ConeGeometry(0.1, 0.25, 4));
    const B = [], F = [];
    for (let x = -220; x < X1; x += 1.1 + r() * 0.5) { if (x > -56 && x < -40) continue; const z = 4.6 + r() * 0.5, s = 0.35 + r() * 0.2; B.push({ p: [x, s * 0.7, z], s: [s, s * 0.8, s], c: r() > 0.5 ? 0x6a9a4a : 0x5f8f44 });
      for (let k = 0; k < 5; k++) F.push({ p: [x + (r() - 0.5) * s * 1.4, s * (0.9 + r() * 0.6), z + (r() - 0.5) * s * 1.4], s: [0.09, 0.09, 0.09], c: [0xe86a9a, 0xf2e45a, 0xffffff, 0xb07ad8][k % 4] }); }
    instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), B, true, new THREE.IcosahedronGeometry(1, 0));
    instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 0.8 }), F, false, new THREE.IcosahedronGeometry(1, 0)); }
  // tall dark poplars lining the hook run (close, high-contrast parallax)
  { const r = rng(83), P = [], Tk = [];
    for (let x = -36; x > -222; x -= 3.2 + r() * 1.2) { if (x > -64 && x < -32) continue; const h = 4.2 + r() * 1.6, z = 6.9 + r() * 0.5;
      P.push({ p: [x, 1.3 + h / 2, z], s: [1.05 + r() * 0.3, h / 2, 1.05 + r() * 0.3], ry: r() * 3, c: [0x3c6630, 0x4f7f3a, 0x35592b, 0x5e8e44][P.length % 4] });
      Tk.push({ p: [x, 0.8, z], s: [0.22, 1.6, 0.22], c: 0x5a4030 }); occT.push([x, z, 1.3, h + 1.5]); }
    instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), P, true, new THREE.IcosahedronGeometry(1, 0));
    instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), Tk, true); }
  // orchard south of the wall
  const orchard = [];
  for (const z of [9, 13, 17, 21]) for (let x = (z === 9 ? -216 : -28); x <= 28; x += 4) { if (x > -60 && x < -36) continue; const s = 0.75 + rTr() * 0.2, tr = kit.tree(scene, [x + (z % 2) * 1.2, 0, z], s); orchard.push(tr); occT.push([x + (z % 2) * 1.2, z, 1.4 * s, 4 * s]); }
  // cottages north of the lane
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xa8664e, roughness: 0.9, flatShading: true });
  const cottage = (parent, x, z, w = 7, d = 5, h = 3.4, c = 0xf1e6d2, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    kit.box(g, [w, h, d], c, [0, 0, 0]);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.4, 3), roofMat); r.rotation.z = Math.PI / 2; r.rotation.x = Math.PI / 6; r.scale.set(1, 1, 0.55); r.position.y = h + d * 0.17; r.castShadow = true; g.add(r);
    kit.box(g, [0.9, 1.6, 0.1], 0x5a4632, [w * 0.15, 0, d / 2 + 0.03]);
    for (const s of [-1, 1]) kit.box(g, [0.8, 0.8, 0.1], 0xcfe2ee, [s * w * 0.3, 1.5, d / 2 + 0.03]);
    kit.box(g, [0.6, 1.4, 0.6], 0xb07050, [-w * 0.35, h + 0.6, 0]);
    return g;
  };
  for (let x = -30; x <= 30; x += 11) cottage(scene, x, -17, 7, 5, 3.4, [0xf1e6d2, 0xe8d8bc, 0xf4ecdc][(x + 30) / 11 % 3 | 0], Math.PI);

  // ---------------- naive straight wall (panels that can topple toward +z) ----------------
  const panels = [];
  for (let p = 0; p < NP; p++) {
    const xc = X0 + PW * (p + 0.5);
    const piv = new THREE.Group(); piv.position.set(xc, 0, TH / 2); scene.add(piv);
    const geo = boxUV(new THREE.BoxGeometry(PW, H, TH), 1.8, [xc, H / 2, 0]);
    const m = new THREE.Mesh(geo, panelMat); m.position.set(0, H / 2, -TH / 2); m.castShadow = m.receiveShadow = true; piv.add(m);
    panels.push({ piv, xc, p });
  }
  // extra panels west of the main wall, only for the hook rush (S0)
  const HX0 = -218, hookPanels = [];
  for (let xc = X0 - PW / 2; xc > HX0; xc -= PW) {
    const piv = new THREE.Group(); piv.position.set(xc, 0, TH / 2); scene.add(piv);
    const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(PW, H, TH), 1.8, [xc, H / 2, 0]), panelMat); m.position.set(0, H / 2, -TH / 2); m.castShadow = m.receiveShadow = true; piv.add(m);
    hookPanels.push({ piv, xc });
  }
  const allP = panels.concat(hookPanels), NA = allP.length;
  // top course of bricks popping in (S3), rides with its panel
  const NCB = 120, CBL = PW * NP / NCB;
  const courseIM = new THREE.InstancedMesh(new THREE.BoxGeometry(CBL * 0.93, 0.075, TH), new THREE.MeshStandardMaterial({ color: 0xcf9070, roughness: 0.95 }), NCB);
  courseIM.castShadow = true; courseIM.frustumCulled = false; scene.add(courseIM);
  // double wall + buttresses (S5-S7)
  const thick = new THREE.Group(); scene.add(thick);
  const backLayer = new THREE.Mesh(boxUV(new THREE.BoxGeometry(X1 - X0, H, TH), 1.8, [0, H / 2, -TH]), thickMat); backLayer.position.set(0, H / 2, -TH); backLayer.castShadow = backLayer.receiveShadow = true; thick.add(backLayer);
  const butts = [];
  for (let x = X0 + PW; x < X1 - 0.1; x += PW) { const g = new THREE.Group(); g.position.set(x, 0, -1.5 * TH - 0.35); thick.add(g);
    const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(0.55, H * 0.85, 0.7).translate(0, H * 0.425, 0), 1.8, [x, 0, 0]), thickMat); m.castShadow = m.receiveShadow = true; g.add(m); butts.push(g); }

  // ---------------- the serpentine wall (ribbon, morphs from straight to wavy) ----------------
  const NR = 660;
  const rib = makeRibbon(ribMat, NR, 1.8); scene.add(rib);
  const coping = makeRibbon(new THREE.MeshStandardMaterial({ color: 0xb06e55, roughness: 0.9, side: THREE.DoubleSide }), NR, 1.8); scene.add(coping);
  let morphK = -1, ribArc = 0;
  const wavePath = m => u => { const x = lerp(X0, X1, u), loc = clamp((m * (X1 - X0 + 10) - (X1 - x)) / 10); return [x, zW(x) * ease.smooth(loc)]; };
  const setMorph = m => { if (Math.abs(m - morphK) < 1e-4) return; morphK = m; ribArc = rib.userData.update(wavePath(m), TH, H); coping.userData.update(wavePath(m), TH + 0.06, 0.06, H); };
  setMorph(0);
  const zNow = x => { const loc = clamp((morphK * (X1 - X0 + 10) - (X1 - x)) / 10); return zW(x) * ease.smooth(loc); };
  // length trace on the wall top (S9-S10) and comparison strips on the ground
  const traceMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a });
  const trace = makeRibbon(traceMat, 200, 1); scene.add(trace);
  const LX0 = -6, LX1 = 6, ratio = (() => { let s = 0; const n = 2000; for (let i = 0; i < n; i++) { const a = lerp(LX0, LX1, i / n), b = lerp(LX0, LX1, (i + 1) / n); s += Math.hypot(b - a, zW(b) - zW(a)); } return s / (LX1 - LX0); })();
  const stripY = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.32), new THREE.MeshBasicMaterial({ color: 0xffd34a })); scene.add(stripY);
  const stripR = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.32), traceMat); scene.add(stripR);
  // pocket trees (S15+), glow discs, fruit
  const pocketTrees = [], fruitL = [], glowM = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0, depthWrite: false });
  const rF = rng(33);
  BAYS.forEach((x, k) => {
    const g = new THREE.Group(); g.position.set(x, 0, -A + 1.35); scene.add(g);
    const tr = kit.tree(g, [0, 0, 0], 0.62);
    const fr = []; for (let n = 0; n < 9; n++) { const a = rF() * Math.PI * 2, e = (rF() - 0.2) * 1.0; const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9bc24a, roughness: 0.6 })); f.position.set(Math.cos(a) * 0.82 * Math.cos(e), 1.5 + Math.sin(e) * 0.75, Math.sin(a) * 0.82 * Math.cos(e) + 0.15); g.add(f); fr.push(f); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), glowM); disc.rotation.x = -Math.PI / 2; disc.position.set(0, 0.13, -0.3); g.add(disc);
    pocketTrees.push({ g, fr, k, x });
  });

  // ---------------- teaser: a tarp-covered mystery wall ----------------
  const tease = new THREE.Group(); scene.add(tease);
  const tarpMat = new THREE.MeshStandardMaterial({ map: speckTex(21, '#c4ae86', 900, 0.08, 128), roughness: 1, side: THREE.DoubleSide, flatShading: true });
  const tarp = makeRibbon(tarpMat, 120, 2); tease.add(tarp);
  const tarpSkirt = makeRibbon(tarpMat, 120, 2); tease.add(tarpSkirt);
  const tapeT = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd34a })); tease.add(tapeT);
  const tStack = new THREE.Mesh(boxUV(new THREE.BoxGeometry(1.6, 1, 1.2).translate(0, 0.5, 0), 1.2), new THREE.MeshStandardMaterial({ map: brickT, color: BRICK, roughness: 0.95 })); tStack.position.set(TX + 11.8, 0, 3.2); tStack.castShadow = true; tease.add(tStack);
  const tPerson = kit.person(tease, [TX + 10.2, 0, 4.6]); tPerson.children[0].material = kit.mat(0x4f6f8f);
  const tPal = kit.box(tease, [1.8, 0.15, 1.4], 0x8a6a48, [TX + 11.8, 0, 3.2]);

  // ---------------- brick stacks with a person for scale (S6, S11) ----------------
  const stacks = new THREE.Group(); scene.add(stacks);
  const stackA = new THREE.Mesh(boxUV(new THREE.BoxGeometry(1.6, 1, 1.4).translate(0, 0.5, 0), 1.2), new THREE.MeshStandardMaterial({ map: brickT, color: 0xa87058, roughness: 0.95 }));
  const stackB = new THREE.Mesh(boxUV(new THREE.BoxGeometry(1.6, 1, 1.4).translate(0, 0.5, 0), 1.2), new THREE.MeshStandardMaterial({ map: brickT, color: 0xd99a74, roughness: 0.95 }));
  stackA.position.set(SX - 1.3, 0.15, SZ); stackB.position.set(SX + 1.3, 0.15, SZ); stackA.castShadow = stackB.castShadow = true; stacks.add(stackA, stackB);
  kit.box(stacks, [1.8, 0.15, 1.6], 0x8a6a48, [SX - 1.3, 0, SZ]); const palB = kit.box(stacks, [1.8, 0.15, 1.6], 0x8a6a48, [SX + 1.3, 0, SZ]);
  const sPerson = kit.person(stacks, [SX, 0, SZ + 0.9]); sPerson.children[0].material = kit.mat(0x8a5a4a);
  // tag boards on the stacks: double wall (grey) vs wave (warm)
  const tagA = kit.box(stacks, [0.9, 0.5, 0.05], 0x6a7480, [SX - 1.3, 0, SZ + 0.75]);
  const tagB = kit.box(stacks, [0.9, 0.5, 0.05], 0xe8a040, [SX + 1.3, 0, SZ + 0.75]);
  // mini wave icon on tag B, two bars on tag A
  for (let k = 0; k < 2; k++) kit.box(tagA, [0.7, 0.08, 0.04], 0xffffff, [0, -0.12 + k * 0.16, 0.03]);
  for (let k = 0; k < 4; k++) { const b = kit.box(tagB, [0.2, 0.07, 0.04], 0xffffff, [-0.24 + k * 0.16, -0.03, 0.03]); b.rotation.z = (k % 2 ? -1 : 1) * 0.6; }

  // ---------------- giant paper (S8) ----------------
  const paperPiv = new THREE.Group(); paperPiv.position.set(PX, 0, PZ); scene.add(paperPiv);
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const paper = makeRibbon(paperMat, 48, 5); paperPiv.add(paper);
  const PL = 5.0, PH = 3.0, NPF = 8;
  const paperPath = phi => u => { const w = PL / NPF, s = u * NPF, k = Math.min(NPF - 1, Math.floor(s)), f = s - k; const xk = -PL / 2 * Math.cos(phi) + k * w * Math.cos(phi), zk = (k % 2 ? 1 : -1) * w * Math.sin(phi) / 2, zk1 = -zk; return [xk + f * w * Math.cos(phi), lerp(zk, zk1, f)]; };
  let paperPhi = -1;
  const setPaper = phi => { if (Math.abs(phi - paperPhi) < 1e-4) return; paperPhi = phi; paper.userData.update(paperPath(phi), 0.025, PH); };
  setPaper(0);
  const table = kit.box(scene, [6.4, 0.08, 4.2], 0x9a7a58, [PX, 0, PZ + 1.2]);

  // ---------------- Suffolk: a hundred walls pop up with pins (S17) ----------------
  const mini = makeRibbon(ribMat2, 60, 1.8);
  mini.userData.update(u => { const x = lerp(-15, 15, u); return [x, zW(x) * 1.3]; }, 1.0, 3.2);
  const NW = 104, miniIM = new THREE.InstancedMesh(mini.geometry, ribMat2, NW); miniIM.frustumCulled = false; miniIM.castShadow = true; scene.add(miniIM);
  const pinIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xff4a3a, roughness: 0.5, emissive: 0x801a10, emissiveIntensity: 0.4 }), NW); pinIM.frustumCulled = false; scene.add(pinIM);
  const stickIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff }), NW); stickIM.frustumCulled = false; scene.add(stickIM);
  const minis = []; { const r = rng(44); while (minis.length < NW) { const x = (r() - 0.5) * 760, z = -40 - r() * 420; if (Math.abs(z - EZ) < 30 && Math.abs(x) < 160) continue; minis.push({ x, z, ry: r() * Math.PI, d: r() }); } }
  minis.sort((a, b) => a.d - b.d);

  // ---------------- Easton: a very long wave by a village lane (S18) ----------------
  const easton = new THREE.Group(); scene.add(easton);
  const eRib = makeRibbon(ribMat, 1400, 1.8); easton.add(eRib);
  const eCop = makeRibbon(new THREE.MeshStandardMaterial({ color: 0xb06e55, roughness: 0.9, side: THREE.DoubleSide }), 1400, 1.8); easton.add(eCop);
  const eLane = new THREE.Mesh(new THREE.PlaneGeometry(320, 5, 64, 1), new THREE.MeshStandardMaterial({ map: laneT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); eLane.rotation.x = -Math.PI / 2; eLane.position.set(0, 0.15, EZ - 4.5); easton.add(eLane);
  const eGrass = new THREE.Mesh(new THREE.PlaneGeometry(320, 26, 64, 4), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); eGrass.rotation.x = -Math.PI / 2; eGrass.position.set(0, 0.08, EZ + 3); easton.add(eGrass);
  for (let x = -140; x <= 140; x += 13) cottage(easton, x + (Math.abs(x) % 3), EZ - 12, 7, 5, 3.4, [0xf1e6d2, 0xe8d8bc, 0xf6efe2, 0xeadcc4][Math.abs(x / 13 | 0) % 4], Math.PI);
  for (let x = -145; x <= 145; x += 9) kit.tree(easton, [x, 0, EZ + 15 + (Math.abs(x) % 4)], 1.0 + (Math.abs(x) % 5) * 0.08);
  const eFolk = []; for (let n = 0; n < 6; n++) { const p = kit.person(easton, [0, 0, EZ - 4.5]); p.children[0].material = kit.mat([0x8a5a4a, 0x4f6f8f, 0x6f8a5a][n % 3]); eFolk.push(p); }
  let eLen = -1;
  const setEaston = k => { if (Math.abs(k - eLen) < 1e-4) return; eLen = k; const xe = lerp(EX0, EX1, Math.max(0.01, k)); const pth = u => { const x = lerp(EX0, xe, u); return [x, EZ + zW(x)]; }; eRib.userData.update(pth, TH, H); eCop.userData.update(pth, TH + 0.06, 0.06, H); };
  setEaston(1);

  // ---------------- people, dog, cart in the lane ----------------
  const walker = kit.person(scene, [0, 0, -9]); walker.children[0].material = kit.mat(0x5a6a8a);
  const dog = new THREE.Group(); scene.add(dog); kit.box(dog, [0.6, 0.28, 0.22], 0x7a5a3a, [0, 0.22, 0]); kit.box(dog, [0.22, 0.22, 0.2], 0x7a5a3a, [0.36, 0.42, 0]);
  const dogLegs = []; for (const [dx, dz] of [[0.22, 0.08], [0.22, -0.08], [-0.22, 0.08], [-0.22, -0.08]]) { const l = kit.box(dog, [0.06, 0.24, 0.06], 0x6a4a2a, [dx, 0, dz]); dogLegs.push(l); }
  const gardener = kit.person(scene, [-6, 0, 6.5]); gardener.children[0].material = kit.mat(0x6f8a5a);
  const barrow = new THREE.Group(); scene.add(barrow); kit.box(barrow, [1.0, 0.35, 0.6], 0x5f7f9a, [0, 0.35, 0]); { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), kit.mat(0x333333)); w.rotation.x = Math.PI / 2; w.position.set(0.6, 0.22, 0); barrow.add(w); } kit.box(barrow, [0.8, 0.05, 0.05], 0x8a6a48, [-0.8, 0.55, 0.22]); kit.box(barrow, [0.8, 0.05, 0.05], 0x8a6a48, [-0.8, 0.55, -0.22]);

  // ---------------- sun disc (S14) ----------------
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false })); scene.add(sunDisc);
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(15, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.35, fog: false, depthWrite: false })); scene.add(sunHalo);

  // ---------------- particles ----------------
  const _o = new THREE.Object3D();
  const mkIM = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; scene.add(m); return m; };
  const NWS = 90, windIM = mkIM(new THREE.BoxGeometry(0.05, 0.05, 1.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), NWS);
  const rWs = rng(12), windP = []; for (let n = 0; n < NWS; n++) windP.push({ a: rWs(), b: rWs(), ph: rWs(), v: 0.8 + rWs() * 0.4 });
  const NFB = 96 * 4, flyIM = mkIM(new THREE.BoxGeometry(0.23, 0.075, 0.11), new THREE.MeshStandardMaterial({ color: 0xc9805e, roughness: 0.95 }), NFB);
  const rFb = rng(14), flyP = []; for (let n = 0; n < NFB; n++) flyP.push({ p: n % 96, a: rFb(), b: rFb(), c: rFb(), d: rFb() });
  const NDU = 96 * 2, dustIM = mkIM(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xd9c8aa, transparent: true, opacity: 0.45, depthWrite: false }), NDU);
  const NSTM = 50, steamIM = mkIM(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), NSTM);
  const rSt = rng(9), steamP = []; for (let n = 0; n < NSTM; n++) steamP.push({ a: rSt(), b: rSt(), ph: rSt(), v: 0.7 + rSt() * 0.6 });

  // ---------------- Gus + the iron ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const legsG = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
  const iron = new THREE.Group(); scene.add(iron);
  { const sh = new THREE.Shape(); sh.moveTo(-0.22, -0.11); sh.lineTo(0.12, -0.11); sh.quadraticCurveTo(0.26, -0.06, 0.3, 0); sh.quadraticCurveTo(0.26, 0.06, 0.12, 0.11); sh.lineTo(-0.22, 0.11); sh.lineTo(-0.22, -0.11);
    const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.04, 0), kit.mat(0xd8dde2, { metalness: 0.4, roughness: 0.3 })); iron.add(plate);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.14, 0), kit.mat(0x3aa0c8)); body.scale.set(0.92, 1, 0.9); iron.add(body);
    kit.box(iron, [0.06, 0.12, 0.05], 0x2a2a2a, [-0.12, 0.14, 0]); kit.box(iron, [0.06, 0.12, 0.05], 0x2a2a2a, [0.1, 0.14, 0]); kit.box(iron, [0.3, 0.05, 0.06], 0x2a2a2a, [-0.01, 0.26, 0]);
    iron.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  iron.visible = false;

  // ---------------- word times ----------------
  const wn = {
    shelter: wAt(/^shelter/i, 0, 2.4), few: wAt(/^few/i, 0, T1(0) - 1.4),
    winds: wAt(/^winds/i, 1, T0(1) + 1.6), sun: wAt(/^sun/i, 1, T1(1) - 0.5),
    longer2: wAt(/^longer/i, 2, T0(2) + 1.6), fewer2: wAt(/^fewer/i, 2, T1(2) - 0.9),
    single: wAt(/^single/i, 3, T1(3) - 1.2),
    wobbles: wAt(/^wobble/i, 4, T0(4) + 1.6), over: wAt(/^over/i, 4, T1(4) - 0.7),
    two5: wAt(/^(two|2)$/i, 5, T0(5) + 1.0), butt: wAt(/^buttress/i, 5, T1(5) - 0.9),
    twice: wAt(/^twice/i, 6, T0(6) + 1.2), money: wAt(/^money/i, 6, T1(6) - 0.4),
    thick7: wAt(/^thick/i, 7, T0(7) + 1.9), bend: wAt(/^bend/i, 7, T1(7) - 1.2), waves: wAt(/^waves/i, 7, T1(7) - 0.6),
    back8: wAt(/^back/i, 8, T0(8) + 1.0), stands8: wAt(/^stands/i, 8, T1(8) - 1.2),
    braces: wAt(/^braces/i, 9, T0(9) + 0.6), butt9: wAt(/^buttress/i, 9, T1(9) - 0.9),
    straight10: wAt(/^straight/i, 10, T0(10) + 1.5), fifth: wAt(/^fifth/i, 10, T1(10) - 0.8),
    half: wAt(/^half/i, 11, T0(11) + 0.8), fewer: wAt(/^fewer/i, 11, T1(11) - 1.2),
    crumpled: wAt(/^crumpled/i, 12, T0(12) + 2.0), iron: wAt(/^iron/i, 12, T1(12) - 0.4),
    presses: wAt(/^presses/i, 13, T0(13) + 0.3), steam: wAt(/^steam/i, 13, T0(13) + 1.1), stays: wAt(/^stays/i, 13, T1(13) - 1.4), wavy: wAt(/^wavy/i, 13, T1(13) - 0.4),
    east: wAt(/^east/i, 14, T0(14) + 1.8), sun14: wAt(/^sun/i, 14, T1(14) - 0.4),
    pocket: wAt(/^pocket/i, 15, T0(15) + 1.8), ripen: wAt(/^ripen/i, 15, T1(15) - 0.5),
    crinkle: wAt(/^crinkle/i, 16, T0(16) + 0.9), eighteenth: wAt(/^eighteenth|^18/i, 16, T1(16) - 1.2),
    hundred: wAt(/^(hundred|100)/i, 17, T0(17) + 3.0), twice17: wAt(/^twice/i, 17, T1(17) - 1.8),
    easton: wAt(/^easton/i, 18, T0(18) + 0.7), longest: wAt(/^longest/i, 18, T1(18) - 1.4),
  };

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('SHELTER THE FRUIT', GRN), 0.35, T0(1), 0, YA, 0.12);
  Hh(lbl('FEWEST BRICKS', YEL), wn.few - 0.1, T0(1), 0, YB, 0.11);
  Hh(lbl('BLOCK THE WIND', BLU), wn.winds - 0.2, T0(2), 0, YA, 0.12);
  Hh(lbl('SOAK UP SUN', ORG), wn.sun - 0.2, T0(2), 0, YB, 0.12);
  Hh(lbl('LONGER...', WRM), wn.longer2 - 0.1, T0(3), 0, YA, 0.13);
  Hh(lbl('...YET FEWER BRICKS?', YEL), wn.fewer2 - 0.1, T0(3), 0, YB, 0.11);
  Hh(lbl('1 BRICK THICK', WRM), wn.single - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('WOBBLE...', ORG), wn.wobbles - 0.1, wn.over - 0.1, 0, YA, 0.13);
  Hh(lbl('TOPPLES!', ORG), wn.over - 0.05, T0(5), 0, YA, 0.14);
  Hh(lbl('2 BRICKS THICK', WRM), wn.two5 - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('+ BUTTRESSES', ORG), wn.butt - 0.1, T0(6), 0, YB, 0.11);
  Hh(lbl('≈ 2× THE BRICKS', YEL), wn.twice - 0.1, T0(7), 0, YA, 0.13);
  Hh(lbl('BEND IT INTO WAVES', GRN), wn.bend - 0.1, T0(8), 0, YA, 0.11);
  Hh(lbl('LIKE FOLDED PAPER', WRM), wn.back8 + 0.2, T0(9), 0, YA, 0.12);
  Hh(lbl('SELF-BRACING', GRN), wn.braces - 0.1, T0(10), 0, YA, 0.13);
  Hh(lbl('NO BUTTRESSES', WRM), wn.butt9 - 0.1, T0(10), 0, YB, 0.11);
  Hh(lbl('≈ 1/5 LONGER', YEL), wn.fifth - 0.1, T0(11), 0, YA, 0.14);
  Hh(lbl('HALF AS THICK', WRM), wn.half - 0.1, T0(12), 0, YA, 0.12);
  Hh(lbl('FEWER BRICKS', GRN), wn.fewer - 0.1, T0(12), 0, YB, 0.13);
  Hh(kit.bubble(scene, 'Permanent wave!', [0, 0, 0], 1), wn.wavy - 0.05, T0(14), -0.25, 0.7, 0.1);
  Hh(lbl('EAST TO WEST', WRM), wn.east - 0.1, T0(15), 0, YA, 0.12);
  Hh(lbl('SOUTH FACE IN SUN', YEL), wn.sun14 - 0.2, T0(15), 0, YB, 0.11);
  Hh(lbl('SUN POCKETS', ORG), wn.pocket - 0.1, T0(16), 0, YA, 0.13);
  Hh(lbl('FRUIT RIPENS', GRN), wn.ripen - 0.2, T0(16), 0, YB, 0.12);
  Hh(lbl('CRINKLE CRANKLE', WRM), wn.crinkle - 0.1, T0(17), 0, YA, 0.12);
  Hh(lbl('NAME FROM THE 1700s', YEL), wn.eighteenth - 0.1, T0(17), 0, YB, 0.11);
  Hh(lbl('100+ IN SUFFOLK', YEL), wn.hundred - 0.1, T0(18), 0, YA, 0.13);
  Hh(lbl('2× THE REST OF THE COUNTRY', WRM), wn.twice17 - 0.1, T0(18), 0, YB, 0.1);
  Hh(lbl('EASTON, SUFFOLK', WRM), wn.easton - 0.1, T0(19), 0, YA, 0.12);
  Hh(lbl('LONGEST IN ENGLAND', YEL), wn.longest - 0.1, T0(19), 0, YB, 0.12);
  Hh(lbl('CRINKLE CRANKLE WALL'), T0(19) + 0.3, END + 1, 0, 1.3, 0.085);
  Hh(lbl('Serpentine fruit wall · Suffolk', WRM), T0(19) + 0.8, T0(20), 0, 0.88, 0.065);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(20) + 0.6, END + 1, 0.5, -0.42, 0.1);

  // ---------------- timeline helpers ----------------
  const focusSun = (x, y, z, o = [90, 160, 120]) => { sun.target.position.set(x, y, z); sun.position.set(x + o[0], y + o[1], z + o[2]); sun.target.updateMatrixWorld(); };
  const FALL = 0.75;
  const HV = 32, hookCam = t => -24 - HV * t, hookStartX = xc => (-24 - 26 - xc) / HV, hookStart = p => hookStartX(panels[p].xc);
  const fallStartQ = q => q >= NA ? 1e9 : (curT < T0(SN.need) ? hookStartX(allP[q].xc) : (q < NP ? topStart(q) : 1e9));
  function topStart(p) { return wn.over - 0.25 + p * 0.075; }
  const fallAng = (t, st) => { const u = (t - st) / FALL; if (u <= 0) return 0; if (u < 1) return Math.PI / 2 * ease.in(u); const b = t - st - FALL; return Math.PI / 2 - 0.12 * Math.abs(Math.sin(b * 14)) * Math.exp(-b * 6); };
  const panelAng = (p, t) => {
    if (t < T0(SN.need)) return fallAng(t, hookStart(p));
    if (t < T0(SN.topple)) return 0;
    if (t < T0(SN.fix)) { const wob = 0.07 * Math.sin(t * 9 + p * 0.45) * prog(t, wn.wobbles - 0.4, 0.6); return t < topStart(p) ? wob : fallAng(t, topStart(p)) + wob * (1 - prog(t, topStart(p), 0.3)); }
    return 0;
  };
  const impactT = p => (s => s + FALL)(currentFallStart(p));
  let curT = 0;
  const currentFallStart = p => (curT < T0(SN.need) ? hookStart(p) : topStart(p));
  const panelsOn = t => t < T0(SN.twist);
  const riseK = t => prog(t, T0(SN.need) - 0.05, 1.5, ease.out);
  const courseK = (t, i) => prog(t, T0(SN.naive) + 0.3 + (NCB - 1 - i) * 0.02, 0.3, ease.out);
  const thickOn = t => between(t, T0(SN.fix), T0(SN.paper));
  const backK = t => t < T0(SN.twist) ? prog(t, T0(SN.fix) + 0.1, 0.7, ease.out) : 1 - prog(t, wn.thick7 - 0.6, 0.5, ease.in);
  const buttK = (t, k) => t < T0(SN.twist) ? prog(t, wn.butt - 0.3 + k * 0.04, 0.35, ease.back) : 1 - prog(t, wn.thick7 - 0.7 + k * 0.02, 0.4, ease.in);
  const waveK = t => t < T0(SN.twist) ? 0 : prog(t, wn.bend - 0.15, Math.max(1.2, T1(SN.twist) - wn.bend + 0.1), ease.inOut);
  const treeK = (t, k) => t < T0(SN.pocket) ? 0 : prog(t, wn.pocket - 0.8 + k * 0.12, 0.45, ease.back);
  const ripeK = t => t < T0(SN.pocket) ? 0 : prog(t, wn.ripen - 0.9, 1.6, ease.inOut);
  const pocketsOn = t => t >= T0(SN.pocket);
  const ribOn = t => (t >= T0(SN.twist) && t < T0(SN.easton)) || t >= T0(SN.reveal);
  const sunSweep = t => between(t, T0(SN.fun), T0(SN.pocket)) ? prog(t, T0(SN.fun) + 0.2, T1(SN.fun) - T0(SN.fun), ease.inOut) : (t >= T0(SN.pocket) && t < T0(SN.name) ? 1 : -1);

  // ---------------- per-frame update ----------------
  const cBrown = new THREE.Color(BRICK), cOld = new THREE.Color(0x9a6a56), cUnripe = new THREE.Color(0x9bc24a), cRipe = new THREE.Color(0xff6a2a), cRipe2 = new THREE.Color(0xffb02a);
  on(t => {
    curT = t;
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 260; scene.fog.far = t >= T0(SN.finale) && t < T0(SN.reveal) ? 1500 : 1000;
    const sw = sunSweep(t);
    if (sw >= 0) { const az = lerp(0.0, 1.25, sw), el = lerp(0.12, 0.75, sw); focusSun(0, 0, 0, [220 * Math.cos(el) * Math.cos(az), 220 * Math.sin(el), 220 * Math.cos(el) * Math.sin(az)]); }
    else if (t >= T0(SN.finale) && t < T0(SN.reveal)) focusSun(0, 0, -120, [90, 200, 160]);
    else if (t >= T0(SN.reveal)) focusSun(2, 0, 0, [140, 70, 90]);
    else if (between(t, T0(SN.tease), T0(SN.naive))) focusSun(TX, 0, 0);
    else if (between(t, T0(SN.paper), T0(SN.brace))) focusSun(PX, 0, PZ);
    else focusSun(0, 0, 0);
    sunDisc.visible = sunHalo.visible = sw >= 0 && t < T0(SN.pocket);
    if (sunDisc.visible) { const p = V3(sun.position.x - sun.target.position.x, sun.position.y - sun.target.position.y, sun.position.z - sun.target.position.z).normalize().multiplyScalar(260); sunDisc.position.copy(p); sunHalo.position.copy(p); hemi.intensity = lerp(1.15, 1.5, sw); sun.intensity = lerp(1.6, 2.6, sw); }
    else if (t < T0(SN.reveal)) { hemi.intensity = 1.5; sun.intensity = 2.6; } else sun.intensity = 2.6;

    // ---- straight panels ----
    const pOn = panelsOn(t);
    panels.forEach(o => { o.piv.visible = pOn; o.piv.rotation.x = panelAng(o.p, t); });
    hookPanels.forEach(o => { o.piv.visible = t < T0(SN.need); o.piv.rotation.x = fallAng(t, hookStartX(o.xc)); });
    planeY.constant = between(t, T0(SN.need), T0(SN.tease)) ? lerp(0.0, H + 0.1, riseK(t)) : 1e4;
    panelMat.emissiveIntensity = between(t, T0(SN.need), T0(SN.tease)) ? 0.32 * prog(t, wn.sun - 0.5, 0.8) : 0;
    // top course
    const cOn = pOn && t >= T0(SN.naive);
    courseIM.visible = cOn;
    if (cOn) { for (let i = 0; i < NCB; i++) { const x = X0 + CBL * (i + 0.5), p = Math.min(NP - 1, Math.floor((x - X0) / PW)), k = courseK(t, i); const th = panelAng(p, t);
        const ly = H + 0.0375 + (1 - k) * 1.4, lz = -TH / 2; _o.position.set(x, ly * Math.cos(th) - lz * Math.sin(th), TH / 2 + ly * Math.sin(th) + lz * Math.cos(th)); _o.rotation.set(th + (1 - k) * 1.2, 0, 0); _o.scale.setScalar(Math.max(0.01, k > 0 ? 1 : 0)); _o.updateMatrix(); courseIM.setMatrixAt(i, _o.matrix); }
      courseIM.instanceMatrix.needsUpdate = true; }
    // double wall + buttresses
    thick.visible = thickOn(t);
    if (thick.visible) { const bk = backK(t); backLayer.position.set(0, H / 2, -TH - (1 - bk) * 4); backLayer.visible = bk > 0.01; butts.forEach((g, k) => { const s = buttK(t, k); g.visible = s > 0.01; g.scale.set(1, Math.max(0.01, s), 1); }); }

    // ---- serpentine ribbon ----
    const rOn = ribOn(t);
    rib.visible = coping.visible = rOn;
    if (rOn) setMorph(t < T0(SN.reveal) ? waveK(t) : 1);
    ribMat.color.copy(cBrown).lerp(cOld, between(t, T0(SN.name), T0(SN.finale)) ? 0.6 * prog(t, wn.crinkle - 0.2, 1.4) : 0);
    // length trace + strips
    const trOn = between(t, T0(SN.brace), T0(SN.half));
    trace.visible = trOn;
    if (trOn) {
      if (t < T0(SN.longer)) { const c = ((t - wn.braces) * 0.55) % 1, c0 = Math.max(0, c - 0.12); trace.visible = t > wn.braces - 0.1; traceMat.color.setHex(0xffd34a); trace.userData.update(u => { const x = lerp(lerp(X0 + 6, X1 - 6, c0), lerp(X0 + 6, X1 - 6, Math.max(c, 0.001)), u); return [x, zW(x)]; }, TH + 0.08, 0.05, H + 0.06); }
      else { traceMat.color.setHex(0xff4a3a); const k = prog(t, T0(SN.longer) + 0.1, 1.0, ease.out); trace.userData.update(u => { const x = lerp(LX0, lerp(LX0 + 0.01, LX1, k), u); return [x, zW(x)]; }, TH + 0.08, 0.05, H + 0.06); }
    }
    stripY.visible = stripR.visible = between(t, T0(SN.longer), T0(SN.half));
    if (stripY.visible) { const ky = prog(t, wn.straight10 - 0.4, 0.6, ease.out), kr = prog(t, wn.straight10 + 0.2, 1.3, ease.out); const LY = (LX1 - LX0) * Math.max(0.01, ky), LR = (LX1 - LX0) * ratio * Math.max(0.01, kr);
      stripY.scale.set(LY, 1, 1); stripY.position.set(LX0 + LY / 2, 0.06, 2.0); stripR.scale.set(LR, 1, 1); stripR.position.set(LX0 + LR / 2, 0.07, 2.5); }
    // pockets
    pocketTrees.forEach(o => { const s = pocketsOn(t) ? treeK(t, o.k) : 0; o.g.visible = s > 0.01 || t >= T0(SN.reveal); const ss = t >= T0(SN.reveal) ? 1 : s; o.g.scale.setScalar(Math.max(0.01, ss));
      const rk = t >= T0(SN.reveal) ? 1 : ripeK(t); o.fr.forEach((f, n) => { f.material.color.copy(cUnripe).lerp(n % 3 ? cRipe : cRipe2, clamp(rk * 1.3 - n * 0.03)); f.scale.setScalar(0.7 + 0.6 * rk); }); });
    glowM.opacity = t >= T0(SN.reveal) ? 0.18 : 0.4 * prog(t, wn.pocket - 0.2, 0.6) * (t < T0(SN.name) ? 1 : 0);
    orchard.forEach((tr, n) => { tr.rotation.z = (t < T0(SN.tease) || between(t, T0(SN.topple), T0(SN.fix))) ? 0.06 * Math.sin(t * 5 + n) : 0.015 * Math.sin(t * 1.3 + n); });

    // ---- teaser ----
    tease.visible = between(t, T0(SN.tease), T0(SN.naive));
    if (tease.visible) {
      const fl = (x, s) => 0.07 * Math.sin(t * 7 + x * 1.3 + s) + 0.04 * Math.sin(t * 13 + x * 3.1);
      tarp.userData.update(u => { const x = lerp(TX - 9, TX + 9, u); return [x, zW(x) + fl(x, 0)]; }, 0.55 + 0.08 * Math.sin(t * 5), H + 0.25 + 0.06 * Math.sin(t * 6));
      tarpSkirt.userData.update(u => { const x = lerp(TX - 9.3, TX + 9.3, u); return [x, zW(x) * 0.9 + fl(x, 2)]; }, 1.3, 0.6);
      const kt = prog(t, wn.longer2 - 0.5, 1.2, ease.out); tapeT.scale.set(Math.max(0.01, 18 * kt), 1, 1); tapeT.position.set(TX - 9 + 9 * kt, 0.05, 2.2);
      const ks = prog(t, wn.fewer2 - 0.5, 0.8, ease.inOut); tStack.scale.set(1, lerp(1.9, 0.9, ks), 1); tStack.position.y = 0.15;
      tPerson.rotation.y = 0.6 * Math.sin(t * 2.2); tPerson.rotation.z = 0.08 * Math.sin(t * 3);
    }

    // ---- stacks ----
    stacks.visible = between(t, T0(SN.twice), T0(SN.twist)) || between(t, T0(SN.half), T0(SN.gag1));
    if (stacks.visible) {
      let ha, hb;
      if (t < T0(SN.twist)) { ha = lerp(1.15, 2.3, prog(t, wn.twice - 0.3, 0.9, ease.back)); hb = 0.01; stackB.visible = false; palB.visible = false; tagB.visible = false; }
      else { ha = 2.3; stackB.visible = palB.visible = tagB.visible = true; hb = lerp(lerp(2.3, 1.15, prog(t, wn.half - 0.2, 0.7, ease.inOut)), 1.15 * ratio, prog(t, wn.fewer - 1.0, 0.7, ease.inOut)); }
      stackA.scale.set(1, ha, 1); stackB.scale.set(1, Math.max(0.01, hb), 1);
      tagA.position.y = ha + 0.45; tagB.position.y = hb + 0.45;
      sPerson.rotation.y = t < T0(SN.twist) ? 0.4 + 0.3 * Math.sin(t * 2) : -0.3 + 0.4 * Math.sin(t * 1.7);
    }

    // ---- paper ----
    paperPiv.visible = table.visible = between(t, T0(SN.paper), T0(SN.brace));
    if (paperPiv.visible) {
      const fallK = prog(t, T0(SN.paper) + 0.15, 0.75, ease.in), foldK = prog(t, wn.back8 - 0.1, 0.7, ease.inOut), upK = prog(t, wn.stands8 - 0.55, 0.55, ease.back);
      setPaper(0.95 * foldK);
      paperPiv.rotation.x = (Math.PI / 2 - 0.02) * fallK * (1 - upK) + (fallK >= 1 && upK <= 0 ? 0.03 * Math.abs(Math.sin((t - T0(SN.paper) - 0.9) * 12)) * Math.exp(-(t - T0(SN.paper) - 0.9) * 5) : 0) - (upK > 0.99 ? 0.012 * Math.sin(t * 8) : 0);
      paperPiv.position.y = 0.1;
    }

    // ---- Easton ----
    easton.visible = t >= T0(SN.finale) && t < T0(SN.reveal);
    if (easton.visible) setEaston(t < T0(SN.easton) ? 1 : clamp(0.25 + 0.8 * prog(t, T0(SN.easton) - 0.1, T1(SN.easton) - T0(SN.easton), ease.out)));
    eFolk.forEach((p, n) => { const x = 120 - n * 37 - ((t * 1.3 + n * 7) % 30); p.position.set(x, 0.05, EZ - 4.5 + (n % 2 ? 1.2 : -1.0)); p.rotation.y = n % 2 ? Math.PI : 0; });
    // ---- Suffolk pins ----
    const pinsOn = between(t, T0(SN.finale), T0(SN.easton));
    miniIM.visible = pinIM.visible = stickIM.visible = pinsOn;
    if (pinsOn) { minis.forEach((o, n) => { const k = prog(t, wn.hundred - 1.6 + n * 0.022, 0.35, ease.back), s = Math.max(0.001, k);
        _o.position.set(o.x, 0, o.z); _o.rotation.set(0, o.ry, 0); _o.scale.set(1.8, 1.8 * s, 1.8); _o.updateMatrix(); miniIM.setMatrixAt(n, _o.matrix);
        _o.position.set(o.x, 0, o.z); _o.rotation.set(0, 0, 0); _o.scale.set(1.6 * s, 26 * s, 1.6 * s); _o.updateMatrix(); stickIM.setMatrixAt(n, _o.matrix);
        _o.position.set(o.x, 26 * s + 4.5, o.z); _o.scale.setScalar(6 * s); _o.updateMatrix(); pinIM.setMatrixAt(n, _o.matrix); });
      miniIM.instanceMatrix.needsUpdate = pinIM.instanceMatrix.needsUpdate = stickIM.instanceMatrix.needsUpdate = true; }

    // ---- lane life ----
    const wx = 26 - ((t * 1.2) % 52);
    walker.position.set(wx, 0, -4.2); walker.rotation.y = Math.PI; walker.position.y = Math.abs(Math.sin(t * 6)) * 0.03;
    dog.position.set(wx - 1.1, 0, -3.7); dog.rotation.y = Math.PI; dog.position.y = Math.abs(Math.sin(t * 11)) * 0.04;
    dogLegs.forEach((l, i) => { l.rotation.z = 0.5 * Math.sin(t * 11 + i * 1.7); });
    gardener.position.set(-6 + 2 * Math.sin(t * 0.4), 0, 6.3); gardener.rotation.y = 0.5 * Math.sin(t * 0.8); barrow.position.set(gardener.position.x + 1.1, 0, 6.3);
  });

  // ---------------- camera ----------------
  const fA = t => lerp(0.52, 0.22, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.17, drift: 0.28 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.7 : 1, hk = t < T0(1) ? 2.8 : 2.2; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.11 * Math.sin(t * 2.6)); cam.updateMatrixWorld(); });

  // particles (wind, flying bricks, dust, steam)
  dir.post.push((t, cam) => {
    // wind: blows toward +z; over a standing wall it lifts above the top
    const wOn = t < T0(SN.tease) || between(t, T0(SN.topple), T0(SN.fix)) || between(t, wn.stands8 + 0.1, T0(SN.brace)) || between(t, T0(SN.brace), T0(SN.longer));
    windIM.visible = wOn;
    if (wOn) {
      const cx = t < T0(SN.need) ? cam.position.x - 8 : (between(t, T0(SN.paper), T0(SN.brace)) ? PX : (t < T0(SN.tease) ? 0 : (t < T0(SN.fix) ? 26 : 2)));
      const wallUp = between(t, T0(SN.need), T0(SN.tease)) || t >= T0(SN.brace) || between(t, T0(SN.topple), wn.over);
      const isPaper = between(t, T0(SN.paper), T0(SN.brace));
      windP.forEach((o, n) => {
        const p = (o.ph + t * 0.55 * o.v) % 1, x = cx + (o.a - 0.5) * (isPaper ? 9 : 26); let z = lerp(-9, 9, p), y = 0.3 + o.b * 2.6, rx = 0;
        const zw = isPaper ? PZ - 0.6 : (t >= T0(SN.brace) ? zW(x) : 0), top = isPaper ? PH : H;
        if ((wallUp || isPaper) && z > zw - 0.4 && y < top + 0.2) { const e = z - (zw - 0.4); y = top + 0.25 + y * 0.35 + e * 0.35; rx = -0.35; }
        const sc = Math.min(1, p / 0.08, (1 - p) / 0.1) * clamp((Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) - 2.2) / 1.5);
        _o.position.set(x, y, z); _o.rotation.set(rx, 0, 0); _o.scale.set(1, 1, Math.max(0.01, sc)); _o.updateMatrix(); windIM.setMatrixAt(n, _o.matrix);
      });
      windIM.instanceMatrix.needsUpdate = true;
    }
    // flying bricks + dust from each toppled panel (S0, S4)
    const fbOn = t < T0(SN.need) || between(t, T0(SN.topple), T0(SN.fix));
    flyIM.visible = dustIM.visible = fbOn;
    if (fbOn) {
      flyP.forEach((o, n) => {
        const imp = fallStartQ(o.p) + FALL, dt = t - imp; let s = 0, x = 0, y = 0, z = 0;
        if (dt > 0 && dt < 1.6) { s = 1; const vx = (o.a - 0.5) * 3, vy = 2.5 + o.b * 3.5, vz = 1.5 + o.c * 3.5; x = (o.p < NA ? allP[o.p].xc : 0) + (o.d - 0.5) * PW + vx * dt; z = H + TH / 2 + vz * dt; y = Math.max(0.05, 0.2 + vy * dt - 4.9 * dt * dt); }
        _o.position.set(x, y, z); _o.rotation.set(dt * 9 * o.a, dt * 7 * o.b, dt * 5); _o.scale.setScalar(s); _o.updateMatrix(); flyIM.setMatrixAt(n, _o.matrix);
      });
      flyIM.instanceMatrix.needsUpdate = true;
      for (let n = 0; n < NDU; n++) { const p = n % 96, k = (n / 96) | 0, dt = t - (fallStartQ(p) + FALL); const s = dt > 0 && dt < 1.4 ? (0.4 + 1.3 * Math.sqrt(dt / 1.4)) * (1 - Math.pow(dt / 1.4, 2)) : 0;
        _o.position.set((p < NA ? allP[p].xc : 0) + (k - 0.5) * 1.4, 0.25 + dt * 0.4, H * (0.35 + 0.4 * k)); _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.001, s)); _o.updateMatrix(); dustIM.setMatrixAt(n, _o.matrix); }
      dustIM.instanceMatrix.needsUpdate = true;
    }
    // steam from the iron
    const stOn = between(t, wn.presses - 0.2, T0(SN.fun)) && iron.visible;
    steamIM.visible = stOn;
    if (stOn) { const burst = 1 + 1.6 * Math.exp(-Math.max(0, t - wn.steam) * 1.5) * (t > wn.steam - 0.1 ? 1 : 0), fade = 1 - prog(t, wn.stays + 0.3, 1.0);
      steamP.forEach((o, n) => { const p = (o.ph + t * 0.9 * o.v) % 1; const s = (0.05 + 0.14 * p) * burst * fade * Math.min(1, p / 0.1, (1 - p) / 0.2);
        _o.position.set(iron.position.x + (o.a - 0.5) * 0.4 + p * 0.3 * Math.sin(o.b * 6), iron.position.y + 0.05 + p * 0.9 * burst, iron.position.z + (o.b - 0.5) * 0.5 * (0.5 + p)); _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.001, s)); _o.updateMatrix(); steamIM.setMatrixAt(n, _o.matrix); });
      steamIM.instanceMatrix.needsUpdate = true; }
  });

  // drifting leaves (hook) and petals / golden motes (reveal + ending), placed relative to the camera
  const NDB = 230, dbIM = mkIM(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), NDB);
  const rDb = rng(19), dbP = []; for (let n = 0; n < NDB; n++) { dbP.push({ a: rDb(), b: rDb(), c: rDb(), ph: rDb(), v: 0.7 + rDb() * 0.6 }); dbIM.setColorAt(n, new THREE.Color([0x6f9e45, 0x8fbf4f, 0xa8805a, 0x5f8f44][n % 4])); }
  dbIM.instanceColor.needsUpdate = true;
  const _f2 = new THREE.Vector3(), _r2 = new THREE.Vector3(), _u2 = new THREE.Vector3(), cGold = [0xffe0a0, 0xffffff, 0xffb070, 0xf8c8d8].map(c => new THREE.Color(c)), cLeaf = [0x6f9e45, 0x8fbf4f, 0xa8805a, 0x5f8f44].map(c => new THREE.Color(c));
  let dbMode = '';
  dir.post.push((t, cam) => {
    const mode = t < T0(1) ? 'leaf' : (t >= T0(SN.reveal) ? 'gold' : '');
    dbIM.visible = !!mode;
    if (!mode) return;
    if (mode !== dbMode) { dbMode = mode; dbP.forEach((o, n) => dbIM.setColorAt(n, (mode === 'gold' ? cGold : cLeaf)[n % 4])); dbIM.instanceColor.needsUpdate = true; }
    cam.getWorldDirection(_f2); _r2.setFromMatrixColumn(cam.matrixWorld, 0); _u2.setFromMatrixColumn(cam.matrixWorld, 1);
    const fin = t >= T0(SN.follow), sp = mode === 'leaf' ? 0.9 : (fin ? 0.22 : 0.45);
    dbP.forEach((o, n) => {
      const d = (fin ? 2.6 : 1.2) + o.a * (fin ? 6 : 7), half = d * 0.75, p = (o.ph + t * sp * o.v) % 1;
      const sx = lerp(-1.3, 1.3, p) * half, sy = ((o.b * 2 - 1) * 1.6 + 0.25 * Math.sin(t * 2 + n)) * half - (mode === 'leaf' ? 0 : p * 0.3 * half);
      const s = (mode === 'leaf' ? 0.045 : 0.022) * (0.6 + o.c) * Math.min(1, p / 0.1, (1 - p) / 0.1) * (fin && Math.abs(sx) < 0.35 * half && sy < 0.2 * half && sy > -0.8 * half ? 0 : 1);
      _o.position.copy(cam.position).addScaledVector(_f2, d).addScaledVector(_r2, sx).addScaledVector(_u2, sy);
      _o.rotation.set(t * 3 * o.a + n, t * 2 * o.b, 0); _o.scale.set(s * 2.2, s * 0.5, s * 1.4); _o.updateMatrix(); dbIM.setMatrixAt(n, _o.matrix);
    });
    dbIM.instanceMatrix.needsUpdate = true;
  });

  // ---- Gus (gag + ending) ----
  const tang = x => { const dz = zW(x + 0.01) - zW(x - 0.01); return Math.atan2(-dz, 0.02); };
  const gagX = t => {
    if (t < T0(SN.gag2)) return lerp(-1.2, 0.9, prog(t, T0(SN.gag1) + 0.1, wn.iron - T0(SN.gag1) - 0.6, ease.linear));
    const push = prog(t, wn.presses - 0.15, wn.stays - wn.presses - 0.1, ease.inOut), back = prog(t, wn.stays - 0.1, 0.6, ease.inOut);
    return 0.9 + 2.6 * push - 0.5 * back;
  };
  const gagCam = t => { const gx = clamp(gagX(t), -1.2, 3.5); return gx; };
  on(t => {
    let gOn = false;
    gus.scale.setScalar(GS);
    iron.visible = false;
    if (t >= T0(SN.gag1) && t < T0(SN.fun)) {
      gOn = true;
      const x = gagX(t), z = zW(x), hd = tang(x);
      const walking = t < wn.iron - 0.45 || between(t, wn.presses - 0.15, wn.stays + 0.5);
      gus.position.set(x, H + 0.06 + (walking ? Math.abs(Math.sin(t * 9)) * 0.03 : 0), z);
      fold(); head.rotation.set(0, 0, 0);
      legsG.forEach((l, i) => { l.rotation.z = walking ? 0.4 * Math.sin(t * 9 + i * Math.PI) : 0; });
      if (t < T0(SN.gag2)) {
        gus.rotation.set(0, hd, 0.04 * Math.sin(t * 9));
        head.rotation.set(0.25 * Math.sin(t * 2.5), 0.5 * Math.sin(t * 1.7), -0.2 + 0.1 * Math.sin(t * 3));       // eyeing the curves
        const dropK = prog(t, wn.iron - 0.35, 0.4, ease.in);
        if (t > wn.iron - 0.35) { iron.visible = true; const ix = x + 0.55; iron.position.set(ix, H + 0.06 + (1 - dropK) * 1.6 + (dropK >= 1 ? 0.05 * Math.abs(Math.sin((t - wn.iron - 0.05) * 16)) * Math.exp(-(t - wn.iron) * 6) : 0), zW(ix)); iron.rotation.set(0, tang(ix), (1 - dropK) * 0.6); }
        if (t > wn.iron) { head.rotation.set(0, -0.3, -0.35); gus.scale.set(GS, GS * (1 + 0.04 * Math.sin((t - wn.iron) * 12)), GS); }
      } else {
        const pressing = t < wn.stays;
        gus.rotation.set(0, hd, pressing ? -0.22 : 0.0);
        const ix = x + 0.55; iron.visible = true; iron.position.set(ix, H + 0.06 + (pressing ? 0.02 * Math.abs(Math.sin(t * 14)) : 0), zW(ix)); iron.rotation.set(0, tang(ix), pressing ? -0.04 : 0);
        wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, pressing ? -0.5 : 0); });
        if (!pressing) { head.rotation.set(0.1, -0.9 + 0.15 * Math.sin(t * 2), -0.15); if (t > wn.wavy - 0.1) gus.scale.set(GS, GS * (1 + 0.05 * Math.sin((t - wn.wavy) * 10)), GS); gus.rotation.y = hd - lerp(0, 0.9, prog(t, wn.stays, 0.5)); }
        else head.rotation.set(0, 0, -0.3);
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(GS2);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GEND).add(V3(-0.7 * (1 - landK), 0.06 + 0.25 * Math.sin(landK * Math.PI), -0.4 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      legsG.forEach(l => { l.rotation.z = 0; });
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.01 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));

  const hookX = t => hookCam(t);
  const goldX = t => 30 - 12 * (t - T0(SN.reveal));
  dir
    // S0 hook: low rush along the straight wall as it collapses like dominoes
    .follow(T0(0), (t, u) => { const x = hookX(t), k = ease.cruise(u); return { pos: [x, lerp(1.7, 2.0, k) + 0.12 * Math.sin(t * 3.1), 3.7 + 0.12 * Math.sin(t * 1.7)], look: [x - 6, lerp(-0.6, -0.2, k), 3.6] }; }, { fov: 78, push: 0, drift: 0.1 })
    // S1 the wall rises; wind lifts over it; the face warms
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(9, 3, k), lerp(1.4, 3.4, k), lerp(6.5, 5.4, k)], look: [lerp(-2, -4, k), lerp(1.4, 1.9, k), -1] }; }, { fov: 66 })
    // S2 tease: the tarp-covered mystery wall, tape grows, brick pile shrinks
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [TX + lerp(14, 3, k), lerp(4.0, 5.4, k), lerp(7.6, 6.0, k)], look: [TX + lerp(3, -1, k), 0.9, 0] }; }, { fov: 64 })
    // S3-S4 end-on at the thin wall (course pops in), pulling back as it wobbles and topples
    .follow(T0(3), (t, u) => { const a = prog(t, T0(3), T0(4) - T0(3) + 0.6, ease.inOut), k = ease.cruise(u); const b = lerp(-0.9, 0.9, prog(t, T0(3), T0(4) - T0(3), ease.inOut)); return { pos: [X1 + lerp(2.4, 6.5, a) + lerp(0, -1.5, k), lerp(2.6 + 0.8 * Math.sin(b), 4.2, a), lerp(2.2 * Math.sin(b), 7.8, a)], look: [X1 - lerp(2.5, 12, a), lerp(2.0, 1.0, a), lerp(0, 1.2, a)] }; }, { fov: 64 })
    // S5-S6 north side: back layer slides in, buttresses pop, then the brick pile doubles beside a person
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), ax = prog(t, T0(SN.twice) - 0.45, 0.8, ease.inOut), az = prog(t, T0(SN.twice) - 0.1, 0.8, ease.inOut); return { pos: [lerp(lerp(20, 27, k), SX + 3.2, ax), lerp(lerp(3.2, 2.4, k), 2.1, ax), lerp(lerp(-6.5, -5.2, k), SZ + 4.6, az)], look: [lerp(lerp(12, 21, k), SX - 0.6, ax), lerp(1.4, 1.5, ax), lerp(-0.5, SZ, az)] }; }, { fov: 62 })
    // S7 high along the wall: buttresses vanish, the straight wall bends into waves
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(40, 33, k), lerp(6.5, 9.5, k), lerp(9, 7, k)], look: [lerp(14, 4, k), 0.6, 0] }; }, { fov: 60 })
    // S8 the giant paper falls flat, folds, stands
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [PX + lerp(3.0, -1.5, k), lerp(2.2, 3.0, k), PZ + lerp(7.0, 6.2, k)], look: [PX + lerp(0.5, -0.3, k), lerp(1.1, 1.5, k), PZ + 0.6] }; }, { fov: 64 })
    // S9 low on the north side as the wind hits the wave and lifts over; a pulse runs along the top
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(10, 2, k), lerp(1.7, 2.6, k), lerp(-4.6, -4.0, k)], look: [lerp(3, -5, k), lerp(1.4, 1.3, k), 0.4] }; }, { fov: 64 })
    // S10 above the south side: red trace along the top, straight vs unrolled strips
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4, 4, k), lerp(8.5, 7.0, k), lerp(9.0, 8.0, k)], look: [lerp(-0.5, 2.0, k), 0.6, 1.4] }; }, { fov: 62 })
    // S11 the two brick stacks beside a person
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(-0.6, 0.45, k), R = lerp(5.4, 4.6, k); return { pos: [SX + Math.sin(a) * R, lerp(1.7, 2.6, k), SZ + Math.cos(a) * R], look: [SX, 1.3, SZ] }; }, { fov: 62 })
    // S12-S13 Gus on the wall top with the iron
    .follow(T0(12), (t, u) => { const k = ease.cruise(u), gx = gagCam(t), a = lerp(0.75, -0.7, k), R = lerp(2.3, 2.0, k); return { pos: [gx + 0.4 + Math.sin(a) * R, H + lerp(1.0, 0.6, k), zW(gx) + Math.cos(a) * R], look: [gx + 0.35, H + 0.3, zW(gx)] }; }, { fov: 52 })
    // S14-S15 from high at the west end: the sun sweeps round; then down to the south face as trees pop into the pockets
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = prog(t, T0(SN.pocket) - 0.4, 1.4, ease.inOut); return { pos: [lerp(lerp(-44, -40, k), lerp(-27, -14, k), a), lerp(lerp(8, 10, k), 2.4, a), lerp(lerp(6, 9, k), 6.2, a)], look: [lerp(lerp(-10, -6, k), lerp(-21, -8, k), a), lerp(0.5, 1.5, a), lerp(1, 0, a)] }; }, { fov: 64 })
    // S16 along the lane, north side: the wall weathers
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(20, 6, k), lerp(1.6, 2.1, k), -3.4], look: [lerp(9, -6, k), 1.3, 0] }; }, { fov: 64 })
    // S17 pull up high over Suffolk: a hundred walls and pins pop up
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = prog(t, T0(17), 2.2, ease.inOut); return { pos: [lerp(14, 40, a) + 10 * k, lerp(4, 190, a), lerp(10, 230, a)], look: [lerp(4, 0, a), 0, lerp(0, -170, a)] }; }, { fov: 64 })
    // S18 Easton: rush along the long wall by the village lane as it draws itself ahead
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(135, 70, k), lerp(2.0, 3.0, k), EZ + 3.2], look: [lerp(120, 47, k), 1.3, EZ] }; }, { fov: 64 })
    // S19 golden echo of the opening: rush along the wave, trees in the pockets
    .follow(T0(19), (t, u) => { const x = goldX(t), k = ease.cruise(u); return { pos: [x, lerp(1.7, 2.1, k) + 0.1 * Math.sin(t * 3.1), 3.7 + 0.12 * Math.sin(t * 1.7)], look: [x - 6, lerp(0.0, 0.3, k), 0.6] }; }, { fov: 74, push: 0, drift: 0.1 })
    // S20 Gus on the wall top, the wave receding behind him
    .follow(T0(20), (t, u) => {
      const d = lerp(4.2, 3.95, clamp((t - T0(20)) / (END - T0(20)))), cy = GEND.y + 1.15;
      const [dx, dz] = camDirF(t);
      return { pos: [GEND.x + dx * d, cy, GEND.z + dz * d], look: [GEND.x, cy, GEND.z] };
    }, { fov: 34 });

  dir.punch([wn.few, wn.sun, wn.fewer2, wn.over, wn.twice, wn.waves, wn.stands8, wn.braces, wn.fifth, wn.fewer, wn.wavy, wn.sun14, wn.ripen, wn.eighteenth, wn.hundred, wn.longest, T0(19) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: 0.3, type: 'thud' }, { t: wn.over + 0.6, type: 'thud' }, { t: wn.iron + 0.05, type: 'thud' }, { t: wn.waves, type: 'ding' }, { t: wn.fifth, type: 'ding' }, { t: wn.fewer, type: 'ding' }, { t: wn.wavy, type: 'ding' }, { t: wn.hundred, type: 'ding' }, { t: T0(19) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const wallDist = (p, zf) => { let m = 1e9; for (let dx = -1.5; dx <= 1.5; dx += 0.05) { const x = p.x + dx; if (x < X0 || x > X1) continue; m = Math.min(m, Math.hypot(dx, p.z - zf(x))); } return m; };
  const blocked = (p, t) => {
    if (p.y < 0.3) return 'ground';
    if (panelsOn(t) && p.x > X0 - 0.4 && p.x < X1 + 0.4 && p.y < H + 0.5 && Math.abs(p.z) < 0.5) return 'panel';
    if (t < T0(SN.need) && p.x > HX0 && p.x < X1 && p.z < H + 0.6 && p.y < H + 0.4) return 'fallen-panel';
    if (thickOn(t) && p.x > X0 - 0.4 && p.x < X1 + 0.4 && p.y < H + 0.5 && p.z < 0.3 && p.z > -1.4) return 'thick';
    if (ribOn(t) && p.y < H + 0.5 && wallDist(p, zNow) < 0.6) return 'wave';
    if (tease.visible && Math.abs(p.x - TX) < 10 && Math.abs(p.z) < 2 && p.y < H + 0.8) return 'tarp';
    if (stacks.visible && Math.abs(p.x - SX) < 2.6 && Math.abs(p.z - SZ) < 1.3 && p.y < 3) return 'stacks';
    if (paperPiv.visible && Math.abs(p.x - PX) < 3 && p.z > PZ - 1 && p.z < PZ + 3.3 && p.y < PH + 0.5) return 'paper';
    if (easton.visible && Math.abs(p.z - EZ) < 1.4 && p.y < H + 0.5 && p.x < EX0 + 1) return 'easton';
    for (const [x, z, r, h] of occT) if (p.y < h && Math.hypot(p.x - x, p.z - z) < r) return 'tree';
    for (const o of pocketTrees) if (o.g.visible && p.y < 3.2 && Math.hypot(p.x - o.g.position.x, p.z - o.g.position.z) < 1.1) return 'pocket-tree';
    if (p.y < 1.2 && p.z > 3.9 && p.z < 5.8 && p.x > HX0 && p.x < X1) return 'bush';
    if (gus.visible && p.distanceTo(gus.position) < 0.6) return 'gus';
    return null;
  };
  let nBlk = 0, nLos = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`crinkle-crankle-wall: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
    if (gus.visible) { rib.updateMatrixWorld(); const g = gus.position; if (!kit.isClear([rib], camera.position.toArray(), [g.x, g.y + 0.3, g.z], 0.3)) { nLos++; if (nLos < 10) console.error(`crinkle-crankle-wall: Gus hidden by wall at t=${t.toFixed(2)}`); } }
  }
  console.error(`crinkle-crankle-wall: camera check done, ${nBlk} blocked samples, ${nLos} Gus-hidden samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legsG.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`crinkle-crankle-wall: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

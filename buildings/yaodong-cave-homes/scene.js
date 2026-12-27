// Yaodong cave homes — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a loess hillside cut into three terraced cliff faces (tier k: face at z = zf, floor y0, 9 m tall) running
// along x. Each face is an extruded skin with arched cave openings; the hero cave sits at x = 0 on tier 0 and is
// built from separate pieces split at the plane x = 0, so cutaway shots can hide its +x half (group cutG) and look
// lengthwise into the vault. A narrow loess gully (walls along x at z = GZ +- 4.5) hosts the hook and the
// "300 m" tilt-up. A timber-and-brick house on the valley floor carries the naive version.
import { instBoxes, instGeo, withFollow, hudPlace, toNDC, liveLabel, HUD_D, archShape, archHole, archTop, paperCanvas, villager, donkey, thermometer, particleCloud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0, fb = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R0 = rng(4242);
  const _o = new THREE.Object3D(), _v = new THREE.Vector3();
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));

  // ---------------- word cues ----------------
  const wMinus = wordAt(/minus/i, 0, 3.4);
  const wTimber = wordAt(/timber/i, T0(2), T0(2) + 2.4);
  const wWinter = wordAt(/winter/i, T0(3), T0(3) + 2.6);
  const wDust = wordAt(/dust/i, T0(4), T0(4) + 2.2);
  const w300 = wordAt(/three|300/i, T0(5), T0(5) + 1.2);
  const wCliffs = wordAt(/cliff/i, T0(5), T0(5) + 3.5);
  const wDig = wordAt(/dig/i, T0(6), T0(6) + 1.6);
  const wCrumble = wordAt(/crumble/i, T0(7), T0(7) + 1.8);
  const wArch = wordAt(/arch/i, T0(8), T0(8) + 1.4);
  const wSqueeze = wordAt(/squeez/i, T0(8), T0(8) + 2.6);
  const wW = wordAt(/three|3/i, T0(9), T0(9) + 1.0);
  const wT = wordAt(/three|3/i, wW + 0.3, T0(9) + 2.0);
  const wE = wordAt(/eight|8/i, T0(9), T0(9) + 2.7);
  const wBlanket = wordAt(/blanket/i, T0(10), T0(10) + 2.8);
  const wM20 = wordAt(/minus/i, T0(11), T0(11) + 0.4);
  const wTen = wordAt(/ten|10/i, T0(11), T0(11) + 1.9);
  const wSummer = wordAt(/summer/i, T0(11), T0(11) + 2.8);
  const w22 = wordAt(/cool/i, wSummer, T0(11) + 3.2);
  const wLattice = wordAt(/lattice/i, T0(12), T0(12) + 2.3);
  const wPaper12 = wordAt(/paper/i, T0(12), T0(12) + 2.9);
  const wRed = wordAt(/red/i, T0(13), T0(13) + 2.6);
  const wKnock = wordAt(/knock/i, T0(14), T0(14) + 1.0);
  const wPunch = wordAt(/punch/i, T0(14), T0(14) + 1.9);
  const wThrough = wPunch + 0.34;   // moment Gus bursts through the paper
  const wKang = wordAt(/kang|kahng/i, T0(15), T0(15) + 3.4);
  const wSmoke = wordAt(/smoke/i, T0(15), T0(15) + 1.6);
  const wWarms = wordAt(/warm/i, T0(16), T0(16) + 1.8);
  const wStack = wordAt(/stack/i, T0(17), T0(17) + 1.6);
  const wMillions = wordAt(/million/i, T0(18), T0(18) + 0.3);

  // ---------------- palette ----------------
  const LOESS = 0xd8b47c, LOESS_D = 0xc49a62, LOESS_L = 0xe6c995, GROUNDC = 0xdcc08e;
  const earthM = kit.mat(LOESS), earthD = kit.mat(LOESS_D);

  // ---------------- ground + fields ----------------
  const ground = kit.plane(scene, [1600, 1600], GROUNDC, [0, 0, 0]);
  const fields = [];
  for (let x = -110; x < 110; x += 9 + R0() * 4) for (let z = 12; z < 150; z += 4 + R0() * 2) {
    if (x > 14 && x < 40 && z < 40) continue;                  // naive house lot
    if (Math.abs(z - 8) < 2.5) continue;
    if (R0() < 0.15) continue;
    const w = 7 + R0() * 4, d = 3 + R0() * 1.5, h = 0.12 + R0() * 0.25;
    const c = [0x9fb86a, 0xc9c27a, 0x88a85a, 0xd4b97c, 0xb5c278][Math.floor(R0() * 5)];
    fields.push({ p: [x + w / 2, h / 2, z + d / 2], s: [w, h, d], c });
  }
  instBoxes(scene, kit.mat(0xffffff), fields, false);
  // crop rows on top of fields
  const rows = [];
  fields.forEach(f => { if (R0() < 0.5) for (let k = 0; k < 4; k++) rows.push({ p: [f.p[0], f.s[1] + 0.08, f.p[2] - f.s[2] / 2 + (k + 0.5) * f.s[2] / 4], s: [f.s[0] * 0.92, 0.16, 0.22], c: 0x6f9a48 }); });
  instBoxes(scene, kit.mat(0xffffff), rows, false);
  // path along the foot of the cliff
  kit.box(scene, [240, 0.04, 3.2], 0xcfae7c, [0, 0, 8]);

  // ---------------- terraced cliff ----------------
  const XL = 120, H = 9, SK = 1.2;
  const tiers = [{ y0: 0, zf: 0 }, { y0: 9, zf: -10 }, { y0: 18, zf: -20 }];
  tiers[0].xs = []; for (let k = -10; k <= 10; k++) if (k) tiers[0].xs.push(k * 6.5);
  tiers[1].xs = []; for (let k = -11; k <= 9; k++) tiers[1].xs.push(3.25 + 6.5 * k);
  tiers[2].xs = []; for (let k = -9; k <= 9; k++) tiers[2].xs.push(k * 6.5);
  const cliffG = new THREE.Group(); scene.add(cliffG);       // scaled in y during the dust beat
  const cutG = new THREE.Group(); cliffG.add(cutG);           // hidden in cutaway shots
  const blockers = [];
  const ext = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  tiers.forEach((T, k) => {
    const mk = (x0, x1, parent) => {
      const sh = new THREE.Shape(); sh.moveTo(x0, T.y0); sh.lineTo(x1, T.y0); sh.lineTo(x1, T.y0 + H); sh.lineTo(x0, T.y0 + H); sh.lineTo(x0, T.y0);
      T.xs.filter(x => x - 1.6 > x0 && x + 1.6 < x1).forEach(x => sh.holes.push(archHole(x, T.y0)));
      const m = new THREE.Mesh(ext(sh, SK), earthM); m.position.z = T.zf - SK; m.castShadow = m.receiveShadow = true; parent.add(m); blockers.push(m);
    };
    if (k === 0) { mk(-XL, -3.25, cliffG); mk(3.25, XL, cutG); }
    else mk(-XL, XL, cliffG);
    // back solid
    const back = kit.box(cliffG, [2 * XL, H, 200], LOESS, [0, T.y0, T.zf - SK - (k === 0 ? 6.8 : 0) - 100], { material: earthM }); blockers.push(back);
  });
  // tier 0 mid fill between skin and z = -8 (the hero vault is 8 deep)
  blockers.push(kit.box(cliffG, [XL - 3.25, H, 8 - SK], 0, [-(XL + 3.25) / 2, 0, -SK - (8 - SK) / 2], { material: earthM }));
  blockers.push(kit.box(cutG, [XL - 3.25, H, 8 - SK], 0, [(XL + 3.25) / 2, 0, -SK - (8 - SK) / 2], { material: earthM }));
  // plateau top fields
  const topF = [];
  for (let x = -110; x < 110; x += 10 + R0() * 5) for (let z = -30; z > -160; z -= 6 + R0() * 3) topF.push({ p: [x + 5, 27.08, z], s: [9 + R0() * 3, 0.16, 5 + R0() * 2], c: [0xb5c278, 0xd4b97c, 0x9fb86a][Math.floor(R0() * 3)] });
  instBoxes(cliffG, kit.mat(0xffffff), topF, false);

  // strata strips on every face (avoid openings)
  const strips = [], stripsR = [];
  const inOpening = (T, x, y, pad = 0.25) => T.xs.concat(T === tiers[0] ? [0] : []).some(cx => Math.abs(x - cx) < 1.5 + pad && y < T.y0 + archTop(x - cx) + pad);
  tiers.forEach(T => {
    for (let n = 0; n < 900; n++) {
      const x = -XL + R0() * 2 * XL, y = T.y0 + 0.2 + R0() * (H - 0.4), w = 1 + R0() * 5, h = 0.06 + R0() * 0.16;
      if (inOpening(T, x - w / 2, y, 0.3) || inOpening(T, x + w / 2, y, 0.3) || inOpening(T, x, y, 0.3)) continue;
      if (T === tiers[0] && x - w / 2 < 0 && x + w / 2 > 0) continue;
      (T === tiers[0] && x > 0 ? stripsR : strips).push({ p: [x, y, T.zf + 0.02], s: [w, h, 0.04], c: R0() < 0.55 ? LOESS_D : LOESS_L });
    }
  });
  instBoxes(cliffG, kit.mat(0xffffff), strips, false); instBoxes(cutG, kit.mat(0xffffff), stripsR, false);
  // vertical cracks (loess splits in vertical joints)
  const cracks = [], cracksR = [];
  tiers.forEach(T => { for (let n = 0; n < 160; n++) { const x = -XL + R0() * 2 * XL, y = T.y0 + 3.6 + R0() * 4.6, h = 0.6 + R0() * 1.6; if (inOpening(T, x, y - h, 0.3)) continue; (T === tiers[0] && x > 0 ? cracksR : cracks).push({ p: [x, y, T.zf + 0.02], s: [0.07, h, 0.04], c: 0xa98250 }); } });
  instBoxes(cliffG, kit.mat(0xffffff), cracks, false); instBoxes(cutG, kit.mat(0xffffff), cracksR, false);

  // caps (earth plugs, removed in the finale) + paper/lattice facades for the other caves
  const latticeTex = paperCanvas({ lattice: true });
  const facadeM = new THREE.MeshStandardMaterial({ map: latticeTex, roughness: 0.9, emissive: 0xffe2b0, emissiveIntensity: 0.0, emissiveMap: latticeTex });
  const caves = [];
  const capGeo = ext(archShape(0, 0), SK - 0.04), faceGeo = new THREE.ShapeGeometry(archShape(0, 0), 14);
  const frameGeo = (() => { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(-1.5, 1.5); s.absarc(0, 1.5, 1.5, Math.PI, 0, true); s.lineTo(1.5, 0); s.lineTo(1.36, 0); s.lineTo(1.36, 1.5); s.absarc(0, 1.5, 1.36, 0, Math.PI, false); s.lineTo(-1.36, 0); s.lineTo(-1.5, 0); return ext(s, 0.12); })();
  tiers.forEach((T, k) => T.xs.forEach(x => {
    if (Math.abs(x) > 66) return;
    const cap = new THREE.Mesh(capGeo, earthM); cap.position.set(x, T.y0, T.zf - SK + 0.02); cap.castShadow = cap.receiveShadow = true; cliffG.add(cap);
    const f = new THREE.Mesh(faceGeo, facadeM); f.position.set(x, T.y0, T.zf - 0.65); f.receiveShadow = true; cliffG.add(f);
    const fr = new THREE.Mesh(frameGeo, kit.mat(0x6a3e22)); fr.position.set(x, T.y0, T.zf - 0.72); cliffG.add(fr);
    if (k === 0 && x > 0) { cutG.add(cap); cutG.add(f); cutG.add(fr); }
    caves.push({ x, k, T, cap, f, fr, rev: 0 });
  }));

  // ---------------- hero vault (x in [-3.25, 3.25], z in [-8, 0]) ----------------
  const heroArch = new THREE.Group(); cliffG.add(heroArch);
  const plasterM = kit.mat(0xeadcc0);
  for (const s of [-1, 1]) {
    const P = s < 0 ? cliffG : cutG;
    blockers.push(kit.box(P, [1.75, H, 8], 0, [s * 2.375, 0, -4], { material: earthM }));
    blockers.push(kit.box(P, [1.5, 6, 8], 0, [s * 0.75, 3, -4], { material: earthM }));
    kit.box(P, [0.02, 1.5, 7.9], 0, [s * 1.49, 0, -4.05], { material: plasterM });
    const sh = new THREE.Shape();
    if (s < 0) { sh.moveTo(-1.5, 1.5); sh.lineTo(-1.5, 3); sh.lineTo(0, 3); sh.absarc(0, 1.5, 1.5, Math.PI / 2, Math.PI, false); }
    else { sh.moveTo(1.5, 1.5); sh.lineTo(1.5, 3); sh.lineTo(0, 3); sh.absarc(0, 1.5, 1.5, Math.PI / 2, 0, true); }
    const g = ext(sh, 8); g.translate(0, 0, -8);
    const m = new THREE.Mesh(g, plasterM); m.castShadow = m.receiveShadow = true;
    (s < 0 ? heroArch : cutG).add(m); if (s > 0) m.userData.heroArch = true;
  }
  const heroArchR = cutG.children.filter(c => c.userData.heroArch);
  for (const s of [-1, 1]) { const P = s < 0 ? cliffG : cutG; kit.box(P, [1.5, 0.04, 8], 0xb89a70, [s * 0.75, 0, -4]); kit.box(P, [1.5, 3, 0.02], 0, [s * 0.75, 0, -7.98], { material: plasterM }); }
  // flat slab (naive ceiling), split in halves
  const slabs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.75, 2.6, -4); (s < 0 ? cliffG : cutG).add(g); kit.box(g, [1.5, 0.4, 8], 0, [0, 0, 0], { material: earthM }); return g; });
  // hero earth plug (dug out front-to-back)
  const plugGeo = new THREE.BoxGeometry(3, 2.6, 1); plugGeo.translate(0, 1.3, 0.5);
  const plug = new THREE.Mesh(plugGeo, earthM); plug.position.set(0, 0, -8); plug.castShadow = plug.receiveShadow = true; cliffG.add(plug);
  // strata on hero face
  const hs = [], hsR = [];
  for (let n = 0; n < 60; n++) { const x = -3.2 + R0() * 6.4, y = 0.2 + R0() * 8.6, w = 0.6 + R0() * 1.6; if (Math.abs(x) < 1.5 + w / 2 + 0.25 && y < 3.3) continue; if (x - w / 2 < 0 && x + w / 2 > 0) continue; (x > 0 ? hsR : hs).push({ p: [x, y, 0.02], s: [w, 0.06 + R0() * 0.14, 0.04], c: R0() < 0.55 ? LOESS_D : LOESS_L }); }
  instBoxes(cliffG, kit.mat(0xffffff), hs, false); instBoxes(cutG, kit.mat(0xffffff), hsR, false);
  // section texture (x = 0 face of the left half) for cutaways
  const sec = [];
  for (let n = 0; n < 160; n++) { const y = 3.15 + R0() * 5.7, z = -7.9 + R0() * 7.8, w = 0.4 + R0() * 1.6; sec.push({ p: [0.012, y, clamp(z, -7.9 + w / 2, -0.1 - w / 2)], s: [0.02, 0.06 + R0() * 0.12, w], c: R0() < 0.55 ? LOESS_D : LOESS_L }); }
  const secM = instBoxes(cliffG, kit.mat(0xffffff), sec, false);
  // vault interior lamp
  const lamp = new THREE.PointLight(0xffc27a, 0, 10, 1.3); lamp.position.set(-0.4, 2.3, -4.5); cliffG.add(lamp);

  // hero facade: frame, lattice bars, paper, door, lower boards, red cuts
  const facade = new THREE.Group(); facade.position.z = -0.45; cliffG.add(facade);
  const woodM = kit.mat(0x6a3e22), doorM = kit.mat(0x5d3520), boardM = kit.mat(0x7a4a2a);
  const heroFrame = new THREE.Mesh(frameGeo, woodM); heroFrame.position.z = -0.02; facade.add(heroFrame);
  const bars = [];
  for (let k = 1; k < 8; k++) { const x = -1.5 + k * 0.375; const y0 = Math.abs(x) < 0.6 ? 2.1 : 0.9, y1 = archTop(x); const m = kit.box(facade, [0.06, y1 - y0, 0.08], 0, [x, y0, 0.03], { material: woodM }); m.userData.o = k * 0.05; bars.push(m); }
  for (let k = 3; k < 8; k++) {
    const y = k * 0.4, hw = y <= 1.5 ? 1.5 : Math.sqrt(Math.max(0, 2.25 - (y - 1.5) ** 2));
    const segs = y < 2.1 ? [[-hw, -0.55], [0.55, hw]] : [[-hw, hw]];
    segs.forEach(([a, b]) => { const m = kit.box(facade, [b - a, 0.06, 0.08], 0, [(a + b) / 2, y - 0.03, 0.03], { material: woodM }); m.userData.o = 0.4 + k * 0.05; bars.push(m); });
  }
  bars.forEach(b => (b.userData.base = b.scale.clone()));
  const door = new THREE.Group(); facade.add(door);
  kit.box(door, [0.53, 2.1, 0.08], 0, [-0.275, 0, 0.0], { material: doorM }); kit.box(door, [0.53, 2.1, 0.08], 0, [0.275, 0, 0.0], { material: doorM });
  kit.box(door, [0.06, 0.06, 0.1], 0xe0b040, [-0.08, 1.05, 0.06]); kit.box(door, [0.06, 0.06, 0.1], 0xe0b040, [0.08, 1.05, 0.06]);
  const boards = [kit.box(facade, [0.95, 0.9, 0.08], 0, [-1.03, 0, 0], { material: boardM }), kit.box(facade, [0.95, 0.9, 0.08], 0, [1.03, 0, 0], { material: boardM })];
  const HOLE = { x: 0.66, y: 2.3, s: 0.6 };
  const paperTex = paperCanvas();
  const pigeonPts = [[-0.72, 0.12], [-0.42, 0.02], [-0.36, 0.58], [-0.05, 0.16], [0.22, 0.2], [0.32, 0.36], [0.5, 0.38], [0.68, 0.27], [0.5, 0.2], [0.44, 0.08], [0.38, -0.12], [0.15, -0.2], [-0.02, -0.55], [-0.16, -0.18], [-0.4, -0.1], [-0.72, -0.14]];
  const holeShape = archShape(0, 0); { const hp = new THREE.Path(); pigeonPts.forEach(([x, y], i) => (i ? hp.lineTo : hp.moveTo).call(hp, HOLE.x + x * HOLE.s, HOLE.y + y * HOLE.s)); hp.closePath(); holeShape.holes.push(hp); }
  const paperGeo = new THREE.ShapeGeometry(archShape(0, 0), 16), paperGeoHole = new THREE.ShapeGeometry(holeShape, 16);
  const paperM = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.95, transparent: true, opacity: 0, alphaTest: 0.02, side: THREE.DoubleSide, emissive: 0xfff0d0, emissiveMap: paperTex, emissiveIntensity: 0 });
  const paper = new THREE.Mesh(paperGeo, paperM); paper.position.z = -0.02; facade.add(paper);
  const cuts = [];
  const cutGeo = new THREE.CircleGeometry(0.12, 6);
  for (const [x, y, r] of [[-1.0, 1.55, 0.9], [1.0, 1.55, 0.9], [-0.95, 2.45, 0.8], [-0.35, 2.75, 0.7], [0.35, 2.75, 0.7], [-1.15, 1.1, 0.7], [1.15, 1.1, 0.7]]) {
    const m = new THREE.Mesh(cutGeo, kit.mat(0xd42a2a, { emissive: 0x801010, emissiveIntensity: 0.4 })); m.material.side = THREE.DoubleSide; m.position.set(x, y, -0.035); m.scale.setScalar(r); facade.add(m);
    const m2 = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), m.material); m2.rotation.z = Math.PI / 4; m2.position.set(x, y, -0.04); m2.scale.setScalar(r); facade.add(m2);
    cuts.push(m, m2);
  }
  cuts.forEach(c => (c.userData.base = c.scale.clone()));
  // light beams through the paper (inside view)
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const beams = [];
  for (const [x, y, w] of [[-0.95, 1.6, 0.55], [0.95, 1.6, 0.55], [-0.4, 2.5, 0.45], [0.4, 2.5, 0.45], [0, 2.8, 0.35]]) {
    const A = new THREE.Vector3(x, y, -0.5), B = new THREE.Vector3(x * 1.1 - 0.2, 0.02, -4.2 - y * 0.4);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, w * 0.4), beamM); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.y = A.distanceTo(B);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.renderOrder = 3; cliffG.add(m); beams.push(m);
  }
  // paper shreds (gag)
  const shreds = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.07), kit.mat(0xf4ead6)); m.material.side = THREE.DoubleSide; cliffG.add(m); shreds.push({ m, d: new THREE.Vector3((R0() - 0.5) * 2, R0() * 1.2 - 0.2, (R0() < 0.5 ? -1 : 1) * (0.6 + R0())), r: R0() * 6 }); }

  // interior: kang, stove, wok, chimney flue, jars, table, quilt
  const kang = new THREE.Group(); cliffG.add(kang);
  const kangM = kit.mat(0x9c5a3c, { unique: true });
  kit.box(kang, [1.35, 0.7, 2.5], 0, [-0.8, 0, -2.05], { material: kangM });
  const kTop = kit.box(kang, [1.4, 0.06, 2.55], 0xc6a070, [-0.8, 0.7, -2.05]);
  const quilt = kit.box(kang, [1.0, 0.16, 0.9], 0xd03a32, [-0.85, 0.76, -1.4]);
  kit.box(kang, [0.9, 0.1, 0.5], 0x3f7f8f, [-0.85, 0.76, -2.6]);
  kit.box(kang, [0.5, 0.25, 0.4], 0x7a4a2a, [-0.75, 0.76, -2.0]);
  const stove = new THREE.Group(); cliffG.add(stove);
  kit.box(stove, [0.9, 0.85, 1.0], 0x8a6450, [-1.0, 0, -3.85]);
  const wok = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kit.mat(0x2a2a2a)); wok.position.set(-1.0, 0.95, -3.85); wok.material.side = THREE.DoubleSide; stove.add(wok);
  const fireM = kit.mat(0xffa030, { emissive: 0xff6a10, emissiveIntensity: 2, unique: true });
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 7), fireM); fire.position.set(-0.53, 0.25, -3.85); stove.add(fire);
  kit.box(stove, [0.03, 0.4, 0.4], 0x1a1a1a, [-0.545, 0.08, -3.85]);
  const jarGeo = new THREE.SphereGeometry(0.26, 10, 8);
  for (const [x, z] of [[-1.15, -5.2], [-1.15, -5.8], [-1.15, -6.4], [-0.6, -7.4]]) { const m = new THREE.Mesh(jarGeo, kit.mat(0x5a3a2a)); m.scale.set(1, 1.3, 1); m.position.set(x, 0.33, z); m.castShadow = true; cliffG.add(m); }
  kit.box(cliffG, [0.8, 0.7, 0.6], 0x7a4a2a, [-1.0, 0, -6.9]);
  // flue path (x-ray): stove -> under the kang -> chimney up through the earth
  const fluePts = [[-0.05, 0.35, -3.7], [-0.05, 0.3, -3.25], [-0.05, 0.35, -0.95], [0.03, 0.6, -0.9], [0.03, 9.1, -0.9], [0.03, 10.6, -0.9]].map(p => new THREE.Vector3(...p));
  const flueM = kit.mat(0xff7a2a, { emissive: 0xff5a1a, emissiveIntensity: 1.1, unique: true, transparent: true, opacity: 0.85 });
  const flueRods = []; for (let k = 0; k < fluePts.length - 1; k++) flueRods.push(kit.rod(cliffG, fluePts[k].toArray(), fluePts[k + 1].toArray(), 0.07, 0, { material: flueM }));
  const flueLen = []; let fl = 0; for (let k = 0; k < fluePts.length - 1; k++) { flueLen.push(fl); fl += fluePts[k].distanceTo(fluePts[k + 1]); } const FL = fl;
  const flueAt = d => { d = clamp(d, 0, FL); let k = flueLen.length - 1; while (k > 0 && flueLen[k] > d) k--; const a = fluePts[k], b = fluePts[k + 1]; return a.clone().lerp(b, (d - flueLen[k]) / a.distanceTo(b)); };
  const embers = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), kit.mat(0xffc060, { emissive: 0xff8a20, emissiveIntensity: 2 })); cliffG.add(m); embers.push(m); }
  const chimneyTop = kit.box(cliffG, [0.5, 1.1, 0.5], 0x8a4a34, [0, 9, -0.9]);
  const steam = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false })); cliffG.add(m); steam.push(m); }

  // blanket glow overlays on the section (cutaway)
  const glowM = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const glowA = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), glowM); glowA.rotation.y = Math.PI / 2; glowA.position.set(0.03, 6, -4); cliffG.add(glowA);
  const glowB = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), glowM); glowB.position.set(6, 4.5, -7.96); cliffG.add(glowB);
  const ripples = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 40, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.rotation.y = Math.PI / 2; m.position.set(0.05, 1.5, -4); cliffG.add(m); ripples.push(m); }

  // dimension rods (S9)
  const dimM = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const dimW = kit.rod(scene, [-1.5, 0.15, 0.5], [1.5, 0.15, 0.5], 0.06, 0, { material: dimM });
  const dimH = kit.rod(scene, [1.9, 0.0, 0.5], [1.9, 3.0, 0.5], 0.06, 0, { material: dimM });
  const dimD = kit.rod(scene, [0.9, 0.12, 0.2], [0.9, 0.12, -8], 0.06, 0, { material: dimM });
  const ticks = [[-1.5, 0.15, 0.5], [1.5, 0.15, 0.5], [1.9, 0, 0.5], [1.9, 3, 0.5]].map(p => kit.box(scene, [0.22, 0.22, 0.22], 0, p, { center: true, material: dimM }));

  // arrows for the arch (S8): two streams of cones flowing around the vault into the walls
  const arrowPath = s => { const pts = [[-0.45, 8.4], [-0.45, 3.75]]; for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.53 + 0.47 * k / 10); pts.push([Math.cos(a) * 2.15, 1.5 + Math.sin(a) * 2.15]); } pts.push([-2.15, 0.15]); return pts.map(([x, y]) => new THREE.Vector3(x * s, y, 0.3)); };
  const paths = [arrowPath(1), arrowPath(-1)].map(P => { const L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + P[k].distanceTo(P[k - 1])); return { P, L, len: L[L.length - 1] }; });
  const pathAt = (pp, d) => { let k = 1; while (k < pp.L.length - 1 && pp.L[k] < d) k++; const a = pp.P[k - 1], b = pp.P[k]; const f = (d - pp.L[k - 1]) / (pp.L[k] - pp.L[k - 1]); return [a.clone().lerp(b, clamp(f)), b.clone().sub(a).normalize()]; };
  const arrows = []; for (let k = 0; k < 28; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 6), kit.mat(0xff5a1e, { emissive: 0xff5a1e, emissiveIntensity: 0.9 })); cliffG.add(m); arrows.push({ m, pp: paths[k % 2], ph: Math.floor(k / 2) / 14 }); }

  // rubble chunks (S7)
  const chunks = []; for (let k = 0; k < 16; k++) { const s = 0.15 + R0() * 0.25; const m = kit.box(cliffG, [s, s * 0.8, s], LOESS_D, [0, 0, 0], { center: true }); chunks.push({ m, x: -1.3 + R0() * 2.6, z: -0.3 - R0() * 3.5, t: R0() * 1.1, r: R0() * 5, s }); }
  const bed = kit.box(cliffG, [1.3, 0.45, 2.0], 0xf2ece0, [-0.6, 0, -2.4]); const bedQ = kit.box(cliffG, [1.3, 0.12, 1.3], 0x3f7f8f, [-0.6, 0.45, -2.1]);

  // ---------------- terrace life (finale) ----------------
  const life = new THREE.Group(); cliffG.add(life);
  const chimneys = [];
  tiers.forEach((T, k) => T.xs.concat(k === 0 ? [] : []).forEach(x => { if (Math.abs(x) > 66) return; const c = kit.box(life, [0.5, 1.2, 0.5], 0x8a4a34, [x + 1.1, T.y0 + H, T.zf - 4.5]); chimneys.push(c); }));
  const parapet = [];
  tiers.forEach(T => { for (let x = -66; x < 66; x += 2.2) if (R0() < 0.8) parapet.push({ p: [x + 1, T.y0 + H + 0.3, T.zf - 0.35], s: [2.0, 0.6, 0.4], c: LOESS_D }); });
  instBoxes(life, kit.mat(0xffffff), parapet, true);
  const corn = [];
  tiers.forEach(T => T.xs.forEach(x => { if (Math.abs(x) > 66 || R0() < 0.4) return; for (let k = 0; k < 5; k++) corn.push({ p: [x + 1.95, T.y0 + 1.2 + k * 0.32, T.zf + 0.12], s: [0.22, 0.3, 0.16], c: k % 2 ? 0xf2b632 : 0xe89a22 }); }));
  instBoxes(life, kit.mat(0xffffff), corn, false);
  const cloths = [];
  tiers.forEach((T, k) => { for (let n = 0; n < 6; n++) { const x0 = -50 + n * 19 + k * 5; const y = T.y0 + H + 1.7, z = T.zf - 2.4; kit.rod(life, [x0, T.y0 + H, z], [x0, y, z], 0.05, 0x6a3e22); kit.rod(life, [x0 + 4, T.y0 + H, z], [x0 + 4, y, z], 0.05, 0x6a3e22); kit.rod(life, [x0, y, z], [x0 + 4, y, z], 0.02, 0x333333); for (let j = 0; j < 4; j++) { const g = new THREE.Group(); g.position.set(x0 + 0.6 + j * 0.95, y, z); life.add(g); kit.box(g, [0.6, 0.7, 0.04], [0xd03a32, 0x3f7f8f, 0xf2c14e, 0xf6f3ea][(j + n) % 4], [0, -0.72, 0]); cloths.push(g); } } });
  const walkers = [];
  const jackets = [0x2f3f66, 0x3a5a3a, 0x6a2f2f, 0x2a2a2e, 0x4a4a6a, 0x7a5a3a];
  tiers.forEach((T, k) => { for (let n = 0; n < 7; n++) { const v = villager(kit, life, [0, T.y0 + H, 0], jackets[(n + k) % 6], n * 1.7 + k, n % 3 !== 2); walkers.push({ v, y: T.y0 + H, z: T.zf - 1.6 - (n % 3) * 1.6, x0: -48 + n * 15 + k * 4, sp: (n % 2 ? 1 : -1) * (0.9 + 0.2 * (n % 3)), span: 9 }); } });
  const tDonkeys = [0, 1, 2].map(k => { const d = donkey(kit, life, k * 2); d.position.set(-20 + k * 22, tiers[k].y0 + H, tiers[k].zf - 3.6); return d; });
  const smoke = []; chimneys.forEach((c, k) => { if (k % 2) return; for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2f0ea, transparent: true, opacity: 0.6, depthWrite: false })); life.add(m); smoke.push({ m, c, ph: j / 3 + k * 0.13 }); } });
  // valley folk (always present)
  const folk = [];
  for (let n = 0; n < 8; n++) { const v = villager(kit, scene, [0, 0, 0], jackets[n % 6], n * 2.3, n % 2 === 0); folk.push({ v, z: 7.2 + (n % 2) * 1.4, x0: -40 + n * 11, sp: (n % 2 ? 1 : -1) * 1.1 }); }
  const passers = [1].map(k => villager(kit, scene, [0, 0, 0], jackets[k + 2], k * 3.1, true));
  const vDonkey = donkey(kit, scene, 5); vDonkey.position.set(-8, 0, 8.6);
  const wall = new THREE.Group(); scene.add(wall); kit.box(wall, [6, 1.0, 0.5], LOESS_D, [0, 0, 3.0]);
  kit.box(wall, [6.1, 0.12, 0.6], 0xc8a070, [0, 1.0, 3.0]);

  // ---------------- naive house (valley floor) ----------------
  const HX = 27, HZ = 27;
  const house = new THREE.Group(); house.position.set(HX, 0, HZ); scene.add(house);
  const brickM = kit.mat(0xb8573a, { unique: true }), brickL = [];
  for (let r = 0; r < 9; r++) for (let side = 0; side < 4; side++) {
    const len = side % 2 ? 4 : 5.2, n = Math.round(len / 0.55);
    for (let j = 0; j < n; j++) {
      const u = -len / 2 + (j + 0.5 + (r % 2) * 0.5) * (len / n); if (Math.abs(u) > len / 2 - 0.1) continue;
      if (side === 0 && Math.abs(u) < 0.6 && r < 7) continue;                      // door
      if (side === 2 && Math.abs(u - 1.2) < 0.5 && r > 3 && r < 7) continue;     // window
      const p = side === 0 ? [u, r * 0.28 + 0.14, 2.0] : side === 2 ? [u, r * 0.28 + 0.14, -2.0] : side === 1 ? [2.6, r * 0.28 + 0.14, u] : [-2.6, r * 0.28 + 0.14, u];
      brickL.push({ p, s: side % 2 ? [0.3, 0.26, 0.5] : [0.5, 0.26, 0.3], r });
    }
  }
  const bricks = brickL.map(b => { const m = kit.box(house, b.s, 0, [b.p[0], b.p[1], b.p[2]], { center: true, material: brickM }); m.userData.r = b.r; return m; });
  const posts = [[-2.6, 2.0], [2.6, 2.0], [-2.6, -2.0], [2.6, -2.0]].map(([x, z]) => kit.box(house, [0.28, 2.8, 0.28], 0x8a6a4a, [x, 0, z]));
  const roof = new THREE.Group(); roof.position.y = 2.6; house.add(roof);
  for (const s of [-1, 1]) { const m = kit.box(roof, [6.0, 0.18, 2.6], 0x5a5a5e, [0, 0, 0], { center: true }); m.position.set(0, 0.6, s * 1.1); m.rotation.x = s * 0.5; }
  const beamsH = [-2, -0.7, 0.7, 2].map(x => kit.box(roof, [0.16, 0.16, 4.6], 0x8a6a4a, [x, 0.05, 0], { center: true }));
  const houseInk = kit.mat(0xff3a1a, { transparent: true, opacity: 0, unique: true });
  const heatWaves = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 16, Math.PI), kit.mat(0xff6a2a, { emissive: 0xff4a1a, emissiveIntensity: 1, transparent: true, opacity: 0.8 })); house.add(m); heatWaves.push({ m, x: -2 + (k % 4) * 1.3, z: k < 4 ? 1.4 : -1.4, ph: k * 0.27 }); }
  const lonely = kit.tree(scene, [HX + 9, 0, HZ - 6], 1.1);
  const logger = villager(kit, scene, [0, 0, 0], 0x3a5a3a, 1.2);
  const log = kit.box(logger, [0.22, 0.22, 2.4], 0x8a6a4a, [0.0, 1.62, 0], { center: true }); log.rotation.y = Math.PI / 2;
  const occupant = villager(kit, house, [0.3, 0, 0.4], 0x6a2f2f, 0.4);
  // stumps hint at cut trees
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.35, 7), kit.mat(0x8a6a4a)); m.position.set(HX - 12 + R0() * 26, 0.17, HZ - 10 + R0() * 16); if (Math.hypot(m.position.x - HX, m.position.z - HZ) < 4.5) m.position.x += 7; scene.add(m); }

  // ---------------- gully (hook + 300 m) ----------------
  const GZ = 250, GH = 46;
  const gw = [];
  const bandCols = [0xd8b47c, 0xc49a62, 0xe6c995, 0xcfa56c, 0xb98c58, 0xe0bf88];
  for (const side of [-1, 1]) for (let x = -80; x < 70; x += 1.6) {
    let y = 0, b = Math.floor(R0() * 6);
    while (y < GH) { const h = 0.6 + R0() * 2.2, d = 0.8 + R0() * 1.4; gw.push({ p: [x + 0.8, y + h / 2, GZ + side * (4.5 + d / 2 - R0() * 0.5)], s: [1.6 + R0() * 0.4, h, d], c: bandCols[(b++) % 6] }); y += h; }
  }
  instBoxes(scene, kit.mat(0xffffff), gw, true);
  kit.box(scene, [160, GH, 20], LOESS, [-5, 0, GZ + 15.5]); kit.box(scene, [160, GH, 20], LOESS, [-5, 0, GZ - 15.5]);
  const scrub = [], rocks = [];
  for (let x = -80; x < 70; x += 0.9) {
    if (R0() < 0.6) scrub.push({ p: [x + R0(), 0.2, GZ + (R0() < 0.5 ? -1 : 1) * (2.2 + R0() * 1.8)], s: [0.4 + R0() * 0.6, 0.35 + R0() * 0.5, 0.4 + R0() * 0.6], ry: R0() * 6, c: R0() < 0.5 ? 0x8a9a58 : 0x6f8a48 });
    if (R0() < 0.5) rocks.push({ p: [x + R0(), 0.12, GZ + (R0() - 0.5) * 7], s: [0.2 + R0() * 0.5, 0.15 + R0() * 0.3, 0.2 + R0() * 0.4], ry: R0() * 6, c: R0() < 0.5 ? 0xb59a72 : 0x9a8466 });
  }
  instGeo(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff), scrub);
  instGeo(scene, new THREE.DodecahedronGeometry(1, 0), kit.mat(0xffffff), rocks);
  kit.box(scene, [160, 0.03, 1.8], 0xcfae7c, [-5, 0, GZ + 0.6]);
  const hookFarmer = villager(kit, scene, [0, 0, GZ - 0.4], 0x2f3f66, 0.3);
  const hookDonkey = donkey(kit, scene, 1.1);
  const hookFarmer2 = villager(kit, scene, [0, 0, GZ + 1.2], 0x6a2f2f, 2.1);

  // ---------------- particles ----------------
  const dust = particleCloud(scene, 420, [0xc49a62, 0xb98c58, 0xe6c995, 0xfff4e0], 3);
  const snow = particleCloud(scene, 260, [0xffffff, 0xeef4ff], 9);
  const dustStream = particleCloud(scene, 420, [0xd8b47c, 0xe6c995, 0xb98c58], 17);

  // ---------------- characters ----------------
  const gus = kit.pigeon(scene, 0.4);
  const diggers = [0, 1].map(k => { const v = villager(kit, scene, [0, 0, 0], k ? 0x3a5a3a : 0x2f3f66, k * 1.3); const arm = v.userData.arms[0]; kit.box(arm, [0.07, 1.1, 0.07], 0x8a6a4a, [0.25, -0.55, 0]); kit.box(arm, [0.55, 0.1, 0.1], 0x5d6470, [0.25, -1.1, 0]); return v; });
  const carrier = villager(kit, scene, [0, 0, 0], 0x6a2f2f, 0.7);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.3, 10), kit.mat(0xb48a4a)); basket.position.set(0.1, 1.95, 0); carrier.add(basket);
  const soilPile = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.2, 9), earthD); soilPile.position.set(3.6, 0, 2.6); soilPile.castShadow = true; scene.add(soilPile);
  const family = [[-0.75, 0.7, -2.3, 0.2, 0x6a2f2f, true], [0.6, 0, -4.8, Math.PI * 0.75, 0x2f3f66, true], [-0.3, 0, -5.8, -0.4, 0x4a4a6a, false]].map(([x, y, z, ry, c, tw], k) => { const v = villager(kit, cliffG, [x, y, z], c, k, tw); v.rotation.y = ry; return v; });
  const peeker = villager(kit, cliffG, [HOLE.x + 0.05, 0.72, -0.72], 0x6a2f2f, 0.2);
  const holeBack = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.6), new THREE.MeshBasicMaterial({ color: 0x2a1a12 })); holeBack.position.set(HOLE.x, HOLE.y, -0.98); cliffG.add(holeBack);
  peeker.rotation.y = -Math.PI / 2;
  const sleeper = villager(kit, cliffG, [-0.8, 0.86, -2.6], 0x2f3f66, 0.9);
  const thOut = thermometer(kit, scene, [2.6, 0, 1.9], 2.6), thIn = thermometer(kit, cliffG, [-0.5, 0, -6.4], 2.0);
  thOut.scale.setScalar(0.5); thIn.scale.setScalar(0.6);

  // ---------------- overlays ----------------
  const hud = [];
  const addHud = (text, ox, oy, a, b, h = 1.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color }); hud.push({ s, ox, oy, a, b }); return s; };
  const liveHud = (ox, oy, a, b, h = 1.0, color = '#ffffff', maxChars = 11) => { const s = liveLabel(scene, [0, 0, 0], h, { color, maxChars }); hud.push({ s, ox, oy, a, b }); return s; };
  addHud('-20°C', 0.0, 0.62, wMinus - 0.1, T1(0) + 0.12, 1.3, '#bfe4ff');
  addHud('FEW TREES', 0.0, 0.66, wTimber - 1.3, T1(2) + 0.12, 1.05);
  const hotL = liveHud(0, 0.66, T0(3) + 0.25, T1(3) + 0.12, 1.1, '#ffffff', 9);
  addHud('UP TO 300 m', 0.0, 0.7, w300 - 0.1, T1(5) + 0.12, 1.15);
  addHud('CRUMBLE!', 0.0, 0.66, wCrumble, T1(7) + 0.12, 1.15, '#ffd2c2');
  addHud('SQUEEZED', 0.0, 0.7, wSqueeze - 0.1, T1(8) + 0.12, 1.05, '#ffe2c8');
  addHud('3 m WIDE', -0.32, 0.8, wW - 0.05, T1(9) + 0.12, 0.95);
  addHud('3 m TALL', -0.32, 0.4, wT - 0.05, T1(9) + 0.12, 0.95);
  addHud('8 m DEEP', 0.25, -0.62, wE - 0.05, T1(9) + 0.12, 0.95);
  addHud('EARTH BLANKET', 0.0, 0.7, wBlanket - 0.5, T1(10) + 0.12, 0.95, '#ffe2c8');
  const outL = liveHud(0.28, 0.8, wM20 - 0.05, T1(11) + 0.12, 0.95, '#bfe4ff', 10);
  const inL = liveHud(-0.28, 0.4, wTen - 0.05, T1(11) + 0.12, 0.95, '#ffe2c8', 10);
  addHud('LATTICE + PAPER', 0.0, 0.72, wLattice - 0.1, T1(12) + 0.12, 0.9);
  addHud('RED PAPER CUTS', 0.0, -0.62, wRed - 0.05, T1(13) + 0.12, 0.9, '#ffd2d2');
  addHud('KANG', 0.0, 0.72, wKang - 0.1, T1(15) + 0.12, 1.2, '#ffe2c8');
  addHud('WARM BED', 0.0, 0.72, wWarms - 0.1, T1(16) + 0.12, 1.1, '#ffe2c8');
  const title = addHud('YAODONG CAVE HOMES', 0.0, 0.76, T0(19) + 0.5, T1(19) + 0.12, 1.05, '#fff4e0');
  const subtitle = addHud('Loess Plateau, China', 0.0, 0.5, T0(19) + 1.0, T1(19) + 0.12, 0.7, '#ffe2b8');
  const bubbleK = kit.bubble(scene, 'Knock softer!', [0, 0, 0], 0.9);
  const bubbleN = kit.bubble(scene, 'Next?', [0, 0, 0], 0.95);
  const BK = { a: wThrough + 0.7, b: T1(14) + 0.12 }, BN = { a: T0(20) + 0.35, b: 1e9 };

  // ---------------- update ----------------
  let goldK = 0, shotI = 0;
  const cutIdx = new Set([10, 11, 15, 16]);
  on(t => {
    const si = S.findIndex((s, i) => t >= s.t0 && (i === S.length - 1 || t < S[i + 1].t0));
    shotI = si;
    goldK = ease.inOut(prog(t, T0(19) - 0.2, 1.6, ease.linear)); setGolden(goldK);
    // cutaway
    cutG.visible = !cutIdx.has(si);
    // HUD visibility
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); });
    hotL.userData.set(t < wWinter - 0.1 ? 'BAKING' : 'FREEZING');
    outL.userData.set(t < wSummer - 0.1 ? '-20°C OUT' : 'HOT OUT');
    inL.userData.set(t < w22 - 0.1 ? '10°C IN' : 'COOLER IN');
    kit.popScale(bubbleK, t >= BK.a && t < BK.b ? popK(t, BK.a, 0.3) : 0);
    kit.popScale(bubbleN, t >= BN.a ? popK(t, BN.a, 0.3) : 0);

    // hook: farmer + donkey + second walker in the gully
    const hk = si <= 0 || si === 5;
    hookFarmer.visible = hookDonkey.visible = hookFarmer2.visible = hk;
    hookFarmer.position.set(-26 + 1.3 * t, 0, GZ - 0.6); hookFarmer.userData.walk(t);
    hookDonkey.position.set(-24.2 + 1.3 * t, 0, GZ - 0.5); hookDonkey.userData.walk(t);
    hookFarmer2.position.set(-6 - 1.2 * t, 0, GZ + 1.4); hookFarmer2.rotation.y = Math.PI; hookFarmer2.userData.walk(t);

    // naive house: bricks, posts, roof assemble (S1)
    const hb = prog(t, T0(1) + 0.15, D(1) - 0.6, ease.linear);
    bricks.forEach(b => { const k = clamp(hb * 11 - b.userData.r); b.visible = k > 0.01; b.position.y = (b.userData.r * 0.28 + 0.14) + (1 - ease.out(k)) * 3; });
    posts.forEach((p, k) => { const q = popK(t, T0(1) + 0.1 + k * 0.12, 0.35); p.visible = q > 0.01; p.scale.y = Math.max(0.01, q); });
    const rk = prog(t, T0(1) + D(1) - 0.9, 0.6, ease.out); roof.visible = rk > 0.01; roof.position.y = 2.6 + (1 - rk) * 4;
    house.visible = t < T0(4);
    // heat then frost (S3)
    const heat = si === 3 ? (t < wWinter - 0.1 ? prog(t, T0(3) + 0.1, 0.6) : 0) : 0;
    const frost = si === 3 ? prog(t, wWinter - 0.1, 0.6) : 0;
    brickM.emissive.setRGB(0.55 * heat, 0.1 * heat, 0.02 * heat); brickM.color.setHex(0xb8573a).lerp(new THREE.Color(0xbfd8ee), frost * 0.75);
    heatWaves.forEach(h => { const u = ((t * 0.9 + h.ph) % 1); h.m.visible = heat > 0.05; h.m.position.set(h.x, 2.8 + u * 2.2, h.z); h.m.scale.setScalar(0.6 + u * 0.6); h.m.rotation.y = Math.PI / 2 * 0; h.m.material.opacity = (1 - u) * heat; });
    occupant.visible = si === 3; occupant.userData.walk(t, false); occupant.userData.arms.forEach((a, i) => (a.rotation.z = frost > 0 ? 2.2 + Math.sin(t * 30 + i) * 0.15 : Math.sin(t * 6 + i) * 1.2 * heat + 0.4));
    occupant.position.x = 0.3 + (frost > 0 ? Math.sin(t * 40) * 0.03 : 0);
    // logger walks across (S2)
    logger.visible = si === 2 || si === 1; const lk = (t - T0(1)) * 1.2; logger.position.set(HX - 8 + lk, 0, HZ + 5.5); logger.userData.walk(t); logger.userData.arms.forEach(a => (a.rotation.z = 2.9));

    // cliff rises out of the wind-blown dust (S4)
    const rise = t < T0(4) ? 0.25 : ease.inOut(prog(t, T0(4) + 0.2, D(4) - 0.2, ease.linear));
    cliffG.scale.y = lerp(0.25, 1, rise);

    // hero plug dug out (S6)
    const dg = prog(t, wDig - 0.1, T1(6) - wDig - 0.1, ease.linear);
    const front = -8 + 8 * (1 - dg);
    plug.visible = t < T1(6); plug.scale.z = Math.max(0.001, 8 * (1 - dg));
    diggers.forEach((d, k) => { d.visible = si === 6; d.position.set(k ? 0.75 : -0.75, 0, Math.min(1.2, front + 0.75)); d.rotation.y = Math.PI / 2; const q = (Math.sin(t * 8 + k * 2) + 1) / 2; d.userData.arms[0].rotation.z = 2.5 - q * 2.2; d.userData.body.rotation.z = -0.12 * q; });
    carrier.visible = si === 6; { const u = ((t - T0(6)) * 0.45) % 1, a = u < 0.5 ? u * 2 : 2 - u * 2; carrier.position.set(lerp(0.2, 3.0, a), 0, lerp(Math.min(1, front + 1.5), 2.2, a)); carrier.rotation.y = u < 0.5 ? -0.6 : Math.PI - 0.6; carrier.userData.walk(t); carrier.userData.arms.forEach(x => (x.rotation.z = 3.0)); }
    soilPile.scale.setScalar(Math.max(0.01, 0.15 + 0.85 * dg)); soilPile.visible = t >= T0(6) && t < T0(12);

    // flat slab crumbles (S7); arch carved (S8)
    const sl = t < T0(8);
    slabs.forEach((g, k) => { g.visible = sl; const fall = t > wCrumble + 0.25 ? clamp((t - wCrumble - 0.25) / 0.45) : 0; g.position.y = 2.6 - 2.1 * fall * fall; g.rotation.z = (k ? -1 : 1) * 0.35 * fall; const sh = t > T0(7) + 0.3 && fall === 0 ? Math.sin(t * 60 + k) * 0.03 : 0; g.position.x = (k ? 0.75 : -0.75) + sh; });
    chunks.forEach(c => { const tt = t - (T0(7) + 0.5 + c.t); c.m.visible = si === 7 && tt > 0; const y = Math.max(c.s * 0.4 + 0.45 * (Math.abs(c.x + 0.6) < 0.65 && c.z < -1.4 && c.z > -3.4 ? 1 : 0), 2.5 - 4.9 * tt * tt); c.m.position.set(c.x, y, c.z); c.m.rotation.set(c.r + tt * 3, c.r, 0); });
    bed.visible = bedQ.visible = si === 7;
    const ak = t < T0(8) ? 0 : ease.out(prog(t, wArch - 0.2, 0.9, ease.linear));
    heroArch.visible = t >= T0(8); heroArch.scale.z = Math.max(0.001, ak); heroArchR.forEach(m => { m.visible = t >= T0(8); m.scale.z = Math.max(0.001, ak); });
    arrows.forEach(a => { a.m.visible = si === 8 && t > wArch + 0.2; if (!a.m.visible) return; const d = ((t * 0.5 + a.ph) % 1) * a.pp.len; const [p, dirv] = pathAt(a.pp, d); a.m.position.copy(p); a.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirv); a.m.scale.setScalar(0.85 + 0.15 * Math.sin(t * 8 + a.ph * 9)); });

    // dimensions (S9)
    const dw = si === 9;
    kit.growRod(dimW, dw ? prog(t, wW - 0.1, 0.4) : 0); kit.growRod(dimH, dw ? prog(t, wT - 0.1, 0.4) : 0); kit.growRod(dimD, dw ? prog(t, wE - 0.1, 0.6) : 0);
    ticks.forEach((m, k) => (m.visible = dw && t > (k < 2 ? wW : wT)));

    // interior + family
    const inside = t >= T0(9);
    kang.visible = stove.visible = t >= T0(10); lamp.intensity = t >= T0(9) ? (si === 13 ? 0.5 : si === 14 ? 0 : 2.2) : 0;
    family.forEach((v, k) => { v.visible = si === 10 || si === 11 || (si === 13 && k === 1) || (si === 16 && k === 1); v.userData.walk(t, false); v.userData.arms.forEach((a, i) => (a.rotation.z = Math.sin(t * 2 + k + i) * 0.3)); if (si === 13) { v.position.set(k === 1 ? 1.0 : -0.3, k === 2 ? 0.7 : 0, k === 1 ? -1.5 : -2.0); v.rotation.y = -Math.PI / 2; } else if (k === 1 && (si === 15 || si === 16)) { v.position.set(-0.3, 0, -3.85); v.rotation.y = Math.PI; v.userData.arms[0].rotation.z = 1.2 + Math.sin(t * 8) * 0.4; } else if (k === 1) { v.position.set(0.6, 0, -4.8); v.rotation.y = Math.PI * 0.75; } });
    void inside;
    const glow = si === 10 ? prog(t, T0(10) + 0.2, 0.8) * (0.3 + 0.12 * Math.sin(t * 5)) : si === 11 ? 0.22 : 0;
    glowM.opacity = glow; glowA.visible = glowB.visible = glow > 0.01;
    ripples.forEach((r, k) => { const u = ((t - T0(10)) * 0.55 + k / 3) % 1; r.visible = si === 10; r.scale.setScalar(1.4 + u * 4.0); r.material.opacity = (1 - u) * 0.7; });
    secM.visible = cutIdx.has(si);
    // thermometers + snow (S11)
    thOut.visible = thIn.visible = si === 11;
    const sm = si === 11 && t >= wSummer - 0.1;
    thOut.userData.set(sm ? lerp(0.15, 0.95, prog(t, wSummer, 0.8)) : 0.12 + Math.sin(t * 3) * 0.01);
    thIn.userData.set(sm ? lerp(0.45, 0.62, prog(t, w22 - 0.2, 0.6)) : 0.45);
    snow.visible = si === 11 && !sm || (si === 3 && frost > 0.05);

    // lattice + paper (S12+)
    const lk2 = prog(t, T0(12) + 0.2, 1.6, ease.linear);
    const facadeOn = t >= T0(12);
    facade.visible = facadeOn && si !== 15 && si !== 16;
    bars.forEach(b => { const q = t >= T0(13) ? 1 : ease.out(clamp((lk2 - b.userData.o) * 3)); b.scale.copy(b.userData.base).multiplyScalar(Math.max(0.001, q)); b.visible = q > 0.01; });
    heroFrame.scale.setScalar(Math.max(0.001, ease.out(clamp(lk2 * 3))));
    door.visible = boards[0].visible = boards[1].visible = lk2 > 0.25;
    paperM.opacity = t >= T0(13) ? 1 : prog(t, wPaper12 - 0.2, 0.7);
    paper.geometry = t >= wThrough - 0.05 ? paperGeoHole : paperGeo;
    paperM.emissiveIntensity = si === 13 ? 1.5 : 0.12 + 0.1 * goldK;
    cuts.forEach(c => { const q = t >= T0(14) ? 1 : si === 13 ? popK(t, wRed + (c.position.x + 1.2) * 0.12, 0.3) : 0; kit.popScale(c, q); });
    beamM.opacity = si === 13 ? 0.4 * prog(t, T0(13) + 0.2, 0.8) * (0.85 + 0.15 * Math.sin(t * 5)) : 0; beams.forEach(b => (b.visible = beamM.opacity > 0.01));
    facadeM.emissiveIntensity = 0.08 + 0.25 * goldK;

    // Gus gag (S14) and ending (S20)
    let gOn = false;
    if (si === 14) {
      gOn = true; gus.scale.setScalar(0.5);
      const hov = new THREE.Vector3(HOLE.x + 0.05, HOLE.y - 0.52, 0.28);
      const kIn = prog(t, T0(14), wKnock - T0(14) + 0.1, ease.out);
      const p = new THREE.Vector3(lerp(3.2, hov.x, kIn), lerp(3.4, hov.y, kIn), lerp(2.6, hov.z, kIn));
      const tap = t > wKnock && t < wPunch - 0.1 ? Math.max(0, Math.sin((t - wKnock) * 18)) * 0.16 : 0;
      p.z -= tap;
      const dash = clamp((t - (wPunch + 0.15)) / 0.35);
      p.z -= dash * 1.6; p.y += dash * 0.05;
      gus.position.copy(p); gus.rotation.set(0, Math.PI / 2, tap * 2.0 - dash * 0.25);
      gus.userData.flap(t, true); if (p.z < -1.0) gOn = false;
      shreds.forEach(s => { const tt = t - (wPunch + 0.35); s.m.visible = tt > 0 && tt < 1.6; if (!s.m.visible) return; s.m.position.set(HOLE.x + s.d.x * tt * 0.6, HOLE.y + s.d.y * tt - 1.2 * tt * tt, -0.47 + s.d.z * tt * 0.5); s.m.rotation.set(s.r + tt * 7, s.r + tt * 5, 0); });
    } else shreds.forEach(s => (s.m.visible = false));
    holeBack.visible = t >= wThrough - 0.05 && si >= 14 && si !== 15 && si !== 16; peeker.visible = si === 14 && t > wThrough + 0.35; peeker.userData.walk(t, false); peeker.userData.body.position.y = si === 14 ? 0.0 + 0.04 * Math.sin(t * 6) : 0;
    if (si === 20) {
      gOn = true; gus.scale.setScalar(GS); gus.position.copy(GUS); gus.position.y += Math.abs(Math.sin(t * 4.5)) * 0.03;
      gus.rotation.set(0, GUS_RY + Math.sin(t * 2.0) * 0.1, 0); gus.userData.flap(t, false);
    }
    gus.visible = gOn;

    // kang + flue (S15-S16)
    const kOn = si === 15 || si === 16;
    flueRods.forEach((r, k) => kit.growRod(r, kOn ? clamp((prog(t, wSmoke - 0.2, 1.4, ease.linear) * flueRods.length) - k) : 0));
    embers.forEach((e, k) => { e.visible = kOn && t > wSmoke; if (!e.visible) return; const d = ((t - wSmoke) * 2.2 + k / embers.length * FL) % FL; e.position.copy(flueAt(d)); e.scale.setScalar(0.8 + 0.4 * Math.sin(t * 9 + k)); });
    fireM.emissiveIntensity = 1.6 + 0.6 * Math.sin(t * 17); fire.scale.set(1, 1 + 0.25 * Math.sin(t * 13), 1);
    kangM.emissive.setRGB(0.5 * prog(t, wWarms - 0.3, 0.9) * (si === 16 ? 1 : 0), 0.12 * (si === 16 ? prog(t, wWarms - 0.3, 0.9) : 0), 0);
    steam.forEach((m, k) => { const u = ((t * 0.7 + k / steam.length) % 1); m.visible = si === 16 || si === 15; m.position.set(-1.0 + Math.sin(k * 2.1 + t) * 0.12, 1.05 + u * 1.6, -3.85 + Math.cos(k * 1.7) * 0.12); m.scale.setScalar(0.5 + u * 1.5); m.material.opacity = 0.6 * (1 - u); });
    chimneyTop.visible = true;
    sleeper.visible = si === 16 && t > wWarms; if (sleeper.visible) { const lk3 = prog(t, wWarms, 0.7); sleeper.rotation.set(0, 0, 0); sleeper.userData.body.rotation.x = lk3 * Math.PI / 2 * 0.9; sleeper.position.y = 0.76 + lk3 * 0.1; sleeper.userData.walk(t, false); }
    quilt.position.y = 0.76;
    bed.visible = bedQ.visible = si === 7;

    // finale: caps pop row by row, terrace life
    const fin = t >= T0(17);
    caves.forEach(c => { const a = T0(17) + 0.2 + c.k * 0.55 + (c.x + 66) / 132 * 0.9; const q = fin ? clamp((t - a) / 0.35) : 0; c.cap.visible = q < 1; c.cap.scale.set(Math.max(0.001, 1 - q), Math.max(0.001, 1 - q), 1); c.cap.position.y = c.T.y0 + q * 1.5; c.f.visible = c.fr.visible = q > 0; });
    life.visible = fin;
    if (fin) {
      walkers.forEach(w => { const u = Math.sin(t * w.sp / w.span * 2 + w.x0) * w.span; w.v.position.set(w.x0 + u, w.y, w.z); w.v.rotation.y = Math.cos(t * w.sp / w.span * 2 + w.x0) * w.sp > 0 ? 0 : Math.PI; w.v.userData.walk(t); });
      tDonkeys.forEach((d, k) => { d.position.x = -20 + k * 22 + Math.sin(t * 0.3 + k) * 3; d.rotation.y = Math.cos(t * 0.3 + k) > 0 ? 0 : Math.PI; d.userData.walk(t); });
      cloths.forEach((c, k) => (c.rotation.x = Math.sin(t * 2.2 + k) * 0.25));
      smoke.forEach(s => { const u = (t * 0.35 + s.ph) % 1; s.m.position.set(s.c.position.x + u * 1.2, s.c.position.y + 1.2 + u * 4, s.c.position.z); s.m.scale.setScalar(0.5 + u * 1.6); s.m.material.opacity = 0.55 * (1 - u); });
    }
    folk.forEach(f => { const x = f.x0 + ((t * f.sp + 400) % 80) - 40; f.v.position.set(x, 0, f.z); f.v.rotation.y = f.sp > 0 ? 0 : Math.PI; f.v.userData.walk(t); f.v.visible = !(si === 6 && Math.abs(x) < 6); });
    vDonkey.position.x = -8 + Math.sin(t * 0.2) * 6; vDonkey.rotation.y = Math.cos(t * 0.2) > 0 ? 0 : Math.PI; vDonkey.userData.walk(t);
    wall.visible = t >= T0(17);
    passers.forEach((v) => { const k = 1; v.visible = si === 19 || si === 9; if (si === 9) { v.position.set(4.5 - (t - T0(9)) * 2.2, 0, 2.4); v.rotation.y = Math.PI; v.userData.walk(t * 1.4); return; } const x = -3.8 - Math.max(0, t - T0(20)) * 1.3 + (t < T0(20) ? 6 - (t - T0(19)) * 1.3 : 0); v.position.set(x, 0, k ? 1.0 : 5.0); v.rotation.y = k ? Math.PI : 0; v.userData.walk(t); });
  });

  // ---------------- camera ----------------
  const GS = 0.64;
  const GUS = new THREE.Vector3(0.7, 1.06, 3.0);
  const camDirG = new THREE.Vector3(0.55, 0, 1).normalize();
  const GUS_RY = Math.atan2(-camDirG.z, camDirG.x) - 1.0;
  const tmpCam = camera.clone();
  const aimAt = (pos, target, ox, oy) => {
    let L = target.clone();
    for (let it = 0; it < 5; it++) {
      tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.fov = 50; tmpCam.updateProjectionMatrix();
      const p = target.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(25));
      const rgt = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 1);
      L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
    }
    return [L.x, L.y, L.z];
  };
  const _fw = new THREE.Vector3(), _c = new THREE.Vector3();
  const band = (oy, h) => (oy < 0.2 && oy + h > -0.2 ? (oy + h / 2 > 0 ? 0.22 : -0.2 - h) : oy);
  const post = (t, cam) => {
    { const w = [8, 9, 11, 15].includes(shotI) ? 0.012 : 0.006; cam.rotateY(Math.sin(t * 1.9) * w + Math.sin(t * 3.7 + 1) * w * 0.5); cam.rotateX(Math.sin(t * 2.3 + 2) * w * 0.7); cam.updateMatrixWorld(); }
    hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy));
    if (bubbleK.visible) { const [x, y] = toNDC(cam, new THREE.Vector3(HOLE.x, HOLE.y + 0.3, -0.45)); hudPlace(bubbleK, cam, clamp(x - 0.05, -0.8, 0.25), band(y + 0.05, 0.2)); }
    if (bubbleN.visible) { gus.updateMatrixWorld(true); const [x, y] = toNDC(cam, gus.localToWorld(new THREE.Vector3(0.68, 1.2, 0))); hudPlace(bubbleN, cam, clamp(x - 0.27, -0.85, 0.45), Math.min(y - 0.08, -0.36)); }
    cam.getWorldDirection(_fw);
    _c.copy(cam.position).addScaledVector(_fw, 5);
    const si = shotI;
    dust.visible = si !== 13; dust.userData.update(t, _c, 9, si === 0 ? 0.6 : 0.32, [0.9, 0.3, 0.2], 0.6);
    if (snow.visible) snow.userData.update(t, si === 3 ? new THREE.Vector3(HX, 4, HZ + 2) : new THREE.Vector3(_c.x, 3, Math.max(4.2, _c.z)), si === 3 ? 10 : 7, 0.55, [0.2, -1.6, 0.1], 0.5);
    dustStream.visible = si === 4; if (dustStream.visible) dustStream.userData.update(t, _c.clone().addScaledVector(_fw, 4), 22, 1.1, [7, -0.6, 0], 0.8);
    const f = cam.position.clone().addScaledVector(_fw, 25);
    sun.target.position.set(f.x, 0, f.z); sun.target.updateMatrixWorld();
    sun.position.set(f.x + 120 + 120 * goldK, 200 - 140 * goldK, f.z + 140);
  };
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.22 }), post);
  // S0 hook: run low and fast up the gully, past the farmer, donkey and scrub
  dir.follow(0, t => { const x = -40 + 13.5 * t; return { pos: [x, 1.0 + Math.sin(t * 2.4) * 0.12, GZ + 2.6], look: [x + 4.5, 1.2, GZ - 1.6] }; });
  // S1 naive house assembles
  dir.add({ t0: T0(1), orbit: { center: [HX, 1.4, HZ], radius: 13, radius2: 9.5, height: 5, height2: 3.2, a0: 0.75, a1: -0.55, lookY: 0.4 }, ease: ease.linear, push: 0, drift: 0 })
  // two-phase follow shots (one shot spanning two sentences): Director-style segments blended at tb
  const segCam = (t, a, b, F, Tt, drift = 0.3, push = 0.12) => {
    const u = clamp((t - a) / (b - a)), k = ease.cruise(u);
    const pos = new THREE.Vector3(...F.pos).lerp(new THREE.Vector3(...Tt.pos), k), look = new THREE.Vector3(...F.look).lerp(new THREE.Vector3(...Tt.look), k);
    const rel = pos.clone().sub(look).applyAxisAngle(new THREE.Vector3(0, 1, 0), drift * (u - 0.5)).multiplyScalar(1 - push * u);
    return [look.clone().add(rel), look];
  };
  const dual = (A, B, tb) => (t) => {
    const [pa, la] = segCam(t, ...A), [pb, lb] = segCam(t, ...B), k = prog(t, tb - 0.2, 0.8, ease.inOut);
    return { pos: pa.lerp(pb, k).toArray(), look: la.lerp(lb, k).toArray() };
  };
  // S2-S3 bare land and the log; then the house bakes and freezes
  dir.follow(T0(2), dual([T0(2), T1(2), { pos: [HX - 17, 3.6, HZ + 13], look: [HX + 3, 1.2, HZ - 2] }, { pos: [HX - 4, 2.0, HZ + 9.5], look: [HX + 5, 1.4, HZ - 3] }, 0.6],
    [T0(3) - 0.3, T1(3), { pos: [HX - 7, 3.6, HZ + 12], look: [HX, 1.8, HZ] }, { pos: [HX + 11, 3.0, HZ + 6], look: [HX, 1.6, HZ] }, 0.5], T0(3)));
  // S4 the ground itself: wind-blown dust, cliff rises
  dir.add({ t0: T0(4), from: { pos: [-18, 1.6, 20], look: [2, 4, 0.6] }, to: { pos: [-4, 3.5, 11], look: [4, 6, 0.6] }, push: 0, drift: 0.5 });
  // S5 tilt up the gully wall: 300 m
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [8 + 2.5 * k, lerp(1.6, 26, k), GZ + 3.0], look: [12 + 3 * k, lerp(5, 34, k), GZ - 4.5] }; });
  // S6 dig sideways into the cliff
  dir.add({ t0: T0(6), from: { pos: [-5.0, 2.6, 6.5], look: [0, 1.3, -1] }, to: { pos: [4.2, 1.9, 4.2], look: [0, 1.2, -2] }, push: 0, drift: 0.3 });
  // S7-S8 flat ceiling crumbles; arch carved, arrows flow
  dir.follow(T0(7), dual([T0(7), T1(7), { pos: [-3.6, 1.6, 4.6], look: [0, 1.6, -2] }, { pos: [2.8, 2.0, 3.2], look: [0, 1.7, -2] }, 0.3],
    [T0(8) - 0.3, T1(8), { pos: [5.0, 4.4, 6.0], look: [0, 3.3, 0] }, { pos: [-4.6, 2.6, 4.8], look: [0, 2.8, 0] }, 0.5], T0(8)));
  // S9 dimensions
  dir.add({ t0: T0(9), from: { pos: [5.0, 3.0, 7.0], look: [0, 1.3, -2] }, to: { pos: [-2.4, 1.9, 4.6], look: [0, 1.2, -2.6] }, push: 0, drift: 0.45 });
  // S10-S11 cutaway: earth blanket, then thermometers
  dir.follow(T0(10), dual([T0(10), T1(10), { pos: [11.5, 6.5, 8.5], look: [-0.6, 3.0, -3.8] }, { pos: [6.4, 3.6, 3.0], look: [-0.6, 2.4, -3.8] }, 0.4],
    [T0(11) - 0.3, T1(11), { pos: [7.4, 3.4, 5.6], look: [-0.2, 1.4, -2.6] }, { pos: [4.6, 2.0, 2.2], look: [-0.4, 1.3, -3.4] }, 0.65], T0(11)));
  // S12 lattice grows across the arch
  dir.add({ t0: T0(12), from: { pos: [4.6, 2.0, 5.6], look: [0, 1.7, -0.5] }, to: { pos: [-2.4, 2.1, 3.4], look: [0, 1.7, -0.5] }, push: 0, drift: 0.3 })
  // S13 inside looking out at the glowing paper
    .add({ t0: T0(13), from: { pos: [0.7, 1.45, -6.8], look: [0, 1.8, 0] }, to: { pos: [-0.4, 1.7, -4.4], look: [0, 1.8, 0] }, push: 0, drift: 0.15 })
  // S14 Gus knocks
    .add({ t0: T0(14), from: { pos: [4.2, 2.8, 4.6], look: [0.6, 2.0, -0.4] }, to: { pos: [1.2, 2.4, 2.3], look: [0.7, 2.1, -0.5] }, push: 0, drift: 0.45 });
  // S15-S16 cutaway: track along the kang and flue, then back to the warm bed
  dir.follow(T0(15), dual([T0(15), T1(15), { pos: [2.5, 2.1, -0.5], look: [-0.8, 0.8, -1.5] }, { pos: [1.7, 1.6, -5.2], look: [-0.8, 0.8, -4.3] }, 0.15, 0],
    [T0(16) - 0.3, T1(16), { pos: [2.2, 2.0, -5.0], look: [-0.8, 0.9, -2.8] }, { pos: [3.2, 1.9, -0.2], look: [-0.8, 0.8, -2.2] }, 0.3, 0], T0(16)));
  // S17-S18 the cave village
  dir.add({ t0: T0(17), orbit: { center: [0, 10, -8], radius: 34, radius2: 22, height: 13, height2: 6, a0: 0.95, a1: -0.25, lookY: 1 }, ease: ease.linear, push: 0, drift: 0 });
  dir.follow(T0(18), (t, u) => { const x = lerp(-34, -16, u); return { pos: [x, 12.4, -2.4], look: [x + 7, 11.4, -9.5] }; });
  // S19 golden hero
  dir.add({ t0: T0(19), from: { pos: [22, 11, 34], look: [0, 9, 1] }, to: { pos: [5, 5, 17], look: [0, 7.5, 1] }, push: 0, drift: 0.3 });
  // S20 Gus on the wall, camera closing in alongside
  const gc = GUS.clone().add(new THREE.Vector3(0, 0.6 * GS, 0));
  dir.follow(T0(20), (t, u) => {
    const d = lerp(5.8, 4.6, u);
    const cd = camDirG.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), lerp(0.45, -0.4, u));
    const pos = gc.clone().addScaledVector(cd, d).add(new THREE.Vector3(0, 0.9 + 0.1 * d, 0));
    return { pos: [pos.x, pos.y, pos.z], look: aimAt([pos.x, pos.y, pos.z], gc, -0.12, -0.47) };
  });

  // blocking check on fixed shots
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (!s.from) return; for (const u of [0, 0.5, 1]) { const p = s.from.pos.map((v, k) => lerp(v, s.to.pos[k], u)), l = s.from.look.map((v, k) => lerp(v, s.to.look[k], u)); const cut = [10, 11, 15, 16].some(j => Math.abs(s.t0 - T0(j)) < 1e-6); const bl = cut ? blockers.filter(m => { let o = m; while (o) { if (o === cutG) return false; o = o.parent; } return true; }) : blockers; if (!kit.isClear(bl, p, l, 2)) console.error(`yaodong: shot ${i} blocked at u=${u}`); } });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  dir.punch([wMinus, wTimber, wWinter, wDust, w300, wCliffs, wDig, wCrumble, wArch, wSqueeze, wW, wE, wBlanket, wM20, w22, wLattice, wRed, wPunch, wKang, wWarms, wStack, wMillions, T0(19) + 0.5].map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: BK.a, type: 'pop' }, { t: BN.a, type: 'pop' }, { t: wCrumble + 0.6, type: 'thud' }, { t: wDig, type: 'thud' }, { t: wPunch + 0.4, type: 'ding' }, { t: wArch, type: 'ding' }, { t: T0(19) + 0.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

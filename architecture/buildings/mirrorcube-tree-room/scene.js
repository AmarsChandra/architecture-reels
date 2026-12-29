// The Mirrorcube (tree room, Swedish Lapland) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFollow, screenPlace, toScreen, inst, mossTexture, barkTexture, needleTexture, plyTexture, filmTexture, zebraTexture, folk, reindeer, smallBird, rectsMinus, rectGeo, sagPoint } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi, renderer = stage.renderer;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const IN = (t, i, j = i) => t >= T0(i) && t < (S[j + 1] ? T0(j + 1) : 1e9);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const shadowed = m => { m.castShadow = m.receiveShadow = true; return m; };

  // ---------------- materials ----------------
  const barkTex = barkTexture(3); barkTex.repeat.set(2, 6);
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 });
  const needleTex = needleTexture(5); needleTex.repeat.set(4, 3);
  const crownMat = new THREE.MeshStandardMaterial({ map: needleTex, roughness: 0.95, flatShading: true });
  const plyTex = plyTexture(11); plyTex.repeat.set(1, 1);
  const plyMat = new THREE.MeshStandardMaterial({ map: plyTex, roughness: 0.8 });
  const alu = kit.mat(0x9aa3ab, { metalness: 0.6, roughness: 0.35 });
  const rope = kit.mat(0xc8b07a), plankMat = kit.mat(0x8a6a48), dark = kit.mat(0x1d2024);

  // ---------------- ground + hills ----------------
  const gTex = mossTexture(7); gTex.repeat.set(3000 / 9, 3000 / 9);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.97 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const hillMat = kit.mat(0x3e5a3a);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + 0.2, r = 330 + (k % 3) * 70; const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillMat); h.scale.set(120 + (k % 4) * 30, 40 + (k % 5) * 10, 110); h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(h); }

  // ---------------- key sites ----------------
  const CB = 5, H = 2, CY = CB + H;                     // cube floor height, half size
  const NV = V3(-38, 0, 22);                            // naive hut clearing
  const NP = V3(10.5, 0, 1.1);                          // neighbour pine with the bridge platform
  const GT = V3(-1.4, 0, 6.6);                          // Gus's pine (S12-S13)
  const PA = V3(-30, 0, -26), PB = V3(-6, 0, -5);       // hook path
  const segDist = (x, z, a, b) => { const abx = b.x - a.x, abz = b.z - a.z, k = clamp(((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)); return Math.hypot(x - a.x - abx * k, z - a.z - abz * k); };
  const keep = (x, z) => Math.hypot(x, z) > 10 && Math.hypot(x - NV.x, z - NV.z) > 10 && segDist(x, z, PA, PB) > 1.3 && !(x > -22 && x < 12 && z > -2 && z < 14) && !(x > -30 && x < 0 && Math.abs(z - 0.8) < 2.5);

  // ---------------- forest (instanced pines) ----------------
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.2, 1, 7).translate(0, 0.5, 0);
  const crownGeo = mergeGeometries([0, 1, 2, 3, 4].map(j => new THREE.ConeGeometry(0.5 - j * 0.08, 0.2, 8).translate(0, 0.52 + j * 0.1, 0)));
  const trees = [];
  { const r = rng(17);
    for (let x = -220; x < 220; x += 4.2) for (let z = -220; z < 220; z += 4.2) {
      const d = Math.hypot(x, z); if (d > 60 && r() < Math.min(0.75, (d - 60) / 160)) { r(); r(); continue; }
      const px = x + (r() - 0.5) * 3.4, pz = z + (r() - 0.5) * 3.4;
      if (!keep(px, pz)) continue;
      trees.push([px, pz, 14 + r() * 10, 3.2 + r() * 1.8, r() * 6]);
    }
    // close trunks along the hook path (just outside the keep-out) for parallax
    for (let k = 0; k < 16; k++) { const p = PA.clone().lerp(PB, k / 15 + (r() - 0.5) * 0.03), n = V3(-(PB.z - PA.z), 0, PB.x - PA.x).normalize(), s = k % 2 ? 1 : -1; trees.push([p.x + n.x * s * (1.6 + r()), p.z + n.z * s * (1.6 + r()), 15 + r() * 8, 3.4 + r(), r() * 6]); }
  }
  const NTR = trees.length;
  const trunkI = inst(scene, trunkGeo, barkMat, NTR), crownI = inst(scene, crownGeo, crownMat, NTR);
  trees.forEach(([x, z, h, w, ry], i) => {
    dm.position.set(x, 0, z); dm.rotation.set(0, ry, 0); dm.scale.set(1.5 + h * 0.03, h, 1.5 + h * 0.03); dm.updateMatrix(); trunkI.setMatrixAt(i, dm.matrix);
    dm.scale.set(w, h, w); dm.updateMatrix(); crownI.setMatrixAt(i, dm.matrix);
  });
  // undergrowth: blueberry bushes, rocks, ferns, fallen logs (instanced, denser near the action)
  {
    const gr = rng(41), NB = 6000;
    const bush = inst(scene, new THREE.IcosahedronGeometry(0.32, 0), kit.mat(0x35562e, { flatShading: true }), NB, false);
    const rock = inst(scene, new THREE.DodecahedronGeometry(0.4, 0), kit.mat(0x8c8a84, { flatShading: true }), 700, false);
    const fern = inst(scene, new THREE.ConeGeometry(0.28, 0.5, 5).translate(0, 0.25, 0), kit.mat(0x6f9a3e, { flatShading: true }), NB, false);
    const zones = [[-40, -36, 14, 16], [-50, 10, -26, 34], [-20, -10, 16, 16], [-70, -70, 70, 70]];
    for (let i = 0; i < NB; i++) {
      const [x0, z0, x1, z1] = zones[i % zones.length], x = x0 + gr() * (x1 - x0), z = z0 + gr() * (z1 - z0);
      const bad = Math.hypot(x, z) < 1.2 || Math.hypot(x - NV.x, z - NV.z) < 4 || segDist(x, z, PA, PB) < 0.6;
      dm.position.set(x, 0.05, z); dm.rotation.set(0, gr() * 6, 0); dm.scale.setScalar(bad ? 1e-4 : 0.6 + gr() * 0.9); dm.updateMatrix(); bush.setMatrixAt(i, dm.matrix);
      dm.position.set(x + (gr() - 0.5) * 3, 0, z + (gr() - 0.5) * 3); dm.scale.setScalar(bad ? 1e-4 : 0.6 + gr() * 0.8); dm.updateMatrix(); fern.setMatrixAt(i, dm.matrix);
      if (i < 700) { dm.position.set(x + (gr() - 0.5) * 4, 0.05, z + (gr() - 0.5) * 4); dm.scale.set(0.6 + gr() * 1.4, 0.4 + gr() * 0.6, 0.6 + gr() * 1.2); dm.updateMatrix(); rock.setMatrixAt(i, dm.matrix); }
    }
    for (const [x, z, a, l] of [[-14, -20, 0.6, 5], [-24, -10, 2.0, 4], [6, -12, 1.2, 5], [-8, 16, 0.2, 4], [-46, 28, 1.7, 4]]) { const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, l, 7), barkMat)); m.rotation.set(0, a, Math.PI / 2); m.position.set(x, 0.22, z); scene.add(m); }
  }
  // individual pines (hero, neighbour, Gus's)
  const pine = (p, h, w, rTop = 0.14, rBot = 0.34, crown0 = 0.5) => {
    const g = new THREE.Group(); g.position.copy(p); scene.add(g);
    const tr = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 12).translate(0, h / 2, 0), barkMat)); g.add(tr);
    const cr = shadowed(new THREE.Mesh(crownGeo, crownMat)); cr.scale.set(w, h / (1 - crown0) * 0.5, w); cr.position.y = h - cr.scale.y * 1.02; g.add(cr);
    g.userData = { tr, cr }; return g;
  };
  const heroPine = pine(V3(0, 0, 0), 22, 4.0, 0.14, 0.34, 0.3);
  const npPine = pine(NP, 19, 4.4, 0.13, 0.3);
  const gPine = pine(GT, 18, 4.2, 0.12, 0.3);
  const gBranch = kit.rod(scene, [GT.x, 6.85, GT.z], [1.6, 6.82, 4.3], 0.07, 0, { material: barkMat });
  for (const [a, b] of [[[0.4, 6.83, 5.2], [0.8, 7.2, 5.7]], [[1.3, 6.82, 4.53], [1.8, 7.15, 4.85]]]) kit.rod(scene, a, b, 0.035, 0, { material: barkMat });

  // ---------------- naive hut clearing (S1-S2) ----------------
  const nvTrees = [], stumps = [];
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2 + 0.3, r = 4.5 + (k % 3) * 1.3, p = V3(NV.x + Math.cos(a) * r, 0, NV.z + Math.sin(a) * r);
    const g = pine(p, 15 + (k % 4) * 2, 3.6); g.userData.a = a; nvTrees.push(g);
    const s = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.5, 10).translate(0, 0.25, 0), kit.mat(0xd8b88a))); s.position.copy(p); s.visible = false; scene.add(s); stumps.push(s);
  }
  const hutMat = kit.mat(0x9c3b2c, { unique: true }), hutRoof = kit.mat(0x3a3430), hutTrim = kit.mat(0xf2eee4);
  const makeHut = (parent, stilts) => {
    const g = new THREE.Group(); parent.add(g);
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [3.4, 2.4, 3.4], 0, [0, 0, 0], { material: hutMat });
    for (const s of [1, -1]) { const r = kit.box(body, [3.9, 0.14, 2.2], 0, [0, 2.75, s * 0.88], { material: hutRoof, center: true }); r.rotation.x = s * 0.62; }
    kit.box(body, [0.9, 1.6, 0.06], 0, [0.6, 0, 1.72], { material: hutTrim });
    kit.box(body, [0.7, 0.6, 0.06], 0, [-0.8, 1.1, 1.72], { material: hutTrim });
    const legs = [];
    if (stilts) for (const [x, z] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) { const p = new THREE.Group(); p.position.set(x, 0, z); g.add(p); kit.box(p, [0.22, 3, 0.22], 0x6a4a30, [0, -3, 0]); legs.push(p); }
    g.userData = { body, legs }; return g;
  };
  const nvHut = makeHut(scene, true); nvHut.position.set(NV.x, 3, NV.z);
  const heroHut = makeHut(scene, true); heroHut.visible = false;

  // ---------------- the Mirrorcube ----------------
  const cubeCamRT = new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cubeCam = new THREE.CubeCamera(0.5, 1200, cubeCamRT); cubeCam.position.set(0, CY, 0); scene.add(cubeCam);
  const cubeG = new THREE.Group(); cubeG.position.set(0, CB, 0); scene.add(cubeG);
  const liningG = new THREE.Group(); cubeG.add(liningG);
  const frameG = new THREE.Group(); cubeG.add(frameG);
  const filmMat = new THREE.MeshBasicMaterial({ map: filmTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide });
  filmMat.map.repeat.set(3, 3);
  const zebraMat = new THREE.MeshBasicMaterial({ map: zebraTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide });
  zebraMat.map.repeat.set(1.3, 1.3);
  const FACES = [
    { n: 'pz', rot: [0, 0, 0], holes: [[0.1, 1.7, -1.0, 0.8]] },
    { n: 'px', rot: [0, Math.PI / 2, 0], holes: [[-1.6, -0.6, -2, 0.4], [0.3, 1.6, -0.5, 1.0]] },
    { n: 'nz', rot: [0, Math.PI, 0], holes: [[0.0, 1.6, -0.6, 1.0]] },
    { n: 'nx', rot: [0, -Math.PI / 2, 0], holes: [[-1.2, 0.4, -0.6, 1.0]] },
    { n: 'bot', rot: [Math.PI / 2, 0, 0], holes: [[-0.36, 0.36, -0.36, 0.36]], noPane: true, noLining: true },
  ];
  const films = [];
  const faces = FACES.map((F, fi) => {
    const mm = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.04, envMap: cubeCamRT.texture, emissive: 0xffffff, emissiveIntensity: 0 });
    const fM = new THREE.Group(); fM.position.set(0, H, 0); fM.rotation.set(...F.rot); cubeG.add(fM);
    const fL = new THREE.Group(); fL.position.set(0, H, 0); fL.rotation.set(...F.rot); liningG.add(fL);
    const inner = new THREE.Group(); inner.position.z = H + 0.012; fM.add(inner);
    const addFilm = (m, geo) => { const f = new THREE.Mesh(geo, filmMat); f.position.z = 0.012; f.renderOrder = 2; m.add(f); films.push(f); };
    for (const r of rectsMinus([-H, H, -H, H], F.holes)) {
      const geo = rectGeo(r, H), m = new THREE.Mesh(geo, mm); m.receiveShadow = true; inner.add(m); addFilm(m, geo);
      if (!F.noLining) { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(r[1] - r[0], r[3] - r[2], 0.16), plyMat)); b.position.set((r[0] + r[1]) / 2, (r[2] + r[3]) / 2, H - 0.08); fL.add(b); }
    }
    const panes = [];
    if (!F.noPane) for (const h of F.holes) {
      const piv = new THREE.Group(); piv.position.set(h[0], 0, 0); inner.add(piv);
      const geo = rectGeo(h, H), m = new THREE.Mesh(geo, mm); m.position.x = -h[0]; piv.add(m); addFilm(m, geo); panes.push(piv);
      // thin aluminium sash around each opening
      for (const [a, b] of [[[h[0], h[2]], [h[1], h[2]]], [[h[0], h[3]], [h[1], h[3]]], [[h[0], h[2]], [h[0], h[3]]], [[h[1], h[2]], [h[1], h[3]]]]) kit.rod(fL, [a[0], a[1], H + 0.01], [b[0], b[1], H + 0.01], 0.025, 0, { material: alu });
    }
    return { F, fM, fL, inner, mm, panes };
  });
  const facePZ = faces[0];
  // floor + roof lining
  const floor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4, 0.16, 4), plyMat)); floor.position.set(0, 0.08, 0); liningG.add(floor);
  const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4.04, 0.16, 4.04), plyMat)); roof.position.set(0, 2 * H - 0.08, 0); liningG.add(roof);
  // aluminium edges
  const E = H + 0.03, edges = [];
  for (const [a, b] of [[[-E, 0, -E], [E, 0, -E]], [[-E, 0, E], [E, 0, E]], [[-E, 0, -E], [-E, 0, E]], [[E, 0, -E], [E, 0, E]],
    [[-E, 4, -E], [E, 4, -E]], [[-E, 4, E], [E, 4, E]], [[-E, 4, -E], [-E, 4, E]], [[E, 4, -E], [E, 4, E]],
    [[-E, 0, -E], [-E, 4, -E]], [[E, 0, -E], [E, 4, -E]], [[-E, 0, E], [-E, 4, E]], [[E, 0, E], [E, 4, E]]]) edges.push(kit.rod(frameG, a, b, 0.06, 0, { material: alu }));
  // trunk clamps (top + bottom), with bolts
  const clamps = [-0.25, 4.25].map(y => { const g = new THREE.Group(); g.position.y = y; frameG.add(g); const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 24), alu)); ring.rotation.x = Math.PI / 2; g.add(ring); for (let k = 0; k < 4; k++) { const b = kit.box(g, [0.12, 0.2, 0.12], 0, [Math.cos(k * 1.57) * 0.45, -0.1, Math.sin(k * 1.57) * 0.45], { material: dark }); } for (const s of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.rod(g, [s[0] * 0.3, 0, s[1] * 0.3], [s[0] * E, y < 0 ? 0.25 : -0.25, s[1] * E], 0.045, 0, { material: alu }); return g; });
  // stay cables from top corners up to the trunk
  const cables = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => kit.rod(scene, [sx * E, CB + 4, sz * E], [sx * 0.2, CB + 9.5, sz * 0.2], 0.03, 0, { material: kit.mat(0x30343a) }));
  // roof terrace railing
  const railG = new THREE.Group(); railG.position.y = 4; cubeG.add(railG);
  { const R = H - 0.12; for (const [a, b] of [[[-R, -R], [R, -R]], [[R, -R], [R, R]], [[R, R], [-R, R]], [[-R, R], [-R, -R]]]) { kit.rod(railG, [a[0], 1.0, a[1]], [b[0], 1.0, b[1]], 0.035, 0, { material: dark }); kit.rod(railG, [a[0], 0.5, a[1]], [b[0], 0.5, b[1]], 0.02, 0, { material: dark }); kit.rod(railG, [a[0], 0, a[1]], [a[0], 1.0, a[1]], 0.035, 0, { material: dark }); } }
  // interior
  const interior = new THREE.Group(); cubeG.add(interior); interior.position.y = 0.16;
  kit.box(interior, [1.5, 0.35, 2.0], 0, [-1.05, 0, -0.75], { material: plyMat });
  kit.box(interior, [1.4, 0.18, 1.9], 0xf4f1ea, [-1.05, 0.35, -0.75]);
  kit.box(interior, [1.2, 0.16, 0.35], 0xdfe7ee, [-1.05, 0.53, -1.5]);
  kit.box(interior, [1.42, 0.08, 1.0], 0x5f8f88, [-1.05, 0.53, -0.2]);
  const bath = kit.box(interior, [1.25, 2.3, 1.2], 0, [1.25, 0, -1.25], { material: plyMat });
  kit.box(interior, [0.6, 1.9, 0.04], 0xcdb48a, [1.0, 0, -0.63]);
  kit.box(interior, [0.8, 0.06, 0.8], 0, [0.85, 0.72, 1.0], { material: plyMat }); kit.box(interior, [0.08, 0.72, 0.08], 0x6a4a30, [0.85, 0, 1.0]);
  for (const [x, z] of [[0.3, 1.0], [1.4, 1.0]]) kit.box(interior, [0.4, 0.45, 0.4], 0x3a5a7a, [x, 0, z]);
  kit.box(interior, [0.5, 0.5, 0.25], 0x2d3a46, [-1.75, 0.6, 0.6]);
  const lamp = new THREE.PointLight(0xffd6a0, 0, 9, 1.4); lamp.position.set(0, 3.4, 0); cubeG.add(lamp);
  const roofPeople = [0x2d6aa8, 0xd8743a].map((c, k) => { const p = folk(kit, cubeG, c, k + 30, { hat: k ? 0x2a2a2a : null }); p.position.set(k ? 0.8 : -0.9, 4.0, k ? -0.6 : 0.7); p.rotation.y = k ? 2.4 : -0.8; p.visible = false; return p; });
  const guestWin = folk(kit, cubeG, 0x3a7a5a, 40); guestWin.position.set(0.9, 0.16, 1.45); guestWin.rotation.y = -Math.PI / 2; guestWin.visible = false;
  // dimension line under the cube (S6)
  const dimG = new THREE.Group(); scene.add(dimG);
  const dimM = kit.mat(0xffd34d, { emissive: 0xffb000, emissiveIntensity: 0.6 });
  const dimLine = kit.rod(dimG, [-2.05, CB - 0.45, 2.4], [2.05, CB - 0.45, 2.4], 0.05, 0, { material: dimM });
  const dimTicks = [-2.05, 2.05].map(x => kit.rod(dimG, [x, CB - 0.7, 2.4], [x, CB - 0.2, 2.4], 0.05, 0, { material: dimM }));
  const dimV = kit.rod(dimG, [2.4, CB, 2.4], [2.4, CB + 4, 2.4], 0.05, 0, { material: dimM });

  // ---------------- props ----------------
  const drill = new THREE.Group(); scene.add(drill); drill.visible = false;
  kit.box(drill, [0.55, 0.26, 0.24], 0xf2b632, [0, -0.13, 0]); kit.box(drill, [0.16, 0.4, 0.2], 0x2d3138, [-0.12, -0.5, 0]);
  { const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), kit.mat(0xb8bec4, { metalness: 0.6 })); bit.rotation.z = Math.PI / 2; bit.position.x = -0.5; drill.add(bit); }
  const pulse = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 28), kit.mat(0x7dff8a, { emissive: 0x3cff5a, emissiveIntensity: 1.2, transparent: true, opacity: 0.9 })); pulse.rotation.x = Math.PI / 2; pulse.visible = false; scene.add(pulse);
  const pulse2 = pulse.clone(); scene.add(pulse2);

  // rope bridge from the neighbour platform to the door
  const BA = V3(NP.x - 1.1, CB, 1.1), BB = V3(2.06, CB, 1.1), SAG = 0.45, NPK = 26;
  const bridgeG = new THREE.Group(); scene.add(bridgeG);
  kit.box(bridgeG, [2.4, 0.16, 2.4], 0, [NP.x, CB - 0.16, NP.z], { material: plankMat });
  for (const [x, z] of [[1.1, 1.1], [1.1, -1.1], [-1.1, -1.1]]) kit.rod(bridgeG, [NP.x + x, CB - 3, NP.z + z], [NP.x + x, CB + 1, NP.z + z], 0.06, 0, { material: plankMat });
  const planks = [], railSegs = [], posts = [];
  for (let i = 0; i < NPK; i++) { const k = (i + 0.5) / NPK, p = sagPoint(BA, BB, SAG, k); const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 1.0), plankMat)); b.position.copy(p).add(V3(0, -0.03, 0)); b.rotation.z = -Math.atan2(-SAG * 4 * (1 - 2 * k), BB.x - BA.x) ; bridgeG.add(b); planks.push(b); }
  for (const s of [1, -1]) for (let i = 0; i < NPK; i++) { const a = sagPoint(BA, BB, SAG * 0.8, i / NPK), b = sagPoint(BA, BB, SAG * 0.8, (i + 1) / NPK); railSegs.push({ m: kit.rod(bridgeG, [a.x, a.y + 1.0, a.z + s * 0.55], [b.x, b.y + 1.0, b.z + s * 0.55], 0.025, 0, { material: rope }), k: i / NPK }); railSegs.push({ m: kit.rod(bridgeG, [a.x, a.y - 0.05, a.z + s * 0.52], [b.x, b.y - 0.05, b.z + s * 0.52], 0.02, 0, { material: rope }), k: i / NPK }); if (i % 3 === 0) { const q = sagPoint(BA, BB, SAG, i / NPK), r = sagPoint(BA, BB, SAG * 0.8, i / NPK); posts.push({ m: kit.rod(bridgeG, [q.x, q.y - 0.05, q.z + s * 0.52], [r.x, r.y + 1.0, r.z + s * 0.55], 0.018, 0, { material: rope }), k: i / NPK }); } }
  bridgeG.visible = false;
  const bridgeGuests = [0xd8743a, 0x2d6aa8].map((c, k) => { const p = folk(kit, scene, c, k + 50, { hat: k ? null : 0x2a2a2a }); p.visible = false; return p; });
  const bag = kit.box(scene, [0.45, 0.32, 0.22], 0x3a3f47, [0, 0, 0]);

  // ---------------- life ----------------
  const hiker = folk(kit, scene, 0xd8743a, 3, { hat: 0x2a5a8a }); kit.box(hiker.userData.body, [0.3, 0.5, 0.4], 0x4a5a3a, [-0.33, 0.85, 0]);
  const herd = [0, 1, 2].map(k => reindeer(kit, scene, k * 1.3));
  const flock = [0, 1, 2, 3, 4, 5, 6].map(k => ({ b: (() => { const b = smallBird(kit, scene, k % 2 ? 0x4a3f36 : 0x3b3f4a); b.scale.setScalar(1.4); return b; })(), o: V3((k % 3) * -0.9 - (k > 3 ? 0.6 : 0), ((k * 37) % 5) * 0.25 - 0.5, (k % 4) * 0.7 - 1.0), ph: k * 1.3 }));

  // ---------------- Gus ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const wingsOf = () => gus.children.filter(c => c.userData.side);
  const fold = (on = true) => wingsOf().forEach(c => { c.rotation.x = on ? 0.75 * c.userData.side : 0.15 * c.userData.side; c.scale.set(1, 1, on ? 0.5 : 1); });
  const GB = V3(0.9, 6.9, 4.75);                   // on the branch, facing the +z face window
  const GB_YAW = Math.PI / 2;
  const FK = 0.55, GPb = sagPoint(BA, BB, SAG, FK); const GP = GPb.clone();   // finale: on the bridge planks

  // ---------------- labels ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    pine: lab('UP A PINE', { color: '#fff2c8' }), gone: lab('ALMOST GONE', { color: '#bfe3ff' }), stilts: lab('ON STILTS'), cut: lab('TREES CUT', { color: '#ff9a7a' }), sticks: lab('STICKS OUT', { color: '#ffcf7a' }),
    one: lab('ONE PINE', { color: '#c8ff8a' }), alive: lab('ALIVE', { color: '#9dff9a' }), nodrill: lab('NO DRILLING', { color: '#ffcf7a' }),
    clamps: lab('CLAMPS', { color: '#e6eef5' }), cables: lab('CABLES', { color: '#fff2c8' }), four: lab('4 M CUBE', { color: '#ffd34d' }), box: lab('JUST A BOX', { color: '#ffd9a0' }),
    mirror: lab('MIRROR GLASS', { color: '#e6f4ff' }), vanish: lab('NEARLY GONE', { color: '#bfe3ff' }), birds: lab('WATCH OUT!', { color: '#ff9a7a' }), film: lab('BIRD FILM', { color: '#d9b8ff' }), people: lab('PEOPLE: CLEAR', { color: '#e6f4ff' }),
    ply: lab('PLYWOOD', { color: '#ffd9a0' }), bed: lab('BED FOR 2', { color: '#fff2c8' }), terr: lab('ROOF TERRACE', { color: '#ffe08a' }), view: lab('ALL-ROUND VIEW', { color: '#c8ff8a' }),
    bridge: lab('ROPE BRIDGE', { color: '#ffd9a0' }), arch: lab('2 ARCHITECTS', { color: '#fff2c8' }), y2010: lab('2010', { color: '#ffe08a' }),
    title: lab('MIRRORCUBE'), sub: lab('Tree hotel room'), sub2: lab('Swedish Lapland', { color: '#fff2c8' }),
  };
  const B = { zebra: kit.bubble(scene, 'A zebra?!', [0, 0, 0], 3), excuse: kit.bubble(scene, 'Excuse me?', [0, 0, 0], 3), morning: kit.bubble(scene, 'Good morning!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const pineT = wt(/pine/i, 0, 1.8), goneT = wt(/disappears/i, 0, 3.5);
  const hutT = wt(/hut/i, 1, 1.8), stiltT = wt(/stilts/i, 1, 2.5);
  const cutT = wt(/trees/i, 2, 1.6), sticksT = wt(/sticks/i, 2, 2.8);
  const skipT = wt(/skip/i, 3, 1.2), hangT = wt(/hang/i, 3, 2.2), oneT = wt(/living/i, 3, 3.5);
  const aliveT = wt(/alive/i, 4, 1.8), unharmT = wt(/unharmed/i, 4, 2.8);
  const frameT = wt(/frame/i, 5, 1.0), clampT = wt(/clamps/i, 5, 3.4), cableT = wt(/cables/i, 5, 4.4);
  const cubeT = wt(/cube/i, 6, 0.8), fourT = wt(/four/i, 6, 1.8), trunkT = wt(/trunk/i, 6, 3.4);
  const boxT = wt(/box/i, 7, 2.6);
  const twistT = wt(/twist/i, 8, 0.4), mirT = wt(/mirror/i, 8, 2.2);
  const reflT = wt(/reflects/i, 9, 0.3), vanT = wt(/vanish/i, 9, 2.8);
  const birdT = wt(/birds/i, 10, 3.2), invT = wt(/invisible/i, 10, 1.2);
  const lamT = wt(/laminated/i, 11, 1.6), seeT = wt(/see/i, 11, 3.0), peopleT = wt(/people/i, 11, 3.6);
  const gusT = wt(/gus/i, 12, 1.2), glowT = wt(/glows/i, 12, 2.0), zebT = wt(/zebra/i, 12, 3.2);
  const polT = wt(/politely/i, 13, 0.2), opensT = wt(/opens/i, 13, 2.6), mornT = wt(/morning/i, 13, 4.2);
  const plyT = wt(/plywood/i, 14, 0.8), bedT = wt(/bed/i, 14, 1.6), twoT = wt(/two/i, 14, 2.0), bathT = wt(/bathroom/i, 14, 2.6), terrT = wt(/terrace/i, 14, 3.4);
  const winT = wt(/windows/i, 15, 0.2), wrapT = wt(/wraps/i, 15, 2.6);
  const ladT = wt(/ladder/i, 16, 0.8), ropeT = wt(/rope/i, 16, 1.3);
  const archT = wt(/architects/i, 17, 1.6), yT = wt(/2010|thousand/i, 17, 3.2);
  const GOLD0 = T0(17);
  const mirStart = k => twistT + 0.5 + k * 0.42;   // per face mirror unfold

  // ---------------- reflections ----------------
  const hideForCapture = [cubeG, heroPine.userData.tr, gus, heroHut, nvHut, drill, pulse, pulse2, dimG, ...cables, ...roofPeople, ...bridgeGuests, bag, ...flock.map(f => f.b)];
  let envKey = '';
  const capture = key => {
    if (key === envKey) return; envKey = key;
    const sprites = []; scene.traverse(o => { if (o.isSprite) sprites.push(o); });
    const hide = [...hideForCapture, ...sprites];
    const vis = hide.map(o => o.visible); hide.forEach(o => (o.visible = false));
    const bg = bridgeG.visible; bridgeG.visible = true;
    cubeCam.update(renderer, scene);
    hide.forEach((o, i) => (o.visible = vis[i])); bridgeG.visible = bg;
  };

  // ---------------- update ----------------
  on(t => {
    const gold = prog(t, GOLD0 - 0.2, 1.4);
    setGolden(gold); sun.intensity = 2.6; hemi.intensity = 1.5 - 0.5 * gold;
    if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon);
    if (t >= T0(8) - 0.2) capture(gold > 0.5 ? 'g' : 'd');
    const focus = t < T0(1) ? V3(-14, 0, -12) : t < T0(3) ? NV : V3(2, 0, 2);
    sun.target.position.copy(focus); sun.position.set(focus.x + 120 + 120 * gold, 200 - 140 * gold, focus.z + 140);

    // ---- hook life ----
    const hk = t < T0(1);
    hiker.visible = hk; herd.forEach(r => (r.visible = hk));
    if (hk) {
      const d = PB.clone().sub(PA).normalize(), n = V3(-d.z, 0, d.x);
      const hp = PA.clone().lerp(PB, 0.55).addScaledVector(d, -t * 1.3).addScaledVector(n, 0.9);
      hiker.position.copy(hp); hiker.rotation.y = Math.atan2(d.z, -d.x); hiker.userData.walk(t, true, 6.5);
      herd.forEach((r, k) => { r.position.set(-22 + k * 2.3 + t * 1.2, 0, -10.8 + k * 0.9); r.rotation.y = 0.1; r.userData.walk(t, 1); });
    }

    // ---- naive clearing ----
    const fallK = prog(t, T0(1) - 0.05, 0.9, ease.in);
    nvTrees.forEach((g, k) => { const kk = clamp(fallK * 1.3 - k * 0.04); g.rotation.set(Math.sin(g.userData.a) * kk * 1.5, 0, -Math.cos(g.userData.a) * kk * 1.5); g.visible = t < T0(3) ? kk < 0.98 : true; if (t >= T0(3)) g.rotation.set(0, 0, 0); });
    stumps.forEach(s => (s.visible = t >= T0(1) + 0.6 && t < T0(3)));
    nvHut.visible = t >= hutT - 0.3 && t < T0(3);
    if (nvHut.visible) { const k = pk(t, hutT - 0.3, 0.5); nvHut.scale.setScalar(Math.max(0.001, k)); nvHut.userData.legs.forEach((l, i) => (l.scale.y = clamp(prog(t, stiltT - 0.2 + i * 0.08, 0.35, ease.back), 0.001, 2))); }
    hutMat.emissive.setHex(0xff3a10); hutMat.emissiveIntensity = IN(t, 2) && t > sticksT - 0.1 ? 0.25 + 0.2 * Math.sin((t - sticksT) * 10) : 0;

    // ---- hero hut climbs the pine (S3-S4), becomes the frame (S5) ----
    heroHut.visible = t >= T0(3) && t < frameT + 0.2;
    if (heroHut.visible) {
      const app = pk(t, T0(3) - 0.05, 0.4), rise = prog(t, hangT - 0.3, 1.4, ease.inOut), drop = prog(t, skipT - 0.1, 0.6, ease.in);
      heroHut.position.set(0, 3 + rise * (CB - 3) * 1.0 + rise * 0.0, 0);
      heroHut.scale.setScalar(Math.max(0.001, app * (1 - prog(t, frameT - 0.15, 0.35))));
      heroHut.userData.legs.forEach((l, i) => { l.rotation.z = drop * (i % 2 ? 1.3 : -1.3); l.position.y = -drop * 4; l.visible = drop < 0.98; });
    }
    // ---- trunk alive / drill (S4) ----
    pulse.visible = pulse2.visible = IN(t, 4);
    if (IN(t, 4)) { const a = ((t - T0(4)) * 0.9) % 1, b = ((t - T0(4)) * 0.9 + 0.5) % 1; pulse.position.set(0, 0.5 + a * 9, 0); pulse2.position.set(0, 0.5 + b * 9, 0); const r0 = 0.34 - a * 0.15, r1 = 0.34 - b * 0.15; pulse.scale.setScalar(r0 / 0.34 + 0.15); pulse2.scale.setScalar(r1 / 0.34 + 0.15); }
    drill.visible = IN(t, 4) && t > T0(4) + 0.3;
    if (drill.visible) {
      const inK = prog(t, T0(4) + 0.3, 0.8, ease.out), outK = prog(t, unharmT - 0.2, 0.9, ease.in);
      drill.position.set(lerp(2.6, 0.95, inK) + outK * 4, 2.6 + outK * 3, 0.5);
      drill.rotation.set(0, 0, (t > aliveT && t < unharmT ? Math.sin(t * 30) * 0.25 : 0) + outK * 2);
    }
    // ---- frame + clamps + cables (S5) ----
    const fK = prog(t, frameT - 0.2, 1.1, ease.out);
    frameG.visible = t >= frameT - 0.2;
    edges.forEach((e, i) => kit.growRod(e, clamp(fK * 1.6 - (i % 4) * 0.15)));
    clamps.forEach((c, i) => { const k = prog(t, clampT - 0.3 + i * 0.2, 0.5, ease.back); c.scale.set(lerp(2.6, 1, k), 1, lerp(2.6, 1, k)); c.visible = k > 0.01; });
    cables.forEach((c, i) => kit.growRod(c, prog(t, cableT - 0.3 + i * 0.1, 0.5)));
    // ---- cube lining rises (S6) ----
    const lk = prog(t, cubeT - 0.3, 1.0, ease.out);
    liningG.visible = lk > 0.001; liningG.scale.set(1, Math.max(0.001, lk), 1);
    dimG.visible = IN(t, 6);
    if (dimG.visible) { const k = prog(t, fourT - 0.2, 0.6); kit.growRod(dimLine, k); dimTicks.forEach(d => (d.visible = k > 0.05)); kit.growRod(dimV, prog(t, fourT + 0.3, 0.6)); }
    // ---- mirrors unfold (S8+) ----
    faces.forEach((f, k) => {
      const m = prog(t, mirStart(k), 0.45, ease.back), cut = IN(t, 14) && (k === 0);
      f.fM.visible = m > 0.001 && !cut; f.inner.scale.set(Math.max(0.001, m), Math.max(0.001, m), 1);
      f.mm.emissiveIntensity = t > mirStart(k) ? 0.9 * Math.max(0, 1 - (t - mirStart(k)) / 0.5) : 0;
      if (k === 0) f.fL.visible = !cut;
    });
    railG.visible = t >= T0(8);
    // ---- bird film (S11) / zebra (S12-S13) ----
    const fOp = IN(t, 11) ? 0.9 * prog(t, lamT - 0.1, 0.6) : 0;
    const zOp = IN(t, 12, 13) ? 0.92 * prog(t, glowT - 0.4, 0.5) : 0;
    const useZ = IN(t, 12, 13);
    filmMat.opacity = fOp; zebraMat.opacity = zOp;
    filmMat.map.offset.set(t * 0.25, t * 0.1);
    films.forEach(f => { f.material = useZ ? zebraMat : filmMat; f.visible = (useZ ? zOp : fOp) > 0.01; });
    // window opens (S13)
    const wOpen = IN(t, 13) ? prog(t, opensT - 0.15, 0.5, ease.out) : 0;
    facePZ.panes[0].rotation.y = -wOpen * 1.25;
    guestWin.visible = IN(t, 13) && wOpen > 0.3;
    if (guestWin.visible) { guestWin.userData.body.rotation.z = -0.3 * wOpen; guestWin.userData.wave(t, 1); guestWin.position.z = 1.45 + 0.25 * wOpen; }
    // ---- interior (S14-S15) ----
    interior.visible = t >= T0(14) - 0.1 && t < T0(16);
    lamp.intensity = IN(t, 14, 15) ? 7 : 0;
    roofPeople.forEach((p, k) => { p.visible = IN(t, 14) && t > terrT - 0.2 + k * 0.15; if (p.visible) p.scale.setScalar(Math.max(0.001, pk(t, terrT - 0.2 + k * 0.15))); if (p.visible) p.userData.wave(t + k, 0); });
    // ---- bridge (S16+) ----
    bridgeG.visible = t >= T0(16);
    if (bridgeG.visible) {
      const u = prog(t, ladT - 0.4, 1.4, ease.out);
      planks.forEach((p, i) => { const k = (i + 0.5) / NPK; p.visible = k < u; });
      railSegs.forEach(r => (r.m.visible = r.k < u - 0.02)); posts.forEach(r => (r.m.visible = r.k < u - 0.02));
    }
    bridgeGuests.forEach((p, k) => {
      p.visible = IN(t, 16) && t > ropeT + 0.2;
      if (!p.visible) return;
      const kk = clamp((t - ropeT - 0.2) * 0.32 - k * 0.12, 0, 0.92), q = sagPoint(BA, BB, SAG, kk);
      p.position.set(q.x, q.y, q.z + (k ? 0.18 : -0.18)); p.rotation.y = Math.PI; p.userData.walk(t, true, 6);
    });
    bag.visible = bridgeGuests[0].visible; if (bag.visible) { const h = bridgeGuests[0].position; bag.position.set(h.x, h.y + 0.55, h.z - 0.35); }

    // ---- birds (S10-S11) ----
    const fl = IN(t, 10, 11);
    flock.forEach(({ b, o, ph }) => {
      b.visible = fl; if (!fl) return;
      const tau = t - T0(10), sw = Math.max(0, tau - (lamT - T0(10) + 0.3));
      let x = -9.8 + 0.65 * Math.min(tau, lamT - T0(10) + 0.3), y = 7.4, z = 0.8;
      x += 1.2 * Math.sin(Math.min(sw, 1.6) / 1.6 * Math.PI / 2); y += 1.3 * sw * sw; z -= 2.2 * sw;
      b.position.set(x + o.x, y + o.y + Math.sin(t * 3 + ph) * 0.12, z + o.z);
      const head = Math.atan2(sw > 0 ? 2.2 : 0, 0.8); b.rotation.set(0, head, sw > 0 ? 0.35 : 0); b.userData.flap(t, ph);
    });

    // ---- Gus ----
    let gOn = false; fold(false); gus.rotation.set(0, 0, 0); gus.scale.setScalar(GS);
    if (IN(t, 12, 13)) {
      gOn = true;
      const land = prog(t, T0(12) - 0.05, 0.8, ease.out);
      gus.position.copy(GB).add(V3(-1.5 * (1 - land), 2.2 * (1 - land), 1.2 * (1 - land)));
      gus.rotation.y = GB_YAW;
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      if (t > zebT - 0.1 && IN(t, 12)) gus.rotation.z = Math.sin((t - zebT) * 5) * 0.12;
      if (IN(t, 13)) {
        // polite gesture: one wing out, a little bow
        const g = prog(t, polT, 0.4) * (1 - prog(t, opensT, 0.3));
        gus.rotation.z = -0.25 * g;
        wingsOf().forEach(c => { if (c.userData.side > 0 && g > 0.01) { c.rotation.x = lerp(0.75, -1.1, g); c.scale.set(1, 1, 1); } });
        // startled hop when the window opens
        const hop = t > opensT ? Math.max(0, Math.sin(clamp((t - opensT) / 0.6) * Math.PI)) : 0;
        gus.position.y += hop * 0.6; if (hop > 0.02) gus.userData.flap(t, true);
        if (t > opensT + 0.6) gus.rotation.y = GB_YAW + Math.sin((t - opensT) * 6) * 0.15 * (1 - prog(t, opensT + 1.2, 0.5));
      }
    }
    if (t >= T0(19)) {
      gOn = true;
      const k = prog(t, T0(19), 0.7, ease.out);
      gus.scale.setScalar(FIN_GS);
      gus.position.set(GP.x + 1.6 * (1 - k), GP.y + 1.8 * (1 - k), GP.z + 0.4 * (1 - k));
      const ca = lerp(FIN_B0, FIN_B1, clamp((t - T0(19)) / (T1(19) - T0(19) + 0.8)));
      const bob = t > T0(19) + 1.0 && t < T1(19) - 0.5 ? Math.sin((t - T0(19) - 1.0) * 6) * 0.12 : 0;
      gus.rotation.set(0, Math.atan2(-Math.sin(ca), Math.cos(ca)) + 0.7 + bob, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) fold();
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const bubbleAt = (o, t, a, b, wp, cam, frac = 0.085) => {
    if (!(t >= a && t < b)) { o.visible = false; return; }
    const [hx, hy] = toScreen(wp, cam);
    screenPlace(o, cam, clamp(hx * ASP - 0.12, -0.8, 0.25), clamp(hy * 1.78 + 0.12, 0.36, 1.15), fit(o, frac), pk(t, a));
  };
  const post = (t, cam) => {
    const TOP = 1.08, T2 = TOP - 0.42;
    shown(Lb.pine, t, pineT - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.gone, t, goneT - 0.1, T0(1), 0, T2, 0.085, cam);
    shown(Lb.stilts, t, stiltT - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.cut, t, cutT - 0.1, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.sticks, t, sticksT - 0.1, T0(3), 0, T2, 0.09, cam);
    shown(Lb.one, t, oneT - 0.2, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.alive, t, aliveT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.nodrill, t, unharmT - 0.1, T0(5), 0, T2, 0.09, cam);
    shown(Lb.clamps, t, clampT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.cables, t, cableT - 0.1, T0(6), 0, T2, 0.09, cam);
    shown(Lb.four, t, fourT - 0.1, boxT - 0.6, 0, TOP, 0.1, cam);
    shown(Lb.box, t, boxT - 0.2, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.mirror, t, mirT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.vanish, t, vanT - 0.3, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.birds, t, birdT - 0.3, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.film, t, lamT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.people, t, peopleT - 0.1, T0(12), 0, T2, 0.085, cam);
    { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.9, 0)); bubbleAt(B.zebra, t, zebT - 0.2, T0(13), hd, cam); bubbleAt(B.excuse, t, polT + 0.1, opensT, hd, cam); }
    bubbleAt(B.morning, t, opensT + 0.3, T0(14), V3(0.9, 7.6, 2.2), cam, 0.09);
    shown(Lb.ply, t, plyT - 0.1, bedT - 0.05, 0, TOP, 0.1, cam);
    shown(Lb.bed, t, bedT - 0.05, terrT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.terr, t, terrT - 0.1, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.view, t, winT + 0.2, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.bridge, t, ropeT - 0.1, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.arch, t, archT - 0.1, T0(18), 0, TOP, 0.1, cam);
    shown(Lb.y2010, t, yT - 0.1, T0(18), 0, T2, 0.09, cam);
    shown(Lb.title, t, T0(18) + 0.1, T0(19), 0, 1.28, 0.1, cam);
    shown(Lb.sub, t, T0(18) + 0.6, T0(19), 0, 0.9, 0.065, cam);
    shown(Lb.sub2, t, T0(18) + 1.1, T0(19), 0, 0.62, 0.055, cam);
    if (t >= T0(19) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.2 - (side < 0 ? 0.36 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const span = (i, j) => T0(j) - T0(i);
  const orb = (c, a, r, y, ly) => ({ pos: [c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r], look: [c.x, ly, c.z] });
  // S0 hook: fast low dolly between pine trunks, then rising up the hero trunk
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), d = PB.clone().sub(PA).normalize();
    const p = PA.clone().lerp(PB, k), rise = ease.smooth(clamp((u - 0.55) / 0.45));
    const look = p.clone().addScaledVector(d, 8).setY(1.6).lerp(V3(0, 9, 0), rise);
    return { pos: [p.x + Math.sin(t * 2.3) * 0.15, 1.3 + rise * 4.5 + Math.sin(t * 3.1) * 0.08, p.z], look: look.toArray() };
  });
  // S1-S2 naive clearing: low orbit closing in on the hut
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(clamp((t - T0(1)) / span(1, 3))); return orb(NV, lerp(0.3, 1.8, k), lerp(13, 8.5, k), lerp(2.0, 3.6, k), 3.4); });
  // S3 hut rides up the hero pine
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return orb(V3(0, 0, 0), lerp(0.5, 1.2, k), lerp(11, 9, k), lerp(2.5, 7.5, k), lerp(3.5, 6.8, k)); });
  // S4 close on the bark, drill comes in
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(4.4, 3.4, k), lerp(1.0, 1.9, k), lerp(3.8, 2.6, k)], look: [0.5, lerp(1.9, 2.6, k), 0.2] }; });
  // S5 frame + clamps: rise along the trunk close to the bottom clamp
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return orb(V3(0, 0, 0), lerp(0.5, 1.3, k), lerp(8.0, 6.4, k), lerp(CB - 1.5, CB + 1.6, k), lerp(CB + 0.6, CB + 1.8, k)); });
  // S6-S7 walls rise, dimension, then orbit the plain box
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(clamp((t - T0(6)) / span(6, 8))); return orb(V3(0, 0, 0), lerp(0.2, 2.0, k), lerp(9.5, 8.0, k), lerp(CB - 1.4, CB + 3.2, k), CY - 0.4); });
  // S8 mirror panels flip on
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return orb(V3(0, 0, 0), lerp(0.35, 1.0, k), lerp(7.6, 6.4, k), lerp(CY + 1.2, CY + 0.2, k), CY); });
  // S9 vanishing orbit
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return orb(V3(0, 0, 0), lerp(0.3, 1.1, k), lerp(12, 10, k), lerp(4.6, 7.4, k), CY); });
  // S10-S11 birds approach from the west, film appears, they swerve
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(clamp((t - T0(10)) / span(10, 12))); return { pos: [lerp(-7.0, -4.6, k), lerp(7.9, 8.8, k), lerp(8.0, 8.6, k)], look: [lerp(-9.0, -2.4, ease.smooth(Math.min(1, k * 1.6))), lerp(7.5, 8.3, k), 0.8] }; });
  // S12 over Gus's shoulder at the striped cube
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(3.3, 1.7, k), lerp(8.3, 7.5, k), lerp(8.4, 6.6, k)], look: [lerp(0.5, 0.8, k), 7.0, lerp(2.4, 3.2, k)] }; });
  // S13 side view: Gus, window, guest
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(5.8, 5.0, k), lerp(7.5, 7.7, k), lerp(6.8, 6.2, k)], look: [0.9, 7.0, lerp(3.3, 3.2, k)] }; });
  // S14 cutaway from the front
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(3.6, 1.2, k), lerp(8.6, 9.6, k), lerp(9.5, 8.2, k)], look: [0, lerp(6.6, 7.6, k), 0] }; });
  // S15 inside, turning around the trunk
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u), p = V3(lerp(-0.3, -0.5, k), lerp(6.65, 6.85, k), lerp(1.5, 1.4, k)), l = V3(-2, 7.1, -0.4).lerp(V3(-0.8, 7.1, -2), k); return { pos: p.toArray(), look: l.toArray() }; });
  dir.shots[dir.shots.length - 1].fov = 78;
  // S16 rope bridge unrolls, guests cross
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(7.8, 5.6, k), lerp(6.4, 6.9, k), lerp(7.2, 5.6, k)], look: [lerp(5.8, 4.2, k), 5.6, 1.1] }; });
  // S17 golden rise past the cube
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.0, 4.5, k), lerp(2.5, 12.5, k), lerp(9.0, 7.5, k)], look: [0, lerp(4.5, 9.5, k), 0] }; });
  // S18 golden orbit
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); return orb(V3(0, 0, 0), lerp(0.6, -0.6, k), lerp(12.5, 10.5, k), lerp(8.0, 9.5, k), CY + 0.5); });
  // S19 Gus on the bridge planks, camera moving toward and around him (never away)
  const FIN_LY = 0.285, FIN_GS = 0.5, FIN_B0 = -0.17, FIN_B1 = 0.12, FIN_E = 0.42;
  dir.follow(T0(19), (t, u) => {
    const G = GP.clone(); G.y += 0.3;
    const k = ease.linear(u), d = lerp(2.55, 2.3, k), b = lerp(FIN_B0, FIN_B1, k);
    const fw = V3(Math.cos(b) * Math.cos(FIN_E), Math.sin(FIN_E), Math.sin(b) * Math.cos(FIN_E));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, FIN_LY * d, 0)).toArray() };
  });

  const punchT = [pineT, stiltT, sticksT, oneT, unharmT, clampT, fourT, boxT, mirT, vanT, birdT, lamT, zebT, mornT, twoT, terrT, ropeT, archT, yT, T0(18) + 0.1];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [pineT, goneT, stiltT, cutT, sticksT, oneT, aliveT, unharmT, clampT, cableT, fourT, boxT, mirT, vanT, birdT, lamT, peopleT, zebT - 0.2, polT + 0.1, opensT + 0.3, plyT, bedT, terrT, winT + 0.2, ropeT, archT, yT, T0(18) + 0.1, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 5; k++) sfx.push({ t: mirStart(k), type: 'ding' });
  sfx.push({ t: T0(1) + 0.4, type: 'thud' }, { t: hutT, type: 'thud' }, { t: skipT + 0.3, type: 'thud' }, { t: clampT, type: 'thud' }, { t: fourT, type: 'ding' }, { t: opensT, type: 'thud' }, { t: T0(18) + 0.1, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // initial reflection capture (daytime)
  capture('d');

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; cubeG.traverse(o => o.isMesh && occ.push(o)); bridgeG.traverse(o => o.isMesh && occ.push(o));
  { const G = GP.clone(); G.y += 0.3; const p = G.clone().add(V3(Math.cos(FIN_B1) * 2.3, 0.35, Math.sin(FIN_B1) * 2.3)); if (!kit.isClear(occ, p.toArray(), G.toArray(), 0.4)) console.error('mirrorcube: finale shot blocked'); }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

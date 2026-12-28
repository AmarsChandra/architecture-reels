// Musgum mud huts (cases obus), Logone floodplain, Far North Cameroon: scene + shot list. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, catenary, hutBand, hutFrame, plainTexture, mudTexture, villager, zebu, pirogue } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;
  const col = new THREE.Color();
  const inS = (t, a, b = a) => t >= T0(a) && t < T1(b) + 0.0001 && (b + 1 >= S.length || t < T0(b + 1));

  // ---------------- ground, river, vegetation ----------------
  const gT = plainTexture(11); gT.repeat.set(400, 400);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: gT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const RZ = -80, RW = 36;  // river along x
  const river = new THREE.Mesh(new THREE.PlaneGeometry(2400, RW), new THREE.MeshStandardMaterial({ color: 0x6c9fb4, roughness: 0.25, metalness: 0.1 }));
  river.rotation.x = -Math.PI / 2; river.position.set(0, 0.06, RZ); river.receiveShadow = true; scene.add(river);
  for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2400, 6), kit.mat(0x8f7a5c, { roughness: 1 })); b.rotation.x = -Math.PI / 2; b.position.set(0, 0.04, RZ + s * (RW / 2 + 2)); b.receiveShadow = true; scene.add(b); }
  const ripples = []; for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3 + (k % 4), 0.02, 0.12), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.6 })); scene.add(m); ripples.push(m); }
  // grass tufts: dense around the hook path, scattered elsewhere
  const TU = []; { const r = rng(5);
    for (let k = 0; k < 3000; k++) TU.push([-50 + r() * 40, 70 + r() * 120, 0.5 + r() * 0.7, r()]);
    for (let k = 0; k < 2200; k++) { const x = -30 + (r() * 2 - 1) * 7; if (Math.abs(x + 30) < 0.9) continue; TU.push([x, 100 + r() * 85, 0.5 + r() * 1.0, r()]); }
    for (let k = 0; k < 2600; k++) { const x = (r() * 2 - 1) * 120, z = RZ + RW / 2 + 4 + r() * 200; if (Math.hypot(x, z + 6) < 26) continue; TU.push([x, z, 0.35 + r() * 0.5, r()]); } }
  const tuft = inst(scene, new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ roughness: 1 }), TU.length, false);
  TU.forEach((u, i) => tuft.setColorAt(i, col.setRGB(0.22 + u[3] * 0.4, 0.32 + u[3] * 0.28, 0.08 + u[3] * 0.1)));
  tuft.instanceColor.needsUpdate = true;
  const placeTufts = t => { TU.forEach(([x, z, h, v], i) => { const w = 0.15 * Math.sin(t * 2.4 + x * 0.4 + z * 0.3); dm.position.set(x, h * 0.3, z); dm.rotation.set(w, v * 6, w * 0.5); dm.scale.set(0.8 + v * 0.6, h, 0.8 + v * 0.6); dm.updateMatrix(); tuft.setMatrixAt(i, dm.matrix); }); tuft.instanceMatrix.needsUpdate = true; };
  placeTufts(0);
  // reeds on the banks
  const RE = []; { const r = rng(9); for (let k = 0; k < 1400; k++) { const s = r() < 0.5 ? 1 : -1; RE.push([(r() * 2 - 1) * 160, RZ + s * (RW / 2 - 0.5 + r() * 5), 1.4 + r() * 1.6, r()]); } }
  const reed = inst(scene, new THREE.ConeGeometry(0.09, 1, 4), kit.mat(0x7f9a4a, { roughness: 1 }), RE.length, false);
  const placeReeds = t => { RE.forEach(([x, z, h, v], i) => { const w = 0.12 * Math.sin(t * 2 + x * 0.3); dm.position.set(x, h / 2, z); dm.rotation.set(w, 0, w * 0.4); dm.scale.set(1, h, 1); dm.updateMatrix(); reed.setMatrixAt(i, dm.matrix); }); reed.instanceMatrix.needsUpdate = true; };
  placeReeds(0);
  // sparse low shrubs (no tall trees on this plain)
  { const r = rng(13); const sm = kit.mat(0x7c8a48, { roughness: 1 }), sm2 = kit.mat(0x93904e, { roughness: 1 });
    for (let k = 0; k < 140; k++) { const x = (r() * 2 - 1) * 260, z = RZ + RW / 2 + 8 + r() * 300; if (Math.hypot(x, z + 6) < 30 || (x > -50 && x < -10 && z > 60 && z < 200)) continue;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + r() * 1.2, 0), k % 2 ? sm : sm2); m.position.set(x, 0.5, z); m.scale.y = 0.6; m.castShadow = true; scene.add(m); } }
  // far shore: low line of shrubs
  { const r = rng(17); const sm = kit.mat(0x7a8a4a, { roughness: 1 }); for (let k = 0; k < 120; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + r() * 2, 0), sm); m.position.set((r() * 2 - 1) * 400, 0.8, RZ - RW / 2 - 10 - r() * 60); m.scale.y = 0.5; scene.add(m); } }

  // ---------------- huts ----------------
  const mudT = mudTexture(3); mudT.repeat.set(4, 2);
  const HERO = catenary(3.2, 9);
  const NB = 18, BH = 0.5;
  const heroG = new THREE.Group(); scene.add(heroG);
  const WET = new THREE.Color(0x7a5236), DRY = new THREE.Color(0xffffff);
  const heroBands = [];
  for (let b = 0; b < NB; b++) {
    const m = new THREE.Mesh(hutBand(HERO, b * BH, (b + 1) * BH - (b === NB - 1 ? 0.04 : 0), 30, 0.14, 0.4), new THREE.MeshStandardMaterial({ map: mudT, roughness: 0.95, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true; heroG.add(m); heroBands.push(m);
  }
  const heroMeshes = [...heroBands];
  // ridge relief: inverted-V chevrons in columns plus short vertical ribs between
  const ridgeMat = new THREE.MeshStandardMaterial({ map: mudT, color: 0xd9b48a, roughness: 0.9 });
  function ridgeList(prof, cols = 12) {
    const out = []; const L = 0.42, al = 0.62;
    for (let y = 0.4; y < prof.H - 0.7; y += 0.5) {
      const r = prof.r(y); const step = TAU * r / cols < 0.6 ? 2 : 1; if (TAU * r / cols * step < 0.5) continue;
      for (let c = 0; c < cols; c += step) {
        const th = c / cols * TAU;
        const f = hutFrame(prof, th, y, 0.03);
        for (const s of [1, -1]) {
          const d = f.T.clone().multiplyScalar(s * Math.cos(al)).addScaledVector(f.M, Math.sin(al)).normalize();
          const cen = f.p.clone().addScaledVector(d, -L / 2);
          const yv = f.n.clone().cross(d).normalize();
          const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, yv, f.n));
          out.push({ p: cen, q, s: [L, 0.09, 0.13], y, th });
        }
        const g = hutFrame(prof, th + step * TAU / cols / 2, y - 0.05, 0.03);
        const yv = g.n.clone().cross(g.M).normalize();
        out.push({ p: g.p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(g.M, yv, g.n)), s: [0.4, 0.08, 0.11], y, th });
      }
    }
    return out;
  }
  const _sc = new THREE.Vector3(), _m4 = new THREE.Matrix4();
  function setRidges(mesh, list, kf, off = new THREE.Vector3()) { list.forEach((o, i) => { const k = Math.max(0.0001, kf(o)); _sc.set(o.s[0] * k, o.s[1] * k, o.s[2] * k); _m4.compose(o.p.clone().add(off), o.q, _sc); mesh.setMatrixAt(i, _m4); }); mesh.instanceMatrix.needsUpdate = true; }
  const heroR = ridgeList(HERO);
  const heroRidge = inst(scene, new THREE.BoxGeometry(1, 1, 1), ridgeMat, heroR.length);
  setRidges(heroRidge, heroR, () => 1);
  // top collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 14), kit.mat(0xb88a5c)); collar.rotation.x = Math.PI / 2; collar.position.y = HERO.H - 0.05; heroG.add(collar);
  // doorway (keyhole-ish arch) on the front
  const door = new THREE.Group(); scene.add(door);
  { const sh = new THREE.Shape(); sh.moveTo(-0.45, 0); sh.lineTo(-0.45, 1.1); sh.absarc(0, 1.1, 0.45, Math.PI, 0, true); sh.lineTo(0.45, 0); sh.lineTo(-0.45, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), kit.mat(0x2a1a10)); door.add(m); }
  const placeDoor = (prof, th, g, offset) => { const f = hutFrame(prof, th, 0.8, 0.04); g.position.set(f.p.x + offset.x, 0.02, f.p.z + offset.z); g.rotation.y = Math.atan2(f.n.x, f.n.z); };
  placeDoor(HERO, Math.PI / 2 - 0.7, door, V3(0, 0, 0));

  // compound huts (revealed at the end)
  const COMP = [[-9, -4, 2.7, 7.5], [8.5, -5, 2.9, 8], [-4.5, -13, 3.0, 8.5], [5.5, -15, 2.4, 6.5], [-14.5, -13, 2.3, 6], [15, -14, 2.6, 7], [0.5, -23, 3.0, 8.6], [-12, -24, 2.5, 7], [12, -25, 2.7, 7.6], [-20, -3, 2.2, 5.8], [20, -4, 2.3, 6.2]];
  const compG = new THREE.Group(); scene.add(compG);
  const compMat = new THREE.MeshStandardMaterial({ map: mudT, roughness: 0.95 });
  const compHuts = COMP.map(([x, z, R, H], k) => {
    const prof = catenary(R, H); const g = new THREE.Group(); g.position.set(x, 0, z); compG.add(g);
    const m = new THREE.Mesh(hutBand(prof, 0, H - 0.04, 30), compMat); m.castShadow = m.receiveShadow = true; g.add(m);
    const rl = ridgeList(prof, 10); const rm = inst(g, new THREE.BoxGeometry(1, 1, 1), ridgeMat, rl.length); setRidges(rm, rl, () => 1);
    const dg = new THREE.Group(); g.add(dg); { const sh = new THREE.Shape(); sh.moveTo(-0.4, 0); sh.lineTo(-0.4, 1.0); sh.absarc(0, 1.0, 0.4, Math.PI, 0, true); sh.lineTo(0.4, 0); dg.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), kit.mat(0x2a1a10))); }
    placeDoor(prof, Math.PI / 2 + (k % 3 - 1) * 0.5, dg, V3(0, 0, 0));
    return { g, prof, m, x, z };
  });
  // low mud compound wall
  { const pts = []; for (let k = 0; k <= 40; k++) { const a = Math.PI * 0.62 + k / 40 * Math.PI * 1.76; pts.push([Math.cos(a) * 25, -12 + Math.sin(a) * 17]); }
    for (let k = 0; k < pts.length - 1; k++) { const [x0, z0] = pts[k], [x1, z1] = pts[k + 1]; const len = Math.hypot(x1 - x0, z1 - z0); const m = kit.box(compG, [len + 0.3, 1.0, 0.45], 0, [(x0 + x1) / 2, 0, (z0 + z1) / 2], { material: compMat }); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); } }
  // clay pots and a mortar in the yard
  const potMat = kit.mat(0x9a5a34);
  for (const [x, z, s] of [[4.5, 4, 1], [5.2, 4.6, 0.8], [-5.5, 3, 1.1], [-3, -6, 0.9], [10, 2, 1]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.35 * s, 10, 8), potMat); p.scale.y = 0.85; p.position.set(x, 0.3 * s, z); p.castShadow = true; compG.add(p); }

  // demo hut (S5): bands placed by a builder
  const DEMO = catenary(2.6, 7.4), DP = V3(-16, 0, 8);
  const demoG = new THREE.Group(); demoG.position.copy(DP); scene.add(demoG);
  const demoBands = []; for (let b = 0; b < 8; b++) { const m = new THREE.Mesh(hutBand(DEMO, b * BH, (b + 1) * BH, 30, 0.14, 0.35), new THREE.MeshStandardMaterial({ map: mudT, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; demoG.add(m); demoBands.push(m); }
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.13, 6, 12), kit.mat(0x6e4a30)); scene.add(coil);
  const liftRod = kit.rod(scene, [0, 0, 0], [0, 0.5, 0], 0.05, 0, { material: kit.mat(0xffb648, { emissive: 0x553300, emissiveIntensity: 0.7 }) });

  // cutaway section (S6): wall slice, thick at the base, thin at the top, straw low down
  const CP = V3(18, 0, 6);
  const cutG = new THREE.Group(); cutG.position.copy(CP); scene.add(cutG);
  { const P = HERO, th = y => 1.0 * Math.pow(1 - y / P.H, 1.3) + 0.14; const sh = new THREE.Shape(); const N = 30; const YY = k => (P.H - 0.1) * (1 - Math.pow(1 - k / N, 1.8));
    sh.moveTo(-P.R, 0); for (let k = 1; k <= N; k++) { const y = YY(k); sh.lineTo(-Math.max(0.16, P.r(y)), y); }
    for (let k = N; k >= 0; k--) { const y = YY(k); sh.lineTo(Math.max(0.16, P.r(y)), y); }
    sh.lineTo(P.R - th(0), 0); for (let k = 1; k <= N - 2; k++) { const y = YY(k); sh.lineTo(Math.max(0.06, P.r(y) - th(y)), y); }
    for (let k = N - 2; k >= 1; k--) { const y = YY(k); sh.lineTo(-Math.max(0.06, P.r(y) - th(y)), y); } sh.lineTo(-P.R + th(0), 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false });
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: mudT, color: 0xf0c08a, roughness: 1, emissive: 0x2a1408 })); m.castShadow = m.receiveShadow = true; cutG.add(m);
    const r = rng(23); const straw = []; for (let k = 0; k < 90; k++) { const s = r() < 0.5 ? -1 : 1; const y = 0.05 + r() * 1.0; const ro = P.r(y), ri = ro - th(y); straw.push([s * (ri + 0.04 + r() * (ro - ri - 0.08)), y, r() * 3]); }
    const sm = inst(cutG, new THREE.BoxGeometry(0.16, 0.025, 0.02), kit.mat(0xf2d36a, { emissive: 0x4a3a00, emissiveIntensity: 0.4 }), straw.length, false);
    straw.forEach(([x, y, a], i) => { dm.position.set(x, y, 0.61); dm.rotation.set(0, 0, a); dm.scale.setScalar(1); dm.updateMatrix(); sm.setMatrixAt(i, dm.matrix); }); sm.instanceMatrix.needsUpdate = true;
    kit.box(cutG, [8, 0.1, 2], 0x8a6a4a, [0, -0.05, 0.3]);
  }
  const waistLine = kit.rod(cutG, [-3.8, 1.05, 0.65], [3.8, 1.05, 0.65], 0.035, 0, { material: kit.mat(0xffe08a, { emissive: 0x554400, emissiveIntensity: 0.8 }) });

  // height rod (S7) and dome ghost (S8)
  const dimMat = kit.mat(0xffb648, { emissive: 0x553300, emissiveIntensity: 0.6 });
  const rodX = 4.6, rodZ = 1.2;
  const rod9 = kit.rod(scene, [rodX, 0, rodZ], [rodX, 9, rodZ], 0.08, 0, { material: dimMat });
  const rodCaps = [0, 1].map(() => { const m = kit.box(scene, [0.8, 0.08, 0.08], 0, [0, 0, 0], { material: dimMat, center: true }); return m; });
  const domeGhost = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.45, roughness: 0.5, emissive: 0x1a3a5a })); domeGhost.position.set(-8.5, 0, 0); scene.add(domeGhost);
  const scaleMan = villager(kit, scene, 0xe8e0d0, 2, { wrap: 0x3f6f9a });

  // chain diagram (S9-S10)
  const NBEAD = 31, CH = HERO;
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xff8a1a, depthTest: false, transparent: true });
  const beads = []; for (let k = 0; k < NBEAD; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), beadMat); m.renderOrder = 5; scene.add(m); beads.push(m); }
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
  const pins = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), pinMat); m.renderOrder = 6; scene.add(m); return m; });
  const CHX = -9.5, CHZ = 0, PINY = 10.2;
  const chainX = k => -CH.R + 2 * CH.R * k / (NBEAD - 1);
  const archY = x => { const a = CH.a; return CH.H - a * (Math.cosh(x / a) - 1); }; // 0 at x=±R
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xff6b3d, depthTest: false, transparent: true });
  const arrows = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 8), arrowMat); m.renderOrder = 7; scene.add(m); arrows.push(m); }

  // pull vs squeeze blocks (S11)
  const BP = V3(6.2, 0, 7.5);
  const blkMat = new THREE.MeshStandardMaterial({ map: mudT, color: 0xc08a5a, roughness: 1 });
  const pullA = kit.box(scene, [0.6, 0.6, 0.6], 0, [0, 0, 0], { material: blkMat }), pullB = kit.box(scene, [0.6, 0.6, 0.6], 0, [0, 0, 0], { material: blkMat });
  const sq = kit.box(scene, [1.2, 0.6, 0.6], 0, [0, 0, 0], { material: blkMat });
  const bArrows = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 8), kit.mat(k < 2 ? 0xff6b3d : 0x7fe08a, { emissive: k < 2 ? 0x552010 : 0x1a5520, emissiveIntensity: 0.7 })); scene.add(m); bArrows.push(m); }

  // ---------------- people, animals, boat ----------------
  const cloths = [0xd9c7a0, 0x3f6f9a, 0xa8553a, 0x6a7a3a, 0xe8e0d0, 0xc8903a, 0x7a3a5a, 0x2f7a6a];
  const wraps = [null, 0xe8e0d0, null, 0xc8903a, 0x3f6f9a, null, 0xa8553a, null];
  const mkV = (k, sc = 1) => { const v = villager(kit, scene, cloths[k % 8], k * 1.7, { wrap: wraps[k % 8], skin: [0x6b4630, 0x5a3a26, 0x7a5236][k % 3] }); v.scale.setScalar(sc); return v; };
  const herd = []; for (let k = 0; k < 9; k++) herd.push(zebu(kit, scene, [0xe8e2d6, 0x8a6a4a, 0xd8d0c0, 0x5a4434, 0xf2ece0, 0xb08a60, 0xe0d8c8, 0x6a4a34, 0xefe6d6][k], k));
  const herder = mkV(1); { const st = new THREE.Group(); herder.userData.arms[0].add(st); st.position.set(0, -0.62, 0); kit.box(st, [0.05, 1.7, 0.05], 0x6a4a30, [0, -0.3, 0]); }
  const bankFolk = []; for (let k = 0; k < 8; k++) bankFolk.push(mkV(k + 2, k > 5 ? 0.7 : 1));
  const boats = [0, 1].map(() => pirogue(kit, scene));
  const boaters = boats.map((b, k) => { const v = mkV(k + 4); v.position.set(-1.6, 0.35, 0); b.add(v); const pole = new THREE.Group(); v.userData.arms[0].add(pole); pole.position.set(0, -0.62, 0); kit.box(pole, [0.05, 3.2, 0.05], 0x6a4a30, [0, -1.2, 0]); return v; });
  const builders = [0, 1].map(k => mkV(k + 5));
  const demoB = mkV(3);
  const climber = mkV(0);
  const mudLump = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), kit.mat(0x6e4a30)); scene.add(mudLump);
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14), kit.mat(0x6e4a30, { roughness: 0.6 })); scene.add(patch);
  const upkeep = [0, 1, 2].map(k => mkV(k + 1));
  const kids = [0, 1, 2].map(k => mkV(k + 6, 0.62));
  const yardFolk = []; for (let k = 0; k < 8; k++) yardFolk.push(mkV(k, k % 3 === 2 ? 0.65 : 1));
  const yardHerd = [0, 1].map(k => zebu(kit, scene, [0xe8e2d6, 0x8a6a4a][k], k + 3));

  // timber beam ghost (S3)
  const beam = kit.box(scene, [8.5, 0.35, 0.35], 0, [0, 0, 0], { material: new THREE.MeshStandardMaterial({ color: 0x9a7048, transparent: true, opacity: 0.85 }), center: true });

  // rain, run-off drops, air wisps, pot lid
  const NRn = 500, rain = inst(scene, new THREE.BoxGeometry(0.04, 1.0, 0.04), kit.mat(0xeef6ff, { transparent: true, opacity: 0.7 }), NRn, false);
  const RN = []; { const r = rng(71); for (let i = 0; i < NRn; i++) RN.push([r() * 2 - 1, r(), r() * 2 - 1]); }
  const NDR = 90, drops = inst(scene, new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0xbfe8ff, { emissive: 0x3a7aa8, emissiveIntensity: 0.8 }), NDR, false);
  const DRP = []; { const r = rng(73); for (let i = 0; i < NDR; i++) DRP.push([Math.floor(r() * 12) / 12 * TAU + 0.0, r()]); }
  const NW = 26, wisps = []; for (let k = 0; k < NW; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff6ea, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(m); wisps.push(m); }
  const lid = new THREE.Group(); scene.add(lid);
  { const p = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, TAU, 0, Math.PI / 2), potMat); p.castShadow = true; lid.add(p); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.12, 10), potMat); n.position.y = 0.34; lid.add(n); }

  // ---------------- Gus + necklace ----------------
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;
  const gWings = gus.children.filter(c => c.userData && c.userData.side);
  const NN = 15, neck = []; for (let k = 0; k < NN; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), kit.mat([0xe8402e, 0xf2c14e, 0x3f8fd6][k % 3])); m.castShadow = true; scene.add(m); neck.push(m); }
  const GG = V3(-5.5, 0, 7.5), GE = V3(6.5, 0, 9.5);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    cam: lab('FAR NORTH CAMEROON', { color: '#ffe8b0' }), riv: lab('LOGONE RIVER', { color: '#bfe3ff' }), mus: lab('MUSGUM HOMELAND', { color: '#fff2c8' }),
    quick: lab('THE QUICK PLAN', { color: '#fff2c8' }), notim: lab('NO LONG TIMBER', { color: '#ff9a7a' }),
    lean: lab('LEAN IT INWARD', { color: '#ffcf7a' }), noroof: lab('NO ROOF NEEDED', { color: '#c8ff8a' }),
    lift: lab('0.5 M PER COIL', { color: '#ffcf7a' }), dry: lab('DRY, THEN NEXT', { color: '#fff2c8' }),
    thick: lab('THICK BASE', { color: '#ffe08a' }), thin: lab('THIN TOP', { color: '#fff2c8' }),
    h9: lab('UP TO 9 M', { color: '#ffcf7a' }), shell: lab('LIKE A SHELL', { color: '#fff2c8' }),
    dome: lab('WHY NOT A DOME?', { color: '#bfe3ff' }),
    cat: lab('CATENARY', { color: '#ffcf7a' }), pull: lab('PULLED ONLY', { color: '#fff2c8' }),
    flip: lab('FLIPPED', { color: '#ffcf7a' }), comp: lab('PURE COMPRESSION', { color: '#fff2c8' }),
    crack: lab('PULL: CRACKS', { color: '#ff9a7a' }), holds: lab('SQUEEZE: HOLDS', { color: '#9effa8' }),
    beads: lab("BEADS CAN'T PUSH", { color: '#ffcf7a' }),
    noscaf: lab('NO SCAFFOLDING?', { color: '#ff9a7a' }), ridges: lab('BUILT-IN LADDER', { color: '#ffcf7a' }),
    foot: lab('FOOTHOLDS', { color: '#ffcf7a' }), patch: lab('+ FRESH MUD', { color: '#fff2c8' }),
    rain: lab('RAIN RUNS OFF', { color: '#bfe3ff' }),
    vent: lab('AIR VENT', { color: '#fff2c8' }), pot: lab('POT LID', { color: '#ffcf7a' }),
    know: lab('KNOW-HOW', { color: '#ffe08a' }),
    title: lab('MUSGUM MUD HUTS'), sub: lab('Far North Cameroon'), sub2: lab('cases obus: shell houses', { color: '#fff2c8' }),
  };
  const B = { up: kit.bubble(scene, 'Up there?', [0, 0, 0], 3), huh: kit.bubble(scene, 'Huh?', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const camT = wt(/plain/i, 0, 1.6), mudT0 = wt(/mud/i, 0, 3.2);
  const rivT = wt(/Logone|floodplain/i, 1, 0.5), musT = wt(/Musgum|home/i, 1, 2.4);
  const quickT = T0(2) + 0.5, timT = wt(/timber/i, 3, 1.6), neverT = wt(/never/i, 3, 3.0);
  const leanT = wt(/lean/i, 4, 2.2), closeT = wt(/closes/i, 4, 3.4);
  const halfT = wt(/half/i, 5, 1.0), dryT = wt(/dries/i, 5, 2.6);
  const thickT = wt(/thickest/i, 6, 0.8), strawT = wt(/straw/i, 6, 1.8);
  const nineT = wt(/9|nine/i, 7, 1.4), shellT = wt(/shell/i, 7, 2.6);
  const domeT = wt(/dome/i, 8, 2.4);
  const chainT = wt(/chain/i, 9, 0.6), catT = wt(/catenary/i, 9, 2.6);
  const flipT = wt(/flip/i, 10, 0.3), pushT = wt(/pushed/i, 10, 1.8);
  const crackT = wt(/cracks/i, 11, 0.6), sqT = wt(/squeezed/i, 11, 1.8), shellT2 = wt(/shell/i, 11, 2.8);
  const gFlipT = wt(/flips/i, 12, 2.0), flopT = wt(/flops/i, 12, 3.0), bpT = wt(/push/i, 12, 3.8);
  const reachT = wt(/top/i, 13, 2.2);
  const pressT = wt(/ridges/i, 14, 1.4);
  const footT = wt(/footholds/i, 15, 0.3), patchT = wt(/patch/i, 15, 2.4);
  const stormT = wt(/storm/i, 16, 1.4), steerT = wt(/steer/i, 16, 2.6);
  const holeT = wt(/hole/i, 17, 1.6), potT = wt(/pot/i, 17, 3.6);
  const knowT = wt(/know/i, 18, 0.8);
  // hero band schedule
  const bandT = b => b < 3 ? T0(2) + 0.3 + b * 0.75 : T0(4) + 0.35 + (b - 3) * ((T1(4) - 0.6 - T0(4) - 0.35) / (NB - 4));
  const demoT = b => b < 4 ? -10 : [halfT - 0.4, halfT + 0.9, dryT + 0.5, T1(5) + 5][b - 4];
  const ridgeK = y => clamp((prog(0, 0, 1)), 0, 1);

  let skyTex = null;
  on(t => {
    const gold = prog(t, T0(19) - 0.3, 1.4);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(gold);
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    const rainy = t >= stormT - 0.4 && t < T0(18);
    const rk = rainy ? 1 : 0;
    sun.intensity = rainy ? 1.0 : 2.6; hemi.intensity = (rainy ? 1.1 : 1.5) - 0.5 * gold;
    if (rainy) { scene.fog.color.set('#b9c0c4'); scene.fog.near = 40; scene.fog.far = 260; } else { scene.fog.near = 260; scene.fog.far = 900; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    let focus = [0, 0, 0];
    if (t < T0(1)) focus = [-30, 0, 120]; else if (t < T0(2)) focus = [-10, 0, -70];
    sun.target.position.set(...focus);
    sun.position.set(focus[0] + 120 + 120 * gold, focus[1] + 200 - 140 * gold, focus[2] + 140);

    // vegetation sway (cheap enough only when visible near camera)
    if (t < T0(2) || t >= T0(18)) placeTufts(t);
    if (t >= T0(1) - 0.05 && t < T0(2)) placeReeds(t);
    ripples.forEach((m, k) => { const f = ((t * 0.05 + k * 0.137) % 1); m.position.set(-60 + (k * 37) % 120 + f * 8, 0.08, RZ - RW / 2 + 3 + (k * 7.3) % (RW - 6)); m.material.opacity = 0.6 * Math.sin(f * Math.PI); });

    // hook herd + herder
    herd.forEach((z, k) => { const v = t < T0(2); z.visible = v; if (!v) return; const x = -30 + (k % 2 ? 1 : -1) * (3.2 + (k % 3) * 2.2) + t * 0.4, zz = 168 - k * 6.5; z.position.set(x, 0, zz); z.rotation.y = 0.15 * Math.sin(k); z.userData.walk(t); z.userData.head.rotation.z = -0.3 + 0.2 * Math.sin(t + k); });
    herder.visible = t < T0(1); herder.position.set(-27.4 + t * 0.4, 0, 140); herder.rotation.y = 0.2; herder.userData.walk(t, true, 6);
    // river bank folk + boats
    bankFolk.forEach((p, k) => { const v = t >= T0(1) - 0.05 && t < T0(2); p.visible = v; if (!v) return; const d = k % 2 ? 1 : -1; p.position.set(-30 + k * 5 + d * t * 1.1, 0, RZ + RW / 2 + 3 + (k % 3) * 1.2); p.rotation.y = d > 0 ? 0 : Math.PI; p.userData.walk(t, true); });
    boats.forEach((b, k) => { const v = t >= T0(1) - 0.05 && t < T0(2); b.visible = v; if (!v) return; b.position.set(-40 + k * 30 + (k ? -1 : 1) * t * 2.2, 0.05 + Math.sin(t * 2 + k) * 0.04, RZ + (k ? 6 : -3)); b.rotation.y = k ? Math.PI : 0; const a = boaters[k].userData.arms[0]; a.rotation.z = 0.5 + 0.4 * Math.sin(t * 2 + k); });

    // hero hut bands
    const heroOn = t >= T0(2) && t < T0(19) + 99;
    heroBands.forEach((m, b) => { const t0 = bandT(b); const v = heroOn && (t >= t0 || t >= T0(5)); m.visible = v; if (!v) return; const k = t >= T0(5) ? 1 : prog(t, t0, 0.35, ease.out); m.position.y = (1 - k) * 0.8; const wk = t >= T0(5) ? 1 : prog(t, t0 + 0.3, 1.2); m.material.color.copy(WET).lerp(DRY, wk); });
    collar.visible = heroOn && t >= T0(5);
    door.visible = heroOn && (t >= T0(5));
    // hero ridges: hidden until S14
    const rOn = t >= T0(14) - 0.001;
    heroRidge.visible = rOn && heroOn;
    if (rOn && t < T0(15) + 0.1) setRidges(heroRidge, heroR, o => prog(t, pressT - 0.5 + o.y * 0.22 + (o.th % 1) * 0.05, 0.35, ease.back));
    compG.visible = t >= T0(18);
    // builders at the hero site (S2-S4)
    builders.forEach((p, k) => { const v = t >= T0(2) && t < T0(5); p.visible = v; if (!v) return; const a = Math.PI / 2 + (k ? 0.9 : -0.6) + 0.05 * Math.sin(t); const R = HERO.r(0) + 0.7; p.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); p.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a)); p.userData.walk(t, false); p.userData.arms.forEach((ar, i) => (ar.rotation.z = -1.6 - 0.5 * Math.abs(Math.sin(t * 4 + k + i)))); p.userData.body.rotation.z = 0.15 * Math.sin(t * 4 + k); });
    // timber beam (S3): floats over, wobbles, sinks away
    { const v = t >= T0(3) && t < T0(4); beam.visible = v; if (v) { const k = prog(t, T0(3) + 0.2, 1.0, ease.out), g = prog(t, neverT - 0.2, 0.9, ease.in); beam.position.set(lerp(-12, 0, k), 4.2 - g * 6 + Math.sin(t * 3) * 0.15, 0.5); beam.rotation.set(0.1 * Math.sin(t * 5), 0.4, 0.2 * Math.sin(t * 2.5) + g * 0.9); beam.material.opacity = 0.85 * (1 - g); } }

    // demo hut (S5)
    const dOn = t >= T0(5) && t < T0(6); demoG.visible = dOn; demoB.visible = dOn; coil.visible = false; liftRod.visible = false;
    if (dOn) {
      demoBands.forEach((m, b) => { const t0 = demoT(b); m.visible = t >= t0; const k = prog(t, t0, 0.3, ease.out); m.position.y = (1 - k) * 0.5; const wk = b < 4 ? 1 : prog(t, t0 + 0.4, 1.4); m.material.color.copy(WET).lerp(DRY, wk); });
      let top = 4; for (let b = 4; b < 8; b++) if (t >= demoT(b)) top = b + 1;
      const yTop = top * BH; const a = Math.PI / 2 - 0.2, R = DEMO.r(0) + 0.75;
      demoB.position.set(DP.x + Math.cos(a) * R, 0, DP.z + Math.sin(a) * R); demoB.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a));
      demoB.userData.walk(t, false); demoB.userData.arms.forEach((ar, i) => (ar.rotation.z = -2.2 - 0.4 * Math.abs(Math.sin(t * 5 + i))));
      // coil flies from the builder's hands onto the rim before each band
      const nxt = [4, 5, 6].find(b => t < demoT(b) && t > demoT(b) - 0.9);
      if (nxt != null) { const f = 1 - (demoT(nxt) - t) / 0.9; const hp = demoB.position.clone().add(V3(0, 2.3, 0)); const rp = DP.clone().add(V3(0, nxt * BH + 0.15, 0)); coil.visible = true; coil.position.copy(hp.lerp(rp, f)); coil.position.y += Math.sin(f * Math.PI) * 0.4; coil.rotation.x = Math.PI / 2; const s = lerp(0.4, DEMO.r(nxt * BH) / 0.35, f * f); coil.scale.set(s, s, lerp(1, 0.8, f)); }
      const rp = prog(t, halfT - 0.2, 0.4); const fr = hutFrame(DEMO, Math.PI / 2 + 0.55, yTop - 0.5, 0.25); liftRod.visible = rp > 0.01; liftRod.position.set(DP.x + fr.p.x, yTop - 0.5, DP.z + fr.p.z); liftRod.scale.y = Math.max(0.001, 0.5 * rp);
    }
    // cutaway (S6)
    cutG.visible = t >= T0(6) && t < T0(7);
    waistLine.visible = cutG.visible && t >= strawT - 0.2; if (waistLine.visible) waistLine.scale.y = 7.6 * prog(t, strawT - 0.2, 0.5);
    // height rod + scale man (S7-S8)
    { const v = t >= T0(7) && t < T0(9); const k = v ? prog(t, nineT - 0.9, 0.9, ease.out) : 0; kit.growRod(rod9, k); rodCaps[0].position.set(rodX, 0.05, rodZ); rodCaps[1].position.set(rodX, 9 * k, rodZ); rodCaps.forEach(c => (c.visible = v && k > 0.02)); scaleMan.visible = v; scaleMan.position.set(rodX - 0.9, 0, rodZ + 1.4); scaleMan.rotation.y = -2.2; scaleMan.userData.walk(t, false); scaleMan.userData.head.rotation.z = 0.5; }
    domeGhost.visible = t >= T0(8) && t < T0(9); if (domeGhost.visible) domeGhost.scale.setScalar(Math.max(0.01, pk(t, domeT - 0.5, 0.5)));
    // chain (S9 hang, S10 flip onto the hut)
    { const v = t >= T0(9) && t < T0(11); beads.forEach(b => (b.visible = v)); pins.forEach(p => (p.visible = v && t < flipT + 0.3)); arrows.forEach(a => (a.visible = false));
      if (v) {
        const sw = t < T0(10) ? 0.35 * Math.exp(-(t - chainT) * 1.2) * Math.sin((t - chainT) * 4) : 0;
        const appear = prog(t, T0(9) + 0.1, 0.6);
        const fk = t < T0(10) ? 0 : prog(t, flipT, 0.9, ease.inOut), mk = t < T0(10) ? 0 : prog(t, flipT + 0.7, 0.8, ease.inOut);
        beads.forEach((b, k) => {
          const x = chainX(k), hy = PINY - archY(x);   // hanging: PINY at the pins, sag down
          const hx = x + sw * Math.sin(Math.PI * k / (NBEAD - 1)) * 2;
          const yy = lerp(hy, PINY - CH.H + archY(x) - 0.0, fk);  // mirror: arch standing on y = PINY-H
          const ang = fk * Math.PI; const midY = PINY - CH.H / 2;
          const ry = midY + (hy - midY) * Math.cos(ang), rz = (hy - midY) * Math.sin(ang) * 0.35;
          const px = lerp(CHX, 0, mk) + hx, py = lerp(fk < 1 ? ry : yy, archY(x), mk) , pz = lerp(CHZ, 0, mk) + rz * (1 - mk);
          b.position.set(px, py, pz); b.scale.setScalar(Math.max(0.01, clamp(appear * NBEAD - k * 0.5 + 0.5)));
        });
        pins[0].position.set(CHX - CH.R, PINY, CHZ); pins[1].position.set(CHX + CH.R, PINY, CHZ);
        if (t >= pushT - 0.3) arrows.forEach((a, k) => { a.visible = true; const s = k < 6 ? -1 : 1; const f = ((t * 0.5 + (k % 6) / 6) % 1); const x = s * lerp(0.6, CH.R - 0.2, f); const y = archY(Math.abs(x)); const slope = -Math.sinh(Math.abs(x) / CH.a); const dir = V3(s, slope, 0).normalize(); a.position.set(x, y, 0.4); a.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.multiplyScalar(-1).multiplyScalar(-1)); a.scale.setScalar(Math.max(0.01, pk(t, pushT - 0.3))); });
      } }
    // blocks (S11)
    { const v = t >= T0(11) && t < T0(12); [pullA, pullB, sq].forEach(m => (m.visible = v)); bArrows.forEach(a => (a.visible = v));
      if (v) { const g = prog(t, crackT - 0.1, 0.6, ease.out); pullA.position.set(BP.x - 1.6 - 0.32 - g * 0.5, 0, BP.z); pullB.position.set(BP.x - 1.6 + 0.32 + g * 0.5, 0, BP.z); pullA.rotation.z = g * 0.15; pullB.rotation.z = -g * 0.15;
        const sk = prog(t, sqT - 0.2, 0.4); sq.position.set(BP.x + 1.6, 0, BP.z); sq.scale.set(1 - 0.06 * sk * (0.6 + 0.4 * Math.sin(t * 10)), 1, 1);
        const pulse = Math.sin(t * 8) * 0.08;
        bArrows[0].position.set(BP.x - 2.5 - g * 0.5 + pulse, 0.3, BP.z); bArrows[0].rotation.set(0, 0, Math.PI / 2);
        bArrows[1].position.set(BP.x - 0.7 + g * 0.5 - pulse, 0.3, BP.z); bArrows[1].rotation.set(0, 0, -Math.PI / 2);
        bArrows[2].position.set(BP.x + 0.6 + pulse * sk, 0.3, BP.z); bArrows[2].rotation.set(0, 0, -Math.PI / 2);
        bArrows[3].position.set(BP.x + 2.6 - pulse * sk, 0.3, BP.z); bArrows[3].rotation.set(0, 0, Math.PI / 2);
        bArrows.forEach((a, k) => a.scale.setScalar(Math.max(0.01, k < 2 ? pk(t, crackT - 0.3) : pk(t, sqT - 0.3)))); } }

    // climber (S13-S15)
    { const v = t >= T0(13) && t < T0(16); climber.visible = v; mudLump.visible = false; patch.visible = false;
      if (v) {
        const th = Math.PI / 2 + 0.45; let y = 0;
        if (t >= T0(15)) y = 3.4 * prog(t, T0(15) + 0.1, Math.max(0.6, patchT - 0.4 - T0(15)), ease.inOut);
        const f = hutFrame(HERO, th, y + 0.4, 0); const p = V3(Math.cos(th), 0, Math.sin(th)).multiplyScalar(HERO.r(Math.max(0, y)) + 0.24); p.y = y;
        climber.position.copy(p); climber.rotation.y = Math.atan2(f.n.z, -f.n.x);
        const climbing = t >= T0(15) && t < patchT - 0.3;
        climber.userData.walk(t, climbing, 9);
        if (t < T0(15)) { climber.userData.head.rotation.z = 0.6 * prog(t, T0(13) + 0.2, 0.6); climber.userData.arms[1].rotation.z = -0.4; }
        else { climber.userData.head.rotation.z = 0.2; climber.userData.arms.forEach((a, i) => (a.rotation.z = -2.6 + (climbing ? 0.5 * Math.sin(t * 9 + i * Math.PI) : 0))); }
        if (t >= T0(15)) {
          const pt = prog(t, patchT - 0.3, 0.8);
          const pf = hutFrame(HERO, th + 0.12, 4.3, 0.06); patch.visible = pt > 0.01; patch.position.copy(pf.p); patch.lookAt(pf.p.clone().add(pf.n)); patch.scale.setScalar(Math.max(0.01, pt));
          if (t >= patchT - 0.3) climber.userData.arms[0].rotation.z = -2.6 + 0.5 * Math.sin(t * 12);
          mudLump.visible = pt < 0.9; const hand = V3(); climber.userData.arms[0].updateMatrixWorld(); climber.userData.arms[0].localToWorld(hand.set(0, -0.7, 0)); mudLump.position.copy(hand);
        }
      } }
    // rain + run-off (S16-S17)
    rain.visible = rainy;
    if (rainy) { const c = camera.position, look = V3(); camera.getWorldDirection(look); const cx = c.x + look.x * 8, cy = c.y, cz = c.z + look.z * 8;
      for (let i = 0; i < NRn; i++) { const [rx, ry, rz] = RN[i]; const y = cy + 10 - (((ry * 20 + t * 20) % 20)); let px = cx + rx * 12, pz = cz + rz * 12; const dx = px - c.x, dz = pz - c.z, dd = Math.hypot(dx, dz); if (dd < 3) { px = c.x + dx / dd * 3; pz = c.z + dz / dd * 3; } dm.position.set(px, y, pz); dm.rotation.set(0, 0, 0.1); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
      rain.instanceMatrix.needsUpdate = true; }
    drops.visible = t >= T0(16) && t < T0(17);
    if (drops.visible) { const k0 = prog(t, steerT - 1.0, 0.8);
      DRP.forEach(([th0, ph], i) => { const c = (t * 0.45 + ph) % 1; const y = lerp(HERO.H - 1.5, 0.2, c); const zig = 0.18 * Math.abs(((y / 0.5) % 1) - 0.5) * 2; const f = hutFrame(HERO, th0 + 0.13 + zig / Math.max(0.5, HERO.r(y)), y, 0.16); dm.position.copy(f.p); if (c > 0.96) dm.position.addScaledVector(f.n, (c - 0.96) * 20); dm.scale.setScalar(Math.max(0.01, k0)); dm.rotation.set(0, 0, 0); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); });
      drops.instanceMatrix.needsUpdate = true; }
    // wisps + pot (S17)
    { const v = t >= T0(17) && t < T0(18); const lk = prog(t, potT - 0.5, 0.5, ease.in);
      wisps.forEach((m, k) => { m.visible = v; if (!v) return; const c = ((t * 0.5 + k / NW) % 1); const a = k * 2.4; m.position.set(Math.cos(a) * c * 0.8, HERO.H + 0.1 + c * 3.2, Math.sin(a) * c * 0.8); m.scale.setScalar(0.6 + c * 2.2); m.material.opacity = 0.55 * (1 - c) * (1 - lk) * prog(t, holeT - 0.6, 0.5); });
      lid.visible = v && t >= potT - 0.5; lid.position.set(0, HERO.H - 0.02 + (1 - lk) * 2.5, 0); lid.rotation.z = (1 - lk) * 0.8 + (lk >= 1 ? 0.06 * Math.sin((t - potT) * 18) * Math.max(0, 1 - (t - potT) * 1.5) : 0); }
    // upkeep crew on a compound hut + kids (S18)
    { const v = t >= T0(18) && t < T0(19); const H = compHuts[1];
      upkeep.forEach((p, k) => { p.visible = v; if (!v) return; const th = 0.7 + (k - 1) * 0.42; const y = [0, 1.6, 3.0][k] + (k ? 0.1 * Math.sin(t * 3 + k) : 0); const rr = H.prof.r(y) + 0.32; p.position.set(H.x + Math.cos(th) * rr, y, H.z + Math.sin(th) * rr); const f = hutFrame(H.prof, th, y + 0.4); p.rotation.y = Math.atan2(f.n.z, -f.n.x); p.userData.walk(t, false); p.userData.arms.forEach((a, i) => (a.rotation.z = -2.3 + 0.5 * Math.sin(t * 6 + i * 2 + k))); });
      kids.forEach((p, k) => { p.visible = v; if (!v) return; p.position.set(H.x + 4.6 + k * 0.9, 0, H.z + 2.6 + k * 0.7 + (k % 2) * 0.4); p.rotation.y = Math.PI * 0.85; p.userData.walk(t, false); p.userData.body.position.y = Math.abs(Math.sin(t * 5 + k)) * 0.12; }); }
    yardFolk.forEach((p, k) => { const v = t >= T0(18); p.visible = v; if (!v) return; const a = k * 0.8 + t * 0.08 * (k % 2 ? 1 : -1); const R = 8 + (k % 3) * 2.5; p.position.set(Math.cos(a) * R, 0, -8 + Math.sin(a) * R * 0.6 + 6); p.rotation.y = -a + (k % 2 ? 0 : Math.PI); p.userData.walk(t, true); });
    yardHerd.forEach((z, k) => { z.visible = t >= T0(18); z.position.set(-17 + k * 3 + t * 0.15, 0, 6 + k * 2); z.userData.walk(t); });

    // Gus: S12 necklace gag; S20 finale
    let gOn = false;
    neck.forEach(n => (n.visible = false));
    if (t >= T0(12) && t < T0(13)) {
      gOn = true; gus.scale.setScalar(0.7);
      const k = prog(t, T0(12), 0.5, ease.out);
      gus.position.set(GG.x, (1 - k) * 1.2, GG.z); { const ca = Math.PI / 2 + lerp(0.75, -0.45, ease.cruise(clamp((t - T0(12)) / (T0(13) - T0(12))))); gus.rotation.set(0, Math.atan2(-Math.sin(ca), Math.cos(ca)) + 0.35, 0); }
      gus.userData.flap(t, k < 0.98);
      const up = t < flopT ? 1 : 1 - prog(t, flopT, 0.4);
      if (k >= 0.98) gWings.forEach(w => (w.rotation.x = (-1.25 * up + 0.2) * w.userData.side));
      gus.updateMatrixWorld();
      const pA = V3(), pB = V3(); gus.localToWorld(pA.set(0.15, 1.55, 0.95)); gus.localToWorld(pB.set(0.15, 1.55, -0.95));
      const fk = prog(t, gFlipT - 0.15, 0.4, ease.inOut);
      neck.forEach((n, i) => { n.visible = k > 0.5; const u = i / (NN - 1); const base = pA.clone().lerp(pB, u); const sag = 0.55 * (1 - Math.pow(2 * u - 1, 2));
        let p = base.clone(); p.y += lerp(-sag, sag * 1.3, fk);
        if (t >= flopT) { const ft = t - flopT - (Math.abs(u - 0.5)) * 0.15; if (ft > 0) { const heap = V3(GG.x + 0.55 + (i % 4) * 0.08 - 0.12, 0.06 + Math.floor(i / 5) * 0.07, GG.z + 0.55 + ((i * 3) % 5) * 0.06); const ff = clamp(ft / 0.45); p = p.lerp(heap, ff * ff); if (ff >= 1) p.y += Math.abs(Math.sin((ft - 0.45) * 14)) * 0.1 * Math.max(0, 1 - (ft - 0.45) * 2); } }
        n.position.copy(p); });
      if (t >= flopT + 0.4) gus.rotation.z = -0.15 * prog(t, flopT + 0.4, 0.3);
    }
    if (t >= T0(20)) {
      gOn = true; gus.scale.setScalar(0.55);
      const k = prog(t, T0(20), 0.6, ease.out);
      gus.position.set(GE.x, (1 - k) * 0.8, GE.z);
      const cp = endCam(t).pos, yaw = Math.atan2(-(cp[2] - GE.z), cp[0] - GE.x);
      gus.rotation.set(0, yaw + 0.45 + Math.sin(t * 2.1) * 0.06, 0.05 * Math.sin(t * 5.5)); if (k >= 1) gus.position.y += Math.max(0, Math.sin(t * 5.5)) * 0.1;
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gWings.forEach(w => (w.rotation.x = 1.25 * w.userData.side));
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const bubbleAt = (bb, obj, lp, t, t0, t1, cam, frac = 0.1) => { if (t >= t0 && t < t1) { const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(lp)); const [hx, hy] = toScreen(hd, cam); screenPlace(bb, cam, clamp(hx * ASP + 0.05, -0.8, 0.3), clamp(hy * 1.78 + 0.12, 0.3, 1.25), fit(bb, frac), pk(t, t0)); } else bb.visible = false; };
  const post = (t, cam) => {
    const TOP = 1.1, T2 = TOP - 0.42;
    shown(Lb.cam, t, camT - 0.3, T0(1), 0, TOP, 0.09, cam);
    shown(Lb.riv, t, rivT - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.mus, t, musT - 0.2, T0(2), 0, T2, 0.08, cam);
    shown(Lb.quick, t, quickT, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.notim, t, timT - 0.2, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.lean, t, leanT - 0.2, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.noroof, t, closeT - 0.1, T0(5), 0, T2, 0.09, cam);
    shown(Lb.lift, t, halfT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.dry, t, dryT - 0.1, T0(6), 0, T2, 0.08, cam);
    shown(Lb.thick, t, thickT - 0.1, T0(7), 0, TOP, 0.09, cam);
    shown(Lb.thin, t, strawT + 0.5, T0(7), 0, T2, 0.08, cam);
    shown(Lb.h9, t, nineT - 0.1, T0(8), 0, TOP, 0.11, cam);
    shown(Lb.shell, t, shellT - 0.1, T0(8), 0, T2, 0.08, cam);
    shown(Lb.dome, t, domeT - 0.4, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.cat, t, catT - 0.2, T0(10), 0, TOP, 0.09, cam);
    shown(Lb.pull, t, catT + 0.6, T0(10), 0, T2, 0.08, cam);
    shown(Lb.flip, t, flipT + 0.3, T0(11), 0, TOP, 0.09, cam);
    shown(Lb.comp, t, pushT - 0.1, T0(11), 0, T2, 0.08, cam);
    shown(Lb.crack, t, crackT - 0.1, T0(12), 0, TOP, 0.09, cam);
    shown(Lb.holds, t, sqT - 0.1, T0(12), 0, T2, 0.09, cam);
    bubbleAt(B.huh, gus, V3(0.7, 1.6, 0), t, flopT + 0.3, T0(13), cam, 0.09);
    shown(Lb.beads, t, bpT - 0.2, T0(13), 0, TOP, 0.09, cam);
    shown(Lb.noscaf, t, T0(13) + 0.3, T0(14), 0, TOP, 0.1, cam);
    bubbleAt(B.up, climber, V3(0, 2.0, 0), t, reachT - 0.4, T0(14), cam, 0.09);
    shown(Lb.ridges, t, pressT - 0.1, T0(15), 0, TOP, 0.09, cam);
    shown(Lb.foot, t, footT - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.patch, t, patchT - 0.1, T0(16), 0, T2, 0.08, cam);
    shown(Lb.rain, t, steerT - 0.2, T0(17), 0, TOP, 0.09, cam);
    shown(Lb.vent, t, holeT - 0.1, T0(18), 0, TOP, 0.1, cam);
    shown(Lb.pot, t, potT - 0.1, T0(18), 0, T2, 0.09, cam);
    shown(Lb.know, t, knowT - 0.2, T0(19), 0, TOP, 0.09, cam);
    shown(Lb.title, t, T0(19) + 0.3, T0(20), 0, 1.3, 0.11, cam);
    shown(Lb.sub, t, T0(19) + 0.8, T0(20), 0, 0.92, 0.06, cam);
    shown(Lb.sub2, t, T0(19) + 1.3, T0(20), 0, 0.66, 0.05, cam);
    if (t >= T0(20) + 0.6) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.3, 0));
      let [hx, hy] = toScreen(hd, cam); hx *= ASP;
      screenPlace(B.next, cam, clamp(hx + 0.1, -0.8, 0.5), Math.min(hy * 1.78 - 0.05, -0.42), 0.085, pk(t, T0(20) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  // S0 hook: low fast run through the grass, past the zebu herd
  dir.follow(0, (t, u) => { const z = lerp(182, 110, u); return { pos: [-30 + Math.sin(t * 2.2) * 0.6, 0.9 + Math.sin(t * 3.1) * 0.2, z], look: [-30 + Math.sin(t * 2.2 + 0.8) * 1.6, 0.9, z - 12] }; });
  // S1 river: skim the reeds then rise over the bend
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-34, -18, k), lerp(2.2, 9, k), lerp(-52, -46, k)], look: [lerp(-24, -8, k), lerp(0.8, 0, k), RZ + 2] }; });
  // S2-S3 hero site: close orbit as the low wall rises, then looking into the open ring
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(clamp((t - T0(2)) / (T1(3) - T0(2)))); const a = lerp(0.6, 2.6, k), R = lerp(7, 6, k); return { pos: [Math.cos(a) * R, lerp(2.6, 6.8, k), Math.sin(a) * R], look: [0, lerp(0.6, 1.5, k), 0] }; });
  // S4 rising orbit as the wall climbs and closes
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); const a = lerp(2.4, 3.5, k), R = lerp(9, 12, k); const top = Math.min(9, 1.5 + 7.5 * clamp((t - T0(4) - 0.3) / (D(4) - 0.8))); return { pos: [Math.cos(a) * R, top + 1.5, Math.sin(a) * R], look: [0, top - 1.2, 0] }; });
  // S5 close on the demo hut as coils go on
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); const a = Math.PI / 2 + lerp(0.8, -0.3, k); return { pos: [DP.x + Math.cos(a) * 5.0, lerp(3.4, 3.9, k), DP.z + Math.sin(a) * 5.0], look: [DP.x, lerp(2.2, 2.6, k), DP.z] }; });
  // S6 cutaway: tilt from the thick straw base up to the thin top
  dir.follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [CP.x + lerp(-4.5, 3.5, k), lerp(1.2, 7.0, k), CP.z + lerp(8.5, 10.5, k)], look: [CP.x, lerp(1.8, 5.6, k), CP.z] }; });
  // S7-S8 vertical tilt up the hut beside the 9 m rod, then pull aside to show the dome ghost
  dir.follow(T0(7), (t, u) => { const k = ease.inOut(clamp((t - T0(7)) / (T1(7) - T0(7)))); const k2 = ease.inOut(clamp((t - T0(8)) / D(8))); const a = lerp(0.2, 1.1, k); return { pos: [lerp(4.2 + Math.cos(a) * 3.2, -2.5, k2), lerp(1.2, 7.5, k) + k2 * 0.5, lerp(3.4 + Math.sin(a) * 3.5, 15, k2)], look: [lerp(1.2, -4.2, k2), lerp(1.4, 6.5, k) - k2 * 2.6, 0] }; });
  // S9-S10 chain diagram beside the hut, then the flip onto it
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(clamp((t - T0(9)) / (T1(10) - T0(9)))); return { pos: [lerp(-16, 3.5, k), lerp(2.2, 3.0, k), lerp(14.5, 16.5, k) + Math.sin(k * Math.PI) * -2], look: [lerp(-9.5, -0.8, k), lerp(5.8, 5.2, k), 0] }; });
  // S11 close on the blocks, then up the shell
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [BP.x + lerp(-3.4, 3.4, k), lerp(0.8, 1.6, k), BP.z + lerp(3.4, 3.0, k)], look: [BP.x + lerp(-1.6, 1.6, k), lerp(0.3, 1.0, k), BP.z] }; });
  // S12 Gus gag
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); const a = Math.PI / 2 + lerp(0.75, -0.45, k); return { pos: [GG.x + Math.cos(a) * 3.4, lerp(1.2, 0.9, k), GG.z + Math.sin(a) * 3.4], look: [GG.x + 0.1, 0.8, GG.z] }; });
  // S13-S14 low behind the builder looking up the smooth wall, then rising as ridges sweep up
  const thC = Math.PI / 2 + 0.45;
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(clamp((t - T0(13)) / (T1(14) - T0(13)))); const a = thC + lerp(0.6, -0.5, k); const R = lerp(7.2, 6.6, k); return { pos: [Math.cos(a) * R, lerp(1.2, 7.0, k), Math.sin(a) * R], look: [Math.cos(thC) * 2.5, lerp(2.2, 5.4, k), Math.sin(thC) * 2.5] }; });
  // S15 alongside the climber
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); const a = thC + lerp(0.5, 0.3, k); const y = lerp(1.6, 4.4, k); return { pos: [Math.cos(a) * 6.0, y + 0.6, Math.sin(a) * 6.0], look: [Math.cos(thC) * 2.5, y, Math.sin(thC) * 2.5] }; });
  // S16 storm: drops running down the ridges
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); const a = Math.PI / 2 + lerp(-0.3, 0.2, k); return { pos: [Math.cos(a) * 6.2, lerp(6.5, 2.5, k), Math.sin(a) * 6.2], look: [Math.cos(a) * 2.0, lerp(5.2, 2.6, k), Math.sin(a) * 2.0] }; });
  // S17 rise to the apex
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); const a = 1.2 + k * 0.6; return { pos: [Math.cos(a) * lerp(4.5, 3.4, k), lerp(8.6, 11.6, k), Math.sin(a) * lerp(4.5, 3.4, k)], look: [0, lerp(8.6, 9.4, k), 0] }; });
  // S18 upkeep crew on a compound hut
  const H1 = compHuts[1];
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); const a = 0.7 + lerp(0.5, -0.15, k); return { pos: [H1.x + Math.cos(a) * 9, lerp(2.2, 4.0, k), H1.z + Math.sin(a) * 9], look: [H1.x + Math.cos(a) * 1.5, 2.2, H1.z + Math.sin(a) * 1.5] }; });
  // S19 golden rising orbit over the compound
  dir.follow(T0(19), (t, u) => { const k = ease.cruise(u); const a = lerp(0.85, 1.85, k), r = lerp(30, 36, k); return { pos: [Math.cos(a) * r, lerp(5, 20, k), -8 + Math.sin(a) * r], look: [0, lerp(4, 2, k), -10] }; });
  // S20 Gus in the yard facing camera; camera tracks alongside at constant distance
  dir.follow(T0(20), (t, u) => endCam(t));
  function endCam(t) {
    const u = clamp((t - T0(20)) / 4);
    const out = V3(0.25, 0, 1).normalize(), tan = V3(out.z, 0, -out.x);
    const s = lerp(-0.45, 0.35, u), d = 4.1;
    const fw = out.clone().multiplyScalar(Math.cos(s)).addScaledVector(tan, Math.sin(s)).normalize();
    const pos = GE.clone().addScaledVector(fw, d).add(V3(0, 1.6, 0));
    return { pos: pos.toArray(), look: GE.clone().add(V3(0, 1.38, 0)).addScaledVector(fw, -0.6).toArray() };
  }

  const punchT = [camT, rivT, timT, closeT, halfT, thickT, nineT, catT, pushT, sqT, flopT, pressT, footT, steerT, holeT, T0(19) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [camT, rivT, musT, quickT, timT, leanT, closeT, halfT, dryT, thickT, strawT, nineT, shellT, domeT, catT, flipT, pushT, crackT, sqT, bpT, T0(13) + 0.3, reachT, pressT, footT, patchT, steerT, holeT, potT, knowT, T0(19) + 0.3, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let b = 0; b < NB; b++) sfx.push({ t: bandT(b), type: 'thud' });
  sfx.push({ t: flopT + 0.4, type: 'thud' }, { t: potT, type: 'ding' }, { t: closeT, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Mousa Broch, Shetland — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, sheep, grassTexture, dryStoneTexture, beachTexture, longship, roundhouse, petrelHead } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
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

  // ---------------- materials ----------------
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);   // cutaway keeps z <= 0
  const C = { clippingPlanes: [clipPlane], clipShadows: true };
  const stoneT = dryStoneTexture(7); stoneT.repeat.set(36, 15);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.95, side: THREE.DoubleSide, ...C });
  const stoneTi = dryStoneTexture(9, [120, 112, 100]); stoneTi.repeat.set(14, 12);
  const stoneMatIn = new THREE.MeshStandardMaterial({ map: stoneTi, roughness: 0.95, side: THREE.DoubleSide, ...C });
  const stoneTs = dryStoneTexture(13); stoneTs.repeat.set(3, 2);
  const stoneMatS = new THREE.MeshStandardMaterial({ map: stoneTs, roughness: 0.95 });
  const sectMat = new THREE.MeshStandardMaterial({ map: (() => { const t = dryStoneTexture(21, [104, 96, 86]); t.repeat.set(0.25, 0.3); return t; })(), roughness: 1, side: THREE.DoubleSide });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x9c9284, roughness: 0.9, ...C });
  const slabHi = new THREE.MeshStandardMaterial({ color: 0xd9a75a, roughness: 0.8, ...C });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x16120f, roughness: 1, ...C });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x7d7262, roughness: 1, ...C });
  const darkS = kit.mat(0x16120f);

  // ---------------- world: island, beach, sea, far shore ----------------
  const gT = grassTexture(3, '#86a35e'); gT.repeat.set(400, 400);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 3000), new THREE.MeshStandardMaterial({ map: gT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(-18 + 800, 0, 0); ground.receiveShadow = true; scene.add(ground);
  const bT = beachTexture(); bT.repeat.set(4, 600);
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(14, 3000), new THREE.MeshStandardMaterial({ map: bT, roughness: 1 }));
  beach.rotation.x = -Math.PI / 2; beach.rotation.y = -Math.atan2(0.9, 14); beach.position.set(-25, -0.42, 0); beach.receiveShadow = true; scene.add(beach);
  const sea = kit.water(scene, [4000, 4000], [-1500, -0.7, 0]);
  // far shore (mainland across the sound) with a ruined broch stump on it
  { const r = rng(2), mm = kit.mat(0x8f9c6c, { roughness: 1 }), mm2 = kit.mat(0x7f8c62, { roughness: 1 });
    const land = new THREE.Mesh(new THREE.BoxGeometry(400, 4, 3000), mm); land.position.set(-760, 1, 0); scene.add(land);
    for (let k = 0; k < 40; k++) { const h = 20 + r() * 60, w = 90 + r() * 120; const m = new THREE.Mesh(new THREE.SphereGeometry(w, 9, 6, 0, TAU, 0, Math.PI / 2), k % 2 ? mm : mm2); m.scale.y = h / w; m.position.set(-640 - r() * 220, 2, -1400 + k * 72); scene.add(m); }
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(6, 7.5, 5, 18), stoneMatS); stump.position.set(-566, 5.5, -30); scene.add(stump); }
  // boulders + flat slabs on the beach (instanced) — the hook skims over these
  const BS = [];
  { const r = rng(5);
    for (let z = -260; z < 260; z += 0.45) for (let j = 0; j < 4; j++) { const x = -31 + r() * 12; if (r() < 0.35) continue; const y = lerp(-0.85, -0.05, (x + 31) / 13); const w = 0.3 + r() * 0.8; BS.push({ p: [x, y + 0.08, z + r() * 0.4], s: [w, 0.1 + r() * 0.18, w * (0.5 + r() * 0.5)], ry: r() * 3, rz: (r() - 0.5) * 0.2, c: [0x7a7266, 0x8a8274, 0x676056, 0x938a7a][Math.floor(r() * 4)] }); } }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), BS);
  // round boulders
  { const r = rng(15), N = 700, bm = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8c8476), N, true);
    for (let i = 0; i < N; i++) { const x = -30 + r() * 10, z = -260 + r() * 520, s = 0.2 + Math.pow(r(), 3) * 0.8; dm.position.set(x, lerp(-0.8, 0, (x + 31) / 13), z); dm.rotation.set(r() * 3, r() * 3, 0); dm.scale.set(s * 1.3, s * 0.6, s); dm.updateMatrix(); bm.setMatrixAt(i, dm.matrix); }
    bm.instanceMatrix.needsUpdate = true; }
  // surf: foam strips that wash up and back
  const NFo = 160, foam = inst(scene, new THREE.BoxGeometry(1, 0.06, 1), kit.mat(0xf4f7f6, { roughness: 0.6 }), NFo, false);
  const foP = []; { const r = rng(8); for (let i = 0; i < NFo; i++) foP.push([-260 + i * 3.25 + r() * 2, r() * TAU, 2 + r() * 4]); }
  // dry-stone dykes (field walls) and grass tufts
  const dykes = [];
  const dyke = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), tx = stoneTs.clone(); tx.needsUpdate = true; tx.repeat.set(len / 1.3, 1.6); const m = kit.box(scene, [len, 1.4, 0.7], 0, [(x0 + x1) / 2, 0, (z0 + z1) / 2], { material: new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 }) }); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); dykes.push(m); return m; };
  dyke(4.5, 14.5, 11.5, 14.5); dyke(11.5, 14.5, 26, 30); dyke(-8, 26, 4.5, 14.5); dyke(30, -40, 60, -10); dyke(26, 30, 60, 34);
  { const r = rng(19), N = 1600, tm = inst(scene, new THREE.ConeGeometry(0.12, 0.5, 4), kit.mat(0x6f9046), N, false);
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = 9 + r() * 120, x = -17 + Math.abs(Math.cos(a) * d) * (r() < 0.8 ? 1 : 0.2), z = Math.sin(a) * d * 1.4; dm.position.set(x + 2, 0.2, z); dm.rotation.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); dm.scale.setScalar(0.7 + r() * 0.8); dm.updateMatrix(); tm.setMatrixAt(i, dm.matrix); }
    tm.instanceMatrix.needsUpdate = true; }
  // roundhouses and fields (farm vignette) east of the broch
  const houses = [roundhouse(kit, scene, [26, -14], stoneMatS, 1), roundhouse(kit, scene, [34, -2], stoneMatS, 0.85), roundhouse(kit, scene, [22, -30], stoneMatS, 0.9)];
  const smoke = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0xdedad2, { transparent: true, opacity: 0.6 })); scene.add(m); smoke.push(m); }
  const field = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), kit.mat(0x9a7a4e)); field.rotation.x = -Math.PI / 2; field.position.set(44, 0.03, -22); field.receiveShadow = true; scene.add(field);
  { const r = rng(31), N = 300, cm = inst(scene, new THREE.ConeGeometry(0.1, 0.6, 4), kit.mat(0xc8b45a), N, false); for (let i = 0; i < N; i++) { dm.position.set(32 + r() * 24, 0.3, -28 + r() * 12); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); cm.setMatrixAt(i, dm.matrix); } cm.instanceMatrix.needsUpdate = true; }

  // sheep flock (wanders; scatters in the hook)
  const flock = []; { const r = rng(23); for (let k = 0; k < 26; k++) { const sh = sheep(kit, scene, k); const home = k < 9 ? [-14 + r() * 5, 60 - k * 4.5] : [14 + r() * 24, -6 + r() * 26]; sh.userData.home = home; sh.userData.ph = r() * TAU; flock.push(sh); } }

  // ---------------- the broch ----------------
  const H = 13.3, BASE = 3.0, R_IN = 3.0, R_IN2 = 4.0, SKIN = 1.1, NLEV = 7;
  const LEV = Array.from({ length: NLEV }, (_, k) => BASE + k * (H - 0.3 - BASE) / (NLEV - 1));
  const prof = { cv: 0, bulge: 0 };
  const rOut = y => { const straight = 6.8, curved = 6.0 + 1.5 * Math.pow(1 - y / H, 2.2); return lerp(straight, curved, prof.cv) + prof.bulge * Math.sin(Math.PI * clamp(y / H)) * 1.6; };
  const broch = new THREE.Group(); scene.add(broch);
  const NY = 30;
  const latheFace = (fr, y0, y1, mat) => { const pts = []; for (let j = 0; j <= NY; j++) { const y = lerp(y0, y1, j / NY); pts.push(new THREE.Vector2(fr(y), y)); } return new THREE.LatheGeometry(pts, 72); };
  const mk = (mat, cast = true) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = cast; m.receiveShadow = true; broch.add(m); return m; };
  const outerFace = mk(stoneMat), outerInner = mk(stoneMatIn), innerOuter = mk(stoneMatIn), innerFace = mk(stoneMatIn), capO = mk(stoneMatIn), capI = mk(stoneMatIn);
  const courtyard = new THREE.Mesh(new THREE.CircleGeometry(R_IN, 40), floorMat); courtyard.rotation.x = -Math.PI / 2; courtyard.position.y = 0.03; broch.add(courtyard);
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 12), darkMat); hearth.position.set(0.3, 0.06, -0.8); broch.add(hearth);
  const section = new THREE.Mesh(new THREE.BufferGeometry(), sectMat); section.position.z = 0.02; section.receiveShadow = true; broch.add(section);
  // slabs: one instanced ring per level
  const NSL = 44;
  const slabs = LEV.map(() => { const m = inst(broch, new THREE.BoxGeometry(1, 0.24, 1), slabMat, NSL, true); return m; });
  // stairs
  const NST = 46, ST_A0 = -Math.PI * 0.95, ST_A1 = ST_A0 + TAU * 1.05;
  const stairs = inst(broch, new THREE.BoxGeometry(1, 0.22, 0.42), slabHi, NST, true);
  const stairPos = k => { const f = k / (NST - 1), y = BASE + 0.1 + f * (H - BASE - 0.6), a = lerp(ST_A0, ST_A1, f); return { y, a, r: (R_IN2 + rOut(y) - SKIN) / 2, w: rOut(y) - SKIN - R_IN2 }; };
  // voids in the inner wall (dark slots in columns)
  let voidsM;
  { const L = []; for (const a of [-2.2, -1.2, -0.25, 1.9]) for (let k = 1; k < NLEV; k++) L.push({ p: [Math.sin(a) * (R_IN - 0.02), LEV[k] - 0.75, Math.cos(a) * (R_IN - 0.02)], s: [0.45, 0.8, 0.12], ry: a }); voidsM = instBoxes(broch, darkMat, L, false); }
  // entrance (west, -X): dark opening + lintel; petrel gaps on the south face
  const door = kit.box(broch, [1.3, 1.5, 1.1], 0, [0, 0, 0], { material: darkMat });
  const lintel = kit.box(broch, [1.3, 0.32, 1.8], 0, [0, 0, 0], { material: slabMat });
  const GAPS = []; { const r = rng(41); for (let k = 0; k < 16; k++) GAPS.push([(r() - 0.5) * 0.55, 1.0 + r() * 3.0, r()]); }
  const gapM = GAPS.map(() => kit.box(broch, [0.32, 0.22, 0.2], 0, [0, 0, 0], { material: darkMat, center: true }));
  const heads = GAPS.map(() => petrelHead(kit, broch));
  const face = (a, y, out = 0) => { const r = rOut(y) + out; return V3(Math.sin(a) * r, y, Math.cos(a) * r); };
  let profKey = '';
  const rebuild = () => {
    const key = prof.cv.toFixed(3) + prof.bulge.toFixed(3); if (key === profKey) return; profKey = key;
    const set = (m, g) => { m.geometry.dispose(); m.geometry = g; };
    set(outerFace, latheFace(rOut, 0, H));
    set(outerInner, latheFace(y => rOut(y) - SKIN, BASE, H));
    set(innerOuter, latheFace(() => R_IN2, BASE, H));
    set(innerFace, latheFace(() => R_IN, 0, H));
    { const g = new THREE.RingGeometry(rOut(H) - SKIN, rOut(H), 72, 1); g.rotateX(-Math.PI / 2); g.translate(0, H, 0); set(capO, g); }
    { const g = new THREE.RingGeometry(R_IN, R_IN2, 72, 1); g.rotateX(-Math.PI / 2); g.translate(0, H, 0); set(capI, g); }
    // cross-section shapes (both sides of the cut)
    const shapes = [];
    for (const s of [1, -1]) {
      const poly = pts => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(s * x, y) : sh.moveTo(s * x, y))); sh.closePath(); shapes.push(sh); };
      const o = []; for (let j = 0; j <= 12; j++) { const y = j / 12 * BASE; o.push([rOut(y), y]); }
      poly([[R_IN, 0], ...o, [R_IN, BASE]]);
      const oS = []; for (let j = 0; j <= NY; j++) { const y = lerp(BASE, H, j / NY); oS.push([rOut(y), y]); }
      poly([...oS, ...oS.slice().reverse().map(([x, y]) => [x - SKIN, y])]);
      poly([[R_IN, BASE], [R_IN2, BASE], [R_IN2, H], [R_IN, H]]);
    }
    set(section, new THREE.ShapeGeometry(shapes));
    // slab rings sized to the gap at each level
    slabs.forEach((m, li) => { const y = LEV[li], r0 = R_IN2 - 0.15, r1 = rOut(y) - SKIN + 0.15; for (let k = 0; k < NSL; k++) { const a = k / NSL * TAU; dm.position.set(Math.sin(a) * (r0 + r1) / 2, y, Math.cos(a) * (r0 + r1) / 2); dm.rotation.set(0, a, 0); dm.scale.set(0.62, 1, r1 - r0); dm.updateMatrix(); m.setMatrixAt(k, dm.matrix); } m.instanceMatrix.needsUpdate = true; m.userData.r = [r0, r1]; });
    const dp = face(-Math.PI / 2, 0.8, -0.58); door.position.set(dp.x, 0, 0); door.rotation.y = 0;
    const lp = face(-Math.PI / 2, 1.85, -0.55); lintel.position.set(lp.x, 1.42, 0);
    GAPS.forEach(([a, y], k) => { const p = face(a, y, -0.06); gapM[k].position.copy(p); gapM[k].rotation.y = a; });
  };
  rebuild();

  // naive solid drum (S2-S4): one fat wall with a tiny room
  const naive = new THREE.Group(); broch.add(naive);
  const R_N0 = 1.4;
  { const o = new THREE.Mesh(latheFace(() => 6.83, 0, H), stoneMat); o.castShadow = o.receiveShadow = true; naive.add(o);
    const i = new THREE.Mesh(latheFace(() => R_N0, 0, H), stoneMatIn); naive.add(i);
    const g = new THREE.RingGeometry(R_N0, 6.83, 72, 1); g.rotateX(-Math.PI / 2); g.translate(0, H, 0); const cap = new THREE.Mesh(g, stoneMatIn); naive.add(cap);
    const sh = []; for (const s of [1, -1]) { const p = new THREE.Shape(); p.moveTo(s * R_N0, 0); p.lineTo(s * 6.83, 0); p.lineTo(s * 6.83, H); p.lineTo(s * R_N0, H); p.closePath(); sh.push(p); }
    const sec = new THREE.Mesh(new THREE.ShapeGeometry(sh), sectMat); sec.position.z = 0.04; naive.add(sec); }

  // dimension rods
  const dimMat = kit.mat(0xffb648, { emissive: 0x553300, emissiveIntensity: 0.6 }), dimMat2 = kit.mat(0x8fe0ff, { emissive: 0x113344, emissiveIntensity: 0.6 });
  const dim15 = kit.rod(scene, [-7.5, 0.35, 0.6], [7.5, 0.35, 0.6], 0.12, 0, { material: dimMat });
  const dim6 = kit.rod(scene, [-3, 1.5, 0.6], [3, 1.5, 0.6], 0.12, 0, { material: dimMat2 });
  const dim13 = kit.rod(scene, [9.4, 0, 3], [9.4, H, 3], 0.14, 0, { material: dimMat });
  const ends = [[-7.5, 0.35, 0.6], [7.5, 0.35, 0.6], [-3, 1.5, 0.6], [3, 1.5, 0.6], [9.4, 0, 3], [9.4, H, 3]].map(([x, y, z], k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), k === 2 || k === 3 ? dimMat2 : dimMat); m.position.set(x, y, z); scene.add(m); return m; });
  // arrows (lean out / lean in)
  const arrows = []; for (let k = 0; k < 10; k++) { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 10), kit.mat(0xff5a3c, { unique: true, emissive: 0x551100, emissiveIntensity: 0.5 })); c.rotation.z = -Math.PI / 2; c.position.x = 0.9; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 8), c.material); st.rotation.z = Math.PI / 2; st.position.x = 0; g.add(c, st); scene.add(g); g.userData.c = c; arrows.push(g); }

  // ---------------- people, ships, birds ----------------
  const tunics = [0x8a6a48, 0x6f7f5a, 0x9a5a3a, 0x5a6a8a, 0x7a5a6a];
  const builders = [0, 1, 2, 3, 4].map(k => { const f = folk(kit, scene, tunics[k], k * 1.7); const sl = kit.box(f.userData.body, [0.9, 0.12, 0.6], 0x9e9686, [0, 1.85, 0]); f.userData.slab = sl; return f; });
  const stacks = [[-12.5, 10], [-11, 13.5], [-14, 15.5]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const L = []; for (let k = 0; k < 9; k++) L.push(kit.box(g, [1.3 - (k % 3) * 0.15, 0.16, 0.8], 0, [(k % 2) * 0.1, k * 0.17, 0], { material: k % 2 ? slabMat : stoneMatS })); g.userData.L = L; return g; });
  const hopSlabs = []; for (let k = 0; k < 9; k++) { const m = kit.box(scene, [1.1, 0.14, 0.7], 0x9e9686, [0, 0, 0], { center: true }); hopSlabs.push(m); }
  const squeezed = folk(kit, broch, 0x9a5a3a, 0.4); squeezed.position.set(0, 0, -0.3); squeezed.rotation.y = -Math.PI / 2;
  const climber = folk(kit, broch, 0x5a6a8a, 1.2);
  const ducker = folk(kit, scene, 0x6f7f5a, 2.2);
  const crowd = []; for (let k = 0; k < 10; k++) crowd.push(folk(kit, scene, tunics[k % 5], k));
  const ship = longship(kit, scene);
  const couple = [folk(kit, scene, 0x3f6f9a, 0.3), folk(kit, scene, 0xb8402e, 1.1, { hair: 0xc89a4a })];
  const boat = new THREE.Group(); scene.add(boat);
  { kit.box(boat, [7, 1.2, 2.6], 0xf2f2ee, [0, -0.3, 0]); kit.box(boat, [3, 1.4, 2.2], 0x3f6f9a, [-0.5, 0.9, 0]); kit.box(boat, [3.1, 0.4, 2.3], 0x2d3a46, [-0.5, 1.6, 0]); kit.box(boat, [0.2, 0.9, 2.6], 0xe8402f, [3.4, 0.3, 0]); }
  const jetty = kit.box(scene, [10, 0.4, 2.2], 0, [-26, -0.2, 32], { material: kit.mat(0x7a6a58) });
  const visitors = []; for (let k = 0; k < 6; k++) visitors.push(folk(kit, scene, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0x3a3f47][k], k * 0.7, { legsC: 0x2d3a46 }));

  // seabirds (white by day) / storm petrels (dark, at dusk): instanced flappers
  const NF = 90, fBody = inst(scene, new THREE.SphereGeometry(0.2, 7, 5), new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.8 }), NF, false), fWing = inst(scene, new THREE.BoxGeometry(0.34, 0.03, 1.2), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.8 }), NF, false);
  const fp = []; { const r = rng(71); for (let i = 0; i < NF; i++) fp.push([r() * TAU, 0.6 + r() * 0.8, (r() - 0.5) * 2, r()]); }
  const _p = V3();
  const setBird = (i, p, yaw, t, s = 1) => { dm.position.copy(p); dm.rotation.set(0, yaw, 0); dm.scale.set(1.4 * s, 0.8 * s, 0.8 * s); dm.updateMatrix(); fBody.setMatrixAt(i, dm.matrix); dm.scale.set(s, s, s * (0.25 + 0.75 * Math.abs(Math.sin(t * 15 + i * 1.7)))); dm.updateMatrix(); fWing.setMatrixAt(i, dm.matrix); };
  const swirl = (i, t, cx, cy, cz, rad, hgt, sp = 0.7, s = 1) => { const [a0, rk, hk] = fp[i], a = a0 + t * sp * (0.8 + rk * 0.4), rr = rad * rk; _p.set(cx + Math.cos(a) * rr, cy + hk * hgt + Math.sin(t * 2 + i) * 0.4, cz + Math.sin(a) * rr); setBird(i, _p, -a - Math.PI, t, s); };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const GUS_GAG = V3(-0.9, 0, 8.9);
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), kit.mat(0x8c8476)); rock.scale.set(1.2, 0.6, 1); scene.add(rock);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    shet: lab('SHETLAND', { color: '#bfe3ff' }), mortar: lab('NO MORTAR', { color: '#ffd9a0' }), timber: lab('BARELY ANY TIMBER', { color: '#ffd9a0' }),
    stone: lab('FLAT STONE: EVERYWHERE', { color: '#fff2c8' }), solid: lab('ONE SOLID WALL'),
    allwall: lab('ALL WALL…', { color: '#ff9a7a' }), noroom: lab('…NO ROOM', { color: '#ff9a7a' }),
    outer: lab('OUTER SKIN', { color: '#ffe08a' }), inner: lab('INNER SKIN', { color: '#bfe3ff' }), tie: lab('TIE SLABS', { color: '#ffe08a' }),
    gal: lab('6 GALLERIES IN THE WALL'), fun: lab('STAIRS INSIDE THE WALL', { color: '#ffd48a' }),
    out: lab('LEANS OUT', { color: '#ff9a7a' }), curve: lab('COOLING-TOWER CURVE', { color: '#fff2c8' }), lin: lab('LEANS IN', { color: '#9effa8' }),
    d15: lab('15 M ACROSS', { color: '#ffcf7a' }), d6: lab('ONLY 6 M INSIDE', { color: '#9fe6ff' }),
    door: lab('ONE WAY IN'), tun: lab('5 M LOW TUNNEL', { color: '#ffd9a0' }),
    refuge: lab('REFUGE?'), status: lab('STATUS SYMBOL?', { color: '#ffe08a' }), farm: lab('FARMHOUSE?', { color: '#c8ff8a' }),
    saga: lab('NORSE SAGAS', { color: '#ffd9a0' }), petrel: lab('STORM PETRELS', { color: '#d6e4ff' }),
    d13: lab('13 M TALL', { color: '#ffcf7a' }), yrs: lab('≈ 2,000 YEARS', { color: '#fff2c8' }),
    title: lab('MOUSA BROCH'), sub: lab('Shetland, Scotland'), sub2: lab('Iron Age dry-stone tower', { color: '#fff2c8' }),
  };
  const B = { nope: kit.bubble(scene, 'Nope!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.nope, B.next].forEach(o => (o.visible = false));
  // Gus's lantern: wooden frame, glowing core and a warm point light
  const lantern = new THREE.Group(); scene.add(lantern);
  { const fr = kit.mat(0x5a3e26); kit.box(lantern, [0.04, 0.32, 0.04], 0, [0.1, -0.32, 0.1], { material: fr }); kit.box(lantern, [0.04, 0.32, 0.04], 0, [-0.1, -0.32, 0.1], { material: fr }); kit.box(lantern, [0.04, 0.32, 0.04], 0, [0.1, -0.32, -0.1], { material: fr }); kit.box(lantern, [0.04, 0.32, 0.04], 0, [-0.1, -0.32, -0.1], { material: fr });
    kit.box(lantern, [0.28, 0.05, 0.28], 0, [0, -0.02, 0], { material: fr }); kit.box(lantern, [0.28, 0.05, 0.28], 0, [0, -0.36, 0], { material: fr });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), kit.mat(0xffd27a, { emissive: 0xffb040, emissiveIntensity: 1.6 })); core.position.y = -0.18; lantern.add(core);
    const pl = new THREE.PointLight(0xffc070, 6, 7, 1.6); pl.position.y = -0.18; lantern.add(pl); lantern.userData.pl = pl; }
  lantern.visible = false;

  // ---------------- key times ----------------
  const mortT = wt(/mortar/i, 0, 3.4), timbT = wt(/timber/i, 0, 4.6);
  const stoneT1 = wt(/stone/i, 1, 1.2);
  const riseT0 = T0(2) + 0.3, riseT1 = T1(2) - 0.2;
  const allT = wt(/wall/i, 3, 1.4), roomT = wt(/room/i, 3, 2.4);
  const splitT = wt(/two/i, 4, 1.8), outT = wt(/outer/i, 4, 2.6), inT = wt(/inner/i, 4, 3.4);
  const slabT = wt(/slabs/i, 5, 1.2), tieT = wt(/tying/i, 5, 2.4);
  const galT = wt(/gallery/i, 6, 1.0), stairT = wt(/staircase/i, 7, 1.4);
  const leanT = wt(/bulge|outward/i, 8, 2.8), curveT = wt(/curve/i, 9, 1.0), linT = wt(/leans/i, 9, 3.4);
  const d15T = wt(/fifteen/i, 10, 1.0), d6T = wt(/six/i, 10, 3.6);
  const doorT = wt(/way/i, 11, 1.0), tunT = wt(/tunnel/i, 11, 2.0);
  const refT = wt(/refuge/i, 12, 1.6), statT = wt(/status/i, 12, 2.4), farmT = wt(/farmhouse/i, 12, 3.2);
  const sagaT = wt(/sagas/i, 13, 0.4);
  const petT = wt(/petrels/i, 14, 0.8), gusT = wt(/gus/i, 14, 2.4), lantT = wt(/lantern/i, 14, 3.0), popT = wt(/eyes/i, 15, 0.8), fleeT = wt(/leaves/i, 15, 3.0);
  const yrsT = wt(/thousand/i, 16, 2.2), d13T = wt(/thirteen/i, 16, 3.8);
  const CUT = t => (t >= T0(3) && t < T0(8)) || (t >= T0(10) && t < T0(11));
  const DUSK = t => t >= T0(14) && t < T0(16);
  const dusk = new THREE.Color('#3a4a6e');

  let skyTex = null;
  on(t => {
    // light: day, dusk for the petrel gag, golden for the reveal
    const gold = prog(t, T0(17) - 0.3, 1.4);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(gold);
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    sun.intensity = 2.6; hemi.intensity = 1.5 - 0.5 * gold;
    if (!DUSK(t) && gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon);
    if (DUSK(t)) { scene.background = dusk; scene.fog.color.copy(dusk); sun.intensity = 0.7; hemi.intensity = 1.15; }
    const st = t < T0(2) ? [-22, lerp(110, 20, clamp(t / T0(2)))] : [0, 0];
    sun.target.position.set(st[0], 0, st[1]); sun.position.set(st[0] + 120 + 120 * gold, 200 - 140 * gold, st[1] + 140);

    // surf + sea life
    for (let i = 0; i < NFo; i++) { const [z, ph, w] = foP[i], c = (Math.sin(t * 1.3 + ph) + 1) / 2; dm.position.set(-30.5 + c * 2.2, lerp(-0.66, -0.5, c), z); dm.rotation.set(0, 0, 0); dm.scale.set(1.2 + c, 1, w); dm.updateMatrix(); foam.setMatrixAt(i, dm.matrix); }
    foam.instanceMatrix.needsUpdate = true;
    // sheep: graze / scatter from the hook camera
    flock.forEach((sh, k) => { const [hx, hz] = sh.userData.home, ph = sh.userData.ph; let x = hx + Math.sin(t * 0.3 + ph) * 1.2, z = hz + Math.cos(t * 0.25 + ph) * 1.2, run = 0;
      if (k < 9 && t < T0(1) + 1) { const camZ = lerp(150, 40, clamp(t / T0(1))); const d = hz - camZ; if (d < 12 && d > -30) { run = clamp((12 - d) / 10); x += run * 6; } }
      sh.position.set(x, 0, z); sh.rotation.y = run > 0.05 ? 0 : -(t * 0.3 + ph); sh.userData.walk(t, run > 0.05 ? 1 : 0.2); sh.visible = !(t >= T0(14) && t < T0(16)); });
    smoke.forEach((m, k) => { const h = houses[k % 3], c = ((t * 0.25 + k * 0.27) % 1); m.position.set(h.position.x + c * 1.5, 3.8 + c * 5, h.position.z + Math.sin(k) * 0.4); m.scale.setScalar(0.4 + c * 1.2); m.material.opacity = 0.55 * (1 - c); });

    // S1 builders carry slabs to the stacks; slabs hop up
    const bOn = t >= T0(1) - 0.05 && t < T0(4);
    builders.forEach((b, k) => { b.visible = bOn; if (!bOn) return; const c = ((t - T0(1)) * 0.35 + k * 0.2) % 1, outw = c < 0.5, f = outw ? c * 2 : 2 - c * 2; const s0 = stacks[k % 3].position; b.position.set(lerp(-19.5, s0.x - 0.9, f), 0, s0.z + (k - 2) * 0.5); b.rotation.y = outw ? 0 : Math.PI; b.userData.walk(t, true); b.userData.slab.visible = outw; b.userData.arms.forEach(a => (a.rotation.x = 0, a.rotation.z = outw ? Math.PI : a.rotation.z)); });
    hopSlabs.forEach((m, k) => { const tk = stoneT1 - 0.6 + k * 0.22, f = clamp((t - tk) / 0.5); m.visible = t >= tk && t < T0(2); const s0 = stacks[k % 3].position, from = V3(-21 + (k % 3), -0.3, s0.z + (k - 4) * 0.6), to = V3(s0.x, 1.6 + Math.floor(k / 3) * 0.17, s0.z); m.position.lerpVectors(from, to, ease.out(f)); m.position.y += Math.sin(f * Math.PI) * 1.6; m.rotation.set(f * TAU, 0, 0); });
    stacks.forEach(g => (g.visible = t >= T0(1) - 0.05 && t < T0(8)));

    // broch: hidden until S2; naive drum rises course by course, then splits into two skins
    broch.visible = t >= riseT0 - 0.05;
    const g2 = t < riseT0 ? 0 : t >= riseT1 ? 1 : Math.ceil(((t - riseT0) / (riseT1 - riseT0)) * 18) / 18;
    const drop = prog(t, splitT - 0.2, 1.3, ease.inOut);
    naive.visible = t < splitT + 1.1;
    naive.scale.y = Math.max(0.01, g2 * (1 - drop));
    [outerFace, outerInner, innerOuter, innerFace, capO, capI, section].forEach(m => (m.visible = t >= splitT - 0.3));
    squeezed.visible = t >= T0(3) && t < splitT + 0.6; squeezed.rotation.y = -Math.PI / 2 + Math.sin(t * 3) * 0.6; squeezed.userData.walk(t, false); squeezed.userData.arms.forEach((a, i) => (a.rotation.x = (i ? -1 : 1) * (0.2 + 0.15 * Math.sin(t * 6))));
    // profile: straight; S8 bulges; S9 morphs into the curve
    const bul = t >= T0(8) && t < curveT + 0.5 ? 0.09 * Math.max(0, Math.sin((t - leanT + 0.6) * 6)) * prog(t, leanT - 0.6, 0.6) + 0.05 * prog(t, leanT - 0.6, 0.6) : 0;
    prof.cv = prog(t, curveT - 0.2, 1.6, ease.inOut); prof.bulge = bul * (1 - prof.cv);
    rebuild();
    // slabs drop in level by level (S5)
    slabs.forEach((m, li) => { const tk = slabT - 0.3 + li * 0.32, f = prog(t, tk, 0.45, ease.out); m.visible = t >= tk; m.position.y = (1 - f) * 4; m.material = t < tieT + 1.5 && t >= T0(5) ? slabHi : slabMat; });
    // stairs pop in a spiral (S7), climber follows
    const stN = Math.floor(NST * prog(t, stairT - 0.3, 2.2, ease.linear));
    stairs.count = t < T0(7) ? 0 : stN;
    for (let k = 0; k < NST; k++) { const { y, a, r, w } = stairPos(k); dm.position.set(Math.sin(a) * r, y, Math.cos(a) * r); dm.rotation.set(0, a + Math.PI / 2, 0); dm.scale.set(1.0, 1, w * 0.9 / 0.42); dm.scale.set(0.7, 1, w * 0.95 / 0.42); dm.updateMatrix(); stairs.setMatrixAt(k, dm.matrix); }
    stairs.instanceMatrix.needsUpdate = true;
    climber.visible = t >= stairT && t < T0(8);
    if (climber.visible) { const f = clamp((t - stairT - 0.4) / (T0(8) - stairT - 0.2)) * 0.62 + 0.08, k = f * (NST - 1); const { y, a, r } = stairPos(k); climber.position.set(Math.sin(a) * r, y + 0.12, Math.cos(a) * r); climber.rotation.y = -a + Math.PI; climber.userData.walk(t, true, 9); climber.scale.setScalar(0.85); }
    // voids/door/gaps follow the outer face (rebuild handles positions)
    door.visible = lintel.visible = t >= splitT; voidsM.visible = t >= splitT - 0.3;
    gapM.forEach(m => (m.visible = t >= T0(14) && t < T0(16)));
    // dimension rods
    const g15 = prog(t, d15T - 0.2, 0.6, ease.out), g6 = prog(t, d6T - 0.2, 0.6, ease.out), g13 = prog(t, d13T - 0.6, 1.0, ease.out);
    kit.growRod(dim15, t >= T0(10) && t < T0(11) ? g15 : 0); kit.growRod(dim6, t >= T0(10) && t < T0(11) ? g6 : 0); kit.growRod(dim13, t >= T0(16) && t < T0(17) ? g13 : 0);
    ends.forEach((m, k) => { const v = k < 2 ? g15 > 0.05 && t < T0(11) : k < 4 ? g6 > 0.05 && t < T0(11) : t >= T0(16) && t < T0(17) && g13 > 0.05; m.visible = v; });
    ends[1].position.x = lerp(-7.5, 7.5, g15); ends[3].position.x = lerp(-3, 3, g6); ends[5].position.y = lerp(0, H, g13);
    // arrows: out in S8, flipping in during S9
    const flip = prog(t, linT - 0.6, 0.6, ease.inOut);
    arrows.forEach((g, k) => { const a = -0.9 + (k % 5) * 0.45 + (k < 5 ? 0 : Math.PI), y = 3 + (k % 5 % 3) * 3.2 + (k % 2) * 1.2; const v = t >= leanT - 0.4 && t < T0(10); g.visible = v; if (!v) return;
      const p = face(a, y, 1.4 + 0.3 * Math.sin(t * 8 + k)); g.position.copy(p); g.rotation.set(0, a - Math.PI / 2 + (flip > 0.5 ? Math.PI : 0), 0); g.scale.setScalar(pk(t, leanT - 0.4 + k * 0.04) * (flip > 0.5 ? (flip - 0.5) * 2 : 1 - flip * 2 + 0.001));
      g.userData.c.material.color.setHex(flip > 0.5 ? 0x48d06a : 0xff5a3c); g.userData.c.material.emissive.setHex(flip > 0.5 ? 0x0a3312 : 0x551100); });

    // S11 a person ducks into the tunnel
    ducker.visible = t >= T0(11) && t < T0(12);
    if (ducker.visible) { const f = clamp((t - T0(11) - 0.2) / (D(11) - 0.4)); const dx = face(-Math.PI / 2, 0.8).x; ducker.position.set(lerp(dx - 7, dx + 0.6, f), 0, 0.15); ducker.rotation.y = 0; ducker.userData.walk(t, true); const duck = clamp((f - 0.6) / 0.25); ducker.userData.body.rotation.z = -0.7 * duck; ducker.userData.body.position.y = -0.25 * duck; ducker.visible = f < 0.97; }
    // S12 vignettes: refuge (crowd hurries to the door), status (crowd gazes up), farm (roundhouses)
    const v12 = t >= T0(12) && t < T0(13);
    crowd.forEach((p, k) => { p.visible = v12; if (!v12) return;
      if (t < statT - 0.1) { const f = clamp((t - T0(12)) / (statT - T0(12))), dx = face(-Math.PI / 2, 0.8).x; p.position.set(lerp(dx - 7 - k * 0.9, dx - 1 - k * 0.5, f), 0, (k % 3 - 1) * 1.1); p.rotation.y = 0; p.userData.walk(t, true, 10); }
      else { const a = -0.8 + k * 0.17; p.position.set(Math.sin(a) * 14 - 4, 0, Math.cos(a) * 14); p.rotation.y = Math.atan2(p.position.z, -p.position.x) + Math.PI; p.userData.walk(t, false); p.userData.head.rotation.z = 0.5; p.userData.arms[0].rotation.z = Math.PI * 0.85 * (k % 2); } });
    // S13 the Norse ship pulls in; the couple walks up toward the broch
    const v13 = t >= T0(12) + 2 && t < T0(14);
    ship.visible = v13; couple.forEach(c => (c.visible = t >= T0(13) && t < T0(14)));
    if (v13) { const f = prog(t, T0(13) - 0.6, D(13) * 0.6, ease.out); ship.position.set(lerp(-75, -36, f), -0.95 + Math.sin(t * 1.6) * 0.08, 20); ship.rotation.set(Math.sin(t * 1.3) * 0.03, 0, 0); ship.userData.row(t, f < 0.98); ship.userData.sail.rotation.y = Math.sin(t * 0.8) * 0.05;
      couple.forEach((c, k) => { const g = clamp((t - T0(13) - 0.8) / (D(13) - 0.8)); c.position.set(lerp(-29, -16, g) + k * 0.2, lerp(-0.5, 0, clamp(g * 3)), 19 - k * 0.7 - g * 6); c.rotation.y = Math.atan2(6, 13); c.userData.walk(t, true); }); }
    // modern boat + visitors in the reveal
    boat.visible = t >= T0(16); boat.position.set(-31, -0.35 + Math.sin(t * 1.4) * 0.07, 32); boat.rotation.y = 0.05 * Math.sin(t * 0.7);
    visitors.forEach((p, k) => { p.visible = t >= T0(16) && t < T0(18); const c = ((t - T0(16)) * 0.05 + k * 0.16) % 1; p.position.set(lerp(-22, -11, c), 0, lerp(30, 10, c) + (k % 2) * 1.2); p.rotation.y = Math.atan2(20, 11) - Math.PI / 2; p.userData.walk(t, true); });

    // Gus gag: midnight lantern peek; dozens of eyes blink back; Gus bolts
    const v14 = t >= T0(14) && t < T0(16);
    heads.forEach((h, k) => { const [a, y, ph] = GAPS[k]; const peek = t < popT ? (k % 3 === 0 ? 0.4 + 0.2 * Math.sin(t * 3 + k) : 0) : clamp((t - popT - ph * 0.5) / 0.25); h.visible = v14 && peek > 0.01; const p = face(a, y, -0.12 + 0.3 * peek); h.position.copy(p); h.rotation.set(0, a + (t > popT ? Math.atan2(GUS_GAG.x - p.x, 3) * 0.5 : 0), 0); });
    rock.visible = v14; rock.position.set(GUS_GAG.x, 0.15, GUS_GAG.z);
    let gOn = false; lantern.visible = false;
    if (v14 && t >= gusT - 0.9) {
      gOn = true; const land = prog(t, gusT - 0.9, 0.8, ease.out);
      gus.position.set(GUS_GAG.x + 2.5 * (1 - land), 0.58 + 2.2 * (1 - land) ** 2, GUS_GAG.z + 1.5 * (1 - land));
      const lift = prog(t, popT - 0.7, 0.6, ease.inOut), freeze = t >= popT && t < fleeT ? 1 : 0, flee = prog(t, fleeT - 0.1, 1.5, ease.in);
      gus.position.x -= flee * 5.0; gus.position.y += flee * 3.0 + lift * 0.35 * (1 - flee); gus.position.z += flee * 0.6;
      gus.scale.set(0.55, 0.55 * (1 + 0.1 * freeze * Math.abs(Math.sin(t * 30))), 0.55);
      gus.rotation.set(0, lerp(Math.PI * 0.62, Math.PI * 0.95, clamp(flee * 3)), -0.35 * lift * (1 - flee));
      gus.userData.flap(t, land < 1 || flee > 0.01);
      lantern.visible = true; gus.updateMatrixWorld(); const bk = V3(1.05, 1.05, 0); gus.localToWorld(bk); lantern.position.copy(bk); lantern.rotation.set(Math.sin(t * (flee > 0 ? 14 : 2.5)) * (flee > 0 ? 0.6 : 0.12), 0, Math.cos(t * 3) * 0.08);
    }
    // finale: Gus on the dyke
    if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(0.55);
      const k = prog(t, T0(18), 0.75, ease.out);
      gus.position.set(GP.x + lerp(-2.5, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(18) + 1.2 && ((t - T0(18) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;

    // birds: seabirds by day, petrels at dusk around the tower
    for (let i = 0; i < NF; i++) {
      if (t < T0(1)) { const z = lerp(150, 40, clamp(t / T0(1))); swirl(i, t, -22, 2.5, z - 14, 9, 5, 1.4); }
      else if (DUSK(t)) swirl(i, t, -2, 9, -5, 6, 7, 1.2, 0.55);
      else if (t >= T0(17)) swirl(i, t, 0, H + 14, -10, 26, 8, 0.3);
      else swirl(i, t, 0, H + 3, 0, 22, 8, 0.35);
    }
    fBody.material.color.setHex(DUSK(t) ? 0x1e1c1b : 0xeeeeea); fWing.material.color.setHex(DUSK(t) ? 0x2a2826 : 0xb8bcc2);
    fBody.instanceMatrix.needsUpdate = fWing.instanceMatrix.needsUpdate = true;

    clipPlane.constant = CUT(t) ? 0 : 1000;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const nearHead = (o, cam, obj, local, t, t0, dx = 0.08, frac = 0.085, ymin = 0.32) => {
    const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(local));
    const [hx, hy] = toScreen(hd, cam);
    screenPlace(o, cam, clamp(hx * ASP + dx, -0.75, 0.2), clamp(hy * 1.78 + 0.15, ymin, 1.2), fit(o, frac), pk(t, t0));
  };
  const post = (t, cam) => {
    const TOP = 1.05, T2 = TOP - 0.42;
    shown(Lb.shet, t, 0.15, mortT - 0.15, 0, TOP, 0.1, cam);
    shown(Lb.mortar, t, mortT - 0.15, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.timber, t, timbT - 0.15, T0(1), 0, T2, 0.1, cam);
    shown(Lb.stone, t, stoneT1 - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.solid, t, wt(/solid/i, 2, 2.4) - 0.2, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.allwall, t, allT - 0.15, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.noroom, t, roomT - 0.15, T0(4), 0, T2, 0.1, cam);
    shown(Lb.outer, t, outT - 0.1, slabT - 0.2, 0, TOP, 0.1, cam);
    shown(Lb.inner, t, inT - 0.1, slabT - 0.2, 0, T2, 0.1, cam);
    shown(Lb.tie, t, slabT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.gal, t, galT - 0.2, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.fun, t, stairT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.out, t, leanT - 0.3, curveT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.curve, t, curveT - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.lin, t, linT - 0.1, T0(10), 0, T2, 0.1, cam);
    shown(Lb.d15, t, d15T - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.d6, t, d6T - 0.1, T0(11), 0, T2, 0.1, cam);
    shown(Lb.door, t, doorT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.tun, t, tunT - 0.1, T0(12), 0, T2, 0.1, cam);
    shown(Lb.refuge, t, refT - 0.1, statT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.status, t, statT - 0.1, farmT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.farm, t, farmT - 0.1, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.saga, t, sagaT - 0.1, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.petrel, t, petT - 0.1, gusT - 0.2, 0, TOP, 0.1, cam);
    if (t >= fleeT - 0.15 && t < Math.min(T0(16), fleeT + 0.9)) nearHead(B.nope, cam, gus, V3(0.68, 1.4, 0), t, fleeT - 0.15, -0.1, 0.095, 0.45); else B.nope.visible = false;
    shown(Lb.yrs, t, yrsT - 0.2, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.d13, t, d13T - 0.1, T0(17), 0, T2, 0.1, cam);
    shown(Lb.title, t, T0(17) + 0.4, T0(18), 0, 1.28, 0.1, cam);
    shown(Lb.sub, t, T0(17) + 0.9, T0(18), 0, 0.9, 0.06, cam);
    shown(Lb.sub2, t, T0(17) + 1.4, T0(18), 0, 0.62, 0.05, cam);
    if (t >= T0(18) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const span = (i, j) => T0(j) - T0(i);
  // S0 hook: fast low skim along the slab beach, surf on the left, sheep and birds ahead
  dir.follow(0, (t, u) => { const z = lerp(150, 40, u); return { pos: [-23.5 + Math.sin(t * 1.4) * 0.5, 0.9 + Math.sin(t * 2.6) * 0.12, z], look: [-24.5 + 4 * u, 0.5 + 1.4 * u, z - 9] }; });
  // S1 builders and stacks of flat slabs, close pass
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-8.5, -10, k), lerp(1.4, 2.4, k), lerp(20, 8, k)], look: [lerp(-14, -14.5, k), lerp(1.0, 1.2, k), lerp(14, 11, k)] }; });
  // S2 the solid drum rises: low orbit climbing with it
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, -0.2, k), r = lerp(21, 17, k); return { pos: [Math.sin(a) * r, lerp(1.5, 10, k), Math.cos(a) * r], look: [0, lerp(2, 8, k), 0] }; });
  // S3 cutaway of the solid drum: tiny room
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.5, 0.8, k), lerp(9, 5.5, k), lerp(19, 12.5, k)], look: [0, lerp(4.5, 3.0, k), -1] }; });
  // S4-S5 the wall splits into two skins, slabs drop in
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(clamp((t - T0(4)) / span(4, 6))), a = lerp(-0.45, 0.35, k), r = lerp(23, 19, k); return { pos: [Math.sin(a) * r, lerp(8, 12, k), Math.cos(a) * r], look: [0, lerp(6, 7, k), 0] }; });
  // S6 ride up through the galleries, inside the gap
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(5.6, 4.9, k), lerp(3.6, 11.6, k), lerp(2.6, 1.6, k)], look: [lerp(3.2, 2.6, k), lerp(3.4, 11.0, k), -4.2] }; });
  // S7 the stair spirals up, follow the climber from the cut
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-10, -4, k), lerp(4.5, 12.5, k), lerp(14, 12, k)], look: [lerp(-3.5, -1.5, k), lerp(4.0, 10.5, k), -2.5] }; });
  // S8-S9 outside: straight sides bulge, then the cooling-tower curve
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(clamp((t - T0(8)) / span(8, 10))), a = lerp(1.45, 0.7, k), r = lerp(19, 15.5, k); return { pos: [Math.sin(a) * r, lerp(1.5, 4.5, k), Math.cos(a) * r], look: [0, lerp(7.5, 6.8, k), 0] }; });
  // S10 high on the cut: 15 m across, 6 m inside
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-3, 2, k), lerp(20, 14, k), lerp(24, 18, k)], look: [0, lerp(2.5, 1.5, k), 0] }; });
  // S11 low at the west entrance, push toward the tunnel
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), dx = face(-Math.PI / 2, 0.8).x; return { pos: [lerp(dx - 10, dx - 2.4, k), lerp(1.6, 1.0, k), lerp(4.5, 1.0, k)], look: [dx, lerp(1.5, 0.9, k), 0] }; });
  // S12 wide orbit: refuge, status, farmhouse
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(-1.25, 0.25, k), r = lerp(25, 30, k); return { pos: [Math.sin(a) * r + 4, lerp(4, 9, k), Math.cos(a) * r], look: [lerp(-12, 12, k), lerp(2.5, 4, k), lerp(0, -8, k)] }; });
  // S13 low by the shore, the ship slides in
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-34, -27, k), lerp(1.8, 2.6, k), lerp(32, 30, k)], look: [lerp(-44, -24, k), lerp(2.6, 1.6, k), lerp(20, 15, k)] }; });
  // S14-S15 dusk at the wall: petrels, Gus, the shush
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(clamp((t - T0(14)) / span(14, 16))); const G = GUS_GAG; return { pos: [G.x + lerp(3.4, 2.3, k), lerp(1.9, 1.35, k), G.z + lerp(2.2, 1.4, k)], look: [G.x + lerp(0.3, 0.1, k), lerp(1.7, 1.35, k), G.z - 0.9] }; });
  // S16 rise up the full height beside the 13 m rod
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(0.62, 0.32, k); return { pos: [Math.sin(a) * lerp(21, 26, k), lerp(1.5, 12, k), Math.cos(a) * lerp(21, 26, k)], look: [2.5, lerp(6, 7, k), 0] }; });
  // S17 golden hero orbit
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(1.0, -0.1, k), r = lerp(32, 26, k); return { pos: [Math.sin(a) * r, lerp(3.5, 8, k), Math.cos(a) * r], look: [0, 7.5, 0] }; });
  // S18 Gus on the dyke, camera pushes toward him
  const WL = V3(8, 0, 14.5), WH = 1.4;
  const GP = V3(WL.x - 3.5 + 1.2, WH + 0.12, WL.z + 0.05);
  const FIN_A0 = 0.75, FIN_A1 = 0.3, FIN_E = 0.33;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.55; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(18), (t, u) => {
    const G = GP.clone(); G.y += 0.33;
    const k = ease.linear(u), d = lerp(5.3, 4.5, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 1.0, 0)).toArray() };
  });

  const punchT = [mortT, timbT, stoneT1, allT, roomT, splitT, slabT, galT, stairT, leanT, curveT, d15T, d6T, doorT, tunT, refT, statT, farmT, sagaT, lantT, fleeT, yrsT, d13T, T0(17) + 0.4];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [mortT, timbT, stoneT1, allT, roomT, outT, inT, slabT, galT, stairT, leanT, curveT, linT, d15T, d6T, doorT, tunT, refT, statT, farmT, sagaT, petT, lantT, popT, yrsT, d13T, T0(17) + 0.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: riseT1, type: 'thud' }, { t: splitT + 1.1, type: 'thud' }, { t: fleeT, type: 'ding' }, { t: curveT + 1.4, type: 'ding' }, { t: d13T + 0.4, type: 'ding' });
  for (let i = 0; i < 4; i++) sfx.push({ t: slabT + i * 0.32, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o !== sea && o.geometry && o.visible && !(o.parent && o.parent.type === 'Group' && o.parent.parent === scene && o.parent.children.length < 4)) occ.push(o); });
  if (!kit.isClear(occ, [GP.x + 3, GP.y + 1.6, GP.z + 3], [GP.x, GP.y + 0.4, GP.z], 0.3)) console.error('mousa: finale shot blocked');
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

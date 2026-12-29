// Casa Terracota, Villa de Leyva, Colombia: a house shaped from raw clay and fired in place. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, plainTexture, mudTexture, villager, lobeFrame, potProfile, fishLamp } from './lib.js';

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
  const inS = (t, a, b = a) => t >= T0(a) && (b + 1 >= S.length || t < T0(b + 1));

  // ---------------- terrain: red clay valley ----------------
  const gT = plainTexture(11); gT.repeat.set(500, 500);
  const groundMat = new THREE.MeshStandardMaterial({ map: gT, color: 0xe0a080, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // rolling hills and far mountains (closed ring, so no void on the horizon)
  { const r = rng(3); const hm = [kit.mat(0xb5734e, { roughness: 1 }), kit.mat(0x9c7a4e, { roughness: 1 }), kit.mat(0x8a8a56, { roughness: 1 })];
    for (let k = 0; k < 70; k++) { const a = r() * TAU, d = 120 + r() * 260; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x + 40, z - 200) < 60 || Math.hypot(x + 110, z + 150) < 70) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 6), hm[k % 3]); m.scale.set(25 + r() * 40, 8 + r() * 16, 25 + r() * 40); m.position.set(x, -2, z); m.receiveShadow = true; scene.add(m); }
    const mm = [kit.mat(0x7f8a62, { roughness: 1, flatShading: true }), kit.mat(0x6f7a5a, { roughness: 1, flatShading: true })];
    for (let k = 0; k < 36; k++) { const a = k / 36 * TAU + r() * 0.1, d = 560 + r() * 120; const m = new THREE.Mesh(new THREE.ConeGeometry(90 + r() * 70, 70 + r() * 80, 6), mm[k % 2]); m.position.set(Math.cos(a) * d, 20, Math.sin(a) * d); m.rotation.y = r() * 3; scene.add(m); } }
  // scrub: shrubs, agaves, rocks (dense along the hook path, scattered around the site)
  const SH = []; { const r = rng(5);
    for (let k = 0; k < 2600; k++) { const x = -40 + (r() * 2 - 1) * 9; if (Math.abs(x + 40) < 1.0) continue; SH.push([x, 130 + r() * 110, 0.5 + r() * 1.1, r()]); }
    for (let k = 0; k < 1400; k++) { const a = r() * TAU, d = 16 + r() * 90; if (Math.hypot(Math.cos(a) * d - 70, Math.sin(a) * d - 40) < 13 || Math.hypot(Math.cos(a) * d + 6, Math.sin(a) * d - 22) < 7 || Math.hypot(Math.cos(a) * d + 17, Math.sin(a) * d - 15) < 6) continue; SH.push([Math.cos(a) * d, Math.sin(a) * d, 0.4 + r() * 0.8, r()]); } }
  const shrub = inst(scene, new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), SH.length, false);
  SH.forEach((u, i) => shrub.setColorAt(i, col.setRGB(0.3 + u[3] * 0.35, 0.38 + u[3] * 0.2, 0.12 + u[3] * 0.08)));
  shrub.instanceColor.needsUpdate = true;
  const placeShrubs = t => { SH.forEach(([x, z, h, v], i) => { const w = 0.1 * Math.sin(t * 2.2 + x * 0.4 + z * 0.3); dm.position.set(x, h * 0.3, z); dm.rotation.set(w, v * 6, w * 0.5); dm.scale.set(0.9 + v, h, 0.9 + v); dm.updateMatrix(); shrub.setMatrixAt(i, dm.matrix); }); shrub.instanceMatrix.needsUpdate = true; };
  placeShrubs(0);
  const AG = []; { const r = rng(7); for (let k = 0; k < 260; k++) { const x = -40 + (r() * 2 - 1) * 12; if (Math.abs(x + 40) < 1.4) continue; AG.push([x, 130 + r() * 110, r()]); } for (let k = 0; k < 120; k++) { const a = r() * TAU, d = 14 + r() * 30; if (Math.hypot(Math.cos(a) * d + 6, Math.sin(a) * d - 22) < 6) continue; AG.push([Math.cos(a) * d, Math.sin(a) * d, r()]); } }
  const NL = 7, agave = inst(scene, new THREE.ConeGeometry(0.12, 1.3, 4), kit.mat(0x7a9a72, { roughness: 0.9, flatShading: true }), AG.length * NL, false);
  AG.forEach(([x, z, v], i) => { for (let l = 0; l < NL; l++) { const a = l / NL * TAU + v; dm.position.set(x + Math.cos(a) * 0.25, 0.5, z + Math.sin(a) * 0.25); dm.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); dm.scale.setScalar(0.8 + v * 0.6); dm.updateMatrix(); agave.setMatrixAt(i * NL + l, dm.matrix); } });
  agave.instanceMatrix.needsUpdate = true;
  const RK = []; { const r = rng(9); for (let k = 0; k < 700; k++) { const x = -40 + (r() * 2 - 1) * 10; if (Math.abs(x + 40) < 1.2) continue; RK.push([x, 130 + r() * 110, 0.2 + r() * 0.5, r()]); } }
  const rock = inst(scene, new THREE.DodecahedronGeometry(0.5, 0), kit.mat(0xb88a6a, { roughness: 1, flatShading: true }), RK.length);
  RK.forEach(([x, z, s, v], i) => { dm.position.set(x, s * 0.2, z); dm.rotation.set(v * 3, v * 5, v); dm.scale.set(s * 1.4, s, s * 1.2); dm.updateMatrix(); rock.setMatrixAt(i, dm.matrix); }); rock.instanceMatrix.needsUpdate = true;
  // fence posts along the hook path
  for (let k = 0; k < 60; k++) { const z = 130 + k * 1.9; kit.box(scene, [0.14, 1.2, 0.14], 0x6a4a30, [-37.6, 0, z]); }
  kit.box(scene, [0.05, 0.05, 115], 0x5a4a3a, [-37.6, 1.0, 187]); kit.box(scene, [0.05, 0.05, 115], 0x5a4a3a, [-37.6, 0.6, 187]);

  // ---------------- Villa de Leyva: whitewashed town, red tile roofs, huge cobbled plaza ----------------
  const TOWN = V3(-110, 0, -150);
  const townG = new THREE.Group(); townG.position.copy(TOWN); scene.add(townG);
  { const pl = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), kit.mat(0xb8a890, { roughness: 1 })); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.05; pl.receiveShadow = true; townG.add(pl);
    const r = rng(19); const cob = inst(townG, new THREE.BoxGeometry(0.9, 0.08, 0.9), kit.mat(0x9c8a72, { roughness: 1 }), 900, false);
    for (let i = 0; i < 900; i++) { dm.position.set((r() * 2 - 1) * 27, 0.07, (r() * 2 - 1) * 27); dm.rotation.set(0, r() * 3, 0); dm.scale.setScalar(0.6 + r() * 0.6); dm.updateMatrix(); cob.setMatrixAt(i, dm.matrix); } cob.instanceMatrix.needsUpdate = true;
    const fount = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.8, 12), kit.mat(0xd8d0c0)); fount.position.y = 0.4; townG.add(fount);
    kit.box(townG, [0.4, 2.2, 0.4], 0xd8d0c0, [0, 0, 0]);
    const wall = kit.mat(0xf4f0e8), roof = kit.mat(0xb5532e, { flatShading: true }), wood = kit.mat(0x4a6a3a);
    const blocks = []; for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) { if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue; blocks.push([gx * 20, gz * 20]); }
    blocks.forEach(([bx, bz], k) => { for (let h = 0; h < 4; h++) { const w = 7 + r() * 3, d = 7 + r() * 3, ht = 4 + (r() < 0.3 ? 3 : 0); const x = bx + ((h % 2) - 0.5) * 9, z = bz + ((h >> 1) - 0.5) * 9;
      kit.box(townG, [w, ht, d], 0, [x, 0, z], { material: wall });
      const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 2.2, 4), roof); rf.rotation.y = Math.PI / 4; rf.position.set(x, ht + 1.1, z); rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); rf.castShadow = true; townG.add(rf);
      kit.box(townG, [1.2, 1.6, 0.1], 0, [x, 0.8, z + d / 2 + 0.05], { material: wood }); } });
  }
  const townFolk = []; const cloths = [0xd9c7a0, 0x3f6f9a, 0xa8553a, 0x6a7a3a, 0xe8e0d0, 0xc8903a, 0x7a3a5a, 0x2f7a6a];
  const mkV = (k, sc = 1, parent = scene) => { const v = villager(kit, parent, cloths[k % 8], k * 1.7, { wrap: [null, 0x3a2a20, null, 0xe8e0d0][k % 4], skin: [0x8a5a3a, 0x6b4630, 0xa87a58][k % 3] }); v.scale.setScalar(sc); return v; };
  for (let k = 0; k < 14; k++) townFolk.push(mkV(k, 1, townG));
  const townCars = [0, 1, 2].map(k => kit.car(townG, [0, 0, 0], style.PALETTE.cars[k * 2], 0));

  // ---------------- clay materials ----------------
  const clayT = mudTexture(3, [228, 220, 210]); clayT.repeat.set(3, 2);
  const WET = new THREE.Color(0x7a5238), DRY = new THREE.Color(0xe2c9a4), FIRED = new THREE.Color(0xd06a3c);
  const heroMat = new THREE.MeshStandardMaterial({ map: clayT, color: FIRED, roughness: 0.85, emissive: 0x000000 });
  const firedMat = new THREE.MeshStandardMaterial({ map: clayT, color: FIRED, roughness: 0.85 });
  const darkMat = kit.mat(0x2a160c);
  const metalMat = kit.mat(0x5a4a42, { metalness: 0.6, roughness: 0.4 });

  // ---------------- the house: hand-shaped clay lobes ----------------
  const LOBES = [
    { x: 0, y: 0, z: 0, rx: 7.5, ry: 5.2, rz: 5.8 },
    { x: -8, y: 0, z: 1.5, rx: 4.8, ry: 4.0, rz: 4.4 },
    { x: 6.5, y: 0, z: -1.0, rx: 3.4, ry: 9.5, rz: 3.4 },
    { x: 1.5, y: 0, z: 5.6, rx: 3.2, ry: 2.8, rz: 2.6 },
    { x: -1.5, y: 4.6, z: -0.8, rx: 4.6, ry: 3.4, rz: 3.8 },
    { x: -8.8, y: 3.0, z: -1.5, rx: 2.3, ry: 3.4, rz: 2.3 },
    { x: -2.0, y: 8.0, z: -1.2, rx: 2.0, ry: 1.9, rz: 2.0 },
    { x: 9.5, y: 0, z: 4.0, rx: 2.6, ry: 2.2, rz: 2.4 },
  ];
  const heroG = new THREE.Group(); scene.add(heroG);
  const lobeMeshes = LOBES.map((L, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), heroMat); m.scale.set(L.rx, L.ry, L.rz); m.position.set(L.x, L.y, L.z); m.castShadow = m.receiveShadow = true; heroG.add(m); return m; });
  // finials: little pots and a sun disc on top
  const finials = new THREE.Group(); heroG.add(finials);
  { const pg = new THREE.LatheGeometry(potProfile(1.4, 0.7), 14);
    for (const [x, y, z, s] of [[6.5, 9.5, -1.0, 1.2], [-2.0, 9.8, -1.2, 1.0], [-8.8, 6.3, -1.5, 0.8]]) { const p = new THREE.Mesh(pg, heroMat); p.position.set(x, y - 0.2, z); p.scale.setScalar(s); p.castShadow = true; finials.add(p); }
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 16), kit.mat(0xe0a030, { metalness: 0.5, roughness: 0.4 })); disc.rotation.x = Math.PI / 2; disc.position.set(6.5, 12.6, -1.0); finials.add(disc);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; const ray = kit.box(finials, [0.12, 0.9, 0.08], 0, [6.5 + Math.cos(a) * 1.6, 12.6 + Math.sin(a) * 1.6 - 0.45, -1.0], { material: metalMat }); ray.rotation.z = a - Math.PI / 2; } }
  // round windows with forged metal rims, door, and their fire glow
  const WIN = [[0, 0.9, 0.35], [0, 0.4, 0.3], [0, 1.3, 0.25], [1, 1.2, 0.3], [2, 1.5, 0.3], [2, 1.5, 0.6], [2, 1.8, 0.45], [4, 1.1, 0.25], [4, 1.8, 0.3], [5, 1.4, 0.3], [6, 1.5, 0.2], [7, 1.4, 0.2], [0, 2.0, 0.5], [1, 2.0, 0.2]];
  const windows = [], flames = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.95, toneMapped: false });
  WIN.forEach(([li, th, ph], k) => {
    const L = LOBES[li]; const f = lobeFrame(L, th, ph, 0.02); const g = new THREE.Group(); g.position.copy(f.p); g.lookAt(f.p.clone().add(f.n)); heroG.add(g);
    const rr = 0.55 + (k % 3) * 0.15;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(rr, 16), darkMat); g.add(hole);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.09, 6, 18), metalMat); g.add(rim);
    const bar = kit.box(g, [rr * 2, 0.06, 0.06], 0, [0, 0, 0.04], { material: metalMat, center: true });
    const fl = new THREE.Mesh(new THREE.CircleGeometry(rr * 0.9, 16), flameMat.clone()); fl.position.z = 0.01; g.add(fl); flames.push(fl);
    windows.push(g);
  });
  const door = new THREE.Group(); heroG.add(door);
  { const f = lobeFrame(LOBES[3], 1.57, 0.12, 0.0); door.position.set(f.p.x, 0.02, f.p.z); door.lookAt(f.p.x + f.n.x, 0.02, f.p.z + f.n.z);
    const sh = new THREE.Shape(); sh.moveTo(-0.8, 0); sh.lineTo(-0.8, 1.5); sh.absarc(0, 1.5, 0.8, Math.PI, 0, true); sh.lineTo(0.8, 0); sh.lineTo(-0.8, 0);
    door.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), darkMat)); const fl = new THREE.Mesh(new THREE.ShapeGeometry(sh), flameMat.clone()); fl.position.z = 0.01; fl.scale.setScalar(0.85); door.add(fl); flames.push(fl); }
  // chimney holes for smoke
  const SMK = [V3(6.5, 9.4, -1.0), V3(-1.5, 7.9, -0.8), V3(0, 5.1, 1.5), V3(-8, 3.9, 1.5)];
  const smoke = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8a8580, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(m); smoke.push(m); }
  // low curved garden wall in front (Gus's test wall)
  const gWall = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 1.3, 40, 1, true, -0.55, 1.1), new THREE.MeshStandardMaterial({ map: clayT, color: FIRED, roughness: 0.85, side: THREE.DoubleSide }));
  gWall.position.set(0, 0.65, 0); gWall.castShadow = gWall.receiveShadow = true; heroG.add(gWall);
  const gCap = new THREE.Mesh(new THREE.TorusGeometry(12, 0.22, 6, 40, 1.1), firedMat); gCap.position.y = 1.3; heroG.add(gCap);
  gCap.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 - 0.55); // arc centred on +Z
  // scrap-metal garden sculptures
  const sculpt = new THREE.Group(); scene.add(sculpt);
  { for (const [x, z, h] of [[12, 9, 3.5], [-13, 8, 4.2], [15, 0, 3.0]]) { const g = new THREE.Group(); g.position.set(x, 0, z); sculpt.add(g); kit.rod(g, [0, 0, 0], [0, h, 0], 0.08, 0, { material: metalMat });
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; kit.rod(g, [0, h, 0], [Math.cos(a) * 0.9, h + Math.sin(a) * 0.9, 0], 0.05, 0, { material: k % 2 ? metalMat : kit.mat(0xc84a2a, { metalness: 0.4 }) }); }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), kit.mat(0xf2c14e, { metalness: 0.5 })); c.position.y = h; g.add(c); } }
  const yardPots = new THREE.Group(); heroG.add(yardPots);
  { const pg = new THREE.LatheGeometry(potProfile(1, 0.5), 12); for (const [x, z, s] of [[4.5, 8.5, 1], [5.4, 8.9, 0.7], [-4.5, 8.2, 1.2], [-5.6, 7.6, 0.8], [8, 7.5, 0.9]]) { const p = new THREE.Mesh(pg, firedMat); p.position.set(x, 0, z); p.scale.setScalar(s); p.castShadow = true; yardPots.add(p); } }

  // ghost house (S6-S7): the house as a see-through outline
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, roughness: 0.5, emissive: 0x1a3a5a, depthWrite: false });
  const ghostG = new THREE.Group(); scene.add(ghostG);
  LOBES.forEach(L => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), ghostMat); m.scale.set(L.rx, L.ry, L.rz); m.position.set(L.x, L.y, L.z); ghostG.add(m); });

  // ---------------- naive mud walls (S2-S3) ----------------
  const mudT = mudTexture(5, [176, 128, 86]); mudT.repeat.set(2, 1);
  const naiveG = new THREE.Group(); scene.add(naiveG);
  const NC = 6, courses = [];
  const wallSegs = [[-4, 0, 8, 0], [-4, 0, -4, -6], [4, 0, 4, -6], [-4, -6, 4, -6]];
  for (let c = 0; c < NC; c++) wallSegs.forEach(([x0, z0, x1, z1], s) => { if (s === 0 && c > 2) return; const len = Math.hypot(x1 - x0, z1 - z0) + 0.6; const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.6), new THREE.MeshStandardMaterial({ map: mudT, color: 0xb07a55, roughness: 1 })); m.position.set((x0 + x1) / 2, 0.21 + c * 0.42, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = m.receiveShadow = true; naiveG.add(m); courses.push({ m, c, s }); });
  const diggers = [0, 1, 2].map(k => mkV(k + 3));
  const shovels = diggers.map(v => { const g = new THREE.Group(); v.userData.arms[0].add(g); g.position.set(0, -0.62, 0); kit.box(g, [0.05, 1.4, 0.05], 0x6a4a30, [0, -0.2, 0]); kit.box(g, [0.25, 0.3, 0.05], 0x8e959c, [0, -0.95, 0]); return g; });
  const mudPile = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 6), new THREE.MeshStandardMaterial({ map: mudT, color: 0x9a6a48, roughness: 1 })); mudPile.scale.y = 0.45; mudPile.position.set(6.5, 0, 3); scene.add(mudPile);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 10), kit.mat(0x4f8fd6)); bucket.position.set(5.2, 0.25, 4.2); scene.add(bucket);

  // ---------------- rain ----------------
  const NRn = 600, rain = inst(scene, new THREE.BoxGeometry(0.025, 0.7, 0.025), kit.mat(0xeef6ff, { transparent: true, opacity: 0.6 }), NRn, false);
  const RN = []; { const r = rng(71); for (let i = 0; i < NRn; i++) RN.push([r() * 2 - 1, r(), r() * 2 - 1]); }
  const NSP = 120, splash = inst(scene, new THREE.SphereGeometry(0.07, 5, 4), kit.mat(0xdff2ff, { emissive: 0x3a6a8a, emissiveIntensity: 0.6 }), NSP, false);
  const SPL = []; { const r = rng(77); for (let i = 0; i < NSP; i++) SPL.push([r(), r(), r(), r()]); }

  // ---------------- giant ghost pot (S4) and kiln demo (S5-S7) ----------------
  const potGhostMat = new THREE.MeshStandardMaterial({ color: 0xffb070, transparent: true, opacity: 0.55, roughness: 0.6, emissive: 0x4a2008, side: THREE.DoubleSide, depthWrite: false });
  const bigPot = new THREE.Mesh(new THREE.LatheGeometry(potProfile(14, 9), 40), potGhostMat); scene.add(bigPot);
  const bigPotRim = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.35, 8, 30), new THREE.MeshStandardMaterial({ color: 0xffc890, emissive: 0x6a3010 })); bigPotRim.rotation.x = Math.PI / 2; scene.add(bigPotRim);
  const KP = V3(-17, 0, 14);
  const kilnG = new THREE.Group(); kilnG.position.copy(KP); scene.add(kilnG);
  const brick = kit.mat(0x9a4a2a, { roughness: 1, flatShading: true });
  { const k = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 8, 0, TAU, 0, Math.PI / 2), brick); k.castShadow = true; kilnG.add(k);
    const r = rng(41); const bk = inst(kilnG, new THREE.BoxGeometry(0.36, 0.18, 0.08), kit.mat(0x7a3a20), 120, false);
    for (let i = 0; i < 120; i++) { const a = r() * TAU, e = r() * 1.3; const p = V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(1.61); dm.position.copy(p); dm.lookAt(p.clone().multiplyScalar(2)); dm.scale.setScalar(1); dm.updateMatrix(); bk.setMatrixAt(i, dm.matrix); } bk.instanceMatrix.needsUpdate = true;
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.6, 14, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff8a20 })); mouth.position.set(0, 0.02, 1.58); kilnG.add(mouth);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 1.0, 8), brick); stack.position.y = 1.9; kilnG.add(stack); }
  const kilnGlow = kilnG.children[2];
  const demoPotMat = new THREE.MeshStandardMaterial({ map: clayT, color: DRY.clone(), roughness: 0.8, emissive: 0x000000 });
  const demoPot = new THREE.Mesh(new THREE.LatheGeometry(potProfile(0.9, 0.45), 16), demoPotMat); demoPot.castShadow = true; scene.add(demoPot);
  const potter = mkV(6);
  const logs = []; for (let k = 0; k < 4; k++) { const m = kit.box(scene, [0.9, 0.16, 0.16], 0x5a3a22, [0, 0, 0], { center: true }); logs.push(m); }

  // ---------------- Mendoza shaping the first curve (S8) ----------------
  const BP = V3(0, 0, 0);
  const arcWall = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 1, 30, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ map: clayT, color: WET, roughness: 0.7, side: THREE.DoubleSide }));
  arcWall.castShadow = arcWall.receiveShadow = true; scene.add(arcWall);
  const lumps = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), kit.mat(0x6a4630)); scene.add(m); lumps.push(m); }
  const mendoza = mkV(4, 1); { const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14), kit.mat(0xe8dcb0)); hat.position.y = 0.17; mendoza.userData.head.add(hat); const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 12), kit.mat(0xe8dcb0)); cr.position.y = 0.24; mendoza.userData.head.add(cr); }
  const helpers = [0, 1].map(k => mkV(k + 1));
  // crossed-out steel bar and cement sack (S9)
  const noG = new THREE.Group(); scene.add(noG);
  const steelBar = kit.box(noG, [0.18, 3.2, 0.18], 0x8e959c, [-1.4, 0, 0], { center: true }); steelBar.material = kit.mat(0x8e959c, { metalness: 0.7, roughness: 0.35 });
  for (let k = 0; k < 8; k++) kit.box(noG, [0.26, 0.05, 0.26], 0x7a8288, [-1.4, -1.4 + k * 0.4, 0], { center: true });
  const sack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 0.6, 3, 3, 1), kit.mat(0xb8b0a0)); sack.position.set(1.4, 0, 0); noG.add(sack);
  const xMat = new THREE.MeshBasicMaterial({ color: 0xff3b2a, depthTest: false, transparent: true });
  const crosses = [-1.4, 1.4].map(x => { const g = new THREE.Group(); g.position.set(x, 0, 0.5); noG.add(g); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.1), xMat); b.rotation.z = s * Math.PI / 4; b.renderOrder = 6; g.add(b); } return g; });

  // ---------------- interior diorama (S14-S15) ----------------
  const IP = V3(70, 0, 40);
  const intG = new THREE.Group(); intG.position.copy(IP); scene.add(intG);
  { const fl = new THREE.Mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshStandardMaterial({ map: clayT, color: 0xc8704a, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.1; fl.receiveShadow = true; intG.add(fl);
    { const r = rng(31); const N = 300, ft = inst(intG, new THREE.BoxGeometry(0.62, 0.06, 0.62), new THREE.MeshStandardMaterial({ roughness: 0.7 }), N, false); let i = 0; for (let gx = -7; gx <= 7 && i < N; gx++) for (let gz = -7; gz <= 7 && i < N; gz++) { const x = gx * 0.7, z = gz * 0.7; if (Math.hypot(x, z) > 6.6) continue; dm.position.set(x, 0.13, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); ft.setMatrixAt(i, dm.matrix); const v = r(); ft.setColorAt(i, col.setRGB(0.42 + v * 0.18, 0.14 + v * 0.07, 0.06 + v * 0.03)); i++; } ft.count = i; ft.instanceMatrix.needsUpdate = true; ft.instanceColor.needsUpdate = true; }
    const shell = new THREE.Mesh(new THREE.SphereGeometry(7, 36, 20, Math.PI * 0.95, Math.PI * 1.1, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: clayT, color: FIRED, roughness: 0.85, side: THREE.DoubleSide })); shell.scale.y = 0.85; shell.receiveShadow = true; intG.add(shell);
    for (const [a, e, r] of [[-1.25, 0.35, 0.55], [-0.75, 0.95, 0.4], [0.35, 0.7, 0.75], [1.2, 0.3, 0.5], [0.95, 1.05, 0.35]]) { const p = V3(Math.sin(a + Math.PI) * 0, 0, 0); const th = -Math.PI / 2 + a; const pos = V3(Math.cos(th) * Math.cos(e) * 6.45, Math.sin(e) * 6.6 * 0.85, Math.sin(th) * Math.cos(e) * 6.45); const w = new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshBasicMaterial({ color: 0xfff2c8 })); w.position.copy(pos); w.lookAt(0, pos.y, 0); intG.add(w); const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 16), metalMat); rim.position.copy(pos); rim.lookAt(0, pos.y, 0); intG.add(rim); } }
  const furn = [];
  const mkF = (build, x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; intG.add(g); build(g); furn.push(g); return g; };
  const fm = new THREE.MeshStandardMaterial({ map: clayT, color: 0xd87a48, roughness: 0.85 });
  mkF(g => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.0, 4, 10), fm); b.rotation.z = Math.PI / 2; b.scale.set(1, 1, 1.9); b.position.y = 0.5; b.castShadow = true; g.add(b); const pil = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 6), kit.mat(0xf2ead8)); pil.scale.set(0.7, 0.4, 1.3); pil.position.set(-1.1, 1.05, 0); g.add(pil); const bl = kit.box(g, [1.6, 0.12, 1.9], 0x3f6f9a, [0.35, 1.0, 0]); }, -3.2, -2.6, 0.2);
  mkF(g => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 0.85, 14), fm); l.position.y = 0.42; l.castShadow = true; g.add(l); const tp = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.1, 0.18, 20), fm); tp.position.y = 0.92; tp.castShadow = true; g.add(tp); const cup = new THREE.Mesh(new THREE.LatheGeometry(potProfile(0.35, 0.18), 10), firedMat); cup.position.set(0.3, 1.01, 0.2); g.add(cup); }, 0.8, 0.6);
  for (const [x, z] of [[2.4, 0.9], [-0.6, 1.9]]) mkF(g => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.55, 12), fm); s.position.y = 0.27; s.castShadow = true; g.add(s); }, x, z);
  mkF(g => { for (let k = 0; k < 3; k++) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.14, 16, 1, false, 0, Math.PI), fm); sh.position.y = 0.9 + k * 0.9; sh.castShadow = true; g.add(sh); const p = new THREE.Mesh(new THREE.LatheGeometry(potProfile(0.5, 0.22), 10), k % 2 ? firedMat : kit.mat(0x3f8fd6)); p.position.set((k - 1) * 0.5, 0.97 + k * 0.9, 0.6); g.add(p); } const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 2.9, 8), fm); post.position.set(0, 1.45, 0.05); g.add(post); }, 3.2, -4.2, Math.PI + 0.5);
  // sink with mosaic patch
  const sinkG = mkF(g => { const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), fm); bowl.position.y = 1.0; g.add(bowl); const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 1.0, 10), fm); ped.position.y = 0.5; g.add(ped); }, -0.6, -5.0);
  const NT = 180, tiles = inst(intG, new THREE.BoxGeometry(0.2, 0.2, 0.05), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.1 }), NT, false);
  const TL = []; { const r = rng(61); const pal = [0x2f8fd6, 0xf2c14e, 0x3fbf8a, 0xe8402e, 0xffffff, 0x7a4ad0, 0x1fb3c8];
    for (let i = 0; i < NT; i++) { const a = -0.55 + r() * 1.1, e = 0.08 + r() * 0.5; const th = -Math.PI / 2 + a * 0.6 - 0.08; const R = 6.9; const p = V3(Math.cos(th) * Math.cos(e) * R, Math.sin(e) * R * 0.85, Math.sin(th) * Math.cos(e) * R); TL.push({ p, d: Math.hypot(a, e - 0.3) }); tiles.setColorAt(i, col.setHex(pal[i % pal.length])); } tiles.instanceColor.needsUpdate = true; }
  const lamps = [-2.4, 0, 2.4].map((x, k) => { const g = new THREE.Group(); g.position.set(x, 5.2, -1.2 + k * 0.6); intG.add(g); const wire = kit.box(g, [0.03, 1.5, 0.03], 0x222222, [0, -0.75, 0], { center: true }); const f = fishLamp(kit, g); f.position.y = -1.6; f.scale.setScalar(1.5); return { g, f }; });
  const beamI = kit.box(intG, [7, 0.25, 0.25], 0x6a4a30, [0, 5.2, -0.6], { center: true });
  const intFolk = [0, 1, 2].map(k => mkV(k + 5, k === 2 ? 0.65 : 1, intG));
  const lampLight = new THREE.PointLight(0xffc070, 0, 12); lampLight.position.set(0, 3.4, 0); intG.add(lampLight);

  // ---------------- footprint ring + timelapse ----------------
  const ringPts = []; for (let k = 0; k <= 80; k++) { const a = k / 80 * TAU; const r = 12.5 + 1.8 * Math.sin(a * 3) + 1.2 * Math.cos(a * 2); ringPts.push(V3(Math.cos(a) * r * 1.05 - 0.5, 0.25, Math.sin(a) * r * 0.62 + 1.5)); }
  const NRG = 80, ringSegs = [];
  const ringMat = kit.mat(0xffd04a, { emissive: 0x8a5a00, emissiveIntensity: 0.9 });
  for (let k = 0; k < NRG; k++) { const a = ringPts[k], b = ringPts[k + 1]; const m = kit.rod(scene, a.toArray(), b.toArray(), 0.16, 0, { material: ringMat }); ringSegs.push(m); }
  const fillDisc = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ringPts.map(p => new THREE.Vector2(p.x, -p.z)))), new THREE.MeshBasicMaterial({ color: 0xffd04a, transparent: true, opacity: 0.25, depthWrite: false })); fillDisc.rotation.x = -Math.PI / 2; fillDisc.position.y = 0.15; scene.add(fillDisc);
  const sitePot = new THREE.Mesh(new THREE.LatheGeometry(potProfile(16, 14), 40), new THREE.MeshStandardMaterial({ color: 0xffa060, transparent: true, opacity: 0.4, emissive: 0x5a2008, side: THREE.DoubleSide, depthWrite: false })); scene.add(sitePot);

  // visitors and the yard (late)
  const visitors = []; for (let k = 0; k < 8; k++) visitors.push(mkV(k + 2, k % 4 === 3 ? 0.65 : 1));
  const vCars = [0, 1].map(k => kit.car(scene, [0, 0, 0], style.PALETTE.cars[k + 3], 0));

  // ---------------- Gus + toothpick ----------------
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;
  const gWings = gus.children.filter(c => c.userData && c.userData.side);
  const pickMat = kit.mat(0xf2deb0);
  const pickA = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), pickMat); pickA.rotation.z = -Math.PI / 2; pickA.position.set(1.4, 1.17, 0); gus.add(pickA);
  const pickStub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 6), pickMat); pickStub.rotation.z = -Math.PI / 2; pickStub.position.set(1.08, 1.17, 0); gus.add(pickStub);
  const pickBit = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6), pickMat); scene.add(pickBit);
  // Gus test spot: just outside the garden wall, facing it (wall at radius 12, centred on +Z)
  const GWa = Math.PI / 2 + 0.25; const GG = V3(Math.cos(GWa) * 13.25, 0, Math.sin(GWa) * 13.25);
  const GE = V3(-6, 0, 19);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    boy: lab('BOYACA, COLOMBIA', { color: '#ffe8b0' }), dirt: lab('JUST DIRT', { color: '#fff2c8' }),
    vdl: lab('VILLA DE LEYVA', { color: '#fff2c8' }), red: lab('RED CLAY VALLEY', { color: '#ffcf9a' }),
    quick: lab('THE QUICK PLAN', { color: '#fff2c8' }), melt: lab('MUD MELTS', { color: '#ff9a7a' }),
    pot: lab('ONE BIG POT', { color: '#ffcf7a' }), hard: lab('FIRED = HARD', { color: '#ffcf7a' }), rainok: lab('RAINPROOF', { color: '#bfe3ff' }), rainok2: lab('RAINPROOF', { color: '#bfe3ff' }),
    big: lab('TOO BIG', { color: '#ff9a7a' }), houseKiln: lab('HOUSE = KILN', { color: '#ffcf7a' }),
    mendoza: lab('OCTAVIO MENDOZA', { color: '#fff2c8' }), artist: lab('ARCHITECT + ARTIST', { color: '#ffe08a' }),
    noc: lab('NO CEMENT', { color: '#ff9a7a' }), nos: lab('NO STEEL', { color: '#ff9a7a' }), hand: lab('SHAPED BY HAND', { color: '#ffe08a' }),
    dry: lab('DRY FIRST', { color: '#fff2c8' }), days: lab('FIRED FOR DAYS', { color: '#ffb060' }),
    terra: lab('TERRACOTTA', { color: '#ffb080' }),
    done: lab('DONE!', { color: '#c8ff8a' }),
    furn: lab('CLAY FURNITURE', { color: '#ffcf7a' }), mosaic: lab('MOSAIC TILES', { color: '#bfe3ff' }), scrap: lab('SCRAP-METAL FISH', { color: '#e8eef2' }),
    yrs: lab('~14 YEARS', { color: '#ffcf7a' }), y2012: lab('MAIN HOUSE: 2012', { color: '#fff2c8' }),
    area: lab('~500 M\u00b2', { color: '#ffd04a' }), one: lab('ONE FIRED PIECE', { color: '#fff2c8' }),
    largest: lab('LARGEST POTTERY?', { color: '#ffcf7a' }),
    title: lab('CASA TERRACOTA'), sub: lab('Villa de Leyva, Colombia'), sub2: lab('a house fired like a pot', { color: '#fff2c8' }),
  };
  const B = { hmm: kit.bubble(scene, 'Hmm...', [0, 0, 0], 3), well: kit.bubble(scene, 'Well done!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const dirtT = wt(/dirt/i, 0, 2.2), boyT = 0.5;
  const vdlT = wt(/Villa|Veeya/i, 1, 2.2), redT = wt(/red/i, 1, 0.9);
  const quickT = T0(2) + 0.4, pileT = wt(/pile/i, 2, 2.6);
  const softT = wt(/soft/i, 3, 1.8), washT = wt(/wash/i, 3, 2.4), rainT = wt(/rain/i, 3, 3.2);
  const potT = wt(/pot/i, 4, 2.6);
  const kilnT = wt(/kiln/i, 5, 1.5), stoneT = wt(/stone/i, 5, 2.9);
  const bigT = wt(/big/i, 6, 2.5), houseT6 = wt(/house/i, 6, 3.3);
  const makeT = wt(/Make/i, 7, 2.2);
  const mendT = wt(/Octavio|Mendoza/i, 8, 2.6), artT = wt(/artist/i, 8, 2.0);
  const handT = wt(/hand/i, 9, 1.4), cemT = wt(/cement/i, 9, 2.8), steelT = wt(/steel/i, 9, 3.6);
  const dryT = wt(/dry/i, 10, 0.9), crackT = wt(/crack/i, 10, 3.0);
  const fireT = wt(/fires/i, 11, 1.0), daysT = wt(/days/i, 11, 3.2);
  const terraT = wt(/terracotta/i, 12, 1.2), rainT2 = wt(/rainproof/i, 12, 3.0);
  const pokeT = wt(/pokes/i, 13, 2.0), snapT = wt(/snaps/i, 13, 3.3);
  const furnT = wt(/furniture/i, 14, 1.6), bedsT = wt(/beds/i, 14, 2.6);
  const mosT = wt(/mosaic/i, 15, 1.0), fishT = wt(/fish/i, 15, 2.2);
  const yrsT = wt(/fourteen|14/i, 16, 1.0), y12T = wt(/twenty|2012/i, 16, 2.8);
  const areaT = wt(/hundred|500/i, 17, 2.0), pieceT = wt(/piece/i, 17, 3.6);
  const largeT = wt(/largest/i, 18, 1.6);
  // lobe growth schedule (S9) and timelapse regrowth (S16)
  const lobeT = k => T0(9) + 0.3 + k * ((D(9) - 1.0) / LOBES.length);
  const lobeT2 = k => T0(16) + 0.1 + k * 0.32;

  let skyTex = null;
  on(t => {
    const gold = prog(t, T0(19) - 0.3, 1.4);
    setGolden(gold);
    const rainy = (t >= softT - 0.6 && t < T0(4)) || inS(t, 12);
    sun.intensity = rainy ? 1.1 : 2.6; hemi.intensity = (rainy ? 1.15 : 1.5) - 0.5 * gold;
    if (rainy) { scene.fog.color.set('#c2c4c4'); scene.fog.near = 60; scene.fog.far = 320; } else { scene.fog.near = 260; scene.fog.far = 900; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    let focus = [0, 0, 0];
    if (t < T0(1)) focus = [-40, 0, 170]; else if (t < T0(2)) focus = [TOWN.x, 0, TOWN.z]; else if (inS(t, 14, 15)) focus = [IP.x, 0, IP.z];
    // S10: sun sweeps across the sky
    const sw = inS(t, 10) ? lerp(-1, 1, clamp((t - T0(10)) / D(10))) : 0;
    sun.target.position.set(...focus);
    sun.position.set(focus[0] + 120 + 120 * gold + sw * 160, focus[1] + 200 - 140 * gold, focus[2] + 140 - Math.abs(sw) * 40);

    if (t < T0(1) || t >= T0(17)) placeShrubs(t);

    // town life
    const tOn = t >= T0(1) - 0.05 && t < T0(2); townFolk.forEach((p, k) => { p.visible = tOn; if (!tOn) return; const a = k * 0.45 + t * 0.12 * (k % 2 ? 1 : -1); const R = 8 + (k % 4) * 4; p.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); p.rotation.y = -a + (k % 2 ? 0 : Math.PI); p.userData.walk(t, true); });
    townCars.forEach((c, k) => { c.visible = tOn; c.position.set(-30 + ((t * 6 + k * 20) % 60), 0, 29 + k * 0.1); c.rotation.y = 0; });

    // naive walls (S2-S3)
    const nOn = inS(t, 2, 3);
    naiveG.visible = nOn; diggers.forEach(d => (d.visible = nOn)); mudPile.visible = nOn; bucket.visible = nOn;
    if (nOn) {
      courses.forEach(({ m, c, s }) => { const t0 = T0(2) + 0.6 + c * 0.42 + s * 0.06; const k = prog(t, t0, 0.3, ease.out); m.visible = t >= t0 || t >= T0(3);
        const melt = prog(t, softT - 0.5, 1.8, ease.inOut) * (0.6 + c / NC * 0.9);
        m.position.y = lerp(0.21 + c * 0.42, 0.12 + c * 0.42 * (1 - Math.min(0.85, melt)), clamp(melt)) + (1 - k) * 0.6; m.scale.set(1 + melt * 0.08, Math.max(0.25, 1 - melt * 0.6), 1 + melt * 1.6); m.material.color.setRGB(0.69 - melt * 0.25, 0.48 - melt * 0.2, 0.33 - melt * 0.15); });
      diggers.forEach((d, k) => { const a = 0.8 + k * 1.6; d.position.set(6.5 + Math.cos(a) * 2.0, 0, 3 + Math.sin(a) * 2.0); d.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a)) + Math.PI; d.userData.walk(t, false); const dig = Math.sin(t * 5 + k * 2); d.userData.arms.forEach(ar => (ar.rotation.z = -0.6 + 0.7 * dig)); d.userData.body.rotation.z = -0.25 - 0.2 * dig; });
    }
    // rain (S3 tail, S12): drops fall in a box around the camera target
    const rOn = rainy; rain.visible = rOn; splash.visible = false;
    if (rOn) { const c = inS(t, 12) ? V3(GG.x, 0, GG.z - 3) : V3(0, 0, -2); RN.forEach(([x, y, z], i) => { const yy = ((y * 14 - t * 22) % 14 + 14) % 14; dm.position.set(c.x + x * 16, yy, c.z + z * 16); dm.rotation.set(0.15, 0, 0.1); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    // splashes bouncing off fired clay (S5 pot, S12 wall)
    { let src = null; if (t >= stoneT - 0.2 && inS(t, 5)) src = 'pot'; else if (inS(t, 12) && t >= rainT2 - 1.2) src = 'wall'; else if (inS(t, 12)) src = 'wall';
      if (src) { splash.visible = true; SPL.forEach(([a, b, c, d], i) => { const ph = ((t * 1.6 + a) % 1); let base;
          if (src === 'pot') { const th = b * TAU; base = V3(demoPot.position.x + Math.cos(th) * 0.4, demoPot.position.y + 0.9, demoPot.position.z + Math.sin(th) * 0.4); dm.position.set(base.x + Math.cos(th) * ph * 0.8, base.y + Math.sin(ph * Math.PI) * 0.5 - ph * 0.6, base.z + Math.sin(th) * ph * 0.8); }
          else { const th = Math.PI / 2 + (b - 0.5) * 0.9; const yy = c * 1.3; base = V3(Math.cos(th) * 12.2, yy, Math.sin(th) * 12.2); dm.position.set(base.x + Math.cos(th) * ph * 1.0, base.y + Math.sin(ph * Math.PI) * 0.6, base.z + Math.sin(th) * ph * 1.0); }
          dm.scale.setScalar(1 - ph * 0.6); dm.rotation.set(0, 0, 0); dm.updateMatrix(); splash.setMatrixAt(i, dm.matrix); }); splash.instanceMatrix.needsUpdate = true; } }

    // giant ghost pot (S4)
    { const v = inS(t, 4); bigPot.visible = v; bigPotRim.visible = v; if (v) { const k = prog(t, T0(4) + 0.2, 0.9, ease.out); const b = pk(t, T0(4) + 1.0, 0.5); bigPot.position.set(0, (1 - k) * 30, -1); bigPot.scale.set(lerp(0.9, 1, b), lerp(1.15, 1, b), lerp(0.9, 1, b)); bigPot.rotation.y = t * 0.3; bigPotRim.position.set(0, bigPot.position.y + 14 * bigPot.scale.y, -1); bigPotRim.scale.setScalar(bigPot.scale.x); } }
    // kiln (S5-S7)
    { const v = inS(t, 5, 7); kilnG.visible = v; potter.visible = inS(t, 5); logs.forEach(l => (l.visible = v));
      const k6 = inS(t, 6, 7) ? 1 : 0;
      demoPot.visible = inS(t, 5);
      if (v) { const glow = inS(t, 5) ? 0.5 + 0.5 * Math.sin(t * 9) : 0.6 + 0.4 * Math.sin(t * 11); kilnGlow.material.color.setRGB(1, 0.45 + 0.25 * glow, 0.1); kilnG.scale.setScalar(1 - (inS(t, 7) ? prog(t, makeT - 0.6, 0.6) : 0) * 0.999);
        logs.forEach((l, i) => { l.position.set(KP.x - 0.3 + (i % 2) * 0.6, 0.08 + Math.floor(i / 2) * 0.16, KP.z + 2.1); l.rotation.y = (i < 2 ? 0 : Math.PI / 2); l.visible = kilnG.scale.x > 0.05; }); }
      if (inS(t, 5)) { // pot goes in, glows, comes out red-hot, cools to terracotta; rain bounces off
        const inK = prog(t, T0(5) + 0.1, 0.6, ease.inOut), outK = prog(t, kilnT + 0.9, 0.6, ease.inOut);
        const z = lerp(KP.z + 2.6, KP.z + 0.3, inK) + (KP.z + 3.0 - (KP.z + 0.3)) * outK;
        demoPot.position.set(KP.x, 0.02, z);
        const heat = prog(t, kilnT - 0.3, 0.8) * (1 - prog(t, stoneT - 0.1, 0.8));
        demoPotMat.color.copy(DRY).lerp(FIRED, prog(t, kilnT, 1.0)); demoPotMat.emissive.setRGB(heat * 0.9, heat * 0.35, 0);
        potter.position.set(KP.x + 1.6, 0, KP.z + 2.8); potter.rotation.y = Math.PI * 0.75; potter.userData.walk(t, false); potter.userData.arms.forEach((a, i) => (a.rotation.z = -1.2 - 0.3 * Math.sin(t * 4 + i)));
      }
    }
    // ghost house (S6-S7): appears beside the kiln, then glows like a kiln itself
    { const v = inS(t, 6, 7); ghostG.visible = v; if (v) { const a = prog(t, bigT - 0.6, 0.7, ease.out); ghostG.scale.setScalar(Math.max(0.01, a)); const g7 = inS(t, 7) ? prog(t, makeT - 0.7, 0.5) : 0; ghostMat.color.setRGB(lerp(0.62, 1, g7), lerp(0.82, 0.55, g7), lerp(1, 0.2, g7)); ghostMat.emissive.setRGB(lerp(0.1, 0.7, g7) * (0.85 + 0.15 * Math.sin(t * 12)), lerp(0.23, 0.25, g7), lerp(0.35, 0.02, g7)); ghostMat.opacity = lerp(0.42, 0.75, g7); } }

    // Mendoza shaping the first curve (S8)
    { const v = inS(t, 8); arcWall.visible = v; mendoza.visible = v; helpers.forEach(h => (h.visible = v)); lumps.forEach(l => (l.visible = v));
      if (v) { const u = clamp((t - T0(8)) / D(8)); const h = 0.4 + 2.4 * ease.out(u); arcWall.scale.set(1, h, 1); arcWall.position.set(0, h / 2, 0); // arc centred on +Z
        const a = Math.PI / 2 + 0.15 * Math.sin(t * 0.8); mendoza.position.set(Math.cos(a) * 6.6, 0, Math.sin(a) * 6.6); mendoza.rotation.y = Math.PI / 2; mendoza.userData.walk(t, false);
        mendoza.userData.arms.forEach((ar, i) => { ar.rotation.z = -1.3 - 0.35 * Math.sin(t * 6 + i * 1.6); ar.rotation.x = 0.3 * Math.sin(t * 3 + i); }); mendoza.userData.body.rotation.z = 0.08 * Math.sin(t * 3);
        helpers.forEach((p, k) => { const b = Math.PI / 2 + (k ? 0.55 : -0.6); p.position.set(Math.cos(b) * 6.9, 0, Math.sin(b) * 6.9); p.rotation.y = Math.atan2(Math.sin(b), -Math.cos(b)) + Math.PI; p.userData.walk(t, false); p.userData.arms.forEach((ar, i) => (ar.rotation.z = -1.0 - 0.6 * Math.abs(Math.sin(t * 5 + k + i)))); });
        lumps.forEach((l, k) => { const ph = ((t * 0.9 + k * 0.1) % 1); const b = Math.PI / 2 + (k % 2 ? 0.55 : -0.6); const from = V3(Math.cos(b) * 7.2, 1.2, Math.sin(b) * 7.2), to = V3(Math.cos(b * 0.5 + Math.PI / 4) * 5.7, h, Math.sin(b * 0.5 + Math.PI / 4) * 5.7); l.position.copy(from.lerp(to, ph)); l.position.y += Math.sin(ph * Math.PI) * 0.8; }); } }

    // hero house state
    const heroOn = t >= T0(9);
    heroG.visible = heroOn; sculpt.visible = t >= T0(17); yardPots.visible = t >= T0(17);
    if (heroOn) {
      const tl = inS(t, 16);
      lobeMeshes.forEach((m, k) => { const L = LOBES[k]; let s = 1;
        if (inS(t, 9)) s = prog(t, lobeT(k), 0.7, ease.back); else if (tl) s = prog(t, lobeT2(k), 0.45, ease.back);
        s = Math.max(0.001, s); m.scale.set(L.rx * s, L.ry * s, L.rz * s); m.visible = s > 0.002; });
      const allIn = !inS(t, 9) && !tl || (tl && t > lobeT2(LOBES.length - 1) + 0.4) || (inS(t, 9) && t > lobeT(LOBES.length - 1) + 0.6);
      windows.forEach(w => (w.visible = allIn)); door.visible = allIn; finials.visible = allIn && t >= T0(12); gWall.visible = gCap.visible = t >= T0(12);
      // colour: wet -> dry (S10) -> glowing (S11) -> fired (S12+)
      if (t < T0(10)) heroMat.color.copy(WET);
      else if (t < T0(11)) heroMat.color.copy(WET).lerp(DRY, prog(t, dryT - 0.3, 2.2, ease.inOut));
      else if (t < T0(12)) heroMat.color.copy(DRY).lerp(FIRED, prog(t, fireT + 0.4, 2.4));
      else heroMat.color.copy(FIRED);
      const heat = inS(t, 11) ? prog(t, fireT - 0.2, 1.0) * (0.85 + 0.15 * Math.sin(t * 13)) : inS(t, 12) ? 1 - prog(t, T0(12), 1.2) : 0;
      heroMat.emissive.setRGB(heat * 0.6, heat * 0.1, 0);
      flames.forEach((f, k) => { const on = heat > 0.02; f.visible = on; if (on) { f.material.opacity = 0.6 + 0.4 * heat * (0.7 + 0.3 * Math.sin(t * 17 + k * 2)); f.material.color.setRGB(1, 0.32 + 0.2 * Math.sin(t * 9 + k), 0.04); f.scale.setScalar(0.85 + 0.12 * Math.sin(t * 14 + k)); } });
      noG.visible = inS(t, 9); if (noG.visible) { noG.position.set(-4.5, 3.2, 9.5); noG.rotation.y = 0.25; const a = pk(t, cemT - 0.5, 0.4), b = pk(t, steelT - 0.5, 0.4); sack.scale.setScalar(Math.max(0.01, a)); steelBar.scale.setScalar(Math.max(0.01, b)); noG.children.forEach((c, i) => { if (i >= 1 && i <= 8) c.scale.setScalar(Math.max(0.01, b)); }); crosses[1].scale.setScalar(Math.max(0.01, pk(t, cemT + 0.1, 0.3))); crosses[0].scale.setScalar(Math.max(0.01, pk(t, steelT + 0.1, 0.3))); }
    } else noG.visible = false;
    // smoke (S11 into S12)
    { const v = inS(t, 11, 12) && t >= fireT; smoke.forEach((m, k) => { m.visible = v; if (!v) return; const ph = ((t * 0.35 + k / smoke.length) % 1); const c = SMK[k % SMK.length]; m.position.set(c.x + Math.sin(k * 3.1 + t) * 0.6 + ph * 3, c.y + ph * 9, c.z + Math.cos(k * 2.3) * 0.6); m.scale.setScalar(0.5 + ph * 2.2); m.material.opacity = 0.55 * (1 - ph) * (inS(t, 12) ? 1 - prog(t, T0(12), 1.5) : 1); }); }

    // interior (S14-S15)
    { const v = inS(t, 14, 15); intG.visible = v; lampLight.intensity = v ? 12 : 0;
      if (v) { furn.forEach((g, k) => { const s = pk(t, inS(t, 14) ? T0(14) + 0.15 + k * 0.3 : -1, 0.45); g.scale.setScalar(Math.max(0.01, s)); });
        tiles.visible = t >= mosT - 0.4; if (tiles.visible) { TL.forEach(({ p, d }, i) => { const s = Math.max(0.001, pk(t, mosT - 0.4 + d * 1.6, 0.3)); dm.position.copy(p); dm.lookAt(0, p.y, 0); dm.scale.setScalar(s); dm.updateMatrix(); tiles.setMatrixAt(i, dm.matrix); }); tiles.instanceMatrix.needsUpdate = true; }
        intFolk.forEach((p, k) => { const a = -Math.PI / 2 + 1.6 * Math.sin(t * 0.35 + k * 2.1); const R = 3.2 + k * 0.7; p.position.set(Math.cos(a) * R, 0.1, Math.sin(a) * R * 0.8); p.rotation.y = -a - Math.PI / 2 * Math.sign(Math.cos(t * 0.35 + k * 2.1)); p.userData.walk(t, true); });
        lamps.forEach((l, k) => { const s = t >= fishT - 0.4 ? pk(t, fishT - 0.4 + k * 0.15, 0.4) : 0; l.g.visible = s > 0.01; l.g.scale.setScalar(Math.max(0.01, s)); l.g.rotation.z = 0.5 * Math.sin(t * 3.2 + k); l.g.rotation.x = 0.25 * Math.sin(t * 2.3 + k * 2); l.f.rotation.y = t * 0.8 + k; }); } }

    // footprint ring (S17) and pot silhouette (S18)
    { const v = inS(t, 17); const k = v ? prog(t, areaT - 1.0, 1.4, ease.inOut) : 0; ringSegs.forEach((m, i) => { m.visible = v && i < k * NRG; }); fillDisc.visible = v && t >= areaT; if (fillDisc.visible) fillDisc.material.opacity = 0.28 * prog(t, areaT, 0.6) * (0.8 + 0.2 * Math.sin(t * 6)); }
    { const v = inS(t, 18); sitePot.visible = v; if (v) { const k = prog(t, T0(18) + 0.1, 0.8, ease.out); sitePot.scale.set(lerp(0.2, 1, k), lerp(0.2, 1, k) * (1 + 0.03 * Math.sin(t * 5)), lerp(0.2, 1, k)); sitePot.position.set(0, 0, 0); sitePot.rotation.y = t * 0.4; } }

    // visitors in the yard (S16 on)
    visitors.forEach((p, k) => { const v = t >= T0(16) && !inS(t, 18); p.visible = v; if (!v) return; const a = Math.PI / 2 + (k - 3.5) * 0.18 + 0.05 * Math.sin(t * 0.3 + k); const R = 15 + (k % 3) * 1.6 + 0.8 * Math.sin(t * 0.5 + k); p.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); p.rotation.y = (k % 2 ? 0.5 : -2.6) + 0.2 * Math.sin(t + k); p.userData.walk(t, k % 3 !== 0); });
    vCars.forEach((c, k) => { c.visible = t >= T0(16); c.position.set(-24 + ((t * 5 + k * 25) % 50), 0, 26 + k * 3); c.rotation.y = 0; });

    // Gus: S13 toothpick test; S20 finale
    let gOn = false; pickA.visible = pickStub.visible = pickBit.visible = false;
    if (inS(t, 13)) {
      gOn = true; gus.scale.setScalar(0.7);
      const k = prog(t, T0(13), 0.5, ease.out);
      const yaw = GWa + Math.PI; // face the wall (towards the house centre)
      const lean = t < pokeT - 0.3 ? 0 : Math.sin(clamp((t - pokeT + 0.3) / 0.5) * Math.PI) * 0.6 + (t > snapT - 0.3 ? Math.sin(clamp((t - snapT + 0.3) / 0.4) * Math.PI) * 0.7 : 0);
      const fx = Math.cos(yaw), fz = Math.sin(yaw);
      gus.position.set(GG.x + fx * lean * 0.25, (1 - k) * 1.0, GG.z + fz * lean * 0.25);
      gus.rotation.set(0, -yaw, -lean * 0.3);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gWings.forEach(w => (w.rotation.x = (t > snapT + 0.1 && t < snapT + 1.2 ? -0.5 : 1.25) * w.userData.side));
      const snapped = t >= snapT;
      pickA.visible = !snapped; pickStub.visible = snapped;
      if (snapped) { pickBit.visible = true; const ft = t - snapT; const tip = V3(); gus.updateMatrixWorld(); gus.localToWorld(tip.set(1.55, 1.17, 0)); const fy = Math.max(0.03, tip.y + 2.2 * ft - 9 * ft * ft); pickBit.position.set(tip.x - fx * ft * 0.6, fy, tip.z - fz * ft * 0.6); pickBit.rotation.set(ft * 9, 0, ft * 12); if (fy <= 0.031) pickBit.rotation.set(Math.PI / 2, 0, 0.6); }
    }
    if (t >= T0(20)) {
      gOn = true; gus.scale.setScalar(0.62);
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
    shown(Lb.boy, t, boyT, T0(1), 0, TOP, 0.09, cam);
    shown(Lb.dirt, t, dirtT - 0.1, T0(1), 0, T2, 0.08, cam);
    shown(Lb.vdl, t, vdlT - 0.2, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.red, t, redT - 0.1, T0(2), 0, T2, 0.08, cam);
    shown(Lb.quick, t, quickT, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.melt, t, softT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.pot, t, potT - 0.4, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.hard, t, kilnT + 0.3, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.rainok, t, stoneT + 0.1, T0(6), 0, T2, 0.08, cam);
    shown(Lb.big, t, bigT - 0.2, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.houseKiln, t, makeT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.mendoza, t, mendT - 0.2, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.artist, t, artT - 0.1, T0(9), 0, T2, 0.08, cam);
    shown(Lb.hand, t, handT - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.noc, t, cemT - 0.1, T0(10), -0.42, T2, 0.07, cam);
    shown(Lb.nos, t, steelT - 0.1, T0(10), 0.42, T2, 0.07, cam);
    shown(Lb.dry, t, dryT - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.days, t, daysT - 0.4, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.terra, t, terraT - 0.1, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.rainok2, t, rainT2 - 0.1, T0(13), 0, T2, 0.08, cam);
    bubbleAt(B.hmm, gus, V3(0.7, 1.6, 0), t, T0(13) + 0.6, snapT, cam, 0.085);
    bubbleAt(B.well, gus, V3(0.7, 1.6, 0), t, snapT + 0.35, T0(14), cam, 0.085);
    shown(Lb.done, t, snapT + 0.1, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.furn, t, furnT - 0.2, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.mosaic, t, mosT - 0.1, T0(16), 0, TOP, 0.09, cam);
    shown(Lb.scrap, t, fishT - 0.1, T0(16), 0, T2, 0.08, cam);
    shown(Lb.yrs, t, yrsT - 0.1, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.y2012, t, y12T - 0.1, T0(17), 0, T2, 0.08, cam);
    shown(Lb.area, t, areaT - 0.1, T0(18), 0, TOP, 0.11, cam);
    shown(Lb.one, t, pieceT - 0.2, T0(18), 0, T2, 0.08, cam);
    shown(Lb.largest, t, largeT - 0.2, T0(19), 0, TOP, 0.1, cam);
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
  // S0 hook: low fast run through the scrub beside the fence, rising at the end over the red valley
  dir.follow(0, (t, u) => { const z = lerp(238, 140, u); const up = Math.max(0, u - 0.75) / 0.25; return { pos: [-40 + Math.sin(t * 3.0) * 0.6, 0.75 + Math.sin(t * 3.3) * 0.15 + up * up * 2.5, z], look: [-40 + Math.sin(t * 3.0 + 0.8) * 2.0, 0.7 + up * 1.2, z - 10] }; });
  // S1 town: skim the roofs then rise over the plaza
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [TOWN.x + lerp(-30, -12, k), lerp(13, 28, k), TOWN.z + lerp(52, 40, k)], look: [TOWN.x + lerp(-6, 0, k), lerp(4, 0, k), TOWN.z + lerp(10, 0, k)] }; });
  // S2-S3 naive walls: close orbit while courses stack, then rain melts them
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(clamp((t - T0(2)) / (T1(3) - T0(2)))); const a = lerp(0.9, 2.2, k), R = lerp(10, 8.5, k); return { pos: [Math.cos(a) * R + 1, lerp(3.2, 4.2, k), Math.sin(a) * R - 1], look: [0.5, lerp(1.0, 0.8, k), -2.5] }; });
  // S4 ghost pot drops over the site: low looking up
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); const a = lerp(1.1, 1.9, k); return { pos: [Math.cos(a) * 24, lerp(3, 6, k), Math.sin(a) * 24], look: [0, lerp(8, 6, k), -1] }; });
  // S5 kiln demo close
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); const a = Math.PI / 2 + lerp(0.7, -0.2, k); return { pos: [KP.x + Math.cos(a) * 5.2, lerp(2.2, 1.6, k), KP.z + 1.5 + Math.sin(a) * 5.2], look: [KP.x, 0.9, KP.z + 1.5] }; });
  // S6-S7 pull back from the kiln to reveal the house-sized ghost, then it glows
  dir.follow(T0(6), (t, u) => { const k = ease.inOut(clamp((t - T0(6)) / (T1(7) - T0(6)))); return { pos: [lerp(KP.x + 2, -21, k), lerp(2.5, 6, k), lerp(KP.z + 6, 19, k)], look: [lerp(KP.x, -5, k), lerp(1.2, 5, k), lerp(KP.z, 2, k)] }; });
  // S8 Mendoza shaping the curve, close and moving along the wall
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); const a = Math.PI / 2 + lerp(-0.55, 0.35, k); return { pos: [Math.cos(a) * 10.5, lerp(2.2, 2.8, k), Math.sin(a) * 10.5], look: [0, 1.6, 6.0] }; });
  // S9 lobes swell: rising sweep from the front
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); const a = Math.PI / 2 + lerp(0.5, -0.25, k); return { pos: [Math.cos(a) * 21 - 1, lerp(3, 8, k), Math.sin(a) * 21], look: [-1, lerp(3, 4.5, k), 0] }; });
  // S10-S11 dry then fire: slow orbit around the back and up to the chimneys
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(clamp((t - T0(10)) / (T1(11) - T0(10)))); const a = lerp(0.3, 1.5, k), R = lerp(17, 15, k); return { pos: [Math.cos(a) * R, lerp(4, 11, k), Math.sin(a) * R], look: [0, lerp(3.5, 6, k), 0] }; });
  // S12 terracotta + rain: close along the garden wall and up the lobes
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); const a = Math.PI / 2 + lerp(0.55, 0.05, k); return { pos: [Math.cos(a) * 16.5, lerp(1.2, 3.2, k), Math.sin(a) * 16.5], look: [Math.cos(a) * 9, lerp(1.4, 3.6, k), Math.sin(a) * 9] }; });
  // S13 Gus gag: side view, slow arc
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); const out = V3(Math.cos(GWa), 0, Math.sin(GWa)), tan = V3(-out.z, 0, out.x); const s = lerp(-1, 1, k); const pos = GG.clone().addScaledVector(tan, 3.4 + s * 0.3).addScaledVector(out, -0.15 - s * 0.2).add(V3(0, 1.1, 0)); const look = GG.clone().addScaledVector(out, -0.6).add(V3(0, 0.8, 0)); return { pos: pos.toArray(), look: look.toArray() }; });
  // S14-S15 interior diorama: from the furniture to the mosaic and the swinging fish lamps
  dir.follow(T0(14), (t, u) => { const k = clamp((t - T0(14)) / (T1(15) - T0(14))); const a = Math.PI / 2 + lerp(1.15, -0.95, k); const R = lerp(6.2, 5.2, k); return { pos: [IP.x + Math.cos(a) * R, lerp(2.4, 2.9, k) + 0.15 * Math.sin(t * 2), IP.z + Math.sin(a) * R], look: [IP.x + lerp(-1.6, 0.4, k), lerp(1.0, 2.6, k), IP.z + lerp(-1.6, -3.4, k)] }; });
  // S16-S17 timelapse then rising orbit with the footprint ring
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(clamp((t - T0(16)) / (T1(17) - T0(16)))); const a = lerp(1.0, 2.4, k), R = lerp(24, 30, k); return { pos: [Math.cos(a) * R, lerp(6, 24, k), Math.sin(a) * R], look: [0, lerp(4, 1, k), 0] }; });
  // S18 giant pot silhouette over the house
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); const a = lerp(2.2, 1.5, k); return { pos: [Math.cos(a) * 34, lerp(10, 7, k), Math.sin(a) * 34], look: [0, lerp(8, 7, k), 0] }; });
  // S19 golden rising orbit
  dir.follow(T0(19), (t, u) => { const k = ease.cruise(u); const a = lerp(0.8, 1.7, k), r = lerp(26, 32, k); return { pos: [Math.cos(a) * r, lerp(4, 16, k), Math.sin(a) * r], look: [0, lerp(5, 3, k), 0] }; });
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

  const punchT = [dirtT, vdlT, softT, potT, stoneT, bigT, makeT, mendT, steelT, daysT, terraT, snapT, furnT, fishT, yrsT, areaT, largeT, T0(19) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [boyT, dirtT, vdlT, redT, quickT, softT, potT, kilnT + 0.3, stoneT + 0.1, bigT, makeT, mendT, artT, handT, cemT, steelT, dryT, daysT, terraT, rainT2, snapT + 0.1, furnT, mosT, fishT, yrsT, y12T, areaT, pieceT, largeT, T0(19) + 0.3, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < LOBES.length; k++) { sfx.push({ t: lobeT(k), type: 'thud' }); }
  sfx.push({ t: snapT, type: 'thud' }, { t: makeT, type: 'ding' }, { t: areaT, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

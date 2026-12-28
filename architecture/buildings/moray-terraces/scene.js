// Moray, Inca circular terraces above the Sacred Valley, Peru: scene + shot list. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, folk, grassTexture, fieldstoneTexture, earthTexture, furrowTexture, gravelTexture, porousTexture, llama } from './lib.js';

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
  const col = new THREE.Color();

  // ---------------- bowls: geometry constants ----------------
  // main bowl at the origin: 12 stone walls, each 2.5 m tall, floor 30 m down
  const mkBowlSpec = (cx, cz, NL, R0, step, DY) => ({ c: V3(cx, 0, cz), NL, R0, step, DY, Rw: L => R0 - (L - 1) * step, yL: L => -DY * L });
  const B1 = mkBowlSpec(0, 0, 12, 70, 4.5, 2.5);
  const B2 = mkBowlSpec(175, -70, 6, 40, 4.6, 2.5);
  const B3 = mkBowlSpec(-165, -100, 7, 44, 4.4, 2.5);
  const BOWLS = [B1, B2, B3];
  const FLOOR = B1.yL(12);           // -30
  const A_ST = -Math.PI / 2;         // main flying-stair line (far side, -z)
  const STAIR_A = [A_ST, A_ST + Math.PI / 2, A_ST + Math.PI, A_ST - Math.PI / 2];

  // ---------------- ground with holes ----------------
  const gT = grassTexture(4, '#a3a463'); gT.repeat.set(1 / 9, 1 / 9);
  { const sh = new THREE.Shape(); const G = 1800; sh.moveTo(-G, -G); sh.lineTo(G, -G); sh.lineTo(G, G); sh.lineTo(-G, G); sh.lineTo(-G, -G);
    for (const b of BOWLS) { const h = new THREE.Path(); h.absarc(b.c.x, -b.c.z, b.R0 + 0.01, 0, TAU, true); sh.holes.push(h); }
    const g = new THREE.ShapeGeometry(sh, 64); g.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: gT, roughness: 1 })); ground.receiveShadow = true; scene.add(ground); }
  // ploughed patches + stone field walls on the plain
  const fT = furrowTexture(31); fT.repeat.set(4, 4);
  const furMat = new THREE.MeshStandardMaterial({ map: fT, roughness: 1 });
  const nearBowl = (x, z, pad) => BOWLS.some(b => Math.hypot(x - b.c.x, z - b.c.z) < b.R0 + pad);
  { const r = rng(3); let n = 0;
    for (let k = 0; k < 400 && n < 46; k++) { const x = (r() * 2 - 1) * 520, z = (r() * 2 - 1) * 520, w = 30 + r() * 40, d = 24 + r() * 40;
      if (nearBowl(x, z, 45) || (x > -70 && x < 75 && z > 130 && z < 330)) continue; n++;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), furMat); m.rotation.set(-Math.PI / 2, 0, r() * 0.6); m.position.set(x, 0.03 + n * 0.001, z); m.receiveShadow = true; scene.add(m); } }
  // mountains all round, snowy peaks
  { const r = rng(7); const mm = kit.mat(0x8a7a66, { roughness: 1 }), mm2 = kit.mat(0x9b8b72, { roughness: 1 }), snow = kit.mat(0xf6f8fb, { roughness: 0.9 });
    for (let k = 0; k < 34; k++) { const a = k / 34 * TAU + r() * 0.12, d = 620 + r() * 380, h = 140 + r() * 260, rad = 160 + r() * 160;
      const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), k % 2 ? mm : mm2); m.position.set(Math.cos(a) * d, h / 2 - 5, Math.sin(a) * d); m.rotation.y = r() * 3; scene.add(m);
      if (h > 230) { const c = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.3, h * 0.3, 7), snow); c.position.set(m.position.x, h - h * 0.15 - 5 + 0.5, m.position.z); c.rotation.y = m.rotation.y; scene.add(c); } } }

  // ---------------- materials ----------------
  const stoneTexBase = fieldstoneTexture(5);
  const wallMats = new Map();
  const wallMat = R => { const k = Math.round(R); if (!wallMats.has(k)) { const t = stoneTexBase.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(TAU * R / 5)), 1); wallMats.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })); } return wallMats.get(k); };
  const tT = grassTexture(9, '#8fa45a'); tT.repeat.set(1 / 6, 1 / 6);
  const treadMat = new THREE.MeshStandardMaterial({ map: tT, roughness: 1, side: THREE.DoubleSide });
  const eT = earthTexture(21); eT.repeat.set(14, 3);
  const bareClip = BOWLS.map(() => new THREE.Plane(V3(0, -1, 0), 50));
  const bareMat = bareClip.map(p => new THREE.MeshStandardMaterial({ map: eT, roughness: 1, side: THREE.DoubleSide, clippingPlanes: [p], clipShadows: true }));
  const stepMat = kit.mat(0x9a8a70, { roughness: 1 }), flyMat = kit.mat(0xd9c9a4, { roughness: 1 });

  // ---------------- bowl builder ----------------
  for (const [bi, b] of BOWLS.entries()) {
    const g = new THREE.Group(); g.position.copy(b.c); scene.add(g); b.g = g;
    // bare natural hollow (lathe through the wall tops)
    const pts = [V3(0, b.yL(b.NL) - 0.05, 0), V3(b.Rw(b.NL) - 4, b.yL(b.NL) - 0.05, 0)];
    for (let L = b.NL; L >= 1; L--) pts.push(V3(b.Rw(L), b.yL(L - 1) + 0.15 * Math.sin(L * 2.3), 0));
    pts.push(V3(b.R0 + 0.3, 0.02, 0));
    const lg = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p.x, p.y)), 72);
    const bare = new THREE.Mesh(lg, bareMat[bi]); bare.receiveShadow = true; g.add(bare); b.bare = bare;
    b.walls = []; b.treads = [];
    for (let L = 1; L <= b.NL; L++) {
      const R = b.Rw(L), cg = new THREE.CylinderGeometry(R, R, b.DY, 96, 1, true); cg.translate(0, b.DY / 2, 0);
      const w = new THREE.Mesh(cg, wallMat(R)); w.position.y = b.yL(L); w.castShadow = w.receiveShadow = true; g.add(w); b.walls.push(w);
      const inner = L < b.NL ? b.Rw(L + 1) : 0;
      const rg = new THREE.RingGeometry(inner, R, 96, 1); rg.rotateX(-Math.PI / 2);
      const tr = new THREE.Mesh(rg, treadMat); tr.position.y = b.yL(L) + 0.02; tr.receiveShadow = true; g.add(tr); b.treads.push(tr);
      // coping stones on the wall top
      const cp = new THREE.RingGeometry(R - 0.05, R + 0.35, 96, 1); cp.rotateX(-Math.PI / 2);
      const cm = new THREE.Mesh(cp, stepMat); cm.position.y = b.yL(L - 1) + 0.04; g.add(cm); w.userData.cap = cm;
    }
    // flying stairs: 4 protruding stones per wall, diagonal
    b.steps = [];
    const lines = bi === 0 ? STAIR_A : [0.4, 0.4 + Math.PI];
    for (const a0 of lines) for (let L = 1; L <= b.NL; L++) for (let j = 0; j < 4; j++) {
      const R = b.Rw(L), a = a0 + j * 0.62 / R, y = b.yL(L) + 0.42 + j * 0.55;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.6), flyMat); m.castShadow = true; m.receiveShadow = true;
      m.userData = { a, R, y, L, j, line: a0 }; m.position.set(Math.cos(a) * (R - 0.3), y, Math.sin(a) * (R - 0.3)); m.rotation.y = -a; g.add(m); b.steps.push(m);
    }
  }
  const stepTop = (L, j, line = A_ST) => { const R = B1.Rw(L), a = line + j * 0.62 / R; return V3(Math.cos(a) * (R - 0.32), B1.yL(L) + 0.42 + j * 0.55 + 0.1, Math.sin(a) * (R - 0.32)); };
  const polar = (R, a, y) => V3(Math.cos(a) * R, y, Math.sin(a) * R);

  // slump wedge (S4): a slice of the bare slope that slides down
  const slumpA = Math.PI / 2 + 0.15;
  const slump = (() => { const pts = []; for (let L = 7; L >= 2; L--) pts.push(new THREE.Vector2(B1.Rw(L) - 0.6, B1.yL(L - 1) + 0.6)); const g = new THREE.LatheGeometry(pts, 8, slumpA - 0.25, 0.5); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: eT, roughness: 1, side: THREE.DoubleSide, color: 0xc89a6a })); m.castShadow = true; scene.add(m); return m; })();
  const clods = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + (k % 5) * 0.15, 0), kit.mat(0x8f6440, { roughness: 1 })); m.castShadow = true; scene.add(m); clods.push(m); }

  // depth rod (S3)
  const dimMat = kit.mat(0xffb648, { emissive: 0x553300, emissiveIntensity: 0.6 });
  const rodX = 0, rodZ = 0;
  const rod30 = kit.rod(scene, [rodX, FLOOR, rodZ], [rodX, 0, rodZ], 0.45, 0, { material: dimMat });
  const rodEnds = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), dimMat); scene.add(m); return m; });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(B1.R0, 0.35, 6, 128), dimMat); rimRing.rotation.x = Math.PI / 2; rimRing.position.y = 0.3; scene.add(rimRing);

  // ---------------- crops ----------------
  // field A (hook): tall maize rows along z; field B (S1-S2): low potato rows that pop up
  const FA = { x0: -62, x1: -14, z0: 150, z1: 310 }, FB = { x0: 10, x1: 66, z0: 150, z1: 262 };
  const maize = []; for (let x = FA.x0; x <= FA.x1; x += 1.4) for (let z = FA.z0; z <= FA.z1; z += 1.05) if (Math.abs(x + 37.6) > 0.9) maize.push([x, z]);
  const potato = []; for (let x = FB.x0; x <= FB.x1; x += 1.6) for (let z = FB.z0; z <= FB.z1; z += 1.1) potato.push([x, z]);
  const maizeM = inst(scene, new THREE.ConeGeometry(0.42, 2.1, 5), kit.mat(0x5f9a3e), maize.length);
  const tassel = inst(scene, new THREE.ConeGeometry(0.12, 0.5, 4), kit.mat(0xe2c25a), maize.length, false);
  const potM = inst(scene, new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0x5a9a44), potato.length);
  const fbT = furrowTexture(37); fbT.repeat.set(10, 18);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(FB.x1 - FB.x0 + 4, FB.z1 - FB.z0 + 4), new THREE.MeshStandardMaterial({ map: fbT, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set((FB.x0 + FB.x1) / 2, 0.04, (FB.z0 + FB.z1) / 2); m.receiveShadow = true; scene.add(m);
    const m2 = new THREE.Mesh(new THREE.PlaneGeometry(FA.x1 - FA.x0 + 4, FA.z1 - FA.z0 + 4), furMat); m2.rotation.x = -Math.PI / 2; m2.position.set((FA.x0 + FA.x1) / 2, 0.04, (FA.z0 + FA.z1) / 2); m2.receiveShadow = true; scene.add(m2); }
  // terrace crops (S11 on): one colour per ring
  const RING_COL = [0xe2b93b, 0xb8344a, 0x5fa040, 0x8e4fa8, 0xe07a2e, 0x3f8f5a, 0xd8d05a, 0xa83a6a, 0x6db04a, 0xc9602e, 0x7a5ab8, 0x58a86a];
  const TC = []; { const r = rng(15);
    for (let L = 1; L <= 12; L++) { const ro = B1.Rw(L) - 0.9, ri = L < 12 ? B1.Rw(L + 1) + 0.5 : 3; const n = Math.round((ro * ro - ri * ri) * 0.5);
      for (let k = 0; k < n; k++) { const a = r() * TAU; if (STAIR_A.some(s => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s))) < 0.06)) continue; const rr = Math.sqrt(ri * ri + r() * (ro * ro - ri * ri)); TC.push([Math.cos(a) * rr, B1.yL(L), Math.sin(a) * rr, L, 0.7 + r() * 0.6, r()]); } } }
  const cropM = inst(scene, new THREE.ConeGeometry(0.6, 1.6, 5), new THREE.MeshStandardMaterial({ roughness: 0.9 }), TC.length);
  TC.forEach((c, i) => cropM.setColorAt(i, col.setHex(RING_COL[c[3] - 1])));
  cropM.instanceColor.needsUpdate = true;

  // ---------------- people + llamas ----------------
  const tunics = [0xb0402e, 0xe8dcc0, 0x3f6f9a, 0xc8903a, 0x7a3a6a, 0x2f7a6a];
  const mkFarmer = (k, hoe = true) => { const f = folk(kit, scene, tunics[k % 6], k * 1.3, { hair: 0x1e1612 }); kit.box(f.userData.body, [0.5, 0.1, 0.5], 0xd8443a, [0, 1.74, 0]); if (hoe) { const h = new THREE.Group(); f.userData.arms[0].add(h); h.position.set(0, -0.62, 0); kit.box(h, [0.06, 1.5, 0.06], 0x7a5a3a, [0, -0.2, 0]); kit.box(h, [0.3, 0.06, 0.25], 0x777777, [0.12, -0.95, 0]); } return f; };
  const hookFolk = []; for (let k = 0; k < 9; k++) hookFolk.push(mkFarmer(k));
  const llamas = []; for (let k = 0; k < 5; k++) llamas.push(llama(kit, scene, [0xf2ead8, 0x8a6a4a, 0xe8e0d0, 0x5a4434, 0xf6f0e4][k], k));
  const fieldFolk = []; for (let k = 0; k < 6; k++) fieldFolk.push(mkFarmer(k + 3));
  const ringFolk = []; for (let k = 0; k < 14; k++) ringFolk.push(mkFarmer(k + 1));
  const RF = []; { const r = rng(19); for (let k = 0; k < 14; k++) { const L = 1 + Math.floor(r() * 11); RF.push([L, r() * TAU, (B1.Rw(L) + (L < 12 ? B1.Rw(L + 1) : 0)) / 2 + (r() - 0.5) * 1.5, r() < 0.5 ? 1 : -1]); } }
  const climber = mkFarmer(2); climber.scale.setScalar(1);
  const visitors = []; for (let k = 0; k < 10; k++) visitors.push(folk(kit, scene, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xffffff][k % 6], k * 0.5, { legsC: 0x2d3a46 }));
  // a dirt road with a few vehicles for the reveal
  { const rd = new THREE.Mesh(new THREE.PlaneGeometry(7, 600), kit.mat(0xb59a72, { roughness: 1 })); rd.rotation.set(-Math.PI / 2, 0, 0); rd.position.set(115, 0.05, 60); rd.receiveShadow = true; scene.add(rd); }
  const cars = [0, 1, 2].map(k => { const c = kit.car(scene, [0, 0, 0], [0xf2f2f2, 0xd94a3a, 0x3a6fb0][k], 0); return c; });

  // ---------------- props: thermometers, rain, water, wind, channels ----------------
  const mkThermo = () => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.6, 0.3, 1.6], 0x55606a, [0, 0, 0]);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 6, 16), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.2, transparent: true, opacity: 0.55 })); tube.position.y = 4.1; g.add(tube);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), kit.mat(0xe8402e, { emissive: 0x501008, emissiveIntensity: 0.6 })); bulb.position.y = 1.0; g.add(bulb);
    const merc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1, 12), kit.mat(0xe8402e, { emissive: 0x501008, emissiveIntensity: 0.6 })); g.add(merc);
    for (let k = 0; k < 6; k++) kit.box(g, [0.5, 0.07, 0.08], 0x222222, [0.55, 2.0 + k * 0.9, 0]);
    g.userData.set = f => { const h = 0.4 + 5.2 * f; merc.scale.y = h; merc.position.y = 1.4 + h / 2; };
    return g; };
  const thA = 0.25 + Math.PI / 2;
  const thermoTop = mkThermo(), thermoBot = mkThermo();
  thermoTop.position.copy(polar(B1.R0 + 3, thA, 0)); thermoBot.position.copy(polar(8, thA, FLOOR));
  const NRn = 600, rain = inst(scene, new THREE.BoxGeometry(0.05, 1.2, 0.05), kit.mat(0xeef6ff, { transparent: true, opacity: 0.7 }), NRn, false);
  const RN = []; { const r = rng(71); for (let i = 0; i < NRn; i++) RN.push([r() * 2 - 1, r(), r() * 2 - 1]); }
  const pond = new THREE.Mesh(new THREE.CircleGeometry(B1.Rw(12) - 0.05, 64), new THREE.MeshStandardMaterial({ color: 0x5b8fa8, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.88 })); pond.rotation.x = -Math.PI / 2; scene.add(pond);
  const ripples = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; scene.add(m); ripples.push(m); }
  const windM = inst(scene, new THREE.BoxGeometry(9, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }), 40, false);
  const WN = []; { const r = rng(81); for (let i = 0; i < 40; i++) WN.push([r() * 2 - 1, r(), r()]); }
  // irrigation channels: flattened tori with flowing dash texture at the foot of each wall
  const chanTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#2f7fb8'; g.fillRect(0, 0, 256, 16); for (let x = 0; x < 256; x += 32) { g.fillStyle = '#d8f4ff'; g.fillRect(x, 3, 14, 10); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const chans = []; for (let L = 1; L <= 11; L++) { const R = B1.Rw(L) - 0.45; const t = chanTex.clone(); t.needsUpdate = true; t.repeat.set(Math.round(TAU * R / 3), 1);
    const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.3, 4, 160), new THREE.MeshStandardMaterial({ map: t, emissive: 0x4aa8e8, emissiveMap: t, emissiveIntensity: 0.6, roughness: 0.3 })); m.rotation.x = Math.PI / 2; m.scale.z = 0.35; m.position.y = B1.yL(L) + 0.08; scene.add(m); chans.push(m); }
  const casc = []; for (let L = 1; L <= 12; L++) for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), kit.mat(0xbfe8ff, { emissive: 0x3a7aa8, emissiveIntensity: 0.6 })); m.userData = { L, k }; scene.add(m); casc.push(m); }

  // ---------------- drainage diorama (S14) ----------------
  const DP = V3(330, 0, 300);
  const dio = new THREE.Group(); dio.position.copy(DP); scene.add(dio);
  const DW = 22, DD = 10;
  const layers = [ // [thickness, material]
    [6.5, new THREE.MeshStandardMaterial({ map: porousTexture(51), roughness: 1 })],
    [2.6, new THREE.MeshStandardMaterial({ map: gravelTexture(41, [140, 132, 120], 600, 9), roughness: 1 })],
    [1.6, new THREE.MeshStandardMaterial({ map: gravelTexture(43, [196, 170, 120], 1600, 2.5), roughness: 1 })],
    [1.2, new THREE.MeshStandardMaterial({ map: earthTexture(23, [110, 78, 52]), roughness: 1 })],
  ];
  let dy = 0.8; kit.box(dio, [DW + 2, 0.8, DD + 2], 0x3a3530, [0, 0, 0]);
  for (const [h, m] of layers) { m.map.repeat.set(DW / 8, h / 3); kit.box(dio, [DW, h, DD], 0, [0, dy, 0], { material: m }); dy += h; }
  const DTOP = dy;
  kit.box(dio, [DW, 0.06, DD], 0, [0, DTOP, 0], { material: treadMat });
  const dWall = kit.box(dio, [DW, 2.5, 1.2], 0, [0, DTOP, -DD / 2 + 0.6], { material: (() => { const t = stoneTexBase.clone(); t.needsUpdate = true; t.repeat.set(4, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); })() });
  kit.box(dio, [DW, 0.06, 3], 0, [0, DTOP + 2.5, -DD / 2 - 0.3], { material: treadMat });
  const dWater = kit.box(dio, [DW - 0.1, 1, DD - 1.3], 0, [0, 0, 0.6], { material: new THREE.MeshStandardMaterial({ color: 0x4f8fb0, roughness: 0.2, transparent: true, opacity: 0.8 }) });
  const dDrops = []; { const r = rng(91); for (let k = 0; k < 70; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), kit.mat(0x7fd0ff, { emissive: 0x2a78b0, emissiveIntensity: 0.9 })); m.userData = { x: (r() * 2 - 1) * (DW / 2 - 1), ph: r(), w: r() * 6 }; dio.add(m); dDrops.push(m); } }
  const dArrows = []; for (let k = 0; k < 3; k++) { const g = new THREE.Group(); const mm = kit.mat(0x7fd0ff, { emissive: 0x2a78b0, emissiveIntensity: 0.8 }); const c = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 10), mm); c.rotation.x = Math.PI; c.position.y = -1.0; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 8), mm); g.add(c, st); g.position.set(-7 + k * 7, 0, DD / 2 + 0.6); dio.add(g); dArrows.push(g); }

  // ---------------- Gus (with scarf + sun hat) ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const gWings = gus.children.filter(c => c.userData && c.userData.side);
  const scarf = new THREE.Group(); gus.add(scarf); scarf.position.set(0.52, 0.92, 0);
  { const tor = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 20), kit.mat(0xd8342e)); tor.rotation.set(Math.PI / 2, 0.5, 0); tor.rotation.y = Math.PI / 2 - 0.4; scarf.add(tor);
    const tail = kit.box(scarf, [0.12, 0.42, 0.16], 0xd8342e, [-0.2, -0.45, 0.22]); tail.rotation.z = 0.3; const st = kit.box(scarf, [0.13, 0.05, 0.17], 0xf2e6c8, [-0.2, -0.3, 0.22]); st.rotation.z = 0.3; }
  const hat = new THREE.Group(); gus.add(hat);
  { const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 20), kit.mat(0xe8cf86)); hat.add(brim); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.2, 16), kit.mat(0xe8cf86)); crown.position.y = 0.11; hat.add(crown); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 16), kit.mat(0x3a6fb0)); band.position.y = 0.05; hat.add(band); }
  const HAT_REST = V3(0.66, 1.46, 0);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    sv: lab('PERU', { color: '#bfe3ff' }), peaks: lab('PEAKS TO VALLEYS', { color: '#fff2c8' }),
    alt: lab('≈ 3,500 M UP', { color: '#ffcf7a' }), one: lab('ONE FIELD = ONE CLIMATE', { color: '#ff9a7a' }),
    bowl: lab('NATURAL HOLLOWS', { color: '#c8ff8a' }), d30: lab('≈ 30 M DEEP', { color: '#ffcf7a' }),
    slump: lab('SLUMP!', { color: '#ff9a7a' }), ret: lab('RETAINING WALLS', { color: '#fff2c8' }), fill: lab('+ FLAT TERRACE', { color: '#c8ff8a' }),
    fly: lab('FLYING STAIRS', { color: '#ffcf7a' }), micro: lab('OWN SUN + WIND', { color: '#fff2c8' }), micro2: lab('PER RING', { color: '#ffe08a' }),
    t15: lab('UP TO 15 °C APART', { color: '#ffcf7a' }), tb: lab('TOP vs BOTTOM', { color: '#fff2c8' }),
    theory: lab('THEORY:', { color: '#ffe08a' }), lab2: lab('A CROP LAB', { color: '#c8ff8a' }),
    tub: lab('A GIANT BATHTUB?', { color: '#bfe3ff' }), drain: lab('IT DRAINS AWAY', { color: '#9effa8' }), drain2: lab('GRAVEL + POROUS ROCK', { color: '#fff2c8' }),
    chan: lab('IRRIGATION CHANNELS', { color: '#bfe3ff' }),
    title: lab('MORAY'), sub: lab('Sacred Valley, Peru'), sub2: lab('circular Inca terraces', { color: '#fff2c8' }),
  };
  const rings = []; for (let n = 1; n <= 12; n++) rings.push(lab(n === 1 ? '1 RING' : `${n} RINGS`, { color: n === 12 ? '#ffcf7a' : '#ffffff' }));
  const B = { ladder: kit.bubble(scene, 'No ladder?', [0, 0, 0], 3), both: kit.bubble(scene, 'Just in case!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...rings, B.ladder, B.both, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const svT = T0(0) + 0.2, pkT = wt(/peaks/i, 0, 1.6);
  const altT = wt(/3|three/i, 1, 2.2);
  const oneT = wt(/climate/i, 2, 1.8);
  const bowlT = wt(/bowls/i, 3, 2.4), d30T = wt(/30|thirty/i, 3, 4.2);
  const slumpT = wt(/slump/i, 4, 1.2);
  const retT = wt(/retaining/i, 5, 1.4), fillT = wt(/terrace/i, 5, 4.4);
  const r12T = wt(/12|twelve/i, 6, 2.6);
  const ladT = wt(/ladder/i, 7, 2.6);
  const stoneT = wt(/stones/i, 8, 0.6), flyT = wt(/flying/i, 8, 2.4);
  const sunT = wt(/sun/i, 9, 3.0), windT = wt(/wind/i, 9, 3.6);
  const t15T = wt(/15|fifteen/i, 10, 3.0), topT = wt(/top/i, 10, 0.8);
  const thT = wt(/theory/i, 11, 0.6), labT = wt(/lab/i, 11, 1.8);
  const hatT = wt(/hat/i, 12, 1.9), bothT = wt(/both/i, 12, 4.0);
  const tubT = wt(/bathtub/i, 13, 3.0);
  const gravT = wt(/gravel/i, 14, 3.2);
  const chanT = wt(/channels/i, 15, 1.4);
  // ring build schedule: rings 1-3 in S5, 4-12 in S6
  const ringT = L => L <= 3 ? T0(5) + 0.5 + (L - 1) * 1.45 : T0(6) + 0.15 + (L - 4) * ((r12T - 0.3 - T0(6) - 0.15) / 8);
  const RDUR = 0.9;
  const ringK = (t, L) => t < T0(5) ? 0 : prog(t, ringT(L), RDUR, ease.out);

  // Gus path (S12): from the tread-2 edge, down wall 3's stones, across tread 3, down wall 4's stones
  const GPATH = [];
  { const P0 = polar(B1.Rw(3) + 1.4, A_ST + 3.4 * 0.62 / B1.Rw(3), B1.yL(2)); GPATH.push(P0);
    for (let j = 3; j >= 0; j--) GPATH.push(stepTop(3, j));
    GPATH.push(polar(B1.Rw(3) - 1.2, A_ST - 0.5 / B1.Rw(3), B1.yL(3)));
    GPATH.push(polar(B1.Rw(4) + 1.0, A_ST + 3.4 * 0.62 / B1.Rw(4), B1.yL(3)));
    for (let j = 3; j >= 0; j--) GPATH.push(stepTop(4, j));
    GPATH.push(polar(B1.Rw(4) - 1.4, A_ST - 0.5 / B1.Rw(4), B1.yL(4))); }
  const G0 = T0(12) + 0.15, GDT = (T1(12) - 0.2 - G0) / (GPATH.length - 1);
  const gusAt = t => { const f = clamp((t - G0) / GDT, 0, GPATH.length - 1.0001), i = Math.floor(f), u = f - i; const a = GPATH[i], b = GPATH[i + 1]; const p = a.clone().lerp(b, ease.inOut(u)); p.y += Math.sin(u * Math.PI) * 0.5; return { p, dir: b.clone().sub(a), u, i }; };
  // finale perch on the rim
  const GA = Math.PI / 2 + 0.55, GP = polar(B1.R0 + 1.6, GA, 0);

  let skyTex = null;
  on(t => {
    const gold = prog(t, T0(16) - 0.3, 1.4);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(gold);
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    const rainy = (t >= T0(4) && t < T0(5)) || (t >= T0(13) && t < T0(14));
    sun.intensity = rainy ? 1.0 : 2.6; hemi.intensity = (rainy ? 1.1 : 1.5) - 0.5 * gold;
    if (rainy) { scene.fog.color.set('#b9c3cc'); scene.fog.near = 80; scene.fog.far = 500; } else { scene.fog.near = 380; scene.fog.far = 1500; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    let focus = [0, -10, 0];
    if (t < T0(3)) focus = [0, 0, 220]; else if (t >= T0(14) && t < T0(15)) focus = [DP.x, 0, DP.z];
    sun.target.position.set(...focus);
    if (t >= T0(9) && t < T0(10)) { const a = lerp(-1.1, 1.1, prog(t, T0(9), D(9), ease.inOut)); sun.position.set(focus[0] + Math.sin(a) * 220, 90 + Math.cos(a) * 120, focus[2] + 60); }
    else sun.position.set(focus[0] + 120 + 120 * gold, focus[1] + 200 - 140 * gold, focus[2] + 140);

    // S0 hook: maize sways; farmers and llamas
    const sway = t < T0(3);
    if (sway) { maize.forEach(([x, z], i) => { const s = 0.85 + ((i * 37) % 10) / 30; const w = 0.08 * Math.sin(t * 2.2 + x * 0.3 + z * 0.15); dm.position.set(x, 1.05 * s, z); dm.rotation.set(w, (i % 7), w * 0.6); dm.scale.set(1, s, 1); dm.updateMatrix(); maizeM.setMatrixAt(i, dm.matrix); dm.position.set(x + w * 2, 2.2 * s, z + w * 1.5); dm.updateMatrix(); tassel.setMatrixAt(i, dm.matrix); });
      maizeM.instanceMatrix.needsUpdate = tassel.instanceMatrix.needsUpdate = true; }
    maizeM.visible = tassel.visible = sway;
    hookFolk.forEach((p, k) => { p.visible = t < T0(1); if (!p.visible) return; const x = k % 3 === 0 ? -36.2 : (k % 3 === 1 ? -39.0 : -33.4); const z = 268 - k * 9 + (k % 2 ? -1 : 1) * t * 0.6; p.position.set(x, 0, z); p.rotation.y = k % 2 ? Math.PI / 2 : -Math.PI / 2; p.userData.walk(t, false); p.userData.arms[0].rotation.z = -0.6 + 0.9 * Math.abs(Math.sin(t * 4 + k)); p.userData.body.rotation.z = 0.25 * Math.abs(Math.sin(t * 4 + k)); });
    llamas.forEach((l, k) => { l.visible = t < T0(3); if (!l.visible) return; if (t < T0(1)) { const z = 238 - k * 16, x = lerp(-48, -26, ((t * 0.12 + k * 0.37) % 1)); l.position.set(x, 0, z); l.rotation.y = 0; } else { const x = FB.x1 + 4 + (k % 2) * 3, z = 160 + k * 18 + t * 0.8; l.position.set(x, 0, z); l.rotation.y = -Math.PI / 2; } l.userData.walk(t); });
    // S1-S2 potato field pops up in a wave, then sways in sync
    const fbOn = t >= T0(1) - 0.05 && t < T0(3);
    potM.visible = fbOn;
    if (fbOn) { potato.forEach(([x, z], i) => { const ti = T0(1) + 0.05 + Math.hypot(x - 50, z - 244) / 70 * 1.8; const k = Math.max(0.001, pk(t, ti, 0.5)); const w = t >= T0(2) ? 0.35 * Math.sin(t * 3.2) : 0; dm.position.set(x, 0.35 * k, z); dm.rotation.set(0, 0, w); dm.scale.set(k, k * 0.9, k); dm.updateMatrix(); potM.setMatrixAt(i, dm.matrix); }); potM.instanceMatrix.needsUpdate = true; }
    fieldFolk.forEach((p, k) => { p.visible = fbOn; if (!fbOn) return; p.position.set(FB.x0 + 6 + k * 8.5, 0, 175 + (k % 3) * 22 + Math.sin(t + k) * 0.5); p.rotation.y = Math.PI / 2 + (t >= T0(2) ? 0.3 * Math.sin(t * 3.2) : 0); p.userData.walk(t, false); p.userData.arms[0].rotation.z = -0.6 + 0.9 * Math.abs(Math.sin(t * 4 + k)); });

    // bowls: bare hollow until terraces are built
    BOWLS.forEach((b, bi) => {
      for (let L = 1; L <= b.NL; L++) {
        const k = bi === 0 ? ringK(t, L) : prog(t, T0(7) - 0.6 + L * 0.05, 0.4, ease.out);
        const w = b.walls[L - 1], tr = b.treads[L - 1];
        w.visible = k > 0.001; w.scale.y = Math.max(0.001, k); w.userData.cap.visible = k > 0.98;
        const kt = clamp((k - 0.5) / 0.5); tr.visible = kt > 0.001; tr.position.y = b.yL(L) + 0.02 - (1 - kt) * 1.5;
      }
      let c = 50; for (let L = 1; L <= b.NL; L++) { const k = bi === 0 ? ringK(t, L) : prog(t, T0(7) - 0.6 + L * 0.05, 0.4, ease.out); const kt = clamp((k - 0.5) / 0.5); if (kt > 0) c = lerp(b.yL(L - 1) + 0.3, b.yL(L) + 0.3, kt); }
      bareClip[bi].constant = c; b.bare.visible = c > b.yL(b.NL) + 0.4;
      // flying stairs: slide out in S8 (main bowl), already present for the others
      b.steps.forEach(m => { const { a, R, L, j, line } = m.userData; const k = bi === 0 ? (t < T0(8) ? 0 : prog(t, stoneT - 0.3 + (line === A_ST ? 0 : 0.4) + Math.abs(L - 3) * 0.06 + j * 0.08, 0.5, ease.back)) : prog(t, T0(7), 0.5); m.visible = k > 0.001; const rr = R + 0.3 - 0.65 * k; m.position.x = Math.cos(a) * rr; m.position.z = Math.sin(a) * rr; });
    });
    // slump wedge (S4)
    const sk = t < T0(4) ? 0 : prog(t, slumpT - 0.2, 1.6, ease.in);
    slump.visible = t >= T0(3) && t < T0(5);
    { const dn = V3(-Math.cos(slumpA), -0.6, -Math.sin(slumpA)).normalize(); slump.position.copy(dn.multiplyScalar(sk * 22)); slump.rotation.set(0, 0, 0); }
    clods.forEach((m, k) => { const v = t >= slumpT && t < T0(5); m.visible = v; if (!v) return; const f = clamp((t - slumpT - k * 0.03) * 0.5); const R = lerp(B1.Rw(3), B1.Rw(11), f), a = slumpA - 0.2 + (k % 8) * 0.055; m.position.set(Math.cos(a) * R, lerp(B1.yL(2), FLOOR + 0.4, Math.min(1, f * 1.1)) + Math.abs(Math.sin(f * 14 + k)) * 0.8, Math.sin(a) * R); m.rotation.set(t * 4 + k, k, 0); });
    // depth rod
    const g30 = t >= T0(3) && t < T0(4) ? prog(t, d30T - 0.7, 0.8, ease.out) : 0;
    kit.growRod(rod30, g30); rodEnds[0].position.set(rodX, FLOOR, rodZ); rodEnds[1].position.set(rodX, lerp(FLOOR, 0, g30), rodZ); rodEnds.forEach(m => (m.visible = g30 > 0.05));
    rimRing.visible = t >= bowlT - 0.2 && t < T0(4); rimRing.scale.setScalar(Math.max(0.01, pk(t, bowlT - 0.2, 0.6)));

    // crops on the rings (S11 on)
    const cOn = t >= T0(11);
    cropM.visible = cOn;
    if (cOn) { const perk = t >= T0(15) ? 0.15 * prog(t, chanT, 1.2) : 0; TC.forEach(([x, y, z, L, s, v], i) => { const k = Math.max(0.001, pk(t, T0(11) + 0.2 + (L - 1) * 0.16 + v * 0.25, 0.5)); dm.position.set(x, y + 0.75 * s * k, z); dm.rotation.set(0.08 * Math.sin(t * 2 + v * 9), v * 6, 0); dm.scale.set(s * k, s * k * (1 + perk + 0.05 * Math.sin(t * 3 + v * 7)), s * k); dm.updateMatrix(); cropM.setMatrixAt(i, dm.matrix); }); cropM.instanceMatrix.needsUpdate = true; }
    // farmers on the rings (S6-S16)
    ringFolk.forEach((p, k) => { const [L, a0, R, dirn] = RF[k]; const v = t >= ringT(L) + RDUR && t < T0(17) && !(t >= T0(13) && t < T0(15)); p.visible = v; if (!v) return; const a = a0 + dirn * t * 0.9 / R; p.position.copy(polar(R, a, B1.yL(L))); p.rotation.y = Math.atan2(-Math.cos(a) * dirn, -Math.sin(a) * dirn); p.userData.walk(t, true); });
    // S7-S8 climber: stands at the foot of wall 3, looks up, then climbs the stones to tread 2
    { const v = t >= T0(7) && t < T0(9); climber.visible = v;
      if (v) { const base = polar(B1.Rw(3) - 1.0, A_ST - 0.9 / B1.Rw(3), B1.yL(3));
        const path = [base, ...[0, 1, 2, 3].map(j => stepTop(3, j).add(V3(0, -0.05, 0))), polar(B1.Rw(3) + 1.0, A_ST + 3.6 * 0.62 / B1.Rw(3), B1.yL(2))];
        const c0 = flyT + 0.2, f = clamp((t - c0) / 0.42, 0, path.length - 1.0001), i = Math.floor(f), u = f - i;
        const p = t < c0 ? base : path[i].clone().lerp(path[i + 1], u); if (t >= c0) p.y += Math.sin(u * Math.PI) * 0.25;
        climber.position.copy(p);
        const d = t < c0 ? polar(1, A_ST, 0) : path[Math.min(i + 1, path.length - 1)].clone().sub(path[i]);
        climber.rotation.y = Math.atan2(-d.z, d.x);
        climber.userData.walk(t, t >= c0, 9);
        climber.userData.head.rotation.z = t < c0 ? 0.5 * prog(t, T0(7) + 0.3, 0.6) : 0;
        if (t < c0) climber.userData.arms[1].rotation.z = Math.PI * 0.55 * prog(t, ladT - 0.8, 0.5); } }
    visitors.forEach((p, k) => { const v = t >= T0(16); p.visible = v; if (!v) return; const a = GA - 0.35 + k * 0.09 + (k % 2 ? 1 : -1) * t * 0.012, R = B1.R0 + 4 + (k % 3) * 1.4; p.position.copy(polar(R, a, 0)); p.rotation.y = -a + (k % 2 ? 0 : Math.PI); p.userData.walk(t, k % 3 !== 0); });
    cars.forEach((c, k) => { c.visible = t >= T0(16); const f = (0.2 + k * 0.18 + t * 0.006) % 1; c.position.set(115 + (k % 2 ? 1.6 : -1.6), 0.05, 60 + (f - 0.5) * 560 * (k % 2 ? -1 : 1)); c.rotation.y = k % 2 ? Math.PI / 2 : -Math.PI / 2; });

    // thermometers (S10): readings swing out of phase (day/night), never equal
    const thOn = t >= T0(10) && t < T0(11); thermoTop.visible = thermoBot.visible = thOn;
    if (thOn) { const s = prog(t, T0(10), 0.6); thermoTop.userData.set(s * (0.62 + 0.28 * Math.sin((t - T0(10)) * 2.2))); thermoBot.userData.set(s * (0.38 - 0.24 * Math.sin((t - T0(10)) * 2.2))); thermoTop.scale.setScalar(Math.max(0.01, 1.8 * pk(t, T0(10)))); thermoBot.scale.setScalar(Math.max(0.01, 1.8 * pk(t, T0(10) + 0.2))); }
    // wind streaks across the rim (S9)
    const wOn = t >= T0(9) && t < T0(10); windM.visible = wOn;
    if (wOn) { for (let i = 0; i < 40; i++) { const [zx, yy, ph] = WN[i]; const c = ((t - T0(9)) * 0.45 + ph) % 1; dm.position.set(lerp(-110, 110, c), 2 + yy * 10, zx * 70); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); windM.setMatrixAt(i, dm.matrix); } windM.instanceMatrix.needsUpdate = true; }
    // rain around the camera
    rain.visible = rainy;
    if (rainy) { const c = camera.position, look = V3(); camera.getWorldDirection(look); const cx = c.x + look.x * 10, cy = c.y, cz = c.z + look.z * 10;
      for (let i = 0; i < NRn; i++) { const [rx, ry, rz] = RN[i]; const y = cy + 12 - (((ry * 24 + t * 22) % 24)); let px = cx + rx * 16, pz = cz + rz * 16; const dx = px - c.x, dz = pz - c.z, dd = Math.hypot(dx, dz); if (dd < 4) { px = c.x + dx / dd * 4; pz = c.z + dz / dd * 4; } dm.position.set(px, y, pz); dm.rotation.set(0, 0, 0.12); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
      rain.instanceMatrix.needsUpdate = true; }
    // pond rises in S13
    const pOn = t >= T0(13) && t < T0(14); pond.visible = pOn; pond.position.y = FLOOR + 0.05 + 2.2 * prog(t, T0(13) + 0.2, D(13) - 0.2, ease.inOut);
    ripples.forEach((m, k) => { m.visible = pOn; if (!pOn) return; const c = ((t * 0.9 + k * 0.137) % 1); const a = k * 2.4, rr = 3 + (k * 5.3) % 15; m.position.set(Math.cos(a) * rr, pond.position.y + 0.03, Math.sin(a) * rr); m.scale.setScalar(0.3 + c * 2.2); m.material.opacity = 0.7 * (1 - c); });
    // channels flow (S15 on)
    const chOn = t >= T0(15);
    chans.forEach((m, L) => { m.visible = chOn && t >= T0(15) + 0.1 + L * 0.08; m.material.map.offset.x = -t * 0.8; });
    casc.forEach(m => { const { L, k } = m.userData; m.visible = chOn && t >= T0(15) + 0.4 + L * 0.08; if (!m.visible) return; const c = ((t * 1.3 + k / 6) % 1); const R = B1.Rw(L) - 0.45 - c * 0.6, a = A_ST + 0.2 + 0.14 * 12 / B1.Rw(L); m.position.copy(polar(R, a, B1.yL(L - 1) + 0.1 - c * c * (B1.DY - 0.1))); });
    // diorama (S14)
    dio.visible = t >= T0(14) && t < T0(15);
    if (dio.visible) { const f = prog(t, T0(14) + 0.3, D(14) - 0.6, ease.inOut); const h = Math.max(0.02, 1.4 * (1 - f)); dWater.scale.y = h; dWater.position.y = DTOP + h / 2;
      dDrops.forEach((m, k) => { const { x, ph, w } = m.userData; const c = ((t - T0(14)) * 0.32 + ph) % 1; m.position.set(x + Math.sin(c * 12 + w) * 0.35, DTOP - c * (DTOP - 1.2), DD / 2 + 0.08); m.visible = (t - T0(14)) * 0.32 + ph > 0.2 || ph > 0.3; });
      dArrows.forEach((g, k) => { const c = ((t * 0.6 + k * 0.33) % 1); g.position.y = DTOP - 1 - c * 8; g.visible = t > gravT - 0.6; }); }

    // Gus: S12 down the flying stairs; S17 on the rim facing the camera
    let gOn = false;
    if (t >= T0(12) && t < T0(13)) {
      gOn = true; gus.scale.setScalar(0.7);
      const { p, dir: d } = gusAt(t); gus.position.copy(p); gus.rotation.set(0, Math.atan2(-d.z, d.x), 0);
      gus.userData.flap(t, ((t - G0) / GDT) % 1 > 0.2 && ((t - G0) / GDT) % 1 < 0.7);
      const hk = prog(t, hatT - 0.5, 0.45, ease.in); hat.visible = t >= hatT - 0.5; hat.position.copy(HAT_REST).add(V3(0, (1 - hk) * 5, 0)); hat.rotation.set(0, 0, (1 - hk) * 1.5 + (hk >= 1 ? 0.12 * Math.sin((t - hatT) * 14) * Math.max(0, 1 - (t - hatT)) : 0));
    }
    if (t >= T0(17)) {
      gOn = true; gus.scale.setScalar(0.55);
      const k = prog(t, T0(17), 0.6, ease.out);
      gus.position.set(GP.x, GP.y + (1 - k) * 0.8, GP.z);
      const cp = endCam(t).pos, yaw = Math.atan2(-(cp[2] - GP.z), cp[0] - GP.x);
      gus.rotation.set(0, yaw + 0.55 + Math.sin(t * 2.1) * 0.08, 0.06 * Math.sin(t * 5.5)); if (k >= 1) gus.position.y += Math.max(0, Math.sin(t * 5.5)) * 0.12;
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gWings.forEach(w => (w.rotation.x = 1.25 * w.userData.side));
      hat.visible = true; hat.position.copy(HAT_REST); hat.rotation.set(0, 0, 0.05);
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TOP = 1.1, T2 = TOP - 0.42;
    shown(Lb.sv, t, svT, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.peaks, t, pkT - 0.2, T0(1), 0, T2, 0.08, cam);
    shown(Lb.alt, t, altT - 0.2, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.one, t, oneT - 0.3, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.bowl, t, bowlT - 0.2, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.d30, t, d30T - 0.1, T0(4), 0, T2, 0.1, cam);
    shown(Lb.slump, t, slumpT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.ret, t, retT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.fill, t, fillT - 0.3, T0(6), 0, T2, 0.09, cam);
    { let n = 0; for (let L = 1; L <= 12; L++) if (t >= ringT(L) + 0.3) n = L; const v = t >= T0(6) && t < T0(7) && n >= 1; rings.forEach((o, i) => { if (v && i === n - 1) screenPlace(o, cam, 0, TOP, fit(o, 0.1), n === 12 ? pk(t, ringT(12) + 0.3) : 1); else o.visible = false; }); }
    if (t >= ladT - 0.3 && t < flyT) { const hd = V3(); climber.updateMatrixWorld(); climber.localToWorld(hd.set(0, 2.0, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.ladder, cam, clamp(hx * ASP + 0.04, -0.75, 0.2), clamp(hy * 1.78 + 0.15, 0.25, 1.2), fit(B.ladder, 0.11), pk(t, ladT - 0.3)); } else B.ladder.visible = false;
    shown(Lb.fly, t, flyT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.micro, t, sunT - 0.3, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.micro2, t, windT - 0.2, T0(10), 0, T2, 0.08, cam);
    shown(Lb.tb, t, topT - 0.1, T0(11), 0, TOP, 0.09, cam);
    shown(Lb.t15, t, t15T - 0.1, T0(11), 0, T2, 0.1, cam);
    shown(Lb.theory, t, thT - 0.2, T0(12), 0, TOP, 0.09, cam);
    shown(Lb.lab2, t, labT - 0.2, T0(12), 0, T2, 0.1, cam);
    if (t >= bothT - 0.15 && t < T0(13)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.7, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.both, cam, clamp(hx * ASP + 0.05, -0.8, 0.1), clamp(hy * 1.78 + 0.2, 0.35, 1.2), fit(B.both, 0.11), pk(t, bothT - 0.15)); } else B.both.visible = false;
    shown(Lb.tub, t, tubT - 0.6, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.drain, t, T0(14) + 0.4, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.drain2, t, gravT - 0.2, T0(15), 0, T2, 0.085, cam);
    shown(Lb.chan, t, chanT - 0.3, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.title, t, T0(16) + 0.3, T0(17), 0, 1.3, 0.12, cam);
    shown(Lb.sub, t, T0(16) + 0.8, T0(17), 0, 0.92, 0.06, cam);
    shown(Lb.sub2, t, T0(16) + 1.3, T0(17), 0, 0.66, 0.05, cam);
    if (t >= T0(17) + 0.6) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.3, 0));
      let [hx, hy] = toScreen(hd, cam); hx *= ASP;
      screenPlace(B.next, cam, clamp(hx + 0.1, -0.8, 0.5), Math.min(hy * 1.78 - 0.05, -0.42), 0.085, pk(t, T0(17) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  // S0 hook: low fast run down a maize aisle, farmers hoeing either side, snowy peaks ahead
  dir.follow(0, (t, u) => { const z = lerp(306, 214, u); return { pos: [-37.6 + Math.sin(t * 1.7) * 0.25, 1.7 + Math.sin(t * 2.4) * 0.15, z], look: [-37.6 + Math.sin(t * 1.7 + 0.6) * 0.6, 1.5, z - 14] }; });
  // S1+S2 over field B as it pops up, then low along the rows
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(52, 40, k), lerp(7, 3.0, k), lerp(246, 228, k)], look: [lerp(36, 30, k), lerp(0, 0.8, k), lerp(222, 200, k)] }; });
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(12, 52, k), 2.2, 196 + Math.sin(t) * 0.3], look: [lerp(18, 58, k), 0.6, 186] }; });
  // S3 toward the rim, over it and down into the hollow
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(10, 6, k), lerp(14, -8, k), lerp(118, 34, k)], look: [lerp(4, 0, k), lerp(-10, -26, k), lerp(40, 0, k)] }; });
  // S4 inside the hollow in rain, the slope slumps
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u), a = slumpA + lerp(-0.9, -0.6, k); return { pos: [Math.cos(a) * 30, lerp(-18, -21, k), Math.sin(a) * 30], look: [Math.cos(slumpA) * 42, lerp(-14, -22, k), Math.sin(slumpA) * 42] }; });
  // S5 close on the upper wall as rings 1-3 rise
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u), a = A_ST + Math.PI + lerp(0.25, -0.1, k); const R = lerp(59, 57, k); return { pos: [Math.cos(a) * R, lerp(-1.0, -3.6, k), Math.sin(a) * R], look: [Math.cos(a + 0.45) * 68, lerp(-2.2, -5.2, k), Math.sin(a + 0.45) * 68] }; });
  // S6 high over the bowl, descending in a spiral as rings fill to the bottom
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u), a = lerp(1.9, 2.6, k); return { pos: [Math.cos(a) * lerp(70, 48, k), lerp(52, 16, k), Math.sin(a) * lerp(70, 48, k)], look: [0, lerp(-26, -24, k), 0] }; });
  // S7+S8 low on tread 3 behind the climber, then rising with him past the flying stairs
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); const R = B1.Rw(3); const c0 = polar(R - 4.6, A_ST - lerp(2.6, 0.6, k) / R, B1.yL(3) + lerp(1.5, 3.2, k)); const lk = polar(R, A_ST + 0.6 / R, B1.yL(3) + lerp(1.2, 2.3, k)); return { pos: c0.toArray(), look: lk.toArray() }; });
  // S9 high over the bowl as the sun sweeps and wind streaks cross
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, 1.5, k); return { pos: [Math.cos(a) * 92, lerp(62, 54, k), Math.sin(a) * 92], look: [0, -20, 0] }; });
  // S10 vertical: from the rim thermometer down the rings to the floor thermometer
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(u); const R = lerp(B1.R0 + 14, 32, k), y = lerp(8, FLOOR + 11, k); const a = thA + 0.18; const lr = lerp(B1.R0 + 3, 8, clamp(k * 1.1)); return { pos: polar(R, a, y).toArray(), look: polar(lr, thA, lerp(5, FLOOR + 6, clamp(k * 1.1))).toArray() }; });
  // S11 low orbit inside the bowl as crops pop ring by ring
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(0.4, 1.0, k); return { pos: [Math.cos(a) * 34, lerp(-17, -14, k), Math.sin(a) * 34], look: [Math.cos(a + 2.4) * 40, -14, Math.sin(a + 2.4) * 40] }; });
  // S12 side view tracking Gus down the stairs
  dir.follow(T0(12), (t, u) => { const { p } = gusAt(t); const out = polar(1, A_ST, 0).multiplyScalar(-1); const tan = V3(-Math.sin(A_ST), 0, Math.cos(A_ST)); const c = p.clone().addScaledVector(out, 5.2).addScaledVector(tan, 1.4).add(V3(0, 1.4, 0)); return { pos: c.toArray(), look: p.clone().add(V3(0, 0.7, 0)).toArray() }; });
  // S13 storm: looking down at the floor as the pond rises
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u), a = lerp(2.3, 2.7, k); return { pos: [Math.cos(a) * 30, lerp(-12, -18, k), Math.sin(a) * 30], look: [0, FLOOR + 1, 0] }; });
  // S14 drainage cutaway diorama
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [DP.x + lerp(-12, 6, k), lerp(13, 10, k), DP.z + lerp(33, 29, k)], look: [DP.x + lerp(-2, 1, k), 6.5, DP.z] }; });
  // S15 skim along a water channel on a ring
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u), L = 5, R = B1.Rw(L) - 2.6, a = A_ST + 0.2 + lerp(0.6, 0.12, k); return { pos: polar(R, a, B1.yL(L) + lerp(2.4, 3.6, k)).toArray(), look: polar(B1.Rw(L) - 0.8, a - 0.25, B1.yL(L) + 0.6).toArray() }; });
  // S16 golden reveal: rising orbit over all three bowls
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(1.15, 1.65, k), r = lerp(112, 128, k); return { pos: [Math.cos(a) * r, lerp(48, 82, k), Math.sin(a) * r], look: [0, -16, -12] }; });
  // S17 Gus on the rim facing camera; camera tracks alongside at constant distance
  dir.follow(T0(17), (t, u) => endCam(t));
  function endCam(t) {
    const u = clamp((t - T0(17)) / 6);
    const G = GP.clone();
    const out = polar(1, GA, 0), tan = V3(-Math.sin(GA), 0, Math.cos(GA));
    const s = lerp(-0.8, 0.5, u), d = 3.65;
    const fw = out.clone().multiplyScalar(Math.cos(s)).addScaledVector(tan, Math.sin(s)).normalize();
    const pos = G.clone().addScaledVector(fw, d).add(V3(0, 1.6, 0));
    return { pos: pos.toArray(), look: G.clone().add(V3(0, 1.38, 0)).addScaledVector(fw, -0.6).toArray() };
  }

  const punchT = [pkT, altT, oneT, d30T, slumpT, retT, r12T, flyT, t15T, labT, tubT, gravT, chanT, T0(16) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [svT, pkT, altT, oneT, bowlT, d30T, slumpT, retT, fillT, r12T, ladT, flyT, sunT, windT, topT, t15T, thT, labT, hatT, bothT, tubT, T0(14) + 0.4, gravT, chanT, T0(16) + 0.3, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let L = 1; L <= 12; L++) sfx.push({ t: ringT(L) + 0.3, type: 'thud' });
  sfx.push({ t: slumpT + 0.8, type: 'thud' }, { t: hatT, type: 'ding' }, { t: r12T, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

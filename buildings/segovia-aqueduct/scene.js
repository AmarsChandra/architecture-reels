// Aqueduct of Segovia: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { PITCH, ARC_X0, ARC_X1, CH_BOT, WATER_Y, YTOP, COR_Y, ROUTE_X0, ROUTE_X1, Gx, G, routeZ, Inst, unitBox, prismGeo,
  spandrelGeo, stdMat, terrain, house, flowTexture, swirlTexture, hud, makeDirector } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const dir = makeDirector(anim, camera);

  // ---------------- key places ----------------
  const TANK = { x: -680, z: 0 }; TANK.y = Gx(TANK.x);
  const DEMO = { x: -850 }; DEMO.z = routeZ(DEMO.x) + 13;
  const SURV_X = -790;
  const PIER = { x: 25, z: 44 };                    // construction demo
  const FOUNT = { x: 302, z: 0, y: 27 };
  // pier centres + opening types
  const NOP = Math.floor((ARC_X1 - ARC_X0) / PITCH);
  const ops = [];
  for (let j = 0; j < NOP; j++) {
    const xc = ARC_X0 + (j + 0.5) * PITCH, g = Gx(xc);
    ops.push({ j, xc, g, type: g > 23.8 ? 'wall' : g <= 12 ? 'double' : 'single' });
  }
  const nArches = ops.filter(o => o.type !== 'wall').length;
  const roadOps = ops.filter(o => o.type === 'double').sort((a, b) => Math.abs(a.xc - 0) - Math.abs(b.xc - 0)).slice(0, 2).sort((a, b) => a.xc - b.xc);
  const ROADX = (roadOps[0].xc + roadOps[1].xc) / 2;

  // ---------------- camera corridors (kept free of trees / houses) ----------------
  const corridors = [];   // [x0,z0,x1,z1,r]
  const corr = (a, b, r) => corridors.push([a[0], a[2], b[0], b[2], r]);
  const inCorr = (x, z, pad = 0) => corridors.some(([x0, z0, x1, z1, r]) => {
    const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1, k = clamp(((x - x0) * dx + (z - z0) * dz) / L2);
    return Math.hypot(x - (x0 + dx * k), z - (z0 + dz * k)) < r + pad;
  });

  // ---------------- world ----------------
  const cA = new THREE.Color(), cB = new THREE.Color();
  const rC = rng(91), FIELDS = [0xb7ad74, 0x9fb064, 0xc4a86a, 0x8fa95e, 0xa99b62, 0xd0bc80, 0x7f9c55];
  terrain(scene, -1500, 640, -520, 520, 5, (x, z, c) => {
    const g = G(x, z), n = Math.sin(x * 0.21) * Math.sin(z * 0.19) * 0.5 + 0.5;
    if (x > -72 && x < 46 && Math.abs(z) < 72) { c.set(Math.abs(x - ROADX) < 4 ? 0x77726c : 0xcbbda4); }
    else if (x > 138) c.set(0xcfc0a2);
    else if (x < -700) { const h = Math.abs(Math.sin(Math.floor(x / 30) * 12.9898 + Math.floor(z / 30) * 78.233) * 43758.5453) % 1; cA.set(h < 0.5 ? 0x8a9a5e : h < 0.8 ? 0x7c8f52 : 0xa39a6c); cB.set(0xa49a84); c.copy(cA).lerp(cB, clamp((g - 40) / 30) * 0.8 + n * 0.2); }
    else { const h = Math.abs(Math.sin(Math.floor(x / 38) * 12.9898 + Math.floor(z / 27) * 78.233) * 43758.5453) % 1; c.set(FIELDS[Math.floor(h * FIELDS.length)]); cB.set(0x8fa95e); c.lerp(cB, n * 0.35); }
    c.multiplyScalar(0.92 + rC() * 0.14);
  });
  // mountains (Sierra de Guadarrama side)
  const rM = rng(12);
  for (let n = 0; n < 16; n++) {
    const x = -1560 - rM() * 380, z = -650 + n * 85 + rM() * 40, h = 160 + rM() * 230, r = 160 + rM() * 140;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), stdMat(0x8d8f86, { flat: true })); m.position.set(x, h / 2 + 30, z); scene.add(m);
    const s = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, h * 0.28, 7), stdMat(0xf4f5f2, { flat: true })); s.position.set(x, 30 + h * 0.86 + 0.5, z); scene.add(s);
  }

  // ---------------- shot keyframes needed for corridors ----------------
  const tipX = t => lerp(ROUTE_X0, ROUTE_X1, prog(t, T0(1), D(1) * 0.92, ease.linear));
  const routeP = x => V3(x, Gx(x), routeZ(x));
  const S1cam = x => { const p = routeP(x); const cx = p.x - 15, cz = p.z + 8; return [cx, Math.max(G(cx, cz) + 4.5, p.y + 5.5), cz]; };
  for (let x = ROUTE_X0 - 30; x < ROUTE_X1; x += 20) corr(S1cam(x), S1cam(x + 20), 6);
  for (let x = -1105; x < -1025; x += 10) corr([x, 0, routeZ(x) + 3], [x + 10, 0, routeZ(x + 10) + 3], 4);
  const S0a = [158, 30.3, 0.3], S0b = [280, 30.6, 1.5]; corr(S0a, S0b, 5.5);
  const S7a = [-705, 33, 10], S7b = [-330, 26.5, 34]; corr(S7a, S7b, 7);
  const S8a = [-42, 3, 46], S8b = [-30, 26, 40]; corr(S8a, S8b, 6);
  const S12a = [72, 16, 28], S12b = [-300, 25, 32]; corr(S12a, S12b, 12);
  corr([-35, 0, -48], [-12, 0, -18], 5); corr([38, 0, 7.5], [-45, 0, 7.5], 4);
  corr([-170, 0, 160], [20, 0, 8], 14);
  corr([DEMO.x - 24, 0, DEMO.z + 8], [DEMO.x + 18, 0, DEMO.z + 6.5], 5);
  for (let x = SURV_X - 34; x < SURV_X + 40; x += 10) corr([x, 0, routeZ(x) - 8], [x + 10, 0, routeZ(x + 10) - 8], 4);

  // ---------------- houses ----------------
  const L = { walls: [], roofs: [], wins: [], boxes: [] };
  const rH = rng(33);
  const okHouse = (x, z, w, d) => {
    const pts = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x, z]];
    if (pts.some(([a, b]) => inCorr(a, b, 2))) return false;
    if (x > -75 && x < 50 && Math.abs(z) < 78) return false;                       // plaza
    if (x > -660 && x < 160 && Math.abs(z) < 22) return false;                      // along the arcade
    if (Math.hypot(x - PIER.x, z - PIER.z) < 25) return false;
    if (Math.hypot(x - TANK.x, z - TANK.z) < 30) return false;
    return true;
  };
  // hook street in the hilltop town (along x at z = 0), then a grid behind it
  for (const side of [-1, 1]) for (let x = 154; x < 286;) {
    const w = 7 + rH() * 5, d = 8 + rH() * 4, h = 6 + Math.floor(rH() * 3) * 3;
    house(L, rH, x + w / 2, 27, side * (6.2 + d / 2), w, d, h); x += w + 0.4;
  }
  for (let x = 152; x < 470; x += 15) for (let z = -260; z < 260; z += 15) {
    if (Math.abs(z) < 24 && x < 290) continue;
    if (Math.hypot(x - FOUNT.x, z - FOUNT.z) < 26) continue;
    const w = 8 + rH() * 4, d = 8 + rH() * 4, h = 6 + Math.floor(rH() * 3) * 3;
    if (rH() < 0.12) continue;
    if (okHouse(x, z, w, d)) house(L, rH, x, 27, z, w, d, h);
  }
  // village on the far valley floor (under the S7 flight)
  for (let n = 0; n < 700; n++) {
    const x = -630 + rH() * 330, z = 23 + rH() * 70, w = 6 + rH() * 4, d = 6 + rH() * 4, h = 4 + Math.floor(rH() * 3) * 3;
    if (!okHouse(x, z, w, d)) continue;
    if (L.boxes.some(b => x + w / 2 > b[0] && x - w / 2 < b[2] && z + d / 2 > b[1] && z - d / 2 < b[3])) continue;
    house(L, rH, x, Math.min(G(x - w / 2, z), G(x + w / 2, z), G(x, z - d / 2), G(x, z + d / 2)), z, w, d, h);
  }
  // valley + far slope houses
  for (let n = 0; n < 1600; n++) {
    const x = -640 + rH() * 780, z = (rH() < 0.5 ? -1 : 1) * (24 + Math.pow(rH(), 1.8) * 260);
    const w = 7 + rH() * 5, d = 7 + rH() * 5, h = 5 + Math.floor(rH() * 3) * 3;
    if (x > -260 && Math.abs(z) < 60 && rH() < 0.5) continue;
    if (x > 120 && x < 152) continue;
    if (!okHouse(x, z, w, d)) continue;
    if (L.boxes.some(b => x + w / 2 > b[0] && x - w / 2 < b[2] && z + d / 2 > b[1] && z - d / 2 < b[3])) continue;
    const y = Math.min(G(x - w / 2, z), G(x + w / 2, z), G(x, z - d / 2), G(x, z + d / 2));
    house(L, rH, x, y, z, w, d, h);
  }
  const wallMat = stdMat(0xffffff), roofMat = stdMat(0xffffff, { flat: true }), winMat = stdMat(0xffffff, { roughness: 0.5 });
  const houses = [new Inst(scene, unitBox(), wallMat, L.walls), new Inst(scene, prismGeo(), roofMat, L.roofs), new Inst(scene, unitBox(), winMat, L.wins, { cast: false })];

  // ---------------- trees, bushes, rocks ----------------
  const rT = rng(7), trees = [], trunks = [], bush = [], rocks = [];
  const okTree = (x, z) => !inCorr(x, z, 3) && !(x > -665 && x < 160 && Math.abs(z) < 16) && !(x > -80 && x < 55 && Math.abs(z) < 85) && !(x > 135)
    && !L.boxes.some(b => x > b[0] - 1 && x < b[2] + 1 && z > b[1] - 1 && z < b[3] + 1)
    && !(x < -640 && Math.abs(z - routeZ(x)) < 6) && Math.hypot(x - TANK.x, z - TANK.z) > 26 && Math.hypot(x - DEMO.x, z - DEMO.z) > 16;
  for (let n = 0; n < 5200 && trees.length < 2600; n++) {
    const x = -1480 + rT() * 1600, z = -480 + rT() * 960;
    if (x > -640 && rT() < 0.55) continue;
    if (!okTree(x, z)) continue;
    const y = G(x, z), h = 5 + rT() * 6, r = 1.4 + rT() * 1.3;
    trees.push({ p: [x, y + 1.2 + h / 2, z], s: [r * 2, h, r * 2], c: [0x4f7a3e, 0x5e8a46, 0x3f6b37, 0x6b9450][Math.floor(rT() * 4)] });
    trunks.push({ p: [x, y + 0.6, z], s: [0.5, 1.6, 0.5], c: 0x7a5a3e });
  }
  for (let n = 0; n < 9000; n++) {
    const x = -1480 + rT() * 1610, z = -480 + rT() * 960;
    if (x > -80 && x < 55 && Math.abs(z) < 85) continue;
    if (x > 135 || (x > -665 && x < 160 && Math.abs(z) < 5) || (x < -640 && Math.abs(z - routeZ(x)) < 3.6)) continue;
    if (Math.hypot(x - TANK.x, z - TANK.z) < 9 || Math.hypot(x - DEMO.x, z - DEMO.z) < 13 || inCorr(x, z, -3)) continue;
    if (L.boxes.some(b => x > b[0] - 1 && x < b[2] + 1 && z > b[1] - 1 && z < b[3] + 1)) continue;
    const y = G(x, z), s = 0.6 + rT() * 1.4;
    if (rT() < 0.5) bush.push({ p: [x, y + s * 0.4, z], s: [s * 1.6, s, s * 1.6], c: [0x6f8f45, 0x86a052, 0x5c7d3c][Math.floor(rT() * 3)] });
    else rocks.push({ p: [x, y + s * 0.2, z], s: [s * 1.4, s * 0.9, s * 1.2], r: rT() * 3, c: [0x9a948a, 0x88837a, 0xaaa395][Math.floor(rT() * 3)] });
  }
  // orchards on the far valley floor (detail under the S7 flight and the S12 race)
  for (let x = -628; x < -280; x += 6.5) for (let z = 7; z < 70; z += 6.5) {
    const jx = x + (rT() - 0.5) * 2, jz = z + (rT() - 0.5) * 2;
    if (rT() < 0.2 || inCorr(jx, jz, -3) || Math.hypot(jx - TANK.x, jz - TANK.z) < 14) continue;
    if (L.boxes.some(b => jx > b[0] - 1.5 && jx < b[2] + 1.5 && jz > b[1] - 1.5 && jz < b[3] + 1.5)) continue;
    const y = G(jx, jz), s = 2.2 + rT() * 0.9;
    bush.push({ p: [jx, y + 1.3 + s * 0.4, jz], s: [s * 1.3, s * 0.85, s * 1.3], c: [0x7d9550, 0x6f8a47, 0x8aa05a][Math.floor(rT() * 3)] });
    trunks.push({ p: [jx, y + 0.7, jz], s: [0.35, 1.4, 0.35], c: 0x7a5a3e });
  }
  const coneG = new THREE.ConeGeometry(0.5, 1, 7);
  new Inst(scene, coneG, stdMat(0xffffff, { flat: true }), trees);
  new Inst(scene, new THREE.CylinderGeometry(0.5, 0.5, 1, 6), stdMat(0xffffff), trunks);
  new Inst(scene, new THREE.IcosahedronGeometry(0.5, 0), stdMat(0xffffff, { flat: true }), bush);
  new Inst(scene, new THREE.IcosahedronGeometry(0.5, 0), stdMat(0xffffff, { flat: true }), rocks);

  // ---------------- water materials ----------------
  const flowTex = flowTexture(); flowTex.repeat.set(1, 1);
  const waterMat = stdMat(0xffffff, { map: flowTex, roughness: 0.3 });
  const demoTex = flowTexture(); const demoWaterMat = stdMat(0xffffff, { map: demoTex, roughness: 0.3 });
  const speedAt = t => (t >= T0(3) + 0.4 && t < T0(4) + 0.3 ? lerp(1.4, 0.04, prog(t, T0(3) + 0.4, 1.6)) : t >= T0(16) && t < T0(17) ? 2.4 : 1.4);
  const flowOff = t => { let o = 0; for (let x = 0; x < t; x += 1 / 30) o += speedAt(x) / 30; return o; };
  const granite = [0xa59d90, 0x978f83, 0xb0a899, 0x8d867b, 0x9f978a, 0xaba395];
  const rG = rng(167);
  const gcol = () => granite[Math.floor(rG() * granite.length)];

  // ---------------- the ground channel from the mountains ----------------
  const RC = { base: [], wall: [], water: [] };
  for (let x = ROUTE_X0; x < ROUTE_X1; x += 3) {
    if (x > TANK.x - 6 && x < TANK.x + 4) continue;
    const xm = x + 1.5, z = routeZ(xm), dz = (routeZ(xm + 0.5) - routeZ(xm - 0.5)), ry = Math.atan2(-dz, 1);
    const gy = Gx(xm), nx = -Math.sin(ry), nz = -Math.cos(ry);         // perpendicular (local +z)
    const slope = Math.atan2(Gx(xm + 0.5) - Gx(xm - 0.5), 1);
    RC.base.push({ p: [xm, gy - 0.2, z], s: [3.05, 1.4, 2.5], r: ry, rz: slope, c: gcol(), x: xm });
    for (const s of [-1, 1]) for (const a of [-0.75, 0.75]) RC.wall.push({ p: [xm + a * Math.cos(ry), gy + 0.78, z - a * Math.sin(ry) + 0], s: [1.45, 0.56, 0.42], r: ry, rz: slope, c: gcol(), x: xm, off: s });
    RC.water.push({ p: [xm, gy + 0.62, z], s: [3.05, 0.1, 1.55], r: ry, rz: slope, x: xm });
  }
  RC.wall.forEach(o => { const ry = o.r; o.p[0] += -Math.sin(ry) * 0 + Math.sin(ry) * o.off * 1.0; o.p[2] += Math.cos(ry) * o.off * 1.0; });
  const rcBase = new Inst(scene, unitBox(), stdMat(0xffffff), RC.base), rcWall = new Inst(scene, unitBox(), stdMat(0xffffff), RC.wall),
    rcWater = new Inst(scene, unitBox(), waterMat, RC.water, { cast: false });
  // spring pool at the source
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.4, 20), stdMat(0x4f9fd0, { roughness: 0.3 })); pool.position.set(ROUTE_X0 - 6, Gx(ROUTE_X0) + 0.2, routeZ(ROUTE_X0)); scene.add(pool);
  for (let n = 0; n < 12; n++) { const a = n / 12 * Math.PI * 2; kit.box(scene, [2, 1.2 + (n % 3) * 0.4, 2], 0x8d877d, [pool.position.x + Math.cos(a) * 7.8, pool.position.y - 0.4, pool.position.z + Math.sin(a) * 7.8]); }
  // sand that clogs the channel (S3)
  const sandItems = [];
  for (let n = 0; n < 16; n++) { const x = -1022 + n * 1.9, z = routeZ(x); sandItems.push({ p: [x, Gx(x) + 0.55 + 0.35, z + (n % 3 - 1) * 0.3], s: [1.6 + (n % 2), 0.7 + (n % 4) * 0.12, 1.3], r: n * 0.7, c: [0xb58b56, 0xa47b48, 0xc29a62][n % 3], n }); }
  const sand = new Inst(scene, new THREE.IcosahedronGeometry(0.6, 0), stdMat(0xffffff, { flat: true }), sandItems.map(o => ({ ...o, s: [o.s[0] * 1.6, o.s[1] * 1.6, o.s[2] * 1.6] })));

  // ---------------- settling tank (S4) ----------------
  const tank = new THREE.Group(); tank.position.set(TANK.x, TANK.y, TANK.z); scene.add(tank);
  const tW = 10, tD = 8, tH = 4.2;
  for (const s of [-1, 1]) { kit.box(tank, [tW, tH + 1, 0.6], 0xa39b8e, [0, -1, s * tD / 2]); kit.box(tank, [0.6, tH + 1, tD], 0xa39b8e, [s * tW / 2, -1, 0]); }
  kit.box(tank, [1.6, 0.9, 2.2], 0xa39b8e, [-tW / 2 - 0.8, 0, 0]); kit.box(tank, [1.6, 0.9, 2.2], 0xa39b8e, [tW / 2 + 0.8, 0, 0]);
  for (let y = 0.4; y < tH; y += 0.7) for (const s of [-1, 1]) kit.box(tank, [tW + 0.1, 0.06, 0.66], 0x7f786d, [0, y, s * tD / 2]);
  kit.box(tank, [tW - 0.6, 0.3, tD - 0.6], 0x6b6358, [0, 0, 0]);
  const tankSand = kit.box(tank, [tW - 0.7, 1, tD - 0.7], 0xb58b56, [0, 0.3, 0]);
  const swirl = swirlTexture();
  const tankWater = new THREE.Mesh(new THREE.PlaneGeometry(tW - 0.6, tD - 0.6), stdMat(0xffffff, { map: swirl, transparent: true, opacity: 0.72, roughness: 0.3 }));
  tankWater.rotation.x = -Math.PI / 2; tankWater.position.y = 2.5; tank.add(tankWater);
  const tankRoof = new THREE.Group(); tank.add(tankRoof); tankRoof.position.y = tH;
  const rf = new THREE.Mesh(prismGeo(), stdMat(0xb85a3c, { flat: true })); rf.scale.set(tD + 1, 2.6, tW + 1); rf.rotation.y = Math.PI / 2; rf.position.y = 1.3; rf.castShadow = true; tankRoof.add(rf);
  const grains = []; for (let n = 0; n < 26; n++) { const m = kit.box(tank, [0.25, 0.25, 0.25], 0x9a6f3e, [0, 0, 0]); grains.push(m); }

  // ---------------- slope demo (S5) + surveyors (S6) ----------------
  const demoY = Math.max(...[-12, -6, 0, 6, 12].map(a => G(DEMO.x + a, DEMO.z))) + 3.2;
  const demo = new THREE.Group(); demo.position.set(DEMO.x, demoY, DEMO.z); scene.add(demo);
  kit.box(demo, [22, 1.0, 2.4], 0xa39b8e, [0, -0.5, 0]);
  for (const s of [-1, 1]) for (let a = -10.25; a < 11; a += 1.5) kit.box(demo, [1.42, 0.6, 0.42], granite[Math.abs(Math.round(a * 3 + s)) % 6], [a, 0.5, s * 1.0]);
  const demoWater = new THREE.Mesh(new THREE.BoxGeometry(22, 0.1, 1.55), demoWaterMat); demoWater.position.y = 0.62; demo.add(demoWater);
  demoTex.repeat.set(7, 1);
  for (const a of [-7, 7]) kit.box(scene, [0.8, demoY - G(DEMO.x + a, DEMO.z) + 1, 0.8], 0x7a5a3e, [DEMO.x + a, G(DEMO.x + a, DEMO.z) - 1, DEMO.z]);
  const spray = []; for (let n = 0; n < 18; n++) { const m = kit.box(scene, [0.35, 0.35, 0.35], 0xdff2fb, [0, 0, 0]); m.castShadow = false; m.visible = false; spray.push(m); }
  const surveyors = [];
  for (let n = 0; n < 4; n++) {
    const x = SURV_X + n * 16, z = routeZ(x) - 3.2, y = G(x, z);
    const p = kit.person(scene, [x, y, z], 1.15);
    const pole = kit.rod(scene, [x + 0.45, y, z], [x + 0.45, y + 3.4, z], 0.07, 0xd8443a);
    for (let k = 0; k < 3; k++) kit.box(scene, [0.17, 0.35, 0.17], 0xffffff, [x + 0.45, y + 0.6 + k * 1.0, z]);
    surveyors.push({ p, pole, x, z, y });
  }
  const sightMat = stdMat(0xffe14a, { emissive: 0xffc400, ei: 0.6 });
  const sight = kit.rod(scene, [SURV_X + 0.45, G(SURV_X, routeZ(SURV_X) - 3.2) + 3.1, routeZ(SURV_X) - 3.2], [SURV_X + 48.45, G(SURV_X + 48, routeZ(SURV_X + 48) - 3.2) + 3.1, routeZ(SURV_X + 48) - 3.2], 0.06, 0, { material: sightMat });
  sight.visible = false;

  // ---------------- the arcade ----------------
  const A = { course: [], vous: [], spL: [], spU: [], spS: [], cor: [], chB: [], chW: [], water: [] };
  const fracOf = (j, y) => (y - (ops[j].g - 1)) / (YTOP - (ops[j].g - 1));
  const RL = 1.35, RU = 1.4, RS = 1.3, BAND = 0.5;
  const ySL = COR_Y - BAND - RL, ySU = CH_BOT - BAND - RU, ySS = CH_BOT - BAND - RS;
  const CH = 0.62;
  function pierCourses(x, j, g, y0, y1, w0, w1, d0, d1) {
    let c = 0;
    for (let y = y0; y < y1 - 0.05; y += CH, c++) {
      const h = Math.min(CH, y1 - y), k = (y - y0) / Math.max(1, y1 - y0), w = lerp(w0, w1, k), d = lerp(d0, d1, k), ym = y + h / 2;
      const jit = (rG() - 0.5) * 0.06;
      if (c % 2 === 0) for (const s of [-1, 1]) A.course.push({ p: [x + s * w / 4 + jit, ym, 0], s: [w / 2 - 0.035, h - 0.035, d + (rG() - 0.5) * 0.05], c: gcol(), j, frac: fracOf(j, ym) });
      else A.course.push({ p: [x + jit, ym, 0], s: [w - 0.02, h - 0.035, d + (rG() - 0.5) * 0.05], c: gcol(), j, frac: fracOf(j, ym) });
    }
  }
  function voussoirs(xc, yS, R, depth, j) {
    for (let k = 0; k < 9; k++) {
      const th = Math.PI * (k + 0.5) / 9, rr = R + 0.25;
      const ym = yS + Math.sin(th) * rr;
      A.vous.push({ p: [xc + Math.cos(th) * rr, ym, 0], s: [0.5, Math.PI * rr / 9 - 0.05, depth + 0.1], rz: th, c: gcol(), j, frac: fracOf(j, ym) });
    }
  }
  for (let i = 0; i <= NOP; i++) {
    const x = ARC_X0 + i * PITCH, l = ops[i - 1], r = ops[i], jj = r ? r.j : l.j, g = Gx(x) - 1;
    const types = [l?.type, r?.type];
    if (types.every(t => !t || t === 'wall')) continue;
    if (types.includes('double')) {
      pierCourses(x, jj, g, g, COR_Y + 0.5, 2.4, 1.8, 3.0, 2.5);
      pierCourses(x, jj, g, COR_Y + 0.5, ySU, 1.7, 1.7, 2.4, 2.4);
    } else pierCourses(x, jj, g, g, ySS, 1.9, 1.9, 2.5, 2.5);
  }
  ops.forEach(o => {
    const { xc, j, type, g } = o;
    if (type === 'wall') {
      for (let y = g - 1, c = 0; y < CH_BOT - 0.05; y += CH, c++) for (const a of (c % 2 ? [-1.125, 1.125] : [-1.5, 0, 1.5]))
        A.course.push({ p: [xc + a, y + CH / 2, 0], s: [c % 2 ? 2.21 : 1.46, CH - 0.035, 2.5], c: gcol(), j, frac: fracOf(j, y + CH / 2) });
    } else if (type === 'double') {
      A.spL.push({ p: [xc, ySL + (RL + BAND) / 2, 0], s: [1, 1, 1], c: gcol(), j, frac: fracOf(j, ySL + RL) }); voussoirs(xc, ySL, RL, 2.5, j);
      A.cor.push({ p: [xc, COR_Y + 0.25, 0], s: [PITCH + 0.02, 0.5, 3.2], c: 0x9d9588, j, frac: fracOf(j, COR_Y) });
      A.spU.push({ p: [xc, ySU + (RU + BAND) / 2, 0], s: [1, 1, 1], c: gcol(), j, frac: fracOf(j, ySU + RU) }); voussoirs(xc, ySU, RU, 2.4, j);
    } else { A.spS.push({ p: [xc, ySS + (RS + BAND) / 2, 0], s: [1, 1, 1], c: gcol(), j, frac: fracOf(j, ySS + RS) }); voussoirs(xc, ySS, RS, 2.5, j); }
    A.chB.push({ p: [xc, CH_BOT + 0.45, 0], s: [PITCH + 0.01, 0.9, 2.7], c: gcol(), j, frac: 0.97 });
    for (const s of [-1, 1]) for (const a of [-1.5, 0, 1.5]) A.chW.push({ p: [xc + a, CH_BOT + 0.9 + 0.45, s * 1.0], s: [1.45, 0.9, 0.45], c: gcol(), j, frac: 0.99 });
    A.water.push({ p: [xc, WATER_Y - 0.05, 0], s: [PITCH + 0.01, 0.1, 1.55], j, frac: 1 });
  });
  // spandrels are scaled by geometry, so their s stays 1 (growth uses s[1] only to place: keep it 1 -> centre stays)
  const granMat = stdMat(0xffffff), granMatFlat = stdMat(0xffffff);
  const arc = [
    new Inst(scene, unitBox(), granMat, A.course), new Inst(scene, unitBox(), granMatFlat, A.vous),
    new Inst(scene, spandrelGeo(PITCH, RL, BAND, 2.5), granMat, A.spL), new Inst(scene, spandrelGeo(PITCH, RU, BAND, 2.4), granMat, A.spU),
    new Inst(scene, spandrelGeo(PITCH, RS, BAND, 2.5), granMat, A.spS), new Inst(scene, unitBox(), granMat, A.cor),
    new Inst(scene, unitBox(), granMat, A.chB), new Inst(scene, unitBox(), granMat, A.chW), new Inst(scene, unitBox(), waterMat, A.water, { cast: false }),
  ];
  waterMat.map.repeat.set(1, 1);
  // a small distribution tank where the channel enters the town
  kit.box(scene, [6, 3.5, 6], 0xa39b8e, [ARC_X1 + 3, 27, 0]);
  const centralLo = -95, centralHi = 100;
  const F = new Float32Array(NOP);
  const archF = (o, t) => {
    if (t < T0(11)) return 0;
    if (o.xc >= centralLo && o.xc <= centralHi) return prog(t, T0(11) + 0.1 + Math.abs(o.xc - 5) / 95 * 1.1, 1.5, ease.out);
    const dist = o.xc < centralLo ? centralLo - o.xc : o.xc - centralHi;
    return prog(t, T0(12) + 0.15 + dist / 175, 0.45, ease.out);
  };

  // ---------------- S8: the line the water must hold + 28 m dimension ----------------
  const ghost = []; const ghostMat = stdMat(0x5fb4e6, { transparent: true, opacity: 0.85, emissive: 0x2a7fb8, ei: 0.35 });
  for (let x = -262; x < 148; x += 5) { const m = kit.box(scene, [3.2, 0.7, 1.8], 0, [x, WATER_Y - 0.35, 0], { material: ghostMat }); m.castShadow = false; ghost.push(m); }
  const XD = -6, dimMat = stdMat(0xff5a3c, { emissive: 0xff3a1c, ei: 0.4 });
  const dimRod = kit.rod(scene, [XD, 0, 3.2], [XD, YTOP, 3.2], 0.22, 0, { material: dimMat });
  const ticks = [kit.box(scene, [3, 0.25, 0.25], 0, [XD, 0, 3.2], { material: dimMat }), kit.box(scene, [3, 0.25, 0.25], 0, [XD, YTOP - 0.12, 3.2], { material: dimMat })];

  // ---------------- S9-S10: one row of skinny piers ----------------
  const skinny = new THREE.Group(); scene.add(skinny);
  const skMat = stdMat(0xb0a899, { emissive: 0xff2a1a, ei: 0 });
  for (let x = -110; x <= 120; x += 7.5) { const g = Gx(x); kit.box(skinny, [0.8, CH_BOT - g + 1, 0.8], 0, [x, g - 1, 0], { material: skMat }); }
  kit.box(skinny, [235, 1.0, 1.4], 0, [5, CH_BOT, 0], { material: skMat });
  for (let x = -110; x < 120; x += 7.5) kit.box(skinny, [7.5, 0.25, 1.0], 0, [x + 3.75, CH_BOT - 2.2, 0], { material: skMat });

  // ---------------- plaza life ----------------
  const plaza = kit.crowd(scene, 46, [-60, -64, 40, 64], 0, 5).filter(p => {
    const ok = !inCorr(p.position.x, p.position.z, 1.5) && Math.abs(p.position.x - ROADX) > 4 && Math.abs(p.position.z) > 3.5 && Math.hypot(p.position.x - PIER.x, p.position.z - PIER.z) > 9;
    if (!ok) p.visible = false; p.userData.off = !ok; return ok;
  });
  const cars = [];
  for (let n = 0; n < 8; n++) {
    const lane = n % 2, c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], lane ? -Math.PI / 2 : Math.PI / 2);
    cars.push({ c, lane, z0: n * 26 });
  }

  // ---------------- construction demo (S14-S15) ----------------
  const site = new THREE.Group(); site.position.set(PIER.x, 0, PIER.z); scene.add(site);
  const blocks = [];
  for (let c = 0; c < 8; c++) for (let n = 0; n < 4; n++) {
    const along = c % 2 === 0, a = (n % 2) - 0.5, b = Math.floor(n / 2) - 0.5;
    const m = kit.box(site, along ? [1.2, 0.58, 1.45] : [2.4, 0.58, 0.72], gcol(), [along ? a * 1.24 : 0, c * 0.6, along ? 0 : (n - 1.5) * 0.74]);
    if (!along && n > 3) m.visible = false;
    blocks.push({ m, c, n, y0: c * 0.6 });
  }
  const liftBlock = new THREE.Group(); site.add(liftBlock);
  kit.box(liftBlock, [1.6, 0.6, 1.0], 0xa8a092, [0, -0.3, 0]);
  const holeMat = stdMat(0x2a2420, { emissive: 0xff3a1c, ei: 0 });
  for (const s of [-1, 1]) kit.box(liftBlock, [0.06, 0.18, 0.18], 0, [s * 0.81, -0.09, 0], { material: holeMat });
  const tongs = [kit.rod(site, [0, 0, 0], [0, 1, 0], 0.06, 0x3b3b3b), kit.rod(site, [0, 0, 0], [0, 1, 0], 0.06, 0x3b3b3b)];
  const rope = kit.rod(site, [0, 0, 0], [0, 1, 0], 0.04, 0xd9c79a);
  const APEX = [0, 11.5, 3.2];
  for (const s of [-1, 1]) kit.rod(site, [s * 3.4, 0, 9], APEX, 0.22, 0x8a6a4a, { shadow: true });
  kit.rod(site, [0, 0, 16], APEX, 0.04, 0xd9c79a);
  const workers = [kit.person(site, [3.5, 0, -4]), kit.person(site, [3.2, 0, -2]), kit.person(site, [2.5, 0, 6]), kit.person(site, [-2.4, 0, 5.5])];
  const rodSet = (m, a, b) => { const A = V3(...a), B = V3(...b); m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize()); m.userData.len = A.distanceTo(B); m.scale.y = Math.max(1e-3, A.distanceTo(B)); };

  // ---------------- hook: dry town ----------------
  const fount = new THREE.Group(); fount.position.set(FOUNT.x, FOUNT.y, FOUNT.z); scene.add(fount);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 1.0, 20), stdMat(0xa39b8e)); basin.position.y = 0.5; basin.castShadow = basin.receiveShadow = true; fount.add(basin);
  const dry = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.1, 20), stdMat(0x8f7a5c)); dry.position.y = 1.0; fount.add(dry);
  kit.box(fount, [0.9, 2.6, 0.9], 0x9a9284, [0, 0, 0]);
  const fountWater = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.1, 20), stdMat(0x4f9fd0, { roughness: 0.3 })); fountWater.position.y = 0.92; fount.add(fountWater);
  const jugMat = stdMat(0xb8643e);
  const withJug = p => { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.45, 8), jugMat); j.position.set(0.32, 0.85, 0); j.castShadow = true; p.add(j); return p; };
  const fountCrowd = [];
  for (let n = 0; n < 14; n++) { const a = n / 14 * Math.PI * 2 + 0.2, r = 5.4 + (n % 3) * 0.9; fountCrowd.push(withJug(kit.person(scene, [FOUNT.x + Math.cos(a) * r, 27, FOUNT.z + Math.sin(a) * r]))); }
  const walkers = [];
  for (let n = 0; n < 26; n++) walkers.push({ p: withJug(kit.person(scene, [0, 27, 0])), side: n % 2 ? 1 : -1, x0: 160 + (n * 41) % 125, v: (n % 3 ? 1.3 : -1.1) });
  const noWater = kit.bubble(scene, 'No water?', [FOUNT.x - 5.4, 32.2, FOUNT.z + 0.6], 2.2);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const GUS_X0 = -48, GUS_X1 = 18, GUS_TOP = V3(40, YTOP, 0);
  const gusX = t => lerp(GUS_X0, GUS_X1, clamp((t - T0(16) - 1.0) / (D(16) - 0.9)));
  const freeRide = kit.bubble(scene, 'Free ride!', [0, 0, 0], 1.25);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.1);

  // ---------------- labels (screen-anchored ones use hud) ----------------
  const H = (text, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], 1, { color }); s.visible = false; return s; };
  const L15 = H('15 KM'), LSAND = H('SAND!', '#ffcf6b'), LTANK = H('SETTLING TANK'), LFLAT = H('TOO FLAT', '#ff8a6b'), LSTEEP = H('TOO STEEP', '#ff8a6b'),
    LDROP = H('1 M DROP PER 100 M'), L28 = H('28 M'), LTHIN = H('TOO THIN!', '#ff7a5c'), L160 = H('160+ ARCHES'), LNOMORT = H('NO MORTAR'),
    L20K = H('20,000 BLOCKS'), LTONG = H('TONG HOLES'), LCENT = H('1ST–2ND CENTURY AD'), LSTILL = H('STILL STANDING'),
    TITLE = H('AQUEDUCT OF SEGOVIA'), SUB = H('Segovia · Spain', '#ffe9c4');

  // ---------------- helpers ----------------
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const pend = [], hudAt = (...a) => pend.push(a);
  const hudNow = (s, t, a, b, sx, sy, frac) => { if (t >= a && t < b) hud(s, camera, sx, sy, frac, prog(t, a, 0.35, ease.back)); else s.visible = false; };

  // ---------------- timeline ----------------
  on(t => {
    dir.apply(t);                                                   // camera for screen-anchored labels
    const sh = t < T0(1) ? [FOUNT.x - 60, 0] : t < T0(7) ? [camera.position.x + 40, camera.position.z] : t < T0(18) ? [Math.min(60, Math.max(-560, camera.position.x - 30)), 0] : [-20, 0];
    focusSun(sh[0], sh[1]);
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const off = flowOff(t); flowTex.offset.x = -off;

    // S0 town
    walkers.forEach((w, n) => { const x = 156 + ((((w.x0 - 156) + w.v * t * 1.6) % 128) + 128) % 128; w.p.position.set(x, 27 + Math.abs(Math.sin(t * 8 + n)) * 0.08, w.side * 4.4); w.p.visible = t < T0(1); });
    fountCrowd.forEach((p, n) => { p.position.y = 27 + Math.abs(Math.sin(t * 6 + n * 1.7)) * 0.15; });
    fountWater.visible = t >= T0(18); dry.visible = !fountWater.visible;
    vis(noWater, t, 2.9, T0(1)); if (noWater.visible) kit.popScale(noWater, prog(t, 2.9, 0.4, ease.back));

    // S1 route grows
    const tip = tipX(t);
    rcBase.apply(o => (t >= T0(1) && o.x <= tip ? 1 : 0)); rcWall.apply(o => (t >= T0(1) && o.x <= tip ? 1 : 0)); rcWater.apply(o => (t >= T0(1) && o.x <= tip - 4 ? 1 : 0));
    hudAt(L15, t, T0(1) + 1.6, T0(2), 0, 0.66, 0.1);
    // S3 sand
    sand.apply(o => (t >= T0(3) && t < T0(5) ? prog(t, T0(3) + 0.3 + o.n * 0.09, 0.5, ease.back) : 0));
    const mud = t >= T0(3) + 0.3 && t < T0(4) ? prog(t, T0(3) + 0.3, 1.2) : 0;
    waterMat.color.setRGB(1, 1, 1).lerp(new THREE.Color(0xb08a5a), mud * 0.85);
    hudAt(LSAND, t, T0(3) + 0.8, T0(4), 0, 0.64, 0.1);
    // S4 settling tank
    tankRoof.position.y = tH + (t < T0(5) ? 9 * prog(t, T0(4) + 0.1, 0.8, ease.in) : 0); tankRoof.visible = !(t >= T0(4) + 0.85 && t < T0(5));
    swirl.rotation = -t * 0.9;
    const sk = t < T0(4) ? 0.15 : 0.15 + 0.85 * prog(t, T0(4) + 0.8, D(4) - 1.0, ease.out);
    const sh2 = 1.6 * sk; tankSand.scale.y = sh2; tankSand.position.y = 0.3 + sh2 / 2;
    grains.forEach((g, n) => { const ph = ((t * 0.45 + n / grains.length) % 1); g.visible = t >= T0(4) + 0.6 && t < T0(5); g.position.set(-4 + (n * 0.73) % 8, 2.4 - ph * (2.1 - 1.6 * sk), -3 + (n * 1.37) % 6); });
    hudAt(LTANK, t, T0(4) + 0.5, T0(5), 0, 0.68, 0.085);
    // S5 slope demo
    let tilt = 0.0, dsp = 0.0;
    if (t >= T0(5)) {
      const a = prog(t, T0(5) + 0.9, 0.5), b = prog(t, T0(5) + 2.7, 0.5), c = prog(t, T0(6), 0.6);
      tilt = lerp(lerp(lerp(-0.012, 0, a), -0.2, b), -0.025, c);
      dsp = t < T0(5) + 2.7 ? lerp(1.2, 0, a) : t < T0(6) ? 6 : 1.6;
    }
    demo.rotation.z = tilt; demoTex.offset.x = -(t * 0.5 + (t > T0(5) + 2.7 ? (Math.min(t, T0(6)) - T0(5) - 2.7) * 5 : 0));
    if (t >= T0(5) + 1.0 && t < T0(5) + 2.7) demoTex.offset.x = -(T0(5) + 1.0) * 0.5;
    const steep = t >= T0(5) + 2.9 && t < T0(6) + 0.6;
    spray.forEach((m, n) => { m.visible = steep; if (steep) { const ph = (t * 2.2 + n / spray.length) % 1; m.position.set(DEMO.x + 11.3 + ph * 3.2, demoY - 2.2 + Math.sin(ph * Math.PI) * 1.8 - ph * 2.2, DEMO.z + ((n % 5) - 2) * 0.35); } });
    hudAt(LFLAT, t, T0(5) + 1.0, T0(5) + 2.7, 0, 0.66, 0.1);
    hudAt(LSTEEP, t, T0(5) + 2.9, T0(6), 0, 0.66, 0.1);
    // S6 surveyors
    sight.visible = t >= T0(6) + 0.6 && t < T0(7);
    surveyors.forEach((s, n) => { s.p.rotation.y = Math.sin(t * 2 + n) * 0.4; });
    hudAt(LDROP, t, T0(6) + 1.0, T0(7), 0, 0.66, 0.085);

    // S8 ghost channel + 28 m
    const gOn = t >= T0(8) && t < T0(9);
    ghost.forEach((m, n) => { m.visible = gOn && t > T0(8) + 0.2 + n * 0.012; m.position.y = WATER_Y - 0.35 + Math.sin(t * 4 + n * 0.5) * 0.12; });
    const dk = prog(t, T0(8) + 0.8, 1.0, ease.out);
    dimRod.visible = gOn; kit.growRod(dimRod, gOn ? dk : 0); dimRod.scale.y = Math.max(1e-3, YTOP * dk); ticks.forEach((m, n) => (m.visible = gOn && (n === 0 || dk > 0.98)));
    hudAt(L28, t, T0(8) + 1.6, T0(9), 0, 0.68, 0.12);
    // S9-S10 skinny piers
    const skOn = t >= T0(9) && t < T0(11);
    skinny.visible = skOn;
    if (skOn) {
      const rise = prog(t, T0(9), 0.9, ease.out), wob = prog(t, T0(9) + 1.0, 0.5);
      const fall = prog(t, T0(10) + 0.05, 0.75, ease.in);
      skinny.scale.y = Math.max(0.01, rise * (1 - fall * 0.97));
      skinny.rotation.x = Math.sin(t * 7.5) * 0.035 * wob * (1 - fall);
      skinny.rotation.z = Math.sin(t * 5.3 + 1) * 0.012 * wob;
      skMat.emissiveIntensity = 0.55 * wob * (0.6 + 0.4 * Math.sin(t * 12));
    }
    hudAt(LTHIN, t, T0(9) + 1.1, T0(10), 0, 0.68, 0.1);

    // arcade growth
    ops.forEach((o, j) => (F[j] = archF(o, t)));
    arc.forEach(a => a.apply(o => (F[o.j] > 0.001 && F[o.j] >= o.frac ? 1 : 0)));
    hudAt(L160, t, (at(/^160/) ?? T0(12) + 2.4), T0(13), 0, 0.68, 0.1);

    // plaza life
    plaza.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 0.6 + n) * 2.5; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    cars.forEach(c => { const op = roadOps[c.lane]; const L0 = 300, z = -150 + (((c.z0 + t * 11) % L0) + L0) % L0; c.c.position.set(op.xc, 0, c.lane ? -z : z); });

    // S14 blocks drop
    const siteOn = t >= T0(14) && t < T0(16);
    site.visible = siteOn;
    blocks.forEach((b, n) => { const ta = T0(14) + 0.1 + n * 0.11; b.m.visible = siteOn && t > ta && !(b.c % 2 === 1 && b.n > 1); b.m.position.y = b.y0 + 0.29 + 7 * (1 - prog(t, ta, 0.3, ease.in)); });
    hudAt(LNOMORT, t, T0(14) + 0.3, T0(15), 0, 0.74, 0.085);
    hudAt(L20K, t, (at(/^20$/, T0(14)) ?? T0(14) + 0.6) + 0.1, T0(15), 0, 0.52, 0.085);
    // S15 crane + tongs
    const up = prog(t, T0(15) + 0.2, 2.2, ease.inOut), over = prog(t, T0(15) + 2.4, 1.3, ease.inOut);
    const bp = V3(0, lerp(0.6, 7.6, up) - over * 2.2, lerp(4.5, 0, over));
    liftBlock.position.copy(bp); liftBlock.visible = t >= T0(15) && siteOn;
    const hook = bp.clone().add(V3(0, 1.5, 0));
    rodSet(rope, APEX, [hook.x, hook.y, hook.z]); rope.visible = liftBlock.visible;
    [-1, 1].forEach((s, n) => { rodSet(tongs[n], [hook.x, hook.y, hook.z], [bp.x + s * 0.84, bp.y - 0.09, bp.z]); tongs[n].visible = liftBlock.visible; });
    holeMat.emissiveIntensity = t >= T0(15) + 0.8 ? 0.6 + 0.6 * Math.sin(t * 9) : 0;
    workers.forEach((w, n) => { w.rotation.y = Math.sin(t * 1.5 + n) * 0.6; });
    hudAt(LTONG, t, T0(15) + 0.8, T0(16), 0, 0.72, 0.085);

    // Gus: rides the channel (S16), sits on top at the end (S19)
    gus.visible = false; freeRide.visible = false; nextB.visible = false;
    if (t >= T0(16) && t < T0(17)) {
      gus.visible = true;
      const land = prog(t, T0(16), 1.0, ease.out), gx = gusX(t);
      if (t < T0(16) + 1.0) { gus.position.set(lerp(GUS_X0 - 16, GUS_X0, land), lerp(WATER_Y + 9, WATER_Y - 0.15, land), lerp(10, 0, land)); gus.userData.flap(t, true); }
      else { gus.position.set(gx, WATER_Y - 0.15 + Math.sin(t * 7) * 0.05, Math.sin(t * 2.2) * 0.12); gus.userData.flap(t, false); gus.rotation.z = Math.sin(t * 5) * 0.06; }
      gus.rotation.y = 0.15;
      if (t >= T0(16) + 1.5) { freeRide.position.set(gus.position.x + 0.3, gus.position.y + 1.95, 0.3); kit.popScale(freeRide, prog(t, T0(16) + 1.5, 0.4, ease.back)); }
    } else if (t >= T0(18) + 1.6) {
      gus.visible = true; const k = prog(t, T0(18) + 1.6, 1.2, ease.out);
      gus.position.set(lerp(GS.x - 14, GS.x, k), lerp(YTOP + 8, YTOP, k), lerp(9, GS.z, k)); gus.rotation.set(0, 0.45 + Math.sin(t * 2.4) * 0.12 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      if (t >= T0(19) + 0.5) {                                          // "Next?" beside his head, below the caption band
        dir.apply(t); const hp = V3(GS.x + 0.8, GS.y + 1.55, GS.z).project(camera);
        hud(nextB, camera, clamp(hp.x + 0.08, -0.7, 0.6), -0.41, 0.1, prog(t, T0(19) + 0.5, 0.4, ease.back));
      }
    }
    // S17 / S18 labels
    hudAt(LCENT, t, T0(17) + 0.6, T0(17) + 3.6, 0, 0.7, 0.075);
    hudAt(LSTILL, t, T0(17) + 3.6, T0(18), 0, 0.7, 0.1);
    hudAt(TITLE, t, T0(18) + 0.5, T0(19) + 0.65, 0, 0.76, 0.095);
    hudAt(SUB, t, T0(18) + 1.0, T0(19) + 0.65, 0, 0.6, 0.065);
    dir.apply(t); for (const a of pend.splice(0)) hudNow(...a);
  });

  // ---------------- camera ----------------
  const W = words || [];
  function at(re, after = 0) { return (W.find(w => w.s >= after && re.test(w.w)) || {}).s; }
  const sideOf = (x, d) => { const p = routeP(x); return V3(p.x, p.y, p.z + d); };
  // S0 hook: fast through the dry street to the fountain
  dir.add({ t0: 0, from: { pos: S0a, look: [200, 29.4, 0] }, to: { pos: S0b, look: [FOUNT.x, 28.4, 0] }, ease: ease.linear, push: 0, drift: 0.18 });
  // S1 follow the channel as it grows from the spring
  dir.add({ t0: T0(1), path: (u, t) => { const x = tipX(t), p = routeP(x); return { pos: S1cam(x), look: [p.x + 18, p.y + 0.5, p.z] }; } });
  // S2-S3 low along the channel, sand piles up
  dir.add({ t0: T0(2), path: (u, t) => { const x = lerp(-1100, -1030, ease.cruise(u)), p = sideOf(x, 3.0); const q = routeP(x + 14); return { pos: [p.x, p.y + 2.0, p.z], look: [q.x, q.y + 0.4, q.z] }; } });
  // S4 settling tank orbit
  dir.add({ t0: T0(4), orbit: { center: [TANK.x, TANK.y, TANK.z], radius: 15, radius2: 10.5, height: 10, height2: 7, a0: 2.7, a1: 0.5, lookY: 0 }, push: 0, drift: 0 });
  // S5 slope demo
  dir.add({ t0: T0(5), from: { pos: [DEMO.x - 15, demoY + 4.8, DEMO.z + 5.5], look: [DEMO.x + 1, demoY, DEMO.z] }, to: { pos: [DEMO.x + 13, demoY + 3.2, DEMO.z + 5], look: [DEMO.x + 11, demoY - 2.2, DEMO.z] }, push: 0.05, drift: 0.25 });
  // S6 surveyors
  const sv = x => V3(x, G(x, routeZ(x) - 8) + 2.6, routeZ(x) - 8);
  dir.add({ t0: T0(6), path: (u) => { const x = lerp(SURV_X - 28, SURV_X + 34, ease.cruise(u)), p = sv(x), q = routeP(x + 14); return { pos: [p.x, Math.max(p.y, q.y + 2.2), p.z], look: [q.x, q.y + 1.6, q.z - 3] }; } });
  // S7 over the edge into the valley
  dir.add({ t0: T0(7), from: { pos: S7a, look: [-630, 26, 0] }, to: { pos: S7b, look: [-80, 8, 0] }, ease: k => 0.25 * k + 0.75 * k * k, push: 0, drift: 0 });
  // S8 rise up the 28 m dimension
  dir.add({ t0: T0(8), from: { pos: S8a, look: [XD, 9, 0] }, to: { pos: S8b, look: [XD, 22, 0] }, push: 0, drift: 0.35 });
  // S9-S10 skinny piers
  dir.add({ t0: T0(9), from: { pos: [-40, 2.5, 30], look: [-5, 17, 0] }, to: { pos: [22, 4, 27], look: [12, 15, 0] }, push: 0, drift: 0.25 });
  // S11 two tiers rise
  dir.add({ t0: T0(11), orbit: { center: [8, 0, 0], radius: 50, radius2: 36, height: 9, height2: 22, a0: 0.75, a1: -0.35, lookY: 14 }, push: 0 });
  // S12 race along the arcade as it pops in
  dir.add({ t0: T0(12), from: { pos: S12a, look: [30, 14, 0] }, to: { pos: S12b, look: [-360, 20, 0] }, push: 0, drift: 0.12 });
  // S13 slide past the dry-laid piers
  dir.add({ t0: T0(13), from: { pos: [38, 4, 7.5], look: [12, 7, 0.5] }, to: { pos: [-45, 8, 7.5], look: [-70, 10, 0.5] }, ease: ease.linear, push: 0, drift: 0.05 });
  // S14 blocks drop onto a pier under construction
  dir.add({ t0: T0(14), orbit: { center: [PIER.x, 1.8, PIER.z], radius: 12, radius2: 8.5, height: 5.5, height2: 4.2, a0: -2.1, a1: -0.9, lookY: 1.5 }, push: 0 });
  // S15 follow the lifted block
  dir.add({ t0: T0(15), path: (u, t) => { const b = liftBlock.position, x = PIER.x + b.x, y = b.y, z = PIER.z + b.z; const a = lerp(-0.9, -0.5, u); return { pos: [x + 7.5 * Math.sin(a), y + 1.2, z - 7.5 * Math.cos(a)], look: [x, y + 0.2, z] }; } });
  // S16 ride along with Gus
  dir.add({ t0: T0(16), path: (u, t) => { const gx = t < T0(16) + 1.0 ? GUS_X0 : gusX(t); const a = lerp(0.2, -0.25, u); return { pos: [gx + 3 + 8 * Math.sin(a), WATER_Y + 3.4, 8 * Math.cos(a)], look: [gx + 1.2, WATER_Y - 1.1, 0] }; } });
  // S17 plaza today: traffic under the arches
  dir.add({ t0: T0(17), from: { pos: [-32, 2.2, -46], look: [ROADX, 9, 0] }, to: { pos: [-14, 2.8, -19], look: [ROADX, 17, 0] }, push: 0, drift: 0.2 });
  // S18-S19 golden-hour reveal, ending on Gus
  const GS = V3(GUS_TOP.x, YTOP, 0.95);                                   // where Gus sits
  const finalPose = q => { const r = lerp(11.5, 9.0, q), A = lerp(0.7, 0.35, q);
    const e = 3.4, cy = GS.y + 0.8 + e, dep = Math.atan2(e, r) - 0.205;          // Gus sits ~12 deg below centre (about 72% height)
    return { pos: V3(GS.x + r * Math.sin(A), cy, GS.z + r * Math.cos(A)), look: V3(GS.x, cy - r * Math.tan(dep), GS.z) }; };
  dir.add({ t0: T0(18), path: (u, t) => {
    if (t >= T0(19)) { const f = finalPose(ease.cruise(clamp((t - T0(19)) / (DUR - T0(19))))); return { pos: f.pos.toArray(), look: f.look.toArray() }; }
    const v = clamp((t - T0(18)) / D(18)), k = ease.inOut(v), a = lerp(-0.85, 0.2, k);
    const far = V3(-60 + 170 * Math.sin(a), 46, 170 * Math.cos(a)), f0 = finalPose(0);
    const m = ease.inOut(clamp((v - 0.42) / 0.58));
    const pos = far.clone().lerp(f0.pos, m), look = V3(-40, 16, 0).lerp(f0.look, ease.inOut(clamp((v - 0.35) / 0.65)));
    return { pos: pos.toArray(), look: look.toArray() };
  } });
  dir.punch([T0(2), at(/^15/), T0(4), at(/^28/), T0(10), at(/^160/), T0(13), at(/^20$/, T0(14)), at(/^2$/, T0(17)), T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(1) + 1.6, T0(3) + 0.8, T0(4) + 0.5, T0(5) + 1.0, T0(5) + 2.9, T0(6) + 1.0, T0(8) + 1.6, T0(9) + 1.1, T0(14) + 0.3, T0(15) + 0.8, T0(16) + 1.5, T0(17) + 0.6, T0(18) + 0.5, T0(19) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(10) + 0.75, type: 'thud' }, { t: T0(11) + 1.6, type: 'ding' }, { t: T0(15) + 3.6, type: 'thud' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity check (logged to the console) ----------------
  const problems = [];
  for (let t = 0; t < DUR; t += 0.1) {
    dir.apply(t); const p = camera.position;
    if (p.y < G(p.x, p.z) + 0.8) problems.push(`${t.toFixed(1)} below ground`);
    if (L.boxes.some(b => p.x > b[0] && p.x < b[2] && p.z > b[1] && p.z < b[3] && p.y < b[4])) problems.push(`${t.toFixed(1)} inside house`);
    if (t >= T0(11) && p.x > ARC_X0 && p.x < ARC_X1 && Math.abs(p.z) < 2.2 && p.y < YTOP + 0.5) problems.push(`${t.toFixed(1)} inside arcade`);
  }
  if (problems.length) console.error('CAMERA: ' + problems.slice(0, 30).join(', '));
  console.error(`segovia: ${nArches} arches (${ops.filter(o => o.type === 'double').length} double), ${A.course.length} courses, ${L.walls.length} houses, ${trees.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

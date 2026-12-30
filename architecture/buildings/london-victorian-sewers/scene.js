// London's Victorian sewers and the Thames Embankment. A city emptying its drains into the tidal Thames, the Great Stink
// of 1858, the naive "longer pipes" idea, then brick intercepting sewers along both banks that catch the old drains and
// run east by gravity, a pumping station lift and the outfall, the north-bank twist (the sewer built inside a new river
// wall, the Embankment, with a road on top and an underground railway beside it), Gus and his clothes peg, the doubled
// pipe sizes, the street network, and the reveal. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, riverTex, brickTex, graniteTex, facadeTex, waveTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  const SN = { hook: 0, stink: 1, naive: 2, tide: 3, fix: 4, dig: 5, east: 6, slope: 7, pump: 8, twist: 9, wall: 10, road: 11, gag1: 12, gag2: 13, dbl: 14, copes: 15, finale: 16, reveal: 17, follow: 18 };

  // ---------------- constants ----------------
  const LY = 4;                                   // ground level (river surface y = 0)
  const RN = -30, RSo = 30;                       // old river walls (north / south)
  const EX0 = -170, EX1 = 90, EWZ = -16;          // Embankment stretch and its new river-wall face
  const PAR = LY + 1.0;                           // parapet top
  const R = 1.3;                                  // intercepting sewer radius
  const BR1 = -230, BR2 = 150;                    // stone bridges
  const STA = V3(470, LY, -78), RIS = V3(445, 0, -52);
  const PIT = { x0: -80, x1: -50, z0: 50, z1: 68 }, PZ = 59, PCY = 0.8;
  const sewY = x => 1.6 - 0.0012 * (x + 450);     // gentle fall to the east
  const occB = [];                                // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]

  // ---------------- materials ----------------
  const rTex = riverTex(2); rTex.repeat.set(160, 6);
  const waterMat = new THREE.MeshStandardMaterial({ map: rTex, color: 0x7d6a48, roughness: 0.4, metalness: 0.05 });
  const MURK = new THREE.Color(0x7d6a48), CLEAN = new THREE.Color(0x6e9fb2);
  const ghostable = [];
  const ghostMat = (color, map) => { const m = new THREE.MeshStandardMaterial({ color, map: map || null, roughness: 0.95, transparent: true, opacity: 1 }); ghostable.push(m); return m; };
  const cobT = canvasTex(128, 128, (g, w, h) => { const r = rnd(7); g.fillStyle = '#9a9184'; g.fillRect(0, 0, w, h); for (let n = 0; n < 260; n++) { g.fillStyle = r() > 0.5 ? 'rgba(70,65,58,0.12)' : 'rgba(230,225,210,0.12)'; g.fillRect(r() * w, r() * h, 6 + r() * 6, 4 + r() * 4); } });
  cobT.repeat.set(200, 120);
  const landMat = ghostMat(0xb9b0a0, cobT);
  const fillMat = ghostMat(0x8c8a86, null);
  const marshMat = new THREE.MeshStandardMaterial({ color: 0x8fae6a, roughness: 1 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: 1 });
  const bT = brickTex(3); bT.repeat.set(140, 3);
  const sewerMat = new THREE.MeshStandardMaterial({ map: bT, color: 0xd8b89a, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x6a3a20, emissiveIntensity: 0.6 });
  const drainMat = new THREE.MeshStandardMaterial({ map: brickTex(5, [150, 110, 85]), color: 0xe8d2b4, roughness: 0.9, emissive: 0x4a3420, emissiveIntensity: 0.6 });
  const quayT = brickTex(8, [160, 140, 115], 10, 6); quayT.repeat.set(300, 1);
  const quayMat = new THREE.MeshStandardMaterial({ map: quayT, roughness: 0.9 });
  const grT = graniteTex(4); grT.repeat.set(60, 2);
  const graniteMat = new THREE.MeshStandardMaterial({ map: grT, color: 0xd6d0c4, roughness: 0.85 });
  const facT = facadeTex(9);
  const facMat = new THREE.MeshStandardMaterial({ map: facT, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const woodMat = kit.mat(0x8a6a4a);
  const pegMat = kit.mat(0xe0b77c);
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x7ff0ff, emissive: 0x3ad8f0, emissiveIntensity: 1.2, roughness: 0.4, transparent: true, opacity: 1 });
  const flowMat = new THREE.MeshStandardMaterial({ color: 0x9ff6ff, emissive: 0x3ad8f0, emissiveIntensity: 1.3, roughness: 0.4 });
  const murkMat = new THREE.MeshStandardMaterial({ color: 0x3e3020, roughness: 0.6, transparent: true, opacity: 0.92 });

  // ---------------- river, land, quay walls ----------------
  const waterStrip = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), waterMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m; };
  waterStrip(-1300, 1300, -17.5, 30.5); waterStrip(-1300, -170, -30.5, -17.5); waterStrip(90, 1300, -30.5, -17.5);
  const embWater = waterStrip(-170, 90, -30.5, -17.5);
  const addLand = (x0, x1, z0, z1, mat = landMat) => {
    meshBox(scene, new THREE.BoxGeometry(x1 - x0, 7, z1 - z0), mat, [(x0 + x1) / 2, 0.5, (z0 + z1) / 2], false);
    meshBox(scene, new THREE.BoxGeometry(x1 - x0, 11, z1 - z0), soilMat, [(x0 + x1) / 2, -8.5, (z0 + z1) / 2], false);
  };
  addLand(-1300, 420, -900, RN); addLand(420, 1300, -900, RN, marshMat);
  // south bank with the construction pit cut out
  addLand(-1300, 420, RSo, PIT.z0); addLand(-1300, 420, PIT.z1, 900); addLand(-1300, PIT.x0, PIT.z0, PIT.z1); addLand(PIT.x1, 420, PIT.z0, PIT.z1);
  addLand(420, 1300, RSo, 900, marshMat);
  for (const z of [RN - 0.3, RSo + 0.3]) meshBox(scene, new THREE.BoxGeometry(2600, 6, 0.6), quayMat, [0, 1.05, z], false);
  occB.push([-2000, -50, -2000, 2000, LY + 0.4, RN, 0, 1e9], [-2000, -50, RSo, 2000, LY + 0.4, 2000, 0, 1e9]);

  // ---------------- city: Victorian terraces on both banks ----------------
  const houses = [];
  const rH = rng(23);
  const nearBridge = x => Math.abs(x - BR1) < 14 || Math.abs(x - BR2) < 14;
  const inPit = (x, z) => x > PIT.x0 - 16 && x < PIT.x1 + 16 && z > PIT.z0 - 8 && z < PIT.z1 + 14;
  for (const side of [-1, 1]) for (let k = 0; k < 10; k++) {
    const zA = 44 + k * 36, zB = zA + 28;                       // band depth along z (distance from river)
    for (let xc = -600; xc < 420; xc += 40) {
      const xa = xc + 4, xb = xc + 36;
      let x = xa;
      while (x < xb - 4) {
        const w = 7 + rH() * 6, ww = Math.min(w, xb - x);
        const cx = x + ww / 2, z = side * (zA + zB) / 2;
        x += ww;
        if (nearBridge(cx)) continue;
        if (side > 0 && inPit(cx, z)) continue;
        if (side < 0 && k === 0 && cx > EX0 && cx < EX1) continue;   // warehouses there instead
        const h = 9 + rH() * 7 + (rH() < 0.1 ? 6 : 0);
        houses.push({ x: cx, z, w: ww - 0.4, d: zB - zA, h, c: [0xb5826a, 0x9c6b56, 0xe6dccb, 0xcdbfa3, 0xa97f66, 0xd9cdb6][Math.floor(rH() * 6)] });
      }
    }
  }
  // riverside warehouses on the crowded north bank (Embankment stretch), right up to the quay
  for (let x = EX0 + 6; x < EX1 - 6; x += 15) {
    const w = 11 + rH() * 3, h = 12 + rH() * 6;
    houses.push({ x, z: -40, w, d: 11, h, c: [0x8c6a52, 0x9a7a5e, 0x7d6250][Math.floor(rH() * 3)], wh: true });
  }
  instBoxes(scene, facMat, houses.map(o => ({ p: [o.x, LY + o.h / 2, o.z], s: [o.w, o.h, o.d], c: o.c })));
  const roofGeo = (() => {
    const A = [-0.5, 0, -0.5], B = [0.5, 0, -0.5], C = [0.5, 0, 0.5], Dd = [-0.5, 0, 0.5], E = [0, 1, -0.5], F = [0, 1, 0.5];
    const v = [...[Dd, A, E, Dd, E, F], ...[B, C, F, B, F, E], ...[Dd, C, F], ...[B, A, E]].flat();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  })();
  roofMat.side = THREE.DoubleSide;
  instBoxes(scene, roofMat, houses.map((o, i) => ({ p: [o.x, LY + o.h, o.z], s: [o.w, 3.2, o.d * 0.98], c: [0x4a4f57, 0x5a5f66, 0x6a4a3e][i % 3] })), true, roofGeo);
  const chim = [];
  houses.forEach((o, i) => { if (i % 2) return; chim.push({ p: [o.x - o.w * 0.3, LY + o.h + 1.6, o.z + o.d * 0.25], s: [0.9, 3.2, 1.6], c: 0x8a5a48 }); });
  instBoxes(scene, kit.mat(0xffffff), chim);
  houses.forEach(o => occB.push([o.x - o.w / 2 - 1, -20, o.z - o.d / 2 - 1, o.x + o.w / 2 + 1, LY + o.h + 4, o.z + o.d / 2 + 1, 0, 1e9]));
  // modern towers far behind the north bank (shown from "today" on)
  const towers = new THREE.Group(); scene.add(towers); towers.visible = false;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fb8c8, roughness: 0.2, metalness: 0.4, emissive: 0x1a2630 });
  [[60, -420, 18, 120], [110, -460, 22, 90], [-20, -480, 16, 75], [200, -440, 20, 105], [150, -520, 26, 140]].forEach(([x, z, w, h]) => meshBox(towers, new THREE.BoxGeometry(w, h, w), glassMat, [x, LY + h / 2, z], true));
  // wharves, cranes and moored barges on the old north quay
  const wharf = new THREE.Group(); scene.add(wharf);
  for (let x = EX0 + 10; x < EX1 - 10; x += 30) {
    kit.box(wharf, [9, 0.5, 6], 0x7a5e44, [x, LY - 0.4, RN + 3]);
    for (const dx of [-4, 4]) for (const dz of [1, 5.5]) kit.box(wharf, [0.4, 4.2, 0.4], 0x5a4632, [x + dx, -0.5, RN + dz]);
    kit.box(wharf, [0.5, 7, 0.5], 0x5a4632, [x + 2, LY, RN + 1]);
    const jib = kit.box(wharf, [0.35, 0.35, 6], 0x5a4632, [x + 2, LY + 6.4, RN + 3.5]); jib.rotation.x = 0.35;
  }

  // moored barges along the north quay (hook stretch)
  for (let x = -335; x < -160; x += 21) {
    if (Math.abs(x - BR1) < 16) continue;
    const g = new THREE.Group(); g.position.set(x, 0, -27.2); scene.add(g);
    kit.box(g, [13, 1.7, 3.6], [0x3a2a20, 0x2a2622, 0x4a3426][Math.abs(x) % 3], [0, -0.5, 0]);
    kit.box(g, [9, 1.1, 2.8], [0x6a5a48, 0x5a4a3a][Math.abs(x) % 2], [-0.5, 1.2, 0]);
    kit.box(g, [0.25, 8, 0.25], 0x3a2a20, [4, 1.2, 0]);
    occB.push([x - 7, -5, -29.2, x + 7, 10, -25.2, 0, 1e9]);
  }
  // ---------------- bridges ----------------
  for (const bx of [BR1, BR2]) {
    meshBox(scene, uvBox(12, 1.6, 80, 6, 3), graniteMat, [bx, 6.4, 0], true);
    for (const s of [-1, 1]) meshBox(scene, new THREE.BoxGeometry(0.6, 1.1, 80), graniteMat, [bx, 7.7, s * 5.7], true);
    for (const z of [-18, -6, 6, 18]) { meshBox(scene, uvBox(10, 7, 3, 6, 3), graniteMat, [bx, 2.6, z], true); occB.push([bx - 6, -20, z - 2.2, bx + 6, 8.5, z + 2.2, 0, 1e9]); }
    occB.push([bx - 7, 5.2, -42, bx + 7, 9.5, 42, 0, 1e9]);
  }
  // carriages on the bridges and streets
  const carriage = (parent, col) => {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [2.6, 1.4, 1.6], col, [0, 0.7, 0]); kit.box(g, [2.8, 0.15, 1.7], 0x222222, [0, 2.1, 0]);
    for (const [dx, dz] of [[0.9, 0.85], [-0.9, 0.85], [0.9, -0.85], [-0.9, -0.85]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 10), kit.mat(0x3a2a1e)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w); }
    kit.box(g, [1.8, 1.1, 0.55], 0x5a3a28, [2.6, 0.9, 0]); kit.box(g, [0.5, 0.7, 0.45], 0x5a3a28, [3.6, 1.6, 0]);
    for (const [dx, dz] of [[2.0, 0.18], [3.2, 0.18], [2.0, -0.18], [3.2, -0.18]]) kit.box(g, [0.14, 0.9, 0.14], 0x4a3020, [dx, 0, dz]);
    return g;
  };
  const bridgeCarts = [];
  for (let n = 0; n < 6; n++) { const c = carriage(scene, [0x2f3f5f, 0x5f2f2f, 0x2f4f3f][n % 3]); bridgeCarts.push({ c, bx: n % 2 ? BR1 : BR2, z0: n * 27, d: n % 4 < 2 ? 1 : -1 }); }

  // ---------------- old drains (perpendicular to the river), stubs, outflows ----------------
  const DRX = []; for (let x = -600; x <= 420; x += 40) DRX.push(x);
  const drainGeo = new THREE.CylinderGeometry(0.6, 0.6, 1, 12); drainGeo.rotateX(Math.PI / 2);
  const drains = [], stubs = [], streams = [];
  const streamMat = new THREE.MeshStandardMaterial({ color: 0x6e5a3a, roughness: 0.5, transparent: true, opacity: 0.9 });
  for (const side of [-1, 1]) DRX.forEach(x => {
    const zEdge = side * 29.7, zIn = side * 37.4, zFar = side * 300;
    const m = new THREE.Mesh(drainGeo, drainMat); m.position.set(x, 1.5, (zIn + zFar) / 2); m.scale.z = Math.abs(zFar - zIn); scene.add(m); drains.push(m);
    const s = new THREE.Mesh(drainGeo, drainMat); s.position.set(x, 1.5, (zIn + zEdge) / 2); s.scale.z = Math.abs(zIn - zEdge); s.castShadow = true; scene.add(s);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 6, 14), kit.mat(0x5a4a3a)); ring.position.set(x, 1.5, zEdge); s.userData.ring = ring; scene.add(ring);
    stubs.push({ s, x, side });
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.5, 0.3), streamMat); st.position.set(x, 0.75, zEdge - side * 0.3); scene.add(st);
    streams.push({ st, x, side, z0: zEdge - side * 0.3 });
  });
  // naive extensions: pipes pushed out into the river on timber piles (north, middle of town)
  const exts = [];
  DRX.filter(x => x >= -160 && x <= 120).forEach(x => {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    const p = new THREE.Mesh(drainGeo, drainMat); p.castShadow = true; g.add(p);
    const piles = [];
    for (let k = 0; k < 4; k++) { const pl = kit.box(g, [0.3, 2.6, 0.3], 0x5a4632, [0, -1.2, 0]); piles.push(pl); }
    exts.push({ g, p, piles, x });
  });
  const EXT_END = -11;

  // ---------------- intercepting sewers ----------------
  const tubeOf = (pts, segs) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1] ?? sewY(p[0]), p[2])), false, 'centripetal', 0.2);
    const geo = new THREE.TubeGeometry(curve, segs, R, 16, false);
    const m = new THREE.Mesh(geo, sewerMat); m.castShadow = false; m.receiveShadow = true; scene.add(m);
    return { m, curve, n: geo.index.count, len: curve.getLength() };
  };
  const line = (x0, x1, z, step = 30) => { const a = []; for (let x = x0; x <= x1 + 1e-6; x += step) a.push([x, undefined, z]); if (a[a.length - 1][0] < x1) a.push([x1, undefined, z]); return a; };
  const SW = tubeOf(line(-460, 640, 36), 220);
  const NW = tubeOf(line(-460, -185, -36), 60);
  const NC = tubeOf([[-185, undefined, -36], [-172, undefined, -30], [-155, undefined, -21], ...line(-130, 60, -20.5, 38), [80, undefined, -24], [95, undefined, -32], [108, undefined, -36]], 90);
  const NE = tubeOf([...line(108, 420, -36), [436, undefined, -44], [RIS.x, undefined, RIS.z]], 80);
  const tubes = [SW, NW, NC, NE];
  const setGrow = (T, k) => { T.m.visible = k > 0.001; T.m.geometry.setDrawRange(0, Math.floor(T.n * clamp(k) / 6) * 6); };
  // water channel inside the north-west tunnel (for the ride along it)
  const chT = riverTex(11); chT.repeat.set(50, 1);
  const chanMat = new THREE.MeshStandardMaterial({ map: chT, color: 0x8a7a58, roughness: 0.35, emissive: 0x1e1a10 });
  const chan = new THREE.Mesh(new THREE.PlaneGeometry(275, 2.0), chanMat);
  chan.rotation.order = 'ZXY'; chan.rotation.set(-Math.PI / 2, 0, -Math.atan(0.0012));
  chan.position.set(-322.5, sewY(-322.5) - 0.75, -36); scene.add(chan);
  const tunLight = new THREE.PointLight(0xffd8a0, 0, 26, 1.3); scene.add(tunLight);
  // flow chevrons above the sewers
  const chevGeo = new THREE.ConeGeometry(0.9, 2.2, 3); chevGeo.rotateZ(-Math.PI / 2); chevGeo.scale(1, 0.35, 1);
  const chevs = tubes.map(T => { const n = Math.floor(T.len / 9); const m = new THREE.InstancedMesh(chevGeo, flowMat, n); m.frustumCulled = false; m.visible = false; scene.add(m); return { T, m, n }; });
  const _p = V3(0, 0, 0), _tg = V3(0, 0, 0);
  const setChevs = (c, t, k = 1, lift = R + 0.6) => {
    c.m.visible = k > 0.01; if (!c.m.visible) return;
    for (let i = 0; i < c.n; i++) {
      const u = ((i + t * 1.2) % c.n) / c.n;
      c.T.curve.getPointAt(u, _p); c.T.curve.getTangentAt(u, _tg);
      _o.position.set(_p.x, _p.y + lift, _p.z); _o.rotation.set(0, Math.atan2(-_tg.z, _tg.x), 0); _o.scale.setScalar(k); _o.updateMatrix(); c.m.setMatrixAt(i, _o.matrix);
    }
    c.m.instanceMatrix.needsUpdate = true;
  };

  // ---------------- pumping station, riser, raised outfall sewer ----------------
  const sta = new THREE.Group(); scene.add(sta);
  meshBox(sta, uvBox(28, 14, 18, 7, 7), new THREE.MeshStandardMaterial({ map: facadeTex(13), color: 0xc08a68, roughness: 0.9 }), [STA.x, LY + 7, STA.z], true);
  { const m = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.9, side: THREE.DoubleSide, flatShading: true })); m.scale.set(18.6, 5, 28.6); m.rotation.y = Math.PI / 2; m.position.set(STA.x, LY + 14, STA.z); m.castShadow = true; sta.add(m); }
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 46, 12), new THREE.MeshStandardMaterial({ map: brickTex(15), color: 0xd09a78, roughness: 0.9 }));
  chimney.position.set(STA.x + 20, LY + 23, STA.z - 6); chimney.castShadow = true; sta.add(chimney);
  occB.push([STA.x - 16, -20, STA.z - 11, STA.x + 16, LY + 22, STA.z + 11, 0, 1e9], [STA.x + 16, -20, STA.z - 10, STA.x + 24, LY + 48, STA.z - 2, 0, 1e9]);
  const puffs = [];
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 1, transparent: true, opacity: 0.8 });
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), puffMat); scene.add(m); puffs.push({ m, ph: n / 10 }); }
  // the beam engine: a big rocking beam on a frame in the open-sided engine house annex
  const eng = new THREE.Group(); eng.position.set(STA.x - 20, LY, STA.z + 2); scene.add(eng);
  kit.box(eng, [10, 0.4, 8], 0x8a8478, [0, 0, 0]);
  for (const [dx, dz] of [[-4.5, -3.5], [4.5, -3.5], [-4.5, 3.5], [4.5, 3.5]]) kit.box(eng, [0.5, 8, 0.5], 0x3e5a4a, [dx, 0.4, dz]);
  kit.box(eng, [10, 0.5, 8], 0x3e5a4a, [0, 8.4, 0]);
  kit.box(eng, [0.8, 5.4, 0.8], 0x2f3a3f, [0, 0.4, 0]);
  const beamPiv = new THREE.Group(); beamPiv.position.set(0, 6.0, 0); eng.add(beamPiv);
  kit.box(beamPiv, [9, 0.7, 0.6], 0x2f3a3f, [0, 0, 0], { center: true });
  const rod1 = kit.box(beamPiv, [0.3, 4, 0.3], 0x8e959c, [-4.2, -4, 0]);
  const flyW = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.25, 6, 20), kit.mat(0x2f3a3f)); flyW.position.set(3.2, 2.6, 2.2); eng.add(flyW);
  occB.push([STA.x - 26, -20, STA.z - 3, STA.x - 14, LY + 10, STA.z + 7, 0, 1e9]);
  // riser shaft (ghost glass) with the water column, then the raised outfall sewer on its bank to the outfall
  const riserMat = new THREE.MeshStandardMaterial({ color: 0xcfe7f0, roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false });
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 16, 18, 1, true), riserMat); riser.position.set(RIS.x, 8, RIS.z); scene.add(riser);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1, 16), murkMat); col.geometry.translate(0, 0.5, 0); col.position.set(RIS.x, 0.5, RIS.z); scene.add(col);
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x86a862, roughness: 1 });
  meshBox(scene, new THREE.BoxGeometry(220, 6, 14), bankMat, [RIS.x + 114, LY + 3, RIS.z], true);
  meshBox(scene, uvBox(220, 3, 6, 4, 2), new THREE.MeshStandardMaterial({ map: brickTex(17), color: 0xc9a080, roughness: 0.9 }), [RIS.x + 114, LY + 7.5, RIS.z], true);
  occB.push([RIS.x - 2, -20, RIS.z - 8, RIS.x + 226, LY + 10, RIS.z + 8, 0, 1e9]);
  const OUTX = RIS.x + 220;
  meshBox(scene, uvBox(6, 3, 22, 4, 2), new THREE.MeshStandardMaterial({ map: brickTex(18), color: 0xc9a080 }), [OUTX - 3, LY + 1.5, -40], true);
  const outStream = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1, 1.2), streamMat); outStream.position.set(OUTX - 3, 2.6, RN + 0.6); scene.add(outStream);
  const outFlow = { T: { curve: new THREE.CatmullRomCurve3([V3(RIS.x + 4, LY + 9.6, RIS.z), V3(OUTX - 3, LY + 9.6, RIS.z), V3(OUTX - 3, LY + 4, -36), V3(OUTX - 3, LY + 3.4, -31)]), len: 250 } };
  outFlow.n = 26; outFlow.m = new THREE.InstancedMesh(chevGeo, flowMat, outFlow.n); outFlow.m.frustumCulled = false; scene.add(outFlow.m);

  // ---------------- the Embankment: wall, fill, sewer, railway, road, lamps, trees ----------------
  const emb = new THREE.Group(); scene.add(emb); emb.visible = false;
  const EL = EX1 - EX0, EC = (EX0 + EX1) / 2;
  const wall = meshBox(emb, uvBox(EL, LY + 3, 1.5, 6, 3.5), graniteMat, [EC, (LY - 3) / 2, EWZ - 0.75], true);
  const parapet = meshBox(emb, uvBox(EL, 1.0, 0.8, 6, 1), graniteMat, [EC, LY + 0.5, EWZ - 0.5], true);
  const fill = meshBox(scene, new THREE.BoxGeometry(EL, 7, RN - (EWZ - 1.5) < 0 ? (EWZ - 1.5) - RN : 1), fillMat, [EC, 0.5, (RN + EWZ - 1.5) / 2], false);
  const roadT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#6a6660'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(240,236,220,0.8)'; g.fillRect(0, 30, 24, 4); });
  roadT.repeat.set(EL / 8, 1);
  const roadMat = ghostMat(0xffffff, roadT);
  const road = meshBox(scene, new THREE.BoxGeometry(EL, 0.1, 7.5), roadMat, [EC, LY + 0.06, -23.25], false);
  const walkMat = ghostMat(0xd6cfc0, null);
  const walkway = meshBox(scene, new THREE.BoxGeometry(EL, 0.14, 2.0), walkMat, [EC, LY + 0.07, -18.5], false);
  // railway box tunnel inside the fill (behind the sewer), with a train
  const rail = new THREE.Group(); scene.add(rail); rail.visible = false;
  kit.box(rail, [EL, 0.4, 6.4], 0x6a5a4a, [EC, -2.4, -26.4]);
  for (const z of [-29.4, -23.4]) kit.box(rail, [EL, 5.8, 0.4], 0x8a6a52, [EC, -2.4, z]);
  for (const z of [-27.6, -25.2]) kit.box(rail, [EL, 0.12, 0.2], 0x707880, [EC, -2.0, z]);
  const train = new THREE.Group(); rail.add(train);
  kit.box(train, [8, 3, 2.6], 0x2f5a3a, [0, -1.9, -26.4]); kit.box(train, [1.0, 1.2, 1.0], 0x222222, [3, 1.1, -26.4]);
  for (let c = 1; c < 4; c++) kit.box(train, [10, 3.0, 2.6], 0x7a3a2a, [-c * 10.8, -1.9, -26.4]);
  // lamps and plane trees
  const lampPts = []; for (let x = EX0 + 8; x < EX1 - 4; x += 14) lampPts.push(x);
  const lamps = [];
  lampPts.forEach(x => { const g = new THREE.Group(); g.position.set(x, PAR, EWZ - 0.5); emb.add(g); kit.box(g, [0.5, 0.7, 0.5], 0x2f3a33, [0, 0, 0]); kit.box(g, [0.18, 3.0, 0.18], 0x2f3a33, [0, 0.7, 0]); kit.box(g, [0.55, 0.7, 0.55], 0xf6e7b0, [0, 3.7, 0], { emissive: 0xffd27a, emissiveIntensity: 0.0 }); lamps.push(g); });
  const treeG = new THREE.Group(); emb.add(treeG);
  for (let x = EX0 + 6; x < EX1 - 4; x += 11) { const tr = kit.tree(treeG, [x, LY, -28.6], 2.2); }
  // modern cars and Victorian carriages on the new road
  const embCarts = [];
  for (let n = 0; n < 7; n++) { const c = carriage(scene, [0x2f3f5f, 0x5f2f2f, 0x2f4f3f, 0x4a3a2a][n % 4]); c.visible = false; embCarts.push({ c, x0: n * 37, d: n % 2 ? 1 : -1 }); }
  const cars = [];
  for (let n = 0; n < 9; n++) { const c = kit.car(scene, [0, LY, 0], style.PALETTE.cars[n % 7], 0); c.visible = false; cars.push({ c, x0: n * 29, d: n % 2 ? 1 : -1 }); }
  // future wall line marker on the water (S9)
  const markMat = new THREE.MeshStandardMaterial({ color: 0xffe37a, emissive: 0xffc93a, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
  const marks = []; for (let x = EX0; x < EX1; x += 6) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.15, 0.7), markMat); m.position.set(x + 1.7, 0.12, EWZ - 0.4); m.visible = false; scene.add(m); marks.push(m); }

  // ---------------- construction pit (S14): shoring, derrick, the growing tunnel end ----------------
  const pit = new THREE.Group(); scene.add(pit);
  const shore = [];
  for (let x = PIT.x0; x < PIT.x1; x += 1.2) shore.push({ p: [x + 0.6, 0.5, PIT.z0 + 0.12], s: [1.1, 7, 0.22] }, { p: [x + 0.6, 0.5, PIT.z1 - 0.12], s: [1.1, 7, 0.22] });
  for (let z = PIT.z0; z < PIT.z1; z += 1.2) shore.push({ p: [PIT.x1 - 0.12, 0.5, z + 0.6], s: [0.22, 7, 1.1] }, { p: [PIT.x0 + 0.12, 0.5, z + 0.6], s: [0.22, 7, 1.1] });
  for (const y of [-1.2, 2.0]) { shore.push({ p: [(PIT.x0 + PIT.x1) / 2, y, PIT.z0 + 0.4], s: [PIT.x1 - PIT.x0, 0.35, 0.35] }, { p: [(PIT.x0 + PIT.x1) / 2, y, PIT.z1 - 0.4], s: [PIT.x1 - PIT.x0, 0.35, 0.35] }); }
  instBoxes(pit, kit.mat(0x9a7a56), shore);
  for (let x = PIT.x0 + 4; x < PIT.x1; x += 6) kit.box(pit, [0.35, 0.35, PIT.z1 - PIT.z0], 0x7a5a3e, [x, 2.8, (PIT.z0 + PIT.z1) / 2]);
  // tunnel end: a short tube along x leaving the west pit wall, open end facing east
  const ringGeo = new THREE.CylinderGeometry(1, 1, 14, 24, 1, true); ringGeo.rotateZ(Math.PI / 2);
  const rT2 = brickTex(21, [176, 120, 84], 8, 6); rT2.repeat.set(4, 6);
  const tunEnd = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ map: rT2, color: 0xe0c0a0, roughness: 0.9, side: THREE.DoubleSide })); tunEnd.position.set(PIT.x0 + 7, PCY, PZ); tunEnd.castShadow = true; pit.add(tunEnd);
  const rimGeo = new THREE.TorusGeometry(1, 0.06, 6, 32); rimGeo.rotateY(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, kit.mat(0x7a4a30)); rim.position.set(PIT.x0 + 14, PCY, PZ); pit.add(rim);
  const oldRing = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 6, 32), new THREE.MeshStandardMaterial({ color: 0xffe37a, emissive: 0xffc93a, emissiveIntensity: 0.8 })); oldRing.rotation.y = Math.PI / 2; oldRing.position.set(PIT.x0 + 14.3, PCY, PZ); pit.add(oldRing);
  const pWorker = kit.person(pit, [PIT.x0 + 12.5, 0, PZ]); pWorker.children.forEach(c => (c.material = kit.mat(0x3a3f4a)));
  kit.box(pWorker, [0.5, 0.14, 0.5], 0x222222, [0, 1.68, 0]);
  const pitCrew = [];
  for (const [x, z] of [[PIT.x1 - 4, PIT.z0 + 3], [PIT.x1 - 6, PIT.z1 - 3]]) { const p = kit.person(pit, [x, -3, z]); p.children.forEach(c => (c.material = kit.mat(0x4a4038))); kit.box(p, [0.5, 0.14, 0.5], 0x222222, [0, 1.68, 0]); pitCrew.push(p); }
  kit.box(pit, [PIT.x1 - PIT.x0 - 14, 0.2, PIT.z1 - PIT.z0], 0x6a5a48, [PIT.x0 + 7 + (PIT.x1 - PIT.x0 - 14) / 2 + 7, -3.0, PZ]);
  // timber derrick on the rim
  const der = new THREE.Group(); der.position.set(PIT.x1 + 3, LY, PIT.z1 + 3); scene.add(der);
  kit.box(der, [0.6, 16, 0.6], 0x7a5a3e, [0, 0, 0]);
  const boom = new THREE.Group(); boom.position.set(0, 2, 0); der.add(boom);
  const boomBar = kit.box(boom, [0.45, 15, 0.45], 0x7a5a3e, [0, 0, 0]); boom.rotation.z = 0.75; boom.rotation.y = -2.4;
  occB.push([der.position.x - 2, -5, der.position.z - 2, der.position.x + 2, LY + 18, der.position.z + 2, 0, 1e9]);
  // rim workers + barrow
  for (const [x, z] of [[PIT.x0 - 3, PIT.z0 - 3], [PIT.x0 + 6, PIT.z1 + 3], [PIT.x1 + 2, PIT.z0 - 4]]) kit.person(scene, [x, LY, z]);

  // ---------------- people on the quay (holding their noses) ----------------
  const quayFolk = [];
  const rQ = rng(44);
  for (let n = 0; n < 18; n++) {
    const p = kit.person(scene, [0, LY, 0]); p.children[0].material = kit.mat([0x3a3f4a, 0x5a3a2a, 0x2f3f5f, 0x6a5a48, 0x4a2f3a][n % 5]);
    kit.box(p, [0.52, 0.12, 0.52], 0x1e1e1e, [0, 1.66, 0]); kit.box(p, [0.32, 0.3, 0.32], 0x1e1e1e, [0, 1.72, 0]);
    const arm = kit.box(p, [0.1, 0.5, 0.1], 0x1a1a1a, [0.12, 1.02, 0.17]); arm.rotation.set(0.6, 0, 0.7);
    quayFolk.push({ p, x0: -150 + rQ() * 110, v: (rQ() < 0.5 ? -1 : 1) * (0.7 + rQ() * 0.5), z: RN - 1.2 - rQ() * 2.2, ph: rQ() * 7 });
  }

  // ---------------- stink waves, tide patches, boats ----------------
  const wT = waveTex();
  const stinkMat = new THREE.MeshBasicMaterial({ map: wT, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const stinks = [];
  const rS = rng(66);
  for (let n = 0; n < 46; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 5.2), stinkMat.clone()); m.visible = false; scene.add(m); stinks.push({ m, x: -330 + rS() * 280, z: n % 2 ? -18 + rS() * 26 : -29 + rS() * 3, ph: rS(), sp: 0.35 + rS() * 0.2 }); }
  const blobs = [];
  const rB = rng(71);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 9), murkMat); m.rotation.x = -Math.PI / 2; m.scale.set(6 + rB() * 7, 3 + rB() * 4, 1); m.visible = false; scene.add(m); blobs.push({ m, x: 110 + rB() * 90, z: -22 + rB() * 44 }); }
  const boats = [];
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xa8553a, roughness: 0.8, side: THREE.DoubleSide });
  for (let n = 0; n < 7; n++) {
    const b = new THREE.Group(); scene.add(b);
    kit.box(b, [9, 1.4, 3], [0x3a2a20, 0x2a2a2a, 0x4a3a2a][n % 3], [0, -0.4, 0]);
    if (n % 3 === 2) { kit.box(b, [3, 1.8, 2.4], 0xe8e2d6, [0, 1.0, 0]); kit.box(b, [0.7, 2.6, 0.7], 0x2a2a2a, [0, 2.8, 0]); }
    else { kit.box(b, [0.2, 10, 0.2], 0x3a2a20, [0.5, 1, 0]); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0.5, 2, 0, 0.5, 10.5, 0, -3.6, 2, 0], 3)); sg.computeVertexNormals(); b.add(new THREE.Mesh(sg, sailMat)); }
    boats.push({ b, x0: -500 + n * 150, z: 14 + (n % 3) * 6, v: (n % 2 ? 1 : -1) * (2.2 + n * 0.25) });
  }

  // ---------------- street sewer network (finale glow) ----------------
  const net = [];
  for (const side of [-1, 1]) {
    DRX.forEach(x => net.push({ p: [x, 3.4, side * 168], s: [0.7, 0.4, 262], d: 30 }));
    for (let k = 0; k < 8; k++) { const z = side * (40 + k * 36); net.push({ p: [-90, 3.4, z], s: [1020, 0.4, 0.7], d: Math.abs(z) }); }
  }
  const netIM = instBoxes(scene, glowMat, net, false); netIM.visible = false;

  // ---------------- Gus + clothes peg ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const peg = new THREE.Group(); head.add(peg);
  const PEG0 = V3(0.36, 0.17, 0);
  for (const s of [-1, 1]) { const j = kit.box(peg, [0.09, 0.46, 0.06], 0, [0, -0.1, s * 0.075], { material: pegMat }); j.rotation.x = -s * 0.08; }
  { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12), kit.mat(0x9aa0a6)); sp.position.set(0, 0.14, 0); peg.add(sp); }
  peg.position.copy(PEG0);
  const G1 = V3(-40, PAR, EWZ - 0.5);
  const GF = V3(12, PAR, EWZ - 0.5);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    millions: wAt(/^million/i, 0, 1.4), smell0: wAt(/^smell/i, 0, 4.6),
    y1858: wAt(/^(1858|eighteen)/i, 1, T0(1) + 0.8), stink: wAt(/^stink/i, 1, T1(1) - 0.4),
    further: wAt(/^further/i, 2, T1(2) - 0.6), longer: wAt(/^longer/i, 2, T0(2) + 1.6),
    tidal: wAt(/^tidal/i, 3, T0(3) + 1.5), back: wAt(/^back/i, 3, T0(3) + 3.1),
    y1859: wAt(/^(1859|eighteen)/i, 4, T0(4) + 1.0), stop: wAt(/^stop/i, 4, T0(4) + 2.2),
    brick: wAt(/^brick/i, 5, T0(5) + 0.6), inter: wAt(/^intercept/i, 5, T1(5) - 1.0),
    every: wAt(/^every/i, 6, T0(6)), east: wAt(/^east/i, 6, T1(6) - 0.5),
    push: wAt(/^push/i, 7, T0(7) + 1.4), slope: wAt(/^slope/i, 7, T1(7) - 1.0),
    pumping: wAt(/^pumping/i, 8, T0(8) + 1.4), forty: wAt(/^(40|forty)/i, 8, T0(8) + 3.0), outfalls: wAt(/^out/i, 8, T1(8) - 1.4),
    room: wAt(/^room/i, 9, T0(9) + 2.0), river9: wAt(/^river/i, 9, T1(9) - 0.5),
    wallW: wAt(/^wall/i, 10, T0(10) + 0.5), embk: wAt(/^embank/i, 10, T0(10) + 1.0), inside: wAt(/^inside/i, 10, T1(10) - 0.6),
    road: wAt(/^road/i, 11, T0(11) + 1.0), railway: wAt(/^railway/i, 11, T1(11) - 0.8),
    peg: wAt(/^peg/i, 12, T0(12) + 1.5),
    unclip: wAt(/^unclip/i, 13, T0(13) + 0.15), sniff: wAt(/^sniff/i, 13, T0(13) + 1.5), clips: wAt(/^clips/i, 13, T0(13) + 2.0), case13: wAt(/^case/i, 13, T1(13) - 0.3),
    doubled: wAt(/^doubled/i, 14, T0(14) + 2.3), case14: wAt(/^case/i, 14, T1(14) - 0.3),
    copes: wAt(/^copes/i, 15, T1(15) - 0.6),
    m82: wAt(/^(82|eighty)/i, 16, T0(16) + 1.4), m1100: wAt(/^(1|eleven)/i, 16, T0(16) + 3.8),
  };
  Hh(lbl('CITY OF MILLIONS', WRM), wn.millions - 0.15, T0(1), 0, YA, 0.11);
  Hh(lbl('STOP THE SMELL!', ORG), wn.smell0 - 0.3, T0(1), 0, YB, 0.11);
  Hh(lbl('SUMMER 1858', YEL), wn.y1858 - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('THE GREAT STINK', GRN), wn.stink - 0.35, T0(2), 0, YB, 0.11);
  Hh(lbl('LONGER PIPES?', WRM), wn.longer - 0.2, T0(3), 0, YA, 0.12);
  Hh(lbl('TIDAL RIVER', BLU), wn.tidal - 0.2, T0(4), 0, YA, 0.12);
  Hh(lbl('BACK IT COMES!', ORG), wn.back - 0.3, T0(4), 0, YB, 0.11);
  Hh(lbl('FROM 1859', YEL), wn.y1859 - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('CATCH THEM FIRST', GRN), wn.stop - 0.1, T0(5), 0, YB, 0.11);
  Hh(lbl('INTERCEPTING SEWERS', YEL), wn.inter - 0.2, T0(6), 0, YA, 0.1);
  Hh(lbl('ALL FLOWING EAST', BLU), wn.east - 0.6, T0(7), 0, YA, 0.1);
  Hh(lbl('GENTLE SLOPE', YEL), wn.slope - 0.2, T0(8), 0, YA, 0.12);
  Hh(lbl('GRAVITY DOES IT', GRN), wn.slope + 0.4, T0(8), 0, YB, 0.11);
  Hh(lbl('PUMPING STATION', WRM), wn.pumping - 0.1, T0(9), 0, YA, 0.11);
  Hh(lbl('LIFT ≈ 40 FT', YEL), wn.forty - 0.15, T0(9), 0, YB, 0.12);
  Hh(lbl('NO ROOM TO DIG', ORG), wn.room - 0.3, T0(10), 0, YA, 0.11);
  Hh(lbl('BUILD IN THE RIVER', YEL), wn.river9 - 0.4, T0(10), 0, YB, 0.1);
  Hh(lbl('THE EMBANKMENT', YEL), wn.embk - 0.1, T0(11), 0, YA, 0.11);
  Hh(lbl('SEWER INSIDE', GRN), wn.inside - 0.3, T0(11), 0, YB, 0.11);
  Hh(lbl('ROAD ON TOP', WRM), wn.road - 0.2, T0(12), 0, YA, 0.11);
  Hh(lbl('RAILWAY BESIDE', BLU), wn.railway - 0.4, T0(12), 0, YB, 0.11);
  Hh(lbl('CLOTHES PEG: ON', WRM), wn.peg - 0.2, T0(13), 0, YA, 0.11);
  Hh(lbl('sniff...', GRN), wn.sniff - 0.2, wn.clips, 0, YA, 0.1);
  Hh(kit.bubble(scene, 'Still smells.', [0, 0, 0], 1), wn.case13 - 0.6, T0(14), 0.0, 0.62, 0.12);
  Hh(lbl('PIPES × 2', YEL), wn.doubled - 0.1, T0(15), 0, YA, 0.13);
  Hh(lbl('JUST IN CASE', WRM), wn.case14 - 0.5, T0(15), 0, YB, 0.1);
  Hh(lbl('STILL COPING', GRN), wn.copes - 0.4, T0(16), 0, YA, 0.12);
  Hh(lbl('82 MILES MAIN', YEL), wn.m82 - 0.1, T0(17), 0, YA, 0.11);
  Hh(lbl('1,100 MILES STREET', BLU), wn.m1100 - 0.1, T0(17), 0, YB, 0.1);
  Hh(lbl("LONDON'S SEWERS"), T0(17) + 0.3, END + 1, 0, 1.3, 0.11);
  Hh(lbl('+ the Thames Embankment', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, 200, z + 140); sun.target.updateMatrixWorld(); };
  const ghostK = t => {
    const land = (t >= T0(SN.fix) + 0.2 && t < T0(SN.twist)) ? prog(t, T0(SN.fix) + 0.2, 0.6) : (t >= T0(SN.finale) && t < T0(SN.reveal)) ? prog(t, T0(SN.finale) - 0.2, 0.8) : 0;
    const fl = (t >= wn.embk + 0.6 && t < T0(SN.gag1)) ? prog(t, wn.embk + 0.6, 0.6) : (t >= T0(SN.copes) && t < T0(SN.reveal)) ? 1 : 0;
    return { land, fl };
  };
  const setGhost = (m, k) => { const op = lerp(1, 0.1, k); if (Math.abs(m.opacity - op) > 1e-3) { m.opacity = op; m.depthWrite = op > 0.99; m.needsUpdate = true; } };
  const interK = t => t < T0(SN.fix) ? 0 : t < T0(SN.dig) ? prog(t, T0(SN.fix) + 0.6, D(SN.fix) - 1.0, ease.inOut) : 1; // south one sliding in (S4)
  const digK = t => t < T0(SN.dig) ? 0 : prog(t, T0(SN.dig) + 0.1, D(SN.dig) - 0.3, ease.linear);           // north lines built (S5)
  const wallK = t => t < T0(SN.wall) ? 0 : prog(t, T0(SN.wall) + 0.05, 1.4, ease.out);
  const fillK = t => t < T0(SN.wall) ? 0 : prog(t, T0(SN.wall) + 1.2, 1.2, ease.inOut);
  const ncK = t => t < T0(SN.wall) ? 0 : prog(t, wn.inside - 1.4, 1.3, ease.inOut);
  const roadK = t => t < T0(SN.road) ? 0 : prog(t, T0(SN.road) + 0.2, 0.8, ease.out);
  const clean = t => prog(t, wn.every + 0.2, 2.6, ease.inOut);
  const modern = t => t >= T0(SN.copes);
  let lastNetK = '';
  on(t => {
    const gold = t >= T0(SN.reveal) - 0.3 ? prog(t, T0(SN.reveal) - 0.3, 1.4) : (t >= T0(SN.stink) && t < T0(SN.naive)) ? 0.28 : 0;
    setGolden(gold);
    scene.fog.near = 380; scene.fog.far = 1500;
    rTex.offset.set(t * 0.012 + (t >= T0(SN.tide) && t < T0(SN.fix) ? 0.06 * Math.sin((t - T0(SN.tide)) * 1.4) : 0), t * 0.01);
    const cl = clean(t);
    waterMat.color.copy(MURK).lerp(CLEAN, cl);
    chT.offset.set(-t * 0.36, 0);
    const gk = ghostK(t); setGhost(landMat, gk.land); setGhost(fillMat, gk.fl); setGhost(roadMat, gk.fl); setGhost(walkMat, gk.fl);
    // sun follows the action
    if (t >= T0(SN.pump) && t < T0(SN.twist)) focusSun(STA.x + 40, -50); else if (t >= T0(SN.dbl) && t < T0(SN.copes)) focusSun(-65, 59); else if (t >= T0(SN.finale) && t < T0(SN.reveal)) focusSun(-60, -40); else focusSun(lerp(-200, 0, clamp(t / 40)), -20);

    // boats, bridge carriages
    boats.forEach(o => { const x = -700 + (((o.x0 + o.v * t) % 1400) + 1400) % 1400; o.b.position.set(x, 0.4, o.z); o.b.rotation.y = o.v > 0 ? 0 : Math.PI; o.b.visible = !(t >= T0(SN.gag1) && t < T0(SN.dbl) && Math.abs(x - G1.x) < 30) && !(t >= T0(SN.follow) - 0.1 && Math.abs(x - GF.x) < 40); });
    bridgeCarts.forEach(o => { const z = -36 + (((o.z0 + o.d * 4.5 * t) % 72) + 72) % 72; o.c.position.set(o.bx + (o.d > 0 ? 2.5 : -2.5), 7.2, z); o.c.rotation.y = o.d > 0 ? -Math.PI / 2 : Math.PI / 2; });

    // old drains: stubs and outflow streams
    const pipesOut = t >= T0(SN.naive) && t < T0(SN.fix);
    stubs.forEach(o => {
      let vis = true;
      if (o.side > 0) vis = t < T0(SN.fix) || (t < T0(SN.dig) && SW.curve && (o.x + 460) / 1100 > interK(t));
      else vis = t < T0(SN.dig) + (o.x + 460) / 1100 * (D(SN.dig) - 0.3);
      o.s.visible = vis; o.s.userData.ring.visible = vis;
    });
    streams.forEach(o => {
      const ext = pipesOut && o.side < 0 && exts.some(e => e.x === o.x);
      const flowing = o.side > 0 ? (t < T0(SN.fix) || (t < T0(SN.dig) && (o.x + 460) / 1100 > interK(t))) : (t < T0(SN.east));
      o.st.visible = flowing && !(ext);
      if (o.st.visible) { o.st.scale.y = 1 + 0.08 * Math.sin(t * 9 + o.x); o.st.position.z = o.z0 + 0.05 * Math.sin(t * 7 + o.x); }
    });
    // naive extensions out into the river
    exts.forEach((e, i) => {
      e.g.visible = pipesOut;
      if (!pipesOut) return;
      const k = prog(t, T0(SN.naive) + 0.4 + i * 0.12, 1.2, ease.out);
      const z0 = RN - 0.2, z1 = lerp(RN - 0.2, EXT_END, k);
      e.p.position.set(e.x, 1.5, (z0 + z1) / 2); e.p.scale.z = Math.max(0.01, z1 - z0);
      e.piles.forEach((pl, j) => { const z = RN - 0.2 + (j + 1) * (EXT_END - RN) / 4.5; pl.visible = z < z1; pl.position.set(e.x, -1.2, z); });
      const st = streams.find(o => o.side < 0 && o.x === e.x);
      if (!e.out) { e.out = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.5, 0.3), streamMat); e.g.add(e.out); }
      e.out.position.set(e.x, 0.75, z1 + 0.4); e.out.scale.y = 1 + 0.08 * Math.sin(t * 9 + i);
    });
    // tide patches
    const tideOn = t >= T0(SN.tide) && t < T0(SN.fix);
    blobs.forEach((b, i) => { b.m.visible = tideOn; if (tideOn) { const u = t - T0(SN.tide); b.m.position.set(b.x - 34 * Math.sin(u * 1.25) + 1.5 * Math.sin(u * 3 + i), 0.08, b.z + 1.2 * Math.sin(u * 2 + i)); b.m.rotation.z = 0.3 * Math.sin(u + i); } });
    // stink waves
    const stinkOn = t < T0(SN.naive) + 0.2;
    stinks.forEach((s, i) => {
      const vis = stinkOn && (t >= T0(SN.stink) || i % 2 === 0);
      s.m.visible = vis; if (!vis) return;
      const u = (s.ph + t * s.sp) % 1;
      s.m.position.set(s.x + 0.8 * Math.sin(t * 2 + i), 1.6 + u * 8, s.z);
      s.m.rotation.set(0, Math.atan2(camera.position.x - s.m.position.x, camera.position.z - s.m.position.z), 0.15 * Math.sin(t * 3 + i));
      s.m.material.opacity = Math.sin(u * Math.PI) * 0.9;
    });
    // quay folk
    quayFolk.forEach((o, n) => { const x = o.x0 + o.v * t; o.p.position.set(x, LY + Math.abs(Math.sin(t * 6 + o.ph)) * 0.04, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; o.p.visible = t < T0(SN.wall); });

    // intercepting sewers
    setGrow(SW, t < T0(SN.fix) ? 0 : t < T0(SN.dig) ? interK(t) : 1);
    setGrow(NW, digK(t) * 2.2); setGrow(NE, clamp(digK(t) * 1.6 - 0.4));
    setGrow(NC, ncK(t));
    const flowOn = (t >= wn.every - 0.1 && t < T0(SN.slope)) || (t >= T0(SN.pump) && t < T0(SN.twist)) || (t >= T0(SN.copes) && t < T0(SN.reveal)) || (t >= wn.inside - 0.2 && t < T0(SN.gag1));
    chevs.forEach(c => setChevs(c, t, flowOn && (c.T !== NC || ncK(t) > 0.99) ? 1 : 0));
    setChevs(outFlow, t, t >= T0(SN.pump) && t < T0(SN.twist) ? 1.2 : 0, 0.6);
    const inTun = t >= T0(SN.slope) && t < T0(SN.pump);
    chan.visible = inTun; tunLight.intensity = inTun ? 7 : 0;
    // pumping station: beam rocks, steam puffs, the column lifts
    beamPiv.rotation.z = 0.22 * Math.sin(t * 2.6); rod1.position.y = -4 + 0.9 * Math.sin(t * 2.6); flyW.rotation.z = t * 2.6;
    puffs.forEach((p, i) => { const u = (p.ph + t * 0.18) % 1; p.m.position.set(chimney.position.x + u * 14, chimney.position.y + 23 + u * 16, chimney.position.z + u * 5); p.m.scale.setScalar(1.5 + u * 5); p.m.visible = u > 0.03; });
    const lift = t < T0(SN.pump) ? 0.05 : prog(t, wn.forty - 1.6, 1.8, ease.inOut);
    col.scale.y = 0.2 + lift * 14.6; col.position.y = LY - 3.5;
    outStream.visible = t >= T0(SN.pump) && t < T0(SN.twist) + 0.01 ? true : t >= T0(SN.east);
    outStream.scale.y = 3 + 0.2 * Math.sin(t * 8);

    // embankment build
    const wk = wallK(t), fk = fillK(t), rk = roadK(t);
    emb.visible = t >= T0(SN.wall);
    wall.position.y = (LY - 3) / 2 - (1 - wk) * 9; parapet.position.y = LY + 0.5 - (1 - wk) * 9;
    parapet.visible = wk > 0.9; lamps.forEach(l => (l.visible = t >= T0(SN.road))); treeG.visible = t >= T0(SN.road);
    fill.visible = fk > 0.002; fill.scale.y = Math.max(0.01, fk); fill.position.y = -3 + 3.5 * fk;
    road.visible = walkway.visible = rk > 0.01; road.scale.x = walkway.scale.x = Math.max(0.01, rk);
    rail.visible = t >= T0(SN.road) && t < T0(SN.gag1);
    train.position.x = EX1 - 10 - ((t - T0(SN.road)) * 18) % (EL + 40);
    wharf.visible = t < T0(SN.wall) + 1.4;
    embWater.visible = !(t >= T0(SN.wall) + 2.4);
    marks.forEach((m, i) => { m.visible = t >= wn.river9 - 0.8 && t < T0(SN.wall) + 0.4; if (m.visible) m.scale.y = 1 + 0.5 * Math.sin(t * 8 + i * 0.4); });
    lamps.forEach(l => (l.children[2].material.emissiveIntensity = gold * 1.2));
    const xs = (x0, v, span) => EX0 + 6 + (((x0 + v * t) % span) + span) % span;
    embCarts.forEach((o, n) => { o.c.visible = t >= T0(SN.road) + 0.6 && !modern(t); if (o.c.visible) { o.c.position.set(xs(o.x0, o.d * 4, EL - 16), LY + 0.1, o.d > 0 ? -25.2 : -21.4); o.c.rotation.y = o.d > 0 ? 0 : Math.PI; } });
    cars.forEach(o => { o.c.visible = modern(t) && t < T0(SN.finale) + 2 || t >= T0(SN.reveal); if (o.c.visible) { o.c.position.set(xs(o.x0, o.d * 9, EL - 16), LY + 0.1, o.d > 0 ? -25.2 : -21.4); o.c.rotation.y = o.d > 0 ? 0 : Math.PI; o.c.visible = !(t >= T0(SN.follow) - 0.1 && Math.abs(o.c.position.x - GF.x) < 6); } });
    towers.visible = modern(t);

    // pit tunnel doubles
    const dk = t < T0(SN.dbl) ? 0 : prog(t, wn.doubled - 0.1, 1.0, ease.back);
    const rr = R * (1 + dk);
    tunEnd.scale.set(1, rr, rr); rim.scale.set(1, rr, rr);
    pWorker.position.set(PIT.x0 + 12.5, PCY - rr + 0.08, PZ);
    pitCrew.forEach((p, i) => { p.rotation.y = Math.PI / 2 + 0.3 * Math.sin(t * 1.4 + i); });
    boom.rotation.y = -2.4 + 0.25 * Math.sin(t * 0.7);

    // network glow
    const nOn = t >= T0(SN.finale) - 0.2 && t < T0(SN.reveal);
    netIM.visible = nOn;
    if (nOn) {
      const key = Math.floor(t * 30);
      if (key !== lastNetK) {
        lastNetK = key;
        net.forEach((o, i) => {
          const k = prog(t, T0(SN.finale) + 0.1 + (o.d / 330) * 3.2, 0.6, ease.out);
          if (k < 0.002) { netIM.setMatrixAt(i, ZERO); return; }
          _o.position.set(...o.p); _o.rotation.set(0, 0, 0); _o.scale.set(o.s[0] > 5 ? o.s[0] * k : o.s[0], o.s[1], o.s[2] > 5 ? o.s[2] * k : o.s[2]);
          if (o.s[2] > 5) _o.position.z = Math.sign(o.p[2]) * (37 + (o.s[2] * k) / 2);
          _o.updateMatrix(); netIM.setMatrixAt(i, _o.matrix);
        });
        netIM.instanceMatrix.needsUpdate = true;
      }
    }

    // ---- Gus ----
    let gOn = false;
    gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); peg.position.copy(PEG0); peg.rotation.set(0, 0, 0); peg.visible = true;
    if (t >= T0(SN.gag1) && t < T0(SN.dbl)) {
      gOn = true; gus.scale.setScalar(0.62); fold();
      gus.position.copy(G1);
      gus.rotation.y = -1.0 + 0.15 * Math.sin(t * 0.9);                 // facing out over the river, toward the camera side
      if (t < T0(SN.gag2)) {
        head.rotation.set(0, 0.5 * Math.sin(t * 4.2), 0.1 * Math.sin(t * 6));    // nervous glances
        gus.position.y += Math.abs(Math.sin(t * 5)) * 0.03;
      } else {
        const sh = t < wn.unclip + 0.3 ? 0.35 * Math.sin((t - T0(SN.gag2)) * 30) * prog(t, T0(SN.gag2), 0.1) : 0;
        const off = prog(t, wn.unclip + 0.1, 0.35, ease.out) * (1 - prog(t, wn.clips - 0.05, 0.3, ease.in));
        peg.position.set(PEG0.x + 0.5 * off, PEG0.y + 1.1 * off, 0.25 * off); peg.rotation.set(off * 3.0, 0, off * 2.2);
        const sn = prog(t, wn.sniff - 0.4, 0.3) * (1 - prog(t, wn.clips - 0.3, 0.3));
        head.rotation.set(sh, 0.12 * Math.sin(t * 22) * sn, 0.4 * sn);
        const blink = prog(t, wn.clips + 0.2, 0.25, ease.back);
        gus.position.y += 0.1 * sn * Math.abs(Math.sin(t * 14));
        if (t > wn.clips + 0.3) head.rotation.set(0, -0.5 * blink, -0.1);    // looks at us, deadpan
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-2.0 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), 0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(1.5, 0.95, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };   // camera out over the river from Gus
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const inT = t >= T0(SN.slope) && t < T0(SN.pump); const a = inT ? 0.4 : 1; cam.rotateY(a * (0.007 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3))); cam.rotateX(a * 0.006 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => { if (t >= T0(SN.slope) && t < T0(SN.pump)) { tunLight.position.copy(cam.position).add(V3(0, 0.3, 0)); } });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-345, 2.2, -22.2], [-295, 2.5, -22.4], [-245, 2.8, -22.6], [-195, 3.2, -22.3], [-150, 4.2, -21.5]]);
  const hookLook = cat([[-322, 2.0, -28.5], [-272, 2.3, -29], [-222, 2.6, -29], [-172, 3.2, -29], [-128, 4.2, -28.5]]);
  const embPath = cat([[-30, 14, -7], [0, 12, -2], [30, 40, 10], [50, 130, 70], [40, 230, 130]]);
  const embLook = cat([[-5, 0, -23], [20, 2.5, -24], [30, 0, -40], [10, 0, -60], [-10, 0, -70]]);
  dir
    // S0 hook: skim the murky river along the north quay, under the first bridge, past pouring drains
    .follow(T0(0), (t, u) => { const k = ease.cruise(u), x = lerp(-385, -110, k), y = lerp(2.0, 3.0, k); return { pos: [x, y, -22.6], look: [x + 9, y - 0.5, -31] }; }, { fov: 80 })
    // S1 along the quay: people holding their noses, stink rising off the water
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-150, -108, k), lerp(6.0, 7.5, k), lerp(-21, -23, k)], look: [lerp(-130, -92, k), lerp(5.0, 5.6, k), -31] }; }, { fov: 64 })
    // S2 over the river looking at the north bank as pipes telescope out toward the camera
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-34, -8, k), lerp(9.5, 7.0, k), lerp(9, 2, k)], look: [lerp(-30, -10, k), 1, -22] }; }, { fov: 62 })
    // S3 high over the bridge: murky patches slosh back and forth with the tide
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(100, 128, k), lerp(16, 12, k), lerp(18, 8, k)], look: [BR2, 0, -2] }; }, { fov: 64 })
    // S4 south bank cut-away: the first intercepting sewer slides along across the old drain ends
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-110, -50, k), lerp(18, 15, k), lerp(24, 27, k)], look: [lerp(-90, -30, k), 0.5, 42] }; }, { fov: 64 })
    // S5-S6 high along the river: both banks' sewers are built, then everything flows east
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-430, -255, k), lerp(17, 13, k), lerp(-11, -14, k)], look: [lerp(-398, -220, k), 0, -42] }; }, { fov: 66 })
    // S7 ride inside the north tunnel, downhill to the east
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), x = lerp(-420, -350, k); return { pos: [x, sewY(x) + 0.25, -36 + 0.25 * Math.sin(t * 1.3)], look: [x + 12, sewY(x + 12) - 0.25, -36] }; }, { fov: 74 })
    // S8 the pumping station, the lift up the riser, along the raised outfall sewer
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(408, 452, k), lerp(22, 29, k), lerp(-22, -15, k)], look: [lerp(446, 482, k), lerp(6, 10, k), -64] }; }, { fov: 64 })
    // S9 the crowded north bank: wharves and warehouses right to the water; the new wall line appears
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-95, -45, k), lerp(16, 11, k), lerp(-2, -6, k)], look: [lerp(-70, -20, k), 5, -34] }; }, { fov: 64 })
    // S10 low over the water alongside the rising wall; fill pours in, sewer appears inside
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-110, -55, k), lerp(9, 13, k), lerp(-2, -1, k)], look: [lerp(-85, -30, k), 0, -21] }; }, { fov: 62 })
    // S11 the road, carriages and the railway tunnel with its train
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-20, 15, k), lerp(18, 15, k), lerp(-6, -8, k)], look: [lerp(0, 35, k), 0, -24] }; }, { fov: 64 })
    // S12-S13 close on Gus on the parapet, slow arc
    .follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(0.45, 1.75, k), Rr = lerp(3.0, 2.2, k); return { pos: [G1.x + Math.cos(a) * Rr, G1.y + lerp(1.3, 0.6, k), G1.z + Math.sin(a) * Rr], look: [G1.x, G1.y + 0.55, G1.z] }; }, { fov: 52 })
    // S14 in the construction pit, facing the tunnel end as it doubles
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(PIT.x1 - 4, PIT.x1 - 12, k), lerp(1.2, 0.0, k), PZ + lerp(-4, 3, k)], look: [PIT.x0 + 13, PCY + 0.6, PZ] }; }, { fov: 70 })
    // S15-S16 along the Embankment today (sewer flowing in the cut-away), then up over the whole city
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: embPath.getPoint(k).toArray(), look: embLook.getPoint(k).toArray() }; }, { fov: 62 })
    // S17 golden hour sweep along the Embankment from the river
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-155, -50, k), lerp(12, 8, k), lerp(9, 3, k)], look: [lerp(-110, 0, k), 5, -20] }; }, { fov: 60 })
    // S18 Gus on the parapet, camera gliding toward him from over the river
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.millions, wn.y1858, wn.stink, wn.tidal, wn.y1859, wn.inter, wn.east, wn.forty, wn.room, wn.embk, wn.railway, wn.case13, wn.doubled, wn.m82, wn.m1100, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.unclip + 0.1, type: 'pop' }, { t: wn.clips + 0.25, type: 'thud' }, { t: wn.case13, type: 'ding' }, { t: T0(SN.wall) + 1.3, type: 'thud' }, { t: wn.doubled + 0.2, type: 'thud' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    const inTun = t >= T0(SN.slope) && t < T0(SN.pump);
    const inPitShot = t >= T0(SN.dbl) && t < T0(SN.copes);
    if (inTun) { const r = Math.hypot(p.y - sewY(p.x), p.z + 36); return r < R - 0.35 ? null : 'tunnel wall'; }
    if (inPitShot && p.x > PIT.x0 + 0.5 && p.x < PIT.x1 - 0.5 && p.z > PIT.z0 + 0.5 && p.z < PIT.z1 - 0.5 && p.y > -2.5) {
      const r = Math.hypot(p.y - PCY, p.z - PZ); if (p.x < PIT.x0 + 14.2 && r > R * 2 - 0.3) return 'tunnel end'; return null;
    }
    if (p.y < 0.6) return 'water';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    if (t >= T0(SN.wall) && p.x > EX0 - 1 && p.x < EX1 + 1 && p.z < EWZ + 0.5 && p.z > RN - 1 && p.y < PAR + 4.5) return 'embankment';
    if (gus.visible && p.distanceTo(gus.position) < 1.0) return 'gus';
    for (const b of boats) if (b.b.visible && Math.abs(p.x - b.b.position.x) < 6 && Math.abs(p.z - b.b.position.z) < 3 && p.y < 12) return 'boat';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`sewers: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`sewers: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`sewers: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Confederation Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x runs New Brunswick (−) -> Prince Edward Island (+), sea ice drifts along +z. 1 unit ≈ 2 m (cars and people enlarged).
import { withFollow, liveLabel, colorMesh, colorGeo, vcMat, beam, ship, truck, tug, ferry, girderGeo, roadGeo, floeGeo, floatingCrane } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  scene.fog.near = 450; scene.fog.far = 2100;

  // ---------------- layout ----------------
  const SP = 125, NP = 21, PX = k => -1250 + SP * k;       // piers
  const GL = 95, DL = 30, DW = 7;                           // main girder, drop-in, deck width
  const dMain = u => 2.5 + 4.5 * (1 - u) * (1 - u);
  const HP = 8, GP = 5, CP = 15, XN = 62.5;                 // hero pier, Gus pier, crane pier, navigation span centre
  const SHORE = 1310;
  const curveK = t => prog(t, T0(16) + 0.5, 3.0, ease.inOut);
  const riseK = t => prog(t, T0(14) + 0.2, 2.2, ease.inOut);
  const zc = (x, t) => Math.abs(x) > 1250 ? 0 : curveK(t) * 60 * Math.sin(Math.PI * x / 1250);
  const dzc = (x, t) => Math.abs(x) > 1250 ? 0 : curveK(t) * 60 * Math.PI / 1250 * Math.cos(Math.PI * x / 1250);
  const bump = x => 1 - sm((Math.abs(x - XN) - 90) / 330);
  const deckY = (x, t) => 20 + 10 * riseK(t) * bump(x);
  const appearT = k => T0(1) - 0.7 + k * 0.17;
  const buildZone = t => t >= T0(8) && t < T0(13);           // east end under construction

  // ---------------- water + ice ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), kit.mat(0x5f9fc0, { roughness: 0.3, metalness: 0.1 }));
  water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const iceCols = [0xf4f8fa, 0xe6eff4, 0xdbe8ef, 0xeef4f7];
  const zones = [];                                         // per-frame clear zones {a:[x,z], b:[x,z], r}
  const pierLane = x => { const k = Math.round((x + 1250) / SP); return k >= 0 && k < NP ? Math.abs(x - PX(k)) : 999; };
  const heroLane = x => Math.min(Math.abs(x - PX(HP)), Math.abs(x - PX(GP)));
  const floes = [];
  {
    const r = rng(11);
    const NV = 8, geos = [...Array(NV)].map((_, i) => floeGeo(101 + i * 37, 1, 6 + (i % 4)));
    const lists = geos.map(() => []);
    for (let i = 0; i < 11000; i++) {
      const rad = 3 + Math.pow(r(), 1.5) * 20;
      let x = -1300 + r() * 2600;
      if (rad > 11 && pierLane(x) < rad + 9) continue;
      const hero = heroLane(x) < rad + 20;
      lists[i % NV].push({ x, z0: -800 + r() * 1600, v: 7 + r() * 2, rad, th: 0.35 + r() * 0.35, ry: r() * 6.3, hero });
    }
    // brash: small chunks everywhere (texture)
    const bl = [];
    for (let i = 0; i < 15000; i++) { const x = -1300 + r() * 2600; bl.push({ x, z0: -800 + r() * 1600, v: 7 + r() * 2, rad: 0.7 + r() * 1.8, th: 0.3, ry: r() * 6.3, hero: heroLane(x) < 22 }); }
    // dense local ice around the two close-up piers (wraps in its own short z range)
    for (const [pk, zcen] of [[HP, 0], [GP, -60], [16, 0]]) {
      for (let i = 0; i < 700; i++) { const rad = 1.6 + Math.pow(r(), 1.6) * 6, x = PX(pk) - 75 + r() * 150; lists[i % NV].push({ x, z0: -800 + r() * 1600, v: 7 + r() * 2, rad, th: 0.35 + r() * 0.3, ry: r() * 6.3, hero: pk !== 16 && Math.abs(x - PX(pk)) < rad + 20, zr: [zcen - 190, zcen + 190] }); }
      for (let i = 0; i < 1600; i++) { const x = PX(pk) - 75 + r() * 150; bl.push({ x, z0: -800 + r() * 1600, v: 7 + r() * 2, rad: 0.6 + r() * 1.5, th: 0.3, ry: r() * 6.3, hero: pk !== 16 && Math.abs(x - PX(pk)) < 22, zr: [zcen - 190, zcen + 190] }); }
    }
    lists.push(bl); geos.push(floeGeo(999, 1, 5));
    lists.forEach((L, i) => {
      const m = new THREE.InstancedMesh(geos[i], kit.mat(iceCols[i % 4], { roughness: 0.6 }), L.length);
      m.receiveShadow = true; m.frustumCulled = false; scene.add(m); floes.push({ m, L });
    });
  }
  const _o = new THREE.Object3D();
  const heroWin = { on: false, z: 0, half: 0 };               // hides ambient floes around a hero sheet
  const zoneHide = (x, z, rad) => {
    let k = 1;
    for (const zn of zones) {
      const [ax, az] = zn.a, [bx, bz] = zn.b, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const u = clamp(((x - ax) * dx + (z - az) * dz) / L2), px = ax + u * dx, pz = az + u * dz;
      const d = Math.hypot(x - px, z - pz) - zn.r - rad;
      k = Math.min(k, sm(d / 6));
    }
    return k;
  };
  on(t => floes.forEach(({ m, L }) => {
    L.forEach((f, i) => {
      const z = f.zr ? wrap(f.z0 + f.v * t, f.zr[0], f.zr[1]) : wrap(f.z0 + f.v * t, -800, 800);
      let k = zoneHide(f.x, z, f.rad);
      if (f.hero && heroWin.on) k = Math.min(k, sm((Math.abs(z - heroWin.z) - heroWin.half - f.rad) / 6));
      let fx = f.x;
      if (f.pk === undefined) { f.pk = clamp(Math.round((f.x + 1250) / SP), 0, NP - 1); f.side = f.x >= PX(f.pk) ? 1 : -1; }
      { const d = Math.abs(f.x - PX(f.pk)), need = f.rad + 8.5 - d; if (need > 0) { const dz = z - zc(PX(f.pk), t); fx += f.side * need * Math.exp(-(dz * dz) / (2 * (14 + f.rad) ** 2)); } }
      _o.position.set(fx, 0, z); _o.rotation.set(0, f.ry + t * 0.01 * (i % 3 - 1), 0);
      const s = Math.max(0.001, f.rad * k); _o.scale.set(s, f.th * (k > 0.01 ? 1 : 0.001), s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }));

  // ---------------- land: New Brunswick (west), Prince Edward Island (east) ----------------
  const landBox = (x0, x1, z0, z1, top, c) => kit.box(scene, [x1 - x0, top + 20, z1 - z0], c, [(x0 + x1) / 2, -20, (z0 + z1) / 2]);
  landBox(-3000, -SHORE, -3000, 3000, 3, 0xd8cfb8);
  kit.plane(scene, [1600, 6000], 0x9cc77a, [-SHORE - 830, 3.02, 0]);
  const RED = 0xb35a3c;
  landBox(SHORE, 3000, -150, 3000, 9, RED); landBox(1650, 3000, -3000, -150, 9, RED); landBox(SHORE, 1650, -3000, -380, 9, RED);
  kit.plane(scene, [1640, 3150], 0x9cc77a, [SHORE + 20 + 820, 9.03, 1425]);
  kit.plane(scene, [1300, 2850], 0x9cc77a, [1660 + 670, 9.03, -1575]);
  landBox(SHORE, 1650, -380, -150, 2, 0x8f949a);              // fabrication yard (low, by the water)
  // roads to the abutments
  for (const [x0, x1, y] of [[-1900, -1297, 3.05], [1297, 2000, 9.05]]) kit.box(scene, [x1 - x0, 0.15, 7], 0x4a4f55, [(x0 + x1) / 2, y, 0]);
  colorMesh(scene, [beam([-1330, 3, 0], [-1297, 20, 0], DW, 1, 0xd6d3cb), beam([1297, 20, 0], [1330, 9, 0], DW, 1, 0xd6d3cb)]);
  // lighthouse (NB point), trees, farms and houses (PEI)
  colorMesh(scene, [{ s: [4, 16, 4], p: [-1345, 11, 40], c: 0xf4f1ea }, { s: [4.2, 2.5, 4.2], p: [-1345, 20, 40], c: 0xd84a3a }, { s: [3, 2, 3], p: [-1345, 22, 40], c: 0x2d3a46 }]);
  { const r = rng(5);
    for (let i = 0; i < 60; i++) kit.tree(scene, [-1360 - r() * 400, 3, -300 + r() * 600], 1.6 + r() * 1.4);
    for (let i = 0; i < 70; i++) { const x = SHORE + 40 + r() * 600, z = 40 + r() * 600; kit.tree(scene, [x, 9, z], 1.6 + r() * 1.4); }
    const hl = [];
    for (let i = 0; i < 46; i++) {
      const x = SHORE + 90 + r() * 420, z = (r() < 0.5 ? 30 + r() * 300 : -480 - r() * 300), c = [0xf4f1ea, 0xe8d9b0, 0xc9dfe8, 0xe7b9a3, 0xffffff][i % 5];
      const w = 7 + r() * 4, d = 6 + r() * 3, ry = r() * 0.4;
      hl.push({ s: [w, 5, d], p: [x, 11.5, z], c, ry }, { s: [w + 0.6, 1.2, d * 0.8], p: [x, 14.4, z], c: [0x7a3b30, 0x3f4a5a, 0x5b5f66][i % 3], ry });
    }
    colorMesh(scene, hl);
  }

  // ---------------- the bridge ----------------
  const conc = kit.mat(0xe2ddd2), concDark = kit.mat(0xc9c4b8);
  const mainG = girderGeo(GL, DW, dMain, 30), dropG = girderGeo(DL, DW, () => 2.5, 6);
  const mainRoad = roadGeo(GL, DW), dropRoad = roadGeo(DL, DW), roadMat = vcMat();
  const mkDeck = (geo, road) => { const g = new THREE.Group(); const a = new THREE.Mesh(geo, conc), b = new THREE.Mesh(road, roadMat); a.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b); scene.add(g); return g; };
  const shaftGeo = new THREE.CylinderGeometry(3.4, 3.4, 1, 8); shaftGeo.translate(0, 0.5, 0);
  const coneGeo = new THREE.CylinderGeometry(3.6, 7.5, 5, 20);   // 3.9 in over 5 up: a 52° slope
  const headGeo = new THREE.BoxGeometry(8, 1.6, DW + 0.4);
  const piers = [];
  for (let k = 0; k < NP; k++) {
    const g = new THREE.Group(); scene.add(g);
    const shaft = new THREE.Mesh(shaftGeo, concDark), cone = new THREE.Mesh(coneGeo, conc), head = new THREE.Mesh(headGeo, concDark);
    [shaft, cone, head].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); });
    shaft.position.y = -3;
    piers.push({ k, x: PX(k), g, shaft, cone, head, main: mkDeck(mainG, mainRoad), drop: k < NP - 1 ? mkDeck(dropG, dropRoad) : null });
  }
  const tipPt = (k, s, t, yOff = 0) => { const x = PX(k), a = Math.atan(dzc(x, t)); return [x + s * GL / 2 * Math.cos(a), deckY(x, t) + yOff, zc(x, t) + s * GL / 2 * Math.sin(a)]; };
  const pierShake = { k: -1, amt: 0 };

  // ---------------- floe sheets (hero ice) ----------------
  const sheetMat = kit.mat(0xf2f7fa, { roughness: 0.55 }), sheetMat2 = kit.mat(0xe3edf3, { roughness: 0.55 });
  function makeSheet(seed, rows, rowW = 4.2) {
    const r = rng(seed), pcs = [], g = new THREE.Group(); scene.add(g); g.visible = false;
    for (let j = 0; j < rows; j++) {
      const wl = 8 + r() * 5, wr = 8 + r() * 5;
      [[-6 - wl / 2, wl], [-3, 6], [3, 6], [6 + wr / 2, wr]].forEach(([cx, w], c) => {
        const geo = floeGeo(seed * 100 + j * 7 + c, 1, 7); geo.scale(w * 0.56, 0.5 + r() * 0.3, rowW * 0.6); geo.translate(0, -0.35, 0);
        const m = new THREE.Mesh(geo, (j + c) % 2 ? sheetMat : sheetMat2);
        m.castShadow = m.receiveShadow = true; g.add(m);
        pcs.push({ m, j, c, cx, w, rx: r() - 0.5, rz: r() - 0.5 });
      });
    }
    return { g, pcs, rows, rowW };
  }
  // crush against a flat pier face (S2-S4)
  const crush = makeSheet(21, 7);
  const rubble = [];
  { const r = rng(31); for (let i = 0; i < 34; i++) { const s = 1 + r() * 2.2; const geo = floeGeo(700 + i, 1, 5 + (i % 3)); geo.scale(s * 0.9, s * 0.4, s * 0.7); geo.translate(0, -s * 0.2, 0); const m = new THREE.Mesh(geo, i % 2 ? sheetMat : sheetMat2); m.castShadow = true; scene.add(m); m.visible = false; rubble.push({ m, x: (r() - 0.5) * 15, dz: r() * 5, h: r(), ry: r() * 3, rx: r() - 0.5, td: r() }); } }
  const TC = T0(3) + 0.55, VC = 6.5;
  function updCrush(t) {
    const act = t >= T0(2) - 0.3 && t < T0(5);
    crush.g.visible = act; rubble.forEach(b => (b.m.visible = false));
    if (!act) return false;
    const px = PX(HP), face = zc(px, t) - 3.2;
    const pen = t < TC ? -VC * (TC - t) : 8.5 * (1 - Math.exp(-(t - TC) / 0.8));
    const front = face + pen;
    crush.pcs.forEach(p => {
      const rf = front - p.j * crush.rowW, over = rf - face, m = p.m;
      m.rotation.set(0, 0, 0);
      if (over <= 0) { m.position.set(px + p.cx, 0.15, rf - crush.rowW / 2); return; }
      const center = p.c === 1 || p.c === 2;
      if (center) {
        const k = sm(over / 4);
        m.position.set(px + p.cx * (1 + 0.3 * k), 0.4 + Math.min(over, 7) * 0.7 + p.j * 0.4, face - 1.4 - p.j * 1.1);
        m.rotation.set(-0.35 - 1.0 * k + p.rx * 0.5, p.rz * 0.4, p.rz * 0.7 * k);
      } else {
        const k = sm(over / 3);
        m.position.set(px + p.cx, 0.15 + 1.2 * k + p.j * 0.2 * k, rf - crush.rowW / 2 - over * 0.55);
        m.rotation.set(-0.3 * k + p.rx * 0.3 * k, 0, p.rz * 0.5 * k);
      }
    });
    if (t > TC) rubble.forEach((b, i) => {
      const k = prog(t, TC + b.td * 1.6, 0.35, ease.back); if (k <= 0) return;
      const grind = t > T0(4) ? Math.sin(t * 9 + i) * 0.12 : 0;
      b.m.visible = true; b.m.scale.setScalar(Math.max(0.01, k));
      b.m.position.set(px + b.x * (0.6 + 0.4 * k), 0.4 + b.h * 6 * k * (1 - Math.abs(b.x) / 12) + grind, face - 0.8 - b.dz);
      b.m.rotation.set(b.rx * 1.5 + grind, b.ry, b.rx);
    });
    heroWin.on = true; heroWin.z = front - 14; heroWin.half = 20;
    pierShake.k = HP; pierShake.amt = t > TC ? 0.12 * (0.4 + 0.6 * Math.abs(Math.sin(t * 7))) : 0;
    return true;
  }
  // snap on the cone (S7 and the Gus gag S17)
  function makeSnap(seed, pierK, tc, v = 3.8) {
    const sh = makeSheet(seed, 7);
    const pose = { gus: null, snapT: [] };
    for (let j = 0; j < 7; j++) pose.snapT[j] = tc + (3 + j * sh.rowW) / v;
    const upd = (t, a0, a1) => {
      const act = t >= a0 && t < a1; sh.g.visible = act; if (!act) return false;
      const px = PX(pierK), coneZ = zc(px, t) - 5.55, front = coneZ + v * (t - tc);
      let gp = null;
      sh.pcs.forEach(p => {
        const rf = front - p.j * sh.rowW, m = p.m, pp = rf - coneZ;
        m.rotation.set(0, 0, 0);
        if (p.c === 0 || p.c === 3 || pp < 0) { m.position.set(px + p.cx, 0.15, rf - sh.rowW / 2); }
        else if (pp < 3) {
          const k = sm(pp / 3);
          m.position.set(px + p.cx, 0.15 + pp * 1.3, coneZ - sh.rowW / 2 + pp * 0.3); m.rotation.set(-1.0 * k, 0, 0);
        } else {
          const ts = pose.snapT[p.j], k = prog(t, ts, 0.55, ease.out), s = Math.sign(p.cx);
          const zS = coneZ - sh.rowW / 2 + 0.9 + v * 0.75 * (t - ts);
          m.position.set(px + p.cx + s * 8 * k, 0.15 + 3.9 * (1 - k) + Math.sin(k * Math.PI) * 1.2, zS);
          m.rotation.set(-1.0 * (1 - k) + 0.12 * Math.sin(k * 9) * (1 - k), p.rz, s * (0.9 * Math.sin(k * Math.PI) + 0.1 * k));
        }
        if (p.j === 1 && p.c === 1) gp = m;
      });
      pose.gus = gp;
      heroWin.on = true; heroWin.z = front - 14; heroWin.half = 20;
      return true;
    };
    return { sh, pose, upd };
  }
  const TS7 = T0(7) + 0.1;
  const snapA = makeSnap(41, HP, TS7);
  const tSnapWord = at(/^snaps/, T0(17) + 1, T0(17) + 3.6);
  const snapG = makeSnap(51, GP, tSnapWord - (3 + 4.2) / 3.8 + 0.15);

  // force arrows (S4)
  const arrows = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    const red = kit.mat(0xff3b2a, { emissive: 0xff2a1a, emissiveIntensity: 0.4 });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 10), red); sh.rotation.x = Math.PI / 2; sh.position.z = -3;
    const hd = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 12), red); hd.rotation.x = Math.PI / 2; hd.position.z = 1.2;
    g.add(sh, hd); arrows.push(g);
  }
  const lbl52 = kit.label(scene, '52°', [0, 0, 0], 3.2); lbl52.visible = false;
  const slopeLine = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.16, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.7 }); slopeLine.visible = false;

  // ---------------- S8: work barge in the ice ----------------
  const barge = new THREE.Group(); scene.add(barge);
  colorMesh(barge, [{ s: [26, 2.4, 12], p: [0, 0.2, 0], c: 0x5b6470 }, { s: [26.2, 0.5, 12.2], p: [0, -0.8, 0], c: 0x8a3b32 }, { s: [5, 4, 5], p: [-9, 3.4, -2], c: 0xf4f1ea }, { s: [5.1, 1, 5.1], p: [-9, 4.3, -2], c: 0x2d3a46 }]);
  const mixer = truck(barge, 0xe86a5c); mixer.position.set(4, 1.4, 2.5); mixer.scale.setScalar(0.8);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.0, 5, 10), kit.mat(0xe8e4da)); drum.rotation.z = Math.PI / 2 - 0.25; drum.position.set(3, 4.8, 2.5); barge.add(drum);
  const bargeCrew = kit.crowd(barge, 6, [-6, -4, 9, 4], 1.4, 17);
  const bargeWorkers = bargeCrew;

  // ---------------- S9-S10: fabrication yard (PEI shore) ----------------
  const yard = new THREE.Group(); scene.add(yard);
  const YX = 1480, YG = [-200, -245, -290, -335];
  YG.forEach((z, i) => {
    const g = new THREE.Group(); g.position.set(YX, 2 + 1.2 + 7, z); yard.add(g);
    const a = new THREE.Mesh(mainG, conc), b = new THREE.Mesh(mainRoad, roadMat); a.castShadow = a.receiveShadow = true; g.add(a, b);
    colorMesh(yard, [{ s: [9, 1.2, 9], p: [YX, 2.6, z], c: 0x8d9096 }, { s: [5, 1.2 + 4.5, 9], p: [YX - 40, 2 + 2.85, z], c: 0x8d9096 }, { s: [5, 1.2 + 4.5, 9], p: [YX + 40, 2 + 2.85, z], c: 0x8d9096 }]);
  });
  colorMesh(yard, [{ s: [300, 0.4, 1.2], p: [YX, 2.2, -175], c: 0x55595f }, { s: [300, 0.4, 1.2], p: [YX, 2.2, -362], c: 0x55595f },
    { s: [36, 0.3, 6], p: [YX, 2.15, -222], c: 0xd8d2c4 }, { s: [36, 0.3, 6], p: [YX, 2.15, -267], c: 0xd8d2c4 }]);
  { const r = rng(61), L = [], C = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x8a6a4a, 0x55595f];
    for (let i = 0; i < 160; i++) { const z = [-222, -267, -312, -357][i % 4] + (r() - 0.5) * 8, x = YX - 140 + r() * 280; if (Math.abs(x - YX) < 50 && i % 4 !== 3) continue;
      L.push({ s: [3 + r() * 6, 1 + r() * 2.5, 2 + r() * 3], p: [x, 2.8, z], c: C[i % C.length], ry: r() * 0.3 }); }
    for (let i = 0; i < 6; i++) L.push({ s: [26, 2.5, 7], p: [YX + 95, 3.3, -200 - i * 28], c: 0xe2ddd2 }, { s: [26.1, 0.2, 6], p: [YX + 95, 4.6, -200 - i * 28], c: 0x4a4f55 });
    colorMesh(yard, L); }
  const yardCrew = kit.crowd(scene, 70, [YX - 46, -192, YX + 46, -178], 2, 23);
  const yardTrucks = [0, 1, 2].map(i => { const tr = truck(scene, [0xf2c14e, 0x4f8fd6, 0xe86a5c][i]); return tr; });
  const lbl7500 = kit.label(scene, '7,500 t', [YX - 5, 30, -245], 8); lbl7500.visible = false;
  const lblYard = kit.label(scene, 'BUILT ON SHORE', [YX - 10, 40, -200], 3.6); lblYard.visible = false;

  // ---------------- S11-S12: floating crane ----------------
  const fc = floatingCrane(scene, 62); fc.rotation.y = Math.PI;
  const hoists = [0, 1, 2, 3].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.25, 0x333333));
  const lbl250 = kit.label(scene, '250 m', [0, 0, 0], 10); lbl250.visible = false;
  const dim250 = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.45, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }); dim250.visible = false;
  const lbl60 = kit.label(scene, '60 m DROP-IN', [0, 0, 0], 7, { color: '#ffd94a' }); lbl60.visible = false;
  const crTugs = [0, 1].map(i => tug(scene, [0xe86a5c, 0xf2c14e][i]));

  // ---------------- ships ----------------
  const fer = ferry(scene, 56);
  const cargo = ship(scene, { L: 70, W: 12, seed: 5, stack: 4, hull: 0x24324a }); cargo.rotation.y = -Math.PI / 2;
  const SHIP_STOP = T0(13) + 1.0;
  const cargoZ = t => t < SHIP_STOP ? -52 - 14 * (SHIP_STOP - t) : t < T0(14) + 2.2 ? -52 + Math.sin(clamp((t - SHIP_STOP) / 0.6) * Math.PI) * -1 : -52 + 12 * (t - T0(14) - 2.2) + 4 * (t - T0(14) - 2.2) ** 2;

  // ---------------- traffic ----------------
  const cars = [], rC = rng(8);
  for (let i = 0; i < 70; i++) { const dir = i % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]), dir, x0: -1300 + rC() * 2600, v: 22 + rC() * 8 }); }
  const heroCar = { c: kit.car(scene, [0, 0, 0], 0xe86a5c), dir: 1 };
  const deckOK = (x, t) => {
    if (t < T0(1)) return false;
    const k = clamp(Math.round((x + 1250) / SP), 0, NP - 1);
    if (t < appearT(NP - 1) + 0.8 && t < appearT(k) + 0.6) return false;
    if (buildZone(t) && x > PX(14) + GL / 2 - 2) return false;
    return true;
  };
  const carPose = (c, x, lane, t) => {
    const a = Math.atan(dzc(x, t)), y = deckY(x, t), sl = (deckY(x + 1, t) - deckY(x - 1, t)) / 2;
    c.position.set(x - Math.sin(a) * lane, y + 0.12, zc(x, t) + Math.cos(a) * lane);
    c.rotation.set(0, -a + (lane > 0 ? 0 : Math.PI), 0); c.rotateZ(Math.atan(sl) * (lane > 0 ? 1 : -1));
  };

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const boat = kit.bubble(scene, 'My boat!', [0, 0, 0], 2.0); boat.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); nextB.visible = false;
  const title = kit.label(scene, 'CONFEDERATION BRIDGE', [0, 0, 0], 5.2); title.visible = false;
  const sub = kit.label(scene, 'New Brunswick – P.E.I. · 1997', [0, 0, 0], 2.5); sub.visible = false;
  const lbl1997 = kit.label(scene, 'OPENED 1997', [0, 0, 0], 5); lbl1997.visible = false;
  const lbl100 = kit.label(scene, '100-YEAR LIFE', [0, 0, 0], 5, { color: '#ffd94a' }); lbl100.visible = false;
  const lblCurve = kit.label(scene, 'STAY ALERT', [0, 0, 0], 5); lblCurve.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const sentenceAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (t >= T0(k)) i = k; return i; };
  const focus = [[1000, 150], [-600, 0], [PX(HP), 0], [PX(HP), 0], [PX(HP), 0], [PX(HP), 0], [PX(HP), 0], [PX(HP), 0], [PX(16), 0], [YX, -270], [YX, -270], [PX(CP), 0], [560, 0], [XN, -40], [XN, -20], [-700, 0], [-300, 0], [PX(GP), -60], [0, 0], [0, 0], [-200, 0]];
  const ferX = t => 860 + 9 * t;
  const placeDeck = (g, x, y, z, a, tilt) => { g.position.set(x, y, z); g.rotation.set(0, -a, tilt); };

  // ---------------- timeline ----------------
  on(t => {
    const si = sentenceAt(t), [fx, fz] = focus[si];
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + 120 * prog(t, T0(19) - 0.2, 1.4), sun.position.y, fz + 140);
    setGolden(prog(t, T0(19) - 0.2, 1.4));
    zones.length = 0; heroWin.on = false; pierShake.k = -1;

    // ---- hero ice
    updCrush(t);
    snapA.upd(t, T0(7) - 0.02, T0(8));
    snapG.upd(t, T0(17) - 0.2, T0(18));

    // ---- piers + girders
    const hideAll = t < T0(1);
    piers.forEach(p => {
      const x = p.x, z = zc(x, t), a = Math.atan(dzc(x, t)), y = deckY(x, t);
      const ap = appearT(p.k), hk = hideAll ? 0 : prog(t, ap, 0.35, ease.out);
      const top = y - 7 - 0.8;
      p.g.visible = hk > 0.001;
      p.g.position.set(x + (pierShake.k === p.k ? Math.sin(t * 61) * pierShake.amt : 0), 0, z); p.g.rotation.y = -a;
      p.shaft.scale.y = Math.max(0.01, (top + 3) * hk); p.head.position.y = -3 + (top + 3) * hk + 0.8 - 0.8;
      p.head.visible = hk > 0.5;
      const ck = t < T0(6) + 0.2 ? 0 : prog(t, T0(6) + 0.3 + Math.abs(p.k - HP) * 0.06, 0.6, ease.back);
      p.cone.visible = ck > 0.001; p.cone.scale.set(Math.max(0.01, ck), Math.max(0.01, ck), Math.max(0.01, ck));
      // main girder
      let mv = !hideAll && t >= ap + 0.15, dy = 12 * (1 - prog(t, ap + 0.15, 0.4, ease.out));
      if (buildZone(t) && p.k >= CP) mv = false;
      const tilt = Math.atan((deckY(x + 1, t) - deckY(x - 1, t)) / 2);
      p.main.visible = mv; placeDeck(p.main, x, y + dy, z, a, tilt);
      if (p.drop) {
        let dv = !hideAll && t >= appearT(p.k + 1) + 0.2, ddy = 8 * (1 - prog(t, appearT(p.k + 1) + 0.2, 0.35, ease.out));
        if (buildZone(t) && p.k >= CP - 1) dv = false;
        const A = tipPt(p.k, 1, t), B = tipPt(p.k + 1, -1, t);
        const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, mz = (A[2] + B[2]) / 2, len = Math.hypot(B[0] - A[0], B[2] - A[2]);
        p.drop.visible = dv; placeDeck(p.drop, mx, my + ddy, mz, Math.atan2(B[2] - A[2], B[0] - A[0]), Math.atan2(B[1] - A[1], len)); p.drop.scale.x = len / DL;
      }
    });

    // ---- S4 arrows
    arrows.forEach((g, i) => {
      g.visible = t >= T0(4) && t < T0(5); if (!g.visible) return;
      const k = prog(t, T0(4) + 0.15 + i * 0.25, 0.4, ease.back), pulse = Math.sin(t * 10 + i) * 0.6;
      g.position.set(PX(HP) + (i - 1) * 3.4, 2.5 + (i === 1 ? 2.2 : 0), -9 - 2 * (1 - k) + pulse); g.scale.setScalar(Math.max(0.01, k));
    });
    // ---- S6 52° label
    { const show = t >= T0(6) + 1.4 && t < T0(7);
      const px = PX(HP), z = zc(px, t);
      lbl52.position.set(px - 10, 13, z - 4); showPop(lbl52, t, T0(6) + 1.4, T0(7));
      slopeLine.visible = show; if (show) { slopeLine.position.set(px - 7.6, -2.4, z - 0.01); slopeLine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(3.9, 5, 0).normalize()); kit.growRod(slopeLine, prog(t, T0(6) + 1.2, 0.5)); slopeLine.scale.y = Math.max(0.01, 6.34 * prog(t, T0(6) + 1.2, 0.5)); } }

    // ---- S8 barge
    barge.visible = t >= T0(8) - 0.2 && t < T0(9);
    { const bx = PX(16) - 16 + 2 * (t - T0(8)), bz = -14;
      barge.position.set(bx, Math.sin(t * 2.3) * 0.35, bz); barge.rotation.set(Math.sin(t * 1.7) * 0.06, 0.1, Math.sin(t * 2.1) * 0.05);
      drum.rotation.x = t * 3;
      bargeWorkers.forEach((w, n) => { w.position.x = -6 + wrap(n * 3 + t * (n % 2 ? 1.5 : -1.2), 0, 15); });
      if (barge.visible) zones.push({ a: [bx - 13, bz], b: [bx + 13, bz], r: 7 });
    }

    // ---- S9-S10 yard
    { const yon = t >= T0(9) - 0.2 && t < T0(11);
      yardCrew.forEach((p, n) => { p.visible = yon; p.position.x = YX - 46 + wrap(n * 2.3 + t * (1 + (n % 3) * 0.5) * (n % 2 ? 1 : -1), 0, 92); });
      yardTrucks.forEach((tr, i) => { tr.visible = yon; tr.position.set(YX - 100 + wrap(i * 70 + t * 9, 0, 200), 2, i === 0 ? -186 : -222 - 45 * i); });
      showPop(lbl7500, t, at(/^7/, T0(10), T0(10) + 3) - 0.1, T0(11)); { const u = clamp((t - T0(9)) / (T0(11) - T0(9))); lbl7500.position.set(lerp(YX - 172, YX + 70, 1 - (1 - u) * (1 - u) * 0.75 - 0.25 * (1 - u)) + 18, 22, -232); } lblYard.visible = false; }

    // ---- S11-S12 floating crane + girder
    { const c11 = t >= T0(11) && t < T0(13);
      fc.visible = c11; hoists.forEach(h => (h.visible = false)); crTugs.forEach(g => (g.visible = false));
      if (c11) {
        let cx, gy, gYaw = 0, hang = null;
        const yF = deckY(PX(CP), t);
        if (t < T0(12)) {
          const k = prog(t, T0(11), 2.4, ease.out), lk = prog(t, T0(11) + 2.0, D(11) - 2.1, ease.inOut);
          cx = PX(CP) + 70 * (1 - k); gy = yF + 9 * (1 - lk);
          gYaw = 0.22 * Math.sin((t - T0(11)) * 2.6) * Math.exp(-(t - T0(11)) * 0.55) * (1 - lk);
          hang = piers[CP].main; hang.visible = true; placeDeck(hang, cx, gy, 0, gYaw, 0);
        } else {
          cx = (tipPt(CP - 1, 1, t)[0] + tipPt(CP, -1, t)[0]) / 2;
          piers[CP].main.visible = true; placeDeck(piers[CP].main, PX(CP), yF, 0, 0, 0);
          const lk = prog(t, T0(12) + 0.4, 3.0, ease.inOut);
          gy = yF + 14 * (1 - lk);
          hang = piers[CP - 1].drop; hang.visible = true; placeDeck(hang, cx, gy, 0, 0.06 * Math.sin(t * 2.2) * (1 - lk), 0); hang.scale.x = 1;
        }
        fc.position.set(cx, Math.sin(t * 1.3) * 0.25, 0);
        const half = t < T0(12) ? 26 : 10;
        hoists.forEach((h, i) => {
          const dx = [-half, -half / 3, half / 3, half][i]; h.visible = true;
          const A = new THREE.Vector3(cx + dx * Math.cos(gYaw), gy + 0.8, -dx * Math.sin(gYaw)), B = new THREE.Vector3(cx + dx * 0.7, 62, 0);
          h.position.copy(A); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); h.scale.y = A.distanceTo(B);
        });
        crTugs.forEach((g, i) => { g.visible = true; g.position.set(cx + 50, -0.2, i ? 34 : -34); g.rotation.y = Math.PI + Math.sin(t + i) * 0.05; });
        zones.push({ a: [cx - 45, -20], b: [cx + 40, -20], r: 8 }, { a: [cx - 45, 20], b: [cx + 40, 20], r: 8 }, { a: [cx + 44, -34], b: [cx + 56, 34], r: 6 });
      }
      // labels S12
      const A = PX(CP - 1), B = PX(CP), yl = 3;
      showPop(lbl250, t, at(/^250/, T0(12), T0(12) + 0.8) - 0.1, T0(13)); lbl250.position.set((A + B) / 2, yl + 6, -12);
      dim250.visible = lbl250.visible; if (dim250.visible) { dim250.position.set(A, yl, -12); dim250.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)); dim250.scale.y = SP * prog(t, at(/^250/, T0(12), T0(12) + 0.8) - 0.1, 0.5); }
      showPop(lbl60, t, at(/^60/, T0(12), T0(12) + 2.5) - 0.1, T0(13));
      const dp = piers[CP - 1].drop.position; lbl60.position.set(dp.x, 69, 0);
    }

    // ---- ferry (S0) + cargo (S13-S14)
    fer.visible = t < T0(1) + 0.1; fer.position.set(ferX(t), Math.sin(t * 1.4) * 0.2, 150); fer.rotation.set(Math.sin(t * 1.1) * 0.02, 0, 0);
    if (fer.visible) zones.push({ a: [ferX(t) - 27, 150], b: [ferX(t) + 25, 150], r: -1 });
    { const vis = t >= T0(13) - 0.2 && t < T0(15); cargo.visible = vis; const z = cargoZ(t);
      cargo.position.set(XN, 0, z); cargo.rotation.z = t > SHIP_STOP && t < SHIP_STOP + 0.8 ? Math.sin((t - SHIP_STOP) * 18) * 0.01 : 0;
      if (vis) zones.push({ a: [XN, z - 34], b: [XN, z + 34], r: 8 }); }

    // ---- traffic
    cars.forEach(o => {
      const x = wrap(o.x0 + o.dir * o.v * t, -1290, 1290), lane = o.dir > 0 ? 1.7 : -1.7;
      const vis = deckOK(x, t) && !(t >= T0(11) && t < T0(13) && x > PX(13)) && !(t >= T0(20) - 0.3 && Math.abs(x + 175) < 24); o.c.visible = vis; if (!vis) return;
      carPose(o.c, x, lane, t);
    });
    { const hv = t >= T0(15) && t < T0(17); heroCar.c.visible = hv; if (hv) carPose(heroCar.c, heroCarX(t), 1.7, t); }

    // ---- Gus
    let gusOn = false; boat.visible = false;
    if (t >= T0(17) - 0.2 && t < T0(18)) {
      gusOn = true; gus.scale.setScalar(1.3);
      const m = snapG.pose.gus, ts = snapG.pose.snapT[1], k = prog(t, ts - 0.05, 0.8, ease.out);
      if (m) {
        const base = new THREE.Vector3(2.4, 0.36, 0).applyEuler(m.rotation).add(m.position);
        const pre = t < ts ? 1 : 0;
        gus.position.set(lerp(base.x, PX(GP) - 4, k), base.y + 6.5 * k, lerp(base.z, m.position.z - 3, k));
        gus.rotation.set(pre ? m.rotation.x * 0.8 : 0, -Math.PI / 2 + 0.25 * Math.sin(t * 4) * (1 - pre), pre ? m.rotation.z : 0);
        gus.userData.flap(t, t > ts - 0.05);
        boat.position.set(gus.position.x + 1.2, gus.position.y + 4.9, gus.position.z); showPop(boat, t, ts + 0.35, T0(18));
      }
    }
    // finale perch on the deck barrier
    const PERCH = (() => { const x = -175, a = Math.atan(dzc(x, t)); return [x - Math.sin(a) * -3.25, deckY(x, t) + 1.0, zc(x, t) + Math.cos(a) * -3.25]; })();
    if (t >= T0(20) - 0.3) {
      gusOn = true; gus.scale.setScalar(1.6); const k = prog(t, T0(20) - 0.3, 0.9, ease.out);
      gus.position.set(PERCH[0] + lerp(4.5, 0, k), PERCH[1] + lerp(0.6, 0, k), PERCH[2] + lerp(-4.5, 0, k));
      gus.rotation.set(0, -Math.PI / 4 + 0.15 * Math.sin(t * 2.5) * (k > 0.98), 0);
      gus.userData.flap(t, true);
    }
    gus.visible = gusOn;
    nextB.position.set(PERCH[0] + 1.3, PERCH[1] + 1.1, PERCH[2] - 1.3); showPop(nextB, t, T0(20) + 0.7, 1e9);

    // ---- S16 / S18 / S19 labels
    { const x = heroCarX(t) + 70; lblCurve.position.set(x, deckY(x, t) + 16, zc(x, t)); showPop(lblCurve, t, at(/^alert/, T0(16), T0(16) + 4) - 0.1, T0(17)); }
    { const x = cam18x(t) + 40; lbl1997.position.set(x, deckY(x, t) + 21, zc(x, t)); lbl100.position.set(x, deckY(x, t) + 14, zc(x, t));
      showPop(lbl1997, t, at(/^1997/, T0(18), T0(18) + 2) - 0.1, T0(19)); showPop(lbl100, t, at(/^100/, T0(18), T0(18) + 3.5) - 0.1, T0(19)); }
    { const c = s19cam(t, clamp((t - T0(19)) / (T0(20) - T0(19)))), P0 = new THREE.Vector3(...c.pos), f = new THREE.Vector3(...c.look).sub(P0).normalize();
      const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
      title.position.copy(P0).addScaledVector(f, 60).addScaledVector(u, 15.5); sub.position.copy(P0).addScaledVector(f, 60).addScaledVector(u, 10.2); }
    showPop(title, t, T0(19) + 0.5, T0(20)); showPop(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  function heroCarX(t) { return -1000 + 44 * (t - T0(15)); }
  function cam18x(t) { return -560 + 62 * (t - T0(18)); }
  const dir = withFollow(new Director(camera));
  function s19cam(t, u) { const k = ease.cruise(u), a = lerp(4.35, 3.1, k), r = lerp(118, 86, k), h = lerp(48, 34, k);
    return { pos: [60 + Math.sin(a) * r, 10 + h, Math.cos(a) * r], look: [60, 18, 0] }; }
  const orb = (cf, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => {
    const c = cf(t), k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k);
    return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, k), c[2] + Math.cos(a) * r], look: [c[0], c[1] + ly, c[2]] };
  };
  // S0 hook: whip low around the ferry ploughing through the ice
  dir.follow(0, orb(t => [ferX(t), 4, 150], 44, 32, 11, 13, 4.9, 1.2, -2, u => u));
  // S1 piers march: race alongside
  dir.follow(T0(1), (t, u) => { const x = lerp(-1215, -600, u); return { pos: [x, lerp(16, 22, u), -34], look: [x + 50, 7, 0] }; });
  // S2-S3 the sheet slides in and jams against a flat pier
  dir.follow(T0(2), orb(t => [PX(HP), 2, -10], 38, 27, 11, 9, 1.55, 2.9, 7));
  // S4 close on the crushing face
  dir.follow(T0(4), orb(t => [PX(HP), 2, -5], 27, 19, 7, 6, 0.95, 2.4, 6.5, u => u));
  // S5-S6 cone grows
  dir.follow(T0(5), orb(t => [PX(HP), 3, 0], 28, 20, 9, 11, 1.3, 4.0, 1.5, u => 1 - (1 - u) * (1 - u) * 0.7 - 0.3 * (1 - u)));
  // S7 the ice climbs and snaps
  dir.follow(T0(7), orb(t => [PX(HP), 2, -6], 28, 20, 7, 6, 1.0, 2.75, 6.5, u => u));
  // S8 barge in the ice by the unfinished piers
  dir.follow(T0(8), orb(t => [PX(16) - 12 + 2 * (t - T0(8)), 4, -14], 32, 23, 10, 13, 3.95, 1.9, 2));
  // S9-S10 the yard
  dir.follow(T0(9), (t, u) => { const x = lerp(YX - 172, YX + 70, 1 - (1 - u) * (1 - u) * 0.75 - 0.25 * (1 - u)); return { pos: [x, lerp(36, 46, u), -150], look: [x + 16, 2, lerp(-262, -255, u)] }; });
  // S11 floating crane swings the girder onto its pier
  dir.follow(T0(11), orb(t => [fc.position.x - 30, 20, 0], 112, 88, 30, 36, 2.1, 3.75, 26, u => u));
  // S12 drop-in closes the gap
  dir.follow(T0(12), orb(() => [PX(CP) - 62, 22, 0], 140, 112, 6, 12, 3.85, 2.6, 6));
  // S13-S14 ship waits, the deck lifts, ship slips under
  dir.follow(T0(13), orb(t => [XN, 6, lerp(-40, -15, prog(t, T0(13), T1(14) - T0(13)))], 78, 58, 36, 40, 2.55, 0.75, 4, u => u));
  // S15-S16 chase a car; rise to watch the bridge bend
  dir.follow(T0(15), (t, u) => { const x = heroCarX(t), k = sm(prog(t, T0(15), T1(16) - T0(15) - 0.6)); const y = deckY(x, t), z = zc(x, t);
    const cx = x - lerp(16, 60, k), cxc = Math.max(-1290, cx);
    return { pos: [cxc, y + lerp(4, 46, k), zc(cxc, t) + lerp(-7, -60, k)], look: [x + lerp(30, 220, k), y + lerp(1, -10, k), zc(x + lerp(30, 220, k), t)] }; });
  // S17 Gus on the floe
  dir.follow(T0(17), (t, u) => { const g = gus.position, a = lerp(4.25, 2.3, ease.cruise(u)), r = lerp(13.5, 9.5, u);
    return { pos: [g.x + Math.sin(a) * r, Math.max(3, g.y + lerp(4.5, 3, u)), g.z + Math.cos(a) * r], look: [g.x, g.y + 3.0, g.z] }; });
  // S18 aerial run over the traffic
  dir.follow(T0(18), (t, u) => { const x = cam18x(t); return { pos: [x - 10, deckY(x, t) + lerp(26, 16, u), zc(x, t) - lerp(40, 26, u)], look: [x + 45, deckY(x, t) + 2, zc(x + 45, t)] }; });
  // S19 golden hero
  dir.follow(T0(19), (t, u) => s19cam(t, u));
  // S20 push in on Gus at the rail
  dir.follow(T0(20), (t, u) => { const k = ease.cruise(u), g = PERCHF(t);
    const dist = lerp(13.5, 8.2, k), sw = lerp(-0.7, 0.6, k), dv = new THREE.Vector3(5, 6, 5).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), sw), gy = g[1] + 1.2;
    const pos = [g[0] + dv.x * dist, gy + dv.y * dist, g[2] + dv.z * dist], pc = Math.atan2(dv.y, Math.hypot(dv.x, dv.z)) - 0.18;
    const hz = Math.hypot(dv.x, dv.z); return { pos, look: [pos[0] - dv.x / hz * Math.cos(pc) * 10, pos[1] - Math.sin(pc) * 10, pos[2] - dv.z / hz * Math.cos(pc) * 10] }; });
  function PERCHF(t) { const x = -175, a = Math.atan(dzc(x, t)); return [x - Math.sin(a) * -3.25, deckY(x, t) + 1.0, zc(x, t) + Math.cos(a) * -3.25]; }

  { const ap = dir.apply.bind(dir), sh = rng(77);
    dir.apply = t => {
      const i = ap(t), s0 = dir.shots[i], t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s0.t0 + 3, u = clamp((t - s0.t0) / (t1 - s0.t0));
      if (i < dir.shots.length - 1) { camera.fov -= 8 * u; camera.updateProjectionMatrix(); }
      const shake = (t > TC && t < TC + 0.7 ? 0.6 * (1 - (t - TC) / 0.7) : 0) + (t >= T0(4) && t < T0(5) ? 0.22 + 0.25 * Math.max(0, Math.sin(t * 7)) : 0);
      if (shake > 0) { const f = Math.floor(t * 30); const q = rng(f + 1); camera.position.x += (q() - 0.5) * shake; camera.position.y += (q() - 0.5) * shake; camera.position.z += (q() - 0.5) * shake; }
      return i;
    }; }
  dir.punch([at(/^12/), T0(2) + 0.1, TC, at(/^enormous/, T0(4)), at(/^52/), TS7 + 0.7, at(/^7/, T0(10)), at(/^250/, T0(12)), at(/^60/, T0(12)), SHIP_STOP, tSnapWord, at(/^1997/, T0(18)), at(/^100/, T0(18)), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(6) + 1.4, at(/^7/, T0(10), T0(10) + 2), at(/^250/, T0(12), T0(12) + 1), at(/^60/, T0(12), T0(12) + 2.5), tSnapWord + 0.35, at(/^alert/, T0(16), T0(16) + 4), at(/^1997/, T0(18), T0(18) + 1), at(/^100/, T0(18), T0(18) + 3), T0(20) + 0.7].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: TC, type: 'thud' }, { t: SHIP_STOP, type: 'thud' }, { t: T1(11) - 0.2, type: 'thud' }, { t: T0(19) + 0.5, type: 'ding' });
  [0, 1, 2].forEach(j => sfx.push({ t: snapA.pose.snapT[j], type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

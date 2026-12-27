// Matmata pit houses — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a round pit (radius R, floor at FLOOR) dug into an earth block (x, z in [-BX, BX], y in [YB, 0]) built from
// greedy-merged voxel columns. Rooms are carved sideways into the pit wall on two levels; a sloping tunnel runs
// west (along -x, |z| < 1) and bends north to its mouth. For cutaway shots the front half of the block (z > 0) is
// hidden, exposing the section plane z = 0, which cuts the east rooms (both levels) and the tunnel lengthwise.
import { instBoxes, instGeo, withFollow, hudPlace, toNDC, liveLabel, HUD_D, palm, goat, donkey, robed, digger, cat, thermometer, dustCloud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0, fb = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R0 = rng(1971);

  // ---------------- constants ----------------
  const R = 4.5, FLOOR = -8, BX = 34, YB = -12, C = 0.25;
  const GROUND = 0xe2bf8c;
  const BANDS = [[0, -0.35, GROUND], [-0.35, -2.6, 0xe9cc9f], [-2.6, -5.2, 0xd6a473], [-5.2, -8.6, 0xf0dab4], [-8.6, YB, 0xc89064]];
  const bandCol = y => (BANDS.find(b => y <= b[0] + 1e-6 && y >= b[1] - 1e-6) || BANDS[4])[2];

  // rooms: u = outward direction (x, z), L = depth beyond the pit wall, w = width
  const rooms = [
    { n: 'bed', u: [1, 0], L: 6.5, w: 3.2, y0: FLOOR, y1: -5.2, floorC: 0xb8452f },
    { n: 'kitchen', u: [Math.SQRT1_2, -Math.SQRT1_2], L: 4.5, w: 3.0, y0: FLOOR, y1: -5.2, floorC: 0xcfa77a },
    { n: 'stable', u: [-Math.SQRT1_2, -Math.SQRT1_2], L: 4.5, w: 3.0, y0: FLOOR, y1: -5.2, floorC: 0xc9a46a },
    { n: 'bed2', u: [0, 1], L: 4.5, w: 3.0, y0: FLOOR, y1: -5.2, floorC: 0x2f6f8f },
    { n: 'storeE', u: [1, 0], L: 5.0, w: 2.4, y0: -4.6, y1: -2.6, floorC: 0xcfa77a },
    { n: 'storeN', u: [0, -1], L: 4.5, w: 2.4, y0: -4.6, y1: -2.6, floorC: 0xcfa77a },
  ];
  const RM = Object.fromEntries(rooms.map(r => [r.n, r]));
  rooms.forEach(r => { r.s0 = R - 0.8; r.s1 = R + r.L; r.th = Math.atan2(r.u[0], r.u[1]); r.phi = Math.atan2(-r.u[1], r.u[0]); r.split = Math.abs(r.u[1]) < 1e-6; });
  const tunA = x => FLOOR + 3.6 * clamp((-x - 4.0) / 11);              // tunnel floor, west leg (along -x)
  const tunB = z => (z >= 0 ? -4.4 : -4.4 + 4.4 * clamp(-z / 9));      // north leg floor rising to the mouth
  const TH = 2.3;

  // ---------------- voxel earth ----------------
  const voidsAt = (x, z) => {
    const iv = [];
    if (Math.hypot(x, z) < R + 0.2) iv.push([FLOOR, 1]);
    for (const r of rooms) {
      const s = x * r.u[0] + z * r.u[1], p = -x * r.u[1] + z * r.u[0];
      if (s >= r.s0 && s <= r.s1 && Math.abs(p) < r.w / 2) iv.push([r.y0, r.y1]);
    }
    if (x <= -3.6 && x >= -15 && Math.abs(z) < 1) { const f = tunA(x); iv.push([f, f + TH]); }
    if (x >= -16 && x <= -14 && z <= 1 && z >= -9) { const f = tunB(z); iv.push([f, f + TH > -0.05 ? 1 : f + TH]); }
    iv.sort((a, b) => a[0] - b[0]);
    const m = [];
    for (const v of iv) { if (m.length && v[0] <= m[m.length - 1][1] + 1e-3) m[m.length - 1][1] = Math.max(m[m.length - 1][1], v[1]); else m.push([...v]); }
    return m;
  };
  const vox = { front: BANDS.map(() => []), back: BANDS.map(() => []) };
  const NC = Math.round(2 * BX / C);
  for (let j = 0; j < NC; j++) {
    const z = -BX + (j + 0.5) * C, half = z > 0 ? 'front' : 'back';
    let i = 0;
    while (i < NC) {
      const x = -BX + (i + 0.5) * C, iv = voidsAt(x, z), sig = iv.map(a => a[0].toFixed(3) + ',' + a[1].toFixed(3)).join('|');
      let k = i + 1;
      while (k < NC && voidsAt(-BX + (k + 0.5) * C, z).map(a => a[0].toFixed(3) + ',' + a[1].toFixed(3)).join('|') === sig) k++;
      const x0 = -BX + i * C, x1 = -BX + k * C;
      // solid = [YB, 0] minus voids
      let y = YB; const sol = [];
      for (const [a, b] of iv) { if (a > y) sol.push([y, Math.min(a, 0)]); y = Math.max(y, b); }
      if (y < 0) sol.push([y, 0]);
      for (const [a, b] of sol) BANDS.forEach((bd, bi) => {
        const lo = Math.max(a, bd[1]), hi = Math.min(b, bd[0]);
        if (hi - lo > 1e-3) vox[half][bi].push({ p: [(x0 + x1) / 2, (lo + hi) / 2, z], s: [x1 - x0, hi - lo, C] });
      });
      i = k;
    }
  }
  const frontG = new THREE.Group(); scene.add(frontG);        // everything hidden in cutaway shots
  const earthBack = BANDS.map((b, bi) => instBoxes(scene, kit.mat(b[2]), vox.back[bi], true));
  BANDS.forEach((b, bi) => instBoxes(frontG, kit.mat(b[2]), vox.front[bi], true));
  const nVox = vox.front.flat().length + vox.back.flat().length;
  // speckles on the section face (z = 0)
  const spA = [], spB = [];
  for (let n = 0; n < 1300; n++) {
    const x = -BX + 0.5 + R0() * (2 * BX - 1), y = -0.5 - R0() * (-YB - 0.8), s = 0.08 + R0() * 0.3;
    if (voidsAt(x, -0.1).some(([a, b]) => y > a - s && y < b + s)) continue;
    (R0() < 0.5 ? spA : spB).push({ p: [x, y, 0.015], s: [s * (1 + R0() * 1.6), s * 0.45, 0.03] });
  }
  instBoxes(scene, kit.mat(0xa8663f), spA, false); instBoxes(scene, kit.mat(0xfff5e6), spB, false);

  // trench in front of the section (seen only in cutaway shots)
  kit.box(scene, [2 * BX, 0.2, BX + 2], 0xb98a5e, [0, YB - 0.2, BX / 2 + 1]);
  kit.box(scene, [2, -YB, BX + 2], 0xd6a473, [-BX - 1, YB, BX / 2 + 1]);
  kit.box(scene, [2, -YB, BX + 2], 0xd6a473, [BX + 1, YB, BX / 2 + 1]);
  kit.box(scene, [2 * BX + 4, -YB, 2], 0xd6a473, [0, YB, BX + 2]);

  // ---------------- pit wall panels (smooth, lime-washable) ----------------
  const washMat = kit.mat(0xd9b48a, { unique: true }); washMat.side = THREE.DoubleSide;
  const rimMat = kit.mat(0xc99a68, { unique: true }); rimMat.side = THREE.DoubleSide;
  const WASH0 = new THREE.Color(0xd8b088), WASH1 = new THREE.Color(0xf6efe2);
  const TWO = Math.PI * 2, norm = a => { while (a < -Math.PI / 2) a += TWO; while (a >= 1.5 * Math.PI) a -= TWO; return a; };
  const openings = (y0, y1) => {
    const o = [];
    rooms.forEach(r => { if (r.y0 < y1 - 1e-3 && r.y1 > y0 + 1e-3) { const hw = Math.asin(r.w / 2 / R); o.push([r.th, hw]); } });
    if (y0 < -5.5) o.push([-Math.PI / 2, Math.asin(1 / R)]);
    const out = [], LO = -Math.PI / 2, HI = 1.5 * Math.PI;
    o.forEach(([c, hw]) => {
      const a = norm(c) - hw, b = norm(c) + hw;
      if (a < LO) { out.push([LO, b]); out.push([a + TWO, HI]); }
      else if (b > HI) { out.push([a, HI]); out.push([LO, b - TWO]); }
      else out.push([a, b]);
    });
    return out;
  };
  const ySegs = [[FLOOR, -5.2], [-5.2, -4.6], [-4.6, -2.6], [-2.6, -0.7], [-0.7, 0]];
  ySegs.forEach(([y0, y1]) => {
    const op = openings(y0, y1);
    const cuts = [-Math.PI / 2, Math.PI / 2, 1.5 * Math.PI];
    // free intervals = [-pi/2, 3pi/2] minus openings, split at pi/2
    let free = [[-Math.PI / 2, 1.5 * Math.PI]];
    op.forEach(([a, b]) => { free = free.flatMap(([c, d]) => (b <= c || a >= d ? [[c, d]] : [[c, Math.max(c, a)], [Math.min(d, b), d]].filter(([e, f]) => f - e > 1e-3))); });
    free = free.flatMap(([c, d]) => (c < Math.PI / 2 && d > Math.PI / 2 ? [[c, Math.PI / 2], [Math.PI / 2, d]] : [[c, d]]));
    free.forEach(([c, d]) => {
      const g = new THREE.CylinderGeometry(R, R, y1 - y0, Math.max(2, Math.ceil((d - c) / 0.07)), 1, true, c, d - c);
      const m = new THREE.Mesh(g, y0 > -1 ? rimMat : washMat); m.position.y = (y0 + y1) / 2; m.receiveShadow = true; m.castShadow = true;
      ((c + d) / 2 < Math.PI / 2 ? frontG : scene).add(m);
    });
    void cuts;
  });
  // painted door frames around each room opening
  const frameMat = kit.mat(0x2f6f9f);
  rooms.forEach(r => {
    const hw = Math.asin(r.w / 2 / R), h = r.y1 - r.y0;
    const G = r.split ? null : (r.u[1] > 0.1 ? frontG : scene);
    r.frames = [];
    const put = (g, th, y, w, hh) => { const m = kit.box(g, [w, hh, 0.12], 0, [(R - 0.05) * Math.sin(th), y, (R - 0.05) * Math.cos(th)], { center: true, material: frameMat }); m.rotation.y = th; r.frames.push(m); };
    const jamb = th => put(r.split ? (Math.cos(th) > 0 ? frontG : scene) : G, th, (r.y0 + r.y1) / 2, 0.22, h);
    jamb(r.th - hw); jamb(r.th + hw);
    if (r.split) { put(scene, r.th - hw / 2, r.y1 + 0.1, r.w / 2 + 0.2, 0.22); put(frontG, r.th + hw / 2, r.y1 + 0.1, r.w / 2 + 0.2, 0.22); }
    else put(G, r.th, r.y1 + 0.1, r.w + 0.4, 0.22);
  });
  // pit floor (two halves)
  const pitFloorMat = kit.mat(0xd6b282);
  [[0, Math.PI, scene], [Math.PI, Math.PI, frontG]].forEach(([a, l, g]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(R + 0.2, 40, a, l), pitFloorMat); m.rotation.x = -Math.PI / 2; m.position.y = FLOOR + 0.01; m.receiveShadow = true; g.add(m); });

  // ---------------- room liners, plugs, furniture ----------------
  const plugs = [];
  rooms.forEach(r => {
    const halves = r.split ? [[-r.w / 2, 0, scene], [0, r.w / 2, frontG]] : [[-r.w / 2, r.w / 2, r.u[1] > 0.1 ? frontG : scene]];
    const h = r.y1 - r.y0, len = r.s1 - R, sm = (R + r.s1) / 2;
    halves.forEach(([pa, pb, G]) => {
      const g = new THREE.Group(); g.rotation.y = r.phi; G.add(g);
      const pm = (pa + pb) / 2, pw = pb - pa;
      kit.box(g, [len, 0.06, pw], 0, [sm, r.y1 - 0.06, pm], { material: washMat });
      kit.box(g, [0.06, h, pw], 0, [r.s1 - 0.03, r.y0, pm], { material: washMat });
      if (Math.abs(pa + r.w / 2) < 1e-6) kit.box(g, [len, h, 0.06], 0, [sm, r.y0, pa + 0.03], { material: washMat });
      if (Math.abs(pb - r.w / 2) < 1e-6) kit.box(g, [len, h, 0.06], 0, [sm, r.y0, pb - 0.03], { material: washMat });
      kit.box(g, [len, 0.04, pw], r.floorC, [sm, r.y0, pm]);
      // plug: fills the room, shrinks from the pit side outward
      const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(-0.5, 0.5, 0);
      const pl = new THREE.Mesh(geo, kit.mat(bandCol((r.y0 + r.y1) / 2))); pl.castShadow = pl.receiveShadow = true;
      pl.position.set(r.s1, r.y0, pm); pl.scale.set(r.s1 - (R - 0.02), h, pw - 0.002); g.add(pl);
      plugs.push({ r, m: pl, len: r.s1 - (R - 0.02) });
    });
    r.light = new THREE.PointLight(0xffc27a, 0, 9, 1.4);
    r.light.position.set(r.u[0] * (R + r.L * 0.55) + (r.split ? 0 : 0), r.y1 - 0.6, r.u[1] * (R + r.L * 0.55) - (r.split ? 0.8 : 0));
    if (r.n !== 'bed2') scene.add(r.light);
  });
  const wp = (r, s, p, y) => new THREE.Vector3(r.u[0] * s - r.u[1] * p, y, r.u[1] * s + r.u[0] * p);  // room-local -> world
  // bedroom: bed, chest, lamp, rug pattern
  const bed = RM.bed, kitchen = RM.kitchen, stable = RM.stable, sE = RM.storeE, sN = RM.storeN;
  kit.box(scene, [2.2, 0.45, 1.2], 0xf4efe4, [8.6, FLOOR, -0.85]); kit.box(scene, [2.2, 0.15, 1.2], 0x3f7f8f, [8.6, FLOOR + 0.45, -0.85]);
  kit.box(scene, [1.0, 0.7, 0.6], 0x8a5a3a, [10.3, FLOOR, -1.2]);
  kit.box(scene, [2.6, 0.03, 1.2], 0xf2c14e, [6.4, FLOOR + 0.04, -0.7]);
  kit.box(frontG, [2.2, 0.45, 1.2], 0xf4efe4, [9.4, FLOOR, 0.85]);
  // east store: pots + sacks (cut in the section)
  const potGeo = new THREE.SphereGeometry(0.32, 10, 8);
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(potGeo, kit.mat(k % 2 ? 0xb5652e : 0xc98a55)); m.scale.set(1, 1.35, 1); m.position.set(5.6 + k * 0.55, -4.6 + 0.42, -0.6 - (k % 2) * 0.35); m.castShadow = true; scene.add(m); }
  for (let k = 0; k < 3; k++) kit.box(scene, [0.6, 0.55, 0.5], 0xe9dcc0, [8.4 + k * 0.5, -4.6, -0.75]);
  // kitchen hearth + fire, stable goats + hay, north store dates basket
  const kc = wp(kitchen, R + 1.6, 0, FLOOR);
  kit.box(scene, [1.2, 0.35, 1.2], 0x6b5a48, [kc.x, FLOOR, kc.z]);
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 7), kit.mat(0xffa030, { emissive: 0xff6a10, emissiveIntensity: 2, unique: true })); fire.position.set(kc.x, FLOOR + 0.75, kc.z); scene.add(fire);
  const pot = new THREE.Mesh(potGeo, kit.mat(0x3a3a3a)); pot.position.set(kc.x + 0.6, FLOOR + 0.6, kc.z - 0.4); scene.add(pot);
  const sc = wp(stable, R + 3.2, 0, FLOOR);
  kit.box(scene, [1.4, 0.5, 1.0], 0xe6c45c, [sc.x, FLOOR, sc.z]);
  const sGoats = [0, 1].map(k => { const g = goat(kit, scene, k ? 0x3b3330 : 0xf1ece2, k * 2); const p = wp(stable, R + 0.3 + k * 1.7, k ? 0.6 : -0.5, FLOOR); g.position.copy(p); g.rotation.y = stable.phi + Math.PI + (k ? 0.4 : -0.3); return g; });
  const basketGeo = new THREE.CylinderGeometry(0.42, 0.32, 0.4, 12), basketGeoS = new THREE.CylinderGeometry(0.25, 0.2, 0.3, 10);
  const basket = new THREE.Mesh(basketGeo, kit.mat(0xb48a4a)); basket.position.set(0.1, -4.6 + 0.2, -5.5); basket.castShadow = true; scene.add(basket);
  const dateGeo = new THREE.SphereGeometry(0.09, 6, 5);
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(dateGeo, kit.mat(0x6b2f16)); m.position.set(0.1 + Math.cos(k * 2.4) * 0.25 * ((k % 3) / 2 + 0.3), -4.15 + (k % 2) * 0.06, -5.5 + Math.sin(k * 2.4) * 0.25 * ((k % 3) / 2 + 0.3)); scene.add(m); }
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(potGeo, kit.mat(0xc98a55)); m.scale.set(1, 1.35, 1); m.position.set(-0.8 + (k % 2) * 1.6, -4.6 + 0.42, -6.6 - Math.floor(k / 2) * 0.9); scene.add(m); }

  // courtyard details: wall niches, pegs with baskets, washing line, jars, bench
  const decoB = new THREE.Group(), decoF = new THREE.Group(); scene.add(decoB); frontG.add(decoF);
  const freeAng = th => rooms.every(r => Math.abs(Math.atan2(Math.sin(th - r.th), Math.cos(th - r.th))) > Math.asin(r.w / 2 / R) + 0.2) && Math.abs(Math.atan2(Math.sin(th + Math.PI / 2), Math.cos(th + Math.PI / 2))) > 0.45;
  for (let k = 0; k < 26; k++) {
    const th = k / 26 * TWO + 0.11, y = k % 2 ? -1.5 : -6.0 + (k % 3) * 0.2;
    if (!freeAng(th) || Math.abs(th - (Math.PI + 0.44)) < 0.25) continue;
    const g = Math.cos(th) > 0 ? decoF : decoB;
    const n = kit.box(g, [0.55, 0.65, 0.1], 0x6b4a34, [(R - 0.03) * Math.sin(th), y, (R - 0.03) * Math.cos(th)], { center: true }); n.rotation.y = th;
    if (k % 4 === 1) { const b = new THREE.Mesh(basketGeoS, kit.mat(0xb48a4a)); b.position.set((R - 0.35) * Math.sin(th), y - 0.7, (R - 0.35) * Math.cos(th)); g.add(b); kit.rod(g, [(R - 0.1) * Math.sin(th), y - 0.25, (R - 0.1) * Math.cos(th)], [(R - 0.35) * Math.sin(th), y - 0.5, (R - 0.35) * Math.cos(th)], 0.03, 0x7a5a3a); }
  }
  const lineA = new THREE.Vector3(R * Math.sin(-0.55), -4.4, R * Math.cos(-0.55)), lineB = new THREE.Vector3(R * Math.sin(0.75), -4.4, R * Math.cos(0.75));
  kit.rod(decoF, lineA.toArray(), lineB.toArray(), 0.025, 0x5a4a3a);
  const cloths = []; for (let k = 0; k < 5; k++) { const p = lineA.clone().lerp(lineB, 0.15 + k * 0.17); const piv = new THREE.Group(); piv.position.copy(p); decoF.add(piv); const c = kit.box(piv, [0.7, 0.9, 0.03], [0xb5452f, 0x3f7f8f, 0xf2c14e, 0xf4efe4, 0x3f5f8f][k], [0, -0.9, 0]); piv.lookAt(0, -5, 0); piv.rotateY(Math.PI / 2); cloths.push(piv); }
  for (let k = 0; k < 6; k++) { const th = 0.5 + k * 0.42, m = new THREE.Mesh(potGeo, kit.mat(k % 2 ? 0xb5652e : 0xc98a55)); m.scale.set(1.1, 1.5, 1.1); m.position.set((R - 0.55) * Math.sin(th), FLOOR + 0.45, (R - 0.55) * Math.cos(th)); m.castShadow = true; (m.position.z > 0 ? decoF : decoB).add(m); }
  kit.box(decoB, [1.8, 0.45, 0.5], 0xf3ece0, [-2.6, FLOOR, -3.2]).rotation.y = 0.6;
  // footholds under the north store
  const holds = [];
  for (let k = 0; k < 7; k++) { const th = Math.PI + 0.38 + (k % 2) * 0.12, y = FLOOR + 0.55 + k * 0.48; holds.push(new THREE.Vector3(R * Math.sin(th), y, R * Math.cos(th))); }
  holds.forEach(p => { const m = kit.box(scene, [0.34, 0.16, 0.2], 0x5a4030, [p.x * 0.985, p.y, p.z * 0.985]); m.lookAt(0, p.y, 0); });

  // tunnel ramp floor, plug, mouth, lid
  const rampLen = Math.hypot(11, 3.6);
  const ramp = kit.box(scene, [rampLen, 0.06, 1.0], 0xcfae7f, [0, 0, 0], { center: true }); ramp.position.set(-9.5, (tunA(-4) + tunA(-15)) / 2 + 0.03, -0.5); ramp.rotation.z = -Math.atan2(3.6, 11);
  const ramp2 = kit.box(frontG, [rampLen, 0.06, 1.0], 0xcfae7f, [0, 0, 0], { center: true }); ramp2.position.set(-9.5, ramp.position.y, 0.5); ramp2.rotation.z = ramp.rotation.z;
  const tunMat = kit.mat(0xb98a5e);
  [[-0.97, 0.04, scene], [0.97, 0.04, frontG]].forEach(([zc, d, G]) => { const m = kit.box(G, [rampLen, TH, d], 0, [0, 0, 0], { center: true, material: tunMat }); m.position.set(-9.5, ramp.position.y + TH / 2, zc); m.rotation.z = ramp.rotation.z; });
  [[-0.5, scene], [0.5, frontG]].forEach(([zc, G]) => { const m = kit.box(G, [rampLen, 0.05, 1.0], 0, [0, 0, 0], { center: true, material: tunMat }); m.position.set(-9.5, ramp.position.y + TH - 0.05, zc); m.rotation.z = ramp.rotation.z; });
  const tgeo = new THREE.BoxGeometry(1, 1, 1); tgeo.translate(-0.5, 0.5, 0);
  const tPlugs = [[-0.5, scene], [0.5, frontG]].map(([zc, G]) => {
    const g = new THREE.Group(); g.position.set(-4.45, tunA(-4.45) - 0.05, zc); g.rotation.z = -Math.atan2(3.6, 11); G.add(g);
    const m = new THREE.Mesh(tgeo, kit.mat(0xd6a473)); m.scale.set(rampLen - 0.3, TH + 0.25, 0.998); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  });
  const lid = kit.box(scene, [2.3, 0.3, 4.6], GROUND, [-15, -0.28, -6.9]);
  const portal = new THREE.Group(); portal.position.set(-15, 0, -4.6); scene.add(portal);
  kit.box(portal, [0.5, 1.0, 0.5], 0xf3ece0, [-1.25, -0.2, 0]); kit.box(portal, [0.5, 1.0, 0.5], 0xf3ece0, [1.25, -0.2, 0]); kit.box(portal, [3.0, 0.4, 0.6], 0xf3ece0, [0, 0.6, 0]);
  const wood = kit.box(portal, [1.8, 0.12, 0.12], 0x7a5a3a, [0, 0.5, 0.35]);

  // pit plug (dug out in S4) + rim parapet + soil heaps
  const plugMat = kit.mat(GROUND, { unique: true });
  const pitPlug = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.01, R - 0.01, 1, 40), [kit.mat(0xd6a473), plugMat, plugMat]);
  pitPlug.castShadow = pitPlug.receiveShadow = true; scene.add(pitPlug);
  const rim = [];
  for (let k = 0; k < 46; k++) {
    const a = k / 46 * TWO, x = (R + 0.45) * Math.sin(a), z = (R + 0.45) * Math.cos(a);
    if (x < -13 && Math.abs(z) < 2) continue;
    const m = kit.box(z > 0.3 ? frontG : scene, [0.7, 0.42 + R0() * 0.18, 0.55], R0() < 0.5 ? 0xead6b2 : 0xd9bf94, [x, 0, z]); m.rotation.y = a; rim.push(m);
  }
  const heapGeo = new THREE.ConeGeometry(1, 1, 8); heapGeo.translate(0, 0.5, 0);
  const heaps = [[-9, -6], [7, -9], [9, 7], [-6, 10], [12, -2]].map(([x, z], k) => { const m = new THREE.Mesh(heapGeo, kit.mat(k % 2 ? 0xd6a473 : 0xe0b98a)); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; (z > 0 ? frontG : scene).add(m); return m; });

  // ---------------- desert ground with holes ----------------
  const pits2 = [];
  const R1 = rng(77);
  while (pits2.length < 20) {
    const a = R1() * TWO, d = 44 + R1() * 80, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > 45 && x < -60) continue;                          // hook corridor + house area
    if (Math.hypot(x + 70, z - 24) < 22) continue;
    if (Math.abs(x) < 44 && Math.abs(z) < 44) continue;
    const r = 3.4 + R1() * 1.6;
    if (pits2.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r + 11)) continue;
    pits2.push({ x, z, r });
  }
  pits2.sort((a, b) => Math.hypot(a.x - 40, a.z + 40) - Math.hypot(b.x - 40, b.z + 40));
  const shape = new THREE.Shape([[-900, -900], [900, -900], [900, 900], [-900, 900]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hb = new THREE.Path([[-BX, -BX], [-BX, BX], [BX, BX], [BX, -BX]].map(([x, z]) => new THREE.Vector2(x, -z))); shape.holes.push(hb);
  pits2.forEach(q => { const p = new THREE.Path(); p.absarc(q.x, -q.z, q.r, 0, TWO, true); shape.holes.push(p); });
  const gmesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), kit.mat(GROUND)); gmesh.rotation.x = -Math.PI / 2; gmesh.receiveShadow = true; scene.add(gmesh);
  const p2Wall = kit.mat(0xf1e8d8, { unique: true }); p2Wall.side = THREE.DoubleSide;
  const p2Doors = [], p2Rims = [];
  pits2.forEach((q, k) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(q.r, q.r, 6.5, 28, 1, true), p2Wall); m.position.set(q.x, -3.25, q.z); m.receiveShadow = true; scene.add(m);
    const f = new THREE.Mesh(new THREE.CircleGeometry(q.r, 24), kit.mat(0xe7cfa6)); f.rotation.x = -Math.PI / 2; f.position.set(q.x, -6.5, q.z); f.receiveShadow = true; scene.add(f);
    for (let d = 0; d < 4; d++) { const a = d / 4 * TWO + k; p2Doors.push({ p: [q.x + Math.sin(a) * (q.r - 0.06), -5.6, q.z + Math.cos(a) * (q.r - 0.06)], s: [1.1, 1.8, 0.08], ry: a }); if (d % 2) p2Doors.push({ p: [q.x + Math.sin(a + 0.8) * (q.r - 0.06), -2.6, q.z + Math.cos(a + 0.8) * (q.r - 0.06)], s: [0.8, 1.1, 0.08], ry: a + 0.8 }); }
    for (let s = 0; s < 22; s++) { const a = s / 22 * TWO; p2Rims.push({ p: [q.x + Math.sin(a) * (q.r + 0.4), 0.2, q.z + Math.cos(a) * (q.r + 0.4)], s: [0.8, 0.4 + ((s * 7 + k) % 3) * 0.08, 0.55], ry: a }); }
  });
  instBoxes(scene, kit.mat(0x3a2a20), p2Doors, false);
  instBoxes(scene, kit.mat(0xe4cda6), p2Rims, true);
  const filmPit = pits2[0];
  const inPit2 = (x, z, m = 1.5) => pits2.some(q => Math.hypot(q.x - x, q.z - z) < q.r + m);
  const blocked = (x, z) => (Math.abs(x) < BX + 1.5 && Math.abs(z) < BX + 1.5) || inPit2(x, z) || Math.hypot(x + 70, z - 24) < 9;

  // dunes + hills
  const duneGeo = new THREE.SphereGeometry(1, 18, 10);
  const dunes = [];
  for (let n = 0; n < 34; n++) {
    let x, z; do { const a = R1() * TWO, d = 160 + R1() * 260; x = Math.cos(a) * d; z = Math.sin(a) * d; } while (inPit2(x, z, 30));
    dunes.push({ p: [x, -3, z], s: [24 + R1() * 30, 7 + R1() * 7, 14 + R1() * 16], ry: R1() * 3 });
  }
  for (let n = 0; n < 9; n++) dunes.push({ p: [-175 + n * 14 + R1() * 6, -2.5, 34 + R1() * 6], s: [9 + R1() * 6, 4 + R1() * 2.5, 6 + R1() * 4], ry: R1() * 0.6 });
  instGeo(scene, duneGeo, kit.mat(0xebc893), dunes.filter((_, i) => i % 2), true); instGeo(scene, duneGeo, kit.mat(0xdcb47e), dunes.filter((_, i) => !(i % 2)), true);
  const hillGeo = new THREE.ConeGeometry(1, 1, 9); hillGeo.translate(0, 0.5, 0);
  const hills = []; for (let n = 0; n < 22; n++) { const a = n / 22 * TWO + R1() * 0.2, d = 380 + R1() * 220; hills.push({ p: [Math.cos(a) * d, -2, Math.sin(a) * d], s: [70 + R1() * 70, 30 + R1() * 45, 70 + R1() * 70], ry: R1() * 3 }); }
  instGeo(scene, hillGeo, kit.mat(0xcf9f6c), hills.filter((_, i) => i % 2)); instGeo(scene, hillGeo, kit.mat(0xb98a5c), hills.filter((_, i) => !(i % 2)));

  // stones + scrub (dense along the hook corridor)
  const stA = [], stB = [], scA = [], scB = [];
  const stoneGeo = new THREE.DodecahedronGeometry(1, 0), scrubGeo = new THREE.IcosahedronGeometry(1, 0);
  const addStone = (x, z, s) => (R1() < 0.5 ? stA : stB).push({ p: [x, s * 0.25, z], s: [s * (0.8 + R1() * 0.8), s * 0.55, s * (0.8 + R1() * 0.6)], ry: R1() * 3 });
  const addScrub = (x, z, s) => (R1() < 0.5 ? scA : scB).push({ p: [x, s * 0.35, z], s: [s, s * (0.55 + R1() * 0.4), s * (0.8 + R1() * 0.4)], ry: R1() * 3 });
  for (let n = 0; n < 4200; n++) { const a = R1() * TWO, d = Math.sqrt(R1()) * 230, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!blocked(x, z)) addStone(x, z, 0.15 + R1() * 0.4); }
  for (let n = 0; n < 1400; n++) { const a = R1() * TWO, d = Math.sqrt(R1()) * 230, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!blocked(x, z)) addScrub(x, z, 0.4 + R1() * 0.8); }
  for (let n = 0; n < 1500; n++) { const x = -175 + R1() * 90, z = 60 + R1() * 26; if (Math.abs(z - 77.5) < 1.2) continue; addStone(x, z, 0.12 + R1() * 0.3); }
  for (let n = 0; n < 340; n++) { const x = -175 + R1() * 90, z = 62 + R1() * 22; if (Math.abs(z - 77.5) < 2.2) continue; addScrub(x, z, Math.abs(z - 77.5) < 5 ? 0.25 + R1() * 0.3 : 0.35 + R1() * 0.75); }
  for (let n = 0; n < 2600; n++) { const q = pits2[n % pits2.length], a = R1() * TWO, d = q.r + 1.5 + R1() * 16, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (!blocked(x, z)) addStone(x, z, 0.15 + R1() * 0.35); }
  for (let n = 0; n < 700; n++) { const q = pits2[n % pits2.length], a = R1() * TWO, d = q.r + 2 + R1() * 16, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (!blocked(x, z)) addScrub(x, z, 0.35 + R1() * 0.6); }
  instGeo(scene, stoneGeo, kit.mat(0xa77a52), stA); instGeo(scene, stoneGeo, kit.mat(0xf0e2c8), stB);
  instGeo(scene, scrubGeo, kit.mat(0x6f7d3e), scA); instGeo(scene, scrubGeo, kit.mat(0x93904f), scB);

  // block surface: stones, scrub, goats around the pit (front half hidden in cutaways)
  const bs = { front: [[], [], []], back: [[], [], []] };
  for (let n = 0; n < 1300; n++) {
    const x = (R1() - 0.5) * 2 * (BX - 0.5), z = (R1() - 0.5) * 2 * (BX - 0.5);
    if (Math.hypot(x, z) < R + 1.3 || (x > -17 && x < -13 && z > -10.5 && z < 1.5)) continue;
    const kind = R1() < 0.75 ? (R1() < 0.5 ? 0 : 1) : 2, sz = kind < 2 ? 0.15 + R1() * 0.35 : 0.35 + R1() * 0.6;
    bs[z > 0 ? 'front' : 'back'][kind].push({ p: [x, sz * (kind < 2 ? 0.25 : 0.35), z], s: [sz * (0.8 + R1() * 0.6), sz * 0.6, sz], ry: R1() * 3 });
  }
  [['front', frontG], ['back', scene]].forEach(([h, G]) => { instGeo(G, stoneGeo, kit.mat(0xa77a52), bs[h][0]); instGeo(G, stoneGeo, kit.mat(0xf0e2c8), bs[h][1]); instGeo(G, scrubGeo, kit.mat(0x6f7d3e), bs[h][2]); });
  // palms + olive trees
  const palms = [];
  for (let n = 0; n < 16; n++) palms.push(palm(kit, scene, [-170 + n * 5.5 + R1() * 3, 0, 58 + R1() * 6], 0.8 + R1() * 0.35, n));
  [[-58, 14], [-82, 30], [-60, 33], [44, 20], [48, -12], [-46, -30], [30, 52], [-40, 46], [60, 40], [-52, 0]].forEach(([x, z], n) => palms.push(palm(kit, scene, [x, 0, z], 0.9 + R1() * 0.3, n + 20)));
  for (let n = 0; n < 30; n++) { const a = R1() * TWO, d = 40 + R1() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d; if (blocked(x, z)) continue; const tr = kit.tree(scene, [x, 0, z], 0.7 + R1() * 0.4); tr.children[1].material = kit.mat(0x7d9a5a); }

  // more palms + olives around the other craters
  pits2.forEach((q, k) => { for (let j = 0; j < 2; j++) { const a = k * 1.7 + j * 2.6, d = q.r + 8 + j * 4; const x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (j === 0 && k > 3) palms.push(palm(kit, scene, [x, 0, z], 0.8 + (k % 3) * 0.1, k + 40)); else { const tr = kit.tree(scene, [x, 0, z], 0.8); tr.children[1].material = kit.mat(0x7d9a5a); } } });
  // village houses, road, cars
  for (let k = 0; k < 9; k++) { const x = 95 + k * 11 + R1() * 3, z = 70 + (k % 3) * 10; kit.box(scene, [6, 3, 5], 0xf3ece0, [x, 0, z]); kit.box(scene, [1.0, 1.9, 0.2], 0x3f6f9f, [x - 1, 0, z + 2.55]); if (k % 2) { const d = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8, 0, TWO, 0, Math.PI / 2), kit.mat(0xf3ece0)); d.position.set(x + 1, 3, z); scene.add(d); } }
  kit.box(scene, [900, 0.05, 7], 0x9c8366, [0, 0, 112]);
  const cars = [0, 1, 2].map(k => kit.car(scene, [0, 0.05, 112 + (k % 2 ? 1.7 : -1.7)], [0xf3ece0, 0xe86a5c, 0x4f8fd6][k], k % 2 ? Math.PI : 0));

  // ---------------- people + animals ----------------
  const robeCols = [0xf2ede2, 0x8a5a3a, 0x3f5f8f, 0xd8c8a8, 0xb5452f, 0x5a6b4a];
  const herd = []; for (let k = 0; k < 9; k++) herd.push({ g: goat(kit, scene, [0xf1ece2, 0x3b3330, 0x8a6a4a][k % 3], k), x0: -150 + k * 2.3 + R1() * 1.5, z: 72 + R1() * 2.5, ph: R1() * 6 });
  const herder = robed(kit, scene, [0, 0, 0], 0xf2ede2, 0xffffff, 1);
  const crook = kit.box(herder.userData.arm, [0.06, 1.8, 0.06], 0x7a5a3a, [0.05, -0.5, 0]);
  const donk = donkey(kit, scene, 3);
  const rider = robed(kit, scene, [0, 0, 0], 0x3f5f8f, 0xf2ede2, 2);
  // pit-house folk (courtyard + surface)
  const folk = [];
  const addFolk = (fn, col) => { const p = robed(kit, scene, [0, 0, 0], col, 0xffffff, folk.length); folk.push({ p, fn }); return p; };
  // surface walkers around the pit and between the other craters
  for (let k = 0; k < 28; k++) {
    const q = pits2[k % pits2.length], r = q.r + 3 + (k % 3), sp = (k % 2 ? 1 : -1) * (0.08 + (k % 4) * 0.02), ph = R1() * 6;
    addFolk(t => [q.x + Math.sin(ph + t * sp) * r, 0, q.z + Math.cos(ph + t * sp) * r, ph + t * sp + Math.PI / 2 * Math.sign(sp)], robeCols[k % 6]);
  }
  for (let k = 0; k < 14; k++) { const q = pits2[k], ph = R1() * 6; addFolk(t => [q.x + Math.sin(ph + t * 0.3) * (q.r - 1.2), -6.5, q.z + Math.cos(ph + t * 0.3) * (q.r - 1.2), ph + t * 0.3 + Math.PI / 2], robeCols[(k + 2) % 6]); }
  const yardGoats = []; for (let k = 0; k < 22; k++) { const q = pits2[(k * 3) % pits2.length]; const g = goat(kit, scene, [0xf1ece2, 0x3b3330, 0x8a6a4a][k % 3], k + 5); yardGoats.push({ g, q, ph: R1() * 6, r: q.r + 6 + (k % 3) }); }

  // ---------------- mud-brick house ----------------
  const HX = -70, HZ = 24;
  const bricks = [];
  for (let c = 0; c < 8; c++) {
    const y = c * 0.3 + 0.15, off = (c % 2) * 0.3;
    const wall = (x0, z0, dx, dz, n, skip) => { for (let k = 0; k < n; k++) { const s = k * 0.62 + off; if (s > n * 0.62 - 0.3) continue; if (skip && skip(s, c)) continue; bricks.push({ x: HX + x0 + dx * (s + 0.3), y, z: HZ + z0 + dz * (s + 0.3), ry: dz ? Math.PI / 2 : 0, c }); } };
    wall(-2.5, 2, 1, 0, 8, (s, c) => (s > 2.0 && s < 3.0 && c < 7) || (s > 3.6 && s < 4.4 && c > 3 && c < 6));
    wall(-2.5, -2, 1, 0, 8);
    wall(-2.5, -1.7, 0, 1, 6);
    wall(2.5, -1.7, 0, 1, 6, (s, c) => s > 1.6 && s < 2.4 && c > 3 && c < 6);
  }
  const brickMat = kit.mat(0xb07a4e, { unique: true });
  const brickM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.28, 0.32), brickMat, bricks.length); brickM.castShadow = brickM.receiveShadow = true; scene.add(brickM);
  const _o = new THREE.Object3D();
  const setBricks = t => { bricks.forEach((b, i) => { const k = prog(t, T0(1) + 0.15 + b.c * 0.22 + (i % 9) * 0.012, 0.35, ease.out); _o.position.set(b.x, b.y + (1 - k) * 6, b.z); _o.rotation.set(0, b.ry, (1 - k) * 1.2); _o.scale.setScalar(Math.max(0.001, k)); _o.updateMatrix(); brickM.setMatrixAt(i, _o.matrix); }); brickM.instanceMatrix.needsUpdate = true; };
  kit.box(scene, [5.2, 0.06, 4.2], 0x9c7456, [HX, 0, HZ]);
  const resident = robed(kit, scene, [HX + 0.6, 0, HZ + 3.2], 0xb5452f, 0xffffff, 4); resident.rotation.y = -Math.PI / 2;
  const fan = kit.box(resident.userData.arm, [0.45, 0.5, 0.05], 0xf2c230, [0.1, -0.6, 0.1]);
  const twig = kit.box(resident.userData.arm, [0.04, 0.04, 0.55], 0x6b4f36, [0.05, -0.62, 0.2]);
  const lone = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(scrubGeo, kit.mat(0x6f7d3e)); m.scale.set(0.6, 0.45, 0.55); m.position.set(HX + 4.5 + k * 0.7, 0.25, HZ + 4 - k * 0.5); scene.add(m); lone.push(m); }
  const heat = []; for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), new THREE.MeshBasicMaterial({ color: 0xff8a40, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); heat.push({ m, a: R1(), x: (R1() - 0.5) * 4.5, z: (R1() - 0.5) * 3 }); }
  const frostMat = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0, depthWrite: false });
  const frost = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), frostMat); scene.add(m); frost.push({ m, a: R1(), b: R1(), c: R1() }); }

  // ---------------- dig crew (S4), walker (S7-S8), painter, climber, family ----------------
  const crew = [0, 1, 2, 3, 4].map(k => digger(kit, scene, [0, 0, 0], robeCols[k % 6], k * 1.3));
  const carriers = [0, 1, 2, 3].map(k => { const p = robed(kit, scene, [0, 0, 0], robeCols[(k + 3) % 6], 0xffffff, k); const b = new THREE.Mesh(basketGeo, kit.mat(0xb48a4a)); b.scale.setScalar(0.8); b.position.y = 1.95; p.add(b); return p; });
  const walker = robed(kit, scene, [0, 0, 0], 0x3f5f8f, 0xffffff, 7);
  const tDig = [0, 1].map(k => digger(kit, scene, [0, 0, 0], robeCols[k + 2], k * 2));
  const chips = []; for (let n = 0; n < 24; n++) { const c = kit.box(scene, [0.18, 0.18, 0.18], 0xe9cc9f, [0, 0, 0], { center: true }); c.castShadow = false; chips.push({ c, a: R1(), b: R1(), d: R1() }); }
  const passer = robed(kit, scene, [0, 0, 0], 0x8a5a3a, 0xffffff, 8);
  const painter = robed(kit, scene, [0, 0, 0], 0xd8c8a8, 0xffffff, 9);
  kit.box(painter.userData.arm, [0.05, 1.6, 0.05], 0x7a5a3a, [0.25, -0.4, 0]); kit.box(painter.userData.arm, [0.3, 0.12, 0.2], 0xffffff, [0.25, 0.42, 0]);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.35, 10), kit.mat(0xffffff)); scene.add(bucket);
  const climber = robed(kit, scene, [0, 0, 0], 0xb5452f, 0xffffff, 10);
  const cBasket = new THREE.Mesh(basketGeo, kit.mat(0xb48a4a)); cBasket.scale.setScalar(0.6); cBasket.position.set(0, 1.0, -0.35); climber.add(cBasket);
  const family = [0, 1, 2].map(k => { const p = robed(kit, scene, [6.2 + k * 1.3, FLOOR, -0.9 + (k % 2) * 0.3], robeCols[k + 1], 0xffffff, k + 11); p.rotation.y = Math.PI / 2 + 0.3 * k; if (k === 2) p.scale.setScalar(0.65); return p; });
  const yardWoman = robed(kit, scene, [-1.5, FLOOR, -1.8], 0x3f5f8f, 0xf2ede2, 13);
  const yGoats = [0, 1].map(k => { const g = goat(kit, scene, k ? 0x8a6a4a : 0xf1ece2, k + 20); return g; });

  // thermometers (S10)
  const thYard = thermometer(kit, scene, [0.6, FLOOR, -1.0], 3.2), thRoom = thermometer(kit, scene, [6.6, FLOOR, -1.0], 2.0);
  // heat slab + arrows (S9) and night heat motes (S11)
  const heatSlabMat = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0, depthWrite: false });
  const heatSlab = new THREE.Mesh(new THREE.PlaneGeometry(2 * BX, 2.4), heatSlabMat); heatSlab.position.set(0, -1.3, 0.04); scene.add(heatSlab);
  const coolSlabMat = new THREE.MeshBasicMaterial({ color: 0xff9a40, transparent: true, opacity: 0, depthWrite: false });
  const coolSlab = new THREE.Mesh(new THREE.PlaneGeometry(2 * BX, 6.4), coolSlabMat); coolSlab.position.set(0, -5.2, 0.035); scene.add(coolSlab);
  const arrows = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 6), kit.mat(0xff5a1e, { emissive: 0xff5a1e, emissiveIntensity: 0.9 })); m.rotation.x = Math.PI; m.position.z = 0.4; scene.add(m); arrows.push({ m, x: -14 + k * 2.1 + (k % 2) * 0.6, ph: (k * 0.37) % 1 }); }
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffa040 }), 90); motes.frustumCulled = false; scene.add(motes);
  // light beams (S13)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const beams = [];
  const beam = (a, b, w) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, w), beamMat); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.y = A.distanceTo(B); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.renderOrder = 3; scene.add(m); beams.push(m); };
  beam([-6, 8, 9], [-2.6, -6.5, 3.6], 0.5); beam([-2.6, -6.5, 3.6], [3.4, -6.8, -2.9], 0.35); beam([-6, 8, 7], [-3.4, -7.6, 2.6], 0.4); beam([-3.4, -7.6, 2.6], [6.5, -6.9, 0.3], 0.3);
  beam([-7, 8, 5], [-3.9, -3.4, 2.2], 0.4); beam([-3.9, -3.4, 2.2], [0, -3.8, -5.5], 0.3);

  // stars (night)
  const starPos = []; for (let k = 0; k < 500; k++) { const a = R1() * TWO, e = 0.12 + R1() * 1.2; starPos.push(Math.cos(a) * Math.cos(e) * 800, Math.sin(e) * 800, Math.sin(a) * Math.cos(e) * 800); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })); stars.visible = false; scene.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf4f1e0, fog: false })); moon.position.set(-300, 260, -500); moon.visible = false; scene.add(moon);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false })); sunDisc.position.set(200, 150, -600); scene.add(sunDisc);

  // shimmer planes over the hook corridor
  const shim = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.4), new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); shim.push({ m, a: R1(), x: -170 + n * 9 }); }

  // dimension rods (S5) and the tunnel route overlay (S8)
  const dimMat = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4, unique: true });
  const dimA = kit.rod(scene, [-R, 0.35, 0.3], [R, 0.35, 0.3], 0.09, 0, { material: dimMat });
  const dimB = kit.rod(scene, [3.6, 0.35, 0.3], [3.6, FLOOR, 0.3], 0.09, 0, { material: dimMat });
  const dimEnds = [[-R, 0.35], [R, 0.35], [3.6, FLOOR + 0.1]].map(([x, y]) => kit.box(scene, [0.12, 0.7, 0.12], 0, [x, y, 0.3], { center: true, material: dimMat }));
  const route = [];
  const rt = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.9); for (let k = 0; k <= n; k++) route.push(kit.box(scene, [0.5, 0.06, 0.5], 0, [lerp(x0, x1, k / n), 0.04, lerp(z0, z1, k / n)], { material: dimMat })); };
  rt(-15, -9, -15, 0); rt(-14.1, 0, -5.2, 0);
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 4), dimMat); arrowTip.rotation.z = -Math.PI / 2; arrowTip.position.set(-4.6, 0.15, 0); scene.add(arrowTip);

  // Gus + cat
  const gus = kit.pigeon(scene, 0.35); gus.visible = false;
  const kitty = cat(kit, scene); kitty.position.set(0.55, -4.6, -6.0); kitty.rotation.y = Math.PI / 2 + 0.35;
  const dust = dustCloud(scene, 220, 7);

  // ---------------- HUD overlays (camera-locked; above/below the caption band) ----------------
  const hud = [];
  const TOP = 0.64, BOTTOM = -0.66;
  const fit = (s, maxW = 9.4) => { if (s.scale.x > maxW) { s.scale.multiplyScalar(maxW / s.scale.x); s.userData.baseScale = s.scale.clone(); } return s; };
  const H = (text, h, oy, a, b, opts = {}) => { const s = fit(kit.label(scene, text, [0, 0, 0], h, opts)); s.visible = false; const e = { s, ox: opts.ox ?? 0, oy, a, b }; hud.push(e); return e; };
  const HB = (text, h, ox, oy, a, b) => { const s = fit(kit.bubble(scene, text, [0, 0, 0], h), 7); s.visible = false; const e = { s, ox, oy, a, b }; hud.push(e); return e; };
  const HL = (h, oy, a, b, maxChars = 10, opts = {}) => { const s = fit(liveLabel(scene, [0, 0, 0], h, { maxChars, ...opts })); s.visible = false; const e = { s, ox: 0, oy, a, b }; hud.push(e); return e; };
  const w40 = wordAt(/^40|^forty/i, 0, 2.7), wNight = wordAt(/^night/i, T0(2), T0(2) + 2.2), wTimber = wordAt(/^timber/i, T0(3), T0(3) + 2.6);
  const wDown = wordAt(/^down/i, T0(4), T0(4) + 2.5), w9 = wordAt(/^9|^nine/i, T0(5), T0(5) + 1.2), wDeep = wordAt(/^deep/i, T0(5), T0(5) + 3);
  const wRoof = wordAt(/^roof/i, T0(6), T1(6) - 0.5), wTunnel = wordAt(/^tunnel/i, T0(7), T0(7) + 2.8), wBends = wordAt(/^bends/i, T0(8), T0(8) + 0.4);
  const wBatt = wordAt(/^battery/i, T0(9), T0(9) + 3.3), w45 = wordAt(/^45|^forty/i, T0(10), T0(10) + 2.1), w30 = wordAt(/^30|^thirty/i, T0(10), T0(10) + 4.7);
  const wRev = wordAt(/^reverse/i, T0(11), T0(11) + 1.2), wLime = wordAt(/^lime/i, T0(12), T0(12) + 2.8), wBounce = wordAt(/^bounces/i, T0(13), T0(13) + 0.7);
  const wKitchen = wordAt(/^kitchen/i, T0(14), T0(14) + 0.8), wStable = wordAt(/^stables/i, T0(14), T0(14) + 1.3), wStore = wordAt(/^storerooms/i, T0(14), T0(14) + 2.6);
  const wFoot = wordAt(/^footholds/i, T0(15), T0(15) + 1.7), wDates = wordAt(/^dates/i, T0(16), T0(16) + 1.7), wCat = wordAt(/^cat/i, T0(16), T0(16) + 2.5);
  const wCrater = wordAt(/^craters/i, T0(17), T0(17) + 1.3), wFilm = wordAt(/^film/i, T0(17), T0(17) + 3.6);
  H('40°C+ SUMMER DAYS', 1.05, TOP, w40 - 0.1, T0(1));
  H('MUD BRICK HOUSE', 1.2, TOP, T0(1) + 0.4, T0(2));
  H('OVEN BY DAY', 1.3, TOP, T0(2) + 0.6, wNight - 0.1, { color: '#ffd0a0' });
  H('COLD BY NIGHT', 1.3, TOP, wNight - 0.1, T0(3), { color: '#cfe8ff' });
  HB('Brrr…', 1.8, 0.1, -0.84, wNight + 0.6, T0(3));
  H('NO TIMBER', 1.5, TOP, wTimber - 0.1, T0(4));
  H('DIG DOWN', 1.6, TOP, wDown - 0.1, T0(5));
  H('≈ 9 m ACROSS', 1.25, TOP, w9 - 0.1, T0(6));
  H('NEARLY AS DEEP', 1.1, BOTTOM, wDeep - 0.1, T0(6));
  H('ROOMS CARVED SIDEWAYS', 0.95, TOP, T0(6) + 0.4, T0(7));
  H('EARTH = ROOF', 1.2, BOTTOM, wRoof - 0.1, T0(7));
  H('SLOPING TUNNEL', 1.25, TOP, wTunnel - 0.1, T0(8));
  H('IT BENDS', 1.4, TOP, wBends - 0.1, T0(9));
  const seeB = HB('Can\'t see in!', 1.4, -0.42, -0.86, T0(8) + 1.6, T0(9));
  H('THERMAL BATTERY', 1.2, TOP, T0(9) + 0.9, T0(10));
  H('EARTH SOAKS UP HEAT', 0.95, BOTTOM, wBatt - 0.1, T0(10));
  H('COURTYARD 45°C', 1.15, TOP, w45 - 0.1, T0(11), { color: '#ffb08a' });
  H('ROOMS UNDER 30°C', 1.05, BOTTOM, w30 - 0.3, T0(11), { color: '#bfe6ff' });
  H('HEAT FLOWS BACK IN', 1.0, TOP, wRev - 0.1, T0(12));
  H('LIME WASH', 1.5, TOP, wLime - 0.1, T0(13));
  H('BOUNCED LIGHT', 1.3, TOP, wBounce - 0.1, T0(14), { color: '#fff1b8' });
  const lvl = HL(1.25, TOP, T0(14) + 0.1, T0(15), 10);
  H('STOREROOMS ABOVE', 1.0, BOTTOM, wStore - 0.1, T0(15));
  H('FOOTHOLDS', 1.4, TOP, wFoot - 0.1, T0(16));
  const catB = HB('Mine.', 1.6, 0, 0, wCat + 0.1, T0(17));
  H('CRATER VILLAGES', 1.1, TOP, wCrater - 0.1, wFilm - 0.1);
  const filmL = H('FILM SET ↓', 1.2, TOP, wFilm - 0.1, T0(18), { color: '#fff1b8' });
  H('MATMATA', 1.9, 0.66, T0(18) + 0.6, T0(19), { color: '#fff6e0' });
  H('Tunisia', 1.1, -0.66, T0(18) + 1.1, T0(19), { color: '#fff6e0' });
  const nextB = HB('Next?', 1.15, 0, 0, T0(19) + 0.3, 1e9);

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const dayHor = new THREE.Color(P.skyHorizon), goldHor = new THREE.Color('#ffe2b8'), daySun = new THREE.Color(0xfff6e8), goldSun = new THREE.Color(0xffb46b);
  const nightTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0b1631'); gr.addColorStop(0.55, '#24365e'); gr.addColorStop(1, '#3a4a70'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  let dayBg = null, goldK = 0, nightK = 0, cutaway = false;
  const cutSent = new Set([5, 6, 7, 9, 10, 11, 14]);
  const sentAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 - 0.001 <= t) i = k; return i; };
  const _v = new THREE.Vector3();

  // ---------------- timeline ----------------
  on(t => {
    const si = sentAt(t);
    cutaway = cutSent.has(si);
    frontG.visible = !cutaway;
    // sky: golden finale, night for S2 (after "night") and S11
    goldK = prog(t, T0(18) - 0.3, 1.6);
    if (dayBg) scene.background = dayBg;
    setGolden(goldK); dayBg = scene.background;
    nightK = (si === 2 && t >= wNight - 0.15) ? prog(t, wNight - 0.15, 0.5) : si === 11 ? 1 : 0;
    const night = nightK > 0.5;
    sun.intensity = lerp(2.6, 0.35, nightK); hemi.intensity = lerp(1.5 - 0.5 * goldK, 0.42, nightK);
    sun.color.copy(daySun).lerp(goldSun, goldK).lerp(new THREE.Color(0x9fb8ff), nightK);
    hemi.color.set(nightK > 0 ? 0xaabbee : 0xffffff);
    scene.fog.color.copy(dayHor).lerp(goldHor, goldK).lerp(new THREE.Color(0x2a3a60), nightK);
    if (night) scene.background = nightTex;
    stars.visible = moon.visible = night; sunDisc.visible = !night;
    hud.forEach(e => { e.s.visible = t >= e.a && t < e.b; if (e.s.visible) kit.popScale(e.s, popK(t, e.a)); });

    // S0 herd, herder, donkey rider, shimmer
    herd.forEach((h, k) => { const x = h.x0 + t * 1.6 + Math.sin(t * 0.7 + h.ph) * 0.4; h.g.position.set(x, 0, h.z + Math.sin(t * 0.9 + h.ph) * 0.4); h.g.rotation.y = Math.sin(t + h.ph) * 0.25; h.g.userData.walk(t, true); });
    herder.position.set(-153 + t * 1.6, 0, 73); herder.userData.walk(t); crook.rotation.x = Math.sin(t * 3) * 0.1;
    donk.position.set(-128 + t * 1.5, 0, 68.5); donk.userData.walk(t, true); rider.position.set(donk.position.x - 0.1, 1.05 + Math.abs(Math.sin(t * 6)) * 0.05, 68.5);
    shim.forEach(s => { const u = (t * 0.5 + s.a) % 1; s.m.position.set(s.x + Math.sin(t + s.a * 9) * 2, 0.6 + u * 1.5, 64 + s.a * 6); s.m.lookAt(camera.position); s.m.material.opacity = 0.2 * Math.sin(u * Math.PI); s.m.visible = t < T0(1); });
    palms.forEach(p => p.userData.sway(t));
    cars.forEach((c, k) => { const v = (k % 2 ? -1 : 1) * (9 + k * 2); c.position.x = -300 + (((k * 150 + v * t) % 600) + 600) % 600; });

    // S1-S3 mud house
    setBricks(t);
    const hot = si === 2 && t < wNight ? prog(t, T0(2) + 0.2, 1.2) : 0;
    brickMat.emissive.setRGB(0.55 * hot, 0.12 * hot, 0.02 * hot); brickMat.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 6);
    heat.forEach(h => { h.m.visible = false; const u = (t * 0.6 + h.a) % 1; h.m.position.set(HX + h.x + Math.sin(t * 3 + h.a * 9) * 0.4, 2.6 + u * 4.5, HZ + h.z); h.m.rotation.y = t * 0.8 + h.a * 6; h.m.material.opacity = 0.16 * Math.sin(u * Math.PI) * hot; });
    frostMat.opacity = si === 2 ? 0.9 * nightK : 0; frost.forEach(f => { f.m.visible = frostMat.opacity > 0.01; const u = (t * 0.25 + f.a) % 1; f.m.position.set(HX - 3 + f.b * 6, 3.2 - u * 3.2, HZ - 2.5 + f.c * 6); f.m.rotation.set(t * 2 + f.a, t, 0); });
    const resOn = si >= 1 && si <= 3;
    resident.visible = resOn;
    if (resOn) {
      fan.visible = si === 2 && t < wNight; twig.visible = si === 3;
      if (si === 3) { const k = prog(t, T0(3), D(3) * 0.7, ease.inOut); resident.position.set(HX + lerp(3.6, 4.2, k), 0, HZ + lerp(3.8, 2.4, k)); resident.rotation.y = lerp(-0.4, 2.6, k); resident.userData.walk(t, k < 0.98); resident.userData.arm.rotation.z = k > 0.98 ? 1.3 + Math.sin(t * 3) * 0.15 : resident.userData.arm.rotation.z; }
      else { resident.position.set(HX + 0.6, 0, HZ + 3.2); resident.rotation.y = -Math.PI / 2 + 0.3; resident.userData.walk(t, false); resident.userData.arm.rotation.z = fan.visible ? 1.2 + Math.sin(t * 16) * 0.5 : 0.2; resident.userData.body.position.x = night && si === 2 ? Math.sin(t * 40) * 0.03 : 0; }
    }

    // S4 dig: plug sinks, crew rides down, carriers haul soil to heaps
    const dig = prog(t, T0(4) + 0.6, D(4) - 0.6, ease.inOut);
    const yTop = lerp(0, FLOOR, dig);
    pitPlug.visible = dig < 0.999; pitPlug.scale.y = Math.max(0.001, yTop - FLOOR); pitPlug.position.y = (yTop + FLOOR) / 2;
    const digOn = si === 4;
    crew.forEach((d, k) => { d.visible = digOn; if (!digOn) return; const a = k / 5 * TWO + 0.3; d.position.set(Math.sin(a) * 2.6, yTop, Math.cos(a) * 2.6); d.rotation.y = a + Math.PI / 2; d.userData.swing(t); });
    carriers.forEach((c, k) => { c.visible = si === 4 || si === 3; const a = k / 4 * TWO + 0.8, u = ((t * 0.35 + k * 0.25) % 1), r = R + 1 + u * 7; c.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); c.rotation.y = a - Math.PI / 2; c.userData.walk(t); });
    heaps.forEach((h, k) => { const s = 0.3 + 1.6 * prog(t, T0(4) + 0.4 + k * 0.2, D(4)); h.scale.set(s * 1.4, s, s * 1.4); h.visible = si <= 4; });
    rim.forEach((m, k) => { const s = t < T0(4) ? 0.001 : popK(t, T0(4) + 0.8 + (k % 23) * 0.06, 0.4); m.scale.setScalar(Math.max(0.001, s)); });

    // S6 rooms carve (all at once from the pit side), S7 tunnel
    plugs.forEach(pl => { const lower = pl.r.y0 < -6; const a = lower ? T0(6) + 0.3 : T0(6) + 1.4; const k = prog(t, a, lower ? 2.2 : 1.8, ease.inOut); pl.m.visible = k < 0.999; pl.m.scale.x = Math.max(0.001, (1 - k) * pl.len); });
    const tk = prog(t, T0(7) + 0.5, D(7) - 1.0, ease.inOut);
    tPlugs.forEach(m => { m.visible = tk < 0.999; m.scale.x = Math.max(0.001, (1 - tk) * (rampLen - 0.3)); });
    lid.visible = t < T0(7) + 0.4; portal.visible = t >= T0(7) + 0.3; wood.visible = false;
    rooms.forEach(r => r.frames.forEach(m => (m.visible = t >= T0(6) + (r.y0 < -6 ? 1.0 : 2.0))));
    rooms.forEach(r => { const lit = r.n === 'bed2' ? 0 : clamp((t - T0(6) - 1.6) / 1.5); const nightBoost = si === 11 ? 2.2 : 1 + 2 * goldK; const sunBoost = t >= wBounce ? 1 + 0.8 * prog(t, wBounce, 1.2) : 1; r.light.intensity = 9 * lit * nightBoost * sunBoost * (1 + 0.05 * Math.sin(t * 9 + r.th)); });
    fire.scale.set(1 + Math.sin(t * 13) * 0.15, 1 + Math.sin(t * 17) * 0.25, 1); fire.material.emissiveIntensity = 1.6 + Math.sin(t * 11) * 0.5;

    // S5 dimension rods, S8 route
    const dk = prog(t, w9 - 0.2, 0.7, ease.out), dd = prog(t, wDeep - 0.3, 0.7, ease.out);
    kit.growRod(dimA, si === 5 ? dk : 0); kit.growRod(dimB, si === 5 ? dd : 0);
    dimEnds.forEach((m, k) => (m.visible = si === 5 && (k < 2 ? dk : dd) > 0.95));
    route.forEach((m, k) => { const a = T0(8) + 0.3 + k * 0.08; m.visible = si === 8 && t >= a; if (m.visible) m.scale.setScalar(popK(t, a, 0.3) + 0.001); });
    arrowTip.visible = si === 8 && t >= T0(8) + 0.3 + route.length * 0.08;
    // tunnel diggers at the carving front
    const fx = -4.45 - (1 - tk) * (rampLen - 0.3) * Math.cos(Math.atan2(3.6, 11)), tdOn = si === 7 && tk > 0.02 && tk < 0.98;
    tDig.forEach((d, k) => { d.visible = tdOn; if (!tdOn) return; const x = fx - 0.7 - k * 1.1; d.position.set(x, tunA(x), -0.45); d.rotation.y = 0; d.userData.swing(t); });
    chips.forEach(({ c, a, b, d }) => { c.visible = tdOn; if (!tdOn) return; const u = (t * 1.8 + a) % 1; c.position.set(fx - u * (1.2 + b * 2), tunA(fx) + 0.6 + b * 1.2 + u * 1.6 - u * u * 2.6, -0.2 - d * 0.7); c.rotation.set(t * 5 + a * 9, t * 4, 0); });
    // walker: down the tunnel (S7) / a passer-by on the surface (S8)
    walker.visible = si === 7 && tk > 0.4;
    if (walker.visible) {
      const u = prog(t, T0(7) + 1.6, D(7) - 1.6, ease.linear); const x = lerp(-14.5, -3.5, u);
      walker.position.set(x, tunA(x) + 0.03, -0.5); walker.rotation.y = 0; walker.userData.walk(t);
    }
    passer.visible = si === 8;
    if (passer.visible) { const u = prog(t, T0(8), D(8), ease.linear); const k = clamp(u / 0.55); passer.position.set(lerp(-22, -15.2, ease.out(k)), 0, -10.6); passer.rotation.y = u > 0.55 ? -Math.PI / 2 : 0; passer.userData.walk(t, u < 0.55); }

    // S9 heat soaks into the earth; S10 thermometers; S11 heat flows back at night
    heatSlabMat.opacity = si === 9 ? 0.5 * prog(t, T0(9) + 0.3, 1.0) * (0.75 + 0.25 * Math.sin(t * 5)) : 0; heatSlab.visible = heatSlabMat.opacity > 0.01;
    coolSlabMat.opacity = si === 11 ? 0.28 * (0.7 + 0.3 * Math.sin(t * 4)) : 0; coolSlab.visible = coolSlabMat.opacity > 0.01;
    arrows.forEach(a => { a.m.visible = si === 9; if (!a.m.visible) return; const u = (t * 0.6 + a.ph) % 1; a.m.position.set(a.x, 1.5 - u * 3.4, 0.4); a.m.scale.setScalar(Math.sin(u * Math.PI) + 0.01); });
    thYard.visible = thRoom.visible = si === 10;
    thYard.userData.set(0.35 + 0.6 * prog(t, T0(10) + 0.3, 1.8)); thRoom.userData.set(0.42 + Math.sin(t * 3) * 0.01);
    motes.visible = si === 11;
    if (motes.visible) { for (let k = 0; k < 90; k++) { const r = [bed, sE, bed][k % 3], u = ((t - T0(11)) * 0.35 + k / 90 * 3) % 1, sx = (k * 0.618) % 1, sy = (k * 0.371) % 1; const x = R + 0.6 + sx * (r.L - 1); const yS = r.n === 'storeE' ? -1.0 : -10.5, yE = (r.y0 + r.y1) / 2; _o.position.set(x, lerp(yS + sy * 0.8, yE, u), 0.25); _o.rotation.set(t * 3 + k, k, 0); _o.scale.setScalar(Math.sin(u * Math.PI) + 0.01); _o.updateMatrix(); motes.setMatrixAt(k, _o.matrix); } motes.instanceMatrix.needsUpdate = true; }
    family.forEach((p, k) => { p.visible = si === 11 || si === 14; p.userData.walk(t, false); p.userData.arm.rotation.z = Math.sin(t * 2 + k) * 0.3; });

    // S12 lime wash + painter; S13 beams
    const wk = prog(t, T0(12) + 0.3, 2.4, ease.inOut);
    washMat.color.copy(WASH0).lerp(WASH1, wk); washMat.emissive.setRGB((0.3 + 0.12 * goldK) * wk, (0.28 + 0.02 * goldK) * wk, (0.25 - 0.08 * goldK) * wk);
    painter.visible = si === 12 || si === 13;
    if (painter.visible) { const a = Math.PI * 0.62 + Math.sin(t * 0.8) * 0.15; painter.position.set(Math.sin(a) * (R - 0.9), FLOOR, Math.cos(a) * (R - 0.9)); painter.rotation.y = a - Math.PI / 2; painter.userData.arm.rotation.z = 2.2 + Math.sin(t * 8) * 0.5; bucket.position.set(painter.position.x * 0.8 + 0.4, FLOOR + 0.17, painter.position.z * 0.8); }
    bucket.visible = painter.visible;
    beamMat.opacity = si === 13 ? 0.32 * prog(t, wBounce - 0.3, 0.8) * (0.85 + 0.15 * Math.sin(t * 6)) : 0; beams.forEach(b => (b.visible = beamMat.opacity > 0.01));

    // courtyard life
    decoB.visible = decoF.visible = t >= T0(12);
    cloths.forEach((c, k) => (c.rotation.x = Math.sin(t * 1.8 + k) * 0.18));
    yardWoman.visible = si >= 12 && si <= 14 || si === 18; yardWoman.position.set(-1.5 + Math.sin(t * 0.5) * 1.2, FLOOR, -1.6 + Math.cos(t * 0.5) * 0.6); yardWoman.rotation.y = -t * 0.5; yardWoman.userData.walk(t);
    yGoats.forEach((g, k) => { const a = stable.th + 0.15 * (k ? 1 : -1) + Math.sin(t * 0.4 + k) * 0.2, r = R - 1.3 - k * 0.6; g.position.set(Math.sin(a) * r, FLOOR, Math.cos(a) * r); g.rotation.y = a + Math.PI / 2 + Math.sin(t + k); g.userData.walk(t, false); g.visible = t >= T0(12); });
    sGoats.forEach((g, k) => g.userData.walk(t, false));
    lvl.s.userData.set(t < wKitchen - 0.15 ? 'BEDROOMS' : t < wStable - 0.15 ? 'KITCHEN' : 'STABLES');

    // S15 climber on the footholds
    climber.visible = si === 15 || si === 14;
    if (climber.visible) {
      const u = prog(t, T0(15) + 0.2, D(15) - 0.4, ease.linear) * (holds.length - 1);
      const k = Math.min(holds.length - 2, Math.floor(u)), f = u - k, A = holds[k], B = holds[k + 1];
      _v.copy(A).lerp(B, ease.inOut(f)).multiplyScalar(0.9);
      climber.position.set(_v.x, _v.y - 1.15, _v.z); climber.lookAt(0, climber.position.y, 0); climber.rotateY(Math.PI);
      climber.userData.arm.rotation.z = 2.6 + Math.sin(t * 6) * 0.3;
      if (si === 14) { climber.position.set(0.8, FLOOR, -2.5); climber.rotation.y = 0.6; climber.userData.arm.rotation.z = 0.2; }
    }
    // cat (S16)
    const catK = popK(t, wCat - 0.15, 0.4);
    kitty.visible = t >= T0(15); kitty.position.y = -4.6 + (si === 16 ? 0.05 + 0.25 * catK : 0); kitty.userData.hiss(si === 16 ? catK : 0, t);
    if (si !== 16) kitty.position.set(0.55, -4.6, -6.6); else kitty.position.set(lerp(0.55, 0.45, catK), kitty.position.y, lerp(-6.6, -5.95, catK));

    // other craters' folk + goats
    folk.forEach(f => { const [x, y, z, ry] = f.fn(t); f.p.position.set(x, y, z); f.p.rotation.y = -ry; f.p.userData.walk(t); });
    yardGoats.forEach(y => { const a = y.ph + t * 0.12; y.g.position.set(y.q.x + Math.sin(a) * y.r, 0, y.q.z + Math.cos(a) * y.r); y.g.rotation.y = -a; y.g.userData.walk(t, true); });

    // Gus: gag at the north store (S16) and on the rim for the outro (S19)
    let gOn = false;
    if (si === 16) {
      gOn = true; const land = new THREE.Vector3(-0.35, -4.6, -4.75);
      const k = prog(t, T0(16), wDates - T0(16) + 0.1, ease.out);
      gus.scale.setScalar(0.38); gus.position.set(lerp(2.5, land.x, k), lerp(-1.0, land.y, k), lerp(1.5, land.z, k));
      gus.rotation.set(0, Math.PI / 2 + 0.25, 0); gus.userData.flap(t, k < 0.97);
      const back = prog(t, wCat + 0.15, 0.6, ease.out);
      if (back > 0) { gus.position.set(land.x + 0.9 * back, land.y + 1.0 * back + Math.sin(t * 9) * 0.05 * back, land.z + 1.2 * back); gus.userData.flap(t, true); gus.rotation.z = 0.25 * back; }
      else gus.rotation.z = 0;
    } else if (si === 19) {
      gOn = true; gus.scale.setScalar(0.6); gus.position.copy(GUS); gus.position.y += Math.abs(Math.sin(t * 5)) * 0.02; gus.rotation.set(0, GUS_RY + Math.sin(t * 2.2) * 0.12, 0); gus.userData.flap(t, false);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const GA = -0.55, GR = R + 0.45;
  const GUS = new THREE.Vector3(GR * Math.sin(GA), 0.52, GR * Math.cos(GA));
  const out = new THREE.Vector3(Math.sin(GA), 0, Math.cos(GA));
  const camDirG = out.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.75).normalize();          // camera side of Gus
  const GUS_RY = Math.atan2(-camDirG.z, camDirG.x) - 0.95;                                                // face mostly sideways to camera
  const _f = new THREE.Vector3(), _c = new THREE.Vector3();
  const tmpCam = camera.clone();
  const aimAt = (pos, target, ox, oy) => {           // look point so that `target` projects to (ox, oy)
    let L = target.clone();
    for (let it = 0; it < 4; it++) {
      tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.fov = camera.fov; tmpCam.updateProjectionMatrix();
      const p = target.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(tmpCam.fov / 2));
      const rgt = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 1);
      L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
    }
    return [L.x, L.y, L.z];
  };
  const post = (t, cam) => {
    hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy));
    // bubbles that follow characters (kept out of the caption band)
    const band = (oy, h) => (oy < 0.2 && oy + h > -0.2 ? (oy + h / 2 > 0 ? 0.22 : -0.2 - h) : oy);
    if (catB.s.visible) { const [x, y] = toNDC(cam, new THREE.Vector3(0.5, -3.9, -5.95)); hudPlace(catB.s, cam, x + 0.04, band(y + 0.05, 0.3)); }
    if (nextB.s.visible) { const [x, y] = toNDC(cam, gus.localToWorld(new THREE.Vector3(0.68, 1.2, 0))); hudPlace(nextB.s, cam, x + 0.13, Math.min(y, -0.37)); }
    if (seeB.s.visible) { const [x, y] = toNDC(cam, passer.position.clone().add(new THREE.Vector3(0, 2.0, 0))); hudPlace(seeB.s, cam, clamp(x - 0.05, -0.75, 0.45), band(y, 0.25)); }
    if (filmL.s.visible) { const [x, y] = toNDC(cam, new THREE.Vector3(filmPit.x, 2, filmPit.z)); hudPlace(filmL.s, cam, clamp(x, -0.6, 0.6), Math.max(0.3, Math.min(0.78, y + 0.18))); }
    if (gus.visible && t >= T0(19)) { const b = new THREE.Box3().setFromObject(gus); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < 8; i++) { const v = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } console.error(`gusbox t=${t.toFixed(2)} w=${((x1 - x0) / 2 * 100).toFixed(1)}% y=${((1 - y1) / 2 * 100).toFixed(1)}-${((1 - y0) / 2 * 100).toFixed(1)}%`); }
    cam.getWorldDirection(_f);
    _c.copy(cam.position).addScaledVector(_f, 6);
    dust.visible = !cutaway; dust.userData.update(t, _c, 12, t < T0(1) ? 0.5 : t >= T0(18) ? 0.18 : 0.32);
    const f = cam.position.clone().addScaledVector(_f, 30);
    sun.target.position.set(f.x, 0, f.z); sun.target.updateMatrixWorld();
    sun.position.set(f.x + 120 + 120 * goldK, 200 - 140 * goldK, f.z + 140);
  };
  const dir = withFollow(new Director(camera, { push: 0.14, drift: 0.3 }), post);
  // S0 hook: run low and fast alongside the goat herd through scrub and stones
  dir.follow(0, t => { const x = -166 + 8.5 * t; return { pos: [x, 1.0 + Math.sin(t * 2.6) * 0.15, 77.5], look: [x + 5.5, 0.9, 69.5] }; });
  // S1-S2 bricks drop in; day bakes, night freezes
  dir.add({ t0: T0(1), orbit: { center: [HX, 1.1, HZ], radius: 11, radius2: 7.5, height: 4.5, height2: 1.8, a0: 0.9, a1: -0.6, lookY: 0.4 }, ease: ease.linear, push: 0, drift: 0 })
  // S3 roofless walls, someone with a twig
    .add({ t0: T0(3), from: { pos: [HX + 9, 7.5, HZ + 10], look: [HX + 1, 0.8, HZ] }, to: { pos: [HX + 6, 5.2, HZ + 7], look: [HX + 1.5, 0.9, HZ + 0.8] }, push: 0, drift: 0.3 })
  // S4 dig the pit
    .add({ t0: T0(4), orbit: { center: [0, -2, 0], radius: 15, radius2: 9, height: 11, height2: 8, a0: 2.2, a1: 0.9, lookY: -1.5 }, push: 0, drift: 0 })
  // S5 cutaway: the whole pit
    .add({ t0: T0(5), from: { pos: [12, 10, 20], look: [0, -4.4, -1.5] }, to: { pos: [5, 6, 15], look: [0, -4.6, -1.5] }, push: 0, drift: 0.2 })
  // S6 rooms carve into the east wall
    .add({ t0: T0(6), from: { pos: [2, -4.6, 15], look: [7, -5, -1] }, to: { pos: [9.5, -5.2, 9.5], look: [8, -5.2, -1] }, push: 0, drift: 0.15 })
  // S7 sloping tunnel
    .add({ t0: T0(7), from: { pos: [-4, -3.5, 15.5], look: [-11, -5.2, -1] }, to: { pos: [-11, -3.8, 10.5], look: [-9, -5.8, -1] }, push: 0, drift: 0.15 });
  // S8 from above: the tunnel bends, the passer-by can't see in
  dir.follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-27, -23, k), lerp(9, 6.5, k), lerp(-21, -17, k)], look: [lerp(-11, -12, k), -1, lerp(-3, -4, k)] }; });
  // S9 thermal battery (section, heat soaks down)
  dir.add({ t0: T0(9), from: { pos: [-6, 1.5, 24], look: [1, -3, -1] }, to: { pos: [4, -1.0, 17], look: [3, -3.4, -1] }, push: 0, drift: 0.2 })
  // S10 thermometers
    .add({ t0: T0(10), from: { pos: [1.5, -5.0, 11.5], look: [3.6, -6.4, -1] }, to: { pos: [4.6, -5.6, 9.0], look: [3.6, -6.6, -1] }, push: 0, drift: 0.25 })
  // S11 night: heat flows back into the rooms
    .add({ t0: T0(11), from: { pos: [10, -1.0, 17], look: [6, -5.0, -1] }, to: { pos: [5, -3.6, 11], look: [7, -5.4, -1] }, push: 0, drift: 0.2 });
  // S12-S13 in the courtyard: walls turn white, light bounces in
  dir.add({ t0: T0(12), orbit: { center: [0, -6.4, 0], radius: 2.8, radius2: 2.4, height: 0, height2: 0.4, a0: -0.4, a1: -2.0, lookY: 0.15 }, ease: ease.linear, push: 0, drift: 0 });
  // S14 section: two levels
  dir.add({ t0: T0(14), from: { pos: [11, -3.0, 14], look: [7, -4.8, -1] }, to: { pos: [1.5, -3.4, 12.5], look: [1.5, -5.5, -3] }, push: 0, drift: 0.15 });
  // S15-S16 footholds up to the north store, then Gus raids the dates
  dir.follow(T0(15), t => {
    const a = prog(t, T0(15), D(15), ease.linear), b = prog(t, T0(16) - 0.2, 1.2, ease.inOut);
    const h = holds[Math.min(holds.length - 1, Math.round(a * (holds.length - 1)))];
    const p1 = [lerp(1.6, 1.3, a), lerp(-6.9, -5.0, a), lerp(1.2, 0.6, a)], l1 = [lerp(-1.4, -1.1, a), lerp(-6.6, -4.4, a), -3.9];
    const p2 = [lerp(1.0, 0.55, prog(t, T0(16), D(16))), -4.0, lerp(-1.4, -2.6, prog(t, T0(16), D(16)))], l2 = [0.0, -4.3, -5.4];
    void h;
    return { pos: p1.map((v, i) => lerp(v, p2[i], b)), look: l1.map((v, i) => lerp(v, l2[i], b)) };
  });
  // S17 aerial: crater villages
  dir.add({ t0: T0(17), orbit: { center: [filmPit.x, 0, filmPit.z], radius: 24, radius2: 15, height: 12, height2: 6.5, a0: Math.atan2(-filmPit.x, -filmPit.z) + 0.9, a1: Math.atan2(-filmPit.x, -filmPit.z) - 0.1, lookY: -3 }, push: 0, drift: 0 })
  // S18 golden hero
    .add({ t0: T0(18), from: { pos: [9, 19, 14], look: [0, -6, -1] }, to: { pos: [4.5, 12, 7], look: [0, -6.5, -1.5] }, ease: ease.inOut, push: 0, drift: 0.2 });
  // S19 Gus on the rim, camera closing in
  const gc = GUS.clone().add(new THREE.Vector3(0, 0.45, 0));
  dir.follow(T0(19), (t, u) => {
    const d = lerp(6.6, 5.8, ease.linear(u));
    const pos = gc.clone().addScaledVector(camDirG, d).add(new THREE.Vector3(0, 1.5 + 0.15 * d, 0));
    return { pos: [pos.x, pos.y, pos.z], look: aimAt([pos.x, pos.y, pos.z], gc, -0.2, -0.44) };
  });

  // blocking check on fixed shots (cutaway shots test only the back half)
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (!s.from) return; for (const u of [0, 0.5, 1]) { const p = s.from.pos.map((v, k) => lerp(v, s.to.pos[k], u)), l = s.from.look.map((v, k) => lerp(v, s.to.look[k], u)); if (!kit.isClear(earthBack, p, l, 2)) console.error(`matmata: shot ${i} blocked at u=${u}`); } });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // punch-zooms on punchlines and numbers
  dir.punch([0.3, w40, T0(2), wNight, wTimber, T0(4), w9, wRoof, T0(7) + 1.4, wBends, wBatt, w45, w30, wLime, wBounce, wFoot, wCat, wFilm, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.6, type: 'thud' }, { t: T0(4) + 0.8, type: 'thud' }, { t: T0(6) + 0.4, type: 'thud' }, { t: wBounce, type: 'ding' }, { t: wCat, type: 'ding' }, { t: T0(18) + 0.6, type: 'ding' });

  console.error(`matmata: ${nVox} voxel boxes, ${pits2.length} craters, ${bricks.length} bricks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

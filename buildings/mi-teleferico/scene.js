// Mi Teleferico (La Paz - El Alto) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, placeHud, avoidBand, terrain, inst, setInst, makePath, segBox } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const W = words || [];
  const atW = (re, after = 0) => (W.find(w => re.test(w.w) && w.s >= after) || {}).s;

  scene.fog.near = 420; scene.fog.far = 1700;

  // =============== terrain: canyon floor (La Paz, z > 0) -> steep wall -> plateau (El Alto, z < -240) ===============
  const PH = 150;
  function H(x, z) {
    const w = 18 * Math.sin(x * 0.012) + 9 * Math.sin(x * 0.033 + 1.3);
    const u = clamp((-z + w) / 240);
    let h = PH * u * u * (3 - 2 * u);
    h += 6 * Math.sin(x * 0.06) * Math.sin(u * Math.PI);
    h += 130 * sm(330, 540, z);                                    // far canyon wall
    h += 1.2 * Math.sin(x * 0.05 + z * 0.03);
    return h;
  }
  terrain(scene, [-700, -700, 700, 760], 12, H, (c, y, steep, x, z) => {
    if (z < -150 && y > PH - 6) c.set(0xb99d76);                    // altiplano
    else if (z > 300) c.set(steep > 0.5 ? 0x9a6248 : 0xb38563);
    else if (steep > 0.55) c.set(0x9c5f44);
    else c.set(y < 8 ? 0xc8b598 : 0xab7656);
  });
  // Illimani-like snow peak behind the far canyon wall
  const mtn = new THREE.Mesh(new THREE.ConeGeometry(420, 520, 7), kit.mat(0x8f8aa0)); mtn.position.set(260, 180, 1250); scene.add(mtn);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(190, 240, 7), kit.mat(0xffffff)); snow.position.set(260, 322, 1250); scene.add(snow);
  const mtn2 = new THREE.Mesh(new THREE.ConeGeometry(300, 360, 6), kit.mat(0x9a93a6)); mtn2.position.set(-320, 110, 1300); scene.add(mtn2);

  // =============== cable-car lines (geometry only; houses are placed after, avoiding the footprints) ===============
  const LINES = [
    { name: 'red', color: 0xe8402f, pts: [[40, 40], [40, -300]], spacing: 24 },
    { name: 'yellow', color: 0xf2c14e, pts: [[-265, 45], [-265, -300]], spacing: 30 },
    { name: 'green', color: 0x4fb35a, pts: [[-252, 62], [-140, 150], [-5, 195]], spacing: 32 },
    { name: 'blue', color: 0x3d7fd6, pts: [[-262, -322], [-110, -392], [22, -336]], spacing: 32 },
    { name: 'white', color: 0xf6f6f6, pts: [[12, 205], [150, 200], [255, 135]], spacing: 32 },
    { name: 'orange', color: 0xf08a2c, pts: [[58, 52], [160, 70], [262, 118]], spacing: 32 },
    { name: 'lightblue', color: 0x7fd0f0, pts: [[272, 126], [300, 10], [312, -110]], spacing: 32 },
    { name: 'purple', color: 0x8e5ec9, pts: [[318, -120], [332, -300]], spacing: 30 },
    { name: 'brown', color: 0x8a5a3a, pts: [[-8, 210], [-60, 300]], spacing: 30 },
    { name: 'silver', color: 0xc3c9d0, pts: [[330, -318], [180, -392], [52, -340]], spacing: 32 },
  ];
  const OFF = 2.4, V_LINE = 12, V_SLOW = 2.0, ST_Y = 7;
  const supportsOf = L => {
    const P = L.pts.map(p => V3(p[0], 0, p[1]));
    const sup = [{ p: P[0].clone(), st: 'A' }];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], len = a.distanceTo(b), n = Math.max(1, Math.round((len - 20) / 50));
      for (let k = 1; k <= n; k++) { const u = (10 + (len - 20) * k / (n + (i === P.length - 2 ? 1 : 0))) / len; if (u < 0.96) sup.push({ p: a.clone().lerp(b, u), st: null }); }
      if (i < P.length - 2) sup.push({ p: b.clone(), st: null, corner: true });
    }
    sup.push({ p: P[P.length - 1].clone(), st: 'B' });
    // dedupe close supports
    const out = [sup[0]];
    for (let i = 1; i < sup.length; i++) if (sup[i].p.distanceTo(out[out.length - 1].p) > 18 || sup[i].st) out.push(sup[i]);
    return out;
  };
  LINES.forEach(L => {
    L.sup = supportsOf(L);
    const n = L.sup.length;
    L.sup.forEach((s, i) => {
      const prev = L.sup[Math.max(0, i - 1)].p, next = L.sup[Math.min(n - 1, i + 1)].p;
      s.dir = next.clone().sub(prev).setY(0).normalize();
      s.perp = V3(s.dir.z, 0, -s.dir.x);
      const g = H(s.p.x, s.p.z);
      if (s.st) s.y = g + ST_Y;
      else {
        let mx = g;
        for (let d = -30; d <= 30; d += 5) { const q = s.p.clone().addScaledVector(s.dir, d); mx = Math.max(mx, H(q.x, q.z)); }
        s.y = mx + 15; s.ground = g;
      }
      s.p.y = s.y;
    });
    // tall supports between stations: also check spans
    for (let i = 0; i < n - 1; i++) {
      const a = L.sup[i], b = L.sup[i + 1];
      for (let u = 0.1; u < 1; u += 0.1) {
        const q = a.p.clone().lerp(b.p, u), clear = q.y - H(q.x, q.z);
        if (clear < 9) { const add = 9 - clear; if (!a.st) a.y += add; if (!b.st) b.y += add; a.p.y = a.y; b.p.y = b.y; }
      }
    }
    // the loop: up track (+perp), bullwheel at B, down track (-perp), bullwheel at A
    const A = L.sup[0], B = L.sup[n - 1], pts = [];
    const push = (v, st) => pts.push({ v, st });
    const offP = (s, sgn, along = 0, y = s.y) => s.p.clone().addScaledVector(s.perp, sgn * OFF).addScaledVector(s.dir, along).setY(y);
    push(offP(A, 1, -5), true); push(offP(A, 1, 7), true);
    for (let i = 1; i < n - 1; i++) push(offP(L.sup[i], 1), false);
    push(offP(B, 1, -7), true); push(offP(B, 1, 5), true);
    const bcB = B.p.clone().addScaledVector(B.dir, 5);
    for (let k = 1; k < 8; k++) { const a = k / 8 * Math.PI; pts.push({ v: bcB.clone().addScaledVector(B.perp, Math.cos(a) * OFF).addScaledVector(B.dir, Math.sin(a) * OFF), st: true }); }
    push(offP(B, -1, 5), true); push(offP(B, -1, -7), true);
    for (let i = n - 2; i >= 1; i--) push(offP(L.sup[i], -1), false);
    push(offP(A, -1, 7), true); push(offP(A, -1, -5), true);
    const bcA = A.p.clone().addScaledVector(A.dir, -5);
    for (let k = 1; k < 8; k++) { const a = k / 8 * Math.PI; pts.push({ v: bcA.clone().addScaledVector(A.perp, -Math.cos(a) * OFF).addScaledVector(A.dir, -Math.sin(a) * OFF), st: true }); }
    pts.push({ v: pts[0].v.clone(), st: true });
    L.path = makePath(pts.map(p => [p.v.x, p.v.y, p.v.z]));
    L.zones = [];
    for (let i = 0; i < pts.length - 1; i++) if (pts[i].st && pts[i + 1].st) L.zones.push([L.path.cum[i], L.path.cum[i + 1]]);
    L.inZone = s => L.zones.some(([a, b]) => s >= a && s <= b);
    L.entryA = L.path.cum[2 * n + 9];   // offP(A,-1,7): down-track door of station A (after 7 bullwheel pts at B)
    L.A = A; L.B = B; L.loopPts = pts;
  });
  const red = LINES[0], yellow = LINES[1];

  // =============== houses (instanced) ===============
  const road = [];   // filled below; houses avoid it
  const RX0 = -205, RX1 = -115, NLEG = 7;
  const corners = [];
  for (let i = 0; i <= NLEG; i++) corners.push([i % 2 ? RX1 : RX0, 25 - i * 37]);
  const roadPts = [];
  for (let i = 0; i < NLEG; i++) {
    const [x0, z0] = corners[i], [x1, z1] = corners[i + 1];
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3);
    for (let k = 0; k < n; k++) { const u = k / n, x = lerp(x0, x1, u), z = lerp(z0, z1, u); roadPts.push([x, H(x, z) + 0.4, z]); }
  }
  roadPts.push([corners[NLEG][0], H(corners[NLEG][0], corners[NLEG][1]) + 0.4, corners[NLEG][1]]);
  const roadPath = makePath(roadPts);
  const TRAM_X = 175, TRAM_Z0 = 40, TRAM_Z1 = -140;
  const blockers = [];   // [x, z, r]
  LINES.forEach(L => L.sup.forEach(s => blockers.push([s.p.x, s.p.z, s.st ? 19 : 3.2])));
  roadPts.forEach(p => blockers.push([p[0], p[2], 5.5]));
  const nearRoad = (x, z, r) => blockers.some(([bx, bz, br]) => Math.abs(bx - x) < br + r && Math.abs(bz - z) < br + r && Math.hypot(bx - x, bz - z) < br + r);
  const tramClear = (x, z, hw = 0) => Math.abs(x - TRAM_X) < 2.2 + hw && z < TRAM_Z0 + 8 && z > TRAM_Z1 - 8;
  const r = rng(2014), houseList = [];
  const brick = [0xb5523b, 0xc0623f, 0xa84a36, 0xc97a52, 0xd08a5e, 0xb86448, 0xe0c9a6, 0xd9d2c4, 0x9fb6c8, 0xe7b75a];
  const CELL = 8.5;
  for (let x = -430; x < 430; x += CELL) for (let z = -470; z < 330; z += CELL) {
    const g = H(x, z), plateau = z < -235 && g > PH - 8, floor = g < 10 && z > 0;
    const centre = floor && x > -90 && x < 230 && z > 70 && z < 290;
    if (r() > (plateau ? 0.62 : centre ? 0.8 : 0.78)) continue;
    const w = 4 + r() * 3, d = 4 + r() * 3, cx = x + (r() - 0.5) * 2, cz = z + (r() - 0.5) * 2;
    if (nearRoad(cx, cz, w * 0.6) || tramClear(cx, cz, Math.max(w, d) * 0.72)) continue;
    let h = plateau ? 3 + r() * 4 : centre ? (r() < 0.25 ? 14 + Math.pow(r(), 1.6) * 34 : 6 + r() * 8) : 3.5 + r() * 6;
    const ys = [H(cx - w / 2, cz - d / 2), H(cx + w / 2, cz - d / 2), H(cx - w / 2, cz + d / 2), H(cx + w / 2, cz + d / 2)];
    const y0 = Math.min(...ys) - 1.5, top = Math.max(...ys) + h;
    const col = centre && h > 13 ? [0xd8dde2, 0xc3c9d0, 0xeae6dc, 0xaab4bf][Math.floor(r() * 4)] : brick[Math.floor(r() * brick.length)];
    houseList.push({ p: [cx, (y0 + top) / 2, cz], s: [w, top - y0, d], r: (r() - 0.5) * 0.3, c: col });
  }
  const houseMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const houses = inst(scene, houseMat, houseList);
  // rooftop clutter: water tanks / rebar stubs on some roofs (detail for close shots)
  const tankList = [];
  houseList.forEach((hs, i) => { if (i % 3 === 0) tankList.push({ h: i, p: [hs.p[0] + hs.s[0] * 0.2, hs.p[1] + hs.s[1] / 2 + 0.5, hs.p[2] - hs.s[2] * 0.2], s: [1.1, 1, 1.1], c: i % 2 ? 0x2f6fb0 : 0x3a3f47 }); });
  const tanks = inst(scene, new THREE.MeshStandardMaterial({ roughness: 0.7 }), tankList);
  const tankOf = new Map(tankList.map((tk, j) => [tk.h, j]));
  console.error(`mi-teleferico: ${houseList.length} houses`);

  // =============== road + minibuses ===============
  const roadMat = kit.mat(0x3f4246);
  const roadSegs = [];
  for (let i = 0; i < roadPts.length - 1; i++) roadSegs.push(segBox(scene, roadPts[i], roadPts[i + 1], 6, 0.7, roadMat));
  roadSegs.forEach(m => (m.visible = false));
  const buses = [];
  const busCols = [0x3d7fd6, 0xe8402f, 0x4fb35a, 0xf2c14e];
  for (let k = 0; k < 30; k++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.3, 2.2, 5.4], 0xf4f4f0, [0, 0.35, 0]);
    kit.box(g, [2.35, 0.7, 4.6], 0x2d3a46, [0, 1.55, 0.2]);
    kit.box(g, [2.36, 0.35, 5.42], busCols[k % 4], [0, 0.9, 0]);
    kit.box(g, [1.6, 0.4, 1.2], 0x333333, [0, 2.55, -1.2]);          // roof rack
    buses.push({ g, base: 14 + k * 7.5 + (k % 3) * 0.8 });
  }
  const busS = (b, k, t) => b.base + 0.9 * Math.max(0, t - T0(3)) + 1.6 * Math.max(0, Math.sin(t * 1.4 - k * 0.55));
  on(t => buses.forEach((b, k) => {
    b.g.visible = t >= T0(3) - 0.3;
    const s = busS(b, k, t), p = roadPath.at(s), q = roadPath.at(s + 1.5);
    b.g.position.copy(p); b.g.lookAt(q.x, p.y, q.z);
  }));

  // =============== tram that can't climb ===============
  const tramPts = []; for (let z = TRAM_Z0; z >= TRAM_Z1; z -= 4) tramPts.push([TRAM_X, H(TRAM_X, z) + 0.5, z]);
  const tramPath = makePath(tramPts);
  for (const dx of [-0.9, 0.9]) for (let i = 0; i < tramPts.length - 1; i++) kit.rod(scene, [tramPts[i][0] + dx, tramPts[i][1], tramPts[i][2]], [tramPts[i + 1][0] + dx, tramPts[i + 1][1], tramPts[i + 1][2]], 0.18, 0x6b6f75);
  for (let i = 0; i < tramPts.length; i += 1) kit.box(scene, [3, 0.25, 0.6], 0x7a5a40, [tramPts[i][0], tramPts[i][1] - 0.4, tramPts[i][2]]);
  const tram = new THREE.Group(); scene.add(tram);
  kit.box(tram, [2.6, 3.0, 11], 0xf2c14e, [0, 0.4, 0]);
  kit.box(tram, [2.65, 1.0, 9.6], 0x2d3a46, [0, 2.0, 0]);
  kit.box(tram, [2.66, 0.4, 11.05], 0xe8402f, [0, 1.0, 0]);
  kit.rod(tram, [0, 3.4, 0], [0, 5.2, 1.5], 0.08, 0x333333);
  const tramWheels = [];
  for (const z of [-3.6, 3.6]) for (const x of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 8), kit.mat(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.5, z); tram.add(w); tramWheels.push(w); }
  const sparks = []; for (let i = 0; i < 10; i++) { const s = kit.box(scene, [0.3, 0.3, 0.3], 0xffd24a, [0, 0, 0], { emissive: 0xffa400, emissiveIntensity: 2, unique: true }); s.visible = false; sparks.push(s); }
  const tramS = t => {
    const u = t - T0(5);
    if (u < 0) return 2;
    if (u < 1.6) return 2 + 34 * ease.out(u / 1.6);
    if (u < 2.0) return 36 - 2 * Math.sin((u - 1.6) * 25) * 0.3;
    return 36 - 34 * ease.in(clamp((u - 2.0) / 1.2));
  };
  on(t => {
    tram.visible = t >= T0(5) - 0.05 && t < T0(6);
    const s = tramS(t), p = tramPath.at(s), q = tramPath.at(s + 3);
    tram.position.copy(p); tram.lookAt(q);
    tramWheels.forEach(w => (w.rotation.x = t * (t - T0(5) < 1.6 ? 6 : -9)));
    sparks.forEach((sp, i) => {
      const u = t - T0(5) - 1.5; sp.visible = tram.visible && u > 0 && u < 2.0;
      if (!sp.visible) return;
      const ph = (u * 3 + i * 0.37) % 1, back = tramPath.at(Math.max(0, s - 5));
      sp.position.set(back.x + (i % 2 ? 1 : -1) * (1 + ph * 2), back.y + ph * 2.5 - ph * ph * 3, back.z + Math.sin(i) * ph * 2);
    });
  });

  // =============== cable-car structures ===============
  const steel = kit.mat(0x9aa1a8), dark = kit.mat(0x30343a);
  const towerSheaves = [];
  LINES.forEach(L => {
    L.towers = []; L.stations = []; L.cables = [];
    const lineMat = kit.mat(L.color);
    L.sup.forEach((s, i) => {
      const g = new THREE.Group(); scene.add(g); g.position.set(s.p.x, s.st ? H(s.p.x, s.p.z) : s.ground - 1, s.p.z);
      g.rotation.y = Math.atan2(s.dir.x, s.dir.z);
      if (s.st) {
        const yst = s.y - g.position.y, bz = s.st === 'A' ? -5 : 5;
        const floorY = yst - 4.1;
        kit.box(g, [12, 0.6, 18], 0xd9d4cb, [0, floorY - 0.6, 0]);
        for (const x of [-5.5, 5.5]) for (const z of [-8, 8]) kit.box(g, [0.9, floorY, 0.9], 0xbfb8ad, [x, -1, z]);
        kit.box(g, [13, 0.7, 19], L.color, [0, yst + 1.1, 0]);
        for (const x of [-6.3, 6.3]) { kit.box(g, [0.4, 1.2, 18], 0xe9e5dc, [x, floorY, 0]); kit.box(g, [0.4, 2.0, 18], 0x9fc3da, [x, floorY + 2.6, 0], { transparent: true, opacity: 0.45 }); }
        for (const z of [-9.2, 9.2]) { kit.box(g, [13, 1.6, 0.6], L.color, [0, yst - 0.6, z]); for (const x of [-6.2, 6.2]) kit.box(g, [0.6, yst + 1.1 - floorY, 0.6], 0xe9e5dc, [x, floorY, z]); }
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(OFF, OFF, 0.35, 24), dark); wheel.position.set(0, yst + 0.4, bz); g.add(wheel);
        const spoke = kit.box(wheel, [OFF * 2, 0.4, 0.3], L.color, [0, 0, 0], { center: true });
        kit.box(g, [0.5, 0.9, 0.5], 0x7d848b, [0, yst + 0.5, bz]);
        g.userData = { wheel, floorY, yst, bz };
        L.stations.push(g);
        if (L === red && s.st === 'A') {
          // waiting crowd on the platforms
          L.crowd = [];
          for (let k = 0; k < 18; k++) { const sgn = k % 2 ? 1 : -1; L.crowd.push(kit.person(g, [sgn * (4.4 + (k % 3) * 0.55), floorY, -6 + ((k * 2.3) % 13)], 1)); }
        }
      } else {
        const h = s.y - g.position.y;
        const col = new THREE.Group(); g.add(col);
        kit.box(col, [2.0, h - 1.2, 2.0], 0x5f666e, [0, 0, 0]);
        kit.box(col, [2.4, 1.2, 2.4], 0x9aa1a8, [0, 0, 0]);
        kit.box(col, [OFF * 2 + 2.2, 0.8, 1.2], L.color, [0, h - 1.4, 0]);
        kit.box(col, [1.8, 1.2, 1.8], L.color, [0, h - 2.2, 0]);
        for (const sx of [-1, 1]) {
          const wh = new THREE.Group(); wh.position.set(sx * OFF, h - 0.25, 0); col.add(wh);
          for (const z of [-0.9, 0, 0.9]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 10), steel); c.rotation.z = Math.PI / 2; c.position.z = z; wh.add(c); kit.box(c, [0.12, 0.7, 0.12], 0x333333, [0, 0, 0], { center: true }); }
          if (L === red) towerSheaves.push(...wh.children);
        }
        g.userData = { h, col };
        L.towers.push(g);
      }
    });
    L.glow = [];
    const gmat = kit.mat(L.color, { emissive: L.color, emissiveIntensity: 0.55, unique: true });
    for (let i = 0; i < L.sup.length - 1; i++) { const a = L.sup[i].p, b = L.sup[i + 1].p; L.glow.push(kit.rod(scene, [a.x, a.y + 0.8, a.z], [b.x, b.y + 0.8, b.z], 1.5, 0, { material: gmat })); }
    const cmat = kit.mat(0x2a2d31);
    for (let i = 0; i < L.path.P.length - 1; i++) { const a = L.path.P[i], b = L.path.P[i + 1]; L.cables.push(kit.rod(scene, [a.x, a.y, a.z], [b.x, b.y, b.z], L === red ? 0.13 : 0.16, 0, { material: cmat })); }
  });

  // cabin motion tables: each cabin rides the loop; in stations it detaches and crawls (after the "easy fix")
  const DT = 1 / 30, NST = Math.ceil((END + 1) / DT) + 2;
  LINES.forEach((L, li) => {
    const Lp = L.path.L, N = Math.max(4, Math.floor(Lp / L.spacing));
    const slowFrom = L === red ? T0(11) + 0.2 : -1;
    const tab = new Float32Array(N * NST);
    for (let k = 0; k < N; k++) {
      let s = k * Lp / N + li * 3.3;
      for (let j = 0; j < NST; j++) {
        tab[k * NST + j] = s;
        const t = j * DT, sm_ = ((s % Lp) + Lp) % Lp;
        s += (t >= slowFrom && slowFrom >= 0 && L.inZone(sm_) ? V_SLOW : V_LINE) * DT;
      }
    }
    L.N = N; L.tab = tab;
    L.sAt = (k, t) => { const f = clamp(t / DT, 0, NST - 1.001), j = Math.floor(f), u = f - j; const s = lerp(tab[k * NST + j], tab[k * NST + j + 1], u); return ((s % Lp) + Lp) % Lp; };
  });
  const NC = LINES.reduce((a, L) => a + L.N, 0);
  const cabBody = inst(scene, new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.6 }), Array.from({ length: NC }, () => ({ p: [0, -999, 0], s: [1, 1, 1] })));
  const cabWin = inst(scene, new THREE.MeshStandardMaterial({ color: 0x2d4456, roughness: 0.25 }), Array.from({ length: NC }, () => ({ p: [0, -999, 0], s: [1, 1, 1] })), null, false);
  const bandList = []; LINES.forEach(L => { for (let k = 0; k < L.N; k++) bandList.push({ p: [0, -999, 0], s: [1, 1, 1], c: L.color }); });
  const cabBand = inst(scene, new THREE.MeshStandardMaterial({ roughness: 0.6 }), bandList, null, false);
  const cabHang = inst(scene, new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.5 }), Array.from({ length: NC }, () => ({ p: [0, -999, 0], s: [1, 1, 1] })), null, false);
  const HANG = 1.7, BH = 2.0;
  const cabinPose = (L, k, t) => {
    const s = L.sAt(k, t), p = L.path.at(s), a = L.path.at(s - 0.8), b = L.path.at(s + 0.8);
    const zoneDrop = L.inZone(s) ? 0.35 : 0;
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    return { s, p, yaw, body: V3(p.x, p.y - HANG - BH / 2 - zoneDrop, p.z) };
  };
  LINES.forEach(L => (L.shown = 0));
  on(t => {
    let idx = 0;
    LINES.forEach(L => {
      const vis = t >= L.cabT;
      for (let k = 0; k < L.N; k++, idx++) {
        if (!vis) { [cabBody, cabWin, cabBand, cabHang].forEach(m => setInst(m, idx, [0, -999, 0], [0.001, 0.001, 0.001])); continue; }
        const { p, yaw, body } = cabinPose(L, k, t);
        setInst(cabBody, idx, [body.x, body.y, body.z], [1.9, BH, 1.9], yaw);
        setInst(cabWin, idx, [body.x, body.y + 0.3, body.z], [1.96, 0.7, 1.96], yaw);
        setInst(cabBand, idx, [body.x, body.y - 0.62, body.z], [1.97, 0.38, 1.97], yaw);
        setInst(cabHang, idx, [p.x, p.y - HANG / 2 - 0.1, p.z], [0.16, HANG + 0.2, 0.5], yaw);
      }
    });
    [cabBody, cabWin, cabBand, cabHang].forEach(m => (m.instanceMatrix.needsUpdate = true));
  });

  [cabBody, cabWin, cabBand, cabHang].forEach(m => (m.frustumCulled = false));
  // constantly moving haul rope on the red line: markers run at full speed, even in stations
  const NMK = Math.floor(red.path.L / 5);
  const markers = inst(scene, new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc94a, emissiveIntensity: 0.6 }), Array.from({ length: NMK }, () => ({ p: [0, -999, 0], s: [1, 1, 1] })), null, false);
  markers.frustumCulled = false;
  on(t => {
    const vis = t >= red.cabT;
    for (let i = 0; i < NMK; i++) {
      if (!vis) { setInst(markers, i, [0, -999, 0], [0.001, 0.001, 0.001]); continue; }
      const p = red.path.at(((i * 5 + V_LINE * t) % red.path.L + red.path.L) % red.path.L);
      setInst(markers, i, [p.x, p.y, p.z], [0.34, 0.34, 0.34]);
    }
    markers.instanceMatrix.needsUpdate = true;
  });

  // =============== reveals: red line at S7, yellow at S13 (masts squeeze between houses), the rest at S15 ===============
  red.revT = T0(7) + 0.2; red.cabT = T0(7) + 2.2;
  yellow.revT = T0(13) + 0.3; yellow.cabT = T0(13) + 3.2;
  LINES.slice(2).forEach((L, i) => { L.revT = T0(15) + 0.2 + i * 0.42; L.cabT = L.revT + 1.0; });
  on(t => LINES.forEach(L => {
    const dur = L === yellow ? 3.2 : L === red ? 2.4 : 1.1;
    L.towers.forEach((g, i) => {
      const k = prog(t, L.revT + (i / Math.max(1, L.towers.length)) * dur * 0.6, dur * 0.45, ease.back);
      g.visible = k > 0.002; g.scale.set(1, Math.max(0.002, k), 1);
    });
    L.stations.forEach(g => { const k = prog(t, L.revT, 0.5, ease.back); kit.popScale(g, k); });
    const kc = prog(t, L.revT + dur * 0.35, dur * 0.65, ease.inOut);
    L.cables.forEach((c, i) => kit.growRod(c, clamp(kc * 1.6 - (i / L.cables.length) * 0.6)));
    const wide = (t >= T0(14) && t < T0(16)) || (t >= T0(18) && t < T0(19));
    L.glow.forEach((c, i) => kit.growRod(c, wide ? clamp(kc * 1.5 - (i / L.glow.length) * 0.5) : 0));
    L.stations.forEach(g => { if (g.userData.wheel) g.userData.wheel.rotation.y = t * V_LINE / OFF * (g.userData.bz < 0 ? 1 : -1); });
  }));
  on(t => towerSheaves.forEach((c, i) => (c.rotation.x = t * 9 * (i % 6 < 3 ? 1 : -1))));
  // crowd on red bottom station: shuffle; during S11 a group steps toward the slowed cabins
  on(t => red.crowd.forEach((p, k) => {
    const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x), z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z);
    const board = k < 10 ? prog(t, T0(11) + 1.6 + k * 0.12, 0.8) * (1 - prog(t, T0(12) - 0.4, 0.3)) : 0;
    p.position.x = lerp(x0, Math.sign(x0) * 3.4, board); p.position.z = z0 + Math.sin(t * 1.3 + k) * 0.5;
    p.position.y = red.stations[0].userData.floorY + Math.abs(Math.sin(t * 7 + k)) * 0.08;
  }));
  // the "65 m" dimension rod on yellow's tallest mast
  const yTall = yellow.towers.reduce((a, g) => (g.userData.h > a.userData.h ? g : a), yellow.towers[0]);
  const dimRod = kit.rod(scene, [yTall.position.x + 6, yTall.position.y, yTall.position.z], [yTall.position.x + 6, yTall.position.y + yTall.userData.h, yTall.position.z], 0.35, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  on(t => kit.growRod(dimRod, t >= T0(13) ? prog(t, atW(/^65/, T0(13)) ?? T0(13) + 3, 0.8) * (t < T0(14) ? 1 : 0) : 0));

  // =============== Gus ===============
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  // pick the red-line cabin that reaches the bottom station door (down track) about 2.6 s into S17
  const hitWant = T0(17) + 2.6, doorS = red.entryA;
  let gusK = 0, gusHit = hitWant, best = 1e9;
  for (let k = 0; k < red.N; k++) for (let t = T0(17) + 1.2; t < T0(17) + 4; t += 1 / 30) {
    const s0 = red.sAt(k, t), s1 = red.sAt(k, t + 1 / 30);
    if (s0 < doorS && s1 >= doorS && Math.abs(t - hitWant) < best) { best = Math.abs(t - hitWant); gusK = k; gusHit = t; }
  }
  const hey = kit.bubble(scene, 'Hey!', [0, 0, 0], 2.2); hey.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); nextB.visible = false;
  const gusTower = red.towers[1];
  on(t => {
    gus.visible = false; hey.visible = false; nextB.visible = false;
    if (t >= T0(17) && t < T0(18)) {
      gus.visible = true; gus.scale.setScalar(0.9);
      const c = cabinPose(red, gusK, Math.min(t, gusHit)), dirv = V3(Math.sin(c.yaw), 0, Math.cos(c.yaw));
      const roof = c.body.clone().add(V3(0, BH / 2 + 0.05, 0));
      if (t < gusHit) {
        gus.position.copy(roof).addScaledVector(dirv, -0.3); gus.rotation.set(0, c.yaw - Math.PI / 2, 0); gus.userData.flap(t, false);
        gus.position.y += Math.abs(Math.sin(t * 6)) * 0.08;
      } else {
        const u = t - gusHit;
        gus.position.copy(roof).addScaledVector(dirv, -0.3 - 2.2 * u).addScaledVector(red.A.perp, 1.2 * u).add(V3(Math.sin(u * 5) * 0.3, 2.2 * u - 3.2 * u * u, 0));
        if (u > 0.9) gus.position.y = roof.y + 2.2 * 0.9 - 3.2 * 0.81 + (u - 0.9) * 1.6;
        gus.rotation.set(u < 0.9 ? u * 9 : 0, c.yaw + Math.PI / 2, u < 0.9 ? -u * 6 : 0); gus.userData.flap(t, true);
        hey.visible = u > 0.25; hey.position.copy(gus.position).add(V3(0, 1.4, 0)); if (hey.visible) kit.popScale(hey, prog(u, 0.25, 0.35, ease.back));
      }
    } else if (t >= T0(20) - 0.05) {
      gus.visible = true; gus.scale.setScalar(1.4);
      const tp = V3(gusTower.position.x, gusTower.position.y + gusTower.userData.h + 0.2, gusTower.position.z);
      const k = prog(t, T0(20), 1.0, ease.out);
      gus.position.set(tp.x + lerp(-14, 0, k), tp.y + lerp(10, 0, k), tp.z + lerp(10, 0.6, k)); gus.rotation.set(0, -2.2 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      nextB.position.copy(gus.position).add(V3(0.2, 1.5, 0)); nextB.visible = t > T0(20) + 0.7; if (nextB.visible) kit.popScale(nextB, prog(t, T0(20) + 0.7, 0.4, ease.back));
    }
  });

  // =============== HUD labels (screen-fixed, top/bottom bands only) ===============
  const hudItems = [];
  const hud = (text, t0, t1, sy, frac = 0.085, opts = {}) => { const s = kit.label(scene, text, [0, -999, 0], 1, opts); s.visible = false; hudItems.push({ spr: s, t0, t1, sx: opts.sx ?? 0, sy, frac }); return s; };
  hud('≈ 400 m', atW(/^400/) ?? 1.8, T0(1), 0.72, 0.1);
  hud('LA PAZ', T0(1) + 0.2, T0(2), -0.74, 0.09);
  hud('EL ALTO', atW(/^Alto/i, T0(1)) ?? T0(1) + 2, T0(2), 0.74, 0.09);
  hud('JAMMED', T0(4) + 2.2, T0(5), 0.74, 0.09, { color: '#ffd24a' });
  hud('TOO STEEP!', T0(5) + 1.7, T0(6), 0.74, 0.09, { color: '#ff4a2e', stroke: '#ffffff' });
  hud('5 m/s', atW(/^five$/i, T0(8)) ?? T0(8) + 3, T0(9), 0.74, 0.1);
  hud('NEVER STOPS?', T0(9) + 0.5, T0(11), 0.74, 0.085);
  hud('UNCLIP', T0(11) + 0.4, T0(11) + 1.9, 0.74, 0.085, { color: '#ffd24a' });
  hud('10 STEP IN', T0(11) + 1.9, T0(11) + 4.1, 0.74, 0.085, { color: '#ffd24a' });
  hud('CLIP BACK ON', T0(11) + 4.1, T0(12), 0.74, 0.085, { color: '#ffd24a' });
  hud('NO ROOM?', T0(12) + 0.6, T0(13), 0.74, 0.09);
  hud('UP TO 65 m', atW(/^65/, T0(13)) ?? T0(13) + 3, T0(14), 0.74, 0.09);
  hud('10 LINES', atW(/^10/, T0(15)) ?? T0(15) + 1, T0(16), 0.74, 0.09);
  hud('≈ 33 km', atW(/^33/, T0(15)) ?? T0(15) + 4, T0(16), -0.74, 0.09);
  hud('≈ 10 MIN', atW(/^10/, T0(16)) ?? T0(16) + 2, T0(17), 0.74, 0.09, { color: '#ffffff' });
  hud('BUS ≈ 30 MIN', atW(/^half/i, T0(16)) ?? T0(16) + 3, T0(17), -0.74, 0.075, { color: '#ffd24a' });
  hud('WORLD\'S LARGEST', T0(18) + 1.2, T1(18) + 0.1, 0.74, 0.085);
  hud('≈ 4,000 m UP', atW(/^4/, T0(18) + 3) ?? T0(18) + 5, T1(18) + 0.1, -0.74, 0.085);
  hud('MI TELEFÉRICO', T0(19) + 0.4, T0(20) + 0.6, 0.76, 0.11);
  hud('La Paz – El Alto · Bolivia', T0(19) + 0.9, T0(20) + 0.6, 0.53, 0.06);

  // =============== timeline (light, road reveal, sun) ===============
  const focus = V3(0, 0, 0);
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const k = prog(t, T0(2) + 0.1, D(2) + 0.2, ease.inOut);
    roadSegs.forEach((m, i) => (m.visible = t >= T0(2) && i < k * roadSegs.length));
  });

  // =============== camera ===============
  const dir = withFollow(new Director(camera, { push: 0.16, drift: 0.3 }));
  const groundAt = (x, z) => H(x, z);
  // S0: dive down the canyon wall, skimming the rooftops
  dir.follow(0, (t, u) => {
    const k = u;
    const z = lerp(-300, 30, k), x = lerp(78, 100, k);
    const y = Math.max(groundAt(x, z), groundAt(x, z + 25)) + lerp(30, 18, k);
    const lz = z + 70, lx = x - 18;
    return { pos: [x, y, z], look: [lx, groundAt(lx, lz) - 4, lz] };
  });
  // S1: from the canyon floor up the wall to the plateau
  dir.add({ t0: T0(1), from: { pos: [160, 75, 250], look: [60, 40, 20] }, to: { pos: [110, 60, 120], look: [40, 150, -280] }, drift: 0.25 });
  // S2-S3: road draws itself up the wall
  const rc = roadPath.at(roadPath.L * 0.45);
  dir.add({ t0: T0(2), from: { pos: [rc.x + 100, rc.y + 70, rc.z + 100], look: [rc.x, rc.y - 5, rc.z] }, to: { pos: [rc.x + 62, rc.y + 48, rc.z + 62], look: [rc.x - 10, rc.y, rc.z - 10] }, drift: 0.35 });
  // S4: follow a minibus through the hairpins
  const fb = buses[9];
  dir.follow(T0(4), (t, u) => {
    const s = busS(fb, 9, t), p = roadPath.at(s), a = lerp(0.6, -1.7, u), R = lerp(13, 19, u);
    return { pos: [p.x + Math.sin(a) * R, p.y + 7 + 3 * u, p.z + Math.cos(a) * R], look: [p.x, p.y + 1.5, p.z] };
  });
  // S5: tram slips back down
  dir.follow(T0(5), (t, u) => {
    const p = tramPath.at(tramS(t)); return { pos: [p.x + 17 - 5 * u, p.y + 7 + 3 * u, p.z + 6 + 8 * u], look: [p.x - 3, p.y + 6, p.z - 9] };
  });
  // S6-S7: look up the wall, towers rise and the cable strings
  dir.add({ t0: T0(6), from: { pos: [100, 32, 66], look: [40, 50, -40] }, to: { pos: [118, 68, 0], look: [40, 120, -210] }, drift: 0.2, push: 0.08 });
  // S8: track a cabin climbing the line
  const climbK = (() => { let bk = 0, bs = 1e9; for (let k = 0; k < red.N; k++) { const s = red.sAt(k, T0(8)); const want = red.path.cum[2] + 10; if (s > red.path.cum[1] && Math.abs(s - want) < bs) { bs = Math.abs(s - want); bk = k; } } return bk; })();
  dir.follow(T0(8), (t, u) => {
    const c = cabinPose(red, climbK, t), side = V3(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
    const a = lerp(-0.3, 0.6, u);
    return { pos: [c.body.x + side.x * 9 + Math.sin(c.yaw) * (-6 + 4 * a), c.body.y + 3 + 2 * u, c.body.z + side.z * 9 + Math.cos(c.yaw) * (-6 + 4 * a)], look: [c.body.x, c.body.y + 0.5, c.body.z] };
  });
  // S9-S10: on the bottom station platform, cabins whizz through
  const stA = red.stations[0], sA = stA.position, fy = stA.userData.floorY + sA.y;
  const loc = (x, y, z) => { const v = V3(x, y, z).applyAxisAngle(V3(0, 1, 0), stA.rotation.y); return [sA.x + v.x, fy + y, sA.z + v.z]; };
  dir.add({ t0: T0(9), from: { pos: loc(-12, 9, 27), look: loc(0, 1.5, 2) }, to: { pos: loc(-8, 6, 17), look: loc(0, 1.5, -2) }, drift: 0.3 });
  // S11: inside the station: unclip, crawl, clip on
  dir.add({ t0: T0(11), from: { pos: loc(5.9, 3.4, 12), look: loc(2.4, 1.0, 1) }, to: { pos: loc(5.9, 3.6, 0), look: loc(0, 1.0, -7) }, drift: 0.15, push: 0.05 });
  // S12-S13: over the packed rooftops where the yellow line must go, masts rise between houses
  const yx = yellow.sup[0].p.x;
  const yT = yTall.position;
  dir.add({ t0: T0(12), from: { pos: [yx + 40, H(yx + 40, 20) + 14, 20], look: [yx, H(yx, -30) + 4, -30] }, to: { pos: [yT.x + 48, yT.y + yTall.userData.h * 0.7, yT.z + 46], look: [yT.x, yT.y + yTall.userData.h * 0.55, yT.z] }, ease: ease.cruise, drift: 0.25 });
  // S14-S15: pull out as the network fans out
  dir.add({ t0: T0(14), orbit: { center: [20, 60, -60], radius: 230, radius2: 400, height: 110, height2: 210, a0: 0.9, a1: 0.25, lookY: 0 }, push: 0 });
  // S16: ride a cabin down from El Alto while the minibuses crawl
  const downK = (() => { let bk = 0, bs = 1e9; const want = red.path.cum[red.sup.length + 3 + 7] + 5; for (let k = 0; k < red.N; k++) { const s = red.sAt(k, T0(16)); if (Math.abs(s - want) < bs) { bs = Math.abs(s - want); bk = k; } } return bk; })();
  dir.follow(T0(16), (t, u) => {
    const c = cabinPose(red, downK, t), side = V3(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    return { pos: [c.body.x - fx * 12 - side.x * 4, c.body.y + 7, c.body.z - fz * 12 - side.z * 4], look: [c.body.x + fx * 45, c.body.y - 30, c.body.z + fz * 45] };
  });
  // S17: Gus surfs a cabin roof into the station door
  dir.follow(T0(17), (t, u) => {
    const c = cabinPose(red, gusK, Math.min(t, gusHit)), fw = V3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), out = red.A.perp.clone().negate();
    const b = c.body, fol = b.clone().addScaledVector(fw, 9).addScaledVector(out, 5).add(V3(0, 2.0, 0));
    const fix = V3(...loc(-8.5, 3.6, 17)), w = ease.inOut(clamp((t - (gusHit - 1.6)) / 1.4));
    const pos = fol.lerp(fix, w).add(V3(0, 0.4 * u, 0));
    const lk = b.clone().add(V3(0, 1.3, 0)).lerp(gus.position, clamp((t - gusHit) / 0.6));
    return { pos: pos.toArray(), look: lk.toArray() };
  });
  // S18: golden-hour orbit over the whole network
  dir.add({ t0: T0(18), orbit: { center: [20, 40, -60], radius: 360, radius2: 290, height: 170, height2: 120, a0: -0.25, a1: 0.45, lookY: 20 }, push: 0 });
  // S19: hero: down the red line toward the canyon and the snow peak
  const t2 = red.towers[2].position;
  dir.add({ t0: T0(19), from: { pos: [t2.x + 40, t2.y + 55, t2.z - 60], look: [40, 40, 120] }, to: { pos: [t2.x + 22, t2.y + 40, t2.z - 18], look: [40, 20, 160] }, drift: 0.2, push: 0.05 });
  // S20: Gus on a tower top, cabins passing
  const gt = gusTower.position, gh = gusTower.userData.h;
  dir.add({ t0: T0(20), orbit: { center: [gt.x, gt.y + gh, gt.z], radius: 9, radius2: 6.5, height: 4.5, height2: 3.2, a0: 2.3, a1: 1.1, lookY: 1.2 }, push: 0 });

  // HUD placement + keep world bubbles out of the caption band
  // camera safety: never below the terrain, and hide any house (and its roof tank) the camera or its near view ray passes through
  const hidden = [];
  const _f = new THREE.Vector3(), _q = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(_f);
    const gy = H(cam.position.x, cam.position.z) + 3;
    if (cam.position.y < gy) { const tgt = cam.position.clone().addScaledVector(_f, 25); cam.position.y = gy; cam.lookAt(tgt); cam.updateMatrixWorld(); cam.getWorldDirection(_f); }
    for (const i of hidden) { const hs = houseList[i]; setInst(houses, i, hs.p, hs.s, hs.r); const j = tankOf.get(i); if (j != null) setInst(tanks, j, tankList[j].p, tankList[j].s); }
    hidden.length = 0;
    const pts = []; for (let d = 0; d <= 14; d += 1) pts.push(_q.copy(cam.position).addScaledVector(_f, d).clone());
    const c = cam.position;
    for (let i = 0; i < houseList.length; i++) {
      const hs = houseList[i];
      if (Math.abs(hs.p[0] - c.x) > 30 || Math.abs(hs.p[2] - c.z) > 30) continue;
      const hx = hs.s[0] / 2 + 3.5, hy = hs.s[1] / 2 + 3.5, hz = hs.s[2] / 2 + 3.5;
      if (pts.some(q => Math.abs(q.x - hs.p[0]) < hx && Math.abs(q.y - hs.p[1]) < hy && Math.abs(q.z - hs.p[2]) < hz)) {
        hidden.push(i); setInst(houses, i, [0, -999, 0], [0.001, 0.001, 0.001]);
        const j = tankOf.get(i); if (j != null) setInst(tanks, j, [0, -999, 0], [0.001, 0.001, 0.001]);
      }
    }
    houses.instanceMatrix.needsUpdate = true; tanks.instanceMatrix.needsUpdate = true;
  });
  dir.post.push((t, cam) => {
    hudItems.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.4, ease.back));
    });
    [hey, nextB].forEach(s => avoidBand(cam, s));
    // sun/shadows follow the camera's target area
    const f = new THREE.Vector3(); cam.getWorldDirection(f);
    const tgt = cam.position.clone().addScaledVector(f, 80);
    sun.target.position.copy(tgt); sun.position.set(tgt.x + 120 + (t > T0(18) ? 100 : 0), tgt.y + 200 - (t > T0(18) ? 120 : 0), tgt.z + 140);
  });

  // punch zooms on punchlines + numbers
  dir.punch([T0(3), T0(6), T0(10), T0(14), atW(/^400/), atW(/^five$/i, T0(8)), atW(/^10$/, T0(11)), atW(/^65/), atW(/^10/, T0(15)), atW(/^33/), atW(/^10/, T0(16)), gusHit, atW(/^4/, T0(18) + 3), T0(19) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hudItems.forEach(h => h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(5) + 1.6, type: 'thud' }, { t: T0(11) + 0.4, type: 'ding' }, { t: T0(11) + 4.1, type: 'ding' }, { t: gusHit, type: 'thud' }, { t: T0(19) + 0.4, type: 'ding' });
  yellow.towers.forEach((g, i) => sfx.push({ t: yellow.revT + (i / yellow.towers.length) * 3.2 * 0.6 + 0.6, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: are the follow/fixed cameras blocked by terrain/houses?
  const occ = []; scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && (o === houses || o.geometry?.attributes?.color)) occ.push(o); });
  const update = t => updaters.forEach(f => f(t));
  for (let i = 0; i < S.length; i++) for (const tt of [T0(i) + 0.05, (T0(i) + T1(i)) / 2, T1(i) - 0.05]) {
    update(tt); dir.apply(tt);
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    if (!kit.isClear(occ, camera.position.toArray(), camera.position.clone().addScaledVector(f, 8).toArray(), 0.1)) console.error(`BLOCKED near camera S${i} t=${tt.toFixed(1)}`);
  }
  console.error(`mi-teleferico: ${NC} cabins, gus cabin ${gusK} hits at ${gusHit.toFixed(2)} (want ${hitWant.toFixed(2)})`);
  return { director: dir, update, sfx };
}

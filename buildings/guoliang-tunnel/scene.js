// Guoliang Tunnel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Cliff face faces +Z (front at z ~ 0), valley floor y = 0, plateau (village) y = TOP.
// The tunnel runs just behind the face (z -7..-3), climbing from the east portal (x = 200) to the village end (x = -300).
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash, GREEN, cbox, vcMat, forest, bushes, tiled, mergeChunks, boxShell, bakeMerge, withFollow, withBandGuard, worker, truck, bus, goat, barrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 420; scene.fog.far = 1800;
  scene.add(camera);

  // ---------------- constants ----------------
  const TOP = 100, X0 = -640, X1 = 200, CW = 2, ZB = -60;
  const TX0 = -300, TX1 = 200, TZ0 = -7, TZ1 = -3, TH = 5;
  const yL = x => 30 + (TX1 - x) * 0.13;                 // tunnel floor
  const SLOPE = Math.atan(-0.13);
  const hillY = x => 30 * clamp(1 - (x - TX1) / 270);      // hill road east of the portal
  const roadY = x => (x > TX1 ? hillY(x) : yL(x) + 0.3);  // driving surface

  const ROCK = [0xb4654a, 0xc27b58, 0xa65a44, 0xcf9670, 0x9c6a58, 0xbf8a68, 0xa9705a].map(h => new THREE.Color(h));
  const TOPC = 0x8f9a5a;

  // ---------------- strata layers ----------------
  const layers = []; { const r = rng(9); let y = 0; while (y < TOP - 4) { const h = 4 + r() * 4.5; layers.push([y, Math.min(TOP, y + h)]); y += h; } layers[layers.length - 1][1] = TOP; }
  const grp = (c, L) => Math.floor((c + L * 13) / (3 + (L * 5) % 6));
  const front = (c, L) => -(hash(grp(c, L), L * 7 + 1) * 1.3 + 0.4 * (1 + Math.sin(L * 1.7)));
  const rockCol = (c, L, k = 0) => { const h = hash(grp(c, L) + k, L * 3 + 11); return ROCK[(L * 3 + (h > 0.86 ? 2 : 0)) % ROCK.length].clone().multiplyScalar(0.95 + 0.08 * h + 0.05 * Math.sin(c * 0.04 + L * 0.7)); };
  const layerAt = y => Math.max(0, layers.findIndex(([a, b]) => y >= a && y < b));

  // ---------------- the cliff (merged columns) + tunnel + windows ----------------
  const nC = (X1 - X0) / CW, cliffBox = [], B = (x0, x1, y0, y1, z0, z1, col, top = null) => ({ x0, x1, y0, y1, z0, z1, col, top }), winCols = new Map();
  // windows: every ~30 m along the tunnel, 2-3 columns wide
  const windows = [];
  { const r = rng(31); let x = TX1 - 26; while (x > -250) { const w = r() < 0.5 ? 2 : 3; const xs = X0 + Math.round((x - X0) / CW) * CW; windows.push({ x0: xs - w * CW, x1: xs, cols: [] }); x -= 22 + r() * 16; } }
  windows.forEach((w, k) => { for (let x = w.x0; x < w.x1 - 0.1; x += CW) winCols.set(Math.round(x), k); w.xc = (w.x0 + w.x1) / 2; w.y = yL(w.xc); });
  const plugGeo = windows.map(() => []);
  for (let c = 0; c < nC; c++) {
    const x0 = X0 + c * CW, x1 = x0 + CW, xc = x0 + CW / 2;
    const tun = x0 >= TX0 && x1 <= TX1;
    const yl = tun ? yL(xc) : 0, yh = yl + TH, trench = tun && TOP - yh < 4;
    layers.forEach(([l0, l1], L) => {
      const f = front(c, L), col = rockCol(c, L), top = L === layers.length - 1 ? TOPC : (hash(c, L) > 0.6 ? GREEN[c % 4].getHex() : col.clone().multiplyScalar(1.08).getHex());
      if (!tun) { cliffBox.push(B(x0, x1, l0, l1, ZB, f, col.getHex(), top)); return; }
      if (l0 < yl) cliffBox.push(B(x0, x1, l0, Math.min(l1, yl), ZB, f, col.getHex(), Math.min(l1, yl) === yl ? 0x8d8276 : top));
      if (!trench && l1 > yh) cliffBox.push(B(x0, x1, Math.max(l0, yh), l1, ZB, f, col.getHex(), top));
    });
    if (!tun) continue;
    const Lb = layerAt(yl + 2), fS = front(c, Lb), sc = rockCol(c, Lb).getHex();
    { const hb = hash(c, 77); cliffBox.push(B(x0, x1, yl, trench ? TOP : yh, ZB, TZ0 - hb * 0.35, ROCK[(c * 5 + Math.floor(hb * 3)) % 7].clone().multiplyScalar(0.55 + 0.3 * hb).getHex(), TOPC)); }   // back wall
    const wk = winCols.get(Math.round(x0));
    if (trench) cliffBox.push(B(x0, x1, yl, yl + 1.2, TZ1, fS, sc, 0x9c8f80));            // parapet
    else if (wk != null) {
      cliffBox.push(B(x0, x1, yl, yl + 1.0, TZ1, fS, sc, 0x9c8f80));                         // sill
      cliffBox.push(B(x0, x1, yl + 4.3, yh, TZ1, fS, sc));                                    // lintel
      plugGeo[wk].push(cbox(x0, x1, yl + 1.0, yl + 4.3, TZ1, fS, sc));
    } else cliffBox.push(B(x0, x1, yl, yh, TZ1, fS, sc));
  }
  const cliffMat = vcMat();
  // only the exterior surface of the column boxes, split into x-chunks (hidden faces cost fill + vertex time)
  const cliffShell = boxShell(cliffBox, { backZ: ZB, chunk: 140 });
  cliffShell.forEach(g => { const m = new THREE.Mesh(g, cliffMat); m.castShadow = m.receiveShadow = true; scene.add(m); });
  const cliffFaces = cliffShell.reduce((n, g) => n + g.userData.faces, 0);
  { const m = new THREE.Mesh(cbox(X0, X1, 0, TOP, ZB - 560, ZB + 0.5, 0xa9705a, TOPC), vcMat()); m.receiveShadow = true; scene.add(m); }   // massif behind
  windows.forEach((w, k) => { const m = new THREE.Mesh(mergeGeometries(plugGeo[k]), cliffMat); m.castShadow = m.receiveShadow = true; scene.add(m); w.plug = m; });

  // road slab inside the tunnel (smooth over the column steps)
  const tLen = (TX1 - TX0) / Math.cos(SLOPE);
  const slab = kit.box(scene, [tLen, 0.3, TZ1 - TZ0], 0x8f857a, [(TX0 + TX1) / 2, yL((TX0 + TX1) / 2) + 0.15, (TZ0 + TZ1) / 2], { center: true });
  slab.rotation.z = SLOPE;
  // loose stones on the tunnel floor (cleared when the road opens)
  const stoneGeo = []; { const r = rng(44); for (let n = 0; n < 700; n++) { const x = TX0 + r() * (TX1 - TX0), z = TZ0 + 0.2 + r() * 3.6, sz = 0.15 + r() * 0.35, c = 0.7 + 0.4 * r(); if (n % 5 === 1 || n % 5 === 3) continue; stoneGeo.push(cbox(x, x + sz * 1.4, yL(x) + 0.2, yL(x) + 0.3 + sz, z, z + sz, ROCK[n % 7].clone().multiplyScalar(c).getHex())); } }
  const stones = new THREE.Group(); scene.add(stones); mergeChunks(stones, stoneGeo, vcMat(), 100, { cast: false, recv: true });
  // digging heading: solid rock filling the not-yet-dug part of the tunnel (front face at xHead)
  const headGeo = new THREE.BoxGeometry(1, TH + 0.6, TZ1 - TZ0 + 0.2); headGeo.translate(-0.5, 0, 0);
  const heading = new THREE.Mesh(headGeo, kit.mat(0x8a5a48)); heading.castShadow = heading.receiveShadow = true; scene.add(heading);
  const setHead = xh => {
    const len = (xh - (TX0 - 4)) / Math.cos(SLOPE); heading.visible = xh > TX0 - 3;
    heading.position.set(xh, yL(xh) + TH / 2, (TZ0 + TZ1) / 2); heading.rotation.z = SLOPE; heading.scale.x = Math.max(0.01, len);
  };

  // hill east of the portal (road comes up it)
  { const sh = new THREE.Shape(); sh.moveTo(TX1 - 1, 0); sh.lineTo(TX1 + 270, 0); sh.lineTo(TX1 - 1, 30); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 414, bevelEnabled: false }); g.translate(0, 0, -400);
    const hill = new THREE.Mesh(g, kit.mat(0x9a8a5e)); hill.castShadow = hill.receiveShadow = true; scene.add(hill);
    const rd = kit.box(scene, [272, 0.25, 4.4], 0x7d756c, [TX1 + 135, 15.15, -5], { center: true }); rd.rotation.z = Math.atan2(-30, 270); }
  kit.box(scene, [900, 0.2, 7], 0x7d756c, [TX1 + 270 + 450, 0, -5]);
  { const r = rng(55), hg = [];   // boulders + kerb stones on the hill
    for (let n = 0; n < 420; n++) { const x = TX1 + 6 + r() * 262, z = -60 + r() * 73; if (Math.abs(z + 5) < 3.4) continue; const sz = 0.4 + r() * 1.4, y = hillY(x), cm = 0.8 + 0.3 * r(); if (sz < 0.9 && n % 3 === 2) continue; hg.push(cbox(x, x + sz * 1.3, y - 0.3, y + sz, z, z + sz, ROCK[n % 7].clone().multiplyScalar(cm).getHex(), 0x9aa36a)); }
    for (let x = TX1 + 2; x < TX1 + 268; x += 3) for (const z of [-7.9, -2.6]) { const y = hillY(x + 0.6); hg.push(cbox(x, x + 1.2, y - 0.3, y + 0.45, z, z + 0.5, (x / 3) % 2 < 1 ? 0xe9e3d6 : 0xc9403a)); }
    mergeChunks(scene, hg, vcMat(), 90); }

  // ---------------- valley, background ranges, vegetation ----------------
  kit.plane(scene, [5000, 5000], 0x9cbf6e, [0, 0, 0]);
  { const r = rng(4), FC = [0xb7c97a, 0x86b25e, 0xd3c27e, 0x7aa556, 0xc4b36e], fg = new THREE.Group();
    for (let n = 0; n < 70; n++) { const x = -600 + r() * 1400, z = 60 + r() * 520; if (x > 150 && x < 520 && z < 40) continue; kit.box(fg, [20 + r() * 40, 0.12, 14 + r() * 30], FC[n % 5], [x, 0, z]); }
    bakeMerge(fg, scene, { cast: false }); }
  kit.box(scene, [3000, 0.1, 10], 0x6fb3d2, [0, 0.02, 230], { roughness: 0.4 }).castShadow = false;   // river
  // valley hamlet
  const roofGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.lineTo(3, 0); sh.lineTo(0, 1.9); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 7.6, bevelEnabled: false }); g.translate(0, 0, -3.8); g.rotateY(Math.PI / 2); return g; })();
  const house = (parent, x, y, z, s = 1, ry = 0, wall = 0xc7b49a) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
    kit.box(g, [7, 3.2, 5], wall, [0, 0, 0]);
    const roof = new THREE.Mesh(roofGeo, kit.mat(0x6f655c)); roof.position.y = 3.2; roof.castShadow = true; g.add(roof);
    kit.box(g, [1.2, 2, 0.1], 0x5a4030, [0.8, 0, 2.5]);
    return g;
  };
  { const r = rng(12), hg = new THREE.Group(); for (let n = 0; n < 26; n++) house(hg, 260 + r() * 220, 0, 120 + r() * 120, 1, Math.floor(r() * 4) * Math.PI / 2); bakeMerge(hg, scene); }
  // background ranges: across the valley and behind the plateau
  const rangeGeo = [];
  { const r = rng(77);
    for (let x = -1400; x < 1400; x += 30) { const h = 150 + r() * 160; rangeGeo.push(cbox(x, x + 30, 0, h, 700 + r() * 60, 1000, ROCK[Math.floor(r() * 7)].getHex(), TOPC)); }
    for (let x = -1400; x < 1400; x += 36) { const h = 200 + r() * 140; rangeGeo.push(cbox(x, x + 36, 0, h, -1200, -850 + r() * 120, ROCK[Math.floor(r() * 7)].getHex(), TOPC)); }
    for (let z = -850; z < 700; z += 40) { const h = 130 + r() * 150; rangeGeo.push(cbox(-1300, -900 + r() * 80, 0, h, z, z + 40, ROCK[Math.floor(r() * 7)].getHex(), TOPC)); rangeGeo.push(cbox(900 + r() * 80, 1300, 0, h, z, z + 40, ROCK[Math.floor(r() * 7)].getHex(), TOPC)); } }
  { const m = new THREE.Mesh(mergeGeometries(rangeGeo), vcMat()); m.receiveShadow = true; scene.add(m); }
  // talus + bushes on the cliff ledges
  const talusGeo = []; { const r = rng(5); for (let n = 0; n < 420; n++) { const x = X0 + r() * (X1 - X0), s = 0.8 + r() * 2.6, z = r() * 10; if (s < 1.6 && n % 3 === 2) continue; talusGeo.push(cbox(x, x + s, 0, s * (1 - z / 14), z - s, z, ROCK[n % 7].clone().multiplyScalar(0.9).getHex())); } }
  mergeChunks(scene, talusGeo, vcMat(), 140);
  { const r = rng(21), bl = [];
    for (let n = 0; n < 1400 && bl.length < 520; n++) {
      const c = Math.floor(r() * nC), L = Math.floor(r() * (layers.length - 1)), x = X0 + c * CW + 1, y = layers[L][1];
      if (x > TX0 - 6 && x < TX1 + 2 && Math.abs(y - (yL(x) + 2.5)) < 6) continue;
      if (x > -432 && x < -340) continue;                                       // stairway
      bl.push([x, y + 0.2, front(c, L) + 0.4, 0.6 + r() * 1.1]);
    }
    for (let n = 0; n < 120; n++) bl.push([TX1 + 10 + r() * 250, 0, -14 - r() * 60, 1 + r() * 1.5]);
    tiled(bushes, scene, bl.map(([x, y, z, s]) => [x, x > TX1 ? hillY(x) + 0.3 : y, z, s]), 140); }
  { const r = rng(7), list = [];
    for (let n = 0; n < 900; n++) { const x = -700 + r() * 1500, z = 25 + r() * 640; if (Math.abs(z - 230) < 10) continue; if (x > 250 && x < 490 && z > 110 && z < 250) continue; list.push([x, 0, z, 2 + r() * 2]); }
    for (let n = 0; n < 420; n++) { const x = X0 + 4 + r() * (X1 - X0 - 8), z = -20 - r() * 300; if (x > -345 && x < -150 && z > -150 && r() < 0.85) continue; list.push([x, TOP, z, 2 + r() * 1.8]); }
    tiled(forest, scene, list, 160); }

  // ---------------- village on the plateau ----------------
  { const r = rng(3), hg = new THREE.Group(); for (let n = 0; n < 70; n++) { const x = -338 + r() * 180, z = -28 - r() * 120; house(hg, x, TOP, z, 0.9 + r() * 0.3, Math.floor(r() * 4) * Math.PI / 2, [0xc7b49a, 0xb9a487, 0xd2c1a5][n % 3]); } bakeMerge(hg, scene); }
  kit.box(scene, [180, 0.15, 6], 0xb8aa92, [-245, TOP, -16]);
  const villagers = kit.crowd(scene, 16, [-320, -60, -180, -22], TOP, 4);

  // ---------------- Sky Ladder stairway (5 flights) ----------------
  const FL = 5, RISE = 0.5, RUN = 1.2, NST = 40, SXa = -352, SXb = SXa - NST * RUN;   // flights between x = -400 and -352
  const stairGeo = [];
  for (let i = 0; i < FL; i++) {
    const dirX = i % 2 ? 1 : -1, xs = i % 2 ? SXb : SXa, y0 = TOP - i * NST * RISE;
    for (let s = 0; s < NST; s++) { const x = xs + dirX * s * RUN, y = y0 - (s + 1) * RISE; stairGeo.push(cbox(Math.min(x, x + dirX * RUN), Math.max(x, x + dirX * RUN), y - 1.2, y, -1.6, 2.4, 0xb89e84, 0xd2bfa4)); }
    const xe = xs + dirX * NST * RUN, ye = y0 - NST * RISE;
    stairGeo.push(cbox(Math.min(xe, xe + dirX * 3) - 0.5, Math.max(xe, xe + dirX * 3) + 0.5, ye - 1.5, ye, -1.6, 2.6, 0xb89e84, 0xd2bfa4));
  }
  const stairMerged = mergeGeometries(stairGeo);
  { const m = new THREE.Mesh(stairMerged, vcMat()); m.castShadow = m.receiveShadow = true; scene.add(m); }
  // S19: a pale grey "ghost" overlay of the old stairway fades in (the past), never used elsewhere
  const stairGhostMat = new THREE.MeshBasicMaterial({ color: 0xd6d8dc, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stairGhost = new THREE.Mesh(stairMerged, stairGhostMat); stairGhost.visible = false; stairGhost.renderOrder = 2; scene.add(stairGhost);
  // position along the stairway, u = horizontal metres walked from the top
  const stairAt = u => {
    const fl = clamp(Math.floor(u / (NST * RUN + 3)), 0, FL - 1), k = clamp(u - fl * (NST * RUN + 3), 0, NST * RUN);
    const dirX = fl % 2 ? 1 : -1, xs = fl % 2 ? SXb : SXa;
    return [xs + dirX * k, TOP - fl * NST * RISE - Math.ceil(k / RUN) * RISE, dirX];
  };
  // stretcher party: 8 bearers + stretcher
  const party = new THREE.Group(); scene.add(party);
  const bearers = []; for (let n = 0; n < 8; n++) bearers.push(kit.person(party, [0, 0, 0]));
  const stretcher = kit.box(party, [2.4, 0.25, 0.9], 0xe8e0cc, [0, 0, 0], { center: true });
  const patient = kit.box(party, [1.8, 0.35, 0.5], 0x4f8fd6, [0, 0, 0], { center: true });
  const climbers = []; for (let n = 0; n < 5; n++) climbers.push(kit.person(scene, [0, 0, 0]));

  // ---------------- naive zigzag road on the face ----------------
  const zig = [];   // segments {g, a:[x,y], b:[x,y], leg, k}
  { const legs = 5, XA = -120, XB = 140, NS = 8;
    for (let l = 0; l < legs; l++) {
      const ya = TOP - l * 20, yb = ya - 20, xa = l % 2 ? XB : XA, xb = l % 2 ? XA : XB;
      for (let s = 0; s < NS; s++) {
        const x0 = lerp(xa, xb, s / NS), x1 = lerp(xa, xb, (s + 1) / NS), y0 = lerp(ya, yb, s / NS) + 0.0, y1 = lerp(ya, yb, (s + 1) / NS);
        const len = Math.hypot(x1 - x0, y1 - y0) + 0.3, g = new THREE.Group(); g.position.set((x0 + x1) / 2, (y0 + y1) / 2 - 0.5, 3.4); g.rotation.z = Math.atan2(y1 - y0, x1 - x0);
        kit.box(g, [len, 1.0, 7], 0xa79a8a, [0, 0, 0], { center: true }); kit.box(g, [len, 0.1, 5], 0x7d756c, [0, 0.52, 0], { center: true });
        g.userData.base = g.position.clone(); g.userData.rot = g.rotation.z; g.visible = false; scene.add(g);
        zig.push({ g, leg: l, s, n: l * NS + s });
      }
      const xe = xb, ye = yb; const pad = kit.box(scene, [12, 1, 10], 0xa79a8a, [xe + (l % 2 ? -3 : 3), ye - 1, 2.5]); pad.visible = false; zig.push({ g: pad, leg: l, s: NS, n: l * NS + NS - 0.5, pad: true });
      pad.userData.base = pad.position.clone(); pad.userData.rot = 0;
    } }
  const zigTruck = truck(kit, scene, 0x6cc3a0); zigTruck.visible = false;
  const crack = []; { const r = rng(8); for (let n = 0; n < 14; n++) crack.push(kit.box(scene, [0.6 + r() * 1.2, 0.6 + r(), 0.6 + r() * 1.2], 0x9c8f80, [0, 0, 0], { center: true })); crack.forEach(c => (c.visible = false)); }

  // ---------------- x-ray glow of the tunnel line ----------------
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.75, depthTest: false, depthWrite: false, fog: false });
  const glowGeo = new THREE.BoxGeometry(1, TH + 2, 5); glowGeo.translate(-0.5, 0, 0);
  const glow = new THREE.Mesh(glowGeo, glowMat); glow.renderOrder = 5; glow.rotation.z = SLOPE; scene.add(glow); glow.visible = false;

  // ---------------- plateau: goats, tools, 13 villagers ----------------
  const goats = []; for (let n = 0; n < 9; n++) { const g = goat(kit, scene, n % 3 ? 0xf1ece2 : 0x8a6a4a); g.visible = false; goats.push(g); }
  const tools = new THREE.Group(); scene.add(tools); tools.position.set(-232, TOP, -10);
  { const r = rng(2); for (let n = 0; n < 14; n++) { const g = new THREE.Group(); kit.box(g, [1.1, 0.07, 0.07], 0x7a5a3a, [0, 0.1, 0], { center: true }); kit.box(g, [0.18, 0.18, 0.3], 0x4a4f55, [0.55, 0.1, 0], { center: true }); g.position.set((r() - 0.5) * 2.4, r() * 0.25, (r() - 0.5) * 1.6); g.rotation.y = r() * 3; tools.add(g); }
    for (let n = 0; n < 10; n++) { const m = kit.box(tools, [0.9, 0.05, 0.05], 0x9aa3ad, [(r() - 0.5) * 2, 0.35 + r() * 0.2, (r() - 0.5) * 1.4], { center: true }); m.rotation.y = r() * 3; } }
  const team = []; for (let n = 0; n < 13; n++) team.push(worker(kit, scene, [0, 0, 0], 0, n * 0.7));

  // ---------------- digging crews ----------------
  const portalCrew = [0, 1, 2].map(n => worker(kit, scene, [TX1 + 0.5 + n * 1.2, hillY(TX1 + 0.5 + n * 1.2), -6.2 + n * 1.5], Math.PI, n));
  const headCrew = [0, 1, 2].map(n => worker(kit, scene, [0, 0, 0], Math.PI, n * 1.3));
  const lamps = [64, 80, 96, 112].map((x, n) => { const l = new THREE.PointLight(0xffb060, 0, 18, 1.5); l.position.set(x, yL(x) + 3.4, n % 2 ? -6.5 : -3.5); scene.add(l);
    const b = kit.box(scene, [0.25, 0.35, 0.25], 0xffd27a, [x, yL(x) + 3.4, n % 2 ? -6.6 : -3.4], { center: true, emissive: 0xffa040, emissiveIntensity: 1.5 }); return { l, b }; });
  const chips = []; for (let n = 0; n < 24; n++) chips.push(kit.box(scene, [0.18, 0.14, 0.16], 0xc9a080, [0, 0, 0], { center: true }));
  const dust = []; { const dm = kit.mat(0xd8c4a8, { transparent: true, opacity: 0.35, unique: true }); for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), dm); m.castShadow = false; scene.add(m); dust.push(m); } }

  // window burst debris
  windows.forEach((w, k) => { w.chunks = []; const r = rng(100 + k); for (let n = 0; n < 7; n++) { const m = kit.box(scene, [0.5 + r() * 0.9, 0.5 + r() * 0.8, 0.5 + r() * 0.6], 0xb4654a, [0, 0, 0], { center: true }); m.visible = false; w.chunks.push({ m, x: w.x0 + 0.5 + r() * (w.x1 - w.x0 - 1), y: w.y + 1.5 + r() * 2.4, vx: (r() - 0.5) * 4, vz: 3 + r() * 5, vy: 1 + r() * 3, rs: r() * 6 }); } });
  const nearest = x => windows.reduce((b, w) => (Math.abs(w.xc - x) < Math.abs(b.xc - x) ? w : b), windows[0]);
  const wE = nearest(62), wC = nearest(-62);
  // window burst times
  windows.forEach(w => { w.tb = w === wE ? T0(10) + 0.3 : w.xc > wE.xc ? T0(11) + 0.25 : T0(11) + 0.1 + clamp((wE.xc - w.xc) / 330) * D(11) * 0.75; });

  // rubble inside + chute
  const pile = []; { const r = rng(61); for (let n = 0; n < 36; n++) pile.push({ m: kit.box(scene, [0.6 + r() * 0.6, 0.5 + r() * 0.5, 0.6 + r() * 0.6], [0x9c6a58, 0xb4654a, 0x8d8276][n % 3], [0, 0, 0], { center: true }), x: 2 + (r() - 0.5) * 3.4, z: -5.4 + (r() - 0.5) * 2.4, h: r() * 1.6, tt: r() }); }
  const pileWorker = kit.person(scene, [0, 0, 0]); const pileBarrow = barrow(kit, scene);
  const chuteWorker = kit.person(scene, [0, 0, 0]); const chuteBarrow = barrow(kit, scene);
  const rubble = []; { const r = rng(71); for (let n = 0; n < 60; n++) rubble.push({ m: kit.box(scene, [0.3 + r() * 0.5, 0.3 + r() * 0.4, 0.3 + r() * 0.5], [0x9c6a58, 0xb4654a, 0x8d8276][n % 3], [0, 0, 0], { center: true }), ph: r(), dx: (r() - 0.5) * 2.4, vz: 0.6 + r() * 1.2, rs: r() * 8 }); }
  const rubbleTalus = kit.box(scene, [10, 1, 8], 0x9c6a58, [wC.xc, 0, 4]);
  // Gus's ledge under the chute
  const LEDGE = { x: wC.xc, y: wC.y - 5.4, z: 1.0 };
  kit.box(scene, [4.2, 0.6, 3.6], 0xb4886a, [LEDGE.x, LEDGE.y - 0.6, 0.0]);

  // ---------------- traffic ----------------
  const fleet = [
    { g: truck(kit, scene, 0x4f8fd6), x0: 330, t0: T0(17), v: 30 },
    { g: kit.car(scene, [0, 0, 0], 0xe86a5c), x0: 250, t0: T0(17), v: 30 },
    { g: bus(kit, scene, 0xf2c14e), x0: 400, t0: T0(17), v: 30 },
    { g: kit.car(scene, [0, 0, 0], 0xffffff), x0: 455, t0: T0(17), v: 30 },
    { g: truck(kit, scene, 0xe86a5c), x0: 520, t0: T0(17), v: 30 },
    { g: kit.car(scene, [0, 0, 0], 0x6cc3a0), x0: 590, t0: T0(17), v: 30 },
  ];
  const rideCar = fleet[1];
  // S19 finale: ride behind a bus, swerve out through a window onto the canyon view, rise to the west end
  // (windows, open cut at the top with the bus, old stairway greyed out)
  const wF = windows.filter(w => w.xc < -130 && w.xc > -215).sort((a, b) => (b.x1 - b.x0) - (a.x1 - a.x0) || Math.abs(a.xc + 165) - Math.abs(b.xc + 165))[0];
  const wX = wF.xc, wY = yL(wX);
  const fBus = bus(kit, scene, 0xf2c14e); fBus.visible = false;
  // warm light patches on the tunnel back wall behind every window (S19 only): the window row reads as a line of light
  const glowWinMat = new THREE.MeshBasicMaterial({ color: 0xffc46a, transparent: true, opacity: 0 });
  const glowWins = windows.flatMap(w => {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0 - 0.4, 3.0), glowWinMat); a.position.set(w.xc, w.y + 2.65, TZ0 + 0.06);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0 + 1.5, TZ1 - TZ0 - 0.3).rotateX(-Math.PI / 2), glowWinMat); b.rotation.z = SLOPE; b.position.set(w.xc, yL(w.xc) + 0.34, (TZ0 + TZ1) / 2 + 0.1);
    [a, b].forEach(m => { m.visible = false; scene.add(m); }); return [a, b]; });
  const fBusX = u => lerp(wX + 16, -288, 1 - Math.pow(1 - clamp(u), 1.15));
  const vehX = (f, t) => f.x0 - f.v * (t - f.t0);
  const placeVeh = (g, x) => { g.position.set(x, roadY(x), -5); g.rotation.set(0, Math.PI, 0); g.rotateZ(Math.atan(roadY(x - 1) - roadY(x))); };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const gusMats = []; gus.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); gusMats.push({ m: o.material, c0: o.material.color.clone() }); } });
  const dustCloud = []; { for (let n = 0; n < 7; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xd8c4a8, { transparent: true, opacity: 0.6, unique: true })); m.castShadow = false; m.visible = false; scene.add(m); dustCloud.push({ m, a: n * 0.9, r: 0.5 + (n % 3) * 0.35 }); } }
  const gusTop = { x: -120, y: TOP, z: -6 };
  { const r = rng(91), g = [], bl = [];   // rocks, tufts and a few goats around Gus's final perch
    for (let n = 0; n < 70; n++) { const x = gusTop.x - 22 + r() * 44, z = -1.5 - r() * 18; if (Math.hypot(x - gusTop.x, z - gusTop.z) < 1.6) continue; const sz = 0.25 + r() * 0.9; g.push(cbox(x, x + sz * 1.3, TOP - 0.2, TOP + sz, z, z + sz, ROCK[n % 7].clone().multiplyScalar(0.85 + 0.3 * r()).getHex(), 0x9aa36a)); }
    for (let n = 0; n < 50; n++) { const x = gusTop.x - 24 + r() * 48, z = -1.5 - r() * 18; if (Math.hypot(x - gusTop.x, z - gusTop.z) < 2) continue; bl.push([x, TOP + 0.2, z, 0.4 + r() * 0.7]); }
    const m = new THREE.Mesh(mergeGeometries(g), vcMat()); m.castShadow = m.receiveShadow = true; scene.add(m); bushes(scene, bl); }
  const grazers = []; for (let n = 0; n < 5; n++) grazers.push(goat(kit, scene, n % 2 ? 0xf1ece2 : 0x8a6a4a));

  // ---------------- labels ----------------
  const L = (txt, h, opt) => { const s = kit.label(scene, txt, [0, 0, 0], h, opt); s.visible = false; return s; };
  const HUD = (txt, yFrac, h, opt) => { const s = kit.label(camera, txt, [0, 4.66 * (1 - 2 * yFrac), -10], h, opt); s.visible = false; return s; };
  const lbl720 = HUD('720 STEPS', 0.13, 1.0), lbl8 = HUD('8 PEOPLE', 0.25, 0.8, { color: '#ffd36b' });
  const lbl1972 = HUD('1972', 0.13, 1.1), lbl13 = HUD('13 VILLAGERS', 0.25, 0.75, { color: '#ffd36b' });
  const lblTools = HUD('NO POWER TOOLS', 0.8, 0.8, { color: '#ffd36b' });
  const lblRate = HUD('1 m  /  3 DAYS', 0.14, 1.0);
  const lbl30 = HUD('30+ WINDOWS', 0.13, 1.0);
  const lblOpen = HUD('MAY 1, 1977', 0.13, 1.0);
  const lblOld = L('720 STEPS', 13, { color: '#e4e6ea' });
  const lbl12 = HUD('1.2 KM', 0.12, 1.1), lbl54 = HUD('5 m TALL · 4 m WIDE', 0.24, 0.7, { color: '#ffd36b' });
  const title = HUD('GUOLIANG TUNNEL', 0.12, 0.95), sub = HUD('Henan, China · 1977', 0.24, 0.6);
  const lblX = HUD('NO LEDGE', 0.82, 0.9, { color: '#ff6b4a' });
  const bubView = kit.bubble(scene, 'Nice view!', [LEDGE.x + 0.4, LEDGE.y + 2.2, LEDGE.z], 1.3); bubView.visible = false;
  const bubCough = kit.bubble(scene, '*cough*', [LEDGE.x + 0.4, LEDGE.y + 2.2, LEDGE.z], 1.3); bubCough.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [gusTop.x + 0.6, gusTop.y + 2.6, gusTop.z], 1.4); bubNext.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wAt = (re, after, fb) => at(re, after) ?? fb;
  const t720 = wAt(/720/, 0, T0(1) + 0.2), t8 = wAt(/^8$/, T0(1), T0(1) + 3), t1972 = wAt(/1972/, T0(6), T0(6) + 0.3), t13 = wAt(/^13/, T0(6), T0(6) + 1.3);
  const t30 = wAt(/^30/, T0(16), T0(16) + 1.8), t1977 = wAt(/1977/, T0(17), T0(17) + 2.5), t12 = wAt(/^1\.?2?$/, T0(18), T0(18) + 0.6);

  // ---------------- timeline ----------------
  on(t => {
    const si = S.findLastIndex(s => s.t0 <= t + 1e-6);
    // sun follows the action so shadows stay crisp
    const fx = [-200, -380, 10, 10, 10, -40, -240, 200, 60, 60, 40, 40, 30, 30, -60, -60, -40, 260, 120, -20, -60, -100][Math.max(0, si)] ?? 0;
    focusSun(fx, 0);
    setGolden(prog(t, T0(19), 1.6));

    // hemisphere light: darker while digging inside before the windows
    hemi.intensity = (si === 8 ? 0.9 : si === 9 ? lerp(0.9, 0.65, prog(t, T0(9), 1.2)) : 1.5) - 0.5 * prog(t, T0(19), 1.6);

    // village folk stroll
    villagers.forEach((p, n) => { p.position.x = -320 + ((n * 37 + t * (1.2 + (n % 3) * 0.3)) % 140); p.position.y = TOP + Math.abs(Math.sin(t * 6 + n)) * 0.08; });

    // S0-S1 stairway: climbers + stretcher party
    climbers.forEach((p, n) => { const [x, y] = stairAt(((n * 31 + t * 1.6) % 230)); p.position.set(x, y, 0.4 + (n % 2) * 0.9); p.visible = t < T0(2); });
    party.visible = t < T0(2);
    if (party.visible) {
      const u0 = 48 + 3 + 6 + Math.max(0, t - T0(1) + 0.4) * 2.3;
      bearers.forEach((p, n) => { const [x, y] = stairAt(u0 - Math.floor(n / 2) * 0.9); p.position.set(x, y + Math.abs(Math.sin(t * 7 + n)) * 0.08, n % 2 ? 0.1 : 1.3); });
      const [sx, sy] = stairAt(u0 - 1.35);
      stretcher.position.set(sx, sy + 1.25, 0.7); patient.position.set(sx, sy + 1.5, 0.7);
      const [ax, ay] = stairAt(u0 + 1), [bx, by] = stairAt(u0 - 3); stretcher.rotation.z = patient.rotation.z = Math.atan2(ay - by, ax - bx);
    }
    show(lbl720, t, t720, T0(2)); show(lbl8, t, t8, T0(2));

    // S2-S4 naive zigzag road: draws on, cracks, falls away
    zig.forEach(z => {
      const ta = T0(2) + 0.1 + z.n / 45 * (D(2) - 0.4);
      const tf = T0(4) + 0.15 + ((z.n * 7) % 45) / 45 * (D(4) - 0.9);
      z.g.visible = t >= ta && t < T0(5);
      if (!z.g.visible) return;
      const k = prog(t, ta, 0.3, ease.back); z.g.scale.set(Math.max(0.01, k), 1, 1);
      const fall = Math.max(0, t - tf);
      const shake = t >= T0(3) && t < tf ? Math.sin(t * 60 + z.n) * 0.06 * (z.leg === 0 ? 1 : 0.4) : 0;
      z.g.position.set(z.g.userData.base.x + (z.n % 2 ? 1 : -1) * fall * 1.2, z.g.userData.base.y - 0.5 * 30 * fall * fall + shake, z.g.userData.base.z + fall * 6);
      z.g.rotation.z = z.g.userData.rot + fall * (z.n % 2 ? 1.6 : -1.3); z.g.rotation.x = fall * 0.9;
      if (z.g.position.y < -20) z.g.visible = false;
    });
    zigTruck.visible = t >= T0(2) + 1.5 && t < T0(4);
    if (zigTruck.visible) { const x = -95 + 16 * prog(t, T0(2) + 1.5, T0(3) - T0(2) - 1.0, ease.out) - 2.5 * prog(t, T0(3) + 0.3, 0.6); const y = TOP - 20 * (x + 120) / 260; zigTruck.position.set(x, y, 3.4); zigTruck.rotation.set(0, 0, Math.atan2(-20, 260)); }
    crack.forEach((c, n) => { const ta = T0(3) + 0.15 + n * 0.05; c.visible = t >= ta && t < T0(5); if (!c.visible) return; const f = t - ta; const x0 = -70 + (n % 7) * 1.4; c.position.set(x0, TOP - 20 * (x0 + 120) / 260 - 0.8 - 15 * f * f, 6.6 + f * 2); c.rotation.set(f * 5, f * 3, n); });
    show(lblX, t, T0(4) + 0.4, T0(5));

    // S5 x-ray glow
    glow.visible = t >= T0(5) && t < T0(6);
    if (glow.visible) { const xe = lerp(TX1, TX0, prog(t, T0(5) + 0.2, D(5) * 0.85, ease.inOut)); glow.position.set(TX1, yL(TX1) + TH / 2, -5); glow.scale.set(Math.max(0.01, (TX1 - xe) / Math.cos(SLOPE)), 1, 1); glowMat.opacity = 0.55 + 0.25 * Math.sin(t * 8); }

    // S6 plateau: goats go, tools arrive, 13 villagers line up at the edge
    goats.forEach((g, n) => { g.visible = t >= T0(6) - 0.2 && t < T0(7); if (!g.visible) return; const k = Math.max(0, t - T0(6) - 0.2); g.position.set(-226 - n * 1.6 - k * 4.5, TOP + Math.abs(Math.sin(t * 9 + n)) * 0.15, -16 - (n % 3) * 1.4 - k * 2.5); g.rotation.y = Math.PI + 0.5; g.userData.legs.forEach((l, j) => (l.rotation.z = Math.sin(t * 14 + j * 1.6) * 0.5)); });
    tools.visible = t >= T0(6) && t < T0(7); if (tools.visible) kit.popScale(tools, prog(t, T0(6) + 1.2, 0.5, ease.back));
    team.forEach((w, n) => { w.visible = t >= T0(6) && t < T0(7); if (!w.visible) return; const k = prog(t, T0(6) + 0.6 + n * 0.12, 1.6, ease.out); w.position.set(lerp(-270 + n * 3.2, -250 + n * 3.0, k), TOP, lerp(-45 - (n % 3) * 3, -6.5, k)); w.rotation.y = lerp(Math.PI / 2, -Math.PI / 2, k) * 0 + Math.PI / 2; w.userData.swing(t, k > 0.98 && t > t13); });
    show(lbl1972, t, t1972, T0(7)); show(lbl13, t, t13, T0(7));

    // heading progress (undug rock)
    const xHead = t < T0(7) ? TX1 + 0.5 : t < T0(8) ? lerp(TX1 - 0.4, TX1 - 1.4, prog(t, T0(7), D(7), ease.linear)) : t < T0(10) ? lerp(60, 57, prog(t, T0(8), D(8) + D(9), ease.linear)) : t < T0(16) ? -150 : TX0 - 5;
    setHead(xHead);
    // S7 portal crew, S8-S9 heading crew
    portalCrew.forEach(w => { w.visible = si === 7; w.userData.swing(t); });
    headCrew.forEach((w, n) => { w.visible = si === 8 || si === 9; const x = xHead + 1.4 + n * 1.3; w.position.set(x, yL(x) + 0.3, -6.2 + n * 1.1); w.userData.swing(t); });
    lamps.forEach(({ l, b }, n) => { l.intensity = si === 8 || si === 9 ? 16 * (0.85 + 0.15 * Math.sin(t * 13 + n * 2)) : 0; b.visible = l.intensity > 0; });
    stones.visible = t < T0(17);
    chips.forEach((c, n) => {
      const per = 0.45, ph = ((t + n * 0.137) % per) / per, inside = si === 8 || si === 9, portal = si === 7;
      c.visible = inside || portal; if (!c.visible) return;
      const xb = portal ? TX1 - 0.2 : xHead + 0.2, zb = portal ? -5 + ((n % 5) - 2) * 0.6 : -5 + ((n % 5) - 2) * 0.6;
      c.position.set(xb + ph * (1.5 + (n % 3)), yL(xb) + 1.6 + (n % 4) * 0.5 + ph * 1.8 - 6 * ph * ph, zb + ((n % 3) - 1) * ph); c.rotation.set(ph * 9, ph * 7, n);
    });
    dust.forEach((d, n) => { d.visible = si === 9 || si === 8; if (!d.visible) return; const x = xHead + 1 + ((n * 0.71 + t * 0.4) % 7); d.position.set(x, yL(x) + 0.8 + ((n * 0.37) % 3.6) + Math.sin(t * 0.8 + n) * 0.2, -6.4 + ((n * 0.53) % 2.8)); d.scale.setScalar(1 + (n % 4) * 0.6 + prog(t, T0(9), 2) * 1.5); });
    show(lblTools, t, T0(7) + 0.8, T0(8)); show(lblRate, t, wAt(/^1$/, T0(8), T0(8) + 1.6), T0(9));

    // S10-S11 windows burst open
    windows.forEach(w => {
      w.plug.visible = t < w.tb;
      w.chunks.forEach(c => { const f = t - w.tb; c.m.visible = f >= 0 && f < 3.5 && t < T0(12); if (!c.m.visible) return; c.m.position.set(c.x + c.vx * f, c.y + c.vy * f - 12 * f * f, -1 + c.vz * f); c.m.rotation.set(f * c.rs, f * 3, f); if (c.m.position.y < 0.5) c.m.visible = false; });
    });

    // S13 rubble pile + barrow inside, S14 chute, S15 Gus gets showered
    const pileOn = si === 12 || si === 13;
    pile.forEach(p => { const k = p.h < 0.4 ? 1 : si === 13 ? prog(t, T0(13) + p.tt * D(13) * 0.7, 0.35, ease.back) : 0; p.m.visible = pileOn && k > 0.01; if (!p.m.visible) return; p.m.position.set(p.x, yL(p.x) + 0.45 + p.h * 0.8, p.z); p.m.scale.setScalar(Math.max(0.01, k)); });
    pileWorker.visible = pileBarrow.visible = pileOn;
    if (pileOn) { const x = 7 + 2 * Math.sin((t - T0(12)) * 1.2); pileWorker.position.set(x + 1.6, yL(x) + 0.3, -4.2); pileBarrow.position.set(x, yL(x) + 0.3, -4.2); pileBarrow.rotation.set(0, Math.PI, 0); pileBarrow.rotateZ(0.13); }
    const chuteOn = si === 13 || si === 14 || si === 15;
    chuteWorker.visible = chuteBarrow.visible = chuteOn;
    if (si === 13) { const k = prog(t, T0(13) + 0.3, D(13) * 0.8, ease.out), x = wC.xc + 9 * (1 - k); chuteBarrow.position.set(x, yL(x) + 0.3, lerp(-5, -3.2, k)); chuteBarrow.rotation.set(0, Math.PI - k * Math.PI / 2, 0); chuteWorker.position.set(x + 1.7, yL(x) + 0.3, -5); }
    else if (chuteOn) { const tip = 0.5 + 0.5 * Math.sin(t * 3); chuteWorker.position.set(wC.xc + 1.6, wC.y + 0.3, -4.0); chuteWorker.rotation.y = 0; chuteBarrow.position.set(wC.xc, wC.y + 1.0, -2.2); chuteBarrow.rotation.set(0.4 + 0.5 * tip, -Math.PI / 2, 0); }
    rubble.forEach((r, n) => {
      let f = -1, on14 = si === 14 && t > T0(14) + 0.3, on15 = si === 15 && t > T0(15) + 1.9 && t < T0(15) + 3.4;
      if (on14 || on15) f = ((t * 0.55 + r.ph) % 1) * (on14 ? 2.6 : 0.8);
      r.m.visible = f >= 0; if (!r.m.visible) return;
      const y = wC.y + 1.0 - 0.5 * 22 * f * f;
      r.m.position.set(wC.xc + r.dx * (on15 ? 0.4 : 1), on15 ? Math.max(LEDGE.y + 0.3, y) : Math.max(0.5, y), on15 ? 0.2 + r.vz * f * 0.8 : 0.4 + r.vz * f * 2.2); r.m.rotation.set(f * r.rs, f * 4, 0);
    });
    rubbleTalus.scale.y = 1 + 3 * prog(t, T0(14), D(14) + D(15)); rubbleTalus.visible = t >= T0(13);
    // Gus
    let gOn = false;
    if (si === 15) {
      gOn = true; const k = prog(t, T0(15), 1.0, ease.out);
      gus.position.set(LEDGE.x + lerp(14, 0, k), LEDGE.y + lerp(7, 0, k), LEDGE.z + lerp(8, 0, k)); gus.rotation.y = lerp(-2.2, -0.9, k) + (k >= 1 ? Math.sin(t * 3) * 0.12 : 0); gus.userData.flap(t, k < 0.98);
      const dk = prog(t, T0(15) + 2.0, 0.6);
      gusMats.forEach(({ m, c0 }) => m.color.copy(c0).lerp(new THREE.Color(0xd9c7aa), dk * 0.85));
      if (t > T0(15) + 2.4) gus.position.y += Math.abs(Math.sin(t * 16)) * 0.08;
    } else if (si >= 20) {
      gusMats.forEach(({ m, c0 }) => m.color.copy(c0));
      const k = prog(t, T0(20) + 1.0, 2.2, ease.out); gOn = t >= T0(20) + 1.0;
      gus.position.set(gusTop.x + lerp(-40, 0, k), gusTop.y + lerp(26, 0, k), gusTop.z + lerp(40, 0, k)); gus.rotation.y = lerp(0.8, -0.6, k) + (k >= 1 ? Math.sin(t * 2.5) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    grazers.forEach((g, n) => { const a = t * 0.25 + n * 1.3; g.position.set(gusTop.x - 9 + n * 4.5 + Math.sin(a) * 2, TOP + Math.abs(Math.sin(t * 7 + n)) * 0.1, gusTop.z - 7 - (n % 3) * 3 + Math.cos(a) * 1.5); g.rotation.y = -a; g.userData.legs.forEach((l, j) => (l.rotation.z = Math.sin(t * 10 + j * 1.6) * 0.4)); });
    dustCloud.forEach((d, n) => { const f = t - (T0(15) + 2.0); d.m.visible = si === 15 && f > 0 && f < 1.8; if (!d.m.visible) return; const R = d.r + f * 0.9; d.m.position.set(LEDGE.x + Math.cos(d.a) * (0.5 + f * 0.6), LEDGE.y + 0.9 + f * 0.5 + (n % 2) * 0.3, LEDGE.z + Math.sin(d.a) * (0.4 + f * 0.4)); d.m.scale.setScalar(Math.min(1.6, R)); d.m.material.opacity = 0.6 * (1 - f / 1.8); });
    show(bubView, t, T0(15) + 1.0, T0(15) + 2.0); show(bubCough, t, T0(15) + 2.8, T0(16));
    show(lbl30, t, t30, T0(17));

    // S17+ traffic
    fleet.forEach(f => { const x = vehX(f, t); f.g.visible = t >= T0(17) && x > TX0 + 6 && x < 700; if (f.g.visible) placeVeh(f.g, x); });
    // S19 finale: bus + greyed stairway + old-steps label
    { const on = si === 19, u = clamp((t - T0(19)) / D(19)); fBus.visible = on; if (on) placeVeh(fBus, fBusX(u));
      glowWins.forEach(m => (m.visible = on)); glowWinMat.opacity = 0.9 * prog(t, T0(19) + 0.6, 1.0);
      stairGhost.visible = on; stairGhostMat.opacity = 0.8 * prog(t, T0(19) + 2.2, 0.8);
      lblOld.position.set(-376, 122, 1); show(lblOld, t, T0(19) + 2.7, T1(19)); }
    show(lblOpen, t, t1977, T0(18)); show(lbl12, t, t12, T0(19)); show(lbl54, t, t12 + 1.2, T0(19));
    show(title, t, T0(20) + 0.4, T0(21) - 0.2); show(sub, t, T0(20) + 0.9, T0(21) - 0.2);
    show(bubNext, t, T0(21) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new Director(camera)), scene);
  const P3 = (x, dy, z) => [x, yL(x) + dy, z];
  const [sx1, sy1] = stairAt(48 + 3 + 6);
  const vx = (f, t) => vehX(f, t);
  dir.follow(0, (t, u) => {
      if (u < 0.4) { const k = u / 0.4; return { pos: [lerp(-235, -330, k), lerp(121, 112, k), lerp(-170, 22, k)], look: [lerp(-290, -362, k), lerp(103, 62, k), lerp(-50, 70, k)] }; }
      const k = (u - 0.4) / 0.6; return { pos: [lerp(-330, -345, k), lerp(112, 24, Math.pow(k, 0.9)), lerp(22, 34, k)], look: [lerp(-362, -376, k), lerp(62, 40, k), lerp(70, 0, Math.min(1, k * 1.6))] };
    })
    .follow(T0(1), (t, u) => { const [x, y] = stairAt(48 + 3 + 6 + Math.max(0, t - T0(1) + 0.4) * 2.3); return { pos: [x + lerp(-16, 10, u), y + lerp(9, 3, u), lerp(16, 12, u)], look: [x, y + 0.8, 0.6] }; })
    .add({ t0: T0(2), from: { pos: [250, 44, 190], look: [20, 52, 0] }, to: { pos: [-60, 82, 205], look: [10, 52, 0] }, push: 0, drift: 0 })
    .add({ t0: T0(3), from: { pos: [-36, 106, 30], look: [-74, 95, 3] }, to: { pos: [150, 82, 165], look: [10, 52, 0] }, push: 0, drift: 0, ease: ease.inOut })
    .add({ t0: T0(5), from: { pos: [250, 46, 64], look: [160, 42, -5] }, to: { pos: [-170, 104, 92], look: [-230, 92, -5] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(6), orbit: { center: [-232, TOP, -10], radius: 36, radius2: 22, height: 14, height2: 6, a0: 0.9, a1: -0.5, lookY: 1 }, push: 0, drift: 0 })
    .add({ t0: T0(7), from: { pos: [238, 36, -42], look: [199, 33, -5] }, to: { pos: [216, 34.5, 9], look: [199, 32.5, -5] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(8), from: { pos: P3(130, 2.7, -5), look: P3(100, 2.0, -5) }, to: { pos: P3(68, 2.6, -5), look: P3(56, 2.0, -5.3) }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(10), from: { pos: P3(wE.xc + 22, 5, 17), look: P3(wE.xc, 2.5, -1) }, to: { pos: P3(wE.xc - 200, 13, 46), look: P3(wE.xc - 250, 2.5, -1) }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(12), from: { pos: P3(150, 2.7, -5), look: P3(120, 1.8, -5) }, to: { pos: P3(36, 2.6, -5), look: P3(6, 1.4, -5.2) }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(13), from: { pos: P3(wC.xc + 72, 5, 16), look: P3(wC.xc + 42, 2, -2) }, to: { pos: P3(wC.xc + 12, 3, 12), look: P3(wC.xc, 2, -2) }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(14), orbit: { center: [wC.xc, wC.y - 10, 0], radius: 30, radius2: 16, height: -14, height2: -1, a0: 0.95, a1: 0.15, lookY: 4 }, push: 0, drift: 0 })
    .follow(T0(15), t => {
      const gc = [LEDGE.x, LEDGE.y + 1.0, LEDGE.z], orb = u => { const a = lerp(0.95, -0.15, u), r = lerp(9.5, 6.2, u), h = lerp(2.8, 1.0, u); return [gc[0] + Math.sin(a) * r, gc[1] + h, gc[2] + Math.cos(a) * r]; };
      if (t < T0(16)) return { pos: orb(clamp((t - T0(15)) / (T0(16) - T0(15)))), look: gc };
      const k = ease.cruise(clamp((t - T0(16)) / (T0(17) - T0(16)))), p0 = orb(1);
      return { pos: [lerp(p0[0], 60, k), lerp(p0[1], 120, k), lerp(p0[2], 340, k)], look: [lerp(gc[0], -60, k), lerp(gc[1], 62, k), lerp(gc[2], 0, k)] };
    })
    .follow(T0(17), (t, u) => { const x = Math.max(TX1 + 4, vx(fleet[0], t)); const a = lerp(0.35, 2.3, u), R = lerp(16, 12, u), cx = x + Math.cos(a) * R; return { pos: [cx, Math.max(roadY(cx), roadY(x)) + lerp(7, 3.5, u), -5 + Math.sin(a) * R], look: [x - 4, roadY(x - 4) + 1.5, -5] }; })
    .follow(T0(18), (t, u) => { const x = vx(rideCar, t) + 11; return { pos: [x, yL(x) + 3.4, -5], look: [x - 22, yL(x - 22) + 1.6, -5] }; })
    .follow(T0(19), (() => {   // ride-along -> out through window wF -> rise and turn west to the cut + old stairway
      const V = a => new THREE.Vector3(...a);
      const PP = [V([wX + 28, yL(wX + 28) + 3.2, -5]), V([wX + 10, yL(wX + 10) + 3.1, -5]), V([wX + 1.2, wY + 2.7, -4.4]), V([wX, wY + 2.8, 0.8]),
        V([wX - 10, wY + 24, 44]), V([wX - 45, 136, 110]), V([-248, 188, 126])];
      const LL = [V([wX + 4, yL(wX + 4) + 2.0, -5]), V([wX - 8, yL(wX - 8) + 2.0, -5]), V([wX - 4, wY + 2.4, 5]), V([wX - 22, wY - 2, 26]),
        V([wX - 85, wY - 8, 30]), V([-300, 80, 0]), V([-316, 76, -5])];
      const KN = [0, 0.17, 0.26, 0.33, 0.5, 0.72, 1.0];
      const cp = new THREE.CatmullRomCurve3(PP, false, 'centripetal'), cl = new THREE.CatmullRomCurve3(LL, false, 'centripetal');
      const par = u => { let i = 0; while (i < KN.length - 2 && u > KN[i + 1]) i++; return (i + clamp((u - KN[i]) / (KN[i + 1] - KN[i]))) / (KN.length - 1); };
      return (t, u) => { const q = par(u); return { pos: cp.getPoint(q).toArray(), look: cl.getPoint(q).toArray() }; };
    })())
    .follow(T0(20), t => {
      const orb = a => { const R = lerp(10, 7.5, clamp((a - 0.9) / -1.5)); return [gusTop.x + Math.sin(a) * R, TOP + lerp(5.8, 4.4, clamp((a - 0.9) / -1.5)), gusTop.z + Math.cos(a) * R]; };
      const gl = [gusTop.x, TOP - 1.6, gusTop.z];
      if (t < T0(21)) { const k = ease.cruise(clamp((t - T0(20)) / (T0(21) - T0(20)))), p1 = orb(0.9);
        return { pos: [lerp(120, p1[0], k), lerp(64, p1[1], k), lerp(30, p1[2], Math.pow(k, 0.7))], look: [lerp(60, gl[0], k), lerp(58, gl[1], k), lerp(-2, gl[2], k)] }; }
      const a = lerp(0.9, -0.6, clamp((t - T0(21)) / (timing.duration - T0(21)))); return { pos: orb(a), look: gl };
    });

  dir.punch([T0(3), T0(5), t720, t8, t1972, t13, T0(10), t30, t1977, t12, T0(20) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t720, t8, t1972, t13, T0(7) + 0.8, T0(8) + 1.6, t30, t1977, t12, T0(20) + 0.4, T0(21) + 0.6, T0(15) + 1.0].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  windows.forEach(w => w.tb < T0(12) && w.tb > T0(10) && sfx.push({ t: w.tb, type: 'thud' }));
  sfx.push({ t: T0(4) + 0.3, type: 'thud' }, { t: T0(10) + 0.3, type: 'ding' }, { t: T0(15) + 2.0, type: 'thud' });
  sfx.sort((a, b) => a.t - b.t);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- self-check: camera never inside rock / ground ----------------
  const solid = (p) => {
    if (p.y < 0.6) return 'ground';
    if (p.x > TX1 - 0.5 && p.x < TX1 + 271 && p.z < 14.5 && p.z > -400 && p.y < hillY(p.x) + 0.6) return 'hill';
    if (p.x > X0 && p.x < X1 + 0.3 && p.z < 0.4 && p.y < TOP + 0.6) {
      if (p.x > TX0 && p.x < TX1 + 0.5 && p.z > TZ0 + 0.5 && p.z < TZ1 - 0.5 && p.y > yL(p.x) + 0.7 && p.y < yL(p.x) + TH - 0.6) return null;
      if (windows.some(w => p.x > w.x0 + 0.4 && p.x < w.x1 - 0.4 && p.y > w.y + 1.4 && p.y < w.y + 3.9 && p.z > TZ0 + 0.5)) return null;   // flying out through a window
      return 'cliff';
    }
    return null;
  };
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.1) { updaters.forEach(f => f(t)); dir.apply(t); const s = solid(camera.position); if (s) bad.push(`${t.toFixed(1)}:${s}`); }
  if (bad.length) console.error('CAMERA IN SOLID', bad.join(' '));
  console.error(`guoliang: ${windows.length} windows, ${layers.length} layers, ${cliffBox.length} boxes -> ${cliffFaces} faces`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

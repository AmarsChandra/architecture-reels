// Chesapeake Bay Bridge-Tunnel: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x runs from the Virginia Beach shore (x < WEST) to the Eastern Shore (x > EAST). Road axis along z = 0.
// Two shipping channels (CA, CB) cross the road along z. Each gets two islands and an immersed-tube tunnel.
// Under-water views are CUTAWAYS seen from outside the water: in cut mode everything at z < 0 is clipped away
// (water, islands, tubes) and the camera sits in the air at z < 0, above the water line, looking at the cut face.
import { withFollow, liveLabel, colorMesh, vcMat, beam, ship, sailboat, truck, tug, trestleSpanGeo, steelTube, dredger, pileDriver, lampPost } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const atS = (re, i, frac = 0.4) => at(re, T0(i), T0(i) + D(i) * frac);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 420; scene.fog.far = 1900;
  renderer.localClippingEnabled = true;

  // ---------------- layout ----------------
  const WEST = -1300, EAST = 1350, DECK = 8, ISL = 8, TUN = -32, R = 5.5;
  const CA = -620, CB = 560, CH = [CA, CB];
  const FLAT = 125, PORT = 230, CUT = 275, IS0 = 150, IS1 = 290, IHZ = 22;
  const nearC = x => (Math.abs(x - CA) < Math.abs(x - CB) ? CA : CB);
  const dC = x => Math.abs(x - nearC(x));
  const roadY = x => { const d = dC(x); if (d <= FLAT) return TUN; if (d <= PORT) return lerp(TUN, -2, sm((d - FLAT) / (PORT - FLAT))); if (d <= CUT) return lerp(-2, DECK, sm((d - PORT) / (CUT - PORT))); return DECK; };
  const seabedY = x => { const d = dC(x); return d < 100 ? -21 : d < 150 ? lerp(-21, -14, (d - 100) / 50) : -14; };
  const halfZ = d => { const a = (IS0 + IS1) / 2, half = (IS1 - IS0) / 2 - IHZ, e = Math.max(0, Math.abs(d - a) - half); return e >= IHZ ? 0 : Math.sqrt(IHZ * IHZ - e * e); };
  const band = x => { const d = dC(x); if (d > PORT) return null; if (d <= FLAT) return [TUN - 3, TUN + 8]; const y = roadY(x); return [y - 3.8, y + 8.8]; };
  const suspY = x => { const d = dC(x); return d < 110 ? 40 : d < 260 ? lerp(40, DECK, sm((d - 110) / 150)) : DECK; };

  // ---------------- timeline marks ----------------
  const appear = x => T0(1) + 0.1 + clamp((x - WEST) / (EAST - WEST)) * (D(1) - 0.4);
  const tSusp = T0(4) + 0.25, tFall = atS(/^fall/i, 5, 0.6) ?? T0(5) + 0.9, tGone = T0(6) + 0.1, tSink = T0(7) + 0.2;
  const tIsl = k => T0(8) + 0.25 + k * 0.32, tFinal = T0(8) + 1.9;
  const cutOn = t => inS(t, 7) || inS(t, 10, 11) || inS(t, 14) || inS(t, 17);

  // ---------------- clipping (cutaway) ----------------
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6), CLIP = [cutPlane];
  const cvc = vcMat(); cvc.clippingPlanes = CLIP;
  const cMat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.85, metalness: o.metalness ?? 0, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1, transparent: !!o.transparent, opacity: o.opacity ?? 1, clippingPlanes: CLIP });

  // ---------------- water ----------------
  const waterMat = cMat(P.water, { roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(EAST - WEST + 900, 4000), waterMat); m.rotation.x = -Math.PI / 2; m.position.set((EAST + WEST) / 2, 0, 0); m.receiveShadow = true; scene.add(m); }
  const flecks = new THREE.Group(); scene.add(flecks);
  {
    const rf = rng(321), list = [];
    for (let i = 0; i < 52000; i++) list.push([WEST - 100 + rf() * (EAST - WEST + 200), -900 + rf() * 1800, rf()]);
    const fm = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 0.06, 0.5), cMat(0xe4f5fa, { roughness: 0.5 }), list.length);
    const o = new THREE.Object3D(); list.forEach(([x, z, r], i) => { o.position.set(x, 0.06, z); o.rotation.set(0, r * 0.5 - 0.25, 0); o.scale.set(0.6 + r, 1, 1); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); });
    flecks.add(fm);
    const fd = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.05, 0.7), cMat(0x3f86ab, { roughness: 0.5 }), 30000);
    for (let i = 0; i < 30000; i++) { o.position.set(WEST - 100 + rf() * (EAST - WEST + 200), 0.05, -900 + rf() * 1800); o.rotation.set(0, rf() * 0.6 - 0.3, 0); o.scale.set(0.6 + rf(), 1, 1); o.updateMatrix(); fd.setMatrixAt(i, o.matrix); }
    flecks.add(fd);
  }
  const floorS7 = kit.plane(scene, [EAST - WEST, 1600], 0x2f5d6a, [(EAST + WEST) / 2, -19, 0]); floorS7.visible = false;
  const waterDay = new THREE.Color(P.water);

  // ---------------- land: Virginia Beach (south, x < WEST) and the Eastern Shore (north, x > EAST) ----------------
  const landMat = kit.mat(0xe2d6b8);
  const landBox = ([x0, x1, z0, z1], top, bottom, mat) => kit.box(scene, [x1 - x0, top - bottom, z1 - z0], 0, [(x0 + x1) / 2, bottom, (z0 + z1) / 2], { material: mat });
  landBox([-3200, WEST, -3000, 3000], 2, -70, landMat);
  landBox([EAST, 3200, -3000, 3000], 2, -70, landMat);
  kit.plane(scene, [1800, 6000], 0x9ccf7a, [EAST + 1000, 2.02, 0]);
  kit.city(scene, [-2200, -900, WEST - 70, 900], { seed: 21, minH: 8, maxH: 60, cell: 26, fill: 0.75 });
  { const L = [], r = rng(31); for (let i = 0; i < 26; i++) { const z = -880 + i * 68 + r() * 20; if (Math.abs(z) < 30) continue; L.push({ s: [16, 24 + r() * 40, 30], p: [WEST - 40, 2 + 12 + r() * 6, z], c: [0xf4f1ea, 0xe8d9c0, 0xd9e2e8][i % 3] }); } colorMesh(scene, L); }
  kit.city(scene, [EAST + 80, 120, 1900, 800], { seed: 23, minH: 5, maxH: 14, cell: 30, fill: 0.45 });
  kit.city(scene, [EAST + 80, -800, 1900, -120], { seed: 27, minH: 5, maxH: 14, cell: 30, fill: 0.45 });
  for (let i = 0; i < 70; i++) { const r = rng(40 + i); kit.tree(scene, [EAST + 20 + r() * 260, 2, (r() < 0.5 ? -1 : 1) * (18 + r() * 400)], 1.8 + r() * 1.5); }
  for (const [a, b] of [[-2200, WEST], [EAST, 2400]]) for (let x = a; x < b; x += 10) kit.box(scene, [10.2, 0.2, 8.4], 0x4f545a, [x + 5, 2.05, 0]);
  colorMesh(scene, [beam([WEST - 45, 2.2, 0], [WEST, DECK - 0.4, 0], 9.6, 1.0, 0xd6d8d6), beam([EAST, DECK - 0.4, 0], [EAST + 45, 2.2, 0], 9.6, 1.0, 0xd6d8d6)]);
  { const r = rng(91); for (let i = 0; i < 14; i++) { const b = sailboat(scene, 0xffffff); b.position.set(WEST + 30 + r() * 60, 0, (r() < 0.5 ? -1 : 1) * (60 + r() * 500)); b.rotation.y = r() * 3; } }

  // ---------------- trestle (naive: shore to shore) ----------------
  const SL = 20, spanG = trestleSpanGeo(SL);
  const spans = [];
  for (let x = WEST; x < EAST - 1; x += SL) {
    const m = new THREE.Mesh(spanG, cvc); m.castShadow = m.receiveShadow = true; scene.add(m);
    if (Math.round((x - WEST) / SL) % 3 === 0) { const lp = lampPost(m, -1); lp.position.set(0, 0, 4.7); }
    spans.push({ m, xm: x + SL / 2, d: dC(x + SL / 2) });
  }
  const bentGeo = (() => { const L = []; for (const z of [-3.4, 0, 3.4]) L.push({ s: [1.0, DECK + 14 - 1.4, 1.0], p: [0, (-14 + DECK - 1.4) / 2, z], c: 0xcfcac0 }); L.push({ s: [1.4, 1.3, 10.2], p: [0, DECK - 1.6, 0], c: 0xc4bfb6 }); return colorMesh(new THREE.Group(), L).geometry; })();
  const bents = [];
  for (let x = WEST + SL; x < EAST; x += SL) { const m = new THREE.Mesh(bentGeo, cvc); m.castShadow = true; scene.add(m); bents.push({ m, x, d: dC(x) }); }
  const spanOn = (d, t) => t < tSusp ? true : t < tGone ? d >= 260 : d >= IS1;

  // ---------------- suspension bridges (S4-S6) ----------------
  const susp = CH.map(c => {
    const g = new THREE.Group(); scene.add(g);
    const L = [];
    for (const s of [-1, 1]) {
      const tx = c + s * 110;
      for (const z of [-6.5, 6.5]) L.push({ s: [3, 78, 3], p: [tx, 37, z], c: 0xe0ddd5 });
      L.push({ s: [3.4, 3, 16], p: [tx, 74, 0], c: 0xd0ccc4 }, { s: [3.4, 2.4, 16], p: [tx, 37.4, 0], c: 0xd0ccc4 });
      for (let x = 110; x < 260; x += 15) { const xa = c + s * x, xb = c + s * Math.min(260, x + 15); L.push(beam([xa, suspY(xa) - 0.5, 0], [xb, suspY(xb) - 0.5, 0], 10, 1.2, 0xd9dbd8)); }
      for (let x = 125; x < 260; x += 30) { const xx = c + s * x; for (const z of [-3.4, 3.4]) L.push({ s: [1.2, suspY(xx) + 14, 1.2], p: [xx, (suspY(xx) - 14) / 2 - 0.5, z], c: 0xcfcac0 }); }
      for (const z of [-5.6, 5.6]) for (let k = 0; k < 6; k++) { const a = k / 6, b = (k + 1) / 6; const p = u => [c + s * lerp(110, 258, u), lerp(75, suspY(c + s * 258) + 1, u) - 10 * Math.sin(u * Math.PI) * 0.3, z]; L.push(beam(p(a), p(b), 0.7, 0.7, 0xe8402f)); }
    }
    colorMesh(g, L, cvc);
    const main = new THREE.Group(); main.position.set(c, 0, 0); g.add(main);
    const M = [{ s: [220, 1.6, 10], p: [0, 39.2, 0], c: 0xd9dbd8 }, { s: [220, 0.1, 8.4], p: [0, 40.05, 0], c: 0x4f545a }];
    for (const z of [-5.6, 5.6]) {
      for (let k = 0; k < 16; k++) { const f = u => [lerp(-110, 110, u), 44 + 31 * Math.pow(2 * u - 1, 2), z]; M.push(beam(f(k / 16), f((k + 1) / 16), 0.8, 0.8, 0xe8402f)); }
      for (let x = -100; x <= 100; x += 10) { const y = 44 + 31 * Math.pow(x / 110, 2); M.push({ s: [0.25, y - 40, 0.25], p: [x, (y + 40) / 2, z], c: 0xe8402f }); }
    }
    colorMesh(main, M, cvc);
    return { g, main, c };
  });
  const warnX = kit.label(scene, 'X', [0, 0, 0], 22, { color: '#ff4a2e', stroke: '#ffffff' }); warnX.visible = false;
  const warn = kit.label(scene, '!', [0, 0, 0], 16, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // ---------------- route dashes (S0) and the "dive" ghost line (S7) ----------------
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xffd94a, emissive: 0xffc21a, emissiveIntensity: 1.4, fog: false });
  const route = new THREE.InstancedMesh(new THREE.BoxGeometry(9, 0.5, 2.2), dashMat, Math.ceil((EAST - WEST) / 22)); scene.add(route);
  const ghost = new THREE.Group(); scene.add(ghost);
  for (let x = CB - IS1; x <= CB + IS1; x += 7) { const y = roadY(x) + 1, y2 = roadY(x + 4) + 1; const m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 7), dashMat); m.position.set(x + 2, (y + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y, 4); ghost.add(m); }
  ghost.visible = false;

  // ---------------- islands (normal + cut versions) ----------------
  const FILL = [[-1e9, -48, 0x6b5844], [-48, -30, 0x8a7154], [-30, 1e9, 0xb39770]];
  const ROCK = [[-1e9, ISL - 1, 0xb8ad94], [ISL - 1, 1e9, 0xd9cfb4]];
  function col(list, x0, x1, y0, y1, z0, z1, holes = [], layers = FILL) {
    let segs = [[y0, y1]];
    for (const h of holes) if (h) segs = segs.flatMap(([a, b]) => (h[1] <= a || h[0] >= b) ? [[a, b]] : [[a, Math.min(b, h[0])], [Math.max(a, h[1]), b]].filter(([p, q]) => q - p > 0.05));
    for (const [a, b] of segs) for (const [l0, l1, c] of layers) { const p = Math.max(a, l0), q = Math.min(b, l1); if (q - p > 0.05) list.push({ s: [x1 - x0, q - p, z1 - z0], p: [(x0 + x1) / 2, (p + q) / 2, (z0 + z1) / 2], c }); }
  }
  const CW = 2.5;
  const islands = [];
  CH.forEach(c => [-1, 1].forEach(s => {
    const cx = c + s * (IS0 + IS1) / 2, normal = [], cut = [], deco = [];
    for (let d = IS0; d < IS1; d += CW) {
      const hz = halfZ(d + CW / 2); if (hz < 0.6) continue;
      const x0 = c + s * d, x1 = c + s * (d + CW), xa = Math.min(x0, x1), xb = Math.max(x0, x1), xm = (xa + xb) / 2, sb = seabedY(xm) - 1, dm = d + CW / 2;
      const slot = dm > PORT && dm <= CUT, ry = roadY(xm);
      if (slot) {
        col(normal, xa, xb, sb, ISL, -hz, -5, [], ROCK); col(normal, xa, xb, sb, ISL, 5, hz, [], ROCK); col(normal, xa, xb, sb, ry - 0.6, -5, 5, [], ROCK);
        normal.push({ s: [CW, 0.1, 9.4], p: [xm, ry - 0.55, 0], c: 0x4f545a });
        for (const z of [-5.3, 5.3]) deco.push({ s: [CW, 1.0, 0.5], p: [xm, ISL + 0.5, z], c: 0xeeeeea });
        col(cut, xa, xb, sb, ISL, 5, hz, [], ROCK); col(cut, xa, xb, sb, ry - 0.6, 0, 5, [], ROCK);
        cut.push({ s: [CW, 0.1, 5], p: [xm, ry - 0.55, 2.5], c: 0x4f545a });
      } else if (dm > CUT) {
        col(normal, xa, xb, sb, ISL, -hz, hz, [], ROCK); col(cut, xa, xb, sb, ISL, 0, hz, [], ROCK);
        normal.push({ s: [CW, 0.1, 9.4], p: [xm, ISL + 0.02, 0], c: 0x4f545a }); cut.push({ s: [CW, 0.1, 4.7], p: [xm, ISL + 0.02, 2.35], c: 0x4f545a });
      } else {
        col(normal, xa, xb, sb, ISL, -hz, hz, [], ROCK); col(cut, xa, xb, sb, ISL, 0, Math.min(8, hz), [band(xm)], ROCK); if (hz > 8) col(cut, xa, xb, sb, ISL, 8, hz, [], ROCK);
        if (hz > 3) { normal.push({ s: [CW, 0.25, hz * 2 - 5], p: [xm, ISL + 0.1, 0], c: 0x9ec476 }); cut.push({ s: [CW, 0.25, hz - 2.5], p: [xm, ISL + 0.1, (hz - 2.5) / 2], c: 0x9ec476 }); }
      }
    }
    // portal headwall facing the open cut, vent/control building beside the road, lamp posts
    const px = c + s * PORT;
    deco.push({ s: [3, 6, 16], p: [px - s * 1.5, 5, 0], c: 0xd6d2c8 }, { s: [0.3, 5.6, 8.6], p: [px + s * 0.05, 0.8, 0], c: 0x14171b });
    const bx = c + s * 190;
    deco.push({ s: [44, 9, 13], p: [bx, ISL + 4.5, 13], c: 0xe9e5dc }, { s: [44.2, 1.6, 13.2], p: [bx, ISL + 6.8, 13], c: 0x5f86a8 }, { s: [12, 5, 8], p: [bx + s * 8, ISL + 11.5, 13], c: 0xd0ccc4 });
    for (let k = -2; k <= 2; k++) deco.push({ s: [3.4, 0.4, 13.4], p: [bx + k * 8, ISL + 9.2, 13], c: 0x9a958c });
    const g = new THREE.Group(); scene.add(g);
    const gN = new THREE.Group(), gC = new THREE.Group(); g.add(gN, gC);
    colorMesh(gN, normal); colorMesh(gC, cut); colorMesh(g, deco, cvc);
    // armour stone around the rim (normal view only)
    const rr = rng(11 + islands.length), rocks = [];
    for (let i = 0; i < 260; i++) {
      const d = IS0 + rr() * (IS1 - IS0), hz = halfZ(d); if (hz < 1) continue;
      const side = rr() < 0.5 ? -1 : 1; rocks.push({ s: [1.6 + rr() * 2, 1 + rr() * 1.6, 1.6 + rr() * 2], p: [c + s * d, 0.6 + rr() * 2.5, side * (hz + 0.6)], c: [0x8f8a80, 0xa39d92, 0x6f6b64][i % 3], ry: rr() * 3 });
    }
    for (let i = 0; i < 24; i++) { const e = (i / 24) * Math.PI - Math.PI / 2, ex = s > 0 ? IS1 - IHZ : IS0 + IHZ; for (const end of [-1, 1]) { const d = (end > 0 ? IS1 - IHZ : IS0 + IHZ) + end * Math.cos(e) * (IHZ + 0.6); rocks.push({ s: [2, 1.6, 2], p: [c + s * d, 1.2, Math.sin(e) * (IHZ + 0.6)], c: 0x8f8a80, ry: i }); } void ex; }
    colorMesh(gN, rocks);
    gC.visible = false;
    islands.push({ g, gN, gC, cx, c, s, k: islands.length });
  }));
  // order of rising: channel B pair first (camera is there), then channel A
  const islOrder = [2, 3, 0, 1];

  // ---------------- cutaway ground (seabed section, cut mode only) ----------------
  const CUTG = new THREE.Group(); scene.add(CUTG); CUTG.visible = false;
  let wfIsl = null;
  const ZB = 500;
  {
    const L = [], WF = [], WFI = [];
    for (let x = WEST; x < EAST; x += CW) {
      const xm = x + CW / 2, d = dC(xm), sb = seabedY(xm), bnd = band(xm), isB = nearC(xm) === CB;
      if (d < FLAT && isB) { col(L, x, x + CW, -70, -37, 0, ZB); col(L, x, x + CW, -37, sb, 14, ZB); }
      else if (bnd) { col(L, x, x + CW, -70, sb, 0, 8, [bnd]); col(L, x, x + CW, -70, sb, 8, ZB); }
      else col(L, x, x + CW, -70, sb, 0, ZB);
      const islandHere = d >= IS0 && d < IS1 && halfZ(d) > 0.6;
      if (!islandHere && !(d < FLAT && isB)) WF.push({ s: [CW, -sb, 0.06], p: [xm, sb / 2, -0.05], c: 0x62b6e2 });
      if (islandHere) WFI.push({ s: [CW, -sb, 0.06], p: [xm, sb / 2, -0.05], c: 0x62b6e2 });
      if (d < FLAT && isB) WF.push({ s: [CW, -sb - 0.02, 0.06], p: [xm, sb / 2 - 0.01, -0.05], c: 0x62b6e2 });
    }
    // speckles on the cut face
    const rs = rng(808);
    for (let i = 0; i < 2600; i++) {
      const x = WEST + rs() * (EAST - WEST), d = dC(x), isB = nearC(x) === CB, top = (d < FLAT && isB) ? -38 : seabedY(x) - 0.8, y = -68 + rs() * (top + 68);
      const b = band(x); if (b && y > b[0] - 1.2 && y < b[1] + 1.2) continue;
      const sz = 0.5 + rs() * 1.6; L.push({ s: [sz, sz * 0.7, 0.2], p: [x, y, -0.1], c: [0x5d4a38, 0xd9d2c0, 0x7a6a58, 0xc4a87a][i % 4] });
    }
    for (let k = 0; k < 2; k++) for (let x = WEST; x < EAST; x += 4) { const y = k ? -48 : -30; const b = band(x); if (b && y > b[0] - 1 && y < b[1] + 1) continue; if (y > seabedY(x)) continue; L.push({ s: [4, 0.35, 0.1], p: [x + 2, y, -0.08], c: 0x4e3e30 }); }
    colorMesh(CUTG, L);
    const wf = colorMesh(CUTG, WF, vcMat({ transparent: true, opacity: 0.62 })); wf.material.depthWrite = false; wf.castShadow = wf.receiveShadow = false; wf.renderOrder = 2;
    wfIsl = colorMesh(CUTG, WFI, wf.material); wfIsl.castShadow = wfIsl.receiveShadow = false; wfIsl.renderOrder = 2;
  }
  // tunnel approach sections (both channels) and channel A's finished immersed tunnel
  const shellMat = cMat(0x8e959c, { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.6 });
  const innerMat = cMat(0xe8e2d2, { side: THREE.DoubleSide, emissive: 0x3a3630, ei: 0.5 });
  const lampMat = cMat(0xffe2a0, { emissive: 0xffc860, ei: 1.3 });
  const capMat = cMat(0x5f666e, { side: THREE.DoubleSide });
  const TUNG = new THREE.Group(); scene.add(TUNG); TUNG.visible = false;
  CH.forEach(c => [-1, 1].forEach(s => {
    for (let d = FLAT; d < PORT; d += 7) {
      const xa = c + s * d, xb = c + s * Math.min(PORT + 1, d + 7.4), ya = roadY(xa) + 2.5, yb = roadY(xb) + 2.5;
      const len = Math.hypot(xb - xa, yb - ya), seg = new THREE.Group(); TUNG.add(seg);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, len, 26, 1, true), innerMat); sh.rotation.z = Math.PI / 2; seg.add(sh);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(len, 0.6, 2 * R - 1.2), cMat(0x55595f)); fl.position.y = -2.8; seg.add(fl);
      const lp = new THREE.Mesh(new THREE.BoxGeometry(2, 0.25, 0.7), lampMat); lp.position.set(0, R - 1, 2.2); seg.add(lp);
      seg.position.set((xa + xb) / 2, (ya + yb) / 2, 0); seg.rotation.z = Math.atan2(yb - ya, xb - xa);
    }
  }));
  { const tA = steelTube(TUNG, { L: 2 * FLAT, R, shellMat, innerMat, lampMat, capMat }); tA.position.set(CA, TUN + 2.5, 0); tA.userData.caps.forEach(m => (m.visible = false)); }
  // channel B: dredge soil, three immersed tubes, bedding, backfill (animated)
  const NSEG = 25, SEGW = 2 * FLAT / NSEG;
  const dredgeSegs = [], fillSegs = [], wDeep = [], wShallow = [];
  const wMat = vcMat({ transparent: true, opacity: 0.62 }); wMat.depthWrite = false;
  for (let k = 0; k < NSEG; k++) {
    const x0 = CB - FLAT + k * SEGW, x1 = x0 + SEGW, A = [], B = [], C1 = [], C2 = [];
    for (let x = x0; x < x1 - 0.01; x += CW) { const xe = Math.min(x1, x + CW), sb = seabedY((x + xe) / 2); col(A, x, xe, -37, sb, 0, 14); col(B, x, xe, -24, sb, 0, 14); col(B, x, xe, -35, -24, 5.7, 14); col(B, x, xe, -37, -35, 0, 14, [], [[-1e9, 1e9, 0x9a958c]]);
      C1.push({ s: [xe - x, sb + 37, 0.06], p: [(x + xe) / 2, (sb - 37) / 2, -0.05], c: 0x62b6e2 }); C2.push({ s: [xe - x, sb + 24, 0.06], p: [(x + xe) / 2, (sb - 24) / 2, -0.05], c: 0x62b6e2 }); }
    dredgeSegs.push(colorMesh(CUTG, A)); fillSegs.push(colorMesh(CUTG, B));
    const a = colorMesh(CUTG, C1, wMat), b = colorMesh(CUTG, C2, wMat); a.renderOrder = b.renderOrder = 2; wDeep.push(a); wShallow.push(b);
  }
  const TL = 2 * FLAT / 3, tubesB = [0, 1, 2].map(i => { const tb = steelTube(scene, { L: TL - 0.4, R, shellMat, innerMat, lampMat, capMat }); return { tb, xf: CB - FLAT + TL * (i + 0.5) }; });
  const bedding = [0, 1, 2].map(i => { const L = []; col(L, CB - FLAT + TL * i, CB - FLAT + TL * (i + 1), -37, -35, 0, 14, [], [[-1e9, 1e9, 0x9a958c]]); return colorMesh(CUTG, L); });
  const tD = k => T0(11) + 0.25 + (k / NSEG) * (D(11) - 0.55);                 // segment k dredged
  const dredgeX = t => lerp(CB - FLAT - 10, CB + FLAT + 4, clamp((t - T0(11) - 0.25) / (D(11) - 0.55)));
  const tLower0 = T0(14) + 0.15, tLower1 = T0(14) + D(14) * 0.42, tJoin = tLower1 + 0.45;
  const tFill = k => T0(14) + D(14) * 0.6 + (k / NSEG) * D(14) * 0.33;
  const tubeY = (i, t) => i < 2 ? TUN + 2.5 : t < tLower0 ? -3.5 : lerp(-3.5, TUN + 2.5, prog(t, tLower0, tLower1 - tLower0, ease.inOut));
  const tubeX = (i, t) => i < 2 ? tubesB[i].xf : tubesB[i].xf + 4 * (1 - prog(t, tLower1 + 0.05, 0.4, ease.out));
  // the dredger and two lay barges
  const dredge = dredger(scene); dredge.visible = false;
  const grab = kit.box(scene, [3, 2.4, 3], 0x3a3f47, [0, 0, 0], { center: true }); grab.visible = false;
  const grabCable = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.15, 0x222222); grabCable.visible = false;
  const lay = [0, 1].map(() => { const g = dredger(scene); g.visible = false; return g; });
  const layCables = [0, 1, 2, 3].map(() => { const r = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.18, 0x222222); r.visible = false; return r; });
  const setRod = (r, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dd = B.clone().sub(A); r.position.copy(A); r.scale.set(1, Math.max(0.01, dd.length()), 1); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()); };
  // bubbles and fish behind the cut face
  const bubMat = new THREE.MeshStandardMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.8 });
  const bubbles = []; { const rb = rng(14); for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), bubMat); CUTG.add(m); bubbles.push({ m, x: CB - 260 + rb() * 520, z: 2 + rb() * 10, ph: rb(), sp: 0.25 + rb() * 0.3 }); } }
  const fish = []; { const rf2 = rng(15); for (let i = 0; i < 60; i++) { const g = new THREE.Group(); colorMesh(g, [{ s: [1.8, 0.8, 0.4], p: [0, 0, 0], c: [0xf2c14e, 0xe8e4da, 0x9fb7c4][i % 3] }, { s: [0.6, 0.8, 0.2], p: [-1.1, 0, 0], c: 0x9fb7c4, rz: 0.6 }]); g.scale.setScalar(2.2); CUTG.add(g); fish.push({ g, x0: CB - 300 + rf2() * 600, y: -4 - rf2() * 15, z: 3 + rf2() * 25, v: (rf2() < 0.5 ? -1 : 1) * (3 + rf2() * 4) }); } }

  // ---------------- props: towed tube (S12-13), Gus's tube (S15), pile driving (S16) ----------------
  const TOWZ = -215, towX = t => -120 + 5 * (t - T0(12));
  const towTube = steelTube(scene, { L: TL - 0.4, R, shellMat, innerMat, lampMat, capMat }); towTube.visible = false;
  const towTugs = [0, 1, 2].map(i => { const g = tug(scene, [0xe86a5c, 0xf2b632, 0x4f8fd6][i]); g.visible = false; return g; });
  const towSails = [0, 1, 2, 3, 4].map(i => { const b = sailboat(scene, [0xffffff, 0xe86a5c, 0x4f8fd6][i % 3]); b.visible = false; return b; });
  const towLines = [0, 1].map(() => { const r = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.12, 0x333333); r.visible = false; return r; });
  const dimL = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.22, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.8 }); dimL.visible = false;
  const dimD = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.35, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.8 }); dimD.visible = false;
  const GX = CB + 70, gagTube = steelTube(scene, { L: TL - 0.4, R, shellMat, innerMat, lampMat, capMat }); gagTube.visible = false;
  const gagBarges = [0, 1].map(() => { const g = dredger(scene); g.visible = false; return g; });
  const tSank0 = T0(15) + D(15) * 0.45, gagY = t => lerp(-3.4, -16, prog(t, tSank0, 1.4, ease.in));
  const PX0 = -40, PZ = -18;
  const PD = new THREE.Group(); scene.add(PD); PD.visible = false;
  const driver = pileDriver(PD); driver.position.set(PX0, 0, PZ - 13.2); driver.rotation.y = -Math.PI / 2;
  const newPiles = []; for (let k = 0; k < 6; k++) { const m = kit.box(PD, [1.1, 30, 1.1], 0xcfcac0, [PX0 + k * 10, 0, PZ], {}); newPiles.push(m); }
  const hopper = new THREE.Group(); PD.add(hopper);
  colorMesh(hopper, [{ s: [4, 3, 4], p: [0, 0, 0], c: 0xf2b632 }, { s: [1.2, 2, 1.2], p: [0, -2.2, 0], c: 0x3a3f47 }, { s: [0.4, 14, 0.4], p: [-2, 7, -2], c: 0x3a3f47 }]);
  hopper.position.set(PX0 + 20, 22, PZ);
  const sand = []; { const sMat = kit.mat(0xe4c88a); for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), sMat); PD.add(m); sand.push({ m, ph: i / 40, dx: (i % 5 - 2) * 0.12, dz: ((i * 3) % 5 - 2) * 0.12 }); } }
  const hitP = 0.55, pileTop = (k, t) => { if (k === 0) { const n = Math.floor(Math.max(0, t - T0(16)) / hitP); return 17 - Math.min(9, n * 0.9) - 0.9 * prog(((t - T0(16)) % hitP) / hitP, 0, 0.15); } return 8 + (k % 2) * 1.5; };

  // ---------------- ships ----------------
  const ambient = [];
  [[-260, 6, -900, 80], [-330, -5, 300, 66], [300, -6, 100, 70], [380, 5, -600, 58], [-480, 6, 0, 64], [520, -5, -300, 52]].forEach(([z, v, x0, L], i) => {
    const s = ship(scene, { L, W: L / 5.6, seed: 3 + i * 7, hull: [0x2f3a4a, 0x2a5d8f, 0x3d3d3d, 0x7a2f2f][i % 4] }); ambient.push({ s, z, v, x0 });
  });
  const lanes = [[CB - 55, 8, -420, 72, 0x24324a], [CB + 70, -7, 360, 64, 0x7a2f2f], [CA - 40, 7, -100, 60, 0x2a5d8f], [CA + 55, -6, 220, 66, 0x3d3d3d], [CB - 20, -8, -150, 56, 0x2f3a4a]].map(([x, v, z0, L, hull], i) => ({ s: ship(scene, { L, W: L / 5.6, seed: 50 + i * 5, hull, stack: 4 }), x, v, z0, L }));
  const HX = CB + 15;
  const hero = ship(scene, { L: 84, W: 15, seed: 5, stack: 4, hull: 0x24324a }); hero.rotation.y = -Math.PI / 2;
  const queue = [0, 1, 2].map(i => { const s = ship(scene, { L: 64 + i * 6, W: 12, seed: 60 + i * 3, stack: 3, hull: [0x7a2f2f, 0x2a5d8f, 0x3d3d3d][i] }); s.rotation.y = -Math.PI / 2; return s; });
  const TSTOP = T0(2) + 0.45, tGo = tSusp + 1.3;
  const heroZ = t => t < TSTOP ? -58 - 16 * (TSTOP - t) : t < tGo ? -58 + Math.sin(clamp((t - TSTOP) / 0.6) * Math.PI) * -1.2 : -58 + 18 * (t - tGo) + 2 * (t - tGo) ** 2;
  const qStop = i => -150 - i * 85, tQgo = tSink + 0.6;
  const qZ = (i, t) => { const start = qStop(i) - 200, z = Math.min(qStop(i) + (t > tGo && t < tFall ? 30 * (t - tGo) : t >= tFall ? 30 * (tFall - tGo) : 0), start + 34 * Math.max(0, t - T0(2) + 1.5)); return Math.min(z, -48 - 60 * i - 34) + (t > tQgo ? 16 * (t - tQgo) + 2 * (t - tQgo) ** 2 : 0); };
  const hook = ship(scene, { L: 86, W: 15, seed: 9, stack: 4, hull: 0x2a5d8f }); hook.rotation.y = -Math.PI / 2;
  const hookZ = t => -330 + 10 * t;
  // cutaway ships: always behind the cut plane (z > L/2 + 4), visible only in cut mode
  const cutShips = [0, 1].map(i => { const s = ship(scene, { L: 76 - i * 10, W: 13, seed: 70 + i * 4, stack: 4, hull: [0x24324a, 0x7a2f2f][i] }); s.visible = false; return s; });
  const tugsAmb = [0, 1, 2].map(i => { const g = tug(scene, [0xe86a5c, 0x4f8fd6, 0xf2c14e][i]); return g; });

  // ---------------- traffic ----------------
  const cars = [], rC = rng(8);
  for (let i = 0; i < 90; i++) { const lane = i % 2; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]), lane, dir: lane ? -1 : 1, x0: WEST - 150 + rC() * (EAST - WEST + 300), v: 22 + rC() * 8 }); }
  const trucks = [0, 1, 2, 3, 4, 5].map(i => ({ c: truck(scene, [0xf2c14e, 0x4f8fd6, 0xe86a5c][i % 3]), lane: i % 2, dir: i % 2 ? -1 : 1, x0: WEST + i * 470, v: 18, truck: true }));
  const heroCar = kit.car(scene, [0, 0, 0], 0xe86a5c); heroCar.visible = false;
  const finCars = []; for (let i = 0; i < 22; i++) finCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(i * 5) % P.cars.length]), lane: i % 2, ph: i / 22, v: 26 + (i % 4) * 2 });
  const tunCars = []; for (let i = 0; i < 26; i++) tunCars.push({ c: i % 7 === 3 ? truck(scene, [0xf2c14e, 0x4f8fd6][i % 2]) : kit.car(scene, [0, 0, 0], P.cars[(i * 3) % P.cars.length]), lane: i % 2, ph: i / 26, v: 24 + (i % 5) });
  const hcX = t => lerp(CB + 400, CB + 200, clamp((t - T0(9)) / D(9)));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const boatB = kit.bubble(scene, 'My boat!', [0, 0, 0], 2.0); boatB.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); nextB.visible = false;
  const LPX = CB + 352, finalLamp = lampPost(scene, -1); finalLamp.position.set(LPX, DECK, 4.7);
  const PT = [LPX, DECK + 9.15, 4.7 - 1.0];

  // ---------------- HUD labels (placed relative to the camera, kept out of the caption band) ----------------
  const hudL = (text, h, o = {}) => { const s = kit.label(scene, text, [0, 0, 0], h, o); s.visible = false; return s; };
  const l176 = hudL('17.6 MILES', 1.6), lIsl = hudL('4 ISLANDS', 1.6), lAcre = hudL('≈ 5 ACRES EACH', 1.3), l30 = hudL('30 FT HIGH', 1.3);
  const l300 = hudL('300 FT LONG', 1.5), l37 = hudL('37 FT WIDE', 1.5), l10 = hudL('10 FT OF FILL', 1.5), lTex = hudL('BUILT IN TEXAS', 1.3);
  const lPiles = liveLabel(scene, [0, 0, 0], 1.7, { maxChars: 12 }); lPiles.visible = false;
  const lSand = hudL('SAND-FILLED', 1.4, { color: '#ffe2a0' }), l64 = hudL('OPENED 1964', 1.6), lNavy = hudL('CHANNEL BLOCKED', 1.4, { color: '#ffb0a0' });
  const title1 = hudL('CHESAPEAKE BAY', 1.5), title2 = hudL('BRIDGE-TUNNEL', 1.9), sub = hudL('Virginia, USA · 1964', 1.15);
  const HUD_D = 20;
  const camBasis = () => { const f = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(); camera.getWorldDirection(f); r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1); return { f, r, u }; };
  const hud = (o, ny, nx = 0) => {
    const { f, r, u } = camBasis(), half = HUD_D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    o.position.copy(camera.position).addScaledVector(f, HUD_D).addScaledVector(u, ny * half).addScaledVector(r, nx * half);
  };

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const sentenceAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (t >= T0(k)) i = k; return i; };
  const focus = [[CB + 40, -260], [0, 0], [HX, -60], [HX, -100], [CB, 0], [CB, -40], [CB + 300, 0], [CB, 0], [CB - 220, 0], [CB + 260, 0], [CB, 40], [CB, 40], [-60, TOWZ], [-60, TOWZ], [CB + 60, 30], [GX, 0], [PX0, PZ], [CB + 170, 30], [CB + 220, 0], [LPX, 0]];
  const dayHor = new THREE.Color(style.PALETTE.skyHorizon), goldHor = new THREE.Color('#ffe2b8');
  let dir;
  const t176 = atS(/^17/, 0, 0.9) ?? T0(0) + 2.2;
  const t4 = atS(/^four/i, 8, 0.5) ?? T0(8) + 0.6, tAcre = atS(/^five|^5/i, 8, 0.8) ?? T0(8) + 2.2, t30 = atS(/^30/, 8, 1.0) ?? T0(8) + 3.6;
  const t300 = atS(/^300/, 13, 0.7) ?? T0(13) + 2.4, t37 = atS(/^37/, 13, 0.9) ?? T0(13) + 3.6, tTex = atS(/^texas/i, 13, 1.0) ?? T0(13) + 5.2;
  const t10 = atS(/^10$|^ten/i, 14, 1.0) ?? T0(14) + 5.0;
  const t2600 = atS(/^2$|^2,6|^two/i, 16, 0.8) ?? T0(16) + 2.6, tSand = atS(/^sand/i, 16, 1.0) ?? T0(16) + 5.2;
  const t64 = atS(/^1964/, 17, 0.8) ?? T0(17) + 1.0;
  const tPass = T0(15) + D(15) * 0.55;

  // ---------------- timeline ----------------
  on(t => {
    const si = sentenceAt(t), [fx, fz] = focus[si];
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120, sun.position.y, fz + 140);
    const gk = prog(t, T0(18) - 0.2, 1.4);
    setGolden(gk);
    scene.fog.color.copy(dayHor).lerp(goldHor, gk);
    const cut = cutOn(t);
    cutPlane.constant = cut ? 0 : 1e6;
    const s7 = inS(t, 7);
    CUTG.visible = cut; TUNG.visible = cut && !s7; wfIsl.visible = t < T0(8);
    ghost.visible = s7 && t > T0(7) + 0.3;
    if (s7) { const n = ghost.children.length; ghost.children.forEach((m, i) => (m.visible = n - 1 - i < (t - T0(7) - 0.3) * 48)); }
    flecks.position.set(Math.sin(t * 0.5) * 3, 0, Math.cos(t * 0.4) * 2);

    // ---- route dashes (S0)
    route.visible = t < T0(1);
    if (route.visible) { const o = new THREE.Object3D(), k = prog(t, t176 - 0.3, 1.6, ease.out); for (let i = 0; i < route.count; i++) { const x = WEST + 11 + i * 22, on2 = (x - WEST) / (EAST - WEST) < k; o.position.set(x, 0.3, 0); o.scale.setScalar(on2 ? 1 : 0.001); o.updateMatrix(); route.setMatrixAt(i, o.matrix); } route.instanceMatrix.needsUpdate = true; }

    // ---- trestle + bents
    spans.forEach(sp => {
      const a = appear(sp.xm);
      if (t < a) { sp.m.visible = false; return; }
      let y = DECK + 14 * (1 - prog(t, a, 0.4, ease.out)), rz = 0, v = spanOn(sp.d, t);
      if (!v && sp.d >= 260 && sp.d < IS1 && t < tSink + 1) { const k = prog(t, tSink, 0.8, ease.in); y = DECK - 30 * k; rz = 0.1 * k * (Math.round(sp.xm / SL) % 2 ? 1 : -1); v = k < 0.99; }
      sp.m.visible = v; sp.m.position.set(sp.xm, y, 0); sp.m.rotation.z = rz;
    });
    bents.forEach(b => { const a = appear(b.x) - 0.12; const k = t < a ? 0 : prog(t, a, 0.35, ease.out); b.m.visible = k > 0.01 && (spanOn(b.d, t) || (b.d >= 260 && b.d < IS1 && t < tSink + 0.3)); b.m.position.set(b.x, -(DECK + 14) * (1 - k), 0); });

    // ---- suspension bridges
    susp.forEach((sb, i) => {
      const up = prog(t, tSusp + i * 0.15, 0.9, ease.out), down = prog(t, tGone, 0.8, ease.in);
      sb.g.visible = t >= tSusp && down < 0.999; sb.g.position.y = -85 * (1 - up) - 90 * down;
      if (sb.c === CB) { const f = prog(t, tFall, 0.9, ease.in); sb.main.position.y = -46 * f; sb.main.rotation.z = 0.16 * f; sb.main.rotation.x = 0.05 * f; }
    });
    showPop(warnX, t, tFall + 0.7, T0(6)); warnX.position.set(CB, 8, -20);

    // ---- hero ship + queue (S2-S7)
    hero.position.set(HX, 0, heroZ(t)); hero.visible = t >= T0(2) - 0.3 && t < T0(8);
    hero.rotation.z = t > TSTOP && t < TSTOP + 0.8 ? Math.sin((t - TSTOP) * 18) * 0.012 * (1 - (t - TSTOP) / 0.8) : 0;
    queue.forEach((s, i) => { s.visible = t >= T0(2) - 0.5 && t < T0(8); s.position.set(HX + [-55, 45, -5][i], 0, qZ(i, t)); });
    showPop(warn, t, T0(3) + D(3) * 0.45, T0(4)); warn.position.set(HX, 42, heroZ(t) + 14);

    // ---- islands
    islands.forEach(isl => {
      const ord = islOrder.indexOf(isl.k), k = prog(t, tIsl(ord), 0.9, ease.out);
      isl.g.visible = t >= tIsl(ord); isl.g.position.y = lerp(-34, 0, k);
      isl.gN.visible = !cut; isl.gC.visible = cut;
    });

    // ---- cutaway: dredging, tubes, fill (channel B)
    if (cut) {
      dredgeSegs.forEach((m, k) => (m.visible = t < tD(k)));
      const placed = i => (inS(t, 14) && (i < 2 || t >= tLower1)) || t >= T0(15);
      fillSegs.forEach((m, k) => (m.visible = t >= tFill(k)));
      wDeep.forEach((m, k) => { const ti = Math.min(2, Math.floor(k / NSEG * 3)); m.visible = t >= tD(k) && !(inS(t, 14) && (ti < 2 || t >= tLower0)) && t < T0(15); });
      wShallow.forEach((m, k) => { const ti = Math.min(2, Math.floor(k / NSEG * 3)); m.visible = inS(t, 14) && placed(ti) && t < tFill(k); });
      bedding.forEach((m, i) => (m.visible = inS(t, 14) || t >= T0(15)));
      bubbles.forEach(b => { const k = (t * b.sp + b.ph) % 1; b.m.position.set(b.x + Math.sin(t * 2 + b.ph * 9) * 0.6, lerp(-20, -0.6, k), b.z); b.m.scale.setScalar(0.6 + k * 0.6); });
      fish.forEach(f => { f.g.position.set(wrap(f.x0 + f.v * t, CB - 320, CB + 320), f.y + Math.sin(t * 2 + f.x0) * 0.5, Math.min(f.z, 9)); f.g.rotation.y = f.v > 0 ? 0 : Math.PI; });
    }
    tubesB.forEach((o, i) => { o.tb.visible = cut && (inS(t, 14) || t >= T0(15)); o.tb.position.set(tubeX(i, t), tubeY(i, t), 0); o.tb.userData.caps.forEach(m => (m.visible = i === 2 && t < tJoin)); });
    // dredger (S10-S11)
    const dOn = cut && inS(t, 10, 11);
    dredge.visible = grab.visible = grabCable.visible = dOn;
    if (dOn) {
      const dx = inS(t, 10) ? lerp(CB - FLAT - 70, CB - FLAT - 10, prog(t, T0(10), D(10), ease.out)) : dredgeX(t);
      dredge.position.set(dx - 4, 0, 24);
      const tip = [dx, 24, 24 - 14 * 1 + 0], cyc = inS(t, 11) ? 0.5 - 0.5 * Math.cos((t - T0(11)) * Math.PI * 2 * 1.3) : 0;
      const gy = lerp(18, -35, cyc); grab.position.set(dx, gy, 9); setRod(grabCable, [dx, 24, 9.5], [dx, gy + 1.2, 9]); void tip;
    }
    // lay barges (S14)
    const lOn = cut && inS(t, 14);
    lay.forEach((g, i) => { g.visible = lOn; g.position.set(tubesB[2].xf + (i ? 34 : -34) + 4, 0, 25); });
    layCables.forEach((r, i) => { r.visible = lOn && t < tJoin + 0.6; const x = tubeX(2, t) + [-30, -26, 30, 34][i], ty = tubeY(2, t) + R; setRod(r, [x, 25, 11], [x, ty, 1.5]); });
    // cut ships, behind the plane
    cutShips.forEach((s, i) => {
      s.visible = cut;
      if (!cut) return;
      const a = inS(t, 7) ? T0(7) : inS(t, 10, 11) ? T0(10) : inS(t, 14) ? T0(14) : T0(17), b = inS(t, 7) ? T1(7) : inS(t, 10, 11) ? T1(11) : inS(t, 14) ? T1(14) : T1(17), u = clamp((t - a) / (b - a));
      const xs = inS(t, 17) ? [CB + 112, CB + 70] : inS(t, 14) ? [CB + 95, CB + 40] : inS(t, 7) ? [CB + 60, CB - 30] : [CB - 40, CB + 30];
      if (i === 0) { s.position.set(xs[0], 0, lerp(330, 62, u)); s.rotation.y = Math.PI / 2; }
      else { s.position.set(xs[1], 0, lerp(70, 320, u)); s.rotation.y = -Math.PI / 2; }
    });

    // ---- ambient ships / channel ships
    ambient.forEach(a => { const x = wrap(a.x0 + a.v * t, WEST + 60, EAST - 60); a.s.position.set(x, 0, a.z); a.s.rotation.y = a.v > 0 ? 0 : Math.PI; a.s.visible = !cut; });
    lanes.forEach(c => { const z = wrap(c.z0 + c.v * t, -620, 620); c.s.position.set(c.x, 0, z); c.s.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; c.s.visible = !cut && t >= tSink + 0.5 && !inS(t, 15) || (t < T0(1) && Math.abs(c.x - CB) > 60); });
    hook.position.set(CB + 45, 0, hookZ(t)); hook.visible = t < T0(1);
    tugsAmb.forEach((g, i) => { const x = wrap(-900 + i * 700 + 7 * t, WEST + 50, EAST - 50); g.position.set(x, 0, [-120, 150, -330][i]); g.visible = !cut; });

    // ---- traffic
    const allV = [...cars, ...trucks];
    allV.forEach(o => {
      const x = wrap(o.x0 + o.dir * o.v * t, WEST - 160, EAST + 160), d = dC(x);
      let y = DECK, vv = t >= T0(1), sl = 0;
      if (x < WEST - 45 || x > EAST + 45) y = 2.2;
      else if (x < WEST) y = lerp(2.2, DECK, (x - WEST + 45) / 45);
      else if (x > EAST) y = lerp(DECK, 2.2, (x - EAST) / 45);
      else if (t < tSusp) vv = vv && t > appear(x) + 0.35;
      else if (t < tGone) { if (d < 260) { y = suspY(x); vv = vv && t < tSusp + 0.9 ? false : vv; if (nearC(x) === CB && t >= tFall) vv = false; } }
      else if (t < tFinal) vv = vv && d >= IS1;
      else { y = roadY(x); sl = (roadY(x + 1) - roadY(x - 1)) / 2; }
      if (cut && !inS(t, 17) && Math.abs(x - CB) < PORT + 4) vv = false;
      o.c.visible = vv; if (!vv) return;
      const zl = cut ? (o.lane ? 3.4 : 1.2) : (o.lane ? 1.9 : -1.9);
      o.c.position.set(x, y, zl); o.c.rotation.set(0, o.dir > 0 ? 0 : Math.PI, Math.atan(sl * o.dir));
    });
    tunCars.forEach(o => { const on2 = inS(t, 17, 18); o.c.visible = on2; if (!on2) return; const span = 2 * (IS1 + 20), x = CB - IS1 - 20 + wrap(o.ph * span + (o.lane ? -1 : 1) * o.v * t, 0, span), sl = (roadY(x + 1) - roadY(x - 1)) / 2, dr = o.lane ? -1 : 1; o.c.position.set(x, roadY(x), cut ? (o.lane ? 3.4 : 1.2) : (o.lane ? 1.9 : -1.9)); o.c.rotation.set(0, dr > 0 ? 0 : Math.PI, Math.atan(sl * dr)); });
    finCars.forEach(o => { const on2 = t >= T0(19) - 0.1; o.c.visible = on2; if (!on2) return; const dr = o.lane ? -1 : 1, x = LPX - 160 + wrap(o.ph * 320 + dr * o.v * t, 0, 320); o.c.position.set(x, DECK, o.lane ? 1.9 : -1.9); o.c.rotation.set(0, dr > 0 ? 0 : Math.PI, 0); });
    heroCar.visible = inS(t, 9);
    if (heroCar.visible) { const x = hcX(t), sl = (roadY(x + 1) - roadY(x - 1)) / 2; heroCar.position.set(x, roadY(x), 1.9); heroCar.rotation.set(0, Math.PI, Math.atan(-sl)); }

    // ---- towed tube (S12-13)
    const towOn = inS(t, 12, 13);
    if (!towOn) towSails.forEach(b => (b.visible = false));
    towTube.visible = towOn; towTugs.forEach(g => (g.visible = towOn)); towLines.forEach(r => (r.visible = towOn));
    if (towOn) {
      const tx = towX(t); towTube.position.set(tx, -3.4 + Math.sin(t * 1.3) * 0.12, TOWZ); towTube.rotation.x = Math.sin(t * 0.9) * 0.01;
      towTugs[0].position.set(tx + TL / 2 + 38, 0, TOWZ - 6); towTugs[1].position.set(tx + TL / 2 + 34, 0, TOWZ + 9); towTugs[2].position.set(tx - TL / 2 - 12, 0, TOWZ + 14);
      towSails.forEach((b, i) => { b.visible = true; b.position.set(-60 + i * 55 + 2 * t, 0, TOWZ + 45 + (i % 2) * 30); b.rotation.y = 0.4 + Math.sin(t + i) * 0.1; });
      setRod(towLines[0], [tx + TL / 2, 0.8, TOWZ - 1], [tx + TL / 2 + 33, 1.8, TOWZ - 6]); setRod(towLines[1], [tx + TL / 2, 0.8, TOWZ + 1], [tx + TL / 2 + 29, 1.8, TOWZ + 9]);
    }
    dimL.visible = towOn && t >= t300 - 0.1; dimD.visible = towOn && t >= t37 - 0.1;
    if (dimL.visible) { const tx = towX(t); dimL.position.set(tx - TL / 2, 0.5, TOWZ - R - 1.2); dimL.scale.y = Math.max(0.01, (TL - 0.4) * prog(t, t300 - 0.1, 0.6)); dimL.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)); }
    if (dimD.visible) { const tx = towX(t); dimD.position.set(tx - TL / 2 - 1, -3.4 - R, TOWZ - R - 0.6); dimD.scale.y = Math.max(0.01, 2 * R * prog(t, t37 - 0.1, 0.5)); }

    // ---- Gus's tube (S15)
    const gagOn = inS(t, 15);
    gagTube.visible = gagOn; gagBarges.forEach((g, i) => { g.visible = gagOn; g.position.set(GX + (i ? 36 : -36) + 4, 0, 26); });
    if (gagOn) { gagTube.position.set(GX, gagY(t) + Math.sin(t * 1.4) * 0.1, 0); gagTube.userData.caps.forEach(m => (m.visible = true)); }

    // ---- pile driving (S16)
    const pdOn = inS(t, 16);
    PD.visible = pdOn;
    if (pdOn) {
      newPiles.forEach((m, k) => { const top = pileTop(k, t); m.position.y = top - 15; });
      const ph = ((t - T0(16)) % hitP) / hitP, hy = pileTop(0, t) + (ph < 0.15 ? 0 : 6 * Math.sin(Math.min(1, (ph - 0.15) / 0.85) * Math.PI * 0.5) * (1 - Math.max(0, (ph - 0.7) / 0.3)));
      driver.userData.hammer.position.y = hy;
      sand.forEach(s => { const k = (t * 1.6 + s.ph) % 1; s.m.position.set(hopper.position.x + s.dx * 6, 19.5 - k * (19.5 - pileTop(2, t)), PZ + s.dz * 6); s.m.visible = t > T0(16) + D(16) * 0.5; });
    }

    // ---- Gus
    let gusOn = false;
    if (gagOn) {
      gusOn = true; gus.scale.setScalar(1.7);
      const topY = gagY(t) + R, k = prog(t, tSank0 + 0.15, 0.8, ease.out), base = Math.max(topY, -3.4 + R - 0.2);
      const y = t < tSank0 + 0.15 ? topY : lerp(-3.4 + R, 3.8, k) + Math.sin(t * 7) * 0.25;
      gus.position.set(GX - 10, y + 0.05, 0.8); void base;
      gus.rotation.set(0, -0.5 + (t < tSank0 ? Math.sin(t * 3) * 0.15 : 0), t < tSank0 ? 0 : 0.15 * Math.sin(t * 9));
      gus.userData.flap(t, t >= tSank0 + 0.1);
    }
    if (t >= T0(19) - 0.1) {
      gusOn = true; gus.scale.setScalar(1.75); const k = prog(t, T0(19) - 0.1, 0.8, ease.out);
      gus.position.set(PT[0] + lerp(4, 0, k), PT[1] + lerp(1.0, 0, k), PT[2] + lerp(-9, 0, k));
      gus.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2) * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;

    // ---- HUD labels (needs this frame's camera)
    if (dir) {
      dir.apply(t); camera.updateMatrixWorld();
      showPop(l176, t, t176 - 0.15, T0(1)); hud(l176, 0.64);
      showPop(lNavy, t, tFall + 0.6, T0(6)); hud(lNavy, 0.64);
      showPop(lIsl, t, t4 - 0.1, T0(9)); showPop(lAcre, t, tAcre - 0.15, T0(9)); showPop(l30, t, t30 - 0.15, T0(9));
      hud(lIsl, 0.66); hud(lAcre, -0.4); hud(l30, -0.72);
      showPop(l300, t, t300 - 0.15, T0(14)); showPop(l37, t, t37 - 0.15, T0(14)); showPop(lTex, t, tTex - 0.15, T0(14));
      hud(l300, 0.66); hud(l37, -0.42); hud(lTex, -0.74);
      showPop(l10, t, t10 - 0.15, T0(15)); hud(l10, 0.66);
      lPiles.visible = inS(t, 16) && t >= t2600 - 0.15;
      if (lPiles.visible) { const n = Math.round(2600 * prog(t, t2600 - 0.15, 1.2, ease.out)); lPiles.userData.set((n >= 2600 ? '2,600+' : n.toLocaleString('en-US')) + ' PILES'); pop(lPiles, t, t2600 - 0.15); hud(lPiles, 0.66); }
      showPop(lSand, t, tSand - 0.15, T0(17)); hud(lSand, -0.64);
      showPop(l64, t, t64 - 0.15, T0(18)); hud(l64, 0.68);
      showPop(title1, t, T0(18) + 0.4, T0(19)); showPop(title2, t, T0(18) + 0.7, T0(19)); showPop(sub, t, T0(18) + 1.2, T0(19));
      hud(title1, 0.84); hud(title2, 0.5); hud(sub, -0.66);
      showPop(boatB, t, tSank0 + 0.35, T0(16)); if (boatB.visible) { const hp = gus.localToWorld(new THREE.Vector3(0.7, 1.3, 0)).project(camera); hud(boatB, Math.max(0.22, hp.y + 0.08), hp.x + 0.04); }
      showPop(nextB, t, T0(19) + 0.6, 1e9);
      if (nextB.visible) {
        const hp = gus.localToWorld(new THREE.Vector3(0.7, 1.25, 0)).project(camera);
        hud(nextB, Math.min(-0.42, hp.y - 0.1), hp.x + 0.12);
      }
    }
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const front = t => WEST + (t - T0(1) - 0.1) / (D(1) - 0.4) * (EAST - WEST);
  // S0 hook: sweep low along a container ship heading into the bay
  dir.follow(0, (t, u) => { const z = hookZ(t), k = ease.inOut(u); return { pos: [CB + 45 - lerp(15, 25, k), lerp(3.2, 9, u), z + lerp(-55, 78, u)], look: [CB + 45 + lerp(-4, 0, u), lerp(7, 8, u), z + lerp(-10, 28, k)] }; });
  // S1 the naive trestle marches shore to shore; chase the build front
  dir.follow(T0(1), (t, u) => { const x = Math.max(WEST + 30, front(t)); return { pos: [x + 24, 14, -26], look: [x - 55, 7, 0] }; });
  // S2-S3 hero ship stops short at the low deck, then rise to see the queue
  dir.follow(T0(2), (t, u) => { const k = sm((u - 0.25) / 0.75), sw = ease.out(clamp(u / 0.3)); return { pos: [lerp(HX + 50, HX + 20, sw) + lerp(0, 60, k), lerp(12, 44, k), lerp(16, 48, k)], look: [lerp(HX + 6, HX - 4, sw), lerp(13, 4, k), lerp(-26, -170, k)] }; });
  // S4 suspension bridges rise; hero ship slides under
  dir.follow(T0(4), (t, u) => ({ pos: [CB + lerp(175, 120, u), lerp(16, 30, u), lerp(-95, -62, u)], look: [CB + lerp(70, 20, u), lerp(30, 30, u), lerp(-10, 10, u)] }));
  // S5 the main span falls; ships trapped behind it
  dir.follow(T0(5), (t, u) => ({ pos: [CB - lerp(120, 85, u), lerp(34, 26, u), lerp(-110, -84, u)], look: [CB + lerp(-10, 10, u), lerp(22, 10, u), lerp(-20, -50, u)] }));
  // S6-S7 dolly along the trestle toward the channel; road dives (ghost line through clear water)
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(CB + 345, CB + 300, k), lerp(14, 16, k), lerp(-10, -30, k)], look: [lerp(CB + 240, CB + 225, k), lerp(5, 4, k), 0] }; });
  dir.follow(T0(7), (t, u) => { const x = lerp(CB + 215, CB + 20, ease.cruise(u)); return { pos: [x, 5, -66], look: [x - 14, -9, 0] }; });
  // S8 islands rise: close on the first one, the rest beyond
  dir.follow(T0(8), (t, u) => { const c = CB - 220, a = lerp(-2.0, 0.75, u), r = lerp(78, 54, u); return { pos: [c + Math.sin(a) * r, lerp(24, 12, u), -Math.cos(a) * r], look: [c + lerp(10, 40, u), lerp(1, 3, u), 0] }; });
  // S9 chase a car along the trestle, onto the island, down the ramp into the portal
  dir.follow(T0(9), (t, u) => { const x = hcX(t), cx = Math.max(x + 17, CB + 254); return { pos: [cx, Math.max(roadY(x) + 6, ISL + 4) + lerp(0, 4, sm((u - 0.6) / 0.4)), lerp(7, 9, u)], look: [x - 16, Math.max(roadY(x - 16), roadY(x)) + 1.5, 1.9] }; });
  // S10-S11 cutaway: truck along the cut face with the dredger
  dir.follow(T0(10), (t, u) => { const x = lerp(CB - 235, CB + 120, u); return { pos: [x, 4, -50], look: [x + 12, -15, 0] }; });
  // S12-S13 the towed steel tube: low along its side
  dir.follow(T0(12), (t, u) => { const tx = towX(t), k = u; return { pos: [tx + lerp(-82, 70, k), lerp(4.6, 5.4, u), TOWZ - lerp(10, 13, u)], look: [tx + lerp(-44, 100, k), lerp(-0.4, 0.2, u), TOWZ + 5] }; });
  // S14 cutaway: lowering and burying the last tube
  dir.follow(T0(14), (t, u) => { const x = lerp(CB - 60, CB + 175, u); return { pos: [x, 3.5, lerp(-50, -45, u)], look: [x + 8, -16, 0] }; });
  // S15 Gus on the floating tube
  dir.follow(T0(15), (t, u) => { const gx = GX - 10, a = lerp(1.15, -0.85, u), r = lerp(13, 10, u), gy = gus.position.y; return { pos: [gx + Math.sin(a) * r, gy + lerp(4.5, 3.2, u), -Math.cos(a) * r], look: [gx, gy + 1.0, 0.5] }; });
  // S16 pile driver and sand-filled piles
  dir.follow(T0(16), (t, u) => { const a = lerp(1.25, -0.8, u), r = lerp(40, 31, u), c = [PX0 + 8, 0, PZ]; return { pos: [c[0] + Math.sin(a) * r, lerp(11, 15, u), c[2] - Math.cos(a) * r], look: [c[0] + 2, lerp(14, 12, u), c[2]] }; });
  // S17 cutaway: cars dive under the channel while a ship passes overhead
  dir.follow(T0(17), (t, u) => { const x = lerp(CB + 235, CB + 85, u); return { pos: [x, 4.5, -54], look: [x - 18, -10, 0] }; });
  // S18 golden hero over the island, portal and trestle
  dir.follow(T0(18), (t, u) => { const cx = CB + 220, a = lerp(2.45, 1.0, ease.smooth(u) * 0.4 + u * 0.6), r = lerp(112, 96, u); return { pos: [cx + Math.sin(a) * r, lerp(28, 19, u), Math.cos(a) * r], look: [cx + 15, 3, 0] }; });
  // S19 Gus lands on a trestle lamp; camera moves in toward him
  dir.follow(T0(19), (t, u) => { const d = lerp(1.32, 0.84, u), yaw = lerp(-0.6, 0.55, u), o0 = [11.5 * d, 5.0 * d, 4.5 * d], off = [o0[0] * Math.cos(yaw) + o0[2] * Math.sin(yaw), o0[1], -o0[0] * Math.sin(yaw) + o0[2] * Math.cos(yaw)], H = Math.hypot(off[0], off[2]), pitch = Math.atan2(-off[1], H) + Math.atan(0.62 * Math.tan(25 * Math.PI / 180)); const cam = [PT[0] + off[0], PT[1] + off[1], PT[2] + off[2]]; return { pos: cam, look: [cam[0] - off[0] / H * 20 - 0.6, cam[1] + Math.tan(pitch) * 20, cam[2] - off[2] / H * 20] }; });

  dir.punch([TSTOP, t176, tFall + 0.2, t4, t30, t300, t37, t10, tSank0 + 0.3, t2600, t64, T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t176, t4, tAcre, t30, t300, t37, tTex, t10, tSank0 + 0.35, t2600, tSand, t64, T0(18) + 0.4, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: TSTOP, type: 'thud' }, { t: T0(3) + D(3) * 0.45, type: 'ding' }, { t: tFall + 0.8, type: 'thud' }, { t: tIsl(0) + 0.8, type: 'thud' }, { t: tJoin, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

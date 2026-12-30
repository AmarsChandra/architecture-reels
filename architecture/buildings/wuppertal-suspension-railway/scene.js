// Wuppertal Suspension Railway: a long, narrow valley town along a river with no room for a railway.
// Flash-forward hook (hanging train swooping overhead), crowded valley, naive viaduct that flattens houses,
// the river as the free strip, A-shaped steel legs straddling the water (12 m = 4 storeys), trains hung UNDER
// a single rail, cars swinging out on curves like a pendulum, Gus's rivet inspection (one "rivet" is a snail),
// the frame zig-zagging with the river then over a street, stations + numbers, a packed stadium for scale,
// golden-hour reveal echoing the opening shot, Gus on a riverside post.
// One block per script sentence (T0(i) = start of sentence i).
import { rnd, uvBox, meshBox, withFollow, placeHud, headPivot, riverTex, paveTex, stoneTex, facadeTex, trussTex, carTex, prismGeo } from './lib.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const wAll = (re, i) => words.filter(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)).map(w => w.s);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, full: 1, naive: 2, wide: 3, river: 4, legs: 5, up12: 6, twist: 7, rail: 8, curve: 9, swing: 10, gag1: 11, gag2: 12, zig: 13, street: 14, finale: 15, daily: 16, reveal: 17, follow: 18 };

  // ---------------- geometry of the valley ----------------
  const G = 3, WY = 0.5;                         // street level, water level
  const CAP0 = 7.6, CAP1 = 12.6, ST1 = 20, HD = 22; // quay wall, cap edge, bank street edge, first houses
  const FLAT = 88;                               // half width of the flat valley floor
  const XS = 250;                                // the track leaves the river here
  const base = x => 12 * Math.sin(x / 85) + 5 * Math.sin(x / 37 + 1);
  const dbase = x => (base(x + 0.5) - base(x - 0.5));
  const rz = x => base(x) + 48 * ease.smooth(clamp((x - XS) / 50));
  const LANE = x => rz(x) + 38, LANEX1 = -100;
  const Hv = z => G + Math.max(0, Math.abs(z) - FLAT) * 0.5;
  const inRiver = (x, z) => Math.abs(z - rz(x)) < 10;
  const groundAt = (x, z) => inRiver(x, z) ? -3 : Hv(z);

  // ---------------- railway constants ----------------
  const RY = 12, PIV = RY + 0.4, TOPY = 15.4, GB0 = RY + 1.3, GB1 = RY + 3.0;
  const OFF = [-2.4, 2.4];
  const legs = [];
  for (let k = 0; k <= 31; k++) {
    const x = -470 + 30 * k; if (x > 255 && x < 305) continue;
    const tz = base(x), d = dbase(x), l = Math.hypot(1, d), T = V3(1 / l, 0, d / l), N = V3(-T.z, 0, T.x);
    legs.push({ x, P: V3(x, 0, tz), T, N, FW: x <= XS + 5 ? 10.4 : 8.6 });
  }
  const tracks = OFF.map(o => {
    const pts = legs.map(L => L.P.clone().addScaledVector(L.N, o).setY(RY));
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    return { o, pts, cum, L: cum[cum.length - 1] };
  });
  const _tp = V3(0, 0, 0);
  const trackAt = (j, s, out = _tp) => {
    const tr = tracks[j]; s = ((s % tr.L) + tr.L) % tr.L;
    let i = 1; while (i < tr.cum.length - 1 && tr.cum[i] < s) i++;
    const a = tr.pts[i - 1], b = tr.pts[i], u = (s - tr.cum[i - 1]) / (tr.cum[i] - tr.cum[i - 1]);
    return out.copy(a).lerp(b, u);
  };
  const sAtX = (j, x) => { const tr = tracks[j]; for (let i = 1; i < tr.pts.length; i++) if (tr.pts[i].x >= x) { const a = tr.pts[i - 1], b = tr.pts[i]; return tr.cum[i - 1] + (x - a.x) / (b.x - a.x) * (tr.cum[i] - tr.cum[i - 1]); } return tr.L; };

  const world = new THREE.Group(); scene.add(world);

  // ---------------- materials ----------------
  const STEEL = '#5b8f80';
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x5b8f80, roughness: 0.6, metalness: 0.15 });
  const trussMat = new THREE.MeshStandardMaterial({ map: trussTex(STEEL), roughness: 0.6, metalness: 0.15 });
  const railMat = kit.mat(0x46514f);
  const wTex = riverTex(2);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xd2e2de, roughness: 0.5, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ map: stoneTex(6), roughness: 0.95, side: THREE.DoubleSide });
  const poly = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const capMat = new THREE.MeshStandardMaterial({ map: stoneTex(8, [190, 182, 168]), roughness: 0.9, ...poly });
  const streetMat = new THREE.MeshStandardMaterial({ map: paveTex(11, 132), roughness: 0.95, ...poly });
  const laneMat = new THREE.MeshStandardMaterial({ map: paveTex(13, 150), roughness: 0.95, ...poly });
  const facMat = new THREE.MeshStandardMaterial({ map: facadeTex(3), vertexColors: true, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
  const carMat = new THREE.MeshStandardMaterial({ map: carTex(), roughness: 0.5 });
  const carRoofMat = kit.mat(0xdfe4e8), wheelMat = kit.mat(0x2a2d30), bogieMat = kit.mat(0x34393d);
  const viaMat = new THREE.MeshStandardMaterial({ map: stoneTex(4, [184, 166, 140]), roughness: 0.95 });

  // ---------------- ground (valley floor + slopes, river channel) ----------------
  {
    const geo = new THREE.PlaneGeometry(1240, 560, 496, 224); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), grey = new THREE.Color(0x9c958a), green = new THREE.Color(0x86a866), dark = new THREE.Color(0x5e5a52);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = groundAt(x, z); pos.setY(i, y);
      if (y < 0) c.copy(dark); else c.copy(grey).lerp(green, clamp((Math.abs(z) - FLAT) / 30));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; world.add(m);
  }
  // ribbons that follow a centre line zc(x): horizontal (n0..n1 at height y) or vertical wall (at n, y0..y1)
  const ribbon = (x0, x1, zc, n0, n1, y, material, tw = 6) => {
    const P = [], U = [], I = []; let i = 0;
    for (let x = x0; x <= x1 + 1e-6; x += 3) {
      const z = zc(x); P.push(x, y, z + n0, x, y, z + n1); U.push(x / tw, n0 / tw, x / tw, n1 / tw);
      if (i > 0) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } i++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const idx = g.index.array; for (let k = 0; k < idx.length; k += 3) { const t = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; world.add(m); return m;
  };
  const wall = (x0, x1, zc, n, y0, y1, material, tw = 4) => {
    const P = [], U = [], I = []; let i = 0;
    for (let x = x0; x <= x1 + 1e-6; x += 3) {
      const z = zc(x) + n; P.push(x, y0, z, x, y1, z); U.push(x / tw, y0 / tw, x / tw, y1 / tw);
      if (i > 0) { const a = (i - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } i++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; world.add(m); return m;
  };
  ribbon(-620, 620, rz, -8.4, 8.4, WY, waterMat, 14);
  for (const s of [-1, 1]) {
    wall(-620, 620, rz, s * CAP0, -3, G + 0.15, wallMat);
    ribbon(-620, 620, rz, s > 0 ? CAP0 : -CAP1, s > 0 ? CAP1 : -CAP0, G + 0.15, capMat, 5);
    ribbon(-620, 620, rz, s > 0 ? CAP1 : -ST1, s > 0 ? ST1 : -CAP1, G + 0.06, streetMat, 6);
  }
  ribbon(-620, LANEX1, LANE, -4.4, 4.4, G + 0.05, laneMat, 6);
  ribbon(XS + 40, 620, base, -9, 9, G + 0.06, streetMat, 6);

  // ---------------- houses, factories (merged) ----------------
  const facGeo = [], roofGeo = [], sqFac = [], sqRoof = [], stFac = [], stRoof = [], blockers = [];
  const VIA = { x0: -330, x1: -140, z0: -56, z1: -40 };
  const STAD = { x: 196, z: -62, rx: 50, rz: 30, h: 20 };
  const inStad = (x, z) => ((x - STAD.x) / (STAD.rx + 4)) ** 2 + ((z - STAD.z) / (STAD.rz + 4)) ** 2 < 1;
  const FACT = [[-400, 1], [-250, 1], [-55, 1], [60, -1], [175, 1], [-160, -1], [390, 1]].map(([x, s]) => ({ x, s, z: rz(x) + s * 31, w: 34, d: 16, h: 11 }));
  const XF = 100;                                // Gus's final post
  const cols = [0xf0e6d2, 0xe5d6bd, 0xd9cdb8, 0xc9d3d6, 0xe8d0b0, 0xd8b9a0, 0xbfc7b4, 0xf2ece0];
  const roofCols = [0x4d5259, 0x5a5f66, 0x8f4f3c, 0x7a4636, 0x45494f];
  const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const corners = (x, z, w, d, ry) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + Math.cos(ry) * a * w / 2 + Math.sin(ry) * b * d / 2, z - Math.sin(ry) * a * w / 2 + Math.cos(ry) * b * d / 2]);
  const freeAt = (x, z) => {
    if (Math.abs(z - rz(x)) < HD) return false;
    if (x < LANEX1 + 4 && Math.abs(z - LANE(x)) < 4.6) return false;
    if (x > XS - 30 && Math.abs(z - base(x)) < 11.5) return false;
    if (x > XS - 10 && x < XS + 70 && z > base(x) - 12 && z < rz(x) + 12) return false;
    for (const f of FACT) if (Math.abs(x - f.x) < f.w / 2 + 2 && Math.abs(z - f.z) < f.d / 2 + 2) return false;
    return true;
  };
  {
    const r = rng(21), C = 11;
    for (let gx = -610; gx < 610; gx += C) for (let gz = -270; gz < 270; gz += C) {
      const x = gx + C / 2 + (r() - 0.5) * 1.5, z = gz + C / 2 + (r() - 0.5) * 1.5;
      const slope = Math.abs(z) > FLAT;
      if (slope && r() < 0.22) continue;
      const w = 7 + r() * 2.6, d = 7 + r() * 2.6, ry = (Math.abs(z) < FLAT ? -Math.atan(dbase(x)) * 0.8 : 0) + (r() - 0.5) * 0.12;
      const cs = corners(x, z, w, d, ry);
      if (!cs.every(([a, b]) => freeAt(a, b))) continue;
      const y0 = Math.min(...cs.map(([, b]) => Hv(b))) - 0.6, top = Math.max(...cs.map(([, b]) => Hv(b)));
      const h = (top - y0) + (slope ? 5 + r() * 4 : 7 + r() * 7), rh = 2.6 + r() * 1.4;
      const squash = x > VIA.x0 - 3 && x < VIA.x1 + 3 && z > VIA.z0 - 3 && z < VIA.z1 + 3;
      const stad = !squash && cs.some(([a, b]) => inStad(a, b));
      const fg = paint(uvBox(w, h, d, 5.5, 3.2).translate(0, h / 2, 0).rotateY(ry).translate(x, y0, z), cols[Math.floor(r() * cols.length)]);
      const rg = paint(prismGeo(d + 0.6, rh, w + 0.6).rotateY(Math.PI / 2).translate(0, h, 0).rotateY(ry).translate(x, y0, z).toNonIndexed(), roofCols[Math.floor(r() * roofCols.length)]);
      rg.deleteAttribute('uv'); rg.deleteAttribute('normal');
      if (squash) { fg.translate(0, -G, 0); rg.translate(0, -G, 0); sqFac.push(fg); sqRoof.push(rg); }
      else if (stad) { fg.translate(0, -G, 0); rg.translate(0, -G, 0); stFac.push(fg); stRoof.push(rg); }
      else { facGeo.push(fg); roofGeo.push(rg); }
      const xs = cs.map(c => c[0]), zs = cs.map(c => c[1]);
      blockers.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top: y0 + h + rh, squash, stad });
    }
    // factories: long brick halls with saw-tooth roofs and a tall chimney
    FACT.forEach(f => {
      const ry = -Math.atan(dbase(f.x)) * 0.8;
      facGeo.push(paint(uvBox(f.w, f.h, f.d, 5.5, 3.6).translate(0, f.h / 2, 0).rotateY(ry).translate(f.x, G - 0.3, f.z), 0xb8735a));
      for (let i = 0; i < 5; i++) { const rg = paint(prismGeo(f.d, 3, f.w / 5).rotateY(Math.PI / 2).translate(-f.w / 2 + f.w / 10 + i * f.w / 5, f.h, 0).rotateY(ry).translate(f.x, G - 0.3, f.z).toNonIndexed(), 0x5f6368); rg.deleteAttribute('uv'); rg.deleteAttribute('normal'); roofGeo.push(rg); }
      const cx = f.x + Math.cos(ry) * (f.w / 2 - 3), cz = f.z - Math.sin(ry) * (f.w / 2 - 3);
      f.ch = { x: cx, z: cz, top: G + 34 };
      const cg = new THREE.CylinderGeometry(1.0, 1.5, 34, 10); const uv = cg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 9);
      facGeo.push(paint(cg.translate(cx, G + 17, cz), 0xa8604a));
      blockers.push({ x0: f.x - f.w / 2 - 2, x1: f.x + f.w / 2 + 2, z0: f.z - f.d / 2 - 2, z1: f.z + f.d / 2 + 2, top: G + f.h + 3.3 });
      blockers.push({ x0: cx - 1.8, x1: cx + 1.8, z0: cz - 1.8, z1: cz + 1.8, top: G + 34.5 });
    });
  }
  const mk = (list, m, parent) => { const g = mergeGeometries(list); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  mk(facGeo, facMat, world); mk(roofGeo, roofMat, world);
  const squashGrp = new THREE.Group(); squashGrp.position.y = G; world.add(squashGrp);
  mk(sqFac, facMat, squashGrp); mk(sqRoof, roofMat, squashGrp);
  const stadHouses = new THREE.Group(); stadHouses.position.y = G; world.add(stadHouses);
  if (stFac.length) { mk(stFac, facMat, stadHouses); mk(stRoof, roofMat, stadHouses); }
  // trees on the upper slopes
  {
    const r = rng(8), list = [];
    for (let n = 0; n < 900; n++) { const x = -600 + r() * 1200, z = (r() > 0.5 ? 1 : -1) * (FLAT + 40 + r() * 140); list.push([x, Hv(z), z, 2.4 + r() * 2.2]); }
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x5f8f4a, { roughness: 1 }), list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, s], i) => { o.position.set(x, y + s * 0.9, z); o.scale.set(s, s * 1.3, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true; world.add(im);
  }
  // chimney smoke puffs
  const PUFF = 8, smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xe6e3de, roughness: 1, transparent: true, opacity: 0.8 }), FACT.length * PUFF);
  smoke.frustumCulled = false; world.add(smoke);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------------- stadium (scale comparison for 80,000 riders) ----------------
  const stadium = new THREE.Group(); stadium.position.set(STAD.x, G, STAD.z); world.add(stadium); stadium.visible = false;
  const crowdIM = (() => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.62, 1, 48, 1, true).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xbfc3c8, roughness: 0.9, side: THREE.DoubleSide }));
    bowl.scale.set(STAD.rx, STAD.h, STAD.rz); bowl.castShadow = true; bowl.receiveShadow = true; stadium.add(bowl);
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 1, 48, 1, true).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.8, side: THREE.DoubleSide }));
    outer.scale.set(STAD.rx, STAD.h + 1, STAD.rz); outer.castShadow = true; stadium.add(outer);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.04, 6, 64), kit.mat(0xf2f0ea)); rim.rotation.x = Math.PI / 2; rim.scale.set(STAD.rx * 1.015, STAD.rz * 1.015, 30); rim.position.y = STAD.h + 1; stadium.add(rim);
    const pitch = new THREE.Mesh(new THREE.CircleGeometry(1, 40), kit.mat(0x5fa44e)); pitch.rotation.x = -Math.PI / 2; pitch.scale.set(STAD.rx * 0.6, STAD.rz * 0.6, 1); pitch.position.y = 0.3; stadium.add(pitch);
    const lines = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 40), kit.mat(0xffffff)); lines.rotation.x = -Math.PI / 2; lines.scale.set(STAD.rx * 0.45, STAD.rz * 0.45, 1); lines.position.y = 0.35; stadium.add(lines);
    const r = rng(77), pc = [0xd94f45, 0x3d6fb4, 0xf2c14e, 0xffffff, 0x2f2f33, 0x5fa86e, 0xe07b39];
    const list = [];
    for (let row = 0; row < 14; row++) { const f = (row + 0.5) / 14, rr = lerp(0.64, 0.98, f), n = Math.floor(lerp(150, 230, f)); for (let i = 0; i < n; i++) { const a = (i + r() * 0.4) / n * Math.PI * 2; list.push({ a, p: [Math.cos(a) * rr * STAD.rx, f * STAD.h + 0.5, Math.sin(a) * rr * STAD.rz], c: pc[Math.floor(r() * pc.length)] }); } }
    list.sort((a, b) => ((a.a + 1.2) % (Math.PI * 2)) - ((b.a + 1.2) % (Math.PI * 2)));
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ roughness: 0.9 }), list.length), col = new THREE.Color();
    list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); im.setColorAt(i, col.set(o.c)); });
    im.instanceColor.needsUpdate = true; im.frustumCulled = false; stadium.add(im); im.userData.n = list.length; return im;
  })();

  // ---------------- street life: cars on the bank streets + track street, people ----------------
  const vehicles = [];
  { const r = rng(5);
    for (const [side, lane, d] of [[1, 14.6, 1], [1, 17.8, -1], [-1, 14.6, -1], [-1, 17.8, 1]]) for (let n = 0; n < 16; n++) {
      const g = kit.car(world, [0, 0, 0], style.PALETTE.cars[(n * 3 + (lane | 0)) % 7]); vehicles.push({ g, zc: rz, n: side * lane, d, x0: -600 + n * 75 + r() * 30, v: 7 + r() * 3 });
    }
    for (const [n0, d] of [[-3, 1], [3, -1]]) for (let n = 0; n < 7; n++) { const g = kit.car(world, [0, 0, 0], style.PALETTE.cars[(n * 2 + 1) % 7]); vehicles.push({ g, zc: base, n: n0, d, x0: XS + 40 + n * 50 + r() * 15, v: 6 + r() * 2, street: true }); }
  }
  const vX = (o, t) => { if (o.street) { const L = 620 - (XS + 40); return XS + 40 + ((((o.x0 - XS - 40) + o.d * o.v * t) % L) + L) % L; } return ((((o.x0 + 600) + o.d * o.v * t) % 1200) + 1200) % 1200 - 600; };
  const peds = [];
  { const r = rng(55), pc = [0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f, 0x8a6a4a];
    const add = (zc, n, x0, x1, cnt) => { for (let i = 0; i < cnt; i++) { const p = kit.person(world, [0, G, 0]); p.children[0].material = kit.mat(pc[(peds.length) % pc.length]); peds.push({ p, zc, n: n + (r() - 0.5) * 1.2, x0, x1, s0: r(), d: r() > 0.5 ? 1 : -1, v: 1.1 + r() * 0.5, ph: r() * 6 }); } };
    add(LANE, -2.8, -470, LANEX1, 40); add(LANE, 2.8, -470, LANEX1, 40);
    add(rz, 19.2, -300, 260, 70); add(rz, -19.2, -300, 260, 70); add(rz, 12.2, -300, 260, 40); add(rz, -12.2, -300, 260, 40);
    add(base, 8, XS + 40, 470, 18); add(base, -8, XS + 40, 470, 18);
  }
  const pedPos = (o, t) => { const L = o.x1 - o.x0; return o.x0 + ((((o.s0 * L) + o.d * o.v * t) % L) + L) % L; };

  // ---------------- naive viaduct (S2-S3) ----------------
  const viaduct = new THREE.Group(); world.add(viaduct); viaduct.visible = false;
  {
    const zc = (VIA.z0 + VIA.z1) / 2, W = VIA.z1 - VIA.z0, L = VIA.x1 - VIA.x0, VH = 11;
    meshBox(viaduct, uvBox(L, 2.2, W, 4, 2), viaMat, [(VIA.x0 + VIA.x1) / 2, VH + 1.1, zc]);
    for (const s of [-1, 1]) meshBox(viaduct, uvBox(L, 1.2, 0.6, 4, 1.2), viaMat, [(VIA.x0 + VIA.x1) / 2, VH + 2.8, zc + s * (W / 2 - 0.3)]);
    for (let x = VIA.x0 + 2; x <= VIA.x1 - 2; x += 13.5) meshBox(viaduct, uvBox(3.2, VH, W, 4, 3), viaMat, [x, VH / 2, zc]);
    const tr = new THREE.Group(); viaduct.add(tr); tr.position.set(0, VH + 2.2, zc - 2);
    kit.box(tr, [8, 2.6, 2.6], 0x3c4148, [0, 0, 0]); kit.box(tr, [1.6, 1.4, 1.6], 0x2a2d31, [3, 2.6, 0]);
    for (let i = 1; i <= 3; i++) kit.box(tr, [9, 2.8, 2.7], 0x7a5038, [-i * 9.6, 0, 0]);
    viaduct.userData.train = tr;
  }
  const footprint = new THREE.Mesh(new THREE.BoxGeometry(VIA.x1 - VIA.x0 + 6, 0.4, VIA.z1 - VIA.z0 + 6), new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.45, depthWrite: false }));
  footprint.position.set((VIA.x0 + VIA.x1) / 2, G + 0.4, (VIA.z0 + VIA.z1) / 2); world.add(footprint);
  // dust puffs when the houses are flattened
  const DUST = 120, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 1 }), DUST); dust.frustumCulled = false; world.add(dust);
  const dR = rng(44), dustP = []; for (let i = 0; i < DUST; i++) dustP.push({ x: lerp(VIA.x0, VIA.x1, dR()), z: lerp(VIA.z0 - 4, VIA.z1 + 4, dR()), a: dR() * 6.28, s: dR() });

  // ---------------- the steel frame: legs, cross beams, girders, rails ----------------
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const legMembers = [];   // {li, A, B, r}
  legs.forEach((L, li) => {
    for (const s of [-1, 1]) {
      const top = L.P.clone().addScaledVector(L.N, s * 4.6).setY(TOPY - 0.2);
      for (const a of [-2.4, 2.4]) { const A = L.P.clone().addScaledVector(L.N, s * L.FW).addScaledVector(L.T, a).setY(G + 0.7); legMembers.push({ li, A, B: top.clone().addScaledVector(L.T, a * 0.12), r: 0.55 }); }
      const at = f => L.P.clone().addScaledVector(L.N, s * lerp(L.FW, 4.6, f)).setY(lerp(G + 0.7, TOPY, f));
      for (const f of [0.3, 0.68]) { const A = at(f); legMembers.push({ li, A: A.clone().addScaledVector(L.T, -2.4 * (1 - f * 0.88)), B: A.clone().addScaledVector(L.T, 2.4 * (1 - f * 0.88)), r: 0.3 }); }
      legMembers.push({ li, A: at(0.3).addScaledVector(L.T, -2.4 * (1 - 0.3 * 0.88)), B: at(0.68).addScaledVector(L.T, 2.4 * (1 - 0.68 * 0.88)), r: 0.26 });
    }
  });
  const legIM = new THREE.InstancedMesh(unitBox, steelMat, legMembers.length); legIM.castShadow = true; legIM.receiveShadow = true; legIM.frustumCulled = false; world.add(legIM);
  const beamIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), trussMat, legs.length); beamIM.castShadow = true; beamIM.frustumCulled = false; world.add(beamIM);
  const plinthIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xb9b2a4), legs.length * 2); plinthIM.castShadow = true; plinthIM.frustumCulled = false; world.add(plinthIM);
  legs.forEach((L, li) => {
    const yaw = Math.atan2(-L.T.z, L.T.x);
    for (const s of [-1, 1]) { const p = L.P.clone().addScaledVector(L.N, s * L.FW); _o.position.set(p.x, G + 0.35, p.z); _o.rotation.set(0, yaw, 0); _o.scale.set(6.2, 0.8, 1.6); _o.updateMatrix(); plinthIM.setMatrixAt(li * 2 + (s > 0 ? 1 : 0), _o.matrix); }
  });
  plinthIM.instanceMatrix.needsUpdate = true;
  const segs = [];
  tracks.forEach((tr, j) => { for (let i = 1; i < tr.pts.length; i++) segs.push({ j, i, A: tr.pts[i - 1], B: tr.pts[i], inb: -Math.sign(tr.o) }); });
  const girdIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), trussMat, segs.length);
  const railIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), railMat, segs.length);
  const webIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), steelMat, segs.length);
  [girdIM, railIM, webIM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; world.add(m); });
  const KG = legs.findIndex(L => L.x === -20), LG = legs[KG];
  const legShow = (li, t) => {   // 0..1 build progress of leg li (complete in the flash-forward hook)
    if (t < T0(1)) return 1;
    if (t < T0(SN.legs)) return 0;
    const x = legs[li].x, st = T0(SN.legs) + 0.25 + clamp((x + 140) / 330) * 3.4;
    return ease.back(clamp((t - st) / 0.5));
  };
  const segShow = (sg, t) => { if (t < T0(1)) return 1; if (t < T0(SN.legs)) return 0; const a = legShow(sg.i - 1, t), b = legShow(sg.i, t); return Math.min(a, b) >= 0.999 ? 1 : clamp(Math.min(a, b)); };
  const frameOn = t => t < T0(1) || t >= T0(SN.legs);
  let frameKey = -1;
  const setFrame = t => {
    const key = t < T0(1) ? 3 : t < T0(SN.legs) ? 0 : t > T0(SN.legs) + 4.5 ? 2 : 1;
    if (key !== 1 && key === frameKey) return; frameKey = key;
    legMembers.forEach((m, i) => {
      const k = legShow(m.li, t);
      if (k < 0.002) { legIM.setMatrixAt(i, ZERO); return; }
      const B = m.A.clone().lerp(m.B, Math.min(1, k)); _o.position.copy(m.A); const d = B.clone().sub(m.A), len = d.length();
      _o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); _o.scale.set(m.r, len, m.r); _o.updateMatrix(); legIM.setMatrixAt(i, _o.matrix);
    });
    legs.forEach((L, li) => {
      const k = legShow(li, t);
      if (k < 0.85) { beamIM.setMatrixAt(li, ZERO); return; }
      _o.position.copy(L.P).setY(TOPY); _o.quaternion.identity(); _o.rotation.set(0, Math.atan2(-L.T.z, L.T.x), 0); _o.scale.set(1.3, 0.8, 9.8 * clamp((k - 0.85) / 0.15)); _o.updateMatrix(); beamIM.setMatrixAt(li, _o.matrix);
    });
    segs.forEach((sg, i) => {
      const k = segShow(sg, t);
      if (k < 0.002) { girdIM.setMatrixAt(i, ZERO); railIM.setMatrixAt(i, ZERO); webIM.setMatrixAt(i, ZERO); return; }
      const d = sg.B.clone().sub(sg.A), len = d.length() * k, yaw = Math.atan2(-d.z, d.x), mid = sg.A.clone().addScaledVector(d, 0.5 * k);
      const n = V3(-d.z, 0, d.x).normalize();
      _o.quaternion.identity(); _o.rotation.set(0, yaw, 0);
      _o.position.copy(mid).addScaledVector(n, sg.inb * 0.25).setY((GB0 + GB1) / 2); _o.scale.set(len + 0.6, GB1 - GB0, 0.9); _o.updateMatrix(); girdIM.setMatrixAt(i, _o.matrix);
      _o.position.copy(mid).setY(RY - 0.17); _o.scale.set(len + 0.4, 0.34, 0.32); _o.updateMatrix(); railIM.setMatrixAt(i, _o.matrix);
      _o.position.copy(mid).addScaledVector(n, sg.inb * 0.36).setY((RY - 0.2 + GB0) / 2); _o.scale.set(len + 0.4, GB0 - RY + 0.2, 0.08); _o.updateMatrix(); webIM.setMatrixAt(i, _o.matrix);
    });
    [legIM, beamIM, girdIM, railIM, webIM].forEach(m => { m.instanceMatrix.needsUpdate = true; });
  };
  // ghost four-storey house for scale (S6)
  const ghost = new THREE.Group(); world.add(ghost); ghost.visible = false;
  const GH = legs.findIndex(L => L.x === 10), GHP = legs[GH].P.clone().addScaledVector(legs[GH].T, 9);
  ghost.position.set(GHP.x, WY, rz(GHP.x)); ghost.rotation.y = Math.atan2(-legs[GH].T.z, legs[GH].T.x);
  const ghostFloors = [0, 1, 2, 3].map(i => {
    const m = meshBox(ghost, new THREE.BoxGeometry(7, 2.9, 7), new THREE.MeshStandardMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false }), [0, i * 2.95 + 1.45, 0], false);
    meshBox(m, new THREE.BoxGeometry(7.1, 0.12, 7.1), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0, 1.45, 0], false);
    return m;
  });
  const ghostRoof = meshBox(ghost, prismGeo(7.4, 2.4, 7.4), new THREE.MeshStandardMaterial({ color: 0xffd36a, transparent: true, opacity: 0.6, depthWrite: false }), [0, 11.8, 0], false);

  // ---------------- hanging cars ----------------
  const mkSection = (lead) => {
    const g = new THREE.Group(); g.rotation.order = 'YXZ'; world.add(g);
    const swingG = new THREE.Group(); g.add(swingG);
    for (const bx of [-3.6, 3.6]) {
      for (const wx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.18, 12), wheelMat); w.rotation.x = Math.PI / 2; w.position.set(bx + wx, 0, 0); swingG.add(w); }
      meshBox(swingG, new THREE.BoxGeometry(1.9, 0.25, 0.3), bogieMat, [bx, 0.5, 0]);
    }
    const arm = new THREE.Group(); swingG.add(arm);
    for (const bx of [-3.6, 3.6]) {
      meshBox(arm, new THREE.BoxGeometry(0.4, 0.24, 0.95), bogieMat, [bx, 0.5, 0.45]);
      meshBox(arm, new THREE.BoxGeometry(0.4, 1.95, 0.24), bogieMat, [bx, -0.4, 0.9]);
      meshBox(arm, new THREE.BoxGeometry(0.4, 0.24, 0.95), bogieMat, [bx, -1.3, 0.45]);
    }
    const body = new THREE.Group(); swingG.add(body);
    meshBox(body, uvBox(11.2, 2.5, 2.2, 11.2, 2.5), carMat, [0, -2.6, 0]);
    meshBox(body, new THREE.BoxGeometry(11.0, 0.22, 1.9), carRoofMat, [0, -1.25, 0]);
    if (lead) meshBox(body, new THREE.BoxGeometry(0.7, 2.0, 2.0), kit.mat(0x2c3a4a), [5.85, -2.45, 0]);
    meshBox(body, new THREE.BoxGeometry(0.5, 2.1, 2.1), kit.mat(0x2a2f36), [lead ? -5.85 : 5.85, -2.6, 0]);
    g.userData = { swingG, arm, body };
    return g;
  };
  const trains = [];
  const mkTrain = (j, dir, s0, v, hero = false) => { const t = { j, dir, s0, v, hero, secs: [mkSection(true), mkSection(false)] }; trains.push(t); return t; };
  const hero = mkTrain(0, 1, 0, 0, true);
  for (let n = 0; n < 5; n++) { mkTrain(0, 1, n * tracks[0].L / 5 + 40, 9); mkTrain(1, -1, n * tracks[1].L / 5 + 110, 9); }
  const SH = { hook: sAtX(0, -8), s7: sAtX(0, 14), s8: sAtX(0, 18), s9: sAtX(0, -145), s18: sAtX(0, XF - 18) };
  const _a = V3(0, 0, 0), _b = V3(0, 0, 0), _c1 = V3(0, 0, 0), _c2 = V3(0, 0, 0), _c3 = V3(0, 0, 0);
  const curvAt = (j, s) => { trackAt(j, s - 9, _c1); trackAt(j, s, _c2); trackAt(j, s + 9, _c3); const t1 = _c2.clone().sub(_c1).normalize(), t2 = _c3.clone().sub(_c2).normalize(); return t2.sub(t1).multiplyScalar(1 / 9); };
  const placeTrain = (tr, sHead, vel, rollGain = 1) => {
    tr.secs.forEach((g, k) => {
      const sc = sHead - tr.dir * (5.9 + k * 12.0);
      trackAt(tr.j, sc + tr.dir * 3.6, _a); trackAt(tr.j, sc - tr.dir * 3.6, _b);
      const f = _a.clone().sub(_b), yaw = Math.atan2(-f.z, f.x);
      g.position.copy(_a).add(_b).multiplyScalar(0.5).setY(PIV);
      const c = curvAt(tr.j, sc), zl = V3(Math.sin(yaw), 0, Math.cos(yaw));
      const roll = clamp(-0.55 * vel * vel * c.dot(zl) * rollGain, -0.3, 0.3);
      g.rotation.set(roll, yaw, 0);
      const outb = Math.sign(tracks[tr.j].o) * (zl.dot(legs[0].N) >= 0 ? 1 : -1);
      g.userData.arm.scale.z = outb || 1;
    });
  };

  // ---------------- stations ----------------
  const stations = [4, 9, 17, 21, 27].map(k => legs.findIndex(L => L.x === -470 + 30 * k)).filter(i => i >= 0 && i < legs.length - 1).map(li => {
    const A = legs[li].P, B = legs[li + 1].P, M = A.clone().add(B).multiplyScalar(0.5), d = B.clone().sub(A), len = d.length() - 7, yaw = Math.atan2(-d.z, d.x);
    const g = new THREE.Group(); g.position.copy(M); g.rotation.y = yaw; world.add(g);
    const PY = RY - 3.85;
    for (const s of [-1, 1]) {
      meshBox(g, uvBox(len, 0.5, 3.6, 3, 1), capMat, [0, PY - 0.25, s * 5.4]);
      meshBox(g, new THREE.BoxGeometry(len, 1.0, 0.12), kit.mat(0x9fb8c0, { transparent: true, opacity: 0.6 }), [0, PY + 0.5, s * 7.15]);
      for (let x = -len / 2 + 1; x <= len / 2 - 1 + 1e-6; x += (len - 2) / 3) meshBox(g, new THREE.BoxGeometry(0.35, TOPY + 1.4 - PY, 0.35), steelMat, [x, (PY + TOPY + 1.4) / 2, s * 6.9]);
    }
    meshBox(g, new THREE.BoxGeometry(len + 1, 0.5, 15), kit.mat(0x7d8f88), [0, TOPY + 1.6, 0]);
    const rf = prismGeo(15, 2.4, len + 1); rf.rotateY(Math.PI / 2); meshBox(g, rf, kit.mat(0x6c8a80), [0, TOPY + 1.85, 0]);
    g.userData = { li, M, yaw, len, x: M.x };
    return g;
  });

  // ---------------- Gus, rivets, snail ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const hammer = new THREE.Group(); head.add(hammer);
  meshBox(hammer, new THREE.BoxGeometry(0.62, 0.06, 0.06), kit.mat(0xa77b4f), [0.66, 0.12, 0]);
  meshBox(hammer, new THREE.BoxGeometry(0.14, 0.34, 0.14), kit.mat(0x55595e), [0.98, 0.1, 0]);
  const BT = TOPY + 0.4;                     // top of Gus's beam
  const beamPt = n => LG.P.clone().addScaledVector(LG.N, n).setY(BT);
  const RIV = []; for (let n = -3.3; n <= 1.5 + 1e-6; n += 0.6) RIV.push(n);
  const SNN = 2.1;                           // the "rivet" that is a snail
  const rivetIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x4b7366, { roughness: 0.5 }), RIV.length * 3);
  { let i = 0; for (const n of RIV) for (const a of [-0.4, 0, 0.4]) { const p = beamPt(n).addScaledVector(LG.T, a); _o.position.copy(p); _o.rotation.set(0, 0, 0); _o.scale.set(1, 0.8, 1); _o.updateMatrix(); rivetIM.setMatrixAt(i++, _o.matrix); } }
  world.add(rivetIM);
  const snail = new THREE.Group(); snail.position.copy(beamPt(SNN)); snail.rotation.y = Math.atan2(LG.N.z, -LG.N.x); world.add(snail);  // local +x points toward Gus (-N)
  const shell = meshBox(snail, new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x4b7366, { roughness: 0.5 }), [0, 0, 0]);
  const swirl = meshBox(snail, new THREE.TorusGeometry(0.06, 0.015, 6, 16), kit.mat(0x6b5a44), [0, 0.06, 0]); swirl.rotation.x = Math.PI / 2; swirl.visible = false;
  const sBody = meshBox(snail, new THREE.SphereGeometry(0.06, 10, 8), kit.mat(0xc9b38c), [0, 0.03, 0]); sBody.scale.set(1.8, 0.6, 0.9);
  const stalks = [-1, 1].map(s => { const st = new THREE.Group(); st.position.set(0.12, 0.05, s * 0.025); snail.add(st); meshBox(st, new THREE.CylinderGeometry(0.008, 0.01, 1, 5).translate(0, 0.5, 0), kit.mat(0xc9b38c), [0, 0, 0]); meshBox(st, new THREE.SphereGeometry(0.018 / 0.16, 8, 6), kit.mat(0x161616), [0, 1, 0]).scale.set(0.16, 1, 0.16); st.rotation.z = -0.35; st.rotation.x = s * 0.25; return st; });
  // Gus's final post (riverside railing)
  const GF = { x: XF, z: rz(XF) + 10.3, top: G + 0.15 + 1.25 };
  {
    const pm = kit.mat(0xb9b2a4);
    for (let x = XF - 30; x <= XF + 30; x += 3) meshBox(world, new THREE.BoxGeometry(0.5, 1.25, 0.5), pm, [x, G + 0.15 + 0.625, rz(x) + 10.3]);
    for (let x = XF - 30; x < XF + 30; x += 3) kit.rod(world, [x, G + 1.0, rz(x) + 10.3], [x + 3, G + 1.0, rz(x + 3) + 10.3], 0.05, 0x40484a);
  }

  // ---------------- word times ----------------
  const wn = {
    taken: wAt(/^taken/i, 0, 3.6), floor: wAt(/^floor/i, 1, T0(1) + 1.8), dangling: wAt(/^dangl/i, 1, T1(1) - 1.0),
    viaduct: wAt(/^viaduct/i, 2, T0(2) + 2.4), wide: wAt(/^wide/i, 3, T0(3) + 1.5), flatten: wAt(/^flatten/i, 3, T0(3) + 2.2),
    river4: wAt(/^river/i, 4, T1(4) - 0.6), legs5: wAt(/^legs?/i, 5, T0(5) + 3.0), straddle: wAt(/^straddl/i, 5, T1(5) - 1.0),
    n12: wAt(/^(12|twelve)/i, 6, T0(6) + 0.1), four: wAt(/^four/i, 6, T0(6) + 1.3), hang: wAt(/^hang/i, 7, T1(7) - 1.0),
    single: wAt(/^single/i, 8, T0(8) + 0.5), wheels: wAt(/^wheel/i, 8, T0(8) + 2.0),
    curve: wAt(/^curve/i, 9, T0(9) + 2.4), outward: wAt(/^outward/i, 9, T1(9) - 0.6),
    pendulum: wAt(/^pendulum/i, 10, T0(10) + 2.2), banks: wAt(/^bank/i, 10, T1(10) - 0.8),
    hammer: wAt(/^hammer/i, 11, T0(11) + 2.2),
    then12: wAt(/^then/i, 12, T0(12) + 1.6), eyes: wAt(/^eyes/i, 12, T0(12) + 2.4), snail: wAt(/^snail/i, 12, T1(12) - 0.4),
    n10: wAt(/^(10|ten)/i, 13, T1(13) - 1.2), street: wAt(/^street/i, 14, T1(14) - 0.5),
    n1901: wAt(/^(1901|nineteen)/i, 15, T0(15) + 2.0), n13: wAt(/^(13|thirteen)/i, 15, T0(15) + 3.2), twenty: wAt(/^(20|twenty)/i, 15, T1(15) - 1.2),
    n80: wAt(/^(80|eighty)/i, 16, T0(16) + 2.0), stadium: wAt(/^stadium/i, 16, T1(16) - 0.8),
  };
  const pings = wAll(/^ping/i, 12); while (pings.length < 3) pings.push(T0(12) + 0.3 + pings.length * 0.4);
  const taps = []; for (let i = 0; i < 6; i++) taps.push(lerp(T0(11) + 0.45, T1(11) - 0.15, i / 5)); taps.push(...pings.slice(0, 3));
  const tapN = i => RIV[Math.min(i, RIV.length - 1)];
  const stnPop = (g, t) => { if (t >= T0(SN.daily)) return 1; if (t < T0(SN.finale)) return 0; return ease.back(clamp((t - wn.twenty + 0.6 - stations.indexOf(g) * 0.12) / 0.45)); };

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('NO ROOM LEFT', ORG), Math.min(1.0, wn.taken - 0.25), T0(1), 0, YA, 0.12);
  Hh(lbl('PACKED VALLEY', WRM), wn.floor - 0.2, T0(2), 0, YA, 0.11);
  Hh(lbl('...DANGLING?', YEL), wn.dangling - 0.1, T0(2), 0, YB, 0.11);
  Hh(lbl('VIADUCT?', WRM), wn.viaduct - 0.1, T0(3), 0, YA, 0.13);
  Hh(lbl('TOO WIDE', ORG), wn.wide - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('FLATTENED!', ORG), wn.flatten - 0.05, T0(4), 0, YB, 0.12);
  Hh(lbl('THE RIVER', BLU), wn.river4 - 0.15, T0(5), 0, YA, 0.13);
  Hh(lbl('A-SHAPED LEGS', GRN), wn.legs5 - 0.1, T0(6), 0, YA, 0.11);
  Hh(lbl('FEET ON THE BANKS', WRM), wn.straddle - 0.1, T0(6), 0, YB, 0.1);
  Hh(lbl('12 M UP', YEL), wn.n12 - 0.05, T0(7), 0, YA, 0.14);
  Hh(lbl('= 4 STOREYS', WRM), wn.four - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('HANG IT!', YEL), wn.hang - 0.1, T0(8), 0, YA, 0.14);
  Hh(lbl('ONE RAIL', YEL), wn.single - 0.1, T0(9), 0, YA, 0.13);
  Hh(lbl('WHEELS ON TOP', WRM), wn.wheels - 0.1, T0(9), 0, YB, 0.11);
  Hh(lbl('CURVE AHEAD', WRM), wn.curve - 0.15, T0(10), 0, YA, 0.12);
  Hh(lbl('PUSHED OUT', ORG), wn.outward - 0.1, T0(10), 0, YB, 0.12);
  Hh(lbl('PENDULUM', YEL), wn.pendulum - 0.1, T0(11), 0, YA, 0.13);
  Hh(lbl('BANKS ITSELF', GRN), wn.banks - 0.1, T0(11), 0, YB, 0.12);
  Hh(lbl('RIVET CHECK', WRM), wn.hammer - 0.1, T0(12), 0, YA, 0.11);
  Hh(kit.bubble(scene, 'Not a rivet!', [0, 0, 0], 1), wn.snail + 0.05, T0(13), -0.4, 0.62, 0.12);
  Hh(lbl('~10 KM OVER WATER', BLU), wn.n10 - 0.1, T0(14), 0, YA, 0.1);
  Hh(lbl('OVER THE STREET', WRM), wn.street - 0.15, T0(15), 0, YA, 0.11);
  Hh(lbl('OPENED 1901', YEL), wn.n1901 - 0.1, wn.n13 - 0.1, 0, YA, 0.12);
  Hh(lbl('~13 KM LONG', WRM), wn.n13 - 0.1, T0(16), 0, YA, 0.12);
  Hh(lbl('20 STATIONS', YEL), wn.twenty - 0.1, T0(16), 0, YB, 0.12);
  Hh(lbl('~80,000 A WEEKDAY', YEL), wn.n80 - 0.1, T0(17), 0, YA, 0.1);
  Hh(lbl('= 1 PACKED STADIUM', WRM), wn.stadium - 0.1, T0(17), 0, YB, 0.1);
  Hh(lbl('SUSPENSION RAILWAY'), T0(17) + 0.3, END + 1, 0, 1.3, 0.09);
  Hh(lbl('Wuppertal, Germany', WRM), T0(17) + 0.8, T0(18), 0, 0.86, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);
  const pingS = pings.slice(0, 3).map(t => { const s = kit.label(world, 'ping!', [0, 0, 0], 0.16, { color: YEL }); s.visible = false; return { s, t }; });
  // pendulum arc + plumb line (S10)
  const arc = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.06, 6, 40, 0.62), new THREE.MeshBasicMaterial({ color: 0xffd34a })); world.add(arc); arc.visible = false;
  const plumb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })); world.add(plumb); plumb.visible = false;

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const heroHead = t => {
    if (t < T0(1)) return SH.hook + 12 * t;
    if (t < T0(SN.rail)) return SH.s7;
    if (t < T0(SN.curve)) return SH.s8 + 2.5 * (t - T0(SN.rail));
    if (t < T0(SN.gag1)) return SH.s9 + 8 * (t - T0(SN.curve));
    if (t < T0(SN.follow)) return SH.hook + 12 * (t - T0(SN.reveal));
    return SH.s18 + 9 * (t - T0(SN.follow));
  };
  const heroVel = t => t < T0(1) ? 12 : t < T0(SN.rail) ? 0 : t < T0(SN.curve) ? 2.5 : t < T0(SN.gag1) ? 8 : t < T0(SN.follow) ? 12 : 9;
  const dropK = t => t < T0(SN.twist) ? 1 : prog(t, wn.hang - 0.7, 1.3, ease.inOut);
  const heroOn = t => t < T0(1) || (t >= T0(SN.twist) && t < T0(SN.gag1)) || t >= T0(SN.reveal);
  const ambientOn = t => t < T0(1) || t >= T0(SN.curve);
  const indexOf = (arr, t) => arr.filter(x => x <= t).length;

  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 260; scene.fog.far = 950;
    wTex.offset.set(-t * 0.02, t * 0.004);
    const fx = t < T0(1) ? 40 : t < T0(2) ? -380 : t < T0(4) ? -240 : t < T0(5) ? -110 : t < T0(SN.curve) ? 0 : t < T0(SN.gag1) ? -90 : t < T0(SN.zig) ? -20 : t < T0(SN.street) ? -100 : t < T0(SN.finale) ? 350 : t < T0(SN.daily) ? -40 : t < T0(SN.reveal) ? 190 : t < T0(SN.follow) ? 40 : XF + 20;
    focusSun(fx, 0, base(fx));

    FACT.forEach((f, fi) => { for (let p = 0; p < PUFF; p++) { const u = ((t * 0.18 + p / PUFF + fi * 0.13) % 1); _o.position.set(f.ch.x + u * 10, f.ch.top + u * 22, f.ch.z + u * 3); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1.6 + u * 4.5); _o.updateMatrix(); smoke.setMatrixAt(fi * PUFF + p, _o.matrix); } });
    smoke.instanceMatrix.needsUpdate = true;
    vehicles.forEach(o => { const x = vX(o, t), z = o.zc(x) + o.n, a = Math.atan(o.zc === rz ? (rz(x + 0.5) - rz(x - 0.5)) : dbase(x)); o.g.position.set(x, G + 0.06, z); o.g.rotation.y = o.d > 0 ? -a : Math.PI - a; });
    peds.forEach(o => { const x = pedPos(o, t); o.p.position.set(x, G + 0.05 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.zc(x) + o.n); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; });

    // naive viaduct + squash + dust
    const vOn = t >= T0(SN.naive) && t < T0(SN.river);
    viaduct.visible = vOn;
    if (vOn) { viaduct.position.y = 40 * (1 - prog(t, wn.viaduct - 0.55, 0.5, ease.in)); viaduct.userData.train.position.x = lerp(VIA.x0 + 40, VIA.x1 - 6, prog(t, wn.viaduct, T1(SN.wide) - wn.viaduct, ease.linear)); }
    const sq = t >= T0(SN.wide) && t < T0(SN.river) ? prog(t, wn.flatten - 0.15, 0.45, ease.in) : 0;
    squashGrp.scale.y = t >= T0(SN.river) ? Math.max(0.05, ease.back(clamp((t - T0(SN.river) - 0.1) / 0.5))) : Math.max(0.05, 1 - 0.95 * sq);
    footprint.visible = t >= wn.wide - 0.2 && t < T0(SN.river);
    if (footprint.visible) footprint.material.opacity = 0.3 + 0.2 * Math.sin(t * 9);
    const dk = t - wn.flatten - 0.1, dOn = dk > 0 && t < T0(SN.river);
    dustP.forEach((d, i) => { if (!dOn) { dust.setMatrixAt(i, ZERO); return; } const u = clamp(dk / 1.6); _o.position.set(d.x + Math.cos(d.a) * u * 9, G + 1 + u * (3 + d.s * 5), d.z + Math.sin(d.a) * u * 6); _o.rotation.set(i, i, 0); _o.scale.setScalar((1.2 + d.s * 2) * (1 - u * 0.6)); _o.updateMatrix(); dust.setMatrixAt(i, _o.matrix); });
    dust.instanceMatrix.needsUpdate = true;

    setFrame(t);
    [legIM, beamIM, girdIM, railIM, webIM, plinthIM].forEach(m => { m.visible = frameOn(t); });
    // ghost house for scale
    ghost.visible = t >= T0(SN.up12) && t < T0(SN.twist);
    if (ghost.visible) { ghostFloors.forEach((m, i) => { const k = ease.back(clamp((t - wn.four + 0.5 - i * 0.18) / 0.3)); m.scale.set(1, Math.max(0.01, k), 1); m.visible = k > 0.01; }); const kr = ease.back(clamp((t - wn.four + 0.5 - 4 * 0.18) / 0.3)); ghostRoof.scale.setScalar(Math.max(0.01, kr)); ghostRoof.visible = kr > 0.01; }

    // trains
    trains.forEach(tr => {
      let on_ = tr.hero ? heroOn(t) : ambientOn(t), sH, vel = tr.v;
      if (tr.hero) { sH = heroHead(t); vel = heroVel(t); }
      else { sH = tr.s0 + tr.dir * tr.v * t; if (on_ && heroOn(t) && tr.j === 0) { const L = tracks[0].L, dd = Math.abs(((sH - heroHead(t)) % L + L * 1.5) % L - L / 2); if (dd < 45) on_ = false; } }
      const L = tracks[tr.j].L, sm = ((sH % L) + L) % L; if (!tr.hero && (sm < 30 || sm > L - 30)) on_ = false;
      tr.secs.forEach(g => { g.visible = on_; });
      if (!on_) return;
      placeTrain(tr, sH, vel, tr.hero && t >= T0(SN.curve) && t < T0(SN.gag1) ? 1.15 : 1);
      const k = tr.hero ? dropK(t) : 1;
      tr.secs.forEach(g => { g.userData.swingG.position.set(0, lerp(4.6, 0, k), -3.2 * Math.sin(k * Math.PI)); g.userData.arm.visible = k > 0.85; });
    });
    arc.visible = plumb.visible = t >= T0(SN.swing) && t < T0(SN.gag1) && hero.secs[0].visible;
    if (arc.visible) {
      const g = hero.secs[0], k = prog(t, T0(SN.swing) + 0.1, 0.5, ease.out);
      arc.position.copy(g.position); arc.rotation.set(0, g.rotation.y + Math.PI / 2, 0); arc.rotateZ(-Math.PI / 2 - 0.31); arc.scale.setScalar(Math.max(0.01, k));
      plumb.position.copy(g.position); plumb.scale.set(1, Math.max(0.01, 4.3 * k), 1);
    }

    stations.forEach(g => { const k = stnPop(g, t); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
    // stadium rises, houses under it sink, the crowd fills it
    const sk = t >= T0(SN.daily) && t < T0(SN.reveal) ? prog(t, T0(SN.daily) + 0.1, 0.7, ease.back) : 0;
    stadium.visible = sk > 0.01; stadium.scale.set(1, Math.max(0.01, sk), 1);
    stadHouses.scale.y = Math.max(0.02, 1 - prog(t, T0(SN.daily), 0.35, ease.in) * (t < T0(SN.reveal) ? 1 : 0));
    stadHouses.visible = stadHouses.scale.y > 0.03;
    crowdIM.count = Math.floor(crowdIM.userData.n * prog(t, wn.n80 - 0.4, 1.6, ease.inOut));

    // rivets / snail
    const gagOn = t >= T0(SN.gag1) && t < T0(SN.zig);
    const eyeK = prog(t, wn.eyes - 0.35, 0.5, ease.back);
    sBody.position.set(0.05 + 0.1 * eyeK, 0.03, 0); sBody.visible = eyeK > 0.02;
    stalks.forEach((st, i) => { st.scale.set(1, Math.max(0.01, 0.16 * eyeK), 1); st.visible = eyeK > 0.02; st.rotation.z = -0.35 + 0.08 * Math.sin(t * 7 + i); });
    shell.position.y = 0.012 * eyeK; swirl.visible = eyeK > 0.5;
    pingS.forEach((p, i) => { const k = clamp((t - p.t) / 0.45); p.s.visible = gagOn && t >= p.t && k < 1; if (p.s.visible) { const pt = beamPt(tapN(6 + i)); p.s.position.set(pt.x, pt.y + 0.3 + 0.3 * k, pt.z); const e = ease.back(Math.min(1, k * 3)); p.s.scale.set(p.s.userData.baseScale.x * e, p.s.userData.baseScale.y * e, 1); } });

    // ---- Gus ----
    let gOn = false;
    hammer.visible = false;
    if (gagOn) {
      gOn = true; hammer.visible = true; fold(); gus.scale.setScalar(GS);
      const ti = indexOf(taps, t);
      const gF = ti >= taps.length ? (t >= wn.then12 ? SNN - 0.55 - 0.15 * prog(t, wn.eyes - 0.1, 0.4, ease.out) : tapN(taps.length - 1) - 0.42) : tapN(ti) - 0.42;
      const prevN = ti === 0 ? tapN(0) - 1.02 : ti >= taps.length ? tapN(taps.length - 1) - 0.42 : tapN(ti - 1) - 0.42;
      const tPrev = ti === 0 ? T0(SN.gag1) : taps[ti - 1];
      const hopK = ti >= taps.length ? (t >= wn.then12 ? prog(t, wn.then12, 0.35) : 1) : clamp((t - tPrev - 0.05) / 0.22);
      const nPos = lerp(prevN, gF, ease.inOut(hopK));
      const p = beamPt(nPos); gus.position.set(p.x, BT + Math.sin(Math.PI * hopK) * 0.08, p.z);
      if (t >= wn.eyes - 0.1) gus.position.y += 0.18 * Math.sin(Math.PI * prog(t, wn.eyes - 0.1, 0.4, ease.linear));
      gus.rotation.set(0, Math.atan2(-LG.N.z, LG.N.x), 0);
      let nod = 0;
      for (const tp of taps) { const d = t - tp; if (d > -0.18 && d < 0.12) nod = Math.max(nod, d < 0 ? 1 + d / 0.18 : 1 - d / 0.12); }
      const raise = t >= wn.then12 && t < wn.eyes - 0.1 ? prog(t, wn.then12 + 0.3, 0.3) : 0;
      const startle = t >= wn.eyes - 0.1 ? prog(t, wn.eyes - 0.1, 0.25, ease.out) : 0;
      head.rotation.set(0, startle * 0.6, -0.72 * nod + 0.35 * raise + startle * 0.45);
      if (startle > 0) wings.forEach(c => { c.rotation.x = (0.75 - 0.9 * Math.sin(Math.PI * clamp((t - wn.eyes) / 0.5))) * c.userData.side; });
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.set(GF.x, GF.top + 0.5 * Math.sin(landK * Math.PI), GF.z + 2.0 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(-0.42, -0.1, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const R = (x, n, y) => [x, y, rz(x) + n];
  const B = (x, n, y) => [x, y, base(x) + n];
  const hp = () => hero.secs[0].position;
  // low over the river, gliding against a hanging train that swoops overhead (opening and golden echo)
  const riverRun = (u, gold) => { const x = lerp(108, 34, gold ? ease.cruise(u) : u), y = lerp(4.6, 5.4, u) + 0.15 * Math.sin(u * 9); return { pos: B(x, 1.2, y), look: B(x - 30, -1.4, lerp(10.5, 11.8, u)) }; };

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.8 : 1, hk = t < T0(2) ? 2.4 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(2)) cam.rotateZ(0.13 * Math.sin(t * 4.4)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 frame 1 mid-action: the hanging train swoops overhead between the legs (flash-forward)
    .follow(T0(0), (t, u) => riverRun(u, false), { fov: 68, push: 0, drift: 0 })
    // S1 fast and low down a packed back lane, rising to show the crowded valley
    .follow(T0(1), (t, u) => { const x = lerp(-462, -330, u * 0.8 + 0.2 * ease.smooth(u)), y = G + 2.3 + 9 * ease.inOut(u) + 0.2 * Math.sin(t * 2.6); return { pos: [x, y, LANE(x) + 0.5 * Math.sin(t * 2.1)], look: [x + 18, G + 2.2 + 6 * u, LANE(x + 18) - 6 * u] }; }, { fov: 70 })
    // S2-S3 the naive viaduct drops in over the houses, then the row below gets flattened
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), x = lerp(-322, -236, k); return { pos: [x, lerp(30, 21, k), -10], look: [x + 30, lerp(9, 6, k), -48] }; }, { fov: 64 })
    // S4 rise up and follow the free strip: the river
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), x = lerp(-170, -120, k); return { pos: R(x, -3, lerp(9, 42, ease.inOut(u))), look: R(x + lerp(40, 90, k), 0, 1) }; }, { fov: 66, push: 0, drift: 0 })
    // S5 A-frame legs pop up along the river
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), x = lerp(-90, -20, k); return { pos: R(x, 40, 30), look: R(x + 46, 0, 9) }; }, { fov: 64 })
    // S6 low over the water under the legs; a ghost 4-storey house rises beside a leg
    .follow(T0(6), (t, u) => { const k = ease.cruise(u), x = lerp(-22, 4, k); return { pos: R(x, 1.2, lerp(2.4, 3.6, k)), look: [GHP.x, lerp(4, 9, ease.inOut(u)), rz(GHP.x) - 1] }; }, { fov: 66, push: 0, drift: 0 })
    // S7 the twist: a car on top of the rail swings down and hangs underneath
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), p = hp(); return { pos: B(p.x + lerp(-9, -3, k), 17, lerp(15.5, 12.5, k)), look: [p.x + 4, lerp(13.5, 11, ease.inOut(u)), base(p.x) - 2.4] }; }, { fov: 58, push: 0, drift: 0 })
    // S8 close on the bogie: wheels rolling on the single rail
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), p = hp(); return { pos: B(p.x + lerp(5.5, 1.0, k), -7.6, RY + 1.0), look: [p.x + 3.0, RY + 0.1, base(p.x) - 2.4] }; }, { fov: 52, push: 0, drift: 0 })
    // S9-S10 face-on as the hanging car comes round the bend and swings out
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), p = hp(), x = lerp(-63, -54, k); return { pos: B(x, 1.2, 6.2), look: [p.x + 4, lerp(10.5, 10.2, k), base(p.x + 4) - 1.4] }; }, { fov: 52, push: 0, drift: 0 })
    // S11-S12 Gus's rivet inspection on the cross beam (side-on, tracking him)
    .follow(T0(11), (t, u) => { const n = (gus.visible ? gus.position.clone().sub(LG.P).dot(LG.N) : -3.6) + 0.35, k = ease.cruise(u); const P = beamPt(n).addScaledVector(LG.T, lerp(3.0, 2.4, k)), L = beamPt(n + 0.3); return { pos: [P.x, BT + lerp(0.85, 0.7, k), P.z], look: [L.x, BT + 0.25, L.z] }; }, { fov: 38, push: 0, drift: 0 })
    // S13 high fly-along: the frame zig-zags with the river
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), x = lerp(-230, -120, k); return { pos: R(x, -44, 58), look: R(x + 110, 0, 8) }; }, { fov: 62, push: 0.04 })
    // S14 the last stretch: over a street with traffic underneath
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), x = lerp(330, 352, k); return { pos: B(x, 3.6, 6.4), look: B(x + 30, -1, 10.5) }; }, { fov: 64 })
    // S15 sweep along the line while the stations pop in
    .follow(T0(15), (t, u) => { const k = ease.cruise(u), x = lerp(-120, -10, k); return { pos: R(x, -70, lerp(50, 40, k)), look: R(x + 80, 0, 8) }; }, { fov: 60 })
    // S16 a packed stadium rises in the valley next to the line
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, -0.35, k); return { pos: [STAD.x + Math.sin(a) * 120, lerp(62, 52, k), STAD.z - Math.cos(a) * 95 + 40], look: [STAD.x - 10, 6, STAD.z + 30] }; }, { fov: 62 })
    // S17 golden hour: the opening shot again, train swooping overhead
    .follow(T0(17), (t, u) => riverRun(u, true), { fov: 66, push: 0, drift: 0 })
    // S18 Gus on the riverside post, camera gliding toward / alongside him, train behind over the water
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.top + 2.15;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.taken, wn.viaduct, wn.flatten, wn.n12, wn.hang, wn.single, wn.pendulum, wn.snail, wn.n10, wn.n1901, wn.twenty, wn.n80, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.viaduct - 0.05, type: 'thud' }, { t: wn.flatten + 0.25, type: 'thud' });
  taps.forEach(tp => sfx.push({ t: tp, type: 'ding' }));
  sfx.push({ t: wn.hang + 0.5, type: 'thud' }, { t: wn.n1901, type: 'ding' }, { t: wn.twenty, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const segDist = (p, A, Bv) => { const ab = Bv.clone().sub(A), ap = p.clone().sub(A), u = clamp(ap.dot(ab) / ab.lengthSq()); return ap.sub(ab.multiplyScalar(u)).length(); };
  const _inv = new THREE.Matrix4();
  const blocked = (p, t) => {
    if (inRiver(p.x, p.z) ? p.y < WY + 0.6 : p.y < groundAt(p.x, p.z) + 0.6) return 'ground';
    for (const b of blockers) if (p.x > b.x0 - 0.5 && p.x < b.x1 + 0.5 && p.z > b.z0 - 0.5 && p.z < b.z1 + 0.5 && p.y < (b.squash ? G + (b.top - G) * squashGrp.scale.y : b.stad ? G + (b.top - G) * stadHouses.scale.y : b.top) + 0.5) return 'house';
    if (frameOn(t)) {
      for (const m of legMembers) if (legShow(m.li, t) > 0.01 && segDist(p, m.A, m.B) < m.r / 2 + 0.6) return 'leg';
      for (let li = 0; li < legs.length; li++) { const L = legs[li]; if (legShow(li, t) > 0.85 && Math.abs(p.y - TOPY) < 1.0 && segDist(p, L.P.clone().addScaledVector(L.N, -5).setY(TOPY), L.P.clone().addScaledVector(L.N, 5).setY(TOPY)) < 1.1) return 'beam'; }
      for (const sg of segs) if (segShow(sg, t) > 0.01 && p.y > RY - 0.8 && p.y < GB1 + 0.5 && segDist(V3(p.x, RY, p.z), sg.A, sg.B) < 1.1) return 'girder';
    }
    for (const tr of trains) for (const g of tr.secs) if (g.visible) { g.updateMatrixWorld(); const q = p.clone().applyMatrix4(_inv.copy(g.matrixWorld).invert()); q.sub(g.userData.swingG.position); if (Math.abs(q.x) < 6.6 && q.y > -4.4 && q.y < 1.3 && Math.abs(q.z) < 1.9) return 'car'; }
    for (const g of stations) if (g.visible) { const q = p.clone().sub(g.position).applyAxisAngle(V3(0, 1, 0), -g.rotation.y); if (Math.abs(q.x) < g.userData.len / 2 + 1 && Math.abs(q.z) < 8.2 && q.y > TOPY + 0.8 && q.y < TOPY + 4.8) return 'station roof'; for (const s of [-1, 1]) if (Math.abs(q.x) < g.userData.len / 2 + 0.6 && Math.abs(q.z - s * 5.4) < 2.3 && q.y > RY - 4.6 && q.y < RY - 3.6) return 'platform'; }
    if (stadium.visible && ((p.x - STAD.x) / (STAD.rx + 2)) ** 2 + ((p.z - STAD.z) / (STAD.rz + 2)) ** 2 < 1 && p.y < G + STAD.h + 2) return 'stadium';
    if (ghost.visible && p.distanceTo(V3(GHP.x, 6, rz(GHP.x))) < 6.5) return 'ghost';
    if (viaduct.visible && p.x > VIA.x0 - 2 && p.x < VIA.x1 + 2 && p.z > VIA.z0 - 1 && p.z < VIA.z1 + 1 && p.y < viaduct.position.y + 15) return 'viaduct';
    for (const o of vehicles) { const x = vX(o, t), z = o.zc(x) + o.n; if (Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 2 && p.y < G + 2.4) return 'vehicle'; }
    if (gus.visible && p.distanceTo(gus.position) < 1.4 * gus.scale.x) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if ([16, 19.5].some(x => Math.abs(x - t) < 0.026)) console.error('DBG', t.toFixed(2), camera.position.toArray().map(v=>v.toFixed(1)).join(','), viaduct.visible, viaduct.position.y, JSON.stringify(wn));
    if (why) { nBlk++; if (nBlk < 60) console.error(`wuppertal: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`wuppertal: camera check done, ${nBlk} blocked samples`);
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const lg = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = lg.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`wuppertal: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

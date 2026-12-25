// Trollstigen — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, setInst, makePath, segBox, bus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // =============== layout ===============
  // Cliff slope y = -1.3 z from the valley floor (z = 0) to the plateau rim (y = 108, z = -83).
  const SL = 1.3, TOP = 108, zOf = y => -y / SL;
  const FX = 52;                                     // Stigfossen channel x
  const XL = -50, XR = 38, X6 = 105;                 // hairpin x positions (V6 reaches past the falls)
  const V = [];
  for (let i = 0; i <= 12; i++) {
    const y = i < 12 ? 9 * i : TOP;
    const x = i === 12 ? 30 : i === 6 ? X6 : (i % 2 === 0 ? XR : XL);
    V.push(V3(x, y, zOf(y)));
  }
  const RW = 4.0;                                    // road width
  const approach = [V3(30, 0, 260), V3(32, 0, 40)];
  const plateau = [V3(30, TOP, -112), V3(22, TOP, -300)];
  const mainPts = [...approach, ...V, ...plateau].map(v => [v.x, v.y, v.z]);
  const road = makePath(mainPts);
  const sOfV = i => road.cum[2 + i];                 // arc length at hairpin vertex i

  // legs + crossing points over the falls
  const legs = [];
  for (let i = 0; i < 12; i++) {
    const a = V[i], b = V[i + 1], d = b.clone().sub(a);
    const dp = V3(d.x, 0, d.z).normalize();
    let n = V3(-dp.z, 0, dp.x); if (n.z < 0) n.negate();          // downhill horizontal normal
    const cross = [];
    if ((a.x - FX) * (b.x - FX) < 0) {
      const u0 = (FX - 3.8 - a.x) / d.x, u1 = (FX + 3.8 - a.x) / d.x;
      cross.push(Math.min(u0, u1), Math.max(u0, u1));
    }
    legs.push({ i, a, b, d, dp, n, len: d.length(), plan: Math.hypot(d.x, d.z), cross });
  }
  const at = (leg, u) => leg.a.clone().addScaledVector(leg.d, u);
  const bridges = legs.filter(l => l.cross.length).map(l => {
    const u = (FX - l.a.x) / l.d.x; return { leg: l, u, p: at(l, u) };
  });

  // =============== terrain ===============
  const nz = (x, z) => Math.sin(x * 0.13 + z * 0.07) * 0.5 + Math.sin(x * 0.051 - z * 0.11 + 1.3) * 0.7 + Math.sin(x * 0.29 + z * 0.23) * 0.25;
  const peaks = [[-170, -210, 250, 70], [175, -190, 260, 70], [10, -360, 230, 90], [-75, -300, 190, 55], [100, -330, 200, 60], [-190, -40, 215, 60], [205, -40, 200, 55]];
  function natural(x, z) {
    let y;
    if (z > 0) y = -0.3 - 0.25 * (0.5 + 0.5 * Math.sin(x * 0.07) * Math.sin(z * 0.05));
    else if (-z * SL >= TOP) y = TOP - 0.3 - 0.6 * (0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.04));
    else y = clamp(-z * SL, 0, TOP) + nz(x, z) * 1.2 * sm(0, 6, -z * SL) * sm(0, 6, TOP + z * SL);
    const sx = x < 0 ? sm(85, 150, -x) : sm(122, 185, x);
    const wall = sx * (165 + 30 * nz(x * 0.4, z * 0.4)) * (z < 120 ? 1 : sm(420, 120, z));
    y = Math.max(y, wall);
    for (const [px, pz, h, s] of peaks) y = Math.max(y, h * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (2 * s * s)) + nz(x, z) * 2);
    // river channel (Stigfossen and the valley river)
    const dx = Math.abs(x - FX);
    if (dx < 3) y -= 2.2 * (1 - (dx / 3) ** 2);
    return y;
  }
  const segs = [];  // [a, b] road centre lines for cutting shelves
  for (let i = 0; i < mainPts.length - 1; i++) segs.push([V3(...mainPts[i]), V3(...mainPts[i + 1])]);
  const discs = V.slice(1, 12).map(v => ({ c: V3(v.x + Math.sign(v.x) * 1.4, v.y, v.z), r: 3.7 }));
  function cut(x, z) {
    let y = natural(x, z);
    for (const [a, b] of segs) {
      const abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz;
      const u = clamp(((x - a.x) * abx + (z - a.z) * abz) / l2);
      const px = a.x + abx * u, pz = a.z + abz * u, d = Math.hypot(x - px, z - pz);
      if (d < 3.0) y = Math.min(y, a.y + (b.y - a.y) * u - 0.5);
    }
    for (const dc of discs) if (Math.hypot(x - dc.c.x, z - dc.c.z) < dc.r + 0.8) y = Math.min(y, dc.c.y - 0.5);
    for (const br of bridges) if (Math.abs(x - FX) < 3.6 && Math.abs(z - br.p.z) < 3.0) y = Math.min(y, br.p.y - 6.2);
    return y;
  }
  const colorFn = (c, y, steep, x, z) => {
    const dx = Math.abs(x - FX);
    if (y > 168) c.set(0xf4f6f8);
    else if (dx < 2.4 && z < 300) c.set(0x6d7378);
    else if (z > 2 && y < 2) c.set(((Math.floor(x / 22) + Math.floor(z / 30)) & 1) ? 0x96c96c : 0x86bd62);
    else if (steep > 1.9) c.set(y > 120 ? 0x8f8c86 : 0x878279);
    else if (y >= TOP - 1.5 && y < 125) c.set(nz(x * 2, z * 2) > 0.4 ? 0x9a978f : 0x98a585);
    else c.set(nz(x * 1.7, z * 1.7) > 0.55 ? 0x948f86 : (y > 125 ? 0x8f9a80 : 0x7fae5e));
  };
  const DET = [-84, -98, 126, 22];
  const inDet = (x, z, m = 0) => x > DET[0] + m && x < DET[2] - m && z > DET[1] + m && z < DET[3] - m;
  const outer = terrain(scene, [-420, -470, 420, 380], 6, (x, z) => natural(x, z) - (inDet(x, z, 0.5) ? 8 : 0), colorFn);
  const terNat = terrain(scene, DET, 0.9, natural, colorFn);
  const terCut = terrain(scene, DET, 0.9, cut, colorFn);
  terCut.visible = false;
  const terMats = [outer.material, terNat.material, terCut.material];

  // =============== water: Stigfossen + river ===============
  const wc = document.createElement('canvas'); wc.width = 64; wc.height = 256;
  { const g = wc.getContext('2d'); g.fillStyle = '#9fd0e8'; g.fillRect(0, 0, 64, 256); const r = rng(9);
    for (let k = 0; k < 60; k++) { g.fillStyle = r() < 0.6 ? 'rgba(255,255,255,0.85)' : 'rgba(210,236,248,0.9)'; g.fillRect(r() * 64, r() * 256, 2 + r() * 5, 20 + r() * 60); } }
  const wtex = new THREE.CanvasTexture(wc); wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping; wtex.colorSpace = THREE.SRGBColorSpace;
  const waterMat = new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.3, emissive: 0x5a8fa8, emissiveIntensity: 0.35, transparent: true, opacity: 0.95 });
  {
    const pos = [], uv = [], idx = []; let len = 0, prevY = 1e9, prev = null;
    for (let z = -320, k = 0; z <= 300; z += 0.7, k++) {
      let y = cut(FX, z) + 0.4; if (z > -300) y = Math.min(y, prevY + 0.05); prevY = y;
      const p = V3(FX, y, z); if (prev) len += p.distanceTo(prev); prev = p;
      const hw = z > 2 ? 3.4 : 2.6;
      pos.push(FX - hw, y, z, FX + hw, y, z); uv.push(0, len / 7, 1, len / 7);
      if (k) { const b = (k - 1) * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; scene.add(m);
  }
  // spray puffs at the foot of the falls and in the gorges under the bridges
  const sprayMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, roughness: 1 });
  const sprayList = [], rS = rng(21);
  const sprayAt = (x, y, z, n, s) => { for (let k = 0; k < n; k++) sprayList.push({ base: [x + (rS() - 0.5) * 5, y + rS() * 1.5, z + (rS() - 0.5) * 5], s, ph: rS() * 6 }); };
  sprayAt(FX, 0.2, 2, 14, 1.4);
  bridges.forEach(br => sprayAt(FX, br.p.y - 5.8, br.p.z + 2, 6, 0.55));
  const spray = inst(scene, sprayMat, sprayList.map(o => ({ p: o.base, s: [o.s, o.s, o.s] })), new THREE.IcosahedronGeometry(1, 0), false);
  on(t => { sprayList.forEach((o, k) => { const ph = (t * 0.9 + o.ph) % 1; const s = o.s * (0.5 + ph); setInst(spray, k, [o.base[0], o.base[1] + ph * 2.2, o.base[2]], [s, s, s]); }); spray.instanceMatrix.needsUpdate = true; wtex.offset.y = t * 0.9; });

  // =============== roads ===============
  const asphalt = kit.mat(0x4b4f55, { unique: true, roughness: 0.9 });
  const stoneMat = kit.mat(0xa39d92, { unique: true, roughness: 0.95 });
  const dashMat = kit.mat(0xf1ede4, { unique: true });
  for (let i = 0; i < 2; i++) segBox(scene, mainPts[i], mainPts[i + 1], RW, 0.8, asphalt);      // valley approach
  segBox(scene, [V[12].x, V[12].y, V[12].z], [plateau[0].x, plateau[0].y, plateau[0].z], RW, 0.8, asphalt);
  segBox(scene, [plateau[0].x, plateau[0].y, plateau[0].z], [plateau[1].x, plateau[1].y, plateau[1].z], RW, 0.8, asphalt);
  // leg decks: pieces [u0,u1], bridge pieces flagged
  const legPieces = [];
  legs.forEach(l => {
    const cuts = [0, ...l.cross, 1];
    for (let k = 0; k < cuts.length - 1; k++) {
      const u0 = cuts[k], u1 = cuts[k + 1], isBridge = l.cross.length && k === 1;
      const a = at(l, u0), b = at(l, u1);
      const m = segBox(scene, [a.x, a.y, a.z], [b.x, b.y, b.z], RW, 0.7, asphalt);
      legPieces.push({ m, leg: l, u0, u1, isBridge });
    }
  });
  const discMeshes = discs.map(dc => { const m = new THREE.Mesh(new THREE.CylinderGeometry(dc.r, dc.r, 0.7, 20), asphalt); m.position.set(dc.c.x, dc.c.y - 0.35, dc.c.z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  // centre dashes (instanced)
  const dashList = [];
  legs.forEach(l => { for (let u = 0.04; u < 0.96; u += 4 / l.len) { if (l.cross.length && u > l.cross[0] && u < l.cross[1]) continue; const p = at(l, u); dashList.push({ p: [p.x, p.y + 0.03, p.z], s: [0.18, 0.05, 1.6], r: Math.atan2(l.dp.x, l.dp.z), leg: l.i, u }); } });
  const dashes = inst(scene, dashMat, dashList, null, false);

  // retaining walls: stone blocks under the downhill edge of each leg (stacked in S8)
  const wallList = [];
  legs.forEach(l => {
    const step = 1.7 / l.plan;
    for (let u = step / 2; u < 1; u += step) {
      const dv = Math.min(u, 1 - u) * l.plan;
      if (dv < 4.2) continue;
      const p = at(l, u);
      if (l.cross.length && Math.abs(p.x - FX) < 4.4) continue;
      const rows = dv < 9 ? 1 : dv < 18 ? 2 : 3;
      for (let row = 0; row < rows; row++) {
        const c = p.clone().addScaledVector(l.n, RW / 2 + 0.45);
        wallList.push({ p: [c.x, p.y - 0.55 - row * 1.3, c.z], s: [0.95, 1.25, 1.62], r: Math.atan2(l.dp.x, l.dp.z), c: [0xa39d92, 0x9a9488, 0xaea89c, 0x8f897e][(Math.round(u * 97) + row) % 4], leg: l.i, u, row, rows, guard: false });
      }
      if (Math.round(u / step) % 2 === 0) { const c = p.clone().addScaledVector(l.n, RW / 2 + 0.45); wallList.push({ p: [c.x, p.y + 0.45, c.z], s: [0.8, 0.7, 0.8], r: Math.atan2(l.dp.x, l.dp.z), c: 0xd8d3c8, leg: l.i, u, row: -1, rows: 1, guard: true }); }
    }
  });
  const wallMat = kit.mat(0xffffff, { unique: true, roughness: 0.95 });
  const walls = inst(scene, wallMat, wallList);
  const discWalls = discs.map(dc => { const m = new THREE.Mesh(new THREE.CylinderGeometry(dc.r + 0.3, dc.r + 0.6, 4.5, 20), stoneMat); m.position.set(dc.c.x, dc.c.y - 0.7 - 2.25, dc.c.z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  let wallMode = null;
  function setWalls(t) {
    const t0 = T0(8);
    const mode = t < t0 ? 'off' : t > t0 + 4 ? 'on' : 'anim';
    if (mode !== 'anim' && mode === wallMode) return; wallMode = mode;
    wallList.forEach((o, k) => {
      const ta = t0 + 0.25 + o.u * 2.3 + (o.guard ? 0.6 : (o.rows - 1 - o.row) * 0.32) + (o.leg % 3) * 0.08;
      const kk = mode === 'off' ? 0 : mode === 'on' ? 1 : prog(t, ta, 0.35, ease.out);
      const s = kk > 0.001 ? 1 : 0.0001;
      setInst(walls, k, [o.p[0], o.p[1] + (1 - kk) * 7, o.p[2]], [o.s[0] * s, o.s[1] * s, o.s[2] * s], o.r);
    });
    walls.instanceMatrix.needsUpdate = true;
  }

  // =============== stone bridges over the falls (built in S12) ===============
  const bridgeObjs = bridges.map((br, bi) => {
    const l = br.leg, g = new THREE.Group();
    const xa = l.d.clone().normalize(), ya = V3(0, 1, 0).sub(xa.clone().multiplyScalar(xa.y)).normalize(), za = xa.clone().cross(ya);
    g.matrixAutoUpdate = true; g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, ya, za));
    g.position.copy(br.p); scene.add(g);
    const blocks = [], add = (s, p, rz = 0, c = 0xa39d92) => { const m = kit.box(g, s, c, p, { center: true, unique: true }); m.rotation.z = rz; blocks.push(m); return m; };
    const R = 3.0, cy = -4.4;
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) add([1.6, 1.5, 5.6], [sx * 3.7, cy - 0.75 - k * 1.5, 0], 0, 0x958f84);     // piers
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; add([1.25, 0.85, 5.6], [Math.cos(a) * (R + 0.42), cy + Math.sin(a) * (R + 0.42), 0], a - Math.PI / 2, k % 2 ? 0xb2ab9f : 0x9e988c); }
    for (let x = -4.0; x <= 4.01; x += 1.0) for (let y = cy + 0.5; y < -0.4; y += 1.0) if (Math.hypot(x, y - cy) > R + 0.95) add([0.98, 0.98, 5.6], [x, y, 0], 0, (Math.round(x * 3 + y * 5) & 1) ? 0xa7a195 : 0x9b9589);
    const deck = add([8.4, 0.7, 4.4], [0, -0.35, 0], 0, 0x4b4f55);
    // downhill parapet (Gus perches here)
    const side = za.z > 0 ? 1 : -1;
    for (let x = -3.9; x <= 3.91; x += 1.3) add([1.2, 0.8, 0.5], [x, 0.4, side * 2.45], 0, 0xd8d3c8);
    for (let x = -3.9; x <= 3.91; x += 1.3) add([1.2, 0.8, 0.5], [x, 0.4, -side * 2.45], 0, 0xd8d3c8);
    blocks.forEach(m => (m.visible = false));
    return { g, blocks, side, br, za };
  });

  // =============== valley, plateau context ===============
  const rT = rng(31), treeList = [];
  const nearRoad = (x, z, r) => segs.some(([a, b]) => { const abx = b.x - a.x, abz = b.z - a.z, u = clamp(((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)); return Math.hypot(x - a.x - abx * u, z - a.z - abz * u) < r; }) || discs.some(dc => Math.hypot(x - dc.c.x, z - dc.c.z) < dc.r + 2);
  for (let n = 0; n < 2600 && treeList.length < 620; n++) {
    const x = -130 + rT() * 270, z = -80 + rT() * 330;
    const y = cut(x, z);
    if (y > 72 || Math.abs(x - FX) < 6 || nearRoad(x, z, 4.6) || (x < -80 && z > -70 && z < -18) || (x > 54 && x < 95 && z > -48 && z < -8 && y > 15)) continue;
    if (z > 4 && rT() < 0.45) continue;
    if (z < 0 && x > -40 && x < 110 && y > 3 && y < 70 && rT() < 0.35) continue;
    const s = 0.8 + rT() * 0.9;
    treeList.push({ x, y, z, s });
  }
  // close rows of trees along the approach road (hook shot)
  for (let z = 50; z < 250; z += 5.5) for (const x of [23.5, 40.5]) if (rT() < 0.85) treeList.push({ x: x + (rT() - 0.5) * 2, y: -0.3, z: z + rT() * 2, s: 0.9 + rT() * 0.5 });
  inst(scene, kit.mat(P.trunk), treeList.map(o => ({ p: [o.x, o.y + 0.8 * o.s, o.z], s: [0.5 * o.s, 1.6 * o.s, 0.5 * o.s] })), new THREE.CylinderGeometry(0.3, 0.4, 1, 6));
  inst(scene, kit.mat(0xffffff), treeList.map((o, k) => ({ p: [o.x, o.y + (1.6 + 2.6) * o.s, o.z], s: [2.0 * o.s, 5.2 * o.s, 2.0 * o.s], r: k, c: [0x4f8a4a, 0x5d9952, 0x467d43][k % 3] })), new THREE.ConeGeometry(1, 1, 7));
  // boulders on the slopes
  const rockList = [], rR = rng(77);
  for (let n = 0; n < 900 && rockList.length < 160; n++) { const x = -90 + rR() * 210, z = -95 + rR() * 110, y = cut(x, z); if (nearRoad(x, z, 4) || Math.abs(x - FX) < 4) continue; const s = 0.6 + rR() * 1.6; rockList.push({ p: [x, y + s * 0.3, z], s: [s, s * 0.7, s], r: rR() * 6, c: 0x8d8981 }); }
  inst(scene, kit.mat(0xffffff, { unique: true }), rockList, new THREE.DodecahedronGeometry(1, 0));
  // farm houses in the valley (red / white with dark roofs)
  const houses = [[60, 70, 0.3], [70, 95, 1.2], [8, 110, 0.1], [-10, 60, 1.5], [12, 160, 0.6], [72, 150, -0.4], [-30, 130, 0.9], [56, 210, 0.2]];
  houses.forEach(([x, z, r], k) => {
    const g = new THREE.Group(); g.position.set(x, -0.3, z); g.rotation.y = r; scene.add(g);
    kit.box(g, [9, 4.5, 6], k % 3 === 1 ? 0xf1ede4 : 0xb5452f, [0, 0, 0]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 9.6, 3), kit.mat(0x3a3f47)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.scale.set(1, 1, 0.9); roof.position.y = 6.2; roof.castShadow = true; g.add(roof);
  });
  // plateau: visitor centre + parked cars + people
  const vc = new THREE.Group(); vc.position.set(-2, TOP - 0.3, -118); scene.add(vc);
  kit.box(vc, [34, 5, 12], 0xd9d4cb, [0, 0, 0]); kit.box(vc, [34.2, 2.2, 12.2], 0x7fa6c2, [0, 1.6, 0], { roughness: 0.25 }); kit.box(vc, [36, 0.6, 14], 0x6d6a66, [0, 5, 0]);
  for (let k = 0; k < 8; k++) kit.car(scene, [10 + k * 3, TOP - 0.3, -130], P.cars[k % P.cars.length], Math.PI / 2);
  const plateauPeople = kit.crowd(scene, 26, [-22, -108, 18, -96], TOP - 0.3, 41);

  // =============== the naive straight ramp (S1-S3) ===============
  const RA = V3(0, 0.3, 6), RB = V3(0, TOP + 3, -82);
  const ramp = segBox(scene, [RA.x, RA.y, RA.z], [RB.x, RB.y, RB.z], 7, 2.0, asphalt); ramp.visible = false;
  const rampDir = RB.clone().sub(RA).normalize(), rampLen = RA.distanceTo(RB);
  const rampCars = [0, 1, 2].map(k => { const g = new THREE.Group(); kit.car(g, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e][k], -Math.PI / 2); scene.add(g); g.visible = false; return g; });

  // =============== traffic ===============
  const mkCar = (color, s = 1) => { const g = new THREE.Group(); const c = kit.car(g, [0, 0, 0], color, -Math.PI / 2); c.scale.setScalar(s); scene.add(g); g.visible = false; return g; };
  const placeOn = (o, s, y = 0) => { const p = road.at(s), a = road.at(s + 3), b = road.at(s - 3); o.position.set(p.x, p.y + y, p.z); const dir = a.sub(b); o.lookAt(p.x + dir.x, p.y + y + dir.y, p.z + dir.z); };
  const sV0 = sOfV(0), sV5 = sOfV(5), sTop = sOfV(12);
  // valley cars (hook): drive toward the cliff and queue at the foot
  const valleyCars = [0, 1, 2, 3, 4, 5].map(k => ({ g: mkCar(P.cars[k]), s0: 30 + k * 26 }));
  // modern traffic on the bends
  const traffic = Array.from({ length: 16 }, (_, k) => ({ g: mkCar(P.cars[k % P.cars.length]), s0: k * (sTop - sV0) / 16, v: 9 }));
  // 1930s cars on the lower bends (S9)
  const oldCars = Array.from({ length: 7 }, (_, k) => ({ g: mkCar([0x2b2b2b, 0x3a3f47, 0x5a3b2e, 0x1f3a5a][k % 4]), s0: k * (sV5 - sV0) / 7 }));
  const tour = bus(kit, scene); tour.visible = false;

  // =============== S6/S8 props: debris, blasts, workers ===============
  const L3 = legs[3], L2 = legs[2];
  const debMat = kit.mat(0x7d786f);
  const debris = Array.from({ length: 10 }, (_, k) => { const m = kit.box(scene, [0.5, 0.4, 0.5], 0, [0, 0, 0], { material: debMat, center: true }); m.visible = false; return m; });
  const warn = kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false; warn.name = 'warn';
  const edgeCar = mkCar(0x6cc3a0);
  const puffMats = [], puffs = [];
  for (let k = 0; k < 12; k++) {
    const l = legs[1 + (k % 4)], u = 0.15 + ((k * 0.37) % 0.7), p = at(l, u).addScaledVector(l.n, -(RW / 2 + 1.2));
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xcfc8bd, { unique: true, transparent: true, opacity: 0.9 }));
    m.position.copy(p); m.visible = false; scene.add(m); puffs.push({ m, t: 0.15 + k * 0.3, p });
  }
  const workers = Array.from({ length: 8 }, (_, k) => { const p = at(L2, 0.25 + k * 0.07).addScaledVector(L2.n, -0.6 + (k % 2) * 1.0); const w = kit.person(scene, [p.x, p.y, p.z], 1.15); w.visible = false; return w; });

  // =============== Gus gag props (S13-S14) ===============
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const lowB = bridgeObjs[0];
  const parapetW = (bo, x) => bo.g.localToWorld(V3(x, 0.8, bo.side * 2.45));
  scene.updateMatrixWorld(true);
  const gusSpot = parapetW(lowB, 0.4);
  const tourist = kit.person(scene, [0, 0, 0], 1.15); tourist.visible = false;
  const touristSpot = lowB.g.localToWorld(V3(-1.8, 0, -0.6));
  tourist.position.copy(touristSpot);
  const phone = kit.box(tourist, [0.35, 0.55, 0.08], 0x222222, [0.0, 1.25, 0.45]);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })); flash.visible = false; scene.add(flash);
  const splash = Array.from({ length: 26 }, (_, k) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + (k % 3) * 0.08, 0), kit.mat(0xe9f6fc, { unique: true, transparent: true, opacity: 0.85 })); m.visible = false; scene.add(m); return m; });
  const drips = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), kit.mat(0x6fb3d2)); m.visible = false; scene.add(m); return m; });
  const soggy = kit.bubble(scene, 'Not cool.', [0, 0, 0], 1.0); soggy.visible = false; soggy.name = 'soggy';

  // =============== winter (S15-S16) ===============
  const snowList = [], rN = rng(55);
  for (let k = 0; k < 500; k++) snowList.push({ x: (rN() - 0.5) * 120, y: rN() * 60, z: (rN() - 0.5) * 120, ph: rN() });
  const snowMesh = inst(scene, kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 }), snowList.map(o => ({ p: [o.x, o.y, o.z], s: [0.25, 0.25, 0.25] })), new THREE.OctahedronGeometry(1, 0), false);
  snowMesh.visible = false;
  const avaList = [], rA = rng(88);
  for (let k = 0; k < 90; k++) avaList.push({ x: -28 + rA() * 40, lag: rA() * 0.9, s: 1.5 + rA() * 2.5, ry: rA() * 6 });
  const ava = inst(scene, kit.mat(0xdfe6ee, { unique: true }), avaList.map(o => ({ p: [o.x, 0, 0], s: [o.s, o.s, o.s] })), new THREE.IcosahedronGeometry(1, 0));
  ava.visible = false;
  const gate = new THREE.Group(); gate.position.set(32, 0, 36); scene.add(gate);
  kit.box(gate, [0.5, 2.2, 0.5], 0xd9d4cb, [-3, -0.3, 0]); kit.box(gate, [0.5, 2.2, 0.5], 0xd9d4cb, [3, -0.3, 0]);
  const boom = new THREE.Group(); boom.position.set(-3, 1.7, 0); gate.add(boom);
  for (let k = 0; k < 6; k++) kit.box(boom, [1.0, 0.35, 0.35], k % 2 ? 0xffffff : 0xe8402f, [0.5 + k * 1.0, 0, 0], { center: true });
  gate.visible = false;
  const queue = [0, 1, 2].map(k => mkCar(P.cars[k + 3]));

  // =============== rockfall (S17) ===============
  const rocks = Array.from({ length: 6 }, (_, k) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), kit.mat(0x6a665f, { unique: true })); m.castShadow = true; m.visible = false; scene.add(m); return { m, x: -30 + k * 11, t: 0.3 + k * 0.75 }; });
  const dust = rocks.map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xd7cfc2, { unique: true, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); return m; });

  // =============== rock-protection crews (S18) ===============
  const NET = { x0: -112, x1: -84, z0: -66, z1: -22 };
  const netG = (() => {
    const nx = 28, nzn = 30, pos = [], uv = [], idx = [];
    for (let j = 0; j <= nzn; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(NET.x0, NET.x1, i / nx), z = lerp(NET.z0, NET.z1, j / nzn);
      pos.push(x, cut(x, z) + 0.5, z); uv.push(i / 3, j / 3);
    }
    // order triangles top-down (high y first) so drawRange reveals the net downward
    const rowsArr = [];
    for (let j = 0; j < nzn; j++) { const row = []; for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; row.push(a, c, b, b, c, d); } rowsArr.push({ y: pos[(j * (nx + 1) + nx / 2) * 3 + 1], row }); }
    rowsArr.sort((A, B) => B.y - A.y).forEach(r => idx.push(...r.row));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const nc = document.createElement('canvas'); nc.width = nc.height = 64;
  { const g = nc.getContext('2d'); g.strokeStyle = '#d7dde2'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.closePath(); g.stroke(); }
  const ntex = new THREE.CanvasTexture(nc); ntex.wrapS = ntex.wrapT = THREE.RepeatWrapping;
  const net = new THREE.Mesh(netG, new THREE.MeshStandardMaterial({ map: ntex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.5 }));
  net.visible = false; scene.add(net);
  const climbers = [0, 1, 2, 3].map(k => {
    const x = lerp(NET.x0 + 4, NET.x1 - 4, k / 3), z = -40 + (k % 2) * 8, y = cut(x, z);
    const p = kit.person(scene, [x + 1.0, y + 0.6, z], 1.7); p.rotation.z = -0.5;
    const helmet = kit.box(p, [0.5, 0.25, 0.5], 0xf2b632, [0, 1.62, 0]);
    const rope = kit.rod(scene, [x + 1.0, y + 2.4, z], [x - 18, cut(x - 18, z) + 0.5, z - 4], 0.12, 0xff6b3d);
    p.visible = rope.visible = false; return { p, rope, y, x, z };
  });

  // =============== viewing platform (S19) ===============
  const PX = -25, PY = TOP + 0.3, PZ0 = -88;
  const plat = new THREE.Group(); scene.add(plat);
  const corten = kit.mat(0x9a4e2b, { roughness: 0.8 });
  kit.box(plat, [4.2, 0.6, 17], 0, [0, -0.6, 8.5], { material: corten });
  kit.box(plat, [0.3, 1.2, 17], 0, [-2.1, 0, 8.5], { material: corten }); kit.box(plat, [0.3, 1.2, 17], 0, [2.1, 0, 8.5], { material: corten });
  kit.box(plat, [4.2, 1.3, 0.2], 0x9fd0e8, [0, 0, 17], { transparent: true, opacity: 0.5, roughness: 0.1 });
  kit.box(plat, [3.2, 2.6, 2.2], 0, [0, -3.4, 2], { material: corten });
  plat.position.set(PX, PY, PZ0); plat.visible = false;
  const platPeople = [0, 1, 2, 3, 4].map(k => { const p = kit.person(plat, [(k % 2 ? 0.9 : -0.9), 0.0, 1 + k * 2.6], 1.1); return p; });
  kit.box(scene, [4, 0.5, 26], 0xb8b2a6, [PX, TOP - 0.5, PZ0 - 13]);      // path from the visitor centre

  // =============== labels (HUD, out of the caption band) ===============
  const L = (text, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; return s; };
  const hudItems = [];
  const hudL = (spr, t0, t1, sx, sy, frac, popDelay = 0) => { hudItems.push({ spr, t0, t1, sx, sy, frac, popDelay }); return spr; };
  hudL(L('WAY TOO STEEP', { color: '#ff6b4a' }), T0(3) + 0.4, T0(4), 0, 0.72, 0.07);
  const bendNum = Array.from({ length: 11 }, (_, k) => L(String(k + 1)));
  const bendT = k => T0(4) + 0.4 + (k + 1) * 0.3;
  bendNum.forEach((s, k) => hudL(s, bendT(k), k < 10 ? bendT(k + 1) : T0(5), 0, 0.72, 0.12, k === 10 ? 0.0 : -1));
  hudL(L('HAIRPIN BENDS'), bendT(0), T0(5), 0, 0.42, 0.05);
  hudL(L('~10% GRADE'), T0(5) + 1.0, T0(6), 0, 0.72, 0.08);
  hudL(L('1936'), T0(9) + 2.2, T0(10), 0, 0.72, 0.12);
  hudL(L('ROAD OPENS'), T0(9) + 2.2, T0(10), 0, 0.42, 0.05);
  hudL(L('STONE ARCH BRIDGE'), T0(12) + 1.2, T0(13), 0, -0.72, 0.06);
  hudL(L('CLOSED ALL WINTER', { color: '#ff5a3c', stroke: '#ffffff' }), T0(16) + 2.6, T0(17), 0, 0.72, 0.075);
  hudL(L('2024'), T0(17) + 1.6, T0(18), 0, 0.74, 0.1);
  hudL(L('6 ROCKFALLS IN 10 DAYS'), T0(17) + 2.6, T0(18), 0, 0.44, 0.05);
  hudL(L('SECURING THE CLIFF'), T0(18) + 0.6, T0(19), 0, -0.72, 0.055);
  hudL(L('~200 m DROP'), T0(19) + 2.4, T0(20), 0, 0.72, 0.08);
  hudL(L('TROLLSTIGEN'), T0(20) + 0.5, T0(21), 0, 0.70, 0.11);
  hudL(L('Norway · 1936'), T0(20) + 1.0, T0(21), 0, 0.43, 0.05);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); nextB.visible = false; nextB.name = 'next';

  // =============== helpers ===============
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 40, z); sun.position.set(x + 120, 240, z + 140); };
  const gusFlyPath = makePath([[gusSpot.x + 30, gusSpot.y + 16, gusSpot.z + 22], [gusSpot.x + 10, gusSpot.y + 4, gusSpot.z + 8], [gusSpot.x, gusSpot.y, gusSpot.z]]);
  const finalPath = makePath([[legs[2].a.x - 10, 22, 2], [0, 40, -22], [-10, 70, -40], [-18, 95, -60], [PX, PY + 1.2, PZ0 + 15.5]]);

  // =============== timeline ===============
  on(t => {
    focusSun(t >= T0(18) && t < T0(19) ? -60 : 0, t >= T0(18) && t < T0(19) ? -30 : -30);
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    const winter = t >= T0(15) && t < T0(17) ? prog(t, T0(15) + 0.2, 1.6) : 0;
    if (t < T0(20) - 0.2) hemi.intensity = 1.5 - 0.35 * winter;
    terMats.forEach(m => { m.emissive.setRGB(0.78, 0.82, 0.86); m.emissiveIntensity = winter * 0.32; });
    asphalt.emissive.setRGB(0.9, 0.93, 0.96); asphalt.emissiveIntensity = winter * 0.5;
    wallMat.emissive.setRGB(0.8, 0.84, 0.88); wallMat.emissiveIntensity = winter * 0.6;

    // terrain: natural slope until the bends are cut (S4)
    terNat.visible = t < T0(4); terCut.visible = !terNat.visible;

    // valley cars (S0) — drive in and queue at the cliff foot
    valleyCars.forEach((c, k) => {
      c.g.visible = t < T0(4);
      const stopAt = road.cum[1] - 4 - k * 6.5;
      const s = Math.min(stopAt, c.s0 + t * 14);
      placeOn(c.g, s, 0.05);
    });

    // S1-S3 ramp
    const rampOn = t >= T0(1) && t < T0(4) + 0.4;
    ramp.visible = rampOn;
    if (rampOn) { const g = prog(t, T0(1) + 0.1, 2.2, ease.out) * (1 - prog(t, T0(4), 0.4)); ramp.scale.z = Math.max(0.001, rampLen * g); }
    rampCars.forEach((c, k) => {
      c.visible = t >= T0(2) - 0.2 && t < T0(4);
      if (!c.visible) return;
      const up = prog(t, T0(2) - 0.2 + k * 0.25, 1.2, ease.out) * 14;
      const back = t > T0(3) ? Math.pow(Math.max(0, t - T0(3) - k * 0.15), 2) * 7 : 0;
      const s = Math.max(1 + k * 5.5 - k * 5.5, 2 + k * 5.5 + up - back);
      const p = RA.clone().addScaledVector(rampDir, s); p.y += 0.05;
      c.position.copy(p); c.lookAt(p.clone().add(rampDir));
      if (back > 0) { c.rotateZ(Math.sin((t - T0(3)) * 9 + k) * 0.25 * clamp(back / 6)); }
      if (s <= 2.01 && back > 0) { c.position.z += k * 4.5 + 2; c.position.x += (k - 1) * 3.5; c.rotation.set(0.2 * k, 1.2 * k, 0.3); c.position.y = 0.2 + k * 0.6; }
    });

    // S4 legs grow one by one
    const legK = i => (t < T0(4) ? 0 : prog(t, T0(4) + 0.4 + i * 0.3, 0.36, ease.out));
    legPieces.forEach(pc => {
      const k = legK(pc.leg.i);
      if (pc.isBridge && t < T0(12) + 1.6) { pc.m.visible = false; return; }
      const span = pc.u1 - pc.u0, f = clamp((k - pc.u0) / span);
      pc.m.visible = f > 0.001; pc.m.scale.z = Math.max(0.001, pc.m.userData.len * f);
    });
    discMeshes.forEach((m, k) => { const kk = legK(k); m.visible = kk > 0.98; });
    discWalls.forEach(m => (m.visible = t >= T0(8) + 0.4));
    dashes.visible = t >= T0(5) - 0.1;
    setWalls(t);

    // S5 bus climbs the first bends
    tour.visible = t >= T0(5) && t < T0(6);
    if (tour.visible) placeOn(tour, sV0 - 18 + (t - T0(5)) * 9.5, 0.05);

    // traffic (from S18 on) and 1930s cars (S9)
    traffic.forEach((c, k) => {
      c.g.visible = (t >= T0(18) && t < T0(19) + 0.01) || t >= T0(19);
      if (!c.g.visible) return;
      placeOn(c.g, sV0 + ((c.s0 + c.v * t) % (sTop - sV0)), 0.05);
    });
    oldCars.forEach(c => { c.g.visible = t >= T0(9) && t < T0(10); if (c.g.visible) placeOn(c.g, sV0 + ((c.s0 + 8 * t) % (sV5 - sV0 - 6)), 0.05); });

    // S6-S7: edge without support — pebbles tumble off a hanging leg
    const pL = at(L3, 0.45), eOn = t >= T0(6) && t < T0(8);
    edgeCar.visible = eOn;
    if (eOn) { placeOn(edgeCar, sOfV(3) + L3.len * 0.45 + (1 - prog(t, T0(6), 1.4, ease.out)) * 10 - 10, 0.05); edgeCar.position.addScaledVector(L3.n, 0.8); }
    debris.forEach((m, k) => {
      const tt = t - (T0(6) + 0.2 + k * 0.28) ; m.visible = eOn && tt > 0;
      if (!m.visible) return;
      const ttt = tt % 1.6, e = pL.clone().addScaledVector(L3.dp, (k - 5) * 1.6).addScaledVector(L3.n, RW / 2);
      m.position.set(e.x, e.y - 4.9 * ttt * ttt, e.z + ttt * 3.5); m.rotation.set(ttt * 7, ttt * 5, 0);
    });
    warn.position.copy(pL).addScaledVector(L3.n, 1.5); warn.position.y += 3.0; vis(warn, t, T0(6) + 0.5, T0(8)); if (warn.visible) kit.popScale(warn, prog(t, T0(6) + 0.5, 0.4, ease.back));

    // S8 blasts + workers
    puffs.forEach(o => { const tt = t - T0(8) - o.t; o.m.visible = tt > 0 && tt < 1.4; if (o.m.visible) { const s = 0.6 + tt * 3.2; o.m.scale.setScalar(s); o.m.material.opacity = 0.9 * (1 - tt / 1.4); o.m.position.set(o.p.x, o.p.y + 1 + tt * 2.5, o.p.z); } });
    workers.forEach((w, k) => { w.visible = t >= T0(8) && t < T0(9); w.position.y = at(L2, 0.25 + k * 0.07).y + Math.abs(Math.sin(t * 6 + k)) * 0.25; w.rotation.x = Math.sin(t * 6 + k) * 0.2; });

    // S12 bridges build block by block
    bridgeObjs.forEach((bo, bi) => {
      const n = bo.blocks.length;
      bo.blocks.forEach((m, k) => {
        const ta = T0(12) + 0.15 + bi * 0.5 + (k / n) * 1.5;
        if (t < ta) { m.visible = false; return; }
        kit.popScale(m, prog(t, ta, 0.3, ease.back));
      });
    });
    // car across the lower bridge (S12)
    const bCar = queue[0];
    if (t >= T0(10) && t < T0(13)) {
      bCar.visible = true;
      const sb = sOfV(5) + bridges[0].u * legs[5].len;
      const s = t < T0(12) + 2.4 ? sb - 14 + prog(t, T0(10), 1.2, ease.out) * 6 : sb - 8 + (t - T0(12) - 2.4) * 9;
      placeOn(bCar, s, 0.05);
    } else queue.forEach(c => (c.visible = false));
    if (t >= T0(16) && t < T0(17)) queue.forEach((c, k) => { c.visible = true; placeOn(c, road.cum[1] - 40 - k * 7 + (1 - prog(t, T0(16), 1.5, ease.out)) * 16, 0.05); });

    // S13-S14 Gus + photo + spray
    let gusOn = false;
    const wet = prog(t, T0(14) + 3.0, 0.3);
    if (t >= T0(13) && t < T0(15)) {
      gusOn = true; const k = prog(t, T0(13), 1.3, ease.out);
      const p = gusFlyPath.at(k * gusFlyPath.L); gus.position.copy(p);
      gus.rotation.set(0, lerp(Math.PI * 0.75, -Math.PI / 4, prog(t, T0(13) + 1.1, 0.4)) + (k > 0.98 ? Math.sin(t * 2.3) * 0.25 : 0), 0);
      gus.userData.flap(t, k < 0.98);
      // pose: puff chest, then soggy droop
      const pose = prog(t, T0(14) + 0.8, 0.4);
      gus.scale.set(1 + pose * 0.12 * (1 - wet), (1 + pose * 0.1) * (1 - 0.32 * wet), 1 + pose * 0.12 * (1 - wet) + wet * 0.12);
    }
    gus.visible = gusOn;
    tourist.visible = t >= T0(13) && t < T0(15);
    tourist.lookAt(gusSpot.x, tourist.position.y, gusSpot.z);
    const fl = t - (T0(14) + 1.7); flash.visible = fl > 0 && fl < 0.25; flash.position.copy(tourist.localToWorld(V3(0, 1.3, 0.6))); flash.scale.setScalar(1 + fl * 6);
    splash.forEach((m, k) => {
      const tt = t - (T0(14) + 2.75 + (k % 5) * 0.04); m.visible = tt > 0 && tt < 1.0 && t < T0(15);
      if (!m.visible) return;
      const a = k * 2.399, sp = 3 + (k % 4);
      m.position.set(gusSpot.x + Math.cos(a) * 0.8 + (lowB.za.x * lowB.side) * (2.4 - tt * sp * 0.5), gusSpot.y - 2.5 + tt * 7 - 6 * tt * tt, gusSpot.z + Math.sin(a) * 0.8 + (lowB.za.z * lowB.side) * (2.4 - tt * sp * 0.5));
    });
    drips.forEach((m, k) => { const tt = (t - T0(14) - 3.3 - k * 0.22); m.visible = tt > 0 && t < T0(15); if (m.visible) { const q = tt % 0.7; m.position.set(gusSpot.x + (k - 2.5) * 0.15, gusSpot.y + 0.4 - q * 1.6, gusSpot.z + 0.1); } });
    soggy.position.set(gusSpot.x + 0.5, gusSpot.y + 1.2, gusSpot.z); vis(soggy, t, T0(14) + 3.6, T0(15)); if (soggy.visible) kit.popScale(soggy, prog(t, T0(14) + 3.6, 0.4, ease.back));

    // S15-S16 snow + avalanche + gate
    snowMesh.visible = t >= T0(15) && t < T0(17);
    if (snowMesh.visible) {
      const c = camera.position;
      snowList.forEach((o, k) => { const y = ((o.y - t * 6 + 600) % 60); setInst(snowMesh, k, [c.x + o.x * 0.4 + Math.sin(t + k) * 0.5, c.y - 30 + y, c.z + o.z * 0.35 - 16], [0.3, 0.3, 0.3], t + k); });
      snowMesh.instanceMatrix.needsUpdate = true;
    }
    ava.visible = t >= T0(16) && t < T0(17);
    if (ava.visible) {
      avaList.forEach((o, k) => { const u = clamp((t - T0(16) - 0.3 - o.lag) / 3.8); const z = lerp(-84, 6, ease.in(u) * 0.6 + u * 0.4), y = Math.max(cut(o.x, z), 0) + o.s * 0.7; setInst(ava, k, [o.x, u > 0 ? y : -50, z], [o.s, o.s * 0.8, o.s], o.ry + t * 3, t * 2); });
      ava.instanceMatrix.needsUpdate = true;
    }
    gate.visible = t >= T0(15) && t < T0(17); boom.rotation.z = (1 - prog(t, T0(16) + 1.6, 0.8, ease.out)) * 1.3;

    // S17 rockfall
    rocks.forEach((r, k) => {
      const tt = t - T0(17) - r.t; r.m.visible = tt > 0 && t < T0(18);
      if (!r.m.visible) return;
      const u = clamp(tt / 2.6), z = lerp(-88, 8, u), base = Math.max(cut(r.x, z), 0);
      r.m.position.set(r.x + Math.sin(tt * 3 + k) * 2, base + 3 + Math.abs(Math.sin(tt * 5.5)) * 6 * (1 - u * 0.6), z); r.m.rotation.set(tt * 6, tt * 4, 0);
      const d = dust[k], dt = (tt * 5.5 / Math.PI) % 1; d.visible = r.m.visible && dt < 0.5; d.position.set(r.m.position.x, base + 0.8, z); d.scale.setScalar(1.2 + dt * 7); d.material.opacity = 0.7 * (1 - dt * 2);
    });
    if (t < T0(17) || t >= T0(18)) dust.forEach(d => (d.visible = false));

    // S18 crews + net
    net.visible = t >= T0(18) && t < T0(19);
    if (net.visible) netG.setDrawRange(0, Math.floor(prog(t, T0(18) + 0.3, D(18) * 0.8, ease.inOut) * netG.index.count / 6) * 6);
    climbers.forEach((c, k) => { c.p.visible = c.rope.visible = t >= T0(18) && t < T0(19); c.p.position.y = c.y + 0.6 + Math.abs(Math.sin(t * 3 + k)) * 1.6; c.p.rotation.y = t * 1.5 + k; });

    // S19 platform slides out, people walk on
    plat.visible = t >= T0(19);
    plat.position.z = PZ0 - 17 * (1 - prog(t, T0(19) + 0.3, 1.6, ease.out));
    platPeople.forEach((p, k) => { p.position.z = 1 + ((k * 2.6 + Math.max(0, t - T0(19) - 1.5) * 1.1) % 15); p.position.y = Math.abs(Math.sin(t * 7 + k)) * 0.08; });
    plateauPeople.forEach((p, k) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -22 + (((x0 + 22) + t * (1 + (k % 4) * 0.3)) % 40); });

    // S21 Gus flies up the bends to the platform
    if (t >= T0(21) - 0.05) {
      gus.visible = true; gus.scale.setScalar(1);
      const k = prog(t, T0(21), D(21) + 0.4, ease.linear); const p = finalPath.at(k * finalPath.L), q = finalPath.at(Math.min(finalPath.L, k * finalPath.L + 2));
      gus.position.copy(p); gus.lookAt(q); gus.rotateY(-Math.PI / 2); gus.userData.flap(t, k < 0.97);
    }
    nextB.position.set(PX + 0.6, PY + 3.4, PZ0 + 15.5);
    vis(nextB, t, T0(21) + 1.0, 1e9); if (nextB.visible) kit.popScale(nextB, prog(t, T0(21) + 1.0, 0.4, ease.back));
  });

  // =============== camera ===============
  const { Director } = anim;
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.42 }));
  const bp0 = bridges[0].p, bp1 = bridges[1].p;
  const busPos = () => tour.position;
  dir.add({ t0: 0, from: { pos: [35.5, 3.2, 175], look: [33, 3, 140] }, to: { pos: [36, 16, 58], look: [15, 55, -40] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(1), from: { pos: [105, 18, 70], look: [0, 30, -30] }, to: { pos: [42, 66, 30], look: [0, 62, -50] }, drift: 0.5 })
    .add({ t0: T0(2), from: { pos: [24, 44, 2], look: [0, 30, -22] }, to: { pos: [12, 7, 24], look: [0, 4, 0] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(4), from: { pos: [-70, 28, 120], look: [10, 48, -40] }, to: { pos: [75, 78, 105], look: [12, 56, -42] }, drift: 0.2 })
    .follow(T0(5), (t, u) => { const b = busPos(); return { pos: [b.x + 12 - u * 6, b.y + 7 + u * 2, b.z + 15 - u * 3], look: [b.x, b.y + 1.5, b.z] }; })
    .add({ t0: T0(6), from: { pos: [pL0().x + 26, pL0().y + 7, pL0().z + 20], look: [pL0().x, pL0().y - 1, pL0().z] }, to: { pos: [pL0().x - 8, pL0().y + 1, pL0().z + 10], look: [pL0().x - 4, pL0().y - 1.5, pL0().z] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(8), from: { pos: [18, 20, 8], look: [-2, 21, -16] }, to: { pos: [-14, 25, 4], look: [-10, 22, -17] }, drift: 0.1 })
    .add({ t0: T0(9), orbit: { center: [20, 0, -42], radius: 175, radius2: 140, height: 60, height2: 90, a0: -0.55, a1: 0.35, lookY: 48 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [bp0.x + 28, bp0.y + 9, bp0.z + 26], look: [bp0.x, bp0.y - 2, bp0.z] }, to: { pos: [bp0.x + 5, bp0.y - 1, bp0.z + 10], look: [bp0.x, bp0.y - 3, bp0.z] }, push: 0.06, drift: 0.5 })
    .add({ t0: T0(12), from: { pos: [bp0.x + 30, bp0.y - 3, bp0.z + 16], look: [bp0.x, bp0.y, bp0.z - 2] }, to: { pos: [bp0.x - 4, bp0.y + 8, bp0.z + 18], look: [bp0.x, bp0.y + 1, bp0.z - 2] }, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: [gusSpot.x + 11, gusSpot.y + 4.5, gusSpot.z + 9], look: [gusSpot.x, gusSpot.y + 0.4, gusSpot.z] }, to: { pos: [gusSpot.x + 2.6, gusSpot.y + 0.9, gusSpot.z + 3.4], look: [gusSpot.x, gusSpot.y + 0.6, gusSpot.z] }, push: 0, drift: 0.7 })
    .add({ t0: T0(15), from: { pos: [44, 4, 84], look: [20, 40, -40] }, to: { pos: [4, 42, 18], look: [-6, 52, -48] }, drift: 0.3 })
    .add({ t0: T0(17), from: { pos: [-34, 52, 26], look: [-6, 48, -44] }, to: { pos: [-14, 64, 16], look: [-2, 54, -46] }, drift: 0.15 })
    .add({ t0: T0(18), from: { pos: [-58, 54, 4], look: [-98, 62, -42] }, to: { pos: [-86, 70, -24], look: [-102, 68, -46] }, drift: 0.55 })
    .add({ t0: T0(19), from: { pos: [22, 88, -36], look: [PX, PY, PZ0 + 6] }, to: { pos: [-12, 106, -63], look: [PX, PY, PZ0 + 12] }, drift: 0.55 })
    .add({ t0: T0(20), from: { pos: [95, 28, 135], look: [10, 52, -40] }, to: { pos: [22, 56, 95], look: [5, 58, -42] }, drift: 0.2, push: 0.05 })
    .follow(T0(21), (t, u) => { const g = gus.position; return { pos: [g.x + 9 - u * 3, g.y + 3.5, g.z + 12 - u * 4], look: [g.x, g.y + 0.5, g.z] }; });
  function pL0() { return at(L3, 0.45); }

  // HUD overlays placed after the camera each frame
  dir.post.push((t, cam) => {
    hudItems.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      const k = h.popDelay < 0 ? 1 : prog(t, h.t0, 0.4, ease.back);
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, k);
    });
    [warn, soggy, nextB].forEach(s => avoidBand(cam, s));
  });

  // punch-zooms on punchlines + numbers
  const W = words || [];
  const atW = (re, after = 0) => (W.find(w => re.test(w.w) && w.s >= after) || {}).s;
  dir.punch([T0(2), T0(7), T0(11), atW(/^400/), atW(/^11/), atW(/^10%|^10$/, T0(5)), atW(/1936/), atW(/2024/), atW(/^200/), T0(14) + 2.75, T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let k = 0; k < 11; k += 2) sfx.push({ t: bendT(k), type: 'pop' });
  puffs.forEach((o, k) => k % 3 === 0 && sfx.push({ t: T0(8) + o.t, type: 'thud' }));
  [T0(3) + 0.4, T0(5) + 1.0, T0(9) + 2.2, T0(12) + 1.2, T0(17) + 1.6, T0(19) + 2.4, T0(20) + 0.5, T0(21) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(14) + 1.7, type: 'ding' }, { t: T0(14) + 2.75, type: 'whoosh' }, { t: T0(16) + 2.6, type: 'thud' });
  rocks.forEach(r => sfx.push({ t: T0(17) + r.t + 0.3, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (globalThis.__TS_LABELCHECK === true) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`trollstigen: ${legs.length} legs, ${wallList.length} wall blocks, ${treeList.length} trees, bridges ${bridges.map(b => b.p.y.toFixed(1)).join('/')}`);
  return { director: dir, update, sfx };
}

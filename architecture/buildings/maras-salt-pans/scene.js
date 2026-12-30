// Salineras de Maras: terraced salt pans in Peru's Sacred Valley. A warm salty spring on a bare Andean slope,
// the naive run-off, the slope carved into shallow mud-walled pools, a branching channel network, flooding a pool
// a few centimetres deep, sun and wind instead of firewood, the white crust, scraping and refilling, family pools,
// Gus's hillside crossword, and the patchwork reveal. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, instBoxes, withFollow, placeHud, headPivot, rockGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, spring: 1, naive: 2, runoff: 3, carve: 4, repeat: 5, one: 6, chan: 7, open: 8, depth: 9, fuel: 10, sunwind: 11, month: 12, scrape: 13, family: 14, gag1: 15, gag2: 16, inca: 17, patch: 18, reveal: 19, follow: 20 };

  // ---------------- terrain ----------------
  const G = 0.45, ZT0 = -23, RD = 2.3, NR = 20, ZT1 = ZT0 + NR * RD, PLAT = 20.25;
  const smin = (a, b, k) => (a + b - Math.sqrt((a - b) * (a - b) + k * k)) / 2;
  const smax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;
  const base = z => smax(smax(smin(PLAT, -G * z, 2), -27, 2), -27 + 0.5 * (z - 78), 2);
  const bowl = x => Math.min(55, 0.015 * Math.max(0, Math.abs(x) - 36) ** 2);
  const zoneMask = (x, z) => { const dx = Math.max(0, Math.abs(x) - 33), dz = Math.max(0, ZT0 - 1 - z, z - ZT1 - 1); return clamp(Math.hypot(dx, dz) / 5); };
  const noise = (x, z) => 0.38 * Math.sin(x * 0.21 + z * 0.13) + 0.27 * Math.sin(x * 0.37 - z * 0.29 + 1.3) + 0.16 * Math.sin(x * 0.71 + z * 0.53 + 2.1);
  const hT = (x, z) => base(z) + bowl(x) + noise(x, z) * zoneMask(x, z) * (z < -47 ? 0.6 : 1);
  {
    const W = 340, D = 470, geo = new THREE.PlaneGeometry(W, D, 170, 235); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -30);
    const p = geo.attributes.position, col = [], c = new THREE.Color();
    const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = hT(x, z); p.setY(i, y);
      const v = 0.94 + 0.06 * Math.sin(x * 1.7 + z * 2.3);
      if (z < -47 && Math.abs(x) < 70) { const f = hsh(Math.floor(x / 14), Math.floor((z + 3) / 10)); c.set(f < 0.3 ? 0x9aa45e : f < 0.55 ? 0xc8b46e : f < 0.8 ? 0xa99a68 : 0x8f9a58); }
      else if (z > 62 && z < 76) c.set(0x8ea25e);
      else if (y > 30) c.set(0xa08a6a);
      else c.set(zoneMask(x, z) < 0.5 ? 0xc6a27c : (hsh(Math.floor(x / 9), Math.floor(z / 9)) < 0.5 ? 0xbc9670 : 0xb08c64));
      c.multiplyScalar(v); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.receiveShadow = true; scene.add(m);
  }
  // river on the valley floor
  kit.box(scene, [340, 0.1, 5], 0x6fa9c4, [0, -27 + 0.05, 69]);

  // ---------------- distant mountains (snow caps) ----------------
  {
    const r = rng(91), list = [];
    for (let n = 0; n < 30; n++) {
      const a = n / 30 * Math.PI * 2 + r() * 0.15, R = 300 + r() * 240, h = 90 + r() * 140;
      list.push({ x: Math.sin(a) * R, z: -30 + Math.cos(a) * R * 0.9, h, rad: Math.min(h * (0.85 + r() * 0.4), R * 0.9 - 190) });
    }
    for (const o of [{ x: -160, z: -330, h: 210, rad: 190 }, { x: 120, z: -380, h: 250, rad: 210 }, { x: 0, z: -470, h: 280, rad: 230 }, { x: -60, z: 420, h: 200, rad: 170 }]) list.push(o);
    list.forEach((o, k) => {
      const g = new THREE.ConeGeometry(o.rad, o.h, 7, 4), p = g.attributes.position, col = [], c = new THREE.Color(), rj = rng(7 + k);
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), f = (y + o.h / 2) / o.h;
        if (f < 0.98) { p.setX(i, p.getX(i) * (0.9 + rj() * 0.2)); p.setZ(i, p.getZ(i) * (0.9 + rj() * 0.2)); p.setY(i, y + (rj() - 0.5) * o.h * 0.05); }
        c.set(f > 0.7 ? 0xf4f6f8 : f > 0.55 ? 0xb9b3aa : 0x8f8676); col.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.position.set(o.x, -30 + o.h / 2, o.z); scene.add(m);
    });
  }

  // ---------------- salt pans: rows of pools ----------------
  const rowTop = r => -G * (ZT0 + r * RD) + 0.06;
  const rowOf = z => Math.floor((z - ZT0) / RD);
  const rows = [], pools = [];
  const rP = rng(5);
  for (let r = 0; r < NR; r++) {
    const W = 24 + 5 * Math.sin(r * 0.45 + 0.5) + 2 * Math.sin(r * 1.3);
    const xL = -(W + 1.5 * Math.sin(r * 0.9)), xR = W + 1.5 * Math.cos(r * 0.8);
    const zb = ZT0 + r * RD, zf = zb + RD, y = rowTop(r);
    rows.push({ r, xL, xR, zb, zf, y });
    const sides = [[0.6, xR, 1], [-0.6, xL, -1]];
    for (const [a, b, sg] of sides) {
      let x = a; const forced = (r === 12 && sg < 0) ? [2.3, 2.3, 2.3, 2.3, 2.3, 2.3] : [];
      while (Math.abs(b - x) > 0.1) {
        let w = forced.length ? forced.shift() : 1.9 + rP() * 1.0;
        if (Math.abs(b - x) - w < 1.4) w = Math.abs(b - x);
        const x0 = sg > 0 ? x : x - w, x1 = sg > 0 ? x + w : x;
        pools.push({ r, x0, x1, zb, zf, y, cx: (x0 + x1) / 2, cz: (zb + zf) / 2, w: x1 - x0 });
        x += sg * w;
      }
    }
  }
  const SALT = [0xf7f5ef, 0xf3efe6, 0xf2d8a0, 0xe9cc98, 0xf3b5ad, 0xeaa79f, 0xd9b48a];
  pools.forEach((p, i) => {
    p.i = i; p.dist = Math.hypot(p.cx, (p.cz - ZT0) * 1.3);
    const k = rP(); p.fin = new THREE.Color(k < 0.42 ? SALT[0] : k < 0.58 ? SALT[1] : k < 0.74 ? SALT[2] : k < 0.82 ? SALT[3] : k < 0.9 ? SALT[4] : k < 0.95 ? SALT[5] : SALT[6]);
    p.jit = rP();
  });
  const findPool = (r, x) => pools.find(p => p.r === r && x >= p.x0 && x < p.x1);
  const HP = findPool(7, 4.2);                       // hero pool (flood, depth, scrape)
  const gagPools = [-13.25, -10.95, -8.65, -6.35].map(x => findPool(12, x));
  gagPools.forEach(p => p.fin.set(SALT[0]));
  [findPool(12, -15.5), findPool(12, -4.2)].forEach(p => p && p.fin.set(SALT[1]));
  const GF = { x: 12, r: 15 }; GF.y = rowTop(GF.r) + 0.28; GF.z = rows[GF.r].zf - 0.11;

  // timing of carving / flooding / salting per pool
  const tCarve4 = T0(SN.carve) + 0.5, tCarve5 = T0(SN.repeat) + 0.2;
  pools.forEach(p => {
    p.carveT = p.dist < 13 ? tCarve4 + p.dist / 13 * 2.6 + p.jit * 0.3 : tCarve5 + (p.dist - 13) / 40 * 3.2 + p.jit * 0.3;
    p.floodT = T0(SN.open) + 1.2 + p.dist * 0.07 + p.jit * 0.4;
    p.saltT = T0(SN.month) + 0.3 + p.dist * 0.05 + p.jit * 0.7;
  });

  const mudWall = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const platMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const N = pools.length, BOX = new THREE.BoxGeometry(1, 1, 1);
  const mkIM = (mat, n) => { const m = new THREE.InstancedMesh(BOX, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const platIM = mkIM(platMat, N), floorIM = mkIM(floorMat, N), fwIM = mkIM(mudWall, N), lwIM = mkIM(mudWall, N), rwIM = mkIM(mudWall, N);
  floorIM.castShadow = false;
  const strips = instBoxes(scene, platMat, rows.map(R => ({ p: [0, R.y - 1.6, (R.zb + R.zf) / 2], s: [1.2, 3.2, RD], c: 0xb8916b })));
  strips.visible = false;
  {
    const c = new THREE.Color();
    pools.forEach((p, i) => { platIM.setColorAt(i, c.set(0xb8916b).multiplyScalar(0.94 + p.jit * 0.08)); fwIM.setColorAt(i, c.set(0xd2b591)); lwIM.setColorAt(i, c.set(0xd2b591)); rwIM.setColorAt(i, c.set(0xd2b591)); floorIM.setColorAt(i, c.set(0xbf9f80)); });
    [platIM, fwIM, lwIM, rwIM, floorIM].forEach(m => m.instanceColor.needsUpdate = true);
  }
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const setI = (im, i, x, y, z, sx, sy, sz) => { _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.set(sx, sy, sz); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); };
  const carveK = (p, t) => t < p.carveT ? 0 : ease.out(clamp((t - p.carveT) / 0.45));
  let lastCarve = -1;
  const updPools = t => {
    const all = t >= tCarve5 + 5;
    if (all && lastCarve === 1) return; lastCarve = all ? 1 : 0;
    pools.forEach((p, i) => {
      const k = carveK(p, t);
      if (k <= 0) { [platIM, floorIM, fwIM, lwIM, rwIM].forEach(m => m.setMatrixAt(i, ZERO)); return; }
      const dy = -3.3 * (1 - k), y = p.y + dy;
      setI(platIM, i, p.cx, y - 1.6, p.cz, p.w, 3.2, RD);
      setI(floorIM, i, p.cx, y + 0.03, p.cz, p.w - 0.3, 0.06, RD - 0.3);
      setI(fwIM, i, p.cx, y + 0.14, p.zf - 0.11, p.w, 0.28, 0.22);
      setI(lwIM, i, p.x0 + 0.1, y + 0.14, p.cz, 0.2, 0.28, RD);
      setI(rwIM, i, p.x1 - 0.1, y + 0.14, p.cz, 0.2, 0.28, RD);
    });
    [platIM, floorIM, fwIM, lwIM, rwIM].forEach(m => m.instanceMatrix.needsUpdate = true);
  };
  const MUD = new THREE.Color(0xbf9f80), WATER = new THREE.Color(0x86bcc0), WET = new THREE.Color(0x9cc6c4), _c = new THREE.Color();
  const poolCol = (p, t) => {
    if (p === HP) return heroCol(t);
    if (t < p.floodT) return _c.copy(MUD);
    _c.copy(MUD).lerp(WATER, clamp((t - p.floodT) / 0.6));
    if (t >= T0(SN.sunwind) && t < p.saltT) { const s = 0.04 * Math.sin(t * 5 + p.i * 1.7); _c.offsetHSL(0, 0, s); }
    if (t >= p.saltT) _c.lerp(p.fin, ease.inOut(clamp((t - p.saltT) / 1.3)));
    return _c;
  };

  // ---------------- channels (main spine + a branch along every row's front wall) ----------------
  const chanMat = new THREE.MeshStandardMaterial({ color: 0x7fcbe6, emissive: 0x2f8db0, emissiveIntensity: 0.35, roughness: 0.4 });
  const chans = [];
  const tChan = T0(SN.chan) + 0.3;
  rows.forEach(R => {
    const sp = new THREE.Mesh(BOX, chanMat); scene.add(sp); chans.push({ m: sp, kind: 'spine', R, t: tChan + R.r * 0.1 });
    const dr = new THREE.Mesh(BOX, chanMat); scene.add(dr); chans.push({ m: dr, kind: 'drop', R, t: tChan + R.r * 0.1 + 0.08 });
    if (R.r < NR - 1) for (const sg of [-1, 1]) { const b = new THREE.Mesh(BOX, chanMat); scene.add(b); chans.push({ m: b, kind: 'branch', R, sg, t: tChan + R.r * 0.1 + 0.15 }); }
  });
  const updChans = t => chans.forEach(c => {
    const k = t < c.t ? 0 : ease.out(clamp((t - c.t) / (c.kind === 'branch' ? 0.9 : 0.25)));
    c.m.visible = k > 0.01; if (!c.m.visible) return;
    const R = c.R;
    if (c.kind === 'spine') { c.m.position.set(0, R.y + 0.05, R.zb + RD * k / 2); c.m.scale.set(0.34, 0.07, RD * k); }
    else if (c.kind === 'drop') { c.m.position.set(0, R.y - 0.5, R.zf + 0.02); c.m.scale.set(0.34, 1.1 * k, 0.06); }
    else { const L = Math.abs((c.sg > 0 ? R.xR : R.xL)) - 0.6; c.m.position.set(c.sg * (0.6 + L * k / 2), R.y + 0.3, R.zf - 0.11); c.m.scale.set(L * k, 0.05, 0.13); }
  });

  // ---------------- the spring: rock outcrop, warm brine, steam ----------------
  const SZ = ZT0 - 3.0, SY = hT(0, SZ);
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
  const rocks = [];
  [[-1.6, -0.6, 1.5, 1.2], [1.5, -0.8, 1.4, 1.1], [0, -1.6, 1.8, 1.5], [-2.8, 0.2, 1.0, 0.7], [2.8, 0.1, 1.0, 0.8], [0.3, -0.3, 0.8, 0.6]].forEach(([dx, dz, s, sy], k) => rocks.push({ x: dx, y: hT(dx, SZ + dz) + 0.1, z: SZ + dz, sx: s, sy: s * sy, sz: s, ry: k, c: [0x8a7a68, 0x7d6f60, 0x958571][k % 3] }));
  // scattered rocks + scrub on the slopes and plateau (zone scrub disappears when the pools are carved)
  const scrub = [], zoneScrub = [];
  {
    const r = rng(33);
    for (let n = 0; n < 2600; n++) {
      let x, z;
      if (n < 1100) { z = -205 + r() * 165; x = -16 + r() * 34; if (x > 3 && x < 7) continue; }
      else { x = -150 + r() * 300; z = -200 + r() * 300; }
      const y = hT(x, z); if (y > 45) continue;
      if (Math.abs(x) < 4 && z > SZ - 3 && z < SZ + 3) continue;
      const inZone = zoneMask(x, z) < 0.01 && Math.abs(x) < 31 && z > ZT0 && z < ZT1;
      const o = { x, y, z, s: 0.35 + r() * 0.8, c: [0x7d8a48, 0x95985a, 0x6e7b40, 0xa49a62][n % 4], k: r() };
      if (inZone) zoneScrub.push(o); else if (zoneMask(x, z) > 0.2 || z < -47) scrub.push(o);
      if (n % 9 === 0 && !inZone && zoneMask(x, z) > 0.3) rocks.push({ x: x + 1, y: hT(x + 1, z) - 0.1, z, sx: 0.5 + r() * 0.9, sy: 0.35 + r() * 0.5, sz: 0.5 + r() * 0.8, ry: r() * 6, c: [0x8a7a68, 0x9d8c78, 0x7a6d5e][n % 3] });
    }
  }
  {
    const r = rng(57);
    for (let n = 0; n < 520; n++) {
      const z = SZ + 3 + r() * (64 - SZ), x = -12 + r() * 26;
      if (Math.abs(x - 1.4 * Math.sin((z - SZ - 0.7) * 0.12)) < 1.1 || Math.hypot(x - 7.5, z + 27.5) < 3) continue;
      const inZone = Math.abs(x) < 31 && z > ZT0 && z < ZT1;
      const o = { x, y: hT(x, z), z, s: 0.3 + r() * 0.6, c: [0x7d8a48, 0x95985a, 0x6e7b40, 0xa49a62][n % 4], k: r() };
      (inZone ? zoneScrub : scrub).push(o);
    }
  }
  const houses = [];
  {
    const r = rng(12);
    for (let z = -150; z < -60; z += 9) for (let x = -64; x < 64; x += 10) {
      if (Math.abs(x - 4) < 10 || r() > 0.62) continue;
      const hx = x + r() * 3, hz = z + r() * 3; houses.push({ x: hx, z: hz, w: 5 + r() * 3, d: 4.5 + r() * 2, h: 2.8 + r() * 1.4, y: hT(hx, hz) - 0.3 });
    }
  }
  // drop scrub on houses / road
  const scrubOK = o => !houses.some(h => Math.abs(o.x - h.x) < h.w / 2 + 1 && Math.abs(o.z - h.z) < h.d / 2 + 1);
  const scrubF = scrub.filter(scrubOK);
  const mkScrub = (list) => {
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), Math.max(1, list.length)), d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((o, i) => { d.position.set(o.x, o.y + o.s * 0.45, o.z); d.rotation.set(0, o.k * 6, 0); d.scale.set(o.s, o.s * 0.75, o.s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(o.c)); });
    im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im;
  };
  mkScrub(scrubF); const zScrubIM = mkScrub(zoneScrub);
  {
    const im = new THREE.InstancedMesh(rockGeo(THREE, 1, 0.2, 4), rockMat, rocks.length), d = new THREE.Object3D(), c = new THREE.Color();
    rocks.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.ry, 0); d.scale.set(o.sx, o.sy, o.sz); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(o.c)); });
    im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
  // village on the plateau: adobe houses with tiled roofs, a dirt road, a pickup
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.95 }), houses.map((o, i) => ({ p: [o.x, o.y + o.h / 2, o.z], s: [o.w, o.h, o.d], c: [0xd4ae86, 0xc9a27a, 0xdcbf98, 0xe8e0d0][i % 4] })));
  {
    const roofGeo = new THREE.CylinderGeometry(1, 1, 1, 3, 1); roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(Math.PI / 2); roofGeo.rotateY(Math.PI / 2);
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), houses.map((o, i) => ({ p: [o.x, o.y + o.h + 0.35, o.z], s: [o.w * 0.62, 0.95, o.d * 0.62 + 0.15], ry: 0, c: [0xa9503a, 0xb5603f, 0x9c4a36][i % 3] })), true, roofGeo);
  }
  kit.box(scene, [3.2, 0.06, 215], 0xc2a27c, [5, PLAT - 0.02, -152]);
  const truck = new THREE.Group(); scene.add(truck);
  kit.box(truck, [4.4, 1.0, 1.9], 0x4f8fd6, [0, 0.35, 0]); kit.box(truck, [1.9, 0.8, 1.8], 0x4f8fd6, [0.9, 1.35, 0]); kit.box(truck, [1.95, 0.45, 1.82], 0x2d3a46, [0.9, 1.45, 0]);
  kit.box(truck, [1.6, 0.6, 1.5], 0xe8e0d0, [-1.2, 1.35, 0]);
  for (const [dx, dz] of [[1.4, 0.9], [-1.4, 0.9], [1.4, -0.9], [-1.4, -0.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.4, dz); truck.add(w); }
  truck.rotation.y = -Math.PI / 2;
  const truckZ = t => -200 + ((t * 7) % 150);

  // ---------------- brine stream (naive run-off, then the trickle into the spine) ----------------
  const NSTR = 320, strIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fd2ec, emissive: 0x2f8db0, emissiveIntensity: 0.3, roughness: 0.3 }), NSTR); strIM.frustumCulled = false; scene.add(strIM);
  const streamPt = (s, full) => {
    const z0 = SZ + 0.7, z1 = full ? 66 : ZT0 + 0.2, z = lerp(z0, z1, s), x = full ? 1.4 * Math.sin((z - z0) * 0.12) : 0;
    return [x, (full ? hT(x, z) : lerp(SY + 0.5, rowTop(0), s)) + 0.12, z];
  };
  const NST = 50, steamIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }), NST); steamIM.frustumCulled = false; scene.add(steamIM);

  // ---------------- hero pool extras: mud plug, pour, water slab, depth stick, sack, salt pile ----------------
  const R6 = rows[6];
  const plug = kit.box(scene, [0.45, 0.32, 0.3], 0x8e6a4c, [0, 0, 0], { center: true });
  const pour = new THREE.Mesh(BOX, chanMat); scene.add(pour);
  const slab = new THREE.Mesh(BOX, new THREE.MeshStandardMaterial({ color: 0x8cc8d4, transparent: true, opacity: 0.82, roughness: 0.25 })); scene.add(slab);
  const stick = new THREE.Group(); scene.add(stick);
  kit.box(stick, [0.08, 0.9, 0.08], 0x6b4f36, [0, 0, 0]);
  for (let k = 0; k < 4; k++) kit.box(stick, [0.22, 0.03, 0.1], k === 1 ? 0xff6b3d : 0xf2efe6, [0, 0.05 + k * 0.1, 0]);
  stick.position.set(HP.cx + 0.6, HP.y, HP.cz + 0.5);
  const pile = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 8), kit.mat(0xf7f5ef)); pile.castShadow = true; scene.add(pile);
  const sacks = [];
  const mkSack = (parent, x, y, z) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.7, 8), kit.mat(0xeae4d6)); b.position.y = 0.35; b.castShadow = true; g.add(b); const tie = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), kit.mat(0xd6cdb8)); tie.position.y = 0.72; g.add(tie); g.position.set(x, y, z); parent.add(g); return g; };
  const heroSack = mkSack(scene, HP.x1 + 0.6, rows[8].y + 0.28, HP.zf + 0.5); heroSack.visible = false;
  const tFlood = () => wn.open + 0.2, tBlock = () => wn.block;
  const heroWaterK = t => {
    if (t < T0(SN.open)) return 0;
    if (t < T0(SN.scrape)) return clamp((t - tFlood()) / (tBlock() - tFlood() - 0.1));
    if (t < wn.refill) return 0;
    return clamp((t - wn.refill - 0.3) / 1.6);
  };
  const HSALT = new THREE.Color(SALT[0]), SCRAPED = new THREE.Color(0xd9cdb8);
  function heroCol(t) {
    if (t < T0(SN.open)) return _c.copy(MUD);
    if (t < T0(SN.month)) return _c.copy(MUD).lerp(WET, heroWaterK(t));
    if (t < T0(SN.scrape)) return _c.copy(WET).lerp(HSALT, ease.inOut(clamp((t - HP.saltT) / 1.3)));
    if (t < wn.refill) return _c.copy(HSALT).lerp(SCRAPED, prog(t, T0(SN.scrape) + 0.3, 1.5));
    return _c.copy(SCRAPED).lerp(WET, heroWaterK(t));
  }

  // ---------------- people: salt farmers on the walls ----------------
  const hatMat = kit.mat(0xe9dcc0), brimMat = kit.mat(0x5a3f2c);
  const clothes = [0xc0392b, 0xd9822b, 0x2f6fa8, 0x8e3b8a, 0x2e8b6a, 0xe0b23a, 0xb8463e];
  const mkFarmer = (x, y, z, i, sc = 1) => {
    const p = kit.person(scene, [x, y, z], sc); p.children[0].material = kit.mat(clothes[i % clothes.length]);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.22, 10), hatMat); hat.position.y = 1.74; p.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12), brimMat); brim.position.y = 1.64; p.add(brim);
    return p;
  };
  const farmers = [];
  {
    const r = rng(71); let n = 0;
    const avoid = p => p === HP || gagPools.includes(p) || (p.r >= 10 && p.r <= 14 && p.cx > -21 && p.cx < 0) || p.r >= GF.r - 5 && p.r <= GF.r + 1 && Math.abs(p.cx - GF.x) < 9 || Math.abs(p.cx) < 3;
    for (const p of pools) {
      if (r() > 0.13 || avoid(p)) continue;
      const x = lerp(p.x0 + 0.4, p.x1 - 0.4, r()), fam = n % 4 === 0;
      const f = mkFarmer(x, p.y + 0.28, p.zf - 0.11, n);
      farmers.push({ p: f, pool: p, ph: r() * 6, sack: r() > 0.6 ? mkSack(f, -0.35, 0.65, 0) : null });
      if (fam) { const k = mkFarmer(x + 0.7, p.y + 0.28, p.zf - 0.11, n + 3, 0.62); farmers.push({ p: k, pool: p, ph: r() * 6, kid: true }); }
      n++;
    }
    farmers.forEach(o => { if (o.sack) o.sack.scale.setScalar(0.8); o.p.rotation.y = (o.ph - 3) * 0.3; });
  }
  // hero farmer (opens the gap, scrapes the salt) and the rake farmer of the gag
  const heroF = mkFarmer(HP.x1 + 0.2, HP.y + 0.28, HP.zb + 0.35, 2);
  const rake = new THREE.Group(); scene.add(rake);
  const rakeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6).translate(0, 0.5, 0), kit.mat(0x8a6a4a)); rake.add(rakeHandle);
  const rakeHead = kit.box(rake, [0.9, 0.12, 0.12], 0x6b4f36, [0, 0, 0], { center: true });
  const gagF = mkFarmer(-18, rows[12].y + 0.28, rows[12].zf - 0.11, 4);
  const gagSack = mkSack(scene, -2.6, rows[12].y + 0.28, rows[12].zf - 0.11);
  const pointRod = (m, A, B) => { const d = B.clone().sub(A), L = d.length(); m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); };

  // ---------------- the firewood beat: pot on cold stones ----------------
  const POT = { x: 7.5, z: -27.5 }; POT.y = hT(POT.x, POT.z);
  const potG = new THREE.Group(); potG.position.set(POT.x, POT.y, POT.z); scene.add(potG);
  kit.box(potG, [2.2, 0.25, 2.2], 0x9d8c78, [0, -0.1, 0]);
  [[0.45, 0], [-0.3, 0.4], [-0.3, -0.4]].forEach(([x, z]) => { const s = new THREE.Mesh(rockGeo(THREE, 0, 0.2, 2), kit.mat(0x8a7a68)); s.scale.set(0.28, 0.25, 0.28); s.position.set(x, 0.3, z); s.castShadow = true; potG.add(s); });
  const ash = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), kit.mat(0x5a524a)); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.16; potG.add(ash);
  const pot = new THREE.Group(); pot.position.y = 0.55; potG.add(pot);
  { const pts = [[0.05, 0], [0.42, 0.06], [0.55, 0.35], [0.5, 0.62], [0.38, 0.72], [0.42, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)); const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), kit.mat(0xa5583a)); m.castShadow = true; pot.add(m); }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 14), kit.mat(0x8c4a30)); lid.position.y = 0.8; pot.add(lid);
  const leaves = []; for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshStandardMaterial({ color: [0xb08a4a, 0x9a7a3a, 0xc29a5a][k % 3], side: THREE.DoubleSide })); scene.add(l); leaves.push(l); }

  // ---------------- wind streaks + sun disc ----------------
  const NWD = 60, windIM = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), NWD); windIM.frustumCulled = false; scene.add(windIM);
  const rWd = rng(19), winds = []; for (let n = 0; n < NWD; n++) winds.push({ z: -6 + rWd() * 22, h: 0.6 + rWd() * 2.2, ph: rWd(), L: 1.5 + rWd() * 3 });

  // ---------------- Gus + crossword letters ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.rotation.y = 0; c.rotation.z = 0; c.scale.set(1, 1, 0.5); });
  const letterTex = ch => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '800 104px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5a3a26'; g.fillText(ch, w / 2, h / 2 + 6); });
  const letters = ['S', 'A', 'L'].map((ch, k) => {
    const tx = letterTex(ch); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.9, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; const p = gagPools[k]; m.position.set(p.cx, p.y + 0.075, p.cz); m.renderOrder = 2; scene.add(m); m.visible = false; return m;
  });

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2', PNK = '#ffc4d0';
  const wn = {
    andes: wAt(/^andes/i, 0, 1.6), three0: wAt(/^three/i, 0, 2.6), sea0: wAt(/^sea/i, 0, T1(0) - 0.4),
    warm: wAt(/^warm/i, 1, T0(1) + 0.9), spring1: wAt(/^spring/i, 1, T0(1) + 1.2), salt1: wAt(/^salt/i, 1, T1(1) - 0.5),
    wait: wAt(/^wait/i, 2, T1(2) - 0.5), downhill: wAt(/^downhill/i, 3, T1(3) - 0.7), dries: wAt(/^dries/i, 3, T0(3) + 1.8),
    pools4: wAt(/^pools/i, 4, T0(4) + 2.0), mud: wAt(/^mud/i, 4, T1(4) - 0.7),
    three5: wAt(/^three/i, 5, T0(5) + 2.6), row5: wAt(/^row/i, 5, T0(5) + 0.6),
    spring6: wAt(/^spring/i, 6, T0(6) + 1.0), hill6: wAt(/^hillside/i, 6, T1(6) - 0.8),
    channels: wAt(/^channel/i, 7, T0(7) + 2.0), every7: wAt(/^every/i, 7, T1(7) - 0.8),
    open: wAt(/^open/i, 8, T0(8) + 1.3), floods: wAt(/^flood/i, 8, T1(8) - 0.6),
    five: wAt(/^five|^5/i, 9, T0(9) + 0.8), block: wAt(/^block/i, 9, T1(9) - 1.0),
    firewood: wAt(/^firewood/i, 10, T0(10) + 0.9),
    need: wAt(/^need/i, 11, T0(11) + 1.4), sun: wAt(/^sun/i, 11, T0(11) + 2.0), wind: wAt(/^wind/i, 11, T0(11) + 2.8),
    month: wAt(/^month/i, 12, T0(12) + 0.8), crust: wAt(/^crust/i, 12, T1(12) - 0.8),
    scrape13: wAt(/^scrape/i, 13, T0(13) + 0.1), refill: wAt(/^refill/i, 13, T0(13) + 1.6), again: wAt(/^again/i, 13, T1(13) - 0.4),
    family: wAt(/^family/i, 14, T0(14) + 1.4), passed: wAt(/^passed/i, 14, T0(14) + 2.2),
    crossword: wAt(/^crossword/i, 15, T0(15) + 2.4), pecks: wAt(/^peck/i, 15, T1(15) - 1.0),
    farmer16: wAt(/^farmer/i, 16, T0(16) + 1.4), scrapes16: wAt(/^scrape/i, 16, T0(16) + 1.8),
    before: wAt(/^before/i, 17, T0(17) + 2.4), inca: wAt(/^inca/i, 17, T1(17) - 0.5),
    patch: wAt(/^patchwork/i, 18, T0(18) + 2.6), pink: wAt(/^pink/i, 18, T1(18) - 0.5),
  };
  Hh(lbl('THE ANDES', BLU), wn.andes - 0.15, T0(1), 0, YA, 0.12);
  Hh(lbl('3,000+ M UP', YEL), wn.three0 - 0.1, T0(1), 0, YB, 0.11);
  Hh(lbl('WARM', ORG), wn.warm - 0.1, T0(2), 0, YB, 0.12);
  Hh(lbl('SALTY SPRING', BLU), wn.spring1 - 0.1, T0(2), 0, YA, 0.11);
  Hh(lbl('JUST WAIT?', WRM), wn.wait - 0.3, T0(3), 0, YA, 0.12);
  Hh(lbl('NEVER DRIES', ORG), wn.dries - 0.1, T0(4), 0, YA, 0.11);
  Hh(lbl('NO SALT', ORG), wn.downhill - 0.1, T0(4), 0, YB, 0.12);
  Hh(lbl('SHALLOW POOLS', YEL), wn.pools4 - 0.2, T0(5), 0, YA, 0.1);
  Hh(lbl('LOW MUD WALLS', WRM), wn.mud - 0.1, T0(5), 0, YB, 0.1);
  Hh(lbl('3,000+ POOLS', YEL), wn.three5 - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('REPORTEDLY', WRM), wn.three5 + 0.2, T0(6), 0, YB, 0.08);
  Hh(lbl('ONE SPRING', BLU), wn.spring6 - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('WHOLE HILLSIDE', WRM), wn.hill6 - 0.2, T0(7), 0, YB, 0.1);
  Hh(lbl('CHANNELS', BLU), wn.channels - 0.2, T0(8), 0, YA, 0.12);
  Hh(lbl('TO EVERY POOL', WRM), wn.every7 - 0.2, T0(8), 0, YB, 0.1);
  Hh(lbl('OPEN THE GAP', YEL), wn.open - 0.1, T0(9), 0, YA, 0.11);
  Hh(lbl('~5 CM DEEP', BLU), wn.five - 0.1, T0(10), 0, YA, 0.12);
  Hh(lbl('BLOCKED', ORG), wn.block - 0.1, T0(10), 0, YB, 0.11);
  Hh(lbl('NO FIREWOOD', ORG), wn.firewood - 0.1, T0(11), 0, YA, 0.12);
  Hh(lbl('SUN', YEL), wn.sun - 0.1, T0(12), -0.35, YA, 0.13);
  Hh(lbl('+ WIND', BLU), wn.wind - 0.1, T0(12), 0.3, YA, 0.13);
  Hh(lbl('FOR FREE', GRN), wn.wind + 0.5, T0(12), 0, YB, 0.1);
  Hh(lbl('ABOUT A MONTH', YEL), wn.month - 0.2, T0(13), 0, YA, 0.1);
  Hh(lbl('SALT CRUST', WRM), wn.crust - 0.2, T0(13), 0, YB, 0.11);
  Hh(lbl('SCRAPE', YEL), wn.scrape13 - 0.05, T0(14), 0, YA, 0.12);
  Hh(lbl('REFILL', BLU), wn.refill - 0.1, T0(14), 0, YB, 0.12);
  Hh(lbl('FAMILY POOLS', YEL), wn.family - 0.2, T0(15), 0, YA, 0.11);
  Hh(lbl('PASSED DOWN', WRM), wn.passed - 0.1, T0(15), 0, YB, 0.1);
  Hh(lbl('4 ACROSS', WRM), wn.crossword - 0.1, T0(17), 0, YA, 0.11);
  Hh(kit.bubble(scene, "I wasn't done!", [0, 0, 0], 1), wn.scrapes16 + 0.7, T0(17), 0.05, 0.6, 0.1);
  Hh(lbl('BEFORE THE INCA', YEL), wn.before - 0.1, T0(18), 0, YA, 0.1);
  Hh(lbl('WHITE', '#ffffff'), wn.patch - 0.1, T0(19), -0.5, YB, 0.09);
  Hh(lbl('CREAM', WRM), wn.patch + 0.3, T0(19), 0, YB + 0.0, 0.09);
  Hh(lbl('PINK', PNK), wn.pink - 0.1, T0(19), 0.5, YB, 0.09);
  Hh(lbl('PATCHWORK', YEL), wn.patch - 0.2, T0(19), 0, YA, 0.12);
  Hh(lbl('SALINERAS DE MARAS'), T0(SN.reveal) + 0.3, END + 1, 0, 1.3, 0.085);
  Hh(lbl('Maras, Peru', WRM), T0(SN.reveal) + 0.8, T0(SN.follow), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(SN.follow) + 0.6, END + 1, 0.5, -0.4, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z, sw = 0) => { sun.target.position.set(x, y, z); sun.position.set(x + 120 + sw, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const peckT = [GG + 1.0, GG + 2.1, GG + 3.2];
  const finalA = t => lerp(0.5, 0.3, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const fullStream = t => t < T0(SN.carve) + 0.4;
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 300; scene.fog.far = 1600;
    const sw = t >= T0(SN.sunwind) && t < T0(SN.month) ? lerp(-160, 80, clamp((t - T0(SN.sunwind)) / 4.2)) : 0;
    if (t < T0(1)) focusSun(0, 20, -90); else focusSun(0, 0, 0, sw);
    truck.position.set(5, PLAT, truckZ(t));
    zScrubIM.visible = t < T0(SN.carve) + 0.3;
    strips.visible = t >= tCarve4;

    updPools(t);
    pools.forEach((p, i) => floorIM.setColorAt(i, poolCol(p, t))); floorIM.instanceColor.needsUpdate = true;
    updChans(t);

    // brine stream + steam
    const full = fullStream(t), per = full ? 7.5 : 1.6;
    for (let i = 0; i < NSTR; i++) {
      const s = ((i / NSTR) + t / per) % 1;
      if (!full && t >= T0(SN.chan) + 0.3 && s > 0.98) { strIM.setMatrixAt(i, ZERO); continue; }
      const [x, y, z] = streamPt(s, full), wob = 0.05 * Math.sin(i * 3.1 + t * 9);
      const sc = full ? 0.2 + 0.08 * Math.sin(i * 1.7) : 0.11 + 0.04 * Math.sin(i * 1.7);
      _o.position.set(x + wob * 2 + (full ? (i % 3 - 1) * 0.12 : 0), y + wob, z); _o.rotation.set(0, 0, 0); _o.scale.set(sc * 1.3, sc * 0.5, sc * 1.6); _o.updateMatrix(); strIM.setMatrixAt(i, _o.matrix);
    }
    strIM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NST; i++) {
      const a = ((i / NST) + t * 0.35) % 1, sp = i * 2.399;
      _o.position.set(Math.cos(sp) * (0.3 + a * 0.9) + a * 1.2, SY + 0.9 + a * 3.5, SZ + 0.6 + Math.sin(sp) * (0.3 + a * 0.6)); _o.scale.setScalar(0.1 + a * 0.32 * (1 - a * 0.5)); _o.updateMatrix(); steamIM.setMatrixAt(i, _o.matrix);
    }
    steamIM.instanceMatrix.needsUpdate = true;
    steamIM.visible = t < T0(SN.month) || t >= T0(SN.inca);

    // hero pool: plug, pour, water slab, depth stick, scraping
    const open1 = t >= wn.open && t < tBlock(), open2 = t >= wn.refill && t < wn.refill + 2.2;
    const plugUp = open1 ? prog(t, wn.open - 0.15, 0.35, ease.out) * (1 - prog(t, tBlock() - 0.25, 0.25)) : open2 ? prog(t, wn.refill - 0.1, 0.3, ease.out) : 0;
    plug.position.set(HP.cx + 0.9 * plugUp, R6.y + 0.3 + 0.7 * plugUp, HP.zb - 0.11);
    const pourOn = (open1 && t > wn.open + 0.05) || (open2 && t > wn.refill + 0.15);
    pour.visible = pourOn;
    if (pourOn) { const top = R6.y + 0.3, bot = HP.y + 0.06; pour.position.set(HP.cx, (top + bot) / 2, HP.zb + 0.06); pour.scale.set(0.32 + 0.04 * Math.sin(t * 30), top - bot, 0.08); }
    const wk = heroWaterK(t);
    slab.visible = wk > 0.01 && t >= T0(SN.open) && t < T0(SN.month) || (t >= wn.refill && wk > 0.01);
    if (slab.visible) { const h = 0.12 * wk; slab.position.set(HP.cx, HP.y + 0.06 + h / 2, HP.cz); slab.scale.set(HP.w - 0.32, h, RD - 0.32); }
    stick.visible = t >= T0(SN.depth) && t < T0(SN.fuel);
    // hero farmer: crouches at the plug, later rakes the salt
    heroF.visible = t >= T0(SN.open) && t < T0(SN.fuel) || t >= T0(SN.scrape) && t < T0(SN.family) + 0.01;
    rake.visible = false;
    if (heroF.visible) {
      heroF.rotation.set(0, Math.PI * 0.75, 0);
      heroF.rotation.x = 0;
      if (t < T0(SN.fuel)) { heroF.position.set(HP.x1 - 0.1 + 0.0, HP.y + 0.28, HP.zb + 0.35); heroF.children[0].rotation.x = 0; heroF.rotation.z = -0.25 - 0.25 * plugUp; }
      else {
        heroF.position.set(HP.x1 + 0.05, HP.y + 0.28, HP.zf - 0.11); heroF.rotation.set(0, Math.PI * 0.5 + 0.4, 0);
        rake.visible = true;
        const sw2 = Math.sin((t - T0(SN.scrape)) * 6), hx = HP.cx + 0.2 + 0.55 * sw2, hz = HP.cz + 0.25 * Math.cos((t - T0(SN.scrape)) * 6);
        rakeHead.position.set(hx, HP.y + 0.12, hz); rakeHead.rotation.set(0, 0.5, 0);
        pointRod(rakeHandle, V3(hx, HP.y + 0.12, hz), V3(HP.x1 + 0.1, HP.y + 1.45, HP.zf - 0.3));
        heroF.rotation.z = -0.15 + 0.06 * sw2;
      }
    }
    const pileK = t >= T0(SN.scrape) && t < wn.refill + 0.6 ? prog(t, T0(SN.scrape) + 0.2, 1.4) * (1 - prog(t, wn.refill + 0.0, 0.6)) : 0;
    pile.visible = pileK > 0.01; pile.position.set(HP.x1 - 0.7, HP.y + 0.06 + 0.22 * pileK, HP.zf - 0.6); pile.scale.setScalar(Math.max(0.01, pileK));
    heroSack.visible = t >= T0(SN.scrape) && t < T0(SN.family) + 0.01;
    heroSack.scale.set(1, 0.6 + 0.4 * prog(t, wn.refill - 0.4, 0.6, ease.back), 1);

    // farmers idle (bend, look around), kids bob
    farmers.forEach(o => { const vis = t >= o.pool.carveT + 0.6; o.p.visible = vis; if (!vis) return; o.p.rotation.z = (o.kid ? 0.05 : 0.18) * Math.max(0, Math.sin(t * 1.6 + o.ph)); o.p.rotation.y = (o.ph - 3) * 0.3 + 0.3 * Math.sin(t * 0.7 + o.ph); });

    // pot: lid rattles, dry leaves blow past
    potG.visible = t >= T0(SN.fuel) - 0.01 && t < T0(SN.sunwind) || t < T0(SN.fuel) && t > T0(SN.one);
    lid.rotation.z = 0.05 * Math.sin(t * 17); lid.position.y = 0.8 + 0.015 * Math.abs(Math.sin(t * 13));
    leaves.forEach((l, k) => { const a = ((t * 0.45 + k / leaves.length) % 1); l.visible = potG.visible; l.position.set(POT.x - 3 + a * 6, POT.y + 0.3 + 0.5 * Math.sin(a * 9 + k) + a * 0.6, POT.z - 1 + k * 0.3); l.rotation.set(t * 3 + k, t * 2, k); });

    // wind streaks over the pools
    const windOn = t >= T0(SN.sunwind) && t < T0(SN.month) + 1.5;
    winds.forEach((w, i) => {
      if (!windOn) { windIM.setMatrixAt(i, ZERO); return; }
      const a = (w.ph + t * 0.55) % 1, x = lerp(-30, 26, a), z = w.z, y = -G * z + w.h + 0.2;
      _o.position.set(x, y + 0.15 * Math.sin(t * 3 + i), z); _o.rotation.set(0, 0, 0); _o.scale.set(w.L * Math.sin(a * Math.PI), 0.05, 0.05); _o.updateMatrix(); windIM.setMatrixAt(i, _o.matrix);
    });
    windIM.instanceMatrix.needsUpdate = true;

    // gag: letters, rake farmer (walks in from the left on the front wall, then drags the rake right)
    const R12 = rows[12], gfx = gagFarmerX(t), rkx = gfx - 2.2;
    letters.forEach((m, k) => {
      const kk = t < peckT[k] ? 0 : ease.back(clamp((t - peckT[k]) / 0.3));
      const p = gagPools[k], push = t > gagTB() ? clamp((rkx + 0.5 - (p.cx - 0.85)) / 1.7) : 0;
      m.visible = t >= GG && kk > 0.01 && t < T0(SN.inca) && push < 0.97;
      m.position.set(Math.max(p.cx, rkx + 0.5 + 0.85 * (1 - push)), p.y + 0.075, p.cz);
      m.scale.set(kk * (1 - push), kk * (1 - 0.3 * push), 1);
    });
    const gagOn = t >= GG && t < T0(SN.inca);
    gagF.visible = gagOn && t >= T0(SN.gag2); gagSack.visible = gagOn;
    if (gagF.visible) {
      gagF.position.set(gfx, R12.y + 0.28, R12.zf - 0.11);
      const walking = t < gagTB() || t < gagTB() + 1.3;
      gagF.rotation.set(0, 0, 0.22 + (walking ? 0.05 * Math.sin(t * 12) : 0));
      gagF.position.y += walking ? 0.04 * Math.abs(Math.sin(t * 9)) : 0;
      rake.visible = true;
      rakeHead.position.set(rkx, R12.y + 0.12, R12.cz ?? (R12.zb + R12.zf) / 2); rakeHead.rotation.set(0, Math.PI / 2, 0);
      pointRod(rakeHandle, rakeHead.position.clone(), V3(gfx - 0.25, R12.y + 1.5, R12.zf - 0.15));
      gagSack.scale.set(1, 0.7 + 0.3 * clamp((t - gagTB()) / 1.3), 1);
    }

    // ---- Gus ----
    let gOn = false;
    if (gagOn) {
      gOn = true; fold(); gus.scale.setScalar(1.15);
      const R = rows[11], wy = R.y + 0.28, wz = R.zf - 0.11;
      const { x, hy, hopping } = gagGus(t);
      gus.position.set(x, wy + hy, wz);
      gus.rotation.set(0, -0.35, 0);
      if (hopping) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
      // peck: head dips toward the pool behind (upslope), then up
      let peck = 0; peckT.forEach(pt => { const d = t - pt + 0.2; if (d > 0 && d < 0.45) peck = Math.sin(d / 0.45 * Math.PI); });
      const finalPeck = t > G2 + 1.0 && t < wn.scrapes16 ? 0.45 + 0.1 * Math.sin(t * 6) : 0;
      const shock = t > wn.scrapes16 + 0.3 ? 1 : 0;
      head.rotation.set(0.5 * peck + finalPeck * 0.4, 0.4 * shock * Math.sin(t * 7), -0.8 * peck - finalPeck + 0.25 * shock);
      if (shock) { wings.forEach(c => { c.scale.set(1, 1, 1); c.rotation.x = c.userData.side * (1.2 + 0.2 * Math.sin(t * 14)); }); gus.position.y += 0.15 * Math.abs(Math.sin(t * 8)); }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.set(GF.x - 2.0 * (1 - landK), GF.y + 0.6 * Math.sin(landK * Math.PI), GF.z + 0.3 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });
  function gagGus(t) {
    const stops = [-16.5, ...gagPools.map(p => p.cx - 0.25)];
    const hopT = [GG + 0.2, peckT[1] - 0.55, peckT[2] - 0.55, G2 + 0.3];
    let x = stops[0], hy = 0, hopping = false;
    for (let k = 0; k < hopT.length; k++) if (t >= hopT[k]) { const kk = clamp((t - hopT[k]) / 0.4); x = lerp(stops[k], stops[k + 1], ease.inOut(kk)); hy = Math.sin(kk * Math.PI) * 0.5; hopping = kk < 1; }
    return { x, hy, hopping };
  }
  function gagTB() { return wn.scrapes16 - 0.3; }
  function gagFarmerX(t) { const tA = T0(SN.gag2) + 0.1; return t < gagTB() ? lerp(-19, -12.2, clamp((t - tA) / (gagTB() - tA))) : lerp(-12.2, -3.6, ease.inOut(clamp((t - gagTB()) / 1.3))); }

  // ---------------- camera ----------------
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.7 : 1, hk = t < T0(1) ? 2.6 : 1; cam.rotateY(end * hk * (0.016 * Math.sin(t * 4.7) + 0.006 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.013 * Math.sin(t * 5.9 + 1) + 0.004 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.16 * Math.sin(t * 4.2)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-7, 23.8, -200], [-3, 23.4, -150], [-1, 23.2, -100], [0, 23.4, -62], [0, 22.0, -42], [1.6, 16.2, -30.5]]);
  const hookLook = cat([[-3, 21.5, -160], [-1, 21.5, -110], [0, 21.2, -70], [0, 18, -40], [0, 12.6, -27], [0, 12.0, -25]]);
  const ahead = (x, z, d = 0.8) => hT(x, z) + d;
  const HX = HP.cx, HZf = HP.zf, HZb = HP.zb, HY = HP.y;
  const gp0 = gagPools[0], gp3 = gagPools[3];
  const riseP = cat([[-24, -G * 15 + 3.2, 15], [-19, 4, 22], [-12, 14, 34], [-2, 22, 45], [10, 25, 50]]);
  dir
    // S0 hook: skim low over the plateau scrub and village road, over the rim, dive to the spring
    .follow(T0(0), (t, u) => { const k = u < 0.7 ? u * 1.15 : 0.805 + 0.195 * ((x => 2 * x - x * x)((u - 0.7) / 0.3)), w = Math.sin(t * 2.1) * 2.2 * (1 - k * 0.7), P = hookPos.getPoint(k), L = hookLook.getPoint(k); return { pos: [P.x + w * 0.5, P.y, P.z], look: [L.x - w * 0.8, L.y, L.z] }; }, { fov: 60 })
    // S1 the spring: close on the crack, steam rising
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(1.0, -0.5, k), R = lerp(4.3, 3.3, k); return { pos: [Math.sin(a) * R, SY + lerp(2.5, 1.8, k), SZ + Math.cos(a) * R], look: [0, SY + 0.8, SZ - 0.2] }; }, { fov: 58 })
    // S2-S3 follow the run-off down the bare slope (and off the bottom)
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), z = lerp(SZ + 2.5, 58, k), x = 3.2 + 1.4 * Math.sin((z - SZ) * 0.12), zl = z + 7; return { pos: [x, hT(x, z) + 2.3, z], look: [1.4 * Math.sin((zl - SZ) * 0.12), hT(0, zl) + 0.2, zl] }; }, { fov: 62 })
    // S4 low along the first rows as pools rise out of the slope
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), x = lerp(-15, 3, k); return { pos: [x, lerp(12.2, 11.6, k), lerp(-14, -15.5, k)], look: [x + 8, 9.0, -20.5] }; }, { fov: 64 })
    // S5 sweep and rise as the pools spread over the hillside
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-20, 14, k), lerp(9.5, 20, k), lerp(-4, 10, k)], look: [lerp(-4, 2, k), lerp(2, -1, k), lerp(-8, 0, k)] }; }, { fov: 64 })
    // S6 from behind the spring: one spring, the whole hillside below
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5.5, -1.5, k), lerp(20.5, 19.5, k), lerp(SZ - 3.5, SZ - 2.5, k)], look: [lerp(-3, 1, k), -1, 8] }; }, { fov: 64 })
    // S7 track down the spine as the channels branch out
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), z = lerp(-21, 10, k); return { pos: [2.6, -G * z + 4.6, z], look: [0, -G * (z + 10) + 0.3, z + 10] }; }, { fov: 66 })
    // S8-S9 the hero pool: open the gap, flood, five centimetres, block
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), a = lerp(1.15, -0.85, k), R = lerp(4.4, 3.3, k); return { pos: [HX + Math.sin(a) * R, HY + lerp(3.4, 2.6, k), HP.cz + Math.cos(a) * R], look: [HX + 0.2, HY + 0.5, HP.cz - 0.4] }; }, { fov: 58 })
    // S10 the cold pot: no firewood
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(1.2, -0.8, k), R = lerp(2.9, 2.4, k), x = POT.x + Math.sin(a) * R, z = POT.z + Math.cos(a) * R; return { pos: [x, POT.y + lerp(1.8, 1.45, k), z], look: [POT.x, POT.y + 0.7, POT.z] }; }, { fov: 58 })
    // S11 low lateral track over the flooded pools, wind streaks, sun sweeping
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), x = lerp(-24, 6, k), z = 6.5; return { pos: [x, -G * z + 3.3, z + 3], look: [x + 7, -G * (z - 6) - 0.5, z - 6] }; }, { fov: 66 })
    // S12 high and turning: the pools whiten over a month
    .follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(0.5, -0.2, k); return { pos: [Math.sin(a) * 30, lerp(28, 22, k), -2 + Math.cos(a) * 30], look: [0, -1, -4] }; }, { fov: 62 })
    // S13 scrape the salt, refill (hero pool from the other side)
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), a = lerp(-1.0, 0.3, k), R = lerp(3.9, 3.2, k); return { pos: [HX + 0.4 + Math.sin(a) * R, HY + lerp(3.0, 2.5, k), HP.cz + Math.cos(a) * R], look: [HX + 0.4, HY + 0.4, HP.cz] }; }, { fov: 58 })
    // S14 families on their pools: lateral pan along the lower rows
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), x = lerp(-22, 2, k), z = 16; return { pos: [x, -G * z + 4.6, z], look: [x + 4, -G * (z - 7) - 0.4, z - 7] }; }, { fov: 64 })
    // S15-S16 Gus's crossword, the rake
    .follow(T0(15), (t, u) => { const k = ease.cruise(u), cx = lerp(-12.4, -7.8, k); return { pos: [cx + 0.4, rows[12].y + lerp(6.8, 6.0, k), gp0.zf + lerp(4.2, 3.4, k)], look: [cx, rows[12].y + 0.2, gp0.cz - 0.2] }; }, { fov: 62 })
    // S17-S18 rise from among the pools up and back across the valley: the patchwork
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), P = riseP.getPoint(k); return { pos: P.toArray(), look: [lerp(-12, 3, k), lerp(-5.5, -3, k), lerp(5, -1, k)] }; }, { fov: lerp(64, 56, 0.5) })
    .follow(T0(19), (t, u) => { const k = ease.cruise(u), a = lerp(-0.7, 0.2, k), R = lerp(50, 44, k); return { pos: [Math.sin(a) * R, lerp(27, 22, k), Math.cos(a) * R], look: [0, -2, -2] }; }, { fov: 58 })
    // S20 Gus on a pool wall, camera gliding toward him
    .follow(T0(20), (t, u) => {
      const d = lerp(8.5, 8.2, clamp((t - T0(20)) / (END - T0(20)))), cy = GF.y + 2.15;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34 });

  dir.punch([wn.three0, wn.spring1, wn.downhill, wn.pools4, wn.three5, wn.channels, wn.open, wn.five, wn.firewood, wn.wind, wn.month, wn.scrape13, wn.crossword, wn.scrapes16 + 0.6, wn.before, wn.patch, T0(SN.reveal) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  peckT.forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wn.open, type: 'ding' }, { t: wn.block, type: 'thud' }, { t: wn.month, type: 'ding' }, { t: wn.scrapes16, type: 'thud' }, { t: T0(SN.reveal) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const groundY = (x, z) => {
    let y = hT(x, z);
    const r = rowOf(z); if (r >= 0 && r < NR) { const R = rows[r]; if (x > R.xL - 0.3 && x < R.xR + 0.3) y = Math.max(y, R.y + 0.3); }
    return y;
  };
  const people = () => [...farmers.filter(o => o.p.visible).map(o => o.p), heroF, gagF].filter(p => p.visible);
  const blocked = (p, t) => {
    if (p.y < groundY(p.x, p.z) + 0.6) return 'ground';
    for (const dx of [-0.6, 0.6]) for (const dz of [-0.6, 0.6]) if (p.y < groundY(p.x + dx, p.z + dz) + 0.35) return 'ground-near';
    for (const o of rocks) { const dx = (p.x - o.x) / (o.sx * 1.2 + 0.4), dy = (p.y - o.y) / (o.sy * 1.2 + 0.4), dz = (p.z - o.z) / (o.sz * 1.2 + 0.4); if (dx * dx + dy * dy + dz * dz < 1) return 'rock'; }
    for (const h of houses) if (Math.abs(p.x - h.x) < h.w / 2 + 0.8 && Math.abs(p.z - h.z) < h.d / 2 + 0.8 && p.y < h.y + h.h + 2) return 'house';
    if (Math.abs(p.x - 5) < 3.5 && Math.abs(p.z - truckZ(t)) < 3.5 && p.y < PLAT + 3) return 'truck';
    for (const q of people()) if (Math.hypot(p.x - q.position.x, p.z - q.position.z) < 0.8 && p.y < q.position.y + 2.2) return 'person';
    if (potG.visible && Math.hypot(p.x - POT.x, p.z - POT.z) < 1.6 && p.y < POT.y + 1.8) return 'pot';
    if (gus.visible && p.distanceTo(gus.position) < 1.4) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`maras-salt-pans: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`maras-salt-pans: camera check done, ${nBlk} blocked samples, ${pools.length} pools`);
  // Gus ending framing measure (portrait 9:16)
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
      console.error(`maras-salt-pans: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

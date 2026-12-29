// Sea Ranch Condominium (Condominium One) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The Pacific lies to the west (-X); the prevailing wind blows from the sea toward +X.
// The cluster sits at the origin: ten 24 ft (7.3 m) blocks around a courtyard, one shed roof sloping DOWN toward the sea.
import { hash, cbox, vcMat, mergeChunks, withFollow, withBandGuard, sheep, mower } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W_ = words || [];
  const at = (re, after = 0, before = 1e9) => { const w = W_.find(w => w.s >= after && w.s < before && re.test(w.w)); return w ? w.s : null; };
  scene.fog.near = 260; scene.fog.far = 1000;
  scene.add(camera);
  const smooth = k => k * k * (3 - 2 * k);

  // ---------------- terrain ----------------
  const SEA = -12.5;
  const edge = z => -34 + 3.5 * Math.sin(z * 0.035 + 0.8) + 1.8 * Math.sin(z * 0.11);
  const H = (x, z) => {
    const e = edge(z);
    if (x < e) return -15 * smooth(clamp((e - x) / 6)) + (x < e - 6 ? -0.02 * (e - 6 - x) : 0);
    let y = 0.05 * Math.max(0, x - 45) + 0.4 * smooth(clamp((x - e) / 4)) - 0.4;
    const far = smooth(clamp(Math.hypot(Math.max(0, Math.abs(x - 3) - 34), Math.max(0, Math.abs(z) - 34)) / 30));
    y += far * (0.8 * Math.sin(x * 0.05 + 1.3) * Math.sin(z * 0.06) + 0.5 * Math.sin(z * 0.11 + x * 0.02));
    return y + 0.4 * smooth(clamp((x - e) / 4)) - 0.4 + 0.4;
  };
  {
    const N = 240, SZ = 900, geo = new THREE.PlaneGeometry(SZ, SZ, N, N); geo.rotateX(-Math.PI / 2); geo.translate(200, 0, 0);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
      const e = edge(z);
      if (x < e - 0.5) c.set(y < -13 ? 0xcdb48a : (hash(i, 5) > 0.5 ? 0x8a7b6a : 0x7a6c5e));
      else c.set(hash(Math.floor(x / 40), Math.floor(z / 50)) > 0.6 ? 0xb9b873 : 0xa6b46a);
      c.multiplyScalar(0.92 + 0.14 * hash(i, 3)); cols.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const t = new THREE.Mesh(geo, vcMat()); t.receiveShadow = true; scene.add(t);
  }
  // near ground: speckled 1 m meadow patchwork for close-up texture
  {
    const X0 = -40, X1 = 70, Z0 = -50, Z1 = 50, geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, X1 - X0, Z1 - Z0).toNonIndexed(); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color(), base = new THREE.Color(0xa9b86a);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, x < edge(z) ? -40 : H(x, z) + 0.04); }
    for (let f = 0; f < p.count; f += 3) {
      const cx = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, cz = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3;
      c.copy(base).multiplyScalar(0.82 + 0.3 * hash(Math.floor(cx * 3) + 999, Math.floor(cz * 3)));
      if (hash(Math.floor(cx * 2), Math.floor(cz * 2) + 77) > 0.9) c.lerp(new THREE.Color(0xd3c27a), 0.6);
      for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (f + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, vcMat()); m.receiveShadow = true; scene.add(m);
  }
  // cliff rocks + sea stacks
  {
    const r = rng(12), geos = [];
    for (let z = -300; z < 300; z += 2.2) {
      const e = edge(z);
      for (let k = 0; k < 3; k++) {
        const x = e - 1 - r() * 6, y = H(x, z), s = 0.8 + r() * 1.6;
        geos.push(cbox(x - s, x + s, y - s, y + s * 0.7, z - s, z + s, r() < 0.5 ? 0x7d6f61 : 0x6a5e52, 0x8f8a62));
      }
    }
    const stacks = [[-52, -20, 9], [-60, 14, 13], [-48, 30, 7], [-70, -45, 11], [-46, -6, 5], [-80, 40, 15], [-56, 60, 10]];
    for (const [x, z, h] of stacks) for (let k = 0; k < 5; k++) {
      const w = (h * 0.35) * (1 - k * 0.15), y0 = SEA - 3 + k * h / 5;
      geos.push(cbox(x - w + r(), x + w, y0, y0 + h / 5 + 0.5, z - w, z + w - r(), k % 2 ? 0x6e6255 : 0x7d6f61, k === 4 ? 0x95a066 : null));
    }
    mergeChunks(scene, geos, vcMat(), 120);
    var stackPos = stacks;
  }
  // ocean: flat far plane + choppy animated near patch + foam
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), kit.mat(0x2f7fa6, { roughness: 0.4 })); m.rotation.x = -Math.PI / 2; m.position.set(-900, SEA - 0.3, 0); scene.add(m); }
  const chop = (() => {
    const geo = new THREE.PlaneGeometry(150, 220, 75, 110).toNonIndexed(); geo.rotateX(-Math.PI / 2); geo.translate(-36 - 75, SEA, 0);
    const base = Float32Array.from(geo.attributes.position.array);
    const cols = new Float32Array(geo.attributes.position.count * 3), c = new THREE.Color();
    for (let f = 0; f < cols.length / 3; f += 3) { c.set(hash(f, 9) > 0.5 ? 0x2f86b0 : 0x3b93bb).multiplyScalar(0.9 + 0.2 * hash(f, 2)); for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (f + k) * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(geo, vcMat({ roughness: 0.35 })); scene.add(m);
    return { geo, base };
  })();
  on(t => {
    const p = chop.geo.attributes.position, b = chop.base;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3], z = b[i * 3 + 2];
      p.array[i * 3 + 1] = SEA + 0.55 * Math.sin(x * 0.35 + t * 2.6) + 0.35 * Math.sin(z * 0.5 - t * 1.7 + x * 0.2) + 0.2 * Math.sin((x + z) * 0.9 + t * 3.1);
    }
    p.needsUpdate = true; chop.geo.computeVertexNormals();
  });
  const foam = [];
  { const r = rng(31), fm = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (let n = 0; n < 160; n++) { const z = -110 + r() * 220, x = edge(z) - 5.5 - r() * 3; const m = new THREE.Mesh(new THREE.BoxGeometry(1 + r() * 2, 0.3, 0.8 + r()), fm); scene.add(m); foam.push({ m, x, z, ph: r() * 6 }); }
    for (const [x, z, h] of stackPos) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, R = h * 0.45; const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.2), fm); scene.add(m); foam.push({ m, x: x + Math.cos(a) * R, z: z + Math.sin(a) * R, ph: r() * 6 }); }
  }
  on(t => foam.forEach(f => { const k = 0.5 + 0.5 * Math.sin(t * 2.2 + f.ph); f.m.position.set(f.x + k * 1.2, SEA + 0.35 + k * 0.5, f.z); f.m.scale.setScalar(0.5 + k); }));
  // clouds
  { const r = rng(5), cm = kit.mat(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.35 });
    for (let n = 0; n < 40; n++) { const g = new THREE.Group(), x = -400 + r() * 800, z = -400 + r() * 800, y = 60 + r() * 70;
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + r() * 8, 0), cm); b.position.set(k * 9 - 13, r() * 3, r() * 6); b.scale.y = 0.55; g.add(b); }
      g.position.set(x, y, z); g.scale.setScalar(0.7 + r() * 0.9); scene.add(g); } }

  // ---------------- wind-sculpted cypress hedgerows (run inland, perpendicular to the shore) ----------------
  const HZ = -27;
  const hedgeH = x => 1.6 + 6.2 * smooth(clamp((x - edge(HZ) - 2) / 34));
  {
    const r = rng(21), geos = [], cc = [0x2f5a36, 0x386842, 0x2a4f31, 0x41724a];
    const row = (zc, x0, x1, hf) => {
      for (let x = x0; x < x1; x += 1.6) {
        const h = hf(x);
        for (let k = 0; k < 3; k++) {
          const s = 1.3 + r() * 1.1, y = h * (0.35 + k * 0.3), lean = 0.9 * k;
          const g = new THREE.IcosahedronGeometry(s, 0).toNonIndexed(); g.scale(1.4, 0.75 + (k === 2 ? 0.1 : 0.35), 1); g.translate(x + lean, H(x, zc) + Math.min(y, h - 0.4), zc + (r() - 0.5) * 2.2);
          const c = new THREE.Color(cc[Math.floor(r() * 4)]), col = new Float32Array(g.attributes.position.count * 3);
          for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); geos.push(g);
        }
        if (Math.floor(x / 1.6) % 3 === 0) geos.push(cbox(x - 0.25, x + 0.25, H(x, zc) - 0.2, H(x, zc) + h * 0.35, zc - 0.25, zc + 0.25, 0x5a4636));
      }
    };
    row(HZ, edge(HZ) + 2, 120, hedgeH); row(HZ - 2.6, edge(HZ) + 4, 120, x => hedgeH(x) * 0.92);
    const H2 = 36, h2 = x => 1.6 + 6 * smooth(clamp((x - edge(H2) - 2) / 34));
    row(H2, edge(H2) + 2, 120, h2);
    const H3 = -90, h3 = x => 1.6 + 6 * smooth(clamp((x - edge(H3) - 2) / 34));
    row(H3, edge(H3) + 2, 160, h3);
    mergeChunks(scene, geos, vcMat(), 60);
  }
  // forest on the inland ridge
  { const r = rng(41); for (let n = 0; n < 200; n++) { const x = 110 + r() * 220, z = -320 + r() * 640; kit.tree(scene, [x, H(x, z), z], 2.4 + r() * 2.2); } }

  // ---------------- old ranch barn (weathered grey) ----------------
  const boardCanvas = document.createElement('canvas'); boardCanvas.width = 256; boardCanvas.height = 256;
  { const g = boardCanvas.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) { const v = 200 + Math.floor(hash(i, 4) * 55); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 16 + 1, 0, 14, 256);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(i * 16, 0, 2, 256);
      for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(i * 16 + 3 + hash(i, k) * 8, hash(k, i) * 256, 2, 30 + hash(i + k, 3) * 60); } } }
  const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.wrapS = boardTex.wrapT = THREE.RepeatWrapping; boardTex.repeat.set(2, 1);
  const GREY = new THREE.Color(0xa29f98), REDWOOD = new THREE.Color(0xc66a3e);
  const barnMat = new THREE.MeshStandardMaterial({ map: boardTex, color: GREY, roughness: 0.95, flatShading: true });
  const BX = 46, BZ = -44;
  const barn = new THREE.Group(); barn.position.set(BX, H(BX, BZ), BZ); barn.rotation.y = 0.15; scene.add(barn);
  {
    kit.box(barn, [16, 6, 10], 0, [0, -0.3, 0], { material: barnMat });
    const sh = new THREE.Shape(); sh.moveTo(-5.6, 0); sh.lineTo(5.6, 0); sh.lineTo(0, 4.2); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 16.6, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(-8.3, 5.7, 0);
    const rm = new THREE.Mesh(rg, kit.mat(0x6d6a66)); rm.castShadow = true; barn.add(rm);
    kit.box(barn, [0.2, 4, 3.6], 0x4a4540, [8.05, -0.3, 0]);
    const gl = new THREE.Shape(); gl.moveTo(-5, 0); gl.lineTo(5, 0); gl.lineTo(0, 3.7); gl.closePath();
    for (const s of [1, -1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gl), barnMat); gm.rotation.y = Math.PI / 2; gm.position.set(s * 8.01, 5.7, 0); if (s < 0) gm.rotation.y = -Math.PI / 2; barn.add(gm); }
    kit.box(barn, [6, 3, 6], 0, [-11, -0.3, 2], { material: barnMat });
    // fence posts around the barn yard
    for (let k = 0; k < 14; k++) { const x = -12 + k * 2.2; kit.box(barn, [0.18, 1.3, 0.18], 0x6b5a48, [x, -0.3, 9]); kit.box(barn, [2.2, 0.12, 0.08], 0x7d6a56, [x + 1.1, 0.7, 9]); }
  }

  // ---------------- Highway along the inland edge, cars ----------------
  const RX = 78;
  { const geos = []; for (let z = -440; z < 440; z += 3) { const y = H(RX, z); geos.push(cbox(RX - 3, RX + 3, y - 0.4, y + 0.08, z - 1.6, z + 1.6, 0x8b8f93)); geos.push(cbox(RX - 0.12, RX + 0.12, y + 0.08, y + 0.1, z - 0.7, z + 0.7, 0xf2e6a0)); }
    mergeChunks(scene, geos, vcMat({ roughness: 0.9 }), 200, { cast: false }); }
  const cars = [0, 1, 2, 3, 4, 5].map(n => ({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % style.PALETTE.cars.length], 0), z0: n * 140, v: n % 2 ? -13 : 12 }));
  on(t => cars.forEach(o => { const z = -420 + (((o.z0 + o.v * t) % 840) + 840) % 840, x = RX + (o.v > 0 ? -1.4 : 1.4); o.c.position.set(x, H(x, z) + 0.08, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));

  // ---------------- grass tufts (meadow detail; ring around the building grows in S13) ----------------
  const tuftGeo = (geos, r, x, z, s, col) => {
    const y = H(x, z), g = new THREE.ConeGeometry(0.14 * s, 0.6 * s, 4).toNonIndexed(); g.translate(x, y + 0.26 * s, z);
    const c = new THREE.Color(col), cols = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < cols.length; i += 3) cols.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.deleteAttribute('uv'); geos.push(g);
    if (s > 0.42 && r() < 0.16) { const fc = [0xffd34a, 0x9a7ad8, 0xfff2d0, 0xe8803a][Math.floor(r() * 4)]; geos.push(cbox(x - 0.06, x + 0.06, y + 0.55 * s, y + 0.68 * s, z - 0.06, z + 0.06, fc)); }
  };
  const GAGX = -19.5, FGX = -22, FGZ = -19;
  const inBldg = (x, z) => x > -11.6 && x < 18.9 && z > -11.6 && z < 11.6;
  const TC = [0xb3b968, 0x9aa95a, 0xc8c27a, 0x8c9e52, 0xd2c784];
  {
    const r = rng(77), geos = [];
    for (let n = 0; n < 9000; n++) { const x = -38 + r() * 100, z = -50 + r() * 100; if (x < edge(z) + 0.5 || Math.hypot(x - 3, z) < 30 || Math.abs(x - RX) < 4 || Math.hypot(x - FGX, z - FGZ) < 4 || Math.hypot(x - FGX + 2.4, z - FGZ + 1.8) < 3.6) continue; tuftGeo(geos, r, x, z, 0.6 + r() * 0.9, TC[Math.floor(r() * 5)]); }
    mergeChunks(scene, geos, vcMat(), 50, { cast: false });
  }
  // meadow ring (grows in S13), excluding the gag strip
  const meadow = [];
  {
    const r = rng(78), geos = [];
    for (let n = 0; n < 9000; n++) { const x = -32 + r() * 64, z = -30 + r() * 60; if (x < edge(z) + 0.5 || Math.hypot(x - 3, z) > 30 || inBldg(x, z) || (Math.abs(x - GAGX) < 1.2 && z > -14 && z < 16)) continue;
      const lane = (x > GAGX - 6 && x < GAGX + 1.2 && z > -14 && z < 18) || Math.hypot(x - FGX, z - FGZ) < 4 || Math.hypot(x - FGX + 2.4, z - FGZ + 1.8) < 3.4;
      if (lane && Math.hypot(x - FGX, z - FGZ) < 1.4) continue;
      tuftGeo(geos, r, x, z, lane ? 0.22 + r() * 0.2 : 0.4 + r() * 0.5, TC[Math.floor(r() * 5)]); }
    meadow.push(...mergeChunks(scene, geos, vcMat(), 400, { cast: false }));
  }
  // naive lawns (S1-S3)
  const lawns = new THREE.Group(); scene.add(lawns);
  // strip tufts the sheep eats (S14)
  const strip = [];
  { const r = rng(79); for (let z = 16; z > -14; z -= 0.45) for (const dx of [-0.6, 0, 0.6]) { const x = GAGX + dx + (r() - 0.5) * 0.3, s = 0.5 + r() * 0.35; const m = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, 0.6 * s, 4), kit.mat(TC[Math.floor(r() * 5)])); m.position.set(x, H(x, z) + 0.26 * s, z); scene.add(m); strip.push({ m, z, s }); } }

  // ---------------- sheep, people ----------------
  const flock = [];
  { const r = rng(9), spots = [];
    for (let n = 0; n < 18; n++) spots.push([22 + r() * 40, -52 + r() * 18]);
    for (let n = 0; n < 12; n++) spots.push([26 + r() * 40, 16 + r() * 16]);
    spots.forEach(([x, z]) => { const sh = sheep(kit, scene, 1); flock.push({ g: sh, x, z, a: r() * 6.28, ph: r() * 6 }); });
  }
  on(t => flock.forEach(s => { const x = s.x + Math.sin(t * 0.25 + s.ph) * 0.6, z = s.z + Math.cos(t * 0.2 + s.ph) * 0.6; s.g.position.set(x, H(x, z), z); s.g.userData.graze(t, s.ph); s.g.rotation.y = s.a + Math.sin(t * 0.3 + s.ph) * 0.4; }));
  const gagSheep = sheep(kit, scene, 1); gagSheep.visible = false;
  const walkers = [];
  { const cols = [0xe8402f, 0x2f6fd6, 0xf2b632, 0x3aa36b];
    for (let n = 0; n < 4; n++) { const p = kit.person(scene, [0, 0, 0], 1); walkers.push({ p, z0: -60 + n * 33, v: n % 2 ? 1.2 : -1.3 }); } }
  on(t => walkers.forEach(w => { const z = -70 + (((w.z0 + w.v * t) % 140) + 140) % 140, x = edge(z) + 4.5; w.p.position.set(x, H(x, z) + Math.abs(Math.sin(t * 7 + w.z0)) * 0.05, z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }));

  // ---------------- naive row of cottages (S1-S3) ----------------
  const cottages = [];
  {
    const wallM = kit.mat(0xf4f1ea), roofM = kit.mat(0xb8433a), doorM = kit.mat(0x2f6fd6), lawnM = kit.mat(0x5fd35a), winM = kit.mat(0x2c3e50);
    for (let n = 0; n < 10; n++) {
      const z = -27 + n * 6, x = -6, g = new THREE.Group(); g.position.set(x, H(x, z), z); scene.add(g);
      kit.box(g, [4.4, 3.2, 4.4], 0, [0, 0, 0], { material: wallM });
      const sh = new THREE.Shape(); sh.moveTo(-2.6, 0); sh.lineTo(2.6, 0); sh.lineTo(0, 2.6); sh.closePath();
      const rg = new THREE.ExtrudeGeometry(sh, { depth: 4.8, bevelEnabled: false }); rg.translate(0, 3.2, -2.4); rg.rotateY(Math.PI / 2);
      const rf = new THREE.Mesh(rg, roofM); rf.castShadow = true; g.add(rf);
      kit.box(g, [0.1, 1.9, 1.0], 0, [-2.22, 0, 0], { material: doorM });
      for (const s of [1, -1]) kit.box(g, [0.1, 1.0, 0.9], 0, [-2.22, 1.3, s * 1.4], { material: winM });
      const lawn = kit.box(lawns, [5, 0.08, 5.6], 0, [x - 5, H(x - 5, z) + 0.05, z], { material: lawnM }); lawn.receiveShadow = true;
      cottages.push({ g, rf, n });
    }
  }
  // laundry + flying shingles (S2)
  const debris = [];
  { const r = rng(55), cc = [0xe8402f, 0xf2b632, 0x2f6fd6, 0xffffff, 0x7a5a3a];
    for (let n = 0; n < 34; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(n < 14 ? 0.6 : 0.5, n < 14 ? 0.7 : 0.06, n < 14 ? 0.05 : 0.35), kit.mat(n < 14 ? cc[n % 4] : 0x8a3a32)); scene.add(m); m.visible = false;
      debris.push({ m, z: -27 + Math.floor(r() * 10) * 6 + (r() - 0.5) * 3, d: r() * 1.4, y0: n < 14 ? 1.8 : 4.4, ph: r() * 6, sp: 9 + r() * 6 }); } }

  // ---------------- the cluster ----------------
  const C = 7.3, ROOF0 = 4.6, ROOFK = 0.24;
  const roofY = x => ROOF0 + (x + 11) * ROOFK;            // low edge toward the sea (-X), high inland
  const CELLS = [];
  for (let i = -1; i <= 2; i++) for (let j = -1; j <= 1; j++) if (!(j === 0 && (i === 0 || i === 1))) CELLS.push([i, j]);
  const plaster = new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 0.7, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0 });
  const woodMats = CELLS.map(() => new THREE.MeshStandardMaterial({ map: boardTex, color: REDWOOD.clone(), roughness: 0.92, flatShading: true }));
  const roofMat = kit.mat(0x5d5249, { unique: true });
  const prism = (x0, x1, z0, z1, yb, ytop) => {           // box whose top follows ytop(x)
    const g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0); g.translate((x0 + x1) / 2, 0.5, (z0 + z1) / 2);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) > 0.5 ? ytop(p.getX(k)) : yb);
    g.computeVertexNormals(); return g;
  };
  const blocks = CELLS.map(([i, j], n) => {
    const cx = i * C, cz = j * C, g = new THREE.Group(); g.position.set(0, 0, cz); scene.add(g);
    const x0 = cx - C / 2 + 0.05, x1 = cx + C / 2 - 0.05;
    const wall = new THREE.Mesh(prism(x0, x1, -C / 2 + 0.05, C / 2 - 0.05, -0.6, x => roofY(x) - 0.05), plaster); wall.castShadow = wall.receiveShadow = true; g.add(wall);
    const roof = new THREE.Mesh(prism(cx - C / 2, cx + C / 2, -C / 2, C / 2, 0, x => roofY(x) + 0.32), roofMat);
    roof.geometry.attributes.position.array.forEach((v, k, a) => { if (k % 3 === 1 && v === 0) a[k] = 0; });
    { const p = roof.geometry.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < roofY(p.getX(k)) + 0.1 && p.getY(k) < 0.5) p.setY(k, roofY(p.getX(k)) - 0.04); roof.geometry.computeVertexNormals(); }
    roof.castShadow = true; g.add(roof); roof.visible = false;
    // windows: on outward faces; sea-facing ones (i = -1) are big
    const wins = [];
    const winM = new THREE.MeshStandardMaterial({ color: 0x2c4a60, roughness: 0.15, emissive: 0x9fd3f0, emissiveIntensity: 0 });
    const addWin = (pos, size, big) => { const w = kit.box(g, size, 0, pos, { material: winM, center: true }); w.userData.big = big; wins.push(w); return w; };
    if (i === -1) { addWin([x0 - 0.06, 2.0, 0], [0.14, 2.6, 4.6], true); }
    if (j === -1) addWin([cx, 1.6, -C / 2 - 0.02], [2.0, 1.6, 0.14], false);
    if (j === 1) addWin([cx, 1.6, C / 2 + 0.02], [2.0, 1.6, 0.14], false);
    if (i === 2) addWin([x1 + 0.06, 2.2, 0], [0.14, 1.6, 1.8], false);
    // small saddlebag bay on a few blocks
    if ((i === -1 && j !== 0) || (i === 1 && j === 1)) { const b = kit.box(g, [1.6, 1.8, 2.4], 0, [i === -1 ? x0 + 2 : cx, 2.6, j * (C / 2 + 0.6)], { material: plaster }); b.userData.bay = true; wall.userData.bay = b; }
    return { g, wall, roof, wins, winM, i, j, cx, cz, n, mat: woodMats[n] };
  });
  // one giant roof for S6-S8 (before the courtyard is carved)
  const bigRoof = new THREE.Mesh(prism(-1.5 * C, 2.5 * C, -1.5 * C, 1.5 * C, 0, x => roofY(x) + 0.32), roofMat);
  { const p = bigRoof.geometry.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0.5) p.setY(k, roofY(p.getX(k)) - 0.04); bigRoof.geometry.computeVertexNormals(); }
  bigRoof.castShadow = true; scene.add(bigRoof); bigRoof.visible = false;
  // dimension rod (24 ft) + courtyard flag + an outside flag
  const dimMat = kit.mat(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.5 });
  const dim24 = kit.rod(scene, [-1.5 * C, 0, -1.5 * C - 0.6], [-0.5 * C, 0, -1.5 * C - 0.6], 0.14, 0, { material: dimMat }); dim24.visible = false;
  const hl = kit.box(scene, [C + 0.3, 0.3, C + 0.3], 0, [-C, 0, -C], { material: kit.mat(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.6, transparent: true, opacity: 0.35, unique: true }) }); hl.visible = false;
  const mkFlag = (x, z, col) => { const g = new THREE.Group(); g.position.set(x, H(x, z), z); scene.add(g); kit.rod(g, [0, 0, 0], [0, 3.6, 0], 0.05, 0xdddddd); const fp = new THREE.Group(); fp.position.y = 3.5; g.add(fp); const f = kit.box(fp, [1.3, 0.8, 0.05], col, [0.65, -0.8, 0]); g.userData.fp = fp; return g; };
  const flagIn = mkFlag(3.6, 0, 0xf2b632), flagOut = mkFlag(-27, 18, 0xe8402f);
  const courtPerson = kit.person(scene, [5.5, 0, 1.2], 1); courtPerson.visible = false;
  const benchIn = kit.box(scene, [2.2, 0.45, 0.6], 0x7a5a3a, [2, 0, -2.2]);

  // ---------------- wind streaks ----------------
  const streakMat = new THREE.MeshBasicMaterial({ color: 0x4aa6e8, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
  const streaks = []; { const r = rng(88); for (let n = 0; n < 170; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.16), streakMat); m.visible = false; scene.add(m); streaks.push({ m, x0: r() * 120, z: -30 + r() * 60, y: r(), v: 20 + r() * 10, ph: r() * 6 }); } }
  // the "slides over" profile for the roof: ramp up to the low eave, over the roof, gently down
  const roofProfile = (x, z) => {
    if (Math.abs(z) > 12.5) return 0.4;
    if (x < -11) return lerp(0.6, roofY(-11) + 0.6, smooth(clamp((x + 22) / 11)));
    if (x < 18.3) return roofY(x) + 0.6;
    return lerp(roofY(18.3) + 0.6, 1, smooth(clamp((x - 18.3) / 20)));
  };
  const hedgeProfile = (x) => x < edge(HZ) + 2 ? 0.8 : hedgeH(x) + 0.7;

  // ---------------- Gus + gag props ----------------
  const gus = kit.pigeon(scene, 0.5); gus.visible = false;
  const toy = mower(kit, scene); toy.visible = false;
  const myJob = kit.bubble(scene, 'My job?!', [0, 0, 0], 0.55); myJob.visible = false;
  const chomp = kit.bubble(scene, 'Munch', [0, 0, 0], 0.45); chomp.visible = false;
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 0.6); nextBubble.visible = false;
  const warn = kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // ---------------- HUD labels ----------------
  const hud = (text, frac, h, opts) => {
    const d = 10, half = d * Math.tan(THREE.MathUtils.degToRad(25)) / camera.aspect;
    const s = kit.label(camera, text, [0, (1 - 2 * frac) * half, -d], h * 1.6, opts); s.material.depthTest = false; s.visible = false; return s;
  };
  // note: frame is portrait; HUD vertical extent uses the widened view — positions are verified on stills
  const L10 = hud('10 HOMES', 0.2, 1.3);
  const Lwind = hud('GALE!', 0.2, 1.4, { color: '#bfe6ff' });
  const Lview = hud('NO VIEW', 0.2, 1.2, { color: '#ff7a6a' });
  const Lx = hud('✕', 0.32, 2.2, { color: '#ff4a2e', stroke: '#ffffff' });
  const Lslope = hud('WIND-COMBED', 0.2, 1.0, { color: '#bfe6ff' });
  const Lroof = hud('ONE SHED ROOF', 0.2, 1.0);
  const Leaves = hud('NO EAVES', 0.2, 1.2);
  const Lcluster = hud('10 IN 1', 0.2, 1.4);
  const L24 = hud('24 FT SQUARE', 0.2, 1.0);
  const Lcalm = hud('CALM', 0.2, 1.4, { color: '#9cf0a0' });
  const Lred = hud('RAW REDWOOD', 0.2, 1.0, { color: '#ffb27a' });
  const Lgrey = hud('→ SILVER GREY', 0.3, 0.75, { color: '#e6e6e6' });
  const Lmeadow = hud('NO LAWNS', 0.2, 1.2, { color: '#d9f0a0' });
  const Lsea = hud('SEA VIEWS', 0.2, 1.2, { color: '#bfe6ff' });
  const L1965 = hud('1965', 0.16, 1.6), Larch = hud('MOORE · LYNDON · TURNBULL · WHITAKER', 0.27, 0.42);
  const title = hud('SEA RANCH CONDOMINIUM', 0.17, 0.72), sub = hud('Condominium One · California · 1965', 0.25, 0.46);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const sentAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 <= t) i = k; return i; };
  const FG = new THREE.Vector3(FGX, 0, FGZ); FG.y = H(FG.x, FG.z);
  const _v = new THREE.Vector3();
  const camF = t => { const u = clamp((t - T0(18)) / (timing.duration - T0(18))), d = 4.1 - 0.35 * u, a = 1.15 - 0.75 * u; return new THREE.Vector3(FG.x - d * Math.cos(a), FG.y + 1.3, FG.z - d * Math.sin(a)); };

  // ---------------- timeline ----------------
  on(t => {
    const si = sentAt(t);
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // cottages + lawns: S1 pop in one by one, S2 shake, S3 stay, S4 shrink away
    const cotVis = si >= 1 && si <= 4;
    cottages.forEach(c => {
      c.g.visible = cotVis;
      if (!cotVis) return;
      let k = prog(t, T0(1) + 0.3 + c.n * 0.18, 0.45, ease.back);
      if (si === 4) k = 1 - prog(t, T0(4) + 0.2 + c.n * 0.06, 0.5, ease.in);
      c.g.scale.setScalar(Math.max(0.001, k));
      c.g.rotation.z = si === 2 ? 0.03 * Math.sin(t * 23 + c.n) * prog(t, T0(2) + 0.4, 0.5) : 0;
    });
    lawns.visible = si >= 1 && si <= 3;
    lawns.children.forEach((l, n) => { l.scale.set(1, 1, Math.max(0.001, prog(t, T0(1) + 0.5 + n * 0.18, 0.4))); });
    debris.forEach(d => {
      d.m.visible = si === 2 && t > T0(2) + 0.6 + d.d;
      if (!d.m.visible) return;
      const u = t - T0(2) - 0.6 - d.d;
      d.m.position.set(-6 + u * d.sp, d.y0 + u * 2.2 + Math.sin(u * 6 + d.ph) * 0.6, d.z + Math.sin(u * 3 + d.ph) * 1.2);
      d.m.rotation.set(u * 7 + d.ph, u * 5, u * 9);
    });

    // wind streaks
    let mode = null;
    if (si === 0) mode = 'free'; else if (si === 2) mode = 'gust'; else if (si === 5) mode = 'hedge';
    else if (si === 6 || si === 7 || si === 10) mode = 'roof'; else mode = 'free';
    streaks.forEach((s, n) => {
      s.m.visible = !!mode && t > (si === 6 ? T0(6) + 1.6 : 0);
      if (!s.m.visible) return;
      let x = -60 + (((s.x0 + s.v * t) % 120) + 120) % 120, z = s.z, y, x2 = x + 0.8, y2;
      if (mode === 'free') { const cx = camera.position.x, cz = camera.position.z; const vv = si === 0 ? s.v * 2.4 : s.v; x = cx - (si === 0 ? 25 : 50) + (((s.x0 + vv * t) % 100) + 100) % 100; z = cz + s.z * (si === 0 ? 0.45 : 0.8); y = Math.max(H(x, z), SEA) + 0.6 + s.y * (si === 18 ? 3.5 : 7); if (si === 18 && Math.hypot(x - FG.x, z - FG.z) < 1.5) y += 2; if (inBldg(x, z) && si >= 8) y = Math.max(y, roofY(x) + 0.6 + s.y * 3); y2 = y; }
      else if (mode === 'gust') { z = s.z * 0.9; const jit = Math.sin(t * 9 + s.ph) * 1.2; y = 0.6 + s.y * 5 + (x > -9 && x < -3 ? 1.5 * Math.sin((x + 9) / 6 * Math.PI) : 0) + jit * 0.3; z += x > -9 ? Math.sin(x * 2 + s.ph) * 0.8 : 0; y2 = y; }
      else if (mode === 'hedge') { z = HZ - 1.3 + (s.z / 30) * 4; y = hedgeProfile(x) + s.y * 2.5; y2 = hedgeProfile(x2) + s.y * 2.5; }
      else { z = s.z * 0.4; y = roofProfile(x, z) + s.y * 2.2; y2 = roofProfile(x2, z) + s.y * 2.2; }
      s.m.position.set(x, y, z); s.m.rotation.set(0, 0, Math.atan2(y2 - y, 0.8));
      const fade = mode === 'free' ? 1 : Math.min(1, (x + 60) / 8, (60 - x) / 8);
      s.m.scale.set(Math.max(0.01, fade), 1, 1);
    });

    // big roof S6-S8: lowers from the sky
    const roofDrop = si >= 6 ? prog(t, T0(6) + 0.3, 1.8, ease.out) : 0;
    bigRoof.visible = si >= 6 && si <= 8 && !(si === 8 && t > T1(8) - 0.2);
    bigRoof.position.y = 30 * (1 - roofDrop);
    // blocks: hidden before S8; S8 slide together from a scattered row; walls plaster -> redwood (S12) -> grey
    blocks.forEach(b => {
      b.g.visible = si >= 8 || (si === 7 && false);
      if (!b.g.visible) return;
      let k = 1;
      if (si === 8) k = prog(t, T0(8) + 0.5 + b.n * 0.12, 1.6, ease.inOut);
      b.g.position.z = b.cz + (1 - k) * b.cz * 2.4 + (1 - k) * (b.j === 0 ? (b.i < 0 ? -1 : 1) * 30 : 0) * 0;
      b.g.position.x = (1 - k) * (b.j === 0 ? (b.i < 0 ? -14 : 14) : 0);
      b.g.position.y = (1 - k) * 0.0;
      b.roof.visible = si > 8 || (si === 8 && t > T1(8) - 0.2);
      // cladding
      const ta = T0(12) + 0.3 + b.n * 0.2;
      const clad = t >= ta;
      b.wall.material = clad ? b.mat : plaster;
      if (b.wall.userData.bay) b.wall.userData.bay.material = clad ? b.mat : plaster;
      const g = prog(t, T0(12) + 2.4, 2.2, ease.inOut);
      b.mat.color.copy(REDWOOD).lerp(GREY, g);
      const sw = si === 12 ? Math.sin(prog(t, ta, 0.4) * Math.PI) : 0; b.g.scale.set(1, 1 + 0.05 * sw, 1);
      // windows: grow big in S15
      const wk = prog(t, T0(15) + 0.3 + b.n * 0.08, 0.6, ease.back);
      b.wins.forEach(w => { const f = w.userData.big ? 0.55 + 0.45 * wk : 0.7 + 0.3 * wk; w.scale.set(1, f, f); });
      b.winM.emissiveIntensity = si >= 15 ? 0.35 * wk : 0;
    });
    plaster.emissiveIntensity = si === 11 ? 0.25 + 0.2 * Math.sin((t - T0(11)) * 8) : 0;
    warn.visible = si === 11 && t > T0(11) + 1.0; if (warn.visible) { warn.position.set(3, roofY(3) + 6 + Math.sin(t * 6) * 0.4, 0); pop(warn, t, T0(11) + 1.0); }

    // 24 ft highlight (S9)
    hl.visible = si === 9 && t > T0(9) + 0.8; if (hl.visible) { const k = prog(t, T0(9) + 0.8, 0.4, ease.back); hl.scale.set(1, Math.max(0.01, k) * 10, 1); hl.position.set(-C, H(-C, -C) + 1.5 * k + roofY(-C) * 0.5 * k - 1.2, -C); hl.scale.y = Math.max(0.01, k) * (roofY(-C) + 0.6) / 0.3; hl.position.y = (roofY(-C) + 0.6) / 2 * k - 0.3; }
    dim24.visible = si === 9 && t > T0(9) + 1.2; if (dim24.visible) { dim24.rotation.z = -Math.PI / 2; dim24.position.set(-1.5 * C, roofY(-1.5 * C) + 1.2, -1.5 * C - 0.4); dim24.scale.y = Math.max(0.001, C * prog(t, T0(9) + 1.2, 0.8, ease.out)); }

    // flags: outside always flaps hard, courtyard flag hangs calm once the cluster exists
    flagOut.userData.fp.rotation.y = Math.sin(t * 13) * 0.3; flagOut.userData.fp.rotation.z = 1.25 + Math.sin(t * 17) * 0.08;
    flagIn.visible = si >= 9; flagIn.userData.fp.rotation.y = Math.sin(t * 1.2) * 0.05; flagIn.userData.fp.rotation.z = 0.05 + Math.sin(t * 1.5) * 0.03;
    courtPerson.visible = si >= 10 && si <= 16; courtPerson.position.set(5.5 + Math.sin(t * 0.6) * 0.8, 0, 1.2); courtPerson.rotation.y = Math.PI / 2 + Math.sin(t * 0.6) * 0.6;
    benchIn.visible = si >= 9;

    // meadow ring grows (S13)
    const mk = si >= 13 ? prog(t, T0(13) + 0.3, 1.6, ease.back) : 0;
    meadow.forEach(m => { m.visible = mk > 0.01; m.scale.y = Math.max(0.01, mk); });

    // Gus gag (S14): Gus pushes a mower along the strip; the sheep is ahead, eating the strip bare
    const gu = t - T0(14), gag = si === 14;
    const sheepZ = gag ? 13.4 - gu * 2.4 : 30;
    const gusZ = gag ? 15.5 - Math.min(gu, 3.0) * 2.2 + (gu > 3.0 ? -0.0 : 0) : 30;
    strip.forEach(sp => { const eaten = si > 14 || (gag && sp.z > sheepZ - 0.4); const s = eaten ? 0.18 : (si >= 13 ? Math.max(0.01, mk) : 0.01); sp.m.scale.set(1, s, 1); sp.m.visible = si >= 13; });
    gagSheep.visible = gag; toy.visible = gag;
    if (gag) {
      gagSheep.position.set(GAGX, H(GAGX, sheepZ), sheepZ); gagSheep.rotation.y = gu > 3.2 ? -Math.PI / 2 + 2.6 * prog(t, T0(14) + 3.2, 0.5) * 0 + Math.PI * 0.85 : Math.PI / 2;
      gagSheep.userData.head.rotation.z = gu > 3.2 ? 0.1 : -0.6 - 0.35 * Math.abs(Math.sin(t * 6));
    }
    gus.scale.setScalar(si === 18 ? 0.5 : 0.55);
    gus.visible = gag || si === 18;
    if (gag) {
      const moving = gu < 3.0;
      const gz = gusZ;
      gus.position.set(GAGX, H(GAGX, gz) + (moving ? Math.abs(Math.sin(t * 12)) * 0.05 : 0), gz + 0.9);
      gus.rotation.y = moving ? Math.PI / 2 : Math.PI / 2 + 0.9 * prog(t, T0(14) + 3.0, 0.4);   // faces -Z while pushing, then turns toward camera
      gus.userData.flap(t, gu > 3.1 && gu < 3.6);
      toy.position.set(GAGX, H(GAGX, gz), gz - 0.15); toy.rotation.y = Math.PI / 2; if (moving) toy.userData.spin(t);
    }
    myJob.visible = gag && gu > 3.1; if (myJob.visible) { myJob.position.set(GAGX + 0.3, H(GAGX, gusZ) + 0.75, gusZ + 0.9); pop(myJob, t, T0(14) + 3.1); }
    chomp.visible = gag && gu > 0.8 && gu < 2.9; if (chomp.visible) { chomp.position.set(GAGX + 0.4, H(GAGX, sheepZ) + 1.2, sheepZ); pop(chomp, t, T0(14) + 0.8); }
    if (si === 18) {
      const u = t - T0(18);
      gus.position.set(FG.x, FG.y + (u < 0.4 ? 0.6 * (1 - prog(t, T0(18), 0.4, ease.out)) : 0), FG.z);
      _v.copy(camF(t)).sub(gus.position);
      gus.rotation.y = Math.atan2(-_v.z, _v.x) + 0.5 + Math.sin(u * 2.4) * 0.06;
      gus.userData.flap(t, u < 0.4);
    }
    nextBubble.visible = si === 18 && t > T0(18) + 0.5;
    if (nextBubble.visible) { const rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); nextBubble.position.copy(FG).addScaledVector(rt, 0.55); nextBubble.position.y = FG.y + 0.12; pop(nextBubble, t, T0(18) + 0.5); }

    // HUD
    show(L10, t, at(/^ten$/i, 0, T0(1)) ?? 0.5, T0(1));
    show(Lwind, t, at(/slams/i, T0(2)) ?? T0(2) + 1.2, T0(3));
    show(Lview, t, at(/view/i, T0(3)) ?? T0(3) + 2, T0(4)); show(Lx, t, (at(/view/i, T0(3)) ?? T0(3) + 2) + 0.3, T0(4));
    show(Lslope, t, at(/combed/i, T0(5)) ?? T0(5) + 1, T0(6));
    show(Lroof, t, at(/roof/i, T0(6)) ?? T0(6) + 1.5, T0(7));
    show(Leaves, t, at(/eaves/i, T0(7)) ?? T0(7) + 0.4, T0(8));
    show(Lcluster, t, at(/cluster/i, T0(8)) ?? T0(8) + 3, T0(9));
    show(L24, t, at(/twenty/i, T0(9)) ?? T0(9) + 1.5, T0(10));
    show(Lcalm, t, at(/calm/i, T0(10)) ?? T0(10) + 2.5, T0(11));
    show(Lred, t, at(/redwood/i, T0(12)) ?? T0(12) + 1, T0(13)); show(Lgrey, t, at(/silver/i, T0(12)) ?? T0(12) + 3, T0(13));
    show(Lmeadow, t, at(/lawns/i, T0(13)) ?? T0(13) + 1.5, T0(14));
    show(Lsea, t, at(/windows/i, T0(15)) ?? T0(15) + 1.5, T0(16));
    show(L1965, t, at(/nineteen|1965/i, T0(16)) ?? T0(16) + 3, T0(17)); show(Larch, t, T0(16) + 0.4, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new anim.Director(camera)), scene);
  const V = (x, y, z) => [x, y, z];
  { const base = dir.apply.bind(dir); dir.apply = t => { const i = base(t); const si = sentAt(t); const amp = si === 18 ? 0.35 : si === 10 ? 0.5 : 1;
      if (si === 0) camera.rotateZ(0.1 * Math.sin(t * 2.4)); camera.rotateX(amp * (0.006 * Math.sin(t * 6.3) + 0.004 * Math.sin(t * 13.7))); camera.rotateY(amp * (0.006 * Math.sin(t * 5.1 + 1) + 0.004 * Math.sin(t * 11.3))); return i; }; }
  // S0 hook: skim the waves, rise up the cliff face and over the edge onto the empty headland
  dir.follow(0, (t, u) => { const z = -42 + 3 * Math.sin(u * 4); const x = -62 + 94 * u; const e = edge(z); const climb = smooth(clamp((x - (e - 22)) / 12)); const y = lerp(SEA + 1.0, 2.4, climb) - 1.3 * smooth(clamp((x - e) / 10)); return { pos: V(x, Math.max(y, H(x, z) + 1.0), z), look: V(x + 20, lerp(SEA + 4, 1.6, climb), -44 + 6 * Math.sin(u * 2.5)) }; }, 64);
  // S1 naive row: track along the cottages from the sea side
  dir.follow(T0(1), (t, u) => ({ pos: V(-17 + 2 * u, 3.2 + 1 * u, -30 + 34 * u), look: V(-6, 2.2, -18 + 34 * u) }), 52);
  // S2 wind slams in: low, from the seaward lawns, shaking
  dir.follow(T0(2), (t, u) => ({ pos: V(-16 + 5 * u + 0.06 * Math.sin(t * 31), 1.4 + 0.06 * Math.sin(t * 27), 5 - 4 * u), look: V(-4, 2.6, -1 - 2 * u) }), 58);
  // S3 behind the row: neighbours' blocked view toward the sea
  dir.follow(T0(3), (t, u) => ({ pos: V(11 - 3 * u, 1.7, -18 + 30 * u), look: V(-30, 2.4, -8 + 22 * u) }), 52);
  // S4 barn + hedgerow with sheep
  dir.follow(T0(4), (t, u) => ({ pos: V(16 + 14 * u, 2.6, -36 - 3 * u), look: V(46, 3.2, -44) }), 54);
  // S5 along the wind-combed hedgerow, from the sea end
  dir.follow(T0(5), (t, u) => ({ pos: V(-24 + 26 * u, 2.2 + 3.6 * u, HZ + 8.5 - 1.5 * u), look: V(-4 + 26 * u, 2.2 + 3.0 * u, HZ) }), 56);
  // S6-S7 the roof comes down, wind glides over it; then close along the bare eave
  dir.follow(T0(6), (t, u) => { const k = (t - T0(6)) / (T1(7) - T0(6)); if (t < T0(7)) { const a = 2.4 - 1.1 * k; return { pos: V(3 + Math.sin(a) * 26, 3 + 5 * k, Math.cos(a) * 26), look: V(2, 5 + 4 * (1 - prog(t, T0(6), 2)), 0) }; } const w = clamp((t - T0(7)) / (T1(7) - T0(7))); return { pos: V(-16 + 2 * w, roofY(-11) + 0.6 + 0.3 * w, -14 + 16 * w), look: V(-9, roofY(-9), -2 + 12 * w) }; }, 54);
  // S8 blocks slide together: high wide
  dir.follow(T0(8), (t, u) => { const a = -0.9 - 1.3 * u; return { pos: V(3 + Math.sin(a) * 30, 15 - 5 * u, Math.cos(a) * 30), look: V(3, 2, 0) }; }, 52);
  // S9-S10 one 24 ft block, then dip over the roof into the calm courtyard
  dir.follow(T0(9), (t, u) => { if (t < T0(10)) { const k = clamp((t - T0(9)) / (T0(10) - T0(9))); return { pos: V(-22 + 14 * k, 4 + 2 * k, -21 + 2 * k), look: V(-8 + 5 * k, 3.5, -7) }; } const w = clamp((t - T0(10)) / (T1(10) - T0(10))); return { pos: V(-2.6 + 6 * w, 1.6 + 0.8 * w, 2.8 - 4.5 * w), look: V(10, 3.0 + 3 * w, -2.5 + 7 * w) }; }, 56);
  // S11 the stark new building sticks out: low across the meadow
  dir.follow(T0(11), (t, u) => ({ pos: V(-24 + 12 * u, 1.2 + 1.5 * u, 20 - 2 * u), look: V(3, 4, 0) }), 50);
  // S12 redwood sweeps on, then greys: close track along the south face toward the barn
  dir.follow(T0(12), (t, u) => ({ pos: V(-16 + 30 * u, 2.4 + 1.5 * u, -18 + 1 * u), look: V(-4 + 30 * u, 3.4, -9) }), 54);
  // S13 meadow rises: ground-level glide through the grass
  dir.follow(T0(13), (t, u) => ({ pos: V(-24 + 6 * u, 0.5 + 0.9 * u, -16 + 14 * u), look: V(-8, 2.2, -4 + 8 * u) }), 58);
  // S14 Gus + mower + sheep: low tracking alongside
  dir.follow(T0(14), (t, u) => { const gu = t - T0(14), gz = 15.5 - Math.min(gu, 3.0) * 2.2; return { pos: V(GAGX - 5.2 + 0.5 * u, 1.0, gz - 1.3 - 0.3 * u), look: V(GAGX, 1.3, gz - 1.3) }; }, 56);
  // S15-S16 big sea windows: slide along the sea face; then orbit the cluster with names
  dir.follow(T0(15), (t, u) => { if (t < T0(16)) { const k = clamp((t - T0(15)) / (T0(16) - T0(15))); return { pos: V(-19 + 2 * k, 2.6, -9 + 14 * k), look: V(-11, 2.4, -2 + 10 * k) }; } const w = clamp((t - T0(16)) / (T1(16) - T0(16))); const a = -1.9 + 1.4 * w; return { pos: V(3 + Math.sin(a) * 36, 10 - 2 * w, Math.cos(a) * 36), look: V(3, 4, 0) }; }, 54);
  // S17 golden reveal: rise up from the cliff edge toward the cluster
  dir.follow(T0(17), (t, u) => ({ pos: V(-24 + 6 * u, 3 + 6 * u, 22 - 6 * u), look: V(3, 3.5, 0) }), 54);
  // S18 Gus close in the meadow: arcing in toward him, building behind
  dir.follow(T0(18), (t, u) => { const c = camF(t); return { pos: V(c.x, c.y, c.z), look: V(FG.x, FG.y + 1.3, FG.z) }; }, 50);

  const P = [T0(2), T0(6) + 1.4, T0(8), at(/^ten$/i, 0, T0(1)), at(/twenty/i, T0(9)), at(/calm/i, T0(10)), T0(11) + 1.0, at(/silver/i, T0(12)), T0(14) + 3.1, at(/nineteen/i, T0(16)), T0(17) + 0.6];
  dir.punch(P.filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^ten$/i, 0, T0(1)), T0(1) + 0.4, at(/twenty/i, T0(9)), at(/calm/i, T0(10)), at(/redwood/i, T0(12)), T0(13) + 0.4, T0(14) + 3.1, T0(15) + 0.4, T0(17) + 0.6, T0(18) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.9, type: 'thud' }, { t: T0(8) + 2.0, type: 'thud' }, { t: T0(11) + 1.0, type: 'ding' }, { t: T0(10) + 2.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

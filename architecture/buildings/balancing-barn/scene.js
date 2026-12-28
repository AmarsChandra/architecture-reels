// Balancing Barn — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The barn runs along X. The hill crest (balance point) is at x = 0; the ground falls
// away toward +X. Final barn spans x = -15..+15, so x > 0 is the 15 m overhang.
import { hash, cbox, vcMat, mergeChunks, setRod, withFollow, withBandGuard, sheep, mixer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W_ = words || [];
  const at = (re, after = 0) => (W_.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 220; scene.fog.far = 900;
  scene.add(camera);

  // ---------------- terrain ----------------
  const smooth = k => k * k * (3 - 2 * k);
  const H = (x, z) => {
    let y = -5 * smooth(clamp(x / 15)) - 10 * smooth(clamp((x - 5) / 50));
    const far = smooth(clamp((Math.hypot(Math.max(0, Math.abs(x) - 20), Math.max(0, Math.abs(z) - 14))) / 30));
    y += far * (0.9 * Math.sin(x * 0.045 + 1.3) * Math.sin(z * 0.06) + 0.5 * Math.sin(z * 0.11 + x * 0.02));
    if (x < -160) y += (x + 160) * -0.08;            // rising hills far behind
    return y;
  };
  const FIELD = [0x9ccf7a, 0x8fc46c, 0xa8d585, 0xc9d27a, 0x86bb62, 0xb5d68e, 0xd9cf8a];
  {
    const N = 220, SZ = 880, geo = new THREE.PlaneGeometry(SZ, SZ, N, N); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z));
      const fi = Math.floor((x + 18) / 44), fj = Math.floor((z + 22) / 52);
      const near = Math.abs(x) < 34 && Math.abs(z) < 22;
      c.set(near ? 0x9ccf7a : FIELD[Math.floor(hash(fi, fj) * FIELD.length)]);
      c.multiplyScalar(0.94 + 0.12 * hash(i, 3));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    var terrainMat = vcMat({ transparent: true, opacity: 1 });
    const t = new THREE.Mesh(geo, terrainMat); t.receiveShadow = true; scene.add(t);
  }
  // near ground: 1 m speckled patchwork (mown stripes + per-triangle shade) for close-up texture
  {
    const X0 = -90, X1 = 120, Z0 = -46, Z1 = 50, geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, X1 - X0, Z1 - Z0).toNonIndexed(); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color(), base = new THREE.Color(0x9ccf7a);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z) + 0.04); }
    for (let f = 0; f < p.count; f += 3) {
      const cx = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, cz = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3;
      const stripe = Math.floor((cz + 200) / 3) % 2 ? 1.07 : 0.93;
      c.copy(base).multiplyScalar(stripe * (0.84 + 0.3 * hash(Math.floor(cx * 3) + 999, Math.floor(cz * 3))));
      if (hash(Math.floor(cx * 2), Math.floor(cz * 2) + 77) > 0.93) c.lerp(new THREE.Color(0x6e9e4e), 0.6);
      for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (f + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, vcMat()); m.receiveShadow = true; scene.add(m);
  }
  // clouds
  { const r = rng(5), cm = kit.mat(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.35 });
    for (let n = 0; n < 46; n++) { const g = new THREE.Group(), x = -400 + r() * 800, z = -400 + r() * 800, y = 55 + r() * 70;
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + r() * 8, 0), cm); b.position.set(k * 9 - 13, r() * 3, r() * 6); b.scale.y = 0.55; g.add(b); }
      g.position.set(x, y, z); g.scale.setScalar(0.7 + r() * 0.9); scene.add(g); } }
  // trees flanking the hook flight path
  for (let x = 26; x < 90; x += 4.5) { const z = (Math.round(x / 4.5) % 2) ? 3.2 : 14.2; kit.tree(scene, [x, H(x, z), z], 1.1 + hash(x, 3) * 0.6); }
  // hedgerows along field edges (kept off the barn and the camera lanes)
  const keepOut = (x, z) => (x > -46 && x < 40 && Math.abs(z) < 26) || (x > 20 && x < 100 && Math.abs(z - 10) < 7);
  {
    const geos = [], hc = [0x4f7f3a, 0x5a8a42, 0x47733a];
    for (let fi = -9; fi <= 9; fi++) for (let z = -400; z < 400; z += 4) {
      const x = fi * 44 - 18; if (hash(fi, Math.floor(z / 52)) < 0.3 || keepOut(x, z)) continue;
      const y = H(x, z), hh = 1.4 + hash(fi * 7, z) * 0.7;
      geos.push(cbox(x - 0.7, x + 0.7, y - 0.5, y + hh, z - 2.1, z + 2.1, hc[(fi + z) & 1 ? 0 : 1], hc[2]));
    }
    for (let fj = -8; fj <= 8; fj++) for (let x = -400; x < 400; x += 4) {
      const z = fj * 52 - 22; if (hash(Math.floor(x / 44), fj * 5) < 0.3 || keepOut(x, z)) continue;
      const y = H(x, z), hh = 1.4 + hash(x, fj * 3) * 0.7;
      geos.push(cbox(x - 2.1, x + 2.1, y - 0.5, y + hh, z - 0.7, z + 0.7, hc[(fj + x) & 1 ? 1 : 0], hc[2]));
    }
    mergeChunks(scene, geos, vcMat(), 160);
  }
  // trees: hedge trees, a wood behind the barn, a few close-up ones along the hook path
  {
    const r = rng(41);
    for (let n = 0; n < 220; n++) {
      const x = -380 + r() * 760, z = -380 + r() * 760; if (keepOut(x, z)) continue;
      kit.tree(scene, [x, H(x, z), z], 1.6 + r() * 1.8);
    }
    for (let n = 0; n < 90; n++) { const x = -60 - r() * 70, z = -40 - r() * 80; kit.tree(scene, [x, H(x, z), z], 2.2 + r() * 1.6); }
    for (let n = 0; n < 34; n++) { const x = 30 + r() * 80, z = 10 + (r() < 0.5 ? -1 : 1) * (8 + r() * 10); kit.tree(scene, [x, H(x, z), z], 1.3 + r() * 1.2); }
    for (let n = 0; n < 14; n++) { const x = -40 - r() * 20, z = 10 + r() * 22; kit.tree(scene, [x, H(x, z), z], 1.8 + r()); }
  }
  // grass tufts, wildflowers and a fence: close detail for the camera
  {
    const r = rng(77), geos = [], tc = [0x7fb85a, 0x6aa84c, 0x8fc867, 0x5d9a44];
    const add = (x, z) => {
      if (x > -16.5 && x < 16.5 && Math.abs(z) < 4.6) return;
      if (Math.hypot(x + 7.5, z - 6.4) < 2.2 || Math.hypot(x - 12.6, z - 2.0) < 2.2) return;
      const y = H(x, z), s = 0.5 + r() * 0.8;
      const g = new THREE.ConeGeometry(0.13 * s, 0.42 * s, 4).toNonIndexed(); g.translate(x, y + 0.17 * s, z);
      const c = new THREE.Color(tc[Math.floor(r() * 4)]), cols = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < cols.length; i += 3) cols.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.deleteAttribute('uv'); geos.push(g);
      if (r() < 0.15) geos.push(cbox(x + 0.12, x + 0.22, y + 0.22, y + 0.32, z - 0.05, z + 0.05, r() < 0.5 ? 0xfff6d8 : 0xffd34a));
    };
    for (let n = 0; n < 9000; n++) add(-70 + r() * 170, -34 + r() * 76);
    for (let n = 0; n < 5000; n++) add(20 + r() * 90, 2 + r() * 16);
    for (let n = 0; n < 120; n++) { const x = -70 + r() * 50, z = 14 + r() * 26; const y = H(x, z); geos.push(cbox(x - 0.15, x + 0.15, y - 0.1, y + 0.1, z - 0.12, z + 0.12, 0xb9b2a4)); }
    for (let x = -60; x <= 30; x += 3) for (const z of [-13, 13]) { const y = H(x, z); geos.push(cbox(x - 0.08, x + 0.08, y - 0.2, y + 1.2, z - 0.08, z + 0.08, 0x8a6a4a)); geos.push(cbox(x - 1.5, x + 1.5, y + 0.85, y + 0.95, z - 0.04, z + 0.04, 0x9a7a5a)); geos.push(cbox(x - 1.5, x + 1.5, y + 0.45, y + 0.55, z - 0.04, z + 0.04, 0x9a7a5a)); }
    mergeChunks(scene, geos, vcMat(), 60, { cast: false });
  }
  // country lane with cars
  const LZ = -34;
  {
    const geos = [];
    for (let x = -440; x < 440; x += 3) { const y = H(x, LZ); geos.push(cbox(x - 1.6, x + 1.6, y - 0.4, y + 0.08, LZ - 2.8, LZ + 2.8, 0x8b8f93)); }
    mergeChunks(scene, geos, vcMat({ roughness: 0.9 }), 200, { cast: false });
  }
  const cars = [0, 1, 2, 3, 4].map(n => ({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n], 0), x0: n * 170, v: n % 2 ? -11 : 12 }));
  on(t => cars.forEach(o => {
    const x = -400 + (((o.x0 + o.v * t) % 800) + 800) % 800, z = LZ + (o.v > 0 ? 1.3 : -1.3);
    const y = H(x, z), s = (H(x + 1, z) - H(x - 1, z)) / 2;
    o.c.position.set(x, y + 0.08, z); o.c.rotation.set(0, o.v > 0 ? 0 : Math.PI, o.v > 0 ? Math.atan(s) : -Math.atan(s));
  }));
  // gravel drive + parked car + guests near the barn's land end
  { const geos = []; for (let x = -60; x < -30; x += 2) geos.push(cbox(x - 1, x + 1, H(x, 6) - 0.3, H(x, 6) + 0.06, 4.5, 7.5, 0xd8cdb5)); for (let z = 7.5; z > LZ; z -= 2) geos.push(cbox(-61.5, -58.5, H(-60, z) - 0.3, H(-60, z) + 0.06, z - 1, z + 1, 0xd8cdb5)); mergeChunks(scene, geos, vcMat(), 200, { cast: false }); }
  kit.car(scene, [-38, H(-38, 6), 6], 0x4f8fd6, 0);

  // sheep: a grazing flock on the slope and the plateau
  const flock = [];
  { const r = rng(9);
    const spots = [];
    for (let n = 0; n < 40; n++) spots.push([18 + r() * 70, -26 + r() * 52]);
    for (let n = 0; n < 16; n++) spots.push([-40 - r() * 40, 14 + r() * 30]);
    spots.push([10.2, -0.8], [11.4, 0.9]);
    spots.push([15.2, 1.2], [16.0, -0.6], [15.4, 3.4]);        // the three that watch Gus
    spots.forEach(([x, z], n) => { if (Math.abs(z - 10) < 3.5 && x > 22) z += 7; const sh = sheep(kit, scene, 1); flock.push({ g: sh, x, z, a: r() * 6.28, ph: r() * 6, w: n >= spots.length - 3 }); });
  }
  on(t => flock.forEach((s, n) => {
    const wob = s.w ? 0 : 0.6;
    const x = s.x + Math.sin(t * 0.25 + s.ph) * wob, z = s.z + Math.cos(t * 0.2 + s.ph) * wob;
    s.g.position.set(x, H(x, z), z); s.g.userData.graze(t, s.ph);
    if (!s.w) s.g.rotation.y = s.a + Math.sin(t * 0.3 + s.ph) * 0.4;
  }));

  // ---------------- the barn ----------------
  const W = 6.6, WH = 3.4, R = 2.5, BAY = 3, NB = 10;
  const pivot = new THREE.Group(); pivot.position.set(0, 0.05, 0); scene.add(pivot);
  const inner = new THREE.Group(); pivot.add(inner);
  // materials
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x4a3b31, roughness: 0.9, side: THREE.DoubleSide, transparent: true });
  const tileCanvas = document.createElement('canvas'); tileCanvas.width = 256; tileCanvas.height = 256;
  const tileTex = new THREE.CanvasTexture(tileCanvas); tileTex.colorSpace = THREE.SRGBColorSpace; tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  const roofCanvas = document.createElement('canvas'); roofCanvas.width = 256; roofCanvas.height = 256;
  const roofTex = new THREE.CanvasTexture(roofCanvas); roofTex.colorSpace = THREE.SRGBColorSpace; roofTex.wrapS = roofTex.wrapT = THREE.RepeatWrapping;
  const drawTiles = (cv, tex, k, roof) => {      // k: 0 = plain polished steel, 1 = picks up sky / grass
    const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    const top = roof ? new THREE.Color(0xd5dde5).lerp(new THREE.Color(0xa9d0ee), k) : new THREE.Color(0xdde4ea).lerp(new THREE.Color(0xa8cdea), k);
    const bot = roof ? new THREE.Color(0xc2cbd3).lerp(new THREE.Color(0xc9e0f2), k) : new THREE.Color(0x8e98a3).lerp(new THREE.Color(0x8fc46c), k);
    const mid = new THREE.Color(0xcfd6dd).lerp(new THREE.Color(0xe8f0f4), k);
    gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(0.5, '#' + mid.getHexString()); gr.addColorStop(1, '#' + bot.getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const rows = 12, cols = 8, tw = 256 / cols, th = 256 / rows;
    for (let rI = 0; rI < rows; rI++) for (let cI = -1; cI < cols; cI++) {
      const x = cI * tw + (rI % 2) * tw / 2, y = rI * th, hv = hash(rI * 13 + 1, cI + 7);
      g.fillStyle = hv > 0.5 ? `rgba(255,255,255,${(hv - 0.5) * 0.7})` : `rgba(30,45,60,${(0.5 - hv) * 0.45})`; g.fillRect(x + 1, y + 1, tw - 2, th - 2);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1, y + 1, tw - 2, 2);
    }
    const sh = g.createLinearGradient(0, 256, 256, 0);
    sh.addColorStop(0.3, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(55,65,78,0.5)'; g.lineWidth = 1.5;
    for (let rI = 0; rI <= rows; rI++) { g.beginPath(); g.moveTo(0, rI * th); g.lineTo(256, rI * th); g.stroke(); }
    for (let rI = 0; rI < rows; rI++) for (let cI = 0; cI <= cols; cI++) { const x = cI * tw + (rI % 2) * tw / 2; g.beginPath(); g.moveTo(x, rI * th); g.lineTo(x, rI * th + th); g.stroke(); }
    tex.needsUpdate = true;
  };
  drawTiles(tileCanvas, tileTex, 0, false); drawTiles(roofCanvas, roofTex, 0, true);
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.35, metalness: 0.15, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: tileTex });
  const roofTileMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.35, metalness: 0.15, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: roofTex });
  const floorMat = kit.mat(0x5a524a, { unique: true, transparent: true });
  const winMat = kit.mat(0x2c3e50, { roughness: 0.25, unique: true });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe3f5, roughness: 0.1, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
  const trussMat = kit.mat(0xff7a2f, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0.3 });
  const inMat = kit.mat(0xefe6d6, { unique: true });

  const bays = [];
  const roofA = Math.atan2(R, W / 2), roofL = Math.hypot(R, W / 2) + 0.35;
  for (let i = 0; i < NB; i++) {
    const cx = -15 + BAY / 2 + i * BAY;
    const g = new THREE.Group(); g.position.x = cx; inner.add(g);
    const shell = [];
    // floor (bay 8 has the glass panel)
    if (i === 8) {
      for (const s of [1, -1]) kit.box(g, [BAY, 0.42, 0.9], 0, [0, 0, s * (W / 2 - 0.45)], { material: inMat });
      kit.box(g, [0.35, 0.42, W - 1.8], 0, [-1.32, 0, 0], { material: inMat }); kit.box(g, [0.35, 0.42, W - 1.8], 0, [1.32, 0, 0], { material: inMat });
      kit.box(g, [2.3, 0.06, W - 1.8], 0, [0, 0.33, 0], { material: glassMat }).castShadow = false;
      for (const zz of [-0.8, 0.8]) kit.box(g, [2.3, 0.08, 0.08], 0x3a3f47, [0, 0.34, zz]);
    } else kit.box(g, [BAY, 0.4, W], 0, [0, 0, 0], { material: floorMat });
    for (const s of [1, -1]) {
      const wall = kit.box(g, [BAY, WH, 0.2], 0, [0, 0.4, s * (W / 2 - 0.1)], { material: timberMat }); shell.push(wall);
      if ([1, 3, 4, 6, 7, 9].includes(i)) kit.box(g, [1.7, 1.5, 0.26], 0, [0, 1.4, s * (W / 2 - 0.1)], { material: winMat });
      const rf = kit.box(g, [BAY + 0.02, 0.2, roofL], 0, [0, WH + 0.4 + R / 2, s * W / 4], { material: timberMat, center: true });
      rf.rotation.x = s * roofA; rf.userData.roof = true; shell.push(rf);
    }
    // interior floor finish (seen through the glass-floor shot)
    kit.box(g, [BAY - 0.02, 0.02, W - 0.5], 0, [0, 0.4, 0], { material: inMat }).visible = i !== 8;
    // steel truss hidden in the walls and roof
    const truss = [], zT = W / 2 - 0.45, yb = 0.5, yt = WH + 0.25;
    for (const s of [1, -1]) {
      const z = s * zT;
      truss.push(kit.rod(g, [-1.5, yb, z], [1.5, yb, z], 0.09, 0, { material: trussMat }));
      truss.push(kit.rod(g, [-1.5, yt, z], [1.5, yt, z], 0.09, 0, { material: trussMat }));
      truss.push(kit.rod(g, [-1.5, yb, z], [-1.5, yt, z], 0.08, 0, { material: trussMat }));
      if (i === NB - 1) truss.push(kit.rod(g, [1.5, yb, z], [1.5, yt, z], 0.08, 0, { material: trussMat }));
      truss.push(i % 2 ? kit.rod(g, [-1.5, yb, z], [1.5, yt, z], 0.08, 0, { material: trussMat }) : kit.rod(g, [-1.5, yt, z], [1.5, yb, z], 0.08, 0, { material: trussMat }));
      truss.push(kit.rod(g, [-1.5, yt, z], [-1.5, WH + 0.35 + R * 0.86, 0], 0.07, 0, { material: trussMat }));
    }
    truss.push(kit.rod(g, [-1.5, WH + 0.35 + R * 0.86, 0], [1.5, WH + 0.35 + R * 0.86, 0], 0.08, 0, { material: trussMat }));
    truss.push(kit.rod(g, [-1.5, yb, -zT], [-1.5, yb, zT], 0.07, 0, { material: trussMat }));
    truss.push(kit.rod(g, [-1.5, yb, -zT], [1.5, yb, zT], 0.06, 0, { material: trussMat }));
    // bay highlight ring
    const ringMat = kit.mat(i < 5 ? 0x5fd36a : 0xff9a3d, { unique: true, transparent: true, opacity: 0.55, emissive: i < 5 ? 0x2fa040 : 0xff7a1a, emissiveIntensity: 0.5 });
    const ring = new THREE.Group(); g.add(ring);
    kit.box(ring, [BAY - 0.3, 0.25, W + 0.5], 0, [0, -0.15, 0], { material: ringMat });
    for (const s of [1, -1]) { const b = kit.box(ring, [BAY - 0.3, 0.25, roofL + 0.2], 0, [0, WH + 0.62 + R / 2, s * W / 4], { material: ringMat, center: true }); b.rotation.x = s * roofA; }
    for (const s of [1, -1]) kit.box(ring, [BAY - 0.3, WH + 0.4, 0.25], 0, [0, -0.1, s * (W / 2 + 0.15)], { material: ringMat });
    ring.visible = false;
    bays.push({ g, cx, shell, truss, ring, i });
  }
  // gable ends: land end (timber/tiles, door) and the fully glazed far end
  const gable = new THREE.Shape(); gable.moveTo(-W / 2, 0); gable.lineTo(W / 2, 0); gable.lineTo(W / 2, WH + 0.4); gable.lineTo(0, WH + 0.4 + R); gable.lineTo(-W / 2, WH + 0.4); gable.closePath();
  const gGeo = new THREE.ShapeGeometry(gable); gGeo.rotateY(Math.PI / 2);
  { // fix UVs to 0..1 so the tile texture maps
    const p = gGeo.attributes.position, uv = gGeo.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getZ(k) + W / 2) / W * 2.2, p.getY(k) / (WH + 0.4) * 1);
  }
  const landEnd = new THREE.Mesh(gGeo, timberMat); landEnd.position.set(-1.52, 0, 0); landEnd.castShadow = true; bays[0].g.add(landEnd); bays[0].shell.push(landEnd);
  kit.box(bays[0].g, [0.1, 2.3, 1.2], 0x2c3e50, [-1.56, 0.4, 1.4]);
  const farEnd = new THREE.Mesh(gGeo, glassMat); farEnd.position.set(1.52, 0, 0); bays[NB - 1].g.add(farEnd);
  for (const zz of [-W / 2 + 0.05, 0, W / 2 - 0.05]) kit.box(bays[NB - 1].g, [0.12, WH + 0.4 + (zz === 0 ? R : 0), 0.12], 0x3a3f47, [1.52, 0, zz]);
  kit.box(bays[NB - 1].g, [0.12, 0.12, W], 0x3a3f47, [1.52, WH + 0.4, 0]);
  // interior: sofa, table, a guest at the glass floor (living room is in the last bays)
  const living = new THREE.Group(); inner.add(living);
  kit.box(living, [2.4, 0.5, 0.9], 0x6c7a89, [12.6, 0.4, -2.3]); kit.box(living, [2.4, 0.5, 0.25], 0x6c7a89, [12.6, 0.9, -2.75]);
  kit.box(living, [1.2, 0.45, 0.7], 0xb08a5a, [12.4, 0.4, -1.0]);
  kit.box(living, [1.0, 0.75, 1.6], 0xb08a5a, [6.5, 0.4, 1.6]);
  const guestIn = kit.person(living, [10.5, 0.4, 2.2], 1); guestIn.rotation.y = 0.4;
  const lamp = kit.box(living, [0.3, 1.6, 0.3], 0xf2c14e, [13.8, 0.4, 2.4]);

  // swing hanging under the very tip
  const swing = new THREE.Group(); swing.position.set(13.6, 0, 0); inner.add(swing);
  const swingArm = new THREE.Group(); swing.add(swingArm);
  const SL = 4.5;
  for (const s of [1, -1]) kit.rod(swingArm, [0, 0, s * 0.35], [0, -SL, s * 0.35], 0.03, 0x3a3f47);
  kit.box(swingArm, [0.45, 0.07, 0.8], 0xb08a5a, [0, -SL, 0], { center: true });
  const swinger = new THREE.Group(); swingArm.add(swinger); kit.person(swinger, [0, -SL + 0.02, 0], 0.62); kit.box(swinger, [0.55, 0.16, 0.36], 0x161616, [0.3, -SL + 0.06, 0]); kit.box(swinger, [0.14, 0.5, 0.34], 0x161616, [0.55, -SL - 0.44, 0]);
  swing.visible = false;

  // concrete core under the land half
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xa4a9ae, roughness: 0.9, transparent: true, opacity: 0.92, depthTest: false });
  const core = kit.box(inner, [15, 4.0, W + 1.0], 0, [-7.5, -4.0, 0], { material: coreMat }); core.renderOrder = 5;
  const coreEdges = new THREE.LineSegments(new THREE.EdgesGeometry(core.geometry), new THREE.LineBasicMaterial({ color: 0x5a5f64, depthTest: false, transparent: true })); coreEdges.renderOrder = 6; core.add(coreEdges);
  const coreTop = kit.box(inner, [15.2, 0.06, W + 1.2], 0xb8bcc0, [-7.5, -0.02, 0]);
  core.visible = false; coreTop.visible = false;
  const truck = mixer(kit, scene); truck.position.set(-27, H(-27, 10), 11); truck.rotation.y = 0.5; truck.visible = false;

  // push arrow (rigid beam beat)
  const arrow = new THREE.Group(); scene.add(arrow); arrow.visible = false;
  { const m = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 12), m); cone.rotation.x = Math.PI; cone.position.y = 0.8; arrow.add(cone);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 3, 10), m); sh.position.y = 3.1; arrow.add(sh); }
  // vibration wave over the tip
  const wave = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), kit.mat(0xff7a2f, { emissive: 0xff5a1a, emissiveIntensity: 0.6 })); scene.add(m); m.visible = false; wave.push(m); }
  // walkers inside the barn (x-ray bounce beat)
  const walkers = [0, 1, 2].map(n => kit.person(inner, [0, 0.4, 0], 1)); walkers.forEach(p => (p.visible = false));
  // dimension rods
  const dimMat = kit.mat(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.5 });
  const dim30 = kit.rod(scene, [-30, WH + R + 1.6, 0], [0, WH + R + 1.6, 0], 0.14, 0, { material: dimMat }); dim30.rotation.z = -Math.PI / 2; dim30.visible = false;
  const dim15 = kit.rod(scene, [0, -0.6, W / 2 + 0.6], [15, -0.6, W / 2 + 0.6], 0.14, 0, { material: dimMat }); dim15.visible = false;
  const warn = kit.label(scene, '!', [0, 0, 0], 3.2, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // Gus the pigeon, his twig wand and sparkles
  const gus = kit.pigeon(scene, 0.45); gus.visible = false;
  const wand = new THREE.Group(); gus.add(wand); wand.position.set(1.05, 1.15, 0);
  kit.rod(wand, [0, 0, 0], [0.9, 0.5, 0], 0.035, 0x7a5a3a);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), kit.mat(0xffe066, { emissive: 0xffc800, emissiveIntensity: 1 })); star.position.set(0.95, 0.53, 0); wand.add(star);
  wand.visible = false;
  const sparks = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), kit.mat(0xfff2a8, { emissive: 0xffd84a, emissiveIntensity: 1.2 })); scene.add(m); m.visible = false; sparks.push(m); }
  const abra = kit.bubble(scene, 'Rise!', [0, 0, 0], 0.55); abra.visible = false;
  const ooh = kit.bubble(scene, 'Ooooh!', [0, 0, 0], 0.55); ooh.visible = false;
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 0.32); nextBubble.visible = false;

  // ---------------- HUD labels (pinned to the camera, upper part of the frame) ----------------
  const hud = (text, frac, h, opts) => {
    const d = 10, half = d * Math.tan(THREE.MathUtils.degToRad(25)) / camera.aspect;
    const s = kit.label(camera, text, [0, (1 - 2 * frac) * half, -d], h, opts); s.material.depthTest = false; s.visible = false; return s;
  };
  const L30 = hud('30 m', 0.2, 1.6), L15 = hud('15 m = HALF', 0.2, 1.3);
  const Lcore = hud('CONCRETE CORE', 0.2, 1.0), Ltruss = hud('STEEL TRUSS', 0.2, 1.1, { color: '#ffb27a' });
  const Lbeam = hud('ONE STIFF BEAM', 0.2, 1.0);
  const Lbays = hud('10 BAYS × 3 m', 0.17, 1.1), L5 = hud('5 ON THE GROUND', 0.29, 0.85, { color: '#9cf0a0' });
  const Lbounce = hud('BOING?', 0.2, 1.2, { color: '#ffd23f' }), Lsteady = hud('NO BOUNCE', 0.2, 1.1, { color: '#9cf0a0' });
  const Ltiles = hud('STEEL TILES', 0.2, 1.1), Lglass = hud('GLASS FLOOR', 0.2, 1.1);
  const L2010 = hud('2010', 0.16, 1.6), Larch = hud('MVRDV + MOLE ARCHITECTS', 0.28, 0.62);
  const title = hud('BALANCING BARN', 0.18, 1.05), sub = hud('Thorington, Suffolk · 2010', 0.28, 0.6);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const sentAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 <= t) i = k; return i; };
  const GX = 12.0, GZ = 2.2;              // Gus's magic spot under the overhang
  const FGX = -7.5, FGZ = 6.4;            // Gus's final spot beside the barn

  // ---------------- timeline ----------------
  on(t => {
    const si = sentAt(t);
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0); sun.position.set(120 + 120 * prog(t, T0(17) - 0.3, 1.6), sun.position.y, 140);

    // slide: S0 (hook), reset S1, slide again S2, then stays
    let slide = 1;
    if (si === 0) slide = prog(t, 1.2, 2.2, ease.inOut);
    else if (si === 1) slide = 0;
    else if (si === 2) slide = prog(t, T0(2) + 0.5, 2.4, ease.inOut);
    inner.position.x = lerp(-15, 0, slide);
    // tip (S3) then lifted back level as the core goes in (S4)
    let tip = 0;
    if (si === 3) { const k = prog(t, T0(3) + 0.5, 1.6, ease.in); tip = -0.32 * k + Math.sin((t - T0(3)) * 14) * 0.012 * k; }
    if (si === 4) tip = -0.32 * (1 - prog(t, T0(4) + 0.4, 1.6, ease.inOut));
    pivot.rotation.z = tip;
    pivot.position.y = 0.05;
    // sag (S5) / bounce (S9-S10)
    let A = 0;
    if (si === 5) A = 1.6 * prog(t, T0(5) + 0.6, 2.0, ease.inOut);
    if (si === 6) A = 1.6 * (1 - prog(t, T0(6) + 1.0, 2.2, ease.inOut));
    if (si === 9) A = 0.4 * Math.sin((t - T0(9)) * 8) * prog(t, T0(9) + 1.2, 1.0);
    if (si === 10) A = 0.4 * Math.sin((t - T0(9)) * 8) * (1 - prog(t, T0(10) + 0.3, 2.0, ease.out));
    const sag = x => (x > 0 ? -A * (x / 15) * (x / 15) : 0);
    bays.forEach(b => { const x = b.cx; b.g.position.y = sag(x); b.g.rotation.z = x > 0 ? Math.atan(-2 * A * x / 225) : 0; });

    // x-ray (S6-S10): shell turns see-through, truss grows bay by bay
    const xr = si >= 6 && si <= 10 ? prog(t, T0(6), 0.6) * (1 - prog(t, T1(10) - 0.35, 0.35)) : 0;
    timberMat.opacity = 1 - 0.78 * xr; timberMat.depthWrite = xr < 0.4; floorMat.opacity = 1 - 0.3 * xr;
    bays.forEach(b => b.truss.forEach((r, n) => {
      const ta = T0(6) + 0.5 + b.i * 0.22 + (n % 4) * 0.05;
      const k = si >= 6 && si <= 10 ? prog(t, ta, 0.5, ease.out) : 0;
      kit.growRod(r, k); r.visible = k > 0.001 && xr > 0.05;
    }));
    trussMat.emissiveIntensity = 0.3 + (si === 7 ? 1.2 * (0.5 + 0.5 * Math.sin((t - T0(7)) * 6)) : 0);

    // bays ring highlight (S8)
    bays.forEach(b => { const ta = T0(8) + 0.3 + b.i * 0.24; b.ring.visible = si === 8 && t >= ta; if (b.ring.visible) kit.popScale(b.ring, prog(t, ta, 0.35, ease.back)); });

    // tiles (S11 sweep) + reflection (S12)
    bays.forEach(b => {
      const ta = T0(11) + 0.6 + b.i * 0.3, tiled = t >= ta;
      b.shell.forEach(m => { m.material = tiled ? (m.userData.roof ? roofTileMat : tileMat) : timberMat; });
      const k = prog(t, ta, 0.35, ease.back); b.g.scale.set(1, si === 11 ? 1 + 0.06 * Math.sin(k * Math.PI) : 1, si === 11 ? 1 + 0.08 * Math.sin(k * Math.PI) : 1);
    });
    const rk = prog(t, T0(12) + 0.4, 2.2, ease.inOut);
    if (Math.abs(rk - (drawTiles.k ?? -1)) > 0.01) { drawTiles(tileCanvas, tileTex, rk, false); drawTiles(roofCanvas, roofTex, rk, true); drawTiles.k = rk; }
    const glint = si === 11 ? 0.25 * Math.max(0, Math.sin((t - T0(11)) * 5)) : 0;
    tileMat.emissiveIntensity = 0.08 + glint + 0.12 * rk; roofTileMat.emissiveIntensity = tileMat.emissiveIntensity;

    // concrete core + mixer (S4 onward)
    const coreK = si >= 4 ? prog(t, T0(4) + 0.3, 1.6, ease.out) : 0;
    core.visible = coreK > 0.001 && si === 4; coreTop.visible = core.visible;
    core.scale.y = Math.max(0.001, coreK); core.position.y = -4.0 * coreK;
    terrainMat.opacity = 1;
    terrainMat.depthWrite = terrainMat.opacity > 0.98;
    truck.visible = si === 4; truck.userData.spin(t);

    // arrow (S7)
    arrow.visible = si === 7 && t > T0(7) + 0.8;
    arrow.position.set(14, WH + R + 1.2 + Math.abs(Math.sin((t - T0(7)) * 5)) * 0.8, 0);

    // walkers (S9-S10)
    walkers.forEach((p, n) => {
      p.visible = si === 9 || si === 10;
      const x = Math.min(13.5 - n * 1.3, -10 + (t - T0(9)) * 6 - n * 1.6);
      const jump = si === 10 ? Math.abs(Math.sin((t - T0(10)) * 7 + n)) * 0.45 : Math.abs(Math.sin(t * 9 + n)) * 0.06;
      p.position.set(x, 0.4 + sag(x) + jump, (n - 1) * 1.5);
    });
    // wave (S9-S10): amplitude follows the bounce
    wave.forEach((m, k) => {
      m.visible = si === 9 || si === 10;
      const x = -1 + k * 0.62, amp = Math.abs(A) * 2.6 + 0.02;
      m.position.set(x, WH + R + 2.6 + Math.sin(k * 0.9 - t * 9) * amp, 0);
    });
    warn.visible = (si === 3 && t > T0(3) + 0.8) || (si === 5 && t > T0(5) + 1.5);
    if (warn.visible) { pop(warn, t, si === 3 ? T0(3) + 0.8 : T0(5) + 1.5); warn.position.set(15, WH + R + (si === 3 ? -2.5 : 1.0), 0); }

    // dimension rods
    dim30.visible = si === 1 && t > T0(1) + 0.8; if (dim30.visible) { dim30.scale.y = Math.max(0.001, 30 * prog(t, T0(1) + 0.8, 1.2, ease.out)); dim30.position.set(-30, WH + R + 1.6, 0); }
    dim15.visible = si === 2 && t > T0(2) + 2.6; if (dim15.visible) { dim15.rotation.z = -Math.PI / 2; dim15.position.set(0, -0.8, W / 2 + 0.6); dim15.scale.y = Math.max(0.001, 15 * prog(t, T0(2) + 2.6, 0.9, ease.out)); }

    // swing (S15 onward)
    swing.visible = si >= 15;
    swingArm.rotation.z = si === 15 ? 0.75 * Math.sin((t - T0(15)) * 2.6) : 0.25 * Math.sin(t * 2.0);
    swinger.visible = si >= 15 && si <= 17;
    living.visible = true;

    // Gus
    gus.visible = false; wand.visible = false; gus.scale.setScalar(si === 18 ? 0.6 : 0.5);
    if (si === 14) {
      gus.visible = true; wand.visible = true;
      const u = t - T0(14), hop = Math.abs(Math.sin(u * 5)) * 0.12 * (u > 1.2);
      gus.position.set(GX, H(GX, GZ) + hop, GZ); gus.rotation.y = -0.55;
      gus.userData.flap(t, u > 2.2 && u < 2.8);
      wand.rotation.z = Math.sin(u * 7) * 0.5; wand.rotation.y = Math.cos(u * 5) * 0.3;
      flock.filter(s => s.w).forEach((s, n) => { s.g.rotation.y = Math.atan2(-(GZ - s.z), GX - s.x); s.g.userData.head.rotation.z = u > 2.6 ? 0.25 : -0.3; });
    } else if (si === 18) {
      gus.visible = true; const u = t - T0(18);
      gus.position.set(FGX, H(FGX, FGZ) + (u < 0.45 ? 0.5 * (1 - prog(t, T0(18), 0.45, ease.out)) : 0), FGZ);
      gus.rotation.y = -Math.PI / 2 + 0.75 + Math.sin(u * 2.4) * 0.08; gus.userData.flap(t, u < 0.45);
    }
    sparks.forEach((m, k) => {
      m.visible = si === 14 && t > T0(14) + 0.8;
      if (!m.visible) return;
      const ph = ((t - T0(14)) * 0.9 + k / sparks.length) % 1;
      const sp = new THREE.Vector3(GX + 0.6, H(GX, GZ) + 1.2, GZ - 0.4);
      m.position.set(sp.x + Math.sin(k * 2.3) * ph * 1.4, sp.y + ph * 2.2, sp.z + Math.cos(k * 1.7) * ph * 1.2);
      m.rotation.y = t * 4 + k; m.scale.setScalar(1 - ph * 0.6);
    });
    abra.visible = si === 14 && t > T0(14) + 0.9; if (abra.visible) { abra.position.set(GX + 0.2, H(GX, GZ) + 0.85, GZ + 0.2); pop(abra, t, T0(14) + 0.9); }
    ooh.visible = si === 14 && t > T0(14) + 2.6; if (ooh.visible) { ooh.position.set(15.6, H(15.6, 1.2) + 1.3, 1.6); pop(ooh, t, T0(14) + 2.6); }
    nextBubble.visible = si === 18 && t > T0(18) + 0.5;
    if (nextBubble.visible) { const rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); nextBubble.position.set(FGX, H(FGX, FGZ) + 0.62, FGZ).addScaledVector(rt, 0.55); pop(nextBubble, t, T0(18) + 0.5); }

    // HUD
    show(L30, t, at(/thirty|^30/i, T0(1)) ?? T0(1) + 1.2, T0(2));
    show(L15, t, at(/fifteen|^15/i, T0(2)) ?? T0(2) + 2.4, T0(3));
    show(Lcore, t, at(/concrete/i, T0(4)) ?? T0(4) + 2, T0(5));
    show(Ltruss, t, at(/truss/i, T0(6)) ?? T0(6) + 1.2, T0(7));
    show(Lbeam, t, at(/rigid/i, T0(7)) ?? T0(7) + 1.2, T0(8));
    show(Lbays, t, at(/^ten$|^10$/i, T0(8)) ?? T0(8) + 0.8, T0(9));
    show(L5, t, at(/^five$/i, T0(8)) ?? T0(8) + 2.6, T0(9));
    show(Lbounce, t, at(/bounce/i, T0(9)) ?? T0(9) + 2.8, T0(10));
    show(Lsteady, t, T0(10) + 2.4, T0(11));
    show(Ltiles, t, at(/tiles/i, T0(11)) ?? T0(11) + 1.8, T0(12));
    show(Lglass, t, at(/glass/i, T0(13)) ?? T0(13) + 1.6, T0(14));
    show(L2010, t, at(/2010|twenty/i, T0(16)) ?? T0(16) + 1, T0(17));
    show(Larch, t, at(/MVRDV|M\.?$/i, T0(16)) ?? T0(16) + 2, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new Director(camera)), scene);
  const V = (x, y, z) => [x, y, z];
  const lin = u => u;
  // S0 hook: rush low up the valley between trees, over sheep, toward the crest as the barn slides out
  dir.follow(0, (t, u) => { const k = 0.8 * u + 0.2 * ease.out(u); const x = 88 - 66 * k, z = 8.7 + 1.5 * Math.sin(u * 6) - 2 * k; return { pos: V(x, H(x, z) + 0.8 + 2.8 * k * k, z), look: V(lerp(50, 3, k), lerp(-12, -0.5, k), lerp(8, 0, k) + 2 * Math.sin(u * 4)) }; }, 58);
  // S1 naive barn on the hilltop: fast lateral sweep along the plateau side
  dir.follow(T0(1), (t, u) => { const k = lin(u); return { pos: V(0 - 30 * k, 2.6 + 2.5 * k, 15 - 2 * k), look: V(-11 - 8 * k, 3.0, 0) }; });
  // S2 twist: from the slope, low, as the barn slides out over our heads
  dir.follow(T0(2), (t, u) => { const k = lin(u); return { pos: V(32 - 22 * k, -4.5 + 2 * k, 21 - 10 * k), look: V(0 + 8 * k, 1.0, 0) }; });
  // S3 tip: swing in close under the nose
  dir.follow(T0(3), (t, u) => { const k = lin(u); return { pos: V(28 - 12 * k, -5 + 2 * k, 15 - 9 * k), look: V(10 - 3 * k, -1.0 * k, 0) }; });
  // S4 concrete core: plateau side, past the mixer truck
  dir.follow(T0(4), (t, u) => { const k = lin(u); return { pos: V(-36 + 22 * k, 1.8 - 0.4 * k, 18 - 5 * k), look: V(-10 + 5 * k, -0.8, 0) }; });
  // S5 sag: low sweep underneath the overhang
  dir.follow(T0(5), (t, u) => { const k = lin(u); return { pos: V(26 - 18 * k, H(26 - 18 * k, 13 - 5 * k) + 1.4, 13 - 5 * k), look: V(9 - 1 * k, -0.6, 0) }; });
  // S6-S7 truss x-ray: wide-angle orbit
  dir.follow(T0(6), (t, u) => { const a = 1.25 - 2.6 * u, r = 19 - 4 * u, k = u; return { pos: V(Math.sin(a) * r + 2, 5.5 - 2.5 * k, Math.cos(a) * r), look: V(2 + 3 * k, 2.6, 0) }; });
  // S8 bays: track along above
  dir.follow(T0(8), (t, u) => { const k = lin(u); return { pos: V(-24 + 30 * k, 15 - 2 * k, 27 - 2 * k), look: V(-6 + 12 * k, 1.0, 0) }; });
  // S9-S10 bounce: orbit around the glazed tip
  dir.follow(T0(9), (t, u) => { const a = 1.35 - 2.5 * u, r = 17 - 4 * u; return { pos: V(7 + Math.sin(a) * r, 4.5 - 1.5 * u, Math.cos(a) * r), look: V(6, 2.0, 0) }; });
  // S11-S12 tiles: close track along the side
  dir.follow(T0(11), (t, u) => { const k = lin(u); return { pos: V(-24 + 46 * k, 2.2 + 2.0 * Math.sin(u * 3.1), 10.5 + 2.5 * Math.sin(u * 2.5)), look: V(-14 + 30 * k, 2.4, 0) }; });
  // S13 glass floor: inside, spinning slowly while looking down through the glass
  dir.follow(T0(13), (t, u) => { const a = -0.6 + 2.4 * u; return { pos: V(10.5 + Math.cos(a) * 1.5, 3.5 - 0.3 * u, Math.sin(a) * 1.5), look: V(10.5 - Math.cos(a) * 0.6, -4.5, -Math.sin(a) * 0.6) }; });
  // S14 Gus gag: low orbit around Gus under the overhang
  dir.follow(T0(14), (t, u) => { const a = 0.75 - 1.4 * u, r = 3.4 - 0.6 * u, gy = H(GX, GZ); return { pos: V(GX + 0.9 + Math.sin(a) * r, gy + 1.0 + 0.2 * u, GZ + Math.cos(a) * r), look: V(GX + 0.9, gy + 1.0, GZ - 0.3) }; });
  // S15 swing: alongside the swing, under the tip
  dir.follow(T0(15), (t, u) => { const k = lin(u); return { pos: V(19 - 7 * k, -3.6 + 0.8 * k, 7.5 - 2.5 * k), look: V(13.6, -2.4, 0) }; });
  // S16 2010: wide orbit
  dir.follow(T0(16), (t, u) => { const a = 2.5 - 1.6 * u, r = 30 - 6 * u; return { pos: V(Math.sin(a) * r, 5 - 2 * u, Math.cos(a) * r), look: V(2, 1, 0) }; });
  // S17 reveal: golden rise up the slope toward the barn
  dir.follow(T0(17), (t, u) => { const k = lin(u); return { pos: V(40 - 18 * k, -10 + 10 * k, 26 - 10 * k), look: V(2, 0.5, 0) }; });
  // S18 Gus close: arcing in toward him (front three-quarter view, level)
  dir.follow(T0(18), (t, u) => { const d = 3.2 - 0.7 * u, a = 1.25 - 1.05 * u, gy = H(FGX, FGZ); return { pos: V(FGX + Math.sin(a) * d, gy + 1.15, FGZ + Math.cos(a) * d), look: V(FGX + 0.1, gy + 1.12, FGZ) }; });

  const P = [T0(2), T0(3), T0(5), T0(9), at(/thirty|^30/i), at(/fifteen|^15/i, T0(2)), at(/^ten$|^10$/i), at(/^five$/i, T0(8)), at(/rigid/i), T0(14) + 2.6, at(/twenty|^2010/i, T0(16)), T0(17) + 0.6];
  dir.punch(P.filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/thirty|^30/i), at(/fifteen|^15/i, T0(2)), at(/concrete/i), at(/truss/i), at(/^ten$|^10$/i), at(/tiles/i), T0(14) + 0.9, T0(14) + 2.6, T0(17) + 0.6, T0(18) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.8, type: 'thud' }, { t: T0(4) + 1.6, type: 'thud' }, { t: T0(7) + 0.9, type: 'ding' }, { t: T0(10) + 2.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

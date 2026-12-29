// Aqua Tower, Chicago — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the tower stands at the origin on a 3-storey podium. +z = south (the camera side), +x = east (the lake),
// the river runs east-west to the north (-z), a park lies to the south-west. Streets: z = +-52, x = +-56.
// Every floor slab is a custom ring mesh whose outer edge is lerped between four outlines:
// A (flat slab edge) -> U (uniform stretch) -> B (each floor its own "hills and pools") -> C (south side deeper).
import { instBoxes, instGeo, withFollow, placeHud, local, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xc8553d, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];

  // ---------------- dimensions ----------------
  const W = 34, D = 24, RC = 5;                 // tower plan (rounded rectangle)
  const PODH = 12, NF = 82, FH = 3.15, TOWH = NF * FH, TOP = PODH + TOWH;
  const PX = 38, PZ = 30;                        // podium half-sizes
  const N = 144;                                 // outline points per floor

  // ---------------- materials ----------------
  const groundM = kit.mat(0xd9d2c4, { unique: true }), roadM = kit.mat(0x7f7d78, { unique: true }), walkM = kit.mat(0xcfc8b8, { unique: true });
  const slabM = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.8, flatShading: true, side: THREE.DoubleSide });
  const glassM = kit.mat(0x5fa9bb, { unique: true, roughness: 0.3, metalness: 0.25 });
  const podM = kit.mat(0xd8d3ca, { unique: true }), podGlassM = kit.mat(0x4f7f92, { unique: true, roughness: 0.4 });
  const grassM = kit.mat(0x8cc46a, { unique: true }), crownM = kit.mat(0x5f9a4a), trunkM = kit.mat(0x8a6a4a);
  const litM = kit.mat(0xffd98a, { unique: true, emissive: 0xffc060, emissiveIntensity: 0.8 });
  const winM = kit.mat(0x5a6a7a, { unique: true });
  const hotC = new THREE.Color(0xff7a3a), glassC = new THREE.Color(0x5fa9bb);

  // ---------------- ground, streets, river, lake, park ----------------
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), groundM); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); }
  const flat = (w, d, x, z, y, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  for (const z of [52, -52]) { flat(2000, 14, 0, z, 0.04, roadM); flat(2000, 3, 0, z + 8.5, 0.06, walkM); flat(2000, 3, 0, z - 8.5, 0.06, walkM); }
  for (const x of [56, -56]) { flat(14, 2000, x, 0, 0.045, roadM); flat(3, 2000, x + 8.5, 0, 0.065, walkM); flat(3, 2000, x - 8.5, 0, 0.065, walkM); }
  { const L = []; for (let i = -100; i < 100; i++) for (const z of [52, -52]) L.push({ p: [i * 10, 0.07, z], s: [4, 0.04, 0.3] }); for (let i = -100; i < 100; i++) for (const x of [56, -56]) L.push({ p: [x, 0.07, i * 10], s: [0.3, 0.04, 4] }); instBoxes(scene, kit.mat(0xf6f2e8), L, false); }
  kit.water(scene, [2400, 34], [0, 0.1, -175]);                         // river
  kit.water(scene, [1600, 4000], [1060, 0.1, 0]);                       // lake
  flat(150, 170, -200, 165, 0.08, grassM);                              // park
  { const r = rng(9), L = []; for (let i = 0; i < 90; i++) L.push({ p: [-200 + (r() - 0.5) * 140, 0, 165 + (r() - 0.5) * 160], s: [1.6, 1.6, 1.6] });
    const tr = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tr.translate(0, 0.8, 0); const cr = new THREE.IcosahedronGeometry(1.3, 0); cr.translate(0, 2.4, 0);
    instGeo(scene, tr, trunkM, L); instGeo(scene, cr, crownM, L); }
  // street trees
  { const L = []; for (let i = -40; i < 40; i++) for (const z of [61.5, 42.5, -42.5, -61.5]) L.push({ p: [i * 9 + 3, 0, z], s: [1.1, 1.1, 1.1] });
    const tr = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tr.translate(0, 0.8, 0); const cr = new THREE.IcosahedronGeometry(1.3, 0); cr.translate(0, 2.4, 0);
    instGeo(scene, tr, trunkM, L.filter(o => Math.abs(o.p[0] - 56) > 10 && Math.abs(o.p[0] + 56) > 10)); instGeo(scene, cr, crownM, L.filter(o => Math.abs(o.p[0] - 56) > 10 && Math.abs(o.p[0] + 56) > 10)); }

  // ---------------- neighbours + downtown filler ----------------
  const nbr = [];   // the named close neighbours (meshes for isClear)
  const towerBox = (x, z, w, d, h, color, wins = true, lit = 0.1, seed = 1) => {
    const m = kit.box(scene, [w, h, d], color, [x, 0, z]); nbr.push(m);
    kit.box(scene, [w * 0.6, 3, d * 0.6], 0x8f8a82, [x, h, z]);
    if (wins) {
      const r = rng(seed), W2 = [], L2 = [];
      for (let y = 5; y < h - 2; y += 3.4) for (const [fx, fz, ax] of [[0, 1, 'x'], [0, -1, 'x'], [1, 0, 'z'], [-1, 0, 'z']]) {
        const len = ax === 'x' ? w : d, n = Math.max(2, Math.floor(len / 3.2));
        for (let k = 0; k < n; k++) {
          const o = -len / 2 + (k + 0.5) * len / n;
          const p = ax === 'x' ? [x + o, y, z + fz * (d / 2 + 0.06)] : [x + fx * (w / 2 + 0.06), y, z + o];
          const s = ax === 'x' ? [len / n * 0.72, 1.6, 0.1] : [0.1, 1.6, len / n * 0.72];
          (r() < lit ? L2 : W2).push({ p, s });
        }
      }
      instBoxes(scene, winM, W2, false); instBoxes(scene, litM, L2, false);
    }
    return m;
  };
  const N1 = towerBox(84, 4, 30, 30, 190, 0xc3c9d0, true, 0.25, 11);
  const peeps = []; { const r = rng(71); for (let k = 0; k < 12; k++) { const p = local(kit, scene, [68.7, 5 + (29 + Math.floor(r() * 4)) * 3.4 - 1.3, -8 + r() * 24], CLOTH[k % CLOTH.length], 1.2); p.rotation.y = -Math.PI / 2; peeps.push({ p, ph: r() * 6 }); } }
  towerBox(-86, -12, 30, 26, 220, 0xb4bcc6, true, 0.1, 12);
  towerBox(4, -88, 36, 24, 160, 0xd8cdb8, true, 0.1, 13);
  towerBox(86, -86, 26, 26, 130, 0xc9b8a6, true, 0.1, 14);
  towerBox(-84, 88, 28, 28, 110, 0xa9b3bd, true, 0.1, 15);
  towerBox(88, 88, 26, 30, 170, 0xc3c9d0, true, 0.1, 16);
  towerBox(-88, -88, 28, 24, 150, 0xd8cdb8, true, 0.1, 17);
  { const r = rng(5), cols = [0xc3c9d0, 0xb4bcc6, 0xd8cdb8, 0xc9b8a6, 0xa9b3bd], M = cols.map(c => kit.mat(c)), lists = cols.map(() => []), roofs = [], wins = [];
    const cell = 34;
    for (let x = -680; x < 260; x += cell) for (let z = -680; z < 680; z += cell) {
      const xc = x + cell / 2, zc = z + cell / 2;
      if (Math.abs(xc) < 120 && Math.abs(zc) < 120) continue;                    // the named blocks
      if (zc > -200 && zc < -150) continue;                                      // river
      if (xc > -280 && xc < -120 && zc > 75 && zc < 255) continue;               // park
      if (Math.abs(zc - 52) < 16 || Math.abs(zc + 52) < 16 || Math.abs(xc - 56) < 16 || Math.abs(xc + 56) < 16) continue;
      if (r() > 0.88) continue;
      const w = cell * (0.55 + r() * 0.25), d = cell * (0.55 + r() * 0.25), rr = Math.hypot(xc, zc), near = rr < 330;
      const h = near ? 30 + Math.pow(r(), 1.5) * 150 : 20 + Math.pow(r(), 1.6) * 110;
      lists[Math.floor(r() * cols.length)].push({ p: [xc, h / 2, zc], s: [w, h, d] });
      roofs.push({ p: [xc, h + 0.6, zc], s: [w * 0.5, 1.2, d * 0.5] });
      if (near) for (let y = 4; y < h - 2; y += 3.4) { wins.push({ p: [xc, y, zc + d / 2 + 0.05], s: [w * 0.86, 1.2, 0.1] }); wins.push({ p: [xc, y, zc - d / 2 - 0.05], s: [w * 0.86, 1.2, 0.1] }); wins.push({ p: [xc + w / 2 + 0.05, y, zc], s: [0.1, 1.2, d * 0.86] }); wins.push({ p: [xc - w / 2 - 0.05, y, zc], s: [0.1, 1.2, d * 0.86] }); }
    }
    lists.forEach((l, k) => instBoxes(scene, M[k], l)); instBoxes(scene, kit.mat(0x8f8a82), roofs, false); instBoxes(scene, winM, wins, false);
  }
  // hook street: low shopfront buildings with awnings close to the south street, east of the tower (x 70..330)
  { const r = rng(41), W2 = [], AW = [], cols = [0xc3c9d0, 0xd8cdb8, 0xb4bcc6, 0xc9b8a6, 0xe6dfcf], facM = cols.map(c => kit.mat(c));
    for (const sz of [-1, 1]) for (let x = 74; x < 246; x += 16) {
      if (sz < 0 && x < 104) continue;
      const h = 24 + Math.floor(r() * 14) * 6, ci = Math.floor(r() * cols.length), zc = 52 + sz * 21;
      kit.box(scene, [16.1, h, 18], 0, [x + 8, 0, zc], { material: facM[ci] });
      for (let y = 4.5; y < h - 2; y += 3.4) W2.push({ p: [x + 8, y, zc - sz * 9.05], s: [14, 1.3, 0.12] });
      for (let y = 6; y < h - 2; y += 6.8) AW.push({ p: [x + 8, y, zc - sz * 9.5], s: [15, 0.3, 0.9] });
      kit.box(scene, [14, 3.2, 0.4], 0, [x + 8, 0, zc - sz * 9.1], { material: kit.mat([0xff7a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][Math.floor(r() * 4)]) });
    }
    instBoxes(scene, winM, W2, false); instBoxes(scene, kit.mat(0xf1eee7), AW, false);
  }

  // ---------------- podium ----------------
  const podium = new THREE.Group(); scene.add(podium);
  kit.box(podium, [PX * 2, PODH, PZ * 2], 0, [0, 0, 0], { material: podM });
  { const L = []; for (let y = 1.5; y < PODH - 1; y += 4) { L.push({ p: [0, y + 1.2, PZ + 0.06], s: [PX * 2 - 4, 2.4, 0.1] }); L.push({ p: [0, y + 1.2, -PZ - 0.06], s: [PX * 2 - 4, 2.4, 0.1] }); L.push({ p: [PX + 0.06, y + 1.2, 0], s: [0.1, 2.4, PZ * 2 - 4] }); L.push({ p: [-PX - 0.06, y + 1.2, 0], s: [0.1, 2.4, PZ * 2 - 4] }); } instBoxes(podium, podGlassM, L, false); }
  kit.box(podium, [PX * 2 + 0.6, 0.8, PZ * 2 + 0.6], 0, [0, PODH, 0], { material: kit.mat(0xeeeae2) });
  const RY = PODH + 0.8;   // roof deck level
  // green roof (S13 on): grass, trees, pool, track, mats
  const park = new THREE.Group(); park.position.y = RY; podium.add(park);
  const grass = kit.box(park, [PX * 2 - 1, 0.25, PZ * 2 - 1], 0, [0, 0, 0], { material: grassM });
  const pool = kit.box(park, [20, 0.3, 7], 0, [-20, 0.05, 20], { material: kit.mat(0x5ec8e6, { roughness: 0.2, emissive: 0x2a90b0, emissiveIntensity: 0.25 }) });
  kit.box(park, [21.4, 0.28, 8.4], 0, [-20, 0.02, 20], { material: kit.mat(0xf1eee7) });
  const track = new THREE.Mesh(new THREE.RingGeometry(31, 34, 64, 1), kit.mat(0xc0634a)); track.rotation.x = -Math.PI / 2; track.scale.set(1, 0.76, 1); track.position.y = 0.28; park.add(track);
  const trackR = (a) => [Math.cos(a) * 32.5, Math.sin(a) * 32.5 * 0.76];
  const ptrees = [];
  { const r = rng(77); for (let i = 0; i < 46; i++) { let x, z; do { x = (r() - 0.5) * (PX * 2 - 8); z = (r() - 0.5) * (PZ * 2 - 8); } while ((Math.abs(x) < W / 2 + 4 && Math.abs(z) < D / 2 + 4) || (x < -6 && x > -34 && z > 14) || (x > -4 && x < 22 && z > 14) || Math.abs(Math.hypot(x, z / 0.76) - 32.5) < 3);
      const tr = kit.tree(park, [x, 0.1, z], 0.8 + r() * 0.5); ptrees.push({ tr, d: Math.hypot(x, z) / 50, s: tr.scale.x }); } }

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); tower.position.y = PODH; scene.add(tower);
  // rounded-rectangle perimeter, by arc length
  const SX = W / 2 - RC, SZ = D / 2 - RC;
  const segs = [[2 * SX, 's', [-SX, SZ + RC], [1, 0], [0, 1]], [Math.PI * RC / 2, 'a', [SX, SZ], -Math.PI / 2, 0], [2 * SZ, 's', [SX + RC, SZ], [0, -1], [1, 0]], [Math.PI * RC / 2, 'a', [SX, -SZ], 0, Math.PI / 2],
    [2 * SX, 's', [SX, -SZ - RC], [-1, 0], [0, -1]], [Math.PI * RC / 2, 'a', [-SX, -SZ], Math.PI / 2, Math.PI], [2 * SZ, 's', [-SX - RC, -SZ], [0, 1], [-1, 0]], [Math.PI * RC / 2, 'a', [-SX, SZ], Math.PI, Math.PI * 1.5]];
  const PER = segs.reduce((a, s) => a + s[0], 0);
  // returns [x, z, nx, nz]; arcs: angle measured so that point = c + RC*(sin a, cos a)
  const perim = u => {
    let d = ((u % 1) + 1) % 1 * PER;
    for (const s of segs) {
      if (d <= s[0] + 1e-9) {
        if (s[1] === 's') return [s[2][0] + s[3][0] * d, s[2][1] + s[3][1] * d, s[4][0], s[4][1]];
        const a = lerp(s[3], s[4], d / s[0]); const nx = Math.sin(a + Math.PI / 2), nz = Math.cos(a + Math.PI / 2);
        return [s[2][0] + RC * nx, s[2][1] + RC * nz, nx, nz];
      }
      d -= s[0];
    }
    return [0, 0, 0, 1];
  };
  const PP = []; for (let j = 0; j < N; j++) PP.push(perim(j / N));
  // glass core
  { const sh = new THREE.Shape(); PP.forEach((p, j) => { const x = p[0] - p[2] * 0.15, y = -(p[1] - p[3] * 0.15); j ? sh.lineTo(x, y) : sh.moveTo(x, y); }); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: TOWH, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2);
    var core = new THREE.Mesh(g, glassM); core.castShadow = true; core.receiveShadow = true; tower.add(core); }
  // mullions (vertical lines on the glass)
  { const L = []; for (let j = 0; j < N; j += 4) { const p = PP[j]; L.push({ p: [p[0] - p[2] * 0.05, TOWH / 2, p[1] - p[3] * 0.05], s: [0.12, TOWH, 0.12], r: Math.atan2(p[2], p[3]) }); } var mull = instBoxes(tower, kit.mat(0x3f6f80), L, false); }
  // the "hills": random blobs in (u, floor) space
  const blobs = []; { const r = rng(1234); for (let i = 0; i < 34; i++) blobs.push({ u: r(), f: r() * (NF + 10) - 5, wu: 0.035 + r() * 0.05, wf: 5 + r() * 9, a: 0.7 + r() * 0.4 }); }
  const hill = (u, f) => { let s = 0; for (const b of blobs) { let du = Math.abs(u - b.u); du = Math.min(du, 1 - du); s += b.a * Math.exp(-((du / b.wu) ** 2) - (((f - b.f) / b.wf) ** 2)); } const k = clamp((s - 0.18) / 0.8); return k * k * (3 - 2 * k); };
  const floors = [];
  const TH = 0.38;
  for (let f = 1; f <= NF; f++) {
    const off = { A: [], U: [], B: [], C: [] };
    for (let j = 0; j < N; j++) {
      const p = PP[j], h = hill(j / N, f), south = Math.max(0, p[3]);
      off.A.push(0.35); off.U.push(1.7);
      const b = 0.35 + 2.6 * h; off.B.push(b); off.C.push(b + 1.0 * h * south);
    }
    const pos = new Float32Array(N * 4 * 3), idx = [];
    for (let j = 0; j < N; j++) {
      const a = j * 4, b = ((j + 1) % N) * 4;
      // 0 innerTop, 1 outerTop, 2 outerBot, 3 innerBot
      idx.push(a, b, a + 1, b, b + 1, a + 1);            // top
      idx.push(a + 1, b + 1, a + 2, b + 1, b + 2, a + 2); // outer side
      idx.push(a + 2, b + 2, a + 3, b + 2, b + 3, a + 3); // bottom
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, slabM); m.position.y = f * FH - TH; m.castShadow = true; m.receiveShadow = true; tower.add(m);
    floors.push({ f, m, g, pos, off, key: '' });
  }
  const setFloor = (o, k1, k2, k3) => {
    const key = `${k1.toFixed(3)},${k2.toFixed(3)},${k3.toFixed(3)}`; if (key === o.key) return; o.key = key;
    for (let j = 0; j < N; j++) {
      const p = PP[j], A = o.off.A[j], U = o.off.U[j], B = o.off.B[j], C = o.off.C[j];
      const off = A + (U - A) * k1 + (B - U) * k2 + (C - B) * k3;
      const ix = p[0] - p[2] * 0.4, iz = p[1] - p[3] * 0.4, ox = p[0] + p[2] * off, oz = p[1] + p[3] * off;
      const q = j * 12;
      o.pos.set([ix, TH, iz, ox, TH, oz, ox, 0, oz, ix, 0, iz], q);
    }
    o.g.attributes.position.needsUpdate = true; o.g.computeBoundingSphere();
  };
  const outerPt = (o, j, k1, k2, k3) => { const p = PP[j], A = o.off.A[j], U = o.off.U[j], B = o.off.B[j], C = o.off.C[j]; const off = A + (U - A) * k1 + (B - U) * k2 + (C - B) * k3; return [p[0] + p[2] * off, p[1] + p[3] * off]; };
  // residents on a few balconies (from S5 on)
  const bres = [];
  { const r = rng(55); for (let k = 0; k < 40; k++) { const f = 3 + Math.floor(r() * 70), o = floors[f - 1]; let j = Math.floor(r() * N), tries = 0; while (o.off.B[j] < 1.8 && tries++ < 60) j = Math.floor(r() * N); if (o.off.B[j] < 1.8) continue;
      const p = local(kit, tower, [0, 0, 0], CLOTH[k % CLOTH.length], 1.0); p.visible = false; bres.push({ p, o, j, k }); } }

  // ---------------- view lines (S3) ----------------
  const viewRods = [];
  for (const [fy, j, tx, tz] of [[30, 30, 400, 80], [44, 40, 420, -90], [58, 110, -260, 240], [24, 75, 60, -420], [66, 20, 300, 300], [38, 95, -420, -120]]) {
    const p = PP[j], y = PODH + fy * FH + 1.5, a = [p[0] + p[2] * 2, y, p[1] + p[3] * 2], b = [tx, y + 10, tz];
    viewRods.push(kit.rod(scene, a, b, 1.1, 0xffd34a, { emissive: 0xffc020, emissiveIntensity: 0.6 }));
  }

  // ---------------- sun + heat (S6/S7) ----------------
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false })); sunDisc.position.set(-60, 330, 330); scene.add(sunDisc);
  const rays = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3, 12, 0.6), new THREE.MeshBasicMaterial({ color: 0xffd060, fog: false })); scene.add(m); rays.push(m); }
  const heat = []; for (let k = 0; k < 50; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.28, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(m); heat.push({ m, x: (k * 7.3) % 30 - 15, y: 20 + (k * 37) % 160, ph: k * 0.7 }); }
  const shadeBands = [];   // dark bands under south balconies (S7)

  // ---------------- wind (S8) ----------------
  const streakM = new THREE.MeshBasicMaterial({ color: 0x3fa8ff, transparent: true, opacity: 0.9, depthWrite: false });
  const streaks = []; { const r = rng(88); for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(12, 0.7, 0.7), streakM); scene.add(m); streaks.push({ m, y: PODH + 60 + r() * 150, z: (r() - 0.5) * 34, ph: r(), v: 0.7 + r() * 0.4 }); } }
  const swirls = []; { const r = rng(89); for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 6, 18, Math.PI * 1.5), streakM); scene.add(m); swirls.push({ m, y: PODH + 60 + r() * 150, z: (r() - 0.5) * 30, ph: r() * 6 }); } }

  // ---------------- damper ghost (S9) ----------------
  const damper = new THREE.Group(); damper.position.set(0, TOP + 1, 0); scene.add(damper);
  const ghostM = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, depthWrite: false });
  { const L = []; for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) kit.box(damper, [0.6, 16, 0.6], 0, [x, 0, z], { material: kit.mat(0x6fa8c8) }); for (const y of [0, 16]) for (const [w, d, x, z] of [[12.6, 0.6, 0, -6], [12.6, 0.6, 0, 6], [0.6, 12.6, -6, 0], [0.6, 12.6, 6, 0]]) kit.box(damper, [w, 0.6, d], 0, [x, y, z], { material: kit.mat(0x6fa8c8) }); }
  const pend = new THREE.Group(); pend.position.y = 16; damper.add(pend);
  kit.box(pend, [0.25, 9, 0.25], 0x333333, [0, -9, 0]);
  { const ball = new THREE.Mesh(new THREE.SphereGeometry(3.6, 18, 14), kit.mat(0xd0a040, { metalness: 0.4, roughness: 0.4 })); ball.position.y = -11; ball.castShadow = true; pend.add(ball); }

  // ---------------- birds (S10) ----------------
  const birds = []; { const bm = kit.mat(0x3a3f47), r = rng(31);
    for (let k = 0; k < 28; k++) { const g = new THREE.Group(); g.scale.setScalar(2.2); scene.add(g); const b = kit.box(g, [1.2, 0.35, 0.35], 0, [0, 0, 0], { material: bm, center: true });
      const wl = []; for (const s of [1, -1]) { const pv = new THREE.Group(); g.add(pv); kit.box(pv, [0.6, 0.08, 1.4], 0, [0, 0, s * 0.7], { material: bm, center: true }); pv.userData.s = s; wl.push(pv); }
      birds.push({ g, wl, x0: -70 + r() * 60, y: PODH + 120 + r() * 40, z0: 95 + r() * 25, ph: r() * 6, side: k % 2 ? 1 : -1, d: r() * 0.8 }); } }
  // dotted glass: little white dots on the south face (S10)
  const dots = []; { for (let f = 30; f < 70; f += 1) for (let x = -14; x <= 14; x += 1.0) dots.push({ p: [x, f * FH + 1.6, D / 2 + 0.02], s: [0.28, 0.28, 0.05] }); }
  const dotMesh = instBoxes(tower, kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 }), dots, false); dotMesh.visible = false;

  // ---------------- custom moulds pile (S11) ----------------
  const moulds = []; { const r = rng(61), cols = [0xc98b4a, 0xe0a85c, 0xb8773e, 0xd99a5a, 0xa8683a];
    for (let k = 0; k < 22; k++) {
      const sh = new THREE.Shape(); const n = 10, rad = 3 + r() * 2.5; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = rad * (0.6 + r() * 0.6); const x = Math.cos(a) * rr * 1.6, y = Math.sin(a) * rr; i ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 1.0, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, kit.mat(cols[k % cols.length])); m.castShadow = true; scene.add(m); m.visible = false;
      moulds.push({ m, y: k * 1.05, rot: r() * 6, dx: (r() - 0.5) * 1.5, dz: (r() - 0.5) * 1.5 });
    } }
  const MOULDP = V3(-24, RY, 22);

  // ---------------- construction (S12): bendable steel edge + workers + crane ----------------
  const FC = 44;            // floors already built at the start of S12
  const bandN = 60, bandJ0 = 10, bandJ1 = 62;   // a run of outline points across the south face + corners
  const bandPos = new Float32Array(bandN * 2 * 3), bandIdx = [];
  for (let i = 0; i < bandN - 1; i++) { const a = i * 2; bandIdx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  const bandG = new THREE.BufferGeometry(); bandG.setAttribute('position', new THREE.BufferAttribute(bandPos, 3)); bandG.setIndex(bandIdx);
  const band = new THREE.Mesh(bandG, new THREE.MeshStandardMaterial({ color: 0xffc860, metalness: 0.5, roughness: 0.3, emissive: 0xffb040, emissiveIntensity: 0.55, side: THREE.DoubleSide, flatShading: true }));
  tower.add(band); band.visible = false;
  const workers = []; for (let k = 0; k < 5; k++) { const p = local(kit, tower, [0, 0, 0], [0xf2a23a, 0xf2c14e, 0xe8762e][k % 3], 1.0); kit.box(p, [0.5, 0.18, 0.5], 0xf2d040, [0, 1.62, 0]); p.visible = false; workers.push(p); }
  const crane = kit.crane(scene, [PX - 6, PZ - 8], 175, 50); crane.group.visible = false;
  const pourM = kit.mat(0x9a9890, { unique: true });

  // ---------------- people, cars ----------------
  const walkers = [];
  { const r = rng(17); for (let i = 0; i < 120; i++) { const along = r() > 0.5; const side = r() > 0.5 ? 1 : -1, line = r() > 0.5 ? 52 : -52, vline = r() > 0.5 ? 56 : -56;
      walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[i % CLOTH.length]), along, c: along ? line + side * (8.5 + (r() - 0.5) * 1.6) : vline + side * (8.5 + (r() - 0.5) * 1.6), s0: (r() - 0.5) * 700, v: (r() > 0.5 ? 1 : -1) * (1.1 + r() * 0.6), ph: r() * 10 }); } }
  const cars = [];
  { const cc = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47]; for (let k = 0; k < 44; k++) { const along = k % 3 !== 0, dirn = k % 2 ? 1 : -1, line = (k >> 1) % 2 ? 52 : -52, vline = (k >> 2) % 2 ? 56 : -56;
      const c = kit.car(scene, [0, 0, 0], cc[k % cc.length], 0); cars.push({ c, along, c0: (along ? line : vline) + dirn * 3.2, s0: (k * 61) % 800 - 400, v: dirn * (11 + (k % 5)) }); } }
  const buses = []; for (let k = 0; k < 4; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [12, 3, 2.6], 0, [0, 0.4, 0], { material: kit.mat([0x3a8ad6, 0xe8762e][k % 2]) }); kit.box(g, [11.4, 1.1, 2.65], 0x2d3a46, [0, 1.9, 0]); buses.push({ g, s0: k * 200 - 300, v: k % 2 ? 9 : -9, c0: 52 + (k % 2 ? 3.2 : -3.2) }); }
  // roof park people: joggers + yoga row
  const joggers = []; for (let k = 0; k < 7; k++) { const p = local(kit, park, [0, 0, 0], CLOTH[(k + 2) % CLOTH.length], 1.0); joggers.push({ p, a0: k / 7 * Math.PI * 2, v: 0.22 + (k % 3) * 0.03 }); }
  const YOGA = []; const matCols = [0xff7aa8, 0x6fb7ff, 0x7ad37a, 0xffb347, 0xc59bff];
  for (let k = 0; k < 5; k++) { const x = -2 + k * 3.2, z = 24; kit.box(park, [1.0, 0.06, 2.2], 0, [x, 0.13, z], { material: kit.mat(matCols[k]) });
    const piv = new THREE.Group(); piv.position.set(x, 0.18, z); park.add(piv);
    const p = local(kit, piv, [0, 0, 0], CLOTH[k], 1.0); kit.box(p, [0.12, 0.6, 0.12], 0x161616, [0, 1.68, 0]); kit.box(p, [0.5, 0.12, 0.12], 0x161616, [0.18, 0.75, 0]);
    YOGA.push({ piv, ph: k * 1.7 }); }
  const yogaGroup = YOGA.map(y => y.piv);
  const strollers = []; for (let k = 0; k < 8; k++) { const p = local(kit, park, [0, 0, 0], CLOTH[(k * 3 + 1) % CLOTH.length], 1.0); p.visible = false; strollers.push({ p, x0: k % 2 ? -15 + k * 1.2 : 7 + k * 1.2, v: k % 2 ? 1.6 : -1.4, z: 13.6 + (k % 3) * 0.9 }); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
  const GUSY = V3(14.2, RY + 0.25, 24);      // yoga spot: end of the row, on a mat
  kit.box(park, [1.0, 0.06, 2.2], 0, [14.2, 0.13, 24], { material: kit.mat(0xffd34a) });
  const GUSF = V3(2, RY + 0.27, 18);         // final spot on the green roof
  const GSF = 1.3;

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72;
  const YEL = '#ffd34a', ORG = '#ff7a5c', BLU = '#8fd0ff';
  const wn = {
    eighty: wAt(/^(80|eighty|over)/i, 0), chicago: wAt(/^chicago/i, 0), glass1: wAt(/^glass/i, 1), pancakes: wAt(/^pancake/i, 1),
    stare: wAt(/^stare/i, 2), windows: wAt(/^window/i, 2), stretch: wAt(/^stretch/i, 3), three: wAt(/^(three|3)/i, 3), gaps: wAt(/^gap/i, 3),
    outline4: wAt(/^outline/i, 4), lake: wAt(/^lake/i, 4), hills: wAt(/^hills/i, 5), water5: wAt(/^water/i, 5),
    sun6: wAt(/^sun/i, 6), glass6: wAt(/^glass/i, 6), south: wAt(/^south/i, 7), shades: wAt(/^shade/i, 7),
    wavy: wAt(/^wavy/i, 8), wind8: wAt(/^wind/i, 8), steady: wAt(/^steady/i, 9), skip: wAt(/^skip/i, 9), weight: wAt(/^weight/i, 9),
    dotted: wAt(/^dotted/i, 10), birds: wAt(/^bird/i, 10), notice: wAt(/^notice/i, 10),
    custom: wAt(/^custom/i, 11), fortune: wAt(/^fortune/i, 11), bend: wAt(/^bendable/i, 12), sprung: wAt(/^sprung/i, 12), reuse: wAt(/^reuse/i, 12),
    roof13: wAt(/^roof/i, 13), seven: wAt(/^(7|seven|over)/i, 13), yoga: wAt(/^yoga/i, 14), wobbles: wAt(/^wobble/i, 14), blink: wAt(/^blink/i, 14),
    gang: wAt(/^gang/i, 15), two60: wAt(/^(260|two|about)/i, 15), y09: wAt(/^(2009|two|thousand)/i, 15),
  };
  const y09 = (() => { const ws = words.filter(w => /^(2009|two|thousand|nine)/i.test(w.w) && w.s >= T0(15) && w.s < T1(15)); return ws.length ? ws[ws.length - 1].s : T0(15) + 4.5; })();
  const m260 = (() => { const w = words.find(w => /^(260|two)/i.test(w.w) && w.s >= T0(15) && w.s < T1(15)); return w ? w.s : T0(15) + 2.5; })();
  H(lbl('CHICAGO'), 0.12, T0(1), 0, Y1, 0.09);
  H(lbl('80+ FLOORS', { color: YEL }), wn.eighty ?? 1.0, T0(1), 0, Y2, 0.1);
  H(lbl('GLASS BOX'), wn.glass1 ?? T0(1) + 1.4, T0(2), 0, Y1, 0.1);
  H(lbl('NICE VIEW?', { color: ORG }), wn.stare ?? T0(2) + 1.2, T0(3), 0, Y1, 0.1);
  H(lbl('3.5 m', { color: YEL }), wn.three ?? T0(3) + 2, T0(4), 0, Y1, 0.12);
  H(lbl('PEEK THROUGH'), wn.gaps ?? T0(3) + 3.5, T0(4), 0, Y2, 0.08);
  H(lbl('EVERY FLOOR', { color: YEL }), wn.outline4 ?? T0(4) + 1, T0(5), 0, Y1, 0.09);
  H(lbl('UNIQUE'), wn.lake ?? T0(4) + 2, T0(5), 0, Y2, 0.09);
  H(lbl('HILLS + POOLS', { color: YEL }), wn.hills ?? T0(5) + 2, T0(6), 0, Y1, 0.085);
  H(lbl('HOT GLASS', { color: ORG }), wn.sun6 ?? T0(6) + 1, T0(7), 0, Y1, 0.1);
  H(lbl('SHADE', { color: YEL }), wn.shades ?? T0(7) + 2.5, T0(8), 0, Y1, 0.12);
  H(lbl('DEEPER SOUTH'), wn.south ?? T0(7) + 1, T0(8), 0, Y2, 0.08);
  H(lbl('WIND BREAK', { color: YEL }), wn.wind8 ?? T0(8) + 2, T0(9), 0, Y1, 0.1);
  H(lbl('NO DAMPER', { color: YEL }), wn.skip ?? T0(9) + 2, T0(10), 0, Y1, 0.1);
  H(lbl('BIRDS SEE IT', { color: YEL }), wn.notice ?? T0(10) + 3, T0(11), 0, Y1, 0.085);
  H(lbl('DOTTED GLASS', { color: BLU }), wn.dotted ?? T0(10) + 1.5, T0(11), 0, Y2, 0.075);
  H(lbl('PRICEY!', { color: ORG }), wn.fortune ?? T0(11) + 2.8, T0(12), 0, Y1, 0.12);
  H(lbl('BEND', { color: YEL }), wn.bend ?? T0(12) + 1.5, T0(13), 0, Y1, 0.11);
  H(lbl('+ REUSE'), wn.sprung ?? T0(12) + 3.5, T0(13), 0, Y2, 0.09);
  H(lbl('ROOF PARK', { color: YEL }), wn.roof13 ?? T0(13) + 1.5, T0(14), 0, Y1, 0.1);
  H(lbl('7,000+ m²'), wn.seven ?? T0(13) + 2.5, T0(14), 0, Y2, 0.1);
  H(lbl('ZEN PIGEON', { color: YEL }), wn.blink ?? T1(14) - 1, T1(14), 0, Y1, 0.1);
  H(lbl('260 m', { color: YEL }), m260, T0(16), 0, Y1, 0.12);
  H(lbl('2009'), y09, T0(16), 0, Y2, 0.1);
  H(lbl('AQUA TOWER'), T0(16) + 0.3, END + 1, 0, 1.24, 0.085);
  H(lbl('Chicago · 2009', { color: '#ffe9c2' }), T0(16) + 0.8, T0(17), 0, 0.98, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.5, END + 1, 0.3, -0.42, 0.085);

  // ---------------- timeline ----------------
  const tStretch = (wn.stretch ?? T0(3) + 0.8) - 0.1;
  const tSouth = (wn.south ?? T0(7) + 0.8) - 0.1;
  const tmp = new THREE.Color();
  const yogaWob = (k, t) => 0.16 * Math.sin(t * 3.1 + YOGA[k].ph) + 0.07 * Math.sin(t * 7.3 + k);
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    camera.near = 0.3;
    // --- podium + tower growth ---
    const built = t >= T0(1);
    podium.visible = built;
    podium.scale.y = t < T0(1) ? 0.01 : Math.max(0.01, prog(t, T0(1), 0.6, ease.back));
    let hk = 1;   // fraction of floors shown
    if (t < T0(1)) hk = 0; else if (t < T0(2)) hk = prog(t, T0(1) + 0.4, (T1(1) - T0(1)) - 0.8, ease.inOut);
    let nShow = Math.floor(hk * NF + 1e-6);
    // S12: construction, floors above FC hidden, then poured one by one
    const inBuild = t >= T0(12) && t < T0(13);
    const cyc = inBuild ? (t - T0(12) - 0.2) / ((T1(12) - T0(12) - 0.2) / 2) : 0;
    const ci = Math.max(0, Math.min(1, Math.floor(cyc))), cu = clamp(cyc - ci);
    if (inBuild) nShow = FC + ci;
    tower.visible = built;
    core.scale.y = Math.max(0.002, (inBuild ? (FC + ci + (cu > 0.45 ? 1 : 0)) / NF : nShow / NF));
    mull.scale.y = core.scale.y;
    // balcony states
    const k1 = t < T0(3) ? 0 : prog(t, tStretch, 1.4, ease.back);
    const k3 = t < T0(7) ? 0 : prog(t, tSouth, 1.6, ease.inOut);
    floors.forEach(o => {
      let vis = o.f <= nShow;
      const k2 = t < T0(4) ? 0 : prog(t, T0(4) + 0.2 + (o.f / NF) * (T1(4) - T0(4) - 1.0), 0.6, ease.back);
      if (inBuild && o.f === FC + ci + 1) { vis = cu > 0.3; o.m.material = cu < 0.6 ? pourM : slabM; o.m.scale.y = Math.max(0.05, prog(cu, 0.3, 0.2)); }
      else { o.m.material = slabM; o.m.scale.y = 1; }
      o.m.visible = vis;
      if (vis) setFloor(o, k1, k2, k3);
    });
    // glass heat glow (S6) fading with the shade (S7)
    const hot = t >= T0(6) && t < T0(8) ? prog(t, T0(6) + 0.3, 1.0) * (1 - k3 * 0.9) : 0;
    tmp.copy(glassC).lerp(hotC, hot * 0.8); glassM.color.copy(tmp); glassM.emissive.copy(hotC); glassM.emissiveIntensity = 0.35 * hot;
    sunDisc.visible = t >= T0(6) && t < T0(8);
    rays.forEach((m, k) => { const a = k / rays.length * Math.PI * 2 + t * 0.6; m.visible = sunDisc.visible; m.position.set(sunDisc.position.x + Math.cos(a) * 28, sunDisc.position.y + Math.sin(a) * 28, sunDisc.position.z); m.rotation.z = a - Math.PI / 2; });
    heat.forEach(o => { const v = hot > 0.08; o.m.visible = v; if (!v) return; const yy = (t * 7 + o.ph * 10) % 24; o.m.position.set(o.x, PODH + o.y + yy, D / 2 + 4.5); o.m.material.opacity = 0.55 * hot * (1 - yy / 24); o.m.scale.setScalar(1 + 0.3 * Math.sin(t * 5 + o.ph)); });
    // view rods (S3)
    viewRods.forEach((m, k) => kit.growRod(m, t >= T0(3) && t < T0(5) ? prog(t, (wn.gaps ?? T0(3) + 2.5) - 1.2 + k * 0.15, 0.9, ease.out) : 0));
    // balcony residents
    bres.forEach(o => { const v = t >= T0(5) && t < T0(12); o.p.visible = v && o.o.m.visible; if (!o.p.visible) return; const [x, z] = outerPt(o.o, o.j, k1, 1, k3); const p = PP[o.j]; o.p.position.set(x - p[2] * 0.9, o.o.f * FH, z - p[3] * 0.9); o.p.rotation.y = Math.atan2(p[2], p[3]) + 0.4 * Math.sin(t * 2 + o.k); });
    // wind (S8)
    const wOn = t >= T0(8) && t < T0(9);
    streaks.forEach(o => { o.m.visible = wOn; if (!wOn) return; const u = ((t - T0(8)) * 0.35 * o.v + o.ph) % 1; const x = lerp(-140, -W / 2 - 3, u); o.m.position.set(x, o.y + (u > 0.8 ? (u - 0.8) * 30 * Math.sin(o.ph * 20) : 0), o.z + (u > 0.8 ? (u - 0.8) * 60 * Math.sign(o.z) : 0)); o.m.rotation.y = u > 0.8 ? (u - 0.8) * 4 * Math.sign(o.z) : 0; });
    swirls.forEach(o => { o.m.visible = wOn && t > T0(8) + 0.8; if (!o.m.visible) return; o.m.position.set(-W / 2 - 3.5, o.y, o.z); o.m.rotation.set(0, Math.PI / 2, t * 6 + o.ph); });
    // damper (S9)
    { const v = t >= T0(9) && t < T0(10); damper.visible = v; if (v) { const gone = prog(t, (wn.skip ?? T0(9) + 2) - 0.1, 0.5, ease.in); damper.scale.setScalar(Math.max(0.01, 1 - gone)); damper.position.y = TOP + 1 + gone * 10; pend.rotation.z = 0.5 * Math.sin(t * 3.4); pend.rotation.x = 0.2 * Math.sin(t * 2.1); } }
    // birds (S10)
    birds.forEach(o => { const v = t >= T0(10) && t < T0(11); o.g.visible = v; if (!v) return; const u = clamp((t - T0(10) + o.d) / 4.6); const z = lerp(o.z0, -60, u); const near = clamp(1 - Math.abs(z - 15) / 45); const x = o.x0 + o.side * Math.pow(clamp((o.z0 - z) / (o.z0 - 15)), 2.2) * 40;
      o.g.position.set(x + 25, o.y + 4 * Math.sin(t * 2 + o.ph), z); o.g.rotation.y = Math.PI / 2 + o.side * 0.6 * near; o.wl.forEach(w => w.rotation.x = w.userData.s * Math.sin(t * 16 + o.ph) * 0.8); });
    dotMesh.visible = t >= T0(10) && t < T0(11);
    // moulds (S11)
    moulds.forEach((o, k) => { const v = t >= T0(11) && t < T0(12); o.m.visible = v; if (!v) return; const td = T0(11) + 0.2 + k * ((T1(11) - T0(11) - 0.6) / moulds.length); const fall = clamp((t - td) / 0.35); o.m.visible = t >= td; o.m.position.set(MOULDP.x + o.dx, MOULDP.y + o.y + (1 - fall * fall) * 14, MOULDP.z + o.dz); o.m.rotation.y = o.rot + (1 - fall) * 2; });
    // construction (S12)
    band.visible = inBuild; crane.group.visible = inBuild;
    workers.forEach((p, k) => { p.visible = inBuild; });
    if (inBuild) {
      const fNext = FC + ci + 1, o = floors[fNext - 1];
      // phase: 0-0.28 bend to curve, 0.28-0.6 pour, 0.6-0.78 spring straight, 0.78-1 lift
      const bend = cu < 0.28 ? prog(cu, 0.02, 0.24, ease.back) : cu < 0.6 ? 1 : 1 - prog(cu, 0.6, 0.16, ease.back);
      const lift = prog(cu, 0.78, 0.2, ease.inOut);
      const baseY = fNext * FH - TH + lift * FH;
      const pa = outerPt(o, bandJ0, 1, 1, 1), pb = outerPt(o, bandJ1, 1, 1, 1);
      for (let i = 0; i < bandN; i++) {
        const j = Math.round(lerp(bandJ0, bandJ1, i / (bandN - 1))); const c = outerPt(o, j, 1, 1, 1);
        const sx = lerp(pa[0] - 6, pb[0] + 6, i / (bandN - 1)), sz = D / 2 + 4.2;
        const x = lerp(sx, c[0], bend), z = lerp(sz, c[1], bend);
        bandPos.set([x, baseY - 0.1, z, x, baseY + TH + 0.8, z], i * 6);
      }
      bandG.attributes.position.needsUpdate = true; bandG.computeBoundingSphere();
      workers.forEach((p, k) => { const j = 20 + k * 9; const c = outerPt(floors[FC + ci - 1], j, 1, 1, 1), pp = PP[j]; p.position.set(lerp(pp[0], c[0], 0.4) + Math.sin(t * 1.5 + k) * 0.5, (FC + ci) * FH, lerp(pp[1], c[1], 0.4)); p.rotation.y = Math.PI + 0.5 * Math.sin(t + k); });
      crane.aim(6, PODH + (FC + ci) * FH + 6 + 3 * Math.sin(t), 4);
    }
    // green roof (S13 on)
    const gk = t < T0(13) ? 0 : prog(t, T0(13) + 0.2, 1.6, ease.out);
    grass.visible = gk > 0.01; grass.scale.set(Math.max(0.01, gk), 1, Math.max(0.01, gk));
    pool.visible = t >= T0(13) + 1.0; track.visible = t >= T0(13) + 0.8;
    ptrees.forEach(o => kit.popScale(o.tr, t < T0(13) ? 0 : prog(t, T0(13) + 0.6 + o.d * 1.4, 0.45, ease.back)));
    joggers.forEach(o => { const v = t >= T0(13) + 1.2 && t < T0(15); o.p.visible = v; if (!v) return; const a = o.a0 + t * o.v; const [x, z] = trackR(a); o.p.position.set(x, 0.3 + Math.abs(Math.sin(t * 9 + o.a0)) * 0.12, z); o.p.rotation.y = -a; });
    YOGA.forEach((y, k) => { y.piv.visible = t >= T0(13) + 1.0 && t < T0(15); y.piv.rotation.z = t >= T0(14) ? yogaWob(k, t) : 0.03 * Math.sin(t * 2 + k); y.piv.rotation.x = t >= T0(14) ? 0.08 * Math.sin(t * 2.3 + y.ph) : 0; });
    peeps.forEach(o => { o.p.rotation.z = 0.25 * Math.sin(t * 6 + o.ph); });
    strollers.forEach(o => { const v = t >= T0(17) - 0.05; o.p.visible = v; if (!v) return; const lo = o.x0 < 2 ? -12.5 : 6, span = 10.5, q = ((o.x0 - lo + (t - T0(17)) * o.v) % (2 * span) + 2 * span) % (2 * span), x = lo + (q < span ? q : 2 * span - q), dirv = (q < span ? 1 : -1) * Math.sign(o.v); o.p.position.set(x, 0.25 + Math.abs(Math.sin(t * 6 + o.x0)) * 0.06, o.z); o.p.rotation.y = dirv > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // streets
    walkers.forEach(o => { const s = ((o.s0 + t * o.v + 400) % 800 + 800) % 800 - 400; const b = Math.abs(Math.sin(t * 6 + o.ph)) * 0.06; if (o.along) { o.p.position.set(s, b, o.c); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; } else { o.p.position.set(o.c, b, s); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; } });
    cars.forEach(o => { const s = ((o.s0 + t * o.v + 400) % 800 + 800) % 800 - 400; if (o.along) { o.c.position.set(s, 0, o.c0); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; } else { o.c.position.set(o.c0, 0, s); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; } o.c.visible = true; });
    buses.forEach(o => { const s = ((o.s0 + t * o.v + 400) % 800 + 800) % 800 - 400; o.g.position.set(s, 0, o.c0); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; });

    // Gus: yoga gag (S14) and the ending (S17)
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    legs.forEach(l => { l.visible = true; });
    const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(1.6);
      const land = prog(t, T0(14), 0.6, ease.out);
      gus.position.copy(GUSY).add(V3(-3 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      // one-legged pose from "wobbles" on: one leg hidden (tucked), dead still
      const pose = t >= (wn.wobbles ?? T0(14) + 1.8) - 0.3;
      if (pose) legs.forEach(l => { if (l.position.z < 0) l.visible = false; });
      gus.rotation.y = -0.25;   // three-quarter toward the camera (south-east)
      if (!pose) head.rotation.y = 0.4 * Math.sin(t * 3);
      if (t > (wn.blink ?? T1(14) - 1)) head.rotation.y = -0.45;   // a smug glance to the camera at the end
    } else if (t >= T0(17) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(17), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 0.8;
      head.rotation.y = -0.3 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(1.15, 0.0, clamp((t - T0(17)) / (END - T0(17))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };   // camera sits south (+z) of Gus, swinging slightly
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir.post.push((t, cam) => { cars.forEach(o => { if (o.c.position.distanceTo(cam.position) < 10) o.c.visible = false; }); });
  const yAt = f => PODH + f * FH;
  dir
    // S0 hook: fast low flight along the south street, then tilt up over the empty lot
    .follow(0, (t, u) => { const x = lerp(250, 60, u); return { pos: [x, 2.2 + 4 * u * u, 45 + 1.0 * Math.sin(u * 7)], look: [x - 26, 5 + 40 * Math.pow(u, 2.2), 44 - 14 * Math.pow(u, 2)] }; }, { fov: 64 })
    // S1 the glass box rises: the camera climbs with the top
    .follow(T0(1), (t, u) => { const top = PODH + prog(t, T0(1) + 0.4, (T1(1) - T0(1)) - 0.8, ease.inOut) * TOWH; return { pos: [lerp(62, 48, u), Math.max(20, top - 10), lerp(70, 58, u)], look: [0, Math.max(14, top - 30), 0] }; }, { fov: 56 })
    // S2 staring into the neighbour's windows (east)
    .follow(T0(2), (t, u) => ({ pos: [20, lerp(104, 112, u), lerp(10, 2, u)], look: [69, lerp(108, 112, u), lerp(-2, 6, u)] }), { fov: 44 })
    // S3 balconies stretch, view lines shoot out between towers
    .follow(T0(3), (t, u) => { const a = lerp(0.45, 1.05, u), r = lerp(80, 66, u); return { pos: [Math.sin(a) * r, lerp(128, 140, u), Math.cos(a) * r], look: [20, 132, 0] }; }, { fov: 56 })
    // S4 floors get their own outlines, bottom to top: the camera rises with the wave
    .follow(T0(4), (t, u) => { const y = lerp(80, 165, u); return { pos: [lerp(-30, 20, u), y + 6, 125], look: [0, y, 4] }; }, { fov: 56 })
    // S5 climb close along the rippling face
    .follow(T0(5), (t, u) => { const y = lerp(90, 135, u); return { pos: [lerp(62, 52, u), y, lerp(70, 62, u)], look: [-2, y + 18, 6] }; }, { fov: 58 })
    // S6+S7 hot sun, then shade: low, looking up the south face toward the sun side
    .follow(T0(6), (t, u) => ({ pos: [lerp(-30, 26, u), lerp(40, 90, u), lerp(56, 46, u)], look: [0, lerp(110, 140, u), 8] }), { fov: 60 })
    // S8 wind from the west hits the face and scatters
    .follow(T0(8), (t, u) => ({ pos: [lerp(-70, -60, u), lerp(120, 150, u), lerp(60, 40, u)], look: [-12, lerp(135, 160, u), 0] }), { fov: 58 })
    // S9 the swinging weight on top, then gone
    .follow(T0(9), (t, u) => { const a = lerp(0.6, 1.3, u); return { pos: [Math.sin(a) * 40, TOP + lerp(14, 22, u), Math.cos(a) * 40], look: [0, TOP + 4, 0] }; }, { fov: 56 })
    // S10 birds veer around the tower
    .follow(T0(10), (t, u) => ({ pos: [lerp(60, 40, u), PODH + lerp(115, 135, u), lerp(110, 80, u)], look: [5, PODH + 128, 10] }), { fov: 60 })
    // S11 custom moulds pile up on the podium roof
    .follow(T0(11), (t, u) => ({ pos: [lerp(-4, -12, u), RY + lerp(8, 14, u), lerp(46, 44, u)], look: [MOULDP.x, RY + lerp(8, 14, u), MOULDP.z] }), { fov: 56 })
    // S12 the bendable steel edge, close up
    .follow(T0(12), (t, u) => { const y = yAt(FC + clamp((t - T0(12) - 0.2) / ((T1(12) - T0(12) - 0.2) / 2), 0, 2)) + 1; return { pos: [lerp(-12, 8, u), y + 3.5, D / 2 + 13], look: [lerp(-5, 3, u), y, D / 2 + 1] }; }, { fov: 58 })
    // S13 the podium roof turns into a park
    .follow(T0(13), (t, u) => { const a = lerp(-0.6, 0.5, u); return { pos: [Math.sin(a) * 62, RY + lerp(40, 26, u), Math.cos(a) * 62], look: [0, RY + 4, 6] }; }, { fov: 58 })
    // S14 yoga: low along the row toward Gus
    .follow(T0(14), (t, u) => ({ pos: [lerp(23, 19.5, u), RY + lerp(5.2, 4.4, u), lerp(30.5, 29.3, u)], look: [lerp(8, 11, u), RY + 2.5, 23.5] }), { fov: 56 })
    // S15 grand finale: wide flight round the tower with river and lake
    .follow(T0(15), (t, u) => { const a = lerp(2.2, 0.6, u), r = lerp(230, 190, u); return { pos: [Math.sin(a) * r, lerp(235, 255, u), Math.cos(a) * r], look: [0, 135, 0] }; }, { fov: 56 })
    // S16 golden hour hero: rise up the rippling facade
    .follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(30, 50, k), lerp(40, 200, k), lerp(70, 140, k)], look: [0, lerp(80, 170, k), 0] }; }, { fov: 56 })
    // S17 Gus on the green roof, camera gliding toward him
    .follow(T0(17), (t, u) => {
      const d = lerp(12.2, 11.0, clamp((t - T0(17)) / (END - T0(17)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.217 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.217 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.eighty, wn.glass1, wn.stare, wn.three, wn.outline4, wn.hills, wn.sun6, wn.shades, wn.wind8, wn.skip, wn.notice, wn.fortune, wn.bend, wn.sprung, wn.seven, wn.blink, m260, y09, T0(16) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.4, type: 'thud' }, { t: tStretch + 0.6, type: 'ding' }, { t: tSouth + 1, type: 'ding' }, { t: (wn.skip ?? T0(9) + 2), type: 'whoosh' }, { t: T1(11) - 0.4, type: 'thud' }, { t: wn.blink ?? T1(14) - 1, type: 'ding' });

  scene.updateMatrixWorld(true);
  { const occ = [core, ...nbr]; const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 12, GUSF.y + 3.5, GUSF.z + dz * 12], [GUSF.x, GUSF.y + 1, GUSF.z], 1.0)) console.error('aqua: blocked final view'); }
  floors.forEach(o => setFloor(o, 0, 0, 0));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Alcantara Bridge (Tagus, Spain) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. River along Z (flows +Z), bridge along X at z = 0. River level y = 0, deck top y = DECK (45).
import { DECK, BZ, XE, ARCH, PIERS, sm, xc, height, terrain, houses, trees, mountains, mule, cart, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, before = 1e9) => (W.find(w => w.s >= after && w.s < before && re.test(w.w)) || {}).s;
  scene.fog.near = 600; scene.fog.far = 3200;
  camera.far = 6000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 1000 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const UP = new THREE.Vector3(0, 1, 0);
  const setRod = (m, A, B) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), L = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.y = Math.max(1e-3, L); m.visible = L > 0.01; };

  // word times
  const w104 = at(/hundred|^104/i, T0(1)) ?? T0(1) + 3.6;
  const wFlood = at(/floods/i, T0(3)) ?? T0(3) + 1.6;
  const wVanish = at(/vanish/i, T0(3)) ?? T1(3) - 0.8;
  const w45 = at(/forty|^45/i, T0(4)) ?? T0(4) + 2.0;
  const wCentring = at(/centr|center/i, T0(6), T1(6)) ?? T0(6) + 1.9;
  const wBoth = at(/both/i, T0(6), T1(6)) ?? T1(6) - 1.0;
  const wKey = at(/keystone/i, T0(7)) ?? T0(7) + 0.3;
  const wWood = at(/wood/i, T0(7)) ?? T1(7) - 1.0;
  const wMortar = at(/mortar/i, T0(8)) ?? T0(8) + 1.8;
  const wWeight = at(/weight/i, T0(8)) ?? T1(8) - 0.6;
  const w14 = at(/fourteen|^14/i, T0(9)) ?? T0(9) + 2.4;
  const w29 = at(/twenty|^29/i, T0(9)) ?? T0(9) + 3.6;
  const w190 = at(/hundred|^190/i, T0(10)) ?? T0(10) + 1.0;
  const wShrine = at(/shrine/i, T0(10)) ?? T0(10) + 3.0;
  const wMiddle = at(/middle/i, T0(10)) ?? T1(10) - 0.6;
  const wRing = at(/ring/i, T0(11)) ?? T0(11) + 2.4;
  const wUp = at(/here/i, T0(11) + 3) ?? T0(11) + 4.2;
  const wWait = at(/wait/i, T0(11)) ?? T1(11) - 0.5;
  const w1900 = at(/nineteen|^1900/i, T0(12)) ?? T0(12) + 2.4;
  const wBroken = at(/broken/i, T0(12)) ?? T0(12) + 3.6;
  const wRebuilt = at(/rebuilt/i, T0(12)) ?? T0(12) + 4.2;
  const wDam = at(/dam/i, T0(13)) ?? T0(13) + 0.6;
  const wWalk = at(/walk/i, T0(13)) ?? T0(13) + 2.6;

  // ---------------- world ----------------
  const ground = terrain(scene);
  mountains(scene, 7);
  const river = kit.water(scene, [700, 3200], [0, 0, 0]);
  const rR = rng(4), DM = new THREE.Object3D();
  const inst = (geo, color, N) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }), N); m.frustumCulled = false; scene.add(m); return m; };
  const NRA = 2600, rapM = inst(new THREE.BoxGeometry(1.6, 0.12, 0.6), 0xf2fafd, NRA), rapids = [];
  for (let n = 0; n < NRA; n++) rapids.push({ z0: rR() * 900, dx: (rR() - 0.5) * 46, v: 9 + rR() * 7, s: 0.5 + rR() * 1.1, r: rR() * 3 });
  on(t => { rapids.forEach((f, n) => { const z = -450 + ((f.z0 + t * f.v) % 900), x = xc(z) + f.dx, ok = height(x, z) < -0.5 && !(t >= T0(3) && t < T0(4) && floodY(t) > 0.5); DM.position.set(x, 0.07, z); DM.rotation.set(0, f.r, 0); DM.scale.setScalar(ok ? f.s : 0); DM.updateMatrix(); rapM.setMatrixAt(n, DM.matrix); }); rapM.instanceMatrix.needsUpdate = true; });
  // dense bank strip for the hook skim: boulders (light and dark) + scrub tufts on the west bank
  { const r = rng(55), NB2 = 3000, bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), NB2), col = new THREE.Color();
    bm.castShadow = bm.receiveShadow = true; bm.frustumCulled = false; scene.add(bm);
    for (let i = 0; i < NB2; i++) { const z = 40 + r() * 420, a = 27 + r() * 14, x = xc(z) - a; const sc = 0.25 + Math.pow(r(), 2) * 1.3; if (Math.abs(a - 30.5) < 2.0 + sc) continue; DM.position.set(x, height(x, z) + sc * 0.2, z); DM.rotation.set(r() * 3, r() * 3, 0); DM.scale.set(sc * 1.2, sc * 0.8, sc); DM.updateMatrix(); bm.setMatrixAt(i, DM.matrix); bm.setColorAt(i, col.setHex([0x4f4b45, 0xb8b0a0, 0x6e685e, 0xd2cab8][i % 4])); }
    const tm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.9, 4), new THREE.MeshStandardMaterial({ color: 0x6f8a3c, roughness: 0.9, flatShading: true }), 2600); tm.frustumCulled = false; scene.add(tm);
    for (let i = 0; i < 2600; i++) { const z = 40 + r() * 420, a = 29 + r() * 16, x = xc(z) - a; if (Math.abs(a - 30.5) < 1.0) continue; DM.position.set(x, height(x, z) + 0.3, z); DM.rotation.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); DM.scale.setScalar(0.6 + r()); DM.updateMatrix(); tm.setMatrixAt(i, DM.matrix); } }
  // boulders in the river bed and on the banks
  const rB = rng(11), bould = new THREE.Group(); scene.add(bould);
  for (let n = 0; n < 650; n++) {
    const z = -420 + rB() * 840, s = rB() < 0.5 ? -1 : 1, a = n < 400 ? 14 + rB() * 13 : (rB() < 0.5 ? 12 + rB() * 14 : 37 + rB() * 10), x = xc(z) + s * a, r = 0.8 + rB() * 2.2;
    if (Math.abs(z) < 9) continue;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), kit.mat([0x8f8a7c, 0x7f7a6d, 0x9a9384][n % 3], { roughness: 0.95 })); m.position.set(x, height(x, z) + r * 0.35, z); m.rotation.set(rB() * 3, rB() * 3, 0); m.castShadow = m.receiveShadow = true; bould.add(m);
  }
  // flood water (S3)
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(500, 3200), kit.mat(0x9a7b55, { roughness: 0.5, unique: true })); flood.rotation.x = -Math.PI / 2; scene.add(flood); flood.visible = false;
  const NFO = 2200, foamM = inst(new THREE.BoxGeometry(2.0, 0.18, 0.9), 0xeee0c0, NFO), foam = [];
  for (let n = 0; n < NFO; n++) foam.push({ z0: rR() * 500, dx: (rR() - 0.5), v: 16 + rR() * 10, s: 0.5 + rR() * 1.2, r: rR() * 3 });
  const floodY = t => (t < T0(3) ? 0 : t < T0(4) ? lerp(0, 24, prog(t, wFlood - 0.2, wVanish - wFlood + 0.6, ease.inOut)) : 0);

  // plateau: Roman road on both rims, trees, later the town
  const roadMat = kit.mat(0xa39a8c);
  for (const s of [-1, 1]) for (let x = XE - 1; x < 420; x += 6) { const X = s * (x + 3), y = Math.max(height(X, 0), height(X, -3), height(X, 3)); kit.box(scene, [6.4, 0.6, 7], 0, [X, y - 0.35, 0], { material: roadMat }).receiveShadow = true; }
  const tl = [], rT = rng(8);
  for (let n = 0; n < 2400; n++) {
    const z = -500 + rT() * 1000, X = (rT() < 0.5 ? -1 : 1) * (30 + rT() * 420), hy = height(X, z);
    if (Math.abs(z) < 12 && Math.abs(X) < 130) continue;
    if (hy < 3 || (Math.abs(z) < 9)) continue;
    if (X < -125 && X > -330 && z > 20 && z < 260) continue;            // town block
    tl.push([X, hy, z, 1.1 + rT() * 0.9, rT() < 0.08 ? 1 : 0]);
  }
  trees(scene, tl);
  // the town of Alcantara (modern era only), on the west rim
  const hl = [], rH = rng(21);
  for (let x = -135; x > -330; x -= 8) for (let z = 30; z < 250; z += 8) {
    if (rH() > 0.7) continue;
    const jx = x + rH() * 2, jz = z + rH() * 2, w = 4.5 + rH() * 3, d = 4.5 + rH() * 3, h = 4 + rH() * 5;
    const ys = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map(([a, b]) => height(jx + a, jz + b));
    hl.push([jx, Math.min(...ys) - 0.3, jz, w, h, d, (rH() - 0.5) * 0.2]);
  }
  const town = new THREE.Group(); scene.add(town); houses(town, hl);
  // the dam upstream (modern era)
  const ZD = -560, dam = new THREE.Group(); scene.add(dam);
  { const half = 125; kit.box(dam, [2 * half, 54, 10], 0xd9d4cb, [xc(ZD), -6, ZD]); for (let x = -half + 10; x < half; x += 16) { const b = kit.box(dam, [4, 50, 18], 0xcfc9be, [xc(ZD) + x, -6, ZD + 12]); }
    kit.box(dam, [2 * half, 1.2, 12], 0xbdb6aa, [xc(ZD), 48, ZD]);
    const res = new THREE.Mesh(new THREE.PlaneGeometry(600, 1400), kit.mat(P.water, { roughness: 0.3 })); res.rotation.x = -Math.PI / 2; res.position.set(0, 44, ZD - 705); dam.add(res); }
  dam.visible = false;

  const birds = []; { const r = rng(77); for (let n = 0; n < 46; n++) { const g = new THREE.Group(); scene.add(g); const b = kit.box(g, [0.5, 0.22, 0.26], 0x3d3f45, [0, 0, 0], { center: true }); b.castShadow = false; const w = kit.box(g, [0.24, 0.05, 1.5], 0x2c2e33, [0, 0.08, 0], { center: true }); w.castShadow = false; g.visible = false; birds.push({ g, w, z0: 400 - n * 7.5 - r() * 4, dx: (r() - 0.5) * 9, dy: 0.6 + r() * 4.5, ph: r() * 6, fx: (r() - 0.5) * 30, fy: r() * 4 }); } }
  // ---------------- the bridge: granite courses ----------------
  const RH = 1.5, Y0 = -6, RING = 1.8, ROWS = Math.round((DECK - Y0) / RH);
  const inOpen = (x, y) => { for (const a of ARCH) { const dx = x - a.cx; if (Math.abs(dx) < a.r + RING && y > a.spring - 0.01 && dx * dx + (y - a.spring) ** 2 < (a.r + RING) ** 2) return a.i; if (Math.abs(dx) < a.r && y <= a.spring) return a.i; } return -1; };
  const spanOf = x => { for (const a of ARCH) if (Math.abs(x - a.cx) < a.r + RING) return a.i; return -1; };
  const STONE = [0xc9b894, 0xbfae8a, 0xd3c3a0, 0xb5a481, 0xc4b28c, 0xaea07f];
  const blocks = [];
  for (let k = 0; k < ROWS; k++) {
    const y0 = Y0 + k * RH, ym = y0 + RH / 2, runs = []; let cur = null;
    for (let x = -XE; x <= XE + 1e-6; x += 0.25) {
      const solid = inOpen(x, ym) < 0 && height(x, 0) < y0 + RH + 0.6 && height(x, BZ) < y0 + RH + 3;
      if (solid && !cur) cur = [x, x]; else if (solid) cur[1] = x; else if (cur) { runs.push(cur); cur = null; }
    }
    if (cur) runs.push(cur);
    runs.forEach(([a, b]) => {
      const L = b - a + 0.25, n = Math.max(1, Math.round(L / 2.6)), off = (k % 2) * 0.5;
      const cuts = [a - 0.125]; for (let i = 1; i < n; i++) cuts.push(a - 0.125 + (i + (n > 2 ? off - 0.25 : 0)) * L / n); cuts.push(b + 0.125);
      for (let i = 0; i < cuts.length - 1; i++) { const x0 = cuts[i], x1 = cuts[i + 1], xm = (x0 + x1) / 2, sp = spanOf(xm); blocks.push({ x: xm, len: x1 - x0, y0, dz: ((i * 7 + k * 13) % 5) * 0.09, sp: sp >= 0 && y0 > ARCH[sp].spring ? sp : -1, col: STONE[(k * 3 + i * 7 + Math.floor(Math.abs(x0))) % STONE.length] }); }
    });
  }
  const NB = blocks.length;
  const blockMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), NB);
  blockMesh.castShadow = blockMesh.receiveShadow = true; blockMesh.frustumCulled = false; scene.add(blockMesh);
  { const c = new THREE.Color(); blocks.forEach((b, i) => blockMesh.setColorAt(i, c.setHex(b.col))); }
  // cutwaters on the river piers (upstream and downstream)
  const cutwaters = [];
  PIERS.forEach((px, n) => { const gy = height(px, 0), top = Math.min(ARCH[n].spring, ARCH[n + 1].spring) - 6; if (top - gy < 2) return; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, top - gy + 4, 4, 1), kit.mat(0xbfae8a)); m.scale.set(1, 1, 0.6); m.rotation.y = Math.PI / 4; m.position.set(px, (top + gy - 4) / 2, s * BZ); m.castShadow = m.receiveShadow = true; scene.add(m); cutwaters.push({ m, top }); } });
  // voussoir rings
  const ringMats = ARCH.map(() => kit.mat(0xd8c9a6, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 }));
  const vous = ARCH.map(a => {
    const n = 2 * Math.round(Math.PI * a.r / 1.6 / 2) + 1, out = [];
    for (let i = 0; i < n; i++) {
      const ang = Math.PI * (i + 0.5) / n, rr = a.r + RING / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(RING, Math.PI * a.r / n * 1.02 - 0.06, 2 * BZ), i === (n - 1) / 2 ? kit.mat(0xe3d4b2, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 }) : ringMats[a.i]);
      const p0 = new THREE.Vector3(a.cx + Math.cos(ang) * rr, a.spring + Math.sin(ang) * rr, 0);
      m.position.copy(p0); m.rotation.z = ang; m.castShadow = m.receiveShadow = true; scene.add(m); m.visible = false;
      out.push({ m, ang, p0, order: Math.min(i, n - 1 - i) / ((n - 1) / 2), side: i < (n - 1) / 2 ? 1 : -1, key: i === (n - 1) / 2 });
    }
    return out;
  });
  // timber centring under every arch
  const timber = kit.mat(0x9a7044), timber2 = kit.mat(0x7a5634);
  const centring = ARCH.map(a => {
    const g = new THREE.Group(); g.position.set(a.cx, a.spring, 0); scene.add(g);
    for (const z of [-BZ + 1, 0, BZ - 1]) {
      const N = 12, R = a.r - 0.25;
      for (let k = 0; k < N; k++) { const a0 = Math.PI * k / N, a1 = Math.PI * (k + 1) / N; kit.rod(g, [Math.cos(a0) * R, Math.sin(a0) * R, z], [Math.cos(a1) * R, Math.sin(a1) * R, z], 0.28, 0, { material: timber }); }
      for (let k = 1; k < 6; k++) { const an = Math.PI * k / 6; kit.rod(g, [Math.cos(an) * 1.2, 0, z], [Math.cos(an) * R * 0.97, Math.sin(an) * R * 0.97, z], 0.16, 0, { material: timber2 }); }
      kit.rod(g, [-a.r - 0.2, 0, z], [a.r + 0.2, 0, z], 0.32, 0, { material: timber2 });
    }
    for (let k = 0; k <= 10; k++) { const an = Math.PI * k / 10; kit.box(g, [0.25, 0.25, 2 * BZ - 0.6], 0, [Math.cos(an) * (a.r - 0.2), Math.sin(an) * (a.r - 0.2) - 0.12, 0], { material: timber }); }
    g.visible = false; return g;
  });
  const keyRope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0x3a2f25); keyRope.visible = false;
  // deck: road surface + parapets, in segments (so one span can be rebuilt)
  const segX = []; { let x = -XE; ARCH.forEach(a => { const l = a.cx - a.r - RING, r = a.cx + a.r + RING; if (l > x) segX.push([x, l, -1]); segX.push([l, r, a.i]); x = r; }); segX.push([x, XE, -1]); }
  const deckSegs = segX.map(([x0, x1, sp]) => {
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, 0); scene.add(g);
    kit.box(g, [x1 - x0 + 0.02, 0.1, 2 * BZ - 1.2], 0x9d958a, [0, DECK, 0]);
    for (const s of [-1, 1]) kit.box(g, [x1 - x0 + 0.02, 1.1, 0.6], 0xcdbd9a, [0, DECK, s * (BZ - 0.3)]);
    g.visible = false; return { g, sp };
  });
  // triumphal arch over the central pier, tiny shrine at the west end
  const XA = PIERS[2];
  const tArch = new THREE.Group(); tArch.position.set(XA, DECK, 0); scene.add(tArch);
  for (const s of [-1, 1]) kit.box(tArch, [6, 9, 2.2], 0xcdbd99, [0, 0, s * (BZ - 1.1)]);
  kit.box(tArch, [6, 4.4, 2 * BZ], 0xc5b490, [0, 9, 0]); kit.box(tArch, [6.6, 0.6, 2 * BZ + 0.6], 0xd8c9a8, [0, 13.4, 0]);
  const XS = -XE - 9, ZS = -9;
  const shrine = new THREE.Group(); shrine.position.set(XS, height(XS, ZS) - 0.3, ZS); scene.add(shrine);
  kit.box(shrine, [7, 1.6, 6], 0xc5b490, [0, 0, 0]); kit.box(shrine, [4.8, 4.2, 3.8], 0xd3c3a0, [0, 1.6, -0.6]);
  for (const x of [-2.2, 2.2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 10), kit.mat(0xe0d2b3)); c.position.set(x, 3.7, 2.2); c.castShadow = true; shrine.add(c); }
  kit.box(shrine, [5.8, 0.6, 5.6], 0xc9b894, [0, 5.8, 0]);
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 5.8, 3), kit.mat(0xb98a62)); r.rotation.set(Math.PI / 2, 0, Math.PI / 2); r.scale.set(1, 1, 0.75); r.position.set(0, 6.9, 0); r.rotation.order = 'XYZ'; r.castShadow = true; shrine.add(r); }

  // the naive low bridge (S2-S3)
  const lowB = new THREE.Group(); scene.add(lowB);
  kit.box(lowB, [70, 0.8, 5], 0xa0835e, [0, 2.0, 30]);
  for (let x = -30; x <= 30; x += 10) kit.box(lowB, [1.2, 6, 1.2], 0x7a5a40, [x, -4, 30]);
  for (const s of [-1, 1]) kit.box(lowB, [70, 0.7, 0.25], 0x7a5a40, [0, 2.8, 30 + s * 2.3]);
  const lowPeople = [0, 1, 2, 3, 4].map(n => ({ p: kit.person(lowB, [0, 2.8, 30], 1.0), x0: n * 14, v: n % 2 ? 2.2 : -2.2 }));
  lowB.visible = false;

  // people, carts and surveyors on the west rim (Roman era), workers on the piers
  const carts = [0, 1, 2].map(n => { const c = cart(kit, scene, [0xc9b28e, 0xa8c27a, 0xd9a35e][n]); c.rotation.y = 0; return c; });
  const rim = kit.crowd(scene, 10, [-128, -8, -104, 8], 0, 5); rim.forEach(p => { p.userData.p0 = p.position.clone(); p.position.y = height(p.position.x, p.position.z); });
  const surveyors = [[-100, -5], [-100.5, 5]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, height(x, z), z); scene.add(g); kit.person(g, [0, 0, 0], 1.1); kit.rod(g, [0.5, 0, 0], [0.5, 3.4, 0], 0.06, 0x9a7044); kit.box(g, [0.5, 0.25, 0.12], 0xf2b632, [0.5, 3.0, 0]); return g; });
  const workers = []; for (let n = 0; n < 16; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); p.visible = false; workers.push(p); }
  const deckPeople = []; for (let n = 0; n < 16; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; deckPeople.push({ p, x0: n * 12.7, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.25), z: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.6) }); }

  // labels
  const lbl104 = kit.label(scene, '104 AD', [0, 0, 0], 3.2); lbl104.visible = false;
  const dim45 = kit.rod(scene, [0, 0, 0], [0, DECK, 0], 0.45, 0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 }); dim45.visible = false;
  const lbl45 = kit.label(scene, "45 m", [0, 0, 0], 4.5); lbl45.visible = false;
  const lblNo = kit.label(scene, 'NO MORTAR', [0, 0, 0], 1.6, { color: '#ffd84a' }); lblNo.visible = false;
  const lbl14 = kit.label(scene, '14 m', [0, 0, 0], 9); lbl14.visible = false;
  const lbl29 = kit.label(scene, '29 m', [0, 0, 0], 9); lbl29.visible = false;
  const lbl190 = kit.label(scene, '≈ 190 m', [0, 0, 0], 5); lbl190.visible = false;
  const lblYears = kit.label(scene, '1900+ YEARS', [0, 0, 0], 10, { color: '#ffd84a' }); lblYears.visible = false;
  const lblCent = kit.label(scene, 'CENTRING', [0, 0, 0], 4.5, { color: '#ffd84a' }); lblCent.visible = false;
  const lblKey = kit.label(scene, 'KEYSTONE', [0, 0, 0], 3.2, { color: '#ffd84a' }); lblKey.visible = false;
  const title = kit.label(scene, 'ALCANTARA BRIDGE', [0, 0, 0], 26); title.visible = false;
  const sub = kit.label(scene, 'Tagus · Spain · 106 AD', [0, 0, 0], 13); sub.visible = false;

  // Gus: swim ring gag (S11) and the final pose (S15)
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const ringG = new THREE.Group(); gus.add(ringG); ringG.position.set(0, 0.62, 0);
  for (let k = 0; k < 8; k++) { const seg = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.2, 8, 6, Math.PI / 4 + 0.01), kit.mat(k % 2 ? 0xfff3d6 : 0xff8a2b)); seg.rotation.set(Math.PI / 2, 0, k * Math.PI / 4); seg.castShadow = true; ringG.add(seg); }
  const bubWait = kit.bubble(scene, 'Any day now…', [0, 0, 0], 0.9); bubWait.visible = false;
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.5); bubNext.visible = false;

  // ---------------- build progress ----------------
  // piers rise in S4; rings in S5-S7; spandrels + deck after the keystones
  const pierY = t => (t < T0(4) ? -99 : lerp(Y0 - 1, 27.6, prog(t, T0(4) + 0.15, D(4) - 0.3, ease.inOut)));
  const ringK = t => (t < T0(6) ? 0 : prog(t, wCentring + 0.2, wBoth + 0.4 - wCentring, ease.linear) * 0.97);  // voussoir progress (keystone excluded)
  const keyK = t => prog(t, wKey - 0.1, 1.1, ease.inOut);                         // keystone descent 0..1
  const centDrop = t => (t < wWood ? 0 : prog(t, wWood, 1.2, ease.in));
  const fillY = t => (t < wWood ? -99 : lerp(25, DECK + 0.5, prog(t, wWood + 0.1, T1(7) - wWood + 0.3, ease.inOut)));
  // S12 rebuild of span 4
  const RB = 4, gone = t => (t < T0(12) ? 0 : prog(t, wBroken - 0.4, 0.7, ease.in) * (1 - prog(t, Math.max(wRebuilt + 0.2, wBroken + 1.1), 1.4, ease.inOut)));
  const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), V0 = new THREE.Vector3(), S0 = new THREE.Vector3();

  // ---------------- timeline ----------------
  const finA = u => lerp(1.2, -0.4, u);
  on(t => {
    // sun: time-lapse sweep in S12
    const tl12 = t >= T0(12) && t < T0(13) ? prog(t, T0(12), D(12), ease.linear) : 0;
    const sa = tl12 * Math.PI * 2;
    sun.target.position.set(0, 20, 0); sun.position.set(Math.cos(sa) * 200 + 60 * (1 - tl12), 220 - 80 * Math.sin(sa * 0.5), 160 * Math.cos(sa * 0.7));
    setGolden(Math.max(prog(t, T0(14) - 0.3, 1.4), 0.5 * Math.sin(tl12 * Math.PI)));
    if (t >= T0(14)) sun.position.set(-160, 70, 150);

    birds.forEach((b, n) => {
      if (t < T0(1)) { const z = b.z0 + t * 9, x = xc(z) - 30.5 + b.dx; b.g.position.set(x, Math.max(height(x, z), 0.3) + 1.2 + b.dy, z); b.g.rotation.set(0, Math.PI / 2, 0); b.g.visible = true; }
      else if (t >= T0(15) && n < 18) { const k = t - T0(15), x = GFX - 30 + b.fx * 0.3 + k * (5 + n % 4) + n * 2.2; b.g.position.set(x, DECK + 4 + b.fy + Math.sin(k * 3 + n) * 0.4, -14 - b.fx); b.g.rotation.set(0, 0, 0); b.g.visible = true; }
      else b.g.visible = false;
      b.w.rotation.x = Math.sin(t * 20 + b.ph) * 0.7;
    });
    const modern = t >= T0(12);
    town.visible = modern; dam.visible = t >= T0(13) - 0.01;
    // water / flood
    const fy = floodY(t); flood.visible = fy > 0.3; flood.position.set(0, fy, 0);
    foam.forEach((f, n) => { const z = -200 + ((f.z0 + t * f.v) % 500), wd = 60 + fy * 2.6; DM.position.set(xc(z) + f.dx * wd, fy + 0.08, z); DM.rotation.set(0, f.r + Math.sin(t * 2 + n) * 0.4, 0); DM.scale.setScalar(flood.visible ? f.s : 0); DM.updateMatrix(); foamM.setMatrixAt(n, DM.matrix); }); foamM.instanceMatrix.needsUpdate = true;
    // low bridge + walkers
    lowB.visible = t >= T0(2) && t < T0(4);
    if (lowB.visible) { pop(lowB, t, T0(2) + 0.1, 0.6); lowB.rotation.z = fy > 3 ? Math.sin(t * 7) * 0.015 * clamp(fy / 6) : 0; lowB.position.z = fy > 6 ? (fy - 6) * 1.2 : 0;
      lowPeople.forEach((l, n) => { const x = -32 + (((l.x0 + l.v * t * 3) % 64) + 64) % 64; l.p.position.set(x, 2.4 + Math.abs(Math.sin(t * 8 + n)) * 0.1, 30 + (n % 2 ? 1 : -1)); l.p.visible = fy < 2; }); }
    // rim life (Roman era)
    rim.forEach((p, n) => { const a = t * (0.5 + (n % 5) * 0.12) + n; p.position.x = p.userData.p0.x + Math.sin(a) * 1.5; p.position.z = p.userData.p0.z + Math.cos(a * 0.8) * 1.5; p.position.y = height(p.position.x, p.position.z) + Math.abs(Math.sin(t * 7 + n)) * 0.08; p.visible = t < T0(12); });
    carts.forEach((c, n) => { const k = prog(t, n * 0.9, 4.2, ease.out); const x = lerp(-170 - n * 14, -106 - n * 9, k); c.position.set(x, height(x, n % 2 ? 1.8 : -1.8) + 0.1, n % 2 ? 1.8 : -1.8); c.userData.walk(t + n, k < 0.99); c.visible = t < T0(4); });
    surveyors.forEach((g, n) => { g.visible = t < T0(4); g.rotation.y = Math.sin(t * 1.3 + n) * 0.5; });

    // bridge blocks
    const py = pierY(t), fyl = fillY(t), gk = gone(t);
    blocks.forEach((b, i) => {
      const lim = b.sp >= 0 ? fyl : Math.max(py, b.y0 > 27 ? fyl : py);
      let k = clamp((lim - b.y0) / 1.6);
      let drop = 0;
      if (b.sp === RB && gk > 0) { k *= 1 - gk; drop = gk; }
      if (k <= 0.001) { S0.set(0, 0, 0); V0.set(b.x, b.y0, 0); }
      else { const e = ease.out(k); S0.set(b.len - 0.12, (RH - 0.12) * (0.4 + 0.6 * e), 2 * BZ + b.dz * 2); V0.set(b.x, b.y0 + RH / 2 + (1 - e) * 2.0 - drop * 6, 0); }
      M4.compose(V0, Q0, S0); blockMesh.setMatrixAt(i, M4);
    });
    blockMesh.instanceMatrix.needsUpdate = true;
    cutwaters.forEach(c => { c.m.visible = py > c.m.position.y - 3; });
    // S5: half rings on the central arch, no support, wobble and slip
    const rk = ringK(t), wob = t >= T0(5) && t < T0(6);
    vous.forEach((ring, ai) => ring.forEach((v, n) => {
      const a = ARCH[ai];
      v.m.position.copy(v.p0); v.m.rotation.set(0, 0, v.ang);
      if (wob) {
        v.m.visible = ai === 2 || ai === 3 ? v.order < 0.62 : false;
        if (!v.m.visible) return;
        const piv = new THREE.Vector3(a.cx + v.side * (a.r + RING / 2), a.spring, 0);
        const amp = 0.05 * prog(t, T0(5), 1.0) * (0.6 + v.order), ang = amp * Math.sin((t - T0(5)) * 11) * v.side;
        v.m.position.sub(piv).applyAxisAngle(new THREE.Vector3(0, 0, 1), ang).add(piv); v.m.rotation.z += ang;
        const tf = t - (T1(5) - 1.6) - (0.62 - v.order) * 1.2;
        if (v.order > 0.36 && tf > 0) { v.m.position.y -= 18 * tf * tf; v.m.position.x += v.side * tf * 3; v.m.rotation.z += tf * 2 * v.side; if (v.m.position.y < 0.3) v.m.visible = false; }
        return;
      }
      if (v.key) {
        const kk = keyK(t); v.m.visible = t >= wKey - 0.1;
        if (v.m.visible) v.m.position.y += (1 - kk) * 22;
      } else v.m.visible = t >= T0(6) && v.order <= rk + 1e-6;
      if (v.m.visible && !v.key && t < T0(7) + 0.2) { const kk = clamp((rk - v.order) / 0.08); v.m.position.x += Math.cos(v.ang) * (1 - kk) * 3; v.m.position.y += Math.sin(v.ang) * (1 - kk) * 3 + (1 - kk) * 2; }
      if (ai === RB && gk > 0) { const kk = gk; v.m.position.y -= kk * kk * 30 * (0.6 + 0.4 * Math.sin(n)); v.m.position.x += Math.sin(n * 1.7) * kk * 3; v.m.rotation.z += kk * Math.sin(n) * 2; v.m.visible = kk < 0.96; }
    }));
    ringMats.forEach((m, ai) => {
      const lit = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2 + [0, 1, 2, 2, 1, 0][ai] * 0.9, 0.3, ease.out) : 0;
      m.emissiveIntensity = lit * (0.5 + 0.25 * Math.sin(t * 8 + ai));
    });
    vous.forEach(r => r.forEach(v => { if (v.key) v.m.material.emissiveIntensity = (t >= wKey + 0.9 && t < T0(8) ? 0.8 + 0.3 * Math.sin(t * 12) : 0) + ringMats[ARCH.findIndex((_, i) => vous[i] === r)].emissiveIntensity; }));
    // keystone rope (central arch)
    { const kv = vous[2].find(v => v.key); keyRope.visible = t >= wKey - 0.1 && t < wWood && kv.m.visible; if (keyRope.visible) setRod(keyRope, [kv.p0.x, kv.m.position.y + 0.9, 0], [kv.p0.x, kv.m.position.y + 40, 0]); }
    // centring: appears at "centring", drops after "wood"
    centring.forEach((g, ai) => {
      const a = ARCH[ai], cd = centDrop(t);
      g.visible = t >= wCentring - 0.15 && cd < 0.999 && t < T0(8);
      if (!g.visible) return;
      const k = prog(t, wCentring - 0.15 + ai * 0.06, 0.5, ease.back);
      g.scale.set(1, Math.max(0.01, k), 1);
      g.position.y = a.spring - cd * (a.spring - Math.max(0, height(a.cx, 0)) + 2); g.rotation.z = cd * 0.15 * (ai % 2 ? 1 : -1);
    });
    // workers on the rising piers / deck
    workers.forEach((p, n) => {
      const pi = n % 5, px = PIERS[pi] + ((n * 1.7) % 4) - 2, z = (n % 3 - 1) * 2.4;
      const topY = t < T0(5) ? py : t < wWood ? Math.max(py, 27.6) : fyl;
      p.visible = t >= T0(4) + 0.4 && t < T0(9) && topY > height(px, z) + 1;
      if (p.visible) { p.position.set(px, Math.min(topY, DECK) + Math.abs(Math.sin(t * 6 + n)) * 0.25, z); p.rotation.y = Math.sin(t + n) * 1.5; }
    });
    // deck, parapets, shrine, triumphal arch
    deckSegs.forEach(d => { d.g.visible = fyl >= DECK && !(d.sp === RB && gk > 0.05); });
    const dOn = t >= T1(7) - 0.2;
    vis(tArch, t, wMiddle - 0.15, 1e9); if (tArch.visible) { const k = prog(t, wMiddle - 0.15, 0.5, ease.back); tArch.scale.set(1, Math.max(0.01, k), 1); }
    vis(shrine, t, wShrine - 0.15, 1e9); if (shrine.visible) { const k = prog(t, wShrine - 0.15, 0.5, ease.back); shrine.scale.set(1, Math.max(0.01, k), 1); }
    deckPeople.forEach((d, n) => { d.p.visible = (t >= T0(10) && t < T0(11)) || t >= T0(13); if (!d.p.visible) return; const x = -XE - 20 + (((d.x0 + d.v * t * 2) % (2 * XE + 40)) + (2 * XE + 40)) % (2 * XE + 40); d.p.position.set(x, Math.abs(x) < XE ? DECK + 0.05 : height(x, d.z), d.z); d.p.visible = d.p.visible && !(Math.abs(x - XA) < 3.5 && Math.abs(d.z) > BZ - 2.4); });

    // labels
    lbl104.position.set(-112, height(-112, 0) + 9, 0); vis(lbl104, t, w104 - 0.1, T0(2)); if (lbl104.visible) pop(lbl104, t, w104 - 0.1);
    const d45 = t >= w45 - 0.2 && t < T0(5); dim45.visible = d45; dim45.position.set(PIERS[2] + 7, 0, BZ + 3); if (d45) kit.growRod(dim45, prog(t, w45 - 0.2, 0.7, ease.out));
    lbl45.position.set(PIERS[2] + 2, Math.max(pierY(t), 0) + 12, BZ + 3); vis(lbl45, t, w45, T0(5)); if (lbl45.visible) pop(lbl45, t, w45);
    lblCent.position.set(ARCH[2].cx, ARCH[2].crown + 6, BZ + 1); vis(lblCent, t, wCentring, wKey - 0.2); if (lblCent.visible) pop(lblCent, t, wCentring);
    lblKey.position.set(ARCH[2].cx, ARCH[2].crown + 5.5, BZ + 1); vis(lblKey, t, wKey + 0.6, T0(8)); if (lblKey.visible) pop(lblKey, t, wKey + 0.6);
    lblNo.position.set(lerp(-54, -32, clamp((t - T0(8)) / D(8))), 24.4, BZ + 1.2); vis(lblNo, t, wMortar - 0.1, T0(9)); if (lblNo.visible) pop(lblNo, t, wMortar - 0.1);
    lbl14.position.set(ARCH[5].cx, DECK + 9, 0); vis(lbl14, t, w14 - 0.1, T0(10)); if (lbl14.visible) pop(lbl14, t, w14 - 0.1);
    lbl29.position.set(ARCH[2].cx, DECK + 9, 0); vis(lbl29, t, w29 - 0.1, T0(10)); if (lbl29.visible) pop(lbl29, t, w29 - 0.1);
    lblYears.position.set(0, DECK + 34, 0); vis(lblYears, t, w1900 - 0.1, T0(13)); if (lblYears.visible) pop(lblYears, t, w1900 - 0.1);
    title.position.set(0, DECK + 72, 0); vis(title, t, T0(14) + 0.4, T0(15)); if (title.visible) pop(title, t, T0(14) + 0.4);
    sub.position.set(0, DECK + 50, 0); vis(sub, t, T0(14) + 1.0, T0(15)); if (sub.visible) pop(sub, t, T0(14) + 1.0);

    // S11 Gus in a swim ring on the parapet
    const GX = -22, GY = DECK + 1.1, GZ = BZ - 0.3;
    const gOn = t >= T0(11) && t < T0(12);
    gus.visible = gOn;
    if (gOn) {
      const k = prog(t, T0(11) + 0.1, 1.2, ease.out);
      const peek = prog(t, wRing + 0.5, 0.6) * (1 - prog(t, wUp + 0.6, 0.5));
      gus.position.set(GX + lerp(-6, 0, k), GY + lerp(4, 0, k) + (k > 0.99 ? Math.abs(Math.sin(t * 5)) * 0.08 * (1 - peek) : 0), GZ);
      gus.rotation.order = 'YXZ';
      gus.rotation.set(0, lerp(0.3, -Math.PI / 2 + 0.6 * (1 - peek), k) + Math.sin(t * 2) * 0.15 * (1 - peek), -0.55 * peek);
      gus.position.z = GZ + peek * 0.2;
      gus.userData.flap(t, k < 0.98);
      ringG.rotation.z = Math.sin(t * 3) * 0.08;
    }
    bubWait.position.set(GX + 0.6, GY + 2.5, GZ + 0.3); vis(bubWait, t, wWait - 0.5, T0(12)); if (bubWait.visible) pop(bubWait, t, wWait - 0.5);

    // S15 final Gus on the parapet, facing the camera
    gusF.visible = t >= T0(15) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(15) - 0.05, 0.6, ease.out), u = clamp((t - T0(15)) / (END - T0(15)));
      gusF.position.set(GFX + lerp(-2, 0, k), DECK + 1.1 + lerp(2, 0, k), GFZ);
      gusF.rotation.set(0, finA(ease.cruise(u)) - Math.PI / 2 + 0.95 + Math.sin(t * 2.4) * 0.06, 0);
      gusF.userData.flap(t, k < 0.97);
      if (k >= 0.97) gusF.children.forEach(c => { if (c.userData.side) { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); } });
    }
    { gusF.updateMatrixWorld(true); const hp = gusF.localToWorld(new THREE.Vector3(0.7, 1.2, 0)); bubNext.position.set(hp.x + 0.75, hp.y - 0.62, hp.z + 0.2); }
    vis(bubNext, t, T0(15) + 0.45, 1e9); if (bubNext.visible) pop(bubNext, t, T0(15) + 0.45);
  });
  const GFX = 38, GFZ = BZ - 0.3;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: race up the gorge, low over the rapids, then tilt up at the empty gap between the rims
  dir.follow(0, (t, u) => {
    const z = lerp(430, 75, u), turn = prog(t, T1(0) - 1.6, 1.6, ease.inOut), x = xc(z) - 30.5 + Math.sin(t * 2.6) * 0.8;
    const y = Math.max(height(x, z), height(x, z - 3), height(x, z - 6), height(x, z - 9), 0.3) + 1.6 + Math.sin(t * 3.1) * 0.15 + turn * 6;
    return { pos: [x, y, z], look: [lerp(xc(z - 10) - 32.5 + Math.sin(t * 2.6 + 0.6) * 2.2, -10, turn), lerp(y - 0.5, 40, turn), lerp(z - 8, 0, turn)] };
  }, 60);
  // S1: on the west rim, carts and surveyors at the end of the road
  dir.follow(T0(1), (t, u) => { const a = lerp(0.2, 1.5, ease.cruise(u)), c = [-110, 47, 0]; return { pos: [c[0] + Math.sin(a) * 15, 51 - u * 1.5, c[2] + Math.cos(a) * 15], look: [c[0] - 2, 47.5, c[2]] }; });
  // S2: low bridge appears, people walk over
  dir.add({ t0: T0(2), from: { pos: [-28, 7, 62], look: [0, 1.5, 30] }, to: { pos: [22, 6, 58], look: [2, 1.5, 30] }, push: 0.1, drift: 0 });
  // S3: flood rises, camera rides up with the water
  dir.follow(T0(3), (t, u) => { const fy = floodY(t); return { pos: [lerp(24, -14, ease.cruise(u)), Math.max(6, fy + 5), lerp(48, 44, u)], look: [lerp(0, -22, ease.cruise(u)), fy + 1, 20] }; });
  // S4: piers climb; camera rises with them
  dir.follow(T0(4), (t, u) => { const y = Math.max(pierY(t), 0), a = lerp(0.9, -0.2, ease.cruise(u)), r = lerp(30, 34, u); return { pos: [PIERS[2] + Math.sin(a) * r, y + 5, Math.cos(a) * r], look: [PIERS[2] - 6, y - 2, 0] }; });
  // S5: the unsupported half rings wobble and slip
  dir.follow(T0(5), (t, u) => { const a = lerp(-0.7, 0.5, ease.cruise(u)), r = lerp(30, 24, u); return { pos: [PIERS[2] + Math.sin(a) * r, lerp(36, 28, u), Math.cos(a) * r], look: [PIERS[2], 33, 0] }; });
  // S6: centring and voussoirs, close on the central arch
  dir.follow(T0(6), (t, u) => { const a = ARCH[2], ang = lerp(0.35, 1.5, prog(t, T0(6), D(6), ease.cruise)); const rr = a.r + 2; const tx = a.cx + Math.cos(ang) * rr, ty = a.spring + Math.sin(ang) * rr; return { pos: [tx + lerp(-14, 6, u), ty + 4, 24 - u * 4], look: [lerp(tx, a.cx, 0.4), ty - 2, 0] }; });
  // S7: keystone drops in, the wood comes out
  dir.follow(T0(7), (t, u) => { const a = ARCH[2]; return { pos: [a.cx + lerp(10, -12, u), a.crown + lerp(6, -8, u), lerp(16, 30, u)], look: [a.cx, lerp(a.crown + 1, a.crown - 10, u), 0] }; });
  // S8: slide along the dry granite joints
  dir.add({ t0: T0(8), from: { pos: [-64, 25, BZ + 4.2], look: [-54, 23, 0] }, to: { pos: [-34, 22, BZ + 3.4], look: [-28, 21.5, 0] }, ease: ease.linear, push: 0, drift: 0 });
  // S9: the whole bridge from downstream, arches light up end to middle
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u), x = lerp(92, -10, k), z = lerp(66, 74, u); return { pos: [x + 8, Math.max(lerp(14, 10, u), height(x + 8, z) + 8), z], look: [x - 4, 30, 0] }; });
  // S10: fly along the deck from the shrine to the triumphal arch
  dir.follow(T0(10), (t, u) => { const x = lerp(-100, XA - 18, ease.cruise(u)); return { pos: [x, DECK + lerp(10, 4.5, u), lerp(14, 9, u)], look: [x + 16, DECK + 2, 0] }; });
  // S11: Gus gag: parapet, drop down 45 m to the river, back up
  dir.follow(T0(11), (t, u) => {
    const G = new THREE.Vector3(-22, DECK + 2.2, BZ);
    const down = prog(t, wRing + 0.8, 1.6, ease.inOut) * (1 - prog(t, wUp + 0.3, 1.4, ease.inOut));
    const pos = [G.x + lerp(4.5, 2.5, u), G.y + 1.6 - down * 38, G.z + lerp(7.5, 6, u) + down * 6];
    const look = [G.x, G.y - 0.6 - down * 44, G.z - down * 2];
    return { pos, look };
  });
  // S12: time-lapse orbit
  dir.add({ t0: T0(12), orbit: { center: [50, 24, 0], radius: 110, radius2: 92, height: 36, height2: 30, a0: 0.45, a1: -0.05, lookY: 2 }, push: 0, drift: 0 });
  // S13: on the deck, walkers, the dam upstream
  dir.follow(T0(13), (t, u) => { const z = lerp(-40, -330, ease.cruise(u)); return { pos: [xc(z) + 10, 3.2, z], look: [xc(ZD) - 5, 22, ZD] }; }, 50);
  // S14: golden hero from the river, downstream
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(18, 6, k), lerp(4, 9, k), lerp(250, 150, k)], look: [lerp(4, 0, k), lerp(36, 40, k), 0] }; });
  // S15: Gus final, camera eases toward him
  dir.follow(T0(15), (t, u) => {
    const g = new THREE.Vector3(GFX, DECK + 1.1 + 0.6, GFZ), a = finA(ease.cruise(u)), r = lerp(4.5, 4.2, u);
    return { pos: [g.x + Math.sin(a) * r, g.y + 0.7, g.z + Math.cos(a) * r], look: [g.x, g.y + 1.25, g.z] };
  });
  dir.punch([w104, wVanish, w45, wKey + 0.9, wMortar, w14, w29, w190, wWait, w1900, T0(14) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w104, w45, wCentring, wMortar, w14, w29, wShrine, wMiddle, wWait - 0.5, w1900, T0(14) + 0.4, T0(15) + 0.45].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wKey + 0.9, type: 'ding' }, { t: wWood + 1.0, type: 'thud' }, { t: T1(5) - 0.8, type: 'thud' }, { t: wRebuilt + 1.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity checks ----------------
  {
    const update = t => updaters.forEach(f => f(t));
    const bad = [], band = [], gusLog = [];
    const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });
    const v = new THREE.Vector3();
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); camera.updateMatrixWorld(); const c = camera.position;
      let why = c.y < height(c.x, c.z) + 1.2 ? 'terrain' : '';
      if (!why && Math.abs(c.z) < BZ + 0.8 && Math.abs(c.x) < XE && c.y < DECK + 1.5 && c.y > -6 && inOpen(c.x, c.y) < 0 && t > T0(4)) why = 'bridge';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
      const R = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      for (const o of sprites) {
        let vis2 = o.visible; for (let p = o.parent; p && vis2; p = p.parent) vis2 = p.visible; if (!vis2 || o.scale.x < 0.01) continue;
        o.updateMatrixWorld(); const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), h = o.scale.y, w = o.scale.x;
        const ys = [];
        for (const [sx, sy] of [[-o.center.x, -o.center.y], [1 - o.center.x, 1 - o.center.y]]) { v.copy(wp).addScaledVector(R, sx * w).addScaledVector(U, sy * h).project(camera); ys.push((1 - v.y) / 2); }
        const y0 = Math.min(...ys), y1 = Math.max(...ys);
        if (y1 > 0.43 && y0 < 0.57) band.push(`${t.toFixed(1)}:${o.material.map.image.width}px[${y0.toFixed(2)}-${y1.toFixed(2)}]`);
      }
      if (t >= T0(15)) {
        gusF.updateMatrixWorld(true);
        const body = [[0.675, 0.6, 0], [-0.675, 0.6, 0], [0, 1.05, 0], [0, 0.15, 0], [0, 0.6, 0.45], [0, 0.6, -0.45]].map(q => gusF.localToWorld(new THREE.Vector3(...q)).project(camera));
        const head = gusF.localToWorld(new THREE.Vector3(0.68, 1.47, 0)).project(camera), feet = gusF.localToWorld(new THREE.Vector3(0.05, 0, 0)).project(camera), ctr = gusF.localToWorld(new THREE.Vector3(0, 0.6, 0)).project(camera);
        const xs = body.map(p => (p.x + 1) / 2);
        gusLog.push(`${t.toFixed(1)}:bw${(Math.max(...xs) - Math.min(...xs)).toFixed(2)} c${((1 - ctr.y) / 2).toFixed(2)} head${((1 - head.y) / 2).toFixed(2)} feet${((1 - feet.y) / 2).toFixed(2)}`);
      }
    }
    if (bad.length) console.error('alcantara: camera inside geometry at ' + bad.join(' '));
    if (band.length) console.error('alcantara: overlay in caption band at ' + band.join(' '));
    console.error('alcantara: gus final ' + gusLog.filter((_, i) => i % 3 === 0).join(' '));
  }
  console.error(`alcantara: ${NB} blocks, ${hl.length} houses, ${tl.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Lighthouse of Alexandria (Pharos) — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { fm, stoneTexture, seaPatch, particles, fire, merchantShip, rowBoat, animRow, donkey, palm,
  withFollow, liveLabel, bandGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const inS = (t, a, b) => t >= T0(a) && t < (b == null ? (S[a + 1] ? T0(a + 1) : 1e9) : (S[b] ? T0(b) : 1e9));
  if (renderer) renderer.localClippingEnabled = true;
  const W = words || [];
  const at = (re, a) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;

  // ---------------- key places ----------------
  const HX = 700, RZ = 150;            // hook: ship hits a reef off the flat coast
  const BF = V(560, 0.6, 252);         // naive bonfire on the beach
  const DG = V(5200, 0, 0);            // curvature diagram (its own little world)
  const UW = V(98, -14, -34);          // seabed beside the island tip

  // ---------------- tower dimensions (m); tower centre at the origin ----------------
  const PY = 5, T1H = 56, T1B = 15, T1T = 13, Y1 = PY + T1H, Y1c = Y1 + 1.6, T2H = 27, Y2 = Y1c + T2H, Y2c = Y2 + 1.4, T3H = 8.6, Y3 = Y2c + T3H;
  const hw1 = y => T1B - (T1B - T1T) * (y - PY) / T1H;

  // ---------------- sky: clouds ----------------
  const cloudMat = kit.mat(0xffffff, { unique: true, roughness: 1 }); cloudMat.flatShading = true; cloudMat.fog = false;
  const rCl = rng(77);
  for (let n = 0; n < 40; n++) {
    const g = new THREE.Group(), a = rCl() * Math.PI * 2, d = 700 + rCl() * 900; g.position.set(Math.cos(a) * d, 200 + rCl() * 200, Math.sin(a) * d); scene.add(g);
    for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudMat); m.scale.set(35 + rCl() * 35, 12 + rCl() * 10, 26 + rCl() * 26); m.position.set((q - 1.5) * 40, rCl() * 10, rCl() * 20); g.add(m); }
  }

  // ---------------- sea, seabed, land ----------------
  const farSea = kit.water(scene, [6000, 6000], [0, -0.7, 0]); farSea.material = new THREE.MeshStandardMaterial({ color: 0x2f8fb5, roughness: 0.45 });
  const sea = seaPatch(scene, 420, 100, 0x2c8db6);
  const seabed = kit.box(scene, [3000, 1, 3000], 0, [0, -15, 0], { material: fm(kit, 0xc9b98e) });
  const lime = fm(kit, 0xe3d3ad), limeD = fm(kit, 0xcbb88f), sand = fm(kit, 0xead9a8);
  const land = new THREE.Group(); scene.add(land);
  kit.box(land, [560, 16, 100], 0, [-250, -14, 0], { material: lime });                 // Pharos island
  { const tip = new THREE.Mesh(new THREE.CylinderGeometry(56, 60, 16, 14), lime); tip.position.set(0, -6, 0); tip.receiveShadow = tip.castShadow = true; land.add(tip); }
  kit.box(land, [3000, 15.5, 1200], 0, [0, -14, 862], { material: fm(kit, 0xdcc89c) });  // mainland (top y 1.5)
  kit.box(land, [3000, 14.6, 14], 0, [0, -14, 255], { material: sand });                 // beach strip (top y 0.6)
  kit.box(land, [40, 15.5, 140], 0, [250, -14, 190], { material: fm(kit, 0xdcc89c) });   // Lochias promontory
  kit.box(land, [18, 16, 215], 0, [-300, -14, 155], { material: limeD });                // Heptastadion causeway
  // shoreline rocks + reefs
  const rockGeo = new THREE.DodecahedronGeometry(1, 0), rockM = [fm(kit, 0x8b7a5e), fm(kit, 0x6e5f4a), fm(kit, 0xa08c6a)];
  const rR = rng(19);
  const rock = (x, y, z, s, sy = 0.5) => { const m = new THREE.Mesh(rockGeo, rockM[Math.floor(rR() * 3)]); m.scale.set(s * (1 + rR()), s * sy, s); m.rotation.y = rR() * 3; m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; land.add(m); return m; };
  for (let n = 0; n < 70; n++) { const a = rR() * Math.PI * 2; rock(Math.cos(a) * (58 + rR() * 6), 0.2, Math.sin(a) * (58 + rR() * 6), 2 + rR() * 3); }
  for (let n = 0; n < 90; n++) { const x = -520 + rR() * 500, s = rR() < 0.5 ? -1 : 1; rock(x, 0.1, s * (50 + rR() * 5), 2 + rR() * 2.5); }
  const reefRocks = [];
  for (let n = 0; n < 60; n++) reefRocks.push(rock(HX - 60 + rR() * 120, -0.95 + rR() * 0.5, RZ - 6 + rR() * 20, 2 + rR() * 3, 0.35));
  for (let n = 0; n < 60; n++) rock(200 + rR() * 700, -0.3 + rR() * 0.4, 205 + rR() * 40, 2 + rR() * 2.5, 0.3);

  // ---------------- city of Alexandria (instanced low houses) ----------------
  {
    const r = rng(41), cols = [0xe8d3a8, 0xdcc196, 0xf0e2c0, 0xd6b98c, 0xc9a57a].map(c => new THREE.Color(c));
    const list = [];
    for (let x = -900; x < 900; x += 17) for (let z = 285; z < 900; z += 17) {
      if ((Math.abs(x % 102) < 9) || (Math.abs(z % 85) < 9) || r() > 0.72) continue;
      list.push([x + r() * 3, z + r() * 3, 9 + r() * 5, 8 + r() * 5, 5 + Math.pow(r(), 2) * 9, r()]);
    }
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const walls = new THREE.InstancedMesh(geo, kit.mat(0xffffff, { unique: true }), list.length);
    const roofs = new THREE.InstancedMesh(geo, kit.mat(0xd9c7a2, { unique: true }), list.length);
    const d = new THREE.Object3D();
    list.forEach(([x, z, w, dd, h, c], i) => {
      d.position.set(x, 1.5, z); d.scale.set(w, h, dd); d.rotation.y = 0; d.updateMatrix(); walls.setMatrixAt(i, d.matrix); walls.setColorAt(i, cols[Math.floor(c * cols.length)]);
      d.position.set(x, 1.5 + h, z); d.scale.set(w + 0.6, 0.5, dd + 0.6); d.updateMatrix(); roofs.setMatrixAt(i, d.matrix);
    });
    walls.castShadow = walls.receiveShadow = roofs.castShadow = roofs.receiveShadow = true;
    scene.add(walls, roofs);
    // colonnaded stoas along the harbour front
    const colGeo = new THREE.CylinderGeometry(0.45, 0.5, 7, 8); colGeo.translate(0, 3.5, 0);
    const colsIM = new THREE.InstancedMesh(colGeo, fm(kit, 0xf2ead6), 6 * 24); let k = 0;
    for (let s = 0; s < 6; s++) {
      const x0 = -260 + s * 95, z0 = 272;
      kit.box(scene, [72, 1, 9], 0, [x0, 1.5, z0], { material: fm(kit, 0xf2ead6) });
      kit.box(scene, [72, 1.4, 9], 0, [x0, 9.5, z0], { material: fm(kit, 0xe9dcc0) });
      kit.box(scene, [72, 8, 1], 0, [x0, 1.5, z0 + 4.5], { material: fm(kit, 0xdcc89c) });
      for (let c = 0; c < 24; c++) { d.position.set(x0 - 34.5 + c * 3, 2.5, z0 - 3.8); d.scale.set(1, 1, 1); d.updateMatrix(); colsIM.setMatrixAt(k++, d.matrix); }
    }
    colsIM.castShadow = true; scene.add(colsIM);
    const rP = rng(8);
    for (let n = 0; n < 60; n++) palm(kit, scene, [-700 + rP() * 1500, 1.5, 262 + rP() * 22], 0.9 + rP() * 0.4);
    for (let n = 0; n < 16; n++) palm(kit, scene, [-480 + rP() * 420, 2, -30 + rP() * 60], 0.9 + rP() * 0.3);
  }
  kit.crowd(scene, 70, [-300, 262, 300, 280], 1.5, 12);

  // ---------------- particles ----------------
  const spray = particles(kit, scene, s => rng(s), 1400, 0xffffff);
  const dust = particles(kit, scene, s => rng(s), 900, 0xd8c7a2, { gravity: 1.2, opacity: 0.85 });
  const smoke = particles(kit, scene, s => rng(s), 700, 0xd9d5cc, { gravity: 2.5, opacity: 0.35 });
  const sparks = particles(kit, scene, s => rng(s), 200, 0xffb040, { gravity: -6 });
  sparks.material.emissive = new THREE.Color(0xff8a20); sparks.material.emissiveIntensity = 1.5;
  const burst = (im, t0, p, dir, n = 40, speed = 9, o = {}) => im.userData.add({ t0, p, dir, n, speed, ...o });

  // ---------------- the lighthouse ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const stoneT = stoneTexture(rng, [232, 220, 192], 4), stoneT2 = stoneTexture(rng, [226, 212, 182], 6);
  kit.box(tower, [52, 3, 52], 0, [0, 2, 0], { material: limeD });                          // platform
  kit.box(tower, [53, 1.2, 53], 0, [0, 4.4, 0], { material: lime });
  const t1Tex = stoneT.clone(); t1Tex.needsUpdate = true; t1Tex.repeat.set(16, 7);
  const clipTop = new THREE.Plane(V(0, -1, 0), 1e4);
  const t1Mat = new THREE.MeshStandardMaterial({ map: t1Tex, roughness: 0.9, clippingPlanes: [clipTop] });
  const t1Geo = new THREE.CylinderGeometry(T1T * Math.SQRT2, T1B * Math.SQRT2, T1H, 4, 1); t1Geo.rotateY(Math.PI / 4); t1Geo.translate(0, T1H / 2, 0);
  const tier1 = new THREE.Mesh(t1Geo, t1Mat); tier1.position.y = PY; tier1.castShadow = tier1.receiveShadow = true;
  const t1Grp = new THREE.Group(); t1Grp.add(tier1); tower.add(t1Grp);
  // windows (instanced)
  const winPos = [];
  for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) {
    const y = PY + 6 + r * 7.2, h = hw1(y), u = (c - 1.5) * 6;
    winPos.push([fx ? fx * (h + 0.1) : u, y, fz ? fz * (h + 0.1) : u, fx ? 0 : Math.PI / 2]);
  }
  const winIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 2.6, 1.5), fm(kit, 0x4a3a2c), winPos.length);
  { const d = new THREE.Object3D(); winPos.forEach(([x, y, z, ry], i) => { d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.updateMatrix(); winIM.setMatrixAt(i, d.matrix); }); }
  t1Grp.add(winIM);
  kit.box(t1Grp, [5, 8, 0.6], 0, [0, PY, T1B + 0.05], { material: fm(kit, 0x3a2c20) });      // entrance
  const top = new THREE.Group(); tower.add(top);                                              // everything above tier 1 (topples later)
  kit.box(top, [T1T * 2 + 2.4, 1.6, T1T * 2 + 2.4], 0, [0, Y1, 0], { material: lime });       // cornice 1
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = kit.person(top, [x * (T1T + 0.2), Y1c, z * (T1T + 0.2)], 2.6); p.traverse(o => o.isMesh && (o.material = fm(kit, 0xb9a985))); }
  const t2Tex = stoneT2.clone(); t2Tex.needsUpdate = true; t2Tex.repeat.set(12, 3.5);
  const t2Mat = new THREE.MeshStandardMaterial({ map: t2Tex, roughness: 0.9 });
  const t2Geo = new THREE.CylinderGeometry(9, 10.5, T2H, 8, 1); t2Geo.rotateY(Math.PI / 8); t2Geo.translate(0, T2H / 2, 0);
  const tier2 = new THREE.Mesh(t2Geo, t2Mat); tier2.position.y = Y1c; tier2.castShadow = tier2.receiveShadow = true; top.add(tier2);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; for (const y of [Y1c + 8, Y1c + 18]) { const w = kit.box(top, [0.4, 2.4, 1.3], 0, [Math.cos(a) * 9.6, y, Math.sin(a) * 9.6], { material: fm(kit, 0x4a3a2c) }); w.rotation.y = -a; } }
  { const c2 = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 9.4, 1.4, 16), lime); c2.position.y = Y2 + 0.7; c2.castShadow = true; top.add(c2); }
  // tier 3: round colonnade around the fire
  const t3 = new THREE.Group(); top.add(t3);
  { const fl = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.6, 20), limeD); fl.position.y = Y2c + 0.3; t3.add(fl); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; kit.rod(t3, [Math.cos(a) * 5.6, Y2c, Math.sin(a) * 5.6], [Math.cos(a) * 5.6, Y3 - 1, Math.sin(a) * 5.6], 0.55, 0, { material: fm(kit, 0xf2ead6), shadow: true }); }
  { const ring = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 1.1, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.9, side: THREE.DoubleSide })); ring.position.y = Y3 - 0.55; t3.add(ring);
    const rt = new THREE.Mesh(new THREE.RingGeometry(5.0, 6.15, 24), new THREE.MeshStandardMaterial({ color: 0xd9c7a2, roughness: 0.9, side: THREE.DoubleSide })); rt.rotation.x = -Math.PI / 2; rt.position.y = Y3; t3.add(rt); }
  const topFire = fire(kit, top, 2.4); topFire.position.y = Y2c + 0.5;
  const keeper = kit.person(top, [7.3, Y2c, 2.6], 1.0);
  // mirror on the terrace (north side, facing the sea)
  const mirror = new THREE.Group(); mirror.position.set(0, Y2c + 2.6, -7.6); top.add(mirror);
  kit.box(mirror, [0.4, 2.6, 0.4], 0, [0, -2.6, 0], { material: fm(kit, 0x5a4632) });
  const mirMat = new THREE.MeshStandardMaterial({ color: 0xd9a54a, metalness: 0.8, roughness: 0.25, emissive: 0xffd27a, emissiveIntensity: 0 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 24), mirMat); disc.rotation.x = Math.PI / 2; mirror.add(disc);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const glint = new THREE.Group(); mirror.add(glint);
  { const cg = new THREE.ConeGeometry(9, 260, 20, 1, true); cg.translate(0, -130, 0); cg.rotateX(-Math.PI / 2); cg.rotateX(Math.PI); const m = new THREE.Mesh(cg, glintMat); glint.add(m); }
  mirror.visible = false;
  // jagged stump top (shown after the collapse)
  const stump = new THREE.Group(); tower.add(stump); stump.visible = false;
  { const rS = rng(31), yS = 40; for (let n = 0; n < 26; n++) { const side = n % 4, u = (rS() - 0.5) * 2 * hw1(yS), h = hw1(yS) - 1.2;
      const [x, z] = side === 0 ? [u, h] : side === 1 ? [h, u] : side === 2 ? [u, -h] : [-h, u];
      kit.box(stump, [3, 1 + rS() * 4, 3], 0, [x, yS - 1, z], { material: fm(kit, 0xd8c7a2) }); } }

  // interior ramp + core (x-ray beat)
  const ramp = new THREE.Group(); tower.add(ramp); ramp.visible = false;
  const RR = 9.6, LOOPS = 6, SIDE = 2 * RR, RLEN = LOOPS * 4 * SIDE, RH = 53;
  const corners = [V(-RR, 0, RR), V(RR, 0, RR), V(RR, 0, -RR), V(-RR, 0, -RR)];
  const rampAt = s => { s = clamp(s, 0, RLEN - 0.01); const k = Math.floor(s / SIDE), f = (s % SIDE) / SIDE; const a = corners[k % 4], b = corners[(k + 1) % 4];
    return { p: a.clone().lerp(b, f).setY(PY + 0.4 + s / RLEN * RH), yaw: Math.atan2(-(b.z - a.z), b.x - a.x) }; };
  kit.box(ramp, [12, RH + 2, 12], 0, [0, PY, 0], { material: fm(kit, 0xb08a5c) });
  const rampMat = fm(kit, 0xe0b070);
  for (let k = 0; k < LOOPS * 4; k++) {
    const A = rampAt(k * SIDE).p, B = rampAt((k + 1) * SIDE - 0.02).p, mid = A.clone().add(B).multiplyScalar(0.5);
    const m = new THREE.Mesh(new THREE.BoxGeometry(A.distanceTo(B) + 3.8, 0.5, 3.8), rampMat); m.position.copy(mid).setY(mid.y - 0.3);
    m.quaternion.setFromUnitVectors(V(1, 0, 0), B.clone().sub(A).normalize()); m.receiveShadow = true; ramp.add(m);
  }
  const rD = rng(5), donkeys = [];
  for (let n = 0; n < 14; n++) { const d = donkey(kit, ramp, rD); const h = kit.person(ramp, [0, 0, 0], 0.95); donkeys.push({ d, h, s0: n * 31 + rD() * 8 }); }

  // ---------------- island life: workers, sleds, fuel ----------------
  const isleCrowd = kit.crowd(scene, 40, [-60, -45, -30, 40], 2, 21).concat(kit.crowd(scene, 20, [27, -20, 45, 24], 2, 22));
  const fuel = new THREE.Group(); scene.add(fuel);
  { const rF = rng(9); for (let n = 0; n < 40; n++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.4, 7), fm(kit, n % 3 ? 0x7a5232 : 0x8f6a3e)); b.rotation.z = Math.PI / 2; b.rotation.y = rF() * 0.4; b.position.set(7 + (n % 8) * 1.1, PY + 0.45 + Math.floor(n / 8) * 0.8, 21 + (n % 3) * 0.9); b.castShadow = true; fuel.add(b); }
    for (let n = 0; n < 18; n++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.18, 1.2, 8), fm(kit, 0xb8643a)); a.position.set(-8 - (n % 6) * 0.9, PY + 0.6, 20 + Math.floor(n / 6) * 0.9); a.castShadow = true; fuel.add(a); } }
  const porters = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, PY, 0], 1); const log = kit.rod(p, [-0.8, 1.55, 0], [0.8, 1.55, 0], 0.18, 0, { material: fm(kit, 0x7a5232) }); porters.push(p); }

  // ---------------- tiers dropping in (S8) need separate "ghost" parts: we just animate the real ones ----------------
  const outline = new THREE.Group(); scene.add(outline); outline.visible = false;
  { const om = fm(kit, 0xff7a2a, { emissive: 0xff6a1a, emissiveIntensity: 0.9 }); for (const [w, d, x, z] of [[32, 1, 0, 15.5], [32, 1, 0, -15.5], [1, 32, 15.5, 0], [1, 32, -15.5, 0]]) kit.box(outline, [w, 0.6, d], 0, [x, PY + 0.1, z], { material: om }); }

  // ---------------- Qaitbay citadel ----------------
  const citadel = new THREE.Group(); scene.add(citadel); citadel.visible = false;
  const citM = fm(kit, 0xdcc49a), citD = fm(kit, 0xc8ad80);
  const outer = new THREE.Group(), keep = new THREE.Group(); citadel.add(outer, keep);
  const crenel = (g, x0, z0, x1, z1, y, m) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 2.6); for (let i = 0; i <= n; i++) { const f = i / n; kit.box(g, [1.3, 1.4, 1.3], 0, [lerp(x0, x1, f), y, lerp(z0, z1, f)], { material: m }); } };
  { const H = 10, Q = 36;
    for (const [w, d, x, z] of [[2 * Q, 3, 0, Q], [2 * Q, 3, 0, -Q], [3, 2 * Q, Q, 0], [3, 2 * Q, -Q, 0]]) kit.box(outer, [w, H, d], 0, [x, 1.5, z], { material: citD });
    for (const [x0, z0, x1, z1] of [[-Q, Q, Q, Q], [-Q, -Q, Q, -Q], [Q, -Q, Q, Q], [-Q, -Q, -Q, Q]]) crenel(outer, x0, z0, x1, z1, 1.5 + H, citD);
    for (const [x, z] of [[Q, Q], [Q, -Q], [-Q, Q], [-Q, -Q], [0, Q], [0, -Q], [Q, 0], [-Q, 0]]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, H + 4, 12), citM); tw.position.set(x, 1.5 + (H + 4) / 2, z); tw.castShadow = tw.receiveShadow = true; outer.add(tw); }
    const KH = 20, K = 15;
    kit.box(keep, [2 * K, KH, 2 * K], 0, [0, PY, 0], { material: citM });
    for (const [x0, z0, x1, z1] of [[-K, K, K, K], [-K, -K, K, -K], [K, -K, K, K], [-K, -K, -K, K]]) crenel(keep, x0, z0, x1, z1, PY + KH, citM);
    for (const [x, z] of [[K, K], [K, -K], [-K, K], [-K, -K]]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, KH + 5, 14), citM); tw.position.set(x, PY + (KH + 5) / 2, z); tw.castShadow = true; keep.add(tw); }
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) { kit.box(keep, [1.2, 2.2, 0.4], 0, [-8 + i * 4, PY + 11, s * (K + 0.1)], { material: fm(kit, 0x4a3a2c) }); }
    kit.box(keep, [4, 6, 0.5], 0, [0, PY, K + 0.1], { material: fm(kit, 0x4a3a2c) }); }

  // ---------------- underwater set (S18) ----------------
  const uw = new THREE.Group(); uw.position.copy(UW); scene.add(uw); uw.visible = false;
  const uwBlocks = [];
  { const rU = rng(61), gM = [fm(kit, 0xb07a6a), fm(kit, 0x9a8c7e), fm(kit, 0xc7b496), fm(kit, 0x8c6f62)];
    kit.box(uw, [220, 0.6, 220], 0, [0, 0.4, 0], { material: fm(kit, 0xd6c79e) });
    for (let n = 0; n < 70; n++) { const a = rU() * Math.PI * 2, r = 4 + Math.pow(rU(), 0.8) * 34; const s = [1.5 + rU() * 4, 0.8 + rU() * 1.6, 1.2 + rU() * 2.2];
      const b = kit.box(uw, s, 0, [Math.cos(a) * r, 0.6, Math.sin(a) * r], { material: gM[n % 4] }); b.rotation.set((rU() - 0.5) * 0.5, rU() * 3, (rU() - 0.5) * 0.5); uwBlocks.push(b); }
    for (let n = 0; n < 7; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3 + rU() * 3, 10), gM[1]); c.rotation.z = Math.PI / 2; c.rotation.y = rU() * 3; c.position.set((rU() - 0.5) * 40, 1.5, (rU() - 0.5) * 40); c.castShadow = true; uw.add(c); }
    for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), fm(kit, 0x5f8a5a)); m.scale.set(0.6, 1.4 + rU(), 0.6); m.position.set((rU() - 0.5) * 70, 1.2, (rU() - 0.5) * 70); uw.add(m); } }
  const divers = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); uw.add(g);
    const p = kit.person(g, [0, 0, 0], 1.1); p.rotation.x = -Math.PI / 2 + 0.25;
    kit.box(g, [0.6, 0.5, 1.2], 0, [0, 0.35, 0.1], { material: fm(kit, 0xf2b632) });
    for (const s of [1, -1]) { const f = kit.box(g, [0.35, 0.06, 0.6], 0, [0.15 * s, -0.1, 1.9], { material: fm(kit, 0x2a6ad6) }); f.userData.fin = s; }
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    lamp.geometry.translate(0, -4.5, 0); lamp.rotation.x = -Math.PI / 2 - 0.5; lamp.position.set(0, 0, -1.5); g.add(lamp);
    divers.push({ g, ph: n * 2.1, c: [[-8, 4, 6], [6, 5.5, -4], [12, 3.5, 10]][n] });
  }
  const fish = [];
  for (let n = 0; n < 40; n++) { const f = kit.box(uw, [0.7, 0.3, 0.15], 0, [0, 0, 0], { material: fm(kit, n % 2 ? 0xffc04a : 0xc0d8e0), center: true }); fish.push(f); }
  const bubbles = particles(kit, scene, s => rng(s), 500, 0xe8f8ff, { gravity: 3, opacity: 0.7 });
  const shafts = [];
  for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 40), new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.set(-24 + n * 7, 20, -6 + (n % 3) * 7); m.rotation.z = 0.3; uw.add(m); shafts.push(m); }
  const uwColor = new THREE.Color(0x1f7f9a), uwFog = new THREE.Color(0x2a8aa4);

  // ---------------- curvature diagram (S3–S5) ----------------
  const dgm = new THREE.Group(); scene.add(dgm); dgm.visible = false;
  const R = 420, aF = -0.22, hF = 6, hT = 70, a1 = 0.32, a2 = 0.62;
  const P = (a, h = 0) => V(DG.x + (R + h) * Math.sin(a), -R + (R + h) * Math.cos(a), 0);
  { const g = new THREE.CylinderGeometry(R, R, 60, 220, 1); g.rotateX(Math.PI / 2); const ct = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const r = rng(4);
      for (let i = 0; i < 64; i++) { x.fillStyle = ['#1d5f80', '#22688a', '#185574', '#2a7396'][i % 4]; x.fillRect(0, i * 8, 512, 8); }
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '200,235,250' : '10,40,60'},${0.25 + r() * 0.4})`; x.beginPath(); x.arc(r() * 512, r() * 512, 1.5 + r() * 5, 0, 7); x.fill(); }
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(6, 6); return tx; })();
    const capM = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.8 });
    const m = new THREE.Mesh(g, [fm(kit, 0x2c8db6), capM, capM]); m.position.set(DG.x, -R, 0); m.receiveShadow = true; dgm.add(m); }
  for (let a = aF - 0.2; a <= aF + 0.035; a += 0.012) { const b = kit.box(dgm, [6, 3, 58], 0, [0, 0, 0], { material: sand }); b.position.copy(P(a, -0.6)); b.rotation.z = -a; }
  { const rH = rng(3); for (let n = 0; n < 26; n++) { const a = aF - 0.19 + rH() * 0.15, z = -24 + rH() * 40; const h = kit.box(dgm, [6, 4 + rH() * 4, 6], 0, [0, 0, 0], { material: fm(kit, 0xe8d3a8) }); h.position.copy(P(a, 1)).setZ(z); h.rotation.z = -a; } }
  const dFire = fire(kit, dgm, 3.2); dFire.position.copy(P(aF, 0.8)); dFire.rotation.z = -aF;
  const pillarTex = stoneT.clone(); pillarTex.needsUpdate = true; pillarTex.repeat.set(3, 8);
  const pillar = new THREE.Mesh((() => { const g = new THREE.BoxGeometry(12, 1, 12); g.translate(0, 0.5, 0); return g; })(), new THREE.MeshStandardMaterial({ map: pillarTex, roughness: 0.9 }));
  pillar.position.copy(P(aF, 0.5)); pillar.rotation.z = -aF; pillar.castShadow = true; dgm.add(pillar);
  const shipOnArc = (a, s) => { const w = new THREE.Group(); dgm.add(w); const sh = merchantShip(kit, w); sh.scale.setScalar(s); w.position.copy(P(a, 0)); w.rotation.z = -a; w.userData.ship = sh; return w; };
  const dShip1 = shipOnArc(a1, 1.6), dShip2 = shipOnArc(a2, 1.6);
  const tangentLine = (S0, h, aEnd) => { const aT = aF + Math.acos(R / (R + h)); const Tp = P(aT, 0); const xE = P(aEnd, 0).x; const lam = (xE - S0.x) / (Tp.x - S0.x); return S0.clone().add(Tp.clone().sub(S0).multiplyScalar(lam)); };
  const lineMat = fm(kit, 0xff4a2e, { emissive: 0xff3010, emissiveIntensity: 0.5 });
  const S1p = P(aF, hF), E1 = tangentLine(S1p, hF, a1 + 0.12);
  const line1 = kit.rod(dgm, S1p.toArray(), E1.toArray(), 1.0, 0, { material: lineMat }); line1.position.z = 8;
  const S2p = P(aF, hT + 4), E2 = tangentLine(S2p, hT + 4, a2 + 0.1);
  const line2 = kit.rod(dgm, S2p.toArray(), E2.toArray(), 1.0, 0, { material: fm(kit, 0x3ad46a, { emissive: 0x20b040, emissiveIntensity: 0.5 }) }); line2.position.z = 8;
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(7, 0.9, 2.4), fm(kit, 0xeaf6fb), 600); dgm.add(caps); caps.frustumCulled = false;
  const capData = []; { const rC = rng(13); for (let n = 0; n < 600; n++) capData.push([-0.55 + rC() * 1.4, -29 + rC() * 58, 0.01 + rC() * 0.02, rC() * 6]); }
  { const rC = rng(91); for (let n = 0; n < 26; n++) { const g = new THREE.Group(); g.position.set(DG.x - 200 + rC() * 500, 40 + rC() * 110, -160 + rC() * 200); dgm.add(g);
      for (let q = 0; q < 3; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudMat); m.scale.set(14 + rC() * 14, 6 + rC() * 5, 10 + rC() * 10); m.position.set((q - 1) * 16, rC() * 5, rC() * 8); g.add(m); } } }

  // ---------------- ships, boats, gulls ----------------
  const hookW = new THREE.Group(); scene.add(hookW); hookW.rotation.y = -Math.PI / 2;
  const hookShip = merchantShip(kit, hookW);
  const farW = new THREE.Group(); scene.add(farW); farW.rotation.y = -Math.PI / 2;
  const farShip = merchantShip(kit, farW, 0x5a3a22, 0xe9d8b6); farW.position.set(BF.x + 30, 0, -330);
  const harbourShips = [];
  for (let n = 0; n < 6; n++) { const w = new THREE.Group(); scene.add(w); merchantShip(kit, w, [0x6b4426, 0x5a3a22, 0x7a4e2c][n % 3], [0xf2e6c8, 0xe8c9a0, 0xf6efe0][n % 3]); harbourShips.push({ w, n }); }
  const rowers = []; for (let n = 0; n < 5; n++) rowers.push(rowBoat(kit, scene, 3));
  const hookGulls = [];
  for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.9, 0.25, 0.25], 0, [0, 0, 0], { material: fm(kit, 0xf4f4f0), center: true }); const wings = []; for (const s of [1, -1]) { const p = new THREE.Group(); g.add(p); kit.box(p, [0.5, 0.06, 1.1], 0, [0, 0, 0.55 * s], { material: fm(kit, 0xdfe3e6), center: true }); p.userData.s = s; wings.push(p); } g.scale.setScalar(1.4); hookGulls.push({ g, wings, n }); }
  const gulls = [];
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.25, 0.25], 0, [0, 0, 0], { material: fm(kit, 0xf4f4f0), center: true });
    const wings = [];
    for (const s of [1, -1]) { const p = new THREE.Group(); g.add(p); kit.box(p, [0.5, 0.06, 1.1], 0, [0, 0, 0.55 * s], { material: fm(kit, 0xdfe3e6), center: true }); p.userData.s = s; wings.push(p); }
    g.scale.setScalar(1.6); gulls.push({ g, wings, r: 30 + (n % 5) * 12, h: 20 + (n % 4) * 18, w: 0.3 + (n % 3) * 0.1, ph: n * 0.9 });
  }

  // ---------------- beach bonfire (S1–S2) ----------------
  const bonfire = fire(kit, scene, 1.7); bonfire.position.copy(BF);
  const logPile = new THREE.Group(); scene.add(logPile);
  for (let n = 0; n < 14; n++) { const l = kit.rod(logPile, [BF.x + 9 + (n % 5) * 0.4, BF.y + 0.3 + Math.floor(n / 5) * 0.4, BF.z + 5 + (n % 5) * 0.5], [BF.x + 11.5 + (n % 5) * 0.4, BF.y + 0.3 + Math.floor(n / 5) * 0.4, BF.z + 5.4 + (n % 5) * 0.5], 0.2, 0, { material: fm(kit, 0x7a5232), shadow: true }); }
  const beachers = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 1); kit.rod(p, [-0.7, 1.4, 0.2], [0.7, 1.5, 0.2], 0.15, 0, { material: fm(kit, 0x7a5232) }); beachers.push(p); }
  const bigGlow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,200,120,0.9)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.copy(BF).setY(3); s.scale.setScalar(30); scene.add(s); return s; })();

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const twig = new THREE.Group(); scene.add(twig); kit.rod(twig, [-0.8, 0, 0], [0.8, 0, 0.2], 0.07, 0, { material: fm(kit, 0x6a4a2a) }); kit.rod(twig, [0.2, 0, 0.05], [0.6, 0.35, 0.3], 0.05, 0, { material: fm(kit, 0x6a4a2a) }); twig.visible = false;
  const gusCurve = new THREE.CatmullRomCurve3([[0.8, 26, 6], [1.5, 22, 28], [2.2, 21, 56], [2.9, 15, 74], [3.4, 14, 90], [3.9, 9, 101], [4.2, 2.5, 104], [4.3, 0.6, 103.6]]
    .map(([a, r, y]) => V(Math.cos(a) * r, y, Math.sin(a) * r)));

  // ---------------- debris for the collapse (S16) ----------------
  const tBreak = T0(16) + 1.3, G = 18;
  const pivot = V(T1T, 40, 0);   // top topples toward +x (the harbour side)
  const breakMat = new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z).multiply(new THREE.Matrix4().makeRotationZ(-0.55)).multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  const debris = [];
  { const rB = rng(77), dM = [fm(kit, 0xe3d3ad), fm(kit, 0xd6c49c), fm(kit, 0xcbb88f)];
    for (let n = 0; n < 90; n++) {
      const y = 40 + rB() * (Y3 - 40), hw = y < Y1 ? hw1(y) : y < Y2 ? 9.5 : 5.6;
      const p0 = V((rB() - 0.5) * 2 * hw, y, (rB() - 0.5) * 2 * hw).applyMatrix4(breakMat);
      const s = 2 + rB() * 2.5, m = kit.box(scene, [s, s * 0.6, s * 0.8], 0, [0, 0, 0], { material: dM[n % 3], center: true }); m.visible = false;
      const v = V(14 + rB() * 14 + (y - 40) * 0.25, 2 + rB() * 6, (rB() - 0.5) * 22);
      const tHit = (v.y + Math.sqrt(v.y * v.y + 2 * G * p0.y)) / G;
      debris.push({ m, p0, v, tHit, spin: V(rB() * 4, rB() * 4, rB() * 4) });
      if (n % 3 === 0) burst(spray, tBreak + tHit, [p0.x + v.x * tHit, 0.3, p0.z + v.z * tHit], [0, 1, 0], 30, 14, { spread: 0.9, life: 1.5, size: 1.6 });
    } }
  const debrisAt = (d, t) => { const dt = t - tBreak; if (dt < 0) return null; const tt = Math.min(dt, d.tHit); const p = V(d.p0.x + d.v.x * tt, d.p0.y + d.v.y * tt - 0.5 * G * tt * tt, d.p0.z + d.v.z * tt); if (dt > d.tHit) p.y -= (dt - d.tHit) * 6; return p; };

  // ---------------- earthquakes (S15) ----------------
  const NQ = 18, quakes = []; for (let i = 0; i < NQ; i++) quakes.push(T0(15) + 0.35 + i * (D(15) - 0.7) / (NQ - 1));
  const shakeAt = t => { let s = 0; for (const q of quakes) { const d = t - q; if (d >= 0 && d < 0.5) s += Math.sin(d * 55) * (1 - d / 0.5); } return s; };
  quakes.forEach((q, i) => { const a = i * 1.7; burst(dust, q, [Math.cos(a) * 17, PY + 0.5, Math.sin(a) * 17], [Math.cos(a) * 0.4, 0.5, Math.sin(a) * 0.4], 26, 5, { spread: 1.2, life: 1.4, size: 1.8, grow: true }); });

  // ---------------- other bursts ----------------
  const tHitShip = 3.4;
  for (let tt = 0.2; tt < T0(2); tt += 0.55) { const r = reefRocks[Math.floor(tt * 7) % reefRocks.length].position; burst(spray, tt, [r.x, 0.4, r.z], [0, 1, 0.1], 16, 8, { spread: 0.9, life: 1.2, size: 1.0 }); }
  for (let tt = 0; tt < tHitShip; tt += 0.18) burst(spray, tt, [HX + (tt * 10 % 2 < 1 ? 2.5 : -2.5), 0.4, 100 + 14 * tt + 13], [(tt * 10 % 2 < 1 ? 0.6 : -0.6), 0.9, 0.5], 14, 7, { spread: 0.8, life: 1.0, size: 0.9 });
  burst(spray, tHitShip, [HX, 0.5, RZ - 2], [0, 1, -0.3], 90, 13, { spread: 1.1, life: 1.8, size: 1.5 });
  burst(spray, tHitShip + 0.1, [HX + 3, 0.5, RZ + 2], [0.3, 1, 0], 50, 10, { spread: 1.0, life: 1.6, size: 1.3 });
  for (let tt = T0(1); tt < T0(3); tt += 0.3) burst(smoke, tt, [BF.x, BF.y + 2.5, BF.z], [0.15, 1, 0], 4, 3, { spread: 0.6, life: 2.4, size: 2.2, grow: true });
  for (let tt = T0(9); tt < END; tt += 0.35) burst(smoke, tt, [0, Y2c + 4, 0], [0.25, 1, 0], 3, 4, { spread: 0.5, life: 3, size: 3, grow: true });
  const tierDrop = [T0(8) + 0.25, T0(8) + 1.5, T0(8) + 2.7];
  tierDrop.forEach((tt, i) => burst(dust, tt + 0.45, [0, [PY, Y1c, Y2c][i] + 0.5, 0], [0, 0.3, 0], 50, 9, { spread: 2.2, life: 1.3, size: 2.5, grow: true }));
  const tTwig = T0(12) + 2.25;
  burst(sparks, tTwig + 0.4, [0, Y2c + 2, 0], [0, 1, 0], 40, 9, { spread: 1.2, life: 1.0, size: 0.6 });
  for (let tt = T0(17) + 0.3; tt < T0(17) + 3.2; tt += 0.25) burst(dust, tt, [(tt * 37 % 60) - 30, 2, (tt * 53 % 60) - 30], [0, 1, 0], 10, 5, { spread: 1, life: 1.2, size: 2, grow: true });
  for (let tt = T0(18); tt < T0(19); tt += 0.15) { const dv = divers[Math.floor(tt * 7) % 3]; burst(bubbles, tt, [UW.x + dv.c[0], UW.y + dv.c[1] + 1, UW.z + dv.c[2]], [0, 1, 0], 4, 2, { spread: 0.5, life: 2.5, size: 0.5 }); }

  // ---------------- HUD labels (pinned to the frame, clear of the caption band at 42–58 % height) ----------------
  const HUD = [];
  const hud = (o, fx, fy, frac) => { HUD.push({ o, fx, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const L = (txt, fy, frac, opt = {}) => hud(kit.label(scene, txt, [0, 0, 0], 4, opt), 0, fy, frac);
  const TOP = 0.72, BOT = -0.68, WARN = { color: '#ffd2c8' }, NOTE = { color: '#ffe0b0' };
  const lblWhen = L('ALEXANDRIA · ≈ 280 BC', TOP, 0.065), lblReef = L('HIDDEN REEFS', BOT, 0.075, WARN);
  const lblPlanA = L('PLAN A: BEACH BONFIRE', TOP, 0.065);
  const lbl5 = L('LOST PAST ≈ 5 KM', BOT, 0.075, WARN);
  const lbl100 = L('≈ 100 M UP', TOP, 0.08), lbl35 = L('SEEN 35+ KM OUT', BOT, 0.075, NOTE);
  const lblIsle = L('PHAROS ISLAND', TOP, 0.075), lblMouth = L('HARBOUR MOUTH', BOT, 0.07);
  const lbl3 = L('3 TIERS', TOP, 0.09), lblNarrow = L('EACH ONE NARROWER', BOT, 0.065);
  const lblSq = L('SQUARE', TOP, 0.09), lblOct = L('OCTAGON', TOP, 0.09), lblRound = L('ROUND', TOP, 0.09), lbl30 = L('≈ 30 M WIDE', BOT, 0.075);
  const lblFire = L('FIRE: WAY UP HERE', TOP, 0.07), lblFuel = L('FUEL: DOWN HERE', BOT, 0.07, NOTE);
  const lblRamp = L('INNER RAMP', TOP, 0.08), lblAcc = L('PER LATER ACCOUNTS', BOT, 0.06, NOTE);
  const lblMirror = L('MIRROR?', TOP, 0.09), lblUnsure = L('NOT CONFIRMED', BOT, 0.07, NOTE);
  const lblQuake = hud(liveLabel(scene, [0, 0, 0], 4, { maxChars: 12 }), 0, TOP, 0.075), lbl1600 = L('≈ 1,600 YEARS', BOT, 0.075);
  const lbl14 = L('1300s QUAKES', TOP, 0.075, WARN), lblSink = L('INTO THE HARBOUR', BOT, 0.07);
  const lblQait = L('QAITBAY CITADEL', TOP, 0.075), lbl1477 = L('≈ 1477', BOT, 0.085);
  const lbl1994 = L('1994', TOP, 0.1), lblBlocks = L('THOUSANDS OF BLOCKS', BOT, 0.065);
  const title = L('LIGHTHOUSE OF ALEXANDRIA', 0.76, 0.06), sub = L('THE PHAROS · ≈ 280 BC', -0.7, 0.05);
  const showHud = (o, t, a, b) => { const v = a != null && t >= a && t < b; o.visible = v; o.userData.k = v ? Math.max(0.001, prog(t, a, 0.45, ease.back)) : 0; };
  const pop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };
  // world bubbles
  const bubWhere = kit.bubble(scene, 'Harbour…?', [0, 0, 0], 3.2); bubWhere.visible = false;
  const bubNothing = kit.bubble(scene, 'See anything?', [0, 0, 0], 20); bubNothing.visible = false;
  const bubThere = kit.bubble(scene, 'There!', [0, 0, 0], 20); bubThere.visible = false;
  const bubThanks = kit.bubble(scene, 'Wow. Thanks.', [0, 0, 0], 2.2); bubThanks.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8); bubNext.visible = false;
  const BUBS = [bubWhere, bubNothing, bubThere, bubThanks, bubNext];

  // ---------------- helpers ----------------
  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); };
  const mode = t => (t >= T0(3) && t < T0(6)) ? 'dgm' : inS(t, 18) ? 'uw' : 'world';
  let savedBg = null, fogSaved = null;

  // ---------------- timeline ----------------
  on(t => {
    const m = mode(t);
    // restore overrides from the previous frame, then golden hour, then re-apply
    if (savedBg) { scene.background = savedBg; savedBg = null; }
    if (fogSaved) { scene.fog.color.copy(fogSaved); fogSaved = null; }
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    scene.fog.near = m === 'uw' ? 2 : m === 'dgm' ? 900 : 380; scene.fog.far = m === 'uw' ? 48 : m === 'dgm' ? 2400 : 1500;
    if (m === 'uw') { savedBg = scene.background; scene.background = uwColor; fogSaved = scene.fog.color.clone(); scene.fog.color.copy(uwFog); }
    focusSun(m === 'dgm' ? DG.x + 60 : t < T0(1) ? HX : t < T0(3) ? BF.x : m === 'uw' ? UW.x : 0, t < T0(3) ? RZ + 40 : 0, gk);

    // sea follows the camera
    const cp = camera.position;
    sea.visible = m === 'world'; farSea.visible = m === 'world';
    if (sea.visible) sea.userData.update(t, cp.x, cp.z, 0, inS(t, 0) ? 1.05 : 0.55);
    dgm.visible = m === 'dgm'; uw.visible = m === 'uw'; seabed.visible = m === 'uw';

    // particles
    spray.userData.update(t); dust.userData.update(t); smoke.userData.update(t); sparks.userData.update(t); bubbles.userData.update(t);

    // hook ship: sails in, hits the reef
    { const z = t < tHitShip ? 100 + 14 * t : RZ - 2 + 1.2 * (1 - Math.exp(-(t - tHitShip) * 4));
      const hit = clamp((t - tHitShip) / 0.5);
      hookW.position.set(HX, Math.sin(t * 1.7) * 0.25 + hit * 0.9, z);
      hookShip.rotation.x = hit * 0.22 + (t > tHitShip ? Math.sin((t - tHitShip) * 9) * 0.06 * Math.exp(-(t - tHitShip) * 2) : 0);
      hookShip.rotation.z = hit * 0.12 + Math.sin(t * 1.3) * 0.03;
      hookShip.userData.crew.forEach((p, n) => { p.rotation.z = t > tHitShip ? Math.sin(t * 8 + n) * 0.35 : 0; p.position.y = 1.1 + (t > tHitShip ? Math.abs(Math.sin(t * 6 + n)) * 0.4 : 0); });
      hookW.visible = t < T0(3) || t >= T0(19); }
    farW.position.set(BF.x + 30, Math.sin(t * 1.5) * 0.3, -330 + t * 3); farShip.rotation.z = Math.sin(t * 1.2) * 0.05;
    farShip.userData.crew.forEach((p, n) => (p.rotation.z = Math.sin(t * 3 + n) * 0.15));

    // harbour traffic + rowing boats
    harbourShips.forEach(({ w, n }) => {
      if (n < 3) { const x = -260 + (((n * 180 + t * 7) % 560) + 560) % 560; w.position.set(x, Math.sin(t * 1.4 + n) * 0.3, 110 + n * 40); w.rotation.y = 0; }
      else { const zz = -60 - (n - 3) * 70, x = 380 - (((n * 150 + t * 8) % 700) + 700) % 700; w.position.set(x, Math.sin(t * 1.3 + n) * 0.3, zz); w.rotation.y = Math.PI; }
    });
    rowers.forEach((b, n) => { const x = -200 + (((n * 97 + t * 4) % 420) + 420) % 420; b.position.set(x, 0.1, 85 + n * 26); b.rotation.y = 0; animRow(b, t + n); });
    hookGulls.forEach(({ g, wings, n }) => { g.visible = t < T0(1); const a = t * (0.9 + (n % 3) * 0.2) + n * 0.63, r = 8 + (n % 4) * 3; g.position.set(hookW.position.x + Math.cos(a) * r, 9 + (n % 5) * 2.2 + Math.sin(t * 2 + n) * 1.2, hookW.position.z + Math.sin(a) * r); g.rotation.y = -a; wings.forEach(w => (w.rotation.x = Math.sin(t * 10 + n) * 0.7 * w.userData.s)); });
    gulls.forEach(g => { const a = t * g.w + g.ph; g.g.position.set(Math.cos(a) * g.r, g.h + Math.sin(t * 0.9 + g.ph) * 3, Math.sin(a) * g.r); g.g.rotation.y = -a; g.wings.forEach(w => (w.rotation.x = Math.sin(t * 9 + g.ph) * 0.6 * w.userData.s)); g.g.visible = m === 'world' && t > T0(6); });

    // bonfire + beach people
    bonfire.userData.update(t, 1); bonfire.visible = t < T0(3);
    beachers.forEach((p, n) => { const ph = ((t * 0.35 + n / 6) % 1), k = ph < 0.5 ? ph * 2 : 2 - ph * 2;
      p.position.set(lerp(BF.x + 9, BF.x + 2.5, k) + (n % 3) * 0.8, BF.y + Math.abs(Math.sin(t * 7 + n)) * 0.1, lerp(BF.z + 5, BF.z + 1.5, k) + (n % 2) * 1.2); p.rotation.y = ph < 0.5 ? 2.6 : -0.5; p.visible = t < T0(3); });
    bigGlow.visible = inS(t, 2); bigGlow.material.opacity = 0.6 + 0.3 * Math.sin(t * 15);

    // diagram
    if (dgm.visible) {
      dFire.userData.update(t, 1);
      const rise = t < T0(5) ? 0 : prog(t, T0(5) + 0.15, 1.6, ease.out);
      pillar.visible = rise > 0.001; pillar.scale.y = Math.max(0.001, hT * rise);
      dFire.position.copy(P(aF, 0.8 + hT * rise));
      kit.growRod(line1, t < T0(5) ? prog(t, T0(3) + 1.0, 2.4, ease.out) : 0);
      kit.growRod(line2, prog(t, T0(5) + 1.9, 1.8, ease.out));
      [dShip1, dShip2].forEach((w, n) => { const a = n ? a2 : a1; w.position.copy(P(a, 0.4 + Math.sin(t * 1.5 + n) * 0.5)); w.rotation.z = -a + Math.sin(t * 1.1 + n) * 0.03; });
      const d = new THREE.Object3D();
      capData.forEach(([a0, z, sp, ph], i) => { const a = -0.55 + ((a0 + 0.55 + t * sp) % 1.4); d.position.copy(P(a, 0.2)).setZ(z); d.rotation.set(0, 0, -a); const s = 0.5 + 0.6 * Math.abs(Math.sin(t * 4 + ph)); d.scale.set(s, 1, s); d.updateMatrix(); caps.setMatrixAt(i, d.matrix); });
      caps.instanceMatrix.needsUpdate = true;
    }

    // ---- the tower: build-up states
    const towerOn = t >= T0(6) && !(t >= T0(17) + 2.2 && t < T0(19));
    tower.visible = towerOn;
    outline.visible = t >= T0(6) + 1.2 && t < T0(8) + 0.4;
    if (outline.visible) { const k = prog(t, T0(6) + 1.2, 0.6, ease.back); outline.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); outline.position.y = 30 * (1 - prog(t, T0(6) + 1.2, 0.8, ease.out)); }
    // drop-in of the tiers (S8). Before S8 only the platform shows.
    const drop = (i) => t < T0(8) ? 0 : prog(t, tierDrop[i] - 0.45, 0.45, ease.in);
    const d1 = drop(0), d2 = drop(1), d3 = drop(2);
    t1Grp.visible = d1 > 0; t1Grp.position.y = (1 - d1) * 70;
    top.visible = d2 > 0;
    tier2.visible = d2 > 0;
    t3.visible = d3 > 0; topFire.visible = d3 > 0 && t >= T0(9) - 0.2 || t >= T0(10);
    // tier2 & 3 drop by offsetting the top group, t3 by its own offset
    top.position.set(0, (1 - d2) * 60, 0); t3.position.y = (1 - d3) * 45; topFire.position.y = Y2c + 0.5 + (1 - d3) * 45;
    topFire.userData.update(t, t >= T0(9) ? 1 : 0.01);
    // x-ray (S11)
    const xr = inS(t, 11) ? prog(t, T0(11), 0.5) : 0;
    if (t1Mat.transparent !== (xr > 0)) { t1Mat.transparent = xr > 0; t1Mat.needsUpdate = true; } t1Mat.opacity = 1 - 0.82 * xr; t1Mat.depthWrite = xr < 0.5; winIM.visible = xr < 0.3;
    ramp.visible = xr > 0.2;
    donkeys.forEach(({ d, h, s0 }, n) => { const s = (s0 + (t - T0(11)) * 6) % RLEN; const r = rampAt(s), r2 = rampAt(Math.max(0, s - 3.2));
      d.position.copy(r.p); d.rotation.y = r.yaw; d.userData.walk(t); h.position.copy(r2.p); h.rotation.y = r2.yaw; });
    // mirror (S14 onwards until the collapse)
    mirror.visible = t >= T0(13) && t < T0(16) + 1.3 || t >= T0(19);
    const gl = inS(t, 14) ? (0.35 + 0.65 * Math.abs(Math.sin((t - T0(14) - 0.6) * 2.6))) * prog(t, T0(14) + 0.5, 0.4) : 0;
    disc.rotation.y = Math.sin(t * 1.3) * 0.25; glint.rotation.set(-0.33, disc.rotation.y, 0); glintMat.opacity = 0.8 * gl; mirMat.emissiveIntensity = 3 * gl; glint.visible = gl > 0.01;
    keeper.visible = t >= T0(12) && t < T0(15);
    keeper.rotation.z = inS(t, 12) && t > tTwig + 0.3 ? Math.sin(t * 6) * 0.12 : 0;
    // earthquakes (S15): shake the whole tower
    const sh = inS(t, 15) ? shakeAt(t) : 0;
    tower.position.set(sh * 0.5, 0, sh * 0.25); tower.rotation.z = sh * 0.004;
    // collapse (S16)
    const tilt = t < T0(16) + 0.3 || t >= T0(19) ? 0 : prog(t, T0(16) + 0.3, 1.0, ease.in) * 0.55;
    const broken = t >= tBreak && t < T0(19);
    clipTop.constant = broken ? 40 : 1e4;
    stump.visible = broken; if (broken) top.visible = false;
    if (tilt > 0 && !broken) { top.position.set(pivot.x, pivot.y, pivot.z); top.rotation.z = -tilt; top.position.add(V(-pivot.x, -pivot.y, -pivot.z).applyAxisAngle(V(0, 0, 1), -tilt)); }
    else top.rotation.z = 0;
    debris.forEach(d => { const p = debrisAt(d, t); d.m.visible = !!p && broken && p.y > -8; if (d.m.visible) { d.m.position.copy(p); const dt = t - tBreak; d.m.rotation.set(d.spin.x * dt, d.spin.y * dt, d.spin.z * dt); } });
    winIM.visible = winIM.visible && !broken;
    // Qaitbay (S17)
    citadel.visible = inS(t, 17);
    { const ko = prog(t, T0(17) + 0.3, 1.8, ease.out), kk = prog(t, T0(17) + 1.6, 2.0, ease.out);
      outer.scale.set(1, Math.max(0.01, ko), 1); keep.scale.set(1, Math.max(0.01, kk), 1); keep.visible = kk > 0.01; }
    if (inS(t, 17)) { clipTop.constant = lerp(40, 6, prog(t, T0(17) + 0.2, 2.0, ease.inOut)); stump.visible = t < T0(17) + 1.2; }

    // crowds and porters
    isleCrowd.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(17); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const run = inS(t, 15) ? 6 : 1.2; p.position.x = x0 + Math.sin(t * 0.6 * run + n) * 3; p.position.y = 2 + Math.abs(Math.sin(t * 8 + n)) * 0.12; });
    fuel.visible = t >= T0(9) && t < T0(17);
    porters.forEach((p, n) => { const ph = (t * 0.3 + n / 6) % 1, k = ph < 0.5 ? ph * 2 : 2 - ph * 2; p.visible = t >= T0(9) && t < T0(16); p.position.set(lerp(9, 1.5, k) + n * 0.6 - 1.5, PY + Math.abs(Math.sin(t * 7 + n)) * 0.12, lerp(24, 16.6, k)); p.rotation.y = ph < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5; });

    // underwater life
    if (uw.visible) {
      divers.forEach(({ g, ph, c }, n) => { g.position.set(c[0] + Math.sin(t * 0.5 + ph) * 3, c[1] + Math.sin(t * 0.9 + ph) * 0.5, c[2] + Math.cos(t * 0.4 + ph) * 2); g.rotation.y = Math.sin(t * 0.3 + ph) * 0.6 + n; g.children.forEach(o => { if (o.userData.fin) o.rotation.x = Math.sin(t * 6 + ph) * 0.5 * o.userData.fin; }); });
      fish.forEach((f, n) => { const a = t * (0.5 + (n % 5) * 0.08) + n * 0.4; f.position.set(Math.cos(a) * (10 + (n % 7)), 3 + (n % 6) * 0.9 + Math.sin(t * 2 + n) * 0.4, Math.sin(a) * (10 + (n % 7)) - 4); f.rotation.y = -a - Math.PI / 2; });
      shafts.forEach((s, n) => (s.material.opacity = 0.08 + 0.07 * Math.sin(t * 1.3 + n)));
    }

    // Gus: twig run (S12), final landing (S20)
    gus.visible = false; twig.visible = false;
    if (inS(t, 12)) {
      const k = prog(t, T0(12), 2.15, ease.inOut), p = gusCurve.getPointAt(k), tg = gusCurve.getTangentAt(Math.min(0.999, k));
      gus.visible = true; gus.position.copy(p); gus.rotation.y = k < 0.98 ? Math.atan2(-tg.z, tg.x) : Math.sin(t * 3) * 0.3; gus.userData.flap(t, true);
      twig.visible = true;
      if (t < tTwig) { twig.position.copy(p).add(V(Math.cos(gus.rotation.y) * 1.4, 1.75, -Math.sin(gus.rotation.y) * 1.4)); twig.rotation.y = gus.rotation.y + Math.PI / 2; }
      else { const f = prog(t, tTwig, 0.4, ease.in); twig.position.set(lerp(p.x, 0, f), lerp(p.y + 1.7, Y2c + 1.5, f), lerp(p.z, 0, f)); twig.rotation.z = f * 3; twig.visible = f < 0.99; }
    }
    if (t >= T0(20) - 0.2) {
      const k = prog(t, T0(20) - 0.2, 1.5, ease.out), gp = V(4.1, Y3, 4.1);
      gus.visible = true; gus.position.set(gp.x + lerp(16, 0, k), gp.y + lerp(9, 0, k), gp.z + lerp(12, 0, k)); gus.rotation.y = -2.4 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    }

    // world bubbles
    { const c = hookShip.userData.crew[1].getWorldPosition(V(0, 0, 0)); }
    const fc = farShip.userData.crew[0].getWorldPosition(V(0, 0, 0)); bubWhere.position.set(fc.x, fc.y + 2.6, fc.z); pop(bubWhere, t, T0(2) + 0.1, T0(3));
    const s1c = dShip1.userData.ship.userData.crew[2].getWorldPosition(V(0, 0, 0)); bubNothing.position.set(s1c.x, s1c.y + 8, s1c.z + 6); pop(bubNothing, t, T0(3) + 2.6, T0(5));
    const s2c = dShip2.userData.ship.userData.crew[2].getWorldPosition(V(0, 0, 0)); bubThere.position.set(s2c.x, s2c.y + 8, s2c.z + 6); pop(bubThere, t, T0(5) + 3.2, T0(6));
    const kp = keeper.getWorldPosition(V(0, 0, 0)); bubThanks.position.set(kp.x + 0.3, kp.y + 2.4, kp.z); pop(bubThanks, t, tTwig + 0.45, T0(13) + 0.9);
    bubNext.position.set(4.6, Y3 + 2.3, 4.4); pop(bubNext, t, T0(20) + 1.1, 1e9);

    // HUD
    const tHook = Math.min(tHitShip + 0.3, T0(1) - 0.1);
    showHud(lblWhen, t, 0.25, T0(1)); showHud(lblReef, t, tHook, T0(1));
    showHud(lblPlanA, t, T0(1) + 0.4, T0(2));
    showHud(lbl5, t, at(/^5|five/i, T0(3)) ?? T0(3) + 3, T0(4));
    showHud(lbl100, t, (at(/^100|hundred/i, T0(5)) ?? T0(5) + 1) - 0.1, T0(6)); showHud(lbl35, t, (at(/^35|thirty/i, T0(5)) ?? T0(5) + 3) - 0.1, T0(6));
    showHud(lblIsle, t, at(/pharos/i, T0(6)) ?? T0(6) + 3, T0(7)); showHud(lblMouth, t, (at(/mouth/i, T0(6)) ?? T0(6) + 1.5) - 0.2, T0(7));
    showHud(lbl3, t, tierDrop[2] + 0.2, T0(9)); showHud(lblNarrow, t, tierDrop[2] + 0.9, T0(9));
    const tSq = at(/^square/i, T0(9)) ?? T0(9) + 0.3, tOct = at(/^eight/i, T0(9)) ?? T0(9) + 2.4, tRound = at(/^round/i, T0(9)) ?? T0(9) + 3.6;
    showHud(lblSq, t, tSq, tOct); showHud(lblOct, t, tOct, tRound); showHud(lblRound, t, tRound, T0(10)); showHud(lbl30, t, (at(/^30|thirty/i, T0(9)) ?? T0(9) + 1) - 0.1, tRound);
    showHud(lblFire, t, T0(10) + 1.4, T0(11)); showHud(lblFuel, t, (at(/fuel/i, T0(10)) ?? T0(10) + 2) - 0.1, T0(11));
    showHud(lblRamp, t, (at(/ramp/i, T0(11)) ?? T0(11) + 1) - 0.1, T0(12)); showHud(lblAcc, t, T0(11) + 0.2, T0(12));
    showHud(lblMirror, t, (at(/mirror/i, T0(14)) ?? T0(14) + 2) - 0.1, T0(15)); showHud(lblUnsure, t, (at(/sure/i, T0(14)) ?? T0(14) + 4) - 0.2, T0(15));
    showHud(lblQuake, t, quakes[0], T0(16)); lblQuake.userData.set(`QUAKES: ${quakes.filter(q => q <= t).length}`);
    showHud(lbl1600, t, (at(/^1$|sixteen/i, T0(15)) ?? T0(15) + 1.5) - 0.1, T0(16));
    showHud(lbl14, t, T0(16) + 0.3, T0(17)); showHud(lblSink, t, tBreak + 0.8, T0(17));
    showHud(lblQait, t, (at(/qait/i, T0(17)) ?? T0(17) + 2) - 0.2, T0(18)); showHud(lbl1477, t, (at(/^1477|fourteen/i, T0(17)) ?? T0(17) + 0.3) - 0.05, T0(18));
    showHud(lbl1994, t, (at(/^1994|nineteen/i, T0(18)) ?? T0(18) + 0.4) - 0.05, T0(19)); showHud(lblBlocks, t, (at(/thousands/i, T0(18)) ?? T0(18) + 2) - 0.1, T0(19));
    showHud(title, t, T0(19) + 0.6, T0(20)); showHud(sub, t, T0(19) + 1.2, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.16, drift: 0.35 }));
  // A · S0: low fast skim over the swell behind a merchant ship that hits a hidden reef
  dir.follow(0, (t, u) => { const sp = hookW.position, a = lerp(-0.45, -2.85, u), r = lerp(16, 25, u), h = lerp(2.2, 7.5, u) + Math.sin(t * 1.6) * 0.3;
    return { pos: [sp.x + Math.sin(a) * r, h, sp.z + Math.cos(a) * r], look: [sp.x, lerp(5, 4, u), sp.z + lerp(0, 6, u)] }; });
  // B · S1: orbit the beach bonfire
  dir.add({ t0: T0(1), orbit: { center: [BF.x, BF.y, BF.z], radius: 15, radius2: 10, height: 3.5, height2: 6, a0: 2.4, a1: 3.7, lookY: 2.2 }, push: 0, drift: 0 });
  // C · S2: from a ship far out: where is it?
  dir.add({ t0: T0(2), from: { pos: [BF.x + 21, 7.2, -323], look: [BF.x + 16, 3, BF.z] }, to: { pos: [BF.x + 22.5, 6.6, -317], look: [BF.x + 10, 2.4, BF.z] }, push: 0, drift: 0 });
  // D · S3–S4: curvature diagram, fire → ship, then back to the fire for "easy fix"
  dir.follow(T0(3), (t, u) => {
    const f = P(aF, 6), sh = P(a1, 10);
    if (t < T0(4)) { const k = ease.cruise(clamp((t - T0(3)) / D(3))); const c = f.clone().lerp(sh, k); return { pos: [c.x - 35 + 45 * k, c.y + 16 + 44 * k, 55 + 175 * k], look: [c.x + 10, c.y - 4, 0] }; }
    const k = clamp((t - T0(4)) / (T0(5) - T0(4))); return { pos: [lerp(sh.x + 10, f.x + 30, k), lerp(sh.y + 60, f.y + 30, k), lerp(230, 90, k)], look: [lerp(sh.x, f.x, k), lerp(sh.y, f.y + 10, k), 0] };
  });
  // E · S5: the pillar rises; sweep along the new sightline to the far ship
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u), f = P(aF, 40), sh = P(a2, 10); const c = f.clone().lerp(sh, ease.inOut(clamp((t - T0(5) - 1.2) / (D(5) - 1.2))));
    return { pos: [c.x - 40 + 30 * k, c.y + 24, lerp(95, 220, k)], look: [c.x, c.y - 5, 0] }; });
  // F · S6: low aerial over the city roofs to the island tip
  dir.add({ t0: T0(6), from: { pos: [300, 48, 420], look: [120, 10, 200] }, to: { pos: [95, 40, 150], look: [0, 8, 0] }, push: 0, drift: 0.2 });
  // G · S7–S8: close on the footprint, tiers drop in, pull back
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, 0.2, k), r = lerp(52, 175, ease.inOut(clamp((t - T0(8)) / D(8)))) ;
    return { pos: [Math.sin(a) * r, lerp(14, 85, k), Math.cos(a) * r], look: [0, lerp(6, 52, k), 0] }; });
  // H · S9: climb the tower past the three tiers
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(-0.4, 0.9, k), r = lerp(46, 30, k), y = lerp(14, Y3 + 8, k);
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, y - 6, 0] }; });
  // I · S10: fuel at the base, tilt up to the fire
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(clamp(u * 1.15)); return { pos: [lerp(30, 24, u), lerp(8, 10, u), lerp(52, 44, u)], look: [lerp(8, 0, k), lerp(6, Y2c + 2, k), lerp(22, 0, k)] }; });
  // J · S11: x-ray orbit, donkeys on the ramp
  dir.add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 60, radius2: 46, height: 18, height2: 46, a0: 0.0, a1: 1.7, lookY: 30 }, push: 0, drift: 0 });
  // K · S12: follow Gus up the tower
  dir.follow(T0(12), (t, u) => { const k = prog(t, T0(12), 2.15, ease.inOut), p = gusCurve.getPointAt(k);
    const rad = V(p.x, 0, p.z); const rl = rad.length(); if (rl > 0.01) rad.multiplyScalar(1 / rl); else rad.set(0.7, 0, 0.7);
    const chase = V(p.x + rad.x * 11 + rad.z * 4, p.y + 2.2, p.z + rad.z * 11 - rad.x * 4), fin = V(15, Y3 + 6, 15), w = ease.inOut(clamp((k - 0.55) / 0.45));
    const pos = chase.lerp(fin, w), look = p.clone().lerp(V(2, Y2c + 3, 1), w * 0.6);
    return { pos: pos.toArray(), look: look.toArray() }; });
  // L · S13–S14: orbit the top, mirror glints out to sea
  dir.add({ t0: T0(13), orbit: { center: [0, Y2c, 0], radius: 26, radius2: 34, height: 9, height2: 4, a0: 0.4, a1: 2.1, lookY: 2 }, push: 0, drift: 0 });
  // M · S15–S16: low among the crowd while the quakes hit, then pull back to watch the top fall
  dir.follow(T0(15), (t, u) => { const s = (inS(t, 15) ? shakeAt(t) : 0) * 0.35;
    if (t < T0(16)) { const k = ease.cruise(clamp((t - T0(15)) / D(15))); return { pos: [lerp(30, 44, k) + s, lerp(6, 9, k) + s * 0.5, lerp(46, 40, k)], look: [0, lerp(30, 45, k), 0] }; }
    const k = ease.cruise(clamp((t - T0(16)) / D(16))); return { pos: [lerp(90, 150, k), lerp(12, 22, k), lerp(110, 95, k)], look: [lerp(15, 45, k), lerp(52, 20, k), lerp(0, 5, k)] }; });
  // N · S17: Qaitbay rises on the same spot
  dir.add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 100, radius2: 66, height: 40, height2: 20, a0: 1.2, a1: -0.5, lookY: 12 }, push: 0, drift: 0 });
  // O · S18: underwater glide over the blocks
  dir.add({ t0: T0(18), from: { pos: [UW.x - 26, UW.y + 6, UW.z + 18], look: [UW.x - 4, UW.y + 1.5, UW.z + 2] }, to: { pos: [UW.x + 6, UW.y + 5, UW.z + 12], look: [UW.x + 14, UW.y + 2, UW.z - 6] }, push: 0, drift: 0.3 });
  // P · S19: golden-hour hero from the sea
  dir.follow(T0(19), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(150, 62, k), lerp(5, 46, k), lerp(-175, -66, k)], look: [0, lerp(42, 74, k), 0] }; });
  // Q · S20: Gus lands beside the fire
  dir.add({ t0: T0(20), orbit: { center: [4.1, Y3, 4.1], radius: 11, radius2: 6.5, height: 4, height2: 2.2, a0: 0.1, a1: 1.7, lookY: 1.1 }, push: 0, drift: 0 });

  // HUD placement + caption-band guard for bubbles (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fx, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, want = frac * 2 * half * o.userData.k;
      o.scale.set(want * bs.x / bs.y, want, 1);
    }
    BUBS.forEach(b => { if (b.visible) bandGuard(camera, b); });
    return i;
  };

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(4), T0(7), T0(13), at(/^5|five/i, T0(3)), at(/^100|hundred/i, T0(5)), at(/^35/, T0(5)), at(/^30/, T0(9)), tTwig + 0.4,
    at(/^1$|sixteen/i, T0(15)), at(/^18/, T0(15)), tBreak, at(/^1477|fourteen/i, T0(17)), at(/^1994|nineteen/i, T0(18)), T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.25, T0(1) + 0.4, T0(2) + 0.1, T0(6) + 1.2, tierDrop[2] + 0.2, T0(10) + 1.4, T0(11) + 0.2, tTwig + 0.55, T0(19) + 0.6, T0(20) + 1.1].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tHitShip, type: 'thud' }, ...tierDrop.map(t => ({ t: t + 0.45, type: 'thud' })), { t: tTwig + 0.4, type: 'ding' }, { t: tBreak, type: 'thud' }, { t: tBreak + 2.2, type: 'thud' }, { t: T0(5) + 1.9, type: 'ding' }, { t: T0(14) + 1.2, type: 'ding' });
  quakes.filter((q, i) => i % 3 === 0).forEach(q => sfx.push({ t: q, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`pharos: ${debris.length} debris, ${quakes.length} quakes, end ${END.toFixed(1)} s`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

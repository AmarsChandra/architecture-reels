// Ksar Ouled Soltane — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. A rocky hill at the origin (top at y = HY) carries the ksar:
// courtyard A (old, west) and courtyard B (new, east), each ringed by stacked barrel-vaulted cells (ghorfas)
// whose doors face the courtyard. Single gate in the middle of A's south row. Village + road at the hill foot.
// Detached sets: the naive camp (tent, pit, barley field, herds) at x ≈ -420, the vault-building site at x ≈ 320.
import { withFollow, hudPlace, aimAt, along, soldier, instBoxes, sandTexture, plasterTexture, rubbleTexture, rockTexture, barleyTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  const LAST = S.length - 1, TITLE = S.length - 2;

  // ---------------- key word times ----------------
  const wHarvest = wAt(/harvest/i, 0, 1.0), wMonths = wAt(/months/i, 0, 2.0), wHerds = wAt(/herds/i, 0, 4.0);
  const wBury = wAt(/bury/i, 1, 1.4), wPit = wAt(/pit/i, 1, 2.2), wTent = wAt(/tent/i, 1, 2.8);
  const wLeave = wAt(/leave/i, 2, 1.2), wRaiders = wAt(/raiders/i, 2, 2.0), wRats = wAt(/rats/i, 2, 2.5), wDig = wAt(/digging/i, 2, 3.0);
  const wHill = wAt(/hilltop/i, 3, 1.0), wKm = wAt(/twenty|20/i, 3, 1.8), wTat = wAt(/tataouine|tah/i, 3, 3.0), wUp = wAt(/build/i, 3, 3.8);
  const wTimber = wAt(/timber/i, 4, 1.6), wBeams = wAt(/beams/i, 4, 2.8);
  const wTwist = wAt(/twist/i, 5, 0.5), wRaise = wAt(/raise/i, 5, 1.2), wTwoM = wAt(/two/i, 5, 2.2, 1), wSacks = wAt(/sand|sacks/i, 5, 4.0);
  const wMat = wAt(/mat/i, 6, 0.4), wClay = wAt(/clay/i, 6, 1.6), wDry = wAt(/dry/i, 6, 2.6);
  const wPull = wAt(/pull/i, 7, 0.2), wVault = wAt(/vault/i, 7, 2.0);
  const wGhorfa = wAt(/ghorfa|gor/i, 8, 1.0), wLong = wAt(/long/i, 8, 2.6), wHigh = wAt(/high/i, 8, 3.8);
  const wThick = wAt(/thick/i, 9, 0.3), wCool = wAt(/cool/i, 9, 2.0), wSummer = wAt(/summer/i, 9, 3.4);
  const wFeed = wAt(/feed/i, 10, 1.0), wStack = wAt(/stack/i, 10, 2.2), wFour = wAt(/four/i, 10, 3.6);
  const wFun = wAt(/fun/i, 11, 0.5), wSteps = wAt(/steps/i, 11, 1.6), wDoors = wAt(/doors/i, 11, 2.8), wBeamE = wAt(/beam/i, 11, 3.6), wFoot = wAt(/footholds/i, 11, 4.6);
  const wWrap = wAt(/wrap/i, 12, 0.2), wBlank = wAt(/blank/i, 12, 2.0), wFort = wAt(/fortress/i, 12, 4.2);
  const wGate = wAt(/gate/i, 13, 1.0), wFamily = wAt(/family/i, 13, 1.8), wOwn = wAt(/own/i, 13, 2.4);
  const wDuty = wAt(/duty/i, 14, 0.8), wDust = wAt(/dust/i, 14, 1.8), wYell = wAt(/raiders/i, 14, 2.8), wBeetle = wAt(/beetle/i, 14, 4.4), wBall = wAt(/ball/i, 14, 5.2);
  const wOldest = wAt(/oldest/i, 15, 0.4), w15 = wAt(/fifteenth/i, 15, 2.2);
  const wFinale = wAt(/finale/i, 16, 0.5), wSecond = wAt(/second/i, 16, 1.4), w19 = wAt(/nineteenth/i, 16, 2.8), w400 = wAt(/four|400/i, 16, 4.6);

  // ---------------- materials ----------------
  const sandTex = sandTexture(); sandTex.repeat.set(1 / 5, 1 / 5);
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xffffff, roughness: 1 });
  const rockBase = rockTexture();
  const rockMat = (rx, ry, tint = 0xffffff) => { const t = rockBase.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 1, flatShading: true }); };
  const plTex = plasterTexture(); plTex.repeat.set(0.4, 0.4);
  const plasterMat = new THREE.MeshStandardMaterial({ map: plTex, color: 0xffffff, roughness: 0.95 });
  const plasterMat2 = new THREE.MeshStandardMaterial({ map: plTex, color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide });
  const rubTex = rubbleTexture(); rubTex.repeat.set(1.5, 0.6);
  const rubbleMat = new THREE.MeshStandardMaterial({ map: rubTex, color: 0xffffff, roughness: 1 });
  const dark = kit.mat(0x2a1f18, { roughness: 0.7 });
  const wood = kit.mat(0x7a5634), woodDark = kit.mat(0x5a3d26), palmWood = kit.mat(0x9a7448);
  const sackMat = kit.mat(0xcdb48a, { roughness: 1 });
  const grainMat = kit.mat(0xe2bf5c, { roughness: 1 });
  const barleyTex = barleyTexture(); barleyTex.repeat.set(10, 10);
  const barleyMat = new THREE.MeshStandardMaterial({ map: barleyTex, color: 0x8a6a40, roughness: 1 });

  // ---------------- ground, dunes, mesas ----------------
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), sandMat); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); }
  const rocksL = [], rr = rng(3);
  for (let k = 0; k < 2600; k++) { const a = rr() * 6.283, r = 20 + Math.sqrt(rr()) * 520; const x = Math.cos(a) * r - 50, z = Math.sin(a) * r; if (Math.hypot(x, z) < 78) continue; const s = 0.2 + rr() * rr() * 1.6; rocksL.push({ p: [x, s * 0.3, z], s: [s * 1.3, s * 0.8, s], ry: rr() * 6, rx: rr() * 0.4, c: [0x8a5e3a, 0x5e4030, 0xd0a878][k % 3] }); }
  instBoxes(scene, kit.mat(0xffffff, { unique: true, flatShading: true }), rocksL);
  // distant mesas (flat-topped hills) ring, so no empty horizon anywhere
  { const rm = rng(17);
    for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283 + rm() * 0.08, r = 650 + rm() * 300, h = 30 + rm() * 60, rad = 40 + rm() * 70;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.75, rad, h, 9), rockMat(4, 1)); m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); m.rotation.y = rm() * 3; scene.add(m); } }
  // low dunes
  { const dl = [], rd = rng(29); for (let k = 0; k < 160; k++) { const a = rd() * 6.283, r = 120 + rd() * 480; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x + 420, z) < 70 || Math.hypot(x - 320, z) < 40) continue; dl.push([x, z, 8 + rd() * 22, 1.5 + rd() * 4]); }
    const dg = new THREE.SphereGeometry(1, 14, 8, 0, 6.283, 0, Math.PI / 2), dm = kit.mat(0xe2bd85, { unique: true, roughness: 1 });
    const im = new THREE.InstancedMesh(dg, dm, dl.length), o = new THREE.Object3D();
    dl.forEach(([x, z, s, h], i) => { o.position.set(x, 0, z); o.scale.set(s, h, s * 0.6); o.rotation.y = i; o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.receiveShadow = true; scene.add(im); }

  // ---------------- the hill ----------------
  const HY = 14;
  const hillG = new THREE.Group(); scene.add(hillG);
  { const g = new THREE.CylinderGeometry(42, 78, HY, 26, 3); const p = g.attributes.position, rh = rng(41);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < HY / 2 - 0.1 && y > -HY / 2 + 0.1) { const f = 1 + (rh() - 0.5) * 0.08; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, rockMat(10, 2)); m.position.y = HY / 2; m.castShadow = m.receiveShadow = true; hillG.add(m);
    const top = new THREE.Mesh(new THREE.CircleGeometry(42.2, 40), sandMat); top.rotation.x = -Math.PI / 2; top.position.y = HY + 0.02; top.receiveShadow = true; hillG.add(top);
    const bl = [], rb = rng(43);
    for (let k = 0; k < 500; k++) { const a = rb() * 6.283, f = rb(); const r = lerp(43, 77, f), y = HY * (1 - f); const s = 0.4 + rb() * 1.8; bl.push({ p: [Math.cos(a) * r, y - s * 0.3, Math.sin(a) * r], s: [s * 1.4, s, s * 1.2], ry: rb() * 6, rz: rb() * 0.5, c: [0x8a5e3a, 0x5e4030, 0xc89e70][k % 3] }); }
    for (let k = 0; k < 260; k++) { const a = rb() * 6.283, r = 30 + rb() * 11; const s = 0.2 + rb() * 0.7; bl.push({ p: [Math.cos(a) * r, HY + s * 0.3, Math.sin(a) * r], s: [s * 1.3, s * 0.8, s], ry: rb() * 6, c: [0x8a5e3a, 0x5e4030, 0xc89e70][k % 3] }); }
    instBoxes(hillG, kit.mat(0xffffff, { unique: true, flatShading: true }), bl);
    // zig-zag path up the south slope to the gate
    const pts = [[-4, 0.1, 96], [18, 3, 74], [-10, 7, 60], [10, 11, 48], [-6, HY, 38]];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.3, 2.6), kit.mat(0xd8b886)); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.2, (a[2] + b[2]) / 2); m.rotation.order = 'YZX'; m.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); m.rotation.z = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])); m.receiveShadow = true; hillG.add(m); }
  }

  // ---------------- village + road at the hill foot (context) ----------------
  const villageG = new THREE.Group(); scene.add(villageG);
  { const hl = [], rv = rng(51);
    for (let k = 0; k < 70; k++) { const a = 0.9 + rv() * 1.6, r = 100 + rv() * 60; const x = Math.cos(a) * r, z = Math.sin(a) * r; const w = 6 + rv() * 6, h = 3 + rv() * 3.5, d = 6 + rv() * 5; hl.push({ p: [x, h / 2, z], s: [w, h, d], ry: Math.round(rv() * 4) * Math.PI / 2 + 0.2, c: [0xf3ead8, 0xe9dcc2, 0xf6f0e4, 0xdfd0b4][k % 4] }); }
    instBoxes(villageG, kit.mat(0xffffff, { unique: true }), hl);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(1400, 8), kit.mat(0x6d6760)); road.rotation.x = -Math.PI / 2; road.rotation.z = -0.35; road.position.set(0, 0.05, 120); road.receiveShadow = true; villageG.add(road);
    for (let k = 0; k < 14; k++) { const t = new THREE.Group(); kit.tree(t, [0, 0, 0], 1.3); t.position.set(-60 + k * 11 + rv() * 4, 0, 108 + rv() * 30); villageG.add(t); }
  }
  const cars = [0, 1, 2].map(k => kit.car(scene, [0, 0, 0], [0xf2c14e, 0x4f8fd6, 0xffffff][k], 0));

  // ---------------- cell (ghorfa) dimensions ----------------
  const CW = 2.6, CD = 5, HB = 1.0, VR = 1.3, MH = HB + VR;     // width along facade, depth, wall height, vault radius, storey height
  const vaultGeo = (() => { const g = new THREE.CylinderGeometry(VR, VR, CD, 12, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); return g; })();   // axis along local x, dome up
  // Instanced parts with per-instance animation: M = T(base) * Ry * S(k) * Moff
  function animInst(geo, material, cast = true) {
    const list = []; const api = { list, mesh: null };
    api.add = (base, ry, off, size, owner) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...off), new THREE.Quaternion(), new THREE.Vector3(...size)); list.push({ base: new THREE.Vector3(...base), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), off: m, owner }); };
    api.build = () => { api.mesh = new THREE.InstancedMesh(geo, material, Math.max(1, list.length)); api.mesh.castShadow = cast; api.mesh.receiveShadow = true; api.mesh.frustumCulled = false; scene.add(api.mesh); api.update(() => 1); };
    const Mb = new THREE.Matrix4(), M = new THREE.Matrix4(), sv = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    api.update = fn => { list.forEach((e, i) => { const k = fn(e.owner, e); if (k <= 0.001) { api.mesh.setMatrixAt(i, zero); return; } const kk = typeof k === 'number' ? [k, k, k] : k; Mb.compose(e.base, e.q, sv.set(...kk)); M.multiplyMatrices(Mb, e.off); api.mesh.setMatrixAt(i, M); }); api.mesh.instanceMatrix.needsUpdate = true; };
    return api;
  }
  const iBox = animInst(new THREE.BoxGeometry(1, 1, 1), plasterMat);
  const iVault = animInst(vaultGeo, plasterMat);
  const iDoor = animInst(new THREE.BoxGeometry(1, 1, 1), dark, false);
  const iPalm = animInst(new THREE.BoxGeometry(1, 1, 1), palmWood, false);
  const iBeam = animInst(new THREE.BoxGeometry(1, 1, 1), woodDark);
  const iStep = animInst(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xd6b486, { roughness: 0.95 }));
  const iTag = animInst(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true, emissive: 0x333333 }), false);

  const cells = [], columns = [], steps = [], beams = [], tags = [];
  const RINGS = { A: { c: [-12, 0], hx: 10, hz: 8 }, B: { c: [18.5, 2], hx: 8.5, hz: 9 } };
  let GATE = null;
  for (const [name, R] of Object.entries(RINGS)) {
    const [cx, cz] = R.c, rs = rng(name === 'A' ? 61 : 67);
    const sides = [];
    const nx = Math.floor((2 * R.hx + 2 * CD) / CW), nz = Math.floor((2 * R.hz) / CW);
    for (let i = 0; i < nx; i++) { const x = cx - (nx - 1) * CW / 2 + i * CW; sides.push({ x, z: cz - R.hz - CD / 2, f: [0, 1], side: 'N', i, n: nx }); sides.push({ x, z: cz + R.hz + CD / 2, f: [0, -1], side: 'S', i, n: nx }); }
    for (let i = 0; i < nz; i++) { const z = cz - (nz - 1) * CW / 2 + i * CW; sides.push({ x: cx - R.hx - CD / 2, z, f: [1, 0], side: 'W', i, n: nz }); sides.push({ x: cx + R.hx + CD / 2, z, f: [-1, 0], side: 'E', i, n: nz }); }
    for (const col of sides) {
      const ry = Math.atan2(-col.f[1], col.f[0]);
      const corner = (col.side === 'N' || col.side === 'S') && (col.i < 2 || col.i > col.n - 3);
      let ns = rs() < 0.6 ? 4 : 3; if (corner && rs() < 0.5) ns = 3; if (name === 'B' && rs() < 0.25) ns = 2;
      const isGate = name === 'A' && col.side === 'S' && col.i === Math.floor(col.n / 2);
      if (isGate) { ns = 3; GATE = { x: col.x, z: col.z, ry }; }
      const ang = Math.atan2(col.z - cz, col.x - cx);
      const C = { ring: name, ang, ns, x: col.x, z: col.z, ry, f: col.f, side: col.side, i: col.i, isGate };
      columns.push(C);
      for (let s = 0; s < ns; s++) {
        const cell = { ring: name, ang, s, col: C, x: col.x, z: col.z, y: HY + s * MH, ry, rnd: rs() };
        cells.push(cell);
        const base = [col.x, HY + s * MH, col.z];
        if (!(isGate && s === 0)) {
          iBox.add(base, ry, [0, HB / 2, 0], [CD, HB, CW], cell);
          iVault.add(base, ry, [0, HB, 0], [1, 1, 1], cell);
          // door on the courtyard end (local +x)
          const palm = cell.rnd < 0.45;
          (palm ? iPalm : iDoor).add(base, ry, [CD / 2 + 0.02, 0.15 + 0.5, 0], [0.08, 1.0, 0.75], cell);
          if (cell.rnd > 0.3 && cell.rnd < 0.75) tags.push(cell), iTag.add(base, ry, [CD / 2 + 0.06, 1.42, 0], [0.06, 0.2, 0.5], cell);
          // beam ends sticking out of the facade
          if (s > 0 || rs() < 0.4) { const nb = rs() < 0.5 ? 2 : 1; for (let b = 0; b < nb; b++) { const zz = (b === 0 ? -0.85 : 0.85) * (rs() < 0.5 ? 1 : -1); const bm = { cell, k: rs() }; beams.push(bm); iBeam.add(base, ry, [CD / 2 + 0.3, MH - 0.35 + (rs() - 0.5) * 0.2, zz], [0.75, 0.16, 0.16], bm); } }
        }
      }
    }
    // gate passage (A south, storey 0): two side walls + roof slab, open doors
    if (name === 'A' && GATE) {
      const g = new THREE.Group(); g.position.set(GATE.x, HY, GATE.z); g.rotation.y = GATE.ry; scene.add(g);
      for (const s of [-1, 1]) kit.box(g, [CD, MH, 0.45], 0, [0, 0, s * (CW / 2 - 0.22)], { material: plasterMat });
      kit.box(g, [CD, 0.35, CW], 0, [0, MH - 0.35, 0], { material: plasterMat });
      const leaves = [];
      for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(CD / 2 - 0.3, 0, s * (CW / 2 - 0.45)); g.add(piv); kit.box(piv, [0.12, 1.85, 0.85], 0, [0, 0, -s * 0.42], { material: palmWood }); piv.rotation.y = s * 1.3; leaves.push(piv); }
      // stone ledge over the outer (south) end, where Gus stands guard
      kit.box(g, [0.6, 0.18, 1.9], 0, [-CD / 2 - 0.25, MH - 0.2, 0], { material: woodDark });
      GATE.group = g; GATE.leaves = leaves;
    }
    // staircases along the courtyard facades: solid stepped ramps rising sideways along the wall
    const stairCols = columns.filter(c => c.ring === name && ((c.side === 'N' && (c.i % 4 === 1)) || (c.side === 'W' && c.i === 1) || (c.side === 'E' && c.i === 2) || (c.side === 'S' && c.i % 5 === 2 && !c.isGate)));
    for (const c of stairCols) {
      const up = Math.min(c.ns - 1, 2) * MH + 0.05, n = Math.max(4, Math.round(up / 0.32)), run = 0.42;
      for (let k = 0; k < n; k++) { const h = (k + 1) * (up / n); const st = { col: c, k, n }; steps.push(st); iStep.add([c.x, HY, c.z], c.ry, [CD / 2 + 0.5, h / 2, -CW / 2 + 0.3 - (n - 1 - k) * run * 0 + (k - n) * run * 0.0 + (k - n / 2) * run], [0.95, h, run], st); }
    }
  }
  [iBox, iVault, iDoor, iPalm, iBeam, iStep, iTag].forEach(a => a.build());
  { const tc = new THREE.Color(), cols = [0xe84a3a, 0x3aa0e8, 0xf2c14e, 0x5ac46a, 0xb06ae0, 0xff8a3d]; iTag.list.forEach((e, i) => iTag.mesh.setColorAt(i, tc.set(cols[i % cols.length]))); iTag.mesh.instanceColor.needsUpdate = true; }
  { const tc = new THREE.Color(); [iBox, iVault].forEach(a => { a.list.forEach((e, i) => { const v = e.owner.rnd; a.mesh.setColorAt(i, tc.setRGB(0.92 + v * 0.1, 0.86 + v * 0.1, 0.8 + v * 0.1)); }); a.mesh.instanceColor.needsUpdate = true; }); }
  const ksarMeshes = [iBox.mesh, iVault.mesh, GATE.group.children[0], GATE.group.children[1]];
  // courtyard floors
  for (const R of Object.values(RINGS)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * R.hx + 0.4, 2 * R.hz + 0.4), kit.mat(0xd9bb8a)); m.rotation.x = -Math.PI / 2; m.position.set(R.c[0], HY + 0.05, R.c[1]); m.receiveShadow = true; scene.add(m); }
  // passage between the courtyards
  kit.box(scene, [3, 0.3, 3], 0, [4.2, HY, 1], { material: kit.mat(0xd9bb8a) });

  // ---------------- people ----------------
  const ROBE = [0xf2ead8, 0x8a5a3a, 0x4a6a8a, 0xb8463a, 0x6c7a44, 0xc9a25a, 0x5a4a6a, 0xe0d2b0];
  const villager = (parent, p, n, opts = {}) => {
    const w = soldier(kit, parent, p, ROBE[n % ROBE.length], n * 0.9, { hat: false, pants: ROBE[(n + 3) % ROBE.length], skin: 0xb8865a, ...opts });
    const ud = w.userData;
    if (n % 3 !== 2) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, 6.283, 0, 1.7), kit.mat(n % 2 ? 0xf4f0e6 : 0xb04030)); c.position.y = 1.55; ud.body.add(c); }
    return w;
  };
  const addSack = (person) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), sackMat); s.scale.set(1.4, 0.8, 0.9); s.position.set(-0.05, 1.75, 0); s.castShadow = true; person.userData.body.add(s); return s; };
  const resetPose = ud => { ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.legs.forEach(l => l.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0); ud.body.position.y = 0; };
  // animals
  const goat = (parent, c = 0x5a4636) => { const g = new THREE.Group(); parent.add(g); kit.box(g, [1.0, 0.5, 0.42], c, [0, 0.45, 0]); kit.box(g, [0.34, 0.34, 0.26], c, [0.6, 0.8, 0]); kit.box(g, [0.08, 0.25, 0.06], 0x2a2a2a, [0.62, 1.0, 0.08]).rotation.z = -0.5; const legs = []; for (const [dx, dz] of [[0.35, 0.14], [-0.35, 0.14], [0.35, -0.14], [-0.35, -0.14]]) { const p = new THREE.Group(); p.position.set(dx, 0.48, dz); g.add(p); kit.box(p, [0.09, 0.48, 0.09], 0x3a2e24, [0, -0.48, 0]); legs.push(p); } g.userData.legs = legs; return g; };
  const camel = (parent, c = 0xc89a62) => { const g = new THREE.Group(); parent.add(g); kit.box(g, [2.0, 0.9, 0.8], c, [0, 1.6, 0]); const hump = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 6, 0, 6.283, 0, Math.PI / 2), kit.mat(c)); hump.position.set(-0.1, 2.5, 0); hump.castShadow = true; g.add(hump); const neck = kit.box(g, [0.35, 1.2, 0.35], c, [1.1, 1.9, 0]); neck.rotation.z = -0.5; kit.box(g, [0.6, 0.35, 0.35], c, [1.55, 2.85, 0]); const legs = []; for (const [dx, dz] of [[0.75, 0.28], [-0.75, 0.28], [0.75, -0.28], [-0.75, -0.28]]) { const p = new THREE.Group(); p.position.set(dx, 1.6, dz); g.add(p); kit.box(p, [0.18, 1.6, 0.18], c, [0, -1.6, 0]); legs.push(p); } g.userData.legs = legs; return g; };
  const walkLegs = (a, t, sp = 8, amp = 0.5) => a.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + i * 1.7 + (i % 2) * Math.PI) * amp));

  // ---------------- naive camp (S0–S2) ----------------
  const NX = -420, NZ = 0;
  const campG = new THREE.Group(); campG.position.set(NX, 0, NZ); scene.add(campG);
  // tent: dark striped wool roof on poles
  { const t = new THREE.Group(); t.position.set(0, 0, 0); campG.add(t);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 5, 3, 1, false), kit.mat(0x6a5040, { flatShading: true })); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI; roof.scale.set(1, 1, 0.8); roof.position.y = 0.95; roof.castShadow = true; t.add(roof);
    for (let k = -2; k <= 2; k += 1) kit.box(t, [0.14, 0.04, 3.2], 0xd8c49a, [k, 1.92, 0]);
  }
  const PIT = new THREE.Vector3(NX + 6, 0, NZ + 4);
  const pitHole = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), dark); pitHole.rotation.x = -Math.PI / 2; pitHole.position.set(PIT.x, 0.06, PIT.z); scene.add(pitHole);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 8, 0, 6.283, 0, Math.PI / 2), kit.mat(0xd2ab72)); mound.scale.y = 0.4; mound.position.copy(PIT); mound.castShadow = true; scene.add(mound);
  const marker = kit.box(scene, [0.1, 1.6, 0.1], 0, [PIT.x + 0.4, 0, PIT.z], { material: wood });
  const pitSacks = [0, 1, 2].map(k => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), sackMat); s.scale.set(1.3, 0.8, 0.9); s.castShadow = true; scene.add(s); return s; });
  const fam = [0, 1, 2, 3].map(k => villager(scene, [PIT.x - 2 + k * 1.3, 0, PIT.z + 2.2 + (k % 2) * 0.6], k + 1));
  const rats = [0, 1, 2, 3, 4].map(k => { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.5, 0.25, 0.26], 0x6a6a6e, [0, 0, 0]); kit.box(g, [0.2, 0.16, 0.18], 0x6a6a6e, [0.32, 0.06, 0]); kit.box(g, [0.5, 0.04, 0.04], 0xc88a7a, [-0.45, 0.1, 0]); g.scale.setScalar(1.6); return g; });
  const riders = [0, 1, 2].map(k => { const g = new THREE.Group(); scene.add(g); const c = camel(g, [0x5a3a26, 0x3e2a1e, 0x6a4630][k]); const r = soldier(kit, g, [-0.1, 2.3, 0], 0x2b2b30, k, { hat: false, pants: 0x2b2b30 }); r.scale.setScalar(0.9); const cl = kit.box(r.userData.body, [0.05, 0.9, 0.7], 0xb03a2e, [-0.25, 0.7, 0]); cl.rotation.z = 0.2; g.userData.c = c; return g; });
  const digDust = []; { const dm = kit.mat(0xe0c08a, { unique: true, transparent: true, opacity: 0.8 }); for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), dm); scene.add(m); digDust.push(m); } }
  // barley field + harvesters (hook)
  const FX0 = NX - 70, FX1 = NX + 30, FZ0 = 30, FZ1 = 150;
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(FX1 - FX0, FZ1 - FZ0), barleyMat); f.rotation.x = -Math.PI / 2; f.position.set((FX0 + FX1) / 2, 0.08, (FZ0 + FZ1) / 2); f.receiveShadow = true; scene.add(f);
    const sl = [], rs = rng(71);
    for (let k = 0; k < 14000; k++) { const z = FZ0 + rs() * (FZ1 - FZ0); const cx = NX - 20 + Math.sin(z * 0.04) * 4; const x = rs() < 0.8 ? cx + (rs() - 0.5) * 14 : FX0 + rs() * (FX1 - FX0); if (Math.abs(x - cx) < 0.6) continue; const h = 0.7 + rs() * 0.6; sl.push({ p: [x, h / 2, z], s: [0.09, h, 0.09], rz: (rs() - 0.5) * 0.35, rx: (rs() - 0.5) * 0.35, c: [0xf6d870, 0x9a6e2a, 0xfff0a0, 0x7a5a24][k % 4] }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), sl, false);
    const sh = []; for (let k = 0; k < 40; k++) { const z = FZ0 + 4 + rs() * 50, x = NX - 20 + (rs() < 0.5 ? -1 : 1) * (3 + rs() * 6); sh.push({ p: [x, 0.5, z], s: [0.5, 1.0, 0.5], rz: (rs() - 0.5) * 0.3, c: 0xe0bc5a }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), sh);
  }
  const harvesters = [0, 1, 2, 3, 4, 5].map(k => { const z = FZ0 + 12 + k * 10, side = k % 2 ? 1 : -1; const w = villager(scene, [NX - 20 + Math.sin(z * 0.04) * 4 + side * 3.2, 0, z], k + 2); w.rotation.y = side > 0 ? Math.PI : 0; const sk = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 4, 10, Math.PI), kit.mat(0xb8bcc2)); sk.position.set(0.2, -0.6, 0); w.userData.arms[0].add(sk); return w; });
  // herd heading west out of the camp
  const HERD = [[NX + 10, 0, 22], [NX - 10, 0, 14], [NX - 40, 0, 6], [NX - 90, 0, -4], [NX - 200, 0, -20]];
  const herd = [];
  { const rh = rng(81); for (let k = 0; k < 46; k++) { const isC = k % 8 === 3; const a = isC ? camel(scene) : goat(scene, [0x5a4636, 0x2e2622, 0xe8dcc8, 0x8a6a4a][k % 4]); herd.push({ a, d: k * (isC ? 2.6 : 1.6) + rh() * 1.2, off: (rh() - 0.5) * 6, isC }); }
    for (let k = 0; k < 3; k++) { const h = villager(scene, [0, 0, 0], k + 5); herd.push({ a: h, d: 10 + k * 22, off: 4.2, herder: true }); } }
  const herdV = 3.2;

  // ---------------- vault-building site (S5–S10) ----------------
  const BX = 320, BZ = 0;
  const siteG = new THREE.Group(); siteG.position.set(BX, 0, BZ); scene.add(siteG);
  { const pad = new THREE.Mesh(new THREE.CircleGeometry(26, 32), sandMat); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.04; pad.receiveShadow = true; siteG.add(pad);
    const pile = []; const rp = rng(91); for (let k = 0; k < 400; k++) { const a = rp() * 6.283, r = 3.2 + rp() * 14, sz = 0.08 + rp() * rp() * 0.4; pile.push({ p: [Math.cos(a) * r, sz * 0.3, Math.sin(a) * r], s: [sz * 1.4, sz * 0.8, sz], ry: rp() * 6, c: [0x8a6040, 0x6a4a30, 0xc8a274, 0xe8d0a0][k % 4] }); } for (let k = 0; k < 120; k++) pile.push({ p: [-9 + rp() * 4, rp() * 0.8, -6 + rp() * 3], s: [0.4 + rp() * 0.4, 0.3 + rp() * 0.3, 0.4 + rp() * 0.3], ry: rp() * 6, c: [0xb89064, 0x9c7a56, 0xc8a274][k % 3] }); instBoxes(siteG, kit.mat(0xffffff, { unique: true, flatShading: true }), pile);
    for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), sackMat); s.scale.set(1.3, 0.8, 0.9); s.position.set(7 + (k % 4) * 0.8, 0.28 + Math.floor(k / 4) * 0.45, -5 + (k % 2) * 0.3); s.castShadow = true; siteG.add(s); }
  }
  // the cell: local x along depth (front/door end at +x), z across. Interior 2 m wide.
  const cellG = new THREE.Group(); siteG.add(cellG);
  const IW = 2.0, WT = 0.3;
  const wallL = kit.box(cellG, [CD, HB, WT], 0, [0, 0, -(IW / 2 + WT / 2)], { material: rubbleMat });
  const wallR = kit.box(cellG, [CD, HB, WT], 0, [0, 0, (IW / 2 + WT / 2)], { material: rubbleMat });
  [wallL, wallR].forEach(w => { w.geometry.translate(0, -HB / 2, 0); w.position.y = 0; });
  const backWall = kit.box(cellG, [WT, HB + VR, CW], 0, [-CD / 2 - WT / 2, 0, 0], { material: rubbleMat });
  const sacks = [];
  { const lay = [[0.3, [-0.6, 0, 0.6]], [0.75, [-0.6, 0, 0.6]], [1.15, [-0.45, 0.45]], [1.55, [-0.3, 0.3]], [1.85, [0]]];
    for (let xi = 0; xi < 5; xi++) for (const [y, zs] of lay) for (const z of zs) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), sackMat); m.scale.set(1.25, 0.62, 0.85); m.castShadow = true; cellG.add(m); sacks.push({ m, p: new THREE.Vector3(-CD / 2 + 0.5 + xi * 1.0, y, z), xi, y }); } }
  const halfShell = (r, len, material, side = THREE.FrontSide) => { const g = new THREE.CylinderGeometry(r, r, len, 20, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); const mt = material.clone(); mt.side = side; const m = new THREE.Mesh(g, mt); m.castShadow = true; m.receiveShadow = true; return m; };
  const matShell = halfShell(1.04, CD, kit.mat(0xc8a860, { unique: true, roughness: 1 }), THREE.DoubleSide); matShell.position.y = HB; cellG.add(matShell);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#c8a860'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#8a6a30'; g.lineWidth = 3; for (let k = 0; k < 64; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 64); g.stroke(); g.beginPath(); g.moveTo(0, k + 4); g.lineTo(64, k + 4); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 4); t.colorSpace = THREE.SRGBColorSpace; matShell.material.map = t; matShell.material.color.set(0xffffff); }
  const clayMat = new THREE.MeshStandardMaterial({ map: plTex, color: 0x9a6a40, roughness: 1, side: THREE.DoubleSide });
  const clayOuter = halfShell(VR, CD, clayMat); clayOuter.material = clayMat; clayOuter.position.y = HB; cellG.add(clayOuter);
  const innerMat = new THREE.MeshStandardMaterial({ map: plTex, color: 0xe8d2a8, roughness: 1, side: THREE.BackSide });
  const clayInner = halfShell(1.0, CD, innerMat, THREE.BackSide); clayInner.material = innerMat; clayInner.position.y = HB; cellG.add(clayInner);
  const ringCaps = [-1, 1].map(s => { const g = new THREE.RingGeometry(1.0, VR, 20, 1, 0, Math.PI); const m = new THREE.Mesh(g, clayMat); m.rotation.y = Math.PI / 2; m.position.set(s * CD / 2, HB, 0); cellG.add(m); return m; });
  // front wall with a palm-wood door (S8+)
  const frontG = new THREE.Group(); frontG.position.set(CD / 2 + WT / 2, 0, 0); cellG.add(frontG);
  { const shape = new THREE.Shape(); shape.moveTo(-CW / 2, 0); shape.lineTo(CW / 2, 0); shape.lineTo(CW / 2, HB); shape.absarc(0, HB, CW / 2, 0, Math.PI, false); shape.lineTo(-CW / 2, 0);
    const hole = new THREE.Path(); hole.moveTo(-0.4, 0.15); hole.lineTo(0.4, 0.15); hole.lineTo(0.4, 1.25); hole.lineTo(-0.4, 1.25); hole.lineTo(-0.4, 0.15); shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: WT, bevelEnabled: false }); g.translate(0, 0, -WT / 2); const m = new THREE.Mesh(g, plasterMat); m.rotation.y = Math.PI / 2; m.castShadow = true; frontG.add(m); }
  const doorPiv = new THREE.Group(); doorPiv.position.set(WT / 2 + 0.02, 0.15, -0.4); frontG.add(doorPiv);
  kit.box(doorPiv, [0.08, 1.1, 0.8], 0, [0, 0, 0.4], { material: palmWood });
  // grain heap inside (S9)
  const grain = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, CD - 0.4, 16, 1, false, 0, Math.PI), grainMat); grain.geometry.rotateZ(Math.PI / 2); grain.position.set(0, 0.0, 0); grain.scale.set(1, 1.5, 1); cellG.add(grain);
  const grainBox = kit.box(cellG, [CD - 0.4, 0.01, IW - 0.05], 0, [0, 0, 0], { material: grainMat });
  const coolLight = new THREE.PointLight(0x7fc4ff, 0, 6); coolLight.position.set(0, 1.2, 0); cellG.add(coolLight);
  // heat shimmer strips outside (S9)
  const heat = []; { const hm = kit.mat(0xffa040, { unique: true, transparent: true, opacity: 0.5, emissive: 0xff7020 }); for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), hm); siteG.add(m); heat.push({ m, x: -4 + (k % 8) * 1.3, z: [-2.6, 2.6, -4.0, 4.0, 5.5][k % 5], ph: k * 0.37 }); } }
  // dimension bars (S8)
  const dimMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffb020, emissiveIntensity: 0.9 });
  const dimLen = kit.box(cellG, [1, 0.08, 0.08], 0, [0, 0, 0], { material: dimMat }); dimLen.geometry.translate(0.5, 0, 0); dimLen.position.set(-CD / 2, 0.06, IW / 2 + WT + 0.35);
  const dimH = kit.box(cellG, [0.08, 1, 0.08], 0, [0, 0, 0], { material: dimMat }); dimH.geometry.translate(0, 0.5, 0); dimH.position.set(CD / 2 + WT + 0.25, 0, IW / 2 - 0.1);
  const dimW = kit.box(cellG, [0.08, 0.08, 1], 0, [0, 0, 0], { material: dimMat }); dimW.geometry.translate(0, 0, 0.5); dimW.position.set(CD / 2 + 0.2, HB + 0.1, -IW / 2);
  // builders around the cell
  const builders = [0, 1, 2, 3].map(k => { const w = villager(siteG, [k < 2 ? -1.5 + k * 2.5 : -1 + (k - 2) * 2.5, 0, k < 2 ? -2.4 : 2.4], k + 1); w.rotation.y = k < 2 ? -Math.PI / 2 : Math.PI / 2; return w; });
  const haulers = [0, 1].map(k => { const w = villager(siteG, [CD / 2 + 2, 0, (k - 0.5) * 1.2], k + 4); w.rotation.y = Math.PI; return w; });
  // stacking (S10): extra cells around the first one, 3 wide × 4 high
  const stackCells = [];
  { for (let s = 0; s < 4; s++) for (const zi of [-1, 0, 1]) { if (s === 0 && zi === 0) continue; const g = new THREE.Group(); g.position.set(0, s * MH, zi * CW); cellG.add(g);
      kit.box(g, [CD, HB, CW], 0, [0, 0, 0], { material: plasterMat }); const v = new THREE.Mesh(vaultGeo, plasterMat); v.position.y = HB; v.castShadow = v.receiveShadow = true; g.add(v);
      kit.box(g, [0.08, 1.0, 0.75], 0, [CD / 2 + 0.02, 0.15, 0], { material: (s + zi) % 2 ? palmWood : dark });
      stackCells.push({ g, s, zi, ord: s * 3 + zi + 1 }); } }
  const siteMeshes = []; siteG.traverse(o => o.isMesh && siteMeshes.push(o));

  // ---------------- people in the ksar ----------------
  const RA = RINGS.A;
  const climbers = [0, 1, 2].map(k => { const w = villager(scene, [0, 0, 0], k + 2); addSack(w); return w; });
  const families = [0, 1, 2, 3, 4, 5].map(k => { const w = villager(scene, [0, 0, 0], k); if (k % 2 === 0) addSack(w); return w; });
  const courtPeople = [0, 1, 2, 3].map(k => villager(scene, [RA.c[0] - 5 + k * 3.2, HY, RA.c[1] + (k % 2 ? 2 : -2)], k + 3));
  const goatsK = [0, 1, 2].map(k => { const g = goat(scene, [0xe8dcc8, 0x5a4636, 0x2e2622][k]); g.position.set(RINGS.B.c[0] - 3 + k * 2.4, HY, RINGS.B.c[1] + 3 - k); g.rotation.y = k; return g; });

  // ---------------- Gus + the dung beetle ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const unfoldWings = () => gusWings.forEach(w => w.scale.set(1, 1, 1));
  // tiny spear held under his wing (gate duty)
  const spear = new THREE.Group(); spear.position.set(0.35, 0.3, 0.5); gus.add(spear);
  kit.box(spear, [0.05, 1.9, 0.05], 0, [0, 0, 0], { material: wood }); { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 6), kit.mat(0xcfd3d6)); tip.position.y = 2.0; spear.add(tip); }
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, 6.283, 0, 1.4), kit.mat(0xc8a060, { metalness: 0.3 })); helmet.position.set(0.66, 1.64, 0); gus.add(helmet);
  // gate guard spot: on the ledge above the gate, outer (south) side
  const gateOut = new THREE.Vector3(GATE.x, HY, GATE.z + CD / 2);           // outer face of the gate (south)
  const GG = new THREE.Vector3(GATE.x, HY + MH - 0.1, GATE.z + CD / 2 + 0.25);
  // dust cloud rolling up the path + the beetle with its dung ball
  const dust = []; { const rd = rng(97); for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xe2c38e, { unique: true, transparent: true, opacity: 0.75, flatShading: true })); scene.add(m); dust.push({ m, ox: -rd() * 7, oy: rd() * 4, oz: (rd() - 0.5) * 5, s: 0.9 + rd() * 1.6, ph: rd() * 6 }); } }
  const beetle = new THREE.Group(); scene.add(beetle);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(0x1a1a22, { metalness: 0.5, roughness: 0.3 })); b.scale.set(1.3, 0.7, 1); b.position.y = 0.12; beetle.add(b); kit.box(beetle, [0.1, 0.08, 0.14], 0x111111, [0.2, 0.08, 0]); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) kit.box(beetle, [0.03, 0.03, 0.18], 0x111111, [-0.1 + k * 0.1, 0.05, s * 0.14]); }
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), kit.mat(0x6a4a2c, { flatShading: true })); ball.castShadow = true; scene.add(ball);
  const bGus = kit.bubble(scene, 'RAIDERS!', [0, 0, 0], 0.62), bOh = kit.bubble(scene, 'Oh.', [0, 0, 0], 0.45), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bOh, bNext].forEach(b => (b.visible = false));
  // final spot: courtyard A, in front of the north facade
  const GF = new THREE.Vector3(RA.c[0] - 1.3, HY + 0.05, RA.c[1] - RA.hz + 2.6);

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.62, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  const UP = 1.05, LO = 0.62;     // two label rows (upper part of the portrait frame)
  H('SOUTHERN TUNISIA', 0.1, wHarvest - 0.1, UP, 0.8);
  H('HARVEST', wHarvest - 0.1, T0(1), LO, 1.25, 0, GOLD);
  H('GONE FOR MONTHS', wMonths - 0.1, T0(1), UP, 0.85, 0, RED);
  H('BURY IT', wBury - 0.1, T0(2), LO, 1.2);
  H('RAIDERS', wRaiders - 0.1, T0(3), UP, 1.15, 0, RED);
  H('RATS', wRats - 0.1, T0(3), LO, 1.25, 0, RED);
  H('HILLTOP', wHill - 0.1, wKm - 0.1, LO, 1.25, 0, GOLD);
  H('20 KM S OF TATAOUINE', wKm - 0.1, T0(4), LO, 0.82, 0, GOLD);
  H('BUILD UP', wUp - 0.1, T0(4), UP, 1.0);
  H('NO TIMBER', wTimber - 0.1, T0(5), LO, 1.2, 0, RED);
  H('RUBBLE STONE WALLS', wRaise - 0.1, wTwoM - 0.1, UP, 0.75);
  H('2 M APART', wTwoM - 0.1, T0(6), LO, 1.1, 0, GOLD);
  H('SAND SACKS', wSacks - 0.2, T0(6), UP, 0.9);
  H('MAT', wMat - 0.1, wClay - 0.1, LO, 1.2);
  H('CLAY', wClay - 0.1, T0(7), LO, 1.25, 0, GOLD);
  H('LET IT DRY', wDry - 0.2, T0(7), UP, 0.85);
  H('BARREL VAULT', wVault - 0.1, T0(8), LO, 1.05, 0, GOLD);
  H('GHORFA', wGhorfa - 0.1, wLong - 0.3, UP, 1.0);
  H('4–5 M LONG', wLong - 0.3, T0(9), LO, 1.05, 0, GOLD);
  H('2 M HIGH', wHigh - 0.2, T0(9), UP, 0.95, 0, GOLD);
  H('STONE + MUD MORTAR', wThick - 0.1, wCool - 0.1, UP, 0.75);
  H('COOL + DRY', wCool - 0.1, T0(10), LO, 1.1, 0, BLUE);
  H('EVEN IN SUMMER', wSummer - 0.2, T0(10), UP, 0.8, 0, RED);
  H('STACK THEM', wStack - 0.1, wFour - 0.1, LO, 1.05);
  H('UP TO 4 STOREYS', wFour - 0.1, T0(11), LO, 0.95, 0, GOLD);
  H('OUTSIDE STEPS', wSteps - 0.1, wBeamE - 0.1, LO, 1.0, 0, GOLD);
  H('BEAM-END FOOTHOLDS', wBeamE - 0.1, T0(12), LO, 0.78, 0, GOLD);
  H('BLANK OUTER WALLS', wBlank - 0.1, wFort - 0.1, LO, 0.78);
  H('FORTRESS', wFort - 0.1, T0(13), LO, 1.25, 0, GOLD);
  H('ONE GATE', wGate - 0.2, T0(14), UP, 1.1, 0, GOLD);
  H('ONE CELL PER FAMILY', wFamily - 0.1, T0(14), LO, 0.75);
  H('15TH CENTURY', w15 - 0.2, T0(16), LO, 1.0, 0, GOLD);
  H('OLDEST COURTYARD', wOldest - 0.1, T0(16), UP, 0.8);
  H('19TH CENTURY', w19 - 0.2, T0(17), UP, 0.95, 0, GOLD);
  H('≈400 CELLS', w400 - 0.1, T0(17), LO, 1.15, 0, GOLD);
  H('KSAR OULED SOLTANE', T0(TITLE) + 0.4, T0(LAST), UP, 0.85);
  H('Tataouine · Tunisia', T0(TITLE) + 0.9, T0(LAST), 0.72, 0.62);

  // ---------------- timeline of the scene ----------------
  let curSi = 0;
  const cellK = { A: () => 1, B: () => 1 };
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(TITLE) - 0.3, 1.6));

    // --- ksar visibility + build animations ---
    const ksarOn = si >= 11;
    let fnCell = c => (ksarOn ? 1 : 0);
    let fnStep = st => (ksarOn ? 1 : 0), fnBeam = b => (ksarOn ? 1 : 0), fnTag = c => (si >= 13 ? 1 : 0);
    if (si === 11) {
      // steps slide out of the wall one after another, beams poke out
      fnStep = st => { const a = wSteps - 0.6 + (st.col.i % 4) * 0.05 + st.k * 0.07; const k = prog(t, a, 0.25, ease.out); return k <= 0 ? 0 : [k, 1, 1]; };
      fnBeam = b => { const k = prog(t, wBeamE - 0.3 + b.k * 0.8, 0.3, ease.back); return k <= 0 ? 0 : [k, 1, 1]; };
    }
    if (si === 12) {
      // the ring wraps round: cells pop by angle around courtyard A; B absent
      const sweep = c => { const a = ((c.ang + Math.PI * 0.5) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI); return popK(t, T0(12) + 0.15 + a * 2.6 + c.s * 0.08, 0.35); };
      fnCell = c => (c.ring === 'A' ? sweep(c) : 0);
      fnStep = st => (st.col.ring === 'A' ? sweep({ ang: st.col.ang, s: 0 }) : 0);
      fnBeam = b => (b.cell.ring === 'A' ? sweep(b.cell) : 0);
    }
    if (si >= 12 && si <= 15) { const f0 = fnCell, s0 = fnStep, b0 = fnBeam; fnCell = c => (c.ring === 'B' ? 0 : f0(c)); fnStep = st => (st.col.ring === 'B' ? 0 : s0(st)); fnBeam = b => (b.cell.ring === 'B' ? 0 : b0(b)); }
    if (si === 16) {
      const rise = c => popK(t, wSecond - 0.1 + c.s * 0.55 + ((c.ang + 3.2) % 6.3) * 0.05, 0.4);
      fnCell = c => (c.ring === 'B' ? rise(c) : 1);
      fnStep = st => (st.col.ring === 'B' ? rise({ s: 2, ang: st.col.ang }) : 1);
      fnBeam = b => (b.cell.ring === 'B' ? rise(b.cell) : 1);
    }
    const tagF = c => { if (si < 13) return 0; if (si > 13) return 1; return popK(t, wFamily - 0.3 + (c.col.i % 7) * 0.12 + c.s * 0.05, 0.3); };
    const fC = (c) => fnCell(c);
    iBox.update(fC); iVault.update(fC);
    iDoor.update(c => fC(c)); iPalm.update(c => fC(c));
    iTag.update(c => Math.min(fC(c), tagF(c)));
    iStep.update(st => fnStep(st));
    iBeam.update(b => (fC(b.cell) > 0.001 ? fnBeam(b) : 0));
    GATE.group.visible = ksarOn;
    if (si === 12) GATE.group.scale.setScalar(Math.max(0.001, popK(t, T0(12) + 0.15 + 0.25 * 2.6, 0.35))); else GATE.group.scale.setScalar(1);
    GATE.leaves.forEach((l, j) => (l.rotation.y = (j ? 1 : -1) * 1.3));

    // --- naive camp ---
    // S1: sacks lowered into the pit, sand back on, marker stick
    pitSacks.forEach((s, k) => {
      const a = wBury - 0.4 + k * 0.45, f = prog(t, a, 0.5, ease.inOut);
      if (si <= 0) { s.position.set(PIT.x - 1.6 + k * 0.6, 0.3, PIT.z + 1.4); s.visible = true; }
      else { s.position.set(lerp(PIT.x - 1.6 + k * 0.6, PIT.x + (k - 1) * 0.4, f), lerp(0.3, -0.6, Math.pow(f, 2)), lerp(PIT.z + 1.4, PIT.z, f)); s.visible = f < 0.98; }
    });
    const mk = si >= 2 ? 1 : si === 1 ? prog(t, wTent - 0.3, 0.6, ease.out) : 0;
    mound.scale.set(Math.max(0.01, mk), Math.max(0.01, mk * 0.4), Math.max(0.01, mk)); mound.visible = mk > 0.01;
    pitHole.visible = mk < 0.9;
    marker.visible = mk > 0.8;
    fam.forEach((p, k) => {
      const ud = p.userData; resetPose(ud);
      if (si <= 1) { p.position.set(PIT.x - 2.2 + k * 1.2, 0, PIT.z + 2.0 + (k % 2) * 0.5); p.rotation.y = Math.PI / 2; ud.arms.forEach(a => (a.rotation.z = -0.8 + Math.sin(t * 5 + k) * 0.3)); }
      else { const f = clamp((t - T0(2)) / D(2)); p.position.set(PIT.x - 3 - k * 1.3 - f * 22, 0, PIT.z + 2 - f * 4); p.rotation.y = Math.PI - 0.2; ud.walk(t, true); }
    });
    rats.forEach((r, k) => {
      const a = wRats - 0.4 + k * 0.15, f = si === 2 ? prog(t, a, 0.5, ease.out) : 0;
      const ang = k / 5 * 6.283; r.visible = f > 0;
      r.position.set(PIT.x + Math.cos(ang) * lerp(5, 1.4, f), 0.15 + Math.abs(Math.sin(t * 18 + k)) * 0.06, PIT.z + Math.sin(ang) * lerp(5, 1.4, f)); r.rotation.y = -ang + Math.PI + Math.sin(t * 20 + k) * 0.3;
    });
    digDust.forEach((m, k) => { const on2 = si === 2 && t > wRats; m.visible = on2; if (on2) { const ph = ((t * 1.7 + k * 0.37) % 1), ang = k * 2.4; m.position.set(PIT.x + Math.cos(ang) * (1 + ph * 1.5), 0.2 + Math.sin(ph * Math.PI) * 1.4, PIT.z + Math.sin(ang) * (1 + ph * 1.5)); m.scale.setScalar(1 - ph * 0.6); } });
    riders.forEach((g, k) => { const f = si === 2 ? clamp((t - (wRaiders - 0.8)) / 3.5) : 0; g.visible = si === 2; g.position.set(PIT.x + 1 + k * 3, 0, PIT.z + 26 - f * 18 + k * 2.5); g.rotation.y = Math.PI / 2; walkLegs(g.userData.c, t, 12, 0.6); g.position.y = Math.abs(Math.sin(t * 6 + k)) * 0.15; });
    harvesters.forEach((w, k) => { const ud = w.userData; resetPose(ud); const v = Math.sin(t * 6 + k); ud.arms[0].rotation.z = -1.2 + v * 0.9; ud.body.rotation.z = -0.35 + v * 0.1; });
    herd.forEach((h, k) => { const d = h.d + t * herdV; const p = along(HERD, Math.min(1, d / 260)); h.a.position.set(p[0], 0, p[2] + h.off); h.a.rotation.y = -p[3]; if (h.herder) h.a.userData.walk(t, true); else walkLegs(h.a, t, h.isC ? 5 : 9, h.isC ? 0.35 : 0.5); h.a.visible = si <= 0; });

    // --- vault site ---
    // S5: walls rise course by course, sacks drop in; S6: mat + clay; S7: sacks pulled out; S8: front wall + door; S9: grain + cool; S10: stacking
    const wallK = si < 5 ? 0 : si > 5 ? 1 : Math.max(0.02, Math.ceil(prog(t, wRaise - 0.2, 1.4, ease.linear) * 5) / 5);
    [wallL, wallR].forEach(w => { w.scale.y = wallK; });
    backWall.visible = si >= 7;
    sacks.forEach((s, k) => {
      let vis = si >= 5 && si <= 7, y = s.p.y, x = s.p.x;
      if (si === 5) { const a = wSacks - 0.9 + (s.y * 0.6 + s.xi * 0.08); const f = prog(t, a, 0.35, ease.in); y = lerp(s.p.y + 5, s.p.y, f); vis = f > 0; }
      if (si === 7) { const a = wPull - 0.1 + (4 - s.xi) * 0.38 + (2 - s.y) * 0.02; const f = prog(t, a, 0.4, ease.inOut); x = s.p.x + f * 9; y = s.p.y * (1 - f) + 0.3 * f; vis = f < 0.99; }
      s.m.visible = vis; s.m.position.set(x, y, s.p.z);
    });
    const matK = si < 6 ? 0 : si > 6 ? 1 : prog(t, wMat - 0.2, 0.7, ease.out);
    matShell.visible = matK > 0.01 && si <= 6; matShell.scale.x = Math.max(0.01, matK); matShell.position.x = -CD / 2 * (1 - matK);
    const clayK = si < 6 ? 0 : si > 6 ? 1 : prog(t, wClay - 0.2, 0.8, ease.out);
    const dryK = si < 6 ? 0 : si > 6 ? 1 : prog(t, wDry - 0.4, 0.9);
    clayOuter.visible = clayK > 0.01; clayOuter.scale.set(Math.max(0.01, clayK), 1, 1); clayOuter.position.x = -CD / 2 * (1 - clayK);
    clayMat.color.setRGB(lerp(0.6, 0.98, dryK), lerp(0.42, 0.88, dryK), lerp(0.25, 0.74, dryK));
    clayInner.visible = si >= 7; ringCaps.forEach(m => (m.visible = si >= 7 || clayK > 0.99));
    frontG.visible = si >= 8; if (si === 8) frontG.scale.set(1, Math.max(0.01, popK(t, T0(8) + 0.1, 0.4)), 1); else frontG.scale.set(1, 1, 1);
    doorPiv.rotation.y = si === 8 ? lerp(-1.6, 0, prog(t, wHigh - 0.2, 0.5, ease.out)) : si === 9 ? -1.6 : 0;
    const cut = si === 9;   // cutaway: hide the front wall to see the grain
    if (cut) frontG.visible = false;
    grain.visible = si === 9; grainBox.visible = false; grain.scale.set(1, Math.max(0.01, 1.5 * prog(t, T0(9), 0.6, ease.out)), 1);
    coolLight.intensity = si === 9 ? 9 * prog(t, wCool - 0.3, 0.6) : 0;
    innerMat.color.setRGB(...(si === 9 ? [lerp(0.91, 0.62, prog(t, wCool - 0.3, 0.6)), lerp(0.82, 0.82, 0), lerp(0.66, 1.0, prog(t, wCool - 0.3, 0.6))] : [0.91, 0.82, 0.66]));
    heat.forEach(h => { h.m.visible = si === 9; if (si === 9) { const ph = (t * 0.8 + h.ph) % 1; h.m.position.set(h.x + Math.sin(t * 6 + h.ph) * 0.15, 0.3 + ph * 3.2, h.z); h.m.scale.set(1, 1 - ph * 0.5, 1); h.m.rotation.z = Math.sin(t * 5 + h.ph) * 0.4; } });
    dimLen.visible = dimH.visible = si === 8; dimW.visible = si === 5 && t > wTwoM - 0.4;
    if (si === 5) dimW.scale.z = Math.max(0.01, prog(t, wTwoM - 0.4, 0.5, ease.out) * IW);
    if (si === 8) { dimLen.scale.x = Math.max(0.01, prog(t, wLong - 0.6, 0.6, ease.out) * CD); dimH.scale.y = Math.max(0.01, prog(t, wHigh - 0.5, 0.5, ease.out) * 2.0); }
    stackCells.forEach(c => { const k = si === 10 ? popK(t, wStack - 0.4 + c.ord * 0.17, 0.35) : 0; c.g.visible = k > 0.001; c.g.scale.setScalar(Math.max(0.001, k)); });
    builders.forEach((w, k) => { const ud = w.userData; resetPose(ud); w.visible = si >= 5 && si <= 6; const v = Math.sin(t * 7 + k * 1.3); ud.arms[0].rotation.z = -1.3 + v * 0.6; ud.arms[1].rotation.z = -1.0 - v * 0.4; ud.body.rotation.z = -0.2; });
    haulers.forEach((w, k) => { const ud = w.userData; resetPose(ud); w.visible = si === 7; const v = Math.sin(t * 5 + k); w.position.x = CD / 2 + 2.2 + Math.max(0, v) * 0.3; ud.arms.forEach(a => (a.rotation.z = 1.4 + v * 0.2)); ud.body.rotation.z = 0.25; ud.legs[0].rotation.z = 0.3; ud.legs[1].rotation.z = -0.3; });

    // --- ksar people ---
    // S11 climbers up the north stairs of A
    const stairA = columns.filter(c => c.ring === 'A' && c.side === 'N' && c.i % 4 === 1);
    climbers.forEach((w, k) => {
      const c = stairA[k % stairA.length], ud = w.userData; resetPose(ud); w.visible = ksarOn;
      const n = Math.max(4, Math.round((Math.min(c.ns - 1, 2) * MH + 0.05) / 0.32)), run = 0.42, up = Math.min(c.ns - 1, 2) * MH + 0.05;
      const f = si === 11 ? clamp((t - wSteps - 0.2 - k * 0.4) / 3.6) : 0.0;
      // along local z from -CW/2+0.3-(n/2)*run to ... ; local x = CD/2+0.5
      const lz = lerp(-n / 2 * run - 0.6, (n / 2) * run - 0.2, f), ly = clamp((lz + n / 2 * run) / (n * run)) * up;
      const fx = Math.cos(c.ry), fz = -Math.sin(c.ry), sx = Math.sin(c.ry), sz = Math.cos(c.ry);
      const lx = CD / 2 + 0.5;
      w.position.set(c.x + fx * lx + sx * (-CW / 2 + 0.3 + lz), HY + ly + 0.02, c.z + fz * lx + sz * (-CW / 2 + 0.3 + lz));
      w.rotation.y = c.ry - Math.PI / 2;
      ud.walk(t, si === 11, 8);
      ud.arms.forEach(a => (a.rotation.z = Math.PI - 0.3));
    });
    // S13 families walking through the gate into the courtyard
    families.forEach((w, k) => {
      const ud = w.userData; resetPose(ud); w.visible = si === 13 || si === 14;
      const f = clamp((t - T0(13) + 1.4 - k * 0.45) / 4.2);
      const p0 = [GATE.x + (k % 2 - 0.5) * 0.8, HY, GATE.z + CD / 2 + 5], p1 = [GATE.x + (k % 2 - 0.5) * 0.8, HY, GATE.z - CD / 2 - 1], p2 = [RA.c[0] - 6 + k * 2.4, HY, RA.c[1] - 2 + (k % 3)];
      const p = f < 0.6 ? seg(p0, p1, f / 0.6) : seg(p1, p2, (f - 0.6) / 0.4);
      w.position.set(...p);
      const nxt = f < 0.6 ? seg(p0, p1, 1) : p2; w.rotation.y = -Math.atan2(nxt[2] - p[2], nxt[0] - p[0]);
      if (si === 14) w.position.set(...p2);
      ud.walk(t, si === 13 && f < 1, 7);
    });
    courtPeople.forEach((w, k) => { const ud = w.userData; resetPose(ud); w.visible = ksarOn && si !== 12; ud.walk(t, true, 5); w.position.x = RA.c[0] - 5 + k * 3.2 + Math.sin(t * 0.6 + k) * 2; w.rotation.y = Math.cos(t * 0.6 + k) > 0 ? 0 : Math.PI; });
    goatsK.forEach((g, k) => { g.visible = si >= 16; walkLegs(g, t, 6, 0.3); });
    cars.forEach((c, k) => { const s = ((t * 11 + k * 140) % 700) - 350; c.position.set(s * Math.cos(0.35), 0.05, 120 + s * Math.sin(0.35) + (k % 2 ? 2 : -2)); c.rotation.y = -0.35 + (k % 2 ? Math.PI : 0); });

    // --- Gus ---
    gus.visible = si === 14 || si === LAST;
    spear.visible = helmet.visible = si === 14;
    if (si === 14) {
      unfoldWings();
      const slump = prog(t, wBeetle + 0.2, 0.5, ease.out);
      gus.position.set(GG.x, GG.y + (t > wYell - 0.2 && t < wYell + 0.5 ? Math.abs(Math.sin((t - wYell) * 12)) * 0.25 : 0), GG.z);
      gus.rotation.set(0, -Math.PI / 2 + 0.35 + slump * 0.3, slump * -0.25);
      if (t > wYell - 0.2 && t < wYell + 0.6) gus.userData.flap(t, true); else foldWings();
      spear.rotation.z = slump * 1.1;
    } else if (si === LAST) {
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const aCam = lerp(-0.75, 0.75, clamp((t - T0(LAST)) / (END - T0(LAST))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.5 + Math.sin(t * 2.0) * 0.06, 0);
      unfoldWings(); gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
    // dust cloud rolls up the path toward the gate, then settles to reveal the beetle
    const dOn = si === 14;
    const dk = dOn ? clamp((t - (wDust - 0.6)) / Math.max(0.5, wBeetle - wDust + 0.4)) : 0;
    const settle = dOn ? prog(t, wBeetle - 0.4, 0.8, ease.out) : 0;
    const DC = new THREE.Vector3(gateOut.x - 1.5, HY, gateOut.z + lerp(18, 3.0, ease.out(dk)));
    dust.forEach((d, k) => { d.m.visible = dOn && t > wDust - 0.8 && settle < 0.99; if (!d.m.visible) return; const s = d.s * (1 - settle) * (0.8 + 0.2 * Math.sin(t * 3 + d.ph)); d.m.position.set(DC.x + d.ox * (1 - settle * 0.5) + Math.sin(t * 2 + d.ph) * 0.4, HY + d.oy * (1 - settle) + s * 0.4, DC.z + d.oz); d.m.scale.setScalar(Math.max(0.01, s)); d.m.rotation.set(t + d.ph, t * 0.7, 0); });
    beetle.visible = ball.visible = dOn;
    const bp = new THREE.Vector3(DC.x + 0.6, HY + 0.02, DC.z + 0.3 - (t - wDust) * 0.12);
    beetle.position.copy(bp); beetle.rotation.y = Math.PI / 2;
    ball.position.set(bp.x, HY + 0.24, bp.z - 0.42); ball.rotation.x = -(t - wDust) * 1.2;
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bGus, curSi === 14 && t > wYell - 0.15 && t < wBeetle + 0.1 ? popK(t, wYell - 0.15, 0.25) : 0);
    bGus.position.copy(gus.position).addScaledVector(_u, 1.0).addScaledVector(_r, 0.3);
    kit.popScale(bOh, curSi === 14 && t > wBall - 0.1 ? popK(t, wBall - 0.1, 0.25) : 0);
    bOh.position.copy(gus.position).addScaledVector(_u, 1.0).addScaledVector(_r, 0.3);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.022 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A + Math.sin(t * 6.3) * A * 0.3, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6 + Math.sin(t * 7.1) * A * 0.2, r.pos[2] + Math.cos(t * 1.6) * A + Math.cos(t * 5.7) * A * 0.3], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const FC = z => NX - 20 + Math.sin(z * 0.04) * 4;      // the camera lane through the barley
  // S0 hook: skimming low and fast through the barley past harvesters, rising to the herd marching out
  dir.follow(0, (t, u) => {
    const z = lerp(128, 28, ease.linear(u)), x = FC(z);
    const y = lerp(0.75, 1.2, u) + 9 * ease.inOut(clamp((u - 0.72) / 0.28)) + Math.sin(t * 5) * 0.1;
    return { pos: [x + Math.sin(t * 2.3) * 0.3, y, z], look: [lerp(x + Math.sin(t * 2.6) * 4, NX - 30, ease.inOut(clamp((u - 0.6) / 0.4))), lerp(-0.6, 0.5, ease.inOut(u)), z - lerp(9, 22, u)] };
  });
  // S1–S2: the camp — sacks into the pit, then the family leaves and rats + raiders move in
  dir.follow(T0(1), (t, u) => {
    const k = (t - T0(1)) / (D(1) + D(2));
    const a = lerp(0.35, 2.75, ease.inOut(k)), R = lerp(6.5, 7.5, k);
    return { pos: [PIT.x + Math.sin(a) * R, lerp(2.4, 2.0, k), PIT.z + Math.cos(a) * R], look: [PIT.x + lerp(0, 2.5, k), lerp(0.4, 1.0, k), PIT.z + lerp(0, 6, k)] };
  });
  // S3: crane up the hill flank to the empty hilltop
  dir.follow(T0(3), (t, u) => ({ pos: seg([6, 2.5, 92], [10, HY + 22, 58], ease.inOut(u)), look: seg([0, 6, 40], [-4, HY + 2, 0], ease.inOut(u)) }));
  // S4: low glide over the stony hilltop toward one scrawny tree; a beam shrinks to a twig
  const TREE = new THREE.Vector3(-8, HY, -6);
  const treeG = new THREE.Group(); { const t0 = treeG; t0.position.copy(TREE); scene.add(t0); kit.box(t0, [0.14, 2.2, 0.14], 0, [0, 0, 0], { material: woodDark }).rotation.z = 0.15; for (let k = 0; k < 5; k++) { const b = kit.box(t0, [0.05, 0.9, 0.05], 0, [0.15, 1.8, 0], { material: woodDark }); b.rotation.set(0.3 * Math.sin(k * 2), k, 0.6 + k * 0.1); } const lv = []; for (let k = 0; k < 7; k++) lv.push({ p: [Math.sin(k) * 0.6 + 0.2, 2.2 + Math.cos(k * 3) * 0.3, Math.cos(k) * 0.6], s: [0.3, 0.2, 0.3], ry: k, c: 0x6a7a3a }); instBoxes(t0, kit.mat(0xffffff, { unique: true }), lv); }
  const beamProp = kit.box(scene, [4, 0.3, 0.3], 0, [0, 0, 0], { material: wood, center: true });
  on(t => { const si = sidx(t); beamProp.visible = si === 4; if (si === 4) { const k = prog(t, wBeams - 0.3, 0.7, ease.in); beamProp.position.set(TREE.x + 2.2, HY + 3.2 + Math.sin(t * 3) * 0.15 - k * 1.2, TREE.z + 1.5); beamProp.rotation.set(0, t * 0.6, Math.sin(t * 2) * 0.1); beamProp.scale.set(Math.max(0.03, 1 - k * 0.93), Math.max(0.15, 1 - k * 0.7), Math.max(0.15, 1 - k * 0.7)); } });
  dir.follow(T0(4), (t, u) => ({ pos: seg([TREE.x + 5.2, HY + 0.5, TREE.z + 5.0], [TREE.x + 3.2, HY + 1.6, TREE.z + 3.6], ease.inOut(u)), look: seg([TREE.x + 0.6, HY + 1.0, TREE.z], [TREE.x + 1.4, HY + 2.4, TREE.z + 1], ease.inOut(u)) }));
  { const fl = [], rf = rng(201); for (let k = 0; k < 220; k++) { const x = TREE.x - 2 + rf() * 10, z = TREE.z - 3 + rf() * 10, s = 0.08 + rf() * rf() * 0.6; fl.push({ p: [x, HY + s * 0.3, z], s: [s * 1.4, s * 0.8, s], ry: rf() * 6, c: [0xa87e56, 0x8f6a48, 0xbf966a, 0x7a5a40][k % 4] }); } const flM = instBoxes(scene, kit.mat(0xffffff, { unique: true, flatShading: true }), fl); on(t => { const v = sidx(t) < 11; flM.visible = v; treeG.visible = v; }); }
  // S5–S6: build site — walls rise, sacks drop, mat + clay
  const BS = [BX, 0, BZ];
  dir.follow(T0(5), (t, u) => { const k = (t - T0(5)) / (D(5) + D(6)); const a = lerp(0.1, 2.9, ease.linear(k)), R = lerp(6.8, 5.6, k); return { pos: [BX + Math.sin(a) * R, lerp(4.2, 2.8, k), BZ + Math.cos(a) * R], look: [BX + 0.4, lerp(0.8, 1.3, k), BZ] }; });
  // S7: inside the fresh vault looking out of the open end while sacks are dragged out
  dir.follow(T0(7), (t, u) => ({ pos: seg([BX - CD / 2 + 0.35, 1.05, BZ + 0.45], [BX - CD / 2 + 0.9, 0.95, BZ - 0.35], ease.inOut(u)), look: seg([BX + CD, 1.35, BZ - 0.2], [BX + CD, 1.1, BZ + 0.4], ease.inOut(u)) }), 0.3);
  // S8: outside front, dimension bars draw, door swings shut
  dir.follow(T0(8), (t, u) => ({ pos: seg([BX - 5.0, 0.9, BZ + 4.2], [BX + 7.6, 2.0, BZ + 3.4], ease.linear(u)), look: seg([BX - 1.6, 1.0, BZ], [BX + 2.4, 1.1, BZ], ease.linear(u)) }));
  // S9: cutaway — camera close to the open front looking into the grain, heat outside
  dir.follow(T0(9), (t, u) => { const a = lerp(2.3, 0.75, ease.linear(u)), R = lerp(5.5, 3.6, u); return { pos: [BX + CD / 2 + Math.sin(a) * R, lerp(2.4, 1.5, u), BZ + Math.cos(a) * R], look: [BX + 0.5, 0.9, BZ] }; });
  // S10: low angle tilt up as the stack grows to four storeys
  dir.follow(T0(10), (t, u) => ({ pos: seg([BX + 5.0, 0.6, BZ + 6.5], [BX + 11, 3.2, BZ + 1.0], ease.linear(u)), look: seg([BX + 1, 1.4, BZ], [BX, 5.0, BZ], ease.inOut(u)) }));
  // S11: courtyard A north facade, tilt up the stairs as they slide out
  const NF = columns.find(c => c.ring === 'A' && c.side === 'N' && c.i === 5);
  dir.follow(T0(11), (t, u) => ({ pos: seg([NF.x + 6.5, HY + 1.4, NF.z + 9], [NF.x - 2.5, HY + 4.8, NF.z + 8.2], ease.linear(u)), look: seg([NF.x + 1.5, HY + 1.6, NF.z], [NF.x - 3.5, HY + 5.2, NF.z], ease.linear(u)) }));
  // S12: top-down as the ring wraps around courtyard A
  dir.follow(T0(12), (t, u) => { const a = lerp(-1.4, 1.0, u), R = lerp(16, 26, u); return { pos: [RA.c[0] + Math.sin(a) * R, lerp(60, 34, u), RA.c[1] + Math.cos(a) * R], look: [RA.c[0], HY, RA.c[1]] }; });
  // S13: approach the single gate from outside, then through into the courtyard
  dir.follow(T0(13), (t, u) => { const z = lerp(GATE.z + CD / 2 + 10, GATE.z - CD / 2 - 1.5, ease.inOut(u)); return { pos: [GATE.x + 0.15, HY + lerp(2.2, 1.6, u), z], look: [GATE.x, HY + lerp(1.8, 3.4, u), z - 10] }; }, 0.3);
  // S14: Gus on the gate ledge, dust rolling up the path, then tilt down to the beetle
  dir.follow(T0(14), (t, u) => {
    const k = prog(t, wBeetle - 0.6, 1.0, ease.inOut);
    const pos = [GG.x + lerp(3.4, 3.6, k), lerp(GG.y + 0.3, HY + 1.5, k), GG.z + lerp(3.2, 6.2, k)];
    const look = seg([GG.x - 0.8, GG.y - 0.1, GG.z + 1.6], [GG.x - 0.4, HY + 1.2, GG.z + 2.4], k);
    return { pos, look };
  }, 0.4);
  // S15–S16: high orbit over courtyard A, then B rises beside it
  dir.follow(T0(15), (t, u) => { const k = (t - T0(15)) / (D(15) + D(16)); const a = lerp(-1.5, 0.9, k), R = lerp(44, 58, k); return { pos: [lerp(RA.c[0], 4, k) + Math.sin(a) * R, lerp(30, 38, k), Math.cos(a) * R], look: [lerp(RA.c[0], 4, ease.inOut(k)), HY + 2, 0] }; });
  // TITLE: golden-hour hero
  dir.follow(T0(TITLE), (t, u) => { const a = lerp(-1.0, -0.05, u), R = lerp(76, 58, u); return { pos: [4 + Math.sin(a) * R, lerp(24, 18, u), Math.cos(a) * R], look: [4, HY + 3, 0] }; });
  // LAST: Gus in courtyard A, camera gliding alongside at a constant distance
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = lerp(-0.75, 0.75, u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.62) };
  }, 0.75);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wHarvest, wMonths, wPit, wRaiders, wRats, wHill, wKm, wTimber, wTwoM, wClay, wVault, wLong, wHigh, wCool, wFour, wSteps, wFort, wGate, wYell, wBeetle, w15, w19, w400, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wTent, type: 'thud' }, { t: wSacks, type: 'thud' }, { t: wClay, type: 'thud' }, { t: wYell, type: 'pop' }, { t: wBall, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });
  [0, 1, 2].forEach(i => sfx.push({ t: wStack + i * 0.35, type: 'thud' }));

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

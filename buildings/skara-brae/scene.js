// Skara Brae (Orkney) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): grassy island at y=0, beach + sea to -z (shore line z = -26). The village sits around the origin:
// four rounded slab-walled rooms (H1 at (0,1.8) door north, H2 at (-8,1.8) door north, H3/H4 at z=-9.8 doors south),
// a main passage along z = PZ with short connectors to each door. A fine heightfield patch (PATCH) carries the
// midden mound; a coarse terrain covers the rest. Timber hut at HUT, flagstone outcrop on the shore at SH.
import { instBoxes, withFollow, hudPlace, aimAt, particleCloud, puffs, gradTex, sm, sdRR, roomSlabs, lineSlabs,
  folk, sitFolk, cow, sheep, flagTexture, grassTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- key word times ----------------
  const w5000 = wAt(/^5|thousand/i, 0, 0.05), wTree = wAt(/tree/i, 0, 3.0), wGales = wAt(/gales/i, 0, 4.0);
  const wHut = wAt(/hut/i, 1, 2.2), wHome = wAt(/home/i, 1, 3.0);
  const wTimber = wAt(/timber/i, 2, 1.8), wFlat = wAt(/flattens/i, 2, 3.0);
  const wTwist = wAt(/twist/i, 3, 0.5), wFlag = wAt(/flagstone/i, 3, 2.0), wSplits = wAt(/splits/i, 3, 2.8);
  const wStack = wAt(/stack/i, 4, 0.1), wWall = wAt(/wall/i, 4, 2.6);
  const wBox = wAt(/box/i, 5, 1.2), wWind = wAt(/wind/i, 5, 3.4);
  const wFix = wAt(/fix/i, 6, 0.4), wMound = wAt(/mound/i, 6, 1.8), wShells = wAt(/shells/i, 6, 3.0);
  const wBlanket = wAt(/blanket/i, 7, 2.0), wHeat = wAt(/heat/i, 7, 2.6);
  const wNeigh = wAt(/neigh/i, 8, 1.0), wStorm = wAt(/storm/i, 8, 2.6);
  const wRoof9 = wAt(/roof/i, 9, 0.4), wCovered = wAt(/covered/i, 9, 2.2);
  const wWood = wAt(/wood/i, 10, 1.4), wSlabs10 = wAt(/slabs/i, 10, 3.2);
  const wBeds = wAt(/beds/i, 11, 1.2), wStorage = wAt(/storage/i, 11, 3.0);
  const wDoor = wAt(/door/i, 12, 0.8), wDresser = wAt(/dresser/i, 12, 2.6);
  const wWrong = wAt(/wrong/i, 13, 1.8), wPops = wAt(/pops/i, 13, 2.6);
  const wHearth = wAt(/hearth/i, 14, 0.6), wDrains = wAt(/drains/i, 14, 2.3);
  const wGone = wAt(/gone/i, 15, 0.8), wProb = wAt(/probably/i, 15, 1.6), wWhale = wAt(/whalebone/i, 15, 2.4);
  const wBuries = wAt(/buries/i, 16, 1.8), w1850 = wAt(/1850|eighteen/i, 16, 3.4), wStrips = wAt(/strips/i, 16, 4.2);
  const wStone17 = wAt(/stone/i, 17, 0.8), wPyr = wAt(/pyramids/i, 17, 3.6);

  // ---------------- palette + materials ----------------
  const FLAG = [0xa9aaa6, 0x9a9b98, 0xbab9b2, 0x8c8d8a, 0xa4a198, 0x82847f, 0xb0a998];
  const flagTex = flagTexture(5);
  const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.92, color: 0xffffff });
  const grassTex = grassTexture(3); grassTex.repeat.set(10, 10);
  const terrTex = grassTexture(7); terrTex.repeat.set(60, 60);
  const patchMat = new THREE.MeshStandardMaterial({ map: grassTex, vertexColors: true, roughness: 0.95 });
  const terrMat = new THREE.MeshStandardMaterial({ map: terrTex, vertexColors: true, roughness: 0.95 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6d2a0, roughness: 1, flatShading: true });
  const earthC = new THREE.Color(0x8a6a4c), grassC = new THREE.Color(0xffffff), sandC = new THREE.Color(0xf2dcae), darkGrass = new THREE.Color(0xc8d8b0);

  // ---------------- village layout ----------------
  const A = 2.3, WT = 0.9, WH = 2.0, RR = 1.3, PZ = -4;
  const HS = [{ c: [0, 1.8], door: 0 }, { c: [-8, 1.8], door: 0 }, { c: [-4, -9.8], door: 2 }, { c: [5, -9.8], door: 2 }];
  const PASS = [{ x0: -8.8, x1: 19, z0: PZ - 0.5, z1: PZ + 0.5 }];
  HS.forEach(h => { const [cx, cz] = h.c; const zi = h.door === 0 ? cz - A + 0.2 : cz + A - 0.2; PASS.push({ x0: cx - 0.5, x1: cx + 0.5, z0: Math.min(zi, PZ), z1: Math.max(zi, PZ) }); });
  const sdBox = (x, z, r, pad = 0) => { const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, hx = (r.x1 - r.x0) / 2 + pad, hz = (r.z1 - r.z0) / 2 + pad; const qx = Math.abs(x - cx) - hx, qz = Math.abs(z - cz) - hz; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); };
  // midden mound height. houses: list of house indices; withPass: include passages
  const moundH = (x, z, houses, withPass) => {
    let y = 0, inRoom = false, inPass = false;
    for (const i of houses) {
      const [cx, cz] = HS[i].c;
      const dOut = sdRR(x, z, cx, cz, A + WT, A + WT, RR + WT / 2);
      y = Math.max(y, 1.9 * (1 - sm(0, 7, dOut)));
      if (sdRR(x, z, cx, cz, A, A, RR - WT / 2) < -0.02) inRoom = true;
    }
    if (withPass) PASS.forEach((r, k) => {
      const d = sdBox(x, z, r, 0.6);
      y = Math.max(y, 1.2 * (1 - sm(0, 6, d)));
      if (sdBox(x, z, r) < -0.01) inPass = true;
    });
    // small lumps
    y += 0.08 * (Math.sin(x * 1.3 + z * 0.7) + Math.sin(z * 1.9 - x * 0.6)) * sm(0.2, 1.2, y);
    if (inRoom) return { y: -0.3, earth: true };
    if (inPass) return { y: 0.0, earth: true };
    return { y, earth: false };
  };
  // ---------------- terrain ----------------
  const PX0 = -26, PX1 = 24, PZ0 = -24, PZ1 = 22;
  const distPatch = (x, z) => Math.max(PX0 - x, x - PX1, PZ0 - z, z - PZ1);
  const terrH = (x, z) => {
    const dp = distPatch(x, z);
    if (dp < 0) return -1;
    let y = 0.3 * (Math.sin(x * 0.11 + 1.3) * Math.sin(z * 0.09) + 0.5 * Math.sin(x * 0.27 + z * 0.21)) * sm(0, 10, dp);
    const far = Math.hypot(x, z);
    y += 9 * sm(70, 140, far) * (0.6 + 0.4 * Math.sin(x * 0.03 + z * 0.05)) * sm(-20, 10, z);
    y -= 0.95 * sm(-26, -36, z) + 0.6 * sm(-36, -60, z);
    return y;
  };
  {
    const g = new THREE.PlaneGeometry(300, 300, 300, 300); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = terrH(x, z); p.setY(i, y);
      const c = z < -25 ? sandC.clone().lerp(grassC, sm(-27, -25, z)) : grassC.clone().lerp(darkGrass, 0.5 + 0.5 * Math.sin(x * 0.2 + z * 0.13));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, terrMat); m.receiveShadow = true; scene.add(m);
  }
  const patchGeo = (fn) => {
    const nx = (PX1 - PX0) * 4, nz = (PZ1 - PZ0) * 4;
    const g = new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((PX0 + PX1) / 2, 0, (PZ0 + PZ1) / 2);
    const p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = fn(x, z); p.setY(i, r.y);
      const c = r.earth ? earthC : grassC.clone().lerp(darkGrass, 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.4));
      col.push(c.r, c.g, c.b);
    }
    g.computeVertexNormals(); { const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.38 * Math.pow(Math.max(0, n.getY(i)), 2); col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k; } } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  };
  const geoFlat = patchGeo(() => ({ y: 0, earth: false }));
  const geoH1 = patchGeo((x, z) => moundH(x, z, [0], false));
  const geoVil = patchGeo((x, z) => moundH(x, z, [0, 1, 2, 3], true));
  const patch = new THREE.Mesh(geoFlat, patchMat); patch.receiveShadow = true; scene.add(patch);
  // sand dune that buries the village (S16)
  const VC = V3(-1.5, 0, -4);
  const sandGeo = patchGeo((x, z) => { const d = Math.hypot((x - VC.x) / 1.25, z - VC.z); return { y: (3.1 + 0.35 * Math.sin(x * 0.9 + z * 0.4) + 0.2 * Math.sin(z * 1.7 - x * 0.5)) * (1 - sm(7, 19, d)) - 0.02, earth: false }; });
  const sandDune = new THREE.Mesh(sandGeo, sandMat); sandDune.castShadow = true; sandDune.receiveShadow = true; scene.add(sandDune);

  // sea + foam
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x4f8fa8, roughness: 0.3, metalness: 0.15 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.45; scene.add(sea);
  const NF = 90, foamM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), NF); foamM.frustumCulled = false; scene.add(foamM);
  const rF = rng(9), foam = []; for (let k = 0; k < NF; k++) foam.push({ x: -90 + rF() * 180, z: rF(), w: 4 + rF() * 10, sp: 0.6 + rF() * 0.5 });
  const fo = new THREE.Object3D();
  const setFoam = t => { foam.forEach((f, k) => { const u = (f.z + t * 0.08 * f.sp) % 1; const z = lerp(-62, -32.5, u); fo.position.set(f.x, -0.43 + 0.05 * Math.sin(t * 2 + k), z); fo.scale.set(f.w * (1 - 0.5 * u), 0.08, 0.5 + u * 0.6); fo.updateMatrix(); foamM.setMatrixAt(k, fo.matrix); }); foamM.instanceMatrix.needsUpdate = true; };

  // grass tufts + rocks (outside the village mound; dense strip along the hook run)
  const tufts = [], rT = rng(4);
  const tuftOK = (x, z) => sdRR(x, z, VC.x, VC.z, 13, 11, 4) > 6 && z > -25;
  for (let k = 0; k < 2600; k++) {
    const x = -60 + rT() * 120, z = -25 + rT() * 70; if (!tuftOK(x, z)) continue;
    const h = 0.25 + rT() * 0.35; tufts.push({ p: [x, terrH(x, z) < -0.5 ? h / 2 : Math.max(0, terrH(x, z)) + h / 2, z], s: [0.18 + rT() * 0.2, h, 0.18 + rT() * 0.2], ry: rT() * 3, rz: (rT() - 0.5) * 0.4, c: [0x6e9a48, 0x87a85a, 0x9db46a, 0x5e8a40][Math.floor(rT() * 4)] });
  }
  for (let k = 0; k < 900; k++) { const x = -32 + rT() * 64, z = -19.6 + rT() * 3.4; const h = 0.3 + rT() * 0.5; tufts.push({ p: [x, h / 2, z], s: [0.16 + rT() * 0.2, h, 0.16 + rT() * 0.2], ry: rT() * 3, rz: (rT() - 0.5) * 0.5, c: [0x6e9a48, 0x87a85a, 0x9db46a, 0xb8b070][Math.floor(rT() * 4)] }); }
  const tuftGeo = new THREE.ConeGeometry(0.5, 1, 4); tuftGeo.translate(0, 0, 0);
  const tuftM = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), tufts.length);
  { const o = new THREE.Object3D(), c = new THREE.Color(); tufts.forEach((q, i) => { o.position.set(...q.p); o.rotation.set(0, q.ry, q.rz); o.scale.set(...q.s); o.updateMatrix(); tuftM.setMatrixAt(i, o.matrix); tuftM.setColorAt(i, c.set(q.c)); }); tuftM.instanceColor.needsUpdate = true; }
  tuftM.castShadow = true; tuftM.receiveShadow = true; scene.add(tuftM);
  const rocks = [];
  for (let k = 0; k < 160; k++) { const x = -70 + rT() * 140, z = -34 + rT() * 70; if (!(z < -25.5 || tuftOK(x, z)) || (z > -20 && z < -15)) continue; const s = 0.3 + rT() * 0.9; rocks.push({ p: [x, Math.max(-0.4, terrH(x, z) < -0.5 ? 0 : terrH(x, z)) + s * 0.15, z], s: [s * 1.4, s * 0.4, s], ry: rT() * 3, c: FLAG[Math.floor(rT() * FLAG.length)] }); }
  instBoxes(scene, flagMat, rocks);

  // ---------------- walls (instanced flagstone slabs) ----------------
  const bo = new THREE.Object3D();
  const houses = HS.map((h, i) => {
    const list = roomSlabs(h.c[0], h.c[1], { a: A, t: WT, h: WH, r: RR, door: h.door, seed: 11 + i * 7, cols: FLAG });
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), flagMat, list.length); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    const c = new THREE.Color(); list.forEach((q, k) => m.setColorAt(k, c.set(q.c))); m.instanceColor.needsUpdate = true;
    return { list, m };
  });
  const setSlab = (m, k, q, f, src) => {
    if (f <= 0.001) { bo.position.set(0, -60, 0); bo.scale.setScalar(0.0001); bo.updateMatrix(); m.setMatrixAt(k, bo.matrix); return; }
    let [x, y, z] = q.p;
    if (f < 1 && src) { const e = ease.out(f); x = lerp(src[0], x, e); z = lerp(src[2], z, e); y = lerp(src[1], y, e) + Math.sin(e * Math.PI) * 1.2; }
    bo.position.set(x, y, z); bo.rotation.set(0, q.ry + (1 - Math.min(1, f)) * 2.5, 0); bo.scale.set(...q.s); bo.updateMatrix(); m.setMatrixAt(k, bo.matrix);
  };
  houses.forEach(H => { H.list.forEach((q, k) => setSlab(H.m, k, q, 1)); H.m.instanceMatrix.needsUpdate = true; });
  // passage walls + lintels
  const conX = { s: [0, -8], n: [-4, 5] };   // connectors on the south (+z) side / north (-z) side of the main passage
  const pw = [];
  pw.push(...lineSlabs(-9.4, PZ + 0.8, 11, PZ + 0.8, { seed: 5, cols: FLAG, skip: x => conX.s.some(c => Math.abs(x - c) < 0.95) }));
  pw.push(...lineSlabs(-9.4, PZ - 0.8, 11, PZ - 0.8, { seed: 6, cols: FLAG, skip: x => conX.n.some(c => Math.abs(x - c) < 0.95) }));
  pw.push(...lineSlabs(-9.1, PZ - 0.5, -9.1, PZ + 0.5, { seed: 7, cols: FLAG }));
  HS.forEach((h, i) => { const [cx, cz] = h.c; const zf = h.door === 0 ? cz - A - WT + 0.1 : cz + A + WT - 0.1, zp = h.door === 0 ? PZ + 1.05 : PZ - 1.05; for (const s of [-1, 1]) pw.push(...lineSlabs(cx + s * 0.8, zf, cx + s * 0.8, zp, { seed: 20 + i * 3 + s, cols: FLAG })); });
  const passM = instBoxes(scene, flagMat, pw);
  const lintMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.92, color: 0xc8c6be, transparent: true, opacity: 1 });
  const lints = [];
  for (let x = -9.0; x < 11; x += 0.56) lints.push({ p: [x, 1.36, PZ], s: [0.52, 0.12, 2.25], o: (x + 9) / 20 });
  HS.forEach(h => { const [cx, cz] = h.c; const z0 = h.door === 0 ? cz - A - WT + 0.2 : PZ - 1.15, z1 = h.door === 0 ? PZ + 1.15 : cz + A + WT - 0.2; for (let z = z0 + 0.28; z < z1; z += 0.56) lints.push({ p: [cx, 1.36, z], s: [2.25, 0.12, 0.52], o: 0.5 + (cx + 9) / 40 + Math.abs(z - PZ) / 30 }); });
  lints.forEach(q => (q.c = FLAG[Math.floor(rT() * FLAG.length)]));
  const lintM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lintMat, lints.length); lintM.castShadow = true; lintM.receiveShadow = true; lintM.frustumCulled = false; scene.add(lintM);
  { const c = new THREE.Color(); lints.forEach((q, k) => lintM.setColorAt(k, c.set(q.c))); lintM.instanceColor.needsUpdate = true; }
  const setLints = (fn) => { lints.forEach((q, k) => { const f = fn(q, k); if (f <= 0.001) { bo.position.set(0, -60, 0); bo.scale.setScalar(0.0001); } else { bo.position.set(q.p[0], q.p[1] + (1 - ease.out(f)) * 3.5, q.p[2]); bo.rotation.set(0, (1 - f) * 0.6, 0); bo.scale.set(...q.s); } bo.updateMatrix(); lintM.setMatrixAt(k, bo.matrix); }); lintM.instanceMatrix.needsUpdate = true; };
  // room + passage floors
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x6e5c4a, roughness: 1 });
  HS.forEach(h => { const sh = new THREE.Shape(); const a = A - 0.05, r = RR - WT / 2; sh.moveTo(-a + r, -a); sh.lineTo(a - r, -a); sh.quadraticCurveTo(a, -a, a, -a + r); sh.lineTo(a, a - r); sh.quadraticCurveTo(a, a, a - r, a); sh.lineTo(-a + r, a); sh.quadraticCurveTo(-a, a, -a, a - r); sh.lineTo(-a, -a + r); sh.quadraticCurveTo(-a, -a, -a + r, -a); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, floorMat); m.position.set(h.c[0], 0.02, h.c[1]); m.receiveShadow = true; scene.add(m); h.floor = m; });

  // ---------------- furniture (local frame: door at -z) ----------------
  const furn = HS.map((h, i) => {
    const g = new THREE.Group(); g.position.set(h.c[0], 0, h.c[1]); g.rotation.y = h.door === 0 ? 0 : Math.PI; scene.add(g);
    const pieces = [];
    const P = (size, pos, col = FLAG[(pieces.length * 3 + i) % FLAG.length]) => { const m = kit.box(g, size, 0, pos, { material: flagMat }); m.material = flagMat; m.userData.home = m.position.clone(); m.userData.col = col; pieces.push(m); return m; };
    // hearth kerb
    P([1.1, 0.18, 0.12], [0, 0, -0.45]); P([1.1, 0.18, 0.12], [0, 0, 0.65]); P([0.12, 0.18, 1.1], [-0.55, 0, 0.1]); P([0.12, 0.18, 1.1], [0.55, 0, 0.1]);
    // box beds (east + west) with corner pillars
    const beds = [];
    for (const s of [-1, 1]) {
      const bx = s * 1.75;
      P([0.1, 0.6, 1.9], [s * 1.3, 0, 0.2]); P([0.9, 0.6, 0.1], [bx, 0, -0.75]); P([0.9, 0.6, 0.1], [bx, 0, 1.15]);
      P([0.2, 1.25, 0.2], [s * 1.3, 0, -0.75]); P([0.2, 1.25, 0.2], [s * 1.3, 0, 1.15]);
      const bed = kit.box(g, [0.72, 0.32, 1.75], 0x7a5a5e, [bx, 0, 0.2]); bed.userData.home = bed.position.clone(); beds.push(bed);
    }
    // dresser: 3 pillars + 3 shelves against the back wall
    const dresser = [];
    for (const x of [-0.85, 0, 0.85]) dresser.push(P([0.14, 1.32, 0.42], [x, 0, 2.02]));
    for (const y of [0.42, 0.86, 1.3]) dresser.push(P([1.95, 0.08, 0.5], [0, y, 2.02]));
    const pots = [];
    [[-0.45, 0.5], [0.4, 0.5], [-0.5, 0.94], [0.45, 0.94], [0.0, 1.38], [-0.6, 1.38]].forEach(([x, y], k) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.2 + (k % 2) * 0.06, 10), kit.mat([0xa0663e, 0x8a5a3a, 0xb07a4a][k % 3])); m.position.set(x, y + 0.11, 2.0); m.castShadow = true; g.add(m); m.userData.home = m.position.clone(); pots.push(m); });
    // stone storage boxes in the floor
    for (const [x, z] of [[-1.6, -1.6], [-0.85, 1.42]]) { P([0.5, 0.3, 0.06], [x, -0.1, z - 0.22]); P([0.5, 0.3, 0.06], [x, -0.1, z + 0.22]); P([0.06, 0.3, 0.44], [x - 0.22, -0.1, z]); P([0.06, 0.3, 0.44], [x + 0.22, -0.1, z]); const wq = kit.box(g, [0.38, 0.02, 0.38], 0x4a6a7a, [x, 0.1, z]); wq.material = kit.mat(0x4a6a7a, { roughness: 0.2 }); }
    // ash + fire
    const ash = kit.box(g, [0.95, 0.03, 0.95], 0x3a3430, [0, 0, 0.1]);
    const flames = [];
    for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.09 + (k % 3) * 0.03, 0.45, 6), new THREE.MeshBasicMaterial({ color: [0xffc24a, 0xff8a2a, 0xffdf7a][k % 3] })); f.position.set(Math.sin(k * 2.4) * 0.2, 0.25, 0.1 + Math.cos(k * 2.4) * 0.2); g.add(f); flames.push(f); }
    const fireLight = new THREE.PointLight(0xffa050, 0, 7, 1.4); fireLight.position.set(0, 0.9, 0.1); g.add(fireLight);
    return { g, pieces, beds, dresser, pots, flames, fireLight };
  });
  const F1 = furn[0];
  // drain under H1's floor: channel + water + capstones
  const drainG = new THREE.Group(); drainG.position.set(0, 0, 1.8); scene.add(drainG);
  const DZ = -1.2;
  kit.box(drainG, [3.4, 0.09, 0.06], 0x6e6250, [0.35, 0, DZ - 0.13]); kit.box(drainG, [3.4, 0.09, 0.06], 0x6e6250, [0.35, 0, DZ + 0.13]);
  const drainWater = kit.box(drainG, [3.4, 0.02, 0.2], 0, [0.35, 0.03, DZ], { material: new THREE.MeshStandardMaterial({ color: 0x3a6a8a, roughness: 0.15, emissive: 0x10304a, emissiveIntensity: 0.5 }) });
  const caps = []; for (let k = 0; k < 9; k++) { const m = kit.box(drainG, [0.36, 0.06, 0.36], 0, [-1.2 + k * 0.38, 0.09, DZ], { material: flagMat }); m.userData.home = m.position.clone(); caps.push(m); }
  const drops = puffs(scene, 26, 0x9fd4ff, { geo: new THREE.SphereGeometry(0.035, 6, 5), emissive: 0x3a8ad0, ei: 0.6 });
  // roof (S15) over H1: whalebone ribs, driftwood purlins, turf
  const roofG = new THREE.Group(); roofG.position.set(0, 0, 1.8); scene.add(roofG);
  const ribs = [], purl = [], turfs = [];
  const boneMat = kit.mat(0xeee6d2, { roughness: 0.6 });
  for (let k = 0; k < 5; k++) {
    const x = -1.6 + k * 0.8, pts = []; for (let j = 0; j <= 12; j++) { const a = j / 12 * Math.PI; pts.push(new THREE.Vector3(x, 1.9 + Math.sin(a) * 1.1, -Math.cos(a) * 2.5)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07, 6), boneMat); m.castShadow = true; roofG.add(m); ribs.push(m);
  }
  for (let k = 0; k < 7; k++) { const a = (k + 0.5) / 7 * Math.PI; const m = kit.rod(roofG, [-2.2, 1.95 + Math.sin(a) * 1.1, -Math.cos(a) * 2.5], [2.2, 1.95 + Math.sin(a) * 1.1, -Math.cos(a) * 2.5], 0.06, 0x8a7458); purl.push(m); }
  const turfMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xb8d090, roughness: 1 });
  for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const a = (j + 0.5) / 8 * Math.PI; const m = kit.box(roofG, [0.82, 0.14, 0.95], 0, [0, 0, 0], { material: turfMat, center: true }); m.userData.home = [-2.05 + i * 0.82, 2.0 + Math.sin(a) * 1.15, -Math.cos(a) * 2.6]; m.userData.rx = -(a - Math.PI / 2); m.userData.o = (j * 6 + i) / 48; turfs.push(m); }

  // ---------------- naive hut (S1-S2) ----------------
  const HUT = V3(-34, 0, 8); HUT.y = Math.max(0, terrH(HUT.x, HUT.z));
  const hutG = new THREE.Group(); hutG.position.copy(HUT); scene.add(hutG);
  const hutParts = [];
  const woodC = [0x9a6e44, 0x8a6038, 0xa87a4c];
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.3) continue; const m = kit.box(hutG, [0.5, 1.6, 0.1], woodC[k % 3], [Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5]); m.rotation.y = a + Math.PI / 2; hutParts.push(m); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const m = kit.rod(hutG, [Math.cos(a) * 1.6, 1.55, -Math.sin(a) * 1.6], [0, 3.3, 0], 0.06, 0x7a5434); hutParts.push(m); }
  const thatch = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.6, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8a860, roughness: 1, side: THREE.DoubleSide, flatShading: true })); thatch.position.y = 2.4; thatch.castShadow = true; hutG.add(thatch); hutParts.push(thatch);
  hutParts.forEach((m, k) => { m.userData.p0 = m.position.clone(); m.userData.r0 = m.rotation.clone(); const r = rng(100 + k); m.userData.v = [3 + r() * 5, 2 + r() * 4, (r() - 0.5) * 4]; m.userData.w = [(r() - 0.5) * 8, (r() - 0.5) * 8, (r() - 0.5) * 8]; });

  // ---------------- flagstone outcrop on the shore (S3) ----------------
  const SH = V3(16, 0, -27.5); SH.y = Math.max(-0.4, terrH(SH.x, SH.z));
  const strata = [], rS = rng(33);
  for (let L = 0; L < 9; L++) for (let k = 0; k < 4; k++) { const w = 2.6 - L * 0.18 + rS() * 0.4; strata.push({ p: [SH.x - 1.6 + k * 1.1 + (rS() - 0.5) * 0.3 + L * 0.06, SH.y + L * 0.13 + 0.06, SH.z + (rS() - 0.5) * 0.3 - L * 0.05], s: [w * 0.5, 0.12, 1.9 - L * 0.08], ry: (rS() - 0.5) * 0.08, c: FLAG[Math.floor(rS() * FLAG.length)] }); }
  const strataM = instBoxes(scene, flagMat, strata);
  const topY = SH.y + 9 * 0.13;
  const bigSlab = kit.box(scene, [1.6, 0.11, 1.15], 0, [0, 0, 0], { material: flagMat, center: true });
  const crack = kit.box(scene, [1.66, 0.025, 1.2], 0x2a2018, [SH.x + 0.2, topY - 0.005, SH.z - 0.3], { center: true });
  const lever = kit.rod(scene, [0, 0, 0], [0, 1.9, 0], 0.04, 0x6a4a2a);
  const chips = puffs(scene, 18, 0xb8a88e, { geo: new THREE.BoxGeometry(0.06, 0.03, 0.05) });
  // slab pile beside H1 (S4)
  const PILE = V3(5.6, 0, -2.6);
  const pileL = []; for (let L = 0; L < 7; L++) for (let k = 0; k < 2; k++) pileL.push({ p: [PILE.x + k * 0.8 + (rS() - 0.5) * 0.1, L * 0.14 + 0.07, PILE.z + (rS() - 0.5) * 0.15], s: [0.75, 0.12, 0.5], ry: (rS() - 0.5) * 0.3, c: FLAG[Math.floor(rS() * FLAG.length)] });
  const pileM = instBoxes(scene, flagMat, pileL);

  // midden scatter (S6-S7): shells, bones, ash patches on H1's mound
  const shells = [], bones = [], ashes = [], rM = rng(51);
  for (let k = 0; k < 700; k++) {
    const a = rM() * Math.PI * 2, R = 3.3 + rM() * 4.0, x = Math.sin(a) * R * 1.05, z = 1.8 + Math.cos(a) * R; if (Math.abs(x) < 1.2 && z < 0) continue;
    const y = moundH(x, z, [0], false).y; if (y < 0.1) continue;
    const kind = rM();
    if (kind < 0.62) shells.push({ p: [x, y + 0.03, z], s: [0.1 + rM() * 0.08, 0.05, 0.08 + rM() * 0.06], ry: rM() * 3, rx: (rM() - 0.5) * 0.6, c: [0xf4efe4, 0xe8dcc8, 0xd8c8b8, 0x4a5868][Math.floor(rM() * 4)] });
    else if (kind < 0.82) bones.push({ p: [x, y + 0.04, z], s: [0.36 + rM() * 0.3, 0.06, 0.06], ry: rM() * 3, c: 0xeee6d0 });
    else ashes.push({ p: [x, y + 0.01, z], s: [0.5 + rM() * 0.6, 0.02, 0.4 + rM() * 0.5], ry: rM() * 3, c: [0x5a5450, 0x6e6864, 0x48423e][Math.floor(rM() * 3)] });
  }
  const midG = new THREE.Group(); scene.add(midG);
  instBoxes(midG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), shells, false);
  instBoxes(midG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), bones, false);
  instBoxes(midG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), ashes, false);

  // ---------------- people + animals ----------------
  const TUN = [0x8a6a48, 0x6e5a44, 0xa08058, 0x7a6450, 0x5e6a58];
  const hookFolk = [0, 1, 2].map(k => folk(kit, scene, TUN[k], k * 1.7));
  const cows = [0, 1, 2].map(k => cow(kit, scene, [0x5a3a2a, 0x3a2a22, 0x7a5a3a][k], k * 1.3));
  const sheepH = [0, 1, 2, 3, 4].map(k => sheep(kit, scene, k * 0.9));
  const hutGuy = folk(kit, scene, TUN[0], 0.4);
  const potM = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 10), kit.mat(0xa0663e)); potM.castShadow = true; scene.add(potM);
  const slabGuy = folk(kit, scene, TUN[1], 0.9);
  const builder = folk(kit, scene, TUN[2], 1.2);
  const carry = kit.box(scene, [0.7, 0.11, 0.45], 0, [0, 0, 0], { material: flagMat, center: true });
  const walker = folk(kit, scene, TUN[3], 0.3);
  const fam1 = [folk(kit, scene, TUN[0], 2.1), folk(kit, scene, TUN[4], 0.6), folk(kit, scene, TUN[2], 1.4)];
  const fam2 = [folk(kit, scene, TUN[1], 0.2), folk(kit, scene, TUN[3], 1.1), folk(kit, scene, TUN[4], 2.6)];
  fam2.forEach(v => v.scale.setScalar(0.95));

  // ---------------- Gus ----------------
  const GS = 0.3;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const DEBUG_GUS = false;   // true: paint Gus flat magenta for framing measurements (keep false)
  if (DEBUG_GUS) gus.traverse(o => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: 0xff00ff }); });
  const GSF = 0.32;   // final-shot scale
  const GF = V3(0.7, 2.08, 4.55);   // final Gus spot: on top of H1's south wall
  const gc = GF.clone().add(V3(0, 0.6 * GSF, 0));
  const finalCam = u => { const d = lerp(3.2, 2.45, u), a = lerp(1.3, 0.25, u); return { a, pos: [gc.x + Math.sin(a) * d, gc.y + lerp(0.75, 0.55, u), gc.z + Math.cos(a) * d] }; };
  // Gus route S13: flutters west along the covered passage, then into H2 and lands on its hearth kerb
  const gusPts = [V3(1.2, 0.55, PZ), V3(-8, 0.55, PZ), V3(-8, 0.6, -0.6), V3(-8, 0.18, 1.3)];
  const pathAt = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); L.push(d); tot += d; } let s = clamp(f) * tot; for (let i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) { const k = clamp(s / L[i]); const p = pts[i].clone().lerp(pts[i + 1], k); const d = pts[i + 1].clone().sub(pts[i]); return { p, h: Math.atan2(-d.z, d.x) }; } s -= L[i]; } };
  const walkPts = [V3(0, 0, -0.6), V3(0, 0, PZ), V3(5, 0, PZ), V3(5, 0, -7.0)];

  // ---------------- particles ----------------
  const rain = particleCloud(scene, 900, [0xdfe8f2, 0xc8d4e2, 0xffffff], 5, new THREE.BoxGeometry(0.02, 0.45, 0.02));
  const streaks = []; const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  for (let k = 0; k < 46; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.035, 0.035), streakMat); scene.add(m); streaks.push(m); }
  const debris = puffs(scene, 30, 0xb8b070, { geo: new THREE.BoxGeometry(0.12, 0.02, 0.06) });
  const coldArrows = []; const coldMat = new THREE.MeshBasicMaterial({ color: 0x5ab0ff });
  for (let k = 0; k < 10; k++) { const g = new THREE.Group(); kit.rod(g, [0, 0, 0], [1.3, 0, 0], 0.06, 0, { material: coldMat }); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 8), coldMat); hd.rotation.z = -Math.PI / 2; hd.position.x = 1.45; g.add(hd); scene.add(g); coldArrows.push(g); }
  const warmMotes = puffs(scene, 50, 0xffb050, { geo: new THREE.OctahedronGeometry(0.07, 0), emissive: 0xff8a2a, ei: 1.2 });
  const roomGlow = new THREE.PointLight(0xffa050, 0, 8, 1.3); roomGlow.position.set(0, 1.2, 1.8); scene.add(roomGlow);
  const sandPuffs = puffs(scene, 60, 0xe6d2a0, { opacity: 0.85 });
  const smoke = puffs(scene, 20, 0xb0aaa4, { opacity: 0.6 });
  const pieceTrail = puffs(scene, 20, 0xc8b89a, { geo: new THREE.BoxGeometry(0.05, 0.05, 0.05) });

  // drifting low clouds (S18-S19)
  const clouds = puffs(scene, 40, 0xfff2e2, { geo: new THREE.IcosahedronGeometry(1, 0), opacity: 0.92 });
  // ---------------- skies ----------------
  const stormTex = gradTex([[0, '#5e6874'], [0.55, '#9aa4ae'], [1, '#c4cad0']]);
  let dayBg = null;

  // ---------------- HUD overlays ----------------
  const hud = [];
  const addHud = (text, ox, oy, a, b, h = 0.95, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color }); hud.push({ s, ox, oy, a, b }); return s; };
  addHud('5,000 YEARS AGO', 0, 0.74, w5000 + 0.05, T1(0) + 0.1, 0.95, '#ffe2b8');
  addHud('BARELY A TREE', 0, -0.7, wTree - 0.1, T1(0) + 0.1, 0.9, '#ffffff');
  addHud('WOODEN HUT', 0, 0.74, wHut - 0.1, T1(1) + 0.1, 1.0, '#ffe2b8');
  addHud('NO TIMBER', 0, 0.74, wTimber - 0.05, T1(2) + 0.1, 1.0, '#ffd2c2');
  addHud('FLATTENED!', 0, -0.7, wFlat, T1(2) + 0.1, 1.05, '#ffffff');
  addHud('FLAGSTONE', 0, 0.74, wFlag - 0.1, T1(3) + 0.1, 1.05, '#ffe2b8');
  addHud('SPLITS INTO SLABS', 0, -0.7, wSplits - 0.05, T1(3) + 0.1, 0.85, '#ffffff');
  addHud('STACKED SLABS', 0, 0.74, wStack + 0.3, T1(4) + 0.1, 1.0, '#ffe2b8');
  addHud('WIND GETS IN', 0, 0.74, wBox - 0.1, T1(5) + 0.1, 1.0, '#cfe9ff');
  addHud('MIDDEN MOUND', 0, 0.74, wMound - 0.1, T1(6) + 0.1, 1.0, '#ffe2b8');
  addHud('SHELLS · BONES · ASH', 0, -0.7, wShells - 0.1, T1(6) + 0.1, 0.78, '#ffffff');
  addHud('LIKE A BLANKET', 0, 0.74, wBlanket - 0.4, T1(7) + 0.1, 0.95, '#ffc890');
  addHud('HEAT STAYS IN', 0, -0.7, wHeat - 0.1, T1(7) + 0.1, 0.9, '#ffffff');
  addHud('OUT IN THE STORM', 0, 0.74, wStorm - 0.6, T1(8) + 0.1, 0.9, '#cfe9ff');
  addHud('COVERED PASSAGES', 0, 0.74, wCovered - 0.3, T1(9) + 0.1, 0.9, '#ffe2b8');
  addHud('NO WOOD', 0, 0.74, wWood - 0.05, T1(10) + 0.1, 1.0, '#ffd2c2');
  addHud('ALL STONE', 0, -0.7, wSlabs10 - 0.3, T1(10) + 0.1, 1.0, '#ffffff');
  addHud('BOX BEDS', 0, 0.74, wBeds - 0.1, T1(11) + 0.1, 1.0, '#ffe2b8');
  addHud('STORAGE BOXES', 0, -0.7, wStorage - 0.1, T1(11) + 0.1, 0.9, '#ffffff');
  addHud('STONE DRESSER', 0, 0.74, wDresser - 0.1, T1(12) + 0.1, 1.0, '#ffe2b8');
  addHud('CENTRAL HEARTH', 0, 0.74, wHearth - 0.05, T1(14) + 0.1, 0.95, '#ffc890');
  addHud('DRAINS', 0, -0.7, wDrains - 0.05, T1(14) + 0.1, 1.0, '#bfe6ff');
  addHud('PROBABLY TURF', 0, 0.74, wProb - 0.1, T1(15) + 0.1, 0.95, '#c8f0a8');
  addHud('WHALEBONE + DRIFTWOOD', 0, -0.7, wWhale - 0.1, T1(15) + 0.1, 0.72, '#ffffff');
  addHud('BURIED IN SAND', 0, 0.74, wBuries - 0.1, T1(16) + 0.1, 0.95, '#ffe2b8');
  addHud('1850 STORM', 0, -0.7, w1850 - 0.1, T1(16) + 0.1, 1.0, '#ffffff');
  addHud('STONE AGE VILLAGE', 0, 0.74, wStone17 - 0.1, T1(17) + 0.1, 0.9, '#ffe2b8');
  addHud('OLDER THAN THE PYRAMIDS', 0, -0.7, wPyr - 0.5, T1(17) + 0.1, 0.72, '#ffffff');
  addHud('SKARA BRAE', 0, 0.78, T0(18) + 0.5, T1(18) + 0.1, 1.25, '#fff4e0');
  addHud('Stone Age village · Orkney', 0, 0.38, T0(18) + 1.0, T1(18) + 0.1, 0.72, '#ffe2b8');
  const bGus = kit.bubble(scene, 'Wrong house!', [0, 0, 0], 0.32);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.28);
  const BG = { a: wPops + 0.25, b: T1(13) + 0.1 }, BN = { a: T0(19) + 0.35, b: 1e9 };

  // ---------------- per-frame state ----------------
  let curSi = 0;
  const hookX = t => -27 + t * 5.6;
  const zero = o => { o.position.set(0, -80, 0); };
  on(t => {
    const si = sidx(t); curSi = si;
    const goldK = prog(t, T0(18) - 0.2, 1.4, ease.inOut);
    setGolden(goldK);
    // counter the warm golden light so the flagstone still reads grey (S18-S19)
    flagMat.color.set(0xffffff).lerp(new THREE.Color(0xb4c4d8), goldK); flagMat.emissive.set(0x000000).lerp(new THREE.Color(0x2a3038), goldK); lintMat.color.set(0xc8c6be).lerp(new THREE.Color(0xa8b8cc), goldK); lintMat.emissive.set(0x000000).lerp(new THREE.Color(0x2a3038), goldK);
    const storm = [0, 1, 2, 8, 9, 16].includes(si);
    if (scene.background !== stormTex) dayBg = scene.background;
    scene.background = storm ? stormTex : dayBg;
    if (storm) { scene.fog.color.set(0xb4bcc4); scene.fog.near = 60; scene.fog.far = 420; hemi.intensity = 1.25; sun.intensity = 1.5; sun.color.set(0xdfe6ee); }
    else { scene.fog.near = 260; scene.fog.far = 900; if (goldK <= 0) { sun.color.set(0xfff6e8); scene.fog.color.set(0xf2f6f9); hemi.intensity = 1.5; } sun.intensity = 2.6; }
    const indoor = [10, 11, 12, 14].includes(si);
    if (indoor) hemi.intensity = 1.25;

    // sun focus
    const focus = si === 0 ? [hookX(t), -20] : si <= 2 ? [HUT.x, HUT.z] : si === 3 ? [SH.x, SH.z] : si === 13 ? [-4, -1] : [VC.x, VC.z];
    sun.target.position.set(focus[0], 0, focus[1]);
    const sx = 120 + 120 * goldK, sy = 200 - 140 * goldK;
    sun.position.set(focus[0] + sx, sy, focus[1] + 140);

    // ---- ground patch ----
    patch.geometry = si < 6 ? geoFlat : si < 8 ? geoH1 : geoVil;
    const mk = si === 6 ? prog(t, wFix - 0.1, wMound - wFix + 0.9, ease.inOut) : 1;
    patch.scale.y = Math.max(0.001, mk);
    midG.visible = (si === 6 && t > wShells - 0.8) || si === 7;
    midG.scale.set(1, si === 6 ? mk : 1, 1);
    sandDune.visible = si === 16;
    if (si === 16) { const up = prog(t, T0(16) + 0.3, wBuries - T0(16) + 0.6, ease.inOut), dn = prog(t, wStrips - 0.2, 1.1, ease.in); sandDune.scale.y = Math.max(0.001, up * (1 - dn)); }

    // ---- walls ----
    houses.forEach((H, i) => { H.m.visible = i === 0 ? si >= 4 : si >= 8; HS[i].floor.visible = H.m.visible; });
    if (si === 4) {
      const H = houses[0], N = H.list.length, n = prog(t, T0(4) + 0.1, T1(4) - T0(4) - 0.55, ease.linear) * N;
      H.list.forEach((q, k) => setSlab(H.m, k, q, clamp((n - k) / 6), [PILE.x + 0.4, 1.0, PILE.z]));
      H.m.instanceMatrix.needsUpdate = true; H.dirty = true;
    } else if (houses[0].dirty) { const H = houses[0]; H.list.forEach((q, k) => setSlab(H.m, k, q, 1)); H.m.instanceMatrix.needsUpdate = true; H.dirty = false; }
    pileM.visible = si === 4 || si === 5;
    passM.visible = si >= 8;
    lintM.visible = si >= 9;
    if (si === 9) setLints(q => clamp((t - (wRoof9 - 0.2) - q.o * 2.2) / 0.45));
    else if (si >= 10 && !lintM.userData.full) { setLints(() => 1); lintM.userData.full = true; }
    if (si === 9) lintM.userData.full = false;
    lintMat.opacity = si === 13 ? 0.25 : 1; lintMat.depthWrite = si !== 13;

    // ---- furniture ----
    furn.forEach((Fu, i) => {
      const vis = i === 0 ? si >= 10 : si >= 10;
      Fu.g.visible = vis && si !== 16;
      Fu.pieces.forEach((m, k) => {
        if (i === 0 && si === 10) { const f = clamp((t - (T0(10) + 0.3) - k * 0.055) / 0.5); m.visible = f > 0.01; const e = ease.out(f); m.position.set(m.userData.home.x + (1 - e) * Math.sin(k * 2.1) * 2.5, m.userData.home.y + (1 - e) * 3.5, m.userData.home.z + (1 - e) * Math.cos(k * 2.1) * 2.5); m.rotation.set((1 - e) * 2, (1 - e) * 3, 0); }
        else if (m.userData.moved !== false || i === 0) { m.visible = true; m.position.copy(m.userData.home); m.rotation.set(0, 0, 0); }
      });
      Fu.beds.forEach(b => { const k = i === 0 && si === 11 ? prog(t, wBeds - 0.2, 0.6, ease.out) : i === 0 && si === 10 ? 0 : 1; b.visible = k > 0.01; b.scale.y = Math.max(0.01, k); });
      Fu.pots.forEach((p, k) => { const kk = i === 0 && si <= 11 ? 0 : i === 0 && si === 12 ? popK(t, wDoor + k * 0.3, 0.3) : 1; p.visible = kk > 0.01; p.scale.setScalar(Math.max(0.01, kk)); p.position.y = p.userData.home.y + (i === 0 && si === 12 ? (1 - clamp(kk)) * 0.4 : 0); });
      const lit = i === 0 ? (si >= 11 && si !== 13) || si === 10 && t > wSlabs10 : i !== 1 && si >= 17 ? false : false;
      const fireOn = i === 0 ? (si === 12 || si === 14 || si === 11) : false;
      Fu.flames.forEach((f, k) => { f.visible = fireOn; const s = 1 + 0.35 * Math.sin(t * (13 + k * 2) + k) + 0.15 * Math.sin(t * 29 + k); f.scale.set(1, Math.max(0.2, s) * (si === 14 ? 1.25 : 1), 1); });
      Fu.fireLight.intensity = fireOn ? 3.2 * (1 + 0.12 * Math.sin(t * 17)) : 0;
      void lit;
    });
    // drain
    drainG.visible = si === 14;
    if (si === 14) {
      caps.forEach((c, k) => { const f = prog(t, wDrains - 0.6 + k * 0.06, 0.6, ease.out); c.position.set(c.userData.home.x + f * 0.1, c.userData.home.y + f * (0.9 + (k % 3) * 0.12), c.userData.home.z - f * 0.55); c.rotation.set(-f * 1.1, 0, f * 0.2 * (k % 2 ? 1 : -1)); });
      drops.visible = t > wDrains - 0.4;
      drops.userData.update(t, (i, tt) => { const f = ((tt * 0.5 + i / 26) % 1); return [lerp(2.0, -1.3, f), 0.06 + Math.sin(tt * 6 + i) * 0.01, 1.8 + DZ + Math.sin(i * 1.7) * 0.05, 1]; });
    } else drops.visible = false;
    // roof
    roofG.visible = si === 15;
    if (si === 15) {
      ribs.forEach((m, k) => { const f = prog(t, T0(15) + 0.1 + k * 0.12, 0.6, ease.out); m.scale.set(1, Math.max(0.01, f), 1); m.position.y = 1.9 * (1 - f); });
      purl.forEach((m, k) => { const f = prog(t, wWhale - 0.2 + k * 0.08, 0.4, ease.out); m.visible = f > 0.01; m.scale.y = Math.max(0.01, m.userData.len * f); });
      turfs.forEach(m => { const f = prog(t, wProb - 0.6 + m.userData.o * 1.6, 0.35, ease.out); m.visible = f > 0.01; const h = m.userData.home; m.position.set(h[0], h[1] + (1 - f) * 1.8, h[2]); m.rotation.set(m.userData.rx, 0, 0); });
    }

    // ---- hut (S1-S2) ----
    const hutOn = si === 1 || si === 2;
    hutG.visible = hutOn;
    if (hutOn) {
      const k = si === 1 ? popK(t, T0(1) + 0.15, 0.5) : 1;
      hutG.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k));
      const age = t - wFlat;
      hutParts.forEach(m => {
        const U = m.userData;
        if (si === 2 && age > 0) { const a = Math.min(age, 2.5); m.position.set(U.p0.x + U.v[0] * a, Math.max(0.05, U.p0.y + U.v[1] * a - 4.9 * a * a), U.p0.z + U.v[2] * a); m.rotation.set(U.r0.x + U.w[0] * a, U.r0.y + U.w[1] * a, U.r0.z + U.w[2] * a); }
        else { const sh = si === 2 ? 0.04 + 0.05 * prog(t, T0(2), wFlat - T0(2)) : 0; m.position.set(U.p0.x + Math.sin(t * 31 + U.p0.y * 4) * sh, U.p0.y, U.p0.z + Math.cos(t * 27 + U.p0.x * 3) * sh); m.rotation.copy(U.r0); }
      });
      hutG.rotation.z = si === 2 && age < 0 ? Math.sin(t * 9) * 0.025 * prog(t, T0(2), 1.0) : 0;
    }
    hutGuy.visible = hutOn; potM.visible = si === 1;
    if (hutOn) {
      if (si === 1) { const c = prog(t, T0(1) + 0.4, T1(1) - T0(1) - 0.4, ease.inOut); hutGuy.position.set(HUT.x + 0.2, HUT.y, HUT.z + lerp(5.0, 1.6, c)); hutGuy.rotation.y = Math.PI / 2; hutGuy.userData.walk(t, c < 0.98); hutGuy.userData.arms.forEach(a => (a.rotation.z = -1.1)); potM.position.set(hutGuy.position.x, HUT.y + 1.25 + hutGuy.userData.body.position.y, hutGuy.position.z - 0.45); }
      else { const r = prog(t, wFlat - 0.2, T1(2) - wFlat, ease.out); hutGuy.position.set(HUT.x + 1.4 + r * 0.6, HUT.y, HUT.z + 2.6 + r * 3.6); hutGuy.rotation.y = -Math.PI / 2 + 0.4; hutGuy.userData.walk(t, true, 13); hutGuy.userData.arms.forEach(a => (a.rotation.z = Math.PI - 0.3 + Math.sin(t * 13) * 0.2)); }
    }
    // ---- shore (S3) ----
    const s3 = si === 3;
    strataM.visible = s3 || si === 0; bigSlab.visible = s3; lever.visible = s3; slabGuy.visible = s3; crack.visible = s3 && t > wFlag && t < wSplits + 0.1;
    if (s3) {
      const lift = prog(t, wSplits - 0.1, 0.8, ease.out), slide = prog(t, wSplits + 0.5, 0.9, ease.inOut);
      bigSlab.position.set(SH.x + 0.2 + slide * 1.4, topY + 0.06 + lift * 0.35 - slide * 0.25, SH.z - 0.3 + slide * 1.3); bigSlab.rotation.set(lift * 0.35 - slide * 0.25, slide * 0.5, -lift * 0.12);
      slabGuy.position.set(SH.x - 1.4, topY, SH.z + 1.1); slabGuy.rotation.y = -0.5; slabGuy.userData.walk(t, false);
      const pry = Math.sin(clamp((t - T0(3)) / 0.5) * Math.PI) * 0.1 + lift * 0.5;
      slabGuy.userData.arms.forEach(a => (a.rotation.z = -1.2 + pry + Math.sin(t * 6) * 0.08)); slabGuy.userData.body.rotation.z = -0.2 - pry * 0.3;
      const lp = V3(SH.x - 0.7, topY + 0.02, SH.z + 0.2), tip = V3(SH.x - 0.95, topY + 1.5 - pry * 0.6, SH.z + 0.95);
      const d = tip.clone().sub(lp); lever.position.copy(lp); lever.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); lever.scale.y = d.length();
      chips.visible = t > wSplits - 0.2 && t < wSplits + 1.2;
      chips.userData.update(t, (i, tt) => { const a = tt - (wSplits - 0.2); const f = clamp(a / 1.2); return [SH.x - 0.5 + Math.cos(i * 2.4) * f * 1.2, topY + Math.sin(f * Math.PI) * (0.4 + (i % 4) * 0.12), SH.z - 0.3 + Math.sin(i * 2.4) * f * 1.2, 1 - f * 0.5]; });
    } else chips.visible = false;
    // ---- builder (S4) + shiverer (S5) ----
    builder.visible = si === 4 || si === 5; carry.visible = si === 4;
    if (si === 4) {
      builder.position.set(PILE.x - 1.0, 0, PILE.z + 0.9 + Math.sin(t * 1.5) * 0.3); builder.rotation.y = Math.PI * 0.75; builder.userData.walk(t, false);
      const ph = (t * 2.2) % 1; builder.userData.arms.forEach(a => (a.rotation.z = -1.4 + Math.sin(ph * Math.PI * 2) * 0.5)); builder.userData.body.rotation.z = -0.25 + Math.sin(ph * Math.PI * 2) * 0.15;
      carry.position.set(builder.position.x - 0.45, 1.05 + Math.sin(ph * Math.PI * 2) * 0.2, builder.position.z - 0.45); carry.rotation.y = 0.8;
    } else if (si === 5) {
      builder.position.set(-0.6, 0, 1.6); builder.rotation.y = 0.4; sitFolk(builder, 0); builder.userData.legs.forEach(l => (l.rotation.z = Math.PI / 2.2));
      builder.userData.body.position.x = Math.sin(t * 45) * 0.025; builder.userData.arms.forEach((a, k) => { a.rotation.z = -0.4; a.rotation.x = (k ? -1 : 1) * 0.95 + Math.sin(t * 40) * 0.08; });
    }
    // ---- hook folk + cattle (S0), sheep (S0, S17-S19) ----
    const hookOn = si === 0;
    hookFolk.forEach((v, k) => { v.visible = hookOn; if (!hookOn) return; const x = hookX(t) * 0.0 + -14 + t * 1.3 + k * 2.6; v.position.set(x, 0, -21.2 + (k % 2) * 0.9); v.rotation.y = 0; v.userData.walk(t, true, 6.5); v.userData.body.rotation.z = -0.12; });
    cows.forEach((c, k) => { c.visible = hookOn; if (!hookOn) return; c.position.set(-10.5 + t * 1.3 + k * 2.4, 0, -22.4 + (k % 2) * 0.6); c.rotation.y = 0.1 * (k - 1); c.userData.walk(t, 1); });
    sheepH.forEach((s, k) => {
      const vis = hookOn || si >= 17; s.visible = vis; if (!vis) return;
      if (hookOn) { s.position.set(-2 + t * 1.3 + k * 1.3, 0, -20.4 - (k % 3) * 0.5); s.rotation.y = 0; s.userData.walk(t, 1); }
      else { const sp = [[9, 6], [10.5, 4.6], [-12, 7], [8, -14], [-14, -12]][k]; const y = moundH(sp[0], sp[1], [0, 1, 2, 3], true).y; s.position.set(sp[0], Math.max(0, y), sp[1]); s.rotation.y = k * 1.3; s.userData.walk(t * 0.4, 0); }
    });
    // ---- walker (S8 storm, S9 dry) ----
    walker.visible = si === 8 || si === 9;
    if (walker.visible) {
      const f = prog(t, T0(si) + 0.1, T1(si) - T0(si) + 0.3, ease.linear);
      const { p, h } = pathAt(walkPts, f); walker.position.copy(p); walker.rotation.y = h; walker.userData.walk(t, true, si === 8 ? 11 : 8);
      walker.userData.body.rotation.z = si === 8 ? -0.35 : 0; if (si === 8) walker.userData.arms.forEach(a => (a.rotation.z = Math.PI - 0.4));
    }
    // ---- families ----
    fam1.forEach((v, k) => {
      v.visible = [10, 11, 14].includes(si);
      if (!v.visible) return;
      v.userData.walk(t, false);
      if (si === 11 && k === 0) { v.position.set(1.75, 0.32, 1.8 + 0.1); v.rotation.y = Math.PI; sitFolk(v, 0.3); }
      else { const ang = [-2.5, -1.57, -0.6][k]; v.position.set(Math.cos(ang) * 1.0, 0, 1.9 - Math.sin(ang) * 1.0); v.rotation.y = ang + Math.PI; sitFolk(v, 0.06); }
      v.userData.arms.forEach((a, j) => (a.rotation.z = -0.7 + Math.sin(t * 2.2 + k + j) * 0.25));
      v.userData.head.rotation.y = Math.sin(t * 0.9 + k) * 0.3;
    });
    fam2.forEach((v, k) => {
      v.visible = si === 13;
      if (!v.visible) return;
      v.userData.walk(t, false);
      const ang = [-1.0, 0.9, 2.6][k];  // seated round H2's hearth (north side left free for Gus)
      v.position.set(-8 + Math.cos(ang) * 1.05, 0, 1.9 - Math.sin(ang) * 1.05 + 0.25); v.rotation.y = ang + Math.PI; sitFolk(v, 0.06);
      const look = prog(t, wPops + 0.05, 0.25, ease.out);
      const gp = gus.position; const dx = gp.x - v.position.x, dz = gp.z - v.position.z; const want = Math.atan2(-dz, dx) - v.rotation.y;
      v.userData.head.rotation.y = lerp(Math.sin(t * 1.3 + k) * 0.25, Math.atan2(Math.sin(want), Math.cos(want)), look);
      v.userData.arms.forEach((a, j) => (a.rotation.z = -0.8 + (look > 0.5 && j === 0 && k === 1 ? -0.9 : Math.sin(t * 2 + k + j) * 0.2)));
    });
  });

  // ---------------- Gus ----------------
  on(t => {
    const si = curSi;
    gus.visible = false; gus.rotation.set(0, 0, 0); gus.rotation.order = 'XYZ';
    if (si === 13) {
      gus.visible = true; gus.scale.setScalar(GS);
      const f = prog(t, T0(13) + 0.05, wPops - T0(13) - 0.05, ease.linear);
      const { p, h } = pathAt(gusPts, f);
      gus.position.copy(p); gus.rotation.y = h;
      gus.position.y += f < 0.98 ? Math.abs(Math.sin(t * 9)) * 0.12 : 0;
      gus.userData.flap(t, f < 0.995);
      if (f >= 0.995) { const s = popK(t, wPops, 0.3); gus.rotation.y = Math.PI / 2 + 0.6; gus.position.y = 0.18 + Math.abs(Math.sin(t * 4)) * 0.02; gus.scale.setScalar(GS * (0.9 + 0.1 * s)); }
    } else if (si === 19) {
      gus.visible = true; gus.scale.setScalar(GSF);
      const k = prog(t, T0(19) - 0.05, 0.6, ease.out);
      gus.position.set(GF.x + lerp(-0.9, 0, k), GF.y + Math.sin(k * Math.PI) * 0.06, GF.z + lerp(0.25, 0, k));
      gus.rotation.set(0, -0.15 + Math.sin(t * 2.2) * 0.06, 0);
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y = GF.y + Math.abs(Math.sin(t * 3.2)) * 0.012;
    }
    kit.popScale(bGus, t >= BG.a && t < BG.b ? popK(t, BG.a, 0.3) : 0);
    bGus.position.set(-8 + 0.25, 0.85, 1.3 + 0.1);
    kit.popScale(bNext, t >= BN.a ? popK(t, BN.a, 0.3) : 0);
    { const u = clamp((t - T0(19)) / (END - T0(19))), a = finalCam(u).a; bNext.position.set(gc.x + Math.cos(a) * 0.36, gc.y - 0.16, gc.z - Math.sin(a) * 0.36); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    setFoam(t);
    const si = curSi;
    const c = new THREE.Vector3(); cam.getWorldDirection(c);
    const rainOn = [0, 1, 2, 8, 9].includes(si);
    rain.visible = rainOn;
    if (rainOn) { c.multiplyScalar(si === 0 ? 3 : si >= 8 ? 7 : 4).add(cam.position); rain.userData.update(t, c, si === 0 ? 8 : 10, si === 0 ? 0.6 : 1, [si === 0 ? -9 : 5, -12, 1], 0.2); }
    // wind streaks: hook (fast, past camera), hut (S2), through H1 (S5), sand storm (S16)
    streaks.forEach((m, k) => {
      streakMat.color.set(0xffffff); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
      if (si === 0) { m.visible = true; const f = ((t * 1.7 + k * 0.137) % 1); m.position.set(cam.position.x + 9 - f * 18, 0.25 + (k % 7) * 0.32, cam.position.z - 1.2 - ((k * 7) % 10) * 0.4); m.scale.x = 1.3; return; }
      if (si === 2) { m.visible = t > wTimber - 0.6; const f = ((t * 1.4 + k * 0.137) % 1); m.position.set(HUT.x - 5 + f * 10, HUT.y + 0.3 + (k % 9) * 0.32, HUT.z - 1.8 + ((k * 7) % 10) * 0.36); m.scale.x = 1; return; }
      if (si === 5) { m.visible = t > wBox - 0.8; streakMat.color.set(0x5ab0ff); const f = ((t * 0.9 + k * 0.137) % 1); m.position.set(lerp(-6, 6, f), 0.25 + (k % 9) * 0.2, 1.8 - 1.8 + ((k * 7) % 10) * 0.36); m.scale.x = 1; return; }
      if (si === 19) { m.visible = true; const f = ((t * 1.3 + k * 0.173) % 1), fw = new THREE.Vector3(), rt = new THREE.Vector3(); cam.getWorldDirection(fw); rt.setFromMatrixColumn(cam.matrixWorld, 0); const dd = 3.5 + (k % 5) * 0.9; m.position.copy(cam.position).addScaledVector(fw, dd).addScaledVector(rt, (f - 0.5) * dd * 2.4); m.position.y += 0.5 + ((k * 7) % 11) * 0.22; m.lookAt(m.position.clone().add(rt)); m.rotateY(Math.PI / 2); m.scale.set(0.9, 1.4, 1.4); return; }
      if (si === 16) { m.visible = true; streakMat.color.set(0xf2e2b8); const f = ((t * 1.2 + k * 0.137) % 1); m.position.set(VC.x - 16 + f * 32, 0.6 + (k % 9) * 0.45, VC.z - 9 + ((k * 7) % 10) * 1.8); m.scale.x = 2.4; return; }
      m.visible = false;
    });
    debris.visible = si === 0 || si === 2;
    if (debris.visible) debris.userData.update(t, (i, tt) => { const f = ((tt * 0.7 + i / 30) % 1); const base = si === 0 ? [cam.position.x + 7 - f * 14, 0.3 + (i % 5) * 0.25, cam.position.z - 1.5 - (i % 6) * 0.6] : [HUT.x - 4 + f * 9, HUT.y + 0.3 + (i % 6) * 0.35, HUT.z - 1.5 + (i % 7) * 0.5]; return [base[0], base[1] + Math.sin(tt * 5 + i) * 0.2, base[2], 1.2]; });
    // cold arrows (S7) bounce off the mound; warm motes inside
    coldArrows.forEach((g, k) => {
      g.visible = si === 7; if (!g.visible) return;
      const a = k / 10 * Math.PI * 2 + 0.3, f = ((t - T0(7)) * 0.75 + k * 0.37) % 1;
      const R = lerp(12, 6.2, Math.min(1, f / 0.7)) + (f > 0.7 ? (f - 0.7) * 3 : 0);
      g.position.set(Math.sin(a) * R, 1.6 + (k % 3) * 0.4, 1.8 + Math.cos(a) * R);
      g.rotation.set(0, Math.atan2(Math.cos(a), -Math.sin(a)) * 0 - a - Math.PI / 2 + (f > 0.7 ? Math.PI : 0), 0);
      g.scale.setScalar(f > 0.7 ? 1 - (f - 0.7) / 0.3 : 1);
    });
    warmMotes.visible = si === 7;
    warmMotes.userData.update(t, (i, tt) => { const f = ((tt * 0.3 + i / 50) % 1), a = i * 2.39, r = 0.3 + (i % 7) * 0.26; return [Math.sin(a) * r, 0.4 + f * 1.4, 1.8 + Math.cos(a) * r, 1 - f * 0.5]; });
    roomGlow.intensity = si === 7 ? 3.0 + 0.4 * Math.sin(t * 6) : 0;
    smoke.visible = si === 14 || si === 12;
    smoke.userData.update(t, (i, tt) => { const f = ((tt * 0.35 + i / 20) % 1); return [Math.sin(i * 3 + tt) * 0.15, 0.6 + f * 2.2, 1.9 + Math.cos(i * 2 + tt) * 0.15, 0.12 + f * 0.3]; });
    sandPuffs.visible = si === 16;
    if (si === 16) sandPuffs.userData.update(t, (i, tt) => { const a0 = i < 30 ? T0(16) + 0.4 : wStrips - 0.4; const f = ((tt - a0) * 0.45 + i / 30) % 1; if (tt < a0) return null; return [VC.x - 14 + f * 28, 0.5 + (i % 6) * 0.6 + Math.sin(f * 6 + i) * 0.4, VC.z - 9 + (i % 10) * 1.9, 0.5 + f * 0.6]; });
    pieceTrail.visible = false;
    clouds.visible = si >= 18;
    if (clouds.visible) clouds.userData.update(t, (i, tt) => { const g = Math.floor(i / 5), j = i % 5; const x = ((g * 37 + tt * 9) % 160) - 80; const z = -40 - (g % 3) * 15; return [x + j * 2.2 - 4, 16 + (g % 4) * 3 + Math.sin(j * 2) * 1.2, z + (j % 2) * 2, 2.4 + (j % 3) * 0.9]; });
  });
  // S0 hook: fast low run along the shore, grass tufts whipping past, farmers + cattle beyond, surf behind
  dir.follow(0, (t, u) => { const x = hookX(t); return { pos: [x, 1.0 + Math.sin(t * 3.3) * 0.08, -17.6], look: [x + 4.2, 0.5, -23.5] }; });
  // S1-S2 the timber hut, then the gale
  dir.follow(T0(1), (t, u) => { const k = clamp((t - T0(1)) / (T1(2) - T0(1))); const a = lerp(0.6, -0.5, k), R = lerp(8.5, 6.2, ease.inOut(k)); return { pos: [HUT.x + Math.sin(a) * R, HUT.y + lerp(2.6, 2.0, k), HUT.z + Math.cos(a) * R], look: [HUT.x + k * 1.5, HUT.y + 1.2, HUT.z + k * 1.0] }; });
  // S3 flagstone outcrop close-up
  dir.follow(T0(3), (t, u) => { const a = lerp(0.9, 0.1, u), R = lerp(4.6, 3.6, u); return { pos: [SH.x + Math.sin(a) * R, topY + lerp(1.7, 1.2, u), SH.z + Math.cos(a) * R], look: [SH.x + 0.2 + u * 0.6, topY + 0.2, SH.z + u * 0.4] }; });
  // S4 wall rising
  dir.follow(T0(4), (t, u) => { const a = lerp(2.0, 0.6, u), R = lerp(8.5, 7.0, u); return { pos: [Math.sin(a) * R, lerp(2.6, 4.6, u), 1.8 + Math.cos(a) * R], look: [0.6, lerp(0.8, 1.0, u), 1.6] }; });
  // S5 wind through the bare wall, shivering farmer inside
  dir.follow(T0(5), (t, u) => { const a = lerp(-0.4, 0.5, u), R = lerp(6.2, 4.8, u); return { pos: [Math.sin(a) * R, lerp(3.4, 2.8, u), 1.8 + Math.cos(a) * R], look: [-0.3, 0.8, 1.6] }; });
  // S6-S7 mound rises, then cold arrows bounce off
  dir.follow(T0(6), (t, u) => { const k = clamp((t - T0(6)) / (T1(7) - T0(6))); const a = lerp(0.9, 2.6, k), R = lerp(11.5, 9.0, k); return { pos: [Math.sin(a) * R, lerp(5.0, 7.0, k), 1.8 + Math.cos(a) * R], look: [0, lerp(0.8, 0.6, k), 1.8] }; });
  // S8 storm: follow the walker along the open passage
  dir.follow(T0(8), (t, u) => { const f = prog(t, T0(8) + 0.1, T1(8) - T0(8) + 0.3, ease.linear); const { p } = pathAt(walkPts, f); return { pos: [p.x - 4.0 + u * 2.0, 10.5, p.z + 7.5], look: [p.x + 0.3, 0.0, p.z - 1.0] }; });
  // S9 lintels drop: dolly along the passage
  dir.follow(T0(9), (t, u) => ({ pos: [lerp(-7.0, 4.0, u), lerp(9.8, 9.0, u), PZ + lerp(7.0, 6.2, u)], look: [lerp(-4.0, 5.0, u), 0.0, PZ - 1.0] }));
  // S10-S11 inside H1: furniture flies in, beds
  dir.follow(T0(10), (t, u) => { const k = clamp((t - T0(10)) / (T1(11) - T0(10))); const a = lerp(-2.3, -4.4, k), R = lerp(3.6, 2.6, k); return { pos: [Math.sin(a) * R, lerp(3.9, 3.2, k), 1.8 + Math.cos(a) * R], look: [0, 0.5, 1.9] }; });
  // S12 dresser close-up
  dir.follow(T0(12), (t, u) => ({ pos: [lerp(-1.2, 0.9, u), lerp(1.7, 1.45, u), 1.8 + lerp(0.0, 0.4, u)], look: [lerp(-0.2, 0.15, u), 0.9, 1.8 + 2.0] }));
  // S13 Gus flutters along the see-through passage and pops into H2
  dir.follow(T0(13), (t, u) => { const f = prog(t, T0(13) + 0.05, wPops - T0(13) - 0.05, ease.linear); const { p } = pathAt(gusPts, Math.min(f, 1)); const g2 = prog(t, wPops - 0.9, 1.0, ease.inOut); const pos = [lerp(p.x + 1.3, -6.3, g2), lerp(4.6, 3.2, g2), lerp(p.z + 1.0, 4.1, g2)]; return { pos, look: [lerp(p.x - 0.8, -8, g2), lerp(0.3, 0.4, g2), lerp(p.z, 1.5, g2)] }; });
  // S14 hearth + drain
  dir.follow(T0(14), (t, u) => { const a = lerp(-0.4, 0.5, u), R = lerp(3.0, 2.4, u); return { pos: [lerp(-1.1, 1.2, u), lerp(3.0, 2.7, u), lerp(0.0, 0.3, u)], look: [0.3, 0.1, 1.3] }; });
  // S15 roof goes on H1
  dir.follow(T0(15), (t, u) => { const a = lerp(0.5, 1.6, u), R = lerp(8.5, 7.2, u); return { pos: [Math.sin(a) * R, lerp(4.4, 4.0, u), 1.8 + Math.cos(a) * R], look: [0, 1.9, 1.8] }; });
  // S16 time-lapse: sand buries the village, storm strips it
  dir.follow(T0(16), (t, u) => { const a = lerp(-0.2, 1.7, u), R = lerp(19, 14, u); return { pos: [VC.x + Math.sin(a) * R, lerp(9, 6.5, u), VC.z + Math.cos(a) * R], look: [VC.x, 1.5, VC.z] }; });
  // S17 aerial over the roofless houses
  dir.follow(T0(17), (t, u) => ({ pos: [lerp(-12, 6, u), lerp(13, 11, u), lerp(6, 4, u)], look: [lerp(-6, 2, u), 0.5, lerp(-3, -4, u)] }));
  // S18 golden hero from the landward side, sea behind
  dir.follow(T0(18), (t, u) => { const a = lerp(1.25, 0.05, u), R = lerp(19, 13, u); return { pos: [VC.x + Math.sin(a) * R, lerp(9.5, 7.0, u), VC.z + 2 + Math.cos(a) * R], look: [VC.x, 0.4, VC.z - 1] }; });
  // S19 Gus on H1's wall top, camera gliding in alongside
  dir.follow(T0(19), (t, u) => { const { pos } = finalCam(u); return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.05, -0.46) }; });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [w5000, wTree, wFlat, wTwist, wSplits, wWall, wWind, wFix, wBlanket, wStorm, wCovered, wWood, wBeds, wDresser, wPops, wDrains, wProb, w1850, wPyr, T0(18) + 0.5].filter(x => x != null);
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wFlat, type: 'thud' }, { t: wSplits, type: 'thud' }, { t: wFix + 0.3, type: 'thud' }, { t: wCovered, type: 'thud' }, { t: BG.a, type: 'pop' }, { t: BN.a, type: 'pop' }, { t: wDresser, type: 'ding' }, { t: wStrips, type: 'whoosh' }, { t: wPyr, type: 'ding' }, { t: T0(18) + 0.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

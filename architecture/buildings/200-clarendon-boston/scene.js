// 200 Clarendon, Boston — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, y = up, 1 unit = 1 m. The tower stands on the lot x -50..50, z -68..68, turned ROT so its
// long mirror face ("front", local +z) looks west-north-west at the stone church across the street. Copley-style square to
// the north of the church, library across the square. Tower-local coords: x = long axis, z = thin axis, front face z = +16.
import { withFollow, instBoxes, instTrees, prism, morphPrism } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const inS = (t, a, b) => t >= T0(a) && t < (b == null ? T1(a) + 0.12 : T0(b));

  const ASPH = 0x5f6368, WALK = 0xd6d2ca, PLAZA = 0xd3ccbf, GRASS = 0x9ccf7a, STONE = 0xa8694b, STONE2 = 0x8d533b, ROOF = 0x9a4c39;
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);

  // ---------------- overlays: labels/bubbles go through L()/B() so they can be kept out of the caption band ----------------
  const overlays = [];
  const L = (parent, text, pos, h, opts) => { const s = kit.label(parent, text, pos, h, opts); s.visible = false; overlays.push(s); return s; };
  const B = (parent, text, pos, h) => { const s = kit.bubble(parent, text, pos, h); s.visible = false; overlays.push(s); return s; };
  if (!camera.parent) scene.add(camera);

  // ---------------- tower frame (local -> world) ----------------
  const ROT = -2.0, LL = 90, DD = 32, KK = 10, H = 240, FZ = DD / 2;
  const TF = new THREE.Object3D(); TF.rotation.y = ROT; TF.updateMatrixWorld();
  const W = (x, y, z) => V3(x, y, z).applyMatrix4(TF.matrixWorld);
  const Wa = (x, y, z) => W(x, y, z).toArray();

  // ---------------- streets ----------------
  pl(scene, -1500, -1500, 1500, 1500, 0.0, WALK);
  const XS = [-606, -496, -386, -276, -166, -56, 56, 166, 276, 386, 496, 606], ZS = [-624, -514, -404, -294, -184, -74, 74, 184, 294, 404, 514, 624];
  for (const x of XS) pl(scene, x - 6, -1500, x + 6, 1500, 0.04, ASPH);
  for (const z of ZS) pl(scene, -1500, z - 6, 1500, z + 6, 0.045, ASPH);
  const dash = [];
  for (const x of XS.filter(x => Math.abs(x) < 450)) for (let z = -700; z < 700; z += 9) dash.push({ p: [x, 0.06, z], s: [0.22, 0.02, 4] });
  for (const z of ZS.filter(z => Math.abs(z) < 450)) for (let x = -700; x < 700; x += 9) dash.push({ p: [x, 0.065, z], s: [4, 0.02, 0.22] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);

  // ---------------- city blocks ----------------
  const isLot = (x0, z0) => x0 === -50 && z0 === -68, isChurch = (x0, z0) => x0 === -160 && z0 === -68;
  const isSquare = (x0, z0) => x0 === -160 && z0 === -178, isLib = (x0, z0) => x0 === -270 && z0 === -178;
  const brickA = [], brickB = [], brickC = [], towersA = [], towersB = [], bands = [], rC = rng(1976);
  for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < ZS.length - 1; j++) {
    const x0 = XS[i] + 6, x1 = XS[i + 1] - 6, z0 = ZS[j] + 6, z1 = ZS[j + 1] - 6;
    if (isLot(x0, z0) || isChurch(x0, z0) || isSquare(x0, z0) || isLib(x0, z0)) continue;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, dist = Math.hypot(cx, cz);
    if (dist > 820) continue;
    if (dist < 400) {
      // Back Bay row houses around the block edge
      const rows = [[x0 + 3, z0 + 3, x1 - 3, z0 + 3, 0], [x0 + 3, z1 - 3, x1 - 3, z1 - 3, 0], [x0 + 3, z0 + 17, x0 + 3, z1 - 17, 1], [x1 - 3, z0 + 17, x1 - 3, z1 - 17, 1]];
      for (const [ax, az, bx, bz, vert] of rows) {
        const len = Math.hypot(bx - ax, bz - az); let s = 0;
        while (s < len - 4) {
          const w = 6 + rC() * 3, h = 12 + rC() * 9, d = 13, u = (s + w / 2) / len;
          const px = lerp(ax, bx, u) + (vert ? (ax < 0 ? 0 : 0) : 0), pz = lerp(az, bz, u);
          const off = vert ? [(ax === x0 + 3 ? 1 : -1) * (d / 2 - 3), 0] : [0, (az === z0 + 3 ? 1 : -1) * (d / 2 - 3)];
          const o = { p: [px + off[0], h / 2, pz + off[1]], s: vert ? [d, h, w - 0.3] : [w - 0.3, h, d] };
          (rC() < 0.4 ? brickA : rC() < 0.6 ? brickB : brickC).push(o);
          s += w;
        }
      }
      if (rC() < 0.5 && dist > 260) { const h = 30 + rC() * 50; towersA.push({ p: [cx, h / 2, cz], s: [x1 - x0 - 40, h, z1 - z0 - 44] }); }
    } else {
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        if (rC() < 0.15) continue;
        const bx0 = lerp(x0, x1, a / 2) + 1, bx1 = lerp(x0, x1, (a + 1) / 2) - 1, bz0 = lerp(z0, z1, b / 2) + 1, bz1 = lerp(z0, z1, (b + 1) / 2) - 1;
        const h = 18 + Math.pow(rC(), 2) * 120;
        (rC() < 0.5 ? towersA : towersB).push({ p: [(bx0 + bx1) / 2, h / 2, (bz0 + bz1) / 2], s: [bx1 - bx0, h, bz1 - bz0] });
      }
    }
  }
  const bandMat = kit.mat(0x6f8aa3, { roughness: 0.4 });

  // tower lot plaza + square + church block + library block
  kit.box(scene, [100, 0.25, 136], PLAZA, [0, 0, 0]);
  const pv = []; for (let x = -48; x <= 48; x += 4) pv.push({ p: [x, 0.27, 0], s: [0.12, 0.02, 134] });
  instBoxes(scene, kit.mat(0xbdb5a6), pv, false);
  kit.box(scene, [98, 0.2, 136], 0xcfc6b6, [-111, 0, 0]);
  kit.box(scene, [98, 0.2, 98], 0xcfc6b6, [-111, 0, -129]);
  pl(scene, -158, -176, -64, -82, 0.22, GRASS);
  for (const [x0, z0, x1, z1] of [[-158, -131, -64, -127], [-113, -176, -109, -82], [-158, -178, -64, -174]]) pl(scene, x0, z0, x1, z1, 0.24, 0xe3dccd);
  const fount = kit.box(scene, [10, 0.8, 10], 0xbfb6a6, [-111, 0.2, -129]); kit.water(scene, [8.6, 8.6], [-111, 1.05, -129]);
  kit.box(scene, [98, 0.2, 98], 0xcfc6b6, [-221, 0, -129]);

  // trees: along street sidewalks near the centre, around the square, on the lot edges
  const treeL = [], rT = rng(5);
  for (const x of [-166, -56, 56, 166]) for (let z = -420; z < 420; z += 12) {
    if (z > -70 && z < -62 || z > 62 && z < 70) continue;
    if (Math.abs(z + 74) < 9 || Math.abs(z - 74) < 9 || Math.abs(z + 184) < 9) continue;
    for (const s of [-1, 1]) treeL.push([x + s * 7.6, 0, z + rT() * 3, 0.9 + rT() * 0.3]);
  }
  for (const z of [-184, -74, 74]) for (let x = -420; x < 420; x += 12) {
    if ([-166, -56, 56, 166].some(xx => Math.abs(x - xx) < 9)) continue;
    for (const s of [-1, 1]) treeL.push([x + rT() * 3, 0, z + s * 7.6, 0.9 + rT() * 0.3]);
  }
  for (let n = 0; n < 46; n++) { const a = rT(), side = n % 4; const x = side < 2 ? lerp(-155, -67, a) : (side === 2 ? -155 : -67), z = side < 2 ? (side ? -173 : -85) : lerp(-173, -85, a); treeL.push([x, 0.22, z, 1.2 + rT() * 0.4]); }
  for (let n = 0; n < 12; n++) treeL.push([-140 + rT() * 55, 0.22, -165 + rT() * 70, 1.1 + rT() * 0.3]);
  instTrees(scene, kit, treeL.filter(([x, , z]) => !(Math.abs(x + 111) < 9 && Math.abs(z + 129) < 9) && !(Math.abs(x + 111) < 4 || Math.abs(z + 129) < 4) || x < -160 || x > -62), P.trunk, P.tree);

  // ---------------- the stone church ----------------
  const ch = new THREE.Group(); ch.position.set(-111, 0.2, 0); scene.add(ch);
  const gable = (parent, w, h, d, c, pos, rotY = 0) => {          // triangular roof prism: ridge along local x, length w, span d
    const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(g, kit.mat(c)); m.position.set(...pos); m.rotation.y = rotY; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  kit.box(ch, [46, 17, 20], STONE, [-12, 0, 0]); gable(ch, 46, 11, 21, ROOF, [-12, 17, 0]);
  kit.box(ch, [20, 17, 46], STONE, [8, 0, 0]); gable(ch, 46, 11, 21, ROOF, [8, 17, 0], Math.PI / 2);
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 15, 14, 1, false, 0, Math.PI), kit.mat(STONE)); apse.position.set(18, 7.5, 0); apse.rotation.y = Math.PI / 2; apse.castShadow = true; ch.add(apse);
  const apR = new THREE.Mesh(new THREE.ConeGeometry(10.5, 8, 14, 1, false, 0, Math.PI), kit.mat(ROOF)); apR.position.set(18, 19, 0); apR.rotation.y = Math.PI / 2; ch.add(apR);
  kit.box(ch, [19, 44, 19], STONE, [8, 0, 0]);
  for (let y = 6; y < 44; y += 7) kit.box(ch, [19.4, 0.9, 19.4], STONE2, [8, y, 0]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(14.5, 19, 4), kit.mat(ROOF)); spire.rotation.y = Math.PI / 4; spire.position.set(8, 44 + 9.5, 0); spire.castShadow = true; ch.add(spire);
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const tu = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 10, 8), kit.mat(STONE)); tu.position.set(8 + dx * 9, 47, dz * 9); ch.add(tu);
    const tc = new THREE.Mesh(new THREE.ConeGeometry(2, 6, 8), kit.mat(ROOF)); tc.position.set(8 + dx * 9, 55, dz * 9); ch.add(tc);
  }
  const archM = kit.mat(0x2c2a2e);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { kit.box(ch, [0.4, 8, 3], archM, [8 + s * 9.6, 28, -5 + k * 5]); kit.box(ch, [3, 8, 0.4], archM, [3 + k * 5, 28, s * 9.6]); }
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) kit.box(ch, [3, 7, 0.4], archM, [-32 + k * 6.5, 6, s * 10.1]);
  kit.box(ch, [12, 13, 24], STONE2, [-40, 0, 0]);
  for (let k = 0; k < 3; k++) kit.box(ch, [0.4, 8, 4.5], archM, [-46.1, 0, -7 + k * 7]);
  for (const s of [-1, 1]) { kit.box(ch, [7, 26, 7], STONE, [-38, 0, s * 9]); const c = new THREE.Mesh(new THREE.ConeGeometry(5, 9, 4), kit.mat(ROOF)); c.rotation.y = Math.PI / 4; c.position.set(-38, 30.5, s * 9); ch.add(c); }

  // ---------------- the library across the square ----------------
  const lib = new THREE.Group(); lib.position.set(-221, 0.2, -129); scene.add(lib);
  kit.box(lib, [62, 21, 70], 0xded5c2, [0, 0, 0]);
  kit.box(lib, [64, 1.2, 72], 0xc9bea8, [0, 21, 0]);
  const libRoof = new THREE.Mesh(new THREE.CylinderGeometry(30, 46, 7, 4), kit.mat(0xb0563f)); libRoof.rotation.y = Math.PI / 4; libRoof.scale.set(1, 1, 1.12); libRoof.position.y = 25.6; libRoof.castShadow = true; lib.add(libRoof);
  for (let k = 0; k < 13; k++) { kit.box(lib, [0.5, 8, 3], archM, [31.1, 9, -30 + k * 5]); kit.box(lib, [0.5, 2.2, 3], archM, [31.1, 3, -30 + k * 5]); }
  kit.box(lib, [4, 1.5, 30], 0xcfc6b6, [33, 0, 0]);

  // ---------------- traffic + people ----------------
  const cars = [], rCar = rng(7);
  const xLanes = [-56, 56, -166, 166], zLanes = [-74, 74, -184];
  for (let n = 0; n < 52; n++) {
    const alongX = n % 3 === 2, road = alongX ? zLanes[n % zLanes.length] : xLanes[n % xLanes.length], dr = n % 2 ? 1 : -1;
    const g = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    g.rotation.y = alongX ? (dr > 0 ? 0 : Math.PI) : (dr > 0 ? -Math.PI / 2 : Math.PI / 2);
    cars.push({ g, alongX, lane: road + dr * 2.6, dr, s0: rCar() * 900, v: 11 + rCar() * 6 });
  }
  const walkers = [], rW = rng(11);
  const loops = [[-50, -68, 50, 68], [-160, -68, -62, 68], [-160, -178, -62, -80], [-270, -178, -172, -80], [50, -68, 160, 68], [-50, -178, 50, -80]];
  for (let n = 0; n < 120; n++) { const lp = loops[n % loops.length]; walkers.push({ p: kit.person(scene, [0, 0, 0]), lp, s0: rW() * 500, v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.6), off: 1 + rW() * 2.5 }); }
  const loopPos = (lp, s, off) => {
    const [x0, z0, x1, z1] = lp, w = x1 - x0, d = z1 - z0, per = 2 * (w + d), q = ((s % per) + per) % per;
    if (q < w) return [x0 + q, z0 - off]; if (q < w + d) return [x1 + off, z0 + (q - w)]; if (q < 2 * w + d) return [x1 - (q - w - d), z1 + off]; return [x0 - off, z1 - (q - 2 * w - d)];
  };
  const squareCrowd = [], rP = rng(21);
  for (let n = 0; n < 40; n++) squareCrowd.push({ p: kit.person(scene, [0, 0.22, 0]), x: -150 + rP() * 78, z: -170 + rP() * 80, a: rP() * 6.28, v: 0.5 + rP() * 0.6 });

  // ---------------- the tower ----------------
  const tw = new THREE.Group(); tw.rotation.y = ROT; scene.add(tw);
  const sway = new THREE.Group(); tw.add(sway);
  const slimPts = [[-LL / 2 - KK, FZ], [LL / 2 - KK, FZ], [LL / 2 + KK, -FZ], [-LL / 2 + KK, -FZ]];
  const fatPts = [[-52, 32], [52, 32], [52, -32], [-52, -32]];
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(1, 3000, cubeRT); cubeCam.position.set(0, 70, 0); scene.add(cubeCam);
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xc3d2de, metalness: 1, roughness: 0.06, envMap: cubeRT.texture, envMapIntensity: 1.15, transparent: true });
  const shellGeo = prism(fatPts, H);
  const shell = new THREE.Mesh(shellGeo, mirrorMat); shell.castShadow = shell.receiveShadow = true; sway.add(shell);
  const stoneBlock = new THREE.Mesh(prism(fatPts.map(([x, z]) => [x * 0.995, z * 0.995]), H - 0.3), kit.mat(0xcdbb9d)); stoneBlock.castShadow = stoneBlock.receiveShadow = true; sway.add(stoneBlock);
  const stoneBands = instBoxes(sway, kit.mat(0xa99a80), (() => { const l = []; for (let y = 4; y < H; y += 4) { l.push({ p: [0, y, 32.05], s: [104, 0.6, 0.3] }, { p: [0, y, -32.05], s: [104, 0.6, 0.3] }, { p: [52.05, y, 0], s: [0.3, 0.6, 64] }, { p: [-52.05, y, 0], s: [0.3, 0.6, 64] }); } return l; })(), false);
  const roofCap = new THREE.Group(); sway.add(roofCap);

  // facade grid (mullions) for a footprint
  const edgesOf = pts => {
    const n = pts.length; let cx = 0, cz = 0; pts.forEach(p => { cx += p[0] / n; cz += p[1] / n; });
    return pts.map((a, i) => {
      const b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      let nx = dz / len, nz = -dx / len; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
      return { a, b, dx, dz, len, nx, nz, ang: Math.atan2(-dz, dx), mx, mz };
    });
  };
  const mullMat = kit.mat(0x6c7884, { roughness: 0.5 });
  const mullions = (pts, vstep) => {
    const list = [];
    for (const e of edgesOf(pts)) {
      const off = 0.2;
      for (let y = 4; y < H; y += 4) list.push({ p: [e.mx + e.nx * off, y, e.mz + e.nz * off], s: [e.len + 0.2, 0.2, 0.2], r: e.ang });
      const nv = Math.round(e.len / vstep);
      for (let k = 0; k <= nv; k++) { const u = k / nv; list.push({ p: [e.a[0] + e.dx * u + e.nx * off, H / 2, e.a[1] + e.dz * u + e.nz * off], s: [0.18, H, 0.2], r: e.ang }); }
    }
    return instBoxes(sway, mullMat, list, false);
  };
  const mullFat = mullions(fatPts, 4), mullSlim = mullions(slimPts, 3);
  // roof parapet + rooftop plant (slim)
  const roofG = new THREE.Group(); sway.add(roofG);
  const roofMat = kit.mat(0x8f969c);
  for (const e of edgesOf(slimPts)) {
    const m = kit.box(roofG, [e.len + 0.8, 1.0, 0.8], 0x6f777e, [e.mx - e.nx * 0.4, H, e.mz - e.nz * 0.4]); m.rotation.y = e.ang;
  }
  kit.box(roofG, [26, 5, 10], 0x7d858c, [18, H, -4]); kit.box(roofG, [10, 3.5, 8], 0x868e95, [32, H, -8]);
  for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.4, 10), roofMat); c.position.set(6 + k * 4, H + 6.2, -4); roofG.add(c); }
  // lobby recess
  kit.box(sway, [86, 6, 0.6], 0x2b333b, [-10, 0, FZ + 0.05]);
  roofG.visible = false; mullSlim.visible = false;

  // ---------------- front-face pane patch (cracks, falls, plywood, replacement) ----------------
  const crackTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 172; const g = c.getContext('2d'); const r = rng(41);
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
    for (let k = 0; k < 7; k++) { g.beginPath(); let x = 18, y = 150; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += 6 + r() * 22 * (k % 2 ? 1 : 0.6); y -= 8 + r() * 26 * (k % 2 ? 0.6 : 1); g.lineTo(x, y); } g.stroke(); }
    g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(18, 150, 14 + k * 16, -1.6, 0); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const crackMat = new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false });
  const holeMat = kit.mat(0x1c2228), plyMat = kit.mat(0xc08f56), plyMat2 = kit.mat(0xb07f48);
  const fallMat = new THREE.MeshStandardMaterial({ color: 0x6f9cc0, metalness: 0.4, roughness: 0.15, emissive: 0x23455f, emissiveIntensity: 0.5 });
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false });
  const patch = new THREE.Group(); sway.add(patch); patch.visible = false;
  const paneGeo = new THREE.BoxGeometry(2.7, 3.65, 0.14), planeGeo = new THREE.PlaneGeometry(2.7, 3.65);
  const cells = [], rPa = rng(77);
  for (let i = 9; i <= 20; i++) for (let j = 5; j <= 13; j++) {
    const x = -55 + 3 * (i + 0.5), y = 4 * j + 2;
    const pane = new THREE.Mesh(paneGeo, mirrorMat); pane.position.set(x, y, FZ + 0.12); patch.add(pane);
    const crack = new THREE.Mesh(planeGeo, crackMat); crack.position.set(x, y, FZ + 0.2); crack.visible = false; if (rPa() < 0.5) crack.scale.x = -1; patch.add(crack);
    const hole = new THREE.Mesh(paneGeo, holeMat); hole.position.set(x, y, FZ + 0.04); hole.visible = false; patch.add(hole);
    const ply = new THREE.Mesh(paneGeo, rPa() < 0.5 ? plyMat : plyMat2); ply.position.set(x, y, FZ + 0.22); ply.visible = false; patch.add(ply);
    const fl = new THREE.Mesh(planeGeo, flashMat); fl.position.set(x, y, FZ + 0.3); fl.visible = false; patch.add(fl);
    cells.push({ i, j, x, y, pane, crack, hole, ply, fl, tc: null, tf: null, g: 9.8 });
  }
  // which panes crack and which fall
  const rCr = rng(19);
  const cracked = cells.filter(() => rCr() < 0.36);
  cracked.forEach(c => { c.tc = T0(5) + 0.25 + rCr() * 2.6; c.tp = T0(7) + 0.05 + rCr() * 0.9; });
  const fallers = cracked.filter(c => c.j >= 7).slice(0, 14);
  fallers.forEach((c, n) => { c.tf = Math.max(c.tc + 0.5, T0(5) + 1.3 + n * ((T1(6) - 1.2 - T0(5) - 1.3) / fallers.length)); });
  const hero = cells.find(c => c.i === 14 && c.j === 11); if (!hero.tc) { hero.tc = T0(5) + 1.0; hero.tp = T0(7) + 0.3; cracked.push(hero); }
  hero.tf = T0(6) + 0.35; hero.g = 7; if (!fallers.includes(hero)) fallers.push(hero);
  fallers.forEach(c => { c.tImp = c.tf + Math.sqrt(2 * (c.y - 1.2) / c.g); c.sx = (rCr() - 0.5) * 2; c.sz = 1.2 + rCr() * 1.6; });
  // shards on impact (one instanced mesh)
  const NSH = 14;
  const shards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), new THREE.MeshStandardMaterial({ color: 0xd9e8f2, metalness: 0.6, roughness: 0.15, envMap: cubeRT.texture }), NSH * fallers.length);
  shards.frustumCulled = false; sway.add(shards);
  const shardV = []; const rSh = rng(5);
  for (let n = 0; n < NSH * fallers.length; n++) shardV.push({ vx: (rSh() - 0.5) * 7, vy: 2 + rSh() * 4, vz: 1 + rSh() * 5, sp: rSh() * 10 });
  const tmpM = new THREE.Object3D();
  // plaza people in front of the tower (local coords) who scatter
  const plazaPeople = [], rPP = rng(31);
  for (let n = 0; n < 26; n++) { const hx = -32 + rPP() * 42, hz = FZ + 6 + rPP() * 22; plazaPeople.push({ p: kit.person(tw, [hx, 0.25, hz]), hx, hz, v: 0.4 + rPP() * 0.5, ph: rPP() * 6 }); }

  // global plywood over the whole tower (S7), removed top-down (S9)
  const plyCells = [], rPl = rng(88);
  for (const e of edgesOf(slimPts)) {
    const nv = Math.round(e.len / 3);
    for (let k = 0; k < nv; k++) for (let y = 6; y < H - 4; y += 4) {
      if (rPl() > 0.075) continue;
      const u = (k + 0.5) / nv, x = e.a[0] + e.dx * u, z = e.a[1] + e.dz * u;
      if (e === edgesOf(slimPts)[0] && x > -29 && x < 7 && y > 18 && y < 58) continue;
      plyCells.push({ p: [x + e.nx * 0.25, y, z + e.nz * 0.25], s: [e.len / nv - 0.4, 3.6, 0.3], r: e.ang, t0: T0(7) + 0.1 + rPl() * 2.4 });
    }
  }
  const plyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plyMat, plyCells.length); plyInst.frustumCulled = false; sway.add(plyInst); plyInst.visible = false;

  // the double-pane cutaway model (S8), floating outside the front face
  const MP = [-11, 40, FZ + 14];
  const dp = new THREE.Group(); dp.position.set(...MP); sway.add(dp); dp.visible = false;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe0f2, metalness: 0.3, roughness: 0.05, transparent: true, opacity: 0.55, envMap: cubeRT.texture });
  const outerG = new THREE.Group(), innerG = new THREE.Group(); dp.add(outerG, innerG);
  kit.box(outerG, [7, 9, 0.3], 0, [0, 0, 0], { material: glassMat, center: true });
  kit.box(innerG, [7, 9, 0.3], 0, [0, 0, 0], { material: glassMat, center: true });
  const bondMat = kit.mat(0x6d727a, { unique: true, emissive: 0xff2a12, emissiveIntensity: 0 });
  const bond = new THREE.Group(); dp.add(bond);
  for (const [w, h, x, y] of [[7, 0.5, 0, 4.25], [7, 0.5, 0, -4.25], [0.5, 9, 3.25, 0], [0.5, 9, -3.25, 0]]) kit.box(bond, [w, h, 1], 0, [x, y, 0], { material: bondMat, center: true });
  const crackLine = []; { let x = -3.4, y = -2.5; const r = rng(3); for (let k = 0; k < 8; k++) { const nx = x + 0.6 + r() * 0.8, ny = y + (r() - 0.35) * 1.6; crackLine.push(kit.rod(outerG, [x, y, 0.2], [nx, ny, 0.2], 0.07, 0, { material: new THREE.MeshBasicMaterial({ color: 0xff3b1f }) })); x = nx; y = ny; } }
  // window-cleaning cradle that installs the new glass (S9)
  const cradle = new THREE.Group(); sway.add(cradle); cradle.visible = false;
  kit.box(cradle, [10, 0.4, 1.8], 0x55606b, [0, 0, 0]); kit.box(cradle, [10, 1.0, 0.1], 0xf2b632, [0, 0.4, 0.85]);
  const cw = [kit.person(cradle, [-2.5, 0.4, 0.2], 1), kit.person(cradle, [2.5, 0.4, 0.2], 1)];
  const cradleCables = [kit.rod(cradle, [-4.5, 0.4, 0], [-4.5, 200, 0], 0.05, 0x333333), kit.rod(cradle, [4.5, 0.4, 0], [4.5, 200, 0], 0.05, 0x333333)];
  const carried = kit.box(cradle, [2.7, 3.65, 0.14], 0, [0, 0.4, 0.4], { material: mirrorMat });

  // ---------------- interior (x-ray beats) ----------------
  const interior = new THREE.Group(); sway.add(interior); interior.visible = false;
  const slabGeo = prism(slimPts.map(([x, z]) => [x * 0.985, z * 0.95]), 0.35);
  const slabs = new THREE.InstancedMesh(slabGeo, kit.mat(0xd8d3ca), 59);
  for (let k = 1; k < 60; k++) { tmpM.position.set(0, 4 * k - 0.35, 0); tmpM.scale.setScalar(1); tmpM.rotation.set(0, 0, 0); tmpM.updateMatrix(); slabs.setMatrixAt(k - 1, tmpM.matrix); }
  slabs.computeBoundingSphere(); interior.add(slabs);
  const core = kit.box(interior, [56, H - 12, 9], 0xa7adb4, [0, 0, 0]);
  const office = new THREE.Group(); interior.add(office);
  const workers = [], rO = rng(12);
  for (const fl of [54, 55, 56, 57]) for (let n = 0; n < 6; n++) {
    const x = -34 + n * 11 + rO() * 3, y = 4 * fl;
    kit.box(office, [2.4, 0.8, 1.2], 0xf0ece4, [x + 1.2, y, FZ - 4]);
    kit.box(office, [0.9, 0.6, 0.1], 0x2b333b, [x + 1.2, y + 0.8, FZ - 4.4]);
    workers.push({ p: kit.person(office, [x, y, FZ - 2.6], 1.05), x, y, ph: rO() * 6 });
  }
  const sick = workers[2 * 6 + 2 + 6];                     // floor 57, third desk
  const greenM = kit.mat(0x7bd64a, { unique: true, emissive: 0x3a8a1a, emissiveIntensity: 0.3 });
  sick.p.children[1].material = greenM;
  // tuned mass dampers at the top (two lead-filled steel boxes, opposite ends)
  const dampG = new THREE.Group(); dampG.position.y = 4 * 58; interior.add(dampG);
  const oilMat = kit.mat(0xd9a441, { unique: true, emissive: 0xffb02e, emissiveIntensity: 0.3, roughness: 0.15 });
  const dampers = [-26, 26].map(x => {
    kit.box(dampG, [12, 0.5, 18], 0x6b7178, [x, 0, 0]);
    kit.box(dampG, [10, 0.15, 14], 0, [x, 0.5, 0], { material: oilMat });
    const blk = new THREE.Group(); blk.position.set(x, 0.65, 0); dampG.add(blk);
    kit.box(blk, [8, 2.8, 8], 0x4a4f57, [0, 0, 0]); kit.box(blk, [8.2, 0.4, 8.2], 0xf2b632, [0, 2.8, 0]);
    const springs = [-1, 1].map(s => ({ s, m: kit.box(dampG, [1, 1, 1], 0xff6b3d, [x, 1.8, 0], { center: true }) }));
    for (const s of [-1, 1]) kit.box(dampG, [3, 3.4, 1], 0x3d434a, [x, 0.5, s * 8.5]);
    return { blk, x, springs };
  });
  // diagonal steel bracing in the core (S14)
  const braceMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const braces = [];
  for (let k = 0; k < 7; k++) for (const zf of [4.9, -4.9]) for (const s of [-1, 1]) braces.push({ k, m: kit.rod(interior, [-27 * s, 32 * k, zf], [27 * s, 32 * (k + 1), zf], 0.9, 0, { material: braceMat }) });
  braces.forEach(b => (b.m.visible = false));

  // ghost tower that tips onto its narrow end (S13)
  const ghost = new THREE.Group(); ghost.position.set(-LL / 2 - KK, 0, 0); tw.add(ghost); ghost.visible = false;
  const ghostMat = kit.mat(0xff4a2e, { unique: true, transparent: true, opacity: 0.38, emissive: 0xff3b1f, emissiveIntensity: 0.4 });
  const gm = new THREE.Mesh(prism(slimPts, H), ghostMat); gm.position.x = LL / 2 + KK; ghost.add(gm);
  // wind: streaks + arrows (tower-local)
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  const streaks = [], rWd = rng(44);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 0.3), windMat); tw.add(m); m.visible = false; streaks.push({ m, u: rWd(), y: rWd(), o: (rWd() - 0.5) * 2, sp: 0.6 + rWd() * 0.5 }); }
  const wArrMat = kit.mat(0x4fb3ff, { unique: true, emissive: 0x4fb3ff, emissiveIntensity: 0.5 });
  const wArr = [70, 130, 190].map(y => {
    const g = new THREE.Group(); tw.add(g); g.visible = false;
    const sh = new THREE.Mesh(new THREE.BoxGeometry(30, 4, 4), wArrMat); sh.position.x = 15; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(6, 11, 12), wArrMat); hd.rotation.z = Math.PI / 2; hd.position.x = -4; g.add(hd);
    return { g, y };
  });

  // ---------------- lot marker (S0) ----------------
  const lotMat = kit.mat(0xff6b3d, { unique: true, transparent: true, opacity: 0.45, emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const lotMark = kit.box(scene, [96, 3, 132], 0, [0, 0, 0], { material: lotMat });

  // ---------------- Gus + his reflection ----------------
  const cloneMats = (g, f) => g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); f(o); } });
  const canopy = kit.box(sway, [14, 0.4, 3.6], 0xa3abb2, [-6, 6.6, FZ + 1.8]);
  for (let k = 0; k < 14; k++) kit.box(sway, [0.12, 0.05, 3.6], 0x6c757d, [-12.5 + k, 7.0, FZ + 1.8]);
  for (let k = 0; k < 4; k++) kit.box(sway, [0.5, 0.25, 0.5], 0xf2d27a, [-11 + k * 3.4, 6.35, FZ + 3.0]);
  const gus = kit.pigeon(tw, 1.4); gus.visible = false;
  cloneMats(gus, o => { o.material.transparent = true; o.material.opacity = 1; o.renderOrder = 6; });
  const gusR = kit.pigeon(tw, 1.4); gusR.visible = false;
  cloneMats(gusR, o => { o.material.transparent = true; o.material.opacity = 0.6; o.material.depthTest = false; o.material.depthWrite = false; o.material.color.lerp(new THREE.Color(0x9fc4e0), 0.35); o.renderOrder = 5; o.castShadow = false; });
  const GS = [-6, 6.8, FZ + 2.4], MIRZ = FZ + 0.1;
  const bWho = B(tw, 'Who are YOU?', [GS[0] + 0.4, GS[1] + 2.4, GS[2] + 0.4], 0.75);
  const bStop = B(tw, 'Stop copying!', [GS[0] + 0.4, GS[1] + 2.4, GS[2] + 0.4], 0.75);
  const gusTop = kit.pigeon(tw, 1.8); gusTop.visible = false;
  const GT = [-20, H + 1.0, FZ - 0.4];
  const nxt = B(tw, 'Next?', [GT[0] + 2.3, GT[1] + 2.2, GT[2]], 1.15);

  // ---------------- labels ----------------
  const lblLot = L(scene, 'YOUR LOT', [0, 34, 0], 12);
  const lblShadow = L(scene, 'SHADOW', [-111, 92, -30], 16, { color: '#ffd2c4', stroke: '#5a2a1c' });
  const lblMirror = L(scene, 'MIRROR GLASS', Wa(0, 262, 0), 20);
  const lblRhombus = L(scene, 'THIN RHOMBUS', Wa(0, 300, 0), 26);
  const lbl10k = L(tw, '10,000+ PANES', [-12, 62, FZ + 4], 5);
  const lbl230 = L(tw, '230 KG EACH', [-12, 12, FZ + 8], 3.6);
  const lblPly = L(scene, 'PLYWOOD PALACE', Wa(0, 228, 0), 22, { color: '#ffe0b0', stroke: '#5a3a1c' });
  const lblWind = L(tw, 'NOT THE WIND', [MP[0], MP[1] + 7.6, MP[2]], 1.9, { color: '#ffd2c4', stroke: '#c2341c' });
  const lblBond = L(tw, 'BOND TOO STIFF', [MP[0], MP[1] - 7.6, MP[2]], 1.9);
  const lblTemp = L(tw, 'TEMPERED GLASS', [0, 0, 0], 3);
  const bSick = B(tw, 'Urgh...', [0, 0, 0], 1.6);
  const lbl270a = L(tw, '270 T', [-26, 4 * 58 + 6.5, 0], 4), lbl270b = L(tw, '270 T', [26, 4 * 58 + 11.5, 0], 4);
  const lblTip = L(tw, 'TIP RISK!', [-40, 285, 0], 26, { color: '#ffd2c4', stroke: '#c2341c' });
  const lblBrace = L(scene, 'STEEL BRACING', Wa(0, 275, 0), 24);
  const title = L(camera, '200 CLARENDON', [0, 3.05, -10], 1.05);
  const sub = L(camera, 'Boston · Back Bay', [0, 1.95, -10], 0.52);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  const sunRel = V3(120, 200, 140);
  Object.assign(sun.shadow.camera, { far: 1800, left: -330, right: 330, top: 330, bottom: -330 }); sun.shadow.camera.updateProjectionMatrix();
  let envKey = -1;
  const hideForEnv = [sway, ghost, gus, gusR, gusTop, lotMark, ...overlays, ...streaks.map(s => s.m), ...wArr.map(a => a.g)];
  function renderEnv(key) {
    if (key === envKey) return; envKey = key;
    const vis = hideForEnv.map(o => o.visible); hideForEnv.forEach(o => (o.visible = false));
    sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
    cubeCam.update(renderer, scene);
    hideForEnv.forEach((o, i) => (o.visible = vis[i]));
  }

  // ---------------- timeline ----------------
  on(t => {
    overlays.forEach(o => { if (o.userData.bandBase) { o.position.copy(o.userData.bandBase); o.userData.bandBase = null; } });
    const gold = prog(t, T0(17) - 0.2, 1.6);
    setGolden(gold);
    renderEnv(gold > 0.5 ? 1 : 0);
    // S1-S2: sun swings low from the east so the fat block's shadow buries the church and the square
    const shK = inS(t, 1, 3) ? prog(t, T0(2) + 0.1, 1.6) : 0;
    sun.target.position.set(lerp(0, -70, shK), 0, lerp(0, -50, shK));
    const rel = sunRel.clone().lerp(V3(300, 100, 10), shK);
    hemi.intensity = (gold > 0 ? 1.5 - 0.5 * gold : 1.5) - 0.65 * shK;
    if (gold > 0) rel.set(120 + 120 * gold, 200 - 140 * gold, 140);
    sun.position.copy(sun.target.position).addScaledVector(rel, 2);

    // traffic + people
    cars.forEach(c => { const s = ((c.s0 + c.v * t * c.dr) % 900 + 900) % 900 - 450; if (c.alongX) c.g.position.set(s, 0, c.lane); else c.g.position.set(c.lane, 0, s); });
    walkers.forEach((w, n) => { const [x, z] = loopPos(w.lp, w.s0 + w.v * t, w.off); w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, z); });
    squareCrowd.forEach((c, n) => { const a = c.a + 0.1 * t; c.p.position.set(c.x + Math.cos(a) * c.v * 4, 0.22 + Math.abs(Math.sin(t * 7 + n)) * 0.08, c.z + Math.sin(a) * c.v * 4); });

    // S0 lot marker
    lotMark.visible = t < T0(1) + 0.15; lotMat.opacity = 0.3 + 0.2 * Math.sin(t * 7);
    showPop(lblLot, t, T0(0) + 2.0, T0(1));

    // S1 fat block slams up, S2 shadow
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.05, 1.0, ease.back);
    sway.visible = rise > 0.001; sway.scale.y = Math.max(0.001, rise);
    stoneBlock.visible = stoneBands.visible = t < T0(3) + 3.0;
    showPop(lblShadow, t, T0(2) + 1.3, T0(3));
    // S3 mirror sleeve rises over the stone; S4 morph into the thin rhombus
    const wrap = t < T0(3) ? 0 : prog(t, T0(3) + 0.35, 2.2, ease.inOut);
    shell.visible = wrap > 0.001; shell.scale.set(1.004, Math.max(0.001, wrap), 1.004);
    mullFat.visible = wrap > 0.001 && t < T0(4) + 0.3; mullFat.scale.y = Math.max(0.001, wrap);
    stoneBands.visible = stoneBands.visible && wrap < 0.999;
    const mk = prog(t, T0(4) + 0.3, 2.2, ease.inOut);
    if (shell.userData.mk !== mk) { shell.userData.mk = mk; morphPrism(shellGeo, fatPts.map((p, i) => [lerp(p[0], slimPts[i][0], mk), lerp(p[1], slimPts[i][1], mk)]), H); }
    mullSlim.visible = roofG.visible = mk >= 0.999;
    showPop(lblMirror, t, T0(3) + 1.6, T0(4));
    showPop(lblRhombus, t, T0(4) + 2.2, T0(5));

    // S5-S9 pane patch
    patch.visible = inS(t, 5, 10);
    const sweepY = lerp(H + 6, -6, prog(t, T0(9) + 0.15, D(9) - 0.2, ease.linear));
    const cradleY = lerp(60, 17, prog(t, T0(9), D(9) + 0.12, ease.linear));
    let shardBase = 0;
    cells.forEach(c => {
      const cr = c.tc != null && t >= c.tc;
      const fell = c.tf != null && t >= c.tf;
      const plyOn = c.tc != null && t >= c.tp;
      const replaced = plyOn && t >= T0(9) && cradleY < c.y + 1.5;
      const tRep = T0(9) + (60 - (c.y + 1.5)) / 43 * (D(9) + 0.12);
      c.crack.visible = cr && !fell && !plyOn;
      if (c.crack.visible) kit.popScale(c.crack, prog(t, c.tc, 0.25, ease.out));
      c.hole.visible = fell && !replaced;
      c.ply.visible = plyOn && !replaced;
      if (c.ply.visible) kit.popScale(c.ply, prog(t, c.tp, 0.35, ease.back));
      c.pane.position.set(c.x, c.y, FZ + 0.12); c.pane.rotation.set(0, 0, 0); c.pane.scale.setScalar(1); c.pane.visible = true; c.pane.material = mirrorMat;
      if (replaced) kit.popScale(c.pane, prog(t, tRep, 0.35, ease.back));
      else if (fell) {
        const dt = t - c.tf, y = c.y - 0.5 * c.g * dt * dt;
        c.pane.visible = y > 1.2 && !plyOn; c.pane.material = dt > 0.05 ? fallMat : mirrorMat;
        c.pane.position.set(c.x + c.sx * dt, y, FZ + 0.12 + c.sz * dt); c.pane.rotation.set(dt * 1.4, dt * 0.6 * c.sx, dt * 0.9);
      } else if (plyOn) c.pane.visible = false;
      c.fl.visible = replaced && t < tRep + 0.5; if (c.fl.visible) c.fl.material.opacity = 0.8;
      if (c.tImp != null) {
        const tau = t - c.tImp, on = tau >= 0 && tau < 1.6 && t < T0(7) + 0.5;
        for (let k = 0; k < NSH; k++) {
          const v = shardV[shardBase + k];
          if (on) { tmpM.position.set(c.x + c.sx * (c.tImp - c.tf) + v.vx * tau, Math.max(0.3, 0.4 + v.vy * tau - 4.9 * tau * tau), FZ + 0.12 + c.sz * (c.tImp - c.tf) + v.vz * tau); tmpM.rotation.set(v.sp * tau, v.sp * 0.7 * tau, 0); tmpM.scale.setScalar(1); }
          else { tmpM.position.set(0, -50, 0); tmpM.scale.setScalar(0.001); }
          tmpM.updateMatrix(); shards.setMatrixAt(shardBase + k, tmpM.matrix);
        }
        shardBase += NSH;
      }
    });
    shards.instanceMatrix.needsUpdate = true; shards.visible = inS(t, 5, 7);
    // people scatter from the falling glass
    const tSc = T0(5) + 1.5;
    plazaPeople.forEach((p, n) => {
      const run = clamp(t - tSc, 0, 4.5) * 3.2 * (t < T0(10) ? 1 : 0), dx = p.hx + 12, dz = p.hz - FZ, dl = Math.hypot(dx, dz) || 1;
      p.p.position.set(p.hx + dx / dl * run + Math.sin(t * p.v + p.ph) * 0.6, 0.25 + (run > 0 && run < 14 ? Math.abs(Math.sin(t * 11 + n)) * 0.25 : 0), p.hz + dz / dl * run);
    });
    showPop(lbl10k, t, at(/^10/, T0(6), T0(6) + 1.2) - 0.1, T0(7));
    showPop(lbl230, t, at(/^230/, T0(6), T0(6) + 2.2) - 0.1, T0(7));

    // global plywood
    plyInst.visible = t >= T0(7) && t < T1(9);
    if (plyInst.visible) {
      plyCells.forEach((c, n) => {
        let k = t < c.t0 ? 0 : prog(t, c.t0, 0.35, ease.back);
        if (t >= T0(9) && c.p[1] > sweepY) k = 0;
        tmpM.position.set(...c.p); tmpM.rotation.set(0, c.r, 0); tmpM.scale.set(c.s[0] * Math.max(k, 0.001), c.s[1] * Math.max(k, 0.001), c.s[2]); tmpM.updateMatrix(); plyInst.setMatrixAt(n, tmpM.matrix);
      });
      plyInst.instanceMatrix.needsUpdate = true;
    }
    showPop(lblPly, t, at(/^plywood/i, T0(7), T0(7) + 2.2) - 0.1, T0(8));

    // S8 double-pane cutaway
    dp.visible = inS(t, 8);
    if (dp.visible) {
      const u = t - T0(8), ex = prog(t, T0(8) + 0.2, 1.0, ease.out);
      dp.rotation.y = -0.35 + 0.25 * Math.sin(u * 0.9); dp.rotation.x = 0.06 * Math.sin(u * 1.3);
      outerG.position.z = 0.65 + 1.4 * ex; innerG.position.z = -0.65 - 1.4 * ex;
      bondMat.emissiveIntensity = t > T0(8) + 1.8 ? 0.55 + 0.45 * Math.sin(t * 10) : 0;
      const ck = prog(t, T0(8) + 2.3, 1.4, ease.linear);
      crackLine.forEach((r, i) => kit.growRod(r, clamp(ck * crackLine.length - i)));
    }
    showPop(lblWind, t, T0(8) + 0.3, T0(8) + 2.0);
    showPop(lblBond, t, T0(8) + 1.9, T0(9));

    // S9 cradle installs new glass
    cradle.visible = inS(t, 9);
    cradle.position.set(-11.5, cradleY - 2.6, FZ + 1.2);
    cradleCables.forEach(r => (r.scale.y = Math.max(0.01, H - cradleY)));
    cw.forEach((w, i) => (w.rotation.y = Math.sin(t * 3 + i) * 0.4));
    carried.visible = Math.sin(t * 4) > -0.3;
    lblTemp.position.set(-11.5, cradleY + 7.0, FZ + 3);
    showPop(lblTemp, t, T0(9) + 0.5, T0(10));

    // x-ray: S10-S12 (top) and S14 (bracing)
    const xr = inS(t, 10, 13) ? prog(t, T0(10) + 0.2, 0.6) : inS(t, 14) ? prog(t, T0(14), 0.5) : 0;
    mirrorMat.opacity = 1 - 0.78 * xr; mirrorMat.depthWrite = xr < 0.5;
    interior.visible = xr > 0.02; office.visible = inS(t, 10, 13); dampG.visible = inS(t, 10, 13);
    // sway (S10-S12): leans toward ±z (broad faces), damped by the weights in S12
    let sw = 0;
    if (inS(t, 10)) sw = 0.011 * Math.sin((t - T0(10)) * 2.6) * prog(t, T0(10), 0.6);
    else if (inS(t, 11)) sw = 0.009 * Math.sin((t - T0(10)) * 2.6);
    else if (inS(t, 12)) sw = 0.009 * Math.sin((t - T0(10)) * 2.6) * (1 - 0.75 * prog(t, T0(12) + 0.3, D(12)));
    else if (inS(t, 13)) sw = 0.0025 * Math.sin(t * 9) * prog(t, T0(13) + 1.0, 0.6);
    sway.rotation.x = sw;
    workers.forEach((w, n) => { w.p.rotation.z = inS(t, 10) ? Math.sin(t * 3 + w.ph) * 0.12 : 0; w.p.position.x = w.x + (inS(t, 10) ? Math.sin(t * 2.6) * 0.3 : 0); });
    if (inS(t, 10)) { sick.p.rotation.z = Math.sin(t * 5) * 0.3; sick.p.rotation.x = 0.25 + Math.sin(t * 3.3) * 0.15; }
    greenM.emissiveIntensity = 0.3 + 0.2 * Math.sin(t * 6);
    bSick.position.set(sick.x + 0.6, sick.y + 2.6, FZ - 2.6);
    showPop(bSick, t, T0(10) + 1.6, T0(11));
    const damperOn = t >= T0(11) + 0.4;
    dampers.forEach(d => {
      const slide = damperOn ? -sw / 0.009 * 2.4 : 0;
      d.blk.position.z = slide;
      d.springs.forEach(sp => { const zA = sp.s * 8, zB = slide + sp.s * 3.5, len = Math.abs(zA - zB); sp.m.position.set(d.x, 1.8, (zA + zB) / 2); sp.m.scale.set(0.8, 0.8, Math.max(0.1, len)); });
    });
    oilMat.emissiveIntensity = inS(t, 12) ? 0.5 + 0.3 * Math.sin(t * 9) : 0.3;
    showPop(lbl270a, t, at(/^270/, T0(11), T0(11) + 3.5) - 0.15, T0(12));
    showPop(lbl270b, t, at(/^270/, T0(11), T0(11) + 3.5) - 0.05, T0(12));

    // S13 tipping ghost + wind on the narrow end
    ghost.visible = inS(t, 13);
    ghost.rotation.z = 0.13 * Math.pow(Math.sin(clamp((t - T0(13) - 0.8) / 1.6) * Math.PI), 2) * (t > T0(13) + 0.8 ? 1 : 0) + (t > T0(13) + 2.4 ? 0.1 * Math.pow(Math.sin(clamp((t - T0(13) - 2.4) / 1.6) * Math.PI), 2) : 0);
    ghostMat.opacity = 0.3 + 0.12 * Math.sin(t * 9);
    wArr.forEach((a, n) => { a.g.visible = inS(t, 13); a.g.position.set(LL / 2 + KK + 14 + 4 * Math.sin(t * 5 + n), a.y, 0); });
    showPop(lblTip, t, T0(13) + 1.2, T0(14));
    // wind streaks: across the broad face (S10), along the long axis (S13)
    const windOn = inS(t, 10) || inS(t, 13);
    streaks.forEach(s => {
      s.m.visible = windOn; if (!windOn) return;
      const u = ((t * s.sp + s.u) % 1) * 2 - 1;
      if (inS(t, 10)) { s.m.position.set(s.o * 60, 200 + s.y * 50, FZ + 40 - (u + 1) * 30); s.m.rotation.set(0, Math.PI / 2, 0); }
      else { s.m.position.set(180 - (u + 1) * 140, 30 + s.y * 220, s.o * 40); s.m.rotation.set(0, 0, 0); }
    });

    // S14 bracing draws bottom to top
    const bOn = inS(t, 14);
    braces.forEach(b => { b.m.visible = bOn; if (bOn) kit.growRod(b.m, prog(t, T0(14) + 0.3 + b.k * (D(14) - 1.0) / 7, 0.55, ease.out)); });
    core.visible = interior.visible;
    showPop(lblBrace, t, T0(14) + 0.8, T0(15));

    // S15 Gus vs his reflection
    const g15 = inS(t, 15);
    gus.visible = gusR.visible = g15;
    canopy.visible = true;
    if (g15) {
      const k = prog(t, T0(15), 0.9, ease.out);
      const puff = 1 + 0.22 * prog(t, T0(15) + 1.6, 0.5) * (0.8 + 0.2 * Math.sin(t * 14));
      const lean = t > T0(15) + 2.4 ? 0.35 * Math.abs(Math.sin((t - T0(15)) * 4)) : 0;
      gus.position.set(GS[0] + lerp(6, 0, k), GS[1] + lerp(4, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0), GS[2] + lerp(3, 0, k) - lean);
      gus.rotation.set(0, Math.PI / 2, 0); gus.scale.set(1.4, 1.4 * puff, 1.4 * puff);
      gus.userData.flap(t, k < 0.98);
      gusR.position.set(gus.position.x, gus.position.y, 2 * MIRZ - gus.position.z);
      gusR.rotation.set(0, -Math.PI / 2, 0); gusR.scale.copy(gus.scale);
      gusR.userData.flap(t, k < 0.98);
    }
    showPop(bWho, t, T0(15) + 1.0, T0(15) + 2.6);
    showPop(bStop, t, T0(15) + 2.7, T0(16));

    // S18 Gus on the roof edge (lands during the reveal)
    gusTop.visible = t >= T0(17) + 2.0;
    if (gusTop.visible) {
      const k = prog(t, T0(17) + 2.0, 1.2, ease.out);
      gusTop.position.set(GT[0] - lerp(12, 0, k), GT[1] + lerp(8, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 7)) * 0.06 : 0), GT[2] + lerp(4, 0, k));
      gusTop.rotation.set(0, 0.55 + 0.15 * Math.sin(t * 1.7), 0);
      const stretch = t > T0(18) + 0.9 && t < T0(18) + 1.6;
      gusTop.userData.flap(t, k < 0.98 || stretch);
      if (k >= 0.98) { gusTop.children.forEach(o => { if (o.geometry && o.geometry.type === 'SphereGeometry' && o.position.y > 1.1) o.rotation.z = 0; }); gusTop.rotation.z = 0.12 * Math.sin(t * 6); }
    }
    showPop(nxt, t, T0(18) + 0.3, 1e9);
    showPop(title, t, T0(17) + 0.6, T0(18)); showPop(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const LP = (x, y, z) => Wa(x, y, z);
  const SX = sick.x;
  // look target that puts point g at down_ndc below the frame centre (fov 50)
  const aimAt = (c, g, down) => { const d = g.clone().sub(c).normalize(), r = d.clone().cross(V3(0, 1, 0)).normalize(); const a = Math.atan(down * Math.tan(THREE.MathUtils.degToRad(25))); return c.clone().add(d.applyAxisAngle(r, a).multiplyScalar(20)); };
  dir
    // S0 hook: low and fast down the street past trees and traffic, banking toward the church and the empty lot
    .follow(0, (t, u) => { const k = u; return { pos: [lerp(-53.5, -36, k), lerp(4.5, 34, k * k), lerp(-390, -150, k)], look: [lerp(-53.5, -45, k), lerp(5, 18, k), lerp(-290, 0, k)] }; })
    // S1-S2 fat block slams up, shadow sweeps over the church and square
    .add({ t0: T0(1), from: { pos: [-330, 120, -300], look: [-70, 50, -20] }, to: { pos: [-215, 62, -175], look: [-80, 40, -25] }, ease: ease.linear, push: 0, drift: 0.5 })
    // S3 orbit as the mirror sleeve rises
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 175, radius2: 140, height: 50, height2: 115, a0: ROT - 0.55, a1: ROT + 0.05, lookY: 100 }, push: 0, drift: 0 })
    // S4 high aerial: the plan squashes into a rhombus
    .add({ t0: T0(4), from: { pos: [-175, 430, -50], look: [0, 150, 0] }, to: { pos: [-105, 395, -175], look: [0, 150, 0] }, push: 0.05, drift: 0.2 })
    // S5 close on the facade as panes crack
    .add({ t0: T0(5), from: { pos: LP(2, 46, FZ + 26), look: LP(-12, 38, FZ) }, to: { pos: LP(-5, 37, FZ + 15), look: LP(-13, 34, FZ) }, push: 0, drift: 0.2 })
    // S6 street level looking up at the falling glass
    .add({ t0: T0(6), from: { pos: LP(-42, 3.2, FZ + 40), look: LP(-12, 21, FZ) }, to: { pos: LP(-34, 3.6, FZ + 32), look: LP(-12, 24, FZ) }, push: 0, drift: 0.18 })
    // S7 orbit: plywood everywhere
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 240, radius2: 205, height: 90, height2: 150, a0: ROT - 0.95, a1: ROT - 0.3, lookY: 140 }, push: 0, drift: 0 })
    // S8 the double-pane cutaway
    .add({ t0: T0(8), from: { pos: LP(MP[0] + 10, MP[1] + 3, MP[2] + 17), look: LP(...MP) }, to: { pos: LP(MP[0] + 4, MP[1] + 1, MP[2] + 12), look: LP(MP[0], MP[1] - 0.3, MP[2]) }, push: 0, drift: 0.25 })
    // S9 follow the cradle down
    .follow(T0(9), (t, u) => { const cy = lerp(60, 17, u); return { pos: LP(lerp(-26, -19, u), cy + lerp(5, 2.5, u), FZ + lerp(19, 14, u)), look: LP(-11.5, cy, FZ) }; })
    // S10 top floors, x-ray, seasick office
    .add({ t0: T0(10), from: { pos: LP(SX + 4.5, 230.4, FZ + 6.5), look: LP(SX, 229.3, FZ - 2.6) }, to: { pos: LP(SX + 2, 229.8, FZ + 3.6), look: LP(SX, 229.3, FZ - 2.6) }, push: 0, drift: 0.12 })
    // S11-S12 the two dampers, then push in to one
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: LP(lerp(-22, 19, k), lerp(238, 235.5, k), FZ + lerp(44, 13, k)), look: LP(lerp(-2, 25, k), 233.2, 0) }; })
    // S13 wide: the ghost tips onto its narrow end
    .add({ t0: T0(13), from: { pos: LP(10, 120, FZ + 390), look: LP(-15, 125, 0) }, to: { pos: LP(-15, 140, FZ + 335), look: LP(-20, 125, 0) }, push: 0, drift: 0.12 })
    // S14 orbit: bracing draws up the core
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 290, radius2: 245, height: 70, height2: 150, a0: ROT + 0.5, a1: ROT - 0.2, lookY: 120 }, push: 0, drift: 0 })
    // S15 Gus and his reflection, side-on along the glass
    .add({ t0: T0(15), from: { pos: LP(1.8, 8.1, FZ + 3.0), look: LP(-6, 7.7, FZ + 0.3) }, to: { pos: LP(0.4, 8.0, FZ + 2.7), look: LP(-6, 7.7, FZ + 0.3) }, push: 0, drift: 0.06 })
    // S16 from beyond the church: stone in front, its reflection in the glass behind
    .add({ t0: T0(16), from: { pos: [-166, 9, 42], look: [-80, 45, 0] }, to: { pos: [-166, 36, -12], look: [-60, 85, 0] }, push: 0.05, drift: 0.1 })
    // S17 golden-hour hero orbit
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 330, radius2: 285, height: 45, height2: 95, a0: ROT - 0.75, a1: ROT - 0.2, lookY: 120 }, push: 0, drift: 0 })
    // S18 on the roof, moving in on Gus at the edge
    .follow(T0(18), (t, u) => { const k = ease.linear(u), gb = V3(GT[0] + 0.3, GT[1] + 0.65 * 1.8, GT[2]); const c = gb.clone().add(V3(lerp(-3, -2.4, k), lerp(6.8, 5.6, k), lerp(-12.5, -10, k)).applyAxisAngle(V3(0, 1, 0), lerp(-0.45, 0.25, k))); return { pos: c.clone().applyMatrix4(TF.matrixWorld).toArray(), look: aimAt(c, gb, 0.44).applyMatrix4(TF.matrixWorld).toArray() }; });

  // drop filler buildings that would block a shot
  {
    const ray = new THREE.Ray(), fwd = new THREE.Vector3(), hit = new THREE.Vector3();
    const groups = [brickA, brickB, brickC, towersA, towersB];
    const all = []; groups.forEach(G => G.forEach(o => all.push({ o, G })));
    all.forEach(e => { const [x, y, z] = e.o.p, [w, h, d] = e.o.s; e.b = new THREE.Box3(V3(x - w / 2 - 2, 0, z - d / 2 - 2), V3(x + w / 2 + 2, h + 2, z + d / 2 + 2)); });
    const kill = new Set();
    for (let t = 0; t < timing.duration; t += 0.05) {
      dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
      const cp = camera.position, len = Math.min(520, cp.distanceTo(V3(0, cp.y, 0)) + 30);
      const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      for (const [ox, oy] of [[0, 0], [0.25, 0.15], [-0.25, 0.15], [0.25, -0.2], [-0.25, -0.2]]) {
        ray.set(cp, fwd.clone().addScaledVector(r, ox).addScaledVector(u, oy).normalize());
        all.forEach((e, i) => { if (kill.has(i)) return; if (e.b.containsPoint(cp)) { kill.add(i); return; } const q = ray.intersectBox(e.b, hit); if (q && q.distanceTo(cp) < len) kill.add(i); });
      }
    }
    const keep = groups.map(() => []);
    all.forEach((e, i) => { if (!kill.has(i)) keep[groups.indexOf(e.G)].push(e.o); });
    const bandList = [];
    keep.forEach(G => G.forEach(o => { const [x, , z] = o.p, [w, h, d] = o.s; for (let y = 3.5; y < h - 1.5; y += 3.6) bandList.push({ p: [x, y, z], s: [w + 0.3, 1.3, d + 0.3] }); }));
    const mats = [kit.mat(0xa0614a), kit.mat(0x8f5a48), kit.mat(0xc2ab8c), kit.mat(0xc9c6bf), kit.mat(0xb7bcc3)];
    keep.forEach((G, i) => instBoxes(scene, mats[i], G));
    instBoxes(scene, bandMat, bandList, false);
    console.error(`clarendon: culled ${kill.size} of ${all.length} filler buildings, ${bandList.length} window bands`);
  }

  dir.punch([at(/^60/, 0, null), T0(1) + 0.9, T0(3) + 0.3, at(/^10/, T0(6), null), at(/^230/, T0(6), null), at(/^plywood/i, T0(7), null), T0(9),
    at(/^270/, T0(11), null), T0(13) + 1.2, T0(15) + 2.7, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // keep every overlay out of the caption band (42-58% of frame height) after the camera moves (from citicorp-center)
  const BAND = 0.19, _up = new THREE.Vector3(), _f = new THREE.Vector3(), _wp = new THREE.Vector3(), _s = new THREE.Vector3();
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const baseApply = dir.apply.bind(dir);
  dir.apply = t => {
    const i = baseApply(t);
    camera.updateMatrixWorld(); _up.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    for (const o of overlays) {
      if (!shown(o)) continue;
      o.updateMatrixWorld(); _wp.setFromMatrixPosition(o.matrixWorld);
      const d = _wp.clone().sub(camera.position).dot(_f); if (d <= camera.near) continue;
      const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      _s.setFromMatrixScale(o.matrixWorld);
      const yc = _wp.clone().sub(camera.position).dot(_up) / half, h = _s.y / half;
      const bot = yc - o.center.y * h, tp = yc + (1 - o.center.y) * h;
      if (!(tp > -BAND && bot < BAND)) continue;
      const upS = BAND - bot, dnS = -BAND - tp;
      const s = (tp + upS <= 0.9 && (Math.abs(upS) <= Math.abs(dnS) || bot + dnS < -0.9)) ? upS : dnS;
      const wpNew = _wp.clone().addScaledVector(_up, s * half);
      o.userData.bandBase = o.position.clone();
      if (o.parent) o.position.copy(o.parent.worldToLocal(wpNew)); else o.position.copy(wpNew);
      o.updateMatrixWorld();
    }
    return i;
  };

  // labels and bubbles draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 2.0, T0(2) + 1.3, T0(3) + 1.6, T0(4) + 2.2, at(/^10/, T0(6), T0(6) + 1.2), at(/^230/, T0(6), T0(6) + 2.2), at(/^plywood/i, T0(7), T0(7) + 2.2), T0(8) + 0.3, T0(8) + 1.9, T0(9) + 0.5,
    T0(10) + 1.6, at(/^270/, T0(11), T0(11) + 3.5), T0(13) + 1.2, T0(14) + 0.8, T0(15) + 1.0, T0(15) + 2.7, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.9, type: 'thud' }, { t: T0(4) + 2.4, type: 'thud' }, { t: T0(9) + D(9) * 0.5, type: 'ding' }, { t: T0(12) + D(12) * 0.7, type: 'ding' }, { t: T0(14) + D(14) - 0.6, type: 'ding' });
  fallers.slice(0, 6).forEach(c => sfx.push({ t: c.tImp, type: 'thud' }));

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Monticello Dam glory hole — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Putah Creek flows along +X; the dam's arch crown (upstream face) sits at x = 0; Lake Berryessa is at -X.
// The glory hole stands in the lake near the +Z canyon wall; its shaft and tunnel run inside the +Z hill.
import { withFollow, instBoxes, crowdInst, liveLabel, overlayGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  scene.fog.near = 320; scene.fog.far = 1100;

  // ---------------- constants ----------------
  const H = 93;                         // dam crest (304 ft structural height)
  const RIM = 122;                      // canyon rim / plateau
  const LIP = 88.1;                     // funnel lip: 16 ft (4.9 m) below the crest
  const FX = -60, FZ = 118;             // glory hole axis
  const RL = 11, RS = 4.25;             // lip radius (72 ft dia) / shaft radius (28 ft dia)
  const SHB = LIP - 61;                 // shaft bottom (200 ft drop)
  const R = 220;                        // arch radius in plan
  const hw = y => 25 + 1.4 * Math.max(0, y);
  const off = z => z * z / (2 * R);
  const thick = y => 3.7 + 26.3 * Math.pow(clamp(1 - y / H), 1.3);   // 100 ft base -> 12 ft crest

  // lake level through the story
  const SPILL = LIP + 1.5;
  const lakeY = t => {
    if (t < T0(2)) return 80;
    if (t < T0(4)) return lerp(80, 92.4, prog(t, T0(2) + 0.3, T1(3) - T0(2) - 0.3, ease.inOut));
    if (t < T0(9)) return 84;
    if (t < T0(18)) return lerp(84, SPILL, prog(t, T0(9) + 0.2, 1.6, ease.inOut));
    return lerp(SPILL, 75.2, prog(t, T0(18) + 0.6, D(18) - 1.0, ease.inOut));
  };
  const spillK = t => (t >= T0(9) && t < T0(18) + 2.5 ? clamp((lakeY(t) - LIP) / (SPILL - LIP)) : 0);

  // ---------------- canyon rock (terraced instanced boxes; +Z side can x-ray) ----------------
  const ROCK = [0x9c8a6a, 0x857a5c, 0xb09a72, 0x726a4f, 0x8c7b5a, 0x7b8a55, 0x6f7d4c, 0xa58f68];
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const rockMatP = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 1 });
  const layerTop = y => -6 + 8 * Math.ceil((y + 6) / 8 - 1e-6);
  const rr = rng(57), rocks = [], rocksP = [], chunks = [], chunksP = [];
  for (let y0 = -6; y0 < RIM; y0 += 8) {
    const top = Math.min(RIM, y0 + 8);
    for (let x = -1100; x < 1000; x += 24) {
      for (const s of [-1, 1]) {
        const j = rr() * 6;
        const zin = hw(top) + j;
        const depth = top >= RIM ? 60 : 34;
        const c = ROCK[Math.floor(rr() * ROCK.length)];
        (s > 0 ? rocksP : rocks).push({ p: [x + 12, (y0 + top) / 2, s * (zin + depth / 2)], s: [24.2, top - y0, depth], c });
        if (top < RIM) for (let q = 0; q < 3; q++) {
          const w = 2 + rr() * 4;
          (s > 0 ? chunksP : chunks).push({ p: [x + rr() * 24, top + w * 0.3, s * (zin - 1.5 - rr() * 2.5)], s: [w, w * 0.7, w * 0.8], r: rr() * 3, c: ROCK[Math.floor(rr() * ROCK.length)] });
        }
      }
    }
  }
  instBoxes(scene, rockMat, rocks); instBoxes(scene, rockMat, chunks, false);
  const rockP = instBoxes(scene, rockMatP, rocksP), chunkP = instBoxes(scene, rockMatP, chunksP, false);
  // plateau (golden summer grass) beyond the rims
  const plateauMat = kit.mat(0xc9b27a);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1400), plateauMat); m.rotation.x = -Math.PI / 2; m.position.set(0, RIM - 0.2, s * (hw(RIM) + 2 + 700)); m.receiveShadow = true; scene.add(m); }
  kit.box(scene, [2200, 6, 70], 0x8f7d5c, [0, -6, 0]);                    // creek / lake bed
  // oaks on the plateau (kept clear of the overlook)
  const rT = rng(8);
  for (let i = 0; i < 240; i++) {
    const s = rT() < 0.5 ? -1 : 1, x = -700 + rT() * 1300, z = s * (hw(RIM) + 18 + rT() * 260);
    if (s > 0 && x > -90 && x < 40 && z < 270) continue;
    kit.tree(scene, [x, RIM, z], 2.2 + rT() * 1.6);
  }
  // highway along the +Z plateau, with cars
  kit.plane(scene, [2400, 10], 0x55595e, [0, RIM + 0.05, 250]);
  for (let x = -1180; x < 1200; x += 14) kit.box(scene, [6, 0.05, 0.35], 0xf2efe6, [x, RIM + 0.06, 250]);
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ c: kit.car(scene, [0, RIM, 0], kit.mat ? [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47][n % 7] : 0xffffff, 0), x0: n * 170, v: n % 2 ? 16 : -14 });
  on(t => cars.forEach(o => { const x = -1100 + (((o.x0 + o.v * t) % 2200) + 2200) % 2200; o.c.position.set(x, RIM + 0.06, o.v > 0 ? 247.5 : 252.5); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  // overlook on the +Z rim with a crowd
  const OVX = -40, OVZ = hw(RIM);
  kit.box(scene, [40, 0.6, 14], 0xcfc8b8, [OVX, RIM - 0.4, OVZ + 4]);
  for (let x = -19; x <= 19; x += 2) kit.box(scene, [0.15, 1.1, 0.15], 0x6c6760, [OVX + x, RIM, OVZ - 2.6]);
  kit.box(scene, [40, 0.12, 0.12], 0x6c6760, [OVX, RIM + 1.1, OVZ - 2.6]);
  kit.plane(scene, [40, 30], 0x7a7d80, [OVX, RIM + 0.03, OVZ + 25]);      // parking
  for (let n = 0; n < 6; n++) kit.car(scene, [OVX - 15 + n * 6, RIM + 0.05, OVZ + 28], [0xe86a5c, 0x4f8fd6, 0xffffff, 0xf2c14e, 0x3a3f47, 0x6cc3a0][n], Math.PI / 2);
  const crowd = crowdInst(scene, kit, 28);
  const rC = rng(31), crowdP = [];
  for (let i = 0; i < 28; i++) crowdP.push([OVX - 18 + rC() * 36, OVZ - 1.6 + rC() * 7, rC() * 6]);
  on(t => { crowdP.forEach(([x, z, ph], i) => crowd.set(i, x + Math.sin(t * 0.7 + ph) * 0.4, RIM + Math.abs(Math.sin(t * 5 + ph)) * 0.12, z)); crowd.done(); });

  // ---------------- the arch dam ----------------
  const conc = kit.mat(0xddd6c8);
  const damBlocks = [], damG = new THREE.Group(); scene.add(damG);
  for (let y0 = 0; y0 < H; y0 += 6) {
    const h = Math.min(6, H - y0), ym = y0 + h / 2, th = thick(ym), half = hw(ym) + 6;
    for (let z = -half; z < half; z += 10) {
      const zc = z + 5, a = Math.atan(zc / R);
      damBlocks.push({ p: [off(zc) + Math.cos(a) * th / 2, ym, zc - Math.sin(a) * th / 2], s: [th, h + 0.02, 10.6], r: -a, c: (Math.floor(y0 / 6) + Math.floor(z / 10)) % 2 ? 0xddd6c8 : 0xd3ccbd, y0 });
    }
  }
  const damMesh = instBoxes(damG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), damBlocks);
  const damD = new THREE.Object3D();
  const setDam = k => {                                     // k: 0..1 grown height
    const yTop = k * H;
    damBlocks.forEach((b, i) => {
      const vis = b.y0 < yTop - 0.01;
      damD.position.set(...b.p); damD.rotation.set(0, b.r, 0);
      damD.scale.set(b.s[0], vis ? Math.max(0.01, Math.min(b.s[1], yTop - b.y0)) : 0.001, vis ? b.s[2] : 0.001);
      if (vis) damD.position.y = b.y0 + damD.scale.y / 2;
      damD.updateMatrix(); damMesh.setMatrixAt(i, damD.matrix);
    });
    damMesh.instanceMatrix.needsUpdate = true;
  };
  setDam(1);
  // crest parapets + control hut
  const crest = new THREE.Group(); scene.add(crest);
  for (let z = -hw(H) - 4; z < hw(H) + 4; z += 10) {
    const zc = z + 5, a = Math.atan(zc / R);
    const b = kit.box(crest, [0.5, 1.2, 10.4], 0xf1ece2, [off(zc) + 0.3, H, zc], {}); b.rotation.y = -a;
    const b2 = kit.box(crest, [0.5, 1.2, 10.4], 0xf1ece2, [off(zc) + Math.cos(a) * 3.4, H, zc - Math.sin(a) * 3.4], {}); b2.rotation.y = -a;
  }
  const hut = new THREE.Group(); scene.add(hut); hut.position.set(off(140) + 8, H, 136);
  kit.box(hut, [7, 4.5, 6], 0xece4d4, [0, 0, 0]); kit.box(hut, [7.8, 0.6, 6.8], 0x8a6f5a, [0, 4.5, 0]);
  const hutWin = kit.box(hut, [7.1, 1.3, 3], 0x2f3f55, [0, 2, 0], { unique: true, emissive: 0x000000 });

  // ---------------- water ----------------
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x4d8fb0, roughness: 0.28, metalness: 0.12, transparent: true, opacity: 1, side: THREE.DoubleSide });
  const lake = new THREE.Mesh(new THREE.BufferGeometry(), lakeMat); lake.rotation.x = -Math.PI / 2; lake.receiveShadow = true; scene.add(lake);
  let lakeKey = '';
  const setLake = (y, hole) => {
    const key = y.toFixed(2) + hole; if (key === lakeKey) return; lakeKey = key;
    // shape drawn in (x, -z): the mesh is rotated -90° about X, which maps shape y to world -z
    const Wz = hw(y) + 4, sh = new THREE.Shape();
    sh.moveTo(-1150, Wz);
    for (let i = 0; i <= 40; i++) { const z = -Wz + 2 * Wz * i / 40; sh.lineTo(off(z) + 0.6, -z); }
    sh.lineTo(-1150, -Wz); sh.lineTo(-1150, Wz);
    if (hole) { const hp = new THREE.Path(); hp.absarc(FX, -FZ, towerR(y), 0, Math.PI * 2, true); sh.holes.push(hp); }
    const g = new THREE.ShapeGeometry(sh, 24);
    lake.geometry.dispose(); lake.geometry = g; lake.position.y = y;
  };
  const creekMat = kit.mat(0x5d9fbe, { roughness: 0.3, metalness: 0.1 });
  const creek = new THREE.Mesh(new THREE.PlaneGeometry(1000, 2 * hw(3) + 4), creekMat); creek.rotation.x = -Math.PI / 2; creek.position.set(off(0) + 31 + 500, 3, 0); creek.receiveShadow = true; scene.add(creek);
  // foam on the creek
  const whiteMat = kit.mat(0xf4fbff, { roughness: 0.5 });
  const foamN = 520, foam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), whiteMat, foamN); scene.add(foam);
  const rF = rng(9), foamP = []; for (let i = 0; i < foamN; i++) foamP.push([rF() * 900, (rF() - 0.5) * 2 * (hw(3) - 4), 8 + rF() * 14, 3 + rF() * 6, 0.5 + rF() * 0.8]);
  const dO = new THREE.Object3D();
  on(t => { foamP.forEach(([x0, z, v, l, w], i) => { const x = 40 + ((x0 + v * t) % 900); dO.position.set(x, 3.08, z + Math.sin(t + x0) * 1.5); dO.rotation.set(0, 0, 0); dO.scale.set(l, 0.12, w); dO.updateMatrix(); foam.setMatrixAt(i, dO.matrix); }); foam.instanceMatrix.needsUpdate = true; });
  // ripples on the lake (spiral into the funnel while it spills)
  const ripMat = kit.mat(0xe2f3fb, { roughness: 0.5 });
  const ripN = 520, rip = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ripMat, ripN); rip.frustumCulled = false; scene.add(rip);
  const rR = rng(12), ripP = [];
  for (let i = 0; i < ripN; i++) {
    const near = i < 260;
    ripP.push(near ? { near, r0: 13 + rR() * 70, a0: rR() * 6.283, l: 2 + rR() * 3.5, w: 0.4 + rR() * 0.5, ph: rR() }
      : { near, x0: rR() * 900, zf: rR() * 2 - 1, l: 3 + rR() * 5, w: 0.5 + rR() * 0.7, v: 2 + rR() * 4 });
  }
  const setRipples = (t, y, sk) => {
    ripP.forEach((o, i) => {
      let x, z, rot, s = 1;
      if (o.near) {
        // inward spiral with speed growing as it spills; when not spilling, slow drift around
        const life = (o.ph + t * (0.05 + 0.35 * sk)) % 1;
        const r = sk > 0.05 ? lerp(o.r0 + 10, 12.5, life) : o.r0;
        const a = o.a0 + t * (0.15 + 0.5 * sk) + (sk > 0.05 ? life * 2.4 : 0);
        x = FX + Math.cos(a) * r; z = FZ + Math.sin(a) * r; rot = -a + Math.PI / 2 * 0.6;
        s = funnelOn ? 1 : 0;
      } else {
        x = -1100 + ((o.x0 + o.v * t) % 900); z = o.zf * (hw(y) - 6); rot = 0;
      }
      const ok = Math.abs(z) < hw(y) - 3 && x < off(z) - 2 && s > 0;
      dO.position.set(x, y + 0.06, z); dO.rotation.set(0, rot, 0);
      dO.scale.set(ok ? o.l : 0.001, 0.1, ok ? o.w : 0.001); dO.updateMatrix(); rip.setMatrixAt(i, dO.matrix);
    });
    rip.instanceMatrix.needsUpdate = true;
  };
  // boats far up the lake
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [8, 1.4, 3], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.5, 0]);
    kit.box(g, [3, 1.6, 2.4], 0xf4f1ea, [-0.8, 0.8, 0]);
    const wk = kit.box(g, [12, 0.05, 2], 0xe8f4fa, [-10, -0.55, 0]); wk.castShadow = false;
    boats.push({ g, z: [-60, 40, -100, 10, 70, -30][n], v: [8, -6, 7, -9, 5, 10][n], x0: n * 120 });
  }

  // ---------------- the glory hole ----------------
  const funnel = new THREE.Group(); scene.add(funnel); funnel.position.set(FX, 0, FZ);
  const fConc = new THREE.MeshStandardMaterial({ color: 0xe4ddcf, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const innerProfile = [];                                     // bell-mouth: lip r=11 at LIP → throat r=4.25 at LIP-15
  for (let i = 0; i <= 14; i++) { const s = i / 14, y = LIP - 0.5 - 15 * s; innerProfile.push(new THREE.Vector2(RS + (RL - 0.3 - RS) * Math.pow(1 - s, 2.2), y)); }
  const outer = [new THREE.Vector2(9.5, 55), new THREE.Vector2(10.2, 74), new THREE.Vector2(11.0, 81), new THREE.Vector2(12.2, 85.2), new THREE.Vector2(13.0, LIP - 0.9), new THREE.Vector2(13.1, LIP - 0.2), new THREE.Vector2(12.6, LIP)];
  const prof = [...outer, new THREE.Vector2(11.2, LIP), ...innerProfile, new THREE.Vector2(RS, 55)];
  const fMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), fConc); fMesh.castShadow = fMesh.receiveShadow = true; funnel.add(fMesh);
  // dark-blue water in the throat (lit, never black)
  const throatMat = new THREE.MeshStandardMaterial({ color: 0x2c6a8e, roughness: 0.3, emissive: 0x1d4a66, emissiveIntensity: 0.5 });
  const throat = new THREE.Mesh(new THREE.CircleGeometry(RS + 0.05, 32), throatMat); throat.rotation.x = -Math.PI / 2; throat.position.y = LIP - 15.2; funnel.add(throat);
  // water sheet hugging the bell-mouth while spilling
  const sheetProf = innerProfile.map(v => new THREE.Vector2(Math.max(RS - 0.3, v.x - 0.35), v.y + 0.25));
  sheetProf.unshift(new THREE.Vector2(RL + 0.9, LIP + 0.9), new THREE.Vector2(RL + 0.2, LIP + 0.75));
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0x9fd3ea, roughness: 0.2, transparent: true, opacity: 0.0, side: THREE.DoubleSide, emissive: 0x3d7f9e, emissiveIntensity: 0.35, depthWrite: false });
  const sheet = new THREE.Mesh(new THREE.LatheGeometry(sheetProf, 48), sheetMat); funnel.add(sheet);
  const lipFoam = new THREE.Mesh(new THREE.TorusGeometry(RL + 0.8, 0.55, 8, 64), kit.mat(0xf6fcff, { roughness: 0.5, unique: true, transparent: true, opacity: 1 }));
  lipFoam.rotation.x = Math.PI / 2; lipFoam.position.y = LIP + 0.6; funnel.add(lipFoam);
  // streaks pouring down the bell-mouth
  const strN = 110, streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { roughness: 0.4 }), strN); streaks.frustumCulled = false; funnel.add(streaks);
  const swirlN = 40, swirl = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xe8f7ff, { roughness: 0.4 }), swirlN); swirl.frustumCulled = false; funnel.add(swirl);
  const profAt = s => { const f = clamp(s) * 14, i = Math.min(13, Math.floor(f)), k = f - i; return innerProfile[i].clone().lerp(innerProfile[i + 1], k); };
  const rS = rng(4), strP = []; for (let i = 0; i < strN; i++) strP.push([rS() * 6.283, rS(), 0.6 + rS() * 0.5, 1.6 + rS() * 1.6]);
  const setSpill = (t, k) => {
    sheetMat.opacity = 0.72 * k; sheet.visible = k > 0.01; sheet.rotation.y = -t * 0.8;
    lipFoam.visible = k > 0.01; lipFoam.scale.setScalar(1 + 0.03 * Math.sin(t * 9)); lipFoam.material.opacity = k;
    strP.forEach(([a0, ph, w, l], i) => {
      const s = (ph + t * 0.9) % 1, a = a0 - t * 0.8 - s * 1.4;
      const p = profAt(s), q = profAt(s + 0.04), r = p.x - 0.45;
      dO.position.set(Math.cos(a) * r, p.y + 0.35, Math.sin(a) * r);
      const slope = Math.atan2(q.x - p.x, -(q.y - p.y));   // tilt toward the axis
      dO.rotation.set(0, -a, 0); dO.rotateZ(-(Math.PI / 2 - slope));
      const vis = k > 0.05;
      dO.scale.set(vis ? l : 0.001, 0.12, vis ? w : 0.001); dO.updateMatrix(); streaks.setMatrixAt(i, dO.matrix);
    });
    streaks.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < swirlN; i++) {
      const a = i / swirlN * 6.283 * 3 - t * 4, r = RS * (0.2 + 0.75 * ((i * 0.37 + t * 0.6) % 1));
      dO.position.set(Math.cos(a) * r, LIP - 15.1, Math.sin(a) * r); dO.rotation.set(0, -a, 0);
      dO.scale.set(k > 0.05 ? 1.6 : 0.001, 0.08, 0.35); dO.updateMatrix(); swirl.setMatrixAt(i, dO.matrix);
    }
    swirl.instanceMatrix.needsUpdate = true;
  };
  let funnelOn = false;
  const towerR = y => { for (let i = 0; i < outer.length - 1; i++) { const a = outer[i], b = outer[i + 1]; if (y <= b.y) return lerp(a.x, b.x, clamp((y - a.y) / (b.y - a.y))) - 0.3; } return 12.3; };

  // x-ray: shaft + elbow + tunnel to the outlet below the dam
  const xr = new THREE.Group(); scene.add(xr); xr.visible = false;
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x5cc8ff, emissive: 0x2a9fe0, emissiveIntensity: 0.8, transparent: true, opacity: 0.85, roughness: 0.3 });
  const shaftTube = new THREE.Mesh(new THREE.CylinderGeometry(RS, RS, LIP - 15 - SHB, 24, 1, true), glowMat); shaftTube.position.set(FX, (LIP - 15 + SHB) / 2, FZ); xr.add(shaftTube);
  const PORTAL = V3(175, 6, hw(6) + 1);
  const tPath = new THREE.CatmullRomCurve3([V3(FX, SHB + 2, FZ), V3(FX + 8, SHB - 2, FZ - 4), V3(10, 22, 100), V3(90, 13, 78), V3(150, 8, 52), PORTAL.clone().add(V3(10, 0, 4)), PORTAL]);
  const tunnel = new THREE.Mesh(new THREE.TubeGeometry(tPath, 120, RS, 12, false), glowMat); xr.add(tunnel);
  const pulseMat = kit.mat(0xffffff, { emissive: 0xbfeeff, emissiveIntensity: 1.2, unique: true });
  const pulses = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8), pulseMat); xr.add(m); pulses.push(m); }
  const rings = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(RS - 0.4, 0.45, 6, 24), pulseMat); m.rotation.x = Math.PI / 2; xr.add(m); rings.push(m); }
  // portal and jet into the creek
  const portal = new THREE.Group(); scene.add(portal); portal.position.copy(PORTAL);
  kit.box(portal, [14, 13, 3], 0xd6cfc0, [0, -6, 2.5]);
  const jetN = 170, jet = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), whiteMat, jetN); jet.frustumCulled = false; scene.add(jet);
  const rJ = rng(21), jetP = []; for (let i = 0; i < jetN; i++) jetP.push([rJ(), (rJ() - 0.5) * 6, (rJ() - 0.5) * 3, 0.6 + rJ() * 1.2]);
  const setJet = (t, k) => {
    jetP.forEach(([ph, sz, sy, s], i) => {
      const a = (ph + t * 1.1) % 1, T = a * 1.6;
      const x = PORTAL.x + 8 + T * 22, y = PORTAL.y + sy * 0.3 + T * 4 - 9.8 * T * T * 0.6, z = PORTAL.z - T * 14 + sz;
      dO.position.set(x, Math.max(3.1, y), z); dO.rotation.set(a * 3, a * 5, 0);
      const vis = k > 0.05; dO.scale.setScalar(vis ? s * (1 + a * 1.5) : 0.001); dO.updateMatrix(); jet.setMatrixAt(i, dO.matrix);
    });
    jet.instanceMatrix.needsUpdate = true;
  };

  // ---------------- story props ----------------
  const arrowMat = kit.mat(0xffc531, { emissive: 0xffa400, emissiveIntensity: 0.4, unique: true });
  const arrow = (A, B, rad) => {
    const g = new THREE.Group(); scene.add(g);
    const a = V3(...A), b = V3(...B), len = a.distanceTo(b), head = Math.min(len * 0.4, rad * 4.5);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 1, 8).translate(0, 0.5, 0), arrowMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad * 2.4, head, 10).translate(0, -head / 2, 0), arrowMat);
    g.add(sh, cone); g.position.copy(a); g.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize());
    g.userData.setK = k => { const L = Math.max(1e-3, len * k); sh.scale.y = Math.max(1e-3, L - head * k); cone.position.y = L; cone.scale.setScalar(Math.max(1e-3, k)); g.visible = k > 0.01; };
    return g;
  };
  const abArrows = [];
  for (const [za, zb] of [[8, 70], [74, 146]]) for (const s of [-1, 1]) abArrows.push(arrow([off(za) - 3, H + 6, s * za], [off(zb) - 3, H + 6, s * zb], 2.4));
  abArrows.forEach(a => (a.visible = false));
  // rain
  const rainN = 700, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 2.6, 0.08), kit.mat(0xdbe9f5, { transparent: true, opacity: 0.75, unique: true }), rainN); rain.frustumCulled = false; scene.add(rain); rain.visible = false;
  const rRn = rng(77), rainP = []; for (let i = 0; i < rainN; i++) rainP.push([rRn() * 2 - 1, rRn() * 2 - 1, rRn(), rRn()]);
  const setRain = (t, c, f) => {
    rainP.forEach(([dx, dz, ph, d], i) => {
      const fx = c.x + f.x * (8 + d * 40) + dx * 26, fz = c.z + f.z * (8 + d * 40) + dz * 26;
      const y = c.y + 22 - ((ph * 50 + t * 38) % 50);
      dO.position.set(fx, y, fz); dO.rotation.set(0.12, 0, 0.12); dO.scale.setScalar(1); dO.updateMatrix(); rain.setMatrixAt(i, dO.matrix);
    });
    rain.instanceMatrix.needsUpdate = true;
  };
  // ghost side-channel chute
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xff9a3d, emissive: 0xff7a1a, emissiveIntensity: 0.35, transparent: true, opacity: 0.6, roughness: 0.6, depthWrite: false });
  const chA = V3(52, 93, 142), chB = V3(235, 6, 44), chLen = chA.distanceTo(chB);
  const chute = new THREE.Group(); scene.add(chute); chute.position.copy(chA);
  chute.quaternion.setFromUnitVectors(V3(1, 0, 0), chB.clone().sub(chA).normalize());
  const chuteBody = new THREE.Group(); chute.add(chuteBody);
  kit.box(chuteBody, [1, 1.2, 46], 0, [0.5, -0.6, 0], { material: ghostMat });
  kit.box(chuteBody, [1, 7, 1.4], 0, [0.5, 0, 23], { material: ghostMat });
  kit.box(chuteBody, [1, 7, 1.4], 0, [0.5, 0, -23], { material: ghostMat });
  chute.visible = false;
  const ghostWater = []; for (let i = 0; i < 18; i++) { const m = kit.box(chute, [9, 0.6, 2 + (i % 3)], 0x8fd3f5, [0, 0.2, -18 + (i * 7.3) % 36]); m.castShadow = false; ghostWater.push(m); }
  // dimension rods
  const dimMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4, unique: true });
  const redMat = kit.mat(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.5, unique: true });
  const blueMat = kit.mat(0x5cc8ff, { emissive: 0x2a9fe0, emissiveIntensity: 0.6, unique: true });
  const rod304 = kit.rod(scene, [62, 0, -22], [62, H, -22], 0.7, 0, { material: dimMat });
  const tick304 = [kit.rod(scene, [62, 0.4, -26], [62, 0.4, -18], 0.5, 0, { material: dimMat }), kit.rod(scene, [62, H, -26], [62, H, -18], 0.5, 0, { material: dimMat })];
  const rod72 = kit.rod(scene, [FX - RL, LIP + 1.4, FZ], [FX + RL, LIP + 1.4, FZ], 0.45, 0, { material: dimMat });
  const crestLine = kit.rod(scene, [off(FZ) - 1, H + 0.3, FZ - 4], [FX - 18, H + 0.3, FZ - 4], 0.45, 0, { material: redMat });
  const lipLine = kit.rod(scene, [FX - 18, LIP + 0.3, FZ - 4], [off(FZ) - 1, LIP + 0.3, FZ - 4], 0.45, 0, { material: blueMat });
  const gapRod = kit.rod(scene, [FX - 15, LIP + 0.3, FZ - 4], [FX - 15, H + 0.3, FZ - 4], 0.35, 0, { material: dimMat });
  const rod200 = kit.rod(scene, [FX, LIP, FZ - 16], [FX, SHB, FZ - 16], 0.8, 0, { material: dimMat });
  const rod28 = kit.rod(scene, [FX - RS, SHB + 6, FZ - 5], [FX + RS, SHB + 6, FZ - 5], 0.5, 0, { material: dimMat });
  const dims = [rod304, ...tick304, rod72, crestLine, lipLine, gapRod, rod200, rod28]; dims.forEach(d => (d.visible = false));
  // half-Olympic-pool slabs (25 x 25 x 2 m)
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x6fc3ea, emissive: 0x2a8fc0, emissiveIntensity: 0.3, transparent: true, opacity: 0.7, roughness: 0.2 });
  const slabs = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(25, 2, 25), slabMat); m.visible = false; scene.add(m); slabs.push(m); }
  const laneMat = kit.mat(0xffffff, { unique: true });
  slabs.forEach(m => { for (let k = -2; k <= 2; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(24, 0.1, 0.35), laneMat); l.position.set(0, 1.05, k * 4.8); m.add(l); } });
  // buoy line (arc on the lake side of the funnel)
  const buoys = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * 0.55 + i / 25 * Math.PI * 1.55, x = FX + Math.cos(a) * 46, z = FZ + Math.sin(a) * 46;
    const g = new THREE.Group(); scene.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), kit.mat(i % 2 ? 0xff7a2e : 0xffffff)); b.castShadow = true; g.add(b);
    buoys.push({ g, x, z, ph: i * 0.7 });
  }
  const buoyRope = []; for (let i = 0; i < 25; i++) buoyRope.push(kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x333333));
  // spray burst (Gus gag)
  const sprN = 120, spray = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { transparent: true, opacity: 0.9, unique: true }), sprN); spray.frustumCulled = false; scene.add(spray);
  const rSp = rng(41), sprP = []; for (let i = 0; i < sprN; i++) sprP.push([rSp() * 6.283, 0.2 + rSp() * 1.4, 12 + rSp() * 14, 0.12 + rSp() * 0.28, rSp() * 0.25]);
  const PERCH = V3(FX, LIP + 0.1, FZ - (RL + 1.2));
  const PERCH_WET = V3(FX, SPILL + 0.35, FZ - (RL + 1.2));
  const setSpray = (t, t0) => {
    const u = t - t0;
    sprP.forEach(([a, r, v, s, dl], i) => {
      const T = u - dl, on = T > 0 && T < 1.6;
      const x = PERCH_WET.x + Math.cos(a) * r * (1 + T * 3), z = PERCH_WET.z + Math.sin(a) * r * (1 + T * 3), y = PERCH_WET.y + v * T - 6 * T * T;
      dO.position.set(x, y, z); dO.rotation.set(T * 4, a, 0); dO.scale.setScalar(on ? s * (1 + T) : 0.001); dO.updateMatrix(); spray.setMatrixAt(i, dO.matrix);
    });
    spray.instanceMatrix.needsUpdate = true;
  };
  setSpray(-10, 0);

  // Gus
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;

  // night background for the storm beat
  const skyTex = (top, hor) => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const nightSky = skyTex('#33476a', '#7d8fae');
  const rainSky = skyTex('#8d9cad', '#c9d2db');

  // ---------------- labels (guarded against the caption band and each other) ----------------
  const guarded = [];
  const L = (text, pos, h, opts) => { const s = kit.label(scene, text, pos, h, opts); s.userData.anchor = V3(...pos); s.visible = false; guarded.push(s); return s; };
  const Bb = (text, pos, h) => { const s = kit.bubble(scene, text, pos, h); s.userData.anchor = V3(...pos); s.visible = false; guarded.push(s); return s; };
  const lbl304 = L('304 FT', [62, H * 0.82, -40], 11);
  const lblArch = L('ARCH', [off(0) - 4, H + 14, 0], 10);
  const lblHigh = L('TOO HIGH!', [-2, H + 9, 0], 6.5, { color: '#ff5a3c', stroke: '#ffffff' });
  const lblRoom = L('NO ROOM', [150, 66, 70], 13, { color: '#ff5a3c', stroke: '#ffffff' });
  const lbl72 = L('72 FT', [FX, LIP + 8, FZ], 5.5);
  const lbl16 = L('16 FT', [FX - 15, H + 6, FZ - 4], 3.6);
  const lblCrest = L('DAM TOP', [FX - 4, H + 2.6, FZ - 4], 2.2, { color: '#ffd2c8' });
  const lblQ = L('?', [FX, LIP + 9, FZ], 9);
  const lbl200 = L('200 FT', [FX, (LIP + SHB) / 2 + 12, FZ - 22], 9);
  const lbl28 = L('28 FT', [FX, SHB - 3, FZ - 8], 7);
  const lblTun = L('2,000 FT TUNNEL', [60, 40, 90], 19);
  const lblGates = L('NO GATES', [FX, LIP + 10, FZ], 5.5);
  const lblFlow = liveLabel(scene, [0, 0, 0], 7, { maxChars: 12 }); lblFlow.userData.anchor = V3(FX, LIP + 16, FZ); lblFlow.visible = false; guarded.push(lblFlow);
  const lblPool = L('½ OLYMPIC POOL / SEC', [FX, LIP + 4, FZ], 4.2);
  const bubWhoa = Bb('Whoa!', [PERCH.x, PERCH.y + 9, PERCH.z], 2.6);
  const lblGlory = L('MORNING GLORY', [FX, LIP + 6, FZ], 5.5);
  const title = kit.label(scene, 'MONTICELLO DAM', [0, 0, 0], 2.0); title.userData.hud = [0, 0.74, 20]; title.visible = false; guarded.unshift(title);
  const sub = kit.label(scene, 'Glory Hole · Lake Berryessa, California', [0, 0, 0], 0.95); sub.userData.hud = [0, 0.53, 20]; sub.visible = false; guarded.unshift(sub);
  const bubNext = Bb('Next?', [PERCH.x + 0.5, PERCH.y + 3.0, PERCH.z], 1.6);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); };
  let lastBg = null;

  // ---------------- timeline ----------------
  on(t => {
    focusSun(-10, 60);
    const gold = prog(t, T0(19) - 0.3, 1.6);
    // sky: rain grey (S2-S3), night storm (S13), golden finale
    let bg = null;
    if (t >= T0(2) && t < T0(4)) bg = rainSky;
    if (t >= T0(13) && t < T0(14)) bg = nightSky;
    if (bg) { if (lastBg !== bg) { scene.background = bg; lastBg = bg; } }
    else { if (lastBg) { setGolden(gold > 0.5 ? gold - 0.01 : gold + 0.01); lastBg = null; } setGolden(gold); }
    const storm = t >= T0(13) && t < T0(14), rainy = t >= T0(2) && t < T0(4);
    const flash = storm ? Math.max(0, 1 - Math.abs(t - (T0(13) + 1.6)) * 6) : 0;
    hemi.intensity = storm ? 0.75 + 1.2 * flash : rainy ? 1.15 : 1.5 - 0.5 * gold;
    sun.intensity = storm ? 0.7 + 2 * flash : rainy ? 1.5 : 2.6;
    if (storm || rainy) scene.fog.color.set(storm ? 0x7d8fae : 0xc9d2db); else scene.fog.color.set(0xf2f6f9).lerp(new THREE.Color(0xffe2b8), gold);

    // dam grows in the hook
    setDam(t < T0(1) ? clamp(0.15 + 0.85 * prog(t, 0.0, 3.3, ease.out)) : 1);
    crest.visible = t >= 3.3;
    dims.slice(0, 3).forEach(d => (d.visible = t >= 3.4 && t < T0(1)));
    if (t >= 3.4 && t < T0(1)) kit.growRod(rod304, prog(t, 3.4, 0.6, ease.out));
    show(lbl304, t, at(/^304/, 0, 3.7), T0(1));

    // arch arrows (S1)
    abArrows.forEach((a, n) => { const k = t >= T0(1) && t < T0(2) ? prog(t, T0(1) + 0.6 + n * 0.25, 0.7, ease.out) : 0; a.userData.setK(k); });
    show(lblArch, t, T0(1) + 0.4, T0(2));

    // lake
    const ly = t < T0(1) ? Math.min(lakeY(t), Math.max(1, (0.15 + 0.85 * prog(t, 0.0, 3.3, ease.out)) * H - 14)) : lakeY(t);
    funnelOn = t >= T0(6) + 0.3;
    const fOff = funnelOn ? -26 * (1 - prog(t, T0(7) - 0.2, 1.4, ease.out)) : 0;
    setLake(ly, funnelOn && LIP + fOff > Math.min(ly, 84) + 0.3);
    const xray = t >= T0(10) + 0.5 && t < T0(13) ? prog(t, T0(10) + 0.5, 0.6) : 0;
    lakeMat.opacity = 1 - 0.68 * xray; lakeMat.depthWrite = xray < 0.3;
    rockMatP.opacity = 1 - 0.84 * xray; chunkP.visible = xray < 0.5; rockMatP.depthWrite = xray < 0.3; rockMatP.transparent = xray > 0;
    fConc.opacity = 1 - 0.55 * xray; fConc.depthWrite = xray < 0.3;
    xr.visible = xray > 0.05;
    // S12: opaque hill, tunnel drawn on top as a glowing route (no washed-out x-ray)
    const s12 = t >= T0(12) && t < T0(13);
    if (s12) { rockMatP.opacity = 1; rockMatP.depthWrite = true; rockMatP.transparent = false; chunkP.visible = true; lakeMat.opacity = 1; lakeMat.depthWrite = true; fConc.opacity = 1; fConc.depthWrite = true; xr.visible = true; }
    glowMat.depthTest = !s12; pulseMat.depthTest = !s12; glowMat.opacity = s12 ? 0.95 : 0.85;
    xr.traverse(o => { if (o.isMesh) o.renderOrder = s12 ? 5 : 0; });
    const sk = spillK(t);
    setRipples(t, ly, sk);
    boats.forEach(b => { const x = -1050 + (((b.x0 + b.v * t) % 700) + 700) % 700; b.g.position.set(x, ly + 0.2, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    show(lblHigh, t, T0(3) + 2.2, T0(4));

    // funnel rises out of the lake (S7)
    funnel.visible = funnelOn;
    funnel.position.y = fOff;
    setSpill(t, sk);
    rod72.visible = t >= T0(7) + 1.6 && t < T0(8); if (rod72.visible) kit.growRod(rod72, prog(t, T0(7) + 1.6, 0.5, ease.out));
    show(lbl72, t, at(/^72/, T0(7), T0(7) + 2.2), T0(8));
    // S8 lip vs crest
    const s8 = t >= T0(8) && t < T0(9);
    [crestLine, lipLine].forEach((r, n) => { r.visible = s8; if (s8) kit.growRod(r, prog(t, T0(8) + 0.2 + n * 0.5, 0.7, ease.out)); });
    gapRod.visible = s8 && t > T0(8) + 1.3;
    show(lbl16, t, at(/^16/, T0(8), T0(8) + 0.6) , T0(9));
    show(lblCrest, t, T0(8) + 0.6, T0(9));
    show(lblQ, t, T0(10) + 0.2, T0(11));

    // x-ray shaft + tunnel flow (S10-S12)
    rings.forEach((m, i) => { const u = ((t * 0.7 + i / rings.length) % 1); m.position.set(FX, lerp(LIP - 15, SHB + 2, u), FZ); m.scale.setScalar(1); });
    pulses.forEach((m, i) => { const u = ((t * 0.32 + i / pulses.length) % 1); m.position.copy(tPath.getPointAt(u)); });
    [rod200, rod28].forEach(r => (r.visible = t >= T0(11) && t < T0(12)));
    if (rod200.visible) kit.growRod(rod200, prog(t, T0(11) + 0.6, 0.8, ease.out));
    show(lbl200, t, at(/^200/, T0(11), T0(11) + 2.2), T0(12));
    show(lbl28, t, at(/^28/, T0(11), T0(11) + 4), T0(12));
    show(lblTun, t, at(/^2$/, T0(12), T0(12) + 1.5), T0(13));
    setJet(t, t >= T0(12) + 2.4 ? 1 : 0);

    // S4-S5 ghost chute
    chute.visible = t >= T0(4) && t < T0(6);
    if (chute.visible) {
      const g = prog(t, T0(4) + 0.3, 1.6, ease.out); chuteBody.scale.set(Math.max(0.01, g * chLen), 1, 1);
      ghostWater.forEach((m, i) => { m.position.x = ((t * 0.35 + i / ghostWater.length) % 1) * g * chLen; m.visible = g > 0.3; });
      const bad = t >= T0(5);
      ghostMat.color.setHex(bad ? 0xff3b2e : 0xff9a3d); ghostMat.emissive.setHex(bad ? 0xff2a1a : 0xff7a1a);
      chute.position.copy(chA).add(V3(bad ? Math.sin(t * 60) * 0.9 : 0, bad ? Math.cos(t * 47) * 0.7 : 0, 0));
    }
    show(lblRoom, t, T0(5) + 0.25, T0(6));

    // S13 no gates
    show(lblGates, t, T0(13) + 2.2, T0(14));

    // S14-S15 pool slabs + flow counter
    const fl = t >= T0(14) && t < T0(16);
    slabs.forEach((m, i) => {
      const t0 = T0(15) + 0.3 + i * 0.9, u = (t - t0) / 1.2;
      m.visible = fl && u > 0 && u < 1;
      if (m.visible) { const y = lerp(LIP + 40, LIP - 4, ease.in(u)); const sq = clamp((LIP + 6 - y) / 10); m.position.set(FX, y, FZ); m.scale.set(1 - 0.8 * sq, 1 + 2.5 * sq, 1 - 0.8 * sq); m.rotation.y = t * 0.8; }
    });
    lblFlow.visible = t >= T0(15) + 0.3 && t < T0(16);
    if (lblFlow.visible) { pop(lblFlow, t, T0(15) + 0.3); const v = Math.round(48000 * prog(t, T0(15) + 0.3, (at(/^48/, T0(15), T0(15) + 1.8) - T0(15)) + 0.4, ease.out) / 100) * 100; lblFlow.userData.set(v.toLocaleString('en-US') + ' FT³/S'); }
    show(lblPool, t, T0(15) + 3.4, T0(16));

    // buoys bob
    buoys.forEach(b => { b.g.position.set(b.x, ly + 0.4 + Math.sin(t * 2.2 + b.ph) * 0.3, b.z); b.g.visible = Math.abs(b.z) < hw(ly) - 2 && funnelOn; });
    buoyRope.forEach((r, i) => { const a = buoys[i].g.position, b = buoys[i + 1].g.position; r.position.copy(a); r.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); r.scale.set(1, a.distanceTo(b), 1); r.visible = buoys[i].g.visible && buoys[i + 1].g.visible; });

    // Gus: gag (S16) and the sign-off (S20)
    let gOn = false;
    const g0 = T0(16);
    if (t >= g0 && t < T0(17)) {
      gOn = true;
      const land = prog(t, g0, 1.5, ease.out), blast = t - (g0 + 2.1);
      if (blast < 0) {
        gus.position.set(PERCH_WET.x + lerp(-24, 0, land), PERCH_WET.y + lerp(14, 0, land), PERCH_WET.z + lerp(-18, 0, land));
        gus.rotation.set(0, Math.PI / 2 + 0.3, 0); gus.userData.flap(t, land < 0.97);
      } else {
        const k = clamp(blast / 2.2);
        gus.position.set(PERCH_WET.x - blast * 2.2, PERCH_WET.y + 11 * ease.out(k), PERCH_WET.z - blast * 2.6);
        gus.rotation.set(blast * 5.5 * (1 - k * 0.6), Math.PI / 2, Math.sin(blast * 9) * 0.6); gus.userData.flap(t, true);
      }
      setSpray(t, g0 + 2.0);
    } else setSpray(-10, 0);
    show(bubWhoa, t, g0 + 2.4, T0(17));
    bubWhoa.userData.anchor.set(gus.position.x + 1, gus.position.y + 4.5, gus.position.z);
    if (t >= T0(20)) {
      gOn = true; const k = prog(t, T0(20) - 0.1, 1.3, ease.out);
      gus.position.set(PERCH.x + lerp(20, 0, k), PERCH.y + lerp(16, 0, k), PERCH.z + lerp(-14, 0, k));
      gus.rotation.set(0, Math.PI / 2 + (k > 0.97 ? Math.sin(t * 2.5) * 0.35 : -0.4), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    show(bubNext, t, T0(20) + 1.0, 1e9);

    // finale
    show(lblGlory, t, T0(18) + 2.4, T0(19));
    show(title, t, T0(19) + 0.6, END + 1);
    show(sub, t, T0(19) + 1.1, END + 1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const F = V3(FX, 0, FZ);
  const cr = ease.cruise;
  const orbitF = (c, r0, r1, y0, y1, a0, a1, look) => (t, u) => { const k = cr(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [c.x + Math.sin(a) * r, lerp(y0, y1, k), c.z + Math.cos(a) * r], look: typeof look === 'function' ? look(t, k) : look }; };
  const lineF = (p0, p1, l0, l1, e = cr) => (t, u) => { const k = e(u); return { pos: V3(...p0).lerp(V3(...p1), k).toArray(), look: V3(...l0).lerp(V3(...l1), k).toArray() }; };
  // A  S0 hook: low and fast up Putah Creek toward the rising dam
  dir.follow(0, (t, u) => { const k = u, kl = clamp(u * 1.8), w = 1 - ease.in(k); return { pos: [lerp(420, 130, k), lerp(10, 30, ease.in(k)) + 2 * Math.sin(u * 17) * w, lerp(-24.5 + 2.5 * Math.sin(u * 13) * w, -10, ease.in(k))], look: [lerp(330, 10, kl), lerp(6, 55, kl), lerp(-60, 0, kl)] }; });
  // B  S1 thin arch, arrows into the rock (from above the lake)
  dir.follow(T0(1), orbitF(V3(10, 0, 0), 175, 135, 175, 150, -2.25, -1.35, [20, 70, 0]));
  // C  S2-S3 rain, lake climbing toward the crest
  dir.follow(T0(2), lineF([-80, 101, -78], [-26, 99, -22], [6, 86, 12], [6, 91, 22]));
  // D  S4-S5 side chute tries to fit the canyon
  dir.follow(T0(4), lineF([250, 64, -40], [140, 88, 10], [110, 55, 82], [125, 50, 90]));
  // E  S6-S7 skim the lake toward the spot, funnel rises
  dir.follow(T0(6), orbitF(F, 110, 36, 91, 104, -1.95, -0.95, (t, k) => [FX, lerp(84, 86, k), FZ]));
  // F  S8 lip vs dam top
  dir.follow(T0(8), orbitF(F, 36, 27, 97.5, 94, -2.25, -1.15, [-42, 90, 116]));
  // G  S9 water tops the lip
  dir.follow(T0(9), orbitF(F, 36, 28, 104, 99, 0.6, 1.85, [FX, 85, FZ]));
  // H  S10-S11 x-ray: shaft drops into the hill
  dir.follow(T0(10), lineF([-8, 114, 8], [-34, 103, 28], [FX, 70, FZ], [FX, 52, FZ]));
  // I  S12 follow the tunnel under the hill to the outlet
  dir.follow(T0(12), lineF([-95, 250, -55], [150, 230, -45], [-45, 25, 105], [150, 8, 48]));
  // J  S13 midnight storm, no gates
  dir.follow(T0(13), orbitF(F, 42, 30, 106, 100, 2.6, 1.95, [FX, 86, FZ]));
  // K  S14-S15 above the funnel: half a pool every second
  dir.follow(T0(14), orbitF(F, 46, 38, 130, 121, -0.55, 0.85, [FX, 88, FZ]));
  // L  S16 Gus gag
  dir.follow(T0(16), (t, u) => { const k = cr(u), g = gus.visible ? gus.position : PERCH_WET; return { pos: [PERCH_WET.x + lerp(-20, -13, k), lerp(97, 95, k) + (g.y - PERCH_WET.y) * 0.5, PERCH_WET.z + lerp(-17, -14, k)], look: [lerp(PERCH_WET.x, g.x, 0.8), g.y + 1.2, lerp(PERCH_WET.z, g.z, 0.8)] }; });
  // M  S17 buoy ring + crowd at the overlook
  dir.follow(T0(17), lineF([-8, 141, OVZ + 36], [-28, 132, OVZ + 17], [FX, 86, FZ - 10], [FX - 8, 86, FZ - 14]));
  // N  S18 lake sinks, funnel stands like a flower
  dir.follow(T0(18), orbitF(F, 62, 40, 108, 96, -2.7, -1.6, (t, k) => [FX, lerp(80, 76, k), FZ]));
  // O  S19 golden reveal
  dir.follow(T0(19), orbitF(F, 72, 46, 114, 100, -2.05, -0.95, [FX + 12, 82, FZ - 12]));
  // P  S20 Gus on the dry rim
  dir.follow(T0(20), orbitF(PERCH, 13, 9.5, PERCH.y + 5.5, PERCH.y + 3.6, 2.2, 4.2, [PERCH.x, PERCH.y + 4.2, PERCH.z]));

  const guard = overlayGuard(camera, guarded);
  let rainOn = false;
  dir.after.push(t => {
    rainOn = (t >= T0(2) && t < T0(4)) || (t >= T0(13) && t < T0(14));
    rain.visible = rainOn;
    if (rainOn) { const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize(); setRain(t, camera.position, f); }
  }, guard);

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(5), T0(6), T0(10), T0(14), at(/^304/), at(/^72/), at(/^16/, T0(8)), at(/^200/), at(/^28/), at(/^2$/, T0(12)), at(/^48/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^304/, 0, 3.7), T0(1) + 0.4, at(/^72/, T0(7), T0(7) + 2), at(/^16/, T0(8), T0(8) + 0.6), at(/^200/, T0(11), T0(11) + 2), at(/^28/, T0(11), T0(11) + 4), at(/^2$/, T0(12), T0(12) + 1.5), T0(15) + 0.3, T0(18) + 2.4, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 0.4, type: 'thud' }, { t: T0(5) + 0.25, type: 'thud' }, { t: T0(9) + 1.0, type: 'ding' }, { t: T0(16) + 2.1, type: 'thud' }, { t: T0(12) + 2.4, type: 'ding' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera safety sweep (logs problems; never under water, never inside rock/dam/funnel) ----------------
  const bad = [];
  for (let t = 0; t < END; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const p = camera.position, ly = lakeY(t);
    const msg = [];
    if (p.y < RIM + 2 && Math.abs(p.z) > hw(p.y) - 7) msg.push('rock');
    if (p.x < off(p.z) && p.y < ly + 2.5) msg.push('under lake');
    if (p.x > off(p.z) - 3 && p.x < off(p.z) + thick(p.y) + 4 && p.y < H + 3 && Math.abs(p.z) < hw(p.y) + 6) msg.push('dam');
    if (Math.hypot(p.x - FX, p.z - FZ) < 14 && p.y < LIP + 2 && funnelOn) msg.push('funnel');
    if (p.y < 5) msg.push('low');
    if (p.y > RIM - 2 && p.y < RIM + 3 && Math.abs(p.z) > hw(RIM)) msg.push('plateau');
    if (msg.length) bad.push(`${t.toFixed(1)}:${msg.join('+')}`);
  }
  let dmin = 1e9;
  for (let t = T0(12); t < T0(13); t += 0.05) { updaters.forEach(f => f(t)); dir.apply(t); damBlocks.forEach(b => { dmin = Math.min(dmin, camera.position.distanceTo(V3(...b.p).setY(Math.min(camera.position.y, b.y0 + 6)))); }); }
  console.error('S12 min camera-dam distance ' + dmin.toFixed(1));
  if (bad.length) console.error('camera safety: ' + bad.join(' '));
  console.error(`monticello: ${rocks.length + rocksP.length} rock boxes, ${damBlocks.length} dam blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

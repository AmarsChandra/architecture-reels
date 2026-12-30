// Plougastel Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X, estuary along Z, mean water y = 0 (tide +-3.5).
import { SPAN, HALF, XC, XP, YS, RISE, XE, YD0, YD1, TIDE, sm, yI, dep, shore, height, terrain, trees, TREE_TOP, boat, withFollow, placeHud, beam, beams } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 700; scene.fog.far = 3200;
  camera.far = 6000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -480, right: 480, top: 480, bottom: -480, near: 10, far: 1800 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // word times
  const w7 = at(/^(seven|7)/i) ?? 5.1;
  const wTwice = at(/^twice/i, T0(3)) ?? T0(3) + 4;
  const w186 = at(/^(one|186)/i, T0(4) + 2) ?? T0(4) + 3.9;
  const wRec = at(/^record/i, T0(4)) ?? T0(4) + 6.3;
  const wCent = at(/^cent/i, T0(6)) ?? T0(6) + 2.5;
  const wTie = at(/^tie/i, T0(9)) ?? T0(9) + 3.1;
  const wHigh = at(/^high/i, T0(10)) ?? T0(10) + 0.1;
  const wAway = at(/^floats/i, T0(12)) ?? T0(12) + 4.0;
  const wHeavy = at(/^heavy/i, T0(13)) ?? T0(13) + 1.4;
  const wHollow = at(/^hollow/i, T0(15)) ?? T0(15) + 0.8;
  const w888 = at(/^(eight|888)/i, T0(17) + 2) ?? T0(17) + 4.0;
  const w1930 = at(/^(nineteen|1930)/i, T0(18)) ?? T0(18) + 2.2;

  // ---------------- tide ----------------
  const tideAt = t => {
    if (t < T0(1)) return lerp(-TIDE, TIDE, prog(t, 0.3, 4.9, ease.inOut));
    if (t < T0(3) + 0.4) return 1.5 + 0.3 * Math.sin(t);
    if (t < T0(4)) { const k = prog(t, T0(3) + 0.4, 0.5); return lerp(1.5, 0.9 + 3.3 * Math.sin((t - T0(3) - 0.4) * 4.2), k); }
    if (t < T0(9)) return 0.6 + 0.3 * Math.sin(t * 0.7);
    if (t < T0(10) + 0.2) return -3.0;
    if (t < T0(11)) return lerp(lerp(-3.0, 2.9, prog(t, T0(10) + 0.2, 1.6)), TIDE, prog(t, T0(10) + 3.8, 0.9));
    if (t < T0(12)) return lerp(lerp(TIDE, 0.5, prog(t, T0(11) + 1.8, 0.6)), TIDE, prog(t, T0(11) + 3.6, 0.6));
    if (t < T0(13)) return lerp(TIDE, 0.5, prog(t, T0(12) + 2.4, 0.5));
    if (t < T0(15)) return lerp(0.5, TIDE, prog(t, T0(13) + 0.3, 0.6));
    if (t < T0(18)) return 1.0 + 0.4 * Math.sin(t * 0.6);
    return lerp(1.0 + 0.4 * Math.sin(T0(18) * 0.6), 3.0, prog(t, T0(18), 4.5));
  };

  // ---------------- world ----------------
  const ground = terrain(scene);
  const wc = document.createElement('canvas'); wc.width = wc.height = 512; { const g = wc.getContext('2d'), wr = rng(41); g.fillStyle = '#5e9fba'; g.fillRect(0, 0, 512, 512);
    for (let n = 0; n < 900; n++) { const x = wr() * 512, y = wr() * 512, l = 14 + wr() * 46, h = 3 + wr() * 4, light = wr() > 0.45; g.fillStyle = light ? 'rgba(190,226,238,0.42)' : 'rgba(45,108,138,0.38)';
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) g.fillRect(x + ox, y + oy, l, h); } }
  const wtex = new THREE.CanvasTexture(wc); wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping; wtex.repeat.set(300, 300); wtex.colorSpace = THREE.SRGBColorSpace; wtex.anisotropy = 8;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.35, metalness: 0.1 }));
  on(t => { wtex.offset.set(0.004 * Math.sin(t * 0.9), 0.06 * t + 0.25 * clamp(t - T0(7), 0, T0(8) - T0(7))); });
  { const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 46; n++) { const a = cr() * 6.28, d = 900 + cr() * 900, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 160 + cr() * 260, Math.sin(a) * d); scene.add(g);
      for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + cr() * 35, 0), cm); m.position.set((k - 2) * 38 + cr() * 10, cr() * 14, cr() * 30); m.scale.y = 0.55; g.add(m); } g.lookAt(0, g.position.y, 0); } }
  water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const NF = 2600, fr = rng(77), fl = [];
  for (let n = 0; n < NF; n++) fl.push({ x: (fr() * 2 - 1) * 340, z0: fr() * 900, l: 1.2 + fr() * 2.2, ph: fr() * 6.28 });
  const fleckIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 0.45), new THREE.MeshStandardMaterial({ color: 0xe8f4f9, roughness: 0.5 }), NF); scene.add(fleckIM);
  const FM = new THREE.Matrix4(), FQ = new THREE.Quaternion(), FS = new THREE.Vector3(), FP = new THREE.Vector3();
    on(t => { const fz = 5 * t + 21 * clamp(t - T0(7), 0, T0(8) - T0(7));
    const w = tideAt(t);
    fl.forEach((f, i) => { const z = -450 + ((f.z0 + fz) % 900), ok = height(f.x, z) < w - 0.3, k = ok ? 0.6 + 0.4 * Math.sin(t * 2.5 + f.ph) : 0.001;
      FP.set(f.x, w + 0.05, z); FS.set(f.l * k, 1, k); FM.compose(FP, FQ, FS); fleckIM.setMatrixAt(i, FM); });
    fleckIM.instanceMatrix.needsUpdate = true; });

  // trees on banks
  const treeList = [], rt = rng(11), TG = new Map();
  const addTree = (x, z, s) => {
    const y = height(x, z); if (y < 4) return;
    if (Math.abs(z) < 22 && Math.abs(x) < 560) return;   // keep bridge line clear
    if (x < -300 && x > -470 && z < -150 && z > -360) return; // timber yard
    if (x < -300 && x > -420 && z > -175 && z < -10) return;  // hook shore
    const gx = (height(x + 2, z) - height(x - 2, z)) / 4, gz = (height(x, z + 2) - height(x, z - 2)) / 4;
    if (Math.hypot(gx, gz) > 0.9) return;
    const tr = [x, y, z, s]; treeList.push(tr);
    const k = Math.floor(x / 12) + ',' + Math.floor(z / 12); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(tr);
  };
  for (let x = -900; x < 900; x += 8) for (let z = -800; z < 800; z += 8) { if (Math.abs(x) < 330) continue; const jx = x + rt() * 7, jz = z + rt() * 7, s = 1.6 + rt() * 1.2; if (rt() > 0.45) continue; addTree(jx, jz, s); }
  trees(scene, treeList);

  // Breton houses on the banks (white walls, slate roofs)
  const hr = rng(3), houses = [];
  for (let n = 0; n < 60; n++) {
    const s = n % 2 ? 1 : -1, x = s * (470 + hr() * 300), z = (hr() > 0.5 ? 1 : -1) * (40 + hr() * 400), y = height(x, z);
    if (x < -300 && x > -470 && z < -150 && z > -360) continue;
    const g = new THREE.Group(); g.position.set(x, y - 0.5, z); g.rotation.y = Math.round(hr() * 4) * Math.PI / 2 + (hr() - 0.5) * 0.3; scene.add(g);
    const w = 9 + hr() * 5, d = 6 + hr() * 2, h = 5 + hr() * 2;
    kit.box(g, [w, h, d], [0xf2efe8, 0xeae6dc, 0xf6f3ec][n % 3], [0, 0, 0]);
    const rg = new THREE.CylinderGeometry(d * 0.6, d * 0.6, w + 0.6, 3); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2);
    const roof = new THREE.Mesh(rg, kit.mat(0x4a5560)); roof.position.y = h + d * 0.3 - 0.2; roof.castShadow = true; g.add(roof);
    kit.box(g, [1.0, 2.2, 1.0], 0xd7d2c8, [w / 2 - 1, h, 0]);
    houses.push({ x, z, r: Math.max(w, d) / 2 + 2, top: y + h + 4 });
  }

  // ---------------- hook set: mooring posts, boats, rocks, tide gauge ----------------
  const postX = z => -shore(z) + 16;
  const posts = [];
  const postMat = kit.mat(0x6d5236);
  for (let z = -158; z <= -20; z += 6) { const x = postX(z), yb = height(x, z) - 1; const m = kit.box(scene, [0.8, 1, 0.8], 0, [x, yb, z], { material: postMat }); m.scale.y = 8 - yb; m.position.y = yb + (8 - yb) / 2; posts.push({ x, z }); }
  const moored = [];
  for (let k = 0; k < 12; k++) { const z = -152 + k * 11.2 + 3, x = postX(z) + 5.5; const b = boat(kit, scene, [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][k % 5], k % 3 === 0, 0.9); b.rotation.y = Math.PI / 2 + (k % 2 ? 0.15 : -0.1); moored.push({ b, x, z, k }); }
  const rocks = [];
  { const rr = rng(5); for (let n = 0; n < 70; n++) { const z = -180 + rr() * 170, x = -shore(z) - rr() * 22 + 2, s = 0.8 + rr() * 1.8; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), kit.mat([0x7a746b, 0x8a8378, 0x6a645c][n % 3])); m.position.set(x, height(x, z) + s * 0.3, z); m.rotation.set(rr() * 3, rr() * 3, 0); m.castShadow = m.receiveShadow = true; scene.add(m); rocks.push(m); } }
  // tide gauge: banded pole
  const GZ = -62, GXg = postX(GZ) + 1.5;
  const gauge = new THREE.Group(); gauge.position.set(GXg, -4, GZ); scene.add(gauge);
  for (let k = 0; k < 9; k++) kit.box(gauge, [0.7, 1, 0.7], k % 2 ? 0xffffff : 0xe8402f, [0, k, 0]);

  // ---------------- materials ----------------
  const concMat = (u) => kit.mat(0xd9d3c6, { unique: u, roughness: 0.85, emissive: 0xffa040, emissiveIntensity: 0 });
  const pierMat = kit.mat(0xcdc6b8);
  const timber = kit.mat(0xc8995e, { roughness: 0.9 });
  const ghostMat = kit.mat(0xeaf2ff, { unique: true, transparent: true, opacity: 0.8, emissive: 0x9fc4ff, emissiveIntensity: 0.25 });
  ghostMat.depthWrite = false;

  // ---------------- naive piers + cofferdams (S1-S3) ----------------
  const naive = [-300, -225, -150, -75, 0, 75, 150, 225, 300].map((x, n) => {
    const yb = height(x, 0) - 1, h = YD0 - yb, g = new THREE.Group(); g.position.set(x, yb, 0); g.userData.y0 = yb; scene.add(g);
    const m = kit.box(g, [6, 1, 8], 0, [0, 0, 0], { material: pierMat }); m.scale.y = h; m.position.y = h / 2;
    const cap = kit.box(g, [9, 2.5, 12], 0, [0, h - 2.5, 0], { material: pierMat });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1, 24, 1, true), kit.mat(0x6b6f73, { roughness: 0.6 })); ring.material.side = THREE.DoubleSide; ring.castShadow = true; scene.add(ring);
    ring.scale.y = 2.8 - yb; ring.position.set(x, yb + (2.8 - yb) / 2, 0); ring.visible = false;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(8.9, 24), kit.mat(0x7d6a52)); pool.rotation.x = -Math.PI / 2; pool.position.set(x, yb + 0.6, 0); scene.add(pool); pool.visible = false;
    g.visible = false; return { g, m, cap, h, x, n, yb, ring, pool };
  });
  const poolWater = kit.mat(0x5e9fba, { roughness: 0.3 });

  // ---------------- springing piers (S4+) ----------------
  const piers = XP.map(x => { const yb = Math.min(height(x, -12), height(x, 12)) - 1; const m = kit.box(scene, [14, YS + 2 - yb, 24], 0, [x, yb, 0], { material: pierMat }); m.visible = false; return { m, x }; });

  // ---------------- arches: hollow concrete boxes ----------------
  const NSEG = 26, AW = 9.5;
  const mid = dx => yI(dx) + dep(dx) / 2;
  function hollowSeg(parent, L, d, mat) {
    const g = new THREE.Group(); parent.add(g);
    const tw = 0.7;
    kit.box(g, [L, tw, AW], 0, [0, d / 2 - tw / 2, 0], { material: mat, center: true });
    kit.box(g, [L, tw, AW], 0, [0, -d / 2 + tw / 2, 0], { material: mat, center: true });
    for (const z of [-AW / 2 + 0.3, AW / 2 - 0.3, -AW / 6, AW / 6]) kit.box(g, [L, d - 2 * tw + 0.02, z === -AW / 6 || z === AW / 6 ? 0.45 : 0.6], 0, [0, 0, z], { material: mat, center: true });
    return g;
  }
  const arches = XC.map((xc, ai) => {
    const mat = concMat(true), segs = [];
    for (let i = 0; i < NSEG; i++) {
      const a = -HALF + i * SPAN / NSEG, b = a + SPAN / NSEG, m = (a + b) / 2;
      const A = new THREE.Vector2(a, mid(a)), B = new THREE.Vector2(b, mid(b)), L = A.distanceTo(B) + 0.5;
      const outer = new THREE.Group(); outer.position.set(xc + m, mid(m), 0); scene.add(outer);
      const inner = hollowSeg(outer, L, dep(m), mat); inner.rotation.z = Math.atan2(B.y - A.y, B.x - A.x);
      outer.visible = false; segs.push({ outer, inner, dx: m, rank: 1 - Math.abs(m) / HALF, p0: outer.position.clone() });
    }
    return { xc, mat, segs, ai };
  });
  // solid arch copies for ghost (S4) and slumping wet arch (S5)
  function solidArch(xc, mat) {
    const segs = [];
    for (let i = 0; i < NSEG; i++) {
      const a = -HALF + i * SPAN / NSEG, b = a + SPAN / NSEG, m = (a + b) / 2;
      const A = new THREE.Vector2(a, mid(a)), B = new THREE.Vector2(b, mid(b)), L = A.distanceTo(B) + 0.5;
      const mm = kit.box(scene, [L, dep(m), AW], 0, [xc + m, mid(m), 0], { material: mat, center: true }); mm.rotation.z = Math.atan2(B.y - A.y, B.x - A.x); mm.castShadow = mat !== ghostMat;
      mm.visible = false; segs.push({ m: mm, dx: m, rank: 1 - Math.abs(m) / HALF, y0: mid(m), r0: mm.rotation.z });
    }
    return segs;
  }
  const ghosts = XC.map(xc => solidArch(xc, ghostMat));
  const wetMat = kit.mat(0x9d978c, { roughness: 0.6 });
  const wet = solidArch(0, wetMat);
  const splash = [];
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [1.6, 1.6, 1.6], 0xf4fbff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; splash.push({ m, a: n * 2.4, x: -60 + (n % 10) * 13, ph: n * 0.37 }); }

  // ---------------- timber centring (form) ----------------
  const FX = 84;
  const yTop = dx => yI(dx) - 0.35;
  const yBot = dx => YS + 1 + (RISE - 8) * (1 - (dx / FX) ** 2);
  function formBeams() {
    const L = [], NP = 28;
    const xs = []; for (let k = 0; k <= NP; k++) xs.push(-FX + k * 2 * FX / NP);
    const key = (...x) => Math.min(...x.map(v => FX - Math.abs(v)));
    for (const z of [-4, 4]) {
      for (let k = 0; k < NP; k++) {
        const a = xs[k], b = xs[k + 1];
        L.push([[a, yTop(a), z], [b, yTop(b), z], 0.9, 0.9, key(a, b)]);
        L.push([[a, yBot(a), z], [b, yBot(b), z], 0.8, 0.8, key(a, b)]);
        if (k % 2) L.push([[a, yBot(a), z], [b, yTop(b), z], 0.45, 0.45, key(a, b)]); else L.push([[a, yTop(a), z], [b, yBot(b), z], 0.45, 0.45, key(a, b)]);
      }
      for (let k = 0; k <= NP; k++) { const a = xs[k]; L.push([[a, yBot(a), z], [a, yTop(a), z], 0.5, 0.5, key(a)]); if (k % 2 === 0 && k > 0 && k < NP) L.push([[a, 6.5, z], [a, yBot(a), z], 0.32, 0.32, key(a) + 3]); }
      L.push([[-FX, 4.8, z], [-FX, yTop(-FX), z], 1.0, 1.0, 0]); L.push([[FX, 4.8, z], [FX, yTop(FX), z], 1.0, 1.0, 0]);
    }
    for (let k = 0; k <= NP; k += 2) { const a = xs[k]; L.push([[a, yTop(a), -4], [a, yTop(a), 4], 0.4, 0.4, key(a)]); L.push([[a, yBot(a), -4], [a, yBot(a), 4], 0.4, 0.4, key(a)]); }
    L.sort((p, q) => p[4] - q[4]);
    return L;
  }
  const FB = formBeams();
  function makeForm(withBarges = true) {
    const g = new THREE.Group(); scene.add(g);
    const im = beams(g, FB.map(b => [b[0], b[1], b[2], b[3]]), timber);
    const ties = [-4, 4].map(z => beam(g, [-FX, 6.5, z], [FX, 6.5, z], 0.7, kit.mat(0x8c8f93, { unique: true, metalness: 0.4, roughness: 0.5, emissive: 0xffc04a, emissiveIntensity: 0 })));
    const barges = [];
    if (withBarges) for (const s of [-1, 1]) {
      const bg = new THREE.Group(); bg.position.set(s * 79, 0, 0); g.add(bg);
      kit.box(bg, [8, 3, 35], 0x55606a, [0, 2.0, 0]);
      kit.box(bg, [8.2, 0.3, 35.2], 0x8a3a2e, [0, 2.0, 0]);
      for (const z of [-4, 4]) kit.box(bg, [3, 0.9, 3], 0x7a5a3a, [s * 3, 5.0, z]);
      barges.push(bg);
    }
    g.visible = false; return { g, im, ties, barges, n: FB.length };
  }
  const form = makeForm(true);       // the one real form
  const demo = makeForm(false);      // S6 explainer
  demo.g.position.set(0, 0, 0);
  const trio = XC.map(xc => { const f = makeForm(false); f.g.position.set(xc, 0, 0); return f; });
  // forests of props under the trio (S7)
  const propList = [];
  for (const xc of XC) for (let x = -80; x <= 80; x += 5) for (const z of [-4, 0, 4]) { const yb = height(xc + x, z) - 1; propList.push([[xc + x, yb, z], [xc + x, 6.5, z], 0.55]); }
  const props = beams(scene, propList, timber); props.visible = false;
  const propGeoBase = props.instanceMatrix.array.slice();

  // timber yard (beach build site)
  const BZ = -268, BX = -(shore(BZ - 79) + shore(BZ + 79)) / 2 - 12;
  const beachY = Math.max(height(BX, BZ - 79), height(BX, BZ + 79), height(BX - 4, BZ - 79), height(BX - 4, BZ + 79)) - 2.0;
  const yard = new THREE.Group(); scene.add(yard); yard.visible = false;
  const yr = rng(8), logs = [];
  for (let n = 0; n < 14; n++) { const z = BZ - 70 + n * 11 + yr() * 4, x = BX - 22 - yr() * 8, y = height(x, z);
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 9, 7), timber); m.rotation.z = Math.PI / 2; m.rotation.y = 0.2 * (n % 3 - 1); m.position.set(x + (k % 3) * 0.95 - 0.95, y + 0.45 + Math.floor(k / 3) * 0.85, z); m.castShadow = true; yard.add(m); }
    logs.push([x, z]); }
  const crew = []; for (let k = 0; k < 16; k++) { const z = BZ - 75 + k * 10, x = BX - 9 - (k % 3) * 3; const p = kit.person(yard, [x, height(x, z), z], 1.3); crew.push(p); }
  const sawHorse = []; for (let k = 0; k < 6; k++) { const z = BZ - 60 + k * 24, x = BX - 16; sawHorse.push(kit.box(yard, [3, 1.2, 0.8], 0x9a7a52, [x, height(x, z), z])); }

  // ---------------- superstructure (S16+) ----------------
  const colMat = kit.mat(0xd2ccbf);
  const cols = [];
  for (const xc of XC) for (let dx = -84; dx <= 84; dx += 12) { const top = yI(dx) + dep(dx); if (top > YD0 - 2.5) continue;
    for (const z of [-3.5, 3.5]) { const m = beam(scene, [xc + dx, top - 0.6, z], [xc + dx, YD0 - 0.6, z], 1.2, colMat); m.visible = false; cols.push({ m, len: m.userData.len, d: Math.abs(xc + dx) / 450 }); } }
  for (const x of XP) for (const z of [-3.5, 3.5]) { const m = beam(scene, [x, YS + 2, z], [x, YD0 - 0.6, z], 3.2, colMat, 3.2); m.visible = false; cols.push({ m, len: m.userData.len, d: Math.abs(x) / 450 }); }
  const approach = [];
  for (const s of [-1, 1]) for (let a = 305; a < XE; a += 26) { const x = s * a, yb = Math.min(height(x, -4), height(x, 4)) - 1; if (yb > YD0 - 3) continue;
    for (const z of [-3.5, 3.5]) { const m = beam(scene, [x, yb, z], [x, YD0 - 0.6, z], 2.4, colMat, 2.4); m.visible = false; cols.push({ m, len: m.userData.len, d: a / 450 }); approach.push([x, z]); } }
  // two-level lattice deck, two halves that slide out of the banks
  const deckMat = kit.mat(0xddd7ca), trussMat = kit.mat(0xcfc9bc);
  const deckHalves = [-1, 1].map(s => {
    const g = new THREE.Group(); scene.add(g);
    const slabs = [[YD0 - 0.3, 0.6, 10.4], [YD1 - 0.35, 0.7, 11.4]];
    for (const [y, h, w] of slabs) { const m = kit.box(g, [XE, h, w], 0, [s * XE / 2, y, 0], { material: deckMat, center: true }); }
    for (const z of [-5.55, 5.55]) kit.box(g, [XE, 1.1, 0.3], 0, [s * XE / 2, YD1 + 0.55, z], { material: deckMat, center: true });   // parapets
    kit.box(g, [XE, 0.05, 0.25], 0xf2f0e8, [s * XE / 2, YD1 + 0.03, 0], { center: true });
    const L = [];
    for (let a = 0; a < XE; a += 6) for (const z of [-5, 5]) {
      const x0 = s * a, x1 = s * (a + 6);
      L.push([[x0, YD0, z], [x0, YD1 - 0.7, z], 0.5]);
      L.push([[(a / 6) % 2 ? x0 : x1, YD0, z], [(a / 6) % 2 ? x1 : x0, YD1 - 0.7, z], 0.4]);
    }
    beams(g, L, trussMat);
    const BL = []; for (let a = 0.5; a < XE; a += 1.2) for (const z of [-5.72, 5.72]) BL.push([[s * a, YD1 + 0.08, z], [s * a, YD1 + 1.02, z], 0.4, 0.1]);
    beams(g, BL, kit.mat(0x7d776b));
    // rails on lower level
    for (const z of [-0.75, 0.75]) kit.box(g, [XE, 0.2, 0.15], 0x8d949b, [s * XE / 2, YD0 + 0.1, z], { center: true });
    g.visible = false; return { g, s };
  });
  const cars = [];
  for (let n = 0; n < 16; n++) { const dirn = n % 2 ? 1 : -1; const c = kit.car(scene, [0, YD1, 0], style.PALETTE.cars[n % 7], dirn > 0 ? 0 : Math.PI); c.visible = false; cars.push({ c, dirn, x0: n * 61 }); }
  const trainG = new THREE.Group(); scene.add(trainG); trainG.visible = false;
  for (let k = 0; k < 5; k++) { const x = -k * 15; kit.box(trainG, [14.4, 3.0, 2.9], k === 0 ? 0x3d6fb0 : 0xe8e2d2, [x, 0.4, 0]); for (let w = 0; w < 4; w++) kit.box(trainG, [2, 0.9, 2.95], 0x30404c, [x - 5 + w * 3.3, 1.9, 0]); }
  // sailing boats in the estuary
  const sailers = [];
  for (let n = 0; n < 9; n++) { const b = boat(kit, scene, [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], n % 2 === 0, 1.2); sailers.push({ b, x: -250 + n * 62, z0: n * 137, v: 5 + (n % 3) * 2 }); }

  // ---------------- Gus ----------------
  const GP = new THREE.Vector3(-87.2, YS + 2, 7.0);
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const line = new THREE.Group(); form.g.add(line); line.visible = false;
  // washing line between the form's first verticals on the outer rib (local coords)
  const LA = [-FX + 0.6, 9.2, 4.9], LB = [-FX + 10.5, 9.9, 4.9];
  beam(line, LA, LB, 0.08, kit.mat(0xffffff));
  const socks = [0xe8402f, 0xffd84a, 0x4f8fd6, 0x6cc3a0].map((c, k) => { const g = new THREE.Group(); line.add(g); const fx = 0.18 + k * 0.22;
    g.position.set(lerp(LA[0], LB[0], fx), lerp(LA[1], LB[1], fx) - 0.05, 4.97);
    kit.box(g, [0.45, 1.1, 0.12], c, [0, -1.1, 0]); kit.box(g, [0.75, 0.42, 0.12], c, [0.15, -1.25, 0]); kit.box(g, [0.5, 0.18, 0.14], 0xffffff, [0, -0.2, 0]);
    kit.box(g, [0.12, 0.35, 0.18], 0xb07a45, [0, -0.15, 0]); return g; });
  const bubSocks = kit.bubble(scene, 'My socks!', [0, 0, 0], 1.6); bubSocks.visible = false;
  const gusF = kit.pigeon(scene, 1.1); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  const EX = -140, EZ = 5.55, EY = YD1 + 1.1;

  // weight arrows (S13)
  const arrows = [];
  for (let k = 0; k < 5; k++) { const g = new THREE.Group(); scene.add(g); const m = kit.mat(0xe8402f, { emissive: 0xc0301f, emissiveIntensity: 0.4 });
    kit.box(g, [1.2, 7, 1.2], 0, [0, 2, 0], { material: m }); const h = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.4, 4), m); h.rotation.x = Math.PI; h.position.y = 0.5; g.add(h); g.visible = false; arrows.push({ g, dx: -60 + k * 30 }); }
  // markers
  const dimMat = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 });
  const dim186 = kit.rod(scene, [XC[0] - HALF, YS + 3, 9], [XC[0] + HALF, YS + 3, 9], 0.9, 0, { material: dimMat }); dim186.visible = false;
  const ends186 = [-1, 1].map(s => { const m = kit.box(scene, [1.2, 8, 1.2], 0, [XC[0] + s * HALF, YS - 1, 9], { material: dimMat }); m.visible = false; return m; });

  // HUD labels
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('7 m TIDE', w7 - 0.1, T0(1), 0.95, 0.15);
  hud('TWICE A DAY', wTwice - 0.15, T0(4), 0.95, 0.11, { color: '#ffd84a' });
  hud('186 m', w186 - 0.1, wRec - 0.25, 0.95, 0.2);
  hud('WORLD RECORD', wRec - 0.1, T0(5), 0.95, 0.11, { color: '#ffd84a' });
  hud('CENTRING', wCent - 0.1, T0(7), 0.95, 0.13);
  hud('3 FORESTS', T0(7) + 0.75, T0(8), 0.95, 0.13);
  hud('TIE', wTie - 0.1, T0(10), 0.95, 0.15, { color: '#ffd84a' });
  hud('HIGH TIDE', wHigh - 0.1, T0(11), 0.95, 0.13);
  hud('HEAVY', wHeavy - 0.15, T0(15), 0.95, 0.15, { color: '#ff7a5c' });
  hud('HOLLOW BOX', wHollow - 0.1, T0(16), 0.95, 0.12);
  hud('888 m', w888 - 0.1, T0(18), 0.95, 0.2);
  hud('1930', w1930 - 0.1, T0(19), 0.95, 0.2);
  hud('PLOUGASTEL BRIDGE', T0(19) + 0.5, T0(20), 1.25, 0.1);
  hud('Brittany, France', T0(19) + 1.1, T0(20), 0.85, 0.08);
  const redX = kit.label(scene, 'X', [0, 0, 0], 4, { color: '#ff3b30' }); redX.visible = false;

  // ---------------- form path ----------------
  const leg3 = (A, B, k) => { // lower-out-across-in path: A,B = [x,z]; k 0..1
    const ZO = -45, L1 = Math.abs(ZO - A[1]), L2 = Math.abs(B[0] - A[0]), L3 = Math.abs(B[1] - ZO), tot = L1 + L2 + L3, d = ease.inOut(k) * tot;
    if (d < L1) return [A[0], lerp(A[1], ZO, d / L1)];
    if (d < L1 + L2) return [lerp(A[0], B[0], (d - L1) / L2), ZO];
    return [B[0], lerp(ZO, B[1], (d - L1 - L2) / L3)];
  };
  const formAt = t => { // returns {x,z,ry} or null
    if (t < T0(8)) return null;
    if (t < T0(10) + 1.0) return { x: BX, z: BZ, ry: Math.PI / 2 };
    if (t < T0(11)) { const k = prog(t, T0(10) + 1.0, 2.8, ease.inOut), k2 = prog(t, T0(10) + 1.0, 1.4, ease.inOut);
      const P0 = [BX, BZ], P1 = [XC[0], -70], P2 = [XC[0], 0];
      const x = k < 0.6 ? lerp(P0[0], P1[0], ease.out(k / 0.6)) : P1[0], z = k < 0.6 ? lerp(P0[1], P1[1], k / 0.6) : lerp(P1[1], P2[1], (k - 0.6) / 0.4);
      return { x, z, ry: lerp(Math.PI / 2, 0, k2) }; }
    if (t < T0(12)) { const p = leg3([XC[0], 0], [XC[1], 0], prog(t, T0(11) + 2.4, 1.7, ease.linear)); return { x: p[0], z: p[1], ry: 0 }; }
    if (t < T0(15)) { const p = leg3([XC[1], 0], [XC[2], 0], prog(t, T0(12) + 2.7, T0(13) + 0.3 - T0(12) - 2.7, ease.linear)); return { x: p[0], z: p[1], ry: 0 }; }
    return null;
  };
  const archDone = (ai, t) => ai === 0 ? prog(t, T0(11) + 0.15, 1.5, ease.linear) : ai === 1 ? prog(t, T0(12) + 0.1, 1.4, ease.linear) : prog(t, T0(13) + 0.35, 1.0, ease.linear);
  const HOLLOW_SEG = arches[1].segs[7];

  let dir = null;
  on(t => {
    const w = tideAt(t);
    water.position.y = w;
    setGolden(prog(t, T0(18) + 0.5, 2.5));
    sun.target.position.set(t < T0(1) ? -330 : t >= T0(8) && t < T0(10) ? BX : 0, 0, t < T0(1) ? -90 : t >= T0(8) && t < T0(10) ? BZ : 0);
    sun.position.set(sun.target.position.x + 160, 260 - 120 * prog(t, T0(18) + 0.5, 2.5), sun.target.position.z + 200);

    // hook: boats bob on the tide
    moored.forEach(({ b, x, z, k }) => { b.visible = t < T0(10); b.position.set(x, w + 0.3 + Math.sin(t * 2.2 + k) * 0.15, z); b.rotation.z = Math.sin(t * 1.7 + k) * 0.05; });
    sailers.forEach(s => { const z = -500 + ((s.z0 + s.v * t) % 1000); s.b.position.set(s.x, w + 0.4, z); s.b.rotation.y = -Math.PI / 2; s.b.visible = height(s.x, z) < w - 1 && !(t >= T0(7) && t < T0(8)); });

    // S1-S3 naive piers, cofferdams
    naive.forEach(p => {
      const ta = T0(1) + 0.1 + Math.abs(p.x - 30) / 75 * 0.3, k = prog(t, ta, 0.8, ease.back);
      p.g.visible = t >= ta && t < T0(4); p.ring.visible = p.pool.visible = t >= T0(2) && t < T0(4);
      if (p.g.visible) { const hh = Math.max(0.01, p.h * Math.min(1, k)); p.m.scale.y = hh; p.m.position.y = hh / 2; p.cap.position.y = hh - 2.5; p.cap.visible = k > 0.95;
        const sink = prog(t, T0(3) + 3.2 + p.n * 0.05, 1.0, ease.in); p.g.position.y = p.yb - 30 * sink; p.g.rotation.z = (p.n % 2 ? 1 : -1) * 0.25 * sink; }
      if (p.pool.visible) { const over = t > T0(3) + 0.9; p.pool.material = over ? poolWater : p.pool.material; p.pool.position.y = over ? Math.min(w, 2.6) : p.yb + 0.6; p.ring.position.y = p.yb + (2.8 - p.yb) / 2 - 30 * prog(t, T0(3) + 3.3, 1.0, ease.in); }
    });
    { const k = t >= T0(3) + 3.6 && t < T0(4) ? prog(t, T0(3) + 3.6, 0.3, ease.back) : 0; redX.visible = k > 0; if (dir && k > 0) placeHud(camera, redX, 0, -1.0, 0.3 * k); }

    // S4+ piers & ghost arches
    piers.forEach(p => (p.m.visible = t >= T0(4)));
    ghosts.forEach((g, ai) => g.forEach(s => { s.m.visible = t >= T0(4) && t < T0(5) && s.rank < prog(t, T0(4) + 0.3 + ai * 0.35, 1.4, ease.out) + 0.02; }));
    ghostMat.opacity = t < T0(6) ? 0.8 : 0.35;
    const d186 = t >= w186 - 0.2 && t < T0(5); dim186.visible = d186; if (d186) kit.growRod(dim186, prog(t, w186 - 0.2, 0.7, ease.out)); ends186.forEach(e => (e.visible = d186));
    // S5 wet arch slumps
    wet.forEach(s => { s.m.visible = t >= T0(5) && t < T0(6); if (!s.m.visible) return; const k = prog(t, T0(5) + 0.6, 1.6, ease.in) * (1 - (s.dx / HALF) ** 2);
      const sag = 38 * k; s.m.position.y = s.y0 - sag; s.m.rotation.z = s.r0 * (1 - 1.6 * prog(t, T0(5) + 0.6, 1.6, ease.in)); });
    splash.forEach(s => { s.m.visible = t >= T0(5) + 1.8 && t < T0(6); if (!s.m.visible) return; const ph = ((t * 1.4 + s.ph) % 1); s.m.position.set(s.x + Math.cos(s.a) * 3, w + ph * (1 - ph) * 16, Math.sin(s.a) * 6); s.m.scale.setScalar(1 - ph * 0.6); });
    // S6 demo form grows under a ghost arch
    demo.g.visible = t >= T0(6) && t < T0(7); if (demo.g.visible) demo.im.count = Math.floor(demo.n * prog(t, T0(6) + 0.2, 3.2, ease.inOut));
    if (t >= T0(6) && t < T0(7)) ghosts[1].forEach(s => (s.m.visible = true));
    // S7 three forms on forests of props, swaying in the current
    trio.forEach((f, n) => { f.g.visible = t >= T0(7) && t < T0(8); if (f.g.visible) { f.im.count = Math.floor(f.n * prog(t, T0(7) + n * 0.3, 0.8)); f.g.rotation.x = Math.sin(t * 6 + n) * 0.006 * prog(t, T0(7) + 1.6, 1); } });
    props.visible = t >= T0(7) && t < T0(8);
    if (props.visible) { const k = prog(t, T0(7) + 0.1, 0.9, ease.out), M = new THREE.Matrix4(), arr = props.instanceMatrix.array; arr.set(propGeoBase);
      for (let i = 0; i < propList.length; i++) { M.fromArray(propGeoBase, i * 16); const sway = Math.sin(t * 7 + i * 0.7) * 0.05 * prog(t, T0(7) + 1.5, 1); const R = new THREE.Matrix4().makeRotationX(sway); const Sc = new THREE.Matrix4().makeScale(1, k, 1); M.multiply(R).multiply(Sc); M.toArray(arr, i * 16); }
      props.instanceMatrix.needsUpdate = true; }

    // S8+ the real form
    yard.visible = t >= T0(8) && t < T0(11);
    crew.forEach((p, n) => { p.position.y = height(p.position.x, p.position.z) + Math.abs(Math.sin(t * 5 + n)) * 0.35; p.rotation.y = Math.sin(t * 2 + n) * 0.7; });
    const F = formAt(t);
    form.g.visible = !!F;
    if (F) {
      form.g.position.set(F.x, Math.max(t < T0(11) ? beachY : -99, w - TIDE), F.z); form.g.rotation.y = F.ry;
      form.im.count = t < T0(9) + 0.2 ? Math.floor(form.n * 0.15) : Math.floor(form.n * (0.15 + 0.85 * prog(t, T0(9) + 0.2, 2.6, ease.inOut)));
      const tk = prog(t, wTie - 0.1, 0.5, ease.back); form.ties.forEach(m => { m.visible = t >= wTie - 0.1; m.scale.y = m.userData.len * Math.max(0.01, Math.min(1, tk)); m.material.emissiveIntensity = t < T0(10) ? 1.2 * (1 - prog(t, wTie + 0.4, 1.2)) : 0; });
      form.barges.forEach((b, n) => { b.rotation.z = Math.sin(t * 1.3 + n) * 0.01; });
    }
    // arches cast over the form
    arches.forEach(a => {
      const k = archDone(a.ai, t), base = a.ai === 0 ? T0(11) : a.ai === 1 ? T0(12) : T0(13);
      a.segs.forEach(s => { s.outer.visible = t >= base && k >= s.rank * 0.98; });
      const cur = prog(t, base + 1.4, 1.2); a.mat.color.setHex(0x8f8a80).lerp(new THREE.Color(0xd9d3c6), t < base ? 1 : cur); a.mat.emissiveIntensity = t >= base && k < 1 ? 0.35 : 0;
    });
    // S15 hollow box: one segment slides out and turns its open end to the camera
    { const s = HOLLOW_SEG, k = prog(t, T0(15) + 0.1, 1.0, ease.inOut), back = prog(t, T0(16) + 0.1, 0.6, ease.inOut), kk = k * (1 - back);
      s.outer.position.copy(s.p0); s.outer.position.z += 14 * kk; s.outer.position.y += 2 * kk; s.outer.rotation.y = -Math.PI / 2 * kk * 0.85; }
    // S13 weight arrows
    arrows.forEach((a, n) => { a.g.visible = t >= wHeavy - 0.3 && t < T0(15); if (!a.g.visible) return; const xx = XC[2] + a.dx, top = yI(a.dx) + dep(a.dx);
      const k = prog(t, wHeavy - 0.3 + n * 0.08, 0.4, ease.out); a.g.position.set(xx, top + 2 + 16 * (1 - k) + Math.abs(Math.sin(t * 6 + n)) * 0.8, 0); });
    // S16-17 columns + deck
    cols.forEach(c => { const ta = T0(16) + 0.15 + c.d * 1.3; c.m.visible = t >= ta; if (c.m.visible) c.m.scale.y = c.len * Math.max(0.01, prog(t, ta, 0.6, ease.out)); });
    deckHalves.forEach(h => { h.g.visible = t >= T0(17) - 0.2; if (h.g.visible) h.g.position.x = h.s * XE * 1.0 * (1 - prog(t, T0(17) - 0.2, 3.4, ease.inOut)); });
    const roadOn = t >= T0(17) + 3.2;
    cars.forEach(c => { c.c.visible = roadOn; if (!roadOn) return; const span = 2 * XE - 20, xx = -XE + 10 + ((c.x0 + 14 * (t - T0(17))) % span); c.c.position.set(c.dirn > 0 ? xx : -xx, YD1, c.dirn > 0 ? -2.4 : 2.4);
      if (t >= T0(20) - 0.1 && Math.abs(c.c.position.x - EX) < 30) c.c.visible = false; });
    trainG.visible = t >= T0(17) + 3.2 && t < T0(20); if (trainG.visible) trainG.position.set(-300 + (t - T0(17) - 3.2) * 26, YD0, 0);

    if (dir) dir.apply(t);
    // S12 Gus pegs washing on the form, the form floats away
    const gOn = t >= T0(12) && t < T0(13);
    gus.visible = gOn; line.visible = t >= T0(12) && t < T0(15);
    if (line.visible) socks.forEach((s, k) => { const ta = T0(12) + 0.7 + k * 0.45; pop(s, t, ta, 0.3); s.rotation.z = Math.sin(t * 3 + k) * 0.08; });
    if (gOn) {
      const t0 = T0(12), leave = t >= wAway - 0.3;
      const peck = t < T0(12) + 2.6 ? Math.max(0, Math.sin((t - t0) * 9)) : 0;
      gus.position.copy(GP); gus.position.y += leave ? Math.abs(Math.sin((t - wAway) * 9)) * 0.5 * (1 - prog(t, wAway + 0.8, 0.4)) : 0;
      gus.rotation.set(0, leave ? -1.25 + Math.sin(t * 3) * 0.15 : -0.45 + 0.15 * Math.sin(t * 2), peck * 0.25);
      if (leave && t < wAway + 0.8) { gusWings.forEach(wg => wg.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else { gus.userData.flap(t, false); gusWings.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); }
    }
    bubSocks.visible = false;
    if (t >= wAway - 0.2 && t < T0(13)) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubSocks.position.copy(GP).addScaledVector(cr, 1.2).add(new THREE.Vector3(0, 2.9, 0)); pop(bubSocks, t, wAway - 0.2); }

    // ending Gus on the parapet, turned ~64 deg from the camera
    gusF.visible = t >= T0(20) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(20) - 0.05, 0.45, ease.out);
      gusF.position.set(EX, EY + lerp(2.0, 0, k), EZ);
      const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
      gusF.rotation.set(0, face - 1.12, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const b = Math.max(0, Math.sin(t * 7)) * 0.14; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
    }
    bubNext.visible = false;
    if (t >= T0(20) + 0.35) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(cr, 0.85).add(new THREE.Vector3(0, 0.95, 0)); kit.popScale(bubNext, prog(t, T0(20) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  const gulls = [];
  for (let n = 0; n < 9; n++) { const g = new THREE.Group(); scene.add(g); const m = kit.mat(0xf4f4f0);
    for (const sd of [-1, 1]) { const w = kit.box(g, [0.35, 0.04, 0.8], 0, [0, 0, sd * 0.4], { material: m, center: true }); w.userData.sd = sd; }
    kit.box(g, [0.55, 0.16, 0.16], 0, [0, 0, 0], { material: m, center: true }); g.visible = false; gulls.push({ g, n }); }
  on(t => gulls.forEach(({ g, n }) => { g.visible = t >= T0(20) - 0.1; if (!g.visible) return;
    const tt = t - T0(20), x = EX + 40 - tt * (7 + (n % 3)) - n * 4, y = EY + 9 + (n % 4) * 1.6 + Math.sin(tt * 2 + n) * 0.5, z = EZ - 30 - (n % 3) * 8;
    g.position.set(x, y, z); g.rotation.y = Math.PI; g.children.forEach(c => { if (c.userData.sd) c.rotation.x = c.userData.sd * Math.sin(tt * 9 + n) * 0.6; }); }));
  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  // S0 hook: skim past the mooring posts and bobbing boats as the tide climbs the gauge
  dir.follow(0, (t, u) => { const z = lerp(-172, -64, ease.out(u) * 0.3 + u * 0.7), x = postX(z) + 11;
    return { pos: [x, 6.4 - 0.9 * u, z], look: [postX(z + 16) - 5, 1.8, z + 16] }; });
  dir.add({ t0: T0(1), from: { pos: [78, 8, 48], look: [-60, 22, 0] }, to: { pos: [34, 16, 27], look: [-95, 22, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(2), orbit: { center: [-75, 0, 0], radius: 32, radius2: 24, height: 25, height2: 15, a0: 0.15, a1: 1.3, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(4), from: { pos: [-52, 5, 30], look: [-140, 26, 0] }, to: { pos: [-155, 14, 50], look: [-220, 22, 0] }, push: 0, drift: 0.25, ease: ease.inOut })
    .add({ t0: T0(5), from: { pos: [58, 10, 46], look: [0, 24, 0] }, to: { pos: [22, 6, 30], look: [0, 12, 0] }, push: 0, drift: 0.35 })
    .add({ t0: T0(6), from: { pos: [44, 8, 30], look: [-10, 18, 0] }, to: { pos: [8, 14, 20], look: [-35, 22, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(7), from: { pos: [-82, 6, 16], look: [-170, 12, -4] }, to: { pos: [24, 7, 14], look: [-80, 14, -4] }, push: 0, drift: 0.2 })
    .add({ t0: T0(8), orbit: { center: [BX, beachY + 14, BZ], radius: 66, radius2: 44, height: 5, height2: 0, a0: 1.35, a1: 0.25, lookY: 0 }, push: 0, drift: 0 });
  // S10 follow the floating form
  dir.follow(T0(10), (t, u) => { const F = formAt(t) || { x: XC[0], z: 0 }, y = Math.max(beachY, tideAt(t) - TIDE);
    return { pos: [F.x + 62 - 30 * u, y + 16 - 3 * u, F.z + 70 - 22 * u], look: [F.x - 10, y + 14, F.z] }; });
  dir.add({ t0: T0(11), from: { pos: [-132, 24, 56], look: [-186, 24, 0] }, to: { pos: [-48, 14, 70], look: [-80, 16, -30] }, push: 0, drift: 0.2, ease: ease.inOut })
    .add({ t0: T0(12), fov: 42, from: { pos: [-76.4, 11.6, 15.6], look: [-84.2, 9.3, 5.6] }, to: { pos: [-80.4, 10.3, 13.0], look: [-84.8, 9.4, 5.6] }, push: 0, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: [244, 9, 66], look: [186, 22, 0] }, to: { pos: [204, 18, 40], look: [186, 22, 0] }, push: 0, drift: 0.3 });
  // S15 look into the open end of the slid-out segment
  { const s = HOLLOW_SEG, P = s.p0;
    dir.add({ t0: T0(15), from: { pos: [P.x + 14, P.y + 9, P.z + 52], look: [P.x, P.y + 1.5, P.z + 12] }, to: { pos: [P.x + 2, P.y + 4, P.z + 25], look: [P.x, P.y + 1.8, P.z + 14] }, push: 0, drift: 0.3 }); }
  dir.add({ t0: T0(16), from: { pos: [-235, 20, 46], look: [-150, 32, 0] }, to: { pos: [-60, 42, 30], look: [20, 40, 0] }, push: 0, drift: 0.2, ease: ease.inOut })
    .add({ t0: T0(18), from: { pos: [28, 6, 42], look: [100, 24, 0] }, to: { pos: [74, 9, 19], look: [140, 30, -10] }, push: 0, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: [182, 15, 116], look: [40, 28, 0] }, to: { pos: [116, 28, 68], look: [10, 30, 0] }, push: 0, drift: 0.25 });
  // S20 ending: slide alongside Gus at constant distance, outside the parapet
  dir.follow(T0(20), (t, u) => { const a = lerp(0.9, -0.7, u), r = lerp(6.3, 6.0, u), fl = 0.32 * (1 - Math.cos((t - T0(20)) * 4.4)) / 2;
    return { pos: [EX + Math.sin(a) * r, EY + 1.0 + fl, EZ + Math.cos(a) * r], look: [EX, EY + 2.45 + fl, EZ] }; });
  dir.punch([w7, T0(2), wTwice, w186, wRec, T0(5) + 1.2, wCent, T0(8), wTie, wHigh, wAway, wHeavy, wHollow, w888, w1930, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: T0(3) + 3.6, type: 'thud' }, { t: T0(5) + 1.9, type: 'thud' }, { t: wTie, type: 'ding' }, { t: T0(10) + 4.2, type: 'ding' }, { t: T0(12) + 0.7, type: 'pop' }, { t: T0(12) + 1.15, type: 'pop' }, { t: T0(12) + 1.6, type: 'pop' }, { t: T0(12) + 2.05, type: 'pop' }, { t: wAway - 0.2, type: 'pop' }, { t: wHeavy, type: 'thud' }, { t: T0(20) + 0.35, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity ----------------
  {
    const bad = [];
    const inBox = (c, x0, x1, y0, y1, z0, z1) => c.x > x0 && c.x < x1 && c.y > y0 && c.y < y1 && c.z > z0 && c.z < z1;
    for (let t = 0; t < timing.duration; t += 0.1) {
      dir.apply(t); const c = camera.position; let why = '';
      if (c.y < height(c.x, c.z) + 2) why = 'terrain';
      if (!why && c.y < tideAt(t) + 1.5) why = 'water';
      for (let i = -1; i <= 1 && !why; i++) for (let j = -1; j <= 1 && !why; j++) for (const tr of TG.get((Math.floor(c.x / 12) + i) + ',' + (Math.floor(c.z / 12) + j)) || []) if (Math.hypot(c.x - tr[0], c.z - tr[2]) < 2.2 * tr[3] + 1 && c.y < tr[1] + TREE_TOP * tr[3] + 1) { why = 'tree'; break; }
      if (!why) for (const h of houses) if (Math.hypot(c.x - h.x, c.z - h.z) < h.r && c.y < h.top) { why = 'house'; break; }
      if (!why) for (const p of posts) if (Math.hypot(c.x - p.x, c.z - p.z) < 1.5 && c.y < 9) { why = 'post'; break; }
      if (!why && t >= T0(4)) for (const x of XP) if (inBox(c, x - 8, x + 8, -20, YS + 3, -13, 13)) why = 'pier';
      if (!why && t >= T0(11)) for (const xc of XC) if (Math.abs(c.x - xc) < HALF && Math.abs(c.z) < AW / 2 + 1 && Math.abs(c.y - mid(c.x - xc)) < dep(c.x - xc) / 2 + 1) why = 'arch';
      if (!why && t >= T0(16)) if (Math.abs(c.z) < 6.5 && c.y > YD0 - 2 && c.y < YD1 + 2.5 && Math.abs(c.x) < XE) why = 'deck';
      if (!why && t >= T0(16)) for (const xc of XC) if (Math.abs(c.x - xc) < HALF && Math.abs(c.z) < 5 && c.y > mid(c.x - xc) && c.y < YD0) why = 'columns';
      if (!why) for (const s of sailers) { const z = -500 + ((s.z0 + s.v * t) % 1000); if (height(s.x, z) < tideAt(t) - 1 && !(t >= T0(7) && t < T0(8)) && Math.hypot(c.x - s.x, c.z - z) < 7 && c.y < tideAt(t) + 11) { why = 'sailboat'; break; } }
      if (!why && t < T0(10)) for (const m of moored) if (Math.hypot(c.x - m.x, c.z - m.z) < 4.5 && c.y < tideAt(t) + 3) { why = 'moored'; break; }
      const F = formAt(t);
      if (!why && F) { const lx = (c.x - F.x) * Math.cos(F.ry) - (c.z - F.z) * Math.sin(F.ry), lz = (c.x - F.x) * Math.sin(F.ry) + (c.z - F.z) * Math.cos(F.ry); const fy = Math.max(t < T0(11) ? beachY : -99, tideAt(t) - TIDE); if ((Math.abs(lx) < FX + 1.5 && Math.abs(lz) < 5.5 && c.y < fy + YS + RISE + 2) || (Math.abs(Math.abs(lx) - 79) < 5 && Math.abs(lz) < 18.5 && c.y < fy + 6.5)) why = 'form'; }
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('plougastel: camera inside geometry at ' + bad.join(' '));
    // ending metrics for Gus
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(20) + 0.6, T0(20) + 2, timing.duration - 0.05]) {
      updaters.forEach(f => f(t)); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gusF.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').forEach(l => { const v = new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera); pts.push(v); });
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
      const body = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5); const bc = body.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * 1.1; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`plougastel ending t=${t.toFixed(2)}: width(bbox)=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...ys)) / 2 * 100).toFixed(1)}% bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  console.error(`plougastel: ${treeList.length} trees, form beams ${FB.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

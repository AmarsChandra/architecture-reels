// Phoenix Shot Tower (Baltimore): a tall hollow brick tower that turns falling molten metal into round pellets.
// Naive one-at-a-time mould with seams, the twist (let falling do the shaping), the hollow tower, the sieve at the top,
// surface tension, cooling in the fall, the water tank, the roll test (lumpy ones wobble off to be remelted),
// sieves + sacks, Gus adopting a lumpy reject on a leash, masons building from inside, thick walls + a million bricks,
// tallest until about 1846, the full height, golden reveal, Gus on a corner wall with the tapering tower behind.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, brickTex, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : END + 1);

  const SN = { hook: 0, mould: 1, slow: 2, twist: 3, tower: 4, sieve: 5, sphere: 6, cool: 7, tank: 8, lumpy: 9, roll: 10, sort: 11, gag1: 12, gag2: 13, masons: 14, walls: 15, tallest: 16, finale: 17, reveal: 18, follow: 19 };

  // ---------------- constants ----------------
  const H = 71.4, R0 = 6.1, R1 = 3.05, NS = 24, SH = H / NS;          // tower: height, base / top outer radius, segments
  const Ro = y => lerp(R0, R1, clamp(y / H)), Wt = y => lerp(1.65, 0.5, clamp(y / H)), Ri = y => Ro(y) - Wt(y);
  const TOPY = H - 0.45, TANKY = 1.2;                                  // droplets fall from the sieve to the tank water
  const BX = V3(1500, 0, 1500);                                        // the naive workshop (far away, own little room)
  const SXs = [-322, -262, -202, -142, -82, -22, 38, 98, 158, 218, 278], SZs = SXs;   // street centre lines
  const occB = [];                                                     // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]
  const wn = {};

  // ---------------- materials ----------------
  const brOut = brickTex(5, [170, 108, 88], 9); brOut.repeat.set(14, 2);
  const brIn = brickTex(6, [140, 92, 76], 8); brIn.repeat.set(9, 2);
  const outMat = new THREE.MeshStandardMaterial({ map: brOut, roughness: 0.95 });
  const inMat = new THREE.MeshStandardMaterial({ map: brIn, roughness: 0.95, side: THREE.BackSide, emissive: 0x3a2116, emissiveIntensity: 0.9 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xb98a72, roughness: 0.95, side: THREE.DoubleSide });
  const cutTex = brickTex(7, [158, 98, 80], 10, 8, 3); cutTex.repeat.set(1, 2);
  const cutMat = new THREE.MeshStandardMaterial({ map: cutTex, roughness: 0.95 });
  const winMat = kit.mat(0x3b2d28);

  // ---------------- ground, streets, blocks ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshStandardMaterial({ color: 0x8e9095, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const walkTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(41); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 196 + r() * 14; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(110,100,90,0.25)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });
  walkTex.repeat.set(12, 12);
  const padMat = new THREE.MeshStandardMaterial({ map: walkTex, color: 0xe6ddd0, roughness: 0.95 });
  const blocks = [];
  for (let a = 0; a < SXs.length - 1; a++) for (let b = 0; b < SZs.length - 1; b++) {
    const x0 = SXs[a] + 5, x1 = SXs[a + 1] - 5, z0 = SZs[b] + 5, z1 = SZs[b + 1] - 5;   // block + 2 m sidewalk
    blocks.push({ x0, x1, z0, z1 });
    meshBox(scene, new THREE.BoxGeometry(x1 - x0, 0.16, z1 - z0), padMat, [(x0 + x1) / 2, 0.08, (z0 + z1) / 2], false);
  }
  // lane dashes
  { const dl = []; for (const c of SXs) for (let s = -330; s < 330; s += 9) { dl.push({ p: [c, 0.02, s], s: [0.18, 0.03, 3.2] }); dl.push({ p: [s, 0.02, c], s: [3.2, 0.03, 0.18] }); }
    instBoxes(scene, kit.mat(0xe9e4d6), dl, false); }

  // rowhouses round every block perimeter (instanced, muted brick colours, windows on the faces)
  const houseTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,40,50,0.30)';
    for (const y of [14, 50]) for (const x of [22, 74]) g.fillRect(x, y, 26, 26);
    g.fillRect(22, 90, 26, 26); g.fillStyle = 'rgba(40,30,30,0.38)'; g.fillRect(76, 88, 22, 40);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, w, 6);
  });
  const houseMat = new THREE.MeshStandardMaterial({ map: houseTex, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x77706c, roughness: 0.95 });
  const hCols = [0xb57d68, 0xab7262, 0xc08c74, 0xc8a68c, 0xa47868, 0xcfb59e, 0xb98f7e];
  const houses = [];
  const rH = rng(12);
  const skipHouse = (x, z) => (x > -16 && x < 32 && z > -16 && z < 19) || (x > -62 && x < -28 && z > -62 && z < -28);
  for (const B of blocks) {
    const far = Math.max(Math.abs((B.x0 + B.x1) / 2), Math.abs((B.z0 + B.z1) / 2)) > 200;
    const sides = [[B.x0 + 2, B.z0 + 2, 1, 0], [B.x0 + 2, B.z1 - 2, 1, 0], [B.x0 + 2, B.z0 + 2, 0, 1], [B.x1 - 2, B.z0 + 2, 0, 1]];
    sides.forEach(([sx, sz, dx, dz], si) => {
      const L = dx ? B.x1 - B.x0 - 4 : B.z1 - B.z0 - 4;
      for (let s = 0; s < L - 3; ) {
        const w = 5 + rH() * 2.2, h = (far ? 10 : 9) + rH() * (far ? 9 : 4), d = 11;
        const cx = sx + dx * (s + w / 2) + (dz ? (si === 2 ? d / 2 : -d / 2) : 0);
        const cz = sz + dz * (s + w / 2) + (dx ? (si === 0 ? d / 2 : -d / 2) : 0);
        s += w;
        if ((dz && (s < 11 || s > L - 11))) continue;                // corners belong to the x-runs
        if (skipHouse(cx, cz)) continue;
        houses.push({ x: cx, z: cz, w: dx ? w : d, d: dx ? d : w, h, c: hCols[houses.length % hCols.length] });
      }
    });
  }
  instBoxes(scene, [houseMat, houseMat, roofMat, roofMat, houseMat, houseMat], houses.map(o => ({ p: [o.x, o.h / 2, o.z], s: [o.w - 0.15, o.h, o.d - 0.15], c: o.c })));
  instBoxes(scene, kit.mat(0x8a6a5c), houses.filter((o, i) => i % 1 === 0).map(o => ({ p: [o.x, o.h + 0.25, o.z], s: [o.w + 0.1, 0.5, o.d + 0.1] })), false);
  houses.forEach(o => occB.push([o.x - o.w / 2 - 0.8, -10, o.z - o.d / 2 - 0.8, o.x + o.w / 2 + 0.8, o.h + 1.5, o.z + o.d / 2 + 0.8, 0, 1e9]));
  // far filler city (low contrast)
  { const fl = [], rF = rng(29); for (let x = -900; x < 900; x += 30) for (let z = -900; z < 900; z += 30) { if (Math.max(Math.abs(x), Math.abs(z)) < 340 || rF() > 0.75) continue; const h = 10 + Math.pow(rF(), 2.5) * 45; fl.push({ p: [x + rF() * 6, h / 2, z + rF() * 6], s: [18 + rF() * 8, h, 18 + rF() * 8], c: [0xc9b8a8, 0xbfb2a6, 0xd0c4b4, 0xb9aea4][(x + z) / 30 & 3] }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ map: houseTex, roughness: 0.9 }), fl, false); }

  // street trees
  const treeList = [];
  { const rT = rng(17);
    for (const c of SZs) for (let x = -300; x < 300; x += 13) for (const sd of [-6.3, 6.3]) { const z = c + sd, xx = x + rT() * 3; if (rT() < 0.3 || Math.abs(xx - SXs.reduce((m, q) => Math.abs(q - xx) < Math.abs(m - xx) ? q : m, 1e9)) < 8) continue; if (c === -22 && (sd > 0 || (xx > -40 && xx < 40))) continue; treeList.push({ x: xx, z, h: 5 + rT() * 2 }); }
  }
  {
    const trM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 1, 5).translate(0, 0.5, 0), kit.mat(0x6b4f36), treeList.length);
    const crM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), treeList.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    treeList.forEach((o, i) => {
      d.position.set(o.x, 0, o.z); d.rotation.set(0, 0, 0); d.scale.set(1, o.h * 0.5, 1); d.updateMatrix(); trM.setMatrixAt(i, d.matrix);
      d.position.set(o.x, o.h * 0.68, o.z); d.rotation.set(0, i, 0); d.scale.set(o.h * 0.32, o.h * 0.3, o.h * 0.32); d.updateMatrix(); crM.setMatrixAt(i, d.matrix);
      crM.setColorAt(i, c.set([0x6f9a52, 0x7aa65c, 0x648d4a][i % 3]));
    });
    [trM, crM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });
  }
  // street lamps along Fayette Street (west of the tower)
  { const lp = []; for (let x = -320; x < -30; x += 11) { if (SXs.some(q => Math.abs(q - x) < 7)) continue; for (const z of [-16.0, -28.0]) { lp.push({ p: [x, 2.3, z], s: [0.14, 4.6, 0.14] }); lp.push({ p: [x, 4.55, z + (z > -22 ? -0.45 : 0.45)], s: [0.16, 0.12, 1.0] }); } }
    instBoxes(scene, kit.mat(0x2f3338), lp, true); }
  // cars and walkers
  const cars = [];
  for (let n = 0; n < 26; n++) {
    const alongX = n % 2 === 0, lane = (n >> 1) % 2 ? 1 : -1, street = [-22, 38, -82, 98][(n >> 2) % 4];
    const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]); cars.push({ c, alongX, lane, street, x0: n * 61, v: 9 + (n % 3) * 2 });
  }
  const carPos = (o, t) => { const s = -300 + (((o.x0 + o.lane * o.v * t) % 600) + 600) % 600; return o.alongX ? [s, o.street + o.lane * 2.5] : [o.street - o.lane * 2.5, s]; };
  const walkers = [];
  { const rW = rng(44); for (let n = 0; n < 44; n++) { const p = kit.person(scene, [0, 0.16, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); const street = [-82, 38, 98, -142][n % 4]; walkers.push({ p, street, side: rW() < 0.5 ? -6 : 6, d: n % 2 ? 1 : -1, x0: rW() * 400, v: 1.1 + rW() * 0.4, ph: rW() * 6, alongX: n % 3 !== 0 }); } }

  // ---------------- the tower (segments, two halves each, so it can be cut away) ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const segs = [];
  const shadowed = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  for (let i = 0; i < NS; i++) {
    const y0 = i * SH, y1 = y0 + SH, g = new THREE.Group(); g.position.y = y0; tower.add(g);
    const half = (front) => {
      const hg = new THREE.Group(); g.add(hg);
      const ts = front ? Math.PI / 2 : -Math.PI / 2;
      const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(Ro(y1), Ro(y0), SH, 28, 1, true, ts, Math.PI), outMat)); o.position.y = SH / 2; hg.add(o);
      const n = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(Ri(y1), Ri(y0), SH, 28, 1, true, ts, Math.PI), inMat)); n.position.y = SH / 2; hg.add(n);
      const cap = shadowed(new THREE.Mesh(new THREE.RingGeometry(Ri(y1), Ro(y1), 28, 1, front ? 0 : Math.PI, Math.PI), capMat)); cap.rotation.x = -Math.PI / 2; cap.position.y = SH - 0.01; hg.add(cap);
      // small windows in a few columns, every third segment
      if (i % 3 === 1 && i < NS - 2) for (const th of front ? [Math.PI, Math.PI * 0.62, Math.PI * 1.38] : [0, Math.PI * 0.38, -Math.PI * 0.38]) {
        const r = Ro(y0 + SH / 2) - 0.12, wm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 0.5), winMat);
        wm.position.set(r * Math.sin(th), SH / 2, r * Math.cos(th)); wm.rotation.y = th; hg.add(wm);
      }
      return hg;
    };
    const front = half(true), back = half(false);
    const cut = new THREE.Group(); g.add(cut);
    for (const s of [1, -1]) { const ym = (y0 + y1) / 2, m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(Wt(ym), SH, 0.06), cutMat)); m.position.set(s * (Ri(ym) + Ro(ym)) / 2, SH / 2, -0.03); cut.add(m); }
    segs.push({ g, front, back, cut, y0, y1 });
  }
  // base: door arch (front), inner floor
  const door = new THREE.Group(); segs[0].front.add(door);
  kit.box(door, [1.7, 2.6, 0.6], 0x3b2d28, [0, 0, -Ro(1.3) + 0.1]); kit.box(door, [2.1, 0.25, 0.7], 0xc9b29a, [0, 2.6, -Ro(2.7) + 0.1]);
  { const fl = new THREE.Mesh(new THREE.CircleGeometry(Ri(0) + 0.05, 32), new THREE.MeshStandardMaterial({ color: 0x8c7a6c, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.17; fl.receiveShadow = true; scene.add(fl); }
  // top: corbelled band + coping, as halves too
  const topF = new THREE.Group(), topB = new THREE.Group(); tower.add(topF, topB);
  const corbelMat = new THREE.MeshStandardMaterial({ map: brOut, color: 0xf2e6dc, roughness: 0.95, side: THREE.DoubleSide });
  [[H - 7.2, 0.5, 0.18], [H - 6.7, 0.5, 0.34], [H - 6.2, 0.6, 0.5], [H - 0.6, 0.6, 0.28]].forEach(([y, h, out]) => {
    for (const [grp, ts] of [[topF, Math.PI / 2], [topB, -Math.PI / 2]]) {
      const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(Ro(y + h) + out, Ro(y) + out, h, 28, 1, true, ts, Math.PI), corbelMat)); m.position.y = y + h / 2; grp.add(m);
      const c = shadowed(new THREE.Mesh(new THREE.RingGeometry(Ro(y + h) - 0.02, Ro(y + h) + out, 28, 1, ts === Math.PI / 2 ? 0 : Math.PI, Math.PI), capMat)); c.rotation.x = -Math.PI / 2; c.position.y = y + h; grp.add(c);
    }
  });

  // melting pot + beams + sieve pan at the top (or floating in the sky for the twist)
  const kettle = new THREE.Group(); scene.add(kettle);
  const beams = new THREE.Group(); kettle.add(beams); for (const z of [-1.0, 1.0]) kit.box(beams, [6.9, 0.28, 0.3], 0x6e5440, [0, 0.02, z]);
  const potPiv = new THREE.Group(); potPiv.position.set(-1.05, 0.3, 0); kettle.add(potPiv);
  const pot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 0.9, 16), kit.mat(0x3d3d42, { metalness: 0.4, roughness: 0.6 }))); pot.position.set(-0.55, 0.45, 0); potPiv.add(pot);
  const melt = new THREE.Mesh(new THREE.CircleGeometry(0.56, 18), new THREE.MeshBasicMaterial({ color: 0xffa040 })); melt.rotation.x = -Math.PI / 2; melt.position.set(-0.55, 0.86, 0); potPiv.add(melt);
  const pourM = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffb050 })); kettle.add(pourM);
  const panTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a4a50'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1f'; for (let y = 6; y < h; y += 11) for (let x = 6 + (y % 22 ? 5 : 0); x < w; x += 11) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
  const pan = new THREE.Group(); pan.position.set(0, -0.35, 0); kettle.add(pan);
  { const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.9, 0.22, 24, 1, true), kit.mat(0x55555c, { metalness: 0.4 })); rim.material.side = THREE.DoubleSide; pan.add(rim);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshStandardMaterial({ map: panTex, side: THREE.DoubleSide, roughness: 0.6 })); bot.rotation.x = -Math.PI / 2; bot.position.y = -0.1; pan.add(bot);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.82, 24), new THREE.MeshBasicMaterial({ color: 0xff9a38 })); pool.rotation.x = -Math.PI / 2; pool.position.y = -0.04; pan.add(pool);
    for (const z of [-1, 1]) { const h = kit.box(pan, [0.06, 0.48, 0.06], 0x55555c, [0, 0.05, z * 0.92]); }
  }
  const glow = new THREE.PointLight(0xff9a40, 30, 40, 1.4); glow.position.set(0, -2.5, 0); kettle.add(glow);

  // water tank at the bottom of the shaft
  const tank = new THREE.Group(); scene.add(tank);
  { const wall = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.35, 1.2, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x6e5644, roughness: 0.9, side: THREE.DoubleSide }))); wall.position.y = 0.6 + 0.16; tank.add(wall);
    for (const y of [0.35, 1.05]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.05, 6, 32), kit.mat(0x3d3d42)); hoop.rotation.x = Math.PI / 2; hoop.position.y = y + 0.16; tank.add(hoop); }
    const wat = new THREE.Mesh(new THREE.CircleGeometry(2.28, 28), new THREE.MeshStandardMaterial({ color: 0x5f8ea0, roughness: 0.3, metalness: 0.1 })); wat.rotation.x = -Math.PI / 2; wat.position.y = TANKY + 0.06; tank.add(wat); }

  // falling droplets
  const ND = 380, G = 14, TF = Math.sqrt(2 * (TOPY - TANKY) / G);
  const dropIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), ND); dropIM.frustumCulled = false; scene.add(dropIM);
  const rD = rng(71), drops = []; for (let n = 0; n < ND; n++) { const a = rD() * 6.283, r = Math.sqrt(rD()) * 0.72; drops.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, ph: rD(), sp: 0.6 + rD() * 0.8 }); }
  const HOT = new THREE.Color(0xffc060), MID = new THREE.Color(0xff7a24), COLD = new THREE.Color(0x8d939b), _c = new THREE.Color();
  for (let n = 0; n < ND; n++) dropIM.setColorAt(n, HOT);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const dropY = (d, t) => { const tau = ((t + d.ph * TF) % TF); return { y: TOPY - 0.5 * G * tau * tau, v: G * tau }; };
  function setDrops(t, ceil) {
    drops.forEach((d, i) => {
      const { y, v } = dropY(d, t);
      if (y > ceil) { dropIM.setMatrixAt(i, ZERO); return; }
      const k = clamp((TOPY - y) / (TOPY - TANKY));
      _c.copy(k < 0.45 ? HOT.clone().lerp(MID, k / 0.45) : MID.clone().lerp(COLD, (k - 0.45) / 0.45 > 1 ? 1 : (k - 0.45) / 0.45));
      dropIM.setColorAt(i, _c);
      const sp = 1 + k * d.sp * 0.6;
      _o.position.set(d.x * sp, y, d.z * sp); _o.rotation.set(0, 0, 0); _o.scale.set(0.075, 0.075 * (1 + v * 0.025), 0.075); _o.updateMatrix(); dropIM.setMatrixAt(i, _o.matrix);
    });
    dropIM.instanceMatrix.needsUpdate = true; dropIM.instanceColor.needsUpdate = true;
  }
  // splashes + steam at the tank
  const NSP = 90, splIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xe8f4f8 }), NSP); splIM.frustumCulled = false; scene.add(splIM);
  const rSp = rng(19), spl = []; for (let n = 0; n < NSP; n++) { const a = rSp() * 6.283, r = Math.sqrt(rSp()) * 1.1; spl.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, ph: rSp(), a2: rSp() * 6.283, h: 0.25 + rSp() * 0.35 }); }
  const steam = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false })); scene.add(m); steam.push({ m, ph: n / 14, a: n * 2.4, r: 0.3 + (n % 4) * 0.25 }); }

  // macro blob for surface tension
  const blobGeo = new THREE.SphereGeometry(0.34, 36, 24), blobBase = blobGeo.attributes.position.array.slice();
  const blobMat = new THREE.MeshStandardMaterial({ color: 0xff9a40, emissive: 0xff7a20, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.3 });
  const blob = new THREE.Mesh(blobGeo, blobMat); scene.add(blob);
  const arrowMat = kit.mat(0xfff0c8, { emissive: 0x806030 });
  const arrows = []; for (let n = 0; n < 6; n++) { const a = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 10), arrowMat); c.rotation.z = Math.PI / 2; c.position.x = -0.1; a.add(c); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), arrowMat); s.rotation.z = Math.PI / 2; s.position.x = 0.1; a.add(s); scene.add(a); arrows.push(a); }
  const arrowDirs = [V3(1, 0, 0), V3(-1, 0, 0), V3(0, 1, 0), V3(0, -1, 0), V3(0, 0, 1), V3(0, 0, -1)];

  // ---------------- plaza + sorting yard ----------------
  meshBox(scene, new THREE.CylinderGeometry(12.5, 12.5, 0.2, 40), padMat, [0, 0.1, 0], false);
  { const pr = []; for (let k = 0; k < 64; k++) { const a = k / 64 * 6.283; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.5) continue; pr.push({ p: [Math.cos(a) * 11.6, 0.65, Math.sin(a) * 11.6], s: [0.08, 1.0, 0.08] }); } instBoxes(scene, kit.mat(0x2f3236), pr, false); }
  const yardTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(9); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const v = 150 + r() * 16; g.fillStyle = `rgb(${v},${v - 8},${v - 16})`; g.fillRect(x, y, 16, 16); g.fillStyle = 'rgba(70,60,50,0.3)'; g.fillRect(x, y, 16, 1); g.fillRect(x, y, 1, 16); } });
  yardTex.repeat.set(10, 12);
  meshBox(scene, new THREE.BoxGeometry(18, 0.2, 22), new THREE.MeshStandardMaterial({ map: yardTex, roughness: 1 }), [22, 0.1, 0], false);
  const Y0 = 0.2;                                                     // yard floor height
  // yard fence (low rails) along the street side and the back
  { const fp = []; for (let x = 13.5; x <= 30.5; x += 1.5) { fp.push({ p: [x, Y0 + 0.5, -10.8], s: [0.1, 1.0, 0.1] }); fp.push({ p: [x, Y0 + 0.5, 10.8], s: [0.1, 1.0, 0.1] }); } fp.push({ p: [22, Y0 + 0.95, -10.8], s: [17, 0.08, 0.08] }, { p: [22, Y0 + 0.95, 10.8], s: [17, 0.08, 0.08] }); instBoxes(scene, kit.mat(0x2f3236), fp, false); }
  // a low shed roof over the table
  kit.box(scene, [7.5, 0.2, 5.5], 0x6e5848, [21.5, Y0 + 3.4, 0.6]);
  for (const [x, z] of [[18, -2], [25, -2], [18, 3.2], [25, 3.2]]) kit.box(scene, [0.22, 3.4, 0.22], 0x6e5848, [x, Y0, z]);
  // rolling table: high end x=18.6 (top 1.0), low end x=21.6 (top 0.72)
  const TX0 = 18.6, TX1 = 21.6, TY0 = Y0 + 1.0, TY1 = Y0 + 0.72, TSL = Math.atan2(TY0 - TY1, TX1 - TX0);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(TX1 - TX0, TY0 - TY1), 0.05, 1.2), kit.mat(0xb08a62)); tableTop.position.set((TX0 + TX1) / 2, (TY0 + TY1) / 2 - 0.03, 0); tableTop.rotation.z = -TSL; tableTop.castShadow = tableTop.receiveShadow = true; scene.add(tableTop);
  { const ln = []; for (let z = -0.45; z <= 0.46; z += 0.15) ln.push({ p: [(TX0 + TX1) / 2, (TY0 + TY1) / 2 - 0.0, z], s: [3.0, 0.006, 0.012], rz: -TSL }); instBoxes(scene, kit.mat(0x8a6a4a), ln, false); }
  kit.box(scene, [3.05, 0.1, 0.05], 0x8a6a4a, [(TX0 + TX1) / 2, (TY0 + TY1) / 2 - 0.02, 0.62]).rotation.z = -TSL;
  for (const [x, z] of [[TX0 + 0.1, -0.5], [TX0 + 0.1, 0.5], [TX1 - 0.1, -0.5], [TX1 - 0.1, 0.5]]) kit.box(scene, [0.08, lerp(TY0, TY1, (x - TX0) / (TX1 - TX0)) - Y0 - 0.05, 0.08], 0x7a5a3c, [x, Y0, z]);
  // hopper tray at the high end (tips to pour)
  const trayPiv = new THREE.Group(); trayPiv.position.set(TX0 - 0.05, TY0 + 0.06, 0); scene.add(trayPiv);
  kit.box(trayPiv, [0.7, 0.04, 1.0], 0x8a6a4a, [-0.35, 0, 0]);
  for (const z of [-0.5, 0.5]) kit.box(trayPiv, [0.7, 0.12, 0.04], 0x8a6a4a, [-0.35, 0, z]);
  kit.box(trayPiv, [0.04, 0.12, 1.0], 0x8a6a4a, [-0.7, 0, 0]);
  const trayPel = [], rTr = rng(5);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) trayPel.push({ x: -0.64 + i * 0.07 + (rTr() - 0.5) * 0.02, z: -0.42 + j * 0.077 + (rTr() - 0.5) * 0.02, lumpy: rTr() < 0.09 });
  const pelGeo = new THREE.SphereGeometry(0.034, 10, 8), pelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.6 });
  const trayIM = new THREE.InstancedMesh(pelGeo, pelMat, trayPel.length); trayIM.castShadow = true; trayPiv.add(trayIM);
  // good bin at the low end, remelt bucket off the street side
  const BIN = V3(22.0, Y0, 0), BUK = V3(20.5, Y0, -1.0), BUKR = 0.3, BUKH = 0.5;
  kit.box(scene, [0.55, 0.5, 1.2], 0x7a5a3c, [BIN.x, Y0, 0]);
  { const fillB = kit.box(scene, [0.47, 0.02, 1.1], 0x9aa0a8, [BIN.x, Y0 + 0.47, 0], { metalness: 0.6, roughness: 0.4 }); }
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(BUKR, BUKR * 0.85, BUKH, 20, 1, true), kit.mat(0x5a6068, { metalness: 0.5, roughness: 0.5 })); bucket.material.side = THREE.DoubleSide; bucket.position.set(BUK.x, Y0 + BUKH / 2, BUK.z); bucket.castShadow = true; scene.add(bucket);
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(BUKR, 0.02, 6, 24), kit.mat(0x40454c)); rim.rotation.x = Math.PI / 2; rim.position.set(BUK.x, Y0 + BUKH, BUK.z); scene.add(rim);
    const inside = new THREE.Mesh(new THREE.CircleGeometry(BUKR * 0.95, 20), kit.mat(0x7c828a, { metalness: 0.5 })); inside.rotation.x = -Math.PI / 2; inside.position.set(BUK.x, Y0 + 0.32, BUK.z); scene.add(inside); }
  // rolling pellets
  const NP = 150, rP = rng(88), pels = [];
  for (let n = 0; n < NP; n++) pels.push({ ts: n * 0.028, z0: -0.42 + rP() * 0.84, lumpy: rP() < 0.13, soff: 0.8 + rP() * 0.5, v: 1.05 + rP() * 0.2, sq: 0.6 + rP() * 0.25, rot: rP() * 6 });
  const pelIM = new THREE.InstancedMesh(pelGeo, pelMat, NP); pelIM.castShadow = true; pelIM.frustumCulled = false; scene.add(pelIM);
  const GOOD = new THREE.Color(0xa8adb4), LUMP = new THREE.Color(0x8a7f78), FLAG = new THREE.Color(0xff6a4a);
  pels.forEach((p, i) => pelIM.setColorAt(i, p.lumpy ? LUMP : GOOD)); pelIM.instanceColor.needsUpdate = true;
  const surfY = x => lerp(TY0, TY1, clamp((x - TX0) / (TX1 - TX0)));
  function pelPos(p, tt) {                                            // tt = seconds since pour start
    const a = tt - p.ts; if (a < 0) return null;
    const s = a * p.v, x = TX0 + 0.05 + s;
    if (!p.lumpy) {
      if (x < TX1 + 0.02) return [x, surfY(x) + 0.036, p.z0, 0];
      const f = (x - TX1) / p.v; if (f > 0.35) return null;
      return [TX1 + 0.05 + f * 0.6, TY1 + 0.036 - 4.9 * f * f * 2.2, p.z0 * 0.9, 0];
    }
    const e = Math.max(0, s - p.soff), z = p.z0 - 1.6 * e * e - 0.06 * Math.sin(s * 14) * Math.min(1, s * 2);
    if (z > -0.62) return [Math.min(x, TX1 - 0.05), surfY(x) + 0.036 + Math.abs(Math.sin(s * 14)) * 0.02, z, 1];
    // left the table edge: short arc into the bucket
    const e0 = p.soff + Math.sqrt(Math.max(0, (p.z0 + 0.62) / 1.6)), ax = TX0 + 0.05 + e0, f = (s - e0) / p.v;
    if (f > 0.32) return null;
    const k = f / 0.32;
    return [lerp(ax, BUK.x, k), lerp(surfY(ax), Y0 + BUKH - 0.05, k) + 0.25 * Math.sin(k * Math.PI) * 0.3, lerp(-0.62, BUK.z, k), 1];
  }
  // stacked shaking sieves + sacks
  const SV = V3(24.6, Y0, 1.6);
  const sieves = new THREE.Group(); sieves.position.copy(SV); scene.add(sieves);
  const sieveMeshes = [0, 1, 2].map(k => { const g = new THREE.Group(); g.position.y = 0.8 + k * 0.28; sieves.add(g);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 24, 1, true), kit.mat(0x9a7a56)); rim.material.side = THREE.DoubleSide; g.add(rim);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.54, 24), new THREE.MeshStandardMaterial({ map: panTex, side: THREE.DoubleSide })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = -0.06; g.add(mesh);
    const heap = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 8, 0, 6.283, 0, 1.0), kit.mat(0xa8adb4, { metalness: 0.5, roughness: 0.4 })); heap.scale.y = 0.35; heap.position.y = -0.2; g.add(heap);
    return g; });
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) kit.box(sieves, [0.07, 1.65, 0.07], 0x6e5040, [x, 0, z]);
  const binsS = [0, 1, 2].map(k => kit.box(scene, [0.4, 0.32, 0.4], 0x7a5a3c, [SV.x - 0.9 + k * 0.9, Y0, SV.z - 1.05]));
  const NSF = 60, sfIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 4), kit.mat(0xa8adb4, { metalness: 0.6, roughness: 0.35 }), NSF); sfIM.frustumCulled = false; scene.add(sfIM);
  const sacks = [];
  for (let k = 0; k < 7; k++) { const g = new THREE.Group(); g.position.set(23.0 + k * 0.62, Y0, 3.4); scene.add(g);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 10), kit.mat(0xc9b08a)); b.position.y = 0.25; b.castShadow = true; g.add(b);
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 8), kit.mat(0xb89c78)); tie.position.y = 0.56; g.add(tie);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 5, 10), kit.mat(0x6e5040)); band.rotation.x = Math.PI / 2; band.position.y = 0.52; g.add(band);
    sacks.push(g); }
  occB.push([TX0 - 0.9, -1, -0.65, BIN.x + 0.35, Y0 + 1.25, 0.7, 0, 1e9], [BUK.x - 0.35, -1, BUK.z - 0.35, BUK.x + 0.35, Y0 + 0.6, BUK.z + 0.35, 0, 1e9],
    [SV.x - 0.7, -1, SV.z - 1.35, SV.x + 1.2, Y0 + 1.75, SV.z + 0.7, 0, 1e9], [22.7, -1, 3.1, 27.2, Y0 + 0.7, 3.7, 0, 1e9]);

  // ---------------- the naive workshop (far away) ----------------
  const room = new THREE.Group(); room.position.copy(BX); scene.add(room);
  const plankTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(3); for (let y = 0; y < h; y += 16) { const v = 150 + r() * 18; g.fillStyle = `rgb(${v},${v - 30},${v - 60})`; g.fillRect(0, y, w, 16); g.fillStyle = 'rgba(60,40,20,0.3)'; g.fillRect(0, y, w, 1); } }); plankTex.repeat.set(3, 3);
  meshBox(room, new THREE.BoxGeometry(7, 0.1, 6), new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.9 }), [0, 0.05, 0.5], false);
  const wallTex = brickTex(11, [176, 132, 110], 7); wallTex.repeat.set(4, 2);
  const roomWall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
  meshBox(room, new THREE.BoxGeometry(7, 3.2, 0.25), roomWall, [0, 1.6, 1.6], true);
  meshBox(room, new THREE.BoxGeometry(0.25, 3.2, 6), roomWall, [-3.0, 1.6, 0.5], true);
  meshBox(room, new THREE.BoxGeometry(0.25, 3.2, 6), roomWall, [3.0, 1.6, 0.5], true);
  kit.box(room, [1.3, 0.9, 0.05], 0xbfe0ee, [-1.6, 1.4, 1.46]); kit.box(room, [1.45, 0.08, 0.12], 0x6e5040, [-1.6, 1.36, 1.44]);
  // bench
  kit.box(room, [2.6, 0.08, 0.9], 0x9a7450, [0, 0.86, 0.6]);
  for (const [x, z] of [[-1.2, 0.25], [1.2, 0.25], [-1.2, 0.95], [1.2, 0.95]]) kit.box(room, [0.08, 0.86, 0.08], 0x6e5040, [x, 0, z]);
  // a small brick furnace at the left with a flickering fire
  meshBox(room, new THREE.BoxGeometry(0.9, 1.1, 0.8), roomWall, [-1.75, 0.55, 0.95], true);
  kit.box(room, [0.5, 0.42, 0.05], 0x2a1a14, [-1.75, 0.2, 0.53]);
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.36), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); fire.position.set(-1.75, 0.4, 0.5); room.add(fire);
  const flames = []; for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffd060 : 0xff6a20 })); f.position.set(-1.92 + k * 0.085, 0.32, 0.47); room.add(f); flames.push(f); }
  // shelf with jars
  kit.box(room, [1.8, 0.05, 0.3], 0x7a5a3c, [0.9, 1.75, 1.35]);
  for (let k = 0; k < 6; k++) kit.box(room, [0.14, 0.22 + (k % 3) * 0.05, 0.14], [0x6a7a8a, 0xb08a62, 0x8a9a7a][k % 3], [0.2 + k * 0.27, 1.775, 1.35]);
  // the two-part mould: fixed lower half + hinged upper half with handle
  const MB = V3(-0.45, 0.9, 0.55);
  kit.box(room, [0.26, 0.1, 0.26], 0x55585e, [MB.x, MB.y, MB.z], { metalness: 0.5 });
  kit.box(room, [0.5, 0.04, 0.04], 0x4a3a2a, [MB.x - 0.35, MB.y + 0.04, MB.z]);
  const lid = new THREE.Group(); lid.position.set(MB.x, MB.y + 0.1, MB.z + 0.13); room.add(lid);
  kit.box(lid, [0.26, 0.1, 0.26], 0x62666c, [0, 0, -0.13], { metalness: 0.5 });
  kit.box(lid, [0.04, 0.04, 0.45], 0x4a3a2a, [0, 0.07, -0.45]);
  const cavity = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), kit.mat(0xffa040, { emissive: 0xff7a20 })); cavity.rotation.x = -Math.PI / 2; cavity.position.set(MB.x, MB.y + 0.101, MB.z); room.add(cavity);
  // tray of finished pellets (fills one at a time)
  const TRY = V3(0.25, 0.9, 0.55);
  kit.box(room, [0.62, 0.03, 0.42], 0x7a5a3c, [TRY.x, TRY.y, TRY.z]);
  const roomPel = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), pelMat, 40); roomPel.castShadow = true; room.add(roomPel);
  for (let i = 0; i < 40; i++) roomPel.setColorAt(i, GOOD); roomPel.instanceColor.needsUpdate = true;
  const hop = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), kit.mat(0xa8adb4, { metalness: 0.6, roughness: 0.35 })); room.add(hop);
  // clock on the back wall
  const clk = new THREE.Group(); clk.position.set(0.75, 2.05, 1.46); room.add(clk);
  { const face = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 28), kit.mat(0xf6f1e4)); face.rotation.x = Math.PI / 2; clk.add(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 28), kit.mat(0x3a2a20)); clk.add(ring);
    for (let k = 0; k < 12; k++) { const tk = kit.box(clk, [0.02, 0.05, 0.01], 0x222222, [0, 0, -0.03]); tk.position.set(Math.sin(k / 12 * 6.283) * 0.25, Math.cos(k / 12 * 6.283) * 0.25 - 0.025, -0.03); tk.rotation.z = -k / 12 * 6.283; } }
  const handM = new THREE.Group(), handH = new THREE.Group(); clk.add(handM, handH);
  kit.box(handM, [0.018, 0.24, 0.01], 0x222222, [0, 0, -0.04]); kit.box(handH, [0.03, 0.15, 0.01], 0x222222, [0, 0, -0.045]);
  // hero pellet with its seam
  const hero = new THREE.Group(); hero.position.set(0.85, 1.06, 0.45); room.add(hero);
  { const st = kit.box(room, [0.05, 0.08, 0.05], 0x55585e, [0.85, 0.9, 0.45]);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), kit.mat(0xa8adb4, { metalness: 0.6, roughness: 0.35 })); hero.add(ball);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.091, 0.01, 6, 28), kit.mat(0x7a7f86, { metalness: 0.5 })); hero.add(seam);
    const sprue = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.035, 8), kit.mat(0x7a7f86)); sprue.position.y = 0.095; hero.add(sprue); }

  // ---------------- masons' interior platform (S14) ----------------
  const platform = new THREE.Group(); scene.add(platform);
  { const pd = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.9, side: THREE.DoubleSide })); pd.rotation.x = -Math.PI / 2; pd.receiveShadow = true; platform.add(pd); platform.userData.disc = pd; }
  const masons = [0, 1, 2].map(k => { const p = kit.person(platform, [0, 0, 0], 0.95); p.children[0].material = kit.mat([0x5f7f9a, 0x9a7a5a, 0x6f8a6a][k]); return p; });
  const brickPile = []; for (let k = 0; k < 6; k++) brickPile.push(kit.box(platform, [0.4, 0.14, 0.2], 0xb07058, [0, 0, 0]));
  const hoist = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5).translate(0, 0.5, 0), kit.mat(0xc8b490)); scene.add(hoist);

  // bricks flying up for "a million bricks" (S15)
  const NBK = 260, bkIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.17, 0.25), new THREE.MeshStandardMaterial({ color: 0xc0806a, roughness: 0.9 }), NBK); bkIM.frustumCulled = false; scene.add(bkIM);
  const rB = rng(37), bks = []; for (let n = 0; n < NBK; n++) bks.push({ a0: rB() * 6.283, ph: rB(), sp: 0.8 + rB() * 0.4, rr: 1.5 + rB() * 2.5 });
  // dimension bar (S15) and height bar (S16)
  const dimBar = new THREE.Group(); scene.add(dimBar);
  { const yb = 2.2, a = Ri(yb), b = Ro(yb); kit.box(dimBar, [b - a, 0.08, 0.08], 0xffd34a, [(a + b) / 2, yb, -0.25], { emissive: 0x806010, center: true });
    for (const x of [a, b]) kit.box(dimBar, [0.06, 0.5, 0.06], 0xffd34a, [x, yb, -0.25], { emissive: 0x806010, center: true }); }
  const hBar = new THREE.Group(); hBar.position.set(-11, 0.2, -5); scene.add(hBar);
  const hBarCol = kit.box(hBar, [0.7, 1, 0.7], 0xffd34a, [0, 0, 0], { emissive: 0x6a5010 }); hBarCol.geometry = hBarCol.geometry.clone().translate(0, 0.5, 0); hBarCol.position.y = 0;
  const hBarTop = kit.box(hBar, [2.2, 0.25, 0.25], 0xffd34a, [0, 0, 0], { emissive: 0x6a5010, center: true });

  // ---------------- Gus ----------------
  const GS = 0.45;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  // the lumpy pet pellet + leash
  const petGeo = new THREE.SphereGeometry(0.075, 16, 12); { const p = petGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.22 * Math.sin(x * 40 + 1) * Math.cos(z * 35) - (y > 0.04 ? 0.18 : 0); p.setXYZ(i, x * k * 1.1, y * k * 0.85, z * k); } petGeo.computeVertexNormals(); }
  const pet = new THREE.Mesh(petGeo, kit.mat(0xc4cad4, { metalness: 0.25, roughness: 0.35 })); pet.castShadow = true; scene.add(pet); pet.visible = false;
  const leash = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4).translate(0, 0.5, 0), kit.mat(0xe86a5c)); scene.add(leash); leash.visible = false;
  const bow = new THREE.Group(); pet.add(bow); bow.position.set(0, 0.07, 0);
  for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 6), kit.mat(0xe86a5c)); b.rotation.z = s * Math.PI / 2; b.position.x = s * 0.025; bow.add(b); }
  // final perch: a low brick garden wall at the corner pocket park, south-west of the tower
  const GF = V3(-47, 0, -47), WALLH = 0.85;
  { const w = new THREE.Mesh(new THREE.BoxGeometry(3.2, WALLH, 0.5), new THREE.MeshStandardMaterial({ map: (() => { const t = brickTex(13, [172, 110, 90], 8, 4, 4); t.repeat.set(3, 1); return t; })(), roughness: 0.95 }));
    w.position.set(GF.x, WALLH / 2 + 0.16, GF.z); w.rotation.y = Math.PI / 4; w.castShadow = w.receiveShadow = true; scene.add(w);
    const cp = kit.box(scene, [3.3, 0.08, 0.6], 0xbcae9c, [GF.x, WALLH + 0.16, GF.z]); cp.rotation.y = Math.PI / 4; }
  const GFT = V3(GF.x, WALLH + 0.16 + 0.08, GF.z);
  // pocket-park trees at the far corners (away from the view line)
  for (const [x, z] of [[-58, -38], [-38, -58], [-58, -58]]) kit.tree(scene, [x, 0.16, z], 1.6);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    round: wAt(/^round/i, 0, 1.0), building: wAt(/^building/i, 0, T1(0) - 0.6),
    cast: wAt(/^cast/i, 1, T0(1) + 1.2),
    slow: wAt(/^slow/i, 2, T0(2) + 1.6), seam: wAt(/^seam/i, 2, T1(2) - 0.5),
    falling: wAt(/^falling/i, 3, T1(3) - 1.4),
    hollow: wAt(/^hollow/i, 4, T0(4) + 0.8), top: wAt(/^top/i, 4, T1(4) - 0.4),
    sieve: wAt(/^sieve/i, 5, T0(5) + 1.0), droplets: wAt(/^droplet/i, 5, T1(5) - 0.6),
    tension: wAt(/^tension/i, 6, T0(6) + 1.4), sphere: wAt(/^sphere/i, 6, T1(6) - 0.5),
    cool: wAt(/^cool/i, 7, T0(7) + 1.4),
    lands: wAt(/^lands/i, 8, T0(8) + 1.2), tank: wAt(/^tank/i, 8, T1(8) - 1.0),
    lumpy: wAt(/^lumpy/i, 9, T0(9) + 1.5), easy: wAt(/^easy/i, 9, T0(9) + 2.2), roll: wAt(/^roll/i, 9, T0(9) + 2.8),
    straight: wAt(/^straight/i, 10, T0(10) + 0.9), wobble: wAt(/^wobble/i, 10, T0(10) + 2.0),
    size: wAt(/^size/i, 11, T0(11) + 1.6), sacks: wAt(/^sacks/i, 11, T1(11) - 0.4), n25: wAt(/^(25|twenty)/i, 11, T1(11) - 1.2),
    rescues: wAt(/^rescue/i, 12, T0(12) + 0.9), reject: wAt(/^reject/i, 12, T0(12) + 1.9),
    leash: wAt(/^leash/i, 13, T0(13) + 1.0), walk: wAt(/^walk/i, 13, T0(13) + 2.0),
    scaff: wAt(/^scaffold/i, 14, T0(14) + 3.4), inside: wAt(/^inside/i, 14, T1(14) - 0.5),
    four: wAt(/^four/i, 15, T0(15) + 0.8), million: wAt(/^million/i, 15, T1(15) - 1.2), bricks: wAt(/^bricks/i, 15, T1(15) - 0.5),
    y1828: wAt(/^1828/i, 16, T0(16) + 0.8), tallest: wAt(/^tallest/i, 16, T0(16) + 2.8), y1846: wAt(/^1846/i, 16, T1(16) - 0.8),
    n234: wAt(/^(234|two)/i, 17, T0(17) + 1.6),
  });
  Hh(lbl('ROUND PELLETS', YEL), wn.round - 0.15, T0(1), 0, YA, 0.12);
  Hh(lbl('ONE TALL BUILDING', WRM), wn.building - 0.2, T0(1), 0, YB, 0.1);
  Hh(lbl('CAST ONE AT A TIME', WRM), wn.cast - 0.1, T0(2), 0, YA, 0.1);
  Hh(lbl('SLOW', ORG), wn.slow - 0.1, T0(3), 0, YA, 0.13);
  Hh(lbl('+ A SEAM', ORG), wn.seam - 0.15, T0(3), 0, YB, 0.12);
  Hh(lbl('LET IT FALL', YEL), wn.falling - 0.2, T0(4), 0, YA, 0.12);
  Hh(lbl('HOLLOW BRICK TOWER', YEL), wn.hollow - 0.1, T0(5), 0, YA, 0.1);
  Hh(lbl('MELT AT THE TOP', ORG), wn.top - 0.3, T0(5), 0, YB, 0.1);
  Hh(lbl('SIEVE', YEL), wn.sieve - 0.1, T0(6), 0, YA, 0.13);
  Hh(lbl('→ DROPLETS', ORG), wn.droplets - 0.2, T0(6), 0, YB, 0.11);
  Hh(lbl('SURFACE TENSION', BLU), wn.tension - 0.3, T0(7), 0, YA, 0.11);
  Hh(lbl('→ SPHERE', YEL), wn.sphere - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('COOLS AS IT FALLS', BLU), wn.cool - 0.2, T0(8), 0, YA, 0.1);
  Hh(lbl('WATER TANK', BLU), wn.tank - 0.3, T0(9), 0, YA, 0.12);
  Hh(lbl('A FEW LUMPY', ORG), wn.lumpy - 0.1, wn.easy - 0.05, 0, YA, 0.12);
  Hh(lbl('ROLL TEST', YEL), wn.roll - 0.1, T0(10), 0, YA, 0.12);
  Hh(lbl('ROUND → STRAIGHT', GRN), wn.straight - 0.2, T0(11), 0, YA, 0.1);
  Hh(lbl('LUMPY → REMELT', ORG), wn.wobble - 0.1, T0(11), 0, YB, 0.1);
  Hh(lbl('SORTED BY SIZE', YEL), wn.size - 0.2, T0(12), 0, YA, 0.11);
  Hh(lbl('25 LB SACKS', WRM), wn.n25 - 0.1, T0(12), 0, YB, 0.11);
  Hh(lbl('ONE REJECT, RESCUED', WRM), wn.reject - 0.2, T0(13), 0, YA, 0.09);
  Hh(kit.bubble(scene, "I'm keeping him.", [0, 0, 0], 1), wn.walk - 0.1, T0(14), -0.3, 0.62, 0.11);
  Hh(lbl('NO OUTSIDE SCAFFOLDING', YEL), wn.scaff - 0.3, T0(15), 0, YA, 0.085);
  Hh(lbl('BUILT FROM INSIDE', WRM), wn.inside - 0.3, T0(15), 0, YB, 0.1);
  Hh(lbl('WALLS 4+ FT THICK', YEL), wn.four - 0.1, T0(16), 0, YA, 0.1);
  Hh(lbl('1,000,000+ BRICKS', ORG), wn.million - 0.1, T0(16), 0, YB, 0.1);
  Hh(lbl('BUILT 1828', YEL), wn.y1828 - 0.1, wn.tallest - 0.1, 0, YA, 0.12);
  Hh(lbl('TALLEST IN THE U.S.', YEL), wn.tallest - 0.1, T0(17), 0, YA, 0.1);
  Hh(lbl('UNTIL ~1846', WRM), wn.y1846 - 0.2, T0(17), 0, YB, 0.11);
  Hh(lbl('≈ 234 FT', YEL), wn.n234 - 0.1, T0(18), 0, YA, 0.13);
  Hh(lbl('PHOENIX SHOT TOWER'), T0(18) + 0.3, END + 1, 0, 1.3, 0.085);
  Hh(lbl('Baltimore, Maryland', WRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.5, -0.5, 0.1);

  // ---------------- tower state over time ----------------
  const builtH = t => {
    if (t < T0(SN.mould)) return H * prog(t, 0.1, 3.0, ease.out);
    if (inS(t, SN.twist)) return 0;
    if (inS(t, SN.tower)) return H * prog(t, T0(SN.tower) + 0.15, D(SN.tower) - 0.5, ease.inOut);
    if (inS(t, SN.masons)) return lerp(20, 44, prog(t, T0(SN.masons) + 0.1, D(SN.masons) - 0.1, ease.linear));
    if (inS(t, SN.walls)) return lerp(44, H, prog(t, wn.million - 0.4, 2.0, ease.inOut));
    return H;
  };
  const isCut = t => t < T0(SN.mould) || inS(t, SN.tower) || inS(t, SN.tank) || inS(t, SN.masons, SN.walls);
  const dropsOn = t => (t < T0(SN.mould) && t > 0.6) || inS(t, SN.twist, SN.tank);
  const kettleOn = t => (t < T0(SN.mould) && builtH(t) > H - 0.05) || inS(t, SN.twist, SN.gag2);
  const yardBusy = t => inS(t, SN.lumpy, SN.gag2);
  const focusSun = (x, y, z, gold = 0) => { sun.target.position.set(x, y, z); sun.position.set(x + 90 + 60 * gold, y + 200 - 130 * gold, z - 150); sun.target.updateMatrixWorld(); };
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  // Gus path during the gag: ground -> bucket rim -> fish out the reject -> hop down -> walk away with it on a leash
  const RIM = V3(BUK.x, Y0 + BUKH, BUK.z - BUKR - 0.02);
  const START = V3(19.6, Y0, -1.75), DOWN = V3(20.0, Y0, -1.75), WALKEND = V3(16.9, Y0, -2.9);
  const tHopUp = GG + 0.35, tDip = wn.rescues + 0.1, tUp = tDip + 0.9, tHopDown = Math.min(tUp + 0.5, G2 - 0.55);
  const gusPos = t => {
    if (t < tHopUp) return START.clone();
    if (t < tHopUp + 0.45) { const k = prog(t, tHopUp, 0.45, ease.inOut); return START.clone().lerp(RIM, k).add(V3(0, 0.35 * Math.sin(k * Math.PI), 0)); }
    if (t < tHopDown) return RIM.clone();
    if (t < tHopDown + 0.45) { const k = prog(t, tHopDown, 0.45, ease.inOut); return RIM.clone().lerp(DOWN, k).add(V3(0, 0.3 * Math.sin(k * Math.PI), 0)); }
    if (t < G2 + 0.1) return DOWN.clone();
    const k = prog(t, G2 + 0.1, T0(SN.masons) - G2 - 0.15, ease.linear);
    return DOWN.clone().lerp(WALKEND, k);
  };
  const petPos = t => {                                                // world position of the pet pellet
    if (t < tDip + 0.35) return V3(BUK.x, Y0 + 0.36, BUK.z);
    if (t < G2 + 0.1) return null;                                     // in the beak (placed from the head)
    const P = gusPos(t), k = t - G2;
    return V3(P.x + 0.62, Y0 + 0.075 + Math.abs(Math.sin(k * 7)) * 0.05, P.z + 0.13 * Math.sin(k * 5.5));
  };

  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    scene.fog.near = 260; scene.fog.far = 1100;
    // sun focus per set
    if (inS(t, SN.mould, SN.slow)) focusSun(BX.x, 0, BX.z);
    else if (yardBusy(t)) focusSun(21, 0, 0);
    else if (t >= T0(SN.follow)) focusSun(GF.x * 0.5, 0, GF.z * 0.5, gold);
    else focusSun(0, 20, 0, gold);

    cars.forEach(o => { const [x, z] = carPos(o, t); o.c.position.set(x, 0, z); o.c.rotation.y = o.alongX ? (o.lane > 0 ? 0 : Math.PI) : (o.lane > 0 ? -Math.PI / 2 : Math.PI / 2); });
    walkers.forEach(o => { const s = -280 + (((o.x0 + o.d * o.v * t) % 560) + 560) % 560; if (o.alongX) { o.p.position.set(s, 0.16 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.street + o.side); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; } else { o.p.position.set(o.street + o.side, 0.16 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, s); o.p.rotation.y = o.d > 0 ? -Math.PI / 2 : Math.PI / 2; } });

    // ---- tower ----
    const bh = builtH(t), cut = isCut(t);
    tower.visible = bh > 0.05;
    segs.forEach(sg => {
      const vis = bh > sg.y0 + 0.01; sg.g.visible = vis; if (!vis) return;
      sg.g.scale.y = Math.max(0.02, Math.min(1, (bh - sg.y0) / SH));
      sg.front.visible = !cut; sg.cut.visible = cut;
    });
    topF.visible = bh >= H - 0.01 && !cut; topB.visible = bh >= H - 0.01;

    // ---- kettle / droplets / tank ----
    kettle.visible = kettleOn(t);
    if (kettle.visible) {
      kettle.position.set(0, H + 0.05, 0); beams.visible = bh >= H - 0.05;
      const tilt = 0.55 + 0.06 * Math.sin(t * 2.3);
      potPiv.rotation.z = -tilt;
      potPiv.updateMatrixWorld(true);
      const lip = V3(-0.55 + 0.6, 0.9, 0).applyMatrix4(potPiv.matrix);
      setRod(pourM, lip, V3(0, -0.3, 0));
      pourM.scale.x = pourM.scale.z = 1 + 0.15 * Math.sin(t * 17);
      glow.intensity = 26 + 6 * Math.sin(t * 9);
    }
    tank.visible = true;
    const dOn = dropsOn(t);
    dropIM.visible = dOn; if (dOn) setDrops(t, inS(t, SN.twist) ? 1e9 : bh - 0.5);
    splIM.visible = dOn;
    if (dOn) { spl.forEach((s, i) => { const a = ((t * 2.2 + s.ph) % 1); const r = 0.05 + a * 0.35; _o.position.set(s.x + Math.cos(s.a2) * a * 0.35, TANKY + 0.08 + s.h * 4 * a * (1 - a), s.z + Math.sin(s.a2) * a * 0.35); _o.scale.setScalar(0.035 * (1 - a * 0.6)); _o.rotation.set(0, 0, 0); _o.updateMatrix(); splIM.setMatrixAt(i, _o.matrix); }); splIM.instanceMatrix.needsUpdate = true; }
    steam.forEach(s => { s.m.visible = dOn; if (!dOn) return; const a = ((t * 0.45 + s.ph) % 1); s.m.position.set(Math.cos(s.a + t * 0.3) * s.r, TANKY + 0.2 + a * 3.0, Math.sin(s.a + t * 0.3) * s.r); s.m.scale.setScalar(0.25 + a * 0.8); s.m.material.opacity = 0.42 * Math.sin(a * Math.PI); });

    // ---- macro blob (S6-S7) ----
    const blobOn = inS(t, SN.sphere, SN.cool);
    blob.visible = blobOn;
    if (blobOn) {
      blob.position.set(0, blobY(t), 0);
      const k = inS(t, SN.sphere) ? prog(t, wn.sphere - 1.4, 1.5, ease.inOut) : 1, amp = 0.45 * (1 - k);
      const p = blobGeo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = blobBase[i * 3], y = blobBase[i * 3 + 1], z = blobBase[i * 3 + 2];
        const f = 1 + amp * (0.5 * Math.sin(x * 9 + t * 7) + 0.35 * Math.sin(y * 11 + t * 5) + 0.3 * Math.cos(z * 13 + t * 6)) + (1 - k) * 0.25 * (y < 0 ? 0 : y / 0.34);
        p.setXYZ(i, x * f, y * f * (1 + 0.2 * (1 - k)), z * f);
      }
      p.needsUpdate = true; blobGeo.computeVertexNormals();
      const cool = inS(t, SN.cool) ? prog(t, T0(SN.cool) + 0.3, D(SN.cool) - 0.3, ease.linear) : 0;
      blobMat.color.set(0xff9a40).lerp(new THREE.Color(0x9aa0a8), cool); blobMat.emissiveIntensity = 0.9 * (1 - cool);
      arrows.forEach((a, n) => {
        const ak = inS(t, SN.sphere) ? prog(t, wn.tension - 0.4, 0.4, ease.back) * (1 - prog(t, wn.sphere + 0.6, 0.4)) : 0;
        a.visible = ak > 0.01; if (!a.visible) return;
        const d = arrowDirs[n], r = 0.62 + 0.08 * Math.sin(t * 10 + n);
        a.position.copy(blob.position).addScaledVector(d, r); a.quaternion.setFromUnitVectors(V3(1, 0, 0), d); a.scale.setScalar(ak);
      });
    } else arrows.forEach(a => { a.visible = false; });

    // ---- yard: tray + rolling pellets + sieves + sacks ----
    const tPour = wn.roll - 0.1;
    trayPiv.rotation.z = -0.55 * prog(t, tPour - 0.2, 0.5, ease.inOut) * (t < T0(SN.sort) ? 1 : 0);
    trayIM.visible = inS(t, SN.lumpy) && t < tPour + 0.3 || (t < T0(SN.lumpy));
    if (trayIM.visible) { trayPel.forEach((p, i) => { _o.position.set(p.x, 0.045, p.z); _o.rotation.set(0, i, 0); if (p.lumpy) _o.scale.set(1.15, 0.7, 0.95); else _o.scale.setScalar(1); _o.updateMatrix(); trayIM.setMatrixAt(i, _o.matrix); const fl = p.lumpy && t > wn.lumpy - 0.2 ? 0.5 + 0.5 * Math.sin(t * 12) : 0; trayIM.setColorAt(i, _c.copy(p.lumpy ? LUMP : GOOD).lerp(FLAG, fl)); }); trayIM.instanceMatrix.needsUpdate = true; trayIM.instanceColor.needsUpdate = true; }
    pelIM.visible = t >= tPour && t < T0(SN.sort);
    if (pelIM.visible) {
      const tt = t - tPour;
      pels.forEach((p, i) => { const q = pelPos(p, tt); if (!q) { pelIM.setMatrixAt(i, ZERO); return; } _o.position.set(q[0], q[1], q[2]); _o.rotation.set(p.rot + tt * 9, 0, tt * -30); if (p.lumpy) _o.scale.set(1.2, p.sq, 1.0); else _o.scale.setScalar(1); _o.updateMatrix(); pelIM.setMatrixAt(i, _o.matrix); });
      pelIM.instanceMatrix.needsUpdate = true;
    }
    sieves.position.x = SV.x + (inS(t, SN.sort) ? 0.035 * Math.sin(t * 38) : 0);
    sieveMeshes.forEach((g, k) => { g.position.z = inS(t, SN.sort) ? 0.03 * Math.sin(t * 31 + k * 2) : 0; });
    sfIM.visible = inS(t, SN.sort);
    if (sfIM.visible) { for (let i = 0; i < NSF; i++) { const k = i % 3, a = ((t * 1.6 + i * 0.137) % 1); _o.position.set(SV.x - 0.9 + k * 0.9 + 0.05 * Math.sin(i), Y0 + 0.75 - a * 0.45 + k * 0.0, SV.z - 1.05 + 0.05 * Math.cos(i * 3)); _o.scale.setScalar(1 + k * 0.4); _o.rotation.set(0, 0, 0); _o.updateMatrix(); sfIM.setMatrixAt(i, _o.matrix); } sfIM.instanceMatrix.needsUpdate = true; }
    sacks.forEach((g, k) => { const s = t < T0(SN.sort) ? 1 : prog(t, T0(SN.sort) + 0.4 + k * 0.32, 0.35, ease.back); g.scale.setScalar(Math.max(0.001, s)); g.visible = s > 0.01; });

    // ---- masons' platform ----
    const pOn = inS(t, SN.masons);
    platform.visible = hoist.visible = pOn;
    if (pOn) {
      const py = bh - 1.7; platform.position.set(0, py, 0);
      const r = Ri(py) - 0.05; platform.userData.disc.scale.setScalar(r);
      masons.forEach((m, k) => { const a = 0.6 + k * 0.95; m.position.set(Math.cos(a) * (r - 0.8), 0, Math.sin(a) * (r - 0.8)); m.rotation.y = -a + Math.PI; m.children[1].position.y = 1.5 - 0.15 * Math.max(0, Math.sin(t * 4 + k * 2)); m.rotation.z = 0.12 * Math.max(0, Math.sin(t * 4 + k * 2)); });
      brickPile.forEach((b, k) => b.position.set(-0.6 + (k % 3) * 0.42, 0.07 + Math.floor(k / 3) * 0.15, 1.0));
      setRod(hoist, V3(0.4, 0.2, -0.2), V3(0.4, py + 0.1, -0.2));
      hoist.position.set(0.4, 0.2, 0.6);
    }
    // ---- flying bricks (S15) ----
    const bkOn = inS(t, SN.walls) && t > wn.million - 0.6;
    bkIM.visible = bkOn;
    if (bkOn) {
      bks.forEach((b, i) => {
        const a = ((t - wn.million + 0.6) * 0.55 * b.sp + b.ph) % 1, y = lerp(0.5, bh + 1, a), r = Ro(y) + b.rr * (1 - a) + 0.8;
        const ang = b.a0 + a * 4.5;
        _o.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r); _o.rotation.set(0, -ang, a * 2); _o.scale.setScalar(Math.min(1, a * 8, (1 - a) * 8)); _o.updateMatrix(); bkIM.setMatrixAt(i, _o.matrix);
      });
      bkIM.instanceMatrix.needsUpdate = true;
    }
    dimBar.visible = inS(t, SN.walls) && t < wn.million + 0.3;
    hBar.visible = inS(t, SN.tallest);
    if (hBar.visible) { const k = prog(t, T0(SN.tallest) + 0.2, 2.2, ease.inOut); hBarCol.scale.y = Math.max(0.01, H * k); hBarTop.position.y = H * k + 0.1; }

    // ---- room (naive mould) ----
    room.visible = inS(t, SN.mould, SN.slow);
    if (room.visible) {
      const cyc = 1.25, a = Math.max(0, t - T0(SN.mould)), ph = (a % cyc) / cyc, nDone = Math.floor(a / cyc);
      lid.rotation.x = ph < 0.55 ? 0 : 1.1 * Math.sin((ph - 0.55) / 0.45 * Math.PI);
      cavity.visible = ph < 0.5; cavity.material.emissiveIntensity = 1 - ph * 1.6;
      // the newest pellet hops from the mould to the tray
      const slot = i => V3(TRY.x - 0.26 + (i % 8) * 0.075, TRY.y + 0.045, TRY.z - 0.15 + Math.floor(i / 8) * 0.075);
      const hk = ph > 0.7 ? (ph - 0.7) / 0.3 : -1;
      hop.visible = hk >= 0;
      if (hop.visible) { const A = V3(MB.x, MB.y + 0.14, MB.z), B = slot(nDone); hop.position.copy(A.lerp(B, hk)).add(V3(0, 0.18 * Math.sin(hk * Math.PI), 0)); }
      for (let i = 0; i < 40; i++) { if (i < nDone) { const p = slot(i); _o.position.copy(p); _o.scale.setScalar(1); } else _o.scale.setScalar(0); _o.rotation.set(0, 0, 0); _o.updateMatrix(); roomPel.setMatrixAt(i, _o.matrix); }
      roomPel.instanceMatrix.needsUpdate = true;
      handM.rotation.z = -t * 5.5; handH.rotation.z = -t * 0.45;
      flames.forEach((f, k) => { const q = 0.7 + 0.5 * Math.abs(Math.sin(t * (9 + k * 2.3) + k)); f.scale.set(1, q, 1); f.position.y = 0.3 + 0.11 * q; }); fire.material.color.setHSL(0.07 + 0.02 * Math.sin(t * 13), 1, 0.55 + 0.08 * Math.sin(t * 17));
      hero.rotation.set(0.35, t * 1.3, 0.2);
    }

    // ---- Gus + pet ----
    let gOn = false; pet.visible = false; leash.visible = false; bow.visible = false;
    if (t >= GG && t < T0(SN.masons)) {
      gOn = true; gus.scale.setScalar(GS); fold();
      const P = gusPos(t); gus.position.copy(P);
      const walking = t >= G2 + 0.1;
      if (walking) gus.position.y += Math.abs(Math.sin((t - G2) * 9)) * 0.03;
      gus.rotation.set(0, t < tHopDown + 0.45 && t >= tHopUp ? -Math.PI / 2 : Math.PI, 0);
      if (t < tHopUp) gus.rotation.y = -0.4;
      if (t > tHopUp && t < tHopUp + 0.45 || t > tHopDown && t < tHopDown + 0.45) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
      // dip into the bucket and come up with the reject
      const dip = prog(t, tDip - 0.2, 0.3) * (1 - prog(t, tUp - 0.35, 0.35));
      head.rotation.set(0, 0, -1.25 * dip + (walking ? 0.08 * Math.sin(t * 9) : 0.05 * Math.sin(t * 3)));
      gus.rotation.z = -0.35 * dip;
      gus.updateMatrixWorld(true);
      const pp = petPos(t);
      pet.visible = true; bow.visible = t >= G2 - 0.2;
      if (pp) { pet.position.copy(pp); pet.rotation.set(0, (t - G2) * 1.5, 0.3 * Math.sin(t * 7)); }
      else { const B = head.localToWorld(V3(0.52, 0.12, 0)); pet.position.copy(B).add(V3(0, -0.05, 0)); pet.rotation.set(0, 0, 0); }
      if (walking) { leash.visible = true; const A = head.localToWorld(V3(0.48, 0.14, 0)); setRod(leash, A, pet.position.clone().add(V3(0, 0.07, 0))); }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(GSE);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GFT).add(V3(-1.6 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), 0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + TURN, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.4 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.015 * (landK >= 0.98);
      // the pet sits beside him on the wall
      gus.updateMatrixWorld(true);
      pet.visible = bow.visible = true; pet.position.copy(gus.localToWorld(V3(0.2, 0.06 / GSE * 1.0, -0.75))); pet.position.y = GFT.y - 0.04 + 0.075 + Math.abs(Math.sin(t * 4)) * 0.02; pet.rotation.set(0, t, 0);
    }
    gus.visible = gOn;
  });
  function blobY(t) { return inS(t, SN.sphere) ? 50.5 - 0.5 * (t - T0(SN.sphere)) : 48.7 - 44 * Math.pow(clamp((t - T0(SN.cool)) / (D(SN.cool) - 0.1)), 1.5); }

  // ---------------- camera ----------------
  const GSE = 0.5, TURN = 1.13;
  const fA = t => lerp(-2.42, -2.1, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));   // direction Gus -> camera (x,z), facing away from the tower
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.8 : 1, hk = t < T0(1) ? 2.5 : inS(t, SN.mould, SN.slow) ? 1.8 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.09 * Math.sin(t * 3.4)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-290, 3.0, -17.9], [-190, 3.0, -17.9], [-100, 3.2, -18.0], [-62, 5.5, -20], [-40, 16, -32], [-24, 32, -46]]);
  const hookLook = cat([[-200, 3.4, -18], [-110, 3.8, -18], [-40, 8, -16], [-8, 26, -4], [0, 38, 0]]);
  const roomPos = cat([[-1.35, 1.6, -0.35], [-0.6, 1.66, -0.5], [0.1, 1.6, -0.48], [0.75, 1.5, -0.4]]);
  const roomLook = cat([[-1.0, 0.95, 0.75], [-0.25, 0.95, 0.6], [0.45, 1.08, 0.65], [0.85, 1.15, 0.7]]);
  const B3 = (p) => [p.x + BX.x, p.y + BX.y, p.z + BX.z];
  dir
    // S0 hook: race low down the street of rowhouses; the cut-away tower shoots up with glowing drops inside
    .follow(T0(0), (t, u) => { const k = 0.8 * u + 0.2 * ease.inOut(u); return { pos: hookPos.getPointAt(k).toArray(), look: hookLook.getPointAt(k).toArray() }; }, { fov: 74 })
    // S1-S2 the workshop bench: mould, tray filling one by one, the clock, the seam
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: B3(roomPos.getPoint(k)), look: B3(roomLook.getPoint(k)) }; }, { fov: 64 })
    // S3 the empty site: a column of droplets falls from a sieve in the sky; rise alongside
    .follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(-2.0, -1.2, k); return { pos: [Math.cos(a) * 13, lerp(10, 60, k), Math.sin(a) * 13], look: [0, lerp(20, 66, k), 0] }; }, { fov: 66 })
    // S4 the hollow tower stacks up around the column (cut away), orbiting on the street side
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(-2.0, -1.25, k), R = lerp(46, 36, k); return { pos: [Math.cos(a) * R, lerp(14, 52, k), Math.sin(a) * R], look: [0, lerp(14, 48, k), 0] }; }, { fov: 66 })
    // S5 above the top: the pot pours into the sieve, droplets rain down the shaft
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, 2.2, k); return { pos: [Math.cos(a) * 1.9 + 0.3, H + lerp(3.6, 2.4, k), Math.sin(a) * 1.9], look: [lerp(-0.4, 0, k), H - lerp(1.2, 4, k), 0] }; }, { fov: 70 })
    // S6-S7 inside the shaft: a blob snaps into a sphere, then dive with it as it cools
    .follow(T0(6), (t, u) => {
      const y = blobY(t), a = inS(t, SN.sphere) ? lerp(-1.9, -1.0, prog(t, T0(6), D(6), ease.linear)) : -1.0 + 0.5 * prog(t, T0(7), D(7), ease.linear);
      const r = inS(t, SN.sphere) ? lerp(1.55, 1.25, prog(t, T0(6), D(6))) : 1.4, up = inS(t, SN.sphere) ? 0.15 : 0.65;
      return { pos: [Math.cos(a) * r, Math.max(y + up, 4.6), Math.sin(a) * r], look: [0, Math.max(y + up, 4.6) - (inS(t, SN.sphere) ? 0.12 : 0.95), 0] };
    }, { fov: 64, push: 0, drift: 0 })
    // S8 cut-away at the base: drops splash into the water tank
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(4.2, -2.6, k), lerp(3.4, 2.7, k), lerp(-8.6, -8.0, k)], look: [lerp(0.6, -0.4, k), lerp(1.8, 1.4, k), 0] }; }, { fov: 66 })
    // S9 the tray: a few lumpy ones flash; then it tips and the pellets roll down the table
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(17.7, 19.7, k), lerp(Y0 + 1.75, Y0 + 1.6, k), lerp(-1.25, -1.45, k)], look: [lerp(18.35, 20.6, k), Y0 + lerp(1.0, 0.85, k), lerp(0, 0, k)] }; }, { fov: 62 })
    // S10 low at the end of the table: round ones run straight at us, lumpy ones wobble off to the bucket
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(22.9, 22.6, k), lerp(Y0 + 1.45, Y0 + 1.3, k), lerp(-1.6, -1.05, k)], look: [lerp(20.4, 20.2, k), Y0 + 0.75, lerp(-0.4, -0.6, k)] }; }, { fov: 64 })
    // S11 along the shaking sieves to the row of sacks
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(23.2, 26.6, k), lerp(Y0 + 1.9, Y0 + 1.5, k), lerp(-1.2, 0.4, k)], look: [lerp(24.4, 25.5, k), Y0 + lerp(0.9, 0.5, k), lerp(1.3, 3.3, k)] }; }, { fov: 64 })
    // S12-S13 the gag: low beside Gus at the bucket, then tracking him as he walks the reject on a leash
    .follow(T0(12), (t, u) => {
      const P = gusPos(t);
      if (t < G2) { const k = prog(t, GG, D(SN.gag1), ease.linear); return { pos: [lerp(19.2, 19.7, k), Y0 + lerp(0.85, 0.95, k), lerp(-3.1, -2.95, k)], look: [lerp(20.1, 20.3, k), Y0 + 0.5, -1.3] }; }
      const k = prog(t, G2, D(SN.gag2), ease.linear);
      return { pos: [P.x - lerp(0.0, 0.5, k) + 0.4, Y0 + lerp(0.8, 0.7, k), P.z - lerp(1.55, 1.75, k)], look: [P.x + 0.45, Y0 + 0.28, P.z] };
    }, { fov: 60, push: 0, drift: 0 })
    // S14 cut-away: masons on an interior platform lay rings; no scaffolding outside
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(-1.95, -1.25, k), y = builtH(t); return { pos: [Math.cos(a) * 17, y + lerp(5, 3, k), Math.sin(a) * 17], look: [0, y - 2.2, 0.6] }; }, { fov: 64 })
    // S15 the cut wall at the base, then rising while the bricks fly up and finish the tower
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.4, 20, k), lerp(2.5, 26, k), lerp(-4.4, -24, k)], look: [lerp(5.0, 0, k), lerp(2.0, 34, k), lerp(0, 0, k)] }; }, { fov: 64 })
    // S16 wide and low from Front Street: the tower over the low rowhouses, height bar rising
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-40, -31, k), lerp(24, 27, k), lerp(-84, -74, k)], look: [lerp(-4, 0, k), lerp(28, 36, k), 0] }; }, { fov: 64 })
    // S17 rise the full height close to the wall, up to the corbelled top
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), y = lerp(3, H + 5, k), a = lerp(-2.0, -1.5, k), r = Ro(y) + 6.5; return { pos: [Math.cos(a) * r, y, Math.sin(a) * r], look: [0, Math.min(H, y + 7), 0] }; }, { fov: 64 })
    // S18 golden hour sweep
    .follow(T0(18), (t, u) => { const k = ease.cruise(u), a = lerp(-2.6, -1.5, k), R = lerp(105, 88, k); return { pos: [Math.cos(a) * R, lerp(18, 34, k), Math.sin(a) * R], look: [0, 36, 0] }; }, { fov: 58 })
    // S19 Gus on the corner wall, the tower tapering behind him; camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(CAMD + 0.1, CAMD - 0.3, clamp((t - T0(19)) / (END - T0(19)))), cy = GFT.y + CAMH;
      const [dx, dz] = camDirF(t);
      return { pos: [GFT.x + dx * d, cy, GFT.z + dz * d], look: [GFT.x, cy + LOOKUP, GFT.z] };
    }, { fov: 34, push: 0, drift: 0 });
  var CAMD = 4.3, CAMH = 0.45, LOOKUP = 0.64;

  dir.punch([wn.round, wn.slow, wn.seam, wn.hollow, wn.sieve, wn.sphere, wn.tank, wn.roll, wn.wobble, wn.n25, wn.walk, wn.scaff, wn.million, wn.y1828, wn.y1846, wn.n234, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.hollow, type: 'thud' }, { t: wn.tank, type: 'ding' }, { t: wn.roll, type: 'ding' }, { t: wn.walk, type: 'ding' }, { t: wn.million, type: 'thud' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (inS(t, SN.mould, SN.slow)) { const q = p.clone().sub(BX); if (q.y < 0.4 || q.z > 1.4 || Math.abs(q.x) > 2.8) return 'room'; if (q.z > 0.1 && q.z < 1.1 && q.y < 1.0) return 'bench'; return null; }
    if (p.y < 0.45) return 'ground';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    const bh = builtH(t), r = Math.hypot(p.x, p.z);
    if (bh > 0.1 && p.y < bh + 1.2) {
      const extra = p.y > H - 8 ? 0.8 : 0.4;
      if (r > Ri(p.y) - 0.35 && r < Ro(p.y) + extra) { if (!(isCut(t) && p.z < -0.4)) return 'tower wall'; }
      if (r <= Ri(p.y) - 0.35) {                                        // inside the shaft
        if (dropsOn(t) && r < 1.05 && p.y > 1) return 'drop column';
        if (p.y < 2.0 && r < 2.6) return 'tank';
        if (inS(t, SN.masons) && Math.abs(p.y - (bh - 1.7)) < 2.2) return 'platform';
      }
    }
    if (kettleOn(t) && p.y > H - 1 && p.y < H + 1.8 && Math.abs(p.x) < 3.6 && Math.abs(p.z) < 1.4) return 'kettle';
    if (gus.visible && p.distanceTo(gus.position) < 0.5) return 'gus';
    for (const o of treeList) if (Math.abs(p.x - o.x) < 2.6 && Math.abs(p.z - o.z) < 2.6 && p.y < o.h + 1.5) return 'tree';
    for (const o of cars) { const [x, z] = carPos(o, t); if (Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3 && p.y < 2.4) return 'car'; }
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`phoenix-shot-tower: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(2)).join(',')}`); }
  }
  console.error(`phoenix-shot-tower: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`phoenix-shot-tower: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

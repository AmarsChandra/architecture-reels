// Borneo longhouse (Sarawak): a whole village under one roof. Huts on the riverbank get raised on hardwood posts,
// slide into one row with shared walls (one bilik per door), get one long thatched roof, a covered gallery, an open deck,
// a notched-log ladder, and grow a door at a time. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, waterTex, grassTex, mudTex, bambooTex, plankTex, thatchTex, metalTex, uvBox, gBox, gCyl, withFollow, placeHud, headPivot, setRod, segDist } from './lib.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, huts: 1, flood: 2, posts: 3, under: 4, trouble: 5, row: 6, bilik: 7, roof: 8, ruai: 9, life: 10, tanju: 11, log: 12, lift: 13, gag: 14, grow: 15, long: 16, modern: 17, reveal: 18, follow: 19 };

  // ---------------- constants ----------------
  const W = 4, FY = 2.2, ZB = 6.5, NF = 10, NU = 52;          // unit width, floor height, bilik centre z, first families, all units
  const slotX = i => i * W;
  const roofY = z => z <= 4.8 ? FY + 2 + 3 * z / 4.8 : FY + 5 - 3 * (z - 4.8) / 5;   // abs z

  // ---------------- materials ----------------
  const wTex = waterTex(2); wTex.repeat.set(160, 160);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xd6c89a, roughness: 0.35, metalness: 0.1 });
  const gTex = grassTex(3); gTex.repeat.set(120, 120);
  const grassMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 });
  const mTex = mudTex(5); mTex.repeat.set(30, 8);
  const mudMat = new THREE.MeshStandardMaterial({ map: mTex, roughness: 1 });
  const yardTex = mudTex(8); yardTex.repeat.set(90, 12);
  const yardMat = new THREE.MeshStandardMaterial({ map: yardTex, color: 0xc9cc98, roughness: 1 });
  const bamboo = bambooTex(7);
  const wallMat = new THREE.MeshStandardMaterial({ map: bamboo, roughness: 0.85 });
  const concMat = new THREE.MeshStandardMaterial({ color: 0xe0dbd0, roughness: 0.9 });
  const plank = plankTex(9);
  const plankMat = new THREE.MeshStandardMaterial({ map: plank, roughness: 0.9 });
  const deckMat = new THREE.MeshStandardMaterial({ map: plankTex(12, '#6f5238'), roughness: 0.9 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x4e3a2a, roughness: 0.9 });
  const thatch = thatchTex(11);
  const thatchMat = new THREE.MeshStandardMaterial({ map: thatch, roughness: 1, side: THREE.DoubleSide });
  const hutThatchMat = new THREE.MeshStandardMaterial({ map: thatch, roughness: 1, side: THREE.DoubleSide });
  const metalMat = new THREE.MeshStandardMaterial({ map: metalTex(), roughness: 0.45, metalness: 0.45, side: THREE.DoubleSide });
  const ladderMat = new THREE.MeshStandardMaterial({ color: 0x6b4c30, roughness: 0.9 });
  const darkMat = kit.mat(0x2b2119);
  const glowWall = new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc23a, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });

  // ---------------- land, river ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -0.5; water.receiveShadow = true; scene.add(water);
  const land = (x0, x1, z0, z1, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 4, z1 - z0), m); b.position.set((x0 + x1) / 2, -2, (z0 + z1) / 2); b.receiveShadow = true; scene.add(b); return b; };
  land(-900, 1000, -8, 700, grassMat);                 // near bank
  land(-900, 1000, -700, -40, grassMat);               // far bank
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(250, 34), yardMat); yard.rotation.x = -Math.PI / 2; yard.position.set(97, 0.02, 9); yard.receiveShadow = true; scene.add(yard);
  for (const [z, s] of [[-8, 1], [-40, -1]]) {      // muddy bank slopes down to the water
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1900, 4.3), mudMat); m.rotation.x = -Math.PI / 2 + s * 0.29; m.position.set(50, -0.6, z - s * 2); m.receiveShadow = true; scene.add(m);
  }
  // hills far away
  const hillM = kit.mat(0x5f8a5a);
  [[-300, -420, 120], [100, -460, 160], [420, -400, 130], [-200, 420, 140], [200, 480, 170], [520, 380, 120]].forEach(([x, z, r]) => { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hillM); h.scale.set(1.6, 0.45, 1); h.position.set(x, -10, z); scene.add(h); });

  // ---------------- jungle (instanced) ----------------
  const trees = [];   // {x,z,h,r} for the camera check
  const rT = rng(31);
  const inClearing = (x, z) => x > -26 && x < 222 && z > -10 && z < 32;
  const place = (x, z, big) => { const h = big ? 10 + rT() * 7 : 3 + rT() * 4, r = big ? 5 + rT() * 2.5 : 2.4 + rT() * 1.6; trees.push({ x, z, h, r, palm: false }); };
  for (let n = 0; n < 1700; n++) {
    const side = rT();
    let x, z;
    if (side < 0.45) { x = -420 + rT() * 940; z = -44 - rT() * 120; }          // far bank
    else { x = -420 + rT() * 940; z = -4 + rT() * 150; if (inClearing(x, z)) continue; }
    if (x > -26 && x < 222 && z > -10 && z < 36) continue;
    place(x, z, rT() < 0.22);
  }
  for (let n = 0; n < 700; n++) {             // dense bands along both river banks
    const x = -420 + rT() * 940, far = rT() < 0.5, z = far ? -45 - rT() * 14 : -4.5 + rT() * 14;
    if (!far && x > -26 && x < 222) continue;
    place(x, z, rT() < 0.3);
  }
  const palms = [];
  for (let n = 0; n < 150; n++) {
    let x = -300 + rT() * 700, z = rT() < 0.5 ? -43 - rT() * 10 : -3 + rT() * 40;
    if (inClearing(x, z) && !(z > 22)) continue;
    if (x > 0 && x < 210 && z < 30 && z > -10) z = 26 + rT() * 6;
    palms.push({ x, z, h: 6 + rT() * 4, a: rT() * 6 });
  }
  {
    const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 1, 6); trunkGeo.translate(0, 0.5, 0);
    const crownGeo = new THREE.IcosahedronGeometry(1, 0);
    const nCrown = trees.length * 2;
    const tr = new THREE.InstancedMesh(trunkGeo, kit.mat(0x6a5440), trees.length + palms.length);
    const cr = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), nCrown);
    const o = new THREE.Object3D(), col = new THREE.Color();
    const greens = [0x4f8a3e, 0x5e9a46, 0x3f7a3a, 0x6fa54c, 0x467f45, 0x7aa850];
    let ci = 0;
    trees.forEach((t, i) => {
      o.position.set(t.x, 0, t.z); o.rotation.set(0, 0, 0); o.scale.set(t.r * 0.12 + 0.5, t.h, t.r * 0.12 + 0.5); o.updateMatrix(); tr.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 2; k++) {
        o.position.set(t.x + (k ? 0.8 : -0.6) * t.r * 0.4, t.h + (k ? 0.2 : 0.9) * t.r * 0.5, t.z + (k ? -0.5 : 0.4) * t.r * 0.4);
        o.rotation.set(rT() * 3, rT() * 3, 0); o.scale.set(t.r * (k ? 0.85 : 1), t.r * 0.75, t.r * (k ? 0.85 : 1)); o.updateMatrix(); cr.setMatrixAt(ci, o.matrix);
        cr.setColorAt(ci, col.set(greens[Math.floor(rT() * greens.length)])); ci++;
      }
    });
    palms.forEach((p, j) => { o.position.set(p.x, 0, p.z); o.rotation.set(0.05, 0, 0.06); o.scale.set(0.5, p.h, 0.5); o.updateMatrix(); tr.setMatrixAt(trees.length + j, o.matrix); });
    tr.castShadow = cr.castShadow = true; tr.receiveShadow = cr.receiveShadow = true; cr.instanceColor.needsUpdate = true;
    scene.add(tr, cr);
    const leafGeo = new THREE.BoxGeometry(3.2, 0.06, 0.7); leafGeo.translate(1.6, 0, 0);
    const lf = new THREE.InstancedMesh(leafGeo, kit.mat(0x5f9a44), palms.length * 7);
    let li = 0;
    palms.forEach(p => { for (let k = 0; k < 7; k++) { o.position.set(p.x + 0.06 * p.h, p.h, p.z); o.rotation.set(0, p.a + k * 0.9, -0.45 - 0.15 * (k % 2)); o.scale.set(1, 1, 1); o.updateMatrix(); lf.setMatrixAt(li++, o.matrix); } });
    lf.castShadow = true; scene.add(lf);
  }

  // grass tufts and little shrubs across the clearing (low: never block a camera)
  {
    const rG = rng(77), N = 2600, tuftGeo = new THREE.ConeGeometry(0.18, 0.45, 4); tuftGeo.translate(0, 0.22, 0);
    const im = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), N), o = new THREE.Object3D(), col = new THREE.Color();
    for (let n = 0; n < N; n++) {
      const x = -24 + rG() * 244, z = -7.5 + rG() * 38;
      o.position.set(x, 0, z); o.rotation.set(0, rG() * 3, 0); const s = 0.6 + rG() * 1.2; o.scale.set(s, s * (0.7 + rG()), s); o.updateMatrix(); im.setMatrixAt(n, o.matrix);
      im.setColorAt(n, col.set([0x6f9a48, 0x88aa55, 0x5d8a40, 0x9db060][n % 4]));
    }
    im.instanceColor.needsUpdate = true; im.receiveShadow = true; scene.add(im);
  }

  // ---------------- people helper ----------------
  const cloth = [0x7a5c8a, 0x3f6f8f, 0xa0523d, 0x5f7f4f, 0xc29a4a, 0x8a3f4f, 0x2f5f6f, 0xb07a3a];
  const skin = kit.mat(0x7a5238);
  const mkPerson = (parent, p, n, s = 1) => { const q = kit.person(parent, p, s); q.children[0].material = kit.mat(cloth[n % cloth.length]); q.children[1].material = skin; return q; };

  // ---------------- longhouse units ----------------
  // local unit coords: x in [-2,2], z = absZ - ZB. Bilik z [-2.5,2.5], ruai [-6.1,-2.5], tanju [-8.7,-6.1], roof [-6.5,3.3]
  const postGeo = mergeGeometries([-1.85, 1.85].flatMap(x => [-2.35, 0, 2.35].map(z => gCyl(0.13, x, 0, 1, z))));
  const floorGeo = gBox(W + 0.02, 0.2, 5.2, [0, -0.1, 0], [0, 0, 0], 2, 2);
  const wallGeo = uvBox(W - 0.04, 2.4, 5, 1.6, 1.2); wallGeo.translate(0, 1.2, 0);
  const doorGeo = gBox(0.95, 1.9, 0.08, [0, 0.95, -2.53]);
  const winGeo = mergeGeometries([gBox(0.7, 0.5, 0.06, [1.2, 1.45, -2.53]), gBox(0.7, 0.5, 0.06, [-0.4, 1.45, 2.53])]);
  const hutRoofGeo = mergeGeometries([gBox(W + 0.7, 0.16, 3.6, [0, 3.05, -1.55], [-0.5, 0, 0], 2, 2), gBox(W + 0.7, 0.16, 3.6, [0, 3.05, 1.55], [0.5, 0, 0], 2, 2)]);
  const triGeo = (pts, depth) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => sh.lineTo(p[0], p[1])); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.rotateY(-Math.PI / 2); return g; };
  const hutGableGeo = triGeo([[-2.5, 2.4], [2.5, 2.4], [0, 3.85]], 0.08);
  const roofGeo = mergeGeometries([
    gBox(W + 0.03, 0.2, 5.66, [0, FY + 3.5, -4.1], [-0.559, 0, 0], 2, 2),
    gBox(W + 0.03, 0.2, 5.83, [0, FY + 3.5, 0.8], [0.540, 0, 0], 2, 2),
    gBox(W + 0.03, 0.26, 0.6, [0, FY + 5.02, -1.7], [0, 0, 0], 2, 2),
  ]);
  const ruaiFloorGeo = gBox(W + 0.02, 0.2, 3.6, [0, FY - 0.1, -4.3 + 3.6], [0, 0, 0], 2, 2);   // shifted +3.6 (slides out of the bilik)
  const ruaiWoodGeo = mergeGeometries([
    gBox(W, 0.5, 0.1, [0, FY + 0.25, -6.05 + 3.6]), gBox(W + 0.02, 0.08, 0.2, [0, FY + 0.52, -6.05 + 3.6]),
    gCyl(0.11, -W / 2, 0, FY + 2.0, -6.1 + 3.6), gCyl(0.13, -W / 2, 0, FY, -4.3 + 3.6), gCyl(0.13, 0, 0, FY, -4.3 + 3.6),
  ]);
  const tanjuGeo = mergeGeometries([
    ...[-8.5, -7.98, -7.46, -6.94, -6.42].map(z => gBox(W + 0.02, 0.1, 0.44, [0, FY - 0.25, z + 6.1])),
    gBox(W, 0.15, 0.15, [0, FY - 0.38, -8.5 + 6.1]), gBox(W, 0.15, 0.15, [0, FY - 0.38, -7.0 + 6.1]),
    gCyl(0.12, -1.2, 0, FY - 0.3, -8.5 + 6.1), gCyl(0.12, 1.2, 0, FY - 0.3, -8.5 + 6.1),
  ]);
  const logGeo = new THREE.CylinderGeometry(0.12, 0.14, 1, 7); logGeo.translate(0, 0.5, 0);
  const sh = (m, c = true) => { m.castShadow = c; m.receiveShadow = true; return m; };

  const scatter = [[-4, 12, 0.3], [5, 21, -0.2], [12, 9, 0.15], [19, 23, 0.4], [27, 12, -0.3], [34, 25, 0.1], [40, 10, 0.25], [47, 20, -0.35], [-3, 25, -0.1], [53, 10, 0.2]];
  const units = [];
  for (let i = 0; i < NU; i++) {
    const naive = i < NF;
    const U = new THREE.Group(); scene.add(U);
    const u = { i, naive, U };
    u.posts = sh(new THREE.Mesh(postGeo, darkWood)); U.add(u.posts);
    u.body = new THREE.Group(); U.add(u.body);
    u.body.add(sh(new THREE.Mesh(floorGeo, plankMat)));
    u.wall = sh(new THREE.Mesh(wallGeo, wallMat)); u.body.add(u.wall);
    u.doorMat = new THREE.MeshStandardMaterial({ color: 0x5e3f28, roughness: 0.8, emissive: 0x000000 });
    u.body.add(sh(new THREE.Mesh(doorGeo, u.doorMat), false));
    u.body.add(new THREE.Mesh(winGeo, darkMat));
    if (naive) {
      u.hutRoof = new THREE.Group(); u.body.add(u.hutRoof);
      u.hutRoof.add(sh(new THREE.Mesh(hutRoofGeo, hutThatchMat)));
      for (const s of [-1, 1]) { const g = sh(new THREE.Mesh(hutGableGeo, hutThatchMat)); g.position.x = s * (W / 2 - 0.02) + (s > 0 ? 0.04 : 0); u.hutRoof.add(g); }
      u.ladder = sh(new THREE.Mesh(logGeo, ladderMat)); U.add(u.ladder);
    }
    u.roof = new THREE.Group(); U.add(u.roof);
    u.roofT = sh(new THREE.Mesh(roofGeo, thatchMat)); u.roofM = sh(new THREE.Mesh(roofGeo, metalMat)); u.roofM.visible = false; u.roof.add(u.roofT, u.roofM);
    u.ruai = new THREE.Group(); u.ruai.position.z = -3.6; U.add(u.ruai);
    u.ruai.add(sh(new THREE.Mesh(ruaiFloorGeo, plankMat)), sh(new THREE.Mesh(ruaiWoodGeo, darkWood)));
    u.tanju = new THREE.Group(); u.tanju.position.z = -6.1; U.add(u.tanju);
    u.tanju.add(sh(new THREE.Mesh(tanjuGeo, deckMat)));
    u.modern = i >= 30 && i % 7 !== 3;
    units.push(u);
  }
  // long-roof gable ends (move to the ends of the row)
  const gableGeo = triGeo([[-6.5, FY + 2.0], [3.3, FY + 2.0], [-1.7, FY + 5.0]], 0.1);
  const gableL = sh(new THREE.Mesh(gableGeo, thatchMat)), gableR = sh(new THREE.Mesh(gableGeo, thatchMat)); scene.add(gableL, gableR);
  // shared-wall flash plates between neighbours
  const shared = [];
  for (let i = 1; i < NF; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 5.1), glowWall); m.position.set(slotX(i) - W / 2, FY + 1.25, ZB); m.visible = false; scene.add(m); shared.push(m); }

  // per-unit state over time
  const SLIDE = wAt(/^slide/i, SN.row, T0(SN.row) + 1.2) - 0.1;
  function unitState(u, t) {
    const i = u.i, st = { x: slotX(i), z: ZB, ry: 0, scale: 1, postK: 1, hutRoof: 0, ladder: false, roofK: 1, ruaiK: 1, tanjuK: 1, present: true, slide: 1 };
    if (u.naive) {
      const [sx, sz, sr] = scatter[i];
      st.scale = t < T0(SN.huts) ? 0 : prog(t, T0(SN.huts) + 0.35 + i * 0.24, 0.45, ease.back);
      st.present = st.scale > 0.001;
      st.postK = t < T0(SN.posts) ? 0 : prog(t, T0(SN.posts) + 0.35 + i * 0.07, 1.2, ease.back);
      const sl = prog(t, SLIDE + i * 0.12, 1.3, ease.inOut); st.slide = sl;
      st.x = lerp(sx, slotX(i), sl); st.z = lerp(sz, ZB, sl) + Math.sin(sl * Math.PI) * 1.5; st.ry = lerp(sr, 0, sl);
      st.ladder = sl < 0.05;
      st.hutRoof = t < T0(SN.roof) ? 1 : 1 - prog(t, T0(SN.roof) + 0.2 + i * 0.05, 0.4, ease.in);
      st.roofK = t < T0(SN.roof) ? 0 : prog(t, T0(SN.roof) + 0.75 + i * 0.17, 0.55, ease.out);
      st.ruaiK = t < T0(SN.ruai) ? 0 : prog(t, T0(SN.ruai) + 0.3 + i * 0.27, 0.5, ease.out);
      st.tanjuK = t < T0(SN.tanju) ? 0 : prog(t, T0(SN.tanju) + 0.2 + i * 0.12, 0.5, ease.back);
    } else if (i < 14) {
      const a = t < T0(SN.grow) ? 0 : prog(t, T0(SN.grow) + 0.35 + (i - NF) * 0.85, 0.8, ease.out);
      st.present = a > 0.001; st.x = slotX(i) + 26 * (1 - a); st.scale = 1;
    } else {
      const a = t < T0(SN.long) ? 0 : prog(t, T0(SN.long) + 0.1 + (i - 14) * 0.075, 0.35, ease.back);
      st.present = a > 0.001; st.scale = a;
    }
    return st;
  }
  let lastRowIdx = 0;
  function setUnits(t) {
    let firstRoof = null, lastRoof = null;
    units.forEach(u => {
      const st = unitState(u, t);
      u.U.visible = st.present;
      if (!st.present) return;
      u.U.position.set(st.x, 0, st.z); u.U.rotation.y = st.ry;
      if (u.naive) u.U.scale.setScalar(Math.max(0.001, st.scale)); else u.U.scale.set(1, Math.max(0.001, st.scale), 1);
      u.posts.visible = st.postK > 0.01; u.posts.scale.y = Math.max(0.001, FY * st.postK);
      u.body.position.y = FY * st.postK + 0.2 * (1 - Math.min(1, st.postK * 5));
      if (u.hutRoof) { u.hutRoof.visible = st.hutRoof > 0.001; u.hutRoof.scale.setScalar(Math.max(0.001, st.hutRoof)); }
      if (u.ladder) {
        u.ladder.visible = st.ladder;
        if (st.ladder) setRod(u.ladder, V3(0.9, 0, -3.7), V3(0.9, Math.max(0.35, u.body.position.y + 0.05), -2.6));
      }
      u.roof.visible = st.roofK > 0.001; u.roof.position.y = 8 * (1 - st.roofK);
      u.ruai.visible = st.ruaiK > 0.001; u.ruai.position.z = -3.6 * st.ruaiK;
      u.tanju.visible = st.tanjuK > 0.001; u.tanju.scale.z = Math.max(0.001, st.tanjuK);
      const met = u.modern && t >= T0(SN.modern) + 1.0 + (u.i - 30) * 0.07;
      u.roofT.visible = !met; u.roofM.visible = met; u.wall.material = met ? concMat : wallMat;
      if (st.roofK > 0.99 && (st.slide > 0.99)) { if (firstRoof === null) firstRoof = u; lastRoof = u; }
    });
    gableL.visible = gableR.visible = !!firstRoof;
    if (firstRoof) {
      gableL.position.set(firstRoof.U.position.x - W / 2 - 0.0, 0, ZB); gableR.position.set(lastRoof.U.position.x + W / 2 + 0.1, 0, ZB);
      gableR.scale.y = lastRoof.U.scale.y; gableL.material = gableR.material = thatchMat;
      if (lastRoof.roofM.visible) gableR.material = metalMat;
      lastRowIdx = lastRoof.i;
    }
  }

  // ---------------- ground people, animals, firewood ----------------
  const yardPeople = [];
  scatter.forEach(([x, z], i) => { for (let k = 0; k < 2; k++) { const p = mkPerson(scene, [x + 2.9 + k * 0.7, 0, z - 3.6 + k * 0.5], i * 2 + k, k ? 0.62 : 1); yardPeople.push({ p, x: x + 2.9 + k * 0.7, z: z - 3.6 + k * 0.5, ph: i + k }); } });
  const chickens = [];
  const mkChicken = (x, z, n) => {
    const g = new THREE.Group(); scene.add(g);
    const b = sh(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), kit.mat(n % 2 ? 0xf2ece0 : 0x9a5a32))); b.scale.set(1.3, 1, 0.9); b.position.y = 0.28; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), b.material); h.position.set(0.22, 0.45, 0); g.add(h);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.03), kit.mat(0xd8382a)); c.position.set(0.22, 0.56, 0); g.add(c);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 5), kit.mat(0xf2b632)); bk.rotation.z = -Math.PI / 2; bk.position.set(0.33, 0.44, 0); g.add(bk);
    chickens.push({ g, x, z, ph: n * 1.7, head: [h, c, bk] });
  };
  [[26, 11], [27.5, 12.5], [25, 13], [28.5, 10.4], [13, 8], [11, 10]].forEach(([x, z], n) => mkChicken(x, z, n));
  const pig = new THREE.Group(); scene.add(pig);
  { const pm = kit.mat(0x6a5a52); const b = sh(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.5), pm)); b.position.y = 0.45; pig.add(b);
    const h = sh(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.36, 0.38), pm)); h.position.set(0.68, 0.5, 0); pig.add(h);
    const sn = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.2), kit.mat(0x9a7a6e)); sn.position.set(0.9, 0.45, 0); pig.add(sn);
    for (const [dx, dz] of [[0.38, 0.17], [-0.38, 0.17], [0.38, -0.17], [-0.38, -0.17]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.1), pm); l.position.set(dx, 0.12, dz); pig.add(l); } }
  // firewood + tools under hut 4
  const wood = new THREE.Group(); units[4].U.add(wood);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5 - r; c++) { const l = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.6, 6), kit.mat(c % 2 ? 0x8a6a48 : 0x7a5a3c))); l.rotation.x = Math.PI / 2; l.position.set(-0.9 + c * 0.23 + r * 0.11, 0.12 + r * 0.2, 0.9); wood.add(l); }
  { const hoe = new THREE.Mesh(logGeo, kit.mat(0x8a6a48)); hoe.scale.set(0.3, 1.5, 0.3); hoe.rotation.z = 0.35; hoe.position.set(1.0, 0, 1.4); wood.add(hoe);
    const basket = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.45, 8), kit.mat(0xb08a50))); basket.position.set(0.6, 0.22, -0.6); wood.add(basket); }
  // breeze streaks
  const breezeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
  const breeze = []; const rB = rng(9);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.05), breezeMat); m.visible = false; scene.add(m); breeze.push({ m, y: 0.5 + rB() * 1.4, z: 9 + rB() * 5, x0: rB() * 20, v: 9 + rB() * 4 }); }
  // floating basket (flood)
  const floatBasket = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.4, 8), kit.mat(0xb08a50))); scene.add(floatBasket);

  // ---------------- dugout boats on the river ----------------
  const boats = [];
  const mkBoat = (n) => {
    const g = new THREE.Group(); scene.add(g);
    g.add(sh(new THREE.Mesh(gBox(7, 0.45, 0.9, [0, 0, 0]), kit.mat(0x5a3f2a))));
    const bow = sh(new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 4), kit.mat(0x5a3f2a))); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.position.x = 4.0; g.add(bow);
    const ps = [mkPerson(g, [-2, 0.1, 0], n, 0.7), mkPerson(g, [1.6, 0.1, 0], n + 3, 0.7)];
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.18), kit.mat(0x8a6a48)); paddle.position.set(-2, 0.7, 0.55); g.add(paddle);
    boats.push({ g, paddle, ps });
    return g;
  };
  [[-200, -21, 3.2], [-120, -30, 2.5], [-60, -19, 3.0], [60, -27, -2.6], [140, -22, 2.8]].forEach(([x, z, v], n) => { const g = mkBoat(n); boats[n].x0 = x; boats[n].z = z; boats[n].v = v; });

  // ---------------- gallery life ----------------
  const gallery = new THREE.Group(); scene.add(gallery);
  const weavers = [];
  const matTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#d8b878'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#8a3f2f' : '#2f4f5f'; g.fillRect(0, y, w, 3); } });
  const weaveMat = new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.9 });
  for (let i = 0; i < 14; i++) {
    if (i % 2 === 1 && i !== 5) continue;
    const x = slotX(i) + 0.7;
    const p = mkPerson(gallery, [x, FY, 3.55], i, 1); p.scale.set(1, 0.62, 1);
    const m = sh(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.6), weaveMat)); m.position.set(x, FY + 0.02, 3.0); gallery.add(m);
    weavers.push({ p, m, x, i });
  }
  const strollers = [];
  for (let n = 0; n < 6; n++) { const kid = n < 3; const p = mkPerson(gallery, [0, FY, 0], n + 4, kid ? 0.6 : 1); strollers.push({ p, kid, z: kid ? 2.4 + (n % 2) * 0.4 : 3.1, x0: n * 9, v: kid ? 2.6 : 0.8, d: n % 2 ? 1 : -1 }); }
  const chatters = [];
  [[13.3, 3.1], [14.1, 3.0], [29.2, 3.1], [30.0, 3.0]].forEach(([x, z], n) => chatters.push(mkPerson(gallery, [x, FY, z], n + 2, 1)));
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0x000000, roughness: 0.6 });
  const lamps = [];
  for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lampMat); l.position.set(slotX(i) - 0.8, FY + 2.55, 3.0); gallery.add(l); lamps.push(l); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 4), darkMat); c.position.set(slotX(i) - 0.8, FY + 3.0, 3.0); gallery.add(c); }

  // ---------------- tanju props: rice trays + laundry ----------------
  const riceTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e2c063'; g.fillRect(0, 0, w, h); const r = rnd(4); for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(160,120,40,0.5)' : 'rgba(255,240,180,0.5)'; g.fillRect(r() * w, r() * h, 2, 1); } });
  const riceMat = new THREE.MeshStandardMaterial({ map: riceTex, roughness: 1 });
  const trays = [];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 1.0), riceMat)); m.position.set(slotX(i) - 0.9 + k * 1.8, FY - 0.16, -1.55); scene.add(m); trays.push(m); }
  const laundry = new THREE.Group(); scene.add(laundry);
  const cloths = [];
  for (let i = 6; i < 10; i++) {
    const x0 = slotX(i) - 1.6, x1 = slotX(i) + 1.6, z = -1.7;
    for (const x of [x0, x1]) laundry.add(sh(new THREE.Mesh(gCyl(0.05, x, FY - 0.2, FY + 1.7, z), darkWood)));
    laundry.add(new THREE.Mesh(gBox(3.2, 0.03, 0.03, [slotX(i), FY + 1.62, z]), darkMat));
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ color: cloth[(i + k * 3) % cloth.length], side: THREE.DoubleSide, roughness: 0.9 })); c.geometry.translate(0, -0.5, 0); c.position.set(slotX(i) - 1.05 + k * 1.05, FY + 1.6, z); c.castShadow = true; laundry.add(c); cloths.push(c); }
  }

  // ---------------- the notched log ladder ----------------
  const LOG_L = Math.hypot(FY - 0.2, 1.75);
  const logG = new THREE.Group(); scene.add(logG);
  logG.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, LOG_L, 8).translate(0, LOG_L / 2, 0), ladderMat)));
  for (let k = 1; k < 6; k++) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.3), darkMat); n.position.set(0, k * LOG_L / 6, 0.1); logG.add(n); }
  const LA = V3(8.6, 0, -4.0), LB = V3(8.6, FY - 0.2, -2.25);
  const climber = mkPerson(scene, [0, 0, 0], 3, 1);
  const UPV = V3(0, 1, 0);
  const setLog = (A, B) => { const d = B.clone().sub(A).normalize(); logG.position.copy(A); logG.quaternion.setFromUnitVectors(UPV, d); };

  // ---------------- rain ----------------
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xdfefff, transparent: true, opacity: 0.55 });
  const NR = 260, rainIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.9, 0.03), rainMat, NR); rainIM.frustumCulled = false; scene.add(rainIM);
  const rainP = []; const rR = rng(17);
  for (let n = 0; n < NR; n++) rainP.push({ x: -8 + rR() * 56, z: n < 60 ? -0.15 + rR() * 0.1 : -8 + rR() * 22, y0: rR() * 14, eave: n < 60 });
  const _o = new THREE.Object3D();

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false })); moon.visible = false; scene.add(moon);
  const stars = new THREE.Group(); scene.add(stars); stars.visible = false;
  { const rS = rng(4); const sm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); for (let n = 0; n < 90; n++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 4, 3), sm); const a = rS() * Math.PI * 0.9 - 0.2, e = 0.25 + rS() * 0.9; s.position.set(Math.cos(a) * Math.cos(e) * 150, Math.sin(e) * 150, Math.sin(a) * Math.cos(e) * 150); stars.add(s); } }

  // ---------------- HUD overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', CRM = '#ffe9c2';
  const wn = {
    village: wAt(/^village/i, 0, 1.4), roof0: wAt(/^roof/i, 0, 4.0),
    hut: wAt(/^hut/i, 1, T0(1) + 1.4), flood: wAt(/^flood/i, 2, T0(2) + 1.5), pond: wAt(/^pond/i, 2, T1(2) - 0.6),
    two: wAt(/^(two|2)$/i, 3, T0(3) + 2.0), posts: wAt(/^posts/i, 3, T1(3) - 0.6),
    air: wAt(/^air/i, 4, T0(4)), animals: wAt(/^animals/i, 4, T0(4) + 3.0),
    walls: wAt(/^walls/i, 5, T0(5) + 2.0), roof5: wAt(/^roof/i, 5, T0(5) + 3.0), ladder: wAt(/^ladder/i, 5, T0(5) + 3.7),
    twist: wAt(/^twist/i, 6, T0(6) + 0.3), row: wAt(/^row/i, 6, T0(6) + 2.4), share: wAt(/^share/i, 6, T0(6) + 3.4),
    door7: wAt(/^door/i, 7, T0(7) + 2.3), bilik: wAt(/^(bee|bil)/i, 7, T1(7) - 0.9),
    long8: wAt(/^long/i, 8, T0(8) + 0.7), thatch: wAt(/^thatch/i, 8, T0(8) + 2.0), rain: wAt(/^rain/i, 8, T0(8) + 3.7),
    gallery: wAt(/^gallery/i, 9, T0(9) + 2.7),
    street: wAt(/^street/i, 10, T0(10) + 0.6), indoors: wAt(/^(indoors|doors)/i, 10, T0(10) + 1.1), evening: wAt(/^evening/i, 10, T1(10) - 0.6),
    deck: wAt(/^deck/i, 11, T0(11) + 1.0), rice: wAt(/^rice/i, 11, T0(11) + 2.5), laundry: wAt(/^laundry/i, 11, T1(11) - 0.5),
    log12: wAt(/^log/i, 12, T0(12) + 1.5), notched: wAt(/^notched/i, 12, T0(12) + 2.4),
    lifted: wAt(/^lifted/i, 13, T0(13) + 1.9), locking: wAt(/^locking/i, 13, T0(13) + 2.9),
    morning: wAt(/^morning/i, 14, T0(14) + 1.3), night: wAt(/^night/i, 14, T1(14) - 0.4),
    fam15: wAt(/^family/i, 15, T0(15) + 1.7), door15: wAt(/^door/i, 15, T0(15) + 3.4),
    n200: wAt(/^(200|two)/i, 16, T0(16) + 1.0), n80: wAt(/^(80|eighty)/i, 16, T0(16) + 3.1),
    lived: wAt(/^lived/i, 17, T0(17) + 1.8), metal: wAt(/^metal/i, 17, T0(17) + 3.4),
  };
  H(lbl('A WHOLE VILLAGE', CRM), wn.village - 0.15, T0(1), 0, YA, 0.1);
  H(lbl('ONE ROOF', YEL), wn.roof0 - 0.15, T0(1), 0, YB, 0.13);
  H(lbl('ONE HUT PER FAMILY'), wn.hut - 0.2, T0(2), 0, YA, 0.1);
  H(lbl('FLOOD!', ORG), wn.flood - 0.1, T0(3), 0, YA, 0.15);
  H(lbl('≈ 2 M UP', YEL), wn.two - 0.1, T0(4), 0, YA, 0.13);
  H(lbl('HARDWOOD POSTS', CRM), wn.posts - 0.15, T0(4), 0, YB, 0.1);
  H(lbl('AIR FLOWS', BLU), wn.air - 0.1, T0(5), 0, YA, 0.12);
  H(lbl('ANIMALS + TOOLS', GRN), wn.animals - 0.15, T0(5), 0, YB, 0.1);
  H(lbl('10 × WALLS', ORG), wn.walls - 0.1, wn.roof5 - 0.1, 0, YA, 0.12);
  H(lbl('10 × ROOFS', ORG), wn.roof5 - 0.1, wn.ladder - 0.1, 0, YA, 0.12);
  H(lbl('10 × LADDERS', ORG), wn.ladder - 0.1, T0(6), 0, YA, 0.12);
  H(lbl('ONE LONG ROW', YEL), wn.row - 0.15, T0(7), 0, YA, 0.12);
  H(lbl('SHARED WALLS', GRN), wn.share - 0.15, T0(7), 0, YB, 0.11);
  H(lbl('ONE DOOR, ONE FAMILY', CRM), wn.door7 - 0.2, T0(8), 0, YA, 0.09);
  H(lbl('BILIK', YEL), wn.bilik - 0.1, T0(8), 0, YB, 0.14);
  H(lbl('ONE LONG ROOF', YEL), wn.long8 - 0.15, T0(9), 0, YA, 0.12);
  H(lbl('PALM THATCH', GRN), wn.thatch - 0.15, T0(9), 0, YB, 0.11);
  H(lbl('COVERED GALLERY', YEL), wn.gallery - 0.2, T0(10), 0, YA, 0.11);
  H(lbl('VILLAGE STREET', CRM), wn.street - 0.2, T0(11), 0, YA, 0.11);
  H(lbl('…INDOORS', YEL), wn.indoors - 0.1, T0(11), 0, YB, 0.11);
  H(lbl('OPEN DECK', YEL), wn.deck - 0.15, T0(12), 0, YA, 0.12);
  H(lbl('RICE + LAUNDRY', GRN), wn.rice - 0.15, T0(12), 0, YB, 0.1);
  H(lbl('NOTCHED LOG', YEL), wn.notched - 0.15, T0(13), 0, YA, 0.12);
  H(lbl('PULLED UP', CRM), wn.lifted - 0.1, T0(14), 0, YA, 0.12);
  H(lbl('LOCKED!', ORG), wn.locking - 0.1, T0(14), 0, YB, 0.14);
  const bubM = H(kit.bubble(scene, 'Morning!', [0, 0, 0], 1), wn.morning - 0.35, wn.morning + 0.9, -0.15, 0.62, 0.13);
  const bubN = H(kit.bubble(scene, '...Night!', [0, 0, 0], 1), T0(14) + 3.15, T0(15), 0.05, 0.62, 0.13);
  H(lbl('NEW FAMILY?', CRM), wn.fam15 - 0.2, T0(16), 0, YA, 0.12);
  H(lbl('+1 DOOR', YEL), wn.door15 - 0.15, T0(16), 0, YB, 0.14);
  H(lbl('200+ M LONG', YEL), wn.n200 - 0.1, T0(17), 0, YA, 0.12);
  H(lbl('≈ 80 FAMILIES', GRN), wn.n80 - 0.1, T0(17), 0, YB, 0.12);
  H(lbl('STILL LIVED IN', CRM), wn.lived - 0.2, T0(18), 0, YA, 0.11);
  H(lbl('METAL + CONCRETE', '#d8e4ea'), wn.metal - 0.15, T0(18), 0, YB, 0.1);
  H(lbl('BORNEO LONGHOUSE'), T0(18) + 0.3, END + 1, 0, 1.3, 0.12);
  H(lbl('Sarawak', CRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.085);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.5, -0.44, 0.11);

  // ---------------- night ----------------
  const nightTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1230'); gr.addColorStop(1, '#2a2d55'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  let saved = null;
  function setNight(k) {
    if (k > 0.001) {
      if (!saved) saved = { bg: scene.background, fog: scene.fog.color.clone(), hemi: hemi.intensity, sun: sun.intensity };
      scene.background = k > 0.5 ? nightTex : saved.bg;
      scene.fog.color.copy(saved.fog).lerp(new THREE.Color(0x1b2040), k);
      hemi.intensity = lerp(saved.hemi, 0.35, k); sun.intensity = lerp(saved.sun, 0.12, k);
    } else if (saved) {
      scene.background = saved.bg; scene.fog.color.copy(saved.fog); hemi.intensity = saved.hemi; sun.intensity = saved.sun; saved = null;
    }
  }

  // ---------------- timeline ----------------
  const GG = T0(SN.gag);
  const GF = V3(slotX(4) + 0.4, FY - 0.2, -1.0);              // Gus final spot on the open deck
  const sunFocus = t => t < T0(1) ? V3(-80, 0, 0) : t >= T0(SN.long) ? V3(110, 0, 0) : V3(25, 0, 5);
  on(t => {
    const gold = prog(t, T0(SN.modern) + 0.5, 2.5);
    setGolden(gold);
    const f = sunFocus(t); sun.target.position.copy(f); sun.position.set(f.x + 90 + 60 * gold, 200 - 120 * gold, f.z - 150); sun.target.updateMatrixWorld();
    // night for the gag
    const nk = t >= GG && t < T0(SN.grow) ? prog(t, GG + 2.0, 1.1, ease.inOut) : 0;
    setNight(nk);
    moon.visible = stars.visible = nk > 0.5;
    if (nk > 0.5) { moon.position.set(camera.position.x + 70, 55, camera.position.z + 60); stars.position.set(camera.position.x, 0, camera.position.z); }
    scene.fog.near = 200; scene.fog.far = 800;
    wTex.offset.set(t * 0.03, t * 0.01);

    // flood
    const fl = t < T0(SN.flood) ? 0 : prog(t, T0(SN.flood) + 0.6, 1.8, ease.inOut) * (1 - prog(t, T0(SN.posts) + 1.6, 2.0, ease.inOut));
    water.position.y = -0.5 + 1.05 * fl;
    floatBasket.visible = fl > 0.05; floatBasket.position.set(10 + (t - T0(2)) * 0.7, water.position.y + 0.05 + 0.04 * Math.sin(t * 3), 4 + 0.3 * Math.sin(t)); floatBasket.rotation.z = 0.2 * Math.sin(t * 2);

    setUnits(t);
    // hut highlights (S5)
    const pulse = (a) => t >= a && t < a + 1.0 ? 0.5 + 0.5 * Math.sin((t - a) * 14) : 0;
    wallMat.emissive.setRGB(0.5 * pulse(wn.walls), 0.35 * pulse(wn.walls), 0);
    hutThatchMat.emissive.setRGB(0.5 * pulse(wn.roof5), 0.35 * pulse(wn.roof5), 0);
    ladderMat.emissive.setRGB(0.6 * pulse(wn.ladder), 0.4 * pulse(wn.ladder), 0);
    // shared walls flash
    shared.forEach((m, n) => { m.visible = t >= wn.share - 0.1 + n * 0.04 && t < T0(SN.bilik) + 0.3; m.scale.y = 1 + 0.03 * Math.sin(t * 12); });
    // doors light (S7), glow at night
    units.forEach(u => {
      const k = t >= T0(SN.bilik) && t < T0(SN.roof) ? prog(t, T0(SN.bilik) + 0.3 + u.i * 0.2, 0.3) * (0.6 + 0.4 * Math.sin((t - u.i * 0.2) * 7)) : 0;
      const n = u.i < 14 ? nk : 0;
      u.doorMat.emissive.setRGB(1.6 * k + 0.75 * n, 1.0 * k + 0.45 * n, 0.25 * k + 0.1 * n);
    });
    // yard people, animals
    const yardOn = t < SLIDE + 0.3;
    yardPeople.forEach(o => { o.p.visible = yardOn && !(fl > 0.3); o.p.position.set(o.x + 0.05 * Math.sin(t * 1.3 + o.ph), Math.abs(Math.sin(t * 4 + o.ph)) * 0.04, o.z); });
    const animOn = t >= T0(SN.huts) && t < SLIDE + 0.3 && fl < 0.1;
    chickens.forEach((c, n) => {
      c.g.visible = animOn; if (!animOn) return;
      const a = t * 0.6 + c.ph; c.g.position.set(c.x + 0.6 * Math.sin(a), 0, c.z + 0.5 * Math.cos(a * 0.8)); c.g.rotation.y = -a + Math.PI / 2;
      const peck = Math.max(0, Math.sin(t * 6 + c.ph)) * 0.25; c.head.forEach(h => { h.position.y = (h === c.head[0] ? 0.45 : h === c.head[1] ? 0.56 : 0.44) - peck; });
    });
    pig.visible = animOn; pig.position.set(24.5 + 2.2 * Math.sin(t * 0.35), 0, 11.5 + 0.8 * Math.cos(t * 0.35)); pig.rotation.y = -t * 0.35;
    wood.visible = t < SLIDE + 0.3;
    breeze.forEach(b => { b.m.visible = t >= T0(SN.under) && t < T0(SN.trouble); b.m.position.set(18 + ((b.x0 + b.v * t) % 20), b.y, b.z); });
    // boats
    boats.forEach((b, n) => {
      b.g.position.set(b.x0 + b.v * t, -0.35 + 0.04 * Math.sin(t * 2 + n), b.z); b.g.rotation.y = b.v < 0 ? Math.PI : 0;
      b.paddle.rotation.z = 0.6 * Math.sin(t * 3 + n); b.g.visible = !(fl > 0.05 && Math.abs(b.g.position.x - 15) < 30);
    });
    // gallery life
    gallery.visible = t >= T0(SN.life) - 0.01 && t < T0(SN.tanju) || t >= T0(SN.gag) && t < T0(SN.gag + 1) || t >= T0(SN.modern);
    const night = nk > 0.3;
    weavers.forEach((w, n) => { w.p.rotation.y = 0.15 * Math.sin(t * 2 + n); w.p.position.y = FY + 0.03 * Math.abs(Math.sin(t * 5 + n)); });
    strollers.forEach((s, n) => {
      s.p.visible = !(t >= GG && t < T0(SN.grow)) && !(t >= T0(SN.follow) - 0.1);
      const span = 50, x = -1 + ((((s.x0 + s.d * s.v * t) % span) + span) % span);
      s.p.position.set(x, FY + Math.abs(Math.sin(t * (s.kid ? 9 : 5) + n)) * (s.kid ? 0.1 : 0.04), s.z);
    });
    chatters.forEach((c, n) => { c.visible = !(t >= GG && t < T0(SN.grow)); c.rotation.y = 0.3 * Math.sin(t * 1.5 + n); });
    const lampK = t >= T0(SN.life) && t < T0(SN.tanju) ? prog(t, wn.evening - 0.3, 0.5) : night ? 1 : t >= T0(SN.modern) ? 0.4 : 0;
    lampMat.emissive.setRGB(1.0 * lampK, 0.7 * lampK, 0.25 * lampK);
    // tanju props
    trays.forEach((m, n) => { const k = t < T0(SN.tanju) ? 0 : prog(t, wn.rice - 0.3 + n * 0.08, 0.4, ease.back); m.visible = k > 0.001; m.scale.setScalar(Math.max(0.001, k)); });
    laundry.visible = t >= wn.laundry - 0.4 && !(t >= GG && t < T0(SN.grow));
    if (laundry.visible) { const k = prog(t, wn.laundry - 0.4, 0.5, ease.back); laundry.scale.y = Math.max(0.001, k); laundry.position.y = (FY - 0.2) * (1 - k); cloths.forEach((c, n) => { c.rotation.x = 0.25 * Math.sin(t * 2.2 + n) + 0.1; }); }

    // the log ladder: swings up (S12), person climbs, then is pulled up onto the deck (S13)
    const swing = prog(t, wn.log12 - 0.4, 0.9, ease.back);
    const lift = prog(t, wn.lifted - 0.2, 1.6, ease.inOut);
    logG.visible = t >= T0(SN.log);
    if (logG.visible) {
      if (lift < 0.001) {
        const flatB = V3(8.6, 0.18, -4.0 - LOG_L);
        const B = flatB.clone().lerp(LB, swing).add(V3(0, 0.3 * Math.sin(Math.min(1, swing) * Math.PI), 0));
        setLog(LA, B);
      } else {
        // the base swings up and in; the log ends lying along the deck
        const A = new THREE.Vector3(), B = new THREE.Vector3();
        if (lift < 0.5) { const k = lift / 0.5; A.copy(LA).lerp(V3(8.6, FY + 0.4, -2.6), k); A.z -= Math.sin(k * Math.PI) * 0.6; B.copy(LB).lerp(V3(8.6, FY + 0.6, -0.3), k); }
        else { const k = (lift - 0.5) / 0.5; A.copy(V3(8.6, FY + 0.4, -2.6)).lerp(V3(7.3, FY - 0.03, -0.55), k); B.copy(V3(8.6, FY + 0.6, -0.3)).lerp(V3(9.95, FY - 0.03, -0.55), k); }
        const d = B.clone().sub(A).normalize(); setLog(A, A.clone().addScaledVector(d, 1));
      }
    }
    climber.visible = t >= T0(SN.log) && t < T0(SN.gag);
    if (climber.visible) {
      const c = prog(t, wn.notched - 0.2, 1.3, ease.inOut);
      if (t < T0(SN.lift)) { const P = LA.clone().lerp(LB, c); P.z -= 0.35; climber.position.set(8.6, P.y, P.z + (c > 0.95 ? 0.6 * (c - 0.95) / 0.05 : 0)); climber.rotation.y = 0; }
      else { climber.position.set(8.6 + 0.9, FY - 0.2, -1.1 - 0.4 * Math.sin(lift * Math.PI)); climber.rotation.y = 0.3; }
    }

    // rain (S8)
    const rainOn = t >= wn.rain - 0.6 && t < T0(SN.ruai);
    rainIM.visible = rainOn;
    if (rainOn) {
      rainP.forEach((r, n) => {
        if (r.eave) { const y = FY + 2 - (((t * 9 + r.y0) % (FY + 2))); _o.position.set(r.x, y, r.z); }
        else { const y = 14 - ((t * 16 + r.y0) % 14); const z = r.z; let yy = y; if (z > -0.2 && z < 9.8 && y < roofY(z)) yy = -5; _o.position.set(r.x, yy, z); }
        _o.rotation.set(0, 0, 0.05); _o.scale.set(1, 1, 1); _o.updateMatrix(); rainIM.setMatrixAt(n, _o.matrix);
      });
      rainIM.instanceMatrix.needsUpdate = true;
    }

    // Gus
    let gOn = false;
    if (t >= GG && t < T0(SN.grow)) {
      gOn = true; gus.scale.setScalar(0.8); fold();
      const u = t - GG, gz = 2.1;
      const hopIn = prog(t, GG, 0.6, ease.out);
      const dashA = wn.morning + 0.85, dashB = T0(SN.gag) + 3.05;
      const dash = prog(t, dashA, dashB - dashA, ease.inOut);
      let x = lerp(-1.6, 0, hopIn) + slotX(NF - 1) * dash, face = -Math.PI / 2, pitch = 0, yaw = 0, tilt = 0;
      if (t >= dashA - 0.15 && t < dashB) face = lerp(-Math.PI / 2, 0, prog(t, dashA - 0.15, 0.2)) ;
      if (t >= dashB - 0.15) face = lerp(0, -Math.PI / 2, prog(t, dashB - 0.15, 0.25));
      if (t < dashA - 0.15) { pitch = -0.35 * Math.max(0, Math.sin((t - wn.morning + 0.3) * 5)) * (t > wn.morning - 0.3 ? 1 : 0); }
      if (t >= dashB) { tilt = -0.25 * prog(t, dashB, 0.4); pitch = -0.08; yaw = 0.15 * Math.sin(t * 2); }
      const bob = (t < GG + 0.6 || (t > dashA && t < dashB)) ? Math.abs(Math.sin(u * 18)) * 0.14 : 0;
      gus.position.set(x, FY + bob, gz);
      gus.rotation.set(0, face, pitch);
      head.rotation.set(0, yaw, tilt);
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-2.0 * (1 - landK), 0.6 * Math.sin(landK * Math.PI), 0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.13, 0);
      if (landK < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.08 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.025 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.16, 0.08, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), -Math.cos(a)]; };   // camera in front (-z) of Gus
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { cam.rotateY(0.007 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.006 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-262, 3.4, -12.6], [-175, 2.8, -12.4], [-100, 3.0, -13], [-45, 4.6, -13], [-14, 7.5, -12]]);
  const hookLook = cat([[-200, 4.5, -15], [-120, 4.2, -14], [-50, 4.0, -10], [0, 3, -2], [24, 2.0, 12]]);
  const C = (x, y, z) => [x, y, z];
  dir
    // S0 hook: skim up the jungle river past dugouts, swing toward the clearing
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 70 })
    // S1 huts pop up around the clearing: low orbit from the river side
    .follow(T0(1), (t, u) => { const a = lerp(Math.PI + 0.55, Math.PI - 0.15, ease.cruise(u)), R = lerp(30, 23, u); return { pos: C(22 + Math.sin(a) * R, lerp(7, 4.5, u), 15 + Math.cos(a) * R), look: C(22, 1.2, 15) }; }, { fov: 62 })
    // S2 flood: low by the water at hut 2
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(3, 7.5, k), lerp(1.7, 1.25, k) + water.position.y * 0.3, lerp(-3.5, 0.5, k)), look: C(12, 1.0, 9) }; }, { fov: 58 })
    // S3 posts grow: camera rises with the hut
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(21, 19.5, k), lerp(1.4, 5.2, k), lerp(1.5, -0.5, k)), look: C(12, lerp(1.2, 3.8, k), 9) }; }, { fov: 56 })
    // S4 under the raised hut: animals, firewood, breeze
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(19.5, 22.5, k), lerp(1.0, 0.8, k), lerp(4.5, 5.6, k)), look: C(26.5, 0.9, 11.5) }; }, { fov: 58 })
    // S5 sweep past all the separate huts
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), x = lerp(-12, 46, k); return { pos: C(x, lerp(8, 6.5, k), lerp(-5, -3, k)), look: C(x + 14, 3, 14) }; }, { fov: 64 })
    // S6 slide into a row: high orbit
    .follow(T0(6), (t, u) => { const a = lerp(Math.PI + 0.65, Math.PI + 0.05, ease.cruise(u)), R = lerp(36, 28, u); return { pos: C(20 + Math.sin(a) * R, lerp(17, 12, u), 12 + Math.cos(a) * R), look: C(20, 2.5, 12) }; }, { fov: 62 })
    // S7 along the row of doors as they light up
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), x = lerp(40, -1, k); return { pos: C(x, FY + 1.4, -2.2), look: C(x - 7, FY + 1.1, 4) }; }, { fov: 62 })
    // S8 above the row as the long roof drops in, rain
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(-15, -5, k), lerp(9.5, 8, k), lerp(-14, -10.5, k)), look: C(lerp(16, 24, k), FY + 2.8, 6) }; }, { fov: 62 })
    // S9 race down the new gallery
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), x = lerp(-5, 34, k); return { pos: C(x, FY + 1.5, 1.8), look: C(x + 12, FY + 0.9, 2.5) }; }, { fov: 70 })
    // S10 life in the gallery
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), x = lerp(4, 17, k); return { pos: C(x, FY + 1.35, 1.35), look: C(x + 8, FY + 0.7, 3.3) }; }, { fov: 66 })
    // S11 the open deck from outside
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), x = lerp(-3, 13, k); return { pos: C(x, FY + 3.6 - 0.8 * k, -7.5 + 1.0 * k), look: C(x + 5, FY - 0.2, -0.8) }; }, { fov: 60 })
    // S12 the notched log swings up, someone climbs
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(3.5, 5.5, k), lerp(1.6, 2.3, k), lerp(-9.2, -7.8, k)), look: C(8.6, 1.4, -3.0) }; }, { fov: 58 })
    // S13 the log is pulled up
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(14.5, 11, k), lerp(4.4, 5.6, k), lerp(-8.8, -6.9, k)), look: C(8.6, FY + 0.3, -1.6) }; }, { fov: 56, drift: 0.25 })
    // S14 Gus gag: track along the gallery from outside
    .follow(T0(14), (t, u) => { const gx = gus.visible ? gus.position.x : 0; return { pos: C(gx - 1.9, FY + 1.45, -2.1), look: C(gx + 1.3, FY + 0.85, 2.2) }; }, { fov: 62 })
    // S15 a new family arrives: units slide onto the end
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(38, 46, k), lerp(8, 6.5, k), lerp(-13, -11, k)), look: C(lerp(46, 52, k), FY + 1.5, 4) }; }, { fov: 62 })
    // S16 fly along the whole long house as it grows
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), x = lerp(40, 150, k); return { pos: C(x, lerp(9, 15, k), lerp(-13, -16, k)), look: C(x + 34, FY + 2, 7) }; }, { fov: 64 })
    // S17 modern section, golden light starts
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), x = lerp(104, 124, k); return { pos: C(x, lerp(5.5, 7.5, k), lerp(-10, -8.5, k)), look: C(x + 7, FY + 2.2, 4) }; }, { fov: 62 })
    // S18 hero: golden-hour flight along the river beside the whole house
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: C(lerp(-21, -5, k), lerp(12, 8.5, k), lerp(-15, -11, k)), look: C(lerp(45, 55, k), FY + 1.2, 9) }; }, { fov: 62 })
    // S19 Gus on the open deck, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(8.7, 8.35, clamp((t - T0(19)) / (END - T0(19)))), cy = GF.y + 1.9;
      const [dx, dz] = camDirF(t);
      return { pos: C(GF.x + dx * d, cy, GF.z + dz * d), look: C(GF.x, cy, GF.z) };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.flood, wn.two, wn.twist, wn.bilik, wn.gallery, wn.locking, wn.night, wn.door15, wn.n200, wn.n80, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.4, type: 'pop' }, { t: T0(3) + 0.9, type: 'thud' }, { t: SLIDE + 1.4, type: 'thud' }, { t: T0(8) + 1.2, type: 'thud' }, { t: wn.log12 + 0.4, type: 'thud' }, { t: wn.lifted + 1.4, type: 'thud' }, { t: T0(14) + 3.2, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    const gy = p.z > -8 ? 0 : p.z > -12 ? -(p.z + 8) * 0.3 : p.z > -36 ? -1.2 : p.z > -40 ? -1.2 + (p.z + 36) * -0.3 : 0;
    if (p.y < Math.max(gy, water.position.y) + 0.45) return 'ground/water';
    for (const tr of trees) { const dx = p.x - tr.x, dz = p.z - tr.z; if (dx * dx + dz * dz < 0.8 && p.y < tr.h) return 'trunk'; const dy = p.y - (tr.h + 0.5 * tr.r * 0.5); if (dx * dx + dy * dy + dz * dz < (tr.r + 0.8) ** 2) return 'crown'; }
    for (const pm of palms) { const dx = p.x - pm.x, dz = p.z - pm.z; if (dx * dx + dz * dz < 16 && Math.abs(p.y - pm.h) < 1.6) return 'palm'; }
    // units
    for (const u of units) {
      if (!u.U.visible) continue;
      const lp = u.U.worldToLocal(p.clone());
      if (Math.abs(lp.x) > W / 2 + 0.5) continue;
      const by = u.body.position.y;
      if (u.naive && Math.abs(lp.z) < 3.3 && lp.y < by + 4.3) return 'hut' + u.i;
      if (u.roof.visible) { const az = lp.z + ZB; if (az > -0.3 && az < 10 && Math.abs(lp.y - (roofY(az) + u.roof.position.y)) < 0.45) return 'roof'; }
      if (u.ruai.visible && lp.z > -6.3 && lp.z < -2.4 && (lp.y < FY + 0.2 || (lp.z < -5.8 && lp.y < FY + 0.8))) return 'ruai';
      if (u.tanju.visible && lp.z > -8.8 && lp.z < -6.0 && lp.y < FY) return 'tanju';
      if (u.ruai.visible && Math.abs(lp.x + W / 2) < 0.5 && Math.abs(lp.z + 6.1) < 0.5 && lp.y < FY + 2.2) return 'eavepost';
    }
    if (t >= T0(SN.log) && t < T0(SN.gag)) { const c = logG.position; if (p.distanceTo(c) < 3.0) return 'log'; }
    return null;
  };
  let nBlk = 0;
  for (let t = 0.03; t < END; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`longhouse: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`longhouse: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = (m) => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; const la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const [dx, dz] = camDirF(t), fwd = V3(Math.cos(gus.rotation.y), 0, -Math.sin(gus.rotation.y)), turn = THREE.MathUtils.radToDeg(Math.acos(fwd.x * dx + fwd.z * dz));
      console.error(`longhouse: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${turn.toFixed(0)}deg feetY=${gus.position.y.toFixed(2)} deck=${(FY - 0.2).toFixed(2)}`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

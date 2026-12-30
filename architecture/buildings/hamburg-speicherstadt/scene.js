// Speicherstadt, Hamburg: the red-brick warehouse district on islands between tidal canals.
// Busy port + goods stored customs-free, naive brick boxes sink into the river mud, oak piles driven deep
// (cutaway), a forest of pile heads, warehouses rise with gables, two faces (street + water), the tide,
// barges at high water, gable winches, the cool interior, Gus's crate tower, wet-pile twist, World Heritage.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod, brickTex, mudSectionTex, mudTex, paveTex, waterTex, plankTex, prismGeo } from './lib.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, customs: 1, naive: 2, sink: 3, piles: 4, million: 5, rise: 6, faces: 7, sides: 8, tide: 9, winch: 10, inside: 11, gag1: 12, gag2: 13, twist: 14, rot: 15, finale: 16, reveal: 17, follow: 18 };

  // ---------------- constants ----------------
  const G = 3;                         // quay / street level
  const CW = 9;                        // canal half width
  const CANALS = [-70, 0, 70];
  const BED = -3, DEEP = -16;          // canal bed, cutaway floor
  const PT = -1.8, PLEN = 12, ROTY = -4.6; // pile tops (below low water), pile length, top segment that can dry out
  const IY = -200;                     // interior set floor (enclosed, far below the district)
  const XS = [-126, -66, -6, 50, 110]; // cross streets (10 m wide)
  const BRX = [-66, 50];               // bridges on every canal
  const BX = [[-290, -245], [-235, -185], [-175, -131], [-121, -71], [-61, -11], [-1, 45], [55, 105], [115, 165], [175, 225], [235, 290]];
  const ROWS = [];
  CANALS.forEach(c => { ROWS.push({ z0: c + CW, z1: c + 27, ws: -1, c }); ROWS.push({ z0: c - 27, z1: c - CW, ws: 1, c }); });
  const LANDS = [[-400, -79], [-61, -9], [9, 61], [79, 400]];
  const cutaway = t => (t >= T0(SN.piles) && t < T0(SN.million)) || (t >= T0(SN.twist) && t < T0(SN.finale));
  const indoor = t => t >= T0(SN.inside) && t < T0(SN.twist);
  const built = t => t >= T0(SN.rise);

  const world = new THREE.Group(); scene.add(world);
  const inside = new THREE.Group(); scene.add(inside);

  // ---------------- materials ----------------
  const bTex = brickTex(3);
  const brickMat = new THREE.MeshStandardMaterial({ map: bTex, color: 0xf2e6e0, roughness: 0.9 });
  const plainBrick = new THREE.MeshStandardMaterial({ map: brickTex(5, false), color: 0xf2e6e0, roughness: 0.9 });
  const doorMat = kit.mat(0x35503f);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5d8574, roughness: 0.75 });
  const stoneMat = kit.mat(0xcbb999);
  const quayTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(21); g.fillStyle = '#857a6c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = ((y / 16) % 2) * 16; x < w + 32; x += 32) { const v = 120 + r() * 14; g.fillStyle = `rgb(${v},${v - 8},${v - 18})`; g.fillRect(x, y, 31, 15); } });
  const quayMat = new THREE.MeshStandardMaterial({ map: quayTex, roughness: 0.95 });
  const mudTopMat = new THREE.MeshStandardMaterial({ map: mudTex(9), roughness: 1 });
  const paveMat = new THREE.MeshStandardMaterial({ map: paveTex(11), roughness: 0.95 });
  const secMat = new THREE.MeshStandardMaterial({ map: mudSectionTex(7), roughness: 1 });
  const wTex = waterTex(2); wTex.repeat.set(800 / 14, 18 / 14);
  const wTexHook = canvasTex(256, 256, (g, w, h) => { const r = rnd(5); g.fillStyle = '#4a7a84'; g.fillRect(0, 0, w, h); for (let n = 0; n < 220; n++) { const x = r() * w, y = r() * h, l = 10 + r() * 30; g.strokeStyle = r() > 0.5 ? `rgba(215,238,240,${0.3 + r() * 0.3})` : `rgba(20,50,60,${0.3 + r() * 0.3})`; g.lineWidth = 2 + r() * 3; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 3, x + dx + l, y + dy); g.stroke(); } } });
  wTexHook.repeat.set(800 / 8, 18 / 8);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xb4cccc, roughness: 0.55, metalness: 0.05 });
  const bedMat = kit.mat(0x5b4a3a);
  const oakMat = kit.mat(0xb7814a);
  const oakTopMat = new THREE.MeshStandardMaterial({ color: 0xb7814a, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ map: plankTex(5), roughness: 0.85 });
  const hullMat = kit.mat(0x3b3a37), sackMat = kit.mat(0xcdb48c), crateMat = new THREE.MeshStandardMaterial({ map: plankTex(8, [170, 128, 84]), roughness: 0.85 });
  const rugCols = [0x9c3f3a, 0x35588a, 0xc58f3c, 0x6d3f6e, 0x2f6d5c];

  // ---------------- land slabs, canal beds, water ----------------
  const slabs = [];
  LANDS.forEach(([z0, z1]) => {
    const mats = [quayMat, quayMat, mudTopMat, quayMat, quayMat, quayMat];
    const m = new THREE.Mesh(uvBox(800, G - DEEP + 1, z1 - z0, 6, 6), mats);
    m.position.set(0, (G + DEEP - 1) / 2, (z0 + z1) / 2); m.receiveShadow = true; world.add(m); slabs.push({ m, mats, z0, z1 });
  });
  const northSlab = slabs.find(s => s.z0 === 9);      // its -z face is canal 0's north wall (cutaway section)
  const beds = CANALS.map(c => meshBox(world, new THREE.BoxGeometry(800, 1, 2 * CW), bedMat, [0, BED - 0.5, c], false));
  meshBox(world, new THREE.BoxGeometry(800, 1, 2 * CW), kit.mat(0x4e3f31), [0, DEEP - 0.5, 0], false);
  const waters = CANALS.map(c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(800, 2 * CW), waterMat); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.6, c); m.receiveShadow = true; world.add(m); return m; });
  // "water in section" overlay for the twist (in front of the north wall)
  const wsecMat = new THREE.MeshBasicMaterial({ color: 0x4f97b8, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const wsec = new THREE.Mesh(new THREE.PlaneGeometry(130, 1).translate(0, 0.5, 0), wsecMat); wsec.position.set(0, DEEP, 8.15); world.add(wsec);
  const wline = new THREE.Mesh(new THREE.BoxGeometry(130, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xbfe9ff })); wline.position.set(0, 0, 8.18); world.add(wline);

  // city filler beyond the district (plaster and brick blocks)
  {
    const list = [], r = rng(31), cols = [0xd9cbb4, 0xc9b9a2, 0xb86e55, 0xe0d6c4, 0xa9624c, 0xcfc4b2];
    for (const [za, zb] of [[112, 380], [-380, -112]]) for (let x = -390; x < 390; x += 20) for (let z = za; z < zb; z += 20) {
      if (r() > 0.85) continue;
      const w = 12 + r() * 6, d = 12 + r() * 6, h = 12 + Math.pow(r(), 2) * 26;
      list.push({ p: [x + 10, G + h / 2, z + 10], s: [w, h, d], c: cols[(list.length * 7) % 6] });
    }
    instBoxes(world, new THREE.MeshStandardMaterial({ roughness: 0.9 }), list);
  }

  // ---------------- warehouse blocks ----------------
  const box = (w, h, d, x, y, z, tw = 4, th = 3.2) => uvBox(w, h, d, tw, th).translate(x, y, z).toNonIndexed();
  const blocks = [], hoistSpots = [];
  ROWS.forEach((R, ri) => BX.forEach(([x0, x1], xi) => {
    const L = x1 - x0, D = R.z1 - R.z0, H = [19.2, 22.4, 25.6, 22.4][(ri * 3 + xi) % 4];
    const cx = (x0 + x1) / 2, cz = (R.z0 + R.z1) / 2;
    const br = [], dr = [], rf = [], st = [];
    br.push(box(L, H, D, cx, H / 2, cz));
    st.push(box(L + 0.2, 1.2, D + 0.2, cx, 0.6, cz, 3, 1.2));
    const roof = prismGeo(D, 5, L); roof.rotateY(Math.PI / 2); roof.translate(cx, H, cz); rf.push(roof);
    st.push(box(L + 0.4, 0.4, D + 0.4, cx, H + 0.2, cz, 3, 1));
    const n = Math.max(1, Math.floor(L / 13));
    for (const [fz, s] of [[R.z0, -1], [R.z1, 1]]) for (let i = 0; i < n; i++) {
      const gx = x0 + (i + 0.5) * L / n, zf = fz + s * 0.3;
      br.push(box(7, H, 0.6, gx, H / 2, zf));
      const pr = prismGeo(7, 5.6, 0.6); pr.translate(gx, H, zf); br.push(pr);
      for (const dx of [-3.3, 3.3]) st.push(box(0.5, 1.4, 0.7, gx + dx, H + 0.7, zf, 1, 1));
      st.push(box(0.5, 1.6, 0.7, gx, H + 5.4, zf, 1, 1));
      const floors = Math.floor(H / 3.2);
      for (let k = 0; k < floors; k++) dr.push(box(1.7, 2.2, 0.12, gx, 0.9 + k * 3.2 + 1.1, fz + s * 0.65, 1, 1));
      st.push(box(0.35, 0.35, 1.9, gx, H + 0.9, fz + s * 1.55, 1, 1));
      rf.push(box(1.3, 0.22, 2.3, gx, H + 1.5, fz + s * 1.5, 1, 1));
      if (s === R.ws) hoistSpots.push({ x: gx, fz, s, H, ri, xi, tipZ: fz + s * 2.45, tipY: G + H + 0.75, floors });
    }
    // corner turrets on the street side of every other block
    if (xi % 2 === 0) {
      const sz = R.ws === -1 ? R.z1 : R.z0, ts = R.ws === -1 ? 1 : -1;
      const cyl = new THREE.CylinderGeometry(1.8, 1.8, H + 3, 8); const uv = cyl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.8, uv.getY(i) * (H + 3) / 3.2);
      cyl.translate(x0 + 1.2, (H + 3) / 2, sz - ts * 1.2); br.push(cyl.toNonIndexed());
      rf.push(new THREE.ConeGeometry(2.2, 4.5, 8).translate(x0 + 1.2, H + 3 + 2.25, sz - ts * 1.2).toNonIndexed());
    }
    const grp = new THREE.Group(); grp.position.y = G; world.add(grp);
    for (const [list, m] of [[br, brickMat], [dr, doorMat], [rf, roofMat], [st, stoneMat]]) {
      const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh);
    }
    blocks.push({ grp, x0, x1, z0: R.z0, z1: R.z1, H, cx, cz, ri, xi, k: 0 });
  }));
  // hero gables (north row of canal 0, block -1..45)
  const HG = hoistSpots.filter(h => h.ri === 2 && h.xi === 5).sort((a, b) => a.x - b.x);

  // ---------------- bridges (after the build) ----------------
  const bridges = new THREE.Group(); world.add(bridges);
  const BDT = G + 0.3;                 // bridge deck top
  const steel = kit.mat(0x3f5a4e);
  CANALS.forEach(c => BRX.forEach(bx => {
    meshBox(bridges, uvBox(8, 0.8, 2 * CW + 3, 3, 1), paveMat, [bx, BDT - 0.4, c]);
    for (const sx of [-1, 1]) {
      meshBox(bridges, uvBox(0.6, 1.0, 2 * CW + 3, 3, 1), stoneMat, [bx + sx * 3.7, BDT + 0.5, c]);
      meshBox(bridges, new THREE.BoxGeometry(0.3, 1.4, 2 * CW), steel, [bx + sx * 3.75, BDT - 1.4, c]);
      for (const sz of [-1, 1]) { meshBox(bridges, new THREE.BoxGeometry(0.9, 1.6, 0.9), stoneMat, [bx + sx * 3.7, BDT + 0.8, c + sz * (CW + 1.2)]); }
    }
    // lamp posts
    for (const sz of [-1, 1]) { meshBox(bridges, new THREE.BoxGeometry(0.15, 4, 0.15), steel, [bx + 3.7, BDT + 3, c + sz * 5]); meshBox(bridges, new THREE.BoxGeometry(0.5, 0.5, 0.5), kit.mat(0xf3e6c4), [bx + 3.7, BDT + 5.1, c + sz * 5]); }
  }));

  // tide gauge on the north wall of canal 0
  const gaugeTex = canvasTex(32, 256, (g, w, h) => { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; for (let y = 0; y < h; y += 23) g.fillRect(0, y, y % 46 === 0 ? w : w * 0.55, 7); });
  const gauge = meshBox(world, new THREE.BoxGeometry(0.6, 5.6, 0.12), new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.7 }), [-44, -2.4 + 2.8, CW - 0.06], false);

  // ---------------- old port (before the build): quay stacks, jib cranes, customs gate ----------------
  const oldPort = new THREE.Group(); world.add(oldPort);
  {
    const r = rng(12), list = [], sacks = [];
    for (let x = -170; x < 170; x += 5.5) {
      if (x > -14 && x < 34) continue;
      if (r() > 0.75) continue;
      const n = 1 + Math.floor(r() * 3), z = -11.5 - r() * 4;
      for (let k = 0; k < n; k++) list.push({ p: [x + r(), G + 0.45 + k * 0.9, z], s: [1.4, 0.9, 1.2], ry: r() * 0.3 });
      if (r() > 0.5) sacks.push({ p: [x + 2.2, G + 0.35, z + 0.5], s: [1.1, 0.7, 0.8] });
    }
    instBoxes(oldPort, crateMat, list); instBoxes(oldPort, sackMat, sacks, true, new THREE.SphereGeometry(0.6, 8, 6));
    for (let x = -150; x < 160; x += 38) {
      meshBox(oldPort, new THREE.BoxGeometry(0.6, 9, 0.6), kit.mat(0x5a4a3a), [x, G + 4.5, -10.6]);
      kit.rod(oldPort, [x, G + 8.5, -10.6], [x, G + 6.5, -4.5], 0.18, 0x5a4a3a, { shadow: true });
      kit.rod(oldPort, [x, G + 6.5, -4.5], [x, G + 2.5, -4.5], 0.03, 0x222222);
    }
  }
  const workers = [];
  { const r = rng(5); for (let n = 0; n < 26; n++) { const p = kit.person(oldPort, [0, G, 0]); p.children[0].material = kit.mat([0x6f5a46, 0x4f5f75, 0x8a6a4a, 0x5f6f5a][n % 4]); workers.push({ p, x0: -160 + r() * 320, z: -12 - r() * 6, v: (r() - 0.5) * 2.4, ph: r() * 6 }); } }
  // customs gate + fenced storage yard
  const CG = { x: -8, z0: -38, z1: -14, x1: 30, gz0: -28, gz1: -22 };
  {
    const post = (x, z) => meshBox(oldPort, new THREE.BoxGeometry(0.2, 1.7, 0.2), kit.mat(0x6b5a48), [x, G + 0.85, z]);
    const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0); const m = meshBox(oldPort, new THREE.BoxGeometry(l, 0.12, 0.08), kit.mat(0x6b5a48), [(x0 + x1) / 2, G + 1.4, (z0 + z1) / 2]); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); const m2 = m.clone(); m2.position.y = G + 0.7; oldPort.add(m2); };
    for (let z = CG.z0; z <= CG.z1; z += 2) if (z < CG.gz0 || z > CG.gz1) post(CG.x, z);
    for (let z = CG.z0; z <= CG.z1; z += 2) post(CG.x1, z);
    for (let x = CG.x; x <= CG.x1; x += 2) { post(x, CG.z0); post(x, CG.z1); }
    rail(CG.x, CG.z0, CG.x, CG.gz0); rail(CG.x, CG.gz1, CG.x, CG.z1); rail(CG.x1, CG.z0, CG.x1, CG.z1); rail(CG.x, CG.z0, CG.x1, CG.z0); rail(CG.x, CG.z1, CG.x1, CG.z1);
    const r = rng(9), list = [];
    for (let n = 0; n < 34; n++) { const x = CG.x + 4 + r() * (CG.x1 - CG.x - 6), z = CG.z0 + 2 + r() * (CG.z1 - CG.z0 - 4); if (Math.abs(z - (CG.gz0 + CG.gz1) / 2) < 3.5 && x < 14) continue; const k = Math.floor(r() * 3); for (let j = 0; j <= k; j++) list.push({ p: [x, G + 0.45 + j * 0.9, z], s: [1.4, 0.9, 1.2], ry: r() * 0.4 }); }
    instBoxes(oldPort, crateMat, list);
    meshBox(oldPort, new THREE.BoxGeometry(2.6, 2.6, 2.4), kit.mat(0xe4dccb), [CG.x - 3.2, G + 1.3, CG.gz0 - 2.4]);
    meshBox(oldPort, new THREE.BoxGeometry(3.0, 0.3, 2.8), kit.mat(0x5d4a3a), [CG.x - 3.2, G + 2.75, CG.gz0 - 2.4]);
    meshBox(oldPort, new THREE.BoxGeometry(1.2, 0.8, 0.06), kit.mat(0x3a4650), [CG.x - 3.2, G + 1.7, CG.gz0 - 1.17]);
  }
  const barPivot = new THREE.Group(); barPivot.position.set(CG.x - 0.3, G + 1.05, CG.gz0); oldPort.add(barPivot);
  meshBox(oldPort, new THREE.BoxGeometry(0.4, 1.1, 0.4), kit.mat(0x555555), [CG.x - 0.3, G + 0.55, CG.gz0]);
  { const barTex = canvasTex(64, 8, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#f4f1ea' : '#c8492f'; g.fillRect(x, 0, 16, h); } });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 6).translate(0, 0, 3), new THREE.MeshStandardMaterial({ map: barTex })); bar.castShadow = true; barPivot.add(bar); }
  const van = new THREE.Group(); oldPort.add(van);
  kit.box(van, [2.2, 2.0, 2.0], 0x4f6a7a, [1.9, 0.35, 0]); kit.box(van, [3.6, 0.5, 2.0], 0x5a4a3a, [-1.0, 0.45, 0]);
  for (const [dx, dy, dz] of [[-2.1, 0.95, -0.45], [-2.1, 0.95, 0.45], [-0.9, 0.95, -0.45], [-0.9, 0.95, 0.45], [-1.5, 1.85, 0], [0.1, 0.95, 0]]) kit.box(van, [1.1, 0.9, 0.85], null, [dx, dy, dz], { material: crateMat });
  for (const dx of [-2, 1.9]) for (const dz of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.45, dz); van.add(w); }
  const vanX = t => lerp(-46, 8, prog(t, T0(SN.customs) - 0.2, 3.6, ease.linear));

  // ---------------- naive brick boxes (S2-S3) ----------------
  const naive = [[-44, -18], [-12, 14], [20, 44]].map(([a, b], i) => {
    const m = meshBox(world, uvBox(b - a, 16, 13, 4, 3.2).translate(0, 8, 0), brickMat, [(a + b) / 2, G, 19]); m.visible = false; m.userData.i = i; return m;
  });
  const NS = 300, splash = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x6a5440), NS); splash.frustumCulled = false; world.add(splash);
  const rS = rng(44), spl = []; for (let n = 0; n < NS; n++) spl.push({ b: n % 3, r1: rS(), r2: rS(), r3: rS(), ph: rS() });

  // ---------------- piles in the cutaway section ----------------
  const pileX = []; for (let x = -60; x <= 60; x += 1.1) pileX.push(x);
  const cylU = new THREE.CylinderGeometry(0.3, 0.3, 1, 8).translate(0, 0.5, 0);
  const pileLo = new THREE.InstancedMesh(cylU, oakMat, pileX.length), pileHi = new THREE.InstancedMesh(cylU, oakTopMat, pileX.length);
  [pileLo, pileHi].forEach(m => { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; world.add(m); });
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const pileOff = (i, t) => {   // how far pile i still sticks up above its final depth
    if (t >= T0(SN.million)) return 0;
    const x = pileX[i], first = Math.abs(x) < 0.6;
    const st = first ? T0(SN.piles) + 0.25 : T0(SN.piles) + 1.6 + Math.abs(x) / 60 * 2.4, du = first ? 1.7 : 0.7;
    const k = clamp((t - st) / du); if (k <= 0) return null; if (k >= 1) return 0;
    const sN = Math.floor(k * 5), f = k * 5 - sN;
    return (G + 13 - PT) * (1 - (sN + ease.out(f)) / 5);
  };
  const setPiles = t => {
    pileX.forEach((x, i) => {
      const off = pileOff(i, t);
      if (off == null) { pileLo.setMatrixAt(i, ZERO); pileHi.setMatrixAt(i, ZERO); return; }
      _o.rotation.set(0, 0, 0);
      _o.position.set(x, PT - PLEN + off, CW); _o.scale.set(1, ROTY - (PT - PLEN), 1); _o.updateMatrix(); pileLo.setMatrixAt(i, _o.matrix);
      _o.position.set(x, ROTY + off, CW); _o.scale.set(1, PT - ROTY, 1); _o.updateMatrix(); pileHi.setMatrixAt(i, _o.matrix);
    });
    pileLo.instanceMatrix.needsUpdate = true; pileHi.instanceMatrix.needsUpdate = true;
  };
  // pile driver rig
  const mkRig = (parent, x, z, face = -1) => {
    const g = new THREE.Group(); g.position.set(x, G, z); parent.add(g);
    const c = kit.mat(0x6a4a30);
    for (const dx of [-0.75, 0.75]) meshBox(g, new THREE.BoxGeometry(0.3, 15, 0.3), c, [dx, 7.5, -face * 0.6]);
    meshBox(g, new THREE.BoxGeometry(1.9, 0.3, 0.4), c, [0, 15, -face * 0.6]);
    const br = kit.rod(g, [0, 13, -face * 0.6], [0, 0, -face * 5.5], 0.14, 0x6a4a30, { shadow: true }); void br;
    meshBox(g, new THREE.BoxGeometry(2.4, 0.5, 2.2), c, [0, 0.25, -face * 4.8]);
    const ham = meshBox(g, new THREE.BoxGeometry(1.0, 1.3, 0.9), kit.mat(0x3a3a3a), [0, 0, 0]);
    g.userData.ham = ham; return g;
  };
  const rig = mkRig(world, 0, CW, -1);
  const fieldRigs = [[-38, 40], [-6, 47], [30, 38], [62, 46], [-70, 50]].map(([x, z]) => mkRig(world, x, z, 1));
  // field of pile heads on the warehouse footprints (S5)
  const heads = [];
  ROWS.forEach(R => BX.forEach(([x0, x1]) => { if (x1 < -200 || x0 > 200) return; for (let x = x0 + 1; x < x1 - 0.5; x += 1.5) for (let z = R.z0 + 1; z < R.z1 - 0.5; z += 1.5) heads.push([x, z]); }));
  const headIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.3, 1, 7).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 0.9, flatShading: true }), heads.length);
  headIM.frustumCulled = false; headIM.castShadow = true; headIM.receiveShadow = true; world.add(headIM);
  const headRev = h => T0(SN.million) + 0.05 + clamp((h[0] + 90) / 120) * 1.6 + ((h[0] * 7.3 + h[1] * 3.1) % 1 + 1) % 1 * 0.3;
  let headsDone = -1;
  const setHeads = t => {
    const key = t >= T0(SN.million) + 2.3 ? 2 : -1;
    if (key === 2 && headsDone === 2) return;
    heads.forEach((h, i) => { const k = ease.back(clamp((t - headRev(h)) / 0.35)); if (k <= 0.001) { headIM.setMatrixAt(i, ZERO); return; } _o.position.set(h[0], G - 0.3, h[1]); _o.rotation.set(0, 0, 0); _o.scale.set(1, 0.9 * k, 1); _o.updateMatrix(); headIM.setMatrixAt(i, _o.matrix); });
    headIM.instanceMatrix.needsUpdate = true; headsDone = key;
  };

  // ---------------- barges ----------------
  const barges = [];
  const mkBarge = (seed, len = 8) => {
    const g = new THREE.Group(), r = rng(seed);
    meshBox(g, new THREE.BoxGeometry(len, 1.1, 2.7), hullMat, [0, 0.15, 0]);
    meshBox(g, new THREE.BoxGeometry(len - 0.4, 0.12, 2.3), woodMat, [0, 0.72, 0], false);
    for (let x = -len / 2 + 1; x < len / 2 - 0.8; x += 1.3) {
      const kind = Math.floor(r() * 3);
      if (kind === 0) { const n = 1 + Math.floor(r() * 2); for (let k = 0; k < n; k++) for (const dz of [-0.6, 0.6]) { const m = meshBox(g, new THREE.SphereGeometry(0.55, 8, 6), sackMat, [x, 1.05 + k * 0.6, dz]); m.scale.set(1.0, 0.6, 0.85); } }
      else if (kind === 1) { for (const dz of [-0.6, 0.6]) meshBox(g, new THREE.BoxGeometry(1.1, 0.9, 1.0), crateMat, [x, 1.23 + (r() > 0.6 ? 0.9 : 0), dz]); }
      else { for (const dz of [-0.62, 0, 0.62]) { const m = meshBox(g, new THREE.CylinderGeometry(0.3, 0.3, 1.2, 8), kit.mat(rugCols[Math.floor(r() * 5)]), [x, 1.08, dz]); m.rotation.x = Math.PI / 2; m.rotation.z = Math.PI / 2; } }
    }
    world.add(g); return g;
  };
  // hook barges (before the build), both sides of the camera lane
  for (let i = 0; i < 40; i++) barges.push({ g: mkBarge(100 + i), c: 0, x0: -222 + Math.floor(i / 2) * 9 + (i % 2) * 4.5, v: (i % 2 ? 0.6 : -0.5), z: i % 2 ? 3.2 : -3.2, ry: 0, pre: true });
  // canal traffic (always)
  [[0, -40, 0.7, -4.6], [0, 20, -0.5, -4.4], [70, -30, 0.6, 0], [70, 30, -0.5, -4], [-70, -10, 0.6, 0], [-70, 60, -0.6, 4]].forEach(([c, x0, v, z], i) => barges.push({ g: mkBarge(200 + i), c, x0, v, z, ry: 0 }));
  // moored barges along canal 0 north wall (hero gables + tide shot)
  const HW = hoistSpots.filter(h => h.ri === 2 && h.xi === 4).sort((a, b) => a.x - b.x);
  const moorX = [HG[0].x, HG[2].x, HW[1].x, HW[0].x];
  moorX.forEach((x, i) => barges.push({ g: mkBarge(300 + i), c: 0, x0: x, v: 0, z: 6.9, ry: 0, post: true, moor: i }));
  const arrive = { g: mkBarge(400), c: 0, x0: HG[1].x, v: 0, z: 6.9, post: true, arrive: true }; barges.push(arrive);
  const tideIn = [HW[2].x].map((x, i) => { const b = { g: mkBarge(410 + i, 7), c: 0, x0: x, v: 0, z: 6.9, post: true, tideIn: true }; barges.push(b); return b; });
  const bargeX = (b, t) => b.x0 + b.v * t;
  const bargeZ = (b, t) => {
    if (b.arrive) return t < T0(SN.sides) ? -3.5 : lerp(-3.5, 6.9, prog(t, wn.water8 - 0.6, 2.2, ease.inOut));
    if (b.tideIn) return t < T0(SN.tide) ? -2.5 : lerp(-2.5, 6.9, prog(t, wn.high - 0.4, 2.0, ease.inOut));
    return b.z;
  };

  // ---------------- streets: trucks, carts, people (after the build) ----------------
  const traffic = new THREE.Group(); world.add(traffic);
  const mkTruck = (col) => {
    const g = new THREE.Group(); traffic.add(g);
    kit.box(g, [5.2, 2.6, 2.3], 0xd8d2c4, [-1.0, 0.55, 0]); kit.box(g, [1.8, 2.0, 2.2], col, [2.6, 0.55, 0]); kit.box(g, [0.1, 0.8, 1.9], 0x2d3a46, [3.5, 1.6, 0]);
    for (const dx of [-2.6, 2.6]) for (const dz of [-1.05, 1.05]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
    return g;
  };
  const vehicles = [];
  const r0 = rng(77);
  for (const [zc, dirs] of [[35, [31, 39]], [-35, [-39, -31]], [105, [103]], [-105, [-103]]]) dirs.forEach((z, li) => {
    for (let n = 0; n < 9; n++) {
      const d = li === 0 ? 1 : -1, truck = n % 3 !== 1;
      const g = truck ? mkTruck(style.PALETTE.cars[n % 7]) : kit.car(traffic, [0, 0, 0], style.PALETTE.cars[(n + 3) % 7]);
      vehicles.push({ g, z, d, x0: n * 66 + r0() * 20, v: 8 + r0() * 4, along: 'x', len: truck ? 3.2 : 2.2, h: truck ? 3.0 : 1.8 });
    }
    void zc;
  });
  for (let n = 0; n < 6; n++) { const d = n % 2 ? 1 : -1, g = kit.car(traffic, [0, 0, 0], style.PALETTE.cars[n % 7]); vehicles.push({ g, x: d > 0 ? -64.6 : -67.5, d, x0: n * 45, v: 7, along: 'z', len: 2.2, h: 1.8 }); }
  const vPos = (o, t) => { const s = (((o.x0 + o.d * o.v * t) % 600) + 600) % 600 - 300; return o.along === 'x' ? [s, o.z] : [o.x, s * 0.4]; };
  const peds = [];
  { const r = rng(55); for (let n = 0; n < 60; n++) { const p = kit.person(traffic, [0, G, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]);
    const side = [28.2, 41.8, -28.2, -41.8][n % 4]; peds.push({ p, z: side + (r() - 0.5) * 0.6, x0: r() * 300, d: r() > 0.5 ? 1 : -1, v: 1 + r() * 0.5, ph: r() * 6, along: 'x' }); }
    for (let n = 0; n < 0; n++) { const p = kit.person(traffic, [0, BDT, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x5f9a74, 0xc96a5a][n % 4]); peds.push({ p, x: -62.9 + (n % 2) * 0.2, x0: r() * 30, d: n % 2 ? 1 : -1, v: 1.1 + r() * 0.3, ph: r() * 6, along: 'z', bridge: true }); } }

  // ---------------- hoists: rope + sack at a few water-side gables ----------------
  const ropeGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, 0.5, 0);
  const hoists = [HG[0], HG[1], HG[2], ...hoistSpots.filter(h => h.ri === 2 && h.xi === 4)].map((h, i) => {
    const rope = new THREE.Mesh(ropeGeo, kit.mat(0x2a2a2a)); world.add(rope);
    const sack = meshBox(world, new THREE.SphereGeometry(0.6, 9, 7), sackMat, [0, 0, 0]); sack.scale.set(1.05, 0.75, 0.9);
    return { h, rope, sack, ph: i * 1.7, hero: i === 0 };
  });
  const YW = t => (t >= T0(SN.tide) && t < T0(SN.inside)) ? lerp(-1.6, 1.9, prog(t, T0(SN.tide) + 0.15, Math.max(1.5, wn.high - T0(SN.tide) - 0.1), ease.inOut)) : 0.6;
  // sack path for hoist o at time t: returns {pos, rope}
  const doorFloor = 4;
  const hoistPos = (o, t) => {
    const h = o.h, top = h.tipY, doorY = G + 0.9 + doorFloor * 3.2 + 0.9, doorZ = h.fz + h.s * 1.25, bargeY = YW(t) + 1.25;
    let u;
    if (o.hero && t >= T0(SN.winch) && t < T0(SN.inside)) u = clamp((t - T0(SN.winch) - 0.5) / 4.4);
    else u = (((t + o.ph) / 6) % 1);
    let y, z;
    if (u < 0.12) { y = bargeY; z = h.tipZ; }
    else if (u < 0.78) { const k = ease.inOut((u - 0.12) / 0.66); y = lerp(bargeY, doorY, k); z = h.tipZ; }
    else { const k = ease.inOut(clamp((u - 0.78) / 0.18)); y = doorY + 0.15 * Math.sin(k * Math.PI); z = lerp(h.tipZ, doorZ, k); }
    return { pos: V3(h.x, y, z), top: V3(h.x, top, h.tipZ) };
  };

  // ---------------- interior set (enclosed storage floor) ----------------
  const IX0 = -14, IX1 = 14, IZ0 = -7, IZ1 = 7, ICH = 3.8;
  {
    const ftx = plankTex(15, [150, 110, 70]); ftx.repeat.set(4, 6);
    const floor = meshBox(inside, new THREE.BoxGeometry(IX1 - IX0, 0.3, IZ1 - IZ0), new THREE.MeshStandardMaterial({ map: ftx, roughness: 0.9 }), [0, IY - 0.15, 0], false);
    floor.rotation.y = 0;
    const ceil = meshBox(inside, new THREE.BoxGeometry(IX1 - IX0, 0.3, IZ1 - IZ0), woodMat, [0, IY + ICH + 0.15, 0], false); ceil.castShadow = false;
    const inBrick = new THREE.MeshStandardMaterial({ map: brickTex(13, false), color: 0xf6e2d6, roughness: 0.9 });
    for (const [w, d, x, z] of [[IX1 - IX0 + 0.6, 0.3, 0, IZ0 - 0.15], [IX1 - IX0 + 0.6, 0.3, 0, IZ1 + 0.15], [0.3, IZ1 - IZ0, IX0 - 0.15, 0], [0.3, IZ1 - IZ0, IX1 + 0.15, 0]]) { const m = meshBox(inside, uvBox(w, ICH + 0.6, d, 4, 3.2), inBrick, [x, IY + ICH / 2, z], false); m.castShadow = false; }
    // beams + posts
    for (let x = -12; x <= 12; x += 4) { meshBox(inside, new THREE.BoxGeometry(0.35, 0.35, IZ1 - IZ0), woodMat, [x, IY + ICH - 0.2, 0], false); for (const z of [-3, 3]) if (!(z > 0 && x >= 8)) meshBox(inside, new THREE.BoxGeometry(0.3, ICH, 0.3), kit.mat(0x6a4f36), [x, IY + ICH / 2, z]); }
    // windows (bright panes) on both long walls, loading door at the east end
    const winMat = kit.mat(0xfff3d6, { emissive: 0xfff0cc, emissiveIntensity: 0.85 });
    for (let x = -12; x <= 12; x += 4) for (const z of [IZ0 + 0.02, IZ1 - 0.02]) meshBox(inside, new THREE.BoxGeometry(1.0, 1.6, 0.04), winMat, [x + 2, IY + 1.6, z], false);
    meshBox(inside, new THREE.BoxGeometry(0.04, 2.4, 1.8), winMat, [IX1 - 0.02, IY + 1.2, -3.2 + 6.2], false);
    // goods: sack piles, carpet rolls, crates
    const r = rng(81), sk = [], cr = [];
    for (let x = -12.5; x < 6; x += 1.25) for (const zs of [-1, 1]) { const n = 2 + Math.floor(r() * 3); for (let k = 0; k < n; k++) for (const dz of [0, 1.1]) sk.push({ p: [x + r() * 0.2, IY + 0.3 + k * 0.55, zs * (4.6 + dz)], s: [0.62, 0.32, 0.5], ry: r() * 0.3 }); }
    instBoxes(inside, sackMat, sk, true, new THREE.SphereGeometry(1, 9, 7));
    for (let n = 0; n < 9; n++) { const x = -12 + n * 2.2; if (x > 5) break; for (let k = 0; k < 3; k++) { const m = meshBox(inside, new THREE.CylinderGeometry(0.28, 0.28, 2.4, 10), kit.mat(rugCols[(n + k) % 5]), [x + 0.62 * k - 0.6, IY + 0.28 + (k === 2 ? 0.5 : 0), 1.9]); m.rotation.x = Math.PI / 2; if (k === 2) m.position.x -= 0.31; } }
    for (let n = 0; n < 10; n++) cr.push({ p: [7 + (n % 3) * 1.3, IY + 0.4 + Math.floor(n / 3) * 0.8, -5 + (n % 2) * 0.2], s: [1.2, 0.8, 1.0] });
    instBoxes(inside, crateMat, cr);
    // a thermometer on a post (steady)
    meshBox(inside, new THREE.BoxGeometry(0.25, 1.0, 0.06), kit.mat(0xf2efe6), [0, IY + 1.8, -2.82], false);
    meshBox(inside, new THREE.BoxGeometry(0.06, 0.5, 0.07), kit.mat(0x2f7fb0), [0, IY + 1.65, -2.8], false);
  }
  // Gus's crate tower (block-tower game)
  const TW = { x: 9.2, z: 2.0 };
  const tower = new THREE.Group(); tower.position.set(TW.x, IY, TW.z); inside.add(tower);
  const towerCrates = [];
  const crTex = (base, edge) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = edge; g.fillRect(0, 0, w, h); g.fillStyle = base; g.fillRect(5, 5, w - 10, h - 10); g.fillStyle = 'rgba(60,30,10,0.25)'; g.fillRect(5, 30, w - 10, 3); });
  const teaMats = [new THREE.MeshStandardMaterial({ map: crTex('#c99a5e', '#6b4526'), roughness: 0.85 }), new THREE.MeshStandardMaterial({ map: crTex('#a8c0a0', '#4c5e45'), roughness: 0.85 })];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
    const along = i % 2 === 0, off = (j - 1) * 0.5;
    const m = meshBox(tower, new THREE.BoxGeometry(along ? 1.5 : 0.47, 0.47, along ? 0.47 : 1.5), teaMats[(i + j) % 2], [along ? 0 : off, 0.25 + i * 0.5, along ? off : 0]);
    towerCrates.push({ m, i, j });
  }
  const pulled = towerCrates.find(c => c.i === 2 && c.j === 1).m;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const GF = { x: BRX[0] - 3.7, top: BDT + 1.0, z: -2.0 };     // final perch: west parapet of the bridge

  // ---------------- word times ----------------
  const wn = {
    coffee: wAt(/^coffee/i, 0, 2.6), spices: wAt(/^spice/i, 0, 3.4),
    customs: wAt(/^customs/i, 1, T0(1) + 1.6), sold: wAt(/^sold/i, 1, T1(1) - 0.6),
    wareh2: wAt(/^warehouse/i, 2, T0(2) + 2.0),
    mud3: wAt(/^mud/i, 3, T0(3) + 2.0), sinks: wAt(/^sink/i, 3, T1(3) - 0.6),
    oak4: wAt(/^oak/i, 4, T0(4) + 1.2), n12: wAt(/^(12|twelve)/i, 4, T1(4) - 1.2),
    n35: wAt(/^(3|three)/i, 5, T0(5) + 1.6),
    red6: wAt(/^red/i, 6, T0(6) + 0.6), gothic: wAt(/^neo|gothic/i, 6, T1(6) - 1.2),
    two7: wAt(/^two/i, 7, T1(7) - 0.9),
    street8: wAt(/^street/i, 8, T0(8) + 0.4), water8: wAt(/^water/i, 8, T0(8) + 2.4),
    tide3: wAt(/^(3|three)/i, 9, T0(9) + 2.4), high: wAt(/^high/i, 9, T1(9) - 1.2),
    winch: wAt(/^winch/i, 10, T0(10) + 1.4), loading: wAt(/^loading/i, 10, T1(10) - 1.0),
    thick: wAt(/^thick/i, 11, T0(11) + 0.6), cool: wAt(/^cool/i, 11, T0(11) + 2.4),
    tower12: wAt(/^tower/i, 12, T1(12) - 0.5),
    tugs: wAt(/^tug/i, 13, T0(13) + 0.3), wobbles: wAt(/^wobble/i, 13, T0(13) + 2.0), holds: wAt(/^hold/i, 13, T1(13) - 0.4),
    oak14: wAt(/^oak/i, 14, T0(14) + 1.2), wet: wAt(/^wet/i, 14, T1(14) - 0.5),
    drop: wAt(/^drop/i, 15, T0(15) + 0.6), rot: wAt(/^rot/i, 15, T0(15) + 1.6), watched: wAt(/^watch/i, 15, T1(15) - 0.6),
    n300: wAt(/^(300|three)/i, 16, T0(16) + 1.4), heritage: wAt(/^heritage/i, 16, T1(16) - 1.6),
  };

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('COFFEE + TEA', WRM), wn.coffee - 0.15, T0(1), 0, YA, 0.11);
  Hh(lbl('SPICES + CARPETS', YEL), wn.spices - 0.1, T0(1), 0, YB, 0.1);
  Hh(lbl('CUSTOMS-FREE', GRN), wn.customs - 0.1, T0(2), 0, YA, 0.11);
  Hh(lbl('UNTIL SOLD', WRM), wn.sold - 0.15, T0(2), 0, YB, 0.11);
  Hh(lbl('BRICK BOXES?', WRM), wn.wareh2 - 0.1, T0(3), 0, YA, 0.12);
  Hh(lbl('SOFT MUD', ORG), wn.mud3 - 0.1, T0(4), 0, YA, 0.12);
  Hh(lbl('SINKING!', ORG), wn.sinks - 0.05, T0(4), 0, YB, 0.12);
  Hh(lbl('OAK PILES', WRM), wn.oak4 - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('UP TO 12 M DEEP', YEL), wn.n12 - 0.1, T0(5), 0, YB, 0.1);
  Hh(lbl('3.5 MILLION', YEL), wn.n35 - 0.1, T0(6), 0, YA, 0.13);
  Hh(lbl('RED BRICK', ORG), wn.red6 - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('NEO-GOTHIC', WRM), wn.gothic - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('2 FACES', YEL), wn.two7 - 0.1, T0(8), 0, YA, 0.13);
  Hh(lbl('STREET SIDE', WRM), wn.street8 - 0.1, T0(9), 0, YA, 0.11);
  Hh(lbl('WATER SIDE', BLU), wn.water8 - 0.1, T0(9), 0, YB, 0.11);
  Hh(lbl('3.5 M TIDE', BLU), wn.tide3 - 0.1, T0(10), 0, YA, 0.12);
  Hh(lbl('HIGH WATER', YEL), wn.high - 0.1, T0(10), 0, YB, 0.12);
  Hh(lbl('GABLE WINCH', YEL), wn.winch - 0.1, T0(11), 0, YA, 0.11);
  Hh(lbl('STRAIGHT IN', WRM), wn.loading - 0.2, T0(11), 0, YB, 0.11);
  Hh(lbl('THICK WALLS', WRM), wn.thick - 0.1, T0(12), 0, YA, 0.11);
  Hh(lbl('COOL + STEADY', BLU), wn.cool - 0.1, T0(12), 0, YB, 0.11);
  Hh(kit.bubble(scene, 'Beat that!', [0, 0, 0], 1), wn.holds + 0.15, T0(14), -0.32, 0.55, 0.13);
  Hh(lbl('OAK PILES', WRM), wn.oak14 - 0.1, T0(15), 0, YA, 0.12);
  Hh(lbl('WET = SAFE', BLU), wn.wet - 0.1, T0(15), 0, YB, 0.12);
  Hh(lbl('DRY = ROT', ORG), wn.rot - 0.15, T0(16), 0, YA, 0.12);
  Hh(lbl('WATCH THE WATER', YEL), wn.watched - 0.1, T0(16), 0, YB, 0.1);
  Hh(lbl('300,000 M² STORAGE', WRM), wn.n300 - 0.1, T0(17), 0, YA, 0.1);
  Hh(lbl('WORLD HERITAGE 2015', YEL), wn.heritage - 0.1, T0(17), 0, YB, 0.1);
  Hh(lbl('SPEICHERSTADT'), T0(17) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Hamburg, Germany', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const naiveK = (m, t) => {     // {drop, sink}
    if (t < T0(SN.naive) || t >= T0(SN.piles)) return null;
    const land = prog(t, wn.wareh2 - 0.5 + m.userData.i * 0.18, 0.45, ease.in);
    const sink = prog(t, wn.mud3 + 0.1 + m.userData.i * 0.25, T1(SN.sink) - wn.mud3 - 0.4, ease.inOut);
    return { drop: 1 - land, sink };
  };
  const wSec = t => t < T0(SN.rot) ? 0.8 : lerp(lerp(0.8, -5.0, prog(t, wn.drop - 0.1, 1.1, ease.inOut)), 0.8, prog(t, wn.watched - 0.2, 1.1, ease.inOut));
  const rotK = t => t < T0(SN.rot) ? 0 : prog(t, wn.drop + 0.6, 0.9) * (1 - 0.7 * prog(t, wn.watched + 0.4, 1.0));
  const oak = new THREE.Color(0xb7814a), pale = new THREE.Color(0xd9d6c4);
  const towerUp = t => t < T0(SN.gag1) ? 8 : clamp(Math.floor((t - T0(SN.gag1) - 0.3) / 0.32) + 1, 0, 8);
  const pullK = t => prog(t, wn.tugs - 0.05, 0.9, ease.inOut);

  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 240; scene.fog.far = 900;
    const cut = cutaway(t), ind = indoor(t), bt = built(t), yw = YW(t);
    world.visible = !ind; inside.visible = ind;
    if (cut) { sun.target.position.set(0, -4, 9); sun.position.set(70, 176, -150); sun.target.updateMatrixWorld(); } else if (ind) focusSun(5, IY, 0); else if (t >= T0(SN.follow)) focusSun(GF.x + 10, 2, GF.z); else if (t >= T0(SN.finale) && t < T0(SN.follow)) focusSun(0, 0, 0); else focusSun(10, 0, 10);
    wTex.offset.set(t * 0.006, t * 0.01); waterMat.map = t < T0(1) ? wTexHook : wTex;

    // ground: mud before the build, cobbles after; the north wall becomes a mud section in the cutaways
    slabs.forEach(s => { s.mats[2] = bt ? paveMat : mudTopMat; });
    northSlab.mats[5] = cut ? secMat : quayMat;
    beds[1].visible = !cut;
    waters.forEach((w, i) => { w.position.y = yw; w.visible = !(cut && i === 1); });
    wsec.visible = wline.visible = t >= T0(SN.twist) && t < T0(SN.finale);
    if (wsec.visible) { const ws = wSec(t); wsec.scale.y = ws - DEEP; wline.position.y = ws; }
    oakTopMat.color.copy(oak).lerp(pale, rotK(t));
    gauge.visible = bt;

    // old port
    oldPort.visible = !bt;
    if (!bt) {
      workers.forEach(o => { const x = o.x0 + Math.sin(t * 0.5 + o.ph) * 6 * Math.sign(o.v || 1); o.p.position.set(x, G + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = Math.cos(t * 0.5 + o.ph) > 0 ? 0 : Math.PI; });
      van.position.set(vanX(t), G, (CG.gz0 + CG.gz1) / 2);
      barPivot.rotation.x = 0; barPivot.rotation.z = 0;
      const lift = prog(t, T0(SN.customs) + 0.5, 0.6, ease.inOut) * (1 - prog(t, T0(SN.customs) + 3.1, 0.4));
      barPivot.rotation.x = -lift * 1.35;
    }
    // naive boxes + mud splashes
    naive.forEach(m => { const k = naiveK(m, t); m.visible = !!k && k.drop < 0.999; if (!m.visible) return; m.position.y = G + k.drop * 30 - k.sink * 15; m.rotation.z = (m.userData.i - 1) * 0.12 * k.sink; m.rotation.x = 0.08 * k.sink * (m.userData.i === 1 ? -1 : 1); });
    const splOn = t >= wn.mud3 && t < T0(SN.piles);
    spl.forEach((s, i) => {
      if (!splOn) { splash.setMatrixAt(i, ZERO); return; }
      const m = naive[s.b], per = 1.1, a = (t + s.ph * per) % per, ang = s.r1 * 6.28, R = 6 + s.r2 * 7;
      const y = G + (3 + s.r3 * 4) * a - 9.8 * a * a * 0.9;
      if (y < G - 0.1) { splash.setMatrixAt(i, ZERO); return; }
      _o.position.set(m.position.x + Math.cos(ang) * R * (0.9 + a * 0.5), y, 19 + Math.sin(ang) * 6.5 * (0.9 + a * 0.5)); _o.rotation.set(i, t, 0); _o.scale.setScalar(0.2 + s.r3 * 0.25); _o.updateMatrix(); splash.setMatrixAt(i, _o.matrix);
    });
    splash.instanceMatrix.needsUpdate = true;

    // piles in section + rig
    const showPiles = cut;
    pileLo.visible = pileHi.visible = showPiles;
    if (showPiles) setPiles(t);
    rig.visible = t >= T0(SN.piles) && t < T0(SN.million);
    if (rig.visible) {
      const k = clamp((t - T0(SN.piles) - 0.25) / 1.7), top = PT + (pileOff(Math.floor(pileX.length / 2), t) ?? (G + 13 - PT));
      const lift = k < 1 ? Math.sin(Math.PI * ((k * 5) % 1)) * 1.8 : 0.4 + 0.3 * Math.sin(t * 3);
      rig.userData.ham.position.set(0, top - G + 0.7 + lift, 0);
    }
    fieldRigs.forEach((g, i) => { g.visible = t >= T0(SN.million) && t < T0(SN.rise); if (g.visible) g.userData.ham.position.set(0, 2.2 + Math.abs(Math.sin(t * 4.2 + i)) * 2.4, 0); });
    headIM.visible = t >= T0(SN.million) && t < T0(SN.rise);
    if (headIM.visible) setHeads(t);

    // warehouses rise
    blocks.forEach(b => {
      if (!bt) { b.grp.visible = false; b.k = 0; return; }
      const dly = Math.hypot(b.cx - 10, b.cz - 10) / 170 * 2.4;
      const k = t >= T0(SN.faces) ? 1 : ease.back(clamp((t - T0(SN.rise) - 0.15 - dly) / 0.8));
      b.k = k; b.grp.visible = k > 0.01; b.grp.scale.y = Math.max(0.01, k);
    });
    bridges.visible = bt; traffic.visible = bt;
    if (bt) {
      vehicles.forEach(o => { const [x, z] = vPos(o, t); o.g.position.set(x, o.along === 'z' && CANALS.some(c => Math.abs(z - c) < CW + 1.5) ? BDT : G, z); o.g.rotation.y = o.along === 'x' ? (o.d > 0 ? 0 : Math.PI) : (o.d > 0 ? -Math.PI / 2 : Math.PI / 2); });
      peds.forEach(o => {
        const s = o.along === 'x' ? (((o.x0 + o.d * o.v * t) % 300) + 300) % 300 - 150 : ((((o.x0 + o.d * o.v * t) % 24) + 24) % 24) - 12;
        if (o.along === 'x') { o.p.position.set(s, G + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; }
        else { o.p.position.set(o.x, BDT + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, s); o.p.rotation.y = o.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
      });
    }
    // barges
    barges.forEach((b, i) => {
      const vis = (b.pre ? !bt : b.post ? bt : true) && !(cut && b.c === 0);
      b.g.visible = vis; if (!vis) return;
      b.g.position.set(bargeX(b, t), yw - 0.35 + 0.05 * Math.sin(t * 1.7 + i), b.c + bargeZ(b, t));
      b.g.rotation.set(0.012 * Math.sin(t * 1.3 + i), b.ry || 0, 0.015 * Math.sin(t * 1.1 + i * 2));
    });
    // hoists
    hoists.forEach(o => {
      const vis = bt && !cut; o.rope.visible = o.sack.visible = vis; if (!vis) return;
      const { pos, top } = hoistPos(o, t); o.sack.position.copy(pos); o.sack.rotation.y = Math.sin(t * 2 + o.ph) * 0.3;
      setRod(o.rope, pos.clone().add(V3(0, 0.4, 0)), top);
    });

    // crate tower game
    if (ind) {
      const up = towerUp(t);
      towerCrates.forEach(c => { c.m.visible = c.i < up; if (c.i === up - 1 && t < T0(SN.gag2)) { const k = clamp((t - T0(SN.gag1) - 0.3 - c.i * 0.32) / 0.25); c.m.position.y = 0.25 + c.i * 0.5 + (1 - ease.out(k)) * 0.6; } else c.m.position.y = 0.25 + c.i * 0.5; });
      const pk = pullK(t); pulled.position.x = 1.75 * pk;
      const tp = wn.tugs + 0.8, wob = t > tp ? Math.sin((t - tp) * 9) * Math.exp(-(t - tp) * 1.5) : 0;
      tower.rotation.z = 0.075 * wob; tower.rotation.x = 0.03 * Math.sin((t - tp) * 7) * (t > tp ? Math.exp(-(t - tp) * 1.5) : 0);
      pulled.rotation.z = -tower.rotation.z;
    }

    // ---- Gus ----
    let gOn = false;
    if (ind && t >= T0(SN.gag1)) {
      gOn = true; fold();
      const pk = pullK(t);
      const hop = t < T0(SN.gag2) ? Math.abs(Math.sin((t - T0(SN.gag1)) * Math.PI / 0.32)) * 0.35 * (towerUp(t) < 8 ? 1 : 0) : 0;
      gus.position.set(TW.x + 0.75 + 1.0 + 1.75 * pk, IY + hop, TW.z);
      gus.rotation.set(0, Math.PI, 0);
      if (hop > 0.05) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
      // head: look up at the tower while stacking, strain while pulling, turn to camera after
      const proud = t >= wn.holds;
      head.rotation.set(proud ? 0.1 * Math.sin(t * 5) : 0, proud ? 0.9 : 0, t < T0(SN.gag2) ? 0.35 + 0.08 * Math.sin(t * 4) : (pk > 0 && pk < 1 ? -0.05 + 0.05 * Math.sin(t * 25) : 0.05));
      gus.position.y += (pk > 0 && pk < 1) ? 0.03 * Math.abs(Math.sin(t * 14)) : 0;
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.set(GF.x, GF.top + 0.5 * Math.sin(landK * Math.PI), GF.z - 2.0 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(0.42, 0.08, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [-Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const sidesPath = cat([[14, 7.6, 35.5], [14, 20, 34.5], [14, 39, 25], [14, 40, 12], [16, 21, 2], [18, 7.2, -3]]);
  const sidesLook = cat([[12, G + 2.5, 27], [13, G + 8, 26], [14, G + 6, 18], [15, G + 4, 12], [18, G + 1.5, 9], [21, G + 1.2, 8]]);

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.8 : 1, hk = t < T0(1) ? 2.8 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.17 * Math.sin(t * 4.6)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: skim low down the canal between loaded barges
    .follow(T0(0), (t, u) => { const x = lerp(-224, -56, u * 0.85 + 0.15 * ease.smooth(u)), y = 0.6 + 1.5 + 0.2 * Math.sin(t * 2.6), z = 0.45 * Math.sin(t * 2.1); return { pos: [x, y, z], look: [x + 18, 1.5 + 0.6 * u, 2.2 * Math.sin(t * 1.7)] }; }, { fov: 66 })
    // S1 alongside the van through the customs gate
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), vx = vanX(t); return { pos: [lerp(-30, -5, k), G + 2.7, -19.4], look: [vx + 3.5, G + 1.7, -25.5] }; }, { fov: 64 })
    // S2-S3 brick boxes slam onto the mud bank, then sink
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-62, -2, k), lerp(12, 5.5, k), lerp(2.5, 4.5, k)], look: [lerp(-46, 14, k), lerp(8, 3, k), 19] }; }, { fov: 66 })
    // S4 cutaway: rig on top, then down the section along the piles
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5, 5, k), lerp(G + 8, -7, k), lerp(-1.5, 0.5, k)], look: [lerp(-0.5, 4, k), lerp(G + 5, -10, k), 9] }; }, { fov: 62, push: 0, drift: 0 })
    // S5 skim over the forest of pile heads
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-96, -16, k), G + 2.3, lerp(19.5, 17, k)], look: [lerp(-80, 2, k), G - 0.4, lerp(17, 16, k)] }; }, { fov: 64 })
    // S6 warehouses rise along the canal
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-34, 18, k), lerp(32, 24, k), lerp(-4.5, -3, k)], look: [lerp(-4, 30, k), G + 10, 22] }; }, { fov: 64 })
    // S7 high over the cross street: street on one side, canal on the other
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [51, lerp(40, 46, k), lerp(4, 14, k)], look: [lerp(30, 24, k), G + 8, 18] }; }, { fov: 64 })
    // S8 street side -> over the roof -> water side
    .follow(T0(8), (t, u) => { const k = 0.15 * u + 0.85 * ease.inOut(u); const P = sidesPath.getPoint(k), L = sidesLook.getPoint(k); return { pos: P.toArray(), look: L.toArray() }; }, { fov: 64, push: 0, drift: 0 })
    // S9 along the wall at water level: the tide rises, barges slide in
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), yw = YW(t); return { pos: [lerp(-60, -27, k), yw + 2.7, lerp(3.0, 4.2, k)], look: [lerp(-44, -10, k), yw + 2.8, 8.6] }; }, { fov: 64 })
    // S10 follow the hero sack up the gable
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), p = hoistPos(hoists[0], t).pos; return { pos: [HG[0].x + lerp(7, 4.5, k), lerp(5.5, p.y + 1.5, ease.inOut(u)), lerp(-2.5, -1.2, k)], look: [p.x + 0.5, p.y + 0.6, p.z] }; }, { fov: 58, push: 0, drift: 0 })
    // S11 inside: dolly down the aisle between sacks and carpet rolls
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-11.5, 2.5, k), IY + lerp(2.2, 1.7, k), lerp(-1.3, -0.4, k)], look: [lerp(-4, 9, k), IY + 1.2, lerp(-0.2, 1.2, k)] }; }, { fov: 66, push: 0, drift: 0 })
    // S12-S13 Gus's crate tower
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); const gx = gus.position.x; return { pos: [lerp(12.4, Math.min(12.9, gx + 0.4), k), IY + lerp(2.4, 1.55, k), lerp(5.6, 5.0, k)], look: [lerp(9.9, gx - 0.6, k), IY + lerp(1.9, 1.15, k), TW.z] }; }, { fov: 58, push: 0, drift: 0 })
    // S14-S15 twist: cutaway under the canal, warehouse on top, piles in the water
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-36, 12, k), lerp(G + 1.5, -5, k), -1.5], look: [lerp(-29, 19, k), lerp(-1.0, -6.5, k), 9] }; }, { fov: 66, push: 0, drift: 0 })
    // S16 high sweep over the whole district
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, -0.2, k), R = lerp(170, 140, k); return { pos: [Math.sin(a) * R, lerp(100, 80, k), -Math.cos(a) * R], look: [0, 6, 10] }; }, { fov: 60 })
    // S17 golden glide down the canal
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), x = lerp(-58, -6, k); return { pos: [x, lerp(8.5, 5.2, k), lerp(-1.5, 1.2, k)], look: [x + 36, 7.0, 0.5 * Math.sin(t * 0.9)] }; }, { fov: 62 })
    // S18 Gus on the bridge parapet, camera gliding toward and alongside him over the canal
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.top + 2.15;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.coffee, wn.wareh2, wn.sinks, wn.n12, wn.n35, wn.two7, wn.tide3, wn.winch, wn.wet, wn.rot, wn.n300, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.wareh2 - 0.05, type: 'thud' }, { t: wn.sinks, type: 'thud' });
  for (let h = 1; h <= 5; h++) sfx.push({ t: T0(SN.piles) + 0.25 + h * 0.34, type: 'thud' });
  sfx.push({ t: wn.n35, type: 'ding' }, { t: wn.high, type: 'ding' }, { t: wn.holds + 0.15, type: 'ding' }, { t: wn.heritage, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (indoor(t)) {
      if (p.x < IX0 + 0.5 || p.x > IX1 - 0.5 || p.z < IZ0 + 0.5 || p.z > IZ1 - 0.5 || p.y < IY + 0.4 || p.y > IY + ICH - 0.4) return 'room';
      if (Math.abs(p.z) > 3.6 && p.y < IY + 2.2 && p.x < 7) return 'sacks';
      if (Math.abs(p.x - TW.x) < 1.6 && Math.abs(p.z - TW.z) < 1.6 && p.y < IY + 4.5) return 'tower';
      if (gus.visible && p.distanceTo(gus.position) < 1.4) return 'gus';
      for (let x = -12; x <= 12; x += 4) for (const z of [-3, 3]) if (!(z > 0 && x >= 8) && Math.abs(p.x - x) < 0.5 && Math.abs(p.z - z) < 0.5) return 'post';
      if (Math.abs(p.z - 1.9) < 1.6 && p.x < 6 && p.y < IY + 1.3) return 'rugs';
      return null;
    }
    const cut = cutaway(t), yw = YW(t);
    for (const [z0, z1] of LANDS) if (p.z > z0 - 0.3 && p.z < z1 + 0.3 && p.y < G + 0.5) return 'ground';
    for (const c of CANALS) if (Math.abs(p.z - c) < CW) { if (cut && c === 0) { if (p.y < DEEP + 0.5) return 'floor'; } else if (p.y < yw + 0.6) return 'water'; }
    for (const b of blocks) if (b.grp.visible && p.x > b.x0 - 1 && p.x < b.x1 + 1 && p.z > b.z0 - 3 && p.z < b.z1 + 3 && p.y < G + (b.H + 6.5) * b.k + 0.5) {
      // allow the space in front of a facade but not inside the body/gables/beams
      if (p.z > b.z0 - 0.9 && p.z < b.z1 + 0.9) return 'warehouse';
      if (p.y > G + b.H - 0.5 && p.y < G + b.H + 2.4) return 'beam';
    }
    if (bridges.visible) for (const c of CANALS) for (const bx of BRX) if (Math.abs(p.x - bx) < 4.6 && Math.abs(p.z - c) < CW + 2 && p.y > G - 2.6 && p.y < BDT + 5.6) return 'bridge';
    for (const m of naive) if (m.visible && Math.abs(p.x - m.position.x) < 14 && p.z > 11 && p.z < 27 && p.y < m.position.y + 17) return 'naive';
    if (rig.visible && Math.abs(p.x) < 2 && p.z > 7.5 && p.z < 15 && p.y < G + 16) return 'rig';
    for (const g of fieldRigs) if (g.visible && Math.abs(p.x - g.position.x) < 2.5 && Math.abs(p.z - g.position.z) < 7 && p.y < G + 16) return 'rig';
    for (const b of barges) if (b.g.visible && Math.abs(p.x - b.g.position.x) < 4.6 && Math.abs(p.z - b.g.position.z) < 1.9 && p.y < b.g.position.y + 2.6) return 'barge';
    if (oldPort.visible && p.y < G + 2.4 && p.z < -9 && p.z > -40) return 'oldport';
    if (oldPort.visible && Math.abs(p.z + 10.6) < 7 && p.y < G + 9.5) for (let x = -150; x < 160; x += 38) if (Math.abs(p.x - x) < 1.2) return 'jib';
    if (traffic.visible) for (const o of vehicles) { const [x, z] = vPos(o, t); if (Math.abs(p.x - x) < 3.6 && Math.abs(p.z - z) < 2 && p.y < G + o.h + 0.6) return 'vehicle'; }
    for (const o of hoists) if (o.sack.visible && p.distanceTo(o.sack.position) < 1.4) return 'sack';
    if (gus.visible && p.distanceTo(gus.position) < 1.4) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`hamburg-speicherstadt: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`hamburg-speicherstadt: camera check done, ${nBlk} blocked samples`);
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
      console.error(`hamburg-speicherstadt: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

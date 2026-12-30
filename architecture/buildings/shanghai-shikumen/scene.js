// Shanghai shikumen ("stone gate") lane houses: fitting a courtyard house into a crowded port city.
// Hook down a packed street, a roomy country courtyard home, it swallows a city block, squeezed into a narrow
// two-storey slice, copied into terrace rows, the tianjing courtyard, the stone-framed black door, front doors on a noisy
// street, rows hop round to face each other across branch lanes, the main lane and its single arched gateway, lanes
// spreading across the city (and rising to three storeys), subdivided houses, the tingzijian above the kitchen,
// Gus types a page for the writer upstairs, lane life, the sea of lane roofs, golden reveal, Gus in the main lane.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, uvBox, instBoxes, withFollow, placeHud, headPivot, prismGeo, villager, sit } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const PI = Math.PI;
  const SN = { hook: 0, country: 1, pricey: 2, squeeze: 3, rows: 4, tianjing: 5, gate: 6, noise: 7, twist: 8, gateway: 9, spread: 10, split: 11, ting: 12, gag1: 13, gag2: 14, life: 15, finale: 16, reveal: 17, follow: 18 };
  const wn = {
    port: wAt(/^port/i, 0, 2.0), land0: wAt(/^land/i, 0, T1(0) - 0.6),
    roomy: wAt(/^roomy/i, 1, T0(1) + 1.6), yard: wAt(/^yard/i, 1, T1(1) - 0.5),
    pricey: wAt(/^pricey/i, 2, T0(2) + 1.6), swallow: wAt(/^swallow/i, 2, T1(2) - 1.4), block2: wAt(/^block/i, 2, T1(2) - 0.4),
    squeeze: wAt(/^squeeze/i, 3, T0(3) + 0.9), four: wAt(/^four/i, 3, T0(3) + 2.2), two3: wAt(/^two/i, 3, T1(3) - 1.2),
    copy: wAt(/^copy/i, 4, T0(4) + 0.3), row4: wAt(/^row/i, 4, T0(4) + 1.5), terrace: wAt(/^terrace/i, 4, T1(4) - 0.5),
    tianjing: wAt(/^t/i, 5, T0(5) + 1.5), sky: wAt(/^sky/i, 5, T1(5) - 0.4),
    black: wAt(/^black/i, 6, T0(6) + 1.0), stone6: wAt(/^stone/i, 6, T0(6) + 1.6), shiku: wAt(/^sh/i, 6, T1(6) - 1.6), gate6: wAt(/^gate/i, 6, T1(6) - 0.4),
    noise: wAt(/^noise/i, 7, T0(7) + 2.0), strangers: wAt(/^strang/i, 7, T1(7) - 1.4),
    turn: wAt(/^turn/i, 8, T0(8) + 1.1), branch8: wAt(/^branch/i, 8, T1(8) - 1.0),
    main9: wAt(/^main/i, 9, T0(9) + 1.2), gateway: wAt(/^gateway/i, 9, T0(9) + 2.6), shuts: wAt(/^shuts/i, 9, T1(9) - 1.3),
    sixties: wAt(/^18|^eight/i, 10, T0(10) + 0.4), three: wAt(/^three/i, 10, T1(10) - 1.2),
    split: wAt(/^split/i, 11, T0(11) + 0.6), rented: wAt(/^rent/i, 11, T0(11) + 2.0), corner: wAt(/^corner/i, 11, T1(11) - 0.5),
    tiny12: wAt(/^tiny/i, 12, T0(12) + 1.3), kitchen: wAt(/^kitchen/i, 12, T0(12) + 2.2), ting: wAt(/^ting/i, 12, T0(12) + 2.8), cheap: wAt(/^cheap/i, 12, T1(12) - 1.0),
    hops: wAt(/^hops/i, 13, T0(13) + 0.6), pecks: wAt(/^peck/i, 13, T0(13) + 2.0),
    reads: wAt(/^reads/i, 14, T0(14) + 0.5), nods: wAt(/^nods/i, 14, T0(14) + 1.0), first: wAt(/^first/i, 14, T1(14) - 0.9),
    laundry: wAt(/^laundry/i, 15, T0(15) + 2.5), cooking: wAt(/^cooking/i, 15, T1(15) - 1.2),
    n9000: wAt(/^9|^nine/i, 16, T0(16) + 3.0), half: wAt(/^half/i, 16, T1(16) - 0.8),
  };

  // ---------------- materials (low-contrast textures) ----------------
  const brickTex = canvasTex(256, 256, (g, w, h) => {
    const r = rnd(5); g.fillStyle = '#93918b'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 16, row++) {
      const red = row % 8 === 3 || row % 8 === 4;
      for (let x = (row % 2) * 16 - 16; x < w; x += 32) {
        const v = (r() - 0.5) * 10;
        g.fillStyle = red ? `rgb(${150 + v},${108 + v},${92 + v})` : `rgb(${146 + v},${144 + v},${138 + v})`; g.fillRect(x + 1, y + 1, 30, 14);
      }
    }
  });
  const mkMat = (tex, rx, ry, color = 0xffffff, rough = 0.92) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, color, roughness: rough }); };
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95 });
  const roofTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#5d5f63'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(30,32,36,0.35)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(150,150,155,0.15)'; g.fillRect(x + 8, 0, 3, h); } });
  const unitRoofMat = mkMat(roofTex, 2, 3);
  const rowRoofMat = mkMat(roofTex, 12, 3);
  const stoneMat = kit.mat(0xd6cfbf, { roughness: 0.8 });
  const doorMat = kit.mat(0x1d1d21, { roughness: 0.45 });
  const latTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7a5134'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(205,165,115,0.5)'; g.lineWidth = 3; for (let x = 8; x < w; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 8; y < h; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = '#5a3a24'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); });
  const latMat = new THREE.MeshStandardMaterial({ map: latTex, roughness: 0.8 });
  const bandMat = kit.mat(0x9a6a58);
  const darkMat = kit.mat(0x2a2c30);
  const paveTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(77); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 184 + r() * 12; g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(110,100,90,0.25)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });
  // generic row facade (4 m per unit): front wall with the stone gate and black door
  const gateTex = canvasTex(128, 134, (g, w, h) => {
    g.drawImage(brickTex.image, 0, 0, 128, 134);
    g.fillStyle = '#d6cfbf'; g.fillRect(34, 22, 60, 112); g.fillRect(40, 10, 48, 14);
    g.fillStyle = '#1d1d21'; g.fillRect(44, 46, 40, 88); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(63, 46, 2, 88);
  });
  const facadeTex = canvasTex(128, 224, (g, w, h) => {
    g.drawImage(brickTex.image, 0, 0, 128, 224);
    g.drawImage(latTex.image, 12, 140, 104, 82); g.drawImage(latTex.image, 18, 42, 92, 46);
    g.fillStyle = '#9a6a58'; g.fillRect(0, 106, 128, 8);
  });
  const shopTex = canvasTex(256, 224, (g, w, h) => {
    g.fillStyle = '#d4cab8'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) {
      const x = k * 64;
      g.fillStyle = '#3a3634'; g.fillRect(x + 6, 132, 52, 92);
      g.fillStyle = ['#a8564a', '#4f7a8f', '#b98d3e', '#5f8a62'][k]; g.fillRect(x + 2, 116, 60, 16);
      g.fillStyle = '#6d5a48'; g.fillRect(x + 10, 92, 44, 16);
      g.fillStyle = '#56606a'; g.fillRect(x + 14, 26, 14, 44); g.fillRect(x + 36, 26, 14, 44);
    }
    g.fillStyle = '#b5ab9a'; g.fillRect(0, 0, w, 8);
  });
  const rowMainMats = [brickMat, brickMat, brickMat, brickMat, mkMat(facadeTex, 6, 1), brickMat];
  const rowFrontMats = [brickMat, brickMat, brickMat, brickMat, mkMat(gateTex, 6, 1), brickMat];
  const shopMatS = [kit.mat(0xd4cab8), kit.mat(0xd4cab8), kit.mat(0xb5ab9a), kit.mat(0xb5ab9a), kit.mat(0xd4cab8), mkMat(shopTex, 54 / 8, 1)];
  const shopMatN = [kit.mat(0xd4cab8), kit.mat(0xd4cab8), kit.mat(0xb5ab9a), kit.mat(0xb5ab9a), mkMat(shopTex, 54 / 8, 1), kit.mat(0xd4cab8)];
  const PRISM = prismGeo();

  // ---------------- ground, river, far shore ----------------
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), kit.mat(0x93b872)); grass.rotation.x = -PI / 2; grass.position.y = -0.7; grass.receiveShadow = true; scene.add(grass);
  const RX = 350;                                                     // river bank (x)
  { const t = paveTex.clone(); t.needsUpdate = true; t.repeat.set(240, 300); const m = new THREE.Mesh(new THREE.PlaneGeometry(RX + 700, 1200), new THREE.MeshStandardMaterial({ map: t, color: 0xd8d2c6, roughness: 0.96 })); m.rotation.x = -PI / 2; m.position.set((RX - 700) / 2, 0, 0); m.receiveShadow = true; scene.add(m); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 4000), kit.mat(0x6f9fb2, { roughness: 0.35, metalness: 0.1 })); water.rotation.x = -PI / 2; water.position.set(RX + 300, -0.6, 0); scene.add(water);
  kit.box(scene, [3, 1.2, 4000], 0x8d8a82, [RX + 1.5, -0.6, 0]);
  const ships = [];
  for (let n = 0; n < 8; n++) {
    const b = new THREE.Group(); scene.add(b); const L = n % 3 === 0 ? 60 : 32;
    kit.box(b, [10, 4, L], [0x3a4652, 0x6a5444, 0x2f3d4a][n % 3], [0, -1.5, 0]);
    kit.box(b, [8, 5, L * 0.22], 0xe9e4d8, [0, 2.5, -L * 0.3]);
    kit.box(b, [1.4, 7, 1.4], 0x2f2f33, [0, 7, -L * 0.3]);
    if (n % 3) for (let k = 0; k < 3; k++) kit.box(b, [7, 2.4, 6], [0xa8564a, 0x4f7a8f, 0xb98d3e][(n + k) % 3], [0, 2.5, L * 0.05 + k * 6.5]);
    ships.push({ b, L, x: RX + 40 + (n % 4) * 55, z0: -900 + n * 260, v: (n % 2 ? 1 : -1) * (3 + n * 0.4) });
  }
  // far skyline across the river (plain low-contrast blocks)
  { const r = rng(9), list = []; for (let z = -1200; z < 1200; z += 40) for (let k = 0; k < 2; k++) { const h = 12 + r() * 30; list.push({ p: [RX + 640 + k * 60 + r() * 20, h / 2, z + r() * 10], s: [26, h, 26], c: [0xc8c4bc, 0xbfc3c6, 0xd0c8ba][(r() * 3) | 0] }); } instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), list); kit.box(scene, [300, 0.5, 4000], 0xb9b4a6, [RX + 700, -0.3, 0]); }

  // ---------------- city grid ----------------
  const PX = 66, PZ = 90;                         // block pitch (54 x 78 blocks, 12 m streets)
  const blocks = [];
  for (let i = -8; i <= 4; i++) for (let j = -5; j <= 5; j++) {
    if (i === 0 && j === 0) continue;
    const bx = i * PX, bz = j * PZ; if (bx + 27 > RX - 8) continue;
    const d = Math.hypot(i, j);
    blocks.push({ i, j, bx, bz, d, ts: 0, three: (i * 7 + j * 13 + 40) % 5 < 2 && d > 1.2 });
  }
  const maxD = Math.max(...blocks.map(b => b.d));
  // shops on both street edges of each generic block (always there)
  const shopGeo = uvBox(54, 7, 7, 54, 7);
  instBoxes(scene, shopMatS, blocks.map(b => ({ p: [b.bx, 3.5, b.bz + 7.5], s: [1, 1, 1] })), true, shopGeo);
  instBoxes(scene, shopMatN, blocks.map(b => ({ p: [b.bx, 3.5, b.bz + 74.5], s: [1, 1, 1] })), true, shopGeo);
  instBoxes(scene, kit.mat(0x8a8276), blocks.map(b => ({ p: [b.bx, 7.25, b.bz + 7.5], s: [54.4, 0.5, 7.4] })).concat(blocks.map(b => ({ p: [b.bx, 7.25, b.bz + 74.5], s: [54.4, 0.5, 7.4] }))));
  // block perimeter walls (sides)
  instBoxes(scene, brickMat, blocks.flatMap(b => [{ p: [b.bx - 26.75, 2, b.bz + 41], s: [0.5, 4, 60] }, { p: [b.bx + 26.75, 2, b.bz + 41], s: [0.5, 4, 60] }]));
  // old low town inside blocks (before the lanes spread) and lane rows (after)
  const oldList = [];
  { const r = rng(31); blocks.forEach((b, bi) => { for (let gx = 0; gx < 5; gx++) for (let gz = 0; gz < 5; gz++) { if (r() < 0.15) continue; const w = 6 + r() * 4, dd = 6 + r() * 4, h = 3 + r() * 3.5; oldList.push({ bi, x: b.bx - 21 + gx * 10.5 + r() * 2, z: b.bz + 17 + gz * 10.5 + r() * 2, w, d: dd, h, c: [0xc9a98a, 0xb99c7a, 0xd4c0a0, 0xae9078][(r() * 4) | 0], ry: (r() - 0.5) * 1.2 }); } }); }
  const oldBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.95 }), oldList.length);
  const oldRoof = new THREE.InstancedMesh(PRISM, kit.mat(0x8a6a52), oldList.length);
  { const c = new THREE.Color(); oldList.forEach((o, i) => oldBody.setColorAt(i, c.set(o.c))); oldBody.instanceColor.needsUpdate = true; }
  [oldBody, oldRoof].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const rowList = [];
  blocks.forEach((b, bi) => { for (const s of [1, -1]) for (const [cz, ry] of [[19.25, 0], [37.35, PI], [53.45, 0], [65.9, PI]]) rowList.push({ bi, x: b.bx + s * 14.5, z: b.bz + cz, ry, short: cz === 65.9 }); });
  const rowGeo = { main: uvBox(24, 7, 8, 4, 7), back: uvBox(24, 6, 3.25, 2, 2), front: uvBox(24, 4.2, 0.3, 4, 4.2) };
  const rowMain = new THREE.InstancedMesh(rowGeo.main, rowMainMats, rowList.length);
  const rowBack = new THREE.InstancedMesh(rowGeo.back, brickMat, rowList.length);
  const rowFront = new THREE.InstancedMesh(rowGeo.front, rowFrontMats, rowList.length);
  const rowRoof = new THREE.InstancedMesh(PRISM, rowRoofMat, rowList.length);
  [rowMain, rowBack, rowFront, rowRoof].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const _o = new THREE.Object3D(), _m = new THREE.Matrix4(), _p = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const blockK = (b, t) => prog(t, T0(SN.spread) + 0.3 + (b.d / maxD) * 3.0, 0.7, ease.out);
  const block3 = (b, t) => b.three ? prog(t, wn.three - 0.25 + (b.d / maxD) * 0.5, 0.6, ease.back) : 0;
  let lastCityKey = '';
  function setCity(t) {
    const key = t < T0(SN.spread) ? 'pre' : t > T0(SN.spread) + 5.5 ? 'post' : 'k' + t.toFixed(3);
    if (key === lastCityKey) return; lastCityKey = key;
    const tt = key === 'pre' ? 0 : key === 'post' ? 1e9 : t;
    oldList.forEach((o, i) => {
      const k = 1 - blockK(blocks[o.bi], tt);
      if (k < 0.01) { oldBody.setMatrixAt(i, ZERO); oldRoof.setMatrixAt(i, ZERO); return; }
      _o.position.set(o.x, 0, o.z); _o.rotation.set(0, o.ry, 0); _o.scale.set(o.w, o.h * k, o.d); _o.updateMatrix(); oldBody.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x, o.h * k, o.z); _o.scale.set(o.w + 0.6, 1.8 * k, o.d + 0.8); _o.updateMatrix(); oldRoof.setMatrixAt(i, _o.matrix);
    });
    rowList.forEach((o, i) => {
      const b = blocks[o.bi], k = blockK(b, tt), k3 = block3(b, tt);
      if (k < 0.01) { [rowMain, rowBack, rowFront, rowRoof].forEach(m => m.setMatrixAt(i, ZERO)); return; }
      const H = 7 + 3.5 * k3;
      const base = new THREE.Matrix4().compose(V3(o.x, 0, o.z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), o.ry), V3(1, k, o.short ? 0.72 : 1));
      const put = (m, x, y, z, sx = 1, sy = 1, sz = 1) => { _p.compose(V3(x, y, z), new THREE.Quaternion(), V3(sx, sy, sz)); _m.multiplyMatrices(base, _p); m.setMatrixAt(i, _m); };
      put(rowMain, 0, H / 2, 0, 1, H / 7, 1); put(rowBack, 0, 3, -5.625); put(rowFront, 0, 2.1, 7.1); put(rowRoof, 0, H, 0, 24.02, 2.3, 9.6);
    });
    [oldBody, oldRoof, rowMain, rowBack, rowFront, rowRoof].forEach(m => (m.instanceMatrix.needsUpdate = true));
  }
  setCity(0);
  // a few taller buildings at the edges of town
  { const r = rng(12), list = []; for (let n = 0; n < 22; n++) { const x = -560 + r() * 880, z = (r() < 0.5 ? -1 : 1) * (380 + r() * 120); const h = 22 + r() * 30; list.push({ p: [x, h / 2, z], s: [24, h, 22], c: [0xd2c9b8, 0xc2c2bc, 0xbfb5a2][n % 3] }); } instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), list); }

  // asphalt on the streets, hanging shop signs over the pavements
  { const am = new THREE.MeshStandardMaterial({ color: 0x9c9890, roughness: 0.95 }), list = [];
    for (let j = -6; j <= 5; j++) list.push({ p: [-210, 0.04, j * PZ - 4], s: [1120, 0.02, 9] });
    for (let i = -9; i <= 4; i++) list.push({ p: [i * PX + 33, 0.045, 0], s: [9, 0.02, 1100] });
    instBoxes(scene, am, list, false);
    const dash = []; for (let j = -6; j <= 5; j++) for (let x = -760; x < 340; x += 7) dash.push({ p: [x, 0.07, j * PZ - 4], s: [3, 0.02, 0.22] });
    instBoxes(scene, kit.mat(0xe6e0d2), dash, false);
    const sg = [], r = rng(57);
    blocks.forEach(b => { for (let x = -24; x <= 24; x += 6) { if (r() < 0.25) continue; const c = [0xa8564a, 0x4f7a8f, 0xd9c9a0, 0x5f8a62, 0x8a5a6a][(r() * 5) | 0]; sg.push({ p: [b.bx + x, 4.6, b.bz + 3.35], s: [0.12, 2.2, 1.1], c }); sg.push({ p: [b.bx + x + 3, 4.6, b.bz + 78.65], s: [0.12, 2.2, 1.1], c: [0xa8564a, 0x4f7a8f, 0xd9c9a0, 0x5f8a62, 0x8a5a6a][(r() * 5) | 0] }); } });
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.8 }), sg); }
  // overhead wires across the hook street
  for (let x = -300; x < -45; x += 9) kit.rod(scene, [x, 6.6, -11.6], [x + 1.5, 6.9, 3.6], 0.035, 0x2f2f33);
  // ---------------- the hero block ----------------
  const plotMat = new THREE.MeshStandardMaterial({ color: 0xb59e7c, roughness: 1 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(53, 67), plotMat); m.rotation.x = -PI / 2; m.position.set(0, 0.02, 45.5); m.receiveShadow = true; scene.add(m); }
  const lanePave = paveTex.clone(); lanePave.needsUpdate = true; lanePave.repeat.set(20, 26);
  const plotPave = new THREE.MeshStandardMaterial({ map: lanePave, color: 0xe2dccf, roughness: 0.95, transparent: true, opacity: 0 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(53, 67), plotPave); m.rotation.x = -PI / 2; m.position.set(0, 0.03, 45.5); m.receiveShadow = true; scene.add(m); }
  kit.box(scene, [0.5, 4, 67], null, [26.75, 0, 45.5], { material: brickMat }); kit.box(scene, [0.5, 4, 67], null, [-26.75, 0, 45.5], { material: brickMat });
  kit.box(scene, [54, 4, 0.5], null, [0, 0, 79.25], { material: brickMat });
  // lane highlight strips (S8-S9)
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0, depthWrite: false });
  const glowMain = new THREE.MeshBasicMaterial({ color: 0xff9a5c, transparent: true, opacity: 0, depthWrite: false });
  for (const zc of [28.3, 62.5]) for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 3.0), glowMat); m.rotation.x = -PI / 2; m.position.set(s * 14.5, 0.08, zc); scene.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 76), glowMain); m.rotation.x = -PI / 2; m.position.set(0, 0.09, 41); scene.add(m); }

  // unit parts (local: front faces +z, width x -2..2, depth z -7.25..7.25)
  const P = [];
  const part = (name, mat, [w, h, d], [x, y, z], tw = 2, th = 2, opt = {}) => P.push({ name, mat, geo: opt.geo || uvBox(w, h, d, tw, th), p: [x, y, z], s: opt.s || [1, 1, 1], gate: !!opt.gate, door: opt.door || 0 });
  part('pierL', brickMat, [1.2, 4.2, 0.3], [-1.4, 2.1, 7.1]); part('pierR', brickMat, [1.2, 4.2, 0.3], [1.4, 2.1, 7.1]);
  part('lintelBand', brickMat, [1.6, 1.4, 0.3], [0, 3.5, 7.1]);
  part('wallW', brickMat, [0.15, 4.2, 3.25], [-1.925, 2.1, 5.625]); part('wallE', brickMat, [0.15, 4.2, 3.25], [1.925, 2.1, 5.625]);
  part('main', brickMat, [4, 7, 8], [0, 3.5, 0]);
  part('back', brickMat, [4, 6, 3.25], [0, 3, -5.625]);
  part('parapet', brickMat, [4, 0.7, 0.15], [0, 6.35, -7.175]);
  part('jambL', stoneMat, [0.3, 3.0, 0.42], [-0.95, 1.5, 7.15], 2, 2, { gate: true }); part('jambR', stoneMat, [0.3, 3.0, 0.42], [0.95, 1.5, 7.15], 2, 2, { gate: true });
  part('lintel', stoneMat, [2.4, 0.42, 0.46], [0, 3.21, 7.15], 2, 2, { gate: true });
  part('pedi', stoneMat, [1.8, 0.6, 0.4], [0, 3.72, 7.15], 2, 2, { gate: true });
  part('cornice', stoneMat, [2.1, 0.14, 0.5], [0, 4.09, 7.15], 2, 2, { gate: true });
  part('floorTJ', stoneMat, [3.7, 0.05, 2.95], [0, 0.03, 5.6]);
  part('leafL', doorMat, [0.79, 2.75, 0.08], [-0.4, 1.375, 7.05], 2, 2, { door: -1 }); part('leafR', doorMat, [0.79, 2.75, 0.08], [0.4, 1.375, 7.05], 2, 2, { door: 1 });
  part('panelG', latMat, [3.4, 2.6, 0.06], [0, 1.4, 4.03], 3.4, 2.6); part('panelU', latMat, [3.0, 1.5, 0.06], [0, 5.0, 4.03], 3.0, 1.5);
  part('band', bandMat, [4.04, 0.22, 0.1], [0, 3.5, 4.05]);
  part('roof', unitRoofMat, [1, 1, 1], [0, 7, 0], 1, 1, { geo: PRISM, s: [4.02, 2.3, 9.6] });
  part('backWin', darkMat, [1.0, 0.9, 0.06], [0, 4.6, -7.28]); part('backDoor', darkMat, [0.9, 2.1, 0.06], [0.9, 1.05, -7.28]);

  // rows of the hero block: side s (1 east, -1 west), pair p, type A (flips) / B
  const ROWS = [];
  for (const s of [1, -1]) for (const p of [0, 1]) for (const ty of ['A', 'B']) ROWS.push({ s, p, ty, cx: s * 14.5, cz: (ty === 'A' ? 19.25 : 37.35) + 34.2 * p });
  ROWS.filter(r => r.ty === 'A').forEach((r, j) => (r.j = j));
  const units = [];
  ROWS.forEach((r, ri) => { for (let i = 0; i < 6; i++) units.push({ r, i, dx: r.s * (4.5 + 4 * i) - r.cx, hero: r.s === 1 && r.p === 0 && r.ty === 'B' && i === 0 }); });
  const HERO = V3(4.5, 0, 37.35);
  // pop order: the hero row first (from the hero outward), then the other rows
  units.filter(u => !u.hero).map(u => ({ u, key: (u.r === units.find(v => v.hero).r ? 0 : 100) + Math.hypot(u.r.s * (4.5 + 4 * u.i) - HERO.x, u.r.cz - HERO.z) })).sort((a, b) => a.key - b.key).forEach((o, n) => (o.u.pop = n));
  const nPop = units.length - 1;
  const popT = u => wn.copy - 0.1 + Math.pow(u.pop / nPop, 0.8) * 2.4;
  const flipK = r => t => r.ty === 'A' ? prog(t, wn.turn - 0.35 + r.j * 0.22, 1.25, ease.inOut) : 0;
  const rowState = (r, t) => { const k = flipK(r)(t); return { ry: PI + PI * k, lift: 12 * Math.sin(PI * k), k }; };
  const genUnits = units.filter(u => !u.hero);
  const IM = P.map(pt => { const m = new THREE.InstancedMesh(pt.geo, pt.mat, genUnits.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), YAX = V3(0, 1, 0);
  function unitMatrix(u, t, out) {
    const st = rowState(u.r, t), k = t < popT(u) ? 0 : prog(t, popT(u), 0.45, ease.back);
    if (k < 0.01) return false;
    const off = V3(u.dx, 0, 0).applyAxisAngle(YAX, st.ry - PI);
    _q.setFromAxisAngle(YAX, st.ry);
    out.compose(V3(u.r.cx + off.x, st.lift, u.r.cz + off.z), _q, V3(1, Math.max(0.01, k), 1));
    return true;
  }
  let lastUnitKey = '';
  const _um = new THREE.Matrix4();
  function setUnits(t) {
    const inFlip = t >= wn.turn - 0.4 && t < wn.turn + 2.2, inPop = t >= wn.copy - 0.2 && t < wn.copy + 3.0;
    const key = t < wn.copy - 0.2 ? 'a' : inPop ? 'p' + t.toFixed(3) : t < wn.turn - 0.4 ? 'b' : inFlip ? 'f' + t.toFixed(3) : 'c';
    if (key === lastUnitKey) return; lastUnitKey = key;
    genUnits.forEach((u, n) => {
      const ok = unitMatrix(u, t, _um);
      P.forEach((pt, pi) => {
        if (!ok) { IM[pi].setMatrixAt(n, ZERO); return; }
        _p.compose(V3(...pt.p), _q2.identity(), V3(...pt.s)); _m.multiplyMatrices(_um, _p); IM[pi].setMatrixAt(n, _m);
      });
    });
    IM.forEach(m => (m.instanceMatrix.needsUpdate = true));
  }
  // camera no-go test against the hero block units (local boxes)
  const unitBoxes = [[-2, 0, -4.8, 2, 9.6, 4.8], [-2, 0, -7.3, 2, 6.8, -4], [-2, 0, 6.85, 2, 4.4, 7.4], [-2, 0, 4, -1.8, 4.3, 7.4], [1.8, 0, 4, 2, 4.3, 7.4]];
  const _inv = new THREE.Matrix4(), _lp = new THREE.Vector3();
  function hitUnits(p, t, m = 0.3) {
    for (const u of units) {
      if (u.hero) { if (t < heroPopT) continue; _um.compose(HERO, _q.setFromAxisAngle(YAX, PI), V3(1, 1, 1)); }
      else if (!unitMatrix(u, t, _um)) continue;
      _lp.copy(p).applyMatrix4(_inv.copy(_um).invert());
      for (const b of unitBoxes) {
        if (u.hero && heroCut(t) && b === unitBoxes[0] && _lp.x > 1.7 && _lp.y < 7) continue;
        if (u.hero && heroCut(t) && b === unitBoxes[1] && _lp.x > 1.7) continue;
        if (_lp.x > b[0] - m && _lp.x < b[3] + m && _lp.y > b[1] - m && _lp.y < b[4] + m && _lp.z > b[2] - m && _lp.z < b[5] + m) return true;
      }
    }
    return false;
  }

  // ---------------- the hero unit (individual meshes, hollow, with a cutaway side) ----------------
  const hero = new THREE.Group(); hero.position.copy(HERO); hero.rotation.y = PI; scene.add(hero);
  const heroParts = {};
  P.forEach(pt => {
    if (pt.name === 'main' || pt.name === 'back') return;
    const m = new THREE.Mesh(pt.geo, pt.mat); m.position.set(...pt.p); m.scale.set(...pt.s); m.castShadow = m.receiveShadow = true; hero.add(m); heroParts[pt.name] = m;
  });
  const hb = (dims, pos, mat = brickMat, tw = 2, th = 2) => { const m = new THREE.Mesh(uvBox(...dims, tw, th), mat); m.position.set(...pos); m.castShadow = m.receiveShadow = true; hero.add(m); return m; };
  const cut = [hb([0.15, 7, 8], [1.925, 3.5, 0]), hb([0.15, 6, 3.25], [1.925, 3, -5.625])];   // local +x = the main-lane side
  hb([0.15, 7, 8], [-1.925, 3.5, 0]); hb([4, 7, 0.15], [0, 3.5, 3.925]); hb([4, 7, 0.15], [0, 3.5, -3.925]);
  const plaster = new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ebe2cf'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(150,115,80,0.22)'; g.fillRect(x, 0, 3, h); } for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) { g.fillStyle = 'rgba(160,90,70,0.3)'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } }) });
  const floorWood = new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(128, 128, (g, w, h) => { const r = rnd(19); for (let y = 0; y < h; y += 16) { const v = (r() - 0.5) * 30; g.fillStyle = `rgb(${160 + v},${122 + v},${82 + v})`; g.fillRect(0, y, w, 16); g.fillStyle = 'rgba(60,40,20,0.4)'; g.fillRect(0, y, w, 2); g.fillRect((r() * w) | 0, y, 2, 16); } }) });
  hb([3.7, 0.15, 7.7], [0, 3.5, 0], floorWood); hb([3.7, 0.12, 7.7], [0, 6.94, 0], plaster);
  hb([0.15, 6, 3.25], [-1.925, 3, -5.625]); hb([4, 6, 0.15], [0, 3, -7.175]); hb([3.7, 0.15, 3.1], [0, 3.3, -5.6], floorWood); hb([4, 0.15, 3.25], [0, 5.95, -5.625], plaster);
  hb([3.7, 0.04, 7.7], [0, 0.02, 0], floorWood); hb([3.7, 0.04, 3.1], [0, 0.02, -5.6], kit.mat(0x8f8a80));
  // inner plaster linings so the cutaway reads as rooms
  hb([0.05, 6.8, 7.7], [-1.83, 3.5, 0], plaster); hb([3.7, 6.8, 0.05], [0, 3.5, -3.83], plaster); hb([3.7, 6.8, 0.05], [0, 3.5, 3.83], plaster);
  hb([0.05, 5.8, 3.0], [-1.83, 3, -5.6], plaster); hb([3.7, 5.8, 0.05], [0, 3, -7.08], plaster);
  const heroPopT = wn.squeeze + 1.45;
  const heroCut = t => t >= T0(SN.split) - 0.02 && t < T0(SN.life);
  const lamp = new THREE.PointLight(0xffe2b0, 0, 14, 1.6); lamp.position.set(0.5, 5.2, -2); hero.add(lamp);
  // subdivision partitions and families (S11)
  const partMat = kit.mat(0xcbb48e);
  const parts = [hb([3.7, 3.3, 0.08], [0, 1.65, 0.2], partMat), hb([3.7, 3.3, 0.08], [0, 5.2, -0.6], partMat), hb([0.08, 3.3, 3.6], [-0.2, 5.2, 1.9], partMat)];
  const famCols = [[0x3e5a7a, 0x8a5a6a], [0x5f8a62, 0xb98d3e], [0xa8564a, 0x4f7a8f], [0x6d5a48, 0xc9a06a], [0x7a6a9a, 0x3a6a6a]];
  const famSpots = [[[0.3, 0, 2.2], [-0.8, 0, 1.6]], [[0.6, 0, -2.0], [-0.6, 0, -1.4]], [[0.7, 3.57, 2.6], [-1.0, 3.57, 2.9]], [[0.8, 3.57, 0.9], [-1.1, 3.57, 0.6]], [[0.4, 3.57, -2.4], [-0.9, 3.57, -1.8]]];
  const fams = [];
  famSpots.forEach((sp, f) => sp.forEach((q, k) => { const v = villager(kit, hero, q, famCols[f][k], f * 3 + k, { scale: k === 1 && f % 2 ? 0.72 : 0.95 }); v.rotation.y = (f + k) % 2 ? -PI / 2 + 0.6 : PI / 2 - 0.5; fams.push({ v, f }); }));
  const beds = [[1.2, 0.5, 2.0, 0.9, 3.57, 2.6], [1.2, 0.5, 2.0, -0.9, 0, -2.5], [1.0, 0.75, 0.8, -1.0, 0, 2.6]].map(([w, h, d, x, y, z]) => hb([w, h, d], [x, y + h / 2, z], kit.mat(0xd9cdb6)));
  // kitchen (below) and the tingzijian (above)
  const stove = hb([1.3, 0.85, 0.7], [-0.9, 0.425, -6.7], kit.mat(0xa8826a));
  const wok = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 6, 0, PI * 2, PI / 2, PI / 2), kit.mat(0x2a2a2e)); wok.position.set(-0.9, 1.15, -6.7); hero.add(wok);
  const cook = villager(kit, hero, [-0.9, 0, -5.9], 0x5f8a62, 4); cook.rotation.y = PI / 2;
  const steamM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }), 16); steamM.frustumCulled = false; hero.add(steamM);
  const deskM = kit.mat(0x8a5f3c);
  hb([1.5, 0.06, 0.62], [-0.2, 4.11, -6.72], deskM); for (const x of [-0.9, 0.5]) hb([0.06, 0.74, 0.55], [x, 3.75, -6.72], deskM);
  hb([0.5, 0.06, 0.5], [0.15, 3.82, -5.75], deskM); hb([0.5, 0.6, 0.06], [0.15, 4.1, -5.52], deskM);  // chair
  hb([0.7, 0.35, 1.9], [1.0, 3.55, -4.9], kit.mat(0xd9cdb6));                                        // narrow bed
  const tw = new THREE.Group(); tw.position.set(0.15, 4.14, -6.75); hero.add(tw);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.34), kit.mat(0x2d3036, { roughness: 0.4 })); b.position.y = 0.065; tw.add(b);
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.52, 10), kit.mat(0x1d1d21)); rl.rotation.z = PI / 2; rl.position.set(0, 0.17, -0.1); tw.add(rl);
    for (let k = 0; k < 3; k++) for (let n = 0; n < 6; n++) { const key = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.04), kit.mat(0xe8e2d0)); key.position.set(-0.14 + n * 0.056, 0.14 + k * 0.012, 0.11 - k * 0.055); tw.add(key); } }
  const pageMat = kit.mat(0xfbf8ef);
  const page = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.01).translate(0, 0.5, 0), pageMat); page.position.set(0.15, 4.31, -6.86); page.rotation.x = -0.25; hero.add(page);
  const textLines = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#555'; for (let y = 6; y < h; y += 9) g.fillRect(4, y, 40 + ((y * 7) % 16), 3); }) })); page.add(textLines); textLines.position.z = 0.006;
  const pile = hb([0.32, 0.12, 0.42], [-0.78, 4.2, -6.78], pageMat);
  const writer = villager(kit, hero, [0.15, 3.375, -5.95], 0x6a6a72, 7, { hair: 0x222018 }); writer.rotation.y = PI / 2;

  // ---------------- hero street front: shops + the arched gateway (rise in S9) ----------------
  const front = new THREE.Group(); scene.add(front);
  for (const s of [1, -1]) { const g = uvBox(24.5, 7, 7, 8, 7); const m = new THREE.Mesh(g, [kit.mat(0xd4cab8), kit.mat(0xd4cab8), kit.mat(0xb5ab9a), kit.mat(0xb5ab9a), kit.mat(0xd4cab8), mkMat(shopTex, 24.5 / 8, 1)]); m.position.set(s * 14.75, 3.5, 7.5); m.castShadow = m.receiveShadow = true; front.add(m); kit.box(front, [24.8, 0.5, 7.4], 0x8a8276, [s * 14.75, 7, 7.5]); }
  { const sh = new THREE.Shape(); sh.moveTo(-2.5, 0); sh.lineTo(2.5, 0); sh.lineTo(2.5, 7.5); sh.lineTo(-2.5, 7.5); sh.lineTo(-2.5, 0);
    const hole = new THREE.Path(); hole.moveTo(-1.8, 0); hole.lineTo(1.8, 0); hole.lineTo(1.8, 3.2); hole.absarc(0, 3.2, 1.8, 0, PI, false); hole.lineTo(-1.8, 0); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -7);
    const m = new THREE.Mesh(g, kit.mat(0xc9bfae)); m.position.set(0, 0, 11); m.castShadow = m.receiveShadow = true; front.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.18, 8, 24, PI), stoneMat); ring.position.set(0, 3.2, 3.95); front.add(ring);
    for (const s of [1, -1]) kit.box(front, [0.36, 3.2, 0.3], null, [s * 1.95, 0, 3.95], { material: stoneMat });
    kit.box(front, [2.4, 0.9, 0.12], null, [0, 5.6, 3.93], { material: stoneMat });
    kit.box(front, [5.4, 0.5, 7.4], 0x8a8276, [0, 7.5, 7.5]); }
  const frontK = t => prog(t, wn.gateway - 0.5, 0.7, ease.back);

  // ---------------- country courtyard house (S1) and its city copy (S2-S3) ----------------
  function courtyardHouse() {
    const g = new THREE.Group();
    const wallM = kit.mat(0xd9d0bc), woodM = kit.mat(0x8a5f3c);
    const hall = (w, d, x, z, ry) => {
      const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry; g.add(h);
      kit.box(h, [w, 4, d], null, [0, 0, 0], { material: wallM });
      kit.box(h, [w - 1.5, 2.6, 0.1], null, [0, 0.4, d / 2 + 0.03], { material: latMat });
      const r = new THREE.Mesh(PRISM, unitRoofMat); r.scale.set(w + 1.2, 2.6, d + 2); r.position.y = 4; r.castShadow = true; h.add(r);
      for (let k = -w / 2 + 1.5; k <= w / 2 - 1.4; k += 3) kit.box(h, [0.3, 4, 0.3], null, [k, 0, d / 2 + 0.8], { material: woodM });
    };
    hall(34, 8, 0, -13, PI); hall(34, 8, 0, 13, 0);
    hall(18, 7, -13.5, 0, -PI / 2); hall(18, 7, 13.5, 0, PI / 2);
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(20, 18), kit.mat(0xcfc3a8)); yard.rotation.x = -PI / 2; yard.position.y = 0.05; g.add(yard);
    kit.tree(g, [-4, 0, 2], 1.6); kit.tree(g, [5, 0, -3], 1.3);
    kit.box(g, [1.6, 0.8, 1.6], 0x9a9690, [0, 0, 4]);
    return g;
  }
  const CC = V3(-1700, 0, 300);
  const country = courtyardHouse(); country.position.copy(CC); scene.add(country);
  { const r = rng(4), list = []; for (let k = -10; k <= 10; k++) for (let n = -6; n <= 6; n++) { if (Math.abs(k) < 3 && Math.abs(n) < 3) continue; list.push({ p: [CC.x + k * 14, 0.15, CC.z + n * 16], s: [13, 0.3, 15], c: [0x8fbf62, 0xb9c46a, 0x7fae58, 0xc9b26a][(r() * 4) | 0] }); } instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), list, false);
    for (let n = 0; n < 26; n++) kit.tree(scene, [CC.x - 90 + r() * 180, 0, CC.z - 110 + r() * 60], 1.4 + r());
    const hm = new THREE.MeshStandardMaterial({ color: 0x7f9a72, roughness: 1, flatShading: true });
    for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hm); m.scale.set(120 + r() * 80, 40 + r() * 40, 80); m.position.set(CC.x - 400 + n * 100, -8, CC.z - 260 - r() * 60); scene.add(m); } }
  const farmer = villager(kit, scene, [CC.x + 4, 0, CC.z + 24], 0x4f6a8a, 2);
  const chicks = []; for (let n = 0; n < 5; n++) { const c = new THREE.Group(); kit.box(c, [0.45, 0.35, 0.3], 0xf4efe4, [0, 0.15, 0]); kit.box(c, [0.12, 0.12, 0.1], 0xd8463a, [0.22, 0.52, 0]); c.position.set(CC.x - 3 + n * 1.3, 0, CC.z + 4 + (n % 2)); scene.add(c); chicks.push(c); }
  const cityHouse = courtyardHouse(); scene.add(cityHouse); cityHouse.visible = false;
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xd9ccb2, transparent: true, opacity: 0.7 }), 40); dust.frustumCulled = false; scene.add(dust);
  const rD = rng(8), dustP = []; for (let n = 0; n < 40; n++) dustP.push({ a: rD() * PI * 2, v: 6 + rD() * 10, s: 1 + rD() * 2 });

  // ---------------- people, bikes, cars ----------------
  const jackets = [0x3e5a7a, 0x8a5a6a, 0x5f8a62, 0xb98d3e, 0xa8564a, 0x4f7a8f, 0x6d5a48, 0x7a6a9a];
  const walkers = [];
  const rW = rng(44);
  // street walkers (hook street, both sidewalks) and pavement crowd in front of the hero block
  for (let n = 0; n < 150; n++) { const side = n % 2; const v = villager(kit, scene, [0, 0, 0], jackets[n % 8], n); walkers.push({ v, z: side ? 3.0 + rW() * 0.7 : -11.4 + rW() * 0.7, x0: -260 + rW() * 300, dir: rW() < 0.5 ? 1 : -1, sp: 1.1 + rW() * 0.5, L: 300, xa: -260 }); }
  for (let n = 0; n < 18; n++) { const v = villager(kit, scene, [0, 0, 0], jackets[(n + 3) % 8], n + 50); walkers.push({ v, z: 4.5 + rW() * 6, x0: -30 + rW() * 60, dir: rW() < 0.5 ? 1 : -1, sp: 1.2 + rW() * 0.6, L: 60, xa: -30, front: true }); }
  const bikes = [];
  for (let n = 0; n < 10; n++) {
    const b = new THREE.Group(); scene.add(b);
    for (const dx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 16), kit.mat(0x222222)); w.position.set(dx, 0.35, 0); b.add(w); }
    kit.box(b, [1.1, 0.06, 0.06], 0x3a3f47, [0, 0.62, 0]); kit.box(b, [0.06, 0.5, 0.06], 0x3a3f47, [0.45, 0.4, 0]);
    const rider = villager(kit, b, [-0.1, 0.25, 0], jackets[(n + 5) % 8], n + 90); sit(rider, -0.2); rider.scale.setScalar(0.95);
    bikes.push({ b, z: n % 2 ? -0.15 : -8.7, dir: n % 2 ? 1 : -1, x0: n * 31, v: 4.5 + (n % 3) });
  }
  const cars = [];
  for (let n = 0; n < 12; n++) { const w = n % 2 === 0; const c = kit.car(scene, [0, 0, w ? -1.6 : -6.4], [0x3a3f47, 0x6a5a48, 0xe9e4d8, 0x4f6a7a, 0x8a3a32, 0x2f4a3a][n % 6], w ? 0 : PI); cars.push({ c, w, x0: n * 52, v: 9 + (n % 3) * 1.5 }); }
  const wrapX = (x0, v, t, a, L) => a + ((((x0 - a) + v * t) % L) + L) % L;
  // noise rings (S7, S9)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff9a5c, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const rings = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 32), ringMat); m.visible = false; scene.add(m); rings.push({ m, x: -14 + n * 4.5, z: n % 2 ? -1.6 : -6.4, ph: n * 0.37 }); }
  // lane flow dots (S9)
  const dotM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb347 }), 36); dotM.frustumCulled = false; scene.add(dotM);
  // sunbeam into the tianjing (S5)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 14, 16, 1, true), beamMat); beam.position.set(4.5, 7, 31.8); beam.rotation.z = 0.12; scene.add(beam);
  const plant = new THREE.Group(); plant.position.set(5.6, 0, 32.6); scene.add(plant);
  kit.box(plant, [0.6, 0.5, 0.6], 0x9a5a3a, [0, 0, 0]); { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), kit.mat(0x5f9a4a)); l.position.y = 0.95; plant.add(l); }
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.04, 0), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 60); motes.frustumCulled = false; scene.add(motes);
  const rM = rng(6), moteP = []; for (let n = 0; n < 60; n++) moteP.push({ x: rM() * 3 - 1.5, y: rM() * 4, z: rM() * 2.4 - 1.2, v: 0.2 + rM() * 0.3 });

  // ---------------- lane life (S15): branch lane 0 east, z 26.5..30.1 ----------------
  const LZ = 28.3;
  const life = new THREE.Group(); scene.add(life); life.visible = false;
  const clothes = [];
  const rL = rng(21);
  for (let x = 4.5; x < 26; x += 2.6) {
    const pole = kit.rod(life, [x, 4.35, 26.4], [x + 0.6, 4.6, 30.2], 0.05, 0xb9a26a);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Group(); c.position.set(x + 0.15 + k * 0.2, 4.4 + k * 0.08, 27.0 + k * 1.15); c.rotation.y = 0.24; life.add(c);
      const col = [0xe9e4d8, 0x8fa6b8, 0xc9a090, 0xa8b88a, 0xd8c890, 0x8a8aa0][(rL() * 6) | 0];
      if (rL() < 0.55) { kit.box(c, [0.05, 0.62, 0.5], col, [0, -0.72, 0]); kit.box(c, [0.05, 0.16, 0.95], col, [0, -0.26, 0]); }   // shirt with sleeves
      else { kit.box(c, [0.05, 0.85, 0.18], col, [0, -0.88, -0.13]); kit.box(c, [0.05, 0.85, 0.18], col, [0, -0.88, 0.13]); kit.box(c, [0.05, 0.2, 0.46], col, [0, -0.2, 0]); }   // trousers
      clothes.push({ c, ph: rL() * 6 });
    }
  }
  const sitters = [];
  [[6.5, 26.9], [8.0, 29.7], [12.5, 26.9], [16.0, 29.7], [19.5, 26.9], [22.5, 29.7]].forEach(([x, z], n) => {
    kit.box(life, [0.4, 0.45, 0.4], 0x8a5f3c, [x, 0, z]);
    const v = villager(kit, life, [x, 0.45, z], jackets[(n + 2) % 8], n + 30); sit(v); v.rotation.y = z < LZ ? -PI / 2 : PI / 2; v.rotation.y += (n % 2 ? 0.5 : -0.5); sitters.push(v);
  });
  const stoves = [];
  [[10.5, 29.6], [17.5, 26.95], [24.0, 29.6]].forEach(([x, z]) => { kit.box(life, [0.5, 0.55, 0.5], 0x4a4a4e, [x, 0, z]); const st = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }), 10); st.frustumCulled = false; life.add(st); stoves.push({ st, x, z }); });
  const kids = []; for (let n = 0; n < 3; n++) { const v = villager(kit, life, [0, 0, 0], jackets[(n + 6) % 8], n + 70, { scale: 0.62 }); kids.push({ v, x: 9 + n * 5, z: n % 2 ? 29.3 : 27.3, ph: n }); }
  { const b = new THREE.Group(); b.position.set(14, 0, 29.65); life.add(b); for (const dx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 16), kit.mat(0x222222)); w.position.set(dx, 0.35, 0); b.add(w); } kit.box(b, [1.1, 0.06, 0.06], 0x3a3f47, [0, 0.62, 0]); }

  // letters flying out of the typewriter while Gus pecks (S13)
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.012), kit.mat(0x2a2a2e), 24); sparks.frustumCulled = false; hero.add(sparks);
  // neighbours strolling far down the main lane (final shot background)
  const strollers = []; for (let n = 0; n < 8; n++) { const v = villager(kit, scene, [0, 0, 0], jackets[(n + 1) % 8], n + 120); v.visible = false; strollers.push({ v, x: [1.2, -1.1, 0.4, -0.5][n % 4], z0: 14 + n * 4.1, dir: n % 2 ? 1 : -1 }); }
  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const GSC = 0.42;                                       // Gus at the desk (hero-local)
  const GDESK = V3(-0.32, 4.14, -6.62);
  const GEND = V3(0.1, 0, 54.5);                           // final spot in the main lane

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2', BLU = '#9fe0ff';
  Hh(lbl('CROWDED PORT CITY', WRM), Math.max(0.35, wn.port - 0.4), T0(1), 0, YA, 0.1);
  Hh(lbl('NO SPARE LAND', ORG), wn.land0 - 0.3, T0(1), 0, YB, 0.11);
  Hh(lbl('COUNTRY HOME', WRM), wn.roomy - 0.2, T0(2), 0, YA, 0.12);
  Hh(lbl('BIG OPEN YARD', GRN), wn.yard - 0.3, T0(2), 0, YB, 0.11);
  Hh(lbl('PRICEY LAND', ORG), wn.pricey - 0.1, T0(3), 0, YA, 0.12);
  Hh(lbl('A WHOLE BLOCK!', YEL), wn.block2 - 0.3, T0(3), 0, YB, 0.11);
  Hh(lbl('≈ 4 M WIDE', YEL), wn.four - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('2 STOREYS', WRM), wn.two3 - 0.1, T0(4), 0, YB, 0.12);
  Hh(lbl('ROW AFTER ROW', YEL), wn.row4 - 0.2, T0(5), 0, YA, 0.12);
  Hh(lbl('TIANJING', YEL), wn.tianjing - 0.1, T0(6), 0, YA, 0.13);
  Hh(lbl('OPEN TO THE SKY', BLU), wn.sky - 0.3, T0(6), 0, YB, 0.1);
  Hh(lbl('SHIKUMEN', YEL), wn.shiku - 0.1, T0(7), 0, YA, 0.13);
  Hh(lbl('= STONE GATE', WRM), wn.gate6 - 0.3, T0(7), 0, YB, 0.11);
  Hh(lbl('NOISE!', ORG), wn.noise - 0.1, T0(8), 0, YA, 0.14);
  Hh(lbl('STRANGERS', WRM), wn.strangers - 0.1, T0(8), 0, YB, 0.11);
  Hh(lbl('BRANCH LANES', YEL), wn.branch8 - 0.2, T0(9), 0, YA, 0.12);
  Hh(lbl('ONE MAIN LANE', ORG), wn.main9 - 0.1, wn.shuts, 0, YA, 0.12);
  Hh(lbl('ONE GATEWAY', YEL), wn.gateway - 0.1, wn.shuts, 0, YB, 0.11);
  Hh(lbl('QUIET', GRN), wn.shuts + 0.2, T0(10), 0, YA, 0.14);
  Hh(lbl('1860s', YEL), wn.sixties - 0.1, wn.three - 0.4, 0, YA, 0.13);
  Hh(lbl('3 STOREYS', WRM), wn.three - 0.1, T0(11), 0, YA, 0.13);
  Hh(lbl('MANY FAMILIES', YEL), wn.rented - 0.2, T0(12), 0, YA, 0.12);
  Hh(lbl('1 HOUSE', WRM), wn.split - 0.1, T0(12), 0, YB + 0.02, 0.1);
  Hh(lbl('TINGZIJIAN', YEL), wn.ting - 0.1, T0(13), 0, YA, 0.13);
  Hh(lbl('CHEAP ROOM', GRN), wn.cheap - 0.2, T0(13), 0, YB, 0.11);
  Hh(lbl('PECK PECK PECK', WRM), wn.pecks + 0.2, T0(14), 0, YA, 0.1);
  Hh(kit.bubble(scene, 'Chapter one!', [0, 0, 0], 1), wn.first - 0.3, T0(15), 0.05, 0.55, 0.14);
  Hh(lbl('SHARED LIVING ROOM', YEL), wn.laundry - 0.4, T0(16), 0, YA, 0.1);
  Hh(lbl('≈ 9,000 LANES', YEL), wn.n9000 - 0.1, T0(17), 0, YA, 0.12);
  Hh(lbl('OVER HALF THE CITY', GRN), wn.half - 0.2, T0(17), 0, YB, 0.1);
  Hh(lbl('SHIKUMEN LANE HOUSES'), T0(17) + 0.3, END + 1, 0, 1.3, 0.085);
  Hh(lbl('Shanghai, China', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.4, -0.62, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 0, 200, z + 140); sun.target.updateMatrixWorld(); };
  const gold = t => prog(t, T0(SN.reveal) - 0.3, 1.4);
  on(t => {
    const gk = gold(t); setGolden(gk); if (gk > 0) sun.position.set(sun.target.position.x + 120 + 120 * gk, 200 - 140 * gk, sun.target.position.z + 140);
    scene.fog.near = t < T0(2) && t >= T0(1) ? 200 : 320; scene.fog.far = t < T0(2) && t >= T0(1) ? 800 : 1300;
    if (t >= T0(1) && t < T0(2)) focusSun(CC.x, CC.z); else if (t >= T0(SN.follow)) focusSun(0, 40); else if (t < T0(1) || (t >= T0(SN.spread) && t < T0(SN.split)) || (t >= T0(SN.finale) && t < T0(SN.follow))) focusSun(-40, 20); else focusSun(5, 35);
    if (gk > 0) sun.position.set(sun.target.position.x + 120 + 120 * gk, 200 - 140 * gk, sun.target.position.z + 140);
    setCity(t); setUnits(t);
    ships.forEach(o => { o.b.position.set(o.x, 0, -1000 + ((((o.z0 + 1000) + o.v * t) % 2000) + 2000) % 2000); o.b.rotation.y = o.v > 0 ? 0 : PI; });
    // plot: earth -> paving once the rows go up
    plotPave.opacity = prog(t, wn.copy, 1.5);
    // hero unit
    hero.visible = t >= heroPopT;
    if (hero.visible) {
      const k = prog(t, heroPopT, 0.45, ease.back); hero.scale.set(1, Math.max(0.01, k), 1);
      // stone frame rises (S6) then stays
      const gk2 = t < T0(SN.gate) ? 1 : prog(t, wn.stone6 - 0.35, 0.7, ease.back);
      ['jambL', 'jambR', 'lintel', 'pedi', 'cornice'].forEach(n => { const m = heroParts[n]; m.scale.set(1, Math.max(0.01, gk2), 1); m.position.y = P.find(q => q.name === n).p[1] * gk2; m.visible = gk2 > 0.01; });
      // doors: open in S6, swing shut at "gate"
      const op = t >= T0(SN.gate) && t < T0(SN.noise) ? 1 - prog(t, wn.gate6 - 0.6, 0.6, ease.inOut) : 0;
      for (const [n, sgn] of [['leafL', -1], ['leafR', 1]]) { const m = heroParts[n], a = op * 1.5 * -sgn; m.rotation.y = a; m.position.set(sgn * 0.795 - sgn * 0.395 * Math.cos(a), 1.375, 7.05 + 0.395 * Math.sin(a) * sgn); }
      const ct = heroCut(t); cut.forEach(m => (m.visible = !ct));
      lamp.intensity = ct ? 3 : 0;
      // subdivision: partitions slide in, families pop
      parts.forEach((m, i) => { const k2 = t < T0(SN.split) ? 0 : prog(t, wn.split - 0.1 + i * 0.25, 0.5, ease.back); m.visible = k2 > 0.01; m.scale.set(1, Math.max(0.01, k2), 1); });
      fams.forEach((o, i) => { const k2 = o.f === 0 ? 1 : (t < T0(SN.split) ? 0 : prog(t, wn.rented - 0.4 + (o.f - 1) * 0.28 + (i % 2) * 0.1, 0.4, ease.back)); o.v.visible = k2 > 0.01 && t >= T0(SN.split) - 0.05 && t < T0(SN.life); o.v.scale.setScalar(Math.max(0.01, k2) * (o.v.userData.s0 ??= o.v.scale.x)); o.v.userData.head.rotation.y = 0.3 * Math.sin(t * 2 + i); o.v.userData.arms[0].rotation.z = 0.4 * Math.sin(t * 3 + i); });
      beds.forEach(m => (m.visible = t >= T0(SN.split) - 0.05));
      // kitchen
      cook.userData.arms.forEach((a, i) => (a.rotation.x = i ? 0 : -0.6 + 0.35 * Math.sin(t * 6)));
      cook.userData.arms[0].rotation.z = -1.0 + 0.25 * Math.sin(t * 6);
      for (let n = 0; n < 16; n++) { const a = ((t * 0.6 + n / 16) % 1); _o.position.set(-0.9 + 0.25 * Math.sin(n * 2.1 + a * 3), 1.3 + a * 1.8, -6.7 + 0.2 * Math.cos(n * 1.7)); _o.rotation.set(0, 0, 0); _o.scale.setScalar(0.6 + a * 2.2); _o.updateMatrix(); steamM.setMatrixAt(n, _o.matrix); } steamM.instanceMatrix.needsUpdate = true;
      // writer, Gus and the page
      const G1 = T0(SN.gag1), G2 = T0(SN.gag2);
      const ud = writer.userData;
      let pageK = 0.18, pageOn = true;
      writer.position.set(0.15, 3.375, -5.95); writer.rotation.y = PI / 2; ud.body.rotation.set(0, 0, 0); ud.head.rotation.set(0, 0, 0);
      if (t < G1) {                                         // typing
        sit(writer, -0.38); ud.arms.forEach((a, i) => { a.rotation.z = -1.2 + 0.12 * Math.sin(t * 14 + i * 2); a.rotation.x = 0; });
        ud.head.rotation.z = -0.25; pageK = 0.18 + 0.1 * prog(t, T0(SN.ting), D(SN.ting));
      } else if (t < G2) {                                  // gets up and stretches by the bed
        const k = prog(t, G1, 0.8, ease.inOut);
        ud.legs.forEach(l => (l.rotation.z = (1 - k) * PI / 2)); ud.body.position.y = -0.38 * (1 - k);
        writer.position.set(lerp(0.15, 1.05, k), 3.375, lerp(-5.95, -4.35, k)); writer.rotation.y = lerp(PI / 2, -PI / 2 + 0.4, k);
        ud.arms.forEach((a, i) => { a.rotation.z = lerp(-1.2, PI * 0.92, prog(t, G1 + 0.8, 0.6)); a.rotation.x = (i ? 1 : -1) * 0.25 * prog(t, G1 + 0.8, 0.6); });
        ud.head.rotation.z = 0.25 * prog(t, G1 + 0.9, 0.5);
        pageK = 0.28 + 0.62 * prog(t, wn.pecks - 0.2, T1(SN.gag1) - wn.pecks + 0.2);
      } else {                                              // comes back, reads, nods, puts it first on the pile
        const k = prog(t, G2, 0.6, ease.inOut);
        writer.position.set(lerp(1.05, -0.1, k), 3.375, lerp(-4.35, -5.6, k)); writer.rotation.y = lerp(-PI / 2 + 0.4, PI / 2, k);
        ud.legs.forEach(l => (l.rotation.z = 0)); ud.body.position.y = 0;
        const hold = prog(t, G2 + 0.55, 0.35), put = prog(t, wn.first - 0.5, 0.5, ease.inOut);
        ud.arms.forEach(a => { a.rotation.z = -1.35 * hold * (1 - put) - 0.8 * put; a.rotation.x = 0; });
        ud.head.rotation.z = -0.35 * hold + (t > wn.nods - 0.1 && t < wn.nods + 1.0 ? 0.22 * Math.sin((t - wn.nods + 0.1) * 11) : 0);
        pageK = 0.9;
        if (hold > 0.01) {                                  // page in his hands, then on the pile
          writer.updateMatrixWorld(true);
          const hp = V3(0.55, 1.3, 0).applyMatrix4(writer.matrix);
          const pp = V3(-0.78, 4.28, -6.78);
          const q = put;
          page.position.set(lerp(hp.x, pp.x, q), lerp(hp.y - 0.4, pp.y, q), lerp(hp.z, pp.z, q));
          page.rotation.set(lerp(0, -PI / 2, q), PI / 2 * (1 - q), 0);
        }
      }
      if (t < G2 + 0.55) { page.position.set(0.15, 4.31, -6.86); page.rotation.set(-0.25, 0, 0); }
      page.scale.set(1, pageK * 0.42, 1); page.visible = pageOn && t >= T0(SN.split) - 0.05;
      pile.scale.y = t >= wn.first ? 1.08 : 1;
    }
    // country scene life
    farmer.userData.walk(t, true); farmer.position.set(CC.x + 4 + 2 * Math.sin(t * 0.5), 0, CC.z + 22 + 1.5 * Math.cos(t * 0.5)); farmer.rotation.y = -t * 0.5;
    chicks.forEach((c, n) => { c.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.12; c.rotation.y = Math.sin(t * 2 + n) * 1.2; });
    // city copy of the courtyard house: drops in (S2), squeezed into the slice (S3)
    const drop = prog(t, T0(SN.pricey) + 0.35, 0.9, ease.in);
    cityHouse.visible = t >= T0(SN.pricey) && t < heroPopT;
    if (cityHouse.visible) {
      const sq = prog(t, wn.squeeze - 0.15, 1.5, ease.inOut);
      const sx = lerp(1.59, 4 / 36, sq), sz = lerp(1.59, 14.5 / 36, sq), sy = lerp(1.0, 1.55, sq) * (1 + 0.12 * Math.sin(PI * clamp((t - (T0(SN.pricey) + 1.25)) / 0.4)) * (t < wn.squeeze ? 1 : 0));
      cityHouse.scale.set(sx, sy, sz); cityHouse.position.set(lerp(0, HERO.x, sq), 40 * (1 - drop), lerp(46, HERO.z, sq));
    }
    dust.visible = t > T0(SN.pricey) + 1.2 && t < T0(SN.pricey) + 3.4;
    if (dust.visible) { const a = t - (T0(SN.pricey) + 1.25); dustP.forEach((d, n) => { const r = 26 + a * d.v * 0.6; _o.position.set(Math.cos(d.a) * r, 0.6 + a * 1.2, 46 + Math.sin(d.a) * r); _o.scale.setScalar(d.s * (1 + a)); _o.rotation.set(0, 0, 0); _o.updateMatrix(); dust.setMatrixAt(n, _o.matrix); }); dust.material.opacity = 0.7 * (1 - clamp(a / 2.2)); dust.instanceMatrix.needsUpdate = true; }
    // front shops + gateway
    const fk = frontK(t); front.visible = fk > 0.01; front.scale.set(1, Math.max(0.01, fk), 1);
    // lane glow
    glowMat.opacity = t >= T0(SN.twist) && t < T0(SN.spread) ? 0.55 * prog(t, wn.branch8 - 0.5, 0.5) * (0.75 + 0.25 * Math.sin(t * 6)) * (1 - prog(t, wn.shuts, 0.6)) : 0;
    glowMain.opacity = t >= T0(SN.gateway) && t < T0(SN.spread) ? 0.5 * prog(t, wn.main9 - 0.3, 0.5) * (1 - prog(t, wn.shuts, 0.6)) : 0;
    // flow dots
    dotM.visible = t >= T0(SN.gateway) && t < wn.shuts + 0.3;
    if (dotM.visible) { for (let n = 0; n < 36; n++) { const lane = n % 4, s = lane % 2 ? 1 : -1, zc = lane < 2 ? 28.3 : 62.5; const u = ((t - T0(SN.gateway)) * 0.32 + n / 36) % 1; const L1 = 22, L2 = zc - 6, Lt = L1 + L2, d = u * Lt; let x, z; if (d < L1) { x = s * (24 - d); z = zc; } else { x = s * 1.2 * (lane < 2 ? 0.5 : 1); z = zc - (d - L1); } _o.position.set(x, 0.35, z); _o.scale.setScalar(1); _o.rotation.set(0, 0, 0); _o.updateMatrix(); dotM.setMatrixAt(n, _o.matrix); } dotM.instanceMatrix.needsUpdate = true; }
    // tianjing sunbeam
    beamMat.opacity = t >= T0(SN.tianjing) && t < T0(SN.gate) ? 0.22 * prog(t, T0(SN.tianjing) + 0.4, 0.8) : 0; beam.visible = beamMat.opacity > 0;
    motes.visible = beam.visible; if (motes.visible) { moteP.forEach((m, n) => { _o.position.set(4.5 + m.x + 0.1 * Math.sin(t + n), (m.y + t * m.v) % 4 + 0.5, 31.8 + m.z); _o.rotation.set(t, t, 0); _o.scale.setScalar(1); _o.updateMatrix(); motes.setMatrixAt(n, _o.matrix); }); motes.instanceMatrix.needsUpdate = true; }
    plant.visible = t >= heroPopT;
    // walkers / bikes / cars
    walkers.forEach(o => {
      const x = wrapX(o.x0, o.dir * o.sp, t, o.xa, o.L);
      o.v.position.set(x, 0, o.z); o.v.rotation.y = o.dir > 0 ? 0 : PI; o.v.userData.walk(t * 1.3 * o.sp, true);
      o.v.visible = o.front ? (t < T0(SN.twist) && t >= T0(SN.noise) - 0.05) || t < T0(1) : !(t >= T0(SN.follow));
      if (o.front && t < T0(1)) o.v.visible = false;
    });
    bikes.forEach(o => { o.b.position.set(wrapX(o.x0, o.dir * o.v, t, -300, 330), 0, o.z); o.b.rotation.y = o.dir > 0 ? 0 : PI; });
    cars.forEach(o => { o.c.position.x = wrapX(o.x0, (o.w ? 1 : -1) * o.v, t, -320, 640); });
    // noise rings
    rings.forEach(o => { const on2 = (t >= T0(SN.noise) && t < T0(SN.twist)) || (t >= T0(SN.gateway) && t < wn.shuts + 0.4); if (!on2) { o.m.visible = false; return; } const a = ((t * 0.9 + o.ph) % 1); const quiet = t >= T0(SN.gateway) ? 1 - prog(t, wn.shuts - 0.4, 0.6) : 1; o.m.visible = quiet > 0.02; o.m.position.set(o.x + (t >= T0(SN.gateway) ? 0 : 6), 2.0, t >= T0(SN.gateway) ? -3 : 7.5 - (o.x % 3)); o.m.rotation.set(0, 0, 0); o.m.scale.setScalar((0.4 + a * 3.2) * quiet); ringMat.opacity = 0.8 * (1 - a * 0.7); });
    // lane life
    life.visible = t >= T0(SN.life) - 0.05 && t < T0(SN.finale) || t >= T0(SN.reveal);
    if (life.visible) {
      clothes.forEach(o => (o.c.rotation.x = 0.18 * Math.sin(t * 2.3 + o.ph)));
      sitters.forEach((v, i) => { v.userData.head.rotation.y = 0.4 * Math.sin(t * 1.7 + i * 2); v.userData.arms[0].rotation.z = -0.6 + 0.5 * Math.sin(t * 3 + i); });
      stoves.forEach(o => { for (let n = 0; n < 10; n++) { const a = ((t * 0.5 + n / 10) % 1); _o.position.set(o.x + 0.15 * Math.sin(n * 2 + a * 4), 0.7 + a * 1.6, o.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(0.7 + a * 2.4); _o.updateMatrix(); o.st.setMatrixAt(n, _o.matrix); } o.st.instanceMatrix.needsUpdate = true; });
      kids.forEach(o => { o.v.position.set(o.x + 1.2 * Math.sin(t * 1.6 + o.ph), Math.abs(Math.sin(t * 7 + o.ph)) * 0.25, o.z); o.v.rotation.y = Math.cos(t * 1.6 + o.ph) > 0 ? 0 : PI; o.v.userData.walk(t * 1.6, true); });
    }

    sparks.visible = t >= wn.pecks - 0.2 && t < T1(SN.gag1);
    if (sparks.visible) { for (let n = 0; n < 24; n++) { const a = ((t - wn.pecks) * 1.6 + n / 24) % 1; _o.position.set(0.15 + 0.5 * a * Math.sin(n * 2.3), 4.35 + a * 0.9 - a * a * 0.5, -6.6 + 0.5 * a * Math.cos(n * 1.7)); _o.rotation.set(n + t * 5, n * 2 + t * 4, 0); _o.scale.setScalar(1 - a * 0.6); _o.updateMatrix(); sparks.setMatrixAt(n, _o.matrix); } sparks.instanceMatrix.needsUpdate = true; }
    strollers.forEach((o, n) => { o.v.visible = t >= T0(SN.follow) - 0.05; if (!o.v.visible) return; const z = 13 + ((((o.z0 - 13) + o.dir * 1.5 * (t - T0(SN.follow))) % 30) + 30) % 30; o.v.position.set(o.x, 0, z); o.v.rotation.y = o.dir > 0 ? -PI / 2 : PI / 2; o.v.userData.walk(t * 1.3 + n, true); });
    // ---- Gus ----
    let gOn = false;
    if (t >= T0(SN.gag1) && t < T0(SN.life)) {
      gOn = true; if (gus.parent !== hero) hero.add(gus); gus.scale.setScalar(GSC);
      const fl = prog(t, wn.hops - 0.3, 0.9, ease.inOut), flying = fl < 0.999;
      const A = V3(2.2, 5.7, -7.0);
      gus.position.copy(A.clone().lerp(GDESK, fl)); gus.position.y += Math.sin(PI * fl) * 0.35;
      if (t < wn.hops - 0.3) gus.position.copy(A);
      gus.visible = true;
      if (flying) { unfold(); gus.userData.flap(t, true); gus.rotation.set(0, PI + 0.4, 0); }
      else {
        fold();
        gus.rotation.set(0, -0.4, 0);
        const pk = t >= wn.pecks - 0.2 && t < T1(SN.gag1) - 0.1;
        head.rotation.set(0, -0.2, pk ? -0.55 * Math.max(0, Math.sin(t * 22)) : (t >= T0(SN.gag2) ? 0.22 + 0.05 * Math.sin(t * 3) : 0.1 * Math.sin(t * 3)));
        if (t >= wn.first - 0.4) { gus.position.y += Math.abs(Math.sin((t - wn.first) * 8)) * 0.06 * (t < wn.first + 1.2); }
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; if (gus.parent !== scene) scene.add(gus); gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GEND).add(V3(1.2 * (1 - landK), 1.2 * Math.sin(landK * PI) * (1 - landK) + 0.9 * (1 - landK), 0.8 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(0.03, 0.2, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));   // camera bearing from Gus (radians, from +z)
  const camDirF = t => { const a = fA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const H2W = (lx, ly, lz) => V3(lx, ly, lz).applyAxisAngle(YAX, PI).add(HERO);       // hero-local -> world

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 1.6 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.06 * Math.sin(t * 3.0)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-235, 2.1, 1.5], [-170, 2.1, 1.4], [-105, 2.2, 1.3], [-58, 2.7, 0.6], [-38, 10, -5], [-28, 28, -13], [-24, 36, -12]]);
  const hookLook = cat([[-185, 2.3, 2.2], [-120, 2.4, 2.4], [-55, 2.6, 2.0], [-14, 3, 5], [-2, 3, 26], [2, 0, 40], [3, 0, 44]]);
  const gwPos = cat([[0, 46, -9], [0, 32, -9], [0, 14, -8.5], [0, 3.0, -6], [0, 2.3, 4], [0, 2.3, 17]]);
  const gwLook = cat([[0, 0, 36], [0, 0, 38], [0, 2, 30], [0, 2.4, 30], [0, 2.3, 34], [0, 2.3, 40]]);
  dir
    // S0 hook: fast low run along a packed street, then up over the rooftops to the tiny empty plot
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 80 })
    // S1 orbit the country courtyard home
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-1.0, 0.7, k), R = lerp(36, 27, k); return { pos: [CC.x + Math.sin(a) * R, lerp(17, 9, k), CC.z + Math.cos(a) * R], look: [CC.x, 2, CC.z] }; }, { fov: 66 })
    // S2 high over the city plot as the house drops in and swallows it
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-46, -30, k), lerp(64, 50, k), lerp(-26, -14, k)], look: [lerp(0, 2, k), 0, lerp(42, 44, k)] }; }, { fov: 62 })
    // S3-S4 closer as it squeezes into a slice, then copies pop in
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-16, -10, k), lerp(20, 30, k), lerp(20, 4, k)], look: [lerp(4.5, 8, k), lerp(3.5, 2, k), lerp(37, 42, k)] }; }, { fov: 62 })
    // S5 drop from the sky into the tiny front courtyard
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(4.0, 4.3, k), lerp(15, 3.3, k), lerp(28.9, 31.3, k)], look: [lerp(4.4, 4.6, k), lerp(4, 2.2, k), lerp(33.6, 34.2, k)] }; }, { fov: 70 })
    // S6 outside the gate: the stone frame rises, the black doors swing shut
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(1.6, 7.0, k), lerp(1.2, 2.3, k), lerp(27.2, 27.35, k)], look: [lerp(3.9, 5.0, k), lerp(2.7, 2.2, k), 30.2] }; }, { fov: 66 })
    // S7 on the pavement: front doors on the busy street, crowds and noise
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-12, 6, k), lerp(1.9, 2.6, k), lerp(1.4, 1.8, k)], look: [lerp(-4, 14, k), 2.4, 12.5] }; }, { fov: 66 })
    // S8 high oblique: the A rows hop up, spin round and land facing their neighbours
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-34, -22, k), lerp(34, 26, k), lerp(4, 10, k)], look: [lerp(12, 14, k), 4, lerp(36, 40, k)] }; }, { fov: 62 })
    // S9 down from above the street, through the arched gateway into the main lane
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: gwPos.getPoint(k).toArray(), look: gwLook.getPoint(k).toArray() }; }, { fov: 66 })
    // S10 rise over the city as lane blocks spread and grow a storey
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-60, -150, k), lerp(42, 120, k), lerp(-20, -110, k)], look: [lerp(-20, -40, k), 0, lerp(40, 60, k)] }; }, { fov: 62 })
    // S11 cutaway from the main lane: crane up through the rooms as partitions and families arrive
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), ly = lerp(1.7, 5.6, k), lz = lerp(1.6, -1.4, k); return { pos: H2W(lerp(6.3, 5.0, k), ly, lz).toArray(), look: H2W(-1.2, ly - 0.3, lz - 0.4).toArray() }; }, { fov: 64 })
    // S12 the kitchen below, then rise to the tingzijian above it
    .follow(T0(12), (t, u) => { const k = ease.cruise(u), ly = lerp(1.5, 4.9, k), lz = lerp(-4.2, -5.7, k); return { pos: H2W(lerp(6.0, 3.7, k), ly, lz).toArray(), look: H2W(-1.0, ly - 0.15, lz - 0.2).toArray() }; }, { fov: 62 })
    // S13 close on the desk, sliding sideways as Gus flies in and pecks
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: H2W(lerp(3.3, 2.7, k), lerp(5.5, 4.75, k), lerp(-4.2, -6.4, k)).toArray(), look: H2W(-0.3, 4.4, lerp(-5.6, -6.3, k)).toArray() }; }, { fov: 52 })
    // S14 swing the other way as the writer reads it
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: H2W(lerp(2.9, 2.6, k), lerp(4.5, 5.2, k), lerp(-7.0, -5.0, k)).toArray(), look: H2W(-0.3, lerp(4.5, 4.6, k), lerp(-6.4, -6.0, k)).toArray() }; }, { fov: 54 })
    // S15 down the branch lane under the laundry poles
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(3.8, 15, k), lerp(1.9, 2.3, k), LZ + 0.1 * Math.sin(u * 4)], look: [lerp(12, 24, k), lerp(3.0, 2.8, k), LZ] }; }, { fov: 68 })
    // S16 rise over the sea of lane roofs
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-12, -90, k), lerp(24, 150, k), lerp(-12, -150, k)], look: [lerp(0, -20, k), 0, lerp(40, 70, k)] }; }, { fov: 62 })
    // S17 golden-hour sweep around the block and its gateway
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(-2.6, -1.7, k), R = lerp(82, 70, k); return { pos: [Math.sin(a) * R, lerp(48, 38, k), 40 + Math.cos(a) * R], look: [0, 3, 38] }; }, { fov: 60 })
    // S18 Gus in the main lane, the lane and gateway receding behind him; camera glides toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(8.6, 8.15, clamp((t - T0(18)) / (END - T0(18)))), cy = GEND.y + 0.6 + 0.174 * d + 0.25;
      const [dx, dz] = camDirF(t), n = Math.hypot(dx, dz);
      return { pos: [GEND.x + dx / n * d, cy, GEND.z + dz / n * d], look: [GEND.x, cy - 0.25, GEND.z] };
    }, { fov: 34 });

  dir.punch([wn.port, wn.pricey, wn.block2, wn.four, wn.tianjing, wn.shiku, wn.noise, wn.branch8, wn.gateway, wn.sixties, wn.three, wn.ting, wn.first, wn.laundry, wn.n9000, wn.half, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(SN.pricey) + 1.25, type: 'thud' }, { t: heroPopT, type: 'pop' }, { t: wn.gate6, type: 'thud' }, { t: wn.turn + 1.0, type: 'thud' }, { t: wn.gateway + 0.2, type: 'thud' }, { t: wn.first, type: 'ding' }, { t: wn.n9000, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < 0.4) return 'ground';
    if (hitUnits(p, t)) return 'unit';
    if (Math.abs(p.x) < 27.3 && p.z > 11.6 && p.z < 80 && p.y < 4.4 && (Math.abs(p.x) > 26.2 || p.z > 78.8)) return 'wall';
    if (front.visible && p.z > 3.7 && p.z < 11.3 && Math.abs(p.x) < 27.3 && p.y < 8) { if (!(Math.abs(p.x) < 1.6 && p.y < 4.4)) return 'front'; }
    for (const b of blocks) if (p.x > b.bx - 27.5 && p.x < b.bx + 27.5 && p.z > b.bz + 3.5 && p.z < b.bz + 78.5 && p.y < 12) return 'block';
    if (cityHouse.visible) { const s = cityHouse.scale, c = cityHouse.position; if (Math.abs(p.x - c.x) < 18.5 * s.x && Math.abs(p.z - c.z) < 18.5 * s.z && p.y < c.y + 7.5 * s.y) return 'house'; }
    if (t >= T0(1) && t < T0(2) && Math.abs(p.x - CC.x) < 19 && Math.abs(p.z - CC.z) < 19 && p.y < 8) return 'country';
    for (const o of walkers) if (o.v.visible && Math.hypot(p.x - o.v.position.x, p.z - o.v.position.z) < 0.6 && p.y < 2.0) return 'walker';
    for (const o of cars) if (Math.abs(p.x - o.c.position.x) < 2.8 && Math.abs(p.z - o.c.position.z) < 1.4 && p.y < 2.2) return 'car';
    if (life.visible && p.y > 3.0 && p.y < 4.8 && p.x > 3 && p.x < 26 && Math.abs(p.z - LZ) < 2.1) return 'laundry';
    if (gus.visible && gus.parent === scene && p.distanceTo(gus.position) < 1.0) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`shanghai-shikumen: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`shanghai-shikumen: camera check done, ${nBlk} blocked samples`);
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
      console.error(`shanghai-shikumen: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// The High Line (New York): an abandoned elevated freight railway turned into a park.
// Hook over the overgrown viaduct, street-level freight trains with a horse rider ahead, the 1934 steel viaduct rising,
// trains running into a warehouse, trucks and the last train, self-sown meadow, the near-demolition, the naive flat path,
// stripping to steel and relaying the rails, comb-edged concrete planks meshing into planting, the wild-inspired planting,
// the sunken overlook window, rolling loungers, Gus channel-surfing the traffic window, the 2.3 km line, golden reveal.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, concreteTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const h2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const wrap = (x, a, b) => a + ((((x - a) % (b - a)) + (b - a)) % (b - a));

  const SN = { hook: 0, street: 1, chaos: 2, lift: 3, unload: 4, trucks: 5, wild: 6, save: 7, naive: 8, strip: 9, planks: 10, comb: 11, plant: 12, over: 13, lounge: 14, gag1: 15, gag2: 16, finale: 17, reveal: 18, follow: 19 };

  // ---------------- constants ----------------
  const DY = 9.0;                                   // walking surface (plank top)
  const FB = 8.4, FT = 8.85;                        // fill (ballast / soil) bottom and top
  const PT = 7.2;                                   // deck plate bottom
  const GZ = 4.9, GH = 9.7;                         // side girder centre z, top
  const XL = 1300, XD = 420;                        // viaduct extent, detailed extent
  const XO = -120, OH = 8;                          // sunken overlook centre x, half length
  const inZone = x => Math.abs(x - XO) < OH + 0.5;
  const CS = []; for (let k = -15; k <= 15; k++) CS.push({ x: -120 + 80 * k, w: k === 0 ? 24 : 14 });
  const WH = { x0: 50, x1: 110 };                   // warehouse the line runs through
  const zc = x => -1.4 + 0.8 * Math.sin(x / 41);    // walkway centre line
  const UL = 3, NU = Math.round(2 * XD / UL), NJ = 27, ZJ = j => -4.45 + 0.33 * (j + 0.5);
  const paved = (j, u) => {
    if (u < 0 || u >= NU) return false;
    const xm = -XD + UL * (u + 0.5); if (inZone(xm)) return false;
    const d = Math.abs(ZJ(j) - zc(xm)); if (d < 1.5) return true; if (d > 3.0) return false;
    return h2(j, u) < (3.0 - d) / 1.5;
  };
  const RAIL_NEW = [[-62, -22], [100, 182], [-262, -200], [230, 300]], ZR = 2.6;
  const GX = -10, GS = 0.7;                          // Gus's final spot, Gus scale
  const occB = [];                                   // static camera no-go boxes [x0,y0,z0,x1,y1,z1]
  // subdivided boxes / split ranges: very long triangles crack and drop out in the software rasteriser
  const SB = (w, h, d) => new THREE.BoxGeometry(w, h, d, Math.max(1, Math.ceil(w / 40)), 1, Math.max(1, Math.ceil(d / 40)));
  const split = (a, b, L) => { const n = Math.max(1, Math.ceil((b - a) / L)), out = []; for (let i = 0; i < n; i++) out.push([a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); return out; };

  // ---------------- materials / textures ----------------
  const winTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 4; x < w; x += 15) { g.fillStyle = 'rgba(50,55,65,0.26)'; g.fillRect(x, y, 9, 8); } });
  const brickTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(60,40,30,0.06)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1);
    for (let y = 16; y < h; y += 40) for (let x = 10; x < w; x += 30) { g.fillStyle = 'rgba(45,45,55,0.32)'; g.fillRect(x, y, 14, 20); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - 2, y + 20, 18, 3); }
  });
  const girderTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(0, 0, 5, h); g.fillRect(0, 6, w, 3); g.fillRect(0, h - 9, w, 3); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 12; y < h - 10; y += 8) g.fillRect(14, y, 2, 2); });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x55605a, roughness: 0.75, metalness: 0.25 });
  const girderMat = new THREE.MeshStandardMaterial({ map: girderTex, color: 0x5a6560, roughness: 0.75, metalness: 0.25 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x4c5651, roughness: 0.85, metalness: 0.2 });
  const woodTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,50,30,0.16)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xb58a62, roughness: 0.8 });
  const plankTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2); });

  // ---------------- ground, roads ----------------
  meshBox(scene, SB(2 * XL + 800, 1, 2400), new THREE.MeshStandardMaterial({ map: (() => { const t = concreteTex(3, 196); t.repeat.set(400, 300); return t; })(), color: 0xc2bcb2, roughness: 1 }), [0, -0.5, 0], false);
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x5f6164, roughness: 0.95 });
  meshBox(scene, SB(2 * XL + 800, 0.04, 18), roadMat, [0, 0.02, 0], false);
  CS.forEach(c => meshBox(scene, SB(c.w, 0.04, 2400), roadMat, [c.x, 0.02, 0], false));
  { const dash = []; for (let x = -XL; x < XL; x += 9) dash.push({ p: [x, 0.05, 0], s: [3.5, 0.02, 0.22] }); for (let z = -1100; z < 1100; z += 9) if (Math.abs(z) > 12) dash.push({ p: [XO, 0.05, z], s: [0.22, 0.02, 3.5] }); instBoxes(scene, kit.mat(0xe9e4d8), dash, false); }
  // old street-level freight tracks down the avenue
  for (const dz of [-0.72, 0.72]) for (const [a, b] of split(-XL, XL, 40)) kit.box(scene, [b - a, 0.08, 0.1], 0x6e6258, [(a + b) / 2, 0.02, 2 + dz]);

  // ---------------- buildings (generic, instanced) ----------------
  const blocks = [];
  const rB = rng(23);
  const nearCS = x => CS.some(c => Math.abs(x - c.x) < c.w / 2 + 0.6);
  for (let i = 0; i < CS.length - 1; i++) {
    const xa = CS[i].x + CS[i].w / 2 + 0.6, xb = CS[i + 1].x - CS[i + 1].w / 2 - 0.6;
    for (const side of [-1, 1]) {
      // front row along the line
      if (!(xa < WH.x1 && xb > WH.x0)) {
        let x = xa;
        while (x < xb - 4) {
          const w = Math.min(xb - x, 10 + rB() * 16), d = 16 + rB() * 12, h = 11 + Math.pow(rB(), 1.6) * 30;
          blocks.push({ x: x + w / 2, z: side * (12.6 + d / 2), w: w - 0.4, d, h, c: [0xa8705a, 0xb88a6a, 0x9c6450, 0xc8b49a, 0xb5a28c, 0x8f7a6a, 0xc9c0b0][blocks.length % 7], tank: rB() < 0.3 });
          x += w;
        }
      }
      // back row
      let x = xa;
      while (x < xb - 4) {
        const w = Math.min(xb - x, 14 + rB() * 18), d = 24 + rB() * 10, far = Math.abs(x) > 160;
        const h = 18 + Math.pow(rB(), 1.8) * (far ? 90 : 55) + (far && rB() < 0.08 ? 70 : 0);
        blocks.push({ x: x + w / 2, z: side * (46 + d / 2), w: w - 0.6, d, h, c: [0xc4beb2, 0xb8c2c8, 0xbfa58c, 0xd6d0c4, 0xa98a72, 0xcfd4d6][blocks.length % 6], tank: rB() < 0.15 });
        x += w;
      }
    }
  }
  // far city
  for (let x = -XL; x < XL; x += 36) for (const side of [-1, 1]) for (let zz = 120; zz < 700; zz += 36) {
    if (rB() > 0.8) continue;
    const cx = x + rB() * 10, cz = side * (zz + rB() * 10);
    if (nearCS(cx) || nearCS(cx + 10) || nearCS(cx - 10)) continue;
    const h = 20 + Math.pow(rB(), 2.2) * 150;
    blocks.push({ x: cx, z: cz, w: 16 + rB() * 10, d: 16 + rB() * 10, h, c: [0xc9cdd1, 0xbfc6cc, 0xd6d0c4, 0xb8c2c8, 0xc4beb2][blocks.length % 5] });
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 }), blocks.map(o => ({ p: [o.x, o.h / 2, o.z], s: [o.w, o.h, o.d], c: o.c })));
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), blocks.map(o => ({ p: [o.x, o.h + 0.3, o.z], s: [o.w + 0.4, 0.6, o.d + 0.4], c: 0x8a817a })), false);
  // rooftop water tanks
  { const tanks = blocks.filter(o => o.tank);
    instBoxes(scene, kit.mat(0x6a5a4c), tanks.map(o => ({ p: [o.x + o.w * 0.2, o.h + 2.6, o.z], s: [2.6, 3.2, 2.6] })), true, new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
    instBoxes(scene, kit.mat(0x4e4a46), tanks.map(o => ({ p: [o.x + o.w * 0.2, o.h + 4.6, o.z], s: [2.8, 0.9, 2.8] })), true, new THREE.ConeGeometry(0.5, 1, 10));
    instBoxes(scene, kit.mat(0x4e4a46), tanks.map(o => ({ p: [o.x + o.w * 0.2, o.h + 0.6, o.z], s: [2.2, 1.2, 2.2] })), false); }
  blocks.forEach(o => occB.push([o.x - o.w / 2 - 1, -5, o.z - o.d / 2 - 1, o.x + o.w / 2 + 1, o.h + 6, o.z + o.d / 2 + 1]));

  // ---------------- warehouse straddling the line ----------------
  const whMat = new THREE.MeshStandardMaterial({ map: brickTex, color: 0x9a5e48, roughness: 0.9 });
  const whBox = (x0, x1, y0, y1, z0, z1) => { const m = new THREE.Mesh(uvBox(x1 - x0, y1 - y0, z1 - z0, 6, 6), whMat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m); occB.push([x0 - 0.5, y0 - 0.4, z0 - 0.5, x1 + 0.5, y1 + 0.4, z1 + 0.5]); return m; };
  whBox(WH.x0, WH.x1, 0, 7, -28, -12); whBox(WH.x0, WH.x1, 0, 7, 12, 28);
  whBox(WH.x0, WH.x1, 7, 16, -28, -6.2); whBox(WH.x0, WH.x1, 7, 16, 10.2, 28);
  whBox(WH.x0, WH.x1, 16, 32, -28, 28);
  kit.box(scene, [WH.x1 - WH.x0, 0.5, 24], 0x6e5a4e, [(WH.x0 + WH.x1) / 2, 6.5, 0]);
  occB.push([WH.x0 - 0.5, 6.2, -12.5, WH.x1 + 0.5, 7.1, 12.5]);
  kit.box(scene, [WH.x1 - WH.x0, 2.0, 4.9], 0x8d8378, [(WH.x0 + WH.x1) / 2, 7.0, 7.65]);           // loading platform (top 9.0)
  occB.push([WH.x0, 6.5, 5.2, WH.x1, 9.3, 10.2]);
  kit.box(scene, [WH.x1 - WH.x0 + 1, 1.2, 57], 0x6a4a3c, [(WH.x0 + WH.x1) / 2, 32, 0]);            // cornice
  { const st = []; const rS = rng(5); for (let n = 0; n < 9; n++) st.push({ p: [WH.x0 + 4 + n * 6.2, 9.0 + 0.6, 8.8 + rS() * 0.6], s: [1.6, 1.2, 1.4], c: [0xb08a5a, 0x9a7a52, 0xc29a68][n % 3] });
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), st); }

  // ---------------- the viaduct ----------------
  const via = new THREE.Group(); scene.add(via);
  const colsL = [];
  for (let x = -XL; x <= XL; x += 15) { if (CS.some(c => Math.abs(x - c.x) < c.w / 2 + 2)) continue; colsL.push(x); }
  instBoxes(via, steelMat, colsL.flatMap(x => [{ p: [x, PT / 2, -4.2], s: [0.7, PT, 0.7] }, { p: [x, PT / 2, 4.2], s: [0.7, PT, 0.7] }]));
  instBoxes(via, steelMat, colsL.map(x => ({ p: [x, PT - 0.4, 0], s: [0.7, 0.8, 9.6] })));
  colsL.forEach(x => occB.push([x - 0.9, -1, -5.0, x + 0.9, PT, -3.4], [x - 0.9, -1, 3.4, x + 0.9, PT, 5.0]));
  // deck plate, fill, girders (split around the overlook hole on +z side)
  const segs = [[-XL, XO - OH], [XO + OH, XL]];
  segs.forEach(([a, b]) => meshBox(via, SB(b - a, FB - PT, 10.3), plateMat, [(a + b) / 2, (PT + FB) / 2, 0]));
  meshBox(via, new THREE.BoxGeometry(2 * OH, FB - PT, 3.75), plateMat, [XO, (PT + FB) / 2, -3.275]);
  const gird = (a0, b0, z) => split(a0, b0, 40).forEach(([a, b]) => { const m = new THREE.Mesh(uvBox(b - a, GH - 7.0, 0.5, 1.6, GH - 7.0), girderMat); m.position.set((a + b) / 2, (7.0 + GH) / 2, z); m.castShadow = m.receiveShadow = true; via.add(m); });
  gird(-XL, XL, -GZ); segs.forEach(([a, b]) => gird(a, b, GZ));
  // railings
  { const posts = []; for (let x = -XL; x < XL; x += 2) for (const s of [-1, 1]) if (!(s > 0 && Math.abs(x - XO) < OH)) posts.push({ p: [x, GH + 0.3, s * 4.75], s: [0.06, 0.6, 0.06] });
    instBoxes(via, kit.mat(0x3f4844), posts, false);
    split(-XL, XL, 40).forEach(([a, b]) => kit.box(via, [b - a, 0.07, 0.07], 0x3f4844, [(a + b) / 2, GH + 0.6, -4.75]));
    segs.forEach(([a0, b0]) => split(a0, b0, 40).forEach(([a, b]) => kit.box(via, [b - a, 0.07, 0.07], 0x3f4844, [(a + b) / 2, GH + 0.6, 4.75]))); }
  // transverse steel beams (seen when stripped)
  { const bm = []; for (let x = -XD; x < XD; x += 1.5) { if (inZone(x)) continue; bm.push({ p: [x, FB + 0.15, 0], s: [0.25, 0.3, 9.3] }); }
    for (const z of [-2.6, 0, 2.6]) segs.forEach(([a0, b0]) => split(Math.max(a0, -XD), Math.min(b0, XD), 30).forEach(([a, b]) => bm.push({ p: [(a + b) / 2, FB + 0.1, z], s: [b - a, 0.2, 0.3] })));
    instBoxes(via, steelMat, bm, false); }
  // fill (ballast -> soil). Geometry base at y=0 so it can sink.
  const fillMat = new THREE.MeshStandardMaterial({ map: concreteTex(7, 170), color: 0x9a8e80, roughness: 1 });
  const fillFarMat = new THREE.MeshStandardMaterial({ map: concreteTex(8, 170), color: 0x9a8e80, roughness: 1 });
  const fills = [];
  const mkFill = (a, b, z0, z1, m) => { const g = SB(b - a, FT - FB, z1 - z0).translate(0, (FT - FB) / 2, 0); const f = new THREE.Mesh(g, m); f.position.set((a + b) / 2, FB, (z0 + z1) / 2); f.receiveShadow = true; via.add(f); fills.push(f); return f; };
  mkFill(-XD, XO - OH, -4.65, 4.65, fillMat); mkFill(XO + OH, XD, -4.65, 4.65, fillMat);
  mkFill(-XL, -XD, -4.65, 4.65, fillFarMat); mkFill(XD, XL, -4.65, 4.65, fillFarMat);
  mkFill(XO - OH, XO + OH, -4.65, -1.4, fillMat);
  const patch = mkFill(XO - OH, XO + OH, -1.4, 4.65, fillMat);     // covers the overlook hole before the park
  const COL = { ballast: new THREE.Color(0x9a8e80), soil: new THREE.Color(0x8a7c66), farPark: new THREE.Color(0x86955f) };

  // ---------------- old rails + ties (freight era) ----------------
  const tieGeo = new THREE.BoxGeometry(1, 1, 1);
  const oldTies = [], oldRails = [];
  for (const c of [-2, 2]) {
    for (let x = -XD; x < XD; x += 0.9) oldTies.push({ x, z: c });
    for (let x = -XD; x < XD; x += 30) for (const dz of [-0.72, 0.72]) oldRails.push({ x: x + 15, z: c + dz });
  }
  const tieIM = new THREE.InstancedMesh(tieGeo, kit.mat(0x6a5646), oldTies.length); tieIM.frustumCulled = false; tieIM.receiveShadow = true; via.add(tieIM);
  const railIM = new THREE.InstancedMesh(tieGeo, kit.mat(0x7c6656, { metalness: 0.3 }), oldRails.length); railIM.frustumCulled = false; railIM.castShadow = true; via.add(railIM);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const setOld = (lift, k) => {
    oldTies.forEach((o, i) => { if (k < 0.01) { tieIM.setMatrixAt(i, ZERO); return; } _o.position.set(o.x, FT + 0.07 + lift * (0.6 + h2(i, 3)), o.z); _o.rotation.set(0, 0, 0); _o.scale.set(0.26 * k, 0.14, 2.5 * k); _o.updateMatrix(); tieIM.setMatrixAt(i, _o.matrix); });
    oldRails.forEach((o, i) => { if (k < 0.01) { railIM.setMatrixAt(i, ZERO); return; } _o.position.set(o.x, FT + 0.22 + lift * (0.8 + h2(i, 4)), o.z); _o.rotation.set(0, 0, 0); _o.scale.set(30 * k, 0.15, 0.09); _o.updateMatrix(); railIM.setMatrixAt(i, _o.matrix); });
    tieIM.instanceMatrix.needsUpdate = railIM.instanceMatrix.needsUpdate = true;
  };
  // new decorative rails in the beds (park)
  const nTies = [], nRails = [];
  RAIL_NEW.forEach(([a, b]) => { for (let x = a; x < b; x += 0.9) nTies.push({ x }); for (const dz of [-0.72, 0.72]) split(a, b, 20).forEach(([a1, b1]) => nRails.push({ a: a1, b: b1, z: ZR + dz, sd: dz > 0 ? 1 : 0 })); });
  const nTieIM = new THREE.InstancedMesh(tieGeo, kit.mat(0x6f5a48), nTies.length); nTieIM.frustumCulled = false; nTieIM.receiveShadow = true; via.add(nTieIM);
  const nRailIM = new THREE.InstancedMesh(tieGeo, kit.mat(0x7a6454, { metalness: 0.3 }), nRails.length); nRailIM.frustumCulled = false; nRailIM.castShadow = true; via.add(nRailIM);
  const setNew = k => {
    nTies.forEach((o, i) => { const kk = clamp(k * 1.6 - h2(i, 7) * 0.6); if (kk < 0.01) { nTieIM.setMatrixAt(i, ZERO); return; } _o.position.set(o.x, FT + 0.07 + (1 - ease.out(kk)) * 3, ZR); _o.rotation.set(0, 0, 0); _o.scale.set(0.26, 0.14, 2.5); _o.updateMatrix(); nTieIM.setMatrixAt(i, _o.matrix); });
    nRails.forEach((o, i) => { const kk = clamp(k * 1.4 - 0.3 * o.sd); if (kk < 0.01) { nRailIM.setMatrixAt(i, ZERO); return; } _o.position.set((o.a + o.b) / 2, FT + 0.22 + (1 - ease.out(kk)) * 4, o.z); _o.rotation.set(0, 0, 0); _o.scale.set(o.b - o.a, 0.15, 0.09); _o.updateMatrix(); nRailIM.setMatrixAt(i, _o.matrix); });
    nTieIM.instanceMatrix.needsUpdate = nRailIM.instanceMatrix.needsUpdate = true;
  };

  // ---------------- wild self-sown meadow ----------------
  const tuftGeo = new THREE.ConeGeometry(0.2, 1, 5).translate(0, 0.5, 0);
  const flowerGeo = new THREE.IcosahedronGeometry(0.09, 0);
  const rWd = rng(61), wild = [];
  for (let n = 0; n < 5200; n++) { const x = -XD + rWd() * 2 * XD; if (inZone(x)) continue; wild.push({ x, z: -4.4 + rWd() * 8.8, h: 0.3 + rWd() * 0.55, w: 0.7 + rWd() * 0.8, r: rWd(), fl: rWd() < 0.16 }); }
  const wildIM = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), wild.length); wildIM.frustumCulled = false; wildIM.castShadow = false; wildIM.receiveShadow = true; via.add(wildIM);
  const wildF = wild.filter(o => o.fl);
  const wildFIM = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), wildF.length); wildFIM.frustumCulled = false; via.add(wildFIM);
  { const c = new THREE.Color(); wild.forEach((o, i) => wildIM.setColorAt(i, c.set([0x939a60, 0xa3a06a, 0x88935a, 0x9c9a70, 0x8b9a62][i % 5]))); wildIM.instanceColor.needsUpdate = true;
    wildF.forEach((o, i) => wildFIM.setColorAt(i, c.set([0xd9c27a, 0xc6a6bc, 0xe2dcc8, 0xd8b27a][i % 4]))); wildFIM.instanceColor.needsUpdate = true; }
  let wildKey = '';
  const setWild = (kf, key) => {
    if (key === wildKey) return; wildKey = key;
    let fi = 0;
    wild.forEach((o, i) => {
      const k = kf(o);
      if (k < 0.01) { wildIM.setMatrixAt(i, ZERO); if (o.fl) wildFIM.setMatrixAt(fi++, ZERO); return; }
      _o.position.set(o.x, FT, o.z); _o.rotation.set(0, o.r * 6, 0); _o.scale.set(o.w * k, o.h * k, o.w * k); _o.updateMatrix(); wildIM.setMatrixAt(i, _o.matrix);
      if (o.fl) { _o.position.set(o.x, FT + o.h * k, o.z); _o.scale.setScalar(k); _o.updateMatrix(); wildFIM.setMatrixAt(fi++, _o.matrix); }
    });
    wildIM.instanceMatrix.needsUpdate = wildFIM.instanceMatrix.needsUpdate = true;
  };

  // ---------------- naive version: flat slab + potted trees ----------------
  const slabs = []; for (let x = -XD; x < XD; x += 10) if (!inZone(x + 5) && !inZone(x) && !inZone(x + 10)) slabs.push({ x: x + 5 });
  const slabIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: concreteTex(11, 205), color: 0xbdbab4, roughness: 0.95 }), slabs.length); slabIM.frustumCulled = false; slabIM.receiveShadow = true; via.add(slabIM);
  const pots = []; for (let x = -XD + 3; x < XD; x += 7) if (!inZone(x)) for (const z of [-3.4, 3.4]) pots.push({ x, z });
  const potIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.42, 1, 10).translate(0, 0.5, 0), kit.mat(0x8f8a84), pots.length);
  const potCrIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x6f9a52, roughness: 1, flatShading: true }), pots.length);
  const potTrIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 1, 5).translate(0, 0.5, 0), kit.mat(0x6b4f36), pots.length);
  [potIM, potCrIM, potTrIM].forEach(m => { m.frustumCulled = false; m.castShadow = true; via.add(m); });
  let naiveKey = '';
  const setNaive = (slabK, potK, fly, key) => {
    if (key === naiveKey) return; naiveKey = key;
    slabs.forEach((o, i) => { const k = slabK(o.x); if (k < 0.01 || fly >= 0.99) { slabIM.setMatrixAt(i, ZERO); return; } _o.position.set(o.x, FT + 0.1 * k + fly * 6 * (0.6 + h2(i, 9)), 0); _o.rotation.set(fly * (h2(i, 1) - 0.5), 0, fly * (h2(i, 2) - 0.5)); _o.scale.set(10.02 * (1 - fly), 0.2 * k, 9.3 * Math.max(0.05, k) * (1 - fly)); _o.updateMatrix(); slabIM.setMatrixAt(i, _o.matrix); });
    pots.forEach((o, i) => {
      const k = potK(o.x); if (k < 0.01 || fly >= 0.99) { potIM.setMatrixAt(i, ZERO); potCrIM.setMatrixAt(i, ZERO); potTrIM.setMatrixAt(i, ZERO); return; }
      const y = FT + 0.2 + (1 - k) * 6 + fly * 9 * (0.5 + h2(i, 5)), s = 1 - fly;
      _o.rotation.set(0, 0, 0);
      _o.position.set(o.x, y, o.z); _o.scale.set(s, 0.8 * s, s); _o.updateMatrix(); potIM.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x, y + 0.8 * s, o.z); _o.scale.set(s, 1.3 * s, s); _o.updateMatrix(); potTrIM.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x, y + 2.6 * s, o.z); _o.scale.set(1.05 * s, 1.1 * s, 1.05 * s); _o.updateMatrix(); potCrIM.setMatrixAt(i, _o.matrix);
    });
    [slabIM, potIM, potCrIM, potTrIM].forEach(m => m.instanceMatrix.needsUpdate = true);
  };

  // ---------------- park: comb planks ----------------
  const plankL = [], tipL = [];
  for (let j = 0; j < NJ; j++) for (let u = 0; u < NU; u++) {
    if (!paved(j, u)) continue;
    const x0 = -XD + UL * u, z = ZJ(j);
    plankL.push({ x: x0 + UL / 2, z, c: h2(j, u) });
    const core = Math.abs(z - zc(x0 + UL / 2)) < 1.5;
    if (!core && !paved(j, u + 1) && u + 1 < NU && !inZone(x0 + UL + 1)) tipL.push({ x: x0 + UL, z, dir: 1, c: h2(u, j) });
    if (!core && !paved(j, u - 1) && u > 0 && !inZone(x0 - 1)) tipL.push({ x: x0, z, dir: -1, c: h2(u, j) });
  }
  const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, color: 0xb9b4aa, roughness: 0.95 });
  const plankIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plankMat, plankL.length); plankIM.frustumCulled = false; plankIM.receiveShadow = true; via.add(plankIM);
  const tipShape = new THREE.Shape(); tipShape.moveTo(0, -0.145); tipShape.lineTo(1.3, -0.03); tipShape.lineTo(1.3, 0.03); tipShape.lineTo(0, 0.145); tipShape.lineTo(0, -0.145);
  const tipGeo = new THREE.ExtrudeGeometry(tipShape, { depth: 0.15, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.15, 0);
  const tipIM = new THREE.InstancedMesh(tipGeo, plankMat, tipL.length); tipIM.frustumCulled = false; tipIM.receiveShadow = true; via.add(tipIM);
  { const c = new THREE.Color(); plankL.forEach((o, i) => plankIM.setColorAt(i, c.setScalar(0.94 + o.c * 0.06))); tipL.forEach((o, i) => tipIM.setColorAt(i, c.setScalar(0.94 + o.c * 0.06))); plankIM.instanceColor.needsUpdate = tipIM.instanceColor.needsUpdate = true; }
  let plankKey = '';
  const setPlanks = (kf, key) => {
    if (key === plankKey) return; plankKey = key;
    plankL.forEach((o, i) => { const k = kf(o.x, o.c); if (k < 0.01) { plankIM.setMatrixAt(i, ZERO); return; } _o.position.set(o.x, FT + 0.075 + (1 - k) * 2.5, o.z); _o.rotation.set(0, 0, 0); _o.scale.set(UL - 0.05, 0.15, 0.3); _o.updateMatrix(); plankIM.setMatrixAt(i, _o.matrix); });
    tipL.forEach((o, i) => { const k = kf(o.x, o.c); if (k < 0.01) { tipIM.setMatrixAt(i, ZERO); return; } _o.position.set(o.x + o.dir * 0.02, FT + (1 - k) * 2.5, o.z); _o.rotation.set(0, o.dir > 0 ? 0 : Math.PI, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); tipIM.setMatrixAt(i, _o.matrix); });
    plankIM.instanceMatrix.needsUpdate = tipIM.instanceMatrix.needsUpdate = true;
  };
  // plain walkway beside the overlook hole
  { const tx = plankTex.clone(); tx.needsUpdate = true; tx.repeat.set(2 * OH / 3, 10);
    const pw = meshBox(via, new THREE.BoxGeometry(2 * OH, 0.15, 3.25), new THREE.MeshStandardMaterial({ map: tx, color: 0xb9b4aa, roughness: 0.95 }), [XO, FT + 0.075, -3.025], false); pw.userData.park = true; }

  // ---------------- park: planting ----------------
  const freeBed = (x, z) => {
    if (inZone(x) || Math.abs(z) > 4.45) return false;
    const j = Math.floor((z + 4.45) / 0.33);
    for (const dx of [-0.9, 0, 0.9]) { const u = Math.floor((x + dx + XD) / UL); if (paved(j, u)) return false; }
    return true;
  };
  const rP = rng(83), park = [];
  for (let n = 0; n < 16000 && park.length < 6500; n++) { const x = -XD + rP() * 2 * XD, z = -4.4 + rP() * 8.8; if (!freeBed(x, z)) continue; if (RAIL_NEW.some(([a, b]) => x > a && x < b && Math.abs(z - ZR) < 1.0) && rP() < 0.6) continue; park.push({ x, z, h: 0.35 + rP() * 0.5, w: 0.7 + rP() * 0.9, r: rP(), fl: rP() < 0.22 }); }
  const parkIM = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), park.length); parkIM.frustumCulled = false; parkIM.receiveShadow = true; via.add(parkIM);
  const parkF = park.filter(o => o.fl);
  const parkFIM = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), parkF.length); parkFIM.frustumCulled = false; via.add(parkFIM);
  const trees = [];
  for (let x = -XD + 5; x < XD; x += 9) { if (inZone(x)) continue; const z = 3.6 + rP() * 0.6, xx = x + rP() * 4; if (Math.abs(xx - GX) < 9 || (xx > 135 && xx < 175)) continue; if (rP() < 0.45) continue; trees.push({ x: xx, z, h: 3.2 + rP() * 1.6, r: rP() }); }
  const trTrIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.11, 1, 5).translate(0, 0.5, 0), kit.mat(0xd8d2c4), trees.length);
  const trCrIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), trees.length);
  [trTrIM, trCrIM].forEach(m => { m.frustumCulled = false; m.castShadow = true; via.add(m); });
  { const c = new THREE.Color();
    park.forEach((o, i) => parkIM.setColorAt(i, c.set([0x8fa262, 0x9fae6c, 0x86985a, 0xa7a774, 0x94a46a, 0xb0a878][i % 6]))); parkIM.instanceColor.needsUpdate = true;
    parkF.forEach((o, i) => parkFIM.setColorAt(i, c.set([0xc9a0b8, 0xb9a3d0, 0xd8c486, 0xe0d8c8, 0xc99a7a][i % 5]))); parkFIM.instanceColor.needsUpdate = true;
    trees.forEach((o, i) => trCrIM.setColorAt(i, c.set([0x7fa25a, 0x8fae66, 0x739a52][i % 3]))); trCrIM.instanceColor.needsUpdate = true; }
  let parkKey = '';
  const setPark = (kf, key) => {
    if (key === parkKey) return; parkKey = key;
    let fi = 0;
    park.forEach((o, i) => {
      const k = kf(o.x, o.r);
      if (k < 0.01) { parkIM.setMatrixAt(i, ZERO); if (o.fl) parkFIM.setMatrixAt(fi++, ZERO); return; }
      _o.position.set(o.x, FT, o.z); _o.rotation.set(0, o.r * 6, 0); _o.scale.set(o.w * k, o.h * k, o.w * k); _o.updateMatrix(); parkIM.setMatrixAt(i, _o.matrix);
      if (o.fl) { _o.position.set(o.x, FT + o.h * k, o.z); _o.scale.setScalar(k * 1.1); _o.updateMatrix(); parkFIM.setMatrixAt(fi++, _o.matrix); }
    });
    trees.forEach((o, i) => {
      const k = kf(o.x, o.r * 0.5 + 0.5);
      if (k < 0.01) { trTrIM.setMatrixAt(i, ZERO); trCrIM.setMatrixAt(i, ZERO); return; }
      _o.rotation.set(0, o.r * 6, 0);
      _o.position.set(o.x, FT, o.z); _o.scale.set(k, o.h * 0.7 * k, k); _o.updateMatrix(); trTrIM.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x, FT + o.h * 0.68 * k, o.z); _o.scale.set(o.h * 0.3 * k, o.h * 0.27 * k, o.h * 0.3 * k); _o.updateMatrix(); trCrIM.setMatrixAt(i, _o.matrix);
    });
    [parkIM, parkFIM, trTrIM, trCrIM].forEach(m => m.instanceMatrix.needsUpdate = true);
  };

  // ---------------- sunken overlook ----------------
  const ovl = new THREE.Group(); via.add(ovl);
  const tierTop = z => z < -1.4 ? DY : z < 0 ? 8.4 : z < 1.4 ? 7.7 : z < 2.8 ? 7.0 : z < 4.2 ? 6.3 : 5.8;
  for (let i = 0; i < 4; i++) { const z0 = -1.4 + 1.4 * i, top = 8.4 - 0.7 * i; const m = new THREE.Mesh(uvBox(2 * OH, top - 5.4, 1.4, 1.2, 0.35), woodMat); m.position.set(XO, (5.4 + top) / 2, z0 + 0.7); m.castShadow = m.receiveShadow = true; ovl.add(m); }
  meshBox(ovl, new THREE.BoxGeometry(2 * OH, 0.4, 0.8), woodMat, [XO, 5.6, 4.6]);
  meshBox(ovl, new THREE.BoxGeometry(2 * OH + 0.8, 0.5, 6.6), plateMat, [XO, 5.15, 1.9]);
  for (const s of [-1, 1]) meshBox(ovl, new THREE.BoxGeometry(0.4, GH - 5.0, 6.6), girderMat, [XO + s * (OH + 0.2), (5.0 + GH) / 2, 1.9]);
  meshBox(ovl, new THREE.BoxGeometry(2 * OH + 0.8, 0.45, 0.35), plateMat, [XO, GH - 0.2, 5.05]);
  meshBox(ovl, new THREE.BoxGeometry(2 * OH + 0.8, 0.4, 0.35), plateMat, [XO, 5.8, 5.05]);
  for (let k = 0; k <= 6; k++) kit.box(ovl, [0.16, GH - 6.0, 0.2], 0x3f4844, [XO - OH + k * (2 * OH / 6), 6.0, 5.05]);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2 * OH, GH - 6.0), new THREE.MeshStandardMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false }));
  glass.position.set(XO, (6.0 + GH) / 2, 5.02); glass.rotation.y = Math.PI; ovl.add(glass);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(2 * OH, GH - 6.0), flashMat); flash.position.set(XO, (6.0 + GH) / 2, 4.98); flash.rotation.y = Math.PI; ovl.add(flash);
  // visitors seated on the tiers
  const sitters = [[XO - 6, 0.7], [XO - 4.3, 0.7], [XO + 5.8, -0.7], [XO - 5.2, 3.5], [XO + 6.2, 3.5], [XO - 2.4, 2.1], [XO + 4.4, 2.1]];
  sitters.forEach(([x, z], n) => { const p = kit.person(ovl, [x, tierTop(z), z], 0.95); p.scale.y = 0.62; p.rotation.y = Math.PI; p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); });

  // ---------------- rolling loungers on the sundeck ----------------
  const loungers = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); via.add(g);
    kit.box(g, [2.0, 0.12, 0.8], null, [0, 0.42, 0], { material: woodMat });
    const back = kit.box(g, [0.9, 0.1, 0.8], null, [0, 0, 0], { material: woodMat, center: true }); back.position.set(-0.85, 0.8, 0); back.rotation.z = -0.75;
    kit.box(g, [1.9, 0.25, 0.1], 0x6a5a4a, [0, 0.18, 0.36]); kit.box(g, [1.9, 0.25, 0.1], 0x6a5a4a, [0, 0.18, -0.36]);
    for (const dx of [-0.75, 0.75]) for (const dz of [-0.72, 0.72]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), kit.mat(0x3a3a3a)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.13, dz); g.add(w); }
    if (n === 1 || n === 3) { const p = kit.person(g, [0, 0, 0], 0.95); p.rotation.z = Math.PI / 2 - 0.35; p.position.set(0.85, 0.75, 0); p.children[0].material = kit.mat([0xd9a05a, 0x5f9a74][n % 3 ? 0 : 1]); }
    g.visible = false; loungers.push({ g, x0: 141 + n * 5.2, ph: n * 1.7 });
  }

  // ---------------- trains ----------------
  const trainMats = [];
  const tm = c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0.15, transparent: true, opacity: 1 }); trainMats.push(m); return m; };
  const train = new THREE.Group(); scene.add(train);
  const TL = { loco: tm(0x3f4a44), cab: tm(0x2f3633), dark: tm(0x1e2224), box1: tm(0x8a4f3a), box2: tm(0x6f5a48), flat: tm(0x4a4440), crate: tm(0xc19a62), lamp: new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffd070, emissiveIntensity: 1.2, transparent: true }) };
  trainMats.push(TL.lamp);
  const tb = (p, s, m, c) => { const b = kit.box(train, s, null, p, { material: m }); return b; };
  tb([-7, 1.0, 0], [14, 0.6, 3], TL.dark); tb([-5.0, 1.6, 0], [9, 2.4, 2.4], TL.loco); tb([-11.6, 1.6, 0], [4, 3.2, 3], TL.cab); tb([-11.6, 4.8, 0], [4.4, 0.3, 3.2], TL.dark);
  tb([-9.55, 3.2, 0], [0.12, 1.0, 2.4], TL.dark); tb([0.05, 2.6, 0], [0.2, 0.5, 0.6], TL.lamp);
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.25, 12);
  const wheel = (x) => { for (const s of [-1, 1]) { const w = new THREE.Mesh(wheelGeo, TL.dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, s * 1.25); train.add(w); } };
  [-2, -4, -10, -12].forEach(wheel);
  const crates = [];
  for (let k = 0; k < 4; k++) {
    const xs = -15 - 13 * k;
    tb([xs - 6, 1.0, 0], [12, 0.5, 3], TL.dark); [xs - 1.5, xs - 3, xs - 9, xs - 10.5].forEach(wheel);
    if (k === 0) { tb([xs - 6, 1.5, 0], [12, 0.25, 3], TL.flat); for (let c = 0; c < 3; c++) { const cr = tb([xs - 2.6 - c * 3.4, 1.75, 0], [2.4, 1.7, 2.4], TL.crate); crates.push({ m: cr, x: xs - 2.6 - c * 3.4, y: cr.position.y }); } }
    else { tb([xs - 6, 1.5, 0], [12, 3.2, 3], k % 2 ? TL.box1 : TL.box2); tb([xs - 6, 4.7, 0], [12.2, 0.2, 3.1], TL.dark); tb([xs - 6, 2.0, 1.52], [2.4, 2.4, 0.05], TL.dark); }
  }
  const TRAIN_LEN = 66;

  // ---------------- horse rider ----------------
  const horse = new THREE.Group(); scene.add(horse);
  const hM = kit.mat(0x6b4a36), hD = kit.mat(0x3a2a20);
  kit.box(horse, [2.0, 0.9, 0.75], null, [0, 0.95, 0], { material: hM });
  const neck = kit.box(horse, [0.5, 1.1, 0.45], null, [0, 0, 0], { material: hM, center: true }); neck.position.set(0.95, 2.1, 0); neck.rotation.z = -0.55;
  const hHead = kit.box(horse, [0.8, 0.35, 0.35], null, [0, 0, 0], { material: hM, center: true }); hHead.position.set(1.45, 2.5, 0); hHead.rotation.z = -0.4;
  kit.box(horse, [0.2, 0.7, 0.2], null, [0, 0, 0], { material: hD, center: true }).position.set(-1.05, 1.5, 0);
  const hLegs = [];
  for (const [dx, dz] of [[0.8, 0.25], [0.8, -0.25], [-0.8, 0.25], [-0.8, -0.25]]) { const piv = new THREE.Group(); piv.position.set(dx, 1.0, dz); horse.add(piv); kit.box(piv, [0.16, 1.0, 0.16], null, [0, -1.0, 0], { material: hD }); hLegs.push(piv); }
  const rider = kit.person(horse, [-0.15, 1.75, 0], 0.85); rider.children[0].material = kit.mat(0x5a6a7a);
  const lantern = kit.box(horse, [0.22, 0.3, 0.22], null, [0.45, 2.45, 0.42], { material: new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffc860, emissiveIntensity: 1.3 }) });
  // pedestrians hurrying off the tracks
  const dodgers = []; for (let n = 0; n < 5; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x7a6a5a, 0x4a5a6a, 0x8a5a4a, 0x5a5a5a, 0x6a7a5a][n]); dodgers.push({ p, dx: 15 + n * 2.6, ph: n }); }

  // ---------------- street traffic ----------------
  const truck = (c) => { const g = new THREE.Group(); kit.box(g, [2.0, 2.0, 2.2], c, [-0.2, 0.6, 0]); kit.box(g, [0.1, 0.8, 1.9], 0x2d3a46, [0.82, 1.6, 0]); kit.box(g, [6.4, 2.9, 2.4], 0xd8d4cc, [-4.5, 0.6, 0]); for (const x of [-0.3, -3.2, -6.4]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, s * 1.05); g.add(w); } scene.add(g); return g; };
  const vehicles = [];
  for (let n = 0; n < 26; n++) { const dir = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], dir > 0 ? 0 : Math.PI); vehicles.push({ g: c, lane: 'x', z: dir * 6.5, dir, x0: n * 31 + 7, v: 7 + (n % 4) * 1.5, truck: false }); }
  for (let n = 0; n < 10; n++) { const g = truck([0x5f7f9a, 0x9a6a4a, 0x6a8a6a, 0x7a7a8a][n % 4]); g.rotation.y = Math.PI; vehicles.push({ g, lane: 'x', z: -6.5, dir: -1, x0: 26 * n + 14 * 22.11 + 6, v: 14, truck: true }); }
  for (let n = 0; n < 40; n++) { const dir = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[(n + 3) % 7], dir > 0 ? -Math.PI / 2 : Math.PI / 2); vehicles.push({ g: c, lane: 'z', x: XO + (dir > 0 ? -4 : 4), dir, x0: n * 14.5, v: 3.5 + (n % 3) * 0.8, truck: false }); }
  const walkers = []; const rW = rng(44);
  for (let n = 0; n < 50; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); walkers.push({ p, d: n % 2 ? 1 : -1, z: (n % 4 < 2 ? -1 : 1) * (11.6 + rW() * 0.6), x0: rW() * 600, v: 1.1 + rW() * 0.5, ph: rW() * 6 }); }
  const deckWalkers = []; const rDW = rng(45);
  for (let n = 0; n < 34; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][(n + 2) % 6]); deckWalkers.push({ p, d: n % 2 ? 1 : -1, off: (rDW() - 0.5) * 1.4, x0: rDW() * 800, v: 1.0 + rDW() * 0.4, ph: rDW() * 6 }); }
  // the crowd that turns up to keep it
  const crowd = []; const rCr = rng(46);
  for (let n = 0; n < 24; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); const inX = n % 3 === 0; crowd.push({ p, tx: inX ? -45 + rCr() * 10 : -60 + rCr() * 36, tz: inX ? -16.5 + rCr() * 4 : -12.2 + rCr() * 2.6, sx: (n % 2 ? 1 : -1) * (18 + rCr() * 14), ph: rCr() * 6, dl: rCr() * 0.8 }); }

  // ---------------- wrecking crane ----------------
  const crane = new THREE.Group(); scene.add(crane);
  kit.box(crane, [5, 1.4, 7], 0x3a3f47, [0, 0, 0]);
  kit.box(crane, [4.2, 2.6, 4.6], 0xd9973a, [0, 1.4, -0.6]);
  kit.box(crane, [1.6, 1.6, 1.6], 0x2d3a46, [1.4, 2.6, 1.0]);
  const CB0 = V3(0, 3.6, 1.0), CTIP = V3(0, 21, 12);
  const boom = kit.rod(crane, CB0.toArray(), CTIP.toArray(), 0.45, 0xd9973a, { shadow: true });
  const cable = kit.rod(crane, [0, 0, 0], [0, -1, 0], 0.06, 0x333333);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), kit.mat(0x3a3a3a, { metalness: 0.4 })); ball.castShadow = true; crane.add(ball);
  const CRX = -40, CL = 12.5;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const remote = new THREE.Group(); head.add(remote); remote.position.set(0.5, 0.06, 0);
  kit.box(remote, [0.42, 0.07, 0.16], 0x2c2f34, [0.12, 0, 0]);
  for (let k = 0; k < 3; k++) kit.box(remote, [0.05, 0.03, 0.05], [0x7ac0e8, 0xf2c14e, 0x8ad08a][k], [0.22 - k * 0.09, 0.07, 0]);
  const GO = { x: XO + 1.5 };
  const hopPts = [[-2.6, DY], [-0.7, 8.4], [0.7, 7.7], [2.1, 7.0]];
  const GF = V3(GX, DY, zc(GX));

  // ---------------- HUD ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    nine: wAt(/^nine/i, 0, 2.4),
    freight: wAt(/^freight/i, 1, T0(1) + 0.9), dangerous: wAt(/^dangerous/i, 2, T0(2) + 1.3), horse: wAt(/^horse/i, 2, T0(2) + 2.8),
    n1934: wAt(/^nineteen/i, 3, T0(3) + 0.8), viaduct: wAt(/^viaduct/i, 3, T0(3) + 2.6),
    warehouses: wAt(/^warehouse/i, 4, T0(4) + 1.2), inside: wAt(/^inside/i, 4, T1(4) - 1.2),
    trucks: wAt(/^trucks/i, 5, T0(5) + 0.9), n1980: wAt(/^nineteen/i, 5, T1(5) - 1.3),
    abandoned: wAt(/^abandon/i, 6, T0(6) + 0.6), seeded: wAt(/^seeded/i, 6, T0(6) + 2.6),
    torn: wAt(/^torn/i, 7, T0(7) + 0.7), save: wAt(/^save/i, 7, T1(7) - 0.5),
    pave: wAt(/^pave/i, 8, T0(8) + 1.0), buries: wAt(/^buries/i, 8, T1(8) - 1.6),
    steel: wAt(/^steel/i, 9, T0(9) + 1.6), rails: wAt(/^rails/i, 9, T1(9) - 1.4),
    planks: wAt(/^planks/i, 10, T0(10) + 2.2), comb: wAt(/^comb/i, 10, T1(10) - 0.6),
    teeth: wAt(/^teeth/i, 11, T0(11) + 0.3), blend: wAt(/^blend/i, 11, T1(11) - 0.8),
    copies: wAt(/^copies/i, 12, T0(12) + 0.5), five: wAt(/^five/i, 12, T1(12) - 1.6),
    sunken: wAt(/^sunken/i, 13, T0(13) + 1.0), window: wAt(/^window/i, 13, T1(13) - 1.2),
    loungers: wAt(/^lounger/i, 14, T0(14) + 1.0), railsL: wAt(/^rails/i, 14, T1(14) - 0.5),
    remote: wAt(/^remote/i, 15, T0(15) + 2.4), channel: wAt(/^channel/i, 15, T1(15) - 0.5),
    click: wAt(/^click/i, 16, T0(16) + 0.3), traffic: wAt(/^traffic/i, 16, T0(16) + 1.6),
    two: wAt(/^two/i, 17, T0(17) + 1.2), worldwide: wAt(/^worldwide/i, 17, T1(17) - 0.8),
  };
  Hh(lbl('9 M ABOVE THE STREET', YEL), Math.max(wn.nine - 0.1, 2.0), T0(1), 0, YA, 0.1);
  Hh(lbl('STREET TRAINS', WRM), wn.freight - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('DANGER!', ORG), wn.dangerous - 0.1, T0(3), 0, YA, 0.13);
  Hh(lbl('HORSE RIDER AHEAD', WRM), wn.horse - 0.1, T0(3), 0, YB, 0.09);
  Hh(lbl('1934', YEL), wn.n1934 - 0.1, T0(4), 0, YA, 0.15);
  Hh(lbl('STEEL VIADUCT', WRM), wn.viaduct - 0.2, T0(4), 0, YB, 0.1);
  Hh(lbl('THROUGH WAREHOUSES', YEL), wn.warehouses - 0.1, T0(5), 0, YA, 0.1);
  Hh(lbl('UNLOAD INSIDE', WRM), wn.inside - 0.2, T0(5), 0, YB, 0.1);
  Hh(lbl('TRUCKS TAKE OVER', ORG), wn.trucks - 0.1, T0(6), 0, YA, 0.1);
  Hh(lbl('LAST TRAIN: 1980', YEL), wn.n1980 - 0.1, T0(6), 0, YB, 0.11);
  Hh(lbl('ABANDONED', WRM), wn.abandoned - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('SELF-SOWN', GRN), wn.seeded - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('TEAR IT DOWN?', ORG), wn.torn - 0.2, T0(8), 0, YA, 0.12);
  Hh(lbl('KEEP IT!', GRN), wn.save - 0.2, T0(8), 0, YB, 0.13);
  Hh(lbl('PLAIN PATH?', WRM), wn.pave - 0.1, T0(9), 0, YA, 0.12);
  Hh(lbl('MEADOW GONE', ORG), wn.buries - 0.1, T0(9), 0, YB, 0.12);
  Hh(lbl('BARE STEEL', WRM), wn.steel - 0.1, T0(10), 0, YA, 0.12);
  Hh(lbl('OLD RAILS RETURN', YEL), wn.rails - 0.1, T0(10), 0, YB, 0.1);
  Hh(lbl('PRECAST PLANKS', WRM), wn.planks - 0.1, T0(11), 0, YA, 0.11);
  Hh(lbl('COMB EDGES', YEL), wn.comb - 0.1, T0(11), 0, YB, 0.12);
  Hh(lbl('PATH + PLANTS', GRN), wn.blend - 0.2, T0(12), 0, YA, 0.12);
  Hh(lbl('COPIES THE WILD', GRN), wn.copies - 0.1, T0(13), 0, YA, 0.11);
  Hh(lbl('≈ 500 PLANT KINDS', YEL), wn.five - 0.1, T0(13), 0, YB, 0.1);
  Hh(lbl('SUNKEN OVERLOOK', YEL), wn.sunken - 0.1, T0(14), 0, YA, 0.11);
  Hh(lbl('WINDOW ON TRAFFIC', WRM), wn.window - 0.1, T0(14), 0, YB, 0.1);
  Hh(lbl('ROLLING LOUNGERS', YEL), wn.loungers - 0.1, T0(15), 0, YA, 0.11);
  Hh(lbl('ON THE OLD RAILS', WRM), wn.railsL - 0.3, T0(15), 0, YB, 0.1);
  Hh(lbl('CHANNEL SURFING', WRM), wn.channel - 0.2, T0(16), 0, YA, 0.11);
  Hh(kit.bubble(scene, 'Worst car chase ever.', [0, 0, 0], 1), wn.traffic - 0.1, T0(17), 0, 1.0, 0.11);
  Hh(lbl('≈ 2.3 KM LONG', YEL), wn.two - 0.1, T0(18), 0, YA, 0.13);
  Hh(lbl('COPIED WORLDWIDE', GRN), wn.worldwide - 0.2, T0(18), 0, YB, 0.1);
  Hh(lbl('THE HIGH LINE'), T0(18) + 0.3, END + 1, 0, 1.3, 0.11);
  Hh(lbl('New York, USA', WRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline helpers ----------------
  const viaK = t => t < T0(SN.street) ? 1 : t < T0(SN.lift) ? 0 : prog(t, wn.n1934 - 0.4, 2.2, ease.inOut);
  const trainFront = t => {
    if (t < T0(SN.lift)) return -70 + 4.4 * (t - T0(SN.street));
    if (t < T0(SN.unload)) return -70 + 4.4 * (T0(SN.lift) - T0(SN.street)) + 7 * ease.out(clamp((t - T0(SN.lift)) / D(SN.lift)));
    if (t < T0(SN.trucks)) return lerp(18, 90, ease.out(clamp((t - T0(SN.unload)) / (D(SN.unload) * 0.8))));
    return lerp(6, 52, ease.inOut(clamp((t - T0(SN.trucks)) / D(SN.trucks))));
  };
  const trainOn = t => t >= T0(SN.street) && t < T0(SN.wild);
  const trainY = t => t < T0(SN.lift) ? 0.1 : 0.1 + (FT + 0.3 - 0.1) * viaK(t);
  const T9 = T0(SN.strip), T10 = T0(SN.planks);
  const slabKx = t => x => prog(t, T0(SN.naive) + 0.3 + clamp((40 - x) / 100) * 1.8 + Math.max(0, x - 40) * 0.002, 0.45, ease.out);
  const potKx = t => x => prog(t, wn.pave + 0.6 + clamp((40 - x) / 100) * 1.6 + Math.max(0, x - 40) * 0.002, 0.5, ease.back);
  const wildK = t => {
    if (t < T0(SN.street)) return o => 1;
    if (t < T0(SN.wild)) return o => 0;
    if (t < T0(SN.naive)) { const k0 = T0(SN.wild) + 0.2; return o => prog(t, k0 + o.r * 2.2 + Math.abs(o.x + 20) * 0.002, 0.5, ease.back); }
    if (t < T9) { const sk = slabKx(t); return o => 1 - sk(o.x); }
    return o => 0;
  };
  const plankK = t => (x, c) => t < T10 ? 0 : prog(t, T10 + 0.3 + clamp((40 - x) / 80) * 3.0 + Math.max(0, x - 40) * 0.001 + c * 0.25, 0.4, ease.out);
  const parkK = t => (x, r) => {
    if (t < T0(SN.comb)) return 0;
    const a = Math.abs(x + 15) < 26 ? prog(t, T0(SN.comb) + 0.3 + Math.abs(x + 15) * 0.03 + r * 0.6, 0.7, ease.back) : 0;
    const b = prog(t, T0(SN.plant) + 0.2 + Math.min(Math.abs(x + 40) / 45, 2.6) + r * 0.5, 0.8, ease.back);
    return Math.max(a, b);
  };
  const GG1 = T0(SN.gag1), GG2 = T0(SN.gag2);
  const clicks = [wn.channel - 0.05, wn.click - 0.05, wn.click + 0.55, wn.click + 1.1, wn.traffic + 0.7];
  const hopT = [GG1 + 0.35, GG1 + 1.05, GG1 + 1.75];
  const gusGag = t => {
    let i = hopT.filter(h => t >= h).length;
    const P = hopPts[Math.min(i, 3)];
    let z = P[0], y = P[1];
    if (i < 3) { const k = clamp((t - hopT[i]) / 0.42); if (k > 0) { const Q = hopPts[i + 1]; z = lerp(P[0], Q[0], k); y = lerp(P[1], Q[1], k) + Math.sin(k * Math.PI) * 0.55; } }
    return V3(GO.x, y, z);
  };

  // ---------------- per-frame ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  let lastFillKey = '', lastOldKey = '', lastNewKey = '';
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    const aerial = t >= T0(SN.finale) && t < T0(SN.follow);
    scene.fog.near = aerial ? 500 : 240; scene.fog.far = aerial ? 1700 : 900;

    // viaduct
    const vk = viaK(t);
    via.visible = vk > 0.002; via.scale.y = Math.max(0.002, vk);
    const parkOn = t >= T10;
    ovl.visible = parkOn; patch.visible = !parkOn;
    via.children.forEach(c => { if (c.userData.park) c.visible = parkOn; });
    // fill: ballast -> sink (strip) -> soil
    const sink = t >= T9 && t < T10 ? prog(t, T9 + 0.4, 0.8) : t >= T10 ? 1 - prog(t, T10, 0.45, ease.out) : 0;
    const fk = `${sink.toFixed(3)}|${parkOn}`;
    if (fk !== lastFillKey) {
      lastFillKey = fk;
      fills.forEach(f => { f.scale.y = Math.max(0.02, 1 - sink); });
      fillMat.color.copy(parkOn ? COL.soil : COL.ballast); fillFarMat.color.copy(parkOn ? COL.farPark : COL.ballast);
    }
    // old rails: hook, viaduct era until the strip
    const oldOn = t < T0(SN.street) || (t >= T0(SN.lift) && t < T9 + 1.0);
    const lift = t >= T9 ? prog(t, T9 + 0.15, 0.8, ease.in) : 0;
    const ok = !oldOn ? 'off' : lift.toFixed(3);
    if (ok !== lastOldKey) { lastOldKey = ok; setOld(lift * 6, oldOn ? 1 - lift : 0); }
    const nk = t < wn.rails - 0.25 ? 0 : prog(t, wn.rails - 0.25, 1.0);
    const nkk = nk.toFixed(3); if (nkk !== lastNewKey) { lastNewKey = nkk; setNew(nk); }
    // meadow, naive, planks, planting
    const wkf = wildK(t);
    setWild(wkf, t < T0(SN.street) ? 'hook' : (t >= T0(SN.wild) && t < T0(SN.naive) + 3.6) ? 'w' + t.toFixed(3) : t < T0(SN.wild) ? 'none0' : t < T9 ? 'covered' : 'none');
    const naiveOn = t >= T0(SN.naive) && t < T10;
    const fly = t >= T9 ? prog(t, T9 + 0.1, 0.9, ease.in) : 0;
    setNaive(naiveOn ? slabKx(t) : () => 0, naiveOn ? potKx(t) : () => 0, fly, naiveOn ? (t < T9 + 1.1 ? 'n' + t.toFixed(3) : 'gone') : 'off');
    setPlanks(plankK(t), t < T10 ? 'off' : t < T10 + 4.5 ? 'p' + t.toFixed(3) : 'all');
    setPark(parkK(t), t < T0(SN.comb) ? 'off' : t < T0(SN.plant) + 4.3 ? 'g' + t.toFixed(3) : 'all');
    // overlook click flashes
    flashMat.opacity = t >= GG1 ? clicks.reduce((m, c) => Math.max(m, t >= c && t < c + 0.3 ? 0.55 * (1 - (t - c) / 0.3) : 0), 0) : 0;
    // loungers
    loungers.forEach(o => { o.g.visible = t >= T0(SN.plant); o.g.position.set(o.x0 + 1.3 * Math.sin(t * 0.9 + o.ph), FT + 0.3, ZR); });

    // train
    train.visible = trainOn(t);
    if (train.visible) {
      train.position.set(trainFront(t), trainY(t), 2);
      const fade = t >= T0(SN.trucks) ? 1 - prog(t, wn.n1980 + 0.2, 1.2) : 1;
      trainMats.forEach(m => { m.opacity = fade; m.depthWrite = fade > 0.98; });
      train.visible = fade > 0.01;
      const ck = t >= T0(SN.unload) && t < T0(SN.trucks) ? prog(t, wn.inside - 0.7, 1.4, ease.inOut) : 0;
      crates.forEach((c, i) => { const k = clamp(ck * 1.5 - i * 0.25); const z = 5.5 * k; c.m.position.set(c.x, c.y + (z > 3.3 ? -1.9 * clamp((z - 3.3) / 2.2) : 0.15 * Math.sin(k * Math.PI)), z); });
    }
    horse.visible = t >= T0(SN.street) && t < T0(SN.lift);
    if (horse.visible) {
      const fx = trainFront(t) + 10;
      horse.position.set(fx, 0.08 * Math.abs(Math.sin(t * 7)), 2); horse.rotation.y = 0;
      hLegs.forEach((l, i) => { l.rotation.z = 0.5 * Math.sin(t * 7 + (i === 0 || i === 3 ? 0 : Math.PI)); });
      rider.position.y = 1.75 + 0.06 * Math.abs(Math.sin(t * 7 + 0.4)); lantern.position.y = 2.45 + 0.08 * Math.sin(t * 7);
    }
    dodgers.forEach((o, n) => {
      const on2 = t >= T0(SN.street) && t < T0(SN.lift); o.p.visible = on2; if (!on2) return;
      const x = trainFront(T0(SN.chaos)) + o.dx + n * 0.6, hurry = prog(t, T0(SN.chaos) + 0.5 + n * 0.35, 0.9, ease.inOut);
      o.p.position.set(x, 0.06 * Math.abs(Math.sin(t * 12 + n)) * (hurry > 0 && hurry < 1), lerp(-3 + n * 0.8, -9.5 - n * 0.4, hurry)); o.p.rotation.y = Math.PI / 2;
    });

    // traffic
    vehicles.forEach(o => {
      if (o.lane === 'x') { o.g.visible = !o.truck || t >= T0(SN.trucks); o.g.position.set(wrap(o.x0 + o.dir * o.v * t, -420, 420), 0, o.z); }
      else { const zz = wrap(o.x0 + o.dir * o.v * t, 14, 300); o.g.position.set(o.x, 0, zz); o.g.visible = true; }
    });
    walkers.forEach(o => { const x = wrap(o.x0 + o.d * o.v * t, -300, 300); o.p.position.set(x, 0.1 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; });
    deckWalkers.forEach(o => {
      const x = wrap(o.x0 + o.d * o.v * t, -XD + 5, XD - 5);
      let z = zc(x) + o.off; if (inZone(x)) z = Math.min(z, -2.2);
      let vis = t >= T0(SN.plant) && !(x > WH.x0 - 2 && x < WH.x1 + 2);
      if (t >= GG1 && t < T0(SN.finale) && Math.abs(x - XO) < 14) vis = false;
      if (t >= T0(SN.follow) - 0.05 && Math.abs(x - GX) < 22) vis = false;
      if (t >= T0(SN.plant) && t < T0(SN.over) && x < -15 && x > -80) vis = false;
      if (t >= T0(SN.lounge) && t < GG1 && x > 135 && x < 185) vis = false;
      o.p.visible = vis; o.p.position.set(x, DY + 0.05 * Math.abs(Math.sin(t * 6 + o.ph)), z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI;
    });
    crowd.forEach((o, n) => {
      const on3 = t >= T0(SN.save) && t < T0(SN.naive); o.p.visible = on3; if (!on3) return;
      const k = prog(t, T0(SN.save) + o.dl, 1.6, ease.out);
      o.p.position.set(o.tx + o.sx * (1 - k), 0.1 + (k < 1 ? 0.06 * Math.abs(Math.sin(t * 7 + o.ph)) : 0.1 * Math.max(0, Math.sin(t * 9 + o.ph)) * prog(t, wn.save - 0.2, 0.3)), o.tz);
      o.p.rotation.y = k < 1 ? (o.sx > 0 ? Math.PI : 0) : -Math.PI / 2;
    });
    // crane
    crane.visible = t >= T0(SN.save) && t < T0(SN.naive);
    if (crane.visible) {
      const back = prog(t, wn.save - 0.1, 1.2, ease.inOut);
      crane.position.set(CRX, 0, -24 - 16 * back);
      const sw = (t - T0(SN.save)) * 2.2, amp = 0.38 * (1 - 0.7 * back);
      const phi = amp * Math.sin(sw - 0.6);
      const B = V3(CTIP.x, CTIP.y - CL * Math.cos(phi), CTIP.z + CL * Math.sin(phi));
      ball.position.copy(B);
      cable.position.copy(CTIP); cable.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(CTIP).normalize()); cable.scale.set(1, CL, 1);
    }

    // Gus
    let gOn = false;
    if (t >= GG1 && t < T0(SN.finale)) {
      gOn = true; fold(); remote.visible = true;
      const P = gusGag(t);
      gus.position.copy(P); gus.rotation.set(0, -Math.PI / 2, 0);
      const ck = clicks.reduce((m, c) => Math.max(m, t >= c - 0.1 && t < c + 0.25 ? Math.sin(clamp((t - c + 0.1) / 0.35) * Math.PI) : 0), 0);
      head.rotation.set(0, 0.12 * Math.sin(t * 2.3), -0.25 * ck + (t >= wn.traffic ? 0.1 * Math.sin(t * 5) : 0));
      if (t >= wn.traffic + 0.4) gus.rotation.y = -Math.PI / 2 + 0.5 * prog(t, wn.traffic + 0.4, 0.5);
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; remote.visible = false;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-1.6 * (1 - landK), 0.45 * Math.sin(landK * Math.PI), 0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.015 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(0.10, 0.2, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 1.6 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.06 * Math.sin(t * 3.0)); cam.updateMatrixWorld(); });
  const _fw = new THREE.Vector3();
  dir.post.push((t, cam) => { cam.getWorldDirection(_fw); const fx = cam.position.x + _fw.x * 40, fz = cam.position.z + _fw.z * 40; focusSun(fx, 0, fz); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[300, 10.4, 0.3], [250, 10.4, -0.2], [205, 10.5, 0.4], [182, 11.5, -1.5], [170, 14.5, -7.5], [163, 17, -10.5]]);
  const hookLook = cat([[270, 9.9, 0], [215, 9.9, 0], [170, 9.8, 0], [148, 8, 0], [140, 4, 2], [136, 2, 3]]);
  const combPos = cat([[32, 14.5, 3.6], [14, 12.8, 3.0], [0, 11.2, 2.2], [-8, 10.3, 1.6], [-11, 10.08, 1.45]]);
  const combLook = cat([[8, 9.0, -0.5], [-6, 9.0, -0.8], [-14, 9.0, -0.2], [-17, 8.95, 0.3], [-18, 8.9, 0.5]]);
  const riseP = cat([[-30, 12.5, 7.5], [-24, 40, 9], [0, 105, 40], [40, 168, 72]]);
  const C = (x, y, z) => [x, y, z];
  dir
    // S0 hook: skim the overgrown deck between brick buildings, then swing out over the edge to show the drop
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 78 })
    // S1-S2 street level: track past the freight cars to the horse rider out in front
    .follow(T0(1), (t, u) => { const f = trainFront(t), k = 0.5 * u + 0.5 * ease.out(u); return { pos: [f + lerp(-40, 22, k), lerp(2.0, 2.6, k), 10.0], look: [f + lerp(-24, 11, k), lerp(2.2, 2.0, k), 2] }; }, { fov: 64 })
    // S3 from the sidewalk: the steel viaduct rises out of the street and lifts the train
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-52, -38, k), lerp(1.8, 6.0, k), 10.2], look: [lerp(-24, -18, k), lerp(4.0, 8.5, k), 0] }; }, { fov: 66 })
    // S4 alongside the train into the warehouse; crates slide onto the platform
    .follow(T0(4), (t, u) => { const f = trainFront(t), k = ease.cruise(u); return { pos: [lerp(14, 60, k), lerp(12.6, 11.8, k), 7.4], look: [f - 20 + 4 * k, 10.6, 2.6] }; }, { fov: 70 })
    // S5 street level under the viaduct: trucks stream past, the last train rolls away above
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-22, -4, k), lerp(1.7, 2.8, k), -10.4], look: [lerp(10, 30, k), lerp(5, 8.5, k), -1] }; }, { fov: 70 })
    // S6 low over the deck: wild grass springs up between the rails
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2, -30, k), lerp(10.6, 10.25, k), 0.1], look: [lerp(-14, -44, k), 9.0, 0.3] }; }, { fov: 70 })
    // S7 street: the wrecking ball swings in, the crowd gathers, the crane backs off
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-66, -58, k), lerp(11.5, 13.0, k), lerp(-8.6, -7.8, k)], look: [lerp(-42, -40, k), lerp(7, 9, k), lerp(-17, -20, k)] }; }, { fov: 70 })
    // S8 above the deck: a flat slab floods over the meadow, potted trees drop in
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(28, -2, k), lerp(17.5, 15.0, k), -3.0], look: [lerp(8, -22, k), 9.0, 0.2] }; }, { fov: 66 })
    // S9 beside the deck: everything lifts away to bare steel, the old rails drop back in
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14, -36, k), lerp(14.2, 12.8, k), -9.2], look: [lerp(-34, -44, k), 8.8, 1.2] }; }, { fov: 64 })
    // S10-S11 planks drop along the deck, then down low to the comb edge as grasses grow between the teeth
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: combPos.getPoint(k).toArray(), look: combLook.getPoint(k).toArray() }; }, { fov: 66 })
    // S12 walking pace along the path as the planting grows in waves
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-26, -66, k), 10.9, 0.6], look: [lerp(-40, -80, k), 9.7, lerp(-0.8, -0.4, k)] }; }, { fov: 66 })
    // S13 up the cross avenue, over the traffic, toward the overlook window
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-119.5, -120.6, k), lerp(4.0, 6.8, k), lerp(36, 15.5, k)], look: [XO, lerp(7.0, 7.6, k), 5] }; }, { fov: 64 })
    // S14 low on the sundeck: loungers rolling on the old rails
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(170, 148, k), lerp(10.6, 10.4, k), 0.0], look: [lerp(160, 140, k), 9.5, ZR] }; }, { fov: 66 })
    // S15-S16 Gus hops into the overlook with a remote, camera arcs behind him to the "screen"
    .follow(T0(15), (t, u) => {
      const g = gusGag(t), k = ease.inOut(clamp((u - 0.42) / 0.3));
      const front = { pos: [GO.x + 1.3 - 0.3 * u, lerp(7.7, 7.5, u) + 0.4 * (1 - u), 4.4], look: [g.x, g.y + 0.45, g.z] };
      const behind = { pos: [GO.x + lerp(2.4, 2.0, u), 8.9, lerp(0.4, 0.15, u)], look: [XO + 0.2, 5.9, 5.0] };
      return { pos: front.pos.map((v, i) => lerp(v, behind.pos[i], k)), look: front.look.map((v, i) => lerp(v, behind.look[i], k)) };
    }, { fov: 62 })
    // S17 rise high above the whole green line between the buildings
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: riseP.getPoint(k).toArray(), look: [lerp(-60, -260, k), lerp(9, 0, k), lerp(0, -10, k)] }; }, { fov: 62 })
    // S18 golden hour sweep along the line
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(40, 8, k), lerp(31, 23, k), lerp(3, -2, k)], look: [lerp(-70, -90, k), 8, lerp(0, -1, k)] }; }, { fov: 62 })
    // S19 Gus on the walkway, camera gliding toward him, the walkway receding behind
    .follow(T0(19), (t, u) => {
      const d = lerp(6.15, 5.95, clamp((t - T0(19)) / (END - T0(19)))), cy = GF.y + 1.55;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.nine, wn.dangerous, wn.n1934, wn.inside, wn.n1980, wn.seeded, wn.save, wn.buries, wn.rails, wn.comb, wn.five, wn.window, wn.traffic, wn.two, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.n1934 + 0.4, type: 'thud' }, { t: wn.inside, type: 'thud' }, { t: wn.n1980, type: 'ding' }, { t: wn.rails + 0.5, type: 'thud' }, { t: wn.five, type: 'ding' }, { t: wn.traffic, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < 0.5) return 'ground';
    for (const b of occB) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    const vk = viaK(t);
    if (vk > 0.01) {
      const az = Math.abs(p.z), y = p.y / vk;
      if (az < 5.3 && y > PT - 0.3 && y < DY + 0.45) {
        const hole = t >= T10 && Math.abs(p.x - XO) < OH - 0.2 && p.z > -1.3 && p.z < 4.85;
        if (!hole) return 'deck';
        if (p.y < tierTop(p.z) + 0.35) return 'tiers';
      }
      if (az > 4.5 && az < 5.3 && y < GH + 0.8 && !(t >= T10 && p.z > 0 && Math.abs(p.x - XO) < OH - 0.2 && y < 9.4 && y > 6.2 && p.z < 4.85)) return 'girder';
      if (t >= T10 && Math.abs(p.x - XO) < OH + 0.6 && p.z > -1.4 && p.z < 5.4 && p.y > 4.9 && p.y < GH + 0.5 && (Math.abs(p.x - XO) > OH - 0.3 || p.z > 4.85)) return 'overlook';
      if (az < 4.6 && p.y > DY && p.y < DY + 1.0 && ((t < T0(SN.street)) || (t >= T0(SN.wild) && t < T9) || t >= T0(SN.comb))) return 'plants';
      if (t >= T0(SN.comb)) for (const o of trees) if (Math.abs(p.x - o.x) < 1.6 && Math.abs(p.z - o.z) < 1.6 && p.y < DY + o.h + 0.5) return 'tree';
    }
    if (trainOn(t) && train.visible) { const f = trainFront(t), y0 = trainY(t); if (p.x < f + 1 && p.x > f - TRAIN_LEN && Math.abs(p.z - 2) < 2.2 && p.y > y0 - 0.5 && p.y < y0 + 5.5) return 'train'; }
    if (crane.visible && Math.abs(p.x - CRX) < 4 && p.z > crane.position.z - 5 && p.z < crane.position.z + 16 && p.y < 23) return 'crane';
    if (gus.visible && p.distanceTo(gus.position) < 0.9) return 'gus';
    for (const o of vehicles) { const lx = o.lane === 'x'; if (o.g.visible && Math.abs(p.x - o.g.position.x) < (lx ? 4.5 : 2.2) && Math.abs(p.z - o.g.position.z) < (lx ? 2.2 : 4.5) && p.y < 3.8) return 'vehicle'; }
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 60) console.error(`high-line-nyc: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`high-line-nyc: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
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
      console.error(`high-line-nyc: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

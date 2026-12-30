// Harbin ice city — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (1 unit = 1 m): the frozen river runs along x at z[-100,-30]; the harvest field sits on it around x[-8,20] z[-72,-52].
// The ice city stands on the near bank: towers at z 24..56, front walls + gate at z = 72 (front faces +z), plaza beyond.
// Ice blocks are 1.6 m long x 0.8 m wide x 0.8 m high (one course = 0.8 m).
import { instBoxes, canvasTex, withFollow, placeHud, headPivot, villager, sit, particleCloud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  scene.fog.near = 300; scene.fog.far = 1400;

  // ---------------- textures + materials ----------------
  const snowTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#dfe7f0'; g.fillRect(0, 0, w, h); const r = rng(3);
    for (let k = 0; k < 900; k++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(120,140,180,0.5)' : 'rgba(255,255,255,0.9)'; g.fillRect(r() * w, r() * h, 3 + r() * 6, 2 + r() * 3); }
    for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(110,130,170,0.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 14, 3 + r() * 5, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(120,140,180,0.6)'; g.lineWidth = 3;
    for (let y = 6; y < h; y += 20) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 7); g.stroke(); }
  });
  snowTex.repeat.set(260, 128);
  const riverTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b3cfe0'; g.fillRect(0, 0, w, h); const r = rng(5);
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(245,250,255,0.55)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 30, 3 + r() * 8, r() * 0.4, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(60,100,135,0.7)'; g.lineWidth = 2;
    for (let n = 0; n < 22; n++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  });
  riverTex.repeat.set(70, 8);
  const blockTex = canvasTex(128, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d8f0fb'); gr.addColorStop(0.5, '#a9d7ee'); gr.addColorStop(1, '#c8e8f6');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(8 + r() * (w - 16), 8 + r() * (h - 16), 0.8 + r() * 1.6, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5;
    for (let n = 0; n < 4; n++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = '#4f7f9c'; g.lineWidth = 7; g.strokeRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h - 12);
  });
  const glowTex = canvasTex(128, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.55); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8a8a8a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(10);
    for (let k = 0; k < 20; k++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(8 + r() * (w - 16), 8 + r() * (h - 16), 1 + r() * 2, 0, 7); g.fill(); }
    g.strokeStyle = '#0a0a0a'; g.lineWidth = 9; g.strokeRect(0, 0, w, h);
  });
  const facadeTex = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#9aa3b0'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 12) for (let x = 5; x < w; x += 14) { g.fillStyle = '#41506a'; g.fillRect(x, y, 8, 6); }
  });
  const facadeGlow = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = rng(12);
    for (let y = 6; y < h; y += 12) for (let x = 5; x < w; x += 14) { if (r() < 0.55) { g.fillStyle = r() < 0.7 ? '#ffd88a' : '#bfe0ff'; g.fillRect(x, y, 8, 6); } }
  });
  facadeTex.repeat.set(3, 4); facadeGlow.repeat.set(3, 4);
  const concTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8e9196'; g.fillRect(0, 0, w, h); const r = rng(4);
    for (let k = 0; k < 500; k++) { const v = 120 + r() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = '#5d636c'; for (let y = 20; y < h; y += 42) g.fillRect(0, y, w, 12);
    g.fillStyle = '#7c8087'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
  });

  const snowM = new THREE.MeshStandardMaterial({ map: snowTex, color: 0xd2dbe6, roughness: 0.95 });
  const riverM = new THREE.MeshStandardMaterial({ map: riverTex, roughness: 0.35, metalness: 0.05 });
  const waterM = new THREE.MeshStandardMaterial({ color: 0x1f5a74, roughness: 0.2, metalness: 0.1 });
  const darkM = kit.mat(0x26323d), seamM = new THREE.MeshStandardMaterial({ color: 0x86aac2, roughness: 0.5 });
  const towerCol = [0x3ccfff, 0xff4fd8, 0x52ff8f, 0xa36bff, 0xffd23a, 0x4f7bff, 0xff6a3a];

  // ---------------- ground, river, banks ----------------
  const flat = (w, d, x, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  flat(3000, 1470, 0, 0, -30 + 735, snowM); flat(3000, 1430, 0, 0, -100 - 715, snowM);   // banks (no overlap with the river: avoids z-fighting)
  const river = flat(3000, 71, 0, 0.0, -65, riverM);
  // bank lips (snow drifts) so the river reads as a channel
  { const L = [], r = rng(8); for (let x = -400; x < 400; x += 3) { L.push({ p: [x, 0.1, -29.5 + r() * 0.6], s: [3.4, 0.2 + r() * 0.3, 1.6 + r()] }); L.push({ p: [x, 0.1, -100.5 - r() * 0.6], s: [3.4, 0.2 + r() * 0.3, 1.6 + r()] }); }
    instBoxes(scene, snowM, L, false); }
  // pines along the banks (away from the camera paths)
  const pine = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    kit.box(g, [0.5, 1.4, 0.5], 0x5a3f2a, [0, 0, 0]);
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.0 - k * 0.5, 2.4, 7), kit.mat(0x2f5a44)); c.position.y = 2.2 + k * 1.4; c.castShadow = true; g.add(c);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.2 - k * 0.35, 0.9, 7), kit.mat(0xf4f8fb)); cap.position.y = 3.0 + k * 1.4; g.add(cap); } };
  { const r = rng(14); for (let n = 0; n < 160; n++) { const x = (r() - 0.5) * 700, z = r() < 0.5 ? -20 - r() * 6 : 110 + r() * 200; if (Math.abs(x) < 70 && z < 0) continue; if (Math.abs(x) < 60 && z > 0 && z < 160) continue; pine(x, z, 1.2 + r()); } }
  // far city across the river (lit windows at night)
  const cityM = new THREE.MeshStandardMaterial({ map: facadeTex, emissive: 0xffffff, emissiveMap: facadeGlow, emissiveIntensity: 0, roughness: 0.9 });
  { const L = [], r = rng(21); for (let x = -520; x < 520; x += 22) for (let z = -150; z > -440; z -= 26) { if (r() < 0.25 || Math.abs(x) < 16) continue; const h = 12 + Math.pow(r(), 2) * 34 + (-z - 150) * 0.08; L.push({ p: [x + r() * 4, h / 2, z - r() * 6], s: [12 + r() * 6, h, 12 + r() * 6], c: [0xffffff, 0xf2e2c8, 0xd8e4f2, 0xf0d0c0][(r() * 4) | 0] }); }
    for (let z = -150; z > -345; z -= 13) for (const sx of [-1, 1]) { const w = 8 + r() * 4, h = 14 + r() * 24; L.push({ p: [sx * (9 + w / 2), h / 2, z - r() * 2], s: [w, h, 11 + r() * 2], c: [0xffffff, 0xf2e2c8, 0xd8e4f2, 0xf0d0c0][(r() * 4) | 0] }); }
    instBoxes(scene, cityM, L, false); }

  // ---------------- ice structures (instanced blocks per structure) ----------------
  const BLK = new THREE.BoxGeometry(1.56, 0.77, 0.77);
  const structs = [];
  const mkStruct = (col, light = true) => {
    const mat = new THREE.MeshStandardMaterial({ map: blockTex, color: 0xffffff, roughness: 0.28, metalness: 0.02, emissive: col, emissiveMap: glowTex, emissiveIntensity: 0 });
    const fillMat = new THREE.MeshStandardMaterial({ color: 0x8cc3dd, roughness: 0.4, emissive: col, emissiveIntensity: 0 });
    const st = { col, mat, fillMat, blocks: [], fills: [], caps: [], group: new THREE.Group(), glow: 0 };
    scene.add(st.group);
    if (light) { st.light = new THREE.PointLight(col, 0, 46, 1.3); st.group.add(st.light); }
    structs.push(st); return st;
  };
  // a square tier of side s from y0, nC courses; door on the +z face if door
  const tier = (st, cx, cz, s, y0, nC, { door = false, cren = true } = {}) => {
    for (let k = 0; k < nC + (cren ? 1 : 0); k++) {
      const y = y0 + k * 0.8 + 0.4, top = k === nC, off = (k % 2) * 0.8;
      for (const sz of [-1, 1]) {           // walls along x (full length)
        let i = 0;
        for (let x = -s / 2 + 0.8 + off; x + 0.8 <= s / 2 + 0.01; x += 1.6, i++) {
          if (top && i % 2) continue;
          if (door && sz === 1 && k < 4 && Math.abs(x) < 1.7) continue;
          st.blocks.push({ p: [cx + x, y, cz + sz * (s / 2 - 0.4)], ry: 0 });
        }
      }
      for (const sx of [-1, 1]) {           // walls along z (between the x walls)
        let i = 0;
        for (let z = -s / 2 + 1.6 + (1 - (k % 2)) * 0.8; z + 0.8 <= s / 2 - 0.8 + 0.01; z += 1.6, i++) {
          if (top && i % 2 === 0) continue;
          st.blocks.push({ p: [cx + sx * (s / 2 - 0.4), y, cz + z], ry: Math.PI / 2 });
        }
      }
    }
    const f = kit.box(st.group, [s - 1.5, 1, s - 1.5], 0, [cx, 0, cz], { material: st.fillMat, center: true });
    st.fills.push({ m: f, y0, h: nC * 0.8 });
  };
  const cap = (st, cx, cz, s, y0, h) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(s * 0.68, h, 4), st.mat); c.rotation.y = Math.PI / 4; c.position.set(cx, y0 + h / 2, cz); c.castShadow = true; st.group.add(c);
    c.userData.y0 = y0; c.userData.h = h; st.caps.push(c);
  };
  const towerAt = (cx, cz, tiers, capH, col) => {
    const st = mkStruct(col); let y = 0;
    tiers.forEach(([s, nC], i) => { tier(st, cx, cz, s, y, nC, { door: i === 0 && s >= 6 }); y += nC * 0.8; });
    cap(st, cx, cz, tiers[tiers.length - 1][0], y + 0.8, capH);
    st.c = V3(cx, 0, cz); st.top = y + 0.8 + capH; st.front = cz + tiers[0][0] / 2;
    st.light.position.set(cx, 3, st.front + 5);
    return st;
  };
  const wallAt = (x0, x1, z, nC, col, light = true) => {
    const st = mkStruct(col, light);
    for (let k = 0; k <= nC; k++) {
      const off = (k % 2) * 0.8; let i = 0;
      for (let x = x0 + 0.8 + off; x + 0.8 <= x1 + 0.01; x += 1.6, i++) { if (k === nC && i % 2) continue; st.blocks.push({ p: [x, k * 0.8 + 0.4, z], ry: 0 }); }
    }
    st.c = V3((x0 + x1) / 2, 0, z); st.front = z + 0.4; st.top = nC * 0.8 + 0.8;
    if (st.light) st.light.position.set(st.c.x, 2.5, z + 5);
    return st;
  };
  const M = towerAt(0, 45, [[12, 16], [8, 12], [4.8, 8]], 8, towerCol[0]);
  const A = towerAt(-24, 52, [[8, 12], [4.8, 8]], 5, towerCol[1]);
  const B = towerAt(24, 52, [[8, 12], [4.8, 8]], 5, towerCol[2]);
  const C = towerAt(-14, 24, [[6.4, 18], [3.2, 5]], 4, towerCol[3]);
  const D = towerAt(14, 24, [[6.4, 18], [3.2, 5]], 4, towerCol[4]);
  const E = towerAt(-38, 30, [[6.4, 14]], 5, towerCol[5]);
  const F = towerAt(38, 30, [[6.4, 14]], 5, towerCol[6]);
  const WA = wallAt(-20, -6, 52, 6, towerCol[1], false), WB = wallAt(6, 20, 52, 6, towerCol[2], false);
  const W1 = wallAt(-20.8, -7.2, 72, 4, 0xff8a1e);                 // the orange wall (Gus)
  W1.light.position.set(-9, 6, 82); W1.light.distance = 30;
  const W2 = wallAt(7.2, 20.8, 72, 4, towerCol[0]);
  // gate: two pillars + a lintel
  const G = mkStruct(0xc070ff);
  for (let k = 0; k < 9; k++) for (const sx of [-1, 1]) for (const dz of [-0.4, 0.4]) G.blocks.push({ p: [sx * 3.2 + ((k % 2) ? 0 : 0), k * 0.8 + 0.4, 72 + dz], ry: 0 });
  for (let k = 9; k < 11; k++) for (let x = -3.2 + (k % 2) * 0.8; x <= 3.21; x += 1.6) for (const dz of [-0.4, 0.4]) G.blocks.push({ p: [x, k * 0.8 + 0.4, 72 + dz], ry: 0 });
  cap(G, 0, 72, 2.4, 8.8, 3); G.c = V3(0, 0, 72); G.front = 72.8; G.light.position.set(0, 4, 78);
  // slide: platform tower + ramp
  const SL = towerAt(32, 64, [[4.8, 8]], 0.01, towerCol[0]); SL.caps.forEach(c => (c.visible = false));
  const rampLen = Math.hypot(16, 6.4), ramp = new THREE.Group(); SL.group.add(ramp);
  ramp.position.set(29.6, 6.4, 64); ramp.rotation.z = Math.atan2(6.4, 16);
  kit.box(ramp, [rampLen, 0.35, 2.4], 0, [-rampLen / 2, -0.35, 0], { material: SL.mat });
  for (const sz of [-1, 1]) kit.box(ramp, [rampLen, 0.6, 0.3], 0, [-rampLen / 2, 0, sz * 1.25], { material: SL.mat });
  for (const st of structs) {
    st.blocks.sort((a, b) => a.p[1] - b.p[1]);
    const r = rng(st.blocks.length);
    const list = st.blocks.map(b => ({ p: b.p, s: [1, 1, 1], ry: b.ry, c: new THREE.Color(0xffffff).lerp(new THREE.Color(0xa8d2e8), r() * 0.5) }));
    st.mesh = instBoxes(st.group, st.mat, list, true, BLK); st.mesh.frustumCulled = false; st.N = list.length;
    st.set = (k, capK = k >= 1 ? 1 : 0) => {
      const n = Math.round(clamp(k) * st.N); st.mesh.count = n;
      const hB = n ? st.blocks[n - 1].p[1] + 0.4 : 0;
      st.fills.forEach(f => { const h = clamp(hB - f.y0 - 0.8, 0, f.h); f.m.visible = h > 0.05; f.m.scale.y = Math.max(0.01, h); f.m.position.y = f.y0 + h / 2; });
      st.caps.forEach(c => { const s = Math.max(0.001, ease.back(clamp(capK))); c.visible = capK > 0.001 && st !== SL; c.scale.setScalar(s); c.position.y = c.userData.y0 + c.userData.h / 2 * s; });
      st.hB = hB;
      if (st === SL) ramp.visible = capK > 0.5 || k >= 1;
    };
    st.set(0);
  }
  const W1below = W1.blocks.filter(b => b.p[1] < 3.2).length;
  const TOWERS = [M, A, B, C, D, E, F, WA, WB, W2, G, SL];   // built in S8-S9 (W1 is built on camera in S6-S7)

  // ---------------- concrete hall (the naive version) ----------------
  const hall = new THREE.Group(); hall.position.set(0, 0, 45); scene.add(hall);
  { const m = new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.95 }); concTex.repeat.set(3, 1);
    kit.box(hall, [26, 9, 16], 0, [0, 0, 0], { material: m }); kit.box(hall, [27, 0.6, 17], 0x6c7077, [0, 9, 0]);
    kit.box(hall, [4, 3.2, 0.3], 0x3a3f46, [0, 0, 8.1]); }
  hall.visible = false;

  // ---------------- people ----------------
  const JK = [0xd9483b, 0x2f6fb3, 0xf2b632, 0x3a8a5c, 0x7a4fb0, 0xe07a2e, 0x2b2f38];
  const HAT = [0xd9483b, 0x1d1a18, 0xf2f2f2, 0x2f6fb3];
  const vill = (p, i, parent = scene, scale = 1) => villager(kit, parent, p, JK[i % JK.length], i, { hair: HAT[i % HAT.length], scale });
  const client = vill([2, 0, -109], 0, scene, 1.1); client.rotation.y = 1.81;
  const visitors = []; for (let n = 0; n < 7; n++) visitors.push(vill([0, 0, 0], n + 2));
  // harvest crews
  const sawRigs = [], sawLines = [];
  for (let n = 0; n < 3; n++) {
    const z = -66.4 + n * 1.6, g = new THREE.Group(); scene.add(g);
    const w = vill([-0.9, 0, 0.7], n + 1, g); w.rotation.y = 0;
    kit.box(g, [0.7, 0.45, 0.35], 0xe07a2e, [0, 0.35, 0]);
    kit.box(g, [0.08, 0.08, 1.0], 0x333333, [-0.3, 0.85, 0.35]);
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18), kit.mat(0xc9d0d6, { metalness: 0.6, roughness: 0.3 })); blade.rotation.x = Math.PI / 2; blade.position.set(0.25, 0.25, 0); g.add(blade);
    const line = kit.box(scene, [1, 0.12, 0.12], 0, [0, 0.06, z], { material: darkM }); line.castShadow = false;
    sawRigs.push({ g, w, blade, z }); sawLines.push(line);
  }
  // existing cut grid on the ice
  { const L = []; for (let x = -8; x <= 20; x += 1.6) L.push({ p: [x, 0.06, -62], s: [0.05, 0.1, 20] }); for (let z = -72; z <= -52; z += 0.8) L.push({ p: [6, 0.06, z], s: [28, 0.1, 0.05] });
    instBoxes(scene, seamM, L, false); }
  const pool = flat(12, 6, 0, 0.12, -61, waterM);
  const floaters = []; for (let n = 0; n < 6; n++) floaters.push(kit.box(scene, [1.56, 0.4, 0.77], 0, [-4.5 + (n % 3) * 3.2, -0.05, -62.5 + Math.floor(n / 3) * 2.4], { material: W1.mat }));
  // stack of harvested blocks on the ice
  { const L = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) L.push({ p: [-14 + i * 1.65, 0.4 + k * 0.8, -55 + j * 0.85], s: [1, 1, 1] }); instBoxes(scene, W1.mat, L, true, BLK); }
  const haulBlock = kit.box(scene, [1.56, 0.77, 0.77], 0, [0, 0, 0], { material: W1.mat, center: true });
  const haulers = [vill([0, 0, 0], 4), vill([0, 0, 0], 5)];
  const hooks = haulers.map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.04, 0x333333));
  // trucks on the ice road
  const cityCars = []; for (let n = 0; n < 10; n++) cityCars.push({ c: kit.car(scene, [0, 0, 0], [0xd9483b, 0x2f6fb3, 0xf2b632, 0xffffff, 0x3a3f47][n % 5], n % 2 ? -Math.PI / 2 : Math.PI / 2), x: n % 2 ? 4 : -4, z0: n * 19, v: n % 2 ? 14 : -12 });
  const trucks = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.2, 2.2, 2.4], [0xd9483b, 0x2f6fb3, 0x3a8a5c][n], [3.2, 0.6, 0]); kit.box(g, [2.25, 0.8, 2.3], 0x2d3a46, [3.4, 1.8, 0]);
    kit.box(g, [6, 0.5, 2.5], 0x4a4f57, [-1, 0.6, 0]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) kit.box(g, [1.56, 0.77, 0.77], 0, [-2.6 + i * 1.6, 1.1, (j - 0.5) * 0.85], { material: W1.mat });
    for (const dx of [-3, 0, 3.2]) for (const dz of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
    trucks.push({ g, x0: n * 90, v: 7 + n });
  }
  // site workers (on the build)
  const builders = []; for (let n = 0; n < 34; n++) builders.push(vill([0, 0, 0], n + 3));
  const cranes = [kit.crane(scene, [-26, 16], 36, 30), kit.crane(scene, [26, 16], 34, 30)];
  // S7 close-up props: the block being set + the water can
  const setBlock = kit.box(scene, [1.56, 0.77, 0.77], 0, [0, 0, 0], { material: W1.mat, center: true });
  const pourer = vill([-12.2, W1.top - 0.8 + 0.0, 73.4], 6); pourer.visible = false;
  const can = new THREE.Group(); scene.add(can);
  kit.box(can, [0.35, 0.3, 0.25], 0x3a8a5c, [0, -0.15, 0]); kit.rod(can, [0.15, 0.05, 0], [0.5, 0.25, 0], 0.035, 0x3a8a5c);
  const streamM = new THREE.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x9fdcff, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
  const stream = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.04, 0, { material: streamM });
  const frostM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 });
  const frostSeam = kit.box(scene, [0.12, 0.8, 0.82], 0, [0, 0, 0], { material: frostM, center: true }); frostSeam.visible = false;
  const frostSeam2 = kit.box(scene, [1.6, 0.1, 0.82], 0, [0, 0, 0], { material: frostM, center: true }); frostSeam2.visible = false;
  const mortar = []; for (let n = 0; n < 6; n++) mortar.push(kit.box(scene, [0.3, 0.16, 0.3], 0x7d7f84, [0, 0, 0], { center: true }));
  const cementBag = new THREE.Group(); scene.add(cementBag); kit.box(cementBag, [0.6, 0.35, 0.9], 0xb8a27a, [0, 0, 0]);
  // S10 light strip being slid into tower A
  const stripM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: towerCol[1], emissiveIntensity: 2.5 });
  const strip = kit.box(scene, [1.5, 0.16, 0.16], 0, [0, 0, 0], { material: stripM, center: true });
  const lighter = vill([0, 0, 0], 1);
  // S12 crowds + sliders
  const crowd = []; for (let n = 0; n < 40; n++) crowd.push(vill([0, 0, 0], n * 3 + 1));
  const sliders = []; for (let n = 0; n < 3; n++) { const v = vill([0, 0, 0], n + 9); sit(v); sliders.push(v); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const GUSG = V3(-14.2, 0, 74.3), GUSF = V3(2, 0, 88), GSF = 1.0;

  // ---------------- snow ----------------
  const flakes = particleCloud(scene, 800, ['#ffffff', '#e4f1ff', '#ffffff'], 5, new THREE.IcosahedronGeometry(0.5, 0), { opacity: 0.95 });

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const YA = 1.12, YB = 0.66;
  const YEL = '#ffd34a', ICE = '#9fe6ff', ORG = '#ff9a5c', PNK = '#ff8ce6';
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const wn = {
    glowing: wAt(/^glowing/i, 0, 0.9), one: wAt(/^one/i, 0, 4.28), concrete: wAt(/^concrete/i, 1, T0(1) + 1.6),
    nobody: wAt(/^nobody/i, 2, T0(2) + 1), gray: wAt(/^gr[ae]y/i, 2, T0(2) + 4),
    twist: wAt(/^twist/i, 3, T0(3) + 0.3), river: wAt(/^river/i, 3, T0(3) + 4.3), frozen: wAt(/^frozen/i, 3, T0(3) + 4.7),
    n40: wAt(/^(40|forty)/i, 4, T0(4) + 0.9), saw: wAt(/^saw/i, 4, T0(4) + 2.7), n16: wAt(/^(1|one)$/i, 4, T0(4) + 4),
    n700: wAt(/^(700|seven)/i, 5, T0(5) + 1), drag: wAt(/^drag/i, 5, T0(5) + 3.2),
    cement: wAt(/^cement/i, 6, T0(6) + 0.5), glue: wAt(/^glue/i, 6, T0(6) + 2.8),
    stack: wAt(/^stack/i, 7, T0(7) + 1), pour: wAt(/^pour/i, 7, T0(7) + 2.7), minus: wAt(/^minus/i, 7, T0(7) + 4.7), freezes: wAt(/^freez/i, 7, T0(7) + 5.6),
    n10k: wAt(/^(10|ten)/i, 8, T0(8) + 0.2), n200k: wAt(/^(200|two)/i, 8, T0(8) + 1.5), towers: wAt(/^towers/i, 8, T0(8) + 4.3),
    three: wAt(/^(three|3)/i, 9, T0(9) + 1.3), but9: wAt(/^but/i, 9, T0(9) + 2.1), dark: wAt(/^dark/i, 9, T0(9) + 5.3),
    fun: wAt(/^fun/i, 10, T0(10) + 0.3), strips: wAt(/^strips/i, 10, T0(10) + 1.5), every: wAt(/^every/i, 10, T0(10) + 4), lantern: wAt(/^lantern/i, 10, T0(10) + 5.4),
    spreads: wAt(/^spreads/i, 11, T0(11) + 0.1), fireplace: wAt(/^fireplace/i, 11, T0(11) + 2.8), chill: wAt(/^chill/i, 11, T0(11) + 4.6),
    n1985: wAt(/^(1985|nineteen)/i, 12, T0(12) + 1.1), n1999: wAt(/^(1999|nineteen)/i, 12, T0(12) + 3.4),
    spring: wAt(/^spring/i, 13, T0(13) + 1.6), next: wAt(/^next/i, 13, T0(13) + 3.4),
  };
  // the second "nineteen…" if whisper spelled it out
  { const ys = words.filter(w => w.s >= T0(12) && w.s < T1(12) && /^(19|nineteen)/i.test(w.w)); if (ys.length > 1) wn.n1999 = ys[1].s; }
  const tNight = wn.but9 + 0.1;                         // darkness falls on "but"
  const lightT = [wn.every, wn.every + 0.25, wn.every + 0.45, wn.every + 0.65, wn.every + 0.8, wn.every + 0.95, wn.every + 1.1];
  H(lbl('ONE WINTER', ICE), wn.one - 0.1, T0(1), 0, YA, 0.12);
  H(kit.bubble(scene, 'Make it glow!', [0, 0, 0], 1), 3.4, T0(1), -0.2, 0.5, 0.12);
  H(lbl('CONCRETE'), wn.concrete, T0(2), 0, YA, 0.12);
  H(lbl('BORING', ORG), wn.nobody, T0(3), 0, YA, 0.13);
  H(kit.bubble(scene, 'Meh.', [0, 0, 0], 1), wn.gray, T0(3), -0.1, 0.55, 0.12);
  H(lbl('SONGHUA RIVER', ICE), wn.river - 0.15, T0(4), 0, YA, 0.11);
  H(lbl('FROZEN SOLID'), wn.frozen, T0(4), 0, YB, 0.1);
  H(lbl('40 cm+ THICK', ICE), wn.n40, wn.n16, 0, YA, 0.11);
  H(lbl('1.6 m BLOCKS', YEL), wn.n16, T0(5), 0, YA, 0.12);
  H(lbl('700 kg', YEL), wn.n700, T0(6), 0, YA, 0.14);
  H(lbl("CEMENT WON'T SET", ORG), wn.cement, T0(7), 0, YA, 0.1);
  H(lbl('WATER = GLUE', ICE), wn.pour, T0(8), 0, YA, 0.11);
  H(lbl('-20°C', YEL), wn.minus, T0(8), 0, YB, 0.11);
  H(lbl('10,000 WORKERS', YEL), wn.n10k, T0(9), 0, YA, 0.1);
  H(lbl('200,000 m³ ICE', ICE), wn.n200k, T0(9), 0, YB, 0.1);
  H(lbl('3 WEEKS', YEL), wn.three, tNight, 0, YA, 0.14);
  H(lbl('TOO DARK', '#c9d2ff'), wn.dark - 0.4, T0(10), 0, YA, 0.12);
  H(lbl('LIGHTS INSIDE', PNK), wn.strips, T0(11), 0, YA, 0.11);
  H(kit.bubble(scene, 'Ahh, cosy!', [0, 0, 0], 1), wn.spreads + 0.6, wn.chill - 0.3, -0.45, 0.62, 0.12);
  H(kit.bubble(scene, 'Fake fire!', [0, 0, 0], 1), wn.chill - 0.05, T0(12), -0.45, 0.62, 0.12);
  H(lbl('FESTIVAL 1985', YEL), wn.n1985, T0(13), 0, YA, 0.11);
  H(lbl('PARK 1999', ICE), wn.n1999, T0(13), 0, YB, 0.11);
  H(lbl('SPRING: MELT', ICE), wn.spring, wn.next, 0, YA, 0.11);
  H(lbl('WINTER: AGAIN!', YEL), wn.next, T0(14), 0, YA, 0.11);
  H(lbl('ICE CITY', '#ffffff'), T0(14) + 0.3, END + 1, 0, 1.3, 0.15);
  H(lbl('Harbin, China', '#ffe9c2'), T0(14) + 0.8, T0(15), 0, 0.82, 0.085);
  const nextB = H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(15) + 0.6, END + 1, 0.3, -0.47, 0.12);

  // ---------------- lighting states ----------------
  const skyTex = (top, hor) => canvasTex(2, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(0.6, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); });
  const nightSky = skyTex('#151b4d', '#4a4590'), nightFog = new THREE.Color('#3a3a7a');
  let wasNight = false; const sun0 = sun.intensity, hemi0c = hemi.color.clone(), hemi0g = hemi.groundColor.clone();
  const lightState = t => {
    const dusk = t >= tNight && t < T0(13) ? prog(t, tNight, 0.9) : 0;
    if (dusk > 0) {
      if (!wasNight) wasNight = true;
      scene.background = nightSky; scene.fog.color.copy(nightFog);
      sun.intensity = lerp(sun0 * 0.8, 0.45, dusk); sun.color.setHex(0x9aa8ff);
      hemi.intensity = lerp(1.1, 0.85, dusk); hemi.color.setHex(0xaab4ff); hemi.groundColor.setHex(0x3a3a66);
      return { night: dusk };
    }
    if (wasNight) { wasNight = false; scene.background = nightSky.clone(); setGolden(0.5); }
    hemi.color.copy(hemi0c); hemi.groundColor.copy(hemi0g);
    const gk = t >= T0(14) - 0.2 ? prog(t, T0(14) - 0.2, 1.2) : 0;
    setGolden(gk * 0.9);
    sun.intensity = sun0 * 0.8; hemi.intensity = lerp(1.0, 0.9, gk);
    return { night: 0, gold: gk };
  };

  // ---------------- animation ----------------
  const camRef = { pos: V3(0, 5, 0), dir: V3(0, 0, -1) };
  const walkLine = (v, t, x0, x1, z, sp, ph, y = 0) => { const L = Math.abs(x1 - x0), d = ((ph * L + t * sp) % L + L) % L; v.position.set(Math.min(x0, x1) + d, y, z); v.rotation.y = 0; v.userData.walk(t, true); };
  on(t => {
    const L = lightState(t);
    const nightOn = L.night, glowBase = nightOn > 0 ? 0 : (L.gold ? 0.75 * L.gold : 0);
    cityM.emissiveIntensity = nightOn * 1.1 + (L.gold || 0) * 0.5;
    riverM.color.setHex(0xffffff);

    // ---- build state of the city ----
    const b8 = prog(t, T0(8) - 0.2, wn.three - T0(8) + 0.3, ease.linear);     // S8 -> "three weeks"
    const melt = t >= T0(13) ? prog(t, wn.spring - 0.2, wn.next - wn.spring, ease.inOut) : 0;
    const rebuild = t >= wn.next ? prog(t, wn.next, T1(13) - wn.next - 0.1, ease.inOut) : 1;
    TOWERS.forEach((st, n) => {
      const lag = (n % 5) * 0.05;
      let k = t < T0(8) ? 0 : clamp((b8 - lag) / (1 - 0.2));
      let capK = t < wn.three ? 0 : prog(t, wn.three + n * 0.07, 0.45, ease.linear);
      if (t >= wn.next && t < T0(14)) { k = clamp((rebuild - lag) / 0.8); capK = k >= 1 ? 1 : 0; }
      st.set(k, capK);
      st.group.scale.set(1 + 0.08 * melt, Math.max(0.03, 1 - 0.97 * (t >= wn.next ? 0 : melt)), 1 + 0.08 * melt);
    });
    // W1: pre-built in S6, top course set in S7, part of the city afterwards
    { let k;
      if (t < T0(6)) k = 0;
      else if (t < T0(8)) k = W1below / W1.N;
      else k = 1;
      if (t >= wn.next && t < T0(14)) k = clamp((rebuild - 0.1) / 0.8);
      W1.set(k, 0);
      W1.group.scale.set(1 + 0.08 * melt, Math.max(0.03, 1 - 0.97 * (t >= wn.next ? 0 : melt)), 1 + 0.08 * melt); }

    // ---- glow ----
    const glowOrder = [A, M, B, C, D, E, F, W2, G, SL, WA, WB];
    structs.forEach(st => {
      let g = glowBase;
      if (nightOn > 0) {
        if (t < T0(10)) g = 0;
        else { const i = Math.max(0, glowOrder.indexOf(st)); const ta = st === W1 ? wn.every + 0.5 : (st === A ? wn.strips + 1.6 : lightT[Math.min(i, 6)] + (i > 6 ? 0.2 * (i - 6) : 0)); g = 1.45 * prog(t, ta, 0.5); }
      }
      if (t >= T0(13) && t < T0(14)) g = 0;
      st.mat.emissiveIntensity = g; st.fillMat.emissiveIntensity = g * 0.8;
      if (st.light) st.light.intensity = (nightOn > 0 ? 32 : 18 * (L.gold || 0)) * Math.min(1, g);
    });
    // dark beat: the unlit city goes dim blue-grey
    const dim = t >= tNight && t < T0(10) ? prog(t, tNight, 0.9) : 0;
    const nl = t >= T0(10) && t < T0(13) ? 1 : 0;
    structs.forEach(st => { const c = nl ? 0.45 : 1 - 0.35 * dim; st.mat.color.setRGB(c, c, Math.min(1, c + 0.1 * dim)); });

    // ---- river: thaws in spring ----
    const thaw = t >= T0(13) && t < T0(14) ? melt * (1 - rebuild * (t >= wn.next ? 1 : 0)) : 0;
    riverM.color.setRGB(1 - 0.6 * thaw, 1 - 0.35 * thaw, 1 - 0.15 * thaw);
    snowM.color.setRGB(0.82 - 0.12 * thaw, 0.86 - 0.05 * thaw, 0.9 - 0.2 * thaw);

    // ---- S0-S2: client, hall, visitors ----
    client.visible = t < T0(1);
    client.userData.walk(t, false); client.userData.arms[0].rotation.z = -2.2 + 0.4 * Math.sin(t * 6);
    hall.visible = t >= T0(1) && t < T0(3) + 0.9;
    if (hall.visible) { const r = prog(t, T0(1) + 0.1, 1.2, ease.out), sink = prog(t, wn.twist - 0.2, 0.9, ease.in); hall.scale.y = Math.max(0.01, r * (1 - sink)); hall.position.y = 0; }
    visitors.forEach((v, n) => { v.visible = t >= T0(1) && t < T0(3); if (!v.visible) return; walkLine(v, t + n * 0.3, -22, 22, 58 + (n % 3) * 1.4, 1.6 + (n % 3) * 0.3, n / 7); v.userData.head.rotation.y = 0; });

    // ---- harvest ----
    sawRigs.forEach((r, n) => {
      const sp = 1.6, x = 7 + ((t * sp + [4, 9, 1][n]) % 13);
      r.g.position.set(x, 0, r.z); r.blade.rotation.y = t * 30; r.w.userData.walk(t + n, true);
      const x0 = 7; sawLines[n].scale.x = Math.max(0.01, x - x0); sawLines[n].position.set((x + x0) / 2, 0.06, r.z);
    });
    floaters.forEach((f, n) => { f.position.y = -0.05 + 0.04 * Math.sin(t * 2 + n); f.rotation.y = 0.05 * Math.sin(t + n); });
    { const u = t < T0(5) ? 0.5 : prog(t, T0(5) - 0.1, T1(5) - T0(5) + 0.2, ease.linear);
      const z = lerp(-59.8, -54.5, u), y = u < 0.3 ? lerp(-0.25, 0.42, u / 0.3) : 0.42, tilt = u < 0.3 ? -0.5 * (1 - u / 0.3) : 0;
      haulBlock.position.set(1.6, y, z); haulBlock.rotation.set(tilt, 0, 0);
      haulers.forEach((h, n) => { h.position.set(1.6 + (n ? 0.9 : -0.9), 0, z + 2.2); h.rotation.y = Math.PI / 2; h.userData.walk(t * 0.6 + n, u > 0.05 && u < 0.98);
        const hk = hooks[n], a = V3(h.position.x, 1.1, h.position.z - 0.3), b = V3(1.6 + (n ? 0.4 : -0.4), y + 0.3, z + 0.3);
        hk.position.copy(a); hk.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); hk.scale.y = a.distanceTo(b); });
    }
    cityCars.forEach(cc => { cc.c.visible = t < T0(1); cc.c.position.set(cc.x, 0, -340 + (((cc.z0 + cc.v * t) % 190) + 190) % 190); });
    trucks.forEach(tr => { const x = -160 + (((tr.x0 + tr.v * t) % 320) + 320) % 320; tr.g.position.set(x, 0, -78); });

    // ---- site workers + cranes (S8-S9, also S13 rebuild) ----
    const siteOn = (t >= T0(8) && t < tNight) || (t >= wn.next && t < T0(14));
    builders.forEach((v, n) => {
      v.visible = siteOn; if (!siteOn) return;
      const st = TOWERS[n % 7];
      if (n < 14) { const s = n % 2 ? 1 : -1; v.position.set(st.c.x + s * 1.6, st.hB || 0, st.front - 0.4); v.rotation.y = Math.PI / 2 * s; v.userData.walk(t + n, true); }
      else walkLine(v, t + n, -40, 40, 60 + (n % 4) * 3, 1.5 + (n % 3) * 0.4, n / 20);
    });
    cranes.forEach((c, n) => { c.group.visible = siteOn && !(t >= T0(9) && t < T0(13)); const st = n ? B : M; c.aim(st.c.x + Math.sin(t * 0.7 + n) * 4, (st.hB || 0) + 2 + Math.abs(Math.sin(t * 1.3 + n)) * 4, st.c.z + 3); });

    // ---- S6-S7 close-up: cement fails, water welds ----
    const topY = 4 * 0.8;           // top of course 4 on W1 (where the new block goes)
    const BX = -13.6, BZ = 72;
    cementBag.visible = t >= T0(6) && t < T0(7); cementBag.position.set(-16.5, topY, 72);
    mortar.forEach((m, n) => {
      m.visible = t >= T0(6) && t < T0(7); if (!m.visible) return;
      const crack = prog(t, wn.cement + 0.5, 1.4, ease.in);
      m.position.set(BX - 0.5 + (n % 3) * 0.45, topY + 0.08 - crack * (1.5 + n * 0.5), BZ + (n < 3 ? -0.1 : 0.15) + crack * (n - 2.5) * 0.4);
      m.rotation.set(crack * n, crack * 2, 0); m.material.color.setHex(0x7d7f84);
    });
    setBlock.visible = t >= T0(6) && t < T0(8);
    { const drop = t < wn.stack ? 0 : prog(t, wn.stack, 0.9, ease.out); setBlock.position.set(BX, topY + 0.4 + 1.6 * (1 - drop) + (t < T0(7) ? 2.5 : 0), BZ); setBlock.visible = t >= T0(7) && t < T0(8); }
    pourer.visible = t >= T0(7) && t < T0(8);
    pourer.position.set(-11.3, topY, 72); pourer.rotation.y = Math.PI; pourer.userData.walk(t, false);
    const pouring = t >= wn.pour && t < wn.freezes + 0.4;
    can.visible = pourer.visible; can.position.set(-12.0, topY + 1.15, 72); can.rotation.z = pouring ? 0.9 : 0.2; can.rotation.y = Math.PI;
    stream.visible = pouring && pourer.visible;
    if (stream.visible) { const a = V3(-12.45, topY + 1.3, 72), b = V3(BX + 0.82, topY + 0.75, 72); stream.position.copy(a); stream.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); stream.scale.set(1 + 0.2 * Math.sin(t * 30), a.distanceTo(b), 1); }
    const fz = t >= T0(7) && t < T0(8) ? prog(t, wn.minus, 1.2) : 0;
    frostSeam.visible = frostSeam2.visible = t >= wn.pour && t < T0(8);
    frostSeam.position.set(BX + 0.8, topY + 0.4, BZ); frostSeam2.position.set(BX, topY + 0.02, BZ);
    frostM.emissiveIntensity = 0.2 + 1.3 * fz; frostM.color.setRGB(0.6 + 0.4 * fz, 0.85 + 0.15 * fz, 1);

    // ---- S10: light strip slid into tower A ----
    const sOn = t >= T0(10) && t < T0(11);
    lighter.visible = sOn; strip.visible = sOn;
    if (sOn) { const slide = prog(t, wn.strips - 0.2, 1.4, ease.inOut);
      lighter.position.set(-20.6 + 0.0, 0, 56.9); lighter.rotation.y = Math.PI; lighter.userData.walk(t, false); lighter.userData.arms.forEach(a => (a.rotation.z = -1.3 - 0.3 * slide));
      strip.position.set(lerp(-21.0, -23.4, slide), 1.2, 56.1); stripM.emissiveIntensity = 4; }

    // ---- S11 Gus gag ----
    let gOn = false;
    if (t >= T0(11) - 0.05 && t < T0(12)) {
      gOn = true; gus.scale.setScalar(0.9); unfold();
      const hop = prog(t, T0(11) - 0.05, 0.5, ease.out);
      gus.position.set(GUSG.x + 1.2 * (1 - hop), GUSG.y + 0.9 * Math.sin(hop * Math.PI), GUSG.z + 0.6 * (1 - hop));
      gus.rotation.set(0, Math.PI / 2 - 0.6, 0);
      const spread = prog(t, wn.spreads + 0.1, 0.5), shiver = t >= wn.chill - 0.2 ? 1 : 0;
      if (hop < 0.98) gus.userData.flap(t, true);
      else if (!shiver) { wings.forEach(w => { w.rotation.set(w.userData.side * (0.15 - 0.15 * spread + 0.06 * Math.sin(t * 5)), 0.6 * spread * w.userData.side, 0); }); head.rotation.z = 0.18 * spread; }
      else { fold(); wings.forEach(w => (w.scale.z = 0.35)); head.rotation.z = -0.1; gus.position.x += 0.05 * Math.sin(t * 70); gus.position.z += 0.03 * Math.sin(t * 53); gus.rotation.z = 0.04 * Math.sin(t * 61); }
    } else if (t >= T0(15) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(15), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 2.4 * (1 - land), -0.6 * (1 - land)));
      gus.rotation.set(0, finalFace(t) + 1.12, 0);
      if (land < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.y = -0.5 + 0.12 * Math.sin(t * 2.2); head.rotation.z = 0.05 * Math.sin(t * 3);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = gOn;

    // ---- S12 crowds through the gate + sliders ----
    const cOn = t >= T0(12) && t < T0(13);
    crowd.forEach((v, n) => {
      v.visible = cOn || (t >= T0(14) && t < T0(15) && n < 18); if (!v.visible) return;
      const lane = (n % 4 - 1.5) * 1.1, d = ((n * 7.3 + t * (1.3 + (n % 3) * 0.2)) % 60);
      v.position.set(lane + Math.sin(n) * 0.3 + (n >= 20 ? -8 - (n % 5) * 2 : 0), 0, 110 - d); v.rotation.y = Math.PI / 2; v.userData.walk(t + n, true);
      if (n >= 20) v.position.z = 100 - d * 0.5;
      if (v.position.z < 74) v.visible = false;
    });
    sliders.forEach((v, n) => { v.visible = cOn; if (!cOn) return; const u = ((t * 0.45 + n / 3) % 1); const a = Math.atan2(6.4, 16);
      v.position.set(29.4 - u * 16.6, 6.45 - u * 6.6 + 0.2, 64); v.rotation.set(0, Math.PI, -a); v.userData.arms.forEach(a2 => (a2.rotation.z = -2.6)); });

    // ---- snow particles around the camera ----
    const snowAmt = t >= T0(13) && t < wn.next ? 0.4 : 1;
    const ahead = camRef.pos.clone().addScaledVector(camRef.dir, 7);
    flakes.userData.update(t, ahead, 16, 0.09 * snowAmt, [0.6, -1.6, 0.2], 0.6);
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.42, 0.25, clamp((t - T0(15)) / (END - T0(15))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }));
  dir.post.push((t, cam) => { cam.rotateY(0.009 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3)); cam.rotateX(0.008 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld();
    camRef.pos.copy(cam.position); cam.getWorldDirection(camRef.dir); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookP = new THREE.CatmullRomCurve3([V3(0, 5.5, -330), V3(0, 5.2, -250), V3(0, 4.6, -175), V3(0.4, 3.0, -134), V3(1.1, 1.8, -113.4)]);
  dir
    // S0 hook: skim low over the frozen river, across the bank, onto the empty plot
    .follow(0, (t, u) => { const k = clamp(0.7 * u + 0.3 * ease.out(u)); const p = hookP.getPointAt(k); const q = hookP.getPointAt(Math.min(1, k + 0.06));
      const lk = V3(q.x, q.y - 1.5, q.z).lerp(V3(2, 1.6, -109), clamp((k - 0.72) / 0.22)); return { pos: [p.x, p.y, p.z], look: [lk.x, lk.y, lk.z] }; }, { fov: 70 })
    // S1 orbit the rising concrete hall
    .follow(T0(1), (t, u) => { const a = lerp(1.1, -0.35, u), R = lerp(34, 27, u); return { pos: [Math.sin(a) * R, lerp(4, 9, u), 45 + Math.cos(a) * R], look: [0, 4, 45] }; }, { fov: 60 })
    // S2 low among the bored passers-by
    .follow(T0(2), (t, u) => ({ pos: [lerp(-19, 1, u), 1.7, lerp(64.5, 63, u)], look: [lerp(-6, 8, u), 3.5, 45] }), { fov: 62 })
    // S3 the hall sinks; swoop over the bank to the frozen river
    .follow(T0(3), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(10, -4, e), lerp(30, 5, e), lerp(10, -40, e)], look: [lerp(0, 2, e), 0, lerp(-45, -64, e)] }; }, { fov: 64 })
    // S4 saw crews: track alongside the blades
    .follow(T0(4), (t, u) => { const x = 7 + ((t * 1.6 + 9) % 13); return { pos: [x - 3.2, lerp(1.9, 1.5, u), -60.5], look: [x + 0.8, 0.3, -64.8] }; }, { fov: 64 })
    // S5 the block is hooked out of the water
    .follow(T0(5), (t, u) => ({ pos: [lerp(9, 4.2, u), lerp(3.0, 1.8, u), lerp(-47.5, -51, u)], look: [lerp(0.6, 1.6, u), 0.4, lerp(-58, -55, u)] }), { fov: 62 })
    // S6 on top of the wall: cement crumbles
    .follow(T0(6), (t, u) => { const a = lerp(0.75, -0.2, u), R = lerp(5.2, 4.0, u); return { pos: [-14.2 + Math.sin(a) * R, lerp(5.2, 4.4, u), 72 + Math.cos(a) * R], look: [-14.4, 3.1, 72] }; }, { fov: 60 })
    // S7 a block set, water poured, joint freezes
    .follow(T0(7), (t, u) => { const a = lerp(-0.85, 0.15, u), R = lerp(5.0, 3.8, u); return { pos: [-13.2 + Math.sin(a) * R, lerp(5.0, 4.2, u), 72 + Math.cos(a) * R], look: [lerp(-13.4, -13.0, u), 3.4, 72] }; }, { fov: 60 })
    // S8 the site: wide orbit while the towers rise
    .follow(T0(8), (t, u) => { const a = lerp(1.05, -0.45, u), R = lerp(62, 50, u); return { pos: [Math.sin(a) * R, lerp(22, 15, u), 45 + Math.cos(a) * R], look: [0, 8, 45] }; }, { fov: 58 })
    // S9 low front: towers top out, then night falls
    .follow(T0(9), (t, u) => ({ pos: [lerp(34, -8, u), lerp(4, 12, u), lerp(94, 90, u)], look: [lerp(6, -2, u), lerp(17, 13, u), 45] }), { fov: 62 })
    // S10 a strip slid into a block, then rise as the towers light up
    .follow(T0(10), (t, u) => { const e = ease.inOut(clamp((t - (wn.strips + 0.9)) / (T1(10) - wn.strips - 0.9)));
      return { pos: [lerp(-17.4, -6, e) + 0.6 * (1 - e) * Math.sin(t * 0.8), lerp(2.0, 24, e), lerp(61.2, 122, e)], look: [lerp(-21.8, -2, e), lerp(1.3, 14, e), lerp(56, 45, e)] }; }, { fov: 60 })
    // S11 Gus at the orange wall
    .follow(T0(11), (t, u) => { const a = lerp(1.25, 0.75, u), R = lerp(4.6, 3.4, u); return { pos: [-14.2 + Math.sin(a) * R, lerp(1.5, 1.1, u), 73.6 + Math.cos(a) * R], look: [-14.3, 0.75, 73.6] }; }, { fov: 56 })
    // S12 crowds streaming in under the gate, slide on the right
    .follow(T0(12), (t, u) => ({ pos: [lerp(9, 6, u), lerp(2.2, 3.4, u), lerp(100, 90, u)], look: [lerp(2, 4, u), 5, 62] }), { fov: 62 })
    // S13 spring melt, then winter rebuild: wide orbit
    .follow(T0(13), (t, u) => { const a = lerp(-0.95, 0.65, u), R = lerp(84, 70, u); return { pos: [Math.sin(a) * R, lerp(28, 36, u), 45 + Math.cos(a) * R], look: [0, 8, 45] }; }, { fov: 58 })
    // S14 reveal: crane up over the plaza at golden hour
    .follow(T0(14), (t, u) => ({ pos: [lerp(40, 8, u), lerp(3, 11, u), lerp(106, 100, u)], look: [lerp(8, 0, u), lerp(11, 14, u), 45] }), { fov: 60 })
    // S15 Gus on the plaza, camera gliding toward him
    .follow(T0(15), (t, u) => {
      const d = lerp(9.0, 8.5, clamp((t - T0(15)) / (END - T0(15)))), cy = 0.6 + 0.1957 * d;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy, GUSF.z + dz * d], look: [GUSF.x, cy, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.one, wn.nobody, wn.twist, wn.n40, wn.n16, wn.n700, wn.cement, wn.pour, wn.minus, wn.n10k, wn.n200k, wn.three, wn.dark, wn.every, wn.chill, wn.n1985, wn.n1999, wn.next, T0(14) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.nobody - 0.2, type: 'thud' }, { t: wn.stack + 0.8, type: 'thud' }, { t: wn.freezes, type: 'ding' }, { t: wn.every, type: 'ding' }, { t: wn.chill, type: 'pop' }, { t: T0(14) + 0.3, type: 'ding' });

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

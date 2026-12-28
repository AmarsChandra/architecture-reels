// Puma Punku (Tiwanaku, Bolivia) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: flat altiplano around the origin (y = 0). Village + road to the north (-z), Lake Titicaca beyond (z < -470),
// snowy peaks far behind. Red sandstone quarry to the south (+z). Work pads near the origin, the platform at P.
import { sm, mergeColored, stdMat, instanced, unitBox, prismGeo, makeDirector, groundTex, stoneTex,
  hBlockGeo, iClampGeo, profileGeo, llama, worker, hudP } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && w.s < after + 6 && re.test(w.w)); return w ? w.s : fb; };
  const w4km = at(/^four/i, 0, 2.6), w1500 = at(/fifteen|1500/i, T0(1), T0(1) + 0.1), wFrost = at(/frost/i, T0(2), T0(2) + 1.2);
  const wShake = at(/shak/i, T0(2), T0(2) + 1.8), wSlump = at(/slump/i, T0(2), T0(2) + 3.6);
  const wFlat = at(/flat/i, T0(3), T0(3) + 2.2), wCorner = at(/corner/i, T0(3), T0(3) + 3.0), wMM = at(/millim/i, T0(4), T0(4) + 3.0);
  const wLock = at(/lock/i, T0(5), T0(5) + 2.0), wKit = at(/kit/i, T0(5), T0(5) + 3.0), w10 = at(/^10|^ten/i, T0(6), T0(6) + 3.4);
  const w130 = at(/130|hundred/i, T0(7), T0(7) + 1.4), w80 = at(/^80|eighty/i, T0(7), T0(7) + 3.3);
  const wSoft = at(/soft/i, T0(8), T0(8) + 1.0), wAnd = at(/andesite|andesite/i, T0(8), T0(8) + 3.6);
  const wSock = at(/eye|^i/i, T0(9), T0(9) + 2.0), wMolten = at(/molten/i, T0(10), T0(10) + 0.7), wStaple = at(/staple/i, T0(10), T0(10) + 3.2);
  const wH = at(/block/i, T0(11), T0(11) + 3.0), wRepeat = at(/repeat/i, T0(11), T0(11) + 3.5), wMaster = at(/master/i, T0(12), T0(12) + 1.6), wCopied = at(/copied/i, T0(12), T0(12) + 3.4);
  const wBar = at(/barbell/i, T0(13), T0(13) + 2.6), wTopple = at(/topple/i, T0(13), T0(13) + 3.4);
  const wPlat = at(/platform/i, T0(14), T0(14) + 2.0), wDebated = at(/debated/i, T0(14), T0(14) + 4.6);
  const wScatter = at(/scatter/i, T0(15), T0(15) + 2.0), w2018 = at(/2018|twenty/i, T0(16), T0(16) + 0.1), w4pc = at(/^4|^four/i, T0(16) + 1, T0(16) + 2.4);
  const wName = at(/puma/i, T0(17), T0(17) + 2.0);

  // quake windows -> camera shake
  const Q2 = [wShake - 0.1, T1(2) + 0.05];
  const bump = (t, [a, b]) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
  const quake = t => bump(t, Q2);
  const dir = makeDirector(anim, camera, t => 0.16 * quake(t));

  scene.fog.near = 360; scene.fog.far = 2800;

  // ---------------- terrain ----------------
  const noise = (x, z) => 1.6 * Math.sin(x * 0.031 + z * 0.019) + 1.1 * Math.sin(x * 0.083 - z * 0.061 + 1.3) + 0.6 * Math.sin(z * 0.13 + x * 0.05);
  const H = (x, z) => {
    let h = 0;
    if (z < -440) h = -5 * sm((-440 - z) / 40);                                   // lake shore
    const ax = Math.abs(x);
    if (ax > 260 && z > -440) h += (ax - 260) * 0.12 + noise(x, z) * 3 * sm((ax - 260) / 80);
    if (z > 470) h += (z - 470) * 0.18 + noise(x, z) * 2 * sm((z - 470) / 60);
    if (ax < 260 && z > -440 && z < 470) h += 0.35 * noise(x * 1.7, z * 1.7) * sm((Math.hypot(x, z + 30) - 150) / 80);
    return h;
  };
  {
    const x0 = -1000, x1 = 1000, z0 = -700, z1 = 1000, step = 8;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, (x1 - x0) / step, (z1 - z0) / step); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), c2 = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
      const n = Math.sin(x * 0.11) * Math.sin(z * 0.13) * 0.5 + 0.5;
      if (y < -0.8) c.set(0xb9a98a); else { c.set(0xb8a874); c2.set(0x9aa065); c.lerp(c2, n * 0.7); }
      if (Math.abs(x) < 7 && z < -108 && z > -440) c.set(0x8f8576);                     // dirt road
      c.multiplyScalar(0.93 + (((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1) * 0.12);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const uvA = g.attributes.uv; for (let i = 0; i < p.count; i++) uvA.setXY(i, p.getX(i) / 7, p.getZ(i) / 7);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, stdMat(0xffffff, { vertexColors: true, flat: true, map: groundTex() })); m.receiveShadow = true; scene.add(m);
  }
  // Lake Titicaca
  { const wm = new THREE.Mesh(new THREE.PlaneGeometry(5000, 2400), stdMat(0x3f7fae, { roughness: 0.75 })); wm.rotation.x = -Math.PI / 2; wm.position.set(0, -0.7, -1640); wm.receiveShadow = true; scene.add(wm); }
  // far snowy range
  { const rM = rng(5); const rock = stdMat(0x6d6878, { flat: true }), snow = stdMat(0xf6f7fb, { flat: true });
    for (let i = 0; i < 14; i++) {
      const x = -1700 + i * 260 + (rM() - 0.5) * 120, z = -1350 - rM() * 300, hgt = 200 + rM() * 200, r = 220 + rM() * 140;
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, hgt, 6 + Math.floor(rM() * 3)), rock); c.position.set(x, hgt / 2 - 10, z); scene.add(c);
      const s = new THREE.Mesh(new THREE.ConeGeometry(r * 0.365, hgt * 0.365, c.geometry.parameters.radialSegments), snow); s.position.set(x, hgt * 0.82 - 10 + 0.5, z); scene.add(s);
    }
    for (let i = 0; i < 10; i++) { // brown hills left/right/south
      const sgn = i % 2 ? 1 : -1, x = sgn * (520 + rM() * 300), z = -300 + rM() * 1200, hgt = 50 + rM() * 70;
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), stdMat(0x9c8a66, { flat: true })); const R = 170 + rM() * 90; c.scale.set(R, hgt, R * (0.7 + rM() * 0.5)); c.rotation.y = rM() * 3; c.position.set(x, H(x, z) - hgt * 0.35, z); scene.add(c);
    }
  }

  // ---------------- materials ----------------
  const sTex = stoneTex(); sTex.repeat.set(0.6, 0.6);
  const ANDE = stdMat(0x8e9093, { map: sTex, roughness: 0.85 });
  const SAND = stdMat(0xb0583e, { map: sTex, roughness: 0.95 });
  const SAND2 = stdMat(0x9e4d36, { map: sTex, roughness: 0.95 });
  const BRONZE = stdMat(0xb87a3d, { metalness: 0.6, roughness: 0.35 });
  const HOT = stdMat(0xffa23a, { emissive: 0xff6a10, ei: 1.6 });
  const SOCK = stdMat(0x2c2622);
  const hGeo = hBlockGeo(1, 1, 0.62);

  // ---------------- ichu grass tufts ----------------
  const clumps = [];
  { const rG = rng(31), cols = [0xa99a55, 0x9a8f4c, 0xb3a462, 0x8c8a48];
    const blocked = (x, z) => Math.hypot(x - 10, z + 31) < 9 || (Math.abs(x) < 36 && z > -96 && z < -44) || Math.hypot(x + 30, z - 12) < 7 || Math.hypot(x + 8, z - 20) < 5 || (Math.abs(x) < 12 && z > -19 && z < -7) || (Math.abs(x) < 8 && z < -100 && z > -440) || (x > 20 && x < 52 && z > 115 && z < 165);
    for (let n = 0; n < 6500; n++) {
      const x = (rG() - 0.5) * 520, z = -440 + rG() * 900; if (blocked(x, z)) continue;
      if (z < -100 && z > -350 && Math.abs(x) < 130) continue;
      const s = 0.6 + rG() * 0.9; clumps.push({ p: [x, H(x, z) + 0.18 * s, z], s: [s * 1.2, s * 0.55, s * 1.2], r: rG() * 6, c: cols[Math.floor(rG() * 4)] });
    }
    for (let n = 0; n < 900; n++) { const x = 2 + rG() * 26, z = -100 + rG() * 75; if (blocked(x, z)) continue; const s = 0.6 + rG() * 0.9; clumps.push({ p: [x, H(x, z) + 0.18 * s, z], s: [s * 1.2, s * 0.55, s * 1.2], r: rG() * 6, c: cols[Math.floor(rG() * 4)] }); }
    const cg = new THREE.IcosahedronGeometry(0.45, 0); instanced(scene, cg, stdMat(0xffffff, { flat: true }), clumps, { cast: false });
  }

  // ---------------- village + road ----------------
  const walls = [], roofs = [], hboxes = [];
  { const rH = rng(77), WALLC = [0xd8b68a, 0xcda57a, 0xe2c59c, 0xc29870, 0xd9bfa0], ROOFC = [0x9aa3ab, 0xb3542f, 0x8d969e, 0xa9472b, 0xc0c4c6];
    for (let gx = -130; gx < 130; gx += 12) for (let gz = -340; gz < -112; gz += 12) {
      if (Math.abs(gx + 6) < 12) continue;
      if (((gz + 340) / 12) % 4 === 3) continue;
      const x = gx + 6 + (rH() - 0.5) * 1.5, z = gz + 6 + (rH() - 0.5) * 1.5; if (rH() < 0.18) continue;
      const w = 7 + rH() * 3, d = 7 + rH() * 3, h = 3 + rH() * 2.6;
      walls.push({ p: [x, h / 2, z], s: [w, h, d], c: WALLC[Math.floor(rH() * WALLC.length)] });
      roofs.push({ p: [x, h + 0.8, z], s: [w + 0.6, 1.6, d + 0.6], r: rH() < 0.5 ? 0 : Math.PI / 2, c: ROOFC[Math.floor(rH() * ROOFC.length)] });
      hboxes.push([x, z, w, d, h + 1.6]);
    }
    instanced(scene, unitBox(), stdMat(0xffffff), walls);
    instanced(scene, prismGeo(), stdMat(0xffffff, { flat: true }), roofs);
    const wins = []; walls.forEach(hw => { const [x, y, z] = hw.p; if (Math.abs(x) > 30) return; const face = x < 0 ? x + hw.s[0] / 2 + 0.05 : x - hw.s[0] / 2 - 0.05;
      for (let a = -hw.s[2] / 2 + 1.4; a < hw.s[2] / 2 - 1; a += 2.4) wins.push({ p: [face, y + 0.3, z + a], s: [0.12, 1.1, 0.8], c: 0x4a3a2e }); });
    instanced(scene, unitBox(), stdMat(0xffffff), wins, { cast: false });
  }
  const traffic = []; { const rC = rng(9), CC = style.PALETTE.cars;
    for (let i = 0; i < 14; i++) { const dirn = i % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], CC[i % CC.length], dirn > 0 ? -Math.PI / 2 : Math.PI / 2); traffic.push({ c, z0: -440 + rC() * 420, v: dirn * (9 + rC() * 5), x: dirn > 0 ? 2.2 : -2.2 }); }
    const bus = new THREE.Group(); kit.box(bus, [2.4, 2.6, 9], 0xf2c14e, [0, 0.4, 0]); kit.box(bus, [2.45, 0.8, 8.2], 0x2d3a46, [0, 1.8, 0.2]); scene.add(bus); traffic.push({ c: bus, z0: -380, v: 10, x: 2.4, bus: true }); }
  const villagers = []; { const rV = rng(12); for (let i = 0; i < 30; i++) { const p = kit.person(scene, [0, 0, 0]); villagers.push({ p, x: (rV() < 0.5 ? -1 : 1) * (5 + rV() * 1.2), z0: -440 + rV() * 400, v: (rV() - 0.5) * 3 }); } }
  // reed boats on the lake
  const boats = []; { for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 6, 4, 8), stdMat(0xd9b35c, { flat: true })); hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.8); hull.position.y = 0.2; g.add(hull);
    for (const s of [1, -1]) { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2, 6), hull.material); tip.position.set(s * 3.9, 1.0, 0); tip.rotation.z = -s * 0.6; g.add(tip); }
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.4), stdMat(0xe9dcc0)); sail.material.side = THREE.DoubleSide; sail.position.y = 2.6; sail.rotation.y = Math.PI / 2; g.add(sail);
    g.position.set(-90 + i * 36, -0.5, -520 - (i % 3) * 30); scene.add(g); boats.push(g); } }

  // ---------------- work site people / llamas ----------------
  const llamas = [0xf1ebe0, 0x8a5a3a, 0xe9e2d6, 0x5b4636, 0xf4f0e8].map(c => llama(kit, scene, c));
  const TUN = [0xa8452e, 0x2f6f8f, 0xc98b2b, 0x6b8e3a, 0x8c3b5c, 0xd06b3c];
  const crew = []; for (let i = 0; i < 10; i++) crew.push(worker(kit, scene, TUN[i % TUN.length]));
  const rawPile = []; { const rr = rng(44); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + rr() * 0.3, 0), stdMat([0x8a7d6a, 0x7d7262, 0x958a76][i % 3], { flat: true, map: sTex })); m.position.set(-22 + rr() * 4, 0.3 + rr() * 0.6, 6 + rr() * 3); m.rotation.set(rr() * 3, rr() * 3, 0); m.castShadow = true; scene.add(m); rawPile.push(m); } }

  // ---------------- A: naive rough wall (S1-S2) ----------------
  const A = V3(-30, 0, 12);
  const roughMats = [0x8a7d6a, 0x7d7262, 0x958a76].map(c => stdMat(c, { flat: true, map: sTex }));
  const roughBase = roughMats.map(m => m.color.clone());
  const rough = []; { const rr = rng(101);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      const r = 0.42 + rr() * 0.2, m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), roughMats[(row + i) % 3]); m.castShadow = m.receiveShadow = true; scene.add(m);
      const p = V3(A.x - 4 + i * 0.95 + (row % 2) * 0.45 + (rr() - 0.5) * 0.2, 0.42 + row * 0.72, A.z + (rr() - 0.5) * 0.35);
      const fall = row >= 2 || rr() < 0.25;
      const q = fall ? V3(p.x + (rr() - 0.5) * 1.6, r * 0.8, A.z + 0.9 + rr() * 2.4) : V3(p.x + (rr() - 0.5) * 0.4, p.y - 0.12 * row, p.z + (rr() - 0.5) * 0.5);
      rough.push({ m, p, q, r0: V3(rr() * 3, rr() * 3, rr() * 3), dr: V3((rr() - 0.5) * 4, (rr() - 0.5) * 2, (rr() - 0.5) * 4), td: T0(1) + 0.15 + (row * 9 + i) * 0.075 + rr() * 0.1, tf: wShake + 0.25 + rr() * 1.1 + row * 0.15, fall });
    } }
  const mud = kit.box(scene, [8.8, 2.4, 0.7], 0x6e5843, [A.x + 0.2, 0, A.z]); mud.visible = false;
  const frostBits = []; { const rr = rng(55); const fm = stdMat(0xffffff, { emissive: 0xcfe8ff, ei: 0.6 }); for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.07 + rr() * 0.05), fm); const s = rough[Math.floor(rr() * rough.length)]; m.userData = { s, off: V3((rr() - 0.5) * 0.8, 0.25 + rr() * 0.3, 0.3 + rr() * 0.2), ph: rr() * 6 }; scene.add(m); frostBits.push(m); } }

  // ---------------- B: the cutting bench (S3, S4, S5, S8, S9-S10) ----------------
  const B = V3(-8, 0, 20);
  kit.box(scene, [7.5, 0.06, 5], 0xc7b38e, [B.x, 0, B.z]);
  // S3/S4 rough boulder -> cut block
  const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), stdMat(0x8f8a84, { flat: true, map: sTex })); boulder.position.set(B.x, 0.75, B.z); boulder.castShadow = true; scene.add(boulder);
  const cutBlock = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.0), ANDE); cutBlock.position.set(B.x, 0.5, B.z); cutBlock.castShadow = cutBlock.receiveShadow = true; scene.add(cutBlock);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cutBlock.geometry), new THREE.LineBasicMaterial({ color: 0xffd23f })); cutBlock.add(edges); edges.scale.setScalar(1.004);
  const chips = []; { const cm = stdMat(0x9a9590, { flat: true }); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.06 + (i % 4) * 0.025), cm); scene.add(m); chips.push(m); } }
  const masons = [worker(kit, scene, 0x2f6f8f), worker(kit, scene, 0xc98b2b)];
  const hammers = masons.map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), stdMat(0x55524e, { flat: true })); scene.add(m); return m; });
  const straight = kit.box(scene, [0.06, 0.05, 1.3], 0x8a6a4a, [0, 0, 0], { center: true }); straight.visible = false;
  // S5 interlocking pair
  const PL = [[0, 0], [1.2, 0], [1.2, 0.35], [0.85, 0.35], [0.85, 0.72], [1.2, 0.72], [1.2, 1.0], [0, 1.0]];
  const PR = [[1.2, 0], [2.4, 0], [2.4, 1.0], [1.2, 1.0], [1.2, 0.72], [0.85, 0.72], [0.85, 0.35], [1.2, 0.35]];
  const ANDE2 = stdMat(0x75787c, { map: sTex, roughness: 0.85 }), ANDE3 = stdMat(0xa2a4a6, { map: sTex, roughness: 0.85 });
  const lockL = new THREE.Mesh(profileGeo(PL, 1.0), ANDE), lockR = new THREE.Mesh(profileGeo(PR, 1.0), ANDE2);
  const lockTop = new THREE.Mesh(profileGeo([[0.3, 0], [2.1, 0], [2.1, 0.5], [1.5, 0.5], [1.5, 0.25], [0.9, 0.25], [0.9, 0.5], [0.3, 0.5]], 1.0), ANDE3);
  [lockL, lockR, lockTop].forEach(m => { m.castShadow = m.receiveShadow = true; scene.add(m); m.visible = false; });
  // S8 sandstone vs andesite
  const softBlock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.0), SAND); softBlock.castShadow = true; scene.add(softBlock);
  const softCorner = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.4), SAND); softCorner.castShadow = true; scene.add(softCorner);
  const redChips = []; { for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.06 + (i % 3) * 0.03), SAND2); scene.add(m); redChips.push(m); } }
  const hardPiece = new THREE.Mesh(hGeo, ANDE); hardPiece.castShadow = true; scene.add(hardPiece);
  // S9-S10 socket + pour
  const jointL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.2), ANDE), jointR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.2), ANDE);
  jointL.position.set(B.x - 0.71, 0.45, B.z); jointR.position.set(B.x + 0.71, 0.45, B.z); [jointL, jointR].forEach(m => { m.castShadow = m.receiveShadow = true; scene.add(m); });
  const clampG = iClampGeo(0.9, 0.42, 0.06);
  const socket = new THREE.Mesh(clampG, SOCK); socket.rotation.y = Math.PI / 2; socket.position.set(B.x, 0.9, B.z); scene.add(socket);
  const fill = new THREE.Mesh(clampG, HOT.clone()); fill.rotation.y = Math.PI / 2; fill.position.set(B.x, 0.9, B.z); scene.add(fill);
  const crucible = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.4, 10, 1, true), stdMat(0x7a4a30)); c.material.side = THREE.DoubleSide; crucible.add(c);
    const melt = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), HOT); melt.rotation.x = -Math.PI / 2; melt.position.y = 0.12; crucible.add(melt);
    const h1 = kit.rod(crucible, [0.26, 0, 0], [1.4, 0.3, 0], 0.03, 0x6b4a2e); scene.add(crucible); }
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 8), HOT); scene.add(stream);
  const glow = new THREE.PointLight(0xff8a30, 0, 4); scene.add(glow);
  const pourer = worker(kit, scene, 0x8c3b5c);

  // ---------------- quarry + route (S6) ----------------
  const Q = V3(60, 0, 420);
  { const qm = SAND; const rq = rng(66);
    for (let i = 0; i < 9; i++) { const w = 18 + rq() * 12, h = 10 + rq() * 12, d = 14 + rq() * 8; const m = kit.box(scene, [w, h, d], 0, [Q.x - 50 + i * 12, -1, Q.z + 12 + rq() * 10], { material: qm }); m.rotation.y = (rq() - 0.5) * 0.4; }
    for (let i = 0; i < 6; i++) kit.box(scene, [6, 2.4 + i * 1.6, 4], 0, [Q.x - 22 + i * 7, -0.2, Q.z - 2], { material: SAND2 });
    for (let i = 0; i < 6; i++) { const wk = worker(kit, scene, TUN[i % 6]); wk.position.set(Q.x - 18 + i * 6, 0, Q.z - 8); }
    for (let i = 0; i < 5; i++) { const s = kit.box(scene, [4.5, 0.9, 3], 0, [Q.x - 14 + i * 7, 0, Q.z - 16], { material: SAND }); s.rotation.y = (rq() - 0.5) * 0.3; }
  }
  const dashes = []; { const dm = stdMat(0xffd23f, { emissive: 0xffb000, ei: 0.5 });
    for (let k = 0; k < 70; k++) { const u = k / 69; const x = lerp(8, Q.x, u) + Math.sin(u * 5) * 6, z = lerp(28, Q.z - 22, u); const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 3), dm); m.position.set(x, H(x, z) + 0.12, z); m.lookAt(lerp(8, Q.x, u + 0.01) + Math.sin((u + 0.01) * 5) * 6, m.position.y, lerp(28, Q.z - 22, u + 0.01)); scene.add(m); dashes.push({ m, u }); } }

  // ---------------- giant slab on a sledge + 80 cars (S7) ----------------
  const slab = new THREE.Group(); scene.add(slab);
  { kit.box(slab, [5.2, 0.8, 7.8], 0, [0, 0.45, 0], { material: SAND }); kit.box(slab, [5.2, 0.27, 1.4], 0, [0, 1.25, 3.2], { material: SAND2 }); kit.box(slab, [1.2, 0.27, 5.0], 0, [-2.0, 1.25, -0.6], { material: SAND2 });
    kit.box(slab, [0.35, 0.4, 8.6], 0x7a5a3a, [-1.9, 0, 0]); kit.box(slab, [0.35, 0.4, 8.6], 0x7a5a3a, [1.9, 0, 0]); }
  const SL = V3(30, 0, 150);
  const haulers = [], ropes = [];
  for (let i = 0; i < 16; i++) { const w = worker(kit, scene, TUN[i % TUN.length]); haulers.push(w); }
  for (const s of [-1, 1]) ropes.push(kit.rod(scene, [0, 0, 0], [0, 0, 1], 0.05, 0xcaa76a));
  const carItems = [], cabItems = [];
  { const CC = style.PALETTE.cars; let n = 0; for (let y = 0; y < 10; y++) for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 4; iz++, n++) {
      const x = 42 + ix * 4.5, z = SL.z - 3 + iz * 2.05, yy = y * 1.62; carItems.push({ p: [x, yy + 0.55, z], s: [4.2, 0.9, 1.8], c: CC[n % CC.length], y }); cabItems.push({ p: [x - 0.2, yy + 1.25, z], s: [2.3, 0.55, 1.6], c: 0x2d3a46, y }); } }
  const carMesh = instanced(scene, unitBox(), stdMat(0xffffff), carItems), cabMesh = instanced(scene, unitBox(), stdMat(0xffffff), cabItems);
  const _d = new THREE.Object3D();
  const setStack = (mesh, items, k) => { items.forEach((o, i) => { const kk = clamp(k * 10 - o.y); _d.position.set(o.p[0], o.p[1] + (1 - ease.out(kk)) * 6, o.p[2]); _d.scale.set(o.s[0] * Math.max(0.001, kk), o.s[1] * Math.max(0.001, kk), o.s[2] * Math.max(0.001, kk)); _d.rotation.set(0, 0, 0); _d.updateMatrix(); mesh.setMatrixAt(i, _d.matrix); }); mesh.instanceMatrix.needsUpdate = true; };

  // ---------------- G: H-block rows (S11-S13) ----------------
  const G = V3(0, 0, -12);
  const hero = new THREE.Mesh(hGeo, ANDE); hero.castShadow = hero.receiveShadow = true; hero.position.copy(G); scene.add(hero);
  const rows = [[], [], []];
  for (let r = 0; r < 3; r++) for (let i = -7; i <= 7; i++) { if (r === 0 && i === 0) continue; const m = new THREE.Mesh(hGeo, ANDE); m.castShadow = m.receiveShadow = true; m.position.set(G.x + i * 1.25, 0, G.z - r * 2.4); scene.add(m); rows[r].push({ m, i }); }
  const tmpl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.12, 1.12, 0.74)), new THREE.LineBasicMaterial({ color: 0xffd23f })); scene.add(tmpl);
  const tmplFill = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 0.74), stdMat(0xffd23f, { transparent: true, opacity: 0.22, emissive: 0xffb000, ei: 0.4 })); tmpl.add(tmplFill);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const barbell = new THREE.Mesh(iClampGeo(1.4, 0.6, 0.14), BRONZE); barbell.castShadow = true; scene.add(barbell);
  const GG = V3(3.2, 0, -9.4), GYAW = -0.65;

  // ---------------- P: the platform (S14-S18) ----------------
  const P = V3(0, 0, -70), TH = 2.2, TIERS = [[56, 40], [42, 30], [28, 18]];
  const plat = new THREE.Group(); plat.position.copy(P); scene.add(plat);
  const tierG = TIERS.map(([w, d], k) => {
    const g = new THREE.Group(); plat.add(g);
    kit.box(g, [w - 0.4, TH, d - 0.4], 0x8f7356, [0, k * TH, 0]);
    const clad = [], pave = []; const rr = rng(200 + k);
    const side = (len, fx) => { for (let a = -len / 2 + 1.35; a < len / 2 - 1; a += 2.7) fx(a); };
    side(w, a => { for (const s of [1, -1]) clad.push({ p: [a, k * TH + TH / 2, s * (d / 2 - 0.1)], s: [2.6, TH - 0.08, 0.3], c: [0xb0583e, 0xa24f38, 0xbb6446][Math.floor(rr() * 3)] }); });
    side(d, a => { for (const s of [1, -1]) clad.push({ p: [s * (w / 2 - 0.1), k * TH + TH / 2, a], s: [0.3, TH - 0.08, 2.6], c: [0xb0583e, 0xa24f38, 0xbb6446][Math.floor(rr() * 3)] }); });
    for (let x = -w / 2 + 2; x < w / 2 - 1; x += 4) for (let z = -d / 2 + 2; z < d / 2 - 1; z += 4) pave.push({ p: [x, (k + 1) * TH + 0.03, z], s: [3.85, 0.08, 3.85], c: [0xb76a4e, 0xa95d44, 0xc27756, 0x9c5640][Math.floor(rr() * 4)] });
    instanced(g, unitBox(), stdMat(0xffffff, { map: sTex }), clad); instanced(g, unitBox(), stdMat(0xffffff, { map: sTex }), pave, { cast: false });
    return g;
  });
  // stepped stair in front
  for (let k = 0; k < 3; k++) for (let s = 0; s < 4; s++) kit.box(tierG[k], [6, TH / 4, 1.0], 0, [0, k * TH + s * TH / 4, TIERS[k][1] / 2 + (3 - s) * 1.0 - 0.2], { material: ANDE });
  // loose pieces on top (they scatter in S15): H-block walls, gateway, slabs
  const topY = 3 * TH, loose = [];
  const rS = rng(321);
  const mound = (x, z) => { let y = 0; TIERS.forEach(([w, d], k) => { if (Math.abs(x - P.x) < w / 2 && Math.abs(z - P.z) < d / 2) y = (k + 1) * TH; }); return y; };
  const addLoose = (geo, mat, a, tiltBig = 0) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; scene.add(m);
    const ang = rS() * 6.28, rad = 14 + rS() * 30, sx = P.x + Math.cos(ang) * rad * 1.3, sz = P.z + Math.sin(ang) * rad * 0.9;
    const o = { m, a: a.clone(), ra: new THREE.Euler(0, 0, 0), b: V3(sx, 0, sz), rb: new THREE.Euler((rS() < 0.5 ? -1 : 1) * (tiltBig ? Math.PI / 2 : rS() * 0.25), rS() * 6, (rS() - 0.5) * 0.3), t0: rS() * 0.9 };
    loose.push(o); return o; };
  for (let i = -6; i <= 6; i++) { addLoose(hGeo, ANDE, V3(P.x + i * 1.25, topY, P.z + 7.5), true); addLoose(hGeo, ANDE, V3(P.x + i * 1.25, topY, P.z - 7.5), true); }
  const postGeo = new THREE.BoxGeometry(0.9, 3.2, 0.7); postGeo.translate(0, 1.6, 0);
  const lintGeo = new THREE.BoxGeometry(3.8, 0.8, 0.8); lintGeo.translate(0, 0.4, 0);
  addLoose(postGeo, ANDE, V3(P.x - 1.4, topY, P.z)); addLoose(postGeo, ANDE, V3(P.x + 1.4, topY, P.z)); addLoose(lintGeo, ANDE, V3(P.x, topY + 3.2, P.z));
  const bigSlabGeo = new THREE.BoxGeometry(3.4, 0.6, 2.4); bigSlabGeo.translate(0, 0.3, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; addLoose(bigSlabGeo, i % 2 ? SAND : SAND2, V3(P.x + Math.cos(a) * 25, TH, P.z + Math.sin(a) * 17)); }
  // fix the scattered spots of the props near the end shot
  const gusSlab = loose[loose.length - 3]; gusSlab.b.set(7, 0, -36); gusSlab.rb.set(0, 0.35, 0);
  const nearH = loose[3]; nearH.b.set(1.5, 0, -33.5); nearH.rb.set(-Math.PI / 2, 0.5, 0);
  const nearH2 = loose[6]; nearH2.b.set(12.5, 0, -38.5); nearH2.rb.set(-Math.PI / 2, -0.4, 0.1);
  loose.forEach(o => { const yb = mound(o.b.x, o.b.z) * 0.35; o.b.y = yb + (Math.abs(o.rb.x) > 1 ? 0.31 : 0); });
  // tourists
  const tourists = []; { const rT = rng(88); for (let i = 0; i < 16; i++) { const p = kit.person(scene, [0, 0, 0]); tourists.push({ p, a0: rT() * 6.28, r: 30 + rT() * 8, v: (rT() < 0.5 ? -1 : 1) * (0.05 + rT() * 0.04) }); } }

  const endWalk = []; { for (let i = 0; i < 5; i++) endWalk.push(kit.person(scene, [0, 0, 0])); }
  const endLl = [llama(kit, scene, 0xf1ebe0), llama(kit, scene, 0x8a5a3a)];

  // ---------------- 3D-print table (S16) ----------------
  const TB = V3(-30, 0, 12);
  const table = new THREE.Group(); table.position.copy(TB); scene.add(table);
  kit.box(table, [2.6, 0.08, 1.4], 0xe8e2d6, [0, 0.9, 0]);
  for (const [x, z] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) kit.box(table, [0.08, 0.9, 0.08], 0x6b6b6b, [x, 0, z]);
  const minis = []; { const wm = stdMat(0xf4f4f0, { roughness: 0.6 }); const sc = 0.07;
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(TIERS[k][0] * sc * 0.4, TH * sc * 1.2, TIERS[k][1] * sc * 0.4), wm); m.castShadow = true; table.add(m); minis.push({ m, a: V3(0, 0.98 + (k + 0.5) * TH * sc * 1.2, 0), from: V3(-0.9 + k * 0.5, 0.98, 0.45) }); }
    for (let i = -3; i <= 3; i++) { const m = new THREE.Mesh(hGeo, wm); m.scale.setScalar(0.11); m.castShadow = true; table.add(m); minis.push({ m, a: V3(i * 0.14, 0.98 + 3 * TH * sc * 1.2, 0.2), from: V3(0.5 + (i + 3) * 0.1, 0.98, -0.45 + (i % 2) * 0.12) }); }
  }
  const researchers = [kit.person(scene, [TB.x - 1.6, 0, TB.z - 0.3]), kit.person(scene, [TB.x + 1.7, 0, TB.z + 0.2]), kit.person(scene, [TB.x + 0.4, 0, TB.z - 1.3])];

  // ---------------- labels ----------------
  const L_ = (txt, color = '#ffffff') => { const s = kit.label(scene, txt, [0, 0, 0], 1, { color }); s.visible = false; return s; };
  const L = {
    up: L_('NEARLY 4 KM UP'), rough: L_('ROUGH STONE + MUD'), frost: L_('FROST + QUAKES', '#ff8a6b'),
    flat: L_('FLAT FACES'), corner: L_('SHARP CORNERS', '#ffe066'), mm: L_('≈ 1 MM FLAT'), kit: L_('LOCKS LIKE A KIT'),
    km: L_('QUARRY: 10 KM'), t130: L_('≈ 130 TONNES'), cars: L_('= 80 CARS'), soft: L_('SANDSTONE: SOFT', '#ffb08a'), hard: L_('ANDESITE: HARD'),
    sock: L_('I-SHAPED SOCKET'), molten: L_('MOLTEN COPPER ALLOY', '#ffc070'), hb: L_('THE H-BLOCK'), master: L_('ONE MASTER', '#ffe066'), copies: L_('MANY COPIES'),
    plat: L_('PLATFORM COMPLEX'), debated: L_('USE: DEBATED', '#ffe9c4'), scat: L_('SCATTERED'), y2018: L_('2018'), pc4: L_('4% SCALE'),
    title: L_('PUMA PUNKU'), sub: L_('Tiwanaku · Bolivia', '#ffe9c4'),
  };
  const best = kit.bubble(scene, 'Personal best!', [0, 0, 0], 1); best.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1); nextB.visible = false;
  const pend = [], hudAt = (s, t, a, b, sy, frac = 0.042) => pend.push([s, t, a, b, sy, frac]);
  const hudNow = (s, t, a, b, sy, frac) => { if (t >= a && t < b) hudP(s, camera, 0, sy, frac, prog(t, a, 0.35, ease.back)); else s.visible = false; };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const vis = (list, v) => list.forEach(o => (o.visible = v));

  // ---------------- timeline ----------------
  on(t => {
    dir.apply(t);
    const cp = camera.position;
    focusSun(clamp(cp.x, -200, 200), clamp(cp.z - 20, -300, 400));
    setGolden(prog(t, T0(17) - 0.2, 1.2));
    const qk = quake(t);

    // village life + lake
    traffic.forEach(c => { const z = -440 + ((((c.z0 + 440) + c.v * t) % 330) + 330) % 330; c.c.position.set(c.x, 0, z); c.c.rotation.y = c.bus ? (c.v > 0 ? 0 : Math.PI) : (c.v > 0 ? -Math.PI / 2 : Math.PI / 2); c.c.visible = t < T0(1) || t >= T0(14); });
    villagers.forEach((v, n) => { const z = -440 + ((((v.z0 + 440) + v.v * t) % 320) + 320) % 320; v.p.position.set(v.x, Math.abs(Math.sin(t * 7 + n)) * 0.06, z); v.p.visible = t < T0(1) || t >= T0(14); });
    boats.forEach((b, n) => { b.position.x = -90 + n * 36 + t * 1.2; b.rotation.z = Math.sin(t * 1.3 + n) * 0.04; });

    // llamas: wander near the site in S0-S2, near the mound at the end
    llamas.forEach((l, n) => {
      const early = t < T0(3), late = t >= T0(17) && t < T0(18);
      l.visible = early || late;
      if (early) { const x = -24 + n * 2.6 + t * 0.9, z = 4 - n * 1.4; l.position.set(x, 0, z); l.rotation.y = 0; }
      else if (late) { const x = -16 + n * 3.4 + (t - T0(17)) * 0.8, z = -33 - (n % 3) * 2.2; l.position.set(x, 0, z); l.rotation.y = 0; }
      l.userData.walk(t + n);
    });
    // crew around the naive wall (S0-S2), carrying
    crew.forEach((c, n) => { c.visible = t < T0(3); const a = n / crew.length * 6.28; const side = n % 2 ? 1 : -1, row = Math.floor(n / 2); c.position.set(A.x + side * (5.6 + (row % 2) * 0.8) + Math.sin(t * 1.5 + n) * 0.4, Math.abs(Math.sin(t * 7 + n)) * 0.08 + qk * 0.15 * Math.abs(Math.sin(t * 25 + n)), A.z - 1.6 - row * 1.1); c.rotation.y = side > 0 ? Math.PI : 0; });
    vis(rawPile, t < T0(3));

    // A: naive wall builds (S1) then frost + quake slump (S2)
    const frost = prog(t, wFrost - 0.2, 0.8) * (t < T0(3) ? 1 : 0);
    roughMats.forEach((m, i) => m.color.copy(roughBase[i]).lerp(new THREE.Color(0xe8f2ff), frost * 0.55));
    rough.forEach(s => {
      const on = t >= s.td - 0.6 && t < T0(3); s.m.visible = on; if (!on) return;
      const kd = prog(t, s.td - 0.6, 0.6, ease.in), kf = s.fall ? prog(t, s.tf, 0.7, ease.in) : prog(t, s.tf, 1.0, ease.out);
      const p = s.p.clone().add(V3(0, (1 - kd) * 6, 0)).lerp(s.q, kf);
      if (kf > 0 && kf < 1 && s.fall) p.y += Math.sin(kf * Math.PI) * 0.6;
      p.x += qk * 0.08 * Math.sin(t * 40 + s.p.x * 3);
      s.m.position.copy(p); s.m.rotation.set(s.r0.x + s.dr.x * kf, s.r0.y + s.dr.y * kf, s.r0.z + s.dr.z * kf);
    });
    mud.visible = t >= T0(1) + 1.0 && t < T0(3); { const k = prog(t, T0(1) + 1.0, 2.0), ks = prog(t, wShake + 0.6, 1.6); mud.scale.set(1, Math.max(0.01, k * (1 - 0.6 * ks)), 1 + ks * 0.6); mud.position.y = 0; }
    frostBits.forEach(m => { const { s, off, ph } = m.userData; m.visible = frost > 0.05 && s.m.visible; if (!m.visible) return; m.position.copy(s.m.position).add(off); m.scale.setScalar(frost * (0.7 + 0.5 * Math.sin(t * 9 + ph))); m.rotation.y = t * 3 + ph; });

    // B: cut block (S3-S4)
    const sB = t >= T0(3) && t < T0(5);
    const kc = prog(t, T0(3) + 0.3, 1.4, ease.inOut);
    boulder.visible = sB && kc < 0.98; boulder.scale.setScalar(Math.max(0.01, 1 - kc * 0.55)); boulder.rotation.y = t * 0.4;
    cutBlock.visible = sB && kc > 0.02; cutBlock.scale.setScalar(Math.max(0.01, 0.3 + 0.7 * kc)); cutBlock.position.y = 0.5 * cutBlock.scale.y; cutBlock.rotation.y = t < T0(4) ? (1 - kc) * 1.2 + 0.25 : 0.25;
    edges.visible = t >= wCorner - 0.2 && t < T0(4); edges.material.color.setHSL(0.14, 1, 0.55 + 0.2 * Math.sin(t * 12));
    masons.forEach((m, n) => { m.visible = t >= T0(3) && t < T0(4) + 0.0; const s = n ? 1 : -1; m.position.set(B.x + s * 1.35, 0, B.z - 1.0); m.rotation.y = s > 0 ? -Math.PI * 0.85 : -Math.PI * 0.15;
      const h = hammers[n]; h.visible = m.visible; const sw = Math.abs(Math.sin(t * 9 + n * 1.6)); h.position.set(B.x + s * 0.95, 0.7 + sw * 0.9, B.z - 0.75); });
    chips.forEach((c, n) => { const per = 0.55, ph = ((t - T0(3)) - n * 0.05) % per, k = ph / per; c.visible = t >= T0(3) + 0.2 && t < T0(3) + 2.2 && k >= 0; if (!c.visible) return;
      const a = n * 2.4; c.position.set(B.x + Math.cos(a) * (0.6 + k * 1.2), 0.6 + Math.sin(k * Math.PI) * 0.9, B.z + Math.sin(a) * (0.5 + k * 1.0)); c.rotation.set(t * 8 + n, t * 6, 0); });
    straight.visible = t >= T0(4) + 0.3 && t < T0(5);
    if (straight.visible) { const k = prog(t, T0(4) + 0.3, 2.6, ease.inOut); const cb = cutBlock; const ca = Math.cos(cb.rotation.y), sa = Math.sin(cb.rotation.y);
      const off = lerp(-0.6, 0.6, k); straight.position.set(cb.position.x + ca * off + sa * 0, 1.0 + 0.03, cb.position.z - sa * off); straight.rotation.set(0, cb.rotation.y, 0); }

    // slab on its sledge (S6-S7)
    { const sS = t >= T0(6) && t < T0(8); slab.visible = sS; const z = SL.z - Math.max(0, t - T0(7)) * 0.9; slab.position.set(SL.x, 0, z);
      haulers.forEach((h, n) => { h.visible = sS; const s = n % 2 ? 1 : -1, j = Math.floor(n / 2); const step = Math.sin(t * 6 + n) * 0.08; h.position.set(SL.x + s * 1.3, Math.abs(step), z - 6 - j * 1.6); h.rotation.set(0.35 * s * 0, 0, 0); h.rotation.x = -0.3; });
      ropes.forEach((r, n) => { r.visible = sS; const s = n ? 1 : -1; const a = V3(SL.x + s * 1.3, 1.0, z - 6 - 7 * 1.6), b = V3(SL.x + s * 1.6, 0.7, z - 3.9); r.position.copy(a); r.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); r.scale.set(1, a.distanceTo(b), 1); });
      const kc = prog(t, w80 - 0.15, 0.7, ease.linear); carMesh.visible = cabMesh.visible = sS && kc > 0; setStack(carMesh, carItems, kc); setStack(cabMesh, cabItems, kc); }

    // B: interlock (S5)
    const s5 = t >= T0(5) && t < T0(6);
    [lockL, lockR, lockTop].forEach(m => (m.visible = s5));
    if (s5) { const kR = prog(t, T0(5) + 0.25, 1.1, ease.inOut), kT = prog(t, T0(5) + 1.5, 0.9, ease.out);
      lockL.position.set(B.x - 1.2, 0, B.z); lockR.position.set(B.x - 1.2 + 0.015 + (1 - kR) * 1.6, 0, B.z);
      lockTop.position.set(B.x - 1.2, 1.01 + (1 - kT) * 2.5, B.z); lockTop.rotation.y = (1 - kT) * 0.8; }

    // B: sandstone vs andesite (S8)
    const s8 = t >= T0(8) && t < T0(9);
    softBlock.visible = s8; hardPiece.visible = s8 && t >= wAnd - 0.3;
    softBlock.position.set(B.x - 1.0, 0.5, B.z); softCorner.visible = s8 && t < wSoft + 0.8;
    { const kf = prog(t, wSoft + 0.1, 0.7, ease.in); softCorner.position.set(B.x - 0.5 + kf * 0.5, 0.82 - kf * 0.62 + Math.sin(kf * 3) * 0.2, B.z + 0.3 + kf * 0.6); softCorner.rotation.set(kf * 2, 0, kf * 1.5); }
    redChips.forEach((c, n) => { const k = (((t - T0(8) - 0.3 - n * 0.05) % 1.2) + 1.2) % 1.2 / 0.9; c.visible = s8 && k > 0 && k < 1; if (!c.visible) return; const a = n * 2.1; c.position.set(B.x - 0.4 + Math.cos(a) * k * 0.9, 0.9 + Math.sin(k * Math.PI) * 0.5 - k * 0.8, B.z + 0.4 + Math.sin(a) * k * 0.7); });
    if (hardPiece.visible) { const k = prog(t, wAnd - 0.3, 0.5, ease.back); hardPiece.position.set(B.x + 1.0, 0, B.z); hardPiece.scale.setScalar(Math.max(0.01, k)); hardPiece.rotation.y = -0.4 + (1 - k) * 1.5; }

    // B: socket + pour (S9-S10)
    const s9 = t >= T0(9) && t < T0(11);
    vis([jointL, jointR], s9);
    socket.visible = s9; { const k = prog(t, wSock - 0.2, 0.8, ease.out); socket.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); }
    const kPour = prog(t, wMolten - 0.1, 1.4, ease.inOut), kCool = prog(t, wStaple - 0.4, 1.0);
    fill.visible = s9 && kPour > 0.01; fill.scale.set(1, Math.max(0.05, kPour) * 1.05, 1); fill.position.y = 0.9 - 0.06 + kPour * 0.065;
    fill.material.color.set(0xffa23a).lerp(new THREE.Color(0xb87a3d), kCool); fill.material.emissive.set(0xff6a10).multiplyScalar(1 - kCool); fill.material.metalness = 0.6 * kCool;
    const pouring = t >= wMolten - 0.4 && t < wStaple;
    crucible.visible = s9 && t >= T0(10) - 0.1 && t < wStaple + 0.6;
    { const tilt = prog(t, T0(10), 0.6) * (1 - prog(t, wStaple - 0.3, 0.6)); crucible.position.set(B.x - 0.4, 1.75, B.z); crucible.rotation.set(0, 0, -tilt * 1.2); }
    stream.visible = s9 && pouring && kPour < 0.995; stream.position.set(B.x - 0.12, 1.3, B.z); stream.scale.set(1, 0.8, 1);
    glow.intensity = s9 ? 3 * (pouring ? 1 : 0) + 2 * (1 - kCool) * (kPour > 0 ? 1 : 0) : 0; glow.position.set(B.x, 1.3, B.z + 0.3);
    pourer.visible = crucible.visible; pourer.position.set(B.x - 2.1, 0, B.z - 0.2); pourer.rotation.y = 0;
    chips.forEach((c, n) => { if (t < wSock - 0.2 || t > wSock + 1.4 || !s9) return; const k = ((t - wSock + 0.2) * 1.6 + n * 0.07) % 1; c.visible = true; const a = n * 2.4; c.position.set(B.x + Math.cos(a) * k * 0.7, 0.95 + Math.sin(k * Math.PI) * 0.5, B.z + Math.sin(a) * k * 0.7); });

    // G: hero H-block + rows (S11-S13)
    const sG = t >= T0(11) && t < T0(14);
    hero.visible = sG; hero.rotation.y = t < wH + 0.6 ? (1 - prog(t, T0(11), wH + 0.6 - T0(11), ease.out)) * 3.2 : 0;
    hero.position.y = 0;
    rows.forEach((row, r) => row.forEach(({ m, i }) => {
      let k;
      if (r === 0) k = prog(t, wRepeat - 0.2 + Math.abs(i) * 0.07, 0.35, ease.back);
      else { const tt = T0(12) + 0.3 + (r - 1) * 1.6 + (i + 7) * 0.085; k = prog(t, tt, 0.25, ease.back); }
      m.visible = sG && k > 0.01; m.scale.setScalar(Math.max(0.01, k));
    }));
    { const s12 = t >= T0(12) && t < T0(13); tmpl.visible = s12;
      if (s12) { const v = (t - T0(12) - 0.3) / 0.085, r = 1 + clamp(Math.floor((t - T0(12) - 0.3) / 1.6), 0, 1), within = ((t - T0(12) - 0.3) - (r - 1) * 1.6) / 0.085;
        const i = clamp(Math.floor(within), 0, 14) - 7, f = within - Math.floor(within);
        const hop = t < T0(12) + 0.3 ? 1 : Math.abs(Math.sin(f * Math.PI));
        tmpl.position.set(G.x + i * 1.25, 0.56 + hop * 0.6, G.z - r * 2.4); if (t > T0(12) + 0.3 + 3.2) tmpl.position.set(G.x + 7 * 1.25, 0.56 + 0.6 + (t - T0(12) - 3.5) * 1.5, G.z - 4.8); } }

    // Gus: S13 barbell gag; S18 on the slab
    let gOn = false;
    barbell.visible = false;
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; const u = t - T0(13);
      const kIn = prog(t, T0(13), 0.7, ease.out);
      gus.position.set(GG.x + lerp(-4, 0, kIn), lerp(3.5, 0, kIn), GG.z + lerp(3, 0, kIn));
      gus.rotation.set(0, GYAW, 0); gus.userData.flap(t, kIn < 0.98);
      const fwd = V3(Math.cos(GYAW), 0, -Math.sin(GYAW)), side = V3(Math.sin(GYAW), 0, Math.cos(GYAW));
      barbell.visible = true; barbell.rotation.set(0, GYAW, 0);
      const ground = GG.clone().addScaledVector(fwd, 1.05);
      const tTop = wTopple - 0.25;
      if (u < 1.0) { barbell.position.copy(ground); }
      else if (u < 1.3) { gus.rotation.z = -0.55 * Math.sin(prog(t, T0(13) + 1.0, 0.3) * Math.PI / 2); barbell.position.copy(ground); }
      else if (t < tTop) {
        const kl = prog(t, T0(13) + 1.3, 0.8, ease.out), tr = Math.sin(t * 45) * 0.04 * kl;
        gus.rotation.z = -0.55 * (1 - kl) + tr;
        const wob = t > T0(13) + 2.2 ? Math.sin((t - T0(13) - 2.2) * 11) * 0.22 * prog(t, T0(13) + 2.2, 0.8) : 0;
        gus.rotation.z += wob;
        gus.updateMatrixWorld(); const over = gus.localToWorld(V3(0.3, 1.7, 0));
        barbell.position.copy(ground.clone().lerp(over, kl)); barbell.rotation.z = gus.rotation.z;
        gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * (0.9 + Math.sin(t * 40) * 0.18) * kl; });
      } else {
        const kf = prog(t, tTop, 0.45, ease.in);
        gus.rotation.z = lerp(0.2, 1.45, kf); gus.position.y = Math.sin(kf * Math.PI) * 0.15;
        const land = GG.clone().addScaledVector(fwd, -1.9).addScaledVector(side, 0.2);
        gus.updateMatrixWorld(); const over = gus.localToWorld(V3(0.3, 1.7, 0));
        barbell.position.copy(over.lerp(land, kf)); barbell.position.y = Math.max(0, barbell.position.y + Math.sin(kf * Math.PI) * 0.6 * (1 - kf));
        barbell.rotation.set(0, GYAW, kf * 0.0);
        gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * (0.4 + 0.5 * Math.abs(Math.sin(t * 10))); });
      }
    }
    const tEndGus = T0(18);
    if (t >= T0(17) + 1.6) {
      gOn = true; const k = prog(t, T0(17) + 1.6, 1.2, ease.out);
      const top = V3(gusSlab.b.x, gusSlab.b.y + 0.6, gusSlab.b.z);
      gus.position.set(top.x + lerp(-6, 0, k), top.y + lerp(6, 0, k), top.z + lerp(-4, 0, k));
      gus.rotation.set(0, GEND + lerp(0.55, -0.75, clamp((t - T0(18)) / D(18))) + Math.sin(t * 2.3) * 0.1 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
      if (k > 0.98) gus.position.y += Math.abs(Math.sin(t * 4)) * 0.06;
      if (k > 0.98) gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * lerp(0.15, 1.0, prog(t, T0(17) + 2.8, 0.4)); });
    }
    gus.visible = gOn;

    // P: platform rises (S14), scatters (S15), stays as a low mound
    const sP = t >= T0(14);
    plat.visible = sP;
    tierG.forEach((g, k) => { const kr = prog(t, T0(14) + 0.15 + k * 0.85, 0.9, ease.out); g.position.y = -(k + 1) * TH * (1 - kr); g.visible = kr > 0.001; });
    const kS = prog(t, T0(15) + 0.2, 2.4, ease.inOut);
    plat.scale.y = lerp(1, 0.35, kS);
    loose.forEach((o, n) => {
      const kp = prog(t, T0(14) + 2.7 + (n % 13) * 0.08 + o.t0 * 0.3, 0.4, ease.back);
      o.m.visible = sP && kp > 0.01;
      const ks = prog(t, T0(15) + 0.2 + o.t0, 1.6, ease.inOut);
      const a = o.a.clone(); a.y = a.y * lerp(1, 0.35, kS);
      const p = a.lerp(o.b, ks); p.y += Math.sin(ks * Math.PI) * 2.5;
      o.m.position.copy(p); o.m.rotation.set(o.rb.x * ks, o.rb.y * ks, o.rb.z * ks); o.m.scale.setScalar(Math.max(0.01, kp));
    });
    tourists.forEach((tp, n) => { tp.p.visible = t >= T0(15) + 2.5; const a = tp.a0 + tp.v * t; tp.p.position.set(P.x + Math.cos(a) * tp.r * 1.2, Math.abs(Math.sin(t * 7 + n)) * 0.06, P.z + Math.sin(a) * tp.r * 0.95); tp.p.rotation.y = -a; });

    // walkers behind Gus at the end
    endWalk.forEach((p, n) => { p.visible = t >= T0(18) - 0.2; const dz = 7 + n * 2.6, v = n % 2 ? 1.3 : -1.3; p.position.set(7 - 8 + ((((t * v + n * 5) % 16) + 16) % 16), Math.abs(Math.sin(t * 7 + n)) * 0.06, -36 - dz); p.rotation.y = v > 0 ? 0 : Math.PI; });
    endLl.forEach((l, n) => { l.visible = t >= T0(18) - 0.2; l.position.set(-6 + n * 5 + (t - T0(18)) * 1.1, 0, -60 + n * 3); l.rotation.y = 0; l.userData.walk(t + n); });

    // table (S16)
    const s16 = t >= T0(16) && t < T0(17);
    table.visible = s16; vis(researchers, s16);
    minis.forEach((mn, n) => { const k = prog(t, T0(16) + 0.3 + n * 0.25, 0.5, ease.inOut); mn.m.position.copy(mn.from.clone().lerp(mn.a, k)); mn.m.position.y += Math.sin(k * Math.PI) * 0.25; });
    researchers.forEach((r, n) => (r.position.y = Math.abs(Math.sin(t * 3 + n)) * 0.04));

    // labels
    hudAt(L.up, t, w4km - 0.1, T0(1), 0.62);
    hudAt(L.rough, t, T0(1) + 0.9, T0(2), 0.62);
    hudAt(L.frost, t, wFrost, T0(3), 0.62);
    hudAt(L.flat, t, wFlat - 0.1, T0(4), 0.62);
    hudAt(L.corner, t, wCorner - 0.1, T0(4), 0.44);
    hudAt(L.mm, t, wMM - 0.1, T0(5), 0.62, 0.05);
    hudAt(L.kit, t, wKit - 0.6, T0(6), 0.62);
    hudAt(L.km, t, w10 - 0.1, T0(7), 0.62, 0.05);
    hudAt(L.t130, t, w130 - 0.1, T0(8), 0.62, 0.05);
    hudAt(L.cars, t, w80 - 0.1, T0(8), 0.44, 0.05);
    hudAt(L.soft, t, wSoft - 0.1, T0(9), 0.62);
    hudAt(L.hard, t, wAnd - 0.1, T0(9), 0.44);
    hudAt(L.sock, t, wSock - 0.1, T0(10), 0.62);
    hudAt(L.molten, t, wMolten - 0.1, T0(11), 0.62);
    hudAt(L.hb, t, wH - 0.2, T0(12), 0.62, 0.05);
    hudAt(L.master, t, wMaster - 0.1, T0(13), 0.62);
    hudAt(L.copies, t, wCopied - 0.2, T0(13), 0.44);
    hudAt(L.plat, t, wPlat - 0.1, T0(15), 0.62);
    hudAt(L.debated, t, wDebated - 0.5, T0(15), 0.44);
    hudAt(L.scat, t, wScatter - 0.1, T0(16), 0.62);
    hudAt(L.y2018, t, w2018 - 0.1, T0(17), 0.62, 0.05);
    hudAt(L.pc4, t, w4pc - 0.1, T0(17), 0.44, 0.05);
    hudAt(L.title, t, T0(17) + 0.3, T0(18), 0.62, 0.07);
    hudAt(L.sub, t, T0(17) + 0.8, T0(18), 0.44, 0.04);
    dir.apply(t); for (const a of pend.splice(0)) hudNow(...a);
    // bubbles beside Gus (kept out of the caption band)
    camera.updateMatrixWorld();
    let hp = null;
    if (gus.visible) { const lf = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / camera.aspect)); camera.updateProjectionMatrix();
      gus.updateMatrixWorld(true); hp = gus.localToWorld(V3(0.7, 1.4, 0)).project(camera); camera.fov = lf; camera.updateProjectionMatrix(); }
    if (hp && t >= wTopple + 0.35 && t < T0(14)) hudP(best, camera, clamp(hp.x - 0.1, -0.85, 0.2), clamp(hp.y + 0.15, 0.22, 0.6), 0.055, prog(t, wTopple + 0.35, 0.35, ease.back)); else best.visible = false;
    if (hp && t >= T0(18) + 0.4) hudP(nextB, camera, clamp(hp.x + 0.17, -0.8, 0.45), -0.29, 0.058, prog(t, T0(18) + 0.4, 0.35, ease.back)); else nextB.visible = false;
  });

  // ---------------- camera ----------------
  const P_ = (x, y, z) => [x, y, z];
  const orbitPath = (c, a0, a1, r0, r1, h0, h1, lookY = 0) => (u) => { const k = ease.cruise(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [c.x + Math.sin(a) * r, c.y + lerp(h0, h1, k), c.z + Math.cos(a) * r], look: [c.x, c.y + lookY, c.z] }; };
  // S0 hook: dive off the lake, skim the village roofs and the road, arrive at the empty site
  dir.add({ t0: 0, path: (u, t) => {
    const k = 1 - Math.pow(1 - u, 1.4), z = lerp(-345, -40, k), x = 9.5 + Math.sin(u * 9) * 2.0;
    const y = lerp(8.7, 3.0, sm((z + 108) / 40)) + 1.3 * sm((u - 0.85) / 0.15);
    const ahead = V3(x * 0.2 - 3 * Math.sin(t * 2.4), 0.8, z + 50), site = V3(-24, 1.6, 10);
    const look = ahead.lerp(site, sm((u - 0.7) / 0.3));
    return { pos: [x, y, z], look: look.toArray(), roll: 0.3 * Math.sin(t * 3.6 + 0.6) * (1 - sm((u - 0.75) / 0.25)) };
  }, fov: 62 });
  // S1-S2 the naive wall builds, frosts, shakes, slumps
  dir.add({ t0: T0(1), path: orbitPath(V3(A.x, 1.2, A.z), 0.75, -0.55, 10.5, 7.2, 3.4, 1.8, 0.2) });
  // S3 rough boulder becomes a crisp block (close orbit)
  dir.add({ t0: T0(3), path: orbitPath(V3(B.x, 0.55, B.z), -0.9, 0.5, 3.5, 2.7, 1.5, 1.0, 0.35) });
  // S4 macro: skim the top face at a grazing angle
  dir.add({ t0: T0(4), path: (u) => { const k = ease.cruise(u); return { pos: [B.x + lerp(-1.9, 0.9, k), lerp(1.35, 1.12, k), B.z + lerp(1.7, 1.25, k)], look: [B.x + lerp(-0.2, 0.6, k), 0.95, B.z + lerp(-0.1, -0.2, k)] }; } });
  // S5 the interlocking pair
  dir.add({ t0: T0(5), path: orbitPath(V3(B.x - 0.0, 0.55, B.z), 0.6, -0.3, 3.9, 3.2, 1.6, 1.0, 0.45) });
  // S6 race along the route to the quarry
  dir.add({ t0: T0(6), path: (u) => { const k = ease.cruise(u), zz = lerp(30, 300, k), x = lerp(4, 48, k) + Math.sin(k * 5) * 6;
    return { pos: [x, lerp(7, 15, k), zz], look: [lerp(20, Q.x, k * 0.9), 2, zz + 90] }; }, fov: 58 });
  // S7 the giant slab on its sledge + the car stack
  dir.add({ t0: T0(7), path: (u) => { const k = ease.cruise(u); return { pos: [lerp(22, 21, k), lerp(2.0, 5.0, k), lerp(SL.z - 13, SL.z - 17, k)], look: [lerp(33, 39, k), lerp(2.6, 8.5, k), SL.z + 1] }; }, fov: 58 });
  // S8 soft sandstone vs hard andesite
  dir.add({ t0: T0(8), path: orbitPath(V3(B.x, 0.5, B.z), -0.8, 0.75, 3.7, 3.0, 1.7, 0.8, 0.45) });
  // S9-S10 socket across the seam, then the pour
  dir.add({ t0: T0(9), path: (u) => { const k = ease.cruise(u), a = lerp(-0.9, 0.8, k), r = lerp(2.9, 2.2, k); return { pos: [B.x + Math.sin(a) * r, lerp(2.6, 1.9, k), B.z + Math.cos(a) * r], look: [B.x - 0.05, lerp(0.9, 1.15, k), B.z] }; } });
  // S11 the hero H-block, then the row
  dir.add({ t0: T0(11), path: (u) => { const k = ease.cruise(u); return { pos: [G.x + lerp(1.0, -2.8, k), lerp(0.95, 1.7, k), G.z + lerp(1.9, 3.3, k)], look: [G.x + lerp(0, 2.4, k), lerp(0.75, 0.9, k), G.z] }; } });
  // S12 the template stamps copies
  dir.add({ t0: T0(12), path: (u) => { const k = ease.cruise(u); return { pos: [G.x + lerp(-9, 5, k), lerp(4.5, 5.5, k), G.z + 4], look: [G.x + lerp(-5, 7, k), 0.3, G.z - 3.8] }; } });
  // S13 Gus and the barbell
  dir.add({ t0: T0(13), path: (u) => { const k = ease.cruise(u), a = lerp(0.55, 0.05, k), r = lerp(4.3, 3.7, k); return { pos: [GG.x + 0.1 + Math.sin(a) * r, lerp(1.3, 1.1, k), GG.z + Math.cos(a) * r], look: [GG.x - 0.2, 1.35, GG.z] }; } });
  // S14 the platform rises
  dir.add({ t0: T0(14), path: (u) => { const k = ease.cruise(u); return { pos: [lerp(14, -30, k), lerp(3, 20, k), lerp(-26, -10, k)], look: [P.x, lerp(2, 3, k), P.z] }; }, fov: 58 });
  // S15 it scatters
  dir.add({ t0: T0(15), path: orbitPath(V3(P.x, 1, P.z), -0.6, 0.35, 58, 48, 16, 9, 0) });
  // S16 the 3D-printed model on the table
  dir.add({ t0: T0(16), path: orbitPath(V3(TB.x, 1.0, TB.z), 0.6, -0.5, 3.1, 2.4, 1.1, 0.8, 0.05) });
  // S17 golden-hour reveal over the scattered field
  dir.add({ t0: T0(17), path: (u) => { const k = ease.cruise(u); return { pos: [lerp(-5, -15, k), lerp(1.4, 8.5, k), lerp(-27.5, -16, k)], look: [lerp(1.5, 0, k), lerp(0.6, 2.5, k), lerp(-34, -60, k)] }; }, fov: 55 });
  // S18 alongside Gus on his slab
  const GEND = -1.0;  // Gus yaw for the end (three-quarter toward the camera)
  const gTopEnd = V3(gusSlab.b.x, gusSlab.b.y + 0.6, gusSlab.b.z);
  const ENDD = 7.3;
  dir.add({ t0: T0(18), path: (u) => { const a = lerp(1.0, -0.75, u), d = lerp(ENDD, ENDD * 0.96, u);
    const c = gTopEnd.clone().setY(gTopEnd.y + 0.7);
    const pos = V3(c.x + Math.sin(a) * d, c.y + 0.25, c.z + Math.cos(a) * d);
    return { pos: pos.toArray(), look: [c.x, c.y + 0.25 + 0.25 * d, c.z] }; }, fov: 50 });

  dir.punch([w4km, w1500, wSlump, wFlat, wMM, wLock, w10, w130, w80, wAnd, wSock, wMolten, wH, wCopied, wTopple, wDebated, w2018, w4pc, wName].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w4km, T0(1) + 0.9, wFrost, wFlat, wCorner, wMM, wKit, w10, w130, w80, wSoft, wAnd, wSock, wMolten, wH, wMaster, wCopied, wPlat, wDebated, wScatter, w2018, w4pc, T0(17) + 0.3, T0(18) + 0.4, wTopple + 0.35].forEach(t => t != null && sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wSlump, type: 'thud' }, { t: T0(5) + 1.35, type: 'thud' }, { t: T0(5) + 2.4, type: 'thud' }, { t: wStaple, type: 'ding' }, { t: wTopple + 0.2, type: 'thud' }, { t: T0(14) + 1.0, type: 'thud' }, { t: T0(14) + 1.9, type: 'thud' }, { t: T0(14) + 2.7, type: 'thud' }, { t: wRepeat, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity checks (console) ----------------
  const probs = [];
  for (let t = 0; t < DUR; t += 0.1) {
    dir.apply(t); const p = camera.position;
    if (p.y < H(p.x, p.z) + 0.5) probs.push(`${t.toFixed(1)} ground`);
    if (hboxes.some(b => Math.abs(p.x - b[0]) < b[2] / 2 + 0.5 && Math.abs(p.z - b[1]) < b[3] / 2 + 0.5 && p.y < b[4] + 0.5)) probs.push(`${t.toFixed(1)} house`);
  }
  if (probs.length) console.error('CAMERA: ' + probs.slice(0, 40).join(', '));
  // end-frame Gus framing in the real (portrait) frustum
  { const realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / camera.aspect));
    for (const t of [T0(18) + 0.05, T0(18) + 2, DUR - 0.034]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = []; gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(V3(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(o.matrixWorld).project(camera)); });
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), w = (Math.max(...xs) - Math.min(...xs)) / 2, top = (1 - Math.max(...ys)) / 2, bot = (1 - Math.min(...ys)) / 2;
      console.error(`GUS t=${t.toFixed(2)} width ${(w * 100).toFixed(1)}% top ${(top * 100).toFixed(1)}% bottom ${(bot * 100).toFixed(1)}% centre ${((top + bot) / 2 * 100).toFixed(1)}%`);
      camera.fov = lf; camera.updateProjectionMatrix();
    } }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

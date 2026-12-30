// Singing Ringing Tree (hilltop above Burnley, Lancashire): a wind-powered sound sculpture made of stacked steel pipes.
// Wind across an open pipe end makes it hum; lengths give notes; slots tune; twisted rings spiral into a leaning tree.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, instBoxes, withFollow, placeHud, headPivot, setRod, segDist } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const UPV = V3(0, 1, 0);
  const SN = { hook: 0, leafy: 1, bend: 2, twist: 3, bottle: 4, pipeEnd: 5, one: 6, lengths: 7, slots: 8, stack: 9, lean: 10, anyDir: 11, gag1: 12, gag2: 13, chord: 14, finale: 15, reveal: 16, follow: 17 };

  // ---------------- terrain ----------------
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const H = (x, z) => {
    const d = Math.sqrt(x * x + (z * 0.55) * (z * 0.55)), s = Math.max(0, d - 4);
    let h = -0.3 * (s - 10 * (1 - Math.exp(-s / 10)));
    h += (0.5 * Math.sin(x * 0.13) * Math.cos(z * 0.11) + 0.25 * Math.sin(x * 0.37 + z * 0.23) + 2.5 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.017)) * smooth(8, 40, d);
    return Math.max(-100, h);
  };
  const grassTex = canvasTex(256, 256, (g, w, h) => {
    const r = rnd(77); g.fillStyle = '#d6d6d0'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 60; n++) { g.fillStyle = r() > 0.5 ? 'rgba(60,55,40,0.25)' : 'rgba(255,255,235,0.3)'; g.beginPath(); g.arc(r() * w, r() * h, 8 + r() * 22, 0, 7); g.fill(); }
    for (let n = 0; n < 1700; n++) {
      const x = r() * w, y = r() * h, l = 5 + r() * 12; g.strokeStyle = r() > 0.5 ? `rgba(35,40,20,${0.14 + r() * 0.16})` : `rgba(255,255,225,${0.14 + r() * 0.16})`; g.lineWidth = 1.5 + r() * 2;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + (r() - 0.5) * 6, y + dy - l); g.stroke(); }
    }
  });
  {
    const N = 300, geo = new THREE.PlaneGeometry(2, 2, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const map = u => Math.sign(u) * (Math.abs(u) * 34 + Math.pow(Math.abs(u), 3) * 1500);
    for (let i = 0; i < pos.count; i++) { const x = map(pos.getX(i)), z = map(pos.getZ(i)); pos.setXYZ(i, x, H(x, z), z); }
    const g2 = geo.toNonIndexed(); g2.computeVertexNormals();
    const p2 = g2.attributes.position, col = new Float32Array(p2.count * 3), c = new THREE.Color(), r = rng(3);
    const pal = [0x8a9a55, 0x7d8f4c, 0x9aa060, 0x8c7f55, 0x75864a, 0xa29a62];
    for (let f = 0; f < p2.count; f += 3) {
      const x = p2.getX(f), z = p2.getZ(f), y = p2.getY(f);
      c.set(pal[Math.floor(r() * pal.length)]);
      if (y < -95) c.set(r() > 0.5 ? 0x86a85e : 0x7c9e58);                            // valley fields
      if (Math.abs(x + 0.3) < 0.9 && z < -4 && z > -200) c.set(0xb7a988);                // the track up the ridge
      if (Math.hypot(x, z) < 2.6) c.set(0xb9b2a5);
      for (let k = 0; k < 3; k++) { col[(f + k) * 3] = c.r; col[(f + k) * 3 + 1] = c.g; col[(f + k) * 3 + 2] = c.b; }
    }
    g2.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const uv = new Float32Array(p2.count * 2); for (let i = 0; i < p2.count; i++) { uv[i * 2] = p2.getX(i) / 2.2; uv[i * 2 + 1] = p2.getZ(i) / 2.2; }
    g2.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ map: grassTex, vertexColors: true, roughness: 1, flatShading: true }));
    m.receiveShadow = true; scene.add(m);
  }
  // paved pad at the summit
  const paveTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(5); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 170 + Math.floor(r() * 60); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(i * 32, j * 32, 32, 32); } g.strokeStyle = '#6d675c'; g.lineWidth = 3; for (let k = 0; k <= 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } });
  paveTex.repeat.set(3, 3);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.16, 24), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 })); pad.position.y = 0.0; pad.receiveShadow = true; scene.add(pad);
  const PADY = 0.08;

  // ---------------- dry stone walls ----------------
  const stones = [], caps = [];
  const rW = rng(21);
  const walls = [];   // segments for camera check {A,B,top}
  function wall(pts, top = 1.0, flatCap = false) {
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, z0] = pts[k], [x1, z1] = pts[k + 1], L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
      walls.push({ A: V3(x0, 0, z0), B: V3(x1, 0, z1), top });
      for (let s = 0; s < L; s += 0.42) {
        const x = lerp(x0, x1, s / L), z = lerp(z0, z1, s / L), g = H(x, z);
        for (let row = 0; row < 3; row++) {
          const h = 0.24 + rW() * 0.08, w = 0.34 + rW() * 0.14;
          stones.push({ p: [x + (rW() - 0.5) * 0.05, g + row * 0.27 + h / 2, z + (rW() - 0.5) * 0.05], s: [w, h, 0.62 - row * 0.1], ry: ry + (rW() - 0.5) * 0.12, c: [0x5a564f, 0x8c877c, 0x46433e, 0xa39e92, 0x6f6a62][Math.floor(rW() * 5)] });
        }
        if (flatCap) caps.push({ p: [x, g + top - 0.06, z], s: [0.44, 0.12, 0.5], ry, c: 0x77736b });
        else caps.push({ p: [x, g + 0.81 + 0.1, z], s: [0.14 + rW() * 0.05, 0.22 + rW() * 0.08, 0.42], ry: ry + (rW() - 0.5) * 0.2, rz: (rW() - 0.5) * 0.3, c: 0x6a665f });
      }
    }
  }
  const RIDGE = [[4.6, -9], [4.2, -40], [5.5, -80], [4.8, -120], [6, -170], [5, -215]];
  const wallX = z => { for (let k = 0; k < RIDGE.length - 1; k++) { const [x0, z0] = RIDGE[k], [x1, z1] = RIDGE[k + 1]; if (z <= z0 && z >= z1) return lerp(x0, x1, (z0 - z) / (z0 - z1)); } return RIDGE[0][0]; };
  const HOOKOFF = 0.95;
  wall(RIDGE);                 // ridge wall beside the track
  const WALLZ = -3.6, WX0 = -6, WX1 = 5;
  // summit wall (Gus' final perch): flat top at y=1.0 (summit ground is flat there)
  {
    const L = WX1 - WX0; walls.push({ A: V3(WX0, 0, WALLZ), B: V3(WX1, 0, WALLZ), top: 1.0 });
    for (let s = 0; s < L; s += 0.42) {
      const x = WX0 + s;
      for (let row = 0; row < 3; row++) { const h = 0.26 + rW() * 0.04, w = 0.34 + rW() * 0.14; stones.push({ p: [x, row * 0.29 + h / 2 - 0.02, WALLZ + (rW() - 0.5) * 0.04], s: [w, h, 0.6 - row * 0.08], ry: (rW() - 0.5) * 0.1, c: [0x5a564f, 0x8c877c, 0x46433e, 0xa39e92, 0x6f6a62][Math.floor(rW() * 5)] }); }
      caps.push({ p: [x + 0.21, 0.94, WALLZ], s: [0.43, 0.12, 0.52], ry: (rW() - 0.5) * 0.05, c: 0x7a766e });
    }
  }
  // field walls on the flanks
  for (let n = 0; n < 14; n++) {
    const a = rW() * Math.PI * 2, r0 = 40 + rW() * 160, pts = [];
    for (let k = 0; k < 6; k++) { const rr = r0 + k * 30; pts.push([Math.cos(a + k * 0.04) * rr, Math.sin(a + k * 0.04) * rr / 0.55]); }
    if (pts.some(([x, z]) => Math.abs(x - 3) < 14 && z < 0 && z > -230)) continue;
    wall(pts);
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), stones, true);
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), caps, true);

  // ---------------- grass tufts (sway in the wind), heather, rocks ----------------
  const rG = rng(9);
  const tuftGeo = new THREE.ConeGeometry(0.07, 0.42, 4); tuftGeo.translate(0, 0.21, 0);
  const tufts = [];
  const okTuft = (x, z) => Math.hypot(x, z) > 2.7 && !(Math.abs(x + 0.3) < 0.9 && z < -4) && !(Math.abs(z - WALLZ) < 0.6 && x > WX0 - 0.5 && x < WX1 + 0.5) && !(Math.abs(x - 4.8) < 0.8 && z < -8) && !(z < -8 && Math.abs(x - (wallX(z) - HOOKOFF)) < 0.5);
  for (let n = 0; n < 4200; n++) { const a = rG() * Math.PI * 2, r = 2.6 + Math.sqrt(rG()) * 48, x = Math.cos(a) * r, z = Math.sin(a) * r; if (okTuft(x, z)) tufts.push([x, z]); }
  for (let n = 0; n < 4200; n++) { const x = -12 + rG() * 26, z = -140 + rG() * 132; if (okTuft(x, z)) tufts.push([x, z]); }
  const tuftIM = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), tufts.length);
  const tuftData = tufts.map(([x, z]) => ({ x, z, y: H(x, z), s: 0.6 + rG() * 0.9, ph: rG() * 6.28, ry: rG() * 6.28 }));
  { const c = new THREE.Color(); tuftData.forEach((o, i) => tuftIM.setColorAt(i, c.set([0x9aa85a, 0xd2c47e, 0x5f7a34, 0xc2b277, 0x4c6a2c, 0xe0d290][i % 6]))); }
  tuftIM.castShadow = false; tuftIM.receiveShadow = true; scene.add(tuftIM);
  const _o = new THREE.Object3D();
  let windK = 1;
  function updTufts(t) {
    tuftData.forEach((o, i) => {
      _o.position.set(o.x, o.y, o.z); _o.rotation.set(0, 0, 0);
      _o.rotateZ(-(0.25 + 0.2 * Math.sin(t * 5.5 + o.ph + o.x * 0.3)) * windK); _o.rotateY(o.ry);
      _o.scale.set(o.s, o.s, o.s); _o.updateMatrix(); tuftIM.setMatrixAt(i, _o.matrix);
    });
    tuftIM.instanceMatrix.needsUpdate = true;
  }
  const heather = [], rocks = [];
  for (let n = 0; n < 1600; n++) {
    const a = rG() * 6.28, r = 3 + Math.sqrt(rG()) * 120, x = n % 3 ? Math.cos(a) * r : -10 + rG() * 26, z = n % 3 ? Math.sin(a) * r / 0.7 : -160 + rG() * 150;
    if (!okTuft(x, z) || (z < -4 && x > -1.5 && x < 4)) continue;
    const s = 0.4 + rG() * 0.7;
    heather.push({ p: [x, H(x, z) + s * 0.15, z], s: [s, s * 0.45, s * 0.8], ry: rG() * 3, c: [0x6d4f63, 0x7d5a6a, 0x5b5a3a, 0x8a6f72][n % 4] });
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), heather, false, new THREE.IcosahedronGeometry(0.6, 0));
  for (let n = 0; n < 160; n++) {
    const a = rG() * 6.28, r = 6 + rG() * 90, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!okTuft(x, z) || (x > -2 && x < 5 && z < -4) || Math.hypot(x, z) < 14) continue;
    const s = 0.3 + rG() * 0.8; rocks.push({ p: [x, H(x, z) + s * 0.2, z], s: [s * 1.3, s * 0.7, s], ry: rG() * 3, c: 0x8d877c });
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), rocks, true, new THREE.DodecahedronGeometry(0.6, 0));

  // ---------------- the town in the valley below (terraced streets, mill chimneys) ----------------
  {
    const rT = rng(44), rows = [], roofs = [];
    for (let x = -1350; x < -360; x += 26) for (let z = -900; z < 900; z += 34) {
      if (rT() > 0.7) continue;
      const len = 40 + rT() * 60, h = 6 + rT() * 2;
      if (H(x, z) > -99.5 || H(x, z + len) > -99.5) continue;
      rows.push({ p: [x, -100 + h / 2, z + len / 2], s: [8, h, len], c: [0x9a5a44, 0xa86a50, 0x8c5240, 0xb07a5c][Math.floor(rT() * 4)] });
      roofs.push({ p: [x, -100 + h + 0.8, z + len / 2], s: [8.4, 1.6, len + 0.4], c: 0x4b4f57 });
    }
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.95 }), rows, false);
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), roofs, false);
    for (let n = 0; n < 9; n++) {
      const x = -420 - rT() * 700, z = -500 + rT() * 1000; if (H(x, z) > -99.5) continue;
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 55, 10), kit.mat(0x8a4c3a)); ch.position.set(x, -100 + 27.5, z); scene.add(ch);
      kit.box(scene, [40, 18, 20], 0x9c5e48, [x + 22, -100, z]);
    }
  }

  // ---------------- clouds and wind streaks ----------------
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 1, flatShading: true, emissive: 0x202428 });
  const rCl = rng(5);
  for (let n = 0; n < 70; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(9 + rCl() * 8, 0), cloudMat); m.position.set(k * 16 - 24, rCl() * 6, (rCl() - 0.5) * 14); m.scale.set(1, 0.45, 0.8); g.add(m); }
    clouds.push({ g, x0: rCl() * 1400, y: 45 + rCl() * 70, z: (rCl() > 0.5 ? 1 : -1) * (160 + rCl() * 480) });
  }
  const streakIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false, fog: true }), 640);
  streakIM.castShadow = false; scene.add(streakIM);
  const rSt = rng(8);
  const streaks = Array.from({ length: 640 }, (_, n) => n < 360
    ? { x0: rSt() * 120, z: -140 + rSt() * 135, yo: 0.3 + rSt() * 3.2, len: 1.5 + rSt() * 2.5, v: 13 + rSt() * 8, xs: -55, span: 120 }
    : { x0: rSt() * 40, z: -7 + rSt() * 14, yo: 0.3 + rSt() * 3.6, len: 1.0 + rSt() * 1.8, v: 10 + rSt() * 7, xs: -20, span: 40 });
  function updStreaks(t, k) {
    streaks.forEach((o, i) => {
      const x = o.xs + ((o.x0 + o.v * t * (0.6 + 0.6 * k)) % o.span);
      _o.position.set(x, H(x, o.z) + o.yo + 0.15 * Math.sin(t * 3 + i), o.z); _o.rotation.set(0, 0, 0.04 * Math.sin(t * 2 + i));
      _o.scale.set(o.len * (0.7 + 0.5 * k), 0.032, 0.032); _o.updateMatrix(); streakIM.setMatrixAt(i, _o.matrix);
    });
    streakIM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- sheep, walkers ----------------
  const sheepGeo = new THREE.IcosahedronGeometry(0.5, 1);
  function sheep(parent) {
    const g = new THREE.Group(); parent.add(g);
    const b = new THREE.Mesh(sheepGeo, kit.mat(0xf2efe6, { roughness: 1 })); b.scale.set(1.15, 0.75, 0.75); b.position.y = 0.6; b.castShadow = true; g.add(b);
    const head = new THREE.Group(); head.position.set(0.55, 0.72, 0); g.add(head);
    kit.box(head, [0.32, 0.26, 0.24], 0x2a2726, [0.12, -0.13, 0]);
    for (const s of [-1, 1]) kit.box(head, [0.06, 0.06, 0.16], 0x2a2726, [0.02, 0.06, s * 0.17]);
    const legs = [];
    for (const [dx, dz] of [[0.32, 0.18], [0.32, -0.18], [-0.32, 0.18], [-0.32, -0.18]]) { const l = new THREE.Group(); l.position.set(dx, 0.36, dz); g.add(l); kit.box(l, [0.08, 0.36, 0.08], 0x2a2726, [0, -0.36, 0]); legs.push(l); }
    g.userData = { head, legs };
    return g;
  }
  const flock = [];
  const rSh = rng(13);
  for (let n = 0; n < 34; n++) {
    const a = rSh() * 6.28, r = 9 + rSh() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!okTuft(x, z) || Math.abs(x - 2.5) < 5) continue;
    const g = sheep(scene); flock.push({ g, x, z, ry: rSh() * 6.28, ph: rSh() * 6.28 });
  }
  const gagSheep = sheep(scene); gagSheep.scale.setScalar(0.85); gagSheep.visible = false;
  const walkers = [];
  for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, z0: n * 27, d: n % 2 ? 1 : -1, x: -0.6 + (n % 2) * 0.6 }); }

  // ---------------- materials ----------------
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.55 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0x000000 });
  const GALV = new THREE.Color(0xc5ccd2), GLOW = new THREE.Color(0x9fe8ff), HOLE = new THREE.Color(0x1c1f24), HOLEGLOW = new THREE.Color(0x7fe9ff);
  const pipeGeo = new THREE.CylinderGeometry(1, 1, 1, 12); pipeGeo.rotateZ(Math.PI / 2);         // axis along +x
  const holeGeo = new THREE.CylinderGeometry(0.78, 0.78, 1, 12); holeGeo.rotateZ(Math.PI / 2);
  const noteMat = kit.mat(0xffd34a, { emissive: 0x8a6a10 });

  // ---------------- the leafy tree (S1-S2) ----------------
  const leafy = new THREE.Group(); scene.add(leafy); leafy.visible = false;
  const leafyIn = new THREE.Group(); leafy.add(leafyIn);
  kit.tree(leafyIn, [0, 0, 0], 1.6);
  const leaves = [];
  const rL = rng(17);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.16, 0), kit.mat(n % 3 ? 0x6faa55 : 0x8cc06a)); m.visible = false; scene.add(m); leaves.push({ m, x: (rL() - 0.5) * 3, y: 2.6 + rL() * 2.6, z: (rL() - 0.5) * 3, d: rL() * 2.4, v: 5 + rL() * 5, sp: rL() * 8 }); }

  // ---------------- the pipe pile (S3-S8) ----------------
  const pile = [];
  const rP = rng(23);
  for (let n = 0; n < 26; n++) {
    const L = 0.6 + rP() * 1.1, m = new THREE.Mesh(pipeGeo, steelMat.clone()); m.material.color.copy(GALV); m.scale.set(L, 0.05, 0.05); m.castShadow = true; scene.add(m); m.visible = false;
    const layer = Math.floor(n / 6);
    pile.push({ m, L, P: V3(0.6 + (rP() - 0.5) * 1.6, PADY + 0.05 + layer * 0.09, 0.9 + (rP() - 0.5) * 1.0), ry: (rP() - 0.5) * 0.7 + (n % 2) * 0.3, S: V3(-25 + rP() * 10, 14 + rP() * 8, -12 + rP() * 24), t: 0.25 + n * 0.09 });
  }

  // ---------------- demo slab: bottle, single pipe, organ row, slot pipe ----------------
  const SL = V3(8, 0, 5); SL.y = H(SL.x, SL.z);
  const TY = SL.y + 0.85;
  const slab = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), kit.mat(0x8d877c, { roughness: 1 })); slab.scale.set(1.9, 0.62, 1.0); slab.position.set(SL.x, SL.y + 0.23, SL.z); slab.castShadow = slab.receiveShadow = true; scene.add(slab);
  const slabTex = canvasTex(256, 128, (g, w, h) => { const r = rnd(9); g.fillStyle = '#9a948a'; g.fillRect(0, 0, w, h); for (let n = 0; n < 900; n++) { const v = r() > 0.5 ? 60 : 200; g.fillStyle = `rgba(${v},${v},${v - 10},${0.25 + r() * 0.4})`; g.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 4); } g.strokeStyle = 'rgba(50,45,40,0.6)'; g.lineWidth = 2; for (let n = 0; n < 10; n++) { g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); } });
  kit.box(scene, [3.2, 0.12, 1.5], 0, [SL.x, TY - 0.12, SL.z], { material: new THREE.MeshStandardMaterial({ map: slabTex, roughness: 1 }) });
  // bottle (green glass)
  const bottle = new THREE.Group(); scene.add(bottle);
  {
    const pts = [[0, 0], [0.2, 0], [0.22, 0.05], [0.22, 0.55], [0.18, 0.68], [0.08, 0.8], [0.07, 0.98], [0.075, 1.0]].map(([r, y]) => new THREE.Vector2(r, y));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), new THREE.MeshStandardMaterial({ color: 0x4f9a6a, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.75 }));
    m.castShadow = true; bottle.add(m);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.22, 16), kit.mat(0xf2e6c8)); lab.position.y = 0.32; bottle.add(lab);
  }
  const BOT = V3(SL.x - 0.9, TY - 0.06, SL.z); bottle.position.copy(BOT);
  const airIn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.0 })); airIn.position.y = 0.4; bottle.add(airIn);
  // single demo pipe (axis along x, open end at +x)
  const PR = 0.075, PL = 1.6;
  const demoPipe = new THREE.Group(); scene.add(demoPipe);
  { const m = new THREE.Mesh(pipeGeo, kit.mat(0xc5ccd2, { metalness: 0.55, roughness: 0.42 })); m.scale.set(PL, PR, PR); m.castShadow = true; demoPipe.add(m); }
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(PR * 0.8, 16), new THREE.MeshStandardMaterial({ color: 0x15181c, emissive: 0x000000 })); mouth.rotation.y = Math.PI / 2; mouth.position.x = PL / 2 + 0.001; demoPipe.add(mouth);
  const DP = V3(SL.x + 0.25, TY + PR, SL.z + 0.15); demoPipe.position.copy(DP);
  const MOUTH = DP.clone().add(V3(PL / 2, 0, 0));
  // organ row: 7 upright pipes from long to short
  const organ = [];
  for (let k = 0; k < 7; k++) {
    const L = 1.55 - k * 0.17, g = new THREE.Group(); scene.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 12), kit.mat(0xc5ccd2, { metalness: 0.55, roughness: 0.42 })); m.scale.y = L; m.position.y = L / 2; m.castShadow = true; g.add(m);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.047, 12), new THREE.MeshStandardMaterial({ color: 0x15181c, emissive: 0x000000 })); cap.rotation.x = -Math.PI / 2; cap.position.y = L + 0.001; g.add(cap);
    g.position.set(SL.x - 1.2 + k * 0.4, TY - 0.06, SL.z - 0.1); g.visible = false; organ.push({ g, L, cap });
  }
  // slot pipe (lying along x), with a slot on its underside, rolls over
  const slotPipe = new THREE.Group(); scene.add(slotPipe); slotPipe.visible = false;
  { const m = new THREE.Mesh(pipeGeo, kit.mat(0xc5ccd2, { metalness: 0.55, roughness: 0.42 })); m.scale.set(1.8, 0.09, 0.09); m.castShadow = true; slotPipe.add(m);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), kit.mat(0x15181c)); h.rotation.y = s * Math.PI / 2; h.position.x = s * 0.901; slotPipe.add(h); } }
  const slotM = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.025), new THREE.MeshStandardMaterial({ color: 0x111214, emissive: 0x000000 })); slotM.position.set(0, -0.083, 0); slotPipe.add(slotM);
  const SPP = V3(SL.x, TY + 0.09, SL.z + 0.1); slotPipe.position.copy(SPP);
  const grinder = new THREE.Group(); scene.add(grinder); grinder.visible = false;
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 20), kit.mat(0x4a4d52, { metalness: 0.6 })); disc.rotation.x = Math.PI / 2; grinder.add(disc);
    const body = kit.box(grinder, [0.1, 0.1, 0.42], 0x2f74c0, [0, -0.05, 0.26]); body.castShadow = true; }
  const sparks = [];
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: n % 2 ? 0xffd27a : 0xff9a3c })); m.visible = false; scene.add(m); sparks.push({ m, a: (n * 2.399) % 6.28, v: 1.2 + (n % 7) * 0.25, ph: n / 40 }); }

  // ---------------- THE TREE: rings of pipes, each layer twisted 15 degrees ----------------
  const NL = 22, PIT = 0.13, TPR = 0.045;
  const layerR = j => j < 7 ? 0.24 : j < 15 ? lerp(0.24, 1.0, ease.inOut((j - 7) / 8)) : lerp(1.0, 0.36, ease.inOut((j - 15) / 6));
  const rTr = rng(31);
  const tpipes = [];     // {j, a (tangent angle), r, L, off (along length), slot}
  for (let j = 0; j < NL; j++) {
    const n = j < 7 ? 4 : j < 18 ? 8 : 6, R = layerR(j), rot = j * Math.PI / 12;
    for (let k = 0; k < n; k++) {
      const th = rot + k * Math.PI * 2 / n;
      const chord = 2 * R * Math.tan(Math.PI / n);
      const L = chord + 0.18 + rTr() * (j < 7 ? 0.25 : 0.65);
      tpipes.push({ j, th, R, L, off: (rTr() - 0.5) * 0.2, slot: rTr() < 0.45, y: 0.12 + j * PIT + (k % 2) * 0.045 });
    }
  }
  const NP = tpipes.length;
  const tree = new THREE.Group(); scene.add(tree);
  const tPipeIM = new THREE.InstancedMesh(pipeGeo, steelMat, NP); tPipeIM.castShadow = true; tPipeIM.receiveShadow = true;
  const tHoleIM = new THREE.InstancedMesh(holeGeo, holeMat, NP * 2);
  const tSlotIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x15181c), NP);
  tree.add(tPipeIM, tHoleIM, tSlotIM);
  // small concrete footing
  const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.14, 12), kit.mat(0xa8a296)); footing.position.y = PADY + 0.05; tree.add(footing);
  const _c = new THREE.Color();
  const pipeWorld = [];  // per pipe: centre, axis (for glow + sound)
  let treeState = '';
  function layerCentre(j, lean) { const f = j / (NL - 1); return V3(-0.95 * lean * f * f, 0, 0.12 * lean * f * f); }
  function setTree(t, build, lean, glowFn) {
    // build: number of layers placed (fractional), lean 0..1
    let ip = 0, ih = 0, is = 0;
    tpipes.forEach((p, i) => {
      const kj = clamp(build - p.j);
      const kk = kj <= 0 ? 0 : ease.out(clamp(kj * 1.4));
      const c = layerCentre(p.j, lean), th = p.th + lean * 0.12 * p.j / NL;
      const dirR = V3(Math.cos(th), 0, -Math.sin(th)), tan = V3(-Math.sin(th), 0, -Math.cos(th));
      // a wind-bent crown: layers stretch to leeward (-x) as they lean
      const stretch = 1 + 0.25 * lean * Math.max(0, -dirR.x) * (p.j > 7 ? 1 : 0);
      const ctr = c.clone().addScaledVector(dirR, p.R * stretch).addScaledVector(tan, p.off); ctr.y = PADY + p.y + (1 - kk) * 2.5;
      const sc = kk <= 0 ? 0.0001 : 1;
      _o.position.copy(ctr); _o.rotation.set(0, Math.atan2(-tan.z, tan.x), 0.0); _o.scale.set(p.L * sc, TPR * sc, TPR * sc); _o.updateMatrix();
      tPipeIM.setMatrixAt(ip, _o.matrix);
      const g = glowFn ? glowFn(p, ctr, i) : 0;
      tPipeIM.setColorAt(ip, _c.copy(GALV).lerp(GLOW, g * 0.6)); ip++;
      for (const e of [-1, 1]) {
        _o.position.copy(ctr).addScaledVector(tan, e * (p.L / 2 + 0.002)); _o.scale.set(0.004 * sc, TPR * sc, TPR * sc); _o.updateMatrix();
        tHoleIM.setMatrixAt(ih, _o.matrix); tHoleIM.setColorAt(ih, _c.copy(HOLE).lerp(HOLEGLOW, g)); ih++;
      }
      if (p.slot) {
        _o.position.copy(ctr); _o.position.y -= TPR * 0.92; _o.scale.set(p.L * 0.55 * sc, 0.012 * sc, 0.016 * sc); _o.updateMatrix();
        tSlotIM.setMatrixAt(is++, _o.matrix);
      }
      pipeWorld[i] = { c: ctr.clone(), tan: tan.clone(), L: p.L, vis: kk > 0 };
    });
    tSlotIM.count = is;
    tPipeIM.instanceMatrix.needsUpdate = tHoleIM.instanceMatrix.needsUpdate = tSlotIM.instanceMatrix.needsUpdate = true;
    tPipeIM.instanceColor.needsUpdate = tHoleIM.instanceColor.needsUpdate = true;
  }
  setTree(0, NL, 1, null);
  // tree extent check for camera safety (per layer at full lean)
  const treeTop = PADY + 0.12 + NL * PIT;

  // wind arrow (S11)
  const arrow = new THREE.Group(); scene.add(arrow); arrow.visible = false;
  { const am = kit.mat(0xffd34a, { emissive: 0x6a5010 }); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 10), am); shaft.rotation.z = Math.PI / 2; shaft.position.x = -0.8; arrow.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 12), am); head.rotation.z = -Math.PI / 2; head.position.x = 0.2; arrow.add(head); }

  // ---------------- sound rings + notes ----------------
  const rings = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 28), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.8, depthWrite: false })); m.visible = false; scene.add(m); return m; });
  // emitters: {a,b, pos (fn or V3), n (normal), size, period, color, thick}
  const emitters = [];
  const emit = (a, b, pos, n, size, period, color = 0x9fe8ff) => emitters.push({ a, b, pos, n, size, period, color });
  function updRings(t) {
    let used = 0;
    for (const e of emitters) {
      if (t < e.a || t >= e.b) continue;
      const P = typeof e.pos === 'function' ? e.pos(t) : e.pos, N = typeof e.n === 'function' ? e.n(t) : e.n;
      const sz = typeof e.size === 'function' ? e.size(t) : e.size;
      for (let k = 0; k < 3 && used < rings.length; k++) {
        const ph = ((t - e.a) / e.period + k / 3) % 1;
        const m = rings[used++]; m.visible = true;
        m.position.copy(P).addScaledVector(N, ph * sz * 1.2);
        m.quaternion.setFromUnitVectors(V3(0, 0, 1), N);
        m.scale.setScalar(sz * (0.25 + ph)); m.material.color.set(e.color); m.material.opacity = 0.85 * (1 - ph) * clamp((t - e.a) / 0.2);
      }
    }
    for (let i = used; i < rings.length; i++) rings[i].visible = false;
  }
  function makeNote() {
    const g = new THREE.Group(); scene.add(g);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), noteMat); h.scale.set(1.3, 0.9, 0.7); h.rotation.z = 0.4; g.add(h);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.36, 0.025), noteMat); st.position.set(0.1, 0.18, 0); g.add(st);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.025), noteMat); fl.position.set(0.15, 0.33, 0); fl.rotation.z = -0.6; g.add(fl);
    g.visible = false; return g;
  }
  const notes = Array.from({ length: 8 }, makeNote);

  // ---------------- Gus ----------------
  const GS = 0.42;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hd = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe8ff', ORG = '#ff9a5c', GRN = '#b8f28a', PNK = '#ffb3d9';
  const wn = {
    music: wAt(/^music/i, 0, T1(0) - 0.6),
    leafy: wAt(/^leafy/i, 1, T0(1) + 1.6), rustle: wAt(/^rustle/i, 2, T1(2) - 0.6), bends: wAt(/^bends/i, 2, T0(2) + 1.5),
    steel: wAt(/^steel/i, 3, T1(3) - 1.0), bottle: wAt(/^bottle/i, 4, T0(4) + 2.4), hum: wAt(/^hum/i, 4, T1(4) - 0.5),
    open: wAt(/^open/i, 5, T0(5) + 1.3), one: wAt(/^one/i, 6, T1(6) - 1.1), lonely: wAt(/^lonely/i, 6, T1(6) - 0.8),
    lengths: wAt(/^lengths/i, 7, T0(7) + 1.8), longer: wAt(/^longer/i, 7, T0(7) + 2.6), shorter: wAt(/^shorter/i, 7, T1(7) - 1.6),
    tune: wAt(/^tune/i, 8, T0(8) + 1.0), slots: wAt(/^slots/i, 8, T0(8) + 2.0),
    rings: wAt(/^rings/i, 9, T0(9) + 2.4), twisted: wAt(/^twisted/i, 9, T1(9) - 1.4),
    lean: wAt(/^lean/i, 10, T1(10) - 1.4), whichever: wAt(/^whichever/i, 11, T0(11) + 0.4), always: wAt(/^always/i, 11, T0(11) + 2.2),
    whistle: wAt(/^whistle/i, 12, T0(12) + 2.4), pose: wAt(/^pose/i, 12, T1(12) - 0.6), gus12: wAt(/^gus/i, 12, T0(12) + 2.9),
    whistles: wAt(/^whistles/i, 13, T0(13) + 0.5), sheep: wAt(/^sheep/i, 13, T0(13) + 1.2), stomps: wAt(/^stomps/i, 13, T0(13) + 2.2),
    breeze: wAt(/^breeze/i, 14, T0(14) + 0.4), eerie: wAt(/^eerie/i, 14, T0(14) + 1.8), swells: wAt(/^swells/i, 14, T1(14) - 0.6), picks: wAt(/^picks/i, 14, T0(14) + 3.0),
    galv: wAt(/^galvani/i, 15, T0(15) + 1.3), three: wAt(/^(three|3)/i, 15, T0(15) + 3.0), n2006: wAt(/^(two|2006)/i, 15, T1(15) - 1.4),
  };
  Hd(lbl('WIND INTO MUSIC?', '#ffe9c2'), wn.music - 0.25, T0(1), 0, YA, 0.1);
  Hd(lbl('NICE TREE?'), wn.leafy - 0.2, T0(2), 0, YA, 0.12);
  Hd(lbl('RUSTLE...', ORG), wn.rustle - 0.2, T0(3), 0, YA, 0.12);
  Hd(lbl('STEEL PIPES', YEL), wn.steel - 0.15, T0(4), 0, YA, 0.13);
  Hd(lbl('HUMMM', BLU), wn.hum - 0.15, T0(5), 0, YA, 0.13);
  Hd(lbl('OPEN END', YEL), wn.open - 0.15, T0(6), 0, YA, 0.12);
  Hd(lbl('ONE NOTE', ORG), wn.one - 0.1, T0(7), 0, YA, 0.13);
  Hd(lbl('LONG = LOW', BLU), wn.longer - 0.15, T0(8), 0, YA, 0.11);
  Hd(lbl('SHORT = HIGH', YEL), wn.shorter - 0.15, T0(8), 0, YB, 0.11);
  Hd(lbl('SLOTS TUNE IT', YEL), wn.slots - 0.15, T0(9), 0, YA, 0.12);
  Hd(lbl('RINGS, EACH TWISTED', GRN), wn.twisted - 0.3, T0(10), 0, YA, 0.1);
  Hd(lbl('LEANS INTO THE WIND', '#ffe9c2'), wn.lean - 0.3, T0(11), 0, YA, 0.1);
  Hd(lbl('ANY DIRECTION', YEL), wn.always - 0.2, T0(12), 0, YA, 0.12);
  Hd(lbl('WHEET-WHEW!', PNK), wn.whistle - 0.05, wn.pose + 0.2, 0, YA, 0.12);
  Hd(lbl('WHEET-WHEW!', PNK), wn.whistles - 0.05, wn.stomps - 0.1, 0, YA, 0.12);
  Hd(kit.bubble(scene, 'Two-timer!', [0, 0, 0], 1), wn.stomps - 0.1, T0(14), -0.15, 0.6, 0.1);
  Hd(lbl('EERIE CHORD', BLU), wn.eerie - 0.1, T0(15), 0, YA, 0.12);
  Hd(lbl('GALVANISED STEEL', '#e6eef4'), wn.galv - 0.1, wn.n2006 - 0.15, 0, YA, 0.1);
  Hd(lbl('ABOUT 3 M TALL', YEL), wn.three - 0.1, T0(16), 0, YB, 0.1);
  Hd(lbl('SINCE 2006', '#ffe9c2'), wn.n2006 - 0.1, T0(16), 0, YA, 0.11);
  Hd(lbl('SINGING RINGING TREE'), T0(16) + 0.3, END + 1, 0, 1.3, 0.11);
  Hd(lbl('Burnley, England', '#ffe9c2'), T0(16) + 0.8, T0(17), 0, 0.84, 0.08);
  Hd(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.6, END + 1, 0.42, -0.5, 0.12);

  // ---------------- sound emitters by sentence ----------------
  const DPN = V3(1, 0, 0);
  emit(wn.bottle + 0.2, T0(5), BOT.clone().add(V3(0, 1.0, 0)), V3(0, 1, 0), 0.55, 0.8);
  emit(T0(5) + 0.6, T0(7), MOUTH, DPN, 0.5, 0.7);
  // gag whistles (pink) from a low pipe toward Gus
  const WP = V3(0.42, 0.55, 0.45);
  emit(wn.whistle - 0.05, wn.whistle + 1.2, WP, V3(0.5, -0.1, 0.85).normalize(), 0.45, 0.45, 0xff8fc8);
  emit(wn.whistles - 0.05, wn.whistles + 1.2, WP, V3(-0.3, -0.1, 0.95).normalize(), 0.45, 0.45, 0xff8fc8);
  // the chord (S14-S15)
  [[V3(-0.6, 1.6, 0.7), V3(0.2, 0.3, 1)], [V3(-1.4, 2.3, -0.3), V3(-1, 0.3, 0.2)], [V3(0.4, 1.0, -0.5), V3(0.6, 0.2, -1)], [V3(-0.9, 2.7, 0.6), V3(-0.3, 0.8, 0.6)]].forEach(([p, n], i) =>
    emit(T0(14) + 0.2 + i * 0.25, T0(16), p, n.normalize(), t => 0.6 + 0.9 * prog(t, wn.picks, 1.5), 1.0 - i * 0.1, [0x9fe8ff, 0xb8f28a, 0xffd34a, 0xc8a8ff][i]));

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 80, 160, z + 110); sun.target.updateMatrixWorld(); };
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 500 }); sun.shadow.camera.updateProjectionMatrix();
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const GF = V3(1.3, 1.0, WALLZ);          // Gus final spot on the summit wall
  const hookPos = t => { const k = ease.cruise(clamp(t / T0(1))), z = lerp(-150, -12, k), x = wallX(z) - HOOKOFF; return V3(x, H(x, z) + lerp(0.62, 2.3, k * k * k), z); };
  let lastBuild = -1, lastLean = -1;
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    scene.fog.near = 160; scene.fog.far = 1100;
    focusSun(0, -10);
    // wind strength
    windK = t >= T0(SN.chord) && t < T0(SN.reveal) ? 1 + 0.9 * prog(t, wn.picks, 1.5) : t < T0(1) ? 1.4 : 1;
    updTufts(t); updStreaks(t, windK);
    streakIM.material.opacity = t >= T0(SN.reveal) ? 0.35 : 0.6;
    clouds.forEach(o => o.g.position.set(-700 + ((o.x0 + t * 24) % 1400), o.y, o.z));
    flock.forEach((o, n) => {
      const g = o.g, wx = o.x + 0.3 * Math.sin(t * 0.3 + o.ph), wz = o.z + 0.3 * Math.cos(t * 0.25 + o.ph);
      g.position.set(wx, H(wx, wz), wz); g.rotation.y = o.ry; g.userData.head.rotation.z = -0.5 - 0.25 * Math.sin(t * 2.2 + o.ph);
    });
    walkers.forEach((o, n) => { const z = -200 + (((o.z0 + o.d * 1.3 * t) % 190) + 190) % 190; o.p.position.set(o.x, H(o.x, z) + Math.abs(Math.sin(t * 6 + n)) * 0.04, z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; o.p.visible = z < -6; });

    // leafy tree
    leafy.visible = t >= T0(1) && t < T0(3) + 0.35;
    if (leafy.visible) {
      const pop = t < T0(3) ? prog(t, T0(1) + 0.35, 0.6, ease.back) : 1 - prog(t, T0(3), 0.3, ease.in);
      leafy.scale.setScalar(Math.max(0.001, pop));
      const bend = t >= T0(2) ? prog(t, T0(2) + 0.2, 1.2, ease.out) : 0;
      leafyIn.rotation.z = -(0.55 * bend + 0.12 * bend * Math.sin(t * 7)) - (t < T0(2) ? 0.04 * Math.sin(t * 4) : 0);
    }
    leaves.forEach(o => {
      const u = t - (T0(2) + 0.4 + o.d * 0.6); o.m.visible = u > 0 && t < T0(3);
      if (!o.m.visible) return;
      o.m.position.set(o.x + 0.8 + u * o.v, o.y - u * 0.6 + 0.4 * Math.sin(u * 5 + o.sp), o.z + 0.6 * Math.sin(u * 3 + o.sp)); o.m.rotation.set(u * o.sp, u * 3, u * 2);
    });
    // pipe pile
    pile.forEach(o => {
      o.m.visible = t >= T0(3) && t < T0(SN.stack) + 0.3;
      if (!o.m.visible) return;
      const k = prog(t, T0(3) + o.t, 0.75, ease.in), bounce = t > T0(3) + o.t + 0.75 ? 0.12 * Math.abs(Math.sin((t - T0(3) - o.t - 0.75) * 9)) * Math.exp(-(t - T0(3) - o.t - 0.75) * 6) : 0;
      o.m.position.copy(o.S).lerp(o.P, k); o.m.position.y += bounce; o.m.rotation.set(0, o.ry + (1 - k) * 4, (1 - k) * 3);
      if (t >= T0(SN.stack)) o.m.position.y -= prog(t, T0(SN.stack), 0.3) * 0.5;
    });
    // bottle
    bottle.visible = t >= T0(3) && t < T0(5);
    airIn.material.opacity = t >= wn.bottle ? 0.25 + 0.2 * Math.sin(t * 18) : 0;
    // demo pipe
    demoPipe.visible = t < T0(7);
    const pk = 0.5 + 0.5 * Math.sin(t * 16);
    mouth.material.emissive.setRGB(t >= T0(5) + 0.5 && t < T0(7) ? 0.25 * pk : 0, t >= T0(5) + 0.5 && t < T0(7) ? 0.6 * pk : 0, t >= T0(5) + 0.5 && t < T0(7) ? 0.75 * pk : 0);
    // organ row
    organ.forEach((o, k) => {
      o.g.visible = t >= T0(7) && t < T0(8);
      if (!o.g.visible) return;
      const pop = prog(t, T0(7) + 0.2 + k * 0.12, 0.45, ease.back); o.g.scale.set(1, Math.max(0.001, pop), 1);
      const sing = t >= wn.longer - 0.3 + k * 0.28; o.cap.material.emissive.setRGB(sing ? 0.3 * pk : 0, sing ? 0.7 * pk : 0, sing ? 0.8 * pk : 0);
    });
    // notes
    notes.forEach(n => n.visible = false);
    if (t >= wn.one - 0.2 && t < T0(7)) { const n = notes[0]; n.visible = true; n.position.copy(DP).add(V3(0.2, 0.35 + 0.08 * Math.sin(t * 5), 0)); n.rotation.y = 0.3 * Math.sin(t * 3); n.scale.setScalar(ease.back(clamp((t - wn.one + 0.2) / 0.35))); }
    if (t >= T0(7) && t < T0(8)) organ.forEach((o, k) => {
      if (k > 6) return; const a = wn.longer - 0.3 + k * 0.28; if (t < a) return;
      const n = notes[k]; n.visible = true; const u = t - a;
      n.position.copy(o.g.position).add(V3(0, o.L + 0.25 + (0.12 * k) + Math.min(u, 1) * 0.3 + 0.04 * Math.sin(t * 6 + k), 0)); n.scale.setScalar(0.8 * ease.back(clamp(u / 0.3)));
      n.rotation.y = 0.4;
    });
    // slot pipe
    slotPipe.visible = t >= T0(8) && t < T0(9);
    grinder.visible = false; sparks.forEach(s => s.m.visible = false);
    if (slotPipe.visible) {
      const roll = prog(t, T0(8) + 0.25, 0.8, ease.inOut) * (1 - prog(t, T1(8) - 0.9, 0.7, ease.inOut));
      slotPipe.rotation.x = Math.PI * roll;
      const cutA = wn.tune - 0.1, cutK = prog(t, cutA, 1.4, ease.linear);
      slotM.scale.x = Math.max(0.001, cutK * 1.0); slotM.position.x = -0.5 + cutK * 0.5;
      slotM.material.emissive.setRGB(0.5 * (cutK > 0 && cutK < 1 ? 1 : 0), 0.15 * (cutK > 0 && cutK < 1 ? 1 : 0), 0);
      if (t >= cutA - 0.3 && t < cutA + 1.7) {
        grinder.visible = true; const gx = -0.5 + cutK;
        grinder.position.copy(SPP).add(V3(gx, 0.2 + 0.2 * (1 - prog(t, cutA - 0.3, 0.3)), 0)); grinder.children[0].rotation.y = t * 40;
        if (cutK > 0 && cutK < 1) sparks.forEach(s => { const u = ((t * 2.2 + s.ph) % 1); s.m.visible = true; s.m.position.copy(SPP).add(V3(gx - u * s.v * 0.7, 0.1 + u * 0.4 * Math.sin(s.a) - u * u * 0.6, u * 0.5 * Math.cos(s.a))); s.m.rotation.set(0, s.a, -0.6); });
      }
    }
    // the tree
    tree.visible = t >= T0(SN.stack) || t < 0;
    let build = t >= T0(SN.stack) ? (NL + 0.5) * prog(t, T0(SN.stack) + 0.2, D(SN.stack) - 0.5, ease.linear) : 0;
    const lean = t < T0(SN.lean) ? 0 : prog(t, T0(SN.lean) + 0.2, 2.2, ease.inOut);
    let glowFn = null;
    arrow.visible = t >= T0(SN.anyDir) && t < T0(SN.gag1);
    if (arrow.visible) {
      const seg = (t - T0(SN.anyDir)) / D(SN.anyDir) * 3, si = Math.min(2, Math.floor(seg)), su = seg - si;
      const angs = [0, 2.1, 4.0], a = angs[si] + 0.5 * ease.inOut(clamp(su * 1.6)) * (si < 2 ? 1 : 0.4);
      const wd = V3(Math.cos(a), 0, -Math.sin(a));            // wind travels along wd, comes from -wd
      arrow.position.set(-1 * 0, 1.75, 0).addScaledVector(wd, -2.9 + 0.15 * Math.sin(t * 9)); arrow.position.x -= 0.4;
      arrow.rotation.set(0, a, 0); arrow.scale.setScalar(ease.back(clamp(su * 4)));
      glowFn = (p, c) => clamp(((V3(c.x + 0.4, 0, c.z).normalize().dot(wd) * -1) - 0.1) * 2) * (0.6 + 0.4 * Math.sin(t * 14 + c.y * 5));
    } else if (t >= T0(SN.chord) && t < T0(SN.reveal)) {
      const k = 0.5 + 0.5 * prog(t, wn.picks, 1.5);
      glowFn = (p, c, i) => k * clamp(0.5 + 0.5 * Math.sin(t * (3 + (i % 5)) + i * 1.7));
    } else if (t >= wn.whistle - 0.05 && t < wn.whistle + 1.2 || t >= wn.whistles - 0.05 && t < wn.whistles + 1.2) {
      glowFn = (p, c) => (Math.hypot(c.x - WP.x, c.y - WP.y, c.z - WP.z) < 0.5 ? 0.9 : 0);
    }
    if (tree.visible && (glowFn || Math.abs(build - lastBuild) > 1e-4 || Math.abs(lean - lastLean) > 1e-4 || lastBuild < 0)) {
      setTree(t, build, lean, glowFn); lastBuild = glowFn ? -2 : build; lastLean = lean;
    }
    updRings(t);

    // ---------------- Gus ----------------
    let gOn = false;
    gagSheep.visible = false;
    if (t >= GG && t < T0(SN.chord)) {
      gOn = true; fold(); gus.scale.setScalar(GS);
      let x, z = 1.6, face, bob = 0, pitch = 0, hy = 0, ht = 0;
      if (t < G2) {
        const walk = prog(t, GG, wn.whistle - GG - 0.1, ease.linear);
        x = lerp(2.9, 0.75, walk); face = Math.PI;              // walking toward -x
        bob = t < wn.whistle ? Math.abs(Math.sin(t * 11)) * 0.06 : 0;
        hy = t < wn.whistle ? 0.25 * Math.sin(t * 11) : 0;
        // stops, looks at the pipe, then turns to camera and poses
        const look = prog(t, wn.whistle + 0.1, 0.3, ease.out), turn = prog(t, wn.pose - 0.6, 0.45, ease.back);
        face = Math.PI + look * 0.9 - turn * 2.3;
        ht = 0.35 * look * (1 - turn) + 0.28 * turn;
        pitch = -0.12 * turn;
        if (turn > 0.05) { wings[0].scale.set(1, 1, 1); wings[0].rotation.set(-0.9 * wings[0].userData.side * turn, 0, -0.6 * turn); }
        if (turn > 0.05) bob = 0.03 * Math.abs(Math.sin(t * 3));
      } else {
        x = 0.75; face = Math.PI - 1.4;
        const look = prog(t, wn.whistles + 0.1, 0.25, ease.out);
        face = lerp(Math.PI - 1.4, Math.PI + 0.3, look);
        hy = 0.4 * look;
        const stomp = prog(t, wn.stomps - 0.1, T1(13) - wn.stomps + 0.4, ease.linear);
        if (stomp > 0) { face = lerp(Math.PI + 0.3, -0.2, prog(t, wn.stomps - 0.1, 0.25)); x = 0.75 + 2.4 * stomp; z = 1.6 + 0.3 * stomp; bob = Math.abs(Math.sin(t * 9)) * 0.12; pitch = 0.15; hy = 0; ht = -0.2; }
        // the sheep trots past behind Gus
        gagSheep.visible = true;
        const sk = prog(t, G2 - 0.2, 3.0, ease.linear);
        gagSheep.position.set(lerp(-3.2, 2.6, sk), PADY, 0.95); gagSheep.position.y += Math.abs(Math.sin(t * 10)) * 0.05; gagSheep.rotation.y = 0;
        gagSheep.userData.legs.forEach((l, i) => l.rotation.z = 0.5 * Math.sin(t * 12 + i * Math.PI));
        gagSheep.userData.head.rotation.z = 0;
      }
      gus.position.set(x, PADY + bob, z);
      gus.rotation.set(0, face, pitch);
      head.rotation.set(0, hy, ht);
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(GS);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-1.0 * (1 - landK), 0.35 * Math.sin(landK * Math.PI), -0.2 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.012 * (landK >= 0.98);
    }
    if (!(t >= GG && t < G2 && gOn)) { /* reset posed wing */ }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(-0.12, 0.08, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), -Math.cos(a)]; };   // camera sits at -z of Gus
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const orb = (c, a, R, y) => [c[0] + Math.sin(a) * R, y, c[2] + Math.cos(a) * R];

  const dir = withFollow(new Director(camera, { push: 0.06, drift: 0.08 }));
  dir.post.push((t, cam) => { cam.rotateY(0.008 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.007 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: skim the grass up the ridge track beside the wall toward the bare summit
    .follow(T0(0), (t, u) => { const p = hookPos(t), q = hookPos(t + 0.5); const k = clamp(u * 1.2); const look = p.clone().add(q.clone().sub(p).normalize().multiplyScalar(12)); look.x += 1.2 * (1 - u); look.y = lerp(p.y + 0.2, 1.8, k * k); if (u > 0.8) look.lerp(V3(0, 1.8, 0), (u - 0.8) / 0.2 * 0.7); return { pos: p.toArray(), look: look.toArray() }; }, { fov: 74, push: 0, drift: 0 })
    // S1 orbit the leafy tree as it pops up
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: orb([0, 0, 0], lerp(-0.2, 1.1, k), lerp(8.2, 6.4, k), lerp(1.4, 2.8, k)), look: [0, lerp(2.8, 3.4, k), 0] }; }, { fov: 58 })
    // S2 slide downwind with the flying leaves
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5, 6, k), lerp(2.4, 3.4, k), lerp(8.5, 7.5, k)], look: [lerp(0.5, 4.5, k), 3.4, 0] }; }, { fov: 60 })
    // S3 low by the pad as pipes rain down
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: orb([0.6, 0, 0.9], lerp(0.2, 1.5, k), lerp(4.2, 3.2, k), lerp(1.6, 1.0, k)), look: [0.6, lerp(1.4, 0.4, k), 0.9] }; }, { fov: 58 })
    // S4 push in around the bottle as wind skims its mouth
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), c = [BOT.x, BOT.y + 0.7, BOT.z]; return { pos: orb(c, lerp(-1.0, 0.6, k), lerp(2.6, 1.6, k), BOT.y + lerp(1.1, 1.0, k)), look: [c[0], c[1] + 0.05, c[2]] }; }, { fov: 52 })
    // S5-S6 into the open pipe end, then pull round to the single note
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(0.15, 1.45, k), R = lerp(1.0, 1.8, k); return { pos: [MOUTH.x + Math.cos(a) * R, MOUTH.y + lerp(0.2, 0.6, k), MOUTH.z + Math.sin(a) * R], look: [MOUTH.x - lerp(0.1, 0.6, k), MOUTH.y + lerp(0.0, 0.25, k), MOUTH.z] }; }, { fov: 52 })
    // S7 dolly along the organ row from long to short
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), x = lerp(SL.x - 1.9, SL.x + 1.8, k); return { pos: [x, TY + lerp(1.2, 1.0, k), SL.z + lerp(2.4, 2.0, k)], look: [x + 0.15, TY + lerp(0.9, 0.7, k), SL.z - 0.1] }; }, { fov: 56 })
    // S8 close orbit as the pipe rolls and the slot is cut
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: orb([SPP.x, 0, SPP.z], lerp(-0.3, 1.1, k), lerp(1.5, 1.15, k), SPP.y + lerp(0.75, 0.55, k)), look: [SPP.x + lerp(-0.2, 0.15, k), SPP.y, SPP.z] }; }, { fov: 54 })
    // S9-S10 climb alongside the stacking rings, then swing out to see the lean
    .follow(T0(9), (t, u) => {
      if (t < T0(SN.lean)) { const k = ease.cruise(clamp((t - T0(9)) / D(9))), y = lerp(0.6, treeTop + 0.4, k); return { pos: orb([0, 0, 0], lerp(0.6, 1.9, k), lerp(4.3, 4.6, k), y + 0.3), look: [0, y - 0.2, 0] }; }
      const k = ease.cruise(clamp((t - T0(SN.lean)) / D(SN.lean))); return { pos: orb([-0.4, 0, 0], lerp(1.9, 2.7, k), lerp(4.6, 6.0, k), lerp(treeTop + 0.7, 2.6, k)), look: [-0.4, lerp(treeTop, 1.6, k), 0] };
    }, { fov: 58 })
    // S11 higher orbit while the wind arrow swings round
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: orb([-0.4, 0, 0], lerp(0.0, 1.6, k), lerp(7.2, 6.4, k), lerp(4.8, 4.0, k)), look: [-0.4, 1.6, 0] }; }, { fov: 58 })
    // S12 low with Gus as he struts past the tree
    .follow(T0(12), (t, u) => { const gx = gus.visible ? gus.position.x : 2.5, k = ease.cruise(u); return { pos: [gx + lerp(1.2, 0.5, k), lerp(0.62, 0.55, k), 1.6 + lerp(2.1, 1.7, k)], look: [gx - 0.35, lerp(0.75, 0.45, k), 1.2] }; }, { fov: 50 })
    // S13 swing to the other side as the sheep trots by
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-1.4, 1.8, k), lerp(0.85, 0.75, k), lerp(4.4, 4.1, k)], look: [lerp(0.2, 1.8, k), 0.5, 1.5] }; }, { fov: 52 })
    // S14 rise out of the streaming grass toward the singing crown
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: orb([-0.4, 0, 0], lerp(-1.2, 0.4, k), lerp(7.5, 5.4, k), lerp(0.5, 2.8, k)), look: [-0.4, lerp(1.2, 2.0, k), 0] }; }, { fov: 60 })
    // S15 orbit the finished tree, clouds racing
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: orb([-0.4, 0, 0], lerp(0.3, 1.9, k), lerp(5.6, 4.9, k), lerp(1.6, 2.4, k)), look: [-0.4, 1.55, 0] }; }, { fov: 60 })
    // S16 golden-hour hero arc, town in the valley beyond
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: orb([-0.4, 0, 0], lerp(1.0, 1.9, k), lerp(9.0, 7.0, k), lerp(1.2, 2.3, k)), look: [-0.4, lerp(1.9, 1.6, k), 0] }; }, { fov: 58 })
    // S17 Gus on the summit wall, camera gliding toward him
    .follow(T0(17), (t, u) => {
      const d = lerp(3.62, 3.5, clamp((t - T0(17)) / (END - T0(17)))), cy = GF.y + 0.99;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.steel, wn.hum, wn.one, wn.longer, wn.shorter, wn.slots, wn.lean, wn.whistle, wn.stomps, wn.eerie, wn.three, wn.n2006, T0(16) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.0, type: 'thud' }, { t: T0(3) + 2.0, type: 'thud' }, { t: wn.whistle, type: 'ding' }, { t: wn.whistles, type: 'ding' }, { t: T0(16) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < H(p.x, p.z) + 0.25) return 'ground';
    if (Math.hypot(p.x, p.z) < 2.6 && p.y < 0.25) return 'pad';
    for (const w of walls) { const q = V3(p.x, 0, p.z); if (segDist(q, w.A, w.B) < 0.55 && p.y < H(p.x, p.z) + w.top + 0.2) return 'wall'; }
    if (tree.visible || t >= T0(SN.stack)) {
      if (t >= T0(SN.stack) && p.y < treeTop + 0.4) { const j = clamp(Math.floor((p.y - 0.12) / PIT), 0, NL - 1), c = layerCentre(j, 1); if (Math.hypot(p.x - c.x, p.z - c.z) < layerR(j) * 1.25 + 0.75) return 'tree'; }
    }
    if (t >= T0(1) && t < T0(3) + 0.3 && Math.hypot(p.x, p.z) < 2.8 && p.y < 6.5) return 'leafy';
    if (Math.abs(p.x - SL.x) < 1.9 && Math.abs(p.z - SL.z) < 1.0 && p.y < TY + 0.2) return 'slab';
    if (t >= T0(3) && t < T0(5) && Math.hypot(p.x - BOT.x, p.z - BOT.z) < 0.5 && p.y < BOT.y + 1.2) return 'bottle';
    if (t < T0(7) && Math.abs(p.x - DP.x) < PL / 2 + 0.2 && Math.abs(p.z - DP.z) < 0.3 && p.y < DP.y + 0.3) return 'pipe';
    for (const o of walkers) if (o.p.visible && Math.hypot(p.x - o.p.position.x, p.z - o.p.position.z) < 0.7 && p.y < o.p.position.y + 2.0) return 'walker';
    if (gagSheep.visible && Math.hypot(p.x - gagSheep.position.x, p.z - gagSheep.position.z) < 0.8 && p.y < 1.0) return 'gagsheep';
    if (gus.visible && Math.hypot(p.x - gus.position.x, p.z - gus.position.z) < 0.6 && p.y < gus.position.y + 0.7) return 'gus';
    for (const o of flock) if (Math.hypot(p.x - o.x, p.z - o.z) < 1.0 && p.y < H(o.x, o.z) + 1.2) return 'sheep';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.03; t < END; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`srt: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(2)).join(',')}`); }
  }
  console.error(`srt: camera check done, ${nBlk} blocked samples, ${NP} pipes`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const [dx, dz] = camDirF(t), fwd = V3(Math.cos(gus.rotation.y), 0, -Math.sin(gus.rotation.y)), turn = THREE.MathUtils.radToDeg(Math.acos(fwd.dot(V3(dx, 0, dz))));
      console.error(`srt: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% turn=${turn.toFixed(0)}deg feetY=${(gus.position.y).toFixed(3)} wallTop=1.0`);
      camera.fov = lf; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

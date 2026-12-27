// Notre-Dame du Haut, Ronchamp — scene + shot list. One block per script sentence (T0(i) = start of sentence i). 1 unit = 1 m.
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.05; camera.far = 3000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 5, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1955; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const HY = 10; // hilltop height

  // ---------------- landscape ----------------
  kit.plane(scene, [4000, 4000], 0x6a9a4a, [0, -0.02, 0]);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x74a852)); hill.scale.set(90, HY, 90); hill.receiveShadow = true; scene.add(hill);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(42, 46, 1, 40), kit.mat(0x7cb05a)); top.position.y = HY - 0.5; top.receiveShadow = true; scene.add(top);
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2, r = 600 + rnd() * 200; const m = new THREE.Mesh(new THREE.SphereGeometry(160 + rnd() * 60, 16, 10), kit.mat(n % 2 ? 0x4a7a4a : 0x557f50)); m.scale.y = 0.35; m.position.set(Math.sin(a) * r, -10, Math.cos(a) * r); scene.add(m); }
  const trees = []; for (let n = 0; n < 220; n++) { const a = rnd() * Math.PI * 2, r = 46 + rnd() * 120; const x = Math.sin(a) * r, z = Math.cos(a) * r; const y = r < 90 ? HY * Math.sqrt(Math.max(0, 1 - (r / 90) ** 2)) : 0; const g = new THREE.Group(); g.position.set(x, y - 0.3, z); scene.add(g); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3, 6), kit.mat(0x5a4a2a)); tk.position.y = 1.5; g.add(tk); const cr = new THREE.Mesh(n % 3 ? new THREE.SphereGeometry(2.4 + rnd() * 1.5, 8, 6) : new THREE.ConeGeometry(2.2, 7, 7), kit.mat(n % 2 ? 0x3f7a35 : 0x4f8a3e)); cr.position.y = n % 3 ? 4.6 : 5.5; g.add(cr); g.userData.n = n; trees.push(g); }
  for (let n = 0; n < 50; n++) { const a = -0.6 + rnd() * 1.2, r = 150 + rnd() * 80; const x = Math.sin(a) * r, z = Math.cos(a) * r; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [6, 4, 7], 0xe8e0d0, [0, 0, 0]); const rf = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3, 4), kit.mat(0xa84a32)); rf.rotation.y = Math.PI / 4; rf.position.y = 5.5; g.add(rf); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 14; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(10 + k * 3, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 10 - 10, Math.sin(k) * 3, 0); m.scale.y = 0.5; c.add(m); } c.position.set(-400 + n * 60, 90 + (n % 3) * 12, -300 + (n % 4) * 150); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 12; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0x333333, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 30 + (n % 4) * 8, h: 34 + (n % 5) * 3, s: 0.22 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  const FENCE = V3(14, HY, 26); kit.box(scene, [0.4, 1.6, 0.4], 0x7a5a3a, [FENCE.x, HY, FENCE.z]); for (const dx of [-3, 3]) kit.box(scene, [0.3, 1.3, 0.3], 0x7a5a3a, [FENCE.x + dx, HY, FENCE.z]); kit.box(scene, [6.4, 0.2, 0.15], 0x7a5a3a, [FENCE.x, HY + 1.0, FENCE.z]);
  const GF = V3(FENCE.x, HY + 1.62, FENCE.z);

  // ---------------- old chapel (ruin + rebuilt) ----------------
  const classic = (ruin) => { const g = new THREE.Group(); g.position.set(0, HY, 0); scene.add(g);
    const parts = [];
    for (const [w, h, d, x, y, z] of [[0.8, 7, 12, -4, 0, 0], [0.8, 7, 12, 4, 0, 0], [8.8, 7, 0.8, 0, 0, 6], [8.8, 7, 0.8, 0, 0, -6]]) parts.push(kit.box(g, [w, ruin ? h * (0.3 + rnd() * 0.5) : h, d], 0xd8ccb0, [x, y, z]));
    if (!ruin) { const rf = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), kit.mat(0x6a4a3a)); rf.rotation.set(Math.PI / 2, 0, Math.PI / 2); rf.rotation.order = 'ZXY'; rf.scale.set(5.6, 13, 3.2); rf.position.y = 8.4; rf.rotation.set(0, 0, 0); g.add(rf);
      const sh = new THREE.Shape(); sh.moveTo(-4.8, 0); sh.lineTo(4.8, 0); sh.lineTo(0, 4); sh.lineTo(-4.8, 0); const geo = new THREE.ExtrudeGeometry(sh, { depth: 13, bevelEnabled: false }); geo.translate(0, 0, -6.5); g.remove(rf); const r2 = new THREE.Mesh(geo, kit.mat(0x6a4a3a)); r2.position.y = 7; r2.castShadow = true; g.add(r2);
      kit.box(g, [3, 13, 3], 0xd8ccb0, [0, 0, 7.5]); const sp = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6, 4), kit.mat(0x5a4a3a)); sp.rotation.y = Math.PI / 4; sp.position.set(0, 16, 7.5); g.add(sp); kit.box(g, [1.6, 3, 0.2], 0x3a2a22, [0, 0, 9.05]); }
    else { kit.box(g, [3, 5, 3], 0xd8ccb0, [0, 0, 7.5]); for (let n = 0; n < 16; n++) { const r = kit.box(g, [1 + rnd() * 1.5, 0.8 + rnd(), 1 + rnd() * 1.5], 0xc8bca0, [(rnd() - 0.5) * 12, 0, (rnd() - 0.5) * 16]); r.rotation.y = rnd() * 3; parts.push(r); } }
    g.userData.parts = parts; return g; };
  const ruin = classic(true), oldC = classic(false); oldC.visible = false;
  const smoke = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a5a5a, transparent: true, opacity: 0.6 })); m.userData = { n, ph: rnd() }; scene.add(m); smoke.push(m); }
  const flying = []; for (let n = 0; n < 18; n++) { const m = kit.box(scene, [0.9, 0.7, 0.9], 0xc8bca0, [0, 0, 0], { center: true }); m.userData = { from: V3((rnd() - 0.5) * 12, HY + 0.4, (rnd() - 0.5) * 14), to: V3(-12 + rnd() * 24, HY + 1 + rnd() * 5, 5.5 + rnd() * 0.5), n }; m.visible = false; flying.push(m); }

  // ---------------- the new chapel ----------------
  const WALL = 0xf2efe6;
  const ch = new THREE.Group(); ch.position.set(0, HY, 0); scene.add(ch);
  const wallMat = new THREE.MeshStandardMaterial({ color: WALL, roughness: 0.95, transparent: true, opacity: 1 });
  // south wall: thick, tapered, slight curve (front, +z)
  const south = new THREE.Group(); ch.add(south);
  { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(3.2, 0); sh.lineTo(0.9, 10); sh.lineTo(0, 10); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 26, bevelEnabled: false, steps: 10 }); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const zz = p.getZ(i) - 13; const y = p.getY(i); const ht = 10 + (13 - zz) / 26 * 4.5; p.setY(i, y / 10 * ht); p.setX(i, p.getX(i) + Math.sin((zz + 13) / 26 * Math.PI) * 1.2); p.setZ(i, zz); } geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, wallMat); m.rotation.y = -Math.PI / 2; m.position.set(0, 0, 5); m.castShadow = true; m.receiveShadow = true; south.add(m); }
  // window glass (south wall, set into its face)
  const glassC = [0xd83a3a, 0x3a6ad8, 0xf2c33a, 0x4ab86a, 0xffffff, 0xe88ac8, 0x9a5ad8];
  const windows = []; for (let n = 0; n < 26; n++) { const x = -11.5 + (n % 9) * 2.8 + (rnd() - 0.5) * 0.9, row = Math.floor(n / 9); const y = 1.6 + row * 3 + rnd() * 1.2; const w = 0.5 + rnd() * 1.2, h = 0.6 + rnd() * 1.6; const ht = 10 + (x + 13) / 26 * 4.5; if (y + h > ht - 1.2) continue; const t = 3.2 - (y / ht) * 2.3; const zf = 5 + t + Math.sin((x + 13) / 26 * Math.PI) * 1.2;
    const fr = kit.box(ch, [w + 0.4, h + 0.4, 0.15], 0xd8d2c4, [x, y - 0.2, zf + 0.02]); const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), new THREE.MeshStandardMaterial({ color: 0x2a2a3a, emissive: glassC[n % 7], emissiveIntensity: 0 })); g.position.set(x, y + h / 2, zf + 0.06); ch.add(g); g.userData = { n, c: glassC[n % 7] }; windows.push({ g, fr }); }
  // east wall (curving concave) + north wall + west wall
  const east = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 14.5, 24, 1, true, Math.PI * 0.15, Math.PI * 0.6), wallMat); east.position.set(4.5, 7.25, -2.5); east.castShadow = true; ch.add(east);
  const north = kit.box(ch, [24, 11, 1.2], 0, [-1, 0, -7], { material: wallMat });
  const west = kit.box(ch, [1.6, 10, 12], 0, [-12.6, 0, -1], { material: wallMat });
  // towers
  const towers = []; for (const [x, z, r, h] of [[-12, 4.5, 2.6, 22], [-9, -8, 1.8, 15], [-3, -8.4, 1.8, 15]]) { const g = new THREE.Group(); g.position.set(x, 0, z); ch.add(g); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), wallMat); c.position.y = h / 2; c.castShadow = true; g.add(c); const d = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), wallMat); d.position.y = h; d.scale.y = 0.7; g.add(d); towers.push(g); }
  // roof: curved concrete shell
  const roofG = new THREE.Group(); ch.add(roofG);
  const RY = (u, v) => 9.6 + 4.8 * u * u - 1.8 * Math.sin(Math.PI * v) * (1 - 0.3 * u);
  { const NU = 30, NV = 14, pos = [], idx = []; for (let s = 0; s < 2; s++) for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = i / NU, v = j / NV; const x = -13 + u * 27, z = -8 + v * (14.5 + u * 2.5); const y = RY(u, v) + (s ? 1.6 + 0.8 * u : 0); pos.push(x, y, z); }
    const W = NV + 1, off = (NU + 1) * W; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * W + j, b = a + W; idx.push(a, a + 1, b, b, a + 1, b + 1); idx.push(off + a, off + b, off + a + 1, off + b, off + b + 1, off + a + 1); }
    for (let i = 0; i < NU; i++) { for (const j of [0, NV]) { const a = i * W + j, b = a + W; idx.push(a, b, off + a, b, off + b, off + a); } }
    for (let j = 0; j < NV; j++) for (const i of [0, NU]) { const a = i * W + j; idx.push(a, a + 1, off + a, a + 1, off + a + 1, off + a); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x7a6e60, roughness: 0.9, side: THREE.DoubleSide })); m.castShadow = true; roofG.add(m); }
  const gap = new THREE.Mesh(new THREE.BoxGeometry(26, 0.35, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); gap.position.set(0.5, 10.2, 5.4); ch.add(gap); gap.visible = false;
  const gapN = gap.clone(); gapN.position.set(-1, 10.6, -7.3); ch.add(gapN); gapN.visible = false;
  const cols = []; for (let n = 0; n < 8; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 10, 8), kit.mat(0xd84a3a)); c.position.set(-11 + n * 3.2, 5, n % 2 ? 6.2 : -7); c.visible = false; ch.add(c); cols.push(c); }
  // outdoor altar (east)
  const altar = new THREE.Group(); altar.position.set(14, 0, 0); ch.add(altar); altar.visible = false;
  { kit.box(altar, [1.6, 1.1, 3.6], 0xf2efe6, [0, 0, 0]); kit.box(altar, [1.4, 2.4, 1.2], 0xd8d2c4, [-0.5, 0, 4]); kit.rod(altar, [0, 1.1, 0], [0, 2.6, 0], 0.06, 0xe8b830); kit.box(altar, [0.7, 0.08, 0.08], 0xe8b830, [0, 2.2, 0]); }
  const crowd = []; for (let n = 0; n < 60; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.visible = false; p.userData = { n, x: 22 + (n % 10) * 1.6 + rnd() * 0.6, z: -9 + Math.floor(n / 10) * 3 + rnd() }; crowd.push(p); }
  // spout + pool (west)
  const spout = new THREE.Group(); spout.position.set(-13.6, 10.6, -2); ch.add(spout); { kit.box(spout, [3.2, 0.9, 1.2], 0x7a6e60, [-1.4, 0, 0]); kit.box(spout, [3.2, 0.9, 1.2], 0x7a6e60, [-1.4, 0, 1.6]); }
  const pool = new THREE.Group(); pool.position.set(-17.5, 0, -1); ch.add(pool); { kit.box(pool, [6, 0.8, 6], 0x9a948a, [0, 0, 0]); const w = kit.box(pool, [5.2, 0.1, 5.2], 0x4a8ab8, [0, 0.72, 0]); for (const [x, z, h] of [[-1, -1, 2], [1.2, 0.5, 1.4], [-0.6, 1.6, 1]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(h * 0.5, h, 4), kit.mat(0x9a948a)); p.position.set(x, 0.8 + h / 2, z); pool.add(p); } }
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 1, 8), new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.8 })); scene.add(stream); stream.visible = false;
  const rain = []; for (let n = 0; n < 120; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06), new THREE.MeshBasicMaterial({ color: 0xbfd8f0, transparent: true, opacity: 0.6 })); m.userData = { x: -40 + rnd() * 80, z: -30 + rnd() * 60, ph: rnd() }; m.visible = false; scene.add(m); rain.push(m); }
  const splash = []; for (let n = 0; n < 10; n++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); r.rotation.x = -Math.PI / 2; r.userData.n = n; r.visible = false; scene.add(r); splash.push(r); }
  // blueprint + crab
  const bp = new THREE.Group(); bp.position.set(10, HY, 16); scene.add(bp); bp.visible = false;
  { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#2a4a8a'; c.fillRect(0, 0, 384, 256); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(40, 180); c.bezierCurveTo(120, 210, 260, 200, 340, 90); c.lineTo(330, 70); c.bezierCurveTo(240, 140, 120, 120, 40, 140); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(60, 180); c.lineTo(60, 230); c.moveTo(330, 120); c.lineTo(320, 230); c.stroke(); c.beginPath(); c.arc(70, 110, 22, Math.PI, 0); c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 34px sans-serif'; c.fillText('NEW!', 150, 60);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); pl.position.y = 5; bp.add(pl); for (const x of [-3, 3]) kit.box(bp, [0.2, 2.2, 0.2], 0x6a4a2a, [x, 0, -0.1]); }
  const crab = new THREE.Group(); crab.position.set(8, HY + 0.1, 14); scene.add(crab); crab.visible = false;
  { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), kit.mat(0xe0602a)); b.scale.set(1.4, 0.5, 1); b.position.y = 0.6; crab.add(b); for (const s of [-1, 1]) { const cl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), kit.mat(0xe0602a)); cl.position.set(s * 1.7, 0.7, 0.9); crab.add(cl); for (let k = 0; k < 3; k++) kit.rod(crab, [s * 1.0, 0.5, -0.4 + k * 0.4], [s * 2.0, 0, -0.6 + k * 0.5], 0.08, 0xc84a1a); } }
  // interior (for the light shot)
  const IC = V3(600, 0, 0);
  const inside = new THREE.Group(); inside.position.copy(IC); scene.add(inside);
  { kit.box(inside, [30, 0.3, 20], 0x4a4038, [0, -0.3, 0]); const sw = kit.box(inside, [28, 12, 0.6], 0x8a8478, [0, 0, 6]); kit.box(inside, [0.6, 12, 14], 0x8a8478, [-13, 0, -1]); const rf = kit.box(inside, [30, 0.8, 20], 0x3a342e, [0, 13, 0]);
    for (let n = 0; n < 7; n++) kit.box(inside, [2.4, 0.6, 0.6], 0x3a2a22, [-9 + n * 3, 0, -2 + (n % 2)]); }
  const inWins = []; for (let n = 0; n < 22; n++) { const x = -12 + (n % 8) * 3.3 + rnd(), y = 1.5 + Math.floor(n / 8) * 3.2 + rnd(); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6 + rnd() * 1.2, 0.8 + rnd() * 1.6), new THREE.MeshBasicMaterial({ color: glassC[n % 7], side: THREE.DoubleSide })); m.position.set(IC.x + x, y, IC.z + 5.65); m.rotation.y = Math.PI; m.visible = false; scene.add(m); inWins.push(m); }
  const inGap = new THREE.Mesh(new THREE.BoxGeometry(28, 0.3, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); inGap.position.set(IC.x, 12.3, IC.z + 5.6); scene.add(inGap); inGap.visible = false;
  const GTIP = V3(13.6, HY + RY(1, 0.6) + 1.6 + 0.8 + 0.05, 1.2);

  // ---------------- labels / Gus ----------------
  const lbl = {
    y1944: L('1944', [GF.x, GF.y + 3.4, GF.z], 1.6), ruin: L('WRECKED', [GF.x, GF.y + 2.3, GF.z], 0.8, { color: '#ff7a5a' }),
    rebuild: L('JUST REBUILD IT?', [0, 0, 0], 2.6), crowds: L('TOO MANY PILGRIMS', [0, 0, 0], 2.4, { color: '#ff7a5a' }), y1950: L('1950', [0, 0, 0], 3.2), corb: L('LE CORBUSIER', [0, 0, 0], 2.4, { color: '#ffd23a' }),
    reuse: L('OLD STONES REUSED', [0, 0, 0], 2.4, { color: '#ffffff' }), shell: L('CRAB SHELL ROOF', [0, 0, 0], 2.6, { color: '#ff9a5a' }), heavy: L('TOO HEAVY?', [0, 0, 0], 3.0, { color: '#ff7a5a' }),
    gapL: L('A GAP OF LIGHT', [0, 0, 0], 2.6, { color: '#fff2b0' }), winL: L('COLORED WINDOWS', [0, 0, 0], 2.6, { color: '#ffd23a' }), altarL: L('OUTDOOR ALTAR', [0, 0, 0], 2.6, { color: '#ffffff' }), rainL: L('RAIN SPOUT', [0, 0, 0], 2.8, { color: '#9fd8ff' }),
    y1955: L('1955 · OPENS', [0, 0, 0], 2.6, { color: '#ffffff' }), y2016: L('2016 · WORLD HERITAGE', [0, 0, 0], 2.0, { color: '#7fff9a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const nextB = B('Next?', [0, 0, 0], 1.5);
  const title = L('NOTRE-DAME DU HAUT', [0, 0, 0], 2.6), sub = L('Ronchamp, France · 1955', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tOld = T0(1) + 0.3, tNew = T0(5) + 0.2, tRoof = T0(6) + 0.3, tPress = T0(7) + 0.5, tGap = T0(9) + 0.3, tWin = T0(10) + 0.3, tAlt = T0(11) + 0.3, tRain = T0(12) + 0.2;
  const RED = new THREE.Color(0xd84a3a);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (4 + n % 3) + 450) % 900) - 450; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n), Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 10 + n) * 0.6; }); });
    trees.forEach(g => { g.rotation.z = Math.sin(t * 1.1 + g.userData.n) * 0.025; });
    // ruin & smoke
    ruin.visible = t < tNew + 1.0; smoke.forEach(m => { const { n, ph } = m.userData; m.visible = t < T0(1) + 0.4; if (!m.visible) return; const k = (t * 0.3 + ph) % 1; m.position.set(Math.sin(n) * 4, HY + 3 + k * 16, Math.cos(n) * 4); m.scale.setScalar(1 + k * 2); m.material.opacity = 0.6 * (1 - k); });
    show(lbl.y1944, t, 0.5, T0(1)); show(lbl.ruin, t, 1.2, T0(1));
    oldC.visible = t >= tOld && t < T0(4) + 0.5; if (oldC.visible) { const k = prog(t, tOld, 0.6, ease.back) * (t > T0(4) ? 1 - prog(t, T0(4), 0.4) : 1); oldC.scale.set(1, Math.max(0.01, k), 1); } ruin.visible = ruin.visible && !oldC.visible || (t >= T0(4) + 0.4 && t < tNew + 1.0);
    show(lbl.rebuild, t, tOld + 0.6, T0(2));
    crowd.forEach(p => { const { n, x, z } = p.userData; const inS3 = t >= T0(3) && t < T0(4) + 0.3, inS11 = t >= tAlt; p.visible = inS3 || inS11; if (!p.visible) return; if (inS3) { const a = n / 60 * Math.PI * 2 + t * 0.15, r = 9 + (n % 5) * 1.6; p.position.set(Math.cos(a) * r, HY, Math.sin(a) * r); p.rotation.y = -a; pop(p, t, T0(3) + n * 0.02, 0.3); } else { p.position.set(x, HY, z); p.rotation.y = -Math.PI / 2; pop(p, t, tAlt + n * 0.02, 0.3); p.position.y = HY + Math.abs(Math.sin(t * 3 + n)) * 0.08; } });
    show(lbl.crowds, t, T0(3) + 0.8, T0(4));
    bp.visible = t >= T0(4) && t < tNew + 0.6; if (bp.visible) { pop(bp, t, T0(4)); bp.rotation.y = Math.sin(t * 1.3) * 0.15; }
    show(lbl.y1950, t, T0(4) + 0.2, T0(5)); show(lbl.corb, t, T0(4) + 1.2, T0(5));
    // new chapel builds
    ch.visible = t >= tNew; const wk = prog(t, tNew + 0.5, 1.2, ease.out);
    [south, east, north, west].forEach(o => { o.scale.set(1, Math.max(0.01, wk), 1); });
    towers.forEach((g, i) => { g.scale.set(1, Math.max(0.01, prog(t, tNew + 1.2 + i * 0.2, 0.8, ease.back)), 1); });
    windows.forEach(({ g, fr }) => { g.visible = fr.visible = wk > 0.95; });
    flying.forEach(m => { const { from, to, n } = m.userData; const a = tNew + n * 0.06; m.visible = t >= a && t < a + 1.0; if (!m.visible) return; const k = prog(t, a, 1.0, ease.inOut); m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k * Math.PI) * 6; m.rotation.set(k * 4, k * 3, 0); });
    show(lbl.reuse, t, tNew + 0.5, T0(6));
    // roof
    const rk = prog(t, tRoof, 1.2, ease.back); roofG.visible = t >= tRoof; let press = 0;
    if (t >= tPress && t < T0(9) + 0.3) press = prog(t, tPress, 0.6) * (1 - prog(t, tGap - 0.2, 0.5));
    roofG.scale.set(1, Math.max(0.01, rk * (1 - press * 0.08)), 1); roofG.position.y = -press * 1.0 + Math.sin(t * 20) * 0.06 * press;
    crab.visible = t >= T0(6) + 0.6 && t < T0(7); if (crab.visible) { pop(crab, t, T0(6) + 0.6); crab.position.x = 8 + Math.sin(t * 3) * 0.6; }
    show(lbl.shell, t, tRoof + 0.6, T0(7)); show(lbl.heavy, t, tPress + 0.4, T0(8));
    // gap + columns
    const gapOn = t >= tGap; gap.visible = gapN.visible = gapOn; if (gapOn) { const k = 0.6 + 0.4 * Math.sin(t * 4); gap.scale.set(1, 1 + k, 1); }
    cols.forEach((c, i) => { c.visible = t >= tGap + 0.2 + i * 0.08 && t < T0(10); });
    wallMat.opacity = t >= tGap && t < T0(10) - 0.2 ? 0.35 : 1; wallMat.depthWrite = wallMat.opacity > 0.9;
    inGap.visible = t >= T0(9) + 1.5 && t < T0(11); inWins.forEach((m, i) => { m.visible = t >= tWin + i * 0.06 && t < T0(11); });
    show(lbl.gapL, t, tGap + 0.6, T0(10));
    windows.forEach(({ g }, i) => { const k = t >= tWin ? prog(t, tWin + 1.6 + i * 0.05, 0.4) : 0; const k2 = t >= T0(14) ? 0.6 + 0.4 * prog(t, T0(14) + 0.3, 1) : 0; g.material.emissiveIntensity = Math.max(k * 0.6, k2 * 1.2); });
    show(lbl.winL, t, tWin + 0.5, T0(11));
    altar.visible = t >= tAlt; if (altar.visible) pop(altar, t, tAlt);
    show(lbl.altarL, t, tAlt + 0.6, T0(12));
    // rain
    const raining = t >= tRain && t < T0(13) + 0.4;
    rain.forEach(m => { m.visible = raining; if (!raining) return; const { x, z, ph } = m.userData; const k = (t * 1.6 + ph) % 1; m.position.set(x, HY + 30 - k * 30, z); });
    stream.visible = raining && t > tRain + 0.6; if (stream.visible) { const sx = -17.6, top = HY + 10.6, bot = HY + 0.8; stream.position.set(sx, (top + bot) / 2 - 0.2, -1.2); stream.scale.set(1, top - bot, 1); stream.rotation.z = 0.12; }
    splash.forEach(r => { const n = r.userData.n; r.visible = stream.visible; if (!r.visible) return; const k = (t * 1.4 + n / 10) % 1; r.position.set(-17.5 + Math.sin(n) * 0.6, HY + 0.85, -1 + Math.cos(n) * 0.6); r.scale.setScalar(0.5 + k * 3); r.material.opacity = 0.7 * (1 - k); });
    show(lbl.rainL, t, tRain + 0.8, T0(13));
    show(lbl.y1955, t, T0(13) + 0.2, T0(14)); show(lbl.y2016, t, T0(13) + 1.6, T0(14));
    setGolden(prog(t, T0(14) - 0.2, 1.6));
    // Gus
    gus.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GF); gus.rotation.set(0, -2.6 + Math.sin(t * 1.5) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(GTIP).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
  });

  // ---------------- camera ----------------
  const C = HY + 7;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GF.x, GF.y + 0.4, GF.z], radius: 3.5, radius2: 16, height: 0.8, height2: 6, a0: -1.0, a1: 1.5, lookY: 0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, C, 0], radius: 77.0, radius2: 36.8, height: 18, height2: 8, a0: 1.48, a1: -0.98, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, HY + 6, 2], radius: 28.6, radius2: 16.0, height: 1, height2: 3, a0: -0.76, a1: 0.76, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, HY + 3, 0], radius: 44.0, radius2: 22.4, height: 18, height2: 10, a0: 2.5, a1: -1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [10, HY + 5, 16], radius: 17.6, radius2: 9.6, height: 1, height2: 2, a0: -0.84, a1: 0.84, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, C, 2], radius: 57.2, radius2: 28.8, height: 8, height2: 14, a0: -1.72, a1: 1.32, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [2, C + 2, 0], radius: 48.4, radius2: 25.6, height: 4, height2: 16, a0: 1.62, a1: -1.42, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, C + 1, 0], radius: 41.8, radius2: 24.0, height: 2, height2: 0, a0: -0.66, a1: 0.86, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, C, 0], radius: 176.0, radius2: 96.0, height: 70, height2: 46, a0: 2.65, a1: 0.75, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, C + 2, 2], radius: 37.4, radius2: 19.2, height: 2, height2: 6, a0: 1.43, a1: -1.23, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, HY + 5, 6], radius: 24.2, radius2: 12.8, height: 0, height2: 2, a0: -0.98, a1: 0.98, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [16, HY + 4, 0], radius: 39.6, radius2: 20.8, height: 12, height2: 6, a0: -0.12, a1: 2.92, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [-16, HY + 5, -1], radius: 28.6, radius2: 14.4, height: 3, height2: 6, a0: -0.37, a1: -3.03, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, C, 0], radius: 99.0, radius2: 51.2, height: 30, height2: 18, a0: 2.14, a1: -0.14, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, C, 0], radius: 68.2, radius2: 33.6, height: 2, height2: 14, a0: -1.99, a1: 2.19, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, C, 0], radius: 99.0, radius2: 64.0, height: 8, height2: 12, a0: 0.68, a1: -0.08, lookY: 8 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [GTIP.x, GTIP.y + 0.4, GTIP.z], radius: 6, radius2: 4.5, height: 1.4, height2: 1, a0: 0.6, a1: 2.4, lookY: 0.3 }, push: 0 });
  const PIN = [[lbl.rebuild, 12.5], [lbl.crowds, 12.5], [lbl.y1950, 12.5], [lbl.corb, 9.2], [lbl.reuse, 12.5], [lbl.shell, 12.5], [lbl.heavy, 12.5], [lbl.gapL, 12.5], [lbl.winL, 12.5], [lbl.altarL, 12.5], [lbl.rainL, 12.5], [lbl.y1955, 12.5], [lbl.y2016, 9.4]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 0.8, T0(4) + 0.2, tNew + 0.5, tRoof + 0.6, tPress + 0.4, tGap + 0.6, tWin + 0.5, tAlt + 0.6, tRain + 0.8, T0(13) + 0.2].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.2, tOld + 0.6, T0(3) + 0.8, T0(4) + 0.2, T0(4) + 1.2, tNew + 0.5, tRoof + 0.6, tPress + 0.4, tGap + 0.6, tWin + 0.5, tAlt + 0.6, tRain + 0.8, T0(13) + 0.2, T0(13) + 1.6, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tPress, type: 'thud' }, { t: tWin + 1.6, type: 'ding' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

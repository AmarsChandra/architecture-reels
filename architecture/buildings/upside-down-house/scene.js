// Upside Down House, Trassenheide (Usedom) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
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
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- seaside village ----------------
  kit.plane(scene, [3000, 3000], 0x8fae62, [0, -0.02, 0]);
  kit.plane(scene, [3000, 30], 0xe8d6a4, [0, -0.01, -95]);
  kit.plane(scene, [3000, 1200], 0x3f8fc4, [0, 0.0, -710]);
  kit.plane(scene, [44, 44], 0x9fbe6e, [0, -0.005, 0]);
  const pathM = kit.box(scene, [3.2, 0.04, 40], 0xd9c9a3, [0, 0, 28]);
  { const tg = new THREE.ConeGeometry(0.3, 0.8, 4), pg = new THREE.CircleGeometry(1.1, 6);
    const tm = [kit.mat(0x5f8f3e), kit.mat(0x7aa84a), kit.mat(0xd9c25a)], pm = [new THREE.MeshStandardMaterial({ color: 0x9cbb66 }), new THREE.MeshStandardMaterial({ color: 0x7f9f4f }), new THREE.MeshStandardMaterial({ color: 0xb2c477 })];
    for (let n = 0; n < 420; n++) { const a = rnd() * 6.283, r = 12 + rnd() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 3 && z > 8) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.35, z); m.scale.setScalar(0.6 + rnd() * 0.9); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x + rnd() * 3, 0.02, z + rnd() * 3); q.scale.setScalar(0.8 + rnd() * 1.5); scene.add(q); } } }
  for (let n = 0; n < 16; n++) { const x = -90 + n * 12, z = -80 - (n % 3) * 5; kit.tree(scene, [x, 0, z], 2.2 + (n % 2) * 0.6); }

  function roofGeo(w, h, d) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }
  // generic village house, base at y=0, front faces +z
  function vHouse(x, z, wall, roof, s = 1, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g);
    kit.box(g, [6, 4.6, 6], wall, [0, 0, 0]);
    const r = new THREE.Mesh(roofGeo(7, 3.4, 6.6), kit.mat(roof)); r.position.y = 4.6; r.castShadow = true; g.add(r);
    kit.box(g, [1.1, 2.1, 0.1], 0x6b4a2e, [-1.2, 0, 3.02]);
    kit.box(g, [1.2, 1.1, 0.1], 0x2b3a4a, [1.4, 2.6, 3.02]); kit.box(g, [1.2, 1.1, 0.1], 0x2b3a4a, [-1.4, 2.9, 3.02]);
    return g;
  }
  const WALLS = [0xf3e7cf, 0xe9d6b0, 0xdfe8ee, 0xf6dcd2, 0xe8eadc], ROOFS = [0xb5482f, 0x7c4a3a, 0x445566, 0xc65a3a];
  for (const [x, z, ry] of [[-34, -26, 0.2], [-22, -40, 0], [-48, -12, 0.5], [30, -28, -0.2], [46, -14, -0.5], [18, -44, 0.1], [-8, -52, 0], [56, 10, -1.2], [-58, 8, 1.2], [36, 30, -2.2], [-36, 32, 2.0], [8, -62, 0.2], [-30, -62, 0.1], [40, -56, -0.1]]) vHouse(x, z, WALLS[Math.abs(Math.round(x + z)) % 5], ROOFS[Math.abs(Math.round(x)) % 4], 1, ry);
  // S3: many more identical houses pop in
  const extra = [];
  for (let row = 0; row < 3; row++) for (let c = 0; c < 9; c++) { const x = -64 + c * 16 + (row % 2) * 8, z = -18 - row * 14 - (c % 2) * 3; if (Math.abs(x) < 14 && z > -30) continue; const h = vHouse(x, z, 0xf3e7cf, 0xb5482f, 0.9, 0); h.visible = false; h.userData.d = (row * 9 + c) * 0.06; extra.push(h); }
  for (const [x, z] of [[-24, 18], [24, 18], [-20, -10], [22, -8]]) { const h = vHouse(x, z, 0xf3e7cf, 0xb5482f, 0.9, x < 0 ? 0.6 : -0.6); h.visible = false; h.userData.d = 0.2; extra.push(h); }
  // fence + Gus post
  for (let n = 0; n < 9; n++) { kit.box(scene, [0.25, 1.4, 0.25], 0xf2efe6, [3 + n * 1.8, 0, 15]); }
  kit.box(scene, [15, 0.18, 0.12], 0xf2efe6, [10.2, 1.0, 15]); kit.box(scene, [15, 0.18, 0.12], 0xf2efe6, [10.2, 0.55, 15]);

  // ---------------- the house ----------------
  const H = new THREE.Group(); scene.add(H); H.visible = false; H.position.y = 3;
  const wallM = kit.mat(0xf4ead2, { unique: true });
  kit.box(H, [8, 6, 7], 0xf4ead2, [0, -3, 0], { material: wallM });
  const roofMesh = new THREE.Mesh(roofGeo(9.6, 4.2, 7.8), kit.mat(0xc23f2e)); roofMesh.position.y = 3; roofMesh.castShadow = true; H.add(roofMesh);
  const chim = kit.box(H, [1, 2.8, 1], 0x8a4b3a, [2.1, 4.4, 0.6]);
  kit.box(H, [1.3, 0.3, 1.3], 0x5c3328, [2.1, 7.2, 0.6]);
  const door = kit.box(H, [1.5, 2.7, 0.15], 0x6b3f22, [-1.8, -3, 3.55]); kit.box(H, [0.2, 0.2, 0.15], 0xd8b24a, [-1.3, -1.6, 3.65]);
  for (const [x, y] of [[1.6, -1.8], [1.6, 0.9], [-1.8, 0.9]]) { kit.box(H, [1.8, 1.5, 0.12], 0xffffff, [x, y - 0.1, 3.52]); kit.box(H, [1.5, 1.2, 0.14], 0x2b4a66, [x, y, 3.54]); kit.box(H, [2.0, 0.25, 0.5], 0x7a5a3a, [x, y - 0.4, 3.7]); for (let f = 0; f < 4; f++) kit.box(H, [0.3, 0.3, 0.3], [0xe8455a, 0xf2c33a, 0xd25fd0, 0xff8a3a][f], [x - 0.75 + f * 0.5, y - 0.15, 3.8]); }
  for (const [x, y] of [[-2.2, 0.9], [2.2, 0.9], [-2.2, -1.8]]) { kit.box(H, [0.12, 1.2, 1.4], 0x2b4a66, [4.02, y, x]); kit.box(H, [0.12, 1.2, 1.4], 0x2b4a66, [-4.02, y, x]); }
  const gutL = kit.box(H, [0.45, 0.35, 8.0], 0x9aa3ab, [4.85, 2.75, 0]), gutR = kit.box(H, [0.45, 0.35, 8.0], 0x9aa3ab, [-4.85, 2.75, 0]);
  kit.box(H, [0.25, 6, 0.25], 0x9aa3ab, [4.85, -3, 3.6]);
  // tiles stripes on roof for texture
  for (let k = 1; k < 6; k++) { const y = 3 + k * 0.7, hw = 4.8 * (1 - k * 0.7 / 4.2); for (const sgn of [-1, 1]) { const st = kit.box(H, [0.12, 0.12, 7.9], 0x8e2b20, [sgn * (hw - 0.05), y - 0.05, 0]); } }
  // garden bits that stay on the ground
  const garden = new THREE.Group(); scene.add(garden); garden.visible = false;
  for (const [x, z] of [[-6.5, 5.5], [6.5, 5.5], [-6.5, -4], [6.5, -4]]) { kit.box(garden, [1.6, 0.9, 1.6], 0x4f8a3a, [x, 0, z]); }
  for (let n = 0; n < 10; n++) kit.box(garden, [0.35, 0.35, 0.35], [0xe8455a, 0xf2c33a, 0xd25fd0][n % 3], [-4 + n * 0.9, 0, 6.6]);
  const plinth = kit.box(scene, [6, 1.2, 6], 0x9a9a94, [0, 0, 0], { unique: true }); plinth.visible = false;
  const plinthTop = kit.box(scene, [6.6, 0.25, 6.6], 0x7d7d78, [0, 1.2, 0]); plinthTop.visible = false;
  const lbl = {
    flip: L('FLIP IT!', [0, 15, 0], 2.6, { color: '#ff7a59' }),
    chim: L('CHIMNEY', [0, 0, 0], 1.6, { color: '#ffd23a' }), door: L('DOOR', [0, 0, 0], 1.6, { color: '#ffd23a' }), gut: L('GUTTERS', [0, 0, 0], 1.6, { color: '#6fd3ff' }),
    wob: L('WOBBLE', [0, 13.5, 0], 2.4, { color: '#ff7a59' }), base: L('SOLID BASE', [0, 3.6, 7], 1.8, { color: '#ffd23a' }), lean: L('LEANS', [0, 15.4, 0], 2.2, { color: '#ff7a59' }),
    y2008: L('2008', [0, 16.5, 0], 3.4), pol: L('2 ARCHITECTS FROM POLAND', [0, 3.6, 10.5], 1.3, { color: '#ffffff' }), y2007: L('POLAND · 2007', [-13, 9.5, 0], 1.6, { color: '#ffd23a' }),
    finale: L('STAND ON A CEILING', [0, 16.2, 0], 2.0, { color: '#ffd23a' }),
  };
  // architects with flags
  const archs = []; for (let n = 0; n < 2; n++) { const p = kit.person(scene, [n ? 2.6 : -2.6, 0, 9.5], 1.1); p.visible = false; const pole = kit.box(p, [0.06, 1.4, 0.06], 0x444444, [0.4, 1.0, 0]); kit.box(p, [0.8, 0.25, 0.04], 0xffffff, [0.82, 2.15, 0]); kit.box(p, [0.8, 0.25, 0.04], 0xdc143c, [0.82, 1.9, 0]); archs.push(p); }
  // the earlier Polish one (ghost)
  const ghost = new THREE.Group(); ghost.position.set(-13, 0, 0); scene.add(ghost); ghost.visible = false;
  { const gm = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.8 }); const w = new THREE.Mesh(new THREE.BoxGeometry(5, 3.6, 4.4), gm); w.position.y = 2.6 + 3.6 / 2 + 0.0; const r = new THREE.Mesh(roofGeo(6, 2.6, 4.8), gm); r.rotation.z = Math.PI; r.position.y = 2.6; w.position.y = 2.6 + 1.8; ghost.add(w, r); }
  // tourists
  const tourists = []; for (let n = 0; n < 16; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; tourists.push(p); }

  // ---------------- interior set (far away) ----------------
  const IC = V3(200, 0, 0); const room = new THREE.Group(); room.position.copy(IC); scene.add(room);
  const mkTex = (draw, rx, ry) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); draw(g); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  const paperT = mkTex(g => { g.fillStyle = '#e9d9b8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c96f5a'; for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 4, 0, 8, 128); g.fillStyle = '#7da36a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 32 + 22, j * 32 + 16, 4, 0, 6.3); g.fill(); } }, 4, 2);
  const floorT = mkTex(g => { g.fillStyle = '#b07a46'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#7a4f2a'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(128, i * 16); g.stroke(); } for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(((i * 37) % 128), i * 16); g.lineTo(((i * 37) % 128), i * 16 + 16); g.stroke(); } }, 3, 3);
  const ceilT = mkTex(g => { g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d8d0bd'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(128, i * 32); g.stroke(); } }, 3, 3);
  const RW = 14, RD = 10, RH = 7.5;
  const flo = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.3, RD), new THREE.MeshStandardMaterial({ map: floorT })); flo.position.y = -0.15; flo.receiveShadow = true; room.add(flo);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.3, RD), new THREE.MeshStandardMaterial({ map: ceilT })); ceil.position.y = RH + 0.15; room.add(ceil);
  const wallMat = new THREE.MeshStandardMaterial({ map: paperT });
  const back = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, 0.3), wallMat); back.position.set(0, RH / 2, -RD / 2); room.add(back);
  for (const sx of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.3, RH, RD), wallMat); sw.position.set(sx * RW / 2, RH / 2, 0); room.add(sw); }
  kit.box(room, [3, 2.2, 0.12], 0x6b4a2e, [-3.5, 3.0, -RD / 2 + 0.2]); kit.box(room, [2.6, 1.8, 0.14], 0x8fc2e8, [-3.5, 3.2, -RD / 2 + 0.25]);
  kit.box(room, [2.2, 1.6, 0.12], 0xd8b24a, [3.8, 4.6, -RD / 2 + 0.2]); kit.box(room, [1.8, 1.2, 0.14], 0x6a8f5a, [3.8, 4.8, -RD / 2 + 0.25]);
  const pl = new THREE.PointLight(0xfff1d6, 1.2, 40); pl.position.set(0, RH - 1, 4); room.add(pl);
  // furniture: each a group whose local origin is its centre; hc = half height
  function furn(build, x, z, hc) { const g = new THREE.Group(); room.add(g); const inner = new THREE.Group(); inner.position.y = -hc; g.add(inner); build(inner); g.userData = { x, z, hc }; g.position.set(x, hc, z); return g; }
  const bed = furn(g => { kit.box(g, [3.4, 0.7, 2.2], 0x6b4a2e, [0, 0, 0]); kit.box(g, [3.2, 0.4, 2.0], 0xffffff, [0, 0.7, 0]); kit.box(g, [3.0, 0.15, 1.6], 0x4a7fc0, [0.2, 1.1, 0]); kit.box(g, [0.7, 0.3, 1.4], 0xfffbe8, [-1.15, 1.1, 0]); kit.box(g, [0.2, 1.6, 2.2], 0x6b4a2e, [-1.7, 0, 0]); }, -4.2, -2.5, 0.8);
  const table = furn(g => { kit.box(g, [2.4, 0.15, 1.5], 0x8a5a32, [0, 1.3, 0]); for (const [x, z] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) kit.box(g, [0.15, 1.3, 0.15], 0x6b4a2e, [x, 0, z]); kit.box(g, [0.4, 0.3, 0.4], 0xe8455a, [0.3, 1.45, 0]); kit.box(g, [0.5, 0.06, 0.5], 0xffffff, [-0.5, 1.45, 0.1]); }, 0.4, 0.8, 0.75);
  const sofa = furn(g => { kit.box(g, [3.2, 0.8, 1.4], 0x3f8f8a, [0, 0, 0]); kit.box(g, [3.2, 1.0, 0.4], 0x347a76, [0, 0.8, -0.5]); kit.box(g, [0.35, 0.6, 1.4], 0x347a76, [-1.6, 0.8, 0]); kit.box(g, [0.35, 0.6, 1.4], 0x347a76, [1.6, 0.8, 0]); kit.box(g, [0.7, 0.5, 0.2], 0xf2c33a, [0.6, 0.85, -0.2]); }, 0.4, 3.0, 0.9);
  const kitchen = furn(g => { kit.box(g, [3.0, 1.8, 1.2], 0xdfe8ee, [0, 0, 0]); kit.box(g, [3.1, 0.12, 1.3], 0x555555, [0, 1.8, 0]); kit.box(g, [1.0, 0.06, 0.9], 0x222222, [0.7, 1.92, 0]); kit.box(g, [0.6, 0.5, 0.6], 0xc0c4c8, [0.7, 1.95, 0]); for (let i = 0; i < 3; i++) kit.box(g, [0.85, 1.4, 0.05], 0xc9d6de, [-1.0 + i * 1.0, 0.2, 0.62]); }, 4.6, -3.6, 1.05);
  const lamp = new THREE.Group(); room.add(lamp); { const c = kit.box(lamp, [0.06, 1.6, 0.06], 0x333333, [0, -1.6, 0]); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.8, 16, 1, true), kit.mat(0xf2c33a)); sh.position.y = -1.9; lamp.add(sh); } lamp.position.set(-1.8, RH, 1.2);
  const FURN = [kitchen, bed, table, sofa];
  const ceilLbl = L('ON THE CEILING', [IC.x, RH + 1.6, IC.z + 2], 1.5, { color: '#ffd23a' }); ceilLbl.renderOrder = 10;
  const bump = L('BONK!', [IC.x + 0.4, 5.2, IC.z + 3], 1.4, { color: '#ff7a59' }), click = L('CLICK!', [IC.x + 3.5, 1.4, IC.z + 4], 1.6, { color: '#ffffff' });
  const qB = B('?', [IC.x, 2.3, IC.z + 4.3], 0.9);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9);
  const nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('UPSIDE DOWN HOUSE', [0, 0, 0], 3.0), sub = L('Trassenheide, Germany · 2008', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- house state ----------------
  const tmp = V3(0, 0, 0);
  const W = (x, y, z) => { H.updateMatrixWorld(); return H.localToWorld(V3(x, y, z)); };
  on(t => {
    // house pop + flip
    H.visible = t >= T0(1) + 0.5; garden.visible = H.visible; if (H.visible && t < T0(2)) { const k = prog(t, T0(1) + 0.5, 0.6, ease.back); H.scale.setScalar(Math.max(0.01, k)); garden.scale.setScalar(Math.max(0.01, k)); } else { H.scale.setScalar(1); garden.scale.setScalar(1); }
    let rz = 0, y = 3, rx = 0;
    if (t >= T0(4) + 0.7) { const k = prog(t, T0(4) + 0.7, 1.3, ease.inOut); rz = Math.PI * k; y = lerp(3, 7.2, k) + Math.sin(k * Math.PI) * 7; }
    if (t >= T0(6)) { const dec = t < T0(7) ? 1 : 1 - prog(t, T0(7), 0.6); rz = Math.PI + Math.sin((t - T0(6)) * 5.5) * 0.14 * dec * clamp((t - T0(6)) / 0.6, 0, 1); }
    const pk = t < T0(7) + 0.4 ? 0 : prog(t, T0(7) + 0.4, 0.8, ease.out);
    plinth.visible = plinthTop.visible = pk > 0.01; plinth.scale.y = Math.max(0.01, pk); plinthTop.position.y = 1.2 * pk;
    y = t >= T0(6) ? 7.2 + 1.45 * pk : y;
    if (t >= T0(7) + 2.0) rz += 0.07 * prog(t, T0(7) + 2.0, 1.0, ease.inOut);
    H.rotation.set(rx, 0, rz); H.position.y = y;
    // labels
    show(lbl.flip, t, T0(4) + 0.5, T0(5));
    if (t >= T0(5) && t < T0(6)) { lbl.chim.position.copy(W(2.1, 6.5, 0.6)).add(V3(3.2, 0, 2)); lbl.door.position.copy(W(-1.8, -1.6, 3.6)).add(V3(-2.6, 1.6, 1.5)); lbl.gut.position.copy(W(-4.85, 2.75, 0)).add(V3(1.6, 1.4, 4)); }
    show(lbl.chim, t, T0(5) + 0.3, T0(6)); show(lbl.door, t, T0(5) + 1.5, T0(6)); show(lbl.gut, t, T0(5) + 3.0, T0(6));
    show(lbl.wob, t, T0(6) + 0.6, T0(7)); show(lbl.base, t, T0(7) + 0.9, T0(8)); show(lbl.lean, t, T0(7) + 2.4, T0(8));
    show(lbl.y2008, t, T0(10) + 0.4, T0(11)); show(lbl.pol, t, T0(10) + 1.6, T0(11));
    archs.forEach((p, n) => { p.visible = t >= T0(10) + 1.6 && t < T0(11); if (p.visible) { pop(p, t, T0(10) + 1.6 + n * 0.2); p.rotation.y = Math.sin(t * 4 + n) * 0.3; } });
    ghost.visible = t >= T0(10) + 3.6 && t < T0(11); if (ghost.visible) pop(ghost, t, T0(10) + 3.6); show(lbl.y2007, t, T0(10) + 3.9, T0(11));
    // extra houses
    extra.forEach(h => { h.visible = t >= T0(3) + 0.8 + h.userData.d; if (h.visible) pop(h, t, T0(3) + 0.8 + h.userData.d, 0.35); });
    // tourists queue (S14 onward)
    tourists.forEach((p, n) => { const t0 = T0(14) + 0.3 + n * 0.12; p.visible = t >= t0 && t < T0(16); if (p.visible) { pop(p, t, t0, 0.3); const z = 5.2 + n * 1.25 - Math.min(1.25, (t - t0) * 0.25); const x = 1.0 + Math.sin(n * 1.7) * 0.4; p.position.set(x, Math.abs(Math.sin(t * 6 + n)) * 0.08, z); p.rotation.y = Math.PI; } });
    show(lbl.finale, t, T0(14) + 1.6, T0(15));
    // interior: furniture flies to ceiling
    FURN.forEach((f, n) => { const { x, z, hc } = f.userData; const k = t < T0(9) ? 0 : prog(t, T0(9) + 0.4 + n * 0.55, 0.9, ease.inOut); f.position.set(x, lerp(hc, RH - hc, k) + Math.sin(k * Math.PI) * 0.6, z); f.rotation.set(0, 0, Math.PI * k); });
    { const k = t < T0(9) ? 0 : prog(t, T0(9) + 2.6, 0.9, ease.inOut); lamp.position.y = lerp(RH, 0, k); lamp.rotation.z = Math.PI * k; }
    show(ceilLbl, t, T0(9) + 1.4, T0(10));
    // Gus
    gus.visible = false; nextB.visible = false; qB.visible = false; bump.visible = false; click.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.set(6.6, 1.45, 15); gus.rotation.set(0, 0.5 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(11) && t < T0(14)) {
      gus.visible = true; const u = t - T0(11);
      if (t < T0(12) + 1.6) { const k = clamp(u / (T0(12) + 1.6 - T0(11)), 0, 1); gus.position.set(IC.x + lerp(3.5, 0.4, k), Math.abs(Math.sin(t * 9)) * 0.1, IC.z + lerp(6.5, 3.6, k)); gus.rotation.set(0, -2.4 + k * 1.2, 0); gus.userData.flap(t, false); }
      else if (t < T0(13)) { const v = t - (T0(12) + 1.6); const jy = v < 0.6 ? Math.sin(v / 0.6 * Math.PI / 2) * 4.3 : Math.max(0, 4.3 - 14 * (v - 0.6) * (v - 0.6) * 2); gus.position.set(IC.x + 0.4, jy, IC.z + 3.4); gus.rotation.set(0, -0.4, v > 0.6 && jy > 0 ? (v - 0.6) * 6 : 0); gus.userData.flap(t, v < 0.7); bump.visible = v > 0.5 && v < 1.6; if (bump.visible) pop(bump, t, T0(12) + 2.1); qB.visible = v > 1.6; }
      else { gus.position.set(IC.x + 0.4, 0, IC.z + 3.4); gus.rotation.set(0, 0.2, 0); gus.userData.flap(t, false); click.visible = t > T0(13) + 0.6 && t < T0(13) + 1.4; if (click.visible) pop(click, t, T0(13) + 0.6); }
    }
    else if (t >= T0(16) - 0.3) { gus.visible = true; const top = W(0, -3, 0); const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(top).add(V3(lerp(6, 0, k), lerp(5, 0.02, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(16) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const R = (x, y, z) => [IC.x + x, IC.y + y, IC.z + z];
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [6.6, 1.2, 15], radius: 4, radius2: 17, height: 1.2, height2: 5, a0: -2.3, a1: 0.5, lookY: 0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 24, radius2: 17, height: 5, height2: 8, a0: 1.4, a1: -0.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [0, 5, 20], look: [0, 4, 0] }, to: { pos: [0, 4.6, 13], look: [0, 4, 0] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [12, 5, 22], look: [0, 3, 0] }, to: { pos: [26, 30, 46], look: [0, 0, -22] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 27, radius2: 21, height: 5, height2: 8, a0: 1.0, a1: -0.7, lookY: 6 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [-16, 4, 17], look: [0, 6, 0] }, to: { pos: [14, 9, 16], look: [0, 6, 0] }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 21, radius2: 15, height: 2, height2: 3, a0: -1.0, a1: 0.7, lookY: 5 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 25, radius2: 19, height: 4, height2: 9, a0: 0.8, a1: -1.0, lookY: 6 }, push: 0 })
    .add({ t0: T0(8), from: { pos: R(-5, 3.5, 13), look: R(0, 3.2, 0) }, to: { pos: R(3, 3.2, 10), look: R(0, 3.2, 0) }, push: 0 })
    .add({ t0: T0(9), from: { pos: R(5.5, 1.8, 12), look: R(0, 4.2, -1) }, to: { pos: R(-4.5, 1.4, 9.5), look: R(0, 5, -1) }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [-6, 0, 0], radius: 31, radius2: 25, height: 6, height2: 9, a0: 0.6, a1: -0.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(11), from: { pos: R(1, 2.2, 11), look: R(2.5, 0.6, 5.5) }, to: { pos: R(2.5, 1.3, 9), look: R(2.5, 0.6, 5.5) }, push: 0 })
    .add({ t0: T0(12), from: { pos: R(6, 1.4, 10.5), look: R(0.4, 2.8, 2) }, to: { pos: R(-4.5, 2.0, 9.5), look: R(0.4, 3.6, 2) }, push: 0 })
    .add({ t0: T0(13), from: { pos: R(0.5, 2.6, 11.5), look: R(0.4, 2.4, 0) }, to: { pos: R(0.5, 2.6, 9.5), look: R(0.4, 2.4, 0) }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 2], radius: 30, radius2: 21, height: 4, height2: 8, a0: 1.1, a1: -0.5, lookY: 5 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 36, radius2: 30, height: 7, height2: 10, a0: -0.5, a1: 0.3, lookY: 6 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 11.5, 0], radius: 9, radius2: 5.5, height: 2.5, height2: 1.6, a0: 0.0, a1: 3.0, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(13) && t < T0(14)) { const k = prog(t, T0(13) + 1.0, 1.3, ease.inOut); camera.rotateZ(Math.PI * k); }
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 2.0, T0(6) + 0.6, T0(7) + 1.2, T0(9) + 1.0, at(/^2008/), T0(11), T0(12) + 2.1, T0(13) + 0.6, T0(14) + 1.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.5, T0(3) + 0.8, T0(3) + 1.4, T0(3) + 2.0, T0(4) + 0.5, T0(5) + 0.3, T0(5) + 1.5, T0(5) + 3.0, T0(6) + 0.6, T0(7) + 0.9, T0(7) + 2.4, T0(9) + 0.4, T0(9) + 0.95, T0(9) + 1.5, T0(9) + 2.05, T0(9) + 2.6, T0(10) + 0.4, T0(10) + 1.6, T0(10) + 3.6, T0(14) + 1.6, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.0, type: 'thud' }, { t: T0(7) + 1.2, type: 'thud' }, { t: T0(12) + 2.1, type: 'thud' }, { t: T0(13) + 0.6, type: 'ding' }, { t: T0(10) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

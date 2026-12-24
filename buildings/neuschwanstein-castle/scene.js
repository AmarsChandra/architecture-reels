// Neuschwanstein Castle, Bavaria — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1869; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const Y0 = 8;

  // ---------------- landscape ----------------
  kit.plane(scene, [3000, 3000], 0x5f9a4a, [0, -0.03, 0]);
  const rockM = kit.mat(0x8a8a80), rockM2 = kit.mat(0x7a7a72);
  kit.box(scene, [36, Y0, 52], 0x8a8a80, [0, 0, 0]);
  for (let n = 0; n < 40; n++) { const a = n / 40 * 6.283; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(3.5 + rnd() * 2, 0), n % 2 ? rockM : rockM2); m.position.set(Math.cos(a) * 20, 1.5 + rnd() * 2.5, Math.sin(a) * 28); m.rotation.set(rnd() * 3, rnd() * 3, 0); m.castShadow = true; scene.add(m); }
  kit.plane(scene, [34, 50], 0x6fa456, [0, Y0 + 0.01, 0]);
  // approach ramp
  const ramp = kit.box(scene, [4, 0.4, 40], 0xc8b898, [0, 0, 0], { center: true }); ramp.position.set(0, Y0 / 2, 44); ramp.rotation.x = Math.atan2(Y0, 40);
  // mountains
  for (let n = 0; n < 12; n++) { const a = -1.6 + n * 0.29, r = 230 + (n % 3) * 30; const g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); scene.add(g); const h = 70 + rnd() * 60; const m = new THREE.Mesh(new THREE.ConeGeometry(55 + rnd() * 25, h, 7), kit.mat(0x6a7a72)); m.position.y = h / 2 - 5; g.add(m); const s = new THREE.Mesh(new THREE.ConeGeometry(17, h * 0.3, 7), kit.mat(0xf4f6f8)); s.position.y = h - 5 - h * 0.15 + 0.5; g.add(s); }
  // forest
  { const tg = new THREE.ConeGeometry(1.6, 6, 6), tm = [kit.mat(0x2f6a3a), kit.mat(0x3a7a42), kit.mat(0x2a5a32)], trk = new THREE.CylinderGeometry(0.25, 0.3, 1.5, 5), trm = kit.mat(0x6a4a2a);
    for (let n = 0; n < 650; n++) { const a = rnd() * 6.283, r = 34 + rnd() * 120; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 6 && z > 20 && z < 90) continue; const s = 0.7 + rnd() * 0.8; const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 4 * s, z); m.scale.setScalar(s); scene.add(m); const tk = new THREE.Mesh(trk, trm); tk.position.set(x, 0.75, z); scene.add(tk); } }
  // lake (far)
  const LAKE = V3(-150, 0, 120);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(48, 40), new THREE.MeshStandardMaterial({ color: 0x3a7aa8, roughness: 0.25 })); lake.rotation.x = -Math.PI / 2; lake.position.set(LAKE.x, 0.02, LAKE.z); scene.add(lake);
  const ripG = new THREE.RingGeometry(0.6, 0.9, 16), ripM = new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.55 });
  const rips = []; for (let n = 0; n < 200; n++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 45; const m = new THREE.Mesh(ripG, ripM); m.rotation.x = -Math.PI / 2; m.position.set(LAKE.x + Math.cos(a) * r, 0.04, LAKE.z + Math.sin(a) * r); m.userData.p = rnd(); scene.add(m); rips.push(m); }
  const boat = new THREE.Group(); boat.position.set(LAKE.x + 6, 0.2, LAKE.z - 4); scene.add(boat); kit.box(boat, [4, 0.8, 1.6], 0x8a5a3a, [0, 0, 0]);
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 52 + (n % 3) * 7, -110 + (n % 4) * 60); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 16; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0x333333, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 34 + (n % 4) * 9, h: 36 + (n % 5) * 3, s: 0.22 + (n % 3) * 0.06 }; scene.add(b); birds.push(b); }
  const ROCK = V3(9, Y0, 21); const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), rockM); rk.position.copy(ROCK).add(V3(0, 0.6, 0)); scene.add(rk); on(t => { rk.visible = t < T0(1) + 0.3; });
  const GROCK = ROCK.clone().add(V3(0, 1.85, 0));

  // ---------------- plain fortress (S1-S5) ----------------
  const fort = new THREE.Group(); fort.position.set(0, Y0, 0); scene.add(fort); fort.visible = false;
  { kit.box(fort, [16, 6, 30], 0x9a9a92, [0, 0, 0]); for (let j = 0; j < 14; j++) for (const xs of [-1, 1]) kit.box(fort, [0.9, 0.9, 0.9], 0x9a9a92, [xs * 7.6, 6, -14 + j * 2.15]); for (const [x, z] of [[-8, -15], [8, -15], [-8, 15], [8, 15]]) { kit.box(fort, [4, 9, 4], 0x8a8a84, [x, 0, z]); } kit.box(fort, [3, 3.6, 0.2], 0x4a3a2a, [0, 0, 15.05]); }

  // ---------------- fairy-tale castle ----------------
  const whiteMats = [];
  const W = (c = 0xf4f2ea) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, transparent: true, opacity: 1 }); whiteMats.push(m); return m; };
  const roofM = W(0x4f6478), wallM = W(), brickM = W(0xb85a40), winM = W(0x2a3242);
  const castle = new THREE.Group(); castle.position.set(0, Y0, 0); scene.add(castle);
  const parts = [];
  const part = (g, t) => { castle.add(g); g.visible = false; g.userData.t = t; parts.push(g); return g; };
  const bx = (p, s, c, pos) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), c); m.position.set(pos[0], pos[1] + s[1] / 2, pos[2]); m.castShadow = true; p.add(m); return m; };
  const prism = (p, w, h, len, y, mat, x = 0, z = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), mat); m.rotation.x = -Math.PI / 2; m.scale.set(w / 1.732, len, h / 1.5); m.position.set(x, y + h / 3, z); m.castShadow = true; p.add(m); return m; };
  // palas
  const palas = part(new THREE.Group(), 0);
  bx(palas, [8, 15, 22], wallM, [0, 0, -4]); prism(palas, 9.4, 7, 23, 15, roofM, 0, -4);
  for (const xs of [-1, 1]) for (let r = 0; r < 4; r++) for (let j = 0; j < 7; j++) bx(palas, [0.12, 1.5, 0.8], winM, [xs * 4.02, 2.5 + r * 3.1, -13 + j * 3]);
  for (let j = 0; j < 3; j++) bx(palas, [0.9, 1.6, 0.12], winM, [-2.5 + j * 2.5, 9 + (j % 2) * 3, 7.02]);
  // towers
  const towerDefs = [[4.6, -15.6, 1.3, 23], [-4.6, -15.6, 1.1, 20], [4.8, 7.4, 1.2, 21], [-5.4, 7.0, 1.7, 29], [-4.6, -4, 0.9, 19]];
  towerDefs.forEach(([x, z, r, h], k) => { const g = part(new THREE.Group(), 0.25 + k * 0.18); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 14), wallM); c.position.set(x, h / 2, z); c.castShadow = true; g.add(c); const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, r * 4.2, 14), roofM); cone.position.set(x, h + r * 2.1, z); cone.castShadow = true; g.add(cone); const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 4), kit.mat(0xd8b040)); tip.position.set(x, h + r * 4.2 + 0.7, z); g.add(tip); for (let j = 0; j < 3; j++) bx(g, [0.5, 1.2, 0.12], winM, [x, h - 4 - j * 4, z + r + 0.02]); });
  // square tower
  { const g = part(new THREE.Group(), 1.2); bx(g, [3.4, 25, 3.4], wallM, [6.5, 0, 12.5]); const p = new THREE.Mesh(new THREE.ConeGeometry(2.9, 5, 4), roofM); p.position.set(6.5, 27.5, 12.5); p.rotation.y = Math.PI / 4; g.add(p); for (let j = 0; j < 4; j++) bx(g, [0.7, 1.3, 0.12], winM, [6.5, 6 + j * 4.5, 14.22]); }
  // connecting wings
  { const g = part(new THREE.Group(), 1.0); bx(g, [6, 9, 10], wallM, [0, 0, 12]); prism(g, 7, 4, 10.5, 9, roofM, 0, 12); for (let j = 0; j < 3; j++) bx(g, [0.12, 1.4, 0.8], winM, [3.02, 4, 8.5 + j * 3]); }
  // red-brick gatehouse
  const gate = part(new THREE.Group(), 1.5);
  bx(gate, [14, 9, 6], brickM, [0, 0, 20]); for (let j = 0; j < 9; j++) bx(gate, [0.9, 1, 0.9], brickM, [-6.4 + j * 1.6, 9, 22.6]);
  bx(gate, [2.6, 4.2, 0.12], winM, [0, 0, 23.02]); for (let j = 0; j < 4; j++) bx(gate, [0.8, 1.3, 0.12], wallM, [-5 + j * (j < 2 ? 2 : 2) + (j >= 2 ? 6 : 0), 5, 23.02]);
  for (const xs of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 12, 12), wallM); c.position.set(xs * 7, 6, 22.6); c.castShadow = true; gate.add(c); const cn = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4, 12), roofM); cn.position.set(xs * 7, 14, 22.6); gate.add(cn); }
  // steel frame (S6)
  const steel = new THREE.Group(); castle.add(steel); steel.visible = false;
  { const sc = 0xff6a3a; for (const xs of [-3.2, 3.2]) for (let j = 0; j <= 6; j++) kit.rod(steel, [xs, 0, -14 + j * 3.3], [xs, 15, -14 + j * 3.3], 0.16, sc); for (let y = 3; y <= 15; y += 4) { for (const xs of [-3.2, 3.2]) kit.rod(steel, [xs, y, -14], [xs, y, 6], 0.14, sc); for (let j = 0; j <= 6; j++) kit.rod(steel, [-3.2, y, -14 + j * 3.3], [3.2, y, -14 + j * 3.3], 0.12, sc); } for (let j = 0; j <= 6; j++) { kit.rod(steel, [-3.2, 15, -14 + j * 3.3], [0, 21.5, -14 + j * 3.3], 0.12, sc); kit.rod(steel, [3.2, 15, -14 + j * 3.3], [0, 21.5, -14 + j * 3.3], 0.12, sc); } }
  // pipes + heat (S8, on castle exterior)
  const pipes = new THREE.Group(); castle.add(pipes); pipes.visible = false;
  { for (const z of [-10, -2, 4]) kit.rod(pipes, [4.25, 0, z], [4.25, 15, z], 0.22, 0x3a8adf); for (let y = 2.5; y < 15; y += 3.1) kit.rod(pipes, [4.25, y, -10], [4.25, y, 4], 0.16, 0x3a8adf); }
  const drops = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), kit.mat(0x7fc8ff)); m.visible = false; m.userData.n = n; castle.add(m); drops.push(m); }
  const heat = []; for (let n = 0; n < 14; n++) heat.push(L('〰', [0, 0, 0], 1.4, { color: '#ff8a3a' }));
  const toilet = new THREE.Group(); toilet.position.set(8.5, Y0, -2); toilet.rotation.y = Math.PI / 2; toilet.scale.setScalar(1.8); scene.add(toilet); toilet.visible = false;
  { const tm = kit.mat(0xffffff); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.7, 1.4, 14), tm); bowl.position.y = 0.7; toilet.add(bowl); const seat = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.15, 6, 16), kit.mat(0x8a5a3a)); seat.rotation.x = Math.PI / 2; seat.position.y = 1.45; toilet.add(seat); kit.box(toilet, [1.8, 1.6, 0.6], 0xffffff, [0, 1.4, -1.0]); kit.rod(toilet, [0.6, 3.0, -1.0], [0.6, 5.5, -1.0], 0.06, 0x888888); kit.box(toilet, [0.6, 0.2, 0.2], 0x888888, [0.6, 5.4, -0.9]); const sw = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 14, 4.5), kit.mat(0x7fc8ff)); sw.rotation.x = -Math.PI / 2; sw.position.y = 1.35; toilet.add(sw); toilet.userData.sw = sw; }

  // ---------------- throne hall interior ----------------
  const IC = V3(600, 0, 0);
  { const g = new THREE.Group(); g.position.copy(IC); scene.add(g); const gold = new THREE.MeshStandardMaterial({ color: 0xe0b040, metalness: 0.5, roughness: 0.35, emissive: 0x5a3a00, emissiveIntensity: 0.35, side: THREE.BackSide });
    const room = new THREE.Mesh(new THREE.BoxGeometry(24, 18, 32), gold); room.position.y = 9; g.add(room);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(23.8, 31.8), kit.mat(0x8a5a4a)); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.02; g.add(fl);
    for (let n = 0; n < 60; n++) { const t = new THREE.Mesh(new THREE.CircleGeometry(0.6 + (n % 3) * 0.3, 8), kit.mat([0xd8b070, 0x3a6a8a, 0x9a3a3a][n % 3])); t.rotation.x = -Math.PI / 2; t.position.set(-10 + (n % 8) * 2.9, 0.03, -14 + Math.floor(n / 8) * 3.8); g.add(t); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(23.8, 31.8), new THREE.MeshBasicMaterial({ color: 0x1f3a7a })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 17.9; g.add(ceil);
    for (let n = 0; n < 90; n++) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.15 + rnd() * 0.15, 5), new THREE.MeshBasicMaterial({ color: 0xffe880 })); s.rotation.x = Math.PI / 2; s.position.set((rnd() - 0.5) * 22, 17.85, (rnd() - 0.5) * 30); g.add(s); }
    for (const xs of [-1, 1]) for (let j = 0; j < 5; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 9, 10), kit.mat(j % 2 ? 0x2f5a9a : 0xa83a3a)); c.position.set(xs * 9.5, 4.5, -12 + j * 6); g.add(c); const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 7, 10), kit.mat(0x2f5a9a)); c2.position.set(xs * 9.5, 12.5, -12 + j * 6); g.add(c2); kit.box(g, [1.4, 0.5, 1.4], 0xe0c060, [xs * 9.5, 9, -12 + j * 6]); }
    for (let k = 0; k < 6; k++) kit.box(g, [10 - k * 1.2, 0.45, 5 - k * 0.6], 0xf0ead8, [0, k * 0.45, -13 + k * 0.3]);
    const ap = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 14, 20, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf0c050, emissive: 0x8a5a00, emissiveIntensity: 0.4, side: THREE.DoubleSide })); ap.position.set(0, 7, -10.2); g.add(ap);
    const ch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.25, 8, 28), new THREE.MeshStandardMaterial({ color: 0xf2c84a, metalness: 0.7, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.5 })); ch.rotation.x = Math.PI / 2; ch.position.set(0, 11, 0); g.add(ch); kit.rod(g, [0, 11, 0], [0, 17.9, 0], 0.08, 0xd8b040);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 5), new THREE.MeshBasicMaterial({ color: 0xffe0a0 })); c.position.set(Math.cos(a) * 3.4, 11.5, Math.sin(a) * 3.4); g.add(c); } }
  const PLINTH = IC.clone().add(V3(0, 2.7, -11.2));

  // ---------------- story props ----------------
  const king = new THREE.Group(); scene.add(king); king.visible = false;
  { const p = kit.person(king, [0, 0, 0], 1.25); const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.45, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2c84a, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide })); cr.position.y = 2.75; king.add(cr); const cape = kit.box(king, [1.2, 1.9, 0.12], 0x3a3aa8, [0, 0.4, -0.35]); }
  const notes = []; for (let n = 0; n < 12; n++) notes.push(L(n % 2 ? '♪' : '♫', [0, 0, 0], 1.3, { color: '#ffffff' }));
  const setG = new THREE.Group(); setG.position.set(0, Y0, 22); scene.add(setG); setG.visible = false;
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const c = cv.getContext('2d'); c.fillStyle = '#8ac0e8'; c.fillRect(0, 0, 512, 384); c.fillStyle = '#5a8a4a'; c.fillRect(0, 300, 512, 84); c.fillStyle = '#f4f2ea'; c.strokeStyle = '#333'; c.lineWidth = 4;
    const T = (x, w, h) => { c.fillRect(x, 300 - h, w, h); c.strokeRect(x, 300 - h, w, h); c.fillStyle = '#4f6478'; c.beginPath(); c.moveTo(x - 8, 300 - h); c.lineTo(x + w / 2, 300 - h - w * 1.6); c.lineTo(x + w + 8, 300 - h); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f4f2ea'; };
    T(130, 230, 120); T(90, 40, 200); T(380, 50, 230); T(250, 36, 170); T(170, 30, 150);
    c.fillStyle = '#b85a40'; c.fillRect(180, 240, 140, 60); c.strokeRect(180, 240, 140, 60);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(20, 15), new THREE.MeshBasicMaterial({ map: tex })); fr.position.set(0, 7.5, 0.1); setG.add(fr); kit.box(setG, [21, 0.8, 0.5], 0x6a4a2a, [0, 15, 0]);
    for (const xs of [-1, 1]) { const cu = new THREE.Mesh(new THREE.BoxGeometry(3.5, 16, 0.6), kit.mat(0xa82a2a)); cu.position.set(xs * 11.5, 8, 0.4); setG.add(cu); setG.userData['cu' + xs] = cu; }
    kit.box(setG, [26, 0.6, 4], 0x6a4a2a, [0, -0.6, 1.5]); }
  const coins = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 14), new THREE.MeshStandardMaterial({ color: 0xf2c84a, metalness: 0.6, roughness: 0.3 })); m.visible = false; m.userData = { n, a: rnd() * 6.283, v: 6 + rnd() * 5 }; scene.add(m); coins.push(m); }
  const pages = []; for (let n = 0; n < 14; n++) { const g = new THREE.Group(); kit.box(g, [1.6, 1.8, 0.05], 0xffffff, [0, -0.9, 0], {}); kit.box(g, [1.6, 0.4, 0.06], 0xd83a3a, [0, 0.5, 0], {}); g.visible = false; g.userData.n = n; scene.add(g); pages.push(g); }
  const visitors = []; for (let n = 0; n < 24; n++) { const p = kit.person(scene, [0, 0, 0], 0.85); p.visible = false; p.userData.n = n; visitors.push(p); }
  const sparks = []; for (let n = 0; n < 22; n++) sparks.push(L('✦', [0, 0, 0], 1.0, { color: '#ffffff' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1869: L('1869', [GROCK.x - 0.5, GROCK.y + 4.2, GROCK.z], 2.0), bav: L('BAVARIA', [GROCK.x - 0.5, GROCK.y + 2.7, GROCK.z], 0.9, { color: '#ffd23a' }),
    opera: L('LIKE AN OPERA!', [0, 0, 0], 2.2, { color: '#ffd23a' }), stageL: L('DRAWN BY A STAGE DESIGNER', [0, 0, 0], 1.6, { color: '#ffffff' }),
    towers: L('FAIRY-TALE TOWERS', [0, 0, 0], 2.2, { color: '#ffffff' }), steelL: L('HIDDEN STEEL FRAME', [0, 0, 0], 2.0, { color: '#ff8a5a' }),
    heatL: L('WARM AIR HEATING', [0, 0, 0], 1.8, { color: '#ff9a4a' }), waterL: L('RUNNING WATER', [0, 0, 0], 1.8, { color: '#7fc8ff' }), flushL: L('SELF-FLUSHING!', [0, 0, 0], 1.8, { color: '#ffffff' }),
    noThrone: L('NO THRONE!', [0, 0, 0], 2.4, { color: '#ff7a5a' }), debt: L('HUGE DEBTS', [0, 0, 0], 2.4, { color: '#ff5a4a' }),
    y1886: L('1886', [0, 0, 0], 3.0), myst: L('A MYSTERY', [0, 0, 0], 2.0, { color: '#c8d8ff' }), days: L('ONLY 172 DAYS', [0, 0, 0], 2.4, { color: '#ffd23a' }),
    open: L('OPEN TO VISITORS', [0, 0, 0], 2.2, { color: '#7fff9a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const hmB = B('Hmm…', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.3), qB = B('?', [0, 0, 0], 1.0);
  const title = L('NEUSCHWANSTEIN', [0, 0, 0], 2.8), sub = L('Bavaria, Germany · 1869', [0, 0, 0], 1.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tGrow = T0(5) + 0.2;
  const TOP = V3(-5.4, Y0 + 29 + 1.7 * 4.2 + 0.1, 7.0);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    rips.forEach(m => { const k = (t * 0.55 + m.userData.p) % 1; m.scale.setScalar(0.4 + k * 2.6); });
    boat.rotation.z = Math.sin(t * 1.3) * 0.06; boat.position.x = LAKE.x + 6 + Math.sin(t * 0.3) * 3;
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 11 + n) * 0.6; }); });
    show(lbl.y1869, t, 0.5, T0(1)); show(lbl.bav, t, 1.3, T0(1));
    fort.visible = t >= T0(1) + 0.3 && t < tGrow + 0.6; if (fort.visible) kit.popScale(fort, Math.max(0.01, t < tGrow ? prog(t, T0(1) + 0.3, 0.6, ease.back) : 1 - prog(t, tGrow, 0.6, ease.in)));
    king.visible = t >= T0(3) && t < T0(5); if (king.visible) { pop(king, t, T0(3)); king.position.set(lerp(-6, 2, prog(t, T0(3), D(3))), Y0, 20); king.rotation.y = Math.PI / 2 + Math.sin(t * 2) * 0.4; }
    notes.forEach((n, k) => { const a = T0(3) + 0.5 + k * 0.3; n.visible = t >= a && t < T0(5); if (n.visible) { const u = (t - a) % 3; n.position.copy(king.position).add(V3(Math.sin(k * 2.1 + u) * 3, 3 + u * 2.5, Math.cos(k * 2.1) * 2)); } });
    show(lbl.opera, t, T0(3) + 1.0, T0(4));
    setG.visible = t >= T0(4) + 0.2 && t < tGrow + 0.8; if (setG.visible) { kit.popScale(setG, Math.max(0.01, t < tGrow ? prog(t, T0(4) + 0.2, 0.6, ease.back) : 1 - prog(t, tGrow + 0.2, 0.6, ease.in))); for (const xs of [-1, 1]) setG.userData['cu' + xs].position.x = xs * lerp(2, 11.5, prog(t, T0(4) + 0.7, 0.9, ease.out)); }
    show(lbl.stageL, t, T0(4) + 1.2, T0(5));
    // castle growth
    parts.forEach(g => { const a = tGrow + 0.4 + g.userData.t; g.visible = t >= a; if (g.visible) { const k = prog(t, a, 0.7, ease.back); g.scale.set(1, Math.max(0.01, k), 1); } });
    show(lbl.towers, t, tGrow + 1.2, T0(6));
    const xr = t >= T0(6) + 0.4 && t < T0(8) + 0.2 ? Math.min(prog(t, T0(6) + 0.4, 0.5), 1 - prog(t, T0(8) - 0.3, 0.5)) : 0;
    whiteMats.forEach(m => { m.opacity = 1 - xr * 0.75; m.depthWrite = xr < 0.5; }); steel.visible = xr > 0.02; if (steel.visible) steel.scale.set(1, Math.min(1, prog(t, T0(6) + 0.5, 0.8, ease.out)), 1);
    show(lbl.steelL, t, T0(6) + 1.0, T0(7) + 0.4);
    pipes.visible = t >= T0(8) + 1.0 && t < T0(9); if (pipes.visible) pipes.scale.set(1, Math.min(1, prog(t, T0(8) + 1.0, 0.6, ease.out)), 1);
    drops.forEach(m => { const n = m.userData.n; m.visible = pipes.visible; if (m.visible) { const k = (t * 0.8 + n / 24) % 1; const z = [-10, -2, 4][n % 3]; m.position.set(4.45, k * 15, z); } });
    heat.forEach((h, n) => { h.visible = t >= T0(8) + 0.2 && t < T0(9); if (h.visible) { const k = (t * 0.5 + n / 14) % 1; h.position.set(-6 + (n % 7) * 2, Y0 + 15 + k * 12, -14 + Math.floor(n / 7) * 14); h.material.opacity = 1 - k; } });
    toilet.visible = t >= T0(8) + 2.6 && t < T0(9); if (toilet.visible) { pop(toilet, t, T0(8) + 2.6); toilet.userData.sw.rotation.z = t * 9; }
    show(lbl.heatL, t, T0(8) + 0.3, T0(9)); show(lbl.waterL, t, T0(8) + 1.4, T0(9)); show(lbl.flushL, t, T0(8) + 2.8, T0(9));
    show(lbl.noThrone, t, T0(9) + 2.2, T0(10));
    coins.forEach(m => { const { n, a, v } = m.userData; const a0 = T0(10) + 0.3 + n * 0.08; m.visible = t >= a0 && t < a0 + 2.2; if (m.visible) { const u = t - a0; m.position.set(Math.cos(a) * u * 5, Y0 + 16 + v * u - 6 * u * u, -4 + Math.sin(a) * u * 5); m.rotation.set(u * 6, u * 4, 0); } });
    show(lbl.debt, t, T0(10) + 0.8, T0(11));
    show(lbl.y1886, t, T0(11) + 0.2, T0(12)); show(lbl.myst, t, T0(11) + 2.0, T0(12));
    pages.forEach(g => { const n = g.userData.n; const a = T0(12) + 0.3 + n * 0.16; g.visible = t >= a && t < a + 2; if (g.visible) { const u = t - a; g.position.set(lerp(0, -8 + (n % 5) * 4, u / 2), Y0 + 22 + u * 3 - u * u, 10 + u * 3); g.rotation.set(u * 2, u * 1.5 + n, 0); } });
    show(lbl.days, t, T0(12) + 0.5, T0(13));
    visitors.forEach(p => { const n = p.userData.n; p.visible = t >= T0(13) + 0.3 + n * 0.05; if (p.visible) { const k = ((t - T0(13)) * 0.06 + n / 24) % 1; const z = lerp(66, 24, k); p.position.set((n % 2 ? 0.9 : -0.9), z > 24 ? Y0 * clamp((64 - z) / 40, 0, 1) + 0.2 : Y0, z); p.rotation.y = Math.PI; } });
    show(lbl.open, t, T0(13) + 1.4, T0(14));
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.4 && t < T0(15); if (s.visible) { const a = n * 0.3 + t * 0.4, r = 18 + (n % 3) * 5; s.position.set(Math.cos(a) * r, Y0 + 6 + (n % 6) * 4 + Math.sin(t * 3 + n) * 0.5, Math.sin(a) * r); } });
    // Gus
    gus.visible = false; hmB.visible = false; nextB.visible = false; qB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GROCK); gus.rotation.set(0, -2.4 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(9) && t < T0(10)) { gus.visible = true; gus.position.copy(PLINTH); gus.rotation.set(0, Math.sin(t * 2) * 0.6, 0); gus.userData.flap(t, false); qB.position.copy(PLINTH).add(V3(0.4, 1.8, 0)); show(qB, t, T0(9) + 1.4, T0(10)); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(TOP).add(V3(lerp(5, 0, k), lerp(4, 0, k), lerp(5, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GROCK.x, GROCK.y + 0.4, GROCK.z], radius: 5, radius2: 16, height: 0.8, height2: 4, a0: 0.4, a1: 2.9, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, Y0 + 3, 0], radius: 52, radius2: 40, height: 14, height2: 16, a0: 0.9, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, Y0 + 3, 0], radius: 36, radius2: 30, height: 2, height2: 3, a0: -0.5, a1: 0.5, lookY: 1 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [-1, Y0 + 3.5, 19], radius: 13, radius2: 10, height: 0.5, height2: 2, a0: 0.9, a1: -0.3, lookY: 1 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, Y0 + 7, 22], radius: 36, radius2: 30, height: 1, height2: 2, a0: -0.5, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, Y0 + 12, 0], radius: 70, radius2: 52, height: 4, height2: 12, a0: 1.3, a1: -0.5, lookY: 2 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, Y0 + 9, -3], radius: 44, radius2: 34, height: 6, height2: 10, a0: -1.6, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, Y0 + 10, 0], radius: 80, radius2: 66, height: 22, height2: 16, a0: 0.4, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [4, Y0 + 9, -3], radius: 36, radius2: 26, height: 3, height2: 6, a0: 0.6, a1: 1.9, lookY: 1 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [IC.x, 4.5, IC.z - 9], radius: 17, radius2: 11, height: 6, height2: 1, a0: -0.6, a1: 0.5, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, Y0 + 14, 0], radius: 56, radius2: 44, height: 4, height2: 8, a0: -1.0, a1: 0.3, lookY: 3 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [LAKE.x, 4, LAKE.z], radius: 66, radius2: 54, height: 14, height2: 10, a0: 0.6, a1: -0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, Y0 + 14, 4], radius: 50, radius2: 40, height: 6, height2: 10, a0: 1.2, a1: 0.0, lookY: 3 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, Y0 + 2, 40], radius: 34, radius2: 26, height: 10, height2: 7, a0: -0.9, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, Y0 + 10, 0], radius: 74, radius2: 58, height: 6, height2: 14, a0: -1.2, a1: 0.9, lookY: 5 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, Y0 + 12, 0], radius: 88, radius2: 74, height: 8, height2: 10, a0: 0.7, a1: -0.2, lookY: 10 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [TOP.x, TOP.y, TOP.z], radius: 7, radius2: 4.5, height: 1.6, height2: 1.0, a0: -0.2, a1: 2.6, lookY: 0.4 }, push: 0 });
  const PIN = [[lbl.opera, 12.5], [lbl.stageL, 12.5], [lbl.towers, 12.5], [lbl.steelL, 12.5], [lbl.heatL, 12.8], [lbl.waterL, 10.2], [lbl.flushL, 7.6], [lbl.noThrone, 12.5], [lbl.debt, 12.5], [lbl.y1886, 12.5], [lbl.myst, 9.0], [lbl.days, 12.5], [lbl.open, 12.5]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 1.0, tGrow + 1.2, T0(6) + 1.0, T0(8) + 2.8, T0(9) + 2.2, T0(10) + 0.8, T0(12) + 0.5].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(3) + 1.0, T0(4) + 0.2, T0(4) + 1.2, tGrow + 0.4, tGrow + 0.8, tGrow + 1.2, tGrow + 1.9, T0(6) + 1.0, T0(8) + 0.3, T0(8) + 1.4, T0(8) + 2.8, T0(9) + 2.2, T0(11) + 0.2, T0(12) + 0.5, T0(13) + 1.4, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(10) + 0.8, type: 'thud' }, { t: T0(11) + 2.0, type: 'thud' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

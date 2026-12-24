// St Paul's Cathedral, London — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1666; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const RH = 14;

  // ---------------- city + river ----------------
  kit.plane(scene, [3000, 3000], 0x8a9a7a, [0, -0.03, 0]);
  kit.plane(scene, [90, 56], 0xcfc8b8, [0, 0.0, 0]);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(3000, 40), new THREE.MeshStandardMaterial({ color: 0x4a7a8a, roughness: 0.3 })); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.01, 120); scene.add(river);
  const ripG = new THREE.RingGeometry(0.6, 0.9, 16), ripM = new THREE.MeshBasicMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.5 });
  const rips = []; for (let n = 0; n < 160; n++) { const m = new THREE.Mesh(ripG, ripM); m.rotation.x = -Math.PI / 2; m.position.set((rnd() - 0.5) * 300, 0.03, 102 + rnd() * 36); m.userData.p = rnd(); scene.add(m); rips.push(m); }
  const blds = []; { const wc = [0xb8a890, 0xa89880, 0xc8b8a0, 0x9a8a78, 0xd0c4b0], rc = [0x5a5a62, 0x6a5a52, 0x4a4a52];
    for (let n = 0; n < 220; n++) { const x = (rnd() - 0.5) * 300, z = (rnd() - 0.5) * 300 - 20; if (Math.abs(x) < 50 && Math.abs(z) < 34) continue; if (z > 96 && z < 144) continue; if (Math.hypot(x - 18, z - 44) < 16) continue; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.round(rnd() * 2) * Math.PI / 2; const w = 6 + rnd() * 8, h = 6 + rnd() * 10, d = 6 + rnd() * 6; kit.box(g, [w, h, d], wc[n % 5], [0, 0, 0]); const rf = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), kit.mat(rc[n % 3])); rf.rotation.z = Math.PI / 2; rf.rotation.y = Math.PI / 2; rf.scale.set(2.5, w, d / 1.7); rf.position.y = h + 1.2; g.add(rf); for (let r = 0; r < Math.floor(h / 3); r++) kit.box(g, [w * 0.8, 0.9, 0.1], 0x3a3a44, [0, 1.5 + r * 3, d / 2 + 0.02]); g.userData.n = n; scene.add(g); blds.push(g); } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.2 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 64 + (n % 3) * 7, -110 + (n % 4) * 60); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 16; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0x333333, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 50 + (n % 4) * 9, h: 50 + (n % 5) * 3, s: 0.2 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  const boats = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); kit.box(g, [6, 1.2, 2.2], [0x8a4a2a, 0x2a4a6a][n % 2], [0, 0, 0]); kit.box(g, [2, 1.4, 1.6], 0xe8e2d4, [-1, 1.2, 0]); g.userData.n = n; scene.add(g); boats.push(g); }
  // chimney for Gus
  const CH = V3(18, 0, 44); { const g = new THREE.Group(); g.position.copy(CH); scene.add(g); kit.box(g, [8, 9, 7], 0xa89880, [0, 0, 0]); kit.box(g, [1.4, 3, 1.4], 0x8a5a4a, [2, 9, 0]); }
  const GCH = V3(CH.x + 2, 12.1, CH.z);

  // ---------------- cathedral body ----------------
  const stone = kit.mat(0xe2dccc), stone2 = kit.mat(0xd4cebe), leadM = new THREE.MeshStandardMaterial({ color: 0x7f8a94, roughness: 0.5, metalness: 0.2 }), goldM = new THREE.MeshStandardMaterial({ color: 0xf2c84a, metalness: 0.7, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.3 });
  const cath = new THREE.Group(); scene.add(cath); cath.visible = false;
  const bx = (p, s, m, pos) => { const o = new THREE.Mesh(new THREE.BoxGeometry(...s), m); o.position.set(pos[0], pos[1] + s[1] / 2, pos[2]); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  bx(cath, [62, RH, 14], stone, [-3, 0, 0]); bx(cath, [14, RH, 44], stone, [0, 0, 0]);
  for (const [w, d, x] of [[62, 15, -3]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), leadM); r.rotation.z = Math.PI / 2; r.rotation.y = 0; r.scale.set(3.6, w, d / 1.7); r.position.set(x, RH + 1.8, 0); r.rotation.order = 'ZYX'; cath.add(r); }
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), leadM); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 2; r.scale.set(3.6, 45, 15 / 1.7); r.position.set(0, RH + 1.8, 0); r.rotation.order = 'XZY'; cath.add(r); }
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, RH, 20, 1, false, 0, Math.PI), stone); apse.position.set(28, RH / 2, 0); cath.add(apse);
  for (const zs of [-1, 1]) for (let j = 0; j < 9; j++) { bx(cath, [1.4, 6, 0.15], kit.mat(0x4a4a54), [-30 + j * 6.5 + (j >= 4 ? 7 : 0), 4, zs * 7.05]); bx(cath, [0.8, RH, 0.5], stone2, [-33 + j * 6.5 + (j >= 4 ? 7 : 0), 0, zs * 7.2]); }
  for (const xs of [-1, 1]) for (let j = 0; j < 4; j++) bx(cath, [1.4, 6, 0.15], kit.mat(0x4a4a54), [-4.5 + j * 3, 4, xs * 22.05]);
  // west front: portico + towers
  { const wf = new THREE.Group(); wf.position.set(-34, 0, 0); cath.add(wf); bx(wf, [3, RH + 2, 18], stone, [0, 0, 0]); for (let j = 0; j < 6; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 9, 12), stone); c.position.set(-2.6, 4.5, -6 + j * 2.4); wf.add(c); } bx(wf, [3, 1, 15], stone2, [-2.6, 9, 0]); const ped = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), stone); ped.rotation.x = Math.PI / 2; ped.rotation.z = Math.PI / 2; ped.scale.set(2.4, 3, 7.5); ped.position.set(-2.6, RH + 3.6, 0); ped.rotation.order = 'XZY'; wf.add(ped);
    for (const zs of [-1, 1]) { bx(wf, [6, 22, 6], stone, [-1, 0, zs * 9]); const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 6, 12), stone); c.position.set(-1, 25, zs * 9); wf.add(c); const cp = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8, 0, 6.283, 0, Math.PI / 2), leadM); cp.position.set(-1, 28, zs * 9); cp.scale.y = 1.4; wf.add(cp); const pin = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), goldM); pin.position.set(-1, 31.6, zs * 9); wf.add(pin); } }
  // spire (S1-S5)
  const spire = new THREE.Group(); scene.add(spire); spire.visible = false;
  { bx(spire, [12, 12, 12], stone, [0, RH, 0]); const sp = new THREE.Mesh(new THREE.ConeGeometry(6.5, 30, 4), leadM); sp.rotation.y = Math.PI / 4; sp.position.y = RH + 12 + 15; sp.castShadow = true; spire.add(sp); for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4, 4), stone); p.position.set(x, RH + 14, z); spire.add(p); } }
  // piers (S5)
  const piers = new THREE.Group(); scene.add(piers); piers.visible = false;
  for (let j = 0; j < 8; j++) { const a = j / 8 * 6.283 + Math.PI / 8; const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8, 2.2), stone2); p.position.set(Math.sin(a) * 7.6, RH + 4, Math.cos(a) * 7.6); p.rotation.y = a; p.castShadow = true; piers.add(p); }
  // dome assembly
  const DY = RH + 1;
  const dome = new THREE.Group(); scene.add(dome); dome.visible = false;
  const drum = new THREE.Group(); dome.add(drum);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 1.0, 32), stone2); c.position.y = DY + 0.5; drum.add(c); const core = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 7, 32), stone); core.position.y = DY + 4.5; drum.add(core); for (let j = 0; j < 32; j++) { const a = j / 32 * 6.283; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 6, 8), stone); col.position.set(Math.sin(a) * 9.1, DY + 4, Math.cos(a) * 9.1); drum.add(col); } const ent = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 1.2, 32), stone2); ent.position.y = DY + 7.6; drum.add(ent); const up = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 3.2, 32), stone); up.position.y = DY + 9.8; drum.add(up); for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; const w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.1), kit.mat(0x4a4a54)); w.position.set(Math.sin(a) * 7.82, DY + 9.8, Math.cos(a) * 7.82); w.rotation.y = a; drum.add(w); } }
  const OY = DY + 11.4;
  const outer = new THREE.Mesh(new THREE.SphereGeometry(8.2, 32, 16, 0, 6.283, 0, Math.PI / 2), leadM); outer.position.y = OY; outer.scale.y = 1.25; outer.castShadow = true; dome.add(outer);
  const ribs = new THREE.Group(); dome.add(ribs); for (let j = 0; j < 24; j++) { const a = j / 24 * 6.283; const r = new THREE.Mesh(new THREE.TorusGeometry(8.25, 0.07, 4, 24, Math.PI / 2), kit.mat(0x6a7480)); r.rotation.y = a; r.position.y = OY; r.scale.set(1, 1.25, 1); ribs.add(r); }
  const LY = OY + 8.2 * 1.25;
  const lantern = new THREE.Group(); dome.add(lantern);
  { const l1 = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2, 3.6, 12), stone); l1.position.y = LY + 1.6; lantern.add(l1); const l2 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8, 0, 6.283, 0, Math.PI / 2), leadM); l2.position.y = LY + 3.4; l2.scale.y = 1.3; lantern.add(l2); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), goldM); ball.position.y = LY + 6.0; lantern.add(ball); const cr = new THREE.Group(); cr.position.y = LY + 7.6; lantern.add(cr); bx(cr, [0.35, 2.4, 0.35], goldM, [0, -0.9, 0]); bx(cr, [1.4, 0.35, 0.35], goldM, [0, 0, 0]); }
  const CROSS = V3(0, LY + 8.75, 0);
  // cutaway shells (S8-S9)
  const cut = new THREE.Group(); scene.add(cut); cut.visible = false;
  const half = (r, sy, m, y) => { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, Math.PI, Math.PI, 0, Math.PI / 2), m); h.position.y = y; h.scale.y = sy; cut.add(h); return h; };
  const outerCut = half(8.2, 1.25, new THREE.MeshStandardMaterial({ color: 0x7f8a94, side: THREE.DoubleSide }), OY);
  const innerCut = half(7.0, 0.8, new THREE.MeshStandardMaterial({ color: 0xfff4d0, side: THREE.DoubleSide, emissive: 0xc8a040, emissiveIntensity: 0.5 }), OY - 0.2);
  const coneCut = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 7.4, 10.2, 32, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc8643a, side: THREE.DoubleSide, emissive: 0x4a1a00, emissiveIntensity: 0.2 })); coneCut.position.y = OY + 5.1; cut.add(coneCut);
  const timber = []; for (let j = 0; j < 9; j++) { const a = Math.PI / 2 + j / 8 * Math.PI; const pts = []; for (let k = 0; k <= 10; k++) { const ph = k / 10 * Math.PI / 2; pts.push(V3(Math.sin(a) * Math.cos(ph) * 8.0, OY + Math.sin(ph) * 8.0 * 1.25, Math.cos(a) * Math.cos(ph) * 8.0)); } for (let k = 0; k < 10; k++) { kit.rod(cut, [pts[k].x, pts[k].y, pts[k].z], [pts[k + 1].x, pts[k + 1].y, pts[k + 1].z], 0.12, 0x9a6a3a); } }
  // ---------------- interior chimney view (S6) ----------------
  const IC = V3(600, 0, 0);
  { const g = new THREE.Group(); g.position.copy(IC); scene.add(g); const tube = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 60, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8d0c0, side: THREE.BackSide })); tube.position.y = 30; g.add(tube); const cap = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 12, 0, 6.283, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc8c0b0, side: THREE.BackSide })); cap.position.y = 60; cap.scale.y = 1.8; g.add(cap); for (let k = 0; k < 12; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(5.95, 0.15, 4, 24), kit.mat(0xb8ae9a)); r.rotation.x = Math.PI / 2; r.position.y = 4 + k * 5; g.add(r); } const fl = new THREE.Mesh(new THREE.CircleGeometry(6, 24), kit.mat(0x6a6a6a)); fl.rotation.x = -Math.PI / 2; g.add(fl); const pp = []; for (let n = 0; n < 5; n++) { const p = kit.person(g, [Math.cos(n) * 3, 0, Math.sin(n) * 3], 0.85); } }

  // ---------------- story props ----------------
  const fires = []; const fM = new THREE.MeshBasicMaterial({ color: 0xff7a1a }), fM2 = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  for (let n = 0; n < 40; n++) { const b = blds[n * 5 % blds.length]; const m = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 6), n % 3 ? fM : fM2); m.userData = { n, b }; m.visible = false; scene.add(m); fires.push(m); }
  const oldFire = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(2, 6, 6), n % 3 ? fM : fM2); m.position.set(-30 + (n % 13) * 5, 1 + Math.floor(n / 13) * 4, (n % 2 ? 4 : -4)); m.userData.n = n; m.visible = false; scene.add(m); oldFire.push(m); }
  const smoke = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6a6a6a, transparent: true, opacity: 0.55, depthWrite: false })); m.visible = false; m.userData = { n, x: (rnd() - 0.5) * 90, z: (rnd() - 0.5) * 70 }; scene.add(m); smoke.push(m); }
  const model = new THREE.Group(); model.position.set(14, 0, 30); scene.add(model); model.visible = false;
  { const wm = kit.mat(0xb08a5a); bx(model, [3, 2.4, 3], kit.mat(0x6a4a2a), [0, 0, 0]); bx(model, [6, 2.2, 2], wm, [0, 2.4, 0]); bx(model, [2, 2.2, 6], wm, [0, 2.4, 0]); const d = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 10, 0, 6.283, 0, Math.PI / 2), wm); d.position.y = 4.6; d.scale.y = 1.2; model.add(d); }
  const xMark = new THREE.Group(); xMark.position.set(14, 4.5, 31.8); scene.add(xMark); xMark.visible = false; for (const s of [-1, 1]) { const b = kit.box(xMark, [7, 0.7, 0.3], 0xe0342a, [0, 0, 0], { center: true }); b.rotation.z = s * 0.78; }
  const scroll = new THREE.Group(); scroll.position.set(-12, 0, 30); scene.add(scroll); scroll.visible = false;
  { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const c = cv.getContext('2d'); c.fillStyle = '#f4e8c8'; c.fillRect(0, 0, 256, 320); c.strokeStyle = '#6a5a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(70, 260); c.lineTo(190, 260); c.lineTo(190, 160); c.lineTo(130, 140); c.lineTo(70, 160); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(130, 140); c.lineTo(130, 40); c.stroke(); c.beginPath(); c.moveTo(112, 140); c.lineTo(130, 40); c.lineTo(148, 140); c.stroke(); for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(30, 285 + k * 0); c.stroke(); } c.fillStyle = '#c8342a'; c.beginPath(); c.arc(200, 280, 26, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 20px sans-serif'; c.fillText('OK', 186, 288);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); p.position.y = 6; scroll.add(p); for (const y of [1, 11]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 8.8, 10), kit.mat(0xd8c8a0)); r.rotation.z = Math.PI / 2; r.position.y = y; scroll.add(r); } }
  const stoneBlk = kit.box(scene, [1.2, 0.8, 1.2], 0xe2dccc, [0, 0, 0], { center: true }); stoneBlk.visible = false;
  const crane = new THREE.Group(); scene.add(crane); crane.visible = false; { kit.rod(crane, [6, LY - 4, 0], [2, LY + 8, 0], 0.18, 0x8a6a3a); kit.rod(crane, [2, LY + 8, 0], [0, LY + 8, 0], 0.12, 0x8a6a3a); }
  const planes = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); kit.box(g, [6, 0.9, 1.0], 0x3a3a3a, [0, 0, 0], { center: true }); kit.box(g, [1.2, 0.2, 9], 0x3a3a3a, [0.5, 0, 0], { center: true }); kit.box(g, [0.8, 1.4, 0.2], 0x3a3a3a, [-2.8, 0.6, 0], { center: true }); g.visible = false; g.userData.n = n; scene.add(g); planes.push(g); }
  const bombs = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.3, 0.9, 4, 8) : new THREE.SphereGeometry(0.4, 8, 6), kit.mat(0x222222)); m.visible = false; m.userData.n = n; scene.add(m); bombs.push(m); }
  const lights = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 2.2, 90, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.userData.n = n; scene.add(m); lights.push(m); }
  const watchers = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 0.8); kit.box(p, [0.7, 0.3, 0.7], 0x4a5a3a, [0, 1.8, 0]); kit.box(p, [0.5, 0.6, 0.5], 0x8a8a8a, [0.5, 0.6, 0]); p.visible = false; p.userData.n = n; watchers.push(p); }
  const fizz = []; for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 6), fM2); m.visible = false; m.userData.n = n; scene.add(m); fizz.push(m); }
  const flash = L('█', [0, 0, 0], 60, { color: '#ffffff' });
  const sparks = []; for (let n = 0; n < 22; n++) sparks.push(L('✦', [0, 0, 0], 1.0, { color: '#ffffff' }));
  const hArrow = new THREE.Group(); scene.add(hArrow); hArrow.visible = false; kit.rod(hArrow, [16, 0, 12], [16, CROSS.y, 12], 0.15, 0xffd23a); for (const y of [0, CROSS.y]) kit.box(hArrow, [2, 0.25, 0.25], 0xffd23a, [16, y, 12], { center: true });

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1666: L('1666', [GCH.x - 0.5, GCH.y + 4.2, GCH.z], 2.0), fireL: L('GREAT FIRE', [GCH.x - 0.5, GCH.y + 2.7, GCH.z], 0.9, { color: '#ff8a3a' }),
    rej: L('REJECTED!', [0, 0, 0], 2.6, { color: '#ff5a4a' }), ok: L('SPIRE: APPROVED', [0, 0, 0], 2.0, { color: '#7fff9a' }), chg: L('+ CHANGES ALLOWED', [0, 0, 0], 1.8, { color: '#ffd23a' }),
    p8: L('8 STRONG PIERS', [0, 0, 0], 2.2, { color: '#ffffff' }), tooTall: L('TOO TALL INSIDE?', [0, 0, 0], 2.2, { color: '#ffd23a' }),
    three: L('3 DOMES IN 1', [0, 0, 0], 2.6, { color: '#ffd23a' }), inner: L('INNER DOME', [0, 0, 0], 1.6, { color: '#ffffff' }), cone: L('BRICK CONE', [0, 0, 0], 1.6, { color: '#ffb07a' }), outerL: L('OUTER DOME', [0, 0, 0], 1.6, { color: '#c8d4e0' }),
    lantern: L('CONE HOLDS LANTERN', [0, 0, 0], 1.8, { color: '#ffb07a' }), timberL: L('TIMBER + LEAD', [0, 0, 0], 1.8, { color: '#c8d4e0' }),
    y1710: L('1710', [0, 0, 0], 3.0), yrs: L('35 YEARS', [0, 0, 0], 2.0, { color: '#ffd23a' }),
    y1940: L('1940', [0, 0, 0], 3.0), blitz: L('THE BLITZ', [0, 0, 0], 2.4, { color: '#ff5a4a' }), watch: L('FIRE WATCHERS', [0, 0, 0], 2.2, { color: '#ffd23a' }), hope: L('A SYMBOL OF HOPE', [0, 0, 0], 2.2, { color: '#ffffff' }),
    h111: L('111 m', [19, CROSS.y * 0.55, 12], 2.4, { color: '#ffd23a' }), tallest: L('TALLEST UNTIL 1963', [0, 0, 0], 1.8, { color: '#ffffff' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const nextB = B('Next?', [0, 0, 0], 1.3), hmB = B('Hmm…', [0, 0, 0], 1.0);
  const title = L("ST PAUL'S CATHEDRAL", [0, 0, 0], 2.5), sub = L('London, England · 1710', [0, 0, 0], 1.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tDome = T0(5) + 0.3, tBomb = T0(11) + 0.4;
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    rips.forEach(m => { const k = (t * 0.55 + m.userData.p) % 1; m.scale.setScalar(0.4 + k * 2.6); });
    boats.forEach(b => { const n = b.userData.n, d = n % 2 ? 1 : -1; b.position.set(((t * 5 * d + n * 80 + 400) % 300) - 150, 0.2, 110 + n * 6); b.rotation.y = d > 0 ? 0 : Math.PI; b.rotation.z = Math.sin(t * 1.5 + n) * 0.04; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r * 0.7); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 11 + n) * 0.6; }); });
    show(lbl.y1666, t, 0.5, T0(1)); show(lbl.fireL, t, 1.3, T0(1));
    oldFire.forEach(m => { const n = m.userData.n; m.visible = t < T0(1) + 0.2; if (m.visible) { const s = 0.6 + 0.6 * Math.abs(Math.sin(t * 8 + n * 1.7)); m.scale.set(s, s * (1 + 0.3 * Math.sin(t * 11 + n)), s); } });
    cath.visible = t >= T0(1) + 0.3; if (cath.visible) cath.scale.set(1, Math.max(0.01, prog(t, T0(1) + 0.3, 0.7, ease.back)), 1);
    spire.visible = t >= T0(1) + 0.8 && t < tDome + 0.8; if (spire.visible) { const k = t < tDome ? prog(t, T0(1) + 0.8, 0.6, ease.back) : 1 - prog(t, tDome, 0.7, ease.in); spire.scale.set(1, Math.max(0.01, k), 1); }
    model.visible = t >= T0(3) + 0.3 && t < T0(4) + 0.3; if (model.visible) pop(model, t, T0(3) + 0.3);
    xMark.visible = t >= T0(3) + 2.0 && t < T0(4) + 0.3; if (xMark.visible) pop(xMark, t, T0(3) + 2.0);
    show(lbl.rej, t, T0(3) + 2.0, T0(4));
    scroll.visible = t >= T0(4) + 0.2 && t < T0(5) + 0.4; if (scroll.visible) { pop(scroll, t, T0(4) + 0.2); scroll.rotation.y = Math.sin(t * 1.5) * 0.15; }
    show(lbl.ok, t, T0(4) + 0.8, T0(5)); show(lbl.chg, t, T0(4) + 2.4, T0(5));
    piers.visible = t >= tDome + 0.3 && t < T0(6); if (piers.visible) piers.children.forEach((p, j) => { const k = prog(t, tDome + 0.3 + j * 0.08, 0.4, ease.back); p.scale.set(1, Math.max(0.01, k), 1); });
    show(lbl.p8, t, tDome + 0.9, T0(6));
    const cutOn = t >= T0(8) + 0.2 && t < T0(10);
    dome.visible = t >= tDome + 1.5; if (dome.visible) { const k = prog(t, tDome + 1.5, 0.9, ease.back); dome.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); }
    outer.visible = ribs.visible = !cutOn; cut.visible = cutOn;
    if (cutOn) { const k = prog(t, T0(8) + 0.2, 0.5, ease.out); innerCut.visible = t >= T0(8) + 0.9; coneCut.visible = t >= T0(8) + 1.9; outerCut.visible = t >= T0(8) + 2.9; [innerCut, coneCut, outerCut].forEach(o => { if (o.visible) o.material.opacity = 1; }); cut.children.forEach(o => { if (o.geometry && o.geometry.type === 'CylinderGeometry' && o !== coneCut) o.visible = t >= T0(9) + 1.4; }); }
    show(lbl.tooTall, t, T0(6) + 0.6, T0(7));
    show(lbl.three, t, T0(8) + 0.3, T0(9)); show(lbl.inner, t, T0(8) + 0.9, T0(9)); show(lbl.cone, t, T0(8) + 1.9, T0(9)); show(lbl.outerL, t, T0(8) + 2.9, T0(9));
    show(lbl.lantern, t, T0(9) + 0.3, T0(10)); show(lbl.timberL, t, T0(9) + 1.6, T0(10));
    goldM.emissiveIntensity = t >= T0(9) && t < T0(10) ? 0.3 + 0.5 * Math.abs(Math.sin(t * 4)) : 0.3 + 0.3 * prog(t, T0(14), 1);
    crane.visible = t >= T0(10) && t < T0(11); stoneBlk.visible = crane.visible && t < T0(10) + 2.4; if (stoneBlk.visible) { const k = prog(t, T0(10) + 0.3, 1.6, ease.inOut); stoneBlk.position.set(lerp(0, 0, k), lerp(LY + 7, LY + 8.6, 0) - k * 0 + (1 - k) * 4 + LY * 0 + 0, 0); stoneBlk.position.y = lerp(LY + 12, CROSS.y + 0.9, k); }
    show(lbl.y1710, t, T0(10) + 0.2, T0(11)); show(lbl.yrs, t, T0(10) + 0.9, T0(11));
    // blitz
    const blitzOn = t >= T0(11) && t < T0(14);
    planes.forEach(g => { const n = g.userData.n; g.visible = t >= T0(11) && t < T0(12) + 1; if (g.visible) { const u = t - T0(11); g.position.set(-120 + u * 30 + (n % 3) * 8, 55 + (n % 2) * 6, -30 + n * 12); } });
    bombs.forEach(m => { const n = m.userData.n; const a = tBomb + n * 0.18; m.visible = t >= a && t < a + 1.4; if (m.visible) { const u = t - a; const b = blds[(n * 13) % blds.length]; m.position.set(lerp(b.position.x - 20, b.position.x, u / 1.4), 55 - 25 * u * u, b.position.z); } });
    fires.forEach(m => { const { n, b } = m.userData; const a = tBomb + 1.2 + (n % 14) * 0.18; m.visible = t >= a && t < T0(14) + 0.3; if (m.visible) { const s = (0.6 + 0.6 * Math.abs(Math.sin(t * 8 + n * 1.7))) * (t > T0(14) - 0.6 ? 1 - prog(t, T0(14) - 0.6, 0.9) : 1); m.position.set(b.position.x + (n % 3 - 1) * 2, 12 + Math.sin(t * 7 + n) * 0.3, b.position.z); m.scale.set(s, s, s); } });
    smoke.forEach(m => { const { n, x, z } = m.userData; const a = tBomb + 1.5 + n * 0.06; m.visible = t >= a && t < T0(14) + 0.4; if (m.visible) { const u = (t - a) % 4; const sx = x < 0 ? x - 10 : x + 10; m.position.set(sx + u * 1.5, 6 + u * 5 + (t >= T0(13) ? 4 : 0), z); m.scale.setScalar((1 + u * 0.8) * (t >= T0(13) ? 1.6 : 1)); m.material.opacity = 0.55 * (1 - u / 4) * (t > T0(14) - 0.3 ? 1 - prog(t, T0(14) - 0.3, 0.6) : 1); } });
    lights.forEach(m => { const n = m.userData.n; m.visible = t >= T0(11) && t < T0(13); if (m.visible) { m.position.set(-60 + n * 40, 40, -60 + (n % 2) * 30); m.rotation.z = Math.sin(t * 0.8 + n * 2) * 0.5; m.rotation.x = Math.cos(t * 0.6 + n) * 0.3; } });
    show(lbl.y1940, t, T0(11) + 0.2, T0(12)); show(lbl.blitz, t, T0(11) + 0.9, T0(12));
    watchers.forEach(p => { const n = p.userData.n; p.visible = t >= T0(12) && t < T0(13); if (p.visible) { pop(p, t, T0(12) + n * 0.08); const k = ((t - T0(12)) * 0.25 + n / 6) % 1; p.position.set(-30 + k * 20, RH + 6.5, (n % 2 ? 1.0 : -1.0)); p.rotation.y = Math.PI / 2; } });
    fizz.forEach(m => { const n = m.userData.n; const a = T0(12) + 0.3 + n * 0.5; m.visible = t >= a && t < a + 1.2; if (m.visible) { const s = (1 - prog(t, a + 0.6, 0.6)) * (0.8 + 0.4 * Math.sin(t * 20 + n)); m.position.set(-28 + n * 3.5, RH + 6.8, (n % 2 ? -1.2 : 1.2)); m.scale.setScalar(Math.max(0.01, s)); } });
    show(lbl.watch, t, T0(12) + 0.6, T0(13));
    flash.visible = t >= T0(13) + 1.0 && t < T0(13) + 1.35; if (flash.visible) flash.material.opacity = 1 - prog(t, T0(13) + 1.0, 0.35);
    show(lbl.hope, t, T0(13) + 1.4, T0(14));
    hArrow.visible = t >= T0(14) + 0.8 && t < T0(15); if (hArrow.visible) hArrow.scale.set(1, Math.max(0.01, prog(t, T0(14) + 0.8, 0.7, ease.out)), 1);
    show(lbl.h111, t, T0(14) + 1.4, T0(15)); show(lbl.tallest, t, T0(14) + 2.4, T0(15));
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.4 && t < T0(15); if (s.visible) { const a = n * 0.3 + t * 0.4, r = 14 + (n % 3) * 4; s.position.set(Math.cos(a) * r, RH + 6 + (n % 6) * 4 + Math.sin(t * 3 + n) * 0.5, Math.sin(a) * r); } });
    // Gus
    gus.visible = false; nextB.visible = false; hmB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GCH); gus.rotation.set(0, Math.PI + 0.4 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(3) && t < T0(4)) { gus.visible = true; gus.position.set(18.5, 0.05, 33); gus.rotation.set(0, -0.5, 0); gus.userData.flap(t, false); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(CROSS).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GCH.x, GCH.y + 0.4, GCH.z], radius: 5, radius2: 18, height: 0.8, height2: 4, a0: 0.4, a1: -1.6, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [-4, 8, 0], radius: 80, radius2: 60, height: 24, height2: 22, a0: 1.23, a1: -0.73, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, RH + 12, 0], radius: 34, radius2: 26, height: 2, height2: 4, a0: -0.62, a1: 0.73, lookY: 2 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [14, 3, 31], radius: 15, radius2: 11, height: 3, height2: 4, a0: 0.8, a1: -0.3, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [-12, 6, 30], radius: 20, radius2: 15, height: 1, height2: 2, a0: -0.75, a1: 0.75, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, RH + 10, 0], radius: 66, radius2: 48, height: 6, height2: 14, a0: 1.73, a1: -0.83, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [IC.x, 2, IC.z], radius: 3.5, radius2: 1.0, height: 0.5, height2: 8, a0: 0, a1: 4.5, lookY: 30 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [-4, RH, 0], radius: 110, radius2: 92, height: 40, height2: 28, a0: 0.73, a1: -0.62, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, OY + 4, 0], radius: 38, radius2: 26, height: 0, height2: 6, a0: -0.6, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, OY + 6, 0], radius: 34, radius2: 22, height: 7, height2: 1, a0: 0.65, a1: -0.65, lookY: 1 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, LY + 4, 0], radius: 24, radius2: 16, height: 2, height2: 3, a0: -1.6, a1: 0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 20, 0], radius: 100, radius2: 80, height: 20, height2: 26, a0: 1.05, a1: -0.45, lookY: 6 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [-20, RH + 6, 0], radius: 17, radius2: 12, height: 5, height2: 3, a0: 0.5, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, RH + 14, 0], radius: 70, radius2: 58, height: -6, height2: -2, a0: -0.45, a1: 0.45, lookY: 4 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, RH + 10, 0], radius: 84, radius2: 64, height: 4, height2: 14, a0: -1.45, a1: 1.25, lookY: 4 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, RH + 14, 0], radius: 110, radius2: 96, height: 6, height2: 8, a0: 0.8, a1: -0.4, lookY: 10 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [CROSS.x, CROSS.y, CROSS.z], radius: 7, radius2: 4.5, height: 1.6, height2: 1.0, a0: -0.2, a1: 2.6, lookY: 0.4 }, push: 0 });
  const PIN = [[lbl.rej, 12.5], [lbl.ok, 12.5], [lbl.chg, 9.6], [lbl.p8, 12.5], [lbl.tooTall, 12.5], [lbl.three, 12.8], [lbl.inner, 10.0], [lbl.cone, 8.0], [lbl.outerL, 6.0], [lbl.lantern, 12.5], [lbl.timberL, 9.8], [lbl.y1710, 12.5], [lbl.yrs, 9.2], [lbl.y1940, 12.5], [lbl.blitz, 9.0], [lbl.watch, 12.5], [lbl.hope, 12.5], [lbl.tallest, 12.5], [flash, 0]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= tBomb + 1.2 && t < tBomb + 4) { const s = 0.4 * (1 - prog(t, tBomb + 1.2, 2.8)); camera.position.x += Math.sin(t * 61) * s; camera.position.y += Math.sin(t * 53) * s * 0.7; }
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 2.0, T0(4) + 0.8, tDome + 0.9, T0(8) + 0.3, T0(10) + 0.2, tBomb + 1.2, T0(13) + 1.0].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(1) + 0.8, T0(3) + 0.3, T0(3) + 2.0, T0(4) + 0.8, T0(4) + 2.4, tDome + 0.9, tDome + 1.5, T0(6) + 0.6, T0(8) + 0.9, T0(8) + 1.9, T0(8) + 2.9, T0(9) + 0.3, T0(9) + 1.6, T0(10) + 0.2, T0(10) + 1.9, T0(11) + 0.2, T0(12) + 0.6, T0(13) + 1.4, T0(14) + 1.4, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tBomb + 1.2, type: 'thud' }, { t: tBomb + 2.0, type: 'thud' }, { t: T0(13) + 1.0, type: 'ding' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

// Temple of Heaven (Hall of Prayer for Good Harvests), Beijing — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  let sd = 1420; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- park ----------------
  kit.plane(scene, [3000, 3000], 0x7fae55, [0, -0.03, 0]);
  kit.plane(scene, [70, 70], 0xd8d0c0, [0, 0.0, 0]);
  kit.plane(scene, [9, 120], 0xd8d0c0, [0, 0.005, 95]);
  const wallM = kit.mat(0xa83a2e), capM = kit.mat(0x2f6ab0);
  for (const [w, d, x, z] of [[72, 1.2, 0, -36], [1.2, 72, -36, 0], [1.2, 72, 36, 0], [31, 1.2, -20.5, 36], [31, 1.2, 20.5, 36]]) { kit.box(scene, [w, 3.2, d], 0xa83a2e, [x, 0, z]); const c = kit.box(scene, [w + 0.8, 0.6, d + 0.8], 0x2f6ab0, [x, 3.2, z]); }
  { const g = new THREE.Group(); g.position.set(0, 0, 36); scene.add(g); for (const xs of [-1, 1]) kit.box(g, [1.2, 6, 1.2], 0xf4f2ea, [xs * 4.4, 0, 0]); kit.box(g, [10.4, 1, 1.4], 0xf4f2ea, [0, 6, 0]); kit.box(g, [11.4, 0.6, 2], 0x2f6ab0, [0, 7, 0]); }
  const cyp = []; { const cg = new THREE.ConeGeometry(1.3, 7, 7), cm = [kit.mat(0x2a5a32), kit.mat(0x2f6a3a), kit.mat(0x34703c)], tg = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 5), tm = kit.mat(0x6a4a2a);
    for (let n = 0; n < 520; n++) { const x = (rnd() - 0.5) * 260, z = (rnd() - 0.5) * 300; if (Math.abs(x) < 40 && Math.abs(z) < 40) continue; if (Math.abs(x) < 8 && z > 30 && z < 160) continue; const g = new THREE.Group(); g.position.set(x, 0, z); const s = 0.8 + rnd() * 0.6; g.scale.setScalar(s); const c = new THREE.Mesh(cg, cm[n % 3]); c.position.y = 4.6; g.add(c); const tk = new THREE.Mesh(tg, tm); tk.position.y = 0.8; g.add(tk); scene.add(g); cyp.push(g); } }
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), tm = [kit.mat(0x6fa84a), kit.mat(0x8ab85a)];
    for (let n = 0; n < 1300; n++) { const x = (rnd() - 0.5) * 200, z = (rnd() - 0.5) * 240; if (Math.abs(x) < 37 && Math.abs(z) < 37) continue; if (Math.abs(x) < 5.5 && z > 30) continue; const m = new THREE.Mesh(tg, tm[n % 2]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m); } }
  for (let n = 0; n < 10; n++) { const a = -1.4 + n * 0.32, r = 280; const m = new THREE.Mesh(new THREE.SphereGeometry(40 + rnd() * 20, 12, 8), kit.mat([0x8a9a88, 0x7a8a7a][n % 2])); m.position.set(Math.sin(a) * r, -12, -Math.cos(a) * r); m.scale.y = 0.55; scene.add(m); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 52 + (n % 3) * 7, -110 + (n % 4) * 60); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 16; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0x333333, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 40 + (n % 4) * 9, h: 38 + (n % 5) * 3, s: 0.22 + (n % 3) * 0.06 }; scene.add(b); birds.push(b); }
  const GC = V3(6.5, 0, 46); { const g = new THREE.Group(); g.position.copy(GC); scene.add(g); const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6, 7), kit.mat(0x2f6a3a)); c.position.y = 4.4; g.add(c); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 5), kit.mat(0x6a4a2a)); tk.position.y = 0.8; g.add(tk); }
  const GTREE = V3(GC.x, 7.45, GC.z);

  // ---------------- terraces ----------------
  const marble = kit.mat(0xf4f2ec);
  const terr = []; [[19, 0], [15.5, 1.6], [12, 3.2]].forEach(([r, y], k) => { const g = new THREE.Group(); scene.add(g); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.6, 40), marble); c.position.y = y + 0.8; c.castShadow = true; c.receiveShadow = true; g.add(c); for (let j = 0; j < 36; j++) { const a = j / 36 * 6.283; const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.3), marble); p.position.set(Math.sin(a) * (r - 0.3), y + 2.05, Math.cos(a) * (r - 0.3)); g.add(p); } const rail = new THREE.Mesh(new THREE.TorusGeometry(r - 0.3, 0.1, 4, 48), marble); rail.rotation.x = Math.PI / 2; rail.position.y = y + 2.3; g.add(rail); for (let s = 0; s < 4; s++) kit.box(g, [4, 0.4 * (s + 1), 0.8], 0xe8e6e0, [0, y, r + 1.6 - s * 0.8]); g.visible = false; terr.push(g); });
  const TY = 4.8;
  // ---------------- square hall (S1-S4) ----------------
  const sq = new THREE.Group(); scene.add(sq); sq.visible = false;
  { kit.box(sq, [20, 1.2, 20], 0xd8d0c0, [0, 0, 0]); kit.box(sq, [14, 6, 14], 0xa83a2e, [0, 1.2, 0]); const r = new THREE.Mesh(new THREE.ConeGeometry(12, 5, 4), kit.mat(0x5a7a5a)); r.rotation.y = Math.PI / 4; r.position.y = 9.7; r.castShadow = true; sq.add(r); kit.box(sq, [2.6, 3.6, 0.1], 0x4a2a1a, [0, 1.2, 7.05]); }
  // ---------------- round hall ----------------
  const redM = new THREE.MeshStandardMaterial({ color: 0xb8362a, roughness: 0.6 }), tealM = new THREE.MeshStandardMaterial({ color: 0x2a8a8a }), goldM = new THREE.MeshStandardMaterial({ color: 0xf2c84a, metalness: 0.6, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.3 });
  const blueM = new THREE.MeshStandardMaterial({ color: 0x2f5fb8, roughness: 0.35, metalness: 0.1 });
  const charM = new THREE.MeshStandardMaterial({ color: 0x2a2220 });
  const hall = new THREE.Group(); hall.position.y = TY; scene.add(hall);
  const hp = [];
  const hPart = (o, k) => { hall.add(o); o.userData.k = k; o.visible = false; hp.push(o); return o; };
  const lath = (r0, r1, h, m) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 32), m);
  { const g = new THREE.Group(); const body = lath(8.5, 8.5, 6.2, redM); body.position.y = 3.1; body.castShadow = true; g.add(body); for (let j = 0; j < 32; j++) { const a = j / 32 * 6.283; const s = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5, 0.25), goldM); s.position.set(Math.sin(a) * 8.6, 2.8, Math.cos(a) * 8.6); g.add(s); } const band = lath(8.7, 8.7, 0.8, tealM); band.position.y = 6.0; g.add(band); hPart(g, 0); }
  const roofs = [];
  [[12.2, 6.6, 3.6, 6.4], [10.2, 5.6, 3.2, 12.2], [8.2, 0.9, 5.6, 17.4]].forEach(([rb, rt, h, y], k) => { const g = new THREE.Group(); const rf = lath(rb, rt, h, blueM); rf.position.y = y + h / 2; rf.castShadow = true; g.add(rf); const eave = lath(rb + 0.3, rb, 0.35, goldM); eave.position.y = y + 0.15; g.add(eave); if (k < 2) { const dr = lath(rt + 1.0, rt + 1.0, 2.4, redM); dr.position.y = y + h + 1.2; g.add(dr); const tb = lath(rt + 1.05, rt + 1.05, 0.5, tealM); tb.position.y = y + h + 2.1; g.add(tb); } roofs.push(hPart(g, 1 + k)); rf.userData.base = blueM; });
  const fin = new THREE.Group(); { const b = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), goldM); b.position.y = 23.6; fin.add(b); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 12), goldM); sp.position.y = 25.2; fin.add(sp); } hPart(fin, 4);
  const FIN = V3(0, TY + 26.0, 0);
  const allHallMeshes = []; hall.traverse(o => { if (o.isMesh) { allHallMeshes.push(o); o.userData.m = o.material; } });
  // timber skeleton (S6)
  const timber = new THREE.Group(); hall.add(timber); timber.visible = false;
  { const wm = 0x9a6a3a; for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; kit.rod(timber, [Math.sin(a) * 7.5, 0, Math.cos(a) * 7.5], [Math.sin(a) * 7.5, 12, Math.cos(a) * 7.5], 0.35, wm); kit.rod(timber, [Math.sin(a) * 7.5, 11, Math.cos(a) * 7.5], [0, 21, 0], 0.22, wm); } for (const y of [3, 6.5, 10]) for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283, b = (j + 1) / 12 * 6.283; kit.rod(timber, [Math.sin(a) * 7.5, y, Math.cos(a) * 7.5], [Math.sin(b) * 7.5, y, Math.cos(b) * 7.5], 0.2, wm); } for (let j = 0; j < 4; j++) { const a = j / 4 * 6.283 + 0.78; kit.rod(timber, [Math.sin(a) * 3, 0, Math.cos(a) * 3], [Math.sin(a) * 3, 17, Math.cos(a) * 3], 0.45, wm); } }
  // ---------------- interior ----------------
  const IC = V3(600, 0, 0);
  const pillars = { inner: [], mid: [], outer: [] }; const ceil = [];
  const pillarMat = n => new THREE.MeshStandardMaterial({ color: 0xb8362a, emissive: 0xffc040, emissiveIntensity: 0, roughness: 0.5 });
  { const g = new THREE.Group(); g.position.copy(IC); scene.add(g);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 22, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a2a22, side: THREE.BackSide })); wall.position.y = 11; g.add(wall);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(17, 40), kit.mat(0x9a9488)); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.02; g.add(fl);
    const stone = new THREE.Mesh(new THREE.CircleGeometry(2, 24), kit.mat(0xd8cfc0)); stone.rotation.x = -Math.PI / 2; stone.position.y = 0.04; g.add(stone);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(17, 32, 12, 0, 6.283, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1f6a6a, side: THREE.BackSide })); dome.position.y = 22; dome.scale.y = 0.45; g.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.3, 8, 32), goldM); ring.rotation.x = Math.PI / 2; ring.position.y = 29.4; g.add(ring); const disk = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24), goldM); disk.rotation.x = Math.PI / 2; disk.position.y = 29.6; g.add(disk);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(10, 0.4, 8, 48), goldM); ring2.rotation.x = Math.PI / 2; ring2.position.y = 22; g.add(ring2); ceil.push(wall, dome, ring, disk, ring2);
    const mk = (n, r, h, rad, arr, off) => { for (let j = 0; j < n; j++) { const a = j / n * 6.283 + off; const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 14), pillarMat()); m.position.set(Math.sin(a) * r, h / 2, Math.cos(a) * r); m.castShadow = true; g.add(m); for (const y of [h * 0.3, h * 0.7]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.06, rad + 0.06, 0.4, 14), goldM); b.position.set(Math.sin(a) * r, y, Math.cos(a) * r); g.add(b); } arr.push(m); } };
    mk(4, 4.5, 22, 0.9, pillars.inner, 0.78); mk(12, 10, 18, 0.65, pillars.mid, 0.26); mk(12, 15, 14, 0.55, pillars.outer, 0); }

  // ---------------- story props ----------------
  const skyRing = new THREE.Mesh(new THREE.TorusGeometry(9, 0.7, 10, 48), new THREE.MeshStandardMaterial({ color: 0x5ab0ff, emissive: 0x3a80c0, emissiveIntensity: 0.5 })); skyRing.position.set(0, 24, 0); scene.add(skyRing); skyRing.visible = false;
  const earthSq = new THREE.Mesh(new THREE.BoxGeometry(32, 0.4, 32), new THREE.MeshStandardMaterial({ color: 0xc8a050, emissive: 0x6a4a10, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 })); earthSq.position.set(0, 0.25, 0); scene.add(earthSq); earthSq.visible = false;
  const bolt = new THREE.Group(); scene.add(bolt); bolt.visible = false;
  { const pts = [[0, 70, 0], [3, 58, 1], [-2, 48, 0], [2.5, 38, 0], [-1, 31, 0], [0, TY + 26, 0]]; for (let k = 0; k < pts.length - 1; k++) kit.rod(bolt, pts[k], pts[k + 1], 0.45, 0xfff27a); bolt.traverse(o => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: 0xfff6a0 }); }); }
  const flames = []; const fM = new THREE.MeshBasicMaterial({ color: 0xff7a1a }), fM2 = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  for (let n = 0; n < 34; n++) { const a = rnd() * 6.283, r = 4 + rnd() * 6; const m = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 6), n % 3 ? fM : fM2); m.position.set(Math.sin(a) * r, TY + 2 + rnd() * 16, Math.cos(a) * r); m.visible = false; m.userData = { n, b: m.position.y }; scene.add(m); flames.push(m); }
  const smoke = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), new THREE.MeshStandardMaterial({ color: 0x555555, transparent: true, opacity: 0.6 })); m.visible = false; m.userData.n = n; scene.add(m); smoke.push(m); }
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  { for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; kit.rod(scaff, [Math.sin(a) * 11, TY, Math.cos(a) * 11], [Math.sin(a) * 11, TY + 22, Math.cos(a) * 11], 0.1, 0xc08a3a); } for (let y = TY + 2; y < TY + 22; y += 3) { const r = new THREE.Mesh(new THREE.TorusGeometry(11, 0.08, 4, 32), kit.mat(0xc08a3a)); r.rotation.x = Math.PI / 2; r.position.y = y; scaff.add(r); } }
  const workers = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 0.85); kit.box(p, [0.7, 0.25, 0.7], 0xf2c33a, [0, 1.85, 0]); p.visible = false; p.userData.n = n; workers.push(p); }
  const emperor = new THREE.Group(); scene.add(emperor); emperor.visible = false;
  { kit.person(emperor, [0, 0, 0], 1.1); kit.box(emperor, [1.2, 1.5, 1.0], 0xf2c22a, [0, 0.1, 0]); kit.rod(emperor, [0.6, 0, 0.3], [0.6, 4.2, 0.3], 0.05, 0x6a4a2a); const um = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.9, 12), kit.mat(0xf2c22a)); um.position.set(0.6, 4.4, 0.3); emperor.add(um); }
  const attend = []; for (let n = 0; n < 10; n++) { const p = kit.person(scene, [0, 0, 0], 0.9); kit.box(p, [0.9, 1.2, 0.8], n % 2 ? 0xa83a2e : 0x2f6ab0, [0, 0.1, 0]); p.visible = false; p.userData.n = n; attend.push(p); }
  const locals = []; for (let n = 0; n < 18; n++) { const p = kit.person(scene, [0, 0, 0], 0.85); p.visible = false; const grp = n % 3; const gx = [-24, 0, 24][grp], gz = [52, 64, 52][grp]; p.userData = { n, grp, x: gx + Math.cos(n * 1.3) * 3, z: gz + Math.sin(n * 1.3) * 3 }; locals.push(p); }
  const tables = [[-24, 52], [-21, 56]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); kit.box(g, [1.6, 0.9, 1.6], 0x8a5a3a, [0, 0, 0]); for (let k = 0; k < 4; k++) kit.box(g, [0.3, 0.02, 0.45], 0xffffff, [-0.5 + k * 0.33, 0.9, 0]); g.visible = false; scene.add(g); return g; });
  const sparks = []; for (let n = 0; n < 22; n++) sparks.push(L('✦', [0, 0, 0], 1.0, { color: '#ffffff' }));
  const rain = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })); m.visible = false; m.userData = { x: (rnd() - 0.5) * 60, z: 40 + rnd() * 60, p: rnd() }; scene.add(m); rain.push(m); }

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1420: L('1420', [GTREE.x - 0.5, GTREE.y + 4.2, GTREE.z], 2.0), bj: L('BEIJING', [GTREE.x - 0.5, GTREE.y + 2.7, GTREE.z], 0.9, { color: '#ffd23a' }),
    earth: L('EARTH = SQUARE', [0, 0, 0], 2.0, { color: '#ffd28a' }), heaven: L('HEAVEN = ROUND', [0, 0, 0], 2.0, { color: '#9fd8ff' }),
    circle: L('A PERFECT CIRCLE', [0, 0, 0], 2.2, { color: '#ffffff' }), blue: L('SKY-BLUE ROOFS', [0, 0, 0], 2.2, { color: '#7fb8ff' }),
    nails: L('ZERO NAILS!', [0, 0, 0], 2.4, { color: '#ffd23a' }), p28: L('28 PILLARS', [0, 0, 0], 2.6, { color: '#ffd23a' }),
    seasons: L('4 SEASONS', [0, 0, 0], 2.0, { color: '#ffd23a' }), months: L('12 MONTHS', [0, 0, 0], 2.0, { color: '#ffffff' }), hours: L('12 HOURS', [0, 0, 0], 2.0, { color: '#9fd8ff' }),
    y1889: L('1889', [0, 0, 0], 3.0), light: L('LIGHTNING!', [0, 0, 0], 2.4, { color: '#fff27a' }), rebuilt: L('REBUILT IN WOOD', [0, 0, 0], 2.2, { color: '#7fff9a' }),
    pray: L('PRAY FOR RAIN', [0, 0, 0], 2.2, { color: '#9fd8ff' }), park: L('TAI CHI · DANCE · CARDS', [0, 0, 0], 1.8, { color: '#ffd23a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const nextB = B('Next?', [0, 0, 0], 1.3), wowB = B('Wow!', [0, 0, 0], 1.0);
  const title = L('TEMPLE OF HEAVEN', [0, 0, 0], 2.8), sub = L('Beijing, China · 1420', [0, 0, 0], 1.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tRound = T0(4) + 0.2, tStrike = T0(10) + 0.6, tGone = tStrike + 2.2, tRe = T0(11) + 0.3;
  const hallState = t => { // returns per-part visibility scale and char amount
    return { burn: t >= tStrike + 0.4 && t < tRe ? prog(t, tStrike + 0.4, 1.0) : 0, gone: t >= tGone && t < tRe ? prog(t, tGone, 0.8, ease.in) : 0 };
  };
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 11 + n) * 0.6; }); });
    cyp.forEach((g, n) => { if (n % 3 === 0) g.rotation.z = Math.sin(t * 1.1 + n) * 0.02; });
    show(lbl.y1420, t, 0.5, T0(1)); show(lbl.bj, t, 1.3, T0(1));
    sq.visible = t >= T0(1) + 0.3 && t < tRound + 0.6; if (sq.visible) kit.popScale(sq, Math.max(0.01, t < tRound ? prog(t, T0(1) + 0.3, 0.6, ease.back) : 1 - prog(t, tRound, 0.6, ease.in)));
    skyRing.visible = t >= T0(3) + 0.6 && t < T0(4) + 1.2; if (skyRing.visible) { pop(skyRing, t, T0(3) + 0.6); skyRing.rotation.x = Math.PI / 2 + Math.sin(t) * 0.2; skyRing.rotation.z = t * 0.5; }
    earthSq.visible = t >= T0(3) + 0.2 && t < T0(4) + 0.4; if (earthSq.visible) pop(earthSq, t, T0(3) + 0.2);
    show(lbl.earth, t, T0(3) + 0.3, T0(4)); show(lbl.heaven, t, T0(3) + 1.0, T0(4));
    terr.forEach((g, k) => { const a = tRound + 0.4 + k * 0.3; g.visible = t >= a; if (g.visible) g.scale.set(Math.max(0.01, prog(t, a, 0.5, ease.back)), 1, Math.max(0.01, prog(t, a, 0.5, ease.back))); });
    // hall parts appear in order, burn and vanish, rebuild
    const st = hallState(t);
    hp.forEach(o => { const k = o.userData.k; const a = k === 0 ? tRound + 1.4 : T0(5) + 0.2 + (k - 1) * 0.45; const ar = tRe + 0.6 + k * 0.45; let s;
      if (t < tGone) s = prog(t, a, 0.6, ease.back); else if (t < tRe) s = 1 - st.gone; else s = prog(t, ar, 0.6, ease.back);
      o.visible = s > 0.01; if (o.visible) o.scale.set(1, Math.max(0.01, s), 1);
      // exploded view S6
      const ex = t >= T0(6) + 0.3 && t < T0(7) + 0.4 ? Math.min(prog(t, T0(6) + 0.3, 0.7, ease.out), 1 - prog(t, T0(7) - 0.2, 0.6)) : 0; o.position.y = ex * (k * 3.5 + (k > 0 ? 2 : 0)); o.position.x = 0; });
    allHallMeshes.forEach(m => { m.material = st.burn > 0.5 ? charM : m.userData.m; });
    timber.visible = t >= T0(6) + 0.4 && t < T0(7) + 0.4 || (t >= tRe && t < tRe + 1.4);
    show(lbl.circle, t, tRound + 1.0, T0(5)); show(lbl.blue, t, T0(5) + 1.2, T0(6)); show(lbl.nails, t, T0(6) + 1.0, T0(7) + 0.3);
    // interior pillars
    const glow = (arr, a) => arr.forEach((m, j) => { m.material.emissiveIntensity = t >= T0(9) ? 0.4 * prog(t, a + j * 0.05, 0.3) * (1 - prog(t, T0(10) - 0.2, 0.3)) : 0; });
    glow(pillars.inner, T0(9) + 0.2); glow(pillars.mid, T0(9) + 1.6); glow(pillars.outer, T0(9) + 3.2);
    show(lbl.p28, t, T0(8) + 0.8, T0(9)); show(lbl.seasons, t, T0(9) + 0.3, T0(10)); show(lbl.months, t, T0(9) + 1.7, T0(10)); show(lbl.hours, t, T0(9) + 3.3, T0(10));
    ceil.forEach(o => { o.visible = !(t >= T0(9) && t < T0(10)); });
    // lightning + fire
    bolt.visible = (t >= tStrike && t < tStrike + 0.25) || (t >= tStrike + 0.4 && t < tStrike + 0.55);
    const fireOn = t >= tStrike + 0.3 && t < tGone + 1.4;
    flames.forEach(m => { const { n, b } = m.userData; m.visible = fireOn && t >= tStrike + 0.3 + (n % 10) * 0.05; if (m.visible) { const s = (0.6 + 0.6 * Math.abs(Math.sin(t * 9 + n * 1.7))) * (t > tGone ? 1 - prog(t, tGone, 1.4) : 1); m.scale.set(s, s * (1 + 0.3 * Math.sin(t * 13 + n)), s); m.position.y = TY + (b - TY) * (t > tGone ? 1 - st.gone * 0.8 : 1) + Math.sin(t * 7 + n) * 0.2; } });
    smoke.forEach(m => { const n = m.userData.n; const a = tStrike + 0.6 + n * 0.15; m.visible = t >= a && t < tRe; if (m.visible) { const u = ((t - a) % 3); m.position.set(Math.sin(n * 2.1) * 4 + u * 2, TY + 18 + u * 6, Math.cos(n * 2.1) * 4); m.scale.setScalar(1 + u); m.material.opacity = 0.6 * (1 - u / 3); } });
    show(lbl.y1889, t, T0(10) + 0.2, T0(11)); show(lbl.light, t, tStrike, T0(11));
    scaff.visible = t >= tRe && t < T0(12) + 0.3; if (scaff.visible) scaff.scale.set(1, Math.max(0.01, prog(t, tRe, 0.6, ease.out)), 1);
    workers.forEach(p => { const n = p.userData.n; p.visible = scaff.visible; if (p.visible) { pop(p, t, tRe + n * 0.1); const a = n * 1.05 + t * 0.3; p.position.set(Math.sin(a) * 11.6, TY + 2 + (n % 3) * 6 + 0.1, Math.cos(a) * 11.6); p.rotation.y = a + Math.PI / 2; } });
    show(lbl.rebuilt, t, tRe + 1.2, T0(12));
    // procession
    emperor.visible = t >= T0(12) && t < T0(13) + 0.3; if (emperor.visible) { pop(emperor, t, T0(12)); emperor.position.set(0, 0, lerp(92, 60, prog(t, T0(12), D(12) + 0.3))); emperor.rotation.y = Math.PI; }
    attend.forEach(p => { const n = p.userData.n; p.visible = emperor.visible; if (p.visible) { pop(p, t, T0(12) + n * 0.05); p.position.set(n % 2 ? 2 : -2, 0, emperor.position.z + 2.5 + Math.floor(n / 2) * 2.4); p.rotation.y = Math.PI; } });
    rain.forEach(m => { const { x, z, p } = m.userData; m.visible = t >= T0(12) + 1.6 && t < T0(13); if (m.visible) { const k = (t * 1.6 + p) % 1; m.position.set(x, 30 - k * 30, z); } });
    show(lbl.pray, t, T0(12) + 1.0, T0(13));
    locals.forEach(p => { const { n, grp, x, z } = p.userData; p.visible = t >= T0(13) && t < T0(15); if (p.visible) { pop(p, t, T0(13) + n * 0.04); if (grp === 0) { p.position.set(x, 0, z); p.rotation.y = n; } else if (grp === 1) { p.position.set(x, 0, z); p.rotation.y = Math.sin(t * 0.8 + n) * 1.2; p.rotation.z = Math.sin(t * 0.8) * 0.08; } else { p.position.set(x + Math.sin(t * 2 + n) * 0.6, Math.abs(Math.sin(t * 6 + n)) * 0.4, z + Math.cos(t * 2 + n) * 0.6); p.rotation.y = t * 2 + n; } } });
    tables.forEach(g => show(g, t, T0(13) + 0.2, T0(15)));
    show(lbl.park, t, T0(13) + 1.0, T0(14));
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.4 && t < T0(15); if (s.visible) { const a = n * 0.3 + t * 0.4, r = 16 + (n % 3) * 4; s.position.set(Math.cos(a) * r, TY + 4 + (n % 6) * 3.5 + Math.sin(t * 3 + n) * 0.5, Math.sin(a) * r); } });
    // Gus
    gus.visible = false; nextB.visible = false; wowB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GTREE); gus.rotation.set(0, Math.PI + 0.3 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(8) && t < T0(9)) { gus.visible = true; gus.position.copy(IC).add(V3(0, 0.05, 0)); gus.rotation.set(0, t * 0.8, 0); gus.userData.flap(t, false); wowB.position.copy(gus.position).add(V3(0.4, 1.8, 0)); show(wowB, t, T0(8) + 0.4, T0(9)); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(FIN).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GTREE.x, GTREE.y + 0.4, GTREE.z], radius: 5, radius2: 16, height: 0.8, height2: 4, a0: 0.5, a1: -1.8, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 4, 0], radius: 56, radius2: 40, height: 12, height2: 16, a0: 0.9, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 5, 0], radius: 30, radius2: 24, height: 1, height2: 2, a0: -0.5, a1: 0.5, lookY: 1 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 14, 0], radius: 66, radius2: 54, height: 10, height2: 16, a0: 1.0, a1: 0.0, lookY: 4 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 8, 0], radius: 60, radius2: 44, height: 10, height2: 14, a0: -1.2, a1: 0.5, lookY: 2 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 15, 0], radius: 54, radius2: 40, height: 2, height2: 8, a0: 1.4, a1: -0.4, lookY: 2 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 16, 0], radius: 50, radius2: 40, height: 4, height2: 8, a0: -1.5, a1: -0.2, lookY: 2 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 10, 0], radius: 96, radius2: 80, height: 34, height2: 24, a0: 0.5, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [IC.x, 6, IC.z], radius: 7.5, radius2: 6, height: -2, height2: 1, a0: 0.2, a1: 1.8, lookY: 4 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [IC.x, 0, IC.z], radius: 9, radius2: 5, height: 48, height2: 42, a0: -0.7, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 14, 0], radius: 62, radius2: 52, height: 4, height2: 10, a0: 1.3, a1: 0.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 12, 0], radius: 52, radius2: 40, height: 6, height2: 10, a0: -1.0, a1: 0.3, lookY: 3 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 4, 74], radius: 34, radius2: 26, height: 8, height2: 5, a0: 0.9, a1: -0.2, lookY: 3 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 3, 56], radius: 40, radius2: 30, height: 14, height2: 9, a0: -0.8, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 14, 0], radius: 66, radius2: 50, height: 4, height2: 12, a0: -1.2, a1: 0.9, lookY: 4 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 16, 0], radius: 88, radius2: 76, height: 6, height2: 8, a0: 0.6, a1: -0.2, lookY: 10 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [FIN.x, FIN.y, FIN.z], radius: 7, radius2: 4.5, height: 1.6, height2: 1.0, a0: -0.2, a1: 2.6, lookY: 0.4 }, push: 0 });
  const PIN = [[lbl.earth, 12.5], [lbl.heaven, 9.6], [lbl.circle, 12.5], [lbl.blue, 12.5], [lbl.nails, 12.5], [lbl.p28, 12.5], [lbl.seasons, 12.8], [lbl.months, 10.2], [lbl.hours, 7.6], [lbl.y1889, 12.5], [lbl.light, 9.0], [lbl.rebuilt, 12.5], [lbl.pray, 12.5], [lbl.park, 12.5]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= tStrike && t < tStrike + 0.8) { const s = 1 - prog(t, tStrike, 0.8); camera.position.x += Math.sin(t * 61) * 0.6 * s; camera.position.y += Math.sin(t * 53) * 0.4 * s; }
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 1.0, tRound + 1.0, T0(5) + 1.2, T0(6) + 1.0, T0(8) + 0.8, tStrike, tRe + 1.2, T0(13) + 1.0].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(3) + 0.3, T0(3) + 1.0, tRound + 0.4, tRound + 0.7, tRound + 1.0, T0(5) + 0.2, T0(5) + 0.65, T0(5) + 1.1, T0(6) + 1.0, T0(8) + 0.8, T0(9) + 0.3, T0(9) + 1.7, T0(9) + 3.3, tRe + 1.2, T0(12) + 1.0, T0(13) + 1.0, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tStrike, type: 'thud' }, { t: tGone, type: 'thud' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

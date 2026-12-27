// Teapot Dome Service Station, Zillah WA — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- Yakima valley ----------------
  kit.plane(scene, [3000, 3000], 0xb9b07a, [0, -0.02, 0]);
  kit.plane(scene, [26, 20], 0xc9bfa6, [0, -0.01, 2]);
  kit.plane(scene, [600, 8], 0x55595e, [0, 0.0, 15]);
  for (let x = -290; x < 290; x += 6) kit.box(scene, [3, 0.03, 0.3], 0xf2d23a, [x, 0.01, 15]);
  for (const [z0, z1] of [[-70, -14], [24, 80]]) for (let z = z0; z < z1; z += 3.2) { kit.box(scene, [120, 1.1, 0.9], 0x6f9a3e, [-70, 0, z]); kit.box(scene, [120, 1.1, 0.9], 0x6f9a3e, [70, 0, z]); for (let x = -125; x < 125; x += 10) kit.box(scene, [0.15, 1.5, 0.15], 0x6b4a2e, [x, 0, z]); }
  for (let z = -60; z < -14; z += 3.2) kit.box(scene, [8, 1.1, 0.9], 0x6f9a3e, [-14, 0, z]);
  for (const [x, z, r, h] of [[-160, -260, 140, 0.35], [180, -280, 160, 0.3], [0, -320, 180, 0.28], [-300, 60, 140, 0.3], [300, 40, 150, 0.3]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14), kit.mat(0xa9a16c)); m.scale.y = h; m.position.set(x, -6, z); scene.add(m); }
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6);
    const tm = [kit.mat(0x8a9a4a), kit.mat(0xa8a05a), kit.mat(0x6f8a3e)], pm = [new THREE.MeshStandardMaterial({ color: 0xa39a6a }), new THREE.MeshStandardMaterial({ color: 0xcfc39a }), new THREE.MeshStandardMaterial({ color: 0x9aa86a })];
    for (let n = 0; n < 600; n++) { const x = (rnd() - 0.5) * 90, z = -12 + rnd() * 34; if (Math.abs(z - 15) < 4.5 || (Math.abs(x) < 7 && Math.abs(z) < 6)) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  for (const [x, z] of [[-16, -6], [16, -8], [-18, 6], [18, 5]]) kit.tree(scene, [x, 0, z], 2.0);
  // pumps
  const pumps = []; for (const x of [-6.5, 6.5]) { const g = new THREE.Group(); g.position.set(x, 0, 9.0); g.scale.setScalar(0.75); scene.add(g); kit.box(g, [1.1, 0.3, 1.1], 0x777777, [0, 0, 0]); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.6, 16), kit.mat(0xd8402e)); c.position.y = 1.6; c.castShadow = true; g.add(c); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff6d6, emissive: 0xfff0b0, emissiveIntensity: 0.4 })); gl.position.y = 3.3; g.add(gl); kit.box(g, [0.1, 1.0, 0.1], 0x222222, [0.5, 1.2, 0]); pumps.push(g); }
  const cars = []; for (let n = 0; n < 8; n++) { const c = kit.car(scene, [0, 0, 0], [0x3f8fc4, 0xe8455a, 0xf2c33a, 0x2f6b4f, 0x333333][n % 5], 0); c.userData.n = n; cars.push(c); }

  // ---------------- plain station (S1-S4) ----------------
  const plain = new THREE.Group(); scene.add(plain); plain.visible = false;
  kit.box(plain, [7, 3.4, 5], 0xe9e2d0, [0, 0, -1]); kit.box(plain, [7.6, 0.3, 5.6], 0x777777, [0, 3.4, -1]); kit.box(plain, [1.4, 2.3, 0.1], 0x6b4a2e, [-1.6, 0, 1.52]); kit.box(plain, [2.2, 1.3, 0.1], 0x2b3a4a, [1.4, 1.2, 1.52]);
  const plainLbl = L('BORING', [0, 6.4, 2], 1.8, { color: '#ffffff' });

  // ---------------- teapot ----------------
  const pot = new THREE.Group(); scene.add(pot); pot.visible = false;
  const prof = [[0, 0], [3.6, 0], [4.2, 0.8], [4.5, 2.2], [4.3, 3.6], [3.6, 4.6], [2.6, 5.0], [0.01, 5.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const potTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#ddd6c6'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 128); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; })();
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshStandardMaterial({ map: potTex, roughness: 0.5 })); body.castShadow = true; body.receiveShadow = true; pot.add(body);
  const lid = new THREE.Group(); lid.position.y = 4.95; pot.add(lid);
  { const cone = new THREE.Mesh(new THREE.ConeGeometry(2.9, 2.6, 40), kit.mat(0xc8322a)); cone.position.y = 1.3; cone.castShadow = true; lid.add(cone); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), kit.mat(0xc8322a)); knob.position.y = 2.75; lid.add(knob); const rim = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.18, 8, 40), kit.mat(0xa52822)); rim.rotation.x = Math.PI / 2; lid.add(rim); }
  const door = kit.box(pot, [1.5, 2.5, 0.5], 0x6b4a2e, [0, 0, 4.2]); kit.box(pot, [0.2, 0.2, 0.2], 0xd8b24a, [0.5, 1.2, 4.5]);
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 2.7, 2.2, 3.55); w.rotation.y = s * 0.66; pot.add(w); kit.box(w, [1.6, 1.3, 0.3], 0xffffff, [0, 0, 0], { center: true }); kit.box(w, [1.35, 1.05, 0.34], 0x2b4a66, [0, 0, 0], { center: true }); }
  const sign = L('GAS', [0, 3.9, 4.6], 0.9, { color: '#ffd23a' }); sign.renderOrder = 0;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.38, 12, 28, Math.PI), kit.mat(0x9aa3ab)); handle.rotation.z = Math.PI / 2; handle.castShadow = true; scene.add(handle); handle.visible = false;
  const spoutDir = V3(Math.sin(0.9), Math.cos(0.9), 0), spoutBase = V3(3.9, 1.6, 0), spoutTip = spoutBase.clone().addScaledVector(spoutDir, 4.6);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.95, 4.6, 20), kit.mat(0xe9e4d6)); spout.rotation.z = -0.9; spout.castShadow = true; scene.add(spout); spout.visible = false;
  const lbl = {
    pot: L('POT = OFFICE', [-5.5, 4.4, 4], 1.5, { color: '#ffffff' }), lid: L('LID = ROOF', [3.6, 9.6, 2], 1.5, { color: '#ff7a59' }),
    q1: L('?', [-6.4, 3, 0], 2.4, { color: '#ffd23a' }), q2: L('?', [7.0, 3.5, 0], 2.4, { color: '#ffd23a' }),
    handle: L('SHEET METAL', [-7.6, 6.2, 0], 1.3, { color: '#ffd23a' }), spout: L('CONCRETE', [9.8, 7.0, 1.5], 1.3, { color: '#ffd23a' }),
    scandal: L('OIL SCANDAL!', [0, 9.5, 6], 2.0, { color: '#ff7a59' }), dome: L('“TEAPOT DOME”', [0, 8.8, 2], 1.8, { color: '#ffd23a' }),
    joke: L('GET IT?', [0, 10.8, 2], 1.8, { color: '#ffd23a' }), y2006: L('2006', [0, 12.2, 2], 3.0), fixed: L('FIXED UP', [0, 10.2, 2], 1.6, { color: '#7fe08a' }),
    gas: L('GASOLINE!', [7.8, 8.2, 1], 1.5, { color: '#7fe08a' }), reg: L('NATIONAL REGISTER', [0, 11.6, 3], 1.6, { color: '#ffd23a' }), hist: L('OF HISTORIC PLACES', [0, 10.3, 3], 1.2, { color: '#ffffff' }),
  };
  const yawn = B('zzz', [5.5, 3.0, 15], 0.9);
  // newspapers (S0) and postcards (S9)
  const papers = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshStandardMaterial({ color: 0xf3efe2, side: THREE.DoubleSide })); m.userData.n = n; scene.add(m); papers.push(m); }
  const cards = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ color: [0xffd6a0, 0xbfe3ff, 0xffffff][n % 3], side: THREE.DoubleSide })); m.visible = false; scene.add(m); cards.push(m); }
  const tourists = []; for (let n = 0; n < 7; n++) { const p = kit.person(scene, [-6 + n * 2, 0, 10.6 + (n % 2) * 0.8], 1.0); p.visible = false; tourists.push(p); }
  const flashes = tourists.map(p => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); f.visible = false; scene.add(f); return f; });
  const parked = []; for (let n = 0; n < 3; n++) { const c = kit.car(scene, [-9 + n * 9, 0, 12.5], [0x2f6b4f, 0xe8455a, 0x3f8fc4][n], Math.PI / 2); c.visible = false; parked.push(c); }
  // restoration sparkles, plaque, confetti
  const sparks = []; for (let n = 0; n < 16; n++) { const s = L('✦', [0, 0, 0], 0.8, { color: '#fff6a0' }); sparks.push(s); }
  const plaque = new THREE.Group(); plaque.position.set(-4.5, 0, 7); scene.add(plaque); plaque.visible = false; kit.box(plaque, [0.25, 1.4, 0.25], 0x444444, [0, 0, 0]); kit.box(plaque, [1.8, 1.2, 0.18], 0x6b4a2e, [0, 1.4, 0]); kit.box(plaque, [1.5, 0.9, 0.2], 0xd8b24a, [0, 1.55, 0.02]);
  const confetti = []; { const C = [0xe8455a, 0xf2c33a, 0x3fa7d6, 0x5fbf5a, 0xb05ad6]; for (let n = 0; n < 50; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.4), new THREE.MeshBasicMaterial({ color: C[n % 5], side: THREE.DoubleSide })); m.visible = false; m.userData = { x: (rnd() - 0.5) * 16, z: (rnd() - 0.5) * 10 + 2, s: rnd() }; scene.add(m); confetti.push(m); } }
  // tea / gas
  const cup = new THREE.Group(); scene.add(cup); cup.visible = false; { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.55, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); cup.add(c); const h = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 12), kit.mat(0xffffff)); h.position.x = 0.45; cup.add(h); const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x9be05a, emissive: 0x3a6a10 })); fill.name = 'fill'; cup.add(fill); }
  const drops = []; for (let n = 0; n < 14; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9be05a, emissive: 0x3a6a10 })); d.visible = false; scene.add(d); drops.push(d); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9);
  const teaB = B('Tea time!', [0, 0, 0], 1.0), blehB = B('Bleh!', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('TEAPOT DOME', [0, 0, 0], 3.2), sub = L('Zillah, Washington · 1922', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const LIDTOP = V3(0, 4.95 + 3.2, 0);
  const CUP = spoutTip.clone().add(V3(0.5, -1.4, 0));
  on(t => {
    // traffic: in S9 a few cars stop
    cars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; const sp = (t >= T0(8) && t < T0(9)) ? 26 : 16; c.position.set(((n * 71 + t * sp * dirn) % 500 + 500) % 500 - 250, 0, 15 + (dirn > 0 ? -2 : 2)); c.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // newspapers swirl in S0
    papers.forEach(m => { const n = m.userData.n; m.visible = t < T0(1) + 0.5; if (m.visible) { const a = t * 0.9 + n * 0.63; m.position.set(6.5 + Math.cos(a) * (2 + n % 3), 2.6 + Math.sin(t * 1.3 + n) * 1.2 + (n % 4) * 0.5, 9.0 + Math.sin(a) * (2 + n % 3)); m.rotation.set(t * 2 + n, t * 1.5 + n, 0); } });
    show(lbl.scandal, t, 0.6, T0(1));
    // plain station
    plain.visible = t >= T0(1) + 0.4 && t < T0(4) + 1.2; if (plain.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.4, 0.6, ease.back) : 1 - prog(t, T0(4) + 0.2, 0.9, ease.inOut); plain.scale.setScalar(Math.max(0.01, k)); }
    show(plainLbl, t, T0(2) + 0.1, T0(3) + 1.5); show(lbl.dome, t, T0(3) + 0.8, T0(4)); show(yawn, t, T0(3) + 2.6, T0(4));
    // teapot
    pot.visible = t >= T0(4) + 0.9; if (pot.visible) { const k = prog(t, T0(4) + 0.9, 1.1, ease.back); pot.scale.set(1, Math.max(0.01, k), 1); lid.position.y = 4.95 + (1 - prog(t, T0(4) + 1.6, 0.6, ease.out)) * 6; }
    show(lbl.pot, t, T0(5) + 0.4, T0(6)); show(lbl.lid, t, T0(5) + 2.0, T0(6));
    show(lbl.q1, t, T0(6) + 1.2, T0(7)); show(lbl.q2, t, T0(6) + 2.6, T0(7));
    handle.visible = t >= T0(7) + 0.3; if (handle.visible) { const k = prog(t, T0(7) + 0.3, 1.0, ease.out); handle.position.set(-4.2 - 10 * (1 - k), 2.6 + 4 * (1 - k), 0); }
    spout.visible = t >= T0(7) + 1.9; if (spout.visible) { const k = prog(t, T0(7) + 1.9, 1.0, ease.out); spout.position.copy(spoutBase).addScaledVector(spoutDir, 2.3).add(V3(10 * (1 - k), 4 * (1 - k), 0)); }
    show(lbl.handle, t, T0(7) + 0.8, T0(8)); show(lbl.spout, t, T0(7) + 2.4, T0(8));
    show(lbl.joke, t, T0(8) + 0.5, T0(9));
    // S9 tourists, flashes, postcards
    parked.forEach((c, n) => { c.visible = t >= T0(9) + 0.3 + n * 0.3 && t < T0(11); if (c.visible) { const k = prog(t, T0(9) + 0.3 + n * 0.3, 0.8, ease.out); c.position.x = -9 + n * 9 - 18 * (1 - k); } });
    tourists.forEach((p, n) => { p.visible = t >= T0(9) + 1.0 + n * 0.15 && t < T0(11); if (p.visible) { pop(p, t, T0(9) + 1.0 + n * 0.15); p.rotation.y = Math.PI + Math.sin(t + n) * 0.3; } const f = flashes[n]; f.visible = p.visible && Math.sin(t * 9 + n * 2.1) > 0.92; f.position.set(p.position.x + 0.3, 1.9, p.position.z - 0.5); });
    cards.forEach((m, n) => { const t0 = T0(9) + 2.0 + n * 0.25; m.visible = t >= t0 && t < T0(10) + 1; if (m.visible) { const u = t - t0; m.position.set(-6 + n * 1.4 + Math.sin(u * 2) * 0.5, 2 + u * 1.6, 10 - u * 0.5); m.rotation.set(u * 1.2, u * 2 + n, 0); } });
    // S10
    show(lbl.y2006, t, T0(10) + 2.0, T0(11)); show(lbl.fixed, t, T0(10) + 3.6, T0(11));
    sparks.forEach((s, n) => { s.visible = t >= T0(10) + 3.6 && t < T0(11); if (s.visible) { const a = n * 0.39 + t * 0.7; s.position.set(Math.cos(a) * 5, 1 + (n % 5) * 1.4 + Math.sin(t * 3 + n) * 0.3, Math.sin(a) * 5); } });
    // S14 plaque + confetti
    plaque.visible = t >= T0(14) + 0.4; if (plaque.visible) pop(plaque, t, T0(14) + 0.4);
    show(lbl.reg, t, T0(14) + 0.8, T0(15)); show(lbl.hist, t, T0(14) + 1.2, T0(15));
    confetti.forEach(m => { const u = m.userData; m.visible = t >= T0(14) + 2.0 && t < T0(15); if (m.visible) { const v = t - T0(14) - 2.0; m.position.set(u.x + Math.sin(v * 2 + u.s * 9) * 0.6, 14 - ((v * (2 + u.s * 2) + u.s * 10) % 14), u.z); m.rotation.set(v * 4 + u.s, v * 3, 0); } });
    // tea / gas
    cup.visible = t >= T0(12) + 1.4 && t < T0(14); cup.position.copy(CUP); const fill = cup.getObjectByName('fill'); const fk = prog(t, T0(13) + 0.3, 1.6); fill.position.y = lerp(-0.25, 0.22, fk); fill.visible = fk > 0.01;
    drops.forEach((d, n) => { d.visible = t >= T0(13) + 0.2 && t < T0(13) + 2.4; if (d.visible) { const ph = ((t * 2.2 + n / drops.length) % 1); d.position.copy(spoutTip).add(V3(0.35 * ph, -1.2 * ph * ph - 0.1, 0)); } });
    show(lbl.gas, t, T0(13) + 0.6, T0(14));
    // Gus
    gus.visible = false; teaB.visible = false; blehB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.set(6.5, 2.88, 9.0); gus.rotation.set(0, 0.6 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(11) && t < T0(14)) {
      gus.visible = true;
      if (t < T0(12) + 1.2) { const k = prog(t, T0(11), 1.6, ease.out); gus.position.copy(LIDTOP).add(V3(lerp(6, 0, k), lerp(5, -0.05, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); }
      else { const k = prog(t, T0(12) + 1.2, 1.0, ease.inOut); gus.position.copy(LIDTOP).lerp(CUP.clone().add(V3(1.0, -0.4, 0.2)), k); gus.position.y += Math.sin(k * Math.PI) * 1.5; gus.rotation.set(0, -Math.PI / 2 + 0.3, 0); gus.userData.flap(t, true); }
      teaB.position.copy(gus.position).add(V3(0.2, 1.9, 0.6)); show(teaB, t, T0(12) + 2.2, T0(13));
      if (t >= T0(13) + 1.8) { gus.rotation.z = Math.sin(t * 20) * 0.15; blehB.position.copy(gus.position).add(V3(0.2, 1.9, 0.6)); show(blehB, t, T0(13) + 1.8, T0(14)); }
    }
    else if (t >= T0(16) - 0.3) { gus.visible = true; const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(LIDTOP).add(V3(lerp(6, 0, k), lerp(5, -0.05, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(16) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const st = spoutTip;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [6.5, 2.6, 9.0], radius: 4, radius2: 15, height: 1.0, height2: 3.5, a0: -2.2, a1: 0.6, lookY: 0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 17, radius2: 11, height: 3, height2: 5, a0: 1.73, a1: -0.83, lookY: 2.5 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [0, 4, 18], look: [0, 2.5, 0] }, to: { pos: [0, 3.5, 12], look: [0, 2.5, 0] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [13, 3, 20], look: [2, 4, 5] }, to: { pos: [-10, 5, 19], look: [2, 4, 5] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 20, radius2: 15, height: 4, height2: 6, a0: -1.30, a1: 1.00, lookY: 4 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 18, radius2: 14, height: 6, height2: 4, a0: 1.16, a1: -0.86, lookY: 4.5 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-11, 4, 15], look: [0, 3.5, 0] }, to: { pos: [10, 4, 15], look: [0, 3.5, 0] }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 21, radius2: 16, height: 5, height2: 7, a0: 0.93, a1: -0.83, lookY: 4 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [24, 2.5, 26], look: [0, 3, 10] }, to: { pos: [8, 3.5, 24], look: [0, 3.5, 4] }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 6], radius: 22, radius2: 15, height: 5, height2: 6, a0: -1.08, a1: 1.08, lookY: 2.5 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 24, radius2: 16, height: 4, height2: 8, a0: 1.30, a1: -1.00, lookY: 5 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [7, 10, 12], look: [0, 7.6, 0] }, to: { pos: [3.5, 9.2, 6], look: [0, 8, 0] }, push: 0 })
    .add({ t0: T0(12), from: { pos: [4, 10, 9], look: [1, 7.5, 0] }, to: { pos: [st.x + 2, st.y + 0.8, st.z + 7.5], look: [st.x + 0.6, st.y - 0.8, st.z] }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [st.x + 0.6, st.y - 1, st.z], radius: 6.5, radius2: 4.5, height: 0.8, height2: 0.4, a0: -0.3, a1: 1.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [-1, 0, 2], radius: 22, radius2: 15, height: 3, height2: 6, a0: -1.20, a1: 1.10, lookY: 5 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 30, radius2: 25, height: 5, height2: 8, a0: -0.4, a1: 0.3, lookY: 5 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [LIDTOP.x, LIDTOP.y, LIDTOP.z], radius: 7, radius2: 4.5, height: 2.0, height2: 1.4, a0: 0.0, a1: 3.6, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 1.6, T0(5) + 2.0, T0(7) + 1.3, T0(7) + 2.9, T0(9) + 1.0, at(/^2006/), T0(11), T0(13) + 0.6, T0(14) + 2.0].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 0.4, T0(2) + 0.1, T0(3) + 0.8, T0(4) + 0.9, T0(5) + 0.4, T0(5) + 2.0, T0(6) + 1.2, T0(6) + 2.6, T0(7) + 0.8, T0(7) + 2.4, T0(8) + 0.5, T0(9) + 1.0, T0(9) + 2.0, T0(10) + 3.6, T0(12) + 2.2, T0(13) + 1.8, T0(14) + 0.4, T0(14) + 0.8, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.2, type: 'thud' }, { t: T0(7) + 1.3, type: 'thud' }, { t: T0(7) + 2.9, type: 'thud' }, { t: T0(14) + 2.0, type: 'ding' }, { t: at(/^2006/) || T0(10) + 2, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

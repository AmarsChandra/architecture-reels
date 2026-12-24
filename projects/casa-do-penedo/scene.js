// Casa do Penedo, Portugal — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- hilltop ----------------
  kit.plane(scene, [3000, 3000], 0x7f9c5c, [0, -0.02, 0]);
  kit.plane(scene, [70, 70], 0x9aa874, [0, -0.01, 0]);
  for (const [x, z, r, h] of [[-160, -220, 120, 0.3], [140, -240, 140, 0.35], [260, 20, 110, 0.3], [-260, 40, 120, 0.28], [0, 260, 150, 0.22], [-120, 180, 90, 0.3]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14), kit.mat(0x6f8d52)); m.scale.y = h; m.position.set(x, -6, z); scene.add(m); }
  const path = kit.box(scene, [3, 0.05, 40], 0xb59f7a, [10, 0, 26]); path.rotation.y = 0.5;
  for (let n = 0; n < 26; n++) { const a = n * 2.39, r = 24 + (n % 5) * 5; const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + (n % 4) * 0.5, 0), kit.mat(0x8f897e, { flatShading: true })); s.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r); s.rotation.set(n, n * 2, 0); s.castShadow = true; scene.add(s); }
  { // ground texture: grass tufts + heather patches (gives the eye something to track)
    const tg = new THREE.ConeGeometry(0.35, 0.9, 4), pg = new THREE.CircleGeometry(1.2, 6);
    const tm = [kit.mat(0x5f8f3e), kit.mat(0x7aa84a), kit.mat(0x8a6f9e)], pm = [new THREE.MeshStandardMaterial({ color: 0x8fae5a }), new THREE.MeshStandardMaterial({ color: 0x9c8e6a }), new THREE.MeshStandardMaterial({ color: 0x7d9a4c })];
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 420; n++) { const a = rnd() * 6.283, r = 9 + rnd() * 50, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x - 15) < 9 && Math.abs(z - 6) < 8) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.4, z); m.scale.setScalar(0.6 + rnd() * 0.9); m.rotation.y = rnd() * 3; scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x + rnd() * 3, 0.03, z + rnd() * 3); q.scale.setScalar(0.8 + rnd() * 1.6); scene.add(q); } }
  }
  for (let n = 0; n < 18; n++) { const a = n * 1.7 + 0.4, r = 32 + (n % 3) * 8; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 1.4 + (n % 3) * 0.4); }

  // ---------------- boulders ----------------
  const rockM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true, emissive: 0xffd23a, emissiveIntensity: 0 });
  function boulder(r, pos, sc, seed, c) {
    const g = new THREE.IcosahedronGeometry(r, 3); const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); const n = 1 + 0.09 * Math.sin(x * 1.3 + seed) * Math.sin(y * 1.7 + seed * 2) + 0.06 * Math.sin(z * 2.1 + seed * 3); a.setXYZ(i, x * n, Math.max(y * n, -0.55 * r), z * n); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, rockM(c)); m.position.set(...pos); m.scale.set(...sc); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  }
  const BL = boulder(5, [-7.2, 2.8, -1], [1, 0.9, 1.1], 1, 0x9c968a), BR = boulder(5.2, [7.4, 2.8, -1.6], [1, 0.85, 1.05], 2, 0xa39c8f), BB = boulder(5.4, [0, 2.8, -7.6], [1.3, 0.85, 0.9], 3, 0x958f84), BT = boulder(6.4, [0, 8.6, -2.2], [1.3, 0.62, 1.1], 4, 0xa8a195);
  const rocks = [BB, BL, BR, BT];
  const rockLbls = [['FLOOR', [0, 9, -12]], ['WALL', [-12, 9, 2]], ['WALL', [12, 9, 2]], ['ROOF', [0, 16, -2]]].map(([s, p]) => L(s, p, 2.4, { color: '#ffd23a' }));
  // infill walls, door, windows
  const stC = document.createElement('canvas'); stC.width = 128; stC.height = 128; const sg = stC.getContext('2d'); sg.fillStyle = '#b8ae9c'; sg.fillRect(0, 0, 128, 128); sg.strokeStyle = '#8a8172'; sg.lineWidth = 3;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) sg.strokeRect(c * 32 + (r % 2) * 16 - 16, r * 22, 32, 22);
  const stT = new THREE.CanvasTexture(stC); stT.colorSpace = THREE.SRGBColorSpace; stT.wrapS = stT.wrapT = THREE.RepeatWrapping; stT.repeat.set(2, 2);
  const stoneM = new THREE.MeshStandardMaterial({ map: stT, roughness: 0.95 });
  const infill = new THREE.Group(); scene.add(infill); infill.visible = false;
  const frontW = kit.box(infill, [7.6, 6.4, 0.9], 0, [0, 0, 2.4], { material: stoneM });
  kit.box(infill, [0.9, 5, 5], 0, [-3.6, 0, -0.5], { material: stoneM }); kit.box(infill, [0.9, 5, 5], 0, [3.6, 0, -0.5], { material: stoneM });
  const door = kit.box(scene, [1.5, 2.7, 0.3], 0x7a4a26, [1.4, 0, 2.95]); door.visible = false;
  const winM = new THREE.MeshStandardMaterial({ color: 0x2a3a4a, emissive: 0xffb24a, emissiveIntensity: 0, roughness: 0.2 });
  const wins = [[-1.7, 2.6], [-1.7, 4.6], [1.4, 4.4]].map(([x, y]) => { const g = new THREE.Group(); g.position.set(x, y, 2.95); scene.add(g); g.visible = false;
    kit.box(g, [1.5, 1.4, 0.2], 0xf4f1ea, [0, -0.7, 0]); const gl = kit.box(g, [1.1, 1.0, 0.3], 0, [0, -0.5, 0.05], { material: winM }); g.userData.gl = gl; return g; });
  const chimney = kit.box(scene, [1.0, 2.6, 1.0], 0x8a8172, [3.2, 11.0, -2.6]); chimney.visible = false;
  const smoke = []; for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); smoke.push(m); }

  // ---------------- S1-S4 bulldozer + ghost cottage ----------------
  const dozer = new THREE.Group(); scene.add(dozer); dozer.visible = false;
  kit.box(dozer, [4.2, 1.6, 3], 0xf2b632, [0, 0.6, 0]); kit.box(dozer, [1.8, 1.6, 2.4], 0xf2b632, [0.8, 2.2, 0]); kit.box(dozer, [1.6, 1.2, 2.2], 0x2a3a4a, [0.8, 2.4, 0]);
  for (const z of [-1.6, 1.6]) kit.box(dozer, [4.6, 1.1, 0.7], 0x2b2b2b, [0, 0, z]);
  kit.box(dozer, [0.4, 2.0, 3.8], 0x8a8172, [-2.6, 0.1, 0]);
  const cottage = new THREE.Group(); scene.add(cottage); cottage.visible = false;
  const ghostM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  kit.box(cottage, [7, 4, 5], 0, [0, 0, 0], { material: ghostM });
  const croof = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 7.4, 3), new THREE.MeshStandardMaterial({ color: 0xd9473a, transparent: true, opacity: 0.6, depthWrite: false })); croof.rotation.z = Math.PI / 2; croof.rotation.x = Math.PI / 2 + Math.PI / 6; croof.scale.set(1, 1, 0.5); croof.position.y = 5.0; cottage.add(croof);
  const coins = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0xf2c230, metalness: 0.7, roughness: 0.3 })); m.visible = false; scene.add(m); m.userData.v = V3(Math.cos(n * 0.9) * 3, 6 + (n % 3) * 2, Math.sin(n * 0.9) * 3); coins.push(m); }
  const costLbl = L('€€€€€', [10, 8, 2], 2.6, { color: '#ffd23a' }), budgeLbl = L("WON'T BUDGE", [10, 10.5, 2], 2.0, { color: '#ff6a4a' });

  // ---------------- power, turbines, visitors ----------------
  const pylons = []; for (let k = 0; k < 7; k++) { const g = new THREE.Group(); g.position.set(-210 + k * 26, 0, -170 + k * 18); scene.add(g);
    kit.rod(g, [-2, 0, 0], [0, 18, 0], 0.4, 0x8a8f96); kit.rod(g, [2, 0, 0], [0, 18, 0], 0.4, 0x8a8f96); kit.box(g, [8, 0.4, 0.4], 0x8a8f96, [0, 15, 0]); g.visible = false; pylons.push(g); }
  const noPow = L('NO ELECTRICITY', [-4, 16, 4], 2.6, { color: '#ff6a4a' });
  const turbines = []; for (let k = 0; k < 7; k++) { const a = k * 0.9 + 2.2, r = 70 + (k % 3) * 18; const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 10); scene.add(g);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.3, 40, 12), kit.mat(0xf4f4f2)); tw.position.y = 20; tw.castShadow = true; g.add(tw);
    const hub = new THREE.Group(); hub.position.y = 40; g.add(hub); kit.box(hub, [1.6, 1.6, 3.6], 0xf4f4f2, [0, -0.8, -1.2]);
    const rot = new THREE.Group(); rot.position.z = 0.8; hub.add(rot); for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 15, 0.3), kit.mat(0xf4f4f2)); bl.geometry.translate(0, 7.5, 0); bl.rotation.z = b * Math.PI * 2 / 3; rot.add(bl); }
    hub.lookAt(0, 40, 0); g.userData = { rot, d: k * 0.35 }; g.visible = false; turbines.push(g); }
  const stillLbl = L('STILL NO POWER', [0, 18, 2], 2.6, { color: '#ffb3a6' });
  const hikers = []; for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; hikers.push(p); }
  const flashes = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m); flashes.push(m); }
  const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), kit.mat(0x6f695f)); pebble.visible = false; scene.add(pebble);
  const bpLbl = L('BULLETPROOF', [-1.7, 7.2, 4], 1.6, { color: '#6fd3ff' });
  // pool
  const poolRock = boulder(6, [15, 0.6, 6], [1.3, 0.25, 1.1], 5, 0x9c968a);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.2, 28), new THREE.MeshStandardMaterial({ color: 0x3fa7d6, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.9 })); water.scale.set(1.2, 1, 0.9); water.position.set(15, 2.3, 6); scene.add(water); water.visible = false;
  const poolLbl = L('ROCK POOL', [15, 6, 6], 2.0, { color: '#6fd3ff' });
  // museum, finale
  const museum = new THREE.Group(); museum.position.set(6, 0, 7); scene.add(museum); museum.visible = false;
  kit.box(museum, [0.2, 2.2, 0.2], 0x6b4a2e, [0, 0, 0]);
  const mC = document.createElement('canvas'); mC.width = 256; mC.height = 96; const mg = mC.getContext('2d'); mg.fillStyle = '#2b5a3a'; mg.fillRect(0, 0, 256, 96); mg.fillStyle = '#fffaf0'; mg.font = '900 54px sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText('MUSEU', 128, 50);
  const mT = new THREE.CanvasTexture(mC); mT.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), new THREE.MeshBasicMaterial({ map: mT, side: THREE.DoubleSide })); sign.position.y = 2.6; museum.add(sign);
  const lbl1974 = L('1974', [0, 17, 0], 4);
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const knockB = B('Knock knock!', [0, 0, 0], 0.9), ouchB = B('Ouch.', [0, 0, 0], 0.9), nextB = B('Next?', [0, 0, 0], 1.5);
  const stars = []; for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), new THREE.MeshBasicMaterial({ color: 0xffd23a })); m.visible = false; scene.add(m); stars.push(m); }
  const title = L('CASA DO PENEDO', [0, 0, 0], 3.2), sub = L('Fafe, Portugal · 1974', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const roofTop = V3(0, 12.7, -2.2);
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(-50, 110, 90);
    setGolden(prog(t, T0(15) - 0.2, 1.6));
    // bulldozer + cottage
    dozer.visible = t >= T0(1) && t < T0(4) + 1.6;
    if (dozer.visible) { const k = prog(t, T0(1) + 0.2, 2.0, ease.out), back = prog(t, T0(4) + 0.2, 1.4, ease.in);
      dozer.position.set(lerp(34, 13.6, k) + back * 20, 0, lerp(8, -1.4, k)); dozer.rotation.y = 0;
      if (t >= T0(3) && t < T0(4)) { dozer.position.x += Math.sin(t * 40) * 0.12; dozer.rotation.z = Math.sin(t * 33) * 0.02; } }
    cottage.visible = t >= T0(1) + 1.5 && t < T0(4) + 0.6; if (cottage.visible) { const up = prog(t, T0(1) + 1.5, 0.6, ease.back), dn = prog(t, T0(4) + 0.2, 0.3, ease.in); cottage.scale.setScalar(Math.max(0.01, up * (1 - dn))); cottage.position.set(0, 0, 0.5); }
    coins.forEach((m, n) => { const u = t - T0(3) - 1.2 - (n % 4) * 0.25; m.visible = u > 0 && u < 1.4 && t < T0(4); if (!m.visible) return; m.position.set(9.5 + m.userData.v.x * u, 3 + m.userData.v.y * u - 9 * u * u, -1 + m.userData.v.z * u); m.rotation.set(u * 9, u * 7, 0); });
    show(costLbl, t, T0(3) + 1.3, T0(4)); show(budgeLbl, t, T0(3) + 0.4, T0(4));
    // S5 rocks glow
    rocks.forEach((m, n) => { const u = t - (T0(5) + 0.4 + n * 0.75); m.material.emissiveIntensity = t >= T0(5) && t < T0(6) && u > 0 ? 0.35 * Math.max(0, 1 - u * 0.6) + 0.08 : 0; show(rockLbls[n], t, T0(5) + 0.4 + n * 0.75, T0(6)); });
    // S6 infill
    const ink = t < T0(6) ? 0 : prog(t, T0(6) + 0.3, 1.2, ease.out); infill.visible = ink > 0.01; infill.position.y = (1 - ink) * 9; frontW.material.opacity = 1;
    door.visible = t >= T0(6) + 1.6; if (door.visible) pop(door, t, T0(6) + 1.6);
    wins.forEach((g, n) => { g.visible = t >= T0(6) + 2.0 + n * 0.3; if (g.visible) pop(g, t, T0(6) + 2.0 + n * 0.3); const thick = t >= T0(11) ? prog(t, T0(11) + 0.3, 0.6, ease.back) : 0; g.userData.gl.scale.z = 1 + thick * 2.5; });
    winM.color.setHex(t >= T0(11) + 0.3 ? 0x2b5c7a : 0x2a3a4a);
    winM.emissiveIntensity = t >= T0(8) ? 0.6 * prog(t, T0(8) + 0.5, 1.0) * (t < T0(9) + 1 || t > T0(14) ? 1 : 0.6) : 0;
    // S7 pylons
    pylons.forEach((g, k) => { g.visible = t >= T0(7) && t < T0(8); if (g.visible) pop(g, t, T0(7) + 0.2 + k * 0.15); });
    show(noPow, t, T0(7) + 1.8, T0(8));
    // S8 chimney + smoke
    chimney.visible = t >= T0(6) + 2.2;
    smoke.forEach((m, n) => { const u = ((t - T0(8)) * 0.5 + n / 8) % 1; m.visible = t >= T0(8) + 0.3; if (!m.visible) return; m.position.set(3.2 + u * 2, 12.6 + u * 6, -2.6 - u * 1.5); m.scale.setScalar(0.6 + u * 1.8); m.material.opacity = 0.65 * (1 - u); });
    // S9 turbines
    turbines.forEach(g => { const k = t < T0(9) ? 0 : prog(t, T0(9) + 0.3 + g.userData.d, 0.9, ease.out); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); g.userData.rot.rotation.z = t * 1.6 + g.userData.d; });
    show(stillLbl, t, T0(9) + 2.6, T0(10));
    // S10 hikers + flashes
    hikers.forEach((p, n) => { p.visible = t >= T0(10) && t < T0(11) + 1; if (!p.visible) return; const u = clamp((t - T0(10)) * 0.18 + n * 0.08, 0, 0.92); p.position.set(lerp(22, 4, u) + (n % 3 - 1) * 1.2, 0, lerp(38, 8, u) + (n % 2) * 1.2); p.rotation.y = Math.PI + 0.55; });
    flashes.forEach((m, n) => { const u = (t - T0(10) - 1.5 - n * 0.7); m.visible = u > 0 && u < 0.12 && t < T0(11); if (m.visible) { const p = hikers[n * 2].position; m.position.set(p.x - 0.4, 1.6, p.z - 0.4); } });
    // S11 pebble bounce + label
    pebble.visible = t >= T0(11) + 1.0 && t < T0(12); if (pebble.visible) { const u = t - T0(11) - 1.0; const hit = 0.5; if (u < hit) pebble.position.set(lerp(-6, -1.7, u / hit), 1.6 + Math.sin(u / hit * Math.PI) * 2.6 + (u / hit) * 0.5, lerp(12, 3.2, u / hit)); else { const v = u - hit; pebble.position.set(-1.7 - v * 2, Math.max(0.25, 2.1 + v * 3 - 9 * v * v), 3.2 + v * 4); } pebble.rotation.set(u * 9, u * 5, 0); }
    show(bpLbl, t, T0(11) + 1.6, T0(12));
    // S12 pool
    const pk = t < T0(12) ? 0 : prog(t, T0(12) + 1.0, 1.4, ease.out); water.visible = pk > 0.01; water.scale.set(1.2 * Math.max(0.05, pk), 1, 0.9 * Math.max(0.05, pk));
    show(poolLbl, t, T0(12) + 1.8, T0(13));
    // S14 museum + 1974
    museum.visible = t >= T0(14) + 1.6; if (museum.visible) pop(museum, t, T0(14) + 1.6);
    show(lbl1974, t, T0(14) + 0.6, T0(15));
    // Gus
    gus.visible = false; stars.forEach(s => s.visible = false);
    if (t < T0(1)) { gus.visible = true; gus.position.set(7.4, 7.0, -1.2); gus.rotation.set(0, 0.6 + Math.sin(t * 1.5) * 0.3, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(14)) { gus.visible = true; const k = prog(t, T0(13), 1.8, ease.inOut); gus.position.set(lerp(5, -2.6, k), 0, lerp(6.5, 3.9, k)); gus.rotation.set(0, Math.PI - 0.3 + k * 0.3, 0); gus.position.y = Math.abs(Math.sin(t * 9)) * 0.1 * (k < 1);
      const peck = t > T0(13) + 2.2 ? Math.max(0, Math.sin((t - T0(13) - 2.2) * 14)) * (t < T0(13) + 3.0) : 0; gus.rotation.z = peck * 0.5; gus.userData.flap(t, false);
      if (t > T0(13) + 3.0) stars.forEach((s, n) => { s.visible = true; const a = t * 4 + n * 1.26; s.position.set(gus.position.x + Math.cos(a) * 0.7, 1.9, gus.position.z + Math.sin(a) * 0.7); }); }
    else if (t >= T0(16) - 0.3) { gus.visible = true; const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(roofTop).add(V3(lerp(-8, 0, k), lerp(5, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); }
    knockB.position.copy(gus.position).add(V3(0.3, 2.0, 0.3)); show(knockB, t, T0(13) + 1.0, T0(13) + 2.8);
    ouchB.position.copy(gus.position).add(V3(0.3, 2.0, 0.3)); show(ouchB, t, T0(13) + 3.0, T0(14));
    nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [2, 0, -1], radius: 11, radius2: 28, height: 3, height2: 10, a0: -2.5, a1: 0.6, lookY: 5 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, -1], radius: 26, radius2: 17, height: 6, height2: 9, a0: 1.88, a1: -0.58, lookY: 4 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [14, 6, 20], look: [7, 3, 0] }, to: { pos: [10, 5, 13], look: [8, 3, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [8, 0, -1], radius: 18, radius2: 12, height: 3, height2: 5, a0: 2.21, a1: 0.19, lookY: 3 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, -1], radius: 30, radius2: 21, height: 8, height2: 12, a0: 1.67, a1: -1.37, lookY: 5 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, -2], radius: 28, radius2: 21, height: 10, height2: 15, a0: -1.98, a1: 1.78, lookY: 6 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-15, 3, 15], look: [0, 3.5, 1] }, to: { pos: [11, 4, 12], look: [0, 3.5, 1] }, push: 0 })
    .add({ t0: T0(7), from: { pos: [22, 6, 28], look: [-40, 8, -60] }, to: { pos: [-16, 11, 24], look: [-60, 6, -80] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [2, 0, -2], radius: 22, radius2: 14, height: 17, height2: 13, a0: 1.69, a1: -1.50, lookY: 11 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, -4], radius: 46, radius2: 30, height: 12, height2: 20, a0: 1.21, a1: -1.40, lookY: 10 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [21, 5, 17], look: [6, 3, 8] }, to: { pos: [5, 4, 21], look: [0, 3, 2] }, push: 0 })
    .add({ t0: T0(11), from: { pos: [-11, 3, 13], look: [-1.7, 3.1, 2.9] }, to: { pos: [1, 3.6, 8], look: [-1.7, 3.1, 2.9] }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [15, 0, 6], radius: 16, radius2: 10, height: 13, height2: 7, a0: -0.7, a1: 2.6, lookY: 1 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [12, 2.6, 10], look: [0, 1.4, 4] }, to: { pos: [-3, 1.9, 9.5], look: [-2.4, 1.2, 3.8] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [2, 0, 0], radius: 24, radius2: 16, height: 5, height2: 10, a0: -1.7, a1: 1.6, lookY: 5 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, -1], radius: 34, radius2: 27, height: 8, height2: 12, a0: 0.8, a1: -0.6, lookY: 6 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [roofTop.x, roofTop.y + 0.6, roofTop.z], radius: 9, radius2: 5.5, height: 2.5, height2: 1.6, a0: -0.76, a1: 4.17, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(3) + 0.4, T0(4) + 0.2, T0(6) + 1.6, T0(7) + 1.8, T0(9) + 2.6, T0(11) + 1.5, T0(12) + 1.0, T0(13) + 3.0, at(/^1974/), T0(15) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.5, T0(3) + 0.4, T0(3) + 1.3, T0(5) + 0.4, T0(5) + 1.15, T0(5) + 1.9, T0(5) + 2.65, T0(6) + 1.6, T0(6) + 2.0, T0(6) + 2.3, T0(6) + 2.6, T0(7) + 1.8, T0(9) + 2.6, T0(11) + 1.5, T0(11) + 1.6, T0(12) + 1.8, T0(13) + 1.0, T0(13) + 3.0, T0(14) + 0.6, T0(14) + 1.6, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 2.0, type: 'thud' }, { t: T0(6) + 1.4, type: 'thud' }, { t: T0(13) + 2.3, type: 'thud' }, { t: T0(14) + 0.6, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

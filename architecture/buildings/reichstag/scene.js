// Reichstag, Berlin — scene + shot list. One block per script sentence. Units: metres.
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
  camera.near = 0.05; camera.far = Math.max(camera.far, 5000); camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 800 }); sun.shadow.camera.updateProjectionMatrix();
  const W = 137, DP = 97, H = 30, DR = 20, DSY = 1.18;   // footprint, cornice height, dome radius, dome vertical stretch

  // ---------------- Berlin ----------------
  kit.plane(scene, [6000, 6000], 0x8fae6a, [0, -0.05, 0]);
  kit.plane(scene, [190, 60], 0xcfc8b6, [0, 0.0, 85]);
  kit.water(scene, [3000, 50], [0, -0.4, -150]);
  kit.city(scene, [-900, -900, 900, -190], { seed: 61, minH: 14, maxH: 45, cell: 32, fill: 0.75 });
  kit.city(scene, [-900, 180, 900, 900], { seed: 62, minH: 14, maxH: 40, cell: 32, fill: 0.7 });
  kit.city(scene, [160, -150, 900, 160], { seed: 63, minH: 14, maxH: 40, cell: 32, fill: 0.6 });
  for (let k = 0; k < 14; k++) { kit.tree(scene, [-180 + k * 0, 0, -120 + k * 20], 1.6); }
  for (let k = 0; k < 10; k++) kit.tree(scene, [-90 + k * 20, 0, 125], 1.5);
  const LAMP = V3(30, 0, 92); kit.rod(scene, LAMP.clone(), LAMP.clone().add(V3(0, 5, 0)), 0.15, 0x23272c); kit.box(scene, [0.8, 1, 0.8], 0x23272c, [LAMP.x, 5, LAMP.z]);

  // ---------------- stone texture ----------------
  const sC = document.createElement('canvas'); sC.width = 512; sC.height = 256; const sg = sC.getContext('2d');
  sg.fillStyle = '#d6cbb0'; sg.fillRect(0, 0, 512, 256); sg.fillStyle = '#c4b896'; for (let y = 0; y < 256; y += 16) sg.fillRect(0, y, 512, 2);
  for (const y of [40, 150]) for (let x = 10; x < 512; x += 42) { sg.fillStyle = '#3e4148'; sg.fillRect(x, y, 18, 50); sg.beginPath(); sg.arc(x + 9, y, 9, Math.PI, 0); sg.fill(); }
  const sT = new THREE.CanvasTexture(sC); sT.colorSpace = THREE.SRGBColorSpace; sT.wrapS = sT.wrapT = THREE.RepeatWrapping;
  const smats = [];
  const stoneM = (rx, ry) => { const t = sT.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, color: 0xffffff, transparent: true }); smats.push(m); return m; };
  const sbox = (parent, [w, h, d], [x, y, z]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneM(Math.max(1, Math.max(w, d) / 40), Math.max(1, h / 18))); o.position.set(x, y + h / 2, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };

  // ---------------- the building ----------------
  const bld = new THREE.Group(); scene.add(bld);
  const bodyG = new THREE.Group(); bld.add(bodyG);
  const front = sbox(bodyG, [W, H, 6], [0, 0, DP / 2 - 3]);
  sbox(bodyG, [W, H, 6], [0, 0, -DP / 2 + 3]); sbox(bodyG, [6, H, DP], [-W / 2 + 3, 0, 0]); sbox(bodyG, [6, H, DP], [W / 2 - 3, 0, 0]);
  // roof with a hole in the middle
  const roofM = kit.mat(0x7a7f86); const hole = DR + 1;
  const rbox = (w, d, x, z) => { const o = kit.box(bodyG, [w, 1.2, d], 0x7a7f86, [x, H, z]); return o; };
  rbox(W, (DP - 2 * hole) / 2, 0, hole + (DP / 2 - hole) / 2); rbox(W, (DP - 2 * hole) / 2, 0, -hole - (DP / 2 - hole) / 2);
  rbox((W - 2 * hole) / 2, 2 * hole, hole + (W / 2 - hole) / 2, 0); rbox((W - 2 * hole) / 2, 2 * hole, -hole - (W / 2 - hole) / 2, 0);
  const towers = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => { const g = new THREE.Group(); g.position.set(sx * (W / 2 - 8), 0, sz * (DP / 2 - 8)); bodyG.add(g); sbox(g, [22, 40, 22], [0, 0, 0]); kit.box(g, [23, 1.5, 23], 0x9a8f78, [0, 40, 0]); return g; });
  // portico
  const portico = new THREE.Group(); portico.position.set(0, 0, DP / 2 + 5); bodyG.add(portico);
  sbox(portico, [44, 4, 10], [0, 0, 0]);
  for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 22, 14), kit.mat(0xe0d6bc)); c.position.set(-17.5 + k * 7, 15, 3); c.castShadow = true; portico.add(c); }
  sbox(portico, [46, 4, 10], [0, 26, 0]);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 46, 3), kit.mat(0xd6cbb0)); ped.rotation.z = Math.PI / 2; ped.scale.set(1, 1, 8); ped.rotation.y = 0; ped.position.set(0, 31.5, 0); portico.add(ped);
  const pedTri = new THREE.Shape(); pedTri.moveTo(-23, 0); pedTri.lineTo(23, 0); pedTri.lineTo(0, 7); pedTri.lineTo(-23, 0);
  portico.remove(ped); const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(pedTri, { depth: 9, bevelEnabled: false }), kit.mat(0xd6cbb0)); pm.position.set(0, 30, -4.5); pm.castShadow = true; portico.add(pm);
  // old Wallot dome
  const oldDome = new THREE.Group(); oldDome.position.y = H; bld.add(oldDome);
  sbox(oldDome, [34, 6, 34], [0, 0, 0]);
  const od = new THREE.Mesh(new THREE.CylinderGeometry(5, 17, 16, 4, 1, false), new THREE.MeshStandardMaterial({ color: 0x6f8a92, metalness: 0.5, roughness: 0.35, transparent: true, opacity: 0.9 })); od.rotation.y = Math.PI / 4; od.position.y = 14; oldDome.add(od);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; kit.rod(oldDome, V3(Math.sin(a) * 17, 6, Math.cos(a) * 17), V3(Math.sin(a) * 5, 22, Math.cos(a) * 5), 0.35, 0x2b2f35); }
  const lant = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3, 5, 8), kit.mat(0x2b2f35)); lant.position.y = 24.5; oldDome.add(lant);
  const crownB = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), kit.mat(0xd8b04a)); crownB.position.y = 28; oldDome.add(crownB);
  // fire
  const flames = []; for (let n = 0; n < 36; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(3 + (n % 3), 10 + (n % 4) * 3, 7), new THREE.MeshBasicMaterial({ color: n % 3 ? 0xff8a2a : 0xffd23a, transparent: true, opacity: 0.9 })); m.position.set(-55 + (n * 37) % 110, H + 4, -35 + (n * 23) % 70); m.userData.p = m.position.clone(); m.visible = false; scene.add(m); flames.push(m); }
  const smoke = []; for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(9, 10, 8), new THREE.MeshStandardMaterial({ color: 0x4a4540, transparent: true, opacity: 0.55, depthWrite: false })); m.visible = false; scene.add(m); smoke.push(m); }
  // flags + lawmakers
  const flagC = document.createElement('canvas'); flagC.width = 60; flagC.height = 36; const fg = flagC.getContext('2d'); ['#111111', '#dd0000', '#ffce00'].forEach((c, k) => { fg.fillStyle = c; fg.fillRect(0, k * 12, 60, 12); });
  const flagT = new THREE.CanvasTexture(flagC); flagT.colorSpace = THREE.SRGBColorSpace;
  const flags = towers.map(g => { const f = new THREE.Group(); f.position.set(g.position.x, 41.5, g.position.z); scene.add(f); kit.rod(f, V3(0, 0, 0), V3(0, 9, 0), 0.15, 0xdddddd); const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6, 8, 1), new THREE.MeshStandardMaterial({ map: flagT, side: THREE.DoubleSide })); m.position.set(3, 7, 0); f.add(m); f.userData.m = m; f.visible = false; return f; });
  const crowdG = new THREE.Group(); scene.add(crowdG); kit.crowd(crowdG, 60, [-60, 66, 60, 108], 0, 9); crowdG.children.forEach(p => p.scale.setScalar(1.6)); crowdG.visible = false;
  // wrap
  const wrapM = new THREE.MeshStandardMaterial({ color: 0xc9d2da, metalness: 0.6, roughness: 0.35 });
  const wrapG = new THREE.Group(); scene.add(wrapG); wrapG.visible = false;
  const wbox = (w, h, d, x, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wrapM); o.position.set(x, h / 2, z); o.castShadow = true; wrapG.add(o); return o; };
  wbox(W + 1.2, H + 1.8, DP + 1.2, 0, 0); towers.forEach(g => wbox(23.2, 41.8, 23.2, g.position.x, g.position.z)); wbox(46, 38, 12, 0, DP / 2 + 5);
  for (let k = 0; k < 30; k++) { const x = -W / 2 + k * (W / 29); kit.box(wrapG, [0.35, H + 1.9, 0.35], 0x3a5fa8, [x, 0, DP / 2 + 0.7]); }
  // interior: chamber, graffiti wall, haze
  const inner = new THREE.Group(); scene.add(inner); inner.visible = false;
  kit.box(inner, [40, 1, 40], 0x8a8f96, [0, 0.5, 0]);
  for (let r = 0; r < 6; r++) for (let k = 0; k < 14; k++) { const a = -1.2 + k / 13 * 2.4; const R = 8 + r * 2.2; const s = kit.box(inner, [1.6, 0.9, 1.2], 0x3a5fd0, [Math.sin(a) * R, 1 + r * 0.6, Math.cos(a) * R - 6]); s.rotation.y = a; }
  const eagle = kit.box(inner, [8, 6, 0.5], 0x9aa0a8, [0, 6, -12]);
  const gC = document.createElement('canvas'); gC.width = 512; gC.height = 256; const gg = gC.getContext('2d'); gg.fillStyle = '#b8ab8c'; gg.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 9; k++) { gg.fillStyle = `rgba(30,22,15,${0.25 + (k % 3) * 0.15})`; gg.beginPath(); gg.ellipse(40 + k * 55, 60 + (k * 37) % 120, 40, 60, k, 0, 7); gg.fill(); }
  gg.font = 'bold 34px sans-serif'; gg.fillStyle = '#2a2a2a'; ['ДА', 'ИВАН', '1945', 'МОСКВА'].forEach((s, k) => { gg.save(); gg.translate(60 + k * 115, 120 + (k % 2) * 70); gg.rotate(-0.15 + k * 0.1); gg.fillText(s === '1945' ? '§§§' : s, 0, 0); gg.restore(); });
  const gT = new THREE.CanvasTexture(gC); gT.colorSpace = THREE.SRGBColorSpace;
  const gWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 18), new THREE.MeshStandardMaterial({ map: gT })); gWall.position.set(0, 9, -21); scene.add(gWall); gWall.visible = false;
  const hazeM = new THREE.MeshBasicMaterial({ color: 0x2a2a30, transparent: true, opacity: 0, depthWrite: false });
  const haze = new THREE.Mesh(new THREE.BoxGeometry(41, 28, 41), hazeM); haze.position.y = 15; scene.add(haze); haze.visible = false;

  // ---------------- new glass dome ----------------
  const dome = new THREE.Group(); dome.position.y = H + 0.6; scene.add(dome); dome.visible = false;
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe2f0, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(DR, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), glassM); shell.scale.y = DSY; dome.add(shell);
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xd9dee4, metalness: 0.7, roughness: 0.3 });
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const pts = []; for (let j = 0; j <= 16; j++) { const ph = j / 16 * Math.PI / 2 * 0.93; pts.push(V3(Math.sin(a) * Math.cos(ph) * DR, Math.sin(ph) * DR * DSY, Math.cos(a) * Math.cos(ph) * DR)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.18, 5), ribMat); dome.add(m); }
  for (let j = 1; j < 9; j++) { const ph = j / 9 * Math.PI / 2 * 0.93; const m = new THREE.Mesh(new THREE.TorusGeometry(Math.cos(ph) * DR, 0.15, 5, 48), ribMat); m.rotation.x = Math.PI / 2; m.position.y = Math.sin(ph) * DR * DSY; dome.add(m); }
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(Math.cos(Math.PI / 2 * 0.93) * DR + 0.2, 0.35, 6, 32), ribMat); topRing.rotation.x = Math.PI / 2; topRing.position.y = Math.sin(Math.PI / 2 * 0.93) * DR * DSY; dome.add(topRing);
  const DTOP = H + 0.6 + topRing.position.y;
  // spiral ramps + walkers
  const ramps = new THREE.Group(); dome.add(ramps);
  const ramp = (off) => { const pts = []; for (let j = 0; j <= 80; j++) { const u = j / 80; const y = 1 + u * DR * DSY * 0.82; const ph = Math.asin(Math.min(0.99, y / (DR * DSY))); const r = Math.cos(ph) * DR - 1.6; const a = off + u * Math.PI * 2 * 1.1; pts.push(V3(Math.sin(a) * r, y, Math.cos(a) * r)); }
    const c = new THREE.CatmullRomCurve3(pts); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 160, 0.6, 5), kit.mat(0xe8ecf0)); m.scale.y = 0.6; ramps.add(m); return c; };
  const rampC = [ramp(0), ramp(Math.PI)];
  const walkers = []; for (let k = 0; k < 26; k++) { const p = kit.person(dome, [0, 0, 0], 0.9); p.visible = false; walkers.push(p); }
  // mirror cone
  const mC = document.createElement('canvas'); mC.width = 256; mC.height = 256; const mg = mC.getContext('2d'); mg.fillStyle = '#5b6670'; mg.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 170 + ((x * 7 + y * 13) % 5) * 17; mg.fillStyle = `rgb(${v},${v + 8},${v + 16})`; mg.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); }
  const mT = new THREE.CanvasTexture(mC); mT.colorSpace = THREE.SRGBColorSpace; mT.wrapS = mT.wrapT = THREE.RepeatWrapping; mT.repeat.set(4, 2);
  const coneM = new THREE.MeshStandardMaterial({ map: mT, metalness: 0.85, roughness: 0.15, emissive: 0xffffff, emissiveMap: mT, emissiveIntensity: 0.15 });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(8, 1.4, 22, 32, 1, true), coneM); cone.material.side = THREE.DoubleSide; cone.position.y = -4 + 11; dome.add(cone); cone.visible = false;
  const CONE_C = V3(0, H + 0.6 + 7, 0);
  const beams = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 40, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); beams.push(m); }
  const airA = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 8), new THREE.MeshBasicMaterial({ color: 0xff9a5a, transparent: true, opacity: 0.9 })); m.visible = false; scene.add(m); airA.push(m); }
  // sun shield
  const shield = new THREE.Group(); dome.add(shield); shield.visible = false;
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(DR * 0.82, DR * 0.82, 12, 24, 1, true, -0.6, 1.2), new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })); sh.position.y = 14; shield.add(sh);
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe066 })); scene.add(sunBall); sunBall.visible = false;
  // labels
  const l1894 = L('1894', [0, 72, 30], 16), l1933 = L('1933', [0, 80, 20], 18, { color: '#ff8a6a' }), l1960 = L('1960s', [0, 58, 40], 14), noDome = L('NO DOME', [0, 46, 40], 10, { color: '#ffb07a' });
  const l1995 = L('1995', [0, 74, 40], 16), l5m = L('5 MILLION VISITORS', [0, 62, 70], 9, { color: '#ffd23a' }), reunL = L('REUNIFIED!', [0, 64, 60], 12, { color: '#ffd23a' });
  const scorchL = L('SCORCH MARKS KEPT', [0, 21, -20], 5, { color: '#ffb07a' }), darkL = L('DARK + STUFFY', [0, 36, 0], 8, { color: '#9fb0c0' });
  const l1999 = L('1999', [0, 70, 0], 14), mirL = L('MIRRORS', [0, H + 22, 10], 5, { color: '#cfe8ff' }), chimL = L('CHIMNEY', [0, DTOP + 6, 0], 6, { color: '#ffb07a' }), shieldL = L('SUN SHIELD', [0, H + 30, 0], 6, { color: '#ffd23a' }), peopleL = L('THE PEOPLE ON TOP', [0, DTOP + 9, 0], 7, { color: '#ffd23a' });
  // Gus + friends
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const twins = []; for (let k = 0; k < 10; k++) { const p = kit.pigeon(scene, 1.4); p.visible = false; twins.push(p); }
  const hiB = B('Hi! Hi! Hi!', [0, 0, 0], 2.4), dizzyB = B('@_@', [0, 0, 0], 2.4), nextB = B('Next?', [0, 0, 0], 1.6);
  const title = L('REICHSTAG', [0, 0, 0], 2.8), sub = L('Berlin · 1999', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const DARK = new THREE.Color(0x2b2724), WHITE = new THREE.Color(0xffffff);
  on(t => {
    const gk = prog(t, T0(16) - 0.2, 1.6); setGolden(gk); hemi.intensity = 1.5 - 0.5 * gk; sun.intensity = 2.6;
    sun.target.position.set(0, 20, 0); sun.position.set(180, 260, 240);
    // S1 rise
    const rise = t < T0(1) ? 1 : prog(t, T0(1) + 0.2, 1.4, ease.out); bld.scale.set(1, Math.max(0.02, rise), 1);
    // scorch tint
    const burn = t >= T0(3) + 0.6 ? prog(t, T0(3) + 0.6, 1.5) * (1 - prog(t, T0(4) + 0.3, 1.2) * 0.7) : 0;
    smats.forEach(m => m.color.copy(WHITE).lerp(DARK, burn));
    // old dome: gone after the fire
    const coll = prog(t, T0(3) + 1.2, 1.4, ease.in); oldDome.visible = t < T0(4); oldDome.scale.set(1, Math.max(0.01, 1 - coll), 1); oldDome.rotation.z = coll * 0.25;
    flames.forEach((m, n) => { m.visible = t >= T0(3) + 0.3 && t < T0(4) + 0.3; if (!m.visible) return; m.position.copy(m.userData.p); m.position.y += Math.sin(t * 9 + n) * 1.5; m.scale.set(1, 1 + Math.sin(t * 13 + n * 1.7) * 0.3, 1); });
    smoke.forEach((m, n) => { const u = ((t * 0.25) + n / 18) % 1; m.visible = t >= T0(3) + 0.3 && t < T0(4) + 0.6; m.position.set(-55 + (n * 37) % 110 + u * 25, H + 10 + u * 60, -30 + (n * 23) % 60); m.scale.setScalar(0.6 + u * 1.6); m.material.opacity = 0.55 * (1 - u); });
    // flags / crowds
    flags.forEach((f, k) => { f.visible = t >= T0(5) + 0.3 + k * 0.15; if (f.visible) { pop(f, t, T0(5) + 0.3 + k * 0.15); const pa = f.userData.m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 1.2 + t * 6) * 0.3 * (pa.getX(i) + 3) / 6); pa.needsUpdate = true; } });
    crowdG.visible = (t >= T0(5) && t < T0(7)) || t >= T0(16);
    // wrap
    const wk = t >= T0(6) && t < T0(7) + 0.2 ? prog(t, T0(6) + 0.2, 1.4, ease.out) : 0; wrapG.visible = wk > 0.01;
    if (wrapG.visible) { wrapG.scale.set(1, wk, 1); wrapG.position.y = (1 - wk) * 46; }
    // interior reveal
    const xr = t >= T0(7) && t < T0(13);
    smats.forEach(m => { m.opacity = 1; m.depthWrite = true; }); front.material.opacity = xr ? 0.15 : 1; front.material.depthWrite = !xr;
    portico.visible = !xr || t >= T0(9) + 0.8;
    inner.visible = t >= T0(7); gWall.visible = t >= T0(7) && t < T0(9) + 0.8;
    haze.visible = t >= T0(8) && t < T0(10); hazeM.opacity = t < T0(9) ? 0.55 * prog(t, T0(8) + 0.2, 1.0) : 0.55 * (1 - prog(t, T0(10) - 1.4, 1.2));
    // dome
    const dk = t < T0(9) ? 0 : prog(t, T0(9) + 0.3, 1.6, ease.out); dome.visible = dk > 0.01; dome.scale.set(1, Math.max(0.01, dk), 1);
    cone.visible = t >= T0(10) - 0.2 || t >= T0(9) + 1.5; if (cone.visible) { const ck = prog(t, T0(9) + 1.5, 1.0, ease.out); cone.scale.set(ck, Math.max(0.01, ck), ck); }
    coneM.emissiveIntensity = 0.15 + (t >= T0(10) && t < T0(11) ? 0.5 * prog(t, T0(10) + 0.5, 0.8) : 0) + gk * 0.3; mT.offset.x = t * 0.01;
    beams.forEach((m, k) => { const on1 = t >= T0(10) + 0.5 && t < T0(11) + 0.3; m.material.opacity = on1 ? 0.35 * prog(t, T0(10) + 0.5, 0.8) : 0; const a = k / 6 * Math.PI * 2;
      m.position.set(Math.sin(a) * 3, H + 4, Math.cos(a) * 3); m.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); m.scale.set(1, 1, 1); });
    airA.forEach((m, k) => { m.visible = t >= T0(11) + 0.3 && t < T0(12); if (!m.visible) return; const u = ((t - T0(11)) * 0.6 + k / 10) % 1; const a = k * 2.4; const r = lerp(6, 1.2, u * 0.6); m.position.set(Math.sin(a) * r, lerp(5, DTOP + 8, u), Math.cos(a) * r); m.material.color.setHex(u < 0.5 ? 0xff9a5a : 0xbfc4ca); m.material.opacity = 0.9 * Math.sin(u * Math.PI); });
    shield.visible = t >= T0(12) && t < T0(13) + 0.5 || (t >= T0(13) && t < T0(16)); const sa = t >= T0(12) ? (t - T0(12)) * 0.35 : 0; shield.rotation.y = 0.6 + sa;
    sunBall.visible = t >= T0(12) && t < T0(13); sunBall.position.set(Math.sin(0.6 + sa) * 160, 120, Math.cos(0.6 + sa) * 160);
    ramps.visible = dk > 0.5 && !(t >= T0(13) && t < T0(16)); walkers.forEach((p, k) => { p.visible = t >= T0(16); if (!p.visible) return; const u = ((t - T0(16)) * 0.025 + k / 26) % 1; const pos = rampC[k % 2].getPointAt(u); p.position.copy(pos).add(V3(0, 0.6, 0)); });
    // labels
    show(l1894, t, 0.5, T0(1)); show(l1933, t, T0(3) + 0.3, T0(4)); show(l1960, t, T0(4) + 0.4, T0(5)); show(noDome, t, T0(4) + 1.4, T0(5));
    show(reunL, t, T0(5) + 0.6, T0(6)); show(l1995, t, T0(6) + 0.5, T0(6) + D(6) * 0.5); show(l5m, t, T0(6) + D(6) * 0.5, T0(7));
    show(scorchL, t, T0(7) + D(7) * 0.5, T0(8)); show(darkL, t, T0(8) + 0.6, T0(9)); show(l1999, t, T0(9) + 0.4, T0(10)); show(mirL, t, T0(10) + 0.6, T0(11));
    show(chimL, t, T0(11) + 0.6, T0(12)); show(shieldL, t, T0(12) + 0.6, T0(13)); show(peopleL, t, T0(16) + 1.0, T0(17));
    // Gus
    gus.visible = false; twins.forEach(p => p.visible = false);
    const GA = V3(0, H + 12, 0);
    if (t < T0(1)) { gus.visible = true; gus.scale.setScalar(1); gus.position.copy(LAMP).add(V3(0, 5.55, 0)); gus.rotation.set(0, -2.6, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(16)) { gus.visible = true; gus.scale.setScalar(1.4);
      if (t < T0(14)) { gus.position.copy(GA).add(V3(Math.sin(t * 1.5) * 2, Math.sin(t * 3) * 0.5, 9)); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, true); }
      else if (t < T0(15)) { gus.position.copy(GA).add(V3(0, 0, 9)); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, false);
        twins.forEach((p, k) => { const a = (k - 4.5) * 0.32; p.visible = t >= T0(14) + 0.6 + k * 0.12; if (!p.visible) return; pop(p, t, T0(14) + 0.6 + k * 0.12); p.position.set(Math.sin(a) * 6.4, H + 12 + Math.sin(k) * 1.5, Math.cos(a) * 6.4 - 0.8); p.rotation.set(0, a, 0); }); }
      else { const u = t - T0(15); const a = u * 2.6; gus.position.set(Math.sin(a) * 9, H + 12 + Math.sin(u * 5) * 0.8, Math.cos(a) * 9); gus.rotation.set(0, a + Math.PI / 2, Math.sin(u * 7) * 0.3); gus.userData.flap(t, true);
        twins.forEach((p, k) => { const b = a + (k - 4.5) * 0.32; p.visible = true; p.scale.setScalar(1.4); p.position.set(Math.sin(b) * 6.4, H + 12, Math.cos(b) * 6.4); p.rotation.set(0, b, 0); }); } }
    else if (t >= T0(18) - 0.3) { gus.visible = true; gus.scale.setScalar(1); const k = prog(t, T0(18) - 0.3, 1.0, ease.out); const tp = V3(topRing.geometry.parameters.radius, DTOP + 0.35, 0); gus.position.copy(tp).add(V3(lerp(-6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); }
    hiB.position.copy(gus.position).add(V3(0.4, 2.8, 0.8)); show(hiB, t, T0(14) + 1.6, T0(15) + 0.6);
    dizzyB.position.copy(gus.position).add(V3(0.4, 2.8, 0.8)); show(dizzyB, t, T0(15) + D(15) * 0.55, T0(16));
    nextB.position.copy(gus.position).add(V3(0.3, 2.6, 0.3)); show(nextB, t, T0(18) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [LAMP.x, 5.2, LAMP.z], radius: 5, radius2: 34, height: 0.8, height2: 12, a0: -1.0, a1: 0.9, lookY: 3 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 200, radius2: 150, height: 40, height2: 70, a0: 0.2, a1: 1.6, lookY: 20 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [70, 25, 140], look: [0, 30, 0] }, to: { pos: [30, 40, 95], look: [0, 40, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 20, 0], radius: 150, radius2: 120, height: 20, height2: 50, a0: -0.9, a1: 0.8, lookY: 10 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 20, 0], radius: 130, radius2: 110, height: 60, height2: 30, a0: 0.9, a1: -0.4, lookY: 6 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 20, 40], radius: 120, radius2: 90, height: 15, height2: 30, a0: -0.5, a1: 0.9, lookY: 10 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 20, 0], radius: 170, radius2: 130, height: 30, height2: 50, a0: 1.0, a1: -0.9, lookY: 10 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 10, -10], radius: 60, radius2: 44, height: 8, height2: 4, a0: -0.5, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 10, 0], radius: 36, radius2: 26, height: 52, height2: 44, a0: 0.8, a1: -0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, H + 10, 0], radius: 110, radius2: 80, height: 20, height2: 40, a0: -0.8, a1: 0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, H + 6, 0], radius: 40, radius2: 30, height: 14, height2: 6, a0: 0.9, a1: -0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, H + 14, 0], radius: 50, radius2: 36, height: 4, height2: 16, a0: -1.0, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, H + 14, 0], radius: 60, radius2: 44, height: 30, height2: 20, a0: 0.4, a1: 1.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [6, H + 13, 28], look: [0, H + 12, 9] }, to: { pos: [1.5, H + 12.6, 15.5], look: [0, H + 12, 9] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, H + 12, 3], radius: 13, radius2: 10, height: 1.5, height2: 0.5, a0: -0.5, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, H + 12, 0], radius: 16, radius2: 13, height: 3, height2: 5, a0: 0.0, a1: 2.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, H + 10, 0], radius: 55, radius2: 38, height: 24, height2: 12, a0: -0.8, a1: 1.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 230, radius2: 190, height: 40, height2: 50, a0: 1.0, a1: 0.1, lookY: 30 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [topRing.geometry.parameters.radius, DTOP + 0.4, 0], radius: 8, radius2: 5.5, height: 2.4, height2: 1.3, a0: 0.4, a1: 2.6, lookY: 0.3 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); });
  const P = [0.5, T0(3) + 0.3, T0(4) + 0.4, T0(5) + 0.6, T0(6) + 0.5, T0(7) + D(7) * 0.5, T0(8) + 0.6, T0(9) + 0.4, T0(10) + 0.6, T0(11) + 0.6, T0(12) + 0.6, T0(14) + 0.6, T0(15) + D(15) * 0.55, T0(16) + 1.0, T0(17) + 0.6];
  dir.punch(P.map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  P.forEach(t => sfx.push({ t, type: 'pop' })); sfx.push({ t: T0(3) + 1.3, type: 'thud' }, { t: T0(10) + 0.5, type: 'ding' }, { t: T0(18) + 0.6, type: 'pop' });
  for (let k = 0; k < 10; k++) sfx.push({ t: T0(14) + 0.6 + k * 0.12, type: 'pop' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

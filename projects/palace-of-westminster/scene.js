// Palace of Westminster (Elizabeth Tower / Big Ben), London — scene + shot list. One block per script sentence. Units: metres.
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
  Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 1, far: 800 }); sun.shadow.camera.updateProjectionMatrix();
  const STONE = 0xd9c49a, ROOFC = 0x6f7a82, GOLD = 0xe0b84a;
  const TX = 140, TZ = 10;                 // Elizabeth Tower position
  const T = V3(TX, 0, TZ);

  // ---------------- London + Thames ----------------
  kit.plane(scene, [6000, 6000], 0x8fae6a, [0, -0.05, 0]);
  kit.water(scene, [3000, 220], [0, -0.4, 160]);
  kit.plane(scene, [3000, 30], 0xbdb5a5, [0, 0.0, 34]);
  kit.city(scene, [-900, -900, 900, -120], { seed: 31, minH: 14, maxH: 40, cell: 30, fill: 0.75 });
  kit.city(scene, [-900, 290, 900, 900], { seed: 32, minH: 14, maxH: 36, cell: 30, fill: 0.7 });
  const bridge = new THREE.Group(); bridge.position.set(190, 0, 160); scene.add(bridge);
  kit.box(bridge, [26, 2, 240], 0x5f8a6a, [0, 6, 0]); for (let k = 0; k < 7; k++) kit.box(bridge, [22, 6, 6], 0xcfc6b0, [0, 0, -96 + k * 32]);
  const lampP = V3(60, 0, 47);
  kit.rod(scene, lampP.clone(), lampP.clone().add(V3(0, 5, 0)), 0.15, 0x23272c); kit.box(scene, [0.8, 1, 0.8], 0x23272c, [lampP.x, lampP.y + 5, lampP.z]);
  const busC = [0, 1].map(n => kit.car(scene, [0, 0, 0], 0xd9382a, n ? Math.PI / 2 : -Math.PI / 2));
  on(t => busC.forEach((c, n) => { const z = ((n ? -1 : 1) * t * 10 + n * 120) % 240; c.position.set(190 + (n ? -4 : 4), 7, 160 + (z > 120 ? z - 240 : z < -120 ? z + 240 : z)); }));

  // ---------------- Gothic facade texture ----------------
  const gC = document.createElement('canvas'); gC.width = 512; gC.height = 256; const gg = gC.getContext('2d');
  gg.fillStyle = '#d9c49a'; gg.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) { gg.fillStyle = 'rgba(120,95,55,0.35)'; gg.fillRect(x, 0, 3, 256); }
  for (const y of [40, 120, 200]) for (let x = 4; x < 512; x += 32) { gg.fillStyle = '#4a4436'; gg.beginPath(); gg.moveTo(x + 6, y + 40); gg.lineTo(x + 6, y + 10); gg.lineTo(x + 12, y); gg.lineTo(x + 18, y + 10); gg.lineTo(x + 18, y + 40); gg.fill(); }
  const gT = new THREE.CanvasTexture(gC); gT.colorSpace = THREE.SRGBColorSpace; gT.wrapS = gT.wrapT = THREE.RepeatWrapping;
  const facadeM = (rx, ry) => { const t = gT.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0xffc070, emissiveIntensity: 0 }); };
  const fmats = [];
  const gbox = (parent, [w, h, d], [x, y, z]) => { const m = facadeM(Math.max(1, w / 40), Math.max(1, h / 30)); fmats.push(m); const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  // ---------------- new palace ----------------
  const palace = new THREE.Group(); scene.add(palace); palace.visible = false;
  gbox(palace, [250, 24, 18], [0, 0, 18]); gbox(palace, [230, 26, 60], [-5, 0, -20]);
  for (let x = -120; x <= 120; x += 8) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.9, 7, 4), kit.mat(STONE)); p.position.set(x, 27.5, 27.2); palace.add(p); }
  const roofP = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 250, 3), kit.mat(ROOFC)); roofP.rotation.z = Math.PI / 2; roofP.scale.set(1, 1, 0.45); roofP.position.set(0, 28, 18); palace.add(roofP);
  // central spire + Victoria Tower
  gbox(palace, [16, 50, 16], [0, 0, -10]); const cs = new THREE.Mesh(new THREE.ConeGeometry(10, 40, 8), kit.mat(STONE)); cs.position.set(0, 70, -10); palace.add(cs);
  gbox(palace, [26, 86, 26], [-132, 0, -6]); for (const [dx, dz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(1.8, 12, 4), kit.mat(STONE)); p.position.set(-132 + dx, 92, -6 + dz); palace.add(p); }
  // old palace (burning, S0)
  const oldP = new THREE.Group(); scene.add(oldP);
  kit.box(oldP, [180, 18, 50], 0xb8a888, [-20, 0, -5]); kit.box(oldP, [60, 26, 30], 0xa89878, [-60, 0, -20]); const oroof = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 180, 3), kit.mat(0x5a5048)); oroof.rotation.z = Math.PI / 2; oroof.scale.set(1, 1, 0.5); oroof.position.set(-20, 21, -5); oldP.add(oroof);
  const flames = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(3 + (n % 3), 10 + (n % 4) * 3, 7), new THREE.MeshBasicMaterial({ color: n % 3 ? 0xff8a2a : 0xffd23a, transparent: true, opacity: 0.9 })); m.position.set(-100 + (n * 41) % 170, 22, -25 + (n * 17) % 45); m.userData.p = m.position.clone(); scene.add(m); flames.push(m); }
  const smoke = []; for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(9, 10, 8), new THREE.MeshStandardMaterial({ color: 0x55504a, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(m); smoke.push(m); }

  // ---------------- Elizabeth Tower ----------------
  const tower = new THREE.Group(); tower.position.copy(T); scene.add(tower); tower.visible = false;
  const shaftM = facadeM(1, 5); fmats.push(shaftM); shaftM.transparent = true;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(12, 55, 12), shaftM); shaft.position.y = 27.5; shaft.castShadow = true; tower.add(shaft);
  const clockStage = gbox(tower, [14, 15, 14], [0, 55, 0]);
  const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256; const cg = clockC.getContext('2d');
  cg.fillStyle = '#1f2a33'; cg.fillRect(0, 0, 256, 256); cg.fillStyle = '#f4ecd8'; cg.beginPath(); cg.arc(128, 128, 118, 0, 7); cg.fill(); cg.strokeStyle = '#d8b04a'; cg.lineWidth = 8; cg.stroke();
  cg.fillStyle = '#1b1b1b'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cg.save(); cg.translate(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); cg.rotate(a); cg.fillRect(-4, -12, 8, 24); cg.restore(); }
  const clockT = new THREE.CanvasTexture(clockC); clockT.colorSpace = THREE.SRGBColorSpace;
  const faceM = new THREE.MeshStandardMaterial({ map: clockT, emissive: 0xfff0c8, emissiveMap: clockT, emissiveIntensity: 0 });
  const hands = [];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const fg = new THREE.Group(); fg.position.set(Math.sin(a) * 7.05, 62.5, Math.cos(a) * 7.05); fg.rotation.y = a; tower.add(fg);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), faceM); fg.add(face);
    const hr = new THREE.Group(), mn = new THREE.Group(); hr.position.z = mn.position.z = 0.1; fg.add(hr); fg.add(mn);
    kit.box(hr, [0.6, 3, 0.1], 0x1b1b1b, [0, 0, 0]); kit.box(mn, [0.4, 4.4, 0.12], 0x1b1b1b, [0, 0, 0.05]); hands.push([hr, mn]); }
  const belfry = new THREE.Group(); belfry.position.y = 70; tower.add(belfry);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) kit.box(belfry, [2, 9, 2], STONE, [x, 0, z]);
  kit.box(belfry, [14, 1, 14], STONE, [0, 0, 0]); kit.box(belfry, [14, 1.2, 14], STONE, [0, 9, 0]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(8.4, 17, 4), kit.mat(ROOFC)); spire.rotation.y = Math.PI / 4; spire.position.y = 88.7; tower.add(spire);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2, 6), kit.mat(GOLD)); finial.position.y = 97.2; tower.add(finial);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.8, 6, 4), kit.mat(GOLD)); p.position.set(x, 82, z); tower.add(p); }
  // pendulum inside the shaft
  const pend = new THREE.Group(); pend.position.set(0, 52, 0); tower.add(pend); pend.visible = false;
  kit.box(pend, [0.25, 9, 0.25], 0x6a6f75, [0, -9, 0]); const bob = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.6, 20), new THREE.MeshStandardMaterial({ color: 0x8a8f95, metalness: 0.7, roughness: 0.3 })); bob.position.y = -10; pend.add(bob);
  const pennies = []; for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xb8733a, metalness: 0.7, roughness: 0.35 })); c.position.set(0.5, -9.1 + k * 0.13, 0.3); c.visible = false; pend.add(c); pennies.push(c); }

  // ---------------- the bell ----------------
  const bellPts = []; for (let k = 0; k <= 14; k++) { const u = k / 14; const r = u < 0.15 ? lerp(0.4, 1.0, u / 0.15) : lerp(1.0, 2.3, Math.pow((u - 0.15) / 0.85, 2.2)); bellPts.push(new THREE.Vector2(r, 3 - u * 3)); }
  const bellM = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide });
  const makeBell = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 28), bellM); m.castShadow = true; g.add(m); const crack = kit.box(g, [0.12, 1.8, 0.1], 0x1b1b1b, [0, 0.2, 0], { center: true }); crack.position.set(0, 0.8, 2.0); crack.rotation.x = -0.4; crack.visible = false; g.userData.crack = crack; scene.add(g); g.visible = false; return g; };
  const bell1 = makeBell(), bell2 = makeBell();
  const YARD = V3(100, 0, -95);
  const frameT = new THREE.Group(); frameT.position.copy(YARD); scene.add(frameT); frameT.visible = false;
  kit.rod(frameT, V3(-6, 0, -3), V3(0, 9, 0), 0.35, 0x6b4a2e); kit.rod(frameT, V3(-6, 0, 3), V3(0, 9, 0), 0.35, 0x6b4a2e); kit.rod(frameT, V3(6, 0, -3), V3(0, 9, 0), 0.35, 0x6b4a2e); kit.rod(frameT, V3(6, 0, 3), V3(0, 9, 0), 0.35, 0x6b4a2e);
  const furnace = new THREE.Group(); furnace.position.copy(YARD).add(V3(-18, 0, 0)); scene.add(furnace); furnace.visible = false;
  kit.box(furnace, [8, 6, 8], 0x5a4a42, [0, 0, 0]); const glow = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.3), new THREE.MeshBasicMaterial({ color: 0xff7a2a })); glow.position.set(0, 2.5, 4.05); furnace.add(glow);
  const hammerBig = new THREE.Group(), hammerSmall = new THREE.Group(); [hammerBig, hammerSmall].forEach(h => { scene.add(h); h.visible = false; });
  kit.box(hammerBig, [0.4, 6, 0.4], 0x6b4a2e, [0, -6, 0]); kit.box(hammerBig, [3, 2, 2], 0x3a3f45, [0, -7, 0], { center: true });
  kit.box(hammerSmall, [0.25, 5, 0.25], 0x6b4a2e, [0, -5, 0]); kit.box(hammerSmall, [1.2, 0.9, 0.9], 0x3a3f45, [0, -5.5, 0], { center: true });
  const waves = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); waves.push(m); }
  const people = new THREE.Group(); scene.add(people); kit.crowd(people, 22, [60, 40, 150, 52], 0, 4); people.children.forEach(p => p.scale.setScalar(1.6)); people.visible = false;
  // labels
  const l1834 = L('1834', [-20, 60, 20], 18, { color: '#ff8a6a' }), gothL = L('GOTHIC PALACE', [0, 60, 30], 14, { color: '#ffd23a' }), timeL = L('WHAT TIME IS IT?', [100, 40, 50], 10, { color: '#9fe3ff' });
  const barH = kit.box(scene, [1.6, 1, 1.6], 0xffd23a, [TX + 16, 0, TZ + 8], { unique: true }); const l96 = L('96 M', [TX + 16, 106, TZ + 8], 12);
  const benL = L('BIG BEN', [TX, 90, TZ + 14], 8, { color: '#ffd23a' });
  const l1857 = L('1857', [0, 0, 0], 7), l1858 = L('1858', [0, 0, 0], 7), l1859 = L('1859', [0, 0, 0], 4), crackL = L('CRACK!', [0, 0, 0], 4, { color: '#ff6a4a' }), crack2L = L('CRACK!', [0, 0, 0], 3, { color: '#ff6a4a' });
  const lightL = L('LIGHTER HAMMER', [0, 0, 0], 2.4, { color: '#9fe3ff' }), turnL = L('TURN ↻', [0, 0, 0], 2.4, { color: '#ffd23a' }), toneL = L('BONNNG~', [0, 0, 0], 16, { color: '#9fe3ff' });
  const pennyL = L('OLD PENNIES', [0, 0, 0], 1.6, { color: '#ffb07a' }), halfL = L('< ½ SEC / DAY', [0, 0, 0], 1.6, { color: '#ffd23a' });
  // Gus
  const gus = kit.pigeon(scene, 0.6); gus.visible = false;
  const wheeB = B('Wheee!', [0, 0, 0], 1.5), uhB = B('Uh oh…', [0, 0, 0], 1.5), nextB = B('Next?', [0, 0, 0], 1.6);
  const title = L('PALACE OF WESTMINSTER', [0, 0, 0], 2.8), sub = L('London · 1859', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const NIGHT = new THREE.Color(0x0b1430); let savedBg = null; const savedFog = scene.fog ? scene.fog.color.clone() : null;
  const BELFRY = V3(TX, 72.2, TZ);
  const tLift = T0(5) + 0.4, tHit1 = T0(6) + D(6) * 0.55, tMelt = T0(7) + 0.3, tHit2 = T0(8) + D(8) * 0.55;
  const bobW = t => { const sw = Math.sin(t * Math.PI) * 0.22 * (t >= T0(15) ? 1.8 : 1); return sw; };
  on(t => {
    const night = t >= T0(16) && t < T0(17);
    if (!night) { if (scene.background && scene.background.isColor && savedBg) { scene.background = savedBg; if (savedFog) scene.fog.color.copy(savedFog); }
      const gk = prog(t, T0(17) - 0.2, 1.6); setGolden(gk); hemi.intensity = 1.5 - 0.5 * gk; sun.intensity = 2.6; }
    else { if (!scene.background.isColor) { setGolden(0); savedBg = scene.background; scene.background = NIGHT.clone(); } const k = prog(t, T0(16), 0.8); if (scene.fog) scene.fog.color.copy(NIGHT); hemi.intensity = lerp(1.5, 0.35, k); sun.intensity = lerp(2.6, 0.15, k); }
    sun.target.position.set(40, 30, 0); sun.position.set(-120, 260, 260);
    const nk = night ? prog(t, T0(16) + 0.3, 0.8) : 0; faceM.emissiveIntensity = nk * 1.1; fmats.forEach(m => m.emissiveIntensity = nk * 0.25);
    // fire (S0)
    oldP.visible = t < T0(1) + 0.4; if (oldP.visible) oldP.scale.set(1, Math.max(0.01, 1 - prog(t, T0(1), 0.4)), 1);
    flames.forEach((m, n) => { m.visible = t < T0(1) + 0.2; if (!m.visible) return; m.position.copy(m.userData.p); m.position.y += Math.sin(t * 9 + n) * 1.5; m.scale.set(1, 1 + Math.sin(t * 13 + n * 1.7) * 0.3, 1); });
    smoke.forEach((m, n) => { const u = ((t * 0.25) + n / 18) % 1; m.visible = t < T0(1) + 0.4; m.position.set(-100 + (n * 41) % 170 + u * 30, 30 + u * 70, -20 + (n * 17) % 40); m.scale.setScalar(0.6 + u * 1.6); m.material.opacity = 0.55 * (1 - u); });
    show(l1834, t, 0.4, T0(1));
    // palace (S1)
    const pr = t < T0(1) ? 0 : prog(t, T0(1) + 0.3, 1.4, ease.out); palace.visible = pr > 0.01; palace.scale.set(1, Math.max(0.01, pr), 1);
    show(gothL, t, T0(1) + 1.4, T0(2) + 0.3);
    people.visible = t >= T0(3) && t < T0(4) + 0.5; show(timeL, t, T0(3) + 0.6, T0(4));
    // tower (S4)
    const tr = t < T0(4) ? 0 : prog(t, T0(4) + 0.2, 1.6, ease.out); tower.visible = tr > 0.01; tower.scale.set(1, Math.max(0.01, tr), 1);
    const bk = t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 1.0, 1.2, ease.out) : 0; barH.visible = bk > 0.01; barH.scale.set(1, Math.max(0.01, bk * 96), 1);
    show(l96, t, T0(4) + 2.0, T0(5));
    // clock hands
    const spin = t >= T0(15) + 0.6 && t < T0(16) ? (t - T0(15) - 0.6) * 6 : 0;
    hands.forEach(([hr, mn]) => { mn.rotation.z = -(t * 0.05 + spin * 1.0); hr.rotation.z = -(1.1 + t * 0.004 + spin * 0.08); });
    // bells
    // S5: bell 1 lifted toward the belfry (a teaser), S6: in the test frame, cracks
    bell1.visible = (t >= tLift && t < T0(6)) || (t >= T0(6) && t < tMelt + 0.8);
    if (bell1.visible) { if (t < T0(6)) { const k = prog(t, tLift, D(5) - 0.6, ease.inOut); bell1.position.copy(T).add(V3(0, 0, 16)).lerp(BELFRY.clone().add(V3(0, -2, 0)), k); bell1.position.z = lerp(TZ + 16, TZ, Math.min(1, k * 1.6)); bell1.rotation.y = 0; bell1.scale.setScalar(1); }
      else { bell1.position.copy(YARD).add(V3(0, 4.5, 0)); const melt = t >= tMelt ? prog(t, tMelt, 0.8, ease.in) : 0; bell1.scale.set(1 + melt * 0.3, Math.max(0.01, 1 - melt), 1 + melt * 0.3); bell1.position.x -= melt * 12; } }
    bell1.userData.crack.visible = t >= tHit1 + 0.1;
    frameT.visible = t >= T0(6) && t < T0(8); furnace.visible = t >= T0(6) + 1 && t < T0(8);
    glow.material.color.setHex(t >= tMelt && t < T0(8) ? (Math.sin(t * 12) > 0 ? 0xffaa3a : 0xff5a1a) : 0xff7a2a);
    hammerBig.visible = (t >= T0(6) && t < T0(7)) || (t >= T0(8) && t < T0(9) + 0.4);
    if (hammerBig.visible) { const piv = t < T0(7) ? YARD.clone().add(V3(5, 9, 0)) : BELFRY.clone().add(V3(4.8, 4.5, 0)); hammerBig.position.copy(piv); const tH = t < T0(7) ? tHit1 : tHit2; const sw = t < tH - 0.5 ? 0.9 : t < tH ? lerp(0.9, 0, prog(t, tH - 0.5, 0.5, ease.in)) : Math.sin((t - tH) * 8) * 0.1 * Math.max(0, 1 - (t - tH)); hammerBig.rotation.z = sw; }
    show(l1857, t, T0(6) + 0.3, T0(7)); l1857.position.copy(YARD).add(V3(0, 14, 0)); show(crackL, t, tHit1 + 0.1, T0(7)); crackL.position.copy(YARD).add(V3(4, 9, 3));
    // S7: new bell
    bell2.visible = t >= tMelt + 0.9; if (bell2.visible) { if (t < T0(8)) { bell2.position.copy(YARD).add(V3(0, 4.2, 0)); bell2.scale.setScalar(0.92); pop(bell2, t, tMelt + 0.9, 0.6); }
      else { bell2.position.copy(BELFRY); bell2.scale.setScalar(0.92); bell2.rotation.y = t >= T0(9) + 1.0 ? -prog(t, T0(9) + 1.0, 1.0, ease.inOut) * Math.PI / 4 : 0; } }
    bell2.userData.crack.visible = t >= tHit2 + 0.1;
    show(l1858, t, T0(7) + D(7) * 0.5, T0(8)); l1858.position.copy(YARD).add(V3(0, 14, 0));
    show(l1859, t, T0(8) + 0.3, T0(9)); l1859.position.copy(BELFRY).add(V3(0, 9, 8)); show(crack2L, t, tHit2 + 0.1, T0(9)); crack2L.position.copy(BELFRY).add(V3(-3, 4, 8));
    shaftM.opacity = 1; belfry.visible = true; spire.visible = true;
    // S9 lighter hammer + turn
    hammerSmall.visible = t >= T0(9) + 0.3 && t < T0(11); if (hammerSmall.visible) { hammerSmall.position.copy(BELFRY).add(V3(-4.2, 4.2, 0)); hammerSmall.rotation.z = -Math.abs(Math.sin(t * 2.4)) * 0.6; }
    show(lightL, t, T0(9) + 0.4, T0(9) + D(9) * 0.5); lightL.position.copy(BELFRY).add(V3(-2.5, 6.8, 2)); show(turnL, t, T0(9) + D(9) * 0.5, T0(10)); turnL.position.copy(BELFRY).add(V3(2.5, 6.8, 2));
    // S10 tone waves
    waves.forEach((m, k) => { const u = ((t - T0(10)) * 0.6 + k / 4) % 1; m.visible = t >= T0(10) && t < T0(11); if (!m.visible) return; m.position.copy(BELFRY); m.rotation.x = Math.PI / 2; const r = 6 + u * 60; m.scale.set(r * (1 + Math.sin(u * 20) * 0.04), r, 1); m.material.opacity = 0.8 * (1 - u); });
    show(toneL, t, T0(10) + 0.4, T0(11)); toneL.position.copy(BELFRY).add(V3(0, 16, 10));
    // S12 pendulum cutaway
    const xr = t >= T0(12) && t < T0(16) ? 1 : 0; shaftM.opacity = 1 - 0.75 * xr; shaftM.depthWrite = !xr; pend.visible = xr > 0;
    pend.rotation.z = bobW(t); pennies.forEach((c, k) => c.visible = t >= T0(12) + 1.0 + k * 0.4);
    show(pennyL, t, T0(12) + 1.2, T0(13)); pennyL.position.copy(T).add(V3(0, 46, 8)); show(halfL, t, T0(12) + D(12) * 0.6, T0(13)); halfL.position.copy(T).add(V3(0, 37, 8));
    show(benL, t, T0(5) + 0.8, T0(6));
    // Gus
    gus.visible = false;
    const bobWorld = () => { const a = bobW(t); return T.clone().add(V3(Math.sin(a) * 10, 52 - Math.cos(a) * 10 + 1.6, 0)); };
    if (t < T0(1)) { gus.visible = true; gus.scale.setScalar(1); gus.position.copy(lampP).add(V3(0, 5.55, 0)); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(16)) { gus.visible = true; gus.scale.setScalar(1.3);
      if (t < T0(14)) { gus.position.copy(T).add(V3(0, 48, 9)); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, true); gus.position.y += Math.sin(t * 3) * 0.3; }
      else { const k = prog(t, T0(14), 0.8, ease.out); const tgt = bobWorld(); gus.position.copy(T).add(V3(0, 48, 9)).lerp(tgt, k); gus.rotation.set(0, Math.PI / 2, bobW(t)); gus.userData.flap(t, k < 0.98); if (t >= T0(15)) gus.rotation.y = Math.PI / 2 + Math.sin(t * 8) * 0.4; } }
    else if (t >= T0(18) - 0.3) { gus.visible = true; gus.scale.setScalar(1); const k = prog(t, T0(18) - 0.3, 1.0, ease.out); const tp = T.clone().add(V3(0, 98.25, 0)); gus.position.copy(tp).add(V3(lerp(-7, 0, k), lerp(5, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); }
    wheeB.position.copy(gus.position).add(V3(0.3, 2.6, 0.8)); show(wheeB, t, T0(14) + 1.0, T0(15));
    uhB.position.copy(gus.position).add(V3(0.3, 2.6, 0.8)); show(uhB, t, T0(15) + 1.0, T0(16));
    nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(18) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const Bf = BELFRY, Y = YARD;
  dir.add({ t0: 0, orbit: { center: [lampP.x, lampP.y + 5.6, lampP.z], radius: 4, radius2: 12, height: 0.6, height2: 3, a0: -1.8, a1: 0.8, lookY: 2.2 }, ease: ease.out, push: 0 })
    .add({ t0: 2.0, orbit: { center: [-20, 18, -5], radius: 110, radius2: 70, height: 20, height2: 45, a0: 0.9, a1: -0.7, lookY: 6 }, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 330, radius2: 250, height: 50, height2: 80, a0: 0.2, a1: 1.2, lookY: 25 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [100, 30, 220], look: [0, 25, 0] }, to: { pos: [70, 34, 150], look: [10, 25, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [105, 0, 46], radius: 40, radius2: 30, height: 8, height2: 12, a0: -0.6, a1: 0.8, lookY: 8 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [TX, 0, TZ], radius: 190, radius2: 150, height: 20, height2: 60, a0: 0.0, a1: 1.1, lookY: 50 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [TX, 50, TZ], radius: 70, radius2: 50, height: 10, height2: 24, a0: 1.0, a1: -0.2, lookY: 18 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [Y.x, 4, Y.z], radius: 34, radius2: 24, height: 6, height2: 4, a0: -0.8, a1: 0.6, lookY: 2 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [Y.x - 9, 3, Y.z], radius: 38, radius2: 28, height: 8, height2: 5, a0: 0.8, a1: -0.4, lookY: 2 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [Bf.x, Bf.y, Bf.z], radius: 26, radius2: 18, height: 4, height2: 2, a0: -0.6, a1: 0.6, lookY: 1 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [Bf.x, Bf.y, Bf.z], radius: 22, radius2: 16, height: 6, height2: 3, a0: 0.7, a1: -0.5, lookY: 1 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [TX, 40, TZ], radius: 200, radius2: 150, height: 30, height2: 50, a0: -0.4, a1: 0.8, lookY: 30 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [TX, 62.5, TZ + 7], radius: 30, radius2: 18, height: 2, height2: 0, a0: -0.5, a1: 0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [TX, 44, TZ], radius: 30, radius2: 22, height: 4, height2: 2, a0: 0.5, a1: -0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [TX + 6, 50, TZ + 24], look: [TX, 48, TZ + 9] }, to: { pos: [TX + 2, 48.6, TZ + 14], look: [TX, 48, TZ + 9] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [TX, 42.5, TZ], radius: 18, radius2: 13, height: 2, height2: 3, a0: -0.4, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [TX, 44, TZ], radius: 22, radius2: 16, height: 2, height2: 4, a0: 0.5, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [60, 0, 0], radius: 330, radius2: 260, height: 20, height2: 40, a0: 0.2, a1: 1.1, lookY: 40 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [60, 0, 0], radius: 340, radius2: 280, height: 30, height2: 50, a0: 1.0, a1: 0.2, lookY: 45 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [TX, 98.4, TZ], radius: 9, radius2: 6, height: 2.6, height2: 1.4, a0: 0.4, a1: 2.6, lookY: 0.3 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([0.4, T0(1) + 1.4, T0(3) + 0.6, T0(4) + 2.0, T0(5) + 0.8, tHit1, at(/^1858/), tHit2, T0(9) + 1.2, T0(10) + 0.4, T0(12) + 1.2, T0(15) + 0.6, T0(16) + 0.3, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.4, T0(1) + 1.4, T0(3) + 0.6, T0(4) + 2.0, T0(5) + 0.8, T0(6) + 0.3, T0(7) + D(7) * 0.5, T0(8) + 0.3, T0(9) + 0.5, T0(9) + 1.2, T0(12) + 1.2, T0(12) + D(12) * 0.6, T0(14) + 1.0, T0(15) + 1.0, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tHit1, type: 'thud' }, { t: tHit2, type: 'thud' }, { t: T0(10) + 0.3, type: 'ding' }, { t: T0(10) + 1.5, type: 'ding' }, { t: T0(16) + 0.3, type: 'ding' });
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(12) + 1.0 + k * 0.4, type: 'pop' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

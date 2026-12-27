// Dragon Bridge, Da Nang — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };
  const r0 = rng(5);

  // ---------------- river + banks ----------------
  const HALF = 333, DECK = 12, WID = 37.5, RIVER = 290;
  const waterTex = cvTex(128, 128, g => { g.fillStyle = '#3f7d8c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; for (let n = 0; n < 40; n++) { const x = r0() * 128, y = r0() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r0() * 8, y); g.stroke(); } });
  waterTex.repeat.set(60, 160);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(RIVER * 2, 4000), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.15 })); river.rotation.x = -Math.PI / 2; river.position.y = 0.05; scene.add(river);
  on(t => { waterTex.offset.y = t * 0.03; });
  const paveTex = cvTex(64, 64, g => { g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b3ab9e'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64); g.fillRect(31, 31, 2, 2); });
  paveTex.repeat.set(400, 1000);
  for (const sx of [-1, 1]) { const bank = new THREE.Mesh(new THREE.PlaneGeometry(2000, 4000), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 })); bank.rotation.x = -Math.PI / 2; bank.position.set(sx * (RIVER + 1000), 2.5, 0); scene.add(bank); kit.box(scene, [3, 2.5, 4000], 0x8f8a80, [sx * (RIVER + 1.5), 0, 0]); }
  for (const sx of [-1, 1]) { kit.city(scene, [sx > 0 ? RIVER + 120 : -1500, -1400, sx > 0 ? 1500 : -RIVER - 120, -60], { seed: 30 + sx, minH: 15, maxH: 90, cell: 40, fill: 0.7 }).position.y = 2.5; kit.city(scene, [sx > 0 ? RIVER + 120 : -1500, 60, sx > 0 ? 1500 : -RIVER - 120, 1400], { seed: 40 + sx, minH: 15, maxH: 90, cell: 40, fill: 0.7 }).position.y = 2.5; }
  const palms = []; for (const sx of [-1, 1]) for (let z = -600; z < 600; z += 22) { if (Math.abs(z) < 30) continue; palms.push(kit.tree(scene, [sx * (RIVER + 12), 2.5, z], 1.8)); }
  const boats = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [12, 2, 4], [0xd23c3c, 0x2a5fb0, 0xf2f2f2][n % 3], [0, 0, 0]); kit.box(g, [5, 2, 3], 0xffffff, [-1, 2, 0]); boats.push({ g, x: -220 + n * 60, z: (n % 2 ? 1 : -1) * (120 + n * 40), v: (n % 2 ? -1 : 1) * 4 }); }
  on(t => boats.forEach(b => { b.g.position.set(b.x, 0, b.z + b.v * t); b.g.rotation.y = Math.PI / 2; }));
  const client = kit.person(scene, [RIVER + 20, 2.5, 40], 1.1);
  const cBub = kit.bubble(scene, 'Make the world notice!', [RIVER + 20, 5.2, 40], 1.4); cBub.visible = false;
  const tourists = kit.crowd(scene, 12, [RIVER + 10, 26, RIVER + 30, 36], 2.5, 8); tourists.forEach(p => (p.visible = false));

  // ---------------- deck (S1: plain bridge) ----------------
  const roadTex = cvTex(256, 128, g => { g.fillStyle = '#3c3f44'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#e8e8e8'; for (let k = 1; k < 6; k++) { if (k === 3) continue; for (let x = 0; x < 256; x += 32) g.fillRect(x, k * 128 / 6.4 + 4, 16, 2); } g.fillStyle = '#d8b000'; g.fillRect(0, 60, 256, 8); });
  roadTex.repeat.set(26, 1);
  const deck = new THREE.Group(); scene.add(deck);
  const road = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, 2.2, WID), [kit.mat(0xb8b2a8), kit.mat(0xb8b2a8), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }), kit.mat(0x9a948a), kit.mat(0xb8b2a8), kit.mat(0xb8b2a8)]);
  road.position.y = DECK; road.castShadow = road.receiveShadow = true; deck.add(road);
  for (const sz of [-1, 1]) kit.box(deck, [HALF * 2, 1.2, 0.5], 0xdedad2, [0, DECK + 1.1, sz * (WID / 2 - 0.3)]);
  for (let x = -260; x <= 260; x += 52) for (const sz of [-1, 1]) kit.box(deck, [4, DECK - 1, 5], 0x9a948a, [x, 0, sz * 10]);
  const deckK = { v: 1 };

  // ---------------- the dragon ----------------
  const N = 7.5; // half-waves along the body
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const yAt = x => { let y = DECK + 4 + 26 * Math.sin((x + HALF - 30) / (HALF * 2 - 90) * Math.PI * N); y = lerp(y, DECK + 30, sm(HALF - 120, HALF - 30, x)); return lerp(y, 4, sm(-HALF + 90, -HALF + 18, x)); };
  const pts = []; for (let x = -HALF + 18; x <= HALF - 30; x += 6) pts.push(new THREE.Vector3(x, Math.max(DECK + 2.5, yAt(x)) * 0 + yAt(x), 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  const scaleTex = cvTex(128, 64, g => { g.fillStyle = '#f2b81c'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#d99a10'; for (let y = 0; y < 64; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < 128; x += 16) { g.beginPath(); g.arc(x + 8, y + 16, 9, Math.PI, 0); g.fill(); } g.strokeStyle = '#b07a08'; g.lineWidth = 2; for (let x = 0; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); } });
  scaleTex.repeat.set(120, 2);
  const bodyMat = new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.45, metalness: 0.35, emissive: 0x000000 });
  const bodyGeo = new THREE.TubeGeometry(curve, 400, 3.6, 12, false);
  const body = new THREE.Mesh(bodyGeo, bodyMat); body.castShadow = true; scene.add(body);
  const bodyIdx = bodyGeo.index.count;
  // spikes along the back
  const spikes = []; for (let k = 0; k < 90; k++) { const u = k / 90, p = curve.getPointAt(u), tg = curve.getTangentAt(u); const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 5), kit.mat(0xe0601c)); c.position.copy(p).add(new THREE.Vector3(-tg.y, tg.x, 0).multiplyScalar(4.2)); c.rotation.z = Math.atan2(tg.y, tg.x); scene.add(c); spikes.push({ c, u }); }
  // hangers from body to deck where body is above the deck
  const hangers = new THREE.Group(); scene.add(hangers);
  const hangMat = new THREE.MeshStandardMaterial({ color: 0xdedede, emissive: 0x000000, metalness: 0.4, roughness: 0.4 });
  for (let x = -HALF + 24; x < HALF - 34; x += 8) { const y = yAt(x); if (y > DECK + 7) for (const sz of [-1, 1]) { const m = kit.rod(hangers, [x, y - 2, 0], [x, DECK + 1, sz * 5], 0.22, 0xdedede); m.material = hangMat; } }
  // head at +x end
  const HEADP = new THREE.Vector3(HALF - 26, yAt(HALF - 30) + 2, 0);
  const head = new THREE.Group(); head.position.copy(HEADP); head.scale.setScalar(1.5); scene.add(head);
  { const hm = new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.45, metalness: 0.35 });
    const skull = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 8), hm); skull.position.set(3, 1, 0); skull.castShadow = true; head.add(skull);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(10, 3.4, 6), hm); snout.position.set(11, 1.6, 0); head.add(snout);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(10, 1.6, 5.6), kit.mat(0xd99a10)); jaw.position.set(10, -2.2, 0); jaw.rotation.z = -0.25; head.add(jaw); head.userData.jaw = jaw;
    for (const sz of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), kit.mat(0xffffff)); eye.position.set(5, 3.6, sz * 3.4); head.add(eye); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), kit.mat(0x111111)); pu.position.set(5.6, 3.7, sz * 4.0); head.add(pu);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.9, 7, 6), kit.mat(0xe0601c)); horn.position.set(-1.5, 6.5, sz * 2.6); horn.rotation.z = 0.9; head.add(horn);
      const wh = kit.rod(head, [15.5, 1.2, sz * 2], [24, 4 + sz, sz * 9], 0.25, 0xe0601c); }
    for (let k = 0; k < 6; k++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.4, 4), kit.mat(0xffffff)); tooth.position.set(8 + k * 1.4, -0.4, (k % 2 ? 1 : -1) * 2.4); tooth.rotation.z = Math.PI; head.add(tooth); } }
  const MOUTH = HEADP.clone().add(new THREE.Vector3(24, 0.3, 0));
  // tail curl at -x end
  const tail = new THREE.Mesh(new THREE.TorusGeometry(5, 1.6, 8, 24, Math.PI * 1.5), bodyMat); tail.position.set(-HALF + 14, yAt(-HALF + 18) - 5, 0); tail.rotation.z = Math.PI * 0.2; scene.add(tail);
  const dragonParts = [body, head, tail, hangers, ...spikes.map(s => s.c)];

  // fire + water particles
  const fire = [], water = [];
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: n % 3 ? 0xff7a1a : 0xffd02a, emissive: n % 3 ? 0xff4a00 : 0xffaa00, emissiveIntensity: 1.2, transparent: true, opacity: 0.9, depthWrite: false })); m.visible = false; scene.add(m); fire.push({ m, s: r0(), a: r0() * 6.28, b: r0() }); }
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshStandardMaterial({ color: n % 2 ? 0xd8f2ff : 0x8fd0f0, transparent: true, opacity: 0.8, roughness: 0.1, depthWrite: false })); m.visible = false; scene.add(m); water.push({ m, s: r0(), a: r0() * 6.28, b: r0() }); }
  const burst = (arr, t, t0, t1, speed, spread, grav) => arr.forEach(p => { const on2 = t >= t0 && t < t1; p.m.visible = on2; if (!on2) return; const life = ((t - t0) * 1.4 + p.s) % 1; const d = life * speed; p.m.position.set(MOUTH.x + d, MOUTH.y + Math.sin(p.a) * spread * life - grav * life * life, MOUTH.z + Math.cos(p.a) * spread * life); p.m.scale.setScalar(0.6 + life * (arr === fire ? 3.4 : 1.4)); p.m.material.opacity = 0.9 * (1 - life); });

  // labels
  const lblBoring = kit.label(scene, 'BORING.', [RIVER + 20, 14, 30], 4, { color: '#ff4a2e', stroke: '#ffffff' }); lblBoring.visible = false;
  const dim = new THREE.Group(); scene.add(dim); dim.visible = false;
  kit.rod(dim, [-HALF, 52, 0], [HALF, 52, 0], 0.8, 0xffd84a); for (const sx of [-1, 1]) kit.rod(dim, [sx * HALF, 46, 0], [sx * HALF, 58, 0], 0.8, 0xffd84a);
  const lbl666 = kit.label(scene, '666 m', [0, 66, 0], 22, { color: '#ffd84a' }); lbl666.visible = false;
  const lblHold = kit.label(scene, 'THE DRAGON HOLDS THE ROAD', [-40, 56, 0], 8, { color: '#ffd84a' }); lblHold.visible = false;
  const lblFire = kit.label(scene, '2 MIN FIRE', [MOUTH.x + 10, MOUTH.y + 22, 0], 7, { color: '#ff7a1a' }); lblFire.visible = false;
  const lblWater = kit.label(scene, '3 MIN WATER', [MOUTH.x + 10, MOUTH.y + 20, 0], 7, { color: '#8fd0f0' }); lblWater.visible = false;
  const lbl2013 = kit.label(scene, 'OPENED 2013', [120, 62, 0], 13, { color: '#ffd84a' }); lbl2013.visible = false;
  const lbl6 = kit.label(scene, '6 LANES', [120, 50, 0], 8.5); lbl6.visible = false;
  const cars = []; for (let n = 0; n < 60; n++) { const lane = n % 6, dirn = lane < 3 ? 1 : -1; const zz = (lane < 3 ? -1 : 1) * (4 + (lane % 3) * 4.4); const c = kit.car(scene, [0, DECK + 1.1, zz], [0xd23c3c, 0x2a5fb0, 0xf2f2f2, 0x222222, 0xe8c040][n % 5], dirn > 0 ? 0 : Math.PI); c.scale.setScalar(1.2); c.visible = false; cars.push({ c, x0: -HALF + ((n * 53) % (HALF * 2)), v: dirn * (14 + (n % 4) * 2) }); }
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const gusMats = []; gus.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.userData.c0 = o.material.color.clone(); gusMats.push(o.material); } });
  const gBub = kit.bubble(scene, 'Best seat in the house!', [0, 0, 0], 1.4); gBub.visible = false;
  const ouch = kit.bubble(scene, 'Ow ow ow!', [0, 0, 0], 1.6); ouch.visible = false;
  const smoke = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0x555555, transparent: true, opacity: 0.6, depthWrite: false })); m.visible = false; scene.add(m); smoke.push(m); }
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(60, 72, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 1, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [2.6, 8, 0.3], 0xd23c3c, [-2, 6, -0.4]); kit.box(medal, [2.6, 8, 0.3], 0xf2b81c, [2, 6, -0.4]); }
  const lblLed = kit.label(scene, 'A RAINBOW DRAGON', [60, 94, 0], 12, { color: '#ffd84a' }); lblLed.visible = false;
  const title = kit.label(scene, 'DRAGON BRIDGE', [60, 80, 0], 22); title.visible = false;
  const sub = kit.label(scene, 'Da Nang · 2013', [60, 64, 0], 10); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const NOSE = HEADP.clone().add(new THREE.Vector3(18, 5, 0));
  const tFire = T0(11) + 0.6, tWater = T0(12) + D(12) * 0.55;
  const tShow2 = T0(14) + D(14) * 0.55;
  const LED = [0xff2a6a, 0x2a8aff, 0x2aff8a, 0xffe02a, 0xb02aff];
  on(t => {
    setGolden(prog(t, T0(15) - 0.3, 1.6));
    show(cBub, t, 0.6, T0(1)); client.rotation.y = -Math.PI / 2 + Math.sin(t * 3) * 0.3;
    // dragon grows along the river from tail to head
    const grow = t < T0(5) ? 0 : prog(t, T0(5) + 0.2, Math.max(1.2, D(5) + D(6) * 0.4), ease.inOut);
    dragonParts.forEach(p => (p.visible = grow > 0));
    bodyGeo.setDrawRange(0, Math.floor(bodyIdx * grow / 6) * 6);
    spikes.forEach(s => (s.c.visible = grow > s.u));
    head.visible = grow > 0.97; if (head.visible) head.scale.setScalar(1.5 * Math.max(0.01, prog(t, T0(5) + 0.2 + Math.max(1.2, D(5) + D(6) * 0.4) * 0.97, 0.5, ease.back)));
    hangers.visible = grow >= 1;
    tourists.forEach((p, n) => { p.visible = t >= T0(3) && t < T0(5); if (p.visible) p.rotation.y = -Math.PI / 2 + Math.sin(t * 2 + n) * 0.6; });
    show(lblBoring, t, T0(3) + 1.6, T0(5));
    vis(dim, t, (at(/^six|^666/i, T0(7)) ?? T0(7) + 1.5) - 0.1, T0(8) + 0.4); show(lbl666, t, at(/^six|^666/i, T0(7)) ?? T0(7) + 1.5, T0(8) + 0.4);
    // load path: hangers glow
    const glow = t >= T0(9) && t < T0(10) ? 0.5 + 0.5 * Math.sin((t - T0(9)) * 8) : 0;
    hangMat.emissive.setRGB(glow, glow * 0.8, 0);
    show(lblHold, t, T0(9) + 1.2, T0(10));
    // fire / water
    const jawOpen = (t >= tFire && t < T0(13)) || (t >= tShow2 && t < T0(15)) ? 0.45 : 0.1;
    head.userData.jaw.rotation.z = -lerp(0.1, jawOpen, 1);
    burst(fire, t, tFire, tWater, 55, 12, -6);
    if (t >= tShow2 && t < T0(15)) burst(fire, t, tShow2, T0(15), 45, 9, -5);
    burst(water, t, tWater, T0(13), 70, 10, 25);
    show(lblFire, t, tFire + 0.4, tWater); show(lblWater, t, tWater + 0.2, T0(13));
    // traffic
    cars.forEach(c => { c.c.visible = t >= T0(13); if (c.c.visible) { let x = c.x0 + c.v * (t - T0(13)); x = ((x + HALF) % (HALF * 2) + HALF * 2) % (HALF * 2) - HALF; c.c.position.x = x; } });
    show(lbl2013, t, at(/^2013/, T0(13)) ?? T0(13) + 1, T0(14)); show(lbl6, t, at(/^six|^6/i, T0(13) + 1) ?? T0(13) + 2.5, T0(14));
    // Gus
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) { gOn = true; const u = prog(t, T0(14), D(14) * 0.35, ease.out); gus.position.copy(NOSE).add(new THREE.Vector3(-(1 - u) * 20, (1 - u) * 14, (1 - u) * 10)); gus.rotation.set(0, -Math.PI / 2 + 0.3, 0); gus.userData.flap(t, u < 1);
      const burnt = prog(t, tShow2 + 0.2, 0.5); gusMats.forEach(m => m.color.copy(m.userData.c0).lerp(new THREE.Color(0x222222), burnt));
      if (t > tShow2) gus.position.x += Math.sin(t * 40) * 0.15;
    } else if (t >= T0(17) - 0.2) { gOn = true; gus.position.copy(NOSE).add(new THREE.Vector3(-6, 1.6, 0)); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); gusMats.forEach(m => m.color.copy(m.userData.c0)); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 2.8, gus.position.z); show(gBub, t, T0(14) + D(14) * 0.3, tShow2);
    ouch.position.set(gus.position.x, gus.position.y + 2.8, gus.position.z); show(ouch, t, tShow2 + 0.4, T0(15));
    smoke.forEach((m, n) => { m.visible = t >= tShow2 + 0.3 && t < T0(15); if (m.visible) { const f = ((t - tShow2) * 0.8 + n / 10) % 1; m.position.set(gus.position.x + Math.sin(n * 2) * 0.5, gus.position.y + 1 + f * 4, gus.position.z + Math.cos(n * 2) * 0.5); m.scale.setScalar(0.5 + f * 1.6); m.material.opacity = 0.6 * (1 - f); } });
    next.position.set(gus.position.x, gus.position.y + 2.8, gus.position.z); show(next, t, T0(17) + 0.3, 1e9);
    // LED colour cycling in the finale
    if (t >= T0(15)) { const k = Math.floor((t - T0(15)) * 1.5) % LED.length; bodyMat.emissive.setHex(LED[k]); bodyMat.emissiveIntensity = 0.55; } else { bodyMat.emissive.setHex(0x000000); }
    show(medal, t, T0(15) + 0.6, T0(16)); if (medal.visible) medal.scale.multiplyScalar(1.5); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblLed, t, T0(15) + 1.6, T0(16));
    show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(-250, RIVER + 30, k), lerp(140, 6.5, k), lerp(420, 52, k)], look: [lerp(0, RIVER + 20, k), lerp(0, 4, k), lerp(0, 40, k)] }; })
    .follow(T0(1), (t, u) => { const x = lerp(220, -60, ease.inOut(u)); return { pos: [x, 22, 60], look: [x - 30, 10, 0] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(-90, -30, u), 6, lerp(36, 30, u)], look: [lerp(-60, 0, u), 10, 0] }))
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); const a = lerp(1.2, -0.6, k); return { pos: [RIVER + 20 + Math.sin(a) * 30, lerp(12, 7, k), 31 + Math.cos(a) * 30], look: [RIVER + 20, 4, 31] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); const x = lerp(-80, 60, k); return { pos: [x, 18, 28], look: [x + 25, 12, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 330, radius2: 260, height: 60, height2: 40, a0: -0.9, a1: -0.2, lookY: 20 }, push: 0 })
    .follow(T0(6), (t, u) => { const x = lerp(-HALF + 20, HALF - 60, ease.inOut(u)); return { pos: [x - 10, yAt(x) + 22, 40], look: [x + 30, yAt(x + 30), 0] }; })
    .follow(T0(7), (t, u) => { const x = lerp(-240, 240, ease.inOut(u)); return { pos: [x, 120, 260], look: [x * 0.6, 20, 0] }; })
    .follow(T0(8), (t, u) => ({ pos: [lerp(60, 40, u), 30, lerp(90, 80, u)], look: [0, 25, 0] }))
    .follow(T0(9), (t, u) => { const x = lerp(-120, 60, u); return { pos: [x, DECK + 6, 22], look: [x + 30, DECK + 14, 0] }; })
    .add({ t0: T0(10), orbit: { center: [HEADP.x, HEADP.y, 0], radius: 90, radius2: 60, height: 10, height2: 20, a0: 1.4, a1: 0.6, lookY: 0 }, push: 0 })
    .follow(T0(11), (t, u) => { const a = 1.1 - 0.6 * u; return { pos: [MOUTH.x + Math.sin(a) * 70, MOUTH.y + 10, Math.cos(a) * 70], look: [MOUTH.x + 20, MOUTH.y + 4, 0] }; })
    .follow(T0(12), (t, u) => { const a = 0.5 + 0.9 * u; return { pos: [MOUTH.x + 10 + Math.sin(a) * 85, MOUTH.y + lerp(8, 20, u), Math.cos(a) * 85], look: [MOUTH.x + 25, MOUTH.y + 6, 0] }; })
    .follow(T0(13), (t, u) => { const x = lerp(-200, 140, u); return { pos: [x, DECK + 7, 30], look: [x + 50, DECK + 14, 0] }; })
    .follow(T0(14), (t, u) => { const p = gus.position; const a = 1.0 + 0.8 * u; return { pos: [p.x + Math.sin(a) * 10, p.y + 3, p.z + Math.cos(a) * 10], look: [p.x + 2, p.y + 0.6, p.z] }; })
    .add({ t0: T0(15), orbit: { center: [60, 0, 0], radius: 170, radius2: 140, height: 40, height2: 55, a0: -1.2, a1: 0.6, lookY: 50 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [60, 0, 0], radius: 180, radius2: 160, height: 35, height2: 42, a0: 0.9, a1: -0.5, lookY: 56 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(17), orbit: { center: [NOSE.x - 6, NOSE.y + 1.6, 0], radius: 12, radius2: 9, height: 4.5, height2: 3.5, a0: 0.2, a1: 3.4, lookY: 1.0 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(10), at(/^six|^666/i, T0(7)), tFire, at(/^2013/, T0(13)), T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 1.6, T0(9) + 1.2, tFire + 0.4, tWater + 0.2, T0(14) + D(14) * 0.3, tShow2 + 0.4, T0(16) + 0.6, T0(17) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.2, type: 'ding' }); sfx.push({ t: T0(15) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

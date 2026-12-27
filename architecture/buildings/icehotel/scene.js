// ICEHOTEL, Jukkasjärvi — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, sun, hemi } = stage;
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
  const r0 = rng(9);

  // ---------------- snowy world ----------------
  const snowTex = cvTex(128, 128, g => { g.fillStyle = '#e8eef5'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 700; n++) { g.fillStyle = r0() < 0.5 ? '#b9c9da' : '#ffffff'; g.fillRect(r0() * 128, r0() * 128, 3, 2); } g.lineWidth = 2; g.strokeStyle = 'rgba(120,145,175,0.6)'; for (let y = 10; y < 128; y += 22) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x < 128; x += 16) g.lineTo(x, y + Math.sin(x * 0.15 + y) * 4); g.stroke(); } });
  snowTex.repeat.set(420, 420);
  const grassTex = cvTex(64, 64, g => { g.fillStyle = '#7fb257'; g.fillRect(0, 0, 64, 64); for (let n = 0; n < 160; n++) { g.fillStyle = r0() < 0.5 ? '#6ea048' : '#93c265'; g.fillRect(r0() * 64, r0() * 64, 2, 3); } });
  grassTex.repeat.set(220, 220);
  const groundMat = new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.9 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const iceTex = cvTex(128, 128, g => { g.fillStyle = '#b9dcec'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; for (let n = 0; n < 18; n++) { let x = r0() * 128, y = r0() * 128; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r0() - 0.5) * 40; y += (r0() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } });
  iceTex.repeat.set(4, 60);
  const RX0 = 60, RX1 = 130;
  const riverMat = new THREE.MeshStandardMaterial({ map: iceTex, roughness: 0.2, metalness: 0.1 });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(RX1 - RX0, 1600), riverMat); river.rotation.x = -Math.PI / 2; river.position.set((RX0 + RX1) / 2, 0.06, 0); scene.add(river);
  const waterCol = new THREE.Color(0x3f7d8c), iceCol = new THREE.Color(0xffffff);
  const RP = new THREE.Vector3(-60, 0, 40), CP = new THREE.Vector3(-80, 0, 20);
  // pines with snow caps
  const pines = [];
  const pine = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); kit.box(g, [0.5, 1.5, 0.5], 0x5a3f2a, [0, 0, 0]); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - k * 0.55, 2.6, 8), kit.mat(0x2c5a3c)); c.position.y = 2.4 + k * 1.5; c.castShadow = true; g.add(c); const cap = new THREE.Mesh(new THREE.ConeGeometry(1.4 - k * 0.4, 1.0, 8), kit.mat(0xffffff)); cap.position.y = 3.2 + k * 1.5; g.add(cap); } pines.push(g); return g; };
  for (let n = 0; n < 700; n++) { const near = n < 300; const x = (r0() - 0.5) * (near ? 240 : 900), z = (r0() - 0.5) * (near ? 240 : 900); if (x > RX0 - 8 && x < RX1 + 8) continue; if (Math.abs(x) < 46 && z > -60 && z < 24) continue; if (Math.hypot(x - RP.x, z - RP.z) < 16 || Math.hypot(x - CP.x, z - CP.z) < 18 || Math.hypot(x + 30, z - 30) < 10 || (x < -100 && x > -170 && z > -55 && z < 10)) continue; pine(x, z, 1.4 + r0() * 1.6); }
  // the village (falu red houses with snowy roofs)
  const village = [];
  const redHouse = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); kit.box(g, [7, 4.2, 5.5], 0x9c2a22, [0, 0, 0]); for (const sx of [-1, 1]) { const r = kit.box(g, [7.6, 0.4, 3.6], 0xffffff, [0, 4.9, sx * 1.4], { center: true }); r.rotation.x = sx * 0.6; } kit.box(g, [1.2, 2.2, 0.2], 0xffffff, [1.8, 0, 2.8]); kit.box(g, [1.6, 1.2, 0.2], 0xf2e2a0, [-1.6, 1.8, 2.8]); village.push(g); return g; };
  for (let n = 0; n < 18; n++) redHouse(-150 + (n % 6) * 14 + r0() * 3, -40 + Math.floor(n / 6) * 18 + r0() * 3, r0() * 0.6 - 0.3);
  const torches = []; for (let k = 0; k < 40; k++) { const x = -50 + (k % 20) * 5, z = k < 20 ? 14 : 20; if (Math.abs(x - 2) < 10) continue; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [0.25, 2.2, 0.25], 0x5a3f2a, [0, 0, 0]); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(0xffa02a, { emissive: 0xff7a00, emissiveIntensity: 1.5 })); fl.position.y = 2.5; g.add(fl); torches.push(fl); }
  on(t => torches.forEach((f, n) => f.scale.set(1, 1 + Math.sin(t * 12 + n) * 0.3, 1)));
  const client = kit.person(scene, [-30, 0, 30], 1.1);
  const cBub = kit.bubble(scene, 'Visitors? In winter?', [-30, 2.6, 30], 1.4); cBub.visible = false;
  // snowflakes (foreground motion)
  const flakes = []; { const geo = new THREE.SphereGeometry(0.2, 5, 4), m = kit.mat(0xffffff); for (let n = 0; n < 1400; n++) { const f = new THREE.Mesh(geo, m); scene.add(f); flakes.push({ f, x: (r0() - 0.5) * 240, y: r0() * 60, z: (r0() - 0.5) * 240, v: 3 + r0() * 3 }); } }
  on(t => flakes.forEach(p => { p.f.position.set(p.x + Math.sin(t + p.y) * 2 + ((t * 2) % 20), ((p.y - t * p.v) % 60 + 60) % 60, p.z); }));

  // ---------------- S1-S3: the wooden lodge ----------------
  const logTex = cvTex(64, 64, g => { g.fillStyle = '#8a5a34'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6a4024'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 2); });
  logTex.repeat.set(4, 2);
  const lodgeMat = new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.9 });
  const lodge = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [16, 7, 10], 0, [0, 0, 0], { material: lodgeMat }); for (const sx of [-1, 1]) { const r = kit.box(g, [17, 0.6, 6.6], 0xffffff, [0, 8.6, sx * 2.6], { center: true }); r.rotation.x = sx * 0.6; } kit.box(g, [1.4, 4, 1.4], 0x8a8a8a, [5, 8, 0]); kit.box(g, [2, 3, 0.3], 0x3a2414, [0, 0, 5.1]); return g; };
  const mainLodge = lodge(0, 0); mainLodge.visible = false;
  const clones = []; for (let n = 0; n < 12; n++) { const c = lodge(-40 + (n % 4) * 26, -70 - Math.floor(n / 4) * 22); c.visible = false; clones.push(c); }
  const lblYawn = kit.label(scene, 'YAWN...', [0, 22, -90], 8, { color: '#5a6a7a' }); lblYawn.visible = false;

  // ---------------- the ICEHOTEL ----------------
  const hotel = new THREE.Group(); scene.add(hotel);
  const sniceTex = cvTex(128, 128, g => { g.fillStyle = '#dde9f2'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(110,150,190,0.6)'; g.lineWidth = 3; for (let x = 0; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } for (let n = 0; n < 200; n++) { g.fillStyle = 'rgba(200,215,230,0.6)'; g.fillRect(r0() * 128, r0() * 128, 2, 2); } });
  sniceTex.repeat.set(10, 2);
  const sniceMat = new THREE.MeshStandardMaterial({ map: sniceTex, roughness: 0.85 });
  const clearIce = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.2, emissive: 0x2a6a8a, emissiveIntensity: 0.25 });
  const vaults = [];
  const vault = (x, z, len, R, ry) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, len, 24, 1, false, 0, Math.PI), sniceMat); m.rotation.set(0, ry, Math.PI / 2); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; hotel.add(m); vaults.push(m); return m; };
  vault(0, 0, 70, 6.5, 0);           // main hall along x
  for (let k = 0; k < 4; k++) vault(-24 + k * 16, -16, 26, 4.5, Math.PI / 2);
  // entrance portal of clear ice blocks + columns
  const portal = new THREE.Group(); portal.position.set(0, 0, 6.2); hotel.add(portal);
  for (let k = -2; k <= 2; k++) for (let y = 0; y < 4; y++) { if (Math.abs(k) < 1 && y < 3) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.6), clearIce); b.position.set(k * 2, 1 + y * 2, 0); portal.add(b); }
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 7, 10), clearIce); c.position.set(sx * 6.5, 3.5, 1.4); portal.add(c); }
  const hotelBlocks = []; hotel.traverse(o => { if (o.isMesh) hotelBlocks.push(o); });
  // river saw + ice block + forklift (S6)
  const SAWP = new THREE.Vector3((RX0 + RX1) / 2, 0, 30);
  const sawRig = new THREE.Group(); sawRig.position.copy(SAWP); scene.add(sawRig); sawRig.visible = false;
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.15, 24), kit.mat(0xcfd4d8, { metalness: 0.8, roughness: 0.3 })); blade.rotation.x = Math.PI / 2; blade.position.set(-3, 1.2, 0); sawRig.add(blade);
  kit.box(sawRig, [3, 1.2, 1.6], 0xd23c3c, [-5, 0, 0]);
  const iceBlock = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 1.5).scale(2, 2, 2), clearIce); iceBlock.position.set(2, 0.8, 0); sawRig.add(iceBlock);
  const fork = new THREE.Group(); fork.position.set(10, 0, 0); sawRig.add(fork); kit.box(fork, [4, 2.4, 3], 0xf2c230, [0, 0.5, 0]); kit.box(fork, [2, 2, 2.6], 0x333333, [0.5, 2.9, 0]); kit.box(fork, [0.3, 5, 2.6], 0x444444, [-2.2, 0, 0]);
  const lbl2t = kit.label(scene, '2 TONNES', [SAWP.x, 9, SAWP.z], 4, { color: '#ffd84a' }); lbl2t.visible = false;
  const cracks = []; for (let n = 0; n < 6; n++) { const c = kit.box(scene, [4 + n, 0.1, 0.25], 0x6aa8c0, [SAWP.x - 4 + n * 1.5, 0.08, SAWP.z + (n - 3) * 1.2]); c.visible = false; cracks.push(c); }
  // ice furniture showcase (S7) — an open-topped ice room
  const room = new THREE.Group(); room.position.copy(RP); scene.add(room); room.visible = false;
  for (const [w, d, x, z] of [[16, 0.8, 0, -6], [0.8, 12, -8, 0], [0.8, 12, 8, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), clearIce); m.position.set(x, 2, z); room.add(m); }
  const furn = [];
  { const bed = new THREE.Group(); room.add(bed); bed.position.set(-3, 0, -2); const b = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 6), clearIce); b.position.y = 0.5; bed.add(b); const skin = kit.box(bed, [3.6, 0.15, 5.4], 0x8a6a4a, [0, 1, 0]); const bag = kit.box(bed, [1.4, 0.6, 3.6], 0xe8742c, [0, 1.15, 0.6]); furn.push(bed); bed.userData.bag = bag;
    const chair = new THREE.Group(); room.add(chair); chair.position.set(4, 0, 0); const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 1.6), clearIce); s1.position.y = 0.5; chair.add(s1); const s2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2, 0.4), clearIce); s2.position.set(0, 1.5, -0.6); chair.add(s2); furn.push(chair);
    const bar = new THREE.Group(); room.add(bar); bar.position.set(3, 0, 4); const counter = new THREE.Mesh(new THREE.BoxGeometry(4, 1.6, 1.2), clearIce); counter.position.y = 0.8; bar.add(counter); for (let k = 0; k < 3; k++) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.5, 10), clearIce); gl.position.set(-1 + k, 1.85, 0); bar.add(gl); } furn.push(bar); }
  const lblIce = kit.label(scene, 'ALL ICE', [RP.x, 9, RP.z], 4.5, { color: '#9ad5ff' }); lblIce.visible = false;
  const drips = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), kit.mat(0x7ac8ff)); m.visible = false; scene.add(m); drips.push({ m, x: -30 + r0() * 60, z: (r0() - 0.5) * 12, s: r0() }); }
  const lblMelt = kit.label(scene, 'MELTING!', [0, 18, 6], 6, { color: '#ff4a2e', stroke: '#ffffff' }); lblMelt.visible = false;
  const lblSeason = kit.label(scene, 'SPRING', [0, 22, 6], 7, { color: '#7fb257' }); lblSeason.visible = false;
  const lblWinter = kit.label(scene, 'NEW WINTER, NEW HOTEL', [0, 22, 6], 5.5, { color: '#9ad5ff' }); lblWinter.visible = false;
  // art suites (S12): three open rooms with carvings
  const suites = []; const SUP = [[-24, -40], [0, -40], [24, -40]];
  const artIce = new THREE.MeshStandardMaterial({ color: 0x6ac4ff, transparent: true, opacity: 0.85, roughness: 0.05, metalness: 0.2, emissive: 0x1a6aaa, emissiveIntensity: 0.5 });
  SUP.forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); g.visible = false; const fl = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 14), sniceMat); fl.position.y = 0.2; g.add(fl); for (const [w, d, xx, zz] of [[18, 0.8, 0, -7], [0.8, 14, -9, 0], [0.8, 14, 9, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 5, d), sniceMat); m.position.set(xx, 2.5, zz); g.add(m); }
    if (i === 0) { for (let k = 0; k < 7; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.2 - k * 0.1, 12, 10), artIce); s.position.set(-5 + k * 1.7, 2 + Math.sin(k) * 1.4, -2); g.add(s); } }
    if (i === 1) { const moon = new THREE.Mesh(new THREE.TorusGeometry(3, 0.9, 10, 24, Math.PI * 1.3), artIce); moon.position.set(0, 4, -3); moon.rotation.z = 0.6; g.add(moon); }
    if (i === 2) { for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2 + k % 3 * 1.5, 6), artIce); c.position.set(-4 + (k % 3) * 4, 1 + (k % 3) * 0.75, -4 + Math.floor(k / 3) * 3); g.add(c); } }
    suites.push(g); });
  const lblArt = kit.label(scene, 'NEW ART EVERY YEAR', [0, 13, -40], 5.5, { color: '#ffd84a' }); lblArt.visible = false;
  const lblCold = kit.label(scene, '-5 °C', [RP.x - 3, 7.5, RP.z - 2], 4, { color: '#9ad5ff' }); lblCold.visible = false;
  const sleeper = kit.person(scene, [0, 0, 0], 1); sleeper.visible = false; sleeper.rotation.x = -Math.PI / 2;
  // chapel (S14)
  const chapel = new THREE.Group(); chapel.position.copy(CP); scene.add(chapel); chapel.visible = false;
  { const b = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 12), sniceMat); b.position.y = 3; chapel.add(b); const r = new THREE.Mesh(new THREE.ConeGeometry(6.2, 4, 4), sniceMat); r.position.y = 8; r.rotation.y = Math.PI / 4; chapel.add(r); const sp = new THREE.Mesh(new THREE.ConeGeometry(1, 6, 6), clearIce); sp.position.set(0, 12, 4); chapel.add(sp); const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 0.3), clearIce); door.position.set(0, 1.7, 6.1); chapel.add(door); }
  const couple = [kit.person(scene, [CP.x - 0.6, 0, CP.z + 8], 1), kit.person(scene, [CP.x + 0.6, 0, CP.z + 8], 1)]; couple.forEach(p => (p.visible = false));
  const hearts = []; for (let n = 0; n < 8; n++) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), kit.mat(0xff5a7a, { emissive: 0xff2a5a, emissiveIntensity: 0.4 })); scene.add(h); h.visible = false; hearts.push(h); }
  const lbl1989 = kit.label(scene, 'SINCE 1989', [CP.x, 20, CP.z + 4], 5.5, { color: '#ffd84a' }); lbl1989.visible = false;
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.5, 10), clearIce); glass.visible = false; scene.add(glass);
  const mmf = kit.bubble(scene, 'Mmmf! Stuck!', [0, 0, 0], 1.1); mmf.visible = false;
  // aurora
  const aurora = new THREE.Group(); scene.add(aurora); aurora.visible = false;
  const aMats = [];
  for (let k = 0; k < 3; k++) { const geo = new THREE.PlaneGeometry(500, 60, 60, 1); const m = new THREE.MeshBasicMaterial({ color: [0x2aff7a, 0x1ad0a0, 0x8a5aff][k], transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const mesh = new THREE.Mesh(geo, m); mesh.position.set(0, 120 + k * 15, -260 - k * 30); scene.add(mesh); aurora.add(mesh); aMats.push({ mesh, base: geo.attributes.position.array.slice(), k }); }
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, 20, 6);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.4, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1, 3, 0.12], 0x2a6fd8, [-0.7, 2.3, -0.2]); kit.box(medal, [1, 3, 0.12], 0xf2d22a, [0.7, 2.3, -0.2]); }
  const lblBack = kit.label(scene, 'IT ALWAYS COMES BACK', [0, 27, 6], 4.6, { color: '#ffd84a' }); lblBack.visible = false;
  const title = kit.label(scene, 'ICEHOTEL', [0, 25, 6], 8); title.visible = false;
  const sub = kit.label(scene, 'Jukkasjärvi, Sweden', [0, 20, 6], 3.4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const daySky = scene.background, dayFog = scene.fog.color.clone(), nightFog = new THREE.Color(0x0e1c38);
  const sun0 = sun.intensity, hemi0 = hemi.intensity;
  const nightSky = cvTex(4, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#050a1c'); gr.addColorStop(1, '#1a2f55'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); for (let n = 0; n < 0; n++); });
  nightSky.wrapS = nightSky.wrapT = THREE.ClampToEdgeWrapping;
  // ---------------- timeline ----------------
  const ROOF = new THREE.Vector3(6, 6.6, 0);
  const tMelt0 = T0(10) + 0.2, tSummer = T0(10) + D(10) * 0.45, tRebuild = T0(10) + D(10) * 0.6;
  on(t => {
    // night for the finale (aurora)
    const night = t >= T0(16);
    scene.background = night ? nightSky : daySky; scene.fog.color.copy(night ? nightFog : dayFog);
    sun.intensity = night ? sun0 * 0.35 : sun0; hemi.intensity = night ? hemi0 * 0.45 : hemi0;
    show(cBub, t, 0.6, T0(1)); client.rotation.y = Math.sin(t * 3) * 0.3;
    // lodge + clones
    vis(mainLodge, t, T0(1) + 0.3, T0(5)); if (mainLodge.visible) pop(mainLodge, t, T0(1) + 0.3);
    clones.forEach((c, n) => { const ta = T0(3) + 0.4 + n * 0.15; vis(c, t, ta, T0(5)); if (c.visible) pop(c, t, ta); });
    show(lblYawn, t, T0(3) + 2.4, T0(5));
    // the ice hotel: rises in S5, melts in S8/S10, rebuilds
    let build = t < T0(5) ? 0 : prog(t, T0(5) + 0.2, D(5) * 0.85, ease.out);
    let melt = 0;
    if (t >= T0(8)) melt = 0.12 * prog(t, T0(8) + 0.3, D(8));
    if (t >= tMelt0) melt = lerp(0.12, 1, prog(t, tMelt0, tSummer - tMelt0, ease.in));
    if (t >= tRebuild) { melt = 0; build = prog(t, tRebuild, T0(11) - tRebuild, ease.out); }
    const hy = Math.max(0.01, build * (1 - melt));
    hotel.visible = build > 0 && hy > 0.02; hotel.scale.set(1, hy, 1 + melt * 0.15);
    // seasons: snow -> grass -> snow
    const summer = t >= tMelt0 && t < tRebuild ? Math.min(prog(t, tSummer - 0.4, 0.5), 1 - prog(t, tRebuild - 0.5, 0.5)) : 0;
    groundMat.map = summer > 0.5 ? grassTex : snowTex; riverMat.color.copy(iceCol).lerp(waterCol, summer); riverMat.map = summer > 0.5 ? null : iceTex; riverMat.needsUpdate = true; groundMat.needsUpdate = true;
    pines.forEach(p => p.children.forEach((c, i) => { if (i > 0 && i % 2 === 0) c.visible = summer < 0.5; }));
    flakes.forEach(p => (p.f.visible = summer < 0.5));
    drips.forEach(d => { d.m.visible = t >= T0(8) && t < tSummer; if (d.m.visible) { const f = (t * 1.4 + d.s) % 1; d.m.position.set(d.x, 6.5 * hy * (1 - f), d.z + 6); } });
    show(lblMelt, t, T0(8) + 0.4, T0(9) + 0.4);
    show(lblSeason, t, tMelt0 + 0.5, tRebuild - 0.2); show(lblWinter, t, tRebuild + 0.2, T0(11));
    // saw + block (S6)
    vis(sawRig, t, T0(6), T0(7));
    if (sawRig.visible) { const u = (t - T0(6)) / D(6); blade.rotation.y = t * 20; blade.position.x = lerp(-6, 0, Math.min(1, u * 2)); const lift = prog(t, T0(6) + D(6) * 0.5, D(6) * 0.4, ease.inOut); iceBlock.position.set(2 + lift * 4, lerp(-1.2, 4, lift), 0); fork.position.x = lerp(14, 7.5, Math.min(1, u * 1.6)); }
    cracks.forEach((c, n) => (c.visible = t >= T0(6) + 0.3 + n * 0.2 && t < T0(7)));
    show(lbl2t, t, at(/^two|^2/i, T0(6)) ?? T0(6) + 3, T0(7));
    // ice room (S7, S13)
    const roomOn = (t >= T0(7) && t < T0(8)) || (t >= T0(13) && t < T0(14));
    room.visible = roomOn;
    furn.forEach((f, n) => { const base = t >= T0(13) ? T0(13) : T0(7); f.visible = roomOn && t >= base + 0.3 + n * 0.5; if (f.visible) pop(f, t, base + 0.3 + n * 0.5); });
    furn[0].userData.bag.visible = t >= T0(13);
    show(lblIce, t, T0(7) + 1.8, T0(8)); show(lblCold, t, (at(/^minus/i, T0(13)) ?? T0(13) + 3), T0(14));
    // art suites (S12)
    suites.forEach((g, n) => { const ta = T0(12) + 0.3 + n * 0.7; vis(g, t, ta, T0(13)); if (g.visible) pop(g, t, ta); });
    show(lblArt, t, T0(12) + 2.5, T0(13));
    // chapel (S14)
    vis(chapel, t, T0(14), T0(15)); if (chapel.visible) pop(chapel, t, T0(14));
    couple.forEach((p, n) => { p.visible = chapel.visible; if (p.visible) p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.15; });
    hearts.forEach((h, n) => { h.visible = t >= T0(14) + 1.5 && t < T0(15); if (h.visible) { const f = ((t - T0(14)) * 0.5 + n / 8) % 1; h.position.set(CP.x + Math.sin(n * 2.1) * 2, 2.4 + f * 5, CP.z + 8); } });
    show(lbl1989, t, at(/^1989/, T0(14)) ?? T0(14) + 1, T0(15));
    // Gus + glass (S15): at the bar in front of the hotel entrance
    let gOn = false; const GB = new THREE.Vector3(2, 0, 12);
    if (t >= T0(15) && t < T0(16)) { gOn = true; const u = prog(t, T0(15), D(15) * 0.35, ease.out); gus.position.set(GB.x - (1 - u) * 6, GB.y + (1 - u) * 4, GB.z + (1 - u) * 4); gus.rotation.set(0, 0, 0); gus.userData.flap(t, u < 1);
      const tug = t > T0(15) + D(15) * 0.55 ? Math.sin(t * 14) * 0.3 : 0; gus.position.x += tug; gus.rotation.z = tug * 0.4; }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(ROOF); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    glass.visible = t >= T0(15) && t < T0(16); glass.position.set(gus.position.x + 0.95, gus.position.y + 0.75, gus.position.z);
    mmf.position.set(gus.position.x, gus.position.y + 2, gus.position.z); show(mmf, t, T0(15) + D(15) * 0.6, T0(16));
    next.position.set(gus.position.x, gus.position.y + 2, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    // aurora + finale
    aurora.visible = t >= T0(16);
    if (aurora.visible) aMats.forEach(a => { const p = a.mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = a.base[i * 3]; p.setZ(i, Math.sin(x * 0.02 + t * 0.8 + a.k) * 20); p.setY(i, a.base[i * 3 + 1] + Math.sin(x * 0.03 + t * 1.3) * 6); } p.needsUpdate = true; });
    show(medal, t, T0(16) + 0.6, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblBack, t, T0(16) + 1.6, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(-260, -24, k), lerp(70, 3, k), lerp(-60, 38, k)], look: [lerp(-120, -30, k), lerp(0, 1.8, k), lerp(0, 30, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 34, radius2: 26, height: 6, height2: 10, a0: 1.2, a1: 0.2, lookY: 4 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(14, 10, u), 3, lerp(18, 14, u)], look: [0, 5, 0] }))
    .follow(T0(3), (t, u) => { const x = lerp(-70, 50, u); return { pos: [x, 12, -30], look: [x * 0.5, 2, -85] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(70, 40, k), lerp(30, 14, k), lerp(70, 50, k)], look: [0, 2, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 44, radius2: 32, height: 10, height2: 7, a0: -0.9, a1: 0.6, lookY: 4 }, push: 0 })
    .follow(T0(6), (t, u) => { const a = 1.2 - 1.4 * u; return { pos: [SAWP.x + Math.sin(a) * 16, 5, SAWP.z + Math.cos(a) * 16], look: [SAWP.x + 3, 2, SAWP.z] }; })
    .follow(T0(7), (t, u) => { const a = -1.3 + 2.6 * u; return { pos: [RP.x + Math.sin(a) * 13, 9, RP.z + Math.cos(a) * 13], look: [RP.x, 1.5, RP.z] }; })
    .follow(T0(8), (t, u) => { const x = lerp(-40, 40, u); return { pos: [x, 3, 18], look: [x * 0.7, 4, 0] }; })
    .follow(T0(9), (t, u) => ({ pos: [lerp(40, 20, u), 6, lerp(30, 22, u)], look: [lerp(10, 0, u), 3, 0] }))
    .add({ t0: T0(10), orbit: { center: [20, 0, 0], radius: 110, radius2: 85, height: 75, height2: 60, a0: -0.6, a1: 1.0, lookY: 0 }, push: 0 })
    .follow(T0(11), (t, u) => { const k = ease.out(u); return { pos: [lerp(-50, -20, k), lerp(20, 12, k), lerp(50, 30, k)], look: [0, 3, 0] }; })
    .follow(T0(12), (t, u) => { const x = lerp(-26, 26, u); return { pos: [x, 32, -6], look: [x * 0.5, 0, -42] }; })
    .follow(T0(13), (t, u) => { const a = 1.4 - 3.0 * u; return { pos: [RP.x - 3 + Math.sin(a) * 8, 5.5, RP.z - 2 + Math.cos(a) * 8], look: [RP.x - 3, 1.2, RP.z - 2] }; })
    .follow(T0(14), (t, u) => { const a = 0.9 - 1.2 * u; return { pos: [CP.x + Math.sin(a) * 26, lerp(4, 12, u), CP.z + 4 + Math.cos(a) * 26], look: [CP.x, 6, CP.z + 2] }; })
    .follow(T0(15), (t, u) => { const p = gus.position, a = 0.5 + 0.9 * u; return { pos: [p.x + Math.sin(a) * 5, p.y + 1.4, p.z + Math.cos(a) * 5], look: [p.x + 0.3, p.y + 0.6, p.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 52, radius2: 40, height: 22, height2: 26, a0: -1.3, a1: 0.9, lookY: 16 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 50, radius2: 44, height: 22, height2: 24, a0: 0.6, a1: -0.4, lookY: 16 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [ROOF.x, ROOF.y, ROOF.z], radius: 6, radius2: 4.5, height: 2.6, height2: 2, a0: 0.4, a1: 2.8, lookY: 0.8 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(9), T0(11), at(/^two|^2/i, T0(6)), at(/^1989/, T0(14)), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 2.4, T0(7) + 1.8, T0(8) + 0.4, T0(12) + 2.5, T0(15) + D(15) * 0.6, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.2, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

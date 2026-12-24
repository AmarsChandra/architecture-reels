// Hang Nga Guesthouse ("Crazy House"), Da Lat — scene + shot list. One block per script sentence.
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
  const r0 = rng(17);

  // ---------------- hills + pines ----------------
  const hAt = (x, z) => 6 * Math.sin(x * 0.012) * Math.cos(z * 0.01) + 10 * Math.sin((x + z) * 0.006) * (Math.hypot(x, z) > 70 ? 1 : Math.hypot(x, z) / 70) - 0;
  const flat = (x, z) => { const d = Math.hypot(x, z); const k = Math.min(1, Math.max(0, (d - 45) / 40)); return hAt(x, z) * k; };
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#86b45c'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 600; n++) { g.fillStyle = r0() < 0.5 ? '#729f4a' : '#9bc56d'; g.fillRect(r0() * 128, r0() * 128, 2, 4); } });
  grassTex.repeat.set(160, 160);
  const tg = new THREE.PlaneGeometry(1400, 1400, 140, 140); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, flat(p.getX(i), p.getZ(i))); tg.computeVertexNormals(); }
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(44, 48), new THREE.MeshStandardMaterial({ map: cvTex(64, 64, g => { g.fillStyle = '#c9b89a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b3a080'; for (let k = 0; k < 64; k += 8) { g.fillRect(k, 0, 1, 64); g.fillRect(0, k, 64, 1); } }), roughness: 0.95 })); plaza.material.map.repeat.set(10, 10); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.05; scene.add(plaza);
  const pine = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, flat(x, z), z); g.scale.setScalar(s); scene.add(g); kit.box(g, [0.5, 3, 0.5], 0x5a3f2a, [0, 0, 0]); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.0 - k * 0.5, 3.2, 8), kit.mat([0x2c5a3c, 0x346a44, 0x3c7a4c][k])); c.position.y = 3.4 + k * 1.8; c.castShadow = true; g.add(c); } return g; };
  for (let n = 0; n < 500; n++) { const a = r0() * Math.PI * 2, r = 50 + Math.pow(r0(), 0.7) * 500; pine(Math.sin(a) * r, Math.cos(a) * r, 1.6 + r0() * 1.8); }
  kit.city(scene, [-700, -700, 700, -260], { seed: 61, minH: 6, maxH: 24, cell: 26, fill: 0.5 });
  const client = kit.person(scene, [10, 0, 38], 1.1);
  const cBub = kit.bubble(scene, 'Make it a fairy tale!', [10, 2.6, 38], 1.4); cBub.visible = false;

  // ---------------- S1-S3: the square hotel ----------------
  const winTex = cvTex(64, 64, g => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a4a5a'; g.fillRect(16, 18, 32, 28); });
  winTex.repeat.set(8, 5);
  const plain = kit.box(scene, [34, 16, 14], 0, [0, 0, -6], { material: new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.8 }) }); plain.visible = false;
  const office = new THREE.Group(); office.position.set(0, 0, 18); scene.add(office); office.visible = false;
  for (const [w, d, x, z] of [[14, 0.4, 0, -5], [0.4, 10, -7, 0], [0.4, 10, 7, 0]]) kit.box(office, [w, 3.2, d], 0xe8e4da, [x, 0, z]);
  kit.box(office, [14, 0.2, 10], 0x9a9a9a, [0, 0, 0]);
  for (let k = 0; k < 6; k++) { const x = -4.5 + (k % 3) * 4.5, z = -2 + Math.floor(k / 3) * 4; kit.box(office, [2.4, 0.9, 1.2], 0xd8d0c0, [x, 0, z]); kit.box(office, [0.9, 0.6, 0.1], 0x222222, [x, 0.9, z - 0.3]); }
  const lblZzz = kit.label(scene, 'SLEEP HERE? NO.', [0, 7, 18], 3.2, { color: '#ff4a2e', stroke: '#ffffff' }); lblZzz.visible = false;

  // ---------------- the banyan tree house ----------------
  const barkTex = cvTex(64, 128, g => { g.fillStyle = '#d9b77a'; g.fillRect(0, 0, 64, 128); g.strokeStyle = '#b08850'; g.lineWidth = 3; for (let x = 4; x < 64; x += 9) { g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 128; y += 16) g.lineTo(x + Math.sin(y * 0.1 + x) * 3, y); g.stroke(); } g.fillStyle = '#c49a5e'; for (let n = 0; n < 40; n++) g.fillRect(r0() * 64, r0() * 128, 4, 2); });
  barkTex.repeat.set(8, 2);
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.85 });
  const house = new THREE.Group(); scene.add(house);
  const parts = []; // {obj, t: build order 0..1}
  const addPart = (o, k) => { house.add(o); parts.push({ o, k }); return o; };
  const tube = (pts, r, k, mat = barkMat) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, r, 10, false), mat); m.castShadow = m.receiveShadow = true; return addPart(m, k); };
  const TRUNKS = [[-14, -4, 24, 3.2], [2, -8, 30, 3.8], [16, -2, 22, 3.0], [-4, 8, 18, 2.6]];
  TRUNKS.forEach(([x, z, h, r], i) => {
    const pts = []; for (let k = 0; k <= 8; k++) { const y = k / 8 * h; pts.push([x + Math.sin(k * 0.9 + i) * 1.8, y, z + Math.cos(k * 0.7 + i) * 1.8]); }
    // flared base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 2.1, 5, 12), barkMat); base.position.set(x, 2.5, z); base.castShadow = true; addPart(base, 0.02 * i);
    tube(pts, r, 0.05 + i * 0.05);
    // branches
    for (let b = 0; b < 3; b++) { const y0 = h * (0.45 + b * 0.18), a = i * 1.7 + b * 2.1; tube([[x, y0, z], [x + Math.sin(a) * 5, y0 + 3, z + Math.cos(a) * 5], [x + Math.sin(a) * 9, y0 + 2 + b, z + Math.cos(a) * 9]], r * 0.35, 0.3 + i * 0.05 + b * 0.05); }
  });
  // roots draping over the ground and walls
  for (let n = 0; n < 26; n++) { const [x, z, h] = TRUNKS[n % 4]; const a = r0() * Math.PI * 2, L = 6 + r0() * 8; tube([[x, 4 + r0() * 6, z], [x + Math.sin(a) * L * 0.5, 2 + r0() * 2, z + Math.cos(a) * L * 0.5], [x + Math.sin(a) * L, 0.2, z + Math.cos(a) * L]], 0.35 + r0() * 0.3, 0.25 + r0() * 0.15); }
  // rooms: organic blobs with holey windows
  const roomMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.85, color: 0xf0e2c4 });
  const holeMat = kit.mat(0x2a2018);
  const ROOMS = [[-14, 12, -4, 5.5], [2, 16, -8, 6.5], [16, 10, -2, 5], [-4, 9, 8, 4.5], [8, 22, -6, 4.2]];
  ROOMS.forEach(([x, y, z, r], i) => { const g = new THREE.Group(); g.position.set(x, y, z); const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), roomMat); b.scale.set(1.25, 0.8, 1); b.castShadow = true; g.add(b);
    for (let k = 0; k < 5; k++) { const a = k * 1.25 + i, el = (r0() - 0.4) * 0.8; const w = new THREE.Mesh(new THREE.SphereGeometry(r * (0.12 + r0() * 0.12), 10, 8), holeMat); w.scale.set(1, 1.4, 0.3); w.position.set(Math.sin(a) * r * 1.2 * Math.cos(el), Math.sin(el) * r * 0.8, Math.cos(a) * r * Math.cos(el)); w.lookAt(0, 0, 0); g.add(w); }
    addPart(g, 0.55 + i * 0.06); });
  // web bridges between trunks
  const webMat = kit.mat(0x8a6a44);
  const webs = new THREE.Group(); house.add(webs); parts.push({ o: webs, k: 0.9 });
  for (const [a, b, y] of [[0, 1, 14], [1, 2, 12], [0, 3, 10], [3, 1, 18]]) { const A = TRUNKS[a], B = TRUNKS[b]; const mid = [(A[0] + B[0]) / 2, y - 2.5, (A[1] + B[1]) / 2]; const c = new THREE.CatmullRomCurve3([new THREE.Vector3(A[0], y, A[1]), new THREE.Vector3(...mid), new THREE.Vector3(B[0], y, B[1])]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.5, 8), barkMat); webs.add(m);
    // web pattern under each bridge
    const ctr = new THREE.Vector3(...mid).add(new THREE.Vector3(0, -2, 0)); for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2; kit.rod(webs, [ctr.x, ctr.y, ctr.z], [ctr.x + Math.cos(ang) * 3, ctr.y + Math.sin(ang) * 3, ctr.z], 0.08, 0x8a6a44); } for (const rr of [1.2, 2.2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.07, 4, 16), webMat); ring.position.copy(ctr); webs.add(ring); } }
  // zigzag stairs on trunk 1 (S12)
  const stairs = new THREE.Group(); house.add(stairs); stairs.visible = false;
  const stepPts = []; { const [x, z] = TRUNKS[1]; for (let k = 0; k < 40; k++) { const zig = Math.floor(k / 8) % 2 ? 1 : -1; const lx = x + 5 + ((k % 8) / 8 - 0.5) * 8 * zig, ly = 1 + k * 0.6; stepPts.push(new THREE.Vector3(lx, ly, z + 5.5)); const st = kit.box(stairs, [1.4, 0.25, 1.6], 0xc49a5e, [lx, ly, z + 5.5]); st.rotation.y = (r0() - 0.5) * 0.5; } }
  const climber = kit.person(scene, [0, 0, 0], 1); climber.visible = false;
  // animal rooms (S11)
  const animals = [];
  const animal = (kind, [x, y, z]) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); g.visible = false;
    const col = { bear: 0x7a5232, tiger: 0xf08a24, eagle: 0x6a4a2a, roo: 0xc89a6a }[kind];
    const head = new THREE.Mesh(new THREE.SphereGeometry(3, 20, 14), kit.mat(col)); head.castShadow = true; g.add(head);
    if (kind === 'tiger') { for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.18, 4, 24, Math.PI), kit.mat(0x222222)); s.rotation.set(0, Math.PI / 2, -0.8 + k * 0.4); g.add(s); } }
    const earY = kind === 'roo' ? 4.2 : 2.6, earS = kind === 'roo' ? [0.7, 2.6, 0.4] : [1, 1, 0.5];
    if (kind !== 'eagle') for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), kit.mat(col)); e.scale.set(...earS); e.position.set(sx * 1.9, earY, 0); g.add(e); }
    if (kind === 'eagle') { const w = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 10), kit.mat(0xffffff)); w.position.set(0, 1.4, 0.8); g.add(w); const beak = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 8), kit.mat(0xf2c230)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.6, 3.6); g.add(beak); }
    else { const snout = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), kit.mat(kind === 'tiger' ? 0xffffff : 0xd8b890)); snout.position.set(0, -0.6, 2.6); g.add(snout); }
    const eyes = []; for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(kind === 'eagle' ? 0xff3a1a : 0x111111, kind === 'eagle' ? { emissive: 0xff2a00, emissiveIntensity: 0.8 } : {})); e.position.set(sx * 1.1, 0.9, 2.7); g.add(e); eyes.push(e); }
    g.userData.eyes = eyes; animals.push(g); return g; };
  const bear = animal('bear', [-14, 17.5, -0.5]), tiger = animal('tiger', [16, 15, 1.5]), eagle = animal('eagle', [2, 23, -3.5]), roo = animal('roo', [-4, 13.5, 11.5]);
  // officials (S7) and labels
  const officials = [kit.person(scene, [-4, 0, 26], 1), kit.person(scene, [0, 0, 27], 1), kit.person(scene, [4, 0, 26], 1)]; officials.forEach(p => (p.visible = false));
  const boards = officials.map(p => { const b = kit.box(scene, [0.6, 0.8, 0.08], 0x8a6a44, [p.position.x + 0.3, 1.0, p.position.z - 0.3]); b.visible = false; return b; });
  const lblUnsafe = kit.label(scene, 'UNSAFE?!', [0, 34, 0], 8, { color: '#ff4a2e', stroke: '#ffffff' }); lblUnsafe.visible = false;
  const visitors = kit.crowd(scene, 40, [-25, 18, 25, 36], 0, 23); visitors.forEach(p => (p.visible = false));
  const lblRoom = kit.label(scene, 'ONE ROOM AT A TIME', [0, 29, 0], 6, { color: '#ffd84a' }); lblRoom.visible = false;
  const animalLbls = [['BEAR', bear], ['TIGER', tiger], ['EAGLE', eagle], ['KANGAROO', roo]].map(([n, g]) => { const l = kit.label(scene, n, [g.position.x, g.position.y + (n === 'KANGAROO' ? -4.6 : 5.2), g.position.z + 1], 2.4, { color: '#ffd84a' }); l.visible = false; return l; });
  const sign = new THREE.Group(); sign.position.set(-18, 0, 30); sign.rotation.y = 0.3; scene.add(sign); sign.visible = false;
  kit.box(sign, [0.4, 4, 0.4], 0x5a3f2a, [-3, 0, 0]); kit.box(sign, [0.4, 4, 0.4], 0x5a3f2a, [3, 0, 0]);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(8, 2.4, 0.3), [kit.mat(0x8a6a44), kit.mat(0x8a6a44), kit.mat(0x8a6a44), kit.mat(0x8a6a44), new THREE.MeshStandardMaterial({ map: cvTex(256, 80, g => { g.fillStyle = '#f2e2b0'; g.fillRect(0, 0, 256, 80); g.fillStyle = '#c0301a'; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CRAZY HOUSE', 128, 42); }) }), kit.mat(0x8a6a44)]); signBoard.position.y = 4.2; sign.add(signBoard);
  const lbl1990 = kit.label(scene, 'OPENED 1990', [-18, 10, 30], 3.6, { color: '#ffd84a' }); lbl1990.visible = false;
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const gBub = kit.bubble(scene, '...hi?', [0, 0, 0], 1.0); gBub.visible = false;
  const crowd = kit.crowd(scene, 90, [-40, 12, 40, 44], 0, 41); crowd.forEach(p => (p.visible = false));
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(2, 38, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.5, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.1, 3.4, 0.15], 0xd23c3c, [-0.8, 2.6, -0.2]); kit.box(medal, [1.1, 3.4, 0.15], 0xf2c230, [0.8, 2.6, -0.2]); }
  const lbl100k = kit.label(scene, '100,000 VISITORS A YEAR', [2, 46, 0], 4.6, { color: '#ffd84a' }); lbl100k.visible = false;
  const title = kit.label(scene, 'CRAZY HOUSE', [2, 44, 0], 7.5); title.visible = false;
  const sub = kit.label(scene, 'Da Lat, Vietnam · 1990', [2, 39, 0], 3.4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.5); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const TOP = new THREE.Vector3(TRUNKS[1][0] + Math.sin(8 * 0.9 + 1) * 1.8, TRUNKS[1][2] + 3.6, TRUNKS[1][1] + Math.cos(8 * 0.7 + 1) * 1.8);
  const EW = eagle.position.clone().add(new THREE.Vector3(0, 0.6, 5.2));
  on(t => {
    setGolden(prog(t, T0(15) - 0.3, 1.6));
    show(cBub, t, 0.6, T0(1)); client.rotation.y = Math.sin(t * 3) * 0.3;
    show(plain, t, T0(1) + 0.3, T0(5));
    vis(office, t, T0(3), T0(5)); if (office.visible) pop(office, t, T0(3));
    show(lblZzz, t, T0(3) + 2.2, T0(5));
    // the tree house grows in S5-S6, and rooms keep appearing in S9
    const grow = t < T0(5) ? 0 : prog(t, T0(5) + 0.1, D(5) + D(6) * 0.8, ease.inOut);
    parts.forEach(p => { const k = Math.min(1, Math.max(0, (grow - p.k * 0.8) / 0.25)); p.o.visible = k > 0; if (p.o.visible) { if (p.k > 0.5 && p.k < 0.88) p.o.scale.setScalar(Math.max(0.01, k < 1 ? ease.back(k) : 1)); else p.o.scale.set(1, Math.max(0.01, k), 1); } });
    // officials
    officials.forEach((p, n) => { p.visible = t >= T0(7) && t < T0(9); if (p.visible) p.rotation.y = Math.PI + Math.sin(t * 4 + n) * 0.4; boards[n].visible = p.visible; });
    show(lblUnsafe, t, T0(7) + 1.2, T0(9));
    visitors.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(11); if (p.visible) p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    show(lblRoom, t, T0(9) + 2.0, T0(10));
    // animals stay once built
    animals.forEach((g, n) => { const ta = T0(11) + 0.6 + n * 0.75; g.visible = t >= ta; if (g.visible) pop(g, t, ta, 0.5); });
    animalLbls.forEach((l, n) => show(l, t, T0(11) + 0.8 + n * 0.75, T0(12)));
    eagle.userData.eyes.forEach(e => { e.scale.y = t >= T0(14) && Math.sin(t * 3) > 0.95 ? 0.1 : 1; });
    // stairs + climber
    stairs.visible = t >= T0(12) && t < T0(13) + 0.5;
    climber.visible = stairs.visible; if (climber.visible) { const f = Math.min(0.999, (t - T0(12)) / D(12)) * (stepPts.length - 1); const i = Math.floor(f), p = stepPts[i].clone().lerp(stepPts[Math.min(stepPts.length - 1, i + 1)], f - i); climber.position.copy(p).add(new THREE.Vector3(0, 0.15 + Math.abs(Math.sin(t * 10)) * 0.2, 0)); }
    show(sign, t, T0(13) + 0.3, T0(14)); show(lbl1990, t, at(/^1990/, T0(13)) ?? T0(13) + 1, T0(14));
    // Gus at the eagle window
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) { gOn = true; const u = prog(t, T0(14), D(14) * 0.35, ease.out); gus.position.copy(EW).add(new THREE.Vector3((1 - u) * 10, (1 - u) * 4, (1 - u) * 8)); gus.rotation.set(0, Math.PI / 2 + (t > T0(14) + D(14) * 0.5 ? Math.sin(t * 25) * 0.08 : 0), 0); gus.userData.flap(t, u < 1); }
    else if (t >= T0(17) - 0.2) { gOn = true; gus.position.copy(TOP); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.9, gus.position.z); show(gBub, t, T0(14) + D(14) * 0.55, T0(15));
    next.position.set(gus.position.x, gus.position.y + 1.9, gus.position.z); show(next, t, T0(17) + 0.3, 1e9);
    crowd.forEach((p, n) => { p.visible = t >= T0(15); if (p.visible) p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    show(medal, t, T0(15) + 0.6, T0(16)); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lbl100k, t, at(/^hundred|^100/i, T0(15)) ?? T0(15) + 2.5, T0(16));
    show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(-200, 16, k), lerp(90, 3, k), lerp(200, 46, k)], look: [lerp(-60, 10, k), lerp(0, 1.8, k), lerp(60, 38, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, -6], radius: 50, radius2: 40, height: 8, height2: 12, a0: 1.0, a1: -0.2, lookY: 8 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(22, 18, u), 4, lerp(26, 22, u)], look: [0, 8, -6] }))
    .follow(T0(3), (t, u) => { const a = 1.0 - 1.6 * u; return { pos: [Math.sin(a) * 14, 8, 18 + Math.cos(a) * 14], look: [0, 0.8, 18] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(60, 40, k), lerp(30, 18, k), lerp(60, 44, k)], look: [0, 10, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 55, radius2: 42, height: 6, height2: 16, a0: -0.9, a1: 0.5, lookY: 12 }, push: 0 })
    .follow(T0(6), (t, u) => { const a = 0.6 - 1.6 * u; return { pos: [Math.sin(a) * 26, lerp(4, 26, u), Math.cos(a) * 26], look: [0, lerp(10, 20, u), -2] }; })
    .follow(T0(7), (t, u) => { const x = lerp(-14, 14, u); return { pos: [x, 2.2, 34], look: [x * 0.4, 10, 0] }; })
    .follow(T0(8), (t, u) => ({ pos: [lerp(30, 26, u), 10, lerp(34, 30, u)], look: [0, 12, 0] }))
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 48, radius2: 38, height: 12, height2: 20, a0: 0.8, a1: -0.6, lookY: 13 }, push: 0 })
    .follow(T0(10), (t, u) => { const k = ease.out(u); return { pos: [lerp(-40, -26, k), lerp(26, 20, k), lerp(30, 24, k)], look: [0, 16, 0] }; })
    .follow(T0(11), (t, u) => { const a = -0.9 + 1.8 * u; return { pos: [Math.sin(a) * 40, 18, Math.cos(a) * 40], look: [0, 17, 0] }; })
    .follow(T0(12), (t, u) => { const p = climber.position; return { pos: [p.x - 6, p.y + 2.5, p.z + 10], look: [p.x, p.y + 1, p.z] }; })
    .follow(T0(13), (t, u) => { const a = 0.9 - 1.0 * u; return { pos: [-18 + Math.sin(a) * 14, 5, 30 + Math.cos(a) * 14], look: [-18, 4, 30] }; })
    .follow(T0(14), (t, u) => { const p = eagle.position; const a = 0.6 + 0.6 * u; return { pos: [p.x + Math.sin(a) * 11, p.y + 1.5, p.z + Math.cos(a) * 11], look: [(p.x + gus.position.x) / 2, p.y + 0.5, (p.z + gus.position.z) / 2] }; })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 62, radius2: 52, height: 12, height2: 20, a0: -1.0, a1: 0.6, lookY: 24 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 60, radius2: 54, height: 14, height2: 18, a0: 0.7, a1: -0.4, lookY: 26 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(17), orbit: { center: [TOP.x, TOP.y, TOP.z], radius: 6, radius2: 4.5, height: 2.4, height2: 1.8, a0: 0.4, a1: 2.8, lookY: 0.8 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(10), at(/^1990/, T0(13)), T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 2.2, T0(7) + 1.2, T0(9) + 2.0, T0(11) + 0.8, T0(11) + 1.55, T0(11) + 2.3, T0(11) + 3.05, T0(14) + D(14) * 0.55, T0(16) + 0.6, T0(17) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.2, type: 'ding' }); sfx.push({ t: T0(15) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

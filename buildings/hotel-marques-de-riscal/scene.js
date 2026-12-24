// Hotel Marqués de Riscal, Elciego (Rioja Alavesa) — scene + shot list. One block per script sentence.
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
  const r0 = rng(52);

  // ---------------- vineyard country ----------------
  const hAt = (x, z) => { const d = Math.hypot(x, z); const k = Math.min(1, Math.max(0, (d - 60) / 90)); return k * (5 * Math.sin(x * 0.012 + 1) + 4 * Math.cos(z * 0.015) + 3) + (z < -120 ? (-(z + 120)) * 0.12 : 0); };
  const soilTex = cvTex(128, 128, g => { g.fillStyle = '#c8a878'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 700; n++) { g.fillStyle = r0() < 0.5 ? '#b8986a' : '#d8bc8e'; g.fillRect(r0() * 128, r0() * 128, 2, 2); } });
  soilTex.repeat.set(140, 140);
  const tg = new THREE.PlaneGeometry(1400, 1400, 120, 120); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hAt(p.getX(i), p.getZ(i))); tg.computeVertexNormals(); }
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1, transparent: true, opacity: 1 })); ground.receiveShadow = true; scene.add(ground);
  // vine rows
  const vineGeo = new THREE.SphereGeometry(0.7, 6, 4); vineGeo.scale(1, 0.8, 1); vineGeo.translate(0, 0.7, 0);
  const NV = 5200; const vines = new THREE.InstancedMesh(vineGeo, new THREE.MeshStandardMaterial({ color: 0x5a8a34, roughness: 0.85 }), NV); let nv = 0;
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
    for (let row = -40; row <= 40 && nv < NV; row++) for (let k = -40; k <= 40 && nv < NV; k++) { const x = k * 2.2, z = row * 3.2 + 30; if (Math.abs(x) < 26 && z > -32 && z < 30) continue; if (Math.hypot(x, z) > 170) continue; const y = hAt(x, z); sc.setScalar(0.8 + r0() * 0.4); m4.compose(new THREE.Vector3(x, y, z), q, sc); vines.setMatrixAt(nv++, m4); } vines.count = nv; }
  vines.castShadow = true; scene.add(vines);
  for (let n = 0; n < 120; n++) { const a = r0() * Math.PI * 2, r = 190 + r0() * 400; const x = Math.cos(a) * r, z = Math.sin(a) * r; kit.tree(scene, [x, hAt(x, z) - 0.2, z], 3 + r0() * 3); }
  // old village of Elciego behind
  const stoneM = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  const village = new THREE.Group(); scene.add(village);
  for (let n = 0; n < 70; n++) { const x = -90 + r0() * 180, z = -60 - r0() * 60; if (Math.abs(x) < 30 && z > -75) continue; const w = 6 + r0() * 6, h = 5 + r0() * 5, d = 6 + r0() * 5; const y = hAt(x, z); const b = kit.box(village, [w, h, d], 0, [x, y, z], { material: stoneM([0xd8c4a0, 0xcab48e, 0xe2d0ae][n % 3]) }); const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 2.4, 4), stoneM(0xb05a3a)); roof.rotation.y = Math.PI / 4; roof.position.set(x, y + h + 1.2, z); roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); village.add(roof); }
  { const cx = 20, cz = -96, y = hAt(cx, cz); kit.box(village, [22, 14, 12], 0, [cx, y, cz], { material: stoneM(0xd2bc94) }); for (const dx of [-8, 8]) { kit.box(village, [6, 30, 6], 0, [cx + dx, y, cz + 6], { material: stoneM(0xd8c49e) }); const sp = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6, 8), stoneM(0x8a8a7a)); sp.position.set(cx + dx, y + 33, cz + 6); village.add(sp); } }
  // the old winery (bodega) sheds
  for (let k = 0; k < 4; k++) kit.box(scene, [26, 8, 14], 0, [-60 + k * 30, hAt(-60 + k * 30, -42), -42], { material: stoneM(0xcfb88c) });

  // ---------------- S1-S3: the polite guesthouse ----------------
  const polite = new THREE.Group(); scene.add(polite); polite.visible = false;
  kit.box(polite, [26, 9, 14], 0, [0, 0, 0], { material: stoneM(0xd8c4a0) }); const pr = new THREE.Mesh(new THREE.ConeGeometry(19, 4, 4), stoneM(0xb05a3a)); pr.rotation.y = Math.PI / 4; pr.scale.set(1, 1, 0.55); pr.position.y = 11; polite.add(pr);
  for (let k = 0; k < 6; k++) { kit.box(polite, [1.8, 2.2, 0.2], 0x3a4a5a, [-10 + k * 4, 2, 7.05]); kit.box(polite, [1.8, 2.2, 0.2], 0x3a4a5a, [-10 + k * 4, 5.6, 7.05]); }
  const yawn = kit.label(scene, 'ZZZ...', [6, 16, 4], 3, { color: '#ffffff' }); yawn.visible = false;
  const lblBlend = kit.label(scene, 'BLENDS IN = BORING', [0, 18, 6], 2.6, { color: '#ff4a2e', stroke: '#ffffff' }); lblBlend.visible = false;
  const globe = new THREE.Group(); scene.add(globe); globe.visible = false; globe.position.set(0, 14, 8);
  { const gl = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), new THREE.MeshStandardMaterial({ map: cvTex(128, 64, g => { g.fillStyle = '#3a7ad8'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#5aaa4a'; for (let n = 0; n < 14; n++) { g.beginPath(); g.ellipse(r0() * 128, 10 + r0() * 44, 6 + r0() * 10, 4 + r0() * 6, 0, 0, 7); g.fill(); } }) })); globe.add(gl); }
  const plane = new THREE.Group(); globe.add(plane); kit.box(plane, [0.4, 0.3, 1.6], 0xffffff, [0, 0, 0], { center: true }); kit.box(plane, [1.8, 0.08, 0.4], 0xffffff, [0, 0, 0], { center: true });
  const noBub = kit.bubble(scene, 'Nah, skip it.', [0, 19, 8], 1.6); noBub.visible = false;

  // ---------------- the hotel: stone boxes on legs ----------------
  const hotel = new THREE.Group(); scene.add(hotel); hotel.visible = false;
  const sandM = new THREE.MeshStandardMaterial({ map: cvTex(64, 64, g => { g.fillStyle = '#d8b880'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) { g.fillStyle = '#c4a46e'; g.fillRect(0, y, 64, 1); } for (let n = 0; n < 200; n++) { g.fillStyle = r0() < 0.5 ? '#ccac76' : '#e2c48e'; g.fillRect(r0() * 64, r0() * 64, 2, 2); } }), roughness: 0.85, transparent: true, opacity: 1 });
  sandM.map.repeat.set(2, 2);
  const boxes = [];
  const SB = (sz, pos, ry = 0) => { const b = kit.box(hotel, sz, 0, pos, { material: sandM }); b.rotation.y = ry; b.geometry.translate(0, 0, 0); boxes.push(b); return b; };
  // legs/pillars + lower boxes, the hotel sits up off the vineyard
  const pillars = []; for (const [x, z] of [[-8, -6], [8, -6], [-8, 6], [8, 6], [0, 0]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 7, 16), stoneM(0xcab48e)); p.position.set(x, 3.5, z); p.castShadow = true; hotel.add(p); pillars.push(p); }
  SB([22, 5, 16], [0, 7, 0]); SB([16, 5, 14], [-3, 12, 1], 0.12); SB([14, 4.5, 11], [3, 17, -1], -0.18); SB([8, 3.2, 8], [-1, 21.5, 0], 0.3);
  // big windows with titanium visors
  const glassM = new THREE.MeshStandardMaterial({ color: 0x2a3848, roughness: 0.1, metalness: 0.4, emissive: 0xffc870, emissiveIntensity: 0 });
  const windows = [];
  for (const [w, y, z, x] of [[4, 8.2, 8.1, -6], [4, 8.2, 8.1, 0], [4, 8.2, 8.1, 6], [3.6, 13.2, 8.2, -6], [3.6, 13.2, 8.2, 0], [3.6, 18, 4.6, 2], [3.6, 18, 4.6, 6.5]]) { const g = kit.box(hotel, [w, 2.6, 0.2], 0, [x, y, z], { material: glassM }); windows.push(g); }
  // ---- titanium ribbons ----
  const corrTex = (c1, c2) => cvTex(64, 256, g => { for (let y = 0; y < 256; y += 8) { const gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, c1); gr.addColorStop(0.5, c2); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, y, 64, 8); } });
  const ribMats = {
    pink: new THREE.MeshStandardMaterial({ map: corrTex('#9a3a5e', '#e07aa0'), metalness: 0.55, roughness: 0.3, side: THREE.DoubleSide, emissive: 0xc8507a, emissiveIntensity: 0 }),
    gold: new THREE.MeshStandardMaterial({ map: corrTex('#a8802a', '#f2d070'), metalness: 0.6, roughness: 0.28, side: THREE.DoubleSide, emissive: 0xd8a83a, emissiveIntensity: 0 }),
    silver: new THREE.MeshStandardMaterial({ map: corrTex('#9aa0a8', '#f2f4f6'), metalness: 0.6, roughness: 0.25, side: THREE.DoubleSide, emissive: 0xc8ccd2, emissiveIntensity: 0 }),
  };
  Object.values(ribMats).forEach(m => m.map.repeat.set(1, 6));
  const ribbonGeo = (pts, w, twist) => { const c = new THREE.CatmullRomCurve3(pts); const N = 80, pos = [], uv = [], idx = []; const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= N; i++) { const u = i / N, p = c.getPointAt(u), T = c.getTangentAt(u); let side = new THREE.Vector3().crossVectors(T, up); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); side.applyAxisAngle(T, twist(u)); const ww = w * (0.55 + 0.45 * Math.sin(u * Math.PI)); for (const s of [-1, 1]) { const q = p.clone().addScaledVector(side, s * ww / 2); pos.push(q.x, q.y, q.z); uv.push(s < 0 ? 0 : 1, u * 6); } if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.curve = c; return g; };
  const ribbons = [];
  const RB = [
    ['pink', [[-24, 9, 6], [-14, 22, 9], [0, 26, 7], [14, 23, 3], [24, 12, 4]], 6.5, 0.6],
    ['gold', [[-20, 12, -9], [-10, 25, -6], [4, 27, -4], [16, 22, -8], [22, 10, -12]], 6, -0.5],
    ['silver', [[-6, 8, 18], [-4, 20, 12], [-2, 28, 2], [0, 24, -10], [2, 12, -20]], 5.5, 0.8],
    ['pink', [[8, 7, 18], [9, 19, 12], [8, 25, 0], [6, 21, -12], [4, 10, -18]], 5, -0.7],
    ['gold', [[-22, 15, 14], [-12, 24, 6], [-2, 25, -2], [8, 26, -8], [18, 17, -18]], 5, 0.4],
    ['silver', [[22, 14, 14], [12, 23, 8], [2, 27, 2], [-10, 23, -6], [-20, 13, -14]], 5.5, -0.4],
    ['pink', [[-16, 6, -16], [-8, 17, -10], [-2, 22, -2], [-6, 24, 8], [-14, 14, 16]], 4.5, 1.0],
    ['gold', [[16, 6, 16], [10, 18, 10], [4, 23, 3], [10, 25, -6], [18, 15, -14]], 4.5, -0.9],
  ];
  RB.forEach(([col, pts, w, tw], n) => { const g = ribbonGeo(pts.map((p, i) => new THREE.Vector3(p[0] * 0.92, (i === 0 || i === pts.length - 1) ? Math.max(p[1], 13) + 2 : p[1], p[2] * 0.92)), w * 1.55, u => tw * Math.sin(u * Math.PI * 1.5) + 0.15 * n); const m = new THREE.Mesh(g, ribMats[col]); m.castShadow = true; m.userData = { col, n, curve: g.userData.curve }; hotel.add(m); ribbons.push(m); });
  // grow ribbons via draw range
  const ribIdx = ribbons.map(r => r.geometry.index.count);
  // bridge to the old winery
  const bridge = kit.box(hotel, [4, 2, 28], 0, [-12, 9, -24], { material: sandM });

  // ---------------- labels / props ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblTi = L('TITANIUM RIBBONS', [0, 30, 8], 2.4, { color: '#ffd84a' });
  const chips = new THREE.Group(); scene.add(chips); chips.visible = false; chips.position.set(0, 20, 26);
  const bottle = new THREE.Group(); chips.add(bottle);
  { const bm = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 5, 20), new THREE.MeshStandardMaterial({ color: 0x5a1a2a, roughness: 0.2, metalness: 0.1 })); bm.position.y = 0; bottle.add(bm); const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.1, 2.2, 16), bm.material); nk.position.y = 3.5; bottle.add(nk); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 16), kit.mat(0xd8dce0, { metalness: 0.7, roughness: 0.2 })); cap.position.y = 5.0; bottle.add(cap);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 3.6, 20, 1, true), new THREE.MeshStandardMaterial({ map: cvTex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#e8c050'; g.lineWidth = 3; for (let k = -64; k < 128; k += 12) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); } }), transparent: true, metalness: 0.5, roughness: 0.3 })); net.material.map.repeat.set(3, 2); net.position.y = -0.4; bottle.add(net); }
  const swatches = ['pink', 'gold', 'silver'].map((c, n) => { const s = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.3), ribMats[c]); s.position.set(-5 + n * 5, -5.2, 0); chips.add(s); return s; });
  const lblPink = L('WINE', [-5, 12.4, 26], 1.4, { color: '#ffb0cc' }), lblGold = L('NETTING', [0, 12.4, 26], 1.4, { color: '#ffd84a' }), lblSilver = L('CAP', [5, 12.4, 26], 1.4, { color: '#ffffff' });
  // cellars under the ground
  const cellar = new THREE.Group(); scene.add(cellar); cellar.visible = false;
  for (let k = 0; k < 3; k++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 30, 20, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xa88a6a, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x3a2a1a, emissiveIntensity: 0.5 })); v.rotation.z = Math.PI / 2; v.rotation.y = Math.PI / 2; v.position.set(-12 + k * 12, -9, 0); cellar.add(v);
    for (let b = 0; b < 6; b++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 14), new THREE.MeshStandardMaterial({ color: 0x8a5a32, emissive: 0x4a2a10, emissiveIntensity: 0.6 })); br.rotation.x = Math.PI / 2; br.position.set(-12 + k * 12 + (b % 2 ? 1.6 : -1.6), -11.6, -10 + Math.floor(b / 2) * 9); cellar.add(br); } }
  const lblCellar = L('OLD WINE CELLARS', [0, -1.5, 20], 2.0, { color: '#ffd84a' });
  const crane = new THREE.Group(); scene.add(crane); crane.visible = false; crane.position.set(34, 0, 10);
  kit.box(crane, [6, 2.4, 3.4], 0xf2c230, [0, 0, 0]); kit.rod(crane, [0, 2.4, 0], [-18, 26, -4], 0.5, 0xf2c230);
  const lblNoCrane = L('NO HEAVY CRANES!', [26, 24, 10], 2.0, { color: '#ff4a2e', stroke: '#ffffff' });
  const scaffold = new THREE.Group(); hotel.add(scaffold); scaffold.visible = false; const scafBits = [];
  for (let y = 0; y <= 24; y += 4) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const x = Math.cos(a) * 16, z = Math.sin(a) * 14; const a2 = (k + 1) / 8 * Math.PI * 2; const r = kit.rod(scaffold, [x, y, z], [Math.cos(a2) * 16, y, Math.sin(a2) * 14], 0.12, 0x9aa0a8); r.userData.y = y; scafBits.push(r); if (y < 24) { const v = kit.rod(scaffold, [x, y, z], [x, y + 4, z], 0.12, 0x9aa0a8); v.userData.y = y; scafBits.push(v); } }
  const workers = [kit.person(scene, [14, 8, 10], 0.9), kit.person(scene, [-14, 12, -6], 0.9), kit.person(scene, [6, 20, 13], 0.9)]; workers.forEach(p => (p.visible = false));
  const lblScaf = L('LIGHT SCAFFOLDING', [0, 32, 8], 2.2, { color: '#ffd84a' });
  const qBub = kit.bubble(scene, 'Where do I sleep?', [0, 0, 0], 1.4); qBub.visible = false;
  const tourist = kit.person(scene, [-6, 0, 22], 1.0); tourist.visible = false;
  const lbl43 = L('43 ROOMS', [0, 32, 6], 2.6, { color: '#ffd84a' }), lbl11 = L('11 SUITES', [0, 29.4, 6], 1.6, { color: '#ffffff' });
  const roomGlow = []; for (let k = 0; k < 18; k++) { const b = boxes[k % 4]; const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 0.2), new THREE.MeshBasicMaterial({ color: 0xffd070 })); m.visible = false; roomGlow.push(m); scene.add(m); }
  const roomPos = [[-8, 8.3, 8.2], [-4, 8.3, 8.2], [0, 8.3, 8.2], [4, 8.3, 8.2], [8, 8.3, 8.2], [-8, 10.6, 8.2], [-4, 10.6, 8.2], [4, 10.6, 8.2], [8, 10.6, 8.2], [-7, 13.3, 8.3], [-3, 13.3, 8.3], [1, 13.3, 8.3], [-7, 15.4, 8.3], [1, 15.4, 8.3], [3, 18.2, 4.8], [7, 18.2, 4.8], [3, 20, 4.8], [7, 20, 4.8]];
  const lbl25 = L('25 M', [26, 13, 4], 2.4, { color: '#ffd84a' });
  const bar25 = new THREE.Group(); scene.add(bar25); bar25.visible = false; kit.rod(bar25, [22, 0, 4], [22, 25, 4], 0.18, 0xffd84a); kit.rod(bar25, [21, 25, 4], [23, 25, 4], 0.18, 0xffd84a); kit.rod(bar25, [21, 0.05, 4], [23, 0.05, 4], 0.18, 0xffd84a);
  const hat = L('PARTY HAT!', [0, 35, 0], 2.4, { color: '#ffb0cc' });
  const lbl2006 = L('OPENED 2006', [0, 34, 6], 2.6, { color: '#ffd84a' });
  const list = new THREE.Mesh(new THREE.PlaneGeometry(7, 9), new THREE.MeshBasicMaterial({ map: cvTex(210, 270, g => { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, 210, 270); g.fillStyle = '#1a1a1a'; g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.fillText('TRAVEL LIST', 105, 38); g.font = '600 20px sans-serif'; g.textAlign = 'left'; ['☐ Paris', '☐ Rome', '☑ Elciego!', '☐ Tokyo', '☐ New York'].forEach((s, i) => { g.fillStyle = i === 2 ? '#c8306a' : '#333'; g.fillText(s, 26, 84 + i * 38); }); }), side: THREE.DoubleSide })); list.position.set(-20, 14, 12); list.rotation.y = 0.5; scene.add(list); list.visible = false;
  const tourists = kit.crowd(scene, 30, [-14, 14, 14, 26], 0, 77); tourists.forEach(p => (p.visible = false));
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const gBub = kit.bubble(scene, 'Wheee!', [0, 0, 0], 1.4); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.3); next.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, 35, 4);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.3, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [0.7, 2.2, 0.1], 0xc8507a, [-0.5, 1.7, -0.1]); kit.box(medal, [0.7, 2.2, 0.1], 0xd8a83a, [0.5, 1.7, -0.1]); }
  const title = L('HOTEL MARQUÉS DE RISCAL', [0, 36, 2], 2.4); const sub = L('Frank Gehry · Elciego, Spain · 2006', [0, 33.6, 2], 1.3);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const slideC = ribbons[0].userData.curve; const SLIDE = u => slideC.getPointAt(Math.min(1, Math.max(0, u))).add(new THREE.Vector3(0, 0.9, 0));
  const PERCH = SLIDE(1);
  on(t => {
    setGolden(prog(t, T0(15) - 0.3, 1.8));
    // S1-S3 polite guesthouse + world shrug
    polite.visible = t >= T0(1) && t < T0(4) + 0.4; if (polite.visible) polite.scale.set(1, t < T0(4) ? Math.max(0.01, prog(t, T0(1) + 0.2, 0.8, ease.back)) : Math.max(0.01, 1 - prog(t, T0(4), 0.4)), 1);
    show(lblBlend, t, T0(2) + 0.2, T0(3)); show(yawn, t, T0(1) + 2.6, T0(2)); yawn.position.y = 16 + Math.sin(t * 2) * 0.6;
    globe.visible = t >= T0(3) && t < T0(4); if (globe.visible) { pop(globe, t, T0(3)); globe.rotation.y = t * 0.8; const a = t * 2.4; plane.position.set(Math.sin(a) * 3.8, Math.cos(a) * 1.2, Math.cos(a) * 3.8); plane.rotation.y = a + Math.PI / 2; }
    show(noBub, t, T0(3) + D(3) * 0.5, T0(4));
    // S5 hotel builds: legs, boxes, then ribbons whip on
    hotel.visible = t >= T0(5);
    if (hotel.visible) {
      pillars.forEach((p, n) => p.scale.set(1, Math.max(0.01, prog(t, T0(5) + n * 0.1, 0.5, ease.out)), 1));
      boxes.forEach((b, n) => { b.visible = t >= T0(5) + 0.6 + n * 0.4; if (b.visible && t < T0(6)) pop(b, t, T0(5) + 0.6 + n * 0.4); });
      bridge.visible = t >= T0(5) + 2.2;
      ribbons.forEach((r, n) => { const t1 = (at(/^ribbons/i, T0(5)) ?? T0(5) + 3.2) + n * 0.35; const k = prog(t, t1, 0.9, ease.out); r.visible = k > 0; r.geometry.setDrawRange(0, Math.floor(ribIdx[n] * k / 6) * 6); });
    }
    show(lblTi, t, at(/^titanium/i, T0(5)) ?? T0(5) + 3.5, T0(6));
    // S6 bottle → colours
    chips.visible = t >= T0(6) && t < T0(7); if (chips.visible) { pop(chips, t, T0(6) + 0.1); bottle.rotation.y = t * 0.8; swatches.forEach((s, n) => { const tt = at([/^pink/i, /^gold/i, /^silver/i][n], T0(6)) ?? T0(6) + 1.5 + n * 1.2; s.visible = t >= tt; if (s.visible) { const k = prog(t, tt, 0.4, ease.back); s.scale.setScalar(Math.max(0.01, k)); s.rotation.y = Math.sin(t * 3 + n) * 0.4; } }); }
    [lblPink, lblGold, lblSilver].forEach((l, n) => show(l, t, (at([/^pink/i, /^gold/i, /^silver/i][n], T0(6)) ?? T0(6) + 1.5 + n * 1.2) + 0.2, T0(7)));
    const flash = n => t >= T0(6) && t < T0(7) && t >= (at([/^pink/i, /^gold/i, /^silver/i][n], T0(6)) ?? 1e9) ? 0.35 * (1 - prog(t, at([/^pink/i, /^gold/i, /^silver/i][n], T0(6)), 1.2)) : 0;
    ribMats.pink.emissiveIntensity = flash(0); ribMats.gold.emissiveIntensity = flash(1); ribMats.silver.emissiveIntensity = flash(2);
    // S7 cellars x-ray
    const xr = t < T0(7) ? 0 : t < T0(9) - 0.3 ? prog(t, T0(7) + 0.2, 0.6) : 1 - prog(t, T0(9) - 0.3, 0.5);
    ground.material.opacity = 1 - 0.72 * xr; ground.material.depthWrite = xr < 0.5; cellar.visible = xr > 0.05; vines.visible = xr < 0.5;
    show(lblCellar, t, at(/^cellars/i, T0(7)) ?? T0(7) + 2, T0(8));
    // S8 crane swings in, then no; scaffolding instead
    crane.visible = t >= T0(8) && t < T0(8) + D(8) * 0.45; if (crane.visible) { pop(crane, t, T0(8)); crane.rotation.y = Math.sin(t * 2) * 0.1; crane.position.y = Math.sin(prog(t, T0(8) + 0.8, 0.4) * Math.PI) * -1.0; }
    show(lblNoCrane, t, T0(8) + 0.6, T0(8) + D(8) * 0.5);
    scaffold.visible = t >= T0(8) + D(8) * 0.4 && t < T0(9) + 0.3; scafBits.forEach(b => (b.visible = t >= T0(8) + D(8) * 0.4 + b.userData.y * 0.06));
    workers.forEach((p, n) => { p.visible = scaffold.visible && t >= T0(8) + D(8) * 0.55; p.rotation.y = Math.sin(t * 3 + n); });
    show(lblScaf, t, (at(/^scaffolding/i, T0(8)) ?? T0(8) + 3) - 0.2, T0(9));
    // S9-S10 rooms
    tourist.visible = t >= T0(9) && t < T0(11); if (tourist.visible) tourist.position.set(-6 + prog(t, T0(9), 2.5) * 4, 0, 22);
    show(qBub, t, T0(9) + 0.3, T0(10)); qBub.position.set(tourist.position.x, 3.6, 22);
    roomGlow.forEach((m, n) => { const tt = T0(10) + 0.4 + n * 0.14; m.visible = t >= tt && t < T0(12); if (m.visible) { m.position.set(...roomPos[n]); m.scale.setScalar(Math.max(0.01, prog(t, tt, 0.3, ease.back))); } });
    glassM.emissiveIntensity = Math.max(t >= T0(10) && t < T0(12) ? 0.8 : 0, prog(t, T0(15) + 0.5, 2) * 1.2);
    show(lbl43, t, at(/^forty/i, T0(10)) ?? T0(10) + 1.5, T0(11)); show(lbl11, t, at(/^eleven/i, T0(10)) ?? T0(10) + 3, T0(11));
    // S12 25 m + party hat
    show(lbl25, t, at(/^twenty/i, T0(12)) ?? T0(12) + 1.5, T0(13)); show(bar25, t, at(/^twenty/i, T0(12)) ?? T0(12) + 1.5, T0(13)); show(hat, t, at(/^party/i, T0(12)) ?? T0(12) + 4, T0(13));
    // S13 2006 + travel list + tourists
    show(lbl2006, t, at(/^2006|^two/i, T0(13)) ?? T0(13) + 1, T0(14)); show(list, t, at(/^travel/i, T0(13)) ?? T0(13) + 3, T0(14));
    tourists.forEach((p, n) => { p.visible = t >= T0(13) + 1.2; if (p.visible) { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.15; p.rotation.y = Math.PI; } });
    // S14 Gus slides down the pink ribbon; S17 perched
    let gOn = false;
    if (t >= T0(14) && t < T0(15) + 0.4) { gOn = true; const u = prog(t, T0(14) + 0.3, D(14) * 0.85, ease.inOut); const uu = 0.42 + 0.58 * u; gus.position.copy(t < T0(14) + 0.3 ? SLIDE(0.42).add(new THREE.Vector3(0, 6 * (1 - prog(t, T0(14), 0.3)), 0)) : SLIDE(uu)); const tg = slideC.getTangentAt(Math.min(0.999, uu)); gus.rotation.set(0, Math.atan2(tg.x, tg.z), 0); gus.userData.flap(t, u < 0.05); }
    else if (t >= T0(17) - 0.2) { gOn = true; gus.position.copy(SLIDE(0.5)); gus.rotation.set(0, 0.4 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 2, gus.position.z); show(gBub, t, T0(14) + 0.8, T0(15));
    next.position.set(gus.position.x, gus.position.y + 2.2, gus.position.z); show(next, t, T0(17) + 0.3, 1e9);
    // S15 finale glow
    const g15 = prog(t, T0(15) + 0.4, 2) * (t >= T0(15) ? 1 : 0); if (t >= T0(15)) { ribMats.pink.emissiveIntensity = 0.18 * g15; ribMats.gold.emissiveIntensity = 0.18 * g15; }
    show(medal, t, T0(15) + 1.0, T0(16)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(title, t, T0(16) + 0.3, T0(17)); show(sub, t, T0(16) + 0.8, T0(17));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.2)); const a = lerp(-1.2, 0.3, k), r = lerp(120, 50, k); return { pos: [Math.sin(a) * r, lerp(40, 10, k), Math.cos(a) * r], look: [lerp(10, 0, k), lerp(4, 6, k), lerp(-80, -30, k)] }; })
    .follow(T0(1), (t, u) => { const a = 1.1 - 2.0 * u, r = lerp(42, 26, u); return { pos: [Math.sin(a) * r, lerp(4, 12, u), Math.cos(a) * r], look: [0, 6, 0] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(28, 12, u), lerp(6, 10, u), lerp(34, 20, u)], look: [0, 9, 0] }))
    .follow(T0(3), (t, u) => { const a = -0.9 + 2.0 * u; return { pos: [Math.sin(a) * 15, 16, 8 + Math.cos(a) * 15], look: [0, 14, 8] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(70, 54, k), lerp(30, 22, k), lerp(70, 54, k)], look: [0, 10, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 60, radius2: 38, height: 5, height2: 22, a0: 1.6, a1: -0.8, lookY: 14 }, push: 0 })
    .follow(T0(6), (t, u) => { const a = 0.3 - 0.8 * u; return { pos: [Math.sin(a) * 18, 21, 26 + Math.cos(a) * 18], look: [0, 19, 26] }; })
    .follow(T0(7), (t, u) => { const a = 0.9 + 0.9 * u; return { pos: [Math.sin(a) * 56, lerp(10, 2, u), Math.cos(a) * 56], look: [0, lerp(4, -6, u), 0] }; })
    .follow(T0(8), (t, u) => { const a = 0.8 - 2.2 * u, r = lerp(56, 36, u); return { pos: [Math.sin(a) * r, lerp(14, 24, u), Math.cos(a) * r], look: [6, 13, 4] }; })
    .follow(T0(9), (t, u) => ({ pos: [lerp(-10, -2, u), 3, lerp(36, 32, u)], look: [-2, lerp(3, 12, u), 10] }))
    .follow(T0(10), (t, u) => { const a = -0.5 + 1.0 * u; return { pos: [Math.sin(a) * 34, lerp(11, 16, u), Math.cos(a) * 34], look: [0, 13, 4] }; })
    .follow(T0(11), (t, u) => { const a = 0.9 - 1.4 * u, r = lerp(52, 36, u); return { pos: [Math.sin(a) * r, 18, Math.cos(a) * r], look: [0, 16, 0] }; })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u); const a = 1.3 - 0.9 * k, r = lerp(110, 52, k); return { pos: [Math.sin(a) * r, lerp(24, 12, k), Math.cos(a) * r], look: [0, lerp(14, 16, k), 0] }; })
    .add({ t0: T0(13), orbit: { center: [0, 0, 6], radius: 60, radius2: 46, height: 8, height2: 20, a0: -0.8, a1: 0.5, lookY: 15 }, push: 0 })
    .follow(T0(14), (t, u) => { const g = SLIDE(0.42 + 0.58 * prog(t, T0(14) + 0.3, D(14) * 0.85, ease.inOut)); return { pos: [g.x + 8, g.y + 5, g.z + 12], look: [g.x, g.y, g.z] }; })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 72, radius2: 52, height: 6, height2: 22, a0: 1.3, a1: -0.4, lookY: 16 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 62, radius2: 48, height: 12, height2: 16, a0: -0.8, a1: 0.8, lookY: 22 }, ease: ease.inOut, push: 0, drift: 0 })
    .follow(T0(17), (t, u) => { const p = SLIDE(0.5); const a = 0.2 + 2.6 * u, r = lerp(10, 6, u); return { pos: [p.x + Math.sin(a) * r, p.y + 2.2, p.z + Math.cos(a) * r], look: [p.x, p.y + 0.6, p.z] }; });

  dir.punch([T0(2), T0(4), (at(/^ribbons/i, T0(5)) ?? T0(5) + 3.2), T0(8) + 0.6, at(/^2006|^two/i, T0(13)), T0(16) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 2.6, T0(2) + 0.2, T0(3) + D(3) * 0.5, T0(7) + 2, T0(8) + 0.6, T0(9) + 0.3, T0(12) + 4, T0(14) + 0.8, T0(15) + 1.0, T0(16) + 0.3, T0(17) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: (at(/^ribbons/i, T0(5)) ?? T0(5) + 3.2) + 0.4, type: 'ding' }); sfx.push({ t: T0(15) + 1.0, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

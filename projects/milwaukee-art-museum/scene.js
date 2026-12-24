// Milwaukee Art Museum (Quadracci Pavilion, Santiago Calatrava) — scene + shot list. One block per script sentence.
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
  const r0 = rng(29);
  const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

  // ---------------- park, lake, city ----------------
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#7fb55a'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 700; n++) { g.fillStyle = r0() < 0.5 ? '#6c9f49' : '#94c46c'; g.fillRect(r0() * 128, r0() * 128, 2, 4); } });
  grassTex.repeat.set(120, 120);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.x = -680; ground.receiveShadow = true; scene.add(ground); // ends at x = 120
  const lake = kit.water(scene, [2400, 2400], [1320, -0.4, 0]);
  const wave = new THREE.Group(); scene.add(wave);
  for (let n = 0; n < 900; n++) { const m = kit.box(wave, [3 + r0() * 6, 0.06, 0.35], 0xd8f0ff, [126 + Math.pow(r0(), 1.6) * 420, -0.3, -400 + r0() * 800]); m.userData.ph = r0() * 6; }
  const shore = kit.box(scene, [8, 1.2, 1600], 0xbdb5a5, [118, -1, 0]);
  const plazaTex = cvTex(64, 64, g => { g.fillStyle = '#e4e0d6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#a8a193'; for (let k = 0; k < 64; k += 16) { g.fillRect(k, 0, 1, 64); g.fillRect(0, k, 64, 1); } });
  plazaTex.repeat.set(50, 35);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(200, 140), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.9 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(20, 0.06, 10); plaza.receiveShadow = true; scene.add(plaza);
  kit.city(scene, [-760, -500, -200, 500], { seed: 71, minH: 16, maxH: 90, cell: 30, fill: 0.72 });
  for (let n = 0; n < 160; n++) { const x = -190 + r0() * 290, z = -240 + r0() * 480; if (Math.abs(z - 10) < 75 && x > -80) continue; kit.tree(scene, [x, 0, z], 1.6 + r0() * 1.4); }
  // road between the city and the museum
  kit.box(scene, [14, 0.1, 1600], 0x5a5c60, [-120, 0, 0]);
  const carsG = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [-120 + (n % 2 ? 3 : -3), 0, -300 + n * 60], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff][n % 4], n % 2 ? Math.PI / 2 : -Math.PI / 2); carsG.push(c); }

  const client = kit.person(scene, [104, 0, 6], 1.1);
  const cBub = kit.bubble(scene, 'Something special, please!', [104, 2.7, 6], 1.3); cBub.visible = false;

  // ---------------- S1-S3: the plain glass box ----------------
  const box = new THREE.Group(); box.position.set(0, 0, 0); scene.add(box); box.visible = false;
  kit.box(box, [44, 12, 30], 0, [0, 0, 0], { material: new THREE.MeshStandardMaterial({ color: 0x9fd0ea, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2 }) });
  kit.box(box, [46, 0.8, 32], 0xf2f2ee, [0, 12, 0]);
  for (let k = -5; k <= 5; k++) { kit.box(box, [0.4, 12, 0.4], 0xf2f2ee, [k * 4.3, 0, 15]); kit.box(box, [0.4, 12, 0.4], 0xf2f2ee, [k * 4.3, 0, -15]); }
  const easelP = new THREE.Group(); easelP.position.set(0, 0, 6); box.add(easelP);
  kit.box(easelP, [0.2, 4, 0.2], 0x6a4a2a, [-1.4, 0, 0]); kit.box(easelP, [0.2, 4, 0.2], 0x6a4a2a, [1.4, 0, 0]);
  const paintTex = cvTex(128, 96, g => { g.fillStyle = '#3a6ad8'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(90, 30, 16, 0, 7); g.fill(); g.fillStyle = '#2a8a3a'; g.fillRect(0, 62, 128, 34); g.fillStyle = '#d23c3c'; g.fillRect(24, 44, 26, 22); g.fillStyle = '#7a2a1a'; g.beginPath(); g.moveTo(20, 46); g.lineTo(37, 30); g.lineTo(54, 46); g.fill(); });
  const paintMat = new THREE.MeshStandardMaterial({ map: paintTex, roughness: 0.8 });
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2), paintMat); painting.position.set(0, 4.4, 0.15); easelP.add(painting);
  kit.box(easelP, [4.6, 3.6, 0.2], 0xc8a040, [0, 2.6, 0]);
  const rays = new THREE.Group(); scene.add(rays); rays.visible = false;
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.28, depthWrite: false });
  for (let n = 0; n < 7; n++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 90, 10, 1, true), rayMat); r.position.set(-12 + n * 4, 45, 6 + (n % 2) * 3); r.rotation.z = 0.5; r.rotation.x = 0.15; rays.add(r); }
  const lblOuch = kit.label(scene, 'PAINTINGS HATE SUN', [0, 22, 6], 4.4, { color: '#ff4a2e', stroke: '#ffffff' }); lblOuch.visible = false;

  // ---------------- the Quadracci Pavilion ----------------
  const panelTex = cvTex(64, 64, g => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c8c8c0'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64); g.fillStyle = '#e2e2dc'; g.fillRect(32, 0, 1, 64); }); panelTex.repeat.set(1, 1);
  const white = kit.mat(0xf6f6f2, { roughness: 0.55 });
  const panel = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.6 });
  const panelBox = (parent, size, pos) => { const m = kit.box(parent, size, 0, pos, { material: panel }); const geo = m.geometry, uv = geo.attributes.uv, n = geo.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5 ? [size[2], size[1]] : Math.abs(n.getY(i)) > 0.5 ? [size[0], size[2]] : [size[0], size[1]]; uv.setXY(i, uv.getX(i) * ax[0] / 4, uv.getY(i) * ax[1] / 4); } return m; };
  const pav = new THREE.Group(); scene.add(pav);
  const build = []; // {o, k}
  const addB = (o, k) => { pav.add(o); build.push({ o, k }); return o; };
  // low podium + gallery wing running south along the shore
  const podium = panelBox(pav, [70, 6, 44], [-4, 0, 0]); build.push({ o: podium, k: 0 });
  const gallery = new THREE.Group(); addB(gallery, 0.15);
  panelBox(gallery, [26, 7, 110], [44, 0, 78]);
  for (let k = 0; k < 18; k++) { const z = 26 + k * 6.2; const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.5, 6, 16, Math.PI), white); arch.rotation.y = Math.PI / 2; arch.position.set(57.4, 3.4, z); gallery.add(arch); kit.box(gallery, [1, 3.4, 1], 0, [57.4, 0, z - 3.2], { material: white }); }
  // old memorial building (the boxy neighbour to the south-west)
  const memorial = new THREE.Group(); addB(memorial, 0.1);
  kit.box(memorial, [40, 8, 40], 0x9a958a, [-20, 0, 74]); kit.box(memorial, [52, 10, 52], 0xe8e6de, [-20, 8, 74]);
  for (let k = 0; k < 4; k++) kit.box(memorial, [52.4, 1, 0.6], 0x55606a, [-20, 11 + k * 1.8, 100.1]);
  // Windhover Hall: a tall glass tent with white ribs, pointing east at the lake
  const SPX0 = -24, SPX1 = 26;                      // spine extent along x
  const hallH = x => 6 + 22 * Math.pow(Math.sin(Math.PI * (x - SPX0 + 4) / (SPX1 - SPX0 + 8)), 0.55);
  const hallW = x => 3 + 9 * Math.pow(Math.sin(Math.PI * (x - SPX0 + 4) / (SPX1 - SPX0 + 8)), 0.7);
  const ribs = new THREE.Group(); addB(ribs, 0.3);
  const NR = 17;
  for (let k = 0; k <= NR; k++) { const x = lerp(SPX0, SPX1, k / NR), h = hallH(x), w = hallW(x);
    for (const s of [-1, 1]) kit.rod(ribs, [x, 6, s * w], [x, h, 0], 0.32, 0, { material: white }); }
  kit.rod(ribs, [SPX0 - 3, 6, 0], [SPX1 + 6, 6, 0], 0.01, 0xffffff);
  // glass skin
  { const pos = [], idx = []; const NX = 34;
    for (let i = 0; i <= NX; i++) { const x = lerp(SPX0, SPX1, i / NX), h = hallH(x), w = hallW(x); pos.push(x, 6, -w, x, h, 0, x, 6, w); }
    for (let i = 0; i < NX; i++) { const a = i * 3, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const glass = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8fc8e8, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false }));
    addB(glass, 0.45); }
  // prow tip over the plaza
  const prow = new THREE.Group(); addB(prow, 0.5);
  kit.rod(prow, [SPX1, 6, 0], [SPX1 + 12, 2, 0], 0.5, 0, { material: white });
  kit.rod(prow, [SPX1 - 4, hallH(SPX1 - 4), 0], [SPX1 + 12, 2, 0], 0.4, 0, { material: white });

  // ---------------- the wings (Burke Brise Soleil) ----------------
  const SPY = 30;                    // spine height
  const NF = 36;                     // fins per side, 72 in all
  const wings = new THREE.Group(); wings.position.set(0, 0, 0); scene.add(wings); wings.visible = false;
  const mast0 = new THREE.Vector3(SPX0 - 2, 6, 0), spineA = new THREE.Vector3(SPX0 + 2, SPY - 3, 0), spineB = new THREE.Vector3(SPX1 - 2, SPY + 3, 0);
  kit.rod(wings, spineA.toArray(), spineB.toArray(), 0.9, 0, { material: white });
  kit.rod(wings, mast0.toArray(), spineA.toArray(), 0.7, 0, { material: white });
  const finMat = kit.mat(0xffffff, { roughness: 0.35, metalness: 0.2 });
  const sensorMat = kit.mat(0x30ff60, { emissive: 0x20ff40, emissiveIntensity: 1.2 });
  const fins = [];                   // {piv, side, i, L}
  for (let i = 0; i < NF; i++) { const u = (i + 0.5) / NF; const p = spineA.clone().lerp(spineB, u);
    const L = 8 + 24 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.12)), 0.7);
    for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.copy(p); wings.add(piv);
      const geo = new THREE.BoxGeometry(0.55, 0.22, L); geo.translate(0, 0, s * L / 2);
      // taper the outer end
      { const a = geo.attributes.position; for (let v = 0; v < a.count; v++) { const z = Math.abs(a.getZ(v)) / L; a.setX(v, a.getX(v) * (1 - 0.6 * z)); } }
      const m = new THREE.Mesh(geo, finMat); m.castShadow = true; piv.add(m);
      const sen = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), sensorMat); sen.position.z = s * L * 0.92; sen.visible = false; piv.add(sen);
      fins.push({ piv, side: s, i, L, sen }); } }
  const tipFin = fins.find(f => f.i === Math.round(NF * 0.42) && f.side === 1);
  const angOpen = 0.18, angShut = 1.42;
  const setWings = (open, t) => { fins.forEach(f => { const ripple = 0.0; const a = lerp(angShut, angOpen, open) + ripple; f.piv.rotation.x = f.side === 1 ? -a : a; }); };

  // labels + props
  const lbl72 = kit.label(scene, '72 STEEL FINS', [0, 72, 0], 7, { color: '#ffd84a' }); lbl72.visible = false;
  const lbl217 = kit.label(scene, '217 FT', [0, 44, 0], 7, { color: '#ffd84a' }); lbl217.visible = false;
  const spanBar = new THREE.Group(); scene.add(spanBar); spanBar.visible = false;
  kit.rod(spanBar, [0, 39, -33], [0, 39, 33], 0.35, 0xffd84a); kit.rod(spanBar, [0, 37.5, -33], [0, 40.5, -33], 0.35, 0xffd84a); kit.rod(spanBar, [0, 37.5, 33], [0, 40.5, 33], 0.35, 0xffd84a);
  const lbl90 = kit.label(scene, '90 TONS', [0, 50, 0], 7, { color: '#ffd84a' }); lbl90.visible = false;
  const windG = new THREE.Group(); scene.add(windG); windG.visible = false;
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const streaks = []; for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(9 + r0() * 8, 0.18, 0.18), windMat); m.userData = { y: 8 + r0() * 40, z: -60 + r0() * 120, sp: 50 + r0() * 30, ph: r0() * 200 }; windG.add(m); streaks.push(m); }
  const lbl23 = kit.label(scene, '23 MPH? CLOSE!', [0, 72, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' }); lbl23.visible = false;
  const lblNoon = kit.label(scene, 'NOON FLAP!', [0, 52, 0], 6.5, { color: '#ffd84a' }); lblNoon.visible = false;
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe066 })); sunBall.position.set(0, 120, -40); scene.add(sunBall); sunBall.visible = false;
  // pedestrian bridge with a leaning mast
  const bridge = new THREE.Group(); scene.add(bridge);
  const BX0 = -30, BX1 = -118;                         // from the hall west to the city
  const deck = kit.box(bridge, [Math.abs(BX1 - BX0), 0.9, 4], 0, [(BX0 + BX1) / 2, 7, 0], { material: white });
  kit.box(bridge, [Math.abs(BX1 - BX0), 1.1, 0.15], 0xcfd6dc, [(BX0 + BX1) / 2, 7.9, 2]); kit.box(bridge, [Math.abs(BX1 - BX0), 1.1, 0.15], 0xcfd6dc, [(BX0 + BX1) / 2, 7.9, -2]);
  const MB = new THREE.Vector3(-46, 7, 0), MT = new THREE.Vector3(-82, 62, 0);
  const mastRod = kit.rod(bridge, MB.toArray(), MT.toArray(), 1.1, 0, { material: white });
  const cables = new THREE.Group(); bridge.add(cables);
  for (let k = 0; k < 12; k++) { const u = 0.25 + k * 0.065; const top = MB.clone().lerp(MT, u); const dx = BX0 - 2 - k * 7.3; for (const s of [-1, 1]) kit.rod(cables, top.toArray(), [dx, 7.6, s * 1.9], 0.07, 0xdfe4ea); }
  for (let k = 0; k < 6; k++) { const x = BX0 - 14 - k * 13; kit.box(bridge, [1.4, 7, 1.4], 0, [x, 0, 0], { material: white }); }
  bridge.visible = false;
  const bridgeWalkers = kit.crowd(scene, 14, [BX1 + 6, -1.2, BX0 - 6, 1.2], 7.4, 52); bridgeWalkers.forEach(p => (p.visible = false));
  const lbl2001 = kit.label(scene, 'OPENED 2001', [0, 50, 0], 6.5, { color: '#ffd84a' }); lbl2001.visible = false;
  const lblCard = kit.label(scene, 'POSTCARD STAR', [0, 42, 0], 5, { color: '#ffffff' }); lblCard.visible = false;
  const crowd = kit.crowd(scene, 110, [20, -45, 80, 40], 0, 63); crowd.forEach(p => (p.visible = false));
  const postcard = new THREE.Group(); scene.add(postcard); postcard.visible = false;
  { const fr = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 19), new THREE.MeshBasicMaterial({ map: cvTex(240, 400, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 240, 400); g.clearRect(12, 12, 216, 312); g.fillStyle = '#d23c3c'; g.font = '900 26px sans-serif'; g.textAlign = 'center'; g.fillText('GREETINGS FROM', 120, 356); g.fillText('MILWAUKEE', 120, 388); }), transparent: true, side: THREE.DoubleSide, depthTest: false })); fr.renderOrder = 9; postcard.add(fr); }
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gBub = kit.bubble(scene, 'WHEEEE!', [0, 0, 0], 2.4); gBub.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, 72, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.6, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.4, 4.4, 0.2], 0xd23c3c, [-1, 3.4, -0.3]); kit.box(medal, [1.4, 4.4, 0.2], 0xf2c230, [1, 3.4, -0.3]); }
  const lblSleep = kit.label(scene, 'GOOD NIGHT, BIRD', [0, 82, 0], 6, { color: '#ffd84a' }); lblSleep.visible = false;
  const title = kit.label(scene, 'MILWAUKEE ART MUSEUM', [0, 76, 0], 8); title.visible = false;
  const sub = kit.label(scene, 'Santiago Calatrava · 2001', [0, 69, 0], 4.4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- wing schedule ----------------
  const gustT = T0(10) + D(10) * 0.45;
  const flapT = T0(15) + D(15) * 0.45;
  const openAt = t => {
    if (t < T0(7) + 0.3) return 0;
    if (t < T0(10)) return sm((t - T0(7) - 0.3) / (D(7) * 0.75)) - (t > T0(8) ? 0.05 * Math.sin(t * 5) * sm((t - T0(8)) / 1) : 0);
    if (t < T0(11)) return 1 - sm((t - gustT) / 1.6);
    if (t < T0(12)) return sm((t - T0(11) - 0.1) / (D(11) * 0.9));
    if (t < T0(13)) { const u = (t - T0(12) - 0.4); return u < 0 ? 1 : 1 - 0.55 * (0.5 - 0.5 * Math.cos(u * 3.4)); }
    if (t < T0(15)) return 1 - (t < T0(13) + 0.6 ? 0.55 * (0.5 - 0.5 * Math.cos((t - T0(12) - 0.4) * 3.4)) * (1 - (t - T0(13)) / 0.6) : 0);
    if (t < T0(16)) { const u = t - flapT; return u < 0 ? 1 : 1 - 0.6 * (0.5 - 0.5 * Math.cos(u * 4.2)); }
    return 1 - sm((t - T0(16) - 0.4) / (D(16) * 0.75));
  };

  // ---------------- timeline ----------------
  const GUS_OFF = new THREE.Vector3();
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 2.0));
    show(cBub, t, 0.6, T0(1)); client.rotation.y = Math.sin(t * 3) * 0.3;
    wave.children.forEach((m, n) => { m.position.x += 0; m.scale.x = 0.7 + 0.3 * Math.sin(t * 1.5 + m.userData.ph); });
    carsG.forEach((c, n) => { c.position.z = ((-300 + n * 60 + t * (n % 2 ? 9 : -9)) % 600 + 900) % 600 - 300; });
    // glass box S1-S3
    vis(box, t, T0(1) + 0.2, T0(4) + 0.3); if (box.visible) box.scale.set(1, t < T0(4) ? prog(t, T0(1) + 0.2, 0.9, ease.back) : 1 - prog(t, T0(4), 0.3), 1);
    show(rays, t, T0(3) + 0.2, T0(4));
    { const f = prog(t, T0(3) + 0.8, D(3) * 0.7); paintMat.color.setRGB(1, 1 - f * 0.05, 1 - f * 0.25); paintMat.emissive.setRGB(f * 0.55, f * 0.5, f * 0.35); }
    show(lblOuch, t, T0(3) + 1.6, T0(4));
    // pavilion builds in S4-S5, stays after
    const g = t < T0(4) + 0.2 ? 0 : prog(t, T0(4) + 0.2, D(4) + D(5) * 0.6, ease.inOut);
    build.forEach(p => { const k = Math.min(1, Math.max(0, (g - p.k * 0.7) / 0.3)); p.o.visible = k > 0; if (p.o.visible) p.o.scale.set(1, Math.max(0.01, k < 1 ? ease.out(k) : 1), 1); });
    // wings appear folded at S5, fins pop along the spine in S6
    wings.visible = t >= T0(5) + 0.3;
    if (wings.visible) { const n = NF * prog(t, T0(5) + 0.3, D(5) * 0.6); fins.forEach(f => { const k = Math.min(1, Math.max(0, n - f.i)); const bump = t >= T0(6) && t < T0(7) ? 1 + 0.25 * Math.max(0, 1 - Math.abs((t - T0(6)) / (D(6) * 0.8) * NF - f.i) / 3) : 1; f.piv.scale.set(bump, bump, Math.max(0.01, k)); }); }
    setWings(openAt(t), t);
    show(lbl72, t, at(/^seventy|^72/i, T0(6)) ?? T0(6) + 1.2, T0(7));
    show(lbl217, t, at(/^two|^217/i, T0(7)) ?? T0(7) + 2, T0(8)); show(spanBar, t, (at(/^two|^217/i, T0(7)) ?? T0(7) + 2) + 0.2, T0(8));
    show(lbl90, t, at(/^ninety|^90/i, T0(8)) ?? T0(8) + 1.5, T0(9));
    windG.visible = (t >= T0(8) + 1.5 && t < T0(9) + 0.5) || (t >= gustT - 1.2 && t < gustT + 1.8);
    if (windG.visible) { const strong = t >= T0(10); streaks.forEach(m => { const d = m.userData; m.position.set(((d.ph + t * d.sp * (strong ? 1.6 : 1)) % 200) - 100, d.y, d.z); }); }
    fins.forEach(f => { f.sen.visible = t >= T0(10) + 0.2 && t < T0(11) && Math.sin(t * 9 + f.i) > -0.2; });
    show(lbl23, t, at(/^twenty|^23/i, T0(10)) ?? gustT, T0(11));
    sunBall.visible = t >= T0(12) && t < T0(13); if (sunBall.visible) sunBall.position.set(0, lerp(70, 110, prog(t, T0(12), 1.2, ease.out)), -60);
    show(lblNoon, t, T0(12) + 0.6, T0(13));
    // bridge reaches out in S13 and stays
    bridge.visible = t >= T0(13) + 0.2;
    if (bridge.visible) { const k = prog(t, T0(13) + 0.2, D(13) * 0.7, ease.inOut); bridge.scale.set(Math.max(0.01, k), 1, 1); bridge.position.x = BX0 * (1 - k); mastRod.scale.y = Math.max(0.01, prog(t, T0(13) + 0.2 + D(13) * 0.45, D(13) * 0.4, ease.out)); cables.visible = t > T0(13) + 0.2 + D(13) * 0.7; }
    bridgeWalkers.forEach((p, n) => { p.visible = t >= T0(14); if (p.visible) p.position.x = BX1 + 6 + ((n * 7 + t * 1.6) % (Math.abs(BX1 - BX0) - 12)); });
    show(lbl2001, t, at(/^2001|^two/i, T0(14)) ?? T0(14) + 0.8, T0(15));
    show(lblCard, t, at(/^postcard/i, T0(14)) ?? T0(14) + D(14) * 0.7, T0(15));
    crowd.forEach((p, n) => { p.visible = t >= T0(14); if (p.visible) p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    // postcard frame floats in front of the camera at the end of S14
    postcard.visible = false;
    if (postcard.visible) { const k = prog(t, T0(14) + D(14) * 0.5, 0.4, ease.back); postcard.position.copy(camera.position).add(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(26)); postcard.quaternion.copy(camera.quaternion); postcard.scale.setScalar(Math.max(0.01, k)); }
    // Gus rides the wing tip, then gets flung
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; tipFin.piv.updateMatrixWorld(true); const tip = new THREE.Vector3(0, 0.9, tipFin.L * 0.9).applyMatrix4(tipFin.piv.matrixWorld);
      const land = prog(t, T0(15), D(15) * 0.35, ease.out);
      if (t < flapT + 0.5) { gus.position.copy(tip).add(new THREE.Vector3((1 - land) * 14, (1 - land) * 8, (1 - land) * 10)); gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, land < 1); }
      else { const u = t - flapT - 0.5; gus.position.copy(tip).add(new THREE.Vector3(u * 4, u * 14 - u * u * 2, u * 12)); gus.rotation.set(u * 5, -Math.PI / 2, 0); gus.userData.flap(t, true); } }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(MT).add(new THREE.Vector3(0, 1.6, 0)); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 3.2, gus.position.z); show(gBub, t, flapT + 0.6, T0(16));
    next.position.set(gus.position.x, gus.position.y + 3.2, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(medal, t, T0(16) + 0.6, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(lblSleep, t, T0(16) + D(16) * 0.55, T0(17));
    show(title, t, T0(17) + 0.5, T0(18)); show(sub, t, T0(17) + 1.0, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(10, 93, k), lerp(5, 3.6, k), lerp(-120, -4, k)], look: [lerp(130, 104, k), lerp(1, 2.4, k), lerp(-90, 6, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 60, radius2: 44, height: 8, height2: 16, a0: 1.8, a1: -0.2, lookY: 6 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(44, 8, u), 5, 30], look: [0, 6, 0] }))
    .follow(T0(3), (t, u) => { const a = 0.9 - 1.4 * u; return { pos: [Math.sin(a) * 16, lerp(6, 10, u), 6 + Math.cos(a) * 16], look: [0, 4.4, 6] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(120, 90, k), lerp(50, 30, k), lerp(90, 70, k)], look: [0, 12, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 75, radius2: 55, height: 14, height2: 30, a0: 1.3, a1: -0.6, lookY: 18 }, push: 0 })
    .follow(T0(6), (t, u) => { const x = lerp(-80, 80, u); return { pos: [x, 36, 85], look: [x * 0.3, SPY + 12, 0] }; })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 85, radius2: 65, height: 18, height2: 52, a0: 1.9, a1: -0.1, lookY: 28 }, push: 0 })
    .follow(T0(8), (t, u) => { const a = -0.7 + 1.9 * u; return { pos: [Math.sin(a) * 70, lerp(14, 40, u), Math.cos(a) * 70], look: [0, 30, 0] }; })
    .follow(T0(9), (t, u) => ({ pos: [lerp(60, 54, u), 34, lerp(60, 54, u)], look: [0, 30, 0] }))
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 80, radius2: 58, height: 30, height2: 46, a0: -1.3, a1: 0.8, lookY: 32 }, push: 0 })
    .follow(T0(11), (t, u) => { const k = ease.out(u); return { pos: [lerp(170, 60, k), lerp(8, 30, k), lerp(-90, 40, k)], look: [0, 26, 0] }; })
    .follow(T0(12), (t, u) => { const a = 2.2 - 1.2 * u; return { pos: [Math.sin(a) * 85, lerp(70, 50, u), Math.cos(a) * 85], look: [0, 28, 0] }; })
    .follow(T0(13), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-10, -150, k), lerp(16, 24, k), lerp(26, 40, k)], look: [lerp(-34, -80, k), lerp(9, 30, k), 0] }; })
    .add({ t0: T0(14), orbit: { center: [-10, 0, 0], radius: 110, radius2: 85, height: 24, height2: 40, a0: 1.3, a1: -0.6, lookY: 22 }, push: 0 })
    .follow(T0(15), (t, u) => { tipFin.piv.updateMatrixWorld(true); const tip = new THREE.Vector3(0, 0, tipFin.L * 0.8).applyMatrix4(tipFin.piv.matrixWorld); const a = 1.2 - 0.9 * u; return { pos: [tip.x + Math.sin(a) * 24, tip.y + 8, tip.z + Math.cos(a) * 24], look: [(tip.x + gus.position.x) / 2, (tip.y + gus.position.y) / 2, (tip.z + gus.position.z) / 2] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 90, radius2: 72, height: 18, height2: 34, a0: 1.5, a1: -0.5, lookY: 44 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 100, radius2: 88, height: 20, height2: 30, a0: -0.9, a1: 0.8, lookY: 50 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [MT.x, MT.y, MT.z], radius: 10, radius2: 7.5, height: 3, height2: 2.2, a0: 0.6, a1: 2.8, lookY: 1.6 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(9), gustT, T0(12) + 0.6, at(/^2001|^two/i, T0(14)), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 1.6, T0(6) + 1.2, T0(8) + 1.5, T0(12) + 0.6, flapT + 0.6, T0(16) + 0.6, T0(17) + 0.5, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.2, type: 'ding' }); sfx.push({ t: T0(14) + 0.8, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

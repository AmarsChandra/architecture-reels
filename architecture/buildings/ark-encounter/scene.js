// Ark Encounter (Williamstown, Kentucky) — scene + shot list. One block per script sentence.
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
  const r0 = rng(16);

  const L = 155, WD = 26, HT = 15.5, PH = 4.6;   // 510 x 85 x 51 ft, piers 15 ft

  // ---------------- rolling hills ----------------
  const hAt = (x, z) => { const d = Math.hypot(x / 1.4, z); const k = Math.min(1, Math.max(0, (d - 120) / 120)); return k * (14 * Math.sin(x * 0.008 + 1) * Math.cos(z * 0.007) + 10 * Math.sin((x - z) * 0.005)) ; };
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#76ad52'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 700; n++) { g.fillStyle = r0() < 0.5 ? '#659c44' : '#8cc066'; g.fillRect(r0() * 128, r0() * 128, 2, 4); } });
  grassTex.repeat.set(140, 140);
  const tg = new THREE.PlaneGeometry(1600, 1600, 120, 120); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hAt(p.getX(i), p.getZ(i))); tg.computeVertexNormals(); }
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  for (let n = 0; n < 600; n++) { const a = r0() * Math.PI * 2, r = 150 + Math.pow(r0(), 0.8) * 600; const x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r; kit.tree(scene, [x, hAt(x, z) - 0.2, z], 3 + r0() * 2.5); }
  const lotTex = cvTex(64, 64, g => { g.fillStyle = '#5a5c60'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 2, 26); });
  lotTex.repeat.set(30, 6);
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(180, 50), new THREE.MeshStandardMaterial({ map: lotTex, roughness: 0.9 })); lot.rotation.x = -Math.PI / 2; lot.position.set(0, 0.06, 120); lot.receiveShadow = true; scene.add(lot);
  const plazaTex = cvTex(64, 64, g => { g.fillStyle = '#d6ccb8'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#bdb19a'; for (let k = 0; k < 64; k += 16) { g.fillRect(k, 0, 1, 64); g.fillRect(0, k, 64, 1); } });
  plazaTex.repeat.set(24, 10);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.9 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, 0); plaza.receiveShadow = true; scene.add(plaza);
  const client = kit.person(scene, [10, 0, 34], 1.2);
  const cBub = kit.bubble(scene, 'A giant wooden ship!', [10, 3.0, 34], 1.5); cBub.visible = false;

  // ---------------- S1-S3: a ship that floats ----------------
  const pond = kit.water(scene, [70, 40], [0, 0.12, 0]); pond.visible = false;
  const smallBoat = new THREE.Group(); scene.add(smallBoat); smallBoat.visible = false;
  { const bg = new THREE.BoxGeometry(18, 2.4, 6, 8, 1, 1); const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const k = Math.max(0, (Math.abs(x) - 5) / 4); p.setZ(i, p.getZ(i) * (1 - 0.8 * k) * (y < 0 ? 0.7 : 1)); } bg.computeVertexNormals(); const hull = new THREE.Mesh(bg, kit.mat(0x8a5a32)); smallBoat.add(hull); kit.box(smallBoat, [7, 2.6, 3.6], 0xf2e6c8, [0, 1.2, 0]); kit.box(smallBoat, [0.3, 8, 0.3], 0x6a4424, [3, 1.2, 0]); }
  const upArrows = []; for (let k = 0; k < 5; k++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2, 8), kit.mat(0x2e8fd8)); a.position.set(-8 + k * 4, -1, 6); smallBoat.add(a); upArrows.push(a); }
  const lblHold = kit.label(scene, 'WATER HOLDS IT UP', [0, 12, 0], 4.2, { color: '#ffd84a' }); lblHold.visible = false;
  const dryHull = new THREE.Group(); scene.add(dryHull); dryHull.visible = false;
  const cracks = []; for (let k = 0; k < 14; k++) { const c = kit.box(scene, [0.4, 0.08, 6 + r0() * 8], 0x3a2a1a, [-40 + r0() * 80, 0.1, -10 + r0() * 20]); c.rotation.y = r0() * 3; c.visible = false; cracks.push(c); }
  const lblHeavy = kit.label(scene, 'WHO HOLDS IT UP NOW?', [0, 30, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' }); lblHeavy.visible = false;

  // ---------------- the ark ----------------
  const plankTex = cvTex(256, 128, g => { g.fillStyle = '#9a6a3c'; g.fillRect(0, 0, 256, 128); for (let y = 0; y < 128; y += 8) { g.fillStyle = (y / 8) % 2 ? '#8e5f34' : '#a5744a'; g.fillRect(0, y, 256, 7); g.fillStyle = '#6a4424'; g.fillRect(0, y + 7, 256, 1); for (let x = (y * 13) % 60; x < 256; x += 60 + (y % 3) * 10) g.fillRect(x, y, 1, 7); } for (let n = 0; n < 200; n++) { g.fillStyle = 'rgba(60,35,15,0.25)'; g.fillRect(r0() * 256, r0() * 128, 6, 1); } });
  plankTex.repeat.set(10, 3);
  const hullMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.85 });
  const ark = new THREE.Group(); ark.position.y = PH; scene.add(ark);
  const hg = new THREE.BoxGeometry(L, HT, WD, 60, 6, 8);
  { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const yn = (y + HT / 2) / HT; // 0 bottom .. 1 top
      let zs = lerp(0.66, 1, Math.pow(yn, 0.5)); // narrower keel
      const bow = Math.max(0, (x - (L / 2 - 34)) / 34), stern = Math.max(0, (-(x) - (L / 2 - 16)) / 16);
      zs *= 1 - 0.92 * Math.pow(bow, 1.2) - 0.35 * stern;
      if (bow > 0) y += bow * bow * 5 * yn - bow * bow * 3 * (1 - yn);          // bow sweeps up a little
      p.setXYZ(i, x, y + HT / 2, z * zs); }
    hg.computeVertexNormals(); }
  const hull = new THREE.Mesh(hg, hullMat); hull.castShadow = true; hull.receiveShadow = true; ark.add(hull);
  // roof: low ridge with a strip of light windows
  const roof = kit.box(ark, [L - 30, 1.2, WD * 0.98], 0x5a3a22, [-4, HT, 0]);
  const ridge = kit.box(ark, [L - 40, 2.2, 6], 0x6a4628, [-4, HT + 1.2, 0]);
  const winStrip = kit.box(ark, [L - 44, 0.9, 6.2], 0xf2e6b0, [-4, HT + 1.8, 0], { material: new THREE.MeshStandardMaterial({ color: 0xf2e6b0, emissive: 0xffc860, emissiveIntensity: 0.2 }) });
  // stern fin
  const finShape = new THREE.Shape(); finShape.moveTo(0, 0); finShape.lineTo(-10, 0); finShape.lineTo(-13, 12); finShape.lineTo(-6, 9); finShape.lineTo(0, HT); finShape.lineTo(0, 0);
  const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 1.2, bevelEnabled: false }), hullMat); fin.position.set(-L / 2 + 2, HT - 4, -0.6); fin.castShadow = true; ark.add(fin);
  ark.visible = false;
  // piers: 100 = 4 rows x 25
  const piers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, PH, 1.1), new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.8 }), 100);
  { const M = new THREE.Matrix4(); let n = 0; for (let i = 0; i < 25; i++) for (const z of [-8.5, -3, 3, 8.5]) { M.makeTranslation(-L / 2 + 10 + i * (L - 26) / 24, PH / 2, z); piers.setMatrixAt(n++, M); } }
  piers.castShadow = true; scene.add(piers); piers.visible = false;
  const lbl100 = kit.label(scene, '100 CONCRETE LEGS', [0, 12, 16], 4.6, { color: '#ffd84a' }); lbl100.visible = false;
  const lbl15 = kit.label(scene, '15 FT', [-L / 2 + 10, PH + 3, 12], 2.6, { color: '#ffffff' }); lbl15.visible = false;
  const lbl510 = kit.label(scene, '510 FT LONG', [0, HT + PH + 10, 0], 9, { color: '#ffd84a' }); lbl510.visible = false;
  const lbl85 = kit.label(scene, '85 FT WIDE', [0, HT + PH + 10, 0], 9, { color: '#ffd84a' }); lbl85.visible = false;
  const lbl51 = kit.label(scene, '51 FT HIGH', [0, HT + PH + 10, 0], 9, { color: '#ffd84a' }); lbl51.visible = false;
  // logs: needed 65 ft, spruce 17 ft short
  const logMat = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.8 });
  const logZ = 42, LOGL = 19.8, SHORT = 5.2;      // 65 ft and 17 ft in metres
  const need = new THREE.Group(); scene.add(need); need.visible = false;
  kit.rod(need, [-LOGL / 2, 2.6, logZ], [LOGL / 2, 2.6, logZ], 0.12, 0xffd84a); kit.rod(need, [-LOGL / 2, 1.8, logZ], [-LOGL / 2, 3.4, logZ], 0.12, 0xffd84a); kit.rod(need, [LOGL / 2, 1.8, logZ], [LOGL / 2, 3.4, logZ], 0.12, 0xffd84a);
  const lbl65 = kit.label(scene, 'NEED 65 FT', [0, 4.6, logZ], 2.2, { color: '#ffd84a' }); lbl65.visible = false;
  const logA = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, LOGL - SHORT, 14), logMat); logA.rotation.z = Math.PI / 2; logA.position.set(-SHORT / 2, 0.6, logZ); logA.castShadow = true; scene.add(logA); logA.visible = false;
  const gap = new THREE.Mesh(new THREE.BoxGeometry(SHORT, 1.2, 1.2), new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, opacity: 0.45 })); gap.position.set(LOGL / 2 - SHORT / 2, 0.6, logZ); scene.add(gap); gap.visible = false;
  const lbl17 = kit.label(scene, '17 FT SHORT!', [LOGL / 2 - SHORT / 2, 3.0, logZ + 0.5], 1.6, { color: '#ff4a2e', stroke: '#ffffff' }); lbl17.visible = false;
  const logB = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, SHORT + 1.6, 14), logMat); logB.rotation.z = Math.PI / 2; logB.castShadow = true; scene.add(logB); logB.visible = false;
  const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 14), kit.mat(0x555555, { metalness: 0.7, roughness: 0.3 })); joint.rotation.z = Math.PI / 2; joint.position.set(LOGL / 2 - SHORT - 0.4, 0.6, logZ); scene.add(joint); joint.visible = false;
  // wind + towers
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  const windG = new THREE.Group(); scene.add(windG); windG.visible = false;
  const streaks = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 10 + r0() * 8), windMat); m.userData = { x: -L / 2 + r0() * L, y: PH + 2 + r0() * 16, sp: 50 + r0() * 30, ph: r0() * 120 }; windG.add(m); streaks.push(m); }
  const lblSail = kit.label(scene, 'LIKE A SAIL!', [0, HT + PH + 12, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' }); lblSail.visible = false;
  const towers = []; for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.position.set(-46 + k * 46, 0, -WD / 2 - 9); scene.add(g); g.visible = false;
    kit.box(g, [10, 20, 10], 0xcfc8ba, [0, 0, 0]); for (let f = 1; f < 5; f++) kit.box(g, [10.3, 0.4, 10.3], 0xa8a090, [0, f * 4, 0]); kit.box(g, [3.2, 0.8, 6], 0xa8a090, [0, 13, 6.5]); towers.push(g); }
  const lblTowers = kit.label(scene, '3 TOWERS HOLD IT STEADY', [0, 30, -WD / 2 - 9], 5.4, { color: '#ffd84a' }); lblTowers.visible = false;
  // construction: bents dropped in by cranes
  const NB = 28, BX = i => -L / 2 + 6 + i * (L - 14) / (NB - 1);
  const bentMat = new THREE.MeshStandardMaterial({ color: 0xc8a070, roughness: 0.8 });
  const bents = []; for (let i = 0; i < NB; i++) { const g = new THREE.Group(); scene.add(g); g.visible = false;
    const taper = 1 - 0.85 * Math.max(0, (BX(i) - (L / 2 - 34)) / 34); const hw = WD / 2 * taper;
    for (const s of [-1, 1]) { kit.box(g, [0.7, HT, 0.7], 0, [0, 0, s * hw * 0.92], { material: bentMat }); kit.rod(g, [0, 0, s * hw * 0.8], [0, HT * 0.5, s * hw], 0.35, 0, { material: bentMat }); }
    kit.box(g, [0.6, 0.6, hw * 2], 0, [0, HT - 0.6, 0], { material: bentMat }); kit.box(g, [0.6, 0.6, hw * 1.6], 0, [0, 0, 0], { material: bentMat });
    g.userData.x = BX(i); bents.push(g); }
  const cranes = [0, 1].map(k => { const g = new THREE.Group(); g.position.set(-30 + k * 60, 0, 34); scene.add(g); g.visible = false;
    kit.box(g, [8, 2.4, 5], 0xf2c230, [0, 0, 0]); kit.box(g, [3, 2.6, 3], 0x333333, [-2, 2.4, 0]);
    const boom = new THREE.Group(); boom.position.set(1, 3, 0); g.add(boom); kit.box(boom, [0.9, 48, 0.9], 0xf2c230, [0, 0, 0]); boom.rotation.x = -0.55;
    const cable = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.07, 0x222222); cable.visible = false;
    g.userData = { boom, cable }; return g; });
  const lblFlat = kit.label(scene, 'BUILT FLAT, CRANED UP', [0, 38, 10], 5.6, { color: '#ffd84a' }); lblFlat.visible = false;
  // carpenters + timber stacks
  const carpenters = kit.crowd(scene, 20, [-60, 16, 60, 22], 0, 5); carpenters.forEach(p => { p.visible = false; kit.box(p, [0.9, 0.1, 0.1], 0x222222, [0.4, 1.4, 0]); kit.box(p, [0.6, 0.55, 0.62], 0x3a3a3a, [0, 1.78, 0]); });
  const stacks = new THREE.Group(); scene.add(stacks); stacks.visible = false;
  for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 10, 10), logMat); m.rotation.z = Math.PI / 2; m.position.set(-60 + k * 16, 0.45 + j * 0.85, 14.5 + (j % 2) * 0.45); stacks.add(m); }
  const lbl3m = kit.label(scene, '3 MILLION BOARD FEET', [0, HT + PH + 11, 0], 7, { color: '#ffd84a' }); lbl3m.visible = false;
  const lblAmish = kit.label(scene, 'AMISH CARPENTERS', [0, 9, 20], 3.6, { color: '#ffffff' }); lblAmish.visible = false;
  const lbl2016 = kit.label(scene, 'OPENED 2016', [0, HT + PH + 11, 0], 8, { color: '#ffd84a' }); lbl2016.visible = false;
  const crowd = kit.crowd(scene, 140, [-70, 8, 70, 40], 0, 61); crowd.forEach(p => (p.visible = false));
  const parked = []; for (let n = 0; n < 50; n++) { const c = kit.car(scene, [-84 + (n % 25) * 7, 0.06, n < 25 ? 108 : 132], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff, 0x222222, 0x9a9a9a][n % 6], Math.PI / 2); c.visible = false; parked.push(c); }
  // giraffes poking out of the roof window strip
  const giraffes = new THREE.Group(); giraffes.position.set(20, PH + HT + 1.5, 2.6); scene.add(giraffes); giraffes.visible = false;
  const spotTex = cvTex(64, 64, g => { g.fillStyle = '#f2c24a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#a0642a'; for (let n = 0; n < 14; n++) { g.beginPath(); g.ellipse(r0() * 64, r0() * 64, 5 + r0() * 4, 4 + r0() * 3, r0() * 3, 0, 7); g.fill(); } });
  const gMat = new THREE.MeshStandardMaterial({ map: spotTex, roughness: 0.8 });
  const necks = []; for (const sx of [-1.4, 1.4]) { const n = new THREE.Group(); n.position.x = sx; giraffes.add(n); const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 5, 10), gMat); neck.position.y = 2.5; n.add(neck); const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 1.8), gMat); head.position.set(0, 5.2, 0.5); n.add(head); for (const ex of [-0.25, 0.25]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0x111111)); e.position.set(ex, 5.45, 0.9); n.add(e); const o = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 6), kit.mat(0x6a4424)); o.position.set(ex, 5.85, 0.2); n.add(o); } necks.push(n); }
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const gBub = kit.bubble(scene, 'Wrong cabin...', [0, 0, 0], 1.8); gBub.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, PH + HT + 16, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.7, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.6, 5, 0.25], 0xd23c3c, [-1.2, 4, -0.4]); kit.box(medal, [1.6, 5, 0.25], 0xf2c230, [1.2, 4, -0.4]); }
  const lblDry = kit.label(scene, 'HIGH AND DRY', [0, PH + HT + 27, 0], 6, { color: '#ffd84a' }); lblDry.visible = false;
  const title = kit.label(scene, 'ARK ENCOUNTER', [0, PH + HT + 20, 0], 10); title.visible = false;
  const sub = kit.label(scene, 'Williamstown, Kentucky · 2016', [0, PH + HT + 12, 0], 4.4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const BOW = new THREE.Vector3(L / 2 + 0.5, PH + HT + 3.2, 0);
  const buildT0 = T0(13) + 0.2, buildD = D(13) * 0.9;
  const bentT = i => buildT0 + i / NB * buildD;   // when bent i lands
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.8));
    show(cBub, t, 0.6, T0(1)); client.rotation.y = Math.sin(t * 3) * 0.3;
    // S1: a ship that floats
    pond.visible = smallBoat.visible = t >= T0(1) && t < T0(3); if (smallBoat.visible) { smallBoat.position.set(0, 0.6 + Math.sin(t * 2) * 0.25, 0); smallBoat.rotation.z = Math.sin(t * 1.6) * 0.05; upArrows.forEach((a, n) => { a.position.y = -1 + ((t * 2 + n * 0.3) % 1) * 2; }); }
    show(lblHold, t, T0(1) + 1.0, T0(2) + 0.6);
    // S3: the ark on the ground, with cracks
    const preArk = t >= T0(3) && t < T0(4) + 0.3; cracks.forEach((c, n) => (c.visible = preArk && t > T0(3) + 1 + n * 0.08));
    show(lblHeavy, t, T0(3) + 1.6, T0(4));
    // piers S5, hull S6, all later
    piers.visible = t >= T0(5) + 0.2 && t < buildT0 - 0.6 || t >= T0(13) - 0.01; if (piers.visible) piers.scale.set(1, t < T0(6) ? Math.max(0.01, prog(t, T0(5) + 0.2, D(5) * 0.5, ease.back)) : 1, 1);
    show(lbl100, t, at(/^hundred|^100/i, T0(5)) ?? T0(5) + 1.5, T0(6)); show(lbl15, t, at(/^fifteen|^15/i, T0(5)) ?? T0(5) + 3, T0(6));
    const hullOn = (t >= T0(3) && t < T0(4) + 0.3) || (t >= T0(6) && t < T0(12) + 0.3) || t >= T0(14);
    ark.visible = hullOn;
    if (ark.visible) { ark.position.y = t < T0(4) + 0.3 ? 0.01 : PH; const g = t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.1, D(6) * 0.35, ease.out) : t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.8, ease.out) : 1; ark.scale.set(1, Math.max(0.01, g), 1); if (t < T0(4) + 0.3) ark.scale.set(1, 1 - 0.03 * Math.abs(Math.sin(t * 6)), 1); }
    const a510 = at(/^five/i, T0(6)) ?? T0(6) + 1.5, a85 = at(/^eighty/i, T0(6)) ?? T0(6) + 3, a51 = at(/^fifty/i, T0(6)) ?? T0(6) + 4.5;
    show(lbl510, t, a510, a85); show(lbl85, t, a85, a51); show(lbl51, t, a51, T0(7));
    // logs S7-S9
    need.visible = t >= T0(7) && t < T0(10); show(lbl65, t, at(/^sixty/i, T0(7)) ?? T0(7) + 1.5, T0(8));
    logA.visible = t >= T0(7) && t < T0(10); if (logA.visible && t < T0(8)) pop(logA, t, T0(7) + 0.2);
    gap.visible = t >= (at(/^seventeen|^17/i, T0(7)) ?? T0(7) + 3.5) && t < T0(9) + D(9) * 0.5; show(lbl17, t, at(/^seventeen|^17/i, T0(7)) ?? T0(7) + 3.5, T0(9));
    logB.visible = t >= T0(9) && t < T0(10); if (logB.visible) { const k = prog(t, T0(9) + 0.2, D(9) * 0.45, ease.out); logB.position.set(lerp(LOGL / 2 + 14, LOGL / 2 - SHORT / 2 + 0.4, k), 0.6, logZ); }
    joint.visible = t >= T0(9) + D(9) * 0.5 && t < T0(10); if (joint.visible) pop(joint, t, T0(9) + D(9) * 0.5);
    // wind S10, towers S11
    windG.visible = t >= T0(10) + 0.3 && t < T0(11) + 0.8; if (windG.visible) streaks.forEach(m => { const d = m.userData; m.position.set(d.x, d.y, ((d.ph + t * d.sp) % 120) - 60); });
    if (t >= T0(10) && t < T0(11)) ark.rotation.x = 0.01 * Math.sin(t * 7); else ark.rotation.x = 0;
    show(lblSail, t, at(/^sail/i, T0(10)) ?? T0(10) + 2, T0(11));
    towers.forEach((g, n) => { const tt = T0(11) + 0.6 + n * 0.4; g.visible = t >= tt; if (g.visible) g.scale.set(1, Math.max(0.01, prog(t, tt, 0.8, ease.back)), 1); });
    show(lblTowers, t, at(/^three/i, T0(11)) ?? T0(11) + 0.8, T0(12));
    // construction S13 (and frames visible until the hull is back in S14)
    const building = t >= T0(12) + 0.3 && t < T0(14) + 0.5;
    cranes.forEach(c => (c.visible = building));
    let held = -1; bents.forEach((b, i) => { b.visible = building && t >= bentT(i) - 0.8; if (!b.visible) return; const k = prog(t, bentT(i) - 0.8, 0.8, ease.inOut); b.position.set(b.userData.x, PH + (1 - k) * 22, 0); b.rotation.y = (1 - k) * 0.6; if (k < 1) held = i; });
    cranes.forEach((c, n) => { const cab = c.userData.cable; cab.visible = false; if (!building || held < 0) return; const b = bents[held]; if ((held % 2) !== n) return; const target = new THREE.Vector3(b.position.x, b.position.y + HT, 0); const dx = target.x - c.position.x, dz = target.z - c.position.z; c.rotation.y = Math.atan2(-dz, dx) ; c.userData.boom.updateMatrixWorld(true); const tip = new THREE.Vector3(0, 48, 0).applyMatrix4(c.userData.boom.matrixWorld); cab.visible = true; cab.position.copy(tip); const len = tip.distanceTo(target); cab.scale.set(1, len, 1); cab.lookAt(target); cab.rotateX(Math.PI / 2); });
    show(lblFlat, t, T0(13) + 0.6, T0(14));
    // carpenters S14
    carpenters.forEach((p, n) => { p.visible = t >= T0(14) && t < T0(15); if (p.visible) { p.rotation.y = Math.PI; p.children[p.children.length - 2].rotation.z = Math.sin(t * 12 + n) * 0.8; } });
    stacks.visible = t >= T0(14) && t < T0(15);
    show(lblAmish, t, T0(14) + 0.4, T0(14) + D(14) * 0.5); show(lbl3m, t, at(/^three|^3/i, T0(14)) ?? T0(14) + 2.5, T0(15));
    show(lbl2016, t, at(/^2016|^twenty/i, T0(15)) ?? T0(15) + 0.8, T0(16));
    crowd.forEach((p, n) => { p.visible = t >= T0(15); if (p.visible) p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    parked.forEach((c, n) => { c.visible = t >= T0(15) + n * 0.02; });
    // Gus + giraffes S16
    giraffes.visible = t >= T0(16) + D(16) * 0.45 && t < T0(17) + 0.4; if (giraffes.visible) { const k = prog(t, T0(16) + D(16) * 0.45, 0.6, ease.back); giraffes.scale.set(1, Math.max(0.01, k), 1); necks.forEach((n, i) => (n.rotation.z = Math.sin(t * 2 + i) * 0.12)); }
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) { gOn = true; const land = prog(t, T0(16), D(16) * 0.4, ease.out); gus.position.set(20 + (1 - land) * 20, PH + HT + 2.4 + (1 - land) * 10, 6 + (1 - land) * 14); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, land < 1); }
    else if (t >= T0(19) - 0.2) { gOn = true; gus.position.copy(BOW); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 2.6, gus.position.z); show(gBub, t, T0(16) + D(16) * 0.6, T0(17));
    next.position.set(gus.position.x, gus.position.y + 2.6, gus.position.z); show(next, t, T0(19) + 0.3, 1e9);
    winStrip.material.emissiveIntensity = lerp(0.2, 1.1, prog(t, T0(17) + 0.3, 2));
    show(medal, t, T0(17) + 0.6, T0(18)); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblDry, t, at(/^dry/i, T0(17)) ?? T0(17) + 2.5, T0(18));
    show(title, t, T0(18) + 0.5, T0(19)); show(sub, t, T0(18) + 1.0, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), a = lerp(3.4, 0.55, k), r = lerp(60, 13, k); return { pos: [10 + Math.sin(a) * r, lerp(16, 3.6, k), 34 + Math.cos(a) * r], look: [10, lerp(4, 2.4, k), 34] }; })
    .follow(T0(1), (t, u) => { const a = 1.2 - 2.4 * u; return { pos: [Math.sin(a) * 28, lerp(6, 12, u), Math.cos(a) * 28], look: [0, 2, 0] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(40, -10, u), 5, 26], look: [0, 3, 0] }))
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 100, radius2: 75, height: 20, height2: 40, a0: 1.4, a1: -0.6, lookY: 8 }, push: 0 })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(160, 110, k), lerp(50, 22, k), lerp(160, 110, k)], look: [0, 8, 0] }; })
    .follow(T0(5), (t, u) => { const x = lerp(-70, 50, u); return { pos: [x, 3.2, 22], look: [x + 12, 3.5, 0] }; })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 24, height2: 50, a0: 1.7, a1: -0.3, lookY: 12 }, push: 0 })
    .follow(T0(7), (t, u) => { const k = ease.out(u); return { pos: [lerp(-18, 14, u), lerp(5, 7, u), logZ + 11], look: [lerp(-12, 10, u), 1.2, logZ] }; })
    .follow(T0(8), (t, u) => ({ pos: [lerp(10, 6, u), 6, logZ + 12], look: [LOGL / 2 - SHORT / 2, 1, logZ] }))
    .follow(T0(9), (t, u) => { const a = 1.2 - 2.0 * u; return { pos: [LOGL / 2 - SHORT + Math.sin(a) * 10, 4, logZ + Math.cos(a) * 12], look: [LOGL / 2 - SHORT, 0.8, logZ] }; })
    .follow(T0(10), (t, u) => { const x = lerp(-90, 80, u); return { pos: [x, 18, 66], look: [x + 10, 12, 0] }; })
    .add({ t0: T0(11), orbit: { center: [0, 0, -14], radius: 120, radius2: 95, height: 40, height2: 50, a0: -2.4, a1: -3.6, lookY: 12 }, push: 0 })
    .follow(T0(12), (t, u) => { const k = ease.out(u); return { pos: [lerp(40, 80, k), lerp(70, 34, k), lerp(140, 110, k)], look: [0, 10, 0] }; })
    .follow(T0(13), (t, u) => { const x = lerp(-80, 60, u); return { pos: [x, 26, 70], look: [x * 0.8, 12, 0] }; })
    .follow(T0(14), (t, u) => { const x = lerp(-40, 30, u); return { pos: [x, 6, 44], look: [x, 6, 16] }; })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 130, radius2: 105, height: 28, height2: 44, a0: 0.9, a1: -0.2, lookY: 12 }, push: 0 })
    .follow(T0(16), (t, u) => { const a = 1.4 - 2.2 * u; return { pos: [20 + Math.sin(a) * 16, PH + HT + 7, 2.6 + Math.cos(a) * 16], look: [20, PH + HT + 3.5, 2.6] }; })
    .follow(T0(17), (t, u) => { const x = lerp(-110, 60, u); return { pos: [x, lerp(10, 22, u), 56], look: [x + 30, 14, 0] }; })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 120, radius2: 105, height: 26, height2: 34, a0: 0.0, a1: 1.1, lookY: 26 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [BOW.x, BOW.y, BOW.z], radius: 8, radius2: 6, height: 2.6, height2: 2, a0: 0.8, a1: 2.8, lookY: 1.2 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), at(/^sail/i, T0(10)), at(/^2016|^twenty/i, T0(15)), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 1.0, T0(3) + 1.6, T0(6) + 1.5, T0(9) + D(9) * 0.5, T0(11) + 0.8, T0(13) + 0.6, T0(16) + D(16) * 0.6, T0(17) + 0.6, T0(18) + 0.5, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.2, type: 'ding' }); sfx.push({ t: T0(17) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

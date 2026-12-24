// The Big Pineapple, Woombye, Queensland — scene + shot list. One block per script sentence.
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
  const r0 = rng(71);

  // ---------------- farm land + highway ----------------
  const soilTex = cvTex(128, 128, g => { g.fillStyle = '#b4623a'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 600; n++) { g.fillStyle = r0() < 0.5 ? '#a4552f' : '#c4744a'; g.fillRect(r0() * 128, r0() * 128, 2, 2); } });
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#7fb04a'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 700; n++) { g.fillStyle = r0() < 0.5 ? '#6fa03e' : '#94c25e'; g.fillRect(r0() * 128, r0() * 128, 2, 4); } });
  grassTex.repeat.set(160, 160);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 })); soilTex.repeat.set(20, 14); field.rotation.x = -Math.PI / 2; field.position.set(0, 0.03, -62); field.receiveShadow = true; scene.add(field);
  // pineapple plants: spiky rosettes in rows
  const plantGeo = new THREE.ConeGeometry(0.55, 1.1, 5); plantGeo.translate(0, 0.55, 0);
  const NP = 1600; const plants = new THREE.InstancedMesh(plantGeo, new THREE.MeshStandardMaterial({ color: 0x5a8a3a, roughness: 0.8 }), NP);
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(); let n = 0; for (let row = 0; row < 32 && n < NP; row++) for (let k = 0; k < 50 && n < NP; k++) { const x = -57 + k * 2.3, z = -99 + row * 2.4; e.set(0, r0() * 6, 0); q.setFromEuler(e); const s = 0.8 + r0() * 0.5; sc.set(s, s, s); m4.compose(new THREE.Vector3(x, 0, z), q, sc); plants.setMatrixAt(n++, m4); } plants.count = n; }
  plants.castShadow = true; scene.add(plants);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1400, 10), new THREE.MeshStandardMaterial({ map: cvTex(128, 64, g => { g.fillStyle = '#4e5054'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ffffff'; g.fillRect(0, 31, 64, 2); }), roughness: 0.9 })); road.material.map.repeat.set(140, 1); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, 30); road.receiveShadow = true; scene.add(road);
  const carpark = new THREE.Mesh(new THREE.PlaneGeometry(60, 18), new THREE.MeshStandardMaterial({ color: 0x8a8a86, roughness: 0.9 })); carpark.rotation.x = -Math.PI / 2; carpark.position.set(14, 0.04, 16); scene.add(carpark);
  for (let n = 0; n < 160; n++) { const a = r0() * Math.PI * 2, r = 110 + r0() * 420; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 30) < 10) continue; kit.tree(scene, [x, 0, z], 3 + r0() * 3); }
    const cars = []; for (let n = 0; n < 12; n++) { const lane = n % 2; const c = kit.car(scene, [0, 0, lane ? 28 : 32], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff, 0x3aa05a][n % 5], lane ? 0 : Math.PI); c.userData = { x0: -350 + n * 58, sp: lane ? 30 : -30 }; cars.push(c); }

  // ---------------- S1-S3: farm shed ----------------
  const shed = new THREE.Group(); shed.position.set(-8, 0, 20); scene.add(shed); shed.visible = false;
  kit.box(shed, [4, 2.4, 3], 0xb08a5a, [0, 0, 0]); { const roof = kit.box(shed, [4.6, 0.25, 3.6], 0x8a8a8a, [0, 2.4, 0]); roof.rotation.x = 0.12; }
  kit.box(shed, [3.6, 0.8, 1], 0x8a5a32, [0, 0, 1.9]); for (let k = 0; k < 5; k++) kit.box(shed, [0.5, 0.7, 0.5], 0xf2c230, [-1.3 + k * 0.65, 0.8, 1.9]);
  const shedSign = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), new THREE.MeshBasicMaterial({ map: cvTex(240, 80, g => { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, 240, 80); g.fillStyle = '#3a6a2a'; g.font = 'italic 700 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('fresh pineapples', 120, 42); }), side: THREE.DoubleSide })); shedSign.position.set(2.8, 1.8, 3.5); shedSign.rotation.y = 0.5; shed.add(shedSign); kit.box(shed, [0.12, 1.6, 0.12], 0x6a4424, [2.8, 0, 3.5]);
  const lblGone = kit.label(scene, 'TOO SMALL!', [-8, 6, 22], 1.8, { color: '#ff4a2e', stroke: '#ffffff' }); lblGone.visible = false;
  const couple = [kit.person(scene, [-4, 0, 22], 1), kit.person(scene, [-2.8, 0, 22.4], 0.95)];
  const coupleBub = kit.bubble(scene, 'Stop here, please!', [-3.4, 2.9, 22], 0.9); coupleBub.visible = false;

  // ---------------- the Big Pineapple ----------------
  const PH = 11.0, PR = 3.9; // body height + radius; crown adds ~5 m → 16 m total
  const skinTex = cvTex(256, 256, g => { g.fillStyle = '#e8a43a'; g.fillRect(0, 0, 256, 256); const s = 32; for (let row = -1; row < 10; row++) for (let k = -1; k < 10; k++) { const cx = k * s + (row % 2 ? s / 2 : 0), cy = row * s * 0.9; const gr = g.createRadialGradient(cx, cy, 2, cx, cy, s * 0.6); gr.addColorStop(0, '#ffd45a'); gr.addColorStop(0.7, '#e89a2e'); gr.addColorStop(1, '#a8601e'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx, cy - s * 0.48); g.lineTo(cx + s * 0.5, cy); g.lineTo(cx, cy + s * 0.48); g.lineTo(cx - s * 0.5, cy); g.closePath(); g.fill(); g.strokeStyle = '#7a4416'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#5a3010'; g.fillRect(cx - 1.5, cy - 1.5, 3, 3); } });
  skinTex.repeat.set(5, 4);
  const skinM = new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.55, transparent: true, opacity: 1, emissive: 0xff8a20, emissiveIntensity: 0 });
  const pine = new THREE.Group(); scene.add(pine); pine.visible = false;
  const bodyGeo = new THREE.SphereGeometry(1, 48, 32); bodyGeo.scale(PR, PH / 2, PR); bodyGeo.translate(0, PH / 2, 0);
  { const p = bodyGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 + 0.08 * Math.sin((y / PH) * Math.PI) - 0.06 * Math.max(0, (y - PH * 0.7) / PH); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } bodyGeo.computeVertexNormals(); }
  const body = new THREE.Mesh(bodyGeo, skinM); body.castShadow = true; body.receiveShadow = true; pine.add(body);
  const base = kit.box(pine, [6.4, 0.6, 6.4], 0xd8d2c4, [0, 0, 0]);
  const door = kit.box(pine, [1.6, 2.4, 0.4], 0x3a2a1a, [0, 0.4, PR * 0.98]);
  const crown = new THREE.Group(); crown.position.y = PH - 0.4; pine.add(crown);
  const leafM = new THREE.MeshStandardMaterial({ color: 0x3e8a3a, roughness: 0.6, side: THREE.DoubleSide });
  const leaves = [];
  for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + ring * 0.35; const len = 5.6 - ring * 0.8; const lg = new THREE.ConeGeometry(0.5 - ring * 0.06, len, 4); lg.translate(0, len / 2, 0); lg.scale(1, 1, 0.3); const leaf = new THREE.Mesh(lg, leafM); leaf.rotation.set(0, -a, 0); const tilt = 0.7 - ring * 0.2; leaf.rotation.order = 'YXZ'; leaf.rotation.x = tilt; leaf.castShadow = true; const g = new THREE.Group(); g.rotation.y = a; g.add(leaf); leaf.rotation.set(tilt, 0, 0); crown.add(g); leaves.push(g); }
  // windows at the two levels
  const winM = new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.15, emissive: 0xffd080, emissiveIntensity: 0 });
  for (const [y, n] of [[3.8, 6], [7.2, 6]]) for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + 0.5; const r = PR * (y < 5 ? 1.0 : 0.92) + 0.05; const w = kit.box(pine, [1.1, 0.9, 0.12], 0, [Math.sin(a) * r, y, Math.cos(a) * r], { material: winM, center: true }); w.rotation.y = a; }
  // interior (revealed in cutaway)
  const inner = new THREE.Group(); pine.add(inner); inner.visible = false;
  const slab = (y, r, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.35, 32), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3 })); m.position.y = y; inner.add(m); return m; };
  slab(0.6, PR * 0.85, 0xf2e6c8); slab(4.4, PR * 0.92, 0xffd890); slab(7.9, PR * 0.78, 0x9ad0ff);
  for (let k = 0; k < 10; k++) { kit.box(inner, [0.9, 0.18, 0.5], 0x8a5a32, [-1.5 + k * 0.22, 0.6 + k * 0.38, -1.5 + k * 0.3]); }
  const exhibits = [kit.box(inner, [1.4, 1.2, 0.3], 0x3aa05a, [2, 0.8, -1.8]), kit.box(inner, [1.4, 1.2, 0.3], 0xd23c3c, [-2.2, 4.6, 1.2]), kit.box(inner, [1.2, 1.0, 0.3], 0x2e6fd8, [1.8, 4.6, 1.8])];
  const visitors = [kit.person(inner, [1, 0.75, 1.5], 0.7), kit.person(inner, [-1, 0.75, 2], 0.65), kit.person(inner, [0.5, 4.55, -1.6], 0.7), kit.person(inner, [-1.2, 4.55, -0.8], 0.6), kit.person(inner, [0.6, 8.05, 0.5], 0.65)];
  const lbl16 = kit.label(scene, '16 M TALL', [7.2, 8, 2], 1.8, { color: '#ffd84a' }); lbl16.visible = false;
  const bar16 = new THREE.Group(); scene.add(bar16); bar16.visible = false; kit.rod(bar16, [5.2, 0, 2], [5.2, 16, 2], 0.1, 0xffd84a); kit.rod(bar16, [4.6, 16, 2], [5.8, 16, 2], 0.1, 0xffd84a); kit.rod(bar16, [4.6, 0.05, 2], [5.8, 0.05, 2], 0.1, 0xffd84a);
  const lblFibre = kit.label(scene, 'FIBREGLASS', [-6.4, 6, 2], 1.5, { color: '#ffffff' }); lblFibre.visible = false;
  const brakeCar = kit.car(scene, [0, 0, 28], 0x2e6fd8, 0); brakeCar.visible = false;
  const skid = []; for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3), new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.7 })); m.rotation.x = -Math.PI / 2; scene.add(m); m.visible = false; skid.push(m); }
  const lblScreech = kit.label(scene, 'SCREEEECH!', [0, 6, 28], 2.0, { color: '#ff4a2e', stroke: '#ffffff' }); lblScreech.visible = false;
  const lblStatue = kit.label(scene, 'JUST A STATUE?', [0, 19.5, 0], 2.0, { color: '#ff4a2e', stroke: '#ffffff' }); lblStatue.visible = false;
  const lbl2lv = kit.label(scene, '2 LEVELS INSIDE', [0, 18, 0], 1.8, { color: '#ffd84a' }); lbl2lv.visible = false;
  // plantation train on a loop round the field
  const TR = new THREE.CatmullRomCurve3([new THREE.Vector3(12, 0, 6), new THREE.Vector3(40, 0, -10), new THREE.Vector3(66, 0, -60), new THREE.Vector3(40, 0, -110), new THREE.Vector3(-30, 0, -112), new THREE.Vector3(-66, 0, -64), new THREE.Vector3(-44, 0, -14), new THREE.Vector3(-14, 0, 6)], true);
  const track = new THREE.Mesh(new THREE.TubeGeometry(TR, 300, 0.25, 4, true), kit.mat(0x6a5a4a)); track.scale.y = 0.4; scene.add(track); track.visible = false;
  const train = new THREE.Group(); scene.add(train); train.visible = false; const cars3 = [];
  const mkCar = (i) => { const g = new THREE.Group(); train.add(g); if (i === 0) { kit.box(g, [1.8, 1.6, 3], 0x2e8a3a, [0, 0.3, 0]); kit.box(g, [1.9, 0.9, 1.2], 0xf2c230, [0, 1.9, -0.6]); kit.box(g, [0.5, 0.9, 0.5], 0x333333, [0, 1.9, 1.0]); } else { kit.box(g, [1.8, 0.7, 3.2], 0xf2c230, [0, 0.3, 0]); kit.box(g, [1.9, 0.12, 3.3], 0x2e8a3a, [0, 2.3, 0]); for (const x of [-0.8, 0.8]) for (const z of [-1.4, 1.4]) kit.box(g, [0.1, 1.3, 0.1], 0x2e8a3a, [x, 1, z]); g.userData.p = [kit.person(g, [-0.4, 0.9, 0.5], 0.5), kit.person(g, [0.4, 0.9, -0.5], 0.5)]; } cars3.push(g); return g; };
  for (let i = 0; i < 4; i++) mkCar(i);
  const lblTrain = kit.label(scene, 'PLANTATION TRAIN', [0, 8, -30], 2.0, { color: '#ffd84a' }); lblTrain.visible = false;
  const qBub = kit.bubble(scene, 'Where are the fields?', [5, 3, 14], 1.0); qBub.visible = false;
  // S12 big things + traffic jam
  const lbl1971 = kit.label(scene, 'OPENED 1971', [0, 19.5, 0], 2.4, { color: '#ffd84a' }); lbl1971.visible = false;
  const lblBig = kit.label(scene, 'AUSTRALIAN BIG THING', [0, 17.4, 0], 1.6, { color: '#ffffff' }); lblBig.visible = false;
  const parked = []; for (let k = 0; k < 12; k++) { const c = kit.car(scene, [-10 + (k % 6) * 4.6 + 12, 0, 12 + Math.floor(k / 6) * 7], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff, 0x3aa05a, 0xff8a3a][k % 6], Math.PI / 2); c.visible = false; parked.push(c); }
  const fans = kit.crowd(scene, 34, [-12, 6, 12, 14], 0, 19); fans.forEach(p => (p.visible = false));
  const lbl1983 = kit.label(scene, 'ROYAL VISIT 1983', [0, 8, -30], 2.0, { color: '#ffd84a' }); lbl1983.visible = false;
  const flags = []; for (let k = 0; k < 8; k++) { const f = new THREE.Group(); kit.box(f, [0.06, 1.4, 0.06], 0xdddddd, [0, 0, 0]); kit.box(f, [0.7, 0.45, 0.03], k % 2 ? 0x1a3a8a : 0xd23c3c, [0.36, 1.1, 0]); scene.add(f); f.visible = false; flags.push(f); }
  // S14 heritage plaque
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), new THREE.MeshBasicMaterial({ map: cvTex(280, 160, g => { g.fillStyle = '#1a3a6a'; g.fillRect(0, 0, 280, 160); g.strokeStyle = '#ffd84a'; g.lineWidth = 6; g.strokeRect(8, 8, 264, 144); g.fillStyle = '#ffffff'; g.font = '800 30px sans-serif'; g.textAlign = 'center'; g.fillText('HERITAGE', 140, 60); g.fillText('LISTED', 140, 96); g.font = '700 24px sans-serif'; g.fillStyle = '#ffd84a'; g.fillText('2009', 140, 132); }) })); plaque.position.set(0, 2.6, PR + 2.2); scene.add(plaque); plaque.visible = false;
  const castle = new THREE.Group(); castle.position.set(-26, 0, -6); scene.add(castle); castle.visible = false;
  kit.box(castle, [8, 6, 6], 0xb8b0a0, [0, 0, 0]); for (const x of [-4, 4]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9, 12), kit.mat(0xa8a090)); tw.position.set(x, 4.5, 0); castle.add(tw); const cn = new THREE.Mesh(new THREE.ConeGeometry(2, 3, 12), kit.mat(0x8a3a3a)); cn.position.set(x, 10.5, 0); castle.add(cn); }
  const castleBub = kit.bubble(scene, 'Welcome, cousin!', [-26, 14, -6], 1.4); castleBub.visible = false;
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const gBub = kit.bubble(scene, 'Spiky but comfy!', [0, 0, 0], 0.9); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.9); next.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, 19.5, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [0.5, 1.7, 0.08], 0x2e8a3a, [-0.36, 1.3, -0.1]); kit.box(medal, [0.5, 1.7, 0.08], 0xf2c230, [0.36, 1.3, -0.1]); }
  const title = kit.label(scene, 'THE BIG PINEAPPLE', [0, 20.5, 0], 2.4); title.visible = false;
  const sub = kit.label(scene, 'Woombye, Queensland · 1971', [0, 18.8, 0], 1.1); sub.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const CROWN = new THREE.Vector3(0, PH + 2.4, 0);
  const TRAIN_U = t => (t - T0(10) + 0.3) * 0.035;
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.8));
    cars.forEach(c => { c.position.x = ((c.userData.x0 + t * c.userData.sp) % 700 + 1050) % 700 - 350; });
    // S0-S1 couple + shed
    couple.forEach((p, n) => { p.visible = t < T0(5); p.rotation.y = Math.sin(t * 2 + n) * 0.4; });
    show(coupleBub, t, 1.2, T0(1));
    shed.visible = t >= T0(1) && t < T0(5); if (shed.visible) pop(shed, t, T0(1) + 0.2);
    show(lblGone, t, T0(3) + 1.6, T0(4) + 0.3);
    // S5 pineapple grows
    pine.visible = t >= T0(5);
    if (pine.visible) { const g = prog(t, T0(5) + 0.1, 1.8, ease.back); body.scale.set(1, Math.max(0.01, g), 1); crown.position.y = (PH - 0.4) * Math.max(0.01, g); leaves.forEach((l, n) => { const k = prog(t, T0(5) + 1.4 + (n % 9) * 0.06 + Math.floor(n / 9) * 0.15, 0.4, ease.back); l.scale.setScalar(Math.max(0.01, k)); }); }
    show(lbl16, t, at(/^sixteen|^16/i, T0(5)) ?? T0(5) + 1.5, T0(6)); show(bar16, t, at(/^sixteen|^16/i, T0(5)) ?? T0(5) + 1.5, T0(6)); show(lblFibre, t, at(/^fibreglass|^fiberglass/i, T0(5)) ?? T0(5) + 2.8, T0(6));
    // S6 brakes
    brakeCar.visible = t >= T0(6) && t < T0(7) + 0.4; if (brakeCar.visible) { const k = prog(t, T0(6), 1.4, ease.out); brakeCar.position.set(lerp(-60, -6, k), 0, 28); brakeCar.rotation.z = 0; brakeCar.rotation.y = k > 0.95 ? Math.sin(t * 30) * 0.02 : 0; skid.forEach((m, i) => { m.visible = k > 0.3; m.scale.x = Math.max(0.01, (k - 0.3) * 40); m.position.set(lerp(-60, -6, k) - m.scale.x / 2 - 1.5, 0.06, 28 + (i ? 0.8 : -0.8)); }); } else skid.forEach(m => (m.visible = false));
    show(lblScreech, t, T0(6) + 0.6, T0(7));
    show(lblStatue, t, T0(7) + 0.6, T0(8));
    // S8 cutaway
    const xr = t < T0(8) ? 0 : t < T0(9) ? prog(t, T0(8) + 0.2, 0.6) : 1 - prog(t, T0(9), 0.5);
    skinM.opacity = 1 - 0.72 * xr; skinM.depthWrite = xr < 0.5; inner.visible = xr > 0.1;
    visitors.forEach((p, n) => (p.rotation.y = t * 0.8 + n)); exhibits.forEach((e, n) => (e.rotation.y = Math.sin(t + n) * 0.3));
    show(lbl2lv, t, at(/^two/i, T0(8)) ?? T0(8) + 1.5, T0(9));
    show(qBub, t, T0(9) + 0.4, T0(10)); qBub.position.set(4, 2.6, PR + 4);
    // S10+ train
    track.visible = train.visible = t >= T0(10) - 0.3;
    if (train.visible) cars3.forEach((c, i) => { const u = ((TRAIN_U(t) - i * 0.012) % 1 + 1) % 1; const p = TR.getPointAt(u), tg = TR.getTangentAt(u); c.position.set(p.x, 0.3, p.z); c.rotation.y = Math.atan2(tg.x, tg.z); });
    show(lblTrain, t, at(/^plantation/i, T0(10)) ?? T0(10) + 0.8, T0(11)); { const p = cars3[1].position; lblTrain.position.set(p.x, 6.5, p.z); }
    // S12 1971 + crowds
    show(lbl1971, t, at(/^1971|^nineteen/i, T0(12)) ?? T0(12) + 1, T0(13)); show(lblBig, t, at(/^big$|^things/i, T0(12)) ?? T0(12) + 3, T0(13));
    parked.forEach((c, n) => { c.visible = t >= T0(12) + 0.6 + n * 0.25; if (c.visible && t < T0(13)) pop(c, t, T0(12) + 0.6 + n * 0.25); });
    fans.forEach((p, n) => { p.visible = t >= T0(12) + 1.2; if (p.visible) { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; p.rotation.y = Math.PI; } });
    // S13 royal train ride
    show(lbl1983, t, at(/^1983|^nineteen/i, T0(13)) ?? T0(13) + 2.5, T0(14)); { const p = cars3[1].position; lbl1983.position.set(p.x, 6.5, p.z); }
    flags.forEach((f, n) => { f.visible = t >= T0(13) && t < T0(14); if (f.visible) { const u = ((TRAIN_U(t) + 0.02 + n * 0.006) % 1 + 1) % 1; const p = TR.getPointAt(u), tg = TR.getTangentAt(u); f.position.set(p.x + tg.z * (n % 2 ? 3 : -3), 0, p.z - tg.x * (n % 2 ? 3 : -3)); f.rotation.y = t * 2 + n; } });
    // S14 heritage + castle cousin
    show(plaque, t, at(/^2009|^two/i, T0(14)) ?? T0(14) + 1, T0(15)); show(castle, t, at(/^castle/i, T0(14)) ?? T0(14) + 3, T0(15)); show(castleBub, t, (at(/^castle/i, T0(14)) ?? T0(14) + 3) + 0.5, T0(15));
    // S15 Gus in the crown; S18 Next
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const k = prog(t, T0(15), D(15) * 0.55, ease.out); gus.position.copy(CROWN).add(new THREE.Vector3((1 - k) * 10, (1 - k) * 6, (1 - k) * 8)); gus.rotation.set(0, 0.6 + (1 - k) * 0.6, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(CROWN); gus.rotation.set(0, 0.4 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn; leaves.forEach((l, n) => (l.rotation.z = Math.sin(t * 1.5 + n) * 0.03 + (gOn && t < T0(16) ? Math.sin(t * 10 + n) * 0.04 : 0)));
    gBub.position.set(gus.position.x, gus.position.y + 1.3, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.6, T0(16)); gBub.position.y += 0.6;
    next.position.set(gus.position.x, gus.position.y + 2.0, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    // S16 finale glow
    skinM.emissiveIntensity = 0.35 * prog(t, T0(16) + 0.5, 2); winM.emissiveIntensity = prog(t, T0(16) + 0.5, 2) * 1.2;
    show(medal, t, T0(16) + 1.2, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(title, t, T0(17) + 0.3, T0(18)); show(sub, t, T0(17) + 0.8, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.3)); const a = lerp(-1.4, 0.2, k), r = lerp(60, 9, k); return { pos: [-3.4 + Math.sin(a) * r, lerp(30, 2.4, k), 22 + Math.cos(a) * r], look: [-3.4, lerp(0, 1.5, k), 22] }; })
    .follow(T0(1), (t, u) => { const a = 0.6 - 1.2 * u; return { pos: [-8 + Math.sin(a) * 12, lerp(3, 5, u), 20 + Math.cos(a) * 12], look: [-8, 1.4, 20] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(-2, -3, u), 2.5, 30], look: [-8, 1.5, 21] }))
    .follow(T0(3), (t, u) => { const x = lerp(-50, 30, u); return { pos: [x, 1.6, 28], look: [x + 12, 1.4, 26] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(30, 24, k), lerp(14, 9, k), lerp(40, 34, k)], look: [0, 5, 0] }; })
    .follow(T0(5), (t, u) => { const a = 1.3 - 2.0 * u, r = lerp(30, 24, u); return { pos: [Math.sin(a) * r, lerp(2, 9, u), Math.cos(a) * r], look: [0, lerp(4, 8, u), 0] }; })
    .follow(T0(6), (t, u) => ({ pos: [lerp(-30, -14, u), 1.8, lerp(36, 33, u)], look: [lerp(-20, -4, u), 2, 26] }))
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 22, radius2: 17, height: 4, height2: 11, a0: 0.4, a1: -1.0, lookY: 8 }, push: 0 })
    .follow(T0(8), (t, u) => { const a = 0.8 - 1.8 * u, r = lerp(17, 12, u); return { pos: [Math.sin(a) * r, lerp(5, 9, u), Math.cos(a) * r], look: [0, lerp(3, 7, u), 0] }; })
    .follow(T0(9), (t, u) => ({ pos: [lerp(10, 6, u), 3, lerp(20, 18, u)], look: [0, lerp(2, 6, u), -40 * u] }))
    .follow(T0(10), (t, u) => { const uu = ((TRAIN_U(t) - 0.03) % 1 + 1) % 1; const p = TR.getPointAt(uu), tg = TR.getTangentAt(uu); return { pos: [p.x - tg.z * 7 - tg.x * 4, 4.5, p.z + tg.x * 7 - tg.z * 4], look: [p.x + tg.x * 6, 1.2, p.z + tg.z * 6] }; })
    .follow(T0(11), (t, u) => ({ pos: [lerp(60, 40, u), lerp(30, 20, u), lerp(50, 40, u)], look: [0, 5, -20] }))
    .add({ t0: T0(12), orbit: { center: [0, 0, 6], radius: 34, radius2: 26, height: 6, height2: 14, a0: 0.9, a1: -0.6, lookY: 7 }, push: 0 })
    .follow(T0(13), (t, u) => { const uu = ((TRAIN_U(t) + 0.03) % 1 + 1) % 1; const p = TR.getPointAt(uu), tg = TR.getTangentAt(uu); return { pos: [p.x + tg.z * 8, 3.5, p.z - tg.x * 8], look: [cars3[1].position.x, 1.4, cars3[1].position.z] }; })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(8, -6, k), lerp(4, 9, k), lerp(16, 26, k)], look: [lerp(0, -14, k), lerp(3, 7, k), lerp(PR, -2, k)] }; })
    .follow(T0(15), (t, u) => { const a = 0.9 - 1.3 * u; return { pos: [CROWN.x + Math.sin(a) * 10, CROWN.y + 2.5, CROWN.z + Math.cos(a) * 10], look: [CROWN.x, CROWN.y - 0.5, CROWN.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 34, radius2: 24, height: 3, height2: 12, a0: 1.3, a1: -0.4, lookY: 9 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 30, radius2: 27, height: 7, height2: 9, a0: -0.4, a1: 0.4, lookY: 12 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [CROWN.x, CROWN.y, CROWN.z], radius: 6.5, radius2: 5.5, height: 1.6, height2: 1.2, a0: 0.4, a1: 2.6, lookY: 0.6 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(5) + 1.0, T0(6) + 0.6, at(/^1971|^nineteen/i, T0(12)), T0(17) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.2, T0(3) + 1.6, T0(6) + 0.6, T0(7) + 0.6, T0(9) + 0.4, T0(14) + 1, T0(15) + D(15) * 0.6, T0(16) + 1.2, T0(17) + 0.3, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 1.0, type: 'ding' }); sfx.push({ t: T0(16) + 1.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

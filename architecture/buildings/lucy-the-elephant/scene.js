// Lucy the Elephant (Margate, NJ) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };

  const ZR = 40, ZB = -45, ZO = -80;        // road z, beach line, ocean line
  const MOVE = 70;                          // 1970: moved two blocks along +x

  // ---------------- world: Margate, Jersey Shore ----------------
  const r0 = rng(5);
  const sandTex = cvTex(128, 128, g => { g.fillStyle = '#e8d6a8'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 900; n++) { g.fillStyle = r0() < 0.5 ? '#d9c290' : '#f3e4bd'; g.fillRect(r0() * 128, r0() * 128, 2, 2); } for (let y = 8; y < 128; y += 22) { g.strokeStyle = 'rgba(190,165,115,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + Math.sin(x * 0.1 + y) * 3); g.stroke(); } });
  sandTex.repeat.set(420, 420);
  const ground = kit.plane(scene, [3000, 3000], 0xe8d6a8, [0, 0, 0]);
  ground.material = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 });
  const seaTex = cvTex(128, 128, g => { g.fillStyle = '#3f8fb5'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 60; n++) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(r0() * 128, r0() * 128, 10 + r0() * 14, 2); } });
  seaTex.repeat.set(60, 30);
  const sea = kit.plane(scene, [3000, 1500], 0x3f8fb5, [0, 0.06, ZO - 750]);
  sea.material = new THREE.MeshStandardMaterial({ map: seaTex, roughness: 0.3, metalness: 0.1 });
  const surf = []; for (let k = 0; k < 3; k++) { const m = kit.box(scene, [3000, 0.12, 1.2], 0xffffff, [0, 0.05, ZO + 2 + k * 3]); surf.push(m); }
  kit.box(scene, [3000, 0.1, 12], 0x5d6168, [0, 0, ZR]);
  for (let x = -1000; x < 1000; x += 10) kit.box(scene, [4, 0.12, 0.3], 0xffffff, [x, 0, ZR]);
  const cars = []; for (let n = 0; n < 14; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 61, v: d * (11 + (n % 3) * 3), z: ZR + d * 2.6 }); }
  // the town grows in later (1970)
  const town = new THREE.Group(); scene.add(town);
  kit.city(town, [-500, ZR + 10, 500, 500], { seed: 71, minH: 6, maxH: 14, cell: 18, fill: 0.7 });
  kit.city(town, [-500, -40, -60, ZR - 9], { seed: 72, minH: 5, maxH: 10, cell: 16, fill: 0.55 });
  kit.city(town, [130, -40, 500, ZR - 9], { seed: 73, minH: 5, maxH: 10, cell: 16, fill: 0.55 });
  town.visible = false;
  // empty lots with FOR SALE stakes (1881)
  const lots = new THREE.Group(); scene.add(lots);
  const saleTex = cvTex(128, 64, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#d0302a'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('FOR', 64, 28); g.fillText('SALE', 64, 56); });
  const saleMat = new THREE.MeshStandardMaterial({ map: saleTex });
  const stake = (parent, x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); kit.rod(g, [0, 0, 0], [0, 1.6 * s, 0], 0.06 * s, 0x8a6a45); const b = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * s, 0.7 * s), saleMat); b.position.set(0, 1.6 * s, 0.05); g.add(b); return g; };
  const lotStakes = [];
  for (let i = -6; i <= 6; i++) for (let j = 0; j < 2; j++) { const x = i * 22, z = j ? 22 : -4; kit.box(lots, [18, 0.06, 0.15], 0xffffff, [x, 0.02, z - 7]); kit.box(lots, [0.15, 0.06, 14], 0xffffff, [x - 9, 0.02, z]); lotStakes.push(stake(lots, x + 3, z + 4)); }
  const seller = kit.person(scene, [-140, 0, ZR - 8], 1.1);
  const sBub = kit.bubble(scene, 'Land for sale!', [-140, 2.6, ZR - 8], 1.3); sBub.visible = false;
  const walkers = kit.crowd(scene, 30, [-120, ZR - 8, 120, ZR - 6], 0, 9);
  // beach signs (S1-S3)
  const ourSign = new THREE.Group(); ourSign.position.set(-12, 0, ZB + 4); scene.add(ourSign);
  { kit.rod(ourSign, [-1.4, 0, 0], [-1.4, 3, 0], 0.12, 0x8a6a45); kit.rod(ourSign, [1.4, 0, 0], [1.4, 3, 0], 0.12, 0x8a6a45); const b = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshStandardMaterial({ map: cvTex(256, 128, g => { g.fillStyle = '#fff6dc'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c0392b'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('LAND', 128, 54); g.fillText('FOR SALE', 128, 104); }), side: THREE.DoubleSide })); b.position.y = 2.6; ourSign.add(b); }
  ourSign.visible = false;
  const others = []; const rS = rng(17);
  for (let n = 0; n < 16; n++) { const g = new THREE.Group(); g.position.set(-60 + n * 8 + rS() * 3, 0, ZB + rS() * 10); scene.add(g); kit.rod(g, [0, 0, 0], [0, 3, 0], 0.1, 0x8a6a45); kit.box(g, [3, 1.4, 0.1], [0xf2c230, 0x2f6fe6, 0x3cb35a, 0xe6392f, 0xffffff][n % 5], [0, 2.2, 0]); g.rotation.y = (rS() - 0.5) * 0.5; g.visible = false; others.push(g); }
  // wind streaks
  const wind = []; for (let n = 0; n < 40; n++) { const m = kit.box(scene, [6 + r0() * 6, 0.12, 0.12], 0xffffff, [0, 0, 0], { center: true }); m.visible = false; wind.push({ m, x0: r0() * 200, y: 1 + r0() * 22, z: -30 + r0() * 50, v: 40 + r0() * 30 }); }

  // beach props for parallax: dune fence, grass tufts, umbrellas, gulls
  { const rq = rng(77);
    for (let x = -220; x < 220; x += 1.6) kit.box(scene, [0.18, 1.3 + rq() * 0.3, 0.12], 0x9a7a52, [x, 0, ZB + 16]);
    for (const y of [0.4, 1.0]) kit.box(scene, [440, 0.08, 0.05], 0x6a5a42, [0, y, ZB + 16]);
    const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.35, 1.1, 5), kit.mat(0x8fa85a), 700); const m4 = new THREE.Matrix4(); let n = 0;
    while (n < 700) { const x = (rq() - 0.5) * 300, z = -70 + rq() * 104; if (Math.abs(z - ZR) < 8) continue; m4.makeScale(0.6 + rq(), 0.6 + rq() * 1.2, 0.6 + rq()); m4.setPosition(x, 0.4, z); tuft.setMatrixAt(n++, m4); }
    scene.add(tuft);
    for (let k = 0; k < 14; k++) { const g = new THREE.Group(); g.position.set(-130 + k * 19 + rq() * 6, 0, ZB - 10 - rq() * 18); scene.add(g); kit.rod(g, [0, 0, 0], [0, 2.6, 0], 0.06, 0xdddddd); const u = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 8), kit.mat([0xe6392f, 0xf2c230, 0x2f6fe6, 0x3cb35a][k % 4])); u.position.y = 2.8; g.add(u); kit.box(g, [1.4, 0.06, 2], 0xffffff, [1.4, 0.02, 0.5]); }
  }
  const gulls = []; for (let n = 0; n < 16; n++) { const g = new THREE.Group(); scene.add(g); for (const s of [1, -1]) { const w = kit.box(g, [0.9, 0.06, 0.25], 0xffffff, [s * 0.45, 0, 0], { center: true }); w.rotation.z = s * 0.35; } gulls.push({ g, r: 14 + (n % 5) * 7, y: 10 + (n % 4) * 5, ph: n * 0.7, cx: (n % 3 - 1) * 30, w: 0.35 + (n % 3) * 0.12 }); }
  // ---------------- Lucy ----------------
  const tinTex = cvTex(128, 128, g => { g.fillStyle = '#9a9ea4'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#7d8187'; g.lineWidth = 2; for (let y = 0; y <= 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } for (let j = 0; j < 4; j++) for (let x = (j % 2) * 16; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, j * 32); g.lineTo(x, j * 32 + 32); g.stroke(); } g.fillStyle = '#6e7277'; for (let y = 4; y < 128; y += 32) for (let x = 3; x < 128; x += 8) g.fillRect(x, y, 2, 2); });
  tinTex.repeat.set(6, 3);
  const rustTex = cvTex(128, 128, g => { g.fillStyle = '#9a9ea4'; g.fillRect(0, 0, 128, 128); const rr = rng(4); for (let n = 0; n < 70; n++) { g.fillStyle = ['#a0522d', '#8b4513', '#c06a30', '#7a3a1a'][n % 4]; g.globalAlpha = 0.25 + rr() * 0.3; g.beginPath(); g.ellipse(rr() * 128, rr() * 128, 3 + rr() * 10, 2 + rr() * 6, rr() * 3, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#6e5040'; g.lineWidth = 2; for (let y = 0; y <= 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } });
  rustTex.repeat.set(6, 3);
  const tin = new THREE.MeshStandardMaterial({ map: tinTex, color: 0xffffff, roughness: 0.55, metalness: 0.35, transparent: true, opacity: 1 });
  const lucy = new THREE.Group(); scene.add(lucy);           // world position (moves in 1970)
  const rise = new THREE.Group(); lucy.add(rise);            // grows from the sand in S5
  const skin = new THREE.Group(); rise.add(skin);
  const mk = (geo, mat = tin) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; skin.add(m); return m; };
  const body = mk(new THREE.SphereGeometry(1, 40, 28)); body.scale.set(8.6, 4.6, 4.2); body.position.set(0, 12.2, 0);
  const head = mk(new THREE.SphereGeometry(3.6, 32, 24)); head.position.set(9.6, 13.6, 0); head.scale.set(1, 1.05, 0.95);
  const legs = [];
  for (const [x, z] of [[5.2, 2.2], [5.2, -2.2], [-5.2, 2.2], [-5.2, -2.2]]) { const m = mk(new THREE.CylinderGeometry(1.45, 1.7, 9.5, 20)); m.position.set(x, 4.75, z); legs.push(m); const f = mk(new THREE.CylinderGeometry(1.85, 1.85, 0.5, 20), kit.mat(0x707378)); f.position.set(x, 0.25, z); }
  const trunkCurve = new THREE.CatmullRomCurve3([[12.6, 13.2, 0], [14.4, 10.5, 0], [15.0, 6.5, 0], [14.6, 3.0, 0], [15.6, 1.4, 0], [16.6, 2.2, 0]].map(p => new THREE.Vector3(...p)));
  const trunk = mk(new THREE.TubeGeometry(trunkCurve, 40, 1.0, 14, false));
  { const pos = trunk.geometry.attributes.position; /* taper */ const n = 41, seg = 15; for (let i = 0; i < n; i++) { const c = trunkCurve.getPoint(i / 40), k = lerp(1.25, 0.55, i / 40); for (let j = 0; j < seg; j++) { const id = i * seg + j; const v = new THREE.Vector3().fromBufferAttribute(pos, id).sub(c).multiplyScalar(k).add(c); pos.setXYZ(id, v.x, v.y, v.z); } } pos.needsUpdate = true; trunk.geometry.computeVertexNormals(); }
  const ears = [];
  for (const s of [1, -1]) { const e = mk(new THREE.CylinderGeometry(3.6, 3.6, 0.35, 28)); e.scale.set(0.8, 1, 1.1); e.rotation.set(Math.PI / 2, 0, 0); e.position.set(8.4, 13.2, s * 3.9); e.rotation.y = s * 0.25; ears.push(e); }
  const tuskMat = kit.mat(0xf6f0e0);
  for (const s of [1, -1]) { const tk = mk(new THREE.ConeGeometry(0.45, 4.6, 12), tuskMat); tk.position.set(13.4, 9.6, s * 1.5); tk.rotation.set(0, 0, -2.2); }
  for (const s of [1, -1]) { const e = mk(new THREE.SphereGeometry(0.42, 12, 8), kit.mat(0x1a1a1a)); e.position.set(12.3, 14.6, s * 2.2); const w = mk(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0xffffff)); w.position.set(12.62, 14.75, s * 2.3); }
  const tail = new THREE.Group(); tail.position.set(-8.4, 13.0, 0); skin.add(tail); kit.rod(tail, [0, 0, 0], [-0.8, -4.5, 0], 0.18, 0x8d9196); const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), kit.mat(0x555555)); tuft.scale.set(1, 1.6, 1); tuft.position.set(-0.85, -4.9, 0); tail.add(tuft);
  // windows along the sides (she is a building)
  for (const s of [1, -1]) for (const x of [-4, 0, 4]) { const w = mk(new THREE.PlaneGeometry(1.2, 1.4), kit.mat(0x2d3c4c)); w.position.set(x, 12.3, s * (4.2 * Math.sqrt(1 - (x / 8.6) ** 2) * Math.sqrt(1 - (0.1 / 4.6) ** 2) + 0.04)); w.rotation.y = s > 0 ? 0 : Math.PI; }
  // howdah on top
  const howdah = new THREE.Group(); howdah.position.set(0.4, 16.6, 0); rise.add(howdah);
  kit.box(howdah, [6.4, 0.4, 4.8], 0xd84a3a, [0, 0, 0]);
  for (const [x, z] of [[-3, -2.2], [3, -2.2], [-3, 2.2], [3, 2.2]]) kit.rod(howdah, [x, 0.4, z], [x, 2.6, z], 0.12, 0xf2c230);
  for (const z of [-2.3, 2.3]) kit.box(howdah, [6.4, 0.8, 0.1], 0xf2c230, [0, 0.4, z]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.8, 4), kit.mat(0xd84a3a)); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.78); roof.position.y = 3.5; howdah.add(roof);
  const blanket = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, 0.75), kit.mat(0xd84a3a, { side: THREE.DoubleSide })); blanket.scale.set(8.7, 4.7, 4.3); blanket.position.set(0, 12.2, 0); rise.add(blanket);
  // wooden ribs (S8) and spiral stairs (S9)
  const ribs = new THREE.Group(); rise.add(ribs); ribs.visible = false;
  for (let k = -7; k <= 7; k++) { const x = k * 1.15, f = Math.sqrt(Math.max(0, 1 - (x / 8.6) ** 2)); if (f < 0.15) continue; const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 30), kit.mat(0xb07a45)); r.scale.set(4.2 * f, 4.6 * f, 1); r.rotation.y = Math.PI / 2; r.position.set(x, 12.2, 0); ribs.add(r); }
  for (const y of [7.8, 12.2, 16.6]) kit.box(ribs, [17, 0.25, 0.25], 0xb07a45, [0, y, 0]);
  for (const [x, z] of [[5.2, 2.2], [5.2, -2.2], [-5.2, 2.2], [-5.2, -2.2]]) for (const [dx, dz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) kit.rod(ribs, [x + dx, 0, z + dz], [x + dx * 0.9, 9.5, z + dz * 0.9], 0.12, 0xb07a45);
  const stairs = new THREE.Group(); rise.add(stairs); stairs.visible = false;
  const climbers = [];
  for (const z of [2.2, -2.2]) { for (let k = 0; k < 40; k++) { const a = k * 0.55, y = 0.3 + k * 0.23; const st = kit.box(stairs, [1.1, 0.12, 0.5], 0xf2c230, [0, 0, 0], { center: true }); st.position.set(-5.2 + Math.cos(a) * 0.6, y, z + Math.sin(a) * 0.6); st.rotation.y = -a; } kit.rod(stairs, [-5.2, 0, z], [-5.2, 9.6, z], 0.12, 0xdddddd); }
  for (let n = 0; n < 5; n++) { const p = kit.person(stairs, [0, 0, 0], 0.55); climbers.push(p); }
  // dimension marker
  const dim = new THREE.Group(); scene.add(dim); dim.visible = false;
  kit.rod(dim, [-14, 0, 6], [-14, 20.2, 6], 0.2, 0xffd84a); kit.rod(dim, [-15, 20.2, 6], [-13, 20.2, 6], 0.2, 0xffd84a); kit.rod(dim, [-15, 0.1, 6], [-13, 0.1, 6], 0.2, 0xffd84a);
  const lbl65 = kit.label(scene, '65 FT', [-14, 23, 6], 4.2, { color: '#ffd84a' }); lbl65.visible = false;
  const lblWind = kit.label(scene, 'SEA WIND!', [0, 27, 0], 4.5, { color: '#ffffff', stroke: '#2f6fe6' }); lblWind.visible = false;
  const lblTin = kit.label(scene, 'WOOD + TIN', [0, 26, 0], 4.2, { color: '#ffd84a' }); lblTin.visible = false;
  // people on the howdah + Gus
  const deckers = []; for (let n = 0; n < 4; n++) { const p = kit.person(howdah, [-2.2 + n * 1.4, 0.4, n % 2 ? -1.6 : 1.6], 0.7); p.visible = false; deckers.push(p); }
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  // patent
  const patent = new THREE.Group(); scene.add(patent); patent.visible = false; patent.position.set(-30, 0, 18);
  { const tx = cvTex(256, 340, g => { g.fillStyle = '#f6eed6'; g.fillRect(0, 0, 256, 340); g.strokeStyle = '#8a6a45'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 324); g.fillStyle = '#3a2a1a'; g.textAlign = 'center'; g.font = 'bold 34px serif'; g.fillText('PATENT', 128, 60); g.font = '18px serif'; g.fillText('Animal-shaped', 128, 96); g.fillText('buildings', 128, 120); g.strokeStyle = '#555'; g.lineWidth = 3; g.beginPath(); g.ellipse(128, 200, 60, 34, 0, 0, Math.PI * 2); g.moveTo(80, 225); g.lineTo(80, 260); g.moveTo(176, 225); g.lineTo(176, 260); g.moveTo(188, 200); g.quadraticCurveTo(210, 240, 200, 262); g.stroke(); g.font = 'italic 18px serif'; g.fillText('J. V. Lafferty', 128, 310); });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide })); pl.position.y = 7; patent.add(pl); }
  const stamp = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), kit.mat(0xd0302a, { side: THREE.DoubleSide })); stamp.position.set(-27, 3.4, 18.1); scene.add(stamp); stamp.visible = false;
  const lbl17 = kit.label(scene, '17 YEARS', [-30, 15.6, 18.2], 3.2, { color: '#ffd84a' }); lbl17.visible = false;
  const rivals = []; // other animal buildings that get crossed out
  { const mkR = (x, build) => { const g = new THREE.Group(); g.position.set(x, 0, 18); scene.add(g); build(g); const X = kit.label(g, 'X', [0, 6, 1.5], 9, { color: '#ff2a1a', stroke: '#ffffff' }); X.visible = false; g.visible = false; rivals.push({ g, X }); };
    mkR(-46, g => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), kit.mat(0xffffff)); b.scale.set(4, 2.6, 2.6); b.position.y = 3; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), kit.mat(0xffffff)); h.position.set(3.5, 6, 0); g.add(h); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 10), kit.mat(0xf2a232)); bk.rotation.z = -Math.PI / 2; bk.position.set(5.4, 6, 0); g.add(bk); });
    mkR(-14, g => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), kit.mat(0xe09a3a)); b.scale.set(4.5, 2.4, 1.4); b.position.y = 4; g.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(2, 3, 3), kit.mat(0xe09a3a)); tl.rotation.z = Math.PI / 2; tl.position.set(-5.2, 4, 0); g.add(tl); });
  }
  // 1970: condos, crane + wrecking ball, trailer
  const condos = []; for (const [x, z] of [[-34, -8], [34, -10], [0, -28]]) { const m = kit.box(scene, [16, 1, 14], 0xcfd6dd, [x, 0, z]); m.visible = false; condos.push(m); }
  const crane = new THREE.Group(); crane.position.set(-26, 0, 12); scene.add(crane); crane.visible = false;
  kit.box(crane, [1.4, 30, 1.4], 0xf2c230, [0, 0, 0]); kit.box(crane, [22, 1, 1], 0xf2c230, [8, 30, 0]);
  const swing = new THREE.Group(); swing.position.set(16, 30, 0); crane.add(swing); kit.rod(swing, [0, 0, 0], [0, -16, 0], 0.08, 0x333333); const ball = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), kit.mat(0x333333, { metalness: 0.5 })); ball.position.y = -17; swing.add(ball);
  const lblCondo = kit.label(scene, 'CONDOS HERE?', [0, 34, 0], 4.2, { color: '#ff4a2e', stroke: '#ffffff' }); lblCondo.visible = false;
  const trailer = new THREE.Group(); lucy.add(trailer); trailer.visible = false;
  kit.box(trailer, [26, 1.0, 9], 0x444a52, [0, 0, 0]); for (const x of [-10, -5, 0, 5, 10]) for (const z of [-4.6, 4.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.6, 12), kit.mat(0x1a1a1a)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); trailer.add(w); }
  const truck = new THREE.Group(); trailer.add(truck); kit.box(truck, [5, 3.4, 4], 0xe6392f, [16, 0.4, 0]); kit.box(truck, [2, 1.6, 3.6], 0x9fd6ff, [17.6, 2.2, 0]);
  const lbl90 = kit.label(scene, '90 TONS', [0, 28, 0], 4.6, { color: '#ffd84a' }); lbl90.visible = false;
  const lbl2 = kit.label(scene, '2 BLOCKS', [MOVE / 2, 6, 14], 3.4); lbl2.visible = false;
  const fans = kit.crowd(scene, 40, [-20, 14, 100, 24], 0, 41); fans.forEach(f => (f.visible = false));
  const earBub = kit.bubble(scene, 'Not getting off!', [0, 0, 0], 1.3); earBub.visible = false;
  // finale
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false;
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.6, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.6, 5, 0.2], 0xd0302a, [-1.2, 3.6, -0.2]); kit.box(medal, [1.6, 5, 0.2], 0x2f6fe6, [1.2, 3.6, -0.2]); }
  const lblOld = kit.label(scene, 'OLDEST IN AMERICA', [0, 0, 0], 3.4, { color: '#ffd84a' }), lblOld2 = kit.label(scene, 'ATTRACTION IN AMERICA', [0, 0, 0], 2.6); lblOld.visible = lblOld2.visible = false;
  const title = kit.label(scene, 'LUCY THE ELEPHANT', [MOVE, 31, 0], 5.2); title.visible = false;
  const sub = kit.label(scene, 'Margate, New Jersey · 1881', [MOVE, 27.4, 0], 2.4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  const conf = kit.confetti ? kit.confetti(scene, [MOVE, 24, 0], 160) : null;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const L = new THREE.Vector3();
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    seaTex.offset.set(t * 0.01, t * 0.03);
    gulls.forEach(q => { const a = q.ph + t * q.w; q.g.position.set(q.cx + lucy.position.x + Math.cos(a) * q.r, q.y + Math.sin(t * 2 + q.ph) * 0.6, -10 + Math.sin(a) * q.r); q.g.rotation.y = -a; q.g.children.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.35 + Math.sin(t * 8 + q.ph) * 0.4))); }); sandTex.offset.set(0, 0);
    surf.forEach((m, k) => { m.position.z = ZO + 2 + ((k * 3 + t * 1.5) % 9); });
    const moving = t >= T0(14) && t < T0(15);
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); c.g.visible = !(moving && Math.abs(x - MOVE / 2) < 60); });
    walkers.forEach((p, n) => { p.position.x = -120 + (((n * 8 + t * (n % 2 ? 1.2 : -1.0)) % 240) + 240) % 240; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.1; });
    show(sBub, t, 0.5, T0(1));
    seller.rotation.y = Math.sin(t * 3) * 0.4;
    lots.visible = t < T0(13);
    lotStakes.forEach((s, n) => { s.rotation.z = Math.sin(t * 2 + n) * 0.08; });
    // signs
    show(ourSign, t, T0(1) + 0.4, T0(5));
    const knock = prog(t, at(/^flat/, T0(3)) ?? T0(3) + 2.2, 0.5, ease.in);
    if (ourSign.visible) ourSign.rotation.x = -knock * Math.PI / 2 * 0.95;
    others.forEach((g, n) => { const ta = T0(3) + 0.1 + n * 0.08; show(g, t, ta, T0(5)); if (g.visible) g.rotation.z = Math.sin(t * 6 + n) * 0.12; });
    const windOn = (t >= T0(3) && t < T0(4)) || (t >= T0(6) && t < T0(7));
    wind.forEach(w => { w.m.visible = windOn; if (windOn) w.m.position.set(-100 + ((w.x0 + w.v * t) % 200), w.y, w.z); });
    // Lucy rises (S5)
    const ra = T0(5) + 0.3, rk = t < ra ? 0 : prog(t, ra, D(5) * 0.55, ease.back);
    rise.visible = rk > 0.001; rise.scale.set(1, Math.max(0.001, rk), 1);
    vis(dim, t, (at(/^sixty|^65/, T0(5)) ?? T0(5) + 2) - 0.2, T0(6)); show(lbl65, t, at(/^sixty|^65/, T0(5)) ?? T0(5) + 2, T0(6));
    if (dim.visible) dim.scale.set(1, prog(t, (at(/^sixty|^65/, T0(5)) ?? T0(5) + 2) - 0.2, 0.5, ease.out) + 0.001, 1);
    // wobble in the wind (S6)
    const wob = t >= T0(6) && t < T0(7) ? Math.sin(t * 9) * 0.035 * Math.sin(Math.PI * (t - T0(6)) / D(6)) : 0;
    rise.rotation.z = wob; show(lblWind, t, T0(6) + 0.6, T0(7));
    // S8: ribs then tin
    const tribs = T0(8) + 0.1, ttin = T0(8) + D(8) * 0.5;
    ribs.visible = t >= tribs && t < T0(9) + 0.5;
    const skinK = t < tribs ? 1 : t < ttin ? 0 : prog(t, ttin, D(8) * 0.45, ease.inOut);
    const xray = t >= T0(9) && t < T0(10) ? 0.22 : 1;
    const op = Math.min(skinK, xray);
    tin.opacity = op; tin.depthWrite = op > 0.98; skin.visible = op > 0.01;
    blanket.visible = howdah.visible = skinK > 0.98 || t < tribs;
    show(lblTin, t, ttin, T0(9));
    stairs.visible = t >= T0(9) && t < T0(10) + 0.2;
    climbers.forEach((p, n) => { const z = n % 2 ? 2.2 : -2.2, k = ((t - T0(9)) * 0.12 + n * 0.2) % 1, a = k * 40 * 0.55; p.position.set(-5.2 + Math.cos(a) * 0.6, 0.3 + k * 9.2 + 0.1, z + Math.sin(a) * 0.6); });
    // S10 howdah view
    deckers.forEach((p, n) => { p.visible = t >= T0(10) && t < T0(12); p.rotation.y = Math.PI + Math.sin(t * 2 + n) * 0.3; });
    // S12 patent
    show(patent, t, T0(12) + 0.2, T0(13)); show(stamp, t, (at(/^patent/, T0(12)) ?? T0(12)) + 0.9, T0(13));
    show(lbl17, t, at(/^seventeen|^17/, T0(12)) ?? T0(12) + 2, T0(13));
    rivals.forEach((r, n) => { const ta = (at(/^animal/, T0(12)) ?? T0(12) + 3) + n * 0.3; show(r.g, t, ta - 0.6, T0(13)); show(r.X, t, ta + 0.2, T0(13)); });
    // S13 rust + condos + wrecker
    const old = t >= T0(13);
    town.visible = old;
    const rusty = t >= T0(13) + 0.4 && t < T0(15) + D(15);
    if ((tin.map === rustTex) !== rusty) { tin.map = rusty ? rustTex : tinTex; tin.needsUpdate = true; }
    condos.forEach((m, n) => { const k = prog(t, T0(13) + 1 + n * 0.3, 1.2, ease.out); m.visible = t >= T0(13) + 1 && t < T0(14); m.scale.y = Math.max(0.01, k * 40); });
    crane.visible = t >= T0(13) && t < T0(14) + 0.3; swing.rotation.z = Math.sin(t * 2.4) * 0.6;
    show(lblCondo, t, (at(/^condo/, T0(13)) ?? T0(13) + 3) - 0.2, T0(14));
    // S14 the move
    const mk2 = prog(t, T0(14) + 0.8, D(14) - 1.0, ease.inOut);
    L.set(t < T0(14) ? 0 : MOVE * mk2, t >= T0(14) && t < T0(15) ? 1.0 : 0, 0); lucy.position.copy(L);
    trailer.visible = t >= T0(14) && t < T0(15); trailer.position.y = -0.5;
    fans.forEach((f, n) => { f.visible = t >= T0(14); f.position.y = t < T0(16) ? Math.abs(Math.sin(t * 9 + n)) * 0.4 : 0; });
    show(lbl90, t, at(/^ninety|^90/, T0(14)) ?? T0(14) + 2, T0(15)); if (lbl90.visible) lbl90.position.set(L.x, 28, 0);
    show(lbl2, t, (at(/^two|^2$/, T0(14) + 1) ?? T0(14) + 3), T0(15));
    // Gus
    let gOn = false;
    const earP = new THREE.Vector3(8.4 + L.x, 15.6 + L.y, 4.4);
    if (t >= T0(10) && t < T0(11) + 0.3) { gOn = true; gus.position.set(0.4 + L.x + 3.2, 16.6 + 1.0, 0); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, false); }
    else if (t >= T0(14) + 0.5 && t < T0(16)) { gOn = true; gus.position.copy(earP); gus.scale.setScalar(t < T0(15) ? 0.9 : 1.4); gus.position.y += Math.abs(Math.sin(t * 5)) * 0.15; gus.rotation.set(0, Math.PI * 0.5, 0); gus.userData.flap(t, t < T0(15) && Math.sin(t * 3) > 0.6); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.scale.setScalar(0.9); gus.position.set(MOVE + 10.6, 17.3, 0); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    earBub.position.set(gus.position.x, gus.position.y + 1.6, gus.position.z + 0.5); show(earBub, t, T0(15) + 0.6, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.6, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    // finale
    show(medal, t, T0(16) + 0.4, T0(17)); medal.position.set(MOVE, 26, 4); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(lblOld, t, T0(16) + 1.2, T0(17)); lblOld.position.set(MOVE, 34.5, 4);
    lblOld2.visible = false; lblOld2.position.set(MOVE, 35.4, 4);
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
    if (conf) conf.update ? conf.update(t, T0(16) + 0.4) : null;
    ears.forEach((e, n) => { e.rotation.y = (n ? -0.25 : 0.25) + Math.sin(t * 1.3 + n) * 0.06; });
    tail.rotation.z = Math.sin(t * 2) * 0.15;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-60, -132, k); return { pos: [x, lerp(6, 3, k), lerp(-10, ZR - 2, k)], look: [x - lerp(20, 8, k), lerp(1, 2.2, k), lerp(10, ZR - 8, k)] }; })
    .follow(T0(1), (t, u) => { const k = ease.out(u), a = 1.6 - 2.4 * k, r = lerp(22, 9, k); return { pos: [-12 + Math.sin(a) * r, lerp(7, 3, k), ZB + 4 + Math.cos(a) * r], look: [-12, 2, ZB + 4] }; })
    .add({ t0: T0(2), orbit: { center: [-12, 0, ZB + 4], radius: 8, radius2: 6, height: 2.6, height2: 2.2, a0: -0.8, a1: 0.5, lookY: 2.2 }, push: 0.1 })
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-50, 20, k), lerp(5, 4, k), ZB + 22], look: [lerp(-40, -6, k), 2, ZB + 4] }; })
    .follow(T0(4), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, 26, k), lerp(4, 12, k), lerp(20, 34, k)], look: [lerp(20, 0, k), 6, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 36, radius2: 50, height: 3, height2: 14, a0: 1.5, a1: -0.7, lookY: 11 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 34, radius2: 26, height: 2, height2: 6, a0: -1.0, a1: 0.4, lookY: 10 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [24, 20, 34], look: [0, 11, 0] }, to: { pos: [20, 18, 28], look: [0, 11, 0] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 38, radius2: 30, height: 10, height2: 14, a0: 0.4, a1: 1.8, lookY: 10 }, push: 0 })
    .follow(T0(9), (t, u) => { const a = -0.4 + 1.2 * u; return { pos: [-5.2 + Math.sin(a) * 16, lerp(2, 9, u), Math.cos(a) * 16], look: [-5.2, lerp(3, 8, u), 0] }; })
    .follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(14, 2, k), lerp(24, 19.5, k), lerp(16, 6, k)], look: [lerp(0, 0, k), lerp(16, 18, k), lerp(0, -30, k)] }; })
    .follow(T0(11), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-50, -20, k), lerp(26, 14, k), lerp(20, 44, k)], look: [lerp(0, -20, k), 10, lerp(0, 14, k)] }; })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-58, -6, k), lerp(5, 11, k), lerp(36, 44, k)], look: [lerp(-42, -24, k), 7, 18] }; })
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 46, radius2: 36, height: 6, height2: 20, a0: 1.5, a1: -0.9, lookY: 14 }, push: 0 })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u), x = lerp(-20, MOVE + 20, k); return { pos: [x, lerp(10, 16, k), 47], look: [lerp(-2, MOVE, k), 10, 0] }; })
    .follow(T0(15), (t, u) => { const b = -0.4 + 1.6 * u, r = lerp(13, 10, u), c = [MOVE + 8.4, 15.6, 4.4]; return { pos: [c[0] + Math.sin(b) * r, c[1] + 1.6, c[2] + Math.cos(b) * r], look: [c[0], c[1] + 0.4, c[2]] }; })
    .add({ t0: T0(16), orbit: { center: [MOVE, 0, 0], radius: 40, radius2: 32, height: 8, height2: 14, a0: -1.4, a1: 1.0, lookY: 25 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [MOVE, 0, 0], radius: 50, radius2: 44, height: 6, height2: 12, a0: 1.2, a1: -0.8, lookY: 19 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [MOVE + 10.6, 17.3, 0], radius: 5, radius2: 3.6, height: 1.6, height2: 1.1, a0: 0.6, a1: 3.0, lookY: 0.7 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(7), T0(11), at(/^sixty|^65/, T0(5)), at(/^seventeen|^17/, T0(12)), at(/^ninety|^90/, T0(14)), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(1) + 0.4, T0(6) + 0.6, T0(9) - 0.1, T0(15) + 0.6, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.2, type: 'ding' });
  sfx.push({ t: (at(/^patent/, T0(12)) ?? T0(12)) + 0.9, type: 'ding' });
  sfx.push({ t: T0(16) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

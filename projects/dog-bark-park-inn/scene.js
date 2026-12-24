// Dog Bark Park Inn ("Sweet Willy"), Cottonwood, Idaho — scene + shot list. One block per script sentence.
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
  const r0 = rng(30);

  // ---------------- prairie, highway ----------------
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#9cbc5c'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 800; n++) { g.fillStyle = r0() < 0.5 ? '#8aab4c' : '#b2cc72'; g.fillRect(r0() * 128, r0() * 128, 2, 4); } });
  grassTex.repeat.set(200, 200);
  const hAt = (x, z) => { const d = Math.hypot(x, z); const k = Math.min(1, Math.max(0, (d - 70) / 80)); return k * (6 * Math.sin(x * 0.02) + 5 * Math.cos(z * 0.017) + 4); };
  const tg = new THREE.PlaneGeometry(1200, 1200, 120, 120); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hAt(p.getX(i), p.getZ(i))); tg.computeVertexNormals(); }
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  const roadTex = cvTex(128, 64, g => { g.fillStyle = '#4e5054'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#f2c230'; g.fillRect(0, 30, 70, 3); for (let n = 0; n < 80; n++) { g.fillStyle = r0() < 0.5 ? '#45474b' : '#5a5c60'; g.fillRect(r0() * 128, r0() * 64, 2, 2); } });
  roadTex.repeat.set(120, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1200, 9), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, 26); road.receiveShadow = true; scene.add(road);
  const gravel = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), new THREE.MeshStandardMaterial({ map: cvTex(64, 64, g => { g.fillStyle = '#c8b89a'; g.fillRect(0, 0, 64, 64); for (let n = 0; n < 300; n++) { g.fillStyle = r0() < 0.5 ? '#b4a486' : '#dccbb0'; g.fillRect(r0() * 64, r0() * 64, 2, 2); } }), roughness: 1 })); gravel.material.map.repeat.set(8, 6); gravel.rotation.x = -Math.PI / 2; gravel.position.set(0, 0.04, 6); gravel.receiveShadow = true; scene.add(gravel);
  for (let n = 0; n < 240; n++) { const a = r0() * Math.PI * 2, r = 60 + Math.pow(r0(), 0.7) * 400; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 26) < 12) continue; kit.tree(scene, [x, hAt(x, z) - 0.2, z], 2.4 + r0() * 2); }
  for (let k = 0; k < 40; k++) { const x = -200 + k * 10; kit.box(scene, [0.2, 1.3, 0.2], 0x7a5a3a, [x, 0, 31]); }
  const cars = []; for (let n = 0; n < 10; n++) { const lane = n % 2; const c = kit.car(scene, [0, 0, lane ? 24 : 28], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff, 0x3aa05a][n % 5], lane ? 0 : Math.PI); c.userData = { x0: -300 + n * 60, sp: lane ? 26 : -26 }; cars.push(c); }

  // ---------------- wood + carving workshop (S0) ----------------
  const woodTex = (base, dark) => cvTex(128, 128, g => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); g.strokeStyle = dark; g.lineWidth = 1.5; for (let y = 0; y < 128; y += 5) { g.globalAlpha = 0.25 + r0() * 0.3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + Math.sin(x * 0.08 + y) * 2); g.stroke(); } g.globalAlpha = 1; for (let n = 0; n < 50; n++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(r0() * 128, r0() * 128, 4 + r0() * 6, 2); } });
  const tanTex = woodTex('#c8874a', '#8a5a2a'); tanTex.repeat.set(3, 3);
  const whiteTex = woodTex('#f2e8d6', '#c8b89a'); whiteTex.repeat.set(3, 3);
  const blackTex = woodTex('#3a2e26', '#1a1410'); blackTex.repeat.set(3, 3);
  const earTex = woodTex('#9a5e2c', '#5a3416'); earTex.repeat.set(2, 2);
  const mats = [];
  const M = (map) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 0.75, transparent: true, opacity: 1 }); mats.push(m); return m; };
  const tanM = M(tanTex), whiteM = M(whiteTex), blackM = M(blackTex), earM = M(earTex);
  const blob = (parent, [sx, sy, sz], pos, mat, rot = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), mat); m.scale.set(sx, sy, sz); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const shop = new THREE.Group(); shop.position.set(-16, 0, 2); scene.add(shop);
  kit.box(shop, [9, 4.2, 7], 0x8a5a32, [0, 0, -4]); { const r = new THREE.Mesh(new THREE.ConeGeometry(6.6, 2.6, 4), kit.mat(0x5a3a22)); r.position.set(0, 5.5, -4); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.8); shop.add(r); }
  const signG = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshBasicMaterial({ map: cvTex(300, 70, g => { g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, 300, 70); g.fillStyle = '#5a3416'; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHAINSAW ART', 150, 37); }) })); signG.position.set(0, 3.4, -0.45); shop.add(signG);
  const carvers = [kit.person(shop, [-1.6, 0, 2.4], 1.05), kit.person(shop, [1.8, 0, 2.6], 1.0)];
  const saw = kit.box(shop, [1.2, 0.3, 0.25], 0xff7a1a, [-0.9, 0.9, 2.5]);
  const mini = new THREE.Group(); mini.position.set(0, 0, 3.2); mini.scale.setScalar(0.16); shop.add(mini);
  const chips = []; for (let n = 0; n < 40; n++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.06), kit.mat(0xe8c890)); c.userData = { vx: (r0() - 0.5) * 2, vy: 1 + r0() * 2, vz: (r0() - 0.2) * 2, ph: r0() }; shop.add(c); chips.push(c); }
  const shopBub = kit.bubble(scene, "Let's go BIGGER!", [-16, 3.2, 5], 1.0); shopBub.visible = false;

  // ---------------- S1-S3: the motel ----------------
  const motel = new THREE.Group(); motel.position.set(0, 0, 0); scene.add(motel); motel.visible = false;
  kit.box(motel, [30, 3.4, 7], 0xe8e2d4, [0, 0, 0]); kit.box(motel, [31, 0.4, 8.4], 0x9a3a2a, [0, 3.4, 0.4]);
  for (let k = 0; k < 8; k++) { const x = -13 + k * 3.7; kit.box(motel, [1, 2.2, 0.1], 0x5a7a9a, [x, 0, 3.55]); kit.box(motel, [1.2, 1, 0.1], 0x3a4a5a, [x + 1.3, 1.1, 3.55]); }
  const mSign = new THREE.Group(); mSign.position.set(18, 0, 12); motel.add(mSign); kit.box(mSign, [0.4, 7, 0.4], 0x777777, [0, 0, 0]);
  const mBoard = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.8), new THREE.MeshBasicMaterial({ map: cvTex(250, 90, g => { g.fillStyle = '#d23c3c'; g.fillRect(0, 0, 250, 90); g.fillStyle = '#ffffff'; g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MOTEL', 125, 48); }), side: THREE.DoubleSide })); mBoard.position.y = 7.6; mSign.add(mBoard);
  const lblNobody = kit.label(scene, 'NOBODY STOPS', [0, 8, 14], 3, { color: '#ff4a2e', stroke: '#ffffff' }); lblNobody.visible = false;

  // ---------------- Sweet Willy ----------------
  const mkBeagle = () => { const d = new THREE.Group(); const parts = [];
    const P = (o, k) => { parts.push({ o, k }); return o; };
    P(blob(d, [3.0, 2.5, 3.3], [0, 2.5, -2.0], tanM), 0.0);                    // haunches
    P(blob(d, [2.6, 1.5, 2.9], [0, 4.0, -2.2], blackM), 0.15);                 // black saddle
    P(blob(d, [2.3, 3.4, 2.3], [0, 4.3, 0.6], tanM, [-0.25, 0, 0]), 0.2);       // chest/body
    P(blob(d, [1.6, 2.4, 1.2], [0, 4.0, 2.2], whiteM, [-0.25, 0, 0]), 0.3);     // white chest
    for (const sx of [-1, 1]) { P(blob(d, [0.6, 1.9, 0.6], [sx * 1.15, 1.9, 2.0], tanM), 0.35); P(blob(d, [0.75, 0.4, 1.0], [sx * 1.15, 0.35, 2.4], whiteM), 0.38); P(blob(d, [0.9, 0.45, 1.5], [sx * 2.3, 0.45, -0.4], whiteM), 0.38); }
    const head = new THREE.Group(); head.position.set(0, 7.9, 1.2); d.add(head); P(head, 0.5);
    blob(head, [1.75, 1.6, 1.8], [0, 0, 0], tanM);
    blob(head, [0.7, 1.4, 0.9], [0, 0.3, 1.0], whiteM);                            // blaze
    blob(head, [1.15, 0.85, 1.6], [0, -0.55, 1.9], whiteM);                        // muzzle
    const nose = blob(head, [0.5, 0.4, 0.4], [0, -0.25, 3.45], kit.mat(0x1a1410, { roughness: 0.3 }));
    const eyes = []; for (const sx of [-1, 1]) { const e = blob(head, [0.32, 0.32, 0.2], [sx * 0.75, 0.45, 1.55], kit.mat(0x1a1410, { roughness: 0.2 })); const hl = blob(head, [0.09, 0.09, 0.05], [sx * 0.75 + 0.1, 0.55, 1.75], kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 })); eyes.push(e, hl); }
    const ears = []; for (const sx of [-1, 1]) { const ear = new THREE.Group(); ear.position.set(sx * 1.45, 0.6, -0.1); head.add(ear); blob(ear, [0.45, 1.6, 0.9], [sx * 0.25, -1.3, 0], earM, [0, 0, sx * 0.15]); ears.push(ear); }
    const tailC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 3.2, -5), new THREE.Vector3(0, 4.6, -5.8), new THREE.Vector3(0, 6.4, -5.6)]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailC, 16, 0.35, 8), tanM); tail.castShadow = true; d.add(tail); P(tail, 0.45);
    const tip = blob(d, [0.38, 0.6, 0.38], [0, 6.6, -5.55], whiteM); P(tip, 0.46);
    // windows on the sides
    const winM = new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.2, emissive: 0xffc870, emissiveIntensity: 0 }); mats.push(winM);
    for (const sx of [-1, 1]) { const w1 = kit.box(d, [0.1, 1.0, 1.2], 0, [sx * 2.32, 4.6, 0.4], { material: winM, center: true }); w1.rotation.z = sx * 0.05; P(w1, 0.6); const w2 = kit.box(d, [0.1, 0.7, 0.8], 0, [sx * 1.72, 8.3, 0.6], { material: winM, center: true }); P(w2, 0.62); }
    d.userData = { parts, head, eyes, ears, nose, winM, tail };
    return d; };
  const dog = mkBeagle(); scene.add(dog); dog.visible = false;
  const toby = mkBeagle(); toby.scale.setScalar(0.4); toby.position.set(-9, 0, 3); toby.rotation.y = 0.5; scene.add(toby); toby.visible = false;
  // a carved mini dog in the workshop (same model, tiny)
  { const md = mkBeagle(); mini.add(md); }
  const lbl30 = kit.label(scene, '30 FT TALL', [5.6, 5, 1], 1.6, { color: '#ffd84a' }); lbl30.visible = false;
  const bar30 = new THREE.Group(); scene.add(bar30); bar30.visible = false; kit.rod(bar30, [3.8, 0, 3], [3.8, 9.6, 3], 0.08, 0xffd84a); kit.rod(bar30, [3.3, 9.6, 3], [4.3, 9.6, 3], 0.08, 0xffd84a); kit.rod(bar30, [3.3, 0.05, 3], [4.3, 0.05, 3], 0.08, 0xffd84a);
  const lblWilly = kit.label(scene, 'SWEET WILLY', [0, 12.5, 1], 2.4, { color: '#ffd84a' }); lblWilly.visible = false;
  const lblToby = kit.label(scene, 'TOBY', [-9, 5.6, 3], 1.4, { color: '#ffffff' }); lblToby.visible = false;
  const lblDoor = kit.label(scene, 'FRONT DOOR...?', [0, 12, 1], 2.2, { color: '#ff4a2e', stroke: '#ffffff' }); lblDoor.visible = false;
  // stairs up the back + deck + door
  const stairs = new THREE.Group(); scene.add(stairs); stairs.visible = false;
  const steps = []; for (let k = 0; k < 16; k++) { const s = kit.box(stairs, [1.4, 0.18, 0.6], 0x8a5a32, [3.4, k * 0.3, -9 + k * 0.42]); steps.push(s); }
  kit.rod(stairs, [4.1, 1, -9], [4.1, 5.8, -2.3], 0.06, 0x5a3a22); kit.rod(stairs, [2.7, 1, -9], [2.7, 5.8, -2.3], 0.06, 0x5a3a22);
  const deck = new THREE.Group(); scene.add(deck); deck.visible = false;
  kit.box(deck, [4.6, 0.25, 2.4], 0x8a5a32, [1.6, 4.75, -5.0]); for (const x of [-0.6, 3.8]) kit.box(deck, [0.25, 4.75, 0.25], 0x6a4424, [x, 0, -5.9]);
  kit.rod(deck, [-0.6, 5.8, -6.2], [3.8, 5.8, -6.2], 0.06, 0x5a3a22);
  const door = kit.box(deck, [1.0, 1.8, 0.1], 0x5a3416, [0.6, 5.0, -4.05]);
  const lblStairs = kit.label(scene, 'UP THE BACK!', [1, 9, -6], 1.8, { color: '#ffd84a' }); lblStairs.visible = false;
  const guests = [kit.person(scene, [6, 0, -6], 1), kit.person(scene, [7, 0, -5], 0.95), kit.person(scene, [6.5, 0, -7.2], 0.7), kit.person(scene, [7.6, 0, -6.6], 0.65)]; guests.forEach(p => (p.visible = false));
  const qBub = kit.bubble(scene, 'Where do we sleep?', [7, 2.8, -6], 0.9); qBub.visible = false;
  // cutaway rooms
  const rooms = new THREE.Group(); scene.add(rooms); rooms.visible = false;
  const roomBox = (sz, pos, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.8 })); m.position.set(...pos); rooms.add(m); return m; };
  roomBox([3.0, 2.4, 3.4], [0, 4.6, -0.8], 0xf2c27a); roomBox([2.2, 1.4, 2.0], [0, 8.1, 0.9], 0x9ad0ff); roomBox([1.2, 0.8, 1.4], [0, 7.4, 3.0], 0xff9ac0);
  kit.box(rooms, [2.0, 0.5, 1.4], 0xffffff, [0, 3.45, -0.8]); kit.box(rooms, [1.6, 0.25, 1.0], 0xffffff, [0, 7.45, 0.9]);
  const lblRoom = kit.label(scene, 'BEDROOM', [3.6, 4.6, -0.8], 1.0, { color: '#ffd84a' }); lblRoom.visible = false;
  const lblLoft = kit.label(scene, 'LOFT IN THE HEAD', [0, 10.6, 1], 1.1, { color: '#9ad0ff' }); lblLoft.visible = false;
  const lblNook = kit.label(scene, 'MUZZLE NOOK', [0, 6.2, 4.4], 1.0, { color: '#ff9ac0' }); lblNook.visible = false;
  // the carved headboard (interior set, off to the side)
  const room = new THREE.Group(); room.position.set(60, 0, 0); scene.add(room); room.visible = false;
  kit.box(room, [8, 0.2, 7], 0x9a7a52, [0, 0, 0]); kit.box(room, [8, 4, 0.2], 0xf2e2c4, [0, 0, -3.5]); kit.box(room, [0.2, 4, 7], 0xead6b4, [-4, 0, 0]);
  kit.box(room, [3.4, 0.7, 4.2], 0xffffff, [0, 0.2, -1.2]); kit.box(room, [3.2, 0.3, 2.6], 0x6a8ad0, [0, 0.9, -0.4]); kit.box(room, [1.2, 0.3, 0.6], 0xffffff, [-0.8, 0.95, -2.8]); kit.box(room, [1.2, 0.3, 0.6], 0xffffff, [0.8, 0.95, -2.8]);
  kit.box(room, [3.8, 0.4, 0.3], 0x8a5a32, [0, 0.2, -3.3]); kit.box(room, [3.8, 0.3, 0.3], 0x8a5a32, [0, 2.4, -3.3]);
  const boardDogs = []; for (let k = 0; k < 5; k++) { const bd = mkBeagle(); bd.scale.setScalar(0.085); bd.position.set(-1.6 + k * 0.8, 1.05, -3.25); room.add(bd); boardDogs.push(bd); }
  const lamp = new THREE.PointLight(0xffd8a0, 18, 14); lamp.position.set(2, 3, 1); room.add(lamp);
  const lblBoard = kit.label(scene, 'CARVED DOG HEADBOARD', [60, 3.0, -2.6], 0.8, { color: '#ffd84a' }); lblBoard.visible = false;
  const lbl2003 = kit.label(scene, 'OPENED 2003', [0, 12.5, 1], 2.4, { color: '#ffd84a' }); lbl2003.visible = false;
  const lbl4 = kit.label(scene, 'SLEEPS 4', [0, 10.8, 1], 1.6, { color: '#ffffff' }); lbl4.visible = false;
  const stopCars = [0, 1, 2, 3].map(k => { const c = kit.car(scene, [-6 + k * 4.4, 0, 14], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff][k], Math.PI / 2); c.visible = false; return c; });
  const fans = kit.crowd(scene, 26, [-10, 8, 10, 16], 0, 19); fans.forEach(p => (p.visible = false));
  const gus = kit.pigeon(scene, 0.45); gus.visible = false;
  const gBub = kit.bubble(scene, 'Good boy...?', [0, 0, 0], 0.7); gBub.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, 13, 1);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [0.45, 1.5, 0.08], 0xd23c3c, [-0.33, 1.2, -0.1]); kit.box(medal, [0.45, 1.5, 0.08], 0xf2c230, [0.33, 1.2, -0.1]); }
  const lblFriend = kit.label(scene, 'FRIENDLIEST BUILDING IN IDAHO', [0, 16.4, 1], 1.5, { color: '#ffd84a' }); lblFriend.visible = false;
  const title = kit.label(scene, 'DOG BARK PARK INN', [0, 14, 1], 2.4); title.visible = false;
  const sub = kit.label(scene, 'Cottonwood, Idaho · 2003', [0, 12.4, 1], 1.1); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.8); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const { head, ears, eyes, winM } = dog.userData;
  const NOSE = new THREE.Vector3(0, 7.9 - 0.25 + 0.55, 1.2 + 3.45);
  const EARTOP = new THREE.Vector3(1.2, 7.9 + 1.55, 1.0);
  const xray = t => (t < T0(11) ? 0 : t < T0(12) ? prog(t, T0(11), 0.6) : 1 - prog(t, T0(12), 0.5));
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.8));
    cars.forEach(c => { c.position.x = ((c.userData.x0 + t * c.userData.sp) % 600 + 900) % 600 - 300; });
    // workshop
    carvers.forEach((p, n) => (p.rotation.y = Math.PI * 0.9 + Math.sin(t * 6 + n) * 0.3)); saw.position.y = 0.9 + Math.sin(t * 20) * 0.05;
    chips.forEach(c => { const u = (t * 1.5 + c.userData.ph) % 1; c.position.set(-0.4 + c.userData.vx * u, 0.9 + c.userData.vy * u - 3 * u * u, 2.8 + c.userData.vz * u); c.rotation.set(u * 9, u * 6, 0); c.visible = t < T0(5); });
    mini.scale.setScalar(0.16 * (0.6 + 0.4 * Math.min(1, t / 3)));
    show(shopBub, t, 1.4, T0(1));
    // motel S1-S3
    vis(motel, t, T0(1) + 0.2, T0(4) + 0.3); if (motel.visible) motel.scale.set(1, t < T0(4) ? Math.max(0.01, prog(t, T0(1) + 0.2, 0.7, ease.back)) : Math.max(0.01, 1 - prog(t, T0(4), 0.3)), 1);
    show(lblNobody, t, T0(3) + 1.0, T0(4));
    // beagle grows S5
    dog.visible = t >= T0(5);
    if (dog.visible) { const g = prog(t, T0(5) + 0.1, D(5) * 0.75); dog.userData.parts.forEach(p => { const k = Math.min(1, Math.max(0, (g - p.k * 0.75) / 0.25)); p.o.visible = k > 0; if (p.o.visible && k < 1) { const s = ease.back(k); p.o.scale.copy(p.o.userData.s0 || (p.o.userData.s0 = p.o.scale.clone())).multiplyScalar(Math.max(0.01, s)); } else if (p.o.visible && p.o.userData.s0) p.o.scale.copy(p.o.userData.s0); }); }
    show(lbl30, t, at(/^thirty|^30/i, T0(5)) ?? T0(5) + 2.5, T0(6)); show(bar30, t, at(/^thirty|^30/i, T0(5)) ?? T0(5) + 2.5, T0(6));
    show(lblWilly, t, at(/^sweet/i, T0(6)) ?? T0(6) + 1.5, T0(7));
    toby.visible = t >= (at(/^toby/i, T0(6)) ?? T0(6) + 3.5) - 0.3; if (toby.visible && t < T0(7) + 0.5) { const k = prog(t, (at(/^toby/i, T0(6)) ?? T0(6) + 3.5) - 0.3, 0.5, ease.back); toby.scale.setScalar(0.4 * Math.max(0.01, k)); }
    show(lblToby, t, at(/^toby/i, T0(6)) ?? T0(6) + 3.5, T0(7));
    show(lblDoor, t, T0(7) + 0.8, T0(8) + 0.4);
    // stairs + deck S9
    stairs.visible = t >= T0(9); steps.forEach((s, k) => (s.visible = t >= T0(9) + 0.2 + k * 0.08));
    deck.visible = t >= T0(9) + 1.4; if (deck.visible && t < T0(10)) pop(deck, t, T0(9) + 1.4);
    show(lblStairs, t, T0(9) + 0.6, T0(10));
    guests.forEach((p, n) => { p.visible = t >= T0(9) + 1.8 && t < T0(13); if (!p.visible) return; if (t < T0(10) + 0.5) { const u = Math.min(1, prog(t, T0(9) + 1.8 + n * 0.25, 2.2)); const k = Math.min(15, Math.floor(u * 15)); p.position.set(3.4 + (n % 2 ? 0.3 : -0.3), k * 0.3 + 0.1, -9 + k * 0.42); } else p.position.set(1 + n * 0.7, 4.9, -5.2); });
    show(qBub, t, T0(10), T0(11)); qBub.position.set(2.2, 7.4, -5.2);
    // x-ray cutaway S11
    const xk = xray(t); mats.forEach(m => { m.opacity = 1 - 0.75 * xk; m.depthWrite = xk < 0.5; }); rooms.visible = xk > 0.2;
    show(lblRoom, t, T0(11) + 0.6, T0(12)); show(lblLoft, t, at(/^loft/i, T0(11)) ?? T0(11) + 1.8, T0(12)); show(lblNook, t, at(/^nook/i, T0(11)) ?? T0(11) + 3.2, T0(12));
    // headboard S13
    room.visible = t >= T0(12) + 0.3 && t < T0(14); boardDogs.forEach((b, n) => { b.rotation.y = Math.sin(t * 5 + n) * 0.5; b.position.y = 1.05 + Math.abs(Math.sin(t * 6 + n * 1.3)) * 0.25 * (t > T0(13) ? 1 : 0); });
    show(lblBoard, t, T0(13) + 0.6, T0(14));
    // opening S14
    show(lbl2003, t, at(/^2003|^two/i, T0(14)) ?? T0(14) + 2, T0(15)); show(lbl4, t, T0(14) + 0.6, T0(15));
    stopCars.forEach((c, n) => { c.visible = t >= T0(14) + 0.4 + n * 0.4; if (c.visible) { const k = prog(t, T0(14) + 0.4 + n * 0.4, 1.2, ease.out); c.position.set(-6 + n * 4.4, 0, lerp(24, 14, k)); c.rotation.y = lerp(0, Math.PI / 2, k); } });
    fans.forEach((p, n) => { p.visible = t >= T0(14) + 1.5; if (p.visible) { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; p.rotation.y = Math.PI; } });
    // Gus on the nose S15, head + eyes react
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const land = prog(t, T0(15), D(15) * 0.35, ease.out); gus.position.copy(NOSE).add(new THREE.Vector3((1 - land) * 6, 0.05 + (1 - land) * 4, (1 - land) * 6)); gus.rotation.set(0, Math.PI + Math.sin(t * 3) * 0.3, 0); gus.userData.flap(t, land < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(EARTOP); gus.rotation.set(0, Math.PI * 0.8 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    const look = t >= T0(15) + D(15) * 0.4 && t < T0(16) ? 1 : 0;
    head.rotation.x = lerp(0, 0.22, look * prog(t, T0(15) + D(15) * 0.4, 0.5)); ears.forEach((e, n) => (e.rotation.z = (n ? -1 : 1) * (look ? 0.25 * Math.sin(t * 8) : 0.05 * Math.sin(t * 1.5))));
    eyes.forEach((e, n) => { if (n % 2 === 0) e.scale.set(0.32, 0.32 * (look ? 1.25 : 1), 0.2); });
    gBub.position.set(gus.position.x, gus.position.y + 1.0, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.5, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.1, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    dog.userData.tail.rotation.z = Math.sin(t * (t >= T0(15) ? 9 : 2)) * 0.12;
    winM.emissiveIntensity = lerp(0, 1.0, prog(t, T0(16) + 0.4, 2));
    show(medal, t, T0(16) + 0.6, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblFriend, t, T0(16) + D(16) * 0.5, T0(17));
    show(title, t, T0(17) + 0.5, T0(18)); show(sub, t, T0(17) + 1.0, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.6)), a = lerp(2.8, 0.3, k), r = lerp(22, 6, k); return { pos: [-16 + Math.sin(a) * r, lerp(9, 2.2, k), 5 + Math.cos(a) * r], look: [-16, lerp(2, 1.2, k), 4] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 38, radius2: 30, height: 5, height2: 12, a0: 1.1, a1: -0.4, lookY: 2.5 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(24, 10, u), 3, 18], look: [0, 2.5, 0] }))
    .follow(T0(3), (t, u) => { const x = lerp(-30, 30, u); return { pos: [x, 3.2, 34], look: [x + 8, 2.0, 22] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(40, 22, k), lerp(16, 8, k), lerp(40, 26, k)], look: [0, 4, 0] }; })
    .follow(T0(5), (t, u) => { const a = 1.6 - 2.6 * u, r = lerp(26, 17, u); return { pos: [Math.sin(a) * r, lerp(2, 9, u), Math.cos(a) * r], look: [0, lerp(3, 5.5, u), 0] }; })
    .follow(T0(6), (t, u) => { const a = -0.2 - 1.9 * u, r = lerp(24, 16, u); return { pos: [-4 + Math.sin(a) * r, lerp(8, 4, u), 2 + Math.cos(a) * r], look: [-4, 4.5, 1] }; })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 19, radius2: 13, height: 3, height2: 9, a0: 0.9, a1: -1.3, lookY: 6 }, push: 0 })
    .follow(T0(8), (t, u) => ({ pos: [lerp(14, 12, u), 6, lerp(-14, -12, u)], look: [0, 5, -2] }))
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(14, 9, k), lerp(2, 8, k), lerp(-16, -10, k)], look: [2, lerp(1.5, 5, k), -5] }; })
    .follow(T0(10), (t, u) => { const a = 2.0 + 0.8 * u; return { pos: [1.5 + Math.sin(a) * 9, 7, -5 + Math.cos(a) * 9], look: [1.6, 5.6, -5] }; })
    .follow(T0(11), (t, u) => { const a = 1.6 - 1.4 * u; return { pos: [Math.sin(a) * 15, lerp(6, 9, u), 1 + Math.cos(a) * 15], look: [0, 6.4, 1] }; })
    .follow(T0(12), (t, u) => { const k = ease.out(u); return { pos: [lerp(30, 62, k), lerp(20, 3, k), lerp(30, 6, k)], look: [lerp(10, 60, k), lerp(5, 1.2, k), -2] }; })
    .follow(T0(13), (t, u) => { const a = 1.1 - 2.2 * u, r = lerp(6.5, 3.2, u); return { pos: [60 + Math.sin(a) * r, lerp(3.4, 1.8, u), -2.2 + Math.cos(a) * r], look: [60, 1.3, -3.2] }; })
    .add({ t0: T0(14), orbit: { center: [0, 0, 2], radius: 30, radius2: 24, height: 5, height2: 11, a0: 0.9, a1: -0.4, lookY: 5 }, push: 0 })
    .follow(T0(15), (t, u) => { const a = 0.9 - 1.2 * u; return { pos: [NOSE.x + Math.sin(a) * 6, NOSE.y + 1.2, NOSE.z + Math.cos(a) * 6], look: [NOSE.x, NOSE.y + 0.1, NOSE.z - 1.2] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 1], radius: 30, radius2: 18, height: 3, height2: 10, a0: 1.4, a1: -0.8, lookY: 7 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 1], radius: 26, radius2: 19, height: 5, height2: 8, a0: -0.9, a1: 0.7, lookY: 10 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [EARTOP.x, EARTOP.y, EARTOP.z], radius: 3.2, radius2: 2.6, height: 1.0, height2: 0.8, a0: 0.4, a1: 2.6, lookY: 0.4 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), at(/^sweet/i, T0(6)), at(/^2003|^two/i, T0(14)), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(3) + 1.0, T0(7) + 0.8, T0(9) + 0.6, T0(9) + 1.4, T0(10), T0(11) + 0.6, T0(13) + 0.6, T0(15) + D(15) * 0.5, T0(16) + 0.6, T0(17) + 0.5, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.2, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

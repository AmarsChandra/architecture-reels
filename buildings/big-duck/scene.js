// The Big Duck (Long Island) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  const ZR = 12;                                  // road centre (runs along x)

  // ---------------- world: Long Island duck country ----------------
  const cvTex = (w, h, draw, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rx, ry); tx.anisotropy = 4; return tx; };
  const rG = rng(99);
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#8fbf63'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7cad52'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 16); for (let n = 0; n < 260; n++) { g.fillStyle = rG() < 0.5 ? '#a6cf7a' : '#6a9a45'; g.fillRect(rG() * 128, rG() * 128, 2, 2); } }, 300, 300);
  const ground = kit.plane(scene, [3000, 3000], 0x8fbf63, [0, 0, 0]); ground.material = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
  kit.box(scene, [3000, 0.1, 7], 0x5d6168, [0, 0, ZR]);
  for (let x = -1000; x < 1000; x += 8) kit.box(scene, [3.5, 0.12, 0.25], 0xf2d24a, [x, 0, ZR]);
  const gravel = kit.plane(scene, [40, 18], 0xcfc6a8, [0, 0.03, 1]);            // gravel lot
  gravel.material = new THREE.MeshStandardMaterial({ roughness: 1, map: cvTex(64, 64, g => { g.fillStyle = '#cfc6a8'; g.fillRect(0, 0, 64, 64); for (let n = 0; n < 300; n++) { g.fillStyle = rG() < 0.5 ? '#b5ab8c' : '#e2dac0'; g.fillRect(rG() * 64, rG() * 64, 2, 2); } }, 10, 5) });
  const cars = [];
  for (let n = 0; n < 14; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 71, v: d * (16 + (n % 3) * 4), z: ZR + d * 1.7 }); }
  // fence on the far side of the road + hay bales for parallax
  for (let x = -160; x <= 160; x += 3) kit.box(scene, [0.18, 1.2, 0.18], 0x8a6a4a, [x, 0, ZR + 5]);
  kit.box(scene, [320, 0.12, 0.08], 0x8a6a4a, [0, 0.9, ZR + 5]); kit.box(scene, [320, 0.12, 0.08], 0x8a6a4a, [0, 0.5, ZR + 5]);
  { const rH = rng(44); for (let n = 0; n < 22; n++) { const x = (rH() < 0.5 ? -1 : 1) * (14 + rH() * 40), z = -26 + rH() * 22; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 14), kit.mat(0xe3c25a, { roughness: 0.9 })); b.rotation.z = Math.PI / 2; b.rotation.y = rH() * 3; b.position.set(x, 0.75, z); b.castShadow = true; scene.add(b); } }
  // duck ponds + flocks behind
  const ponds = [[-40, -40, 30, 16], [10, -48, 36, 18], [-90, -30, 26, 14]];
  ponds.forEach(([x, z, w, d]) => kit.water(scene, [w, d], [x, 0.02, z]));
  const flock = [], rF = rng(5);
  const miniDuck = (parent, s) => {
    const g = new THREE.Group(); parent.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(0xffffff)); b.scale.set(1.3, 0.8, 0.8); b.position.y = 0.35; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0xffffff)); h.position.set(0.5, 0.85, 0); g.add(h);
    const k = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), kit.mat(0xf2a232)); k.rotation.z = -Math.PI / 2; k.position.set(0.85, 0.82, 0); g.add(k);
    g.scale.setScalar(s); return g;
  };
  for (let n = 0; n < 90; n++) { const p = ponds[n % 3]; const g = miniDuck(scene, 0.9 + rF() * 0.3); flock.push({ g, x: p[0] + (rF() - 0.5) * p[2] * 0.85, z: p[1] + (rF() - 0.5) * p[3] * 0.85, ph: rF() * 6, a: rF() * 6 }); }
  for (const [x, z] of [[60, -40], [80, -42], [-140, -36]]) { kit.box(scene, [30, 3, 8], 0xf1efe8, [x, 0, z]); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.2, 2.2, 4, 1), kit.mat(0x7a6f66)); r.rotation.y = Math.PI / 4; r.scale.set(4.2, 1, 1); r.position.set(x, 4.1, z); scene.add(r); }
  const rT = rng(12);
  for (let n = 0; n < 60; n++) { const x = -200 + rT() * 400, z = rT() < 0.5 ? -70 - rT() * 60 : ZR + 12 + rT() * 60; kit.tree(scene, [x, 0, z], 1.6 + rT()); }
  const farmer = kit.person(scene, [-6, 0, 6], 1.05);
  const fBub = kit.bubble(scene, 'Buy my ducks!', [-6, 2.4, 6], 1.1); fBub.visible = false;

  // ---------------- the shed (S1-S4) ----------------
  const shed = new THREE.Group(); scene.add(shed);
  kit.box(shed, [4.5, 2.6, 3.5], 0xb7a48a, [0, 0, 0]);
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.4, 1.4, 4, 1), kit.mat(0x6e5b4b)); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.8); r.position.set(0, 3.3, 0); shed.add(r); }
  kit.box(shed, [1, 1.9, 0.1], 0x5a3b2c, [0, 0, 1.78]);
  const signG = new THREE.Group(); signG.position.set(5, 0, 6); scene.add(signG);
  kit.rod(signG, [0, 0, 0], [0, 2.2, 0], 0.08, 0x6e5b4b);
  const sign = kit.label(signG, 'DUCKS FOR SALE', [0, 2.5, 0], 0.7, { color: '#ffffff', stroke: '#7a3b2c' });
  const zoomL = [];
  for (let n = 0; n < 10; n++) { const m = kit.box(scene, [10, 0.08, 0.08], 0xffffff, [0, 0, 0], { unique: true, center: true }); m.material.transparent = true; m.material.opacity = 0.7; m.visible = false; zoomL.push(m); }

  // ---------------- the duck (shape built 3x: solid, wire mesh, wooden ribs) ----------------
  const BODY = { c: [0, 2.5, 0], r: [4.3, 2.3, 2.3] };
  const shapes = [
    { g: 'sphere', p: BODY.c, s: BODY.r },
    { g: 'cone', p: [-4.3, 3.2, 0], s: [1.2, 2.6, 1.2], rz: Math.PI * 0.62 },           // tail
    { g: 'cyl', p: [2.9, 4.1, 0], s: [0.95, 2.6, 0.95], rz: -0.32 },                    // neck
    { g: 'sphere', p: [3.4, 5.5, 0], s: [1.35, 1.15, 1.1] },                            // head
  ];
  const geoOf = sh => sh.g === 'sphere' ? new THREE.SphereGeometry(1, 40, 24) : sh.g === 'cone' ? new THREE.ConeGeometry(1, 1, 24) : new THREE.CylinderGeometry(1, 1.15, 1, 24);
  const makeDuck = (mat, sc = 1) => {
    const g = new THREE.Group(); scene.add(g);
    shapes.forEach(sh => { const m = new THREE.Mesh(geoOf(sh), mat); m.position.set(...sh.p); m.scale.set(sh.s[0] * sc, sh.s[1] * sc, sh.s[2] * sc); if (sh.rz) m.rotation.z = sh.rz; m.castShadow = true; m.receiveShadow = true; g.add(m); });
    return g;
  };
  const duckMat = kit.mat(0xffffff, { unique: true, roughness: 0.75 });
  duckMat.map = cvTex(256, 128, g => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, 256, 128); for (let y = 0; y < 128; y += 10) { g.fillStyle = (y / 6) % 2 ? 'rgba(205,199,184,0.22)' : 'rgba(255,255,255,0.2)'; g.fillRect(0, y, 256, 3); } for (let n = 0; n < 400; n++) { g.fillStyle = 'rgba(170,162,145,0.25)'; g.fillRect(rG() * 256, rG() * 128, 3, 1.5); } }, 1, 1);
  const duck = makeDuck(duckMat);
  const beakMat = kit.mat(0xf2a232, { unique: true, roughness: 0.6 });
  const beak = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 1.0), beakMat); beak.position.set(4.9, 5.25, 0); beak.rotation.z = -0.12; beak.castShadow = true; duck.add(beak);
  const door = kit.box(duck, [1.05, 1.95, 0.12], 0x5a3b2c, [2.2, 0.1, 2.05]); door.rotation.y = 0.45;
  const meshMat = new THREE.MeshBasicMaterial({ color: 0x8c949c, wireframe: true });
  const meshDuck = makeDuck(meshMat, 1.005); meshDuck.visible = false;
  // wooden ribs
  const ribs = new THREE.Group(); scene.add(ribs); ribs.visible = false;
  const woodM = kit.mat(0xb07a4a, { roughness: 0.8 });
  const ribList = [];
  for (let x = -3.9; x <= 3.9; x += 0.65) { const k = Math.sqrt(Math.max(0, 1 - (x / 4.3) ** 2)); const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 32), woodM); r.rotation.y = Math.PI / 2; r.scale.set(2.3 * k, 2.3 * k, 1); r.position.set(x, 2.5, 0); ribs.add(r); ribList.push(r); }
  for (let y = 3.3; y <= 5.4; y += 0.5) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 24), woodM); r.rotation.x = Math.PI / 2; r.position.set(2.9 + (y - 4.1) * 0.33, y, 0); ribs.add(r); ribList.push(r); }
  for (let y = 4.6; y <= 6.4; y += 0.45) { const k = Math.sqrt(Math.max(0, 1 - ((y - 5.5) / 1.15) ** 2)); const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 24), woodM); r.rotation.x = Math.PI / 2; r.scale.set(1.35 * k, 1.1 * k, 1); r.position.set(3.4, y, 0); ribs.add(r); ribList.push(r); }
  kit.rod(ribs, [-4.3, 2.5, 0], [4.3, 2.5, 0], 0.08, 0xb07a4a); kit.rod(ribs, [-4.0, 4.0, 0], [3.0, 4.6, 0], 0.08, 0xb07a4a);
  const curtain = new THREE.Group(); curtain.position.set(0, 0, -7); scene.add(curtain); curtain.visible = false;
  for (const s of [-1, 1]) { const c = kit.box(curtain, [7, 10, 0.4], 0xa3202a, [s * 5.5, 0, 0]); c.userData.s = s; }
  kit.box(curtain, [20, 1.4, 0.5], 0xd4a23a, [0, 10, 0]);
  const brothers = [kit.person(scene, [-2.5, 0, 4.5], 1), kit.person(scene, [1.5, 0, 4.8], 1)];
  const lblTheatre = kit.label(scene, 'THEATRE SET BUILDERS', [0, 9.2, 2], 1.1, { color: '#ffd84a' }); lblTheatre.visible = false;
  const coatLbl = [1, 2, 3, 4].map(n => { const l = kit.label(scene, `COAT ${n}`, [0, 9, 2], 1.3, { color: '#ffd84a' }); l.visible = false; return l; });
  const lblMesh = kit.label(scene, 'WIRE MESH', [0, 9, 2], 1.3); lblMesh.visible = false;
  // models: live duck + cooked chicken on a table
  const table = new THREE.Group(); table.position.set(-8, 0, 7); scene.add(table); table.visible = false;
  kit.box(table, [3.4, 0.12, 1.6], 0x8a6a4a, [0, 0.95, 0]); for (const [x, z] of [[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.6], [1.5, 0.6]]) kit.box(table, [0.1, 0.95, 0.1], 0x6e5040, [x, 0, z]);
  const live = miniDuck(table, 0.5); live.position.set(-0.8, 1.01, 0);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 20), kit.mat(0xffffff)); plate.position.set(0.9, 1.05, 0); table.add(plate);
  const chick = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), kit.mat(0xb8662e, { roughness: 0.5 })); chick.scale.set(1.2, 0.75, 0.9); chick.position.set(0.9, 1.33, 0); table.add(chick);
  for (const s of [-1, 1]) { const dr = kit.rod(table, [0.7, 1.3, s * 0.25], [0.45, 1.6, s * 0.45], 0.08, 0xb8662e); }
  const lblLive = kit.label(scene, 'LIVE DUCK', [-9.4, 3.75, 7.5], 0.6), lblChick = kit.label(scene, 'COOKED CHICKEN', [-6.0, 2.95, 7.5], 0.6, { color: '#ffd84a' });
  lblLive.visible = lblChick.visible = false;
  // tail-light eyes
  const eyes = [];
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 16), kit.mat(0xd8221e, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0.4, roughness: 0.3 })); e.rotation.x = Math.PI / 2; e.position.set(3.85, 5.75, s * 0.98); duck.add(e); eyes.push(e); e.visible = false; }
  const lblEyes = kit.label(scene, 'FORD TAIL LIGHTS', [3.6, 8.2, 1], 0.75, { color: '#ff8a7a' }); lblEyes.visible = false;
  // interior shop (x-ray, S13)
  const shop = new THREE.Group(); scene.add(shop); shop.visible = false;
  kit.box(shop, [7, 0.1, 3.6], 0xd8cbb0, [0, 0.35, 0]);
  kit.box(shop, [3, 1.0, 0.8], 0x9a6a44, [-0.5, 0.4, -0.6]);
  for (let n = 0; n < 6; n++) { const c = kit.box(shop, [0.6, 0.15, 0.3], 0xd9c8a8, [-1.6 + n * 0.5, 1.42, -0.6]); for (let k = 0; k < 3; k++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), kit.mat(0xffffff)); e.scale.y = 1.25; e.position.set(-1.75 + n * 0.5 + k * 0.15, 1.6, -0.6); shop.add(e); } }
  for (let n = 0; n < 3; n++) { const m = miniDuck(shop, 0.55); m.position.set(-3.2 + n * 0.6, 1.0, 0.8); kit.box(shop, [0.5, 1.0, 0.5], 0x9a6a44, [-3.2 + n * 0.6, 0.4, 0.8]); }
  kit.person(shop, [-0.5, 0.4, -1.4], 1);
  const custs = [0, 1, 2].map(() => { const p = kit.person(scene, [0, 0, 0], 0.95); p.visible = false; return p; });
  const lblEggs = kit.label(scene, 'EGGS', [-0.8, 7.6, 1], 0.8), lblDucks = kit.label(scene, 'DUCKS', [-3.0, 6.8, 1], 0.8, { color: '#ffd84a' });
  lblEggs.visible = lblDucks.visible = false;
  // finale: "DUCK" stamp + other novelty buildings
  const lblDuck = kit.label(scene, '= A "DUCK"', [0, 10, 2], 2.2, { color: '#ffd84a' }); lblDuck.visible = false;
  const novel = [];
  { const g = new THREE.Group(); g.position.set(-24, 0, -6); scene.add(g); kit.box(g, [6, 3, 5], 0xf0e2c8, [0, 0, 0]); const d = new THREE.Mesh(new THREE.TorusGeometry(2.4, 1.0, 14, 28), kit.mat(0xd9915a)); d.position.set(0, 6.5, 0); g.add(d); const ic = new THREE.Mesh(new THREE.TorusGeometry(2.4, 1.02, 14, 28, Math.PI * 2), kit.mat(0xff7fb0)); ic.scale.set(1, 1, 0.55); ic.position.set(0, 6.5, 0.45); g.add(ic); novel.push(g); }
  { const g = new THREE.Group(); g.position.set(24, 0, -6); scene.add(g); const bun = new THREE.Mesh(new THREE.CapsuleGeometry(1.4, 6, 8, 16), kit.mat(0xe0a35a)); bun.rotation.z = Math.PI / 2; bun.scale.set(1, 1, 1.2); bun.position.y = 1.5; g.add(bun); const sg = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 7.6, 8, 16), kit.mat(0xb54a32)); sg.rotation.z = Math.PI / 2; sg.position.y = 2.6; g.add(sg); novel.push(g); }
  { const g = new THREE.Group(); g.position.set(-14, 0, -22); scene.add(g); const pot = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3, 5, 20), kit.mat(0x9aa3ab, { metalness: 0.4, roughness: 0.35 })); pot.position.y = 2.5; g.add(pot); const sp = kit.rod(g, [2.4, 2, 0], [4.2, 4.2, 0], 0.4, 0x9aa3ab); const lid = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7a8289)); lid.position.y = 5; g.add(lid); novel.push(g); }
  novel.forEach(g => (g.visible = false));
  const title = kit.label(scene, 'THE BIG DUCK', [0, 10.2, 2], 2.4); title.visible = false;
  const sub = kit.label(scene, 'Long Island · 1931', [0, 8.3, 2], 1.0); sub.visible = false;
  const dimH = kit.rod(scene, [-6.2, 0, 2.6], [-6.2, 6.6, 2.6], 0.06, 0xffffff), dimL = kit.rod(scene, [-5.6, 0.15, 3.4], [5.8, 0.15, 3.4], 0.06, 0xffffff);
  dimH.visible = dimL.visible = false;
  const lbl20 = kit.label(scene, '20 ft', [-7.4, 3.3, 2.6], 0.9), lbl30 = kit.label(scene, '30 ft', [0, 0.8, 4.2], 0.9);
  lbl20.visible = lbl30.visible = false;
  const qMarks = [[-3, 3], [2, 3.4]].map(([x, y]) => { const l = kit.label(scene, '?', [x, y, 5], 1.2, { color: '#ffd84a' }); l.visible = false; return l; });

  // Gus
  const gus = kit.pigeon(scene, 0.75); gus.visible = false;
  const nope = kit.bubble(scene, 'Nope!', [0, 0, 0], 0.9); nope.visible = false;
  const menu = kit.label(scene, 'FRESH BIRDS', [2.6, 3.2, 3.0], 0.55, { color: '#ffffff', stroke: '#7a3b2c' }); menu.visible = false;
  const DOOR = new THREE.Vector3(2.2, 0, 2.2), OUT = new THREE.Vector3(5.5, 0, 6.5);
  const GH = new THREE.Vector3(3.3, 6.62, 0);
  const next = kit.bubble(scene, 'Next?', [GH.x, GH.y + 1.6, GH.z], 1.2); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    const fast = t >= T0(2) && t < T0(4) ? 2.6 : 1;
    cars.forEach(c => { const x = -300 + (((c.x0 + c.v * t * fast) % 600) + 600) % 600; c.g.position.set(x, 0, c.z); });
    flock.forEach((f, n) => { f.g.position.set(f.x + Math.sin(t * 0.3 + f.ph) * 1.5, 0.05 + Math.abs(Math.sin(t * 2 + f.ph)) * 0.05, f.z + Math.cos(t * 0.25 + f.ph) * 1.2); f.g.rotation.y = f.a + t * 0.2; });
    farmer.rotation.y = Math.sin(t * 3) * 0.3; farmer.visible = t < T0(5);
    show(fBub, t, 0.6, T0(1));

    // S1 shed + sign; S3 cars blur; S5 shed -> duck
    const shedK = t < T0(1) ? 0 : prog(t, T0(1) + 0.2, 0.6, ease.back);
    const gone = prog(t, T0(5) + 0.3, 0.5, ease.in);
    shed.visible = shedK > 0.01 && gone < 1; shed.scale.setScalar(Math.max(0.01, shedK * (1 - gone)));
    signG.visible = t >= T0(1) + 0.6 && t < T0(5) + 0.6; signG.rotation.z = t >= T0(3) && t < T0(4) ? Math.sin(t * 30) * 0.08 : 0;
    zoomL.forEach((z, n) => { z.visible = t >= T0(3) && t < T0(4); if (z.visible) z.position.set(-40 + (((n * 13 + t * 90) % 80) + 80) % 80, 0.6 + (n % 5) * 0.35, ZR - 2 + (n % 3) * 1.5); });
    const dk = t < T0(5) ? 0 : prog(t, T0(5) + 0.6, 0.8, ease.back);
    duck.visible = dk > 0.01; duck.scale.setScalar(Math.max(0.01, dk));
    kit.growRod(dimH, t >= T0(5) + 2 && t < T0(6) ? prog(t, T0(5) + 2, 0.6) : 0);
    kit.growRod(dimL, t >= T0(5) + 2.6 && t < T0(6) ? prog(t, T0(5) + 2.6, 0.6) : 0);
    show(lbl20, t, at(/^20|twenty/, T0(5)) ?? T0(5) + 2.5, T0(6));
    show(lbl30, t, at(/^30|thirty/, T0(5)) ?? T0(5) + 3.2, T0(6));
    qMarks.forEach((q, n) => show(q, t, T0(6) + 1 + n * 0.3, T0(7)));

    // S8 wooden frame, S9 mesh + four coats (solid duck rebuilt)
    const building = t >= T0(6) && t < T0(11);
    const ribK = prog(t, T0(8) + 1.2, D(8) * 0.6);
    ribs.visible = t >= T0(8) && t < T0(9) + D(9) * 0.55;
    ribList.forEach((r, n) => (r.visible = n / ribList.length < ribK));
    show(curtain, t, T0(7) + 0.1, T0(9)); curtain.children.forEach(c => { if (c.userData.s) c.position.x = c.userData.s * lerp(3.6, 9, prog(t, T0(7) + 0.4, 1.0, ease.inOut)); });
    brothers.forEach((b, n) => { b.visible = t >= T0(8) && t < T0(11); b.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    show(lblTheatre, t, at(/^stage|^theat/, T0(8)) ?? T0(8) + 1.5, T0(9));
    const meshT = at(/^mesh|^wire/, T0(9)) ?? T0(9) + 2.2, coatT = at(/^coats|^four|^cement/, T0(9)) ?? T0(9) + 3.6;
    meshDuck.visible = t >= meshT && t < T0(11) + 0.2;
    show(lblMesh, t, meshT, coatT);
    let coat = 1;
    if (building) {
      if (t < T0(9)) coat = 0;
      else coat = t < coatT ? 0 : Math.min(1, Math.floor((t - coatT) / 0.55 + 1) / 4);
      if (t >= T0(10)) coat = 1;
      if (t < T0(8)) coat = 0;
    }
    if (t >= T0(6) && t < T0(8)) coat = 1;          // the finished-duck "idea" stays visible during S6-S7
    const xr = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.2, 0.5) : 0;
    const op = building ? coat : 1 - 0.82 * xr;
    setT(duckMat, op < 0.999); duckMat.opacity = Math.max(0.0, op); duckMat.depthWrite = op > 0.5;
    setT(beakMat, op < 0.999); beakMat.opacity = Math.max(0.0, op);
    if (building && t >= T0(8) && coat === 0) duck.visible = false;
    coatLbl.forEach((l, n) => show(l, t, coatT + n * 0.55, n < 3 ? coatT + (n + 1) * 0.55 : T0(10)));
    show(table, t, T0(10) + 0.2, T0(11));
    show(lblLive, t, at(/^live/, T0(10)) ?? T0(10) + 1.6, T0(11));
    show(lblChick, t, at(/^chicken|^cooked/, T0(10)) ?? T0(10) + 2.6, T0(11));
    live.rotation.y = Math.sin(t * 4) * 0.4;

    // S12 tail-light eyes
    const eT = at(/^tail/, T0(12)) ?? T0(12) + 1.6;
    eyes.forEach(e => { e.visible = t >= eT; if (e.visible) { e.scale.setScalar(Math.max(0.01, prog(t, eT, 0.4, ease.back))); e.material.emissiveIntensity = t < T0(13) ? 0.5 + 0.5 * (Math.sin(t * 9) > 0 ? 1 : 0) : 0.5; } });
    show(lblEyes, t, eT + 0.3, T0(13));

    // S13 x-ray shop + customers
    shop.visible = xr > 0.01;
    show(lblEggs, t, at(/^eggs/, T0(13)) ?? T0(13) + 3, T0(14)); show(lblDucks, t, at(/^ducks/, T0(13)) ?? T0(13) + 2.5, T0(14));
    custs.forEach((c, n) => { c.visible = t >= T0(13) && t < T0(14); if (c.visible) { const u = ((t - T0(13)) * 0.35 + n * 0.33) % 1; c.position.copy(OUT).lerp(DOOR, u); c.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.08; } });

    // S14 Gus in and out
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; const u = t - T0(14);
      const tin = 1.6, tout = 2.6;
      if (u < tin) { gus.position.copy(OUT).lerp(DOOR, u / tin); gus.lookAt(DOOR.x * 2 - gus.position.x, 0, DOOR.z * 2 - gus.position.z); gus.rotateY(-Math.PI / 2); gus.userData.flap(t, false); gus.position.y = Math.abs(Math.sin(t * 10)) * 0.05; gus.visible = true; }
      else if (u < tout) { gus.position.copy(DOOR); gOn = false; }
      else { const k = Math.min(1, (u - tout) / 1.0); gus.position.copy(DOOR).lerp(OUT.clone().multiplyScalar(1.6), k); gus.position.y = k * 2.5; gus.lookAt(OUT.x * 3, gus.position.y, OUT.z * 3); gus.rotateY(-Math.PI / 2); gus.userData.flap(t, true); }
    } else if (t >= T0(17) - 0.2) { gOn = true; gus.position.copy(GH); gus.rotation.set(0, Math.PI * 0.25 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    show(menu, t, T0(14) + 0.2, T0(15));
    nope.position.set(gus.position.x, gus.position.y + 1.4, gus.position.z); show(nope, t, T0(14) + 2.7, T0(15));
    next.position.set(GH.x, GH.y + 1.4, GH.z); show(next, t, T0(17) + 0.3, 1e9);

    // S15 stamp + novelty buildings
    show(lblDuck, t, at(/^duck/, T0(15) + 4) ?? T0(15) + 5, T0(16));
    novel.forEach((g, n) => show(g, t, T0(15) + 1.2 + n * 0.8, T0(16) + 0.5));
    show(title, t, T0(16) + 0.6, T0(17));
    show(sub, t, T0(16) + 1.1, T0(17));
  });

  // ---------------- camera ----------------
  const hookPath = new THREE.CatmullRomCurve3([new THREE.Vector3(-95, 1.5, -40), new THREE.Vector3(-45, 1.3, -40), new THREE.Vector3(-26, 2.0, -12), new THREE.Vector3(-17, 2.3, 6.5)]);
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); const k2 = ease.out(u), p = hookPath.getPoint(k2), q = hookPath.getPoint(Math.min(1, k2 + 0.06)); const end = prog(u, 0.8, 0.2); return { pos: [p.x, p.y, p.z], look: [lerp(q.x, -6, end), lerp(q.y - 0.3, 2, end), lerp(q.z, 6, end)] }; })
    .add({ t0: T0(1), orbit: { center: [2, 0, 2], radius: 14, radius2: 9, height: 2, height2: 4.5, a0: -1.2, a1: 1.0, lookY: 2 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [22, 1.2, ZR + 6], look: [0, 1.2, ZR] }, to: { pos: [8, 1.6, ZR + 3], look: [-4, 1.2, ZR - 2] }, push: 0.1, drift: 0.5 })
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-14, 12, k), 1.6, ZR + 6], look: [lerp(-4, 8, k), 1.6, 4] }; })
    .add({ t0: T0(4), from: { pos: [14, 2, 26], look: [0, 2, 0] }, to: { pos: [5, 3, 11], look: [0, 2, 0] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 24, radius2: 15, height: 1.5, height2: 6, a0: 1.3, a1: -0.8, lookY: 3.2 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 2], radius: 22, radius2: 13, height: 1.2, height2: 6, a0: -1.7, a1: 1.0, lookY: 3 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [0, 4, 20], look: [0, 4, -6] }, to: { pos: [0, 4, 15], look: [0, 4, -6] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 14, radius2: 9, height: 5, height2: 2, a0: 1.4, a1: -0.8, lookY: 3 }, push: 0 })
    .follow(T0(9), (t, u) => { const a = -1.6 + 2.8 * u, r = lerp(13, 8, u); return { pos: [Math.sin(a) * r, 4 + 2 * u, Math.cos(a) * r], look: [0, 3.2, 0] }; })
    .add({ t0: T0(10), from: { pos: [-11, 2.6, 13], look: [-7, 1.4, 7] }, to: { pos: [-9, 2.2, 11], look: [-7.5, 1.3, 7] }, push: 0 })
    .add({ t0: T0(11), from: { pos: [24, 14, 24], look: [2, 4, 0] }, to: { pos: [6, 6.5, 5], look: [3.4, 5.4, 0] }, push: 0 })
    .follow(T0(12), (t, u) => { const a = -0.7 + 3.0 * u, r = lerp(9, 5.5, u); return { pos: [3.6 + Math.sin(a) * r, lerp(4.5, 6.6, u), Math.cos(a) * r], look: [3.6, 5.6, 0] }; })
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 13, radius2: 7, height: 6, height2: 3, a0: 1.7, a1: -1.2, lookY: 1.6 }, push: 0 })
    .follow(T0(14), (t, u) => { const b = lerp(1.5, 0.1, ease.inOut(u)), r = lerp(8.5, 5.5, u); return { pos: [DOOR.x + Math.sin(b) * r, lerp(1.2, 2.4, u), DOOR.z + Math.cos(b) * r], look: [DOOR.x + 0.8, 1.2, DOOR.z + 1.2] }; })
    .add({ t0: T0(15), orbit: { center: [0, 0, -6], radius: 44, radius2: 30, height: 12, height2: 7, a0: -0.9, a1: 0.8, lookY: 3 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 24, radius2: 19, height: 2, height2: 5, a0: -0.7, a1: 0.5, lookY: 5.2 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(17), orbit: { center: [GH.x, GH.y, GH.z], radius: 3.2, radius2: 2.4, height: 1.2, height2: 0.9, a0: 0.3, a1: 2.6, lookY: 0.6 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(7), T0(11), at(/^20|twenty/, T0(5)), at(/^tail/, T0(12)), T0(14) + 2.7, T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 0.2, T0(5) + 0.6, T0(6) + 1, T0(10) + 0.2, T0(14) + 2.7, T0(15) + 1.2, T0(15) + 2.0, T0(15) + 2.8, T0(16) + 0.6, T0(17) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 0.6, type: 'thud' }, { t: T0(7) + 0.2, type: 'ding' }, { t: (at(/^tail/, T0(12)) ?? T0(12) + 1.6), type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

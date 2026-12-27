// Ponte Vecchio, Florence — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1345; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- river + banks ----------------
  const water = kit.water(scene, [3000, 46], [0, -0.6, 0]);
  const wMat = water.material = new THREE.MeshStandardMaterial({ color: 0x5f8a7a, roughness: 0.35, metalness: 0.1 });
  kit.box(scene, [3000, 1, 3000], 0x4a5a40, [0, -3, 0]);                             // riverbed
  for (const sgn of [-1, 1]) { kit.box(scene, [3000, 6.5, 400], 0xb8a888, [0, -0.5, sgn * (23 + 200)]); kit.box(scene, [3000, 0.6, 1.2], 0x9a8a6a, [0, 6, sgn * 23.4]); kit.plane(scene, [3000, 8], 0x8a8478, [0, 6.02, sgn * 28]); }
  const BANKY = 6;
  const blocks = []; const COLS = [0xe0b878, 0xd8a868, 0xe8c890, 0xc89060, 0xf0d8a8, 0xd89870];
  const roofM = kit.mat(0xb05a3a);
  const mkBlock = (x, z, w, d, h, c) => { const g = new THREE.Group(); g.position.set(x, BANKY, z); scene.add(g); kit.box(g, [w, h, d], c, [0, 0, 0]); const r = kit.box(g, [w + 0.6, 0.6, d + 0.6], 0, [0, h, 0], { material: roofM }); const fs = Math.sign(-z); for (let k = 0; k < Math.floor(w / 2.4); k++) for (let j = 0; j < Math.floor(h / 3); j++) kit.box(g, [0.9, 1.4, 0.1], 0x3a2a22, [-w / 2 + 1.2 + k * 2.4, 1 + j * 3, fs * (d / 2 + 0.05)]); blocks.push(g); return g; };
  for (const sgn of [-1, 1]) for (let n = 0; n < 26; n++) { const x = -150 + n * 12 + rnd() * 2; if (Math.abs(x) < 9) continue; mkBlock(x, sgn * (36 + rnd() * 3), 10 + rnd() * 2, 10, 9 + rnd() * 8, COLS[n % 6]); for (let r = 1; r < 4; r++) mkBlock(x + rnd() * 3, sgn * (36 + r * 14), 11, 11, 10 + rnd() * 10, COLS[(n + r) % 6]); }
  // end buildings at the bridge heads (blasted in 1944)
  const endB = []; for (const sgn of [-1, 1]) for (const x of [-6, 6]) { const g = mkBlock(x, sgn * 30, 10, 8, 12, COLS[(x > 0 ? 1 : 3)]); endB.push(g); }
  // distant dome + tower (generic Florentine skyline)
  { const g = new THREE.Group(); g.position.set(-40, BANKY, -110); scene.add(g); kit.box(g, [26, 14, 40], 0xf0e8d8, [0, 0, 0]); const dr = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 6, 8), kit.mat(0xf0e8d8)); dr.position.y = 17; g.add(dr); const dm = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xb8603a)); dm.scale.y = 1.3; dm.position.y = 20; g.add(dm); kit.box(g, [2, 3, 2], 0xf0e8d8, [0, 31.5, 0]); kit.box(g, [6, 40, 6], 0xf0e0c8, [24, 0, 10]); }
  { const g = new THREE.Group(); g.position.set(30, BANKY, -90); scene.add(g); kit.box(g, [7, 46, 7], 0xc8a878, [0, 0, 0]); kit.box(g, [9, 3, 9], 0xb89868, [0, 46, 0]); }
  for (let n = 0; n < 8; n++) { const h = new THREE.Mesh(new THREE.SphereGeometry(80, 16, 10), kit.mat(0x6a8a55)); h.scale.y = 0.4; h.position.set(-350 + n * 100, -8, (n % 2 ? 1 : -1) * 360); scene.add(h); }
  const cypress = []; for (let n = 0; n < 30; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.2, 7, 7), kit.mat(0x2f5a32)); c.position.set(-200 + rnd() * 400, BANKY + 3.5, (n % 2 ? 1 : -1) * (100 + rnd() * 80)); scene.add(c); cypress.push(c); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 14; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(6 + k * 2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 6 - 6, Math.sin(k) * 2, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-200 + n * 30, 60 + (n % 3) * 8, -150 + (n % 4) * 80); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 14; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.8, 0.06, 0.25], 0x333333, [xs * 0.4, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 30 + (n % 4) * 8, h: 24 + (n % 5) * 3, s: 0.22 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  const boats = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(5, 0.7, 1.4), kit.mat(0x7a4a2a)); g.add(hull); const p = kit.person(g, [0, 0.3, 0], 0.8); const oar = kit.box(g, [0.1, 0.1, 3.4], 0xc8a060, [0.4, 0.6, 0], { center: true }); g.userData = { n, oar }; scene.add(g); boats.push(g); }
  const ripples = []; for (let n = 0; n < 14; n++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); r.rotation.x = -Math.PI / 2; r.userData = { x: -60 + rnd() * 120, z: -18 + rnd() * 36, ph: rnd() }; if (Math.abs(r.userData.x) < 8) r.userData.x += 16; scene.add(r); ripples.push(r); }
  // other bridges (blown in 1944)
  const others = []; for (const x of [-70, 75, -140]) { const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g); kit.box(g, [8, 1.4, 48], 0xc8b898, [0, 5, 0]); for (const z of [-8, 8]) kit.box(g, [6, 5.5, 3], 0xb8a888, [0, -0.5, z]); for (const s of [-1, 1]) kit.box(g, [0.4, 1, 48], 0xb8a888, [s * 3.8, 6.4, 0]); g.userData.x = x; others.push(g); }
  const debris = []; for (let n = 0; n < 36; n++) { const m = kit.box(scene, [1.2 + rnd(), 0.8 + rnd(), 1.2 + rnd()], 0xc8b898, [0, 0, 0], { center: true }); m.visible = false; m.userData = { b: n % 3, v: V3((rnd() - 0.5) * 14, 10 + rnd() * 10, (rnd() - 0.5) * 30), r: rnd() * 6 }; debris.push(m); }
  const booms = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9 })); m.visible = false; m.userData.n = n; scene.add(m); booms.push(m); }
  const smoke = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0x6a6a6a, transparent: true, opacity: 0.6 })); m.visible = false; m.userData = { n, x: (n % 2 ? 1 : -1) * 6 * (n % 4 < 2 ? 1 : -1), z: (n % 3 === 0 ? 1 : -1) * 30, ph: rnd() }; scene.add(m); smoke.push(m); }
  const rubble = []; for (const sgn of [-1, 1]) for (let n = 0; n < 14; n++) { const m = kit.box(scene, [1.5 + rnd() * 2, 1 + rnd() * 1.5, 1.5 + rnd() * 2], [0xc8a878, 0xd8b888, 0x9a8a6a][n % 3], [-6 + rnd() * 12, BANKY, sgn * (24.5 + rnd() * 3)]); m.rotation.set(rnd(), rnd(), rnd()); m.visible = false; rubble.push(m); }

  // old wooden bridge (S0, swept away)
  const oldB = new THREE.Group(); scene.add(oldB);
  const planks = []; for (let n = 0; n < 16; n++) { const p = kit.box(oldB, [8, 0.4, 2.8], 0x8a6a42, [0, 5.4, -21 + n * 2.8], { center: true }); p.userData = { v: V3((rnd() - 0.2) * 20 + 14, 3 + rnd() * 4, (rnd() - 0.5) * 6), r: V3(rnd() * 4, rnd() * 4, rnd() * 4), home: p.position.clone() }; planks.push(p); }
  for (const z of [-12, 0, 12]) for (const x of [-3, 3]) { const p = kit.box(oldB, [0.6, 6.5, 0.6], 0x6a4a2a, [x, -1, z]); planks.push(Object.assign(p, {})); p.userData = { v: V3(16 + rnd() * 8, 2 + rnd() * 3, (rnd() - 0.5) * 6), r: V3(rnd() * 3, 0, rnd() * 3), home: p.position.clone() }; }
  const wave = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 46), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, transparent: true, opacity: 0.85 })); wave.visible = false; scene.add(wave);

  // ---------------- the bridge ----------------
  const br = new THREE.Group(); scene.add(br);
  const STONE = 0xc8a070;
  { const sh = new THREE.Shape(); sh.moveTo(-24, -1.5); sh.lineTo(24, -1.5); sh.lineTo(24, 7.6); sh.lineTo(-24, 7.6); sh.lineTo(-24, -1.5);
    const arch = (z0, z1, top, rise) => { const h = new THREE.Path(); const span = z1 - z0, R = (span * span / 4 + rise * rise) / (2 * rise), cz = (z0 + z1) / 2, cy = top - R; const a0 = Math.asin(span / 2 / R); h.moveTo(z0, -1.5); h.lineTo(z0, top - rise); h.absarc(cz, cy, R, Math.PI / 2 + a0, Math.PI / 2 - a0, true); h.lineTo(z1, -1.5); h.lineTo(z0, -1.5); return h; };
    sh.holes.push(arch(-20, -9, 4.8, 3.2), arch(-6, 6, 5.4, 3.6), arch(9, 20, 4.8, 3.2));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 12, bevelEnabled: false }); geo.translate(0, 0, -6); geo.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(geo, kit.mat(STONE)); m.castShadow = true; m.receiveShadow = true; br.add(m);
    for (const z of [-7.5, 7.5]) for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 6, 3), kit.mat(0xb89060)); c.position.set(s * 6.6, 1.5, z); c.rotation.y = s > 0 ? 0 : Math.PI; br.add(c); }
    kit.box(br, [4, 0.1, 48], 0x9a8a72, [0, 7.6, 0]); }
  const DECK = 7.6;
  // shops
  const shops = [], fronts = [], meat = [], signs = [];
  const SH_C = [0xe0a050, 0xd88a48, 0xe8b868, 0xc87a40, 0xf0c070, 0xd89858];
  for (const sx of [-1, 1]) for (let n = 0; n < 12; n++) { const z = -19 + n * 3.2 + (n >= 6 ? 3.6 : 0) - (n >= 6 ? 0.4 : 0); if (z > 21) continue; const g = new THREE.Group(); g.position.set(sx * 4.1, DECK, z); br.add(g); const h = 4 + (n % 3) * 0.9; kit.box(g, [4.2, h, 3.1], SH_C[(n + (sx > 0 ? 2 : 0)) % 6], [0, 0, 0]); const back = kit.box(g, [2.4, h - 1.6, 3.0], SH_C[(n + 3) % 6], [sx * 3.1, 1.2, 0]); for (const zz of [-1.2, 1.2]) { const s = kit.rod(g, [sx * 2.1, -1.6, zz], [sx * 4.1, 1.2, zz], 0.12, 0x5a3a22); }
    kit.box(g, [4.6, 0.3, 3.4], 0, [0, h, 0], { material: roofM }); kit.box(g, [2.8, 0.3, 3.3], 0, [sx * 3.1, h - 0.4, 0], { material: roofM });
    const f = kit.box(g, [0.12, 2.0, 2.4], 0x5a3a22, [-sx * 2.13, 0.3, 0], { unique: true }); fronts.push(f); const shut = kit.box(g, [0.15, 0.8, 2.6], 0x7a4a22, [-sx * 2.15, 2.4, 0]);
    const mt = new THREE.Group(); mt.position.set(-sx * 2.5, 1.6, 0); g.add(mt); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), kit.mat(0xb83a3a)); m.scale.y = 1.6; m.position.set(0, 0, -0.8 + k * 0.8); mt.add(m); } mt.visible = false; meat.push(mt);
    shops.push(g); g.userData = { n, sx, z }; }
  // central open piazza railings
  for (const sx of [-1, 1]) kit.box(br, [0.5, 1.0, 5.6], STONE, [sx * 5.5, DECK, 0]);
  // corridor (upstream side, on top of the x<0 shops)
  const CX = -4.6, CY = DECK + 5.6;
  const corr = new THREE.Group(); scene.add(corr);
  const cmat = kit.mat(0xe8c890);
  const seg = (x0, z0, x1, z1) => { const g = new THREE.Group(); const len = Math.hypot(x1 - x0, z1 - z0); kit.box(g, [3.2, 3.2, len], 0, [0, 0, 0], { material: cmat }); kit.box(g, [3.6, 0.35, len + 0.2], 0, [0, 3.2, 0], { material: roofM }); for (let k = 0; k < Math.floor(len / 2.4); k++) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12), new THREE.MeshBasicMaterial({ color: 0x3a2a22 })); w.position.set(s * 1.62, 2.0, -len / 2 + 1.2 + k * 2.4); w.rotation.y = s * Math.PI / 2; g.add(w); } g.position.set((x0 + x1) / 2, CY, (z0 + z1) / 2); g.rotation.y = Math.atan2(x1 - x0, z1 - z0); corr.add(g); return g; };
  const cMain = seg(CX, -60, CX, 21); const cBend = [seg(CX, 21, -11.5, 21), seg(-11.5, 21, -11.5, 29.5), seg(-11.5, 29.5, CX, 29.5), seg(CX, 29.5, CX, 60)];
  for (const z of [-28, -40, -52, 34, 46, 58]) kit.box(corr, [2.2, CY - BANKY, 2.2], 0xd8b880, [CX, BANKY, z]);
  const TW = V3(CX - 1.3, BANKY, 25.3); const tower = new THREE.Group(); tower.position.copy(TW); scene.add(tower); kit.box(tower, [5.6, 15, 5.6], 0xb89a70, [0, 0, 0]); for (let k = 0; k < 6; k++) kit.box(tower, [1, 1, 1], 0xb89a70, [-2.3 + (k % 3) * 2.3, 15, k < 3 ? -2.3 : 2.3]); for (const y of [4, 8, 12]) kit.box(tower, [0.8, 1.6, 0.1], 0x2a2018, [0, y, -2.85]);
  const duke = kit.person(scene, [CX, CY, -8], 0.9); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.25, 6), kit.mat(0xe8c040)); crown.position.y = 1.85; duke.add(crown); duke.visible = false;
  const stink = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8ac24a, transparent: true, opacity: 0.55 })); m.visible = false; m.userData = { n, z: -16 + (n % 8) * 4.4, ph: rnd() }; scene.add(m); stink.push(m); }
  const sparks = []; for (let n = 0; n < 24; n++) { const s = L('✦', [0, 0, 0], 0.8, { color: '#ffe680' }); s.userData = { n, z: -18 + n * 1.6, sx: n % 2 ? 1 : -1 }; sparks.push(s); }
  const walkers = []; for (let n = 0; n < 18; n++) { const p = kit.person(scene, [0, 0, 0], 0.9); p.userData = { n, x: -1.4 + rnd() * 2.8, ph: rnd(), d: n % 2 ? 1 : -1 }; walkers.push(p); }
  const squeeze = []; for (let n = 0; n < 20; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.visible = false; p.userData = { n, x: -10 + (n % 10) * 2.2, z: -24.4 - Math.floor(n / 10) * 1.4 }; squeeze.push(p); }
  const lamp = V3(17, BANKY, -24.2); kit.rod(scene, [lamp.x, lamp.y, lamp.z], [lamp.x, lamp.y + 4, lamp.z], 0.12, 0x222222); kit.box(scene, [0.8, 0.6, 0.8], 0x222222, [lamp.x, lamp.y + 4, lamp.z]);
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 })); lampGlow.position.set(lamp.x, lamp.y + 3.9, lamp.z); scene.add(lampGlow);
  const GL = V3(lamp.x, lamp.y + 4.6, lamp.z);
  const GEND = V3(CX, CY + 3.4, 6);

  // ---------------- labels / Gus ----------------
  const lbl = {
    y1333: L('1333', [GL.x, GL.y + 3.4, GL.z], 1.6), flo: L('FLORENCE', [GL.x, GL.y + 2.3, GL.z], 0.8, { color: '#ffd23a' }),
    stone: L('STONE ARCHES', [0, 0, 0], 3.0), room: L('NO ROOM!', [0, 0, 0], 3.0, { color: '#ff7a5a' }), shops: L('SHOPS ON A BRIDGE', [0, 0, 0], 2.8, { color: '#ffd23a' }),
    y1345: L('1345', [0, 0, 0], 3.2), butch: L('BUTCHERS', [0, 0, 0], 2.6, { color: '#ff7a5a' }), y1565: L('1565', [0, 0, 0], 3.2), priv: L('PRIVATE CORRIDOR', [0, 0, 0], 2.4, { color: '#ffd23a' }),
    stinkL: L('STINK!', [0, 0, 0], 3.0, { color: '#9fe05a' }), y1593: L('1593', [0, 0, 0], 3.2), gold: L('GOLD ONLY', [0, 0, 0], 2.6, { color: '#ffd23a' }),
    towerL: L('THE TOWER STAYS', [0, 0, 0], 2.8, { color: '#ffffff' }), y1944: L('1944', [0, 0, 0], 3.2), blasts: L('BRIDGES DESTROYED', [0, 0, 0], 2.2, { color: '#ff7a5a' }), ends: L('ENDS BLOCKED', [0, 0, 0], 3.0, { color: '#ff7a5a' }),
    y1966: L('1966 FLOOD', [0, 0, 0], 3.0, { color: '#9fd8ff' }), holds: L('STILL STANDING', [0, 0, 0], 2.4, { color: '#7fff9a' }),
  };
  const gus = kit.pigeon(scene, 0.7);
  const nextB = B('Next?', [0, 0, 0], 1.3), yuck = B('Yuck!', [0, 0, 0], 1.8);
  const title = L('PONTE VECCHIO', [0, 0, 0], 3.0), sub = L('Florence, Italy · 1345', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tShop = T0(4) + 0.3, tCorr = T0(6) + 0.8, tGold = T0(9) + 0.6, tBend = T0(10) + 0.6, tBoom = T0(11) + 0.5, tBlast = T0(12) + 0.4, tFlood = T0(13) + 0.3;
  const cWood = new THREE.Color(0x5a3a22), cGold = new THREE.Color(0xffc838), cWater = new THREE.Color(0x5f8a7a), cMud = new THREE.Color(0x8a7450);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 220) % 440) - 220; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r * 0.7); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 10 + n) * 0.6; }); });
    boats.forEach(b => { const { n, oar } = b.userData, d = n % 2 ? 1 : -1; b.visible = t > T0(1); b.position.set(((t * 3 * d + n * 47 + 300) % 200) - 100, -0.4 + water.position.y + 0.6, -14 + n * 8); if (Math.abs(b.position.x) < 8) b.position.y -= 0; b.rotation.y = d > 0 ? 0 : Math.PI; oar.rotation.y = Math.sin(t * 3 + n) * 0.4; });
    ripples.forEach(r => { const k = (t * 0.35 + r.userData.ph) % 1; r.position.set(r.userData.x, water.position.y + 0.05, r.userData.z); r.scale.setScalar(0.5 + k * 3); r.material.opacity = 0.45 * (1 - k); });
    // water level (floods)
    let wy = -0.6, mud = 0;
    if (t < T0(1) + 0.5) { const k = prog(t, 1.2, 1.5, ease.inOut); wy = lerp(-0.6, 3.2, k) * (1 - prog(t, T0(1) - 0.2, 0.7)) + -0.6 * prog(t, T0(1) - 0.2, 0.7); mud = k * (1 - prog(t, T0(1) - 0.2, 0.7)); }
    if (t >= tFlood && t < T0(14) + 0.5) { const k = prog(t, tFlood, 1.4, ease.inOut) * (1 - prog(t, T0(14) - 0.3, 0.8)); wy = lerp(-0.6, 3.8, k); mud = k; }
    water.position.y = wy; wMat.color.copy(cWater).lerp(cMud, mud);
    wave.visible = t > 1.0 && t < 3.2; if (wave.visible) { const k = prog(t, 1.0, 2.2); wave.position.set(lerp(-60, 30, k), wy + 1.5, 0); }
    // old bridge swept away
    oldB.visible = t < T0(1) + 0.3; planks.forEach(p => { const { v, r, home } = p.userData; const tt = Math.max(0, t - 2.0); p.position.set(home.x + v.x * tt, home.y + v.y * tt - 6 * tt * tt, home.z + v.z * tt); p.rotation.set(r.x * tt, r.y * tt, r.z * tt); });
    show(lbl.y1333, t, 0.5, T0(1)); show(lbl.flo, t, 1.1, T0(1));
    // stone bridge rises
    br.visible = t >= T0(1) + 0.2; if (br.visible) br.scale.set(1, Math.max(0.01, prog(t, T0(1) + 0.2, 0.8, ease.back)), 1);
    show(lbl.stone, t, T0(1) + 1.0, T0(2));
    squeeze.forEach(p => { const { n, x, z } = p.userData; p.visible = t >= T0(3) && t < tShop + 0.4; if (!p.visible) return; pop(p, t, T0(3) + n * 0.03); const sq = Math.sin(t * 6 + n) * 0.25; p.position.set(x + sq, BANKY, z); p.scale.x = (1 + Math.sin(t * 8 + n) * 0.08) * (p.userData.baseScale ? p.userData.baseScale.x : 1); });
    show(lbl.room, t, T0(3) + 0.6, T0(4));
    shops.forEach((g, i) => { const a = tShop + i * 0.06; g.visible = t >= a; if (g.visible) pop(g, t, a, 0.4); });
    show(lbl.shops, t, tShop + 0.8, T0(5));
    meat.forEach((m, i) => { m.visible = t >= T0(5) + 0.4 + i * 0.03 && t < tGold; if (m.visible) m.rotation.x = Math.sin(t * 2 + i) * 0.15; });
    show(lbl.y1345, t, T0(5) + 0.2, T0(6)); show(lbl.butch, t, T0(5) + 1.0, T0(6));
    // corridor slides in
    const ck = prog(t, tCorr, 1.6, ease.out); corr.visible = t >= tCorr; cMain.position.z = lerp(-140, 20.5 - 40.5, ck) + 0; cMain.scale.y = 1;
    cBend.forEach((g, j) => { g.visible = j === 3 ? t >= tCorr + 1.0 : t >= tBend + j * 0.25; if (g.visible) pop(g, t, j === 3 ? tCorr + 1.0 : tBend + j * 0.25); });
    show(lbl.y1565, t, T0(6) + 0.3, T0(7)); show(lbl.priv, t, tCorr + 0.8, T0(7));
    duke.visible = t >= T0(8) && t < T0(10); if (duke.visible) { duke.position.set(CX, CY + 3.4, -8 + Math.sin(t * 0.8) * 3); duke.rotation.y = Math.cos(t * 0.8) > 0 ? 0 : Math.PI; }
    stink.forEach(m => { const { n, z, ph } = m.userData; m.visible = t >= T0(8) && t < tGold + 0.3; if (!m.visible) return; const k = ((t - T0(8)) * 0.5 + ph) % 1; m.position.set(-3.2 + Math.sin(t * 2 + n) * 0.6, DECK + 1.5 + k * 9, z + Math.sin(t + n) * 0.4); m.scale.setScalar(0.6 + k * 1.2); m.material.opacity = 0.6 * (1 - k); });
    show(lbl.stinkL, t, T0(8) + 0.6, T0(9)); yuck.position.set(CX + 0.5, CY + 6.4, -8); show(yuck, t, T0(8) + 1.4, T0(9));
    fronts.forEach((f, i) => { const k = prog(t, tGold + i * 0.04, 0.5); f.material.color.copy(cWood).lerp(cGold, k); f.material.emissive = f.material.emissive || new THREE.Color(); f.material.emissive.setRGB(0.5 * k * (0.6 + 0.4 * prog(t, T0(14), 1.5)), 0.32 * k * (0.6 + 0.4 * prog(t, T0(14), 1.5)), 0.02 * k); });
    sparks.forEach(s => { const { n, z, sx } = s.userData; s.visible = (t >= tGold && t < T0(10)) || (t >= T0(14) + 0.3 && t < T0(15)); if (!s.visible) return; s.position.set(sx * 2.6, DECK + 1.2 + Math.sin(t * 3 + n) * 0.8, z); s.scale.setScalar(0.8 * (0.4 + 0.6 * Math.abs(Math.sin(t * 4 + n)))); });
    show(lbl.y1593, t, T0(9) + 0.2, T0(10)); show(lbl.gold, t, tGold + 0.4, T0(10)); show(lbl.towerL, t, tBend + 1.0, T0(11));
    walkers.forEach(p => { const { n, x, ph, d } = p.userData; p.visible = t >= tShop + 1 && !(t >= tBoom - 0.2 && t < T0(13)); if (!p.visible) return; const u = (ph + t * 0.025 * d + 10) % 1; p.position.set(x, DECK, lerp(-30, 30, u)); p.position.y = Math.abs(p.position.z) > 23 ? BANKY : DECK; p.rotation.y = d > 0 ? 0 : Math.PI; });
    // 1944
    others.forEach((g, b) => { const k = prog(t, tBoom + b * 0.5, 0.25); g.visible = !(t >= tBoom + b * 0.5 + 0.1); });
    debris.forEach(m => { const { b, v, r } = m.userData; const t0 = tBoom + b * 0.5; m.visible = t >= t0 && t < T0(13); if (!m.visible) return; const tt = Math.min(t - t0, 2.2); m.position.set(others[b].userData.x + v.x * tt * 0.4, 5 + v.y * tt - 9 * tt * tt, v.z * tt * 0.5); if (m.position.y < -0.5) m.position.y = -0.5; m.rotation.set(r * tt, r * tt * 0.7, 0); });
    booms.forEach(m => { const n = m.userData.n, b = n % 3, isEnd = n >= 3; const t0 = isEnd ? tBlast + (n - 3) * 0.15 : tBoom + b * 0.5; const k = (t - t0) / 0.9; m.visible = k >= 0 && k < 1; if (!m.visible) return; if (isEnd) { const e = endB[(n - 3) % 4]; m.position.set(e.position.x, BANKY + 4, e.position.z); } else m.position.set(others[b].userData.x, 6, 0); m.scale.setScalar(2 + k * 10); m.material.opacity = 0.9 * (1 - k); m.material.color.setHSL(0.08 - k * 0.06, 1, 0.6 - k * 0.3); });
    smoke.forEach(m => { const { n, x, z, ph } = m.userData; m.visible = t >= tBlast && t < T0(13) + 0.6; if (!m.visible) return; const k = ((t - tBlast) * 0.3 + ph) % 1; m.position.set(x + Math.sin(n) * 3, BANKY + 2 + k * 14, z + Math.cos(n) * 2); m.scale.setScalar(1 + k * 2.5); m.material.opacity = 0.6 * (1 - k); });
    endB.forEach(g => { g.visible = !(t >= tBlast + 0.2 && t < T0(14)); });
    rubble.forEach((m, i) => { m.visible = t >= tBlast + 0.2 && t < T0(14); if (m.visible) pop(m, t, tBlast + 0.2 + (i % 7) * 0.05, 0.3); });
    show(lbl.y1944, t, T0(11) + 0.2, T0(12)); show(lbl.blasts, t, tBoom + 0.6, T0(12)); show(lbl.ends, t, tBlast + 0.8, T0(13));
    show(lbl.y1966, t, tFlood + 0.2, T0(14)); show(lbl.holds, t, tFlood + 1.8, T0(14));
    setGolden(prog(t, T0(14) - 0.2, 1.6)); lampGlow.material.color.setRGB(1, 0.88, 0.6);
    // Gus
    gus.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GL); gus.rotation.set(0, -2.6 + Math.sin(t * 1.5) * 0.4, 0); gus.userData.flap(t, t > 1.8 && t < 2.6); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(GEND).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(5, 0, k))); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(-0.3, 2.0, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GL.x, GL.y + 0.3, GL.z], radius: 3.2, radius2: 11, height: 0.8, height2: 8, a0: 3.7, a1: 2.3, lookY: -1 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 4, 0], radius: 40, radius2: 30, height: 4, height2: 9, a0: 1.9, a1: 0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 4, 0], radius: 22, radius2: 18, height: 1, height2: 2, a0: 1.3, a1: 1.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, BANKY + 2, -25], radius: 18, radius2: 12, height: 5, height2: 3, a0: 0.6, a1: 1.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, DECK + 2, 0], radius: 36, radius2: 26, height: 10, height2: 6, a0: 0.5, a1: 2.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, DECK + 2, -4], radius: 13, radius2: 8, height: 2.2, height2: 2.6, a0: 3.12, a1: 3.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [-3, DECK + 4, 0], radius: 40, radius2: 30, height: 12, height2: 8, a0: -1.1, a1: -2.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 10, -10], radius: 100, radius2: 80, height: 40, height2: 28, a0: 1.2, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [-3, DECK + 5, -8], radius: 16, radius2: 12, height: 3, height2: 6, a0: -0.8, a1: -2.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, DECK + 1.5, -2], radius: 16, radius2: 9, height: 2.6, height2: 2.0, a0: 3.1, a1: 3.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [-8, CY, 25], radius: 22, radius2: 15, height: 12, height2: 8, a0: 2.3, a1: 3.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [5, 8, 0], radius: 110, radius2: 90, height: 34, height2: 26, a0: 1.3, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, DECK + 2, 0], radius: 46, radius2: 36, height: 18, height2: 14, a0: 1.0, a1: 2.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 3, 0], radius: 34, radius2: 26, height: 7, height2: 10, a0: 2.1, a1: 1.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 6, 0], radius: 46, radius2: 34, height: 4, height2: 14, a0: 0.6, a1: 2.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 8, 0], radius: 58, radius2: 52, height: 8, height2: 12, a0: 1.9, a1: 1.4, lookY: 6 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [GEND.x, GEND.y + 0.4, GEND.z], radius: 5.5, radius2: 4, height: 1.2, height2: 0.8, a0: -0.4, a1: -2.6, lookY: 0.3 }, push: 0 });
  const PIN = [[lbl.stone, 12.5], [lbl.room, 12.5], [lbl.shops, 12.5], [lbl.y1345, 12.5], [lbl.butch, 9.2], [lbl.y1565, 12.5], [lbl.priv, 9.2], [lbl.stinkL, 12.5], [lbl.y1593, 12.5], [lbl.gold, 9.2], [lbl.towerL, 12.5], [lbl.y1944, 12.5], [lbl.blasts, 9.2], [lbl.ends, 12.5], [lbl.y1966, 12.5], [lbl.holds, 9.2]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 0.6, tShop + 0.8, T0(5) + 1.0, tCorr + 0.8, T0(8) + 0.6, tGold + 0.4, tBend + 1.0, tBoom, tBlast, tFlood + 1.8].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.1, T0(1) + 0.2, T0(1) + 1.0, T0(3) + 0.6, tShop + 0.8, T0(5) + 0.2, T0(5) + 1.0, T0(6) + 0.3, tCorr + 0.8, T0(8) + 0.6, T0(8) + 1.4, T0(9) + 0.2, tGold + 0.4, tBend + 1.0, T0(11) + 0.2, tBlast + 0.8, tFlood + 0.2, tFlood + 1.8, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  [tBoom, tBoom + 0.5, tBoom + 1.0, tBlast, 2.0].forEach(t => sfx.push({ t, type: 'thud' })); sfx.push({ t: tGold, type: 'ding' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

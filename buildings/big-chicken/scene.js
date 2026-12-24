// The Big Chicken, Marietta, Georgia — Hubert Puckett for Tubby Davis, 1963 — scene + shot list.
// Scale: 1 unit = 1 ft. Cobb Parkway runs along X (z = 60); Roswell Road along Z (x = 70). The chicken faces +Z.
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const N = S.length;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const r0 = rng(41);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp01 = x => Math.max(0, Math.min(1, x));

  const iHwy = 0, iSign = 1, iProb = 2, iForest = 3, iTrick = 4, iChick = 5, iBuild = 6, iFun = 7, iEyes = 8, iScary = 9,
    iDir = 10, iLeft = 11, iStorm = 12, iDmg = 13, iPilot = 14, iRebuilt = 15, iFin = 16, iToday = 17, iGus = 18, iOut = N - 1;

  // ---------------- ground, roads, town ----------------
  kit.plane(scene, [2400, 2400], 0x8aa86a, [0, 0, 0]);
  kit.box(scene, [2400, 0.3, 36], 0x4a4d52, [0, 0, 60]);
  kit.box(scene, [30, 0.32, 2400], 0x4a4d52, [70, 0, 0]);
  for (let k = 0; k < 80; k++) { kit.box(scene, [8, 0.05, 0.6], 0xf2d24a, [-1200 + k * 30, 0.35, 60]); kit.box(scene, [0.6, 0.05, 8], 0xf2f2f2, [70, 0.36, -1200 + k * 30]); }
  kit.box(scene, [120, 0.4, 70], 0x9a9c9e, [0, 0, 0]);
  for (let k = 0; k < 10; k++) kit.box(scene, [0.5, 0.05, 16], 0xf2f2f2, [-45 + k * 10, 0.45, -22]);
  kit.city(scene, [-700, -500, -110, -60], { seed: 4, minH: 12, maxH: 40, cell: 50, fill: 0.5 });
  kit.city(scene, [180, -500, 700, -60], { seed: 9, minH: 12, maxH: 40, cell: 50, fill: 0.5 });
  kit.city(scene, [-700, 120, 700, 600], { seed: 15, minH: 12, maxH: 36, cell: 50, fill: 0.45 });
  for (let k = 0; k < 40; k++) { const x = -400 + r0() * 800, z = -400 + r0() * 330; if (Math.abs(x) < 110 && z > -120) continue; kit.tree(scene, [x, 0, z], 4 + r0() * 3); }
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0x222222, 0xf2b632, 0x6ac0a0].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, Math.PI / 2); g.scale.setScalar(3.2); g.userData.k = k; return g; });

  // ---------------- the restaurant ----------------
  const rest = new THREE.Group(); scene.add(rest);
  kit.box(rest, [64, 14, 40], 0xf4f0e8, [0, 0, -6]);
  kit.box(rest, [66, 3, 42], 0xc8202a, [0, 14, -6]);
  for (let k = 0; k < 6; k++) kit.box(rest, [7, 7, 0.4], 0x3a5a70, [-25 + k * 10, 3, 14.1]);
  kit.box(rest, [10, 10, 0.5], 0x2a3a48, [24, 0, 14.2]);
  for (let k = 0; k < 9; k++) kit.box(rest, [3.4, 0.6, 3], k % 2 ? 0xffffff : 0xc8202a, [-28 + k * 7, 12.5, 15.5]);

  // ---------------- the chicken ----------------
  const ch = new THREE.Group(); ch.position.set(0, 17, -4); scene.add(ch);
  const body = new THREE.Group(); ch.add(body);
  const redM = new THREE.MeshStandardMaterial({ color: 0xc81820, roughness: 0.55, metalness: 0.15, flatShading: true });
  const prof = [[-13, 0], [11, 0], [10, 12], [8, 22], [9, 28], [8.5, 33], [5, 37], [-1, 38.5], [-6, 36], [-7.5, 28], [-9, 16], [-12, 6]];
  const shp = new THREE.Shape(); prof.forEach(([z, y], k) => (k ? shp.lineTo(z, y) : shp.moveTo(z, y)));
  const bodyGeo = new THREE.ExtrudeGeometry(shp, { depth: 16, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.5, bevelSegments: 2, steps: 4 });
  bodyGeo.translate(0, 0, -8); { const p = bodyGeo.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setZ(k, p.getZ(k) * lerp(1, 0.62, clamp01(y / 38))); } bodyGeo.computeVertexNormals(); }
  const bodyMesh = new THREE.Mesh(bodyGeo, redM); bodyMesh.rotation.y = -Math.PI / 2; bodyMesh.castShadow = true; body.add(bodyMesh);
  // panel seams (steel sheets)
  for (let k = 1; k < 7; k++) { const y = k * 5.2; const w = 2 * 8 * lerp(1, 0.62, y / 38) + 3; const zf = lerp(11, 8, y / 33); kit.box(body, [w, 0.35, 0.4], 0xa81a1e, [0, y, zf + 1.6], { center: true }); }
  // head parts
  const head = new THREE.Group(); head.position.set(0, 31, 6); body.add(head);
  const whiteM = kit.mat(0xffffff), blackM = kit.mat(0x111111), yellowM = kit.mat(0xf2c230);
  const beakU = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8, 4), yellowM); beakU.rotation.x = Math.PI / 2; beakU.position.set(0, 1.2, 7.5); beakU.scale.set(1.4, 1, 0.6); head.add(beakU);
  const jaw = new THREE.Group(); jaw.position.set(0, 0.2, 4); head.add(jaw);
  const beakL = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7, 4), yellowM); beakL.rotation.x = Math.PI / 2; beakL.position.set(0, -0.6, 3.2); beakL.scale.set(1.3, 1, 0.45); jaw.add(beakL);
  const eyes = [];
  for (const sx of [-1, 1]) { const e = new THREE.Group(); e.position.set(sx * 6.6, 3, 0); head.add(e); const w = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), whiteM); w.rotation.y = sx * Math.PI / 2; e.add(w); const pu = new THREE.Mesh(new THREE.CircleGeometry(1.4, 16), blackM); pu.rotation.y = sx * Math.PI / 2; pu.position.x = sx * 0.1; e.add(pu); e.userData = { pu, sx }; eyes.push(e); }
  for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(2.6 - k * 0.3, 10, 8), redM); c.position.set(0, 7.6 + Math.sin(k * 1.3) * 1.2, 1.5 - k * 3.2); c.scale.set(0.5, 1.2, 1); head.add(c); }
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), redM); wattle.position.set(0, -3.4, 7); wattle.scale.set(0.5, 1.3, 0.8); head.add(wattle);
  // flying panels for storm damage
  const panels = []; for (let k = 0; k < 10; k++) { const m = kit.box(scene, [6, 5, 0.4], 0xd8262a, [0, 0, 0], { center: true }); m.visible = false; m.userData = { y: 20 + r0() * 30, a: r0() * 6.28, s: 0.6 + r0() }; panels.push(m); }

  // ---------------- props ----------------
  const pole = new THREE.Group(); pole.position.set(-20, 0, 34); scene.add(pole); pole.visible = false;
  kit.box(pole, [1.6, 46, 1.6], 0x8a8e94, [0, 0, 0]); const board = kit.box(pole, [26, 10, 1.4], 0xf2f2f2, [0, 46, 0]);
  const bulbs = []; for (let k = 0; k < 8; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe05a })); b.position.set(-10.5 + k * 3, 51, 0.9); pole.add(b); bulbs.push(b); }
  const signs = []; const sc = [0xf2b632, 0x3a6ab0, 0xe8302a, 0x6ac06a, 0xc05ac0, 0xf2f2f2];
  for (let k = 0; k < 22; k++) { const g = new THREE.Group(); const x = -260 + k * 24 + r0() * 6; if (Math.abs(x) < 30) continue; g.position.set(x, 0, k % 2 ? 36 : 84); const h = 24 + r0() * 30; kit.box(g, [1.2, h, 1.2], 0x8a8e94, [0, 0, 0]); kit.box(g, [12 + r0() * 8, 7 + r0() * 4, 1], sc[k % 6], [0, h, 0]); g.visible = false; scene.add(g); signs.push(g); }
  const rod = new THREE.Group(); rod.position.set(-24, 0, 12); scene.add(rod); rod.visible = false;
  kit.box(rod, [0.8, 56, 0.8], 0xffd84a, [0, 0, 0]); kit.box(rod, [5, 0.8, 0.8], 0xffd84a, [0, 55.6, 0]); kit.box(rod, [5, 0.8, 0.8], 0xffd84a, [0, 0, 0]);
  const sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(300 * 3), 3)), new THREE.PointsMaterial({ color: 0xffd040, size: 1.4 })); scene.add(sparks); sparks.visible = false;
  const kids = new THREE.Group(); scene.add(kids); kids.visible = false; for (let k = 0; k < 10; k++) kit.person(kids, [-20 + k * 4.5, 0.4, 24 + (k % 2) * 4], 2.2);
  const arrow = new THREE.Group(); scene.add(arrow); arrow.visible = false;
  { const am = new THREE.MeshBasicMaterial({ color: 0x3ae06a }); const a1 = new THREE.Mesh(new THREE.BoxGeometry(48, 0.6, 6), am); a1.position.set(42, 0.8, 60); arrow.add(a1); const a2 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 40), am); a2.position.set(70, 0.8, 37); arrow.add(a2); const hd = new THREE.Mesh(new THREE.ConeGeometry(7, 12, 3), am); hd.rotation.x = -Math.PI / 2; hd.position.set(70, 0.8, 12); arrow.add(hd); }
  const turnCar = new THREE.Group(); scene.add(turnCar); kit.car(turnCar, [0, 0, 0], 0x3a8ae0, 0); turnCar.scale.setScalar(3.4); turnCar.visible = false;
  // storm
  const domeM = new THREE.MeshBasicMaterial({ color: 0x2a3038, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 12), domeM); scene.add(dome);
  const rain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(2500 * 3).map((_, k) => (k % 3 === 1 ? r0() * 120 : (r0() - 0.5) * 260)), 3)), new THREE.PointsMaterial({ color: 0xaec8e8, size: 0.9, transparent: true, opacity: 0.8 })); scene.add(rain); rain.visible = false;
  const bolt = new THREE.Mesh(new THREE.BoxGeometry(2, 120, 2), new THREE.MeshBasicMaterial({ color: 0xffffc0, fog: false })); bolt.position.set(-90, 80, -120); bolt.rotation.z = 0.2; scene.add(bolt); bolt.visible = false;
  // plane
  const plane = new THREE.Group(); scene.add(plane); plane.visible = false; plane.scale.setScalar(1.5);
  { const pm = kit.mat(0xd8dce2); const f = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.0, 30, 12), pm); f.rotation.x = Math.PI / 2; plane.add(f); kit.box(plane, [40, 0.8, 6], 0xd8dce2, [0, 0, 0], { center: true }); kit.box(plane, [14, 0.6, 3.5], 0xd8dce2, [0, 1, -13], { center: true }); kit.box(plane, [0.6, 6, 4], 0x3a5a8a, [0, 3.5, -13], { center: true }); }
  // gift shop
  const shop = new THREE.Group(); scene.add(shop); shop.visible = false;
  for (let k = 0; k < 5; k++) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), kit.mat([0xffffff, 0xd8262a, 0xf2c230][k % 3])); e.position.set(-20 + k * 4, 2.5, 18); e.scale.set(1, 1.3, 1); shop.add(e); }
  const crowd = new THREE.Group(); scene.add(crowd); crowd.visible = false; for (let k = 0; k < 14; k++) kit.person(crowd, [0, 0.4, 0], 2.2);

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblGa = L('MARIETTA, GEORGIA', [0, 84, 0], 8, { color: '#ffffff' });
  const lblNotice = L('NOTICE ME!', [0, 74, 0], 6, { color: '#ffd84a' });
  const lblSign = L('POLE SIGN', [-20, 66, 34], 7, { color: '#ffffff' });
  const lblForest = L('SIGN FOREST', [0, 80, 50], 10, { color: '#ffd84a' });
  const lbl56 = L('56 FT', [-24, 64, 12], 9, { color: '#ffd84a' });
  const lbl1963 = L('1963', [0, 84, 0], 10, { color: '#ffffff' });
  const lblSteel = L('WELDED STEEL', [0, 80, 0], 8, { color: '#ffd84a' });
  const lblPuck = L('HUBERT PUCKETT', [0, 71, 0], 5, { color: '#ffffff' });
  const lblEyes = L('ROLLING EYES', [0, 70, 2], 6, { color: '#ffffff' });
  const lblBeak = L('MOVING BEAK', [0, 63, 2], 4.5, { color: '#ffd84a' });
  const lblScary = L('TERRIFYING?', [0, 80, 0], 9, { color: '#ff4a3a', stroke: '#ffffff' });
  const lblLand = L('LANDMARK', [0, 80, 0], 10, { color: '#3ae06a', stroke: '#ffffff' });
  const lblLeft = L('TURN LEFT AT THE BIG CHICKEN', [40, 56, 40], 5, { color: '#ffffff' });
  const lbl1993 = L('1993', [0, 86, 0], 10, { color: '#ffffff' });
  const lblTear = L('TEAR IT DOWN?', [0, 76, 0], 7.5, { color: '#ff4a3a', stroke: '#ffffff' });
  const lblPilots = L('PILOTS SAY NO!', [0, 84, 0], 16, { color: '#ffd84a' });
  const lblRebuilt = L('REBUILT', [0, 80, 0], 10, { color: '#3ae06a', stroke: '#ffffff' });
  const lblShop = L('GIFT SHOP + MUSEUM', [0, 78, 0], 7, { color: '#ffd84a' });
  const title = L('THE BIG CHICKEN', [0, 86, 0], 9, { color: '#ffffff' });
  const sub = L('MARIETTA, GEORGIA · 1963', [0, 74, 0], 4.8, { color: '#ffd84a' });
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gBub = kit.bubble(scene, 'No comment.', [0, 0, 0], 2.4); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const headWorld = () => { head.updateWorldMatrix(true, false); return V(0, 0, 0).applyMatrix4(head.matrixWorld); };

  // ---------------- animation ----------------
  let lastT = 0;
  on(t => {
    const jump = Math.abs(t - lastT) > 0.2; const dt = jump ? 0 : Math.max(0, t - lastT); lastT = t;
    const teaser = t < T0(iSign) - 0.15;
    setGolden(t >= T0(iFin) ? prog(t, T0(iFin), 1.5) * 0.85 : 0);
    // chicken presence and rise
    const has = teaser || t >= T0(iChick);
    ch.visible = has;
    const rise = teaser ? 1 : prog(t, T0(iChick) + 0.2, D(iChick) * 0.55, ease.back);
    ch.scale.set(1, Math.max(0.001, rise), 1);
    // eyes and beak: always animated once it exists (faster in S8)
    const sp = t >= T0(iEyes) && t < T0(iScary) + D(iScary) ? 3.2 : 1.6;
    eyes.forEach(e => { const a = t * sp * 1.4 * e.userData.sx; e.userData.pu.position.set(e.userData.sx * 0.1, Math.sin(a) * 1.6, Math.cos(a) * 1.6); });
    jaw.rotation.x = 0.05 + 0.35 * (0.5 + 0.5 * Math.sin(t * sp * 2.4));
    // storm damage and rebuild
    const dmg = t >= T0(iDmg) && t < T0(iRebuilt) ? prog(t, T0(iDmg) + 0.2, 1.2) : (t >= T0(iRebuilt) ? 1 - prog(t, T0(iRebuilt) + 0.2, 1.2, ease.out) : 0);
    const wob = t >= T0(iStorm) && t < T0(iRebuilt) ? Math.sin(t * 7) * 0.04 : 0;
    body.rotation.z = wob + dmg * 0.22; body.rotation.x = dmg * -0.12;
    redM.color.setRGB(lerp(0.72, 0.45, dmg), lerp(0.07, 0.08, dmg), lerp(0.1, 0.08, dmg));
    panels.forEach((p, k) => { p.visible = dmg > 0.05 && t < T0(iRebuilt) + 1.2; if (!p.visible) return; const f = t >= T0(iRebuilt) ? 1 - prog(t, T0(iRebuilt) + 0.2, 1.0) : prog(t, T0(iDmg) + 0.2 + k * 0.08, 1.4); const a = p.userData.a + f * 2; p.position.set(Math.cos(a) * (8 + f * 40), Math.max(1, p.userData.y + 17 - f * f * 50), -4 + Math.sin(a) * (8 + f * 40)); p.rotation.set(f * 5 * p.userData.s, f * 3, f * 4); });
    // storm visuals
    const storm = t >= T0(iStorm) && t < T0(iPilot) + D(iPilot) * 0.5 ? prog(t, T0(iStorm), 0.8) * (1 - prog(t, T0(iPilot), D(iPilot) * 0.5)) : 0;
    domeM.opacity = storm * 0.75; dome.visible = storm > 0.01; dome.position.copy(camera.position);
    rain.visible = storm > 0.05; rain.material.opacity = 0.8 * storm; if (rain.visible) { const p = rain.geometry.attributes.position; for (let k = 0; k < p.count; k++) { let y = p.getY(k) - dt * 90; if (y < 0) y += 120; p.setY(k, y); p.setX(k, p.getX(k) + dt * 20 > 130 ? p.getX(k) - 260 : p.getX(k) + dt * 20); } p.needsUpdate = true; }
    bolt.visible = storm > 0.5 && (Math.floor(t * 3) % 5 === 0);
    // props
    cars.forEach(c => { const k = c.userData.k; const x = ((t * 40 + k * 90) % 600) - 300; c.position.set(k % 2 ? x : -x, 0.3, k % 2 ? 52 : 68); c.rotation.y = k % 2 ? 0 : Math.PI; });
    vis(pole, t, T0(iSign) - 0.15, T0(iTrick) + 0.3); if (pole.visible) { pop(pole, t, T0(iSign) - 0.15); bulbs.forEach((b, k) => (b.visible = (Math.floor(t * 6) + k) % 2 === 0)); board.material.color.setHex(Math.floor(t * 3) % 2 ? 0xf2f2f2 : 0xffe05a); }
    signs.forEach((g, k) => { vis(g, t, T0(iForest) + 0.1 + k * 0.08, T0(iTrick) + 0.3); if (g.visible) pop(g, t, T0(iForest) + 0.1 + k * 0.08); });
    if (t >= T0(iTrick)) { const s = Math.max(0.001, 1 - prog(t, T0(iTrick), 0.3)); pole.scale.y = s; signs.forEach(g => (g.scale.y = s)); }
    show(rod, t, T0(iChick) + D(iChick) * 0.5, T0(iBuild));
    vis(sparks, t, T0(iBuild) + 0.2, T0(iFun)); if (sparks.visible) { const p = sparks.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const site = Math.floor(k / 60); const u = ((t * 1.5 + k / 60) % 1); const sy = 20 + site * 8, sz = 6 + (site % 2) * 3; p.setXYZ(k, Math.sin(k * 3.7) * u * 7, sy + 17 + Math.cos(k * 1.3) * u * 5 - u * u * 8, sz + Math.sin(k * 2.1) * u * 6); } p.needsUpdate = true; }
    vis(kids, t, T0(iScary), T0(iDir)); if (kids.visible) kids.children.forEach((p, k) => (p.position.y = 0.4 + Math.abs(Math.sin(t * 6 + k)) * 1.5));
    show(arrow, t, T0(iLeft) + 0.1, T0(iStorm));
    vis(turnCar, t, T0(iLeft) + 0.1, T0(iStorm)); if (turnCar.visible) { const u = prog(t, T0(iLeft) + 0.1, D(iLeft) * 0.9, ease.inOut); if (u < 0.55) { const v = u / 0.55; turnCar.position.set(lerp(-40, 64, v), 0.3, 64); turnCar.rotation.y = Math.PI / 2; } else { const v = (u - 0.55) / 0.45; const a = v * Math.PI / 2; turnCar.position.set(64 + Math.sin(a) * 2, 0.3, 64 - v * 60); turnCar.rotation.y = Math.PI / 2 + a; } }
    vis(plane, t, T0(iPilot), T0(iRebuilt) + 0.6); if (plane.visible) { const a = (t - T0(iPilot)) * 0.55 + 2.2; plane.position.set(Math.cos(a) * 120, 95, Math.sin(a) * 120); plane.rotation.set(0, -a, 0.35); }
    vis(shop, t, T0(iToday), T0(iGus)); vis(crowd, t, T0(iToday), T0(iGus)); if (crowd.visible) crowd.children.forEach((p, k) => { const u = ((t * 0.15 + k / 14) % 1); p.position.set(lerp(-40, 24, u) + (k % 3) * 2, 0.4, lerp(40, 15, u)); });
    // labels
    show(lblGa, t, 0.3, T0(iSign)); show(lblNotice, t, T0(iHwy) + D(iHwy) * 0.55, T0(iSign));
    show(lblSign, t, T0(iSign) + 0.4, T0(iForest)); show(lblForest, t, T0(iForest) + D(iForest) * 0.45, T0(iTrick));
    show(lbl1963, t, T0(iChick) + 0.3, T0(iBuild)); show(lbl56, t, T0(iChick) + D(iChick) * 0.55, T0(iBuild));
    show(lblSteel, t, T0(iBuild) + 0.3, T0(iFun)); show(lblPuck, t, T0(iBuild) + D(iBuild) * 0.4, T0(iFun));
    lblEyes.position.copy(headWorld()).add(V(0, 14, 0)); lblBeak.position.copy(headWorld()).add(V(0, 9, 4));
    show(lblEyes, t, T0(iEyes) + 0.3, T0(iScary)); show(lblBeak, t, T0(iEyes) + D(iEyes) * 0.5, T0(iScary));
    show(lblScary, t, T0(iScary) + 0.4, T0(iDir)); show(lblLand, t, T0(iDir) + D(iDir) * 0.4, T0(iLeft));
    show(lblLeft, t, T0(iLeft) + 0.2, T0(iStorm));
    show(lbl1993, t, T0(iDmg) + 0.2, T0(iPilot)); show(lblTear, t, T0(iDmg) + D(iDmg) * 0.5, T0(iPilot));
    show(lblPilots, t, T0(iPilot) + D(iPilot) * 0.4, T0(iRebuilt)); show(lblRebuilt, t, T0(iRebuilt) + 0.4, T0(iFin));
    show(lblShop, t, T0(iToday) + 0.4, T0(iGus));
    show(title, t, T0(iOut) + 0.3, 1e9); show(sub, t, T0(iOut) + 0.8, 1e9);
    // Gus perches on the beak
    const gOn = (t >= T0(iGus) && t < T0(iOut)) || t >= T0(iOut) + D(iOut) * 0.45;
    gus.visible = gOn;
    if (gOn) { const hw = headWorld(); const k = t < T0(iOut) ? prog(t, T0(iGus), 0.8, ease.out) : 1; gus.position.set(lerp(20, 0, k), lerp(hw.y + 14, hw.y + 2.6, k), lerp(hw.z + 20, hw.z + 8.5, k)); gus.rotation.y = Math.PI + Math.sin(t * 2) * 0.4; gus.userData.flap(t, k < 1); }
    gBub.position.copy(gus.position).add(V(0, 4, 0)); show(gBub, t, T0(iGus) + D(iGus) * 0.4, T0(iOut));
    next.position.copy(gus.position).add(V(0, 4, 0)); show(next, t, T0(iOut) + D(iOut) * 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  const HW = () => headWorld();
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); const a = lerp(3.4, 0.3, k), r = lerp(80, 52, k); return { pos: [Math.sin(a) * r, lerp(60, 22, k), Math.cos(a) * r], look: [0, lerp(22, 38, k), 0] }; });
  orb(T0(iSign), [-10, 0, 20], 70, 55, 10, 32, -1.6, 0.9, 26);
  dir.follow(T0(iProb), (t, u) => ({ pos: [lerp(70, -40, u), lerp(25, 55, u), lerp(80, 45, u)], look: [-20, 46, 34] }));
  dir.follow(T0(iForest), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-200, 120, k), lerp(30, 45, k), lerp(130, 120, k)], look: [lerp(-150, 90, k), 25, 60] }; });
  orb(T0(iTrick), [0, 0, 0], 100, 80, 50, 25, 1.3, -0.8, 20);
  orb(T0(iChick), [0, 0, 0], 80, 62, 10, 32, -1.5, 0.8, 32);
  dir.follow(T0(iBuild), (t, u) => { const k = ease.inOut(u); const a = lerp(1.6, -0.6, k); return { pos: [Math.sin(a) * 50, lerp(28, 52, k), Math.cos(a) * 50], look: [0, 42, 0] }; });
  dir.follow(T0(iFun), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-75, 20, k), lerp(15, 58, k), lerp(55, 50, k)], look: [0, 44, 0] }; });
  dir.follow(T0(iEyes), (t, u) => { const h = HW(); const a = lerp(-1.1, 1.1, ease.inOut(u)); return { pos: [h.x + Math.sin(a) * 26, h.y + lerp(4, 8, u), h.z + Math.cos(a) * 26], look: [h.x, h.y + 1, h.z] }; });
  orb(T0(iScary), [0, 0, 0], 42, 34, 2, 8, 1.0, -1.0, 40);
  orb(T0(iDir), [30, 0, 30], 120, 95, 80, 60, -1.2, 0.9, 10);
  dir.follow(T0(iLeft), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-30, 20, k), lerp(70, 85, k), lerp(140, 120, k)], look: [lerp(20, 50, k), 10, 40] }; });
  orb(T0(iStorm), [0, 0, 0], 100, 80, 15, 35, 0.9, -0.5, 34);
  orb(T0(iDmg), [0, 0, 0], 85, 70, 30, 20, -0.7, 0.7, 30);
  dir.follow(T0(iPilot), (t, u) => { const a = (t - T0(iPilot)) * 0.55 + 2.2 - 0.2; return { pos: [Math.cos(a) * 185, 125, Math.sin(a) * 185], look: [0, 30, 0] }; });
  orb(T0(iRebuilt), [0, 0, 0], 90, 70, 20, 40, 0.8, -0.6, 36);
  dir.follow(T0(iFin), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-140, -80, k), lerp(5, 45, k), lerp(110, 90, k)], look: [0, 35, 0] }; });
  orb(T0(iToday), [0, 0, 10], 70, 55, 8, 24, -1.2, 1.1, 22);
  dir.follow(T0(iGus), (t, u) => { const h = HW(); const a = lerp(1.1, -0.9, ease.inOut(u)); return { pos: [h.x + Math.sin(a) * 20, h.y + lerp(8, 4, u), h.z + 8 + Math.cos(a) * 22], look: [h.x, h.y + 2, h.z + 6] }; });
  orb(T0(iOut), [0, 0, 0], 90, 72, 34, 50, 2.2, -0.9, 58, { ease: ease.inOut, drift: 0 });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.3, T0(iSign) + 0.4, T0(iForest) + D(iForest) * 0.45, T0(iChick) + 0.3, T0(iBuild) + 0.3, T0(iEyes) + 0.3, T0(iScary) + 0.4, T0(iDir) + D(iDir) * 0.4, T0(iLeft) + 0.2, T0(iDmg) + 0.2, T0(iPilot) + D(iPilot) * 0.4, T0(iRebuilt) + 0.4, T0(iToday) + 0.4, T0(iGus) + D(iGus) * 0.4, T0(iOut) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(iProb) + 0.1, type: 'thud' }); sfx.push({ t: T0(iTrick) + 0.2, type: 'ding' }); sfx.push({ t: T0(iDmg) + 0.3, type: 'thud' }); sfx.push({ t: T0(iRebuilt) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

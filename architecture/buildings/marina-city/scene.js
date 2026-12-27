// Marina City (Bertrand Goldberg, Chicago) — scene + shot list. One block per script sentence.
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
  const r0 = rng(53);

  // ---------------- river + city ----------------
  const RZ0 = 16, RZ1 = 70;                       // river banks (z)
  const paveTex = cvTex(64, 64, g => { g.fillStyle = '#cfcac0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b4ada0'; for (let k = 0; k < 64; k += 16) { g.fillRect(k, 0, 1, 64); g.fillRect(0, k, 64, 1); } });
  paveTex.repeat.set(300, 300);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const river = kit.water(scene, [2400, RZ1 - RZ0], [0, 0.08, (RZ0 + RZ1) / 2]);
  const ripples = new THREE.Group(); scene.add(ripples);
  for (let n = 0; n < 500; n++) { const m = kit.box(ripples, [2 + r0() * 4, 0.05, 0.25], 0xcfe8f2, [-500 + r0() * 1000, 0.12, RZ0 + 2 + r0() * (RZ1 - RZ0 - 4)]); m.userData.ph = r0() * 6; }
  for (const z of [RZ0, RZ1]) kit.box(scene, [2400, 1.2, 1.2], 0x8a8478, [0, 0, z]);
  kit.city(scene, [-1000, -900, 1000, -240], { seed: 21, minH: 40, maxH: 200, cell: 40, fill: 0.7 });
  kit.city(scene, [-1000, 300, 1000, 900], { seed: 33, minH: 40, maxH: 220, cell: 40, fill: 0.75 });
  kit.city(scene, [-1000, -240, -260, 12], { seed: 44, minH: 30, maxH: 140, cell: 40, fill: 0.7 });
  kit.city(scene, [260, -240, 1000, 12], { seed: 45, minH: 30, maxH: 140, cell: 40, fill: 0.7 });
  kit.city(scene, [-1000, 90, 1000, 300], { seed: 46, minH: 8, maxH: 22, cell: 30, fill: 0.6 });
  kit.city(scene, [-250, -240, 250, -70], { seed: 47, minH: 8, maxH: 20, cell: 30, fill: 0.55 });
  // a road along the north bank with cars leaving town (S0)
  kit.box(scene, [2400, 0.1, 10], 0x55575c, [0, 0, -52]);
  const leaving = []; for (let n = 0; n < 12; n++) { const c = kit.car(scene, [0, 0, -52 + (n % 2 ? 2.5 : -2.5)], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff][n % 4], 0); c.userData.x0 = -60 + n * 16; leaving.push(c); }
  const client = kit.person(scene, [6, 0, 12], 1.2);
  const cBub = kit.bubble(scene, 'Come back downtown!', [6, 3.0, 12], 1.5); cBub.visible = false;

  // ---------------- S1-S3: box + parking lot ----------------
  const winTex = cvTex(64, 64, g => { g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3c4a58'; g.fillRect(10, 14, 44, 30); });
  winTex.repeat.set(8, 20);
  const boxT = kit.box(scene, [30, 60, 24], 0, [-24, 0, -6], { material: new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.8 }) }); boxT.visible = false;
  const lot = new THREE.Group(); lot.position.set(26, 0, -6); scene.add(lot); lot.visible = false;
  kit.box(lot, [46, 0.2, 34], 0x4a4c50, [0, 0, 0]);
  for (let k = 0; k < 10; k++) for (const z of [-11, 11]) { kit.box(lot, [0.3, 0.22, 7], 0xffffff, [-20 + k * 4.4, 0.01, z]); if (r0() < 0.8) kit.car(lot, [-18 + k * 4.4, 0.2, z], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0x222222, 0xffffff][k % 5], Math.PI / 2); }
  const tags = []; for (let k = 0; k < 4; k++) { const l = kit.label(scene, '$$$', [12 + k * 9, 9 + (k % 2) * 3, -6 + (k % 2 ? 6 : -6)], 4.2, { color: '#3cd25a', stroke: '#ffffff' }); l.visible = false; tags.push(l); }
  const lblPricey = kit.label(scene, 'PRICIEST LAND IN TOWN', [26, 26, -6], 4.6, { color: '#ff4a2e', stroke: '#ffffff' }); lblPricey.visible = false;

  // ---------------- the corn cob towers ----------------
  const concrete = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.75 });
  const rampMat = new THREE.MeshStandardMaterial({ color: 0xbfbab0, roughness: 0.85, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7a96aa, roughness: 0.2, metalness: 0.4, emissive: 0xffc870, emissiveIntensity: 0 });
  const PY0 = 4, PITCH = 2.9, TURNS = 18, RIN = 5.6, ROUT = 14.2, CAR_R = 12.2;
  const helixY = a => PY0 + a / (Math.PI * 2) * PITCH;
  const ribbon = (() => { const seg = 48, N = TURNS * seg, pos = [], idx = []; for (let i = 0; i <= N; i++) { const a = i / seg * Math.PI * 2, y = helixY(a); pos.push(RIN * Math.cos(a), y, RIN * Math.sin(a), ROUT * Math.cos(a), y, ROUT * Math.sin(a)); } for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const rimGeo = (() => { const pts = []; for (let i = 0; i <= TURNS * 48; i++) { const a = i / 48 * Math.PI * 2; pts.push(new THREE.Vector3(ROUT * Math.cos(a), helixY(a) - 0.35, ROUT * Math.sin(a))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), TURNS * 48, 0.45, 4, false); })();
  const railGeo = (() => { const pts = []; for (let i = 0; i <= TURNS * 48; i++) { const a = i / 48 * Math.PI * 2; pts.push(new THREE.Vector3((ROUT - 0.3) * Math.cos(a), helixY(a) + 1.0, (ROUT - 0.3) * Math.sin(a))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), TURNS * 48, 0.22, 4, false); })();
  const railMat = kit.mat(0xf2c230, { emissive: 0x553300, emissiveIntensity: 0.4 });
  const petalShape = (() => { const s = new THREE.Shape(); const N = 192; for (let i = 0; i <= N; i++) { const th = i / N * Math.PI * 2, r = 12 + 3.4 * Math.abs(Math.sin(8 * th)); const x = r * Math.cos(th), y = r * Math.sin(th); i ? s.lineTo(x, y) : s.moveTo(x, y); } return s; })();
  const petalGeo = new THREE.ExtrudeGeometry(petalShape, { depth: 0.4, bevelEnabled: false, curveSegments: 4 }); petalGeo.rotateX(-Math.PI / 2);
  const railRingGeo = new THREE.ExtrudeGeometry(petalShape, { depth: 0.9, bevelEnabled: false, curveSegments: 4 }); railRingGeo.rotateX(-Math.PI / 2); railRingGeo.scale(1.0, 1, 1.0);
  const glassGeo = new THREE.CylinderGeometry(11.6, 11.6, 2.45, 32, 1, true);
  const AY0 = PY0 + TURNS * PITCH + 4;           // first apartment floor
  const NFL = 40, FLH = 2.9, TOWER_H = AY0 + NFL * FLH + 3;
  const towers = [];
  const mkTower = (x) => { const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    const coreGeo = new THREE.CylinderGeometry(RIN, RIN, TOWER_H, 24); coreGeo.translate(0, TOWER_H / 2, 0); const core = new THREE.Mesh(coreGeo, concrete); core.castShadow = true; g.add(core);
    const ramp = new THREE.Group(); g.add(ramp);
    const rm = new THREE.Mesh(ribbon, rampMat); rm.receiveShadow = true; ramp.add(rm); ramp.add(new THREE.Mesh(rimGeo, concrete));
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const c = kit.box(ramp, [0.8, AY0 - 4, 0.8], 0, [Math.cos(a) * 13.4, 0, Math.sin(a) * 13.4], { material: concrete }); }
    const rail = new THREE.Mesh(railGeo, railMat); rail.visible = false; g.add(rail);
    // parked cars as one instanced mesh
    const nCars = TURNS * 20; const im = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1.15, 1.6), new THREE.MeshStandardMaterial({ roughness: 0.5 }), nCars); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color(); let n = 0;
    for (let i = 0; i < nCars; i++) { if (r0() < 0.15) continue; const a = (i + 0.3 * r0()) / 20 * Math.PI * 2; E.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)) + Math.PI / 2, 0); Q.setFromEuler(E); M.compose(new THREE.Vector3(CAR_R * Math.cos(a), helixY(a) + 0.75, CAR_R * Math.sin(a)), Q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(n, M); im.setColorAt(n, col.set([0xb84040, 0x4a6aa8, 0xc8a840, 0x303030, 0xe8e8e8, 0x8a8a8a, 0x5a5a5a, 0xa0a0a0][Math.floor(r0() * 8)])); n++; }
    im.count = n; im.castShadow = true; ramp.add(im);
    // service floor + apartment floors
    const svc = kit.box(g, [26, 3.6, 26], 0, [0, AY0 - 4, 0], { material: concrete }); svc.geometry = new THREE.CylinderGeometry(13, 13, 3.6, 32);
    const floors = [];
    for (let f = 0; f < NFL; f++) { const fl = new THREE.Group(); fl.position.y = AY0 + f * FLH; g.add(fl);
      const slab = new THREE.Mesh(petalGeo, concrete); slab.castShadow = true; fl.add(slab);
      const gl = new THREE.Mesh(glassGeo, glassMat); gl.position.y = 0.4 + 1.22; fl.add(gl);
      floors.push(fl); }
    const roofS = new THREE.Mesh(petalGeo, concrete); roofS.position.y = AY0 + NFL * FLH; g.add(roofS);
    const mech = kit.box(g, [8, 3, 8], 0xcfcac0, [0, AY0 + NFL * FLH + 0.4, 0]);
    g.userData = { ramp, floors, rail, core, svc, mech, roofS };
    towers.push(g); return g; };
  const TA = mkTower(-24), TB = mkTower(24);
  const lblCorn = kit.label(scene, 'CORN COBS!', [0, TOWER_H + 22, 0], 16, { color: '#ffd84a' }); lblCorn.visible = false;
  const lblSpiral = kit.label(scene, 'PARKING SPIRAL', [24, AY0 + 12, 0], 9, { color: '#ffd84a' }); lblSpiral.visible = false;
  const lblPetal = kit.label(scene, 'SUNFLOWER PETALS', [24, TOWER_H + 24, 0], 9, { color: '#ffd84a' }); lblPetal.visible = false;
  const lblEdge = kit.label(scene, 'NO WALL?!', [-24, 62, 18], 8, { color: '#ff4a2e', stroke: '#ffffff' }); lblEdge.visible = false;
  const lblBar = kit.label(scene, 'REAL BARRIERS', [0, 70, 0], 10, { color: '#ffd84a' }); lblBar.visible = false;
  const lblBoat = kit.label(scene, 'PARK YOUR BOAT TOO', [0, 30, 22], 7, { color: '#ffd84a' }); lblBoat.visible = false;
  const lbl65 = kit.label(scene, '65 STOREYS', [0, TOWER_H + 30, 0], 15, { color: '#ffd84a' }); lbl65.visible = false;
  const lblTall = kit.label(scene, 'TALLEST FLATS ON EARTH', [0, TOWER_H + 14, 0], 10, { color: '#ffffff' }); lblTall.visible = false;
  // giant corn overlays (S8)
  const kernelTex = cvTex(128, 256, g => { g.fillStyle = '#d8a020'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 12) for (let x = 0; x < 128; x += 12) { g.fillStyle = (x + y) % 24 ? '#ffd23a' : '#f6c42a'; g.beginPath(); g.ellipse(x + 6 + ((y / 12) % 2) * 3, y + 6, 5, 5.5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 4, y + 3, 2, 2); } });
  kernelTex.repeat.set(4, 3);
  const cornMat = new THREE.MeshStandardMaterial({ map: kernelTex, transparent: true, opacity: 0.9, roughness: 0.5 });
  const huskMat = new THREE.MeshStandardMaterial({ color: 0x5aa83a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const corns = [-24, 24].map(x => { const g = new THREE.Group(); g.position.set(x, AY0 - 6, 0); scene.add(g); g.visible = false;
    const cob = new THREE.Mesh(new THREE.CylinderGeometry(15, 17, NFL * FLH + 8, 32, 1), cornMat); cob.position.y = (NFL * FLH + 8) / 2; g.add(cob);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cornMat); tip.position.y = NFL * FLH + 8; g.add(tip);
    for (let k = 0; k < 5; k++) { const leaf = new THREE.Mesh(new THREE.PlaneGeometry(12, 70), huskMat); const a = k / 5 * Math.PI * 2; leaf.position.set(Math.cos(a) * 15, 26, Math.sin(a) * 15); leaf.rotation.set(0, -a + Math.PI / 2, 0); leaf.rotateX(0.25); g.add(leaf); }
    return g; });
  // the climbing car (S6) and the stunt car (S10)
  const climber = kit.car(scene, [0, 0, 0], 0xff4a2e, 0); climber.scale.setScalar(0.95); climber.visible = false;
  const stunt = kit.car(scene, [0, 0, 0], 0x222222, 0); stunt.visible = false;
  const splash = new THREE.Group(); scene.add(splash); splash.visible = false;
  const drops = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5 + r0() * 0.6, 8, 6), kit.mat(0xe6f6ff)); m.userData = { vx: (r0() - 0.5) * 14, vy: 10 + r0() * 14, vz: (r0() - 0.5) * 14 }; splash.add(m); drops.push(m); }
  const cam = new THREE.Group(); scene.add(cam); cam.visible = false; // movie camera on a tripod
  kit.box(cam, [1.8, 1.4, 1.2], 0x222222, [0, 2.4, 0]); for (let k = 0; k < 3; k++) kit.rod(cam, [0, 2.4, 0], [Math.cos(k * 2.1) * 1.1, 0, Math.sin(k * 2.1) * 1.1], 0.08, 0x333333); { const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.3, 16), kit.mat(0x333333)); r1.rotation.x = Math.PI / 2; r1.position.set(-0.4, 3.6, 0); cam.add(r1); const r2 = r1.clone(); r2.position.x = 0.5; cam.add(r2); }
  cam.position.set(-60, 0, RZ1 + 8); cam.rotation.y = 0.8;
  const lblAction = kit.label(scene, 'ACTION!', [-60, 9, RZ1 + 8], 5, { color: '#ffd84a' }); lblAction.visible = false;
  // marina: boat slips + boats at river level
  const marina = new THREE.Group(); scene.add(marina); marina.visible = false;
  for (let k = 0; k < 12; k++) kit.box(marina, [0.8, 0.3, 10], 0xa08a6a, [-56 + k * 10, 0.2, RZ0 + 5]);
  kit.box(marina, [124, 0.3, 1.6], 0xa08a6a, [4, 0.2, RZ0 + 0.8]);
  const boats = []; for (let k = 0; k < 9; k++) { const b = new THREE.Group(); b.position.set(-51 + k * 10 + (k > 4 ? 10 : 0), 0.2, RZ0 + 6); marina.add(b);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.0, 7, 8, 1, false, 0, Math.PI), kit.mat(0xffffff)); hull.rotation.set(Math.PI / 2, 0, Math.PI); hull.scale.set(1, 1, 0.8); b.add(hull); kit.box(b, [2, 1.2, 2.6], [0x2e6fd8, 0xd23c3c, 0xffffff][k % 3], [0, 0.2, -0.6]); boats.push(b); }
  const sailboat = new THREE.Group(); sailboat.position.set(-140, 0.2, 44); scene.add(sailboat); sailboat.visible = false;
  { const hull = kit.box(sailboat, [8, 1.4, 2.6], 0xffffff, [0, 0, 0]); const mast = kit.box(sailboat, [0.3, 12, 0.3], 0x888888, [0, 1.4, 0]); const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.2, 2, 0), new THREE.Vector3(0.2, 13, 0), new THREE.Vector3(5, 2, 0)]), new THREE.MeshStandardMaterial({ color: 0xfff6e0, side: THREE.DoubleSide })); sail.geometry.computeVertexNormals(); sailboat.add(sail); }
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gBub = kit.bubble(scene, 'Not popcorn...', [0, 0, 0], 2.6); gBub.visible = false;
  const kernel = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), kit.mat(0xffd23a, { emissive: 0x553300, emissiveIntensity: 0.4 })); kernel.visible = false; scene.add(kernel);
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, TOWER_H + 22, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 1, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [2.6, 8, 0.4], 0xd23c3c, [-1.8, 6, -0.6]); kit.box(medal, [2.6, 8, 0.4], 0xf2c230, [1.8, 6, -0.6]); }
  const title = kit.label(scene, 'MARINA CITY', [0, TOWER_H + 26, 0], 16); title.visible = false;
  const sub = kit.label(scene, 'Chicago · Bertrand Goldberg', [0, TOWER_H + 14, 0], 7); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const onHelix = (tx, a, r = CAR_R, lift = 0.1) => { const x = tx + r * Math.cos(a), z = r * Math.sin(a), y = helixY(a) + lift; return { p: new THREE.Vector3(x, y, z), rotY: Math.atan2(-Math.cos(a), -Math.sin(a)) + Math.PI / 2 }; };
  // stunt: the ramp angle where the west tower faces the river (+z), around the 17th turn
  const aStunt = (16 + 0.25) * Math.PI * 2;  // sin(a) = 1 → z = +r
  const stuntT0 = T0(10) + 0.8, stuntJump = T0(10) + 2.0, stuntLand = T0(10) + 3.5;
  const POP_T = T0(15) + D(15) * 0.55;
  const popFloor = TB.userData.floors[NFL - 6];
  const POP_POS = new THREE.Vector3(24 + 15.2, popFloor.position.y + 0.6, 0);

  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.8));
    glassMat.emissiveIntensity = lerp(0, 0.9, prog(t, T0(16) + 0.3, 2.0));
    ripples.children.forEach(m => { m.position.x += 0; m.scale.x = 0.7 + 0.3 * Math.sin(t * 1.4 + m.userData.ph); });
    leaving.forEach(c => { c.position.x = c.userData.x0 + t * 14; });
    show(cBub, t, 0.6, T0(1)); client.rotation.y = Math.sin(t * 3) * 0.3;
    // box + lot
    vis(boxT, t, T0(1) + 0.2, T0(4) + 0.3); if (boxT.visible) boxT.scale.set(1, t < T0(4) ? Math.max(0.01, prog(t, T0(1) + 0.2, 0.9, ease.back)) : Math.max(0.01, 1 - prog(t, T0(4), 0.3)), 1);
    vis(lot, t, T0(1) + 0.9, T0(4) + 0.3); if (lot.visible) pop(lot, t, T0(1) + 0.9);
    tags.forEach((l, n) => show(l, t, T0(3) + 0.4 + n * 0.35, T0(4)));
    show(lblPricey, t, T0(3) + 2.0, T0(4));
    // towers grow in S5-S7: ramps first, then the petal floors
    towers.forEach((g, ti) => { const on1 = t >= T0(5); g.visible = on1;
      if (!on1) return;
      const k = prog(t, T0(5) + 0.1 + ti * 0.2, D(5) * 0.85, ease.inOut); g.userData.ramp.scale.set(1, Math.max(0.01, k), 1); g.userData.core.scale.set(1, Math.max(0.01, t < T0(7) ? k * 0.42 : lerp(0.42, 1, prog(t, T0(7), D(7) * 0.7))), 1);
      g.userData.floors.forEach((fl, f) => { const tf = T0(7) + 0.2 + f / NFL * D(7) * 0.7 + ti * 0.15; fl.visible = t >= tf; if (fl.visible) { const s = prog(t, tf, 0.35, ease.back); fl.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s)); } });
      g.children.forEach(c => { if (c.isMesh && c.geometry === petalGeo) c.visible = t >= T0(7) + D(7) * 0.9; });
      g.userData.rail.visible = t >= T0(11) + 0.4; g.userData.svc.visible = t >= T0(7); g.userData.mech.visible = g.userData.roofS.visible = t >= T0(7) + D(7) * 0.9; });
    // lifted petal floor in S7 (top floor of the east tower spins up and back)
    { const fl = TB.userData.floors[NFL - 1]; const u = t >= T0(7) + D(7) * 0.75 && t < T0(8) ? prog(t, T0(7) + D(7) * 0.75, D(7) * 0.25 + 0.3) : 0; fl.position.y = AY0 + (NFL - 1) * FLH + Math.sin(u * Math.PI) * 14; fl.rotation.y = u * Math.PI * 0.5; }
    show(lblSpiral, t, T0(6) + 0.6, T0(7)); show(lblPetal, t, at(/^sunflower/i, T0(7)) ?? T0(7) + D(7) * 0.7, T0(8));
    // climbing car S6
    climber.visible = t >= T0(6) && t < T0(7) + 0.2; if (climber.visible) { const a = 0.5 + prog(t, T0(6), D(6) + 0.2) * 5.2 * Math.PI * 2; const h = onHelix(24, a, 9.4, 0.3); climber.position.copy(h.p); climber.rotation.y = h.rotY; }
    // corn overlays S8
    corns.forEach(c => { c.visible = t >= T0(8) + 1.0 && t < T0(9) - 0.1; if (c.visible) { const k = Math.min(prog(t, T0(8) + 1.0, 0.5, ease.back), 1 - prog(t, T0(9) - 0.7, 0.6)); c.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); } });
    show(lblCorn, t, T0(8) + 1.0, T0(9));
    show(lblEdge, t, T0(9) + 1.0, T0(10));
    // stunt S10
    cam.visible = t >= T0(10) && t < T0(12); show(lblAction, t, T0(10) + 0.2, T0(10) + 1.6);
    stunt.visible = t >= T0(10) && t < stuntLand + 0.15;
    if (stunt.visible) { if (t < stuntJump) { const a = aStunt - 1.2 + 1.2 * prog(t, T0(10), stuntJump - T0(10), ease.in); const h = onHelix(-24, a, CAR_R, 0.3); stunt.position.copy(h.p); stunt.rotation.set(0, h.rotY, 0); }
      else { const u = (t - stuntJump) / (stuntLand - stuntJump); const h = onHelix(-24, aStunt, CAR_R, 0.3); stunt.position.set(h.p.x - 18 * u, h.p.y * (1 - u * u) + 6 * u * (1 - u), h.p.z + 24 * u); stunt.rotation.set(0, h.rotY, -u * 1.4); } }
    splash.visible = t >= stuntLand && t < stuntLand + 1.6; if (splash.visible) { const dt = t - stuntLand; const h = onHelix(-24, aStunt, CAR_R, 0.3); splash.position.set(h.p.x - 18, 0, h.p.z + 24); drops.forEach(d => { const u = d.userData; d.position.set(u.vx * dt, Math.max(0, u.vy * dt - 12 * dt * dt), u.vz * dt); }); }
    show(lblBar, t, T0(11) + 0.6, T0(12));
    // marina S13
    marina.visible = t >= T0(13) + 0.2; if (marina.visible && t < T0(14)) pop(marina, t, T0(13) + 0.2, 0.5); else if (marina.visible) marina.scale.setScalar(1);
    boats.forEach((b, n) => { b.position.y = 0.2 + Math.sin(t * 2 + n) * 0.12; b.rotation.z = Math.sin(t * 1.6 + n) * 0.04; });
    sailboat.visible = t >= T0(13); if (sailboat.visible) sailboat.position.x = -140 + (t - T0(13)) * 9;
    show(lblBoat, t, T0(13) + 1.2, T0(14));
    show(lbl65, t, at(/^sixty|^65/i, T0(14)) ?? T0(14) + 1.0, T0(15)); show(lblTall, t, (at(/^tallest/i, T0(14)) ?? T0(14) + 2) + 0.1, T0(15));
    // Gus pecks a balcony, kernel pops off
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const land = prog(t, T0(15), D(15) * 0.35, ease.out); gus.position.copy(POP_POS).add(new THREE.Vector3((1 - land) * 18, 1.2 + (1 - land) * 10, (1 - land) * 12)); gus.rotation.set(t > T0(15) + D(15) * 0.4 && t < POP_T ? Math.sin(t * 30) * 0.3 : 0, -Math.PI / 2, 0); gus.userData.flap(t, land < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.set(24, TOWER_H + 1.4, 0); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    kernel.visible = t >= POP_T && t < T0(16); if (kernel.visible) { const dt = t - POP_T; kernel.position.copy(POP_POS).add(new THREE.Vector3(dt * 6, dt * 9 - dt * dt * 6, dt * 4)); kernel.rotation.set(dt * 6, dt * 4, 0); }
    gBub.position.set(gus.position.x, gus.position.y + 3.4, gus.position.z); show(gBub, t, POP_T + 0.5, T0(16));
    next.position.set(gus.position.x, gus.position.y + 3.4, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(medal, t, T0(16) + 0.6, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(title, t, T0(17) + 0.5, T0(18)); show(sub, t, T0(17) + 1.0, T0(18));
  });

  // ---------------- camera ----------------
  const H = TOWER_H;
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(-260, 14, k), lerp(14, 4, k), lerp(44, 26, k)], look: [lerp(-120, 6, k), lerp(4, 2.6, k), lerp(30, 12, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, -6], radius: 110, radius2: 85, height: 18, height2: 36, a0: 0.9, a1: -0.4, lookY: 22 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(60, 30, u), 12, lerp(60, 56, u)], look: [0, 22, -6] }))
    .follow(T0(3), (t, u) => { const a = 1.2 - 1.6 * u; return { pos: [26 + Math.sin(a) * 50, lerp(14, 30, u), -6 + Math.cos(a) * 50], look: [26, 6, -6] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(160, 120, k), lerp(70, 50, k), lerp(200, 160, k)], look: [0, 40, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 140, radius2: 110, height: 20, height2: 50, a0: 0.9, a1: -0.4, lookY: 32 }, push: 0 })
    .follow(T0(6), (t, u) => { const p = climber.position; const a = Math.atan2(p.z, p.x - 24); return { pos: [24 + Math.cos(a + 0.6) * 30, p.y + 6, Math.sin(a + 0.6) * 30], look: [p.x, p.y + 1, p.z] }; })
    .follow(T0(7), (t, u) => { const k = ease.inOut(u), a = 1.3 - 1.3 * k, r = lerp(95, 75, k); return { pos: [24 + Math.sin(a) * r, lerp(50, 170, k), Math.cos(a) * r], look: [24, lerp(62, 150, k), 0] }; })
    .follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-140, 120, k), lerp(36, 60, k), lerp(230, 220, k)], look: [lerp(-20, 20, k), 90, 0] }; })
    .follow(T0(9), (t, u) => { const a = 1.9 - 0.8 * u; return { pos: [-24 + Math.cos(a) * 30, lerp(40, 54, u), Math.sin(a) * 30], look: [-24, 46, 4] }; })
    .follow(T0(10), (t, u) => { const h = onHelix(-24, aStunt, CAR_R, 0.3); return { pos: [h.p.x + lerp(30, 10, u), lerp(56, 20, u), h.p.z + lerp(50, 70, u)], look: [stunt.position.x * 0.6 + (h.p.x - 9) * 0.4, stunt.visible ? stunt.position.y * 0.7 + 5 : 4, stunt.visible ? stunt.position.z * 0.7 + (h.p.z + 12) * 0.3 : RZ0 + 26] }; })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 30, height2: 46, a0: 0.7, a1: -0.5, lookY: 40 }, push: 0 })
    .follow(T0(12), (t, u) => { const k = ease.out(u); return { pos: [lerp(-120, -60, k), lerp(70, 14, k), lerp(140, 70, k)], look: [0, lerp(40, 6, k), RZ0] }; })
    .follow(T0(13), (t, u) => { const x = lerp(-70, 60, u); return { pos: [x, 9, RZ1 - 6], look: [x * 0.6, 4, RZ0 + 2] }; })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 230, radius2: 200, height: 10, height2: 40, a0: 1.0, a1: 0.1, lookY: 110 }, push: 0 })
    .follow(T0(15), (t, u) => { const a = 0.9 - 0.8 * u; return { pos: [POP_POS.x + Math.sin(a) * 26, POP_POS.y + 6, POP_POS.z + Math.cos(a) * 26], look: [(POP_POS.x + gus.position.x) / 2 + 2, POP_POS.y + 2, (POP_POS.z + gus.position.z) / 2] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 240, radius2: 210, height: 30, height2: 70, a0: 0.9, a1: -0.2, lookY: 110 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 250, radius2: 230, height: 40, height2: 50, a0: -0.4, a1: 0.4, lookY: 120 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [24, H, 0], radius: 11, radius2: 8, height: 3.2, height2: 2.4, a0: 0.6, a1: 2.8, lookY: 1.6 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), stuntLand, T0(12), at(/^sixty|^65/i, T0(14)), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 0.4, T0(3) + 2.0, T0(6) + 0.6, T0(8) + 1.0, T0(9) + 1.0, T0(10) + 0.2, T0(13) + 1.2, POP_T, T0(16) + 0.6, T0(17) + 0.5, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(11) + 0.6, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Trift Bridge (Gadmen, Bernese Oberland) — scene + shot list. One block per sentence (T0(i) = sentence start).
import { H, hw, terrain, glacier, iceY, suspBridge, helicopter, hiker, worker, hut, coneGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;

  Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(140, 260, 160); sun.target.position.set(0, 60, 20); scene.add(sun.target);
  scene.fog.near = 260; scene.fog.far = 1150;

  // ---------------- world: the Trift gorge ----------------
  const ter = terrain(scene);
  const WATER_Y = 0;
  const lake = kit.water(scene, [84, 760], [0, WATER_Y, 0]);
  lake.material = kit.mat(0x58aeb8, { roughness: 0.3, metalness: 0.1, unique: true });
  const ice = glacier(scene);
  const COLORS = [0xd6403a, 0x2f7fb8, 0xe3b23c, 0x3f9b5a, 0x7a3fa0, 0xe0794a];

  // lake flecks (instanced, drifting)
  const fleckN = 260, fleck = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.06, 0.25), new THREE.MeshStandardMaterial({ color: 0xe9f7f8, roughness: 0.6 }), fleckN);
  fleck.frustumCulled = false; scene.add(fleck);
  const rF = rng(12), fleckD = []; for (let i = 0; i < fleckN; i++) fleckD.push([(rF() - 0.5) * 50, rF() * 600, 1 + rF() * 2, rF() * 6]);
  const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _e = new THREE.Euler();

  // boulders on the plateau and the gorge walls
  const rB = rng(8), bGeo = new THREE.IcosahedronGeometry(1, 0), bN = 520;
  const bould = new THREE.InstancedMesh(bGeo, kit.mat(0x8a8783), bN); bould.castShadow = true; bould.receiveShadow = true; scene.add(bould);
  for (let i = 0; i < bN; i++) {
    const z = -320 + rB() * 640, side = rB() < 0.5 ? -1 : 1, x = side * (94 + rB() * 130), r = 0.6 + rB() * (Math.abs(x) > 90 ? 2.6 : 1.4);
    _p.set(x, H(x, z) + r * 0.2, z); _e.set(rB() * 3, rB() * 3, 0); _q.setFromEuler(_e); _s.setScalar(r); _M.compose(_p, _q, _s); bould.setMatrixAt(i, _M);
  }
  _s.set(1, 1, 1);

  // hut on the east plateau, hikers' path
  const HUT = [128, 0, 28]; HUT[1] = H(HUT[0], HUT[2]) - 0.5;
  const hutG = hut(kit, scene, HUT, -0.4);
  // conifers (instanced)
  const rT = rng(31), trees = [];
  for (let i = 0; trees.length < 900 && i < 20000; i++) {
    const x = (rT() - 0.5) * 460, z = (rT() - 0.5) * 680, ax = Math.abs(x), y = H(x, z);
    if (ax < 94 || y > 170) continue;
    if (Math.hypot(x - HUT[0], z - HUT[2]) < 16) continue;
    if (ax < 105 && Math.abs(z) < 12) continue;                        // bridge heads
    if (x < -88 && x > -104 && z > 26 && z < 58) continue;             // hikers' viewpoint
    trees.push([x, y - 0.3, z, 0.7 + rT() * 0.9]);
  }
  const treeIM = new THREE.InstancedMesh(coneGeo, kit.mat(0x2f5e3a), trees.length); treeIM.castShadow = true; treeIM.receiveShadow = true; scene.add(treeIM);
  const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.3, 1.2, 5).translate(0, 0.6, 0), kit.mat(0x5a4030), trees.length); scene.add(trunkIM);
  trees.forEach(([x, y, z, s], i) => { _p.set(x, y, z); _q.identity(); _s.set(s, s * (0.9 + 0.4 * ((i * 7) % 5) / 5), s); _M.compose(_p, _q, _s); treeIM.setMatrixAt(i, _M); trunkIM.setMatrixAt(i, _M); });
  _s.set(1, 1, 1);

  // ---------------- bridges ----------------
  const cableMatOld = kit.mat(0x7f8790, { unique: true, metalness: 0.4, roughness: 0.5, emissive: 0xff2200, emissiveIntensity: 0 });
  const cableMatNew = kit.mat(0x8c949c, { unique: true, metalness: 0.4, roughness: 0.5 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const OLD = suspBridge(scene, { L: 58, Y0: 70.5, Z0: 40, sag: 6, N: 56, cableMat: cableMatOld, deckMat });
  const NEW = suspBridge(scene, { L: 86.5, Y0: 100.6, Z0: 0, sag: 8, N: 84, cableMat: cableMatNew, deckMat, windCables: true });
  // concrete anchor blocks
  const blocks = [];
  for (const s of [-1, 1]) {
    blocks.push(kit.box(scene, [4, 3.2, 4.6], 0xb9b4aa, [s * 60, 68.2, 40]));
    blocks.push(kit.box(scene, [5, 3.6, 5.4], 0xb9b4aa, [s * 90, 98.9, 0]));
  }
  const oldBlocks = [blocks[0], blocks[2]];

  // ---------------- people ----------------
  const viewers = [];
  for (let i = 0; i < 6; i++) { const x = -87.5 - (i % 3) * 1.4, z = 35 + i * 1.6; const p = hiker(kit, scene, [x, H(x, z), z], COLORS[i]); p.rotation.y = 0; p.userData.base = p.position.clone(); viewers.push(p); }
  const iceWalk = [];
  for (let i = 0; i < 8; i++) { const p = hiker(kit, scene, [0, 0, 0], COLORS[i % 6], 1.4); p.userData.o = i; iceWalk.push(p); }
  const oldWalk = [];
  for (let i = 0; i < 6; i++) { const p = hiker(kit, scene, [0, 0, 0], COLORS[(i + 2) % 6]); p.userData.o = i / 6; oldWalk.push(p); }
  const crew = [];
  for (let i = 0; i < 5; i++) { const p = worker(kit, scene, [0, 0, 0]); p.userData.u = 0.38 + i * 0.05; crew.push(p); }
  const gusHiker = hiker(kit, scene, [0, 0, 0], COLORS[1]); gusHiker.visible = false;
  const newWalk = [];
  for (let i = 0; i < 6; i++) { const p = hiker(kit, scene, [0, 0, 0], COLORS[(i + 4) % 6]); p.userData.o = i / 6; newWalk.push(p); }

  // ---------------- helicopter + loads ----------------
  const heli = helicopter(kit, scene); heli.visible = false;
  const lineMat = kit.mat(0x333333);
  const segG = new THREE.CylinderGeometry(1, 1, 1, 6); segG.translate(0, 0.5, 0);
  const line = new THREE.Mesh(segG, lineMat); scene.add(line); line.visible = false;
  const setSeg = (m, A, B, r) => { const len = A.distanceTo(B); m.position.copy(A); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); m.scale.set(r, Math.max(1e-3, len), r); };
  const planks = new THREE.Group(); scene.add(planks);
  for (let i = 0; i < 5; i++) kit.box(planks, [4.5, 0.22, 1.2], i % 2 ? 0xa77b4f : 0x8e6640, [0, -i * 0.24, 0]);
  const coil = new THREE.Group(); scene.add(coil);
  for (let i = 0; i < 6; i++) { const tor = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.22, 6, 18), cableMatNew); tor.rotation.x = Math.PI / 2; tor.position.y = -i * 0.36; tor.castShadow = true; coil.add(tor); }
  planks.visible = coil.visible = false;
  // hoist rope (S14) from old deck up to the new deck + plank bundle riding it
  const hoist = new THREE.Mesh(segG, kit.mat(0xd8bb6c)); scene.add(hoist); hoist.visible = false;
  const hoistLoad = new THREE.Group(); scene.add(hoistLoad);
  for (let i = 0; i < 3; i++) kit.box(hoistLoad, [3, 0.2, 0.9], 0xa77b4f, [0, -i * 0.22, 0]);
  hoistLoad.visible = false;

  // dimension rods
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff4a1a, emissiveIntensity: 0.5 });
  const dim70 = new THREE.Mesh(segG, dimMat); scene.add(dim70);
  const dim100 = new THREE.Mesh(segG, dimMat); scene.add(dim100);
  const dimSpan = new THREE.Mesh(segG, dimMat); scene.add(dimSpan);
  dim70.visible = dim100.visible = dimSpan.visible = false;

  // wind streaks
  const windN = 450, windIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false }), windN);
  windIM.frustumCulled = false; scene.add(windIM);
  const rW = rng(5), windD = []; for (let i = 0; i < windN; i++) windD.push([(rW() - 0.5) * 110, 50 + rW() * 70, rW() * 300, 0.7 + rW() * 0.6, rW() * 6]);

  // Gus
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const band = new THREE.Mesh(segG, kit.mat(0xff8a1f)); scene.add(band); band.visible = false;
  const GU = 0.44, GU_H = 0.465;

  // ---------------- overlays ----------------
  const bubAgain = kit.bubble(scene, 'Again!', [0, 0, 0], 1.1); bubAgain.visible = false;
  const nxt = kit.bubble(scene, 'Next?', [0, 0, 0], 1.1); nxt.visible = false;
  const hud = [];
  const H_ = (text, a, b, yf, hf, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ s, a, b, yf, hf, ar: s.scale.x / s.scale.y }); return s; };
  const RED = { color: '#ffd0c4' };

  // key word times
  const t2004 = at(/^2004/, T0(6), T0(6) + 0.4), t100a = at(/^100/, T0(6), T0(6) + 1.8), t70 = at(/^70/, T0(6) + 1, T0(6) + 3.2);
  const t120 = at(/^120/, T0(8), T0(8) + 1.2), t200 = at(/^200/, T0(8) + 1, T0(8) + 3.6), t90 = at(/^90/, T0(9), T0(9) + 2.6);
  const t2009 = at(/^2009/, T0(10), T0(10) + 1.4), t170 = at(/^170/, T0(11), T0(11) + 0.6), t100b = at(/^100/, T0(11) + 1, T0(11) + 2.6);
  const t750 = at(/^750/, T0(13), T0(13) + 3.4), tSix = at(/^six/i, T0(14), T0(14) + 1.2), tPull = at(/^pulling/i, T0(5), T0(5) + 1.8);

  H_('PATH GONE', T0(0) + 3.2, T1(0), 0.2, 0.06);
  H_('THE OLD ROUTE', T0(1) + 0.5, T1(1), 0.2, 0.055);
  H_('NEW LAKE', T0(2) + 2.2, T1(2), 0.2, 0.06);
  H_('NEPAL-STYLE', T0(3) + 2.4, T1(3), 0.2, 0.06);
  H_('NO PIERS', T0(4) + 1.6, T1(4), 0.2, 0.06);
  H_('STRAIGHT = HUGE PULL', tPull, tPull + 1.6, 0.2, 0.045, RED);
  H_('SAG = LESS PULL', tPull + 1.6, T1(5), 0.2, 0.05);
  H_('2004', t2004, T1(6), 0.15, 0.06);
  H_('≈ 100 m LONG', t100a, T1(6), 0.26, 0.05);
  H_('70 m UP', t70, T1(6), 0.36, 0.05);
  H_('STORM WINDS', T0(7) + 0.8, T1(7), 0.2, 0.06);
  H_('DESIGN: 120 km/h', t120, T1(8), 0.18, 0.05);
  H_('GUSTS: 200 km/h', t200, T1(8), 0.29, 0.05, RED);
  H_('TWISTS 90°', t90, T1(9), 0.2, 0.06, RED);
  H_('2009', t2009, T0(11), 0.2, 0.06);
  H_('≈ 170 m LONG', t170, T1(11), 0.18, 0.05);
  H_('100 m UP', t100b, T1(11), 0.29, 0.05);
  H_('WIND CABLES', T0(12) + 1.0, T1(12), 0.2, 0.06);
  H_('750 kg', t750, T1(13), 0.2, 0.065);
  const weekT = i => tSix - 0.9 + i * 0.32;
  for (let i = 0; i < 6; i++) H_(`WEEK ${i + 1}`, weekT(i), i < 5 ? weekT(i + 1) : T1(14), 0.2, 0.06);
  H_('SECOND LIFE', T0(16) + 1.6, T1(16), 0.2, 0.06);
  H_('TRIFT BRIDGE', T0(17) + 0.4, T0(18), 0.15, 0.055);
  H_('Bernese Oberland · Switzerland', T0(17) + 0.9, T0(18), 0.23, 0.03);

  // ---------------- timeline ----------------
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const tTwist = t90 - 1.2;
  // where the gorge-bound helicopter flies in S4, S13, S16
  const heliS4 = k => V(lerp(-62, 20, k), lerp(90, 86, k), 40);
  const heliS13 = k => V(lerp(-80, 30, k), lerp(134, 128, k), 0);
  const heliS16 = k => V(lerp(-10, -150, k), lerp(86, 200, k), lerp(40, -70, k));

  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.6));

    // lake flecks
    for (let i = 0; i < fleckN; i++) {
      const [dx, z0, v, ph] = fleckD[i];
      const z = -300 + (((z0 + t * v) % 600) + 600) % 600;
      _p.set(dx * 0.9, WATER_Y + 0.05, z); _q.setFromAxisAngle(V(0, 1, 0), ph + Math.sin(t * 0.5 + ph) * 0.3);
      _M.compose(_p, _q, _s); fleck.setMatrixAt(i, _M);
    }
    fleck.instanceMatrix.needsUpdate = true;

    // glacier: full before S2, slides upstream during S2, gone after
    const gk = t < T0(1) ? 1 : prog(t, T0(2) + 0.2, D(2) - 0.4, ease.inOut);
    ice.visible = t >= T0(1) && t < T0(3);
    ice.position.z = -360 * gk;

    // S0 viewers at the rim
    viewers.forEach((p, i) => { const b = p.userData.base; p.visible = t < T0(1) || (t >= T0(2) && t < T0(3)); p.position.set(b.x, b.y + Math.abs(Math.sin(t * 6 + i)) * 0.15, b.z); p.rotation.y = Math.sin(t * 1.5 + i) * 0.4; });
    // S1 hikers walking across the ice
    iceWalk.forEach((p, i) => {
      p.visible = t >= T0(1) && t < T0(2) + 0.6;
      const x = -40 + ((t - T0(1)) * 3.2 + i * 3.6) % 82, z = 20 + Math.sin(i * 1.7) * 1.2;
      p.position.set(x, iceY(z) + 0.6 + Math.abs(Math.sin(t * 7 + i)) * 0.12, z); p.rotation.y = 0;
    });

    // ---- OLD bridge ----
    const os = OLD.st;
    let oldOn = t >= T0(3) && t < T1(16);
    os.grow = prog(t, T0(3) + 0.2, D(3) * 0.55, ease.inOut);
    os.deck = t < T0(4) ? 0.35 * prog(t, T0(3) + 1.8, D(3) - 2.0, ease.linear) : t < T0(6) ? lerp(0.35, 0.7, prog(t, T0(4) + 1.2, D(4) - 1.2, ease.linear)) : lerp(0.7, 1, prog(t, T0(6), 0.8));
    // S5 sag demo: pull straight (red, strain) then release
    const pullK = t >= T0(5) && t < T0(6) ? prog(t, tPull - 0.4, 0.9, ease.inOut) * (1 - prog(t, tPull + 1.4, 0.8, ease.inOut)) : 0;
    os.sag = lerp(6, 0.35, pullK) + (pullK > 0.9 ? Math.sin(t * 50) * 0.05 : 0);
    cableMatOld.emissiveIntensity = 0.7 * pullK;
    cableMatOld.color.setHex(0x7f8790).lerp(new THREE.Color(0xd93a2a), pullK);
    // S7-S9 storm swing + twist; calm afterwards
    const storm = t >= T0(7) && t < T0(10);
    const amp = storm ? lerp(0.15, 0.6, prog(t, T0(7), D(7) + D(8), ease.inOut)) : 0;
    os.swing = storm ? amp * Math.sin((t - T0(7)) * 2.3) : 0;
    os.twist = storm && t >= T0(9) ? (Math.PI / 2) * prog(t, tTwist, 1.2, ease.inOut) * (0.92 + 0.08 * Math.sin(t * 9)) : 0;
    // S16 retract
    os.retract = t >= T0(16) ? prog(t, T0(16) + 0.4, D(16) - 0.6, ease.inOut) : 0;
    OLD.group.visible = oldOn;
    if (oldOn) OLD.update();
    oldBlocks.forEach(b => (b.visible = t >= T0(3) && t < T1(16)));
    blocks[1].visible = blocks[3].visible = t >= T0(10) || t < T0(1);

    // hikers crossing the old bridge (S6)
    oldWalk.forEach((p, i) => {
      p.visible = t >= T0(6) + 0.6 && t < T0(7);
      if (!p.visible) return;
      const u = 0.05 + 0.9 * (((p.userData.o + (t - T0(6)) * 0.05 * (i % 2 ? 1 : -1)) % 1 + 1) % 1);
      p.position.copy(OLD.deckAt(u)); p.position.y += Math.abs(Math.sin(t * 8 + i)) * 0.08; p.rotation.y = i % 2 ? 0 : Math.PI;
    });

    // ---- NEW bridge ----
    const ns = NEW.st;
    const newOn = t >= T0(10) || t < T0(1);
    ns.grow = t < T0(1) ? 1 : prog(t, T0(10) + 0.1, 2.0, ease.inOut);
    ns.deck = t < T0(1) ? 1 : prog(t, T0(10) + 1.0, 2.6, ease.linear);
    ns.wind = t < T0(1) ? 1 : t < T0(12) ? 0 : prog(t, T0(12) + 0.3, 2.4, ease.inOut);
    ns.swing = t >= T0(12) + 2.4 && t < T0(13) ? 0.015 * Math.sin(t * 9) : t >= T0(17) ? 0.004 * Math.sin(t * 2) : 0;
    NEW.group.visible = newOn;
    if (newOn) NEW.update();
    // hikers on the new bridge for the reveal
    newWalk.forEach((p, i) => {
      p.visible = t >= T0(17) && t < T0(18);
      if (!p.visible) return;
      const u = 0.08 + 0.84 * (((p.userData.o + (t - T0(17)) * 0.03 * (i % 2 ? 1 : -1)) % 1 + 1) % 1);
      p.position.copy(NEW.deckAt(u)); p.position.y += Math.abs(Math.sin(t * 8 + i)) * 0.08; p.rotation.y = i % 2 ? 0 : Math.PI;
    });

    // dimension rods
    { const a = OLD.deckAt(0.5); dim70.visible = t >= t70 - 0.3 && t < T0(7); setSeg(dim70, V(a.x + 2.5, WATER_Y, a.z), V(a.x + 2.5, lerp(WATER_Y + 0.1, a.y, prog(t, t70 - 0.3, 0.9, ease.out)), a.z), 0.4); }
    { const a = NEW.deckAt(0.5); dim100.visible = t >= t100b - 0.4 && t < T0(12); setSeg(dim100, V(a.x + 3, WATER_Y, a.z), V(a.x + 3, lerp(WATER_Y + 0.1, a.y, prog(t, t100b - 0.4, 1.0, ease.out)), a.z), 0.5); }
    { dimSpan.visible = t >= t170 - 0.2 && t < T0(12); const k = prog(t, t170 - 0.2, 1.0, ease.out); setSeg(dimSpan, V(-86.5, 104, 0), V(lerp(-86.3, 86.5, k), 104, 0), 0.4); }

    // wind streaks (S7-S9 and S12 second half)
    const windOn = (t >= T0(7) && t < T0(10)) || (t >= T0(12) + 2.2 && t < T0(13));
    windIM.visible = windOn;
    if (windOn) {
      for (let i = 0; i < windN; i++) {
        const [x, y, z0, v, ph] = windD[i];
        const z = 160 - (((z0 + t * 110 * v) % 300) + 300) % 300;
        const yy = t >= T0(12) ? y + 30 : y;
        _p.set(x + Math.sin(t * 2 + ph) * 2, yy + Math.sin(t * 3 + ph) * 1.5, z); _q.identity(); _M.compose(_p, _q, _s); windIM.setMatrixAt(i, _M);
      }
      windIM.instanceMatrix.needsUpdate = true;
    }

    // ---- helicopter ----
    let hp = null, load = null, rot = 0;
    if (t >= T0(4) && t < T0(5)) { hp = heliS4(prog(t, T0(4), D(4), ease.linear)); load = planks; }
    else if (t >= T0(13) && t < T0(14)) { hp = heliS13(prog(t, T0(13), D(13), ease.linear)); load = coil; }
    else if (t >= T0(16) && t < T0(17)) { const k = prog(t, T0(16) + 0.8, D(16) - 0.8, ease.in); hp = heliS16(k); load = coil; rot = 2.2; }
    heli.visible = !!hp; planks.visible = load === planks && !!hp; coil.visible = load === coil && !!hp; line.visible = !!hp;
    if (hp) {
      heli.position.copy(hp); heli.rotation.set(0, rot, -0.12 + Math.sin(t * 1.3) * 0.03); heli.userData.spin(t);
      const sw = Math.sin(t * 1.7) * 0.8;
      const lp = V(hp.x - 1.2 + sw, hp.y - 14, hp.z + Math.cos(t * 1.3) * 0.5);
      load.position.copy(lp); load.rotation.y = t * 0.3;
      setSeg(line, V(hp.x, hp.y - 1.6, hp.z), lp, 0.06);
    }

    // S14 crew on the old bridge + hoist
    crew.forEach((p, i) => { p.visible = t >= T0(14) && t < T0(15); if (!p.visible) return; p.position.copy(OLD.deckAt(p.userData.u)); p.position.y += Math.abs(Math.sin(t * 6 + i)) * 0.1; p.rotation.y = i % 2 ? 0.4 : Math.PI - 0.4; p.rotation.z = Math.sin(t * 5 + i) * 0.08; });
    hoist.visible = hoistLoad.visible = t >= T0(14) && t < T0(15);
    if (hoist.visible) {
      const a = OLD.deckAt(0.5, 1.0), b = NEW.deckAt(0.5 + 0.02, -0.2);
      b.set(a.x, b.y, a.z - 2);
      setSeg(hoist, a, b, 0.05);
      const k = ((t - T0(14)) * 0.45) % 1;
      hoistLoad.position.copy(a).lerp(b, k); hoistLoad.position.y -= 0.5; hoistLoad.rotation.y = Math.sin(t) * 0.2;
    }

    // ---- S15 Gus bungee ----
    let gOn = false;
    const R = NEW.railAt(GU, 1).add(V(0, 0.08, 0));
    const hatP = NEW.deckAt(GU_H).add(V(0, 2.28, 0));
    gusHiker.visible = t >= T0(15) && t < T0(16);
    if (gusHiker.visible) {
      gusHiker.position.copy(NEW.deckAt(GU_H)); gusHiker.rotation.y = -Math.PI / 2;
      const look = prog(t, T0(15) + 2.5, 0.3); gusHiker.rotation.z = -0.12 * look;
    }
    band.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(0.9);
      const u = t - T0(15);
      let p, rz = 0, flap = false;
      if (u < 0.7) { const k = ease.out(u / 0.7); p = V(R.x - 5 + 5 * k, R.y + 4 - 4 * k, R.z + 3 - 3 * k); flap = true; }
      else if (u < 1.3) { p = R.clone(); p.y += Math.abs(Math.sin(u * 9)) * 0.15; }
      else if (u < 2.1) { const k = (u - 1.3) / 0.8; p = V(R.x + 0.4 * k, R.y - 13 * Math.sin(k * Math.PI / 2), R.z + 0.6 * k); rz = -1.3 * Math.min(1, k * 3); }
      else if (u < 2.9) { const k = (u - 2.1) / 0.8; const lo = V(R.x + 0.4, R.y - 13, R.z + 0.6); p = lo.clone().lerp(hatP, k); p.y = lerp(lo.y, hatP.y, k) + 5 * Math.sin(k * Math.PI); rz = lerp(1.2, 0, k); flap = k > 0.6; }
      else { p = hatP.clone(); p.y += Math.max(0, 0.3 - (u - 2.9)) * 0.6; }
      gus.position.copy(p); gus.rotation.set(0, 0, rz); gus.userData.flap(t, flap);
      if (u >= 0.9) { band.visible = true; const tie = R.clone().add(V(-0.3, 0, 0)); setSeg(band, tie, p.clone().add(V(0, 0.7, 0)), u > 1.3 && u < 2.9 ? 0.05 : 0.07); }
    }
    bubAgain.position.copy(hatP).add(V(0.4, 1.5, 0.3)); vis(bubAgain, t, T0(15) + 3.0, T0(16)); if (bubAgain.visible) pop(bubAgain, t, T0(15) + 3.0);

    // ---- S18 Gus on the east anchor block ----
    if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(2.3);
      const k = prog(t, T0(18), 0.6, ease.out), u = t - T0(18);
      gus.position.set(GF.x + lerp(-5, 0, k), GF.y + lerp(4, 0, k) + Math.abs(Math.sin(t * 5)) * 0.3, GF.z);
      const cu = clamp((t - T0(18)) / 6), cx = lerp(GF.x - 14, GF.x + 3.0, cu), cz = lerp(GF.z + 12, GF.z + 9.3, cu);
      gus.rotation.set(0, Math.atan2(-(cz - GF.z), cx - GF.x) + 0.55 + Math.sin(t * 2.2) * 0.15, 0);
      gus.userData.flap(t, k < 0.98 || (u > 0.9 && (u % 0.9) < 0.6));
    }
    gus.visible = gOn;
    nxt.position.set(GF.x + 1.3, GF.y + 2.3, GF.z + 0.6); vis(nxt, t, T0(18) + 0.5, 1e9); if (nxt.visible) pop(nxt, t, T0(18) + 0.5);
  });
  const GF = V(89.6, 102.5, 0.6);

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.12, drift: 0.2 });
  const h4a = heliS4(0), h4b = heliS4(1), h13a = heliS13(0), h13b = heliS13(1);
  const R15 = NEW.railAt(GU, 1);
  const kEnd = (timing.duration - T0(18)) / 6, ext = (a, b) => a.map((v, i) => v + (b[i] - v) / kEnd);
  const fromF = [GF.x - 4.0, GF.y + 4.4, GF.z + 10.0], endF = [GF.x - 2.4, GF.y + 4.0, GF.z + 8.2];
  const lookF0 = [GF.x - 0.3, GF.y + 4.0, GF.z], lookF1 = [GF.x - 0.2, GF.y + 3.7, GF.z];
  dir
    // S0 hook: race up the gorge close to the west wall, rise to the hikers on the rim
    .add({ t0: 0, from: { pos: [-8, 12, 250], look: [-16, 18, 160] }, to: { pos: [-79.5, 106.5, 48.5], look: [-89, 102.6, 40] }, ease: ease.linear, push: 0, drift: 0 })
    // S1-S2 glacier era, then the glacier slides back and the lake appears
    .add({ t0: T0(1), from: { pos: [10, 68, 40], look: [-2, 62, 20] }, to: { pos: [42, 118, 150], look: [0, 40, -40] }, push: 0, drift: 0.5 })
    // S3 cables shoot across (old bridge)
    .add({ t0: T0(3), from: { pos: [-54, 72, 47], look: [0, 64, 40] }, to: { pos: [10, 70, 48], look: [55, 63, 40] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S4 track the helicopter
    .add({ t0: T0(4), from: { pos: [h4a.x - 4, 84, 64], look: [h4a.x, h4a.y - 6, 40] }, to: { pos: [h4b.x - 4, 80, 64], look: [h4b.x, h4b.y - 6, 40] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S5 sag demo
    .add({ t0: T0(5), from: { pos: [-24, 74, 60], look: [0, 67, 40] }, to: { pos: [8, 72, 58], look: [4, 67, 40] }, push: 0, drift: 0.4 })
    // S6 opened: oblique wide with dimension rod
    .add({ t0: T0(6), from: { pos: [36, 58, 84], look: [-2, 50, 40] }, to: { pos: [10, 64, 64], look: [-6, 54, 40] }, push: 0, drift: 0.5 })
    // S7-S8 storm: close on the swinging deck
    .add({ t0: T0(7), from: { pos: [-45, 73, 57], look: [-20, 64, 40] }, to: { pos: [40, 71, 56], look: [65, 64, 40] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S9 end-on view of the twist
    .add({ t0: T0(9), from: { pos: [56, 75, 47], look: [0, 65, 40] }, to: { pos: [18, 70, 50], look: [-14, 64, 40] }, push: 0, drift: 0.45 })
    // S10-S11 new bridge grows above, then drop down the 100 m
    .add({ t0: T0(10), from: { pos: [-28, 84, 46], look: [0, 100, 0] }, to: { pos: [22, 30, 82], look: [0, 55, 0] }, push: 0, drift: 0.3 })
    // S12 wind cables, from below the deck
    .add({ t0: T0(12), from: { pos: [-62, 80, 12], look: [-24, 96, 0] }, to: { pos: [15, 78, 12], look: [55, 94, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S13 helicopter with a main cable coil
    .add({ t0: T0(13), from: { pos: [h13a.x - 6, 126, 26], look: [h13a.x, h13a.y - 8, 0] }, to: { pos: [h13b.x - 6, 122, 26], look: [h13b.x, h13b.y - 8, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S14 crew on the old bridge
    .add({ t0: T0(14), from: { pos: [-14, 75, 50], look: [-3, 72, 40] }, to: { pos: [4, 76, 49], look: [6, 74, 40] }, push: 0, drift: 0.15 })
    // S15 Gus bungee, side view
    .add({ t0: T0(15), from: { pos: [R15.x - 2, R15.y - 3, 14], look: [R15.x + 0.5, R15.y - 5, 0] }, to: { pos: [R15.x + 1, R15.y - 3.5, 12.5], look: [R15.x + 0.8, R15.y - 5, 0] }, push: 0, drift: 0.12 })
    // S16 old bridge leaves for another valley
    .add({ t0: T0(16), from: { pos: [40, 78, 66], look: [0, 70, 40] }, to: { pos: [-20, 84, 62], look: [-50, 80, 30] }, ease: ease.linear, push: 0, drift: 0.4 })
    // S17 golden reveal sweep
    .add({ t0: T0(17), from: { pos: [56, 74, 30], look: [9, 99, 0] }, to: { pos: [4, 79, 35], look: [-38, 97, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S18 Gus on the anchor block, camera moves in
    .add({ t0: T0(18), from: { pos: [GF.x - 14, GF.y + 5.9, GF.z + 12], look: [GF.x - 0.4, GF.y + 5.1, GF.z] }, to: { pos: [GF.x + 3.0, GF.y + 4.8, GF.z + 9.3], look: [GF.x + 0.2, GF.y + 4.5, GF.z] }, ease: ease.linear, push: 0, drift: 0 });

  // hook roll + HUD labels locked to the camera
  const ap = dir.apply.bind(dir), _r = V(0, 0, 0), _u = V(0, 0, 0), _f = V(0, 0, 0);
  dir.apply = t => {
    const i = ap(t);
    if (t < T0(1)) {
      // hook: low fast swoop along the finished bridge (flash-forward), then swing round to the stranded hikers
      const tA = 3.0;
      if (t < tA) {
        const k = t / tA, u = lerp(0.985, 0.04, k), d = NEW.deckAt(u), u2 = Math.max(0, u - 0.09), d2 = NEW.deckAt(u2);
        camera.position.set(d.x, d.y + 1.9 + 0.6 * Math.sin(k * Math.PI), 3.0);
        camera.lookAt(d2.x, d2.y - 2.5, -2.2);
        camera.rotateZ(lerp(0.35, -0.35, k) + Math.sin(t * 7) * 0.05);
      } else {
        const k = ease.inOut(clamp((t - tA) / (T0(1) - tA))), d = NEW.deckAt(0.04);
        camera.position.set(lerp(d.x, -79.5, k), lerp(d.y + 1.9, 106.5, k), lerp(3.0, 48.5, k));
        camera.lookAt(lerp(d.x - 14, -89, k), lerp(d.y - 2.5, 102.6, k), lerp(-2.2, 40, k));
        camera.rotateZ(lerp(-0.35, 0, k));
      }
    } else camera.rotateZ(Math.sin(t * 2.7) * 0.03);
    if (t >= T0(7) && t < T0(10)) camera.rotateZ(Math.sin(t * 2.3) * 0.06);
    camera.updateMatrixWorld(true);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    const Dd = 3, halfW = Dd * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfH = halfW * 16 / 9;
    hud.forEach(h => {
      const on = t >= h.a && t < h.b; h.s.visible = on; if (!on) return;
      const k = prog(t, h.a, 0.4, ease.back), wh = h.hf * 2 * halfH;
      h.s.position.copy(camera.position).addScaledVector(_f, Dd).addScaledVector(_u, (0.5 - h.yf) * 2 * halfH);
      h.s.scale.set(wh * h.ar * Math.max(1e-3, k), wh * Math.max(1e-3, k), 1);
    });
    return i;
  };

  // punches on punchlines and numbers
  dir.punch([T0(2) + 2.2, t2004, t70, t120, t200, t90, t2009, t170, t100b, T0(12) + 1.0, t750, tSix, T0(15) + 2.1, T0(17) + 0.4].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(15) + 3.0, type: 'pop' }, { t: T0(18) + 0.5, type: 'pop' });
  sfx.push({ t: tPull + 1.5, type: 'thud' }, { t: tTwist + 1.1, type: 'thud' }, { t: T0(15) + 2.9, type: 'thud' }, { t: T0(10) + 3.4, type: 'ding' }, { t: T0(12) + 2.8, type: 'ding' }, { t: T1(14) - 0.3, type: 'ding' });

  // ---------------- camera safety + framing checks ----------------
  {
    const update = t => updaters.forEach(f => f(t));
    const bad = [];
    for (let t = 0; t < timing.duration; t += 0.1) {
      update(t); dir.apply(t);
      const p = camera.position;
      let why = '';
      if (p.y < H(p.x, p.z) + 1.5) why = `terrain (${(p.y - H(p.x, p.z)).toFixed(2)})`;
      else if (p.y < WATER_Y + 1) why = 'water';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('CAMERA CLIP ' + bad.join(' '));
    dir.shots.forEach((s, i) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear([ter.near], e.pos, e.look, 2)) console.error(`trift: shot ${i} blocked by terrain`, JSON.stringify(e.pos)); });
  }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

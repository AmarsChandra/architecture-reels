// Piano House, Huainan — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 1, far: 600 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- new district ----------------
  kit.plane(scene, [3000, 3000], 0xc9d3b4, [0, -0.02, 0]);
  kit.plane(scene, [130, 110], 0xd9d4c8, [20, 0.0, -8]);
  for (let k = -6; k <= 6; k++) { kit.box(scene, [0.15, 0.02, 110], 0xc8c2b4, [20 + k * 10, 0.01, -8]); kit.box(scene, [130, 0.02, 0.15], 0xc8c2b4, [20, 0.01, -8 + k * 9]); }
  kit.plane(scene, [3000, 16], 0x3b4046, [0, 0.01, 56]);
  for (let x = -1500; x < 1500; x += 10) kit.box(scene, [4.5, 0.02, 0.3], 0xffffff, [x, 0.02, 56]);
  kit.plane(scene, [16, 3000], 0x3b4046, [-58, 0.01, 0]);
  kit.city(scene, [-320, -320, 320, -80], { seed: 61, minH: 10, maxH: 70, cell: 34, fill: 0.55 });
  kit.city(scene, [-320, 72, 320, 320], { seed: 62, minH: 10, maxH: 60, cell: 34, fill: 0.5 });
  kit.city(scene, [100, -80, 320, 72], { seed: 63, minH: 10, maxH: 60, cell: 34, fill: 0.5 });
  kit.city(scene, [-320, -80, -80, 72], { seed: 64, minH: 10, maxH: 60, cell: 34, fill: 0.5 });
  for (const [x, z, r] of [[-110, -110, 0.3], [140, 40, 2.2], [-40, 120, 1.0], [130, -120, 4]]) { const c = kit.crane(scene, [x, z], 60); }
  for (let n = 0; n < 30; n++) { const a = n * 0.71; kit.tree(scene, [20 + Math.cos(a) * (70 + (n % 3) * 4), 0, -8 + Math.sin(a) * (58 + (n % 3) * 3)], 1.6); }
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData.n = n; cars.push(c); }
  on(t => cars.forEach(c => { const n = c.userData.n, d = n % 2 ? -1 : 1, sp = t < T0(4) ? 22 : 8; c.position.set(d * (-150 + ((n * 31 + t * sp) % 300)), 0, 56 + (d > 0 ? 3.5 : -3.5)); }));

  // ---------------- S1 glass box ----------------
  const box = new THREE.Group(); box.position.set(17, 0, -24); scene.add(box); box.visible = false;
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1, depthWrite: false });
  const gb = new THREE.Mesh(new THREE.BoxGeometry(36, 12, 30), glassM); gb.position.y = 6; box.add(gb);
  kit.box(box, [36.4, 0.6, 30.4], 0x8a949c, [0, 12, 0]);
  for (const [x, z] of [[-18, -15], [18, -15], [-18, 15], [18, 15]]) kit.box(box, [0.5, 12, 0.5], 0x8a949c, [x, 0, z]);
  for (let n = 0; n < 40; n++) kit.box(box, [1.6, 0.6 + (n * 37 % 9) * 0.35, 1.6], 0xf2efe6, [-14 + (n % 8) * 4, 1, -11 + Math.floor(n / 8) * 5]);
  const boringLbl = L('BORING', [17, 18, -10], 6, { color: '#c9c9c9' });
  const weed = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), new THREE.MeshStandardMaterial({ color: 0x9a7b4f, wireframe: true })); weed.visible = false; scene.add(weed);

  // ---------------- the piano ----------------
  const shp = new THREE.Shape();
  shp.moveTo(0, 0); shp.lineTo(34, 0); shp.lineTo(34, 8); shp.bezierCurveTo(33, 20, 22, 24, 20, 36); shp.bezierCurveTo(18.5, 46, 14, 52, 7, 52); shp.lineTo(0, 52); shp.lineTo(0, 0);
  const bodyGeo = new THREE.ExtrudeGeometry(shp, { depth: 9, bevelEnabled: false }); bodyGeo.rotateX(-Math.PI / 2);
  const piano = new THREE.Group(); scene.add(piano);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.25, metalness: 0.2 })); body.position.y = 3; body.castShadow = true; body.receiveShadow = true; piano.add(body);
  // striped "keys" skin
  const kC = document.createElement('canvas'); kC.width = 64; kC.height = 64; const kg = kC.getContext('2d');
  kg.fillStyle = '#f6f4ee'; kg.fillRect(0, 0, 64, 64); kg.fillStyle = '#15171b'; kg.fillRect(0, 0, 3, 64); kg.fillRect(36, 0, 22, 38);
  const kT = new THREE.CanvasTexture(kC); kT.colorSpace = THREE.SRGBColorSpace; kT.wrapS = kT.wrapT = THREE.RepeatWrapping; kT.repeat.set(1 / 2.6, 1 / 9);
  const skinM = new THREE.MeshStandardMaterial({ map: kT, roughness: 0.4 });
  const skin = new THREE.Mesh(bodyGeo, [new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.25 }), skinM]); const SK = 1.006;
  skin.scale.set(SK, 1, SK); skin.position.set(17 * (1 - SK), 3, -26 * (1 - SK)); piano.add(skin);
  const plinth = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 3, bevelEnabled: false }).rotateX(-Math.PI / 2), kit.mat(0xe9e6df)); plinth.scale.set(1.04, 1, 1.04); plinth.position.set(-17 * 0.04, 0, 26 * 0.04); plinth.receiveShadow = true; piano.add(plinth);
  const lid = new THREE.Group(); lid.position.set(0, 12, 0); piano.add(lid);
  const lidGeo = new THREE.ExtrudeGeometry(shp, { depth: 0.6, bevelEnabled: false }); lidGeo.rotateX(-Math.PI / 2);
  const lidM = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ color: 0x0f1013, roughness: 0.2, metalness: 0.3 })); lidM.castShadow = true; lid.add(lidM);
  const prop = kit.box(piano, [0.5, 1, 0.5], 0x2b2d33, [30, 12, -14], { unique: true }); prop.visible = false;
  // keyboard on the front
  const kb = new THREE.Group(); kb.position.set(0, 3, 0); piano.add(kb);
  kit.box(kb, [34, 4, 6], 0x15171b, [17, 0, 3]);
  const keys = []; for (let k = 0; k < 22; k++) { const m = kit.box(kb, [1.42, 0.8, 5], 0xfbfaf5, [1.0 + k * 1.5 + 0.7, 4, 3.4]); keys.push(m); if ([0, 1, 3, 4, 5].includes(k % 7) && k < 21) kit.box(kb, [0.8, 0.6, 3], 0x0b0c0f, [1.0 + k * 1.5 + 1.45, 4.8, 2.4]); }
  kit.box(kb, [34, 2.4, 0.8], 0x15171b, [17, 4, 0.3]);
  // model city on top, shown in the finale
  const model = new THREE.Group(); model.position.set(0, 12.05, 0); piano.add(model); model.visible = false;
  const modelM = new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc94a, emissiveIntensity: 0.2 });
  for (let n = 0; n < 60; n++) { const x = 3 + (n % 10) * 2.6, z = -(4 + Math.floor(n / 10) * 4.5); if (!shpContains(x, -z)) continue; kit.box(model, [1.4, 0.6 + (n * 29 % 7) * 0.4, 1.4], 0, [x, 0, z], { material: modelM }); }
  function shpContains(x, y) { return y < 50 && x < (y < 8 ? 33 : y < 36 ? 33 - (y - 8) * 0.45 : 20 - (y - 36) * 0.8) && x > 1; }
  const tiny = new THREE.Group(); tiny.position.set(52, 0.9, 30); scene.add(tiny);
  const tinyP = piano.clone(true); tinyP.scale.setScalar(1 / 50); tiny.add(tinyP);
  kit.box(tiny, [1.4, 0.9, 1.4], 0xd8d2c4, [0.35, -0.9, -0.5]);
  const x50 = L('× 50', [44, 26, 6], 9, { color: '#ffd23a' }), realLbl = L('REAL PIANO', [52.4, 2.6, 30], 0.45);
  const studentLbl = L('STUDENTS!', [17, 24, 8], 5);
  const keysLbl = L('KEYS', [40, 6, 2], 4), lidLbl = L('LID = ROOF', [14, 30, -14], 5);
  const qLbl = L('?', [17, 20, 6], 10, { color: '#ffd23a' });
  const walkers = []; for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, 0, 0], 1.3); p.visible = false; walkers.push(p); }
  // S8 stair poking out of the lid
  const stair = new THREE.Group(); stair.position.set(16, 3, -22); scene.add(stair); stair.visible = false;
  for (let k = 0; k < 14; k++) kit.box(stair, [5, 0.6, 1.6], 0xd9a441, [0, k * 1.6, -k * 1.4]);
  const xStair = L('✕', [16, 30, -30], 14, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- the violin ----------------
  const pts = [[0, 0], [1, 4], [3, 6.4], [6, 7], [9, 6.3], [11, 4.8], [13, 4.4], [15, 4.8], [17, 5.6], [20, 6], [23, 5.4], [25.3, 3.5], [26, 1.5], [40, 1.2], [40.5, 0]];
  const vShape = new THREE.Shape(); vShape.moveTo(0, 0); pts.forEach(([u, w]) => vShape.lineTo(w, u)); [...pts].reverse().forEach(([u, w]) => vShape.lineTo(-w, u));
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: 3.2, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 2 }); vGeo.translate(0, 0, -1.6);
  const vBase = V3(52, 0, 4);
  const violin = new THREE.Group(); violin.position.copy(vBase); scene.add(violin); violin.visible = false;
  const vInner = new THREE.Group(); violin.add(vInner);
  const vGlass = new THREE.Mesh(vGeo, new THREE.MeshStandardMaterial({ color: 0x9fd2ef, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.2, depthWrite: false })); vInner.add(vGlass);
  const vEdge = new THREE.LineSegments(new THREE.EdgesGeometry(vGeo, 30), new THREE.LineBasicMaterial({ color: 0x3c6e8f })); vInner.add(vEdge);
  const scroll = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.55, 8, 20), kit.mat(0x7fb5d6)); scroll.position.set(0, 42, 0); scroll.rotation.y = Math.PI / 2; vInner.add(scroll);
  for (const x of [-0.75, -0.25, 0.25, 0.75]) kit.rod(vInner, [x, 4, 1.9], [x, 40, 1.9], 0.08, 0xeeeeee);
  kit.box(vInner, [4, 1.6, 0.4], 0x8b5a2b, [0, 9.4, 1.8]);
  for (const sx of [-1, 1]) kit.box(vInner, [0.4, 5, 0.2], 0x24323d, [sx * 2.6, 9.5, 1.75]);
  const esc = new THREE.Group(); vInner.add(esc);
  kit.box(esc, [3.4, 30, 0.5], 0x40464f, [0, 2, -0.6]);
  for (let k = 0; k < 18; k++) kit.box(esc, [3.2, 0.25, 0.8], 0x9aa3ab, [0, 2 + k * 1.7, -0.1]);
  const riders = []; for (let n = 0; n < 6; n++) { const p = kit.person(vInner, [0, 0, 0], 0.9); p.visible = false; riders.push(p); }
  const vLbl = L('GLASS VIOLIN', [62, 34, 6], 5), entLbl = L('ENTRANCE', [64, 6, 10], 3, { color: '#ffd23a' });
  const xFlat = L('✕', [52, 10, 30], 14, { color: '#ff4a2e', stroke: '#ffffff' }), hogLbl = L('NO PLAZA LEFT', [52, 20, 34], 5);
  const crowd2 = []; for (let n = 0; n < 14; n++) { const p = kit.person(scene, [0, 0, 0], 1.3); p.visible = false; crowd2.push(p); }

  // Gus, finale
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const plinkB = B('plink?', [0, 0, 0], 1.6), owB = B('Ow.', [0, 0, 0], 1.6), nextB = B('Next?', [0, 0, 0], 2.2);
  const stars = []; for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), new THREE.MeshBasicMaterial({ color: 0xffd23a })); m.visible = false; scene.add(m); stars.push(m); }
  const lbl2007 = L('2007', [17, 36, -20], 10), planLbl = L('CITY PLANS INSIDE', [17, 27, -20], 4.4, { color: '#ffd23a' });
  const fw = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 5), new THREE.MeshBasicMaterial({ color: [0xff5a3c, 0xffd23a, 0x6fd3ff, 0xb6ff7a][n % 4] })); m.visible = false; m.userData.d = V3(Math.cos(n * 2.4) * Math.sin(n * 0.77 + 0.4), Math.cos(n * 0.77 + 0.4), Math.sin(n * 2.4) * Math.sin(n * 0.77 + 0.4)); scene.add(m); fw.push(m); }
  const title = L('PIANO HOUSE', [0, 0, 0], 3.4), sub = L('Huainan, China · 2007', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const LEAN = 0.62;
  const scrollWorld = () => { violin.updateMatrixWorld(true); return vInner.localToWorld(V3(0, 43.8, 0)); };
  on(t => {
    sun.target.position.set(17, 0, -20); sun.position.set(-90, 190, 150);
    setGolden(prog(t, T0(17) - 0.2, 1.6));
    // glass box (S1-S4)
    box.visible = t >= T0(1) && t < T0(4) + 1.2;
    if (box.visible) { const up = prog(t, T0(1) + 0.1, 1.2, ease.out), dn = prog(t, T0(4) + 0.3, 0.9, ease.in); box.scale.set(1 - dn * 0.9, Math.max(0.01, up * (1 - dn)), 1 - dn * 0.9); }
    show(boringLbl, t, T0(3) + 1.0, T0(4));
    weed.visible = t >= T0(3) && t < T0(4); if (weed.visible) { const u = t - T0(3); weed.position.set(-40 + u * 16, 1.4 + Math.abs(Math.sin(u * 5)) * 1.2, 34); weed.rotation.z = -u * 6; }
    // piano appears S4
    const pk = t < T0(4) ? 0 : prog(t, T0(4) + 0.8, 1.4, ease.back);
    piano.visible = pk > 0.01; piano.scale.set(1, Math.max(0.01, pk), 1);
    show(studentLbl, t, T0(4) + 0.6, T0(5));
    tiny.visible = t >= T0(5) && t < T0(6); show(x50, t, T0(5) + 0.9, T0(6)); show(realLbl, t, T0(5) + 0.1, T0(6));
    // lid + stripes (S6)
    const lk = t < T0(6) ? 0 : prog(t, T0(6) + 0.2, 1.4, ease.inOut);
    lid.rotation.z = 0.42 * lk; prop.visible = lk > 0.3; prop.scale.set(1, 12 + 34 * Math.sin(0.42 * lk) * 0.85, 1); prop.position.y = 12 - (12 + 34 * Math.sin(0.42 * lk) * 0.85) / 2 + 6;
    const sk = t < T0(6) ? 0 : prog(t, T0(6) + 2.0, 1.4, ease.inOut); skin.visible = sk > 0.01; skin.scale.y = Math.max(0.01, sk);
    show(lidLbl, t, T0(6) + 1.0, T0(6) + 2.6); show(keysLbl, t, T0(6) + 2.6, T0(7));
    // S7 walkers bump the wall
    walkers.forEach((p, n) => { p.visible = t >= T0(7) && t < T0(8); if (!p.visible) return; const u = ((t - T0(7)) * 0.7 + n * 0.13) % 1, z = 14 - 6 * Math.sin(Math.min(u, 1) * Math.PI);
      p.position.set(4 + n * 4, 0, z + 0.6); p.rotation.y = Math.PI; p.rotation.x = u > 0.45 && u < 0.6 ? -0.4 : 0; });
    show(qLbl, t, T0(7) + 1.2, T0(8));
    stair.visible = t >= T0(8) && t < T0(9); if (stair.visible) stair.scale.set(1, Math.max(0.01, prog(t, T0(8) + 0.1, 0.9, ease.back)), 1);
    show(xStair, t, T0(8) + 1.2, T0(9));
    // violin
    violin.visible = t >= T0(9);
    const grow = prog(t, T0(9) + 0.2, 1.4, ease.back); vInner.scale.set(Math.max(0.01, Math.min(1, grow + 0.3)), Math.max(0.01, grow), Math.max(0.01, grow));
    const flat = t < T0(11) ? 0 : t < T0(12) ? prog(t, T0(11) + 0.3, 1.4, ease.inOut) : 1 - prog(t, T0(12) + 0.2, 1.8, ease.inOut);
    violin.rotation.set(-1.52 * flat, 0, LEAN * (1 - flat));
    show(vLbl, t, T0(9) + 1.6, T0(10)); show(entLbl, t, T0(10) + 0.3, T0(11));
    riders.forEach((p, n) => { p.visible = t >= T0(10) && t < T0(11); if (!p.visible) return; const u = ((t - T0(10)) * 0.22 + n / 6) % 1; p.position.set(0, 2.5 + u * 28, 0.6); p.rotation.y = 0; });
    show(xFlat, t, T0(11) + 1.9, T0(12)); show(hogLbl, t, T0(11) + 2.4, T0(12));
    crowd2.forEach((p, n) => { p.visible = t >= T0(11) + 1.2 && t < T0(12) + 0.6; if (!p.visible) return; p.position.set(40 + (n % 7) * 4 + (n > 6 ? 2 : 0), 0, n > 6 ? 55 : 8.5); p.rotation.y = Math.sin(t * 6 + n) * 0.6; });
    // Gus
    gus.visible = false; stars.forEach(s => s.visible = false);
    const keyX = k => 1.0 + k * 1.5 + 0.7, keyTop = 3 + 4.8;
    if (t < T0(1)) { gus.visible = true; const k = prog(t, 0, D(0), ease.inOut); gus.position.set(lerp(-26, 10, k), lerp(5, 20, k) + Math.sin(t * 3) * 1, lerp(44, 40, k)); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, true); }
    else if (t >= T0(5) && t < T0(6)) { gus.visible = true; gus.scale.setScalar(0.5); gus.position.set(53.6, 0.9, 30.4); gus.rotation.set(0, Math.PI + 0.7, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(16)) { gus.visible = true; gus.scale.setScalar(1.3);
      if (t < T0(14)) { const k = prog(t, T0(13), 0.9, ease.out); gus.position.set(lerp(22, keyX(3), k), lerp(22, keyTop, k), lerp(30, 3.6, k)); gus.rotation.set(0, 0.1, 0); gus.userData.flap(t, k < 0.98); }
      else if (t < T0(15)) { const u = (t - T0(14)) / D(14), kk = Math.floor(lerp(3, 17, u)), f = (lerp(3, 17, u)) % 1; gus.position.set(lerp(keyX(kk), keyX(kk + 1), f), keyTop + Math.sin(f * Math.PI) * 1.4, 3.6); gus.rotation.set(0, 0, 0); gus.userData.flap(t, f > 0.2 && f < 0.8); }
      else { const u = t - T0(15), bonk = prog(u, 0.4, 0.3, ease.out); gus.position.set(keyX(17) + 1.5 * bonk - 0.4 * Math.max(0, bonk - 0.8), keyTop + Math.max(0, Math.sin(Math.min(u, 0.7) / 0.7 * Math.PI)) * 2.0, 3.6); gus.rotation.set(0, 0, -0.5 * prog(u, 0.6, 0.3)); gus.userData.flap(t, false);
        if (u > 0.8) stars.forEach((s, n) => { s.visible = true; const a = t * 4 + n * 1.26; s.position.set(gus.position.x + Math.cos(a) * 1.1, gus.position.y + 2.4, gus.position.z + Math.sin(a) * 1.1); s.rotation.y = t * 5; }); } }
    else if (t >= T0(18) - 0.3) { gus.visible = true; gus.scale.setScalar(1.3); const tip = scrollWorld(), k = prog(t, T0(18) - 0.3, 1.0, ease.out); gus.position.copy(tip).add(V3(lerp(-8, 0, k), lerp(6, 0, k), lerp(8, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); }
    plinkB.position.copy(gus.position).add(V3(0.4, 2.6, 0.4)); show(plinkB, t, T0(14) + 0.6, T0(15));
    owB.position.copy(gus.position).add(V3(0.4, 3.2, 0.4)); show(owB, t, T0(15) + 1.4, T0(16));
    nextB.position.copy(gus.position).add(V3(0.4, 3.0, 0.4)); show(nextB, t, T0(18) + 0.6, 1e9);
    // finale
    model.visible = t >= T0(16) - 0.2; modelM.emissiveIntensity = 0.2 + 0.8 * prog(t, T0(16) + 1.6, 1.2);
    show(lbl2007, t, T0(16) + 0.8, T0(17)); show(planLbl, t, T0(16) + 2.4, T0(17));
    fw.forEach((m, n) => { const burst = Math.floor(n / 20), t0 = T0(16) + 1.0 + burst * 1.8, u = t - t0; m.visible = u > 0 && u < 1.6 && t < T0(17); if (!m.visible) return;
      const c = V3(burst ? 45 : -10, 46, -30); m.position.copy(c).addScaledVector(m.userData.d, 14 * (1 - Math.exp(-u * 3))); m.position.y -= u * u * 2; m.scale.setScalar(1 - u / 1.6); });
  });

  // ---------------- camera ----------------
  const C = [20, 0, -16];
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [-4, 0, 28], radius: 18, radius2: 70, height: 3, height2: 26, a0: -2.2, a1: 0.5, lookY: 7 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: C, radius: 70, radius2: 38, height: 26, height2: 10, a0: 1.2, a1: -0.6, lookY: 6 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [62, 22, 52], look: [17, 6, -20] }, to: { pos: [24, 6, 12], look: [17, 6, -20] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [-40, 3, 51], look: [10, 4, 0] }, to: { pos: [-8, 5, 49], look: [17, 6, -16] }, push: 0, drift: 0.3 })
    .add({ t0: T0(4), orbit: { center: C, radius: 80, radius2: 42, height: 36, height2: 16, a0: -1.1, a1: 0.8, lookY: 8 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [53.6, 1.6, 33.5], look: [52.4, 1.1, 29.8] }, to: { pos: [96, 26, 84], look: [26, 8, -16] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(6), orbit: { center: C, radius: 70, radius2: 38, height: 34, height2: 26, a0: 1.0, a1: -0.9, lookY: 10 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [-6, 3, 34], look: [17, 4, 0] }, to: { pos: [26, 4, 20], look: [16, 5, 2] }, push: 0, drift: 0.3 })
    .add({ t0: T0(8), orbit: { center: C, radius: 80, radius2: 58, height: 44, height2: 34, a0: -0.5, a1: 0.5, lookY: 16 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [104, 8, 66], look: [44, 18, 4] }, to: { pos: [70, 22, 44], look: [42, 20, 4] }, push: 0 })
    .add({ t0: T0(10), from: { pos: [76, 4, 34], look: [50, 8, 4] }, to: { pos: [54, 22, 26], look: [40, 24, 4] }, push: 0 })
    .add({ t0: T0(11), from: { pos: [28, 30, 70], look: [52, 2, 26] }, to: { pos: [78, 22, 62], look: [52, 3, 26] }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [36, 0, -4], radius: 92, radius2: 66, height: 20, height2: 32, a0: 0.8, a1: -0.2, lookY: 16 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [34, 22, 44], look: [10, 8, 3] }, to: { pos: [9, 10, 13], look: [6, 8.2, 3.6] }, push: 0 })
    .add({ t0: T0(14), from: { pos: [4, 10.5, 13], look: [7, 8.4, 3.6] }, to: { pos: [26, 10.5, 13], look: [26, 8.4, 3.6] }, push: 0 })
    .add({ t0: T0(15), from: { pos: [35, 10, 14], look: [28, 8.8, 3.6] }, to: { pos: [31, 9.6, 9], look: [28, 8.8, 3.6] }, push: 0 })
    .add({ t0: T0(16), orbit: { center: C, radius: 96, radius2: 70, height: 40, height2: 56, a0: -0.6, a1: 0.4, lookY: 14 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [26, 0, -12], radius: 100, radius2: 84, height: 30, height2: 40, a0: 0.6, a1: -0.3, lookY: 14 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 10, radius2: 7, height: 3, height2: 2, a0: 0.2, a1: 1.6, lookY: 0.8 }, push: 0 });
  // last shot is centred on the violin scroll, which depends on the violin pose: patch it once the scene is set up
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) {
      if (t >= T0(18)) { const tip = scrollWorld(); const k = prog(t, T0(18), D(18)), a = lerp(0.2, 1.6, k), r = lerp(14, 10, k), h = lerp(3, 2, k);
        camera.position.set(tip.x + Math.sin(a) * r, tip.y + h, tip.z + Math.cos(a) * r); camera.lookAt(tip.x, tip.y + 0.8, tip.z); camera.updateMatrixWorld(); return; }
      dir.apply(t);
      if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
        title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 0.8, at(/^[Ff]ifty/), T0(8) + 1.2, T0(9) + 0.3, T0(11) + 1.9, T0(15) + 0.7, at(/^2007/), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 1.0, T0(4) + 0.6, T0(5) + 0.9, T0(6) + 1.0, T0(6) + 2.6, T0(7) + 1.2, T0(8) + 1.2, T0(9) + 1.6, T0(10) + 0.3, T0(11) + 1.9, T0(14) + 0.6, T0(15) + 1.4, T0(16) + 0.8, T0(16) + 2.4, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 8; k++) sfx.push({ t: T0(14) + 0.2 + k * D(14) / 8, type: 'pop' });
  sfx.push({ t: T0(4) + 1.6, type: 'thud' }, { t: T0(15) + 0.7, type: 'thud' }, { t: T0(16) + 1.0, type: 'ding' }, { t: T0(16) + 2.8, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

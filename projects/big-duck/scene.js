// The Big Duck, Long Island — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- farmland ----------------
  kit.plane(scene, [3000, 3000], 0xa9c97a, [0, -0.02, 0]);
  kit.plane(scene, [3000, 10], 0x3b4046, [0, 0.0, 20]);
  for (let x = -1500; x < 1500; x += 8) kit.box(scene, [3.5, 0.02, 0.25], 0xf2c230, [x, 0.01, 20]);
  for (let k = 0; k < 8; k++) kit.plane(scene, [26, 120], k % 2 ? 0x8fb35f : 0xb9a46a, [-110 + k * 28, 0.005, -80]);
  const pad1 = kit.box(scene, [26, 0.3, 16], 0xc9c3b4, [0, 0, 0]), pad2 = kit.box(scene, [26, 0.3, 16], 0xc9c3b4, [50, 0, 0]);
  for (let n = 0; n < 30; n++) { const x = -100 + ((n * 53) % 200), z = 34 + ((n * 29) % 30); kit.tree(scene, [x, 0, z], 2 + (n % 3) * 0.6); }
  for (let n = 0; n < 12; n++) kit.tree(scene, [-60 + n * 14, 0, -24 - (n % 2) * 6], 2.4);
  // pen of little ducks
  for (const [x, z] of [[-28, 4], [-12, 4], [-28, 12], [-12, 12]]) kit.box(scene, [0.3, 1.2, 0.3], 0xf4f1ea, [x, 0, z]);
  kit.box(scene, [16, 0.15, 0.1], 0xf4f1ea, [-20, 0.9, 12]); kit.box(scene, [16, 0.15, 0.1], 0xf4f1ea, [-20, 0.9, 4]); kit.box(scene, [0.1, 0.15, 8], 0xf4f1ea, [-28, 0.9, 8]); kit.box(scene, [0.1, 0.15, 8], 0xf4f1ea, [-12, 0.9, 8]);
  const cars = []; for (let n = 0; n < 9; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData = { n, x: -120 + n * 27 }; cars.push(c); }
  let lastT = 0;
  on(t => { const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t; const sp = t < T0(4) ? 30 : 12;
    cars.forEach(c => { const n = c.userData.n, d = n % 2 ? -1 : 1; c.userData.x += d * sp * dt; if (c.userData.x > 130) c.userData.x -= 260; if (c.userData.x < -130) c.userData.x += 260; c.position.set(c.userData.x, 0, 20 + (d > 0 ? 2.5 : -2.5)); }); });

  // ---------------- duck builder ----------------
  const white = new THREE.MeshStandardMaterial({ color: 0xf7f5ee, roughness: 0.6 });
  const beakM = new THREE.MeshStandardMaterial({ color: 0xf0a531, roughness: 0.5 });
  function makeDuck(parent, s) {
    const g = new THREE.Group(); parent.add(g);
    const sph = (r, pos, sc, m = white) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), m); o.position.set(...pos); o.scale.set(...sc); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    sph(1, [-1, 4.8, 0], [9, 4.6, 5.2]);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5, 18), white); tail.position.set(-9.6, 7, 0); tail.rotation.z = 0.95; tail.castShadow = true; g.add(tail);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.6, 5, 20), white); neck.position.set(6.4, 9, 0); neck.rotation.z = -0.25; neck.castShadow = true; g.add(neck);
    sph(2.8, [8, 12.2, 0], [1.1, 1, 1]);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.7, 2.0), beakM); bk.position.set(11.2, 11.7, 0); bk.castShadow = true; g.add(bk);
    const bk2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 1.8), beakM); bk2.position.set(11.0, 11.15, 0); g.add(bk2);
    for (const sz of [-1, 1]) { const w = sph(1, [-1.5, 5.6, sz * 4.4], [5.6, 2.4, 1.2]); w.rotation.z = 0.12; }
    g.scale.setScalar(s); return g;
  }
  const duck = new THREE.Group(); scene.add(duck); duck.visible = false;
  const duckBody = makeDuck(duck, 1);
  const eyeM = new THREE.MeshStandardMaterial({ color: 0xf7f5ee, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const eyes = [-1, 1].map(sz => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 18), eyeM); m.rotation.x = Math.PI / 2; m.position.set(9.0, 12.9, sz * 2.75); duck.add(m); return m; });
  const doorPivot = new THREE.Group(); doorPivot.position.set(7.55, 0.3, -1.1); doorPivot.rotation.y = 0; duck.add(doorPivot);
  const door = kit.box(doorPivot, [0.25, 3.6, 2.2], 0x8b5a2b, [0, 0, 1.1]);
  const doorHole = kit.box(duck, [0.2, 3.6, 2.2], 0x3a2416, [7.5, 0.3, 0]);
  const counter = new THREE.Group(); counter.position.set(10, 0.3, 0); duck.add(counter); counter.visible = false;
  kit.box(counter, [1.4, 1.2, 3.4], 0x8b5a2b, [0, 0, 0]);
  for (let k = 0; k < 6; k++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), kit.mat(0xfff3dc)); e.scale.y = 1.3; e.position.set(-0.3 + (k % 2) * 0.5, 1.45, -1.2 + Math.floor(k / 2) * 1.2); counter.add(e); }
  const shopLbl = L('SHOP INSIDE', [12, 5.5, 2], 1.6, { color: '#ffd23a' });
  // little ducks
  const babies = []; for (let n = 0; n < 9; n++) { const g = makeDuck(scene, 0.07); babies.push(g); g.userData.n = n; }
  on(t => babies.forEach(g => { const n = g.userData.n; g.visible = t < T0(4) + 0.5; g.position.set(-20 + Math.sin(t * 0.7 + n * 2.1) * 6, 0, 8 + Math.cos(t * 0.5 + n * 1.3) * 3); g.rotation.y = -(t * 0.7 + n * 2.1); g.rotation.z = Math.sin(t * 9 + n) * 0.08; }));

  // ---------------- shed + sign (S1-S4) ----------------
  const shed = new THREE.Group(); scene.add(shed); shed.visible = false;
  kit.box(shed, [7, 4, 5], 0x9a6a44, [0, 0.3, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 7.4, 3, 1), kit.mat(0x6b3f2a)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6 + Math.PI / 2; roof.scale.set(1, 1, 0.55); roof.position.y = 5.1; shed.add(roof);
  kit.box(shed, [1.4, 2.6, 0.2], 0x4a3020, [1.4, 0.3, 2.55]);
  const sC = document.createElement('canvas'); sC.width = 256; sC.height = 96; const sg = sC.getContext('2d'); sg.fillStyle = '#fffaf0'; sg.fillRect(0, 0, 256, 96); sg.fillStyle = '#2b2b2b'; sg.font = '900 64px sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('DUCKS', 128, 52);
  const sT = new THREE.CanvasTexture(sC); sT.colorSpace = THREE.SRGBColorSpace;
  kit.box(shed, [0.2, 3, 0.2], 0x6b4a2e, [5.6, 0, 5.2]);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshBasicMaterial({ map: sT })); sign.position.set(5.6, 3.2, 5.32); shed.add(sign);
  const tinyLbl = L('TOO SMALL', [3, 7, 8], 1.8, { color: '#ff6a4a' });
  const puffs = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); m.visible = false; m.userData.d = V3(Math.cos(n * 0.52), 0.4 + (n % 3) * 0.3, Math.sin(n * 0.52)); scene.add(m); puffs.push(m); }

  // ---------------- labels / props ----------------
  const barL = kit.box(scene, [1, 0.3, 0.3], 0xffd23a, [0, 0.4, 7], { unique: true, center: true }), barH = kit.box(scene, [0.3, 1, 0.3], 0xffd23a, [-12, 0.3, 6], { unique: true });
  const lbl30 = L('30 FT', [0, 2.4, 8], 2.2), lbl20 = L('20 FT', [-14.4, 13, 6], 2.2);
  const qDoor = L('?', [2, 6, 9], 4, { color: '#ffd23a' }), qEye = L('?', [11, 16, 4], 3, { color: '#ffd23a' });
  const walkers = []; for (let n = 0; n < 5; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; walkers.push(p); }
  const modelT = kit.car(scene, [0, 0, 0], 0x1b1b1b, 0); modelT.visible = false;
  const lights = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); m.visible = false; scene.add(m); return m; });
  const mtLbl = L('MODEL T TAILLIGHTS', [14, 7, 16], 1.8, { color: '#ff8a7a' });
  const lbl1931 = L('1931', [0, 19, 4], 4.4), lbl1937 = L('1937', [0, 0, 0], 4.4);
  const buyers = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; const box = kit.box(p, [0.5, 0.3, 0.35], 0xfff3dc, [0.35, 0.9, 0]); buyers.push(p); }
  const trailer = new THREE.Group(); scene.add(trailer); trailer.visible = false;
  kit.box(trailer, [24, 0.8, 9], 0x40464f, [0, 0.6, 0]); for (const x of [-9, -5, 5, 9]) for (const z of [-4.6, 4.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 14), kit.mat(0x1b1b1b)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.7, z); trailer.add(w); }
  const cab = kit.box(trailer, [3.5, 3.5, 4.5], 0xd9473a, [14.2, 0.4, 0]);
  // other "ducks" for the finale
  const others = new THREE.Group(); scene.add(others); others.visible = false;
  const hd = new THREE.Group(); hd.position.set(19, 0, -14); others.add(hd);
  kit.box(hd, [10, 2.6, 4], 0xe7d3a8, [0, 0, 0]);
  const bun = new THREE.Mesh(new THREE.CapsuleGeometry(1.6, 9, 8, 16), kit.mat(0xd49a52)); bun.rotation.z = Math.PI / 2; bun.position.y = 4.2; bun.scale.z = 1.5; hd.add(bun);
  const dog = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 10, 8, 16), kit.mat(0xb8432e)); dog.rotation.z = Math.PI / 2; dog.position.y = 5.4; hd.add(dog);
  const dn = new THREE.Group(); dn.position.set(-19, 0, -14); others.add(dn);
  kit.box(dn, [8, 3.2, 6], 0xf4c6d6, [0, 0, 0]);
  const donut = new THREE.Mesh(new THREE.TorusGeometry(2.6, 1.2, 16, 28), kit.mat(0xd49a52)); donut.position.y = 6.6; dn.add(donut);
  const icing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 1.0, 12, 28, Math.PI * 2), kit.mat(0xe98bb0)); icing.position.set(0, 6.6, 0.35); icing.scale.set(1, 1, 0.6); dn.add(icing);
  const duckLbl = L('= A "DUCK"', [0, 22, 4], 3.6, { color: '#ffd23a' }), hdLbl = L('DUCK', [19, 10.5, -14], 3.4), dnLbl = L('DUCK', [-19, 12, -14], 3.4);
  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const askB = B('Which way to the beach?', [0, 0, 0], 1.0), sweatB = B('…never mind.', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.6);
  const drops = []; for (let n = 0; n < 3; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6fd3ff })); m.scale.y = 1.6; m.visible = false; scene.add(m); drops.push(m); }
  const title = L('THE BIG DUCK', [0, 0, 0], 3.4), sub = L('Long Island, New York · 1931', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const D2 = V3(50, 0, 0);
  const duckPos = t => { if (t < T0(11) + 0.6) return V3(0, 0.3, 0); if (t >= T0(12) - 0.4) return D2.clone().setY(0.3);
    const u = prog(t, T0(11) + 0.6, D(11) - 1.0); const p = V3(0, 1.4, 0);
    if (u < 0.2) p.z = lerp(0, 20, u / 0.2); else if (u < 0.8) { p.z = 20; p.x = lerp(0, 50, (u - 0.2) / 0.6); } else { p.x = 50; p.z = lerp(20, 0, (u - 0.8) / 0.2); } return p; };
  on(t => {
    sun.target.position.set(25, 0, 0); sun.position.set(-50, 120, 100);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // shed
    shed.visible = t >= T0(1) && t < T0(4) + 0.8; if (shed.visible) { const up = prog(t, T0(1) + 0.1, 0.6, ease.back), dn = prog(t, T0(4) + 0.5, 0.3, ease.in); shed.scale.setScalar(Math.max(0.01, up * (1 - dn))); }
    show(tinyLbl, t, T0(3) + 1.2, T0(4));
    puffs.forEach(m => { const u = t - T0(4) - 0.6; m.visible = u > 0 && u < 1.2; if (!m.visible) return; m.position.copy(m.userData.d).multiplyScalar(4 + u * 8).setY(2 + m.userData.d.y * u * 8); m.scale.setScalar(1 + u * 1.5); m.material.opacity = 0.8 * (1 - u / 1.2); });
    // duck
    const grow = t < T0(4) ? 0 : prog(t, T0(4) + 0.6, 1.4, ease.back);
    duck.visible = grow > 0.01; duck.scale.setScalar(Math.max(0.01, grow)); duck.position.copy(duckPos(t));
    duck.rotation.y = t >= T0(11) + 0.6 && t < T0(12) - 0.4 ? Math.sin(t * 3) * 0.03 : 0;
    trailer.visible = t >= T0(11) + 0.3 && t < T0(12) - 0.2; if (trailer.visible) trailer.position.copy(duck.position).setY(0);
    pad2.visible = t >= T0(11); show(lbl1937, t, T0(11) + 0.3, T0(12)); lbl1937.position.copy(duck.position).add(V3(0, 19, 4));
    // dims
    const dk = t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 0.3, 1.0, ease.out) : 0;
    barL.visible = barH.visible = dk > 0.01; barL.scale.set(Math.max(0.01, dk * 23), 1, 1); barL.position.x = -11 + dk * 11.5; barH.scale.set(1, Math.max(0.01, dk * 15), 1);
    show(lbl30, t, T0(5) + 0.9, T0(6)); show(lbl20, t, T0(5) + 1.8, T0(6));
    // door
    walkers.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(7); if (!p.visible) return; const u = ((t - T0(6)) * 0.8 + n * 0.21) % 1; p.position.set(-6 + n * 3, 0, 8.6 - 2.6 * Math.sin(u * Math.PI)); p.rotation.y = Math.PI; p.rotation.x = u > 0.45 && u < 0.6 ? -0.35 : 0; });
    show(qDoor, t, T0(6) + 1.0, T0(7));
    doorPivot.visible = doorHole.visible = t < T0(6) - 0.3 ? false : t >= T0(7);
    doorPivot.rotation.y = t >= T0(7) ? -1.6 * prog(t, T0(7) + 0.4, 0.8, ease.out) : 0;
    counter.visible = t >= T0(7) + 0.9 && t < T0(15); if (counter.visible) pop(counter, t, T0(7) + 0.9);
    show(shopLbl, t, T0(7) + 1.5, T0(8));
    // eyes
    const eyeOn = t >= T0(9) ? prog(t, T0(9) + 2.4, 0.4, ease.back) : t < T0(8) ? 0 : 0;
    eyes.forEach(m => { m.visible = t < T0(8) ? false : t < T0(9) + 2.4 ? false : true; m.scale.setScalar(Math.max(0.01, eyeOn)); });
    const glow = t < T0(9) + 2.6 ? 0 : t >= T0(14) && t < T0(15) ? 1.6 + Math.sin(t * 14) * 0.8 : 1.0; eyeM.emissiveIntensity = glow; eyeM.color.setHex(glow > 0 ? 0xff3a2a : 0xf7f5ee);
    show(qEye, t, T0(8) + 0.8, T0(9));
    modelT.visible = t >= T0(9) && t < T0(10); if (modelT.visible) { const k = prog(t, T0(9), 1.6, ease.out); modelT.position.set(lerp(-30, 14, k), 0, 17.5); modelT.rotation.y = 0; }
    lights.forEach((m, n) => { const k = prog(t, T0(9) + 1.6, 0.9, ease.inOut); m.visible = t >= T0(9) + 1.5 && t < T0(9) + 2.5; if (!m.visible) return;
      const a = V3(14 - 2.0, 1.0, 17.5 + (n ? 0.7 : -0.7)), b = duck.position.clone().add(eyes[n].position); m.position.copy(a).lerp(b, k); m.position.y += Math.sin(k * Math.PI) * 5; });
    show(mtLbl, t, T0(9) + 1.4, T0(10));
    // 1931 buyers
    show(lbl1931, t, T0(10) + 0.4, T0(11));
    buyers.forEach((p, n) => { p.visible = t >= T0(10) && t < T0(11); if (!p.visible) return; const u = ((t - T0(10)) * 0.25 + n / 6) % 1; p.position.set(10.5 + u * 8, 0.3, -3 + n * 1.2); p.rotation.y = Math.PI / 2; });
    // finale others
    others.visible = t >= T0(15) && t < T0(16) + 0.6; others.position.copy(D2); if (others.visible) { pop(hd, t, T0(15) + 1.4); pop(dn, t, T0(15) + 2.2); }
    hdLbl.position.set(D2.x + 21, 13.5, -14); dnLbl.position.set(D2.x - 19, 13, -14); duckLbl.position.copy(D2).add(V3(0, 21, 4));
    show(duckLbl, t, T0(15) + 4.0, T0(16)); show(hdLbl, t, T0(15) + 1.8, T0(16)); show(dnLbl, t, T0(15) + 2.6, T0(16));
    // Gus
    gus.visible = false; drops.forEach(d => d.visible = false);
    if (t < T0(1)) { gus.visible = true; gus.position.set(-12, 1.35, 12); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, false); }
    else if (t >= T0(12) && t < T0(15)) { gus.visible = true; const k = prog(t, T0(12), 1.8, ease.inOut);
      gus.position.copy(D2).add(V3(lerp(14, 10.2, k), 0.3, lerp(8, 2.6, k))); gus.position.y += Math.abs(Math.sin(t * 9)) * 0.15 * (k < 1); gus.rotation.set(0, Math.PI - 0.3, 0); gus.userData.flap(t, false);
      if (t >= T0(14)) { gus.rotation.z = Math.sin(t * 20) * 0.05; drops.forEach((d, n) => { const u = ((t - T0(14)) * 1.3 + n / 3) % 1; d.visible = true; d.position.copy(gus.position).add(V3(-0.3 + n * 0.3, 1.6 - u * 1.2, 0.2)); }); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); const top = D2.clone().add(V3(8, 15.3, 0)); gus.position.copy(top).add(V3(lerp(-8, 0, k), lerp(5, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); }
    askB.position.copy(gus.position).add(V3(0.3, 2.3, 0.3)); show(askB, t, T0(13) + 0.6, T0(14));
    sweatB.position.copy(gus.position).add(V3(0.3, 2.3, 0.3)); show(sweatB, t, T0(14) + 1.6, T0(15));
    nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [-16, 0, 10], radius: 7, radius2: 15, height: 1.4, height2: 4, a0: -1.9, a1: 0.5, lookY: 1.0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), from: { pos: [14, 4, 26], look: [1, 3, 0] }, to: { pos: [8, 4, 17], look: [1, 3, 0] }, push: 0 })
    .add({ t0: T0(2), from: { pos: [8, 4, 17], look: [2, 3, 2] }, to: { pos: [5, 4, 11], look: [3, 3, 2] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [-40, 1.2, 24], look: [0, 3, 10] }, to: { pos: [30, 2, 26], look: [2, 3, 6] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 40, radius2: 26, height: 4, height2: 9, a0: -0.8, a1: 0.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [-2, 4, 36], look: [0, 6, 0] }, to: { pos: [14, 8, 30], look: [0, 7, 0] }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-12, 2, 20], look: [0, 3, 6] }, to: { pos: [6, 3, 18], look: [0, 4, 6] }, push: 0 })
    .add({ t0: T0(7), from: { pos: [40, 10, 22], look: [8, 2.5, 0] }, to: { pos: [17, 2.6, 6], look: [8, 2, 0] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [8, 0, 0], radius: 20, radius2: 12, height: 13, height2: 13, a0: 1.5, a1: 0.5, lookY: 12 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [8, 0, 6], radius: 26, radius2: 17, height: 4, height2: 10, a0: 0.2, a1: 1.1, lookY: 6 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [2, 0, 0], radius: 40, radius2: 28, height: 6, height2: 10, a0: 0.9, a1: -0.2, lookY: 6 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [-12, 16, 50], look: [0, 6, 10] }, to: { pos: [64, 14, 50], look: [50, 6, 8] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(12), from: { pos: [66, 7, 22], look: [58, 4, 3] }, to: { pos: [64, 4, 12], look: [59, 2, 3] }, push: 0 })
    .add({ t0: T0(13), from: { pos: [67, 3, 10], look: [60, 1.6, 3] }, to: { pos: [64, 2.6, 7.5], look: [60, 1.8, 3] }, push: 0 })
    .add({ t0: T0(14), from: { pos: [63, 14, 15], look: [59, 12.9, 2.75] }, to: { pos: [65, 5, 12], look: [60, 3, 3] }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [50, 0, -10], radius: 50, radius2: 34, height: 12, height2: 18, a0: -0.9, a1: 0.6, lookY: 6 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [50, 0, 0], radius: 46, radius2: 36, height: 6, height2: 10, a0: 0.5, a1: -0.3, lookY: 8 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [58, 16, 0], radius: 9, radius2: 6, height: 2.5, height2: 1.6, a0: 0.0, a1: 2.8, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 0.1, T0(2), T0(4) + 0.6, T0(5) + 0.9, T0(7) + 0.4, T0(9) + 2.4, at(/^1931/), at(/^1937/), T0(14) + 0.2, T0(15) + 4.0, T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.1, T0(3) + 1.2, T0(5) + 0.9, T0(5) + 1.8, T0(6) + 1.0, T0(7) + 0.9, T0(7) + 1.5, T0(8) + 0.8, T0(9) + 1.4, T0(9) + 2.4, T0(10) + 0.4, T0(11) + 0.3, T0(13) + 0.6, T0(14) + 1.6, T0(15) + 1.4, T0(15) + 2.2, T0(15) + 4.0, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.6, type: 'thud' }, { t: T0(12) - 0.4, type: 'thud' }, { t: T0(9) + 2.6, type: 'ding' }, { t: T0(10) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

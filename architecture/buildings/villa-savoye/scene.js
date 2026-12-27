// Villa Savoye, Poissy — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1931; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- meadow ----------------
  kit.plane(scene, [3000, 3000], 0x8fc46a, [0, -0.03, 0]);
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x9fd47a })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.01; scene.add(lawn);
  kit.plane(scene, [4, 60], 0xd8cfb8, [7.4, 0.0, 34]);
  // Paris on the horizon
  { const pm = kit.mat(0xa8b4c4); for (let n = 0; n < 40; n++) { const x = -220 + n * 11 + rnd() * 5, h = 6 + rnd() * 10; const m = new THREE.Mesh(new THREE.BoxGeometry(8, h, 8), pm); m.position.set(x, h / 2, -260 - rnd() * 30); scene.add(m); }
    const et = new THREE.Group(); et.position.set(-60, 0, -265); scene.add(et); const em = kit.mat(0x8a96a8);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 9, 22, 4, 1, true), em); legs.position.y = 11; legs.rotation.y = Math.PI / 4; et.add(legs);
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 28, 4), em); mid.position.y = 36; mid.rotation.y = Math.PI / 4; et.add(mid); kit.box(et, [5, 0.8, 5], 0x8a96a8, [0, 21.6, 0]); }
  const trees = []; const mkTree = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, h, 7), kit.mat(0x7a5a3a)); tr.position.y = h / 2; g.add(tr);
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 - k * 0.3, 1), kit.mat([0x4f9a4a, 0x5fae55, 0x3f8a40, 0x6abf5a][k])); c.position.set(Math.cos(k * 1.7) * 1.4, h + Math.sin(k * 2.3) * 0.7, Math.sin(k * 1.7) * 1.4); g.add(c); } trees.push(g); return g; };
  for (const [x, z, h] of [[-28, 22, 6], [28, 26, 7], [-34, -8, 7], [36, -4, 6], [-24, -30, 8], [22, -32, 7], [-46, 8, 6], [48, 12, 7], [-14, -42, 7], [12, 46, 6], [-40, 40, 7], [44, -30, 7]]) mkTree(x, z, h);
  const GTREE = V3(28, 7 + 2.5, 26);
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6), fg = new THREE.SphereGeometry(0.18, 6, 4);
    const tm = [kit.mat(0x5f9f3e), kit.mat(0x7ab84a), kit.mat(0x4a8a3a)], pm = [new THREE.MeshStandardMaterial({ color: 0x86bc5a }), new THREE.MeshStandardMaterial({ color: 0xa8d27a }), new THREE.MeshStandardMaterial({ color: 0x7cb04a })], fm = [kit.mat(0xffffff), kit.mat(0xf2d23a), kit.mat(0xe87aa0)];
    for (let n = 0; n < 1700; n++) { const x = (rnd() - 0.5) * 150, z = -70 + rnd() * 140; if (Math.abs(x - 7.4) < 3 && z > 8) continue; if (Math.abs(x) < 13 && Math.abs(z) < 13) continue;
      const fl = n % 5 === 0; const m = new THREE.Mesh(fl ? fg : tg, fl ? fm[n % 3] : tm[n % 3]); m.position.set(x, fl ? 0.25 : 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 32 + (n % 3) * 7, -90 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }

  // ---------------- old stone house (S1-S4) + mud ----------------
  const old = new THREE.Group(); scene.add(old); old.visible = false;
  { kit.box(old, [11, 5.5, 8], 0xb8ab94, [0, 0, 0]); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.2, 4.5, 4, 1), kit.mat(0x6a4a3e)); r.rotation.y = Math.PI / 4; r.scale.set(1.15, 1, 0.85); r.position.y = 7.75; old.add(r);
    kit.box(old, [1, 3, 1], 0x8a7a6a, [3.5, 7, -1]); kit.box(old, [1.3, 2.2, 0.12], 0x5a3a22, [0, 0, 4.02]); for (const x of [-3.4, 3.4]) for (const y of [1.2, 3.4]) kit.box(old, [0.9, 1.0, 0.12], 0x2b3a4a, [x, y, 4.02]);
    for (let n = 0; n < 30; n++) kit.box(old, [0.8, 0.35, 0.1], 0x9a8e7a, [-5 + rnd() * 10, 0.3 + rnd() * 4.8, 4.03]); }
  const mud = new THREE.Mesh(new THREE.CircleGeometry(4, 20), kit.mat(0x6a4a2e)); mud.rotation.x = -Math.PI / 2; mud.position.set(7.4, 0.02, 12); mud.scale.set(1, 1.4, 1); scene.add(mud); mud.visible = false;
  const splats = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), kit.mat(0x5a3a22)); m.visible = false; m.userData = { a: rnd() * 6.283, v: 3 + rnd() * 3, s: rnd() }; scene.add(m); splats.push(m); }
  const car = kit.car(scene, [0, 0, 0], 0x8a2a2a, 0); car.visible = false;
  { kit.box(car, [0.5, 0.4, 0.3], 0x111111, [2.05, 0.3, 0.75]); kit.box(car, [0.5, 0.4, 0.3], 0x111111, [2.05, 0.3, -0.75]); }

  // ---------------- the villa ----------------
  const HY = 3.5, HT = 3.2, HW = 19.5;               // raised floor height, box height, box width
  const villa = new THREE.Group(); scene.add(villa); villa.visible = false;   // raised box (walls, slabs)
  const wallM = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.8, transparent: true, opacity: 1 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x24343c, roughness: 0.2, metalness: 0.2, emissive: 0xffc86a, emissiveIntensity: 0, transparent: true, opacity: 1 });
  const slab = (y, th) => { const m = new THREE.Mesh(new THREE.BoxGeometry(HW, th, HW), kit.mat(0xeeeae2)); m.position.y = y + th / 2; m.castShadow = true; m.receiveShadow = true; villa.add(m); return m; };
  slab(0, 0.3); const roof = slab(HT - 0.25, 0.25);
  const walls = [], strips = [];
  for (let k = 0; k < 4; k++) { const g = new THREE.Group(); g.rotation.y = k * Math.PI / 2; villa.add(g);
    const lo = new THREE.Mesh(new THREE.BoxGeometry(HW, 0.95, 0.3), wallM); lo.position.set(0, 0.47, HW / 2); lo.castShadow = true; g.add(lo);
    const hi = new THREE.Mesh(new THREE.BoxGeometry(HW, 0.75, 0.3), wallM); hi.position.set(0, HT - 0.37, HW / 2); hi.castShadow = true; g.add(hi);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(HW - 0.2, HT - 1.7, 0.2), wallM); bk.position.set(0, 0.95 + (HT - 1.7) / 2, HW / 2 - 0.12); g.add(bk);
    const st = new THREE.Group(); st.position.set(0, 0.95, HW / 2 + 0.02); g.add(st); const gl = new THREE.Mesh(new THREE.BoxGeometry(HW - 0.3, HT - 1.7, 0.12), glassM); gl.position.y = (HT - 1.7) / 2; st.add(gl);
    for (let m = 0; m < 9; m++) { const mu = new THREE.Mesh(new THREE.BoxGeometry(0.1, HT - 1.7, 0.2), kit.mat(0xd8d8d8)); mu.position.set(-HW / 2 + 1.1 + m * 2.17, (HT - 1.7) / 2, 0); st.add(mu); }
    walls.push(g); strips.push(st); }
  // ramp + interior
  const ramp = new THREE.Group(); scene.add(ramp); ramp.visible = false;
  const rampPlank = (x, z0, y0, z1, y1) => { const len = Math.hypot(z1 - z0, y1 - y0); const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.15, len), kit.mat(0xd9a46a)); m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.x = Math.atan2(y1 - y0, z0 - z1); m.castShadow = true; ramp.add(m);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, len), kit.mat(0xffffff)); r.position.set(x + s * 0.72, (y0 + y1) / 2 + 0.45, (z0 + z1) / 2); r.rotation.x = m.rotation.x; ramp.add(r); } };
  rampPlank(-0.8, 6, 0, -2, HY + 0.3); rampPlank(0.8, -2, HY + 0.3, 6, HY + HT);
  { kit.box(ramp, [3.4, 0.15, 1.6], 0xd9a46a, [0, HY + 0.22, -2.8]); }
  const furn = new THREE.Group(); scene.add(furn); furn.visible = false;
  { kit.box(furn, [3.2, 0.8, 1.2], 0x3a6a8a, [-5, HY + 0.3, 4]); kit.box(furn, [2.2, 0.75, 1.2], 0x8a5a3a, [5, HY + 0.3, -4]); for (const x of [4.2, 5.8]) kit.box(furn, [0.5, 0.9, 0.5], 0x222222, [x, HY + 0.3, -2.9]); kit.box(furn, [0.15, 2.6, 4], 0xd8c09a, [-3, HY + 0.3, -5]); kit.box(furn, [1.6, 0.5, 2.2], 0xe8455a, [6, HY + 0.3, 5]); }
  // ground floor: dark-green glass with a curved end
  const gf = new THREE.Group(); scene.add(gf); gf.visible = false;
  { const sh = new THREE.Shape(); sh.moveTo(-6, 8); sh.lineTo(6, 8); sh.lineTo(6, -3); sh.absarc(0, -3, 6, 0, -Math.PI, true); sh.lineTo(-6, 8);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: HY - 0.05, bevelEnabled: false, curveSegments: 32 }); geo.rotateX(Math.PI / 2); geo.translate(0, HY - 0.05, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2f5a48, roughness: 0.3, metalness: 0.15 })); m.castShadow = true; gf.add(m);
    for (let k = 0; k <= 12; k++) { const a = -k * Math.PI / 12; const mu = new THREE.Mesh(new THREE.BoxGeometry(0.12, HY, 0.12), kit.mat(0xeeeeee)); mu.position.set(Math.cos(a) * 6.03, HY / 2, -3 + Math.sin(a) * 6.03); gf.add(mu); }
    kit.box(gf, [1.6, 2.4, 0.1], 0x8a3a2a, [0, 0, -9.1]); }
  // the glass curve faces -z: rebuild mullion positions in world terms
  const pil = []; const PX = [-9.6, -4.8, 0, 4.8, 9.6];
  for (const x of PX) for (const z of PX) { const edge = Math.abs(x) > 9 || Math.abs(z) > 9; if (!edge) continue; if (x === 0 && z < 0) continue;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 10), kit.mat(0xf2f0ea)); c.position.set(x, 0, z); c.castShadow = true; scene.add(c); c.visible = false; pil.push(c); }
  // roof garden + solarium screens
  const garden = new THREE.Group(); scene.add(garden); garden.visible = false;
  const screens = [];
  { const sm = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, side: THREE.DoubleSide });
    for (const [cx, cz, r, a0, al] of [[-3, -5, 4.0, 0.2, 2.6], [3.5, -6.5, 2.6, 3.4, 2.4], [5, 2, 2.0, 4.6, 2.2]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.6, 28, 1, true, a0, al), sm); m.position.set(cx, 1.3, cz); m.castShadow = true; garden.add(m); screens.push(m); }
    kit.box(garden, [9, 2.6, 0.25], 0xf8f6f0, [-4.5, 0, 2]);
    for (let n = 0; n < 26; n++) { const x = -8 + rnd() * 16, z = -8 + rnd() * 16; if (Math.abs(x) < 1.8 && z > -3 && z < 7) continue; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + rnd() * 0.4, 0), kit.mat([0x4f9a4a, 0x6abf5a, 0x3f8a40][n % 3])); b.position.set(x, 0.35, z); b.userData.n = n; garden.add(b); }
    const lawnR = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), kit.mat(0x7ab85a)); lawnR.rotation.x = -Math.PI / 2; lawnR.position.set(4.5, 0.02, 5.5); garden.add(lawnR); }
  const GROOF = V3(-2.0, HY + HT + 2.6, -1.6);
  // rain, buckets, hay, bulldozer, crowd
  const rain = []; for (let n = 0; n < 160; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), new THREE.MeshBasicMaterial({ color: 0x9fc8f0 })); m.userData = { x: (rnd() - 0.5) * 36, z: (rnd() - 0.5) * 36, s: rnd() }; m.visible = false; scene.add(m); rain.push(m); }
  const drips = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5fa8ff })); m.userData = { x: -6 + (n % 4) * 4, z: -5 + Math.floor(n / 4) * 5, s: rnd() }; m.visible = false; scene.add(m); drips.push(m); }
  const buckets = drips.filter((d, n) => n % 2 === 0).map(d => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 12), kit.mat(0x8a8f96)); m.position.set(d.userData.x, HY + 0.6, d.userData.z); m.visible = false; scene.add(m); return m; });
  const hay = []; for (let n = 0; n < 40; n++) { const up = n >= 22; const m = kit.box(scene, [1.6, 0.9, 1.0], n % 3 ? 0xe2c25a : 0xd4b048, [0, 0, 0], { center: true }); m.userData = { n, x: up ? -7 + ((n - 22) % 6) * 2.6 : -12 - Math.floor(n / 11) * 1.8, y: up ? HY + 0.75 + Math.floor((n - 22) / 12) * 0.92 : 0.45 + (n % 2) * 0.92, z: up ? 5.2 + (Math.floor((n - 22) / 6) % 2) * 2.6 : -6 + Math.floor((n % 11) / 2) * 2.2 }; m.visible = false; hay.push(m); }
  const dozer = new THREE.Group(); scene.add(dozer); dozer.visible = false;
  { kit.box(dozer, [3.6, 1.6, 2.6], 0xf2c33a, [0, 0.4, 0]); kit.box(dozer, [1.6, 1.6, 2.0], 0x333333, [-0.6, 2.0, 0]); kit.box(dozer, [0.3, 1.6, 3.4], 0x777777, [2.3, 0, 0]); for (const z of [-1.3, 1.3]) kit.box(dozer, [3.8, 0.8, 0.6], 0x222222, [0, 0, z]); }
  const crowd = []; for (let n = 0; n < 22; n++) { const p = kit.person(scene, [0, 0, 0], 0.95); p.visible = false; p.userData.n = n; if (n % 2 === 0) { kit.rod(p, [0.3, 0.9, 0], [0.3, 2.4, 0], 0.04, 0x8a5a3a); kit.box(p, [1.0, 0.7, 0.05], 0xffffff, [0.3, 2.2, 0]); } crowd.push(p); }
  const fam = [0, 1, 2].map(n => { const p = kit.person(scene, [0, 0, 0], n === 2 ? 0.7 : 0.95); p.visible = false; return p; });
  const sparks = []; for (let n = 0; n < 16; n++) sparks.push(L('✦', [0, 0, 0], 0.9, { color: '#fff6a0' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1928: L('1928', [GTREE.x - 2.5, GTREE.y + 4.2, GTREE.z], 2.0), week: L('WEEKEND HOUSE', [GTREE.x - 2.5, GTREE.y + 2.6, GTREE.z], 0.9, { color: '#ffd23a' }),
    heavy: L('HEAVY + DARK', [0, 13.5, 2], 1.4, { color: '#ffffff' }), stuck: L('STUCK!', [7.4, 5.5, 12], 1.6, { color: '#ff7a59' }),
    stilts: L('ON STILTS', [0, 12.5, 4], 1.8, { color: '#ffd23a' }), turn: L('TURNING CIRCLE', [0, 2.2, -12.2], 1.1, { color: '#ffd23a' }),
    drop: L('DROP-OFF', [0, 4.4, -12.5], 1.0, { color: '#ffffff' }), garage: L('GARAGE', [-7.4, 4.6, 6], 1.0, { color: '#ffffff' }),
    rampL: L('RAMP', [0, 9.4, 6], 1.4, { color: '#ffd23a' }),
    leak: L('LEAKS!', [0, 13, 4], 1.8, { color: '#7fd0ff' }), hayL: L('HAY STORE', [0, 12.2, 4], 1.6, { color: '#ffd23a' }),
    y1958: L('1958', [6, 9.8, 18], 2.2), school: L('SCHOOL PLANNED', [6, 8.2, 18], 1.0, { color: '#ff7a59' }),
    saved: L('SAVED!', [0, 13.6, 4], 2.2, { color: '#7fff9a' }),
    unesco: L('WORLD HERITAGE', [0, 13.8, 0], 1.6, { color: '#ffd23a' }), y2016: L('2016', [0, 15.8, 0], 2.2),
  };
  const five = ['PILOTIS', 'ROOF GARDEN', 'FREE PLAN', 'RIBBON WINDOWS', 'FREE FACADE'].map((s, n) => L(s, [0, 0, 0], 2.6, { color: ['#ffd23a', '#7fff9a', '#7fd0ff', '#ff9ad0', '#ffb07a'][n] }));
  const fiveT = L('5 POINTS', [0, 0, 0], 3.4);
  const gus = kit.pigeon(scene, 0.8);
  const hmB = B('Hmm…', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.3), noB = B('Non!', [0, 0, 0], 1.0);
  const title = L('VILLA SAVOYE', [0, 0, 0], 3.0), sub = L('Poissy, France · 1931', [0, 0, 0], 1.7);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // car path: drive up the lane, loop round the curve, park in the garage
  const RC = 7.4, CZ = -3;
  const segA = 40 - CZ, segB = Math.PI * RC, segC = 9;
  const carAt = s => { if (s < segA) return { p: V3(RC, 0, 40 - s), yaw: Math.PI / 2 };
    if (s < segA + segB) { const th = (s - segA) / RC; return { p: V3(Math.cos(th) * RC, 0, CZ - Math.sin(th) * RC), yaw: Math.PI / 2 + th }; }
    const u = Math.min(segC, s - segA - segB); return { p: V3(-RC, 0, CZ + u), yaw: -Math.PI / 2 }; };
  const sApex = segA + segB / 2, sEnd = segA + segB + segC;
  const tLift = T0(4) + 0.4, tCarIn = T0(5) - 0.6;
  const white = new THREE.Color(0xf8f6f0), grime = new THREE.Color(0xb8b0a0);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    trees.forEach((g, n) => { g.rotation.z = Math.sin(t * 1.2 + n) * 0.015; });
    show(lbl.y1928, t, 0.5, T0(1)); show(lbl.week, t, 1.3, T0(1));
    // old house
    old.visible = t >= T0(1) + 0.3 && t < tLift + 0.8; if (old.visible) { const k = t < tLift ? prog(t, T0(1) + 0.3, 0.7, ease.back) : 1 - prog(t, tLift, 0.7, ease.in); kit.popScale(old, Math.max(0.01, k)); old.position.y = t >= tLift ? -prog(t, tLift, 0.7) * 3 : 0; }
    show(lbl.heavy, t, T0(1) + 1.4, T0(2));
    mud.visible = t >= T0(3) && t < T0(4) + 0.5;
    // car
    car.visible = false;
    if (t >= T0(3) && t < tLift) { car.visible = true; const k = prog(t, T0(3), 1.0, ease.out); car.position.set(RC, 0, lerp(30, 12, k)); car.rotation.set(0, Math.PI / 2, 0); if (k >= 1) { car.position.x += Math.sin(t * 40) * 0.06; car.rotation.z = Math.sin(t * 31) * 0.03; car.position.y = -0.15; } }
    splats.forEach(m => { m.visible = t >= T0(3) + 1.0 && t < tLift; if (m.visible) { const u = ((t - T0(3)) * 1.4 + m.userData.s) % 1; m.position.set(RC + Math.cos(m.userData.a) * u * 2.5, Math.max(0, m.userData.v * u - 6 * u * u), 12 + 1.8 + Math.abs(Math.sin(m.userData.a)) * u * 3); } });
    show(lbl.stuck, t, T0(3) + 1.0, T0(4));
    let s = -1; if (t >= tCarIn) { const tA = T0(6) + 0.2, tB = T0(6) + 1.6; if (t < tA) s = prog(t, tCarIn, tA - tCarIn, ease.inOut) * sApex; else if (t < tB) s = sApex; else s = sApex + prog(t, tB, 2.2, ease.inOut) * (sEnd - sApex); }
    if (s >= 0) { car.visible = true; const c = carAt(s); car.position.copy(c.p); car.position.y = 0; car.rotation.set(0, c.yaw, 0); }
    fam.forEach((p, n) => { const a = T0(6) + 0.3 + n * 0.25; p.visible = t >= a && t < T0(7) + 0.5; if (p.visible) { const k = prog(t, a, 1.0, ease.out); p.position.set(-0.8 + n * 0.8, Math.abs(Math.sin(t * 7 + n)) * 0.08, lerp(-9.7, -8.6, k)); p.rotation.y = Math.PI; } });
    // the villa rises
    const lift = prog(t, tLift, 1.4, ease.inOut);
    villa.visible = t >= tLift; if (villa.visible) { villa.position.y = HY * lift; kit.popScale(villa, Math.max(0.01, prog(t, tLift, 0.5, ease.back))); }
    pil.forEach((c, n) => { c.visible = villa.visible && lift > 0.02; if (c.visible) { c.scale.set(1, Math.max(0.01, HY * lift), 1); c.position.y = HY * lift / 2; } });
    gf.visible = t >= T0(5) - 0.2; if (gf.visible) { const k = prog(t, T0(5) - 0.2, 0.7, ease.out); gf.scale.set(1, Math.max(0.01, k), 1); }
    show(lbl.stilts, t, tLift + 0.8, T0(5)); show(lbl.turn, t, T0(5) + 1.4, T0(6)); show(lbl.drop, t, T0(6) + 0.2, T0(7)); show(lbl.garage, t, T0(6) + 1.8, T0(7));
    // cutaway S7-S11 (front + right walls fade), ramp, furniture
    const cut = t >= T0(7) && t < T0(13) + 0.3 ? Math.min(prog(t, T0(7) + 0.2, 0.6), 1 - prog(t, T0(13) - 0.4, 0.6)) : 0;
    walls.forEach((g, k) => { const fade = (k === 0 || k === 1) ? cut : 0; g.children.forEach(c => { c.visible = fade < 0.95; }); });
    roof.visible = cut < 0.5 || t >= T0(9);
    ramp.visible = furn.visible = cut > 0.05 || (t >= T0(11) && t < T0(13)); if (ramp.visible) ramp.position.y = 0;
    show(lbl.rampL, t, T0(8) + 0.5, T0(9));
    // ribbon windows + roof garden S9
    strips.forEach((st, k) => { const a = T0(9) + 0.2 + k * 0.2; const sx = t < T0(9) ? 0.18 : 0.18 + 0.82 * prog(t, a, 0.8, ease.out); st.scale.set(sx, 1, 1); });
    garden.visible = t >= T0(9) + 1.2; if (garden.visible) { garden.position.y = HY + HT; garden.children.forEach(c => { if (c.userData.n !== undefined) c.scale.setScalar(prog(t, T0(9) + 1.2 + c.userData.n * 0.05, 0.4, ease.back) || 0.001); }); screens.forEach((m, k) => m.scale.set(1, Math.max(0.01, prog(t, T0(9) + 1.4 + k * 0.25, 0.6, ease.out)), 1)); }
    // five points (pinned in camWrap)
    five.forEach((l, n) => show(l, t, T0(10) + 0.2 + n * 0.35, T0(11))); show(fiveT, t, T0(10) + 0.05, T0(11));
    // rain + leaks S11
    const raining = t >= T0(11) && t < T0(12) + 0.3;
    rain.forEach(m => { m.visible = raining; if (m.visible) { const u = (t * 1.6 + m.userData.s) % 1; m.position.set(m.userData.x, 26 - u * 26, m.userData.z); } });
    drips.forEach(m => { m.visible = raining && t > T0(11) + 0.8; if (m.visible) { const u = (t * 1.3 + m.userData.s) % 1; m.position.set(m.userData.x, HY + HT - 0.3 - u * (HT - 0.9), m.userData.z); } });
    buckets.forEach((b, n) => { show(b, t, T0(11) + 1.4 + n * 0.2, T0(12) + 0.3); });
    show(lbl.leak, t, T0(11) + 0.6, T0(12));
    // hay S12
    hay.forEach(m => { const { n, x, y, z } = m.userData; const a = T0(12) + 0.4 + n * 0.06; m.visible = t >= a && t < T0(14) + 0.5; if (m.visible) { const k = prog(t, a, 0.5, ease.out); m.position.set(x, y + (1 - k) * 4, z); m.rotation.y = (n % 4) * 0.12; } });
    show(lbl.hayL, t, T0(12) + 0.8, T0(13));
    const dirty = t < T0(12) ? 0 : t < T0(15) ? prog(t, T0(12) + 0.5, 1.5) : 1 - prog(t, T0(15) + 0.2, 1.0);
    wallM.color.copy(white).lerp(grime, dirty);
    // bulldozer S13-S14
    dozer.visible = t >= T0(13) && t < T0(15); if (dozer.visible) { const fwd = prog(t, T0(13) + 0.2, 2.6, ease.out), back = prog(t, T0(14) + 1.0, 1.6, ease.inOut); dozer.position.set(lerp(30, 15, fwd) + back * 18, 0, 10); dozer.rotation.y = Math.PI; dozer.position.y = Math.abs(Math.sin(t * 9)) * 0.06; }
    show(lbl.y1958, t, T0(13) + 0.2, T0(14)); show(lbl.school, t, T0(13) + 1.0, T0(14));
    crowd.forEach(p => { const n = p.userData.n, a = T0(14) + 0.1 + n * 0.05; p.visible = t >= a && t < T0(15) + 0.4; if (p.visible) { pop(p, t, a); p.position.set(11 + (n % 3) * 1.2, Math.abs(Math.sin(t * 6 + n)) * 0.25, -2 + Math.floor(n / 3) * 1.7); p.rotation.y = -Math.PI / 2; } });
    noB.position.set(12, 3.6, 8); show(noB, t, T0(14) + 0.6, T0(15));
    show(lbl.saved, t, T0(14) + 1.4, T0(15));
    // finale
    glassM.emissiveIntensity = prog(t, T0(15) + 0.6, 1.2) * 0.8;
    sparks.forEach((sp, n) => { sp.visible = t >= T0(15) + 0.3 && t < T0(16); if (sp.visible) { const a = n * 0.39 + t * 0.6, r = 13 + (n % 3) * 3; sp.position.set(Math.cos(a) * r, 2 + (n % 5) * 2 + Math.sin(t * 3 + n) * 0.4, Math.sin(a) * r * 0.8); } });
    show(lbl.y2016, t, T0(15) + 1.2, T0(16)); show(lbl.unesco, t, T0(15) + 1.8, T0(16));
    // Gus
    gus.visible = false; hmB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GTREE); gus.rotation.set(0, -0.8 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(8) && t < T0(9) + 0.4) { gus.visible = true; const k = prog(t, T0(8) + 0.2, D(8) - 0.3, ease.inOut); let p;
      if (k < 0.5) { const u = k * 2; p = V3(-0.8, HY * u + 0.3 * u, lerp(6, -2, u)); gus.rotation.set(0, Math.PI, 0); } else { const u = (k - 0.5) * 2; p = V3(0.8, lerp(HY + 0.3, HY + HT, u), lerp(-2, 6, u)); gus.rotation.set(0, 0, 0); }
      gus.position.copy(p).add(V3(0, 0.25 + Math.abs(Math.sin(t * 9)) * 0.12, 0)); gus.userData.flap(t, false); }
    else if (t >= T0(11) && t < T0(12)) { gus.visible = true; gus.position.set(-2, HY + 0.3, 1); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, false); hmB.position.set(-2, HY + 2.3, 1); show(hmB, t, T0(11) + 1.2, T0(12)); }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(GROOF).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GTREE.x, GTREE.y + 0.4, GTREE.z], radius: 3.5, radius2: 15, height: 0.8, height2: 2.5, a0: -1.2, a1: 1.3, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 27, radius2: 16, height: 5, height2: 9, a0: 1.7, a1: -1.3, lookY: 3 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 3.5, 0], radius: 22, radius2: 12, height: 1, height2: 0, a0: -0.9, a1: 0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [RC, 0, 12], radius: 13, radius2: 8, height: 3, height2: 2, a0: 0.9, a1: -0.4, lookY: 1 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 34, radius2: 26, height: 7, height2: 10, a0: -1.0, a1: 0.9, lookY: 3 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, -2], radius: 24, radius2: 18, height: 2.4, height2: 2.8, a0: 0.6, a1: 2.4, lookY: -0.6 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, -8], radius: 15, radius2: 11, height: 3, height2: 4, a0: 2.4, a1: 3.9, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 3, 0], radius: 30, radius2: 26, height: 10, height2: 12, a0: 0.2, a1: 1.0, lookY: 1 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 3.5, 2], radius: 17, radius2: 13, height: 6, height2: 7, a0: 0.3, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 4, 0], radius: 32, radius2: 26, height: 12, height2: 16, a0: 1.4, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 3, 0], radius: 38, radius2: 32, height: 8, height2: 11, a0: -0.8, a1: 0.6, lookY: 4 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 4, 0], radius: 24, radius2: 18, height: 6, height2: 4, a0: 0.2, a1: 1.2, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 2, 2], radius: 26, radius2: 17, height: 2.5, height2: 4, a0: 1.9, a1: 0.15, lookY: 1.5 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [10, 0, 6], radius: 26, radius2: 20, height: 6, height2: 8, a0: 1.6, a1: 0.6, lookY: 3 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [6, 0, 3], radius: 26, radius2: 20, height: 8, height2: 9, a0: 0.4, a1: 1.4, lookY: 3 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 36, radius2: 28, height: 7, height2: 12, a0: -1.2, a1: 1.2, lookY: 5 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 44, radius2: 39, height: 8, height2: 10, a0: -0.35, a1: 0.35, lookY: 7 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [GROOF.x, GROOF.y, GROOF.z], radius: 7, radius2: 4.5, height: 1.8, height2: 1.2, a0: 0.2, a1: 2.0, lookY: 0.4 }, push: 0 });
  const pin = (o, f, u, r, dist, up, right) => o.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(u, up).addScaledVector(r, right);
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    const tt = t >= T0(16) && t < T0(17), ff = t >= T0(10) && t < T0(11);
    if (tt || ff) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1), r = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0);
      if (tt) { pin(title, f, u, r, 40, 12.5, 0); pin(sub, f, u, r, 40, 8.8, 0); }
      if (ff) { pin(fiveT, f, u, r, 40, 14.5, 0); five.forEach((l, n) => pin(l, f, u, r, 40, 11.2 - n * 2.6, n % 2 ? 3.5 : -3.5)); } } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  dir.punch([T0(2), T0(3) + 1.0, tLift + 0.6, T0(6) + 0.2, T0(7) + 0.3, T0(10) + 0.05, T0(11) + 0.6, T0(14) + 1.4].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(1) + 1.4, T0(3) + 1.0, tLift + 0.8, T0(5) + 1.4, T0(6) + 0.2, T0(6) + 1.8, T0(8) + 0.5, T0(9) + 1.2, T0(10) + 0.05, T0(10) + 0.2, T0(10) + 0.55, T0(10) + 0.9, T0(10) + 1.25, T0(10) + 1.6, T0(11) + 0.6, T0(12) + 0.8, T0(13) + 0.2, T0(13) + 1.0, T0(14) + 1.4, T0(15) + 1.2, T0(15) + 1.8, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(15) + 0.3, type: 'ding' }, { t: tLift, type: 'thud' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

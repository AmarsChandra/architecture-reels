// Off-grid tyre houses (Taos) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a high-desert mesa. Ground is a heightfield: flat plain for z > 4, a slope rising north (-z) to a plateau,
// with rectangular "notches" dug out for each home. The hero home sits at the origin: a U of rammed-earth tyres
// (open side facing +z / the winter sun), a sloped glass front, a roof that drains back into buried cisterns.
// A timber house on the plain (HX, HZ) carries the naive version; a dirt road along z = RZ hosts the hook.
import { instBoxes, instGeo, withFollow, hudPlace, toNDC, liveLabel, thermometer, particleCloud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0, fb = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R0 = rng(777);
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- word cues ----------------
  const wPower = wordAt(/power/i, 0, 2.0), wWater0 = wordAt(/water/i, 0, 2.8), wGas = wordAt(/gas/i, 0, 3.8);
  const wTimber = wordAt(/timber/i, T0(1), T0(1) + 2.0);
  const wFreeze = wordAt(/freeze/i, T0(2), T0(2) + 1.4), wBake = wordAt(/bake/i, T0(2), T0(2) + 2.2), wThin = wordAt(/thin/i, T0(2), T0(2) + 2.8);
  const wTyres = wordAt(/tire|tyre/i, T0(3), T0(3) + 2.4);
  const wRammed = wordAt(/rammed/i, T0(4), T0(4) + 0.8), w140 = wordAt(/140|hundred/i, T0(4), T0(4) + 3.8);
  const wStack = wordAt(/stack/i, T0(5), T0(5) + 0.4), wU = wordAt(/^u/i, T0(5), T0(5) + 2.2), wHill = wordAt(/hill/i, T0(5), T0(5) + 3.6);
  const wGlass = wordAt(/glass/i, T0(6), T0(6) + 1.8), wWinter = wordAt(/winter/i, T0(6), T0(6) + 3.4);
  const wDay = wordAt(/day/i, T0(7), T0(7) + 2.6), wNight = wordAt(/night/i, T0(7), T0(7) + 3.8);
  const wSteady = wordAt(/steady/i, T0(8), T0(8) + 1.0), wFrosty = wordAt(/frosty/i, T0(8), T0(8) + 2.4), wScorch = wordAt(/scorch/i, T0(8), T0(8) + 3.2);
  const wPipe = wordAt(/pipe/i, T0(9), T0(9) + 1.4);
  const wRoof = wordAt(/roof/i, T0(10), T0(10) + 1.0), wCistern = wordAt(/cistern/i, T0(10), T0(10) + 3.8);
  const wFour = wordAt(/four|^4/i, T0(11), T0(11) + 1.6), wDrink = wordAt(/drink/i, T0(11), T0(11) + 2.4);
  const wPlant = wordAt(/planter/i, T0(11), T0(11) + 3.6), wToilet = wordAt(/toilet/i, T0(11), T0(11) + 4.4), wGarden = wordAt(/garden/i, T0(11), T0(11) + 5.0);
  const wSolar = wordAt(/solar/i, T0(12), T0(12) + 1.8), wWind = wordAt(/wind/i, T0(12), T0(12) + 3.0), wBatt = wordAt(/batter/i, T0(12), T0(12) + 4.0);
  const wPebble = wordAt(/pebble/i, T0(13), T0(13) + 2.4), wCentury = wordAt(/century/i, T0(13), T0(13) + 4.4);
  const wBottle = wordAt(/bottle/i, T0(14), T0(14) + 1.2), wGlow = wordAt(/glow/i, T0(14), T0(14) + 3.8);
  const wNeigh = wordAt(/neighbo/i, T0(15), T0(15) + 2.0);

  // ---------------- palette ----------------
  const SAND = 0xd8bf94, SAND_D = 0xc9a978, ADOBE = 0xd9a876, ADOBE_L = 0xe6bf8f, RUBBER = 0x2b2b2e, DIRT = 0x9c7149;
  const GLASS = new THREE.MeshStandardMaterial({ color: 0x9cc8e0, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.42, depthWrite: false });

  // ---------------- terrain ----------------
  const hBase = z => clamp((4 - z) * 0.25, 0, 10);
  const RZ = 36;                                     // road
  const HX = 34, HZ = 20;                            // timber house
  const homes = [];                                  // {x, zF (front z), y (floor)}
  homes.push({ x: 0, zF: 3.8, y: 0, hero: true });
  for (const x of [-66, -44, -22, 22, 44, 66]) homes.push({ x, zF: 3.8, y: 0 });
  for (const x of [-55, -33, -11, 11, 33, 55]) homes.push({ x, zF: -22, y: hBase(-22 + 0.2) });
  const inNotch = (x, z) => { for (const h of homes) if (Math.abs(x - h.x) < 4.45 && z < h.zF + 0.2 && z > h.zF - 10.7) return h; return null; };
  const hAt = (x, z) => { const n = inNotch(x, z); return n ? n.y : hBase(z); };
  const groundGeo = (w, d, nx, nz, cx, cz, fine) => {
    const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = [], c = new THREE.Color(), r = rng(fine ? 5 : 9);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + cx, z = p.getZ(i) + cz;
      const y = fine ? hAt(x, z) : (Math.abs(x) < 105 && z > -86 && z < 56 ? -4 : hBase(z) - 0.06);
      p.setY(i, y);
      c.set(SAND).lerp(new THREE.Color(SAND_D), r() * 0.6); if (y > 0.3 && !inNotch(x, z)) c.lerp(new THREE.Color(0xc4ad84), 0.25);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    m.position.set(cx, 0, cz); m.receiveShadow = true; scene.add(m); return m;
  };
  const ground = groundGeo(220, 150, 220, 150, 0, -15, true);           // x -110..110, z -90..60
  groundGeo(2000, 2000, 200, 200, 0, 0, false);
  const blockers = [ground];

  // distant mountains
  for (let k = 0; k < 26; k++) {
    const a = -Math.PI * 0.95 + k / 25 * Math.PI * 0.9 + R0() * 0.05, r = 520 + R0() * 120, h = 60 + R0() * 110;
    const m = new THREE.Mesh(new THREE.ConeGeometry(90 + R0() * 80, h, 5), kit.mat(R0() < 0.5 ? 0x9a8fa0 : 0x8f879c, { roughness: 1 }));
    m.position.set(Math.cos(a) * r, h / 2 + 8, Math.sin(a) * r - 120); m.rotation.y = R0() * 3; scene.add(m);
  }

  // road
  kit.box(scene, [900, 0.05, 6], 0xb99a6e, [0, -0.01, RZ]);
  instBoxes(scene, kit.mat(0xffffff), Array.from({ length: 160 }, (_, i) => ({ p: [-400 + i * 5 + R0(), 0.04, RZ + (R0() - 0.5) * 4], s: [1.5 + R0() * 2, 0.03, 0.4], c: 0xa88a60 })), false);
  kit.box(scene, [200, 0.04, 3.0], 0xc4a679, [-40, -0.01, 20]);
  // driveway from road to hero
  kit.box(scene, [3.2, 0.04, RZ - 6], 0xc4a679, [0, -0.01, (RZ + 6) / 2 + 0.5]);

  // sagebrush + rocks + grass tufts
  const sage = [], rocks = [], tufts = [];
  const okPlant = (x, z) => !inNotch(x, z) && !(Math.abs(z - RZ) < 4) && !(Math.abs(z - 20) < 1.8 && x < 60) && !(Math.abs(x - HX) < 9 && Math.abs(z - HZ) < 8) && !(Math.abs(x) < 12 && z > 3 && z < 15) && !(Math.abs(x) < 2.5 && z > 3 && z < RZ);
  const nearHome = (x, z) => homes.some(h => Math.abs(x - h.x) < 7 && z < h.zF + 3 && z > h.zF - 12);
  for (let n = 0; n < 5200; n++) {
    const x = -110 + R0() * 220, z = -88 + R0() * 146;
    if (!okPlant(x, z) || nearHome(x, z)) continue;
    const s = 0.35 + R0() * 0.6;
    sage.push({ p: [x, hAt(x, z) + s * 0.45, z], s: [s * 1.3, s, s * 1.2], ry: R0() * 3, c: [0x8f9f7a, 0x9aa884, 0x7f8f6c, 0xa3ac8a][Math.floor(R0() * 4)] });
  }
  // dense strip along the hook path
  for (let n = 0; n < 900; n++) {
    const x = -80 + R0() * 80, z = 17 + R0() * 13;
    if (Math.abs(z - 24.2) < 0.7 || Math.abs(z - 20) < 1.8) continue;
    const s = 0.25 + R0() * 0.5;
    sage.push({ p: [x, s * 0.45, z], s: [s * 1.3, s, s * 1.2], ry: R0() * 3, c: [0x8f9f7a, 0x9aa884, 0x7f8f6c, 0xa3ac8a][Math.floor(R0() * 4)] });
  }
  for (let n = 0; n < 1400; n++) { const x = -110 + R0() * 220, z = -88 + R0() * 146; if (!okPlant(x, z)) continue; const s = 0.15 + R0() * 0.45; rocks.push({ p: [x, hAt(x, z) + s * 0.2, z], s: [s * 1.4, s * 0.7, s], ry: R0() * 3, c: [0xb08f6a, 0x9c8063, 0xc2a27c][Math.floor(R0() * 3)] }); }
  for (let n = 0; n < 400; n++) { const x = -75 + R0() * 72, z = 19 + R0() * 10; const s = 0.15 + R0() * 0.4; rocks.push({ p: [x, s * 0.2, z], s: [s * 1.4, s * 0.7, s], ry: R0() * 3, c: [0xb08f6a, 0x9c8063, 0xc2a27c][Math.floor(R0() * 3)] }); }
  for (let n = 0; n < 2600; n++) { const x = -110 + R0() * 220, z = -88 + R0() * 146; if (!okPlant(x, z) || nearHome(x, z)) continue; tufts.push({ p: [x, hAt(x, z) + 0.12, z], s: [0.12, 0.3 + R0() * 0.3, 0.12], rz: (R0() - 0.5) * 0.6, ry: R0() * 3, c: [0xc9b77a, 0xb8a86a][Math.floor(R0() * 2)] }); }
  instGeo(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff, { roughness: 1 }), sage);
  instGeo(scene, new THREE.DodecahedronGeometry(1, 0), kit.mat(0xffffff), rocks);
  instGeo(scene, new THREE.ConeGeometry(1, 1, 4), kit.mat(0xffffff), tufts, false);

  // ---------------- props ----------------
  function pickup(color) {
    const g = new THREE.Group();
    kit.box(g, [4.8, 0.75, 1.9], color, [0, 0.45, 0]);
    kit.box(g, [1.9, 0.85, 1.85], color, [0.9, 1.15, 0]);
    kit.box(g, [1.95, 0.5, 1.87], 0x2d3a46, [0.95, 1.3, 0]);
    kit.box(g, [2.2, 0.35, 1.9], 0x6b4a30, [-1.2, 1.15, 0]);      // load of tyres/planks in the bed
    const wh = [];
    for (const [dx, dz] of [[1.6, 0.9], [-1.5, 0.9], [1.6, -0.9], [-1.5, -0.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.42, dz); g.add(w); wh.push(w); }
    scene.add(g); return g;
  }
  const trucks = [pickup(0xc0473a), pickup(0x4f7fb0), pickup(0xe0d6c4)];

  function worker(parent, [x, y, z], shirt = 0x3f6fa8, seed = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const body = new THREE.Group(); g.add(body);
    const legs = [];
    for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.8, 0.12 * s); body.add(piv); kit.box(piv, [0.17, 0.8, 0.17], 0x3a3f52, [0, -0.8, 0]); legs.push(piv); }
    kit.box(body, [0.36, 0.62, 0.5], shirt, [0, 0.78, 0]);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0xb98560)); head.position.y = 1.58; head.castShadow = true; body.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 12), kit.mat(0xd8c08a)); hat.position.y = 1.7; body.add(hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.16, 10), kit.mat(0xd8c08a)); crown.position.y = 1.78; body.add(crown);
    const arms = new THREE.Group(); arms.position.set(0, 1.32, 0); body.add(arms);
    for (const s of [1, -1]) kit.box(arms, [0.13, 0.58, 0.13], shirt, [0.05, -0.58, 0.24 * s]);
    const ham = new THREE.Group(); ham.position.set(0.05, -0.56, 0); arms.add(ham);
    kit.box(ham, [0.06, 1.0, 0.06], 0x8a6a42, [0, -0.95, 0]);
    kit.box(ham, [0.34, 0.2, 0.2], 0x50565c, [0.0, -1.05, 0]);
    g.userData = { body, arms, legs, ham };
    // swing: arms pivot about z (forward = +x). k in 0..1: 0 = raised high, 1 = slammed down
    g.userData.swing = t => {
      const ph = ((t * 1.7 + seed) % 1 + 1) % 1;
      const k = ph < 0.55 ? ease.inOut(ph / 0.55) * 0 + (1 - ph / 0.55) : ease.in(clamp((ph - 0.55) / 0.2));
      // k: 1 -> 0 raise slowly, then 0 -> 1 slam
      const raise = ph < 0.55 ? ease.inOut(ph / 0.55) : 1 - ease.in(clamp((ph - 0.55) / 0.2));
      arms.rotation.z = lerp(-0.25, 2.6, raise);
      body.rotation.z = lerp(-0.18, 0.12, raise);
      return ph >= 0.74 && ph < 0.8;          // impact moment
    };
    g.userData.walk = (t, onn = true) => {
      const k = onn ? 1 : 0;
      legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + seed + i * Math.PI) * 0.5));
      arms.rotation.z = k * Math.sin(t * 7 + seed) * 0.25;
      body.position.y = k * Math.abs(Math.sin(t * 7 + seed)) * 0.05;
    };
    return g;
  }

  // tyre geometry (lying flat)
  const TR = 0.3, TT = 0.11, CH = 0.22;
  const tyreGeo = new THREE.TorusGeometry(TR, TT, 6, 14); tyreGeo.rotateX(Math.PI / 2);
  const fillGeo = new THREE.CylinderGeometry(TR + 0.02, TR + 0.02, 0.18, 12);
  const tyreUprightGeo = new THREE.TorusGeometry(TR, TT, 6, 14);
  const rubberM = kit.mat(RUBBER, { roughness: 0.7 }), dirtM = kit.mat(DIRT);

  // ---------------- home builder ----------------
  const plasterM = kit.mat(ADOBE), plasterL = kit.mat(ADOBE_L), roofM = kit.mat(0xb7a690), frameM = kit.mat(0x7a5a3a);
  const panelM = new THREE.MeshStandardMaterial({ color: 0x23324a, roughness: 0.3, metalness: 0.5 });
  const endCapGeo = (() => { const s = new THREE.Shape(); s.moveTo(0.9, 0); s.lineTo(3.7, 0); s.lineTo(3.7, 0.95); s.lineTo(1.15, 3.15); s.lineTo(0.9, 3.15); s.lineTo(0.9, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false }); g.rotateY(-Math.PI / 2); return g; })();
  // glass slope: from (y 0.85, z 3.6) to (y 3.05, z 1.2)
  const GA = Math.atan2(2.2, 2.4), GL = Math.hypot(2.2, 2.4);
  function buildHome(h) {
    const g = new THREE.Group(); g.position.set(h.x, h.y, h.zF - 3.8); scene.add(g);
    const P = {};
    if (!h.hero) {
      // plastered U walls (tyres hidden inside)
      kit.box(g, [0.85, 2.45, 7.6], ADOBE, [-3.9, 0, -2.8], { material: plasterM });
      kit.box(g, [0.85, 2.45, 7.6], ADOBE, [3.9, 0, -2.8], { material: plasterM });
      kit.box(g, [8.65, 2.45, 0.85], ADOBE, [0, 0, -6.4], { material: plasterM });
    }
    // roof (slopes down to the back) + parapet
    const roof = new THREE.Group(); g.add(roof);
    const slab = kit.box(roof, [9.4, 0.32, 8.6], 0, [0, 0, 0], { material: roofM, center: true }); slab.position.set(0, 2.8, -2.7); slab.rotation.x = 0.06;
    kit.box(roof, [9.5, 0.3, 0.3], 0, [0, 2.95, 1.35], { material: frameM });
    P.roof = roof;
    // front: knee wall, end caps, glass
    const front = new THREE.Group(); g.add(front);
    kit.box(front, [8.6, 0.85, 0.35], 0, [0, 0, 3.6], { material: plasterL });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(endCapGeo, plasterM); e.position.set(s * 4.3 + 0.4 * (s < 0 ? 0 : 0), 0, 0); e.position.x = s < 0 ? -3.5 : 4.3; e.castShadow = e.receiveShadow = true; front.add(e); }
    const glass = new THREE.Group(); front.add(glass);
    for (let k = 0; k < 6; k++) {
      const pg = new THREE.Group(); pg.position.set(-3.6 + k * 1.44 + 0.72, 0.85, 3.6); pg.rotation.x = -(Math.PI / 2 - GA); glass.add(pg);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.36, GL, 0.05), GLASS); pane.position.y = GL / 2; pg.add(pane);
      pg.userData.k = k; P['pane' + k] = pg;
    }
    for (let k = 0; k <= 6; k++) { const mul = new THREE.Group(); mul.position.set(-3.6 + k * 1.44, 0.85, 3.6); mul.rotation.x = -(Math.PI / 2 - GA); glass.add(mul); kit.box(mul, [0.1, GL, 0.12], 0, [0, 0, 0], { material: frameM }); }
    P.glass = glass; P.front = front;
    // solar rack on the roof front + cistern lids behind
    const solar = new THREE.Group(); solar.position.set(h.hero ? 0 : -1.5, 3.05, 0.4); g.add(solar);
    for (let k = 0; k < 3; k++) { const pnl = new THREE.Group(); pnl.position.set(k * 1.6 - 1.6, 0, 0); solar.add(pnl); const b = kit.box(pnl, [1.45, 0.06, 1.0], 0, [0, 0, 0], { material: panelM }); b.position.set(0, 0.05, -0.5); pnl.userData.tilt = pnl; }
    P.solar = solar;
    for (const s of [-1, 1]) kit.box(g, [1.6, 0.25, 1.6], 0x9a9488, [s * 5.6, hBase(h.zF - 3.8 - 8.6) - h.y - 0.05, -8.6]);
    // bottle dots on the end caps (outside) so finished homes read
    const dots = [];
    for (const s of [-1, 1]) for (let n = 0; n < 14; n++) { const zz = 1.4 + R0() * 2.0, yy = 0.3 + R0() * Math.min(2.2, 0.9 + (3.6 - zz) * 0.8); dots.push({ p: [s * (s < 0 ? 4.32 : 4.32), yy, zz], s: [0.06, 0.1, 0.1], rz: Math.PI / 2, c: [0x3f8fd0, 0x4caf6a, 0xd89a2e, 0xc04a3a][n % 4] }); }
    instGeo(front, new THREE.CylinderGeometry(1, 1, 1, 8), kit.mat(0xffffff, { emissive: 0x332211, emissiveIntensity: 0.4 }), dots, false);
    // a wind turbine on some
    if (h.hero || R0() < 0.5) {
      const tw = new THREE.Group(); if (h.hero) tw.position.set(2.6, hBase(-7.6) - 0.05, -7.6); else tw.position.set(6.8, hBase(h.zF - 3.8 - 9.5) - h.y, -9.5); g.add(tw);
      const PH = h.hero ? 4.0 : 7;
      const pole = kit.box(tw, [0.18, PH, 0.18], 0xdcdcdc, [0, 0, 0]);
      const hub = new THREE.Group(); hub.position.set(0, PH, 0.25); tw.add(hub);
      kit.box(hub, [0.3, 0.3, 0.5], 0xeeeeee, [0, -0.15, -0.25]);
      for (let k = 0; k < 3; k++) { const b = new THREE.Group(); b.rotation.z = k * Math.PI * 2 / 3; hub.add(b); kit.box(b, [0.16, 1.7, 0.04], 0xf4f4f4, [0, 0, 0.05]); }
      P.turbine = tw; P.hub = hub; P.pole = pole;
    }
    return { g, P };
  }

  // ---------------- hero home ----------------
  const hero = buildHome(homes[0]);
  const HG = hero.g;
  // tyre path: left side (front -> back), back (left -> right), right side (back -> front)
  const XS = 3.9, ZB = -6.4, ZF = 0.9;
  const pathPt = s => {
    const L1 = ZF - ZB, L2 = 2 * XS;
    if (s < L1) return [-XS, ZF - s];
    if (s < L1 + L2) return [-XS + (s - L1), ZB];
    return [XS, ZB + (s - L1 - L2)];
  };
  const PLEN = 2 * (ZF - ZB) + 2 * XS, NC = 11, STEP = 0.8;
  const tyreList = [];
  for (let c = 0; c < NC; c++) {
    const off = (c % 2) * STEP / 2;
    for (let s = off; s <= PLEN + 0.01; s += STEP) { const [x, z] = pathPt(Math.min(s, PLEN)); tyreList.push({ p: [x, c * CH + TT, z], s: [1, 1, 1], ry: 0, c: (c * 7 + Math.round(s * 3)) % 5 === 0 ? 0x38383c : RUBBER, course: c }); }
  }
  const heroRubber = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, emissive: 0xff6a1a, emissiveIntensity: 0 });
  const heroDirt = new THREE.MeshStandardMaterial({ color: DIRT, roughness: 0.95, emissive: 0xff5a10, emissiveIntensity: 0 });
  const tyresI = instGeo(HG, tyreGeo, heroRubber, tyreList);
  const fillI = instGeo(HG, fillGeo, heroDirt, tyreList.map(o => ({ ...o, p: [o.p[0], o.p[1] - 0.01, o.p[2]], c: [0x9c7149, 0x8e6640, 0xa77a50][Math.floor(R0() * 3)] })));
  blockers.push(tyresI);
  const NT = tyreList.length;
  // interior
  const inside = new THREE.Group(); HG.add(inside);
  kit.box(inside, [7.0, 0.04, 9.8], 0xc79a6a, [0, 0, -1.6]);
  const planterG = new THREE.Group(); inside.add(planterG);
  kit.box(planterG, [7.6, 0.75, 0.9], 0x9a6a44, [0, 0, 2.75]);
  kit.box(planterG, [7.5, 0.05, 0.8], 0x5a3d26, [0, 0.72, 2.75]);
  const plants = [];
  for (let n = 0; n < 34; n++) { const s = 0.18 + R0() * 0.32; plants.push({ p: [-3.6 + R0() * 7.2, 0.8 + s, 2.45 + R0() * 0.6], s: [s, s * 1.4, s], ry: R0() * 3, c: [0x5f9e48, 0x77b357, 0x4c8a3c, 0x8cc063][n % 4] }); }
  const plantsI = instGeo(planterG, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff), plants);
  // banana-ish tall plants
  for (const x of [-2.8, 0.6, 2.9]) { const st = kit.box(planterG, [0.12, 1.6, 0.12], 0x6b8f3a, [x, 0.75, 2.8]); for (let k = 0; k < 4; k++) { const lf = kit.box(planterG, [0.9, 0.05, 0.3], 0x5a9a40, [x, 2.2 - k * 0.12, 2.8]); lf.rotation.y = k * 0.8; lf.rotation.z = 0.35; } }
  // kitchen sink counter (back left), toilet (back right), table, sofa
  kit.box(inside, [2.4, 0.9, 0.7], 0xe8dcc8, [-2.2, 0, -5.4]);
  const sinkBowl = kit.box(inside, [0.6, 0.06, 0.45], 0x9fb4c0, [-2.2, 0.9, -5.35]);
  kit.box(inside, [0.08, 0.35, 0.08], 0xc0c0c0, [-2.2, 0.9, -5.65]);
  const toilet = new THREE.Group(); toilet.position.set(2.6, 0, -5.4); inside.add(toilet);
  kit.box(toilet, [0.45, 0.42, 0.6], 0xf4f4f4, [0, 0, 0.1]); kit.box(toilet, [0.5, 0.6, 0.22], 0xf4f4f4, [0, 0.35, -0.25]);
  kit.box(inside, [1.4, 0.75, 0.9], 0x8a6040, [0.6, 0, -2.0]);
  kit.box(inside, [2.2, 0.45, 0.8], 0x4a7a8a, [-2.4, 0, -0.8]); kit.box(inside, [2.2, 0.5, 0.2], 0x4a7a8a, [-2.4, 0.45, -1.15]);
  const resident = worker(inside, [1.0, 0, -1.9], 0xe8a03a, 1.3); resident.rotation.y = Math.PI / 2 + 0.5;
  resident.userData.ham.visible = false;
  const thIn = thermometer(kit, inside, [3.05, 0.3, -0.1], 2.0); thIn.scale.setScalar(0.45);
  // bottle wall partition (x = -0.9, z -6.0 .. -2.9), built in S14
  const BW = { x: -0.9, z0: -5.95, z1: -2.9, h: 2.4 };
  const bwRows = 9;
  const bwMortar = [];
  for (let r = 0; r < bwRows; r++) bwMortar.push(kit.box(inside, [0.32, BW.h / bwRows, BW.z1 - BW.z0], 0xeee0c4, [BW.x, r * BW.h / bwRows, (BW.z0 + BW.z1) / 2]));
  const bottleList = [];
  for (let r = 0; r < bwRows; r++) for (let k = 0; k < 11; k++) {
    const z = BW.z0 + 0.2 + k * (BW.z1 - BW.z0 - 0.4) / 10 + (r % 2) * 0.12, y = (r + 0.5) * BW.h / bwRows;
    const isCan = (r + k) % 5 === 2;
    bottleList.push({ p: [BW.x, y, z], s: [0.09, 0.36, 0.09], rz: Math.PI / 2, c: isCan ? 0xc8ccd0 : [0x2f7fd0, 0x3fae5a, 0xe09a20, 0xc83c34, 0x46c0c8][(r * 3 + k) % 5], r, can: isCan });
  }
  const bottleM = new THREE.MeshBasicMaterial({ color: 0x777777 });
  const bottlesI = instGeo(inside, new THREE.CylinderGeometry(1, 1, 1, 10), bottleM, bottleList, false);
  // coloured light spots on the floor from the bottle wall
  const spots = [];
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.16 + R0() * 0.1, 12), new THREE.MeshBasicMaterial({ color: [0x4fa0ff, 0x58e07a, 0xffb43a, 0xff5a4a][n % 4], transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(BW.x + 0.5 + R0() * 1.4, 0.05, BW.z0 + 0.3 + R0() * 2.6); inside.add(m); spots.push(m); }
  // cisterns (x-ray) behind the berm
  const xrayM = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.35, depthTest: false, depthWrite: false });
  const waterXM = new THREE.MeshBasicMaterial({ color: 0x2f8fe0, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false });
  const cisterns = [];
  for (const s of [-1, 1]) {
    const cg = new THREE.Group(); cg.position.set(s * 5.6, 0.6, -8.6); HG.add(cg);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.6, 20, 1, true), xrayM); shell.position.y = 1.3; shell.renderOrder = 6; cg.add(shell);
    const wgeo = new THREE.CylinderGeometry(1.12, 1.12, 1, 20); wgeo.translate(0, 0.5, 0);
    const wat = new THREE.Mesh(wgeo, waterXM); wat.renderOrder = 7; cg.add(wat);
    cisterns.push({ cg, wat });
  }
  // gutter + downpipes water (x-ray)
  const gutterWater = []; for (const s of [-1, 1]) { const m = kit.rod(HG, [0, 2.48, -7.05], [s * 5.6, 2.48, -7.05], 0.09, 0x2f8fe0, { material: waterXM }); m.renderOrder = 7; gutterWater.push(m); }
  const pipeWater = []; for (const s of [-1, 1]) { const m = kit.rod(HG, [s * 5.6, 2.48, -7.05], [s * 5.6, 2.0, -8.6], 0.09, 0x2f8fe0, { material: waterXM }); m.renderOrder = 7; pipeWater.push(m); }
  kit.box(HG, [11.4, 0.2, 0.3], 0x8a8a84, [0, 2.35, -7.05]);
  // battery bank by the right end cap
  const batt = new THREE.Group(); batt.position.set(5.3, 0, 2.6); HG.add(batt);
  kit.box(batt, [0.9, 1.3, 1.6], 0x5a6068, [0, 0, 0]);
  const battBars = []; for (let k = 0; k < 4; k++) { kit.box(batt, [0.04, 1.0, 0.28], 0x22262a, [0.46, 0.15, -0.6 + k * 0.4]); const b = kit.box(batt, [0.06, 1, 0.22], 0x5cff7a, [0.48, 0.15, -0.6 + k * 0.4], { emissive: 0x2fe05a, emissiveIntensity: 0.8 }); b.geometry = b.geometry.clone(); b.geometry.translate(0, 0.5, 0); b.position.y = 0.15; battBars.push(b); }
  // outdoor garden bed (gets the 4th use)
  const garden = new THREE.Group(); garden.position.set(-2.6, 0, 6.2); HG.add(garden);
  kit.box(garden, [3.2, 0.4, 1.4], 0x8a6040, [0, 0, 0]);
  const gPlants = []; for (let n = 0; n < 14; n++) { const s = 0.18 + R0() * 0.22; gPlants.push({ p: [-1.4 + R0() * 2.8, 0.45 + s, -0.5 + R0() * 1.0], s: [s, s * 1.3, s], ry: R0() * 3, c: [0x6fae4f, 0x8cc063, 0xe0c040][n % 3] }); }
  instGeo(garden, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff), gPlants);
  // dry pipe stub + tap in front (S9)
  const tap = new THREE.Group(); tap.position.set(3.2, 0, 7.6); HG.add(tap);
  kit.box(tap, [0.12, 0.9, 0.12], 0x7d858c, [0, 0, 0]); kit.box(tap, [0.35, 0.1, 0.1], 0x7d858c, [0.12, 0.85, 0]);
  kit.box(tap, [0.1, 0.12, 0.1], 0x7d858c, [0.27, 0.72, 0]); kit.box(tap, [0.24, 0.06, 0.06], 0xc0392b, [0, 0.98, 0]);
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), kit.mat(0x5aa8e0)); tap.add(drip);
  const tumble = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0xb09060, wireframe: true })); scene.add(tumble);
  const tumble2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshStandardMaterial({ color: 0xa08050, wireframe: true })); scene.add(tumble2);
  // garden tyre wall (S13 gag + finale perch): 3 tyres high at front right
  const gw = new THREE.Group(); gw.position.set(6.2, 0, 7.0); HG.add(gw);
  for (let c = 0; c < 2; c++) for (let k = 0; k < 4; k++) { const x = k * 0.8 + (c % 2) * 0.4; const t1 = new THREE.Mesh(tyreGeo, rubberM); t1.position.set(x, c * CH + TT, 0); t1.castShadow = true; gw.add(t1); const f = new THREE.Mesh(fillGeo, dirtM); f.position.set(x, c * CH + TT - 0.01, 0); gw.add(f); }
  // Gus's tyre (empty) next to the garden wall + his pebble pile
  const gusTyre = new THREE.Group(); gusTyre.position.set(4.9, 0, 8.4); HG.add(gusTyre);
  { const t1 = new THREE.Mesh(tyreGeo, rubberM); t1.position.y = TT; t1.castShadow = true; gusTyre.add(t1); }
  const gusFill = new THREE.Mesh(fillGeo, dirtM); gusFill.scale.y = 0.06; gusFill.position.y = 0.03; gusTyre.add(gusFill);
  const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05, 0), kit.mat(0x9a8a7a)); scene.add(pebble);
  const pebPile = []; for (let n = 0; n < 6; n++) { const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05, 0), kit.mat(0x9a8a7a)); p.position.set(4.9 + (R0() - 0.5) * 0.3, 0.05, 9.4 + (R0() - 0.5) * 0.3); HG.add(p); pebPile.push(p); }

  // other homes
  const others = homes.slice(1).map(h => ({ h, ...buildHome(h) }));

  // ---------------- timber house (naive) ----------------
  const TH = new THREE.Group(); TH.position.set(HX, 0, HZ); TH.rotation.y = -0.25; scene.add(TH);
  const studs = [];
  const studM = kit.mat(0xd9b27a);
  for (let k = 0; k <= 13; k++) for (const z of [-3, 3]) studs.push(kit.box(TH, [0.1, 2.6, 0.14], 0, [-4 + k * 8 / 13, 0, z], { material: studM }));
  for (let k = 1; k < 10; k++) for (const x of [-4, 4]) studs.push(kit.box(TH, [0.14, 2.6, 0.1], 0, [x, 0, -3 + k * 6 / 10], { material: studM }));
  studs.forEach(s => { s.geometry = s.geometry.clone(); s.geometry.translate(0, 1.3, 0); s.position.y = 0; });
  const panels = [];
  const wallM = kit.mat(0xe9d7b5, { unique: true });
  panels.push(kit.box(TH, [8.1, 2.6, 0.12], 0, [0, 0, 3.05], { material: wallM }), kit.box(TH, [8.1, 2.6, 0.12], 0, [0, 0, -3.05], { material: wallM }), kit.box(TH, [0.12, 2.6, 6.1], 0, [4.05, 0, 0], { material: wallM }), kit.box(TH, [0.12, 2.6, 6.1], 0, [-4.05, 0, 0], { material: wallM }));
  const win = []; for (const x of [-2.2, 2.2]) win.push(kit.box(TH, [1.2, 1.0, 0.16], 0x8fb8d6, [x, 1.1, 3.05])); win.push(kit.box(TH, [0.9, 2.0, 0.16], 0x7a5030, [0, 0, 3.06]));
  const roofT = new THREE.Group(); roofT.position.y = 2.6; TH.add(roofT);
  for (const s of [-1, 1]) { const r = kit.box(roofT, [8.8, 0.14, 3.7], 0x7d4a3a, [0, 0, 0], { center: true }); r.position.set(0, 0.95, s * 1.6); r.rotation.x = s * 0.55; }
  const thOut = thermometer(kit, scene, [HX + 5.6, 0, HZ + 2.5], 2.6); thOut.scale.setScalar(0.6);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 12), new THREE.MeshBasicMaterial({ color: 0xf4f0ff, fog: false })); scene.add(moon);
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.6, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffd34a, fog: false })); scene.add(sunBall);
  // heater + AC with a dangling plug -> dropped from the script; keep a small chimney for the timber house
  kit.box(roofT, [0.6, 1.4, 0.6], 0x8a7a70, [2.5, 0.4, -1.0]);

  // ---------------- rolling tyres (S3) + rammed tyre (S4) ----------------
  const rollers = [];
  for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(tyreUprightGeo, rubberM); m.castShadow = true; scene.add(m); rollers.push({ m, z: 1.5 + (k % 3) * 1.1 - 1.0, delay: k * 0.14 - 0.1, x1: -1.6 + (k % 3) * 1.4 + Math.floor(k / 3) * 0.5, stack: Math.floor(k / 3) }); }
  const ramT = new THREE.Group(); ramT.position.set(XS, 0, ZF); HG.add(ramT);
  { const t1 = new THREE.Mesh(tyreGeo, rubberM); t1.position.y = TT; t1.castShadow = true; ramT.add(t1); }
  const ramFill = new THREE.Mesh(fillGeo, heroDirt); ramFill.position.y = 0.02; ramT.add(ramFill);
  const ramWorker = worker(HG, [XS - 1.05, 0, ZF], 0x3f6fa8, 0.1);
  const wheelbarrow = new THREE.Group(); wheelbarrow.position.set(XS - 1.9, 0, ZF - 1.4); HG.add(wheelbarrow);
  kit.box(wheelbarrow, [1.0, 0.4, 0.6], 0x3d7a4a, [0, 0.35, 0]); kit.box(wheelbarrow, [0.9, 0.12, 0.5], DIRT, [0, 0.72, 0]);
  { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10), kit.mat(0x222222)); wh.rotation.x = Math.PI / 2; wh.position.set(0.6, 0.2, 0); wheelbarrow.add(wh); }
  const shovel = kit.box(wheelbarrow, [0.05, 1.1, 0.05], 0x8a6a42, [-0.3, 0.5, 0.2]); shovel.rotation.z = 0.6;
  const puff = particleCloud(scene, 40, [0xc9a978, 0xb08f6a, 0xd8bf94], 11);
  // builder on the wall top in S5
  const stackWorker = worker(HG, [0, 0, ZB + 0.0], 0xc0473a, 0.6); stackWorker.rotation.y = Math.PI / 2;
  const stackWorker2 = worker(HG, [-XS, 0, -2.0], 0x4a8a5a, 0.3);
  // gag worker (S13) ramming a garden tyre
  const gagWorker = worker(HG, [5.1, 0, 7.0], 0x3f6fa8, 0.45); gagWorker.rotation.y = 0;
  // people & visitors for the finale
  const walkers = []; for (let k = 0; k < 8; k++) { const w = worker(scene, [0, 0, 0], [0xe8a03a, 0x3f6fa8, 0xc0473a, 0x6a5a9a, 0x4a8a5a][k % 5], k * 0.7); w.userData.ham.visible = false; walkers.push(w); }

  // heat arrows (S7)
  const arrows = [];
  const arrowGeo = new THREE.ConeGeometry(0.22, 0.6, 8); arrowGeo.rotateZ(-Math.PI / 2);
  const arrowM = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.9, depthWrite: false });
  for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(arrowGeo, arrowM); HG.add(m); const side = k % 3; arrows.push({ m, side, y: 0.5 + (Math.floor(k / 3) % 3) * 0.7, o: (k * 0.37) % 1, z: -5.2 + (k % 6) * 0.9 }); }
  // sun rays (S6)
  const rays = [];
  const rayM = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.0, depthWrite: false, fog: false });
  for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 30), rayM); HG.add(r); rays.push({ r, x: -3.4 + k * 1.15 }); }

  // weather particles
  const snow = particleCloud(scene, 260, [0xffffff, 0xeef6ff], 7);
  const heat = particleCloud(scene, 220, [0xffb15a, 0xffd28a, 0xff8a3a], 8);
  const rain = particleCloud(scene, 360, [0x8fc8f0, 0xbfe2ff], 9, new THREE.BoxGeometry(0.25, 3.0, 0.25));
  const dust = particleCloud(scene, 120, [0xd8bf94, 0xc9a978, 0xe6d0a8], 3);
  const waterDrop = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), new THREE.MeshBasicMaterial({ color: 0x2f9fff, depthTest: false, transparent: true })); waterDrop.renderOrder = 8; HG.add(waterDrop);
  const rings = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0x6fd0ff, depthTest: false, transparent: true })); m.rotation.x = Math.PI / 2; m.renderOrder = 8; HG.add(m); rings.push(m); }

  // Gus
  const GS = 0.42;
  const gus = kit.pigeon(scene, GS);
  const gusBeak = new THREE.Vector3();

  // ---------------- overlays ----------------
  const hud = [];
  const addHud = (text, ox, oy, a, b, h = 1.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color }); hud.push({ s, ox, oy, a, b }); return s; };
  const liveHud = (ox, oy, a, b, h = 1.0, color = '#ffffff', maxChars = 11) => { const s = liveLabel(scene, [0, 0, 0], h, { color, maxChars }); hud.push({ s, ox, oy, a, b }); return s; };
  const noL = liveHud(0, 0.72, wPower - 0.15, T1(0) + 0.12, 1.1, '#ffffff', 14);
  addHud('TIMBER HOUSE', 0, 0.72, wTimber - 0.1, T1(1) + 0.12, 1.0);
  const fbL = liveHud(0, 0.72, wFreeze - 0.1, T1(2) + 0.12, 1.1, '#bfe4ff', 15);
  addHud('OLD TYRES', 0, 0.72, wTyres - 0.1, T1(3) + 0.12, 1.2, '#ffe2b8');
  addHud('140 kg', 0, 0.72, w140 - 0.05, T1(4) + 0.12, 1.3, '#ffffff');
  addHud('U-SHAPED WALL', 0, 0.74, wU - 0.1, T1(5) + 0.12, 1.0, '#ffe2b8');
  addHud('FACES THE WINTER SUN', 0, 0.74, wWinter - 0.4, T1(6) + 0.12, 0.85, '#fff0b0');
  const tmL = liveHud(0, 0.74, wDay - 0.3, T1(7) + 0.12, 0.95, '#ffd2a8', 17);
  addHud('STEADY INSIDE', 0, 0.74, wSteady - 0.1, T1(8) + 0.12, 1.0, '#ffe2b8');
  addHud('NO WATER PIPE', 0, 0.74, wPipe - 0.1, T0(10), 1.0, '#ffd2c2');
  addHud('RAIN + SNOW', 0, 0.74, wRoof - 0.05, T1(10) + 0.12, 1.0, '#bfe4ff');
  const useL = liveHud(0, 0.74, wFour - 0.1, T1(11) + 0.12, 0.95, '#bfe4ff', 18);
  const pwL = liveHud(0, 0.74, wSolar - 0.1, T1(12) + 0.12, 1.0, '#fff0b0', 14);
  addHud('GLOWING BOTTLES', 0, 0.74, wGlow - 0.3, T1(14) + 0.12, 0.95, '#ffe2b8');
  addHud('OFF-GRID NEIGHBOURHOOD', 0, 0.74, wNeigh - 0.1, T1(15) + 0.12, 0.8, '#ffffff');
  addHud('TYRE HOUSES', 0, 0.76, T0(16) + 0.4, T1(16) + 0.12, 1.1, '#fff4e0');
  addHud('Taos, New Mexico', 0, 0.5, T0(16) + 0.9, T1(16) + 0.12, 0.72, '#ffe2b8');
  const bubbleG = kit.bubble(scene, 'Nearly done!', [0, 0, 0], 0.9);
  const bubbleN = kit.bubble(scene, 'Next?', [0, 0, 0], 0.95);
  const BG = { a: wCentury - 0.2, b: T1(13) + 0.12 }, BN = { a: T0(17) + 0.35, b: 1e9 };

  // ---------------- helpers ----------------
  const tmpO = new THREE.Object3D(), tmpC = new THREE.Color();
  let shownTyres = -1;
  const setTyres = n => {
    n = Math.max(0, Math.min(NT, Math.floor(n)));
    if (n === shownTyres) return; shownTyres = n;
    tyresI.count = n; fillI.count = n; tyresI.visible = fillI.visible = n > 0;
  };
  const heroP = hero.P;
  const glassPanes = [0, 1, 2, 3, 4, 5].map(k => heroP['pane' + k]);
  const mulls = heroP.glass.children.filter(c => !c.userData.hasOwnProperty('k'));
  // drop path (hero-local): cistern -> sink -> planter -> toilet -> garden
  const dropPath = [V3(-5.6, 2.2, -8.6), V3(-4.0, 2.0, -6.8), V3(-2.2, 1.4, -5.4), V3(-2.2, 1.0, -5.35), V3(-1.0, 1.0, -1.0), V3(-1.5, 0.95, 2.6), V3(1.5, 0.95, 2.7), V3(2.2, 0.8, -1.5), V3(2.6, 0.6, -5.3), V3(3.6, 0.3, 0.5), V3(0.0, 0.3, 4.6), V3(-2.6, 0.6, 6.2)];
  const dropCurve = new THREE.CatmullRomCurve3(dropPath);
  const dropT = [[T0(11), 0], [wDrink, 0.27], [wPlant, 0.5], [wToilet, 0.72], [wGarden, 1.0]];
  const dropU = t => { if (t <= dropT[0][0]) return 0; for (let k = 1; k < dropT.length; k++) if (t < dropT[k][0]) return lerp(dropT[k - 1][1], dropT[k][1], ease.inOut((t - dropT[k - 1][0]) / (dropT[k][0] - dropT[k - 1][0]))); return 1; };
  const ringAt = [V3(-2.2, 1.0, -5.35), V3(0, 0.9, 2.7), V3(2.6, 0.5, -5.3), V3(-2.6, 0.5, 6.2)];

  // ---------------- update ----------------
  let goldK = 0, shotI = 0;
  const dayBg = scene.background, nightBg = new THREE.Color(0x1b2a4a);
  const sunI0 = sun.intensity;
  on(t => {
    const si = S.findIndex((s, i) => t >= s.t0 && (i === S.length - 1 || t < S[i + 1].t0));
    shotI = si;
    goldK = ease.inOut(prog(t, T0(16) - 0.2, 1.6, ease.linear));
    // night in the first half of S2
    const night = si === 2 && t < wBake - 0.1;
    if (night) { scene.background = nightBg; sun.intensity = 0.35; hemi.intensity = 0.55; scene.fog.color.set(0x1b2a4a); }
    else { if (scene.background === nightBg) { scene.background = dayBg; sun.intensity = sunI0; hemi.intensity = 1.5; scene.fog.color.set(style.PALETTE.skyHorizon); } setGolden(goldK); }
    // HUD
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); });
    noL.userData.set(t < wWater0 - 0.1 ? 'NO POWER LINES' : t < wGas - 0.1 ? 'NO WATER MAINS' : 'NO GAS');
    fbL.userData.set(t < wBake - 0.1 ? 'FREEZING NIGHTS' : 'BAKING DAYS');
    tmL.userData.set(t < wNight - 0.15 ? 'DAY: SOAKS UP HEAT' : 'NIGHT: GIVES IT BACK');
    useL.userData.set(t < wDrink - 0.1 ? 'USED UP TO 4 TIMES' : t < wPlant - 0.1 ? '1  DRINK + WASH' : t < wToilet - 0.1 ? '2  INDOOR PLANTERS' : t < wGarden - 0.1 ? '3  TOILET' : '4  GARDEN');
    pwL.userData.set(t < wWind - 0.1 ? 'SOLAR' : t < wBatt - 0.1 ? 'SOLAR + WIND' : 'BATTERIES FULL');
    kit.popScale(bubbleG, t >= BG.a && t < BG.b ? popK(t, BG.a, 0.3) : 0);
    kit.popScale(bubbleN, t >= BN.a ? popK(t, BN.a, 0.3) : 0);

    // trucks on the road (always moving)
    trucks.forEach((tr, k) => { const dirn = k === 1 ? -1 : 1; const x = dirn * (-90 + ((t * (11 + k * 2) + k * 70) % 180)); tr.position.set(x, 0, RZ + (dirn > 0 ? 1.5 : -1.5)); tr.rotation.y = dirn > 0 ? 0 : Math.PI; tr.visible = true; });
    // hook truck: drives alongside the camera in S0
    if (si === 0) { trucks[0].position.set(-52 + 12.6 * t, 0, 20.0); trucks[0].rotation.y = 0; }

    // timber house: build in S1, day/night in S2, gone from S3
    TH.visible = si <= 2 || si >= 15; thOut.visible = si === 2;
    const bS = prog(t, T0(1) + 0.1, D(1) * 0.55, ease.linear);
    studs.forEach((s, k) => { const q = si >= 2 || si === 0 ? (si === 0 ? 0 : 1) : clamp(bS * studs.length * 1.0 / 1 - k * 0.9 / 1 * 1, 0, 1); const qq = si === 1 ? clamp((bS * (studs.length + 8) - k) / 8) : q; s.scale.y = Math.max(0.001, ease.out(qq)); s.visible = qq > 0.001; });
    const pK = si === 1 ? prog(t, T0(1) + D(1) * 0.55, D(1) * 0.35, ease.out) : si >= 2 ? 1 : 0;
    panels.concat(win).forEach((p, k) => { const q = clamp(pK * 1.6 - k * 0.12); p.visible = q > 0.01; p.scale.y = Math.max(0.01, q); });
    roofT.visible = pK > 0.6 || si >= 2; roofT.position.y = 2.6 + (si === 1 ? (1 - prog(t, T0(1) + D(1) * 0.75, 0.5, ease.out)) * 4 : 0);
    if (si >= 15) { TH.visible = false; thOut.visible = false; }
    wallM.color.set(night ? 0xcfe2f2 : si === 2 ? 0xf0cfa0 : 0xe9d7b5);
    thOut.userData.set(si === 2 ? (night ? 0.12 + 0.03 * Math.sin(t * 5) : 0.95 + 0.03 * Math.sin(t * 5)) : 0.5);
    moon.visible = si === 2 && night; sunBall.visible = si === 2 && !night;
    if (moon.visible) moon.position.set(HX + 2 + (t - T0(2)) * 3, 11 + (t - T0(2)) * 1.5, HZ - 40);
    if (sunBall.visible) sunBall.position.set(HX + 12 + (t - wBake) * 3, 12 + (t - wBake) * 1.5, HZ - 40);

    // rolling tyres S3 (pile in front of the dug plot)
    rollers.forEach((r, k) => {
      const vis = si === 3; r.m.visible = vis; if (!vis) return;
      const u = clamp((t - T0(3) - r.delay) / 1.6);
      const x = lerp(9, r.x1, ease.out(u));
      const yy = TR + TT + r.stack * 0.0;
      r.m.position.set(x, yy + (u < 1 ? Math.abs(Math.sin(u * 9)) * 0.25 * (1 - u) : 0), r.z + 3.2);
      r.m.rotation.set(0, 0, (9 - x) / (TR + TT));
      if (u >= 1) { const q = clamp((t - T0(3) - r.delay - 1.6) / 0.3); r.m.rotation.x = lerp(0, Math.PI / 2, ease.out(q)) ; r.m.position.y = lerp(yy, TT + r.stack * CH, ease.out(q)); }
    });

    // rammed tyre S4
    ramT.visible = si === 4 || si === 3; ramWorker.visible = si === 4; wheelbarrow.visible = si === 4 || si === 5;
    const fillK = si === 4 ? prog(t, T0(4) + 0.3, w140 - T0(4) - 0.2, ease.linear) : si > 4 ? 1 : 0;
    ramFill.scale.set(1 + fillK * 0.08, Math.max(0.05, fillK), 1 + fillK * 0.08); ramFill.position.y = 0.01 + fillK * 0.09;
    ramT.children[0].scale.set(1 + fillK * 0.06, 1, 1 + fillK * 0.06);
    heroDirt.emissiveIntensity = 0;
    if (si === 4) { const hit = ramWorker.userData.swing(t); ramWorker.rotation.y = 0; ramWorker.position.y = 0; ramT.position.y = hit ? -0.02 : 0; }
    puff.visible = si === 4 || si === 13;
    // tyre walls: none until S5, then stack course by course
    const stK = si === 5 ? prog(t, T0(5) + 0.15, D(5) - 0.5, ease.linear) : si > 5 ? 1 : 0;
    setTyres(stK * NT);
    stackWorker.visible = si === 5; stackWorker2.visible = si === 5;
    if (si === 5) { const c = Math.floor(stK * NC); stackWorker.position.y = Math.min(NC - 1, c) * CH + 0.22; stackWorker.userData.swing(t); stackWorker2.position.y = Math.max(0, c - 1) * CH + 0.22; stackWorker2.userData.swing(t + 0.3); }
    // roof + glass: S6
    const rK = si === 6 ? prog(t, T0(6) - 0.05, 0.7, ease.out) : si > 6 ? 1 : 0;
    heroP.roof.visible = rK > 0.01; heroP.roof.position.y = (1 - rK) * 6;
    heroP.front.visible = si >= 6;
    const gK = si === 6 ? prog(t, T0(6) + 0.6, wGlass - T0(6) + 0.6, ease.linear) : si > 6 ? 1 : 0;
    glassPanes.forEach((p, k) => { const q = clamp(gK * 7 - k); p.visible = q > 0.01; p.position.y = 0.85 + (1 - ease.out(q)) * 4; });
    mulls.forEach(m => (m.visible = gK > 0.05));
    rays.forEach((r, k) => { r.r.visible = si === 6 && t > wWinter - 0.6; const a = 0.42; r.r.position.set(r.x, 2.0 + 15 * Math.sin(a), 2.4 + 15 * Math.cos(a)); r.r.rotation.x = -a; });
    rayM.opacity = si === 6 ? 0.35 * prog(t, wWinter - 0.6, 0.5) * (0.8 + 0.2 * Math.sin(t * 9)) : 0;
    // inside dressing visible once glass is in
    inside.visible = si >= 7; planterG.visible = si >= 7; garden.visible = si >= 7;
    // x-ray: roof hidden in S7 and S11
    if (si === 7 || si === 11) heroP.roof.visible = false;
    // S7 thermal mass glow + arrows
    const dayK = si === 7 ? (t < wNight - 0.15 ? prog(t, T0(7) + 0.2, 0.8) : 1 - prog(t, wNight - 0.15, 0.6)) : 0;
    heroRubber.emissiveIntensity = si === 7 ? 0.25 + 0.55 * dayK + (t >= wNight - 0.15 ? 0.25 * (0.5 + 0.5 * Math.sin(t * 6)) : 0) : 0;
    heroDirt.emissiveIntensity = heroRubber.emissiveIntensity * 0.6;
    heroRubber.color.set(si === 7 ? 0x9a5030 : 0xffffff);
    arrows.forEach(a => {
      const vis = si === 7; a.m.visible = vis; if (!vis) return;
      const inward = t >= wNight - 0.15; const u = ((t * 0.9 + a.o) % 1);
      const d = inward ? lerp(0, 1.6, u) : lerp(1.6, 0, u);  // distance from wall (inward=heat leaving wall into room)
      if (a.side === 0) { a.m.position.set(-XS + 0.5 + d, a.y, a.z); a.m.rotation.set(0, inward ? 0 : Math.PI, 0); }
      else if (a.side === 1) { a.m.position.set(XS - 0.5 - d, a.y, a.z); a.m.rotation.set(0, inward ? Math.PI : 0, 0); }
      else { a.m.position.set(-2.5 + (a.z + 5.2) * 1.0, a.y, ZB + 0.5 + d); a.m.rotation.set(0, inward ? -Math.PI / 2 : Math.PI / 2, 0); }
      a.m.scale.setScalar(0.6 + 0.4 * Math.sin(u * Math.PI));
    });
    arrowM.color.set(t >= wNight - 0.15 ? 0xff6a1a : 0xffc24a);
    sun.intensity = night ? 0.35 : (si === 7 && t >= wNight - 0.15 ? sunI0 * 0.45 : sunI0);
    // S8 inside: thermometer steady
    thIn.userData.set(0.55 + 0.01 * Math.sin(t * 3));
    resident.visible = si >= 7 && si !== 13 && si !== 14; resident.userData.walk(t, si === 8); if (si === 8) { resident.position.set(lerp(-1.6, 2.2, (t - T0(8)) / D(8)), 0, -1.6); resident.rotation.y = 0; } else { resident.position.set(1.0, 0, -1.9); resident.rotation.y = Math.PI / 2 + 0.5; } 
    // S9 tap + tumbleweeds
    tap.visible = si === 9 || si === 10;
    drip.position.set(0.27, 0.62 - ((t * 1.3) % 1) * 0.0, 0); drip.scale.setScalar(0.4 + 0.6 * ((t * 0.8) % 1));
    tumble.visible = tumble2.visible = si === 9 || si === 0;
    if (si === 9) { const u = t - T0(9); tumble.position.set(-1 + u * 3.2, 0.55 + Math.abs(Math.sin(u * 4)) * 0.5, 8.6); tumble.rotation.set(0, 0, -u * 7); tumble2.position.set(0 + u * 3.0, 0.4 + Math.abs(Math.sin(u * 5 + 1)) * 0.4, 10.0); tumble2.rotation.set(0, 0, -u * 9); }
    if (si === 0) { tumble.position.set(-40 + t * 9.5, 0.55 + Math.abs(Math.sin(t * 4)) * 0.6, 22.2); tumble.rotation.set(0, 0, -t * 12); tumble2.position.set(-26 + t * 7, 0.4 + Math.abs(Math.sin(t * 5 + 1)) * 0.5, 21.4); tumble2.rotation.set(0, 0, -t * 14); }
    // S10 rain + cisterns
    const xr = si === 10 || si === 11;
    cisterns.forEach(c => { c.cg.visible = xr; const lev = si === 10 ? prog(t, wRoof + 0.6, T1(10) - wRoof - 0.4, ease.linear) : 1; c.wat.scale.y = Math.max(0.02, 0.15 + lev * 2.2); });
    const gwK = si === 10 ? prog(t, wRoof + 0.2, 0.9, ease.out) : si === 11 ? 1 : 0;
    gutterWater.forEach(m => kit.growRod(m, gwK)); pipeWater.forEach(m => kit.growRod(m, si === 10 ? prog(t, wRoof + 0.9, 0.5) : si === 11 ? 1 : 0));
    rain.visible = si === 10 && t > wRoof - 0.3;
    // S11 water drop
    waterDrop.visible = si === 11;
    if (si === 11) { const u = dropU(t); waterDrop.position.copy(dropCurve.getPointAt(u)); waterDrop.scale.setScalar(1 + 0.15 * Math.sin(t * 12)); }
    const ringT = [wDrink, wPlant, wToilet, wGarden];
    rings.forEach((r, k) => { const a = ringT[k]; const vis = si === 11 && t >= a && t < a + 0.9; r.visible = vis; if (vis) { const q = (t - a) / 0.9; r.position.copy(ringAt[k]); r.scale.setScalar(0.6 + q * 1.6); r.material.opacity = 1 - q; } });
    // S12 power
    const sK = si === 12 ? prog(t, wSolar - 0.2, 0.8, ease.back) : si > 12 ? 1 : 0;
    heroP.solar.visible = si >= 12;
    heroP.solar.children.forEach((p, k) => { p.rotation.x = 0.6 * clamp(sK * 1.4 - k * 0.2); });
    if (heroP.turbine) { const tK = si === 12 ? prog(t, wWind - 0.4, 0.7, ease.out) : si > 12 ? 1 : 0; heroP.turbine.visible = si >= 12; heroP.turbine.scale.set(1, Math.max(0.01, tK), 1); heroP.hub.rotation.z = -t * (si === 12 ? 9 : 5); }
    batt.visible = si >= 12;
    const bK = si === 12 ? prog(t, wSolar, T1(12) - wSolar - 0.2, ease.linear) : 1;
    battBars.forEach((b, k) => { b.scale.y = Math.max(0.02, clamp(bK * 1.3 - k * 0.1)); });
    others.forEach(o => { if (o.P.hub) o.P.hub.rotation.z = -t * (4 + (o.h.x % 3)); });
    // S13 gag
    gagWorker.visible = si === 13; gusTyre.visible = si === 13; pebPile.forEach(p => (p.visible = si === 13));
    if (si === 13) gagWorker.userData.swing(t);
    // S14 bottle wall
    const bwK = si === 14 ? prog(t, T0(14) + 0.1, wGlow - T0(14) - 0.2, ease.linear) : si > 14 ? 1 : 0;
    bwMortar.forEach((m, r) => { const q = clamp(bwK * bwRows - r); m.visible = q > 0.01; m.scale.y = Math.max(0.01, q); });
    bottlesI.visible = bwK > 0.01;
    { let n = 0; for (let i = 0; i < bottleList.length; i++) if (bwK * bwRows > bottleList[i].r + 0.5) n = i + 1; bottlesI.count = n; }
    const glowK = si === 14 ? prog(t, wGlow - 0.2, 0.8) : si > 14 ? 1 : 0;
    bottleM.color.setScalar(0.45 + glowK * (0.5 + 0.05 * Math.sin(t * 5)));
    spots.forEach((s, k) => { s.visible = si === 14; s.material.opacity = glowK * (0.55 + 0.15 * Math.sin(t * 4 + k)); });
    // S15+ neighbourhood rises
    others.forEach((o, k) => {
      const a = T0(15) + 0.1 + (Math.abs(o.h.x) / 66) * 1.0 + (o.h.zF < 0 ? 0.5 : 0);
      const q = si >= 15 ? clamp((t - a) / 0.6) : 0;
      o.g.visible = q > 0.01; o.g.position.y = o.h.y - (1 - ease.out(q)) * 4;
      o.P.solar.children.forEach(p => (p.rotation.x = 0.6));
    });
    // walkers in finale
    walkers.forEach((w, k) => {
      w.visible = si >= 15 && si !== 17;
      if (!w.visible) return;
      const lane = k % 4, dirn = k % 2 ? 1 : -1;
      const x = dirn * (-30 + ((t * 1.3 + k * 9) % 60));
      w.position.set(x, 0, 8.5 + lane * 1.4); w.rotation.y = dirn > 0 ? 0 : Math.PI; w.userData.walk(t);
    });
    // golden finale: visitors near hero
  });

  // ---------------- Gus ----------------
  const GUS_FIN = V3(6.75, 2 * CH + 0.02, 7.0);       // on the garden tyre wall (hero-local)
  on(t => {
    const si = shotI;
    gus.visible = si === 13 || si === 17;
    pebble.visible = false;
    gus.scale.setScalar(si === 13 ? 0.3 : GS);
    if (si === 13) {
      // hop to the tyre rim with a pebble, drop it in, look pleased
      const base = V3(4.9, 0, 9.4).add(HG.position), rim = V3(4.9, 0.33, 8.75).add(HG.position);
      const u = t - T0(13);
      const cyc = (wPebble - T0(13)) > 0.5 ? (u % 1.8) / 1.8 : 0;
      const tripK = u < 0.4 ? 0 : clamp(((u - 0.4) % 1.9) / 1.9);
      const hop = tripK < 0.4 ? tripK / 0.4 : tripK < 0.6 ? 1 : 1 - (tripK - 0.6) / 0.4;
      const p = base.clone().lerp(rim, ease.inOut(hop)); p.y += Math.sin(Math.PI * clamp(tripK / 0.4)) * 0.35 * (tripK < 0.4 ? 1 : 0) + Math.sin(Math.PI * clamp((tripK - 0.6) / 0.4)) * 0.3 * (tripK > 0.6 ? 1 : 0);
      gus.position.copy(p);
      gus.rotation.set(0, Math.PI / 2 + (tripK < 0.6 ? 0 : Math.PI), 0);
      gus.userData.flap(t, (tripK < 0.4 && tripK > 0.05) || (tripK > 0.65 && tripK < 0.95));
      const carrying = tripK < 0.48;
      if (carrying) { gus.updateMatrixWorld(true); pebble.position.copy(gus.localToWorld(V3(1.02, 1.12, 0))); pebble.visible = true; }
      else if (tripK < 0.6) { const q = (tripK - 0.48) / 0.12; pebble.position.set(rim.x, rim.y - 0.1 - q * 0.25, rim.z - 0.35); pebble.visible = true; }
      gusFill.scale.y = 0.06 + 0.01 * Math.floor(u / 1.9);
      // head bob when on the rim
      gus.children.forEach(c => {});
    } else if (si === 17) {
      gus.position.copy(GUS_FIN.clone().add(HG.position));
      gus.rotation.set(0, GUS_RY, 0);
      gus.userData.flap(t, false);
      gus.position.y += Math.abs(Math.sin((t - T0(17)) * 3.2)) * 0.03;
    }
  });

  // ---------------- camera ----------------
  const camDirG = V3(0.25, 0, 1).normalize();
  const GUS_RY = Math.atan2(-camDirG.z, camDirG.x) - 0.95;   // head turned toward the camera (front three-quarter)
  const tmpCam = camera.clone();
  const aimAt = (pos, target, ox, oy) => {
    let L = target.clone();
    for (let it = 0; it < 6; it++) {
      tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.fov = 50; tmpCam.updateProjectionMatrix();
      const p = target.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(25));
      const rgt = V3(0, 0, 0).setFromMatrixColumn(tmpCam.matrixWorld, 0), up = V3(0, 0, 0).setFromMatrixColumn(tmpCam.matrixWorld, 1);
      L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
    }
    return [L.x, L.y, L.z];
  };
  const _fw = new THREE.Vector3(), _c = new THREE.Vector3();
  const band = (oy, h) => (oy < 0.2 && oy + h > -0.2 ? (oy + h / 2 > 0 ? 0.22 : -0.2 - h) : oy);
  const post = (t, cam) => {
    { const w = 0.006; cam.rotateY(Math.sin(t * 1.9) * w + Math.sin(t * 3.7 + 1) * w * 0.5); cam.rotateX(Math.sin(t * 2.3 + 2) * w * 0.7); cam.updateMatrixWorld(); }
    hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy));
    if (bubbleG.visible) { gus.updateMatrixWorld(true); const [x, y] = toNDC(cam, gus.localToWorld(V3(0.68, 1.3, 0))); hudPlace(bubbleG, cam, clamp(x + 0.06, -0.8, 0.3), band(y + 0.06, 0.2)); }
    if (bubbleN.visible) { gus.updateMatrixWorld(true); const [x, y] = toNDC(cam, gus.localToWorld(V3(0.68, 1.2, 0))); hudPlace(bubbleN, cam, clamp(x + 0.16, -0.8, 0.45), Math.min(y - 0.04, -0.42)); }
    cam.getWorldDirection(_fw);
    _c.copy(cam.position).addScaledVector(_fw, 6);
    const si = shotI;
    dust.visible = si === 0 || si === 3 || si === 9 || si === 15 || si === 5;
    if (dust.visible) dust.userData.update(t, _c, 10, si === 0 ? 0.7 : 0.35, [1.4, 0.2, 0.3], 0.6);
    snow.visible = (si === 2 && t < wBake - 0.1) || (si === 10 && t > wRoof - 0.3);
    if (snow.visible) snow.userData.update(t, si === 2 ? _c : V3(0, 4, -2), si === 2 ? 9 : 16, si === 2 ? 0.9 : 0.6, [0.6, -2.2, 0.1], 0.5);
    heat.visible = si === 2 && t >= wBake - 0.1;
    if (heat.visible) heat.userData.update(t, _c, 9, 0.8, [0.3, 2.2, 0], 0.6);
    if (rain.visible) rain.userData.update(t, V3(0, 6, -2.5), 14, 0.35, [0, -16, 0], 0.1);
    if (puff.visible) { const c = si === 4 ? V3(XS, 0.4, ZF).add(HG.position) : V3(5.9, 0.4, 7.0).add(HG.position); puff.userData.update(t, c, 1.6, 0.6, [0.4, 0.8, 0.2], 0.3); }
    const f = cam.position.clone().addScaledVector(_fw, 25);
    sun.target.position.set(f.x, 0, f.z); sun.target.updateMatrixWorld();
    sun.position.set(f.x + 60 + 120 * goldK, 160 - 110 * goldK, f.z + 200);
  };
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.22 }), post);
  // S0 hook: low fast skim through the sagebrush beside a pickup, toward the hill
  dir.follow(0, t => { const x = -62 + 13.8 * t; return { pos: [x, 1.45 + Math.sin(t * 2.6) * 0.15, 24.2], look: [x + 7, 1.1, 20.2] }; });
  // S1 timber house builds
  dir.add({ t0: T0(1), orbit: { center: [HX, 1.4, HZ], radius: 15, radius2: 11, height: 5.5, height2: 3.4, a0: 0.9, a1: 0.0, lookY: 0.6 }, ease: ease.linear, push: 0, drift: 0 })
  // S2 night / day
    .add({ t0: T0(2), orbit: { center: [HX, 2.4, HZ], radius: 12, radius2: 9.5, height: 1.0, height2: 0.6, a0: 0.5, a1: -1.0, lookY: 2.4 }, ease: ease.linear, push: 0, drift: 0 })
  // S3 tyres roll into the dug plot
    .add({ t0: T0(3), from: { pos: [8, 1.9, 10.5], look: [0.5, 0.6, 3.6] }, to: { pos: [4.2, 1.4, 8.2], look: [-0.5, 0.6, 3.4] }, push: 0, drift: 0.35 })
  // S4 sledgehammer close-up
    .add({ t0: T0(4), from: { pos: [XS + 2.6, 1.5, ZF + 3.0], look: [XS - 0.3, 0.6, ZF] }, to: { pos: [XS + 1.2, 1.1, ZF + 2.0], look: [XS - 0.3, 0.5, ZF] }, push: 0, drift: 0.5 })
  // S5 walls stack: high orbit over the notch
    .add({ t0: T0(5), orbit: { center: [0, 1.0, -2.5], radius: 13, radius2: 9.5, height: 9, height2: 6, a0: 1.0, a1: -0.9, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 })
  // S6 roof + glass, sun rays
    .add({ t0: T0(6), from: { pos: [-10, 2.4, 12], look: [0, 1.8, 1.5] }, to: { pos: [-3.5, 1.6, 7.5], look: [0.5, 1.8, 1.5] }, push: 0, drift: 0.6 })
  // S7 x-ray thermal mass from above
    .add({ t0: T0(7), orbit: { center: [0, 0.5, -2.6], radius: 7.5, radius2: 5.5, height: 11.5, height2: 9.5, a0: 0.9, a1: -0.9, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 })
  // S8 inside, by the planters, looking at the resident + thermometer
    .add({ t0: T0(8), from: { pos: [-2.4, 1.7, 2.2], look: [2.0, 1.1, -1.1] }, to: { pos: [-0.2, 1.3, 0.9], look: [2.0, 1.0, -1.1] }, push: 0, drift: 0.7 });
  // S9-S10 dry tap, then rise to the roof as the rain comes
  dir.follow(T0(9), (t) => {
    const k1 = ease.inOut(clamp((t - T0(9)) / D(9))), k2 = ease.inOut(clamp((t - T0(10)) / D(10)));
    const a1 = lerp(1.1, -0.5, k1), r1 = lerp(2.8, 1.9, k1); const p1 = [3.2 + Math.sin(a1) * r1, lerp(1.2, 0.95, k1), 7.6 + Math.cos(a1) * r1], l1 = [3.3, 0.65, 7.6];
    const p2 = [lerp(3.2 + Math.sin(-0.5) * 1.9, 9.5, k2), lerp(0.95, 9.5, k2), lerp(7.6 + Math.cos(-0.5) * 1.9, 7.0, k2)], l2 = [lerp(3.3, 0, k2), lerp(0.65, 1.8, k2), lerp(7.6, -5.0, k2)];
    return t < T0(10) ? { pos: p1, look: l1 } : { pos: p2, look: l2 };
  });
  // S11 x-ray water journey
  dir.add({ t0: T0(11), from: { pos: [-8, 8, 8.5], look: [-0.5, 0.6, -1.5] }, to: { pos: [4.5, 7, 8.0], look: [0, 0.6, -1.0] }, push: 0, drift: 0.2 })
  // S12 power: roof + turbine + battery
    .add({ t0: T0(12), from: { pos: [8.5, 7.0, 9.5], look: [1.5, 3.4, -2.5] }, to: { pos: [4.0, 5.0, 6.5], look: [1.5, 3.6, -2.5] }, push: 0, drift: 0.5 })
  // S13 Gus gag, low and close
    .add({ t0: T0(13), from: { pos: [3.2, 1.35, 11.0], look: [4.95, 0.35, 8.9] }, to: { pos: [3.7, 1.15, 10.4], look: [4.95, 0.3, 8.9] }, push: 0, drift: 0.35 })
  // S14 bottle wall, inside, sliding along it
    .add({ t0: T0(14), from: { pos: [2.2, 1.8, -0.6], look: [BW.x, 1.2, -3.6] }, to: { pos: [0.6, 1.1, -3.4], look: [BW.x, 1.0, -5.4] }, push: 0, drift: 0.6 })
  // S15 neighbourhood aerial
    .add({ t0: T0(15), orbit: { center: [0, 3, -8], radius: 46, radius2: 34, height: 22, height2: 13, a0: 0.95, a1: -0.45, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 })
  // S16 golden hero
    .add({ t0: T0(16), from: { pos: [-13, 4.5, 20], look: [0, 1.8, 0] }, to: { pos: [-6, 2.6, 13], look: [0.5, 1.8, 0] }, push: 0, drift: 0.3 });
  // S17 Gus on the garden tyre wall, camera closing in alongside
  const gc = GUS_FIN.clone().add(HG.position).add(V3(0, 0.6 * GS, 0));
  dir.follow(T0(17), (t, u) => {
    const d = lerp(3.8, 3.3, u);
    const cd = camDirG.clone().applyAxisAngle(V3(0, 1, 0), lerp(0.6, -0.45, u));
    const pos = gc.clone().addScaledVector(cd, d).add(V3(0, 0.55 + 0.1 * d, 0));
    return { pos: [pos.x, pos.y, pos.z], look: aimAt([pos.x, pos.y, pos.z], gc, -0.1, -0.5) };
  });

  // blocking check on fixed shots
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (!s.from) return; for (const u of [0, 0.5, 1]) { const p = s.from.pos.map((v, k) => lerp(v, s.to.pos[k], u)), l = s.from.look.map((v, k) => lerp(v, s.to.look[k], u)); if (!kit.isClear(blockers, p, l, 1)) console.error(`tyre-houses: shot ${i} blocked at u=${u}`); } });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  dir.punch([wPower, wGas, wTimber, wFreeze, wBake, wTyres, wRammed, w140, wStack, wHill, wGlass, wWinter, wDay, wNight, wSteady, wPipe, wRoof, wCistern, wFour, wSolar, wWind, wPebble, wCentury, wBottle, wGlow, wNeigh, T0(16) + 0.4].map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: BG.a, type: 'pop' }, { t: BN.a, type: 'pop' }, { t: wRammed + 0.3, type: 'thud' }, { t: w140, type: 'thud' }, { t: wStack + 0.4, type: 'thud' }, { t: wGlass, type: 'ding' }, { t: wFour, type: 'ding' }, { t: wGlow, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

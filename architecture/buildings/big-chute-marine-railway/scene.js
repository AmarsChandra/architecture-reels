// Big Chute Marine Railway: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Railway along +X: lower water y = 0 (x < -10), crest y = 24, upper water y = 18 (x > UPX).
import { LOW, UP, L, HALF, CW, ZIN, ZOUT, LEG, ROADX, ROADW, GORGEZ, sm, g, yR, pose, UPX, gorgeY, height, terrain, pines, PINE_TOP, boat, withFollow, placeHud, beam, beams } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 500; scene.fog.far = 2600;
  camera.far = 5000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -320, right: 320, top: 320, bottom: -320, near: 10, far: 1400 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // word times
  const w18 = at(/^(eighteen|18)/i) ?? 3.0;
  const wLocks = at(/^locks/i, T0(1)) ?? T0(1) + 1.8;
  const wExp = at(/^expensive/i, T0(2)) ?? T0(2) + 3.5;
  const wFish = at(/^fish/i, T0(3)) ?? T0(3) + 2.4;
  const wLamp = at(/^lamprey/i, T0(4)) ?? T0(4) + 1.4;
  const wNever = at(/^never/i, T0(5)) ?? T0(5) + 3;
  const wLand = at(/^land/i, T0(6)) ?? T0(6) + 2.2;
  const wFloat = at(/^float/i, T0(7)) ?? T0(7) + 3.3;
  const wStraps = at(/^straps/i, T0(8)) ?? T0(8) + 0.4;
  const wCables = at(/^cables/i, T0(9)) ?? T0(9) + 0.4;
  const wTilt = at(/^tilt/i, T0(10)) ?? T0(10) + 1.6;
  const wTwo = at(/^two/i, T0(11)) ?? T0(11) + 1.3;
  const wLevel = at(/^level/i, T0(12)) ?? T0(12) + 3.6;
  const wPan = at(/^pancake/i, T0(13)) ?? T0(13) + 4.4;
  const wRoad = at(/^road/i, T0(14)) ?? T0(14) + 2.0;
  const wTen = at(/^ten/i, T0(16)) ?? T0(16) + 1.3;
  const w90 = at(/^ninety/i, T0(16)) ?? T0(16) + 3.3;
  const w1917 = at(/^(nineteen|1917)/i, T0(17)) ?? T0(17) + 2.0;
  const w1978 = at(/^(nineteen|1978)/i, w1917 + 0.6) ?? T0(17) + 4.4;

  // ---------------- carriage timeline ----------------
  const XS = [[T0(7), 30], [T0(7) + 3.2, -50], [T0(9) + 0.3, -50], [T0(10), -15], [T0(11), 0], [T0(12), 15], [T0(13), 35], [T0(14), 75], [T0(15), 135], [T0(16), 215], [T0(16) + 1.2, 236]];
  const xcAt = t => {
    if (t >= T0(17)) return lerp(62, 112, prog(t, T0(17), timing.duration - T0(17), ease.linear));
    if (t <= XS[0][0]) return XS[0][1];
    for (let i = 0; i < XS.length - 1; i++) { const [a, xa] = XS[i], [b, xb] = XS[i + 1]; if (t < b) return lerp(xa, xb, i === 0 ? ease.out((t - a) / (b - a)) : (t - a) / (b - a)); }
    return XS[XS.length - 1][1];
  };
  const carOn = t => t >= T0(7) - 0.05;

  // ---------------- world ----------------
  const ground = terrain(scene);
  const mkWaterTex = (seed, base, rep) => { const wc = document.createElement('canvas'); wc.width = wc.height = 512; const gx = wc.getContext('2d'), wr = rng(seed); gx.fillStyle = base; gx.fillRect(0, 0, 512, 512);
    for (let n = 0; n < 900; n++) { const x = wr() * 512, y = wr() * 512, l = 14 + wr() * 46, h = 3 + wr() * 4, light = wr() > 0.45; gx.fillStyle = light ? 'rgba(190,226,238,0.42)' : 'rgba(40,90,120,0.38)';
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) gx.fillRect(x + ox, y + oy, l, h); }
    const tx = new THREE.CanvasTexture(wc); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep, rep); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; };
  const wtex = mkWaterTex(41, '#4f8fae', 260);
  const lowW = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.35, metalness: 0.1 }));
  lowW.rotation.x = -Math.PI / 2; lowW.position.y = LOW; lowW.receiveShadow = true; scene.add(lowW);
  const wtex2 = wtex.clone(); wtex2.needsUpdate = true; wtex2.repeat.set(140, 260);
  const upLen = 1400 - UPX;
  const upW = new THREE.Mesh(new THREE.PlaneGeometry(upLen, 5000), new THREE.MeshStandardMaterial({ map: wtex2, roughness: 0.35, metalness: 0.1 }));
  upW.rotation.x = -Math.PI / 2; upW.position.set(UPX + upLen / 2, UP, 0); upW.receiveShadow = true; scene.add(upW);
  on(t => { wtex.offset.set(0.01 * Math.sin(t * 0.7), 0.03 * t); wtex2.offset.set(0.01 * Math.sin(t * 0.6), 0.03 * t); });
  // rapids in the natural chute
  const rc = document.createElement('canvas'); rc.width = 256; rc.height = 256; { const gx = rc.getContext('2d'), rr = rng(5); gx.fillStyle = '#6fa9c2'; gx.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 500; n++) { const x = rr() * 256, y = rr() * 256, l = 20 + rr() * 60, h = 2 + rr() * 5; gx.fillStyle = rr() > 0.4 ? 'rgba(255,255,255,0.75)' : 'rgba(40,100,130,0.5)'; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) gx.fillRect(x + ox, y + oy, l, h); } }
  const rtex = new THREE.CanvasTexture(rc); rtex.wrapS = rtex.wrapT = THREE.RepeatWrapping; rtex.repeat.set(16, 2); rtex.colorSpace = THREE.SRGBColorSpace;
  { const xs = []; for (let x = -45; x <= 245; x += 2) xs.push(x); const pos = [], uv = [], idx = [];
    xs.forEach((x, i) => { for (const [k, dz] of [[0, -10], [1, 10]]) { pos.push(x, gorgeY(x) + 0.05, GORGEZ + dz); uv.push(i / (xs.length - 1), k); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: rtex, roughness: 0.3, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); }
  on(t => rtex.offset.set(0.9 * t, 0.05 * Math.sin(t * 3)));
  // foam flecks tumbling down the chute
  const NFO = 700, fo = [], frn = rng(8);
  for (let n = 0; n < NFO; n++) fo.push({ x0: frn() * 300, dz: (frn() * 2 - 1) * 8.5, l: 0.6 + frn() * 1.6, ph: frn() * 6.28 });
  const foamIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.18, 0.35), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.15 }), NFO); scene.add(foamIM);
  { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), P = new THREE.Vector3();
    on(t => { fo.forEach((f, i) => { const x = 245 - ((f.x0 + 22 * t) % 300), y = gorgeY(x) + 0.15 + 0.25 * Math.abs(Math.sin(t * 4 + f.ph)); P.set(x, y, GORGEZ + f.dz); Sc.set(f.l, 1, 1); M.compose(P, Q, Sc); foamIM.setMatrixAt(i, M); }); foamIM.instanceMatrix.needsUpdate = true; }); }

  // clouds
  { const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 40; n++) { const a = cr() * 6.28, d = 800 + cr() * 800, gg = new THREE.Group(); gg.position.set(60 + Math.cos(a) * d, 150 + cr() * 220, Math.sin(a) * d); scene.add(gg);
      for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(26 + cr() * 30, 0), cm); m.position.set((k - 2) * 32 + cr() * 10, cr() * 12, cr() * 26); m.scale.y = 0.55; gg.add(m); } gg.lookAt(60, gg.position.y, 0); } }

  // boulders (granite, pinkish grey)
  const boulders = [], rkM = [0x9c8c84, 0x8a7f7a, 0xab9a8f, 0x7f7672].map(c => kit.mat(c, { roughness: 0.95 }));
  const addRock = (x, z, s, sink = 0.35) => { const y = height(x, z); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rkM[boulders.length % 4]); m.position.set(x, y + s * (1 - sink) - s * 0.3, z); m.scale.set(1.2, 0.75, 1); m.rotation.set(boulders.length * 1.3, boulders.length * 2.1, 0); m.castShadow = m.receiveShadow = true; scene.add(m); boulders.push({ m, x, z, r: s * 1.2, top: m.position.y + s * 0.75 }); return m; };
  { const br = rng(21);
    for (let n = 0; n < 70; n++) { const x = -20 + br() * 260, z = GORGEZ + (br() * 2 - 1) * 9; if (Math.abs(z - GORGEZ) < 3.5 && n % 3) continue; addRock(x, z, 0.8 + br() * 1.8, 0.55); }      // in the rapids
    for (let n = 0; n < 60; n++) { const x = -30 + br() * 60, z = (br() > 0.5 ? 1 : -1) * (13 + br() * 30); addRock(x, z, 0.8 + br() * 2.2); }                                       // lower shore
    for (let n = 0; n < 90; n++) { const x = -10 + br() * 260, z = (br() > 0.5 ? 1 : -1) * (13.5 + br() * 18); if (Math.abs(x - ROADX) < 10) continue; if (x > 30 && x < 60 && z > 0 && z < 30) continue; addRock(x, z, 0.7 + br() * 1.8); } // beside the track
    for (let n = 0; n < 40; n++) { const x = -60 + br() * 340, z = GORGEZ + (br() > 0.5 ? 1 : -1) * (10 + br() * 10); addRock(x, z, 1 + br() * 2.5); } }
  // ending boulder for Gus
  const EX = 98, EZ = -15.5;
  const endRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), rkM[2]); endRock.scale.set(1.3, 0.7, 1.15); const EYb = height(EX, EZ); endRock.position.set(EX, EYb + 0.2, EZ); endRock.castShadow = endRock.receiveShadow = true; scene.add(endRock);
  const EY = EYb + 0.2 + 1.6 * 0.7 * 0.93;
  boulders.push({ m: endRock, x: EX, z: EZ, r: 2.2, top: EY + 0.2 });

  // pines
  const pineList = [], PG = new Map(), pr = rng(11);
  for (let x = -700; x < 900; x += 7) for (let z = -600; z < 600; z += 7) {
    const jx = x + pr() * 6, jz = z + pr() * 6, s = 0.9 + pr() * 0.8; if (pr() > 0.5) continue;
    if (Math.abs(jz) < 15 && jx > -200 && jx < 420) continue;
    if (Math.abs(jx - ROADX) < 9) continue;
    if (Math.abs(jz - GORGEZ) < 14 && jx > -80 && jx < 260) continue;
    if (jx > 138 && jx < 162 && jz < -34 && jz > -58) continue;  // winch house
    if (Math.abs(jx - EX) < 9 && Math.abs(jz - EZ) < 7) continue;
    if (jx > 30 && jx < 60 && jz > 0 && jz < 30) continue;          // gag camera
    const y = height(jx, jz), wl = jx > UPX ? UP : LOW; if (y < wl + 1.2) continue;
    const gx = (height(jx + 2, jz) - height(jx - 2, jz)) / 4, gz = (height(jx, jz + 2) - height(jx, jz - 2)) / 4; if (Math.hypot(gx, gz) > 0.8) continue;
    const tr = [jx, y, jz, s]; pineList.push(tr); const k = Math.floor(jx / 12) + ',' + Math.floor(jz / 12); if (!PG.has(k)) PG.set(k, []); PG.get(k).push(tr);
  }

  // cottages / boathouses along the far shores
  const houses = [], hr = rng(3);
  for (let n = 0; n < 34; n++) {
    const up = n % 2 === 0, x = up ? 300 + hr() * 260 : -60 - hr() * 260, z = (hr() > 0.5 ? 1 : -1) * (40 + hr() * 300), y = height(x, z), wl = up ? UP : LOW;
    if (y < wl + 0.8 || y > wl + 9) continue;
    const gg = new THREE.Group(); gg.position.set(x, y - 0.4, z); gg.rotation.y = hr() * 6.28; scene.add(gg);
    const w = 7 + hr() * 4, d = 6 + hr() * 2, h = 3.5 + hr() * 1.5;
    kit.box(gg, [w, h, d], [0xb5523b, 0x6e8aa3, 0xe9e2d0, 0x7a9a6a][n % 4]);
    const rg = new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.6, 3); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2);
    const roof = new THREE.Mesh(rg, kit.mat(0x3d4148)); roof.position.y = h + d * 0.3 - 0.2; roof.castShadow = true; gg.add(roof);
    houses.push({ x, z, r: Math.max(w, d) / 2 + 2, top: y + h + 4 });
  }

  // ---------------- road across the crest ----------------
  const roadM = kit.mat(0x4a4d52, { roughness: 0.9 });
  { const rd = new THREE.Mesh(new THREE.PlaneGeometry(ROADW, 600), roadM); rd.rotation.x = -Math.PI / 2; rd.position.set(ROADX, 24.04, 140); rd.receiveShadow = true; scene.add(rd);
    const rd2 = new THREE.Mesh(new THREE.PlaneGeometry(ROADW, 70), roadM); rd2.rotation.x = -Math.PI / 2; rd2.position.set(ROADX, 24.04, -40); rd2.receiveShadow = true; scene.add(rd2);
    for (let z = -70; z < 440; z += 6) kit.box(scene, [0.18, 0.02, 2.6], 0xf2d04a, [ROADX, 24.06, z]);
    kit.box(scene, [ROADW + 1, 1.2, 32], 0x9a958c, [ROADX, 22.9, GORGEZ]);  // bridge over the chute
    const rd3 = new THREE.Mesh(new THREE.PlaneGeometry(ROADW, 500), roadM); rd3.rotation.x = -Math.PI / 2; rd3.position.set(ROADX, 24.15, GORGEZ - 16 - 250); scene.add(rd3); }
  // barrier gates
  const gates = [];
  for (const sd of [1, -1]) { const gz = sd * 12.5, gx = ROADX + sd * (ROADW / 2 + 0.6); kit.box(scene, [0.5, 1.4, 0.5], 0xdddddd, [gx, 24, gz]);
    const piv = new THREE.Group(); piv.position.set(gx, 25.2, gz); scene.add(piv);
    for (let k = 0; k < 4; k++) kit.box(piv, [0.22, 0.22, 1.9], 0, [0, 0, -sd * (k * 1.9 + 1.0)], { material: kit.mat(k % 2 ? 0xffffff : 0xd8442f), center: true }).position.x = 0;
    piv.children.forEach((c, k) => c.position.set(-sd * (k * 1.9 + 1.0), 0, 0));
    piv.children.forEach(c => { c.geometry = new THREE.BoxGeometry(1.9, 0.22, 0.22); });
    gates.push({ piv, sd }); }
  // cars
  const cars = [], cr2 = rng(17);
  for (let n = 0; n < 14; n++) { const dirn = n % 2 ? 1 : -1, c = kit.car(scene, [0, 24.05, 0], kit_cars()[n % 7], dirn > 0 ? -Math.PI / 2 : Math.PI / 2); cars.push({ c, dirn, z0: cr2() * 520, q: Math.floor(n / 2) }); }
  function kit_cars() { return [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47]; }
  // visitors along the fence at the crest
  const visitors = [];
  for (let n = 0; n < 26; n++) { const sd = n % 2 ? 1 : -1, x = 92 + (n * 7.3) % 55, z = sd * (14.5 + (n % 3) * 1.2); if (Math.abs(x - ROADX) < 7 || (Math.abs(x - EX) < 5 && sd < 0)) continue; const p = kit.person(scene, [x, height(x, z), z]); p.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; visitors.push(p); }
  const fenceM = kit.mat(0x6b5a48);
  for (const sd of [1, -1]) for (let x = 86; x < 160; x += 2.5) { if (Math.abs(x - ROADX) < 6) continue; kit.box(scene, [0.15, 1.1, 0.15], 0, [x, g(x) + 0.1, sd * 13.2], { material: fenceM }); kit.box(scene, [2.5, 0.12, 0.12], 0, [x + 1.25, g(x) + 0.95, sd * 13.2], { material: fenceM }); }

  // winch house
  const WHX = 150, WHZ = -46;
  const winch = new THREE.Group(); winch.position.set(WHX, height(WHX, WHZ) - 0.5, WHZ); scene.add(winch);
  kit.box(winch, [14, 7, 10], 0xa8b4bd, [0, 0, 0]);
  { const rg = new THREE.CylinderGeometry(6.4, 6.4, 14.6, 3); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const roof = new THREE.Mesh(rg, kit.mat(0x5a6470)); roof.position.y = 7 + 1.7; roof.scale.y = 0.55; roof.castShadow = true; winch.add(roof); }
  kit.box(winch, [4, 4, 0.3], 0x3a4048, [0, 0, 5.1]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4, 14), kit.mat(0x2f3540)); drum.rotation.x = Math.PI / 2; drum.position.set(0, 2.2, 5.8); winch.add(drum);
  const winchTop = winch.position.y + 10;

  // ---------------- railway ----------------
  const steel = kit.mat(0x5b6168, { roughness: 0.5, metalness: 0.4 });
  const railM = kit.mat(0x7c8288, { unique: true, roughness: 0.4, metalness: 0.5, emissive: 0xffd84a, emissiveIntensity: 0 });
  const railM2 = kit.mat(0x7c8288, { unique: true, roughness: 0.4, metalness: 0.5, emissive: 0x6fd0ff, emissiveIntensity: 0 });
  const sleeperM = kit.mat(0x6e5a44, { roughness: 0.95 });
  const wallM = kit.mat(0xa59f96, { roughness: 0.9 });
  const XA = -95, XB = 262, STEP = 2;
  const innerL = [], outerL = [], sleepL = [], wallL = [];
  for (let x = XA; x < XB; x += STEP) {
    const x1 = x + STEP;
    for (const sd of [1, -1]) innerL.push([[x, g(x) + 0.12, sd * ZIN], [x1, g(x1) + 0.12, sd * ZIN], 0.22, 0.25, x]);
    for (const sd of [1, -1]) outerL.push([[x, yR(x) + 0.12, sd * ZOUT], [x1, yR(x1) + 0.12, sd * ZOUT], 0.22, 0.25, x]);
    if (Math.round(x) % 2 === 0) sleepL.push([[x + 0.5, g(x + 0.5) - 0.1, -ZIN - 1], [x + 0.5, g(x + 0.5) - 0.1, ZIN + 1], 0.35, 0.22, x]);
    for (const sd of [1, -1]) { const top = yR(x + 1) - 0.05, bot = g(x + 1) - 1.0; wallL.push([[x + 1, bot, sd * ZOUT], [x + 1, top, sd * ZOUT], 0, 0, x, sd]); }
  }
  // rails as instanced beams sorted by x
  const mkBeams = (list, m) => beams(scene, list.map(([A, B, w, h]) => [A, B, w, h]), m);
  const innerIM = mkBeams(innerL, railM2), outerIM = mkBeams(outerL, railM), sleepIM = mkBeams(sleepL, sleeperM);
  // stepped walls under the outer rails: boxes (instanced) with height
  const wallIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), wallM, wallL.length);
  { const M = new THREE.Matrix4(); wallL.forEach(([A, B], i) => { const h = Math.max(0.05, B[1] - A[1]); M.makeScale(STEP + 0.02, h, 2.2); M.setPosition(A[0], A[1], A[2]); wallIM.setMatrixAt(i, M); }); wallIM.castShadow = wallIM.receiveShadow = true; scene.add(wallIM); }
  const outerSleepL = []; for (let x = XA; x < XB; x += 1.6) for (const sd of [1, -1]) outerSleepL.push([[x, yR(x) - 0.08, sd * (ZOUT - 1.0)], [x, yR(x) - 0.08, sd * (ZOUT + 1.0)], 0.3, 0.18, x]);
  const outerSleepIM = mkBeams(outerSleepL, sleeperM);
  const railSets = [[innerIM, innerL], [outerIM, outerL], [sleepIM, sleepL], [wallIM, wallL], [outerSleepIM, outerSleepL]];
  const railFront = t => t < T0(6) ? -999 : lerp(XA - 5, XB + 2, prog(t, T0(6) + 0.1, Math.max(1.2, wLand - T0(6) + 0.2), ease.inOut));
  // cable along the track (two strands)
  const cableM = kit.mat(0x2a2d31, { roughness: 0.5, metalness: 0.4 });
  const cabL = []; for (let x = -70; x < 104; x += 3) for (const sd of [1, -1]) cabL.push([[x, g(x) + 0.35, sd * 1.2], [x + 3, g(x + 3) + 0.35, sd * 1.2], 0.12, 0.12, x]);
  const cabIM = mkBeams(cabL, cableM);
  const sheave = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.5, 14), steel); sheave.position.set(106, g(106) + 0.8, 0); sheave.rotation.x = Math.PI / 2; scene.add(sheave);
  const cabToHouse = []; for (const sd of [1, -1]) cabToHouse.push(beam(scene, [106, g(106) + 0.7, sd * 1.2], [WHX - 3, g(WHX) + 2.2 + 0.5, WHZ + 5.8 + sd * 0.6], 0.12, cableM));
  // cable rollers between rails (spinning)
  const rollers = []; for (let x = -60; x < 104; x += 9) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 3.2, 8), kit.mat(0xb8a24a)); r.rotation.x = Math.PI / 2; r.position.set(x, g(x) + 0.2, 0); scene.add(r); rollers.push(r); }

  // ---------------- carriage ----------------
  const frameM = kit.mat(0x3f5a78, { roughness: 0.6, metalness: 0.2 });
  const yel = kit.mat(0xf2b632);
  const car = new THREE.Group(); scene.add(car);
  kit.box(car, [L + 3, 0.9, 0.7], 0, [0, -1.0, 5.2], { material: frameM }); kit.box(car, [L + 3, 0.9, 0.7], 0, [0, -1.0, -5.2], { material: frameM });
  for (let k = -4; k <= 4; k++) kit.box(car, [0.5, 0.5, CW], 0, [k * 2.9, -0.6, 0], { material: frameM });
  for (let k = -3; k <= 3; k++) for (const sd of [1, -1]) kit.box(car, [0.4, 3.6, 0.4], 0, [k * 4.0, -0.2, sd * 5.4], { material: frameM });
  for (const sd of [1, -1]) kit.box(car, [L + 1, 0.35, 0.45], 0, [0, 3.3, sd * 5.4], { material: yel });
  for (const sd of [1, -1]) { kit.box(car, [0.5, 0.4, 2.8], 0, [L / 2 + 1.0, 3.0, sd * 4.0], { material: frameM }); }
  const wheelM = kit.mat(0x22262b, { roughness: 0.5, metalness: 0.3 });
  const wheelsF = [], wheelsR = [];
  const mkWheel = (x, z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 12), wheelM); w.rotation.x = Math.PI / 2; w.position.set(x, -LEG + 0.55 + 0.12, z); w.castShadow = true; car.add(w); return w; };
  for (const sd of [1, -1]) for (const dx of [-1.0, 1.0]) { wheelsF.push(mkWheel(HALF + dx, sd * ZIN)); wheelsR.push(mkWheel(-HALF + dx, sd * ZOUT)); }
  for (const sd of [1, -1]) { kit.box(car, [3.2, 0.5, 0.5], 0, [HALF, -0.6, sd * ZIN], { material: frameM, center: true }); kit.box(car, [3.2, 0.5, 2.6], 0, [-HALF, -0.75, sd * (ZOUT - 1.2)], { material: frameM, center: true }); }
  // boats and slings
  const SLOTS = [{ x: 4.5, z: -2.7, kind: 2, s: 1.2, c: 0xffffff }, { x: -6.0, z: -2.7, kind: 1, s: 0.95, c: 0xd9534a }, { x: 4.0, z: 2.75, kind: 0, s: 1.05, c: 0x2f6fae }, { x: -6.3, z: 2.75, kind: 1, s: 0.9, c: 0xf2c14e }];
  const strapM = kit.mat(0x1f2a33);
  SLOTS.forEach((sl, n) => {
    sl.b = boat(kit, scene, sl.c, sl.kind, sl.s); sl.hb = 1.45 * sl.s;
    sl.straps = []; for (const dx of [-1.7, 1.5]) { const st = new THREE.Group(); st.position.set(sl.x + dx * sl.s, 0, sl.z); car.add(st);
      kit.box(st, [0.35, 0.12, 2.9 * sl.s], 0, [0, 0, 0], { material: strapM, center: true });
      for (const sd of [1, -1]) { const v = kit.box(st, [0.25, 1, 0.12], 0, [0, 0, sd * 1.45 * sl.s], { material: strapM }); v.userData.sd = sd; }
      sl.straps.push(st); }
    sl.wait = new THREE.Vector3(-95 - (n % 2) * 16, 0, -14 + n * 8.5); sl.off = new THREE.Vector3(UPX + 60 + n * 9, UP, -18 + n * 11);
  });
  const strapY = t => t < T0(8) ? 0.2 : lerp(0.2, 1.0, prog(t, wStraps - 0.1, 1.2, ease.inOut));
  // old 1917 carriage (small, timber)
  const oldCar = new THREE.Group(); scene.add(oldCar);
  kit.box(oldCar, [10, 0.7, 6], 0x8a6440, [0, -0.7, 0]); for (const sd of [1, -1]) kit.box(oldCar, [10, 1.4, 0.3], 0x7a5434, [0, 0, sd * 3]);
  for (const sd of [1, -1]) for (const dx of [-4, 4]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), wheelM); w.rotation.x = Math.PI / 2; w.position.set(dx, -0.75, sd * ZIN); oldCar.add(w); }
  const oldBoat = boat(kit, oldCar, 0x9b6b3f, 1, 0.75); oldBoat.position.set(0, 1.6, 0);
  oldCar.visible = false;

  // ghost tilted carriage (S10)
  const ghostM = kit.mat(0xff7a5c, { unique: true, transparent: true, opacity: 0.55, emissive: 0xff5a3c, emissiveIntensity: 0.25 }); ghostM.depthWrite = false;
  const ghost = new THREE.Group(); scene.add(ghost); ghost.visible = false;
  kit.box(ghost, [L, 0.8, CW], 0, [0, -1.0, 0], { material: ghostM });
  for (const sd of [1, -1]) kit.box(ghost, [L, 0.3, 0.4], 0, [0, 3.3, sd * 5.4], { material: ghostM });
  const gb = [boat(kit, ghost, 0xffffff, 2, 1.1), boat(kit, ghost, 0xd9534a, 1, 0.95)]; gb[0].position.set(3, 1.6, -2.7); gb[1].position.set(-3, 1.4, 2.7);
  const GX = 70, gPitch = Math.atan2(g(GX + HALF) - g(GX - HALF), L);
  const arrows = []; for (let n = 0; n < 2; n++) { const a = new THREE.Group(); const am = kit.mat(0xff3b30, { emissive: 0xff3b30, emissiveIntensity: 0.4 }); kit.box(a, [3.4, 0.45, 0.45], 0, [0, 0, 0], { material: am, center: true }); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 8), am); tip.rotation.z = Math.PI / 2; tip.position.x = -2.3; a.add(tip); ghost.add(a); a.position.set(-1, 5.2, (n ? 1 : -1) * 2.7); arrows.push(a); }

  // ---------------- lock staircase (S1-S5), ghosted over the hill ----------------
  const LZ = -42, NCH = 4, CHL = 46, CHW = 14;
  const lockM = kit.mat(0xeaf2ff, { unique: true, transparent: true, opacity: 0.7, emissive: 0x9fc4ff, emissiveIntensity: 0.3 }); lockM.depthTest = false; lockM.depthWrite = false;
  const lockWM = kit.mat(0x4fb0e0, { unique: true, transparent: true, opacity: 0.85, emissive: 0x3aa0e0, emissiveIntensity: 0.35 }); lockWM.depthTest = false; lockWM.depthWrite = false;
  const chambers = [];
  for (let k = 0; k < NCH; k++) {
    const x0 = 4 + k * (CHL + 3), lvl = (k + 1) * UP / NCH, gg = new THREE.Group(); gg.position.set(x0 + CHL / 2, lvl, LZ); scene.add(gg);
    for (const sd of [1, -1]) kit.box(gg, [CHL, 5.5, 1.2], 0, [0, -4, sd * CHW / 2], { material: lockM });
    for (const sd of [1, -1]) kit.box(gg, [1.4, 5.9, CHW], 0, [sd * CHL / 2, -4.2, 0], { material: lockM });
    const wt = kit.box(gg, [CHL - 1, 0.3, CHW - 1], 0, [0, -0.4, 0], { material: lockWM });
    gg.children.forEach(c => (c.renderOrder = 5));
    gg.visible = false; chambers.push({ g: gg, x0, lvl, k });
  }
  const chamberAt = x => { for (const c of chambers) if (x >= c.x0 - 1.5 && x < c.x0 + CHL + 1.5) return c; return null; };
  // rock chunks blasting (S2)
  const chunks = [], chr = rng(31);
  for (let n = 0; n < 60; n++) { const c = chambers[n % NCH], x = c.x0 + 6 + chr() * (CHL - 12), z = LZ + (chr() * 2 - 1) * 5; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + chr() * 1.0, 0), rkM[n % 4]); m.castShadow = true; m.visible = false; scene.add(m);
    chunks.push({ m, x, z, y: height(x, z), vx: (chr() * 2 - 1) * 9, vz: (chr() * 2 - 1) * 9, vy: 14 + chr() * 12, t0: T0(2) + 0.6 + (n % 12) * 0.22 + chr() * 0.2, spin: chr() * 8 }); }
  const dust = []; for (let n = 0; n < 24; n++) { const c = chambers[n % NCH]; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), kit.mat(0xd9cbb8, { unique: true, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); const x = c.x0 + 8 + (n * 7.7) % (CHL - 16); dust.push({ m, x, z: LZ + ((n * 3.1) % 8) - 4, y: height(x, LZ), t0: T0(2) + 0.55 + (n % 12) * 0.22 }); }
  // coin stack near the bottom chamber
  const coins = []; const CSX = 2, CSZ = LZ + 14; const csy = height(CSX, CSZ);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 16), kit.mat(0xf2c14e, { metalness: 0.5, roughness: 0.35, emissive: 0x8a6a10, emissiveIntensity: 0.3 })); m.position.set(CSX + Math.sin(n * 1.7) * 0.12, csy + 0.2 + n * 0.37, CSZ); m.castShadow = true; m.visible = false; scene.add(m); coins.push(m); }
  // fish hopping up the chambers (S3)
  const fishM = kit.mat(0xc9d3dc, { metalness: 0.4, roughness: 0.4 }), finM = kit.mat(0xe0884a);
  const mkFish = (s = 1) => { const f = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), fishM); b.scale.set(1.6, 0.6, 0.45); f.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 4), finM); tl.rotation.z = Math.PI / 2; tl.position.x = -0.95; f.add(tl); f.scale.setScalar(s); scene.add(f); f.visible = false; return f; };
  const fishes = []; for (let n = 0; n < 6; n++) fishes.push({ f: mkFish(1.4), n });
  // lampreys (S4)
  const lampM = kit.mat(0x4b4636, { roughness: 0.6 }), lampD = kit.mat(0x3a3528);
  const lampreys = []; for (let n = 0; n < 6; n++) { const gg = new THREE.Group(); scene.add(gg); const segs = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28 - k * 0.012, 8, 6), k % 3 ? lampM : lampD); m.scale.set(1.5, 1, 1); gg.add(m); segs.push(m); } const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 10), kit.mat(0xb05a4a)); mouth.rotation.y = Math.PI / 2; mouth.position.x = 0.35; segs[0].add(mouth); gg.visible = false; lampreys.push({ g: gg, segs, n }); }
  const hostFish = mkFish(2.0);

  // dripping water when the carriage leaves the lake
  const drops = []; { const dm = kit.mat(0x9fd3ee, { emissive: 0x6fb3d2, emissiveIntensity: 0.3 }); for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), dm); m.visible = false; scene.add(m); drops.push({ m, lx: (n * 5.3) % L - L / 2, lz: (n % 2 ? 1 : -1) * (4.0 + (n % 3) * 0.5), ph: (n * 0.37) % 1 }); } }

  // ---------------- Gus ----------------
  const tPass = T0(13) + 2.3, PX = xcAt(tPass) - HALF + 1.0, GPX = PX + 0.6, GPZ = ZOUT + 1.55;   // gag spot on the stepped wall
  const gwY = x => yR(x) - 0.02;
  const gus = kit.pigeon(scene, 0.85); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup);
  const peanut = new THREE.Group(); { const pm = kit.mat(0xd8a868); for (const dx of [-0.13, 0.13]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), pm); s.position.x = dx; peanut.add(s); } peanut.children.forEach(c => (c.castShadow = true)); scene.add(peanut); peanut.visible = false; }
  const pancake = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), kit.mat(0xd8a868)); pancake.castShadow = true; scene.add(pancake); pancake.visible = false;
  const crumbs = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), kit.mat(0xc89858)); m.visible = false; scene.add(m); crumbs.push(m); }
  const bubBreak = kit.bubble(scene, 'Breakfast!', [0, 0, 0], 1.0); bubBreak.visible = false;
  // ending Gus
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup);
  const headParts = gusF.children.filter(c => c.isMesh && c.position.x > 0.45 && c.position.y > 0.9).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.85); bubNext.visible = false;
  // small distant birds for the ending
  const birds = []; for (let n = 0; n < 5; n++) { const bg = new THREE.Group(); scene.add(bg); const m = kit.mat(0x3a3f47); for (const sd of [-1, 1]) { const w = kit.box(bg, [0.5, 0.05, 1.1], 0, [0, 0, sd * 0.55], { material: m, center: true }); w.userData.sd = sd; } bg.visible = false; birds.push({ g: bg, n }); }

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('18 m DROP', w18 - 0.1, T0(1), 1.0, 0.13);
  hud('LOCKS?', wLocks - 0.1, T0(2), 1.0, 0.13);
  hud('EXPENSIVE', wExp - 0.1, T0(3), 1.0, 0.12, { color: '#ffd84a' });
  hud('FISH STAIRS', wFish - 0.15, T0(4), 1.0, 0.12);
  hud('SEA LAMPREY', wLamp - 0.1, T0(5), 1.0, 0.11, { color: '#ff7a5c' });
  hud('KEEP APART', wNever - 0.1, T0(6), 1.0, 0.12, { color: '#ffd84a' });
  hud('OVER LAND', wLand - 0.15, T0(7), 1.0, 0.13);
  hud('SLINGS', wStraps - 0.1, T0(9), 1.0, 0.14);
  hud('CABLES', wCables - 0.1, T0(10), 1.0, 0.14);
  hud('TILT!', wTilt - 0.1, T0(11), 1.0, 0.15, { color: '#ff7a5c' });
  hud('2 TRACKS', wTwo - 0.1, T0(12), 1.0, 0.13, { color: '#ffd84a' });
  hud('LEVEL', wLevel - 0.15, T0(13), 1.0, 0.15, { color: '#ffd84a' });
  hud('ROAD', wRoad - 0.1, T0(15), 1.0, 0.14);
  hud('< 10 MIN', wTen - 0.1, T0(17), 1.15, 0.12);
  hud('90 t', w90 - 0.1, T0(17), 0.8, 0.13, { color: '#ffd84a' });
  hud('1917', w1917 - 0.1, T0(18), 1.15, 0.13);
  hud('1978', w1978 - 0.1, T0(18), 0.8, 0.13, { color: '#ffd84a' });
  hud('BIG CHUTE', T0(18) + 0.4, T0(19), 1.2, 0.13);
  hud('Marine Railway, Ontario', T0(18) + 0.9, T0(19), 0.88, 0.065);
  const redX = kit.label(scene, 'X', [0, 0, 0], 4, { color: '#ff3b30' }); redX.visible = false;
  const levelLine = new THREE.Mesh(new THREE.BoxGeometry(L + 10, 0.18, 0.18), kit.mat(0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.8 })); car.add(levelLine); levelLine.position.set(0, 4.3, CW / 2 + 0.6); levelLine.visible = false;

  // ---------------- per-frame ----------------
  let dir = null;
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  const carPose = t => { const xc = xcAt(t), p = pose(xc); return { xc, deck: p.deck, pitch: p.pitch }; };
  on(t => {
    setGolden(prog(t, T0(17) + 0.3, 2.5));
    const st = sun.target.position; st.set(t < T0(1) ? 80 : t >= T0(17) ? 100 : 60, 10, t < T0(1) ? GORGEZ : 0);
    sun.position.set(st.x + 130 + 60 * prog(t, T0(17) + 0.3, 2.5), 210 - 110 * prog(t, T0(17) + 0.3, 2.5), st.z + 160);

    // rails grow
    const rf = railFront(t);
    for (const [im, list] of railSets) { let n = 0; while (n < list.length && list[n][4] < rf) n++; im.count = n; im.visible = n > 0; }
    const glow = t >= T0(11) && t < T0(13) ? 0.5 + 0.5 * Math.sin((t - T0(11)) * 7) : 0;
    railM.emissiveIntensity = t >= wTwo - 0.2 && t < T0(13) ? 0.9 * glow + 0.2 : 0; railM2.emissiveIntensity = t >= wTwo + 0.3 && t < T0(13) ? 0.9 * (1 - glow) + 0.2 : 0;
    const cabOn = t >= T0(9) - 0.2; cabIM.visible = cabOn; cabToHouse.forEach(c => (c.visible = cabOn)); sheave.visible = cabOn;
    const { xc, deck, pitch } = carPose(t);
    if (cabOn) { let n = 0; const xf = xc + HALF + 1.5; while (n < cabL.length && cabL[n][4] < xf) n++; cabIM.instanceMatrix.needsUpdate = true; // hide segments behind the carriage front
      const M = new THREE.Matrix4(); cabL.forEach(([A, B, w, h, x], i) => { const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), Ln = d.length(); tmpQ.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); const s = x < xf - 3 || t >= T0(17) ? 0.0001 : w; M.compose(a, tmpQ, new THREE.Vector3(s, Ln, s)); cabIM.setMatrixAt(i, M); }); }
    rollers.forEach((r, i) => { r.visible = t >= T0(6) + 0.5; r.rotation.y = t * 6; });
    sheave.rotation.y = t * 3; drum.rotation.y = t * 2;

    // carriage
    car.visible = carOn(t) && t < T0(17) - 0.01 || t >= w1978 - 0.1;
    car.position.set(xc, deck, 0); car.rotation.set(0, 0, pitch);
    if (t >= w1978 - 0.1) { const k = prog(t, w1978 - 0.1, 0.5, ease.back); car.scale.setScalar(Math.max(0.01, k)); } else car.scale.setScalar(1);
    car.updateMatrixWorld(true);
    const wr = (xcAt(t + 0.05) - xc) / 0.05 / 0.55; [...wheelsF, ...wheelsR].forEach(w => (w.rotation.y = t * wr));
    const sy = strapY(t);
    SLOTS.forEach(sl => sl.straps.forEach(stp => { stp.position.y = t >= T0(17) ? 1.0 : (t >= T0(16) + 0.7 ? lerp(1.0, 0.2, prog(t, T0(16) + 0.7, 1.0)) : sy); stp.children.forEach(c => { if (c.userData.sd) { const top = 3.3 - stp.position.y; c.scale.y = top; c.position.y = 0; } }); }));
    levelLine.visible = t >= wLevel - 0.25 && t < T0(13);
    // boats
    SLOTS.forEach((sl, n) => {
      const b = sl.b, bob = Math.sin(t * 2.1 + n) * 0.12;
      const slot = tmpV.set(sl.x, 1.0 + sl.hb, sl.z); const sw = car.localToWorld(slot.clone());
      let pos, ry = 0, rz = 0;
      const tIn0 = T0(7) + 0.8, tIn1 = wFloat + 0.9, tLift = wStraps - 0.1, tOff = T0(16) + 0.9;
      if (t >= T0(17)) { pos = sw; rz = pitch; }
      else if (t < tIn0) { pos = sl.wait.clone().setY(LOW + 0.75 * sl.s + bob); }
      else if (t < tLift) { const k = prog(t, tIn0, tIn1 - tIn0, ease.inOut); pos = sl.wait.clone().lerp(sw, k).setY(LOW + 0.75 * sl.s + bob * (1 - k)); }
      else if (t < tOff) { const k = prog(t, tLift, 1.2, ease.inOut); pos = new THREE.Vector3(sw.x, lerp(LOW + 0.75 * sl.s, sw.y, k), sw.z); rz = pitch; if (sw.y < LOW + 0.75 * sl.s && k >= 1) pos.y = Math.max(sw.y, LOW + 0.75 * sl.s); }
      else { const k = prog(t, tOff, 0.6, ease.out), k2 = prog(t, tOff + 0.5, T0(17) - tOff - 0.5, ease.in); pos = sw.clone(); pos.y = Math.max(sw.y, UP + 0.75 * sl.s + bob * k); pos.lerp(sl.off, k2 * 0.9); pos.y = Math.max(pos.y, UP + 0.75 * sl.s + bob * k); ry = -0.4 * k2 * (n % 2 ? 1 : -1); }
      b.position.copy(pos); b.rotation.set(0, ry, rz + (t < tLift ? Math.sin(t * 1.7 + n) * 0.04 : 0));
      b.visible = (t < T0(17) - 0.01) || t >= w1978 - 0.1; if (t >= w1978 - 0.1 && t < w1978 + 0.4) b.scale.setScalar(sl.s * Math.max(0.01, prog(t, w1978 - 0.1, 0.5, ease.back))); else b.scale.setScalar(sl.s);
    });
    // drips while hauled out
    drops.forEach(d => { d.m.visible = t >= T0(9) && t < T0(10) + 1.5; if (!d.m.visible) return; const ph = ((t * 1.6 + d.ph) % 1); const p = car.localToWorld(new THREE.Vector3(d.lx, -0.8, d.lz)); d.m.position.set(p.x, p.y - ph * 3.5, p.z); if (d.m.position.y < g(p.x) - 0.2) d.m.visible = false; });
    // old carriage S17
    oldCar.visible = t >= w1917 - 0.15 && t < w1978 - 0.1;
    if (oldCar.visible) { const ox = lerp(55, 70, prog(t, w1917 - 0.15, w1978 - w1917, ease.linear)); const p = pose(ox); oldCar.position.set(ox, g(ox) + 1.05, 0); oldCar.rotation.z = Math.atan2(g(ox + 4) - g(ox - 4), 8); oldCar.scale.setScalar(Math.max(0.01, prog(t, w1917 - 0.15, 0.45, ease.back))); }

    // ghost tilt demo
    ghost.visible = t >= T0(10) && t < T0(11);
    if (ghost.visible) { const k = prog(t, T0(10) + 0.2, 0.7, ease.out); ghost.position.set(GX, g(GX) + LEG, 0); ghost.rotation.set(0, 0, gPitch * k);
      const sl = prog(t, wTilt - 0.1, 1.2, ease.in); gb[0].position.x = 3 - 6.5 * sl; gb[1].position.x = -3 - 4.5 * sl; gb.forEach((b, i) => { b.rotation.x = Math.sin(t * 6 + i) * 0.18 * prog(t, wTilt - 0.3, 0.4); b.rotation.z = -0.15 * sl; });
      arrows.forEach((a, i) => { a.visible = t >= wTilt - 0.2; a.position.x = -1 - 1.2 * Math.abs(Math.sin(t * 5 + i)); }); }

    // locks S1-S5
    chambers.forEach(c => { const ta = T0(1) + 0.2 + c.k * 0.45; c.g.visible = t >= ta && t < T0(5) + 2.4;
      if (c.g.visible) { const k = prog(t, ta, 0.5, ease.back), sink = prog(t, wNever - 0.6 + c.k * 0.12, 0.9, ease.in); c.g.scale.set(1, Math.max(0.01, k), 1); c.g.position.y = c.lvl - 30 * sink; } });
    chunks.forEach(c => { const dt = t - c.t0; c.m.visible = t >= T0(2) && t < T0(3) && dt > 0 && dt < 2.4; if (!c.m.visible) return; c.m.position.set(c.x + c.vx * dt, c.y + c.vy * dt - 12 * dt * dt, c.z + c.vz * dt); c.m.rotation.set(dt * c.spin, dt * c.spin * 0.7, 0); if (c.m.position.y < c.y - 6) c.m.visible = false; });
    dust.forEach(d => { const dt = t - d.t0; d.m.visible = t >= T0(2) && t < T0(3) && dt > 0 && dt < 1.6; if (!d.m.visible) return; d.m.position.set(d.x, d.y + 1 + dt * 3, d.z); d.m.scale.setScalar(0.6 + dt * 1.4); d.m.material.opacity = 0.8 * (1 - dt / 1.6); });
    coins.forEach((c, n) => { const ta = T0(2) + 1.2 + n * 0.17; c.visible = t >= ta && t < T0(3); if (c.visible) { const k = prog(t, ta, 0.3, ease.out); c.position.y = csy + 0.2 + n * 0.37 + (1 - k) * 6; c.rotation.y = t * 2; } });
    // fish hop the staircase
    fishes.forEach(({ f, n }) => { f.visible = t >= T0(3) && t < T0(4); if (!f.visible) return;
      const u = (t - T0(3)) * 1.7 - n * 0.42; if (u < 0) { f.visible = false; return; } const k = Math.floor(u), ph = u - k; if (k > NCH - 1) { f.visible = false; return; }
      const xa = k === 0 ? -6 : chambers[k - 1].x0 + CHL - 6, ya = k === 0 ? LOW : chambers[k - 1].lvl, xb = chambers[k].x0 + 6, yb = chambers[k].lvl;
      const x = lerp(xa, xb, ph), y = lerp(ya, yb, ph) + 9 * ph * (1 - ph) * 1.4; f.position.set(x, y + 0.2, LZ + (n % 3 - 1) * 3); f.rotation.set(0, 0, Math.atan2((yb - ya) + 12.6 * (1 - 2 * ph), xb - xa) * 0.9); });
    // lampreys
    lampreys.forEach(({ g: lg, segs, n }) => { lg.visible = t >= T0(4) && t < T0(5) + 0.1; if (!lg.visible) return;
      const att = n === 0; const bx = att ? -36 : -40 - (n * 7.3) % 16 + (t - T0(4)) * 1.8, bz = att ? LZ + 1.5 : LZ - 8 + (n * 5.1) % 16;
      if (att) { hostFish.visible = true; hostFish.position.set(-36 + Math.sin(t * 2) * 0.8, LOW + 0.3, LZ + 1.5 + 2.2); hostFish.rotation.set(0, 0.3 + Math.sin(t * 3) * 0.2, 0); }
      lg.position.set(att ? hostFish.position.x - 0.2 : bx, LOW + 0.18, att ? hostFish.position.z - 1.2 : bz); lg.rotation.y = att ? Math.PI / 2 + 0.3 : 0;
      segs.forEach((s, k) => { s.position.set(-k * 0.38, 0.04 * Math.sin(t * 5 + k), Math.sin(t * 7 - k * 0.7 + n) * 0.16 * (k / 3)); }); });
    hostFish.visible = t >= T0(4) && t < T0(5) + 0.1;
    // gates and cars
    const crossing = t >= T0(14) - 0.5 && t < T0(15) + 2.2;
    gates.forEach(({ piv, sd }) => { const down = crossing ? prog(t, T0(14) - 0.2, 0.8, ease.out) : 0; piv.rotation.z = 0; piv.rotation.set(0, 0, 0); piv.rotation.x = 0; piv.rotation.z = (1 - down) * (Math.PI / 2.2) * -sd * 0; piv.children.forEach(c => (c.visible = true)); piv.rotation.z = (1 - down) * 1.35 * sd; });
    cars.forEach(({ c, dirn, z0, q }) => { let z;
      if (crossing) { z = dirn > 0 ? -16 - q * 6.5 : 16 + q * 6.5; c.position.y = 24.05 + Math.sin(t * 9 + q) * 0.02; }
      else { z = -60 + ((z0 + 13 * t) % 500); if (dirn < 0) z = 440 - (z - -60) - 60; if (Math.abs(z) < 14 && carOn(t) && Math.abs(xc - ROADX) < 22) z = dirn > 0 ? -16 - q * 6.5 : 16 + q * 6.5; }
      c.position.set(ROADX + (dirn > 0 ? -2 : 2), 24.05, z); c.visible = z > -66; });

    if (dir) dir.apply(t);

    // S13 Gus and the peanut
    const gOn = t >= T0(13) && t < T0(14);
    gus.visible = gOn;
    peanut.visible = gOn && t >= T0(13) + 0.9 && t < tPass; pancake.visible = gOn && t >= tPass;
    if (gOn) {
      const t0 = T0(13), u = (t - t0) / (T0(14) - t0);
      // walk in along the wall top, place the peanut, hop back out, wait, then collect the pancake
      let x = GPX - 0.2, z, face = Math.PI / 2 + 0.25, peck = 0, hop = 0;
      if (t < t0 + 0.9) { const k = prog(t, t0, 0.9, ease.linear); x = lerp(GPX - 3.5, GPX - 0.6, k); z = ZOUT + 0.85; face = 0; hop = Math.abs(Math.sin(t * 14)) * 0.12; }
      else if (t < t0 + 1.4) { z = ZOUT + 0.85; face = Math.PI / 2; peck = Math.max(0, Math.sin((t - t0 - 0.9) * 12)); x = GPX - 0.6; }
      else if (t < t0 + 1.8) { const k = prog(t, t0 + 1.4, 0.4); x = GPX - 0.6; z = lerp(ZOUT + 0.85, GPZ, k); face = Math.PI / 2; hop = Math.sin(k * Math.PI) * 0.45; }
      else if (t < tPass + 0.35) { x = GPX - 0.6; z = GPZ; face = Math.PI / 2 + 0.15 * Math.sin(t * 5); hop = t > tPass - 0.6 ? Math.abs(Math.sin(t * 16)) * 0.06 : 0; }
      else if (t < tPass + 0.9) { const k = prog(t, tPass + 0.35, 0.5); x = GPX - 0.6; z = lerp(GPZ, ZOUT + 0.75, k); face = Math.PI / 2; hop = Math.sin(k * Math.PI) * 0.35; }
      else { x = GPX - 0.6; z = ZOUT + 0.75; face = -0.6 + 0.12 * Math.sin(t * 4); hop = Math.abs(Math.sin(t * 6)) * 0.08; }
      gus.position.set(x, gwY(x) + hop, z); gus.rotation.set(0, face, peck * 0.35);
      gus.userData.flap(t, false); gusWings.forEach(wg => { wg.rotation.x = (t > tPass + 0.9 ? 0.75 + 0.15 * Math.sin(t * 8) : 0.75) * wg.userData.side; wg.scale.set(1, 1, 0.5); });
      peanut.position.set(GPX - 0.6, gwY(GPX) + 0.28, ZOUT); peanut.rotation.y = 0.4;
      if (pancake.visible) { if (t < tPass + 0.9) { pancake.position.set(GPX - 0.6, gwY(GPX) + 0.16, ZOUT); pancake.rotation.set(0, 0, 0); }
        else { gus.updateMatrixWorld(true); const bp = new THREE.Vector3(1.15, 1.15, 0).applyMatrix4(gus.matrixWorld); pancake.position.copy(bp); pancake.rotation.set(Math.PI / 2, face, 0); } }
      crumbs.forEach((c, i) => { const dt = t - tPass; c.visible = dt > 0 && dt < 0.8; if (!c.visible) return; const a = i * 0.63; c.position.set(GPX - 0.6 + Math.cos(a) * dt * 2, gwY(GPX) + 0.2 + dt * 2.5 - 5 * dt * dt, ZOUT + Math.sin(a) * dt * 2); });
    } else crumbs.forEach(c => (c.visible = false));
    bubBreak.visible = false;
    if (gOn && t >= tPass + 1.1) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubBreak.position.copy(gus.position).addScaledVector(cr, 0.7).add(new THREE.Vector3(0, 1.55, 0)); pop(bubBreak, t, tPass + 1.1); }

    // ending Gus on the boulder, turned ~64 deg from the camera
    gusF.visible = t >= T0(19) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(19) - 0.05, 0.45, ease.out);
      gusF.position.set(EX, EY + lerp(1.6, 0, k), EZ);
      const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
      gusF.rotation.set(0, face - 1.12, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const bb = Math.max(0, Math.sin(t * 7)) * 0.12; headParts.forEach(o => (o.m.position.x = o.x0 + bb)); }
    }
    bubNext.visible = false;
    if (t >= T0(19) + 0.35) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(cr, 0.85).add(new THREE.Vector3(0, 1.0, 0)); kit.popScale(bubNext, prog(t, T0(19) + 0.35, 0.45, ease.back)); }
    birds.forEach(({ g: bg, n }) => { bg.visible = t >= T0(19) - 0.1; if (!bg.visible) return; const tt = t - T0(19); bg.position.set(EX + 30 - tt * 6 - n * 5, EY + 22 + (n % 3) * 2 + Math.sin(tt * 2 + n) * 0.5, EZ + 70 + n * 4); bg.children.forEach(c => { if (c.userData.sd) c.rotation.x = c.userData.sd * Math.sin(tt * 9 + n) * 0.6; }); });

    // HUD
    { const k = t >= T0(5) + 1.0 && t < T0(6) ? prog(t, T0(5) + 1.0, 0.3, ease.back) : 0; redX.visible = k > 0; if (k > 0) placeHud(camera, redX, 0, -1.05, 0.3 * k); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  // S0 hook: race up the rapids of the natural chute, boulders flashing past
  dir.follow(0, (t, u) => { const x = lerp(-38, 112, ease.inOut(u) * 0.55 + u * 0.45), y = gorgeY(x) + 3.2 + 5 * sm(0.6, 1, u);
    return { pos: [x, y, GORGEZ + 3.5], look: [x + 30, gorgeY(x + 30) + 2.5 + 3 * u, GORGEZ - 1] }; });
  // S1-S2 the lock staircase over the hill, then blasting
  dir.add({ t0: T0(1), from: { pos: [-42, 9, LZ + 22], look: [90, 14, LZ] }, to: { pos: [-22, 14, LZ + 26], look: [110, 16, LZ] }, push: 0, drift: 0.15 })
    .add({ t0: T0(2), from: { pos: [-14, 15, LZ + 26], look: [20, 4, LZ] }, to: { pos: [8, 22, LZ + 30], look: [50, 9, LZ] }, push: 0, drift: 0.25 })
    .add({ t0: T0(3), from: { pos: [-16, 8, LZ + 16], look: [30, 7, LZ] }, to: { pos: [4, 14, LZ + 18], look: [60, 12, LZ] }, push: 0, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [-26, 3.6, LZ + 13], look: [-40, 0.3, LZ - 1] }, to: { pos: [-30, 3.0, LZ + 9], look: [-42, 0.3, LZ - 1] }, push: 0, drift: 0.35 })
    .add({ t0: T0(5), from: { pos: [-120, 30, 60], look: [80, 10, -10] }, to: { pos: [-80, 22, 40], look: [80, 12, -10] }, push: 0, drift: 0.2 });
  // S6 rails sweep over the hill
  dir.add({ t0: T0(6), from: { pos: [-30, 26, 42], look: [60, 10, 0] }, to: { pos: [60, 42, 50], look: [150, 18, 0] }, push: 0, drift: 0.15, ease: ease.inOut });
  // S7-S8 carriage into the lake, boats float in, slings
  dir.add({ t0: T0(7), from: { pos: [-16, 4.5, 26], look: [-42, 0, 0] }, to: { pos: [-28, 5.5, 20], look: [-50, 0.5, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [-38, 6.0, 12.5], look: [-50, 1.5, 0] }, to: { pos: [-47, 5.0, 11.0], look: [-52, 1.6, 0] }, push: 0, drift: 0.3 });
  // S9 follow the carriage out of the water
  dir.follow(T0(9), (t, u) => { const { xc, deck } = carPose(t); return { pos: [xc + 18 - 6 * u, deck + 7, 25 - 3 * u], look: [xc - 2, deck + 1, 0] }; });
  // S10 ghost tilt
  dir.add({ t0: T0(10), orbit: { center: [GX, g(GX) + 3, 0], radius: 26, radius2: 21, height: 18, height2: 14, a0: 0.45, a1: 1.15, lookY: -1 }, push: 0, drift: 0 });
  // S11 skim along the two tracks toward the carriage
  dir.follow(T0(11), (t, u) => { const x = lerp(72, 42, u), { xc, deck } = carPose(t); return { pos: [x, yR(x) + 2.8, 13.5], look: [xc + 8, deck + 0.5, 3] }; });
  // S12 side view, level line
  dir.follow(T0(12), (t, u) => { const { xc, deck } = carPose(t); return { pos: [xc + 12 - 20 * u, deck + 9, 28 - 3 * u], look: [xc, deck - 0.5, 0] }; }, 48);
  // S13 Gus and the peanut: low on the stepped wall
  dir.follow(T0(13), (t, u) => { const yw = gwY(GPX); return { pos: [GPX + 3.4 - 0.8 * u, yw + 2.3, GPZ + 2.4 - 0.4 * u], look: [GPX - 1.2, yw + 0.3, ZOUT + 0.2] }; }, 50);
  // S14 road crossing
  dir.add({ t0: T0(14), from: { pos: [134, 29.5, 46], look: [122, 25, 4] }, to: { pos: [133, 29.5, 20], look: [122, 25.5, -2] }, push: 0, drift: 0.1 });
  // S15-S16 over the crest and down into the upper river
  dir.follow(T0(15), (t, u) => { const { xc, deck } = carPose(t); return { pos: [xc - 24 + 6 * u, deck + 9, -24 + 4 * u], look: [xc + 10, deck, 0] }; });
  dir.add({ t0: T0(16), from: { pos: [218, 25.5, -19], look: [240, 18.5, 0] }, to: { pos: [226, 24.5, -16], look: [248, 18.5, 2] }, push: 0, drift: 0.25 });
  // S17 golden: old carriage becomes the new one
  dir.follow(T0(17), (t, u) => { const x = lerp(30, 60, u); return { pos: [x, yR(x + 20) + 7, 24 - 4 * u], look: [x + 22, g(x + 22) + 1.5, 0] }; });
  // S18 hero
  dir.add({ t0: T0(18), orbit: { center: [95, 22, 0], radius: 44, radius2: 36, height: 17, height2: 13, a0: -0.35, a1: 0.55, lookY: 0 }, push: 0, drift: 0, ease: ease.linear });
  // S19 ending: slide alongside Gus
  dir.follow(T0(19), (t, u) => { const a = lerp(-2.0, -3.1, u), r = 5.8, fl = 0.3 * (1 - Math.cos((t - T0(19)) * 4.4)) / 2;
    return { pos: [EX + Math.sin(a) * r, EY + 1.0 + fl, EZ + Math.cos(a) * r], look: [EX, EY + 2.22 + fl, EZ] }; });
  dir.punch([w18, wLocks, wExp, wFish, wLamp, wNever, wLand, wStraps, wCables, wTilt, wTwo, wLevel, wPan, wRoad, wTen, w90, w1917, w1978, T0(18) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  const tPassS = tPass;
  sfx.push({ t: T0(2) + 0.6, type: 'thud' }, { t: T0(2) + 1.5, type: 'thud' }, { t: T0(5) + 1.0, type: 'thud' }, { t: T0(13) + 1.0, type: 'pop' }, { t: tPassS, type: 'thud' }, { t: tPassS + 1.1, type: 'pop' }, { t: wLevel, type: 'ding' }, { t: T0(19) + 0.35, type: 'pop' });

  // ---------------- cull pines / boulders that touch or block the camera ----------------
  {
    const samp = [], fw = new THREE.Vector3();
    for (let t = 0; t < timing.duration; t += 0.05) { dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fw); samp.push([camera.position.clone(), fw.clone()]); }
    const blocks = (x, z, y0, y1, r) => { for (const [c, f] of samp) {
        // near the camera
        if (Math.hypot(c.x - x, c.z - z) < r + 2 && c.y < y1 + 2) return true;
        // along the first 30 m of the view ray
        for (let d = 2; d < 30; d += 2) { const px = c.x + f.x * d, py = c.y + f.y * d, pz = c.z + f.z * d; if (py > y0 - 0.5 && py < y1 + 0.5 && Math.hypot(px - x, pz - z) < r + 0.3) return true; }
      } return false; };
    const keep = pineList.filter(([x, y, z, s]) => !blocks(x, z, y, y + PINE_TOP * s, 2.2 * s));
    pineList.length = 0; pineList.push(...keep); PG.clear();
    for (const tr of pineList) { const k = Math.floor(tr[0] / 12) + ',' + Math.floor(tr[2] / 12); if (!PG.has(k)) PG.set(k, []); PG.get(k).push(tr); }
    pines(scene, pineList);
    for (let i = boulders.length - 1; i >= 0; i--) { const b = boulders[i]; if (b.m === endRock) continue; if (blocks(b.x, b.z, b.top - 2 * b.r, b.top, b.r)) { b.m.visible = false; boulders.splice(i, 1); } }
  }
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity ----------------
  {
    const bad = [];
    for (let t = 0; t < timing.duration; t += 0.1) {
      dir.apply(t); const c = camera.position; let why = '';
      if (c.y < height(c.x, c.z) + 1.2) why = 'terrain';
      if (!why && c.y < (c.x > UPX ? UP : LOW) + 1.2) why = 'water';
      for (let i = -1; i <= 1 && !why; i++) for (let j = -1; j <= 1 && !why; j++) for (const tr of PG.get((Math.floor(c.x / 12) + i) + ',' + (Math.floor(c.z / 12) + j)) || []) if (Math.hypot(c.x - tr[0], c.z - tr[2]) < 2.2 * tr[3] + 0.8 && c.y < tr[1] + PINE_TOP * tr[3] + 1) { why = 'pine'; break; }
      if (!why) for (const b of boulders) if (Math.hypot(c.x - b.x, c.z - b.z) < b.r + 0.6 && c.y < b.top + 0.6) { why = 'boulder'; break; }
      if (!why) for (const h of houses) if (Math.hypot(c.x - h.x, c.z - h.z) < h.r && c.y < h.top) { why = 'house'; break; }
      if (!why && Math.abs(c.x - WHX) < 9 && Math.abs(c.z - WHZ) < 7 && c.y < winchTop) why = 'winch';
      if (!why && t >= T0(6) && Math.abs(Math.abs(c.z) - ZOUT) < 1.6 && c.x > XA && c.x < XB && c.y < yR(c.x) + 0.8) why = 'wall';
      if (!why && carOn(t)) { const { xc, deck } = carPose(t); if (Math.abs(c.x - xc) < HALF + 3 && Math.abs(c.z) < ZOUT + 1.2 && c.y < deck + 5.5) why = 'carriage'; }
      if (!why && t >= T0(10) && t < T0(11) && Math.abs(c.x - GX) < HALF + 3 && Math.abs(c.z) < 7 && c.y < g(GX) + 10) why = 'ghost';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('bigchute: camera inside geometry at ' + bad.join(' '));
    // ending metrics for Gus
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(19) + 0.6, T0(19) + 2, timing.duration - 0.05]) {
      updaters.forEach(f => f(t)); dir.apply(t); updaters.forEach(f => f(t));
      const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gusF.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const bx = pts.map(p => p.x);
      const legs = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * 1.1; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`bigchute ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...bx) - Math.min(...bx)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...legs.map(p => p.y))) / 2 * 100).toFixed(1)}% bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  console.error(`bigchute: ${pineList.length} pines, ${boulders.length} boulders, UPX=${UPX.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

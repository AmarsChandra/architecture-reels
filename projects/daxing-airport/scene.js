// Beijing Daxing International Airport — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, jet, trainCar, cColumn, DOME_R, DOME_H, domeY, PIER_L, PIER_W, PIER_H, PIER_C, PIER_ROOF, PHI, radial } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const W = words || [];
  const wordIn = (re, i) => (W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)) || {}).s;
  const wAt = (re, i, d = 0.3) => wordIn(re, i) ?? (T0(i) + d);

  // ======================= world =======================
  // ground (transparent during the underground cutaway)
  // canvas textures: farmland, apron slabs, roof panel grid (detail = on-screen motion)
  const canvasTex = (w, h, draw, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const rTex = rng(12);
  const farmTex = canvasTex(256, 256, (g, w, h) => {
    const cols = ['#cbd49a', '#a9c77f', '#d9cfb5', '#bccf8a', '#e0d3a8', '#9fbf76'];
    for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) {
      g.fillStyle = cols[Math.floor(rTex() * cols.length)]; g.fillRect(x, y, 64, 64);
      g.fillStyle = 'rgba(70,80,40,0.18)'; const vert = rTex() < 0.5;
      for (let k = 3; k < 64; k += 6) vert ? g.fillRect(x + k, y, 2, 64) : g.fillRect(x, y + k, 64, 2);
      g.fillStyle = '#efe7cf'; g.fillRect(x, y, 64, 2); g.fillRect(x, y, 2, 64);
    }
  }, 40, 40);
  const apronTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9ccce'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { g.fillStyle = (k + j) % 2 ? '#c2c5c8' : '#cfd2d4'; g.fillRect(k * 32, j * 32, 32, 32); }
    g.fillStyle = '#9fa3a7'; for (let k = 0; k < w; k += 32) { g.fillRect(k, 0, 2, h); g.fillRect(0, k, w, 2); }
  }, 22, 22);
  const shellTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f6f4ef'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d3d1cb'; for (let k = 0; k < w; k += 32) { g.fillRect(k, 0, 3, h); g.fillRect(0, k, w, 3); }
  }, 1, 1);
  const scaleUV = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return geo; };
  const groundMat = new THREE.MeshStandardMaterial({ map: farmTex, roughness: 0.95, transparent: true });
  const apronMat = new THREE.MeshStandardMaterial({ map: apronTex, roughness: 0.9, transparent: true });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const apron = new THREE.Mesh(new THREE.CircleGeometry(250, 64), apronMat); apron.rotation.x = -Math.PI / 2; apron.position.y = 0.04; apron.receiveShadow = true; scene.add(apron);
  kit.plane(scene, [5000, 5000], 0x8a6f52, [0, -32, 0]);
  for (const r of [196, 228]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.8, r + 0.8, 96), kit.mat(0xf2c14e)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09; scene.add(ring); }                       // earth seen through the cutaway
  // farmland patches + tree belts
  const rF = rng(3);
  for (let n = 0; n < 70; n++) {
    const x = -1400 + rF() * 2800, z = -600 + rF() * 1700;
    if (Math.hypot(x, z) < 300 || Math.abs(Math.abs(x) - 330) < 40) continue;
    kit.plane(scene, [60 + rF() * 80, 40 + rF() * 60], [0x9cc57a, 0xb7cf86, 0x8fbb6e, 0xcfc98e][n % 4], [x, 0.06, z]);
  }
  for (let n = 0; n < 90; n++) { const a = rF() * Math.PI * 2, r = 290 + rF() * 200; const x = r * Math.cos(a), z = r * Math.sin(a); if (Math.abs(Math.abs(x) - 330) < 30 || (z < 0 && Math.abs(x) < 70)) continue; kit.tree(scene, [x, 0, z], 2 + rF() * 1.5); }
  // runways
  for (const x of [-330, 330]) {
    kit.box(scene, [34, 0.1, 1500], 0x5a5e63, [x, 0.05, 0]);
    for (let z = -700; z < 700; z += 30) kit.box(scene, [1.2, 0.12, 14], 0xf4f4f4, [x, 0.06, z]);
  }
  // Beijing on the northern horizon
  kit.city(scene, [-900, -1500, -90, -860], { seed: 21, minH: 14, maxH: 110, cell: 34, fill: 0.75 });
  kit.city(scene, [90, -1500, 900, -860], { seed: 22, minH: 14, maxH: 110, cell: 34, fill: 0.75 });
  // landside highways + cars
  const roadX = [-45, 45];
  roadX.forEach(x => kit.box(scene, [16, 0.1, 1300], 0x4d5156, [x, 0.07, -720]));
  const cars = [];
  for (let n = 0; n < 34; n++) { const lane = n % 4, x = roadX[lane >> 1] + (lane % 2 ? 3.5 : -3.5), dirn = lane % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [x, 0.1, 0], P.cars[n % P.cars.length], dirn > 0 ? -Math.PI / 2 : Math.PI / 2), z0: n * 37, v: 22 * dirn }); }
  on(t => cars.forEach(c => { c.c.position.z = -1360 + (((c.z0 + c.v * t) % 1280) + 1280) % 1280; }));

  // ======================= terminal =======================
  const shellMat = new THREE.MeshStandardMaterial({ map: shellTex, roughness: 0.8, transparent: true });
  const glassMat = kit.mat(0x7fa8c6, { unique: true, transparent: true, roughness: 0.3 });
  const setXray = k => {                                   // 0 = opaque, 1 = see-through
    shellMat.opacity = 1 - 0.75 * k; shellMat.depthWrite = k < 0.4;
    glassMat.opacity = 1 - 0.85 * k; glassMat.depthWrite = k < 0.4;
  };
  // hub
  const hub = new THREE.Group(); scene.add(hub);
  const dome = new THREE.Mesh(scaleUV(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), 30, 8), shellMat);
  dome.scale.set(DOME_R, DOME_H, DOME_R); dome.castShadow = dome.receiveShadow = true; hub.add(dome);
  const hubBand = new THREE.Mesh(new THREE.CylinderGeometry(DOME_R + 0.2, DOME_R + 0.2, 3, 48, 1, true), glassMat); hubBand.position.y = 3.5; hub.add(hubBand);

  // piers
  const piers = [];
  const roofGeo = (() => { const g = new THREE.CylinderGeometry(PIER_W / 2, PIER_W / 2, PIER_L, 18, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, PIER_ROOF / (PIER_W / 2), 1); scaleUV(g, 4, 14); g.translate(0, PIER_H, 0); return g; })();
  const tipCapGeo = (() => { const g = scaleUV(new THREE.SphereGeometry(PIER_W / 2, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 8, 2); g.scale(1, PIER_ROOF / (PIER_W / 2), 1); g.translate(0, PIER_H, 0); return g; })();
  const skyStripMat = kit.mat(0xcfe6f5, { unique: true, emissive: 0xfff1c4, emissiveIntensity: 0.15 });
  PHI.forEach((phi, i) => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Mesh(scaleUV(new THREE.BoxGeometry(PIER_L, PIER_H, PIER_W), 14, 2), shellMat); body.position.y = PIER_H / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    const roof = new THREE.Mesh(roofGeo, shellMat); roof.castShadow = roof.receiveShadow = true; g.add(roof);
    const tip = new THREE.Group(); tip.position.x = PIER_L / 2; g.add(tip);
    const tc = new THREE.Mesh(new THREE.CylinderGeometry(PIER_W / 2, PIER_W / 2, PIER_H, 18), shellMat); tc.position.y = PIER_H / 2; tc.castShadow = true; tip.add(tc);
    const cap = new THREE.Mesh(tipCapGeo, shellMat); cap.castShadow = true; tip.add(cap);
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(PIER_W / 2 + 0.15, PIER_W / 2 + 0.15, 3, 18, 1, true), glassMat); tb.position.y = 3.5; tip.add(tb);
    kit.box(g, [PIER_L + 0.2, 3, PIER_W + 0.3], 0, [0, 2, 0], { material: glassMat });
    kit.box(g, [PIER_L - 8, 0.3, 1.6], 0, [-2, PIER_H + PIER_ROOF - 0.05, 0], { material: skyStripMat });
    // interior walkers
    const walkers = [];
    for (let n = 0; n < 12; n++) { const p = kit.person(g, [0, 0.1, -9 + (n % 6) * 3.6], 1.6); walkers.push({ p, x0: n * 9.3, v: (n % 2 ? 1 : -1) * (1.6 + (n % 3) * 0.4) }); }
    // gates: 3 per side + 1 at the tip
    const gates = [];
    const addGate = (lx, lz, rotY, out, early) => {
      const pl = jet(kit, g, 0.6, [0xc8102e, 0x2f6fd0, 0x1f8a5b, 0xf2b632][(i + gates.length) % 4]);
      pl.rotation.y = rotY;
      const br = kit.box(g, [2.4, 2.4, 1], 0x9aa1a8, [0, 4, 0]);
      gates.push({ pl, br, lx, lz, out, early, rotY, d: gates.length });
    };
    [-14, 10, 34].forEach((lx, k) => {
      addGate(lx, PIER_W / 2 + 22, Math.PI / 2, [0, 1], k !== 1);
      addGate(lx, -(PIER_W / 2 + 22), -Math.PI / 2, [0, -1], k === 1);
    });
    addGate(PIER_L / 2 + PIER_W / 2 + 20, 0, Math.PI, [1, 0], false);
    const straightX = (i - 2) * (PIER_L + 2);
    piers.push({ g, phi, i, tip, walkers, gates, straightX, rot0: 0 });
  });

  // central skylights + C-columns
  const cMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.6, side: THREE.DoubleSide });
  const skyMat = kit.mat(0x9cc9ea, { unique: true, emissive: 0xffd77a, emissiveIntensity: 0.15, roughness: 0.2 });
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0, depthWrite: false });
  const CR = 30, CTOP = domeY(CR) - 0.6;
  const cols = [], skylights = [], shafts = [];
  const placeSkylight = (x, z, rad) => {
    const r = Math.hypot(x, z), y = domeY(r);
    const n = new THREE.Vector3(x / DOME_R ** 2, y / DOME_H ** 2, z / DOME_R ** 2).normalize();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.9, 24), skyMat);
    m.position.set(x, y + 0.1, z); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); hub.add(m); skylights.push(m);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.9, rad * 1.35, y, 20, 1, true), shaftMat); sh.position.set(x, y / 2, z); sh.visible = false; hub.add(sh); shafts.push(sh);
  };
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, x = CR * Math.cos(a), z = CR * Math.sin(a);
    const c = cColumn(cMat, CTOP); c.position.set(x, 0, z); c.rotation.y = -a + Math.PI; hub.add(c); cols.push(c);
    placeSkylight(x, z, 6.5);
  }
  placeSkylight(0, 0, 9);
  // the "forest of columns" (naive structure)
  const forest = [], forestMat = kit.mat(0x9aa0a6, { unique: true });
  for (let x = -56; x <= 56; x += 9) for (let z = -56; z <= 56; z += 9) {
    const r = Math.hypot(x, z); if (r > 56 || r < 4) continue;
    const h = domeY(r) - 0.3;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 8), forestMat); m.geometry.translate(0, 0.5, 0); m.position.set(x, 0, z); m.castShadow = true; m.userData.h = h; m.userData.r = r; m.visible = false; hub.add(m); forest.push(m);
  }
  // hub crowd
  const rC = rng(17), hubCrowd = [];
  for (let n = 0; n < 46; n++) hubCrowd.push({ p: kit.person(hub, [0, 0, 0], 1.6), a: rC() * 6.28, r: 10 + rC() * 42, w: (rC() < 0.5 ? -1 : 1) * (0.05 + rC() * 0.06) });

  // stacked processing levels (twist)
  const LEV = [{ y: 2.5, c: 0x4f8fd6, from: -1 }, { y: 7, c: 0x4f8fd6, from: 1 }, { y: 11.5, c: 0xff8a3d, from: -1 }, { y: 16, c: 0xff8a3d, from: 1 }];
  const slabs = LEV.map((L, n) => {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 1.2, 40), kit.mat(L.c, { unique: true })); m.castShadow = m.receiveShadow = true; g.add(m);
    const ppl = []; for (let k = 0; k < 14; k++) ppl.push({ p: kit.person(g, [0, 0.6, 0], 1.6), a: k * 0.45 + n, r: 12 + (k % 4) * 7, w: (k % 2 ? 0.12 : -0.1) });
    return { g, L, ppl };
  });

  // the two separate terminals (naive split)
  const TERM_Z = -190;
  const terms = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * 75, 0, TERM_Z); scene.add(g); g.visible = false;
    kit.box(g, [46, 16, 40], 0xd9d4cb, [0, 0, 0]);
    kit.box(g, [46.3, 4, 40.3], 0x7fa8c6, [0, 5, 0], { roughness: 0.3 });
    kit.box(g, [50, 1.2, 44], s < 0 ? 0x4f8fd6 : 0xff8a3d, [0, 16, 0]);
    return g;
  });
  const termCrowds = [-1, 1].map((s, n) => kit.crowd(scene, 26, [s * 75 - 20, TERM_Z - 70, s * 75 + 20, TERM_Z - 30], 0, 40 + n));
  termCrowds.flat().forEach(p => { p.scale.setScalar(1.5); p.visible = false; });

  // ======================= rail =======================
  const TX = -5, ST_Y = -17.5;
  const railY = z => z > -150 ? ST_Y : z > -260 ? lerp(ST_Y, 8, (-150 - z) / 110) : 8;
  const station = new THREE.Group(); scene.add(station);
  kit.box(station, [48, 1, 230], 0xbfc3c7, [0, ST_Y - 1, -40]);
  for (const x of [-24, 24]) kit.box(station, [1.2, 7, 230], 0xa9aeb3, [x, ST_Y - 1, -40]);
  for (const x of [-10, 10]) kit.box(station, [6, 1.3, 170], 0xe6e2da, [x, ST_Y - 0.5, -20]);
  for (const x of [-16, -5, 5, 16]) kit.box(station, [3, 0.3, 230], 0x3f4347, [x, ST_Y - 0.4, -40]);
  // ramp + viaduct to the city
  const ramp = kit.box(scene, [6, 1, Math.hypot(110, 8 - ST_Y)], 0xbfc3c7, [TX, 0, 0], { center: true });
  ramp.position.set(TX, (ST_Y + 8) / 2 - 0.9, -205); ramp.rotation.x = -Math.atan2(8 - ST_Y, 110);
  kit.box(scene, [7, 1, 1240], 0xc9ccd0, [TX, 7.1, -880]);
  for (let z = -280; z > -1500; z -= 18) kit.box(scene, [2.4, 7.2, 2.4], 0xb2b7bc, [TX, 0, z]);
  // escalators from the platform up to the arrivals level
  const escal = [];
  for (const x of [-10, 10]) escal.push(kit.rod(station, [x, ST_Y + 0.2, 20], [x, 2.6, 46], 0.9, 0xd0d4d8));
  const riders = [];
  for (let n = 0; n < 14; n++) riders.push({ p: kit.person(scene, [0, 0, 0], 1.6), x: n % 2 ? 10 : -10, k0: n / 14 });
  riders.forEach(r => (r.p.visible = false));
  // the airport express
  const train = [];
  for (let n = 0; n < 6; n++) { const outer = new THREE.Group(); scene.add(outer); trainCar(kit, outer, n === 0 || n === 5); train.push(outer); }
  const setTrain = zc => train.forEach((c, n) => {
    const z = zc + (n - 2.5) * 18.6, y = railY(z) + 0.6;
    const dy = railY(z - 2) - railY(z + 2);
    c.position.set(TX, y, z); c.rotation.x = Math.atan2(dy, 4);
  });
  const lblStation = kit.label(scene, 'TRAIN STATION', [0, 6, -95], 5);

  // ======================= jets in the air / taxiing =======================
  const hookJet = jet(kit, scene, 1.0, 0xc8102e);
  const taxi = [0, 1, 2].map(n => jet(kit, scene, 0.6, [0x2f6fd0, 0x1f8a5b, 0xc8102e][n]));

  // hook crowd (empty site)
  const rH = rng(72), hook = [];
  for (let n = 0; n < 150; n++) {
    const p = kit.person(scene, [-60 + rH() * 120, 0, -22 + rH() * 44], 1.3);
    kit.box(p, [0.55, 0.75, 0.35], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x3a3f47][n % 5], [0.45, 0, 0]);
    hook.push({ p, x0: p.position.x, v: 1.4 + rH() * 1.8, ph: rH() * 6 });
  }
  const runners = [];
  for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, 0, 0], 2.4); kit.box(p, [0.6, 0.8, 0.4], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][n % 4], [-0.6, 0, 0]); p.visible = false; runners.push({ p, dx: -(n % 4) * 3.2 - (n >> 2) * 1.6, dz: -7 + (n % 4) * 4.4 + (n >> 2) * 1.5 }); }

  // walk path (S5)
  const pathMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.8 });
  const pathRod = kit.rod(scene, [0, 0.8, 0], [0, 0.8, PIER_C + PIER_L / 2 + 8], 0.9, 0, { material: pathMat }); pathRod.visible = false;
  const pathWalker = kit.person(scene, [0, 0, 0], 2.4); kit.box(pathWalker, [0.55, 0.75, 0.35], 0xf2c14e, [-0.45, 0, 0]); pathWalker.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 3); gus.visible = false;

  // ======================= roof panels (finale) =======================
  const tiles = [];
  for (let x = -60; x <= 60; x += 4.2) for (let z = -60; z <= 60; z += 4.2) {
    const r = Math.hypot(x, z); if (r > 59 || r < 10.5) continue;
    let near = false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (Math.hypot(x - CR * Math.cos(a), z - CR * Math.sin(a)) < 8) near = true; }
    if (near) continue;
    const y = domeY(r); const n = new THREE.Vector3(x / DOME_R ** 2, y / DOME_H ** 2, z / DOME_R ** 2).normalize();
    tiles.push({ p: new THREE.Vector3(x, y + 0.25, z), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), r });
  }
  PHI.forEach(phi => {
    const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), phi);
    for (let lx = -PIER_L / 2 + 2; lx <= PIER_L / 2; lx += 4.4) for (let a = -1.25; a <= 1.26; a += 0.36) {
      if (Math.abs(a) < 0.1) continue;                                  // skylight strip
      const lz = (PIER_W / 2) * Math.sin(a), ly = PIER_H + PIER_ROOF * Math.cos(a) + 0.25;
      const n = new THREE.Vector3(0, Math.cos(a) / PIER_ROOF, Math.sin(a) / (PIER_W / 2)).normalize();
      const [cx, cz] = radial(phi, PIER_C);
      const p = new THREE.Vector3(lx, ly, lz).applyQuaternion(rot).add(new THREE.Vector3(cx, 0, cz));
      const r = Math.hypot(p.x, p.z); if (domeY(r) > ly - 0.5) continue;
      tiles.push({ p, q: rot.clone().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)), r });
    }
  });
  const tileMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(3.7, 0.3, 3.7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.35 }), tiles.length);
  tileMesh.castShadow = true; tileMesh.receiveShadow = true; scene.add(tileMesh);
  const rT = rng(9), tc = new THREE.Color();
  tiles.forEach((tl, n) => { tl.delay = (tl.r / 175) * 3.4 + rT() * 0.3; tileMesh.setColorAt(n, tc.set([0xe4e8ec, 0xd6dce2, 0xeef1f4][n % 3])); });
  const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  let tilesState = -1;
  const setTiles = t => {
    const t0 = T0(18) + 0.4;
    const state = t < t0 ? 0 : t > t0 + 4.5 ? 2 : 1;
    if (state !== 1 && state === tilesState) return; tilesState = state;
    tiles.forEach((tl, n) => {
      const k = state === 0 ? 0 : state === 2 ? 1 : prog(t, t0 + tl.delay, 0.6, ease.out);
      _p.copy(tl.p); _p.y += (1 - k) * 30; _s.setScalar(Math.max(0.001, k));
      _m.compose(_p, tl.q, _s); tileMesh.setMatrixAt(n, _m);
    });
    tileMesh.instanceMatrix.needsUpdate = true; tileMesh.visible = state > 0;
  };

  // ======================= labels =======================
  const L = (txt, h, opts) => { const s = kit.label(scene, txt, [0, 0, 0], h, opts); s.visible = false; return s; };
  const lbl72 = L('72 MILLION / YEAR', 5);
  const bubGate = kit.bubble(scene, "Where's my gate?!", [0, 0, 0], 2.4); bubGate.visible = false;
  const lbl600 = L('≈ 600 m', 9), lbl8min = L('< 8 MIN WALK', 9);
  const lbl79 = L('79 GATES', 28);
  const bubCols = kit.bubble(scene, 'Ugh, pillars!', [0, 0, 0], 6.5); bubCols.visible = false;
  const lbl8 = L('8 C-SHAPED SUPPORTS', 9);
  const lblDom = L('DOMESTIC', 10), lblInt = L('INTERNATIONAL', 10);
  const lblDep = L('DEPARTURES ×2', 4, { color: '#ffd2b0' }), lblArr = L('ARRIVALS ×2', 4, { color: '#cfe3ff' });
  const bubGus = kit.bubble(scene, 'Shortcut!', [0, 0, 0], 2.4); bubGus.visible = false;
  const lbl160 = L('160 KM/H', 4.5), lbl19 = L('19 MIN', 4.5);
  const lbl350 = L('350,000 m²', 22), lblFields = L('≈ 50 SOCCER FIELDS', 14);
  const title = L('DAXING AIRPORT', 30), sub = L('Beijing · 2019', 18);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); bubNext.visible = false;
  lblStation.visible = false;

  // ======================= timeline =======================
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  let trainZc = -2000;
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    focusSun(t >= T0(11) && t < T0(13) ? 0 : t >= T0(17) && t < T0(18) ? 0 : 0, t >= T0(11) && t < T0(13) ? -120 : t >= T0(17) && t < T0(18) ? trainZc : 0);

    // --- x-ray amount for the building
    const xr = Math.max(
      t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.35) : 0,
      t >= T0(5) && t < T0(6) ? prog(t, T0(5), 0.35) : 0,
      t >= T0(7) && t < T0(10) ? prog(t, T0(7), 0.35) : 0,
      t >= T0(10) && t < T0(11) ? 0.4 : 0,
      t >= T0(13) && t < T0(14) ? prog(t, T0(13), 0.35) : 0,
      t >= T0(15) && t < T0(17) + 1.2 ? prog(t, T0(15) + 0.2, 0.5) : 0);
    setXray(xr);
    const under = t >= T0(15) && t < T0(17) + 2.5 ? prog(t, T0(15) + 0.2, 0.5) * (1 - prog(t, T0(17) + 1.6, 0.8)) : 0;
    groundMat.opacity = apronMat.opacity = 1 - 0.82 * under; groundMat.depthWrite = apronMat.depthWrite = under < 0.3;
    station.visible = under > 0.02 || (t >= T0(17) && t < T0(17) + 2.5);

    // --- S0 hook: crowd on the empty site, jet roars over
    const hookOn = t < T0(1) + 0.25;
    hook.forEach((h, n) => { h.p.visible = hookOn; if (!hookOn) return; h.p.position.x = -60 + (((h.x0 + 60) + h.v * t) % 120); h.p.position.y = Math.abs(Math.sin(t * 8 + h.ph)) * 0.15; });
    const hj = prog(t, 0, T0(1) + 0.3, ease.linear);
    hookJet.visible = t < T0(1) + 0.3;
    hookJet.position.set(lerp(-190, 230, hj), lerp(15, 8, hj), -30); hookJet.rotation.z = -0.06;
    showLbl(lbl72, t, wAt(/^72/, 0, 1), T1(0) + 0.1); lbl72.position.set(lerp(-75, 45, clamp(t / T0(1))) + 30, 12, -4);

    // --- terminal: straight hall (S1) -> fold into a star (S4)
    const rise = prog(t, T0(1) + 0.15, 1.1, ease.back);
    const kf = prog(t, T0(4) + 0.3, 3.2, ease.inOut);
    piers.forEach((pr, n) => {
      const on1 = t >= T0(1);
      pr.g.visible = on1;
      if (!on1) return;
      const [rx, rz] = radial(pr.phi, PIER_C);
      pr.g.position.set(lerp(pr.straightX, rx, kf), Math.sin(kf * Math.PI) * 10, lerp(0, rz, kf));
      pr.g.rotation.y = lerp(pr.rot0, pr.phi, kf);
      const rk = clamp(prog(t, T0(1) + 0.15 + n * 0.18, 0.9, ease.back), 0.001, 2);
      pr.g.scale.set(1, rk, 1);
      pr.tip.visible = kf > 0.15 || n === 4;
      // interior walkers (sprint during S2-S3)
      const sprint = t >= T0(2) && t < T0(4);
      pr.walkers.forEach(w => { const sp = sprint ? Math.sign(w.v) * 7 : w.v; const x = -PIER_L / 2 + 3 + (((w.x0 + sp * t) % (PIER_L - 6)) + (PIER_L - 6)) % (PIER_L - 6); w.p.position.x = x; w.p.position.y = 0.1 + (sprint ? Math.abs(Math.sin(t * 13 + w.x0)) * 0.4 : 0); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
      // gates: "early" planes dock during S1, the rest taxi in during S6
      pr.gates.forEach(gt => {
        const ta = gt.early ? T0(1) + 1.2 + gt.d * 0.12 + n * 0.15 : T0(6) + 0.2 + (gt.d + n * 7) * 0.035;
        const k = prog(t, ta, gt.early ? 0.8 : 1.4, ease.out);
        gt.pl.visible = t >= ta;
        const off = 55 * (1 - k);
        gt.pl.position.set(gt.lx + gt.out[0] * off, 2.5, gt.lz + gt.out[1] * off);
        const bk = prog(t, ta + (gt.early ? 0.6 : 1.1), 0.4);
        gt.br.visible = bk > 0.01;
        const bl = 16 * bk;
        if (gt.out[1] !== 0) { gt.br.scale.set(1, 1, Math.max(0.01, bl)); gt.br.position.set(gt.lx + 3.5, 3.5, gt.out[1] * (PIER_W / 2 + bl / 2)); }
        else { gt.br.scale.set(Math.max(0.01, bl * 0.5 / 2.4), 1, 1); gt.br.position.set(PIER_L / 2 + PIER_W / 2 - 1 + bl * 0.25, 3.5, 3.5); gt.br.visible = bk > 0.01 && kf > 0.15; }
      });
    });
    hub.visible = t >= T0(4) + 2.2;
    const dk = prog(t, T0(4) + 2.2, 1.0, ease.back);
    hub.scale.set(1, Math.max(0.001, dk), 1);

    // --- S2-S3 runners
    const runOn = t >= T0(2) && t < T0(4);
    const lead = -268 + 9.5 * Math.max(0, t - T0(2));
    runners.forEach((r, n) => { r.p.visible = runOn; r.p.position.set(lead + r.dx, Math.abs(Math.sin(t * 15 + n)) * 0.35, r.dz); r.p.rotation.z = -0.15; });
    showLbl(bubGate, t, T0(3) + 0.7, T0(4)); bubGate.position.set(lead + 1, 8, 2);

    // --- S5 walk path
    const pk = prog(t, T0(5) + 0.3, D(5) - 0.6, ease.linear);
    kit.growRod(pathRod, t >= T0(5) && t < T0(6) ? clamp(pk * 1.15) : 0);
    pathWalker.visible = t >= T0(5) && t < T0(6);
    pathWalker.position.set(1.6, 0.1 + Math.abs(Math.sin(t * 10)) * 0.2, lerp(2, PIER_C + PIER_L / 2 + 4, pk)); pathWalker.rotation.y = -Math.PI / 2;
    showLbl(lbl600, t, wAt(/^600/, 5, 1.5), T0(6)); lbl600.position.set(0, 24, 168);
    showLbl(lbl8min, t, wAt(/^eight/i, 5, 2.8), T0(6)); lbl8min.position.set(0, 6, 168);
    showLbl(lbl79, t, wAt(/^79/, 6, 0.6), T0(7)); lbl79.position.set(0, 66, 0);

    // --- S7-S9 column forest, then 8 C-supports + skylights
    forest.forEach(m => {
      const g = prog(t, T0(7) + 0.4 + (m.userData.r / 56) * 1.2, 0.5, ease.out);
      const s = prog(t, T0(9) + 0.2 + (1 - m.userData.r / 56) * 1.0, 0.6, ease.in);
      const k = t < T0(7) || t >= T0(10) ? 0 : g * (1 - s);
      m.visible = k > 0.01; m.scale.set(1, Math.max(0.01, m.userData.h * k), 1);
    });
    const blocked = t >= T0(7) + 1.5 && t < T0(9) + 0.8;
    hubCrowd.forEach((h, n) => {
      h.p.visible = t < T0(13);
      const a = h.a + h.w * (blocked ? (T0(7) + 1.5) : t);
      h.p.position.set(Math.cos(a) * h.r + (blocked ? Math.sin(t * 9 + n) * 0.35 : 0), 0.1, Math.sin(a) * h.r);
    });
    showLbl(bubCols, t, T0(7) + 1.9, T0(8) + 0.2); bubCols.position.set(18, 9, 34);
    cols.forEach((c, n) => { const k = t < T0(9) ? 0 : prog(t, T0(9) + 0.9 + n * 0.12, 0.8, ease.back); c.visible = k > 0.01; c.scale.set(1, Math.max(0.01, k), 1); });
    showLbl(lbl8, t, wAt(/^eight/i, 9, 1.0), T0(10)); lbl8.position.set(0, 34, 0);
    const sk = t >= T0(10) ? prog(t, T0(10) + 0.3, 1.2) : 0;
    skyMat.emissiveIntensity = 0.15 + 1.1 * sk;
    skyStripMat.emissiveIntensity = 0.15 + 0.9 * sk;
    shaftMat.opacity = t >= T0(10) && t < T0(11) ? 0.3 * prog(t, T0(10) + 0.6, 1.0) : 0;
    shafts.forEach(s => (s.visible = shaftMat.opacity > 0.01));

    // --- S11-S13 two terminals -> stacked levels
    terms.forEach((g, n) => {
      const ta = T0(11) + 0.2 + n * 0.5;
      const k = prog(t, ta, 0.6, ease.back), shrink = prog(t, T0(13) + 0.1, 0.5, ease.in);
      g.visible = t >= ta && t < T0(13) + 0.6;
      const hov = t >= T0(12) ? prog(t, T0(12), 0.6, ease.out) * 8 + Math.sin((t - T0(12)) * 5 + n) * 1.2 : 0;
      g.position.y = hov; g.scale.set(Math.max(0.01, k * (1 - shrink)), Math.max(0.01, k * (1 - shrink)), Math.max(0.01, k * (1 - shrink)));
    });
    termCrowds.forEach((cr, n) => cr.forEach((p, k) => {
      p.visible = t >= T0(11) && t < T0(13);
      const z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z);
      p.position.z = TERM_Z - 70 + (((z0 - (TERM_Z - 70)) + t * (2.5 + (k % 4) * 0.4)) % 40);
      p.position.y = Math.abs(Math.sin(t * 8 + k)) * 0.15;
    }));
    showLbl(lblDom, t, T0(11) + 0.6, T0(13)); lblDom.position.set(-75, 28 + (t >= T0(12) ? prog(t, T0(12), 0.6, ease.out) * 8 : 0), TERM_Z);
    showLbl(lblInt, t, T0(11) + 1.1, T0(13)); lblInt.position.set(75, 50 + (t >= T0(12) ? prog(t, T0(12), 0.6, ease.out) * 8 : 0), TERM_Z);
    slabs.forEach((sl, n) => {
      const ta = T0(13) + 0.3 + n * 0.45;
      const k = prog(t, ta, 1.4, ease.inOut);
      sl.g.visible = t >= ta;
      const from = new THREE.Vector3(sl.L.from * 75, 12, TERM_Z);
      sl.g.position.set(lerp(from.x, 0, k), lerp(from.y, sl.L.y, k) + Math.sin(k * Math.PI) * 14, lerp(from.z, 0, k));
      const s = lerp(0.45, 1, k); sl.g.scale.setScalar(s);
      sl.ppl.forEach(pp => { const a = pp.a + pp.w * t; pp.p.position.set(Math.cos(a) * pp.r, 0.6, Math.sin(a) * pp.r); });
    });
    showLbl(lblDep, t, T0(13) + 2.4, T0(14)); lblDep.position.set(0, 21, -46);
    showLbl(lblArr, t, T0(13) + 2.9, T0(14)); lblArr.position.set(0, 9.5, -46);

    // --- Gus: skylight shortcut (S14), sits on the roof (S20)
    let gOn = false;
    const sy = domeY(36);
    if (t >= T0(14) && t < T0(15)) {
      gOn = true;
      const k = prog(t, T0(14), 1.2, ease.out), d = prog(t, T0(14) + 2.3, 0.7, ease.in);
      gus.position.set(lerp(45, 0, k), lerp(sy + 30, sy, k) - d * 12, lerp(-95, -36, k) + d * 6);
      gus.rotation.y = Math.PI / 2 + 0.5 * (1 - k); gus.rotation.z = d * 0.6; gus.userData.flap(t, k < 0.98 || d > 0.02);
    } else if (t >= T0(20)) {
      gOn = true; const k = prog(t, T0(20), 1.0, ease.out);
      gus.position.set(lerp(40, 8, k), lerp(domeY(11) + 25, domeY(11) + 0.1, k), lerp(60, 7.5, k));
      gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.rotation.z = 0; gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    showLbl(bubGus, t, T0(14) + 1.2, T0(14) + 2.5); bubGus.position.set(gus.position.x + 0.5, gus.position.y + 4.6, gus.position.z);
    showLbl(bubNext, t, T0(20) + 1.0, 1e9); bubNext.position.set(8.5, domeY(11) + 5, 7.5);

    // --- S15-S17 train
    if (t < T0(15)) trainZc = -2000;
    else if (t < T0(17)) trainZc = lerp(-430, -40, prog(t, T0(15), T0(16) + 3.0 - T0(15), ease.out));
    else { const dt = t - T0(17); trainZc = -40 - 30 * dt - 16 * dt * dt; }
    train.forEach(c => (c.visible = t >= T0(15) && t < T0(18)));
    setTrain(trainZc);
    riders.forEach((r, n) => {
      r.p.visible = t >= T0(16) + 1.2 && t < T0(17);
      const k = ((t - T0(16)) * 0.22 + r.k0) % 1;
      r.p.position.set(r.x, lerp(ST_Y + 0.4, 2.6, k), lerp(20, 46, k)); r.p.rotation.y = -Math.PI / 2;
    });
    showLbl(lblStation, t, T0(16) + 0.4, T0(17));
    const head = trainZc - 2.5 * 18.6 - 9;
    showLbl(lbl160, t, wAt(/^160/, 17, 1.0), T0(18)); lbl160.position.set(TX, Math.max(railY(head), 0) + 10, head + 4);
    showLbl(lbl19, t, wAt(/^19/, 17, 4.0), T0(18)); lbl19.position.set(TX, Math.max(railY(head), 0) + 18, head + 4);

    // --- taxiing jets (life on the apron)
    taxi.forEach((j, n) => { j.visible = t >= T0(6); const a = t * 0.05 + n * 2.1; j.position.set(Math.cos(a) * 222, 1.6, Math.sin(a) * 222); j.rotation.y = -a - Math.PI / 2; });

    // --- S18 roof panels, S19 titles
    setTiles(t);
    showLbl(lbl350, t, wAt(/^350/, 18, 2.0), T0(19)); lbl350.position.set(0, 82, 0);
    showLbl(lblFields, t, wAt(/^50/, 18, 5.0), T0(19)); lblFields.position.set(0, 44, 0);
    showLbl(title, t, T0(19) + 0.5, T0(20)); title.position.set(0, 98, 0);
    showLbl(sub, t, T0(19) + 1.0, T0(20)); sub.position.set(0, 55, 0);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.35 }));
  // framing check for the close Gus shots (camera must see the roof spot past the dome)
  const roofMeshes = [dome, ...skylights];
  const orbPts = (c, r0, r1, h0, h1, a0, a1) => [0, 0.25, 0.5, 0.75, 1].map(u => { const A = lerp(a0, a1, u), r = lerp(r0, r1, u); return [c[0] + Math.sin(A) * r, c[1] + lerp(h0, h1, u), c[2] + Math.cos(A) * r]; });
  const gS = [0, domeY(36) + 1.5, -36], gE = [8, domeY(11) + 1.5, 7.5];
  orbPts(gS, 26, 15, 10, 4, 1.9, 0.6).forEach(c => { if (!kit.isClear(roofMeshes, c, gS, 1)) console.error('daxing: Gus skylight shot blocked from', c); });
  orbPts(gE, 30, 16, 12, 5, 1.2, 0.1).forEach(c => { if (!kit.isClear(roofMeshes, c, gE, 1)) console.error('daxing: Gus end shot blocked from', c); });

  const orb = (c, r0, r1, h0, h1, a0, a1, u) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, u); return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, u), c[2] + Math.cos(a) * r], look: c }; };
  const lp = (A, B, k) => A.map((v, i) => lerp(v, B[i], k));
  dir
    // S0 hook: dolly through the waiting crowd as a jet roars past
    .follow(0, (t, u) => { const x = lerp(-75, 45, u); return { pos: [x, 3.4, 34], look: [x + 30, 5 + 2 * u, -4] }; })
    // S1 sweep along the long straight hall as it slams down
    .follow(T0(1), (t, u) => { const x = lerp(-340, 120, u); return { pos: [x, lerp(34, 24, u), 78], look: [x + 95, 2, 0] }; })
    // S2-S3 dive down to the sprinting passengers
    .follow(T0(2), t => {
      const lead = -268 + 9.5 * Math.max(0, t - T0(2)), v = t - T0(2);
      const k = prog(t, T0(2), D(2) + 0.6, ease.inOut);
      const hi = [lerp(-340, -290, prog(t, T0(2), 1.2, ease.linear)), 40, 40], lo = [lead - 16 + 4 * v, 10, 22 - v];
      return { pos: lp(hi, lo, k), look: lp([120, 4, 0], [lead + 12, 1, -2], k) };
    })
    // S4 fold: swing around the site from above
    .follow(T0(4), (t, u) => orb([0, 0, 0], 250, 175, 230, 150, 0.9, -0.55, u))
    // S5 race down the south pier with the walker
    .follow(T0(5), (t, u) => { const z = lerp(10, 140, u); return { pos: [lerp(55, 38, u), lerp(30, 20, u), z - 20], look: [0, 3, z + 15] }; })
    // S6 gates: orbit low around the star
    .follow(T0(6), (t, u) => orb([0, 6, 0], 230, 180, 80, 50, 2.5, 1.2, u))
    // S7-S8 circle the column forest
    .follow(T0(7), (t, u) => orb([0, 10, 0], 88, 58, 26, 14, 0.4, 1.7, u))
    // S9 C-supports rise
    .follow(T0(9), (t, u) => orb([0, 14, 0], 82, 50, 4, 18, -1.2, -0.1, u))
    // S10 skylights from above
    .follow(T0(10), (t, u) => orb([0, 16, 0], 72, 50, 38, 26, -1.3, 1.0, u))
    // S11-S12 sweep past the two separate terminals
    .follow(T0(11), (t, u) => ({ pos: [lerp(-130, 120, u), lerp(70, 55, u), lerp(-345, -330, u)], look: [lerp(-30, 30, u), 14, -185] }))
    // S13 levels stack into one building
    .follow(T0(13), (t, u) => ({ pos: [lerp(95, 25, u), lerp(34, 20, u), lerp(-135, -95, u)], look: [0, 9, lerp(-30, 0, u)] }))
    // S14 Gus at the skylight
    .follow(T0(14), (t, u) => orb([gus.position.x, gus.position.y + 1.5, gus.position.z], 26, 15, 10, 4, 1.9, 0.6, u))
    // S15-S16 drop through the ground to the station
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: lp([90, 95, -280], [28, 14, -110], k), look: lp([0, -4, -80], [TX, -14, -10], k) }; })
    // S17 ride with the airport express
    .follow(T0(17), (t, u) => {
      const hz = trainZc - 2.5 * 18.6, y = Math.max(railY(hz + 40), 0), a = lerp(0.9, -0.5, u);
      return { pos: [TX + Math.sin(a) * 50, Math.max(y + 12, 14), hz + 30 + Math.cos(a) * 40], look: [TX, y + 4, hz - 30] };
    })
    // S18 the roof sweeps over the star
    .follow(T0(18), (t, u) => orb([0, 10, 0], 270, 200, 230, 150, 1.0, -0.8, u))
    // S19 golden-hour hero
    .follow(T0(19), (t, u) => orb([0, 30, 0], 330, 250, 70, 45, -0.95, -0.05, u))
    // S20 Gus on the roof
    .follow(T0(20), (t, u) => orb([8, domeY(11) + 1.5, 7.5], 30, 16, 12, 5, 1.2, 0.1, u));

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), wordIn(/^72/, 0), wordIn(/^600/, 5), wordIn(/^eight/i, 5), wordIn(/^79/, 6), T0(8), wordIn(/^eight/i, 9), T0(12),
    T0(14) + 1.2, wordIn(/^160/, 17), wordIn(/^19/, 17), wordIn(/^350/, 18), wordIn(/^50/, 18), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wAt(/^72/, 0, 1), T0(3) + 0.7, wAt(/^600/, 5, 1.5), wAt(/^eight/i, 5, 2.8), wAt(/^79/, 6, 0.6), T0(7) + 1.9, wAt(/^eight/i, 9, 1.0), T0(11) + 0.6, T0(11) + 1.1,
    T0(13) + 2.4, T0(13) + 2.9, T0(14) + 1.2, T0(16) + 0.4, wAt(/^160/, 17, 1), wAt(/^19/, 17, 4), wAt(/^350/, 18, 2), wAt(/^50/, 18, 5), T0(19) + 0.5, T0(20) + 1.0]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.5, type: 'thud' }, { t: T0(4) + 2.6, type: 'thud' }, { t: T0(10) + 0.4, type: 'ding' }, { t: T0(13) + 2.2, type: 'thud' }, { t: T0(16) + 2.8, type: 'ding' });

  console.error(`daxing: ${tiles.length} roof tiles, ${forest.length} naive columns, ${piers.reduce((a, p) => a + p.gates.length, 0)} gate jets`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

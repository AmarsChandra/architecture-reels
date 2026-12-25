// Halley VI Research Station — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, canvasTex, liveLabel, bandGuard, snowTexture, driftTexture, snowfall, crackMesh, stationModule, bulldozer, penguin, clamp01 } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const between = (t, a, b) => t >= a && t < b;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, fb) => { const w = W.find(x => re.test(x.w)); return w ? w.s : fb; };

  // polar sky: a bit bluer than the house sky so white snow reads against it
  const daySky = canvasTex(2, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb2df'); gr.addColorStop(0.55, '#d6e6f3'); gr.addColorStop(1, '#eef4f8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const nightSky = canvasTex(2, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#050b1d'); gr.addColorStop(0.6, '#13284a'); gr.addColorStop(1, '#244068'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

  // ================= world: ice shelf, cliff, sea =================
  const snowTex = snowTexture(rng, [1, 1]);
  const snowMatFor = (w, d) => { const tx = snowTex.clone(); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(w / 24, d / 24); tx.needsUpdate = true; const m = kit.mat(0xe4ecf4, { unique: true, roughness: 0.95 }); m.map = tx; return m; };
  const iceSide = kit.mat(0x9cc3dc, { unique: true, roughness: 0.5 });
  const shelfPiece = (parent, w, d, x, z) => {
    const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d), snowMatFor(w, d)); top.rotation.x = -Math.PI / 2; top.position.set(x, 0, z); top.receiveShadow = true; parent.add(top);
    kit.box(parent, [w, 30, d], 0, [x, -30.03, z], { material: iceSide });
    return top;
  };
  shelfPiece(scene, 3000, 1540, 0, 730);          // inland (z > -40)
  shelfPiece(scene, 1280, 180, -860, -130);       // seaward, west of the chunk
  shelfPiece(scene, 1560, 180, 720, -130);        // seaward, east of the chunk
  const chunk = new THREE.Group(); scene.add(chunk); // the piece that breaks off in S6 (pivot at its inland edge)
  chunk.position.set(-140, 0, -40);
  shelfPiece(chunk, 160, 180, 0, -90);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), kit.mat(0x2e6a92, { unique: true, roughness: 0.3, metalness: 0.1 }));
  sea.material.map = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(41); for (let n = 0; n < 90; n++) { g.strokeStyle = r() < 0.5 ? 'rgba(20,60,100,0.45)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 2 + r() * 4; const x = r() * w, y = r() * h, l = 20 + r() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } }, [120, 120]);
  sea.rotation.x = -Math.PI / 2; sea.position.y = -26; scene.add(sea);
  const bergs = []; const rb = rng(8);
  for (let n = 0; n < 16; n++) {
    const s = 6 + rb() * 18, m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), kit.mat(n % 2 ? 0xe9f2f8 : 0xcfe3f0, { flatShading: true }));
    m.scale.set(1.4, 0.55, 1); m.position.set(-500 + rb() * 900, -26, -270 - rb() * 380); m.rotation.y = rb() * 3; m.castShadow = true; scene.add(m); bergs.push(m);
  }
  // surface cracks (hook + general texture)
  const decals = [];
  [[-150, -160, 60, 2.2, 0.3], [-120, -120, 45, 1.6, -0.4], [-110, -195, 70, 2.6, 0.1], [-170, -70, 40, 1.4, 0.6]].forEach(([x, z, l, w, ry], n) => {
    const c = crackMesh(rng, 0x274a66, 11 + n); c.scale.set(l, 1, w); c.position.set(x - (x > -220 && x < -60 && z < -40 ? -140 : 0), 0.04, z - (x > -220 && x < -60 && z < -40 ? -40 : 0)); c.rotation.y = ry;
    (x > -220 && x < -60 && z < -40 ? chunk : scene).add(c); decals.push(c);
  });

  // sastrugi: wind-carved snow ridges (instanced) for texture and parallax
  const sastMat = kit.mat(0xf3f7fb, { unique: true, roughness: 0.9 }); sastMat.flatShading = true;
  const sastrugi = (parent, n, [x0, z0, x1, z1], ox, oz, seed, skip = () => false) => {
    const r = rng(seed), list = [];
    for (let i = 0; i < n * 3 && list.length < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (skip(x, z)) continue; list.push([x - ox, z - oz, 1.5 + r() * 4.5, 0.25 + r() * 0.6, 0.6 + r() * 1.3, 0.3 + (r() - 0.5) * 0.5]); }
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), sastMat, list.length); const d = new THREE.Object3D();
    list.forEach(([x, z, a, b, c, ry], i) => { d.position.set(x, 0, z); d.scale.set(a, b, c); d.rotation.set(0, ry, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  sastrugi(chunk, 700, [-218, -218, -62, -42], -140, -40, 3);
  sastrugi(scene, 2200, [-330, -218, 220, 220], 0, 0, 4, (x, z) => (x > -222 && x < -58 && z < -38) || (Math.abs(x) < 75 && Math.abs(z - 80) < 40) || (Math.abs(x + 260) < 32 && Math.abs(z - 40) < 28) || (Math.abs(x) < 90 && Math.abs(z - 36) < 14));
  sastrugi(scene, 1600, [80, 40, 1100, 140], 0, 0, 5, (x, z) => Math.abs(z - 80) < 30);
  // drifting-snow streak layer that follows the camera + blowing snow particles
  const driftTex = driftTexture(rng);
  const drift = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ map: driftTex, transparent: true, opacity: 0.55, depthWrite: false }));
  drift.rotation.x = -Math.PI / 2; drift.position.y = 0.35; drift.renderOrder = 2; scene.add(drift);
  const flake = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  const snow = snowfall(scene, 5200, 30, 0.34, flake);

  // route flags (bamboo poles with flapping flags)
  const flags = [];
  const flag = (parent, x, z, color = 0xe8402f) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), kit.mat(0x8a6a3a)); pole.position.y = 1.3; g.add(pole);
    const f = kit.box(g, [0.8, 0.5, 0.03], color, [0.4, 2.1, 0]); f.castShadow = false;
    flags.push({ f, ph: x * 0.3 + z }); return g;
  };

  // ================= S1-S3: huts on the ice =================
  const HX = -260, HZ = 40;
  const huts = [];
  [[-9, -4, 0.1], [2, -6, -0.2], [10, 2, 0.3], [-3, 6, -0.1]].forEach(([dx, dz, ry], n) => {
    const g = new THREE.Group(); g.position.set(HX + dx, 0, HZ + dz); g.rotation.y = ry; scene.add(g);
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [6, 3.2, 4.4], [0xe86a3a, 0xd9572e, 0xf2b632, 0xe86a3a][n], [0, 0, 0]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), kit.mat(0x7a2f22)); roof.rotation.z = Math.PI / 2; roof.rotation.x = -Math.PI / 2;
    roof.scale.set(2.6, 6.4, 1.2); roof.rotation.set(0, 0, 0); body.add(roof);
    const rf = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, 2.8), kit.mat(0x5a2a22)); rf.position.set(0, 3.75, 1.05); rf.rotation.x = 0.55; rf.castShadow = true; body.add(rf);
    const rb2 = rf.clone(); rb2.position.z = -1.05; rb2.rotation.x = -0.55; body.add(rb2);
    roof.visible = false;
    kit.box(body, [1.1, 1.9, 0.1], 0x3a2a22, [1.4, 0, 2.22]);
    kit.box(body, [1, 0.8, 0.1], 0x9fc6e2, [-1.6, 1.4, 2.22]);
    const chim = kit.box(body, [0.4, 1.2, 0.4], 0x555b61, [-2, 3.6, -0.6]);
    huts.push({ g, body, n });
  });
  const hutCrew = []; for (let n = 0; n < 6; n++) hutCrew.push(kit.person(scene, [HX - 12 + n * 4.5, 0, HZ + 12 + (n % 2) * 3]));
  for (let n = 0; n < 5; n++) flag(scene, HX - 20 + n * 10, HZ + 18, n % 2 ? 0xe8402f : 0x2f6fb3);
  const sideSnow = kit.mat(0xd4e2ee, { unique: true });
  const risingSnow = (parent, w, d, x, z) => { const top = snowMatFor(w, d); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), [sideSnow, sideSnow, top, sideSnow, sideSnow, sideSnow]); m.position.set(x, 0, z); m.castShadow = false; m.receiveShadow = true; parent.add(m); m.visible = false; return m; };
  const hutSnow = risingSnow(scene, 60, 50, HX, HZ);
  const setSnowH = (m, h) => { m.visible = h > 0.06; m.scale.y = Math.max(0.01, h); m.position.y = h / 2 - 0.02; };

  // ================= S4-S6: the station on stilts (on the chunk) =================
  const stilt = new THREE.Group(); chunk.add(stilt); stilt.position.set(0, 0, -70); // world ≈ (-140, 0, -110)
  const BX = -140, BZ = -110;
  const stiltTop = new THREE.Group(); stilt.add(stiltTop);
  kit.box(stiltTop, [22, 5, 12], 0x3c8c86, [0, 0, 0]);
  kit.box(stiltTop, [22.3, 0.4, 12.3], 0x2b6662, [0, 5, 0]);
  for (let x = -9; x <= 9; x += 2.2) for (const s of [1, -1]) kit.box(stiltTop, [1.2, 1.1, 0.1], 0x9fc6e2, [x, 2.2, s * 6.05]);
  const stilts = [];
  for (const x of [-9, -3, 3, 9]) for (const z of [-4.5, 4.5]) stilts.push(kit.rod(stilt, [x, 0, z], [x, 1, z], 0.45, 0x5d646c, { shadow: true }));
  const stiltSnow = risingSnow(chunk, 60, 60, 0, -70);
  const stiltCrew = []; for (let n = 0; n < 4; n++) stiltCrew.push(kit.person(chunk, [-14 + n * 7, 0, -52]));
  const bubUh = kit.bubble(scene, 'Uh-oh.', [0, 0, 0], 9); bubUh.visible = false;
  const STH = 9; // stilt height

  // ================= Halley VI: eight modules on hydraulic legs with skis =================
  const Z0 = 80, GAP = 3;
  const spec = [0, 1, 2, 3, 4, 5, 6, 7].map(k => k === 4 ? { L: 14, D: 10, H: 7.5, color: 0xd23b2e, red: true } : { L: 10, D: 8, H: 4.4, color: 0x2f6fb3 });
  const total = spec.reduce((a, s) => a + s.L, 0) + GAP * 7;
  let cx = -total / 2; const xs = spec.map(s => { const x = cx + s.L / 2; cx += s.L + GAP; return x; });
  const station = new THREE.Group(); scene.add(station);
  const mods = spec.map((s, k) => { const m = stationModule(kit, station, { ...s, legH: 4 }); m.g.position.set(xs[k], 0, Z0); m.k = k; return m; });
  const links = [];
  for (let k = 0; k < 7; k++) { const x = (xs[k] + spec[k].L / 2 + xs[k + 1] - spec[k + 1].L / 2) / 2; links.push(kit.box(station, [GAP + 0.4, 2.4, 2.4], 0x9aa3ad, [x, 5.2, Z0])); }
  const red = mods[4];
  // red module interior (x-ray beat)
  const interior = new THREE.Group(); red.bodyG.add(interior); interior.visible = false;
  kit.box(interior, [13.6, 0.2, 9.6], 0xc49a6c, [0, 0.05, 0]);                      // cedar floor
  kit.box(interior, [13.6, 0.2, 9.6], 0xc49a6c, [-3.5, 3.7, 0]).scale.set(0.5, 1, 1); // mezzanine
  const wall = kit.box(interior, [0.3, 7, 6], 0xb98a5a, [6.6, 0.2, 0]);
  const holds = []; const rh = rng(21);
  for (let n = 0; n < 26; n++) holds.push(kit.box(interior, [0.25, 0.3, 0.35], [0xff5a3d, 0x3ac06c, 0xf2c14e, 0x4f8fd6][n % 4], [6.35, 0.8 + rh() * 6, -2.6 + rh() * 5.2]));
  const climber = kit.person(interior, [6.0, 1, 0.5]); climber.rotation.z = 0.1;
  kit.box(interior, [4.5, 0.9, 1.8], 0xefe6d6, [0.5, 0.2, -1.5]);
  const diners = []; for (let n = 0; n < 5; n++) diners.push(kit.person(interior, [-1.2 + n * 0.9, 0.2, n % 2 ? -0.2 : -2.8]));
  kit.box(interior, [3.4, 0.9, 1.2], 0x2f6fb3, [-4.5, 0.2, 3.2]);
  const xrayHide = red.bodyG.children.filter(o => o !== red.body && o !== interior);

  // workers + flags around the station
  const crew = []; for (let n = 0; n < 8; n++) crew.push(kit.person(scene, [xs[0] - 10 + n * 14, 0, Z0 + 14 + (n % 3) * 2]));
  for (let n = 0; n < 12; n++) flag(scene, -70 + n * 13, Z0 + 22, n % 2 ? 0xe8402f : 0x111111);
  // S9 crew packing snow under a foot + local drift
  const M9 = mods[2], snow9 = risingSnow(scene, 22, 18, xs[2], Z0);
  const shovelers = [0, 1, 2].map(n => kit.person(scene, [xs[2] + 5.5 + n * 1.2, 0, Z0 + 6 + n * 0.8]));
  // dozers
  const dozers = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const d = bulldozer(kit, scene, k % 2 ? 0xf2b632 : 0xe86a3a); d.visible = false; return d; });
  const cables = dozers.map(() => { const c = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.08, 0x222222); c.visible = false; return c; });
  const setCable = (c, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); c.position.copy(A); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); c.scale.set(1, A.distanceTo(B), 1); c.visible = true; };
  const trackMat = kit.mat(0xb7c9d8, { unique: true });
  const tracks = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), trackMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; scene.add(m); m.visible = false; return m; });
  // route flags for the 23 km move
  for (let n = 0; n < 60; n++) flag(scene, 80 + n * 16, Z0 + 16, n % 2 ? 0xe8402f : 0x2f6fb3);

  // chasm near the station (S12)
  const chasm = crackMesh(rng, 0x0f2640, 77, 34); chasm.position.set(-120, 0.06, 36); scene.add(chasm); chasm.visible = false;
  const chasmRim = crackMesh(rng, 0x7fa9c8, 77, 34); chasmRim.position.set(-120, 0.05, 36); scene.add(chasmRim); chasmRim.visible = false;

  // penguins + Gus
  const PG = new THREE.Vector3(xs[6] + 4, 0, Z0 + 30);
  const GL = new THREE.Vector3(PG.x - 3.2, 0, PG.z + 3.2);
  const pens = []; const rp = rng(31);
  for (let n = 0; n < 13; n++) { const p = penguin(kit, scene, 1.15 + rp() * 0.2); const a = rp() * 6.28, r = 2.2 + rp() * 4.5; p.position.set(PG.x + Math.cos(a) * r, 0, PG.z + Math.sin(a) * r * 0.7 - 1); p.rotation.y = Math.atan2(-(PG.z - p.position.z), PG.x - p.position.x) + (rp() - 0.5) * 0.6; p.userData.ph = rp() * 6; const dd = p.position.clone().sub(GL); dd.y = 0; if (dd.length() < 2.4) p.position.copy(GL).addScaledVector(dd.normalize(), 2.4); pens.push(p); }
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const scarf = kit.box(gus, [0.35, 0.18, 0.75], 0xe8402f, [0.5, 0.82, 0], { center: true });
  const bubPen = kit.bubble(scene, "Birds can't fly.", [0, 0, 0], 1.3); bubPen.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bubNext.visible = false;
  const bubs = [bubUh, bubPen, bubNext];

  // aurora for the polar night
  const auroraTex = canvasTex(256, 64, (g, w, h) => { const r = rng(3); for (let x = 0; x < w; x += 2) { const a = 0.3 + 0.7 * Math.abs(Math.sin(x * 0.05) * Math.cos(x * 0.013)); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(80,255,170,0)'); gr.addColorStop(0.6, `rgba(80,255,170,${a})`); gr.addColorStop(1, 'rgba(120,255,200,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2, h * (0.6 + r() * 0.4)); } });
  auroraTex.wrapS = THREE.RepeatWrapping;
  const auroraMat = new THREE.MeshBasicMaterial({ map: auroraTex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const aurora = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 140, 1, 1), auroraMat); m.position.set(-150 + k * 160, 150 + k * 35, Z0 - 380 - k * 70); m.rotation.z = (k - 1) * 0.12; m.visible = false; scene.add(m); aurora.push(m); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 1200 }, (_, i) => { const r = rng(99 + i)(); return i % 3 === 1 ? 120 + r * 500 : (r - 0.5) * 2400; }), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false }));
  stars.position.set(0, 0, Z0 - 600); stars.visible = false; scene.add(stars);

  // ================= HUD labels (pinned to the frame, clear of the 42–58 % caption band) =================
  const HUD = [];
  const L = (txt, fy, frac = 0.075, opt = {}) => { const o = kit.label(scene, txt, [0, 0, 0], 4, opt); HUD.push({ o, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const LL = (fy, frac, maxChars) => { const o = liveLabel(scene, 4, { maxChars }); HUD.push({ o, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const hSnow = L('+1 m SNOW / YEAR', 0.7, 0.07);
  const hCrushed = L('CRUSHED', -0.68, 0.08, { color: '#ff6b4a' });
  const hStilts = L('ON STILTS', 0.7, 0.075);
  const hCrack = L('THE ICE CRACKS', -0.68, 0.07, { color: '#ffd8cc' });
  const h8 = LL(0.7, 0.08, 10);
  const hYear = L('EVERY YEAR', 0.7, 0.075);
  const hHyd = L('HYDRAULIC LEGS', -0.68, 0.065);
  const hSki = L('GIANT SKIS', 0.7, 0.08, { color: '#ffd166' });
  const hTow = L('UNHOOK + TOW', -0.68, 0.07);
  const h2012 = L('2012', 0.7, 0.1, { color: '#ffd8cc' });
  const hChasm = L('CHASM GROWING', -0.68, 0.065);
  const hKm = LL(0.7, 0.1, 6);
  const h2016 = L('2016', -0.68, 0.08);
  const hHub = L('RED = SOCIAL HUB', 0.7, 0.07, { color: '#ffd8cc' });
  const h55 = L('−55 °C', 0.7, 0.11, { color: '#bfe3ff' });
  const hSun = L('NO SUNRISE', -0.68, 0.07);
  const hMove = L('READY TO MOVE', 0.7, 0.075);
  const title = L('HALLEY VI', 0.72, 0.12);
  const sub = L('Brunt Ice Shelf · Antarctica', 0.5, 0.055);
  const hudWin = [[hSnow, T0(3) + 0.3, T0(4)], [hCrushed, T0(3) + 3.3, T0(4)], [hStilts, T0(4) + 0.5, T0(5)], [hCrack, T0(6) + 1.6, T0(7)],
    [h8, T0(8) + 0.4, T0(9)], [hYear, T0(9) + 0.2, T0(10)], [hHyd, T0(9) + 1.4, T0(10)], [hSki, T0(10) + 1.6, T0(11)], [hTow, T0(11) + 0.4, T0(12)],
    [h2012, at(/2012/, T0(12) + 0.3), T0(13)], [hChasm, T0(12) + 2.4, T0(13)], [hKm, T0(13) + 0.4, T0(14)], [h2016, at(/2016/, T0(13) + 0.5), T0(14)],
    [hHub, T0(15) + 2.4, T0(16)], [h55, at(/55/, T0(16) + 3.5), T0(17)], [hSun, T0(16) + 1.2, T0(17)], [hMove, T0(18) + 0.6, T0(19)],
    [title, T0(19) + 0.6, T0(20)], [sub, T0(19) + 1.1, T0(20)]];

  // ================= helpers =================
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  let focus = [0, Z0];
  const isNight = t => between(t, T0(16), T0(17));

  // convoy layout: module k towed in a line along +x, each with its own dozer ahead of it
  const convoyX = (k, travel) => 60 + (7 - k) * 30 + travel;
  const placeModule = (m, x, z, bodyY = 4, skiY) => { m.g.position.set(x, 0, z); m.pose(bodyY, skiY); };

  // ================= timeline =================
  on(t => {
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    const night = isNight(t);
    scene.background = night ? nightSky : (gk > 0 ? scene.background : daySky);
    if (night) { scene.fog.color.set(0x1a2d4c); hemi.intensity = 0.32; sun.intensity = 0.25; }
    else { if (gk === 0) scene.fog.color.set(0xe6eef5); sun.intensity = 2.6; if (gk === 0) hemi.intensity = 1.5; }
    scene.fog.near = 260; scene.fog.far = 1100;

    // zones & sun focus
    if (t < T0(1)) focus = [-140, -150];
    else if (t < T0(4)) focus = [HX, HZ];
    else if (t < T0(7)) focus = [BX, BZ + 30];
    else if (between(t, T0(13), T0(14)) || between(t, T0(18), T0(19))) focus = [camera.position.x, Z0];
    else focus = [0, Z0];
    sun.target.position.set(focus[0], 0, focus[1]);
    sun.position.set(focus[0] + 120 + 120 * gk, 200 - 140 * gk, focus[1] + 140);

    flags.forEach(({ f, ph }) => { f.rotation.y = Math.sin(t * 9 + ph) * 0.35; f.scale.x = 0.85 + 0.15 * Math.sin(t * 13 + ph); });
    bergs.forEach((b, n) => { b.position.y = -26 + Math.sin(t * 0.8 + n) * 0.4; });

    // ---- huts (S1-S3)
    const hutOn = t < T0(4);
    huts.forEach((h, n) => {
      h.g.visible = hutOn;
      const td = T0(1) + 0.2 + n * 0.45, k = prog(t, td, 0.55, ease.in);
      h.g.position.y = t < T0(1) ? 40 : (1 - k) * 40 + (k >= 1 ? Math.max(0, Math.sin((t - td - 0.55) * 14) * 0.5 * Math.exp(-(t - td - 0.55) * 5)) : 0);
      const crush = prog(t, T0(3) + 2.0 + n * 0.25, 0.7, ease.in);
      h.body.scale.set(1 + 0.12 * crush, 1 - 0.3 * crush, 1 + 0.08 * crush);
      h.body.rotation.z = crush * 0.08 * (n % 2 ? 1 : -1);
    });
    const hs = t < T0(3) ? 0 : 2.6 * prog(t, T0(3), D(3) * 0.85, ease.linear);
    setSnowH(hutSnow, t < T0(4) ? hs : 0);
    hutCrew.forEach((p, n) => { p.visible = hutOn && hs < 0.6; p.position.x = HX - 14 + ((n * 5 + t * (1.4 + (n % 3) * 0.3)) % 28); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; });

    // ---- stilts (S4-S6)
    const rise = prog(t, T0(4) + 0.2, 1.5, ease.out);
    stilt.visible = t >= T0(4) && t < T0(7);
    stiltTop.position.y = rise * STH; stilts.forEach(s => kit.growRod(s, rise * STH));
    const ss = between(t, T0(5), T0(7)) ? (STH + 2.5) * prog(t, T0(5) + 0.2, D(5) * 0.9, ease.linear) : 0;
    setSnowH(stiltSnow, ss);
    stiltCrew.forEach((p, n) => { p.visible = stilt.visible && ss < 0.5; p.position.x = -16 + ((n * 8 + t * 1.6) % 32); });
    const brk = prog(t, T0(6) + 0.8, D(6) - 0.6, ease.inOut);
    chunk.position.z = -40 - 16 * brk; chunk.rotation.x = -0.05 * brk; chunk.position.y = -1.2 * brk;
    if (t >= T0(6)) { stiltTop.position.y = STH; stilts.forEach(s => kit.growRod(s, STH)); setSnowH(stiltSnow, STH * 0.55); }
    vis(bubUh, t, T0(6) + 2.2, T0(7)); if (bubUh.visible) { const p = new THREE.Vector3(); stiltTop.getWorldPosition(p); bubUh.position.set(p.x - 4, p.y + 7.5, p.z + 4); pop(bubUh, t, T0(6) + 2.2); }

    // ---- Halley VI modules
    const stOn = t >= T0(7);
    station.visible = stOn;
    const relocating = between(t, T0(13), T0(14)), finale = between(t, T0(18), T0(19)), tow11 = between(t, T0(11), T0(12));
    const conv = relocating ? 12 * (t - T0(13)) : finale ? 6 * prog(t, T0(18) + 0.5, D(18), ease.in) * D(18) : 0;
    mods.forEach((m, k) => {
      m.g.visible = stOn && (t >= T0(8) || k === 0);
      let bodyY = 4, skiY = [0, 0, 0, 0];
      // S8 pop-in, one by one, legs extending
      const tk = T0(8) + 0.3 + k * 0.42, pk = k === 0 ? 1 : prog(t, tk, 0.5, ease.back);
      if (t < T0(9)) { m.g.scale.setScalar(Math.max(0.001, pk)); bodyY = k === 0 ? 4 : lerp(0.6, 4, prog(t, tk + 0.3, 0.6, ease.out)); } else m.g.scale.setScalar(1);
      // S9 legs climb out of the drift
      if (k === 2 && between(t, T0(9), T0(10))) {
        const u = clamp((t - T0(9)) / D(9));
        const sh = 1.3 * clamp01(u / 0.3);
        skiY = [0, 1, 2, 3].map(j => { const a = 0.32 + j * 0.15; const l = clamp01((u - a) / 0.13); return l <= 0 ? 0 : l < 1 ? lerp(0, sh, l) + Math.sin(l * Math.PI) * 0.9 : sh; });
        bodyY = 4 + skiY.reduce((a, b) => a + b, 0) / 4;
      }
      let x = xs[k], z = Z0;
      if (relocating || finale) x = convoyX(k, conv) - (finale ? 0 : 0);
      if (finale) { const a = prog(t, T0(18), 0.6); x = lerp(xs[k], convoyX(k, 0) - 160, a) + conv; }
      if (tow11 && k === 7) x = xs[7] + 4.5 * Math.max(0, t - T0(11) - 0.3);
      placeModule(m, x, z, bodyY, skiY);
    });
    links.forEach((l, k) => { l.visible = stOn && t >= T0(8) + 0.3 + (k + 1) * 0.42 + 0.4 && !relocating && !finale && !(tow11 && k === 6); });
    setSnowH(snow9, between(t, T0(9), T0(10)) ? 1.3 * clamp01((t - T0(9)) / D(9) / 0.3) : 0);
    shovelers.forEach((p, n) => { p.visible = between(t, T0(9), T0(10)); const j = Math.floor(clamp01((t - T0(9)) / D(9) - 0.3) / 0.15); const fx = xs[2] + (j < 2 ? 3.8 : -3.8), fz = Z0 + (j % 2 ? -3.4 : 3.4) + (j % 2 ? -2.6 : 2.6); p.position.set(fx + (n - 1) * 1.3, snow9.visible ? snow9.scale.y : 0, fz + n * 0.4); p.rotation.z = Math.sin(t * 10 + n * 2) * 0.35; });
    crew.forEach((p, n) => { p.visible = stOn && !relocating && !finale && !night; p.position.x = -70 + ((n * 17 + t * (1.5 + (n % 3) * 0.4)) % 140); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });

    // dozers: S11 one dozer, S13/S18 one per module
    dozers.forEach((d, k) => { d.visible = false; cables[k].visible = false; });
    const dz = (k, x) => { const d = dozers[k], m = mods[k]; d.visible = true; const hx = x + spec[k].L / 2 + 9; d.position.set(hx, 0, Z0); d.rotation.y = 0; d.position.y = Math.abs(Math.sin(t * 11 + k)) * 0.08; d.userData.beacon.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 12 + k); setCable(cables[k], [hx - 3.2, 1.2, Z0], [x + spec[k].L / 2 - 0.2, 0.9, Z0]); };
    if (between(t, T0(10), T0(12))) dz(7, mods[7].g.position.x);
    if (relocating || finale) mods.forEach((m, k) => dz(k, m.g.position.x));
    tracks.forEach((tr, j) => { const on = tow11 || relocating || finale; tr.visible = on; if (!on) return; const x1 = relocating || finale ? mods[0].g.position.x : mods[7].g.position.x, x0 = relocating || finale ? -200 : xs[7]; tr.scale.x = Math.max(0.1, x1 - x0); tr.position.set((x0 + x1) / 2, 0.06, Z0 + (j ? 3.4 : -3.4)); });

    // S12 chasm
    const cg = prog(t, T0(12) + 0.4, D(12) - 0.4, ease.out);
    chasm.visible = chasmRim.visible = between(t, T0(12), T0(13));
    chasm.scale.set(240 * Math.max(0.02, cg), 1, 1 + 5 * cg); chasmRim.scale.set(240 * Math.max(0.02, cg), 1, 1.6 + 7 * cg);

    // S15 x-ray of the red module
    const xr = between(t, T0(15), T0(16)) ? prog(t, T0(15) + 0.2, 0.6) : 0;
    if (red.bodyMat.transparent !== (xr > 0)) { red.bodyMat.transparent = xr > 0; red.bodyMat.needsUpdate = true; } red.bodyMat.opacity = 1 - 0.8 * xr; red.bodyMat.depthWrite = xr < 0.5;
    xrayHide.forEach(o => (o.visible = xr < 0.5)); interior.visible = xr > 0.3;
    climber.position.y = 0.5 + 4.6 * clamp01((t - T0(15) - 0.5) / 4.5); climber.position.x = 6.0; climber.rotation.x = Math.sin(t * 6) * 0.15;
    diners.forEach((p, n) => (p.position.y = 0.2 + Math.abs(Math.sin(t * 5 + n * 1.3)) * 0.15));

    // S16 polar night: lit windows, aurora, stars
    mods.forEach(m => (m.winMat.emissiveIntensity = night ? 2.2 : 0));
    aurora.forEach((a, k) => { a.visible = night; auroraTex.offset.x = t * 0.06; a.position.x = -150 + k * 160 + Math.sin(t * 0.7 + k) * 30; a.scale.y = 1 + 0.25 * Math.sin(t * 1.3 + k); });
    stars.visible = night;

    // penguins
    pens.forEach((p, n) => { p.visible = stOn; p.rotation.z = Math.sin(t * 4 + p.userData.ph) * 0.08; p.userData.flippers.forEach(f => (f.rotation.x = f.userData.sd * (0.2 + 0.35 * Math.max(0, Math.sin(t * 6 + p.userData.ph))))); });
    if (between(t, T0(17), T0(18))) pens.forEach(p => { const look = Math.atan2(-(GL.z - p.position.z), GL.x - p.position.x); p.rotation.y = lerp(p.rotation.y, look, 0.2); });

    // Gus: lands among the penguins (S17), lands on the red roof (S19-S20)
    let gOn = false;
    if (between(t, T0(17), T0(18))) {
      gOn = true; const k = prog(t, T0(17) + 0.1, 1.5, ease.out);
      gus.position.set(GL.x + lerp(-22, 0, k), lerp(14, 0, k), GL.z + lerp(10, 0, k)); gus.rotation.y = lerp(-0.3, -2.2, k * k);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.rotation.z = Math.sin(t * 3) * 0.05;
    } else if (t >= T0(19) + 0.8) {
      gOn = true; const k = prog(t, T0(19) + 0.8, 1.7, ease.out);
      const top = red.g.position.clone().add(new THREE.Vector3(2, 4 + 7.5 + 0.35, 2));
      gus.position.set(top.x + lerp(-30, 0, k), top.y + lerp(20, 0, k), top.z + lerp(25, 0, k)); gus.rotation.y = lerp(-0.2, -1.0, k) + (k > 0.98 ? Math.sin(t * 2) * 0.15 : 0);
      gus.userData.flap(t, k < 0.98); gus.scale.setScalar(1.1);
    }
    if (t < T0(19)) gus.scale.setScalar(1.3);
    gus.visible = gOn;
    const pb = pens.slice().sort((a, b) => a.position.distanceTo(GL) - b.position.distanceTo(GL))[1];
    vis(bubPen, t, T0(17) + 2.6, T0(18)); if (bubPen.visible) { bubPen.position.set(pb.position.x, 2.3, pb.position.z); pop(bubPen, t, T0(17) + 2.6); }
    vis(bubNext, t, T0(20) + 0.3, 1e9); if (bubNext.visible) { bubNext.position.copy(gus.position).add(new THREE.Vector3(0.5, 2.0, 0)); pop(bubNext, t, T0(20) + 0.3); }

    // HUD pops
    hudWin.forEach(([o, a, b]) => { o.visible = t >= a && t < b; o.userData.k = o.visible ? prog(t, a, 0.4, ease.back) : 0; });
    if (h8.visible) h8.userData.set(`${Math.min(8, 1 + Math.floor(Math.max(0, t - T0(8) - 0.3) / 0.42))} MODULES`);
    if (hKm.visible) hKm.userData.set(`${Math.round(23 * prog(t, T0(13) + 0.4, D(13) - 0.8, ease.inOut))} km`);
  });

  // ================= camera =================
  const dir = withFollow(new Director(camera));
  const m0leg = [xs[0] + 3.8, 0, Z0 + 3.4], m7leg = [xs[7] + 3.8, 0, Z0 + 3.4];
  // S0 hook: low, fast run across the cracked shelf and out over the ice cliff
  dir.follow(0, (t, u) => { const z = 40 - 300 * u, y = 2.6 + 14 * Math.pow(u, 3); return { pos: [-128 + 10 * u, y, z], look: [-122 + 14 * u, -3 - 14 * u * u, z - 34] }; });
  // S1 huts drop
  dir.add({ t0: T0(1), from: { pos: [HX + 30, 9, HZ + 32], look: [HX, 2, HZ] }, to: { pos: [HX + 12, 4, HZ + 22], look: [HX, 2.5, HZ] }, drift: 0.4 });
  // S2-S3 snow buries the huts (camera rides the rising surface)
  dir.follow(T0(2), (t, u) => { const h = hutSnow.visible ? hutSnow.scale.y : 0; const a = 1.0 - 2.2 * u; return { pos: [HX + Math.sin(a) * (19 - 4 * u), h + 4.8 + 1.0 * u, HZ + Math.cos(a) * (19 - 4 * u)], look: [HX, h + 1.0, HZ] }; });
  // S4 stilts rise
  dir.add({ t0: T0(4), from: { pos: [BX + 34, 3, BZ + 36], look: [BX, 6, BZ] }, to: { pos: [BX + 20, 12, BZ + 24], look: [BX, 9, BZ] }, drift: 0.35 });
  // S5 snow climbs the stilts (low, among the legs)
  dir.follow(T0(5), (t, u) => { const h = stiltSnow.visible ? stiltSnow.scale.y : 0; return { pos: [BX + 16 - 22 * u, h + 1.8, BZ + 13 - 2 * u], look: [BX - 2 * u, h + 2.6, BZ] }; });
  // S6 the shelf cracks with the station on the seaward side
  dir.add({ t0: T0(6), from: { pos: [BX + 34, 16, -18], look: [BX + 4, 0, -50] }, to: { pos: [BX - 6, 10, -26], look: [BX, 2, -66] }, drift: 0.5 });
  // S7 close on a hydraulic leg and ski
  dir.add({ t0: T0(7), from: { pos: [m0leg[0] + 4, 1.1, m0leg[2] + 4.5], look: [m0leg[0], 1.2, m0leg[2]] }, to: { pos: [m0leg[0] + 2.2, 2.2, m0leg[2] + 3.2], look: [m0leg[0], 2.4, m0leg[2]] }, push: 0.05, drift: 0.5 });
  // S8 the train pops in
  dir.add({ t0: T0(8), from: { pos: [xs[0] - 20, 7, Z0 + 26], look: [xs[0] + 8, 5, Z0] }, to: { pos: [xs[7] + 12, 11, Z0 + 34], look: [xs[7] - 14, 5, Z0] }, push: 0.05, drift: 0.1 });
  // S9 legs climb out of the drift
  dir.follow(T0(9), (t, u) => { const M = xs[2], a = 0.9 - 1.1 * u, r = 13 - 4 * u; return { pos: [M + 2 + Math.sin(a) * r, 3.0 + 1.6 * u, Z0 + 2 + Math.cos(a) * r], look: [M + 1.5, 3.0 + 1.3 * u, Z0 + 2] }; });
  // S10-S11 ski close-up, then the dozer tows the end module away
  dir.follow(T0(10), (t, u) => {
    const mx = mods[7].g.position.x;
    if (t < T0(11)) { const v = clamp01((t - T0(10)) / D(10)), a = 1.3 - 2.0 * v; return { pos: [m7leg[0] + Math.sin(a) * 4.6, 1.0 + 0.9 * v, m7leg[2] + Math.cos(a) * 4.6], look: [m7leg[0], 0.8, m7leg[2]] }; }
    const v = clamp01((t - T0(11)) / D(11)); return { pos: [xs[7] + 24 - 6 * v, 2.6 + 2 * v, Z0 + 11], look: [mx + 7, 2.5, Z0] };
  });
  // S12 the chasm grows near the station
  dir.add({ t0: T0(12), from: { pos: [-70, 26, -12], look: [-10, 0, 50] }, to: { pos: [40, 30, -6], look: [10, 0, 52] }, drift: 0.2 });
  // S13 the 23 km tow (follow the convoy from above)
  dir.follow(T0(13), (t, u) => { const cx0 = convoyX(3, 0) + 20 * u; return { pos: [cx0 - 10, 16 - 4 * u, Z0 + 26], look: [cx0 + 22, 1, Z0] }; });
  // S14-S15 along the train and into the red module
  dir.follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(xs[0] - 40, xs[4] - 3, ease.out(u)), lerp(4, 8.5, k), lerp(Z0 + 14, Z0 + 14.5, k)], look: [lerp(xs[0] + 20, xs[4] + 1, k), lerp(5, 7.5, k), Z0] }; });
  // S16 polar night
  dir.add({ t0: T0(16), from: { pos: [xs[1], 2.2, Z0 + 30], look: [xs[4], 12, Z0 - 10] }, to: { pos: [xs[5] + 6, 3.5, Z0 + 24], look: [xs[4], 14, Z0 - 10] }, push: 0.05, drift: 0.2 });
  // S17 Gus and the penguins
  dir.add({ t0: T0(17), from: { pos: [GL.x - 9, 3.2, GL.z + 8], look: [GL.x + 1, 1.2, GL.z - 1] }, to: { pos: [GL.x - 4.5, 1.9, GL.z + 4.5], look: [GL.x + 1, 1.3, GL.z - 1] }, push: 0, drift: 1.1 });
  // S18 the station moves again
  dir.follow(T0(18), (t, u) => { const c = mods[4].g.position.x, a = 0.9 - 1.4 * u; return { pos: [c + Math.sin(a) * 60, 14 + 6 * u, Z0 + Math.cos(a) * 60], look: [c, 4, Z0] }; });
  // S19-S20 golden reveal, ending close on Gus on the red roof
  const gTop = [xs[4] + 2, 4 + 7.5 + 0.35, Z0 + 2];
  dir.add({ t0: T0(19), from: { pos: [xs[4] - 75, 22, Z0 + 85], look: [xs[4], 6, Z0] }, to: { pos: [gTop[0] + 9, gTop[1] + 3.2, gTop[2] + 9], look: [gTop[0], gTop[1] + 1, gTop[2]] }, ease: ease.inOut, push: 0, drift: 0.35 });

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(7), at(/^[Ee]ight/, T0(8) + 1), at(/2012/, null), at(/2016/, null), at(/^23/, null), T0(14), at(/55/, null), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD placement + band guard for bubbles + snow/drift around the camera (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, asp = bs.x / bs.y;
      let want = frac * 2 * half; if (want * asp > 1.7 * half) want = 1.7 * half / asp;
      want *= Math.max(0.001, o.userData.k); o.scale.set(want * asp, want, 1);
    }
    bubs.forEach(b => { if (b.visible) bandGuard(camera, b); });
    const night = isNight(t), indoor = between(t, T0(15) + 0.8, T0(16));
    snow.visible = !indoor; snow.userData.update(t, camera.position, night ? 19 : 15, 3.5);
    snow.material.size = camera.position.y > 25 ? 0.5 : 0.36;
    drift.position.set(camera.position.x, 0.35, camera.position.z);
    driftTex.offset.set(camera.position.x / 300 * 14 + t * 1.6, -camera.position.z / 300 * 14 + t * 0.2);
    drift.material.opacity = night ? 0.35 : 0.75;
    return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hudWin.forEach(([o, a]) => sfx.push({ t: a, type: 'pop' }));
  huts.forEach((h, n) => sfx.push({ t: T0(1) + 0.75 + n * 0.45, type: 'thud' }));
  sfx.push({ t: T0(3) + 2.0, type: 'thud' }, { t: T0(6) + 0.8, type: 'thud' }, { t: T0(17) + 2.6, type: 'pop' }, { t: T0(20) + 0.3, type: 'pop' }, { t: T0(6) + 2.2, type: 'pop' }, { t: T0(7) + 0.2, type: 'ding' }, { t: T0(19) + 0.6, type: 'ding' });

  // framing checks
  scene.updateMatrixWorld(true);
  const occ = []; station.traverse(o => o.isMesh && occ.push(o));
  [[[GL.x - 4.5, 1.9, GL.z + 4.5], [GL.x, 1.0, GL.z]], [[m0leg[0] + 2.2, 2.2, m0leg[2] + 3.2], [m0leg[0], 2.4, m0leg[2]]]].forEach(([a, b], n) => { if (!kit.isClear(occ, a, b, 1)) console.error(`halley: shot check ${n} blocked`); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

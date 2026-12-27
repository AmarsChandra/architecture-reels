// The Eden Project biomes (Cornwall) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, renderer, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const P = style.PALETTE;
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
  if (renderer) renderer.localClippingEnabled = true;

  // ---------------- terrain: the clay pit ----------------
  const DEP = 45;
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const hAt = (x, z) => -DEP * (1 - sm(95, 175, Math.hypot(x, z * 1.25)));
  const r0 = rng(13);
  const clayTex = cvTex(128, 128, g => { g.fillStyle = '#ddd6c6'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 500; n++) { g.fillStyle = r0() < 0.5 ? '#b9ad94' : '#f2ede2'; g.fillRect(r0() * 128, r0() * 128, 4, 3); } g.strokeStyle = 'rgba(160,140,110,0.4)'; for (let y = 6; y < 128; y += 18) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x < 128; x += 16) g.lineTo(x, y + Math.sin(x * 0.2 + y) * 3); g.stroke(); } });
  clayTex.repeat.set(140, 140);
  const tg = new THREE.PlaneGeometry(1400, 1400, 140, 140); tg.rotateX(-Math.PI / 2);
  const cols = []; { const p = tg.attributes.position; const cA = new THREE.Color(0x86b25a), cB = new THREE.Color(0xffffff); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = hAt(x, z); p.setY(i, y); const k = sm(-6, -1, y); const c = cB.clone().lerp(cA, k); cols.push(c.r, c.g, c.b); } tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals(); }
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: clayTex, vertexColors: true, roughness: 0.95 })); terrain.receiveShadow = true; scene.add(terrain);
  // terraces / paths in the pit and a lake on the floor
  for (let k = 0; k < 4; k++) { const r = 110 + k * 16; const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 2.2, 80, 1, Math.PI * 0.15, Math.PI * 0.7), kit.mat(0xb9a98a)); m.rotation.x = -Math.PI / 2; m.scale.set(1, 1 / 1.25, 1); m.position.y = hAt(r + 1, 0) + 0.3; scene.add(m); }
  const lake = new THREE.Mesh(new THREE.CircleGeometry(26, 32), kit.mat(0x6aa8a0, { roughness: 0.2 })); lake.rotation.x = -Math.PI / 2; lake.position.set(10, -DEP + 0.15, 40); scene.add(lake);
  { const geo = new THREE.DodecahedronGeometry(1, 0), im = new THREE.InstancedMesh(geo, kit.mat(0x9c8f78), 500), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let n = 0; n < 500; n++) { const a = r0() * Math.PI * 2, r = Math.sqrt(r0()) * 150; const x = Math.sin(a) * r, z = Math.cos(a) * r / 1.25, sc = Math.hypot(x - 60, z - 60) < 16 ? 0.001 : 0.6 + r0() * 2.2; q.setFromEuler(new THREE.Euler(r0() * 3, r0() * 3, 0)); m4.compose(new THREE.Vector3(x, hAt(x, z), z), q, new THREE.Vector3(sc, sc * 0.7, sc)); im.setMatrixAt(n, m4); } im.castShadow = true; im.receiveShadow = true; scene.add(im); }
  const rimTrees = []; for (let n = 0; n < 120; n++) { const a = r0() * Math.PI * 2, r = 185 + r0() * 90; const x = Math.sin(a) * r, z = Math.cos(a) * r / 1.25; if (Math.abs(x) < 45 && z > 0) continue; rimTrees.push(kit.tree(scene, [x, hAt(x, z), z], 2.6 + r0() * 1.6)); }
  kit.city(scene, [-900, -900, 900, -330], { seed: 51, minH: 6, maxH: 14, cell: 22, fill: 0.5 });
  const client = kit.person(scene, [0, 0, 175], 1.1);
  const cBub = kit.bubble(scene, 'Plants from everywhere!', [0, 2.6, 175], 1.4); cBub.visible = false;
  const diggers = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [4, 2.4, 2.6], 0xf2c230, [0, 0.4, 0]); kit.box(g, [1.8, 1.6, 2.2], 0x333333, [1, 2.8, 0]); for (const dz of [-1.4, 1.4]) kit.box(g, [4.4, 0.8, 0.5], 0x222222, [0, 0, dz]); diggers.push({ g, a: n * 1.6, r: 40 + n * 12 }); }

  // ---------------- S1-S3: the train-shed design ----------------
  const shed = new THREE.Group(); shed.position.set(-10, hAt(-10, -70), -70); scene.add(shed); shed.visible = false;
  { const glass = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 150, 32, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, roughness: 0.1 })); glass.rotation.z = Math.PI / 2; shed.add(glass);
    for (let x = -75; x <= 75; x += 10) { const r = new THREE.Mesh(new THREE.TorusGeometry(26, 0.5, 6, 32, Math.PI), kit.mat(0x6a7680)); r.rotation.y = Math.PI / 2; r.position.x = x; shed.add(r); } }
  const heaves = []; for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xcfc6b2)); const x = -70 + n * 26; m.position.set(x, hAt(x, -70) - 12, -70 + (n % 2 ? 10 : -10)); scene.add(m); heaves.push({ m, x, ph: n }); }
  const lblFit = kit.label(scene, "DOESN'T FIT!", [-10, 10, -60], 9, { color: '#ff4a2e', stroke: '#ffffff' }); lblFit.visible = false;

  // ---------------- biomes ----------------
  const DOMES = [ // x, z, R, H
    { x: -78, z: -62, R: 32, H: 34 }, { x: -24, z: -72, R: 50, H: 55 }, { x: 30, z: -66, R: 38, H: 40 }, { x: 70, z: -56, R: 26, H: 28 },
    { x: 112, z: -14, R: 22, H: 23 }, { x: 134, z: 12, R: 18, H: 19 },
  ].map(d => ({ ...d, base: hAt(d.x, d.z) }));
  const MAIN = DOMES[1];
  const hexTex = (lines, fill) => cvTex(256, 256, g => { g.clearRect(0, 0, 256, 256); if (fill) { g.fillStyle = fill; g.fillRect(0, 0, 256, 256); } const s = 32, hh = s * Math.sqrt(3); g.strokeStyle = lines; g.lineWidth = 5; for (let row = -1; row < 6; row++) for (let col = -1; col < 6; col++) { const cx = col * s * 1.5, cy = row * hh + (col % 2 ? hh / 2 : 0); g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); } g.stroke(); } });
  const frameTex = hexTex('#8a949c', null); frameTex.repeat.set(10, 5);
  const pillowTex = hexTex('rgba(255,255,255,0.9)', 'rgba(210,235,245,1)'); pillowTex.repeat.set(10, 5);
  const clipP = new THREE.Plane(new THREE.Vector3(0, -1, 0), -100);  // pillows fill from the bottom up: show y < constant
  const frameMat = new THREE.MeshStandardMaterial({ map: frameTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.4 });
  const pillowMat = new THREE.MeshStandardMaterial({ map: pillowTex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.15, metalness: 0.05, clippingPlanes: [clipP], depthWrite: false });
  const bubbleTex = cvTex(128, 128, g => { const grd = g.createLinearGradient(0, 0, 128, 128); ['#ff9ad5', '#9ad5ff', '#b8ff9a', '#ffe79a', '#ff9ad5'].forEach((c, i) => grd.addColorStop(i / 4, c)); g.fillStyle = grd; g.fillRect(0, 0, 128, 128); });
  const bubbleMat = new THREE.MeshStandardMaterial({ map: bubbleTex, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const domes = DOMES.map((d, i) => {
    const g = new THREE.Group(); g.position.set(d.x, d.base + d.H - d.R, d.z); scene.add(g);
    const geo = new THREE.SphereGeometry(d.R, 48, 32);
    const bub = new THREE.Mesh(geo, bubbleMat); g.add(bub);
    const fr = new THREE.Mesh(geo, frameMat); fr.scale.setScalar(1.004); g.add(fr);
    const pl = new THREE.Mesh(geo, pillowMat); g.add(pl);
    return { ...d, g, bub, fr, pl, i };
  });
  // the rainforest inside the main dome (S12) + scaffolding (S13)
  const jungle = new THREE.Group(); scene.add(jungle); jungle.visible = false;
  const palms = []; for (let n = 0; n < 34; n++) { const a = r0() * Math.PI * 2, r = r0() * MAIN.R * 0.65; if (r > 8 && r < 24) continue; const x = MAIN.x + Math.sin(a) * r, z = MAIN.z + Math.cos(a) * r * 0.8; const g = new THREE.Group(); g.position.set(x, MAIN.base, z); jungle.add(g); const h = 8 + r0() * 22; kit.rod(g, [0, 0, 0], [0, h, 0], 0.5, 0x7a5a3a); for (let k = 0; k < 6; k++) { const leaf = kit.box(g, [7, 0.3, 1.8], [0x2f8a3a, 0x3fa04a, 0x5ab84e][k % 3], [0, 0, 0], { center: true }); leaf.position.set(Math.cos(k) * 3, h, Math.sin(k) * 3); leaf.rotation.set(0, -k, -0.35); } palms.push({ g, h }); }
  const RX = MAIN.x - 22, RZ = MAIN.z + 47;
  const lbl55 = kit.label(scene, '55 m', [RX - 7, MAIN.base + 30, RZ], 9, { color: '#ffd84a' }); lbl55.visible = false;
  const dim = new THREE.Group(); scene.add(dim); dim.visible = false; kit.rod(dim, [RX, MAIN.base, RZ], [RX, MAIN.base + MAIN.H, RZ], 0.5, 0xffd84a); kit.rod(dim, [MAIN.x, MAIN.base + MAIN.H, MAIN.z], [RX + 2, MAIN.base + MAIN.H, RZ], 0.5, 0xffd84a);
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  { const geo = new THREE.BoxGeometry(0.25, 6, 0.25), mat = kit.mat(0xc8b070); const pts = []; for (let x = -MAIN.R; x <= MAIN.R; x += 6) for (let z = -MAIN.R; z <= MAIN.R; z += 6) for (let y = 0; y < MAIN.H; y += 6) { const cy = MAIN.base + MAIN.H - MAIN.R; if (Math.hypot(x, y + MAIN.base - cy, z) < MAIN.R - 1.5) pts.push([MAIN.x + x, MAIN.base + y + 3, MAIN.z + z]); }
    const im = new THREE.InstancedMesh(geo, mat, pts.length * 3); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
    for (const [x, y, z] of pts) { m4.makeTranslation(x, y, z); im.setMatrixAt(n++, m4); m4.compose(new THREE.Vector3(x, y + 3, z + 3), q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(n++, m4); m4.compose(new THREE.Vector3(x + 3, y + 3, z), q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(n++, m4); }
    im.count = n; scaff.add(im); scaff.userData.pts = pts.length; }
  const lbl230 = kit.label(scene, '230 MILES', [MAIN.x, MAIN.base + MAIN.H + 12, MAIN.z + 10], 11, { color: '#ffd84a' }); lbl230.visible = false;
  const lblScaf = kit.label(scene, 'OF SCAFFOLDING!', [MAIN.x, MAIN.base + MAIN.H + 12, MAIN.z + 10], 7.5); lblScaf.visible = false;
  // glass panes on a scale (S7)
  const SCP = new THREE.Vector3(60, hAt(60, 60), 60);
  const scale = new THREE.Group(); scale.position.copy(SCP); scene.add(scale); scale.visible = false;
  kit.box(scale, [8, 1, 8], 0x555a60, [0, 0, 0]); const needle = kit.box(scale, [0.3, 4, 0.3], 0xe6392f, [0, 1, 4.2]);
  const panes = []; for (let n = 0; n < 10; n++) { const m = kit.box(scale, [7, 0.4, 7], 0xbfe6ff, [0, 1 + n * 0.45, 0], { transparent: true, opacity: 0.6 }); m.visible = false; panes.push(m); }
  const lblHeavy = kit.label(scene, 'TOO HEAVY!', [SCP.x, SCP.y + 12, SCP.z], 4, { color: '#ff4a2e', stroke: '#ffffff' }); lblHeavy.visible = false;
  const lblBub = kit.label(scene, 'SOAP BUBBLES', [-20, 40, -40], 9, { color: '#9ad5ff' }); lblBub.visible = false;
  const lblHex = kit.label(scene, 'HEXAGONS + PENTAGONS', [MAIN.x, MAIN.base + MAIN.H + 10, MAIN.z + 12], 6); lblHex.visible = false;
  const lblAir = kit.label(scene, 'AIR PILLOWS', [MAIN.x, MAIN.base + MAIN.H + 10, MAIN.z + 12], 8, { color: '#9ad5ff' }); lblAir.visible = false;
  const crowd = kit.crowd(scene, 60, [-60, 30, 80, 70], 0, 15); crowd.forEach(p => { p.position.y = hAt(p.position.x, p.position.z); p.visible = false; });
  const lbl2001 = kit.label(scene, 'OPENED 2001', [0, 20, 0], 9, { color: '#ffd84a' }); lbl2001.visible = false;
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const hot = kit.bubble(scene, 'Hot... sticky... help', [0, 0, 0], 1.6); hot.visible = false;
  const drops = []; for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 4), kit.mat(0x7ac8ff)); m.visible = false; scene.add(m); drops.push(m); }
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(MAIN.x, MAIN.base + MAIN.H + 20, MAIN.z + 14);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.8, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [2.4, 7, 0.2], 0x3cb35a, [-1.8, 5.2, -0.2]); kit.box(medal, [2.4, 7, 0.2], 0xffffff, [1.8, 5.2, -0.2]); }
  const lblPit = kit.label(scene, 'FROM PIT TO PARADISE', [MAIN.x, MAIN.base + MAIN.H + 38, MAIN.z + 14], 10, { color: '#ffd84a' }); lblPit.visible = false;
  const title = kit.label(scene, 'THE EDEN PROJECT', [MAIN.x + 10, MAIN.base + MAIN.H + 30, MAIN.z + 10], 15); title.visible = false;
  const sub = kit.label(scene, 'Cornwall · 2001', [MAIN.x + 10, MAIN.base + MAIN.H + 19, MAIN.z + 10], 7.5); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const GTOP = new THREE.Vector3(MAIN.x, MAIN.base + MAIN.H + 0.2, MAIN.z);
  const GIN = new THREE.Vector3(MAIN.x + 8, MAIN.base + 14, MAIN.z + 18);
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    show(cBub, t, 0.5, T0(1)); client.rotation.y = Math.PI + Math.sin(t * 3) * 0.3;
    diggers.forEach(d => { const a = d.a + t * 0.25; const x = Math.sin(a) * d.r, z = 40 + Math.cos(a) * d.r * 0.6; d.g.position.set(x, hAt(x, z), z); d.g.rotation.y = a + Math.PI / 2; d.g.visible = t < T0(5); });
    // S1-S3
    show(shed, t, T0(1) + 0.3, T0(5));
    const heave = t >= T0(3) && t < T0(5);
    heaves.forEach(h => { h.m.position.y = hAt(h.x, -70) - 12 + (heave ? 6 + Math.sin((t - T0(3)) * 4 + h.ph) * 4 : 0); h.m.visible = heave; });
    if (shed.visible) { shed.rotation.z = heave ? Math.sin((t - T0(3)) * 3) * 0.06 : 0; shed.rotation.x = heave ? Math.sin((t - T0(3)) * 2.3) * 0.04 : 0; }
    show(lblFit, t, T0(3) + 1.6, T0(5));
    // S5-S6 bubbles drift down and settle; S9 frame; S10 pillows
    domes.forEach((d, i) => {
      const ta = T0(5) + 0.4 + i * 0.35;
      const settle = prog(t, ta, 1.6, ease.out);
      d.g.visible = t >= ta;
      const restY = d.base + d.H - d.R;
      d.g.position.y = restY + (1 - settle) * 90 + Math.sin(t * 1.3 + i) * (1 - settle) * 3;
      const squish = t < T0(9) ? 1 + Math.sin(t * 3 + i) * 0.015 : 1;
      d.g.scale.set(squish, 1 / squish, squish);
      const frameK = prog(t, T0(9) + 0.3 + i * 0.25, 1.0, ease.out);
      d.fr.visible = t >= T0(9) + 0.3 + i * 0.25; d.fr.scale.setScalar(1.004 * Math.max(0.01, frameK));
      d.bub.visible = t < T0(9) + 0.8 + i * 0.25;
      d.pl.visible = t >= T0(10);
    });
    clipP.constant = lerp(-48, 40, prog(t, T0(10) + 0.3, D(10) * 0.75, ease.inOut));
    show(lblBub, t, T0(5) + 1.0, T0(6) + 0.5);
    // S7 glass panes pile onto the scale
    scale.visible = t >= T0(7) && t < T0(8) + 0.3;
    panes.forEach((m, n) => { m.visible = t >= T0(7) + 0.4 + n * 0.18; });
    needle.rotation.x = -Math.min(1.4, (t - T0(7)) * 0.6) * (scale.visible ? 1 : 0) + Math.sin(t * 20) * 0.04;
    show(lblHeavy, t, T0(7) + 1.8, T0(8) + 0.3);
    show(lblHex, t, T0(9) + 1.0, T0(10)); show(lblAir, t, T0(10) + 1.4, T0(11));
    // S12 jungle + 55 m
    pillowMat.opacity = t >= T0(12) && t < T0(13) ? 0.3 : 0.72;
    jungle.visible = t >= T0(12);
    palms.forEach((p, n) => { const ta = T0(12) + 0.3 + n * 0.06; p.g.visible = t >= ta; if (p.g.visible) p.g.scale.setScalar(Math.max(0.01, prog(t, ta, 0.5, ease.back))); p.g.rotation.z = Math.sin(t * 0.8 + n) * 0.02; });
    vis(dim, t, (at(/^fifty|^55/, T0(12)) ?? T0(12) + 1) - 0.1, T0(13)); show(lbl55, t, at(/^fifty|^55/, T0(12)) ?? T0(12) + 1, T0(13));
    // S13 scaffold
    scaff.visible = t >= T0(13) + 0.3 && t < T0(14); if (scaff.visible) { const k = prog(t, T0(13) + 0.3, D(13) * 0.6, ease.out); scaff.scale.set(1, Math.max(0.01, k), 1); scaff.position.y = (1 - k) * MAIN.base; }
    const tScaf = at(/^scaffold/, T0(13)) ?? T0(13) + 3.5; show(lbl230, t, at(/^two|^230|hundred/, T0(13)) ?? T0(13) + 2, tScaf); show(lblScaf, t, (at(/^scaffold/, T0(13)) ?? T0(13) + 3.5), T0(14));
    // S14 opening
    crowd.forEach((p, n) => { p.visible = t >= T0(14); if (p.visible) { p.position.x += Math.sin(n) * 0.02; p.position.y = hAt(p.position.x, p.position.z) + Math.abs(Math.sin(t * 7 + n)) * 0.12; } });
    show(lbl2001, t, at(/^2001/, T0(14)) ?? T0(14) + 1, T0(15)); lbl2001.position.set(MAIN.x + 10, MAIN.base + MAIN.H + 10, MAIN.z + 30);
    // Gus
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const u = prog(t, T0(15), D(15) * 0.45, ease.out); gus.position.copy(GIN).add(new THREE.Vector3(0, (1 - u) * 20, (1 - u) * 30)); gus.rotation.set(0, Math.PI * 0.15, 0); gus.userData.flap(t, u < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(GTOP); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    drops.forEach((m, n) => { m.visible = t >= T0(15) + D(15) * 0.45 && t < T0(16); if (m.visible) { const f = ((t * 1.2 + n / 6) % 1); m.position.set(gus.position.x + Math.sin(n * 2) * 0.6, gus.position.y + 1.2 - f * 2, gus.position.z + Math.cos(n * 2) * 0.6); } });
    hot.position.set(gus.position.x, gus.position.y + 2.2, gus.position.z); show(hot, t, T0(15) + D(15) * 0.5, T0(16));
    next.position.set(gus.position.x, gus.position.y + 2.2, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(medal, t, T0(16) + 0.6, T0(17)); if (medal.visible) medal.scale.multiplyScalar(1.8); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblPit, t, T0(16) + 1.6, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const C = [MAIN.x + 10, MAIN.base + 20, MAIN.z + 10];
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-150, 7, k), lerp(45, 3.5, k), lerp(110, 184, k)], look: [lerp(20, 0, k), lerp(-42, 1.6, k), lerp(-10, 175, k)] }; })
    .add({ t0: T0(1), orbit: { center: [-10, -DEP, -70], radius: 125, radius2: 95, height: 40, height2: 28, a0: 1.3, a1: -0.5, lookY: 12 }, push: 0 })
    .follow(T0(2), (t, u) => { const k = ease.out(u); return { pos: [lerp(70, 30, k), lerp(-26, -30, k), lerp(-10, 15, k)], look: [-10, -25, -70] }; })
    .follow(T0(3), (t, u) => { const a = 0.7 - 1.4 * u; return { pos: [-10 + Math.sin(a) * 110, -18 + Math.sin(t * 9) * 0.6, -70 + Math.cos(a) * 110], look: [-10, -25, -70] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(140, 60, k), lerp(30, 20, k), lerp(90, 130, k)], look: [0, -25, -50] }; })
    .follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-90, 60, k), lerp(10, -20, k), lerp(70, 60, k)], look: [lerp(-60, 20, k), lerp(25, -20, k), -50] }; })
    .add({ t0: T0(6), orbit: { center: [20, -DEP, -50], radius: 140, radius2: 105, height: 70, height2: 40, a0: -1.0, a1: 0.7, lookY: 10 }, push: 0 })
    .follow(T0(7), (t, u) => { const a = -1.0 + 2.0 * u; return { pos: [SCP.x + Math.sin(a) * 16, SCP.y + 7, SCP.z + Math.cos(a) * 16], look: [SCP.x, SCP.y + 3, SCP.z] }; })
    .follow(T0(8), (t, u) => { const k = ease.out(u); return { pos: [lerp(110, 50, k), lerp(0, -14, k), lerp(40, 70, k)], look: [C[0], C[1], C[2]] }; })
    .add({ t0: T0(9), orbit: { center: [MAIN.x, MAIN.base, MAIN.z], radius: 120, radius2: 90, height: 30, height2: 50, a0: 0.9, a1: -0.4, lookY: 30 }, push: 0 })
    .follow(T0(10), (t, u) => { const a = -0.5 + 1.0 * u; return { pos: [MAIN.x + Math.sin(a) * 80, MAIN.base + lerp(10, 40, u), MAIN.z + Math.cos(a) * 80], look: [MAIN.x, MAIN.base + lerp(16, 40, u), MAIN.z] }; })
    .add({ t0: T0(11), from: { pos: [-120, 10, 120], look: [C[0], C[1], C[2]] }, to: { pos: [-104, 8, 104], look: [C[0], C[1], C[2]] }, push: 0 })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u), a = 0.12 - 0.5 * u; return { pos: [MAIN.x + Math.sin(a) * 108, MAIN.base + lerp(4, 30, k), MAIN.z + Math.cos(a) * 108], look: [MAIN.x, MAIN.base + lerp(14, 34, k), MAIN.z] }; })
    .add({ t0: T0(13), orbit: { center: [MAIN.x, MAIN.base, MAIN.z], radius: 100, radius2: 76, height: 40, height2: 30, a0: -0.7, a1: 0.5, lookY: 34 }, push: 0 })
    .follow(T0(14), (t, u) => { const x = lerp(-60, 70, u); return { pos: [x, hAt(x, 80) + 6, 80], look: [x * 0.5, -20, -50] }; })
    .follow(T0(15), (t, u) => { const p = gus.position; const a = 0.4 + 1.2 * u; return { pos: [p.x + Math.sin(a) * 8, p.y + 2.5, p.z + Math.cos(a) * 8], look: [p.x, p.y + 0.6, p.z] }; })
    .add({ t0: T0(16), orbit: { center: [MAIN.x + 20, MAIN.base, MAIN.z], radius: 140, radius2: 120, height: 50, height2: 64, a0: -0.8, a1: 0.5, lookY: 50 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [MAIN.x + 20, MAIN.base, MAIN.z], radius: 150, radius2: 135, height: 40, height2: 50, a0: 0.6, a1: -0.4, lookY: 54 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [GTOP.x, GTOP.y, GTOP.z], radius: 7, radius2: 5, height: 2.4, height2: 1.8, a0: 0.4, a1: 2.8, lookY: 1.0 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(11), at(/^fifty|^55/, T0(12)), at(/^two|^230/, T0(13)), at(/^2001/, T0(14)), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(3) + 1.6, T0(5) + 1.0, T0(7) + 1.8, T0(9) + 1.0, T0(10) + 1.4, T0(15) + D(15) * 0.5, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.2, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

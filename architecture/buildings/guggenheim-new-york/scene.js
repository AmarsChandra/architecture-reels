// Solomon R. Guggenheim Museum, New York — scene + shot list. One block per script sentence.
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
  const r0 = rng(59);

  // ---------------- Upper East Side + Central Park ----------------
  const paveTex = cvTex(64, 64, g => { g.fillStyle = '#cfcac0'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#bdb8ae'; g.lineWidth = 2; g.strokeRect(0, 0, 32, 32); g.strokeRect(32, 32, 32, 32); });
  paveTex.repeat.set(200, 200);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const ave = new THREE.Mesh(new THREE.PlaneGeometry(18, 1600), new THREE.MeshStandardMaterial({ map: cvTex(64, 128, g => { g.fillStyle = '#4e5054'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#f2c230'; g.fillRect(30, 0, 2, 60); }), roughness: 0.9 })); ave.material.map.repeat.set(1, 120); ave.rotation.x = -Math.PI / 2; ave.position.set(36, 0.04, 0); scene.add(ave);
  const park = new THREE.Mesh(new THREE.PlaneGeometry(600, 1600), new THREE.MeshStandardMaterial({ color: 0x6fa84a, roughness: 1 })); park.rotation.x = -Math.PI / 2; park.position.set(350, 0.03, 0); scene.add(park);
  for (let n = 0; n < 260; n++) { const x = 52 + r0() * 400, z = (r0() - 0.5) * 900; kit.tree(scene, [x, 0, z], 4 + r0() * 3); }
  kit.box(scene, [1.2, 1.2, 1600], 0x8a8478, [49, 0, 0]);
  const yellow = []; for (let n = 0; n < 12; n++) { const lane = n % 2; const c = kit.car(scene, [lane ? 33 : 39, 0, 0], n % 3 ? 0xf2c230 : [0xd23c3c, 0x2e6fd8, 0xffffff][n % 3], lane ? -Math.PI / 2 : Math.PI / 2); c.userData = { z0: -400 + n * 70, sp: lane ? 22 : -22 }; yellow.push(c); }
  // boxy apartment blocks: north + south + behind
  const aptM = c => new THREE.MeshStandardMaterial({ map: cvTex(64, 128, g => { g.fillStyle = c; g.fillRect(0, 0, 64, 128); for (let y = 4; y < 128; y += 10) for (let x = 4; x < 64; x += 10) { g.fillStyle = '#3a4048'; g.fillRect(x, y, 6, 6); } }), roughness: 0.85 });
  const aptMs = [aptM('#c8b49a'), aptM('#b8a088'), aptM('#d4c6b0'), aptM('#a89078')]; aptMs.forEach(m => m.map.repeat.set(3, 6));
  const apts = [];
  const APT = (w, h, d, x, z, k) => { const b = kit.box(scene, [w, h, d], 0, [x, 0, z], { material: aptMs[k % 4] }); apts.push(b); return b; };
  APT(40, 52, 30, 4, -52, 0); APT(40, 44, 30, 4, 52, 1); APT(30, 60, 30, 6, -88, 2); APT(30, 48, 30, 6, 88, 3);
  for (let k = 0; k < 18; k++) APT(30, 30 + r0() * 50, 28, -48 - (k % 3) * 34, -150 + Math.floor(k / 3) * 56, k);
  for (let k = 0; k < 10; k++) APT(30, 40 + r0() * 40, 28, 6, -260 + k * 56 + (k > 4 ? 140 : 0), k + 1);
  // ---------------- S0 collector ----------------
  const collector = kit.person(scene, [28, 0, 14], 1.05);
  const easel = new THREE.Group(); easel.position.set(25, 0, 14); scene.add(easel);
  kit.rod(easel, [0, 0, 0.6], [0, 2.4, 0], 0.05, 0x8a5a32); kit.rod(easel, [-0.6, 0, -0.4], [0, 2.4, 0], 0.05, 0x8a5a32); kit.rod(easel, [0.6, 0, -0.4], [0, 2.4, 0], 0.05, 0x8a5a32);
  const artTex = cvTex(128, 96, g => { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, 128, 96); const cs = ['#d23c3c', '#2e6fd8', '#f2c230', '#1a1a1a', '#3aa05a']; for (let n = 0; n < 14; n++) { g.fillStyle = cs[n % 5]; g.beginPath(); g.arc(r0() * 128, r0() * 96, 6 + r0() * 16, 0, 7); g.fill(); } g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; for (let n = 0; n < 5; n++) { g.beginPath(); g.moveTo(r0() * 128, r0() * 96); g.lineTo(r0() * 128, r0() * 96); g.stroke(); } });
  const canvasArt = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ map: artTex })); canvasArt.position.set(0, 2.0, 0.25); canvasArt.rotation.x = -0.2; easel.add(canvasArt);
  const wildBub = kit.bubble(scene, 'Make it WILD!', [28, 3.2, 14], 1.1); wildBub.visible = false;
  // ---------------- S1-S3 box museum maze ----------------
  const boxM = new THREE.Group(); scene.add(boxM); boxM.visible = false;
  const boxShell = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.85, transparent: true, opacity: 1 });
  kit.box(boxM, [34, 14, 34], 0, [0, 0, 0], { material: boxShell }); for (let k = 0; k < 6; k++) kit.box(boxM, [1.2, 10, 1.2], 0xe8e2d4, [-12 + k * 4.8, 0, 17.2]);
  const maze = new THREE.Group(); boxM.add(maze); maze.visible = false;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { if (r0() < 0.5) kit.box(maze, [4.6, 3, 0.3], 0xf2ead6, [-14 + i * 4.6, 0.2, -14 + j * 4.6]); else kit.box(maze, [0.3, 3, 4.6], 0xf2ead6, [-14 + i * 4.6, 0.2, -14 + j * 4.6]); }
  const lost = kit.crowd(maze, 14, [-13, -13, 13, 13], 0.2, 17);
  const lblLost = kit.label(scene, 'LOST!', [0, 20, 0], 3, { color: '#ff4a2e', stroke: '#ffffff' }); lblLost.visible = false;
  const ouch = kit.bubble(scene, 'My feet...', [6, 6, 6], 1.4); ouch.visible = false;
  // ---------------- the spiral ----------------
  const LV = 6, LH = 4.4, R0 = 13.5, RG = 1.05; // level height, base radius, widening per level
  const gugg = new THREE.Group(); gugg.position.set(0, 0, 0); scene.add(gugg); gugg.visible = false;
  const shellM = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.5, transparent: true, opacity: 1, side: THREE.DoubleSide, emissive: 0xffe8c0, emissiveIntensity: 0 });
  const gapM = new THREE.MeshStandardMaterial({ color: 0x5a6068, roughness: 0.3, emissive: 0xffd8a0, emissiveIntensity: 0, transparent: true, opacity: 1 });
  const bands = [], gaps = [];
  for (let i = 0; i < LV; i++) { const r = R0 + i * RG, y = 1.8 + i * LH;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r + RG * 0.6, r, LH - 1.0, 64, 1, true), shellM); band.position.y = y + (LH - 1.0) / 2; band.castShadow = true; gugg.add(band); bands.push(band);
    const gap = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.6, r - 0.6, 1.0, 64, 1, true), gapM); gap.position.y = y + LH - 0.5; gugg.add(gap); gaps.push(gap); }
  const TOPY = 1.8 + LV * LH;
  // base + low wing + small rotunda (the "monitor")
  const base = kit.box(gugg, [56, 1.8, 30], 0, [-6, 0, 2], { material: shellM });
  const wing = kit.box(gugg, [22, 9, 18], 0, [-26, 0, -4], { material: shellM });
  const mon = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7, 9, 40, 1, true), shellM); mon.position.set(-26, 5.5, 14); gugg.add(mon);
  // skylight dome
  const domeM = new THREE.MeshStandardMaterial({ color: 0x9ac4e0, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.75, emissive: 0xfff2c0, emissiveIntensity: 0 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R0 + LV * RG - 1, 48, 12, 0, Math.PI * 2, 0, 0.42), domeM); dome.position.y = TOPY - (R0 + LV * RG - 1) * Math.cos(0.42) + 0.2; gugg.add(dome);
  const ribs = new THREE.Group(); gugg.add(ribs); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const R = R0 + LV * RG - 1; kit.rod(ribs, [0, TOPY + 1.7, 0], [Math.sin(a) * R * Math.sin(0.42), TOPY + 0.2, Math.cos(a) * R * Math.sin(0.42)], 0.14, 0xe8e8e8); }
  // the interior helix ramp
  const helix = new THREE.Group(); gugg.add(helix); helix.visible = false;
  const TURN = LV; const RAMP = th => { const y = 1.8 + th / (Math.PI * 2) * LH; const r = R0 - 2.6 + (y / LH) * RG; return { y, r }; };
  { const N = 600, pos = [], idx = []; for (let i = 0; i <= N; i++) { const th = i / N * TURN * Math.PI * 2; const { y, r } = RAMP(th); for (const dr of [-3.4, 0]) pos.push(Math.sin(th) * (r + dr), y, Math.cos(th) * (r + dr)); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const ramp = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf2ece0, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xffe8c0, emissiveIntensity: 0.15 })); helix.add(ramp);
    const pts = []; for (let i = 0; i <= 300; i++) { const th = i / 300 * TURN * Math.PI * 2; const { y, r } = RAMP(th); pts.push(new THREE.Vector3(Math.sin(th) * (r - 3.4), y + 0.6, Math.cos(th) * (r - 3.4))); }
    helix.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.35, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }))); }
  // paintings along the outer wall of the ramp + light strips
  const paintings = []; const artCols = ['#d23c3c', '#2e6fd8', '#f2c230', '#3aa05a', '#8a3ad2', '#ff8a3a'];
  for (let k = 0; k < 54; k++) { const th = (k + 0.5) / 54 * TURN * Math.PI * 2; const { y, r } = RAMP(th); const tx = cvTex(48, 36, g => { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, 48, 36); for (let n = 0; n < 5; n++) { g.fillStyle = artCols[(k + n) % 6]; g.fillRect(r0() * 40, r0() * 28, 6 + r0() * 14, 6 + r0() * 10); } });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); p.position.set(Math.sin(th) * (r - 0.15), y + 1.8, Math.cos(th) * (r - 0.15)); p.lookAt(0, y + 1.8, 0); p.userData.th = th; helix.add(p); paintings.push(p); }
  const strips = new THREE.Group(); helix.add(strips); strips.visible = false;
  { const pts = []; for (let i = 0; i <= 300; i++) { const th = i / 300 * TURN * Math.PI * 2; const { y, r } = RAMP(th); pts.push(new THREE.Vector3(Math.sin(th) * (r - 0.3), y + 3.3, Math.cos(th) * (r - 0.3))); } strips.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.16, 5), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }))); }
  // elevator
  const lift = new THREE.Group(); gugg.add(lift); lift.visible = false; lift.position.set(-R0 - 2.5, 0, -6);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3, TOPY, 3), new THREE.MeshStandardMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.25 })); shaft.position.y = TOPY / 2; lift.add(shaft);
  const cab = new THREE.Group(); lift.add(cab); kit.box(cab, [2.6, 2.8, 2.6], 0xffd84a, [0, 0, 0]); kit.person(cab, [0, 0.1, 0.5], 0.8);
  const walker = kit.person(gugg, [0, 0, 0], 0.9); walker.visible = false;
  // labels
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblSpiral = L('ONE GIANT SPIRAL', [0, TOPY + 9, 0], 2.6, { color: '#ffd84a' });
  const lbl6 = L('6 FLOORS', [R0 + 9, 14, 4], 2.0, { color: '#ffffff' });
  const cake = new THREE.Group(); scene.add(cake); cake.visible = false; cake.position.set(0, TOPY + 10, 0);
  [[2.2, 1.4, 0xffffff], [3.2, 1.4, 0xffe0f0], [4.2, 1.4, 0xffffff]].forEach(([r, h, c], i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), kit.mat(c)); m.position.y = -i * 1.4; cake.add(m); });
  const lblCake = L('UPSIDE-DOWN CAKE', [0, TOPY + 4.5, 0], 2.0, { color: '#ffb0cc' });
  const lblUp = L('RIDE UP...', [-R0 - 6, TOPY - 2, -4], 1.8, { color: '#ffd84a' }), lblDown = L('...STROLL DOWN', [R0 + 3, 8, 8], 1.8, { color: '#ffd84a' });
  const lblSlope = L('SLOPED FLOOR + CURVED WALLS', [0, 17, 0], 1.3, { color: '#ff4a2e', stroke: '#ffffff' });
  const letter = new THREE.Mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshBasicMaterial({ map: cvTex(240, 320, g => { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, 240, 320); g.fillStyle = '#1a1a1a'; g.font = '800 26px serif'; g.textAlign = 'center'; g.fillText('Dear Museum,', 120, 40); g.font = '600 18px serif'; g.fillText('Our paintings will', 120, 74); g.fillText('look CROOKED!', 120, 98); g.strokeStyle = '#2a2a6a'; g.lineWidth = 2; for (let n = 0; n < 21; n++) { const x = 18 + (n % 3) * 74, y = 130 + Math.floor(n / 3) * 26; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x + k * 9, y + (k % 2 ? -6 : 4)); g.stroke(); } }), side: THREE.DoubleSide })); letter.position.set(R0 + 14, 14, 6); letter.rotation.y = Math.PI / 2; scene.add(letter); letter.visible = false;
  const lbl21 = L('21 ARTISTS', [R0 + 14, 20.6, 6], 2.0, { color: '#ffd84a' });
  const lblStrips = L('LIGHT STRIPS', [0, TOPY + 4, 0], 2.0, { color: '#fff2b0' });
  const qBub = kit.bubble(scene, 'Light in the middle?', [0, 0, 0], 1.6); qBub.visible = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 4, R0 - 1, TOPY, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = TOPY / 2; gugg.add(beam);
  const lblSky = L('GLASS SKYLIGHT', [0, TOPY + 6, 0], 2.2, { color: '#9ad0ff' });
  const lbl15 = L('15 YEARS', [0, TOPY + 6.5, 0], 3.6, { color: '#ffffff' }), lbl1959 = L('OPENED 1959', [0, TOPY + 2.5, 0], 3.6, { color: '#ffd84a' });
  const pages = []; for (let k = 0; k < 15; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.6), new THREE.MeshBasicMaterial({ map: cvTex(60, 72, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 60, 72); g.fillStyle = '#d23c3c'; g.fillRect(0, 0, 60, 16); g.fillStyle = '#1a1a1a'; g.font = '800 28px sans-serif'; g.textAlign = 'center'; g.fillText(String(1944 + k), 30, 54); }), side: THREE.DoubleSide, transparent: true })); p.visible = false; scene.add(p); pages.push(p); }
  const lbl6m = L('6 MONTHS TOO SOON', [0, TOPY + 6, 0], 3.0, { color: '#ffffff' });
  const crowd = kit.crowd(scene, 60, [14, -22, 28, 22], 0, 33); crowd.forEach(p => (p.visible = false));
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const gBub = kit.bubble(scene, 'No flapping!', [0, 0, 0], 1.2); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4); next.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, TOPY + 9, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.3, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [0.8, 2.4, 0.1], 0xd23c3c, [-0.55, 1.9, -0.1]); kit.box(medal, [0.8, 2.4, 0.1], 0x2e6fd8, [0.55, 1.9, -0.1]); }
  const title = L('GUGGENHEIM NEW YORK', [0, TOPY + 10, 0], 2.6); const sub = L('Frank Lloyd Wright · Fifth Avenue · 1959', [0, TOPY + 7.6, 0], 1.2);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const RP = (th, lift = 0.9) => { const { y, r } = RAMP(th); return new THREE.Vector3(Math.sin(th) * (r - 1.7), y + lift, Math.cos(th) * (r - 1.7)); };
  const THMAX = TURN * Math.PI * 2 - 0.2;
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.8));
    yellow.forEach(c => { c.position.z = ((c.userData.z0 + t * c.userData.sp) % 840 + 1260) % 840 - 420; });
    // S0 collector
    collector.visible = easel.visible = t < T0(5); collector.rotation.y = -1.2 + Math.sin(t * 2) * 0.3; show(wildBub, t, 1.0, T0(1));
    // S1-S3 box museum + maze
    boxM.visible = t >= T0(1) && t < T0(5); if (boxM.visible) boxM.scale.set(1, t < T0(4) ? Math.max(0.01, prog(t, T0(1) + 0.2, 0.8, ease.back)) : Math.max(0.01, 1 - prog(t, T0(4), 0.5)), 1);
    const mz = t >= T0(3) - 0.3 && t < T0(4) + 0.3; boxShell.opacity = mz ? 1 - 0.85 * prog(t, T0(3) - 0.3, 0.5) : 1; boxShell.depthWrite = !mz; maze.visible = mz;
    lost.forEach((p, n) => { const a = t * 1.2 + n * 2.1; p.position.set(-12 + ((n * 7) % 24) + Math.sin(a) * 1.2, 0.2, -12 + ((n * 11) % 24) + Math.cos(a * 1.3) * 1.2); p.rotation.y = a; });
    show(lblLost, t, T0(3) + 0.8, T0(4)); show(ouch, t, (at(/^feet/i, T0(3)) ?? T0(3) + 1.6), T0(4));
    // S5 spiral rises band by band
    gugg.visible = t >= T0(5);
    if (gugg.visible) { bands.forEach((b, i) => { const k = prog(t, T0(5) + 0.4 + i * 0.45, 0.6, ease.back); b.visible = gaps[i].visible = k > 0; b.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); gaps[i].scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); }); const dk = prog(t, T0(5) + 3.4, 0.6, ease.back); dome.visible = ribs.visible = dk > 0; dome.scale.setScalar(Math.max(0.01, dk)); ribs.scale.setScalar(Math.max(0.01, dk)); [base, wing, mon].forEach((m, n) => { m.visible = t >= T0(5) + 0.2 + n * 0.3; }); }
    show(lblSpiral, t, at(/^spiral/i, T0(5)) ?? T0(5) + 2, T0(6)); show(lbl6, t, at(/^six/i, T0(5)) ?? T0(5) + 4, T0(6));
    // S6 cake flips
    cake.visible = t >= T0(6) && t < T0(7); if (cake.visible) { pop(cake, t, T0(6) + 0.2); cake.rotation.z = Math.PI * prog(t, (at(/^upside/i, T0(6)) ?? T0(6) + 2.5) - 0.2, 0.7, ease.inOut); cake.position.y = TOPY + 10 + Math.sin(prog(t, (at(/^upside/i, T0(6)) ?? T0(6) + 2.5) - 0.2, 0.7) * Math.PI) * 3; }
    show(lblCake, t, at(/^upside/i, T0(6)) ?? T0(6) + 2.5, T0(7));
    // cutaway from S7 to S12: shell fades
    const cut = t < T0(7) ? 0 : t < T0(12) + 0.6 ? prog(t, T0(7) + 0.2, 0.7) : 1 - prog(t, T0(12) + 0.6, 0.8);
    shellM.opacity = 1 - 0.8 * cut; shellM.depthWrite = cut < 0.5; gapM.opacity = 1 - 0.85 * cut; helix.visible = cut > 0.05 || (t >= T0(16) && t < T0(17));
    // S7 elevator up, walker down
    lift.visible = t >= T0(7) && t < T0(8) + 0.5; if (lift.visible) cab.position.y = lerp(0.2, TOPY - 3, prog(t, T0(7) + 0.6, 2.2, ease.inOut));
    walker.visible = t >= T0(7) + 2.9 && t < T0(8); if (walker.visible) { const u = prog(t, T0(7) + 2.9, D(7) - 3.0); const th = THMAX * (1 - u); walker.position.copy(RP(th, 0)); walker.rotation.y = th - Math.PI / 2; }
    show(lblUp, t, T0(7) + 0.6, T0(8)); show(lblDown, t, at(/^stroll/i, T0(7)) ?? T0(7) + 3, T0(8));
    // S8 slope: paintings wobble crooked
    const crook = t >= T0(8) && t < T0(10) ? 1 : 0;
    paintings.forEach((p, n) => { p.rotation.z = crook * Math.sin(t * 3 + n) * 0.18; });
    show(lblSlope, t, T0(8) + 0.4, T0(9));
    show(letter, t, T0(9) + 0.3, T0(10)); letter.rotation.y = Math.PI / 2 + Math.sin(t * 1.5) * 0.2; show(lbl21, t, at(/^twenty/i, T0(9)) ?? T0(9) + 0.6, T0(10));
    // S10 light strips
    strips.visible = t >= (at(/^strips/i, T0(10)) ?? T0(10) + 2) - 0.3; show(lblStrips, t, at(/^strips/i, T0(10)) ?? T0(10) + 2, T0(11));
    gapM.emissiveIntensity = Math.max(strips.visible && t < T0(13) ? 0.5 : 0, prog(t, T0(17) + 0.4, 2) * 1.0);
    // S11-S12 skylight beam
    qBub.position.set(0, 12, 0); show(qBub, t, T0(11) + 0.3, T0(12));
    beam.material.opacity = t >= T0(12) && t < T0(13) + 0.3 ? 0.28 * prog(t, (at(/^skylight/i, T0(12)) ?? T0(12) + 1) - 0.2, 0.8) : 0;
    domeM.emissiveIntensity = Math.max(t >= T0(12) && t < T0(13) ? 0.6 : 0, prog(t, T0(17) + 0.4, 2) * 0.8);
    show(lblSky, t, at(/^skylight/i, T0(12)) ?? T0(12) + 1, T0(13));
    // S14 15 years flip + 1959
    pages.forEach((p, k) => { const tt = T0(14) + 0.2 + k * 0.17; p.visible = t >= tt && t < T0(15) && (k === 14 || t < tt + 0.3); if (p.visible) { p.position.set(R0 + 14, 14, 12); p.rotation.y = 0.9; p.scale.setScalar(2); p.rotation.x = k === 14 ? 0 : -prog(t, tt, 0.3) * 1.6; } });
    show(lbl15, t, at(/^fifteen/i, T0(14)) ?? T0(14) + 1, T0(15)); show(lbl1959, t, at(/^1959|^nineteen/i, T0(14)) ?? T0(14) + 3, T0(15));
    // S15 crowds
    show(lbl6m, t, at(/^six/i, T0(15)) ?? T0(15) + 2, T0(16));
    crowd.forEach((p, n) => { const tt = T0(15) + 0.5 + (n % 20) * 0.08; p.visible = t >= tt; if (p.visible) { p.position.x = 14 + ((n * 7) % 14) - Math.min(6, (t - tt) * 2); p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; p.rotation.y = -Math.PI / 2; } });
    // S16 Gus rides down the ramp; S19 perched on the dome
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) { gOn = true; const u = prog(t, T0(16), D(16) * 0.95, ease.inOut); const th = THMAX * (1 - u); gus.position.copy(RP(th, 0.15)); gus.rotation.set(0, th - Math.PI / 2, -0.15); gus.userData.flap(t, false); }
    else if (t >= T0(19) - 0.2) { gOn = true; gus.position.set(0, TOPY + 1.9, 0); gus.rotation.set(0, 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z); show(gBub, t, T0(16) + 0.6, T0(17));
    next.position.set(gus.position.x, gus.position.y + 2.0, gus.position.z); show(next, t, T0(19) + 0.3, 1e9);
    if (t >= T0(16) && t < T0(17)) { shellM.opacity = 0.25; shellM.depthWrite = false; gapM.opacity = 0.2; }
    // finale glow
    shellM.emissiveIntensity = prog(t, T0(17) + 0.4, 2) * 0.25;
    show(medal, t, T0(17) + 1.0, T0(18)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(title, t, T0(18) + 0.3, T0(19)); show(sub, t, T0(18) + 0.8, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.3)); const a = lerp(2.6, 1.3, k), r = lerp(50, 6.5, k); return { pos: [26.5 + Math.sin(a) * r, lerp(26, 2.4, k), 14 + Math.cos(a) * r], look: [26.5, lerp(0, 1.8, k), 14] }; })
    .follow(T0(1), (t, u) => { const a = 1.7 - 1.0 * u, r = lerp(70, 50, u); return { pos: [Math.sin(a) * r, lerp(8, 24, u), Math.cos(a) * r], look: [0, 6, 0] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(40, 34, u), 20, 30], look: [0, 8, 0] }))
    .follow(T0(3), (t, u) => { const a = 0.6 + 1.6 * u; return { pos: [Math.sin(a) * 26, lerp(42, 34, u), Math.cos(a) * 26], look: [0, 0, 0] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(30, 70, k), lerp(30, 20, k), lerp(30, 60, k)], look: [0, 12, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 78, radius2: 58, height: 6, height2: 26, a0: 1.6, a1: 0.6, lookY: 14 }, push: 0 })
    .follow(T0(6), (t, u) => { const a = 1.7 - 0.9 * u; return { pos: [Math.sin(a) * 52, lerp(18, 30, u), Math.cos(a) * 52], look: [0, lerp(18, TOPY + 2, u), 0] }; })
    .follow(T0(7), (t, u) => { const a = 2.0 - 1.4 * u; return { pos: [Math.sin(a) * 48, lerp(34, 22, u), Math.cos(a) * 48], look: [0, lerp(TOPY - 4, 10, u), 0] }; })
    .follow(T0(8), (t, u) => { const a = 0.4 + 1.0 * u; return { pos: [Math.sin(a) * 5, lerp(10, 16, u), Math.cos(a) * 5], look: [Math.sin(a + Math.PI) * (R0 + 2), lerp(9, 14, u), Math.cos(a + Math.PI) * (R0 + 2)] }; })
    .follow(T0(9), (t, u) => ({ pos: [R0 + 32, 15, lerp(10, 4, u)], look: [R0 + 14, 15, 6] }))
    .follow(T0(10), (t, u) => { const a = 0.5 + 2.4 * u; return { pos: [Math.sin(a) * 6, lerp(6, 24, u), Math.cos(a) * 6], look: [Math.sin(a + Math.PI) * 10, lerp(10, 20, u), Math.cos(a + Math.PI) * 10] }; })
    .follow(T0(11), (t, u) => { const a = 0.8 + 0.8 * u; return { pos: [Math.sin(a) * 8, 3.5, Math.cos(a) * 8], look: [0, TOPY, 0] }; })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(0.5, 8, k), lerp(4, TOPY + 30, k), lerp(0.5, 26, k)], look: [0, lerp(TOPY, 6, k), 0] }; })
    .follow(T0(13), (t, u) => { const a = 1.9 - 1.0 * u; return { pos: [Math.sin(a) * 50, 28, Math.cos(a) * 50], look: [0, 14, 0] }; })
    .add({ t0: T0(14), orbit: { center: [6, 0, 4], radius: 64, radius2: 48, height: 10, height2: 22, a0: 1.6, a1: 0.8, lookY: 16 }, push: 0 })
    .follow(T0(15), (t, u) => ({ pos: [lerp(70, 54, u), lerp(4, 8, u), lerp(-20, 10, u)], look: [10, 10, 0] }))
    .follow(T0(16), (t, u) => { const k = prog(t, T0(16), D(16) * 0.95, ease.inOut); const th = THMAX * (1 - k); const g = RP(th, 0.6), b = RP(th + 0.45, 2.4); return { pos: [b.x * 0.8, b.y + 0.4, b.z * 0.8], look: [g.x, g.y, g.z] }; })
    .add({ t0: T0(17), orbit: { center: [10, 0, 0], radius: 84, radius2: 62, height: 6, height2: 28, a0: 1.8, a1: 0.9, lookY: 16 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [4, 0, 0], radius: 66, radius2: 62, height: 18, height2: 20, a0: 1.2, a1: 1.6, lookY: 22 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [0, TOPY + 1.9, 0], radius: 7, radius2: 5.5, height: 2.0, height2: 1.4, a0: 1.0, a1: 3.2, lookY: 0.4 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), at(/^spiral/i, T0(5)), at(/^upside/i, T0(6)), at(/^1959|^nineteen/i, T0(14)), T0(18) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(3) + 0.8, T0(7) + 0.6, T0(8) + 0.4, T0(9) + 0.3, T0(11) + 0.3, T0(16) + 0.6, T0(17) + 1.0, T0(18) + 0.3, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 3.4, type: 'ding' }); sfx.push({ t: T0(17) + 1.0, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

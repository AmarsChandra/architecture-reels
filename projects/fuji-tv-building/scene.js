// Fuji TV Building (Fuji Broadcasting Center), Odaiba, Tokyo — scene + shot list. One block per script sentence.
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
  const r0 = rng(88);

  // ---------------- Tokyo Bay + Odaiba island ----------------
  const sea = kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  sea.material = new THREE.MeshStandardMaterial({ map: cvTex(128, 128, g => { g.fillStyle = '#4f8fb8'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 300; n++) { g.fillStyle = r0() < 0.5 ? '#6aa6cc' : '#3f7ea8'; g.fillRect(r0() * 128, r0() * 128, 8 + r0() * 10, 1.5); } }), roughness: 0.3, metalness: 0.1 });
  sea.material.map.repeat.set(160, 160);
  const isl = kit.box(scene, [520, 1.6, 360], 0xd8d2c4, [0, -1.0, -40]);
  isl.material = new THREE.MeshStandardMaterial({ map: cvTex(64, 64, g => { g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#c6bfb0'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); }), roughness: 0.9 }); isl.material.map.repeat.set(40, 28);
  const lawn = kit.box(scene, [140, 0.3, 60], 0x7ab04a, [0, 0.4, 110]);
  for (let n = 0; n < 60; n++) kit.tree(scene, [-260 + r0() * 520, 0.5, 60 + r0() * 70], 3 + r0() * 3);
  // Odaiba neighbours kept away from the cameras
  kit.city(scene, [-260, -220, -90, -60], { seed: 4, minH: 15, maxH: 70, cell: 30, fill: 0.6 });
  kit.city(scene, [90, -220, 260, -60], { seed: 5, minH: 15, maxH: 70, cell: 30, fill: 0.6 });
  // Tokyo skyline across the water
  kit.city(scene, [-1400, -1300, 1400, -800], { seed: 9, minH: 40, maxH: 220, cell: 60, fill: 0.7 });
  // Rainbow Bridge (simple suspension bridge in the distance)
  const bridge = new THREE.Group(); bridge.position.set(-420, 0, -520); bridge.rotation.y = 0.5; scene.add(bridge);
  kit.box(bridge, [700, 4, 26], 0xe8e8e8, [0, 50, 0]);
  for (const x of [-140, 140]) { kit.box(bridge, [10, 126, 10], 0xf2f2f2, [x, 0, -9]); kit.box(bridge, [10, 126, 10], 0xf2f2f2, [x, 0, 9]); kit.box(bridge, [10, 10, 28], 0xf2f2f2, [x, 112, 0]); }
  for (const zz of [-9, 9]) { const pts = []; for (let k = 0; k <= 40; k++) { const x = -350 + k * 17.5; const ax = Math.abs(x); const y = ax < 140 ? 54 + 72 * Math.pow(ax / 140, 2) : 126 - (ax - 140) / 210 * 70; pts.push(new THREE.Vector3(x, y, zz)); } bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 1.0, 6), kit.mat(0xf2f2f2))); }

  // ferry
  const ferry = new THREE.Group(); scene.add(ferry);
  kit.box(ferry, [36, 5, 11], 0xffffff, [0, -0.5, 0]); kit.box(ferry, [24, 4, 9], 0xf2f2f2, [-2, 4.5, 0]); kit.box(ferry, [24.2, 1.6, 9.2], 0x2e6fd8, [-2, 6, 0]); kit.box(ferry, [36.2, 1.2, 11.2], 0x2e6fd8, [0, 1.5, 0]);
  const riders = kit.crowd(ferry, 10, [-12, -3, 8, 3], 8.5, 41);
  const wake = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); m.rotation.x = -Math.PI / 2; m.userData.ph = n / 24; scene.add(m); wake.push(m); }
  const FERRY = t => new THREE.Vector3(lerp(-260, 260, ((t * 0.012) % 1)), 0, 210);

  // ---------------- the Fuji TV building ----------------
  const fuji = new THREE.Group(); scene.add(fuji); fuji.visible = false;
  const BW = 30, GAP = 36, H = 112, DEP = 44, BALL_Y = 96, BR = 16;
  const winTex = cvTex(128, 256, g => { g.fillStyle = '#b8c4cc'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 16) for (let x = 0; x < 128; x += 16) { g.fillStyle = r0() < 0.85 ? '#5a7488' : '#7a96aa'; g.fillRect(x + 1, y + 2, 14, 12); } });
  const winNight = cvTex(128, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 16) for (let x = 0; x < 128; x += 16) { g.fillStyle = r0() < 0.6 ? '#ffd890' : '#222'; g.fillRect(x + 2, y + 3, 12, 10); } });
  const blockM = () => { const m = new THREE.MeshStandardMaterial({ map: winTex.clone(), emissiveMap: winNight, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.4 }); m.map.needsUpdate = true; m.map.repeat.set(1, 3); winNight.repeat.set(1, 3); return m; };
  const blocks = [];
  for (const sx of [-1, 1]) { const b = kit.box(fuji, [BW, H, DEP], 0, [sx * (GAP / 2 + BW / 2), 0, 0], { material: blockM() }); b.geometry.translate(0, H / 2, 0); b.position.y = 0; blocks.push(b); }
  // facade grid (silver beams) on all fronts — the bookshelf look
  const beamM = new THREE.MeshStandardMaterial({ color: 0xd6dade, roughness: 0.35, metalness: 0.4, emissive: 0x88aacc, emissiveIntensity: 0 });
  const gridBeams = [];
  const CELL = 12, X0 = -(GAP / 2 + BW), X1 = GAP / 2 + BW;
  for (const sx of [-1, 1]) { const cx = sx * (GAP / 2 + BW / 2);
    for (let y = 0; y <= H; y += CELL) for (const zf of [DEP / 2 + 1.1]) { const m = kit.box(fuji, [BW + 2, 1.8, 2.2], 0, [cx, y, zf], { material: beamM }); m.userData.y = y; gridBeams.push(m); }
    for (let k = 0; k <= 3; k++) { const m = kit.box(fuji, [1.8, H, 2.2], 0, [cx - BW / 2 + k * BW / 3, 0, DEP / 2 + 1.1], { material: beamM }); m.userData.y = 0; gridBeams.push(m); }
    for (let y = 0; y <= H; y += CELL) { const m = kit.box(fuji, [2.2, 1.8, DEP + 2], 0, [sx * (GAP / 2 + BW + 1.1), y, 0], { material: beamM }); m.userData.y = y; gridBeams.push(m); } }
  // sky corridors spanning the gap
  const corridors = [];
  const corM = new THREE.MeshStandardMaterial({ color: 0xc6ccd2, roughness: 0.3, metalness: 0.3, emissive: 0xffc870, emissiveIntensity: 0 });
  const levels = [24, 48, 72, 112]; // top one is the roof deck
  for (const y of levels) for (const z of [-DEP / 2 + 5, DEP / 2 - 2]) { const c = kit.box(fuji, [GAP + 2, 6, 8], 0, [0, y - 3, z], { material: corM }); c.userData.y = y; corridors.push(c); }
  const legs = []; for (const x of [-GAP / 2 + 2, GAP / 2 - 2]) for (const z of [-DEP / 2 + 5, DEP / 2 - 2]) { const l = kit.box(fuji, [3, 40, 3], 0, [x, 72, z], { material: corM }); legs.push(l); }
  // cradle ring
  const cradle = new THREE.Mesh(new THREE.TorusGeometry(BR + 0.6, 1.2, 10, 48), new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.6, roughness: 0.3, emissive: 0xffaa33, emissiveIntensity: 0 })); cradle.rotation.x = Math.PI / 2; cradle.position.set(0, BALL_Y - 7, 9); fuji.add(cradle);
  // the titanium ball
  const panelTex = cvTex(512, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#e4e8ec'); gr.addColorStop(1, '#a8b0b8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); g.strokeStyle = 'rgba(70,80,90,0.55)'; g.lineWidth = 1.5; for (let x = 0; x <= 512; x += 512 / 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 256 / 25) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } });
  const shineTex = cvTex(256, 64, g => { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#000'); gr.addColorStop(0.45, '#000'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(0.55, '#000'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); });
  const ballM = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.25, metalness: 0.35, emissiveMap: shineTex, emissive: 0xffffff, emissiveIntensity: 0 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BR, 64, 40), ballM); ball.position.set(0, BALL_Y, 9); ball.castShadow = true; fuji.add(ball);
  const ballGlow = new THREE.Mesh(new THREE.SphereGeometry(BR * 1.15, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0, depthWrite: false })); ballGlow.position.set(0, BALL_Y, 9); fuji.add(ballGlow);
  const deckRing = new THREE.Group(); deckRing.position.set(0, BALL_Y - 2, 9); fuji.add(deckRing); deckRing.visible = false;
  kit.box(deckRing, [BR * 1.7, 0.5, BR * 1.7], 0xc8a46a, [0, 0, 0]); const deckPeople = kit.crowd(deckRing, 12, [-10, -10, 10, 10], 0.5, 23);
  // lobby escalator people at the base
  const plaza = kit.crowd(scene, 30, [-60, 30, 60, 70], 0.5, 31);
  // labels
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblSame = L('ALL THE SAME', [0, 60, 120], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblGrid = L('SKY CORRIDORS', [0, 46, 40], 7, { color: '#ffd84a' });
  const lbl32 = L('32 M BALL', [0, BALL_Y + BR + 6, 10], 8, { color: '#ffd84a' });
  const lblTons = L('1,000+ TONS', [0, BALL_Y - 26, 30], 8, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl25 = L('25TH FLOOR', [-GAP / 2 - BW - 4, BALL_Y - 8, 26], 6, { color: '#ffffff' });
  const lblCradle = L('STEEL CRADLE', [0, BALL_Y - 22, 30], 6, { color: '#ffd84a' });
  const lblQ = L('WHAT\'S IT FOR?', [0, BALL_Y + BR + 6, 10], 7, { color: '#ffffff' });
  const lblHachi = L('HACHITAMA', [0, BALL_Y + 3.2, 9], 1.6, { color: '#ffd84a' });
  const lbl270 = L('270° VIEW', [0, BALL_Y + 1.4, 9], 1.1, { color: '#ffffff' });
  const lblPanels = L('3,200 TITANIUM PANELS', [0, BALL_Y + BR - 2, 22], 4, { color: '#ffd84a' });
  const lbl1996 = L('1996', [0, H + 26, 0], 12, { color: '#ffd84a' });
  const lblSymbol = L('SYMBOL OF ODAIBA', [0, H + 12, 0], 6, { color: '#ffffff' });
  const title = L('FUJI TV BUILDING', [0, H + 26, 0], 10); const sub = L('Kenzo Tange · Tokyo · 1996', [0, H + 15, 0], 4.5);
  // view arc inside the ball
  const arc = new THREE.Mesh(new THREE.RingGeometry(BR * 0.75, BR * 0.82, 48, 1, -Math.PI * 0.75 + Math.PI / 2, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); arc.rotation.x = -Math.PI / 2; arc.position.set(0, BALL_Y - 1.4, 9); fuji.add(arc); arc.visible = false;
  // S1/S3 generic glass towers
  const glassTowers = [];
  const gtM = new THREE.MeshStandardMaterial({ color: 0x7aa8c8, roughness: 0.1, metalness: 0.5 });
  const mkTower = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [26, h, 26], 0, [0, 0, 0], { material: gtM }); for (let y = 6; y < h; y += 6) kit.box(g, [26.4, 0.5, 26.4], 0x5a7a9a, [0, y, 0]); g.visible = false; glassTowers.push(g); return g; };
  const hero = mkTower(0, 0, 100);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), new THREE.MeshBasicMaterial({ map: cvTex(256, 96, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#d23c3c'; g.font = '900 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TV', 128, 52); }) })); logo.position.set(0, 106, 13.2); hero.add(logo);
  const clones = [[-90, -20, 90], [90, -30, 110], [-160, -60, 80], [160, -50, 100], [-40, -120, 120], [50, -110, 95]].map(([x, z, h]) => mkTower(x, z, h));
  const ferryBub = kit.bubble(scene, 'Which one is it?', [0, 0, 0], 5); ferryBub.visible = false;
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const gBub = kit.bubble(scene, 'Rolling in!', [0, 0, 0], 4.5); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 4); next.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, H + 30, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.8, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.6, 6, 0.3], 0xd23c3c, [-1.2, 4.6, -0.3]); kit.box(medal, [1.6, 6, 0.3], 0xffffff, [1.2, 4.6, -0.3]); }
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const TOP = new THREE.Vector3(0, BALL_Y + BR + 0.4, 9);
  on(t => {
    const nite = prog(t, T0(16) + 0.2, 2.2);
    setGolden(Math.max(prog(t, T0(16) - 0.4, 1.5), 0));
    // ferry + wake
    const fp = FERRY(t); ferry.position.copy(fp); ferry.rotation.y = 0; riders.forEach((p, n) => (p.position.y = 8.5 + Math.abs(Math.sin(t * 4 + n)) * 0.2));
    wake.forEach(m => { const u = (t * 0.6 + m.userData.ph) % 1; m.position.set(fp.x - 20 - u * 60, -0.6, fp.z + (u - 0.5) * 0.1 + Math.sin(m.userData.ph * 20) * u * 6); m.material.opacity = 0.5 * (1 - u); m.scale.setScalar(1 + u * 2); });
    // S1 hero glass tower, S3 clones
    hero.visible = t >= T0(1) && t < T0(5) + 0.2; if (hero.visible) hero.scale.set(1, t < T0(4) + 0.3 ? Math.max(0.01, prog(t, T0(1) + 0.2, 1.0, ease.out)) : Math.max(0.01, 1 - prog(t, T0(4) + 0.3, 0.5)), 1);
    clones.forEach((c, n) => { c.visible = t >= T0(3) && t < T0(5) + 0.2; if (c.visible) c.scale.set(1, t < T0(4) + 0.3 ? Math.max(0.01, prog(t, T0(3) + n * 0.18, 0.6, ease.back)) : Math.max(0.01, 1 - prog(t, T0(4) + 0.3, 0.5)), 1); });
    show(lblSame, t, T0(3) + 1.8, T0(4) + 0.3); lblSame.position.set(fp.x, 30, fp.z - 60);
    show(ferryBub, t, T0(3) + 0.8, T0(4) + 0.3); ferryBub.position.set(fp.x + 6, 13, fp.z);
    // S5 blocks + grid + corridors build
    fuji.visible = t >= T0(5);
    if (fuji.visible) {
      blocks.forEach((b, n) => b.scale.set(1, Math.max(0.01, prog(t, T0(5) + 0.1 + n * 0.3, 1.4, ease.out)), 1));
      gridBeams.forEach((m, n) => { m.visible = t >= T0(5) + 1.2 + (m.userData.y / H) * 1.4 + (n % 3) * 0.05; });
      corridors.forEach((c, n) => { const t1 = T0(5) + 1.8 + (c.userData.y / H) * 2.2; c.visible = t >= t1; if (c.visible && t < T0(7)) { c.scale.set(Math.max(0.01, prog(t, t1, 0.5, ease.back)), 1, 1); } else if (c.visible) c.scale.set(1, 1, 1); });
      legs.forEach(l => (l.visible = t >= T0(5) + 3.5));
    }
    show(lblGrid, t, at(/^corridors/i, T0(5)) ?? T0(5) + 3, T0(6));
    // S6 ball drops in
    ball.visible = cradle.visible = t >= T0(6) + 0.2;
    if (ball.visible) { const k = prog(t, T0(6) + 0.2, 1.4, ease.out); ball.position.y = BALL_Y + (1 - k) * 160; ball.rotation.y = (1 - k) * 4 + t * 0.05; }
    show(lbl32, t, at(/^thirty/i, T0(6)) ?? T0(6) + 2.5, T0(7));
    // S7 weight: squash + corridor flex
    const sq = t >= T0(7) && t < T0(8) ? Math.sin(prog(t, T0(7) + 0.4, 0.9) * Math.PI) * 0.08 : 0;
    ball.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5); ball.position.y -= sq * 8;
    show(lblTons, t, at(/^thousand/i, T0(7)) ?? T0(7) + 1.5, T0(8));
    // S8 cradle highlight
    const hk = t >= T0(8) && t < T0(9) ? 1 : 0;
    corM.emissiveIntensity = Math.max(hk * (0.4 + 0.3 * Math.sin(t * 8)), nite * 0.8); cradle.material.emissiveIntensity = hk * (0.6 + 0.4 * Math.sin(t * 8));
    show(lblCradle, t, T0(8) + 0.6, T0(9)); show(lbl25, t, at(/^twenty/i, T0(8)) ?? T0(8) + 3.5, T0(9));
    show(lblQ, t, T0(9) + 0.3, T0(10));
    // S10 inside the ball (ball made see-through)
    const inside = t >= T0(10) && t < T0(11);
    ballM.transparent = inside; ballM.opacity = inside ? 0.25 : 1; ballM.side = inside ? THREE.DoubleSide : THREE.FrontSide; ballM.depthWrite = !inside;
    deckRing.visible = inside; arc.visible = inside && t >= (at(/^seventy|^270/i, T0(10)) ?? T0(10) + 3) - 0.6; if (arc.visible) arc.scale.setScalar(Math.max(0.01, prog(t, (at(/^seventy|^270/i, T0(10)) ?? T0(10) + 3) - 0.6, 0.6, ease.back)));
    deckPeople.forEach((p, n) => (p.rotation.y = t * 0.6 + n));
    show(lblHachi, t, at(/^hachitama/i, T0(10)) ?? T0(10) + 1, T0(11)); show(lbl270, t, (at(/^seventy|^270/i, T0(10)) ?? T0(10) + 3) - 0.3, T0(11));
    // S12 panels shine sweep
    const sh = t >= T0(12) && t < T0(14) ? 1 : 0;
    ballM.emissiveIntensity = sh * 0.9; shineTex.offset.x = -t * 0.35;
    ballM.metalness = 0.35 + 0.3 * prog(t, T0(12), 1.0) * (t < T0(14) ? 1 : 0.6);
    show(lblPanels, t, at(/^titanium|^panels/i, T0(12)) ?? T0(12) + 2, T0(13));
    // S14 1996
    show(lbl1996, t, at(/^1996|^nineteen/i, T0(14)) ?? T0(14) + 1, T0(15)); show(lblSymbol, t, at(/^symbol/i, T0(14)) ?? T0(14) + 2.5, T0(15));
    plaza.forEach((p, n) => { p.visible = t >= T0(14); if (p.visible) p.position.y = 0.5 + Math.abs(Math.sin(t * 5 + n)) * 0.6; });
    // S15 Gus flies through the grid
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const u = prog(t, T0(15), D(15) * 0.85, ease.inOut);
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-90, 40, 90), new THREE.Vector3(-20, 48, 34), new THREE.Vector3(0, 52, 0), new THREE.Vector3(10, 82, -30), new THREE.Vector3(10, BALL_Y + 30, -10), TOP.clone()]);
      gus.position.copy(path.getPoint(u)); const tan = path.getTangent(Math.min(0.999, u)); gus.rotation.set(0, Math.atan2(tan.x, tan.z), 0); gus.userData.flap(t, u < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(TOP); gus.rotation.set(0, 0.4 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 5, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.85, T0(16));
    next.position.set(gus.position.x, gus.position.y + 5.5, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    // S16 night lights
    blocks.forEach(b => (b.material.emissiveIntensity = nite * 0.9)); beamM.emissiveIntensity = nite * 0.25;
    ballGlow.material.opacity = nite * 0.18; if (t >= T0(16)) { ballM.emissive.setHex(0xffe0a0); ballM.emissiveMap = null; ballM.emissiveIntensity = nite * 0.45; ballM.needsUpdate = ballM.userData.n !== 1; ballM.userData.n = 1; }
    show(medal, t, T0(16) + 1.0, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(title, t, T0(17) + 0.4, T0(18)); show(sub, t, T0(17) + 0.9, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.3)); return { pos: [lerp(-120, -30, k), lerp(70, 14, k), lerp(380, 250, k)], look: [lerp(-20, 0, k), lerp(5, 10, k), lerp(0, 210, k)] }; })
    .follow(T0(1), (t, u) => { const a = 1.2 - 2.0 * u, r = lerp(130, 70, u); return { pos: [Math.sin(a) * r, lerp(15, 95, u), Math.cos(a) * r], look: [0, lerp(40, 80, u), 0] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(60, 50, u), 110, 60], look: [0, 100, 0] }))
    .follow(T0(3), (t, u) => { const p = FERRY(t); return { pos: [p.x, 16, p.z + 26], look: [p.x + lerp(-40, 40, u), 34, p.z - 200] }; })
    .follow(T0(4), (t, u) => ({ pos: [lerp(160, 140, u), 60, 180], look: [0, 40, 0] }))
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 190, radius2: 150, height: 20, height2: 70, a0: 0.9, a1: -0.4, lookY: 55 }, push: 0 })
    .follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, 30, k), lerp(150, 110, k), lerp(110, 80, k)], look: [0, lerp(140, BALL_Y, Math.min(1, u * 2)), 0] }; })
    .follow(T0(7), (t, u) => ({ pos: [lerp(60, 44, u), BALL_Y - 22, lerp(60, 50, u)], look: [0, BALL_Y - 4, 0] }))
    .follow(T0(8), (t, u) => { const a = 0.9 - 1.4 * u; return { pos: [Math.sin(a) * 80, lerp(BALL_Y - 30, BALL_Y + 10, u), Math.cos(a) * 80], look: [0, BALL_Y - 8, 0] }; })
    .follow(T0(9), (t, u) => ({ pos: [lerp(-50, -36, u), BALL_Y + 10, lerp(60, 44, u)], look: [0, BALL_Y + 2, 0] }))
    .follow(T0(10), (t, u) => { const a = -0.9 + 2.8 * u; return { pos: [Math.sin(a) * 9, BALL_Y + 4, 9 + Math.cos(a) * 9], look: [Math.sin(a + Math.PI) * 4, BALL_Y + 2.6, 9 + Math.cos(a + Math.PI) * 4] }; })
    .follow(T0(11), (t, u) => { const k = ease.out(u); return { pos: [lerp(10, 70, k), BALL_Y + lerp(4, 20, k), lerp(10, 70, k)], look: [0, BALL_Y, 0] }; })
    .add({ t0: T0(12), orbit: { center: [0, BALL_Y, 0], radius: 62, radius2: 44, height: 6, height2: 14, a0: 1.3, a1: -0.6, lookY: 0 }, push: 0 })
    .follow(T0(13), (t, u) => { const p = FERRY(t); return { pos: [p.x + 20, 14, p.z + 30], look: [lerp(p.x * 0.5, 0, u), lerp(40, 70, u), 0] }; })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 170, radius2: 130, height: 10, height2: 50, a0: -0.7, a1: 0.5, lookY: 70 }, push: 0 })
    .follow(T0(15), (t, u) => { const k = prog(t, T0(15), D(15) * 0.85, ease.inOut); const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-90, 40, 90), new THREE.Vector3(-20, 48, 34), new THREE.Vector3(0, 52, 0), new THREE.Vector3(10, 82, -30), new THREE.Vector3(10, BALL_Y + 30, -10), TOP.clone()]); const g = path.getPoint(k), b = path.getPoint(Math.max(0, k - 0.08)); return { pos: [b.x - 6 + 22 * k, b.y + 6, b.z + 22], look: [g.x, g.y, g.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 200, radius2: 150, height: 15, height2: 60, a0: 0.8, a1: -0.4, lookY: 65 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 180, radius2: 165, height: 30, height2: 40, a0: -0.3, a1: 0.3, lookY: 85 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [TOP.x, TOP.y, TOP.z], radius: 13, radius2: 11, height: 4, height2: 3, a0: 0.4, a1: 2.6, lookY: 1.5 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(6) + 1.6, at(/^thousand/i, T0(7)), at(/^1996|^nineteen/i, T0(14)), T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.8, T0(3) + 1.8, T0(8) + 0.6, T0(9) + 0.3, T0(10) + 1, T0(12) + 2, T0(15) + D(15) * 0.85, T0(16) + 1.0, T0(17) + 0.4, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.6, type: 'ding' }); sfx.push({ t: T0(16) + 1.0, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

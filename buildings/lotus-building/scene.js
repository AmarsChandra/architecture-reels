// The Lotus Building (Wujin, Changzhou) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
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

  const LR = 120;                         // lake radius (lake centred on origin)
  const SHORE = -LR;                      // the plain block stands on the north shore

  // ---------------- world: a lake park in Wujin ----------------
  const r0 = rng(9);
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#8cbc5e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7aac50'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 16); for (let n = 0; n < 300; n++) { g.fillStyle = r0() < 0.5 ? '#a2cc74' : '#6a9a45'; g.fillRect(r0() * 128, r0() * 128, 2, 2); } });
  grassTex.repeat.set(200, 200);
  const ground = kit.plane(scene, [3000, 3000], 0x8cbc5e, [0, 0, 0]); ground.material = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
  const bed = new THREE.Mesh(new THREE.CircleGeometry(LR, 64), kit.mat(0x4a6a5a)); bed.rotation.x = -Math.PI / 2; bed.position.y = -10; scene.add(bed);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(LR, LR, 10, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x5a6a5a, side: THREE.BackSide })); wall.position.y = -5; scene.add(wall);
  // cut the lake out of the grass: a ring of stone edging on top
  const edge = new THREE.Mesh(new THREE.RingGeometry(LR, LR + 3, 64), kit.mat(0xd8d2c4)); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.06; scene.add(edge);
  ground.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix * vec4(transformed,1.0)).xyz;').replace('void main() {', 'varying vec3 vWp;\nvoid main() {'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vWp;\nvoid main() {\n if (length(vWp.xz) < ' + LR.toFixed(1) + ') discard;'); };
  const waterTex = cvTex(128, 128, g => { g.fillStyle = '#5aa0b8'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 70; n++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(r0() * 128, r0() * 128, 8 + r0() * 12, 1.5); } for (let n = 0; n < 40; n++) { g.fillStyle = 'rgba(30,80,100,0.35)'; g.fillRect(r0() * 128, r0() * 128, 10, 2); } });
  waterTex.repeat.set(14, 14);
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.92 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(LR, 64), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -0.4; scene.add(water);
  // lily pads for parallax on the water
  const pads = []; for (let n = 0; n < 60; n++) { const a = r0() * Math.PI * 2, r = 45 + r0() * 70; const m = new THREE.Mesh(new THREE.CircleGeometry(1.2 + r0() * 1.5, 12, 0.3, Math.PI * 2 - 0.6), kit.mat(0x4f9a4a)); m.rotation.x = -Math.PI / 2; m.position.set(Math.sin(a) * r, -0.3, Math.cos(a) * r); scene.add(m); pads.push(m); }
  kit.city(scene, [-900, -900, 900, -260], { seed: 91, minH: 20, maxH: 90, cell: 30, fill: 0.7 });
  kit.city(scene, [-900, -260, -220, 900], { seed: 92, minH: 15, maxH: 60, cell: 30, fill: 0.6 });
  kit.city(scene, [220, -260, 900, 900], { seed: 93, minH: 15, maxH: 60, cell: 30, fill: 0.6 });
  // park: paths and trees that grow in S14 (some trees there from the start)
  const park = new THREE.Group(); scene.add(park);
  const pathM = kit.mat(0xe6dcc6);
  const paths = []; for (let k = 0; k < 3; k++) { const r = LR + 10 + k * 18; const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 3, 72), pathM); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; park.add(m); paths.push(m); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const m = kit.box(park, [3, 0.1, 60], 0xe6dcc6, [Math.sin(a) * (LR + 30), 0.02, Math.cos(a) * (LR + 30)]); m.rotation.y = a; paths.push(m); }
  const parkTrees = []; for (let n = 0; n < 130; n++) { const a = r0() * Math.PI * 2, r = LR + 6 + r0() * 70; const g = kit.tree(scene, [Math.sin(a) * r, 0, Math.cos(a) * r], 2.2 + r0() * 1.6); parkTrees.push({ g, a, base: n < 30 }); }
  const strollers = kit.crowd(scene, 40, [-60, LR + 12, 60, LR + 14], 0, 5);
  const official = kit.person(scene, [10, 0, LR + 8], 1.1);
  const oBub = kit.bubble(scene, 'Make it unforgettable!', [10, 2.6, LR + 8], 1.4); oBub.visible = false;

  // ---------------- S1-S3: plain block + clones ----------------
  const blockTex = cvTex(64, 64, g => { g.fillStyle = '#b8bcc0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4a5866'; g.fillRect(6, 20, 52, 20); });
  blockTex.repeat.set(5, 8);
  const blockMat = new THREE.MeshStandardMaterial({ map: blockTex, roughness: 0.8 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(30, 26, 18), blockMat); block.geometry.translate(0, 13, 0); block.position.set(0, 0, SHORE - 14); block.castShadow = true; scene.add(block); block.visible = false;
  const clones = []; for (let n = 0; n < 14; n++) { const a = -1.2 + n / 13 * 2.4, r = 170 + (n % 3) * 26; const m = new THREE.Mesh(block.geometry, blockMat); m.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r * 0.9 - 10); m.rotation.y = -a; scene.add(m); m.visible = false; clones.push(m); }
  const lblYawn = kit.label(scene, 'YAWN...', [0, 40, SHORE - 14], 7, { color: '#ffffff' }); lblYawn.visible = false;

  // ---------------- the lotus ----------------
  const petalTex = cvTex(64, 256, g => { const grd = g.createLinearGradient(0, 256, 0, 0); grd.addColorStop(0, '#fff6f4'); grd.addColorStop(0.55, '#ffd2dc'); grd.addColorStop(1, '#f48aa8'); g.fillStyle = grd; g.fillRect(0, 0, 64, 256); g.strokeStyle = 'rgba(214,90,130,0.45)'; g.lineWidth = 1.5; for (let x = 4; x < 64; x += 7) { g.beginPath(); g.moveTo(32 + (x - 32) * 0.2, 256); g.quadraticCurveTo(x, 128, 32 + (x - 32) * 0.4, 0); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; for (let y = 30; y < 256; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } });
  const petalMat = new THREE.MeshStandardMaterial({ map: petalTex, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.05, emissive: 0xff6a9a, emissiveIntensity: 0 });
  const petalGeo = new THREE.SphereGeometry(1, 18, 20, Math.PI / 2 - 0.65, 1.3, 0, Math.PI); petalGeo.translate(0, 1, 0);
  const FLOW = [ // x, z, size, final openness, start index
    { x: 0, z: 0, s: 1.0, open: 0.95, n: 10 },
    { x: -44, z: 14, s: 0.62, open: 0.12, n: 8 },
    { x: 40, z: 18, s: 0.78, open: 0.5, n: 9 },
  ];
  const flowers = FLOW.map(f => {
    const g = new THREE.Group(); g.position.set(f.x, 0, f.z); scene.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(9 * f.s, 11 * f.s, 1.4, 40), kit.mat(0x7fae6a)); base.position.y = 0.3; g.add(base);
    const rings = [];
    for (const [ri, rad, h, cnt, off] of [[0, 7.5, 15, f.n, 0], [1, 5.0, 12.5, f.n, 0.5]]) {
      const pv = [];
      for (let k = 0; k < cnt; k++) {
        const a = (k + off) / cnt * Math.PI * 2;
        const pivot = new THREE.Group(); pivot.rotation.y = a; g.add(pivot);
        const tilt = new THREE.Group(); tilt.position.set(0, 0.9, rad * f.s * 0.35); pivot.add(tilt);
        const m = new THREE.Mesh(petalGeo, petalMat); m.scale.set(rad * f.s * 0.85, h * f.s, rad * f.s); m.position.z = -rad * f.s * 0.35; m.castShadow = true; tilt.add(m);
        pv.push({ tilt, m, a, ri });
      }
      rings.push(pv);
    }
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.2 * f.s, 1.6 * f.s, 2.4 * f.s, 20), kit.mat(0xf2c230)); pod.position.y = 1.6; g.add(pod);
    return { ...f, g, rings, pod, cur: 0 };
  });
  const setOpen = (fl, k) => { fl.cur = k; fl.rings.forEach((pv, ri) => pv.forEach(p => { p.tilt.rotation.x = (ri ? 0.55 : 1) * k * 1.05; })); };
  const glowDiscs = flowers.map(fl => { const m = new THREE.Mesh(new THREE.CircleGeometry(16 * fl.s, 32), new THREE.MeshBasicMaterial({ color: 0xff8ab0, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(fl.x, -0.25, fl.z); scene.add(m); return m; });
  const lblNope = kit.label(scene, 'NOT ALL AT ONCE!', [0, 34, 0], 4.6, { color: '#ff4a2e', stroke: '#ffffff' }); lblNope.visible = false;
  const lbl3 = kit.label(scene, '3 STAGES', [0, 38, 8], 6, { color: '#ffd84a' }); lbl3.visible = false;
  const stageL = [['BUD', -44, 20], ['HALF OPEN', 40, 24], ['FULL BLOOM', 0, 29]].map(([s, x, y]) => { const l = kit.label(scene, s, [x, y, 18], 3.4); l.visible = false; return l; });
  // underground hall (S10)
  const hall = new THREE.Group(); scene.add(hall); hall.visible = false;
  kit.box(hall, [40, 8, 30], 0xd8d2c4, [0, -9.6, -4], { opacity: 0.95 });
  for (let k = 0; k < 2; k++) kit.box(hall, [38, 0.3, 28], 0x9a8a6a, [0, -9.4 + k * 4, -4]);
  const tunnel = kit.box(hall, [6, 4, 90], 0xc8c2b4, [0, -9.4, -70]);
  const lbl2 = kit.label(scene, '2 STOREYS', [0, -3, 20], 4.4, { color: '#ffd84a' }); lbl2.visible = false;
  const lblEnt = kit.label(scene, 'ENTRANCE', [0, 6, -100], 4); lblEnt.visible = false;
  const walkersU = []; for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, -9.4, 0], 0.9); p.visible = false; walkersU.push(p); }
  // interior vault ribs (S12)
  const vault = new THREE.Group(); scene.add(vault); vault.visible = false;
  for (let k = 0; k < 10; k++) { const c = new THREE.EllipseCurve(0, 0, 6.5, 16, 0, Math.PI, false); const pts = c.getPoints(30).map(p => new THREE.Vector3(p.x, p.y, 0)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.18, 6), kit.mat(0xffffff)); m.rotation.y = k / 10 * Math.PI; vault.add(m); }
  const visitors = kit.crowd(scene, 14, [-4, -4, 4, 4], 0.8, 33); visitors.forEach(v => (v.visible = false));
  const lblCath = kit.label(scene, 'CATHEDRAL OF PETALS', [0, 12, 0], 1.0, { color: '#ffd84a' }); lblCath.visible = false;
  const lblPark = kit.label(scene, '3.5 HECTARES', [0, 40, LR + 30], 9, { color: '#ffd84a' }); lblPark.visible = false;
  // Gus + guard
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const knock = kit.bubble(scene, 'Knock knock?', [0, 0, 0], 1.2); knock.visible = false;
  const guard = kit.person(scene, [0, 1.0, 9.5], 1.1); guard.visible = false;
  kit.box(guard, [0.5, 0.18, 0.5], 0x1a2a4a, [0, 1.75, 0]);
  const gBub = kit.bubble(scene, 'No nectar. Move along.', [0, 3.6, 9.5], 1.1); gBub.visible = false;
  const nectar = kit.bubble(scene, 'Nectar?', [0, 0, 0], 1.1); nectar.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, 38, 6);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.6, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.6, 5, 0.2], 0xd0302a, [-1.2, 3.6, -0.2]); kit.box(medal, [1.6, 5, 0.2], 0xf2c230, [1.2, 3.6, -0.2]); }
  const lbl2013 = kit.label(scene, 'OPENED 2013', [0, 31, 8], 4.4, { color: '#ffd84a' }); lbl2013.visible = false;
  const title = kit.label(scene, 'THE LOTUS BUILDING', [0, 44, 6], 6.4); title.visible = false;
  const sub = kit.label(scene, 'Wujin, China · 2013', [0, 39.4, 6], 3); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const dayBg = scene.background, nightBg = new THREE.Color(0x101830), fogDay = scene.fog.color.clone();
  const tipOf = (fl, ring, k) => { const p = fl.rings[ring][k]; p.m.updateWorldMatrix(true, false); return new THREE.Vector3(0, 2, 0).applyMatrix4(p.m.matrixWorld); };
  on(t => {
    // night (S13)
    const nk = Math.min(prog(t, T0(13) - 0.2, 0.7), 1 - prog(t, T0(14) - 0.1, 0.6));
    if (nk > 0.01) { scene.background = nightBg; scene.fog.color.copy(fogDay).lerp(nightBg, nk); } else if (scene.background === nightBg) { scene.background = dayBg; scene.fog.color.copy(fogDay); }
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    sun.intensity = lerp(2.6, 0.15, nk); hemi.intensity = lerp(t >= T0(16) ? hemi.intensity : 1.5, 0.3, nk);
    petalMat.emissiveIntensity = nk * 1.1; glowDiscs.forEach(m => (m.material.opacity = nk * 0.45));
    waterTex.offset.set(t * 0.004, t * 0.012);
    pads.forEach((m, n) => { m.position.y = -0.3 + Math.sin(t * 1.4 + n) * 0.05; m.rotation.z = Math.sin(t * 0.3 + n) * 0.2; });
    strollers.forEach((p, n) => { const a = (n * 0.16 + t * 0.008 * (n % 2 ? 1 : -1)); p.position.set(Math.sin(a) * (LR + 11.5), Math.abs(Math.sin(t * 7 + n)) * 0.1, Math.cos(a) * (LR + 11.5)); });
    show(oBub, t, 0.5, T0(1)); official.rotation.y = Math.PI + Math.sin(t * 3) * 0.3;
    // S1-S4
    show(block, t, T0(1) + 0.2, T0(5) + 0.8);
    if (block.visible) { const melt = prog(t, T0(5) + 0.1, 0.7, ease.in); block.scale.set(1, Math.max(0.01, prog(t, T0(1) + 0.2, 1, ease.out) * (1 - melt)), 1); }
    clones.forEach((m, n) => { show(m, t, T0(3) + 0.3 + n * 0.12, T0(5)); });
    show(lblYawn, t, T0(3) + 2.2, T0(5));
    // the lotus appears (S5) and blooms
    const appear = T0(5) + 0.6;
    flowers.forEach((fl, i) => { const ta = i === 0 ? appear : T0(8) + 0.2 + (i === 1 ? 0 : 1.2); fl.g.visible = t >= ta; if (fl.g.visible) fl.g.scale.setScalar(Math.max(0.01, prog(t, ta, 0.8, ease.back))); });
    // main flower openness over time
    let k0 = 0.12;
    if (t >= appear) k0 = lerp(0.12, 0.95, prog(t, appear + 0.8, D(5) * 0.5, ease.inOut));
    if (t >= T0(6) && t < T0(8)) { const f = (t - T0(6)) * 5; k0 = 0.5 + 0.45 * Math.sign(Math.sin(f)) * Math.min(1, Math.abs(Math.sin(f)) * 3); }
    if (t >= T0(8)) k0 = lerp(0.12, 0.95, prog(t, T0(8) + 2.4, 1.2, ease.inOut));
    setOpen(flowers[0], k0);
    setOpen(flowers[1], 0.12);
    setOpen(flowers[2], lerp(0.12, 0.5, prog(t, T0(8) + 1.4, 1.0, ease.inOut)));
    show(lblNope, t, T0(6) + 0.8, T0(7) + 0.4);
    show(lbl3, t, at(/^three/, T0(8)) ?? T0(8) + 1, T0(9));
    stageL.forEach((l, i) => show(l, t, T0(8) + 0.8 + i * 1.2, T0(9)));
    flowers.forEach(fl => { fl.pod.rotation.y = t * 0.4; });
    // S10 x-ray lake
    const xr = t >= T0(10) && t < T0(11) + 0.3;
    waterMat.opacity = xr ? 0.28 : 0.92; hall.visible = xr; show(lbl2, t, at(/^two/, T0(10)) ?? T0(10) + 2, T0(11)); show(lblEnt, t, T0(10) + 0.8, T0(11));
    walkersU.forEach((p, n) => { p.visible = xr; const f = ((t - T0(10)) * 0.12 + n / 8) % 1; p.position.set(-1.5 + (n % 2) * 3, -9.4, lerp(-110, -6, f)); p.rotation.y = 0; });
    // S12 interior
    const inside = t >= T0(12) && t < T0(13);
    vault.visible = inside; visitors.forEach(v => (v.visible = inside)); show(lblCath, t, T0(12) + 1.5, T0(13));
    // S14 park grows
    parkTrees.forEach((p, n) => { if (p.base) { p.g.visible = true; return; } const ta = T0(14) + 0.3 + ((p.a / (Math.PI * 2)) % 1) * D(14) * 0.7; p.g.visible = t >= ta; if (p.g.visible) p.g.scale.setScalar(Math.max(0.01, prog(t, ta, 0.5, ease.back))); });
    paths.forEach((m, n) => (m.visible = t >= T0(14) + 0.2 + n * 0.08 || t < T0(1)));
    show(lblPark, t, at(/^three/, T0(14)) ?? T0(14) + 2, T0(15));
    // Gus
    let gOn = false;
    if (t >= T0(9) && t < T0(10)) { gOn = true; gus.position.set(0, 1.0, 11.6); gus.rotation.set(0, Math.PI, 0); gus.rotation.z = Math.sin(t * 14) * 0.15; gus.userData.flap(t, false); }
    else if (t >= T0(15) && t < T0(16)) { gOn = true; const tip = tipOf(flowers[0], 0, 0); const land = prog(t, T0(15), 1.0, ease.out); gus.position.copy(tip).add(new THREE.Vector3(0, 0.3 + (1 - land) * 12, (1 - land) * 10)); gus.rotation.set(0, Math.PI * 0.2, 0); gus.userData.flap(t, land < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; const tip = tipOf(flowers[1], 0, 0); gus.position.copy(tip); gus.position.y += 0.2; gus.position.x = flowers[1].x; gus.position.z = flowers[1].z; gus.rotation.set(0, Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    knock.position.set(gus.position.x, gus.position.y + 1.7, gus.position.z); show(knock, t, T0(9) + 0.5, T0(10));
    nectar.position.set(gus.position.x, gus.position.y + 1.7, gus.position.z); show(nectar, t, T0(15) + 1.0, T0(15) + D(15) * 0.55);
    guard.visible = t >= T0(15) && t < T0(16); show(gBub, t, T0(15) + D(15) * 0.55, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.7, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(medal, t, T0(16) + 0.6, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lbl2013, t, at(/^2013/, T0(16)) ?? T0(16) + 1.2, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const BT = flowers[1];
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(-80, 4, k), lerp(2.5, 3.0, k), lerp(40, LR + 16, k)], look: [lerp(-60, 10, k), lerp(2, 2.4, k), lerp(-40, LR + 8, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, SHORE - 14], radius: 70, radius2: 56, height: 6, height2: 16, a0: 0.8, a1: -0.4, lookY: 12 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [12, 4, SHORE + 30], look: [0, 14, SHORE - 14] }, to: { pos: [10, 4, SHORE + 24], look: [0, 16, SHORE - 14] }, push: 0.1, drift: 0.5 })
    .follow(T0(3), (t, u) => { const a = 0.9 - 1.8 * u; return { pos: [Math.sin(a) * 120, 70, -Math.cos(a) * 60 + 60], look: [0, 10, -150] }; })
    .add({ t0: T0(4), from: { pos: [-60, 20, 60], look: [0, 6, 0] }, to: { pos: [-50, 18, 50], look: [0, 6, 0] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 70, radius2: 48, height: 18, height2: 10, a0: -1.2, a1: 0.6, lookY: 9 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 38, radius2: 30, height: 8, height2: 12, a0: 0.8, a1: -0.4, lookY: 9 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [30, 26, 50], look: [0, 10, 0] }, to: { pos: [26, 22, 44], look: [0, 10, 0] }, push: 0 })
    .follow(T0(8), (t, u) => { const a = -0.7 + 1.4 * u; return { pos: [Math.sin(a) * 96, lerp(30, 22, u), Math.cos(a) * 96 + 10], look: [0, 10, 12] }; })
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-5, 3, k), 2.6, lerp(22, 17, k)], look: [0, 2.2, 11] }; })
    .follow(T0(10), (t, u) => { const a = 0.9 - 1.6 * u; return { pos: [Math.sin(a) * 70, lerp(34, 24, u), Math.cos(a) * 70 - 20], look: [0, -6, -30] }; })
    .add({ t0: T0(11), from: { pos: [-40, 14, 60], look: [0, 8, 0] }, to: { pos: [-34, 12, 52], look: [0, 8, 0] }, push: 0 })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u), a = t * 0.5; return { pos: [Math.sin(a) * 0.5, lerp(5, 9, k), Math.cos(a) * 0.5], look: [Math.sin(a + 1.5) * 6, lerp(10, 22, k), Math.cos(a + 1.5) * 6] }; })
    .add({ t0: T0(13), orbit: { center: [0, 0, 6], radius: 80, radius2: 60, height: 14, height2: 8, a0: -0.8, a1: 0.7, lookY: 8 }, push: 0 })
    .follow(T0(14), (t, u) => { const a = 0.4 + 2.2 * u; return { pos: [Math.sin(a) * 190, 70, Math.cos(a) * 190], look: [0, 0, 0] }; })
    .follow(T0(15), (t, u) => { const tip = tipOf(flowers[0], 0, 0); const a = -0.6 + 1.2 * u; return { pos: [tip.x + Math.sin(a) * 9, tip.y + 2.6, tip.z + Math.cos(a) * 9], look: [tip.x, tip.y - lerp(0, 4, u), tip.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 6], radius: 76, radius2: 62, height: 12, height2: 24, a0: 0.9, a1: -0.6, lookY: 20 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 6], radius: 92, radius2: 80, height: 6, height2: 14, a0: -0.8, a1: 0.5, lookY: 22 }, ease: ease.inOut, push: 0, drift: 0 })
    .follow(T0(18), (t, u) => { const tip = tipOf(BT, 0, 0); const c = [BT.x, tip.y, BT.z]; const a = 0.4 + 2.4 * u, r = lerp(6, 4.4, u); return { pos: [c[0] + Math.sin(a) * r, c[1] + 1.8, c[2] + Math.cos(a) * r], look: [c[0], c[1] + 0.7, c[2]] }; });

  dir.punch([T0(2), T0(4), T0(7), T0(11), at(/^three/, T0(8)), at(/^2013/, T0(16)), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(3) + 2.2, T0(6) + 0.8, T0(9) + 0.5, T0(15) + 1.0, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  [0, 1, 2].forEach(i => sfx.push({ t: T0(8) + 0.8 + i * 1.2, type: 'ding' }));
  sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

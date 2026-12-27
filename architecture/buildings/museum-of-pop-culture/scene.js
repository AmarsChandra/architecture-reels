// Museum of Pop Culture (MoPOP), Seattle — Frank Gehry, 2000 — scene + shot list. One block per script sentence.
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };
  const r0 = rng(93);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- Seattle Center ----------------
  kit.plane(scene, [1600, 1600], 0x8fb062, [0, 0.02, 0]);
  kit.box(scene, [150, 0.15, 130], 0xd8d2c6, [0, 0.02, 0]);
  for (let n = 0; n < 70; n++) { const x = (r0() - 0.5) * 360, z = (r0() - 0.5) * 360; if (Math.abs(x) < 90 && Math.abs(z) < 80) continue; if (Math.abs(x) < 8) continue; kit.tree(scene, [x, 0, z], 1.8 + r0() * 1.4); }
  kit.city(scene, [-600, 220, 600, 700], { seed: 31, minH: 14, maxH: 110, cell: 28, fill: 0.55 });
  // the Space Needle
  const needle = new THREE.Group(); scene.add(needle); needle.position.set(-120, 0, -150);
  { const wm = 0xf2efe8; for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; kit.rod(needle, [Math.cos(a) * 16, 0, Math.sin(a) * 16], [Math.cos(a) * 3, 100, Math.sin(a) * 3], 1.1, wm); kit.rod(needle, [Math.cos(a) * 3, 100, Math.sin(a) * 3], [Math.cos(a) * 8, 148, Math.sin(a) * 8], 1.0, wm); }
    kit.rod(needle, [0, 0, 0], [0, 150, 0], 2.2, 0xd8d4cc);
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(22, 12, 6, 32), kit.mat(0xf2efe8)); halo.position.y = 151; needle.add(halo);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(9, 21, 6, 32), kit.mat(0xe8a040)); top.position.y = 157; needle.add(top);
    kit.rod(needle, [0, 160, 0], [0, 184, 0], 0.5, 0xd8d4cc); }
  const lblNeedle = kit.label(scene, 'SPACE NEEDLE', [-92, 110, -150], 22, { color: '#ffffff' }); lblNeedle.visible = false;
  // monorail beam along z, through the site
  const beamY = 8;
  kit.box(scene, [2.2, 1.6, 700], 0xd8d4cc, [0, beamY, 0]);
  for (let z = -340; z <= 340; z += 28) { if (Math.abs(z) < 40) continue; kit.box(scene, [1.6, beamY, 1.6], 0xcfc8ba, [0, 0, z]); }
  const train = new THREE.Group(); scene.add(train); train.position.set(0, beamY + 0.8, -200);
  { const bodyM = kit.mat(0xf2efe8, { roughness: 0.4 }), stripe = kit.mat(0xc8302a), win = kit.mat(0x2a3a4a, { roughness: 0.2, metalness: 0.4 });
    for (let k = 0; k < 3; k++) { const z = -k * 14.6; kit.box(train, [3.4, 3.4, 14], 0, [0, 0, z], { material: bodyM }); kit.box(train, [3.5, 0.6, 14.1], 0, [0, 0.4, z], { material: stripe }); kit.box(train, [3.5, 1.1, 12], 0, [0, 1.6, z], { material: win }); }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), bodyM); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.7, 7); train.add(nose); }

  // ---------------- S1-S4 the tidy box ----------------
  const boxG = new THREE.Group(); scene.add(boxG); boxG.visible = false;
  const tidyM = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.8, transparent: true, opacity: 1 });
  const bParts = [];
  const bp = (sz, p, m = tidyM) => { const b = kit.box(boxG, sz, 0, p, { material: m }); b.userData.home = b.position.clone(); b.userData.v = V((r0() - 0.5) * 50, 20 + r0() * 30, (r0() - 0.5) * 50); b.userData.spin = V(r0() * 4, r0() * 4, r0() * 4); bParts.push(b); return b; };
  bp([60, 18, 40], [-6, 0, 0]);
  for (let k = 0; k < 5; k++) bp([5, 6, 0.3], [-26 + k * 10, 4, 20.2], kit.mat([0xc8302a, 0x3a6ab0, 0xe8b040, 0x7a3aa0, 0x2a9a7a][k]));
  const columns = []; for (let k = 0; k < 6; k++) columns.push(bp([2.2, 16, 2.2], [-28 + k * 9, 0, 24]));
  const ped = bp([58, 4, 8], [-6, 16, 24]); columns.push(ped);
  const lblMus = kit.label(scene, 'MUSEUM', [-6, 22, 21], 4.4, { color: '#222222', stroke: '#ffffff' }); lblMus.visible = false;
  const lblBank = kit.label(scene, 'LOOKS LIKE A BANK', [-6, 34, 22], 6.4, { color: '#ff4a2e', stroke: '#ffffff' }); lblBank.visible = false;
  const allen = kit.person(scene, [10, 0, 46], 2.4);
  const aBub = kit.bubble(scene, 'A museum for rock!', [10, 6, 46], 8); aBub.visible = false;

  // ---------------- the blobs ----------------
  const shingleTex = cvTex(256, 256, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 200 + Math.floor(r0() * 55); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 32 + (y % 2) * 16, y * 32, 30, 30); } g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 32 + 30, 256, 2); });
  shingleTex.repeat.set(6, 4);
  const blobDefs = [
    { name: 'gold', c: 0xd8a838, p: [-25, 0, -8], s: [21, 17, 18], k: 1 },
    { name: 'silver', c: 0xc8ccd2, p: [24, 0, -12], s: [20, 15, 16], k: 2 },
    { name: 'purple', c: 0x8a3ab0, p: [-22, 0, 22], s: [15, 12, 12], k: 3 },
    { name: 'red', c: 0xc8302a, p: [23, 0, 20], s: [14, 13, 12], k: 4 },
    { name: 'blue', c: 0x5aa8e0, p: [0, 13.5, -2], s: [11, 7, 15], k: 5, air: true },
    { name: 'silver2', c: 0xb8bcc4, p: [-6, 0, -34], s: [10, 9, 9], k: 6 },
  ];
  const silverM = c => new THREE.MeshStandardMaterial({ map: shingleTex, color: 0xc8ccd2, roughness: 0.3, metalness: 0.75, transparent: true, opacity: 1, emissive: c, emissiveIntensity: 0 });
  const blobs = blobDefs.map(d => {
    const g = new THREE.SphereGeometry(1, 72, 48); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + 0.16 * Math.sin(3.1 * x + d.k) * Math.sin(2.3 * y + d.k * 2) + 0.1 * Math.sin(4.7 * z + d.k * 3) + 0.08 * Math.sin(6 * (x + z) + d.k); x *= n; y *= n; z *= n; if (!d.air && y < 0) y = 0; else if (d.air) y *= 1; p.setXYZ(i, x, y, z); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, silverM(d.c)); m.position.set(...d.p); m.scale.set(...d.s); m.castShadow = true; m.receiveShadow = true; m.userData = { ...d, color: new THREE.Color(d.c) };
    scene.add(m); m.visible = false;
    // wireframe clone (S8) and ribs (S9)
    const wf = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 2)), new THREE.LineBasicMaterial({ color: 0x3aff8a, transparent: true, opacity: 0.9 })); wf.position.copy(m.position); wf.scale.copy(m.scale).multiplyScalar(1.03); scene.add(wf); wf.visible = false;
    const ribs = new THREE.Group(); ribs.position.copy(m.position); scene.add(ribs); ribs.visible = false;
    for (let k = -2; k <= 2; k++) { const f = k / 3, rr = Math.sqrt(1 - f * f); const rib = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 40, d.air ? Math.PI * 2 : Math.PI), kit.mat(0xe07a2a, { metalness: 0.5 })); rib.scale.set(d.s[0] * rr * 0.95, d.s[1] * rr * 0.95, 1); rib.position.z = f * d.s[2] * 0.9; ribs.add(rib); }
    m.userData.wf = wf; m.userData.ribs = ribs; return m;
  });
  // guitar neck on the roof
  const neckG = new THREE.Group(); scene.add(neckG); neckG.visible = false;
  { const curve = new THREE.QuadraticBezierCurve3(V(-14, 18, -4), V(-4, 34, -10), V(12, 30, -30)); const N = 16;
    for (let i = 0; i < N; i++) { const a = curve.getPoint(i / N), b = curve.getPoint((i + 1) / N); const mid = a.clone().add(b).multiplyScalar(0.5); const seg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, a.distanceTo(b) + 0.05), kit.mat(0x5a3a2a)); seg.position.copy(mid); seg.lookAt(b); neckG.add(seg);
      const fret = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.7, 0.2), kit.mat(0xe8c060, { metalness: 0.7 })); fret.position.copy(a); fret.lookAt(b); neckG.add(fret); }
    for (let s = -1.5; s <= 1.5; s += 0.6) { const pts = []; for (let i = 0; i <= 20; i++) { const q = curve.getPoint(i / 20); const tg = curve.getTangent(i / 20); const side = V(-tg.z, 0, tg.x).normalize(); pts.push(q.clone().addScaledVector(side, s * 0.8).add(V(0, 0.45, 0))); } neckG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff }))); }
    const head = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 6), kit.mat(0xc8302a)); head.position.copy(curve.getPoint(1)); head.lookAt(curve.getPoint(1).add(curve.getTangent(1))); head.translateZ(3); neckG.add(head); }

  // ---------------- S5 the guitars, chopped ----------------
  const guitars = [];
  const gCols = [0xc8302a, 0x3a6ab0, 0xe8b040, 0x8a3ab0];
  const ell = (rx, ry) => { const sh = new THREE.Shape(); sh.absellipse(0, 0, rx, ry, 0, Math.PI * 2); return sh; };
  gCols.forEach((c, n) => {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    const m = kit.mat(c, { roughness: 0.3, metalness: 0.2 });
    const lower = new THREE.Mesh(new THREE.ExtrudeGeometry(ell(4.2, 3.6), { depth: 1.2, bevelEnabled: false }), m);
    const upper = new THREE.Mesh(new THREE.ExtrudeGeometry(ell(3.2, 2.7), { depth: 1.2, bevelEnabled: false }), m); upper.position.x = 4.6;
    const neck = new THREE.Group(); neck.position.x = 7.5; kit.box(neck, [11, 0.6, 1.2], 0x8a5a3a, [5.5, 0.3, 0.6]); kit.box(neck, [2.4, 0.5, 1.6], c, [12, 0.3, 0.6]); neck.rotation.x = Math.PI / 2; neck.position.z = 0.6; neck.position.y = 0;
    const pick = kit.box(lower, [1.6, 0.5, 0.2], 0xffffff, [0.4, -0.25, 1.25]);
    [lower, upper, neck].forEach((p, k) => { p.userData.home = p.position.clone(); p.userData.v = V((r0() - 0.5) * 16, (r0() - 0.5) * 16, (r0() - 0.2) * 10); p.userData.spin = V(r0() * 5, r0() * 5, r0() * 5); g.add(p); });
    g.userData = { n, parts: [lower, upper, neck], target: V(...blobDefs[n].p).add(V(0, 8, 0)), start: V(-60 + n * 40, 70, 40 + (n % 2) * 10) };
    guitars.push(g);
  });
  const chopFx = new THREE.Group(); scene.add(chopFx); chopFx.visible = false;
  for (let k = 0; k < 30; k++) { const sp = new THREE.Mesh(new THREE.TetrahedronGeometry(0.6 + r0() * 0.6), kit.mat(0xffe27a, { emissive: 0xffc040, emissiveIntensity: 0.8 })); sp.userData.v = V((r0() - 0.5) * 2, r0(), (r0() - 0.5) * 2).normalize().multiplyScalar(14 + r0() * 18); chopFx.add(sp); }

  // ---------------- props: drawings, critics, labels ----------------
  const desk = new THREE.Group(); scene.add(desk); desk.position.set(8, 0, 60); desk.visible = false;
  kit.box(desk, [10, 3.4, 6], 0x8a5a3a, [0, 0, 0]);
  const sheetTex = cvTex(256, 180, g => { g.fillStyle = '#f8f6ee'; g.fillRect(0, 0, 256, 180); g.strokeStyle = '#3a4a8a'; g.lineWidth = 3; for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(r0() * 256, r0() * 180); g.bezierCurveTo(r0() * 256, r0() * 180, r0() * 256, r0() * 180, r0() * 256, r0() * 180); g.stroke(); } g.fillStyle = '#c8302a'; g.font = '800 40px Poppins'; g.fillText('???', 90, 100); });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(8, 5.6), new THREE.MeshStandardMaterial({ map: sheetTex })); sheet.rotation.x = -Math.PI / 2 + 0.35; sheet.position.set(0, 3.6, 0); desk.add(sheet);
  const balls = []; for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), kit.mat(0xf8f6ee)); b.userData.d = k * 0.35; b.userData.x = (r0() - 0.5) * 14; b.userData.z = (r0() - 0.5) * 8; desk.add(b); balls.push(b); }
  const drafter = kit.person(desk, [0, 0, -4.2], 2.2);
  const lblDraw = kit.label(scene, 'TOO CURVY TO DRAW', [8, 14, 60], 4.6, { color: '#ff4a2e', stroke: '#ffffff' }); lblDraw.visible = false;
  const lblSoft = kit.label(scene, 'AIRCRAFT SOFTWARE', [0, 44, 0], 7.4, { color: '#3aff8a' }); lblSoft.visible = false;
  const lblRibs = kit.label(scene, 'STEEL RIBS', [0, 40, 0], 8, { color: '#ffb060' }); lblRibs.visible = false;
  const qBub = kit.bubble(scene, 'Wrap it in... what?', [10, 5.6, 46], 4); qBub.visible = false;
  const lblPanels = kit.label(scene, '3,000 PANELS', [0, 31, 0], 5, { color: '#ffffff' }); lblPanels.visible = false;
  const lblShing = kit.label(scene, '21,000 SHINGLES', [0, 23, 0], 5.5, { color: '#ffd84a' }); lblShing.visible = false;
  const lblLoud = kit.label(scene, 'LOUD COLORS', [0, 42, 0], 8, { color: '#ff7ad0' }); lblLoud.visible = false;
  const lblMono = kit.label(scene, 'MONORAIL', [0, 22, 52], 6, { color: '#ffd84a' }); lblMono.visible = false;
  const lbl2000 = kit.label(scene, '2000', [0, 46, 0], 11, { color: '#ffd84a' }); lbl2000.visible = false;
  const critics = [kit.person(scene, [-14, 0, 52], 2.2), kit.person(scene, [-4, 0, 56], 2.2), kit.person(scene, [8, 0, 54], 2.2)]; critics.forEach(c => (c.visible = false));
  const cBubs = [kit.bubble(scene, 'Too loud!', [-14, 5.4, 52], 3.2), kit.bubble(scene, 'A blob?!', [-4, 5.4, 56], 3.2), kit.bubble(scene, 'Ugh!', [8, 5.4, 54], 3.2)]; cBubs.forEach(b => (b.visible = false));
  const lblBlob = kit.label(scene, 'SMASHED GUITAR', [0, 44, 0], 8, { color: '#ffd84a' }); lblBlob.visible = false;
  const lblNo = kit.label(scene, 'NO STRAIGHT WALLS', [0, 36, 0], 5.6, { color: '#ffffff' }); lblNo.visible = false;
  const lblLoud2 = kit.label(scene, 'AS LOUD AS THE SONGS', [0, 48, 0], 7, { color: '#ffd84a' }); lblLoud2.visible = false;
  const title = kit.label(scene, 'MUSEUM OF POP CULTURE', [0, 52, 0], 7.6); title.visible = false;
  const sub = kit.label(scene, 'FRANK GEHRY · 2000', [0, 44, 0], 5.4, { color: '#ffd84a' }); sub.visible = false;
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const gBub = kit.bubble(scene, 'Next stop: rock!', [0, 0, 0], 2.6); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // train timeline: idle far away, runs through during S13 and S15, parks for S18
  const trainZ = t => {
    if (t < T0(13)) return -260;
    if (t < T0(15)) return lerp(-120, 150, prog(t, T0(13), D(13) + D(14), ease.linear));
    if (t < T0(16)) return lerp(-60, 40, prog(t, T0(15), D(15), ease.out));
    if (t < T0(18)) return lerp(40, 120, prog(t, T0(16), T0(18) - T0(16), ease.linear));
    return 70;
  };

  // ---------------- animation ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.8));
    show(aBub, t, T0(0) + 0.6, T0(1)); show(lblNeedle, t, T0(0) + 1.4, T0(1));
    allen.visible = t < T0(5) || (t >= T0(10) && t < T0(11));
    // tidy box
    boxG.visible = t >= T0(1) && t < T0(5) + 0.4;
    if (boxG.visible) {
      pop(boxG, t, T0(1), 0.6);
      columns.forEach((c, k) => { c.visible = t >= T0(3) + 0.2 + k * 0.08; });
      const kb = prog(t, T0(4) + 0.1, 1.2, ease.in);
      bParts.forEach(p => { p.position.copy(p.userData.home).addScaledVector(p.userData.v, kb * 1.2); p.position.y -= kb * kb * 20; p.rotation.set(p.userData.spin.x * kb, p.userData.spin.y * kb, p.userData.spin.z * kb); });
      tidyM.opacity = 1 - prog(t, T0(4) + 0.5, 0.6);
    }
    show(lblMus, t, T0(1) + 0.8, T0(4)); show(lblBank, t, T0(3) + 0.6, T0(4));
    // S5 guitars fly in, then chop
    const chopT = T0(5) + D(5) * 0.55;
    guitars.forEach((g, n) => {
      const t0 = T0(5) + 0.2 + n * 0.25; g.visible = t >= t0 && t < T0(6) + 0.6;
      if (!g.visible) return;
      const k = prog(t, t0, 1.4, ease.out); g.position.lerpVectors(g.userData.start, g.userData.target, k); g.rotation.set(0.4 + Math.sin(t * 2 + n) * 0.2, n * 0.8 + t * 0.6, 0.3);
      const c = prog(t, chopT + n * 0.1, 0.9, ease.out), sh = 1 - prog(t, T0(6), 0.6);
      g.userData.parts.forEach(p => { p.position.copy(p.userData.home).addScaledVector(p.userData.v, c); p.rotation.set(p.userData.spin.x * c, p.userData.spin.y * c, p.userData.spin.z * c + (p === g.userData.parts[2] ? 0 : 0)); });
      g.scale.setScalar(Math.max(0.001, sh));
    });
    chopFx.visible = t >= chopT && t < chopT + 1.2; if (chopFx.visible) { const k = prog(t, chopT, 1.2, ease.out); chopFx.position.set(0, 14, 10); chopFx.children.forEach(s => { s.position.copy(s.userData.v).multiplyScalar(k); s.scale.setScalar(1 - k); }); }
    // S6 blobs pop
    blobs.forEach((b, k) => { const t0 = T0(6) + 0.1 + k * 0.28; b.visible = t >= t0; if (b.visible) { const kk = prog(t, t0, 0.7, ease.back); b.scale.set(...b.userData.s).multiplyScalar(Math.max(0.001, kk)); } });
    show(neckG, t, T0(6) + 2.0, 1e9);
    show(lblBlob, t, T0(6) + 0.6, T0(7)); show(lblNo, t, T0(6) + D(6) * 0.55, T0(7));
    // S7 drawings
    show(desk, t, T0(7), T0(8)); balls.forEach(b => { const k = prog(t, T0(7) + 0.6 + b.userData.d, 0.9); b.position.set(b.userData.x * k, 4 + 6 * Math.sin(k * Math.PI), b.userData.z * k + 1); b.visible = k > 0; });
    show(lblDraw, t, T0(7) + 0.5, T0(8));
    // S8 wireframes, S9-S10 ribs with see-through skin, S11 skin returns
    const wfOn = t >= T0(8) + 0.3 && t < T0(9) + 0.3;
    const skinOp = t < T0(9) ? 1 : t < T0(11) ? 1 - 0.85 * prog(t, T0(9) + 0.2, 0.8) : 0.15 + 0.85 * prog(t, T0(11) + 0.5, D(11) - 0.8);
    blobs.forEach((b, k) => { b.userData.wf.visible = wfOn && b.visible; b.userData.wf.material.opacity = 0.5 + 0.4 * Math.sin(t * 9 + k); b.userData.ribs.visible = t >= T0(9) + 0.3 && t < T0(12); b.material.opacity = skinOp; b.material.depthWrite = skinOp > 0.9; });
    show(lblSoft, t, T0(8) + 0.5, T0(9)); show(lblRibs, t, T0(9) + 0.6, T0(10));
    show(qBub, t, T0(10) + 0.3, T0(11));
    show(lblPanels, t, T0(11) + 0.6, T0(12)); show(lblShing, t, T0(11) + D(11) * 0.45, T0(12));
    // S12 colours
    blobs.forEach((b, k) => { const c = prog(t, T0(12) + 0.3 + k * 0.25, 0.5); b.material.color.setRGB(lerp(0.78, b.userData.color.r, c), lerp(0.8, b.userData.color.g, c), lerp(0.82, b.userData.color.b, c)); b.material.emissiveIntensity = c * (0.12 + 0.08 * Math.sin(t * 2.5 + k * 1.3)); });
    show(lblLoud, t, T0(12) + 0.8, T0(13));
    // S13 train
    train.position.z = trainZ(t);
    show(lblMono, t, T0(13) + 0.8, T0(14));
    // S14 critics
    critics.forEach((c, k) => { c.visible = t >= T0(14) && t < T0(15); });
    cBubs.forEach((b, k) => show(b, t, T0(14) + D(14) * 0.4 + k * 0.35, T0(15)));
    show(lbl2000, t, T0(14) + 0.3, T0(15));
    // S15 Gus on the train roof
    let gOn = false;
    const roof = V(0, beamY + 4.4, train.position.z - 8);
    if (t >= T0(15) && t < T0(16)) { gOn = true; const k = prog(t, T0(15), D(15) * 0.45, ease.out); gus.position.copy(roof).add(V((1 - k) * 18, (1 - k) * 12, (1 - k) * 10)); gus.rotation.set(0, -Math.PI / 2 + 0.3, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(roof); gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 2.2, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.5, T0(16));
    next.position.set(gus.position.x, gus.position.y + 2.2, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(lblLoud2, t, T0(16) + D(16) * 0.5, T0(17));
    show(title, t, T0(17) + 0.3, T0(18)); show(sub, t, T0(17) + 0.8, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const ROOF = () => V(0, beamY + 4.4, 62);
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.1)); const a = lerp(-1.6, 0.4, k), r = lerp(330, 92, k); return { pos: [Math.sin(a) * r, lerp(160, 16, k), Math.cos(a) * r], look: [lerp(-120, 0, k), lerp(90, 10, k), lerp(-150, 0, k)] }; })
    .add({ t0: T0(1), orbit: { center: [-6, 0, 0], radius: 95, radius2: 70, height: 12, height2: 36, a0: -1.4, a1: 1.2, lookY: 10 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(64, 12, u), lerp(8, 18, u), lerp(100, 60, u)], look: [-6, 10, 0] }))
    .add({ t0: T0(3), orbit: { center: [-6, 0, 10], radius: 85, radius2: 60, height: 6, height2: 22, a0: 0.9, a1: -0.6, lookY: 14 }, push: 0 })
    .follow(T0(4), (t, u) => { const a = -0.4 + 1.4 * u; return { pos: [Math.sin(a) * 120, lerp(60, 80, u), Math.cos(a) * 120], look: [0, 10, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 100, radius2: 70, height: 34, height2: 16, a0: 0.7, a1: -1.8, lookY: 18 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 120, radius2: 90, height: 16, height2: 44, a0: -1.6, a1: 0.9, lookY: 12 }, push: 0 })
    .follow(T0(7), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(36, 16, k), lerp(10, 15, k), lerp(86, 76, k)], look: [8, lerp(4, 6, k), 60] }; })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 105, radius2: 80, height: 50, height2: 30, a0: 1.0, a1: 2.8, lookY: 10 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 95, radius2: 70, height: 10, height2: 30, a0: 2.6, a1: 4.4, lookY: 12 }, push: 0 })
    .follow(T0(10), (t, u) => ({ pos: [lerp(34, 22, u), 6, lerp(82, 66, u)], look: [lerp(10, 0, u), lerp(6, 12, u), lerp(46, 0, u)] }))
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 70, radius2: 52, height: 22, height2: 14, a0: -0.6, a1: 1.3, lookY: 12 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 120, radius2: 85, height: 12, height2: 40, a0: 1.8, a1: -0.2, lookY: 14 }, push: 0 })
    .follow(T0(13), (t, u) => { const z = trainZ(t); return { pos: [lerp(30, 18, u), lerp(14, 20, u), lerp(z + 40, z - 30, u)], look: [0, beamY + 1, z] }; })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-40, 26, k), lerp(8, 12, k), lerp(110, 96, k)], look: [0, lerp(16, 10, k), lerp(0, 40, k)] }; })
    .follow(T0(15), (t, u) => { const z = train.position.z - 8; return { pos: [lerp(26, 12, u), beamY + lerp(14, 7, u), z + lerp(26, 14, u)], look: [0, beamY + 4, z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 150, radius2: 100, height: 10, height2: 46, a0: -2.4, a1: 0.2, lookY: 16 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 110, radius2: 100, height: 22, height2: 28, a0: 0.0, a1: 1.6, lookY: 26 }, ease: ease.inOut, push: 0, drift: 0 })
    .follow(T0(18), (t, u) => { const p = gus.position; const a = 0.5 + 1.6 * u; return { pos: [p.x + Math.sin(a) * 12, p.y + 3, p.z + Math.cos(a) * 12], look: [p.x, p.y + 1.2, p.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.6, T0(1) + 0.8, T0(3) + 0.6, T0(6) + 0.6, T0(7) + 0.5, T0(8) + 0.5, T0(9) + 0.6, T0(10) + 0.3, T0(11) + 0.6, T0(12) + 0.8, T0(13) + 0.8, T0(14) + 0.3, T0(15) + D(15) * 0.5, T0(17) + 0.3, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  blobDefs.forEach((d, k) => sfx.push({ t: T0(6) + 0.1 + k * 0.28, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }); sfx.push({ t: T0(4) + 0.3, type: 'thud' }); sfx.push({ t: T0(5) + D(5) * 0.55, type: 'thud' });
  sfx.push({ t: T0(12) + 0.3, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

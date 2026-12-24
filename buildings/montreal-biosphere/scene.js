// Montreal Biosphere (Buckminster Fuller's US pavilion, Expo 67) — scene + shot list. One block per script sentence.
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, renderer } = stage;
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
  const r0 = rng(67);
  if (renderer) renderer.localClippingEnabled = true;

  const R = 38, CY = 24;                     // dome radius and centre height: 76 m wide, 62 m tall
  const C = new THREE.Vector3(0, CY, 0);

  // ---------------- island, river, skyline ----------------
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#7cb257'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 700; n++) { g.fillStyle = r0() < 0.5 ? '#6a9e48' : '#92c46a'; g.fillRect(r0() * 128, r0() * 128, 2, 4); } });
  grassTex.repeat.set(60, 60);
  const island = new THREE.Mesh(new THREE.CircleGeometry(330, 64), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); island.rotation.x = -Math.PI / 2; island.position.y = 0.05; island.receiveShadow = true; scene.add(island);
  kit.water(scene, [3000, 3000], [0, -0.5, 0]);
  const ripples = new THREE.Group(); scene.add(ripples);
  for (let n = 0; n < 600; n++) { const a = r0() * Math.PI * 2, r = 340 + r0() * 400; const m = kit.box(ripples, [3 + r0() * 5, 0.05, 0.3], 0xd8eef6, [Math.cos(a) * r, -0.4, Math.sin(a) * r]); m.rotation.y = r0(); m.userData.ph = r0() * 6; }
  const pathTex = cvTex(64, 64, g => { g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#bfb6a4'; for (let k = 0; k < 64; k += 16) { g.fillRect(k, 0, 1, 64); g.fillRect(0, k, 64, 1); } });
  pathTex.repeat.set(20, 20);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.9 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.1; plaza.receiveShadow = true; scene.add(plaza);
  for (let n = 0; n < 220; n++) { const a = r0() * Math.PI * 2, r = 80 + r0() * 240; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 2.2 + r0() * 1.6); }
  kit.city(scene, [-900, -1100, 900, -650], { seed: 13, minH: 30, maxH: 200, cell: 40, fill: 0.75 });
  // other Expo pavilions (bright boxes + flags)
  const pavs = new THREE.Group(); scene.add(pavs);
  [[-150, 60, 0xd23c3c], [140, 90, 0x2e6fd8], [-110, -140, 0xf2c230], [160, -120, 0x3aa05a], [10, 180, 0xe07a2a], [-210, -30, 0x8a4ad8]].forEach(([x, z, c], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); pavs.add(g); const w = 24 + i * 3; kit.box(g, [w, 14 + (i % 3) * 6, w * 0.8], c, [0, 0, 0]); if (i % 2) { const p = new THREE.Mesh(new THREE.ConeGeometry(w * 0.6, 18, 4), kit.mat(0xf2f2f2)); p.position.y = 14 + (i % 3) * 6 + 9; p.rotation.y = Math.PI / 4; g.add(p); } });
  const flags = []; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = 64; kit.box(scene, [0.3, 12, 0.3], 0xdddddd, [Math.cos(a) * r, 0, Math.sin(a) * r]); const f = kit.box(scene, [3.2, 2, 0.1], [0xd23c3c, 0x2e6fd8, 0xffffff, 0xf2c230, 0x3aa05a][k % 5], [Math.cos(a) * r + 1.6, 10, Math.sin(a) * r], { center: true }); flags.push(f); }
  const client = kit.person(scene, [10, 0, 60], 1.2);
  const cBub = kit.bubble(scene, 'Make them remember us!', [10, 3.0, 60], 1.5); cBub.visible = false;

  // ---------------- S1-S3: the boring box ----------------
  const boxP = kit.box(scene, [50, 18, 40], 0xd8d4cc, [0, 0, 0]); boxP.visible = false;
  const lblYawn = kit.label(scene, 'YAWN...', [0, 28, 0], 7, { color: '#9aa4b0', stroke: '#ffffff' }); lblYawn.visible = false;
  const lblTomorrow = kit.label(scene, 'SHOW US TOMORROW', [0, 36, 0], 6, { color: '#ffd84a' }); lblTomorrow.visible = false;
  const fuller = kit.person(scene, [-8, 0, 58], 1.15); fuller.visible = false;
  kit.box(fuller, [0.5, 0.12, 0.08], 0x111111, [0, 1.5, 0.22]);
  const lblFuller = kit.label(scene, 'BUCKMINSTER FULLER', [-8, 3.4, 58], 0.85, { color: '#ffd84a' }); lblFuller.visible = false;
  const fBub = kit.bubble(scene, 'Triangles!', [-8, 3.0, 58], 1.3); fBub.visible = false;

  // ---------------- the geodesic dome ----------------
  const cutY = -CY + 0.2;                       // sphere below this (local) is underground
  const edgeKey = (a, b) => { const ka = a.toArray().map(v => v.toFixed(2)).join(','), kb = b.toArray().map(v => v.toFixed(2)).join(','); return ka < kb ? ka + '|' + kb : kb + '|' + ka; };
  const ico = new THREE.IcosahedronGeometry(R, 5); const ip = ico.attributes.position;
  const edges = new Map(), faces = [];
  for (let f = 0; f < ip.count; f += 3) { const v = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(ip, f + k)); faces.push(v); for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (Math.min(a.y, b.y) < cutY) continue; edges.set(edgeKey(a, b), [a, b]); } }
  // inner hexagonal layer: the dual of the triangle mesh (face centres of neighbouring faces)
  const vtxFaces = new Map(); faces.forEach((v, fi) => v.forEach(p => { const k = p.toArray().map(x => x.toFixed(2)).join(','); if (!vtxFaces.has(k)) vtxFaces.set(k, []); vtxFaces.get(k).push(fi); }));
  const centres = faces.map(v => v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1 / 3).setLength(R - 2.2));
  const dual = new Map();
  for (const [, fl] of vtxFaces) { // order faces around the vertex by angle and join neighbours
    const pts = fl.map(fi => ({ fi, p: centres[fi] })); const n = pts[0].p.clone().normalize(); const ref = new THREE.Vector3(0, 1, 0).cross(n).lengthSq() > 1e-4 ? new THREE.Vector3(0, 1, 0).cross(n).normalize() : new THREE.Vector3(1, 0, 0); const ref2 = n.clone().cross(ref);
    pts.sort((A, B) => Math.atan2(A.p.dot(ref2), A.p.dot(ref)) - Math.atan2(B.p.dot(ref2), B.p.dot(ref)));
    for (let k = 0; k < pts.length; k++) { const a = pts[k].p, b = pts[(k + 1) % pts.length].p; if (Math.min(a.y, b.y) < cutY + 2) continue; dual.set(edgeKey(a, b), [a, b]); } }
  const strutMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.5, roughness: 0.35, emissive: 0x7ab8ff, emissiveIntensity: 0 });
  const mkStruts = (list, rad) => { const arr = [...list.values()].sort((A, B) => (A[0].y + A[1].y) - (B[0].y + B[1].y)); const geo = new THREE.CylinderGeometry(rad, rad, 1, 5); geo.translate(0, 0.5, 0); const im = new THREE.InstancedMesh(geo, strutMat, arr.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    arr.forEach(([a, b], i) => { const d = b.clone().sub(a); Q.setFromUnitVectors(up, d.clone().normalize()); M.compose(a.clone().add(C), Q, new THREE.Vector3(1, d.length(), 1)); im.setMatrixAt(i, M); }); im.castShadow = true; im.userData.n = arr.length; scene.add(im); return im; };
  const outer = mkStruts(edges, 0.28), inner = mkStruts(dual, 0.22);
  outer.visible = inner.visible = false;
  // ties between the two layers at the vertices
  // acrylic skin
  const burnPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 200);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [burnPlane], emissive: 0x4a90c0, emissiveIntensity: 0.15 });
  const thetaMax = Math.acos(cutY / R) ; // polar angle where the sphere meets the ground
  const skin = new THREE.Mesh(new THREE.SphereGeometry(R + 0.4, 48, 32, 0, Math.PI * 2, 0, Math.PI - Math.acos(-cutY / R) + 0.02), skinMat);
  skin.position.copy(C); skin.visible = false; scene.add(skin);
  // inside: platforms, the escalator and the minirail
  const insideG = new THREE.Group(); scene.add(insideG); insideG.visible = false;
  for (const [x, y, z, w, d] of [[-8, 10, 6, 22, 14], [10, 20, -6, 18, 16], [-4, 30, -10, 16, 12]]) { kit.box(insideG, [w, 0.8, d], 0xe8e4da, [x, y, z]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(insideG, [0.6, y, 0.6], 0xb8b4aa, [x + sx * (w / 2 - 1), 0, z + sz * (d / 2 - 1)]); }
  const escA = new THREE.Vector3(-26, 0.2, 18), escB = new THREE.Vector3(-4, 30, -4);
  const escTex = cvTex(32, 64, g => { g.fillStyle = '#555a60'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#8a9096'; for (let y = 0; y < 64; y += 6) g.fillRect(0, y, 32, 2); }); escTex.repeat.set(1, 20);
  const esc = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, escA.distanceTo(escB)), new THREE.MeshStandardMaterial({ map: escTex, roughness: 0.6 })); esc.position.copy(escA).lerp(escB, 0.5); esc.lookAt(escB); insideG.add(esc);
  const riders = []; for (let k = 0; k < 8; k++) { const p = kit.person(insideG, [0, 0, 0], 0.9); riders.push(p); }
  const RAILY = 9;
  const rail = new THREE.Group(); scene.add(rail); rail.visible = false;
  kit.box(rail, [700, 1.0, 1.4], 0xcfd4da, [0, RAILY - 0.5, 34], { center: true });
  for (let x = -330; x <= 330; x += 22) kit.box(rail, [1.0, RAILY - 1, 1.0], 0xb8bcc2, [x, 0, 34]);
  // the track runs straight through the dome along x at z = 34? keep it inside: bend in via a straight chord at z = 12
  rail.children.forEach(c => { c.position.z = 12; });
  const train = new THREE.Group(); scene.add(train); train.visible = false;
  for (let k = 0; k < 5; k++) { const car = new THREE.Group(); car.position.x = -k * 5.4; train.add(car); kit.box(car, [5, 2.2, 2.4], k % 2 ? 0x2e6fd8 : 0xf2c230, [0, 0, 0]); kit.box(car, [4.4, 1.0, 2.5], 0x9ad0ff, [0, 2.2, 0], { material: new THREE.MeshStandardMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.6 }) }); kit.box(car, [5, 0.2, 2.4], 0xffffff, [0, 3.2, 0]); }
  const lbl76 = kit.label(scene, '76 M WIDE', [0, -3, 44], 6, { color: '#ffd84a' }); lbl76.visible = false;
  const bar76 = new THREE.Group(); scene.add(bar76); bar76.visible = false; kit.rod(bar76, [-R, 3, 44], [R, 3, 44], 0.4, 0xffd84a); kit.rod(bar76, [-R, 1, 44], [-R, 5, 44], 0.4, 0xffd84a); kit.rod(bar76, [R, 1, 44], [R, 5, 44], 0.4, 0xffd84a);
  const lbl62 = kit.label(scene, '62 M TALL', [R + 14, 34, 8], 5.5, { color: '#ffd84a' }); lbl62.visible = false;
  const bar62 = new THREE.Group(); scene.add(bar62); bar62.visible = false; kit.rod(bar62, [R + 6, 0, 8], [R + 6, CY + R, 8], 0.4, 0xffd84a); kit.rod(bar62, [R + 4, CY + R, 8], [R + 8, CY + R, 8], 0.4, 0xffd84a);
  lbl76.position.set(0, 9, 44);
  const lblBubble = kit.label(scene, 'A GIANT SOAP BUBBLE', [0, CY + R + 10, 0], 6.5, { color: '#ffd84a' }); lblBubble.visible = false;
  const crowd = kit.crowd(scene, 140, [-60, 30, 60, 66], 0, 31); crowd.forEach(p => (p.visible = false));
  const lbl9 = kit.label(scene, '9 MILLION VISITORS', [0, CY + R + 10, 0], 6.5, { color: '#ffd84a' }); lbl9.visible = false;
  // welders + sparks
  const scaffold = new THREE.Group(); scene.add(scaffold); scaffold.visible = false;
  const WP = new THREE.Vector3(R * Math.sin(0.5) * 0.0 + 0, CY + R * Math.cos(0.5), R * Math.sin(0.5)); // a spot high on the front of the dome
  kit.box(scaffold, [8, 0.4, 3], 0xc8a040, [WP.x, WP.y - 1.2, WP.z + 2.6]);
  const welders = [kit.person(scaffold, [WP.x - 2, WP.y - 1.0, WP.z + 2.6], 1), kit.person(scaffold, [WP.x + 2, WP.y - 1.0, WP.z + 2.6], 1)];
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
  const sparks = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), sparkMat); m.userData = { vx: (r0() - 0.5) * 6, vy: r0() * 5, vz: r0() * 4, ph: r0() }; scaffold.add(m); sparks.push(m); }
  const lbl1976 = kit.label(scene, '1976', [WP.x, WP.y + 8, WP.z + 4], 5, { color: '#ffd84a' }); lbl1976.visible = false;
  // fire along the burn front
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85 });
  const flameMat2 = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85 });
  const flames = []; for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5, 7), n % 2 ? flameMat : flameMat2); m.userData = { a: n / 70 * Math.PI * 2, ph: r0() * 6 }; scene.add(m); m.visible = false; flames.push(m); }
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x55585c, transparent: true, opacity: 0.55, roughness: 1 });
  const smoke = []; for (let n = 0; n < 50; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(4 + r0() * 4, 10, 8), smokeMat); m.userData = { a: r0() * Math.PI * 2, ph: r0() }; scene.add(m); m.visible = false; smoke.push(m); }
  const lblHalf = kit.label(scene, 'GONE IN ~30 MIN', [0, CY + R + 18, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' }); lblHalf.visible = false;
  const lblCage = kit.label(scene, 'EMPTY BIRDCAGE', [0, CY + R + 10, 0], 6.5, { color: '#ffd84a' }); lblCage.visible = false;
  // fence + keep out
  const fence = new THREE.Group(); scene.add(fence); fence.visible = false;
  for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, r = 52; kit.box(fence, [0.3, 3, 0.3], 0x777777, [Math.cos(a) * r, 0, Math.sin(a) * r]); const a2 = (k + 1) / 60 * Math.PI * 2; kit.rod(fence, [Math.cos(a) * r, 2.6, Math.sin(a) * r], [Math.cos(a2) * r, 2.6, Math.sin(a2) * r], 0.06, 0x999999); kit.rod(fence, [Math.cos(a) * r, 1.4, Math.sin(a) * r], [Math.cos(a2) * r, 1.4, Math.sin(a2) * r], 0.06, 0x999999); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.4), new THREE.MeshBasicMaterial({ map: cvTex(240, 96, g => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, 240, 96); g.fillStyle = '#111111'; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KEEP OUT', 120, 50); }), side: THREE.DoubleSide })); sign.position.set(0, 2.2, 52.2); fence.add(sign);
  const lblYears = kit.label(scene, 'CLOSED FOR YEARS', [0, 9.5, 52], 3.6, { color: '#ff4a2e', stroke: '#ffffff' }); lblYears.visible = false;
  const weeds = []; for (let n = 0; n < 80; n++) { const a = r0() * Math.PI * 2, r = 20 + r0() * 30; const w = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2 + r0() * 2, 5), kit.mat(0x5a8a3a)); w.position.set(Math.cos(a) * r, 1, Math.sin(a) * r); w.visible = false; scene.add(w); weeds.push(w); }
  // the environment museum inside the frame
  const museum = new THREE.Group(); scene.add(museum); museum.visible = false;
  kit.box(museum, [34, 10, 24], 0xf2efe6, [0, 0, -4]); kit.box(museum, [22, 8, 18], 0x9ad0b0, [4, 10, -6]); kit.box(museum, [36, 0.6, 26], 0x3aa05a, [0, 10, -4]);
  for (let k = 0; k < 10; k++) kit.tree(museum, [-14 + k * 3.2, 10.3, 6], 1.1);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(3, 20, 14), new THREE.MeshStandardMaterial({ map: cvTex(128, 64, g => { g.fillStyle = '#2e6fd8'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#3aa05a'; for (let n = 0; n < 14; n++) { g.beginPath(); g.ellipse(r0() * 128, 10 + r0() * 44, 6 + r0() * 10, 4 + r0() * 6, 0, 0, 7); g.fill(); } }) })); globe.position.set(4, 21, -6); museum.add(globe);
  const visitors2 = kit.crowd(scene, 40, [-30, 14, 30, 40], 0, 88); visitors2.forEach(p => (p.visible = false));
  const lblEnv = kit.label(scene, 'ENVIRONMENT MUSEUM', [0, CY + R + 10, 0], 6, { color: '#ffd84a' }); lblEnv.visible = false;
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const gBub = kit.bubble(scene, 'No glass, no bonk!', [0, 0, 0], 2.2); gBub.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, CY + R + 12, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.8, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.8, 5.6, 0.3], 0xd23c3c, [-1.3, 4.4, -0.4]); kit.box(medal, [1.8, 5.6, 0.3], 0xf2c230, [1.3, 4.4, -0.4]); }
  const lblGlow = kit.label(scene, 'A BUBBLE WITH NO BUBBLE', [0, CY + R + 24, 0], 5.5, { color: '#ffd84a' }); lblGlow.visible = false;
  const title = kit.label(scene, 'MONTREAL BIOSPHERE', [0, CY + R + 16, 0], 8); title.visible = false;
  const sub = kit.label(scene, 'Buckminster Fuller · Expo 67', [0, CY + R + 8.5, 0], 4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const TOP = new THREE.Vector3(0, CY + R + 0.4, 0);
  const burnH = t => (t < T0(11) + 0.3 ? 200 : lerp(CY + R + 1, -1, prog(t, T0(11) + 0.3, D(11) * 0.85, ease.inOut)));
  const gusPath = u => { // in through the front lattice, across the inside, out the back top
    const a = new THREE.Vector3(30, 26, 90), b = new THREE.Vector3(8, 22, 30), c = new THREE.Vector3(-6, 30, -10), d = new THREE.Vector3(-20, 58, -60);
    const crv = new THREE.CatmullRomCurve3([a, b, c, d]); return crv.getPoint(u); };
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.8));
    ripples.children.forEach(m => { m.scale.x = 0.7 + 0.3 * Math.sin(t * 1.4 + m.userData.ph); });
    flags.forEach((f, n) => { f.rotation.y = Math.sin(t * 3 + n) * 0.4; });
    show(cBub, t, 0.6, T0(1)); client.rotation.y = Math.sin(t * 3) * 0.3;
    vis(boxP, t, T0(1) + 0.2, T0(4) + 0.3); if (boxP.visible) boxP.scale.set(1, t < T0(4) ? Math.max(0.01, prog(t, T0(1) + 0.2, 0.8, ease.back)) : Math.max(0.01, 1 - prog(t, T0(4), 0.3)), 1);
    show(lblYawn, t, T0(3) + 0.5, T0(4)); show(lblTomorrow, t, T0(3) + 2.2, T0(4));
    fuller.visible = t >= T0(5) && t < T0(7); if (fuller.visible) fuller.rotation.y = Math.sin(t * 2.5) * 0.4;
    show(lblFuller, t, T0(5) + 0.4, T0(5) + D(5) * 0.6 + 0.6); show(fBub, t, T0(5) + D(5) * 0.6 + 0.6, T0(7));
    // the dome builds bottom-up in S6
    const bk = t < T0(6) ? 0 : prog(t, T0(6) + 0.1, D(6) * 0.8, ease.inOut);
    outer.visible = inner.visible = bk > 0;
    outer.count = Math.floor(outer.userData.n * bk); inner.count = Math.floor(inner.userData.n * Math.max(0, bk * 1.1 - 0.1));
    show(bar76, t, at(/^seventy/i, T0(6)) ?? T0(6) + 3, T0(7)); show(lbl76, t, at(/^seventy|^76/i, T0(6)) ?? T0(6) + 3, T0(7));
    show(bar62, t, at(/^sixty|^62/i, T0(6)) ?? T0(6) + 4.5, T0(7)); show(lbl62, t, at(/^sixty|^62/i, T0(6)) ?? T0(6) + 4.5, T0(7));
    // acrylic skin wraps on in S7, burns away in S11
    skin.visible = t >= T0(7) + 0.3 && t < T0(12) + 0.5;
    if (skin.visible) { const k = prog(t, T0(7) + 0.3, D(7) * 0.6, ease.out); skin.scale.setScalar(lerp(0.9, 1, k)); skinMat.opacity = 0.5 * k; }
    burnPlane.constant = burnH(t);
    show(lblBubble, t, at(/^soap/i, T0(7)) ?? T0(7) + 2.5, T0(8));
    // inside + minirail S8 onward
    insideG.visible = t >= T0(8) && t < T0(15);
    rail.visible = t >= T0(8) && t < T0(13);
    train.visible = rail.visible; if (train.visible) { train.position.set(((t - T0(8)) * 16) % 500 - 250, RAILY + 0.6, 12); }
    riders.forEach((p, n) => { const u = ((t * 0.08 + n / riders.length) % 1); p.position.copy(escA).lerp(escB, u).add(new THREE.Vector3(0, 0.4, 0)); p.rotation.y = Math.atan2(escB.x - escA.x, escB.z - escA.z); });
    crowd.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(13); if (p.visible) p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    show(lbl9, t, at(/^nine|^9/i, T0(9)) ?? T0(9) + 1.2, T0(10));
    // welders
    scaffold.visible = t >= T0(10) && t < T0(11) + 1.0;
    sparks.forEach(s => { const u = ((t * 1.6 + s.userData.ph) % 1); s.position.set(WP.x + s.userData.vx * u, WP.y + s.userData.vy * u - 6 * u * u, WP.z + 0.6 + s.userData.vz * u); });
    show(lbl1976, t, at(/^1976|^nineteen/i, T0(10)) ?? T0(10) + 0.8, T0(11));
    // fire
    const h = burnH(t), fireOn = t >= T0(11) + 0.3 && t < T0(12) + 0.4;
    flames.forEach((f, n) => { f.visible = fireOn && h > 0.5; if (!f.visible) return; const yy = Math.max(1, h - CY); const rr = Math.sqrt(Math.max(0, R * R - (h - CY) * (h - CY))); const a = f.userData.a + t * 0.2; f.position.set(Math.cos(a) * rr, h + 1.5 + Math.sin(t * 9 + f.userData.ph) * 0.8, Math.sin(a) * rr); f.scale.set(1, 1 + 0.5 * Math.sin(t * 12 + f.userData.ph), 1); });
    smoke.forEach((s, n) => { s.visible = t >= T0(11) + 0.6 && t < T0(13); if (!s.visible) return; const u = ((t - T0(11)) * 0.25 + s.userData.ph) % 1; const rr = 20 + u * 30; s.position.set(Math.cos(s.userData.a) * rr * 0.6, CY + R + u * 70, Math.sin(s.userData.a) * rr * 0.6); s.scale.setScalar(0.6 + u * 1.5); });
    show(lblHalf, t, at(/^half/i, T0(11)) ?? T0(11) + 2, T0(12));
    show(lblCage, t, at(/^birdcage|^cage/i, T0(12)) ?? T0(12) + 2, T0(13));
    fence.visible = t >= T0(13) && t < T0(15) + 0.4; if (fence.visible) pop(fence, t, T0(13), 0.5);
    weeds.forEach((w, n) => { w.visible = t >= T0(13) + 0.3 + n * 0.012 && t < T0(15) + 0.4; });
    show(lblYears, t, T0(13) + 0.6, T0(14) + 0.4);
    museum.visible = t >= T0(15) + 0.3; if (museum.visible && t < T0(16)) museum.scale.set(1, Math.max(0.01, prog(t, T0(15) + 0.3, 1.2, ease.back)), 1);
    globe.rotation.y = t * 0.6;
    visitors2.forEach((p, n) => { p.visible = t >= T0(15) + 1; if (p.visible) p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    show(lblEnv, t, T0(15) + 1.2, T0(16));
    // Gus
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) { gOn = true; const u = prog(t, T0(16), D(16) + 0.1); const p = gusPath(u), p2 = gusPath(Math.min(1, u + 0.01)); gus.position.copy(p); gus.lookAt(p2); gus.rotateY(Math.PI / 2); gus.userData.flap(t, true); }
    else if (t >= T0(19) - 0.2) { gOn = true; gus.position.copy(TOP).add(new THREE.Vector3(0, 0.3, 0)); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 3, gus.position.z); show(gBub, t, T0(16) + D(16) * 0.45, T0(17));
    next.position.set(gus.position.x, gus.position.y + 3, gus.position.z); show(next, t, T0(19) + 0.3, 1e9);
    // night glow
    strutMat.emissiveIntensity = lerp(0, 0.8, prog(t, T0(17) + 0.4, 2.0));
    show(medal, t, T0(17) + 0.6, T0(18)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(lblGlow, t, T0(17) + D(17) * 0.55, T0(18));
    show(title, t, T0(18) + 0.5, T0(19)); show(sub, t, T0(18) + 1.0, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(-260, 18, k), lerp(60, 4, k), lerp(320, 76, k)], look: [lerp(-60, 8, k), lerp(10, 2.6, k), lerp(120, 60, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 90, radius2: 68, height: 12, height2: 28, a0: 1.3, a1: -0.6, lookY: 8 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(70, -20, u), 9, 80], look: [0, 8, 0] }))
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 140, radius2: 110, height: 40, height2: 60, a0: -0.6, a1: 0.8, lookY: 14 }, push: 0 })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(30, 6, k), lerp(20, 4, k), lerp(100, 68, k)], look: [-8, 2.4, 58] }; })
    .follow(T0(5), (t, u) => { const a = 0.9 - 1.4 * u; return { pos: [-8 + Math.sin(a) * 9, 3.2, 58 + Math.cos(a) * 9], look: [-8, 2.4, 58] }; })
    .follow(T0(6), (t, u) => { const k = ease.inOut(u), a = 0.8 - 1.4 * k, r = lerp(120, 105, k); return { pos: [Math.sin(a) * r, lerp(12, 40, k), Math.cos(a) * r], look: [0, lerp(14, 30, k), 0] }; })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 100, radius2: 85, height: 20, height2: 50, a0: -0.7, a1: 0.6, lookY: 30 }, push: 0 })
    .follow(T0(8), (t, u) => { const tx = train.position.x; return { pos: [lerp(-30, 20, u), RAILY + 6, 26], look: [lerp(-10, 10, u), RAILY + 4, 0] }; })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 110, radius2: 95, height: 10, height2: 30, a0: 0.4, a1: -0.6, lookY: 26 }, push: 0 })
    .follow(T0(10), (t, u) => { const a = -0.6 + 2.0 * u; return { pos: [WP.x + Math.sin(a) * 14, WP.y + 4, WP.z + Math.cos(a) * 14], look: [WP.x, WP.y, WP.z + 2] }; })
    .follow(T0(11), (t, u) => { const k = ease.out(u), a = -0.4 + 0.9 * u; return { pos: [Math.sin(a) * lerp(70, 110, k), lerp(70, 30, k), Math.cos(a) * lerp(70, 110, k)], look: [0, lerp(50, 24, k), 0] }; })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 95, radius2: 70, height: 14, height2: 40, a0: 0.9, a1: -0.4, lookY: 28 }, push: 0 })
    .follow(T0(13), (t, u) => { const x = lerp(-16, 16, u); return { pos: [x, 4.5, 78], look: [x * 0.2, 6, 44] }; })
    .follow(T0(14), (t, u) => { const k = ease.out(u); return { pos: [lerp(10, 60, k), lerp(5, 40, k), lerp(66, 100, k)], look: [0, 22, 0] }; })
    .follow(T0(15), (t, u) => { const a = 1.0 - 1.4 * u; return { pos: [Math.sin(a) * 30, lerp(16, 26, u), Math.cos(a) * 30], look: [0, 12, -4] }; })
    .follow(T0(16), (t, u) => { const p = gus.position; const ahead = gusPath(Math.min(1, prog(t, T0(16), D(16) + 0.1) + 0.06)); return { pos: [p.x + 6, p.y + 3, p.z + 12], look: [ahead.x, ahead.y, ahead.z] }; })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 120, radius2: 100, height: 14, height2: 30, a0: 1.0, a1: -0.4, lookY: 34 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 115, radius2: 105, height: 16, height2: 20, a0: -0.4, a1: 0.4, lookY: 40 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [TOP.x, TOP.y, TOP.z], radius: 9, radius2: 7, height: 3, height2: 2.2, a0: 0.5, a1: 2.6, lookY: 1.4 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(11) + 0.3, at(/^nine|^9/i, T0(9)), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 0.5, T0(3) + 2.2, T0(5) + 0.4, T0(13) + 0.6, T0(15) + 1.2, T0(16) + D(16) * 0.45, T0(17) + 0.6, T0(18) + 0.5, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.3, type: 'ding' }); sfx.push({ t: T0(17) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

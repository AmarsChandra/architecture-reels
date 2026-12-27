// Casa Batlló (Antoni Gaudí, Barcelona) — scene + shot list. One block per script sentence.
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
  const r0 = rng(41);
  const FW = 16, FH = 26, FZ = 10;               // facade width, height, front plane z

  // ---------------- the street (Passeig de Gràcia) ----------------
  const paveTex = cvTex(64, 64, g => { g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b8ae9c'; for (let k = 0; k < 64; k += 16) { g.fillRect(k, 0, 1, 64); g.fillRect(0, k, 64, 1); } g.fillStyle = '#c8bfae'; for (let n = 0; n < 30; n++) g.fillRect(r0() * 64, r0() * 64, 3, 3); });
  paveTex.repeat.set(160, 60);
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(900, 300), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 })); pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0, 0); pave.receiveShadow = true; scene.add(pave);
  const roadTex = cvTex(128, 64, g => { g.fillStyle = '#55575c'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#f2f2f2'; g.fillRect(0, 31, 64, 2); for (let n = 0; n < 60; n++) { g.fillStyle = r0() < 0.5 ? '#4c4e52' : '#606266'; g.fillRect(r0() * 128, r0() * 64, 2, 2); } });
  roadTex.repeat.set(90, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(900, 18), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.04, 30); road.receiveShadow = true; scene.add(road);
  const nbTex = (base, win) => cvTex(64, 64, g => { g.fillStyle = base; g.fillRect(0, 0, 64, 64); g.fillStyle = win; g.fillRect(18, 14, 28, 38); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(16, 52, 32, 4); });
  const nbMats = ['#e8dcc4', '#d9c7a8', '#efe6d6', '#cdb898', '#e2d2c2'].map(c => { const tx = nbTex(c, '#4a5560'); return tx; });
  const neighbour = (x, z, w, h, face) => { const tx = nbMats[Math.floor(r0() * nbMats.length)].clone(); tx.needsUpdate = true; tx.repeat.set(Math.round(w / 3.4), Math.round(h / 4.2)); const m = kit.box(scene, [w, h, 20], 0, [x, 0, z], { material: new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85 }) }); kit.box(scene, [w + 0.6, 0.8, 20.6], 0xb8a888, [x, h, z]); return m; };
  // our block's row (z = 0) and the row across the street (z = 60)
  { let x = FW / 2 + 0.2; for (let n = 0; n < 12; n++) { const w = 14 + r0() * 6, h = 22 + r0() * 8; neighbour(x + w / 2, 0, w, h); x += w + 0.2; } }
  { let x = -FW / 2 - 0.2; for (let n = 0; n < 12; n++) { const w = 14 + r0() * 6, h = 22 + r0() * 8; neighbour(x - w / 2, 0, w, h); x -= w + 0.2; } }
  { let x = -200; for (let n = 0; n < 24; n++) { const w = 14 + r0() * 6, h = 22 + r0() * 8; neighbour(x + w / 2, 60, w, h); x += w + 0.2; } }
  kit.city(scene, [-500, -320, 500, -30], { seed: 9, minH: 18, maxH: 34, cell: 24, fill: 0.85 });
  for (let n = 0; n < 40; n++) { const x = -200 + n * 10; if (Math.abs(x) > 26) kit.tree(scene, [x, 0, 19.5], 2.0); kit.tree(scene, [x + 5, 0, 40.5], 2.0); }
  const lamps = []; for (let n = 0; n < 12; n++) { const x = -110 + n * 20; kit.box(scene, [0.3, 6, 0.3], 0x2a2a2a, [x, 0, 18]); kit.box(scene, [1.2, 0.6, 1.2], 0xf2e0a0, [x, 6, 18]); }
  const cars = []; for (let n = 0; n < 16; n++) { const lane = n % 2; const c = kit.car(scene, [0, 0, lane ? 26 : 34], [0xd23c3c, 0xf2c230, 0x2e6fd8, 0x222222, 0xffffff][n % 5], lane ? 0 : Math.PI); c.userData = { x0: -220 + n * 28, sp: lane ? 11 : -11 }; cars.push(c); }
  const walkers = kit.crowd(scene, 36, [-60, 13, 60, 18], 0, 12);

  // ---------------- the house: shared body ----------------
  const fade = []; // materials that go see-through for the light-well x-ray
  const fm = (m) => { m.transparent = true; fade.push(m); return m; };
  const bodyMat = fm(new THREE.MeshStandardMaterial({ color: 0xe6d8bc, roughness: 0.85 }));
  const body = kit.box(scene, [FW, FH, 19.6], 0, [0, 0, 0], { material: bodyMat });

  // the plain block (before)
  const plainTex = nbTex('#e3d6bd', '#4a5560'); plainTex.repeat.set(4, 6);
  const plainMat = fm(new THREE.MeshStandardMaterial({ map: plainTex, roughness: 0.85 }));
  const plainFront = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), plainMat); plainFront.position.set(0, FH / 2, FZ + 0.05); scene.add(plainFront);
  const owner = kit.person(scene, [4, 0, 16], 1.1), ownerBub = kit.bubble(scene, 'Make it famous!', [4, 2.7, 16], 1.1); ownerBub.visible = false;
  const gaudi = kit.person(scene, [-4, 0, 15], 1.2); gaudi.visible = false;
  const beard = kit.box(gaudi, [0.34, 0.3, 0.16], 0xf2f2f2, [0, 1.25, 0.18]);
  const lblG = kit.label(scene, 'GAUDÍ', [-4, 3.2, 15], 0.9, { color: '#ffd84a' }); lblG.visible = false;
  const gBubN = kit.bubble(scene, 'No. Remodel it.', [-4, 3.0, 15], 1.2); gBubN.visible = false;
  // wrecking ball on a crane
  const crane = new THREE.Group(); crane.position.set(24, 0, 26); scene.add(crane); crane.visible = false;
  kit.box(crane, [6, 2.4, 3], 0xf2c230, [0, 0, 0]); kit.box(crane, [2.4, 2, 2.6], 0x333333, [-1.6, 2.4, 0]);
  const boom = new THREE.Group(); boom.position.set(0, 2.6, 0); crane.add(boom); boom.rotation.z = 1.05;
  kit.box(boom, [0.8, 30, 0.8], 0xf2c230, [0, 0, 0]);
  const swing = new THREE.Group(); scene.add(swing); swing.visible = false;
  const cable = kit.rod(swing, [0, 0, 0], [0, -14, 0], 0.08, 0x222222);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.8, 20, 14), kit.mat(0x2a2a2a, { metalness: 0.6, roughness: 0.4 })); ball.position.y = -15.5; swing.add(ball);
  const lblKeep = kit.label(scene, 'REMODEL, NOT DEMOLISH', [0, 31, 10], 3.4, { color: '#ffd84a' }); lblKeep.visible = false;

  // ---------------- the creature facade ----------------
  const mosaicTex = cvTex(512, 832, g => {
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 512, 832);
    const cols = ['#2f8fd0', '#43b39a', '#5ac06a', '#1f5fa8', '#e7a43c', '#d86a8a', '#8fd0e8', '#3aa0b8'];
    for (let n = 0; n < 5200; n++) { const y = r0() * 600, x = r0() * 512; g.fillStyle = cols[Math.floor(r0() * cols.length)]; g.globalAlpha = 0.55 + r0() * 0.45; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + r0() * 6, y + r0() * 4); g.lineTo(x + r0() * 4, y + 3 + r0() * 6); g.fill(); }
    g.globalAlpha = 1;
    for (let n = 0; n < 90; n++) { const x = r0() * 512, y = r0() * 600, r = 5 + r0() * 5; g.fillStyle = ['#2a6fc0', '#2fa07a', '#d86a8a', '#e7a43c'][n % 4]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.stroke(); }
    // the stone "bones" level at the bottom (v < 0.3)
    g.fillStyle = '#e2d4b4'; g.fillRect(0, 600, 512, 232);
    g.fillStyle = '#c9b892'; for (let n = 0; n < 400; n++) g.fillRect(r0() * 512, 600 + r0() * 232, 3, 2);
  });
  const facade = new THREE.Group(); scene.add(facade);
  const wav = (x, y) => 0.55 * Math.sin(x * 0.8 + y * 0.35) + 0.35 * Math.sin(y * 0.6 - x * 0.3);
  const fGeo = new THREE.PlaneGeometry(FW, FH, 64, 104);
  { const p = fGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + FH / 2; p.setZ(i, wav(x, y) + 0.7); } fGeo.computeVertexNormals(); }
  const facadeMat = fm(new THREE.MeshStandardMaterial({ map: mosaicTex, roughness: 0.35, metalness: 0.15 }));
  const fMesh = new THREE.Mesh(fGeo, facadeMat); fMesh.position.set(0, FH / 2, FZ); fMesh.castShadow = true; facade.add(fMesh);
  const zAt = (x, y) => FZ + wav(x, y) + 0.7;
  // windows (organic dark ovals) on floors 2-5
  const darkMat = fm(new THREE.MeshStandardMaterial({ color: 0x3c4c5c, roughness: 0.3, metalness: 0.3 }));
  const conform = (geo, x0, y0, sx = 1, sy = 1) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, wav(x0 + p.getX(i) * sx, y0 + p.getY(i) * sy) - wav(x0, y0)); geo.computeVertexNormals(); return geo; };
  for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) { const x = -5 + k * 5, y = 10.2 + f * 3.9; const m = new THREE.Mesh(conform(new THREE.CircleGeometry(1, 20, 0, Math.PI * 2), x, y, 1.5, 1.3), darkMat); m.scale.set(1.5, 1.3, 1); m.position.set(x, y, zAt(x, y) + 0.15); facade.add(m); }
  // big piano-nobile openings and bone columns at the bottom
  const big = new THREE.Mesh(conform(new THREE.PlaneGeometry(14.4, 4.6, 40, 12), 0, 5.4), darkMat); big.position.set(0, 5.4, zAt(0, 5.4) + 0.06); facade.add(big);
  const door = new THREE.Mesh(conform(new THREE.PlaneGeometry(3.4, 2.8, 10, 8), 4.4, 1.4), darkMat); door.position.set(4.4, 1.4, zAt(4.4, 1.4) + 0.06); facade.add(door);
  const boneMat = fm(new THREE.MeshStandardMaterial({ color: 0xeadfc6, roughness: 0.6 }));
  const bonePts = []; for (let k = 0; k <= 20; k++) { const v = k / 20; bonePts.push(new THREE.Vector2(0.32 + 0.22 * Math.pow(Math.abs(Math.sin(v * Math.PI * 2.5)), 2) + (v < 0.08 || v > 0.92 ? 0.25 : 0), v * 5.2)); }
  const boneGeo = new THREE.LatheGeometry(bonePts, 12);
  const bones = []; for (let k = 0; k < 6; k++) { const x = -6.9 + k * 2.76; const b = new THREE.Mesh(boneGeo, boneMat); b.position.set(x, 3.0, zAt(x, 5) + 0.55); b.castShadow = true; facade.add(b); bones.push(b); }
  kit.box(facade, [FW, 0.6, 1.4], 0, [0, 8.0, FZ + 1.2], { material: boneMat });
  // balconies = masks
  const maskMat = fm(new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.45, metalness: 0.3 }));
  const masks = [];
  for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) { if (f === 0 && k === 1) continue; const x = -5 + k * 5, y = 9.0 + f * 3.9; const g = new THREE.Group(); g.position.set(x, y, zAt(x, y) + 0.1); facade.add(g);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), maskMat); shell.rotation.x = Math.PI / 2; shell.scale.set(1.35, 0.45, 0.8); g.add(shell);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), darkMat); e.scale.set(1, 0.7, 1); e.position.set(sx * 0.5, 0.1, 0.47); g.add(e); }
    masks.push(g); }
  // glints that sparkle on the mosaic
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glints = []; for (let n = 0; n < 140; n++) { const x = (r0() - 0.5) * FW * 0.95, y = 9 + r0() * 16.5; const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glintMat); m.position.set(x, y, zAt(x, y) + 0.12); m.userData.ph = r0() * 20; facade.add(m); glints.push(m); }
  facade.visible = false;
  const lblBones = kit.label(scene, 'HOUSE OF BONES', [0, 30.5, 10], 3.6, { color: '#ffd84a' }); lblBones.visible = false;
  const lblMask = kit.label(scene, 'BALCONY = MASK', [0, 30.5, 10], 3.4, { color: '#ffd84a' }); lblMask.visible = false;

  // ---------------- the light well (x-ray) ----------------
  const well = new THREE.Group(); well.position.set(0, 0, -1); scene.add(well); well.visible = false;
  const gradTex = cvTex(64, 256, g => { for (let y = 0; y < 256; y += 8) { const k = y / 256; for (let x = 0; x < 64; x += 8) { const c = new THREE.Color().setHSL(0.58, 0.75, 0.22 + k * 0.62 + (r0() - 0.5) * 0.05); g.fillStyle = '#' + c.getHexString(); g.fillRect(x, y, 7, 7); } } });
  gradTex.wrapS = THREE.RepeatWrapping; gradTex.repeat.set(2, 1);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.7, side: THREE.DoubleSide });
  const walls = [];
  for (const [rx, ry, px, pz] of [[0, 0, 0, -1], [0, Math.PI / 2, -1, 0], [0, -Math.PI / 2, 1, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, FH), wallMat); m.rotation.y = ry; m.position.set(px, FH / 2, pz); well.add(m); walls.push(m); }
  const wellWins = []; for (let f = 0; f < 6; f++) for (const side of [-1, 0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); m.userData = { f, side }; well.add(m); wellWins.push(m); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, FH, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = FH / 2; well.add(beam);
  const tenant = kit.person(well, [0, 0.4, 0], 1.0);
  const lblDark = kit.label(scene, 'DARK DOWN HERE', [0, 15.5, 6], 2.3, { color: '#ff4a2e', stroke: '#ffffff' }); lblDark.visible = false;
  const lblBlue = kit.label(scene, 'DARK TOP, PALE BOTTOM', [0, 19, 6], 2.0, { color: '#ffd84a' }); lblBlue.visible = false;
  const lblSame = kit.label(scene, 'SAME LIGHT EVERYWHERE', [0, 10, 8], 1.9, { color: '#ffd84a' }); lblSame.visible = false;
  const wellW = t => t < T0(10) ? 2.2 : lerp(2.2, 7.5, prog(t, T0(10) + 0.4, D(10) * 0.4, ease.inOut));

  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(FW, FH, 19.6)), new THREE.LineBasicMaterial({ color: 0x8a6a3a })); edges.position.set(0, FH / 2, 0); scene.add(edges); edges.visible = false;
  const slabs = new THREE.Group(); scene.add(slabs); slabs.visible = false; for (let f = 1; f < 6; f++) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(FW, 19.6)), new THREE.LineBasicMaterial({ color: 0xb08a50 })); l.rotation.x = -Math.PI / 2; l.position.y = f * 4.4; slabs.add(l); }
  // ---------------- the dragon roof + tower ----------------
  const roof = new THREE.Group(); scene.add(roof); roof.visible = false;
  const scaleTex = cvTex(256, 128, g => { for (let y = 0; y < 128; y += 10) for (let x = 0; x < 256; x += 14) { const ox = (y / 10) % 2 ? 7 : 0; const hue = 0.33 + 0.35 * (x / 256) + 0.05 * Math.sin(y * 0.2); const c = new THREE.Color().setHSL(hue % 1, 0.6, 0.45 + 0.1 * Math.sin(x * 0.3)); g.fillStyle = '#' + c.getHexString(); g.beginPath(); g.arc(x + ox, y, 8, 0, Math.PI); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; g.stroke(); } });
  scaleTex.repeat.set(3, 2);
  const scaleMat = new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.25, metalness: 0.45, emissive: 0x112222 });
  const hump = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, FW - 4, 28, 1, false, -Math.PI / 2, Math.PI), scaleMat); hump.rotation.z = Math.PI / 2; hump.scale.set(1, 1, 1.25); hump.position.set(2, FH, FZ - 2.4); hump.castShadow = true; roof.add(hump);
  const spine = []; for (let k = 0; k < 13; k++) { const x = -4 + k * 1.0; const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), kit.mat(k % 2 ? 0xe9a23b : 0xf2e6c8, { roughness: 0.3 })); m.position.set(x, FH + 4.15, FZ - 2.4); m.scale.y = 1.3; roof.add(m); spine.push(m); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 10), scaleMat); tail.rotation.z = -Math.PI / 2; tail.position.set(10.4, FH + 1, FZ - 2.4); roof.add(tail);
  // twisted chimneys with mosaic caps
  for (let k = 0; k < 5; k++) { const x = -5 + k * 2.6, z = -3 + (k % 2) * 2.4; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 3.2, 8), kit.mat(0xd9c7a2)); c.position.set(x, FH + 1.6, z); c.rotation.y = k; roof.add(c); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), kit.mat([0x2f8fd0, 0x43b39a, 0xe7a43c, 0xd86a8a, 0x5ac06a][k], { roughness: 0.3 })); cap.position.set(x, FH + 3.5, z); roof.add(cap); }
  const tower = new THREE.Group(); tower.position.set(-6.2, FH, FZ - 2.4); scene.add(tower); tower.visible = false;
  { const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 7, 16), new THREE.MeshStandardMaterial({ map: mosaicTex, roughness: 0.4 })); shaft.position.y = 3.5; tower.add(shaft);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), kit.mat(0xe7a43c, { roughness: 0.3, metalness: 0.3 })); bulb.position.y = 7.6; bulb.scale.y = 1.2; tower.add(bulb);
    for (const [sx, sy, sz] of [[2.6, 0.5, 0.5], [0.5, 2.6, 0.5], [0.5, 0.5, 2.6]]) kit.box(tower, [sx, sy, sz], 0xf2e6c8, [0, 10.0 - sy / 2, 0]); }
  const lblDragon = kit.label(scene, "DRAGON'S BACK", [2, 37, 8], 3.6, { color: '#ffd84a' }); lblDragon.visible = false;
  const lblLance = kit.label(scene, "THE KNIGHT'S LANCE", [-6.2, 38.6, 7.6], 2.0, { color: '#ffd84a' }); lblLance.visible = false;
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const gBub = kit.bubble(scene, 'WHEEE!', [0, 0, 0], 1.3); gBub.visible = false;
  const crowd = kit.crowd(scene, 80, [-30, 12, 30, 19], 0, 77); crowd.forEach(p => (p.visible = false));
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(2, 41, 8);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.4, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [0.9, 2.8, 0.12], 0xd23c3c, [-0.6, 2.1, -0.2]); kit.box(medal, [0.9, 2.8, 0.12], 0xf2c230, [0.6, 2.1, -0.2]); }
  const lblUnesco = kit.label(scene, 'UNESCO 2005', [2, 46.5, 8], 3.8, { color: '#ffd84a' }); lblUnesco.visible = false;
  const title = kit.label(scene, 'CASA BATLLÓ', [1, 44, 8], 5.2); title.visible = false;
  const sub = kit.label(scene, 'Barcelona · Antoni Gaudí', [1, 40.2, 8], 2.4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const CROSS = new THREE.Vector3(-6.2, FH + 10.6, FZ - 2.4);
  const SLIDE0 = new THREE.Vector3(1, FH + 4.6, FZ - 2.4), SLIDE1 = new THREE.Vector3(1.5, FH + 0.6, FZ + 1.6);
  const xrayK = t => (t < T0(8) ? 0 : t < T0(12) ? prog(t, T0(8), 0.8) : 1 - prog(t, T0(12), 0.6));
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    cars.forEach(c => { c.position.x = ((c.userData.x0 + t * c.userData.sp) % 440 + 660) % 440 - 220; });
    walkers.forEach((p, n) => { p.position.x = ((n * 3.4 + t * (n % 2 ? 1.2 : -1.2)) % 120 + 180) % 120 - 60; p.rotation.y = n % 2 ? Math.PI / 2 : -Math.PI / 2; });
    show(ownerBub, t, 0.6, T0(1)); owner.rotation.y = Math.sin(t * 3) * 0.3;
    // wrecking ball S1-S2
    vis(crane, t, T0(1), T0(3)); swing.visible = crane.visible;
    if (swing.visible) { const tip = new THREE.Vector3(0, 30, 0).applyEuler(boom.rotation).add(new THREE.Vector3(24, 2.6, 26)); swing.position.copy(tip); swing.rotation.z = -0.55 * Math.sin((t - T0(1)) * 2.4); swing.rotation.x = 0.3 * Math.sin((t - T0(1)) * 2.4); }
    // Gaudí says no
    gaudi.visible = t >= T0(3) && t < T0(5); if (gaudi.visible) gaudi.rotation.y = Math.sin(t * 9) * 0.5;
    show(lblG, t, T0(3) + 0.3, T0(3) + 1.4); show(gBubN, t, T0(3) + 1.4, T0(5)); show(lblKeep, t, T0(3) + 2.6, T0(5));
    // the creature grows over the plain block in S5
    const grow = t < T0(5) ? 0 : prog(t, T0(5) + 0.2, D(5) * 0.85, ease.inOut);
    plainFront.visible = grow < 1; facade.visible = grow > 0;
    if (facade.visible) { facade.scale.set(1, 1, grow); facade.position.z = FZ * (1 - grow); }
    bones.forEach((b, n) => { const k = prog(t, T0(6) + 0.2 + n * 0.12, 0.4, ease.back); b.scale.set(t < T0(6) ? 1 : 1 + 0.4 * Math.sin(k * Math.PI), 1, t < T0(6) ? 1 : 1 + 0.4 * Math.sin(k * Math.PI)); });
    const mt = at(/^balcon/i, T0(6)) ?? T0(6) + D(6) * 0.5;
    masks.forEach((m, n) => { m.rotation.z = t >= mt && t < T0(7) ? 0.25 * Math.sin((t - mt) * 8 + n) : 0; });
    show(lblBones, t, T0(6) + 0.3, mt); show(lblMask, t, mt, T0(7));
    glints.forEach(g => { const s = t >= T0(7) && xrayK(t) === 0 ? Math.max(0, Math.sin(t * 3.2 + g.userData.ph) - 0.6) * 6 : 0; g.scale.setScalar(0.01 + s); g.rotation.y = t * 2; });
    // x-ray light well S8-S11
    const xk = xrayK(t); fade.forEach(m => { m.opacity = 1 - 0.65 * xk; m.depthWrite = xk < 0.5; }); if (xk > 0.6) facade.visible = false;
    well.visible = xk > 0; edges.visible = slabs.visible = xk > 0.3;
    if (well.visible) { const w = wellW(t); walls[0].scale.x = w / 2; walls[0].position.z = -w / 2; walls[1].scale.x = w / 2; walls[1].position.x = -w / 2; walls[2].scale.x = w / 2; walls[2].position.x = w / 2; beam.scale.set(w * 0.42, 1, w * 0.42);
      const tiled = t >= T0(10) + D(10) * 0.55; if (tiled && !wallMat.map) { wallMat.map = gradTex; wallMat.color.set(0xffffff); wallMat.needsUpdate = true; } if (!tiled && wallMat.map) { wallMat.map = null; wallMat.color.set(0x3a3a3a); wallMat.needsUpdate = true; }
      beam.material.opacity = t < T0(10) ? 0.05 : lerp(0.05, 0.28, prog(t, T0(10) + 0.4, 1.5));
      const winGrow = prog(t, T0(11) + 0.3, D(11) * 0.6, ease.out);
      wellWins.forEach(m => { const { f, side } = m.userData; const depth = 1 - f / 5; const sz = 0.9 + winGrow * depth * 1.3; m.scale.set(sz * 0.8, sz, 1); const y = 2.6 + f * 4.0; if (side === 0) m.position.set(0, y, -w / 2 + 0.03), m.rotation.y = 0; else m.position.set(side * (w / 2 - 0.03), y, 0), m.rotation.y = -side * Math.PI / 2; m.material.color.setHSL(0.13, 0.9, t < T0(10) ? 0.25 : 0.75); });
      tenant.rotation.y = Math.sin(t * 3) * 0.4; }
    show(lblDark, t, T0(8) + 1.2, T0(9) + 0.4); show(lblBlue, t, T0(10) + D(10) * 0.55, T0(11)); show(lblSame, t, T0(11) + D(11) * 0.5, T0(12));
    // dragon roof S13 and tower S14
    roof.visible = t >= T0(13) + 0.2; if (roof.visible) { const k = prog(t, T0(13) + 0.2, 1.0, ease.back); roof.scale.set(1, Math.max(0.01, k), 1); roof.position.y = FH * (1 - Math.max(0.01, k)); }
    scaleTex.offset.x = t * 0.03; spine.forEach((s, n) => { s.position.y = FH + 4.15 + (t >= T0(13) ? 0.15 * Math.sin(t * 5 - n * 0.6) : 0); });
    show(lblDragon, t, T0(13) + 1.0, T0(14));
    tower.visible = t >= T0(14) + 0.2; if (tower.visible) { const k = prog(t, T0(14) + 0.4, 1.2, ease.back); tower.scale.set(1, Math.max(0.01, k), 1); tower.rotation.z = t < T0(15) ? -0.12 * Math.sin(prog(t, T0(14) + 1.4, 1.2) * Math.PI) : 0; }
    show(lblLance, t, T0(14) + 1.6, T0(15));
    // Gus
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const land = prog(t, T0(15), D(15) * 0.3, ease.out), sl = prog(t, T0(15) + D(15) * 0.45, D(15) * 0.45, ease.in);
      if (sl <= 0) gus.position.copy(SLIDE0).add(new THREE.Vector3((1 - land) * 8, (1 - land) * 5, (1 - land) * 6)); else gus.position.copy(SLIDE0).lerp(SLIDE1, sl).add(new THREE.Vector3(0, -sl * (1 - sl) * 0.5, 0));
      gus.rotation.set(sl > 0 ? 0.5 : 0, 0, sl > 0 ? Math.sin(t * 20) * 0.15 : 0); gus.userData.flap(t, land < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(CROSS); gus.rotation.set(0, Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.5, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    crowd.forEach((p, n) => { p.visible = t >= T0(16); if (p.visible) { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; p.rotation.y = Math.PI; } });
    show(medal, t, T0(16) + 0.6, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(lblUnesco, t, at(/^unesco/i, T0(16)) ?? T0(16) + 1.2, T0(17));
    show(title, t, T0(17) + 0.5, T0(18)); show(sub, t, T0(17) + 1.0, T0(18));
  });

  // ---------------- camera ----------------
  const C = [0, 13, FZ];
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(-150, 10, k), lerp(5, 3.0, k), lerp(26, 24, k)], look: [lerp(-60, 2, k), lerp(4, 5, k), lerp(12, 12, k)] }; })
    .follow(T0(1), (t, u) => { const a = 0.9 - 1.2 * u; return { pos: [Math.sin(a) * 50, lerp(6, 14, u), FZ + Math.cos(a) * 50], look: [6, 12, FZ] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(30, 20, u), 4, lerp(40, 36, u)], look: [0, 12, FZ] }))
    .follow(T0(3), (t, u) => { const a = -0.8 + 1.4 * u; return { pos: [-4 + Math.sin(a) * 9, 3, 15 + Math.cos(a) * 9], look: [-1, 2.4, 14] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(30, 12, k), lerp(20, 10, k), lerp(60, 44, k)], look: C }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, FZ], radius: 40, radius2: 32, height: 6, height2: 16, a0: 0.9, a1: -0.4, lookY: 12 }, push: 0 })
    .follow(T0(6), (t, u) => { const x = lerp(-14, 14, u); return { pos: [x, lerp(4, 14, u), FZ + 19], look: [x * 0.3, lerp(6, 11, u), FZ] }; })
    .follow(T0(7), (t, u) => { const a = -0.7 + 1.4 * u; return { pos: [Math.sin(a) * 22, lerp(12, 22, u), FZ + Math.cos(a) * 22], look: [0, lerp(14, 18, u), FZ] }; })
    .follow(T0(8), (t, u) => { const k = ease.out(u); return { pos: [lerp(14, 6, k), lerp(30, 8, k), lerp(40, 26, k)], look: [0, lerp(12, 5, k), -1] }; })
    .follow(T0(9), (t, u) => ({ pos: [lerp(10, -5, u), lerp(7, 10, u), 24], look: [0, 6, -1] }))
    .follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-6, 8, k), lerp(9, 32, k), lerp(24, 20, k)], look: [0, lerp(6, 15, k), -1] }; })
    .follow(T0(11), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-6, 6, k), lerp(26, 6, k), 20], look: [0, lerp(18, 5, k), -2] }; })
    .follow(T0(12), (t, u) => { const k = ease.out(u); return { pos: [lerp(10, 22, k), lerp(8, 38, k), lerp(24, 34, k)], look: [0, lerp(10, 26, k), FZ - 2] }; })
    .follow(T0(13), (t, u) => { const a = 0.9 - 1.6 * u; return { pos: [2 + Math.sin(a) * 18, FH + lerp(10, 6, u), FZ - 2.4 + Math.cos(a) * 18], look: [2, FH + 2, FZ - 2.4] }; })
    .follow(T0(14), (t, u) => { const a = -0.3 - 0.9 * u; return { pos: [-6 + Math.sin(a) * 16, FH + lerp(3, 9, u), FZ + Math.cos(a) * 16], look: [-4, FH + 5, FZ - 2.4] }; })
    .follow(T0(15), (t, u) => { const p = gus.position; return { pos: [p.x + 7, p.y + 2.2, p.z + 6], look: [p.x, p.y, p.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, FZ], radius: 48, radius2: 40, height: 6, height2: 14, a0: 1.0, a1: -0.4, lookY: 26 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, FZ], radius: 40, radius2: 36, height: 10, height2: 12, a0: -0.5, a1: 0.5, lookY: 28 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [CROSS.x, CROSS.y, CROSS.z], radius: 6, radius2: 4.5, height: 2.2, height2: 1.6, a0: 0.4, a1: 2.6, lookY: 0.7 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(9), at(/^unesco/i, T0(16)), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 1.4, T0(3) + 2.6, T0(6) + 0.3, mtSafe(), T0(8) + 1.2, T0(13) + 1.0, T0(14) + 1.6, T0(15) + D(15) * 0.5, T0(16) + 0.6, T0(17) + 0.5, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  function mtSafe() { return at(/^balcon/i, T0(6)) ?? T0(6) + D(6) * 0.5; }
  sfx.push({ t: T0(9) + 0.2, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

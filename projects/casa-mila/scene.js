// Casa Milà (La Pedrera), Barcelona — scene + shot list. One block per script sentence.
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
  const r0 = rng(91);

  // ---------------- Eixample streets ----------------
  const paveTex = cvTex(64, 64, g => { g.fillStyle = '#d6cfc2'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#c2baac'; g.lineWidth = 2; for (let k = 0; k <= 64; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 64); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(64, k); g.stroke(); } });
  paveTex.repeat.set(220, 220);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const roadM = new THREE.MeshStandardMaterial({ color: 0x55575c, roughness: 0.9 });
  const rd1 = new THREE.Mesh(new THREE.PlaneGeometry(1600, 16), roadM); rd1.rotation.x = -Math.PI / 2; rd1.position.set(0, 0.03, 32); scene.add(rd1);
  const rd2 = new THREE.Mesh(new THREE.PlaneGeometry(22, 1600), roadM); rd2.rotation.x = -Math.PI / 2; rd2.position.set(34, 0.03, 0); scene.add(rd2);
  for (let k = 0; k < 40; k++) { const z = -200 + k * 10; if (z > -90 && z < 60) continue; kit.tree(scene, [22, 0, z], 3.2); kit.tree(scene, [46, 0, z], 3.2); }
  const cars = []; for (let n = 0; n < 14; n++) { const ax = n % 2; const c = ax ? kit.car(scene, [0, 0, 29 + (n % 4 > 1 ? 6 : 0)], [0xd23c3c, 0x2e6fd8, 0xf2c230, 0xffffff][n % 4], n % 4 > 1 ? Math.PI : 0) : kit.car(scene, [30 + (n % 4 > 1 ? 8 : 0), 0, 0], [0x1a1a1a, 0xf2c230, 0x3aa05a, 0xffffff][n % 4], n % 4 > 1 ? -Math.PI / 2 : Math.PI / 2); c.userData = { ax, o: -300 + n * 45, sp: n % 4 > 1 ? -18 : 18 }; cars.push(c); }
  // neighbouring Eixample blocks with chamfered corners (kept out of the camera paths)
  const nbM = ['#e0d2bc', '#d4c4aa', '#e8dcc8'].map(c => new THREE.MeshStandardMaterial({ map: cvTex(64, 128, g => { g.fillStyle = c; g.fillRect(0, 0, 64, 128); for (let y = 8; y < 128; y += 18) for (let x = 6; x < 64; x += 16) { g.fillStyle = '#3a3a3a'; g.fillRect(x, y, 8, 12); g.fillStyle = '#5a4a3a'; g.fillRect(x - 1, y + 12, 10, 2); } }), roughness: 0.9 }));
  nbM.forEach(m => m.map.repeat.set(4, 2));
  const blk = (x, z, k) => { const sh = new THREE.Shape(); const R = 56, C = 10; sh.moveTo(-R + C, -R); sh.lineTo(R - C, -R); sh.lineTo(R, -R + C); sh.lineTo(R, R - C); sh.lineTo(R - C, R); sh.lineTo(-R + C, R); sh.lineTo(-R, R - C); sh.lineTo(-R, -R + C); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 22 + (k % 3) * 2, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, nbM[k % 3]); m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); };
  [[-30 + 140, -30], [-30 + 140, -30 - 140], [-30, -30 - 140], [-30 + 140, 110], [-30, 110], [-30 - 140, 110], [-30 - 140, -30], [-30 - 140, -170]].forEach(([x, z], k) => blk(x, z, k));

  // ---------------- the plan: chamfered corner, Casa Milà wraps it ----------------
  const H = 24, FL = 3.4;
  const planPts = [[-60, 18], [-30, 18], [-12, 17], [2, 13], [11, 4], [15, -10], [16, -30], [16, -60]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const plan = new THREE.CatmullRomCurve3(planPts); const PL = plan.getLength();
  const PATH = s => plan.getPointAt(Math.min(1, Math.max(0, s / PL)));
  const NRM = s => { const tg = plan.getTangentAt(Math.min(1, Math.max(0, s / PL))); return new THREE.Vector3(-tg.z, 0, tg.x).multiplyScalar(-1); };
  { const n = NRM(PL * 0.5); if (n.x + n.z < 0) planPts.reverse(); }
  // the block volume with two courtyards
  const shape = new THREE.Shape(); { const N = 60; for (let i = 0; i <= N; i++) { const p = PATH(i / N * PL); if (i === 0) shape.moveTo(p.x, -p.z); else shape.lineTo(p.x, -p.z); } shape.lineTo(-60, 60); shape.closePath(); }
  const yard = (cx, cz, rx, rz) => { const h = new THREE.Path(); h.absellipse(cx, -cz, rx, rz, 0, Math.PI * 2, false, 0); return h; };
  const COURTS = [[-22, -6, 6.5, 8], [-2, -24, 6, 7.5]];
  const shapeNo = shape.clone ? shape.clone() : shape;
  const holes = COURTS.map(([x, z, a, b]) => yard(x, z, a, b));
  const volM = new THREE.MeshStandardMaterial({ color: 0xe6d8bc, roughness: 0.85, transparent: true, opacity: 1 });
  const mkVol = withHoles => { const sh = new THREE.Shape(shape.getPoints(80)); if (withHoles) sh.holes = holes; const g = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, volM); m.castShadow = true; m.receiveShadow = true; return m; };
  const milaVolSolid = mkVol(false), milaVolYards = mkVol(true);
  // ---- the wavy facade surface ----
  const stoneTex = cvTex(256, 256, g => { g.fillStyle = '#e2d2b2'; g.fillRect(0, 0, 256, 256); for (let n = 0; n < 900; n++) { g.fillStyle = r0() < 0.5 ? 'rgba(180,160,130,0.25)' : 'rgba(255,250,235,0.3)'; g.fillRect(r0() * 256, r0() * 256, 2 + r0() * 4, 2); }
    // irregular soft openings: one per tile
    g.fillStyle = '#2a2622'; g.beginPath(); const cx = 128 + (r0() - 0.5) * 16; g.moveTo(cx - 70, 232); g.bezierCurveTo(cx - 78, 156, cx - 72, 96, cx - 34, 88); g.bezierCurveTo(cx - 8, 82, cx + 18, 86, cx + 38, 88); g.bezierCurveTo(cx + 74, 96, cx + 78, 156, cx + 70, 232); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,100,80,0.35)'; g.lineWidth = 6; g.stroke(); });
  const facadeM = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 1, emissive: 0xffb060, emissiveIntensity: 0 });
  const WAVE = (s, y) => 1.6 + 0.9 * Math.sin(s * 0.21 + 1.2 * Math.sin(y * 0.33)) + 0.35 * Math.sin(s * 0.09 + y * 0.31);
  const facadeGeo = (() => { const NS = 220, NY = 40, pos = [], uv = [], idx = []; for (let j = 0; j <= NY; j++) { const y = j / NY * (H + 2.2); for (let i = 0; i <= NS; i++) { const s = i / NS * PL; const p = PATH(s), n = NRM(s); const w = WAVE(s, y) * (y > H ? 1 - (y - H) / 2.6 : 1); const top = y > H ? Math.sin(s * 0.3) * 0.8 : 0; pos.push(p.x + n.x * w, y + top, p.z + n.z * w); uv.push(s / 5.2, y / FL); } }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const facade = new THREE.Mesh(facadeGeo, facadeM); facade.castShadow = true; facade.receiveShadow = true;
  // wrought-iron balconies: tangled dark tubes in front of openings
  const ironM = new THREE.MeshStandardMaterial({ color: 0x2a2a28, roughness: 0.5, metalness: 0.5 });
  const balconies = new THREE.Group();
  for (let f = 1; f < 7; f++) for (let k = 0; k < Math.floor(PL / 5.2); k++) { if (r0() < 0.35) continue; const s = (k + 0.5) * 5.2, y = (f - 1) * FL + 0.4; const p = PATH(s), n = NRM(s), tg = plan.getTangentAt(s / PL); const w = WAVE(s, y) + 0.5; for (let strand = 0; strand < 3; strand++) { const pts = []; for (let q = 0; q <= 14; q++) { const u = q / 14 - 0.5; const ww = w + 0.25 + Math.sin(q * 1.7 + strand) * 0.3; pts.push(new THREE.Vector3(p.x + n.x * ww + tg.x * u * 4.6, y + 0.3 + strand * 0.35 + Math.sin(q * 2.1 + k + strand * 2) * 0.4, p.z + n.z * ww + tg.z * u * 4.6)); } balconies.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.12, 5), ironM)); } }
  const mila = new THREE.Group(); scene.add(mila); mila.visible = false; mila.add(milaVolSolid, milaVolYards, facade, balconies); milaVolYards.visible = false;
  // roof: chimney guards + stair towers
  const roof = new THREE.Group(); mila.add(roof);
  const tileTex = cvTex(64, 64, g => { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, 64, 64); for (let n = 0; n < 40; n++) { g.fillStyle = ['#ffffff', '#e0dcd0', '#c8d4dc', '#d8c8b0'][n % 4]; g.beginPath(); g.moveTo(r0() * 64, r0() * 64); g.lineTo(r0() * 64, r0() * 64); g.lineTo(r0() * 64, r0() * 64); g.fill(); } });
  const guardM = new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.8 }), tileM = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.5 });
  const guards = [];
  const mkGuard = (x, z, s, tiled) => { const g = new THREE.Group(); g.position.set(x, H + 0.4, z); g.scale.setScalar(s); roof.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 2.6, 7), tiled ? tileM : guardM); body.position.y = 1.3; body.rotation.y = r0() * 3; g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.6, 7), guardM); neck.position.y = 2.9; g.add(neck);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), tiled ? tileM : guardM); helm.position.y = 3.6; helm.scale.set(1, 0.85, 1.1); g.add(helm);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a2622 })); visor.position.set(0, 3.6, 0.62); g.add(visor);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 1.2), guardM); crest.position.y = 4.25; g.add(crest);
    guards.push(g); return g; };
  [[-40, 2], [-30, 6], [-24, 4], [-8, 4], [0, 2], [4, -6], [6, -14], [-36, -14], [-12, -16], [-14, 6], [8, -34], [-30, -30], [-10, -36]].forEach(([x, z], k) => mkGuard(x, z, 1 + (k % 3) * 0.15, k % 3 === 0));
  for (const [x, z] of [[-14, -14], [-26, -20]]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.4, 3.6, 16), guardM); tw.position.set(x, H + 1.8, z); roof.add(tw); }
  // inside structure: columns (shown in x-ray)
  const inside = new THREE.Group(); mila.add(inside); inside.visible = false;
  const colM = new THREE.MeshStandardMaterial({ color: 0xc8a878, roughness: 0.7, emissive: 0x5a3a1a, emissiveIntensity: 0.3 });
  const cols = [];
  for (let x = -54; x <= 12; x += 7) for (let z = -54; z <= 14; z += 7) { const inPlan = (() => { const p = new THREE.Vector2(x, -z); const pts = shape.getPoints(60); let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (((a.y > p.y) !== (b.y > p.y)) && (p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)) c = !c; } return c; })(); if (!inPlan) continue; if (COURTS.some(([cx, cz, a, b]) => ((x - cx) / (a + 1)) ** 2 + ((z - cz) / (b + 1)) ** 2 < 1)) continue; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, H, 10), colM); c.position.set(x, H / 2, z); inside.add(c); cols.push(c); }
  const slabs = []; for (let f = 1; f < 7; f++) { const sh = new THREE.Shape(shape.getPoints(80)); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf2e6cc, transparent: true, opacity: 0.35, depthWrite: false })); m.position.y = f * FL; inside.add(m); slabs.push(m); }
  // S3 thick walls grid (red) for the boring block
  const wallsGrid = new THREE.Group(); scene.add(wallsGrid); wallsGrid.visible = false;
  for (let k = 0; k < 6; k++) { kit.box(wallsGrid, [1.2, H, 60], 0xd23c3c, [-52 + k * 12, 0, -22], { opacity: 0.9 }); kit.box(wallsGrid, [70, H, 1.2], 0xd23c3c, [-20, 0, -48 + k * 11]); }
  // S6 morphing rooms
  const roomsG = new THREE.Group(); scene.add(roomsG); roomsG.visible = false; const blobs = [];
  for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.4, 24), new THREE.MeshStandardMaterial({ color: [0xff8a3a, 0x3aa0d8, 0x8ad83a, 0xd83a8a, 0xf2c230][k % 5], emissive: [0xff8a3a, 0x3aa0d8, 0x8ad83a, 0xd83a8a, 0xf2c230][k % 5], emissiveIntensity: 0.4 })); m.position.set(-44 + (k % 3) * 14, FL * 3 + 0.5, -32 + Math.floor(k / 3) * 14); m.userData.ph = r0() * 6; roomsG.add(m); blobs.push(m); }
  // S1 boring flat block (same corner, flat facade)
  const boring = new THREE.Group(); scene.add(boring); boring.visible = false;
  { const sh = new THREE.Shape(); sh.moveTo(-60, -18); sh.lineTo(-6, -18); sh.lineTo(16, 4); sh.lineTo(16, 60); sh.lineTo(-60, 60); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, nbM[0]); m.castShadow = true; boring.add(m); }
  // S8 darkness + S9 light shafts
  const darkCyl = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, H, 24), new THREE.MeshBasicMaterial({ color: 0x0a0a12, transparent: true, opacity: 0, depthWrite: false })); darkCyl.position.set(-16, H / 2, -16); scene.add(darkCyl);
  const shafts = COURTS.map(([x, z, a, b]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a * 0.95, a * 0.95, H + 8, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.scale.z = b / a; m.position.set(x, H / 2 + 2, z); scene.add(m); return m; });
  // S10-S11 car + ramp
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(4, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0x8a8478 })); ramp.position.set(-2, -1.6, -12); ramp.rotation.x = -0.22; scene.add(ramp); ramp.visible = false;
  const garage = kit.box(scene, [26, 3.6, 22], 0x3a3a3e, [-10, -4.2, -24], { opacity: 0.85 }); garage.visible = false;
  const oldCar = new THREE.Group(); scene.add(oldCar); oldCar.visible = false; kit.box(oldCar, [1.8, 1.0, 3.6], 0x1a1a1a, [0, 0.4, 0]); kit.box(oldCar, [1.6, 0.9, 1.6], 0x1a1a1a, [0, 1.4, -0.3]); for (const x of [-0.95, 0.95]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12), kit.mat(0x111111)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z); oldCar.add(w); }
  // labels
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblFlat = L('FLAT + BORING', [6, 30, 20], 2.6, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblWalls = L('WALLS HOLD IT UP', [-10, 30, 10], 2.4, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblCols = L('COLUMNS ONLY', [-10, 30, 10], 2.6, { color: '#ffd84a' });
  const lblFree = L('ANY SHAPE!', [-20, 20, 0], 2.4, { color: '#ffffff' });
  const lblWaves = L('STONE WAVES', [10, 29.5, 18], 2.6, { color: '#ffd84a' });
  const lblIron = L('IRON SEAWEED', [10, 26.6, 18], 1.6, { color: '#ffffff' });
  const lblDark = L('TOO DARK', [-16, 30, -16], 2.6, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl2 = L('2 COURTYARDS', [-12, 32, -14], 2.6, { color: '#ffd84a' });
  const qBub = kit.bubble(scene, 'Where do I park?', [0, 0, 0], 1.4); qBub.visible = false;
  const lblRamp = L('RAMP TO THE GARAGE', [0, 6, 8], 1.8, { color: '#ffd84a' });
  const lblGuards = L('CHIMNEY GUARDS', [-16, H + 9, 2], 2.0, { color: '#ffd84a' });
  const lblQuarry = L('"LA PEDRERA"', [6, 31, 16], 3.0, { color: '#ffffff' }); const lblQ2 = L('= THE STONE QUARRY', [6, 28.4, 16], 1.6, { color: '#ffd84a' });
  const rocks = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + r0(), 0), new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 1 })); m.visible = false; scene.add(m); rocks.push(m); }
  const lbl1912 = L('FINISHED 1912', [6, 28.5, 16], 2.6, { color: '#ffd84a' }), lbl1984 = L('UNESCO 1984', [6, 25.8, 16], 2.2, { color: '#ffffff' });
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(6, 34, 16);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.3, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [0.6, 2.0, 0.1], 0xd23c3c, [-0.4, 1.5, -0.1]); kit.box(medal, [0.6, 2.0, 0.1], 0xf2c230, [0.4, 1.5, -0.1]); }
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;
  const gBub = kit.bubble(scene, 'Reporting for duty!', [0, 0, 0], 1.0); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); next.visible = false;
  const hiring = kit.bubble(scene, 'Something special!', [0, 0, 0], 1.6); hiring.visible = false;
  const clients = [kit.person(scene, [24, 0, 22], 1.0), kit.person(scene, [25.2, 0, 22.4], 0.95), kit.person(scene, [23, 0, 23.4], 1.05)];
  const title = L('CASA MILÀ', [4, 32, 14], 3.0); const sub = L('La Pedrera · Antoni Gaudí · 1912', [4, 29.6, 14], 1.3);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const G0 = guards[4]; const PERCH = new THREE.Vector3(G0.position.x, G0.position.y + 4.6 * G0.scale.y, G0.position.z);
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.8));
    cars.forEach(c => { const v = ((c.userData.o + t * c.userData.sp) % 600 + 900) % 600 - 300; if (c.userData.ax) c.position.x = v; else c.position.z = v; });
    clients.forEach((p, n) => { p.visible = t < T0(5); p.rotation.y = -2.4 + Math.sin(t * 2 + n) * 0.3; });
    hiring.position.set(24.2, 3.2, 22.4); show(hiring, t, 1.0, T0(1));
    // S1-S4 boring block + walls
    boring.visible = t >= T0(1) && t < T0(5) + 0.3; if (boring.visible) boring.scale.set(1, t < T0(4) + 0.3 ? Math.max(0.01, prog(t, T0(1) + 0.2, 0.8, ease.back)) : Math.max(0.01, 1 - prog(t, T0(4) + 0.3, 0.5)), 1);
    show(lblFlat, t, T0(1) + 2.2, T0(2) + 0.6);
    wallsGrid.visible = t >= T0(3) && t < T0(4) + 0.3; boring.children[0].material.transparent = true; boring.children[0].material.opacity = wallsGrid.visible ? 0.3 : 1; boring.children[0].material.depthWrite = !wallsGrid.visible;
    if (wallsGrid.visible) wallsGrid.children.forEach((w, n) => w.scale.set(1, Math.max(0.01, prog(t, T0(3) + 0.2 + n * 0.05, 0.4, ease.back)), 1));
    show(lblWalls, t, T0(3) + 0.8, T0(4));
    // S5 Casa Milà: columns first, then facade
    mila.visible = t >= T0(5);
    const xray = t >= T0(5) && t < T0(7) ? 1 : t >= T0(8) && t < T0(10) + 0.4 ? 0.8 : 0;
    if (mila.visible) {
      inside.visible = xray > 0 || t < T0(6) + 1;
      cols.forEach((c, n) => { const k = prog(t, T0(5) + 0.3 + (n % 20) * 0.04, 0.5, ease.out); c.scale.set(1, Math.max(0.01, k), 1); c.position.y = H / 2 * k; });
      const fk = prog(t, T0(5) + 2.5, 1.5, ease.out); facadeM.opacity = t < T0(7) ? 0.15 + 0.2 * fk : t >= T0(8) && t < T0(10) + 0.4 ? 0.3 : 1; volM.opacity = t < T0(7) ? 0.12 : t >= T0(8) && t < T0(10) + 0.4 ? 0.25 : 1;
      facadeM.depthWrite = volM.depthWrite = facadeM.opacity > 0.9; balconies.visible = facadeM.opacity > 0.9;
      milaVolYards.visible = t >= T0(9) + 0.5; milaVolSolid.visible = !milaVolYards.visible;
      roof.visible = t >= T0(7) - 0.4; guards.forEach((g, n) => { if (t < T0(13) + 2) g.scale.setScalar((1 + (n % 3) * 0.15) * Math.max(0.01, prog(t, T0(7) - 0.4 + n * 0.06, 0.5, ease.back))); });
    }
    show(lblCols, t, at(/^columns/i, T0(5)) ?? T0(5) + 2, T0(6));
    roomsG.visible = t >= T0(6) && t < T0(7); blobs.forEach((b, n) => { const s1 = 1 + 0.45 * Math.sin(t * 3 + b.userData.ph), s2 = 1 + 0.45 * Math.cos(t * 2.4 + b.userData.ph); b.scale.set(s1, 1, s2); });
    show(lblFree, t, T0(6) + 0.6, T0(7));
    show(lblWaves, t, at(/^ripples|^waves/i, T0(7)) ?? T0(7) + 1, T0(8)); show(lblIron, t, at(/^iron|^balconies/i, T0(7)) ?? T0(7) + 3, T0(8));
    // S8 dark / S9 courtyards
    darkCyl.material.opacity = t >= T0(8) && t < T0(9) + 0.8 ? 0.6 * prog(t, T0(8) + 0.4, 0.6) * (1 - prog(t, T0(9) + 0.3, 0.5)) : 0;
    show(lblDark, t, T0(8) + 0.8, T0(9));
    shafts.forEach((m, n) => (m.material.opacity = t >= T0(9) + 0.6 && t < T0(10) ? 0.32 * prog(t, T0(9) + 0.6 + n * 0.3, 0.6) : 0));
    show(lbl2, t, at(/^two/i, T0(9)) ?? T0(9) + 1, T0(10));
    // S10-S11 car + ramp
    oldCar.visible = t >= T0(10) && t < T0(12); qBub.position.set(oldCar.position.x, 4, oldCar.position.z); show(qBub, t, T0(10) + 0.3, T0(11));
    if (oldCar.visible) { const k = prog(t, T0(11) + 0.4, D(11) - 0.6, ease.inOut); const a = prog(t, T0(10), D(10), ease.out); if (t < T0(11) + 0.4) { oldCar.position.set(lerp(40, 4, a), 0, 24); oldCar.rotation.set(0, -Math.PI / 2, 0); } else { const p = new THREE.Vector3(lerp(4, -2, Math.min(1, k * 3)), lerp(0, -3.6, Math.max(0, (k - 0.3) / 0.7)), lerp(24, -16, k)); oldCar.position.copy(p); oldCar.rotation.set(k > 0.3 && k < 0.95 ? 0.22 : 0, Math.PI, 0); } }
    ramp.visible = garage.visible = t >= T0(11) && t < T0(12);
    ground.material.transparent = true; ground.material.opacity = ramp.visible ? 0.45 : 1; ground.material.depthWrite = !ramp.visible;
    show(lblRamp, t, T0(11) + 0.4, T0(12));
    // S13 guards bob, S14 quarry
    guards.forEach((g, n) => { g.rotation.y = t >= T0(13) && t < T0(14) ? Math.sin(t * 3 + n) * 0.4 : 0; });
    show(lblGuards, t, T0(13) + 0.8, T0(14));
    show(lblQuarry, t, at(/^pedrera/i, T0(14)) ?? T0(14) + 2, T0(15)); show(lblQ2, t, at(/^quarry/i, T0(14)) ?? T0(14) + 3, T0(15));
    rocks.forEach((r, n) => { r.visible = t >= T0(14) + 0.4 && t < T0(15); if (r.visible) { const u = ((t - T0(14) - 0.4) * 0.6 + n * 0.1) % 1; r.position.set(12 + (n % 5) * 1.6, 26 - u * 26, 22 + Math.floor(n / 5) * 2); r.rotation.set(u * 6, u * 4, 0); } });
    // S15 1912 + 1984
    show(lbl1912, t, at(/^1912|^nineteen/i, T0(15)) ?? T0(15) + 1, T0(16)); show(lbl1984, t, at(/^1984/i, T0(15)) ?? T0(15) + 3, T0(16));
    // S16 Gus; S19 Next
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) { gOn = true; const k = prog(t, T0(16), D(16) * 0.55, ease.out); gus.position.copy(PERCH).add(new THREE.Vector3((1 - k) * 12, (1 - k) * 6, (1 - k) * 10)); gus.rotation.set(0, 0.6 + (1 - k) * 0.6, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(19) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.6, gus.position.z); show(gBub, t, T0(16) + D(16) * 0.55, T0(17));
    next.position.set(gus.position.x, gus.position.y + 1.7, gus.position.z); show(next, t, T0(19) + 0.3, 1e9);
    // S17 finale
    facadeM.emissiveIntensity = 0.2 * prog(t, T0(17) + 0.4, 2);
    show(medal, t, T0(17) + 1.0, T0(18)); medal.rotation.y = Math.sin(t * 2) * 0.5;
    show(title, t, T0(18) + 0.3, T0(19)); show(sub, t, T0(18) + 0.8, T0(19));
  });

  // ---------------- camera ----------------
  const CORNER = [6, 0, 8];
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.3)); const a = lerp(2.0, 0.9, k), r = lerp(60, 8, k); return { pos: [24.2 + Math.sin(a) * r, lerp(30, 2.4, k), 22.4 + Math.cos(a) * r], look: [24.2, lerp(0, 1.8, k), 22.4] }; })
    .follow(T0(1), (t, u) => { const a = 1.2 - 0.9 * u, r = lerp(70, 56, u); return { pos: [CORNER[0] + Math.sin(a) * r, lerp(6, 18, u), CORNER[2] + Math.cos(a) * r], look: [-6, 12, -6] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(44, 38, u), 8, lerp(44, 38, u)], look: [0, 14, 0] }))
    .follow(T0(3), (t, u) => { const a = 0.6 + 0.8 * u; return { pos: [-20 + Math.sin(a) * 80, lerp(60, 48, u), -20 + Math.cos(a) * 80], look: [-20, 6, -20] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(70, 54, k), lerp(30, 22, k), lerp(70, 54, k)], look: [0, 10, 0] }; })
    .add({ t0: T0(5), orbit: { center: [-16, 0, -16], radius: 78, radius2: 60, height: 14, height2: 34, a0: 1.2, a1: 0.4, lookY: 10 }, push: 0 })
    .follow(T0(6), (t, u) => { const a = 0.9 + 0.8 * u; return { pos: [-30 + Math.sin(a) * 40, 30, -18 + Math.cos(a) * 40], look: [-30, FL * 3, -18] }; })
    .follow(T0(7), (t, u) => { const s = lerp(PL * 0.25, PL * 0.75, u); const p = PATH(s), n = NRM(s); return { pos: [p.x + n.x * 36, lerp(8, 16, u), p.z + n.z * 36], look: [p.x, 12, p.z] }; })
    .follow(T0(8), (t, u) => { const a = 1.0 - 0.6 * u; return { pos: [-16 + Math.sin(a) * 70, 56, -16 + Math.cos(a) * 70], look: [-16, 8, -16] }; })
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(30, -2, k), lerp(56, 46, k), lerp(30, -2, k)], look: [-12, 6, -15] }; })
    .follow(T0(10), (t, u) => ({ pos: [lerp(46, 26, u), 2.4, 32], look: [lerp(30, 6, u), 1.4, 24] }))
    .follow(T0(11), (t, u) => { const p = oldCar.position; return { pos: [p.x + 10, p.y + 5, p.z + 12], look: [p.x, p.y, p.z] }; })
    .follow(T0(12), (t, u) => { const k = ease.out(u); return { pos: [lerp(20, 14, k), lerp(16, H + 8, k), lerp(30, 18, k)], look: [-6, H + 1, -2] }; })
    .follow(T0(13), (t, u) => { const a = 0.5 - 1.6 * u; return { pos: [-14 + Math.sin(a) * 22, H + 6, -4 + Math.cos(a) * 22], look: [-14, H + 2, -6] }; })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(36, 50, k), lerp(4, 12, k), lerp(44, 50, k)], look: [4, 14, 6] }; })
    .add({ t0: T0(15), orbit: { center: [-6, 0, -6], radius: 70, radius2: 54, height: 10, height2: 24, a0: 0.4, a1: 1.1, lookY: 14 }, push: 0 })
    .follow(T0(16), (t, u) => { const a = 0.9 - 1.3 * u; return { pos: [PERCH.x + Math.sin(a) * 8, PERCH.y + 2.5, PERCH.z + Math.cos(a) * 8], look: [PERCH.x, PERCH.y - 1, PERCH.z] }; })
    .add({ t0: T0(17), orbit: { center: CORNER, radius: 62, radius2: 46, height: 4, height2: 18, a0: 1.3, a1: 0.4, lookY: 13 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: CORNER, radius: 54, radius2: 50, height: 10, height2: 12, a0: 0.6, a1: 0.95, lookY: 18 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [PERCH.x, PERCH.y, PERCH.z], radius: 5.5, radius2: 4.6, height: 1.4, height2: 1.0, a0: 0.4, a1: 2.6, lookY: 0.4 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), at(/^columns/i, T0(5)), at(/^ripples/i, T0(7)), at(/^1912|^nineteen/i, T0(15)), T0(18) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(1) + 2.2, T0(3) + 0.8, T0(6) + 0.6, T0(8) + 0.8, T0(10) + 0.3, T0(13) + 0.8, T0(16) + D(16) * 0.55, T0(17) + 1.0, T0(18) + 0.3, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) - 0.2, type: 'ding' }); sfx.push({ t: T0(17) + 1.0, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

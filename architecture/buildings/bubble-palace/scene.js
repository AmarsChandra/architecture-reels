// Palais Bulles (Bubble Palace), Théoule-sur-Mer — Antti Lovag, 1975-1989 — scene + shot list. One block per script sentence.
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
  const r0 = rng(57);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- the cliff above the Mediterranean (sea toward +z) ----------------
  const hAt = (x, z) => {
    let s = z < -40 ? 58 + (-40 - z) * 0.15 : 36 - 0.55 * z;
    if (z > 62) s = Math.max(-4, 1.9 - (z - 62) * 0.9);
    const n = 2.0 * Math.sin(0.08 * x + 0.5) * Math.sin(0.11 * z) + 1.2 * Math.sin(0.21 * x + 0.13 * z) + 0.6 * Math.sin(0.5 * x - 0.3 * z);
    return s + (z < 66 ? n : n * 0.3);
  };
  kit.water(scene, [1600, 900], [0, 0.0, 520]);
  const rockTex = cvTex(128, 128, g => { g.fillStyle = '#9a6a4a'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 1400; n++) { const c = r0(); g.fillStyle = c < 0.25 ? '#a8583a' : c < 0.45 ? '#b88a66' : c < 0.75 ? '#6f8444' : '#557036'; g.fillRect(r0() * 128, r0() * 128, 2 + r0() * 3, 2); } });
  rockTex.repeat.set(50, 50);
  const tg = new THREE.PlaneGeometry(700, 500, 150, 110); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -80);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hAt(p.getX(i), p.getZ(i))); tg.computeVertexNormals(); }
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.95 })); terrain.receiveShadow = true; scene.add(terrain);
  // umbrella pines around the site
  for (let n = 0; n < 160; n++) { const x = (r0() - 0.5) * 300, z = -150 + r0() * 200; if (Math.abs(x) < 36 && z > -46 && z < 64) continue; kit.tree(scene, [x, hAt(x, z) - 0.3, z], 1.4 + r0() * 1.2); }
  // far coast + a boat
  for (let k = 0; k < 6; k++) kit.box(scene, [60, 3, 12], 0xf2efe8, [-260 + k * 40, hAt(-260 + k * 40, -60) - 1, -60]);
  const boat = new THREE.Group(); scene.add(boat); boat.position.set(-60, 0, 150);
  kit.box(boat, [3, 1.6, 12], 0xffffff, [0, 0, 0]); kit.rod(boat, [0, 1.6, 0], [0, 12, 0], 0.12, 0xdddddd);
  { const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(0, 2, -0.2), V(0, 11.5, -0.2), V(0, 2, 5)]), kit.mat(0xffffff, { unique: true })); sail.material.side = THREE.DoubleSide; sail.geometry.computeVertexNormals(); boat.add(sail); }

  // ---------------- S1-S4 the square villa ----------------
  const villa = new THREE.Group(); scene.add(villa); villa.visible = false;
  const vM = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.7, transparent: true, opacity: 1 });
  const vParts = [];
  const vp = (sz, p, m = vM) => { const b = kit.box(villa, sz, 0, p, { material: m }); b.userData.home = b.position.clone(); b.userData.v = V((r0() - 0.5) * 40, 14 + r0() * 20, 10 + r0() * 30); b.userData.spin = V(r0() * 4, r0() * 4, r0() * 4); vParts.push(b); return b; };
  const VY = hAt(0, -4);
  vp([40, 16, 20], [0, VY - 6, -6]); vp([40, 1, 22], [0, VY + 10, -6]);
  for (let k = 0; k < 7; k++) vp([3.2, 3.6, 0.3], [-15 + k * 5, VY + 3, 4.2], kit.mat(0x2a3a4a));
  const vEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(40.4, 16.4, 20.4)), new THREE.LineBasicMaterial({ color: 0xff2a2a })); vEdges.position.set(0, VY + 2.2, -6); scene.add(vEdges); vEdges.visible = false;
  const lovag = kit.person(scene, [10, hAt(10, 14), 14], 2.0);
  const lBub = kit.bubble(scene, 'Straight lines? Never!', [10, hAt(10, 14) + 4.4, 14], 3.6); lBub.visible = false;
  const owner = kit.person(scene, [-6, hAt(-6, 12), 12], 2.0);
  const oBub = kit.bubble(scene, 'A house on this cliff!', [-6, hAt(-6, 12) + 5, 12], 7); oBub.visible = false;
  const lblVilla = kit.label(scene, 'SQUARE VILLA', [0, VY + 18, -2], 6, { color: '#ffffff' }); lblVilla.visible = false;
  const lblAttack = kit.label(scene, 'STRAIGHT = ATTACK', [0, VY + 18, -2], 6, { color: '#ff4a2e', stroke: '#ffffff' }); lblAttack.visible = false;

  // ---------------- the bubbles ----------------
  const bubM = new THREE.MeshStandardMaterial({ color: 0xd8805c, roughness: 0.75, transparent: true, opacity: 1 });
  const defs = [[0, -28, 9], [14, -22, 7], [-13, -20, 7.5], [6, -12, 6], [-5, -6, 8], [16, -4, 6], [-18, -2, 6], [2, 6, 7], [13, 10, 5.5], [-11, 12, 6], [4, 20, 6.5], [-4, 30, 5], [12, 28, 5], [-15, 26, 4.5], [20, 18, 4.5], [-22, 14, 4]];
  const bubbles = defs.map(([x, z, r], k) => {
    const g = new THREE.Group(); g.position.set(x, hAt(x, z) + r * 0.25, z); scene.add(g); g.visible = false;
    const bm = bubM.clone(); bm.color.offsetHSL((r0() - 0.5) * 0.03, 0, (r0() - 0.5) * 0.12); const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), bm); m.castShadow = true; m.receiveShadow = true; g.add(m);
    g.userData = { r, k, m, ports: [], sky: null };
    // portholes facing the sea
    const n = 2 + (k % 3);
    for (let i = 0; i < n; i++) { const az = (i - (n - 1) / 2) * 0.55 + (r0() - 0.5) * 0.2, el = 0.12 + r0() * 0.4; const d = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      const ph = new THREE.Group(); ph.position.copy(d.clone().multiplyScalar(r * 0.99)); ph.lookAt(d.clone().multiplyScalar(r * 3)); g.add(ph);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.17, r * 0.035, 8, 24), kit.mat(0xf6f2ea)); ph.add(rim);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 0.16, 24), new THREE.MeshStandardMaterial({ color: 0x2a4a6a, roughness: 0.1, metalness: 0.5, emissive: 0xffc870, emissiveIntensity: 0 })); gl.position.z = 0.02; ph.add(gl);
      ph.userData.gl = gl; ph.visible = false; g.userData.ports.push(ph); }
    if (r > 5.5) { const sk = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9cd0ee, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.8 })); sk.position.y = r * 0.97; g.add(sk); sk.visible = false; g.userData.sky = sk; }
    return g;
  });
  // pines + red rocks in between the bubbles (garrigue)
  for (let n = 0; n < 220; n++) { const x = (r0() - 0.5) * 90, z = -52 + r0() * 112; if (defs.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + 2.5)) continue; if (Math.abs(x) < 23 && z > -18 && z < 6) { if (r0() < 0.85) continue; } if (Math.abs(x) < 24 && z > 40) continue; if (Math.hypot(x + 17, z - 40) < 7 || Math.hypot(x - 17, z - 38) < 7) continue; if (Math.hypot(x - 10, z - 14) < 4 || Math.hypot(x + 6, z - 12) < 4) continue;
    if (r0() < 0.7) kit.tree(scene, [x, hAt(x, z) - 0.3, z], 1.0 + r0() * 1.1); else { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + r0() * 2.2, 0), kit.mat(0x9a4a32, { roughness: 0.95 })); rk.position.set(x, hAt(x, z), z); rk.rotation.set(r0() * 3, r0() * 3, 0); rk.scale.y = 0.6; rk.castShadow = true; scene.add(rk); } }
  const TOP = bubbles[0].position.clone().add(V(3.6, Math.sqrt(81 - 3.6 * 3.6) + 0.05, 1.0));
  // S6 frame + spray on the big bubble
  const B4 = bubbles[4];
  const frameG = new THREE.Group(); frameG.position.copy(B4.position); scene.add(frameG); frameG.visible = false;
  for (let k = 0; k < 8; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(8.05, 0.09, 6, 48), kit.mat(0x555b61, { metalness: 0.6 })); rib.rotation.y = k * Math.PI / 8; frameG.add(rib); }
  for (let k = 1; k < 4; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(8.05 * Math.cos(k * 0.4), 0.09, 6, 48), kit.mat(0x555b61, { metalness: 0.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 8.05 * Math.sin(k * 0.4); frameG.add(ring); }
  const sprayM = new THREE.MeshStandardMaterial({ color: 0xd8805c, roughness: 0.75, transparent: true, opacity: 0 });
  const sprayShell = new THREE.Mesh(new THREE.SphereGeometry(8, 40, 28), sprayM); sprayShell.position.copy(B4.position); scene.add(sprayShell); sprayShell.visible = false;
  const sprayer = kit.person(scene, [-5, hAt(-5, 8), 8], 2.0); sprayer.visible = false;
  const drops = new THREE.Group(); scene.add(drops); drops.visible = false;
  const dropM = kit.mat(0xe8a080);
  for (let k = 0; k < 60; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), dropM); d.userData.k = r0(); d.userData.az = (r0() - 0.5) * 2.2; d.userData.el = r0() * 1.2; drops.add(d); }
  const lblFrame = kit.label(scene, 'CURVED FRAME', [-5, B4.position.y + 12, 0], 3.6, { color: '#ffffff' }); lblFrame.visible = false;
  const lblSpray = kit.label(scene, 'SPRAYED CONCRETE', [-5, B4.position.y + 12, 0], 3.6, { color: '#ffd84a' }); lblSpray.visible = false;
  // S7 paper, S8 ghost bubble
  const paper = new THREE.Group(); scene.add(paper); paper.position.set(10, hAt(10, 16) + 4.5, 18); paper.visible = false;
  { const tx = cvTex(256, 192, g => { g.fillStyle = '#f8f6ee'; g.fillRect(0, 0, 256, 192); g.strokeStyle = '#3a4a8a'; g.lineWidth = 3; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(40 + r0() * 180, 40 + r0() * 110, 14 + r0() * 30, 0, Math.PI * 2); g.stroke(); } g.strokeStyle = '#e8322a'; g.lineWidth = 12; g.beginPath(); g.moveTo(20, 20); g.lineTo(236, 172); g.moveTo(236, 20); g.lineTo(20, 172); g.stroke(); });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); paper.add(sh); }
  const lblPaper = kit.label(scene, 'NO BLUEPRINT', [10, hAt(10, 16) + 10.5, 18], 3.4, { color: '#ff4a2e', stroke: '#ffffff' }); lblPaper.visible = false;
  const ghostDef = bubbles[10];
  const ghost = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(6.5, 14, 10)), new THREE.LineBasicMaterial({ color: 0x3affd0, transparent: true, opacity: 0.9 })); scene.add(ghost); ghost.visible = false;
  const lblTry = kit.label(scene, 'TRY IT HERE…', [0, 34, 20], 3.6, { color: '#3affd0' }); lblTry.visible = false;
  const lblYes = kit.label(scene, 'FEELS RIGHT!', [0, 34, 20], 3.6, { color: '#ffd84a' }); lblYes.visible = false;
  // S9 years
  const lbl1975 = kit.label(scene, '1975', [-12, 64, -10], 8, { color: '#ffffff' }); lbl1975.visible = false;
  const lbl1989 = kit.label(scene, '1989', [12, 64, -10], 8, { color: '#ffd84a' }); lbl1989.visible = false;
  const lbl14 = kit.label(scene, '14 YEARS', [0, 54, -10], 7, { color: '#ffd84a' }); lbl14.visible = false;
  const qBub = kit.bubble(scene, 'How do I see out?', [10, hAt(10, 14) + 4.4, 14], 3.4); qBub.visible = false;
  const lblPort = kit.label(scene, 'PORTHOLES', [0, 46, 14], 6, { color: '#ffffff' }); lblPort.visible = false;
  // S12 suite cutaway (bubble 7)
  const B7 = bubbles[7];
  const suite = new THREE.Group(); suite.position.copy(B7.position); scene.add(suite); suite.visible = false;
  { const fl = new THREE.Mesh(new THREE.CircleGeometry(6.4, 32).rotateX(-Math.PI / 2), kit.mat(0xe8dcc8)); fl.position.y = -2.2; suite.add(fl);
    const bed = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 12), kit.mat(0xf4f0e8)); bed.scale.set(1, 0.32, 0.8); bed.position.set(-1, -1.6, -1); suite.add(bed);
    const pil = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), kit.mat(0xe8a060)); pil.scale.set(1, 0.5, 0.7); pil.position.set(-2.6, -0.9, -1); suite.add(pil);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24).rotateX(-Math.PI / 2), kit.mat(0x5a8ac8)); rug.position.set(2.4, -2.15, 1.8); suite.add(rug);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe8a0, emissive: 0xffc860, emissiveIntensity: 1.2 })); lamp.position.set(2.4, 1.6, -2.4); suite.add(lamp);
    const chair = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), kit.mat(0xd8402a)); chair.rotation.x = Math.PI; chair.position.set(2.4, -1.2, 1.8); suite.add(chair); }
  const lbl10 = kit.label(scene, '10 SUITES', [2, B7.position.y + 9, 2], 3.2, { color: '#ffd84a' }); lbl10.visible = false;
  const lblNoC = kit.label(scene, 'NO CORNERS', [2, B7.position.y + 6.5, 2], 2.2, { color: '#ffffff' }); lblNoC.visible = false;
  // S13 pools + open-air theatre
  const theatre = new THREE.Group(); scene.add(theatre); theatre.visible = false;
  const TZ = 52, TY = hAt(0, TZ);
  for (let k = 0; k < 6; k++) { const r1 = 6 + k * 2.2; const step = new THREE.Mesh(new THREE.RingGeometry(r1, r1 + 2.1, 40, 1, Math.PI, Math.PI).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.9, side: THREE.DoubleSide })); step.position.set(0, TY - 1.8 + k * 1.1, TZ); theatre.add(step);
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(r1, r1, 1.1 + 3, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd0c4b0, side: THREE.DoubleSide })); riser.position.set(0, TY - 1.8 + k * 1.1 - 2, TZ); theatre.add(riser); }
  { const stg = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 4, 32), kit.mat(0xd8cbb4)); stg.position.set(0, TY - 3.6, TZ); theatre.add(stg); }
  const pools = new THREE.Group(); scene.add(pools); pools.visible = false;
  [[-17, 40, 4.6], [17, 38, 4.2]].forEach(([x, z, r]) => { const y = hAt(x, z) + 0.6; const deck = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.4, r + 1.6, 3, 32), kit.mat(0xe8dcc8)); deck.position.set(x, y - 1.5, z); pools.add(deck); const w = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3fb0d8, roughness: 0.1, emissive: 0x1a6a90, emissiveIntensity: 0.4 })); w.position.set(x, y + 0.02, z); pools.add(w); });
  const lblTheatre = kit.label(scene, 'OPEN-AIR THEATRE', [0, TY + 12, TZ], 4.6, { color: '#ffd84a' }); lblTheatre.visible = false;
  const lblPools = kit.label(scene, 'POOLS', [0, TY + 17, TZ - 12], 3.6, { color: '#bfe8ff' }); lblPools.visible = false;
  // S14 the party
  const party = new THREE.Group(); scene.add(party); party.visible = false;
  for (let n = 0; n < 90; n++) { const a = Math.PI + r0() * Math.PI, rr = 7 + r0() * 12, x = Math.cos(a) * rr * 1.0, z = TZ - Math.sin(a) * rr * -1; const zz = TZ - Math.abs(Math.sin(a)) * rr; kit.person(party, [x, TY - 1.8 + Math.min(5, Math.floor((rr - 6) / 2.2)) * 1.1, zz], 1.0); }
  const lights = []; for (let k = 0; k < 24; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff4fa0, 0x34f0d0, 0xffd84a, 0x9a7aff][k % 4] })); const a = Math.PI * k / 23; l.position.set(Math.cos(a) * 20, TY + 7 + Math.sin(k) * 1.5, TZ - Math.sin(a) * 20); party.add(l); lights.push(l); }
  const lblCardin = kit.label(scene, 'PIERRE CARDIN', [0, TY + 14, TZ], 5, { color: '#ffffff' }); lblCardin.visible = false;
  const pBub = kit.bubble(scene, 'Party time!', [-6, TY + 5, TZ - 8], 3); pBub.visible = false;
  // finale + Gus
  const lblRoll = kit.label(scene, 'BUBBLES OVER THE CLIFF', [0, 62, -8], 6, { color: '#ffd84a' }); lblRoll.visible = false;
  const title = kit.label(scene, 'BUBBLE PALACE', [0, 72, -10], 9); title.visible = false;
  const sub = kit.label(scene, 'ANTTI LOVAG · 1975–1989', [0, 64, -10], 4.6, { color: '#ffd84a' }); sub.visible = false;
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const gBub = kit.bubble(scene, 'No corners to bump!', [0, 0, 0], 2.2); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.8));
    boat.position.x = -60 + t * 0.8; boat.rotation.z = Math.sin(t * 1.3) * 0.04;
    owner.visible = t < T0(5); show(oBub, t, T0(0) + 0.8, T0(1));
    lovag.visible = t >= T0(3) && t < T0(11);
    // villa
    villa.visible = t >= T0(1) && t < T0(5) + 0.4;
    if (villa.visible) { pop(villa, t, T0(1), 0.6); const kb = prog(t, T0(4) + 0.1, 1.2, ease.in); vParts.forEach(p => { p.position.copy(p.userData.home).addScaledVector(p.userData.v, kb * 1.2); p.position.y -= kb * kb * 24; p.rotation.set(p.userData.spin.x * kb, p.userData.spin.y * kb, p.userData.spin.z * kb); }); vM.opacity = 1 - prog(t, T0(4) + 0.5, 0.6); }
    show(lblVilla, t, T0(1) + 0.8, T0(3)); vis(vEdges, t, T0(3) + 0.3, T0(4)); show(lblAttack, t, T0(3) + 0.6, T0(4)); show(lBub, t, T0(3) + 1.0, T0(4));
    // S5 bubbles pop top to bottom, with a little bounce
    bubbles.forEach((b, k) => { const t0 = T0(5) + 0.2 + k * Math.min(0.32, (D(5) - 1) / bubbles.length); b.visible = t >= t0; if (b.visible) { const kk = prog(t, t0, 0.6, ease.back); b.scale.setScalar(Math.max(0.001, kk)); } });
    // S6 frame + spray over the big bubble
    const sOn = t >= T0(6) && t < T0(7);
    B4.userData.m.visible = !sOn; frameG.visible = sOn; sprayShell.visible = sOn; sprayer.visible = sOn; drops.visible = sOn && t > T0(6) + 1.0;
    sprayM.opacity = prog(t, T0(6) + 1.2, D(6) - 1.6);
    if (drops.visible) drops.children.forEach(d => { const k = ((t * 1.4 + d.userData.k) % 1); const from = V(-5, hAt(-5, 8) + 2, 8); const to = B4.position.clone().add(V(Math.sin(d.userData.az) * 8, Math.sin(d.userData.el) * 8, Math.cos(d.userData.az) * 8)); d.position.lerpVectors(from, to, k); d.position.y += Math.sin(k * Math.PI) * 3; });
    show(lblFrame, t, T0(6) + 0.3, T0(6) + 1.4); show(lblSpray, t, T0(6) + 1.4, T0(7));
    // S7 paper crumples, S8 ghost bubble tries spots
    show(paper, t, T0(7) + 0.2, T0(8)); if (paper.visible) { const c = prog(t, T0(7) + D(7) * 0.6, 0.5); paper.scale.set(1 - c * 0.85, 1 - c * 0.85, 1); paper.rotation.set(c * 2, t * 0.5, c * 3); }
    show(lblPaper, t, T0(7) + 0.4, T0(8));
    const gT = t >= T0(8) && t < T0(9);
    ghostDef.visible = t >= T0(5) && !(gT && t < T0(8) + D(8) * 0.75) ? ghostDef.visible : ghostDef.visible;
    if (gT) { const u = (t - T0(8)) / D(8); const spots = [V(-20, 30, 24), V(18, 26, 26), ghostDef.position]; const i = Math.min(2, Math.floor(u * 3.2)); ghost.visible = u < 0.78; ghost.position.lerp(spots[i], 0.25); ghost.rotation.y = t; ghostDef.visible = u >= 0.75; if (u >= 0.75) pop(ghostDef, t, T0(8) + D(8) * 0.75, 0.6); }
    else ghost.visible = false;
    show(lblTry, t, T0(8) + 0.4, T0(8) + D(8) * 0.72); show(lblYes, t, T0(8) + D(8) * 0.75, T0(9));
    // S9 years
    show(lbl1975, t, T0(9) + D(9) * 0.45, T0(10)); show(lbl1989, t, T0(9) + D(9) * 0.7, T0(10)); show(lbl14, t, T0(9) + 0.3, T0(10));
    show(qBub, t, T0(10) + 0.3, T0(11));
    // S11 portholes + skylights pop
    let pi = 0; bubbles.forEach(b => { b.userData.ports.forEach(p => { const t0 = T0(11) + 0.2 + (pi++) * 0.06; p.visible = t >= t0; if (p.visible) pop(p, t, t0, 0.35); p.userData.gl.material.emissiveIntensity = 0.9 * prog(t, T0(16), 1.5); }); if (b.userData.sky) { const t0 = T0(11) + D(11) * 0.6 + b.userData.k * 0.05; b.userData.sky.visible = t >= t0; if (b.userData.sky.visible) pop(b.userData.sky, t, t0, 0.4); } });
    show(lblPort, t, T0(11) + 0.5, T0(12));
    // S12 suite cutaway
    const cut = t >= T0(12) && t < T0(13);
    vis(suite, t, T0(12), T0(13));
    { const bm = B7.userData.m.material; bm.opacity = cut ? 1 - 0.78 * prog(t, T0(12) + 0.2, 0.6) : 1; bm.depthWrite = !cut; }
    show(lbl10, t, T0(12) + 0.8, T0(13)); show(lblNoC, t, T0(12) + D(12) * 0.5, T0(13));
    // S13 theatre + pools
    show(theatre, t, T0(13) + 0.3, 1e9); show(pools, t, T0(13) + 1.0, 1e9);
    show(lblTheatre, t, T0(13) + 0.6, T0(14)); show(lblPools, t, T0(13) + 1.2, T0(14));
    // S14 party
    vis(party, t, T0(14), T0(15) + 0.2); lights.forEach((l, k) => l.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(t * 6 + k))));
    party.children.forEach((p, k) => { if (p.isGroup) p.position.y += Math.sin(t * 9 + k) * 0.02; });
    show(lblCardin, t, T0(14) + 0.5, T0(15)); show(pBub, t, T0(14) + D(14) * 0.45, T0(15));
    // S15 Gus
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const k = prog(t, T0(15), D(15) * 0.5, ease.out); gus.position.copy(TOP).add(V((1 - k) * 20, (1 - k) * 8, (1 - k) * 22)); gus.rotation.set(0, -Math.PI / 2 + 0.6, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(TOP); gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.5, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(lblRoll, t, T0(16) + D(16) * 0.45, T0(17));
    show(title, t, T0(17) + 0.3, T0(18)); show(sub, t, T0(17) + 0.8, T0(18));
  });

  // ---------------- camera (mostly from the sea, looking up the slope) ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.1)); return { pos: [lerp(-140, 40, k), lerp(90, 56, k), lerp(260, 96, k)], look: [lerp(0, -4, k), lerp(10, 24, k), lerp(60, 4, k)] }; });
  orb(T0(1), [0, 20, 0], 100, 76, 40, 50, 0.9, -0.5, 0);
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(36, 24, u), lerp(34, 38, u), lerp(70, 54, u)], look: [0, VY + 2, -4] }));
  dir.follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(40, 14, k), lerp(36, 30, k), lerp(60, 38, k)], look: [lerp(4, 8, k), lerp(VY, hAt(10, 14) + 3, k), lerp(-4, 14, k)] }; });
  dir.follow(T0(4), (t, u) => { const a = -0.6 + 1.3 * u; return { pos: [Math.sin(a) * 110, lerp(80, 70, u), Math.cos(a) * 110], look: [0, 24, 0] }; });
  orb(T0(5), [0, 20, 0], 110, 76, 50, 56, -1.1, 0.8, 0);
  dir.follow(T0(6), (t, u) => { const a = 1.2 - 1.4 * u, r = lerp(30, 22, u); return { pos: [B4.position.x + Math.sin(a) * r, B4.position.y + lerp(8, 4, u), B4.position.z + Math.cos(a) * r], look: [B4.position.x, B4.position.y, B4.position.z] }; });
  dir.follow(T0(7), (t, u) => ({ pos: [lerp(26, 18, u), lerp(hAt(10, 16) + 8, hAt(10, 16) + 6, u), lerp(42, 32, u)], look: [10, hAt(10, 16) + 4.5, 18] }));
  orb(T0(8), [0, 20, 8], 85, 64, 44, 34, 0.9, -0.9, 2);
  orb(T0(9), [0, 20, 0], 125, 95, 70, 52, -0.8, 1.0, 4);
  dir.follow(T0(10), (t, u) => ({ pos: [lerp(30, 18, u), hAt(10, 14) + lerp(6, 4, u), lerp(40, 28, u)], look: [8, hAt(10, 14) + 3, 10] }));
  orb(T0(11), [0, 20, 0], 85, 62, 30, 38, 1.0, -1.0, 4);
  dir.follow(T0(12), (t, u) => { const a = 0.8 - 1.6 * u, r = lerp(14, 9, u); return { pos: [B7.position.x + Math.sin(a) * r, B7.position.y + lerp(22, 16, u), B7.position.z + Math.cos(a) * r], look: [B7.position.x, B7.position.y - 2, B7.position.z] }; });
  orb(T0(13), [0, TY, TZ - 6], 66, 48, 34, 22, 0.5, -0.7, 0);
  orb(T0(14), [0, TY, TZ], 56, 40, 14, 22, 0.8, -0.7, 2);
  dir.follow(T0(15), (t, u) => { const a = 0.7 - 1.0 * u, r = lerp(28, 13, u); return { pos: [TOP.x + Math.sin(a) * r, TOP.y + lerp(8, 3.5, u), TOP.z + Math.cos(a) * r], look: [TOP.x, TOP.y + 0.6, TOP.z] }; });
  orb(T0(16), [0, 20, 0], 135, 92, 46, 62, -1.5, 1.0, 4);
  orb(T0(17), [0, 20, 0], 105, 95, 46, 52, 0.5, -0.7, 18, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(18), (t, u) => { const a = 0.4 - 1.6 * u; return { pos: [TOP.x + Math.sin(a) * 11, TOP.y + 3.2, TOP.z + Math.cos(a) * 11], look: [TOP.x, TOP.y + 1, TOP.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.8, T0(1) + 0.8, T0(3) + 0.6, T0(6) + 0.3, T0(6) + 1.4, T0(7) + 0.4, T0(8) + 0.4, T0(8) + D(8) * 0.75, T0(9) + 0.3, T0(10) + 0.3, T0(11) + 0.5, T0(12) + 0.8, T0(13) + 0.6, T0(14) + 0.5, T0(15) + D(15) * 0.5, T0(17) + 0.3, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < bubbles.length; k += 2) sfx.push({ t: T0(5) + 0.2 + k * Math.min(0.32, (D(5) - 1) / bubbles.length), type: 'pop' });
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }); sfx.push({ t: T0(4) + 0.3, type: 'thud' }); sfx.push({ t: T0(7) + D(7) * 0.6, type: 'thud' });
  sfx.push({ t: T0(9) + D(9) * 0.7, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

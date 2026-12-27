// Cathedral of Brasília (Oscar Niemeyer) — scene + shot list. One block per script sentence.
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
  const r0 = rng(71);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- ground: esplanade with a round hole (sunken nave) and a ramp trench ----------------
  const FLOOR = -4.5, RB = 33;                                  // sunken floor level, column foot radius
  const lawnTex = cvTex(128, 128, g => { g.fillStyle = '#8fae5a'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 700; n++) { const c = r0(); g.fillStyle = c < 0.4 ? '#7f9e4c' : c < 0.8 ? '#9fbc68' : '#b8b070'; g.fillRect(r0() * 128, r0() * 128, 2 + r0() * 3, 2); } });
  lawnTex.repeat.set(0.05, 0.05);
  const gShape = new THREE.Shape(); gShape.moveTo(-700, -700); gShape.lineTo(700, -700); gShape.lineTo(700, 700); gShape.lineTo(-700, 700); gShape.lineTo(-700, -700);
  const hole = new THREE.Path(); hole.absarc(0, 0, RB + 1.5, 0, Math.PI * 2, true); gShape.holes.push(hole);
  const rh = new THREE.Path(); rh.moveTo(-4.4, 80); rh.lineTo(4.4, 80); rh.lineTo(4.4, 116); rh.lineTo(-4.4, 116); rh.lineTo(-4.4, 80); gShape.holes.push(rh);
  const groundGeo = new THREE.ShapeGeometry(gShape, 64); groundGeo.rotateX(-Math.PI / 2);
  const groundM = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.95, transparent: true, opacity: 1 });
  const ground = new THREE.Mesh(groundGeo, groundM); ground.receiveShadow = true; scene.add(ground);
  // paved plaza ring + reflecting pool around the crown
  const paveM = new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.9, transparent: true, opacity: 1 });
  const plaza = new THREE.Mesh(new THREE.RingGeometry(RB + 1.5, 78, 96).rotateX(-Math.PI / 2), paveM); plaza.position.y = 0.04; plaza.receiveShadow = true; scene.add(plaza);
  const poolM = new THREE.MeshStandardMaterial({ color: 0x3f86ad, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 1 });
  const pool = new THREE.Mesh(new THREE.RingGeometry(RB + 4, 56, 96).rotateX(-Math.PI / 2), poolM); pool.position.y = 0.09; scene.add(pool);
  // the esplanade: long ministry slabs on both sides, Congress far away
  const slabM = kit.mat(0xeeeae0), slabG = kit.mat(0x6f8a9a, { roughness: 0.3, metalness: 0.3 });
  for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) { const z = -260 + k * 62, x = sx * 165; kit.box(scene, [14, 36, 52], 0xeeeae0, [x, 0, z], { material: slabM }); kit.box(scene, [14.4, 30, 50], 0x6f8a9a, [x, 3, z], { material: slabG }); }
  kit.box(scene, [600, 0.15, 14], 0x55575c, [0, 0.02, 120]);      // avenue
  kit.box(scene, [14, 0.15, 900], 0x55575c, [-108, 0.02, 0]); kit.box(scene, [14, 0.15, 900], 0x55575c, [108, 0.02, 0]);
  const congress = new THREE.Group(); scene.add(congress); congress.position.set(0, 0, 520);
  kit.box(congress, [14, 100, 26], 0xeeeae0, [-10, 0, 0]); kit.box(congress, [14, 100, 26], 0xeeeae0, [10, 0, 0]); kit.box(congress, [36, 4, 26], 0xeeeae0, [0, 60, 0]);
  { const bowl = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kit.mat(0xf2efe8)); bowl.scale.y = 0.5; bowl.position.set(-60, 28, -30); bowl.rotation.x = Math.PI; congress.add(bowl); }
  { const dome = new THREE.Mesh(new THREE.SphereGeometry(22, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf2efe8)); dome.scale.y = 0.55; dome.position.set(60, 12, -30); congress.add(dome); }
  kit.box(congress, [180, 12, 60], 0xe0dbd0, [0, 0, -30]);
  for (let n = 0; n < 40; n++) { const x = (r0() - 0.5) * 340, z = -300 + r0() * 160; if (Math.abs(x) < 90) continue; kit.tree(scene, [x, 0, z], 1.6 + r0()); }

  // ---------------- S1-S3: the "classic recipe" ghost church ----------------
  const classic = new THREE.Group(); scene.add(classic); classic.visible = false;
  const stoneM = new THREE.MeshStandardMaterial({ color: 0x9c958a, roughness: 0.95, transparent: true, opacity: 1 });
  const cParts = [];
  const cb = (sz, p, m = stoneM) => { const b = kit.box(classic, sz, 0, p, { material: m }); b.userData.home = b.position.clone(); b.userData.v = V((r0() - 0.5) * 40, 20 + r0() * 30, (r0() - 0.5) * 40); b.userData.spin = V(r0() * 4, r0() * 4, r0() * 4); cParts.push(b); return b; };
  const wallL = cb([5, 24, 66], [-12, 0, 6]), wallR = cb([5, 24, 66], [12, 0, 6]);
  cb([29, 24, 5], [0, 0, 37]); cb([29, 24, 5], [0, 0, -25]);
  for (const s of [-1, 1]) { const rf = cb([18, 1.6, 68], [s * 7.2, 27, 6]); rf.rotation.z = -s * 0.62; rf.userData.rz = -s * 0.62; rf.material = kit.mat(0x6e5a4a); }
  const tower = cb([12, 46, 12], [0, 0, -33]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(7.6, 30, 4), stoneM); spire.position.set(0, 61, -33); spire.rotation.y = Math.PI / 4; spire.castShadow = true; classic.add(spire); spire.userData.home = spire.position.clone(); spire.userData.v = V(6, 40, -10); spire.userData.spin = V(2, 1, 3); cParts.push(spire);
  const slits = []; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const w = kit.box(classic, [0.4, 6, 1.6], 0x2a2620, [s * 14.6, 8, -16 + k * 9.5]); w.userData.home = w.position.clone(); w.userData.v = V(s * 30, 30, 0); w.userData.spin = V(1, 1, 1); slits.push(w); cParts.push(w); }
  const lblWalls = kit.label(scene, 'THICK WALLS', [-30, 20, 6], 9, { color: '#ffd84a' }); lblWalls.visible = false;
  const lblSpire = kit.label(scene, 'SPIRE', [0, 80, -33], 8, { color: '#ffffff' }); lblSpire.visible = false;
  const lblDark = kit.label(scene, 'TOO DARK', [0, 40, 22], 8, { color: '#ff4a2e', stroke: '#ffffff' }); lblDark.visible = false;
  const shade = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0a0a14, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false })); shade.position.set(0, 12, 6); scene.add(shade); shade.visible = false;
  // Niemeyer + a few people on the empty site
  const people = new THREE.Group(); scene.add(people);
  const niemeyer = kit.person(people, [-8, 0, -62], 2.4);
  kit.crowd(people, 8, [-24, -96, 24, -84], 0, 4);
  const nBub = kit.bubble(scene, 'Need a cathedral!', [-8, 6, -62], 9); nBub.visible = false;
  const lblCap = kit.label(scene, 'NEW CAPITAL', [0, 34, 0], 17, { color: '#ffd84a' }); lblCap.visible = false;
  const lblYear = kit.label(scene, 'BRASÍLIA · 1958', [0, 20, 0], 10, { color: '#ffffff' }); lblYear.visible = false;

  // ---------------- the 16 columns ----------------
  const NC = 16, SW = 0.78;
  const bez = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * b + u * u * c;
  const prof = s => { if (s <= SW) { const u = s / SW; return [bez(RB, 20, 6.6, u), bez(0, 11, 30, u)]; } const u = (s - SW) / (1 - SW); return [bez(6.6, 6.0, 11.8, u), bez(30, 36, 42.5, u)]; };
  const wAt = s => s <= SW ? lerp(5.2, 1.7, s / SW) : lerp(1.7, 0.6, (s - SW) / (1 - SW));
  const dAt = s => s <= SW ? lerp(3.4, 2.0, s / SW) : lerp(2.0, 0.7, (s - SW) / (1 - SW));
  const colGeo = (() => {
    const M = 56, pos = [];
    const ring = [];
    for (let i = 0; i <= M; i++) {
      const s = i / M, [r, y] = prof(s), [r2, y2] = prof(Math.min(1, s + 1e-3)), [r1, y1] = prof(Math.max(0, s - 1e-3));
      let tr = r2 - r1, ty = y2 - y1; const L = Math.hypot(tr, ty); tr /= L; ty /= L;
      const nr = ty, ny = -tr;                                    // outward normal in the profile plane
      const w = wAt(s) / 2, d = dAt(s) / 2, x = r - RB;
      ring.push([[x + nr * d, y + ny * d, w], [x + nr * d, y + ny * d, -w], [x - nr * d, y - ny * d, -w], [x - nr * d, y - ny * d, w]]);
    }
    for (let i = 0; i < M; i++) for (let k = 0; k < 4; k++) {
      const a = ring[i][k], b = ring[i][(k + 1) % 4], c = ring[i + 1][(k + 1) % 4], e = ring[i + 1][k];
      pos.push(...a, ...e, ...c, ...a, ...c, ...b);
    }
    const top = ring[M]; pos.push(...top[0], ...top[1], ...top[2], ...top[0], ...top[2], ...top[3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  })();
  const concM = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.55, side: THREE.DoubleSide });
  const hotM = new THREE.MeshStandardMaterial({ color: 0xffd84a, roughness: 0.5, emissive: 0xffa020, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const cols = [];
  for (let k = 0; k < NC; k++) {
    const a = k * Math.PI * 2 / NC, g = new THREE.Group(); g.position.set(Math.cos(a) * RB, 0, -Math.sin(a) * RB); g.rotation.y = a;
    const tilt = new THREE.Group(); g.add(tilt);
    const m = new THREE.Mesh(colGeo, concM); m.castShadow = true; m.receiveShadow = true; tilt.add(m);
    g.userData = { a, tilt, m }; scene.add(g); g.visible = false; cols.push(g);
  }
  const tipOf = k => { const a = k * Math.PI * 2 / NC, [r, y] = prof(1); return V(Math.cos(a) * r, y, -Math.sin(a) * r); };
  const lblCount = kit.label(scene, '16 COLUMNS', [0, 56, 0], 11, { color: '#ffd84a' }); lblCount.visible = false;
  const lbl90 = kit.label(scene, '≈ 90 TONNES EACH', [34, 27, 0], 6, { color: '#ffd84a' }); lbl90.visible = false;
  const crane = new THREE.Group(); scene.add(crane); crane.visible = false;
  kit.box(crane, [2, 56, 2], 0xf2b632, [62, 0, -14]); kit.box(crane, [44, 1.6, 1.6], 0xf2b632, [48, 56, -14]); kit.rod(crane, [33, 56, -14], [33, 40, -14], 0.12, 0x333333);
  // S7 lean arrows, S8 ring
  const arrows = new THREE.Group(); scene.add(arrows); arrows.visible = false;
  const arrM = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, ar = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 9, 10), arrM); sh.rotation.z = Math.PI / 2; sh.position.x = 4.5; const hd = new THREE.Mesh(new THREE.ConeGeometry(2, 4, 12), arrM); hd.rotation.z = Math.PI / 2; hd.position.x = -1.5; ar.add(sh, hd); ar.position.set(Math.cos(a) * 22, 22, -Math.sin(a) * 22); ar.rotation.y = a; ar.userData.a = a; arrows.add(ar); }
  const lblFall = kit.label(scene, 'FALLING IN!', [0, 56, 0], 11, { color: '#ff4a2e', stroke: '#ffffff' }); lblFall.visible = false;
  const ringM = new THREE.MeshStandardMaterial({ color: 0xffd84a, emissive: 0xffb020, emissiveIntensity: 0.8, roughness: 0.4 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.7, 0.9, 12, 48), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 30; scene.add(ring); ring.visible = false;
  const pushers = new THREE.Group(); scene.add(pushers); pushers.visible = false;
  const pM = new THREE.MeshBasicMaterial({ color: 0xffd84a });
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) * Math.PI * 2 / 16, p = new THREE.Group(); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.6, 10), pM); sh.rotation.z = Math.PI / 2; p.add(sh); p.position.set(Math.cos(a) * 8.4, 30, -Math.sin(a) * 8.4); p.rotation.y = a + Math.PI / 2; pushers.add(p); }
  const lblRing = kit.label(scene, 'THEY PUSH EACH OTHER UP', [0, 52, 0], 4.4, { color: '#ffd84a' }); lblRing.visible = false;

  // ---------------- glass skin (clear 1970, stained 1990) ----------------
  const lathePts = []; for (let i = 0; i <= 40; i++) { const [r, y] = prof(SW * i / 40); lathePts.push(new THREE.Vector2(r - 0.1, y)); } lathePts.push(new THREE.Vector2(0.01, 30));
  const latheGeo = new THREE.LatheGeometry(lathePts, 96);
  const clearM = new THREE.MeshStandardMaterial({ color: 0x9cc8e0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const peretti = cvTex(1024, 512, g => {
    const pal = ['#1f5fa8', '#2f86c8', '#5fb0e0', '#2f9a7a', '#7cc8a8', '#f2f4f6', '#8a6a4a'];
    g.fillStyle = '#3a8ad0'; g.fillRect(0, 0, 1024, 512);
    for (let n = 0; n < 120; n++) { g.fillStyle = pal[Math.floor(r0() * pal.length)]; g.beginPath(); const x = r0() * 1024, y = r0() * 512, rx = 30 + r0() * 120, ry = 20 + r0() * 90; g.ellipse(x, y, rx, ry, r0() * 3, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 10; for (let n = 0; n < 14; n++) { g.beginPath(); g.moveTo(r0() * 1024, 0); g.bezierCurveTo(r0() * 1024, 170, r0() * 1024, 340, r0() * 1024, 512); g.stroke(); }
  });
  peretti.repeat.set(4, 1);
  const stainM = new THREE.MeshStandardMaterial({ map: peretti, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, emissive: 0x2a5a90, emissiveIntensity: 0.25 });
  const glassC = new THREE.Mesh(latheGeo, clearM), glassS = new THREE.Mesh(latheGeo, stainM); scene.add(glassC, glassS); glassC.visible = glassS.visible = false;
  const lblGlass = kit.label(scene, 'ALL WINDOW', [0, 56, 0], 11, { color: '#bfe8ff' }); lblGlass.visible = false;
  const lbl1970 = kit.label(scene, '1970', [0, 56, 0], 10, { color: '#ffffff' }); lbl1970.visible = false;
  const lbl1990 = kit.label(scene, '1990', [0, 56, 0], 10, { color: '#7fd0ff' }); lbl1990.visible = false;

  // ---------------- the sunken nave, tunnel, ramp ----------------
  const below = new THREE.Group(); scene.add(below);
  const floorM = kit.mat(0xd8d2c6);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(RB + 1.5, 64).rotateX(-Math.PI / 2), floorM); floor.position.y = FLOOR; floor.receiveShadow = true; below.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.9, side: THREE.DoubleSide });
  const gapA = 0.14; const drum = new THREE.Mesh(new THREE.CylinderGeometry(RB + 1.5, RB + 1.5, -FLOOR, 64, 1, true, Math.PI + gapA, Math.PI * 2 - 2 * gapA), wallM); drum.position.y = FLOOR / 2; below.add(drum);
  for (let k = 0; k < 11; k++) { const z = -18 + k * 3.4, half = Math.sqrt(Math.max(0, 26 * 26 - z * z)) - 4; for (const s of [-1, 1]) kit.box(below, [half - 2, 1, 0.9], 0x7a5a3a, [s * (half / 2 + 2), FLOOR, z]); }
  kit.box(below, [8, 1.4, 4], 0xf2efe8, [0, FLOOR, 24]); kit.box(below, [0.5, 9, 0.5], 0xc8a040, [0, FLOOR + 1.4, 26]); kit.box(below, [4, 0.5, 0.5], 0xc8a040, [0, FLOOR + 7.4, 26]);
  // tunnel under the plaza and pool (z -80 .. -34) + open ramp down from the lawn (z -116 .. -80)
  const tunM = new THREE.MeshStandardMaterial({ color: 0x4a4640, roughness: 0.95, side: THREE.DoubleSide });
  for (const s of [-1, 1]) kit.box(below, [0.6, -FLOOR, 46], 0, [s * 4.3, FLOOR, -57], { material: tunM });
  kit.box(below, [9.2, 0.5, 46], 0, [0, -0.6, -57], { material: tunM });
  kit.box(below, [8, 0.2, 46], 0x5a5650, [0, FLOOR - 0.2, -57]);
  const lamps = []; for (let k = 0; k < 10; k++) for (const s of [-1, 1]) lamps.push(kit.box(below, [0.2, 0.5, 1.2], 0xffe0a0, [s * 3.95, FLOOR + 3, -78 + k * 4.6], { emissive: 0xffc060, emissiveIntensity: 1.2 }));
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 36), kit.mat(0xd8d2c6)); ramp.position.set(0, FLOOR / 2 - 0.2, -98); ramp.rotation.x = Math.atan2(-FLOOR, 36); below.add(ramp);
  for (const s of [-1, 1]) kit.box(below, [0.6, -FLOOR, 36], 0xcfc8ba, [s * 4.7, FLOOR, -98]);
  const lblDarkT = kit.label(scene, 'DARK…', [0, FLOOR + 3.4, -50], 2.0, { color: '#ffffff' }); lblDarkT.visible = false;
  const lblLight = kit.label(scene, 'LIGHT!', [0, 14, 10], 6, { color: '#ffd84a' }); lblLight.visible = false;
  const lblBelow = kit.label(scene, 'BELOW GROUND', [0, -8, 0], 8, { color: '#ffd84a' }); lblBelow.visible = false;
  const dims = new THREE.Group(); scene.add(dims); dims.visible = false;
  kit.rod(dims, [-RB, 47, 0], [RB, 47, 0], 0.35, 0xffd84a); kit.rod(dims, [-RB, 45, 0], [-RB, 49, 0], 0.3, 0xffd84a); kit.rod(dims, [RB, 45, 0], [RB, 49, 0], 0.3, 0xffd84a);
  kit.rod(dims, [44, 0, 0], [44, 42.5, 0], 0.35, 0xffffff); kit.rod(dims, [42, 42.5, 0], [46, 42.5, 0], 0.3, 0xffffff);
  const lbl70 = kit.label(scene, '70 M', [0, 53, 0], 8, { color: '#ffd84a' }); lbl70.visible = false;
  const lbl42 = kit.label(scene, '42 M', [54, 21, 0], 8, { color: '#ffffff' }); lbl42.visible = false;
  const asker = kit.person(scene, [-8, 0, -60], 2.2); asker.visible = false;
  const qBub = kit.bubble(scene, "Where's the rest?", [-8, 4.8, -60], 3.4); qBub.visible = false;

  // ---------------- angels, evangelists, bell tower, baptistery ----------------
  const angels = [];
  const angM = kit.mat(0xf4f2ee, { roughness: 0.5 });
  [[-5, 17, -2, 1.0], [4, 13, 5, 0.8], [7, 20.5, -7, 0.65]].forEach(([x, y, z, s]) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s * 1.6); scene.add(g);
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.4, 12), angM); body.rotation.z = 0.25; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), angM); head.position.set(-0.35, 2.0, 0); g.add(head);
    for (const k of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 1.6), angM); w.position.set(0.3, 0.9, k * 0.9); w.rotation.x = k * 0.7; g.add(w); }
    kit.rod(scene, [x, y + 2.6 * s * 1.6, z], [x, 31, z], 0.04, 0x222222);
    g.userData.y = y; angels.push(g);
  });
  const lblAng = kit.label(scene, '3 ANGELS', [0, 26, 6], 3, { color: '#ffd84a' }); lblAng.visible = false;
  const bronze = kit.mat(0x7a5a30, { roughness: 0.45, metalness: 0.6 });
  const evang = [];
  [-13, -7, 7, 13].forEach((x, n) => { const g = new THREE.Group(); g.position.set(x, 0, -121); scene.add(g);
    kit.box(g, [2.2, 1.2, 2.2], 0xcfc8ba, [0, 0, 0]);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 4.2, 10), bronze); b.position.y = 3.3; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), bronze); h.position.y = 5.9; g.add(h);
    kit.box(g, [0.9, 0.7, 0.2], 0, [0.2, 3.6, 0.8], { material: bronze }); g.rotation.y = Math.PI + (x < 0 ? 0.3 : -0.3); evang.push(g); });
  const lblEv = kit.label(scene, '4 EVANGELISTS', [0, 11, -121], 3.2, { color: '#ffd84a' }); lblEv.visible = false;
  const bell = new THREE.Group(); scene.add(bell); bell.position.set(-58, 0, -70);
  for (const s of [-1, 1]) kit.box(bell, [1.4, 20, 1.4], 0xf2efe8, [s * 5, 0, 0]);
  kit.box(bell, [12, 1.2, 1.6], 0xf2efe8, [0, 19, 0]);
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.0, 1.6, 12), kit.mat(0x8a6a3a, { metalness: 0.6, roughness: 0.4 })); b.position.set(-3.6 + k * 2.4, 17.4, 0); bell.add(b); }
  const bapt = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf4f2ec, { roughness: 0.5 })); bapt.scale.set(11, 5, 8); bapt.position.set(52, 0, -52); bapt.castShadow = true; scene.add(bapt);

  // ---------------- finale crowd, Gus, titles ----------------
  const crowdG = new THREE.Group(); scene.add(crowdG); crowdG.visible = false;
  for (let n = 0; n < 260; n++) { const a = r0() * Math.PI * 2, r = 4 + Math.sqrt(r0()) * 24; kit.person(crowdG, [Math.cos(a) * r, FLOOR, Math.sin(a) * r], 1.1); }
  const lbl4000 = kit.label(scene, '4,000 PEOPLE', [0, 60, 0], 12, { color: '#ffd84a' }); lbl4000.visible = false;
  const lblSky = kit.label(scene, 'SKY = CEILING', [0, 50, 0], 8, { color: '#ffffff' }); lblSky.visible = false;
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const PERCH = tipOf(1).add(V(0, 0.3, 0));
  const gBub = kit.bubble(scene, '16 perches. All mine!', [0, 0, 0], 2.4); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  const title = kit.label(scene, 'CATHEDRAL OF BRASÍLIA', [0, 60, 0], 9); title.visible = false;
  const sub = kit.label(scene, 'OSCAR NIEMEYER · 1970', [0, 51, 0], 6, { color: '#ffd84a' }); sub.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.8));
    // S0 site
    show(lblCap, t, T0(0) + 0.6, T0(1)); show(lblYear, t, T0(0) + 1.4, T0(1)); show(nBub, t, T0(0) + 2.4, T0(1));
    niemeyer.visible = t < T0(5);
    // S1-S4 classic church: appears, darkens, then flies apart
    classic.visible = t >= T0(1) && t < T0(5);
    if (classic.visible) {
      pop(classic, t, T0(1), 0.6);
      const thick = prog(t, T0(3), 1.2, ease.inOut); wallL.scale.x = wallR.scale.x = 1 + thick * 0.9; wallL.position.x = -12 - thick * 2; wallR.position.x = 12 + thick * 2;
      slits.forEach(s => (s.scale.y = 1 - thick * 0.7));
      const kb = prog(t, T0(4) + 0.15, 1.3, ease.in);
      cParts.forEach(p => { if (!p.userData.home) return; if (p !== wallL && p !== wallR) p.position.copy(p.userData.home); else p.position.y = p.userData.home.y; p.position.addScaledVector(p.userData.v, kb * 1.4); p.position.y -= kb * kb * 30; p.rotation.set(p.userData.spin.x * kb, p.userData.spin.y * kb + (p === spire ? Math.PI / 4 : 0), p.userData.spin.z * kb + (p.userData.rz || 0)); });
      stoneM.opacity = 1 - prog(t, T0(4) + 0.6, 0.8);
    }
    show(lblWalls, t, T0(1) + 0.8, T0(2)); show(lblSpire, t, T0(1) + 1.6, T0(2));
    show(lblDark, t, T0(3) + 0.5, T0(4));
    shade.visible = t >= T0(3) && t < T0(4) + 0.3; shade.material.opacity = 0.55 * prog(t, T0(3), 1.0) * (1 - prog(t, T0(4), 0.3));
    // S5 columns rise one by one
    const cStart = T0(5) + 0.3, cStep = Math.min(0.32, (D(5) - 1.2) / NC);
    cols.forEach((c, k) => { const t0 = cStart + k * cStep; c.visible = t >= t0; if (c.visible) { const kk = prog(t, t0, 0.55, ease.back); c.scale.setScalar(Math.max(0.001, kk)); } });
    show(lblCount, t, T0(5) + D(5) * 0.55, T0(6));
    // S6 one hot column, 90 t, crane
    cols[0].userData.m.material = t >= T0(6) && t < T0(7) ? hotM : concM;
    show(lbl90, t, T0(6) + 0.4, T0(7)); 
    // S7 lean & wobble inward, S8 ring locks them
    const lean = t >= T0(7) && t < T0(8) ? Math.sin((t - T0(7)) * 7) * 0.05 * prog(t, T0(7), 0.8) + 0.04 * prog(t, T0(7), 1.5) : t >= T0(8) && t < T0(8) + 1 ? 0.04 * (1 - prog(t, T0(8), 0.6, ease.out)) : 0;
    cols.forEach(c => (c.userData.tilt.rotation.z = lean));
    vis(arrows, t, T0(7) + 0.4, T0(8)); arrows.children.forEach(a => { const p = 22 - ((t * 9) % 6); a.position.set(Math.cos(a.userData.a) * p, 22, -Math.sin(a.userData.a) * p); });
    show(lblFall, t, T0(7) + 0.6, T0(8));
    show(ring, t, T0(8) + 0.3, T0(9) + 0.4); ringM.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 8);
    vis(pushers, t, T0(8) + 0.7, T0(9)); pushers.children.forEach((p, k) => p.scale.setScalar(0.8 + 0.3 * Math.sin(t * 10 + k)));
    show(lblRing, t, T0(8) + 1.0, T0(9));
    // S9 glass fills in; S14 clear -> stained
    const gIn = prog(t, T0(9) + 0.3, 1.4), toStain = prog(t, T0(14) + D(14) * 0.45, 1.2);
    clearM.opacity = 0.6 * gIn * (1 - toStain); stainM.opacity = 0.82 * toStain;
    glassC.visible = clearM.opacity > 0.01; glassS.visible = stainM.opacity > 0.01;
    show(lblGlass, t, T0(9) + 1.0, T0(10));
    show(lbl1970, t, T0(14) + 0.3, T0(14) + D(14) * 0.45); show(lbl1990, t, T0(14) + D(14) * 0.5, T0(15));
    // S10 question, S11 ground goes see-through
    vis(asker, t, T0(10), T0(11)); show(qBub, t, T0(10) + 0.4, T0(11));
    const xr = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.4, 1.0) * (1 - prog(t, T0(12) - 0.5, 0.5)) : 0;
    groundM.opacity = paveM.opacity = 1 - 0.72 * xr; poolM.opacity = 1 - 0.75 * xr;
    groundM.depthWrite = paveM.depthWrite = poolM.depthWrite = xr < 0.05;
    vis(dims, t, T0(11) + D(11) * 0.4, T0(12)); show(lbl70, t, T0(11) + D(11) * 0.4, T0(12)); show(lbl42, t, T0(11) + D(11) * 0.6, T0(12)); show(lblBelow, t, T0(11) + 0.8, T0(12));
    // S12 tunnel labels
    show(lblDarkT, t, T0(12) + D(12) * 0.3, T0(12) + D(12) * 0.62); show(lblLight, t, T0(12) + D(12) * 0.72, T0(13));
    lamps.forEach((l, k) => (l.material.emissiveIntensity = 1.0 + 0.3 * Math.sin(t * 3 + k)));
    // S13 angels sway, evangelists
    angels.forEach((a, k) => { a.position.y = a.userData.y + Math.sin(t * 1.3 + k * 2) * 0.4; a.rotation.y = Math.sin(t * 0.6 + k) * 0.5; });
    show(lblAng, t, T0(13) + 0.5, T0(13) + D(13) * 0.55); show(lblEv, t, T0(13) + D(13) * 0.6, T0(14));
    // S15 Gus
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const k = prog(t, T0(15), D(15) * 0.55, ease.out); gus.position.copy(PERCH).add(V((1 - k) * 30, (1 - k) * 12, (1 - k) * 24)); gus.rotation.set(0, 0.8 + (1 - k) * 0.8, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, 0.3 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 3.2, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.55, T0(16));
    next.position.set(gus.position.x, gus.position.y + 3.2, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    // S16 finale crowd
    vis(crowdG, t, T0(16), 1e9); show(lbl4000, t, T0(16) + 0.6, T0(17)); show(lblSky, t, T0(16) + D(16) * 0.55, T0(17));
    show(title, t, T0(17) + 0.3, T0(18)); show(sub, t, T0(17) + 0.8, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tun = (t, u) => {
    if (u < 0.22) { const k = ease.inOut(u / 0.22); return { pos: [0, lerp(7, FLOOR + 2, k), lerp(-140, -84, k)], look: [0, lerp(-1, FLOOR + 1.8, k), lerp(-95, -40, k)] }; }
    if (u < 0.62) { const k = (u - 0.22) / 0.4; return { pos: [0, FLOOR + 2, lerp(-84, -36, k)], look: [0, FLOOR + 2.2, lerp(-30, 0, k)] }; }
    const k = ease.out((u - 0.62) / 0.38); return { pos: [lerp(0, 6, k), lerp(FLOOR + 2, 1, k), lerp(-36, -18, k)], look: [0, lerp(FLOOR + 2.2, 30, k), lerp(0, 4, k)] };
  };
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.1)); const a = lerp(3.9, 2.4, k), r = lerp(300, 100, k); return { pos: [Math.sin(a) * r, lerp(130, 26, k), Math.cos(a) * r], look: [0, lerp(0, 10, k), lerp(60, 0, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 125, radius2: 92, height: 22, height2: 46, a0: 4.3, a1: 2.1, lookY: 26 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(100, 62, u), lerp(14, 28, u), lerp(-106, -62, u)], look: [0, 22, 0] }))
    .add({ t0: T0(3), orbit: { center: [0, 0, 6], radius: 95, radius2: 66, height: 10, height2: 30, a0: -1.5, a1: 0.9, lookY: 18 }, push: 0 })
    .follow(T0(4), (t, u) => { const a = 2.2 - 1.4 * u; return { pos: [Math.sin(a) * 150, lerp(50, 80, u), Math.cos(a) * 150], look: [0, 12, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 140, radius2: 100, height: 18, height2: 62, a0: -3.3, a1: -0.6, lookY: 22 }, push: 0 })
    .follow(T0(6), (t, u) => ({ pos: [lerp(110, 80, u), lerp(14, 34, u), lerp(-70, 45, u)], look: [30, 20, 0] }))
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 120, radius2: 92, height: 10, height2: 36, a0: 0.1, a1: 2.3, lookY: 24 }, push: 0 })
    .follow(T0(8), (t, u) => { const a = 0.2 + 1.8 * u, r = lerp(70, 52, u); return { pos: [Math.sin(a) * r, lerp(76, 66, u), Math.cos(a) * r], look: [0, 30, 0] }; })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 120, radius2: 86, height: 6, height2: 30, a0: 2.0, a1: 4.5, lookY: 24 }, push: 0 })
    .follow(T0(10), (t, u) => ({ pos: [lerp(-62, -20, u), lerp(3, 5, u), lerp(-96, -82, u)], look: [lerp(-10, 0, u), lerp(4, 14, u), -40] }))
    .add({ t0: T0(11), orbit: { center: [0, 0, -10], radius: 115, radius2: 90, height: 72, height2: 42, a0: -2.9, a1: -0.4, lookY: 0 }, push: 0 })
    .follow(T0(12), tun)
    .follow(T0(13), (t, u) => { if (u < 0.55) { const a = 2.8 - 2.8 * (u / 0.55); return { pos: [Math.sin(a) * 15, FLOOR + 3, Math.cos(a) * 15], look: [0, 17, 0] }; } const k = (u - 0.55) / 0.45; return { pos: [lerp(-44, -6, k), lerp(7, 4, k), lerp(-146, -134, k)], look: [lerp(-6, 4, k), 4, -121] }; })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 115, radius2: 80, height: 8, height2: 40, a0: -1.9, a1: 1.0, lookY: 24 }, push: 0 })
    .follow(T0(15), (t, u) => { const a = 1.4 - 1.2 * u, r = lerp(34, 16, u); return { pos: [PERCH.x + Math.sin(a) * r, PERCH.y + lerp(8, 3, u), PERCH.z + Math.cos(a) * r], look: [PERCH.x, PERCH.y + 0.8, PERCH.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 150, radius2: 95, height: 8, height2: 44, a0: 3.7, a1: 0.9, lookY: 24 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 118, radius2: 100, height: 18, height2: 32, a0: -0.1, a1: 1.9, lookY: 34 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [PERCH.x, PERCH.y, PERCH.z], radius: 12, radius2: 9, height: 3, height2: 2.5, a0: 0.1, a1: 3.3, lookY: 1.2 }, ease: ease.linear, push: 0, drift: 0 });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.6, T0(1) + 0.8, T0(3) + 0.5, T0(6) + 0.4, T0(7) + 0.6, T0(8) + 1.0, T0(9) + 1.0, T0(10) + 0.4, T0(11) + 0.8, T0(13) + 0.5, T0(14) + 0.3, T0(15) + D(15) * 0.55, T0(16) + 0.6, T0(17) + 0.3, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < NC; k += 3) sfx.push({ t: T0(5) + 0.3 + k * Math.min(0.32, (D(5) - 1.2) / NC), type: 'pop' });
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }); sfx.push({ t: T0(4) + 0.4, type: 'thud' });
  sfx.push({ t: T0(8) + 0.4, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Guangzhou Circle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, annulusGeo, makeRing, RING } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const { cy, R, r, FH, HD } = RING;
  const wallX = y => Math.sqrt(Math.max(0, R * R - (y - cy) * (y - cy)));

  // ---------------- world: Pearl River, Liwan district ----------------
  const BANK = 34, FAR = 340;
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.6 });
  const wat = new THREE.Mesh(new THREE.PlaneGeometry(3000, FAR - BANK), waterMat);
  wat.rotation.x = -Math.PI / 2; wat.position.set(0, -0.8, (BANK + FAR) / 2); wat.receiveShadow = true; wat.renderOrder = 2; scene.add(wat);
  kit.plane(scene, [3000, 1500], P.ground, [0, 0, BANK - 750]);
  kit.plane(scene, [3000, 1200], P.ground, [0, 0, FAR + 600]);
  kit.box(scene, [3000, 3.2, 1.5], 0xbdb6aa, [0, -3.2, BANK]);
  kit.box(scene, [3000, 3.2, 1.5], 0xbdb6aa, [0, -3.2, FAR]);
  kit.plane(scene, [3000, 7], 0xcfc6b5, [0, 0.03, BANK - 4.5]);                    // promenade
  kit.plane(scene, [260, 70], P.concrete, [0, 0.02, -5]);                           // plaza
  kit.city(scene, [-560, -560, 560, -150], { seed: 31, minH: 14, maxH: 110, cell: 28, fill: 0.85 });
  kit.city(scene, [-560, -150, -170, 10], { seed: 32, minH: 12, maxH: 70, cell: 28, fill: 0.85 });
  kit.city(scene, [170, -150, 560, 10], { seed: 33, minH: 12, maxH: 70, cell: 28, fill: 0.85 });
  kit.city(scene, [-600, FAR + 20, 600, 760], { seed: 34, minH: 14, maxH: 120, cell: 30, fill: 0.85 });
  const rT = rng(5);
  for (let i = 0; i < 46; i++) { const x = -230 + rT() * 460; if (Math.abs(x) > 34) kit.tree(scene, [x, 0, BANK - 9 + rT() * 2], 1.4 + rT() * 0.6); }
  for (let i = 0; i < 30; i++) { const x = -260 + rT() * 520; kit.tree(scene, [x, 0, FAR + 6 + rT() * 3], 1.5 + rT() * 0.6); }
  const podium = kit.box(scene, [58, 6, 46], 0xd6d0c4, [0, 0, 0]);

  // boats
  const boats = [];
  const mkBoat = (col, big) => {
    const g = new THREE.Group(); scene.add(g);
    const L = big ? 22 : 11;
    kit.box(g, [L, 2, 4.6], col, [0, -0.8, 0]);
    kit.box(g, [L * 0.55, 2.2, 3.8], 0xf4f1ea, [-L * 0.08, 1.2, 0]);
    kit.box(g, [L * 0.56, 0.7, 3.9], 0x3d5f7c, [-L * 0.08, 2.0, 0]);
    if (big) kit.box(g, [L * 0.4, 1.8, 3.4], 0xf4f1ea, [-L * 0.1, 3.4, 0]);
    const wake = kit.box(g, [L * 1.4, 0.05, 3.2], 0xe8f4fa, [-L * 1.1, -0.72, 0]); wake.castShadow = false;
    return g;
  };
  const lanes = [[62, 7], [84, -9], [108, 8], [140, -6], [175, 10], [215, -8], [255, 7], [290, -9]];
  lanes.forEach(([z, v], n) => { for (let k = 0; k < 3; k++) boats.push({ g: mkBoat([0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][(n + k) % 4], (n + k) % 3 === 0), z, v, x0: k * 233 + n * 61 }); });
  // hero boats that pass close in front of the low river shots
  const heroA = mkBoat(0xe86a5c, true), heroB = mkBoat(0x4f8fd6, false), heroC = mkBoat(0xf2c14e, false);
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: BANK - 7 + (n % 5) * 1.2, x0: n * 19, v: (n % 2 ? 1 : -1) * (1.2 + (n % 4) * 0.3) });

  // client on the promenade (hook)
  const CL = new THREE.Vector3(18, 0, BANK - 4);
  const client = kit.person(scene, [CL.x, 0, CL.z], 1.1);
  const b1 = kit.bubble(scene, 'Make it Chinese!', [CL.x, 2.5, CL.z], 2.6); b1.visible = false;
  const b2 = kit.bubble(scene, 'No glass box!', [CL.x, 2.5, CL.z], 2.6); b2.visible = false;

  // ---------------- naive glass tower + boring copies ----------------
  const towerFloors = [];
  const tGlass = kit.mat(0x8fb8d6, { roughness: 0.25, metalness: 0.2 });
  for (let f = 0; f < 33; f++) {
    const g = new THREE.Group(); g.position.y = 6 + f * FH; scene.add(g);
    kit.box(g, [30, FH - 0.6, 30], 0, [0, 0.6, 0], { material: tGlass });
    kit.box(g, [30.4, 0.6, 30.4], 0xf1eee6, [0, 0, 0]);
    towerFloors.push(g); g.visible = false;
  }
  const boring = [[-200, -30], [-120, -185], [60, -225], [190, -95], [265, -15], [-285, -120], [135, -320]].map(([x, z], n) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [30, 140, 30], 0xc8ced4, [0, 0, 0]);
    for (let y = 6; y < 140; y += 6) kit.box(g, [30.3, 2.4, 30.3], 0x8aa3b8, [0, y, 0]);
    g.visible = false; return g;
  });
  const yawn = kit.bubble(scene, 'Yawn…', [10, 158, 20], 18); yawn.visible = false;

  // ---------------- jade bi disc ----------------
  const J = new THREE.Vector3(100, 0, 14);
  const jade = new THREE.Group(); jade.position.copy(J); scene.add(jade);
  kit.box(jade, [2.6, 1.2, 1.6], 0xb23a2e, [0, 0, 0]);
  kit.box(jade, [2.9, 0.15, 1.9], 0xd9b25a, [0, 1.2, 0]);
  for (const s of [-1, 1]) kit.box(jade, [0.25, 1.0, 0.5], 0x6b4a2e, [s * 0.9, 1.35, 0]);
  const jadeMat = kit.mat(0x3fae7e, { roughness: 0.3, metalness: 0.05 });
  const disc = new THREE.Group(); disc.position.set(0, 3.45, 0); jade.add(disc);
  const dm = new THREE.Mesh(annulusGeo(2, 0.75, 0.32, { bevel: 0.06 }), jadeMat); dm.castShadow = true; disc.add(dm);
  const grains = [];
  for (let x = -1.9; x <= 1.9; x += 0.24) for (let y = -1.9; y <= 1.9; y += 0.21) { const xx = x + ((Math.round(y / 0.21) % 2) ? 0.12 : 0), rr = Math.hypot(xx, y); if (rr > 0.92 && rr < 1.82) grains.push([xx, y]); }
  const gm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 6, 4), jadeMat, grains.length * 2);
  const mtx = new THREE.Matrix4(); grains.forEach(([x, y], n) => { mtx.makeTranslation(x, y, 0.2); gm.setMatrixAt(2 * n, mtx); mtx.makeTranslation(x, y, -0.2); gm.setMatrixAt(2 * n + 1, mtx); });
  disc.add(gm);
  const tourists = kit.crowd(scene, 14, [J.x - 9, J.z - 7, J.x + 9, J.z + 7], 0, 17).filter(p => p.position.distanceTo(J) > 3.5);
  const lbl2000 = kit.label(scene, '2000 YEARS', [J.x, 6.5, J.z], 0.9); lbl2000.visible = false;
  const lblBi = kit.label(scene, 'JADE "BI" DISC', [J.x, 6.5, J.z], 0.8, { color: '#bff5d6' }); lblBi.visible = false;

  // ---------------- the ring (+ its reflection) ----------------
  const ring = makeRing(kit, scene, { people: true });
  const mir = makeRing(kit, scene, { mirror: true });
  mir.g.traverse(o => o.isMesh && (o.castShadow = false));
  const mirPod = kit.box(scene, [58, 6, 46], 0xd6d0c4, [0, 0, 0]); mirPod.scale.y = -1; mirPod.position.y = -1.6; mirPod.castShadow = false;
  const RS = [ring, mir];
  // dimension + labels (S6)
  const dim138 = kit.rod(scene, [88, 0, 18], [88, 138, 18], 0.6, 0xffffff); dim138.visible = false;
  const lbl138 = kit.label(scene, '138 m', [106, 72, 18], 13); lbl138.visible = false;
  const lbl33 = kit.label(scene, '33 FLOORS', [-100, 110, 18], 13); lbl33.visible = false;
  // the lucky 8 traced in beads (S8)
  const beadMat = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.9 });
  const beadGeo = new THREE.SphereGeometry(1.5, 8, 6), beads = [];
  for (const [ccy, s] of [[cy, 1], [-1.6 - cy, -1]]) for (let n = 0; n < 90; n++) {
    const a = -Math.PI / 2 + s * (n / 90) * Math.PI * 2, m = new THREE.Mesh(beadGeo, beadMat);
    m.position.set(Math.cos(a) * (R + 5) * s, ccy + Math.sin(a) * (R + 5) * s, 20); scene.add(m); m.visible = false; beads.push(m);
  }
  const lbl8 = kit.label(scene, '8', [100, 2, 20], 58, { color: '#ffd84a', depthTest: false }); lbl8.visible = false;
  const lblLucky = kit.label(scene, 'LUCKY', [100, -38, 20], 14, { color: '#ffd84a', depthTest: false }); lblLucky.visible = false;

  // desks on a curved floor (S9)
  const FY = 24 * FH;
  const deskG = new THREE.Group(); scene.add(deskG); deskG.visible = false;
  kit.box(deskG, [wallX(FY) - 24, 0.5, 14], 0x9aa1a8, [(wallX(FY) + 24) / 2 - 0.3, FY - 0.5, -7.3]);
  const desks = [], staff = [];
  for (let n = 0; n < 5; n++) { const d = new THREE.Group(); deskG.add(d); kit.box(d, [1.8, 0.8, 0.9], 0xf4f2ec, [0, 0, 0]); kit.box(d, [0.7, 0.45, 0.08], 0x2d3a46, [0, 0.8, -0.2]); d.userData.x0 = 36 + n * 4.2; d.userData.z = -3 - (n % 2) * 5; desks.push(d); }
  for (let n = 0; n < 3; n++) { const p = kit.person(deskG, [0, FY, 0]); p.userData.x0 = 42 + n * 4; p.userData.z = -2.5 - n * 2.4; staff.push(p); }
  const ouch = kit.bubble(scene, "Doesn't fit!", [0, 0, 0], 1.3); ouch.visible = false;

  // cantilever (S12) + copper (S13)
  const dim25 = kit.rod(scene, [-r, 91.6, 17], [0, 91.6, 17], 0.35, 0xffffff); dim25.visible = false;
  const lbl25 = kit.label(scene, '25 m', [-12.5, 86.5, 18], 5.5, { depthTest: false }); lbl25.visible = false;
  const warns = [[-34, 112, 18], [8, 116, 18], [34, 108, 18]].map(p => { const w = kit.label(scene, '!', p, 7, { color: '#ff4a2e', stroke: '#ffffff' }); w.visible = false; return w; });
  const lblCopper = kit.label(scene, 'COPPER WALLS', [0, 150, 18], 12); lblCopper.visible = false;
  // question marks in the hole (S14)
  const qs = [[-13, 82, 45], [12, 57, 28], [-9, 58, 70]].map(p => { const q = kit.label(scene, '?', p, 6, { color: '#ffd84a' }); q.visible = false; return q; });

  // wind tunnel in Milan (S15)
  const WT = new THREE.Vector3(-110, 0, -95);
  const tun = new THREE.Group(); tun.position.copy(WT); scene.add(tun);
  kit.box(tun, [46, 0.4, 13], 0x8d9399, [0, 0, 0]);
  kit.box(tun, [46, 11, 0.5], 0xb8bec4, [0, 0, -6.5]);
  kit.box(tun, [46, 0.5, 13], 0x9aa1a8, [0, 11, 0]);
  for (const x of [-22.5, 22.5]) kit.box(tun, [0.6, 11, 0.6], 0x7d848b, [x, 0, 6.3]);
  kit.box(tun, [1.2, 11, 13], 0x5c6268, [-23.5, 0, 0]);
  const fan = new THREE.Group(); fan.position.set(-22.5, 5.5, 0); tun.add(fan);
  for (let b = 0; b < 4; b++) { const piv = new THREE.Group(); piv.rotation.x = b * Math.PI / 2; fan.add(piv); kit.box(piv, [0.3, 4.6, 1.2], 0xe8e8e8, [0, 0, 0]); }
  kit.box(tun, [2.4, 1.6, 2.4], 0x3a3f47, [0, 0.4, 0]);
  const model = new THREE.Group(); model.position.set(0, 2.0, 0); model.scale.setScalar(0.055); tun.add(model);
  const mr = makeRing(kit, model); mr.naive.visible = false; mr.lines.visible = false;
  const rW = rng(19), streaks = [];
  for (let n = 0; n < 46; n++) { const m = kit.box(tun, [3.2, 0.08, 0.08], 0xffffff, [0, 0, 0]); m.castShadow = false; streaks.push({ m, y: 1 + rW() * 9, z: -5 + rW() * 10, x0: rW() * 44, v: 16 + rW() * 8 }); }
  const engineers = [kit.person(tun, [8, 0.4, 3.5]), kit.person(tun, [-7, 0.4, 4])];
  const lblTun = kit.label(scene, 'WIND TUNNEL · MILAN', [WT.x, 14.5, WT.z + 3], 2.6); lblTun.visible = false;

  // labels for S17 + S19 + title
  const lbl85 = kit.label(scene, '85,000 m²', [40, 122, 20], 11, { depthTest: false }); lbl85.visible = false;
  const lblMarket = kit.label(scene, 'PLASTICS EXCHANGE', [40, 110, 20], 6, { depthTest: false }); lblMarket.visible = false;
  const lbl2013 = kit.label(scene, '2013', [0, 180, 0], 26, { depthTest: false }); lbl2013.visible = false;
  const lblTop = kit.label(scene, 'TOP 10', [0, 157, 0], 17, { color: '#ffd84a', depthTest: false }); lblTop.visible = false;
  const title = kit.label(scene, 'GUANGZHOU CIRCLE', [0, 20, 60], 26, { depthTest: false }); title.visible = false;
  const sub = kit.label(scene, 'Guangzhou · 2013', [0, -6, 60], 12, { depthTest: false }); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 2.0); gus.visible = false;
  const stars = []; for (let n = 0; n < 3; n++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 })); scene.add(s); stars.push(s); s.visible = false; }
  const ow = kit.bubble(scene, 'Ow!', [0, 0, 0], 2.4); ow.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); next.visible = false;
  // Gus flight: in through the hole, loop behind, back into the hole's glass
  const hitPiece = ring.boxes.filter(b => b.side === 1 && b.row === -1).sort((a, b) => Math.abs(a.ym - cy + 6) - Math.abs(b.ym - cy + 6))[0];
  const H = new THREE.Vector3(hitPiece.x0 - 1.0, hitPiece.ym + 0.2, -5);
  const landX = H.x - 4;
  const landY = Math.max(...ring.boxes.filter(b => b.ym < cy && landX >= b.x0 && landX <= b.x1).map(b => b.home.y + FH - 0.1));
  const L = new THREE.Vector3(landX, landY, -5);
  const tThru = at(/^hole/, T0(18)) ?? T0(18) + 1.4, tHit = at(/^smacks/, T0(18)) ?? T0(18) + 2.8;
  const gA = new THREE.Vector3(-8, 76, 85), gB = new THREE.Vector3(0, 69, -4), gC = new THREE.Vector3(-6, 74, -42);
  const bez = (a, b, c, k) => a.clone().multiplyScalar((1 - k) * (1 - k)).add(b.clone().multiplyScalar(2 * k * (1 - k))).add(c.clone().multiplyScalar(k * k));
  const gusAt = t => {
    if (t < tThru) return { p: gA.clone().lerp(gB, prog(t, T0(18), tThru - T0(18), ease.linear)), d: gB.clone().sub(gA) };
    if (t < tHit) { const k = prog(t, tThru, tHit - tThru, ease.linear), p = bez(gB, gC.clone().add(new THREE.Vector3(10, 0, -10)), H, k), p2 = bez(gB, gC.clone().add(new THREE.Vector3(10, 0, -10)), H, Math.min(1, k + 0.02)); return { p, d: p2.sub(p) }; }
    const k = prog(t, tHit, 0.7, ease.in); const p = H.clone().lerp(L, k); p.x = lerp(H.x, L.x, ease.out(k)); return { p, d: new THREE.Vector3(1, 0, 0.3) };
  };
  const top = new THREE.Vector3(0, 33 * FH - 0.1, 0);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const t2000 = at(/^2$/, T0(5)) ?? T0(5) + 1.8, t33 = at(/^33/) ?? T0(6) + 2.3, t138 = at(/^138/) ?? T0(6) + 3.4;
  const t8 = at(/eight/i, T0(8)) ?? T0(8) + 2.1, t25 = at(/^25/) ?? T0(12) + 3, t85 = at(/^85/) ?? T0(17) + 0.6;
  const t2013 = at(/^2013/) ?? T0(19) + 1.9, t10 = at(/^10$/, T0(19)) ?? T0(19) + 5;
  const cantOn = b => b.side === 0 && b.ym > cy + r && b.ym < 112;
  const copperLand = T0(13) + 1.5;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // ambient
    boats.forEach(b => { const x = -350 + (((b.x0 + b.v * t) % 700) + 700) % 700; b.g.position.set(x, Math.sin(t * 2 + b.x0) * 0.15, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    const hero = (g, z, x0, v, w0) => { if (t >= w0 && t < w0 + 9) { g.visible = true; g.position.set(x0 + v * (t - w0), 0, z); g.rotation.y = v > 0 ? 0 : Math.PI; } else g.visible = false; };
    if (t < T0(19)) { hero(heroA, 300, -95, 13, T0(7)); hero(heroB, 312, 75, -14, T0(7) + 0.8); }
    else { hero(heroA, 292, -150, 13, T0(20)); hero(heroB, 305, 10, -14, T0(20)); }
    heroC.visible = t < 3.2; heroC.position.set(28 - 17 * t, Math.sin(t * 3) * 0.2, 41.5); heroC.rotation.y = Math.PI;
    walkers.forEach(w => { const x = -230 + (((w.x0 + w.v * t) % 460) + 460) % 460; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); w.p.visible = Math.abs(x - CL.x) > 1.5; });

    // S0 client bubbles
    client.rotation.y = Math.sin(t * 3) * 0.3;
    showPop(b1, t, 0.9, 3.2); showPop(b2, t, 3.3, T0(1) + 0.2);

    // S1 naive tower drops in floor by floor
    towerFloors.forEach((g, f) => { const ta = T0(1) + 0.1 + f * 0.075; g.visible = t >= ta && t < T0(4); g.position.y = 6 + f * FH + 12 * (1 - prog(t, ta, 0.3, ease.in)); });
    boring.forEach((g, n) => { const ta = T0(3) + 0.1 + n * 0.16; g.visible = t >= ta && t < T0(4); g.scale.y = Math.max(0.01, prog(t, ta, 0.55, ease.back)); });
    showPop(yawn, t, T0(3) + 1.3, T0(4));

    // S4-S5 jade disc
    jade.visible = t >= T0(4) && t < T0(6);
    tourists.forEach((p, n) => { p.visible = jade.visible; p.rotation.y = t * 0.6 + n; p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.06; });
    const dk = prog(t, T0(4) + 0.05, 0.6, ease.back);
    disc.scale.setScalar(Math.max(0.01, dk)); disc.rotation.y = (1 - dk) * 5 + t * 0.7; disc.position.y = 3.45 + Math.sin(t * 2) * 0.08;
    showPop(lbl2000, t, t2000, T0(5) + 3.3); showPop(lblBi, t, T0(5) + 3.3, T0(6));

    // ---- ring state, shared by the building and its reflection ----
    const ringOn = t >= T0(6);
    const h = lerp(-2, 140, prog(t, T0(6) + 0.2, D(6) * 0.85, ease.linear));
    let op = 1;
    const cutS9 = t >= T0(9) && t < T0(10);
    if (t >= T0(11)) op = 1 - prog(t, T0(11) + 0.2, D(11) * 0.8);
    const naiveOn = ringOn && t < T0(12);
    const poses = ring.boxes.map(b => {
      const ta = T0(11) + 0.15 + (b.f / 32) * D(11) * 0.6 + (b.row < 0 ? 0.25 : 0);
      if (t < ta) return null;
      const k = prog(t, ta, 0.7, ease.out), sg = b.side || (b.f % 2 ? 1 : -1);
      let dx = sg * 110 * (1 - k), dy = 22 * (1 - k), red = false;
      if (cantOn(b) && t >= T0(12) + 0.3 && t < copperLand + 0.3) {
        red = t < copperLand; const amp = prog(t, T0(12) + 0.3, 0.6) * (1 - prog(t, copperLand - 0.2, 0.5));
        dy -= amp * (0.6 + 0.6 * Math.abs(Math.sin(t * 6 + b.f)));
      }
      const hide = t >= T0(17) && t < T0(18) && b.row === 1 && b.f >= 4 && b.f <= 29 && b.x1 > 8;
      return { dx, dy, red, hide };
    });
    const cK = [prog(t, T0(13) + 0.3, 1.2, ease.out), prog(t, T0(13) + 0.5, 1.0, ease.out)];
    const doll = t >= T0(17) && t < T0(18);
    RS.forEach((Rg, ri) => {
      Rg.g.visible = ringOn;
      Rg.naive.visible = Rg.lines.visible = naiveOn;
      if (ri === 0 && cutS9) { Rg.clip.normal.set(0, 0, -1); Rg.clip.constant = -0.3; Rg.naiveMat.side = THREE.DoubleSide; }
      else { Rg.clip.normal.set(0, ri === 0 ? -1 : 1, 0); Rg.clip.constant = ri === 0 ? h : 1.6 + h; Rg.naiveMat.side = THREE.FrontSide; }
      for (const m of [Rg.naiveMat, Rg.lineMat]) { m.opacity = op; m.transparent = op < 0.999; m.depthWrite = op > 0.5; }
      Rg.boxes.forEach((b, k) => {
        const ps = poses[k];
        b.g.visible = !!ps && !ps.hide;
        if (!ps) return;
        b.g.position.set(b.home.x + ps.dx, b.home.y + ps.dy, b.home.z);
        b.glass.material = ps.red ? Rg.redMat : Rg.glassMat;
      });
      Rg.copper.forEach((c, n) => { c.visible = t >= T0(13) && !(doll && n === 0); c.position.x = (n ? 1 : -1) * 170 * (1 - cK[n]); });
      Rg.plates.visible = doll;
      Rg.stripMat.emissiveIntensity = 0.7 * prog(t, T0(20), 1.2);
    });
    ring.traders.forEach(tr => { tr.p.position.x = tr.x + Math.sin(t * 1.3 + tr.ph) * 1.2; tr.p.position.y = tr.p.position.y; });
    mirPod.visible = true;

    // S6 labels
    kit.growRod(dim138, ringOn && t < T0(7) ? prog(t, T0(6) + 0.3, D(6) * 0.8) : 0);
    showPop(lbl33, t, t33, T0(7)); showPop(lbl138, t, t138, T0(7));

    // S8 the lucky 8
    const bk = prog(t, T0(8) + 0.3, t8 - T0(8) + 0.2, ease.linear);
    beads.forEach((m, n) => { const on8 = t >= T0(8) && t < T0(9) || t >= T0(20) + 0.9; m.visible = on8 && (t >= T0(20) || n / beads.length <= bk); const s = 0.8 + 0.4 * Math.sin(t * 8 - n * 0.3); m.scale.setScalar(s); });
    showPop(lbl8, t, t8, T0(9)); showPop(lblLucky, t, t8 + 0.7, T0(9));

    // S9 desks jam against the leaning wall
    deskG.visible = t >= T0(9) && t < T0(10);
    const sk = prog(t, T0(9) + 0.3, 2.2, ease.inOut);
    desks.forEach((d, n) => { const xmax = wallX(FY + 0.8) - 0.95 - (4 - n) * 1.9; const want = d.userData.x0 + 9 * sk; const x = Math.min(want, xmax); d.position.set(x, FY, d.userData.z); d.rotation.z = want > xmax ? Math.min(0.35, (want - xmax) * 0.25) : 0; });
    staff.forEach((p, n) => { const xmax = wallX(FY + 1.75) - 0.4; const want = p.userData.x0 + 10 * sk; const x = Math.min(want, xmax); p.position.set(x, FY + Math.abs(Math.sin(t * 9 + n)) * 0.08, p.userData.z); p.rotation.z = want > xmax ? 0.25 : 0; });
    ouch.position.set(wallX(FY + 2) - 5, FY + 2.3, -3); showPop(ouch, t, T0(9) + 1.4, T0(10));

    // S12 cantilever, S13 copper
    kit.growRod(dim25, t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.6, 1.2) : 0);
    showPop(lbl25, t, t25, T0(13));
    warns.forEach((w, n) => showPop(w, t, T0(12) + 0.6 + n * 0.35, copperLand));
    showPop(lblCopper, t, copperLand, T0(14));

    // S14 question marks
    qs.forEach((q, n) => showPop(q, t, T0(14) + 0.15 + n * 0.35, T0(15)));

    // S15 wind tunnel
    tun.visible = t >= T0(14) && t < T0(16);
    fan.rotation.x = t * 14;
    model.rotation.y = 0.9 + Math.sin(t * 0.8) * 0.35;
    streaks.forEach(s => { const x = -21 + (((s.x0 + s.v * t) % 43) + 43) % 43; s.m.position.set(x, s.y + Math.sin(t * 4 + s.x0) * 0.15, s.z); });
    engineers.forEach((p, n) => (p.rotation.y = Math.sin(t * 2 + n) * 0.6));
    showPop(lblTun, t, T0(15) + 0.4, T0(16));

    // S17 market labels
    showPop(lbl85, t, t85, T0(18)); showPop(lblMarket, t, t85 + 1.2, T0(18));

    // S18 Gus; S21 Gus on top
    let gOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gOn = true; const { p, d } = gusAt(t);
      gus.position.copy(p); gus.rotation.set(0, Math.atan2(-d.z, d.x), t < tHit ? 0 : prog(t, tHit, 0.3) * 1.2);
      gus.userData.flap(t, t < tHit + 0.1);
    } else if (t >= T0(21) - 0.2) {
      gOn = true; const k = prog(t, T0(21) - 0.2, 1.2, ease.out);
      gus.position.set(top.x + lerp(-30, 0, k), top.y + lerp(22, 0, k), top.z + lerp(30, 0, k)); gus.rotation.set(0, 0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    const dizzy = t >= tHit + 0.3 && t < T0(19);
    stars.forEach((s, n) => { s.visible = dizzy; const a = t * 6 + n * 2.09; s.position.set(gus.position.x + Math.cos(a) * 1.4, gus.position.y + 3.4, gus.position.z + Math.sin(a) * 1.4); s.rotation.y = t * 4; });
    ow.position.set(gus.position.x - 1, gus.position.y + 3.8, gus.position.z + 1); showPop(ow, t, tHit + 0.35, T0(19));
    next.position.set(top.x + 1, top.y + 3.8, top.z + 1); showPop(next, t, T0(21) + 1.0, 1e9);

    // S19 numbers, S20 title
    showPop(lbl2013, t, t2013, T0(20)); showPop(lblTop, t, t10, T0(20));
    showPop(title, t, T0(20) + 0.6, T0(21)); showPop(sub, t, T0(20) + 1.1, T0(21));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const wt = WT;
  dir.add({ t0: 0, from: { pos: [-22, 3.2, 50], look: [12, 1.8, 29] }, to: { pos: [34, 4.5, 44], look: [22, 2.6, 29] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(1), from: { pos: [75, 18, 115], look: [0, 40, 0] }, to: { pos: [105, 75, 150], look: [0, 95, 0] }, drift: 0.2 })
    .add({ t0: T0(2), from: { pos: [48, 140, 62], look: [0, 128, 0] }, to: { pos: [-70, 95, 330], look: [0, 75, -40] }, push: 0.05 })
    .add({ t0: T0(4), orbit: { center: [J.x, 3.45, J.z], radius: 14, radius2: 6.8, height: 3.2, height2: 0.6, a0: 1.8, a1: -1.5, lookY: 0.4 }, push: 0, drift: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 205, radius2: 175, height: 15, height2: 80, a0: -1.0, a1: 0.3, lookY: 68 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [85, 75, 140], look: [0, 60, 0] }, to: { pos: [-22, 2.4, 330], look: [0, -2, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(9), from: { pos: [70, 108.5, 32], look: [52, 101.5, -6] }, to: { pos: [60, 104.2, 15], look: [55, 101.5, -6] }, push: 0.03, drift: 0.4 })
    .add({ t0: T0(10), from: { pos: [120, 28, 62], look: [40, 60, 0] }, to: { pos: [175, 95, 235], look: [0, 70, 0] }, drift: 0.5 })
    .follow(T0(12), (t, u) => {
      const k = prog(t, T0(13), D(13) + 0.2, ease.inOut), a = prog(t, T0(12), D(12), ease.linear);
      const p0 = [lerp(-62, -46, a), lerp(106, 101, a), lerp(88, 70, a)], l0 = [-6, 99, 0];
      const p1 = [lerp(-46, 75, k), lerp(101, 72, k), lerp(70, 165, k)], l1 = [0, 70, 0];
      return { pos: t < T0(13) ? p0 : p1, look: t < T0(13) ? l0 : l0.map((v, i) => lerp(v, l1[i], k)) };
    })
    .follow(T0(14), (t, u) => { const z = lerp(135, -75, ease.cruise(u)), x = lerp(-5, 4, u), y = 69 + 3 * Math.sin(u * 3); return { pos: [x, y, z], look: [x + 6 * (u - 0.5), y - 2, z - 60] }; })
    .add({ t0: T0(15), from: { pos: [wt.x + 17, 6.5, wt.z + 22], look: [wt.x, 3.2, wt.z] }, to: { pos: [wt.x - 9, 4.2, wt.z + 13], look: [wt.x - 1, 3.0, wt.z] }, push: 0, drift: 0.2 })
    .follow(T0(16), (t, u) => { const th = lerp(-0.75, 0.15, ease.cruise(u)), rr = R + 16; const lt = th + 0.25; return { pos: [Math.cos(th) * rr, cy + Math.sin(th) * rr, 26], look: [Math.cos(lt) * (R - 4), cy + Math.sin(lt) * (R - 4), 4] }; })
    .add({ t0: T0(17), from: { pos: [62, 38, 52], look: [32, 46, 4] }, to: { pos: [44, 96, 50], look: [24, 92, 4] }, push: 0.05, drift: 0.2 })
    .follow(T0(18), (t, u) => {
      const { p } = gusAt(t);
      if (t < tThru) return { pos: [p.x + 5, p.y + 3.5, p.z + 15], look: [p.x, p.y, p.z] };
      if (t < tHit + 0.1) { const k = prog(t, tThru, 0.6), off = new THREE.Vector3(5, 3.5, 15).lerp(new THREE.Vector3(-9, 3, -11), k); return { pos: [p.x + off.x, p.y + off.y, p.z + off.z], look: [p.x, p.y, p.z] }; }
      const k = prog(t, tHit + 0.1, 1.2), h0 = H.clone().add(new THREE.Vector3(-9, 3, -11)), h1 = new THREE.Vector3(L.x - 11, L.y + 5, 6);
      const c = h0.lerp(h1, k); c.x -= (t - tHit) * 0.6; return { pos: [c.x, c.y, c.z], look: [p.x, p.y + 0.8, p.z] };
    })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 215, radius2: 185, height: 20, height2: 110, a0: 1.35, a1: -0.95, lookY: 100 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [-95, 5, 305], look: [0, 0, 0] }, to: { pos: [-15, 3, 290], look: [0, -2, 0] }, ease: ease.inOut, push: 0.03, drift: 0.15 })
    .add({ t0: T0(21), orbit: { center: [top.x, top.y, top.z], radius: 17, radius2: 9, height: 6, height2: 2.5, a0: 0.0, a1: 2.5, lookY: 1.4 }, ease: ease.linear, push: 0, drift: 0 });

  // visibility checks (finished ring)
  ring.boxes.forEach(b => { b.g.visible = true; b.g.position.copy(b.home); }); ring.naive.visible = ring.lines.visible = false; ring.copper.forEach(c => { c.visible = true; c.position.x = 0; });
  scene.updateMatrixWorld(true);
  const occ = []; ring.g.traverse(o => o.isMesh && o.visible !== false && occ.push(o));
  let blocked = 0;
  for (let t = T0(18); t < T0(19); t += 0.25) { dir.apply(t); const { p } = gusAt(t); if (!kit.isClear(occ, camera.position.toArray(), [p.x, p.y + 0.8, p.z], 1)) blocked++; }
  dir.apply(T0(21) + 1); if (!kit.isClear(occ, camera.position.toArray(), [top.x, top.y + 1, top.z], 1)) blocked++;
  console.error(`circle: ${ring.boxes.length} boxes, gus cam blocked samples = ${blocked}`);
  ring.copper.forEach(c => (c.visible = false)); ring.boxes.forEach(b => (b.g.visible = false));

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(10), T0(16), t2000, t33, t138, t8, t25, t85, tHit, t2013, t10, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let f = 0; f < 33; f += 4) sfx.push({ t: T0(1) + 0.4 + f * 0.075, type: 'thud' });
  [1.3, 3.5, T0(3) + 1.3, T0(4) + 0.1, t2000, t33, t138, T0(9) + 1.4, t25, T0(14) + 0.15, T0(15) + 0.4, t85, tHit + 0.35, t2013, t10, T0(20) + 0.6, T0(21) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: t8, type: 'ding' }, { t: copperLand - 0.2, type: 'thud' }, { t: copperLand, type: 'thud' }, { t: tHit, type: 'thud' }, { t: T0(20) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

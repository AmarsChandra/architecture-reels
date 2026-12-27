// The Forth Bridge (1890) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The bridge runs along X (Queensferry at -x, Fife at +x); the Firth of Forth flows along Z.
import { RED, RUST, GRANITE, TOWERS, ARM, RAIL, TOP, ZTIP, TIPTOP, LY, SHORE, APPROACH, buildBridge, tallShip, steamTrain, seatedMan, bandGuard, hud, chopRect } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, i, def) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : (def ?? T0(i) + 0.3); };

  // a big estuary needs a long view
  scene.fog.near = 700; scene.fog.far = 3400;
  camera.far = 6000; camera.updateProjectionMatrix();
  const shadowSpan = r => { const c = sun.shadow.camera; if (c.right === r) return; Object.assign(c, { left: -r, right: r, top: r, bottom: -r }); c.updateProjectionMatrix(); };

  // ---------------- world: estuary, shores, island, towns ----------------
  kit.water(scene, [8000, 8000], [0, -0.6, 0]);
  const chopG = new THREE.Group(); scene.add(chopG);
  const chop = chopRect(chopG, 0x6aaacb, 420, 420, 70, 70);
  const landMat = kit.mat(0x8fbf6a);
  for (const s of [-1, 1]) {
    kit.box(scene, [2400, LY + 2, 3000], 0, [s * (SHORE + 1200), -2, 0], { material: landMat });
    kit.box(scene, [30, LY + 2, 3000], 0xcdbb98, [s * (SHORE + 6), -2.5, 0]);       // shingle edge
    const r = rng(s > 0 ? 3 : 4);
    for (let k = 0; k < 26; k++) {
      const h = new THREE.Mesh(new THREE.IcosahedronGeometry(60 + r() * 90, 0), kit.mat(r() > 0.5 ? 0x86b862 : 0x7aa858));
      h.scale.y = 0.35 + r() * 0.3; h.position.set(s * (SHORE + 380 + r() * 900), LY - 10, -1400 + r() * 2800); h.receiveShadow = true; scene.add(h);
    }
    for (let k = 0; k < 70; k++) kit.tree(scene, [s * (SHORE + 60 + r() * 260), LY, -500 + r() * 1000], 2 + r() * 1.5);
  }
  const town = kit.city(scene, [-1380, -460, -930, -90], { seed: 18, minH: 6, maxH: 22, cell: 26, fill: 0.75 }); town.position.y = LY;
  const town2 = kit.city(scene, [960, 120, 1300, 420], { seed: 21, minH: 6, maxH: 18, cell: 26, fill: 0.7 }); town2.position.y = LY;
  // Inchgarvie island
  const isl = new THREE.Group(); scene.add(isl);
  kit.box(isl, [190, 5, 70], 0x8b8577, [0, -2, 0]);
  const rI = rng(9);
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + rI() * 10, 0), kit.mat(rI() > 0.5 ? 0x7d776c : 0x928b7e)); m.scale.y = 0.4; m.position.set(-90 + rI() * 180, 1, (rI() > 0.5 ? 1 : -1) * (30 + rI() * 10)); m.castShadow = m.receiveShadow = true; isl.add(m); }
  kit.box(isl, [24, 6, 12], 0xd8d0c2, [-70, 3, -20]);                 // old fort huts
  kit.box(isl, [14, 5, 10], 0xcfc6b6, [70, 3, 22]);

  // ---------------- paint buckets along the bridge (for the painting beats) ----------------
  const NB = 48, bx0 = -1200, bw = 2400 / NB;
  const paint = [...Array(NB)].map(() => kit.mat(RED, { unique: true, roughness: 0.75, metalness: 0.1 }));
  const bucketX = b => bx0 + (b + 0.5) * bw;
  const matAt = x => paint[clamp(Math.floor((x - bx0) / bw), 0, NB - 1)];
  const bridge = new THREE.Group(); scene.add(bridge);
  const BR = buildBridge(kit, bridge, matAt);
  const bridgeMeshes = []; bridge.traverse(o => o.isMesh && bridgeMeshes.push(o));

  // rivets: little bright studs along every member, grouped into zones along x so they can light up in a wave
  const NZ = 12, rivZones = [...Array(NZ)].map(() => []);
  const vA = new THREE.Vector3(), vD = new THREE.Vector3(), vN = new THREE.Vector3();
  BR.members.forEach(m => {
    if (!m.userData.len) return;
    vA.copy(m.position); vD.set(0, 1, 0).applyQuaternion(m.quaternion);
    vN.crossVectors(vD, new THREE.Vector3(0, 0, 1)); if (vN.lengthSq() < 0.01) vN.set(1, 0, 0); vN.normalize();
    const L = m.userData.len, r = m.userData.r || 0.5;
    for (let d = 3; d < L - 1; d += 7) for (const sg of [-1, 1]) {
      const p = vA.clone().addScaledVector(vD, d).addScaledVector(vN, sg * (r + 0.12));
      rivZones[clamp(Math.floor((p.x + 900) / 1800 * NZ), 0, NZ - 1)].push(p);
    }
  });
  const rivMat = kit.mat(0xffd36a, { unique: true, emissive: 0xffb02a, emissiveIntensity: 1.5 });
  const rivGeo = new THREE.SphereGeometry(0.42, 6, 4), dummy = new THREE.Object3D();
  const rivMeshes = rivZones.map(pts => {
    const im = new THREE.InstancedMesh(rivGeo, rivMat, Math.max(1, pts.length));
    pts.forEach((p, k) => { dummy.position.copy(p); dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix); });
    im.count = pts.length; im.visible = false; scene.add(im); return im;
  });
  const nRiv = rivZones.reduce((a, z) => a + z.length, 0);

  // ---------------- ships, train ----------------
  const ship0 = tallShip(kit, scene, 0x2f3440);              // hook
  const ship1 = tallShip(kit, scene, 0x3d2b22);              // hits the naive viaduct
  const ship2 = tallShip(kit, scene, 0x20364a);              // sails under the finished bridge
  const far = [tallShip(kit, scene, 0x404040), tallShip(kit, scene, 0x553322)];
  const sailShip = (g, x, z, yaw, t, ph = 0) => { g.position.set(x, Math.sin(t * 1.3 + ph) * 0.25, z); g.rotation.set(Math.sin(t * 1.1 + ph) * 0.03, yaw, Math.sin(t * 0.9 + ph) * 0.025); };
  const train = steamTrain(kit, scene, 5);
  const train0 = steamTrain(kit, scene, 4);                  // on the shore in the hook

  // ---------------- naive viaduct (S1-S4) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const pierGeo = new THREE.BoxGeometry(5, 1, 8); pierGeo.translate(0, 0.5, 0);
  const naivePiers = [];
  for (let x = -880; x <= 880; x += 70) {
    const p = new THREE.Mesh(pierGeo, kit.mat(GRANITE)); p.castShadow = p.receiveShadow = true; p.position.set(x, -0.6, 0); naive.add(p);
    const deck = kit.box(naive, [70.5, 2.6, 7], 0x6c6f75, [x + 35, 0, 0], { center: true });
    if (x === 880) deck.visible = false;
    naivePiers.push({ p, deck, x });
  }
  const dim46 = kit.rod(scene, [-310, 0, 6], [-310, RAIL, 6], 0.45, 0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 });
  const dim521 = kit.rod(scene, [-561, TOP + 18, 0], [-40, TOP + 18, 0], 1.2, 0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 });
  dim521.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));
  const dimEnds = [-561, -40].map(x => kit.rod(scene, [x, TOP + 10, 0], [x, TOP + 26, 0], 1.0, 0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 }));

  // wind streaks
  const windMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.55, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const rW = rng(31), wind = [];
  for (let k = 0; k < 70; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 10 + rW() * 16), windMat); m.visible = false; scene.add(m); wind.push({ m, x: rW(), y: rW(), z: rW(), v: 0.7 + rW() * 0.6 }); }
  const windAt = (t, c, sx, sy, sz, on_) => wind.forEach(w => { w.m.visible = on_; if (!on_) return; const u = ((w.z + t * w.v * 0.9) % 1); w.m.position.set(c[0] + (w.x - 0.5) * sx, c[1] + (w.y - 0.5) * sy, c[2] - sz / 2 + u * sz); });

  // ---------------- the living model (S5-S8) on the Queensferry shore ----------------
  const YX = -1010, YZ = 260, Y0 = LY;
  const yard = new THREE.Group(); yard.position.set(YX, Y0, YZ); scene.add(yard);
  kit.box(yard, [16, 0.1, 9], 0xcdbb98, [0, 0, 0]);
  const armMat = kit.mat(0x1c1c22, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const poleMat = kit.mat(0x9a7a52, { unique: true, emissive: 0x2a7bff, emissiveIntensity: 0 });
  const menL = seatedMan(kit, yard, -2.6, 0, armMat, poleMat), menR = seatedMan(kit, yard, 2.6, 0, armMat, poleMat);
  const sitters = [menL, menR];
  // middle sitter on a plank slung from the inner hands
  const mid = new THREE.Group(); yard.add(mid);
  const plankMat = kit.mat(0xc8a26a, { unique: true, emissive: 0xffc23a, emissiveIntensity: 0 });
  kit.box(mid, [1.9, 0.1, 0.4], 0, [0, 0.7, 0.02], { material: plankMat });
  for (const s of [-1, 1]) kit.rod(mid, [s * 0.9, 1.13, 0.02], [s * 0.9, 0.75, 0.02], 0.025, 0x3a3226);
  kit.box(mid, [0.36, 0.6, 0.24], 0x2e2a36, [0, 0.76, -0.02]);
  kit.box(mid, [0.34, 0.14, 0.38], 0x2e2a36, [0, 0.76, 0.16]);
  kit.box(mid, [0.28, 0.42, 0.13], 0x2e2a36, [0, 0.36, 0.32]);
  const mh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), kit.mat(0xc99a72)); mh.position.set(0, 1.5, -0.02); mid.add(mh);
  const mhat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12), kit.mat(0x2a2a2a)); mhat.position.set(0, 1.63, -0.02); mid.add(mhat);
  // counterweight brick piles + ropes from the outer hands
  const bricks = [], ropes = [];
  for (const s of [-1, 1]) {
    const pile = new THREE.Group(); pile.position.set(s * 4.3, 0, 0.02); yard.add(pile);
    for (let l = 0; l < 4; l++) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const b = kit.box(pile, [0.22, 0.075, 0.11], 0xb5553a, [(i - 1) * 0.24 + (l % 2) * 0.05, l * 0.08, (j - 0.5) * 0.13]); bricks.push({ b, l, s, home: b.position.clone() });
    }
    ropes.push(kit.rod(yard, [s * 4.3, 1.13, 0.02], [s * 4.3, 0.32, 0.02], 0.025, 0x3a3226));
  }
  const onlookers = [...kit.crowd(yard, 4, [-9, -9, -6, -7], 0, 12), ...kit.crowd(yard, 4, [6, -9, 9, -7], 0, 13)];
  for (let k = 0; k < 6; k++) kit.tree(yard, [-10 + k * 4, 0, -13 - (k % 2) * 2], 1.1);

  // tube demo on Inchgarvie (S12-S13): an open 3.7 m tube with a person standing inside
  const tubeY = 3;
  const tubeMat = kit.mat(RED, { unique: true });
  tubeMat.side = THREE.DoubleSide;
  const tubeGeo = new THREE.CylinderGeometry(1.85, 1.85, 9, 24, 1, true); tubeGeo.rotateZ(Math.PI / 2);
  const tube = new THREE.Mesh(tubeGeo, tubeMat); tube.position.set(0, tubeY + 1.85, 44); tube.castShadow = tube.receiveShadow = true; scene.add(tube);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.12, 6, 28), kit.mat(0x7a2219)); ring.rotation.y = Math.PI / 2; ring.position.set(4.5, tubeY + 1.85, 44); scene.add(ring);
  kit.box(scene, [9, 0.15, 2.2], 0x6b5040, [0, tubeY + 0.32, 44]);
  const tubeMan = kit.person(scene, [1.8, tubeY + 0.4, 44]); tubeMan.rotation.y = Math.PI / 2;
  const tubeDim = kit.rod(scene, [4.7, tubeY, 45.9], [4.7, tubeY + 3.7, 45.9], 0.08, 0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.8 });
  const tubeGrp = [tube, ring, tubeMan, tubeDim]; tubeGrp.forEach(o => (o.visible = false));
  const legs = []; BR.towers.forEach(tw => tw.g.children.forEach(o => { if (o.userData.r === 1.85) { o.material = o.material.clone(); legs.push(o); } }));

  // painters' cradle (S17)
  const cradle = new THREE.Group(); scene.add(cradle);
  kit.box(cradle, [8, 1.2, 2], 0xe8e0d0, [0, 0, 0]);
  const painters = [kit.person(cradle, [-2, 1.2, 0]), kit.person(cradle, [2, 1.2, 0])];
  const cradleRopes = [-3.5, 3.5].map(x => kit.rod(cradle, [x, 1.2, 0], [x, 14, -2], 0.05, 0x333333));
  cradle.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const tip = BR.tips.find(t => t.ti === 0 && t.s === 1);            // Queensferry arm tip at x = -354
  const GT = new THREE.Vector3(tip.x + 1.2, TIPTOP + 0.45, 0);
  const huh = kit.bubble(scene, 'Hmm.', [0, 0, 0], 1.3); huh.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); nextB.visible = false;

  // ---------------- overlays (HUD) ----------------
  const huds = [];
  const H = (text, t0, t1, ny, frac = 0.085, opts) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; huds.push({ s, t0, t1, nx: 0, ny, frac }); return s; };
  H('46 m UP', at(/^46/, 3), T1(3) + 0.1, 0.74);
  H('WIND!', T0(4) + 0.5, T1(4), 0.74, 0.1, { color: '#ff5a3c', stroke: '#ffffff' });
  H('PULL', at(/pull/i, 8), at(/cantilever/i, 8) - 0.05, 0.74, 0.09, { color: '#ff6a4a' });
  H('PUSH', at(/push/i, 8), T1(8) + 0.1, -0.66, 0.09, { color: '#6fb0ff' });
  H('= CANTILEVER', at(/cantilever/i, 8) - 0.05, T1(8) + 0.1, 0.74, 0.085);
  H('centre seat: engineer Kaichi Watanabe', T0(7) + 0.6, T1(7), -0.8, 0.05);
  H('3 DOUBLE CANTILEVERS', at(/three/i, 9), T1(9) + 0.1, 0.74, 0.07);
  H('2 × 521 m SPANS', at(/^521/, 10), T1(10) + 0.1, 0.74, 0.08);
  H('3.7 m TUBES', at(/^3/, 13), T1(13) + 0.1, 0.74);
  H('WIDE BASE', at(/base/i, 13), T1(13) + 0.1, -0.66, 0.075);
  H('≈ 54,000 t STEEL', at(/^54/, 15), at(/1890/, 15) - 0.05, 0.74, 0.075);
  H('6.5 MILLION RIVETS', at(/^6/, 15), T1(15) + 0.1, -0.66, 0.072);
  H('OPENED 1890', at(/1890/, 15) - 0.05, T1(15) + 0.1, 0.74, 0.08);
  H('RUST', T0(17) + 0.4, at(/legend/i, 17), 0.74, 0.09, { color: '#e0915a' });
  H('↻ START AGAIN', at(/again/i, 17), T1(17) + 0.1, 0.74, 0.08);
  H('GLASS FLAKE EPOXY', at(/glass/i, 18), T1(18) + 0.1, 0.74, 0.07);
  H('25 YEARS', at(/^25/, 18), T1(18) + 0.1, -0.66, 0.085);
  H('THE FORTH BRIDGE', T0(19) + 0.5, 1e9, 0.74, 0.09);
  H('Queensferry · 1890', T0(19) + 1.0, T0(20) + 0.95, 0.47, 0.055);
  const worldLabels = [huh, nextB];

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z, r = 320) => { sun.target.position.set(x, 0, z); sun.position.set(x + 160, 260, z + 190); shadowSpan(r); };
  const cRed = new THREE.Color(RED), cRust = new THREE.Color(RUST), cWhite = new THREE.Color(0xffffff), tmpC = new THREE.Color();
  const towerRise = i => T0(9) + 0.3 + i * 0.9;
  const spanDrop = i => at(/girders/i, 10) + i * 0.7;
  const pierH = t => t < T0(3) ? 12 : lerp(12, RAIL - 3, prog(t, at(/^46/, 3) - 0.4, 1.2, ease.inOut));

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.2, 1.6));
    // chop patch follows the action
    const chopC = t < T0(1) ? [-160, 0] : t < T0(2) ? [-260, 40] : t < T0(5) ? [-285, -40] : t < T0(9) ? [YX, YZ] : t < T0(11) ? [-300, 120] : t < T0(12) ? [-354, 60] : t < T0(14) ? [40, 120] : [-200, 160];
    chopG.position.set(chopC[0], 0, chopC[1]); chop.userData.update(t, (t >= T0(4) && t < T0(5)) || (t >= T0(11) && t < T0(12)) ? 1.6 : t < T0(2) ? 1.3 : 0.8, 4);

    // sun / shadow focus per shot
    if (t < T0(1)) focusSun(-150, 0, 150);
    else if (t < T0(5)) focusSun(-285, 0, 220);
    else if (t < T0(9)) focusSun(YX, YZ, 18);
    else if (t >= T0(12) && t < T0(14)) focusSun(0, 30, 160);
    else if (t >= T0(16) && t < T0(17)) focusSun(-354, 0, 60);
    else if (t >= T0(20)) focusSun(0, 0, 80);
    else focusSun(-250, 0, 700);

    // ships
    sailShip(ship0, -150, -45 + 8.5 * t, -Math.PI / 2, t);
    ship0.visible = t < T0(1);
    far[0].visible = far[1].visible = t < T0(9) || t >= T0(17);
    sailShip(far[0], 380, -500 + ((t * 7) % 1000), -Math.PI / 2, t, 1);
    sailShip(far[1], -480, 400 - ((t * 6) % 900), Math.PI / 2, t, 2);
    // ship1: approaches the low viaduct (S1-S2), bumps it, then slips through after the lift (S3)
    ship1.visible = t >= T0(1) && t < T0(5);
    if (ship1.visible) {
      const tStop = T0(2) + 0.25;
      let z = lerp(-170, -17.5, prog(t, T0(1), tStop - T0(1), ease.out)), bump = 0;
      if (t > tStop && t < T0(3) + 1) bump = Math.sin((t - tStop) * 14) * Math.exp(-(t - tStop) * 2.5);
      const go = prog(t, at(/^46/, 3) + 0.6, T1(3) - at(/^46/, 3) - 0.4, ease.inOut);
      z += lerp(0, 120, go) - bump * 1.2;
      sailShip(ship1, -285, z, -Math.PI / 2 + Math.sin(go * Math.PI * 2) * 0.15, t, 3);
      ship1.rotation.z += bump * 0.08;
    }
    // ship2: sails under the finished bridge
    ship2.visible = (t >= T0(10) && t < T0(11)) || t >= T0(19);
    const s2t = t >= T0(19) ? t - T0(19) : t - T0(10);
    sailShip(ship2, -300, (t >= T0(19) ? -40 : -90) + 9 * s2t, -Math.PI / 2, t, 4);

    // hook train on the south shore approach (low, along the waterfront)
    train0.visible = t < T0(1);
    train0.position.set(-60 + 18 * t, LY, -SHORE);   // hidden offstage unless seen
    train0.visible = false;

    // naive viaduct: piers pop up (S1), lift to 46 m (S3), sway in the wind (S4)
    const naiveOn = t >= T0(1) && t < T0(5);
    naive.visible = naiveOn;
    if (naiveOn) {
      const h = pierH(t), sway = t >= T0(4) ? Math.sin((t - T0(4)) * 4.6) * 0.13 * prog(t, T0(4) + 0.2, 1.0) : 0;
      naivePiers.forEach((n, k) => {
        const k0 = T0(1) + 0.15 + Math.abs(n.x + 285) / 900 * 1.2, up = prog(t, k0, 0.5, ease.back);
        const sw = sway * (1 + 0.3 * Math.sin(k * 1.7));
        n.p.scale.set(t >= T0(3) ? 1 - 0.45 * prog(t, at(/^46/, 3) - 0.4, 1.2) : 1, Math.max(0.01, (h + 0.6) * up), 1);
        n.p.rotation.x = sw;
        n.deck.visible = up > 0.98 && n.x !== 880; n.deck.position.set(n.x + 35, h + 1.3, Math.sin(sw) * h);
        n.deck.rotation.x = sw * 0.3;
      });
    }
    const d46 = t >= T0(3) && t < T0(4) ? prog(t, at(/^46/, 3) - 0.2, 0.6, ease.out) : 0; kit.growRod(dim46, d46);

    // wind
    if (t >= T0(4) && t < T0(5)) windAt(t * 90, [-255, 45, 30], 70, 26, 110, true);
    else if (t >= T0(11) && t < T0(12)) windAt(t * 70, [-354, 52, 10], 60, 30, 120, true);
    else windAt(t, [0, 0, 0], 1, 1, 1, false);

    // the living model
    sitters.forEach((m, k) => {
      const k1 = prog(t, T0(6) + 0.2 + k * 0.35, 0.45, ease.back);
      m.body.visible = k1 > 0.01; m.body.scale.setScalar(Math.max(0.01, k1));
      const pk = prog(t, at(/poles/i, 6) - 0.1 + k * 0.15, 0.4, ease.out);
      m.poles.forEach(p => kit.growRod(p, pk));
      m.body.position.y = Math.sin(t * 2.2 + k) * 0.01;
      m.body.rotation.y = t < T0(8) ? Math.sin(t * 1.3 + k * 2) * 0.06 : 0;
    });
    const midK = prog(t, T0(7) + 0.2, 0.7, ease.out);
    mid.visible = t >= T0(7) + 0.2; mid.position.y = 2.5 * (1 - midK); mid.rotation.z = Math.sin(t * 5) * 0.08 * (1 - midK) + Math.sin(t * 2.4) * 0.01;
    const tBr = at(/bricks/i, 7);
    bricks.forEach((b, n) => { const d = tBr + (b.l * 6 + (n % 6)) * 0.035 + (b.s > 0 ? 0.12 : 0); b.b.visible = t >= d; b.b.position.y = b.home.y + 1.6 * (1 - prog(t, d, 0.25, ease.in)); });
    ropes.forEach(r => (r.visible = t >= tBr));
    armMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? prog(t, at(/pull/i, 8), 0.3) * (0.9 + 0.5 * Math.sin(t * 9)) : 0;
    poleMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? prog(t, at(/push/i, 8), 0.3) * (1.0 + 0.5 * Math.sin(t * 9 + 1)) : 0;
    plankMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? prog(t, at(/cantilever/i, 8), 0.3) * 0.8 : 0;
    onlookers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -10 + (((x0 + 10) + t * (0.8 + (n % 3) * 0.3) * (n % 2 ? 1 : -1)) % 20 + 20) % 20; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.07; });

    // the bridge: hidden until S9; towers rise from the water, then the suspended spans drop in
    bridge.visible = t >= T0(9);
    BR.towers.forEach((tw, i) => { const k = t < T0(10) ? prog(t, towerRise(i), 1.4, ease.out) : 1; tw.g.position.y = -125 * (1 - k); });
    BR.spans.forEach((g, i) => { const k = t < T0(11) ? prog(t, spanDrop(i), 0.9, ease.out) : 1; g.position.y = 70 * (1 - k); g.visible = k > 0.001; });
    BR.appr.visible = t >= T0(10);
    BR.rails.visible = t >= spanDrop(1) + 0.9;
    const dk = t >= T0(10) && t < T0(11) ? prog(t, at(/^521/, 10) - 0.2, 0.8, ease.out) : 0;
    dim521.scale.y = Math.max(1e-3, 521 * dk); dim521.visible = dk > 0.001; dimEnds.forEach(e => (e.visible = dk > 0.001));
    // arms shiver in the gale (S11)
    BR.arms.forEach((a, k) => { a.position.y = t >= T0(11) && t < T0(12) ? Math.sin(t * 38 + k) * 0.25 * prog(t, T0(11) + 0.3, 0.5) : 0; });
    BR.spans.forEach((g, k) => { if (t >= T0(11) && t < T0(12)) g.position.y = Math.sin(t * 38 + k * 2) * 0.25 * prog(t, T0(11) + 0.3, 0.5); });

    // tube demo + legs glow (S12-S13)
    tubeGrp.forEach(o => (o.visible = t >= T0(12) && t < T0(14)));
    kit.growRod(tubeDim, t >= T0(12) && t < T0(14) ? prog(t, at(/^3/, 13) - 0.1, 0.5, ease.out) : 0);
    tubeMan.position.x = 1.8 - Math.max(0, t - T0(12)) * 0.6; tubeMan.position.y = tubeY + 0.4 + Math.abs(Math.sin(t * 7)) * 0.05;

    // paint colours: fresh red -> rust (S17) with a painting front, -> glossy coat (S18+)
    const glow = t >= T0(13) && t < T0(14) ? prog(t, at(/leaning/i, 13), 0.4) * (0.5 + 0.4 * Math.sin(t * 8)) : 0;
    const rustAll = t >= T0(17) && t < T0(18) ? prog(t, T0(17) + 0.1, 1.0) : (t >= T0(18) ? 1 : 0);
    const front = lerp(-1250, 1250, prog(t, at(/legend/i, 17) - 0.2, T1(17) - at(/legend/i, 17) - 0.4, ease.linear));
    const paintOn = t >= at(/legend/i, 17) - 0.2 && t < T0(18);
    const gloss = t >= T0(18) ? lerp(-1300, 1300, prog(t, T0(18) + 0.3, 2.6, ease.inOut)) : -1e9;
    const rivWave = t >= T0(15) && t < T0(16) ? (t - at(/rivets/i, 15) + 0.8) / 1.6 : -1;
    paint.forEach((m, b) => {
      const x = bucketX(b);
      let rust = rustAll;
      if (paintOn) { rust = x < front ? clamp((front - x) / 1100) : 1; }
      if (t >= T0(18) && x < gloss) rust = 0;
      tmpC.copy(cRed).lerp(cRust, rust);
      let em = 0; const gd = gloss - x; if (t >= T0(18) && gd > 0 && gd < 160) em = 1 - gd / 160;
      if (paintOn) { const fd = front - x; if (fd > 0 && fd < 60) em = Math.max(em, 0.5 * (1 - fd / 60)); }
      m.color.copy(tmpC); m.emissive.copy(cWhite); m.emissiveIntensity = em * 0.7;
      const glossy = t >= T0(18) && x < gloss; m.roughness = glossy ? 0.35 : 0.75; m.metalness = glossy ? 0.25 : 0.1;
    });
    legs.forEach(o => { const m = matAt(o.position.x); o.material.color.copy(m.color); o.material.roughness = m.roughness; o.material.metalness = m.metalness;
      if (glow > 0) { o.material.emissive.setHex(0xffc23a); o.material.emissiveIntensity = glow; } else { o.material.emissive.copy(m.emissive); o.material.emissiveIntensity = m.emissiveIntensity; } });
    // painters' cradle rides the front
    cradle.visible = paintOn; cradle.position.set(clamp(front, -1100, 1100), RAIL - 14, 9); painters.forEach((p, k) => (p.rotation.y = Math.sin(t * 6 + k) * 0.8));

    // rivets light up in a wave along the lattice (S15)
    rivMeshes.forEach((im, z) => { im.visible = rivWave > z / NZ - 0.3 && t < T0(16); });
    rivMat.emissiveIntensity = 1.2 + 0.8 * Math.sin(t * 14);

    // the train crosses (S14-S15, S19-S20)
    const trainOn = (t >= T0(14) && t < T0(16)) || t >= T0(19);
    train.visible = trainOn;
    const tx = t >= T0(19) ? -520 + 24 * (t - T0(19)) : -560 + 26 * (t - T0(14));
    train.position.set(tx, RAIL + 0.2, 0); train.userData.puff(t);

    // Gus: test-lands on the arm tip (S16), on top of Inchgarvie at the end (S20)
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16), 1.1, ease.out), u = t - T0(16) - 1.1;
      const hop = u > 0 && u < 2.2 ? Math.abs(Math.sin(u * 7)) * 0.7 * (1 - u / 2.6) : 0;
      gus.position.set(GT.x + lerp(14, 0, k), GT.y + lerp(10, 0, k) + hop, GT.z + lerp(10, 0, k));
      gus.rotation.set(0, Math.PI * 0.5 + (u > 2.3 ? Math.sin(t * 3) * 0.3 : 0), 0);
      gus.userData.flap(t, k < 0.98 || hop > 0.2);
      gus.scale.set(1, 1 - (hop < 0.08 && u > 0 && u < 2.2 ? 0.15 : 0), 1);
    } else if (t >= T0(20) - 0.1) {
      gusOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(lerp(-14, 0, k), TOP + 2 + lerp(14, 0, k), lerp(12, 0, k)); gus.rotation.set(0, -0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98); gus.scale.set(1.4, 1.4, 1.4);
    }
    if (!(t >= T0(16) && t < T0(17))) gus.scale.y = t >= T0(20) - 0.1 ? 1.4 : 1;
    gus.visible = gusOn;
    huh.position.set(GT.x + 0.6, GT.y + 2.0, GT.z + 0.4); vis(huh, t, T1(16) - 1.3, T1(16) + 0.05); if (huh.visible) pop(huh, t, T1(16) - 1.3);
    nextB.position.set(0.8, TOP + 4.6, 0.6); vis(nextB, t, T0(20) + 1.0, 1e9); if (nextB.visible) pop(nextB, t, T0(20) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const Y = new THREE.Vector3(YX, Y0, YZ);
  dir.add({ t0: 0, from: { pos: [-124, 2.6, -78], look: [-150, 12, -36] }, to: { pos: [-128, 7, 58], look: [-150, 16, 18] }, ease: ease.linear, push: 0, drift: 0.45 })
    .add({ t0: T0(1), from: { pos: [-335, 5, 17], look: [-285, 9, 0] }, to: { pos: [-205, 11, 15], look: [-150, 10, 0] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(2), from: { pos: [-250, 16, -70], look: [-285, 15, -14] }, to: { pos: [-232, 44, -62], look: [-285, 30, 0] }, push: 0.05, drift: 0.55 })
    .add({ t0: T0(4), from: { pos: [-222, 58, 50], look: [-285, 42, 0] }, to: { pos: [-268, 38, 26], look: [-300, 38, 0] }, push: 0.05, drift: 0.6 })
    .add({ t0: T0(5), orbit: { center: [Y.x, Y.y, Y.z], radius: 9.5, radius2: 6.8, height: 3.0, height2: 1.8, a0: 1.25, a1: -0.85, lookY: 1.0 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [Y.x - 5.5, Y.y + 1.2, Y.z + 6.5], look: [Y.x - 0.5, Y.y + 0.9, Y.z] }, to: { pos: [Y.x + 4.5, Y.y + 2.4, Y.z + 7.5], look: [Y.x + 0.5, Y.y + 1.0, Y.z] }, ease: ease.linear, push: 0.06, drift: 0.3 })
    .add({ t0: T0(8), orbit: { center: [Y.x, Y.y, Y.z], radius: 7.5, radius2: 6.2, height: 0.9, height2: 2.6, a0: -0.75, a1: 0.75, lookY: 1.0 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [-330, 18, 250], look: [-40, 45, 0] }, to: { pos: [-150, 85, 190], look: [-10, 55, 0] }, drift: 0.4 })
    .add({ t0: T0(10), from: { pos: [-345, 66, 95], look: [-300, 50, 0] }, to: { pos: [-275, 54, 62], look: [-300, 48, 0] }, drift: 0.5 })
    .add({ t0: T0(11), from: { pos: [-322, 63, 44], look: [-354, 52, 0] }, to: { pos: [-338, 57, 27], look: [-354, 52, 0] }, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [10.5, tubeY + 2.4, 47.5], look: [0, tubeY + 1.6, 44] }, to: { pos: [75, 42, 125], look: [0, 50, 0] }, ease: k => 0.3 * k + 0.7 * k * k * k, push: 0, drift: 0.15 })
    .add({ t0: T0(14), from: { pos: [-700, 52, 6.5], look: [-600, 50, 0] }, to: { pos: [-470, 54, 6], look: [-380, 50, 0] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(16), from: { pos: [GT.x + 10, GT.y + 3.5, 8], look: [GT.x, GT.y + 0.6, 0] }, to: { pos: [GT.x + 4.2, GT.y + 1.4, 3.6], look: [GT.x, GT.y + 0.7, 0] }, push: 0, drift: 0.8 })
    .add({ t0: T0(17), from: { pos: [-800, 85, 340], look: [-850, 48, 0] }, to: { pos: [800, 85, 340], look: [850, 48, 0] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 430, radius2: 330, height: 125, height2: 80, a0: -0.95, a1: 0.25, lookY: 55 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [-720, 25, 610], look: [0, 50, 0] }, to: { pos: [-170, 64, 215], look: [-40, 60, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(20), from: { pos: [7, TOP + 5, 8], look: [0, TOP + 3, 0] }, to: { pos: [22, TOP + 24, 26], look: [0, TOP + 3, 0] }, push: 0, drift: 1.1 });
  dir.punch([T0(2), at(/^46/, 3), T0(5), at(/cantilever/i, 8), at(/^521/, 10), T0(12), at(/^54/, 15), at(/^6/, 15), at(/1890/, 15), T1(16) - 1.3, at(/^25/, 18), T0(19) + 0.5].map(t => ({ t, amount: 6 })));

  // close shots: warn if the bridge blocks the line of sight
  const occ = bridgeMeshes.filter(m => m.visible);
  for (const [name, from, to] of [['tip', [-322, 63, 44], [-354, 52, 0]], ['gus', [GT.x + 10, GT.y + 3.5, 8], [GT.x, GT.y + 0.6, 0]], ['gus2', [GT.x + 4.2, GT.y + 1.4, 3.6], [GT.x, GT.y + 0.7, 0]], ['top', [8, TOP + 6, 10], [0, TOP + 3, 0]]])
    if (!kit.isClear(occ, from, to, 1.2)) console.error(`forth-bridge: shot "${name}" may be blocked`);

  // overlays follow the camera: run after the Director has placed it
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t); camera.updateMatrixWorld();
    huds.forEach(h => { h.s.visible = t >= h.t0 && t < h.t1; if (h.s.visible) hud(camera, h.s, h.nx, h.ny, h.frac * Math.max(0.001, prog(t, h.t0, 0.35, ease.back)), 30); });
    worldLabels.forEach(s => { if (s.visible) { s.updateMatrixWorld(); bandGuard(camera, s); } });
    return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(h => h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.25, type: 'thud' }, { t: at(/bricks/i, 7) + 0.2, type: 'thud' }, { t: towerRise(1) + 1.0, type: 'thud' }, { t: spanDrop(0) + 0.8, type: 'thud' }, { t: spanDrop(1) + 0.8, type: 'thud' });
  sfx.push({ t: at(/cantilever/i, 8), type: 'ding' }, { t: T1(16) - 1.3, type: 'pop' }, { t: T0(18) + 2.9, type: 'ding' }, { t: T0(20) + 1.0, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`forth-bridge: ${BR.members.length} members, ${nRiv} rivets shown`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

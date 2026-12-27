// Aldar Headquarters, Al Raha Beach, Abu Dhabi — MZ Architects, 2010 — scene + shot list.
// Scale: 1 unit ≈ 1 m. The disc is 110 tall, its convex faces look east (+X, the E10 highway) and west (−X, the sea).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const N = S.length;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const r0 = rng(23);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const R = 55, TH = 17, CY = 55; // disc radius, face bulge, centre height

  // ---------------- beach, highway, sea ----------------
  const groundM = new THREE.MeshStandardMaterial({ color: 0xe8d6ae, roughness: 0.95, transparent: true, opacity: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1400), groundM); ground.rotation.x = -Math.PI / 2; ground.position.set(430, 0, 0); ground.receiveShadow = true; scene.add(ground);
  kit.box(scene, [70, 0.4, 1400], 0xf0e2c0, [-105, -0.3, 0]);
  kit.water(scene, [900, 1400], [-590, -0.6, 0]);
  const roadM = new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.9, transparent: true, opacity: 1 });
  const road = new THREE.Mesh(new THREE.BoxGeometry(34, 0.2, 1400), roadM); road.position.set(110, 0.1, 0); scene.add(road);
  for (let k = 0; k < 70; k++) for (const x of [99, 121]) kit.box(scene, [0.4, 0.05, 6], 0xf2f2f2, [x, 0.25, -700 + k * 20]);
  kit.box(scene, [3, 1.2, 1400], 0xc8ccd0, [110, 0.2, 0]);
  const podium = kit.box(scene, [90, 6, 60], 0xd8d4cc, [0, 0, 0]);
  const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.rod(g, [0, 0, 0], [0.3, h, 0], 0.35, 0x8a6a4a); for (let k = 0; k < 8; k++) { const lf = new THREE.Mesh(new THREE.BoxGeometry(h * 0.42, 0.1, h * 0.09), kit.mat(0x4a8f3a)); lf.geometry.translate(h * 0.21, 0, 0); lf.position.set(0.3, h, 0); lf.rotation.set(0, k * Math.PI / 4, -0.45); g.add(lf); } };
  for (let k = 0; k < 24; k++) palm(-70, -240 + k * 20, 8 + r0() * 3);
  for (let k = 0; k < 24; k++) palm(80, -240 + k * 20, 8 + r0() * 3);
  kit.city(scene, [160, -600, 700, 600], { seed: 3, minH: 20, maxH: 90, cell: 34, fill: 0.55 });
  for (const z of [-420, -330, 330, 420]) kit.box(scene, [30, 60 + r0() * 50, 30], 0xc8d2da, [10, 0, z]);
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0x222222, 0xf2b632, 0x3a9a5a].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, 0); g.userData.k = k; return g; });

  // ---------------- S1 the plain rectangle ----------------
  const rectM = new THREE.MeshStandardMaterial({ color: 0x6f8ea4, roughness: 0.2, metalness: 0.5, transparent: true, opacity: 1 });
  const rect = kit.box(scene, [34, 110, 34], 0, [0, 6, 0], { material: rectM }); rect.visible = false;
  const lookalikes = new THREE.Group(); scene.add(lookalikes); lookalikes.visible = false;
  for (const [x, z] of [[-30, -90], [30, -150], [-20, 120], [40, 180], [10, -230], [-40, 240]]) kit.box(lookalikes, [30, 90 + r0() * 30, 30], 0x7a96aa, [x, 0, z]);

  // ---------------- the coin ----------------
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fc4dc, roughness: 0.12, metalness: 0.65, transparent: true, opacity: 1, side: THREE.DoubleSide, emissive: 0x000000 });
  const coin = new THREE.Group(); scene.add(coin); coin.position.set(0, CY + 6, 0); coin.visible = false;
  const halves = [-1, 1].map(s => {
    const piv = new THREE.Group(); piv.position.set(0, -CY, 0); coin.add(piv);
    const inner = new THREE.Group(); inner.position.set(0, CY, 0); piv.add(inner);
    const pts = []; for (let k = 0; k <= 24; k++) { const r = R * Math.sin(k / 24 * Math.PI / 2); pts.push(new THREE.Vector2(r, TH * Math.sqrt(Math.max(0, 1 - (r / R) ** 2)) + 1.5)); }
    const geo = new THREE.LatheGeometry(pts, 64); geo.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2);
    const m = new THREE.Mesh(geo, glassM); m.castShadow = true; inner.add(m);
    // diagrid: two families of diagonal steel lines projected onto the convex face
    const tubes = [];
    for (const dirn of [1, -1]) for (let c = -150; c <= 150; c += 10) {
      const p = []; for (let k = 0; k <= 60; k++) { const u = -80 + k * 160 / 60; const y = u, z = dirn * u + c; const rr = Math.hypot(y, z); if (rr > R - 1) continue; p.push(V(s * (TH * Math.sqrt(1 - (rr / R) ** 2) + 1.9), y, z)); }
      if (p.length < 3) continue;
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), p.length * 2, 0.45, 5, false), kit.mat(0xeef2f4, { unique: true })); inner.add(tube); tubes.push(tube);
    }
    return { piv, inner, tubes, s };
  });
  const diagM = halves.flatMap(h => h.tubes.map(t => t.material));
  const band = new THREE.Mesh(new THREE.TorusGeometry(R + 0.3, 2.2, 10, 96), new THREE.MeshStandardMaterial({ color: 0x2a3a48, roughness: 0.2, metalness: 0.6 })); band.geometry.rotateY(Math.PI / 2); coin.add(band);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 24), new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.15, metalness: 0.2, emissive: 0x302820 })); coin.add(pearl); pearl.visible = false;
  // floors inside
  const floors = new THREE.Group(); coin.add(floors); floors.visible = false;
  const floorList = [];
  for (let k = 0; k < 23; k++) { const y = -R + 6 + k * 4.4; const w = 2 * Math.sqrt(R * R - y * y) - 4; const th = 2 * TH * Math.sqrt(Math.max(0, 1 - (y / R) ** 2)) * 0.85 + 2; void w; void th; const az = Math.sqrt(R * R - y * y) - 1.5, ax = TH * Math.sqrt(1 - (y / R) ** 2) + 0.5; const f = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.8, 40), kit.mat([0xffd84a, 0xf2f2f2][k % 2])); f.scale.set(ax, 1, az); f.position.y = y; floors.add(f); floorList.push(f); }
  // the "straight column" that doesn't fit
  const badCol = kit.box(scene, [6, 130, 6], 0xff4a2e, [0, 6, 0]); badCol.visible = false;
  // weight flowing round the curve
  const flow = []; for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb020 })); coin.add(m); m.visible = false; flow.push(m); }

  // ---------------- underground trash ----------------
  const under = new THREE.Group(); scene.add(under); under.visible = false;
  const pipeM = new THREE.MeshStandardMaterial({ color: 0x3a6a8a, transparent: true, opacity: 0.85 });
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 22, 12, 1, true), pipeM); chute.position.set(20, -5, 20); under.add(chute);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 260, 12, 1, true), pipeM); pipe.rotation.z = Math.PI / 2; pipe.position.set(150, -15, 20); under.add(pipe);
  const bags = []; for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), kit.mat(0x5ae05a)); under.add(b); bags.push(b); }
  kit.box(under, [20, 12, 20], 0x6a6e74, [270, -22, 20]);

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblSite = L('HIGHWAY MEETS SEA', [0, 140, 0], 13, { color: '#ffffff' });
  const lblRect = L('ANOTHER RECTANGLE', [0, 136, 0], 13, { color: '#ffffff' });
  const lblForget = L('FORGETTABLE', [0, 150, 0], 16, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblCoin = L('A COIN ON ITS EDGE', [0, 140, 0], 14, { color: '#ffd84a' });
  const lblClam = L('CLAM SHELL', [0, 142, 0], 14, { color: '#ffffff', stroke: '#2a6a9a' });
  const lblPearl = L('PEARL', [0, 82, 0], 9, { color: '#ffd84a' });
  const lblNoCol = L('NO STRAIGHT COLUMNS', [0, 146, 0], 12, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblDiag = L('DIAGRID', [0, 140, 0], 18, { color: '#ffd84a' });
  const lblFloors = L('LONG IN THE MIDDLE', [0, 72, 0], 9, { color: '#ffd84a' });
  const lblShort = L('SHORT UP TOP', [0, 128, 0], 9, { color: '#ffffff' });
  const lblTrash = L('TRASH GOES UNDERGROUND', [120, 24, 20], 8, { color: '#7ae07a', stroke: '#1a3a1a' });
  const lblNick = L('"THE COIN BUILDING"', [0, 142, 0], 14, { color: '#ffd84a' });
  const lbl110 = L('110 M', [0, 160, 0], 20, { color: '#ffd84a' });
  const lbl2010 = L('FINISHED 2010', [0, 122, 0], 11, { color: '#ffffff' });
  const title = L('ALDAR HEADQUARTERS', [0, 150, 0], 15);
  const sub = L('MZ ARCHITECTS · ABU DHABI · 2010', [0, 125, 0], 7, { color: '#ffd84a' });
  const crowdG = new THREE.Group(); scene.add(crowdG); crowdG.visible = false; kit.crowd(crowdG, 26, [40, -40, 70, 40], 0, 11);
  const bubCoin = kit.bubble(scene, "It's a coin!", [55, 10, 0], 5); bubCoin.visible = false;
  const bubWhich = kit.bubble(scene, 'Which one was it?', [110, 10, -40], 6); bubWhich.visible = false;
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const PERCH = V(0, CY + 6 + R + 2.4, 0);
  const gBub = kit.bubble(scene, 'Heads or tails?', [0, 0, 0], 7); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  const iG = N - 4, iF = N - 3, iT = N - 2, iN = N - 1;
  on(t => {
    setGolden(prog(t, T0(iF) - 0.3, 1.8));
    const teaser = t < T0(1) - 0.15;
    cars.forEach(c => { const k = c.userData.k; const z = ((t * 30 + k * 120) % 900) - 450; const up = k % 2; c.position.set(up ? 103 : 117, 0.2, up ? z : -z); c.rotation.y = up ? 0 : Math.PI; });
    // S1 rectangle, S3 it blends in
    rect.visible = !teaser && t < T0(5) + 0.6; if (rect.visible) { pop(rect, t, T0(1), 0.6); rectM.opacity = 1 - prog(t, T0(5), 0.6); }
    lookalikes.visible = t >= T0(3) && t < T0(5) + 0.6; if (lookalikes.visible) pop(lookalikes, t, T0(3) + 0.3, 0.7);
    show(lblSite, t, T0(0) + 0.5, T0(1)); show(lblRect, t, T0(1) + 0.4, T0(2) + 0.5);
    show(lblForget, t, T0(3) + 0.5, T0(4) + 0.3); show(bubWhich, t, T0(3) + D(3) * 0.5, T0(4) + 0.3);
    // the coin rolls in (S5)
    coin.visible = teaser || t >= T0(5) + 0.2;
    if (!teaser && t >= T0(5) + 0.2) { const k = prog(t, T0(5) + 0.2, D(5) * 0.7, ease.out); const z = lerp(-360, 0, k); coin.position.z = z; coin.rotation.x = z / R; }
    else { coin.position.z = 0; coin.rotation.x = 0; }
    show(lblCoin, t, T0(5) + D(5) * 0.6, T0(6));
    // S6 clam opens around a pearl
    const open = t >= T0(6) && t < T0(7) ? Math.sin(Math.PI * prog(t, T0(6) + 0.2, D(6) - 0.3)) : 0;
    halves.forEach(h => (h.piv.rotation.z = -h.s * 0.32 * open));
    pearl.visible = open > 0.05; if (pearl.visible) pearl.scale.setScalar(Math.min(1, open * 1.6));
    show(lblClam, t, T0(6) + 0.3, T0(7)); show(lblPearl, t, T0(6) + D(6) * 0.35, T0(6) + D(6) * 0.85);
    // S7 x-ray + bad column; S8 diagrid glows and carries weight; S10 floors
    const xr = t >= T0(7) && t < T0(11) ? prog(t, T0(7) + 0.2, 0.6) * (1 - prog(t, T0(11) - 0.4, 0.4)) : 0;
    glassM.opacity = 1 - 0.75 * xr; glassM.depthWrite = xr < 0.05;
    show(badCol, t, T0(7) + 0.4, T0(8) + 0.2); show(lblNoCol, t, T0(7) + 0.6, T0(8));
    const dg = t >= T0(8) && t < T0(9) + 0.5 ? 1 : 0;
    diagM.forEach((m, k) => m.color.set(dg ? (Math.sin(t * 6 - k * 0.4) > 0 ? 0xffd84a : 0xffb020) : 0xeef2f4));
    show(lblDiag, t, T0(8) + 0.3, T0(9));
    flow.forEach((m, k) => { m.visible = dg > 0 && t < T0(9); if (!m.visible) return; const u = ((t - T0(8)) * 0.35 + (k % 8) / 8) % 1; const side = k < 8 ? 1 : -1; const a = Math.PI / 2 - side * u * Math.PI; m.position.set(TH + 2.5, Math.sin(a) * (R - 2), Math.cos(a) * (R - 2)); });
    floors.visible = t >= T0(9) + 0.3 && t < T0(11);
    if (floors.visible) floorList.forEach((f, k) => { const c = 11 - Math.abs(k - 11); f.visible = t > T0(9) + 0.3 + (11 - c) * 0.18; });
    show(lblFloors, t, T0(10) + 0.3, T0(11)); show(lblShort, t, T0(10) + D(10) * 0.5, T0(11));
    // S11 trash
    const tx = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.2, 0.6) : 0;
    groundM.opacity = 1 - 0.7 * tx; roadM.opacity = 1 - 0.7 * tx; groundM.depthWrite = roadM.depthWrite = tx < 0.05; under.visible = tx > 0.02;
    bags.forEach((b, k) => { const u = ((t - T0(11)) * 0.4 + k / bags.length) % 1; if (u < 0.15) b.position.set(20, 4 - u / 0.15 * 19, 20); else b.position.set(20 + (u - 0.15) / 0.85 * 250, -15, 20); });
    show(lblTrash, t, T0(11) + 0.5, T0(12));
    // S12 coin nickname: faces go gold
    const gold = t >= T0(12) && t < T0(iF) ? prog(t, T0(12) + D(12) * 0.4, 0.6) : 0;
    glassM.color.setRGB(lerp(0.62, 1.0, gold), lerp(0.77, 0.82, gold), lerp(0.86, 0.35, gold)); glassM.metalness = lerp(0.65, 0.35, gold);
    show(lblNick, t, T0(12) + D(12) * 0.45, T0(13)); vis(crowdG, t, T0(12), 1e9); show(bubCoin, t, T0(12) + D(12) * 0.6, T0(13));
    // Gus flips it
    const flip = t >= T0(iG) ? prog(t, T0(iG) + D(iG) * 0.35, 1.0, ease.inOut) : 0;
    coin.rotation.y = flip * Math.PI * 2;
    let gOn = false;
    if (t >= T0(iG) && t < T0(iF)) { gOn = true; const k = prog(t, T0(iG), D(iG) * 0.35, ease.out); gus.position.copy(PERCH).add(V((1 - k) * 30, (1 - k) * 20, (1 - k) * 30)); gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, k < 1 || flip > 0 && flip < 1); if (flip > 0 && flip < 1) gus.position.y += Math.sin(flip * Math.PI) * 8; }
    else if (t >= T0(iN) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, Math.PI / 2 + Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 9, gus.position.z); show(gBub, t, T0(iG) + 0.4, T0(iF));
    next.position.set(gus.position.x, gus.position.y + 5.5, gus.position.z); show(next, t, T0(iN) + 0.3, 1e9);
    show(lbl110, t, T0(iF) + D(iF) * 0.25, T0(iT)); show(lbl2010, t, T0(iF) + D(iF) * 0.5, T0(iT));
    show(title, t, T0(iT) + 0.3, T0(iN)); show(sub, t, T0(iT) + 0.8, T0(iN));
    { const e = prog(t, T0(iF) + 0.5, 2); glassM.emissive.setRGB(0.25 * e + 0.35 * gold, 0.2 * e + 0.25 * gold, 0.1 * e); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  const E = Math.PI / 2; // looking from the highway side (+X)
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); return { pos: [lerp(110, 120, k), lerp(8, 40, k), lerp(-320, -110, k)], look: [lerp(110, 0, k), lerp(10, 60, k), lerp(-200, 0, k)] }; });
  orb(T0(1), [0, 0, 0], 160, 125, 15, 60, E + 1.3, E - 0.9, 60);
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(116, 80, u), lerp(3, 8, u), lerp(-110, -40, u)], look: [0, 60, 0] }));
  orb(T0(3), [0, 0, 0], 200, 150, 120, 60, E - 1.1, E + 0.9, 40);
  orb(T0(4), [0, 0, 0], 165, 130, 70, 25, E + 0.9, E - 0.9, 60);
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(150, 140, k), lerp(30, 40, k), lerp(-160, 40, k)], look: [0, 60, lerp(-180, 0, k)] }; });
  orb(T0(6), [0, 0, 0], 150, 120, 40, 70, E + 1.2, E - 0.2, 62);
  orb(T0(7), [0, 0, 0], 175, 140, 20, 60, E - 1.1, E + 0.5, 62);
  orb(T0(8), [0, 0, 0], 160, 130, 50, 80, E + 0.9, E - 0.9, 62);
  dir.follow(T0(9), (t, u) => ({ pos: [lerp(175, 150, u), lerp(80, 60, u), lerp(80, 20, u)], look: [0, 60, 0] }));
  orb(T0(10), [0, 0, 0], 150, 120, 30, 90, E - 1.0, E + 0.8, 62);
  dir.follow(T0(11), (t, u) => { const k = ease.inOut(u); const a = -0.4 + 0.9 * k; return { pos: [60 + Math.sin(a) * 120, lerp(56, 40, k), 20 - Math.cos(a) * 108], look: [lerp(40, 90, k), -12, 20] }; });
  orb(T0(12), [0, 0, 0], 160, 120, 15, 40, E + 0.9, E - 0.5, 60);
  dir.follow(T0(iG), (t, u) => { const a = E + 0.5 - 1.2 * u, r = lerp(90, 60, u); return { pos: [Math.sin(a) * r, PERCH.y + lerp(10, 2, u), Math.cos(a) * r], look: [0, lerp(PERCH.y - 20, PERCH.y - 6, u), 0] }; });
  orb(T0(iF), [0, 0, 0], 190, 140, 10, 60, E - 1.6, E + 0.5, 62);
  orb(T0(iT), [0, 0, 0], 170, 145, 25, 45, -E + 0.8, -E - 0.7, 70, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(iN), (t, u) => { const a = E + 1.0 - 2.4 * u; return { pos: [PERCH.x + Math.sin(a) * 16, PERCH.y + lerp(9, 3, u), PERCH.z + Math.cos(a) * 16], look: [PERCH.x, PERCH.y + 1.5, PERCH.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.5, T0(1) + 0.4, T0(3) + 0.5, T0(5) + D(5) * 0.6, T0(6) + 0.3, T0(7) + 0.6, T0(8) + 0.3, T0(10) + 0.3, T0(11) + 0.5, T0(12) + D(12) * 0.45, T0(iG) + 0.4, T0(iT) + 0.3, T0(iN) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 0.2 + D(5) * 0.7, type: 'thud' }); sfx.push({ t: T0(iG) + D(iG) * 0.35 + 1.0, type: 'ding' }); sfx.push({ t: T0(iF) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

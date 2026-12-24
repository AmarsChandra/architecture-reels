// Dr Chau Chak Wing Building (UTS Business School), Ultimo, Sydney — Frank Gehry, 2014 — scene + shot list.
// Scale: 1 unit ≈ 1 m. Brick facades are displaced planes whose "crumple" amount animates from flat box to paper bag.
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
  const r0 = rng(14);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const HX = 18, HZ = 30, HT = 46;

  // ---------------- street + neighbours ----------------
  kit.plane(scene, [900, 900], 0xcfcac0, [0, 0, 0]);
  kit.box(scene, [16, 0.2, 900], 0x55585e, [38, 0.05, 0]);
  for (let k = 0; k < 40; k++) kit.box(scene, [0.3, 0.05, 4], 0xf2f2f2, [38, 0.2, -450 + k * 24]);
  for (let k = 0; k < 9; k++) kit.tree(scene, [27, 0, -48 + k * 12], 1.6);
  for (let k = 0; k < 9; k++) kit.tree(scene, [50, 0, -48 + k * 12], 1.6);
  kit.city(scene, [150, -300, 420, 300], { seed: 21, minH: 14, maxH: 60, cell: 26, fill: 0.7 });
  kit.city(scene, [-360, -300, -50, 300], { seed: 22, minH: 14, maxH: 50, cell: 26, fill: 0.6 });
  kit.city(scene, [-50, 60, 20, 300], { seed: 23, minH: 10, maxH: 40, cell: 24, fill: 0.6 });
  kit.city(scene, [-50, -300, 20, -60], { seed: 24, minH: 10, maxH: 40, cell: 24, fill: 0.6 });
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0x222222].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, 0); g.userData.k = k; return g; });

  // ---------------- brick texture with windows ----------------
  const brickTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
    g.fillStyle = '#d8cfc0'; g.fillRect(0, 0, 256, 192);
    const rows = 13, rh = 192 / rows; for (let r = 0; r < rows; r++) for (let k = -1; k < 9; k++) { const w = 32, x = k * w + (r % 2) * 16; g.fillStyle = ['#b8875a', '#c49464', '#a87a50', '#c08a5a'][(r * 7 + k * 3) & 3]; g.fillRect(x + 1, r * rh + 1, w - 2, rh - 2); }
    g.fillStyle = '#e8e0d0'; g.fillRect(70, 44, 116, 92); g.fillStyle = '#2a3440'; g.fillRect(76, 50, 104, 80); g.fillStyle = '#4a5a6a'; g.fillRect(126, 50, 4, 80);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; })();
  const brickM = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  // facade panels: {geo, base positions, normal axis, sign}
  const faces = [];
  const mkFace = (w, axis, sign, pos, ampScale) => {
    const geo = new THREE.PlaneGeometry(w, HT, Math.round(w * 2), 92);
    const tx = brickTex; void tx;
    const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 5, uv.getY(k) * HT / 3.3);
    if (axis === 'x') geo.rotateY(sign > 0 ? Math.PI / 2 : -Math.PI / 2); else if (sign < 0) geo.rotateY(Math.PI);
    const m = new THREE.Mesh(geo, brickM); m.position.copy(pos); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    faces.push({ geo, base: Float32Array.from(geo.attributes.position.array), axis, sign, w, ampScale, m });
  };
  mkFace(2 * HZ, 'x', 1, V(HX, HT / 2, 0), 1.0);
  mkFace(2 * HX, 'z', 1, V(0, HT / 2, HZ), 0.55);
  mkFace(2 * HX, 'z', -1, V(0, HT / 2, -HZ), 0.55);
  const crumple = (f, amp, t) => {
    const p = f.geo.attributes.position, b = f.base;
    for (let k = 0; k < p.count; k++) {
      const x = b[k * 3], y = b[k * 3 + 1], z = b[k * 3 + 2];
      const u = f.axis === 'x' ? z : x; // along the face
      const edge = Math.min(1, (f.w / 2 - Math.abs(u)) / 5) * Math.min(1, (HT / 2 - Math.abs(y)) / 4);
      const yy = y + HT / 2;
      const wave = 2.6 * Math.sin(u * 0.2 + yy * 0.04) * Math.cos(yy * 0.11 - u * 0.05) + 1.4 * Math.pow(Math.max(0, Math.sin(yy * 0.95 + u * 0.08)), 3) + 0.6 * Math.sin(u * 0.7 + t * 0) * Math.sin(yy * 0.5);
      const d = amp * f.ampScale * (wave * 0.8 + 2.2) * Math.max(0, edge);
      if (f.axis === 'x') { p.setXYZ(k, x + d * f.sign, y, z); } else { p.setXYZ(k, x, y, z + d * f.sign); }
    }
    p.needsUpdate = true; f.geo.computeVertexNormals();
  };
  faces.forEach(f => crumple(f, 0, 0));
  let lastAmp = -1;
  // core box (roof + west glass shards)
  const core = kit.box(scene, [2 * HX - 1, HT, 2 * HZ - 1], 0x6a4a32, [0, 0, 0]);
  const roof = kit.box(scene, [2 * HX + 0.4, 0.8, 2 * HZ + 0.4], 0xd8d2c8, [0, HT, 0]);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fc0d4, roughness: 0.08, metalness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  for (let k = 0; k < 6; k++) { const g = new THREE.Mesh(new THREE.PlaneGeometry(11, 15), glassM); g.position.set(-HX - 1.2, 9 + (k % 3) * 14, -18 + Math.floor(k / 3) * 20 + (k % 3) * 4); g.rotation.set(0.1 * (k % 2 ? 1 : -1), -Math.PI / 2 + 0.25 * (k % 3 - 1), 0.08 * (k % 2 ? -1 : 1)); scene.add(g); }

  // ---------------- props ----------------
  const ideaTree = new THREE.Group(); scene.add(ideaTree); ideaTree.position.set(30, 0, -42); ideaTree.visible = false; kit.tree(ideaTree, [0, 0, 0], 9);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe060 })); bulb.position.set(0, 52, 0); ideaTree.add(bulb);
  // treehouse inside (x-ray)
  const inner = new THREE.Group(); scene.add(inner); inner.visible = false;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, HT - 2, 16), kit.mat(0x8a5a32)); trunk.position.y = HT / 2; inner.add(trunk);
  const branches = [];
  for (let k = 0; k < 10; k++) { const a = k * 2.3, y = 8 + (k % 5) * 7.5; const r = 13 + (k % 3) * 2; const bx = Math.cos(a) * r * 0.75, bz = Math.sin(a) * r * 1.3; const g = new THREE.Group(); inner.add(g); kit.rod(g, [0, y, 0], [bx, y + 2, bz], 1, 0x8a5a32); kit.box(g, [8, 5, 8], [0xffd84a, 0x7ad0ff, 0xff9a4a, 0x7ae07a][k % 4], [bx, y, bz]); branches.push(g); }
  // oval timber classrooms
  const ovals = new THREE.Group(); scene.add(ovals); ovals.visible = false;
  for (const [y, z] of [[4, -12], [4, 12]]) { const g = new THREE.Group(); g.position.set(-2, y, z); ovals.add(g); for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; kit.box(g, [1.0, 7, 1.0], 0xc89a5a, [Math.cos(a) * 9, 0, Math.sin(a) * 6.5]).rotation.y = -a; } kit.box(g, [18, 0.5, 13], 0xa87a4a, [0, 7, 0]); }
  // twisting stainless stair
  const stairG = new THREE.Group(); scene.add(stairG); stairG.position.set(8, 0, 0); stairG.visible = false;
  { const pts = []; for (let k = 0; k <= 60; k++) { const u = k / 60, a = u * Math.PI * 3; pts.push(V(Math.cos(a) * 5, 1 + u * 20, Math.sin(a) * 5)); } const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 1.4, 8, false), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, metalness: 0.45, roughness: 0.25, emissive: 0x202428 })); tube.scale.set(1, 1, 0.7); stairG.add(tube); }
  // brick demo wall (S7 stiff, S8 tied)
  const demo = new THREE.Group(); scene.add(demo); demo.position.set(30, 0, 20); demo.rotation.y = Math.PI / 2; demo.visible = false;
  const demoBricks = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const b = kit.box(demo, [2.2, 1, 1], 0xb8875a, [0, 0, 0], { center: true }); b.userData = { r, c }; demoBricks.push(b); }
  const panel = kit.box(demo, [16, 7, 0.3], 0x8a8e94, [0, 0, -3]); panel.visible = false;
  const tieGeo = new THREE.BoxGeometry(0.15, 0.15, 1); tieGeo.translate(0, 0, 0.5); const tieM = kit.mat(0x3a3e46); const ties = demoBricks.map(() => { const t = new THREE.Mesh(tieGeo, tieM); t.visible = false; demo.add(t); return t; });
  // paper bag rim + creases (S12)
  const bag = new THREE.Group(); scene.add(bag); bag.visible = false;
  const kraft = kit.mat(0xc49a6c);
  for (let k = 0; k < 24; k++) { const u = -HZ + (k + 0.5) * (2 * HZ / 24); const tri = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.5 + (k % 3) * 1.2, 4), kraft); tri.scale.set(0.25, 1, 1); tri.position.set(HX + 2.4, HT + 1.4, u); tri.rotation.x = 0.15 * (k % 2 ? 1 : -1); bag.add(tri); }
  for (let k = 0; k < 14; k++) { const u = -HX + (k + 0.5) * (2 * HX / 14); for (const s of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.5 + (k % 3) * 1.2, 4), kraft); tri.scale.set(1, 1, 0.25); tri.position.set(u, HT + 1.4, s * (HZ + 1.4)); bag.add(tri); } }
  for (const z of [-HZ + 0.5, HZ - 0.5]) kit.rod(bag, [HX + 3.5, 0.5, z], [HX + 3.5, HT, z], 0.5, 0x8a6a44);
  const sandwich = new THREE.Group(); scene.add(sandwich); sandwich.position.set(0, HT + 0.8, 0); sandwich.visible = false;
  kit.box(sandwich, [5, 0.8, 5], 0xe8c890, [0, 0, 0]); kit.box(sandwich, [5.2, 0.4, 5.2], 0x5aa04a, [0, 0.8, 0]); kit.box(sandwich, [5, 0.8, 5], 0xe8c890, [0, 1.2, 0]);

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblSchool = L('BUSINESS SCHOOL', [0, HT + 14, 0], 14.4, { color: '#ffffff' });
  const lblBox = L('NEAT BRICK BOX', [0, HT + 14, 0], 14.4, { color: '#ffffff' });
  const lblGrow = L('IDEAS GROW', [0, 64, -42], 12.8, { color: '#7ae07a', stroke: '#1a3a1a' });
  const lblTree = L('TREEHOUSE', [0, HT + 14, 0], 17.6, { color: '#ffd84a' });
  const lblBag = L('CRUMPLED!', [0, HT + 14, 0], 17.6, { color: '#ff9a4a', stroke: '#ffffff' });
  const lblStiff = L("BRICKS DON'T BEND", [30, 14, 20], 4, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblTies = L('HIDDEN TIES', [30, 14, 20], 4.4, { color: '#ffd84a' });
  const lblOval = L('2 OVAL TIMBER ROOMS', [0, 20, 0], 9.6, { color: '#ffd84a' });
  const lblStair = L('STEEL STAIRCASE', [8, 28, 0], 9.6, { color: '#ffffff' });
  const lblPaper = L('SQUASHED PAPER BAG', [0, HT + 16, 0], 14.4, { color: '#ffd84a', stroke: '#6a4a2a' });
  const lbl20 = L('$20 MILLION GIFT', [0, HT + 22, 0], 14.4, { color: '#ffd84a' });
  const lbl2014 = L('FINISHED 2014', [0, HT + 22, 0], 9.6, { color: '#ffffff' });
  const title = L('DR CHAU CHAK WING BUILDING', [0, HT + 24, 0], 12.8);
  const sub = L('FRANK GEHRY · SYDNEY · 2014', [0, HT + 13, 0], 7, { color: '#ffd84a' });
  const crowdG = new THREE.Group(); scene.add(crowdG); crowdG.visible = false; kit.crowd(crowdG, 22, [21, -26, 29, 26], 0, 3);
  const bubBag = kit.bubble(scene, 'A paper bag?', [26, 4, -6], 2.4); bubBag.visible = false;
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const PERCH = V(HX - 1.5, HT + 0.8, 4);
  const gBub = kit.bubble(scene, 'Any sandwiches?', [0, 0, 0], 2.2); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  const iG = N - 4, iF = N - 3, iT = N - 2, iN = N - 1;
  on(t => {
    setGolden(prog(t, T0(iF) - 0.3, 1.8));
    const teaser = t < T0(1) - 0.15;
    cars.forEach(c => { const k = c.userData.k; const z = ((t * 14 + k * 80) % 320) - 160; c.position.set(k % 2 ? 35 : 41, 0.2, k % 2 ? z : -z); c.rotation.y = k % 2 ? 0 : Math.PI; });
    // crumple: teaser full, S1-S5 flat, S6 crumples
    const amp = teaser ? 1 : (t < T0(6) ? 0 : prog(t, T0(6) + 0.2, D(6) * 0.8, ease.inOut));
    if (Math.abs(amp - lastAmp) > 0.003) { faces.forEach(f => crumple(f, amp, t)); lastAmp = amp; }
    show(lblSchool, t, T0(0) + 0.4, T0(1)); show(lblBox, t, T0(1) + 0.4, T0(2) + 0.6);
    show(ideaTree, t, T0(3) + 0.2, T0(4) + 0.3); show(lblGrow, t, T0(3) + 0.8, T0(4) + 0.3);
    if (ideaTree.visible) bulb.material.color.setHSL(0.14, 1, 0.5 + 0.2 * Math.sin(t * 8));
    // x-ray for the treehouse (S5) and interior (S10-S11)
    const xr = (t >= T0(5) && t < T0(6)) ? prog(t, T0(5) + 0.2, 0.5) * (1 - prog(t, T0(6) - 0.2, 0.3)) : (t >= T0(10) && t < T0(12) ? prog(t, T0(10) + 0.1, 0.5) * (1 - prog(t, T0(12) - 0.3, 0.3)) : 0);
    brickM.opacity = 1 - 0.8 * xr; brickM.depthWrite = xr < 0.05; glassM.opacity = 1 - 0.8 * xr; core.visible = xr < 0.05; roof.visible = xr < 0.6;
    inner.visible = t >= T0(5) && t < T0(6); if (inner.visible) { trunk.scale.y = Math.max(0.01, prog(t, T0(5) + 0.4, 0.8)); branches.forEach((b, k) => pop(b, t, T0(5) + 0.9 + k * 0.18, 0.4)); }
    show(lblTree, t, T0(5) + 0.5, T0(6)); show(lblBag, t, T0(6) + D(6) * 0.5, T0(7));
    // S7-8 demo wall
    demo.visible = t >= T0(7) && t < T0(9);
    if (demo.visible) {
      const bendTry = t < T0(8) ? prog(t, T0(7) + 0.4, 1.2) : 0; const tied = t >= T0(8) ? prog(t, T0(8) + 0.3, 1.4, ease.inOut) : 0;
      demoBricks.forEach((b, k) => { const { r, c } = b.userData; const x = -7 + c * 2.3 + (r % 2) * 1.1, y = 0.6 + r * 1.05; const bulge = Math.sin((c / 6) * Math.PI) * Math.sin((r / 5) * Math.PI) * 2.2;
        if (t < T0(8)) { const fall = bendTry > 0.6 && (k * 7) % 5 === 0 ? (bendTry - 0.6) / 0.4 : 0; b.position.set(x, y - fall * fall * y, bulge * bendTry + fall * 2); b.rotation.set(fall * 1.5, 0, fall * 0.8); }
        else { b.position.set(x, y, bulge * tied); b.rotation.set(0, 0, 0); }
        const tie = ties[k]; tie.visible = t >= T0(8) + 0.2; if (tie.visible) { tie.position.set(x, y, -3); tie.scale.set(1, 1, 2.5 + bulge * tied); }
      });
      panel.visible = t >= T0(8) + 0.1;
    }
    show(lblStiff, t, T0(7) + 0.5, T0(8)); show(lblTies, t, T0(8) + 0.5, T0(9));
    // S10 ovals, S11 stair
    show(ovals, t, T0(10) + 0.3, T0(12)); show(lblOval, t, T0(10) + 0.6, T0(11));
    show(stairG, t, T0(11) + 0.2, T0(12)); show(lblStair, t, T0(11) + 0.5, T0(12)); if (stairG.visible) stairG.rotation.y = t * 0.6;
    // S12 paper bag
    const pb = t >= T0(12) && t < T0(iF) ? prog(t, T0(12) + D(12) * 0.3, 0.6) : 0;
    brickM.color.setRGB(lerp(1, 0.95, pb), lerp(1, 0.75, pb), lerp(1, 0.5, pb));
    show(bag, t, T0(12) + D(12) * 0.3, T0(iF)); show(lblPaper, t, T0(12) + D(12) * 0.4, T0(13)); vis(crowdG, t, T0(12), 1e9); show(bubBag, t, T0(12) + D(12) * 0.6, T0(13));
    // Gus
    show(sandwich, t, T0(iG) + D(iG) * 0.6, T0(iF));
    let gOn = false;
    if (t >= T0(iG) && t < T0(iF)) { gOn = true; const k = prog(t, T0(iG), D(iG) * 0.4, ease.out); gus.position.copy(PERCH).add(V((1 - k) * 18, (1 - k) * 10, (1 - k) * 8)); gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(iN) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, Math.PI / 2 + Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 3.4, gus.position.z); show(gBub, t, T0(iG) + D(iG) * 0.45, T0(iF));
    next.position.set(gus.position.x, gus.position.y + 3.2, gus.position.z); show(next, t, T0(iN) + 0.3, 1e9);
    show(lbl20, t, T0(iF) + D(iF) * 0.45, T0(iT)); show(lbl2014, t, T0(iF) + D(iF) * 0.2, T0(iF) + D(iF) * 0.45);
    show(title, t, T0(iT) + 0.3, T0(iN)); show(sub, t, T0(iT) + 0.8, T0(iN));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  const E = Math.PI / 2;
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); return { pos: [lerp(38, 70, k), lerp(4, 30, k), lerp(-150, -60, k)], look: [lerp(30, 0, k), lerp(10, 24, k), lerp(-60, 0, k)] }; });
  orb(T0(1), [0, 0, 0], 105, 85, 20, 40, E - 1.0, E + 0.5, 24);
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(36, 32, u), lerp(2, 3, u), lerp(-40, -20, u)], look: [0, 28, 0] }));
  orb(T0(3), [10, 0, -20], 110, 90, 30, 20, E + 0.2, E - 0.8, 30);
  orb(T0(4), [0, 0, 0], 100, 90, 60, 40, E + 0.6, E - 0.4, 24);
  orb(T0(5), [0, 0, 0], 90, 70, 50, 30, E - 0.9, E + 0.6, 22);
  dir.follow(T0(6), (t, u) => { const k = ease.inOut(u); const a = E - 0.8 + 1.4 * k; return { pos: [Math.sin(a) * lerp(90, 62, k), lerp(10, 22, k), Math.cos(a) * lerp(90, 62, k)], look: [HX, 22, 0] }; });
  dir.follow(T0(7), (t, u) => { const a = E - 0.5 + 0.9 * u; return { pos: [30 + Math.sin(a) * 26, lerp(6, 9, u), 20 + Math.cos(a) * 26], look: [30, 4, 20] }; });
  dir.follow(T0(8), (t, u) => { const a = E + 0.6 - 1.2 * u; return { pos: [30 + Math.sin(a) * 24, lerp(9, 5, u), 20 + Math.cos(a) * 24], look: [30, 4, 20] }; });
  orb(T0(9), [0, 0, 0], 95, 80, 20, 30, E + 0.6, E - 0.2, 24);
  orb(T0(10), [0, 0, 0], 80, 64, 40, 28, E - 0.8, E + 0.5, 8);
  dir.follow(T0(11), (t, u) => { const a = E - 0.4 + 1.0 * u; return { pos: [8 + Math.sin(a) * 50, lerp(30, 20, u), Math.cos(a) * 50], look: [8, 12, 0] }; });
  orb(T0(12), [0, 0, 0], 110, 90, 20, 50, E + 0.9, E - 0.6, 26);
  dir.follow(T0(iG), (t, u) => { const a = E + 0.5 - 1.2 * u, r = lerp(30, 12, u); return { pos: [PERCH.x + Math.sin(a) * r, PERCH.y + lerp(12, 4, u), PERCH.z + Math.cos(a) * r], look: [PERCH.x - 2, PERCH.y + 0.8, PERCH.z] }; });
  orb(T0(iF), [0, 0, 0], 130, 100, 10, 40, E - 1.2, E + 0.4, 26);
  orb(T0(iT), [0, 0, 0], 120, 110, 30, 34, E + 0.5, E - 0.3, 34, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(iN), (t, u) => { const a = E + 1.2 - 2.8 * u; return { pos: [PERCH.x + Math.sin(a) * 9, PERCH.y + lerp(5, 2.5, u), PERCH.z + Math.cos(a) * 9], look: [PERCH.x, PERCH.y + 1.2, PERCH.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.4, T0(1) + 0.4, T0(3) + 0.8, T0(5) + 0.5, T0(6) + D(6) * 0.5, T0(7) + 0.5, T0(8) + 0.5, T0(10) + 0.6, T0(11) + 0.5, T0(12) + D(12) * 0.4, T0(iG) + D(iG) * 0.45, T0(iT) + 0.3, T0(iN) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 1.2, type: 'thud' }); sfx.push({ t: T0(6) + 0.3, type: 'whoosh' }); sfx.push({ t: T0(iF) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

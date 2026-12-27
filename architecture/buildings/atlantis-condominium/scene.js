// The Atlantis Condominium, Miami (Arquitectonica, 1982) — scene + shot list. One block per script sentence.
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
  const r0 = rng(84);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- site: Brickell Avenue in front (+z), Biscayne Bay behind (-z) ----------------
  kit.water(scene, [1600, 800], [0, 0.05, -450]);
  const lawn = kit.plane(scene, [1600, 860], 0x8fb062, [0, 0.1, 380]);
  kit.box(scene, [140, 0.2, 60], 0xd8d2c2, [0, 0.1, 0]);                 // podium plaza
  kit.box(scene, [1600, 0.2, 16], 0x55575c, [0, 0.12, 52]);               // Brickell Avenue
  for (let k = 0; k < 40; k++) kit.box(scene, [3, 0.05, 0.4], 0xffffff, [-780 + k * 40, 0.25, 52]);
  kit.city(scene, [-600, 210, 600, 760], { seed: 21, minH: 12, maxH: 90, cell: 26, fill: 0.55 });
  // neighbour towers along the bay
  [[-150, -30, 70], [-235, -20, 95], [160, -30, 60], [250, -24, 110]].forEach(([x, z, h]) => kit.box(scene, [44, h, 22], 0xe4e0d8, [x, 0, z - 8]));
  const palms = [];
  const leafM = kit.mat(0x3f8f3a), trunkM = kit.mat(0x8a6a4a);
  const palm = (parent, x, y, z, h) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const lean = (r0() - 0.5) * 0.25;
    kit.rod(g, [0, 0, 0], [lean * h, h, 0], 0.22 * h / 9, 0x8a6a4a);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + r0() * 0.3; const lf = new THREE.Mesh(new THREE.BoxGeometry(h * 0.42, 0.08, h * 0.09), leafM); lf.geometry.translate(h * 0.21, 0, 0); lf.position.set(lean * h, h, 0); lf.rotation.set(0, a, -0.45); lf.castShadow = true; g.add(lf); }
    palms.push(g); return g;
  };
  for (let k = 0; k < 18; k++) palm(scene, -150 + k * 18 + (r0() - 0.5) * 4, 0, 34 + (k % 2) * 4, 9 + r0() * 3);
  for (let k = 0; k < 8; k++) palm(scene, -70 + k * 20, 0, -30 - r0() * 8, 8 + r0() * 3);

  // ---------------- the tower ----------------
  const W = 66, H = 66, DZ = 12, HS = 11.3, HY = 40, HC = HY + HS / 2;   // 20 floors, 37-ft cube
  const gridTex = (glass, frame) => { const tx = cvTex(128, 128, g => { g.fillStyle = frame; g.fillRect(0, 0, 128, 128); g.fillStyle = glass; g.fillRect(12, 14, 104, 100); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(16, 18, 40, 30); }); tx.repeat.set(1 / 3.3, 1 / 3.3); tx.offset.set(0.5, 0); return tx; };
  const greyM = new THREE.MeshStandardMaterial({ map: gridTex('#7d8a94', '#c9cdd0'), roughness: 0.4, metalness: 0.2 });
  const blueM = new THREE.MeshStandardMaterial({ map: gridTex('#2f6fb8', '#f4f6f8'), roughness: 0.25, metalness: 0.25 });
  const sideM = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.8 });
  const outer = new THREE.Shape(); outer.moveTo(-W / 2, 0); outer.lineTo(W / 2, 0); outer.lineTo(W / 2, H); outer.lineTo(-W / 2, H); outer.lineTo(-W / 2, 0);
  const plainGeo = new THREE.ExtrudeGeometry(outer, { depth: DZ, bevelEnabled: false }); plainGeo.translate(0, 0, -DZ / 2);
  const holed = new THREE.Shape(); holed.moveTo(-W / 2, 0); holed.lineTo(W / 2, 0); holed.lineTo(W / 2, H); holed.lineTo(-W / 2, H); holed.lineTo(-W / 2, 0);
  const hp = new THREE.Path(); hp.moveTo(-HS / 2, HY); hp.lineTo(-HS / 2, HY + HS); hp.lineTo(HS / 2, HY + HS); hp.lineTo(HS / 2, HY); hp.lineTo(-HS / 2, HY); holed.holes.push(hp);
  const holeGeo = new THREE.ExtrudeGeometry(holed, { depth: DZ, bevelEnabled: false }); holeGeo.translate(0, 0, -DZ / 2);
  const slab = new THREE.Mesh(plainGeo, [greyM, sideM]); slab.castShadow = slab.receiveShadow = true; scene.add(slab);
  const tower = new THREE.Mesh(holeGeo, [greyM, sideM]); tower.castShadow = tower.receiveShadow = true; scene.add(tower); tower.visible = false;
  // the bitten-out cube
  const cubeGeo = new THREE.BoxGeometry(HS, HS, DZ);
  const bite = new THREE.Mesh(cubeGeo, greyM); bite.position.set(0, HC, 0); bite.castShadow = true; scene.add(bite); bite.visible = false;
  const cutLines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(HS + 0.3, HS + 0.3, DZ + 0.3)), new THREE.LineBasicMaterial({ color: 0xff3a2a })); cutLines.position.set(0, HC, 0); scene.add(cutLines); cutLines.visible = false;
  // curved bay side (bulges out later)
  const R = 90, HA = Math.asin((W / 2) / R), SAG = R - Math.sqrt(R * R - (W / 2) * (W / 2));
  const backTex = cvTex(512, 512, g => { g.fillStyle = '#3d5f80'; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 20; k++) { g.fillStyle = '#f4f2ee'; g.fillRect(0, k * 25.6, 512, 7); } for (let k = 0; k < 24; k++) { g.fillStyle = 'rgba(244,242,238,0.7)'; g.fillRect(k * 21.3, 0, 2, 512); }
    const u0 = (HA - Math.asin(HS / 2 / R)) / (2 * HA), u1 = 1 - u0; g.clearRect(u0 * 512, (1 - (HY + HS) / H) * 512, (u1 - u0) * 512, HS / H * 512); });
  backTex.wrapS = backTex.wrapT = THREE.ClampToEdgeWrapping;
  const back = new THREE.Group(); back.position.z = -DZ / 2; scene.add(back); back.scale.z = 0.001; back.visible = false;
  const skin = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true, Math.PI - HA, 2 * HA), new THREE.MeshStandardMaterial({ map: backTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5 }));
  skin.position.set(0, H / 2, R - SAG); skin.castShadow = true; back.add(skin);
  { const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); for (let i = 0; i <= 24; i++) { const x = -W / 2 + W * i / 24; sh.lineTo(x, -(R - SAG - Math.sqrt(R * R - x * x))); } sh.lineTo(-W / 2, 0);
    const cap = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), sideM); cap.position.y = H; back.add(cap); }
  { const zc = x => R - SAG - Math.sqrt(R * R - x * x), dd = -zc(HS / 2);
    kit.box(back, [HS, 0.3, dd], 0xf2efe8, [0, HY - 0.3, -dd / 2]); kit.box(back, [HS, 0.3, dd], 0xf2efe8, [0, HY + HS, -dd / 2]);
    for (const s of [-1, 1]) kit.box(back, [0.3, HS, dd], 0xf2efe8, [s * HS / 2, HY, -dd / 2]); }
  // red roof triangle + yellow side triangles
  const tri = (pts, depth, color) => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); pts.slice(1).forEach(p => sh.lineTo(...p)); sh.lineTo(...pts[0]); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); const m = new THREE.Mesh(g, kit.mat(color, { roughness: 0.6 })); m.castShadow = true; return m; };
  const redTri = new THREE.Group(); scene.add(redTri); redTri.position.set(25.5, H, 0); redTri.visible = false;
  { const m = tri([[-7.5, 0], [7.5, 0], [0, 11]], DZ, 0xe8322a); m.position.z = -DZ / 2; redTri.add(m); }
  const yellows = [];
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.position.set(-24 + k * 0.0, 26 + k * 3.3, DZ / 2); scene.add(g); g.visible = false; const m = tri([[-3, 0], [3, 0], [0, 3.1]], 3.4, 0xf5c518); g.add(m); yellows.push(g); }
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.position.set(-14, 16 + k * 3.3, DZ / 2); scene.add(g); g.visible = false; g.add(tri([[-3, 0], [3, 0], [0, 3.1]], 3.4, 0xf5c518)); yellows.push(g); }
  // sky court contents
  const court = new THREE.Group(); scene.add(court);
  const cPalm = palm(court, -2.6, HY, 2.2, 8.6); cPalm.visible = false;
  const tub = new THREE.Group(); court.add(tub); tub.position.set(-1.6, HY, -2.6); tub.visible = false;
  { const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.8, 24), kit.mat(0xf2efe8)); rim.position.y = 0.4; tub.add(rim);
    const wtr = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5fc8e8, emissive: 0x2a8ab0, emissiveIntensity: 0.5, roughness: 0.1 })); wtr.position.y = 0.82; tub.add(wtr); }
  const stair = new THREE.Group(); court.add(stair); stair.position.set(3.0, HY, 1.6); stair.visible = false;
  { class Helix extends THREE.Curve { getPoint(u, tgt = new THREE.Vector3()) { return tgt.set(1.6 * Math.cos(u * Math.PI * 6), u * (HS - 0.3), 1.6 * Math.sin(u * Math.PI * 6)); } }
    const redM = kit.mat(0xe8322a, { roughness: 0.5 });
    stair.add(new THREE.Mesh(new THREE.TubeGeometry(new Helix(), 160, 0.16, 6), redM));
    kit.rod(stair, [0, 0, 0], [0, HS, 0], 0.16, 0xe8322a);
    for (let k = 0; k < 30; k++) { const u = k / 30, a = u * Math.PI * 6; const st = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.5), redM); st.geometry.translate(0.8, 0, 0); st.position.y = u * (HS - 0.3); st.rotation.y = -a; stair.add(st); } }
  const yWall = (() => { const g = new THREE.PlaneGeometry(DZ, HS, 40, 1); g.rotateY(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, 0.5 * Math.sin(p.getZ(i) * 0.9)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.6, side: THREE.DoubleSide })); m.position.set(-HS / 2 + 0.75, HC, 0); return m; })();
  court.add(yWall); yWall.visible = false;
  // bridge beams over the hole
  const beamM = new THREE.MeshStandardMaterial({ color: 0xffd84a, emissive: 0xffb020, emissiveIntensity: 0.7 });
  const beams = new THREE.Group(); scene.add(beams); beams.visible = false;
  kit.box(beams, [HS + 8, 1.4, DZ + 0.4], 0, [0, HY + HS, 0], { material: beamM });
  for (const s of [-1, 1]) kit.box(beams, [1.4, HY + HS, DZ + 0.4], 0, [s * (HS / 2 + 0.8), 0, 0], { material: beamM });
  const downArr = new THREE.Group(); scene.add(downArr); downArr.visible = false;
  for (let k = 0; k < 3; k++) { const a = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 12), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); a.rotation.x = Math.PI; a.position.set(-3.5 + k * 3.5, HY + HS + 4, DZ / 2 + 3); downArr.add(a); }
  // 96 homes light up
  const homes = new THREE.Group(); scene.add(homes); homes.visible = false;
  { const hM = new THREE.MeshBasicMaterial({ color: 0xffe08a }); const cells = []; for (let f = 0; f < 20; f++) for (let c = 0; c < 20; c++) { const x = -W / 2 + 1.65 + c * 3.3, y = 1.65 + f * 3.3; if (Math.abs(x) < HS / 2 + 1 && y > HY - 1 && y < HY + HS + 1) continue; cells.push([x, y]); }
    for (let n = 0; n < 96; n++) { const i = Math.floor(r0() * cells.length); const [x, y] = cells.splice(i, 1)[0]; const q = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), hM); q.position.set(x, y, DZ / 2 + 0.06); q.userData.k = r0(); homes.add(q); } }
  // retro TV (1984 credits)
  const tv = new THREE.Group(); scene.add(tv); tv.position.set(68, 26, 34); tv.rotation.y = -0.45; tv.visible = false;
  kit.box(tv, [34, 26, 5], 0x3a2a22, [0, -13, 0]);
  const tvTex = cvTex(512, 384, g => { const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#2a1a5a'); gr.addColorStop(0.55, '#ff4fa0'); gr.addColorStop(1, '#ffb04a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#1a0f2a'; g.fillRect(190, 90, 130, 270); g.fillStyle = '#ff4fa0'; g.fillRect(238, 150, 34, 34); g.fillStyle = '#1a0f2a'; g.beginPath(); g.moveTo(275, 90); g.lineTo(320, 90); g.lineTo(298, 60); g.fill();
    g.strokeStyle = '#34f0d0'; g.lineWidth = 5; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(0, 300 + k * 16); g.lineTo(512, 300 + k * 16); g.stroke(); } g.font = '800 64px Poppins'; g.fillStyle = '#34f0d0'; g.textAlign = 'center'; g.fillText('1984', 256, 56); });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(29, 21), new THREE.MeshBasicMaterial({ map: tvTex })); screen.position.set(0, 0, 2.6); tv.add(screen);
  for (const s of [-1, 1]) kit.rod(tv, [s * 4, 13, 0], [s * 10, 22, 0], 0.3, 0x222222);

  // ---------------- people, Gus, labels ----------------
  const crowdG = new THREE.Group(); scene.add(crowdG);
  kit.crowd(crowdG, 14, [-30, 40, 30, 46], 0.2, 5);
  const archs = [kit.person(scene, [-6, 0.2, 30], 2.2), kit.person(scene, [-2, 0.2, 31], 2.2)];
  const aBub = kit.bubble(scene, "Let's build on the bay!", [-6, 5, 30], 3.6); aBub.visible = false;
  const walker = kit.person(scene, [6, 0.2, 44], 2.2);
  const wBub = kit.bubble(scene, 'Where did the water go?', [6, 5, 44], 3.4); wBub.visible = false;
  const lblBay = kit.label(scene, 'BISCAYNE BAY', [0, 10, -70], 9, { color: '#bfe8ff' }); lblBay.visible = false;
  const lbl20 = kit.label(scene, '20 STORIES', [0, H + 10, 8], 8, { color: '#ffd84a' }); lbl20.visible = false;
  const lblWall = kit.label(scene, 'GIANT WALL', [0, 30, 14], 6, { color: '#ff4a2e', stroke: '#ffffff' }); lblWall.visible = false;
  const lbl37 = kit.label(scene, '37 FT CUBE', [0, HY + HS + 5, 12], 6, { color: '#ffd84a' }); lbl37.visible = false;
  const lblHold = kit.label(scene, 'HOLDING UP WHAT?', [0, HY + HS + 10, 12], 5, { color: '#ff4a2e', stroke: '#ffffff' }); lblHold.visible = false;
  const lblBridge = kit.label(scene, 'BRIDGE', [0, HY + HS + 5, 12], 6, { color: '#ffd84a' }); lblBridge.visible = false;
  const lblCourt = kit.label(scene, 'SKY COURT', [0, HY - 3.5, 12], 5, { color: '#ffffff' }); lblCourt.visible = false;
  const lblPalm = kit.label(scene, 'PALM', [-3.5, HY + 9.2, 8], 1.4, { color: '#ffffff' }); lblPalm.visible = false;
  const lblTub = kit.label(scene, 'HOT TUB', [-2, HY + 2.6, 8], 1.4, { color: '#bfe8ff' }); lblTub.visible = false;
  const lblStair = kit.label(scene, 'RED STAIR', [3.2, HY + 6, 8], 1.4, { color: '#ffd84a' }); lblStair.visible = false;
  const lblShip = kit.label(scene, 'CURVED LIKE A SHIP', [0, H + 8, -20], 6.4, { color: '#bfe8ff' }); lblShip.visible = false;
  const lblVice = kit.label(scene, 'OPENING CREDITS', [68, 44, 34], 5, { color: '#34f0d0' }); lblVice.visible = false;
  const lbl96 = kit.label(scene, '96 HOMES', [0, H + 9, 8], 9, { color: '#ffd84a' }); lbl96.visible = false;
  const lblHole = kit.label(scene, 'MIAMI\'S FAMOUS HOLE', [0, H + 22, 0], 10, { color: '#ffd84a' }); lblHole.visible = false;
  const title = kit.label(scene, 'THE ATLANTIS', [0, H + 24, 0], 10); title.visible = false;
  const sub = kit.label(scene, 'ARQUITECTONICA · 1982', [0, H + 16, 0], 5.4, { color: '#ffd84a' }); sub.visible = false;
  const gus = kit.pigeon(scene, 0.75); gus.visible = false;
  const PERCH = V(-1.6, HY + 0.85, -2.6);
  const gBub = kit.bubble(scene, 'Hot tub is mine!', [0, 0, 0], 1.8); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.8));
    show(aBub, t, T0(0) + 0.8, T0(1)); show(lblBay, t, T0(0) + 1.6, T0(1));
    archs.forEach(a => (a.visible = t < T0(5)));
    // S1 the plain slab rises out of the ground
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.2, 1.6, ease.out);
    slab.visible = t >= T0(1) && t < T0(5) + 0.5; slab.scale.y = Math.max(0.001, rise);
    show(lbl20, t, T0(1) + 1.6, T0(2));
    vis(walker, t, T0(3), T0(4)); show(wBub, t, T0(3) + 0.8, T0(4)); show(lblWall, t, T0(3) + 0.4, T0(4));
    // S5 cut lines, then the bite flies out the back
    show(cutLines, t, T0(4) + 0.2, T0(5) + 0.6);
    tower.visible = t >= T0(5) + 0.5;
    const fly = prog(t, T0(5) + 0.5, 1.8, ease.in);
    bite.visible = t >= T0(5) + 0.5 && fly < 1; if (bite.visible) { bite.position.set(0, HC - fly * fly * 30, -fly * 70); bite.rotation.set(fly * 3, fly * 2, 0); }
    show(lbl37, t, T0(5) + 0.8, T0(7));
    // S7 the top sags + arrows; S8 beams
    const sag = t >= T0(7) && t < T0(8) + 0.4 ? Math.sin((t - T0(7)) * 9) * 0.25 * (1 - prog(t, T0(8), 0.4)) : 0;
    tower.position.y = sag;
    vis(downArr, t, T0(7) + 0.4, T0(8)); downArr.children.forEach((a, k) => (a.position.y = HY + HS + 4 + Math.abs(Math.sin(t * 6 + k)) * 2));
    show(lblHold, t, T0(7) + 0.6, T0(8));
    show(beams, t, T0(8) + 0.2, T0(9)); beamM.emissiveIntensity = 0.5 + 0.3 * Math.sin(t * 8);
    show(lblBridge, t, T0(8) + 0.5, T0(9)); show(lblCourt, t, T0(8) + D(8) * 0.6, T0(10));
    // S9 sky court contents pop in
    const ct = T0(9); [[cPalm, 0.3], [tub, 1.2], [stair, 2.2], [yWall, 3.2]].forEach(([o, d]) => { o.visible = t >= ct + d; if (o.visible) pop(o, t, ct + d, 0.6); });
    show(lblPalm, t, ct + 0.5, T0(10)); show(lblTub, t, ct + 1.4, T0(10)); show(lblStair, t, ct + 2.4, T0(10));
    // S11 colours
    const colOn = t >= T0(11) + 0.4;
    tower.material[0] = colOn ? blueM : greyM;
    show(redTri, t, T0(11) + D(11) * 0.4, 1e9);
    yellows.forEach((y, k) => show(y, t, T0(11) + D(11) * 0.62 + k * 0.12, 1e9));
    // S12 bulge
    back.visible = t >= T0(12); back.scale.z = Math.max(0.001, prog(t, T0(12) + 0.3, 1.4, ease.back));
    show(lblShip, t, T0(12) + 0.8, T0(13));
    // S13 TV
    show(tv, t, T0(13) + 0.2, T0(14)); show(lblVice, t, T0(13) + 1.0, T0(14));
    // S14 96 homes
    homes.visible = t >= T0(14) && t < T0(16);
    homes.children.forEach(q => (q.visible = t >= T0(14) + 0.3 + q.userData.k * (D(14) - 0.8)));
    show(lbl96, t, T0(14) + 0.5, T0(15));
    // S15 Gus
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const k = prog(t, T0(15), D(15) * 0.55, ease.out); gus.position.copy(PERCH).add(V((1 - k) * 4, (1 - k) * 10, (1 - k) * 22)); gus.rotation.set(0, 1.2 + (1 - k) * 0.6, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, 1.2 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.4, gus.position.z + 1); show(gBub, t, T0(15) + D(15) * 0.55, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.4, gus.position.z + 1); show(next, t, T0(18) + 0.3, 1e9);
    show(lblHole, t, T0(16) + 0.6, T0(17));
    show(title, t, T0(17) + 0.3, T0(18)); show(sub, t, T0(17) + 0.8, T0(18));
    palms.forEach((p, k) => (p.rotation.z = Math.sin(t * 1.4 + k) * 0.03));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.1)); return { pos: [lerp(-120, -24, k), lerp(70, 12, k), lerp(-220, 64, k)], look: [lerp(0, -4, k), lerp(0, 8, k), lerp(-60, 22, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 12, height2: 34, a0: -0.2, a1: -1.1, lookY: 32 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(70, 18, u), lerp(5, 14, u), lerp(140, 84, u)], look: [0, 30, 0] }))
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(30, -10, k), lerp(3, 7, k), lerp(70, 84, k)], look: [lerp(10, 0, k), lerp(10, 36, k), 0] }; })
    .follow(T0(4), (t, u) => { const a = -0.8 + 1.2 * u; return { pos: [Math.sin(a) * 120, lerp(80, 55, u), Math.cos(a) * 120], look: [0, HC - 8, 0] }; })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 125, radius2: 80, height: 34, height2: 52, a0: 1.0, a1: -0.9, lookY: HC - 6 }, push: 0 })
    .follow(T0(6), (t, u) => ({ pos: [lerp(-6, 4, u), lerp(HC - 6, HC + 2, u), lerp(70, 40, u)], look: [0, HC + 2, -50] }))
    .add({ t0: T0(7), orbit: { center: [0, HC, 0], radius: 80, radius2: 62, height: 18, height2: 4, a0: -0.9, a1: 0.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 20, height2: 50, a0: 0.7, a1: -0.5, lookY: HC - 6 }, push: 0 })
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(14, -6, k), lerp(HC + 4, HC - 1, k), lerp(34, 20, k)], look: [0, HC - 1, 0] }; })
    .follow(T0(10), (t, u) => ({ pos: [lerp(100, 30, u), lerp(12, 32, u), lerp(130, 100, u)], look: [0, 36, 0] }))
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 140, radius2: 110, height: 20, height2: 46, a0: -0.7, a1: 0.6, lookY: 40 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 130, radius2: 100, height: 30, height2: 50, a0: 1.9, a1: 3.4, lookY: 34 }, push: 0 })
    .follow(T0(13), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(110, 40, k), lerp(26, 30, k), lerp(110, 140, k)], look: [lerp(68, 24, k), lerp(16, 30, k), lerp(34, 10, k)] }; })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 125, radius2: 110, height: 8, height2: 26, a0: 0.5, a1: -0.4, lookY: 36 }, push: 0 })
    .follow(T0(15), (t, u) => { const k = ease.out(u); return { pos: [lerp(12, 4, k), lerp(HC + 10, HY + 4, k), lerp(46, 13, k)], look: [PERCH.x, PERCH.y + 0.5, PERCH.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 170, radius2: 125, height: 10, height2: 46, a0: -1.0, a1: 0.7, lookY: 42 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 140, radius2: 130, height: 30, height2: 36, a0: 0.3, a1: -0.5, lookY: 50 }, ease: ease.inOut, push: 0, drift: 0 })
    .follow(T0(18), (t, u) => { return { pos: [lerp(4.5, -4.5, u), PERCH.y + lerp(5, 2.4, u), lerp(16, 8, u)], look: [PERCH.x, PERCH.y + 0.7, PERCH.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.8, T0(1) + 1.6, T0(3) + 0.4, T0(5) + 0.8, T0(7) + 0.6, T0(8) + 0.5, T0(9) + 0.3, T0(9) + 1.2, T0(9) + 2.2, T0(9) + 3.2, T0(11) + D(11) * 0.4, T0(11) + D(11) * 0.62, T0(12) + 0.8, T0(13) + 1.0, T0(14) + 0.5, T0(15) + D(15) * 0.55, T0(16) + 0.6, T0(17) + 0.3, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }); sfx.push({ t: T0(5) + 0.5, type: 'thud' });
  sfx.push({ t: T0(8) + 0.3, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

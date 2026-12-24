// Gate of the Orient (Gate to the East), Suzhou — RMJM, 2016 — scene + shot list.
// Scale: 1 unit ≈ 3 m, so the 301.8 m gate is 100 units tall. The old street runs along world X, the lake lies east (+X).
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
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };
  const r0 = rng(31);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const H = 100, DEP = 18;

  // ---------------- ground, old street, lake ----------------
  const groundM = new THREE.MeshStandardMaterial({ color: 0xcfd3c6, roughness: 0.95, transparent: true, opacity: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(645, 900), groundM); ground.rotation.x = -Math.PI / 2; ground.position.set(-277.5, 0, 0); ground.receiveShadow = true; scene.add(ground);
  const streetM = new THREE.MeshStandardMaterial({ color: 0x5a5d62, roughness: 0.9, transparent: true, opacity: 1 });
  const street = new THREE.Mesh(new THREE.BoxGeometry(645, 0.2, 12), streetM); street.position.set(-277.5, 0.1, 0); street.receiveShadow = true; scene.add(street);
  const lake = kit.water(scene, [700, 900], [395, -0.6, 0]);
  kit.box(scene, [3, 1.2, 900], 0xb8b2a4, [45, 0, 0]);
  // old Suzhou: low white walls and grey roofs either side of the street
  const roofM = kit.mat(0x6a707a), wallM = kit.mat(0xf2f0ea);
  const gable = (w, d) => { const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.6, 0); sh.lineTo(d / 2 + 0.6, 0); sh.lineTo(0, 2.6); sh.lineTo(-d / 2 - 0.6, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: w + 1, bevelEnabled: false }); g.translate(0, 0, -(w + 1) / 2); g.rotateY(Math.PI / 2); return g; };
  for (let side of [-1, 1]) for (let k = 0; k < 26; k++) {
    const x = -70 - k * 13 - r0() * 3, z = side * (14 + r0() * 4), w = 10 + r0() * 2, d = 8 + r0() * 4;
    kit.box(scene, [w, 4, d], 0, [x, 0, z], { material: wallM });
    const roof = new THREE.Mesh(gable(w, d), roofM); roof.position.set(x, 4, z); roof.castShadow = true; scene.add(roof);
    if (k % 3 === 0) kit.tree(scene, [x + 6, 0, side * 9], 1.2);
    // second row
    kit.box(scene, [w, 3 + r0() * 3, d], 0, [x - 4, 0, side * (30 + r0() * 10)], { material: wallM });
  }
  kit.city(scene, [-600, 60, -60, 400], { seed: 5, minH: 3, maxH: 8, cell: 16, fill: 0.7 });
  kit.city(scene, [-600, -400, -60, -60], { seed: 6, minH: 3, maxH: 8, cell: 16, fill: 0.7 });
  // modern CBD far to the sides
  for (const side of [-1, 1]) for (let k = 0; k < 6; k++) kit.box(scene, [16, 30 + r0() * 40, 16], [0xd8dde2, 0xc4ccd4, 0xe4e0d8][k % 3], [-40 + k * 14, 0, side * (230 + r0() * 50)]);

  // ---------------- facade textures ----------------
  const facade = cvTex(64, 64, g => { g.fillStyle = '#6f8494'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d6dce0'; g.fillRect(0, 0, 64, 6); g.fillRect(0, 0, 5, 64); g.fillStyle = '#8fa4b4'; g.fillRect(8, 10, 22, 50); });
  facade.repeat.set(1 / 2.4, 1 / 2);
  const lit = cvTex(64, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd890'; g.fillRect(8, 10, 22, 50); g.fillRect(36, 10, 20, 50); });
  lit.repeat.copy(facade.repeat);
  const gateM = new THREE.MeshStandardMaterial({ map: facade, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3, metalness: 0.35 });
  const sideM = kit.mat(0xd6dce0, { unique: true });

  // ---------------- S1 the plain tower ----------------
  const towerTex = facade.clone(); towerTex.repeat.set(12, 50); towerTex.needsUpdate = true;
  const towerM = new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.3, metalness: 0.35, transparent: true, opacity: 1 });
  const tower = new THREE.Group(); scene.add(tower); tower.visible = false;
  const halves = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(DEP, H, 15), towerM); m.position.set(0, H / 2, s * 7.5); m.castShadow = true; tower.add(m); return m; });

  // ---------------- the gate: two legs that meet at the top ----------------
  const gate = new THREE.Group(); scene.add(gate); gate.rotation.y = Math.PI / 2; gate.visible = false;
  const legShape = s => { // s = -1 left, +1 right (local x)
    const sh = new THREE.Shape();
    sh.moveTo(s * 25, 0);
    sh.quadraticCurveTo(s * 24, 72, s * 12, H);
    sh.lineTo(0, H);
    sh.lineTo(0, 84);
    sh.quadraticCurveTo(s * 7, 62, s * 6.5, 0);
    sh.lineTo(s * 25, 0);
    return sh;
  };
  const legs = [-1, 1].map(s => {
    const geo = new THREE.ExtrudeGeometry(legShape(s), { depth: DEP, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1, bevelSegments: 3, curveSegments: 24 });
    geo.translate(0, 0, -DEP / 2);
    const piv = new THREE.Group(); gate.add(piv);
    const m = new THREE.Mesh(geo, [gateM, sideM]); m.castShadow = true; m.receiveShadow = true; piv.add(m);
    return piv;
  });
  // crown fins on top and a glowing seam where the legs meet
  const crown = new THREE.Group(); gate.add(crown);
  kit.box(crown, [24, 1.4, DEP + 2], 0xe6eaee, [0, H, 0]);
  for (let k = -3; k <= 3; k++) kit.box(crown, [0.5, 3, DEP + 2], 0xd6dce0, [k * 3.6, H + 1.4, 0]);
  // sky garden on the top floor
  const garden = new THREE.Group(); crown.add(garden); garden.visible = false;
  kit.box(garden, [22, 0.4, DEP], 0x6fae5a, [0, H + 1.5, 0]);
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 24), new THREE.MeshStandardMaterial({ color: 0x4aa0c8, roughness: 0.1 })); pond.position.set(-4, H + 1.9, 2); garden.add(pond);
  for (const [x, z] of [[4, -4], [7, 3], [-8, -5], [1, 6]]) kit.tree(garden, [x, H + 1.7, z], 0.7);
  { const pav = new THREE.Group(); pav.position.set(5, H + 1.7, -1); garden.add(pav); for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) kit.box(pav, [0.3, 2.4, 0.3], 0xb03028, [x, 0, z]); const rf = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), kit.mat(0x3a3e46)); rf.rotation.y = Math.PI / 4; rf.position.y = 3; pav.add(rf); }
  const glassTop = new THREE.Mesh(new THREE.BoxGeometry(23, 4.6, DEP + 0.6), new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.25, roughness: 0.05 })); glassTop.position.set(0, H + 3.8, 0); garden.add(glassTop);

  // pants details (on the street-facing side: local z = -DEP/2)
  const pants = new THREE.Group(); gate.add(pants); pants.visible = false;
  const FZ = -DEP / 2 - 1.4;
  kit.box(pants, [25.5, 3.2, DEP + 3.4], 0x5a3a22, [0, 94.5, 0]);
  kit.box(pants, [4, 4.4, 0.8], 0xe8c040, [0, 93.9, FZ - 0.4]);
  kit.box(pants, [2, 2.2, 0.9], 0x5a3a22, [0, 95, FZ - 0.5]);
  for (const s of [-1, 1]) {
    for (const x of [s * 4.5, s * 11]) kit.box(pants, [1, 3.6, DEP + 3.6], 0x5a3a22, [x, 94.2, 0]); // belt loops
    const pts = [V(s * 4, 90, FZ), V(s * 6, 83, FZ), V(s * 11, 80, FZ), V(s * 15, 88, FZ)];
    for (let k = 0; k < 3; k++) kit.rod(pants, pts[k].toArray(), pts[k + 1].toArray(), 0.6, 0xe8c040);
    // crease down each leg
    for (let k = 0; k < 10; k++) { const y0 = 80 - k * 8, y1 = y0 - 8; const x0 = s * lerp(16, 16, k / 10); kit.rod(pants, [s * (15 + k * 0.05), y0, FZ], [s * (15.5 + k * 0.05), y1, FZ], 0.45, 0xe8c040); void x0; }
    // cuffs
    kit.box(pants, [19, 3, DEP + 3.2], 0x4a5a70, [s * 15.8, 0, 0]);
  }
  // gate.rotation.y = 90° maps local (x,y,z) -> world (z,y,-x): the left-leg pocket on the street side
  const PERCH = V(FZ - 0.6, 89.2, 9);
  kit.box(pants, [6, 0.5, 1.6], 0x2a3a50, [-9, 88.8, FZ - 0.4]); // pocket lip Gus can stand on

  // ---------------- view axis ----------------
  const axisG = new THREE.Group(); scene.add(axisG); axisG.visible = false;
  const axisM = new THREE.MeshBasicMaterial({ color: 0xffd84a });
  for (let k = 0; k < 40; k++) { const x0 = -340 + k * 11; const m = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 1.2), axisM); m.position.set(x0, 3, 0); axisG.add(m); m.userData.x = x0; }
  const blockX = new THREE.Group(); scene.add(blockX); blockX.visible = false;
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 1.6), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); b.rotation.x = s * Math.PI / 4; b.position.set(-11, 12, 0); blockX.add(b); }

  // ---------------- S6 traditional gates ----------------
  const paifang = new THREE.Group(); scene.add(paifang); paifang.position.set(-58, 0, 0); paifang.visible = false;
  for (const z of [-7, 7]) kit.box(paifang, [1.2, 12, 1.2], 0xb03028, [0, 0, z]);
  kit.box(paifang, [1.4, 1.2, 18], 0xb03028, [0, 9.5, 0]);
  kit.box(paifang, [3, 1, 22], 0x3a3e46, [0, 12, 0]); kit.box(paifang, [1.4, 0.8, 12], 0xb03028, [0, 13, 0]); kit.box(paifang, [2.4, 0.8, 14], 0x3a3e46, [0, 13.8, 0]);
  const moon = new THREE.Group(); scene.add(moon); moon.position.set(-58, 0, -22); moon.visible = false;
  { const sh = new THREE.Shape(); sh.moveTo(-8, 0); sh.lineTo(8, 0); sh.lineTo(8, 12); sh.lineTo(-8, 12); sh.lineTo(-8, 0); const hole = new THREE.Path(); hole.absarc(0, 6.2, 4.6, 0, Math.PI * 2, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 32 }); const m = new THREE.Mesh(geo, kit.mat(0xf6f4ee)); m.rotation.y = Math.PI / 2; m.castShadow = true; moon.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 17), kit.mat(0x3a3e46)); cap.position.set(-0.6, 12.4, 0); moon.add(cap); }
  const lblGardenGate = kit.label(scene, 'GARDEN GATE', [-58, 18, -22], 4, { color: '#ffffff' }); lblGardenGate.visible = false;
  const lblCityGate = kit.label(scene, 'CITY GATE', [-58, 19, 6], 4, { color: '#ffd84a' }); lblCityGate.visible = false;

  // ---------------- underground station ----------------
  const under = new THREE.Group(); scene.add(under); under.visible = false;
  const tubeM = new THREE.MeshStandardMaterial({ color: 0x8a96a4, transparent: true, opacity: 0.55, roughness: 0.5 });
  const tunnelA = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 300, 16, 1, true), tubeM); tunnelA.rotation.z = Math.PI / 2; tunnelA.position.set(-60, -9, -4); under.add(tunnelA);
  const tunnelB = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 300, 16, 1, true), tubeM); tunnelB.rotation.x = Math.PI / 2; tunnelB.position.set(-2, -16, 0); under.add(tunnelB);
  kit.box(under, [30, 7, 56], 0xe6d6a0, [-2, -14, 0], { material: new THREE.MeshStandardMaterial({ color: 0xf2d27a, transparent: true, opacity: 0.6 }) });
  const trains = [];
  const mkTrain = (col, axis) => { const g = new THREE.Group(); under.add(g); for (let k = 0; k < 4; k++) { const c = kit.box(g, axis === 'x' ? [9, 3.4, 3.4] : [3.4, 3.4, 9], col, axis === 'x' ? [k * 9.6, -1.7, 0] : [0, -1.7, k * 9.6]); c.castShadow = false; } trains.push({ g, axis }); return g; };
  mkTrain(0xe04a3a, 'x'); mkTrain(0x3a6ab0, 'z');
  const lblStation = kit.label(scene, 'SUBWAY INTERCHANGE', [-2, 8, 30], 9, { color: '#ffd84a' }); lblStation.visible = false;

  // ---------------- labels ----------------
  const lblOne = kit.label(scene, 'ONE BIG TOWER', [0, H + 14, 0], 13, { color: '#ffffff' }); lblOne.visible = false;
  const lblBlock = kit.label(scene, 'VIEW BLOCKED', [-14, 36, 0], 14, { color: '#ff4a2e', stroke: '#ffffff' }); lblBlock.visible = false;
  const lblLake = kit.label(scene, 'JINJI LAKE', [120, 14, -60], 16, { color: '#ffffff', stroke: '#2a6a9a' }); lblLake.visible = false;
  const lblSplit = kit.label(scene, 'SPLIT IT!', [0, H + 16, 0], 15, { color: '#ffd84a' }); lblSplit.visible = false;
  const lblWobble = kit.label(scene, 'WOBBLE', [0, H + 16, 0], 15, { color: '#ff4a2e', stroke: '#ffffff' }); lblWobble.visible = false;
  const lblLock = kit.label(scene, 'LOCKED AT THE TOP', [0, H + 18, 0], 8, { color: '#ffd84a' }); lblLock.visible = false;
  const lblGarden = kit.label(scene, 'SKY GARDEN', [0, H + 11, 0], 5, { color: '#ffffff', stroke: '#3a8a3a' }); lblGarden.visible = false;
  const lblTrains = kit.label(scene, 'TRAINS?', [0, 40, 0], 15, { color: '#ff4a2e', stroke: '#ffffff' }); lblTrains.visible = false;
  const uses = [['SHOPS', 12, 1], ['OFFICES', 40, 1], ['HOTEL', 62, -1], ['APARTMENTS', 84, -1]].map(([s, y, side]) => { const l = kit.label(scene, s, [-14, y, side * 20], 10, { color: ['#ffd84a', '#ffffff', '#ff9a4a', '#7ad0ff'][Math.round(y) % 4] }); l.visible = false; return l; });
  const lblPants = kit.label(scene, 'GIANT TROUSERS?!', [0, H + 16, 0], 14, { color: '#ff4a2e', stroke: '#ffffff' }); lblPants.visible = false;
  const lbl990 = kit.label(scene, '990 FT', [20, 66, 34], 18, { color: '#ffd84a' }); lbl990.visible = false;
  const lbl2016 = kit.label(scene, 'FINISHED 2016', [20, 50, 34], 10, { color: '#ffffff' }); lbl2016.visible = false;
  const title = kit.label(scene, 'GATE OF THE ORIENT', [0, H + 26, 0], 14); title.visible = false;
  const sub = kit.label(scene, 'RMJM · SUZHOU · 2016', [0, H + 14, 0], 7, { color: '#ffd84a' }); sub.visible = false;
  const crowdG = new THREE.Group(); scene.add(crowdG); crowdG.visible = false; kit.crowd(crowdG, 30, [-60, -16, -20, 16], 0, 9);
  const nicePants = kit.bubble(scene, 'Nice pants!', [-40, 8, 10], 6); nicePants.visible = false;
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const gBub = kit.bubble(scene, 'Any crumbs in here?', [0, 0, 0], 1.6); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0xf2b632].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, Math.PI / 2); g.userData.d = k * 7; g.userData.lane = k % 2 ? 2.6 : -2.6; return g; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  const iG = N - 4, iF = N - 3, iT = N - 2, iN = N - 1;
  on(t => {
    setGolden(prog(t, T0(iF) - 0.3, 1.8));
    gateM.emissiveIntensity = 0.9 * prog(t, T0(iF) + 0.4, 2);
    { const dn = t >= T0(12) && t < T0(iF) ? prog(t, T0(12) + D(12) * 0.35, 0.8) : 0; gateM.color.setRGB(1 - 0.55 * dn, 1 - 0.35 * dn, 1); }
    const teaser = t < T0(1) - 0.15;
    // cars always drive down the old street, through the gate
    cars.forEach(c => { const x = ((t * 14 + c.userData.d * 20) % 360) - 300; c.position.set(c.userData.lane > 0 ? x : -x - 240, 0.2, c.userData.lane); c.rotation.y = c.userData.lane > 0 ? 0 : Math.PI; });
    // S1 plain tower, S3 it blocks, S5 it splits
    tower.visible = !teaser && t < T0(5) + D(5) * 0.45;
    if (tower.visible) { pop(tower, t, T0(1), 0.6); const sp = prog(t, T0(5) + 0.2, D(5) * 0.3, ease.inOut); halves.forEach((h, k) => (h.position.z = (k ? 1 : -1) * (7.5 + sp * 8))); towerM.opacity = 1 - prog(t, T0(5) + D(5) * 0.35, 0.3); }
    show(lblOne, t, T0(1) + 0.4, T0(2) + 0.6);
    axisG.visible = t >= T0(3) && t < T0(7);
    if (axisG.visible) { const grow = prog(t, T0(3) + 0.2, 1.2); const open = t >= T0(5) + D(5) * 0.5; axisG.children.forEach(m => { const x = m.userData.x; m.visible = x < -340 + grow * 460 && (open || x < -12); }); axisM.color.set(open ? 0x6ae06a : 0xffd84a); }
    vis(blockX, t, T0(3) + 1.3, T0(5)); show(lblBlock, t, T0(3) + 1.4, T0(4)); show(lblLake, t, T0(3) + 0.4, T0(3) + 1.3);
    // the gate
    gate.visible = teaser || t >= T0(5) + D(5) * 0.4;
    if (gate.visible && !teaser) pop(gate, t, T0(5) + D(5) * 0.4, 0.6); else gate.scale.setScalar(1);
    show(lblSplit, t, T0(5) + 0.3, T0(6));
    show(paifang, t, T0(6) + 0.2, T0(7)); show(moon, t, T0(6) + 0.5, T0(7));
    show(lblCityGate, t, T0(6) + 0.6, T0(7)); show(lblGardenGate, t, T0(6) + 0.9, T0(7));
    // S7 the legs wobble apart, S8 they lock
    const apart = t >= T0(7) && t < T0(9) ? 1 - prog(t, T0(8) + 0.2, D(8) * 0.4, ease.inOut) : 0;
    legs.forEach((p, k) => { const s = k ? 1 : -1; p.position.x = s * 5 * apart; p.rotation.z = apart * Math.sin(t * 5 + k * 1.7) * 0.035; });
    crown.visible = apart < 0.05; crown.position.y = 24 * (1 - prog(t, T0(8) + D(8) * 0.35, 0.5, ease.out)) * (t >= T0(7) && t < T0(9) ? 1 : 0);
    show(lblWobble, t, T0(7) + 0.3, T0(8)); show(lblLock, t, T0(8) + D(8) * 0.4, T0(8) + D(8) * 0.72);
    garden.visible = t >= T0(8) + D(8) * 0.55; show(lblGarden, t, T0(8) + D(8) * 0.62, T0(9));
    // S9-10 the trains underneath
    const xr = t >= T0(9) + 0.2 && t < T0(11) ? prog(t, T0(9) + 0.2, 0.8) : 0;
    groundM.opacity = 1 - 0.72 * xr; streetM.opacity = 1 - 0.72 * xr; groundM.depthWrite = streetM.depthWrite = xr < 0.05;
    under.visible = xr > 0.02;
    trains.forEach((tr, k) => { const u = ((t - T0(9)) * 18 + k * 60) % 220 - 110; if (tr.axis === 'x') tr.g.position.set(u - 60, -9, -4); else tr.g.position.set(-2, -16, u); });
    show(lblTrains, t, T0(9) + 0.2, T0(10)); show(lblStation, t, T0(10) + 0.6, T0(11));
    // S11 uses
    uses.forEach((l, k) => show(l, t, T0(11) + 0.3 + k * D(11) * 0.18, T0(12)));
    // S12 pants
    pants.visible = t >= T0(12) + D(12) * 0.35; if (pants.visible) pop(pants, t, T0(12) + D(12) * 0.35, 0.6);
    show(lblPants, t, T0(12) + D(12) * 0.45, T0(13)); vis(crowdG, t, T0(12), T0(iF)); show(nicePants, t, T0(12) + D(12) * 0.7, T0(13));
    // Gus
    let gOn = false;
    if (t >= T0(iG) && t < T0(iF)) { gOn = true; const k = prog(t, T0(iG), D(iG) * 0.5, ease.out); gus.position.copy(PERCH).add(V(-(1 - k) * 14, (1 - k) * 6, (1 - k) * 10)); gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(iN) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x - 1, gus.position.y + 2.4, gus.position.z); show(gBub, t, T0(iG) + D(iG) * 0.5, T0(iF));
    next.position.set(gus.position.x - 1, gus.position.y + 2.4, gus.position.z); show(next, t, T0(iN) + 0.3, 1e9);
    show(lbl990, t, T0(iF) + D(iF) * 0.3, T0(iT)); show(lbl2016, t, T0(iF) + D(iF) * 0.55, T0(iT));
    show(title, t, T0(iT) + 0.3, T0(iN)); show(sub, t, T0(iT) + 0.8, T0(iN));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  const HALF = -Math.PI / 2; // the street side
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); return { pos: [lerp(-300, -70, k), lerp(8, 26, k), lerp(0, 20, k)], look: [0, lerp(40, 54, k), 0] }; });
  orb(T0(1), [0, 0, 0], 120, 95, 20, 60, HALF - 1.4, HALF + 0.8, 50);
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(-140, -60, u), lerp(5, 9, u), lerp(3, -2, u)], look: [0, 50, 0] }));
  orb(T0(3), [-60, 0, 0], 170, 120, 90, 50, HALF - 0.9, HALF + 0.7, 10);
  orb(T0(4), [0, 0, 0], 130, 100, 70, 40, HALF + 1.0, HALF - 0.6, 50);
  orb(T0(5), [0, 0, 0], 140, 105, 25, 45, HALF - 1.0, HALF + 0.9, 48);
  dir.follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-112, -90, k), lerp(9, 13, k), lerp(-4, 4, k)], look: [lerp(-50, 0, k), lerp(12, 44, k), lerp(-10, 0, k)] }; });
  orb(T0(7), [0, 0, 0], 120, 100, 30, 70, HALF + 0.9, HALF - 0.9, 55);
  dir.follow(T0(8), (t, u) => { const k = ease.inOut(u); const a = HALF - 1.2 + 2.0 * k, r = lerp(90, 60, k); return { pos: [Math.sin(a) * r, lerp(80, 118, k), Math.cos(a) * r], look: [0, lerp(80, 96, k), 0] }; });
  dir.follow(T0(9), (t, u) => { const k = ease.out(u); return { pos: [lerp(-120, -80, k), lerp(60, 20, k), lerp(-90, -50, k)], look: [0, lerp(30, 4, k), 0] }; });
  orb(T0(10), [-10, 0, 0], 110, 80, 55, 35, HALF - 1.2, HALF + 0.3, -8);
  orb(T0(11), [0, 0, 0], 110, 85, 20, 70, HALF - 1.3, HALF + 1.0, 48);
  orb(T0(12), [0, 0, 0], 125, 95, 20, 70, HALF + 1.2, HALF - 0.9, 58);
  dir.follow(T0(iG), (t, u) => { const a = 0.5 - 1.0 * u, r = lerp(22, 9, u); return { pos: [PERCH.x - Math.cos(a) * r, PERCH.y + lerp(6, 2.4, u), PERCH.z + Math.sin(a) * r], look: [PERCH.x, PERCH.y + 0.8, PERCH.z] }; });
  orb(T0(iF), [0, 0, 0], 150, 110, 10, 50, 1.6, -0.4, 52);
  orb(T0(iT), [0, 0, 0], 150, 130, 25, 35, 2.2, 1.0, 62, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(iN), (t, u) => { const a = 0.8 - 1.6 * u; return { pos: [PERCH.x - Math.cos(a) * 9, PERCH.y + 2.6, PERCH.z + Math.sin(a) * 9], look: [PERCH.x, PERCH.y + 1.2, PERCH.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(3) + 1.4, T0(5) + 0.3, T0(6) + 0.6, T0(7) + 0.3, T0(9) + 0.2, T0(10) + 0.6, T0(11) + 0.4, T0(12) + D(12) * 0.45, T0(iG) + D(iG) * 0.5, T0(iT) + 0.3, T0(iN) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.1, type: 'thud' }); sfx.push({ t: T0(8) + D(8) * 0.4, type: 'thud' });
  sfx.push({ t: T0(5) + D(5) * 0.5, type: 'ding' }); sfx.push({ t: T0(iF) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Coral Castle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. The walled stone garden (40 x 30 m) sits at the origin, its wall made
// of 8-ft (2.4 m) oolite blocks. The revolving gate is in the east wall at (20, 0). The quarry pit and the
// telephone-pole tripod are just south of the south wall, at (0, 28). A street with houses runs along z = 48.
import { withFollow, hudPlace, aimAt, frustumGeo, soldier, instBoxes, grassTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- key word times ----------------
  const wThousand = wAt(/thousand/i, 0, 1.5), wCrane0 = wAt(/crane/i, 0, 3.0), wMagic = wAt(/magic/i, 0, 4.4);
  const wCrew1 = wAt(/crew/i, 1, 1.8), wCrane1 = wAt(/crane/i, 1, 2.6);
  const wOne2 = wAt(/one/i, 2, 1.0), wNoCrew = wAt(/crew/i, 2, 1.8), wNoCrane = wAt(/crane/i, 2, 2.4);
  const wOolite = wAt(/oolite/i, 3, 2.0), wCoral = wAt(/coral/i, 3, 4.0);
  const wCut = wAt(/cut/i, 4, 0.3), wWedges = wAt(/wedges/i, 4, 1.8), wSaws = wAt(/saws/i, 4, 2.9);
  const wWall5 = wAt(/wall/i, 5, 1.0), wEight5 = wAt(/eight/i, 5, 1.8), wHeavy = wAt(/heavy/i, 5, 3.0);
  const wTripod = wAt(/tripod/i, 6, 0.8), wPoles = wAt(/poles/i, 6, 1.6), w25 = wAt(/25|twenty/i, 6, 2.6);
  const wHoist = wAt(/hoist/i, 7, 1.0), wPull = wAt(/pull|pole/i, 7, 2.2);
  const wLevers = wAt(/levers/i, 8, 0.5), wRollers = wAt(/rollers/i, 8, 1.4);
  const wTwist = wAt(/twist/i, 9, 0.5), wNight = wAt(/night/i, 9, 2.0), wLantern = wAt(/lantern/i, 9, 2.6), wTrick = wAt(/trick/i, 9, 3.8);
  const wMagnets = wAt(/magnets/i, 10, 1.8), wLevit = wAt(/levitation/i, 10, 2.5), wSecret = wAt(/secret/i, 10, 3.0);
  const wStakes = wAt(/stakes/i, 11, 1.2), wCatch = wAt(/catch/i, 11, 2.8), wNotebook = wAt(/notebook/i, 11, 3.8), wPulleys = wAt(/pulleys/i, 11, 4.5);
  const w1936 = wAt(/1936|nineteen/i, 12, 0.6), wHouses = wAt(/houses/i, 12, 1.5), wTruck = wAt(/truck/i, 12, 2.6), wMiles = wAt(/miles|10|ten/i, 12, 3.8);
  const wGate13 = wAt(/gate/i, 13, 1.8), wNine = wAt(/nine/i, 13, 1.4), wEight13 = wAt(/eight/i, 13, 2.3), wQuarter = wAt(/quarter/i, 13, 3.2);
  const wDrill = wAt(/drill/i, 14, 0.4), wShaft = wAt(/shaft/i, 14, 1.4), wBearing = wAt(/bearing/i, 14, 2.4), wPush = wAt(/push/i, 14, 3.4);
  const w1986 = wAt(/1986|nineteen/i, 15, 0.2), wRusted = wAt(/rusted/i, 15, 1.4), wCrane15 = wAt(/crane/i, 15, 2.6), wOneMan = wAt(/man/i, 15, 4.4);
  const w28 = wAt(/28|twenty/i, 16, 1.4), wObelisk = wAt(/obelisk/i, 16, 2.0), wTele = wAt(/telescope/i, 16, 3.0), wNorth = wAt(/north/i, 16, 4.2), wFlorida = wAt(/florida/i, 16, 5.4);

  // ---------------- materials / textures ----------------
  const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  // oolite: pale cream-grey limestone, pitted with small dark holes (fossil shells)
  const ooliteCanvas = (seed, base = [214, 205, 182]) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(0, 0, 128, 128);
    let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 70; k++) { const v = R() * 30 - 15; g.fillStyle = `rgba(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v - 6 | 0},0.6)`; g.beginPath(); g.ellipse(R() * 128, R() * 128, 6 + R() * 16, 4 + R() * 10, R() * 3, 0, 6.3); g.fill(); }
    for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(80,70,55,${0.35 + R() * 0.4})`; g.beginPath(); g.arc(R() * 128, R() * 128, 0.8 + R() * 2.4, 0, 6.3); g.fill(); }
    return c;
  };
  const oolTex = mkTex(ooliteCanvas(11), 1, 1);
  const oolMat = new THREE.MeshStandardMaterial({ map: oolTex, color: 0xffffff, roughness: 0.95 });
  const oolMat2 = new THREE.MeshStandardMaterial({ map: mkTex(ooliteCanvas(29, [200, 192, 170]), 1, 1), color: 0xffffff, roughness: 0.95 });
  const pitTex = mkTex(ooliteCanvas(5, [206, 198, 176]), 4, 3);
  const pitMat = new THREE.MeshStandardMaterial({ map: pitTex, color: 0xffffff, roughness: 1 });
  const sandGrass = grassTexture(); sandGrass.repeat.set(1 / 6, 1 / 6);
  const groundMat = new THREE.MeshStandardMaterial({ map: sandGrass, color: 0xeae6b4, roughness: 1 });
  const lawnTex = grassTexture(); lawnTex.repeat.set(7, 5);
  const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, color: 0xc8e6a0, roughness: 1 });
  const dark = kit.mat(0x2a2420);
  const poleMat = kit.mat(0x6b4a2e, { roughness: 0.9 });
  const chainMat = kit.mat(0x3a3a3e, { metalness: 0.4, roughness: 0.5 });
  const asphalt = kit.mat(0x4b4d50);

  // ---------------- ground with the quarry pit cut out ----------------
  const PX0 = -6, PX1 = 6, PZ0 = 24, PZ1 = 32, PD = 2.4;     // pit footprint and depth
  {
    const outer = new THREE.Shape(); outer.moveTo(-1500, -1500); outer.lineTo(1500, -1500); outer.lineTo(1500, 1500); outer.lineTo(-1500, 1500); outer.closePath();
    const hole = new THREE.Path(); hole.moveTo(PX0, -PZ0); hole.lineTo(PX0, -PZ1); hole.lineTo(PX1, -PZ1); hole.lineTo(PX1, -PZ0); hole.closePath(); outer.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(outer, { depth: 4, bevelEnabled: false });
    const m = new THREE.Mesh(g, [groundMat, pitMat]); m.rotation.x = -Math.PI / 2; m.position.y = -4; m.receiveShadow = true; scene.add(m);
  }
  const pitFloor = new THREE.Mesh(new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0), pitMat); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.set(0, -PD, (PZ0 + PZ1) / 2); pitFloor.receiveShadow = true; scene.add(pitFloor);
  // grass lid over the pit (S0-S3), peels back on "oolite"
  const lidPiv = new THREE.Group(); lidPiv.position.set(PX0, 0.02, PZ0); scene.add(lidPiv);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0), groundMat); m.rotation.x = -Math.PI / 2; m.position.set((PX1 - PX0) / 2, 0, (PZ1 - PZ0) / 2); m.receiveShadow = true; lidPiv.add(m);
    const m2 = new THREE.Mesh(new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0), kit.mat(0x7a6448)); m2.rotation.x = Math.PI / 2; m2.position.set((PX1 - PX0) / 2, -0.03, (PZ1 - PZ0) / 2); lidPiv.add(m2); }
  // a lawn inside the garden
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(39, 29), lawnMat); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.015; lawn.receiveShadow = true; scene.add(lawn);

  // ---------------- palms + scrub ----------------
  const palmTrunk = kit.mat(0x8a7356), frond = kit.mat(0x4f8a3a, { flatShading: true }), frond2 = kit.mat(0x6aa046);
  const palms = [];
  const palm = (x, z, h = 7, seed = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const r = rng(seed), lean = (r() - 0.5) * 0.25, la = r() * 6.28;
    const n = 5; let px = 0, pz = 0;
    for (let k = 0; k < n; k++) { const y0 = k * h / n; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17 - k * 0.01, 0.22 - k * 0.01, h / n + 0.05, 7), palmTrunk); m.position.set(px, y0 + h / n / 2, pz); m.castShadow = true; g.add(m); px += Math.cos(la) * lean * k * 0.35; pz += Math.sin(la) * lean * k * 0.35; }
    const crown = new THREE.Group(); crown.position.set(px, h, pz); g.add(crown);
    for (let k = 0; k < 8; k++) { const piv = new THREE.Group(); piv.rotation.y = k / 8 * 6.283 + r(); crown.add(piv); const f = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.55), k % 2 ? frond : frond2); f.position.x = 1.25; f.rotation.z = -0.35 - r() * 0.3; f.castShadow = true; piv.add(f); }
    palms.push({ g, crown, seed }); return g;
  };
  const rP = rng(3);
  // a ring of palms around the garden, keeping the pit, the street and the camera lanes clear
  for (let k = 0; k < 90; k++) {
    const x = -90 + rP() * 180, z = -80 + rP() * 125;
    if (x > -26 && x < 30 && z > -21 && z < 21) continue;                  // garden + wall
    if (x > -14 && x < 16 && z > 18 && z < 40) continue;                   // pit + tripod
    if (z > 40 && z < 56) continue;                                        // street
    if (x > 20 && x < 40 && z > -12 && z < 18) continue;                   // gate approach + crane
    if (z > -32 && z < -22 && x > -75 && x < 40) continue;                 // hook lane
    palm(x, z, 5.5 + rP() * 3.5, k + 1);
  }
  // palms lining the hook lane (just outside the camera path, north side)
  for (let k = 0; k < 16; k++) palm(-72 + k * 7.2 + rP() * 2, -33.5 - rP() * 3, 5.5 + rP() * 2.5, 200 + k);
  // a few inside the garden
  for (const [x, z] of [[-16, 10], [15, -11], [-4, 11.5], [16, 10.5]]) palm(x, z, 6.5, x * 7 + z);
  // scrub: palmetto clumps + rocks (instanced)
  {
    const sl = [], rs = rng(41);
    for (let k = 0; k < 900; k++) {
      const x = -110 + rs() * 220, z = -90 + rs() * 150;
      if (x > -22 && x < 22 && z > -17 && z < 17) continue;
      if (x > PX0 - 1 && x < PX1 + 1 && z > PZ0 - 1 && z < PZ1 + 1) continue;
      if (z > 44 && z < 52) continue;
      if (x > 21 && x < 36 && z > -6 && z < 14) continue;
      if (z > -23 && z < -16 && x > -40 && x < 32) continue;               // camera path in the hook
      const s = 0.35 + rs() * 0.7; sl.push({ p: [x, s * 0.2, z], s: [s * 1.3, s * 0.55, s * 1.1], ry: rs() * 3, c: [0x5e8a3c, 0x7a9a48, 0x4c7432, 0xb8ae8a][k % 4] });
    }
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), sl.length);
    const d = new THREE.Object3D(), col = new THREE.Color();
    sl.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry, 0); d.scale.set(...o.s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.set(o.c)); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }

  // ---------------- the castle: perimeter wall of 8-ft blocks ----------------
  const castle = new THREE.Group(); scene.add(castle);
  const WX = 20, WZ = 15, BH = 2.4, BW = 1.25, BT = 0.95;
  const blocks = [];                 // {m, x, z, key}
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  const rB = rng(77);
  const addBlock = (x, z, alongX, h = BH) => {
    const m = new THREE.Mesh(blockGeo, rB() < 0.5 ? oolMat : oolMat2);
    const hh = h + (rB() - 0.5) * 0.25;
    m.scale.set(alongX ? BW - 0.04 : BT, hh, alongX ? BT : BW - 0.04); m.position.set(x, hh / 2, z); m.rotation.y = (rB() - 0.5) * 0.03;
    m.castShadow = m.receiveShadow = true; castle.add(m); blocks.push({ m, x, z, h: hh }); return m;
  };
  const GATEZ = 0, GATEW = 2.5, GAP = 0.08;
  for (let x = -WX + BW / 2; x < WX; x += BW) { addBlock(x, -WZ, true); addBlock(x, WZ, true); }
  for (let z = -WZ + BW / 2 + 0.5; z < WZ - 0.5; z += BW) {
    addBlock(-WX, z, false);
    if (Math.abs(z - GATEZ) > GATEW / 2 + GAP + BW / 2 - 0.05) addBlock(WX, z, false);
  }
  // gate jamb blocks either side of the opening
  for (const s of [-1, 1]) addBlock(WX, GATEZ + s * (GATEW / 2 + GAP + 0.35), false).scale.z = 0.7;
  // the two-storey stone tower in the north-west corner
  const tower = new THREE.Group(); tower.position.set(-15.5, 0, -10.5); castle.add(tower);
  { for (let y = 0; y < 3; y++) for (const [dx, dz, ax] of [[0, -2.6, 1], [0, 2.6, 1], [-2.6, 0, 0], [2.6, 0, 0]]) {
      const m = new THREE.Mesh(blockGeo, (y + dx) % 2 ? oolMat : oolMat2); m.scale.set(ax ? 6.2 : 1, 2.1, ax ? 1 : 6.2); m.position.set(dx, y * 2.1 + 1.05, dz); m.castShadow = m.receiveShadow = true; tower.add(m); }
    for (const y of [1.4, 3.5, 5.6]) { kit.box(tower, [0.7, 0.9, 0.06], 0, [0.8, y, 3.12], { material: dark }); kit.box(tower, [0.06, 0.9, 0.7], 0, [3.12, y, -0.6], { material: dark }); }
    kit.box(tower, [6.6, 0.35, 6.6], 0, [0, 6.3, 0], { material: oolMat2 });
    for (let k = 0; k < 6; k++) kit.box(tower, [1.0, 0.35, 1.4], 0, [3.6 + k * 0.0, k * 0.4, 1.8 - k * 0.0 - 0], { material: oolMat }).position.set(3.7, k * 0.4 + 0.18, 2.2 - k * 0.65);
  }
  // sundial + stone chairs (garden furniture)
  const sundial = new THREE.Group(); sundial.position.set(10, 0, -8); castle.add(sundial);
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.5, 20), oolMat); d.position.y = 0.25; d.castShadow = d.receiveShadow = true; sundial.add(d);
    const gn = kit.box(sundial, [1.2, 0.9, 0.12], 0, [0, 0.5, 0], { material: oolMat2 }); gn.scale.set(1, 1, 1); }
  const chairs = [];
  for (let k = 0; k < 5; k++) { const g = new THREE.Group(); const a = k / 5 * 6.283; g.position.set(6 + Math.cos(a) * 3.6, 0, -2 + Math.sin(a) * 3.0); g.rotation.y = -a + Math.PI; castle.add(g); kit.box(g, [0.8, 0.5, 0.8], 0, [0, 0, 0], { material: oolMat }); kit.box(g, [0.25, 0.9, 0.8], 0, [-0.35, 0.5, 0], { material: oolMat2 }); chairs.push(g); }
  // Florida-shaped table (S16)
  const tableG = new THREE.Group(); tableG.position.set(6, 0, -2); castle.add(tableG);
  {
    const sh = new THREE.Shape();
    const P = [[-2.2, 0.9], [0.4, 0.95], [0.5, 0.6], [-0.2, 0.55], [0.1, 0.2], [0.6, -0.4], [1.0, -1.2], [1.0, -1.7], [0.7, -1.85], [0.25, -1.3], [-0.1, -0.7], [-0.4, -0.3], [-0.9, 0.35], [-1.5, 0.5], [-2.2, 0.55]];
    sh.moveTo(P[0][0] * 1.2, P[0][1] * 1.2); P.slice(1).forEach(p => sh.lineTo(p[0] * 1.2, p[1] * 1.2)); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false });
    const top = new THREE.Mesh(g, oolMat); top.rotation.x = -Math.PI / 2; top.position.y = 0.75; top.castShadow = top.receiveShadow = true; tableG.add(top);
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14), kit.mat(0x6fa8c8, { roughness: 0.3 })); lake.position.set(0.55, 0.98, 0.35); tableG.add(lake);
    for (const [x, z] of [[-1.6, -0.85], [0.2, -0.4], [0.9, 1.4]]) kit.box(tableG, [0.5, 0.75, 0.5], 0, [x, 0, z], { material: oolMat2 });
  }
  // obelisk (S16): tapered square shaft with a pyramidion
  const obelisk = new THREE.Group(); obelisk.position.set(-11, 0, -4); castle.add(obelisk);
  { const OH = 8.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.85, OH, 4), oolMat); m.rotation.y = Math.PI / 4; m.position.y = OH / 2; m.castShadow = m.receiveShadow = true; obelisk.add(m);
    const tp = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.8, 4), oolMat2); tp.rotation.y = Math.PI / 4; tp.position.y = OH + 0.4; tp.castShadow = true; obelisk.add(tp);
    kit.box(obelisk, [2.2, 0.4, 2.2], 0, [0, 0, 0], { material: oolMat2 }); }
  // Polaris telescope (S16): a tall stone with a sighting hole near the top, plus a low eyepiece stone
  const telescope = new THREE.Group(); telescope.position.set(-2.5, 0, -8.5); castle.add(telescope);
  const TELH = 7.6;
  {
    const sh = new THREE.Shape(); sh.moveTo(-0.75, 0); sh.lineTo(0.75, 0); sh.lineTo(0.6, TELH); sh.lineTo(-0.6, TELH); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, TELH - 1.1, 0.22, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false }); g.translate(0, 0, -0.45);
    const m = new THREE.Mesh(g, oolMat); m.castShadow = m.receiveShadow = true; telescope.add(m);
    kit.box(telescope, [0.8, 1.1, 0.8], 0, [0, 0, 3.2], { material: oolMat2 });
  }
  const starMat = kit.mat(0xfff2b0, { unique: true, emissive: 0xffe680, emissiveIntensity: 1.2 });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), starMat); star.position.set(-2.5, 17, -22); star.visible = false; scene.add(star);
  const sightLine = kit.rod(scene, [-2.5, 1.1, -5.3], [-2.5, 17, -22], 0.04, 0, { material: kit.mat(0xfff2b0, { unique: true, emissive: 0xffe060, emissiveIntensity: 1.0, transparent: true, opacity: 0.8 }) }); sightLine.visible = false;

  // ---------------- the revolving gate ----------------
  const gateG = new THREE.Group(); gateG.position.set(WX, 0, GATEZ); castle.add(gateG);
  const gateMat = new THREE.MeshStandardMaterial({ map: oolTex, color: 0xf2ead8, roughness: 0.95, transparent: true, opacity: 1 });
  const gateSlab = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.45, GATEW), gateMat); gateSlab.position.y = 1.3; gateSlab.castShadow = gateSlab.receiveShadow = true; gateG.add(gateSlab);
  const shaftMat = kit.mat(0x9aa4ad, { unique: true, metalness: 0.6, roughness: 0.3, emissive: 0x55ccff, emissiveIntensity: 0 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.9, 10), shaftMat); shaft.position.y = 1.35; gateG.add(shaft);
  const bearingMat = kit.mat(0x8a8f96, { unique: true, metalness: 0.6, roughness: 0.35, emissive: 0x55ccff, emissiveIntensity: 0 });
  const bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 16), bearingMat); bearing.position.set(WX, 0.06, GATEZ); castle.add(bearing);
  const gapMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const gapBars = [-1, 1].map(s => { const m = kit.box(castle, [0.85, 2.5, 0.05], 0, [WX, 0.02, GATEZ + s * (GATEW / 2 + GAP / 2)], { material: gapMat }); m.castShadow = false; m.visible = false; return m; });

  // ---------------- the tripod over the pit ----------------
  const TC = new THREE.Vector3(0, 7.6, 28);
  const tripod = new THREE.Group(); scene.add(tripod);
  const legs = [0, 1, 2].map(k => { const a = k / 3 * 6.283; const foot = [Math.cos(a) * 6.6, 0, 28 + Math.sin(a) * 6.6]; const piv = new THREE.Group(); piv.position.set(...foot); tripod.add(piv);
    const dir = new THREE.Vector3(TC.x - foot[0], TC.y, TC.z - foot[2]); const L = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, L, 8), poleMat); m.position.y = L / 2; m.castShadow = true; piv.add(m);
    for (let y = 1.5; y < L - 1; y += 0.9) kit.box(piv, [0.06, 0.06, 0.32], 0x8a8a8a, [0.2, y, 0], { center: true });     // pole steps
    piv.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    piv.userData = { q: piv.quaternion.clone(), foot, a }; return piv; });
  const hoistBox = kit.box(tripod, [0.6, 0.6, 0.45], 0x4a4a50, [TC.x, TC.y - 1.0, TC.z]);
  const sheave = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 14), chainMat); sheave.position.set(TC.x, TC.y - 1.3, TC.z + 0.3); tripod.add(sheave);
  const chain = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0, { material: chainMat });
  const handChain = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.035, 0, { material: chainMat });
  const hook = kit.box(scene, [0.3, 0.3, 0.3], 0x333333, [0, 0, 0], { center: true });
  // chain links (small boxes slide along the chain so it visibly runs)
  const links = []; for (let k = 0; k < 14; k++) { const m = kit.box(scene, [0.12, 0.2, 0.06], 0x55555a, [0, 0, 0], { center: true }); links.push(m); }

  // blocks that the builder works on
  const mkBlock = (w, h, d) => { const m = new THREE.Mesh(blockGeo, oolMat); m.scale.set(w, h, d); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const pitBlock = mkBlock(1.25, 2.4, 0.95);       // hoisted out of the pit (S4, S7, S9-S11)
  const crackMat = kit.mat(0x2a2218, { unique: true });
  const crack = []; for (const s of [-1, 1]) { const m = kit.box(scene, [0.06, 0.04, 1.2], 0, [0, 0, 0], { material: crackMat, center: true }); crack.push(m); }
  const tallBlock = mkBlock(1.25, 2.4, 0.95);      // S5: the 8-ft wall section that won't budge
  const rollBlock = mkBlock(1.25, 2.4, 0.95);      // S8: on log rollers
  const logs = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 10), poleMat); m.rotation.x = Math.PI / 2; m.castShadow = true; scene.add(m); kit.box(m, [0.33, 0.06, 0.06], 0xc9a77a, [0, 0, 0], { center: true }); logs.push(m); }
  const lever = kit.box(scene, [0.09, 2.8, 0.09], 0x7a5634, [0, 0, 0], { center: true });
  const wedgeMat = kit.mat(0xb7bcc2, { unique: true, metalness: 0.6, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0 });
  const wedges = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 4), wedgeMat); m.rotation.x = Math.PI; scene.add(m); return m; });
  const saw = new THREE.Group(); scene.add(saw); kit.box(saw, [1.2, 0.22, 0.03], 0xc8ccd0, [0, 0, 0], { center: true }); kit.box(saw, [0.3, 0.16, 0.08], 0x7a4a2a, [0.7, 0.05, 0], { center: true });
  // partial south wall row (S8-S12): the finished blocks so far
  const partial = []; for (let x = -WX + BW / 2; x < -3; x += BW) { const m = mkBlock(BW - 0.04, 2.4, BT); m.position.set(x, 1.2, WZ); m.material = partial.length % 2 ? oolMat2 : oolMat; partial.push(m); }

  // ---------------- people ----------------
  const MAN_S = 0.9;
  const man = soldier(kit, scene, [0, 0, 0], 0xe8e0cc, 0, { hat: true, pants: 0x4a3c2c });
  man.scale.setScalar(MAN_S);
  const crew = []; for (let n = 0; n < 10; n++) crew.push(soldier(kit, scene, [0, 0, 0], [0xf2b632, 0xe86a3c, 0x3f6db0][n % 3], n * 1.3, { hat: false }));
  const fixers = []; for (let n = 0; n < 5; n++) fixers.push(soldier(kit, scene, [0, 0, 0], [0xf28c28, 0x3f6db0][n % 2], n * 1.7, { hat: false }));
  const visitor = soldier(kit, scene, [0, 0, 0], 0x2f7f6f, 3, { hat: false, pants: 0x34404c });
  const crane1 = kit.crane(scene, [16, 34], 20, 18);
  const crane2 = kit.crane(scene, [33, 9], 18, 15);
  // lantern (night)
  const lantern = new THREE.Group(); scene.add(lantern);
  const lanternMat = kit.mat(0xffd27a, { unique: true, emissive: 0xffa030, emissiveIntensity: 2.0 });
  kit.box(lantern, [0.28, 0.4, 0.28], 0, [0, 0, 0], { material: lanternMat }); kit.box(lantern, [0.34, 0.06, 0.34], 0x222222, [0, 0.4, 0]); kit.box(lantern, [0.34, 0.06, 0.34], 0x222222, [0, -0.02, 0]);
  const lampLight = new THREE.PointLight(0xffb050, 0, 26, 1.4); scene.add(lampLight);

  // ---------------- the street: houses + the truck ----------------
  const ROADZ = 48;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1200, 7), asphalt); road.rotation.x = -Math.PI / 2; road.position.set(200, 0.03, ROADZ); road.receiveShadow = true; scene.add(road);
  const dashes = []; for (let x = -200; x < 700; x += 6) dashes.push({ p: [x, 0.05, ROADZ], s: [2.6, 0.02, 0.18], c: 0xf2e6b0 });
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), dashes, false);
  const houses = [];
  const roofMat = kit.mat(0xb8634a, { flatShading: true }), roofMat2 = kit.mat(0x8c8f94, { flatShading: true });
  const winMat = kit.mat(0x2d3a46, { unique: true, emissive: 0xffc060, emissiveIntensity: 0 });
  const rH = rng(55);
  const house = (x, z, ry, early = false) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const w = 7 + rH() * 3, d = 6 + rH() * 2;
    kit.box(g, [w, 3, d], [0xf4efe2, 0xe8d8b8, 0xd6e6e0, 0xf0d6c8][houses.length % 4], [0, 0, 0]);
    const rf = new THREE.Mesh(frustumGeo(w / 2 + 0.4, d / 2 + 0.4, w / 2 - 1.5, 0.1, 1.8), rH() < 0.5 ? roofMat : roofMat2); rf.position.y = 3; rf.castShadow = true; g.add(rf);
    for (const dx of [-w / 4, w / 4]) kit.box(g, [1.2, 1.1, 0.08], 0, [dx, 1.1, d / 2 + 0.02], { material: winMat });
    kit.box(g, [1.0, 2.0, 0.08], 0x6b4a30, [0, 0, d / 2 + 0.03]);
    houses.push({ g, early }); return g;
  };
  for (let k = 0; k < 9; k++) house(-40 + k * 12, ROADZ + 9, Math.PI, false);              // north-facing row across the street... (face the road)
  for (let k = 0; k < 9; k++) if (k < 3 || k > 5) house(-40 + k * 12, ROADZ - 9.5, 0, false);
  for (let k = 0; k < 4; k++) house(-48, -30 + k * 14, Math.PI / 2, false);
  // farther street houses (always there; the truck passes them)
  for (let k = 0; k < 40; k++) house(70 + k * 13, ROADZ + 9 + (k % 2) * 2, Math.PI, true);
  for (let k = 0; k < 40; k++) house(76 + k * 13, ROADZ - 9.5, 0, true);
  for (let k = 0; k < 40; k++) if (k % 2 === 0) palm(73 + k * 13, ROADZ + 5, 6 + (k % 3), 400 + k);
  const parked = []; for (let k = 0; k < 14; k++) parked.push(kit.car(scene, [80 + k * 27, 0, ROADZ + (k % 2 ? 4.3 : -4.3)], style.PALETTE ? style.PALETTE.cars[k % 7] : 0xe86a5c, 0));
  // the truck + trailer loaded with blocks
  const truck = new THREE.Group(); scene.add(truck);
  const wheels = [];
  {
    const c = 0x3f6d8a;
    kit.box(truck, [2.4, 2.0, 2.2], c, [4.2, 0.6, 0]); kit.box(truck, [0.08, 0.8, 1.8], 0x2d3a46, [5.42, 1.6, 0]);
    kit.box(truck, [1.2, 0.9, 2.2], c, [5.6, 0.6, 0]);
    kit.box(truck, [3.4, 0.35, 2.3], 0x4a3c2c, [1.4, 0.75, 0]);
    kit.box(truck, [6.0, 0.35, 2.4], 0x5a4a38, [-4.2, 0.75, 0]);      // trailer bed
    kit.box(truck, [1.4, 0.15, 0.2], 0x333333, [-0.6, 0.85, 0]);
    for (const [x, w, h] of [[1.4, 1.2, 1.3], [-2.4, 1.25, 2.2], [-4.2, 1.25, 1.4], [-6.0, 1.25, 1.8]]) { const m = new THREE.Mesh(blockGeo, oolMat); m.scale.set(w, h, 0.95); m.position.set(x, 1.1 + h / 2, 0); m.castShadow = true; truck.add(m); }
    for (const x of [4.6, 1.6, -3.2, -5.4]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.48, s * 1.1); kit.box(w, [0.5, 0.32, 0.12], 0x777777, [0, 0, 0], { center: true }); truck.add(w); wheels.push(w); }
  }

  // ---------------- Gus + notebook (S11) and final spot (S18) ----------------
  const GS = 0.5, GN = 0.62;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  // notebook pages: scribbles while watching, then the verdict
  const pageTex = word => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
    g.fillStyle = '#fffdf2'; g.fillRect(0, 0, 256, 320);
    g.strokeStyle = '#9cc4e4'; g.lineWidth = 3; for (let y = 50; y < 320; y += 34) { g.beginPath(); g.moveTo(10, y); g.lineTo(246, y); g.stroke(); }
    g.strokeStyle = '#e88a8a'; g.beginPath(); g.moveTo(34, 0); g.lineTo(34, 320); g.stroke();
    g.fillStyle = '#333'; for (let k = 0; k < 6; k++) g.beginPath();
    if (word) { g.save(); g.translate(128, 170); g.rotate(-0.12); g.fillStyle = '#1b1b1b'; g.font = '800 54px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, 0, 0); g.restore();
      g.strokeStyle = '#d0302a'; g.lineWidth = 7; g.beginPath(); g.ellipse(128, 168, 116, 46, -0.12, 0, 6.3); g.stroke(); }
    else { g.strokeStyle = '#444'; g.lineWidth = 4; let s = 9; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let y = 76; y < 300; y += 34) { g.beginPath(); g.moveTo(44, y); for (let x = 44; x < 230; x += 10) g.lineTo(x, y - 8 + R() * 12); g.stroke(); } g.fillStyle = '#333'; g.font = '800 40px "Poppins"'; g.fillText('?', 200, 60); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const texScrib = pageTex(null), texVerdict = pageTex('PULLEYS');
  const nbMat = new THREE.MeshBasicMaterial({ map: texScrib, side: THREE.DoubleSide });
  const notebook = new THREE.Group(); scene.add(notebook); notebook.visible = false;
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.55), nbMat); notebook.add(page);
  kit.box(notebook, [0.47, 0.58, 0.03], 0x2f4f7a, [0, 0, -0.025], { center: true });
  const spiral = kit.box(notebook, [0.46, 0.04, 0.05], 0x999999, [0, 0.29, 0], { center: true });
  const pencil = new THREE.Group(); scene.add(pencil); pencil.visible = false;
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 6), kit.mat(0xf2c12e)); m.rotation.z = Math.PI / 2; pencil.add(m); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 6), kit.mat(0x333333)); tip.rotation.z = -Math.PI / 2; tip.position.x = 0.2; pencil.add(tip); }
  const GW = new THREE.Vector3(-6.5, 2.42, WZ);           // Gus on the partial wall top (S11)
  const bGus = kit.bubble(scene, 'Case closed.', [0, 0, 0], 0.42), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bNext].forEach(b => (b.visible = false));
  const GF = new THREE.Vector3(5, 0.02, 7.5);             // final spot: garden lawn, the table and obelisk behind

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  H('1,000+ TONS', wThousand - 0.1, T0(1), 1.12, 1.15, 0, GOLD);
  H('NO CRANE?', wCrane0 - 0.1, wMagic - 0.1, 0.74, 1.05, 0, RED);
  H('MAGIC?', wMagic - 0.1, T0(1), 0.74, 1.3, 0, GOLD);
  H('BIG CREW', wCrew1 - 0.1, T0(2), 1.12, 1.05);
  H('BIG CRANE', wCrane1 - 0.1, T0(2), 0.74, 1.05);
  H('ONE MAN', wOne2 - 0.1, T0(3), 1.12, 1.2, 0, GOLD);
  H('NO CREW · NO CRANE', wNoCrew - 0.1, T0(3), 0.74, 0.85, 0, RED);
  H('OOLITE', wOolite - 0.1, T0(4), 1.12, 1.3, 0, GOLD);
  H('"CORAL ROCK"', wCoral - 0.1, T0(4), 0.74, 1.0);
  H('WEDGES', wWedges - 0.1, T0(5), 1.12, 1.1, 0, BLUE);
  H('CHISELS + SAWS', wSaws - 0.5, T0(5), 0.74, 0.9);
  H('8 FT TALL', wEight5 - 0.1, T0(6), 1.12, 1.2, 0, GOLD);
  H('TOO HEAVY', wHeavy - 0.1, T0(6), 0.74, 1.1, 0, RED);
  H('TELEPHONE POLES', wPoles - 0.1, T0(7), 1.12, 0.9);
  H('25 FT', w25 - 0.1, T0(7), 0.74, 1.4, 0, GOLD);
  H('CHAIN HOIST', wHoist - 0.1, T0(8), 1.12, 1.05, 0, GOLD);
  H('PULL BY PULL', wPull - 0.1, T0(8), 0.74, 0.95);
  H('LEVERS', wLevers - 0.1, T0(9), 1.12, 1.15, 0, GOLD);
  H('LOG ROLLERS', wRollers - 0.1, T0(9), 0.74, 1.05);
  H('NIGHT SHIFT', wNight - 0.1, wMagnets - 0.3, 1.12, 1.05, 0, BLUE);
  H('NO WITNESSES', wTrick - 0.4, wMagnets - 0.3, 0.74, 0.95);
  H('MAGNETS?', wMagnets - 0.1, wSecret - 0.1, 1.12, 1.1, 0, RED);
  H('LEVITATION?', wLevit - 0.1, T0(11), 0.74, 1.0, 0, RED);
  H('SECRET POWERS?', wSecret - 0.1, T0(11), 1.12, 0.95, 0, RED);
  H('1936', w1936 - 0.1, wTruck - 0.2, 1.12, 1.4, 0, GOLD);
  H('HOUSES CROWD IN', wHouses - 0.1, wTruck - 0.2, 0.74, 0.85, 0, RED);
  H('≈10 MILES', wMiles - 0.2, T0(13), 1.12, 1.3, 0, GOLD);
  H('→ HOMESTEAD', wMiles + 0.3, T0(13), 0.74, 1.0);
  H('9 TONS', wNine - 0.1, T0(14), 1.12, 1.35, 0, GOLD);
  H('¼-INCH GAP', wQuarter - 0.1, T0(14), 0.74, 1.05, 0, BLUE);
  H('SHAFT', wShaft - 0.1, T0(15), 1.12, 1.1, 0, BLUE);
  H('TRUCK BEARING', wBearing - 0.1, T0(15), 0.74, 0.95, 0, BLUE);
  H('1986', w1986 - 0.1, T0(16), 1.12, 1.4, 0, GOLD);
  H('RUSTED', wRusted - 0.1, T0(16), 0.74, 1.15, 0, RED);
  H('28-TON OBELISK', w28 - 0.1, wTele - 0.2, 1.12, 0.95, 0, GOLD);
  H('NORTH STAR', wNorth - 0.2, wFlorida - 0.2, 1.12, 1.05, 0, BLUE);
  H('FLORIDA TABLE', wFlorida - 0.1, T0(17), 1.12, 1.0, 0, GOLD);
  H('CORAL CASTLE', T0(17) + 0.4, T0(18), 1.12, 1.3);
  H('Homestead · Florida', T0(17) + 0.9, T0(18), 0.76, 0.75);

  // ---------------- night lighting helper ----------------
  const nightBg = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0f1a3a'); gr.addColorStop(0.6, '#33456e'); gr.addColorStop(1, '#4a5a7e'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const nightFog = new THREE.Color('#3a4a6c');
  let dayBg = null, wasNight = false; const savedFog = new THREE.Color(); let savedHemi = 1.5, savedSun = 2.6;
  const sunColor = sun.color.clone(), hemiSky = hemi.color.clone();

  // ---------------- timeline ----------------
  let curSi = 0;
  const STAND_Y = new THREE.Euler();
  on(t => {
    const si = sidx(t); curSi = si;
    // lighting: restore, golden blend, then optional night
    if (wasNight) { scene.background = dayBg; scene.fog.color.copy(savedFog); hemi.intensity = savedHemi; sun.intensity = savedSun; hemi.color.copy(hemiSky); }
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    dayBg = scene.background; savedFog.copy(scene.fog.color); savedHemi = hemi.intensity; savedSun = sun.intensity;
    const night = si >= 9 && si <= 11;
    const nk = si === 9 ? prog(t, T0(9), Math.max(0.6, wNight - T0(9)), ease.inOut) : night ? 1 : 0;
    if (nk > 0) {
      if (nk > 0.5) scene.background = nightBg;
      scene.fog.color.copy(savedFog).lerp(nightFog, nk);
      hemi.intensity = lerp(savedHemi, 0.8, nk); hemi.color.copy(hemiSky).lerp(new THREE.Color(0x8aa0d8), nk);
      sun.intensity = lerp(savedSun, 0.55, nk);
      wasNight = true;
    } else wasNight = false;
    lampLight.intensity = night ? 40 * popK(t, si === 9 ? wLantern - 0.3 : 0, 0.4) : 0;
    lanternMat.emissiveIntensity = night ? 2.2 + Math.sin(t * 13) * 0.25 : 0.2;
    winMat.emissiveIntensity = night ? 1.4 : 0;
    star.visible = sightLine.visible = false;

    // palms sway
    palms.forEach(p => { p.crown.rotation.z = Math.sin(t * 1.3 + p.seed) * 0.05; p.crown.rotation.x = Math.cos(t * 1.1 + p.seed * 2) * 0.04; });

    // --- castle: hook (rising wave), hidden while building, full from S13 ---
    const full = si === 0 || si >= 13;
    castle.visible = full;
    blocks.forEach((b, i) => {
      let y = 0;
      if (si === 0) { const ta = clamp((b.x - 6 + 31) / 53 * T0(1), 0.05, 4.4) + ((i * 37) % 7) * 0.025 + (b.z > -10 ? 0.4 : 0); const k = prog(t, ta, 0.5, ease.out); y = (k - 1) * (b.h + 0.1); b.m.rotation.z = (1 - k) * 0.4 * Math.sin(i); }
      else b.m.rotation.z = 0;
      b.m.position.y = b.h / 2 + y;
    });
    tower.visible = si !== 0 || t > 2.2; tower.scale.y = si === 0 ? Math.max(0.01, prog(t, 2.2, 1.2, ease.out)) : 1;
    // S16 features rise
    { const k = si === 16 ? popK(t, wObelisk - 0.9, 0.7) : si > 16 || si === 0 ? 1 : (si >= 13 ? 1 : 1); obelisk.scale.set(1, Math.max(0.01, si === 16 ? prog(t, w28 - 0.5, 1.0, ease.out) : 1), 1); }
    telescope.scale.set(1, Math.max(0.01, si === 16 ? prog(t, wTele - 0.4, 0.6, ease.out) : 1), 1);
    { const k = si === 16 ? popK(t, wFlorida - 0.35, 0.45) : 1; tableG.scale.setScalar(Math.max(0.01, k)); }
    if (si === 16 && t > wNorth - 0.3) { star.visible = true; sightLine.visible = true; growSight(clamp((t - wNorth + 0.3) / 0.6)); starMat.emissiveIntensity = 1.2 + 0.6 * Math.sin(t * 9); star.rotation.y = t * 2; }

    // --- gate ---
    let gy = 0, gr = 0;
    gateMat.opacity = 1; shaftMat.emissiveIntensity = 0; bearingMat.emissiveIntensity = 0; bearingMat.color.set(0x8a8f96);
    gapBars.forEach(m => (m.visible = false));
    if (si === 13) { gy = (1 - prog(t, T0(13) + 0.05, Math.max(0.8, wGate13 - T0(13) + 0.3), ease.out)) * 3.2; gapBars.forEach(m => { m.visible = t > wQuarter - 0.1; m.material.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 10); }); }
    if (si === 14) {
      const xr = prog(t, wDrill - 0.1, 0.5) * (1 - prog(t, wPush + 0.4, 0.4));
      gateMat.opacity = lerp(1, 0.55, xr); shaftMat.emissiveIntensity = (t > wShaft - 0.2 ? 1.2 : 0) * xr; bearingMat.emissiveIntensity = (t > wBearing - 0.2 ? 1.2 : 0) * xr;
      gr = t > wPush ? ease.inOut(clamp((t - wPush) / 1.6)) * Math.PI * 0.9 : 0;
    }
    if (si === 15) {
      const jam = t < wCrane15 - 0.2;
      bearingMat.color.set(0xb0521e); bearingMat.emissive?.set(0xff5010); bearingMat.emissiveIntensity = t > wRusted - 0.2 ? 0.8 + 0.4 * Math.sin(t * 9) : 0;
      gr = jam ? Math.sin(t * 22) * 0.02 * prog(t, T0(15) + 0.2, 0.3) : 0;
      gy = t > wCrane15 ? ease.inOut(clamp((t - wCrane15) / 1.6)) * 4.2 : 0;
    } else bearingMat.emissive?.set(0x55ccff);
    gateG.position.y = gy; gateG.rotation.y = gr; gateMat.depthWrite = gateMat.opacity > 0.9;

    // --- quarry pit + lid ---
    { const k = si < 3 ? 0 : si === 3 ? prog(t, wOolite - 0.5, 0.8, ease.inOut) : 1; lidPiv.rotation.x = -k * 2.2 * 0 ; lidPiv.rotation.z = 0; lidPiv.rotation.x = k * -2.6; lidPiv.visible = k < 0.999; }
    const pitD = si < 4 ? 0.06 : si === 4 ? lerp(0.06, PD, prog(t, T0(4), 0.9, ease.out)) : PD;
    pitFloor.position.y = -pitD;
    // pit block: carved in S4 (crack + split), hoisted in S7, hangs at night
    pitBlock.visible = (si >= 4 && si <= 7) || (si >= 9 && si <= 11);
    crack.forEach(c => (c.visible = false));
    let pbY = -pitD + 1.2, pbTilt = 0;
    const PB = new THREE.Vector3(-1.5, 0, 28);
    if (si === 4) {
      // only the top of the block shows above the dropping floor at first; cracks run along both sides, then it lifts free a touch
      pbY = -pitD + 1.2 - (1 - prog(t, wSaws - 0.2, 0.6)) * 0.0;
      crack.forEach((c, j) => { c.visible = t > wWedges - 0.2; c.position.set(PB.x + (j ? 0.66 : -0.66), -pitD + 2.42, PB.z); c.scale.z = clamp((t - wWedges + 0.2) / 0.6); });
      pbTilt = t > wSaws ? Math.sin((t - wSaws) * 18) * 0.03 * (1 - clamp((t - wSaws) / 0.8)) : 0;
    }
    let hoistY = -PD + 1.2;
    if (si === 7) { const u = clamp((t - (wHoist - 0.3)) / Math.max(1, T0(8) - wHoist + 0.2)); const n = 6, st = Math.min(n, Math.floor(u * n)), fr = u * n - st; hoistY = lerp(-PD + 1.2, 1.9, (st + ease.inOut(clamp(fr * 1.6))) / n); pbY = hoistY; }
    if (si === 5 || si === 6) pbY = -PD + 1.2;
    if (si >= 9 && si <= 11) { pbY = 2.0 + Math.sin(t * 1.4) * 0.05; hoistY = pbY; }
    pitBlock.position.set(PB.x, pbY, PB.z); pitBlock.rotation.set(0, 0, pbTilt);
    // tripod: legs swing up in S6
    const tripVis = si >= 6 && si <= 12;
    tripod.visible = tripVis;
    legs.forEach((L, j) => {
      const k = si === 6 ? prog(t, wTripod - 0.4 + j * 0.3, 0.7, ease.out) : 1;
      // swing from lying flat outward to the final lean
      const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-Math.sin(L.userData.a), 0, Math.cos(L.userData.a)), Math.PI / 2 * 1.0);
      L.quaternion.copy(flat).slerp(L.userData.q, k);
    });
    hoistBox.visible = sheave.visible = si !== 6 || t > wPoles + 0.6;
    const chainOn = (si === 7 || (si >= 9 && si <= 11));
    chain.visible = hook.visible = chainOn; handChain.visible = chainOn;
    links.forEach(l => (l.visible = chainOn));
    if (chainOn) {
      const top = new THREE.Vector3(TC.x, TC.y - 1.3, TC.z), bot = new THREE.Vector3(PB.x, pbY + 1.35, PB.z);
      chain.position.copy(top); chain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bot.clone().sub(top).normalize()); chain.scale.y = top.distanceTo(bot);
      hook.position.copy(bot);
      const hand = new THREE.Vector3(2.35, 1.3, 23.3);
      const top2 = new THREE.Vector3(TC.x + 0.3, TC.y - 1.2, TC.z);
      handChain.position.copy(top2); handChain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hand.clone().sub(top2).normalize()); handChain.scale.y = top2.distanceTo(hand);
      const run = si === 7 ? (t * 1.4) % 1 : (t * 0.2) % 1;
      links.forEach((l, k) => { const f = ((k / links.length) + run) % 1; l.position.copy(top2).lerp(hand, f); l.rotation.y = k % 2 ? Math.PI / 2 : 0; });
    }
    // wedges, saw (S4)
    wedges.forEach((w, j) => { w.visible = si === 4 && t > wWedges - 0.4; const k = clamp((t - wWedges + 0.4 - j * 0.2) / 0.3); w.position.set(PB.x - 0.4 + j * 0.4, -pitD + 2.62 - k * 0.25 + Math.abs(Math.sin(t * 14 + j)) * 0.06, PB.z + 0.6); });
    wedgeMat.emissiveIntensity = si === 4 ? 0.4 * Math.max(0, Math.sin(t * 10)) : 0;
    saw.visible = si === 4 && t > wSaws - 0.5; saw.position.set(PB.x + 0.9 + Math.sin(t * 16) * 0.25, -pitD + 2.5, PB.z - 0.2);
    // tall block (S5): stands up, the man pushes, nothing
    tallBlock.visible = si === 5;
    if (si === 5) { const k = prog(t, T0(5) + 0.1, 0.8, ease.out); tallBlock.position.set(9, lerp(0.5, 1.2, k), 20); tallBlock.rotation.set(0, 0.3, lerp(Math.PI / 2, 0, k) + (t > wHeavy - 0.4 ? Math.sin(t * 25) * 0.006 : 0)); }
    // roll block (S8)
    const rollOn = si === 8;
    rollBlock.visible = rollOn; logs.forEach(l => (l.visible = rollOn)); lever.visible = rollOn;
    if (rollOn) {
      const u = clamp((t - T0(8)) / (T0(9) - T0(8)));
      const bx = lerp(9, 0, ease.inOut(u)), bz = 18.2;
      rollBlock.position.set(bx, 1.2 + 0.32, bz); rollBlock.rotation.set(0, 0, 0);
      logs.forEach((l, k) => { const lx = bx + ((k * 0.55 + (9 - bx) * 0.5) % 2.2) - 1.1 - 0.1; l.position.set(lx, 0.16, bz); l.rotation.set(Math.PI / 2, 0, 0); l.rotation.y = (9 - bx) / 0.16; });
      lever.position.set(bx + 1.3, 0.9, bz); lever.rotation.set(0, 0, 0.7 + Math.sin(t * 5) * 0.25);
    }
    // partial wall row
    partial.forEach((m, i) => (m.visible = si >= 8 && si <= 12));

    // --- the man ---
    const mud = man.userData; mud.arms.forEach(a => a.rotation.set(0, 0, 0)); mud.body.rotation.set(0, 0, 0);
    man.visible = si >= 1 && si <= 10 && si !== 1 || si === 12;
    if (si === 2) { man.position.set(0, 0.02, 21); man.rotation.y = Math.PI / 2 + Math.sin(t * 1.5) * 0.6; mud.walk(t, false); mud.arms[0].rotation.z = 0.3 + 0.2 * Math.sin(t * 3); }
    if (si === 3) { man.position.set(-2.5, 0.02, 22.6); man.rotation.y = Math.PI / 2 + 0.4; mud.walk(t, false); mud.arms[1].rotation.z = t > wOolite ? 1.5 : 0; }
    if (si === 4) { man.position.set(PB.x + 0.2, -pitD + 0.02, PB.z + 1.5); man.rotation.y = Math.PI / 2; mud.walk(t, false); mud.arms[0].rotation.z = 1.2 + Math.max(0, Math.sin(t * 12)) * 1.3; mud.body.rotation.z = -0.25; }
    if (si === 5) { man.position.set(9 + 0.3, 0.02, 21.1); man.rotation.y = Math.PI / 2 + 0.3; mud.walk(t, t > wHeavy - 0.6, 14); mud.arms.forEach(a => (a.rotation.z = 1.5)); mud.body.rotation.z = -0.35; if (t > wHeavy - 0.6) man.position.x += Math.sin(t * 30) * 0.03; }
    if (si === 6) { man.position.set(5.5, 0.02, 21.5); man.rotation.y = 2.2; mud.walk(t, false); mud.arms[0].rotation.z = Math.min(2.8, 1.5 + (t - T0(6))); }
    if (si === 7 || si === 9 || si === 10) { man.position.set(2.6, 0.02, 23.0); man.rotation.y = 2.2; mud.walk(t, false); const sp = si === 7 ? 6 : 2.5; mud.arms[0].rotation.z = 2.6 + Math.sin(t * sp) * 0.45; mud.arms[1].rotation.z = 2.6 + Math.sin(t * sp + Math.PI) * 0.45; mud.body.rotation.z = 0.12 + Math.sin(t * sp) * 0.06; }
    if (si === 8) { const u = clamp((t - T0(8)) / (T0(9) - T0(8))); const bx = lerp(9, 0, ease.inOut(u)); man.position.set(bx + 2.1, 0.02, 18.2 + 0.4); man.rotation.y = Math.PI; mud.walk(t, true, 6); mud.arms.forEach(a => (a.rotation.z = 2.0)); mud.body.rotation.z = -0.25; }
    if (si === 12) man.visible = false;
    lantern.visible = night; lantern.position.set(1.0, 0.04, 22.4); lampLight.position.set(1.0, 1.6, 22.4);
    if (si === 11) { man.visible = true; man.position.set(2.6, 0.02, 23.0); man.rotation.y = 2.2; mud.arms[0].rotation.z = 2.6 + Math.sin(t * 2.5) * 0.45; mud.arms[1].rotation.z = 2.6 + Math.sin(t * 2.5 + Math.PI) * 0.45; }

    // crew + crane (S1), vanish in S2
    const crewK = si === 1 ? 1 : si === 2 ? 1 - prog(t, wNoCrew - 0.3, 0.4, ease.in) : 0;
    crane1.group.visible = crewK > 0.01; crane1.group.scale.setScalar(Math.max(0.01, crewK));
    if (crane1.group.visible) { const sw = Math.sin(t * 1.4) * 2.0; crane1.aim(lerp(4, -2, clamp((t - T0(1)) / 3)), 3.4 + Math.sin(t * 2) * 0.3, 26 + sw * 0.3); }
    crew.forEach((p, n) => {
      p.visible = crewK > 0.01; if (!p.visible) return;
      const a = n / crew.length * 6.283; const r = 6.5 + (n % 3);
      p.position.set(1 + Math.cos(a) * r, 0.02, 24 + Math.sin(a) * r * 0.6); p.rotation.y = -Math.atan2(26 - p.position.z, -1 - p.position.x) + Math.PI * 0; p.userData.walk(t, true, 7);
      p.scale.setScalar(Math.max(0.01, crewK)); p.userData.arms[0].rotation.z = n % 2 ? 2.4 : 0;
    });

    // houses: crowd in at S12; early ones always
    houses.forEach((h, i) => { const k = h.early ? 1 : si < 12 ? (night ? 1 : 0) : si === 12 ? popK(t, wHouses - 0.5 + (i % 9) * 0.08, 0.4) : 1; h.g.visible = k > 0.01; h.g.scale.set(1, Math.max(0.01, k), 1); });
    // truck (S12)
    truck.visible = si === 12;
    if (si === 12) { const tk = clamp((t - (wTruck - 0.8)) / 3.4); const x = lerp(-8, 70, tk * tk); truck.position.set(x, 0, ROADZ - 1.8); wheels.forEach(w => (w.rotation.y = -x / 0.48)); }
    parked.forEach(c => (c.visible = true));

    // visitor pushes the gate (S14); crew for the repair (S15)
    visitor.visible = si === 14;
    if (si === 14) { const ud = visitor.userData; ud.arms.forEach(a => a.rotation.set(0, 0, 0)); const k = clamp((t - (wPush - 1.4)) / 1.3); visitor.position.set(WX - 2.4 + k * 1.25, 0.02, GATEZ + 0.85); visitor.rotation.y = 0; ud.walk(t, k < 1, 7); ud.arms[0].rotation.z = k >= 1 ? 1.5 : 0; ud.arms[1].rotation.z = k >= 1 ? 1.5 : 0; if (t > wPush) visitor.position.x = WX - 1.15 + clamp((t - wPush) / 1.6) * 0.6; }
    crane2.group.visible = si === 15;
    if (si === 15) crane2.aim(WX, gy + 2.7 + 0.4, GATEZ);
    fixers.forEach((p, n) => { p.visible = si === 15; if (!p.visible) return; const a = -1.2 + n * 0.6; p.position.set(WX + 3.6 + Math.cos(a) * 1.6, 0.02, GATEZ + Math.sin(a) * 3.6); p.rotation.y = -Math.atan2(GATEZ - p.position.z, WX - p.position.x); p.userData.walk(t, false); p.userData.arms[0].rotation.z = t > wCrane15 ? 2.6 : 0.2; p.userData.head.rotation.z = t > wCrane15 ? 0.4 : 0; });

    // --- Gus: stakeout (S11) + final spot (S18) ---
    gus.visible = si === 11 || si === 18; notebook.visible = pencil.visible = si === 11;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    if (si === 11) {
      gus.scale.setScalar(GN);
      const land = prog(t, T0(11) - 0.05, 0.5, ease.out);
      const reveal = t > wPulleys - 0.35;
      gus.position.set(GW.x, GW.y + (1 - land) * 1.2 + (land >= 1 && !reveal ? Math.abs(Math.sin(t * 9)) * 0.015 : 0), GW.z);
      // watch the tripod (south-east), peeking; turn to the camera for the verdict
      const watch = 1.0 + Math.sin(t * 2.2) * 0.15;
      const face = reveal ? lerp(watch, 1.75, ease.out(clamp((t - wPulleys + 0.35) / 0.35))) : watch;
      gus.rotation.y = face;
      gus.userData.flap(t, land < 0.97); if (land >= 0.97) foldWings();
      // notebook held under the wing, page toward Gus; flipped to the camera on "pulleys"
      const fwd = new THREE.Vector3(Math.cos(face), 0, -Math.sin(face)), side = new THREE.Vector3(Math.sin(face), 0, Math.cos(face));
      const toCam = new THREE.Vector3(-0.45, 0, -0.89), camR = new THREE.Vector3(0.89, 0, -0.45);
      const camApprox = GW.clone().addScaledVector(toCam, 2.8).add(new THREE.Vector3(0, 0.9, 0));
      if (!reveal) {
        // the pad rests on the wall top in front of him, tilted toward us; pencil scribbling
        notebook.position.copy(GW).addScaledVector(toCam, 0.45).addScaledVector(camR, 0.45).add(new THREE.Vector3(0, 0.2, 0));
        notebook.lookAt(camApprox); notebook.rotateX(-0.75); notebook.scale.setScalar(1);
        nbMat.map = texScrib;
        pencil.position.copy(notebook.position).addScaledVector(camR, Math.sin(t * 15) * 0.12).add(new THREE.Vector3(0, 0.12 + Math.abs(Math.sin(t * 7)) * 0.05, 0)).addScaledVector(toCam, 0.06); pencil.rotation.set(0, -0.6, 0.7);
      } else {
        const k = ease.back(clamp((t - wPulleys + 0.2) / 0.4));
        notebook.position.copy(GW).addScaledVector(toCam, 0.35).addScaledVector(camR, lerp(0.45, 0.62, k)).add(new THREE.Vector3(0, lerp(0.2, 0.75, k), 0));
        notebook.lookAt(camApprox); notebook.scale.setScalar(lerp(1, 1.25, k));
        nbMat.map = texVerdict;
        pencil.position.copy(GW).addScaledVector(camR, -0.55).add(new THREE.Vector3(0, 0.15, 0)); pencil.rotation.set(0, 0.4, 0);
      }
    } else notebook.scale.setScalar(1);
    if (si === 18) {
      const k = prog(t, T0(18) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const aCam = lerp(-0.6, 0.6, clamp((t - T0(18)) / (END - T0(18))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.5 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });
  function growSight(k) { kit.growRod(sightLine, k); }

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bGus, curSi === 11 && t > wPulleys + 0.35 ? popK(t, wPulleys + 0.35, 0.3) : 0);
    bGus.position.copy(GW).addScaledVector(_u, 1.25).addScaledVector(_r, -1.25);
    kit.popScale(bNext, curSi === 18 && t > T0(18) + 0.5 ? popK(t, T0(18) + 0.5, 0.3) : 0);
    if (curSi === 18) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // handheld sway on every follow shot
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.022 * d * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r.pos[2] + Math.cos(t * 1.6) * A], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  // S0 hook: fast low run along the north wall as the blocks rise out of the ground, palms whipping past
  dir.follow(0, (t, u) => {
    const x = lerp(-31, 22, ease.linear(u)), y = lerp(1.0, 3.6, ease.in(u)) + Math.sin(t * 4.1) * 0.15;
    return { pos: [x, y, -17.9 + Math.sin(t * 2.3) * 0.3], look: [x + 8, lerp(1.1, 1.8, u), -15.9] };
  });
  // S1: orbit the crane + crew at the pit
  dir.follow(T0(1), (t, u) => { const a = lerp(0.3, 1.0, u), R = lerp(17, 13, u); return { pos: [1 + Math.sin(a) * R, lerp(5, 3.4, u), 25 + Math.cos(a) * R], look: [1, lerp(3.5, 2.6, u), 25] }; });
  // S2: the crew vanishes, high crane-down onto the lone man
  dir.follow(T0(2), (t, u) => ({ pos: seg([12, 14, 30], [2.6, 2.2, 24.2], ease.inOut(u)), look: seg([1, 0, 22], [0, 1.1, 21], u) }));
  // S3: dive to the ground as the turf peels back off the oolite
  dir.follow(T0(3), (t, u) => ({ pos: seg([8, 7, 38], [2.5, 2.2, 31.5], ease.inOut(u)), look: seg([0, 0, 28], [-1, -0.4, 27], u) }));
  // S4: into the pit beside the block, wedges and saw
  dir.follow(T0(4), (t, u) => ({ pos: seg([1.8, 0.4, 31.5], [0.9, -0.6, 30.2], ease.inOut(u)), look: seg([-1.5, -1.0, 28], [-1.6, -0.3, 28], u) }));
  // S5: low on the tall block, the man straining
  dir.follow(T0(5), (t, u) => { const a = lerp(0.2, 0.9, u); return { pos: [9 + Math.sin(a) * 5.5, lerp(0.6, 1.6, u), 20 + Math.cos(a) * 5.5], look: [9.2, lerp(1.6, 1.9, u), 20.4] }; });
  // S6: rising up a tripod leg as the poles swing up
  dir.follow(T0(6), (t, u) => { const a = lerp(-0.3, 0.6, u); return { pos: [8 + Math.sin(a) * 6, lerp(1.2, 9.5, ease.inOut(u)), 36 + Math.cos(a) * 3], look: [0, lerp(2, 6.5, u), 28] }; });
  // S7: low by the pit edge looking up the chain as the block climbs
  dir.follow(T0(7), (t, u) => ({ pos: seg([-4.6, 1.0, 21.6], [-3.4, 1.9, 21.2], u), look: seg([-0.6, 1.0, 27], [-0.6, 3.2, 27], u) }));
  // S8: tracking alongside the block on its rollers
  dir.follow(T0(8), (t, u) => { const bx = lerp(9, 0, ease.inOut(u)); return { pos: [bx + lerp(2, -2, u), 1.6, 23.8], look: [bx, 1.2, 18.2] }; });
  // S9-S10: night orbit round the tripod and the hanging block
  dir.follow(T0(9), (t, u) => { const a = lerp(-0.4, 1.4, u), R = lerp(13, 10, u); return { pos: [Math.sin(a) * R + 1, lerp(3.2, 5.0, u), 28 - Math.cos(a) * R * 0.0 + Math.cos(a) * R], look: [0, lerp(2.5, 3.2, u), 27] }; });
  // S11: close on Gus on the wall top, tripod beyond
  const gwc = [GW.x, GW.y + 0.55, GW.z];
  dir.follow(T0(11), (t, u) => { const a = lerp(1.35, 2.45, u), d = lerp(3.4, 2.4, u); const pos = [GW.x + Math.cos(a) * d, GW.y + lerp(1.5, 0.75, u), GW.z - Math.sin(a) * d]; return { pos, look: aimAt(pos, gwc, 0.05, 0.3) }; }, 0.5);
  // S12: houses pop up, then track the truck down the street
  dir.follow(T0(12), (t, u) => { const tk = clamp((t - (wTruck - 0.8)) / 3.4); const x = lerp(-8, 70, tk * tk); return { pos: [lerp(-14, x + 6, clamp(u * 1.3)), lerp(9, 3.0, clamp(u * 1.6)), ROADZ - lerp(16, 8.5, clamp(u * 1.4))], look: [x, 1.4, ROADZ] }; });
  // S13-S14: the gate, close outside the east wall, slow arc
  dir.follow(T0(13), (t, u) => { const a = lerp(0.65, 1.35, u), d = lerp(6.2, 5.0, u); return { pos: [WX + Math.sin(a) * d, lerp(1.7, 2.4, u), GATEZ + Math.cos(a) * d * 0.8 - 1.8], look: [WX, 1.4, GATEZ] }; });
  // S15: the 1986 repair: crane lifts the gate out
  dir.follow(T0(15), (t, u) => { const a = lerp(1.0, 0.5, u), R = lerp(13, 11, u); return { pos: [WX + Math.sin(a) * R, lerp(4.5, 6.5, u), GATEZ + Math.cos(a) * R], look: [WX + 2, lerp(2.4, 4.0, u), GATEZ] }; });
  // S16: glide through the garden past the obelisk, the telescope and the table
  dir.follow(T0(16), (t, u) => { const K = [[T0(16), -14], [wObelisk, -11], [wTele + 0.3, -3], [wFlorida + 0.3, 5.5], [T0(17), 8.5]]; let x = K[0][1]; for (let j = 1; j < K.length; j++) if (t >= K[j - 1][0]) x = lerp(K[j - 1][1], K[j][1], clamp((t - K[j - 1][0]) / Math.max(0.1, K[j][0] - K[j - 1][0]))); const yl = t < wTele ? lerp(4.5, 6.0, clamp((t - T0(16)) / 2)) : t < wFlorida ? lerp(6.0, 7.5, clamp((t - wTele) / 1.5)) : lerp(7.5, 1.0, clamp((t - wFlorida) / 0.8)); return { pos: [x + 1.5, lerp(2.4, 3.2, u), 7.5], look: [x, yl, -4.5] }; });
  // S17: golden-hour orbit of the walled garden
  dir.follow(T0(17), (t, u) => { const a = lerp(2.2, 2.8, u), R = lerp(52, 44, u); return { pos: [Math.sin(a) * R, lerp(26, 18, u), Math.cos(a) * R], look: [0, 1, 0] }; });
  // S18: Gus on the lawn, camera gliding alongside at constant distance (no push)
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(18), (t, u) => {
    const a = lerp(-0.6, 0.6, u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.62) };
  }, 0.4);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wThousand, wMagic, wCrane1, wOne2, wOolite, wWedges, wEight5, w25, wHoist, wRollers, wNight, wMagnets, wPulleys, w1936, wMiles, wNine, wQuarter, wPush, w1986, wCrane15, w28, wFlorida, T0(17) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: 0.6 + k * 0.6, type: 'thud' });
  sfx.push({ t: wWedges, type: 'thud' }, { t: wWedges + 0.2, type: 'thud' }, { t: wWedges + 0.4, type: 'thud' }, { t: wTripod + 0.3, type: 'thud' }, { t: wTripod + 0.6, type: 'thud' }, { t: wTripod + 0.9, type: 'thud' },
    { t: wPulleys - 0.2, type: 'pop' }, { t: wPulleys + 0.35, type: 'ding' }, { t: T0(13) + 0.9, type: 'thud' }, { t: wPush + 0.2, type: 'whoosh' }, { t: w28 + 0.5, type: 'thud' }, { t: wFlorida, type: 'pop' }, { t: T0(17) + 0.4, type: 'ding' }, { t: T0(18) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

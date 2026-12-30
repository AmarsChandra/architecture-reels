// Maeklong Railway Market — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The metre-gauge line runs along X at z = 0 (rails at z = ±0.5). Market stalls line both sides
// from x = -58 to 58 (one stall every 4 m per side). Shophouse fronts at |z| = 6.2. The station is east (x 64..106).
// Each stall: low produce trays (|z| 1.05..1.5, under the train body), a basket that slides back, a vendor,
// a pole at |z| = 3.4 with a hinged striped awning that reaches over the rails (or a big umbrella that closes).
import { withFollow, placeHud, checkLabels, inst, setInst } from './lib.js';
const LABELCHECK = false, CAMCHECK = false, ENDCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after && re.test(w.w)); return w ? w.s : fb; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  scene.fog.near = 160; scene.fog.far = 700;
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- ground, track ----------------
  kit.box(scene, [900, 1, 900], 0xb7b0a3, [0, -1, 0]);
  kit.box(scene, [260, 0.04, 3.0], 0x8f877a, [0, 0, 0]);                         // concrete track bed
  { const sl = [], rails = [], rB = rng(3);
    for (let x = -130; x < 112; x += 0.7) sl.push({ p: [x, 0.07, 0], s: [0.24, 0.1, 2.0], c: rB() > 0.5 ? 0x5e5248 : 0x6b5e52 });
    for (const z of [-0.5, 0.5]) for (let x = -130; x < 112; x += 6) rails.push({ p: [x + 3, 0.2, z], s: [6.02, 0.16, 0.1] });
    inst(scene, kit.mat(0xffffff), sl, boxG); inst(scene, kit.mat(0xa9b0b6, { metalness: 0.5, roughness: 0.4 }), rails, boxG, false);
    // street paving lanes between stalls and shophouses
    const pav = []; for (let x = -130; x < 112; x += 1.5) for (const s of [-1, 1]) pav.push({ p: [x, 0.03, s * (4.8 + rB() * 0.2)], s: [1.45, 0.05, 2.6], c: [0xc4bcae, 0xbab2a4, 0xcbc4b6][Math.floor(rB() * 3)] });
    inst(scene, kit.mat(0xffffff), pav, boxG, false); }
  kit.box(scene, [1.2, 1.2, 2.4], 0xc94f3a, [109, 0, 0]);                         // buffer stop

  // ---------------- shophouses ----------------
  { const rS = rng(11), walls = [], wins = [], shut = [], signs = [], roofs = [], balc = [];
    const WALL = [0xe8dcc4, 0xd9cdb5, 0xc9d3cf, 0xe3c9a8, 0xd2c2a2, 0xbfc8cc, 0xe6d6b8], SIGN = [0xd9534f, 0x3b7dd8, 0xf2b632, 0x3aa17e, 0xe07b39, 0x8c5fc4, 0xffffff];
    for (const s of [-1, 1]) {
      let x = -135;
      while (x < 108) {
        const w = 4 + Math.floor(rS() * 3), h = 6.5 + rS() * 4.5, d = 9, xc = x + w / 2, zf = s * 6.2, zc = s * (6.2 + d / 2);
        if (s < 0 && x > 62) { x += w; continue; }                                   // station side gap
        walls.push({ p: [xc, h / 2, zc], s: [w - 0.1, h, d], c: WALL[Math.floor(rS() * WALL.length)] });
        roofs.push({ p: [xc, h + 0.15, zc], s: [w + 0.1, 0.3, d + 0.2], c: 0x8a7f72 });
        shut.push({ p: [xc, 1.4, zf + s * 0.02], s: [w - 0.9, 2.8, 0.06], c: rS() > 0.4 ? 0x4a4440 : 0x9aa0a6 });
        signs.push({ p: [xc, 3.35, zf - s * 0.1], s: [w - 0.6, 0.8, 0.12], c: SIGN[Math.floor(rS() * SIGN.length)] });
        for (let y = 4.6; y < h - 1; y += 2.4) { for (let k = 0; k < Math.floor(w / 1.6); k++) wins.push({ p: [x + 0.9 + k * 1.6, y, zf - s * 0.03], s: [0.9, 1.3, 0.06], c: rS() > 0.3 ? 0x34424f : 0x5b6f80 }); balc.push({ p: [xc, y - 0.8, zf - s * 0.35], s: [w - 0.5, 0.12, 0.7], c: 0x9a8f80 }); }
        x += w;
      }
    }
    inst(scene, kit.mat(0xffffff), walls, boxG); inst(scene, kit.mat(0xffffff), roofs, boxG); inst(scene, kit.mat(0xffffff), shut, boxG, false);
    inst(scene, kit.mat(0xffffff), signs, boxG, false); inst(scene, kit.mat(0xffffff, { roughness: 0.4 }), wins, boxG, false); inst(scene, kit.mat(0xffffff), balc, boxG); }
  kit.city(scene, [-160, 16, 120, 110], { seed: 4, minH: 5, maxH: 16, cell: 11, fill: 0.85 });
  kit.city(scene, [-160, -110, 60, -16], { seed: 5, minH: 5, maxH: 16, cell: 11, fill: 0.85 });
  { const rT = rng(17); for (let k = 0; k < 30; k++) { const x = -150 + rT() * 270, z = (rT() > 0.5 ? 1 : -1) * (17 + rT() * 40); kit.tree(scene, [x, 0, z], 1.6 + rT()); } }

  // ---------------- station (east) ----------------
  kit.box(scene, [44, 0.9, 3.4], 0xcfc7b8, [86, 0, -3.3]);                         // platform
  kit.box(scene, [44, 0.08, 0.3], 0xf2c14e, [86, 0.9, -1.75]);
  const station = new THREE.Group(); scene.add(station);
  kit.box(station, [24, 5, 7], 0xe9dfc9, [86, 0, -11]); kit.box(station, [25, 0.5, 8], 0x9c4a3a, [86, 5, -11]);
  for (let k = 0; k < 6; k++) kit.box(station, [1.6, 2.4, 0.1], 0x34424f, [76 + k * 4, 1.4, -7.45]);
  for (let x = 68; x <= 104; x += 6) kit.rod(scene, [x, 0.9, -4.2], [x, 4.6, -4.2], 0.12, 0x6d737a);
  kit.box(scene, [40, 0.25, 3.6], 0x7d4a3a, [86, 4.6, -3.6]);                        // canopy (edge at z = -1.8, above train roof)
  const clockFace = kit.box(scene, [1.6, 1.6, 0.15], 0xffffff, [86, 2.5, -7.5]);

  // ---------------- stalls ----------------
  const NS = 29, X0 = -56, PITCH = 4;
  const PRODUCE = [[0xf2b632, 0xe8a02a], [0xd9443a, 0xb8322b], [0x7fbf4e, 0x5e9a3a], [0xe8e2d6, 0xc9d3dc], [0xe07b39, 0xf09a4a], [0x9b5fb4, 0x7d4a96], [0xf6d77a, 0xe8c45a]];
  const STRIPE = [[0xd94a3d, 0xf4efe6], [0x2f74c0, 0xf4efe6], [0x2e9e6e, 0xf4efe6], [0xf0a030, 0xf4efe6], [0x7a4fb0, 0xf2e9da], [0x2fa3b8, 0xf4efe6]];
  const awnLen = 2.75, PZ = 3.4, PH = 2.6;
  const stalls = [], rP = rng(23);
  const sphG = new THREE.IcosahedronGeometry(1, 0), fishG = new THREE.SphereGeometry(1, 6, 4);
  for (const s of [-1, 1]) for (let k = 0; k < NS; k++) {
    const x = X0 + k * PITCH + (s > 0 ? 0 : 2) * 0, g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    const st = { x, s, g, k, umb: (k * 7 + (s > 0 ? 3 : 0)) % 5 === 2, mango: s > 0 && k === 15 };
    // trays (low, under the train body overhang)
    const trayM = kit.mat(0x6d6a63);
    const produce = [];
    for (const dx of [-1.0, 1.0]) {
      kit.box(g, [1.7, 0.1, 0.48], 0, [dx, 0.02, s * 1.28], { material: trayM });
      const pc = st.mango ? [0xf2b632, 0xe89a2a] : PRODUCE[Math.floor(rP() * PRODUCE.length)], fish = !st.mango && rP() < 0.2;
      for (let n = 0; n < 9; n++) { const r = 0.07 + rP() * 0.035; produce.push({ p: [dx - 0.7 + (n % 5) * 0.35 + rP() * 0.05, 0.13 + r * 0.6, s * (1.18 + Math.floor(n / 5) * 0.2)], s: fish ? [r * 2.2, r * 0.6, r * 0.9] : [r * (st.mango ? 1.3 : 1), r * 0.9, r], r: rP() * 3, c: pc[n % 2] }); }
    }
    inst(g, kit.mat(0xffffff), produce, sphG);
    // basket (slides back), crates, vendor
    const basket = new THREE.Group(); g.add(basket);
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.45, 8), kit.mat(0xb58a52)); bm.position.y = 0.23; bm.castShadow = true; basket.add(bm);
    const bp = kit.mat(PRODUCE[Math.floor(rP() * PRODUCE.length)][0]); for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(sphG, bp); m.scale.setScalar(0.09); m.position.set((n % 2 - 0.5) * 0.18, 0.47, (Math.floor(n / 2) - 0.5) * 0.18); basket.add(m); }
    basket.position.set(rP() - 0.5, 0, s * 1.75);
    const crates = new THREE.Group(); g.add(crates); kit.box(crates, [0.8, 0.5, 0.6], 0x8a6a44, [1.2, 0, s * 2.6]); kit.box(crates, [0.7, 0.45, 0.55], 0x9c7a50, [1.25, 0.5, s * 2.62]);
    const vendor = kit.person(g, [-0.9, -0.42, s * 2.75], 0.88); vendor.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    const stool = kit.box(g, [0.4, 0.38, 0.4], 0x3a6ea5, [-0.9, 0, s * 2.95]);
    // pole
    const pole = kit.rod(g, [0, 0, s * PZ], [0, PH, s * PZ], 0.06, 0x6d737a);
    // awning: pivot at the pole top, strips reaching toward the rails (local -s*z)
    const piv = new THREE.Group(); piv.position.set(0, PH, s * PZ); g.add(piv);
    const ext = new THREE.Group(); piv.add(ext);
    if (!st.umb) {
      const cols = STRIPE[(k * 3 + (s > 0 ? 1 : 4)) % STRIPE.length];
      for (let n = 0; n < 4; n++) kit.box(ext, [0.95, 0.05, awnLen], 0, [-1.425 + n * 0.95, 0, -s * awnLen / 2], { material: kit.mat(cols[n % 2]) });
      kit.box(ext, [3.8, 0.25, 0.05], 0, [0, -0.12, -s * awnLen], { material: kit.mat(cols[0]) });   // valance
      kit.rod(ext, [-1.9, 0, 0], [-1.9, 0, -s * awnLen], 0.03, 0x555b61); kit.rod(ext, [1.9, 0, 0], [1.9, 0, -s * awnLen], 0.03, 0x555b61);
    }
    // umbrella (instead of an awning): canopy at z = s*2.4
    let umb = null;
    if (st.umb) {
      umb = new THREE.Group(); umb.position.set(0, 0, s * 2.35); g.add(umb);
      kit.rod(umb, [0, 0, 0], [0, 2.5, 0], 0.04, 0x555b61);
      const cols = STRIPE[(k + 2) % STRIPE.length];
      const can = new THREE.Mesh(new THREE.ConeGeometry(1, 0.5, 8, 1, true), kit.mat(cols[0])); can.material.side = THREE.DoubleSide; can.castShadow = true; can.position.y = 2.45; umb.add(can);
      umb.userData.can = can;
      piv.visible = false;
    }
    Object.assign(st, { basket, vendor, piv, ext, umbG: umb, stool, crates, pole });
    stalls.push(st);
  }
  const mangoStall = stalls.find(s => s.mango);

  // naive tall stalls straddling the rails (S1-S2)
  const tall = []; for (let k = 0; k < 8; k++) { const g = new THREE.Group(); g.position.set(-40 + k * 10, 0, 0); scene.add(g);
    const c = STRIPE[k % STRIPE.length][0];
    for (const dx of [-1.6, 1.6]) for (const dz of [-1.8, 1.8]) kit.rod(g, [dx, 0, dz], [dx, 3.2, dz], 0.07, 0x6d737a);
    kit.box(g, [3.6, 0.15, 4.0], c, [0, 3.2, 0]); kit.box(g, [3.0, 0.9, 3.4], 0xb08a5a, [0, 0, 0]); kit.box(g, [2.8, 0.25, 3.2], 0xf2b632, [0, 0.9, 0]);
    g.visible = false; tall.push(g); }

  // ---------------- train (2 short diesel railcars) ----------------
  const bodyM = kit.mat(0xece4d2), bandM = kit.mat(0x2f6a8f), winM = kit.mat(0x2d3a46, { roughness: 0.3 }), darkM = kit.mat(0x2a2c30), roofM = kit.mat(0x9aa0a6), lampM = kit.mat(0xfff4c0, { emissive: 0xfff0a0, emissiveIntensity: 1.2 });
  const CARL = 18, TL = 2 * CARL + 0.8, TW = 3.0;
  function railcar(front) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [CARL, 2.5, TW], 0, [0, 1.05, 0], { material: bodyM });
    kit.box(g, [CARL + 0.04, 0.4, TW + 0.04], 0, [0, 1.35, 0], { material: bandM });
    for (let w = -7.5; w <= 7.6; w += 1.9) kit.box(g, [1.3, 0.85, TW + 0.06], 0, [w, 2.55, 0], { material: winM });
    kit.box(g, [CARL - 0.2, 0.35, TW - 0.3], 0, [0, 3.55, 0], { material: roofM });
    for (const bx of [-6, 6]) kit.box(g, [2.6, 0.75, 1.5], 0, [bx, 0.28, 0], { material: darkM });
    if (front) { kit.box(g, [0.08, 1.0, 2.4], 0, [CARL / 2 + 0.01, 2.55, 0], { material: winM }); for (const z of [-0.9, 0.9]) kit.box(g, [0.1, 0.22, 0.4], 0, [CARL / 2 + 0.02, 1.6, z], { material: lampM }); }
    g.visible = false; return g;
  }
  const mkTrain = () => [railcar(true), railcar(false)];
  const trainA = mkTrain(), trainB = mkTrain();
  // place: front x, dir (+1 east / -1 west)
  function placeTrain(tr, xf, dir = 1) { tr.forEach((c, n) => { c.visible = true; c.position.set(xf - dir * (CARL / 2 + n * (CARL + 0.8)), 0.0, 0); c.rotation.y = dir > 0 ? 0 : Math.PI; }); }
  const hideTrain = tr => tr.forEach(c => (c.visible = false));
  // red ghost outline of the train body (S7)
  const ghostM = kit.mat(0xff4a3a, { unique: true, transparent: true, opacity: 0.35, emissive: 0xff3020, emissiveIntensity: 0.6 });
  const ghost = kit.box(scene, [TL, 2.7, TW], 0, [0, 1.0, 0], { material: ghostM }); ghost.castShadow = false; ghost.visible = false;
  const ghostEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(TL, 2.7, TW)), new THREE.LineBasicMaterial({ color: 0xff2a1a })); scene.add(ghostEdge); ghostEdge.visible = false;
  // clearance lines (S4): along the body's lower edges
  const clrM = kit.mat(0xff4a3a, { unique: true, emissive: 0xff3020, emissiveIntensity: 0.8 });
  const clr = [-1, 1].map(s => { const m = kit.box(scene, [40, 0.05, 0.05], 0, [0, 0.98, s * (TW / 2 + 0.02)], { material: clrM, center: true }); m.castShadow = false; m.visible = false; return m; });
  // warning bell (S8)
  const bell = new THREE.Group(); scene.add(bell); bell.position.set(-9, 5.6, 0);
  { const bmM = kit.mat(0xf2c14e, { metalness: 0.5, roughness: 0.35, emissive: 0x6a4a00, emissiveIntensity: 0.5 }); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.6, 0.8, 12, 1, true), bmM); cup.material.side = THREE.DoubleSide; bell.add(cup); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), bmM); knob.position.y = 0.45; bell.add(knob); kit.box(bell, [0.12, 0.5, 0.12], 0x555b61, [0, 0.55, 0]); }
  const bellArm = kit.box(scene, [0.06, 0.06, 12.4], 0x555b61, [-9, 6.3, 0]);
  const ringsM = kit.mat(0xfff2a0, { unique: true, transparent: true, opacity: 0.8, emissive: 0xffd24a, emissiveIntensity: 1 });
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 24), ringsM); m.visible = false; scene.add(m); return m; });

  // ---------------- people ----------------
  const SHIRT = [0x3b6ea5, 0xd9534f, 0xf2b632, 0x3aa17e, 0xe07b39, 0xffffff, 0x8c5fc4, 0x2a2a2a];
  const dressed = (x, z, k) => { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.27, 0.55, 8), kit.mat(SHIRT[k % SHIRT.length])); top.position.y = 0.98; top.castShadow = true; g.add(top);
    if (k % 3 === 0) { const hat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.2, 10), kit.mat(0xd8c08a)); hat.position.y = 1.75; g.add(hat); }
    if (k % 4 === 1) kit.box(g, [0.3, 0.3, 0.2], 0xe8e2d6, [0.3, 0.55, 0]);
    g.position.set(x, 0, z); return g; };
  stalls.forEach((st, n) => { const top = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.27, 0.55, 8), kit.mat(SHIRT[(n * 5) % SHIRT.length])); top.position.y = 0.98; st.vendor.add(top); });
  // shoppers wander around home spots (homes avoid the camera paths at x -30..-10 and 0..30)
  const shoppers = []; { const r = rng(31); for (let k = 0; k < 34; k++) { let hx; do { hx = -58 + r() * 116; } while ((hx > -31 && hx < -8) || (hx > -2 && hx < 31)); const z = (r() - 0.5) * 1.6; shoppers.push({ g: dressed(hx, z, k), hx, z, side: z > 0 ? 1 : -1, ph: r() * 6, amp: 1.5 + r() * 2, sp: 0.25 + r() * 0.25 }); } }
  // sidewalk people in front of shophouses
  const walkers = []; { const r = rng(37); for (let k = 0; k < 26; k++) { const s = r() > 0.5 ? 1 : -1; walkers.push({ g: dressed(0, 0, k + 3), x0: -110 + r() * 180, z: s * (5.0 + r() * 0.5), v: (r() > 0.5 ? 1 : -1) * (0.9 + r() * 0.5) }); } }

  // ---------------- Gus, tag, vendor arm ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const wings = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const tagTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#ffd84a'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#c0392b'; g.font = '800 92px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SALE', 128, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const tag = new THREE.Group(); scene.add(tag); tag.visible = false;
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshStandardMaterial({ map: tagTex, side: THREE.DoubleSide, roughness: 0.8 })); tag.add(p); }
  const GT = V3(mangoStall.x + 0.6, 0.16, 1.28);                // Gus on the mango tray
  const tagVendor = dressed(mangoStall.x - 0.6, 2.5, 6); tagVendor.visible = false;
  const tagArm = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0x161616); tagArm.visible = false;
  // final perch: a wooden crate between the rails, behind the reopened market
  const GFX = -20;
  const crate = new THREE.Group(); crate.position.set(GFX, 0, 0); scene.add(crate);
  kit.box(crate, [0.95, 0.32, 0.75], 0x9c7a50, [0, 0.0, 0]); for (const y of [0.06, 0.22]) kit.box(crate, [0.97, 0.06, 0.77], 0x7a5a36, [0, y, 0]);
  crate.visible = false;
  const GFIN = V3(GFX, 0.33, 0);

  // ---------------- labels (HUD) ----------------
  const lab = (txt, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opts); s.visible = false; s.name = txt; return s; };
  const HUD = [];
  const SY = f => (1 - 2 * f) * 16 / 9;
  const hud = (txt, t0, t1, f, frac, opts) => { const s = lab(txt, opts); HUD.push({ s, t0, t1, sx: 0, sy: SY(f), frac }); return s; };
  const YEL = { color: '#fff1c4' }, RED = { color: '#ffd2c8' }, GOLD = { color: '#ffd76a' };
  const wFour = at(/^four|^4/i, T0(2), T0(2) + 1.6), wEight = at(/^eight|^8/i, T0(2) + 1.5, T1(2) - 1.2), wSpace = at(/space/i, T0(2) + 2, T1(2) - 0.2);
  const wLow = at(/low/i, T0(3), T0(3) + 1.6), wWider = at(/wider/i, T0(4), T0(4) + 1.6), wGlides = at(/glides/i, T0(4), T1(4) - 0.8);
  const wSun = at(/sun/i, T0(5), T0(5) + 1.6), wShade = at(/shade/i, T0(5), T1(5) - 0.1), wHinged = at(/hinged/i, T0(6), T1(6) - 1), wAcross = at(/across/i, T0(6), T1(6) - 0.4);
  const wRoof = at(/roof/i, T0(7), T0(7) + 1.2), wExactly = at(/exactly/i, T0(7), T1(7) - 0.6);
  const wPivot = at(/pivot/i, T0(8), T0(8) + 2.2), wBell = at(/bell/i, T0(8), T1(8) - 1.2), wSwing = at(/swing/i, T0(8), T1(8) - 0.5);
  const wBaskets = at(/baskets/i, T0(9), T0(9) + 0.6), wGap = at(/gap/i, T0(9), T1(9) - 0.8);
  const wHundred = at(/hundred/i, T0(10), T0(10) + 2.4), wTwenty = at(/twenty/i, T0(10) + 1, T1(10) - 0.8);
  const wThirty = at(/thirty/i, T0(11), T0(11) + 2.6), wWalk = at(/walk/i, T0(11), T1(11) - 0.2);
  const wPasses = at(/passes/i, T0(12), T0(12) + 2.4), wDrop = at(/drop/i, T0(12), T0(12) + 3), wReopens = at(/reopens/i, T0(12), T1(12) - 0.3);
  const wFlat = at(/flat/i, T0(13), T1(13) - 0.3), wTag = at(/tag/i, T0(14), T1(14) - 0.4);
  const w1905 = at(/nineteen|1905/i, T0(15), T0(15) + 3), wRefused = at(/refused/i, T0(15), T1(15) - 0.3);
  const wCentury = at(/century/i, T0(16), T0(16) + 1.2), wEight2 = at(/^eight|^8/i, T0(16) + 1, T1(16) - 0.3);
  hud('WORKING RAILWAY', 0.9, T0(1), 0.2, 0.101);
  hud('NAIVE PLAN', T0(1) + 0.3, T0(2), 0.2, 0.115);
  hud('4 IN + 4 OUT', wFour, wSpace, 0.2, 0.115);
  hud('8× A DAY', wEight, T0(3), 0.34, 0.121, YEL);
  hud('BLOCKED!', wSpace, T0(3), 0.2, 0.101, RED);
  hud('KEEP IT LOW', wLow, T0(4), 0.2, 0.115, YEL);
  hud('TRAIN BODY', wWider, T0(5), 0.2, 0.115);
  hud('glides over', wGlides, T0(5), 0.34, 0.101, YEL);
  hud('SHADE!', wShade - 0.3, T0(6), 0.2, 0.135, GOLD);
  hud('HINGED AWNINGS', wHinged, T0(7), 0.2, 0.101);
  hud('CLASH!', wExactly, T0(8), 0.2, 0.135, RED);
  hud('THEY PIVOT', wPivot, T0(9), 0.2, 0.115);
  hud('DING DING!', wBell, T0(9), 0.34, 0.101, YEL);
  hud('BASKETS BACK', wBaskets, T0(10), 0.2, 0.108);
  hud('≈ 100 m', wHundred, T0(11), 0.2, 0.135, YEL);
  hud('≈ 20 cm spare', wTwenty, T0(11), 0.34, 0.101);
  hud('≈ 30 km/h avg', wThirty, T0(12), 0.2, 0.115, YEL);
  hud('here: walking pace', wWalk - 0.3, T0(12), 0.34, 0.088);
  hud('REOPENED', wReopens - 0.2, T0(13), 0.2, 0.135, GOLD);
  hud('1905', w1905, T0(16), 0.2, 0.149, GOLD);
  hud('STAYED PUT', wRefused, T0(16), 0.34, 0.108);
  hud('8× A DAY', wEight2, T0(17), 0.2, 0.121, YEL);
  hud('MAEKLONG RAILWAY MARKET', T0(17) + 0.5, T0(18), 0.18, 0.06);
  hud('Samut Songkhram · Thailand', T0(17) + 1.0, T0(18), 0.28, 0.045, YEL);
  const bHalf = kit.bubble(scene, 'Half price?!', [0, 0, 0], 1); bHalf.visible = false; bHalf.name = 'half';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';

  // ---------------- train timelines ----------------
  const VT = 5.5;
  const frontA = t => -88 + VT * (t - T0(9));                       // main pass (S8-S12), eastbound
  const frontB = t => 66 - 7 * Math.max(0, t - T0(16));             // departing westbound (S15-S17)
  // per-stall closedness 0..1 (awnings up, umbrellas shut)
  const bellT = wBell || T0(8) + 2;
  function closed(x, t) {
    if (t >= T0(8) && t < T0(13)) {
      const c = prog(t, bellT + 0.1 + (x + 60) * 0.012, 0.7, ease.inOut);
      const tailPass = T0(9) + (x + 3 + TL + 88) / VT;               // when the tail clears x + 3
      return c * (1 - prog(t, tailPass + 0.3, 0.9, ease.inOut));
    }
    if (t >= T0(16) - 0.2 && t < T0(18)) {
      const tc = T0(16) + Math.max(0, (66 - (x + 26)) / 7), to = T0(16) + (66 + TL - (x - 3)) / 7;
      return prog(t, tc - 1.0, 0.8) * (1 - prog(t, to, 0.9));
    }
    return 0;
  }
  function basketBack(x, t) {
    if (t >= T0(9) && t < T0(13)) { const c = prog(t, wBaskets - 0.1 + (x + 60) * 0.008, 0.6, ease.out); const tailPass = T0(9) + (x + 3 + TL + 88) / VT; return c * (1 - prog(t, tailPass + 0.8, 0.8)); }
    if (t >= T0(16) - 0.2 && t < T0(18)) { const tc = T0(16) + Math.max(0, (66 - (x + 24)) / 7), to = T0(16) + (66 + TL - (x - 3)) / 7; return prog(t, tc - 0.8, 0.6) * (1 - prog(t, to + 0.4, 0.8)); }
    return 0;
  }
  // stall appearance: hidden before S3; trays slide in during S3; pop wave from the station in S15
  const stallK = (st, t) => {
    if (t < T0(3)) return 0;
    if (t >= T0(15) && t < T0(16)) return prog(t, T0(15) + 0.5 + (70 - st.x) * 0.03, 0.5, ease.back);
    return 1;
  };
  const awnExt = (st, t) => {
    if (t < T0(5)) return 0;
    if (t < T0(7)) return prog(t, T0(5) + 0.6 + (st.x + 60) * 0.025, 0.9, ease.out);
    return 1;
  };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(17) - 0.2, 1.4);
    setGolden(gk);
    sun.target.position.set(0, 0, 0); sun.position.set(60 + 80 * gk, 160 - 110 * gk, 90); sun.target.updateMatrixWorld();

    tall.forEach((g, k) => { g.visible = t >= T0(1) && t < T0(3); if (g.visible) { const p = prog(t, T0(1) + 0.3 + k * 0.32, 0.45, ease.back); kit.popScale(g, p); } });

    const s3 = t >= T0(3) && t < T0(4);
    stalls.forEach(st => {
      const k = stallK(st, t);
      st.g.visible = k > 0.001; if (!st.g.visible) return;
      st.g.scale.setScalar(Math.max(0.001, k));
      st.g.position.z = s3 ? st.s * 3 * (1 - prog(t, T0(3) + 0.2 + (st.x + 60) * 0.02, 0.6, ease.out)) : 0;
      const e = awnExt(st, t), c = closed(st.x, t);
      st.piv.visible = !st.umb && e > 0.001;
      st.ext.scale.set(1, 1, Math.max(0.001, e));
      st.piv.rotation.x = st.s * (lerp(-0.09, Math.PI / 2 - 0.05, c) + (t >= T0(18) ? 0.035 * Math.sin(t * 2.6 + st.x * 0.7) : 0));
      if (st.umbG) { st.umbG.visible = t >= T0(5); const r = lerp(1.55, 0.22, c), can = st.umbG.userData.can; can.scale.set(r, lerp(1, 2.6, c), r); can.position.y = lerp(2.45, 2.15, c); st.umbG.scale.setScalar(st.umbG.visible ? Math.max(0.001, prog(t, T0(5) + 0.4 + (st.x + 60) * 0.02, 0.6, ease.back)) : 1); }
      const b = basketBack(st.x, t);
      st.basket.visible = t >= T0(5);
      st.basket.position.z = st.s * lerp(1.78, 2.25, b);
      const hideV = (t >= T0(4) && t < T0(5)) || (t >= T0(13) && t < T0(15) && st === mangoStall);
      st.vendor.visible = !hideV; st.crates.visible = st.stool.visible = st.pole.visible = !(t >= T0(4) && t < T0(5));
      st.vendor.rotation.y = (st.s > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.sin(t * 1.3 + st.k) * 0.3;
    });

    // shoppers on the tracks from S5; step aside to the lanes when the market closes
    shoppers.forEach((p, k) => {
      const onT = t >= T0(5) && !(t >= T0(15) && t < T0(16) && p.hx > 70 - (t - T0(15) - 0.5) / 0.03);
      p.g.visible = onT && !(t >= T0(18) - 0.1 && Math.abs(p.hx - GFX) < 14);
      if (!p.g.visible) return;
      const aside = Math.max(t >= T0(8) && t < T0(13) ? prog(t, bellT + 0.3 + (p.hx + 60) * 0.01, 0.9) * (1 - prog(t, T0(9) + (p.hx + 3 + TL + 88) / VT + 0.6, 1.0)) : 0, closed(p.hx, t), basketBack(p.hx, t));
      const x = p.hx + Math.sin(t * p.sp + p.ph) * p.amp;
      p.g.position.set(x, Math.abs(Math.sin(t * 6 + k)) * 0.05, lerp(p.z, p.side * 4.3, aside));
      p.g.rotation.y = Math.cos(t * p.sp + p.ph) > 0 ? 0 : Math.PI;
      if (aside > 0.05 && aside < 0.95) p.g.rotation.y = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    });
    walkers.forEach((w, k) => { const x = -110 + (((w.x0 + 110) + w.v * t) % 180 + 180) % 180; w.g.position.set(x, Math.abs(Math.sin(t * 6 + k)) * 0.05, w.z); w.g.rotation.y = w.v > 0 ? 0 : Math.PI; w.g.visible = t >= T0(3) && !(t >= T0(4) && t < T0(5) && Math.abs(x + 49) < 8); });

    // trains
    hideTrain(trainA); hideTrain(trainB); ghost.visible = ghostEdge.visible = false; clr.forEach(m => (m.visible = false));
    if (t >= T0(2) && t < T0(3)) { const k = prog(t, T0(2), D(2) * 0.75, ease.out); placeTrain(trainA, lerp(-95, -42.4, k)); }
    else if (t >= T0(4) && t < T0(5)) { const xf = -66 + 5 * (t - T0(4)); placeTrain(trainA, xf); clr.forEach(m => { m.visible = true; m.position.x = xf - TL / 2; m.scale.x = TL / 40; }); }
    else if (t >= T0(7) && t < T0(8)) { const xf = -66 + 9 * (t - T0(7)); ghost.visible = ghostEdge.visible = true; ghost.position.set(xf - TL / 2, 1.0 + 1.35, 0); ghostEdge.position.copy(ghost.position); }
    else if (t >= T0(8) && t < T0(13)) { const xf = frontA(t); if (xf > -140) placeTrain(trainA, xf); }
    if (t >= T0(15) && t < T0(18)) placeTrain(trainB, frontB(t), -1);

    // bell (S8)
    const bOn = t >= T0(8) && t < T0(9);
    bell.visible = bellArm.visible = bOn; bell.rotation.x = bOn && t > bellT - 0.1 ? Math.sin(t * 18) * 0.5 * (1 - prog(t, bellT + 2.0, 1)) : 0;
    rings.forEach((m, n) => { const d = t - bellT - n * 0.25; m.visible = bOn && d > 0 && d < 1.2; if (m.visible) { m.position.copy(bell.position); m.scale.setScalar(0.6 + d * 2.4); m.rotation.y = Math.PI / 2; m.material.opacity = 0.8 * (1 - d / 1.2); } });

    // Gus gag (S13-S14)
    let gOn = false; unfold(); gus.rotation.set(0, 0, 0); gus.scale.set(1, 1, 1); tag.visible = false; tagVendor.visible = false; tagArm.visible = false;
    if (t >= T0(13) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(0.62);
      const land = prog(t, T0(13) + 0.1, 1.2, ease.out), flat = prog(t, wFlat - 0.35, 0.45, ease.out);
      const pop = t >= T0(14) ? prog(t, wTag + 0.55, 0.35, ease.back) : 0;
      const sq = lerp(1, 0.4, flat * (1 - pop));
      gus.scale.set(0.62 * lerp(1, 1.15, flat * (1 - pop)), 0.62 * sq, 0.62 * lerp(1, 1.25, flat * (1 - pop)));
      gus.position.set(GT.x - 3 * (1 - land), GT.y + 2.6 * (1 - land) + pop * 0.25 * Math.max(0, Math.sin((t - wTag - 0.55) * 6)) , GT.z - 1.5 * (1 - land));
      gus.rotation.y = -0.4 + Math.sin(t * 2) * 0.04 + pop * 0.5;
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      if (t >= T0(14)) {
        tagVendor.visible = true; const walk = prog(t, T0(14), 0.9, ease.out);
        tagVendor.position.set(GT.x - 2.4 + 2.1 * walk, Math.abs(Math.sin(t * 6)) * 0.05 * (1 - walk), 2.55); tagVendor.rotation.y = -Math.PI / 2 + 0.3;
        const reach = prog(t, wTag - 0.45, 0.35, ease.out) * (1 - prog(t, wTag + 0.35, 0.35));
        const sh = V3(tagVendor.position.x + 0.15, 1.25, 2.4), hand = V3(lerp(sh.x + 0.3, GT.x, reach), lerp(0.9, 0.45, reach), lerp(2.2, GT.z + 0.15, reach));
        tagArm.visible = true; tagArm.position.copy(sh); tagArm.quaternion.setFromUnitVectors(V3(0, 1, 0), hand.clone().sub(sh).normalize()); tagArm.scale.y = sh.distanceTo(hand);
        const stuck = prog(t, wTag - 0.1, 0.25, ease.out);
        tag.visible = t >= wTag - 0.45; gus.updateMatrixWorld(true);
        const onGus = gus.localToWorld(V3(-0.15, 1.2, 0));
        tag.position.copy(stuck < 1 ? hand.clone().lerp(onGus, stuck) : onGus);
        tag.rotation.set(-0.25, 2.3, 0.1);
      }
    }
    if (t >= T0(18) - 0.05) {
      gOn = true; gus.scale.setScalar(1.0);
      const k = prog(t, T0(18) - 0.05, 0.55, ease.out);
      gus.position.set(GFIN.x - 2.2 * (1 - k), GFIN.y + 1.8 * (1 - k), GFIN.z + 1.0 * (1 - k));
      gus.userData.flap(t, k < 0.98); if (k >= 0.98) fold();
    }
    gus.visible = gOn;
    crate.visible = t >= T0(17);
  });
  const GTURN = 1.12;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  // S0: fast and low along the empty rails between the shophouses
  dir.follow(0, (t, u) => { const x = -118 + 15 * t + 2.2 * t * t * 0.3; return { pos: [x, 1.05 + 0.35 * Math.sin(t * 1.7), Math.sin(t * 1.1) * 0.6], look: [x + 12, 0.6 + 0.4 * u, Math.sin(t * 1.1 + 0.6) * 0.4] }; });
  // S1: tall naive stalls pop up along the rails
  dir.follow(T0(1), (t, u) => ({ pos: [lerp(-60, -52, u), lerp(4.8, 6.5, u), lerp(-3.2, 2.4, u)], look: [lerp(-28, -18, u), 1.6, 0] }));
  // S2: a railcar rolls up nose to nose with a tall stall
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(-27, -37, ease.cruise(u)), lerp(1.8, 4.2, u), lerp(4.4, 5.0, u)], look: [lerp(-50, -43, u), 2.0, 0] }));
  // S3: trays slide in; low along the rails
  dir.follow(T0(3), (t, u) => ({ pos: [lerp(-24, -14, u), lerp(1.5, 2.2, u), lerp(-0.4, 0.3, u)], look: [lerp(-10, 4, u), 0.3, 0] }));
  // S4: low side view: the railcar body passes over the trays
  dir.follow(T0(4), (t, u) => ({ pos: [lerp(-50, -56, u), lerp(1.0, 1.15, u), 4.6], look: [lerp(-53, -60, u), 0.9, 0.5] }));
  // S5-S6: under the awnings as they unroll, on the rails
  dir.follow(T0(5), (t, u) => { const k = (t - T0(5)) / (T0(7) - T0(5)); return { pos: [lerp(12, 24, k), lerp(1.45, 1.75, k), 0.15 * Math.sin(k * 3)], look: [lerp(26, 40, k), lerp(2.6, 2.0, k), 0] }; });
  // S7: the red ghost of the train pushes into the awnings
  dir.follow(T0(7), (t, u) => ({ pos: [lerp(-70, -63, u), lerp(5.6, 6.2, u), lerp(3.0, 2.2, u)], look: [lerp(-46, -40, u), 2.2, 0] }));
  // S8: high over the rails; the bell rings and the awnings swing up in a wave
  dir.follow(T0(8), (t, u) => ({ pos: [lerp(-34, -24, u), lerp(8.2, 9.2, u), lerp(-1.5, 0.5, u)], look: [lerp(-6, 6, u), 2.0, lerp(-1.2, 0, u)] }));
  // S9: low on the rails, baskets slide back, train approaching
  dir.follow(T0(9), (t, u) => ({ pos: [lerp(-26, -21, u), lerp(1.0, 1.3, u), lerp(0.4, -0.3, u)], look: [lerp(-46, -50, u), 1.0, 0] }));
  // S10: above and beside the crawling railcar
  dir.follow(T0(10), (t, u) => { const f = frontA(t); return { pos: [f - lerp(10, 5, u), lerp(8.4, 7.8, u), 3.0], look: [f - lerp(3, 1, u), 1.6, 0] }; });
  // S11: face to face with the railcar, backing away ahead of it
  dir.follow(T0(11), (t, u) => { const f = frontA(t); return { pos: [f + lerp(8.5, 6.8, u), lerp(2.0, 2.4, u), lerp(-0.5, 0.4, u)], look: [f, lerp(2.0, 1.8, u), 0] }; });
  // S12: behind the departing tail, the market snaps back open
  dir.follow(T0(12), (t, u) => { const tl = frontA(t) - TL; return { pos: [tl + lerp(2, 4, u), lerp(7.5, 6.8, u), lerp(-0.6, 0.6, u)], look: [tl - lerp(16, 14, u), 1.0, 0] }; });
  // S13-S14: Gus lies flat on the mango tray; vendor tags him
  dir.follow(T0(13), (t, u) => { const k = (t - T0(13)) / (T0(15) - T0(13)); return { pos: [GT.x + lerp(5.0, 1.5, ease.cruise(k)), lerp(2.1, 1.1, k), lerp(-0.1, -1.1, k)], look: [GT.x - 0.1 - 0.8 * (1 - k), 0.45 + 0.5 * (1 - k), GT.z] }; });
  // S15: from the station end, stalls bloom along the rails
  dir.follow(T0(15), (t, u) => ({ pos: [lerp(60, 50, u), lerp(9, 7.5, u), lerp(1.2, -0.8, u)], look: [lerp(30, 18, u), 1.5, 0] }));
  // S16: crane up over the awning roof as the train threads through
  dir.follow(T0(16), (t, u) => { const f = frontB(t); return { pos: [lerp(24, 14, u), lerp(10, 20, u), lerp(-2, 2, u)], look: [f + 8, 1.5, 0] }; });
  // S17: golden hour hero along the market
  dir.follow(T0(17), (t, u) => ({ pos: [lerp(-66, -54, u), lerp(14, 10, u), lerp(-3, 1, u)], look: [lerp(-14, -8, u), 2.5, 0] }));
  // S18: Gus on a crate between the rails; camera eases in alongside him
  const finCam = (t, u) => { const a = lerp(-0.4, 0.12, ease.cruise(u)), d = lerp(5.7, 5.0, u), c = V3(GFIN.x, GFIN.y + 0.6, GFIN.z);
    return { pos: [c.x + Math.cos(a) * d, c.y + lerp(0.85, 0.65, u), c.z + Math.sin(a) * d], look: [c.x - 0.3, c.y + 1.62, c.z] }; };
  dir.follow(T0(18), finCam);

  dir.punch([wFour, wEight, wSpace, wLow, wShade, wExactly, wBell, wHundred, wTwenty, wThirty, wReopens, wTag, w1905, wEight2, T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  const toScreen = (w, cam) => { const p = w.clone().applyMatrix4(cam.matrixWorldInverse), th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); return { sx: p.x / (-p.z * th), sy: p.y / (-p.z * th), d: -p.z }; };
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    if (t >= T0(18) - 0.05) { const dx = cam.position.x - gus.position.x, dz = cam.position.z - gus.position.z; gus.rotation.y = Math.atan2(-dz, dx) + GTURN; gus.updateMatrixWorld(true); }
    if (t >= wTag + 0.55 && t < T0(15)) { const s = toScreen(gus.localToWorld(V3(0.7, 1.6, 0)), cam); placeHud(bHalf, cam, clamp(s.sx - 0.1, -0.8, 0.2), clamp(s.sy + 0.12, SY(0.36), SY(0.14)), 0.09, prog(t, wTag + 0.55, 0.35, ease.back)); }
    else bHalf.visible = false;
    if (t >= T0(18) + 0.5) { const s = toScreen(gus.localToWorld(V3(0.7, 1.25, 0)), cam); placeHud(bNext, cam, clamp(s.sx + 0.2, -0.5, 0.55), Math.min(s.sy - 0.05, SY(0.6)), 0.1, prog(t, T0(18) + 0.5, 0.4, ease.back)); }
    else bNext.visible = false;
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: bellT, type: 'ding' }, { t: bellT + 0.35, type: 'ding' }, { t: wTag, type: 'pop' }, { t: T0(18) + 0.5, type: 'pop' }, { t: wSpace, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  if (CAMCHECK) {
    const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isSprite && o.material && !o.material.transparent) meshes.push(o); });
    const sides = new Map(); meshes.forEach(m => { sides.set(m, m.material.side); m.material.side = THREE.DoubleSide; });
    const rc = new THREE.Raycaster(), dirs = [V3(1, 0, 0), V3(-1, 0, 0), V3(0, 1, 0), V3(0, -1, 0), V3(0, 0, 1), V3(0, 0, -1)], bad = [];
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); scene.updateMatrixWorld(true);
      const vis = meshes.filter(m => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
      let inside = false, near = 99, inName = '';
      for (const d of dirs) { rc.set(camera.position, d); rc.far = 60; const h = rc.intersectObjects(vis, false)[0]; if (!h) continue; near = Math.min(near, h.distance); const n = h.face.normal.clone(); if (h.instanceId != null) { const im = new THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, im); n.transformDirection(im); } n.transformDirection(h.object.matrixWorld); if (n.dot(d) > 0.05 && h.object.geometry.type !== 'PlaneGeometry' && h.object.geometry.type !== 'ConeGeometry') { inside = true; inName = h.object.geometry.type + (h.object.isInstancedMesh ? 'I' : ''); } }
      if (inside || near < 0.45) bad.push(`${t.toFixed(1)}${inside ? 'IN:' + inName : ''}(${near.toFixed(2)})`);
    }
    meshes.forEach(m => (m.material.side = sides.get(m)));
    console.error('CAMCHECK ' + (bad.length ? bad.join(' ') : 'ok'));
  }
  if (ENDCHECK) {
    for (const t of [T0(18) + 0.6, T0(18) + 1.5, T0(18) + 2.5, END - 0.05]) {
      update(t); dir.apply(t); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = []; for (let a = 0; a < 24; a++) for (let b = 1; b < 12; b++) { const th = a / 24 * Math.PI * 2, ph = b / 12 * Math.PI; pts.push(V3(Math.sin(ph) * Math.cos(th) * 0.675, 0.6 + Math.cos(ph) * 0.45, Math.sin(ph) * Math.sin(th) * 0.45)); }
      const sc = pts.map(p => toScreen(gus.localToWorld(p), camera));
      const xs = sc.map(s => 0.5 + s.sx / 2);
      const head = toScreen(gus.localToWorld(V3(0.68, 1.47, 0)), camera), feet = toScreen(gus.localToWorld(V3(0.05, 0, 0)), camera), cen = toScreen(gus.localToWorld(V3(0, 0.6, 0)), camera);
      console.error(`ENDCHECK t=${t.toFixed(2)} bodyW=${((Math.max(...xs) - Math.min(...xs)) * 100).toFixed(1)}% centreY=${((0.5 - cen.sy * 9 / 32) * 100).toFixed(1)}% headTop=${((0.5 - head.sy * 9 / 32) * 100).toFixed(1)}% feetY=${((0.5 - feet.sy * 9 / 32) * 100).toFixed(1)}% centreX=${((0.5 + cen.sx / 2) * 100).toFixed(1)}%`);
    }
  }
  return { director: dir, update, sfx };
}

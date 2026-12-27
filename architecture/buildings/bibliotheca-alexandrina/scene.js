// Bibliotheca Alexandrina: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Disc centre at the origin, sea to the north (-z), sun from the south (+z), city to the south.
// The library is a rigid tilted cylinder (R = 80): roof plane = local y 0 of group `disc`, wall hangs below.
import { withFollow, screenPlace, toScreen, setRod, unitRod, graniteTexture, glyphTexture, palm, bandShape } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const inR = (t, a, b) => t >= T0(a) && (b + 1 >= N || t < T0(b + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.3) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const pk = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const K = ease.cruise;

  renderer.localClippingEnabled = true;
  const cut = new THREE.Plane(V3(-1, 0, 0), 1e5);        // section cut: keeps x <= constant
  const clip = [cut];

  // ---------------- dimensions ----------------
  const R = 80, TILT = -0.21, Y_FINAL = 15, Y_HIGH = 36, WALL_H = 72;
  const SEA_Z = -112, ROAD_Z0 = -100, ROAD_Z1 = -86;

  // footprint of the finished building at ground level (tilted cylinder cut by y=0, roof chord at the north)
  const ST = Math.sin(TILT), CT = Math.cos(TILT), RC = Math.tan(-TILT);
  const FOOT = [];
  { const zChord = (-Y_FINAL / -ST) * CT;   // roof meets the ground here (world z)
    for (let k = 0; k < 160; k++) { const f = k / 160 * Math.PI * 2, x = (R + 0.25) * Math.sin(f), zl = (R + 0.25) * Math.cos(f);
      const yl = (zl * ST - Y_FINAL) / CT;
      if (yl <= 0) FOOT.push([x, yl * ST + zl * CT]); else FOOT.push([x, Math.max(zChord, yl * 0 + zChord)]); } }
  const footPath = (P) => { FOOT.forEach(([x, z], i) => (i ? P.lineTo(x, -z) : P.moveTo(x, -z))); P.closePath(); return P; };
  // ---------------- ground, sea, Corniche ----------------
  {
    const sh = new THREE.Shape(); sh.moveTo(-1600, -SEA_Z); sh.lineTo(1600, -SEA_Z); sh.lineTo(1600, -1600); sh.lineTo(-1600, -1600); sh.closePath();
    const hole = footPath(new THREE.Path()); sh.holes.push(hole);
    const g = new THREE.Mesh(new THREE.ShapeGeometry(sh, 64), kit.mat(0xe3d3b4)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  }
  kit.water(scene, [3200, 1600], [0, -0.8, SEA_Z - 800]);
  kit.box(scene, [3200, 1.6, 3], 0xcbbd9f, [0, -1.2, SEA_Z + 1.5]);                              // sea wall
  kit.box(scene, [3200, 0.12, 12], 0xd8c9a8, [0, 0, -106]);                                      // promenade
  kit.box(scene, [3200, 0.1, ROAD_Z1 - ROAD_Z0], 0x55595e, [0, 0, (ROAD_Z0 + ROAD_Z1) / 2]);    // the Corniche road
  for (let x = -1600; x < 1600; x += 9) kit.box(scene, [4.5, 0.12, 0.3], 0xf4f1ea, [x, 0.1, (ROAD_Z0 + ROAD_Z1) / 2]);
  // striped kerb along the promenade (close detail for the hook)
  {
    const kg = new THREE.BoxGeometry(1.5, 0.35, 0.5), list = [];
    for (let x = -600; x < 600; x += 1.5) list.push(x);
    const kw = new THREE.InstancedMesh(kg, kit.mat(0xffffff), list.length); const m = new THREE.Matrix4(); const col = new THREE.Color();
    list.forEach((x, i) => { m.makeTranslation(x, 0.18, ROAD_Z0 - 0.3); kw.setMatrixAt(i, m); kw.setColorAt(i, col.set(i % 2 ? 0x2b2b2b : 0xf2f2f2)); });
    scene.add(kw);
  }
  const palms = [];
  for (let x = -420; x < 420; x += 9) palms.push(palm(kit, scene, [x, 0, -107.5], 7 + ((x * 7) % 3 + 3) % 3, Math.abs(x)));
  for (let x = -420; x < 420; x += 14) { if (x > -200 && x < -50) continue; kit.box(scene, [0.25, 6, 0.25], 0x3c4248, [x + 4.5, 0, -101.2]); kit.box(scene, [1.6, 0.25, 0.4], 0x3c4248, [x + 4.0, 6, -101.2]); }
  // parasols + benches on the promenade
  const rP = rng(9);
  for (let x = -400; x < 400; x += 23) {
    const c = [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0xffffff][Math.floor(rP() * 4)];
    kit.box(scene, [0.12, 2.4, 0.12], 0x666666, [x, 0, -109.5]);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 8), kit.mat(c)); top.position.set(x, 2.6, -109.5); top.castShadow = true; scene.add(top);
  }
  // city: warm mid-rise blocks south, east and west of the plaza
  {
    const rC = rng(31), cols = [0xe9dcc2, 0xd9c6a3, 0xf0e6d2, 0xcdb894, 0xe4cfae, 0xbfae92];
    const geo = new THREE.BoxGeometry(1, 1, 1), mats = cols.map(c => kit.mat(c));
    const add = (x0, z0, x1, z1, cell) => {
      for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
        if (rC() > 0.85) continue;
        const w = cell * (0.6 + rC() * 0.3), d = cell * (0.6 + rC() * 0.3), h = 10 + Math.pow(rC(), 1.6) * 40;
        const b = new THREE.Mesh(geo, mats[Math.floor(rC() * mats.length)]); b.scale.set(w, h, d); b.position.set(x + cell / 2, h / 2, z + cell / 2); b.castShadow = b.receiveShadow = true; scene.add(b);
        if (h > 14) { const wb = new THREE.Mesh(geo, kit.mat(0x5d6670, { roughness: 0.4 })); wb.scale.set(w + 0.1, 1.1, d + 0.1); for (let y = 4; y < h - 2; y += 4) { const c = wb.clone(); c.position.set(x + cell / 2, y, z + cell / 2); scene.add(c); } }
      }
    };
    add(-520, 125, 520, 520, 26); add(-520, -80, -150, 125, 26); add(150, -80, 520, 125, 26);
  }
  // cars on the Corniche (both directions)
  const cars = [];
  for (let n = 0; n < 34; n++) {
    const lane = n % 4, dirn = lane < 2 ? 1 : -1, z = [-89, -92, -95, -98][lane];
    cars.push({ c: kit.car(scene, [0, 0, z], style.PALETTE.cars[n % 7], dirn > 0 ? 0 : Math.PI), x0: (n * 53) % 800, v: dirn * (11 + (n % 5) * 1.5), z });
  }
  on(t => cars.forEach(c => { c.c.position.x = -400 + ((((c.x0 + c.v * t) % 800) + 800) % 800); }));
  // boats on the sea
  const boats = [];
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [10, 1.8, 3.4], [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 4], [0, -0.7, 0]);
    kit.box(g, [3.8, 2, 2.8], 0xf4f1ea, [-1.5, 1.1, 0]);
    if (n % 3 === 0) { kit.box(g, [0.25, 9, 0.25], 0xdddddd, [1, 1, 0]); const sail = kit.box(g, [3.6, 7, 0.1], 0xffffff, [2.8, 2, 0]); }
    const wake = kit.box(g, [16, 0.05, 2.4], 0xe8f4fa, [-13, -0.72, 0]); wake.castShadow = false;
    boats.push({ g, z: -135 - (n * 23) % 160, v: (n % 2 ? 1 : -1) * (5 + (n % 4) * 1.5), x0: n * 67 });
  }
  on(t => boats.forEach((b, n) => { b.g.position.set(-400 + ((((b.x0 + b.v * t) % 800) + 800) % 800), Math.sin(t * 1.6 + n) * 0.15, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.z = Math.sin(t * 1.3 + n) * 0.03; }));
  // promenade walkers
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, -104.3 - (n % 4) * 1.2]), x0: (n * 37) % 600, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) });
  on(t => walkers.forEach((w, n) => { w.p.position.x = -300 + ((((w.x0 + w.v * t) % 600) + 600) % 600); w.p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.08; }));

  // the sun (a sprite in the southern sky)
  const sunDisc = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(255,250,215,1)'); gr.addColorStop(0.35, 'rgba(255,228,120,0.95)'); gr.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); s.scale.set(150, 150, 1); scene.add(s); return s;
  })();
  const SUN_DIR = V3(120, 200, 140).normalize();
  sunDisc.position.copy(SUN_DIR.clone().multiplyScalar(900));

  // the plot (sandy plug over the hole until the disc sinks)
  const plug = new THREE.Mesh(new THREE.ShapeGeometry(footPath(new THREE.Shape())), kit.mat(0xd7c39c)); plug.rotation.x = -Math.PI / 2; plug.position.y = 0.02; plug.receiveShadow = true; scene.add(plug);
  const plotFence = [];
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; plotFence.push(kit.box(scene, [0.15, 1.2, 0.15], 0xe86a5c, [Math.sin(a) * (R + 2), 0, Math.cos(a) * (R + 2)])); }

  // ---------------- S1-S2 glass box ----------------
  const BOX = { w: 130, h: 24, d: 90 };
  const glassBox = new THREE.Group(); scene.add(glassBox);
  const glassMat = kit.mat(0x9fd0ea, { unique: true, transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.2 });
  const gb = new THREE.Mesh(new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d), glassMat); gb.position.y = BOX.h / 2; glassBox.add(gb);
  const frameM = kit.mat(0xe8ecef);
  for (let x = -BOX.w / 2; x <= BOX.w / 2; x += 13) for (const z of [-BOX.d / 2, BOX.d / 2]) kit.box(glassBox, [0.5, BOX.h, 0.5], 0, [x, 0, z], { material: frameM });
  for (let z = -BOX.d / 2; z <= BOX.d / 2; z += 15) for (const x of [-BOX.w / 2, BOX.w / 2]) kit.box(glassBox, [0.5, BOX.h, 0.5], 0, [x, 0, z], { material: frameM });
  kit.box(glassBox, [BOX.w, 0.5, BOX.d], 0, [0, 12, 0], { material: kit.mat(0xd9d4cb, { transparent: true, opacity: 0.9 }) });
  kit.box(glassBox, [BOX.w + 1, 0.6, BOX.d + 1], 0, [0, BOX.h, 0], { material: frameM });
  // bookshelves: instanced book blocks with colours that bleach
  const bookCols = [0xc0392b, 0x2e6fb0, 0x2f8f5b, 0x8e44ad, 0xd68910, 0x1f3a5f, 0xa04000];
  const bookList = [];
  for (const fy of [0.3, 12.5]) for (let zr = -36; zr <= 36; zr += 8) for (let x = -58; x <= 58; x += 4.6) for (let lv = 0; lv < 4; lv++) bookList.push([x, fy + 0.5 + lv * 1.05, zr]);
  const books = new THREE.InstancedMesh(new THREE.BoxGeometry(4.3, 0.85, 1.0), kit.mat(0xffffff), bookList.length);
  const bookBase = [];
  { const m = new THREE.Matrix4(), c = new THREE.Color(), rb = rng(4);
    bookList.forEach((p, i) => { m.makeTranslation(...p); books.setMatrixAt(i, m); const cc = new THREE.Color(bookCols[Math.floor(rb() * bookCols.length)]); bookBase.push(cc); books.setColorAt(i, cc); }); }
  books.castShadow = true; glassBox.add(books);
  const boxReaders = [];
  for (let n = 0; n < 40; n++) { const p = kit.person(glassBox, [-56 + (n * 29) % 112, n % 2 ? 0.3 : 12.75, -40 + ((n * 17) % 8) * 1 + (n % 9) * 9.5 - 0.5], 1.3); boxReaders.push(p); }
  const PALE = new THREE.Color(0xf1ead8), HOT = new THREE.Color(0xffa060), GL = new THREE.Color(0x9fd0ea);
  // sunbeams into the box
  const beamMat = kit.mat(0xffd84a, { unique: true, transparent: true, opacity: 0.55, emissive: 0xffc400, emissiveIntensity: 0.9 });
  const beams = [];
  { const rb = rng(12); for (let n = 0; n < 16; n++) { const tgt = V3(-55 + rb() * 110, 0.5 + (n % 2) * 12.5, -38 + rb() * 70); const m = unitRod(scene, 0.55, beamMat, 6); beams.push({ m, tgt, from: tgt.clone().addScaledVector(SUN_DIR, 90) }); m.visible = false; } }
  const shimmer = [];
  for (let n = 0; n < 18; n++) { const m = unitRod(scene, 0.25, kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.5 }), 5); m.visible = false; shimmer.push({ m, x: -60 + n * 7, z: -30 + (n * 13) % 60 }); }

  // ---------------- the disc ----------------
  const disc = new THREE.Group(); scene.add(disc);
  const granTex = graniteTexture(3); granTex.repeat.set(40, 9);
  const wallMat = new THREE.MeshStandardMaterial({ map: granTex, roughness: 0.85, side: THREE.DoubleSide, clippingPlanes: clip, clipShadows: true });
  const wallGeo = new THREE.CylinderGeometry(R, R, WALL_H, 160, 1, true); wallGeo.translate(0, -WALL_H / 2, 0);
  const wall = new THREE.Mesh(wallGeo, wallMat); wall.castShadow = wall.receiveShadow = true; disc.add(wall);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc9d0d6, roughness: 0.35, metalness: 0.55, side: THREE.DoubleSide, clippingPlanes: clip, clipShadows: true });
  const roof = new THREE.Mesh(new THREE.CircleGeometry(R, 160), roofMat); roof.rotation.x = -Math.PI / 2; roof.castShadow = roof.receiveShadow = true; disc.add(roof);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.5, R + 0.5, 1.4, 160, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide, clippingPlanes: clip })); rim.position.y = 0.2; disc.add(rim);
  const rimCap = new THREE.Mesh(new THREE.RingGeometry(R - 0.4, R + 0.55, 160), rim.material); rimCap.rotation.x = -Math.PI / 2; rimCap.position.y = 0.9; disc.add(rimCap);
  // ceiling seen from inside: pale with glowing skylight strips
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: clip });
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(R - 0.4, 120), ceilMat); ceil.rotation.x = Math.PI / 2; ceil.position.y = -1.0; disc.add(ceil);
  const stripMat = new THREE.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0xcfeaff, emissiveIntensity: 0.9, side: THREE.DoubleSide, clippingPlanes: clip });
  for (let z = -72; z <= 72; z += 8) { const w = 2 * Math.sqrt(R * R - z * z) - 6; if (w < 4) continue; const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.6), stripMat); s.rotation.x = Math.PI / 2; s.position.set(0, -1.1, z - 3.5); disc.add(s); }
  // roof panels: sawtooth "eyelids", sloping aluminium + vertical north-facing glass (two instanced meshes)
  const PA = 0.315, PH = 2.6, PL = 8;
  const plateGeo = new THREE.BoxGeometry(7.3, 0.25, Math.hypot(PL, PH)); plateGeo.rotateX(PA); plateGeo.translate(0, PH / 2, 0);
  const glassGeo = new THREE.BoxGeometry(7.3, PH, 0.25); glassGeo.translate(0, PH / 2, -PL / 2);
  const panelPos = [];
  for (let z = -72; z <= 72; z += PL) for (let x = -76; x <= 76; x += 7.6) if (Math.hypot(x, z) < R - 5) panelPos.push([x, z]);
  const plates = new THREE.InstancedMesh(plateGeo, new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.3, metalness: 0.6, clippingPlanes: clip }), panelPos.length);
  const glasses = new THREE.InstancedMesh(glassGeo, new THREE.MeshStandardMaterial({ color: 0xb4d6e8, roughness: 0.15, metalness: 0.3, emissive: 0x6b9bb8, emissiveIntensity: 0.45, clippingPlanes: clip }), panelPos.length);
  plates.castShadow = true; plates.receiveShadow = true; disc.add(plates, glasses);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V3(1, 1, 1), _p = V3(0, 0, 0);
  let panelK = -1;
  const setPanels = (k, t0, tt) => {
    if (k === panelK && k >= 0) return; panelK = k;
    panelPos.forEach(([x, z], i) => {
      const d = Math.hypot(x + 55, z + 40) / 150;   // wave outward from where the camera starts looking
      const kk = k < 0 ? clamp(prog(tt, t0 + d * 2.2, 0.45, ease.back), 0, 1.3) : k;
      _p.set(x, 0.05, z); _s.set(1, Math.max(0.001, kk), 1); _m.compose(_p, _q, _s);
      plates.setMatrixAt(i, _m); glasses.setMatrixAt(i, _m);
    });
    plates.instanceMatrix.needsUpdate = glasses.instanceMatrix.needsUpdate = true;
  };
  // carved glyph bands (24 segments) just outside the granite
  const glyphSegs = [];
  for (let k = 0; k < 24; k++) {
    const mt = new THREE.MeshStandardMaterial({ map: glyphTexture(k + 5), transparent: true, opacity: 0, depthWrite: false, roughness: 0.9, clippingPlanes: clip, polygonOffset: true, polygonOffsetFactor: -2 });
    const g = new THREE.CylinderGeometry(R + 0.12, R + 0.12, 34, 8, 1, true, k / 24 * Math.PI * 2, Math.PI * 2 / 24); g.translate(0, -19, 0);
    const m = new THREE.Mesh(g, mt); disc.add(m); glyphSegs.push({ m, mt, a: (k + 0.5) / 24 * Math.PI * 2 });
  }
  // 160 m dimension line across the roof
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const dimRod = unitRod(disc, 0.9, dimMat); dimRod.visible = false;
  const dimTicks = [-1, 1].map(s => { const m = kit.box(disc, [1.2, 8, 1.2], 0, [s * R, 1, 0], { material: dimMat }); m.visible = false; return m; });

  const discPose = t => {
    if (t < T0(3)) return null;
    const grow = prog(t, T0(3) + 0.15, 1.3, ease.out);
    const tilt = TILT * prog(t, Math.max(wt(/tilted/i, 3), T0(3) + 1.2), 1.6, ease.inOut);
    const sink = prog(t, wt(/sink/i, 6), 1.8, ease.inOut);
    return { s: grow, spin: (1 - grow) * 2.4, tilt, y: lerp(Y_HIGH, Y_FINAL, t >= T0(7) ? 1 : sink) };
  };
  // world position of a disc-local point in the final pose
  const finalM = new THREE.Matrix4().compose(V3(0, Y_FINAL, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT, 0, 0)), V3(1, 1, 1));
  const FW = (x, y, z) => V3(x, y, z).applyMatrix4(finalM);
  const roofY = (x, z) => Y_FINAL + Math.tan(-TILT) * z / 1;   // approx (small tilt)

  // ---------------- S7-S8 pit + ring wall ----------------
  const PZ = 2.5, PR = 83.5;
  const pit = new THREE.Group(); pit.position.z = PZ; scene.add(pit); pit.visible = false;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 34, 96, 1, true), kit.mat(0xa88a62, { unique: true }));
  soil.material.side = THREE.BackSide; soil.position.y = -17; pit.add(soil);
  const pitFloor = new THREE.Mesh(new THREE.CircleGeometry(PR, 96), kit.mat(0x8f7552)); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.y = -34; pit.add(pitFloor);
  // strata bands on the pit wall
  for (const y of [-6, -13, -21, -28]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(PR - 0.1, PR - 0.1, 1.2, 96, 1, true), kit.mat(0x8c6f4a, { unique: true })); b.material.side = THREE.BackSide; b.position.y = y; pit.add(b); }
  const diggers = [];
  for (let n = 0; n < 5; n++) { const g = new THREE.Group(); g.position.set(-40 + n * 20, -34, 10 - n * 6); pit.add(g); kit.box(g, [5, 2.2, 3], 0xf2b632, [0, 0.4, 0]); kit.box(g, [2, 1.8, 2.4], 0x333a40, [-1, 2.6, 0]); const arm = kit.box(g, [6, 0.6, 0.6], 0xf2b632, [3, 3, 0]); diggers.push({ g, arm }); }
  const trucks = [];
  for (let n = 0; n < 6; n++) { const c = kit.car(pit, [0, -34, 0], [0xf2b632, 0xe86a5c, 0xffffff][n % 3], 0); c.scale.setScalar(1.5); trucks.push(c); }
  const ripples = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 4, 24), kit.mat(0xe6f6ff, { unique: true, transparent: true, opacity: 0.8 })); m.rotation.x = Math.PI / 2; pit.add(m); ripples.push(m); }
  const pitWater = new THREE.Mesh(new THREE.CircleGeometry(PR - 0.2, 96), kit.mat(0x4f97bd, { unique: true, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.88 }));
  pitWater.rotation.x = -Math.PI / 2; pitWater.position.y = -34; pit.add(pitWater);
  const seepMat = kit.mat(0x6fc3e8, { unique: true, transparent: true, opacity: 0.85, emissive: 0x3aa0d0, emissiveIntensity: 0.4 });
  const seeps = [];
  for (let n = 0; n < 12; n++) { const a = Math.PI + (n - 5.5) * 0.11; const m = unitRod(pit, 0.7, seepMat, 6); seeps.push({ m, a, y: -4 - (n % 4) * 4 }); }
  const ringPanels = [];
  for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; const m = kit.box(pit, [7.5, 34, 1.4], k % 2 ? 0xc9c6be : 0x8f8c85, [0, 0, 0]); m.rotation.y = a; ringPanels.push({ m, a }); }

  // ---------------- S9-S10 interior terraces, desks, readers ----------------
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  const terrMat = new THREE.MeshStandardMaterial({ color: 0xe0cfae, roughness: 0.85, clippingPlanes: clip, clipShadows: true });
  const terrSide = new THREE.MeshStandardMaterial({ color: 0xd8c7a6, roughness: 0.9, clippingPlanes: clip });
  const TERR = [];
  const zcAt = y => (Y_FINAL - y) * RC, RZ = (R - 0.8) / CT;
  const inEll = (x, z, y, m = 0) => (x / (R - 0.8 - m)) ** 2 + ((z - zcAt(y)) / (RZ - m)) ** 2 < 1;
  const ZS = zcAt(12) + RZ, ZN = -70, BW = (ZS - ZN) / 7;
  for (let k = 0; k < 7; k++) {
    const z1 = ZS - k * BW, z0 = z1 - BW, top = 12 - k * 3.6;          // k=0 south (highest)
    const geo = new THREE.ExtrudeGeometry(bandShape(R - 0.8, z0, z1, 40, zcAt(top), RZ), { depth: top + 34, bevelEnabled: false });
    const m = new THREE.Mesh(geo, [terrMat, terrSide]); m.rotation.x = -Math.PI / 2; m.position.y = -34;   // extrude upward from -34 to top
    m.castShadow = m.receiveShadow = true; inside.add(m);
    TERR.push({ m, z0, z1, top });
  }
  const baseFloor = new THREE.Mesh(new THREE.CircleGeometry(R + 12, 96), new THREE.MeshStandardMaterial({ color: 0x9c8a70, clippingPlanes: clip }));
  baseFloor.rotation.x = -Math.PI / 2; baseFloor.position.set(0, -33.9, zcAt(-34)); baseFloor.visible = false; inside.add(baseFloor);
  // section cap: staircase profile on the cut plane (clipping leaves the solids hollow)
  { const sh = new THREE.Shape(); const P = (z, y) => [-z, y]; const pts = [P(ZN, -34)];
    for (let k = 6; k >= 0; k--) { const tr = TERR[k]; pts.push(P(tr.z0, tr.top), P(tr.z1, tr.top)); }
    pts.push(P(ZS, -34)); pts.forEach(([a, b], i) => (i ? sh.lineTo(a, b) : sh.moveTo(a, b))); sh.closePath();
    const cap = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0xcdb48c, roughness: 0.9, side: THREE.DoubleSide }));
    cap.rotation.y = Math.PI / 2; cap.position.x = -0.05; inside.add(cap);
    for (let k = 0; k < 7; k++) { const tr = TERR[k]; const e = kit.box(inside, [0.3, 0.9, tr.z1 - tr.z0], 0x8f7552, [0.1, tr.top - 0.9, (tr.z0 + tr.z1) / 2]); } }
  // desks and readers on the visible (x <= 0) half
  const deskList = [], readerList = [];
  { const rr = rng(77);
    TERR.forEach(({ z0, z1, top }, k) => {
      for (let z = z0 + 4; z < z1 - 2; z += 5) for (let x = -R + 6; x < -2; x += 6) {
        if (!inEll(x, z, top, 5)) continue;
        deskList.push([x, top, z, k]);
        if (rr() < 0.8) readerList.push([x + (rr() - 0.5) * 2, top, z + 1.3, k]);
        if (rr() < 0.45) readerList.push([x + (rr() - 0.5) * 2, top, z - 1.3, k]);
      }
    }); }
  const desks = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.9, 1.6).translate(0, 0.45, 0), new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.7, clippingPlanes: clip }), deskList.length);
  const lampsG = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.5, 0.4).translate(0, 1.15, 0), new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffd060, emissiveIntensity: 1, clippingPlanes: clip }), deskList.length);
  const rBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.34, 1.3, 7).translate(0, 0.65, 0), new THREE.MeshStandardMaterial({ color: 0x1d1d1d, clippingPlanes: clip }), readerList.length);
  const rHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8).translate(0, 1.55, 0), new THREE.MeshStandardMaterial({ color: 0x1d1d1d, clippingPlanes: clip }), readerList.length);
  desks.castShadow = rBody.castShadow = true; inside.add(desks, lampsG, rBody, rHead);
  const setInstances = (mesh, list, kOf) => { list.forEach((p, i) => { const k = kOf(p, i); _p.set(p[0], p[1], p[2]); _s.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k)); _m.compose(_p, _q, _s); mesh.setMatrixAt(i, _m); }); mesh.instanceMatrix.needsUpdate = true; };
  // soft light shafts from the north skylights
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.0, depthWrite: false, clippingPlanes: clip });
  const shafts = [];
  for (let k = 0; k < 7; k++) { const z = TERR[k].z0 + BW * 0.5; const yT = roofY(0, z) - 1.5, yB = TERR[k].top; const m = new THREE.Mesh(new THREE.BoxGeometry(70, yT - yB, 3.2), shaftMat); m.position.set(-38, (yT + yB) / 2, z - 3); m.rotation.x = -0.25; inside.add(m); shafts.push(m); }

  // ---------------- S5 north-light demo rays ----------------
  const rays = new THREE.Group(); scene.add(rays); rays.visible = false;
  const hotMat = kit.mat(0xffc93a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
  const coolMat = kit.mat(0xbfe6ff, { unique: true, emissive: 0x9fd8ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
  const hotRays = [], coolRays = [];
  const DEMO_X = 30.4, RAY_X = DEMO_X + 4.2;   // panel column (disc-local x) used for the demo
  const demoRows = [-8, 0, 8, 16, 24];
  const HI = V3(0, Y_HIGH - Y_FINAL, 0);
  demoRows.forEach(z => {
    // incoming sun from the south (high), hitting the plate, bouncing back up
    const hit = FW(RAY_X, PH * 0.5 + 0.2, z + 0.5);
    const from = hit.clone().add(V3(0, 26, 22)), out = hit.clone().add(V3(0, 22, 4));
    [from, hit, out].forEach(v => v.add(HI)); hotRays.push({ a: unitRod(rays, 0.28, hotMat, 6), b: unitRod(rays, 0.28, hotMat, 6), from, hit, out });
    // soft north sky light through the vertical glass, down into the room
    const g = FW(RAY_X, PH * 0.5, z - PL / 2), gFrom = g.clone().add(V3(0, 9, -24)), gIn = g.clone().add(V3(0, -12, 9));
    [gFrom, g, gIn].forEach(v => v.add(HI)); coolRays.push({ a: unitRod(rays, 0.26, coolMat, 6), b: unitRod(rays, 0.26, coolMat, 6), from: gFrom, hit: g, out: gIn });
  });

  // ---------------- S14 pool, S15 plaza ----------------
  const POOL_A0 = -0.15 * Math.PI, POOL_A1 = 1.15 * Math.PI;    // angle measured from +x toward -z in the shape (we map below)
  const poolMat = kit.mat(0x5aa8cf, { unique: true, roughness: 0.12, metalness: 0.35 });
  const pool = new THREE.Mesh(new THREE.BufferGeometry(), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.12, Y_FINAL * RC); pool.receiveShadow = true; scene.add(pool);
  let poolLen = -1;
  const setPool = k => {
    const len = (POOL_A1 - POOL_A0) * k; if (Math.abs(len - poolLen) < 1e-3) return; poolLen = len;
    pool.geometry.dispose(); pool.geometry = new THREE.RingGeometry(R + 1.5, R + 16, 120, 1, -POOL_A1 + (POOL_A1 - POOL_A0) * (1 - k), Math.max(0.001, len)); pool.visible = k > 0.002;
  };
  const curb = new THREE.Mesh(new THREE.RingGeometry(R + 16, R + 17.2, 120, 1, -POOL_A1, POOL_A1 - POOL_A0), kit.mat(0x8d9095)); curb.rotation.x = -Math.PI / 2; curb.position.set(0, 0.2, Y_FINAL * RC); scene.add(curb);
  const planet = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), kit.mat(0x4b5560, { roughness: 0.4, metalness: 0.3 })); planet.position.set(112, 5, -62); planet.castShadow = true; scene.add(planet);
  const ringP = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.6, 8, 48), kit.mat(0xc9d0d6)); ringP.rotation.x = Math.PI / 2 - 0.3; ringP.position.copy(planet.position); scene.add(ringP);
  const visitors = [];
  { const rv = rng(55); for (let n = 0; n < 110; n++) { const a = rv() * Math.PI * 2, r = R + 20 + rv() * 30; const x = Math.cos(a) * r, z = -Math.abs(Math.sin(a) * r) * (rv() < 0.5 ? 1 : -1); if (z < ROAD_Z1 + 3) continue; visitors.push({ p: kit.person(scene, [x, 0, z]), a, r, v: (rv() - 0.5) * 0.02 }); } }
  const plazaTrees = []; for (let k = 0; k < 14; k++) { const a = -0.1 * Math.PI - k * 0.08 * Math.PI; plazaTrees.push(palm(kit, scene, [Math.cos(a) * (R + 40), 0, Math.sin(a) * (R + 40) + 6], 8, k + 40)); }

  // ---------------- Gus ----------------
  const GS = 1.0;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const headPivot = gus;   // whole-body peck
  // Gag spot: south-east plaza, at the foot of the wall. Wall point at bearing GA (from +z toward +x).
  const GA = 0.5;
  const wallPt = (a, yW) => {   // world point on the outer wall surface at bearing a with world height ~yW (final pose)
    let yl = -Y_FINAL; for (let it = 0; it < 6; it++) { const p = FW(Math.sin(a) * (R + 0.15), yl, Math.cos(a) * (R + 0.15)); yl += (yW - p.y) / Math.cos(TILT); }
    return FW(Math.sin(a) * (R + 0.15), yl, Math.cos(a) * (R + 0.15));
  };
  const DOT = wallPt(GA, 0.8);
  const outward = V3(Math.sin(GA), 0, Math.cos(GA));
  const GUS_GAG = DOT.clone().addScaledVector(outward, 1.45); GUS_GAG.y = 0;
  const dotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), kit.mat(0x2a2c30)); dotMesh.position.copy(DOT).addScaledVector(outward, 0.02); dotMesh.scale.z = 0.4; dotMesh.lookAt(DOT.clone().add(outward)); scene.add(dotMesh);
  // carved letter around the dot (an "i") so it reads as carving
  const stemMesh = kit.box(scene, [0.14, 0.42, 0.05], 0x2a2c30, [0, 0, 0], { center: true }); stemMesh.position.copy(wallPt(GA, 0.4)).addScaledVector(outward, 0.02); stemMesh.lookAt(stemMesh.position.clone().add(outward));
  const stars = [];
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), kit.mat(0xffd84a, { unique: true, emissive: 0xffc400, emissiveIntensity: 0.8 })); m.visible = false; scene.add(m); stars.push(m); }
  // Final perch: on the roof just inside the high south rim
  const GUS_END = FW(0, 0.9, R + 0.05);

  const gulls = [];
  for (let n = 0; n < 7; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.9, 0.35, 0.35], 0xffffff, [0, 0, 0], { center: true });
    const w = [-1, 1].map(sd => { const p = new THREE.Group(); p.position.z = 0.15 * sd; g.add(p); kit.box(p, [0.5, 0.06, 1.3], 0xf4f4f4, [0, 0, 0.65 * sd], { center: true }); return p; }); g.visible = false; gulls.push({ g, w, n }); }
  // ---------------- overlays (screen-space) ----------------
  const L = {
    glare: kit.label(scene, 'GLARE + FADING', [0, 0, 0], 1), d160: kit.label(scene, '160 m', [0, 0, 0], 1),
    north: kit.label(scene, 'NORTH LIGHT ONLY', [0, 0, 0], 1), sea: kit.label(scene, 'SEAWATER!', [0, 0, 0], 1, { color: '#bfe9ff' }),
    m30: kit.label(scene, '30+ m DEEP', [0, 0, 0], 1), t7: kit.label(scene, '7 TERRACES', [0, 0, 0], 1),
    r2000: kit.label(scene, '2,000 READERS', [0, 0, 0], 1), nowin: kit.label(scene, 'NO WINDOWS', [0, 0, 0], 1),
    c4000: kit.label(scene, '≈ 4,000 CHARACTERS', [0, 0, 0], 1), y2002: kit.label(scene, 'OPENED 2002', [0, 0, 0], 1),
    title: kit.label(scene, 'BIBLIOTHECA ALEXANDRINA', [0, 0, 0], 1), sub: kit.label(scene, 'Alexandria · Egypt', [0, 0, 0], 1, { color: '#fff4dc' }),
  };
  const B = { hot: kit.bubble(scene, 'So hot!', [0, 0, 0], 1), seed: kit.bubble(scene, 'Seed!', [0, 0, 0], 1), ow: kit.bubble(scene, 'Ow.', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };
  Object.values(L).concat(Object.values(B)).forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); };
  on(t => {
    const gold = prog(t, T0(16) - 0.2, 1.6);
    setGolden(gold);
    roofMat.emissive.setHex(0xff9a40); roofMat.emissiveIntensity = 0.12 * gold;
    plates.material.emissive.setHex(0xff9a40); plates.material.emissiveIntensity = 0.12 * gold;
    sunDisc.visible = t < T0(6);
    focusSun(0, 0);

    // plot
    plug.visible = t < T0(7);
    plotFence.forEach(f => (f.visible = t < T0(1) + 0.6));

    // S1-S2 glass box
    const boxOn = t >= T0(1) && t < T0(3) + 0.6;
    glassBox.visible = boxOn;
    if (boxOn) {
      const up = prog(t, T0(1) + 0.1, 1.2, ease.out), down = prog(t, T0(3), 0.6, ease.in);
      glassBox.scale.set(1, Math.max(0.001, up * (1 - down)), 1);
      const heat = prog(t, wt(/cooking/i, 2) - 0.3, 1.2);
      glassMat.color.copy(GL).lerp(HOT, heat); glassMat.opacity = 0.32 + 0.2 * heat;
      const fade = prog(t, wt(/fading/i, 2) - 0.2, 1.6);
      const c = new THREE.Color(); bookBase.forEach((cc, i) => books.setColorAt(i, c.copy(cc).lerp(PALE, fade * 0.55))); books.instanceColor.needsUpdate = true;
      boxReaders.forEach((p, n) => { p.rotation.z = heat * Math.sin(t * 12 + n) * 0.12; p.position.y = (n % 2 ? 0.3 : 12.75) + heat * Math.abs(Math.sin(t * 8 + n)) * 0.25; });
    }
    const beamK = inS(t, 2) ? prog(t, T0(2) + 0.2, 0.9, ease.out) : 0;
    beams.forEach((b, n) => { b.m.visible = beamK > 0.01; if (b.m.visible) { const k = clamp(beamK * 1.6 - (n % 5) * 0.12); setRod(b.m, b.from, b.from.clone().lerp(b.tgt, Math.max(0.01, k))); } });
    beamMat.opacity = 0.45 + 0.2 * Math.sin(t * 14);
    shimmer.forEach((s, n) => { s.m.visible = inS(t, 2) && t > wt(/cooking/i, 2) - 0.2; if (s.m.visible) { const y = BOX.h + 1 + ((t * 6 + n * 1.7) % 8); setRod(s.m, V3(s.x + Math.sin(t * 5 + n) * 1.2, y, s.z), V3(s.x + Math.sin(t * 5 + n + 1) * 1.2, y + 3, s.z)); } });

    // disc
    const ps = discPose(t);
    const discOn = ps && !inR(t, 7, 8);
    disc.visible = !!discOn;
    if (ps) { disc.scale.setScalar(Math.max(0.001, ps.s)); disc.rotation.set(ps.tilt, ps.spin, 0); disc.position.set(0, ps.y, 0); }
    // roof panels
    if (t < T0(4)) setPanels(0, 0, 0); else if (t < T0(4) + 3.4) setPanels(-1, T0(4) - 0.25, t); else setPanels(1, 0, 0);
    // dimension line
    const dimK = inS(t, 3) ? prog(t, wt(/hundred/i, 3) - 0.1, 0.8, ease.out) : 0;
    dimRod.visible = dimK > 0.01; if (dimRod.visible) setRod(dimRod, V3(-R * dimK, 6, 0), V3(R * dimK, 6, 0));
    dimTicks.forEach(m => (m.visible = dimK > 0.95));
    // glyphs: carved in waves during S12 (sweeping away from the camera side), stay after
    const gl0 = T0(12) + 0.3;
    glyphSegs.forEach(g => { let d = Math.abs(((g.a - 1.0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI); const k = t < T0(12) ? 0 : prog(t, gl0 + (d / Math.PI) * 2.4, 0.35); g.mt.opacity = k; g.m.visible = k > 0.01; });
    dotMesh.visible = stemMesh.visible = t >= T0(12);

    // section cut for the interior
    const cutOn = inR(t, 9, 10);
    cut.constant = cutOn ? 0 : inS(t, 5) ? DEMO_X + 3.7 : 1e5;
    inside.visible = cutOn;
    if (cutOn) {
      TERR.forEach((tr, k) => { const kk = prog(t, T0(9) + 0.5 + wt(/seven/i, 9) * 0 + k * 0.32, 0.4, ease.back); tr.m.scale.set(1, 1, Math.max(0.001, kk)); tr.m.visible = kk > 0.002; tr.m.position.y = -34; });
      const dk = (p) => clamp(prog(t, T0(10) + 0.1 + (p[3] / 7) * 1.6 + ((p[0] + 80) / 80) * 0.25, 0.35, ease.back), 0, 1.2);
      setInstances(desks, deskList, p => clamp(prog(t, T0(9) + 0.9 + p[3] * 0.32, 0.4, ease.back), 0, 1.2));
      setInstances(lampsG, deskList, p => t < T0(9) + 3.4 ? 0 : 1);
      setInstances(rBody, readerList, p => t < T0(10) ? 0 : dk(p));
      setInstances(rHead, readerList, p => t < T0(10) ? 0 : dk(p));
      shaftMat.opacity = 0.16 * prog(t, T0(10) + 0.8, 1.0) + 0.05 * Math.sin(t * 3) * prog(t, T0(10) + 0.8, 1.0);
    }

    // S5 rays
    rays.visible = inS(t, 5);
    if (rays.visible) {
      const tt = t - T0(5);
      hotRays.forEach((r, n) => { const k1 = clamp((tt - 0.3 - n * 0.12) / 0.6), k2 = clamp((tt - 0.9 - n * 0.12) / 0.6); r.a.visible = k1 > 0; r.b.visible = k2 > 0; if (k1 > 0) setRod(r.a, r.from, r.from.clone().lerp(r.hit, k1)); if (k2 > 0) setRod(r.b, r.hit, r.hit.clone().lerp(r.out, k2)); });
      const c0 = wt(/soft/i, 5) - T0(5);
      coolRays.forEach((r, n) => { const k1 = clamp((tt - c0 - n * 0.12) / 0.6), k2 = clamp((tt - c0 - 0.5 - n * 0.12) / 0.6); r.a.visible = k1 > 0; r.b.visible = k2 > 0; if (k1 > 0) setRod(r.a, r.from, r.from.clone().lerp(r.hit, k1)); if (k2 > 0) setRod(r.b, r.hit, r.hit.clone().lerp(r.out, k2)); });
      hotMat.opacity = 0.75 + 0.2 * Math.sin(t * 16);
    }

    // S7-S8 pit
    pit.visible = inR(t, 7, 10);
    if (inR(t, 9, 10)) { pitWater.visible = false; seeps.forEach(s => (s.m.visible = false)); ripples.forEach(m => (m.visible = false)); trucks.forEach(c => (c.visible = false)); diggers.forEach(d => (d.g.visible = false)); ringPanels.forEach(p => { p.m.visible = true; p.m.position.set(Math.sin(p.a) * (PR - 0.8), -34, Math.cos(p.a) * (PR - 0.8)); }); }
    else if (pit.visible) {
      const rise = prog(t, T0(7) + 0.6, D(7), ease.inOut), drain = prog(t, T0(8) + 2.0, 1.4, ease.inOut);
      pitWater.position.y = lerp(-34, -16, rise * (1 - drain)) + Math.sin(t * 3) * 0.15; pitWater.visible = rise * (1 - drain) > 0.01;
      seeps.forEach((s, n) => { const k = inS(t, 7) ? clamp((t - T0(7) - 0.3 - n * 0.08) / 0.5) : (1 - prog(t, T0(8) + 1.0, 0.6)); s.m.visible = k > 0.01; if (s.m.visible) { const a = V3(Math.sin(s.a) * (PR - 0.5), s.y, Math.cos(s.a) * (PR - 0.5)); const b = V3(Math.sin(s.a) * (PR - 6 - (n % 3) * 2), pitWater.position.y, Math.cos(s.a) * (PR - 6 - (n % 3) * 2)); setRod(s.m, a, a.clone().lerp(b, k)); } });
      seepMat.opacity = 0.7 + 0.2 * Math.sin(t * 20);
      ringPanels.forEach((p, k) => {
        const order = ((k / 72) + 0.35) % 1;
        const kk = prog(t, T0(8) + 0.1 + order * 2.6, 0.5, ease.in);
        p.m.visible = t >= T0(8);
        p.m.position.set(Math.sin(p.a) * (PR - 0.8), lerp(4, -34, kk), Math.cos(p.a) * (PR - 0.8));
      });
      trucks.forEach((c, n) => { const a = (t * 0.12 + n / 6) * Math.PI * 2; const r = 40 + (n % 2) * 18; c.position.set(Math.cos(a) * r, -34, Math.sin(a) * r); c.rotation.y = -a - Math.PI / 2; c.visible = pitWater.position.y < -32.5 || !pitWater.visible; });
      ripples.forEach((m, n) => { const s = seeps[n % seeps.length]; const ph = ((t * 0.9 + n * 0.37) % 1); const r0 = PR - 6 - (n % 3) * 2; m.visible = pitWater.visible && pitWater.position.y > -32; m.position.set(Math.sin(s.a) * r0, pitWater.position.y + 0.1, Math.cos(s.a) * r0); m.scale.setScalar(1 + ph * 7); m.material.opacity = 0.8 * (1 - ph); });
      diggers.forEach((d, n) => { d.arm.rotation.z = Math.sin(t * 3 + n) * 0.35; d.g.visible = t < T0(7) + 0.4 + 99 * 0 && pitWater.position.y < -32.5; });
    }

    // S14 pool fills
    setPool(t < T0(14) ? 0 : prog(t, T0(14) + 0.2, 2.2, ease.inOut));
    curb.visible = t >= T0(14);
    // plaza
    const plazaOn = t >= T0(14);
    planet.visible = ringP.visible = plazaOn;
    visitors.forEach((v, n) => { v.p.visible = t >= T0(15) - 0.2 || inS(t, 13); v.a += 0; const a = v.a + v.v * (t - T0(15)) * 6; v.p.position.set(Math.cos(a) * v.r, Math.abs(Math.sin(t * 7 + n)) * 0.08, v.p.position.z); });

    // Gus
    let gOn = false;
    if (inS(t, 13)) {
      gOn = true; const tt = t - T0(13);
      const land = prog(t, T0(13), 1.0, ease.out);
      const face = Math.atan2(outward.z, -outward.x);     // beak (+x local) toward the wall (-outward)
      gus.rotation.set(0, face, 0);
      const p = GUS_GAG.clone().addScaledVector(outward, lerp(9, 0, land)); p.y = lerp(5, 0, land);
      gus.userData.flap(t, land < 0.98);
      // peck 1 at ~wt(seed)+0.4, peck 2 at wt(Twice)
      const p1 = wt(/pecks/i, 13), p2 = wt(/twice/i, 13);
      const peck = tp => { const d = t - tp; if (d < 0 || d > 0.7) return 0; return d < 0.12 ? d / 0.12 : Math.max(0, 1 - (d - 0.12) / 0.25) - Math.max(0, Math.sin(clamp((d - 0.12) / 0.5) * Math.PI)) * 0.4; };
      const k = Math.max(peck(p1), peck(p2), -0.4);
      p.addScaledVector(outward, -0.12 * Math.max(0, k) + 0.25 * Math.max(0, -k));
      gus.position.copy(p);
      gus.rotation.z = -0.35 * Math.max(0, k) + 0.25 * Math.max(0, -Math.min(0, k));
      const dazed = (t > p1 + 0.12 && t < p1 + 1.3) || (t > p2 + 0.12);
      stars.forEach((s, n) => { s.visible = dazed; if (dazed) { const a = t * 6 + n * Math.PI / 2; const h = gus.position.clone().add(V3(0, 1.75 * GS, 0)); s.position.set(h.x + Math.cos(a) * 0.45, h.y + Math.sin(a * 2) * 0.05, h.z + Math.sin(a) * 0.45); s.rotation.y = t * 5; } });
    } else stars.forEach(s => (s.visible = false));
    if (inS(t, 18)) {
      gOn = true; const k = prog(t, T0(18), 0.9, ease.out);
      gus.position.copy(GUS_END).add(V3(lerp(-7, 0, k), lerp(-0.6, 0, k), lerp(1.5, 0, k)));
      gus.rotation.set(0, gusFaceRot(t), 0); gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) { gus.rotation.z = Math.sin(t * 2.2) * 0.04; }
    }
    gus.visible = gOn;
    gulls.forEach(({ g, w, n }) => { g.visible = inS(t, 18); if (!g.visible) return; const tt = t - T0(18);
      const base = GUS_END.clone().add(V3(-26 + n * 6 + tt * (7 + n), 3 + (n % 3) * 2 + Math.sin(tt * 2 + n) * 0.6, -10 - (n % 4) * 4)); g.position.copy(base); g.rotation.y = 0; g.scale.setScalar(1.6);
      w.forEach((p, i) => (p.rotation.x = Math.sin(t * 9 + n) * 0.7 * (i ? 1 : -1))); });
    if (inS(t, 18) && t > T0(18) + 0.9) { gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04; gus.rotation.y += Math.sin(t * 1.7) * 0.12; }
  });

  // ---------------- camera ----------------
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };

  // final shot: camera south of Gus (outside the rim, in the air), moving in alongside him
  const GUS_NDC = -0.46;
  const finalU = t => K(clamp((t - T0(18)) / (timing.duration - T0(18))));
  const finalA = t => lerp(0.3, 1.4, clamp((t - T0(18)) / (timing.duration - T0(18))));                       // bearing of the camera from Gus (0 = due south)
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.6 * GS;
    const a = finalA(t), d = lerp(9.6, 8.8, finalU(t));
    const back = V3(Math.sin(a), 0, Math.cos(a));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.3 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) - Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  function gusFaceRot(t) { const a = finalA(t); const toCam = V3(Math.sin(a), 0, Math.cos(a)); const f = toCam.applyAxisAngle(V3(0, 1, 0), 0.8); return Math.atan2(-f.z, f.x); }

  // post: screen-space labels and bubbles
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const BAND_LO = -0.18, BAND_HI = 0.18;
  let cam_ = camera;
  const bubbleAt = (b, t, t0, t1, wp, frac = 0.07) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam_);
    if (z > 1) { b.visible = false; return; }
    const h = frac * 2;
    if (y > BAND_LO - h && y < BAND_HI) y = (y > -0.1) ? BAND_HI + 0.02 : BAND_LO - h - 0.02;
    y = clamp(y, -0.92, 0.9 - h); x = clamp(x, -0.85, 0.45);
    screenPlace(b, cam_, x, y, frac, pk(t, t0));
  };
  const top = (o, t, t0, t1, frac = 0.075, oy = 0.74) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, 0, oy, frac, pk(t, t0)); };
  const DEBUG = false;
  const post = (t, cam) => {
    cam_ = cam;
    top(L.glare, t, wt(/glaring/i, 2), T0(3));
    bubbleAt(B.hot, t, wt(/cooking/i, 2), T0(3), boxReaders[7].getWorldPosition(V3(0, 0, 0)).add(V3(0, 3, 0)), 0.07);
    top(L.d160, t, wt(/hundred/i, 3), T0(4), 0.09);
    top(L.north, t, wt(/north/i, 5), T0(6));
    top(L.sea, t, wt(/seawater/i, 7), T0(8));
    top(L.m30, t, wt(/thirty|30/i, 8), T0(9), 0.08, -0.74);
    top(L.t7, t, wt(/seven/i, 9), T0(10));
    top(L.r2000, t, wt(/thousand|2/i, 10), T0(11));
    top(L.nowin, t, wt(/windowless/i, 11), T0(12));
    top(L.c4000, t, wt(/thousand|4/i, 12), T0(13), 0.07);
    bubbleAt(B.seed, t, wt(/seed/i, 13) - 0.2, wt(/pecks/i, 13), headTopW().add(V3(0, 0.3, 0)), 0.075);
    bubbleAt(B.ow, t, wt(/twice/i, 13) + 0.3, T0(14), headTopW().add(V3(0, 0.3, 0)), 0.075);
    top(L.y2002, t, wt(/2002|two/i, 15), T0(16), 0.08);
    top(L.title, t, T0(17) + 0.4, T0(18), 0.075, 0.74); top(L.sub, t, T0(17) + 0.9, T0(18), 0.06, 0.52);
    if (t >= T0(18) + 0.8) { const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam); screenPlace(B.next, cam, clamp(hx + 0.12, -0.8, 0.4), clamp(ty - 0.12, -0.9, -0.34), 0.07, pk(t, T0(18) + 0.8)); }
    else B.next.visible = false;
    if (DEBUG && t >= T0(18)) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      const [, hy] = toScreen(headTopW(), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% headTop=${((1 - hy) * 50).toFixed(1)}% top=${((1 - y1) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}% x=${((x0 + 1) * 50).toFixed(0)}-${((x1 + 1) * 50).toFixed(0)}%`); }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  // S0 hook: fast low run along the Corniche promenade, palms whipping past, then yaw toward the empty plot
  dir.follow(0, (t, u) => {
    const x = lerp(-230, -70, t / T1(0));
    const yaw = ease.inOut(clamp((t - 2.6) / (T1(0) - 2.6)));
    const lookA = [x + 30, 2.2, -103.5], lookB = [x + 40, 6, -20];
    return { pos: [x, 2.4 + Math.sin(t * 5) * 0.1, -103.2], look: lookA.map((v, i) => lerp(v, lookB[i], yaw)) };
  });
  // S1 box rises (high three-quarter from the north-east, over the road)
  dir.follow(T0(1), lin([150, 30, -150], [110, 38, -120], [0, 8, 0], [0, 10, 0]));
  // S2 close: beams into the glass, bleaching shelves
  dir.follow(T0(2), (t, u) => { const k = ease.linear(u); const x = lerp(-56, 14, k); return { pos: [x, 5.5 + Math.sin(t * 2) * 0.3, -28], look: [x + 14, 5 + 2 * k, -22 + 4 * k] }; });
  // S3 disc spins up and tilts (wide, low from the north-east)
  dir.follow(T0(3), orbitF(0, 0, 0, 215, 190, 62, 80, 2.75, 2.25, 22));
  // S4 skim over the roof as the panels pop up
  const RF = (x, z, dy) => { const p = FW(x, dy, z); p.y += Y_HIGH - Y_FINAL; return p.toArray(); };   // disc still high during S4-S5
  dir.follow(T0(4), (t, u) => { const k = K(u); return { pos: RF(lerp(-70, -10, k), lerp(-55, -10, k), 9), look: RF(lerp(-30, 25, k), lerp(-5, 30, k), 1) }; });
  // S5 side view of one panel column: sun bounces off, north light gets in
  dir.follow(T0(5), (t, u) => { const k = K(u); const c = FW(DEMO_X, 0, lerp(18, 2, k)); c.y += Y_HIGH - Y_FINAL; return { pos: [c.x + lerp(30, 19, k), c.y + lerp(6, 3.2, k), c.z + lerp(16, -8, k)], look: [c.x, c.y + 2, c.z] }; });
  // S6 from the Corniche looking up at the looming disc, it sinks
  dir.follow(T0(6), lin([-175, 4, -104], [-135, 6, -100], [0, 26, 0], [0, 12, 0]));
  // S7-S8 the pit, seen from above the north-east rim
  dir.follow(T0(7), orbitF(0, -10, PZ, 104, 92, 34, 26, 2.7, 1.3, -12));
  dir.follow(T0(8), orbitF(0, -8, PZ, 104, 94, 46, 40, 1.5, -0.2, -16));
  // S9-S10 section cut, looking into the terraces (continuous move)
  dir.follow(T0(9), (t, u) => { const tt = clamp((t - T0(9)) / (T0(11) - T0(9))); const k = K(tt); return { pos: [lerp(120, 38, k), lerp(46, 24, k), lerp(100, -45, k)], look: [-25, lerp(-4, -2, k), lerp(15, -25, k)] }; });
  // S11-S12 slide along the granite wall (south-east), glyphs appear (continuous move)
  dir.follow(T0(11), (t, u) => { const tt = clamp((t - T0(11)) / (T0(13) - T0(11))); const k = K(tt); const a = lerp(1.25, 0.65, k); const p = wallPt(a, 0); const o = V3(Math.sin(a), 0, Math.cos(a)); const tan = V3(-Math.cos(a), 0, Math.sin(a));
    const pos = p.clone().addScaledVector(o, lerp(30, 20, k)).addScaledVector(tan, -8); pos.y = lerp(6, 9, k); const look = p.clone().addScaledVector(tan, 14); look.y = 12; return { pos: pos.toArray(), look: look.toArray() }; });
  // S13 Gus gag, close side view
  dir.follow(T0(13), (t, u) => { const k = K(u); const tan = V3(-Math.cos(GA), 0, Math.sin(GA)); const c = GUS_GAG.clone().addScaledVector(outward, -0.5); c.y = 0.9;
    const pos = c.clone().addScaledVector(tan, lerp(4.6, 3.4, k)).addScaledVector(outward, lerp(3.2, 2.2, k)); pos.y = lerp(1.9, 1.5, k); return { pos: pos.toArray(), look: c.toArray() }; });
  // S14 low across the pool as it fills
  dir.follow(T0(14), (t, u) => { const k = K(u); const a = lerp(1.0, 0.4, k); const r = R + 30; return { pos: [Math.sin(a) * r, 2.2, Math.cos(a) * r], look: [Math.sin(a - 0.5) * (R + 2), 10, Math.cos(a - 0.5) * (R + 2)] }; });
  // S15 wide plaza orbit
  dir.follow(T0(15), orbitF(0, 0, 0, 250, 210, 90, 70, 0.9, 1.6, 8));
  // S16-S17 golden: from the sea, disc rising like a sun; then rise into a hero view
  dir.follow(T0(16), (t, u) => { const tt = clamp((t - T0(16)) / (T0(18) - T0(16))); const k = ease.inOut(tt);
    return { pos: [lerp(-45, 120, k), lerp(7, 70, k), lerp(-132, -210, k)], look: [lerp(0, 0, k), lerp(10, 6, k), lerp(0, 10, k)] }; });
  // S18 final: Gus on the rim
  dir.follow(T0(18), finalCam);

  dir.punch([wt(/blasts/i, 2), wt(/hundred/i, 3), wt(/eyelids/i, 4), wt(/north/i, 5), wt(/sink/i, 6), wt(/seawater/i, 7), wt(/thirty|30/i, 8), wt(/seven/i, 9), wt(/thousand|2/i, 10), wt(/windowless/i, 11), wt(/thousand|4/i, 12), wt(/pecks/i, 13), wt(/twice/i, 13), wt(/2002|two/i, 15), T0(17) + 0.4].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/glaring/i, 2), wt(/cooking/i, 2), wt(/hundred/i, 3), wt(/north/i, 5), wt(/seawater/i, 7), wt(/thirty|30/i, 8), wt(/seven/i, 9), wt(/thousand|2/i, 10), wt(/windowless/i, 11), wt(/thousand|4/i, 12), wt(/seed/i, 13), wt(/2002|two/i, 15), T0(17) + 0.4, T0(18) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wt(/pecks/i, 13) + 0.12, type: 'thud' }, { t: wt(/twice/i, 13) + 0.12, type: 'thud' }, { t: wt(/sink/i, 6) + 1.7, type: 'thud' }, { t: T0(8) + 1.8, type: 'thud' }, { t: wt(/eyelids/i, 4), type: 'ding' }, { t: T0(14) + 2.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

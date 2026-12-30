// Utrecht Centraal, the bicycle parking under the station square (Stationsplein). A square drowning in bikes, the
// three-storey garage dug underneath, ride-in lanes and ramps, two-tier racks with the sliding upper tray, row signs
// that count free spaces with sensors over every slot, Gus parking his tiny bike, the stair into the station hall,
// the free first day, and a cutaway finale. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, bikeWheelsGeo, bikeFrameGeo, wheelGeo, WR, WX } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, lock: 1, jungle: 2, dig: 3, stairs: 4, ramp: 5, through: 6, tiers: 7, tray: 8, twist: 9, signs: 10, sensor: 11, gus1: 12, gus2: 13, up: 14, free: 15, finale: 16, reveal: 17, follow: 18 };

  // ---------------- layout constants ----------------
  const GX = 36, GZ = 26;                     // garage half extents (x, z)
  const FL = [-4, -8, -12];                   // floor tops of the three levels; ceiling of level i = FL[i] + 3.6
  const CEIL = i => FL[i] + 3.6;
  const LANE = 2.2, CH = 2.75;                // lane half width, ramp channel half width
  const RAMP_X = 78;                          // ramps run from |x| = 36 (y -4) to |x| = 78 (y 0)
  const rampY = x => { const a = Math.abs(x); return a <= GX ? -4 : a >= RAMP_X ? 0 : -4 * (RAMP_X - a) / (RAMP_X - GX); };
  const SZ0 = 22, SZ1 = 34;                   // stair from (y -4, z 22) up to (y 0, z 34), x in [-6, 6]
  const stairY = z => -4 + 4 * clamp((z - SZ0) / (SZ1 - SZ0));
  const FZ = 26;                              // station facade line
  const TRZ = -62;                            // trench (cutaway) runs z in [TRZ, -26]
  const XC = k => -32.7 + 6.6 * k;            // rack unit centres k = 0..10 (back-to-back rows, 4 m deep)
  const XA = k => XC(k) + 3.3;                // aisle centres k = 0..9 (columns stand in the even aisles)
  const COLS = []; [0, 2, 4, 6, 8].forEach(k => [-13, 13].forEach(z => COLS.push([XA(k), z])));

  // ---------------- textures / materials ----------------
  const paveTex = canvasTex(256, 256, (g, w, h) => {
    const r = rnd(77); g.fillStyle = '#cbc3b4'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 64) { const o = (y / 32) % 2 ? 32 : 0, v = 186 + r() * 30; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x + o - 64, y, 63, 31); g.fillRect(x + o, y, 63, 31); }
    g.fillStyle = 'rgba(80,70,60,0.35)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2);
  });
  const soilTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(5); g.fillStyle = '#8a6a4c'; g.fillRect(0, 0, w, h); for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(60,40,25,0.35)' : 'rgba(170,140,100,0.3)'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 3); } for (let y = 20; y < h; y += 40) { g.fillStyle = 'rgba(50,35,20,0.25)'; g.fillRect(0, y, w, 6); } });
  const concTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(9); g.fillStyle = '#cfccc6'; g.fillRect(0, 0, w, h); for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(90,90,90,0.10)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } });
  const floorTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(12); g.fillStyle = '#b9b6b0'; g.fillRect(0, 0, w, h); for (let n = 0; n < 900; n++) { g.fillStyle = r() > 0.5 ? 'rgba(70,70,70,0.08)' : 'rgba(255,255,255,0.10)'; g.fillRect(r() * w, r() * h, 3, 3); } g.fillStyle = 'rgba(60,60,60,0.25)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); });
  const laneTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#c4625a'; g.fillRect(0, 0, w, h); const r = rnd(3); for (let n = 0; n < 300; n++) { g.fillStyle = r() > 0.5 ? 'rgba(90,30,30,0.15)' : 'rgba(255,200,190,0.12)'; g.fillRect(r() * w, r() * h, 2, 2); } g.fillStyle = '#f4efe6'; g.fillRect(0, h / 2 - 2, w * 0.55, 4); });
  const ceilTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e9e1d2'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(150,120,80,0.35)'; g.fillRect(x, 0, 4, h); } });
  const winTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d9cfc0'; g.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 42) for (let x = 8; x < w; x += 30) { g.fillStyle = '#5e7385'; g.fillRect(x, y, 18, 26); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 2, y + 2, 5, 22); } });
  const M = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...opts });
  const tileMat = (tex, tile, extra = {}) => { const t = tex.clone(); t.needsUpdate = true; return M({ map: t, ...extra }); };
  const paveM = M({ map: paveTex }), soilM = M({ map: soilTex }), concM = M({ map: concTex }), floorM = M({ map: floorTex, roughness: 0.8 });
  const ceilM = M({ map: ceilTex }), laneM = M({ map: laneTex, roughness: 0.85 });
  // box with top face paved and sides soil (ground blocks)
  const ground = (x0, x1, z0, z1, y0 = -14.6, y1 = 0, topM = paveM, sideM = soilM, nM = null) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const m = new THREE.Mesh(uvBox(w, h, d, 4, 4), [sideM, sideM, topM, soilM, nM || sideM, sideM]);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = false; scene.add(m); return m;
  };
  const occB = [];                              // camera no-go boxes [x0,y0,z0,x1,y1,z1]

  // ---------------- ground ----------------
  ground(-400, -GX, CH, 400); ground(-400, -GX, -400, -CH); ground(-400, -RAMP_X, -CH, CH);
  ground(GX, 400, CH, 400); ground(GX, 400, -400, -CH); ground(RAMP_X, 400, -CH, CH);
  ground(-GX, -6, FZ, 400); ground(6, GX, FZ, 400); ground(-6, 6, SZ1, 400);
  ground(-6, 6, FZ, SZ1, -14.6, -4.4);
  ground(-GX, GX, -400, TRZ);
  const trenchFloor = ground(-GX, GX, TRZ, -GZ, -13.2, -12.4, soilM);
  const F = ground(-GX, GX, TRZ, -GZ, -14.6, 0, paveM, soilM, concM);   // the block that sinks for the cutaway
  ground(-GX, GX, -GZ, GZ, -14.6, -12.4, soilM);
  // streets
  const asph = M({ color: 0x55595f, roughness: 0.95 });
  const street = (x0, x1, z0, z1, parent = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.06, z1 - z0), asph); m.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2); m.receiveShadow = true; parent.add(m); return m; };
  const fStreet = new THREE.Group(); scene.add(fStreet);
  street(-400, 400, -46, -36, fStreet);                     // street on the trench block (hidden with it)
  street(-400, -GX, -46, -36); street(GX, 400, -46, -36);
  street(-400, 400, -74, -66); street(-400, 400, 84, 92);
  for (let x = -390; x < 390; x += 8) kit.box(x > -GX && x < GX ? fStreet : scene, [4, 0.02, 0.2], 0xf2efe6, [x, 0.06, -41]);
  // cycle paths that lead to the ramps
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(400 - RAMP_X, 0.05, 2 * CH - 0.3), laneM); m.position.set(s * (RAMP_X + (400 - RAMP_X) / 2), 0.03, 0); m.receiveShadow = true; scene.add(m); }

  // ---------------- garage structure ----------------
  const garage = new THREE.Group(); scene.add(garage);
  // top slab (the square) and the three floors; slabs do not cast shadows so the interior stays bright
  const slab = (y0, y1, top, bottom) => { const m = new THREE.Mesh(uvBox(2 * GX, y1 - y0, 2 * GZ, 4, 4), [concM, concM, top, bottom, concM, concM]); m.position.set(0, (y0 + y1) / 2, 0); m.receiveShadow = true; garage.add(m); return m; };
  const roofSlab = slab(-0.4, 0, paveM, ceilM);
  FL.forEach((y, i) => slab(y - 0.4, y, floorM, i === 2 ? concM : ceilM));
  FL.forEach(y => { const m = new THREE.Mesh(new THREE.BoxGeometry(2 * GX - 0.6, 0.03, 2 * LANE), laneM); m.position.set(0, y + 0.015, 0); m.receiveShadow = true; garage.add(m); });
  // walls (concrete) with the ramp mouths and the stair opening
  const wall = (x0, x1, y0, y1, z0, z1) => { const m = new THREE.Mesh(uvBox(x1 - x0, y1 - y0, z1 - z0, 4, 4), concM); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.receiveShadow = true; garage.add(m); return m; };
  for (const s of [-1, 1]) {
    const xa = s > 0 ? GX - 0.3 : -GX, xb = xa + 0.3;
    wall(xa, xb, -12.4, -0.4, CH, GZ); wall(xa, xb, -12.4, -0.4, -GZ, -CH); wall(xa, xb, -12.4, -4, -CH, CH);
  }
  wall(-GX, -6, -12.4, -0.4, GZ - 0.3, GZ); wall(6, GX, -12.4, -0.4, GZ - 0.3, GZ); wall(-6, 6, -12.4, -4, GZ - 0.3, GZ);
  const southWall = wall(-GX, GX, -12.4, -0.4, -GZ - 0.3, -GZ);
  // columns
  const colGeo = new THREE.CylinderGeometry(0.35, 0.35, 3.6, 12); colGeo.translate(0, 1.8, 0);
  const colIM = new THREE.InstancedMesh(colGeo, concM, COLS.length * 3); { const d = new THREE.Object3D(); let n = 0; FL.forEach(y => COLS.forEach(([x, z]) => { d.position.set(x, y, z); d.updateMatrix(); colIM.setMatrixAt(n++, d.matrix); })); }
  colIM.frustumCulled = false; colIM.receiveShadow = true; garage.add(colIM);
  // ceiling light strips over every aisle and the lane
  const lightStrips = [];
  FL.forEach(y => { for (let k = 0; k < 10; k++) for (const z of [-20, -12, -4.5, 4.5, 12, 20]) lightStrips.push({ p: [XA(k), CEIL(FL.indexOf(y)) - 0.05, z], s: [0.25, 0.06, 5.5] }); for (let x = -32; x <= 32; x += 8) lightStrips.push({ p: [x, CEIL(FL.indexOf(y)) - 0.05, 0], s: [5, 0.06, 0.3] }); });
  instBoxes(garage, new THREE.MeshBasicMaterial({ color: 0xfff6e2 }), lightStrips, false);
  // ramps (west and east) with channel walls and lids that hide them before the dig
  const rampLen = Math.hypot(RAMP_X - GX, 4), rampAng = Math.atan2(4, RAMP_X - GX);
  const lids = [];
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.4, 2 * CH), laneM); r.position.set(s * (GX + RAMP_X) / 2, -2 - 0.2, 0); r.rotation.z = s * rampAng; r.receiveShadow = true; scene.add(r);
    const fill = new THREE.Mesh(new THREE.BoxGeometry(RAMP_X - GX, 10, 2 * CH), soilM); fill.position.set(s * (GX + RAMP_X) / 2, -9.6, 0); scene.add(fill);
    for (const zz of [-1, 1]) {
      kit.box(scene, [RAMP_X - GX, 4.9, 0.3], 0xcfccc6, [s * (GX + RAMP_X) / 2, -4.4, zz * (CH + 0.15)], { material: concM });
      kit.box(scene, [RAMP_X - GX, 0.08, 0.08], 0x50565e, [s * (GX + RAMP_X) / 2, 1.0, zz * (CH + 0.15)]);
      for (let x = GX; x <= RAMP_X; x += 3) kit.box(scene, [0.06, 1.0, 0.06], 0x50565e, [s * x, 0.5, zz * (CH + 0.15)]);
    }
    const lid = ground(s > 0 ? GX : -RAMP_X, s > 0 ? RAMP_X : -GX, -CH - 0.3, CH + 0.3, -0.5, 0.02); lids.push(lid);
  }
  // stair into the station: treads (solid steps)
  const NSTEP = 30, stepD = (SZ1 - SZ0) / NSTEP, steps = [];
  for (let n = 0; n < NSTEP; n++) { const yTop = -4 + 4 * (n + 1) / NSTEP; steps.push({ p: [0, (yTop - 4.4) / 2, SZ0 + (n + 0.5) * stepD], s: [12, yTop + 4.4, stepD], c: n % 2 ? 0xd9d4cb : 0xcfc9be }); }
  instBoxes(scene, M({ roughness: 0.8 }), steps, false);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(uvBox(0.3, 4.4, SZ1 - FZ, 4, 4), concM); m.position.set(s * 5.95, -2.2, (FZ + SZ1) / 2); scene.add(m); }
  // glass balustrade around the stair opening in the hall floor
  const glassRail = new THREE.MeshStandardMaterial({ color: 0xbfe0ee, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, SZ1 - FZ), glassRail); m.position.set(s * 6.1, 0.5, (FZ + SZ1) / 2); scene.add(m); kit.box(scene, [0.08, 0.06, SZ1 - FZ], 0x8e959c, [s * 6.1, 1.0, (FZ + SZ1) / 2]); }

  // ---------------- bikes (instanced) ----------------
  const frameGeo = bikeFrameGeo(), wheelsGeo = bikeWheelsGeo();
  const frameM = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.2 }), wheelM = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.8 });
  const BIKE_COLS = [0x22252b, 0x22252b, 0x1f2a44, 0x2b2b2b, 0x6b2430, 0x2f5d3a, 0xe2ddd0, 0x6c7a88, 0x3a6ea5, 0x9a6a3c, 0x22252b, 0xb8c0c6, 0xc86a3c, 0x7a8f5a];
  const bikeSet = (list, cast = false) => {
    const n = Math.max(1, list.length), fr = new THREE.InstancedMesh(frameGeo, frameM, n), wh = new THREE.InstancedMesh(wheelsGeo, wheelM, n), c = new THREE.Color();
    list.forEach((b, i) => fr.setColorAt(i, c.set(b.col)));
    [fr, wh].forEach(m => { m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = false; scene.add(m); });
    const set = { fr, wh, list, key: '' };
    set.write = (fn) => { list.forEach((b, i) => { fn(b, _o); _o.updateMatrix(); fr.setMatrixAt(i, _o.matrix); wh.setMatrixAt(i, _o.matrix); }); fr.instanceMatrix.needsUpdate = wh.instanceMatrix.needsUpdate = true; };
    set.vis = v => { fr.visible = wh.visible = v; };
    return set;
  };
  const _o = new THREE.Object3D();
  const place = (b, o, k = 1, dy = 0) => { o.position.set(b.x, b.y + dy, b.z); o.rotation.set(b.lean || 0, b.ry, 0, 'YXZ'); o.scale.setScalar(Math.max(k, 0.0001)); };
  // slots: unit k, side s (-1: bikes west of the spine, +1 east), zone n (+1 north, -1 south), index i, tier
  const rB = rng(31);
  const slots = [[], [], []];                 // per level, all slots
  const rowsL1 = new Map();                   // key k|s|n -> {slots:[], sign}
  const HERO_ROW = '3|1|-1', TRAY_ROW = '7|-1|-1', TRAY_I = 5;
  FL.forEach((y, lv) => {
    for (let k = 0; k <= 10; k++) for (const s of [-1, 1]) for (const n of [1, -1]) {
      const zMax = n > 0 && k >= 4 && k <= 6 ? 20.5 : 24.8;
      const key = `${k}|${s}|${n}`;
      for (let i = 0; ; i++) {
        const zz = 3.2 + 0.5 * i; if (zz > zMax) break;
        for (const tier of [0, 1]) {
          if (tier === 1 && zz + 0.25 > zMax) continue;
          const z = n * (zz + (tier ? 0.25 : 0));
          const b = { lv, k, s, n, i, tier, key, x: XC(k) + s * 1.0, y: y + (tier ? 1.32 : 0.02), z, ry: s > 0 ? Math.PI : 0, lean: (rB() - 0.5) * 0.06, col: BIKE_COLS[Math.floor(rB() * BIKE_COLS.length)], occ: rB() < 0.86 };
          if (lv === 0 && key === TRAY_ROW && tier === 1 && i === TRAY_I) b.tray = true;
          slots[lv].push(b);
          if (lv === 0) { if (!rowsL1.has(key)) rowsL1.set(key, { k, s, n, slots: [] }); rowsL1.get(key).slots.push(b); }
        }
      }
    }
  });
  // hero row: exactly 8 free spaces, two of them the lower slots next to the lane (i 0 and 1)
  { const row = rowsL1.get(HERO_ROW).slots; row.forEach(b => b.occ = true); const r = rng(5); let f = 0; row.forEach(b => { if (b.tier === 0 && (b.i === 0 || b.i === 1)) b.occ = false; }); while (f < 6) { const b = row[2 + Math.floor(r() * (row.length - 2))]; if (b.occ && !(b.tier === 0 && b.i < 2)) { b.occ = false; f++; } } }
  const heroP = rowsL1.get(HERO_ROW).slots.find(b => b.tier === 0 && b.i === 1);   // the person's slot
  const heroG = rowsL1.get(HERO_ROW).slots.find(b => b.tier === 0 && b.i === 0);   // Gus's slot
  const traySlot = slots[0].find(b => b.tray); traySlot.occ = false;
  const lowerSets = FL.map((y, lv) => bikeSet(slots[lv].filter(b => b.tier === 0 && b.occ)));
  const upperSets = FL.map((y, lv) => bikeSet(slots[lv].filter(b => b.tier === 1 && b.occ)));
  // rack steel: spine rails and upper trays (static, per level); upper trays appear with the second tier
  const rackM = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.5, metalness: 0.5 });
  const lowerRack = [], upperRack = [[], [], []];
  FL.forEach((y, lv) => {
    for (let k = 0; k <= 10; k++) for (const n of [1, -1]) {
      const zMax = n > 0 && k >= 4 && k <= 6 ? 20.5 : 24.8, z0 = 3.0, len = zMax - z0;
      lowerRack.push({ p: [XC(k), y + 0.25, n * (z0 + len / 2)], s: [0.12, 0.5, len] });
      for (let zz = z0; zz <= zMax; zz += 2.4) lowerRack.push({ p: [XC(k), y + 0.75, n * zz], s: [0.1, 1.5, 0.1] });
      upperRack[lv].push({ p: [XC(k), y + 1.25, n * (z0 + len / 2)], s: [0.5, 0.08, len] });
    }
    slots[lv].filter(b => b.tier === 1 && !b.tray).forEach(b => upperRack[lv].push({ p: [XC(b.k) + b.s * 1.0, y + 1.3, b.z], s: [1.9, 0.05, 0.09] }));
    slots[lv].filter(b => b.tier === 0).forEach(b => lowerRack.push({ p: [XC(b.k) + b.s * 1.0, y + 0.04, b.z], s: [1.8, 0.05, 0.08] }));
  });
  instBoxes(scene, rackM, lowerRack, false);
  const upperRackIM = upperRack.map(l => instBoxes(scene, rackM, l, false));
  // slot lights (level 1): one per slot, at the aisle end, lower strip and upper strip
  const lightSlots = slots[0];
  const lightIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.07, 0.16), new THREE.MeshBasicMaterial({ color: 0xffffff }), lightSlots.length);
  { const d = new THREE.Object3D(), c = new THREE.Color(0x3a3d40); lightSlots.forEach((b, i) => { d.position.set(XC(b.k) + b.s * 1.98, FL[0] + (b.tier ? 2.62 : 1.18), b.z); d.updateMatrix(); lightIM.setMatrixAt(i, d.matrix); lightIM.setColorAt(i, c); }); }
  lightIM.frustumCulled = false; scene.add(lightIM);
  const lightBars = [];
  for (const [key, row] of rowsL1) for (const h of [1.18, 2.62]) { const zs = row.slots.map(b => b.z); lightBars.push({ p: [XC(row.k) + row.s * 1.98, FL[0] + h + 0.07, (Math.min(...zs) + Math.max(...zs)) / 2], s: [0.05, 0.05, Math.max(...zs) - Math.min(...zs) + 0.4] }); }
  instBoxes(scene, rackM, lightBars, false);
  // row signs over the lane end of every row (level 1)
  const signs = [];
  const drawSign = (sg, txt, col) => { const g = sg.ctx, w = 256, h = 112; g.fillStyle = '#121518'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a4048'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.font = '800 84px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(txt, w / 2 + 30, h / 2 + 4); g.fillStyle = col; g.beginPath(); g.moveTo(26, 30); g.lineTo(26, 82); g.lineTo(58, 56); g.closePath(); g.fill(); sg.tex.needsUpdate = true; };
  for (const [key, row] of rowsL1) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 112; const ctx = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const grp = new THREE.Group(); grp.position.set(XC(row.k) + row.s * 1.0, FL[0] + 2.95, row.n * 2.7); scene.add(grp);
    kit.box(grp, [1.5, 0.66, 0.12], 0x2a2f35, [0, -0.33, 0]);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshBasicMaterial({ map: tex })); face.position.set(0, 0, -row.n * 0.07); face.rotation.y = row.n > 0 ? Math.PI : 0; grp.add(face);
    kit.box(grp, [0.05, 0.4, 0.05], 0x50565e, [0, 0.0, 0]);
    const sg = { key, row, ctx, tex, last: '', gx: grp.position.x }; signs.push(sg); drawSign(sg, '', '#30363c');
  }
  const heroSign = signs.find(s => s.key === HERO_ROW);

  // ---------------- the square: railings, planters, lamps, benches ----------------
  const sq = new THREE.Group(); scene.add(sq);
  const railList = [];
  const railLine = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0); railList.push({ p: [(x0 + x1) / 2, 0.9, (z0 + z1) / 2], s: [L, 0.07, 0.07], ry: -a }); for (let u = 0; u <= L; u += 2) railList.push({ p: [x0 + (x1 - x0) * u / L, 0.45, z0 + (z1 - z0) * u / L], s: [0.07, 0.9, 0.07] }); return { x0, z0, x1, z1, L, a }; };
  const rails = [railLine(-58, -24, 58, -24), railLine(-30, -8, -2, -8), railLine(8, -10, 34, -10), railLine(-40, 8, -14, 8), railLine(12, 6, 40, 6), railLine(-58, -22, -58, 22), railLine(58, -22, 58, 22), railLine(-46, 22, 46, 22)];
  instBoxes(sq, kit.mat(0x5d636b, { metalness: 0.4, roughness: 0.5 }), railList);
  const planters = [[-30, 14], [-12, -16], [22, -17], [32, 15], [-48, -6], [46, -4], [-8, 17]];
  planters.forEach(([x, z]) => { kit.box(sq, [4, 0.6, 4], 0xa9a196, [x, 0, z]); kit.tree(sq, [x, 0.6, z], 1.4); });
  for (let x = -50; x <= 50; x += 20) { kit.box(sq, [0.14, 6, 0.14], 0x4a5058, [x, 0, -20]); kit.box(sq, [1.2, 0.12, 0.3], 0x4a5058, [x + 0.5, 6, -20]); }
  occB.push(...planters.map(([x, z]) => [x - 2.6, -1, z - 2.6, x + 2.6, 5, z + 2.6]));
  // square bikes: along every railing (both sides) and around planters, then a sea everywhere else
  const sqList = [], rS = rng(71);
  rails.forEach((r, ri) => { for (let u = 0.5; u < r.L - 0.3; u += 0.62) for (const side of [-1, 1]) { const px = r.x0 + Math.cos(r.a) * u, pz = r.z0 + Math.sin(r.a) * u, nx = -Math.sin(r.a) * side, nz = Math.cos(r.a) * side; if (Math.abs(px) > 57 || Math.abs(pz) > 25 || (ri === 0 && side < 0)) continue; sqList.push({ x: px + nx * 0.95, y: 0, z: pz + nz * 0.95, ry: -r.a + Math.PI / 2 * side + (rS() - 0.5) * 0.25, lean: (rS() - 0.5) * 0.1, col: BIKE_COLS[Math.floor(rS() * BIKE_COLS.length)], ph: 'rail' }); } });
  planters.forEach(([x, z]) => { for (let a = 0; a < Math.PI * 2; a += 0.3) sqList.push({ x: x + Math.cos(a) * 3.0, y: 0, z: z + Math.sin(a) * 3.0, ry: -a + (rS() - 0.5) * 0.3, lean: (rS() - 0.5) * 0.1, col: BIKE_COLS[Math.floor(rS() * BIKE_COLS.length)], ph: 'rail' }); });
  for (let n = 0; n < 2600; n++) {
    const x = -56 + rS() * 112, z = -22 + rS() * 43;
    if (planters.some(([px, pz]) => Math.abs(px - x) < 3.6 && Math.abs(pz - z) < 3.6)) continue;
    if (sqList.some(b => Math.abs(b.x - x) < 0.5 && Math.abs(b.z - z) < 0.9)) continue;
    const a0 = Math.floor(rS() * 4) * Math.PI / 2;
    sqList.push({ x, y: 0, z, ry: a0 + (rS() - 0.5) * 0.6, lean: (rS() - 0.5) * 0.15, col: BIKE_COLS[Math.floor(rS() * BIKE_COLS.length)], ph: 'sea' });
  }
  const sqSet = bikeSet(sqList, true);
  // hook path: low diagonal swoop over the square toward the station
  const hookA = V3(-44, 1.5, -21), hookB = V3(6, 2.6, 15);
  const hookDist = b => { const ab = hookB.clone().sub(hookA), ap = V3(b.x - hookA.x, 0, b.z - hookA.z); ab.y = 0; const u = clamp(ap.dot(ab) / ab.lengthSq()); return { u, d: Math.hypot(b.x - (hookA.x + ab.x * u), b.z - (hookA.z + ab.z * u)) }; };
  sqList.forEach(b => {
    const { u, d } = hookDist(b);
    if (d < 14) b.pop = Math.max(0.0, (u - 0.3) * T0(1) * 0.9 + d * 0.015 - 0.3);
    else if (b.ph === 'rail') b.pop = T0(SN.lock) + 0.2 + rS() * (D(SN.lock) - 0.4);
    else b.pop = T0(SN.jungle) + 0.1 + clamp(Math.hypot(b.x + 20, b.z + 8) / 60) * (D(SN.jungle) - 1.2) + rS() * 0.3;
  });
  // keep the hook path itself clear of bikes (the camera skims over it)
  sqList.forEach(b => { const { d } = hookDist(b); if (d < 1.3) b.skip = true; });

  // ---------------- station hall ----------------
  const st = new THREE.Group(); scene.add(st);
  const HW = 52, HD = 46, HH = 17;               // half width, depth, height
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fc6dc, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.2, depthWrite: false });
  const fac = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW, HH), glassM); fac.position.set(0, HH / 2, FZ); st.add(fac);
  const mull = [];
  for (let x = -HW; x <= HW; x += 3) mull.push({ p: [x, HH / 2, FZ], s: [0.14, HH, 0.25] });
  for (let y = 0; y <= HH; y += 4.25) mull.push({ p: [0, y, FZ], s: [2 * HW, 0.14, 0.25] });
  instBoxes(st, kit.mat(0xe8e8e4), mull, false);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(uvBox(1, HH, HD, 6, 6), M({ map: winTex })); m.position.set(s * (HW + 0.5), HH / 2, FZ + HD / 2); st.add(m); }
  { const m = new THREE.Mesh(uvBox(2 * HW, HH, 1, 6, 6), M({ map: winTex })); m.position.set(0, HH / 2, FZ + HD + 0.5); st.add(m); }
  // wavy roof
  const roofGeo = new THREE.PlaneGeometry(2 * HW + 4, HD + 6, 1, 48); roofGeo.rotateX(-Math.PI / 2);
  { const p = roofGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, HH + 1.6 * Math.sin((z + HD / 2 + 3) / (HD + 6) * Math.PI * 4 - Math.PI / 2)); } roofGeo.computeVertexNormals(); }
  const roof = new THREE.Mesh(roofGeo, M({ color: 0xf1efe9, side: THREE.DoubleSide, roughness: 0.7 })); roof.position.set(0, 0, FZ + HD / 2); roof.receiveShadow = true; st.add(roof);
  // tree-like columns, kiosks and departure boards inside
  const tcol = [];
  for (let x = -40; x <= 40; x += 16) for (const z of [FZ + 14, FZ + 32]) { tcol.push({ p: [x, HH / 2, z], s: [0.6, HH, 0.6] }); tcol.push({ p: [x - 1.6, HH - 2.5, z], s: [0.35, 5.5, 0.35], rz: 0.6 }); tcol.push({ p: [x + 1.6, HH - 2.5, z], s: [0.35, 5.5, 0.35], rz: -0.6 }); }
  instBoxes(st, kit.mat(0xe4e2dc), tcol, false);
  const boardTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#1b2a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd34a'; for (let y = 14; y < h; y += 20) { g.fillRect(10, y, 30, 8); g.fillRect(50, y, 110 + (y * 7) % 60, 8); g.fillRect(210, y, 30, 8); } });
  for (const x of [-24, 24]) { const b = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 0.3), [M({ color: 0x1b2a4a }), M({ color: 0x1b2a4a }), M({ color: 0x1b2a4a }), M({ color: 0x1b2a4a }), new THREE.MeshBasicMaterial({ map: boardTex }), new THREE.MeshBasicMaterial({ map: boardTex })]); b.position.set(x, 6.5, FZ + 14); st.add(b); }
  for (const [x, z, c] of [[-34, 44, 0xd9a05a], [-18, 52, 0x6f8fb0], [20, 50, 0x5f9a74], [36, 42, 0xc96a5a]]) { kit.box(st, [7, 3.2, 4], c, [x, 0, z]); kit.box(st, [7.4, 0.3, 4.4], 0xf2efe6, [x, 3.2, z]); }
  occB.push([-HW - 1, 0, FZ - 0.4, HW + 1, HH + 3, FZ + 0.4]);

  // ---------------- city around ----------------
  const cityList = [], rC = rng(19);
  const freeCity = (x, z) => !(x > -92 && x < 92 && z > -78 && z < 82) && !(Math.abs(z) < 12 && Math.abs(x) < 400) && !(z > -48 && z < -34) && !(z > -76 && z < -64) && !(z > 82 && z < 94);
  for (let n = 0; n < 900; n++) {
    const x = -330 + rC() * 660, z = -330 + rC() * 660; if (!freeCity(x, z)) continue;
    const w = 12 + rC() * 14, d = 10 + rC() * 12, h = 9 + Math.pow(rC(), 2) * 30;
    if (!freeCity(x - w / 2 - 2, z - d / 2 - 2) || !freeCity(x + w / 2 + 2, z + d / 2 + 2) || !freeCity(x - w / 2 - 2, z + d / 2 + 2) || !freeCity(x + w / 2 + 2, z - d / 2 - 2)) continue;
    if (cityList.some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 3 && Math.abs(o.z - z) < (o.d + d) / 2 + 3)) continue;
    cityList.push({ x, z, w, d, h });
  }
  const cityM = M({ map: winTex }); cityM.map.wrapS = cityM.map.wrapT = THREE.RepeatWrapping;
  cityList.forEach((o, i) => { const m = new THREE.Mesh(uvBox(o.w, o.h, o.d, 6, 6), cityM); m.position.set(o.x, o.h / 2, o.z); m.castShadow = true; m.receiveShadow = true; scene.add(m); kit.box(scene, [o.w + 0.6, 0.6, o.d + 0.6], [0x7a4a3a, 0x5a5f66, 0x8a5a44][i % 3], [o.x, o.h, o.z]); occB.push([o.x - o.w / 2 - 1, -1, o.z - o.d / 2 - 1, o.x + o.w / 2 + 1, o.h + 2, o.z + o.d / 2 + 1]); });
  // a few street trees
  const strees = []; for (let x = -300; x < 300; x += 14) for (const z of [-49, -32]) if (Math.abs(x) > 40 || z === -49) strees.push([x + 3, z]);
  strees.forEach(([x, z]) => { if (z === -32 && Math.abs(x) < 40) return; kit.tree(z === -32 || Math.abs(x) < 40 ? fStreet : scene, [x, 0, z], 1.3); });

  // ---------------- traffic ----------------
  const cars = [];
  for (let n = 0; n < 12; n++) { const w = n % 2 === 0; const c = kit.car(scene, [0, 0, w ? -43.5 : -38.5], style.PALETTE.cars[n % 7], w ? Math.PI : 0); cars.push({ c, w, x0: n * 57, v: 11 + (n % 3) * 2, z: w ? -43.5 : -38.5, onF: true }); }
  for (let n = 0; n < 10; n++) { const w = n % 2 === 0; const c = kit.car(scene, [0, 0, w ? -71.5 : -68.5], style.PALETTE.cars[(n + 3) % 7], w ? Math.PI : 0); cars.push({ c, w, x0: n * 71, v: 12 + (n % 3) * 2, z: w ? -71.5 : -68.5 }); }
  // a city bus (generic)
  const bus = new THREE.Group(); scene.add(bus); kit.box(bus, [12, 2.6, 2.5], 0xe9e4d8, [0, 0.4, 0]); kit.box(bus, [11.6, 0.9, 2.55], 0x41566b, [0, 1.6, 0]); for (const x of [-4, 4]) for (const z of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); bus.add(w); }

  // ---------------- people and riders ----------------
  const PCOL = [0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f, 0x3a3a3a, 0xe0c080];
  const person = (parent, c) => { const p = kit.person(parent, [0, 0, 0]); p.children[0].material = kit.mat(PCOL[c % PCOL.length]); return p; };
  const frameMats = BIKE_COLS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.2 }));
  // a rider: bike + seated person (lean forward); .walk() switches to a person walking beside the bike
  const makeRider = (n) => {
    const g = new THREE.Group(); scene.add(g);
    const fr = new THREE.Mesh(frameGeo, frameMats[n % frameMats.length]), wh = new THREE.Mesh(wheelsGeo, wheelM); fr.castShadow = wh.castShadow = true; g.add(fr, wh);
    const p = person(g, n); p.scale.setScalar(0.86); p.position.set(-0.2, 0.42, 0); p.rotation.z = -0.18;
    const r = { g, p, fr, wh, mode: 'ride' };
    r.ride = () => { if (r.mode !== 'ride') { r.mode = 'ride'; p.position.set(-0.2, 0.42, 0); p.rotation.set(0, 0, -0.18); p.scale.setScalar(0.86); } };
    r.walk = (side = 1) => { r.mode = 'walk'; p.position.set(0.1, 0, 0.55 * side); p.rotation.set(0, 0, 0); p.scale.setScalar(1); };
    return r;
  };
  // through-lane riders on level 1 (and both ramps), both directions; L2/L3 lanes get their own
  const laneRiders = [];
  for (let n = 0; n < 16; n++) { const d = n % 2 ? 1 : -1; laneRiders.push({ r: makeRider(n + 3), d, z: d > 0 ? 1.0 : -1.0, x0: n * 11.9 + (n % 3) * 3, v: 5.2 + (n % 4) * 0.4, lv: 0 }); }
  for (let n = 0; n < 12; n++) { const d = n % 2 ? 1 : -1; laneRiders.push({ r: makeRider(n + 7), d, z: d > 0 ? 1.0 : -1.0, x0: n * 6.3, v: 4.6 + (n % 3) * 0.5, lv: 1 + (n % 2) }); }
  // walkers on the square, in the hall and in the garage aisles
  const walkers = [];
  for (let n = 0; n < 26; n++) { const p = person(scene, n); walkers.push({ p, kind: 'square', x0: n * 9.1, z: -20 + (n * 7.3) % 40, d: n % 2 ? 1 : -1, v: 1.2 + (n % 4) * 0.12, ph: n }); }
  for (let n = 0; n < 34; n++) { const p = person(scene, n + 2); walkers.push({ p, kind: 'hall', x0: n * 6.1, z: 37 + (n * 5.7) % 26, d: n % 2 ? 1 : -1, v: 1.2 + (n % 4) * 0.12, ph: n }); }
  // stair climbers (S14) and the naive stair-dragger (S4)
  const climbers = []; [-4.6, -3.2, -1.6, -0.2, 3.6, 4.8, 1.0].forEach((x, n) => climbers.push({ p: person(scene, n + 4), x, dz: 2.4 + (n % 3) * 1.3 + n * 0.3 }));
  const upZ = t => lerp(SZ0 - 1.2, SZ1 + 2.5, ease.cruise(clamp((t - T0(SN.up)) / (T0(SN.free) - T0(SN.up)))));
  const dragger = makeRider(9);
  const rampRider = makeRider(2);
  const parker = makeRider(4);                 // parks in the hero row (sensor beat)
  const trayMan = person(scene, 1);
  const gateRider = makeRider(5);
  // square riders (S0/S1): ride in and lock up along the mid-square railing at z = -8
  const sqRiders = []; for (let n = 0; n < 5; n++) sqRiders.push({ r: makeRider(n), xs: -29 + n * 4.6, t0: T0(SN.lock) + 0.15 + n * 0.45 });
  sqRiders.forEach(o => o.b = { x: o.xs, y: 0, z: -8 + 0.95, ry: -Math.PI / 2, lean: 0.02 });

  // ---------------- hero tray (S8) ----------------
  const trayPiv = new THREE.Group(); scene.add(trayPiv);
  const TS = traySlot, TX_IN = XC(TS.k) + TS.s * 0.05;               // inner end of the tray (s = -1: tray runs toward -x)
  trayPiv.position.set(TX_IN, FL[0] + 1.3, TS.z);
  const trayMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.12), rackM); trayMesh.position.set(-0.95, 0, 0); trayPiv.add(trayMesh);
  for (const zz of [-0.07, 0.07]) { const lip = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.02), rackM); lip.position.set(-0.95, 0.05, zz); trayPiv.add(lip); }
  const trayBike = new THREE.Group(); trayPiv.add(trayBike);
  { const fr = new THREE.Mesh(frameGeo, frameMats[3]), wh = new THREE.Mesh(wheelsGeo, wheelM); trayBike.add(fr, wh); }
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.04), kit.mat(0xffd34a)); handle.position.set(-1.92, 0.1, 0); trayPiv.add(handle);

  // ---------------- gates (S15) ----------------
  const GATE_X = -33.2, gate = new THREE.Group(); scene.add(gate);
  const flaps = [];
  for (const z of [-2.4, 0, 2.4]) { kit.box(gate, [0.9, 1.05, 0.25], 0xd9dde0, [GATE_X, FL[0], z]); }
  const reader = kit.box(gate, [0.18, 0.18, 0.06], 0x30363c, [GATE_X - 0.3, FL[0] + 1.05, 1.2 - 1.05]);
  const readerLed = kit.box(gate, [0.12, 0.05, 0.07], 0x40ff80, [GATE_X - 0.3, FL[0] + 1.25, 0.15], { emissive: 0x20ff60, emissiveIntensity: 0, unique: true });
  for (const z of [-0.15, 0.15, -2.25, 2.25]) { const f = new THREE.Group(); f.position.set(GATE_X, FL[0] + 0.55, z); gate.add(f); kit.box(f, [0.05, 0.6, 0.9], 0xbfe0ee, [0, -0.3, Math.sign(z) * 0.45], { transparent: true, opacity: 0.6 }); flaps.push({ f, s: Math.sign(z), main: Math.abs(z) < 1 }); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  fold();
  // Gus's tiny bike (bright, with spinning wheels)
  const tiny = new THREE.Group(); scene.add(tiny); tiny.visible = false;
  { const fr = new THREE.Mesh(frameGeo, kit.mat(0xffb020, { roughness: 0.4 })); fr.castShadow = true; tiny.add(fr); }
  const tinyWheels = [WX, -WX].map(x => { const w = new THREE.Mesh(wheelGeo(14), wheelM); w.position.set(x, WR, 0); w.castShadow = true; tiny.add(w); return w; });
  const bell = kit.box(tiny, [0.08, 0.08, 0.08], 0xd8dde2, [0.3, 1.02, 0.2], { metalness: 0.8, roughness: 0.2 });
  const TINY = 0.3, GUSS = 0.27;
  const GF = V3(5.5, 0, 15.5);                  // final spot on the square, the station glass behind

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2', RED = '#ff8a7a';
  const wn = {
    n12: wAt(/^(12|twelve)/i, 0, 1.0), square0: wAt(/^square/i, 0, T1(0) - 0.6), burying: wAt(/^bury/i, 0, T1(0) - 1.2),
    lock: wAt(/^lock/i, 1, T0(1) + 1.2),
    chain: wAt(/^chain/i, 2, T0(2) + 1.3), jungle: wAt(/^jungle/i, 2, T1(2) - 0.6),
    dig: wAt(/^dig/i, 3, T0(3) + 0.6), three3: wAt(/^(three|3)/i, 3, T1(3) - 1.2),
    drag: wAt(/^drag/i, 4, T0(4) + 2.0), stairs4: wAt(/^stair/i, 4, T1(4) - 0.5),
    ride5: wAt(/^ride/i, 5, T0(5) + 2.2), ramps: wAt(/^ramp/i, 5, T1(5) - 0.5),
    through: wAt(/^through/i, 6, T0(6) + 1.0), off: wAt(/^off/i, 6, T1(6) - 0.4),
    fill: wAt(/^fill/i, 7, T0(7) + 1.1), two7: wAt(/^(two|2|too)/i, 7, T1(7) - 0.8),
    slides: wAt(/^slide/i, 8, T0(8) + 0.5), tilts: wAt(/^tilt/i, 8, T0(8) + 1.2), roll: wAt(/^roll/i, 8, T0(8) + 2.0), push8: wAt(/^push/i, 8, T1(8) - 0.9),
    twist: wAt(/^twist/i, 9, T0(9) + 0.5), empty: wAt(/^empty/i, 9, T0(9) + 2.0),
    digital: wAt(/^digital/i, 10, T0(10) + 1.0), counts: wAt(/^count/i, 10, T0(10) + 2.0), gap: wAt(/^gap/i, 10, T1(10) - 0.4),
    sensors: wAt(/^sensor/i, 11, T0(11) + 0.2), drops: wAt(/^drop/i, 11, T0(11) + 2.0), parks: wAt(/^park/i, 11, T1(11) - 0.4),
    tinyW: wAt(/^tiny/i, 12, T0(12) + 2.0), green: wAt(/^green/i, 12, T1(12) - 0.6),
    parks13: wAt(/^park/i, 13, T0(13) + 0.3), drops13: wAt(/^drop/i, 13, T0(13) + 2.2), important: wAt(/^important/i, 13, T1(13) - 0.6),
    stairs14: wAt(/^stair/i, 14, T0(14) + 2.0), hall: wAt(/^hall/i, 14, T1(14) - 0.4),
    n24: wAt(/^(24|twenty)/i, 15, T0(15) + 0.4), free15: wAt(/^free/i, 15, T0(15) + 1.4),
    floors16: wAt(/^floor/i, 16, T0(16) + 1.5), n2019: wAt(/^(2019|two)/i, 16, T0(16) + 2.6), biggest: wAt(/^biggest/i, 16, T1(16) - 1.2),
  };
  Hh(lbl('12,500 BIKES', YEL), wn.n12 - 0.1, T0(1), 0, YA, 0.13);
  Hh(lbl('KEEP THE SQUARE CLEAR', WRM), wn.burying - 0.2, T0(1), 0, YB, 0.09);
  Hh(lbl('LOCK UP ANYWHERE?', WRM), wn.lock - 0.3, T0(2), 0, YA, 0.1);
  Hh(lbl('METAL JUNGLE!', ORG), wn.jungle - 0.25, T0(3), 0, YA, 0.13);
  Hh(lbl('DIG DOWN', YEL), wn.dig - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('3 LEVELS', WRM), wn.three3 - 0.1, T0(4), 0, YB, 0.12);
  Hh(lbl('UGH...', ORG), wn.drag - 0.1, T0(5), 0, YA, 0.13);
  Hh(lbl('KEEP RIDING', GRN), wn.ride5 - 0.2, T0(6), 0, YA, 0.12);
  Hh(lbl('RIDE STRAIGHT THROUGH', YEL), wn.through - 0.2, T0(7), 0, YA, 0.09);
  Hh(lbl('FULL ALREADY?', ORG), wn.fill - 0.2, wn.two7 - 0.15, 0, YA, 0.11);
  Hh(lbl('2 TIERS', YEL), wn.two7 - 0.1, T0(8), 0, YA, 0.13);
  Hh(lbl('SLIDE', YEL), wn.slides - 0.1, T0(9), -0.45, YA, 0.1);
  Hh(lbl('TILT', WRM), wn.tilts - 0.1, T0(9), 0.45, YA, 0.1);
  Hh(lbl('PUSH UP', GRN), wn.push8 - 0.1, T0(9), 0, YB, 0.1);
  Hh(lbl('WHERE IS A GAP?', WRM), wn.twist + 0.2, T0(10), 0, YA, 0.11);
  Hh(lbl('FREE SPACES PER ROW', GRN), wn.counts - 0.2, T0(11), 0, YA, 0.09);
  Hh(lbl('SENSORS', YEL), wn.sensors - 0.1, T0(12), 0, YA, 0.12);
  Hh(lbl('8 → 7', GRN), wn.drops - 0.1, T0(12), 0, YB, 0.11);
  Hh(lbl('7 → 6', GRN), wn.drops13 - 0.1, wn.important - 0.6, 0, YA, 0.12);
  Hh(kit.bubble(scene, 'I count!', [0, 0, 0], 1), wn.important - 0.6, T0(14), -0.2, 0.75, 0.14);
  Hh(lbl('STRAIGHT TO THE TRAINS', YEL), wn.stairs14 - 0.2, T0(15), 0, YA, 0.09);
  Hh(lbl('FIRST 24 H FREE', GRN), wn.n24 - 0.1, T0(16), 0, YA, 0.11);
  Hh(lbl('3 FLOORS', YEL), wn.floors16 - 0.15, T0(17), 0, YA, 0.12);
  Hh(lbl('FINISHED 2019', WRM), wn.n2019 - 0.1, wn.biggest - 0.25, 0, YB, 0.11);
  Hh(lbl("WORLD'S LARGEST", YEL), wn.biggest - 0.2, T0(17), 0, YB, 0.11);
  Hh(lbl('STATIONSPLEIN BIKE GARAGE'), T0(17) + 0.3, END + 1, 0, 1.3, 0.12);
  Hh(lbl('Utrecht, Netherlands', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.5, -0.5, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, 200, z + 140); sun.target.updateMatrixWorld(); };
  const fSink = t => prog(t, wn.dig - 0.2, 1.3, ease.inOut);
  const cutaway = t => (t >= T0(SN.dig) && t < T0(SN.stairs)) || t >= T0(SN.finale);
  const lowerFill = (b, t) => { if (t < T0(SN.dig)) return 0; const d = Math.hypot(b.x, b.z) / 44 + (2 - b.lv) * 0.25; return prog(t, wn.dig + 1.1 + d * 1.6, 0.35, ease.back); };
  const TIER_FOCUS = V3(-9.6, 0, -10);
  const upperFill = (b, t) => { if (t < T0(SN.tiers)) return 0; if (b.lv > 0) return t >= wn.two7 ? 1 : 0; const d = Math.hypot(b.x - TIER_FOCUS.x, b.z - TIER_FOCUS.z); return prog(t, wn.two7 - 0.35 + d * 0.035, 0.35, ease.back); };
  // free counts per row (lower + upper), with the hero row changing as the person and then Gus park
  const tParker = wn.drops - 0.25, tGus = wn.drops13 - 0.25;
  const freeIn = (row, t) => row.slots.filter(b => !b.occ && !(b === heroP && t >= tParker) && !(b === heroG && t >= tGus) && !(b.tray && t >= T0(SN.tray) + 2.6)).length;
  const lightOn = (b, t) => { const d = Math.hypot(b.x - 6, b.z) ; return t >= T0(SN.signs) + 0.15 + d * 0.035; };
  let lastSq = '', lastLow = '', lastUp = '', lastLight = '';
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 300; scene.fog.far = 1100;
    focusSun(0, 0);
    const cut = cutaway(t), sink = t < T0(SN.dig) ? 0 : fSink(t);
    // trench block sinks during the dig and stays down; the inner south wall hides the trench in interior shots
    F.position.y = -7.3 - sink * 15; F.visible = sink < 0.999; fStreet.position.y = -sink * 15; fStreet.visible = sink < 0.999;
    southWall.visible = !cut;
    lids.forEach(l => l.visible = t < T0(SN.dig) + 1.0);
    // square bikes: pop in, vanish (into the ground) during the dig
    const gone = t < T0(SN.dig) ? 0 : prog(t, wn.dig - 0.3, 0.8, ease.in);
    sqSet.vis(gone < 0.999);
    const skey = gone > 0 ? 'g' + gone.toFixed(3) : t < T0(SN.dig) ? 'p' + Math.floor(t * 30) : 'x';
    if (sqSet.vis && skey !== lastSq && gone < 0.999) { lastSq = skey; sqSet.write((b, o) => { const k = b.skip ? 0 : prog(t, b.pop, 0.3, ease.back) * (1 - gone); place(b, o, k, -gone * 1.2); }); }
    // garage bikes
    const lk = t < T0(SN.dig) ? 'none' : t < wn.dig + 3.4 ? 'l' + Math.floor(t * 30) : 'all';
    if (lk !== lastLow) { lastLow = lk; lowerSets.forEach(set => set.write((b, o) => place(b, o, lowerFill(b, t)))); }
    lowerSets.forEach((s, lv) => s.vis(t >= T0(SN.dig) && (lv === 0 || cut)));
    const uk = t < T0(SN.tiers) ? 'none' : t < wn.two7 + 2.5 ? 'u' + Math.floor(t * 30) : 'all';
    if (uk !== lastUp) { lastUp = uk; upperSets.forEach(set => set.write((b, o) => { const k = upperFill(b, t); place(b, o, k, (1 - Math.min(1, k)) * -0.8); })); }
    upperSets.forEach((s, lv) => s.vis(t >= T0(SN.tiers) && (lv === 0 || cut)));
    upperRackIM.forEach((m, lv) => m.visible = t >= T0(SN.tiers) && (lv === 0 || cut));
    // hero bikes of the hero row: drawn as part of the lower set only if occupied from the start; the parker and Gus add theirs
    // slot lights + row signs
    const lkey = t < T0(SN.signs) ? 'off' : t < T0(SN.signs) + 3.5 ? 'w' + Math.floor(t * 30) : 'on' + (t >= tParker) + (t >= tGus) + (t >= T0(SN.tray) + 2.6);
    if (lkey !== lastLight) {
      lastLight = lkey; const c = new THREE.Color();
      lightSlots.forEach((b, i) => { const onn = lightOn(b, t) && (b.tier === 0 || t >= T0(SN.tiers)); const occ = b.occ || (b === heroP && t >= tParker) || (b === heroG && t >= tGus) || (b.tray && t >= T0(SN.tray) + 2.6); lightIM.setColorAt(i, c.set(!onn ? 0x3a3d40 : occ ? 0xff3b30 : 0x2ee66a)); });
      lightIM.instanceColor.needsUpdate = true;
      signs.forEach(sg => { const onn = t >= T0(SN.signs) + 0.3 + Math.hypot(XC(sg.row.k) - 6, 0) * 0.035; const n = freeIn(sg.row, t), txt = onn ? String(n) : ''; const k = txt + onn; if (k !== sg.last) { sg.last = k; drawSign(sg, txt, onn ? (n > 0 ? '#3cff7a' : '#ff4a3a') : '#30363c'); } });
    }
    // traffic
    cars.forEach(o => { const x = -330 + (((o.x0 + (o.w ? -1 : 1) * o.v * t) % 660) + 660) % 660; o.c.position.x = x; o.c.position.y = o.onF && Math.abs(x) < GX + 2 ? -sink * 15 : 0; o.c.visible = !(o.onF && sink > 0.02 && Math.abs(x) < GX + 3); });
    { const x = -120 + ((t * 7) % 240); bus.position.set(x, 0, -38.5); bus.visible = !(sink > 0.02 && Math.abs(x) < GX + 8); }
    // lane riders
    const gagOn = t >= T0(SN.gus1) && t < T0(SN.up);
    laneRiders.forEach(o => {
      let x, y, sc = 1;
      if (o.lv === 0) { x = -95 + (((o.x0 + o.d * o.v * t) % 190) + 190) % 190; y = rampY(x); }
      else { x = -34 + (((o.x0 + o.d * o.v * t) % 68) + 68) % 68; y = FL[o.lv]; sc = clamp((34 - Math.abs(x)) / 1.5); }
      o.r.g.position.set(x, y + 0.02, o.z); o.r.g.rotation.set(0, o.d > 0 ? 0 : Math.PI, o.lv === 0 && Math.abs(x) > GX && Math.abs(x) < RAMP_X ? o.d * Math.sign(x) * rampAng : 0);
      o.r.g.scale.setScalar(Math.max(sc, 0.001));
      const lvOK = o.lv === 0 ? true : cut;
      o.r.g.visible = t >= T0(SN.dig) + 1.5 && lvOK && !gagOn && !(t >= T0(SN.ramp) && t < T0(SN.through) && o.lv === 0 && o.d < 0 && x < -10) && !(t >= T0(SN.signs) && t < T0(SN.gus1) && o.lv === 0 && Math.abs(x + 4) < 16) && !(t >= T0(SN.free) && t < T0(SN.finale) && o.lv === 0 && x < -20) && !(t >= T0(SN.ramp) && t < T0(SN.through) && Math.abs(x - rampX(t)) < 7);
    });
    // walkers
    walkers.forEach(o => {
      let x, y = 0, z = o.z;
      if (o.kind === 'square') { x = -55 + (((o.x0 + o.d * o.v * t) % 110) + 110) % 110; o.p.visible = t < T0(SN.dig) || t >= T0(SN.finale); if (t >= T0(SN.follow) - 0.1 && Math.abs(x - GF.x) < 3 && Math.abs(z - GF.z) < 4) o.p.visible = false; }
      else { x = -45 + (((o.x0 + o.d * o.v * t) % 90) + 90) % 90; o.p.visible = true; if (Math.abs(x) < 7.5 && z < SZ1 + 1.5) z = SZ1 + 2.5; }
      o.p.position.set(x, y + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI;
    });
    // square riders lock up (S1) and stay as parked bikes until the dig
    sqRiders.forEach((o, n) => {
      const r = o.r; r.g.visible = t >= T0(SN.lock) - 0.05 && t < wn.dig - 0.2;
      if (!r.g.visible) return;
      const k = prog(t, o.t0, 1.5, ease.out), x = lerp(o.xs - 16, o.xs, k);
      if (k < 0.999) { r.ride(); r.g.position.set(x, 0, -6.2 + 0.0 * k); r.g.rotation.set(0, 0, 0); }
      else { const kk = prog(t, o.t0 + 1.5, 0.4, ease.out); r.g.position.set(o.xs, 0, lerp(-6.2, -7.05, kk)); r.g.rotation.set(0, lerp(0, Math.PI / 2, kk), 0); r.walk(1); const w = Math.max(0, t - o.t0 - 1.9); r.p.position.set(0.1 - w * 1.2, 0, 0.55); r.p.visible = w < 2.2; }
    });
    // the naive stair drag (S4): a person walks a bike down the stair, bumping step by step
    dragger.g.visible = t >= T0(SN.stairs) && t < T0(SN.ramp);
    if (dragger.g.visible) {
      const z = dragZ(t);
      const bump = Math.abs(Math.sin((t - T0(SN.stairs)) * 9)) * 0.08;
      dragger.walk(1); dragger.g.position.set(-1.5, stairY(z + 0.4) + 0.02 + bump, z); dragger.g.rotation.set(0, Math.PI / 2, 0); dragger.g.rotateZ(z < SZ1 && z > SZ0 ? -0.3 : 0);
      dragger.p.rotation.set(0, 0, 0.12);
    }
    // ramp rider (S5)
    rampRider.g.visible = t >= T0(SN.ramp) && t < T0(SN.through);
    if (rampRider.g.visible) { const x = rampX(t); rampRider.ride(); rampRider.g.position.set(x, rampY(x) + 0.02, 1.0); rampRider.g.rotation.set(0, 0, Math.abs(x) > GX && Math.abs(x) < RAMP_X ? -rampAng : 0); }
    // hero tray (S8): slide out, tilt down, bike rolled on, push back up and in
    {
      const T = T0(SN.tray), sl = prog(t, T + 0.15, 0.7, ease.inOut) * (1 - prog(t, T + 3.3, 0.6, ease.inOut)), tl = prog(t, T + 0.85, 0.6, ease.inOut) * (1 - prog(t, T + 2.6, 0.7, ease.inOut));
      trayPiv.position.x = TX_IN - 0.9 * sl * (t >= T && t < T0(SN.twist) ? 1 : 0);
      trayPiv.rotation.z = 0.68 * tl * (t >= T && t < T0(SN.twist) ? 1 : 0);
      const onT = t >= T + 1.45;
      trayBike.visible = t >= T + 1.45 || t >= T0(SN.twist);
      const rollK = prog(t, T + 1.45, 1.0, ease.out);
      trayBike.position.set(lerp(-2.2, -0.95, rollK), 0.03, 0); trayBike.rotation.set(0, 0, 0);
      trayPiv.visible = t >= T0(SN.tiers);
      trayMan.visible = t >= T - 0.05 && t < T0(SN.twist);
      if (trayMan.visible) { const back = prog(t, T + 3.1, 0.8); trayMan.position.set(TX_IN - 2.6 - 0.08 * Math.sin(t * 3), FL[0], TS.z - 1.0 - back * 0.8); trayMan.rotation.y = 0; }
      handle.visible = trayPiv.visible;
    }
    // parker (S11): walks a bike into the hero row's second slot
    parker.g.visible = t >= T0(SN.signs) + 2.0 && t < T0(SN.up);
    if (parker.g.visible) {
      const ent = prog(t, T0(SN.signs) + 2.0, wn.sensors - T0(SN.signs) - 1.6, ease.out), inn = prog(t, wn.sensors - 0.1, tParker - wn.sensors + 0.1, ease.inOut);
      parker.walk(-1);
      const bx = XC(heroP.k) + heroP.s * 1.0;
      if (inn <= 0) { parker.g.position.set(-9.4, FL[0] + 0.02, lerp(-11, heroP.z, ent)); parker.g.rotation.set(0, lerp(-Math.PI / 2, -Math.PI, prog(t, wn.sensors - 0.5, 0.45)), 0); }
      else { parker.g.position.set(lerp(-9.4, bx, inn), FL[0] + 0.02, heroP.z); parker.g.rotation.set(0, Math.PI, 0); }
      const away = Math.max(0, t - tParker - 0.2);
      parker.p.position.set(0.1 - away * 1.3, 0, -0.55 - (away > 0 ? 0.1 : 0)); parker.p.visible = away < 2.2;
    }
    // gate (S15)
    gate.visible = t >= T0(SN.free) && t < T0(SN.finale);
    if (gate.visible) {
      const tap = T0(SN.free) + 1.1, op = prog(t, tap + 0.25, 0.5, ease.out);
      flaps.forEach(f => f.f.rotation.y = f.main ? f.s * op * 1.45 : 0);
      readerLed.material.emissiveIntensity = t >= tap ? 2 : 0;
      gateRider.g.visible = true;
      const x = t < tap + 0.5 ? lerp(-43, GATE_X - 1.6, prog(t, T0(SN.free), 1.1, ease.out)) : lerp(GATE_X - 1.6, -18, prog(t, tap + 0.5, D(SN.free) - 1.4, ease.in));
      if (t < tap + 0.6) gateRider.walk(-1); else gateRider.ride();
      gateRider.g.position.set(x, rampY(x) + 0.02, t < tap + 0.6 ? 0.9 : 1.0); gateRider.g.rotation.set(0, 0, 0);
      if (gateRider.mode === 'walk') { gateRider.p.position.set(0.25, 0, -0.55); }
    } else gateRider.g.visible = false;
    // climbers (S14)
    climbers.forEach((c, n) => {
      c.p.visible = t >= T0(SN.up) - 0.05 && t < T0(SN.free);
      if (!c.p.visible) return;
      const z = upZ(t) + c.dz;
      c.p.position.set(c.x, (z < SZ0 ? -4 : stairY(z)) + Math.abs(Math.sin(t * 6 + n)) * 0.05, z); c.p.rotation.y = -Math.PI / 2;
    });

    // ---- Gus ----
    let gOn = false;
    tiny.visible = false;
    const G1 = T0(SN.gus1);
    if (t >= G1 && t < T0(SN.up)) {
      gOn = true; tiny.visible = true; gus.scale.setScalar(GUSS); tiny.scale.setScalar(TINY);
      const gp = gusPath(t);
      tiny.position.set(gp.x, FL[0] + 0.01, gp.z); tiny.rotation.set(0, gp.ry, 0);
      tinyWheels.forEach(w => w.rotation.z = -gp.dist / (WR * TINY));
      if (!gp.off) {
        // riding: on the saddle, bobbing
        const seat = V3(-0.22, 0.93, 0).multiplyScalar(TINY).applyAxisAngle(V3(0, 1, 0), gp.ry);
        gus.position.set(gp.x + seat.x, FL[0] + seat.y - 0.05 + Math.abs(Math.sin(t * 12)) * 0.012, gp.z + seat.z);
        gus.rotation.set(0, gp.ry, 0); fold();
        head.rotation.set(0, Math.sin(t * 2.6) * 0.5 * (t < T0(SN.gus2) ? 1 : 0), 0);
      } else {
        // hopped off: stands beside the slot, chest out, looking at the counter then at the camera
        const hop = prog(t, gp.offT, 0.45, ease.out);
        const p0 = V3(gp.x, FL[0] + 0.2, gp.z), p1 = V3(-9.95, FL[0], -2.75);
        gus.position.lerpVectors(p0, p1, hop); gus.position.y += Math.sin(hop * Math.PI) * 0.25;
        const look = prog(t, tGus - 0.2, 0.4), proud = prog(t, wn.important - 0.8, 0.5);
        gus.rotation.set(0, lerp(Math.PI, -0.35, prog(t, gp.offT + 0.3, 0.5)), 0);
        head.rotation.set(0, lerp(0.6, -0.2, proud), lerp(0.5 * look, 0.25, proud));
        fold();
        if (t >= wn.important - 0.9 && t < wn.important - 0.3) wings.forEach(c => c.rotation.x = 0.75 * c.userData.side + Math.sin(t * 20) * 0.25);
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(0.5);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-1.6 * (1 - landK), 0.6 * Math.sin(landK * Math.PI), -0.4 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.13, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.012 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- paths used by the timeline and the camera ----------------
  function dragZ(t) { const u = clamp((t - T0(SN.stairs) - 0.1) / (D(SN.stairs) + 0.1)); return lerp(SZ1 + 0.6, SZ0 + 4.5, ease.inOut(u) * 0.5 + u * 0.5); }
  function rampX(t) { return lerp(-88, -22, ease.cruise(clamp((t - T0(SN.ramp)) / D(SN.ramp)))); }
  // Gus: ride east along the lane, swing into the aisle, back into the slot, hop off
  function gusPath(t) {
    const G1 = T0(SN.gus1), G2 = T0(SN.gus2);
    const A = V3(-24, 0, -0.7), B = V3(-9.75, 0, -0.7), C = V3(-9.75, 0, heroG.z), Dd = V3(-11.35, 0, heroG.z);
    const u1 = clamp((t - G1) / (G2 - G1 + 0.6));
    if (t < G2 + 0.6) { const k = ease.cruise(u1); const p = A.clone().lerp(B, k); return { x: p.x, z: p.z, ry: 0, dist: (B.x - A.x) * k, off: false }; }
    const tIn = wn.parks13 - 0.1;
    const k2 = prog(t, G2 + 0.6, Math.max(0.5, tIn - G2 - 0.6), ease.inOut);
    const k3 = prog(t, tIn + 0.05, tGus - tIn, ease.inOut);
    let p, ry;
    if (k3 <= 0) { p = B.clone().lerp(C, k2); ry = lerp(0, Math.PI / 2, Math.min(1, k2 * 1.6)); }
    else { p = C.clone().lerp(Dd, k3); ry = lerp(Math.PI / 2, Math.PI, Math.min(1, k3 * 2)); }
    const dist = (B.x - A.x) + Math.abs(C.z - B.z) * k2 + Math.abs(Dd.x - C.x) * k3;
    return { x: p.x, z: p.z, ry, dist, off: t >= tGus + 0.1, offT: tGus + 0.1 };
  }
  const fA = t => lerp(-2.0, -1.86, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { cam.rotateY(0.006 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.005 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([hookA.toArray(), [-30, 1.6, -11], [-14, 2.0, 0.5], [-2, 2.4, 9.5], hookB.toArray()]);
  const hookLook = cat([[-28, 0.6, -9], [-14, 1.0, 1], [0, 1.8, 11], [8, 4.5, 20], [14, 8, 26]]);
  const sw = (t, u) => ease.cruise(u);
  dir
    // S0 hook: low swoop across the square as bikes pop up everywhere
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 74, push: 0, drift: 0 })
    // S1 alongside the riders locking up at the mid-square railing
    .follow(T0(1), (t, u) => { const k = sw(t, u); return { pos: [lerp(-34, -18, k), lerp(1.8, 2.2, k), lerp(-2.6, -3.2, k)], look: [lerp(-22, -10, k), 0.7, -8] }; }, { fov: 64 })
    // S2 crane up and back as the square fills
    .follow(T0(2), (t, u) => { const k = sw(t, u); return { pos: [lerp(-17.5, -30, k), lerp(3.5, 30, k), lerp(-19.5, -44, k)], look: [lerp(-8, 0, k), 0, lerp(-6, 2, k)] }; }, { fov: 64 })
    // S3 from above the south street, down into the opened trench in front of the three decks
    .follow(T0(3), (t, u) => { const k = ease.inOut(clamp(u * 1.05)); return { pos: [lerp(10, 4, k), lerp(26, -5.5, k), lerp(-70, -50, k)], look: [lerp(0, 0, k), lerp(-2, -6.5, k), lerp(0, -8, k)] }; }, { fov: 64, push: 0 })
    // S4 in the hall at the stair head, looking down as the bike is dragged down the steps
    .follow(T0(4), (t, u) => { const z = dragZ(t) + lerp(4.2, 3.4, u), y = Math.min(stairY(z) + lerp(2.4, 1.9, u), z < FZ + 0.5 ? -0.7 : 99); return { pos: [lerp(2.6, 1.8, u), y, z], look: [-1.3, stairY(dragZ(t)) + 0.6, dragZ(t) - 1.0] }; }, { fov: 62, push: 0 })
    // S5 chase the rider down the west ramp into the garage
    .follow(T0(5), (t, u) => { const x = rampX(t) - 4.6; return { pos: [x, rampY(x) + 1.55, -1.1], look: [x + 12, rampY(x + 12) + 0.6, 0.6] }; }, { fov: 70, push: 0, drift: 0 })
    // S6 along the through lane on level 1
    .follow(T0(6), (t, u) => { const k = sw(t, u); return { pos: [lerp(-26, -8, k), -2.1, lerp(0, 0, k)], look: [lerp(-12, 8, k), -2.9, lerp(-0.4, 0.4, k)] }; }, { fov: 70, push: 0 })
    // S7 down an aisle as the second tier pops on
    .follow(T0(7), (t, u) => { const k = sw(t, u); return { pos: [XA(3) + lerp(0.5, -0.4, k), lerp(-2.5, -1.6, k), lerp(-3.4, -8.5, k)], look: [XA(3) + lerp(-1.6, 0.6, k), -2.6, lerp(-12, -18, k)] }; }, { fov: 66 })
    // S8 close on the hero tray: slide, tilt, roll, push
    .follow(T0(8), (t, u) => { const k = sw(t, u); return { pos: [lerp(9.55, 9.35, k), lerp(-1.75, -2.05, k), lerp(-3.55, -4.0, k)], look: [lerp(11.5, 11.9, k), lerp(-3.0, -2.75, k), TS.z - 0.1] }; }, { fov: 64 })
    // S9 fly down a long aisle between identical rows
    .follow(T0(9), (t, u) => { const k = sw(t, u); return { pos: [XA(1) + 0.15 * Math.sin(t * 2), lerp(-2.4, -1.5, k), lerp(3.3, 17, k)], look: [XA(1) + 0.6 * Math.sin(t * 1.3), lerp(-2.6, -2.9, k), lerp(14, 28, k)] }; }, { fov: 66, push: 0 })
    // S10-S11 along the lane past the row signs lighting up, ending at the hero row as a bike is parked
    .follow(T0(10), (t, u) => { const k = ease.inOut(clamp((t - T0(10)) / (wn.sensors - T0(10) + 0.3))), q = clamp((t - wn.sensors) / (T1(11) - wn.sensors)); return { pos: [lerp(5, -7.4, k) - 0.5 * q, lerp(-1.7, -2.1, k), lerp(-0.6, -0.2, k) + 0.1 * q], look: [lerp(-1.5, -11.4, k), lerp(-1.3, -2.5, k), lerp(-2.8, -4.4, k)] }; }, { fov: 66, push: 0, drift: 0 })
    // S12-S13 low beside Gus riding the lane, then at the slot as he parks
    .follow(T0(12), (t, u) => {
      const gp = gusPath(t), G2 = T0(SN.gus2) + 0.6;
      const p1 = [gp.x + 0.9, FL[0] + 0.55, 0.75], l1 = [gp.x - 0.3, FL[0] + 0.3, -0.75];
      const k = prog(t, G2 - 0.3, 1.3, ease.inOut);
      const q2 = clamp((t - G2) / 4), p2 = [lerp(-9.05, -9.3, q2), FL[0] + lerp(0.6, 0.72, q2), lerp(-1.55, -1.8, q2)], l2 = [lerp(-10.75, -10.55, q2), FL[0] + 0.75, -3.0];
      if (k <= 0) return { pos: p1, look: l1 };
      const P = V3(...p1).lerp(V3(...p2), k), L = V3(...l1).lerp(V3(...l2), k);
      return { pos: P.toArray(), look: L.toArray() };
    }, { fov: 58, push: 0, drift: 0 })
    // S14 follow the commuters up the stair into the station hall
    .follow(T0(14), (t, u) => { const k = sw(t, u), z = upZ(t); return { pos: [2.2, Math.min((z < SZ0 ? -4 : stairY(z)) + 1.75, z < FZ + 0.5 ? -0.75 : 99), z], look: [0.5, lerp(-1.2, 3.2, k), z + 9] }; }, { fov: 70, push: 0 })
    // S15 at the gates: tap, flaps open, ride in
    .follow(T0(15), (t, u) => { const k = sw(t, u); return { pos: [lerp(-29.0, -30.2, k), lerp(-2.3, -2.6, k), lerp(-1.4, -1.5, k)], look: [lerp(-34.5, -33.5, k), -3.0, lerp(0.8, 0.6, k)] }; }, { fov: 64 })
    // S16 cutaway: rise from level 3 to above the clear square
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(8, 16, k), lerp(-4.5, 16, k), lerp(-33, -60, k)], look: [lerp(2, 0, k), lerp(-8.5, -3, k), lerp(0, 4, k)] }; }, { fov: 64, push: 0 })
    // S17 golden-hour orbit over the square, the station and the cutaway
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(-0.55, -0.15, k), R = lerp(86, 76, k); return { pos: [Math.sin(a) * R, lerp(34, 27, k), -Math.cos(a) * R + 6], look: [0, -2, 6] }; }, { fov: 60 })
    // S18 Gus on the square, the station glass behind, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(4.35, 4.15, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.y + 1.18;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.n12, wn.jungle, wn.dig, wn.three3, wn.through, wn.two7, wn.push8, wn.counts, wn.drops, wn.drops13, wn.n24, wn.floors16, wn.n2019, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.dig + 0.4, type: 'thud' }, { t: T0(SN.tray) + 1.4, type: 'thud' }, { t: tParker, type: 'ding' }, { t: tGus, type: 'ding' }, { t: T0(SN.free) + 1.1, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const inGarage = p => p.x > -GX + 0.4 && p.x < GX - 0.4 && p.z > -GZ + 0.4 && p.z < GZ - 0.4 && FL.some((y, i) => p.y > y + 0.3 && p.y < CEIL(i) - 0.25);
  const inRampCh = p => Math.abs(p.x) >= GX - 0.5 && Math.abs(p.x) <= RAMP_X + 2 && Math.abs(p.z) < CH - 0.3 && p.y > rampY(p.x) + 0.4 && p.y < (Math.abs(p.x) < GX + 0.4 ? -0.6 : 50);
  const inStair = p => Math.abs(p.x) < 5.8 && p.z > SZ0 - 0.5 && p.z < SZ1 + 1 && p.y > stairY(p.z) + 0.5 && (p.z > FZ + 0.4 || p.y < -0.6);
  const inTrench = (p, t) => cutaway(t) && t >= wn.dig + 1.2 && p.x > -GX + 0.4 && p.x < GX - 0.4 && p.z > TRZ + 0.4 && p.z < -GZ - 0.3 && p.y > -12.2;
  const blocked = (p, t) => {
    if (p.y < 0.25) { if (!(inGarage(p) || inRampCh(p) || inStair(p) || inTrench(p, t))) return 'underground'; }
    for (const b of occB) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    if (p.y > 0 && p.y < HH + 2 && p.x > -HW && p.x < HW && p.z > FZ - 0.4 && p.z < FZ + HD && !(p.z > FZ + 0.4 && p.y < HH - 1)) return 'hall-shell';
    if (inGarage(p)) {
      for (const [x, z] of COLS) if (Math.hypot(p.x - x, p.z - z) < 0.8) return 'column';
      for (let k = 0; k <= 10; k++) if (Math.abs(p.x - XC(k)) < 2.15 && Math.abs(p.z) > 2.7 && Math.abs(p.z) < (p.z > 0 && k >= 4 && k <= 6 ? 20.8 : 25) && p.y < FL.find(y => p.y > y) + 2.8) return 'rack';
      if (Math.abs(p.z) > 2.4 && Math.abs(p.z) < 3.1 && signs.some(s => Math.abs(p.x - s.gx) < 0.9) && Math.abs(p.y - (FL[0] + 2.6)) < 0.6) return 'sign';
    }
    for (const o of laneRiders) if (o.r.g.visible && p.distanceTo(o.r.g.position) < 1.0) return 'rider';
    if (gus.visible && p.distanceTo(gus.position) < 0.5) return 'gus';
    for (const r of [dragger, rampRider, parker, gateRider]) if (r.g.visible && p.distanceTo(r.g.position) < 1.0) return 'hero-rider';
    if (gate.visible && Math.abs(p.x - GATE_X) < 0.8 && Math.abs(p.z) < 3 && p.y < FL[0] + 1.4) return 'gate';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`utrecht: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(2)).join(',')}`); }
  }
  console.error(`utrecht: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`utrecht: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

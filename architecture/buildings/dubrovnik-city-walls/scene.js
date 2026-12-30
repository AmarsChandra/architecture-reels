// Walls of Dubrovnik: a ring of stone on a rocky point, thick toward the hills, thin above the sea cliffs,
// a round tower on the high corner, and an outer fort on its own rock that is thin on the city side.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, waterTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot,
  stoneTex, roofTex, facadeTex, boat, arrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- materials ----------------
  const wTex = waterTex(2); wTex.repeat.set(300, 300);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0x9fd4ee, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.86 });
  const stTex = stoneTex(11); const stoneMat = new THREE.MeshStandardMaterial({ map: stTex, color: 0xffffff, roughness: 0.9 });
  const wallMat = new THREE.MeshStandardMaterial({ map: stTex, color: 0xffffff, roughness: 0.9 });
  const rfTex = roofTex(5); const roofMat = new THREE.MeshStandardMaterial({ map: rfTex, roughness: 0.85, flatShading: true });
  const facMats = [facadeTex(3), facadeTex(7, [238, 214, 184]), facadeTex(9, [220, 214, 200])].map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));

  // ---------------- land: signed distance (positive = land) + height ----------------
  const rbox = (x, z, cx, cz, hx, hz, r) => {
    const qx = Math.abs(x - cx) - (hx - r), qz = Math.abs(z - cz) - (hz - r);
    const out = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; return -out;
  };
  const HCX = 0, HCZ = 8, HHX = 124, HHZ = 66;                     // headland the town sits on
  const sdf = (x, z) => Math.max(rbox(x, z, HCX, HCZ, HHX, HHZ, 30), -20 - z, rbox(x, z, -400, -100, 195, 145, 20), rbox(x, z, 420, -100, 205, 160, 20));
  const base = (x, z) => 3.5 + 6 * sm(0, 1, (30 - z) / 90) + Math.min(78, 0.17 * Math.max(0, -z - 60)) * (1 + 0.25 * Math.sin(x * 0.013 + 1.2)) + 0.5 * Math.sin(x * 0.05) * Math.cos(z * 0.07);
  const G = (x, z) => { const d = sdf(x, z); return lerp(-5, base(x, z), sm(0, 9, d)); };

  // ---------------- sea + terrain mesh ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), kit.mat(0x2f6f86)); sea.rotation.x = -Math.PI / 2; sea.position.y = -5.5; scene.add(sea);
  {
    const X0 = -900, X1 = 900, Z0 = -700, Z1 = 450, st = 6, nx = (X1 - X0) / st, nz = (Z1 - Z0) / st;
    const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const p = geo.attributes.position, col = [], c = new THREE.Color(), r = rnd(4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = sdf(x, z), y = G(x, z) + (d > 12 && z < -60 ? (r() - 0.5) * 1.6 : 0);
      p.setY(i, y);
      const town = rbox(x, z, 0, 6, 108, 52, 24) > -4;
      if (d < 10) c.setHex(0xc9bea6).offsetHSL(0, 0, (r() - 0.5) * 0.06);
      else if (town) c.setHex(0xd9ccb0);
      else c.setHex(r() < 0.5 ? 0x88a862 : 0x9aa56e).offsetHSL(0, 0, (r() - 0.5) * 0.05);
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const terr = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); terr.receiveShadow = true; scene.add(terr);
  }

  // ---------------- the ring ----------------
  const RCX = 0, RCZ = 6, RHX = 108, RHZ = 52, RR = 24;
  const ring = [];
  {
    const dense = [];
    const corners = [[RHX - RR, RHZ - RR, 0], [-(RHX - RR), RHZ - RR, Math.PI / 2], [-(RHX - RR), -(RHZ - RR), Math.PI], [RHX - RR, -(RHZ - RR), Math.PI * 1.5]];
    // walk: corners are centred arcs; angles measured from +x toward +z
    for (const [cx, cz, a0] of corners) for (let k = 0; k <= 24; k++) { const a = a0 + (k / 24) * Math.PI / 2; dense.push([RCX + cx + Math.cos(a) * RR, RCZ + cz + Math.sin(a) * RR]); }
    dense.push(dense[0]);
    const len = [0]; for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const L = len.at(-1), N = 112; let j = 0;
    for (let n = 0; n < N; n++) {
      const s = n / N * L; while (len[j + 1] < s) j++;
      const f = (s - len[j]) / (len[j + 1] - len[j]); ring.push([lerp(dense[j][0], dense[j + 1][0], f), lerp(dense[j][1], dense[j + 1][1], f)]);
    }
  }
  const NR = ring.length;
  const segs = ring.map((a, i) => {
    const b = ring[(i + 1) % NR], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const ix = clamp(mx - RCX, -(RHX - RR), RHX - RR) + RCX, iz = clamp(mz - RCZ, -(RHZ - RR), RHZ - RR) + RCZ;
    let nx = mx - ix, nz = mz - iz; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    const land = sm(0.1, -0.6, nz);                                  // 1 = faces the hills (north)
    const g = Math.min(G(a[0], a[1]), G(b[0], b[1]), G(mx, mz));
    const Hw = lerp(11, 15, land);
    return { a, b, mx, mz, nx, nz, land, len: Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.4, ang: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), yb: g - 4, top: G(mx, mz) + Hw };
  });
  const ringD = (x, z) => rbox(x, z, RCX, RCZ, RHX, RHZ, RR);       // + inside ring

  // wall instanced: one box per segment + merlons
  const wallIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallMat, NR); wallIM.castShadow = wallIM.receiveShadow = true; scene.add(wallIM);
  const MPS = 3, merIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallMat, NR * MPS); merIM.castShadow = true; scene.add(merIM);
  const scarpGeo = new THREE.BufferGeometry();                         // wedge: x across (0 at wall face, 1 outward), y up, z along
  scarpGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1, 0, -0.5, 0, 1, -0.5, 0, 0, 0.5, 0, 1, 0.5, 1, 0, 0.5, 0, 1, -0.5, 1, 0, -0.5, 1, 0, 0.5, 0, 1, -0.5, 1, 0, 0.5, 0, 1, 0.5], 3)); scarpGeo.computeVertexNormals();
  const scarpIM = new THREE.InstancedMesh(scarpGeo, new THREE.MeshStandardMaterial({ map: stTex, color: 0xe6dcc6, roughness: 0.95, side: THREE.DoubleSide }), NR); scarpIM.castShadow = true; scene.add(scarpIM);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _c = new THREE.Color();
  const GF = { x: 26, z: 0 };                                          // Gus final perch: south wall, merlon gap
  const wallState = { T: () => 2.6, rise: 1, tint: 0, scarp: 0 };
  const segT = [];
  function setWall(Tf, rise, tint, scarp) {
    segs.forEach((s, i) => {
      const T = Tf(s), off = T / 2 - 1.2; segT[i] = T;
      const h = (s.top - s.yb) * rise;
      _o.position.set(s.mx + s.nx * off, s.yb + h / 2, s.mz + s.nz * off); _o.rotation.set(0, s.ang, 0); _o.scale.set(s.len, Math.max(0.01, h), T); _o.updateMatrix();
      wallIM.setMatrixAt(i, rise < 0.001 ? ZERO : _o.matrix);
      _c.setHex(0xffffff); if (tint > 0) _c.lerp(new THREE.Color(s.land > 0.5 ? 0xffa060 : 0x8fd0ff), tint * 0.75); wallIM.setColorAt(i, _c);
      for (let m = 0; m < MPS; m++) {
        const f = (m + 0.5) / MPS - 0.5, px = s.mx + (s.b[0] - s.a[0]) * f + s.nx * (T - 1.6), pz = s.mz + (s.b[1] - s.a[1]) * f + s.nz * (T - 1.6);
        const gap = Math.hypot(px - GF.x, pz - GF.z) < 7;
        _o.position.set(px, s.yb + h + 0.6, pz); _o.scale.set(s.len / MPS * 0.55, 1.2, 0.8); _o.updateMatrix();
        merIM.setMatrixAt(i * MPS + m, rise < 0.999 || gap ? ZERO : _o.matrix);
      }
      const sc = scarp * s.land;
      if (sc < 0.01 || rise < 0.999) scarpIM.setMatrixAt(i, ZERO);
      else { _o.position.set(s.mx + s.nx * (T - 1.2), s.yb, s.mz + s.nz * (T - 1.2)); _o.rotation.set(0, s.ang - Math.PI / 2 * (1) + Math.PI / 2, 0); _o.scale.set(s.len, 1, 1); _o.updateMatrix();
        // build orientation: local x outward (normal), local z along the wall
        const m4 = new THREE.Matrix4().makeBasis(V3(s.nx, 0, s.nz).multiplyScalar(5.5 * sc), V3(0, (G(s.mx, s.mz) + 6 - s.yb) * sc, 0), V3(-s.nz, 0, s.nx).multiplyScalar(s.len)); m4.setPosition(s.mx + s.nx * (T - 1.2), s.yb, s.mz + s.nz * (T - 1.2)); scarpIM.setMatrixAt(i, m4); }
    });
    wallIM.instanceMatrix.needsUpdate = merIM.instanceMatrix.needsUpdate = scarpIM.instanceMatrix.needsUpdate = true;
    if (wallIM.instanceColor) wallIM.instanceColor.needsUpdate = true;
  }
  setWall(() => 2.6, 1, 0, 0);
  const finalT = s => lerp(1.9, 6.5, s.land);
  {
    // Gus perch: south wall segment nearest x = 26
    const si = segs.reduce((bi, s, i) => (s.nz > 0.95 && Math.abs(s.mx - 26) < Math.abs(segs[bi].mx - 26) ? i : bi), segs.findIndex(s => s.nz > 0.95));
    const s = segs[si]; GF.x = s.mx; GF.z = s.mz + s.nz * (finalT(s) / 2 - 1.2); GF.y = s.top; GF.si = si;
  }

  // square towers along the ring + the named forts
  const towerList = [];
  segs.forEach((s, i) => { if (i % 9 === 4) towerList.push({ x: s.mx + s.nx * 2.5, z: s.mz + s.nz * 2.5, y0: s.yb, h: s.top - s.yb + 5, w: s.land > 0.5 ? 9 : 7, ang: s.ang, land: s.land }); });
  const MIN = { x: RCX - (RHX - RR) - RR * 0.72, z: RCZ - (RHZ - RR) - RR * 0.72 };   // high north-west corner
  const NEARM = t => Math.hypot(t.x - MIN.x, t.z - MIN.z) < 22;
  const towers = towerList.filter(t => !NEARM(t) && !(t.x < -95 && t.z > 15 && t.z < 45) && !(t.x > 90 && t.z > 25));
  const towIM = new THREE.InstancedMesh(uvBox(1, 1, 1, 0.25, 0.25), stoneMat, towers.length); towIM.castShadow = towIM.receiveShadow = true; scene.add(towIM);
  const towCapIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stoneMat, towers.length * 4); towCapIM.castShadow = true; scene.add(towCapIM);
  function setTowers(k) {
    towers.forEach((t, i) => {
      const kk = typeof k === 'function' ? k(t, i) : k;
      _o.position.set(t.x, t.y0 + t.h * kk / 2, t.z); _o.rotation.set(0, t.ang, 0); _o.scale.set(t.w, Math.max(0.01, t.h * kk), t.w); _o.updateMatrix(); towIM.setMatrixAt(i, kk < 0.001 ? ZERO : _o.matrix);
      for (let c = 0; c < 4; c++) {
        const a = t.ang + c * Math.PI / 2 + Math.PI / 4, r = t.w * 0.5;
        _o.position.set(t.x + Math.cos(a) * r * 0.9, t.y0 + t.h * kk + 0.6, t.z - Math.sin(a) * r * 0.9); _o.scale.set(1.6, 1.2, 1.6); _o.updateMatrix();
        towCapIM.setMatrixAt(i * 4 + c, kk < 0.999 ? ZERO : _o.matrix);
      }
    });
    towIM.instanceMatrix.needsUpdate = towCapIM.instanceMatrix.needsUpdate = true;
  }
  setTowers(0);

  // Minčeta: big round tower on the high corner
  const minG = new THREE.Group(); scene.add(minG);
  const MY = G(MIN.x, MIN.z) - 4, MH = 30;
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(10, 12.5, MH, 20), stoneMat); body.position.y = MH / 2; body.castShadow = body.receiveShadow = true; minG.add(body);
    const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(11, 10, 2.2, 20), stoneMat); ring2.position.y = MH + 1; ring2.castShadow = true; minG.add(ring2);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; kit.box(minG, [2.2, 2, 1.4], 0xe8dcc4, [Math.cos(a) * 10.3, MH + 2, Math.sin(a) * 10.3]).rotation.y = -a; }
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5, 9, 14), stoneMat); crown.position.y = MH + 6; crown.castShadow = true; minG.add(crown);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; kit.box(minG, [1.6, 1.6, 1], 0xe8dcc4, [Math.cos(a) * 4.6, MH + 11, Math.sin(a) * 4.6]).rotation.y = -a; }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.3; const gp = kit.box(minG, [1.2, 1.6, 0.6], 0x3a3430, [Math.cos(a) * 11.8, 8 + (k % 2) * 7, Math.sin(a) * 11.8]); gp.rotation.y = -a + Math.PI / 2; }
  }
  minG.position.set(MIN.x, MY, MIN.z);
  const lookouts = [0, 1, 2].map(k => { const p = kit.person(minG, [Math.cos(k * 2.1) * 3.2, MH + 1.6, Math.sin(k * 2.1) * 3.2 + 0], 0.95); return p; });
  lookouts.forEach((p, k) => { p.position.set(Math.cos(k * 2.1 + 0.5) * 8.5, MH + 2, Math.sin(k * 2.1 + 0.5) * 8.5); });

  // Bokar (west, facing the outer fort) + St John fort (harbour corner)
  const BOK = { x: -RHX + 1, z: 26 }; const BY = G(BOK.x, BOK.z) - 4;
  const bokG = new THREE.Group(); scene.add(bokG); bokG.position.set(BOK.x, BY, BOK.z);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(8, 9.5, 22, 16, 1, false, Math.PI, Math.PI), stoneMat); b.position.y = 11; b.castShadow = true; bokG.add(b);
    const f = kit.box(bokG, [1.2, 22, 18], 0xe0d4bc, [0, 0, 0]); f.position.x = 0;
    for (let k = 0; k < 7; k++) { const a = Math.PI + k / 6 * Math.PI; kit.box(bokG, [1.6, 1.4, 1], 0xe8dcc4, [Math.sin(a) * 8.4, 22.6, Math.cos(a) * 8.4]); } }
  bokG.rotation.y = -Math.PI / 2;
  const SJ = { x: 112, z: 44 }; const SJY = -3;
  const sjG = new THREE.Group(); scene.add(sjG); sjG.position.set(SJ.x, SJY, SJ.z);
  meshBox(sjG, uvBox(24, 18, 22, 4, 4), stoneMat, [0, 9, 0]);
  meshBox(sjG, uvBox(12, 8, 12, 4, 4), stoneMat, [4, 22, -2]);
  for (let k = 0; k < 6; k++) kit.box(sjG, [2, 1.4, 1.2], 0xe8dcc4, [-11 + k * 4.4, 18, 11]);
  const lanterns = [];
  for (const [x, y, z] of [[12.4, 14, 6], [12.4, 14, -6], [6, 26.5, 4.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.8), kit.mat(0xffc870, { emissive: 0xffa040, emissiveIntensity: 0, unique: true })); l.position.set(x, y, z); sjG.add(l); lanterns.push(l); }

  // ---------------- the town ----------------
  const houses = [], roofs = [], houseBoxes = [];
  const STRZ = 8;
  {
    const r = rnd(21);
    for (let x = -98; x <= 98; x += 7.2) for (let z = -44; z <= 52; z += 7.2) {
      const hx = x + (r() - 0.5) * 1.2, hz = z + (r() - 0.5) * 1.2;
      if (Math.abs(hz - STRZ) < 5) continue;
      if (ringD(hx, hz) < 9) continue;
      if (r() < 0.06) continue;
      const w = 5.4 + r() * 1.4, d = 5.4 + r() * 1.4, h = 6 + r() * 7 + (hz < -10 ? 2 : 0), g = G(hx, hz) - 1;
      houses.push({ p: [hx, g + h / 2, hz], s: [w, h, d], m: Math.floor(r() * 3) });
      roofs.push({ p: [hx, g + h + 1.1, hz], s: [w * 1.04, 2.2, d * 1.04], ry: Math.PI / 4 });
      houseBoxes.push([hx - w / 2, hz - d / 2, hx + w / 2, hz + d / 2, g + h + 2.3]);
    }
  }
  const townG = new THREE.Group(); scene.add(townG);
  for (let m = 0; m < 3; m++) instBoxes(townG, facMats[m], houses.filter(h => h.m === m), true);
  const roofGeo = new THREE.ConeGeometry(0.7071, 1, 4); roofGeo.rotateY(Math.PI / 4);
  instBoxes(townG, roofMat, roofs.map(r => ({ ...r, ry: 0 })), true, roofGeo);
  // bell tower and a domed hall as landmarks
  const BT = { x: 88, z: 4 }; meshBox(townG, uvBox(6, 30, 6, 3, 3), stoneMat, [BT.x, G(BT.x, BT.z) + 14, BT.z]);
  { const c = new THREE.Mesh(new THREE.ConeGeometry(3.6, 5, 4), roofMat); c.rotation.y = Math.PI / 4; c.position.set(BT.x, G(BT.x, BT.z) + 31.5, BT.z); c.castShadow = true; townG.add(c); }
  houseBoxes.push([BT.x - 3, BT.z - 3, BT.x + 3, BT.z + 3, G(BT.x, BT.z) + 35]);
  const DM = { x: 30, z: 26 }; meshBox(townG, uvBox(16, 12, 20, 3, 3), stoneMat, [DM.x, G(DM.x, DM.z) + 5, DM.z]);
  { const d = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x9aa7a8)); d.position.set(DM.x, G(DM.x, DM.z) + 11, DM.z); d.castShadow = true; townG.add(d); }
  houseBoxes.push([DM.x - 8, DM.z - 10, DM.x + 8, DM.z + 10, G(DM.x, DM.z) + 18]);
  // walkers on the main street
  const walkers = [];
  for (let n = 0; n < 36; n++) walkers.push({ g: kit.person(scene, [0, 0, 0]), x0: -95 + (n * 53) % 190, z: STRZ + ((n % 5) - 2) * 0.9, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.3), ph: n });
  // people on the wall walk (later)
  const wallWalk = [];
  for (let n = 0; n < 24; n++) wallWalk.push({ g: kit.person(scene, [0, 0, 0], 0.95), s0: (n * 0.137) % 1, v: (n % 2 ? 1 : -1) * 0.0022 });

  // ---------------- coast rocks, foam, hills ----------------
  const rockPts = [];
  {
    const r = rnd(9);
    for (let n = 0; n < 900 && rockPts.length < 260; n++) {
      const x = -230 + r() * 460, z = -30 + r() * 140, d = sdf(x, z);
      if (d > 3 || d < -7) continue;
      if (x > 118 && x < 160 && z > 30 && z < 80) continue;
      rockPts.push({ p: [x, -1.5 + r() * 1.5, z], s: [2 + r() * 4, 1.5 + r() * 3.5, 2 + r() * 4], ry: r() * 6, rx: r() * 0.5, c: r() < 0.5 ? 0xb9ae98 : 0xa39a88 });
    }
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), rockPts, true, new THREE.DodecahedronGeometry(0.8, 0));
  const foam = [];
  { const r = rnd(13); for (const rp of rockPts) if (r() < 0.45) foam.push({ x: rp.p[0] + (r() - 0.5) * 3, z: rp.p[2] + 1 + r() * 2, ph: r() * 6, s: 2 + r() * 3 }); }
  const foamIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }), foam.length); scene.add(foamIM);
  const greenPts = [];
  {
    const r = rnd(31);
    for (let n = 0; n < 3000 && greenPts.length < 700; n++) {
      const x = -500 + r() * 1000, z = -420 + r() * 380; const d = sdf(x, z);
      if (d < 12 || ringD(x, z) > -22) continue;
      if (Math.abs(x - roadX(z)) < 7 && z > -330) continue;
      const cyp = r() < 0.35, y = G(x, z);
      greenPts.push(cyp ? { p: [x, y + 4, z], s: [1.4, 9, 1.4], c: 0x3f6a3a } : { p: [x, y + 1, z], s: [2.6 + r() * 2, 2 + r() * 1.5, 2.6 + r() * 2], c: r() < 0.5 ? 0x5f8f45 : 0x6f9a50, ry: r() * 3 });
    }
  }
  { const r = rnd(41); for (let z = -330; z < -70; z += 3.2) for (const sd of [-1, 1]) { if (r() < 0.25) continue; const x = roadX(z) + sd * (5 + r() * 4), y = G(x, z); const cyp = r() < 0.4; greenPts.push(cyp ? { p: [x, y + 3.5, z], s: [1.3, 8, 1.3], c: 0x3f6a3a } : { p: [x, y + 0.8, z], s: [2 + r() * 1.6, 1.6 + r(), 2 + r() * 1.6], c: r() < 0.5 ? 0x5f8f45 : 0x7a9a50, ry: r() * 3 }); } }
  function roadX(z) { return -66 + (-z - 60) * 0.55 + 18 * Math.sin((-z - 60) / 60); }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), greenPts, true, new THREE.IcosahedronGeometry(0.6, 0));
  // road down the hill to the gate
  {
    const pos = [], col = [];
    let prev = null;
    for (let z = -330; z <= -58; z += 4) {
      const x = roadX(z), y = G(x, z) + 0.35, pt = [x, y, z];
      if (prev) { const [a, b] = [prev, pt]; pos.push(a[0] - 3, a[1], a[2], b[0] - 3, b[1], b[2], b[0] + 3, b[1], b[2], a[0] - 3, a[1], a[2], b[0] + 3, b[1], b[2], a[0] + 3, a[1], a[2]); }
      prev = pt;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xcdb991, roughness: 1, side: THREE.DoubleSide })); road.receiveShadow = true; scene.add(road);
  }
  // carts with cannons rolling down the road (S2)
  const carts = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.6, 0.6, 3.6], 0x7a5a3a, [0, 0.8, 0]);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 4.4, 10), kit.mat(0x3a3f47)); bar.rotation.x = Math.PI / 2 - 0.15; bar.position.set(0, 1.8, 0.4); bar.castShadow = true; g.add(bar);
    for (const [dx, dz] of [[1.45, 1.1], [-1.45, 1.1], [1.45, -1.1], [-1.45, -1.1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 10), kit.mat(0x5a3f28)); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.75, dz); g.add(w); }
    const crew = [kit.person(g, [1.8, 0, -2.4]), kit.person(g, [-1.8, 0, -2.4])];
    carts.push({ g, z0: -160 + n * 16 });
  }
  const cartAt = (c, t) => { const z = Math.min(-66, c.z0 + (t - T0(2)) * 5.5); const x = roadX(z); return [x, G(x, z) + 0.2, z]; };

  // ---------------- moat + Pile gate drawbridge (S10) ----------------
  const moatG = new THREE.Group(); scene.add(moatG);
  const moatSegs = segs.map((s, i) => ({ s, i })).filter(({ s }) => s.land > 0.6 && s.mx > -100);
  const moatW = moatSegs.map(({ s, i }) => {
    const off = finalT(s) + 6.5, x = s.mx + s.nx * off, z = s.mz + s.nz * off, y = G(x, z) + 0.35;
    const w = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1), waterMat); w.position.set(x, y, z); w.rotation.y = s.ang; w.userData = { len: s.len * 1.02, x: s.mx }; moatG.add(w);
    for (const sd of [-1, 1]) { const k = kit.box(moatG, [s.len * 1.02, 1.1, 0.9], 0xcfc3a8, [0, 0, 0]); k.position.set(x + s.nx * sd * 4, y - 0.1, z + s.nz * sd * 4); k.rotation.y = s.ang; }
    return w;
  });
  const PG = segs.reduce((b, s) => (s.nz < -0.95 && Math.abs(s.mx + 62) < Math.abs(b.mx + 62) ? s : b), segs.find(s => s.nz < -0.95));
  const PGT = finalT(PG);
  const gateY = G(PG.mx, PG.mz - PGT);
  kit.box(scene, [6, 8, 1], 0x3a2f28, [PG.mx, gateY - 0.2, PG.mz - PGT + 1.1]);            // gate opening
  const bridge = kit.box(scene, [6, 1.2, 5], 0xcdbf9f, [PG.mx, gateY - 0.6, PG.mz - PGT - 1.3]);
  const dbPiv = new THREE.Group(); scene.add(dbPiv); dbPiv.position.set(PG.mx, gateY + 0.6, PG.mz - PGT - 3.8);
  const plank = kit.box(dbPiv, [5.6, 0.6, 9.4], 0x7a5a3a, [0, -0.3, -4.7]);
  for (let k = -2; k <= 2; k++) kit.box(dbPiv, [0.15, 0.62, 9.4], 0x4e3a26, [k * 1.1, -0.29, -4.7]);
  const dbChains = [-1, 1].map(sd => kit.rod(scene, [PG.mx + sd * 2.6, gateY + 7, PG.mz - PGT + 0.6], [PG.mx + sd * 2.6, gateY + 0.6, PG.mz - PGT - 13], 0.12, 0x444444));
  const gateFolk = [0, 1, 2, 3].map(n => kit.person(scene, [PG.mx + (n - 1.5) * 1.4, 0, PG.mz - PGT - 20]));

  // ---------------- harbour, breakwater, chain (S11-S12) ----------------
  const BWA = V3(146, 0, 66), BWB = V3(198, 0, 36);
  const bwDir = BWB.clone().sub(BWA).normalize(), bwLen = BWA.distanceTo(BWB), bwAng = Math.atan2(-bwDir.z, bwDir.x);
  { const b = meshBox(scene, uvBox(bwLen + 6, 9, 9, 4, 4), stoneMat, [(BWA.x + BWB.x) / 2, 2.4 - 4.5, (BWA.z + BWB.z) / 2]); b.rotation.y = bwAng; }
  const DECK = 2.4;
  const CHA = V3(SJ.x + 12.5, 0, SJ.z + 6), CHB = BWA.clone().add(bwDir.clone().multiplyScalar(-2));
  const NL = 30, linkGeo = new THREE.TorusGeometry(0.45, 0.14, 6, 10), linkMat = kit.mat(0x4a4a4e, { metalness: 0.5, roughness: 0.5 });
  const chainIM = new THREE.InstancedMesh(linkGeo, linkMat, NL); chainIM.castShadow = true; scene.add(chainIM);
  function setChain(k) {
    for (let i = 0; i < NL; i++) {
      const f = i / (NL - 1), p = CHA.clone().lerp(CHB, f);
      p.y = lerp(-2.5, 3.2 - 2.6 * Math.sin(Math.PI * f), k);
      _o.position.copy(p); _o.rotation.set(0, Math.atan2(-(CHB.z - CHA.z), CHB.x - CHA.x) + (i % 2) * Math.PI / 2, 0); _o.rotation.x = (i % 2) * Math.PI / 2; _o.scale.setScalar(1); _o.updateMatrix();
      chainIM.setMatrixAt(i, _o.matrix);
    }
    chainIM.instanceMatrix.needsUpdate = true;
  }
  setChain(0);
  // gag: skipping on the breakwater
  const GM = BWA.clone().lerp(BWB, 0.5); GM.y = DECK;
  const gperp = V3(-bwDir.z, 0, bwDir.x);                              // across the breakwater (toward +z side = open sea)
  const HA = GM.clone().add(bwDir.clone().multiplyScalar(-3.3)), HB = GM.clone().add(bwDir.clone().multiplyScalar(3.3));
  const guards = [HA, HB].map((h, k) => { const p = kit.person(scene, [h.x, DECK, h.z]); return p; });
    const NG = 40, ropeIM = new THREE.InstancedMesh(linkGeo, linkMat, NG); ropeIM.castShadow = true; scene.add(ropeIM); ropeIM.visible = false;

  // ---------------- Lovrijenac: outer fort on its own rock (S13-S16) ----------------
  const LV = { x: -172, z: 30 }, LTOP = 30;
  const lovG = new THREE.Group(); scene.add(lovG); lovG.position.set(LV.x, 0, LV.z);
  {
    const geo = new THREE.CylinderGeometry(15, 24, LTOP + 6, 11, 3); const p = geo.attributes.position, r = rnd(17);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < (LTOP + 6) / 2 - 0.1) { const a = Math.round(((Math.atan2(p.getZ(i), p.getX(i)) + 7) % (Math.PI * 2)) * 100) % 628, j = 0.92 + 0.22 * (0.5 + 0.5 * Math.sin(a * 12.9898 + y * 78.233)); p.setX(i, p.getX(i) * j); p.setZ(i, p.getZ(i) * j); } }
    geo.computeVertexNormals(); const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xb3a892, roughness: 1, flatShading: true })); rock.position.y = (LTOP + 6) / 2 - 6; rock.castShadow = rock.receiveShadow = true; lovG.add(rock);
  }
  // fort: open courtyard ring; west/north/south face the sea (thick), east faces the city (thin)
  const FW = 26, FH = 11, THK = 7.5, THN = 0.6;
  const fort = new THREE.Group(); lovG.add(fort); fort.position.y = LTOP;
  meshBox(fort, uvBox(FW, 0.6, FW, 4, 4), new THREE.MeshStandardMaterial({ color: 0xd8ccb2, roughness: 1 }), [0, 0, 0]);
  const fWalls = {
    W: meshBox(fort, uvBox(THK, FH, FW, 3, 3), stoneMat, [-FW / 2 + THK / 2, FH / 2, 0]),
    N: meshBox(fort, uvBox(FW - THK, FH, THK, 3, 3), stoneMat, [THK / 2, FH / 2, -FW / 2 + THK / 2]),
    S: meshBox(fort, uvBox(FW - THK, FH, THK, 3, 3), stoneMat, [THK / 2, FH / 2, FW / 2 - THK / 2]),
    E: meshBox(fort, uvBox(THN, FH - 1.5, FW - 2 * THK, 2, 2), new THREE.MeshStandardMaterial({ map: stTex, color: 0xf3e7cf }), [FW / 2 - THN / 2, (FH - 1.5) / 2, 0]),
  };
  for (let k = 0; k < 6; k++) kit.box(fort, [1.8, 1.4, 1.2], 0xe8dcc4, [-FW / 2 + 0.6, FH, -FW / 2 + 2 + k * 4.4]).rotation.y = Math.PI / 2;
  const fortHi = new THREE.MeshStandardMaterial({ map: stTex, color: 0xffe08a, roughness: 0.9 });
  // gauges
  const gaugeMat = new THREE.MeshBasicMaterial({ color: 0xffd34a, depthTest: false, transparent: true }), gaugeMat2 = new THREE.MeshBasicMaterial({ color: 0xff7a5c, depthTest: false, transparent: true });
  const gThick = new THREE.Mesh(new THREE.BoxGeometry(THK, 1.2, 2.4), gaugeMat); gThick.position.set(-FW / 2 + THK / 2, FH + 1.6, 3); gThick.renderOrder = 6; fort.add(gThick);
  const gThin = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 2.4), gaugeMat2); gThin.position.set(FW / 2 - THN / 2, FH - 1.5 + 1.0, 0); gThin.renderOrder = 6; fort.add(gThin);
  // arrows (S16)
  const arSea = arrow(scene, 26, 0x6fd0ff, 2.2), arCity = arrow(scene, 0.1, 0xffd34a, 2.2);
  arSea.visible = arCity.visible = false;
  const dashes = [];
  for (let k = 0; k < 9; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xffd34a, depthTest: false, transparent: true })); d.renderOrder = 6; scene.add(d); d.visible = false; dashes.push(d); }

  // ---------------- section diorama (S5-S6), out at sea ----------------
  const SX = 0, SZ = 520, sect = new THREE.Group(); scene.add(sect); sect.position.set(SX, 0, SZ); sect.visible = false;
  const earthTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(3); g.fillStyle = '#9b7a55'; g.fillRect(0, 0, w, h); for (let n = 0; n < 1600; n++) { g.fillStyle = r() > 0.5 ? `rgba(70,50,30,${0.2 + r() * 0.2})` : `rgba(190,160,120,${0.2 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 4); } });
  const earthMat = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 1 });
  // land block (left): hill slope + wall; x = across the wall (outside = -x)
  meshBox(sect, new THREE.BoxGeometry(60, 26, 16), earthMat, [-34, -6, 0]);
  kit.box(sect, [60, 0.6, 16], 0x88a862, [-34, 7, 0]);
  const LWX = -22, secWall = meshBox(sect, uvBox(1, 18, 14, 2.4, 2.4), stoneMat, [LWX, 7 + 9, 0]);
  const secScarp = new THREE.Mesh(scarpGeo, new THREE.MeshStandardMaterial({ map: stTex, color: 0xe6dcc6, side: THREE.DoubleSide })); secScarp.castShadow = true; sect.add(secScarp);
  const secGauge = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.6), gaugeMat); secGauge.renderOrder = 6; sect.add(secGauge);
  for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.6, 0.6), gaugeMat); c.renderOrder = 6; c.userData.sd = sd; sect.add(c); secGauge.userData[sd] = c; }
  const secCart = carts[0].g.clone(); sect.add(secCart);
  const secTown = []; for (let k = 0; k < 3; k++) secTown.push(meshBox(sect, uvBox(5, 7 + k * 2, 6, 3, 3), facMats[k], [LWX + 9 + k * 6.5, 7.3 + (7 + k * 2) / 2, -2]));
  // sea block (right): cliff + slim wall + water
  const CX = 44;
  meshBox(sect, new THREE.BoxGeometry(40, 30, 16), new THREE.MeshStandardMaterial({ color: 0xc2b79f, roughness: 1, flatShading: true }), [CX, -7, 0]);
  const seaWall = meshBox(sect, uvBox(2.2, 13, 14, 2.4, 2.4), stoneMat, [CX + 17, 8 + 6.5, 0]);
  const secSeaGauge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 0.6), gaugeMat); secSeaGauge.position.set(CX + 17, 8 + 13 + 1.2, 7.6); secSeaGauge.renderOrder = 6; sect.add(secSeaGauge);
  for (let k = 0; k < 3; k++) meshBox(sect, uvBox(5, 7 + k * 2, 6, 3, 3), facMats[(k + 1) % 3], [CX + 8 - k * 6.5, 8 + (7 + k * 2) / 2, -2]);
  const secWaves = []; for (let k = 0; k < 6; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); sect.add(w); secWaves.push(w); }
  const secSea = new THREE.Mesh(new THREE.BoxGeometry(40, 9, 16), new THREE.MeshStandardMaterial({ map: waterTex(5), color: 0x9fd4ee, transparent: true, opacity: 0.85 })); secSea.position.set(CX + 40, -4, 0); sect.add(secSea);

  // ---------------- boats ----------------
  const boats = [];
  [[0, 150, 14, true, 6], [1, 200, 10, false, -5], [2, 120, 12, true, -4], [3, 260, 16, false, 7]].forEach(([n, z, len, sail, v]) => {
    const b = boat(kit, scene, len, [0xffffff, 0x2f6fb0, 0xf2c14e, 0xe86a5c][n], 0xf4f1ea, [0x2f6fb0, 0xffffff, 0x3a3f47, 0xffffff][n], sail); boats.push({ b, z, v, x0: n * 230 });
  });
  const harbourBoats = [[140, 20], [160, 6], [178, 14], [132, 4]].map(([x, z], n) => { const b = boat(kit, scene, 9, [0xffffff, 0xe86a5c, 0x6cc3a0, 0xf2c14e][n], 0xf4f1ea, 0x2f6fb0, n % 2 === 0); b.position.set(x, 0, z); b.rotation.y = 0.4 * n; return b; });
  const nightBoat = boat(kit, scene, 12, 0x3a3f47, 0xe9e2d4, 0xe86a5c, true); nightBoat.visible = false;
  const hookBoats = [boat(kit, scene, 9, 0xffffff, 0xf4f1ea, 0xe86a5c, true), boat(kit, scene, 11, 0x2f6fb0, 0xf4f1ea, 0xffffff, false)];

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));

  // ---------------- HUD ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.66, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a';
  const wn = {
    rocky: wAt(/^rocky/i, 0, T0(0) + 1.8), hills0: wAt(/^hill/i, 0, T0(0) + 3.8),
    ring: wAt(/^ring/i, 1, T0(1) + 1.5),
    cannon: wAt(/^cannon/i, 2, T0(2) + 2.2), land2: wAt(/^land/i, 2, T1(2) - 0.8),
    cliffs: wAt(/^cliff/i, 3, T0(3) + 1.4),
    twist: wAt(/^twist/i, 4, T0(4) + 0.6), each: wAt(/^each/i, 4, T0(4) + 1.8),
    n46: wAt(/^(4|four)/i, 5, T0(5) + 1.8), slope: wAt(/^slop/i, 5, T1(5) - 1.0),
    n15: wAt(/^(1|one)/i, 6, T0(6) + 1.8),
    weak: wAt(/^weak/i, 7, T1(7) - 0.6),
    minceta: wAt(/^min/i, 8, T0(8) + 0.8), n6: wAt(/^(6|six)/i, 8, T1(8) - 1.2),
    whole: wAt(/^whole/i, 9, T0(9) + 1.5),
    moat: wAt(/^moat/i, 10, T0(10) + 0.5), draw: wAt(/^drawbridge/i, 10, T0(10) + 2.0),
    chain: wAt(/^chain/i, 11, T0(11) + 1.0),
    fort: wAt(/^fortress/i, 13, T0(13) + 1.3), n37: wAt(/^(37|thirty)/i, 13, T1(13) - 1.6),
    n12: wAt(/^(12|twelve)/i, 14, T1(14) - 1.2), n60: wAt(/^(60|sixty)/i, 15, T1(15) - 1.0),
    never: wAt(/^never/i, 16, T0(16) + 1.0),
    km: wAt(/^(2|two)/i, 17, T0(17) + 2.8), n25: wAt(/^(25|twenty)/i, 17, T1(17) - 1.4),
  };
  const GG = T0(12), GD = D(12), SIT = GG + GD * 0.62;
  H(lbl('ROCKY POINT', '#ffe9c2'), wn.rocky - 0.1, wn.hills0 - 0.1, 0, YA, 0.11);
  H(lbl('SEA + HILLS', BLU), wn.hills0 - 0.1, T0(1), 0, YA, 0.11);
  H(lbl('ONE EVEN RING'), wn.ring - 0.2, T0(2), 0, YA, 0.11);
  H(lbl('HEAVY CANNONS', ORG), wn.cannon - 0.2, wn.land2 - 0.2, 0, YA, 0.1);
  H(lbl('LAND SIDE', ORG), wn.land2 - 0.2, T0(3), 0, YA, 0.12);
  H(lbl('CLIFFS + WAVES', BLU), wn.cliffs - 0.2, T0(4), 0, YA, 0.11);
  H(lbl('LAND: THICK', ORG), wn.each - 0.6, T0(5), 0, YA, 0.1);
  H(lbl('SEA: THIN', BLU), wn.each - 0.2, T0(5), 0, YB, 0.1);
  H(lbl('4–6 M THICK', YEL), wn.n46 - 0.1, T0(6), 0, YA, 0.12);
  H(lbl('SLOPING FOOT', '#ffe9c2'), wn.slope - 0.1, T0(6), 0, YB, 0.09);
  H(lbl('1.5–3 M', BLU), wn.n15 - 0.1, T0(7), 0, YA, 0.13);
  H(lbl('WEAK SPOT', ORG), wn.weak - 0.2, T0(8), 0, YA, 0.12);
  H(lbl('MINČETA', YEL), wn.minceta - 0.1, T0(9), 0, YA, 0.12);
  H(lbl('6 M WALLS'), wn.n6 - 0.1, T0(9), 0, YB, 0.1);
  H(lbl('SEES EVERYTHING', GRN), wn.whole - 0.3, T0(10), 0, YA, 0.1);
  H(lbl('MOAT', BLU), wn.moat - 0.1, T0(11), 0, YA, 0.13);
  H(lbl('DRAWBRIDGE', '#ffe9c2'), wn.draw - 0.1, T0(11), 0, YB, 0.1);
  H(lbl('HARBOUR CHAIN', YEL), wn.chain - 0.1, T0(12), 0, YA, 0.11);
  H(kit.bubble(scene, 'Again!', [0, 0, 0], 1), SIT + 0.5, T0(13), 0.2, 0.5, 0.1);
  H(lbl('OUTER FORT', '#ffe9c2'), wn.fort - 0.1, T0(14), 0, YA, 0.11);
  H(lbl('37 M ROCK', YEL), wn.n37 - 0.1, T0(14), 0, YB, 0.11);
  H(lbl('SEA SIDE: 12 M', YEL), wn.n12 - 0.1, T0(15), 0, YA, 0.11);
  H(lbl('CITY SIDE: 60 CM', ORG), wn.n60 - 0.1, T0(16), 0, YA, 0.1);
  H(lbl('CITY CAN REACH IT', YEL), wn.never - 0.2, T0(17), 0, YA, 0.1);
  H(lbl('1,940 M RING', GRN), wn.km - 0.2, T0(18), 0, YA, 0.11);
  H(lbl('UP TO 25 M TALL', YEL), wn.n25 - 0.1, T0(18), 0, YB, 0.1);
  H(lbl('DUBROVNIK CITY WALLS'), T0(18) + 0.3, END + 1, 0, 1.3, 0.1);
  H(lbl('Croatia', '#ffe9c2'), T0(18) + 0.8, T0(19), 0, 0.84, 0.085);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.5, -0.47, 0.12);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, 200, z + 140); sun.target.updateMatrixWorld(); };
  const ringOrder = segs.map((s, i) => ((Math.atan2(s.mz - RCZ, s.mx - RCX) + Math.PI * 1.5) % (Math.PI * 2)) / (Math.PI * 2));
  let lastKey = '';
  on(t => {
    // light
    const gold = prog(t, T0(17) - 0.3, 1.4), night = t >= T0(11) && t < T0(13) ? 1 : 0;
    setGolden(Math.max(gold, night * 0.85));
    hemi.intensity = night ? 1.05 : 1.5 - 0.5 * gold;
    lanterns.forEach(l => (l.material.emissiveIntensity = night ? 2.2 : 0));
    if (gold === 0 && !night) {
      if (t >= T0(5) && t < T0(7)) focusSun(SX, SZ);
      else if (t >= T0(13) && t < T0(17)) focusSun(LV.x, LV.z);
      else if (t >= T0(2) && t < T0(3)) focusSun(-40, -120);
      else focusSun(0, 0);
    } else if (night) focusSun(GM.x, GM.z);
    else focusSun(0, 0);
    const far = t < T0(2) || (t >= T0(17) && t < T0(19)) || (t >= T0(1) && t < T0(2));
    scene.fog.near = far ? 420 : 300; scene.fog.far = far ? 1500 : 1100;
    wTex.offset.set(t * 0.012, t * 0.02);

    // wall state
    let key, Tf = () => 2.6, rise = 1, tint = 0, scarp = 0;
    if (t < T0(1)) { key = 'none'; rise = 0; }
    else if (t < T0(4)) { const k = prog(t, T0(1) + 0.15, 2.2, ease.out); key = k < 1 ? 'r' + t : 'even'; rise = k; }
    else if (t < T0(5)) { const k = prog(t, T0(4) + 0.4, 1.8, ease.inOut); key = 's' + t; Tf = s => lerp(2.6, finalT(s), k); tint = Math.min(1, prog(t, T0(4) + 0.1, 0.4)); }
    else if (t < T0(7)) { key = 'tinted'; Tf = finalT; tint = 1; scarp = 0; }
    else { key = 'final'; Tf = finalT; scarp = 1; }
    if (t >= T0(4) && t < T0(5)) key = 's' + t;
    if (key !== lastKey) { lastKey = key; setWall(Tf, rise, tint, scarp); }
    // towers: rise with the thickening (S4), stay after
    if (t < T0(4)) setTowers(0); else if (t < T0(5)) setTowers((tw, i) => prog(t, T0(4) + 0.8 + (i % 6) * 0.1, 0.8, ease.back)); else if (towIM.userData.done !== true) { setTowers(1); towIM.userData.done = true; }
    // Minčeta rises in S8
    const mk = t < T0(8) ? 0 : prog(t, T0(8) + 0.4, 1.4, ease.out);
    minG.visible = mk > 0.001; minG.scale.set(1, Math.max(0.01, mk), 1);
    lookouts.forEach((p, k) => { p.visible = t >= T0(9) - 0.3; p.rotation.y = Math.sin(t * 1.5 + k) * 1.2; });
    // Bokar and St John: appear with the towers
    bokG.visible = sjG.visible = t >= T0(4) + 1.0;
    bokG.scale.y = Math.max(0.01, t >= T0(4) ? prog(t, T0(4) + 1.0, 0.8, ease.back) : 0); sjG.scale.y = bokG.scale.y;
    // moat + drawbridge
    const moatK = t < T0(10) ? 0 : 1;
    moatG.visible = t >= T0(10);
    moatW.forEach(w => { const k = t >= T0(11) ? 1 : prog(t, T0(10) + 0.2 + (w.userData.x + 100) / 200 * 1.4, 0.5, ease.out); w.scale.set(w.userData.len * Math.max(0.01, k), 1, 6.8); w.visible = k > 0.01; });
    const db = t < T0(10) ? 0 : prog(t, wn.draw - 0.2, 1.6, ease.inOut);
    dbPiv.rotation.x = -db * 1.25 * (t < T0(11) ? 1 : 0);
    gateFolk.forEach((p, n) => { const z = PG.mz - PGT - 20 + (t >= T0(10) ? Math.min(prog(t, T0(10), 1.6) * 6, 6) : 0); p.position.set(PG.mx + (n - 1.5) * 1.4, G(PG.mx, z), z + Math.sin(t * 2 + n) * 0.2); p.visible = t >= T0(10) && t < T0(11); });
    bridge.visible = plank.visible = t >= T0(10);
    dbChains.forEach(c => (c.visible = false));
    // harbour chain
    const ck = t < T0(11) ? 0 : prog(t, T0(11) + 0.4, 1.6, ease.out);
    chainIM.visible = t >= T0(11);
    if (t >= T0(11) && t < T0(11) + 2.2) setChain(ck);
    nightBoat.visible = t >= T0(11) && t < T0(12);
    if (nightBoat.visible) { const k = prog(t, T0(11), D(11), ease.linear); const a = lerp(-Math.PI / 2 - 0.2, Math.PI / 2 + 0.3, sm(0.45, 0.95, k)); nightBoat.position.set(lerp(138, 150, k), 0, lerp(118, 98, sm(0, 0.5, k)) + 6 * sm(0.5, 1, k)); nightBoat.rotation.y = a; }
    // walkers
    walkers.forEach(w => { const x = -95 + (((w.x0 + w.v * t * 3) % 190) + 190) % 190; w.g.position.set(x, G(x, w.z) - 0.05 + Math.abs(Math.sin(t * 7 + w.ph)) * 0.08, w.z); w.g.visible = t >= T0(0); });
    wallWalk.forEach(w => { const f = (((w.s0 + w.v * t) % 1) + 1) % 1, i = Math.floor(f * NR), s = segs[i]; const T = segT[i] ?? 2.6; w.g.position.set(s.mx + s.nx * (T / 2 - 1.6), s.top, s.mz + s.nz * (T / 2 - 1.6)); w.g.visible = t >= T0(9) && Math.hypot(s.mx - GF.x, s.mz - GF.z) > 10; });
    // boats
    boats.forEach(o => { o.b.position.set(-500 + (((o.x0 + o.v * t * 3) % 1000) + 1000) % 1000, 0, o.z); o.b.rotation.y = o.v > 0 ? 0 : Math.PI; });
    hookBoats[0].position.set(-40 + t * 4, 0, 104); hookBoats[0].rotation.y = 0;
    hookBoats[1].position.set(10 - t * 14, 0, 97); hookBoats[1].rotation.y = Math.PI;
    hookBoats.forEach(b => (b.visible = t < T0(4)));
    harbourBoats.forEach((b, n) => { b.position.y = 0.15 * Math.sin(t * 1.5 + n); b.rotation.z = 0.04 * Math.sin(t * 1.2 + n); });
    // foam
    foam.forEach((f, i) => { const k = ((t * 0.7 + f.ph) % 2) / 2; _o.position.set(f.x, 0.1, f.z); _o.rotation.set(0, 0, 0); _o.scale.set(f.s * (0.4 + k), 1, f.s * (0.3 + 0.7 * k)); _o.updateMatrix(); foamIM.setMatrixAt(i, _o.matrix); });
    foamIM.instanceMatrix.needsUpdate = true; foamIM.material.opacity = 0.7;
    // carts
    carts.forEach(c => { const p = cartAt(c, t); c.g.position.set(...p); const p2 = cartAt({ z0: c.z0 + 2 }, t); c.g.rotation.y = Math.atan2(p2[0] - p[0], p2[2] - p[2]); c.g.visible = t >= T0(2) && t < T0(4); });
    // section diorama
    sect.visible = t >= T0(5) && t < T0(7);
    if (sect.visible) {
      const k = prog(t, T0(5) + 0.3, 1.6, ease.out), T = lerp(2.6, 6.5, k), sc = prog(t, wn.slope - 0.3, 1.0, ease.out);
      secWall.scale.x = T; secWall.position.x = LWX - T / 2;
      const m4 = new THREE.Matrix4().makeBasis(V3(-6 * sc + -0.001, 0, 0), V3(0, 7 * sc + 0.001, 0), V3(0, 0, 14)); m4.setPosition(LWX - T, 7.3, 0); secScarp.matrix.copy(m4); secScarp.matrixAutoUpdate = false; secScarp.visible = sc > 0.01;
      secGauge.scale.x = T; secGauge.position.set(LWX - T / 2, 7 + 18 + 1.4, 7.6);
      for (const sd of [-1, 1]) { const c = secGauge.userData[sd]; c.position.set(LWX - T / 2 + sd * T / 2, 7 + 18 + 1.4, 7.6); }
      secCart.position.set(LWX - 18 + Math.sin(t * 2) * 0.3, 7.3, 2); secCart.rotation.y = Math.PI / 2;
      secWaves.forEach((w, n) => { const ph = ((t * 0.6 + n / 6) % 1); w.position.set(CX + 50 - ph * 28, 0.6 + Math.sin(ph * Math.PI) * 1.2, 0); w.scale.set(1 + ph, 1, 1); w.material.opacity = 0.85 * (1 - ph * 0.6); });
    }
    // Lovrijenac
    const rk = t < T0(13) ? 0 : prog(t, T0(13) + 0.3, 1.6, ease.out);
    lovG.visible = t >= T0(13);
    lovG.position.y = lerp(-LTOP - 8, 0, rk);
    const fk = prog(t, T0(13) + 1.6, 1.2, ease.back); fort.scale.set(1, Math.max(0.01, fk), 1);
    gThick.visible = t >= wn.n12 - 0.2 && t < T0(17); gThin.visible = t >= wn.n60 - 0.2 && t < T0(17);
    gThick.scale.x = clamp(prog(t, wn.n12 - 0.2, 0.6, ease.out), 0.01, 1);
    const thkOn = t >= wn.n12 - 0.2 && t < T0(17), thnOn = t >= wn.n60 - 0.2 && t < T0(17);
    fWalls.E.material.color.setHex(thnOn ? 0xff9a6a : 0xf3e7cf);
    for (const k of ['W', 'N', 'S']) fWalls[k].material = thkOn ? fortHi : stoneMat;
    // arrows (S16)
    const aOn = t >= T0(16) && t < T0(17);
    arSea.visible = aOn; dashes.forEach(d => (d.visible = false));
    if (aOn) {
      const k = prog(t, T0(16) + 0.1, 0.9, ease.out), bounce = prog(t, T0(16) + 1.0, 0.6, ease.out);
      arSea.position.set(LV.x - 60 + 30 * k - 10 * bounce, LTOP + 6, LV.z + 8); arSea.rotation.set(0, 0, 0); arSea.scale.setScalar(1);
      arSea.traverse(o => o.material && (o.material.opacity = 0.95 * (1 - bounce * 0.7)));
      const A = V3(BOK.x - 4, BY + 22, BOK.z), B = V3(LV.x + FW / 2 + 1, LTOP + FH - 2, LV.z), dk = prog(t, T0(16) + 0.6, 1.0, ease.out);
      dashes.forEach((d, n) => { const f = (n + 0.5) / dashes.length; if (f > dk) return; d.visible = true; d.position.copy(A).lerp(B, f); d.rotation.set(0, Math.atan2(-(B.z - A.z), B.x - A.x), Math.atan2(B.y - A.y, Math.hypot(B.x - A.x, B.z - A.z))); });
    }

    // Gus gag (S12): guards swing the chain, Gus skips; guards sit down, Gus keeps going
    let gOn = false;
    ropeIM.visible = false;
    guards.forEach((g, k) => { g.visible = t >= T0(11) && t < T0(13); });
    if (t >= GG && t < T0(13)) {
      gOn = true; gus.scale.setScalar(1.15); fold();
      const sat = t >= SIT;
      const sp = 6 + 4 * prog(t, GG, GD * 0.6);
      const phi = sat ? 0 : (t - GG) * sp;
      // guards
      guards.forEach((g, k) => {
        const h = k ? HB : HA;
        if (!sat) { g.position.set(h.x, DECK + Math.abs(Math.sin(phi)) * 0.08, h.z); g.scale.set(1, 1, 1); g.rotation.y = 0; }
        else { const sk = prog(t, SIT, 0.5); g.position.set(h.x, DECK, h.z); g.scale.set(1, lerp(1, 0.5, sk), 1); g.rotation.set(0, 0, 0); }
      });
      // rope of links between the hands
      ropeIM.visible = true;
      const Ah = HA.clone().setY(DECK + 1.15), Bh = HB.clone().setY(DECK + 1.15);
      for (let i = 0; i < NG; i++) {
        const f = (i + 0.5) / NG, p = Ah.clone().lerp(Bh, f), amp = 1.25 * Math.sin(Math.PI * f);
        if (!sat) p.add(gperp.clone().multiplyScalar(Math.cos(phi) * amp)).add(V3(0, Math.sin(phi) * amp - 0.1 * 0, 0));
        else { const sk = prog(t, SIT, 0.4); p.y = lerp(DECK + 1.15, DECK + 0.15, sk); p.add(gperp.clone().multiplyScalar(-0.6 * sk * Math.sin(Math.PI * f))); }
        _o.position.copy(p); _o.rotation.set(i % 2 ? Math.PI / 2 : 0, bwAng, 0); _o.scale.setScalar(0.42); _o.updateMatrix(); ropeIM.setMatrixAt(i, _o.matrix);
      }
      ropeIM.instanceMatrix.needsUpdate = true;
      // Gus hops: up when the rope is at the bottom (sin(phi) = -1)
      const hop = sat ? Math.abs(Math.sin((t - SIT) * 7)) * 0.9 : Math.max(0, -Math.sin(phi)) ** 0.8 * 1.0;
      gus.position.set(GM.x, DECK + hop, GM.z);
      const [dx, dz] = [camG.x - GM.x, camG.z - GM.z];
      gus.rotation.set(0, Math.atan2(-dz, dx) + 1.1, 0);
      head.rotation.set(0, sat ? -0.4 : 0, 0.15 * Math.sin(t * 9));
      gus.userData.flap(t, false); fold();
      if (hop > 0.6) wings.forEach(c => (c.rotation.x = 1.0 * c.userData.side));
    } else if (t >= T0(19) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(19), 0.7, ease.out);
      gus.position.set(GF.x + 2.4 * (1 - landK), GF.y + 0.35 * Math.sin(landK * Math.PI), GF.z - 0.2 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.12, 0);
      if (landK < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.5 + 0.12 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const camG = GM.clone().add(gperp.clone().multiplyScalar(8.2));        // gag camera side (open-sea side of the breakwater)
  const finalA = t => lerp(-0.42, 0.1, clamp((t - T0(19)) / (END - T0(19))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const M = MIN, MT = MY + MH;

  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }));
  dir.post.push((t, cam) => { cam.rotateY(0.008 * Math.sin(t * 4.7) + 0.004 * Math.sin(t * 11.3)); cam.rotateX(0.007 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: skim low and fast along the cliff foot, rocks and surf rushing past, town above
    .follow(0, (t, u) => { const x = lerp(-150, 35, u); return { pos: [x, lerp(4, 7.5, u), lerp(87, 86, u)], look: [x + 20, lerp(3.5, 7.5, u), 60] }; }, { fov: 70 })
    // S1 the even ring rises: swing round over the headland
    .follow(T0(1), (t, u) => { const a = lerp(0.55, -0.25, u), R = lerp(150, 128, u); return { pos: [Math.sin(a) * R, lerp(58, 44, u), 6 + Math.cos(a) * R], look: [0, 8, 0] }; }, { fov: 58 })
    // S2 from the hills: carts roll down toward the thin land wall
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), z = lerp(-185, -100, k), x = roadX(z) + 4; return { pos: [x, G(x, z) + 4.5, z], look: [roadX(z + 40) - 4, G(roadX(z + 40), z + 40) + 3, z + 40] }; }, { fov: 60 })
    // S3 low along the sea cliffs, surf below the wall
    .follow(T0(3), (t, u) => { const x = lerp(105, 5, u); return { pos: [x, lerp(4, 6.5, u), lerp(90, 87, u)], look: [x - 22, 11, 58] }; }, { fov: 64 })
    // S4 overhead: land side thickens (orange), sea side slims (blue)
    .follow(T0(4), (t, u) => { const a = lerp(2.75, 2.35, u), R = lerp(120, 106, u); return { pos: [Math.sin(a) * R, lerp(130, 116, u), 6 + Math.cos(a) * R], look: [0, 0, -6] }; }, { fov: 58 })
    // S5-S6 section diorama: land wall grows thick, then glide across to the slim sea wall
    .follow(T0(5), (t, u) => { const k = ease.inOut(clamp((t - T0(5) - D(5) + 0.6) / 1.4)); const x = lerp(-28, 50, k) + (1 - k) * lerp(4, -2, clamp((t - T0(5)) / D(5))) + k * lerp(0, 3, clamp((t - T0(6)) / D(6))); return { pos: [SX + x, 22 - 2 * k, SZ + lerp(46, 40, clamp((t - T0(5)) / (D(5) + D(6))))], look: [SX + x - 2 + 4 * k, 14, SZ] }; }, { fov: 56 })
    // S7 climb along the outside of the land wall toward the high corner
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), x = lerp(0, -66, k), z = -84; return { pos: [x, G(x, z) + lerp(10, 20, k), z], look: [M.x + 4, G(M.x, M.z) + 10, M.z] }; }, { fov: 60 })
    // S8-S9 Minčeta rises; ride up its side, then out over the city from the crown
    .follow(T0(8), (t, u) => {
      const t9 = T0(9), q = clamp((t - T0(8)) / (t9 - T0(8))), r = clamp((t - t9) / D(9));
      if (t < t9) { const a = lerp(-2.4, -1.4, q), R = 30; return { pos: [M.x + Math.sin(a) * R, MY + lerp(8, 40, ease.inOut(q)), M.z + Math.cos(a) * R], look: [M.x, MY + lerp(12, 30, q), M.z] }; }
      const k = ease.cruise(r); return { pos: [M.x + lerp(14, 34, k), MT + lerp(22, 18, k), M.z + lerp(10, 22, k)], look: [M.x + lerp(60, 110, k), MT - 14, M.z + lerp(40, 46, k)] };
    }, { fov: 60 })
    // S10 outside the land wall: moat fills, drawbridge rises
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), x = PG.mx + lerp(48, 8, k), z = PG.mz - PGT - lerp(22, 17, k); return { pos: [x, G(x, z) + lerp(5.5, 4.5, k), z], look: [PG.mx - 2, gateY + 3, PG.mz - PGT - 6] }; }, { fov: 60 })
    // S11 the harbour at dusk: chain rises, a boat turns back
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(120, 132, k), lerp(9, 7, k), lerp(104, 92, k)], look: [lerp(134, 138, k), 2, 58] }; }, { fov: 60 })
    // S12 Gus skipping on the breakwater
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); const p = camG.clone().add(bwDir.clone().multiplyScalar(lerp(-1.2, 1.0, k))); return { pos: [p.x, DECK + lerp(1.5, 1.3, k), p.z], look: [GM.x, DECK + 1.2, GM.z] }; }, { fov: 52 })
    // S13 the rock rises from the sea and the fort grows on it
    .follow(T0(13), (t, u) => { const a = lerp(-0.7, 0.2, u), R = lerp(64, 56, u); return { pos: [LV.x + Math.sin(a) * R, lerp(14, 46, ease.inOut(u)), LV.z + Math.cos(a) * R], look: [LV.x, lerp(14, 30, u), LV.z] }; }, { fov: 60 })
    // S14-S15 over the open fort: thick sea wall, then swing to the thin city wall
    .follow(T0(14), (t, u) => {
      const k = ease.inOut(clamp((t - T0(15) + 0.4) / 1.2)), drift = clamp((t - T0(14)) / (D(14) + D(15)));
      const x = lerp(LV.x - 30, LV.x + 30, k), y = LTOP + lerp(34, 28, drift), z = LV.z + lerp(18, 8, drift) + 6 * Math.sin(k * Math.PI);
      return { pos: [x, y, z], look: [lerp(LV.x - 8, LV.x + 10, k), LTOP + 6, LV.z] };
    }, { fov: 56 })
    // S16 wide: the city's west tower looks straight at the thin side
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-120, -132, k), lerp(52, 60, k), lerp(112, 104, k)], look: [-142, 24, 30] }; }, { fov: 60 })
    // S17 golden aerial orbit of the whole ring
    .follow(T0(17), (t, u) => { const a = lerp(0.95, 0.2, u), R = lerp(205, 180, u); return { pos: [Math.sin(a) * R, lerp(105, 80, u), 6 + Math.cos(a) * R], look: [0, 6, 0] }; }, { fov: 58 })
    // S18 golden hero: low along the sea wall toward the high tower
    .follow(T0(18), (t, u) => { const k = ease.cruise(u), x = lerp(70, 10, k); return { pos: [x, lerp(26, 22, k), 104], look: [x - 40, 16, 20] }; }, { fov: 58 })
    // S19 Gus on the sea wall, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(8.5, 8.1, clamp((t - T0(19)) / (END - T0(19)))), cy = GF.y + 0.7 + 0.196 * d;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34 });

  dir.punch([wn.rocky, wn.cannon, wn.twist, wn.n46, wn.n15, wn.minceta, wn.n6, wn.chain, SIT + 0.5, wn.n37, wn.n12, wn.n60, wn.km, wn.n25, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: T0(8) + 1.4, type: 'thud' }, { t: T0(13) + 1.8, type: 'thud' }, { t: wn.draw + 1.4, type: 'thud' });
  sfx.push({ t: wn.n12, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' }, { t: SIT + 0.5, type: 'ding' });

  // ---------------- framing check: the camera must never sit inside geometry ----------------
  const blocked = (p, t) => {
    if (t >= T0(5) && t < T0(7)) { const lx = p.x - SX, lz = p.z - SZ; return Math.abs(lz) < 9 && lx > -66 && lx < 66 && p.y < 32 ? 'section' : null; }
    if (p.y < 0.8) return 'water';
    for (const r of rockPts) if (Math.hypot(p.x - r.p[0], p.z - r.p[2]) < Math.max(r.s[0], r.s[2]) * 0.8 + 1 && p.y < r.p[1] + r.s[1] * 0.8 + 1) return 'rock';
    if (p.y < G(p.x, p.z) + 1.2) return 'terrain';
    for (const s of segs) { const T = 6.6; const dx = p.x - s.mx, dz = p.z - s.mz; const along = Math.abs(dx * Math.cos(s.ang) - dz * Math.sin(s.ang)); const across = dx * s.nx + dz * s.nz; if (along < s.len / 2 + 1 && across > -2.4 && across < T + 1 && p.y < s.top + 2.2) return 'wall'; }
    for (const tw of towers) if (Math.hypot(p.x - tw.x, p.z - tw.z) < tw.w * 0.75 + 1 && p.y < tw.y0 + tw.h + 2) return 'tower';
    if (t >= T0(8) && Math.hypot(p.x - M.x, p.z - M.z) < 14 && p.y < MT + 13) return 'minceta';
    if (Math.abs(p.x - SJ.x) < 14 && Math.abs(p.z - SJ.z) < 13 && p.y < SJY + 28) return 'stjohn';
    if (Math.hypot(p.x - BOK.x, p.z - BOK.z) < 11 && p.y < BY + 25) return 'bokar';
    for (const b of houseBoxes) if (p.x > b[0] - 0.8 && p.x < b[2] + 0.8 && p.z > b[1] - 0.8 && p.z < b[3] + 0.8 && p.y < b[4] + 1) return 'house';
    if (t >= T0(13) && Math.hypot(p.x - LV.x, p.z - LV.z) < 25 && p.y < LTOP + FH + 2) return 'rock';
    { const dx = p.x - GM.x, dz = p.z - GM.z, al = dx * bwDir.x + dz * bwDir.z, ac = dx * gperp.x + dz * gperp.z; if (Math.abs(al) < bwLen / 2 + 4 && Math.abs(ac) < 5.5 && p.y < DECK + 2.2) return 'breakwater'; }
    return null;
  };
  let nb = 0;
  for (let t = 0.03; t < END; t += 0.1) { dir.apply(t); const why = blocked(camera.position, t); if (why && nb++ < 40) console.error(`dubrovnik: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  console.error(`dubrovnik: ${segs.length} wall segs, ${towers.length} towers, ${houses.length} houses, camera blocked samples ${nb}; Gus perch ${GF.x.toFixed(1)},${GF.y.toFixed(1)},${GF.z.toFixed(1)}`);

  const DBG = false;
  if (DBG) {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry');
    for (const t of [T0(19) + 0.8, T0(19) + 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const lf = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(body), hb = new THREE.Box3().setFromObject(headM);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      const pa = body.geometry.attributes.position; for (let k = 0; k < pa.count; k++) { const v = V3(pa.getX(k), pa.getY(k), pa.getZ(k)).applyMatrix4(body.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const c = body.getWorldPosition(V3(0, 0, 0)).project(camera), ht = V3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2).project(camera);
      const feet = gus.localToWorld(V3(0.05, 0.0, 0)).project(camera);
      console.error(`dubrovnik END t=${t.toFixed(2)} bodyW(bbox)=${((x1 - x0) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - c.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - feet.y) / 2 * 100).toFixed(1)}% yaw-to-cam=${(THREE.MathUtils.radToDeg(Math.atan2(-(camera.position.z - gus.position.z), camera.position.x - gus.position.x) - gus.rotation.y)).toFixed(0)}`);
      camera.fov = lf; camera.updateProjectionMatrix();
    }
  }
  scene.traverse(o => { if (o.isInstancedMesh) o.frustumCulled = false; });
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

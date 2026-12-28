// Jaisalmer Fort (Rajasthan) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, hud, fromTop, inst, jaliTexture, masonryTexture, local, camel, jeep, arrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const TURBANS = [0xe8762e, 0xd8362f, 0xf2c14e, 0xe85a9c, 0x3f7fd6, 0xffffff];
  const SAND = 0xe9cb92, STONE = [0xe0b35f, 0xd9a957, 0xe8c072, 0xcf9e4f, 0xe3ba6a];
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();

  // ---------------- desert ground + dunes ----------------
  kit.plane(scene, [4000, 4000], SAND, [0, 0, 0]);
  const rD = rng(31);
  for (let i = 0; i < 70; i++) {
    const a = rD() * Math.PI * 2, r = 230 + rD() * 420;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), kit.mat(rD() > 0.5 ? 0xe4c084 : 0xeed39f));
    m.scale.set(30 + rD() * 40, 6 + rD() * 10, 18 + rD() * 20); m.rotation.y = rD() * 3; m.position.set(Math.sin(a) * r * 1.3, -2, Math.cos(a) * r); m.receiveShadow = true; scene.add(m);
  }
  // sparse desert shrubs
  const shrubGeo = new THREE.DodecahedronGeometry(1, 0);
  const shrubs = inst(scene, shrubGeo, kit.mat(0x8f9a55), 260);
  for (let i = 0; i < 260; i++) {
    const a = rD() * Math.PI * 2, r = 190 + rD() * 260;
    _m.compose(V3(Math.sin(a) * r * 1.2, 0.3, Math.cos(a) * r), _q.identity(), _s.setScalar(0.8 + rD() * 1.4)); shrubs.setMatrixAt(i, _m);
  }

  // ---------------- the hill (Trikuta) ----------------
  const SX = 1.72, HT = 22;
  const prof = [[56, 0], [52, 3], [47.5, 6], [44, 9], [40, 12], [36, 15.5], [32, 18.5], [29.5, 21], [28.6, 22]];
  const profR = y => { for (let k = 1; k < prof.length; k++) if (y <= prof[k][1]) { const [r0, y0] = prof[k - 1], [r1, y1] = prof[k]; return lerp(r0, r1, (y - y0) / (y1 - y0)); } return prof[prof.length - 1][0]; };
  const hnoise = (a, y) => y >= HT - 0.01 ? 0 : (Math.sin(a * 5 + y * 0.7) * 0.9 + Math.sin(a * 13 - y * 1.3) * 0.6 + Math.sin(a * 29 + y * 2.1) * 0.35) * Math.min(1, (HT - y) / 3);
  const hillPt = (a, y, out = 0) => { const r = profR(y) + hnoise(a, y) + out; return V3(Math.sin(a) * r * SX, y, Math.cos(a) * r); };
  const pts = []; for (let y = 0; y <= HT; y += 1.1) pts.push(new THREE.Vector2(profR(y), y)); pts.push(new THREE.Vector2(profR(HT), HT), new THREE.Vector2(0, HT));
  const hillGeo = new THREE.LatheGeometry(pts, 64);
  {
    const pa = hillGeo.attributes.position, col = [];
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z);
      const rr = r > 0.01 ? (r + (y < HT - 0.01 ? hnoise(a, y) : 0)) / r : 1;
      pa.setXYZ(i, x * rr * SX, y, z * rr);
      const band = 0.5 + 0.5 * Math.sin(y * 1.7 + Math.sin(a * 3) * 1.5);
      _c.setHex(y >= HT - 0.01 ? 0xd8b679 : 0xb98c55).lerp(new THREE.Color(0xd6aa6c), band * 0.7); col.push(_c.r, _c.g, _c.b);
    }
    hillGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hillGeo.computeVertexNormals();
  }
  const hillMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
  const hill = new THREE.Mesh(hillGeo, hillMat); hill.castShadow = true; hill.receiveShadow = true; scene.add(hill);
  // rocks on the slopes
  const rocks = inst(scene, shrubGeo, kit.mat(0xa77d4b), 420);
  const rR = rng(9);
  for (let i = 0; i < 420; i++) {
    const a = rR() * Math.PI * 2, y = rR() * (HT - 2);
    const p = hillPt(a, y, 0.2); _q.setFromAxisAngle(V3(rR(), rR(), rR()).normalize(), rR() * 3);
    _m.compose(p, _q, _s.set(0.6 + rR() * 1.6, 0.5 + rR(), 0.6 + rR() * 1.6)); rocks.setMatrixAt(i, _m);
  }
  const occ = [hill];

  // ---------------- lower town around the base ----------------
  const town = { boxes: [], wins: [], awn: [] };
  const rT = rng(44);
  const inHillBase = (x, z, m) => (x / (56 * SX + m)) ** 2 + (z / (56 + m)) ** 2 < 1;
  const HAV = { x: -55, z: 87.5 };                 // hero haveli on the hook street (north side, facing +z)
  const SQ = { x: 34, z: 114 };                    // camel square
  for (let x = -190; x < 190; x += 6.2) for (let z = -150; z < 160; z += 6.2) {
    if (inHillBase(x, z, 7) || (x / 195) ** 2 + (z / 165) ** 2 > 1) continue;
    if (z > 86 && z < 97.5) continue;                                     // hook street
    if (Math.round((x + 190) / 6.2) % 5 === 0 || Math.round((z + 150) / 6.2) % 4 === 0) continue; // side streets
    if (Math.abs(x - HAV.x) < 9 && z > 74 && z < 88) continue;
    if (Math.abs(x - SQ.x) < 13 && Math.abs(z - SQ.z) < 11) continue;
    const w = 4.4 + rT() * 1.3, d = 4.4 + rT() * 1.3, h = 3 + Math.pow(rT(), 1.5) * 6.5;
    town.boxes.push({ x, z, w, d, h, c: STONE[Math.floor(rT() * STONE.length)] });
  }
  const tb = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0xffffff), town.boxes.length);
  const troof = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0xf1d9a6), town.boxes.length);
  town.boxes.forEach((b, i) => {
    _m.compose(V3(b.x, 0, b.z), _q.identity(), _s.set(b.w, b.h, b.d)); tb.setMatrixAt(i, _m); tb.setColorAt(i, _c.setHex(b.c));
    _m.compose(V3(b.x, b.h, b.z), _q.identity(), _s.set(b.w + 0.3, 0.45, b.d + 0.3)); troof.setMatrixAt(i, _m);
    const rows = b.h > 6.5 ? [0.3, 0.68] : [0.55];
    for (const side of [1, -1]) for (const fy of rows) for (const fx of [-0.25, 0.25]) town.wins.push([b.x + fx * b.w, fy * b.h, b.z + side * (b.d / 2 + 0.03)]);
    if (b.z < 86 && b.z > 78 || b.z > 97 && b.z < 104) town.awn.push([b.x, b.z + (b.z < 90 ? b.d / 2 + 0.7 : -b.d / 2 - 0.7), i]);
  });
  const twin = inst(scene, new THREE.BoxGeometry(0.8, 1.2, 0.12), kit.mat(0x4a3022), town.wins.length, false);
  town.wins.forEach(([x, y, z], i) => { _m.makeTranslation(x, y, z); twin.setMatrixAt(i, _m); });
  const tawn = inst(scene, new THREE.BoxGeometry(3.4, 0.15, 1.5), kit.mat(0xffffff), town.awn.length);
  town.awn.forEach(([x, z, i], k) => { _m.makeTranslation(x, 2.7, z); tawn.setMatrixAt(k, _m); tawn.setColorAt(k, _c.setHex(TURBANS[k % 6])); });
  // hook street paving + traffic
  kit.box(scene, [380, 0.05, 11], 0xd7b57c, [0, 0, 91.7]);
  const veh = [];
  for (let n = 0; n < 10; n++) {
    const g = n % 2 ? jeep(kit, scene, [0x4f7f3a, 0xe8e2d0, 0x3f6fb0, 0xc0392b][n % 4]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    veh.push({ g, z: n % 2 ? 90 : 93.5, dir: n % 2 ? 1 : -1, x0: n * 37, v: 6 + (n % 4) * 1.5 });
  }
  const walkers = [];
  const rW = rng(8);
  for (let n = 0; n < 120; n++) {
    const p = local(kit, scene, [0, 0, 0], TURBANS[n % 6]);
    walkers.push({ p, z: rW() < 0.5 ? 87.6 + rW() * 1.4 : 95 + rW() * 1.8, x0: rW() * 360 - 180, v: (rW() < 0.5 ? -1 : 1) * (1.0 + rW() * 0.8) });
  }
  const streetCamels = [0, 1, 2, 3].map(i => { const c = camel(kit, scene, [0xc79a5e, 0xb58650, 0xd4a86c][i % 3]); return { c, x0: -170 + i * 6.5 }; });
  // caravan on the dunes south of town
  const caravan = [0, 1, 2, 3, 4].map(i => camel(kit, scene, [0xc79a5e, 0xb58650][i % 2]));
  on(t => {
    veh.forEach(v => { const x = ((v.x0 + v.v * t) % 380 + 380) % 380 - 190; v.g.position.set(v.dir * x, 0, v.z); v.g.rotation.y = v.dir > 0 ? 0 : Math.PI; });
    walkers.forEach((w, n) => { const x = ((w.x0 + w.v * t + 180) % 360 + 360) % 360 - 180; w.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.08, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    streetCamels.forEach(({ c, x0 }, i) => { c.position.set(x0 + t * 1.6, 0, 92 + (i % 2) * 1.2); c.userData.walk(t + i); });
    caravan.forEach((c, i) => { c.position.set(-60 + t * 1.3 - i * 5, 0, 175 + i * 0.8); c.userData.walk(t + i * 0.7); });
  });

  // ---------------- the hero haveli (hook street) ----------------
  const hav = new THREE.Group(); hav.position.set(HAV.x, 0, HAV.z - 4); scene.add(hav);
  const havMat = kit.mat(0xdca552);
  kit.box(hav, [13, 13.5, 8], 0, [0, 0, 0], { material: havMat });
  kit.box(hav, [13.6, 0.6, 8.6], 0xf0d29a, [0, 13.5, 0]);
  for (let k = 1; k < 4; k++) kit.box(hav, [13.4, 0.35, 8.4], 0xb7843f, [0, k * 4.3, 0]);
  kit.box(hav, [2.4, 3.2, 0.3], 0x4a3022, [0, 0, 4.0]);
  const jaliTex = jaliTexture();
  const jaliMat = new THREE.MeshStandardMaterial({ map: jaliTex, color: 0xf3cd86, roughness: 0.9, side: THREE.DoubleSide });
  const panels = [];
  for (let fl = 0; fl < 3; fl++) for (let c = -1; c <= 1; c++) {
    if (fl === 0 && c === 0) continue;
    const g = new THREE.Group(); g.position.set(c * 4.2, 1.2 + fl * 4.3, 4.0); hav.add(g);
    kit.box(g, [2.9, 0.35, 1.5], 0xc89545, [0, 0, 0.7]);                     // balcony slab
    kit.box(g, [2.3, 2.6, 0.2], 0x2e1d14, [0, 0.35, 0.05]);                  // dark opening
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xe7b865)); cap.scale.set(1, 0.55, 0.6); cap.position.set(0, 3.25, 0.7); cap.castShadow = true; g.add(cap);
    for (const s of [-1, 1]) kit.box(g, [0.25, 2.9, 0.25], 0xc89545, [s * 1.3, 0.35, 1.35]);
    const pg = new THREE.Group(); pg.position.set(0, 3.2, 1.38); g.add(pg);
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), jaliMat); pan.position.y = -1.4; pg.add(pan);
    panels.push({ pg, k: fl * 3 + c + 1 });
  }
  const sunRays = [], breeze = [];
  const rayMat = kit.mat(0xffd34d, { emissive: 0xffc23a, emissiveIntensity: 0.9 });
  for (let i = 0; i < 6; i++) { const r = kit.rod(scene, [0, 0, 0], [0, 0, 6], 0.12, 0, { material: rayMat }); sunRays.push(r); }
  const brMat = kit.mat(0xbfe6ff, { emissive: 0x9fd6ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 6), brMat); m.rotation.x = Math.PI / 2; scene.add(m); breeze.push(m); }

  // ---------------- walls + 99 bastions on the plateau rim ----------------
  const WR = 26.5, NB = 99, WH = 4.6, BH = 6.4;
  const samp = []; let arcL = 0;
  for (let k = 0; k <= 2000; k++) { const a = k / 2000 * Math.PI * 2, p = V3(Math.sin(a) * WR * SX, HT, Math.cos(a) * WR); if (k) arcL += p.distanceTo(samp[k - 1].p); samp.push({ a, p, L: arcL }); }
  const bas = [];
  for (let i = 0, k = 0; i < NB; i++) { const target = i / NB * arcL; while (samp[k].L < target) k++; bas.push(samp[k].p.clone()); }
  const seg = bas.map((p, i) => {
    const q = bas[(i + 1) % NB], mid = p.clone().add(q).multiplyScalar(0.5), dirv = q.clone().sub(p); const len = dirv.length(); dirv.normalize();
    const zA = new THREE.Vector3().crossVectors(dirv, V3(0, 1, 0));
    const outward = V3(mid.x / (SX * SX), 0, mid.z).normalize();
    const basis = new THREE.Matrix4().makeBasis(dirv, V3(0, 1, 0), zA);
    return { mid, len, dir: dirv, q: new THREE.Quaternion().setFromRotationMatrix(basis), sgn: zA.dot(outward) > 0 ? 1 : -1 };
  });
  const wallTex = masonryTexture(6, 3, 5);
  const fortMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xe7b964, roughness: 0.9 });
  const walls = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), fortMat, NB);
  const towers = inst(scene, new THREE.CylinderGeometry(1.15, 1.45, 1, 12).translate(0, 0.5, 0), fortMat, NB);
  const merl = inst(scene, new THREE.BoxGeometry(0.45, 0.6, 0.45), kit.mat(0xe2b261), NB * 6);
  const wmerl = inst(scene, new THREE.BoxGeometry(0.5, 0.55, 0.9), kit.mat(0xe2b261), NB * 2);
  occ.push(walls, towers);
  const ring = { wallK: 0, tilt: 0, basK: i => 0, sag: 0, hide0: false };
  const TILT = new Set([4, 5, 6, 7, 8]);       // the stretch that leans in S3 (just west... of the south point)
  const _qt = new THREE.Quaternion(), XA = V3(1, 0, 0);
  function layoutRing() {
    for (let i = 0; i < NB; i++) {
      const s = seg[i];
      let tilt = TILT.has(i) ? ring.tilt * s.sgn : 0;
      if (i === 0 || i === NB - 1) tilt += ring.sag * s.sgn;
      _qt.setFromAxisAngle(XA, tilt); _q.copy(s.q).multiply(_qt);
      const h = WH * ring.wallK * ((i === 0 || i === NB - 1) ? 1 - ring.sag * 0.9 : 1);
      _m.compose(s.mid, _q, _s.set(s.len + 0.35, Math.max(1e-3, h), 1.0)); walls.setMatrixAt(i, _m);
      for (let k = 0; k < 2; k++) {
        _p.set((k - 0.5) * s.len * 0.5, h + 0.27, 0).applyQuaternion(_q).add(s.mid);
        _m.compose(_p, _q, _s.setScalar(h > 0.5 ? 1 : 0.001)); wmerl.setMatrixAt(i * 2 + k, _m);
      }
      const bk = (i === 0 && ring.hide0) ? 0 : ring.basK(i);
      _m.compose(bas[i], _q.identity(), _s.set(Math.max(1e-3, bk), Math.max(1e-3, BH * bk), Math.max(1e-3, bk))); towers.setMatrixAt(i, _m);
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2;
        _p.set(bas[i].x + Math.sin(a) * 1.0 * bk, HT + BH * bk + 0.3, bas[i].z + Math.cos(a) * 1.0 * bk);
        _m.compose(_p, _q.identity(), _s.setScalar(Math.max(1e-3, bk))); merl.setMatrixAt(i * 6 + k, _m);
      }
    }
    for (const m of [walls, towers, merl, wmerl]) m.instanceMatrix.needsUpdate = true;
  }
  const B0 = bas[0];                    // the south bastion (collapse + finale)

  // ---------------- houses inside the walls ----------------
  const fortHouses = [], lanesX = [], lanesZ = [];
  const rF = rng(77);
  const inWall = (x, z, k) => (x / (WR * SX * k)) ** 2 + (z / (WR * k)) ** 2 < 1;
  for (let ix = 0, x = -44; x < 44; x += 3.0, ix++) {
    if (ix % 5 === 0) { lanesX.push(x); continue; }
    for (let iz = 0, z = -25; z < 25; z += 3.0, iz++) {
      if (iz % 4 === 0) { if (ix === 1) lanesZ.push(z); continue; }
      if (!inWall(x, z, 0.86)) continue;
      if (x > -38 && x < -22 && Math.abs(z) < 8) continue;             // palace
      if (x > 8 && x < 20 && z > -14 && z < -4) continue;              // temples
      if (Math.abs(x - 3) < 5 && z > 12) continue;                      // square by the south gate
      fortHouses.push({ x, z, w: 2.3 + rF() * 0.5, d: 2.3 + rF() * 0.5, h: 2.6 + Math.pow(rF(), 1.4) * 4.2, c: STONE[Math.floor(rF() * STONE.length)], dl: 0 });
    }
  }
  fortHouses.forEach(h => { h.dl = Math.hypot(h.x / SX, h.z - 24) / 45; });
  const fh = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0xffffff), fortHouses.length);
  const fhr = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0xf3dcaa), fortHouses.length);
  const fwinL = []; fortHouses.forEach((h, i) => { for (const s of [1, -1]) fwinL.push([i, 0, s]); fwinL.push([i, 1, 1]); });
  const fwin = inst(scene, new THREE.BoxGeometry(0.6, 0.9, 0.1), kit.mat(0x4a3022), fwinL.length, false);
  fortHouses.forEach((h, i) => fh.setColorAt(i, _c.setHex(h.c)));
  occ.push(fh);
  // palace + temples (static groups that rise with the houses)
  const palace = new THREE.Group(); palace.position.set(-30, HT, 0); scene.add(palace);
  kit.box(palace, [14, 8, 13], 0, [0, 0, 0], { material: fortMat });
  kit.box(palace, [8, 4, 7], 0, [1, 8, 0], { material: fortMat });
  for (const [dx, dz] of [[-6, -5.5], [6, -5.5], [-6, 5.5], [6, 5.5]]) { kit.box(palace, [2, 10, 2], 0xe2b261, [dx, 0, dz]); const d = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xeccb85)); d.position.set(dx, 10, dz); palace.add(d); }
  const temples = new THREE.Group(); temples.position.set(14, HT, -9); scene.add(temples);
  for (const [dx, dz, s] of [[-3, 0, 1], [2.5, -1.5, 0.8], [1.5, 3, 0.7]]) { kit.box(temples, [3 * s, 3 * s, 3 * s], 0xe9c47a, [dx, 0, dz]); const c = new THREE.Mesh(new THREE.ConeGeometry(1.8 * s, 5 * s, 8), kit.mat(0xeccb85)); c.position.set(dx, 3 * s + 2.5 * s, dz); c.castShadow = true; temples.add(c); }
  const fort = { houseK: () => 0 };
  function layoutHouses(t) {
    let wi = 0;
    fortHouses.forEach((h, i) => {
      const k = fort.houseK(h, t), hh = Math.max(1e-3, h.h * k);
      _m.compose(V3(h.x, HT, h.z), _q.identity(), _s.set(h.w, hh, h.d)); fh.setMatrixAt(i, _m);
      _m.compose(V3(h.x, HT + hh, h.z), _q.identity(), k > 0.02 ? _s.set(h.w + 0.25, 0.3, h.d + 0.25) : _s.setScalar(1e-3)); fhr.setMatrixAt(i, _m);
      h.top = HT + hh;
    });
    fwinL.forEach(([i, ax, s], n) => {
      const h = fortHouses[i], k = fort.houseK(h, t), y = HT + h.h * k * 0.55;
      if (ax === 0) _m.compose(V3(h.x, y, h.z + s * (h.d / 2 + 0.03)), _q.identity(), _s.setScalar(k > 0.5 ? 1 : 1e-3));
      else _m.compose(V3(h.x + h.w / 2 + 0.03, y, h.z), _q.setFromAxisAngle(V3(0, 1, 0), Math.PI / 2), _s.setScalar(k > 0.5 ? 1 : 1e-3));
      fwin.setMatrixAt(n, _m);
    });
    for (const m of [fh, fhr, fwin]) m.instanceMatrix.needsUpdate = true;
  }
  // people inside the fort lanes (S9)
  const fortPeople = [];
  const rP = rng(12);
  for (let n = 0; n < 110; n++) {
    const alongX = n % 2 === 0, lane = alongX ? lanesZ[n % lanesZ.length] : lanesX[n % lanesX.length];
    const p = local(kit, scene, [0, HT, 0], TURBANS[n % 6], 0.9); p.visible = false;
    fortPeople.push({ p, alongX, lane: lane + (rP() - 0.5) * 1.2, s0: rP() * 80 - 40, v: (rP() < 0.5 ? -1 : 1) * (0.8 + rP() * 0.6), dl: rP() * 0.6 });
  }

  // ---------------- S1: height bar ----------------
  const barMat = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const barP = hillPt(0.5, 0, 6);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 8).translate(0, 0.5, 0), barMat); bar.position.copy(barP); scene.add(bar);
  const barCap = kit.box(scene, [4, 0.4, 0.4], 0, [0, 0, 0], { material: barMat, center: true });
  const barBase = kit.box(scene, [4, 0.4, 0.4], 0, [barP.x, 0.2, barP.z], { material: barMat, center: true });
  barCap.rotation.y = barBase.rotation.y = 0.5;

  // ---------------- S3: push arrows on the leaning stretch ----------------
  const tiltMid = seg[6].mid.clone(), tiltOut = V3(tiltMid.x / (SX * SX), 0, tiltMid.z).normalize();
  const pushArrows = [0, 1].map(k => { const a = arrow(kit, scene, 4, 0xff4d2e, 0.3); a.position.copy(tiltMid).add(V3(0, 1.5 + k * 2.2, 0)).addScaledVector(tiltOut, -4.5); a.rotation.y = Math.atan2(-tiltOut.z, tiltOut.x); return a; });

  const pebbles = [];
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(shrubGeo, kit.mat(0xb98c55)); m.scale.setScalar(0.25 + (i % 4) * 0.08); m.visible = false; scene.add(m); pebbles.push({ m, along: (i / 26 - 0.5) * 12, ph: i * 0.137 }); }
  on(t => pebbles.forEach(pb => {
    pb.m.visible = t >= T0(3) + 0.4 && t < T0(4); if (!pb.m.visible) return;
    const u = ((t - T0(3)) * 0.9 + pb.ph) % 1, base = tiltMid.clone().addScaledVector(seg[6].dir, pb.along).addScaledVector(tiltOut, 0.8 + u * 7);
    base.y = HT + 0.3 - u * u * 6; pb.m.position.copy(base); pb.m.rotation.set(u * 9, u * 7, 0);
  }));
  // ---------------- S5/S6: rain gauge, water pot, tiny drain ----------------
  const gauge = new THREE.Group(); gauge.position.set(3, HT, 18); scene.add(gauge);
  const gTube = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 4, 16, 1, true), kit.mat(0xffffff, { transparent: true, opacity: 0.45 })); gTube.position.y = 2.6; gauge.add(gTube);
  kit.box(gauge, [1.4, 0.6, 1.4], 0x7a6a58, [0, 0, 0]);
  const funnel = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.8, 16, 1, true), kit.mat(0xd9dde2, { metalness: 0.4 })); funnel.rotation.x = Math.PI; funnel.position.y = 5.0; gauge.add(funnel);
  for (let k = 0; k < 8; k++) kit.box(gauge, [0.3, 0.05, 0.05], 0x333333, [0.55, 0.9 + k * 0.45, 0]);
  const gWater = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0), kit.mat(0x3d8fe0, { emissive: 0x2a6fc0, emissiveIntensity: 0.4 })); gWater.position.y = 0.62; gauge.add(gWater);
  const dust = [];
  for (let i = 0; i < 80; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.06, 6, 4), kit.mat(0xd8b57a)); scene.add(m); dust.push(m); }
  const pot = new THREE.Group(); pot.position.set(6.2, HT, 16.5); scene.add(pot);
  const potB = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), kit.mat(0xa4502e)); potB.scale.y = 0.9; potB.position.y = 0.8; potB.castShadow = true; pot.add(potB);
  const potN = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 12), kit.mat(0x8f4426)); potN.position.y = 1.7; pot.add(potN);
  const tub = new THREE.Group(); tub.position.set(0, HT, 15.5); scene.add(tub);
  kit.box(tub, [1.8, 0.6, 1.2], 0x6b5a48, [0, 0, 0]); kit.box(tub, [1.6, 0.1, 1.0], 0xf2efe6, [0, 0.55, 0]);
  const xMat = kit.mat(0xff3b2f, { emissive: 0xff3b2f, emissiveIntensity: 0.6 });
  const xA = kit.box(tub, [2.6, 0.25, 0.25], 0, [0, 1.3, 0.7], { material: xMat, center: true }); xA.rotation.z = 0.6;
  const xB = kit.box(tub, [2.6, 0.25, 0.25], 0, [0, 1.3, 0.7], { material: xMat, center: true }); xB.rotation.z = -0.6;
  const drainCh = kit.box(scene, [0.5, 0.06, 8], 0x8a6a45, [3, HT + 0.01, 21]);
  const trickle = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), kit.mat(0x3d8fe0, { emissive: 0x2a6fc0, emissiveIntensity: 0.4 })); scene.add(m); trickle.push(m); }

  // ---------------- S7: block diorama (out in the desert) ----------------
  const DIO = V3(170, 0, -150);
  const dio = new THREE.Group(); dio.position.copy(DIO); scene.add(dio);
  kit.box(dio, [16, 0.5, 9], 0xc9a466, [0, 0, 0]);
  const blockMat = new THREE.MeshStandardMaterial({ map: masonryTexture(1, 1, 3), color: 0xe7b964, roughness: 0.9 });
  const tongueMat = kit.mat(0xd29a4c);
  const dblocks = [];
  for (let row = 0; row < 4; row++) for (let c = 0; c < 4; c++) {
    const g = new THREE.Group(); dio.add(g);
    const w = 2.9, off = row % 2 ? 1.45 : 0;
    kit.box(g, [w - 0.06, 1.3, 2.0], 0, [0, 0, 0], { material: blockMat });
    kit.box(g, [0.5, 0.35, 0.9], 0, [0, 1.3, 0], { material: tongueMat });                   // tongue on top
    const home = V3(-5.5 + c * w + off - 0.7, 0.5 + row * 1.32 + (row === 3 ? 0.14 : 0), 0);
    dblocks.push({ g, home, row, c, k: row * 4 + c });
  }
  const lime = kit.box(dio, [12, 0.14, 2.05], 0xf7f4ea, [-1.2, 0.5 + 3 * 1.32, 0]);
  const pins = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), kit.mat(0x4a4f55, { metalness: 0.6 })); dio.add(m); return m; });
  occ.push(dio);

  // ---------------- S11/S12: pipes up the hill + roof tanks ----------------
  const pipeMat = kit.mat(0x2f86e0, { emissive: 0x1d5fb0, emissiveIntensity: 0.35 });
  const pipePts = [V3(-3, 0.4, 84), V3(-3, 0.4, 60)];
  for (let y = 1; y <= HT; y += 1.5) { const p = hillPt(0.06, y, 0.5); pipePts.push(p); }
  pipePts.push(V3(-3, HT + 0.4, 22), V3(-3, HT + 0.4, 10), V3(-3, HT + 0.4, -14));
  const pipeSegs = []; for (let k = 0; k < pipePts.length - 1; k++) pipeSegs.push(kit.rod(scene, pipePts[k].toArray(), pipePts[k + 1].toArray(), 0.42, 0, { material: pipeMat }));
  const branchSegs = [];
  for (const z of [lanesZ[1], lanesZ[2], lanesZ[3]].filter(v => v != null)) for (const s of [-1, 1]) branchSegs.push(kit.rod(scene, [-3, HT + 0.4, z], [-3 + s * 36, HT + 0.4, z], 0.3, 0, { material: pipeMat }));
  const pipeLen = []; let pl = 0; pipeSegs.forEach((m, k) => { pl += pipePts[k].distanceTo(pipePts[k + 1]); pipeLen.push(pl); });
  const tanks = [];
  const rK = rng(5);
  for (let n = 0; n < 60; n++) {
    const h = fortHouses[Math.floor(rK() * fortHouses.length)];
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 12).translate(0, 0.5, 0), kit.mat(0x2f86e0)); m.castShadow = true; scene.add(m); m.visible = false;
    tanks.push({ m, h, dl: rK() });
  }
  const taps = [];
  for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), kit.mat(0x6fc0ff, { emissive: 0x3d8fe0, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 })); scene.add(m); m.visible = false; taps.push({ m, tk: tanks[n] }); }

  // ---------------- S13: x-ray seepage under the walls ----------------
  const stainMat = kit.mat(0x2f86e0, { emissive: 0x2a6fc0, emissiveIntensity: 0.9, unique: true });
  const stains = [];
  const rS = rng(3);
  for (let n = 0; n < 16; n++) {
    const a = (n / 16 - 0.5) * 1.6, y = HT - 3 - rS() * 12;
    const p = hillPt(a, y, -(4 + rS() * 6));
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), stainMat); m.position.copy(p); m.userData.s = V3(4 + rS() * 4, 1.5 + rS() * 1.5, 3 + rS() * 3); m.userData.dl = (HT - y) / 15 * 0.6 + rS() * 0.2; m.visible = false; scene.add(m);
    stains.push(m);
  }
  const seepDrops = [];
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.6, 6), stainMat); m.visible = false; scene.add(m); seepDrops.push({ m, a: (rS() - 0.5) * 1.4, r: 14 + rS() * 10, ph: rS() }); }

  // ---------------- S14: the south bastion built of blocks ----------------
  const bblocks = [];
  const rB = rng(66);
  for (let row = 0; row < 7; row++) for (let k = 0; k < 9; k++) {
    const a = (k + (row % 2) * 0.5) / 9 * Math.PI * 2, r = 1.3 - row * 0.03;
    const m = kit.box(scene, [0.9, 0.86, 0.6], 0, [0, 0, 0], { material: fortMat, center: true });
    const home = V3(B0.x + Math.sin(a) * r, HT + 0.45 + row * 0.9, B0.z + Math.cos(a) * r);
    const landY = 2 + rB() * 14, land = hillPt((rB() - 0.5) * 0.25, landY, 0.5);
    m.visible = false;
    bblocks.push({ m, home, a, land, dl: (6 - row) * 0.06 + rB() * 0.25, spin: V3(rB() * 6, rB() * 6, rB() * 6) });
  }
  const puffs = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), kit.mat(0xd9c29a, { transparent: true, opacity: 0.6, unique: true })); m.visible = false; scene.add(m); puffs.push({ m, land: bblocks[n * 4].land, dl: 0.6 + n * 0.05 }); }

  // ---------------- S15: survey markers ----------------
  const markerIdx = []; { const r = rng(87), used = new Set(); while (markerIdx.length < 87) { const i = Math.floor(r() * fortHouses.length); if (!used.has(i)) { used.add(i); markerIdx.push(i); } } }
  const pinGeo = new THREE.ConeGeometry(0.7, 2.0, 8); pinGeo.rotateX(Math.PI); pinGeo.translate(0, 1.0, 0);
  const pinsM = inst(scene, pinGeo, kit.mat(0xff3b2f, { emissive: 0xff3b2f, emissiveIntensity: 0.5 }), 87, false);
  const pinHead = inst(scene, new THREE.SphereGeometry(0.8, 10, 8), kit.mat(0xff3b2f, { emissive: 0xff3b2f, emissiveIntensity: 0.5 }), 87, false);

  // ---------------- S16: two new pipe lines ----------------
  const rainMat = kit.mat(0x2f86e0, { emissive: 0x1d5fb0, emissiveIntensity: 0.35 }), sewMat = kit.mat(0x8a5a3a);
  const newLines = [];
  for (const [mat2, dz] of [[rainMat, -0.7], [sewMat, 0.7]]) {
    const z = lanesZ[2] + dz;
    newLines.push(kit.rod(scene, [-42, HT + 0.35, z], [42, HT + 0.35, z], 0.4, 0, { material: mat2 }));
    newLines.push(kit.rod(scene, [lanesX[3] + dz, HT + 0.35, -22], [lanesX[3] + dz, HT + 0.35, 24], 0.4, 0, { material: mat2 }));
  }

  // ---------------- S17: Gus, the camel and the trough ----------------
  const sq = new THREE.Group(); sq.position.set(SQ.x, 0, SQ.z); scene.add(sq);
  kit.box(sq, [24, 0.08, 20], 0xd9b97f, [0, 0, 0]);
  const trough = new THREE.Group(); sq.add(trough);
  kit.box(trough, [4.4, 0.25, 1.6], 0xa98652, [0, 0, 0]);
  kit.box(trough, [4.4, 1.0, 0.22], 0xb8925a, [0, 0.25, 0.69]); kit.box(trough, [4.4, 1.0, 0.22], 0xb8925a, [0, 0.25, -0.69]);
  kit.box(trough, [0.22, 1.0, 1.6], 0xb8925a, [2.09, 0.25, 0]); kit.box(trough, [0.22, 1.0, 1.6], 0xb8925a, [-2.09, 0.25, 0]);
  const tWater = new THREE.Mesh(new THREE.BoxGeometry(3.96, 1, 1.16).translate(0, 0.5, 0), kit.mat(0x3d8fe0, { emissive: 0x1d5fb0, emissiveIntensity: 0.3 })); tWater.position.y = 0.25; trough.add(tWater);
  const cam1 = camel(kit, sq, 0xc79a5e); cam1.position.set(3.7, 0, 0.0); cam1.rotation.y = Math.PI;
  const gus = kit.pigeon(sq, 0.9); gus.position.set(-0.9, 1.25, 0.69); gus.rotation.y = 0.15;
  // little sign on a stick, held up next to Gus
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 256; { const g = signC.getContext('2d'); g.fillStyle = '#fff7e0'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#2f86e0'; g.lineWidth = 18; g.strokeRect(9, 9, 494, 238); g.fillStyle = '#1d4f9a'; g.font = '800 88px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SAVE', 256, 88); g.fillText('WATER', 256, 178); }
  const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Group(); sign.position.set(-0.1, 1.25, -0.66); sq.add(sign);
  kit.box(sign, [0.08, 1.4, 0.08], 0x6b4a2e, [0, 0, 0]);
  const signP = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8, side: THREE.DoubleSide })); signP.position.y = 1.6; sign.add(signP);
  for (const [px, pz, c] of [[-0.6, 3.6, 0xa4502e], [0.5, 4.1, 0x8f4426], [2.6, 3.4, 0xa4502e], [3.4, 4.3, 0xb5643a], [-1.6, 4.4, 0x8f4426]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), kit.mat(c)); m.position.set(px, 0.4, pz); m.castShadow = true; sq.add(m); kit.box(sq, [0.3, 0.3, 0.3], 0x7a3a20, [px, 0.75, pz]); }
  const sqFolk = []; for (let i = 0; i < 14; i++) sqFolk.push(local(kit, sq, [0, 0, 0], TURBANS[i % 6]));
  on(t => sqFolk.forEach((p, i) => { const dirn = i % 2 ? 1 : -1, x = (((i * 3.1 + dirn * t * 1.4) % 22) + 22) % 22 - 11; p.position.set(x, Math.abs(Math.sin(t * 7 + i)) * 0.08, -3.5 - (i % 4) * 1.4); p.rotation.y = dirn > 0 ? 0 : Math.PI; }));
  const gusLook = V3(SQ.x - 1.6, 1.25, SQ.z + 0.69);

  // finale Gus (on the south bastion parapet)
  const gus2 = kit.pigeon(scene, 1.05); gus2.position.set(B0.x, HT + BH + 0.6, B0.z + 1.0); gus2.rotation.y = 0; gus2.visible = false;

  const flock = [0, 1, 2, 3, 4, 5].map(i => { const p = kit.pigeon(scene, 0.8); p.visible = false; return p; });
  on(t => flock.forEach((p, i) => {
    p.visible = t >= T0(19) - 0.1; if (!p.visible) return;
    const a = t * 0.9 + i * 1.05, r = 7 + (i % 3) * 2.5;
    p.position.set(B0.x + Math.sin(a) * r, HT + BH + 3 + Math.sin(t * 1.7 + i) * 1.2 + (i % 2) * 2, B0.z - 6 + Math.cos(a) * r * 0.6);
    p.rotation.y = -a; p.userData.flap(t + i);
  }));
  // ---------------- overlays ----------------
  const LBL = (txt, color = '#ffffff') => { const l = kit.label(scene, txt, [0, -50, 0], 2, { color }); l.visible = false; return l; };
  const L = {
    m76: LBL('76 m', '#ffdd55'), c12: LBL('12TH CENTURY'), sand: LBL('YELLOW SANDSTONE', '#ffe08a'),
    topple: LBL('TOPPLES!', '#ff8a6a'), n99: LBL('99 BASTIONS', '#ffdd55'),
    rain: LBL('≈ 18 cm RAIN / YEAR', '#9fd6ff'), mortar: LBL('NO WATER FOR MORTAR'), drains: LBL('BARELY ANY DRAINS'),
    dry: LBL('DRY STACKED', '#ffe08a'), lime: LBL('OR SET IN LIME'),
    houses: LBL('HOUSES + LANES'), ppl: LBL('2,000–4,000 PEOPLE', '#ffdd55'), living: LBL('A LIVING FORT'),
    jali: LBL('JALI SCREENS', '#ffe08a'), shade: LBL('SHADE + BREEZE', '#9fd6ff'),
    piped: LBL('PIPED WATER', '#9fd6ff'), gal: LBL('50,000 GALLONS / DAY', '#ffdd55'),
    seep: LBL('WASTE WATER SOAKS IN', '#9fd6ff'), clay: LBL('CLAY GOES SOFT'),
    c87: LBL('87 COLLAPSED', '#ff8a6a'), watch: LBL('ENDANGERED WATCH LIST', '#ffdd55'),
    sep: LBL('RAIN ≠ SEWAGE', '#9fd6ff'), less: LBL('LESS WATER', '#ffffff'),
    title: LBL('JAISALMER FORT', '#fff2c8'), sub: LBL('Rajasthan, India', '#ffffff'),
  };
  // [label, t0, t1, y (fraction from top), height fraction]
  const sched = [];
  const show = (l, a, b, y, h = 0.05, x = 0) => sched.push({ l, a, b, y, h, x });
  const bubLecture = kit.bubble(scene, 'Every drop counts!', [0, -50, 0], 1.0); bubLecture.visible = false;
  const bubOk = kit.bubble(scene, '...okay.', [0, -50, 0], 1.0); bubOk.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, -50, 0], 1.0); next.visible = false;

  // ======================= per-sentence beats =======================
  // S1 ridge height
  on(t => {
    const k = prog(t, T0(1) + 0.4, 2.2, ease.out);
    bar.visible = barCap.visible = barBase.visible = t >= T0(1) && t < T0(2);
    bar.scale.y = Math.max(1e-3, HT * k); barCap.position.set(barP.x, HT * k, barP.z);
  });
  show(L.m76, T0(1) + 1.6, T0(2), 0.2, 0.06); show(L.c12, T0(1) + 0.2, T0(2), 0.29, 0.048);
  // S2 ring wall, S3 tilt, S4 bastions
  on(t => {
    ring.wallK = prog(t, T0(2) + 0.2, 2.2, ease.out);
    ring.tilt = t < T0(4) ? prog(t, T0(3) + 0.6, 2.0, ease.in) * 0.55 : 0.55 * (1 - prog(t, T0(4), 0.6, ease.out));
    const tb4 = T0(4) + 0.3;
    ring.basK = i => { const d = Math.min(i, NB - i) / (NB / 2); return prog(t, tb4 + d * 2.0, 0.4, ease.back); };
    ring.sag = prog(t, T0(13) + 0.5, 0.8, ease.in) * 0.35 * (1 - prog(t, T0(15) + 1.6, 1.2, ease.inOut));
    ring.hide0 = t >= T0(13) && t < T0(15) + 3.0;
    layoutRing();
    pushArrows.forEach((a, k) => { a.visible = t >= T0(3) + 0.3 && t < T0(4); a.position.copy(tiltMid).add(V3(0, 1.6 + k * 2.2, 0)).addScaledVector(tiltOut, -4.8 + Math.sin(t * 8 + k) * 0.5); });
  });
  show(L.sand, T0(2) + 0.5, T0(3), 0.22, 0.05);
  show(L.topple, T0(3) + 1.6, T0(4), 0.22, 0.06);
  const W = words || [];
  const TP = T0(8) + 1.9;               // people appear (second half of S8)
  const at = re => (W.find(w => w.s >= 0 && re.test(w.w)) || {}).s;
  show(L.n99, T0(4) + 0.6, T0(5), 0.2, 0.06);
  // S5 rain gauge, dust; S6 pot / no mortar / tiny drain
  on(t => {
    const a = t >= T0(5) && t < T0(7);
    gauge.visible = pot.visible = tub.visible = drainCh.visible = a;
    gWater.scale.y = 0.05 + 0.12 * prog(t, T0(5) + 1.0, 1.5);
    dust.forEach((m, i) => { m.visible = a; const u = ((t * 0.6 + i / dust.length) % 1); m.position.set(-14 + u * 30, HT + 0.4 + (i % 6) * 0.6 + Math.sin(t * 3 + i) * 0.3, 11 + (i % 9) * 1.1); });
    const tk = prog(t, T0(6) + 0.3, 0.4, ease.back); xA.visible = xB.visible = t > T0(6) + 0.3; xA.scale.setScalar(Math.max(1e-3, tk)); xB.scale.setScalar(Math.max(1e-3, tk));
    trickle.forEach((m, i) => { m.visible = t >= T0(6) + 1.2 && t < T0(7); const u = ((t * 0.6 + i / 6) % 1); m.position.set(3, HT + 0.15, 17 + u * 8); });
    potB.rotation.z = Math.sin(t * 4) * 0.05;
  });
  show(L.rain, T0(5) + 1.0, T0(6), 0.2, 0.05);
  show(L.mortar, T0(6) + 0.2, T0(7), 0.18, 0.048); show(L.drains, T0(6) + 1.2, T0(7), 0.27, 0.048);
  // S7 blocks slot together
  on(t => {
    const t0 = T0(7) - 0.1;
    dblocks.forEach(b => {
      const k = prog(t, t0 + b.k * 0.13, 0.45, ease.out);
      b.g.position.copy(b.home).add(V3(0, (1 - k) * 7, (1 - k) * 2.5));
      b.g.rotation.y = (1 - k) * 0.9; b.g.visible = t > t0 + b.k * 0.13 - 0.05 || t > T0(8);
    });
    lime.visible = t > T0(7) + 1.7; lime.scale.x = Math.max(1e-3, prog(t, T0(7) + 1.7, 0.5));
    pins.forEach((m, k) => { const kk = prog(t, T0(7) + 1.0 + k * 0.2, 0.3, ease.in); m.position.set(-4.2 + k * 2.9, 5.5 + (1 - kk) * 4, 0.6); m.visible = t > T0(7) + 0.95 + k * 0.2; });
  });
  show(L.dry, T0(7) + 0.3, T0(8), 0.18, 0.058); show(L.lime, T0(7) + 1.8, T0(8), 0.27, 0.048);
  // S8 houses rise, S9 people
  fort.houseK = (h, t) => prog(t, T0(8) + 0.2 + h.dl * 2.0, 0.5, ease.back);
  on(t => {
    layoutHouses(t);
    const pk = prog(t, T0(8) + 0.8, 1.2, ease.out);
    palace.scale.y = temples.scale.y = Math.max(1e-3, pk); palace.visible = temples.visible = pk > 0.01;
    fortPeople.forEach((f, n) => {
      f.p.visible = t >= TP + f.dl;
      if (!f.p.visible) return;
      const s = ((f.s0 + f.v * (t - TP) + 40) % 80 + 80) % 80 - 40;
      const x = f.alongX ? s : f.lane, z = f.alongX ? f.lane : s * 0.55;
      if (!inWall(x, z, 0.85)) { f.p.visible = false; return; }
      f.p.position.set(x, HT + Math.abs(Math.sin(t * 7 + n)) * 0.08, z); f.p.rotation.y = f.alongX ? (f.v > 0 ? 0 : Math.PI) : (f.v > 0 ? -Math.PI / 2 : Math.PI / 2);
      kit.popScale(f.p, prog(t, TP + f.dl, 0.3, ease.back) * 0.9);
    });
  });
  show(L.houses, T0(8) + 0.6, TP, 0.2, 0.05);
  show(L.ppl, TP + 1.2, T0(9), 0.18, 0.058); show(L.living, TP + 2.0, T0(9), 0.27, 0.048);
  // S10 jali panels slide down, sun rays bounce, breeze passes
  on(t => {
    panels.forEach(p => { const k = prog(t, T0(9) + 0.8 + p.k * 0.12, 0.5, ease.out); p.pg.scale.y = Math.max(1e-3, k); p.pg.visible = k > 0.002 || t > T0(9) + 3; });
    const ra = t >= T0(9) + 1.6 && t < T0(10);
    sunRays.forEach((r, i) => {
      r.visible = ra; if (!ra) return;
      const tgt = V3(HAV.x + (-4.2 + (i % 3) * 4.2), 3.3 + Math.floor(i / 3) * 4.3, HAV.z + 1.6);
      const u = ((t * 1.3 + i * 0.37) % 1);
      const from = tgt.clone().add(V3(6, 7, 6).multiplyScalar(1 - u * 0.6));
      r.position.copy(from); r.lookAt(tgt); r.rotateX(Math.PI / 2); r.scale.y = Math.max(0.01, from.distanceTo(tgt) / 6);
    });
    breeze.forEach((b, i) => {
      b.visible = t >= T0(9) + 2.0 && t < T0(10); if (!b.visible) return;
      const u = ((t * 0.9 + i * 0.137) % 1);
      b.position.set(HAV.x - 6 + (i % 7) * 2, 2.5 + (i % 3) * 4.3, HAV.z + 9 - u * 9.5);
    });
  });
  show(L.jali, T0(9) + 0.9, T0(10), 0.18, 0.058); show(L.shade, T0(9) + 2.0, T0(10), 0.27, 0.048);
  // S11 pipes grow up the hill, S12 tanks + taps
  const pipeK = t => prog(t, T0(10) + 0.1, D(10) - 0.2, ease.linear);
  const pipeTip = t => { const d = pipeK(t) * pl; for (let k = 0; k < pipeSegs.length; k++) { const a = k ? pipeLen[k - 1] : 0; if (d <= pipeLen[k]) return pipePts[k].clone().lerp(pipePts[k + 1], (d - a) / (pipeLen[k] - a)); } return pipePts[pipePts.length - 1].clone(); };
  on(t => {
    const d = pipeK(t) * pl, act = t >= T0(10) && t < T0(13);
    pipeSegs.forEach((m, k) => { const a = k ? pipeLen[k - 1] : 0; kit.growRod(m, act ? clamp((d - a) / (pipeLen[k] - a)) : 0); });
    branchSegs.forEach((m, k) => kit.growRod(m, act ? prog(t, T1(10) - 0.4 + k * 0.08, 0.6) : 0));
    tanks.forEach(tk => { tk.m.visible = act && t > T0(11) + tk.dl * 1.6; if (tk.m.visible) { tk.m.position.set(tk.h.x, tk.h.top + 0.3, tk.h.z); kit.popScale(tk.m, prog(t, T0(11) + tk.dl * 1.6, 0.35, ease.back)); } });
    taps.forEach(({ m, tk }, i) => { m.visible = act && t > T0(11) + 1.5 + tk.dl; if (!m.visible) return; const u = ((t * 2 + i * 0.31) % 1); m.position.set(tk.h.x + 0.9, tk.h.top - u * 2.5, tk.h.z + 0.9); });
  });
  show(L.piped, T0(10) + 0.4, T0(11), 0.2, 0.05);
  show(L.gal, T0(11) + 2.4, T0(12), 0.2, 0.05);
  // S13 x-ray
  on(t => {
    const xr = t >= T0(12) && t < T0(13);
    const want = xr ? 0.22 : 1; rocks.visible = !xr;
    if (hillMat.opacity !== want) { hillMat.opacity = want; hillMat.transparent = want < 1; hillMat.depthWrite = want >= 1; hillMat.needsUpdate = true; }
    stains.forEach(m => { m.visible = xr; if (!xr) return; const k = prog(t, T0(12) + 0.6 + m.userData.dl * 2.2, 1.0, ease.out); m.scale.copy(m.userData.s).multiplyScalar(Math.max(1e-3, k)); });
    seepDrops.forEach(({ m, a, r, ph }) => { m.visible = xr && t > T0(12) + 0.3; if (!m.visible) return; const u = ((t * 1.3 + ph) % 1); const y = HT - u * 14; const pp = hillPt(a, Math.max(0, y), -6 - u * 4); m.position.copy(pp); });
  });
  show(L.seep, T0(12) + 0.8, T0(13), 0.2, 0.05);
  // S14 collapse (and rebuild in S16)
  on(t => {
    const vis = t >= T0(13) && t < T0(15) + 3.0;
    bblocks.forEach(b => {
      b.m.visible = vis; if (!vis) return;
      const t0 = T0(13) + 0.9 + b.dl;
      const k = clamp((t - t0) / 1.1), kb = prog(t, T0(15) + 0.8 + b.dl * 1.5, 1.0, ease.inOut);
      const kk = k * (1 - kb);
      const p = b.home.clone().lerp(b.land, kk); p.y += Math.sin(kk * Math.PI) * 2.0 * (1 - kk * 0.5);
      if (t < t0) p.x += Math.sin(t * 40 + b.a * 9) * 0.05 * prog(t, T0(13), 0.9);
      b.m.position.copy(p); b.m.rotation.set(b.spin.x * kk, b.a + b.spin.y * kk, b.spin.z * kk);
    });
    puffs.forEach(pf => { const k = clamp((t - (T0(13) + 0.9 + pf.dl)) / 1.6); pf.m.visible = k > 0 && k < 1 && t < T0(14); if (!pf.m.visible) return; pf.m.position.copy(pf.land).add(V3(0, 1 + k * 2, 0)); pf.m.scale.setScalar(1 + k * 3); pf.m.material.opacity = 0.6 * (1 - k); });
  });
  show(L.clay, T0(13) + 0.2, T0(14), 0.2, 0.05);
  // S15 map markers
  on(t => {
    const act = t >= T0(14) && t < T0(15);
    markerIdx.forEach((hi, n) => {
      const h = fortHouses[hi], k = act ? prog(t, T0(14) + 0.4 + n * 0.035, 0.3, ease.back) : 0;
      const bob = Math.sin(t * 5 + n) * 0.25;
      _m.compose(V3(h.x, h.top + 0.3 + bob, h.z), _q.identity(), _s.setScalar(Math.max(1e-3, k * 1.3))); pinsM.setMatrixAt(n, _m);
      _m.compose(V3(h.x, h.top + 2.5 * 1.3 * k + bob, h.z), _q.identity(), _s.setScalar(Math.max(1e-3, k * 1.3))); pinHead.setMatrixAt(n, _m);
    });
    pinsM.instanceMatrix.needsUpdate = pinHead.instanceMatrix.needsUpdate = true;
  });
  show(L.c87, T0(14) + 0.9, T0(15), 0.18, 0.055); show(L.watch, T0(14) + 3.4, T0(15), 0.27, 0.048);
  // S16 new lines; taps off
  on(t => { newLines.forEach((m, k) => kit.growRod(m, t >= T0(15) && t < T0(17) ? prog(t, T0(15) + 0.4 + (k % 2) * 0.4, 1.6, ease.out) : 0)); });
  show(L.sep, T0(15) + 0.8, T0(16), 0.18, 0.058); show(L.less, T0(15) + 2.4, T0(16), 0.27, 0.048);
  // S17 Gus lectures the camel, camel drains the trough
  const gT = T0(16);
  on(t => {
    const lect = t >= gT && t < gT + 2.6;
    gus.position.y = 1.25 + (lect ? Math.abs(Math.sin(t * 9)) * 0.12 : 0);
    gus.userData.flap(t, lect && Math.sin(t * 3) > 0.3);
    gus.rotation.z = lect ? Math.sin(t * 7) * 0.08 : 0;
    sign.rotation.z = Math.sin(t * 6) * (lect ? 0.12 : 0.02);
    const dn = prog(t, gT + 2.3, 0.6, ease.inOut) * (1 - prog(t, gT + 4.1, 0.5, ease.out));
    cam1.userData.neck.rotation.z = -dn * 1.15;
    const gulp = clamp((t - (gT + 2.9)) / 1.1);
    tWater.scale.y = Math.max(1e-3, 0.85 * (1 - ease.inOut(gulp)));
    cam1.userData.neck.scale.x = 1 + (gulp > 0 && gulp < 1 ? Math.abs(Math.sin(t * 18)) * 0.12 : 0);
    // Gus leans back and stares at the empty trough
    const stare = prog(t, gT + 4.0, 0.4, ease.back);
    gus.rotation.y = 0.15 + stare * 0.5; gus.scale.setScalar(0.9 * (1 + stare * 0.05));
    cam1.userData.walk(0, false);
  });
  // S18/S19 golden
  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.6));
    gus2.visible = t >= T0(18) + 1.5 || t >= T0(19);
    gus2.userData.flap(t, t < T0(19) + 0.5 && t > T0(19) - 0.3);
    gus2.position.y = HT + BH + 0.6 + (t > T0(19) + 0.5 ? Math.abs(Math.sin(t * 2.2)) * 0.06 : 0);
  });
  show(L.title, T0(18) + 0.3, 1e9, 0.17, 0.06); show(L.sub, T0(18) + 0.6, T0(19), 0.25, 0.038);

  // ======================= shots =======================
  const post = (t, cam) => {
    for (const s of sched) {
      const v = t >= s.a && t < s.b && (s.l !== L.title || t < T0(19));
      s.l.visible = v; if (!v) continue;
      s.l.userData.popK = prog(t, s.a, 0.4, ease.back);
      hud(s.l, cam, s.x, fromTop(s.y), s.h);
    }
    // bubbles near Gus in the camel gag (Gus sits high in frame; bubbles above him)
    const head = new THREE.Vector3();
    gus.updateMatrixWorld(); gus.localToWorld(head.set(0.7, 1.35, 0));
    const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), rt = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    bubLecture.visible = t >= gT + 0.3 && t < gT + 2.5; if (bubLecture.visible) { bubLecture.position.copy(head).addScaledVector(up, 0.25).addScaledVector(rt, -0.3); kit.popScale(bubLecture, prog(t, gT + 0.3, 0.35, ease.back)); }
    bubOk.visible = t >= gT + 4.2 && t < T0(17); if (bubOk.visible) { bubOk.position.copy(head).addScaledVector(up, 0.25).addScaledVector(rt, -0.3); kit.popScale(bubOk, prog(t, gT + 4.2, 0.35, ease.back)); }
    next.visible = t >= T0(19) + 0.4;
    if (next.visible) { gus2.updateMatrixWorld(); const h2 = new THREE.Vector3(); gus2.localToWorld(h2.set(0.6, 0.55, 0)); next.position.copy(h2).addScaledVector(rt, 1.1).addScaledVector(up, -0.35); kit.popScale(next, prog(t, T0(19) + 0.4, 0.35, ease.back)); }
  };
  const dir = withFollow(new Director(camera, { push: 0.14, drift: 0.2 }), post);
  // S0 hook: fast low track along the busy town street, swinging up to the bare hill
  dir.follow(0, (t, u) => {
    const x = lerp(-175, -62, u);
    const sw = ease.inOut(clamp((u - 0.55) / 0.45));
    const pos = V3(x, lerp(2.0, 9, sw), lerp(93.5, 97, sw));
    const look = V3(x + 7, 3.2, 86).lerp(V3(0, 16, 0), sw);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  dir.add({ t0: T0(1), from: { pos: [barP.x + 46, 13, barP.z + 44], look: [barP.x - 6, 8, barP.z - 8] }, to: { pos: [barP.x + 36, 30, barP.z + 36], look: [barP.x - 8, 17, barP.z - 10] }, push: 0.05, drift: 0.12 })
    .add({ t0: T0(2), orbit: { center: [0, HT, 2], radius: 40, radius2: 35, height: 8, height2: 4, a0: 1.0, a1: -0.3, lookY: 2 }, push: 0, drift: 0 })
    .add({ t0: T0(3), from: { pos: tiltMid.clone().addScaledVector(seg[6].dir, 22).addScaledVector(tiltOut, 5).add(V3(0, 3, 0)).toArray(), look: tiltMid.clone().addScaledVector(seg[6].dir, 4).add(V3(0, 3, 0)).toArray() }, to: { pos: tiltMid.clone().addScaledVector(seg[6].dir, 6).addScaledVector(tiltOut, 8).add(V3(0, 2.0, 0)).toArray(), look: tiltMid.clone().addScaledVector(seg[6].dir, -3).addScaledVector(tiltOut, 1).add(V3(0, 3.5, 0)).toArray() }, push: 0.05, drift: 0.2, ease: ease.linear })
    .add({ t0: T0(4), orbit: { center: [0, HT, 0], radius: 62, radius2: 52, height: 24, height2: 30, a0: -0.25, a1: 0.9, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(5), from: { pos: [-9, HT + 3.0, 25], look: [3, HT + 2.6, 17] }, to: { pos: [12, HT + 3.8, 23], look: [3, HT + 1.8, 16.5] }, push: 0.12, drift: 0.25, ease: ease.linear })
    .add({ t0: T0(7), orbit: { center: [DIO.x - 1, 3, DIO.z], radius: 16, radius2: 13, height: 4, height2: 3, a0: -0.35, a1: 0.45, lookY: -0.4 }, push: 0, drift: 0 })
    .add({ t0: T0(8), from: { pos: [30, HT + 16, 44], look: [0, HT + 1, 4] }, to: { pos: [14, HT + 12, 27], look: [-4, HT + 1, -2] }, drift: 0.18 })
    .add({ t0: T0(9), from: { pos: [HAV.x + 9, 3.5, HAV.z + 9], look: [HAV.x, 6.5, HAV.z] }, to: { pos: [HAV.x + 4, 6.5, HAV.z + 8], look: [HAV.x - 1, 7.5, HAV.z] }, push: 0.06, drift: 0.12 });
  // S11-S12: chase the pipe tip up the slope, then sweep over the roofs
  dir.follow(T0(10), (t) => {
    if (t < T0(11)) {
      const tip = pipeTip(t);
      const pos = tip.clone().add(V3(9, 4, 11));
      return { pos: pos.toArray(), look: tip.clone().add(V3(0, 1, 0)).toArray() };
    }
    const u = clamp((t - T0(11)) / D(11)), k = ease.cruise(u);
    const pos = V3(lerp(8, -10, k), HT + lerp(10, 7, k), lerp(26, 14, k));
    const look = V3(lerp(-2, -10, k), HT + 2, lerp(2, -6, k));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  dir.add({ t0: T0(12), from: { pos: [38, 16, 66], look: [4, 12, 22] }, to: { pos: [-14, 13, 62], look: [-2, 12.5, 22] }, push: 0.05, drift: 0.1, ease: ease.linear })
    .add({ t0: T0(13), from: { pos: [B0.x + 13, HT - 1, B0.z + 15], look: [B0.x, HT + 2, B0.z + 2] }, to: { pos: [B0.x + 8, HT - 4, B0.z + 17], look: [B0.x, HT - 1, B0.z + 6] }, push: 0.06, drift: 0.12 })
    .add({ t0: T0(14), orbit: { center: [0, HT, 0], radius: 26, radius2: 18, height: 115, height2: 92, a0: 0.15, a1: 0.75, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(15), from: { pos: [-22, HT + 17, 36], look: [-2, HT, -1] }, to: { pos: [-8, HT + 13, 28], look: [0, HT, -2] }, drift: 0.15 })
    .add({ t0: T0(16), from: { pos: [SQ.x + 0.2, 4.0, SQ.z + 7.4], look: [SQ.x + 1.2, 0.4, SQ.z + 0.5] }, to: { pos: [SQ.x + 2.2, 3.4, SQ.z + 6.4], look: [SQ.x + 1.5, 0.5, SQ.z + 0.5] }, push: 0, drift: 0.12, ease: ease.linear })
;
  // S17-S18: golden hour — rise past the south bastions and pull back to the hero view (one continuous shot)
  dir.follow(T0(17), (t, u) => {
    const k = ease.inOut(u), C = V3(0, HT * 0.7, 0);
    const a = lerp(0.2, 1.05, u), r = lerp(36, 120, k);
    const pos = V3(Math.sin(a) * r * 1.15, lerp(11, 50, k), Math.cos(a) * r + lerp(2, 0, k));
    const look = V3(B0.x, HT + 3, B0.z).lerp(C.clone().add(V3(0, 9, 0)), ease.smooth(clamp(u * 1.6)));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S20 final: push toward Gus on the south bastion; Gus low in frame, below the caption band
  dir.follow(T0(19), (t, u) => {
    const g = V3(B0.x, HT + BH + 1.25, B0.z + 1.0);
    const d = lerp(9.0, 7.8, ease.cruise(u));
    const ang = lerp(0.85, 0.2, ease.cruise(u));
    const v = V3(Math.sin(ang), 0.16, Math.cos(ang)).normalize();
    const pos = g.clone().addScaledVector(v, d);
    const look = g.clone().add(V3(0, 0.33 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  const pn = [at(/^76/) ?? T0(1) + 1.6, T0(3) + 1.6, at(/^99|^ninety/) ?? T0(4) + 0.6, at(/^18|^eighteen/) ?? T0(5) + 1.5, T0(7) + 0.3, at(/^2,?000|^two$/) ?? TP + 1.2,
    T0(9) + 0.9, T0(10) + 0.4, at(/^50,?000|^fifty/) ?? T0(11) + 2.4, T0(13) + 0.9, at(/^87|^eighty/) ?? T0(14) + 0.9, T0(15) + 0.8, gT + 3.0, T0(18) + 0.3];
  dir.punch(pn.filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const s of sched) sfx.push({ t: s.a, type: 'pop' });
  sfx.push({ t: gT + 0.3, type: 'pop' }, { t: gT + 4.2, type: 'pop' }, { t: T0(19) + 0.4, type: 'pop' });
  sfx.push({ t: T0(13) + 1.6, type: 'thud' }, { t: T0(7) + 1.0, type: 'thud' }, { t: T0(4) + 2.4, type: 'ding' }, { t: T0(15) + 2.0, type: 'ding' }, { t: gT + 3.0, type: 'thud' });

  layoutRing(); layoutHouses(0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`jaisalmer-fort: ${town.boxes.length} town houses, ${fortHouses.length} fort houses, ${NB} bastions`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

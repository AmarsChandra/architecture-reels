// Golden Bridge (Ba Na Hills, near Da Nang): scene + shot list. One block per script sentence.
import { withFollow, withGuards, cloudTexture, taper } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 220; scene.fog.far = 850;

  // ---------------- geometry of the site ----------------
  const DY = 45, R = 65, ZC = -20, AMAX = 1.15, LEN = 2 * R * AMAX;   // deck height, curve radius, centre z
  const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  function ground(x, z) {
    const dz = z - ZC, d = Math.hypot(x, dz), a = Math.abs(Math.atan2(x, dz));
    const base = DY + 20 - 0.75 * d;
    const behind = 0.55 * Math.max(0, -dz - 10);
    const endL = 30 * smooth((a - (AMAX - 0.4)) / 0.5) * clamp(1 - (d - R - 5) / 40);
    const noise = 3 * Math.sin(x * 0.05) * Math.cos(z * 0.045) + 1.5 * Math.sin(x * 0.13 + z * 0.11);
    let g = Math.max(base + behind + endL + noise, -25 + 2 * Math.sin(x * 0.02) + 2 * Math.cos(z * 0.017));
    // rocky spur under the hands, so the forearms rise out of the slope just below the deck
    const px = x - SP0.x, pz = z - SP0.z, k = clamp((px * SPd.x + pz * SPd.z) / SPl);
    const ds = Math.hypot(x - (SP0.x + SPd.x * SPl * k), z - (SP0.z + SPd.z * SPl * k));
    return Math.max(g, DY - 15 - 0.9 * ds + noise * 0.5);
  }
  // deck centreline: s in [-1, 1]; m = 0 straight (tangent at apex), 1 = curved along the contour
  const deckPos = (s, m = 1) => {
    const a = s * AMAX;
    const cx = R * Math.sin(a), cz = ZC + R * Math.cos(a), sx = s * AMAX * R, sz = ZC + R;
    return V3(lerp(sx, cx, m), DY, lerp(sz, cz, m));
  };
  const deckTan = (s, m = 1) => deckPos(s + 0.002, m).sub(deckPos(s - 0.002, m)).normalize();
  const outward = (s, m = 1) => { const t = deckTan(s, m); return V3(-t.z, 0, t.x); };   // horizontal, away from the hill
  const SP0 = deckPos(-0.125).addScaledVector(outward(-0.125), 12), SP1 = deckPos(0.125).addScaledVector(outward(0.125), 12);
  const SPl = SP0.distanceTo(SP1), SPd = SP1.clone().sub(SP0).normalize();
  // check direction: at s=0 tangent=(1,0,0) -> outward=(0,0,1) = +z, away from the hill. ok.

  // ---------------- terrain ----------------
  {
    const SZ = 1000, SEG = 170;
    const g = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG).toNonIndexed(); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = [], c = new THREE.Color(), rc = rng(9);
    for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i) + 0) );
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const ny = (n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3, y = p.getY(i);
      if (ny < 0.72) c.set(0x8d8b7f).offsetHSL(0, 0, (rc() - 0.5) * 0.05);
      else c.set([0x5b8c46, 0x679a4e, 0x507f3f][Math.floor(rc() * 3)]).offsetHSL(0, 0, y < -20 ? 0.04 : 0);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    m.receiveShadow = true; scene.add(m);
  }
  // distant mountains
  {
    const rm = rng(21), mm = kit.mat(0x7f9c8a, { roughness: 1 });
    for (let k = 0; k < 26; k++) {
      const a = -1.9 + rm() * 3.8 + Math.PI, r = 520 + rm() * 300, h = 140 + rm() * 220;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(160 + rm() * 120, h, 6), mm);
      cone.position.set(Math.sin(a) * r, h / 2 - 30, ZC + Math.cos(a) * r); cone.rotation.y = rm() * 3; scene.add(cone);
    }
  }

  // ---------------- truck road (S3 cutaway) ----------------
  const road = [];
  {
    let z = -48; const legs = 6;
    for (let L = 0; L < legs; L++) {
      const xa = L % 2 ? 150 : 70, xb = L % 2 ? 70 : 150;
      for (let k = 0; k <= 40; k++) { const x = lerp(xa, xb, k / 40); road.push(V3(x, 0, z - (k / 40) * 4)); }
      const zz = z - 4;
      for (let k = 1; k <= 8; k++) { const ang = (k / 8) * Math.PI; road.push(V3(xb + (L % 2 ? -1 : 1) * Math.sin(ang) * 7, 0, zz - (1 - Math.cos(ang)) * 7)); }
      z = zz - 14;
    }
    road.forEach(p => (p.y = ground(p.x, p.z) + 0.25));
    const rm = kit.mat(0x9b8f7c);
    for (let k = 0; k < road.length - 1; k++) {
      const a = road[k], b = road[k + 1], mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, len + 0.6), rm); seg.receiveShadow = true;
      seg.position.copy(mid); seg.lookAt(b); scene.add(seg);
    }
  }
  const roadDist = (x, z) => { let m = 1e9; for (let k = 0; k < road.length; k += 2) m = Math.min(m, Math.hypot(road[k].x - x, road[k].z - z)); return m; };
  const truck = new THREE.Group(); scene.add(truck);
  kit.box(truck, [2.6, 2.6, 2.4], 0xe8b04a, [2.6, 0.6, 0]); kit.box(truck, [1.0, 1.2, 2.3], 0x2d3a46, [3.4, 1.8, 0]);
  kit.box(truck, [5.6, 3.0, 2.5], 0xd9d4cb, [-1.6, 0.7, 0]);
  for (const [dx, dz] of [[2.8, 1.2], [-0.4, 1.2], [-3.2, 1.2], [2.8, -1.2], [-0.4, -1.2], [-3.2, -1.2]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.6, dz); truck.add(w);
  }
  const roadAt = u => { const f = clamp(u) * (road.length - 1), k = Math.min(road.length - 2, Math.floor(f)); return [road[k].clone().lerp(road[k + 1], f - k), road[k], road[k + 1]]; };
  const truck2 = new THREE.Group(); scene.add(truck2);
  kit.box(truck2, [9, 1.0, 2.6], 0x6c7178, [0, 0.6, 0]); kit.box(truck2, [2.2, 2.3, 2.6], 0xe86a5c, [3.6, 1.6, 0]);
  const crBoom = kit.box(truck2, [10, 0.9, 0.9], 0xf2b632, [-0.5, 2.4, 0]);
  const warnRoad = kit.label(scene, '!', [0, 0, 0], 2.6, { color: '#ff4a2e', stroke: '#ffffff' }); warnRoad.visible = false;

  // ---------------- cable car ----------------
  const stTan = deckTan(-1), stPos = deckPos(-1).add(stTan.clone().multiplyScalar(-10));
  stPos.y = ground(stPos.x, stPos.z);
  const station = new THREE.Group(); station.position.copy(stPos); station.rotation.y = Math.atan2(-stTan.z, stTan.x); scene.add(station);
  kit.box(station, [14, 7, 12], 0xe9e2d4, [0, -2, 0]); kit.box(station, [16, 1, 14], 0x9c5a3c, [0, 5, 0]);
  const cabS = stPos.clone().add(V3(0, 9, 0)), cabE = V3(-430, 18, 400);
  const cdir = cabE.clone().sub(cabS).normalize(), cside = V3(-cdir.z, 0, cdir.x).normalize();
  const lines = [-3.2, 3.2].map(o => [cabS.clone().addScaledVector(cside, o), cabE.clone().addScaledVector(cside, o)]);
  lines.forEach(([a, b]) => kit.rod(scene, a.toArray(), b.toArray(), 0.12, 0x333333));
  for (const u of [0.3, 0.62]) {
    const p = cabS.clone().lerp(cabE, u), gy = ground(p.x, p.z);
    kit.rod(scene, [p.x, gy - 2, p.z], [p.x, p.y + 0.6, p.z], 0.9, 0x8e959c, { shadow: true });
    kit.rod(scene, p.clone().addScaledVector(cside, -4.5).toArray(), p.clone().addScaledVector(cside, 4.5).toArray(), 0.5, 0x8e959c);
  }
  const gond = [];
  for (let L = 0; L < 2; L++) for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.4, 2.3, 2.2], [0xe8402f, 0xf4f1ea, 0x4f8fd6][n % 3], [0, -4.6, 0]);
    kit.box(g, [2.45, 0.8, 2.25], 0x2d3a46, [0, -3.5, 0]);
    kit.box(g, [0.15, 2.6, 0.15], 0x333333, [0, -2.6, 0]);
    gond.push({ g, L, u0: n / 16 });
  }
  on(t => gond.forEach(q => {
    const u = ((q.u0 + (q.L ? 1 : -1) * t * 0.016) % 1 + 1) % 1;
    const [a, b] = lines[q.L]; q.g.position.copy(a).lerp(b, u); q.g.rotation.y = Math.atan2(-cdir.z, cdir.x);
  }));

  // gardens at the far end
  const gaPos = deckPos(1).add(deckTan(1).multiplyScalar(14)); gaPos.y = ground(gaPos.x, gaPos.z);
  {
    const rg = rng(4), fl = [0xe86a5c, 0xf2c14e, 0xd77fc2, 0xffffff];
    for (let k = 0; k < 22; k++) {
      const x = gaPos.x + (rg() - 0.5) * 34, z = gaPos.z + (rg() - 0.5) * 30;
      kit.box(scene, [4, 0.6, 4], fl[k % 4], [x, ground(x, z) - 0.1, z]);
    }
    const pav = new THREE.Group(); pav.position.copy(gaPos); scene.add(pav);
    kit.box(pav, [8, 5, 8], 0xf4f1ea, [0, -1, 0]); kit.box(pav, [10, 1, 10], 0x9c5a3c, [0, 4, 0]);
    kit.crowd(scene, 14, [gaPos.x - 12, gaPos.z - 10, gaPos.x + 12, gaPos.z + 10], gaPos.y, 3).forEach(pp => (pp.position.y = ground(pp.position.x, pp.position.z)));
  }

  // ---------------- deck ----------------
  const NSEG = 72, SEGL = LEN / NSEG, BINS = 12;
  const deckMats = [], railMats = [];
  for (let b = 0; b < BINS; b++) {
    deckMats.push(kit.mat(0xb9ab95, { unique: true }));
    railMats.push(kit.mat(0x9aa1a8, { unique: true, metalness: 0.3, roughness: 0.5, emissive: 0xffb000, emissiveIntensity: 0 }));
  }
  const gGeo = new THREE.BoxGeometry(SEGL + 0.05, 0.45, 5), gird = new THREE.BoxGeometry(SEGL + 0.05, 1.1, 2.6);
  const postGeo = new THREE.BoxGeometry(0.14, 1.15, 0.14), railGeo = new THREE.BoxGeometry(SEGL + 0.05, 0.16, 0.16);
  const girdMat = kit.mat(0x6f7378);
  const segs = [];
  for (let k = 0; k < NSEG; k++) {
    const g = new THREE.Group(); scene.add(g);
    const b = Math.floor(k / NSEG * BINS);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    add(gGeo, deckMats[b], 0, -0.22, 0); add(gird, girdMat, 0, -1.0, 0);
    for (const z of [-2.4, 2.4]) { add(postGeo, railMats[b], 0, 0.57, z); add(railGeo, railMats[b], 0, 1.12, z); add(railGeo, railMats[b], 0, 0.6, z); }
    segs.push({ g, s: -1 + (k + 0.5) * 2 / NSEG });
  }
  // abutments at the ends
  for (const s of [-1, 1]) { const p = deckPos(s); kit.box(scene, [7, DY - ground(p.x, p.z) + 3, 7], 0x8d8b7f, [p.x, ground(p.x, p.z) - 3, p.z]).position.y -= 0.6; }
  // ghost path (hook)
  const ghost = [], ghostMat = kit.mat(0xffd36b, { unique: true, emissive: 0xffc23a, emissiveIntensity: 1.2 });
  for (let k = 0; k < NSEG; k += 2) { const s = -1 + (k + 0.5) * 2 / NSEG, p = deckPos(s), tn = deckTan(s); const m = kit.box(scene, [2.2, 1.1, 1.1], 0, [p.x, DY, p.z], { material: ghostMat, center: true }); m.rotation.y = Math.atan2(-tn.z, tn.x); ghost.push(m); }

  // ---------------- hands ----------------
  const HS = [-0.125, 0.125], HSC = 1.3;
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8f8c86, roughness: 0.95, flatShading: true, transparent: true });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0 });
  const skelMat = kit.mat(0xe8742f, { unique: true, emissive: 0xe8742f, emissiveIntensity: 0.25, roughness: 0.5 });
  const mossMat = kit.mat(0x5d8f3a, { roughness: 1 });
  const crackMat = kit.mat(0x3f3c38);
  const hands = HS.map((s0, hi) => {
    const grp = new THREE.Group(); grp.scale.setScalar(HSC); scene.add(grp);
    const zs = hi === 0 ? 1 : -1;         // mirror: thumbs point away from each other
    const skin = [], wire = [], skel = [], moss = [], cracks = [], bones = [];
    const addBone = (a, b, r) => {
      const A = V3(...a), B = V3(...b), len = A.distanceTo(B);
      const geo = new THREE.CapsuleGeometry(r, Math.max(0.01, len), 2, 7);
      const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize());
      const mid = A.clone().add(B).multiplyScalar(0.5);
      const m = new THREE.Mesh(geo, skinMat); m.position.copy(mid); m.quaternion.copy(q); m.castShadow = m.receiveShadow = true; grp.add(m); skin.push(m);
      const w = new THREE.Mesh(geo, wireMat); w.position.copy(mid); w.quaternion.copy(q); w.scale.setScalar(1.04); grp.add(w); wire.push(w);
      const rod = kit.rod(grp, a, b, Math.max(0.09, r * 0.12), 0, { material: skelMat }); skel.push(rod);
      for (const f of [0.25, 0.75]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, Math.max(0.06, r * 0.08), 4, 10), skelMat);
        ring.position.copy(A.clone().lerp(B, f)); ring.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI / 2));
        grp.add(ring); skel.push(ring);
      }
      bones.push({ A, B, r });
    };
    const chain = (start, dirs, r) => {
      let p = V3(...start); const pts = [p.clone()];
      dirs.forEach(([ang, len], k) => { const q = p.clone().add(V3(Math.cos(ang) * len, Math.sin(ang) * len, 0)); addBone(p.toArray(), q.toArray(), r * (1 - k * 0.1)); p = q; pts.push(q.clone()); });
      return pts;
    };
    const dg = Math.PI / 180;
    // palm (flattened ellipsoid) under the deck
    const palmGeo = new THREE.SphereGeometry(1, 9, 6);
    const palm = new THREE.Mesh(palmGeo, skinMat); palm.scale.set(6.2, 1.5, 4.6); palm.position.set(0.5, -2.7, 0); palm.castShadow = palm.receiveShadow = true; grp.add(palm); skin.push(palm);
    const palmW = new THREE.Mesh(palmGeo, wireMat); palmW.scale.set(6.4, 1.6, 4.8); palmW.position.copy(palm.position); grp.add(palmW); wire.push(palmW);
    bones.push({ A: V3(-4, -2.7, 0), B: V3(5, -2.7, 0), r: 1.4 });
    // fingers on the inner (hill) side, curling up past the deck edge
    const fz = [-3.15, -1.05, 1.05, 3.1], fr = [0.85, 1.0, 1.0, 0.9], fl = [0.85, 1.0, 1.08, 0.95];
    fz.forEach((z, k) => chain([-4.9, -2.5, z * zs], [[165 * dg, 3.2 * fl[k]], [112 * dg, 2.9 * fl[k]], [72 * dg, 2.3 * fl[k]]], fr[k]));
    // metacarpal frame lines
    fz.forEach(z => { const r = kit.rod(grp, [4.5, -2.8, z * zs * 0.6], [-4.9, -2.5, z * zs], 0.14, 0, { material: skelMat }); skel.push(r); });
    // thumb on the outer side
    const th = chain([5.6, -2.4, 3.4 * zs], [[30 * dg, 3.0], [78 * dg, 2.7], [112 * dg, 2.1]], 1.15);
    const thumbTip = th[th.length - 1].clone().add(V3(0, 0.95, 0));
    // forearm down to the ground (set below once the hand is placed)
    const P = deckPos(s0), out = outward(s0);
    const baseW = P.clone().addScaledVector(out, 13 * HSC); const gy = (ground(baseW.x, baseW.z) - 3 - DY) / HSC;
    const arm = taper(grp, [13, gy, 0], [3.2, -3.6, 0], 2.7, 2.2, skinMat, 9); skin.push(arm);
    const armW = taper(grp, [13, gy, 0], [3.2, -3.6, 0], 2.85, 2.35, wireMat, 9); armW.material = wireMat; wire.push(armW);
    bones.push({ A: V3(13, gy + 3, 0), B: V3(3.2, -3.6, 0), r: 2.4 });
    for (const [dy, dz] of [[1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]]) skel.push(kit.rod(grp, [13 + dy * 0.3, gy, dz], [3.2 + dy * 0.3, -3.6 + dy * 0.4, dz * 0.7], 0.16, 0, { material: skelMat }));
    for (let k = 1; k < 8; k++) {
      const p = V3(13, gy, 0).lerp(V3(3.2, -3.6, 0), k / 8), rr = lerp(2.7, 2.2, k / 8) * 0.9;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.14, 4, 12), skelMat); ring.position.copy(p);
      ring.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(3.2 - 13, -3.6 - gy, 0).normalize()); grp.add(ring); skel.push(ring);
    }
    // moss blobs and painted cracks on the surface
    const rmo = rng(31 + hi);
    for (let k = 0; k < 70; k++) {
      const bn = bones[Math.floor(rmo() * bones.length)], p = bn.A.clone().lerp(bn.B, rmo());
      const ax = bn.B.clone().sub(bn.A).normalize(); let n = V3(rmo() - 0.5, rmo() * 0.8 + 0.2, rmo() - 0.5); n.addScaledVector(ax, -n.dot(ax)).normalize();
      const rad = bn === bones[bones.length - 1] ? 2.3 : (bn.r === 1.4 ? 1.2 : bn.r * 0.92);
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + rmo() * 0.5, 0), mossMat);
      blob.position.copy(p).addScaledVector(n, rad); blob.scale.set(1, 0.45, 1); blob.quaternion.setFromUnitVectors(V3(0, 1, 0), n);
      blob.visible = false; grp.add(blob); moss.push({ m: blob, at: rmo() });
    }
    for (let k = 0; k < 14; k++) {
      const bn = bones[Math.floor(rmo() * bones.length)], p = bn.A.clone().lerp(bn.B, 0.2 + rmo() * 0.6);
      const ax = bn.B.clone().sub(bn.A).normalize(); let n = V3(rmo() - 0.5, 1, rmo() - 0.5); n.addScaledVector(ax, -n.dot(ax)).normalize();
      const rad = bn === bones[bones.length - 1] ? 2.35 : (bn.r === 1.4 ? 1.3 : bn.r * 0.97);
      const a = p.clone().addScaledVector(n, rad), b = a.clone().add(V3(rmo() - 0.5, rmo() - 0.5, rmo() - 0.5).multiplyScalar(2.4));
      const c = kit.rod(grp, a.toArray(), b.toArray(), 0.09, 0, { material: crackMat }); c.visible = false; cracks.push(c);
    }
    return { grp, s0, zs, skin, wire, skel, moss, cracks, thumbTip, palmTop: V3(0.5, -1.2, 0) };
  });
  const placeHand = (h, m, sink = 0, tilt = 0) => {
    const P = deckPos(h.s0, m), o = outward(h.s0, m);
    h.grp.position.set(P.x, P.y - sink, P.z); h.grp.rotation.set(0, Math.atan2(-o.z, o.x), 0); h.grp.rotateZ(tilt);
  };

  // ---------------- pillars (7 pillars, 8 spans) ----------------
  const pillarMat = kit.mat(0x8e959c, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0, metalness: 0.3, roughness: 0.6 });
  const colGeo = new THREE.CylinderGeometry(0.45, 0.65, 1, 8); colGeo.translate(0, -0.5, 0);
  const pillars = [];
  for (let i = 0; i < 7; i++) {
    const s = -1 + (i + 1) * 2 / 8, g = new THREE.Group(); scene.add(g);
    const mat = pillarMat.clone();
    const col = new THREE.Mesh(colGeo, mat); col.position.y = -6.5; col.castShadow = true; g.add(col);
    kit.rod(g, [0, -6.5, 0], [2.0, -1.2, 1.4], 0.32, 0, { material: mat, shadow: true });
    kit.rod(g, [0, -6.5, 0], [-2.0, -1.2, 1.4], 0.32, 0, { material: mat, shadow: true });
    kit.rod(g, [0, -6.5, 0], [0, -1.2, -1.6], 0.32, 0, { material: mat, shadow: true });
    kit.box(g, [5, 0.5, 5.4], 0, [0, -1.6, 0], { material: mat });
    pillars.push({ g, s, col, mat });
  }

  // ---------------- people, Gus, labels ----------------
  const walkers = [];
  for (let n = 0; n < 44; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), s0: (n * 0.137) % 2 - 1, v: (n % 2 ? 1 : -1) * (0.008 + (n % 5) * 0.0015), off: ((n * 7) % 9) / 9 * 3.6 - 1.8 });
  const visitor = kit.person(scene, [0, 0, 0], 1.1);
  const workers = [];
  for (let n = 0; n < 6; n++) workers.push(kit.person(scene, [0, 0, 0], 1.05));
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const smear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), kit.mat(0x5d8f3a)); smear.position.set(1.02, 1.17, 0); gus.add(smear); smear.visible = false;

  const L = (txt, h, opt) => { const s = kit.label(scene, txt, [0, 0, 0], h, opt); s.visible = false; return s; };
  const lbAlt = L('1,400 m UP', 9), lbTon = L('HUNDREDS OF TONNES', 4.2, { color: '#ffd2c8' });
  const lbFrame = L('STEEL FRAME', 3.2), lbMesh = L('WIRE MESH', 3.2), lbFibre = L('FIBREGLASS', 3.2), lbPaint = L('PAINTED MOSS', 3.2);
  const lbPill = L('STEEL PILLARS', 5.5), lbSpans = L('7 PILLARS · 8 SPANS', 4.2), lbLen = L('150 m × 5 m', 2.0);
  const lbStiff = L('TOO STIFF', 11, { color: '#ffd2c8' });
  const title = L('GOLDEN BRIDGE', 15), sub = L('Ba Na Hills · near Da Nang', 6.5);
  const bPlastic = kit.bubble(scene, 'Plastic?', [0, 0, 0], 2.6); bPlastic.visible = false;
  const bPaint = kit.bubble(scene, 'Paint?!', [0, 0, 0], 1.1); bPaint.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.2); bNext.visible = false;

  // falling rocks + ground cracks for the weight beat
  const rocks = [], rr = rng(77);
  for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + rr() * 0.9, 0), kit.mat(0x8f8c86)); m.castShadow = true; scene.add(m); m.visible = false; rocks.push({ m, h: k % 2, ph: rr(), sp: rr() }); }
  const gcracks = [];
  HS.forEach((s0, hi) => {
    const P = deckPos(s0), o = outward(s0);
    for (let k = 0; k < 6; k++) {
      const a0 = P.clone().addScaledVector(o, 13 + (rr() - 0.5) * 4), tn = deckTan(s0);
      a0.addScaledVector(tn, (rr() - 0.5) * 8);
      const b0 = a0.clone().addScaledVector(o, 4 + rr() * 6).addScaledVector(tn, (rr() - 0.5) * 6);
      a0.y = ground(a0.x, a0.z) + 0.4; b0.y = ground(b0.x, b0.z) + 0.4;
      const c = kit.rod(scene, a0.toArray(), b0.toArray(), 0.3, 0x2a2622); c.visible = false; gcracks.push(c);
    }
  });

  // trees (instanced), kept clear of the deck, road, buildings and forearms
  {
    const rt = rng(12), list = [];
    const deckPts = []; for (let k = 0; k <= 60; k++) deckPts.push(deckPos(-1 + k / 30));
    const armPts = HS.map(s0 => deckPos(s0).addScaledVector(outward(s0), 11));
    for (let n = 0; n < 20000 && list.length < 7600; n++) {
      const a = (rt() - 0.5) * Math.PI * 2, r = n % 2 ? 20 + Math.sqrt(rt()) * 420 : 40 + rt() * 150;   // denser near the bridge
      const x = Math.sin(a) * r, z = ZC + Math.cos(a) * r, y = ground(x, z), h = 6 + rt() * 7;
      let dmin = 1e9; for (const p of deckPts) dmin = Math.min(dmin, Math.hypot(p.x - x, p.z - z));
      if (dmin < 9 && y + h > DY - 6) continue;
      if (dmin < 3.5) continue;
      if (armPts.some(p => Math.hypot(p.x - x, p.z - z) < 7)) continue;
      if (roadDist(x, z) < 11) continue;
      if (Math.hypot(x - stPos.x, z - stPos.z) < 12 || Math.hypot(x - gaPos.x, z - gaPos.z) < 22) continue;
      list.push([x, y, z, h, rt()]);
    }
    const cg = new THREE.ConeGeometry(1, 1, 6); cg.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), list.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, y, z, h, q], i) => {
      o.position.set(x, y - 1, z); o.scale.set(h * 0.33, h, h * 0.33); o.rotation.y = q * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.set([0x3f7a3a, 0x4d8a3e, 0x2f6a36, 0x5c9944][Math.floor(q * 4)]));
    });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }

  // clouds
  const ctex = cloudTexture(), clouds = [], rcl = rng(55);
  for (let k = 0; k < 46; k++) {
    const m = new THREE.SpriteMaterial({ map: ctex, transparent: true, depthWrite: false, opacity: 0.4, color: 0xffffff });
    const sp = new THREE.Sprite(m); const sz = 25 + rcl() * 40; sp.scale.set(sz * 1.6, sz, 1); scene.add(sp);
    clouds.push({ sp, x0: rcl() * 520 - 260, y: DY - 18 + rcl() * 40, z: ZC + 20 + rcl() * 160, v: 4 + rcl() * 5, near: k < 18 });
  }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const dpt = (s, m, out = 0, up = 0) => deckPos(s, m).addScaledVector(outward(s, m), out).add(V3(0, up, 0));
  const setCol = (mat, hex) => mat.color.setHex(hex);
  const cA = new THREE.Color(), cB = new THREE.Color();
  const mixCol = (mat, a, b, k) => mat.color.copy(cA.setHex(a).lerp(cB.setHex(b), clamp(k)));
  const H2 = hands[1], H1 = hands[0];
  placeHand(H1, 1); placeHand(H2, 1); scene.updateMatrixWorld(true);
  const thumbW = H2.grp.localToWorld(H2.thumbTip.clone());
  const thumbW1 = H1.grp.localToWorld(H1.thumbTip.clone());
  sun.target.position.set(0, 20, 20); sun.position.set(140, 230, 180);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    // deck morph (S11: snap straight, then bend along the contour)
    const m = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 1.2, 2.4, ease.inOut) : 1;
    // S1 hands rise, deck drops on
    const rise = prog(t, T0(1) + 0.1, 1.6, ease.out);
    const handsOn = t >= T0(1) || t >= 0.8;
    const sinkK = t >= T0(2) && t < T0(4) ? prog(t, T0(2) + 0.6, 2.6, ease.inOut) : 0;
    hands.forEach((h, hi) => {
      h.grp.visible = handsOn;
      placeHand(h, m, (t < T0(1) ? 0 : (1 - rise) * 42) + sinkK * 3.5, sinkK * 0.1 * (hi ? 1 : 1));
    });
    const deckDrop = t < T0(1) ? 99 : (1 - prog(t, T0(1) + 1.5, 0.9, ease.in)) * 18;
    const deckOn = t >= T0(1) + 1.45;
    segs.forEach(({ g, s }) => {
      g.visible = deckOn;
      if (!deckOn) return;
      const p = deckPos(s, m), tn = deckTan(s, m);
      let sag = 0; for (const h of HS) sag += Math.exp(-Math.pow((s - h) / 0.3, 2));
      g.position.set(p.x, p.y + deckDrop - sinkK * 3.5 * Math.min(1, sag), p.z); g.rotation.set(0, Math.atan2(-tn.z, tn.x), 0);
    });
    ghost.forEach((gm, k) => { gm.visible = t < T0(1) + 1.6 && t > 0.3 + k * 0.06; ghostMat.emissiveIntensity = 0.9 + 0.5 * Math.sin(t * 6); });

    // hand surfaces through the phases
    const ph = {
      stone: t < T0(4) + 0.6, fadeStone: t >= T0(4) + 0.6 && t < T0(5),
    };
    let skinOp = 1, wireOp = 0, wireCol = 0xffffff, skelK = 0, mossK = 0, crackK = 0;
    if (t < T0(1)) { skinOp = 0; wireOp = prog(t, 0.8, 1.0) * 0.95; }
    else if (t < T0(4) + 0.6) { skinOp = 1; setCol(skinMat, 0x8f8c86); skinMat.roughness = 0.95; skinMat.metalness = 0; }
    else if (t < T0(5)) { const k = prog(t, T0(4) + 0.6, 1.2); skinOp = 1 - k; wireOp = 0.9 * k; }
    else if (t < T0(6)) { skinOp = 0; wireOp = 0.3; skelK = prog(t, T0(5) + 0.2, D(5) * 0.8, ease.out); }
    else if (t < T0(7)) {
      skelK = 1; const km = prog(t, T0(6) + 0.1, 0.9); wireOp = km; wireCol = 0x9aa3ab;
      const kf = prog(t, T0(6) + 2.0, 1.3); skinOp = kf; setCol(skinMat, 0xf3f1ea); skinMat.roughness = 0.25; skinMat.metalness = 0.05;
      if (kf > 0.95) wireOp = 0;
    } else if (t < T0(8)) { skinOp = 1; setCol(skinMat, 0xf3f1ea); skinMat.roughness = 0.22; skinMat.metalness = 0.05; }
    else if (t < T0(9)) {
      skinOp = 1; const k = prog(t, T0(8) + 0.4, 1.4); mixCol(skinMat, 0xf3f1ea, 0x87837a, k); skinMat.roughness = lerp(0.22, 0.95, k);
      mossK = prog(t, T0(8) + 1.0, 2.8, ease.linear); crackK = prog(t, T0(8) + 0.8, 1.5, ease.linear);
    } else if (t < T0(10)) { const k = prog(t, T0(9) + 0.3, 0.6); skinOp = 1 - 0.78 * k; skelK = k > 0.3 ? 1 : 0; mossK = 1 - k; crackK = 1 - k; setCol(skinMat, 0x87837a); }
    else { skinOp = 1; mossK = 1; crackK = 1; setCol(skinMat, 0x87837a); skinMat.roughness = 0.95; skinMat.metalness = 0; }
    skinMat.opacity = skinOp; skinMat.depthWrite = skinOp > 0.5;
    wireMat.opacity = wireOp; wireMat.color.setHex(wireCol);
    hands.forEach(h => {
      h.skin.forEach(o => (o.visible = skinOp > 0.01));
      h.wire.forEach(o => (o.visible = wireOp > 0.01));
      h.skel.forEach((o, k) => { const on = skelK > (k / h.skel.length) * 0.95; o.visible = on && skelK > 0; });
      h.moss.forEach(q => { q.m.visible = mossK > q.at; if (q.m.visible && t < T0(9)) kit.popScale(q.m, clamp((mossK - q.at) * 8)); });
      h.cracks.forEach((c, k) => (c.visible = crackK > k / h.cracks.length));
    });
    skelMat.emissiveIntensity = t >= T0(9) && t < T0(10) ? 0.8 : 0.25;

    // S2 weight: ground cracks + rocks rolling downhill
    gcracks.forEach(c => (c.visible = false));
    rocks.forEach(r => {
      const tt = t - (T0(2) + 1.0 + r.ph * 2.0);
      r.m.visible = t >= T0(2) && t < T0(3) && tt > 0;
      if (!r.m.visible) return;
      const h = hands[r.h], P = deckPos(h.s0), o = outward(h.s0), d = 13 + tt * (6 + r.sp * 6);
      const p = P.clone().addScaledVector(o, d).addScaledVector(deckTan(h.s0), (r.ph - 0.5) * 10);
      r.m.position.set(p.x, ground(p.x, p.z) + 0.7 + Math.abs(Math.sin(tt * 7)) * 1.2, p.z); r.m.rotation.set(tt * 5, tt * 3, 0);
    });
    show(lbTon, t, T0(2) + 1.2, T0(3));
    { const h = hands[1]; const p = h.grp.position; lbTon.position.set(p.x, DY + 12, p.z); }

    // S3 truck crawling up the switchbacks
    {
      const u = 0.16 + (t - T0(3)) * 0.0085 + Math.sin(t * 5) * 0.0006;
      const [p, a, b] = roadAt(u); truck.position.copy(p); truck.rotation.set(Math.sin(t * 9) * 0.04, Math.atan2(-(b.z - a.z), b.x - a.x), Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)));
      const [p2, a2, b2] = roadAt(0.115); truck2.position.copy(p2); truck2.rotation.y = Math.atan2(-(b2.z - a2.z), b2.x - a2.x);
      crBoom.rotation.z = 0.25 + Math.sin(t * 1.3) * 0.08;
      warnRoad.position.copy(p2).add(V3(0, 6.5, 0)); show(warnRoad, t, T0(3) + 1.6, T0(4));
    }

    // labels for the hand build
    const hp1 = H1.grp.position, hp2 = H2.grp.position;
    lbFrame.position.set(hp1.x, DY + 9, hp1.z); show(lbFrame, t, T0(5) + 0.8, T0(6));
    lbMesh.position.set(hp2.x, DY + 9, hp2.z); show(lbMesh, t, T0(6) + 0.4, T0(6) + 2.0);
    lbFibre.position.set(hp2.x, DY + 9, hp2.z); show(lbFibre, t, T0(6) + 2.1, T0(7));
    lbPaint.position.set(hp1.x, DY + 9, hp1.z); show(lbPaint, t, T0(8) + 1.4, T0(9));
    // workers on the forearm during the build
    workers.forEach((w, n) => {
      w.visible = t >= T0(5) && t < T0(7);
      const h = hands[n % 2], P = deckPos(h.s0), o = outward(h.s0), tn = deckTan(h.s0);
      const p = P.clone().addScaledVector(o, -3 + (n % 3) * 1.4).addScaledVector(tn, ((n % 3) - 1) * 1.3 + Math.sin(t * 2 + n) * 0.4);
      w.position.set(p.x, DY, p.z);
    });
    // visitor + "Plastic?"
    visitor.visible = t >= T0(6) + 2 && t < T0(8) + 1;
    { const p = dpt(H2.s0 + 0.035, 1, 1.2); visitor.position.set(p.x, DY, p.z); bPlastic.position.set(p.x, DY + 2.4, p.z); show(bPlastic, t, T0(7) + 0.5, T0(8)); }

    // pillars: S9 rise glowing, S10 turn green one by one
    pillars.forEach((pl, i) => {
      const P = deckPos(pl.s, m), tn = deckTan(pl.s, m);
      const gy = ground(P.x, P.z) - 2, L = Math.max(1, P.y - 6.5 - gy);
      const up = prog(t, T0(9) + 0.4 + i * 0.08, 1.0, ease.out);
      pl.g.visible = t >= T0(9) + 0.4;
      pl.g.position.set(P.x, P.y - (1 - up) * (L + 8), P.z); pl.g.rotation.y = Math.atan2(-tn.z, tn.x);
      pl.col.scale.y = L;
      const gk = prog(t, T0(10) + 0.5 + i * 0.4, 0.4);
      pl.mat.color.copy(cA.setHex(0x8e959c).lerp(cB.setHex(0x3f6b3a), gk));
      pl.mat.emissiveIntensity = t < T0(10) ? (t >= T0(9) ? 0.7 + 0.3 * Math.sin(t * 8) : 0) : 0.8 * (1 - gk) * (0.6 + 0.4 * Math.sin(t * 8));
    });
    lbPill.position.copy(deckPos(-0.5)).add(V3(0, 7, 0)); show(lbPill, t, T0(9) + 1.4, T0(10));
    lbSpans.position.copy(deckPos(-0.35)).add(V3(0, 15, 0)); show(lbSpans, t, T0(10) + 1.0, T0(11));
    lbStiff.position.copy(deckPos(0, 0)).add(V3(0, 18, 0)); show(lbStiff, t, T0(11) + 0.3, T0(11) + 1.9);

    // crowd walking the deck from S12
    walkers.forEach(w => {
      w.p.visible = t >= T0(12);
      if (!w.p.visible) return;
      const s = ((w.s0 + w.v * (t - T0(12)) + 1) % 2 + 2) % 2 - 1;
      const p = dpt(clamp(s, -0.98, 0.98), m, w.off); w.p.position.set(p.x, DY + Math.abs(Math.sin(t * 8 + w.off * 3)) * 0.06, p.z);
    });
    lbLen.position.copy(dpt(-0.45, 1, 0, 5)); show(lbLen, t, T0(12) + 0.8, T0(12) + 3.4);

    // S13 gold wave along the rails (stays gold)
    const gw = t - (T0(13) + 0.6);
    for (let b = 0; b < BINS; b++) {
      const k = clamp((gw - b * 0.18) / 0.5);
      railMats[b].color.copy(cA.setHex(0x9aa1a8).lerp(cB.setHex(0xe8b23a), k)); railMats[b].metalness = lerp(0.3, 0.6, k); railMats[b].roughness = lerp(0.5, 0.3, k);
      railMats[b].emissiveIntensity = k > 0 ? 0.25 + 0.5 * Math.max(0, 1 - Math.abs(gw - b * 0.18 - 0.4) * 2) : 0;
      deckMats[b].color.copy(cA.setHex(0xb9ab95).lerp(cB.setHex(0xd6a64a), k));
    }

    // clouds: always drifting; thick in S14
    const thick = t >= T0(14) && t < T0(15) ? 1 : 0;
    clouds.forEach((c, k) => {
      const x = -260 + (((c.x0 + 260) + c.v * t * (thick ? 3 : 1)) % 520 + 520) % 520;
      c.sp.position.set(x, c.y, c.z);
      c.sp.material.opacity = thick ? (c.near ? 0.42 : 0.35) : (t < T0(1) ? 0.1 : 0.2);
      if (thick && c.near) c.sp.position.set(-70 + (((k * 37) + (t - T0(14)) * 22) % 140), DY - 6 + (k % 5) * 3, 22 + (k % 6) * 6);
    });

    // Gus: S15 lands on a thumb and pecks; S16-S17 sits on the other thumb
    let gOn = false; smear.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const k = prog(t, T0(15), 1.3, ease.out), tp = thumbW;
      const o = outward(H2.s0);
      gus.position.set(tp.x + o.x * lerp(18, 0, k) - 10 * (1 - k), tp.y + lerp(10, 0, k), tp.z + o.z * lerp(18, 0, k));
      gus.rotation.set(0, Math.atan2(-(-o.z), -o.x) + 0.6, 0);
      gus.userData.flap(t, k < 0.98);
      const peck = t > T0(15) + 1.6 && t < T0(15) + 2.6 ? Math.max(0, Math.sin((t - T0(15) - 1.6) * Math.PI * 4)) * 0.5 : 0;
      gus.rotation.z = -peck;
      smear.visible = t > T0(15) + 2.2;
      bPaint.position.set(tp.x, tp.y + 1.9, tp.z); show(bPaint, t, T0(15) + 2.4, T0(16));
    } else if (t >= T0(16) + 1.2) {
      gOn = true; const k = prog(t, T0(16) + 1.2, 1.6, ease.out), tp = thumbW1;
      const o = outward(H1.s0);
      gus.position.set(tp.x + o.x * lerp(20, 0, k) + 12 * (1 - k), tp.y + lerp(14, 0, k), tp.z + o.z * lerp(20, 0, k));
      gus.userData.flap(t, k < 0.98); gus.rotation.z = 0;
    }
    gus.visible = gOn;

    // titles
    title.position.copy(deckPos(0.2)).add(V3(0, 26, 0)); show(title, t, T0(16) + 0.6, T0(17));
    sub.position.copy(deckPos(0.2)).add(V3(0, 17, 0)); show(sub, t, T0(16) + 1.1, T0(17));
    lbAlt.position.copy(deckPos(0)).add(V3(0, 16, 0)); show(lbAlt, t, 1.0, T0(1));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const A0 = deckPos(0), h1 = deckPos(H1.s0), h2 = deckPos(H2.s0);
  // occluders for isClear checks on the close shots
  const occ = []; [...hands.map(h => h.grp), ...segs.map(q => q.g)].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const pickClear = (target, cands) => cands.find(c => kit.isClear(occ, c, target, 0.6)) || cands[0];

  // S0: skim low over the forest canopy and climb toward the ghost path and the outline hands
  dir.follow(0, (t, u) => {
    const a = lerp(-0.78, 0.45, u), x = Math.sin(a) * 115, z = ZC + Math.cos(a) * 115;
    const y = ground(x, z) + 16;
    const la = a + 0.08, look = V3(Math.sin(la) * 72, 26, ZC + Math.cos(la) * 72);
    return { pos: [x, y, z], look: look.toArray() };
  });
  dir.add({ t0: T0(1), orbit: { center: [0, 0, 44], radius: 62, radius2: 50, height: 40, height2: 47, a0: 0.95, a1: 0.0, lookY: 38 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 0, 44], radius: 58, radius2: 46, height: 46, height2: 38, a0: -1.0, a1: 0.05, lookY: 34 }, push: 0 });
  // S3: truck from outside, swinging round it as it crawls up the switchbacks
  dir.follow(T0(3), (t, u) => {
    const p = truck.position, a = lerp(-1.4, 0.4, u), d = lerp(21, 14, u);
    return { pos: [p.x + Math.sin(a) * d, p.y + lerp(15, 10, u), p.z + Math.cos(a) * d], look: [p.x - 2, p.y + 1.5, p.z - 4] };
  });
  dir.add({ t0: T0(4), orbit: { center: [0, 0, 44], radius: 44, radius2: 32, height: 54, height2: 48, a0: 1.05, a1: -0.45, lookY: 41 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [h1.x, 0, h1.z], radius: 34, radius2: 26, height: 55, height2: 50, a0: -0.8, a1: 0.35, lookY: 43 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [h2.x, 0, h2.z], radius: 36, radius2: 28, height: 56, height2: 51, a0: 1.05, a1: -0.8, lookY: 43 }, ease: ease.linear, push: 0 })
    .add({ t0: T0(8), orbit: { center: [h1.x, 0, h1.z], radius: 32, radius2: 24, height: 56, height2: 51, a0: 1.25, a1: -0.3, lookY: 44 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 44], radius: 52, radius2: 42, height: 30, height2: 36, a0: -1.05, a1: 0.25, lookY: 36 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, ZC], radius: 112, radius2: 100, height: 46, height2: 40, a0: -1.05, a1: -0.15, lookY: 32 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 20], radius: 150, radius2: 128, height: 120, height2: 100, a0: 0.5, a1: -0.45, lookY: 38 }, push: 0 });
  // S12: walk the deck with the crowd
  dir.follow(T0(12), (t, u) => {
    const s = lerp(-0.8, -0.42, u), p = dpt(s, 1, 4.5, 5.5), look = dpt(s + 0.32, 1, -1, 1.2);
    return { pos: p.toArray(), look: look.toArray() };
  });
  dir.add({ t0: T0(13), orbit: { center: [0, 0, ZC], radius: 104, radius2: 92, height: 58, height2: 52, a0: 0.95, a1: -0.45, lookY: 40 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, ZC], radius: 98, radius2: 88, height: 51, height2: 47, a0: 0.55, a1: -0.3, lookY: 43 }, push: 0 });
  // S15: Gus on the thumb, close, swinging round from outside
  dir.follow(T0(15), (t, u) => {
    const o = outward(H2.s0), tn = deckTan(H2.s0), tp = thumbW;
    const d = lerp(11, 7, u), w = lerp(0.85, -0.15, u);
    const p = tp.clone().addScaledVector(o, d * Math.cos(w)).addScaledVector(tn, d * Math.sin(w)).add(V3(0, d * 0.22, 0));
    gus.rotation.y = Math.atan2(-(p.z - gus.position.z), p.x - gus.position.x) - 0.7;
    return { pos: p.toArray(), look: tp.clone().add(V3(0, 0.9, 0)).toArray() };
  });
  dir.add({ t0: T0(16), orbit: { center: [0, 0, 30], radius: 135, radius2: 100, height: 76, height2: 60, a0: -0.95, a1: -0.3, lookY: 44 }, push: 0 });
  // S17: push in on Gus while swinging round him; he sits in the lower band (64-80% of height)
  dir.follow(T0(17), (t, u) => {
    const o = outward(H1.s0), tn = deckTan(H1.s0), gc = gus.position.clone().add(V3(0, 0.93, 0));
    const d = lerp(15, 12, u);
    const w = lerp(-1.3, 0.2, u);
    const dv = o.clone().multiplyScalar(Math.cos(w)).addScaledVector(tn, Math.sin(w)).normalize();
    const p = gc.clone().addScaledVector(dv, d).add(V3(0, d * 0.12, 0));
    const toG = gc.clone().sub(p), hz = Math.hypot(toG.x, toG.z), hd = V3(toG.x / hz, 0, toG.z / hz);
    const e = Math.atan2(toG.y, hz) + Math.atan(0.44 * Math.tan(25 * Math.PI / 180));   // Gus centre at 72% of the height
    const look = p.clone().addScaledVector(hd, 10 * Math.cos(e)).add(V3(0, 10 * Math.sin(e), 0));
    gus.rotation.y = Math.atan2(-(p.z - gus.position.z), p.x - gus.position.x) - 1.25 + Math.sin(t * 2) * 0.1;
    bNext.position.copy(gus.position).add(V3(0, 0.6, 0)).addScaledVector(V3(-hd.z, 0, hd.x), 1.45);
    return { pos: p.toArray(), look: look.toArray() };
  });
  withGuards(dir, scene, ground, { clear: 6 });

  // punches on numbers and punchlines
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([at(/^1$|1,400|^1,/), at(/^hundreds/i), T0(4), T0(8), at(/^Seven/i), at(/^eight/i), at(/^150/), T0(13) + 0.6, T0(15) + 2.4, T0(16) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(2) + 1.2, T0(5) + 0.8, T0(6) + 0.4, T0(6) + 2.1, T0(7) + 0.5, T0(8) + 1.4, T0(9) + 1.4, T0(10) + 1.0, T0(12) + 1.0, T0(15) + 2.4, T0(16) + 0.6, T0(17) + 0.8]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 2.4, type: 'thud' }, { t: T0(9) + 1.2, type: 'thud' }, { t: T0(3) + 1.6, type: 'ding' }, { t: T0(13) + 0.6, type: 'ding' }, { t: T0(11) + 3.6, type: 'ding' });

  // "Next?" bubble beside Gus's head in the final shot
  on(t => {
    if (t < T0(17)) { bNext.visible = false; return; }
    show(bNext, t, T0(17) + 0.3, 1e9);
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`golden bridge: ${segs.length} deck segments, ${pillars.length} pillars`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Rolex Learning Center (EPFL, Lausanne) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import {
  withFollow, BL, BW, HX, HZ, RH, Y0, SHELLS, HOLES, ENTRANCE, shellBump, liftMask, liftH, hillsH,
  glassTexture, roofTexture, stripGeo, setStrip, gridGeo, perimeterPts, ellipsePts, train, cyclist, mountain, pitch,
} from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, renderer, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  renderer.localClippingEnabled = true;

  // ---------------- world: campus by the lake, Alps across the water ----------------
  kit.water(scene, [3000, 3000], [0, -0.7, 0]);
  const grassTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#a3d47f'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8fc46c'; g.fillRect(0, 0, 32, 64);
    const r = rng(4); for (let n = 0; n < 60; n++) { g.fillStyle = r() > 0.5 ? '#7fb35e' : '#b4df92'; g.fillRect(r() * 64, r() * 64, 2 + r() * 3, 2 + r() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3000 / 10, 1650 / 10); t.anisotropy = 4; return t;
  })();
  kit.box(scene, [3000, 1.2, 1650], 0, [0, -1.2, -675], { material: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }) }); // land up to the shore (z = 150)
  kit.box(scene, [3000, 1.25, 10], 0xe6dcc8, [0, -1.25, 148]);              // pebble shore
  kit.plane(scene, [3000, 10], 0x5d6166, [0, 0.02, -86]);                   // campus road north of the site
  for (let x = -1400; x < 1400; x += 12) kit.box(scene, [5, 0.04, 0.4], 0xf4f2ec, [x, 0.03, -86]);
  kit.plane(scene, [3000, 9], 0xcfc6b4, [0, 0.015, -96]);                   // promenade
  kit.plane(scene, [8, 1200], 0x9a948a, [-125, 0.02, -450]);                // metro bed
  for (const dx of [-1.6, 1.6]) kit.box(scene, [0.25, 0.25, 1200], 0x6b7076, [-125 + dx, 0.02, -450]);
  kit.plane(scene, [6, 300], 0xcfc6b4, [100, 0.012, 0]);                     // path east of the site
  // campus blocks
  const rc = rng(21), blocks = new THREE.Group(); scene.add(blocks);
  const blockRect = ([x0, z0, x1, z1], cell) => {
    for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
      if (rc() > 0.78) continue;
      const cx = x + cell / 2, cz = z + cell / 2; if (Math.abs(cx + 125) < 22) continue;
      const w = cell * (0.55 + rc() * 0.3), d = cell * (0.5 + rc() * 0.3), h = 8 + Math.pow(rc(), 2) * 18;
      kit.box(blocks, [w, h, d], rc() > 0.5 ? P.building : P.buildingAlt, [cx, 0, cz]);
      kit.box(blocks, [w + 0.3, 1.0, d + 0.3], 0x5d7488, [cx, h * 0.55, cz]);
    }
  };
  blockRect([-420, -420, 420, -112], 30); blockRect([125, -100, 420, 130], 30); blockRect([-420, -60, -150, 130], 30);
  const rT = rng(5);
  for (let i = 0; i < 90; i++) {
    const x = -300 + rT() * 600, z = -110 + rT() * 255;
    if (Math.abs(x) < HX + 14 && Math.abs(z) < HZ + 14) continue;
    if (z > 66 && z < 146 && x > -150 && x < 130) continue;                   // pitch strip
    if (Math.abs(x + 125) < 9 || (z > -101 && z < -80) || Math.abs(x - 100) < 5) continue;
    kit.tree(scene, [x, 0, z], 1.0 + rT() * 0.7);
  }
  // Alps across the lake
  const mm = { rock: new THREE.MeshStandardMaterial({ color: 0xb8c6d8, emissive: 0x4a5566, roughness: 1, flatShading: true, fog: false }), snow: new THREE.MeshStandardMaterial({ color: 0xf6f8fb, emissive: 0x777777, roughness: 1, flatShading: true, fog: false }) };
  const rM = rng(9);
  for (let n = 0; n < 30; n++) mountain(THREE, scene, [-1500 + n * 100 + rM() * 50, 1150 + rM() * 200], 110 + rM() * 110, 150 + rM() * 80, mm);
  // boats on the lake
  const boats = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1.6, 3.2], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    const sail = kit.box(g, [0.2, 9, 4], 0xffffff, [0, 1, 0]); sail.rotation.y = Math.PI / 2;
    boats.push({ g, z: [190, 230, 270, 210, 320][n], v: [6, -5, 4, -7, 5][n], x0: n * 120 });
  }
  on(t => boats.forEach(b => { const x = -300 + (((b.x0 + b.v * t) % 600) + 600) % 600; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // metro train shuttling along the line
  const metro = train(kit, scene);
  on(t => { const u = ((t * 14 + 380) % 900) / 900; metro.position.set(-125 + 1.6, 0, lerp(-600, 300, u)); });
  // cars on the road
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0), x0: n * 70, v: n % 2 ? -11 : 12, z: n % 2 ? -88.3 : -83.7 });
  on(t => cars.forEach(c => { const x = -350 + (((c.x0 + c.v * t) % 700) + 700) % 700; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  // students on the promenade + cyclists
  const promen = [];
  for (let n = 0; n < 70; n++) { const p = kit.person(scene, [0, 0, 0]); promen.push({ p, x0: n * 11.3 % 400, v: (n % 3 ? 1 : -1) * (1.3 + (n % 5) * 0.2), z: -99.5 + (n * 7 % 70) / 10 }); }
  on(t => promen.forEach((q, n) => { const x = -230 + (((q.x0 + q.v * t) % 400) + 400) % 400; q.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, q.z); }));
  const bikes = [];
  for (let n = 0; n < 8; n++) bikes.push({ b: cyclist(kit, scene, P.cars[(n + 2) % 7]), x0: n * 50, v: n % 2 ? -6.5 : 7, z: n % 2 ? -92.2 : -91.2 });
  on(t => bikes.forEach(b => { const x = -230 + (((b.x0 + b.v * t) % 400) + 400) % 400; b.b.position.set(x, 0, b.z); b.b.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // students criss-crossing the empty site (S0)
  const siteCrowd = [];
  const rS = rng(77);
  for (let n = 0; n < 260; n++) { const a = rS() * Math.PI * 2; siteCrowd.push({ p: kit.person(scene), x0: -170 + rS() * 190, z0: -42 + rS() * 44, dx: Math.cos(a), dz: Math.sin(a), v: 1.2 + rS() * 1.2 }); }
  on(t => siteCrowd.forEach((q, n) => { q.p.visible = t < T0(1) + 0.4; if (!q.p.visible) return; q.p.position.set(q.x0 + q.dx * q.v * t, Math.abs(Math.sin(t * 8 + n)) * 0.1, q.z0 + q.dz * q.v * t); }));
  // site outline (S0)
  const outline = new THREE.Group(); scene.add(outline);
  perimeterPts(6).forEach(([x, z], i) => { if (i % 2 === 0) kit.box(outline, [3, 0.08, 3], 0xffffff, [x, 0.02, z]); });

  // ---------------- the building ----------------
  const st = { kH: 0, kL: 0, sag: 0, wob: 0, t: 0 };
  const F = (x, z, s = st) => Y0 + hillsH(x, z) * s.kH * (1 - liftMask(x, z) * s.kL) + liftH(x, z) * s.kL * (1 - s.sag)
    + (s.wob ? s.wob * 0.7 * Math.sin(x * 0.11 - s.t * 7) * Math.sin(z * 0.09 + s.t * 3) : 0);
  const FULL = { kH: 1, kL: 1, sag: 0, wob: 0, t: 0 };
  const Ff = (x, z) => F(x, z, FULL);
  const plinthTop = (x, z) => lerp(F(x, z), 0, clamp(liftMask(x, z) * st.kL * 1.4));

  const bld = new THREE.Group(); scene.add(bld);
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.75 }); roofMat.side = THREE.DoubleSide;
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const gtex = glassTexture();
  const glassMat = new THREE.MeshStandardMaterial({ map: gtex, transparent: true, opacity: 0.55, roughness: 0.2, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const plinthMat = kit.mat(0xb8b2a6, { unique: true }); plinthMat.side = THREE.DoubleSide;
  const fasciaMat = kit.mat(0xffffff, { unique: true, roughness: 0.6 }); fasciaMat.side = THREE.DoubleSide;
  const roofG = gridGeo(false), floorG = gridGeo(true);
  const roof = new THREE.Mesh(roofG.geo, roofMat); roof.receiveShadow = true; roof.castShadow = false;
  const floor = new THREE.Mesh(floorG.geo, floorMat); floor.receiveShadow = true; floor.castShadow = true;
  bld.add(roof, floor);
  const per = perimeterPts(2);
  const skirt = new THREE.Mesh(stripGeo(per.length), glassMat), plinth = new THREE.Mesh(stripGeo(per.length), plinthMat);
  const fasc = new THREE.Mesh(stripGeo(per.length), fasciaMat), slabEdge = new THREE.Mesh(stripGeo(per.length), fasciaMat);
  plinth.castShadow = true; fasc.castShadow = false; slabEdge.castShadow = true;
  bld.add(skirt, plinth, fasc, slabEdge);
  const rings = HOLES.map(h => {
    const n = 41, g = { glass: new THREE.Mesh(stripGeo(n), glassMat), fas: new THREE.Mesh(stripGeo(n), fasciaMat), pl: new THREE.Mesh(stripGeo(n), plinthMat) };
    bld.add(g.glass, g.fas, g.pl); return g;
  });
  // patio gardens (ground level inside the holes)
  const patioG = HOLES.map((h, n) => {
    const g = new THREE.Group(); g.position.set(h.x, 0, h.z); scene.add(g);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), kit.mat(0x86c26a)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; disc.scale.set(h.rx, h.rz, 1); disc.receiveShadow = true; g.add(disc);
    for (let k = 0; k < 3; k++) { const a = n + k * 2.1; kit.tree(g, [Math.cos(a) * h.rx * 0.4, 0, Math.sin(a) * h.rz * 0.4], 0.8 + 0.15 * k); }
    g.visible = false; return g;
  });
  // light shafts through the patios
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const shafts = HOLES.map(h => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), shaftMat); m.scale.set(h.rx * 0.85, 14, h.rz * 0.85); m.position.set(h.x, 7, h.z); m.visible = false; scene.add(m); return m; });

  // floor darkness: distance to the nearest daylight (perimeter or an open patio)
  const nv = floorG.xs.length, dPer = floorG.xs.map((x, k) => Math.min(HX - Math.abs(x), HZ - Math.abs(floorG.zs[k])));
  const cBase = new THREE.Color(0xe6e0d4), cDark = new THREE.Color(0x30343c), cTmp = new THREE.Color();
  const setDark = (dk, growth) => {
    const col = floorG.geo.attributes.color;
    for (let k = 0; k < nv; k++) {
      let d = dPer[k]; const x = floorG.xs[k], z = floorG.zs[k];
      HOLES.forEach((h, n) => { if (growth[n] > 0.05) { const r = Math.hypot((x - h.x) / (h.rx * growth[n]), (z - h.z) / (h.rz * growth[n])); d = Math.min(d, Math.max(0, (r - 1) * (h.rx + h.rz) / 2 * growth[n])); } });
      const light = clamp(1 - (d - 8) / 26);
      cTmp.copy(cDark).lerp(cBase, Math.max(light, 1 - dk));
      col.setXYZ(k, cTmp.r, cTmp.g, cTmp.b);
    }
    col.needsUpdate = true;
  };

  let sig = '', holeSig = '', darkSig = '';
  const growth = HOLES.map(() => 0);
  const updateBuilding = (dk) => {
    const hs = growth.map(g => g.toFixed(3)).join(',');
    if (hs !== holeSig) { holeSig = hs; roofG.setHoles(growth); floorG.setHoles(growth); }
    const s = `${st.kH.toFixed(4)},${st.kL.toFixed(4)},${st.sag.toFixed(4)},${st.wob ? st.t.toFixed(3) : 0},${hs}`;
    if (s !== sig) {
      sig = s;
      floorG.setY(F); roofG.setY((x, z) => F(x, z) + RH);
      setStrip(skirt.geometry, per, F, (x, z) => F(x, z) + RH);
      setStrip(plinth.geometry, per, () => -0.2, (x, z) => plinthTop(x, z));
      setStrip(fasc.geometry, per, (x, z) => F(x, z) + RH - 0.45, (x, z) => F(x, z) + RH + 0.25);
      setStrip(slabEdge.geometry, per, (x, z) => F(x, z) - 0.55, (x, z) => F(x, z) + 0.12);
      HOLES.forEach((h, n) => {
        const g = growth[n], r = rings[n], v = g > 0.01;
        r.glass.visible = r.fas.visible = r.pl.visible = v; patioG[n].visible = v;
        if (!v) return;
        const pts = ellipsePts(h, g);
        setStrip(r.glass.geometry, pts, F, (x, z) => F(x, z) + RH);
        setStrip(r.fas.geometry, pts, (x, z) => F(x, z) + RH - 0.4, (x, z) => F(x, z) + RH + 0.25);
        setStrip(r.pl.geometry, pts, () => -0.1, (x, z) => F(x, z) - 0.3);
        patioG[n].scale.setScalar(Math.max(0.01, g));
      });
    }
    const ds = `${dk.toFixed(3)},${hs}`;
    if (ds !== darkSig) { darkSig = ds; setDark(dk, growth); }
  };
  const xray = k => {
    roofMat.transparent = k > 0; roofMat.opacity = 1 - 0.82 * k; roofMat.depthWrite = k < 0.5;
    fasciaMat.transparent = k > 0; fasciaMat.opacity = 1 - 0.5 * k;
    glassMat.opacity = 0.55 * (1 - 0.6 * k);
  };
  const xrayFloor = k => { floorMat.transparent = k > 0; floorMat.opacity = 1 - 0.7 * k; floorMat.depthWrite = k < 0.5; plinthMat.transparent = k > 0; plinthMat.opacity = 1 - 0.7 * k; };

  // things that sit on the floor follow its height
  const attached = [];
  const attach = (o, x, z, dy = 0) => { attached.push({ o, x, z, dy }); o.position.set(x, 0, z); return o; };
  on(() => attached.forEach(a => { if (a.o.visible) a.o.position.y = F(a.x, a.z) + a.dy; }));

  // pick a valley (café) and a nearby hill (quiet readers) in the un-lifted part of the floor
  const inHole = (x, z, m = 4) => HOLES.some(h => Math.hypot((x - h.x) / (h.rx + m), (z - h.z) / (h.rz + m)) < 1);
  const cands = [];
  for (let x = -HX + 14; x < HX - 14; x += 2) for (let z = -HZ + 12; z < HZ - 12; z += 2) if (liftMask(x, z) === 0 && !inHole(x, z, 6)) cands.push([x, z, hillsH(x, z)]);
  const cafeP = cands.filter(c => c[0] > 0).sort((a, b) => a[2] - b[2])[0];
  const hillP = cands.filter(c => { const d = Math.hypot(c[0] - cafeP[0], c[1] - cafeP[1]); return d > 14 && d < 30; }).sort((a, b) => b[2] - a[2])[0];
  // café: counter + chatty crowd
  const cafe = new THREE.Group(); scene.add(cafe);
  const counter = attach(kit.box(scene, [8, 1.1, 2], 0x8a6a4a, [0, 0, 0]), cafeP[0], cafeP[1]);
  const cafePeople = [];
  for (let n = 0; n < 9; n++) { const a = n * 0.7, r = 3 + (n % 3) * 1.4; cafePeople.push(attach(kit.person(scene), cafeP[0] + Math.cos(a) * r, cafeP[1] + 2.5 + Math.abs(Math.sin(a)) * r * 0.8)); }
  const readers = [];
  for (let n = 0; n < 7; n++) {
    const x = hillP[0] + ((n % 4) - 1.5) * 3.2, z = hillP[1] + (Math.floor(n / 4) - 0.5) * 3.4;
    readers.push(attach(kit.box(scene, [2.2, 0.8, 1.2], 0xf2c14e, [0, 0, 0]), x, z));
    readers.push(attach(kit.person(scene, [0, 0, 0], 0.9), x, z + 0.9));
  }
  const bubCafe = kit.bubble(scene, 'OAT LATTE!', [0, 0, 0], 3.4), bubRead = kit.bubble(scene, 'SHHH!', [0, 0, 0], 3.4);
  const lblCafe = kit.label(scene, 'CAFÉ', [0, 0, 0], 3.4), lblQuiet = kit.label(scene, 'QUIET', [0, 0, 0], 3.4);
  const lblDark = kit.label(scene, 'TOO DARK', [0, 0, 0], 6, { color: '#ffd35a' });
  // more life on the floor everywhere (visible inside through the glass)
  const inside = [];
  const rI = rng(33);
  for (let n = 0; n < 50; n++) {
    let x, z; do { x = -HX + 6 + rI() * (BL - 12); z = -HZ + 6 + rI() * (BW - 12); } while (inHole(x, z, 3));
    inside.push({ p: attach(kit.person(scene), x, z), x0: x, z0: z, a: rI() * 6, v: 0.6 + rI() });
  }
  on(t => inside.forEach(q => { const x = q.x0 + Math.sin(t * 0.3 * q.v + q.a) * 4, z = q.z0 + Math.cos(t * 0.25 * q.v + q.a) * 3; const A = attached.find(a => a.o === q.p); A.x = clamp(x, -HX + 2, HX - 2); A.z = clamp(z, -HZ + 2, HZ - 2); q.p.position.x = A.x; q.p.position.z = A.z; }));

  // ---------------- props for later beats ----------------
  // football pitches (S1): one and a half, the half clipped
  const pClip = new THREE.Plane(V3(-1, 0, 0), -HX + 157.5);
  const pitchA = pitch(kit, scene), pitchB = pitch(kit, scene);
  pitchB.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [pClip]; } });
  const PZ = 106;
  const lblPitch = kit.label(scene, '≈ 1.5 PITCHES', [0, 18, PZ], 9);
  // crowds bumping into the glass (S9)
  const bumpers = [];
  perimeterPts(13).forEach(([x, z], n) => {
    if (n % 1) return; const nx = Math.abs(Math.abs(x) - HX) < 0.5 ? Math.sign(x) : 0, nz = nx ? 0 : Math.sign(z);
    bumpers.push({ p: kit.person(scene), x, z, nx, nz, ph: n * 0.37 });
  });
  const bubDoor = kit.bubble(scene, 'Where’s the door?', [0, 0, 0], 3.0);
  // walkers under the lifted edge to the central entrance (S10+)
  const walkers = [];
  for (let n = 0; n < 34; n++) walkers.push({ p: kit.person(scene), x0: -44 + (n * 13.7) % 64, ph: (n * 0.137) % 1, v: 0.075 + (n % 4) * 0.01 });
  const entrance = new THREE.Group(); scene.add(entrance); entrance.position.set(ENTRANCE.x, 0, ENTRANCE.z);
  const entGlass = new THREE.Mesh(new THREE.CylinderGeometry(ENTRANCE.r, ENTRANCE.r, 1, 28, 1, true), glassMat); entGlass.geometry.translate(0, 0.5, 0); entrance.add(entGlass);
  const door = kit.box(entrance, [3.2, 2.8, 0.3], 0x2d3a46, [0, 0, -ENTRANCE.r - 0.05]);
  const doorLite = kit.box(entrance, [3.6, 0.35, 0.4], 0xffc94a, [0, 2.8, -ENTRANCE.r - 0.05], { unique: true, emissive: 0xffa400, emissiveIntensity: 0.8 });
  const lblDoor = kit.label(scene, 'ONE FRONT DOOR', [0, 0, 0], 2.6);
  // sag warning (S11)
  const warn = kit.label(scene, '!', [0, 0, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  // arches (S12): ribs under the two shells
  const archMat = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6b1a, emissiveIntensity: 0.6 });
  const arches = [], feet = [];
  SHELLS.forEach((s, si) => {
    const n = si === 0 ? 7 : 4;
    for (let k = 0; k < n; k++) {
      const o = ((k + 0.5) / n * 2 - 1) * 0.8, dX = Math.cos(s.th), dZ = Math.sin(s.th), pts = [];
      for (let q = -1; q <= 1.0001; q += 0.02) {
        const x = s.x + (dX * q - dZ * o) * s.rx, z = s.z + (dZ * q + dX * o) * s.rz;
        if (Math.abs(x) > HX - 0.6 || Math.abs(z) > HZ - 0.6 || inHole(x, z, 0.5)) { if (pts.length > 2) break; pts.length = 0; continue; }
        if (shellBump(x, z, s) < 0.03) { if (pts.length > 2) break; continue; }
        pts.push(V3(x, Ff(x, z) - 0.7, z));
      }
      if (pts.length < 4) continue;
      const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, 60, 0.6, 6);
      const m = new THREE.Mesh(geo, archMat); m.visible = false; scene.add(m);
      arches.push({ m, n: geo.index.count });
      feet.push([pts[0], pts[pts.length - 1]]);
    }
  });
  const lblArches = kit.label(scene, '11 ARCHES', [0, 0, 0], 6.5);
  // cables under the ground (S13)
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xe8402f, depthTest: false, transparent: true });
  const cables = feet.map(([a, b]) => { const r = kit.rod(scene, [a.x, -2.5, a.z], [b.x, -2.5, b.z], 0.45, 0, { material: cableMat }); r.renderOrder = 5; r.visible = false; return r; });
  const anchors = feet.flat().map(p => { const m = kit.box(scene, [2.2, 2.2, 2.2], 0, [p.x, -2.5, p.z], { center: true, material: cableMat }); m.renderOrder = 5; m.visible = false; return m; });
  const xrayGround = new THREE.Mesh(new THREE.PlaneGeometry(BL + 40, BW + 40), new THREE.MeshBasicMaterial({ color: 0x3a2a24, transparent: true, opacity: 0, depthWrite: false }));
  xrayGround.rotation.x = -Math.PI / 2; xrayGround.position.y = 0.06; scene.add(xrayGround);
  const lblCables = kit.label(scene, 'STEEL CABLES', [0, 0, 0], 3.6);
  // columns between floor and roof (S15)
  const colPts = [];
  for (let x = -HX + 6; x < HX - 3; x += 9) for (let z = -HZ + 6; z < HZ - 3; z += 9) if (!inHole(x, z, 1.5)) colPts.push([x, z]);
  const cols = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 6), kit.mat(0x3f4347), colPts.length);
  cols.castShadow = true; scene.add(cols); cols.visible = false;
  const dO = new THREE.Object3D();
  const setCols = (t) => {
    colPts.forEach(([x, z], i) => {
      const k = prog(t, T0(15) + 0.2 + (x + HX) / BL * 1.6, 0.35, ease.back), f = F(x, z);
      dO.position.set(x, f + RH * k / 2, z); dO.scale.set(1, Math.max(0.01, RH * k), 1); dO.updateMatrix(); cols.setMatrixAt(i, dO.matrix);
    });
    cols.instanceMatrix.needsUpdate = true;
  };
  const lblCols = kit.label(scene, 'SKINNY COLUMNS', [0, 0, 0], 4);
  // inclined glass lift (S16) on the south slope of the big shell
  const LA = [SHELLS[0].x, SHELLS[0].z + SHELLS[0].rz * 0.95], LB = [SHELLS[0].x, SHELLS[0].z + SHELLS[0].rz * 0.48];
  const lift = new THREE.Group(); scene.add(lift); lift.visible = false;
  kit.box(lift, [3.0, 0.25, 3.0], 0x8e959c, [0, 0, 0]);
  const liftGlass = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 3), new THREE.MeshStandardMaterial({ color: 0xbfe0f2, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false })); liftGlass.position.y = 1.55; lift.add(liftGlass);
  kit.box(lift, [3.1, 0.2, 3.1], 0xffffff, [0, 2.85, 0]);
  const chair = new THREE.Group(); lift.add(chair);
  kit.box(chair, [0.8, 0.5, 0.8], 0x4f8fd6, [0, 0.3, 0]);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 14), kit.mat(0x222222)); w.position.set(0, 0.45, s * 0.45); chair.add(w); }
  kit.person(chair, [0, 0.4, 0], 0.75);
  const rail = []; for (let k = 0; k <= 20; k++) { const x = lerp(LA[0], LB[0], k / 20), z = lerp(LA[1], LB[1], k / 20); rail.push(V3(x + 1.9, Ff(x, z) + 0.15, z)); }
  const railM = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 40, 0.15, 6), kit.mat(0x8e959c)); scene.add(railM); railM.visible = false;
  const lblLift = kit.label(scene, 'GLASS LIFT', [0, 0, 0], 2.2);
  // finale: bookshelves + desks
  const bookTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); const cols = ['#e86a5c', '#4f8fd6', '#f2c14e', '#6cc3a0', '#9b7fd1', '#f4f2ec', '#3a3f47'];
    g.fillStyle = '#7a5a3e'; g.fillRect(0, 0, 128, 64);
    for (let r = 0; r < 3; r++) for (let x = 2; x < 126; x += 5) { g.fillStyle = cols[(x * 7 + r * 3) % 7]; g.fillRect(x, 3 + r * 21, 4, 17); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const shelfPts = [], deskPts = [];
  for (let x = -HX + 8; x < HX - 6; x += 7) for (let z = -HZ + 8; z < HZ - 6; z += 6) {
    if (inHole(x, z, 2.5) || Math.hypot(x - ENTRANCE.x, z - ENTRANCE.z) < 9 || Math.hypot(x - cafeP[0], z - cafeP[1]) < 8) continue;
    ((Math.round(x / 7) + Math.round(z / 6)) % 3 === 0 ? deskPts : shelfPts).push([x, z]);
  }
  const shelves = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 2.2, 0.9), new THREE.MeshStandardMaterial({ map: bookTex, roughness: 0.9 }), shelfPts.length);
  const desks = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 0.8, 1.6), kit.mat(0xffffff), deskPts.length);
  shelves.castShadow = desks.castShadow = true; scene.add(shelves, desks); shelves.visible = desks.visible = false;
  const deskPeople = deskPts.filter((p, i) => i % 2 === 0).map(([x, z]) => attach(kit.person(scene), x, z + 1.2));
  deskPeople.forEach(p => (p.visible = false));
  const setFinale = t => {
    const place = (im, pts, h, delay) => { pts.forEach(([x, z], i) => { const k = prog(t, T0(18) + delay + ((x + HX) / BL) * 1.8 + (i % 5) * 0.04, 0.4, ease.back); dO.position.set(x, Ff(x, z) + h * k / 2, z); dO.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); dO.updateMatrix(); im.setMatrixAt(i, dO.matrix); }); im.instanceMatrix.needsUpdate = true; };
    place(shelves, shelfPts, 2.2, 0.3); place(desks, deskPts, 0.8, 1.4);
  };
  const lblBooks = kit.label(scene, '500,000 BOOKS', [0, 0, 0], 8), lblDesks = kit.label(scene, '860 DESKS', [0, 0, 0], 8);
  const lblAlps = kit.label(scene, 'LAKE GENEVA + ALPS', [0, 0, 0], 40);
  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const bubGus = kit.bubble(scene, 'Door??', [0, 0, 0], 2.2);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  const title = kit.label(scene, 'ROLEX LEARNING CENTER', [0, 40, 0], 11);
  const sub = kit.label(scene, 'Lausanne · SANAA · 2010', [0, 27, 0], 8);
  const peak = [SHELLS[0].x, SHELLS[0].z];
  const overlays = [lblPitch, bubCafe, bubRead, lblCafe, lblQuiet, lblDark, bubDoor, lblDoor, warn, lblArches, lblCables, lblCols, lblLift, lblBooks, lblDesks, lblAlps, bubGus, bubNext, title, sub];
  overlays.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const holeOrder = HOLES.map((h, n) => n).sort((a, b) => Math.hypot(HOLES[a].x + 6, HOLES[a].z - 34) - Math.hypot(HOLES[b].x + 6, HOLES[b].z - 34));

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    st.t = t;
    // S1 rise
    const rise = prog(t, T0(1) + 0.15, 1.3, ease.out);
    bld.visible = t >= T0(1); bld.scale.y = Math.max(0.001, rise);
    outline.visible = t < T0(1) + 1.2;
    // S1 pitches slide in
    const pk = prog(t, T0(1) + 1.2, 1.2, ease.out), pOn = t >= T0(1) + 1.1 && t < T0(2);
    pitchA.visible = pitchB.visible = pOn;
    pitchA.position.set(-HX + 52.5 - (1 - pk) * 260, 0, PZ); pitchB.position.set(-HX + 157.5 + (1 - pk) * 260, 0, PZ);
    lblPitch.position.set(-25, 16, PZ); show(lblPitch, t, T0(1) + 2.4, T0(2));
    // S4 wobble, S5 hills
    st.wob = t >= T0(4) && t < T0(5) + 1.2 ? Math.sin(clamp((t - T0(4)) / (D(4) + 1.32)) * Math.PI) * 1.0 : 0;
    st.kH = prog(t, T0(5) + 0.2, 1.6, ease.inOut);
    // S10 lift, S11 sag
    st.kL = prog(t, T0(10) + 0.3, 2.4, ease.inOut);
    st.sag = t >= T0(11) && t < T0(12) + 0.8 ? (0.28 * prog(t, T0(11) + 0.2, 1.0, ease.out) + 0.05 * Math.sin((t - T0(11)) * 9) * (t < T0(12) ? 1 : 0)) * (1 - prog(t, T0(12) + 0.1, 0.7)) : 0;
    // S8 holes
    HOLES.forEach((h, n) => { const r = holeOrder.indexOf(n); growth[n] = prog(t, T0(8) + 0.25 + r * 0.32, 0.7, ease.back); });
    const dk = prog(t, T0(6) + 0.2, 0.9) * (t < T0(9) ? 1 : 1 - prog(t, T0(9), 0.5));
    updateBuilding(dk);
    shafts.forEach((s, n) => { s.visible = growth[n] > 0.5 && t < T0(10); s.position.y = F(HOLES[n].x, HOLES[n].z) + RH / 2 + 1; s.scale.y = RH + 2; });
    shaftMat.opacity = 0.16 * prog(t, T0(8) + 0.5, 0.6) * (1 - prog(t, T0(9) + 0.5, 1));

    // x-ray roof: S3, S6, S15-16, S18
    let xr = 0;
    if (t >= T0(3) && t < T0(4)) xr = prog(t, T0(3), 0.45);
    if (t >= T0(6) && t < T0(7)) xr = prog(t, T0(6), 0.4);
    if (t >= T0(15) && t < T0(17)) xr = prog(t, T0(15), 0.4);
    if (t >= T0(18) && t < T0(19)) xr = prog(t, T0(18), 0.4) * (1 - prog(t, T1(18) - 0.5, 0.5));
    const xf = t >= T0(12) && t < T0(14) ? prog(t, T0(12), 0.5) : 0;
    xray(Math.max(xr, xf)); xrayFloor(xf);

    // floor life (always there once the building exists)
    const lifeOn = t >= T0(3);
    [counter, ...cafePeople, ...readers].forEach(o => (o.visible = lifeOn));
    inside.forEach(q => (q.p.visible = lifeOn));
    cafePeople.forEach((p, n) => (p.rotation.y = Math.sin(t * 3 + n) * 0.5));
    bubCafe.position.set(cafeP[0] - 1, F(cafeP[0], cafeP[1]) + 5.5, cafeP[1] + 3); show(bubCafe, t, T0(3) + 0.9, T0(4));
    bubRead.position.set(hillP[0], F(hillP[0], hillP[1]) + 12, hillP[1]); show(bubRead, t, T0(3) + 2.3, T0(4));
    lblCafe.position.set(cafeP[0], F(cafeP[0], cafeP[1]) + RH + 3.5, cafeP[1]); show(lblCafe, t, T0(5) + 1.6, T0(6));
    lblQuiet.position.set(hillP[0], F(hillP[0], hillP[1]) + RH + 10.5, hillP[1]); show(lblQuiet, t, T0(5) + 2.2, T0(6));
    lblDark.position.set(0, 14, 0); show(lblDark, t, T0(6) + 0.8, T0(7));

    // S9 bumpers
    bumpers.forEach((b, n) => {
      const on9 = t >= T0(9) - 0.2 && t < T0(10) + 1.0; b.p.visible = on9; if (!on9) return;
      const ph = ((t - T0(9)) * 0.9 + b.ph) % 1, d = 1.2 + 9 * Math.abs(1 - 2 * ph) * (ph > 0.5 ? 0.45 : 1);
      b.p.position.set(b.x + b.nx * d, Math.abs(Math.sin(t * 7 + n)) * 0.1, b.z + b.nz * d);
      b.p.rotation.z = ph < 0.08 ? (b.nz || b.nx) * 0.25 : 0;
    });
    bubDoor.position.set(-30, 4.0, -HZ - 6); show(bubDoor, t, T0(9) + 0.8, T0(10));

    // S10 entrance + walkers under the edge
    entrance.visible = st.kL > 0.15;
    entGlass.scale.y = Math.max(0.01, F(ENTRANCE.x, ENTRANCE.z) - 0.4);
    doorLite.material.emissiveIntensity = 0.5 + 0.6 * Math.sin(t * 5) ** 2;
    walkers.forEach((w, n) => {
      w.p.visible = t >= T0(10) + 0.8 && t < T0(19);
      if (!w.p.visible) return;
      const u = ((t - T0(10)) * w.v + w.ph) % 1, sx = w.x0, sz = -100, ex = ENTRANCE.x + ((n % 5) - 2) * 1.2, ez = ENTRANCE.z - ENTRANCE.r - 0.5;
      w.p.position.set(lerp(sx, ex, u), Math.abs(Math.sin(t * 8 + n)) * 0.1, lerp(sz, ez, u));
    });
    lblDoor.position.set(ENTRANCE.x, 4.6, ENTRANCE.z - ENTRANCE.r - 1); show(lblDoor, t, T0(10) + 2.6, T0(11));

    // S11 warning
    warn.position.set(SHELLS[0].x - 10, F(SHELLS[0].x - 10, -HZ + 4) + RH + 6, -HZ + 4); show(warn, t, T0(11) + 0.4, T0(12));
    // S12 arches grow
    arches.forEach((a, n) => {
      a.m.visible = t >= T0(12) + 0.3 && t < T0(14);
      a.m.geometry.setDrawRange(0, Math.floor(a.n * prog(t, T0(12) + 0.3 + n * 0.22, 0.7) / 6) * 6);
    });
    archMat.emissiveIntensity = 0.5 + 0.8 * Math.max(0, Math.sin((t - T0(13) - 2.5) * 6)) * (t > T0(13) + 2.5 ? 1 : 0);
    lblArches.position.set(SHELLS[0].x, Ff(SHELLS[0].x, SHELLS[0].z) + RH + 9, SHELLS[0].z); show(lblArches, t, at(/^11|eleven/i, T0(12), T0(12) + 1.5), T0(13));
    // S13 cables
    xrayGround.material.opacity = 0.55 * prog(t, T0(13), 0.5) * (1 - prog(t, T0(14) - 0.3, 0.3));
    xrayGround.visible = xrayGround.material.opacity > 0.01;
    const cg = prog(t, T0(13) + 1.2, 1.4, ease.out), tight = prog(t, T0(13) + 3.0, 0.5);
    cables.forEach((c, n) => { kit.growRod(c, cg); c.visible = c.visible && t >= T0(13) + 1.2 && t < T0(14); c.scale.x = c.scale.z = 1 + 0.6 * Math.sin(tight * Math.PI); });
    anchors.forEach(a => { a.visible = t >= T0(13) + 0.6 && t < T0(14); });
    cableMat.color.setHex(tight > 0 && tight < 1 ? 0xff8a5a : 0xe8402f);
    lblCables.position.set(-20, 7, -HZ - 8); show(lblCables, t, T0(13) + 1.6, T0(14));

    // S15 columns
    cols.visible = t >= T0(15) && t < T0(17); if (cols.visible) setCols(t);
    lblCols.position.set(0, 0, 0); { const x = 45, z = 16; lblCols.position.set(x, F(x, z) + RH + 4, z); } show(lblCols, t, T0(15) + 1.0, T0(16));
    // S16 inclined lift
    lift.visible = railM.visible = t >= T0(15) && t < T0(17);
    { const u = prog(t, T0(16) + 0.2, D(16) - 0.2, ease.inOut), x = lerp(LA[0], LB[0], u), z = lerp(LA[1], LB[1], u); lift.position.set(x, Ff(x, z) + 0.1, z); }
    { const x = LA[0], z = (LA[1] + LB[1]) / 2; lblLift.position.set(x + 7, Ff(x, z) + RH + 2.5, z); } show(lblLift, t, T0(16) + 0.8, T0(17));

    // S18 finale
    const fin = t >= T0(18) && t < T0(19);
    shelves.visible = desks.visible = fin; if (fin) setFinale(t);
    deskPeople.forEach(p => (p.visible = fin && t > T0(18) + 2.4));
    lblBooks.position.set(-8, 44, 30); show(lblBooks, t, at(/million|500/i, T0(18), T0(18) + 1.5), T0(19));
    lblDesks.position.set(-8, 26, 30); show(lblDesks, t, at(/^860|eight/i, T0(18) + 1, T0(18) + 3), T0(19));
    lblAlps.position.set(-8, 150, 420); show(lblAlps, t, T0(18) + 4.2, T0(19));

    // Gus: lands on the roof (S2), hunts for a door (S17), sits on the peak (S19-20)
    let gOn = false;
    if (t >= T0(2) - 0.3 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.3, 1.0, ease.out), x = 30, z = 40;
      gus.position.set(x + lerp(40, 0, k), F(x, z) + RH + 0.25 + lerp(20, 0, k), z + lerp(25, 0, k)); gus.rotation.y = Math.PI * 0.8; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {
      gOn = true; const u = (t - T0(17)) / D(17), cx = SHELLS[0].x, cz = -HZ + 12;
      if (u < 0.5) {
        const a = u / 0.5 * Math.PI * 2.2; gus.position.set(cx + Math.sin(a) * 11, F(cx, cz) + RH + 7 + Math.sin(a * 2) * 0.8, cz + Math.cos(a) * 9); gus.rotation.y = a + Math.PI / 2; gus.userData.flap(t, true);
      } else if (u < 0.65) {
        const k = ease.inOut((u - 0.5) / 0.15), a = Math.PI * 2.2, p0 = V3(cx + Math.sin(a) * 11, F(cx, cz) + RH + 7, cz + Math.cos(a) * 9);
        gus.position.copy(p0.lerp(V3(cx, 0, -HZ - 14), k)); gus.rotation.y = Math.PI / 2 * 0 + Math.PI / 2; gus.userData.flap(t, true);
      } else {
        const k = (u - 0.65) / 0.35; gus.position.set(cx + Math.sin(t * 9) * 0.15, Math.abs(Math.sin(t * 10)) * 0.15, -HZ - 14 + k * 22); gus.rotation.y = -Math.PI / 2; gus.userData.flap(t, false);
      }
    } else if (t >= T0(19) + 0.3) {
      gOn = true; const k = prog(t, T0(19) + 0.3, 1.8, ease.out), [x, z] = peak;
      gus.position.set(x + lerp(-40, 0, k), Ff(x, z) + RH + 0.25 + lerp(30, 0, k), z + lerp(40, 0, k)); gus.rotation.y = 0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    { const cx = SHELLS[0].x, cz = -HZ + 12; bubGus.position.set(gus.position.x + 1, gus.position.y + 2.6, gus.position.z); show(bubGus, t, T0(17) + 1.2, T0(17) + D(17) * 0.55); }
    bubNext.position.set(peak[0] + 1, Ff(...peak) + RH + 3, peak[1]); show(bubNext, t, T0(20) + 0.6, 1e9);
    title.position.set(0, 52, 0); show(title, t, T0(19) + 0.6, T0(20));
    sub.position.set(0, 32, 0); show(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const fF = (x, z) => Ff(x, z);
  const LIFTM = [(LA[0] + LB[0]) / 2, (LA[1] + LB[1]) / 2];
  const cP = cafeP, hP = hillP;
  dir.follow(0, (t, u) => ({ pos: [lerp(-160, -40, u), lerp(1.9, 9, u * u), lerp(-24, -6, u)], look: [lerp(-120, 40, u), lerp(1.5, 1, u), lerp(-16, 10, u)] }))                           // S0 promenade hook
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-175, -55, k), lerp(36, 20, k), lerp(175, 128, k)], look: [lerp(-20, 5, k), lerp(0, 3, k), lerp(40, 62, k)] }; }) // S1 slab + pitches
    .add({ t0: T0(2) - 0.3, from: { pos: [80, 20, 102], look: [30, 4.8, 40] }, to: { pos: [38, 7.5, 49], look: [30, 5.2, 40] }, push: 0.05, drift: 0.4 }) // S2 Gus on roof
    .add({ t0: T0(3), from: { pos: [cP[0] + 40, 26, cP[1] + 44], look: [(cP[0] + hP[0]) / 2, 2, (cP[1] + hP[1]) / 2] }, to: { pos: [cP[0] - 22, 15, cP[1] + 30], look: [(cP[0] + hP[0]) / 2, 2, (cP[1] + hP[1]) / 2] } }) // S3 loud cafe
    .add({ t0: T0(4), from: { pos: [hP[0] + 55, 5, hP[1] + 30], look: [hP[0], 2, hP[1]] }, to: { pos: [hP[0] + 5, 12, hP[1] + 27], look: [(cP[0] + hP[0]) / 2, 3, (cP[1] + hP[1]) / 2] }, drift: 0.45 }) // S4-5 wobble + hills
    .add({ t0: T0(6), from: { pos: [60, 70, 100], look: [0, 0, 0] }, to: { pos: [-10, 42, 60], look: [0, 0, 5] }, drift: 0.4 }) // S6 dark middle
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(1.0, -0.9, k), r = lerp(30, 17, k), hx = -6, hz = 34; return { pos: [hx + Math.sin(a) * r, lerp(13, 8.5, k), hz + Math.cos(a) * r * 0.8], look: [hx, 2, hz] }; }) // S7-8 holes
    .add({ t0: T0(9), from: { pos: [-58, 2.6, -74], look: [-30, 2.2, -62] }, to: { pos: [-40, 3.2, -78], look: [-22, 2.4, -61] } })                                                             // S9 bump into glass
    .add({ t0: T0(10), from: { pos: [-4, 3.2, -102], look: [-12, 3.5, -50] }, to: { pos: [-9, 2.6, -70], look: [ENTRANCE.x, 3, ENTRANCE.z] }, push: 0.05 })                                     // S10 lift the rug
    .add({ t0: T0(11), from: { pos: [-62, 7, -94], look: [-14, 5, -56] }, to: { pos: [-46, 5, -84], look: [-14, 5, -56] } })                                                             // S11 sag
    .add({ t0: T0(12), from: { pos: [-130, 44, -120], look: [-10, 4, -30] }, to: { pos: [-50, 24, -90], look: [-10, 4, -30] } }) // S12 arches
    .add({ t0: T0(13), from: { pos: [-130, 55, -150], look: [-10, -2, -20] }, to: { pos: [-60, 32, -110], look: [-5, -2, -15] } }) // S13 cables
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), x = lerp(-95, 30, k), z = lerp(45, 20, k); return { pos: [x, fF(x, z) + RH + lerp(5, 9, u), z + 6], look: [x + 30, fF(x + 30, z - 4) + RH * 0.5, z - 4] }; }) // S14-15 fly over the waves, columns
    .add({ t0: T0(16), from: { pos: [LIFTM[0] + 22, fF(...LIFTM) + 14, LIFTM[1] + 22], look: [LIFTM[0], fF(...LIFTM) + 1.5, LIFTM[1]] }, to: { pos: [LIFTM[0] + 13, fF(...LIFTM) + 9, LIFTM[1] + 12], look: [LIFTM[0], fF(...LIFTM) + 1.8, LIFTM[1] - 2] }, drift: 0.3 }) // S16 lift
    .follow(T0(17), (t, u) => { const g = gus.position; return { pos: [g.x + 16 - 6 * u, Math.max(2.2, g.y + 4 - u * 2), g.z - 20 + 4 * u], look: [g.x, g.y + 1, g.z] }; })              // S17 Gus
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-30, -10, k), lerp(18, 50, k), lerp(-55, -110, k)], look: [lerp(-5, 0, k), lerp(2, 40, k), lerp(10, 300, k)] }; }) // S18 books -> lake + Alps
    .follow(T0(19), (t, u) => {                                                                                                                                        // S19-20 golden reveal -> Gus on the peak
      const [px, pz] = peak, py = Ff(px, pz) + RH;
      if (t < T0(20)) { const k = ease.cruise((t - T0(19)) / D(19)), a = lerp(-1.25, -0.05, k), r = lerp(175, 125, k); return { pos: [Math.sin(a) * r, lerp(55, 42, k), 30 + Math.cos(a) * r], look: [0, 16, 0] }; }
      const k = ease.out(clamp((t - T0(20)) / (timing.duration - T0(20)))), a = 2.3 + k * 1.1, r = lerp(26, 10, k);
      return { pos: [px + Math.sin(a) * r, py + lerp(7, 3.5, k), pz + Math.cos(a) * r], look: [px, py + 1.5, pz] };
    });
  dir.punch([T0(2), T0(4), T0(7), at(/half/i), at(/^11|eleven/i, T0(12)), at(/million|500/i, T0(18)), at(/^860|eight/i, T0(18) + 1), T0(14), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 2.4, T0(3) + 0.9, T0(3) + 2.3, T0(5) + 1.6, T0(5) + 2.2, T0(6) + 0.8, T0(10) + 2.6, T0(13) + 1.6, T0(15) + 1.0, T0(16) + 0.8, T0(17) + 1.2, T0(19) + 0.6, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  HOLES.forEach((h, n) => sfx.push({ t: T0(8) + 0.25 + n * 0.32, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.3, type: 'thud' }, { t: T0(11) + 0.4, type: 'thud' }, { t: T0(13) + 3.0, type: 'ding' }, { t: T0(10) + 2.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`rlc: cafe ${cafeP.map(v => v.toFixed(0))} hill ${hillP.map(v => v.toFixed(0))}, ${arches.length} arches, ${colPts.length} cols, ${shelfPts.length} shelves`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

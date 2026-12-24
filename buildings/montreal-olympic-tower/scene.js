// Olympic Stadium Montreal (the leaning tower) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { towerTex, shellTex, seatTex, fieldTex, pavingTex, windowTex, withFollow, ST, ell, TW, spine, tangent, normal, thick, width, unitRodGeo, setSeg, shell, sectorGeo, umbrella } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: east Montreal around the Olympic Park ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  const espl = kit.plane(scene, [440, 340], P.concrete, [0, 0.0, 0]);           // esplanade
  espl.material.map = pavingTex(70); espl.material.needsUpdate = true;
  for (const c of [P.building, P.buildingAlt]) { const m = kit.mat(c); m.map = windowTex('#' + new THREE.Color(c).getHexString()); m.color.setHex(0xffffff); m.needsUpdate = true; }
  kit.plane(scene, [200, 120], P.grass, [0, 0.02, 230]);                        // park to the south
  kit.city(scene, [-520, -520, 520, -230], { seed: 76, minH: 8, maxH: 55, cell: 26, fill: 0.75 });
  kit.city(scene, [-520, 300, 520, 560], { seed: 77, minH: 8, maxH: 40, cell: 26, fill: 0.75 });
  kit.city(scene, [-560, -220, -270, 300], { seed: 78, minH: 8, maxH: 45, cell: 26, fill: 0.7 });
  kit.city(scene, [290, -220, 560, 300], { seed: 79, minH: 8, maxH: 45, cell: 26, fill: 0.7 });
  // avenues (Sherbrooke-like to the south, Pie-IX-like to the east) with traffic
  kit.box(scene, [1200, 0.1, 16], 0x5a5f66, [0, 0, 150]);
  kit.box(scene, [16, 0.1, 900], 0x5a5f66, [240, 0, 0]);
  for (let x = -580; x < 580; x += 12) kit.box(scene, [5, 0.12, 0.5], 0xf4f1ea, [x, 0.02, 150]);
  const cars = [];
  for (let n = 0; n < 34; n++) {
    const ew = n < 22, lane = n % 2;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    cars.push({ c, ew, lane, x0: (n * 53) % 1100, v: (lane ? 1 : -1) * (13 + (n % 5) * 2) });
  }
  on(t => cars.forEach(o => {
    const L = o.ew ? 1100 : 860, u = (((o.x0 + o.v * t) % L) + L) % L - L / 2;
    if (o.ew) { o.c.position.set(u, 0.05, 150 + (o.lane ? 4 : -4)); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }
    else { o.c.position.set(240 + (o.lane ? 4 : -4), 0.05, u); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const rT = rng(9);
  for (let i = 0; i < 90; i++) kit.tree(scene, [-95 + rT() * 190, 0, 178 + rT() * 100], 1.6 + rT() * 1.2);
  for (let i = 0; i < 40; i++) kit.tree(scene, [175 + rT() * 50, 0, -160 + rT() * 290], 1.6 + rT());
  // pedestrians streaming over the esplanade
  const walkers = kit.crowd(scene, 120, [-160, 95, 160, 140], 0, 31);
  on(t => walkers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const v = (n % 2 ? 1 : -1) * (1.4 + (n % 4) * 0.3);
    p.position.x = -160 + ((((x0 + 160) + v * t) % 320) + 320) % 320; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; }));

  // ---------------- the stadium: 34 ribs + shell + seating + field ----------------
  const stadium = new THREE.Group(); scene.add(stadium);
  const shellMat = kit.mat(0xffffff, { unique: true }); shellMat.map = shellTex();
  shellMat.side = THREE.DoubleSide;
  const prof = [[1.0, 0], [0.985, 10], [0.955, 20], [0.91, 30], [0.84, 39], [0.74, 45], [0.62, 46], [0.6, 43]];
  const sh = shell(prof.map(([f, y]) => [f * 0.985, y]), shellMat); stadium.add(sh);
  const seatProf = []; for (let k = 0; k <= 12; k++) { const f = 0.5 + k * 0.03, y = k * 2.6; seatProf.push([f, y], [f, y + 2.6]); }
  const seatMat = kit.mat(0xffffff, { unique: true }); seatMat.map = seatTex(); seatMat.side = THREE.DoubleSide;
  stadium.add(shell(seatProf, seatMat));
  const field = new THREE.Mesh(new THREE.CircleGeometry(1, 48), kit.mat(0xffffff, { unique: true })); field.material.map = fieldTex(); field.rotation.x = -Math.PI / 2; field.scale.set(ST.A * 0.5, ST.B * 0.5, 1); field.position.y = 0.1; field.receiveShadow = true; stadium.add(field);
  const ribMat = kit.mat(0xf1ede4);
  const ribs = [];
  for (let i = 0; i < 34; i++) {
    const th = i / 34 * Math.PI * 2, g = new THREE.Group(); stadium.add(g);
    for (let k = 0; k < prof.length - 2; k++) {
      const a = ell(prof[k][0] * 1.012, th, prof[k][1]), b = ell(prof[k + 1][0] * 1.012, th, prof[k + 1][1]);
      kit.rod(g, a.toArray(), b.toArray(), 1.7, 0, { material: ribMat, shadow: true });
    }
    ribs.push(g);
  }
  // crowd in the stands
  const fans = [], rF = rng(17);
  for (let n = 0; n < 420; n++) {
    const th = rF() * Math.PI * 2, k = 1 + Math.floor(rF() * 11), f = 0.5 + k * 0.03 + 0.012;
    const p = kit.person(scene, ell(f, th, k * 2.6 + 2.6).toArray(), 1.3); p.visible = false; fans.push(p);
  }

  // ---------------- the leaning tower ----------------
  const towerG = new THREE.Group(); towerG.position.set(...TW.base); scene.add(towerG);
  const concMat = kit.mat(0xffffff, { unique: true }); concMat.map = towerTex('#ddd6c8', '#a79f90', '#56636f');
  const upperMat = kit.mat(0xffffff, { unique: true }); upperMat.map = towerTex('#ffffff', '#9a9a9a', '#45505a');
  const NS = 22, segs = [];
  const CUT = 92 / TW.H;                          // concrete below 92 m, steel above
  for (let i = 0; i < NS; i++) {
    const s0 = i / NS, s1 = (i + 1) / NS, sm = (s0 + s1) / 2, A = spine(s0), B = spine(s1), T = tangent(sm);
    const m = new THREE.Mesh(new THREE.BoxGeometry(thick(sm), A.distanceTo(B) * 1.04, width(sm)), sm < CUT ? concMat : upperMat);
    m.position.copy(A.clone().add(B).multiplyScalar(0.5)); m.rotation.z = Math.atan2(-T.x, T.y); m.castShadow = m.receiveShadow = true;
    towerG.add(m); segs.push({ m, s0, upper: sm >= CUT });
    // window bands on the observatory (top) and fins on the sides
    if (sm > 0.84) for (const z of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(thick(sm) * 0.8, 1.6, 0.4), kit.mat(0x3d6f96, { roughness: 0.25 }));
      w.position.copy(m.position).setZ(z * (width(sm) / 2 + 0.1)); w.rotation.z = m.rotation.z; towerG.add(w); segs.push({ m: w, s0, upper: true, deco: true });
    } else if (i % 2 === 0) for (const z of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(thick(sm) + 0.6, 0.8, 0.6), kit.mat(0xbdb5a6));
      w.position.copy(A).setZ(z * (width(sm) / 2)); w.rotation.z = m.rotation.z; towerG.add(w); segs.push({ m: w, s0, upper: sm >= CUT, deco: true });
    }
  }
  // observatory cap
  const capP = spine(1);
  const cap = kit.box(towerG, [thick(1) + 2, 3, width(1) + 2], 0x9aa1a8, [capP.x, capP.y - 1.5, 0], { center: true }); cap.rotation.z = Math.atan2(-tangent(1).x, tangent(1).y);
  segs.push({ m: cap, s0: 0.99, upper: true, deco: true });
  // funicular rails on the back (upper face)
  const railMat = kit.mat(0x4a5058), rails = [];
  for (let i = 0; i < 40; i++) {
    const s0 = 0.02 + i / 40 * 0.86, s1 = 0.02 + (i + 1) / 40 * 0.86;
    for (const z of [-2.6, 2.6]) {
      const a = spine(s0).add(normal(s0).multiplyScalar(thick(s0) / 2 + 0.6)).setZ(z), b = spine(s1).add(normal(s1).multiplyScalar(thick(s1) / 2 + 0.6)).setZ(z);
      rails.push({ m: kit.rod(towerG, a.toArray(), b.toArray(), 0.5, 0, { material: railMat }), s0 });
    }
  }
  const railRed = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0 });
  // 92 m band
  const bandP = spine(CUT);
  const band = kit.box(towerG, [thick(CUT) + 1.4, 1.6, width(CUT) + 1.4], 0xe8402f, [bandP.x, bandP.y, 0], { center: true, unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  band.rotation.z = Math.atan2(-tangent(CUT).x, tangent(CUT).y); band.visible = false;
  // funicular cabin (stays level)
  const cabin = new THREE.Group(); towerG.add(cabin);
  kit.box(cabin, [6, 0.5, 4.6], 0x2f3439, [0, -2.25, 0], { center: true });
  kit.box(cabin, [6, 0.5, 4.6], 0xe8402f, [0, 2.25, 0], { center: true });
  for (const [x, z] of [[-2.9, -2.2], [2.9, -2.2], [-2.9, 2.2], [2.9, 2.2]]) kit.box(cabin, [0.3, 4.5, 0.3], 0xe8402f, [x, 0, z], { center: true });
  const glass = kit.mat(0xa9d3ee, { unique: true, transparent: true, opacity: 0.35, roughness: 0.1 });
  kit.box(cabin, [6, 4, 4.5], 0, [0, 0, 0], { center: true, material: glass });
  for (let k = 0; k < 4; k++) kit.person(cabin, [-1.8 + k * 1.2, -2, (k % 2 ? 1 : -1) * 0.9], 1);
  const cabinAt = s => spine(s).add(normal(s).multiplyScalar(thick(s) / 2 + 3.4));
  // foot of the tower: base block + force arrows (x-ray beat)
  const foot = kit.box(towerG, [46, 14, 40], 0xffffff, [6, 0, 0], { unique: true, transparent: true, opacity: 1 }); foot.material.map = towerTex('#cfc7b8', '#9a9183', '#6d7f8f');
  const arrows = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); g.position.set(-6 + k * 12, 0, 22); towerG.add(g);
    kit.box(g, [1.6, 12, 1.6], 0xe8402f, [0, 4, 0]);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5, 10), kit.mat(0xe8402f)); cone.rotation.z = Math.PI; cone.position.y = 2.5; g.add(cone);
    g.visible = false; arrows.push(g);
  }
  // Olympic flame on the stub (1976 flashback)
  const flame = new THREE.Mesh(new THREE.ConeGeometry(3, 9, 8), kit.mat(0xffa21f, { unique: true, emissive: 0xff7a00, emissiveIntensity: 1.2 }));
  towerG.add(flame); flame.visible = false;
  const stubS = 0.32;
  { const p = spine(stubS).add(normal(stubS).multiplyScalar(thick(stubS) / 2)); flame.position.set(p.x + 2, p.y + 5, 0); }

  // world helpers for the tower
  scene.updateMatrixWorld(true);
  const tw = (s, nOff = 0, z = 0) => { towerG.updateMatrixWorld(); return towerG.localToWorld(spine(s).add(normal(s).multiplyScalar(nOff)).setZ(z)); };
  const TIP = tw(1, thick(1) / 2 + 1.5), TOPC = tw(0.95);
  const FOOT = V(...TW.base);

  // ---------------- roofs ----------------
  // Kevlar roof: 10 fan sectors over the opening (y = rim), hung from the tip by 26 cables
  const kevMat = kit.mat(0xf2c27a, { unique: true, transparent: true, opacity: 1 }); kevMat.side = THREE.DoubleSide;
  const kev = new THREE.Group(); scene.add(kev); kev.position.set(0, ST.rim, 0);
  const sectors = [];
  for (let i = 0; i < 10; i++) {
    const a0 = i / 10 * Math.PI * 2, a1 = (i + 1) / 10 * Math.PI * 2;
    const m = new THREE.Mesh(sectorGeo(a0, a1, ST.open + 0.02, 7), kevMat); m.castShadow = true; kev.add(m);
    sectors.push({ m, mid: (a0 + a1) / 2 });
  }
  kev.visible = false;
  const cableMat = kit.mat(0x2b2f33), kevCables = [];
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(unitRodGeo, cableMat); scene.add(m); m.visible = false; kevCables.push({ m, th: i / 26 * Math.PI * 2 }); }
  const anchor = i => tw(0.97, -thick(0.97) / 2, (i / 25 - 0.5) * width(0.97) * 0.8);
  const FOLD = tw(0.8, -thick(0.8) / 2 - 16);
  const kevPose = k => {           // k: 0 = closed over the field, 1 = folded up under the tower
    kev.position.copy(V(0, ST.rim, 0).lerp(FOLD, k)); const sc = lerp(1, 0.14, k); kev.scale.set(sc, lerp(1, 2.5, k), sc); kev.rotation.z = -0.5 * k;
  };
  const updCables = (list, obj, f, r = 0.35, grow = 1) => {
    obj.updateMatrixWorld();
    list.forEach((c, i) => { const B = obj.localToWorld(V(ST.A * f * Math.cos(c.th), 0, ST.B * f * Math.sin(c.th))), A = anchor(i % 26); setSeg(c.m, A, A.clone().lerp(B, grow), r); });
  };

  // new steel roof (finale): ring + radial beams + membrane, lifted on six towers
  const steel = new THREE.Group(); scene.add(steel); steel.visible = false;
  const steelMat = kit.mat(0x8e959c);
  for (let i = 0; i < 24; i++) {
    const th = i / 24 * Math.PI * 2;
    kit.rod(steel, [0, 3, 0], ell(ST.open + 0.02, th, 0).toArray(), 0.8, 0, { material: steelMat, shadow: true });
    const a = ell(ST.open + 0.02, th), b = ell(ST.open + 0.02, th + Math.PI / 12);
    kit.rod(steel, a.toArray(), b.toArray(), 1.4, 0, { material: steelMat, shadow: true });
    const c = ell(0.3, th, 1.5), d = ell(0.3, th + Math.PI / 12, 1.5);
    kit.rod(steel, c.toArray(), d.toArray(), 0.8, 0, { material: steelMat });
  }
  const memMat = kit.mat(0xf6f4ef, { unique: true, transparent: true, opacity: 0.75 }); memMat.side = THREE.DoubleSide;
  for (let i = 0; i < 10; i++) steel.add(new THREE.Mesh(sectorGeo(i / 10 * Math.PI * 2, (i + 1) / 10 * Math.PI * 2, ST.open + 0.02, 3), memMat));
  const jacks = [];
  for (let i = 0; i < 6; i++) { const th = i / 6 * Math.PI * 2 + 0.3, p = ell(0.33, th); const j = kit.box(scene, [4, 1, 4], P.crane, [p.x, 0, p.z]); j.visible = false; jacks.push(j); }
  const steelCables = [];
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(unitRodGeo, cableMat); scene.add(m); m.visible = false; steelCables.push({ m, th: i / 24 * Math.PI * 2 }); }

  // ---------------- props for other beats ----------------
  const umb = umbrella(kit, scene, 52, 64, 0xff6b3d);
  // snow
  const NSN = 700, snow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 }), NSN);
  snow.frustumCulled = false; scene.add(snow); const rS = rng(3), flakes = [];
  for (let i = 0; i < NSN; i++) flakes.push([-130 + rS() * 260, rS() * 110, -110 + rS() * 280, 0.6 + rS() * 0.8]);
  const _o = new THREE.Object3D();
  const snowDome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xffffff, { unique: true }));
  snowDome.position.y = 0.1; snowDome.castShadow = snowDome.receiveShadow = true; scene.add(snowDome); snowDome.visible = false;
  const snowCap = shell(prof.map(([f, y]) => [f * 0.99, y + 0.6]), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0 })); scene.add(snowCap); snowCap.visible = false;
  // coins (the Big Owe)
  const CX = 70, CZ = 118, coins = [];
  for (let s = 0; s < 6; s++) for (let k = 0; k < 22; k++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.7, 18), kit.mat(0xf2c14e, { metalness: 0.4, roughness: 0.35 }));
    m.position.set(CX + (s % 3) * 6 - 6, 0.35 + k * 0.75, CZ + Math.floor(s / 3) * 6 - 3); m.castShadow = true; scene.add(m); m.visible = false; coins.push({ m, s, k });
  }
  const payer = kit.person(scene, [CX - 12, 0, CZ + 2], 1.3); payer.visible = false;

  // Gus + bubbles
  const gus = kit.pigeon(scene, 3.2); gus.visible = false;
  const grump = kit.bubble(scene, 'Not another roof!', [0, 0, 0], 5); grump.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 5.5); next.visible = false;
  const brr = kit.bubble(scene, 'Brrr!', [0, 0, 0], 3); brr.visible = false;
  const shivers = kit.crowd(scene, 40, [-40, -20, 40, 20], 0, 44); shivers.forEach(p => { p.visible = false; p.scale.setScalar(1.5); });

  // labels
  const L = (txt, h, opts) => { const s = kit.label(scene, txt, [0, 0, 0], h, opts); s.visible = false; return s; };
  const lbl45 = L('45°', 12), lbl26 = L('26 CABLES', 12), warn = L('!', 16, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl166 = L('166,000 t', 8), lblHeavy = L('TOO HEAVY', 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblConc = L('CONCRETE ↓ 92 m', 6), lblSteel = L('STEEL ↑', 6, { color: '#cfe4f6' });
  const lbl266 = L('266 m RAIL', 3), lbl165 = L('165 m UP', 3.4);
  const lbl1976 = L('1976', 9), lbl1987 = L('1987', 12), lbl1998 = L('1998', 12, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl30 = L('30 YEARS', 4.2), lblOwe = L('THE BIG OWE', 4.2);
  const lbl3300 = L('3,300 t', 16);
  const title = L('OLYMPIC STADIUM', 34), sub = L('Montreal · 1976', 20);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;

  // ---------------- timeline ----------------
  on(t => {
    focusSun(-40, 0);
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // S0 umbrella wish; S1 the bowl rises
    umb.group.visible = t < T0(1) + 1.2;
    umb.set(0.5 + 0.5 * Math.sin(t * 2.4 - 1.2)); umb.group.rotation.y = t * 0.6;
    umb.group.scale.setScalar(Math.max(0.001, 1 - prog(t, T0(1) + 0.2, 1.0, ease.in)));
    const rise = t < T0(1) ? 0 : 1;
    ribs.forEach((g, i) => { const k = t < T0(1) ? 0 : prog(t, T0(1) + 0.1 + i * 0.045, 0.6, ease.back); g.visible = k > 0.001; g.scale.set(1, Math.max(0.001, k), 1); });
    const shK = t < T0(1) ? 0 : prog(t, T0(1) + 0.4, 1.8, ease.out);
    stadium.children.forEach(c => { if (!ribs.includes(c) && c !== field) { c.visible = shK > 0.001; c.scale.y = Math.max(0.001, shK); } });
    fans.forEach((p, n) => { p.visible = t >= T0(1) + 2 && !(t >= T0(2) && t < T0(4)); p.position.y = p.userData.y0 ?? (p.userData.y0 = p.position.y); if (t >= T0(15) && t < T0(16)) p.position.y += Math.abs(Math.sin(t * 7 + n)) * 0.5; });

    // S2-S3 snow globe
    const snowOn = t >= T0(2) && t < T0(4);
    snow.visible = snowOn;
    if (snowOn) { for (let i = 0; i < NSN; i++) { const f = flakes[i]; _o.position.set(f[0] + Math.sin(t * 1.3 + i) * 2, ((f[1] - t * 14 * f[3]) % 110 + 110) % 110, f[2]); _o.rotation.set(t + i, t * 0.7, 0); _o.updateMatrix(); snow.setMatrixAt(i, _o.matrix); } snow.instanceMatrix.needsUpdate = true; }
    const dome = prog(t, T0(2) + 0.3, D(3) + 0.8, ease.out);
    snowDome.visible = snowOn; snowDome.scale.set(ST.A * 0.5 * (0.2 + 0.8 * dome), Math.max(0.01, 11 * dome), ST.B * 0.5 * (0.2 + 0.8 * dome));
    snowCap.visible = snowOn; snowCap.material.opacity = 0.85 * dome;
    shivers.forEach((p, n) => { p.visible = t >= T0(3) && t < T0(4); const a = n / shivers.length * Math.PI * 2; const kk = 1 + (n % 3), f = 0.5 + kk * 0.03 + 0.015; p.position.set(ST.A * f * Math.cos(Math.PI + a * 0.25 - 0.1) + Math.sin(t * 40 + n) * 0.15, (kk + 1) * 2.6, ST.B * f * Math.sin(Math.PI + a * 0.25 - 0.1)); });
    brr.position.copy(ell(0.6, Math.PI + 0.5, 13)); show(brr, t, T0(3) + 1.0, T0(4));

    // tower: grows in S5, flashback stub in S15, otherwise complete
    const grow = t < T0(5) ? 0 : prog(t, T0(5) + 0.1, 2.4, ease.out);
    const stub = t >= T0(15) && t < T0(16);
    segs.forEach(sg => { sg.m.visible = stub ? sg.s0 < stubS : grow * 1.0001 > sg.s0 + 1 / NS * 0.5 || (sg.s0 === 0 && grow > 0); });
    rails.forEach(r => (r.m.visible = !stub && grow > r.s0 + 0.05));
    foot.visible = t >= T0(5);
    flame.visible = stub; flame.scale.set(1 + 0.2 * Math.sin(t * 17), 1 + 0.3 * Math.sin(t * 13), 1);
    // wobble (S7), sag when too heavy (S9-S10), back to normal with steel (S11)
    let rz = 0;
    if (t >= T0(7) && t < T0(8)) rz = -0.025 * Math.sin((t - T0(7)) * 6) * (0.4 + prog(t, T0(7), 1.2));
    const sag = t >= T0(9) && t < T0(11) + 1.2 ? prog(t, T0(9) + 0.8, 1.6, ease.inOut) * (1 - prog(t, T0(11) + 0.3, 0.9)) : 0;
    rz += -0.06 * sag + (sag > 0 ? Math.sin(t * 9) * 0.004 * sag : 0);
    towerG.rotation.z = rz;
    // materials: heavy dark concrete top (S9-S10), steel sweep (S11+)
    const steelK = t >= T0(11) ? prog(t, T0(11) + 0.4, 1.4) : 0;
    const heavy = sag;
    upperMat.color.setHex(0xddd6c8).lerp(new THREE.Color(0x77706a), heavy).lerp(new THREE.Color(0xa9bed0), steelK);
    upperMat.metalness = 0.35 * steelK; upperMat.roughness = 0.88 - 0.45 * steelK;
    band.visible = t >= T0(10) && t < T0(12);
    band.material.emissiveIntensity = 0.3 + 0.7 * Math.abs(Math.sin(t * 5));

    // S6 Kevlar roof: appears closed, then 26 cables hoist it up under the tower
    let kevOn = false, kevK = 0;
    if (t >= T0(6) && t < T0(15)) { kevOn = true; kevK = prog(t, T0(6) + 1.3, D(6) - 1.0, ease.inOut); }
    if (t >= T0(16) && t < T0(17)) { kevOn = true; kevK = 0; }
    kev.visible = kevOn;
    // S16: drops in (1987), flaps and tears, falls away (1998)
    const arrive = t >= T0(16) ? prog(t, T0(16) + 0.1, 1.0, ease.out) : 1;
    const tear = t >= T0(16) ? prog(t, T0(16) + 2.4, 1.4) : 0, drop = t >= T0(16) ? prog(t, T0(16) + 4.4, 1.5, ease.in) : 0;
    if (kevOn) {
      kevPose(kevK);
      if (t >= T0(16)) { kev.position.y = ST.rim + 60 * (1 - arrive) - 70 * drop; }
      kevMat.opacity = 1 - 0.8 * drop; kevMat.transparent = drop > 0;
      sectors.forEach((sc, i) => {
        const d = V(Math.cos(sc.mid), 0, Math.sin(sc.mid));
        sc.m.position.copy(d.multiplyScalar(tear * (5 + (i % 3) * 3))); sc.m.position.y = tear * Math.sin(t * 9 + i * 1.7) * 3;
        sc.m.rotation.set(tear * Math.sin(t * 8 + i) * 0.25, 0, tear * Math.cos(t * 7 + i) * 0.2);
      });
    }
    const cabOn = kevOn && !(t >= T0(16) && tear > 0.3);
    kevCables.forEach(c => (c.m.visible = cabOn));
    if (cabOn) updCables(kevCables, kev, ST.open + 0.02, 0.35, t < T0(16) ? prog(t, T0(6) + 0.3, 0.9, ease.out) : arrive);

    // S8 base x-ray and force arrows
    const xr = t >= T0(8) && t < T0(9) ? prog(t, T0(8), 0.5) : 0;
    foot.material.transparent = xr > 0; foot.material.opacity = 1 - 0.55 * xr; foot.material.color.setHex(xr > 0 ? 0xf0a070 : 0xffffff);
    arrows.forEach((g, k) => { g.visible = xr > 0.3; g.position.y = 16 - ((t * 9 + k * 4) % 12); });

    // S13-S14 funicular ride (2 minutes squeezed into a few seconds)
    const ride = prog(t, T0(13) + 0.4, (T0(14) + 2.2) - (T0(13) + 0.4), ease.inOut);
    const cs = t < T0(13) ? 0.04 : lerp(0.04, 0.87, ride);
    cabin.position.copy(cabinAt(cs)); cabin.rotation.z = -towerG.rotation.z;
    cabin.visible = t >= T0(5) + 2.5 && !stub;

    // S17 Gus on the tip; S20-S21 Gus again for the outro
    gus.visible = false;
    if (t >= T0(20) && t < T0(21)) { /* hidden in the wide hero */ }
    if (t >= T0(17) && t < T0(18)) {
      const k = prog(t, T0(17), 1.3, ease.out); gus.visible = true;
      gus.position.set(TIP.x + lerp(-40, 0, k), TIP.y + lerp(25, 0, k), TIP.z + lerp(30, 0, k)); gus.rotation.y = 0.9; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(21) - 0.2) {
      const k = prog(t, T0(21) - 0.2, 1.2, ease.out); gus.visible = true;
      gus.position.set(TIP.x + lerp(50, 0, k), TIP.y + lerp(30, 0, k), TIP.z + lerp(40, 0, k)); gus.rotation.y = 0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    grump.position.set(TIP.x + 1, TIP.y + 6, TIP.z + 1); show(grump, t, T0(17) + 1.6, T0(18));
    next.position.set(TIP.x + 1, TIP.y + 6, TIP.z + 1); show(next, t, T0(21) + 0.3, 1e9);

    // S18 coins stack up
    coins.forEach(c => { const ta = T0(18) + 0.2 + c.k * 0.11 + c.s * 0.05; c.m.visible = t >= ta && t < T0(19); if (c.m.visible) c.m.position.y = 0.35 + c.k * 0.75 + 8 * (1 - prog(t, ta, 0.25, ease.in)); });
    payer.visible = t >= T0(18) && t < T0(19); payer.rotation.y = Math.sin(t * 3) * 0.4;

    // S19 steel roof lifted on six towers, then hung from the tower; stays for the finale
    const lift = t >= T0(19) ? prog(t, T0(19) + 0.5, D(19) - 1.6, ease.inOut) : 0;
    steel.visible = t >= T0(19); steel.position.y = lerp(1, ST.rim, lift);
    jacks.forEach(j => { j.visible = t >= T0(19) && t < T0(20); j.scale.y = Math.max(1, steel.position.y); j.position.y = 0; });
    const hang = t >= T0(19) ? prog(t, T1(19) - 1.3, 1.2, ease.out) : 0;
    steelCables.forEach(c => (c.m.visible = hang > 0.01));
    if (hang > 0.01) updCables(steelCables, steel, ST.open + 0.02, 0.4, hang);

    // labels
    const b45 = tw(0.12, -thick(0.12) / 2 - 18); lbl45.position.copy(b45); show(lbl45, t, T0(5) + 1.6, T0(6));
    lbl26.position.set(-30, 128, 20); show(lbl26, t, T0(6) + 0.6, T0(7));
    warn.position.copy(TIP).add(V(8, 10, 0)); show(warn, t, T0(7) + 0.4, T0(8));
    lbl166.position.copy(FOOT).add(V(10, 26, 26)); show(lbl166, t, T0(8) + 1.4, T0(9));
    lblHeavy.position.copy(tw(0.9, 0)).add(V(0, 20, 8)); show(lblHeavy, t, T0(9) + 1.2, T0(10));
    lblConc.position.copy(tw(CUT, 0, 0)).add(V(4, -8, 24)); show(lblConc, t, T0(11) + 0.4, T0(12));
    lblSteel.position.copy(tw(CUT, 0, 0)).add(V(14, 14, 24)); show(lblSteel, t, T0(11) + 1.6, T0(12));
    const cw = towerG.localToWorld(cabin.position.clone()); lbl266.position.copy(cw).add(V(0, 7, 4)); show(lbl266, t, (at(/^(two|266)/i, T0(13)) ?? T0(13) + 1) , T0(14));
    lbl165.position.copy(cw).add(V(0, 8, 4)); show(lbl165, t, (at(/^(one|165)/i, T0(14) + 1) ?? T0(14) + 3), T0(15));
    lbl1976.position.set(-80, 64, -20); show(lbl1976, t, (at(/^(nineteen|1976)/i, T0(15)) ?? T0(15) + 1.5), T0(16));
    lbl1987.position.set(0, ST.rim + 34, 0); show(lbl1987, t, T0(16) + 0.6, T0(16) + 2.6);
    lbl1998.position.set(0, ST.rim + 34, 0); show(lbl1998, t, Math.max(T0(16) + 2.7, at(/^(nineteen|1998)/i, T0(16) + 3) ?? 0), T0(17));
    lbl30.position.set(CX, 26, CZ); show(lbl30, t, T0(18) + 0.4, (at(/^(owe|owe\.)/i, T0(18)) ?? T0(18) + 3) - 0.6);
    lblOwe.position.set(CX, 26, CZ); show(lblOwe, t, (at(/^(owe|owe\.)/i, T0(18)) ?? T0(18) + 3) - 0.6, T0(19));
    lbl3300.position.set(0, ST.rim + 36, 0); show(lbl3300, t, T0(19) + 1.4, T0(20));
    title.position.set(-30, 230, 0); show(title, t, T0(20) + 0.5, T0(21));
    sub.position.set(-30, 182, 0); show(sub, t, T0(20) + 1.0, T0(21));
  });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tip = TIP, mid = tw(0.55), cut = tw(CUT);
  dir.add({ t0: 0, from: { pos: [205, 3.2, 158], look: [130, 4, 146] }, to: { pos: [95, 26, 122], look: [0, 40, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 230, radius2: 175, height: 70, height2: 120, a0: 0.95, a1: 0.25, lookY: 10 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [30, 60, 40], look: [-30, 6, -15] }, to: { pos: [-18, 20, 2], look: [-50, 8, -28] }, push: 0.05 })
    .add({ t0: T0(4), from: { pos: [-175, 6, 60], look: [-140, 9, 0] }, to: { pos: [-150, 95, 150], look: [-70, 95, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(6), from: { pos: [120, 120, 170], look: [-10, 70, 0] }, to: { pos: [70, 95, 120], look: [-20, 85, 0] }, drift: 0.3 })
    .add({ t0: T0(7), from: { pos: [tip.x + 50, tip.y + 20, 55], look: [tip.x - 5, tip.y - 5, 0] }, to: { pos: [tip.x + 25, tip.y + 6, 32], look: [tip.x - 6, tip.y - 6, 0] }, push: 0.05 })
    .add({ t0: T0(8), from: { pos: [FOOT.x - 75, 30, 80], look: [FOOT.x + 4, 12, 0] }, to: { pos: [FOOT.x + 5, 8, 58], look: [FOOT.x + 10, 16, 0] }, push: 0.05, drift: 0.45 })
    .add({ t0: T0(9), orbit: { center: [mid.x, 0, 0], radius: 110, radius2: 80, height: 125, height2: 100, a0: 0.0, a1: 1.3, lookY: mid.y + 15 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [cut.x + 45, cut.y - 8, 85], look: [cut.x, cut.y, 0] }, to: { pos: [cut.x + 22, cut.y + 14, 66], look: [cut.x + 6, cut.y + 12, 0] }, push: 0 })
    .follow(T0(12), (t, u) => {
      const c = towerG.localToWorld(cabin.position.clone());
      const T = tangent(clamp((cabin.position.y) / TW.H)); const a = 0.3 + 2.2 * u;
      return { pos: [c.x - 16 * Math.cos(a) - 4, c.y + 8 + 4 * u, c.z + 20 * Math.sin(a) + 4], look: [c.x + T.x * 8, c.y + T.y * 8 + 1, 0] };
    })
    .add({ t0: T0(15), from: { pos: [55, 40, -40], look: [-115, 36, 5] }, to: { pos: [-25, 50, -38], look: [-125, 42, 10] }, push: 0, drift: 0.3 })
    .add({ t0: T0(16), from: { pos: [90, 120, 140], look: [0, 45, 0] }, to: { pos: [55, 78, 95], look: [0, 36, 0] }, drift: 0.3 })
    .add({ t0: T0(17), from: { pos: [tip.x + 40, tip.y + 2, 30], look: [tip.x, tip.y - 4, 0] }, to: { pos: [tip.x + 8, tip.y + 6, 17], look: [tip.x, tip.y + 2.5, 0] }, push: 0, drift: 0.8 })
    .add({ t0: T0(18), from: { pos: [CX + 34, 9, CZ + 40], look: [CX, 6, CZ] }, to: { pos: [CX + 14, 18, CZ + 28], look: [CX, 10, CZ] }, drift: 0.35 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 150, radius2: 115, height: 55, height2: 85, a0: 2.2, a1: 1.5, lookY: 38 }, push: 0 })
    .add({ t0: T0(20), orbit: { center: [-30, 0, 0], radius: 215, radius2: 175, height: 30, height2: 75, a0: 0.25, a1: 1.05, lookY: 128 }, push: 0, drift: 0 })
    .add({ t0: T0(21), from: { pos: [tip.x + 42, tip.y - 16, 44], look: [tip.x, tip.y, 0] }, to: { pos: [tip.x + 9, tip.y + 7, 13], look: [tip.x, tip.y + 3, 0] }, push: 0, drift: 1.2 });

  const nums = [[/^(forty|45)/i, T0(5)], [/^(twenty|26)/i, T0(6)], [/^(one|166)/i, T0(8)], [/^(ninety|92)/i, T0(11)], [/^(two|266)/i, T0(13)], [/^(one|165)/i, T0(14) + 1], [/^(nineteen|1976)/i, T0(15)], [/^(nineteen|1987)/i, T0(16)], [/^(thirty|30)/i, T0(18)], [/^(three|3)/i, T0(19)]];
  dir.punch([T0(2), T0(4), T0(7), T0(10), T0(12), ...nums.map(([re, a]) => at(re, a)), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(5) + 1.6, T0(6) + 0.6, T0(8) + 1.4, T0(11) + 0.4, T0(16) + 0.6, T0(17) + 1.6, T0(18) + 0.4, T0(19) + 1.4, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: T0(7) + 0.4, type: 'ding' }, { t: T0(14) + 2.2, type: 'ding' }, { t: T0(16) + 4.4, type: 'thud' }, { t: T1(19) - 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

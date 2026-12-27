// Kowloon Walled City — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, jet as makeJet, facadeTexture, staticTexture, antenna } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.add(camera);                                    // so HUD labels can ride on the camera

  // ---------------- grid ----------------
  const C = 9, NX = 25, NZ = 12, H = 3.0, CAP = 14;
  const X0 = -NX * C / 2, Z0 = -NZ * C / 2;              // x in [-112.5, 112.5], z in [-54, 54]
  const cxOf = i => X0 + C / 2 + i * C, czOf = j => Z0 + C / 2 + j * C;
  const ALLEY_Z = 0, ALLEY_X = cxOf(8) + C / 2, AW = 1.2;   // main E-W alley (z = 0) and a N-S alley at x = -31.5
  const GI = 17, GJ = 11;                                 // Gus's building (south edge)
  const WALK_I = 17;                                      // column the roof-walker follows

  // ---------------- world ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.water(scene, [3000, 1400], [0, -0.3, 1300]);
  kit.plane(scene, [NX * C + 6, NZ * C + 6], 0xcdbd9f, [0, 0.0, 0]);       // the site
  // roads around the site
  const road = 0x6b6f73;
  kit.plane(scene, [420, 11], road, [0, 0.02, 62]); kit.plane(scene, [420, 11], road, [0, 0.02, -62]);
  kit.plane(scene, [11, 300], road, [122, 0.02, 0]); kit.plane(scene, [11, 300], road, [-122, 0.02, 0]);
  // Kowloon City around (low, because of the same flight path)
  const cityOpts = { minH: 12, maxH: 40, cell: 20, fill: 0.85 };
  kit.city(scene, [-520, -460, 520, -72], { ...cityOpts, seed: 4 });
  kit.city(scene, [-520, 72, -60, 420], { ...cityOpts, seed: 5 });
  kit.city(scene, [60, 72, 520, 420], { ...cityOpts, seed: 8 });
  kit.city(scene, [-60, 200, 60, 420], { ...cityOpts, seed: 9 });
  kit.plane(scene, [110, 140], 0xd9d4cb, [0, 0.01, 135]);            // plaza in front of the site
  kit.city(scene, [-520, -72, -132, 72], { ...cityOpts, seed: 6 });
  kit.city(scene, [132, -72, 520, 72], { ...cityOpts, seed: 7 });
  // Kai Tak runway out in the harbour
  const rw = kit.box(scene, [1400, 0.6, 60], 0x8d9196, [500, -0.3, 760]); rw.rotation.y = -0.42;
  const cars = [];
  for (let n = 0; n < 26; n++) {
    const side = n % 4, c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ c, side, o: n * 41, v: 9 + (n % 5) * 1.5 });
  }
  on(t => cars.forEach(k => {
    const L = k.side < 2 ? 400 : 280, s = (((k.o + k.v * t) % L) + L) % L - L / 2;
    if (k.side === 0) { k.c.position.set(s, 0, 59.5); k.c.rotation.y = 0; }
    else if (k.side === 1) { k.c.position.set(-s, 0, -59.5); k.c.rotation.y = Math.PI; }
    else if (k.side === 2) { k.c.position.set(119.5, 0, s); k.c.rotation.y = -Math.PI / 2; }
    else { k.c.position.set(-119.5, 0, -s); k.c.rotation.y = Math.PI / 2; }
  }));

  // ---------------- the walled city: buildings made of storeys ----------------
  const r = rng(1987);
  const bl = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const cx = cxOf(i), cz = czOf(j);
    // final footprint (overlapping neighbours so the block fuses), trimmed at the alleys and site edge
    let x0 = cx - C / 2 - 0.15, x1 = cx + C / 2 + 0.15, z0 = cz - C / 2 - 0.15, z1 = cz + C / 2 + 0.15;
    if (i === 0) x0 = cx - C / 2; if (i === NX - 1) x1 = cx + C / 2; if (j === 0) z0 = cz - C / 2; if (j === NZ - 1) z1 = cz + C / 2;
    if (j === 5) z1 = ALLEY_Z - AW; if (j === 6) z0 = ALLEY_Z + AW;
    if (i === 8) x1 = ALLEY_X - AW; if (i === 9) x0 = ALLEY_X + AW;
    const ring = Math.max(Math.abs(i - 12) / 6.5, Math.abs(j - 5.5) / 3.6);
    const house = ring > 0.8 && ring < 1.25 && (i + j) % 2 === 0;
    const court = ring < 0.8;
    let F = 10 + Math.floor(r() * 5);                     // 10..14 storeys
    if (r() < 0.16) F = 15 + Math.floor(r() * 3);         // a few overshoot (trimmed later)
    if (court) F = 9 + Math.floor(r() * 5);
    if (i === GI && j === GJ) F = 12;
    if (j === GJ && (i === GI - 1 || i === GI + 1)) F = 14;
    if (j === 10 && i >= 14 && i <= 20) F = Math.min(F, 12 + ((i + j) % 2));
    const h1 = house ? 1 + Math.floor(r() * 2) : 0;
    const h3 = house ? 3 + Math.floor(r() * 3) : (!court && r() < 0.5 ? 1 + Math.floor(r() * 3) : 0);
    const h4 = court ? 0 : Math.max(h3, 5 + Math.floor(r() * 5));
    const ss = house ? 6 : 5 + r() * 2;
    bl.push({
      i, j, house, court, F, Ff: Math.min(F, CAP), h: [h1, h3, h4, F],
      fx: (x0 + x1) / 2, fz: (z0 + z1) / 2, fw: x1 - x0, fd: z1 - z0,
      ex: cx + (r() - 0.5) * 2, ez: cz + (r() - 0.5) * 2, ew: ss, ed: ss * (0.8 + r() * 0.4),
      fuseT: 0, col: new THREE.Color([0xf1ebdf, 0xe2ddd2, 0xd6e3dc, 0xecd6cc, 0xd8d2c4, 0xc9d1d4, 0xeee2c2][Math.floor(r() * 7)]),
      variant: r() < 0.55 ? 0 : 1, rs: r(), lv: [],
    });
  }
  const bAt = (i, j) => bl[j * NX + i];
  const phases = [[T0(1) + 0.2, T1(1) - 0.2], [T0(3) + 0.2, T1(3) + 0.1], [T0(4) + 0.2, T0(6) - 0.2], [T0(6) + 0.1, T0(6) + 3.6]];
  bl.forEach(b => {
    b.fuseT = T0(5) + 0.15 + b.rs * 1.6 + (b.court ? 1.2 : 0);
    let prev = 0;
    b.h.forEach((hk, ph) => {
      hk = Math.max(prev, hk); const [a, z] = phases[ph], n = hk - prev;
      for (let L = prev; L < hk; L++) {
        const k = n > 1 ? (L - prev) / (n - 1) : 0;
        const ta = a + (z - a) * (b.rs * 0.45 + 0.5 * k);
        const big = ph === 2 ? 1.3 : 0.5;
        const tint = b.col.clone().multiplyScalar(0.9 + r() * 0.12);
        b.lv.push({ L, ta, jx: (r() - 0.5) * big, jz: (r() - 0.5) * big, jr: (r() - 0.5) * (ph === 2 ? 0.16 : 0.05), jw: (r() - 0.5) * 0.7, tint, trim: L >= CAP });
      }
      prev = hk;
    });
  });
  // instanced storeys (two facade variants)
  const storeyGeo = new THREE.BoxGeometry(1, 1, 1);
  const vMeshes = [0, 1].map(v => {
    const tex = facadeTexture(v, 7 + v * 31);
    const count = bl.filter(b => b.variant === v).reduce((s, b) => s + b.lv.length, 0);
    const m = new THREE.InstancedMesh(storeyGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), count);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    let k = 0; bl.filter(b => b.variant === v).forEach(b => b.lv.forEach(l => { l.mesh = m; l.k = k++; m.setColorAt(l.k, l.tint); }));
    return m;
  });
  const roofs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff), bl.length);
  roofs.castShadow = roofs.receiveShadow = true; roofs.frustumCulled = false; scene.add(roofs);
  const roofCol = new THREE.Color(0xb9b2a6), tileCol = new THREE.Color(0xb5654a), redCol = new THREE.Color(0xff3b2a);
  bl.forEach((b, n) => roofs.setColorAt(n, roofCol));

  const O = new THREE.Object3D(), tmpC = new THREE.Color();
  let lastRed = -1;
  // global sink for the park beat (0 = standing, 1 = gone)
  const sinkK = t => prog(t, T0(17) + 0.25, 2.2, ease.inOut) * (1 - prog(t, T0(18) + 0.05, 1.3, ease.out));
  function updateCity(t) {
    const sk = sinkK(t), ys = Math.max(0.001, 1 - sk);
    const red = t >= T0(8) + 0.5 && t < T0(8) + 1.6;
    const trimK = prog(t, T0(8) + 1.6, 0.45, ease.in);
    bl.forEach((b, n) => {
      const fk = prog(t, b.fuseT, 2.0, ease.inOut);
      const cx = lerp(b.ex, b.fx, fk), cz = lerp(b.ez, b.fz, fk), w = lerp(b.ew, b.fw, fk), d = lerp(b.ed, b.fd, fk);
      const jk = lerp(1, 0.28, fk);
      let top = -1;
      for (const l of b.lv) {
        let vis = t >= l.ta, s = 1;
        if (l.trim) s = 1 - trimK;
        if (s < 0.01) vis = false;
        if (!vis) { O.position.set(0, -50, 0); O.scale.setScalar(0.001); O.rotation.set(0, 0, 0); }
        else {
          const drop = 1 - ease.out(prog(t, l.ta, 0.35));
          const y = (l.L * H + 7 * drop) * ys;
          O.position.set(cx + l.jx * jk, y + H * ys * s / 2, cz + l.jz * jk);
          O.rotation.set(0, l.jr * jk, 0);
          O.scale.set(w + l.jw * jk, H * ys * s, d + l.jw * jk * 0.6);
          top = Math.max(top, y + H * ys * s);
        }
        O.updateMatrix(); l.mesh.setMatrixAt(l.k, O.matrix);
        if (l.trim && red !== (lastRed === 1)) l.mesh.setColorAt(l.k, red ? redCol : l.tint);
      }
      if (top < 0) { O.position.set(0, -50, 0); O.scale.setScalar(0.001); }
      else { O.position.set(cx, top + 0.2, cz); O.scale.set(w + 0.35, 0.4, d + 0.35); }
      O.rotation.set(0, 0, 0); O.updateMatrix(); roofs.setMatrixAt(n, O.matrix);
      roofs.setColorAt(n, b.house && t < T0(4) + 1.5 ? tileCol : roofCol);
    });
    lastRed = red ? 1 : 0;
    vMeshes.forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    roofs.instanceMatrix.needsUpdate = true; roofs.instanceColor.needsUpdate = true;
    const gone = sk > 0.97; vMeshes.forEach(m => (m.visible = !gone)); roofs.visible = !gone;
  }
  on(updateCity);
  const roofY = b => b.Ff * H + 0.4;                        // final roof surface

  // ---------------- people ----------------
  const crowd = [];
  const rc = rng(33);
  for (let n = 0; n < 260; n++) {
    const p = kit.person(scene, [0, 0, 0]);
    crowd.push({ p, x: -32 + rc() * 64, z0: rc() * 120, v: 1.6 + rc() * 0.9, ph: rc() * 6 });
  }
  on(t => crowd.forEach(c => {
    const vis = t < T0(4);
    c.p.visible = vis; if (!vis) return;
    const z = 110 - ((c.z0 + c.v * t * 2.2) % 120);       // walk from the street (z=110) into the site (z=-10)
    c.p.position.set(c.x + Math.sin(t * 0.7 + c.ph) * 0.6, Math.abs(Math.sin(t * 8 + c.ph)) * 0.12, z);
    c.p.rotation.y = Math.PI; c.p.visible = z > -10 && z < 108;
  }));

  // ---------------- jets on the approach ----------------
  const plane = makeJet(kit, scene, 1.1, 0xd8443a);
  const jdir = new THREE.Vector3(1, -0.075, 0.55).normalize();
  const passes = [
    { tc: 1.7, p: new THREE.Vector3(-6, 22, 58) },
    { tc: T0(7) + 2.3, p: new THREE.Vector3(-20, CAP * H + 22, -6) },
    { tc: T0(18) + 2.6, p: new THREE.Vector3(10, CAP * H + 26, 10) },
  ];
  on(t => {
    const ps = passes.find(q => Math.abs(t - q.tc) < 6);
    plane.visible = !!ps; if (!ps) return;
    plane.position.copy(ps.p).addScaledVector(jdir, (t - ps.tc) * 68);
    plane.rotation.set(0, Math.atan2(-jdir.z, jdir.x), 0); plane.rotateZ(-0.07);
  });

  // ---------------- alley: tubes, wires, shutters, pipes, people ----------------
  const alley = new THREE.Group(); scene.add(alley);
  const tubes = [];
  for (let x = -110; x <= 110; x += 3.2) for (const s of [-1, 1]) {
    if (Math.abs(x - ALLEY_X) < 2) continue;
    const m = kit.box(alley, [1.3, 0.13, 0.13], 0, [x + s * 0.6, 2.9, s * (AW - 0.12)], { material: kit.mat(0xf4fbff, { unique: true, emissive: 0xdff2ff, emissiveIntensity: 0 }), center: true });
    m.castShadow = false; tubes.push(m);
  }
  const ra = rng(9);
  for (let x = -110; x <= 110; x += 4.5) for (const s of [-1, 1]) {
    const m = kit.box(alley, [3.6, 2.5, 0.12], [0x7b8a93, 0xc9573f, 0x3f7fb5, 0x8c9a6f, 0xd9a637][Math.floor(ra() * 5)], [x, 0, s * (AW - 0.08)]);
    m.castShadow = false;
  }
  const wireMat = kit.mat(0x2a2d30);
  for (let n = 0; n < 110; n++) {
    const x = -108 + ra() * 216, y = 4 + Math.pow(ra(), 1.4) * 26, dx = (ra() - 0.5) * 4;
    kit.rod(alley, [x, y, -AW], [x + dx, y + (ra() - 0.5) * 1.5, AW], 0.04 + ra() * 0.05, 0, { material: wireMat });
  }
  const pipeMat = kit.mat(0x8f969c);
  for (let n = 0; n < 26; n++) {
    const s = n % 2 ? 1 : -1, y = 3.6 + ra() * 5, x = -108 + ra() * 140;
    kit.rod(alley, [x, y, s * (AW - 0.2)], [x + 25 + ra() * 50, y, s * (AW - 0.2)], 0.09, 0, { material: pipeMat });
  }
  alley.visible = false;
  const alleyPeople = [];
  for (let n = 0; n < 18; n++) alleyPeople.push({ p: kit.person(scene, [0, 0, 0], 1.0), x0: -100 + n * 11.3, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3), z: n % 2 ? 0.45 : -0.45 });
  on(t => {
    alley.visible = t >= T0(9) && t < T0(17);
    alleyPeople.forEach(a => {
      a.p.visible = t >= T0(9) && t < T0(12);
      const x = -100 + (((a.x0 + 100 + a.v * t) % 200) + 200) % 200; a.p.position.set(x, Math.abs(Math.sin(t * 7 + a.x0)) * 0.08, a.z); a.p.rotation.y = a.v > 0 ? 0 : Math.PI;
    });
    // tubes: one flickers on "Easy fix", then a wave runs down the alley
    tubes.forEach((m, n) => {
      const x = m.position.x;
      let k = 0;
      if (t >= T0(10) + 0.25 && Math.abs(x - 26) < 1.8) k = (Math.sin(t * 50) > -0.2 || t > T0(10) + 0.8) ? 1 : 0;
      const tw = T0(11) + 0.2 + (30 - x) / 32;
      if (t >= tw) k = Math.sin((t - tw) * 60) > -0.3 || t > tw + 0.25 ? 1 : 0;
      m.material.emissiveIntensity = t < T0(17) ? 2.2 * k : 0;
    });
  });

  // ---------------- water: well, pump, pipes, rooftop tanks ----------------
  const water = new THREE.Group(); scene.add(water);
  const WX = 40, FZ = NZ * C / 2 + 0.15;                    // south facade plane
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 1.0, 16), kit.mat(0x9a948a)); well.position.set(WX - 4, 0.5, FZ + 3.2); well.castShadow = true; water.add(well);
  kit.box(water, [2.0, 0.1, 2.0], 0x3f6f8e, [WX - 4, 0.95, FZ + 3.2]);
  const pump = kit.box(water, [1.8, 1.6, 1.4], 0x3d7f5a, [WX, 0, FZ + 2.4]);
  const flyw = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 12), kit.mat(0x2b2f33)); flyw.rotation.x = Math.PI / 2; flyw.position.set(WX + 1.1, 1.0, FZ + 2.4); water.add(flyw);
  const pipeRuns = [];
  const rw2 = rng(44);
  for (let n = 0; n < 7; n++) {
    const x = WX - 9 + n * 3.1 + (rw2() - 0.5), bi = Math.floor((x - X0) / C), b = bAt(clamp(bi, 0, NX - 1), NZ - 1), top = roofY(b) + 1.6;
    const z = FZ + 0.35 + (n % 3) * 0.18, kink = 6 + rw2() * 20;
    const pts = [[WX, 1.2, FZ + 1.7], [x, 1.2, z], [x, kink, z], [x + (rw2() - 0.5) * 4, kink + 2.5, z], [x + (rw2() - 0.5) * 4, top, z], [x, top, z - 4]];
    pts[4][0] = pts[3][0];
    const rods = [];
    for (let k = 0; k < pts.length - 1; k++) rods.push(kit.rod(water, pts[k], pts[k + 1], 0.13, 0, { material: kit.mat([0x9ba2a8, 0x6d7880, 0xb07a52][n % 3]) }));
    pipeRuns.push({ pts: pts.map(p => new THREE.Vector3(...p)), rods, n });
  }
  for (let n = 0; n < 22; n++) {                             // the tangle: short horizontal runs
    const y = 3 + rw2() * 34, x = WX - 14 + rw2() * 24;
    kit.rod(water, [x, y, FZ + 0.3 + rw2() * 0.5], [x + 3 + rw2() * 8, y + (rw2() - 0.5), FZ + 0.3 + rw2() * 0.5], 0.08, 0, { material: kit.mat(0x7f878d) });
  }
  const drops = [];
  const dropMat = kit.mat(0x4fb3ff, { emissive: 0x1a7fe0, emissiveIntensity: 0.9 });
  for (let n = 0; n < 42; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), dropMat); water.add(m); drops.push({ m, run: pipeRuns[n % pipeRuns.length], ph: n / 42 }); }
  water.visible = false;

  // rooftop tanks + antennas (instanced), and a few close-up props
  const rp = rng(77);
  const tankSpots = [], antSpots = [];
  const offWalk = (b, x) => !(b.i === WALK_I && Math.abs(x - cxOf(WALK_I)) < 2.2);
  bl.forEach(b => {
    const y = roofY(b);
    for (let k = 0; k < 1 + Math.floor(rp() * 2); k++) {
      const x = b.fx + (rp() - 0.5) * (b.fw - 3), z = b.fz + (rp() - 0.5) * (b.fd - 3);
      if (offWalk(b, x) && !(b.i === GI && b.j === GJ)) tankSpots.push({ x, y, z, r: 0.9 + rp() * 0.5, h: 1.6 + rp() * 1.2, b, c: [0x4f8fd6, 0xe9e6df, 0x8a9096][Math.floor(rp() * 3)] });
    }
    for (let k = 0; k < 2; k++) {
      const x = b.fx + (rp() - 0.5) * (b.fw - 2), z = b.fz + (rp() - 0.5) * (b.fd - 2);
      if (offWalk(b, x) && !(b.i === GI && b.j === GJ)) antSpots.push({ x, y, z, h: 3 + rp() * 3, rot: rp() * Math.PI, b });
    }
  });
  const tankMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0), kit.mat(0xffffff), tankSpots.length);
  tankMesh.castShadow = tankMesh.receiveShadow = true; tankMesh.frustumCulled = false; scene.add(tankMesh);
  tankSpots.forEach((s, n) => tankMesh.setColorAt(n, new THREE.Color(s.c)));
  const mastMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6).translate(0, 0.5, 0), kit.mat(0x5d6267), antSpots.length);
  const barMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 1), kit.mat(0x5d6267), antSpots.length * 3);
  for (const m of [mastMesh, barMesh]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
  const PF = new THREE.Vector3(cxOf(GI), 0, czOf(GJ));
  const propsHidden = t => t > T0(17) + 0.2 && t < T0(18) + 0.9;
  const propsPop = t => (t < T0(18) ? 1 : prog(t, T0(18) + 0.9, 0.5, ease.back));
  function updateRoofProps(t) {
    const hid = propsHidden(t), pp = propsPop(t);
    tankSpots.forEach((s, n) => {
      const ta = T0(12) + 0.8 + Math.hypot(s.x - WX, s.z - FZ) / 90;
      const k = hid ? 0 : prog(t, ta, 0.4, ease.back) * pp;
      if (k < 0.01) { O.position.set(0, -50, 0); O.scale.setScalar(0.001); }
      else { O.position.set(s.x, s.y, s.z); O.scale.set(s.r * k, s.h * k, s.r * k); }
      O.rotation.set(0, 0, 0); O.updateMatrix(); tankMesh.setMatrixAt(n, O.matrix);
    });
    antSpots.forEach((s, n) => {
      const ta = T0(14) + 0.3 + Math.hypot(s.x - PF.x, s.z - PF.z) / 60;
      const k = hid ? 0 : ease.out(clamp((t - ta) / 0.5)) * pp;
      if (k < 0.01) { O.position.set(0, -50, 0); O.scale.setScalar(0.001); O.rotation.set(0, 0, 0); O.updateMatrix(); mastMesh.setMatrixAt(n, O.matrix); for (let q = 0; q < 3; q++) barMesh.setMatrixAt(n * 3 + q, O.matrix); return; }
      const hh = s.h * k;
      O.position.set(s.x, s.y, s.z); O.rotation.set(0, 0, 0); O.scale.set(1, hh, 1); O.updateMatrix(); mastMesh.setMatrixAt(n, O.matrix);
      for (let q = 0; q < 3; q++) {
        O.position.set(s.x, s.y + hh - 0.2 - q * 0.65 * k, s.z); O.rotation.set(0, s.rot, 0); O.scale.set(1, 1, (2.4 - q * 0.5) * k); O.updateMatrix(); barMesh.setMatrixAt(n * 3 + q, O.matrix);
      }
    });
    for (const m of [tankMesh, mastMesh, barMesh]) m.instanceMatrix.needsUpdate = true;
  }
  on(updateRoofProps);

  // kids + laundry on the roofs near Gus's building
  const kids = [], laundry = [];
  const kidCells = [[GI - 2, GJ], [GI - 1, GJ - 1], [GI - 3, GJ - 1], [GI + 1, GJ - 1], [GI - 2, GJ - 2]];
  kidCells.forEach(([i, j], n) => {
    const b = bAt(i, j);
    for (let q = 0; q < 2; q++) kids.push({ p: kit.person(scene, [0, 0, 0], 0.72), b, ph: n * 1.7 + q * Math.PI, rr: 1.6 + q * 0.8 });
  });
  const clothCols = [0xff6b3d, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0xe86a5c, 0x9b7fd1];
  [[GI - 1, GJ], [GI, GJ - 1], [GI - 2, GJ - 1], [GI + 2, GJ], [GI - 3, GJ], [GI + 1, GJ - 2]].forEach(([i, j], n) => {
    const b = bAt(i, j), y = roofY(b), g = new THREE.Group(); g.position.set(b.fx - 1.5, y, b.fz + (n % 2 ? 2.2 : -2.2)); scene.add(g);
    kit.rod(g, [-3, 0, 0], [-3, 2.2, 0], 0.05, 0x6b7075); kit.rod(g, [3, 0, 0], [3, 2.2, 0], 0.05, 0x6b7075); kit.rod(g, [-3, 2.1, 0], [3, 2.1, 0], 0.025, 0x333333);
    const cl = [];
    for (let q = 0; q < 5; q++) { const piv = new THREE.Group(); piv.position.set(-2.3 + q * 1.15, 2.1, 0); g.add(piv); const m = kit.box(piv, [0.8, 1.0, 0.04], clothCols[(n * 2 + q) % clothCols.length], [0, -1.0, 0]); m.castShadow = true; cl.push(piv); }
    laundry.push({ g, cl, n });
  });
  on(t => {
    const show = t >= T0(13) && !propsHidden(t);
    kids.forEach(k => {
      k.p.visible = show && t >= T0(14) + 0.3; const a = t * 2.6 + k.ph, y = roofY(k.b);
      k.p.position.set(k.b.fx + Math.cos(a) * k.rr, y + Math.abs(Math.sin(t * 10 + k.ph)) * 0.25, k.b.fz + Math.sin(a) * k.rr); k.p.rotation.y = -a;
    });
    laundry.forEach(l => {
      const k = prog(t, T0(14) + 1.2 + l.n * 0.25, 0.4, ease.back) * propsPop(t);
      l.g.visible = show && k > 0.01; l.g.scale.setScalar(Math.max(0.01, k));
      l.cl.forEach((c, q) => (c.rotation.x = Math.sin(t * 5 + q + l.n) * 0.4));
    });
  });

  // Gus's antenna + TV screens on the facade below + angry neighbour
  const gb = bAt(GI, GJ), GY = roofY(gb);
  const gant = antenna(kit, scene, 5); gant.position.set(gb.fx + 1.5, GY, gb.fz + 2.6);
  const GTOP = new THREE.Vector3(gant.position.x, GY + 5 + 0.05, gant.position.z);
  const stTex = staticTexture();
  const tvMat = new THREE.MeshBasicMaterial({ map: stTex });
  const tvs = [];
  for (const i of [GI - 1, GI, GI + 1]) for (const L of [9, 10, 11]) {
    const b = bAt(i, GJ); if (L >= b.Ff) continue;
    for (const dx of [-2.2, 2.2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.25), tvMat); m.position.set(b.fx + dx, L * H + 1.75, FZ + 0.32); scene.add(m); tvs.push(m); }
  }
  const neighbour = kit.person(scene, [gb.fx - 2.6, GY, gb.fz + 3.0], 1.15);
  const grr = kit.bubble(scene, 'My show!', [gb.fx - 2.6, GY + 2.5, gb.fz + 3.0], 1.5);
  const gus = kit.pigeon(scene, 1.4);
  on(t => {
    gant.visible = t >= T0(14) && !propsHidden(t);
    const land = T0(15) + 1.5;
    const tvOn = t >= land + 0.25 && t < T0(16);
    tvs.forEach(m => (m.visible = t >= T0(14) && t < T0(16)));
    if (t >= T0(14) && t < T0(16)) stTex.paint(t, tvOn);
    // antenna wobbles when Gus lands
    const wob = t >= land ? Math.sin((t - land) * 14) * 0.18 * Math.exp(-(t - land) * 1.6) : 0;
    gant.rotation.set(wob, 0, wob * 0.6);
    neighbour.visible = t >= T0(15) && t < T0(16);
    grr.visible = t >= land + 1.0 && t < T0(16); if (grr.visible) kit.popScale(grr, prog(t, land + 1.0, 0.4, ease.back));
    // Gus: S15 flies in and lands; stays perched through the finale
    let gon = false;
    if (t >= T0(15) && t < T0(16)) {
      gon = true; const k = prog(t, T0(15), 1.5, ease.out);
      gus.position.set(GTOP.x + lerp(-22, 0, k), GTOP.y + lerp(9, 0, k) + Math.sin(wob) * 0.6, GTOP.z + lerp(10, 0, k));
      gus.rotation.y = lerp(-0.4, -1.2, k); gus.userData.flap(t, k < 0.97);
      gus.rotation.z = wob * 0.5;
    } else if (t >= T0(18)) {
      gon = !propsHidden(t) || t > T0(18) + 0.9;
      const k = prog(t, T0(18) + 0.9, 1.0, ease.out);
      gus.position.set(GTOP.x + lerp(14, 0, k), GTOP.y + lerp(12, 0, k), GTOP.z + lerp(-6, 0, k));
      gus.rotation.y = -1.25 + Math.sin(t * 2.2) * 0.25 * (k > 0.98); gus.userData.flap(t, k < 0.97); gus.rotation.z = 0;
    }
    gus.visible = gon;
  });

  // ---------------- stairs + bridges (finale) ----------------
  const bridges = new THREE.Group(); scene.add(bridges);
  const bridgeList = [];
  const span = (a, b, w, color) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const g = new THREE.Group(); g.position.copy(A).lerp(B, 0.5); bridges.add(g);
    const m = kit.box(g, [w, 0.3, len], color, [0, 0, 0], { center: true });
    for (const s of [-1, 1]) kit.box(g, [0.08, 1.0, len], 0x6b7075, [s * w / 2, 0.15, 0]);
    g.lookAt(B); return g;
  };
  // the walker's route along column WALK_I: stairs between roofs + a bridge across the main alley
  const WXc = cxOf(WALK_I), route = [];
  for (let j = 9; j >= 2; j--) route.push({ z: czOf(j), y: roofY(bAt(WALK_I, j)) });
  for (let k = 0; k < route.length - 1; k++) {
    const a = route[k], b = route[k + 1], zb = (a.z + b.z) / 2;
    if (Math.abs(a.y - b.y) < 0.1 && !(zb === ALLEY_Z)) continue;
    const half = zb === ALLEY_Z ? AW + 0.6 : 1.6;
    const g = span([WXc, a.y + 0.15, zb + half], [WXc, b.y + 0.15, zb - half], 1.6, zb === ALLEY_Z ? 0xff6b3d : 0x8d8578);
    bridgeList.push({ g, t: 0, z: zb });
  }
  const rbg = rng(12);
  for (const x of [-95, -70, -48, -12, 8, 26, 62, 80, 98]) {
    const L = 5 + Math.floor(rbg() * 7), y = L * H + 0.15;
    bridgeList.push({ g: span([x, y, AW + 0.3], [x, y, -AW - 0.3], 1.5, 0xff6b3d), t: 0, z: 0, x });
  }
  bridges.visible = false;
  // walker
  const walker = kit.person(scene, [0, 0, 0], 1.1);
  const zStart = route[0].z, zEnd = route[route.length - 1].z;
  const roofAtZ = z => {
    // piecewise: flat on each roof, linear ramp across the 3.2 m around each boundary
    for (let k = 0; k < route.length - 1; k++) {
      const a = route[k], b = route[k + 1], zb = (a.z + b.z) / 2, half = zb === ALLEY_Z ? AW + 0.6 : 1.6;
      if (z <= a.z && z > zb + half) return a.y;
      if (z <= zb + half && z >= zb - half) return lerp(a.y, b.y, (zb + half - z) / (2 * half));
    }
    return route[route.length - 1].y;
  };
  const walkZ = t => lerp(zStart, zEnd, prog(t, T0(16) + 0.3, D(16) + 0.3, ease.linear));
  on(t => {
    bridges.visible = t >= T0(16) && !propsHidden(t);
    bridgeList.forEach((b, n) => {
      const ta = b.x == null ? T0(16) + 0.1 + n * 0.12 : T0(16) + 0.9 + n * 0.25;
      const k = prog(t, ta, 0.4, ease.back) * propsPop(t); b.g.visible = k > 0.01; b.g.scale.setScalar(Math.max(0.01, k));
    });
    walker.visible = t >= T0(16) && t < T0(17);
    const z = walkZ(t); walker.position.set(WXc, roofAtZ(z) + Math.abs(Math.sin(t * 9)) * 0.15, z); walker.rotation.y = Math.PI / 2;
  });

  // ---------------- park ----------------
  const park = new THREE.Group(); scene.add(park);
  kit.box(park, [NX * C, 0.3, NZ * C], P.grass, [0, 0, 0]);
  kit.box(park, [NX * C - 30, 0.34, 4], 0xe8dcc0, [0, 0, 0]); kit.box(park, [4, 0.34, NZ * C - 20], 0xe8dcc0, [0, 0, 0]);
  const pond = kit.box(park, [30, 0.36, 16], P.water, [40, 0, -25], { roughness: 0.3 });
  const pav = new THREE.Group(); park.add(pav); pav.position.set(-50, 0, 20);
  kit.box(pav, [10, 0.6, 8], 0xd9d4cb, [0, 0, 0]); for (const [x, z] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) kit.box(pav, [0.5, 4, 0.5], 0x9c5a48, [x, 0.6, z]);
  const pr = kit.box(pav, [12, 0.8, 10], 0x3f6f5e, [0, 4.6, 0]);
  const parkTrees = [], rt = rng(95);
  for (let n = 0; n < 90; n++) {
    const x = -105 + rt() * 210, z = -48 + rt() * 96;
    if (Math.abs(x) < 4 || Math.abs(z) < 4 || (Math.abs(x - 40) < 17 && Math.abs(z + 25) < 10) || (Math.abs(x + 50) < 8 && Math.abs(z - 20) < 7)) continue;
    parkTrees.push({ g: kit.tree(park, [x, 0.3, z], 1.3 + rt() * 1.2), d: Math.hypot(x, z) });
  }
  on(t => {
    const k = prog(t, T0(17) + 1.0, 1.6, ease.out) * (1 - prog(t, T0(18), 0.6));
    park.visible = k > 0.01; park.scale.set(1, Math.max(0.01, k), 1);
    parkTrees.forEach(p => { const kk = prog(t, T0(17) + 1.2 + p.d / 70, 0.5, ease.back) * (1 - prog(t, T0(18), 0.5)); p.g.visible = kk > 0.01; p.g.scale.setScalar(Math.max(0.01, kk) * 1.5); });
  });

  // ---------------- water animation + shot-specific lighting ----------------
  on(t => {
    water.visible = t >= T0(12) && t < T0(17);
    const k = prog(t, T0(12) + 0.1, 0.9, ease.out);
    pipeRuns.forEach(pr2 => pr2.rods.forEach(rd => kit.growRod(rd, t >= T0(13) ? 1 : k)));
    flyw.rotation.y = t * 8;
    drops.forEach(d => {
      const pts = d.run.pts, u = (((t - T0(12)) * 0.22 + d.ph) % 1 + 1) % 1;
      d.m.visible = t >= T0(12) + 0.7 && t < T0(13) + 0.6;
      // walk along polyline by segment count
      const f = u * (pts.length - 1), s = Math.min(pts.length - 2, Math.floor(f));
      d.m.position.copy(pts[s]).lerp(pts[s + 1], f - s);
    });
    // dark alley (S9-S11)
    const dark = prog(t, T0(9) + 0.6, 1.4) * (1 - prog(t, T0(12), 0.2));
    hemi.intensity = (1.5 - 0.5 * prog(t, T0(18) - 0.3, 1.6)) * (1 - 0.72 * dark);
    sun.intensity = 2.6 * (1 - 0.55 * dark);
  });

  // ---------------- labels ----------------
  // HUD labels ride on the camera, placed in the top third of the frame (never in the caption band)
  const hud = (text, h, y) => { const s = kit.label(camera, text, [0, y, -10], h); s.visible = false; return s; };
  const lbl33 = hud('33,000 PEOPLE', 0.85, 3.05);
  const lbl300 = hud('≈ 300 BUILDINGS', 0.85, 3.05);
  const lbl14 = hud('14 STOREYS MAX', 0.85, 3.05);
  const title = hud('KOWLOON WALLED CITY', 0.78, 3.45);
  const sub = hud('Hong Kong', 0.55, 2.55);
  const capPlane = new THREE.Mesh(new THREE.BoxGeometry(NX * C + 20, 0.25, NZ * C + 20), kit.mat(0xff3b2a, { unique: true, transparent: true, opacity: 0.0, emissive: 0xff3b2a, emissiveIntensity: 0.4 }));
  capPlane.position.set(0, CAP * H + 0.1, 0); capPlane.castShadow = false; scene.add(capPlane);

  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const t33 = at(/^33/) ?? 1.5, t300 = at(/^300/, T0(6)) ?? T0(6) + 3.5, t14 = at(/^14/, T0(8)) ?? T0(8) + 1.5;
  const pop = (o, t, t0, t1, dur = 0.45) => { o.visible = t >= t0 && t < t1; if (o.visible) kit.popScale(o, prog(t, t0, dur, ease.back)); };
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    pop(lbl33, t, t33, T1(0) + 0.1);
    pop(lbl300, t, t300, T1(6) + 0.1);
    pop(lbl14, t, t14, T1(8) + 0.1);
    pop(title, t, T0(18) + 0.5, 1e9);
    pop(sub, t, T0(18) + 1.0, 1e9);
    capPlane.visible = t >= T0(8) && t < T1(8) + 0.1;
    capPlane.material.opacity = 0.45 * prog(t, T0(8) + 0.1, 0.4) * (1 - prog(t, T1(8) - 0.4, 0.4));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const gx = gb.fx, gz = gb.fz;
  // S0 hook: low behind the crowd as a jet roars overhead
  dir.add({ t0: 0, from: { pos: [12, 1.6, 104], look: [-30, 9, 52] }, to: { pos: [-6, 2.6, 64], look: [-2, 16, 8] }, ease: ease.linear, push: 0, drift: 0.45 })
    // S1 tidy houses around a courtyard
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 92, radius2: 66, height: 46, height2: 30, a0: -0.55, a1: 0.35, lookY: 0 }, push: 0 })
    // S2 small problem: more people at the gate
    .add({ t0: T0(2), from: { pos: [-14, 3.2, 92], look: [0, 3, 50] }, to: { pos: [-6, 2.2, 78], look: [0, 3.5, 42] }, ease: ease.linear, push: 0 })
    // S3 houses grow floors
    .add({ t0: T0(3), from: { pos: [62, 14, 58], look: [30, 6, 20] }, to: { pos: [44, 20, 46], look: [12, 10, 12] }, drift: 0.3 })
    // S4-S5 boxes drop on top, then the gaps start closing
    .add({ t0: T0(4), orbit: { center: [10, 0, 6], radius: 82, radius2: 60, height: 30, height2: 42, a0: 0.95, a1: 0.05, lookY: 12 }, push: 0 })
    // S6 fuse into one mass, pull out
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 95, radius2: 175, height: 40, height2: 95, a0: -0.25, a1: -1.15, lookY: 18 }, push: 0 })
    // S7 jet skims the roofs
    .follow(T0(7), (t, u) => {
      const jp = plane.visible ? plane.position : new THREE.Vector3(-100, 80, -60);
      const pos = [lerp(-66, -48, u), CAP * H + 7 + 2 * u, lerp(18, 26, u)];
      const roof = new THREE.Vector3(-20, CAP * H, -20), look = roof.clone().lerp(jp, 0.62);
      return { pos, look: look.toArray() };
    })
    // S8 the ceiling: towers above fourteen storeys get trimmed
    .add({ t0: T0(8), from: { pos: [-95, CAP * H + 6, 112], look: [-25, CAP * H - 4, 20] }, to: { pos: [30, CAP * H + 10, 100], look: [-5, CAP * H - 6, 10] }, drift: 0.1 })
    // S9 dive into the alley
    .add({ t0: T0(9), from: { pos: [82, 58, 0.0], look: [55, 26, 0] }, to: { pos: [52, 2.6, 0.0], look: [30, 3.5, 0] }, ease: ease.inOut, push: 0, drift: 0 })
    // S10-S11 down the alley as the tubes switch on
    .add({ t0: T0(10), from: { pos: [36, 2.0, 0.0], look: [24, 3.0, 0] }, to: { pos: [-4, 3.0, 0.0], look: [-18, 3.6, 0] }, ease: ease.linear, push: 0, drift: 0 })
    // S12 well, pump, pipes up to the tanks
    .add({ t0: T0(12), from: { pos: [WX + 6, 2.2, FZ + 14], look: [WX - 3, 5, FZ] }, to: { pos: [WX + 9, roofY(bAt(GI - 2, GJ)) + 3, FZ + 18], look: [WX - 2, roofY(bAt(GI - 2, GJ)) + 1, FZ - 2] }, ease: ease.inOut, push: 0, drift: 0.2 })
    // S13-S14 over the parapet and across the rooftops
    .add({ t0: T0(13), from: { pos: [gx - 10, GY + 1.5, FZ + 12], look: [gx - 14, GY + 1.5, gz - 4] }, to: { pos: [gx + 8, GY + 8, gz - 6], look: [gx - 18, GY + 1, gz - 18] }, ease: ease.inOut, push: 0, drift: 0.25 })
    // S15 Gus on the antenna, static on the screens below
    .add({ t0: T0(15), from: { pos: [GTOP.x + 9, GY + 2.5, FZ + 19], look: [GTOP.x - 1, GY + 0.6, gz + 2] }, to: { pos: [GTOP.x + 4, GY + 1.6, FZ + 12], look: [GTOP.x - 1.5, GY + 1.2, gz + 2] }, push: 0, drift: 0.2 })
    // S16 follow the roof-walker across the city
    .follow(T0(16), (t, u) => {
      const z = walkZ(t), y = roofAtZ(z);
      return { pos: [WXc + 15 - 3 * u, Math.max(y + 10, CAP * H + 9), z + 10], look: [WXc, y + 1, z - 5] };
    })
    // S17 park
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 110, height2: 80, a0: 0.4, a1: -0.35, lookY: 0 }, push: 0 })
    // S18-S19 golden hour: sweep in to Gus on his antenna
    .add({ t0: T0(18), from: { pos: [135, 60, 150], look: [0, 30, 0] }, to: { pos: [GTOP.x + 5, GTOP.y + 2.4, GTOP.z + 8.5], look: [GTOP.x - 0.5, GTOP.y + 3.4, GTOP.z] }, ease: ease.inOut, push: 0, drift: 0.3 });

  dir.punch([t33, T0(2), T0(5), t300, t14, T0(10), T0(13), T0(15) + 1.75, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t33, t300, t14, T0(18) + 0.5, T0(15) + 2.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 1.6, type: 'thud' }, { t: T0(10) + 0.25, type: 'ding' }, { t: T0(11) + 0.2, type: 'ding' }, { t: T0(15) + 1.5, type: 'thud' }, { t: T0(16) + 0.1, type: 'pop' });

  // labels draw on top of everything
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: is the view to Gus's antenna clear in the gag and the finale?
  updateCity(T0(15)); updateRoofProps(T0(15)); scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== capPlane) occ.push(o); });
  for (const p of [[GTOP.x + 9, GY + 2.5, FZ + 19], [GTOP.x + 4, GY + 1.6, FZ + 12], [GTOP.x + 5, GTOP.y + 2.4, GTOP.z + 8.5]])
    if (!kit.isClear(occ.filter(o => !gant.children.includes(o)), p, GTOP.toArray(), 1)) console.error('kowloon: view to Gus blocked from', p);

  console.error(`kowloon: ${bl.length} buildings, ${bl.reduce((s, b) => s + b.lv.length, 0)} storeys, ${tankSpots.length} tanks, ${antSpots.length} antennas`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

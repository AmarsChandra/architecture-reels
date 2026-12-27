// Yakutsk (city on stilts over permafrost): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: hero block at the origin (x -15..15, z -6..6). In front of it (z 6..44) a cutaway pit shows the frozen ground.
// Roads run along x at z = -40 / 70 / 150 / -120 and along z at x = +-60 / +-140 / +-220. Pipe boxes run along z = 60 and x = 72.
import { withFollow, screenPlace, toScreen, mergeBoxes } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const pk = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));

  const MB = () => { const L = []; return { add(s, p) { L.push({ s, p: [p[0], p[1] + s[1] / 2, p[2]] }); return this; },
    mesh(parent, material, cast = true) { const m = new THREE.Mesh(mergeBoxes(L), material); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; } }; };

  // ---------------- palette ----------------
  const SNOW = 0xf1f4f7, ROAD = 0xb4bac1, ACTIVE = 0x8c6b4c, FROZEN = 0x7fa6bd, LENS = 0xeef8fd;
  const FACADES = [0x9cc3e0, 0xf0d58a, 0xe8a993, 0xa9d3b4, 0xd9d4cb, 0xc9b6e0, 0xf3efe6];
  const GAP = 1.2, FL = 3;                 // gap under buildings, storey height
  const HX = 15, HZ = 6, HFL = 6, HH = HFL * FL;   // hero block half sizes / storeys
  const PX = 32, PZ1 = 44, PD = 140;       // pit half width, pit far edge, pit depth
  const AL = 2.5;                          // active layer thickness

  // ---------------- ground + cutaway earth ----------------
  const snowMat = kit.mat(SNOW, { roughness: 0.95 });
  const gplane = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), snowMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); m.receiveShadow = true; scene.add(m); return m; };
  gplane(3000, 1500 - HZ, 0, HZ - (1500 - HZ) / 2);                     // behind the pit face (z < 6)
  gplane(3000, 1500 - PZ1, 0, PZ1 + (1500 - PZ1) / 2);                  // beyond the pit (z > 44)
  gplane(1500 - PX, PZ1 - HZ, -PX - (1500 - PX) / 2, (HZ + PZ1) / 2);    // left of pit
  gplane(1500 - PX, PZ1 - HZ, PX + (1500 - PX) / 2, (HZ + PZ1) / 2);     // right of pit
  const lid = gplane(PX * 2, PZ1 - HZ, 0, (HZ + PZ1) / 2);              // covers the pit when we are not in cutaway
  const activeMat = kit.mat(ACTIVE, { unique: true }), frozenMat = kit.mat(FROZEN, { unique: true, roughness: 0.5, emissive: 0x9fd8ff, emissiveIntensity: 0 });
  const earth = new THREE.Group(); scene.add(earth);
  const earthBox = (x0, x1, z0, z1) => {
    kit.box(earth, [x1 - x0, AL - 0.25, z1 - z0], 0, [(x0 + x1) / 2, -AL, (z0 + z1) / 2], { material: activeMat });
    kit.box(earth, [x1 - x0, PD - AL, z1 - z0], 0, [(x0 + x1) / 2, -PD, (z0 + z1) / 2], { material: frozenMat });
  };
  earthBox(-300, 300, -300, HZ); earthBox(-300, -PX, HZ, 300); earthBox(PX, 300, HZ, 300); earthBox(-PX, PX, PZ1, 300);
  kit.box(earth, [PX * 2, 1, PZ1 - HZ], 0x55687a, [0, -PD - 0.5, (HZ + PZ1) / 2]);
  // ice lenses on the face + a few stones in the active layer
  { const r = rng(4), lm = MB(), st = MB();
    for (let i = 0; i < 320; i++) { const y = -AL - 0.6 - Math.pow(r(), 1.3) * 70, w = 0.8 + r() * 3.5; lm.add([w, 0.18 + r() * 0.35, 0.2], [-PX + 1 + r() * (2 * PX - 2), y, HZ + 0.05]); }
    for (let i = 0; i < 260; i++) { const s = 0.2 + r() * 0.5; st.add([s, s * 0.7, 0.2], [-PX + 1 + r() * (2 * PX - 2), -AL - 0.4 - Math.pow(r(), 1.5) * 70, HZ + 0.05]); }
    for (let i = 0; i < 60; i++) { const s = 0.25 + r() * 0.4; st.add([s, s * 0.7, 0.2], [-PX + 1 + r() * (2 * PX - 2), -0.4 - r() * (AL - 0.8), HZ + 0.05]); }
    var lensMat = kit.mat(LENS, { unique: true, emissive: 0xbfe9ff, emissiveIntensity: 0 });
    lm.mesh(earth, lensMat, false); st.mesh(earth, kit.mat(0x6d5a48), false); }
  // overlays on the face: summer thaw band + warm thaw blob under the block
  const bandMat = kit.mat(0x6b4a2e, { unique: true, transparent: true, opacity: 0.85 });
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bandMat); band.position.set(0, 0, HZ + 0.12); band.visible = false; scene.add(band);
  const thawMat = kit.mat(0xff7a3d, { unique: true, transparent: true, opacity: 0.8, emissive: 0xff5a1f, emissiveIntensity: 0.5 });
  const thaw = new THREE.Mesh(new THREE.CircleGeometry(1, 40, Math.PI, Math.PI), thawMat); thaw.position.set(0, 0.0, HZ + 0.14); thaw.visible = false; scene.add(thaw);
  // depth gauge (400 m) on the face
  const gauge = kit.rod(scene, [14, 0, HZ + 0.6], [14, -PD + 2, HZ + 0.6], 0.25, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const ticks = []; for (let y = -10; y > -PD; y -= 10) ticks.push(kit.box(scene, [1.4, 0.25, 0.3], 0xff6b3d, [14, y, HZ + 0.6]));

  // ---------------- roads, traffic, people ----------------
  const XR = [-40, 70, 150, -120], ZR = [-220, -140, -60, 60, 140, 220];
  { const rm = MB(); XR.forEach(z => rm.add([1400, 0.05, 11], [0, 0.03, z])); ZR.forEach(x => rm.add([11, 0.06, 1400], [x, 0.03, 0])); rm.mesh(scene, kit.mat(ROAD), false); }
  const cars = [];
  { const r = rng(21);
    XR.forEach((z, k) => { for (let n = 0; n < 9; n++) { const dir = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x3a3f47, 0x6cc3a0][(n + k) % 6]), ax: 'x', lane: z + dir * 2.6, dir, s0: r() * 700, v: 9 + r() * 6 }); } });
    ZR.forEach((x, k) => { for (let n = 0; n < 6; n++) { const dir = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], [0xffffff, 0xe86a5c, 0x3a3f47, 0x4f8fd6, 0xf2c14e][(n + k) % 5]), ax: 'z', lane: x - dir * 2.6, dir, s0: r() * 700, v: 8 + r() * 6 }); } }); }
  // exhaust / ice-fog puffs behind cars
  const puffMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.7, roughness: 1 });
  const puffGeo = new THREE.SphereGeometry(0.5, 8, 6);
  const PUFF = 4;
  cars.forEach(c => { c.puffs = []; for (let i = 0; i < PUFF; i++) { const m = new THREE.Mesh(puffGeo, puffMat); scene.add(m); c.puffs.push(m); } });
  const carPos = (c, t) => { const L = 700, s = ((c.s0 + c.v * t * c.dir) % L + L) % L - L / 2; return s; };
  // a dedicated car for the arch shot (drives along x = 60 road toward +z, under the arch)
  const archCar = kit.car(scene, [0, 0, 0], 0xe86a5c, -Math.PI / 2);
  on(t => {
    cars.forEach((c, n) => {
      const s = carPos(c, t);
      if (c.ax === 'x') { c.g.position.set(s, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
      else { c.g.position.set(c.lane, 0, s); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
      // keep cars out of the pit area
      c.g.visible = !(Math.abs(c.g.position.x) < PX + 3 && c.g.position.z > HZ - 2 && c.g.position.z < PZ1 + 2);
      c.puffs.forEach((p, i) => {
        const age = ((t * 1.6 + i / PUFF + n * 0.13) % 1);
        const back = 2.6 + age * 5;
        const bx = c.ax === 'x' ? -c.dir * back : 0, bz = c.ax === 'z' ? -c.dir * back : 0;
        p.position.set(c.g.position.x + bx, 0.5 + age * 1.6, c.g.position.z + bz); p.scale.setScalar(0.4 + age * 1.6); p.visible = c.g.visible;
      });
    });
  });
  const people = [];
  { const r = rng(8);
    XR.forEach(z => { for (let n = 0; n < 26; n++) { const dir = n % 2 ? 1 : -1; people.push({ p: kit.person(scene, [0, 0, 0]), ax: 'x', lane: z + dir * 7.5 + (r() - 0.5), dir, s0: r() * 600, v: 1.1 + r() * 0.6 }); } });
    ZR.forEach(x => { for (let n = 0; n < 10; n++) { const dir = n % 2 ? 1 : -1; people.push({ p: kit.person(scene, [0, 0, 0]), ax: 'z', lane: x - dir * 7.5, dir, s0: r() * 600, v: 1.1 + r() * 0.6 }); } }); }
  // breath puffs over some walkers
  const breath = people.filter((_, i) => i % 2 === 0).map(pp => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), puffMat); scene.add(m); return { m, pp }; });
  on(t => {
    people.forEach((pp, n) => { const L = 600, s = ((pp.s0 + pp.v * t * pp.dir) % L + L) % L - L / 2;
      if (pp.ax === 'x') pp.p.position.set(s, Math.abs(Math.sin(t * 7 + n)) * 0.08, pp.lane); else pp.p.position.set(pp.lane, Math.abs(Math.sin(t * 7 + n)) * 0.08, s);
      pp.p.visible = !(Math.abs(pp.p.position.x) < PX + 1 && pp.p.position.z > HZ - 1 && pp.p.position.z < PZ1 + 1); });
    breath.forEach(({ m, pp }, n) => { const a = (t * 0.9 + n * 0.37) % 1; m.position.set(pp.p.position.x + (pp.ax === 'x' ? pp.dir * (0.35 + a * 0.4) : 0), 1.55 + a * 0.5, pp.p.position.z + (pp.ax === 'z' ? pp.dir * (0.35 + a * 0.4) : 0)); m.scale.setScalar(0.4 + a * 1.4); m.visible = pp.p.visible && a < 0.85; });
  });

  // ---------------- buildings ----------------
  // panel block on piles: returns group with .body .win .piles; origin at ground centre, building bottom at GAP
  const winMatWarm = kit.mat(0x41607a, { unique: true, roughness: 0.35, emissive: 0xffc46b, emissiveIntensity: 0 });
  const winMat = kit.mat(0x41607a, { roughness: 0.35 });
  const pileMat = kit.mat(0x9aa0a6);
  const panelBlock = (parent, w, d, floors, color, { piles = true, wmat = winMat } = {}) => {
    const g = new THREE.Group(); parent.add(g);
    const h = floors * FL;
    const top = new THREE.Group(); top.position.y = piles ? GAP : 0; g.add(top);
    const body = kit.box(top, [w, h, d], color, [0, 0, 0]);
    kit.box(top, [w + 0.4, 0.5, d + 0.4], 0xe9e6df, [0, h, 0]);
    const wm = MB(), bm = MB();
    for (let f = 0; f < floors; f++) {
      const y = f * FL + 0.9;
      for (let x = -w / 2 + 1.8; x < w / 2 - 1; x += 3) { wm.add([1.5, 1.4, 0.12], [x, y, d / 2 + 0.03]); wm.add([1.5, 1.4, 0.12], [x, y, -d / 2 - 0.03]); }
      for (let z = -d / 2 + 1.8; z < d / 2 - 1; z += 3) { wm.add([0.12, 1.4, 1.5], [w / 2 + 0.03, y, z]); wm.add([0.12, 1.4, 1.5], [-w / 2 - 0.03, y, z]); }
      bm.add([w + 0.12, 0.18, d + 0.12], [0, f * FL, 0]);
    }
    const win = wm.mesh(top, wmat, false); bm.mesh(top, kit.mat(0xffffff), false);
    const pl = [];
    if (piles) { const pm = MB(); for (let x = -w / 2 + 1.5; x <= w / 2 - 1.4; x += 3) for (let z = -d / 2 + 1; z <= d / 2 - 0.9; z += (d - 2) / 2) pm.add([0.6, GAP + 0.1, 0.6], [x, -0.05, z]); pl.push(pm.mesh(g, pileMat)); }
    g.userData = { top, body, win, h };
    return g;
  };
  // old wooden house (log walls, pitched roof)
  const roofGeo = new THREE.CylinderGeometry(1, 1, 1, 3); roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(-Math.PI / 2);
  const woodHouse = (parent, x, z, ry, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    kit.box(g, [8 * s, 3.4, 6], 0x9b6b44, [0, 0, 0]);
    const r = new THREE.Mesh(roofGeo, kit.mat(0x5d7a8a)); r.position.set(0, 4.4, 0); r.scale.set(8.8 * s, 2.0, 3.9); r.castShadow = true; g.add(r);
    const fm = MB(); for (const sx of [-1, 1]) fm.add([1.1, 1.2, 0.15], [sx * 2 * s, 1.1, 3.05]); fm.add([1.1, 1.2, 0.15], [0, 1.1, -3.05]);
    fm.mesh(g, kit.mat(0xf6f2e8), false);
    kit.box(g, [0.6, 1.6, 0.6], 0x7a7f86, [2 * s, 4.2, 0]);
    return g;
  };
  const larch = (parent, x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 2, 6), kit.mat(0x6b5440)); tr.position.y = 1; g.add(tr);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6, 7), kit.mat(0x58714f)); c.position.y = 5; c.castShadow = true; g.add(c);
    return g;
  };

  // city cells
  const cellsX = [[-300, -220], [-220, -140], [-140, -60], [-60, 60], [60, 140], [140, 220], [220, 300]];
  const cellsZ = [[-260, -120], [-120, -40], [-40, 70], [70, 150], [150, 230]];
  const blocks = [], houses = [], trees = [];
  { const r = rng(33);
    cellsX.forEach(([x0, x1]) => cellsZ.forEach(([z0, z1]) => {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const hero = x0 === -60 && z0 === -40;
      if (hero) return;
      const inner = [x0 + 9, x1 - 9, z0 + 9, z0 === -40 ? 46 : z1 - 9];
      const w = Math.min(48, inner[1] - inner[0]), nRows = Math.max(1, Math.floor((inner[3] - inner[2]) / 30));
      for (let k = 0; k < nRows; k++) {
        const z = inner[2] + 8 + k * ((inner[3] - inner[2] - 16) / Math.max(1, nRows - 1 || 1));
        const zz = nRows === 1 ? cz : z;
        const fl = 5 + Math.floor(r() * 5);
        const b = panelBlock(scene, w, 12, fl, FACADES[Math.floor(r() * FACADES.length)]);
        b.position.set(cx, 0, zz); blocks.push({ g: b, d: Math.hypot(cx, zz), x: cx, z: zz, w, fl });
        // the old wooden houses that sit in the slot until the blocks arrive
        for (let q = -1; q <= 1; q += 2) houses.push({ g: woodHouse(scene, cx + q * w * 0.25, zz, r() < 0.5 ? 0 : Math.PI, 0.9 + r() * 0.3) });
      }
      for (let n = 0; n < 6; n++) trees.push(larch(scene, x0 + 7 + r() * (x1 - x0 - 14), r() < 0.5 ? z0 + 7 : z1 - 7, 0.8 + r() * 0.5));
    })); }
  // wooden houses + larches near the hero lot (sides)
  [[-48, -20], [-48, 18], [48, 30]].forEach(([x, z], i) => houses.push({ g: woodHouse(scene, x, z, i ? 0 : Math.PI / 2), keep: true }));
  [[-40, 50], [-52, 50], [44, 50], [52, -30], [-50, -30], [40, 12]].forEach(([x, z]) => trees.push(larch(scene, x, z, 1)));
  { const r = rng(61); for (let x = -186; x < -34; x += 5 + r() * 3) { if (Math.abs(x + 140) < 9 || Math.abs(x + 60) < 9) continue; trees.push(larch(scene, x, 61 + r() * 1.5, 0.8 + r() * 0.5)); if (r() < 0.7) trees.push(larch(scene, x + 2, 80 + r() * 2, 0.8 + r() * 0.5)); }
    for (let x = -180; x < -40; x += 11 + r() * 8) { if (Math.abs(x + 140) < 10 || Math.abs(x + 60) < 10) continue; kit.car(scene, [x, 0, 63.6], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x3a3f47, 0xffffff][Math.floor(r() * 5)], 0); } }
  // far river (frozen) to the north + far hills
  kit.box(scene, [3000, 0.1, 160], 0xdbe9f2, [0, 0.03, -460]);

  // ---------------- hero block ----------------
  const hero = panelBlock(scene, HX * 2, HZ * 2, HFL, 0x9cc3e0, { piles: false, wmat: winMatWarm }); hero.position.z = -0.3;
  // cracks on the front facade
  const crackMat = kit.mat(0x2a2a2a, { unique: true });
  const cracks = new THREE.Group(); hero.userData.top.add(cracks);
  [[-8, 2, 0.7], [-7.3, 3.6, -0.6], [-8.1, 5.4, 0.5], [6, 4, -0.5], [6.8, 5.6, 0.6], [6.2, 7.6, -0.4], [0.5, 9, 0.8], [1.3, 10.8, -0.5]].forEach(([x, y, a]) => { const m = kit.box(cracks, [0.18, 2.2, 0.1], 0, [x, y, HZ + 0.12], { material: crackMat }); m.rotation.z = a; });
  cracks.visible = false;
  // hero piles: 3 rows; front row centred on the face so the cutaway shows them
  const piles = [];
  const pileGeo = new THREE.BoxGeometry(0.6, 1, 0.6); pileGeo.translate(0, -0.5, 0);
  const pileMatH = kit.mat(0x9aa0a6, { unique: true });
  for (let x = -HX + 1.5; x <= HX - 1.4; x += 3) for (const z of [-HZ + 1.2, 0.5, HZ]) {
    const m = new THREE.Mesh(pileGeo, pileMatH); m.castShadow = m.receiveShadow = true; m.position.set(x, GAP, z); m.visible = false; scene.add(m);
    piles.push({ m, x, z, front: z === HZ, k: piles.length });
  }
  const setPile = (p, tip) => { p.m.scale.y = Math.max(0.01, GAP - tip); };
  // demo piles: 6 m and deeper, at the right side of the face
  const demoP = [V3(22, 0, HZ), V3(26, 0, HZ)].map(v => { const m = new THREE.Mesh(pileGeo, kit.mat(0xffb04a, { unique: true, emissive: 0xff8a00, emissiveIntensity: 0.25 })); m.position.set(v.x, 0.6, v.z); m.visible = false; scene.add(m); return m; });
  // drill rig beside the block
  const rig = new THREE.Group(); rig.position.set(-HX - 5, 0, 3); scene.add(rig);
  kit.box(rig, [5, 1.6, 3.2], 0xf2b632, [0, 0, 0]); kit.box(rig, [1.8, 1.8, 2.4], 0x3f4347, [-1.4, 1.6, 0]);
  kit.box(rig, [0.7, 14, 0.7], 0xf2b632, [1.8, 1.6, 0]);
  const auger = new THREE.Group(); auger.position.set(2.6, 0, 0); rig.add(auger);
  { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 12, 8), kit.mat(0x6c737a)); sh.position.y = 7; auger.add(sh);
    for (let y = 1.5; y < 13; y += 0.9) { const f = kit.box(auger, [1.3, 0.12, 0.35], 0x8e959c, [0, y, 0]); f.rotation.y = y * 1.3; } }
  rig.visible = false;
  // wind streaks under the block
  const windMat = kit.mat(0x5fb8ff, { unique: true, transparent: true, opacity: 0.9, emissive: 0x3aa0ff, emissiveIntensity: 0.5 });
  const winds = []; { const r = rng(5); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 0.14, 0.14), windMat); m.visible = false; scene.add(m); winds.push({ m, y: 0.2 + r() * (GAP - 0.4), z: -HZ + 0.5 + r() * (2 * HZ - 1), s0: r() }); } }
  // buried pipe (cross-section in the face)
  const BPX = -24, BPY = -1.6;
  const bpipe = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 30, 16), kit.mat(0xc23a22, { unique: true, emissive: 0xff3a10, emissiveIntensity: 0.6 }));
  bpipe.rotation.x = Math.PI / 2; bpipe.position.set(BPX, BPY, HZ - 14.8); bpipe.visible = false; scene.add(bpipe);
  const bthaw = new THREE.Mesh(new THREE.CircleGeometry(1, 32), thawMat.clone()); bthaw.position.set(BPX, BPY, HZ + 0.13); bthaw.visible = false; scene.add(bthaw);
  // lot marker (stakes + tape) before the block exists
  const lot = new THREE.Group(); scene.add(lot);
  for (const [x, z] of [[-HX, -HZ], [HX, -HZ], [HX, HZ - 0.5], [-HX, HZ - 0.5]]) kit.box(lot, [0.25, 1.2, 0.25], 0x8a6a4a, [x, 0, z]);
  { const tm = MB(); tm.add([HX * 2, 0.12, 0.06], [0, 1.0, -HZ]); tm.add([HX * 2, 0.12, 0.06], [0, 1.0, HZ - 0.5]); tm.add([0.06, 0.12, HZ * 2 - 0.5], [-HX, 1.0, -0.25]); tm.add([0.06, 0.12, HZ * 2 - 0.5], [HX, 1.0, -0.25]); tm.mesh(lot, kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.3 }), false); }

  // ---------------- thermometer (S2) ----------------
  const TH = V3(-42, 0, 30);
  const thermo = new THREE.Group(); thermo.position.copy(TH); scene.add(thermo);
  kit.box(thermo, [0.4, 3, 0.4], 0x50575e, [0, 0, 0]);
  kit.box(thermo, [1.6, 9, 0.6], 0xffffff, [0, 3, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), kit.mat(0x3d8bff, { unique: true, emissive: 0x3d8bff, emissiveIntensity: 0.4 })); bulb.position.set(0, 3.7, 0.25); thermo.add(bulb);
  const colGeo = new THREE.BoxGeometry(0.45, 1, 0.2); colGeo.translate(0, 0.5, 0);
  const thermoCol = new THREE.Mesh(colGeo, bulb.material); thermoCol.position.set(0, 4.2, 0.35); thermo.add(thermoCol);
  { const tk = MB(); for (let y = 4.6; y < 11.6; y += 0.7) tk.add([0.5, 0.06, 0.1], [0.55, y, 0.33]); tk.mesh(thermo, kit.mat(0x222222), false); }
  // a few people standing by the thermometer
  const thPeople = [[-1.8, 1.4], [1.9, 1.8], [2.8, -0.6], [-2.6, -1]].map(([dx, dz]) => kit.person(scene, [TH.x + dx, 0, TH.z + dz]));
  const thBreath = thPeople.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), puffMat); scene.add(m); return m; });

  // ---------------- above-ground pipe boxes ----------------
  const pipeMat = kit.mat(0xb9c1c8, { roughness: 0.6, metalness: 0.2 });
  const pipes = [];   // { g, x, z } groups that rise
  const PIPE_Z = 58, PIPE_X = 72, PY = 1.0, PB = 0.9;  // pipe box bottom height & box height
  const pipeRun = (axis, c, from, to, archesAt) => {
    // build segments between arches, each a group placed at its midpoint so it can scale up from the ground
    const cuts = [from, ...archesAt.flatMap(a => [a - 9, a + 9]), to];
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1], L = b - a, mid = (a + b) / 2;
      const g = new THREE.Group(); scene.add(g); if (axis === 'x') g.position.set(mid, 0, c); else { g.position.set(c, 0, mid); g.rotation.y = Math.PI / 2; }
      const m = MB(); m.add([L, PB, 1.3], [0, PY, 0]);
      for (let s = -L / 2 + 1; s <= L / 2 - 1; s += 6) m.add([0.25, PY, 0.25], [s, 0, 0]);
      m.mesh(g, pipeMat); pipes.push({ g, x: g.position.x, z: g.position.z });
    }
    archesAt.forEach(a => {
      const g = new THREE.Group(); scene.add(g); if (axis === 'x') g.position.set(a, 0, c); else { g.position.set(c, 0, a); g.rotation.y = Math.PI / 2; }
      const H = 6.2, m = MB();
      for (const s of [-1, 1]) { m.add([PB, H - PY, 1.3], [s * 9 - s * PB / 2, PY, 0]); m.add([0.35, H, 0.35], [s * 9 - s * PB / 2, 0, 0.9]); m.add([0.35, H, 0.35], [s * 9 - s * PB / 2, 0, -0.9]); }
      m.add([18, PB, 1.3], [0, H, 0]);
      m.mesh(g, pipeMat); pipes.push({ g, x: g.position.x, z: g.position.z, arch: true });
    });
  };
  pipeRun('x', PIPE_Z, -300, 300, [-220, -140, -60, 60, 140, 220]);
  pipeRun('z', PIPE_X, -260, 300, [-120, -40, 70, 150]);
  pipes.forEach(p => (p.g.visible = false));
  // pipe branch into the hero block (enters at the right side, above the gap)
  const branch = new THREE.Group(); scene.add(branch); { const m = MB(); m.add([PIPE_X - HX, PB, 1.1], [(PIPE_X + HX) / 2, PY, -2]); for (let x = HX + 3; x < PIPE_X; x += 6) m.add([0.25, PY, 0.25], [x, 0, -2]); m.mesh(branch, pipeMat); } branch.visible = false;

  // ---------------- research institute + boreholes (S16) ----------------
  const INST = V3(40, 0, -18);
  const inst = panelBlock(scene, 16, 12, 3, 0xf3efe6); inst.position.copy(INST);
  const BHX = 24;
  const bh = new THREE.Group(); scene.add(bh);
  const sensorMats = [], sensors = [];
  { kit.box(bh, [0.5, 1.4, 0.5], 0x50575e, [BHX, 0, HZ - 1.2]); kit.box(bh, [0.5, 1.4, 0.5], 0x50575e, [BHX + 3, 0, HZ - 3]);
    kit.box(bh, [1.2, 1.0, 0.8], 0xffd24a, [BHX + 1.6, 0, HZ - 2]);
    const hole = kit.rod(bh, [BHX, 0.1, HZ + 0.1], [BHX, -30, HZ + 0.1], 0.18, 0x2d3a46);
    for (let y = -2; y >= -30; y -= 3) { const m = kit.mat(0x4fd1ff, { unique: true, emissive: 0x4fd1ff, emissiveIntensity: 0.8 }); sensorMats.push(m); const s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), m); s.position.set(BHX, y, HZ + 0.3); bh.add(s); sensors.push(s); } }
  const instPeople = [[BHX + 3.5, HZ - 1], [BHX - 1.5, HZ - 2.5], [BHX + 1, HZ - 4]].map(([x, z]) => kit.person(scene, [x, 0, z]));
  bh.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const gusMeshes = []; gus.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); gusMeshes.push({ m: o, c0: o.material.color.clone() }); } });
  const icicles = new THREE.Group(); gus.add(icicles);
  for (const [x, z] of [[0.95, 0], [0.3, 0.3], [-0.2, -0.3], [-0.6, 0.2], [0.1, -0.1]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.25, 6), kit.mat(0xdff4ff, { emissive: 0xbfe9ff, emissiveIntensity: 0.4 })); c.rotation.x = Math.PI; c.position.set(x, x > 0.9 ? 1.0 : 0.25, z); icicles.add(c); }
  icicles.visible = false;
  const frost = k => gusMeshes.forEach(({ m, c0 }) => m.material.color.copy(c0).lerp(new THREE.Color(0xeef7ff), k));
  const flapRest = () => gus.children.filter(o => o.isGroup && o !== icicles).forEach(w => (w.rotation.x = 1.1 * (w.userData.side || 1)));
  // gag block: nearest block to a clear open spot, on the +z side so the camera sits in the road
  const gagB = blocks.filter(b => b.z > 80 && b.z < 140 && b.x > 60 && b.x < 140)[0] || blocks[0];
  const GAGP = V3(gagB.x - 6, 0, gagB.z + 6);       // the front edge of its gap
  const GUS_S = 0.62;
  // final: Gus on the pipe box along z = PIPE_Z
  const GUS_END = V3(18, PY + PB, PIPE_Z);
  let gusEndRot = 0;

  // ---------------- snow / diamond dust around the camera ----------------
  const FLK = 900;
  const flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.7 }), FLK);
  flakes.frustumCulled = false; scene.add(flakes); flakes.castShadow = false;
  const fSeed = []; { const r = rng(77); for (let i = 0; i < FLK; i++) fSeed.push([r(), r(), r(), r()]); }
  const _m4 = new THREE.Matrix4();

  // ---------------- labels ----------------
  const LB = (s, o) => kit.label(scene, s, [0, 0, 0], 1, o);
  const L = {
    thaw: LB('NEVER THAW'), d400: LB('400 m DEEP'), frozen: LB('FROZEN SOLID'), m40: LB('−40°', { color: '#9fdcff' }),
    warm: LB('WARM BLOCK'), heat: LB('HEAT LEAKS DOWN', { color: '#ffb48a' }), crack: LB('!', { color: '#ff4a2e', stroke: '#ffffff' }),
    keep: LB('KEEP IT FROZEN', { color: '#bfe9ff' }), gap: LB('1 m GAP'), cold: LB('COLD AIR UNDER', { color: '#bfe9ff' }),
    active: LB('TOP LAYER THAWS', { color: '#f2c99a' }), summer: LB('EVERY SUMMER'), deep: LB('6 m +', { color: '#ffd24a' }), drill: LB('DRILL INTO ICE'),
    bpipe: LB('BURIED PIPE = MELT', { color: '#ffb48a' }), apipe: LB('PIPES ABOVE GROUND'), stilts: LB('CITY ON STILTS'),
    plus3: LB('+3°C', { color: '#ff7a4a', stroke: '#ffffff' }), grip: LB('PILES GRIP LESS'), inst: LB('RESEARCH INSTITUTE'), sens: LB('SENSOR HOLES', { color: '#9fdcff' }),
    title: LB('YAKUTSK'), sub: LB('CITY ON PERMAFROST'),
  };
  const B = { brr: kit.bubble(scene, 'Brrr!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };

  // ---------------- timeline ----------------
  const CUT = t => inS(t, 1) || inS(t, 4) || inS(t, 5) || inS(t, 6) || inS(t, 9) || inS(t, 10) || inS(t, 11) || inS(t, 15) || inS(t, 16);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const cut = CUT(t);
    lid.visible = !cut;
    gauge.visible = inS(t, 1); ticks.forEach(m => (m.visible = gauge.visible));
    if (inS(t, 12)) focusSun(PIPE_X, 60); else if (inS(t, 14)) focusSun(GAGP.x, GAGP.z); else if (t >= T0(17)) focusSun(0, 30); else focusSun(0, 0);

    // lot marker / hero block
    lot.visible = t < T0(3) + 0.3;
    const rise = prog(t, T0(3) + 0.15, 1.4, ease.out);
    hero.visible = t >= T0(3);
    hero.userData.top.scale.y = Math.max(0.001, rise);
    winMatWarm.emissiveIntensity = t >= T0(3) ? 0.35 * prog(t, T0(3) + 1.2, 0.8) : 0;
    // sink + tilt (S5), reset (S6)
    const sink = t < T0(6) ? prog(t, T0(5) + 0.1, D(5) - 0.3, ease.inOut) : 0;
    // lift onto piles (S7)
    const lift = prog(t, T0(7) + 0.3, 1.4, ease.out);
    // warming slip (S15)
    const slip = inS(t, 15) ? prog(t, T0(15) + D(15) * 0.55, 1.0, ease.inOut) : (t >= T0(16) ? 0 : 0);
    const top = hero.userData.top;
    top.position.y = (t >= T0(7) ? GAP * lift : 0) - 1.4 * sink - 0.25 * slip;
    top.rotation.z = 0.07 * sink + 0.012 * slip;
    top.position.x = -1.0 * sink;
    cracks.visible = sink > 0.35;
    if (inS(t, 6)) { top.position.y = -0.0; top.rotation.z = 0; top.position.x = 0; }

    // thaw blob (S4-S5), shrinks in S6
    const tb = t < T0(6) ? prog(t, T0(4) + 0.3, D(4) - 0.2, ease.out) : 1 - prog(t, T0(6), 1.0);
    thaw.visible = cut && tb > 0.01 && t < T0(7);
    thaw.scale.set(4 + 13 * tb, 2 + 9 * tb, 1); thawMat.opacity = 0.55 + 0.25 * Math.sin(t * 6) * 0.5 + 0.2;
    // ice sparkle (S6 + S8 + S10)
    lensMat.emissiveIntensity = inS(t, 6) ? 0.4 + 0.6 * Math.max(0, Math.sin(t * 7)) : 0;
    frozenMat.emissiveIntensity = inS(t, 6) ? 0.12 + 0.08 * Math.sin(t * 5) : 0;
    // active layer goes soft (S9) / thaw band deepens (S15)
    const soft = inS(t, 9) ? prog(t, T0(9) + 0.4, 1.0) : 0;
    activeMat.color.setHex(ACTIVE).lerp(new THREE.Color(0x5e3e24), soft);
    const bandD = inS(t, 9) ? AL * prog(t, T0(9) + 0.4, 0.8) : inS(t, 15) ? lerp(AL, 6.5, prog(t, T0(15) + 0.4, D(15) * 0.6)) : 0;
    band.visible = cut && bandD > 0.05; band.scale.set(PX * 2 - 0.4, bandD, 1); band.position.y = -bandD / 2;
    bandMat.opacity = 0.55 + 0.25 * Math.sin(t * 5);

    // hero piles
    piles.forEach(p => {
      let tip = -2;
      if (t >= T0(10)) tip = lerp(-2, -9, prog(t, T0(10) + 0.6 + (p.k % 10) * 0.12, 1.2, ease.inOut));
      p.m.visible = t >= T0(7) && hero.visible;
      setPile(p, lerp(GAP, tip, lift));
      p.m.position.y = top.position.y;
      p.m.rotation.z = inS(t, 9) ? Math.sin(t * 9 + p.k) * 0.06 * soft : (inS(t, 15) && p.front && p.x < 0 ? 0.04 * slip : 0);
      p.m.position.x = p.x + top.position.x;
    });
    // drill rig (S10)
    rig.visible = inS(t, 10);
    auger.rotation.y = t * 9; auger.position.y = -Math.abs(Math.sin(t * 1.4)) * 4;
    // demo piles (S10 second half): 6 m and deeper
    demoP.forEach((m, i) => { m.visible = inS(t, 10) && t > wt(/six/i, 10, 2) - 0.3; const tip = i === 0 ? -6 : lerp(-6, -14, prog(t, wt(/six/i, 10, 2) + 0.6, 1.2)); m.scale.y = 0.6 - tip; });
    // wind streaks (S8) under the hero block, (S14) under the gag block
    const wOn = inS(t, 8) || inS(t, 7) && t > T0(7) + 2.2;
    const wG = inS(t, 14);
    winds.forEach((w, i) => {
      const u = (t * 0.9 + w.s0) % 1;
      if (wOn) { w.m.visible = true; w.m.position.set(lerp(-HX - 20, HX + 20, u), w.y, w.z); w.m.rotation.y = 0; }
      else if (wG) { w.m.visible = true; w.m.position.set(gagB.x + lerp(-gagB.w / 2 - 14, gagB.w / 2 + 14, u), w.y, gagB.z + (w.z / HZ) * 5); w.m.rotation.y = 0; }
      else w.m.visible = false;
    });
    frozenMat.emissiveIntensity = Math.max(frozenMat.emissiveIntensity, inS(t, 8) ? 0.08 + 0.1 * prog(t, T0(8) + 0.5, 1.5) : 0);
    // buried pipe (S11)
    bpipe.visible = inS(t, 11);
    bthaw.visible = inS(t, 11); { const k = prog(t, T0(11) + 0.8, D(11) - 1.0, ease.out); bthaw.scale.setScalar(Math.max(0.01, 1 + 4.5 * k)); bthaw.material.opacity = 0.5 + 0.25 * Math.sin(t * 6); }
    // pipe boxes (S12 on)
    pipes.forEach(p => { const d = Math.hypot(p.x - PIPE_X, p.z - 60); const t0 = T0(12) + 0.2 + d * 0.004; p.g.visible = t >= t0; if (p.g.visible) p.g.scale.y = Math.max(0.01, prog(t, t0, 0.6, ease.back)); });
    branch.visible = t >= T0(12) + 0.6;
    // arch car (S12)
    archCar.visible = inS(t, 12); archCar.position.set(60 + 2.6, 0, lerp(20, 105, prog(t, T0(12), D(12), ease.linear)));

    // city blocks (S13): wooden houses shrink, blocks rise on piles
    blocks.forEach(b => {
      const t0 = T0(13) + 0.3 + b.d * 0.006;
      const k = prog(t, t0, 0.7, ease.back);
      b.g.visible = t >= t0; b.g.scale.set(1, Math.max(0.01, k), 1);
    });
    houses.forEach((h, i) => { if (h.keep) return; const t0 = T0(13) + 0.2 + i * 0.004; const k = 1 - prog(t, t0, 0.4); h.g.visible = k > 0.01; h.g.scale.setScalar(Math.max(0.01, k)); });
    inst.visible = t >= T0(13);

    // thermometer (S2)
    const tk = inS(t, 2) ? prog(t, T0(2) + 0.2, D(2) - 0.4, ease.inOut) : 0;
    thermoCol.scale.y = lerp(5.6, 0.25, tk);
    thBreath.forEach((m, i) => { const a = (t * 1.1 + i * 0.29) % 1; const p = thPeople[i].position; m.position.set(p.x + 0.3 + a * 0.5, 1.6 + a * 0.5, p.z + 0.3 + a * 0.3); m.scale.setScalar(0.4 + a * 1.5); m.visible = a < 0.85; });

    // institute boreholes (S16)
    bh.visible = inS(t, 16);
    sensors.forEach((s, i) => { const ph = (t - T0(16)) * 2.2 - i * 0.35; const on_ = ph > 0; s.visible = on_; sensorMats[i].emissiveIntensity = 0.4 + 1.2 * Math.max(0, Math.sin(ph * Math.PI)); sensorMats[i].emissive.setHex(i < 2 ? 0x5ad1ff : 0x4f8fff); });
    instPeople.forEach(p => (p.visible = t >= T0(13)));

    // Gus
    let gp = null, sc = 1, rotY = 0, flap = false, frosted = 0;
    if (inS(t, 14)) {
      sc = GUS_S; const u = (t - T0(14)) / D(14);
      const inX = GAGP.x, Z = GAGP.z;
      if (u < 0.36) { const k = u / 0.36; gp = V3(inX - 1.5 + 1.5 * k, Math.abs(Math.sin(t * 12)) * 0.06, Z + 3 - 2 * k); rotY = Math.PI / 2 + 0.6 * (1 - k); }
      else if (u < 0.58) { const k = (u - 0.36) / 0.22; gp = V3(inX, Math.abs(Math.sin(t * 12)) * 0.05, Z + 1 - 4 * k); rotY = Math.PI / 2; }
      else { const k = prog(t, T0(14) + D(14) * 0.58, D(14) * 0.2, ease.out); gp = V3(inX + 0.3 * k + Math.sin(t * 60) * 0.04, 0, lerp(Z - 2.5, Z + 1.2, k)); rotY = -Math.PI / 2 + 0.6; frosted = 1; }
    } else if (t >= T0(18) - 0.01) {
      sc = 0.7; gp = GUS_END.clone(); rotY = gusEndRot + Math.sin(t * 2.2) * 0.22; gp.y += Math.abs(Math.sin(t * 2.4)) * 0.03;
    }
    gus.visible = !!gp;
    if (gp) { gus.scale.setScalar(sc); gus.position.copy(gp); gus.rotation.set(0, rotY, 0); if (flap) gus.userData.flap(t, true); else flapRest(); }
    frost(frosted); icicles.visible = frosted > 0.5;
  });

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };

  // final shot: Gus front three-quarter on the pipe box, camera pushing in
  const GUS_NDC = 0.5, GUS_D0 = 6.6, GUS_D1 = 4.3, GA0 = -0.15, GA1 = 1.05;
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.6 * 0.7;
    const a = lerp(GA0, GA1, K(u)), d = lerp(GUS_D0, GUS_D1, K(u));
    const back = V3(Math.sin(a), 0, Math.cos(a));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.25 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  { const a = (GA0 + GA1) / 2, b = V3(Math.sin(a), 0, Math.cos(a)); const f = b.clone().applyAxisAngle(V3(0, 1, 0), 0.75); gusEndRot = Math.atan2(-f.z, f.x); }

  // post: screen-space labels and bubbles, kept out of the caption band; snow around the camera
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const DEBUG = false;
  const BAND_LO = -0.2, BAND_HI = 0.2;
  let cam_ = camera;
  const bubbleAt = (b, t, t0, t1, wp, cam, frac = 0.1, xmax = 0.5) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam);
    if (z > 1) { b.visible = false; return; }
    const h = frac * 2;
    if (y > BAND_LO - h && y < BAND_HI) y = (y > -0.1) ? BAND_HI + 0.02 : BAND_LO - h - 0.02;
    y = clamp(y, -0.92, 0.9 - h); x = clamp(x, -0.85, xmax);
    screenPlace(b, cam, x, y, frac, pk(t, t0));
  };
  const top = (o, t, t0, t1, frac = 0.09, oy = 1.2, ox = 0) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, ox, oy, frac, pk(t, t0)); };
  const post = (t, cam) => {
    cam_ = cam;
    // snow
    for (let i = 0; i < FLK; i++) {
      const [a, b, c, d] = fSeed[i], R = 12;
      const x = ((a * 2 * R + t * (1.2 + d * 1.5)) % (2 * R)) - R, y = (((b * 2 * R - t * (1.6 + d * 2.0)) % (2 * R)) + 2 * R) % (2 * R) - R, z = ((c * 2 * R + Math.sin(t + i) * 0.3) % (2 * R)) - R;
      _m4.makeTranslation(cam.position.x + x, cam.position.y + y, cam.position.z + z); flakes.setMatrixAt(i, _m4);
    }
    flakes.instanceMatrix.needsUpdate = true;
    // labels
    top(L.thaw, t, T0(0) + 0.9, T0(1));
    top(L.d400, t, wt(/hundred/i, 1, 2.5), T0(2)); top(L.frozen, t, T0(1) + 0.9, T0(2), 0.075, 0.8);
    top(L.m40, t, wt(/forty/i, 2, 1.8), T0(3), 0.16);
    top(L.warm, t, T0(3) + 1.0, T0(4));
    top(L.heat, t, T0(4) + 0.6, T0(5), 0.08);
    top(L.crack, t, T0(5) + 0.8, T0(6), 0.18);
    top(L.keep, t, T0(6) + 1.4, T0(7), 0.08);
    top(L.gap, t, wt(/metre/i, 7, 2.5), T0(8));
    top(L.cold, t, T0(8) + 0.6, T0(9), 0.08);
    top(L.active, t, T0(9) + 0.6, T0(10), 0.08); top(L.summer, t, wt(/summer/i, 9, 2.0), T0(10), 0.075, 0.8);
    top(L.drill, t, T0(10) + 0.5, T0(11), 0.08); top(L.deep, t, wt(/six/i, 10, 2.0), T0(11), 0.1, 0.8);
    top(L.bpipe, t, T0(11) + 1.2, T0(12), 0.08);
    top(L.apipe, t, T0(12) + 0.8, T0(13), 0.08);
    top(L.stilts, t, wt(/stilts/i, 13, 2.5), T0(14), 0.08);
    top(L.plus3, t, wt(/three/i, 15, 2.0), T0(16), 0.15); top(L.grip, t, wt(/grip/i, 15, 4.0), T0(16), 0.075, 0.8);
    top(L.inst, t, T0(16) + 0.9, T0(17), 0.08); top(L.sens, t, wt(/sensor/i, 16, 2.5), T0(17), 0.075, 0.8);
    top(L.title, t, T0(17) + 0.5, T0(18), 0.14, 1.2); top(L.sub, t, T0(17) + 1.1, T0(18), 0.075, 0.8);
    // bubbles
    if (inS(t, 14)) bubbleAt(B.brr, t, T0(14) + D(14) * 0.62, T0(15), headTopW().add(V3(0.2, 0.3, 0)), cam); else B.brr.visible = false;
    if (t >= T0(18) + 0.6) {
      const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam);
      screenPlace(B.next, cam, clamp(hx + 0.08, -0.85, 0.45), Math.min(ty - 0.02, -0.3), 0.1, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
    if (DEBUG && t >= T0(18)) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      const [, hy] = toScreen(headTopW(), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% headTop=${((1 - hy) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}%`); }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const shot = (t0, fn, fov) => { dir.follow(t0, fn); if (fov) dir.shots[dir.shots.length - 1].fov = fov; };
  // S0 hook: fast low run along the z = 70 road past cars, houses and larches, swinging toward the staked lot
  shot(0, (t, u) => {
    const a = Math.min(1, u / 0.8), x = lerp(-178, -40, a), run = { pos: [x, 2.2, 70.5], look: [x + 14, 1.6, 59] };
    const b = ease.inOut(clamp((u - 0.72) / 0.28)), end = { pos: [-14, 12, 50], look: [0, 1, 0] };
    return { pos: run.pos.map((v, i) => lerp(v, end.pos[i], b)), look: run.look.map((v, i) => lerp(v, end.look[i], b)) };
  });
  // S1 down the cutaway face of frozen ground
  shot(T0(1), lin([14, 6, 26], [0, -55, 18], [6, 2, HZ], [2, -62, HZ]));
  // S2 up the thermometer, people breathing ice fog
  shot(T0(2), (t, u) => { const k = K(u), a = lerp(1.4, -0.3, k); return { pos: [TH.x + Math.sin(a) * 7, lerp(2.0, 9.5, k), TH.z + Math.cos(a) * 7], look: [TH.x, lerp(3, 8.5, k), TH.z] }; });
  // S3 block rises on the ground: orbit
  shot(T0(3), orbitF(0, 0, 0, 44, 30, 8, 20, -1.0, 0.1, 8));
  // S4+S5 cutaway: heat bleeds down, block tilts
  shot(T0(4), lin([-26, 4, 24], [16, -3, 18], [-6, 1, HZ], [6, -3, HZ]));
  // S6 along the sparkling ice face
  shot(T0(6), lin([-30, -5, 13], [26, -2, 12], [-14, -5, HZ], [16, -3, HZ]));
  // S7+S8 low at the gap, sliding along the side of the block
  shot(T0(7), (t, u) => { const k = K(u), x = lerp(HX + 16, -HX - 4, k); return { pos: [x, lerp(4, 0.9, ease.out(u)), lerp(16, 11, k)], look: [x - 6, lerp(3, 0.7, ease.out(u)), 0] }; });
  // S9 the active layer softening: close on the face top
  shot(T0(9), lin([-16, 2, 14], [12, -1, 11], [-8, -1.5, HZ], [8, -1.5, HZ]));
  // S10 drilling deep: descend with the piles
  shot(T0(10), lin([-30, 6, 22], [22, -10, 20], [-18, 0, HZ], [22, -9, HZ]));
  // S11 the buried pipe glowing in the face
  shot(T0(11), lin([BPX + 9, 2.5, HZ + 7.5], [BPX - 4, -1, HZ + 4.5], [BPX + 2, BPY, HZ], [BPX, BPY, HZ]));
  // S12 follow a car along x = 60 under the pipe arch at z = 58
  shot(T0(12), (t, u) => { const cz = lerp(-5, 115, u); return { pos: [67, lerp(2.5, 6, u), cz], look: [60, 3, cz + 20] }; });
  // S13 the city on stilts: high orbit
  shot(T0(13), orbitF(0, 0, 20, 180, 130, 95, 60, 0.9, 0.3, 0));
  // S14 Gus gag: low beside the gag block's gap
  shot(T0(14), (t, u) => { const k = K(u); return { pos: [GAGP.x + lerp(5.5, 1.5, k), lerp(1.4, 0.8, k), GAGP.z + lerp(6.2, 4.2, k)], look: [GAGP.x - lerp(1.4, -0.4, k), 0.5, GAGP.z - 0.5] }; });
  // S15 warming: the face, thaw band deepening
  shot(T0(15), lin([-30, 5, 30], [-4, -3, 20], [-10, -2, HZ], [-4, -3, HZ]));
  // S16 institute: from the sensor heads down the borehole
  shot(T0(16), lin([BHX + 4, 5, HZ + 14], [BHX + 2, -22, HZ + 16], [BHX, 0, HZ], [BHX, -26, HZ]));
  // S17 golden-hour hero
  shot(T0(17), lin([-150, 60, 210], [-80, 40, 140], [0, 10, 0], [0, 12, 0]));
  // S18 final: Gus on the pipe box
  shot(T0(18), finalCam);

  dir.punch([T0(0) + 0.9, wt(/hundred/i, 1, 2.5), wt(/forty/i, 2, 1.8), T0(4) + 0.6, T0(5) + 0.8, wt(/metre/i, 7, 2.5), wt(/six/i, 10, 2.0), T0(11) + 1.2, wt(/stilts/i, 13, 2.5), wt(/three/i, 15, 2.0), T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.9, wt(/hundred/i, 1, 2.5), wt(/forty/i, 2, 1.8), T0(3) + 1.0, T0(4) + 0.6, wt(/metre/i, 7, 2.5), T0(8) + 0.6, T0(9) + 0.6, wt(/six/i, 10, 2.0), T0(11) + 1.2, T0(12) + 0.8, wt(/stilts/i, 13, 2.5),
    wt(/three/i, 15, 2.0), T0(16) + 0.9, T0(17) + 0.5, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 0.8, type: 'thud' }, { t: T0(7) + 1.5, type: 'thud' }, { t: T0(14) + D(14) * 0.62, type: 'ding' }, { t: T0(15) + D(15) * 0.6, type: 'thud' });

  // framing checks
  scene.updateMatrixWorld(true);
  const occ = []; blocks.forEach(b => b.g.traverse(x => x.isMesh && occ.push(x))); pipes.forEach(p => p.g.traverse(x => x.isMesh && occ.push(x)));
  blocks.forEach(b => (b.g.visible = true)); pipes.forEach(p => (p.g.visible = true));
  const ff = finalCam(T0(18), 0).pos;
  if (!kit.isClear(occ, ff, [GUS_END.x, GUS_END.y + 0.6, GUS_END.z], 0.6)) console.error('yakutsk: blocked final view');
  const gg = [GAGP.x + 6, 2.0, GAGP.z + 10];
  if (!kit.isClear(occ, gg, [GAGP.x, 0.6, GAGP.z], 0.6)) console.error('yakutsk: blocked gag view');

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

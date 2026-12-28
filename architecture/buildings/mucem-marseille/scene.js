// MuCEM, Marseille — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): pier top y = 0, sea at y = -3. The museum is centred on the origin: lace screen 72 x 72 m
// (half 36), 18 m tall; glass box inside 50 x 50 m (half 25), roof terrace at y = 16. Ramps zig-zag in the
// south gap (z 25..36). Fort plateau west across a channel (x < -140, top y = 16). Bridge 1 runs from the
// terrace (x = -25) to the fort (x = -140) at z = -10, 115 m long, deck 19 m above the sea. Bridge 2 runs from
// the fort's north edge (z = -80) to the old-town hill (z = -150). City north (z < -70). Open sea south (+z).
import { sm, stdMat, instanced, reinstance, makeDirector, hudP, liveLabel, streakTex, stoneTex, paveTex, mullionTex,
  laceTex, tanTex, hipRoofGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < N ? T0(b + 1) : 1e9);
  const uS = (t, a, b = a) => clamp((t - T0(a)) / ((b + 1 < N ? T0(b + 1) : DUR) - T0(a)));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after, fb) => { const w = W.find(w => w.s >= after - 0.05 && w.s < after + 7 && re.test(w.w)); return w ? w.s : fb; };
  const R = rng(2013);

  // ---------------- key word times ----------------
  const wHot = at(/scorch/i, 0, 1.6), wFort = at(/fort/i, 0, 3.8);
  const wGlass = at(/glass/i, T0(1), T0(1) + 1.4), wSea = at(/sea/i, T0(1), T0(1) + 3.2);
  const wSun = at(/sun/i, T0(2), T0(2) + 1.2), wOven = at(/oven/i, T0(2), T0(2) + 3.6);
  const wWalls = at(/walls/i, T0(3), T0(3) + 1.4), wView = at(/view/i, T0(3), T0(3) + 2.4);
  const wLace = at(/lace/i, T0(4), T0(4) + 2.6);
  const w72 = at(/seventy|72/i, T0(5), T0(5) + 0.8), wSquare = at(/square/i, T0(5), T0(5) + 2.6);
  const w400 = at(/four|400/i, T0(6), T0(6) + 0.6), wShade = at(/shade/i, T0(6), T0(6) + 4.0);
  const wSnap = at(/snap/i, T0(7), T0(7) + 2.8), wCrack = at(/crack/i, T0(7), T0(7) + 1.6);
  const w5 = at(/five|^5/i, T0(8), T0(8) + 2.0), wOrd = at(/ordinary/i, T0(8), T0(8) + 3.2);
  const wBars = at(/bars/i, T0(9), T0(9) + 1.0), wFibres = at(/fib/i, T0(9), T0(9) + 1.8);
  const w300 = at(/three|300/i, T0(10), T0(10) + 2.4), wTree = at(/tree/i, T0(10), T0(10) + 3.6);
  const wCables = at(/cables/i, T0(11), T0(11) + 0.6), wSqueeze = at(/squeez/i, T0(11), T0(11) + 1.2), wSkinny = at(/skinny/i, T0(11), T0(11) + 2.8);
  const wWings = at(/wings/i, T0(12), T0(12) + 0.9), wSunG = at(/sun/i, T0(12) + 1, T0(12) + 2.1), wTan = at(/tan/i, T0(12) + 2, T0(12) + 4.0);
  const wRamps = at(/ramps/i, T0(13), T0(13) + 1.3), wRoof = at(/roof/i, T0(13), T0(13) + 3.0);
  const w115 = at(/hundred|115/i, T0(14), T0(14) + 3.2), wFort2 = at(/fort/i, T0(14) + 2, T0(14) + 4.8);
  const w19 = at(/nineteen|19/i, T0(15), T0(15) + 0.6), wArches = at(/arches/i, T0(15), T0(15) + 2.4);
  const wSecond = at(/second/i, T0(16), T0(16) + 0.3), wTown = at(/town/i, T0(16), T0(16) + 3.0);
  const w2013 = at(/twenty|2013/i, T0(17), T0(17) + 0.8), wShadows = at(/shadow/i, T0(17), T0(17) + 3.0);
  const wName = at(/mucem|moussem|moo|museum/i, T0(18), T0(18) + 2.2);

  // ---------------- dimensions ----------------
  const SEA = -3, IN = 25, OUT = 36, LH = 18, ROOF = 16, LV = [0, 5.3, 10.6];
  const FORT = { x0: -225, x1: -140, z0: -80, z1: 55, y: 16 };
  const BR1 = { x0: -IN, x1: FORT.x1, z: -10, y: ROOF };
  const BR2 = { x: -185, z0: FORT.z0, z1: -150, y: ROOF };
  const STAGE = V3(0, 0, 62);       // demo stage on the south quay
  const RA = [ { z: 28.5, x0: -30, x1: 30, y0: 0, y1: 5.3 }, { z: 32.5, x0: 30, x1: -30, y0: 5.3, y1: 10.6 }, { z: 28.5, x0: -30, x1: 30, y0: 10.6, y1: ROOF } ];
  const rampY = (r, x) => lerp(r.y0, r.y1, (x - r.x0) / (r.x1 - r.x0));
  const GUSX = -2;                  // Gus gag spot on ramp A
  const GP = V3(6, ROOF + 1.0, IN - 0.25);   // Gus at the end: on the south parapet of the roof terrace

  // ---------------- materials / textures ----------------
  const seaTex = streakTex(31, { base: '#2f86b5', streak: 'rgba(235,248,255,0.75)', n: 110, len: 26 }); seaTex.repeat.set(220, 220);
  const seaMat = stdMat(0xffffff, { map: seaTex, roughness: 0.3 });
  const pTex = paveTex(); pTex.repeat.set(40, 50);
  const paveMat = stdMat(0xffffff, { map: pTex });
  const sTex = stoneTex(); const sTexW = sTex.clone(); sTexW.needsUpdate = true; sTexW.repeat.set(30, 5);
  const fortMat = stdMat(0xffffff, { map: sTexW });
  const lace = laceTex(7); const laceMat = stdMat(0xd8d4cc, { map: lace, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  const laceRoof = laceTex(7); laceRoof.repeat.set(1, 2); const laceRoofMat = stdMat(0xd8d4cc, { map: laceRoof, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  const mTex = mullionTex(); mTex.repeat.set(12, 4);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fcbe2, map: mTex, transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide, emissive: 0x000000 });
  const slabMat = stdMat(0xd6d2ca);
  const uhpcMat = stdMat(0x8e8f92, { roughness: 0.6 });
  const darkUhpc = stdMat(0x45474b, { roughness: 0.5 });
  const ubox = new THREE.BoxGeometry(1, 1, 1); ubox.translate(0, 0.5, 0);
  const cbox = new THREE.BoxGeometry(1, 1, 1);

  // ---------------- sea, pier, land ----------------
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true; scene.add(sea);
  const pier = new THREE.Mesh(ubox, paveMat); pier.scale.set(120, 4, 160); pier.position.set(0, -4, 5); pier.receiveShadow = true; scene.add(pier);
  kit.box(scene, [122, 0.5, 1], 0x6b6258, [0, -0.2, 85.5]);
  const landTex = pTex.clone(); landTex.needsUpdate = true; landTex.repeat.set(160, 120);
  const land = new THREE.Mesh(ubox, stdMat(0xe2d8c4, { map: landTex })); land.scale.set(900, 4, 700); land.position.set(190, -4, -420); land.receiveShadow = true; scene.add(land);
  const westLand = new THREE.Mesh(ubox, stdMat(0xe2d8c4, { map: landTex })); westLand.scale.set(400, 4, 120); westLand.position.set(-240, -4, -130); westLand.receiveShadow = true; scene.add(westLand);
  // road with cars along the north edge of the pier
  kit.box(scene, [900, 0.06, 10], 0x55575c, [190, 0.01, -78]);
  for (let x = -50; x < 600; x += 8) kit.box(scene, [3, 0.07, 0.3], 0xf2f2f2, [x, 0.02, -78]);
  const cars = [];
  for (let n = 0; n < 34; n++) { const dir = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, -78 + dir * 2.4], style.PALETTE.cars[n % 7], dir > 0 ? 0 : Math.PI); cars.push({ c, x0: R() * 600, v: dir * (9 + R() * 5) }); }
  // fort: rock plateau, crenellated walls, towers
  const fortG = new THREE.Group(); scene.add(fortG);
  { const fx = (FORT.x0 + FORT.x1) / 2, fz = (FORT.z0 + FORT.z1) / 2, fw = FORT.x1 - FORT.x0, fd = FORT.z1 - FORT.z0;
    const rock = new THREE.Mesh(ubox, fortMat); rock.scale.set(fw, FORT.y - SEA + 1, fd); rock.position.set(fx, SEA - 1, fz); rock.castShadow = rock.receiveShadow = true; fortG.add(rock);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(fw - 2, fd - 2), stdMat(0xb9b08f)); top.rotation.x = -Math.PI / 2; top.position.set(fx, FORT.y + 0.02, fz); top.receiveShadow = true; fortG.add(top);
    const cren = [];
    const wall = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0);
      const m = new THREE.Mesh(ubox, fortMat); m.scale.set(L, 2.4, 1.4); m.position.set((x0 + x1) / 2, FORT.y, (z0 + z1) / 2); m.rotation.y = -a; m.castShadow = true; fortG.add(m);
      for (let s = 1; s < L; s += 2.4) cren.push({ p: [x0 + (x1 - x0) * s / L, FORT.y + 2.4, z0 + (z1 - z0) * s / L], s: [1.2, 1.0, 1.5], r: -a }); };
    wall(FORT.x1, FORT.z0, FORT.x1, BR1.z - 2); wall(FORT.x1, BR1.z + 2, FORT.x1, FORT.z1); wall(FORT.x0, FORT.z1, FORT.x1, FORT.z1); wall(FORT.x0, FORT.z0, FORT.x0, FORT.z1);
    wall(FORT.x0, FORT.z0, BR2.x - 2, FORT.z0); wall(BR2.x + 2, FORT.z0, FORT.x1, FORT.z0);
    instanced(fortG, ubox, fortMat, cren);
    const tw = new THREE.Mesh(ubox, fortMat); tw.scale.set(13, 16, 13); tw.position.set(-152, FORT.y, 40); tw.castShadow = true; fortG.add(tw);
    const tcr = []; for (let k = 0; k < 4; k++) for (let s = -5.5; s <= 5.5; s += 2.2) { const ex = k < 2 ? s : (k === 2 ? -6 : 6), ez = k < 2 ? (k ? -6 : 6) : s; tcr.push({ p: [-152 + ex, FORT.y + 16, 40 + ez], s: [1.1, 1.2, 1.1] }); }
    instanced(fortG, ubox, fortMat, tcr);
    const rt = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 14, 16), fortMat); rt.position.set(-212, FORT.y + 7, -66); rt.castShadow = true; fortG.add(rt);
    for (let n = 0; n < 9; n++) kit.tree(fortG, [-215 + R() * 60, FORT.y, -60 + R() * 100], 1.8 + R());
  }
  // old-town hill (north-west) and city (north)
  const hill = new THREE.Mesh(ubox, fortMat); hill.scale.set(260, FORT.y - SEA, 280); hill.position.set(-180, SEA, -290); hill.receiveShadow = true; scene.add(hill);
  const hillTop = new THREE.Mesh(new THREE.PlaneGeometry(258, 278), stdMat(0xd8ccb2, { map: landTex })); hillTop.rotation.x = -Math.PI / 2; hillTop.position.set(-180, FORT.y + 0.02, -290); hillTop.receiveShadow = true; scene.add(hillTop);
  const hipGeo = hipRoofGeo();
  const wallCols = [0xf0dcb8, 0xe8c99a, 0xf4e8d4, 0xe0b98c, 0xd9a87a, 0xf2d9b0, 0xe9e0cf];
  const roofCols = [0xc4643c, 0xb85a36, 0xd07848, 0xa84e30];
  const hw = [], hr = [];
  const addHouse = (x, y, z) => { const w = 6 + R() * 3, d = 6 + R() * 3, h = 6 + Math.floor(R() * 4) * 3, ry = (R() - 0.5) * 0.1;
    hw.push({ p: [x, y, z], s: [w, h, d], r: ry, c: wallCols[Math.floor(R() * wallCols.length)] });
    hr.push({ p: [x, y + h, z], s: [w * 1.1, 1.8 + R(), d * 1.1], r: ry, c: roofCols[Math.floor(R() * roofCols.length)] }); };
  for (let x = -55; x < 420; x += 10) for (let z = -92; z > -520; z -= 10) { if (R() < 0.15 || Math.abs(((x + 1000) % 60) - 30) > 26 || Math.abs(((z + 1000) % 50) - 25) > 21) continue; addHouse(x + (R() - 0.5) * 2, 0, z + (R() - 0.5) * 2); }
  for (let x = -300; x < -55; x += 10) for (let z = -156; z > -425; z -= 10) { if (R() < 0.12 || (Math.abs(x - BR2.x) < 8 && z > -175)) continue; addHouse(x + (R() - 0.5) * 2, FORT.y, z + (R() - 0.5) * 2); }
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4f5a66'; for (const [x, y] of [[10, 12], [38, 12], [10, 38], [38, 38]]) g.fillRect(x, y, 14, 16); g.fillStyle = '#5f7d5a'; for (const [x, y] of [[7, 12], [24, 12], [35, 12], [52, 12]]) g.fillRect(x, y, 3, 16); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  instanced(scene, ubox, stdMat(0xffffff, { map: winTex }), hw); instanced(scene, hipGeo, stdMat(0xffffff, { flat: true }), hr);
  for (let n = 0; n < 14; n++) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(120 + R() * 90, 1), stdMat(0x9aa878, { flat: true })); h.scale.y = 0.45; h.position.set(-600 + R() * 1400, -10, -700 - R() * 300); scene.add(h); }
  // people on the pier and the town
  const walkers = [];
  for (let n = 0; n < 60; n++) { const p = kit.person(scene, [0, 0, 0], 1); const lane = R(); walkers.push({ p, z: lane < 0.5 ? (R() < 0.5 ? 40 + R() * 12 : 74 + R() * 8) : -45 - R() * 20, x0: R() * 110, v: (R() < 0.5 ? -1 : 1) * (1.1 + R() * 0.5), ph: R() * 6 }); }
  for (let n = 0; n < 30; n++) { const p = kit.person(scene, [0, 0, 0], 1); walkers.push({ p, fort: true, z: -60 + R() * 100, x0: R() * 70, v: (R() < 0.5 ? -1 : 1) * (1.0 + R() * 0.5), ph: R() * 6 }); }
  // boats (moving + moored)
  const boats = [];
  const mkBoat = (big) => { const g = new THREE.Group(); scene.add(g); const L = big ? 14 : 8;
    kit.box(g, [L, 1.6, L * 0.33], [0xffffff, 0x2f5d7c, 0xe8e2d4, 0x7a4a2c][boats.length % 4], [0, -0.6, 0]);
    kit.box(g, [L * 0.35, 1.2, L * 0.25], 0xf4f1ea, [-L * 0.1, 1.0, 0]);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, big ? 16 : 10, 6), kit.mat(0xeeeeee)); mast.position.set(L * 0.08, (big ? 16 : 10) / 2 + 0.6, 0); mast.castShadow = true; g.add(mast);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(big ? 3.6 : 2.4, big ? 13 : 8, 3), kit.mat(0xfaf6ec)); sail.position.set(L * 0.08 - 1.2, (big ? 13 : 8) / 2 + 1.4, 0); sail.scale.z = 0.12; sail.castShadow = true; g.add(sail);
    return g; };
  for (let n = 0; n < 34; n++) { const g = mkBoat(n % 5 === 0); const lane = n < 18 ? 'hook' : 'bay';
    const b = lane === 'hook' ? { g, x0: -40 + (R() - 0.5) * 120, z: 110 + n * 13 + R() * 8, v: (R() < 0.5 ? -1 : 1) * (2 + R() * 3), ph: R() * 6 } : { g, x0: -400 + R() * 800, z: 150 + R() * 400, v: (R() < 0.5 ? -1 : 1) * (3 + R() * 4), ph: R() * 6 };
    boats.push(b); }
  for (let n = 0; n < 12; n++) { const g = mkBoat(false); boats.push({ g, x0: -100 + (n % 6) * 7, z: n < 6 ? 75 : 100, v: 0, ph: R() * 6, moored: true, r: Math.PI / 2 }); }

  // ---------------- museum: glass box, floors, terrace ----------------
  const museum = new THREE.Group(); scene.add(museum);
  const glassG = new THREE.Group(); museum.add(glassG);
  for (const [x, z, ry] of [[0, IN, 0], [0, -IN, 0], [IN, 0, Math.PI / 2], [-IN, 0, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2 * IN, ROOF), glassMat); p.position.set(x, ROOF / 2, z); p.rotation.y = ry; p.renderOrder = 3; glassG.add(p); }
  const slabs = LV.slice(1).map(y => { const m = new THREE.Mesh(ubox, slabMat); m.scale.set(2 * IN - 0.4, 0.45, 2 * IN - 0.4); m.position.y = y - 0.45; m.castShadow = m.receiveShadow = true; glassG.add(m); return m; });
  const roofSlab = new THREE.Mesh(ubox, paveMat.clone()); roofSlab.material.map = pTex.clone(); roofSlab.material.map.needsUpdate = true; roofSlab.material.map.repeat.set(16, 16);
  roofSlab.scale.set(2 * IN + 0.4, 0.6, 2 * IN + 0.4); roofSlab.position.y = ROOF - 0.6; roofSlab.castShadow = roofSlab.receiveShadow = true; glassG.add(roofSlab);
  const parapets = [];
  for (const [x, z, sx, sz] of [[0, IN - 0.25, 2 * IN, 0.5], [0, -IN + 0.25, 2 * IN, 0.5], [IN - 0.25, 0, 0.5, 2 * IN], [-IN + 0.25, 0, 0.5, 2 * IN]]) { const m = kit.box(glassG, [sx, 1.0, sz], 0xcfcac0, [x, ROOF, z]); parapets.push(m); }
  // roof terrace life: tables + parasols
  for (let n = 0; n < 10; n++) { const x = -18 + (n % 5) * 9, z = -14 + Math.floor(n / 5) * 12; kit.box(glassG, [1.4, 0.75, 1.4], 0xf2f2f2, [x, ROOF, z]); const pa = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.7, 8), kit.mat(0xf3efe6)); pa.position.set(x, ROOF + 2.6, z); pa.castShadow = true; glassG.add(pa); kit.rod(glassG, [x, ROOF, z], [x, ROOF + 2.4, z], 0.05, 0x777777); }
  const terracePeople = []; for (let n = 0; n < 14; n++) terracePeople.push({ p: kit.person(glassG, [-20 + R() * 40, ROOF, -20 + R() * 30], 1), ph: R() * 6 });
  // people inside (S1-S3)
  const inside = []; for (let n = 0; n < 40; n++) { const g = new THREE.Group(); g.position.set(-22 + R() * 44, LV[n % 3], -22 + R() * 44); glassG.add(g); kit.person(g, [0, 0, 0], 1); inside.push({ g, ph: R() * 6 }); }

  // ---------------- tree columns (S10) ----------------
  const colItems = [];
  for (let L = 0; L < 3; L++) for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
    const x = -22.5 + i * 5, z = -22.5 + j * 5, h = (L < 2 ? LV[L + 1] - LV[L] : ROOF - LV[2]) - 0.45;
    colItems.push({ L, i, j, x, z, y0: LV[L], h, ytype: (i + j + L) % 3 === 0, hero: L === 0 && i === 3 && j === 9 });
  }
  const HERO = colItems.find(c => c.hero);
  const trunkGeo = new THREE.CylinderGeometry(0.13, 0.2, 1, 8); trunkGeo.translate(0, 0.5, 0);
  const brGeo = new THREE.CylinderGeometry(0.1, 0.13, 1, 6); brGeo.translate(0, 0.5, 0);
  const vis = colItems.filter(c => !c.hero);
  const trunks = instanced(museum, trunkGeo, uhpcMat, vis.map(c => ({ p: [c.x, c.y0, c.z], s: [1, c.ytype ? c.h * 0.58 : c.h, 1], c })));
  const brItems = []; vis.forEach(c => { if (c.ytype) for (const sgn of [-1, 1]) { const dx = 1.1 * sgn, dy = c.h * 0.42; brItems.push({ p: [c.x, c.y0 + c.h * 0.58, c.z], s: [1, Math.hypot(dx, dy), 1], rz: -Math.atan2(dx, dy), c }); } });
  const branches = instanced(museum, brGeo, uhpcMat, brItems);
  const colRowK = (t, c) => prog(t, w300 - 1.2 + c.L * 0.5 + (9 - c.j) * 0.09, 0.45, ease.out);
  // hero column (x-ray in S11)
  const heroG = new THREE.Group(); heroG.position.set(HERO.x, HERO.y0, HERO.z); museum.add(heroG);
  const heroMat = stdMat(0x8e8f92, { roughness: 0.6, transparent: true, opacity: 1 });
  { const tr = new THREE.Mesh(trunkGeo, heroMat); tr.scale.set(1, HERO.h * 0.58, 1); tr.castShadow = true; heroG.add(tr);
    for (const sgn of [-1, 1]) { const dx = 1.1 * sgn, dy = HERO.h * 0.42; const b = new THREE.Mesh(brGeo, heroMat); b.position.y = HERO.h * 0.58; b.scale.set(1, Math.hypot(dx, dy), 1); b.rotation.z = -Math.atan2(dx, dy); b.castShadow = true; heroG.add(b); } }
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xffb02e });
  const cab0 = kit.rod(heroG, [0, 0, 0], [0, HERO.h * 0.58, 0], 0.05, 0, { material: cableMat });
  const cabB = [-1, 1].map(sgn => kit.rod(heroG, [0, HERO.h * 0.58, 0], [1.1 * sgn, HERO.h, 0], 0.045, 0, { material: cableMat }));
  const squeeze = [0, 1, 2, 3].map(k => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 8), kit.mat(0xff5a3c, { unique: true })); heroG.add(c); return c; });
  const loadArrows = [-1, 0, 1].map(k => { const g = new THREE.Group(); heroG.add(g); const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 8), kit.mat(0xffd84a)); c.rotation.z = Math.PI; g.add(c); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 6), kit.mat(0xffd84a)); r.position.y = 0.75; g.add(r); g.userData.x = k * 1.1; return g; });

  // ---------------- lace screen ----------------
  const sideItems = [];
  for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (let c = 0; c < 12; c++) for (let r = 0; r < 6; r++) {
    const a = -OUT + 3 + c * 6, x = nx ? nx * OUT : a, z = nz ? nz * OUT : a, y = 1.5 + r * 3;
    if (nx === -1 && r === 5 && a > -13 && a < -6) continue;   // bridge opening
    sideItems.push({ p: [x, y, z], s: [1, 1, 1], r: nx ? Math.PI / 2 : 0, c: null, col: c, row: r, face: nz === 1 ? 0 : nz === -1 ? 2 : nx === 1 ? 1 : 3, x, z, y });
  }
  sideItems.forEach(o => { delete o.c; });
  const panelGeo = new THREE.PlaneGeometry(5.96, 2.96);
  const sidePanels = instanced(museum, panelGeo, laceMat, sideItems);
  const roofItems = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = -OUT + 3 + i * 6, z = -OUT + 3 + j * 6; if (Math.abs(x) < IN && Math.abs(z) < IN) continue; if (x < -IN && z > -13 && z < -6) continue; roofItems.push({ p: [x, LH, z], s: [1, 2.013, 1], rx: -Math.PI / 2, k: roofItems.length }); }
  roofItems.forEach((o, n) => (o.ord = R()));
  const roofPanels = instanced(museum, panelGeo, laceRoofMat, roofItems);
  // posts along the lace (thin UHPC struts at panel joints)
  const postItems = []; for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (let c = 0; c <= 12; c++) { const a = -OUT + c * 6; postItems.push({ p: [nx ? nx * (OUT - 0.4) : a, 0, nz ? nz * (OUT - 0.4) : a], s: [0.22, LH, 0.22] }); }
  const posts = instanced(museum, ubox, uhpcMat, postItems);
  const NPANEL = sideItems.length + roofItems.length;
  // solid walls (naive fix, S3)
  const solid = new THREE.Group(); museum.add(solid);
  for (const [x, z, sx, sz] of [[0, OUT, 2 * OUT + 1.5, 1.5], [0, -OUT, 2 * OUT + 1.5, 1.5], [OUT, 0, 1.5, 2 * OUT], [-OUT, 0, 1.5, 2 * OUT]]) { const m = new THREE.Mesh(ubox, stdMat(0xb8b3aa, { map: sTexW })); m.scale.set(sx, LH, sz); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; solid.add(m); }

  // ---------------- ramps (south gap) ----------------
  const rampG = new THREE.Group(); museum.add(rampG);
  const rampMat = stdMat(0xffffff, { map: (() => { const t = pTex.clone(); t.needsUpdate = true; t.repeat.set(20, 1); return t; })() });
  RA.forEach(r => { const L = Math.hypot(r.x1 - r.x0, r.y1 - r.y0), a = Math.atan2(r.y1 - r.y0, r.x1 - r.x0);
    const m = new THREE.Mesh(cbox, rampMat); m.scale.set(L, 0.35, 3); m.position.set((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 - 0.18, r.z); m.rotation.z = a; m.castShadow = m.receiveShadow = true; rampG.add(m);
    for (const s of [-1, 1]) { const rl = new THREE.Mesh(cbox, kit.mat(0x8a8c90)); rl.scale.set(L, 0.08, 0.08); rl.position.set((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 + 1.0, r.z + s * 1.45); rl.rotation.z = a; rampG.add(rl); }
    const bal = []; for (let k = 0; k <= 30; k++) { const x = lerp(r.x0, r.x1, k / 30); for (const s of [-1, 1]) bal.push({ p: [x, rampY(r, x), r.z + s * 1.45], s: [0.06, 1.0, 0.06] }); }
    instanced(rampG, ubox, kit.mat(0x8a8c90), bal, { cast: false }); });
  for (const [x, y] of [[32, 5.3], [-32, 10.6], [32, ROOF]]) { const m = new THREE.Mesh(cbox, rampMat); m.scale.set(4, 0.35, 8); m.position.set(x, y - 0.18, 30.5); m.castShadow = m.receiveShadow = true; rampG.add(m); }
  const rampPeople = []; for (let n = 0; n < 16; n++) rampPeople.push({ p: kit.person(rampG, [0, 0, 0], 1), r: n % 3, off: R(), v: 0.035 + R() * 0.02, side: (R() - 0.5) * 1.6 });

  // ---------------- bridges ----------------
  const br1 = new THREE.Group(); br1.position.set(BR1.x0, BR1.y, BR1.z); scene.add(br1);
  const L1 = BR1.x0 - BR1.x1;
  const br1Deck = new THREE.Group(); br1.add(br1Deck);
  { const d = new THREE.Mesh(cbox, darkUhpc); d.scale.set(L1, 0.9, 2.6); d.position.set(-L1 / 2, -0.45, 0); d.castShadow = d.receiveShadow = true; br1Deck.add(d);
    const bal = []; for (let x = 0; x < L1; x += 1.2) for (const s of [-1, 1]) bal.push({ p: [-x, 0, s * 1.25], s: [0.05, 1.05, 0.05] }); instanced(br1Deck, ubox, kit.mat(0x2e3034), bal, { cast: false });
    for (const s of [-1, 1]) { const rl = new THREE.Mesh(cbox, kit.mat(0x2e3034)); rl.scale.set(L1, 0.07, 0.07); rl.position.set(-L1 / 2, 1.05, s * 1.25); br1Deck.add(rl); } }
  const br1People = []; for (let n = 0; n < 10; n++) br1People.push({ p: kit.person(br1Deck, [0, 0, 0], 1), off: R(), v: (n % 2 ? 1 : -1) * (0.012 + R() * 0.006), side: (R() - 0.5) * 1.4 });
  const br2 = new THREE.Group(); br2.position.set(BR2.x, BR2.y, BR2.z0); scene.add(br2);
  const L2 = BR2.z0 - BR2.z1;
  { const d = new THREE.Mesh(cbox, darkUhpc); d.scale.set(2.6, 0.9, L2); d.position.set(0, -0.45, -L2 / 2); d.castShadow = d.receiveShadow = true; br2.add(d);
    const bal = []; for (let z = 0; z < L2; z += 1.2) for (const s of [-1, 1]) bal.push({ p: [s * 1.25, 0, -z], s: [0.05, 1.05, 0.05] }); instanced(br2, ubox, kit.mat(0x2e3034), bal, { cast: false }); }
  const br2People = []; for (let n = 0; n < 6; n++) br2People.push({ p: kit.person(br2, [0, 0, 0], 1), off: R(), v: (n % 2 ? 1 : -1) * (0.02 + R() * 0.01), side: (R() - 0.5) * 1.4 });

  const rod19 = kit.rod(scene, [-84, SEA, BR1.z + 2.2], [-84, ROOF - 0.95, BR1.z + 2.2], 0.35, 0, { material: kit.mat(0xffd84a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.8 }) });
  // ---------------- demo stage props (S7-S9) ----------------
  const demo = new THREE.Group(); demo.position.copy(STAGE); scene.add(demo);
  // S7: a big plain-concrete lace panel that cracks and snaps
  const snapG = new THREE.Group(); demo.add(snapG);
  const halfTex = [0, 0.5].map(o => { const t = laceTex(7); t.repeat.set(1, 1.5); t.offset.set(0, o); return t; });
  const halves = halfTex.map((tx, k) => { const piv = new THREE.Group(); piv.position.set(0, k ? 5.1 : 0.6, 0); snapG.add(piv);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.5), stdMat(0xa9a59d, { map: tx, alphaTest: 0.5, side: THREE.DoubleSide })); m.position.set(0, 2.25, 0); m.castShadow = true; piv.add(m); return piv; });
  kit.box(snapG, [7, 0.6, 1.2], 0x6f6a62, [0, 0, 0]);
  const cracks = []; for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(cbox, kit.mat(0x1d1a17)); c.scale.set(0.9 + R() * 0.6, 0.09, 0.12); c.position.set(-2.6 + k * 0.75, 5.1 + (R() - 0.5) * 0.3, 0.05); c.rotation.z = (R() - 0.5) * 0.8; c.visible = false; snapG.add(c); cracks.push(c); }
  const chips = instanced(snapG, new THREE.BoxGeometry(0.18, 0.18, 0.18), stdMat(0xa9a59d), Array.from({ length: 40 }, () => ({ p: [0, 3, 0], s: [1, 1, 1], vx: (R() - 0.5) * 5, vy: 2 + R() * 4, vz: (R() - 0.5) * 3 })), { cast: false });
  // S8: two test bars with weights + strength meters
  const testG = new THREE.Group(); demo.add(testG);
  const bars = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 3.3, 0, 0); testG.add(g);
    kit.box(g, [0.5, 2.2, 0.8], 0x5b5650, [-2.4, 0, 0]); kit.box(g, [0.5, 2.2, 0.8], 0x5b5650, [2.4, 0, 0]);
    const hs = [-1, 1].map(k => { const p = new THREE.Group(); p.position.set(k * 2.65, 2.2, 0); g.add(p); const m = new THREE.Mesh(cbox, s < 0 ? stdMat(0xb8b2a6) : uhpcMat); m.scale.set(2.65, 0.35, 0.45); m.position.set(-k * 1.325, 0.175, 0); m.castShadow = true; p.add(m); return p; });
    const wt = new THREE.Group(); g.add(wt); kit.box(wt, [1.2, 1.0, 1.0], 0x2d2f33, [0, 0, 0]); kit.box(wt, [0.4, 0.3, 0.2], 0xffd84a, [0, 1.0, 0]);
    const meter = new THREE.Mesh(ubox, kit.mat(s < 0 ? 0xc9b48a : 0x4fd2ff, { unique: true, emissive: s < 0 ? 0x332200 : 0x0a5070, emissiveIntensity: 0.6 })); meter.scale.set(1.6, 0.01, 0.4); meter.position.set(0, 0, -1.5); g.add(meter);
    return { g, hs, wt, meter, s }; });
  // S9: x-ray bar: rebar out, fibres in
  const xrayG = new THREE.Group(); xrayG.position.set(0, 5.3, 0); xrayG.rotation.z = Math.PI / 2; demo.add(xrayG);
  const xBar = new THREE.Mesh(cbox, new THREE.MeshStandardMaterial({ color: 0x6f8fae, transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.2, emissive: 0x1a3550 })); xBar.scale.set(9, 1.8, 1.8); xrayG.add(xBar);
  const xEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(9, 1.8, 1.8)), new THREE.LineBasicMaterial({ color: 0x9fe3ff })); xrayG.add(xEdges);
  const rebars = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([y, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 8.6, 8), kit.mat(0xb5562e, { metalness: 0.4 })); m.rotation.z = Math.PI / 2; m.position.set(0, y, z); xrayG.add(m); return m; });
  const fibres = instanced(xrayG, new THREE.CylinderGeometry(0.018, 0.018, 0.45, 4), stdMat(0xdfe6ee, { metalness: 0.9, roughness: 0.25, emissive: 0x335566, ei: 0.5 }),
    Array.from({ length: 420 }, () => ({ p: [(R() - 0.5) * 8.6, (R() - 0.5) * 1.6, (R() - 0.5) * 1.6], s: [1, 1, 1], rx: R() * 6, rz: R() * 6, a: R() * 6, rr: 4 + R() * 6, d: R() * 0.5 })), { cast: false });

  // ---------------- naive-phase effects (S2) ----------------
  const rays = instanced(scene, cbox, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }),
    Array.from({ length: 16 }, () => ({ p: [(R() - 0.5) * 50, 40, (R() - 0.5) * 50 + 10], s: [0.8, 80, 0.8], rx: 0.35, rz: -0.3, ph: R() })), { cast: false, recv: false });
  const shimmer = instanced(scene, new THREE.PlaneGeometry(3, 0.25), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }),
    Array.from({ length: 90 }, () => ({ p: [(R() - 0.5) * 50, 0, IN + 1 + R() * 3], s: [1, 1, 1], ph: R(), side: R() })), { cast: false, recv: false });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.65); gus.visible = false;
  const gusMats = [];
  gus.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); gusMats.push(o.material); } });
  const gusBody = gus.children.filter(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius >= 0.27);
  const gusWings = []; gus.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width === 0.8) gusWings.push(o); });
  const tanMats = [...gusBody, ...gusWings].map(o => ({ o, plain: o.material, tan: (() => { const m = o.material.clone(); m.color.set(0xffffff); const hx = o.material.color.getHex(); m.map = tanTex(7, 256, 128, [(hx >> 16) & 255, (hx >> 8) & 255, hx & 255], [205, 142, 88]); return m; })() }));
  const setTan = on => tanMats.forEach(e => (e.o.material = on ? e.tan : e.plain));
  const sparkle = [0, 1, 2, 3, 4].map(() => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xffe27a })); s.visible = false; scene.add(s); return s; });

  // ---------------- HUD overlays ----------------
  const hud = [];
  const L = (text, sy, t0, t1, o = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, { color: o.color ?? '#ffffff' }); s.visible = false; const e = { s, sy, sx: o.sx ?? 0, t0, t1, frac: o.frac ?? 0.042 }; hud.push(e); return e; };
  const TOPY = 0.62, LOWY = 0.44;
  L('BLAZING SUN', TOPY, wHot - 0.1, T0(1), { color: '#ffd25a' });
  L('+ OLD FORT', LOWY, wFort - 0.1, T0(1));
  L('GLASS BOX', TOPY, wGlass, T0(2));
  L('SEA VIEWS', LOWY, wSea - 0.1, T0(2), { color: '#9fe3ff' });
  L('GLASS OVEN!', TOPY, wOven - 0.3, T0(3), { color: '#ff7a3c' });
  L('NO VIEW', TOPY, wView - 0.2, T0(4), { color: '#ff5a3c' });
  L('CONCRETE LACE', TOPY, wLace - 0.1, T0(5), { color: '#ffe9c2' });
  L('72 m', TOPY, w72, T0(6));
  L('72 m', LOWY, w72 + 0.4, T0(6));
  const panelCount = liveLabel(scene, { maxChars: 12 }); panelCount.visible = false; hud.push({ s: panelCount, sy: TOPY, sx: 0, t0: w400 - 0.1, t1: T0(7), frac: 0.042 });
  L('SOFT SHADE', LOWY, wShade - 0.2, T0(7), { color: '#ffe9c2' });
  L('SNAP!', TOPY, wSnap - 0.05, T0(8), { color: '#ff5a3c', frac: 0.06 });
  L('ORDINARY', LOWY, wOrd - 0.2, T0(9), { color: '#e8d8b8' });
  L('UHPC: UP TO ×5', TOPY, w5 - 0.1, T0(9), { color: '#9fe3ff' });
  L('NO STEEL BARS', TOPY, wBars - 0.1, wFibres + 0.6, { color: '#ffb59a' });
  L('STEEL FIBRES', TOPY, wFibres + 0.6, T0(10), { color: '#dfe9f2' });
  const colCount = liveLabel(scene, { maxChars: 12 }); colCount.visible = false; hud.push({ s: colCount, sy: TOPY, sx: 0, t0: w300 - 0.1, t1: T0(11), frac: 0.042 });
  L('TREE COLUMNS', LOWY, wTree - 0.1, T0(11), { color: '#ffe9c2' });
  L('TENSIONED CABLES', TOPY, wCables - 0.1, T0(12), { color: '#ffb02e', frac: 0.038 });
  L('SKINNY + STRONG', LOWY, wSkinny - 0.1, T0(12));
  L('AHHH, SUN', TOPY, wSunG - 0.2, wTan - 0.1, { color: '#ffe27a' });
  const tanL = L('LACE TAN!', TOPY, wTan + 0.25, T0(13), { color: '#ffb36a', frac: 0.056 });
  L('RAMPS', TOPY, wRamps - 0.1, T0(14));
  L('UP TO THE ROOF', LOWY, wRoof - 0.4, T0(14), { color: '#ffe9c2' });
  L('≈ 115 m', TOPY, w115, T0(15), { color: '#9fe3ff' });
  L('19 m', TOPY, w19 - 0.1, T0(16), { color: '#ffd25a' });
  L('NO ARCHES · NO CABLES', LOWY, wArches - 0.2, T0(16), { frac: 0.034 });
  L('BRIDGE #2', TOPY, wSecond - 0.1, T0(17));
  L('→ OLD TOWN', LOWY, wTown - 0.3, T0(17), { color: '#ffe9c2' });
  L('OPENED 2013', TOPY, w2013 - 0.1, T0(18), { color: '#ffd25a' });
  L('MuCEM', TOPY + 0.06, T0(18) + 0.3, T0(19), { frac: 0.06 });
  L('Marseille · 2013', LOWY, T0(18) + 0.8, T0(19), { frac: 0.032 });
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1); nextB.visible = false;

  // ---------------- timeline ----------------
  const hemiSky0 = hemi.color.clone();
  const SUN0 = { az: 0.7, el: 0.85, r: 260 };
  let sunTarget = V3(0, 0, 0);
  const glassOn = t => t >= wGlass - 0.4;
  const solidK = t => (inS(t, 3) ? prog(t, wWalls - 0.4, 0.8, ease.out) : inS(t, 4) ? 1 - prog(t, T0(4), 0.6, ease.in) : 0);
  const sideK = (t, o) => { if (t < T0(4)) return 0; if (t >= T0(5)) return 1; const d = T0(4) + 0.5 + o.row * 0.22 + Math.abs(o.col - 5.5) * 0.06 + o.face * 0.05; return prog(t, d, 0.5, ease.out); };
  const roofK = (t, o) => { if (t < T0(6)) return 0; if (t >= T0(7)) return 1; return prog(t, w400 - 0.2 + o.ord * 2.6, 0.3, ease.back); };
  const colsOn = t => t >= T0(10) - 0.01;
  let lastSide = -1, lastRoof = -1, lastCol = -1;

  on(t => {
    const gold = t >= T0(18) - 0.05, gk = gold ? prog(t, T0(18) - 0.05, 1.4) : 0;
    setGolden(gk);
    hemi.intensity = 1.5 - 0.5 * gk; sun.intensity = 2.7;
    scene.fog.near = 380; scene.fog.far = 1500;
    // sun: sweeps in S6 and S17 so the lace shadows slide
    let az = SUN0.az, el = SUN0.el - 0.5 * gk;
    if (inS(t, 6)) az += 0.35 * Math.sin(uS(t, 6) * Math.PI);
    if (inS(t, 17)) { az += lerp(-0.5, 0.5, uS(t, 17)); el -= 0.12; }
    if (inS(t, 12)) { az = 0.25; el = 0.75; }
    sunTarget = inS(t, 14, 16) ? V3(-90, 0, -40) : inS(t, 0) ? V3(-30, 0, 120) : V3(0, 0, 0);
    sun.target.position.copy(sunTarget);
    sun.position.set(sunTarget.x + Math.sin(az) * Math.cos(el) * SUN0.r, Math.sin(el) * SUN0.r, sunTarget.z + Math.cos(az) * Math.cos(el) * SUN0.r);
    seaTex.offset.set(t * 0.02, t * 0.05);

    // city life
    cars.forEach(c => { c.c.position.x = -60 + ((((c.x0 + c.v * t)) % 620) + 620) % 620; });
    walkers.forEach(w => { if (w.fort) { w.p.position.set(FORT.x1 - 8 - ((((w.x0 + w.v * t) % 70) + 70) % 70), FORT.y + Math.abs(Math.sin(t * 6 + w.ph)) * 0.08, w.z); } else { w.p.position.set(-55 + ((((w.x0 + w.v * t) % 110) + 110) % 110), Math.abs(Math.sin(t * 6 + w.ph)) * 0.08, w.z); } });
    boats.forEach(b => { if (b.moored) { b.g.position.set(b.x0, SEA + Math.sin(t * 1.3 + b.ph) * 0.15, b.z); b.g.rotation.set(Math.sin(t * 1.1 + b.ph) * 0.04, b.r, 0); return; }
      b.g.position.set(b.x0 + b.v * t, SEA + Math.sin(t * 1.3 + b.ph) * 0.25, b.z); b.g.rotation.set(Math.sin(t * 1.1 + b.ph) * 0.06, b.v > 0 ? 0 : Math.PI, Math.sin(t * 0.9 + b.ph) * 0.04); });

    // museum build-up
    glassG.visible = glassOn(t);
    const gp = prog(t, wGlass - 0.4, 0.6, ease.back); glassG.scale.set(1, Math.max(0.001, inS(t, 1) ? gp : 1), 1);
    inside.forEach((p, n) => { p.g.visible = t < T0(4); p.g.position.y = LV[n % 3] + (inS(t, 2) ? Math.abs(Math.sin(t * 8 + p.ph)) * 0.25 : 0); p.g.rotation.z = inS(t, 2) ? Math.sin(t * 10 + p.ph) * 0.15 : 0; });
    glassMat.emissive.setRGB(inS(t, 2) ? 0.55 * prog(t, wSun - 0.2, 1.2) * (0.8 + 0.2 * Math.sin(t * 9)) : 0, inS(t, 2) ? 0.18 * prog(t, wSun - 0.2, 1.2) : 0, 0);
    const sk = solidK(t); solid.visible = sk > 0.001; solid.position.y = (sk - 1) * LH - 0.01; solid.scale.y = 1;
    terracePeople.forEach((p, n) => { p.p.visible = t >= T0(13); p.p.rotation.y = t * 0.3 + p.ph; });
    // lace panels
    const sideKey = t < T0(4) ? 0 : t >= T0(5) ? 1 : Math.round(t * 30);
    if (sideKey !== lastSide) { lastSide = sideKey; reinstance(sidePanels, (o, i, d) => { const k = sideK(t, o); d.position.y = o.y - (1 - k) * 22; d.rotation.y += (1 - k) * 2.5; d.scale.setScalar(Math.max(0.001, k)); }); }
    sidePanels.visible = t >= T0(4); posts.visible = t >= T0(4) + 0.3;
    const roofKey = t < T0(6) ? 0 : t >= T0(7) ? 1 : Math.round(t * 30);
    if (roofKey !== lastRoof) { lastRoof = roofKey; reinstance(roofPanels, (o, i, d) => { const k = roofK(t, o); d.position.y = LH + (1 - Math.min(1, k)) * 6; d.scale.set(Math.max(0.001, k), 2.013 * Math.max(0.001, k), 1); }); }
    roofPanels.visible = t >= T0(6);
    // columns
    const cKey = !colsOn(t) ? 0 : t >= T0(11) ? 1 : Math.round(t * 30);
    if (cKey !== lastCol) { lastCol = cKey; const kf = c => (cKey === 1 ? 1 : colRowK(t, c));
      reinstance(trunks, (o, i, d) => { d.scale.y = Math.max(0.001, o.s[1] * kf(o.c)); });
      reinstance(branches, (o, i, d) => { const k = kf(o.c); d.position.y = o.c.y0 + o.c.h * 0.58 * k; d.scale.y = Math.max(0.001, o.s[1] * k); }); }
    trunks.visible = branches.visible = colsOn(t);
    heroG.visible = colsOn(t); heroG.scale.y = Math.max(0.001, cKey === 1 ? 1 : colRowK(t, HERO));
    const xr = inS(t, 11); heroMat.opacity = xr ? 0.35 : 1; heroMat.depthWrite = !xr;
    const ck = xr ? prog(t, wCables - 0.2, 0.9) : 0, ck2 = xr ? prog(t, wCables + 0.6, 0.7) : 0;
    kit.growRod(cab0, ck); cabB.forEach(c => kit.growRod(c, ck2));
    cableMat.color.setRGB(1, 0.69 + 0.3 * (xr ? Math.sin(t * 12) ** 2 : 0), 0.18);
    const sq = xr ? prog(t, wSqueeze - 0.1, 0.4) : 0;
    squeeze.forEach((c, k) => { c.visible = sq > 0.01; const s = k % 2 ? 1 : -1, y = 0.8 + Math.floor(k / 2) * 1.4, d = 0.75 - 0.25 * Math.sin(t * 9) ** 2; c.position.set(s * d, y, 0); c.rotation.z = s * Math.PI / 2; });
    loadArrows.forEach(g => { g.visible = xr && t > wSkinny - 0.6; const k = (t * 1.4) % 1; g.position.set(g.userData.x, HERO.h + 2.2 - k * 1.2, 0); });
    // ramps
    rampG.visible = t >= T0(4);
    rampPeople.forEach((p, n) => { const r = RA[p.r], s = (((p.off + p.v * t) % 1) + 1) % 1, x = lerp(r.x0, r.x1, s); p.p.position.set(x, rampY(r, x) + Math.abs(Math.sin(t * 6 + n)) * 0.06, r.z + p.side); p.p.visible = (t >= T0(13) || inS(t, 6)) && !(inS(t, 17) && p.r === 1 && Math.abs(x - lerp(-18, 6, C(uS(t, 17)))) < 6); });
    // bridges
    const b1 = t < T0(14) ? 0 : prog(t, T0(14) + 0.3, 2.6, ease.inOut);
    br1.visible = b1 > 0.001; br1Deck.scale.x = Math.max(0.001, b1);
    br1People.forEach((p, n) => { p.p.visible = t >= T0(15); const s = (((p.off + p.v * t) % 1) + 1) % 1; p.p.position.set(-s * L1, Math.abs(Math.sin(t * 6 + n)) * 0.06, p.side); });
    const b2 = t < T0(16) ? 0 : prog(t, wSecond, 1.6, ease.inOut);
    br2.visible = b2 > 0.001; br2.scale.z = Math.max(0.001, b2);
    br2People.forEach((p, n) => { p.p.visible = t >= T0(17); const s = (((p.off + p.v * t) % 1) + 1) % 1; p.p.position.set(p.side, Math.abs(Math.sin(t * 6 + n)) * 0.06, -s * L2); });
    kit.growRod(rod19, inS(t, 15) ? prog(t, w19 - 0.3, 0.8) : 0);
    // demo stage
    demo.visible = inS(t, 7, 9);
    snapG.visible = inS(t, 7); testG.visible = inS(t, 8); xrayG.visible = inS(t, 9);
    if (inS(t, 7)) {
      cracks.forEach((c, k) => (c.visible = t > wCrack - 0.2 + k * 0.12));
      const f = prog(t, wSnap - 0.1, 0.8, ease.in);
      halves[1].rotation.x = -f * 1.45; halves[1].position.y = 5.1 - f * 4.2; halves[1].position.z = -f * 1.2; halves[0].rotation.z = Math.sin(t * 40) * 0.01 * (f > 0 && f < 1 ? 1 : 0);
      chips.visible = t > wSnap - 0.1;
      if (chips.visible) reinstance(chips, (o, i, d) => { const a = t - (wSnap - 0.1); d.position.set(o.vx * a, Math.max(0.2, 5.1 + o.vy * a - 9.8 * a * a / 2), o.vz * a); d.rotation.set(a * 5 + i, a * 3, 0); });
    }
    if (inS(t, 8)) {
      bars.forEach(b => { const drop = prog(t, (b.s < 0 ? wOrd - 0.8 : w5 + 0.2), 0.5, ease.in), hit = drop >= 1;
        b.wt.position.set(0, lerp(7, 2.55, drop), 0);
        const brk = b.s < 0 ? prog(t, wOrd - 0.3, 0.4, ease.out) : 0;
        if (b.s < 0) { b.hs.forEach((h, k) => (h.rotation.z = (k ? 1 : -1) * brk * 0.9)); if (brk > 0) b.wt.position.y = lerp(2.55, 0.2, brk); }
        else { const wob = hit ? Math.sin((t - w5) * 20) * 0.03 * Math.max(0, 1 - (t - w5 - 0.7) * 2) : 0; b.hs.forEach((h, k) => (h.rotation.z = (k ? 1 : -1) * wob)); }
        const mk = b.s < 0 ? prog(t, T0(8) + 0.3, 0.8) : prog(t, w5 - 0.2, 1.2, ease.out); b.meter.scale.y = Math.max(0.01, (b.s < 0 ? 1.2 : 6.0) * mk); });
    }
    if (inS(t, 9)) {
      const ro = prog(t, wBars - 0.2, 1.0, ease.inOut);
      rebars.forEach((r, k) => { r.position.x = ro * 12 * (k % 2 ? 1 : -1); r.visible = ro < 0.98; });
      const fk = t - (wFibres - 0.3);
      fibres.visible = fk > 0;
      if (fibres.visible) reinstance(fibres, (o, i, d) => { const k = clamp((fk - o.d) / 1.2), e = ease.out(k), a = o.a + t * 3 * (1 - e);
        d.position.set(lerp(o.p[0] * 0.3 + Math.cos(a) * o.rr, o.p[0], e), lerp(Math.sin(a) * o.rr * 0.5 + 3, o.p[1], e), lerp(Math.sin(a * 1.3) * o.rr, o.p[2], e)); d.rotation.set(o.rx + (1 - e) * t * 4, 0, o.rz); d.scale.setScalar(k > 0 ? 1 : 0.001); });
    }
    // S2 sun rays + shimmer
    rays.visible = shimmer.visible = inS(t, 2);
    if (inS(t, 2)) {
      rays.material.opacity = 0.25 * prog(t, wSun - 0.3, 0.6) * (0.8 + 0.2 * Math.sin(t * 7));
      reinstance(shimmer, (o, i, d) => { const a = (t * 0.6 + o.ph) % 1; d.position.y = a * 14; d.position.x += Math.sin(t * 3 + i) * 0.6; d.scale.set(1 + Math.sin(t * 5 + i) * 0.4, 1, 1); });
    }
  });

  // Gus (S12 gag, S19 ending)
  const gusRampY = x => rampY(RA[0], x);
  on(t => {
    gus.visible = false; sparkle.forEach(s => (s.visible = false)); setTan(false);
    if (inS(t, 12)) {
      gus.visible = true; gus.scale.setScalar(0.65);
      const u = uS(t, 12), tWalk = T0(12) + 0.7, tSpread = wWings - 0.1, tTurn = wTan - 0.25;
      let x = GUSX, rotY = Math.PI / 2 + 0.6;   // facing -z (toward the glass) three-quarter while sunning
      if (t < tWalk) { x = lerp(GUSX - 3, GUSX, prog(t, T0(12), 0.7, ease.out)); rotY = 0.1; gus.userData.flap(t, false); }
      const spread = prog(t, tSpread, 0.35, ease.back) * (1 - prog(t, tTurn, 0.3));
      gus.position.set(x, gusRampY(x) + (t < tWalk ? Math.abs(Math.sin(t * 10)) * 0.05 : 0), RA[0].z + 0.2);
      if (t >= tWalk) {
        // spread wings to the sun, sway with pleasure; then turn to the camera showing the tan
        gus.traverse(o => { if (o.userData && o.userData.side) o.rotation.x = o.userData.side * (0.15 - 1.25 * spread - 0.1 * Math.sin(t * 5) * spread); });
        const turn = prog(t, tTurn, 0.45, ease.inOut);
        const toCam = Math.atan2(-(camera.position.z - gus.position.z), camera.position.x - gus.position.x);
        rotY = lerp(toCam + 0.55 + Math.sin(t * 2) * 0.08, toCam - 0.3, turn);
        if (t > tTurn + 0.2) setTan(true);
        if (t > tTurn + 0.2) sparkle.forEach((s, n) => { s.visible = true; const a = t * 4 + n * 1.26; s.position.set(gus.position.x + Math.cos(a) * 0.75, gus.position.y + 0.7 + Math.sin(t * 6 + n) * 0.25, gus.position.z + Math.sin(a) * 0.75); s.rotation.y = t * 5; });
        gus.position.y += t > tTurn + 0.2 ? Math.abs(Math.sin((t - tTurn) * 6)) * 0.08 * Math.max(0, 1 - (t - tTurn) * 0.6) : 0;
      }
      gus.rotation.set(0, rotY, 0);
    } else if (t >= T0(19) - 0.02) {
      gus.visible = true; gus.scale.setScalar(0.8); setTan(true);
      const k = prog(t, T0(19), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-4, 0, k), GP.y + lerp(2.5, 0, k) + (k < 1 ? Math.sin(k * Math.PI) * 0.8 : 0), GP.z);
      gus.userData.flap(t, k < 0.98);
      const dx = camera.position.x - gus.position.x, dz = camera.position.z - gus.position.z;
      gus.rotation.set(0, Math.atan2(-dz, dx) + 0.5 + Math.sin(t * 2.4) * 0.1 * (k > 0.98 ? 1 : 0), 0);
    }
  });

  // ---------------- camera ----------------
  const post = (t, cam, i) => {
    for (const e of hud) { if (t >= e.t0 && t < e.t1) hudP(e.s, cam, e.sx, e.sy, e.frac, prog(t, e.t0, 0.35, ease.back)); else e.s.visible = false; }
    let np = 0; if (t >= w400 - 0.1) { np = sideItems.length; roofItems.forEach(o => { if (roofK(t, o) > 0.5) np++; }); }
    panelCount.userData.set(`${Math.min(400, Math.round(np * 400 / NPANEL))} PANELS`);
    let nc = 0; if (t >= w300 - 0.1) colItems.forEach(c => { if (colRowK(t, c) > 0.5) nc++; });
    colCount.userData.set(`${Math.min(309, Math.round(nc * 309 / colItems.length))} COLUMNS`);
    if (gus.visible && t >= T0(19) + 0.5) {
      const lf = cam.fov; cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / cam.aspect)); cam.updateProjectionMatrix();
      gus.updateMatrixWorld(true); const hp = gus.localToWorld(V3(0.7, 1.4, 0)).project(cam); cam.fov = lf; cam.updateProjectionMatrix();
      hudP(nextB, cam, clamp(hp.x + 0.2, -0.8, 0.45), -0.25, 0.056, prog(t, T0(19) + 0.5, 0.35, ease.back));
    } else nextB.visible = false;
  };
  const dir = makeDirector(anim, camera, post);
  const C = ease.cruise;
  const orbit = (c, a0, a1, r0, r1, h0, h1, lookY = 0) => u => { const k = C(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [c.x + Math.sin(a) * r, c.y + lerp(h0, h1, k), c.z + Math.cos(a) * r], look: [c.x, c.y + lookY, c.z] }; };
  // S0 hook: skim low over the harbour, weaving between sailing boats, toward the empty pier and the fort
  dir.add({ t0: 0, fov: 64, path: (u, t) => {
    const k = 1 - Math.pow(1 - u, 1.25), z = lerp(330, 95, k), x = lerp(10, -30, k) + Math.sin(u * 8) * 9;
    const y = lerp(2.2, 9, sm(u)) + Math.sin(t * 4) * 0.3;
    const look = V3(x - 10 * Math.sin(t * 1.6), lerp(0, 4, u), z - 60).lerp(V3(-60, 6, 0), sm((u - 0.55) / 0.45));
    return { pos: [x, y, z], look: look.toArray(), roll: 0.2 * Math.sin(t * 2.4) * (1 - sm((u - 0.7) / 0.3)) };
  } });
  // S1 the glass box pops up; orbit close
  dir.add({ t0: T0(1), fov: 58, path: orbit(V3(0, 6, 0), 0.55, 0.05, 52, 42, 8, 5, 0) });
  // S2 hot: low at the glass, people sweltering inside
  dir.add({ t0: T0(2), fov: 58, path: u => { const k = C(u); return { pos: [lerp(-16, 6, k), lerp(5, 7, k), lerp(36, 32, k)], look: [lerp(-4, 10, k), 7.5, 18] }; } });
  // S3 solid walls slam up around it
  dir.add({ t0: T0(3), fov: 60, path: u => { const k = C(u); return { pos: [lerp(-34, 18, k), lerp(3, 11, k), lerp(46, 43, k)], look: [lerp(-22, 8, k), 8, OUT] }; } });
  // S4 the twist: lace sweeps up (close, rising along the south face)
  dir.add({ t0: T0(4), fov: 60, path: u => { const k = C(u); return { pos: [lerp(30, 8, k), lerp(4, 16, k), lerp(52, 47, k)], look: [lerp(14, -4, k), lerp(6, 10, k), OUT] }; } });
  // S5 top view: a perfect square
  dir.add({ t0: T0(5), fov: 60, path: (u, t) => { const k = C(u), a = lerp(0.3, -0.25, k); return { pos: [Math.sin(a) * 18, lerp(115, 98, k), 20 + Math.cos(a) * 14], look: [0, 0, 6] }; } });
  // S6 close along the lace: panels click in on the roof, shadows slide over the glass
  dir.add({ t0: T0(6), fov: 60, path: u => { const k = C(u); return { pos: [lerp(44, 40, k), lerp(9, 24, k), lerp(30, -10, k)], look: [lerp(30, 24, k), lerp(8, 14, k), lerp(16, -18, k)] }; } });
  // S7 a plain-concrete lace panel snaps
  dir.add({ t0: T0(7), fov: 56, path: u => { const k = C(u); return { pos: [STAGE.x + lerp(-4, 3, k), lerp(3.0, 2.2, k), STAGE.z + lerp(7.5, 6.8, k)], look: [STAGE.x, 4.6, STAGE.z] }; } });
  // S8 strength test
  dir.add({ t0: T0(8), fov: 58, path: u => { const k = C(u); return { pos: [STAGE.x + lerp(3.5, -2.5, k), lerp(3.6, 3.0, k), STAGE.z + lerp(8.5, 7.5, k)], look: [STAGE.x, 3.4, STAGE.z - 0.6] }; } });
  // S9 x-ray: rebar out, fibres in
  dir.add({ t0: T0(9), fov: 56, path: u => { const k = C(u); const a = lerp(-0.7, 0.7, k); return { pos: [STAGE.x + Math.sin(a) * 6.2, lerp(3.2, 5.0, k), STAGE.z + Math.cos(a) * 6.2], look: [STAGE.x, 5.3, STAGE.z] }; } });
  // S10 inside: tree columns shoot up, row by row
  dir.add({ t0: T0(10), fov: 62, path: (u, t) => { const k = C(u); return { pos: [lerp(-23, 9, k), lerp(1.5, 3.3, k), lerp(23.6, 21.0, k)], look: [lerp(-10, 18, k), 3.0, lerp(6, 2, k)] }; } });
  // S11 x-ray of one column: cables tension it
  dir.add({ t0: T0(11), fov: 56, path: (u, t) => { const k = C(u), a = lerp(-0.7, 0.5, k), r = lerp(4.6, 3.6, k); return { pos: [HERO.x + Math.sin(a) * r, lerp(1.8, 3.0, k), HERO.z - Math.cos(a) * r], look: [HERO.x, 2.6, HERO.z] }; } });
  // S12 Gus on the ramp in the lace shadows
  dir.add({ t0: T0(12), fov: 52, path: (u, t) => { const k = C(u), gx = GUSX, gy = gusRampY(gx); return { pos: [gx + lerp(3.4, 1.6, k), gy + lerp(1.9, 1.3, k), RA[0].z - lerp(1.0, 1.25, k)], look: [gx - 0.2, gy + 0.55, RA[0].z + 0.2] }; } });
  // S13 climb the ramps in the gap between glass and lace
  dir.add({ t0: T0(13), fov: 62, path: (u, t) => { const k = C(u); return { pos: [35.0, lerp(1.6, 14.5, k), 30.5 + Math.sin(t * 0.8) * 0.3], look: [-12, lerp(2.5, 11, k), lerp(29, 31, k)] }; } });
  // S14 the bridge leaps to the fort
  dir.add({ t0: T0(14), fov: 60, path: (u, t) => { const k = C(u), tip = BR1.x0 - L1 * br1Deck.scale.x; return { pos: [lerp(-38, -105, k), lerp(9, 7, k), lerp(30, 26, k)], look: [lerp(-45, tip + 4, k * 0.9), 15, BR1.z] }; } });
  // S15 under the bridge: 19 m above the sea
  dir.add({ t0: T0(15), fov: 62, path: (u, t) => { const k = C(u); return { pos: [lerp(-70, -100, k), lerp(-1.2, 1.5, k), lerp(14, 10, k)], look: [lerp(-82, -96, k), 12, BR1.z] }; } });
  // S16 second bridge into the old town
  dir.add({ t0: T0(16), fov: 60, path: (u, t) => { const k = C(u); return { pos: [lerp(-158, -166, k), lerp(25, 22, k), lerp(-92, -128, k)], look: [BR2.x - 2, 15, lerp(-120, -160, k)] }; } });
  // S17 the ramps today: moving lace shadows
  dir.add({ t0: T0(17), fov: 60, path: (u, t) => { const k = C(u); const x = lerp(-18, 6, k); return { pos: [x, rampY(RA[1], x) + 1.7, 32.4], look: [x + 12, rampY(RA[1], x + 12) - 2.2, 26] }; } });
  // S18 golden reveal
  dir.add({ t0: T0(18), fov: 58, path: orbit(V3(-40, 8, -5), 0.35, 0.85, 170, 150, 70, 55, 0) });
  // S19 alongside Gus on the terrace parapet (camera on the terrace side, he faces it)
  const ENDD = 7.8;
  dir.add({ t0: T0(19), fov: 50, path: (u, t) => {
    const a = lerp(Math.PI + 0.7, Math.PI - 0.15, u), d = ENDD, c = V3(GP.x, GP.y + 0.55, GP.z);
    return { pos: [c.x + Math.sin(a) * d, c.y + 2.6, c.z + Math.cos(a) * d], look: [c.x, c.y + 1.5, c.z] };
  } });

  dir.punch([wHot, wOven, wView, wLace, w72, w400, wSnap, w5, wFibres, w300, wSqueeze, wTan + 0.25, w115, w19, w2013, wName].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.t0, type: 'pop' }));
  sfx.push({ t: T0(19) + 0.5, type: 'pop' }, { t: wSnap, type: 'thud' }, { t: wOrd - 0.3, type: 'thud' }, { t: wWalls, type: 'thud' }, { t: wTan + 0.25, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity: end-frame Gus framing in the portrait frustum ----------------
  { const realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / camera.aspect));
    for (const t of [T0(19) + 0.8, T0(19) + 2, DUR - 0.034]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = []; gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(V3(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(o.matrixWorld).project(camera)); });
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), w = (Math.max(...xs) - Math.min(...xs)) / 2, top = (1 - Math.max(...ys)) / 2, bot = (1 - Math.min(...ys)) / 2;
      const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gus.quaternion), toCam = camera.position.clone().sub(gus.position).setY(0).normalize();
      console.error(`GUS t=${t.toFixed(2)} width ${(w * 100).toFixed(1)}% top ${(top * 100).toFixed(1)}% bottom ${(bot * 100).toFixed(1)}% centre ${((top + bot) / 2 * 100).toFixed(1)}% facing ${fwd.dot(toCam).toFixed(2)}`);
      camera.fov = lf; camera.updateProjectionMatrix();
    } }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

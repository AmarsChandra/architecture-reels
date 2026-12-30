// Venice MOSE barrier — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the barrier island strip runs along z (x in [-10, 70]); the Adriatic is x > 70, the lagoon x < -10.
// Three inlets cut the strip: Lido (z = -520), Malamocco (z = 0, the hero inlet, 8 gates), Chioggia (z = 520).
// Gates hinge at x = 18 on the seabed (y = -14.6) and lie flat toward the sea; rotation.z = A raises them.
// The old city sits in the lagoon around x = -450. Water "cutaways" clip the water out of half the hero inlet.
import { mergeItems, house, islandItems, WALLS, vaporetto, withFollow, movRod, setRod, ship, tug, waveWater, rain, placeHud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;

  // ---------------- constants ----------------
  const BED = -12, LAND = 2.2, XH = 18, PY = -14.6, GL = 28, A = 0.87, XS = 31;
  const INL = [{ zc: -520, hw: 62, n: 6, name: 'LIDO' }, { zc: 0, hw: 82, n: 8, name: 'MALAMOCCO' }, { zc: 520, hw: 62, n: 6, name: 'CHIOGGIA' }];
  const HERO = INL[1], HK = 3, HZ = -70 + 20 * HK;      // hero gate centre z = -10
  const GOLD = 0xf2c230;

  // ---------------- sky ----------------
  const skyTex = (top, hor) => {
    const c = document.createElement('canvas'); c.width = 2; c.height = 512;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const dayBg = skyTex(P.sky, P.skyHorizon), greyBg = skyTex('#8e9aa6', '#c9d0d6');
  const dayFog = new THREE.Color(P.skyHorizon), greyFog = new THREE.Color('#c9d0d6');

  // ---------------- water (lagoon side / sea side, split at x = XS inside the gate row) ----------------
  let seaStorm = 0;
  const ampL = x => (x < -250 ? 0.4 : 1);
  const waveL = (x, z, t) => ampL(x) * (0.7 * Math.sin(x * 0.15 + t * 2.6 + z * 0.05) + 0.5 * Math.sin(z * 0.21 - t * 2.1 + x * 0.06) + 0.3 * Math.sin((x - z) * 0.35 + t * 4) + 0.2 * Math.sin(x * 0.5 + z * 0.4 + t * 5.5));
  const waveS = (x, z, t) => waveL(x, z, t) * (1 + 1.6 * seaStorm) + seaStorm * 1.2 * Math.sin(x * 0.09 + t * 4.5);
  const lag = waveWater(scene, P.water, [XS + 1300, 2600], [220, 300], [(XS - 1300) / 2, 0], waveL);
  const sea = waveWater(scene, P.water, [1300 - XS, 2600], [200, 300], [(XS + 1300) / 2, 0], waveS);
  const cutPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 90), new THREE.Plane(new THREE.Vector3(-1, 0, 0), -20),
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -80), new THREE.Plane(new THREE.Vector3(0, 0, -1), -82)];
  for (const w of [lag, sea]) { w.material.depthWrite = false; w.renderOrder = 2; w.material.clippingPlanes = cutPlanes; w.material.clipIntersection = true; w.material.side = THREE.DoubleSide; }
  const blue = new THREE.Color(P.water), murky = new THREE.Color(0x7d8f55);
  // cut faces (water sections) for the cutaway
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x4f9cc4, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3 });
  const faceZ = new THREE.Mesh(new THREE.PlaneGeometry(100, 1), faceMat); faceZ.geometry.translate(0, 0.5, 0); scene.add(faceZ);
  const faceX0 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), faceMat); faceX0.geometry.translate(0.5, 0.5, 0); faceX0.rotation.y = Math.PI / 2; scene.add(faceX0);
  const faceX1 = faceX0.clone(); scene.add(faceX1);
  const edgeMat = kit.mat(0xe8f6fc, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const faceTop = kit.box(scene, [100, 0.25, 0.25], 0, [30, 0, 0], { material: edgeMat, center: true });
  const setCut = (zc, lvl) => {
    cutPlanes[0].constant = -zc;
    const show = zc > -81;
    for (const m of [faceZ, faceX0, faceX1, faceTop]) m.visible = show;
    if (!show) return;
    const h = lvl - BED;
    faceZ.position.set(30, BED, zc); faceZ.scale.set(1, h, 1);
    const len = zc + 82;
    faceX0.position.set(-20, BED, -82); faceX0.scale.set(len, h, 1);
    faceX1.position.set(80, BED, -82); faceX1.scale.set(len, h, 1);
    faceTop.position.set(30, lvl, zc);
  };

  // ---------------- seabed in the inlets, gate housings ----------------
  const bedC = 0xc9b48a, conc = 0xb9b3a8;
  for (const I of INL) {
    const W = I.hw * 2;
    kit.box(scene, [75, 3, W], bedC, [-22.5, BED - 3, I.zc]);
    kit.box(scene, [121, 3, W], bedC, [109.5, BED - 3, I.zc]);
    kit.box(scene, [34, 1.6, W], conc, [32, -18, I.zc]);                          // housing floor
    const half = I.n * 10;
    for (let k = 0; k <= I.n; k++) kit.box(scene, [34, 6, 1], conc, [32, -18, I.zc - half + 20 * k]);
    for (const x of [15.5, 48.5]) kit.box(scene, [1, 6, 2 * half], conc, [x, -18, I.zc]);
    for (const s of [-1, 1]) kit.box(scene, [34, 6, I.hw - half], conc, [32, -18, I.zc + s * (half + (I.hw - half) / 2)]);
    for (const x of [15.5, 48.5]) kit.box(scene, [1.2, 0.3, 2 * half], 0x8c877e, [x, -12, I.zc]);   // dark rim
  }
  // rubble + fish in the hero inlet
  { const r = rng(31), g = new THREE.IcosahedronGeometry(1, 0), im = new THREE.InstancedMesh(g, kit.mat(0x9c8a6a), 260), o = new THREE.Object3D();
    for (let n = 0; n < 260; n++) { let x = -55 + r() * 220; if (x > 13 && x < 51) x += 40; o.position.set(x, BED - 0.2, -80 + r() * 160); o.scale.set(0.5 + r() * 1.6, 0.3 + r() * 0.7, 0.5 + r() * 1.6); o.rotation.y = r() * 3; o.updateMatrix(); im.setMatrixAt(n, o.matrix); }
    im.castShadow = im.receiveShadow = true; scene.add(im); }
  const fish = [], rF = rng(77), fishMat = kit.mat(0xf08a3c), fishMat2 = kit.mat(0x5d6d7e);
  for (let n = 0; n < 80; n++) { const f = new THREE.Group(); scene.add(f);
    kit.box(f, [1.4, 0.6, 0.4], 0, [0, 0, 0], { material: n % 3 ? fishMat : fishMat2, center: true });
    const tl = kit.box(f, [0.5, 0.7, 0.12], 0, [-0.9, 0, 0], { material: n % 3 ? fishMat : fishMat2, center: true }); tl.rotation.y = 0.5;
    fish.push({ f, x0: rF() * 140, y: BED + 1.5 + rF() * 8, z: (n % 3 ? -78 + rF() * 74 : 8 + rF() * 70), v: (n % 2 ? 1 : -1) * (6 + rF() * 6), ph: rF() * 6 }); }
  const silt = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), new THREE.MeshBasicMaterial({ color: 0xf8f4e8, fog: false }), 500);
  silt.frustumCulled = false; scene.add(silt);
  const siltS = Array.from({ length: 500 }, () => [rF() * 100 - 20, BED + 0.5 + rF() * 11, -80 + rF() * 78, rF() * 6.28, 2 + rF() * 3]);
  const _o = new THREE.Object3D();
  const rainFx = rain(scene, 900, rng);

  // ---------------- gates ----------------
  const gateMat = kit.mat(GOLD, { roughness: 0.55 }), gateDark = kit.mat(0x8a6d1c), hingeMat = kit.mat(0x3a3f47);
  const gates = [];   // {g, inl, k}
  INL.forEach((I, ii) => {
    for (let k = 0; k < I.n; k++) {
      const zg = I.zc - I.n * 10 + 10 + 20 * k;
      const g = new THREE.Group(); g.position.set(XH, PY, zg); scene.add(g);
      const hero = ii === 1 && k === HK;
      if (!hero) {
        kit.box(g, [GL, 3.6, 19], 0, [GL / 2, 0, 0], { material: gateMat, center: true });
        kit.box(g, [1.2, 3.7, 19.1], 0, [GL - 0.6, 0, 0], { material: gateDark, center: true });
        for (const s of [-1, 1]) kit.box(g, [GL - 2, 0.3, 0.6], 0, [GL / 2, 1.85, s * 6], { material: gateDark, center: true });
      } else {
        // hollow hero gate with an open top so the water inside shows
        kit.box(g, [GL, 0.5, 19], 0, [GL / 2, -1.55, 0], { material: gateMat, center: true });
        for (const s of [-1, 1]) {
          kit.box(g, [GL, 3.6, 0.5], 0, [GL / 2, 0, s * 9.25], { material: gateMat, center: true });
          kit.box(g, [GL, 0.5, 2.2], 0, [GL / 2, 1.55, s * 8.0], { material: gateMat, center: true });
        }
        for (const x of [0.25, GL - 0.25]) kit.box(g, [0.5, 3.6, 19], 0, [x, 0, 0], { material: gateMat, center: true });
        for (const x of [1.6, GL - 1.6]) kit.box(g, [2.8, 0.5, 19], 0, [x, 1.55, 0], { material: gateMat, center: true });
        kit.box(g, [0.6, 0.5, 15], 0, [GL / 2, 1.55, 0], { material: gateDark, center: true });
        const inner = new THREE.Group(); inner.position.set(GL / 2, -1.3, 0); g.add(inner);
        const wbox = kit.box(inner, [GL - 1, 2.6, 18], 0, [0, 0, 0], { material: kit.mat(0x3f8fbf, { unique: true, roughness: 0.3, emissive: 0x1d5f8a, emissiveIntensity: 0.35 }) });
        wbox.castShadow = false;
        g.userData.inner = inner;
        const bubbles = [], rb = rng(5);
        for (let n = 0; n < 60; n++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.22 + rb() * 0.25, 8, 6), kit.mat(0xf4fbff, { emissive: 0xffffff, emissiveIntensity: 0.4 })); b.userData = { x: 1 + rb() * (GL - 2), z: -8 + rb() * 16, ph: rb() }; g.add(b); bubbles.push(b); }
        g.userData.bubbles = bubbles;
      }
      for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 3, 10), hingeMat); h.rotation.x = Math.PI / 2; h.position.set(0, 0, s * 6); g.add(h); }
      gates.push({ g, ii, k, hero });
    }
  });
  const heroGate = gates.find(x => x.hero).g;

  // air pipe from the compressor house on the quay down the channel wall to the hero gate hinge
  const pipeMat = kit.mat(0x5d6d7e, { unique: true, emissive: 0x9fe6ff, emissiveIntensity: 0 });
  kit.rod(scene, [12, LAND + 0.4, -90], [12, LAND + 0.4, -83], 0.5, 0, { material: pipeMat });
  kit.rod(scene, [12, LAND + 0.4, -83], [12, BED + 0.5, -83], 0.5, 0, { material: pipeMat });
  kit.rod(scene, [12, BED + 0.5, -83], [12, BED + 0.5, HZ], 0.5, 0, { material: pipeMat });
  kit.rod(scene, [12, BED + 0.5, HZ], [XH - 0.8, PY + 0.5, HZ], 0.5, 0, { material: pipeMat });
  const pulses = []; for (let n = 0; n < 8; n++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), kit.mat(0xe9fbff, { emissive: 0xbff3ff, emissiveIntensity: 1 })); scene.add(p); pulses.push(p); }
  const pipePath = [new THREE.Vector3(12, LAND + 0.4, -90), new THREE.Vector3(12, LAND + 0.4, -83), new THREE.Vector3(12, BED + 0.5, -83), new THREE.Vector3(12, BED + 0.5, HZ), new THREE.Vector3(XH - 0.8, PY + 0.5, HZ)];
  const pipeAt = u => { const segs = []; let L = 0; for (let i = 0; i < 4; i++) { const l = pipePath[i].distanceTo(pipePath[i + 1]); segs.push(l); L += l; }
    let d = u * L; for (let i = 0; i < 4; i++) { if (d <= segs[i]) return pipePath[i].clone().lerp(pipePath[i + 1], d / segs[i]); d -= segs[i]; } return pipePath[4].clone(); };

  // ---------------- barrier island strip, jetties, beach ----------------
  const segs = [[-900, -582], [-458, -82], [82, 458], [582, 900]];
  const isl = [];
  for (const [z0, z1] of segs) {
    kit.box(scene, [80, LAND + 14, z1 - z0], 0xd9cfb4, [30, -14, (z0 + z1) / 2]);
    kit.box(scene, [80.4, 0.5, z1 - z0], 0x9ccf7a, [30, LAND - 0.45, (z0 + z1) / 2]);
    kit.box(scene, [24, 14.6, z1 - z0], 0xeadfbf, [82, -14, (z0 + z1) / 2]);       // beach
    kit.box(scene, [6, 0.1, z1 - z0], 0x55595e, [4, LAND + 0.05, (z0 + z1) / 2]);         // road
  }
  for (const I of INL) for (const s of [-1, 1]) {
    kit.box(scene, [110, LAND + 15, 9], 0x9a958a, [115, -14, I.zc + s * (I.hw + 4.5)]);   // jetty
    kit.box(scene, [8, 4, 6], 0xf4f1ea, [168, LAND + 1, I.zc + s * (I.hw + 4.5)]);          // light at the tip
    kit.box(scene, [80, 1.2, 1.4], 0xd8d2c4, [30, LAND, I.zc + s * (I.hw + 0.7)]);           // quay edge
  }
  { // houses and trees on the strip, away from the inlets
    const items = [], r = rng(12);
    for (const [z0, z1] of segs) for (let z = z0 + 10; z < z1 - 10; z += 13) {
      if (INL.some(I => Math.abs(z - I.zc) < 150)) continue;
      for (const x of [16, 30, 46]) if (r() < 0.75) house(items, r, [x + (r() - 0.5) * 4, LAND, z], 9 + r() * 3, 9, 7 + r() * 8, r() < 0.5 ? 1 : 3, WALLS[Math.floor(r() * WALLS.length)]);
    }
    scene.add(mergeItems(items));
    const rt = rng(4);
    for (let n = 0; n < 120; n++) { const z = -880 + rt() * 1760; if (INL.some(I => Math.abs(z - I.zc) < 140)) continue; kit.tree(scene, [-4 + rt() * 70, LAND, z], 1.6 + rt()); }
  }
  // compressor house on the quay next to the hero gates
  kit.box(scene, [8, 6, 8], 0xeeeae0, [-3, LAND, -100]); kit.box(scene, [8.4, 0.6, 8.4], 0x6d8ea8, [-3, LAND + 6, -100]);
  { // paved quay beside the hero inlet (detail for the close shots)
    const tg = new THREE.BoxGeometry(2.3, 0.12, 2.3), im = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 0.85 }), 650), o = new THREE.Object3D(), c = new THREE.Color(), r = rng(21);
    let n = 0; for (let x = 3; x < 68 && n < 650; x += 2.5) for (let z = -86; z > -142 && n < 650; z -= 2.5) { o.position.set(x, LAND + 0.08, z); o.updateMatrix(); im.setMatrixAt(n, o.matrix); c.set([0xd8d0c0, 0xc9c0ae, 0xe2dccd, 0xbdb4a3][Math.floor(r() * 4)]); im.setColorAt(n, c); n++; }
    im.count = n; im.receiveShadow = true; scene.add(im);
    for (let x = 4; x < 68; x += 5) { kit.box(scene, [0.6, 1.0, 0.6], 0x3a3f47, [x, LAND + 0.1, -84.6]); }
    for (let x = 8; x < 68; x += 16) { kit.rod(scene, [x, LAND, -86], [x, LAND + 6, -86], 0.12, 0x3a3f47); kit.box(scene, [0.9, 0.4, 0.9], 0xf4f1ea, [x, LAND + 6, -86]); }
  }
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ g: kit.car(scene, [0, LAND, 0], P.cars[n % P.cars.length]), z0: n * 120, v: n % 2 ? 14 : -14 });
  // inlet marker rings (S6)
  const rings = INL.map(I => { const m = new THREE.Mesh(new THREE.TorusGeometry(40, 1.6, 8, 48), kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9, transparent: true })); m.rotation.x = Math.PI / 2; m.position.set(30, 4, I.zc); scene.add(m); return m; });

  // ---------------- the old city ----------------
  const city = new THREE.Group(); scene.add(city);
  { const items = [], r = rng(3);
    for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 6; iz++) {
      const W = 40, Dd = 46, cx = -600 + ix * 48 + 20, cz = -165 + iz * 54 + 23;
      for (const it of islandItems(r, W, Dd, { hMin: 9, hMax: 16 })) { it.p = [it.p[0] + cx, it.p[1], it.p[2] + cz]; items.push(it); }
    }
    // the main square island facing the lagoon (houses on three sides) + brick tower
    for (const it of islandItems(r, 46, 90, { hMin: 10, hMax: 15, skip: (cx) => cx > 10 })) { it.p = [it.p[0] - 323, it.p[1], it.p[2]]; items.push(it); }
    items.push({ s: [8, 46, 8], p: [-336, 0.6, 26], c: 0xb5654f }, { s: [9, 6, 9], p: [-336, 46.6, 26], c: 0xefe2c8 });
    items.push({ geo: new THREE.ConeGeometry(6.4, 12, 4), p: [-336, 58.6, 26], c: 0x6f9a7c, ry: Math.PI / 4 });
    city.add(mergeItems(items));
  }
  const piazzaPeople = kit.crowd(scene, 70, [-334, -28, -304, 28], 0.6, 61);
  // keep the S1 camera path (from (-303,-22) to (-328,10)) clear of people
  piazzaPeople.forEach(p => { p.userData.z0 = p.position.z; });
  const gauge = new THREE.Group(); gauge.position.set(-301, 0, -14); scene.add(gauge);
  for (let k = 0; k < 6; k++) kit.box(gauge, [0.5, 0.5, 0.5], k % 2 ? 0xffffff : 0xe8402f, [0, k * 0.5, 0]);
  kit.box(gauge, [0.3, 1.5, 0.3], 0x444444, [0, 3, 0]);
  // mooring posts (clusters of poles) along the channel to the city
  const poleMat = kit.mat(0x6b5038);
  for (let x = -70; x > -300; x -= 16) for (const z of [7, 22]) for (let k = 0; k < 3; k++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 8, 6), poleMat); p.position.set(x + (k - 1) * 0.7, 1, z + (k % 2) * 0.6); p.rotation.z = (k - 1) * 0.06; p.castShadow = true; scene.add(p);
    if (k === 1) kit.box(scene, [0.9, 0.5, 0.9], 0xf4f1ea, [x, 5, z + 0.6]);
  }
  const boats = [];
  for (let n = 0; n < 6; n++) boats.push({ g: vaporetto(kit, scene), z: n % 2 ? 30 : 50, x0: n * 70, v: n % 2 ? 9 : -9 });

  // ---------------- ships ----------------
  const hulls = [0x3a3f47, 0xb5473a, 0x2f5f8a, 0x2f6b4f];
  const mk = (k, len = 50) => ship(kit, scene, len, hulls[k % 4], 100 + k, rng);
  const shipA = mk(0), shipC = mk(1, 44), shipD = mk(2, 44), shipB = mk(3), shipE = mk(1, 40);
  const tugs = [tug(kit, scene, 0xe86a5c), tug(kit, scene, 0xf2c14e), tug(kit, scene, 0x4f8fd6)];
  const gulls = [];
  for (let n = 0; n < 9; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.9, 0.3, 0.3], 0xffffff, [0, 0, 0], { center: true }); const ws = [];
    for (const sd of [-1, 1]) { const piv = new THREE.Group(); g.add(piv); const w = kit.box(piv, [0.5, 0.08, 1.3], 0xf4f4f4, [0, 0, sd * 0.65], { center: true }); ws.push([piv, sd]); }
    g.scale.setScalar(1.5); gulls.push({ g, ws, n }); }
  const vapQ = vaporetto(kit, scene);
  const traffic = [{ g: mk(2, 60), z: 160, v: -6, x0: 0 }, { g: mk(3, 56), z: -240, v: 5, x0: 400 }, { g: mk(0, 64), z: 320, v: 7, x0: 800 }];

  // ---------------- the naive wall ----------------
  const walls = INL.map(I => { const g = new THREE.Group(); g.position.set(32, BED, I.zc); scene.add(g);
    kit.box(g, [10, 20, I.hw * 2], 0xbfb9ae, [0, 0, 0]); kit.box(g, [10.4, 1, I.hw * 2], 0x8f8a80, [0, 19.5, 0]); g.visible = false; return g; });

  // ---------------- dimension rods ----------------
  const dimMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const dimW = movRod(scene, dimMat, 0.45), dimL = movRod(scene, dimMat, 0.45);

  // ---------------- spray (storm) ----------------
  const spray = [], rS = rng(9);
  for (let n = 0; n < 70; n++) spray.push({ m: kit.box(scene, [0.7, 0.7, 0.7], 0xf6fbfd, [0, 0, 0], { center: true }), z: -80 + rS() * 160, ph: rS(), h: 4 + rS() * 6 });

  // ---------------- labels ----------------
  const L = (txt, c) => kit.label(scene, txt, [0, 0, 0], 1, c ? { color: c } : undefined);
  const lbl187 = L('187 cm'), lbl110 = L('110 cm'), lblIn = INL.map(I => L(I.name, '#ffe27a'));
  const lbl78 = L('78 GATES'), lbl20 = L('20 m WIDE'), lbl30 = L('UP TO 30 m'), lblMin = L('~30 MIN'), lbl2020 = L('OCT 2020'), lblAir = L('AIR IN');
  const title = L('MOSE BARRIER'), sub = L('Venice · 2020');
  const beeps = [kit.bubble(scene, 'BEEP!', [0, 0, 0], 1), kit.bubble(scene, 'BEEP BEEP!', [0, 0, 0], 1), kit.bubble(scene, 'JACKPOT!', [0, 0, 0], 1)];

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2);
  const det = new THREE.Group(); det.position.set(0.35, 0.8, 0.35); gus.add(det);
  kit.rod(det, [0, 0, 0], [1.25, -0.72, 0.15], 0.05, 0x3a3f47);
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), kit.mat(0x2f6fb0)); d.position.set(1.3, -0.74, 0.15); det.add(d);
    kit.box(det, [0.25, 0.18, 0.18], 0xe8402f, [0.55, -0.32, 0.06], { center: true }); }
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.1);
  const wings = gus.children.filter(c => c.userData && c.userData.side);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timelines ----------------
  const rot = (G, t) => {
    const { ii, k, hero } = G;
    if (t < T0(13)) return 0;
    if (t < T0(14)) return hero ? A * prog(t, T0(13) + 1.4, D(13) - 1.5, ease.inOut) : 0;
    if (t < T0(16)) return hero ? A : A * prog(t, T0(14) + 0.15 + Math.abs(k - HK) * 0.22 + (ii !== 1 ? 0.4 : 0), 1.8, ease.inOut);
    if (t < T0(17)) return A * (1 - prog(t, T0(16) + 0.4 + k * 0.18, 2.4, ease.inOut));
    if (t < T0(18)) return 0;
    return A * prog(t, T0(18) + [1, 0, 2][ii] * 0.35 + k * 0.08, 1.3, ease.out);
  };
  const cutZ = t => {
    if (t < T0(7)) return -90;
    if (t < T0(14)) return lerp(-90, 0, prog(t, T0(7) + 0.05, 0.8, ease.out));
    if (t < T0(16)) return -90;
    if (t < T0(18)) return 0;
    return -90;
  };
  const tideL = t => (t < T0(1) ? lerp(0.3, 1.0, prog(t, 0, T0(1), ease.linear)) : t < T0(2) ? lerp(1.0, 1.5, prog(t, T0(1), 2.5)) : 0);
  const seaL = t => (t >= T0(14) && t < T0(16) ? 1.2 * prog(t, T0(14) + 0.8, 2.2) : t >= T0(16) && t < T0(17) ? 1.2 * (1 - prog(t, T0(16), 2)) : 0);

  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const hudList = [];
  const hud = (s, a, b, ny, h = 0.08, nx = 0) => hudList.push([s, a, b, nx, ny, h]);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const pigeonAt = t => {     // Gus position in the gag and the ending
    if (t >= T0(17) && t < T0(18)) return new THREE.Vector3(lerp(20, 40, prog(t, T0(17), D(17), ease.linear)), LAND + 0.2, -88);
    if (t >= T0(19)) { const k = prog(t, T0(19) + 0.8, 2.2, ease.out); return new THREE.Vector3(lerp(70, 30, k), LAND + 0.2 + lerp(22, 0, k), lerp(-150, -88, k)); }
    return null;
  };
  let dir;

  on(t => {
    // sky
    const gold = prog(t, T0(19) - 0.2, 1.6);
    const grey = t < T0(2) || (t >= T0(14) + 0.5 && t < T0(16));
    setGolden(gold);
    if (gold <= 0) { scene.background = grey ? greyBg : dayBg; scene.fog.color.copy(grey ? greyFog : dayFog); }
    const fx = t < T0(2) ? -300 : (t >= T0(2) && t < T0(3)) || (t >= T0(6) && t < T0(7)) || (t >= T0(18) && t < T0(19)) ? 40 : 30;
    const fz = (t >= T0(2) && t < T0(3)) ? -250 : (t >= T0(6) && t < T0(7)) ? 0 : t >= T0(17) && t < T0(18) ? -60 : t >= T0(19) ? -40 : 0;
    focusSun(fx, fz);

    // water
    seaStorm = t >= T0(14) && t < T0(16) ? prog(t, T0(14) + 0.5, 2) * (1 - prog(t, T0(16), 1.5)) : 0;
    const lv = tideL(t);
    lag.position.y = lv; sea.position.y = Math.max(lv, seaL(t));
    lag.userData.update(t); sea.userData.update(t);
    const mk_ = t >= T0(4) && t < T0(6) ? prog(t, T0(4) + 0.6, 2.2) * (1 - prog(t, T0(5) + 1.5, 2.5)) : 0;
    lag.material.color.copy(blue).lerp(murky, mk_);
    const cz = cutZ(t); setCut(cz, 0.1);
    const xr = cz > -81 ? 1 : 0;
    lag.material.opacity = sea.material.opacity = xr ? 0.72 : 1;
    silt.visible = xr > 0;
    if (xr) { siltS.forEach(([x, y, z, ph, v], n) => { _o.position.set(-20 + (((x + 20 + v * t) % 100) + 100) % 100, y + Math.sin(t * 1.3 + ph) * 0.8, z + Math.cos(t * 0.9 + ph) * 1.2); _o.rotation.set(t + ph, t * 0.7, 0); _o.updateMatrix(); silt.setMatrixAt(n, _o.matrix); }); silt.instanceMatrix.needsUpdate = true; }
    fish.forEach(F => { F.f.visible = xr > 0; if (!xr) return; const x = -40 + (((F.x0 + F.v * t) % 140) + 140) % 140; F.f.position.set(x, F.y + Math.sin(t * 2 + F.ph) * 0.5, F.z); F.f.rotation.y = F.v > 0 ? 0 : Math.PI; });

    // city flood
    piazzaPeople.forEach((p, n) => { p.visible = t < T0(2); p.position.x += 0; p.position.y = 0.6 + Math.abs(Math.sin(t * 6 + n)) * 0.12; p.position.z = -28 + ((p.userData.z0 + 28 + t * (n % 2 ? 1.0 : -1.0)) % 56 + 56) % 56;
      const zl = lerp(-22, 10, clamp((-303 - p.position.x) / 25)); if (Math.abs(p.position.z - zl) < 2.2) p.position.z = zl + (p.position.z > zl ? 2.2 : -2.2); });
    boats.forEach(b => { const x = -320 + (((b.x0 + b.v * t) % 260) + 260) % 260; b.g.position.set(x, lv - 0.1, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    cars.forEach(c => { const z = -900 + (((c.z0 + c.v * t) % 1800) + 1800) % 1800; c.g.position.set(c.v > 0 ? 2.8 : 5.2, LAND + 0.15, z); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; c.g.visible = !INL.some(I => Math.abs(z - I.zc) < I.hw + 1); });

    // naive walls
    walls.forEach((w, n) => { w.visible = t >= T0(2) && t < T0(6); w.scale.y = Math.max(0.001, prog(t, T0(2) + 0.2 + n * 0.35, 1.4, ease.out) * (1 - prog(t, T0(5) + 0.3, 1.6, ease.in))); });
    rings.forEach((m, n) => { const a = T0(6) + 0.3 + n * 1.0; m.visible = t >= a && t < T0(7); if (m.visible) { const k = prog(t, a, 0.5, ease.back); m.scale.setScalar(Math.max(0.01, k)); m.material.opacity = 0.6 + 0.4 * Math.sin(t * 8); } });

    // ships
    const sail = (s, z, x, head, v) => { s.visible = true; s.position.set(x, Math.sin(t * 1.6 + z) * 0.3, z); s.rotation.y = head > 0 ? 0 : Math.PI; s.rotation.x = Math.sin(t * 1.3 + z) * 0.02 * (1 + 3 * seaStorm); };
    const qx = (stop, arrive, resume, v, head) => (t < resume ? stop - head * Math.max(0, arrive - t) * v : stop + head * (t - resume) * v);
    const qOn = t >= T0(3) && t < T0(6);
    for (const s of [shipA, shipC, shipD, shipE, vapQ]) s.visible = false;
    tugs.forEach((g, n) => { const on_ = t >= T0(3) && t < T0(6); g.visible = on_; if (!on_) return; const a = t * 0.5 * (n % 2 ? 1 : -1) + n * 2.1, c = [[110, -10], [140, -45], [-30, 10]][n];
      g.position.set(c[0] + Math.cos(a) * 16, Math.sin(t * 2 + n) * 0.3, c[1] + Math.sin(a) * 16); g.rotation.y = -a + (n % 2 ? -Math.PI / 2 : Math.PI / 2); });
    gulls.forEach(G => { const on_ = t >= T0(19); G.g.visible = on_; if (!on_) return; const n = G.n;
      G.g.position.set(75 - 7.5 * (t - T0(19)) - n * 7, 7 + (n % 3) * 2.2 + Math.sin(t * 1.5 + n) * 0.6, -74 + (n % 4) * 5); G.g.rotation.y = Math.PI;
      G.ws.forEach(([piv, sd]) => { piv.rotation.x = Math.sin(t * 9 + n) * 0.7 * sd; }); });
    if (qOn) {
      sail(shipA, 40, qx(66, T0(3) + 1.6, T0(5) + 1.6, 16, -1), -1);
      sail(shipC, 20, qx(118, T0(4) + 0.4, T0(5) + 2.2, 14, -1), -1);
      sail(shipD, -40, qx(-2, T0(4) + 0.8, T0(5) + 1.8, 14, 1), 1);
      sail(vapQ, -62, qx(-28, T0(4) + 1.2, T0(5) + 2.0, 12, 1), 1);
    }
    if (t >= T0(10) && t < T0(11)) sail(shipB, 42, lerp(130, -20, prog(t, T0(10), D(10), ease.linear)), -1); else shipB.visible = false;
    if (t >= T0(16) + 2.4 && t < T0(17)) sail(shipE, 44, lerp(150, 70, prog(t, T0(16) + 2.4, 3, ease.linear)), -1);
    traffic.forEach(s => { const x = 120 + (((s.x0 + s.v * t) % 900) + 900) % 900; sail(s.g, s.z, x, s.v, s.v); });

    // gates
    gates.forEach(G => { G.g.visible = t >= T0(8); G.g.rotation.z = rot(G, t);
      if (t >= T0(8) && t < T0(9)) { const d = prog(t, T0(8) + 0.4 + G.k * 0.42, 0.7, ease.out); G.g.position.y = PY + (1 - d) * 26; G.g.visible = d > 0.001 || G.ii !== 1; } else G.g.position.y = PY; });
    { const inn = heroGate.userData.inner, air = t < T0(13) ? 0 : t < T0(16) ? prog(t, T0(13) + 0.2, 1.8) : t < T0(17) ? 1 - prog(t, T0(16) + 0.2, 2) : 0;
      inn.scale.y = Math.max(0.02, 1 - air); inn.position.y = -1.3 - 1.3 * air; inn.visible = air < 0.98;
      heroGate.userData.bubbles.forEach(b => { const u = b.userData, on_ = t >= T0(13) && t < T0(14) + 0.5; b.visible = on_; if (!on_) return; const ph = (t * 1.6 + u.ph) % 1; b.position.set(u.x, -1.4 + ph * 3.0, u.z + Math.sin(t * 5 + u.ph * 9) * 0.3); }); }
    const pumping = t >= T0(12) && t < T0(13) + 2.2;
    pipeMat.emissiveIntensity = pumping ? 0.4 + 0.3 * Math.sin(t * 10) : 0;
    pulses.forEach((p, n) => { p.visible = pumping; if (pumping) p.position.copy(pipeAt(((t - T0(12)) * 0.55 + n / 8) % 1)); });

    // dimension rods (S9) on the hero gate
    const dk = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.6, 1.0, ease.out) : 0;
    dimW.visible = dimL.visible = dk > 0;
    if (dk > 0) { const k2 = prog(t, T0(9) + 1.8, 1.0, ease.out);
      setRod(dimW, new THREE.Vector3(XH + GL + 1.5, -11.6, HZ - 9.5), new THREE.Vector3(XH + GL + 1.5, -11.6, HZ + 9.5), dk);
      setRod(dimL, new THREE.Vector3(XH, -11.6, HZ - 10.8), new THREE.Vector3(XH + GL, -11.6, HZ - 10.8), k2); dimL.visible = k2 > 0; }

    // spray on the sea side of the raised gates
    spray.forEach(s => { const on_ = seaStorm > 0.2; s.m.visible = on_; if (!on_) return; const ph = (t * 0.9 + s.ph) % 1; s.m.position.set(38 + ph * 6, 1 + s.h * 4 * ph * (1 - ph), s.z); s.m.rotation.set(t * 3 + s.ph, t * 2, 0); });

    // Gus
    const gp = pigeonAt(t);
    gus.visible = !!gp;
    if (gp) gus.position.copy(gp);
    if (t >= T0(17) && t < T0(18)) {
      gus.rotation.set(0, Math.PI / 2 - 0.35, 0);     // walking along the quay (+x), facing a little toward the channel
      gus.position.y += Math.abs(Math.sin(t * 9)) * 0.12;
      det.rotation.y = Math.sin(t * 6) * 0.5; det.visible = true; gus.userData.flap(t, false);
      wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
    } else det.visible = false;

    // camera (needed for screen-anchored labels and Gus facing)
    if (dir) dir.apply(t);
    if (t >= T0(20)) {
      camera.updateMatrixWorld(); const cf = new THREE.Vector3(), crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); camera.getWorldDirection(cf);
      gulls.slice(0, 4).forEach((G, n) => { const ph = ((t - T0(20)) / 1.6 + n * 0.27) % 1, lat = 9 - 18 * ph;
        G.g.position.copy(camera.position).addScaledVector(cf, 7.5 + n * 0.8).addScaledVector(crt, lat).add(new THREE.Vector3(0, 1.5 + (n % 2) * 0.4, 0));
        G.g.rotation.y = Math.atan2(crt.z, -crt.x); });
    }
    rainFx.userData.update(t, camera.position, t < T0(2) ? 1 : t >= T0(14) && t < T0(16) ? prog(t, T0(14) + 0.3, 1) : 0);
    if (t >= T0(19)) {
      const landed = prog(t, T0(19) + 0.8, 2.2, ease.out) > 0.97;
      const c = camera.position.clone().sub(gus.position);
      const face = Math.atan2(-c.z, c.x);
      gus.rotation.set(0, landed ? face + 1.12 : Math.atan2(-62, -40), 0);
      if (landed) { gus.userData.flap(t, false); wings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); }); gus.position.y += Math.abs(Math.sin(t * 3)) * 0.05; }
      else { wings.forEach(w => w.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
    }
    next.visible = false;
    if (t >= T0(20) + 0.4) {
      camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      next.position.copy(gus.position).addScaledVector(cr, 2.6).add(new THREE.Vector3(0, 0.9, 0)); kit.popScale(next, prog(t, T0(20) + 0.4, 0.45, ease.back));
    }
    for (const [s, a, b, nx, ny, h] of hudList) {
      if (t < a || t >= b) { s.visible = false; continue; }
      placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back));
    }
  });

  // screen labels (ny 0.6..1.3 = upper third; caption band is |ny| < 0.2)
  hud(lbl187, T0(1) + 1.4, T0(2), 1.0, 0.1);
  hud(lbl110, T0(5) + 2.6, T0(6), 1.0, 0.1);
  INL.forEach((I, n) => hud(lblIn[n], T0(6) + 0.3 + n * 1.0, T0(7), 1.28 - n * 0.33, 0.07));
  hud(lbl78, T0(9) + 0.2, T0(10), 1.25, 0.09);
  hud(lbl20, T0(9) + 1.2, T0(10), 0.9, 0.07);
  hud(lbl30, T0(9) + 2.4, T0(10), 0.62, 0.07);
  hud(lblAir, T0(12) + 0.1, T0(13) + 2.5, 1.1, 0.08);
  hud(lblMin, T0(14) + 0.5, T0(15), 1.1, 0.09);
  hud(beeps[0], T0(17) + 1.6, T0(18), 1.25, 0.1, -0.35);
  hud(beeps[1], T0(17) + 2.4, T0(18), 0.95, 0.1, 0.1);
  hud(beeps[2], T0(17) + 3.3, T0(18), 0.65, 0.11, -0.3);
  hud(lbl2020, T0(18) + 1.0, T0(19), 1.1, 0.09);
  hud(title, T0(19) + 0.4, 1e9, 1.3, 0.09);
  hud(sub, T0(19) + 0.9, 1e9, 0.86, 0.055);

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera, { push: 0.25, drift: 0.6 }));
  const PI = Math.PI;
  // S0 hook: low and fast down a canal between flooded houses toward the main square
  dir.follow(0, (t, u) => { const x = -590 + 49 * t; return { pos: [x, 2.6 + Math.sin(t * 2.2) * 0.4, -7 + Math.sin(t * 1.3) * 0.8], look: [x + 40, 3.5 + Math.sin(t * 1.7), -7 + Math.sin(t * 0.9 + 1) * 6] }; })
    // S1 flooded main square, fast low orbit
    .follow(T0(1), (t, u) => ({ pos: [lerp(-303, -328, u), 2.3 + Math.sin(t * 2) * 0.2, lerp(-22, 10, u)], look: [lerp(-325, -338, u) + Math.sin(t * 0.9) * 6, 4.5 - 1.5 * u, lerp(10, 30, u)] }))
    // S2 fly along the strip toward the first inlet as its wall rises
    .add({ t0: T0(2), from: { pos: [40, 30, -880], look: [30, 0, -520] }, to: { pos: [36, 27, -640], look: [30, 0, -520] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S3-S4 skim along the queued ship toward the wall
    .follow(T0(3), (t, u) => { const x = shipA.position.x; return { pos: [x + 34 - 6 * u, 5 + 2 * u, 28 + 36 * u], look: [x - 10, 7, 40] }; })
    // S5 wall sinks, ships pass (low sweep over the lagoon side)
    .add({ t0: T0(5), from: { pos: [-60, 14, -78], look: [35, -2, -40] }, to: { pos: [-45, 12, 72], look: [35, -2, 40] }, ease: ease.linear, push: 0.1, drift: 0.4 })
    // S6 fast low sweep along the strip over the three inlets
    .add({ t0: T0(6), from: { pos: [85, 75, -780], look: [30, 0, -520] }, to: { pos: [75, 62, 260], look: [30, 0, 520] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S7-S8 water cut away, gates drop into the housings
    .add({ t0: T0(7), from: { pos: [-30, 30, -74], look: [30, -12, -8] }, to: { pos: [70, 16, -62], look: [34, -12, -4] }, push: 0.15, drift: 0.5 })
    // S9 78 gates, 20 m, 30 m
    .add({ t0: T0(9), orbit: { center: [32, -13, -10], radius: 40, radius2: 30, height: 30, height2: 20, a0: PI - 1.1, a1: PI + 1.1, lookY: 0 }, push: 0, drift: 0 })
    // S10 ship glides over the sleeping gates, camera crossing the other way
    .follow(T0(10), (t, u) => { const x = shipB.position.x; return { pos: [90 - 100 * u, 9, -36], look: [lerp(x, 30, 0.4), -6, 18] }; })
    // S11-S12 close on the hero gate, pipe lights up
    .add({ t0: T0(11), from: { pos: [-4, 10, -46], look: [30, -13.5, -10] }, to: { pos: [16, 1.5, -24], look: [27, -13, -8] }, ease: ease.linear, push: 0.15, drift: 0.6 })
    // S13 air in, gate floats up
    .add({ t0: T0(13), orbit: { center: [28, -9, -10], radius: 36, radius2: 27, height: 14, height2: 11, a0: PI + 0.3, a1: PI + 1.35, lookY: 2 }, push: 0, drift: 0 })
    // S14-S15 whole row stands up, sea rises, storm slaps (fast track along the row from the sea side)
    .add({ t0: T0(14), from: { pos: [50, 8, -74], look: [30, 2, -24] }, to: { pos: [50, 8, 60], look: [30, 2, 110] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S16 gates sink flat again (cutaway)
    .add({ t0: T0(16), from: { pos: [-26, 26, -72], look: [30, -8, 0] }, to: { pos: [62, 14, -64], look: [32, -8, 4] }, push: 0.12, drift: 0.5 })
    // S17 Gus with the metal detector on the quay above the gates (arc around him)
    .follow(T0(17), (t, u) => { const g = gus.position, a = -0.7 + 1.5 * u; return { pos: [g.x + 9 * Math.sin(a), 5.5, g.z - 9 * Math.cos(a)], look: [g.x + 1, 0.8, g.z + 5] }; })
    // S18 every row rises: fast track along the hero row, then on toward the far inlet
    .add({ t0: T0(18), from: { pos: [56, 16, -110], look: [30, 0, -50] }, to: { pos: [50, 14, 110], look: [30, 0, 170] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S19 golden hero of the raised row, Gus flies in
    .follow(T0(19), (t, u) => ({ pos: [34 + 4 * u, 16 - 2 * u, 60 - 120 * u], look: [30, 2, lerp(10, -95, u)] }))
    // S20 ending: arc alongside Gus, keeping distance
    .follow(T0(20), (t, u) => { const g = gus.position, a = -0.9 + 1.6 * u, r = 14.6 - 0.8 * u, ox = -3.6 / 15.8, oz = -15.4 / 15.8;
      const x = (ox * Math.cos(a) + oz * Math.sin(a)) * r, z = (-ox * Math.sin(a) + oz * Math.cos(a)) * r;
      return { pos: [g.x + x, g.y + 2.8, g.z + z], look: [g.x + 0.3, g.y + 5.4, g.z] }; });

  const W = words || [];
  const atAll = re => W.filter(w => re.test(w.w)).map(w => w.s);
  dir.punch([T0(3), T0(7), T0(12), T0(15), ...atAll(/^2019/), ...atAll(/^187/), ...atAll(/^110/), ...atAll(/^three$/i), ...atAll(/^78/), ...atAll(/^20$/), ...atAll(/^30$/), ...atAll(/^2020/), T0(19) + 0.5].filter(x => x != null && x < T0(20)).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) if (h[1] < 1e8) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: T0(2) + 0.6, type: 'thud' }, { t: T0(8) + 0.9, type: 'thud' }, { t: T0(12), type: 'ding' }, { t: T0(14) + 1.5, type: 'thud' }, { t: T0(16) + 2.6, type: 'thud' }, { t: T0(20) + 0.4, type: 'pop' });
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(17) + 1.6 + k * 0.4, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

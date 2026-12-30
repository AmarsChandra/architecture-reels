// London's underground mail railway: millions of letters, a gridlocked city, more vans make it worse, a private narrow-gauge
// railway seventy feet down (cutaway), tiny tunnels, driverless trains on powered rail sections, switch cabins, stations
// up high so gravity speeds trains away and slows them in, Gus and the letter trolley, the peak numbers, the reveal.
// Four sets: the street (with a cutaway section under it), a running tunnel, a station. One block per script sentence.
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod, strataTex, ringTex, tileTex, facadeTex, settTex, letterTex, sackTex } from './lib.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  if (renderer) renderer.localClippingEnabled = true;

  const SN = { hook: 0, jam: 1, naive: 2, stuck: 3, dig: 4, links: 5, tiny: 6, rails: 7, twist: 8, power: 9, cabin: 10, gag1: 11, gag2: 12, fun: 13, slope: 14, finale: 15, clock: 16, visit: 17, reveal: 18, follow: 19 };
  const sIdx = t => { let i = 0; for (let k = 0; k < S.length; k++) if (T0(k) <= t + 1e-6) i = k; return i; };
  const MODE = ['cut', 'street', 'street', 'street', 'cut', 'map', 'tun', 'tun', 'tun', 'cut', 'sta', 'sta', 'sta', 'cut', 'cut', 'sta', 'sta', 'tun', 'cut', 'sta'];
  const mode = t => MODE[sIdx(t)];

  // ---------------- word times ----------------
  const wn = {
    millions: wAt(/^million/i, 0, 1.1), street0: wAt(/^street/i, 0, 3.6),
    jammed: wAt(/^jam/i, 1, T0(1) + 1.2),
    more2: wAt(/^more/i, 2, T0(2) + 1.6),
    gridlock: wAt(/^gridlock/i, 3, T0(3) + 2.0), drivers3: wAt(/^driver/i, 3, T1(3) - 0.8),
    seventy: wAt(/^(70|seventy)/i, 4, T0(4) + 1.8), buses: wAt(/^bus/i, 4, T1(4) - 1.0),
    six: wAt(/^six/i, 5, T0(5) + 2.8), miles: wAt(/^mile/i, 5, T1(5) - 0.6),
    tiny: wAt(/^tiny/i, 6, T0(6) + 1.0), nine: wAt(/^nine/i, 6, T1(6) - 1.0),
    two7: wAt(/^two/i, 7, T0(7) + 0.8), bags: wAt(/^bag/i, 7, T1(7) - 1.0),
    driver8: wAt(/^driver/i, 8, T1(8) - 0.5),
    electric: wAt(/^electric/i, 9, T0(9) + 0.8), switched: wAt(/^switch/i, 9, T1(9) - 0.7),
    cabin: wAt(/^cabin/i, 10, T0(10) + 2.0), powers: wAt(/^power/i, 10, T0(10) + 2.3), send: wAt(/^send/i, 10, T1(10) - 0.6),
    trolley: wAt(/^trolley/i, 11, T0(11) + 2.2),
    dives: wAt(/^dive/i, 12, T0(12) + 0.3), back: wAt(/^backstroke/i, 12, T0(12) + 1.0), fan: wAt(/^fan/i, 12, T1(12) - 0.6),
    higher: wAt(/^higher/i, 13, T0(13) + 1.8),
    downhill: wAt(/^downhill/i, 14, T0(14) + 1.0), climbs: wAt(/^climb/i, 14, T0(14) + 2.8),
    four: wAt(/^four/i, 15, T0(15) + 2.6), day15: wAt(/^day/i, 15, T1(15) - 0.3),
    n1927: wAt(/^(1927|nineteen)/i, 16, T0(16) + 2.4), n2003: wAt(/^(2003|two)/i, 16, T1(16) - 0.8),
    visitors: wAt(/^visitor/i, 17, T0(17) + 1.6),
  };

  // ---------------- materials ----------------
  const settMat = new THREE.MeshStandardMaterial({ map: settTex(11), roughness: 0.95 }); settMat.map.repeat.set(1, 1);
  const paveMat = new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 0.95 });
  const kerbMat = kit.mat(0x9f998e);
  const facades = [facadeTex(3, '#9c5a45'), facadeTex(7, '#d9cdb2'), facadeTex(9, '#c2a46c'), facadeTex(13, '#b8b4aa')].map(tx => new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }));
  const stoneOffice = new THREE.MeshStandardMaterial({ map: facadeTex(21, '#ddd3bd', '#f4efe3'), roughness: 0.9 });
  const roofMat = kit.mat(0x5d6168);
  const strata = strataTex(3);
  const faceMat = new THREE.MeshStandardMaterial({ map: strata, roughness: 1, side: THREE.DoubleSide });
  const digPlaneA = new THREE.Plane(V3(1, 0, 0), 1e5), digPlaneB = new THREE.Plane(V3(-1, 0, 0), 1e5);
  const bandMat = new THREE.MeshStandardMaterial({ map: strata, roughness: 1, side: THREE.DoubleSide, clippingPlanes: [digPlaneA] });
  const ringT = ringTex(5); ringT.repeat.set(4, 1);
  const pipeMat = new THREE.MeshStandardMaterial({ map: ringT, roughness: 0.85, side: THREE.DoubleSide, clippingPlanes: [digPlaneB] });
  const tileT = tileTex(); tileT.repeat.set(1, 1);
  const tileMat = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.6, side: THREE.DoubleSide });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x6e665c, roughness: 1, clippingPlanes: [digPlaneB] });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.4, metalness: 0.5, clippingPlanes: [digPlaneB] });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x5a4434, roughness: 0.95, clippingPlanes: [digPlaneB] });
  const lampMat = kit.mat(0xfff1cc, { emissive: 0xffe2a0, emissiveIntensity: 1.4 });
  const darkMat = kit.mat(0x1c1915);
  const sackMat = new THREE.MeshStandardMaterial({ map: sackTex(4), roughness: 0.95 });
  const letterMat = new THREE.MeshStandardMaterial({ map: letterTex(), roughness: 0.8, side: THREE.DoubleSide });
  const trainGreen = kit.mat(0x2f6b52), trainCream = kit.mat(0xe8dcbc), trainDark = kit.mat(0x26292c), headLamp = kit.mat(0xfff3c4, { emissive: 0xffe08a, emissiveIntensity: 1.6 });
  const steel = kit.mat(0x59606a);

  // ================= STREET WORLD (origin) =================
  const ZC = 4;                                    // cut plane (front face of the cutaway), also the tunnel axis z
  const street = new THREE.Group(); scene.add(street);
  const south = new THREE.Group(); street.add(south);       // everything in front of the cut plane (hidden in cutaways)
  meshBox(street, new THREE.BoxGeometry(800, 0.02, 404), kit.mat(0x8f8a80), [0, -0.01, -198], false).castShadow = false;
  { const g = new THREE.PlaneGeometry(800, 9.5); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 800 / 5, uv.getY(i) * 9.5 / 5);
    const m = new THREE.Mesh(g, settMat); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.01, -3.25); m.receiveShadow = true; street.add(m); }
  meshBox(street, new THREE.BoxGeometry(800, 0.16, 3), paveMat, [0, 0.08, -9.5], false);
  meshBox(street, new THREE.BoxGeometry(800, 0.16, 2.5), paveMat, [0, 0.08, 2.75], false);
  meshBox(street, new THREE.BoxGeometry(800, 0.2, 0.2), kerbMat, [0, 0.1, -8], false);
  meshBox(street, new THREE.BoxGeometry(800, 0.2, 0.2), kerbMat, [0, 0.1, 1.5], false);
  // south side (non-cut views): more pavement, houses, city
  meshBox(south, new THREE.BoxGeometry(800, 0.2, 400), kit.mat(0x8f8a80), [0, -0.1, ZC + 200], false).castShadow = false;
  meshBox(south, new THREE.BoxGeometry(800, 0.16, 3), paveMat, [0, 0.08, ZC + 1.5], false);

  // terraces: merged per facade material
  const terraceGeo = facades.map(() => []), roofGeo = [];
  const lamps = [];
  const addTerrace = (x0, x1, zf, dir, r) => {
    for (let x = x0; x < x1;) {
      const w = 8 + Math.floor(r() * 3) * 4, h = 10.5 + Math.floor(r() * 3) * 3.5, d = 12, fi = Math.floor(r() * 4);
      const cx = x + w / 2, cz = zf + dir * d / 2;
      terraceGeo[fi].push(uvBox(w, h, d, 4, 3.5).translate(cx, h / 2, cz).toNonIndexed());
      roofGeo.push(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3).translate(cx, h + 0.25, cz).toNonIndexed());
      roofGeo.push(new THREE.BoxGeometry(1.2, 1.8, 0.8).translate(cx + w / 2 - 1, h + 1.2, cz).toNonIndexed());
      x += w;
    }
  };
  { const r = rnd(17); addTerrace(-400, -52, -11, -1, r); addTerrace(-8, 400, -11, -1, r); }
  const southGeo = facades.map(() => []), southRoof = [];
  { const r = rnd(29); for (let x = -400; x < 400;) { const w = 8 + Math.floor(r() * 3) * 4, h = 10.5 + Math.floor(r() * 3) * 3.5, fi = Math.floor(r() * 4); southGeo[fi].push(uvBox(w, h, 12, 4, 3.5).translate(x + w / 2, h / 2, ZC + 3 + 6).toNonIndexed()); southRoof.push(new THREE.BoxGeometry(w + 0.3, 0.5, 12.3).translate(x + w / 2, h + 0.25, ZC + 9).toNonIndexed()); x += w; } }
  facades.forEach((m, i) => { for (const [L, P] of [[terraceGeo[i], street], [southGeo[i], south]]) if (L.length) { const mesh = new THREE.Mesh(mergeGeometries(L), m); mesh.castShadow = true; mesh.receiveShadow = true; P.add(mesh); } });
  { const m = new THREE.Mesh(mergeGeometries(roofGeo), roofMat); m.castShadow = true; street.add(m); const m2 = new THREE.Mesh(mergeGeometries(southRoof), roofMat); m2.castShadow = true; south.add(m2); }
  // sorting office with a big arched door
  const SO = { x0: -52, x1: -8, dx0: -34, dx1: -26, dh: 5.5, H: 20, zf: -11 };
  meshBox(street, uvBox(SO.dx0 - SO.x0, SO.H, 30, 4, 3.5).translate(0, SO.H / 2, 0), stoneOffice, [(SO.x0 + SO.dx0) / 2, 0, SO.zf - 15]);
  meshBox(street, uvBox(SO.x1 - SO.dx1, SO.H, 30, 4, 3.5).translate(0, SO.H / 2, 0), stoneOffice, [(SO.x1 + SO.dx1) / 2, 0, SO.zf - 15]);
  meshBox(street, uvBox(SO.dx1 - SO.dx0, SO.H - SO.dh, 30, 4, 3.5).translate(0, (SO.H - SO.dh) / 2, 0), stoneOffice, [(SO.dx0 + SO.dx1) / 2, SO.dh, SO.zf - 15]);
  meshBox(street, new THREE.BoxGeometry(SO.x1 - SO.x0 + 0.6, 1.0, 30.6), kit.mat(0xcfc5ae), [(SO.x0 + SO.x1) / 2, SO.H + 0.5, SO.zf - 15]);
  meshBox(street, new THREE.BoxGeometry(SO.x1 - SO.x0 + 0.4, 0.6, 0.5), kit.mat(0xcfc5ae), [(SO.x0 + SO.x1) / 2, SO.dh + 0.6, SO.zf + 0.2]);
  { const inner = new THREE.Mesh(new THREE.BoxGeometry(SO.dx1 - SO.dx0 - 0.1, SO.dh - 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x3a342d, roughness: 1, side: THREE.BackSide })); inner.position.set((SO.dx0 + SO.dx1) / 2, SO.dh / 2, SO.zf - 8); street.add(inner); }
  // street lamps
  for (let x = -200; x <= 200; x += 22) { kit.rod(street, [x, 0, -8.6], [x, 4.6, -8.6], 0.08, 0x2f3438); meshBox(street, new THREE.BoxGeometry(0.4, 0.5, 0.4), lampMat, [x, 4.8, -8.6], false); }
  // city filler beyond
  const cityMats = [0xb86e55, 0xd9cbb4, 0xc9a873, 0x9a5a48, 0xcfc4b2, 0xa9a39a, 0xe0d2b4].map(c => kit.mat(c));
  { const n = kit.city(street, [-400, -400, 400, -60], { seed: 5, minH: 9, maxH: 26, cell: 20, fill: 0.85 }); let ci = 0; n.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = cityMats[ci++ % cityMats.length]; } }); }
  { const s2 = kit.city(south, [-400, 40, 400, 400], { seed: 8, minH: 9, maxH: 26, cell: 20, fill: 0.85 }); let ci = 3; s2.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = cityMats[ci++ % cityMats.length]; } }); }

  // ---------------- vehicles ----------------
  const wheel = (g, x, y, z, r, w = 0.25) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 12), kit.mat(0x26241f)); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const mkBus = (parent) => {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [8.4, 2.0, 2.4], 0x3d6b55, [0, 0.4, 0]); kit.box(g, [8.2, 1.9, 2.4], 0xe9dfc4, [0, 2.4, 0]);
    kit.box(g, [7.6, 0.6, 2.44], 0x2e3a42, [0.2, 1.5, 0]); kit.box(g, [7.6, 0.6, 2.44], 0x2e3a42, [0, 3.35, 0]);
    kit.box(g, [8.3, 0.12, 2.42], 0x3d6b55, [0, 4.28, 0]);
    for (const x of [-2.8, 2.8]) for (const z of [-1.1, 1.1]) wheel(g, x, 0.5, z, 0.5);
    return g;
  };
  const vanCols = [0x2b3d5c, 0x2f4f3e, 0xb08a3a, 0x5c6168, 0x4a3b52];
  const mkVan = (parent, col) => {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [3.2, 2.1, 2.1], col, [-0.8, 0.45, 0]); kit.box(g, [1.5, 1.6, 2.0], col, [1.55, 0.45, 0]);
    kit.box(g, [0.06, 0.6, 1.7], 0x2d3a46, [2.3, 1.3, 0]); kit.box(g, [3.3, 0.12, 2.15], 0xe8e1d0, [-0.8, 2.5, 0]);
    for (const x of [-1.6, 1.4]) for (const z of [-1.0, 1.0]) wheel(g, x, 0.42, z, 0.42);
    return g;
  };
  const mkCart = (parent) => {
    const g = new THREE.Group(); parent.add(g);
    const horse = new THREE.Group(); horse.position.set(1.4, 0, 0); g.add(horse);
    const hc = kit.mat(0x6b4a33);
    meshBox(horse, new THREE.BoxGeometry(1.6, 0.75, 0.6), hc, [0, 1.35, 0]);
    const neck = meshBox(horse, new THREE.BoxGeometry(0.35, 0.9, 0.35), hc, [0.85, 1.75, 0]); neck.rotation.z = -0.5;
    const hd = meshBox(horse, new THREE.BoxGeometry(0.6, 0.3, 0.3), hc, [1.2, 2.1, 0]); hd.rotation.z = -0.4;
    meshBox(horse, new THREE.BoxGeometry(0.12, 0.6, 0.1), kit.mat(0x2a2018), [-0.85, 1.25, 0]).rotation.z = 0.3;
    const legs = [];
    for (const x of [-0.6, 0.6]) for (const z of [-0.2, 0.2]) { const p = new THREE.Group(); p.position.set(x, 1.05, z); horse.add(p); meshBox(p, new THREE.BoxGeometry(0.14, 1.0, 0.14), hc, [0, -0.5, 0]); legs.push(p); }
    meshBox(g, new THREE.BoxGeometry(2.4, 0.25, 1.5), kit.mat(0x8a6a4a), [-1.3, 0.95, 0]);
    for (const z of [-0.72, 0.72]) meshBox(g, new THREE.BoxGeometry(2.4, 0.5, 0.08), kit.mat(0x7a5a3a), [-1.3, 1.3, z]);
    for (const z of [-0.85, 0.85]) wheel(g, -1.3, 0.7, z, 0.7, 0.12);
    for (const z of [-0.4, 0.4]) kit.rod(g, [-0.2, 1.0, z], [1.0, 1.2, z * 0.8], 0.04, 0x5a4030);
    for (let k = 0; k < 5; k++) { const m = meshBox(g, new THREE.SphereGeometry(0.42, 8, 6), sackMat, [-2.2 + k * 0.45, 1.35 + (k % 2) * 0.25, (k % 3 - 1) * 0.35]); m.scale.set(1, 0.7, 0.85); }
    g.userData.legs = legs; g.userData.horse = horse;
    return g;
  };
  // jammed lanes: positions are where vehicles sit at the lock time; before that they creep
  const LANE = { wb: { z: -6.3, d: -1 }, eb: { z: -1.3, d: 1 } };
  const vehicles = [];
  { const r = rng(4);
    for (const key of ['wb', 'eb']) {
      const L = LANE[key]; let x = -180;
      let n = 0;
      while (x < 180) {
        const kind = ['van', 'cart', 'bus', 'van', 'cart', 'van'][(n + (key === 'eb' ? 2 : 0)) % 6];
        const len = kind === 'bus' ? 8.6 : kind === 'cart' ? 5.0 : 4.8;
        if (key === 'wb' && x + len > SO.dx0 - 3 && x < SO.dx1 + 3) { x = SO.dx1 + 3; continue; }
        if (key === 'eb' && x + len > -18 && x < -10) { x = -10; continue; }      // the tipping cart sits here
        const g = kind === 'bus' ? mkBus(street) : kind === 'cart' ? mkCart(street) : mkVan(street, vanCols[n % 5]);
        vehicles.push({ g, kind, xs: x + len / 2, z: L.z, d: L.d, len, ph: r() * 6, lane: key });
        x += len + 1.2 + r() * 1.2; n++;
      }
    }
  }
  const tipCart = mkCart(street); tipCart.position.set(-14, 0, LANE.eb.z);
  const creep = t => 0.9 * t + 0.6 * Math.sin(0.8 * t);
  const LOCK = { wb: T0(SN.naive), eb: T0(SN.stuck) + 1.0 };
  const vehX = (o, t) => {
    const tl = LOCK[o.lane];
    let x = o.xs + o.d * (creep(Math.min(t, tl)) - creep(tl));
    if (mode(t) === 'cut' && t > T0(SN.reveal)) x = o.xs + o.d * 3.2 * (t - T0(SN.reveal));    // calm, moving street at the end
    return ((x + 200) % 400 + 400) % 400 - 200;
  };
  // extra vans pouring out of the sorting office (S2-S3)
  const extra = [];
  for (let k = 0; k < 7; k++) extra.push({ g: mkVan(street, vanCols[(k + 2) % 5]), k });
  const exT = k => T0(SN.naive) + 0.25 + k * 0.55;
  const exPos = (o, t) => {
    const a = (t - exT(o.k));
    const tx = -30 + (o.k % 2 ? 1 : -1) * (3 + Math.floor((o.k + 1) / 2) * 5.6) + (o.k === 0 ? 3 : 0);
    if (a < 0) return { x: -30, z: -20, ry: -Math.PI / 2, vis: false };
    const k1 = clamp(a / 1.1), k2 = clamp((a - 1.0) / 1.0);
    const z = lerp(-19, -3.8, ease.out(k1));
    const x = lerp(-30, tx, ease.inOut(k2));
    const ry = lerp(-Math.PI / 2, tx > -30 ? 0 : Math.PI, ease.inOut(k2));
    return { x, z, ry, vis: true };
  };
  // pedestrians
  const peds = [];
  { const r = rng(55); for (let n = 0; n < 70; n++) { const sideS = n % 2 === 0; const p = kit.person(sideS ? street : street, [0, 0.16, 0]); p.children[0].material = kit.mat([0x4f5f75, 0x6f5a46, 0x8a6a4a, 0x5f6f5a, 0x3f3f4a, 0x7a6f5f][n % 6]);
    peds.push({ p, z: sideS ? -9.6 + r() * 1.0 : 2.2 + r() * 0.9, x0: r() * 400, d: r() > 0.5 ? 1 : -1, v: 1.0 + r() * 0.5, ph: r() * 6 }); } }

  // letters burst helper (instanced thin envelopes)
  const mkLetters = (parent, n, seed) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.006, 0.15), letterMat, n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
    const r = rng(seed), P = []; for (let i = 0; i < n; i++) P.push({ a: r() * 6.283, v: 2 + r() * 4, up: 3 + r() * 4, s: r(), w: 2 + r() * 6, k: r() });
    return { m, P, hide() { for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; } };
  };
  const cartBurst = mkLetters(street, 140, 7);

  // route glow for the map shot (drawn through the city)
  const route = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 7).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 1, depthTest: false, depthWrite: false }));
  route.renderOrder = 5; route.position.set(-300, 0.6, ZC); street.add(route);
  const pins = [-300, -100, 100, 300].map((x, i) => { const g = new THREE.Group(); g.position.set(x, 0, ZC); street.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 24, 16).translate(0, 12, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9fe0ff : 0xffe9c2, transparent: true, opacity: 0.85, depthTest: false })); c.renderOrder = 6; g.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8.5, 1.0, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffc94a, depthTest: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.8; ring.renderOrder = 6; g.add(ring);
    return g; });

  // ================= CUTAWAY under the street =================
  const cut = new THREE.Group(); scene.add(cut);
  const Y_ST = -13.5, Y_MAIN = -21, STC = [-300, -100, 100, 300];
  const nearSt = x => { let best = STC[0]; for (const c of STC) if (Math.abs(x - c) < Math.abs(x - best)) best = c; return best; };
  const yr = x => { const d = Math.abs(x - nearSt(x)); const b = d < 25 ? 1 : d < 75 ? 1 - ease.smooth((d - 25) / 50) : 0; return Y_MAIN + (Y_ST - Y_MAIN) * b; };
  const dyr = x => (yr(x + 0.25) - yr(x - 0.25)) / 0.5;
  const inSt = x => Math.abs(x - nearSt(x)) <= 22;
  // front face with the tunnel hole
  {
    const sh = new THREE.Shape(); sh.moveTo(-400, -95); sh.lineTo(400, -95); sh.lineTo(400, 0); sh.lineTo(-400, 0); sh.closePath();
    const top = [], bot = [];
    for (let x = -390; x <= 390; x += 1) {
      for (const c of STC) { if (x === c - 22) top.push([x, yr(x) + 2.2]); }
      top.push([x, inSt(x) ? yr(x) + 5.2 : yr(x) + 2.2]);
      for (const c of STC) { if (x === c + 22) top.push([x, yr(x) + 2.2]); }
      bot.push([x, yr(x) - 0.6]);
    }
    const hole = new THREE.Path(); hole.moveTo(...top[0]); top.forEach(p => hole.lineTo(...p)); bot.reverse().forEach(p => hole.lineTo(...p)); hole.closePath();
    sh.holes.push(hole);
    const face = new THREE.Mesh(new THREE.ShapeGeometry(sh), faceMat); face.position.z = ZC; face.receiveShadow = true; cut.add(face);
  }
  // half pipe (back half, z < ZC) from xa to xb, axis y = yr + off, radius R
  const halfPipe = (xa, xb, R, off, mat, step = 1, n = 14, vScale = 1) => {
    const pos = [], uv = [], idx = []; let row = 0;
    for (let x = xa; x <= xb + 1e-6; x += step) {
      const yc = yr(x) + off;
      for (let j = 0; j <= n; j++) { const f = j / n * Math.PI; pos.push(x, yc + R * Math.cos(f), ZC - R * Math.sin(f)); uv.push(j / n * 4 * R / 1.35 / 2, x / vScale); }
      if (row > 0) for (let j = 0; j < n; j++) { const a = (row - 1) * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      row++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; cut.add(m); return m;
  };
  const segs = [[-390, -322], [-278, -122], [-78, 78], [122, 278], [322, 390]];
  segs.forEach(([a, b]) => halfPipe(a, b, 1.35, 0.85, pipeMat));
  STC.forEach(c => {
    halfPipe(c - 22, c + 22, 3.8, 1.4, tileMat, 2, 16, 8);
    for (const s of [-1, 1]) {
      const pos = [V3(0, 0, 0)], x = c + s * 22, ys = yr(x) + 1.4; const P = [x, ys, ZC];
      const arr = [...P]; for (let j = 0; j <= 16; j++) { const f = j / 16 * Math.PI; arr.push(x, ys + 3.8 * Math.cos(f), ZC - 3.8 * Math.sin(f)); }
      const idx = []; for (let j = 1; j <= 16; j++) idx.push(0, j, j + 1);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.setIndex(idx); g.computeVertexNormals();
      cut.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.8, side: THREE.DoubleSide })));
      // dark mouth
      const arr2 = [x - s * 0.03, yr(x) + 0.85, ZC]; for (let j = 0; j <= 12; j++) { const f = j / 12 * Math.PI; arr2.push(x - s * 0.03, yr(x) + 0.85 + 1.3 * Math.cos(f), ZC - 1.3 * Math.sin(f)); }
      const i2 = []; for (let j = 1; j <= 12; j++) i2.push(0, j, j + 1);
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(arr2, 3)); g2.setIndex(i2);
      cut.add(new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: 0x2a231c, side: THREE.DoubleSide })));
      void pos;
    }
    // back platform, lamps, sacks
    meshBox(cut, new THREE.BoxGeometry(42, 1.5, 2.7), kit.mat(0xb9ab92), [c, Y_ST + 0.15, ZC - 2.4], false);
    meshBox(cut, new THREE.BoxGeometry(42, 0.1, 0.3), kit.mat(0xe9c46a), [c, Y_ST + 0.92, ZC - 1.2], false);
    for (let x = c - 20; x <= c + 20; x += 5) meshBox(cut, new THREE.BoxGeometry(1.2, 0.12, 0.6), lampMat, [x, Y_ST + 5.0, ZC - 0.9], false);
    { const r = rng(c + 500); for (let k = 0; k < 24; k++) { const m = meshBox(cut, new THREE.SphereGeometry(0.4, 8, 6), sackMat, [c - 18 + r() * 36, Y_ST + 1.15 + (k % 3) * 0.2, ZC - 2.2 - r() * 1.2]); m.scale.set(1, 0.7, 0.8); }
      for (let k = 0; k < 6; k++) { const p = kit.person(cut, [c - 15 + k * 6 + r() * 2, Y_ST + 0.9, ZC - 2.6 - r() * 0.6]); p.children[0].material = kit.mat([0x34475e, 0x4f5f75][k % 2]); } }
  });
  // bed, rails, sleepers and the conductor rail along the profile (1 m pieces)
  const XS = []; for (let x = -389.5; x < 390; x += 1) XS.push(x);
  instBoxes(cut, bedMat, XS.map(x => ({ p: [x, yr(x) - 0.3, ZC - 0.05], s: [1.04, 0.6, 2.3], rz: Math.atan(dyr(x)) })), false);
  const TRK = [ZC - 0.6, ZC + 0.6];
  instBoxes(cut, railMat, XS.flatMap(x => TRK.flatMap(z => [-0.305, 0.305].map(o => ({ p: [x, yr(x) + 0.05, z + o], s: [1.02, 0.1, 0.07], rz: Math.atan(dyr(x)) })))), false);
  { const L = []; for (let x = -389.5; x < 390; x += 0.7) for (const z of TRK) L.push({ p: [x, yr(x) + 0.0, z], s: [0.18, 0.06, 0.9], rz: Math.atan(dyr(x)) }); instBoxes(cut, sleeperMat, L, false); }
  const condMat = new THREE.MeshBasicMaterial({ color: 0xffffff, clippingPlanes: [digPlaneB] });
  const cond = instBoxes(cut, condMat, XS.map(x => ({ p: [x, yr(x) + 0.07, ZC - 0.6], s: [1.02, 0.1, 0.09], rz: Math.atan(dyr(x)), c: 0x4a4744 })), false);
  const COFF = new THREE.Color(0x4a4744), CON = new THREE.Color(0xffd23a), _cc = new THREE.Color();
  // wall lamps along the main tunnel back wall
  instBoxes(cut, lampMat, XS.filter((x, i) => i % 7 === 0 && !inSt(x)).map(x => ({ p: [x, yr(x) + 1.6, ZC - 0.75], s: [0.5, 0.12, 0.1] })), false);
  // the dig: clay band that hides the unbuilt tunnel, and the tunnelling shield
  const band = (() => { const sh = new THREE.Shape(); sh.moveTo(-60, -23.2); sh.lineTo(160, -23.2); sh.lineTo(160, -11.2); sh.lineTo(-60, -11.2); sh.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), bandMat); m.position.z = ZC + 0.03; m.renderOrder = 1; cut.add(m); return m; })();
  const backdrop = (() => { const sh = new THREE.Shape(); sh.moveTo(-60, -23.2); sh.lineTo(75, -23.2); sh.lineTo(75, -11.2); sh.lineTo(-60, -11.2); sh.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ map: strata, roughness: 1, color: 0x8a8070, side: THREE.DoubleSide })); m.position.z = ZC - 1.42; cut.add(m); return m; })();
  const shield = new THREE.Group(); cut.add(shield);
  { const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.2, 20, 1, false, Math.PI / 2, Math.PI), kit.mat(0x5d564c, { roughness: 0.7, metalness: 0.2 })); cyl.rotation.z = Math.PI / 2; shield.add(cyl);
    for (let k = 0; k < 6; k++) { const s = meshBox(shield, new THREE.BoxGeometry(0.3, 0.25, 0.25), kit.mat(0x4a4038), [1.2, Math.cos(k / 5 * Math.PI) * 1.3, -Math.sin(k / 5 * Math.PI) * 1.3]); s.castShadow = false; }
    const p = kit.person(shield, [-1.6, -0.85, -0.6], 0.95); p.children[0].material = kit.mat(0x6f5a46); }
  const digX = t => lerp(-20, 18, prog(t, T0(SN.dig) + 0.6, T1(SN.dig) - T0(SN.dig) - 0.4, ease.linear));
  // stack of five buses for scale
  const busStack = [0, 1, 2, 3, 4].map(k => { const b = mkBus(cut); b.position.set(-6, Y_MAIN + k * 4.4 + 0.05, ZC + 2.2); return b; });

  // ---------------- trains ----------------
  const CARL = 2.5;
  const mkCar = (kind, parent) => {
    const g = new THREE.Group(); parent.add(g);
    meshBox(g, new THREE.BoxGeometry(2.3, 0.16, 0.7), trainDark, [0, 0.24, 0]);
    for (const x of [-0.75, 0.75]) for (const z of [-0.3, 0.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), trainDark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.14, z); g.add(w); }
    if (kind === 'motor' || kind === 'motorR') {
      const s = kind === 'motor' ? 1 : -1;
      meshBox(g, new THREE.BoxGeometry(1.7, 0.62, 0.8), trainGreen, [-s * 0.3, 0.63, 0]);
      const nose = meshBox(g, new THREE.BoxGeometry(0.75, 0.48, 0.8), trainGreen, [s * 0.82, 0.55, 0]); nose.rotation.z = -s * 0.35;
      meshBox(g, new THREE.BoxGeometry(1.72, 0.08, 0.82), trainCream, [-s * 0.3, 0.72, 0]);
      for (const z of [-0.24, 0.24]) meshBox(g, new THREE.BoxGeometry(0.06, 0.12, 0.14), headLamp, [s * 1.12, 0.45, z], false);
      meshBox(g, new THREE.BoxGeometry(0.5, 0.1, 0.6), trainDark, [-s * 0.4, 0.98, 0]);
    } else {
      meshBox(g, new THREE.BoxGeometry(2.1, 0.5, 0.8), trainGreen, [0, 0.57, 0]);
      meshBox(g, new THREE.BoxGeometry(2.12, 0.08, 0.82), trainCream, [0, 0.8, 0]);
      for (let k = 0; k < 4; k++) { const m = meshBox(g, new THREE.SphereGeometry(0.3, 8, 6), sackMat, [-0.7 + k * 0.47, 0.92, (k % 2 ? 0.12 : -0.12)]); m.scale.set(1, 0.75, 0.9); }
    }
    return g;
  };
  const mkTrain = (parent, n = 4) => { const cars = []; for (let k = 0; k < n; k++) cars.push(mkCar(k === 0 ? 'motor' : k === n - 1 ? 'motorR' : 'hop', parent)); return { cars, n }; };
  // place along the cutaway profile: head x, direction d (+1 = towards +x), track z
  const placeCut = (tr, xh, d, z) => tr.cars.forEach((c, k) => { const x = xh - d * k * CARL; c.position.set(x, yr(x) + 0.08, z); c.rotation.set(0, d > 0 ? 0 : Math.PI, d > 0 ? Math.atan(dyr(x)) : -Math.atan(dyr(x))); c.visible = true; });
  const placeLine = (tr, xh, d, y, z) => tr.cars.forEach((c, k) => { c.position.set(xh - d * k * CARL, y, z); c.rotation.set(0, d > 0 ? 0 : Math.PI, 0); c.visible = true; });
  const hideTrain = tr => tr.cars.forEach(c => { c.visible = false; });
  const cutA = mkTrain(cut, 4), cutB = mkTrain(cut, 4), cutC = mkTrain(cut, 3);
  const hookX = t => -46 + 12.5 * t;
  // profile ride for S13-S14: station -100 -> station 100
  // ease in-out over the whole run: slow out of the station, fast in the dip, slow into the next
  const rideU = t => { const a = T0(SN.fun) + 0.3, b = T1(SN.slope) - 0.15; const u = clamp((t - a) / (b - a)); return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); };
  const rideXH = t => -96 + 196 * rideU(t);
  // powered sections for S9: 12 m sections switch on ahead of the train
  const pwrX = t => lerp(-52, 22, prog(t, T0(SN.power) + 0.3, T1(SN.power) - T0(SN.power) - 0.2, ease.linear));
  const pwrTrain = t => pwrX(t) - 3;

  // letters swirling around the hook camera
  const hookLetters = mkLetters(cut, 110, 21);

  // ================= RUNNING TUNNEL SET =================
  const TO = V3(0, -600, 3000);
  const tun = new THREE.Group(); tun.position.copy(TO); scene.add(tun);
  const TR = 1.35, BED = -0.85;
  { const rt = ringTex(9, [204, 196, 178]); rt.repeat.set(6, 400);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, 400, 24, 1, true), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.85, side: THREE.BackSide })); tube.rotation.z = Math.PI / 2; tube.receiveShadow = true; tun.add(tube);
    meshBox(tun, new THREE.BoxGeometry(400, 0.5, 2.2), kit.mat(0x6e665c), [0, BED - 0.25, 0], false);
    for (const z of [-0.6, 0.6]) { for (const o of [-0.305, 0.305]) meshBox(tun, new THREE.BoxGeometry(400, 0.08, 0.06), kit.mat(0x9aa0a6, { metalness: 0.5, roughness: 0.4 }), [0, BED + 0.1, z + o], false); meshBox(tun, new THREE.BoxGeometry(400, 0.08, 0.08), kit.mat(0x7a6a4a), [0, BED + 0.1, z], false); }
    const L = []; for (let x = -199; x < 200; x += 0.7) for (const z of [-0.6, 0.6]) L.push({ p: [x, BED + 0.03, z], s: [0.18, 0.06, 0.9] }); instBoxes(tun, kit.mat(0x5a4434), L, false);
    const lp = []; for (let x = -196; x < 200; x += 6) { const s = (Math.round(x / 6) % 2) ? 1 : -1; lp.push({ p: [x, 0.75, s * 1.08], s: [0.5, 0.14, 0.14] }); } instBoxes(tun, lampMat, lp, false);
    for (const [y, z, r] of [[0.15, -1.29, 0.05], [0.32, -1.25, 0.04], [0.05, 1.3, 0.05], [0.25, 1.27, 0.035]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 400, 6), kit.mat(0x3a3530)); m.rotation.z = Math.PI / 2; m.position.set(0, y, z); tun.add(m); }
    // cable brackets every 1.5 m for texture
    const br = []; for (let x = -199; x < 200; x += 1.5) for (const z of [-1.24, 1.24]) br.push({ p: [x, 0.2, z], s: [0.05, 0.5, 0.06] }); instBoxes(tun, kit.mat(0x4a443e), br, false);
  }
  const tunTrain = mkTrain(tun, 5), visTrain = { cars: [] };
  // visitors' train: open cars with seated people
  for (let k = 0; k < 5; k++) {
    const g = new THREE.Group(); tun.add(g);
    meshBox(g, new THREE.BoxGeometry(2.3, 0.16, 0.7), trainDark, [0, 0.24, 0]);
    for (const x of [-0.75, 0.75]) for (const z of [-0.3, 0.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), trainDark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.14, z); g.add(w); }
    if (k === 0) { meshBox(g, new THREE.BoxGeometry(1.9, 0.6, 0.82), trainGreen, [-0.1, 0.62, 0]); const n = meshBox(g, new THREE.BoxGeometry(0.6, 0.45, 0.82), trainGreen, [0.95, 0.55, 0]); n.rotation.z = -0.35; for (const z of [-0.24, 0.24]) meshBox(g, new THREE.BoxGeometry(0.06, 0.12, 0.14), headLamp, [1.2, 0.45, z], false); }
    else {
      meshBox(g, new THREE.BoxGeometry(2.2, 0.3, 0.84), trainCream, [0, 0.47, 0]);
      for (const z of [-0.43, 0.43]) meshBox(g, new THREE.BoxGeometry(2.2, 0.22, 0.04), kit.mat(0x2f6b52), [0, 0.72, z]);
      for (const x of [-0.6, 0.5]) { const p = kit.person(g, [x, 0.38, 0], 0.62); p.children[0].material = kit.mat([0x5a7fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a][(k * 2 + (x > 0 ? 1 : 0)) % 5]); p.children[0].scale.y = 0.75; p.children[1].position.y = 1.25; }
    }
    visTrain.cars.push(g);
  }
  const worker = kit.person(tun, [0, BED, -0.6]); worker.children[0].material = kit.mat(0x4f5f75);
  const wLamp = meshBox(worker, new THREE.BoxGeometry(0.12, 0.1, 0.12), headLamp, [0.18, 1.55, 0], false);
  void wLamp;
  const arrow = new THREE.Group(); tun.add(arrow);
  { const ac = kit.mat(0xffd34a, { emissive: 0xffc030, emissiveIntensity: 0.6 }); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 8), ac); m.rotation.x = Math.PI / 2; arrow.add(m);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 10), ac); c.rotation.x = s * Math.PI / 2; c.position.z = s * 1.2; arrow.add(c); } }
  const tunLight = new THREE.PointLight(0xffd9a0, 3, 14, 1.2); tun.add(tunLight);

  // ================= STATION SET =================
  const SO2 = V3(0, -600, -3000);
  const sta = new THREE.Group(); sta.position.copy(SO2); scene.add(sta);
  const VR = 3.8, VY = 1.4, PH = 0.9, PE = 1.05, SL = 30;
  { const tt = tileTex(); tt.repeat.set(12, 14);
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(VR, VR, 2 * SL, 32, 1, true), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.6, side: THREE.BackSide })); vault.rotation.z = Math.PI / 2; vault.position.y = VY; vault.receiveShadow = true; sta.add(vault);
    const pt = canvasTex(128, 128, (g, w, h) => { const r = rnd(3); g.fillStyle = '#b8ad98'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 175 + r() * 16; g.fillStyle = `rgb(${v},${v - 8},${v - 22})`; g.fillRect(x + 1, y + 1, 30, 30); } }); pt.repeat.set(30, 1.5);
    const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9 });
    for (const s of [-1, 1]) { meshBox(sta, new THREE.BoxGeometry(2 * SL, 3.4, VR - PE + 0.2), pm, [0, PH - 1.7, s * (PE + (VR - PE + 0.2) / 2)], false); meshBox(sta, new THREE.BoxGeometry(2 * SL, 0.06, 0.25), kit.mat(0xe9c46a), [0, PH + 0.03, s * (PE + 0.15)], false); }
    meshBox(sta, new THREE.BoxGeometry(2 * SL + 100, 0.5, 2.1), kit.mat(0x6e665c), [0, -0.25, 0], false);
    for (const z of [-0.6, 0.6]) { for (const o of [-0.305, 0.305]) meshBox(sta, new THREE.BoxGeometry(2 * SL + 100, 0.08, 0.06), kit.mat(0x9aa0a6, { metalness: 0.5, roughness: 0.4 }), [0, 0.04, z + o], false); meshBox(sta, new THREE.BoxGeometry(2 * SL + 100, 0.08, 0.08), kit.mat(0x7a6a4a), [0, 0.04, z], false); }
    const L = []; for (let x = -79; x < 80; x += 0.7) for (const z of [-0.6, 0.6]) L.push({ p: [x, -0.02, z], s: [0.18, 0.06, 0.9] }); instBoxes(sta, kit.mat(0x5a4434), L, false);
    // crown lamps
    const lp = []; for (let x = -27.5; x <= 27.5; x += 5) lp.push({ p: [x, VY + VR - 0.25, 0], s: [1.6, 0.12, 0.5] }); instBoxes(sta, lampMat, lp, false);
    // end walls with a portal, and the running tunnels behind them
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape(); sh.absarc(0, VY, VR + 0.05, 0, Math.PI * 2, false);
      const hole = new THREE.Path(); hole.moveTo(-1.45, -0.6); hole.lineTo(1.45, -0.6); hole.lineTo(1.45, 0.85); hole.absarc(0, 0.85, 1.45, 0, Math.PI, false); hole.lineTo(-1.45, -0.6); sh.holes.push(hole);
      const wall = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), new THREE.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.7, side: THREE.DoubleSide })); wall.rotation.y = -s * Math.PI / 2; wall.position.x = s * SL; sta.add(wall);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 20, Math.PI), kit.mat(0x3d7a63)); rim.rotation.y = Math.PI / 2; rim.position.set(s * (SL - 0.05), 0.85, 0); sta.add(rim);
      const rt = ringTex(15, [190, 182, 166]); rt.repeat.set(5, 50);
      const tb = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 50, 20, 1, true), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.85, side: THREE.BackSide })); tb.rotation.z = Math.PI / 2; tb.position.set(s * (SL + 25), 0.85, 0); sta.add(tb);
      meshBox(sta, new THREE.BoxGeometry(0.1, 3, 3), darkMat, [s * (SL + 49.9), 0.85, 0], false);
      for (let x = SL + 4; x < SL + 48; x += 5) meshBox(sta, new THREE.BoxGeometry(0.4, 0.12, 0.12), lampMat, [s * x, 1.7, ((x / 5) % 2 ? 1 : -1) * 1.0], false);
    }
    // platform props: sacks, trolleys, benches, posts
    const r = rng(61), sk = [];
    for (let k = 0; k < 90; k++) { const s = k % 2 ? 1 : -1, x = -26 + r() * 52; if (s < 0 && x > 1 && x < 8) continue; if (s > 0 && x > -28 && x < -20) continue; if (s > 0 && x > 9 && x < 16) continue; sk.push({ p: [x, PH + 0.25 + (r() > 0.7 ? 0.35 : 0), s * (2.8 + r() * 0.8)], s: [0.42, 0.3, 0.36], ry: r() * 3 }); }
    instBoxes(sta, sackMat, sk, true, new THREE.SphereGeometry(1, 8, 6));
  }
  // station lights
  const sLights = [-15, 0, 15].map(x => { const l = new THREE.PointLight(0xffe2b0, 4, 22, 1.2); l.position.set(x, 4.0, 0); sta.add(l); return l; });
  // wicker trolleys
  const wicker = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#b48a52'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,60,30,0.6)'; g.lineWidth = 2; for (let y = 0; y < h; y += 6) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + ((x / 8) % 2) * 3); g.stroke(); } }), roughness: 0.9 });
  const mkTrolley = (x, z) => { const g = new THREE.Group(); g.position.set(x, PH, z); sta.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.78), wicker); b.position.y = 0.6; b.castShadow = true; b.receiveShadow = true; g.add(b);
    meshBox(g, new THREE.BoxGeometry(1.32, 0.05, 0.8), kit.mat(0x6a4a2a), [0, 0.92, 0]);
    for (const dx of [-0.5, 0.5]) for (const dz of [-0.3, 0.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10), trainDark); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.09, dz); g.add(w); kit.rod(g, [dx, 0.1, dz], [dx, 0.3, dz], 0.02, 0x333333); }
    return g; };
  const gagTr = mkTrolley(4.0, -2.45);
  [[-12, 2.6], [20, -2.7], [-18, -2.7], [24, 2.7]].forEach(([x, z]) => { const g = mkTrolley(x, z); for (let k = 0; k < 4; k++) { const m = meshBox(g, new THREE.SphereGeometry(0.3, 8, 6), sackMat, [-0.4 + k * 0.27, 1.0, (k % 2 - 0.5) * 0.25]); m.scale.set(1, 0.7, 0.9); } });
  // letter heap in the gag trolley
  const HEAP_Y = PH + 0.92;
  const heap = (() => { const r = rng(91), L = []; for (let k = 0; k < 260; k++) { const a = r() * 6.283, rr = Math.sqrt(r()), x = Math.cos(a) * rr * 0.6, z = Math.sin(a) * rr * 0.36; L.push({ p: [x, 0.92 + 0.32 * (1 - rr * rr) + r() * 0.06, z], s: [1, 1, 1], rx: (r() - 0.5) * 0.8, ry: r() * 3, rz: (r() - 0.5) * 0.8 }); }
    return instBoxes(gagTr, letterMat, L, false, new THREE.BoxGeometry(0.24, 0.006, 0.15)); })();
  void heap;
  const gagBurst = mkLetters(sta, 90, 33);
  // letter chute (finale)
  const CH = { a: V3(-2, 4.6, -3.2), b: V3(-2, 1.75, -0.75) };
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, CH.a.distanceTo(CH.b) + 0.4), kit.mat(0x8a7f70, { metalness: 0.3, roughness: 0.6 })); m.position.copy(CH.a.clone().add(CH.b).multiplyScalar(0.5)); m.lookAt(CH.b.clone().add(sta.position).sub(sta.position)); m.rotation.set(Math.atan2(CH.a.y - CH.b.y, CH.b.z - CH.a.z), 0, 0); sta.add(m);
    for (const s of [-1, 1]) { const w = m.clone(); w.scale.set(0.05, 2.5, 1); w.position.x += s * 0.45; w.position.y += 0.12; sta.add(w); } }
  const chuteL = mkLetters(sta, 110, 44);
  // growing pile of bags on the north platform (finale)
  const pile = (() => { const r = rng(71), L = []; for (let k = 0; k < 70; k++) { const lvl = Math.floor(k / 20); L.push({ p: [14 + r() * 5.6, PH + 0.25 + lvl * 0.38, 2.3 + r() * 1.2], s: [0.42, 0.3, 0.36], ry: r() * 3 }); }
    const m = instBoxes(sta, sackMat, L, true, new THREE.SphereGeometry(1, 8, 6)); m.userData.L = L; return m; })();
  // clock on the east wall
  const clock = new THREE.Group(); clock.position.set(SL - 0.08, 3.45, 0); clock.rotation.y = -Math.PI / 2; sta.add(clock);
  { const f = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), kit.mat(0xfbf6ea, { emissive: 0xfff2d0, emissiveIntensity: 0.35 })); clock.add(f);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.05, 6, 32), kit.mat(0x2a2a2a)); clock.add(rim);
    for (let k = 0; k < 12; k++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.02), kit.mat(0x2a2a2a)); tk.position.set(Math.sin(k / 12 * 6.283) * 0.52, Math.cos(k / 12 * 6.283) * 0.52, 0.01); tk.rotation.z = -k / 12 * 6.283; clock.add(tk); } }
  const hand = (len, w) => { const p = new THREE.Group(); p.position.z = 0.03; clock.add(p); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02), kit.mat(0x1a1a1a)); m.position.y = len / 2 - 0.05; p.add(m); return p; };
  const hourH = hand(0.32, 0.06), minH = hand(0.5, 0.04);
  // switch cabin on the north platform
  const BX0 = -27, BX1 = -22, BZ0 = 1.9, BZ1 = 3.75, BTOP = PH + 2.5;
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x3d6b55, roughness: 0.8, side: THREE.DoubleSide });
  { const wl = (w, h, d, x, y, z) => { const m = meshBox(sta, new THREE.BoxGeometry(w, h, d), cabinMat, [x, y, z], false); return m; };
    wl(BX1 - BX0, 1.0, 0.1, (BX0 + BX1) / 2, PH + 0.5, BZ0);       // below the window
    wl(BX1 - BX0, 0.5, 0.1, (BX0 + BX1) / 2, BTOP - 0.25, BZ0);     // above the window
    for (const x of [BX0, (BX0 + BX1) / 2, BX1]) wl(0.12, 1.0, 0.1, x, PH + 1.5, BZ0);
    wl(0.1, 2.5, BZ1 - BZ0, BX0, PH + 1.25, (BZ0 + BZ1) / 2);
    wl(0.1, 2.5, BZ1 - BZ0, BX1, PH + 1.25, (BZ0 + BZ1) / 2);
    meshBox(sta, new THREE.BoxGeometry(BX1 - BX0 + 0.3, 0.12, BZ1 - BZ0 + 0.3), kit.mat(0x2f3a34), [(BX0 + BX1) / 2, BTOP + 0.06, (BZ0 + BZ1) / 2], false);
    meshBox(sta, new THREE.BoxGeometry(BX1 - BX0, 0.12, 0.5), kit.mat(0x2a2520), [(BX0 + BX1) / 2, PH + 0.3, 2.35], false);
    // diagram panel on the west end wall (inside)
    meshBox(sta, new THREE.BoxGeometry(0.05, 0.8, 1.4), kit.mat(0x22302a), [BX0 + 0.08, PH + 1.85, 2.8], false);
    meshBox(sta, new THREE.BoxGeometry(0.03, 0.05, 1.2), kit.mat(0xe8dcbc), [BX0 + 0.12, PH + 1.85, 2.8], false);
  }
  const levers = []; const lcol = [0xd9d2c0, 0x2f6fa8, 0xe9c46a, 0x2f2f2f, 0x6fae6a];
  for (let k = 0; k < 9; k++) { const p = new THREE.Group(); p.position.set(BX0 + 0.6 + k * 0.48, PH + 0.35, 2.35); sta.add(p); meshBox(p, new THREE.BoxGeometry(0.06, 1.05, 0.06), kit.mat(0x8a8f96, { metalness: 0.5 }), [0, 0.52, 0], false); meshBox(p, new THREE.BoxGeometry(0.1, 0.18, 0.1), kit.mat(lcol[k % 5]), [0, 1.08, 0], false); p.rotation.x = -0.25; levers.push(p); }
  const diaLamps = []; for (let k = 0; k < 8; k++) diaLamps.push(meshBox(sta, new THREE.BoxGeometry(0.04, 0.09, 0.09), kit.mat(0x334433, { unique: true, emissive: 0x000000 }), [BX0 + 0.14, PH + 1.85, 2.25 + k * 0.16], false));
  const operator = kit.person(sta, [-25.6, PH, 3.3]); operator.children[0].material = kit.mat(0x34475e);
  const opArm = kit.rod(operator, [0, 1.15, 0], [0, 1.1, -0.6], 0.06, 0x34475e);
  const cabLight = new THREE.PointLight(0xffe2b0, 2.5, 6, 1.2); cabLight.position.set(-24.5, PH + 2.2, 3.0); sta.add(cabLight);
  const staA = mkTrain(sta, 4), staB = mkTrain(sta, 4), staC = mkTrain(sta, 4);
  const workers = [];
  { const r = rng(13); for (let k = 0; k < 8; k++) { const s = k % 2 ? 1 : -1; const p = kit.person(sta, [0, PH, 0]); p.children[0].material = kit.mat([0x34475e, 0x4f5f75, 0x5a4a3a][k % 3]); workers.push({ p, z: s * (2.4 + r() * 0.9), x0: -24 + r() * 48, v: 0.8 + r() * 0.5, d: r() > 0.5 ? 1 : -1, ph: r() * 6, s }); } }

  // ---------------- Gus ----------------
  const GS = 0.3;
  const gus = kit.pigeon(scene, GS); gus.visible = false; gus.rotation.order = 'YXZ';
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const GF = V3(11.6, PH, 1.55);            // final spot on the north platform edge (station local)

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('MILLIONS OF LETTERS', WRM), Math.max(0.12, wn.millions - 0.3), T0(1), 0, YA, 0.1);
  Hh(lbl('NO STREETS ALLOWED', YEL), wn.street0 - 0.15, T0(1), 0, YB, 0.1);
  Hh(lbl('GRIDLOCK', ORG), wn.jammed - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('MORE VANS?', WRM), wn.more2 - 0.1, T0(3), 0, YA, 0.12);
  Hh(lbl('TOTAL GRIDLOCK!', ORG), wn.gridlock - 0.1, T0(4), 0, YA, 0.11);
  Hh(lbl('NO DRIVERS?', YEL), wn.drivers3 - 0.1, T0(4), 0, YB, 0.11);
  Hh(lbl('ABOUT 21 M DOWN', YEL), wn.seventy - 0.1, T0(5), 0, YA, 0.1);
  Hh(lbl('5 BUSES DEEP', WRM), wn.buses - 0.2, T0(5), 0, YB, 0.11);
  Hh(lbl('6.5 MILES', YEL), wn.six - 0.1, T0(6), 0, YA, 0.13);
  Hh(lbl('ABOUT 10.5 KM', WRM), wn.miles - 0.1, T0(6), 0, YB, 0.1);
  Hh(lbl('TINY TUNNEL', ORG), wn.tiny - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('ABOUT 2.7 M WIDE', YEL), wn.nine - 0.1, T0(7), 0, YB, 0.1);
  Hh(lbl('2 FT GAUGE', YEL), wn.two7 - 0.1, T0(8), 0, YA, 0.12);
  Hh(lbl('MAIL BAGS ONLY', WRM), wn.bags - 0.1, T0(8), 0, YB, 0.11);
  Hh(lbl('NO DRIVER', ORG), wn.driver8 - 0.15, T0(9), 0, YA, 0.13);
  Hh(lbl('ELECTRIC RAIL', BLU), wn.electric - 0.1, T0(10), 0, YA, 0.11);
  Hh(lbl('POWER ON = GO', YEL), wn.switched - 0.1, T0(10), 0, YB, 0.11);
  Hh(lbl('SWITCH CABIN', GRN), wn.cabin - 0.1, T0(11), 0, YA, 0.12);
  Hh(kit.bubble(scene, 'Fan mail!', [0, 0, 0], 1), wn.fan - 0.05, T0(13), -0.25, 0.62, 0.12);
  Hh(lbl('STATIONS UP HIGH', WRM), wn.higher - 0.1, T0(14), 0, YA, 0.1);
  Hh(lbl('DOWNHILL = SPEED UP', YEL), wn.downhill - 0.1, T0(15), 0, YA, 0.09);
  Hh(lbl('UPHILL = SLOW DOWN', BLU), wn.climbs - 0.1, T0(15), 0, YB, 0.09);
  Hh(lbl('4 MILLION A DAY', YEL), wn.four - 0.1, T0(16), 0, YA, 0.11);
  Hh(lbl('ABOUT 46 EVERY SECOND', WRM), wn.day15 + 0.1, T0(16), 0, YB, 0.09);
  Hh(lbl('OPENED 1927', GRN), wn.n1927 - 0.1, T0(17), 0, YA, 0.11);
  Hh(lbl('CLOSED 2003', WRM), wn.n2003 - 0.1, T0(17), 0, YB, 0.11);
  Hh(lbl('NOW: VISITORS', YEL), wn.visitors - 0.1, T0(18), 0, YA, 0.12);
  Hh(lbl('THE MAIL RAILWAY'), T0(SN.reveal) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('London, UK', WRM), T0(SN.reveal) + 0.8, T0(SN.follow), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(SN.follow) + 0.6, END + 1, 0.5, -0.36, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const outFog = new THREE.Color(), dark = new THREE.Color(0x1d1813), staFog = new THREE.Color(0x3a2c20);
  const letterAt = (L, i, x, y, z, rx, ry, rz, s = 1) => { _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.setScalar(s); _o.updateMatrix(); L.m.setMatrixAt(i, _o.matrix); };
  // station train cycle: trains run through the station on both tracks, stopping briefly
  const cycleX = (t, per, ph, d) => { const u = (((t / per + ph) % 1) + 1) % 1; const x = u < 0.4 ? lerp(-75, -2, ease.out(u / 0.4)) : u < 0.55 ? -2 + (u - 0.4) * 6 : lerp(-1.1, 75, ease.in((u - 0.55) / 0.45)); return d > 0 ? x : -x; };

  on(t => {
    const M = mode(t), si = sIdx(t);
    const gold = prog(t, T0(SN.reveal) - 0.2, 1.2);
    setGolden(gold);
    street.visible = M === 'cut' || M === 'street' || M === 'map';
    cut.visible = M === 'cut'; south.visible = M === 'street' || M === 'map';
    tun.visible = M === 'tun'; sta.visible = M === 'sta';
    route.visible = M === 'map'; pins.forEach(p => { p.visible = M === 'map'; });
    if (M === 'tun') { scene.fog.color.copy(dark); scene.fog.near = 18; scene.fog.far = 95; }
    else if (M === 'sta') { scene.fog.color.copy(staFog).lerp(new THREE.Color(0x4a3020), gold); scene.fog.near = 30; scene.fog.far = 160; }
    else { outFog.set(0xf2f6f9).lerp(new THREE.Color('#ffe2b8'), gold); scene.fog.color.copy(outFog); scene.fog.near = 240; scene.fog.far = 900; }
    hemi.intensity = M === 'tun' ? 1.25 : M === 'sta' ? 1.35 - 0.2 * gold : 1.5 - 0.5 * gold;
    lampMat.emissive.set(gold > 0.5 ? 0xffc070 : 0xffe2a0);

    // dig clipping
    if (si === SN.dig) { const xd = digX(t); digPlaneA.constant = -xd; digPlaneB.constant = xd; band.visible = true; shield.visible = true; backdrop.visible = true; shield.position.set(xd + 0.5, Y_MAIN + 0.85, ZC); }
    else { digPlaneA.constant = 1e5; digPlaneB.constant = 1e5; band.visible = false; shield.visible = false; backdrop.visible = false; }
    busStack.forEach((b, k) => { const a = T0(SN.dig) + 0.5 + (4 - k) * 0.4; const kk = si === SN.dig ? ease.back(clamp((t - a) / 0.35)) : 0; b.visible = kk > 0.01; b.scale.setScalar(Math.max(0.01, kk)); });

    // ---- street ----
    if (street.visible) {
      focusSun(M === 'map' ? 0 : -20, 0, 0);
      vehicles.forEach(o => {
        const x = vehX(o, t); o.g.position.set(x, 0, o.z); o.g.rotation.y = o.d > 0 ? 0 : Math.PI;
        const idle = 0.015 * Math.sin(t * 17 + o.ph); o.g.position.y = Math.abs(idle);
        if (o.kind === 'cart') { o.g.userData.legs.forEach((l, i) => { l.rotation.z = 0.25 * Math.sin(t * 5 + o.ph + i * 1.6); }); o.g.userData.horse.rotation.z = 0.03 * Math.sin(t * 2.5 + o.ph); }
      });
      tipCart.userData.legs.forEach((l, i) => { l.rotation.z = 0.25 * Math.sin(t * 5 + i * 1.6); });
      const tip = t < T0(SN.stuck) || t >= T0(SN.dig) ? 0 : prog(t, wn.gridlock + 0.2, 0.6, ease.in);
      tipCart.rotation.x = 1.25 * tip + (tip > 0.99 ? 0.06 * Math.sin((t - wn.gridlock - 0.8) * 12) * Math.exp(-(t - wn.gridlock - 0.8) * 3) : 0);
      tipCart.position.y = 0.4 * tip;
      extra.forEach(o => { const p = exPos(o, t); const vis = p.vis && t < T0(SN.dig) && M === 'street'; o.g.visible = vis; if (!vis) return; o.g.position.set(p.x, 0, p.z); o.g.rotation.y = p.ry; });
      peds.forEach(o => { const s = (((o.x0 + o.d * o.v * t) % 400) + 400) % 400 - 200; o.p.position.set(s, 0.16 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; });
      // letters spilling from the tipped cart
      const tb = wn.gridlock + 0.55;
      if (M === 'street' && t > tb && t < T0(SN.dig)) cartBurst.P.forEach((p, i) => { const a = t - tb - p.k * 0.5; if (a < 0) { cartBurst.m.setMatrixAt(i, ZERO); return; } const fl = Math.min(a, 1.6); const y = Math.max(0.03, 1.3 + p.up * fl - 4.9 * fl * fl * 0.6); letterAt(cartBurst, i, -14 + Math.cos(p.a) * p.v * fl * 0.8, y, LANE.eb.z + 0.9 + Math.abs(Math.sin(p.a)) * p.v * fl * 0.7, t * p.w, p.a, t * p.w * 0.7); });
      else cartBurst.hide();
      cartBurst.m.instanceMatrix.needsUpdate = true;
      // route growth (map)
      if (M === 'map') { const k = prog(t, T0(SN.links) + 0.2, T1(SN.links) - T0(SN.links) - 0.5, ease.inOut); route.scale.x = Math.max(0.01, 600 * k); route.material.opacity = 0.9 + 0.1 * Math.sin(t * 6);
        pins.forEach((p, i) => { const hx = -300 + 600 * k, kk = ease.back(clamp((hx - p.position.x + 4) / 30)); p.scale.setScalar(Math.max(0.01, kk)); p.children[1].scale.setScalar(1 + 0.15 * Math.sin(t * 5 + i)); }); }
    }
    // ---- cutaway trains, conductor rail, hook letters ----
    if (cut.visible) {
      if (si === SN.hook || si === SN.reveal) {
        const tt = si === SN.hook ? t : t - T0(SN.reveal);
        placeCut(cutA, si === SN.hook ? hookX(t) : -8 + 7 * tt, 1, ZC - 0.6);
        placeCut(cutB, si === SN.hook ? 40 - 9 * t : 60 - 9 * tt, -1, ZC + 0.6);
        hideTrain(cutC);
      } else if (si === SN.power) { placeCut(cutA, pwrTrain(t), 1, ZC - 0.6); hideTrain(cutB); hideTrain(cutC); }
      else if (si === SN.fun || si === SN.slope) { placeCut(cutA, rideXH(t), 1, ZC - 0.6); placeCut(cutB, 108, 1, ZC + 0.6); placeCut(cutC, -110 + 0 * t, 1, ZC + 0.6); }
      else { hideTrain(cutA); hideTrain(cutB); hideTrain(cutC); }
      // conductor rail sections
      const pw = si === SN.power;
      XS.forEach((x, i) => {
        let on2 = false;
        if (pw) { const head = pwrX(t), sec = Math.floor((x + 400) / 12), hs = Math.floor((head + 400) / 12); on2 = sec <= hs + 1 && sec >= hs - 1; }
        else if (si === SN.hook || si === SN.reveal) on2 = false;
        cond.setColorAt(i, on2 ? _cc.copy(CON) : COFF);
      });
      cond.instanceColor.needsUpdate = true;
      // swirling letters near the hook camera
      if (si === SN.hook) {
        const cx = camX0(t);
        const hk2 = ease.inOut(clamp(t / T0(1))), cp = { y: lerp(-9, -19.6, hk2), z: ZC + lerp(9, 4.2, hk2) };
        hookLetters.P.forEach((p, i) => { const ph = (p.k + t * (0.5 + p.s * 0.6)) % 1; const x = cx + 14 - ph * 22, y = cp.y - 3 + 6 * ((p.s * 7.3) % 1) + Math.sin(t * 2 + i) * 0.5, z = Math.max(ZC + 1.8, cp.z - 1.5 - p.v * 1.1); letterAt(hookLetters, i, x, y, z, t * p.w, p.a, t * p.w * 0.6, 2.2); });
        hookLetters.m.instanceMatrix.needsUpdate = true; hookLetters.m.visible = true;
      } else hookLetters.m.visible = false;
      focusSun(si === SN.fun || si === SN.slope ? rideXH(t) : si === SN.dig ? digX(t) : si === SN.power ? pwrX(t) : si === SN.hook ? hookX(t) : 0, -10, 0);
    }
    // ---- running tunnel ----
    if (tun.visible) {
      focusSun(TO.x, TO.y, TO.z);
      hideTrain(tunTrain); visTrain.cars.forEach(c => { c.visible = false; }); worker.visible = arrow.visible = false;
      if (si === SN.tiny) {
        worker.visible = true; const wx = 9 - 1.1 * (t - T0(SN.tiny)); worker.position.set(wx, BED + Math.abs(Math.sin(t * 6)) * 0.04, -0.6); worker.rotation.y = Math.PI;
        arrow.visible = t > wn.nine - 0.3; arrow.position.set(wx - 1.6, -0.05, 0); arrow.scale.setScalar(Math.max(0.01, ease.back(clamp((t - wn.nine + 0.3) / 0.4))));
        tunLight.position.set(wx - 2, 0.6, 0);
      } else if (si === SN.rails) { placeLine(tunTrain, 14 - 6.5 * (t - T0(SN.rails)), -1, BED + 0.06, 0.6); tunLight.position.set(camX1(t), 0.6, 0); }
      else if (si === SN.twist) { placeLine(tunTrain, trainX8(t), -1, BED + 0.06, 0.6); tunLight.position.set(trainX8(t) - 1.5, 0.6, 0); }
      else if (si === SN.visit) { visTrain.cars.forEach((c, k) => { c.visible = true; c.position.set(visX(t) + k * CARL, BED + 0.06 + 0.01 * Math.sin(t * 9 + k), 0.6); c.rotation.y = Math.PI; }); tunLight.position.set(visX(t) - 1.2, 0.7, 0); }
      tunLight.intensity = si === SN.visit ? 4.5 : 3;
    }
    // ---- station ----
    if (sta.visible) {
      focusSun(SO2.x, SO2.y, SO2.z);
      const fin = si === SN.finale || si === SN.clock;
      // trains
      if (si === SN.cabin) { const dep = prog(t, wn.powers + 0.25, T1(SN.cabin) - wn.powers + 0.6, ease.in); placeLine(staA, -24.5 - 26 * dep, -1, 0.06, 0.6); placeLine(staB, cycleX(t, 2.6, 0.1, 1), 1, 0.06, -0.6); hideTrain(staC); }
      else if (si === SN.gag1 || si === SN.gag2) { placeLine(staA, cycleX(t, 3.4, 0.35, 1), 1, 0.06, -0.6); placeLine(staB, cycleX(t, 4.1, 0.8, -1), -1, 0.06, 0.6); hideTrain(staC); }
      else if (fin) { const per = si === SN.clock ? 2.4 : 3.2; placeLine(staA, cycleX(t, per, 0.0, 1), 1, 0.06, -0.6); placeLine(staB, cycleX(t, per, 0.5, -1), -1, 0.06, 0.6); placeLine(staC, cycleX(t, per, 0.5, 1), 1, 0.06, -0.6); }
      else { const rk = si === SN.follow ? prog(t, T0(SN.follow) - 0.3, END - T0(SN.follow) + 0.3, ease.out) : 1; placeLine(staA, lerp(52, 24.5, rk), -1, 0.06, 0.6); staA.cars.forEach(c => { c.rotation.y = Math.PI; }); placeLine(staB, cycleX(t, 3.0, 0.2, -1), -1, 0.06, -0.6); placeLine(staC, cycleX(t, 3.0, 0.7, 1), 1, 0.06, -0.6); }
      // lever + diagram lamps in the cabin
      const pull = si === SN.cabin ? prog(t, wn.powers - 0.35, 0.45, ease.inOut) : 0;
      levers.forEach((l, k) => { l.rotation.x = k === 4 ? lerp(-0.25, 0.45, pull) : (k % 3 === 0 ? 0.45 : -0.25); });
      opArm.scale.y = 0.6; operator.rotation.y = Math.PI; operator.position.x = -25.6 + 0.08 * Math.sin(t * 1.3);
      diaLamps.forEach((d, k) => { const lit = si === SN.cabin ? (k <= Math.floor(((t - T0(SN.cabin)) * 2.2) % 9)) : k % 2 === 0; d.material.emissive.set(lit ? 0x66ff88 : 0x000000); d.material.emissiveIntensity = 1.2; });
      // clock
      const spin = si === SN.clock ? (t - T0(SN.clock)) * 8 : 0;
      minH.rotation.z = -(1.2 + t * 0.1 + spin); hourH.rotation.z = -(0.4 + t * 0.01 + spin / 12);
      // chute letters + bag pile
      chuteL.m.visible = fin;
      if (fin) { chuteL.P.forEach((p, i) => { const u = (p.k + t * 0.9) % 1; const P = u < 0.7 ? CH.a.clone().lerp(CH.b, u / 0.7) : CH.b.clone().add(V3(0, -(u - 0.7) / 0.3 * 1.0, 0.0)); letterAt(chuteL, i, P.x + (p.s - 0.5) * 0.7, P.y + 0.1, P.z, t * p.w * 0.3, p.a, t * p.w * 0.2, 1.2); }); chuteL.m.instanceMatrix.needsUpdate = true; }
      const pk = fin ? clamp((t - T0(SN.finale) - 0.3) / 5.5) : 1;
      pile.userData.L.forEach((o, i) => { const kk = clamp((pk * 70 - i) / 3); if (kk <= 0) { pile.setMatrixAt(i, ZERO); return; } _o.position.set(...o.p); _o.position.y += (1 - ease.out(kk)) * 1.4; _o.rotation.set(0, o.ry, 0); _o.scale.set(...o.s); _o.updateMatrix(); pile.setMatrixAt(i, _o.matrix); });
      pile.instanceMatrix.needsUpdate = true;
      workers.forEach(o => { const s = (((o.x0 + o.d * o.v * t) % 48) + 48) % 48 - 24; let x = s; if (o.s > 0 && x > -28.5 && x < -20.5) x = -20.5; o.p.position.set(x, PH + Math.abs(Math.sin(t * 6 + o.ph)) * 0.04, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; o.p.visible = !(si === SN.follow && Math.abs(x - GF.x) < 3 && o.s > 0) && !((si === SN.gag1 || si === SN.gag2) && x > -1 && x < 10); });
      sLights.forEach((l, i) => { l.intensity = 4 + 0.6 * gold + 0.3 * Math.sin(t * 0.7 + i); });
      // gag letters burst
      gagBurst.m.visible = si === SN.gag2;
      if (si === SN.gag2) { const tb = wn.dives + 0.35; gagBurst.P.forEach((p, i) => { const a = t - tb - p.k * 0.25; if (a < 0 || (i % 3 && a > 1.4)) { gagBurst.m.setMatrixAt(i, ZERO); return; } const fl = Math.min(a, 1.4); const y = Math.max(HEAP_Y + 0.25, HEAP_Y + 0.4 + p.up * 0.45 * fl - 2.2 * fl * fl); letterAt(gagBurst, i, 4.0 + Math.cos(p.a) * (0.3 + p.v * 0.3 * fl), y, -2.45 + Math.sin(p.a) * (0.2 + p.v * 0.2 * fl), t * p.w, p.a, t * p.w * 0.7, 0.65); }); gagBurst.m.instanceMatrix.needsUpdate = true; }
    }

    // ---- Gus ----
    let gOn = false;
    gus.scale.setScalar(GS);
    if (si === SN.gag1 || si === SN.gag2) {
      gOn = true; fold();
      const p = gusPose(t);
      gus.position.copy(p.pos).add(SO2); gus.rotation.copy(p.rot);
      head.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0);
      if (p.flap) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
      if (p.swim) wings.forEach(c => { const ph = t * 6 + (c.userData.side > 0 ? 0 : Math.PI); c.scale.set(1, 1, 1); c.rotation.set(c.userData.side * (0.3 + 0.5 * Math.sin(ph)), 0.9 * Math.cos(ph), 0); });
    } else if (si === SN.follow) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.55, ease.out);
      gus.position.set(GF.x, GF.y + 0.35 * Math.sin(landK * Math.PI), GF.z + 0.5 * (1 - landK)).add(SO2);
      gus.rotation.set(0, finalFace(t) + 1.13, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.5 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.006 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // Gus gag choreography (station local coords; trolley centre x=4.0, z=-2.45)
  function gusX(t) { return gusPose(t).pos.x; }
  function gusPose(t) {
    const g1 = T0(SN.gag1), dv = wn.dives, bk = wn.back;
    if (t < dv) {
      // waddles along the platform toward the trolley, stops, looks up
      const k = prog(t, g1, wn.trolley - g1 + 0.2, ease.inOut);
      const x = lerp(7.6, 5.05, k), bob = k > 0 && k < 1 ? Math.abs(Math.sin(t * 11)) * 0.02 : 0;
      const look = prog(t, wn.trolley - 0.2, 0.5);
      return { pos: V3(x, PH + bob, -2.35), rot: new THREE.Euler(0, Math.PI, 0, 'YXZ'), hz: 0.55 * look + 0.04 * Math.sin(t * 7), hy: 0.25 * (1 - look) * Math.sin(t * 3) };
    }
    const jk = clamp((t - dv) / 0.55);
    if (jk < 1) {
      // dive arc into the heap, beak first
      const x = lerp(5.05, 3.7, jk), y = PH + lerp(0, 0.98, jk) + 0.75 * Math.sin(jk * Math.PI);
      return { pos: V3(x, y, -2.42), rot: new THREE.Euler(0, Math.PI, -0.9 * jk, 'YXZ'), flap: jk < 0.5 };
    }
    // floating belly-up on the letters, backstroking across
    const sk = clamp((t - bk) / (wn.fan - bk + 0.3));
    const x = lerp(3.7, 4.3, ease.inOut(sk)) + (t > wn.fan ? 0.02 * Math.sin(t * 4) : 0);
    const sink = 0.05 * Math.sin(t * 5);
    const turned = prog(t, wn.fan - 0.25, 0.4);
    return { pos: V3(x, HEAP_Y + 0.55 + sink, -2.42), rot: new THREE.Euler(Math.PI - 0.15 - 0.45 * turned, 0, -0.55 + 0.08 * Math.sin(t * 3), 'YXZ'), swim: t > bk - 0.1, hz: 0.3, hy: 0.4 * turned };
  }

  // ---------------- camera ----------------
  const camX0 = t => hookX(t) - lerp(9, 3.5, ease.inOut(clamp(t / T1(0))));
  const camX1 = t => lerp(-4, 2.5, clamp((t - T0(SN.rails)) / (T1(SN.rails) - T0(SN.rails))));
  const trainX8 = t => 10 - 6.0 * (t - T0(SN.twist));
  const visX = t => 12 - 3.0 * (t - T0(SN.visit));
  const fA = t => lerp(0.5, 0.3, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [-Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const T = (x, y, z) => [x + TO.x, y + TO.y, z + TO.z], P = (x, y, z) => [x + SO2.x, y + SO2.y, z + SO2.z];

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  // handheld shake (stronger in the hook), plus a roll in the hook
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 3.2 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.18 * Math.sin(t * 4.3)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: already diving down the cut face, street jam above, the little train racing in the tunnel below
    .follow(T0(0), (t, u) => { const k = ease.inOut(u), x = camX0(t); return { pos: [x, lerp(-9, -19.6, k), ZC + lerp(9, 4.2, k)], look: [x + lerp(6, 4.5, k), lerp(-13, -20.7, k), ZC - 0.6] }; }, { fov: 70 })
    // S1 down the middle of the jammed road
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), x = lerp(-70, -54, k); return { pos: [x, 1.9 + 0.1 * Math.sin(t * 3), -3.8], look: [x + 12, 1.4, -4.6 + 1.2 * Math.sin(t * 0.9)] }; }, { fov: 70 })
    // S2-S3 the sorting office pours out vans, then up and over as everything locks
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-41, -7, k), lerp(4.5, 26, ease.inOut(u)), lerp(5.6, 6.2, k)], look: [lerp(-30, -16, k), lerp(2.5, 0.5, k), lerp(-12, -3.8, k)] }; }, { fov: 66 })
    // S4 the dig: drop down the face past the bus stack to the shield
    .follow(T0(4), (t, u) => { const xd = digX(t), k = ease.inOut(clamp(u * 1.35)); const sw = prog(t, wn.buses + 0.1, 1.1); return { pos: [lerp(-22, xd - 6, ease.in(clamp(u * 1.15))), lerp(-4, -18.6, k), ZC + lerp(28, 9, ease.in(clamp(u)))], look: [lerp(-6, xd + 1, sw), lerp(-6, -20.3, k), ZC - 0.5] }; }, { fov: 66 })
    // S5 map: fly along the glowing route over the city
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), hx = -300 + 600 * prog(t, T0(SN.links) + 0.2, T1(SN.links) - T0(SN.links) - 0.5, ease.inOut); const cx = lerp(-150, 150, ease.inOut(u)); void hx; return { pos: [cx - 30, lerp(100, 84, k), ZC + 40], look: [cx + 12, 0, ZC - 2] }; }, { fov: 62 })
    // S6 in the tunnel: backing away from a worker walking the track, width arrow
    .follow(T0(6), (t, u) => { const wx = 9 - 1.1 * (t - T0(SN.tiny)); return T3(wx - lerp(4.2, 3.4, u), lerp(0.25, 0.05, u), lerp(0.35, 0.15, u), wx, -0.1, -0.15); }, { fov: 74 })
    // S7 low beside the rails as a mail train rolls past on the other track
    .follow(T0(7), (t, u) => { const x = camX1(t); return T3(x, -0.35, -0.55, x + 5, -0.45, 0.25 - 0.3 * u); }, { fov: 72 })
    // S8 ahead of the train, looking back at its empty front end
    .follow(T0(8), (t, u) => { const xf = trainX8(t); return T3(xf - lerp(4.6, 2.3, ease.inOut(u)), lerp(0.25, 0.05, u), -0.5, xf + 0.6, -0.3, 0.6); }, { fov: 70 })
    // S9 cutaway: alongside the powered sections
    .follow(T0(9), (t, u) => { const x = pwrX(t); return { pos: [x - 4, yr(x - 4) + 2.4, ZC + 4.6], look: [x + 2, yr(x + 2) + 1.1, ZC - 0.6] }; }, { fov: 64 })
    // S10 inside the switch cabin
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return P3(lerp(-22.4, -24.3, k), PH + lerp(1.65, 1.7, k), lerp(3.1, 3.0, k), lerp(-25.6, -27.5, k), PH + lerp(1.2, 0.6, k), lerp(1.6, 0.4, k)); }, { fov: 74 })
    // S11-S12 Gus and the letter trolley
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), gx = gusX(t); return P3(lerp(7.4, 5.0, k), PH + lerp(0.7, 1.75, ease.inOut(u)), lerp(-3.35, -3.2, k), lerp(gx - 0.5, gx - 0.1, k), PH + lerp(0.35, 1.15, ease.inOut(u)), lerp(-2.0, -2.35, k)); }, { fov: 62 })
    // S13-S14 profile cutaway: follow the train down the dip and up into the next station
    .follow(T0(13), (t, u) => { const x = rideXH(t), y = yr(x); return { pos: [x - 6, y + 2.8, ZC + 11], look: [x + 3, y + 0.6, ZC - 1] }; }, { fov: 64 })
    // S15-S16 station at full tilt, ending on the spinning clock
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return P3(lerp(-10, 17, k), PH + lerp(1.9, 1.7, k), lerp(1.7, 1.5, k), lerp(-1, 29, k), lerp(1.6, 3.2, ease.inOut(u)), lerp(-1.5, 0, k)); }, { fov: 70 })
    // S17 the visitors' train glides toward the camera
    .follow(T0(17), (t, u) => { const vx = visX(t); return T3(vx - lerp(4.2, 3.2, u), 0.45, -0.55, vx + 2, -0.35, 0.5); }, { fov: 70 })
    // S18 golden echo of the hook: down the cut face to the train
    .follow(T0(18), (t, u) => { const k = ease.inOut(u), x = -16 + 7 * (t - T0(SN.reveal)); return { pos: [x, lerp(-8, -19.0, k), ZC + lerp(12, 5.0, k)], look: [x + lerp(6, 4, k), lerp(-12, -20.6, k), ZC - 0.6] }; }, { fov: 66 })
    // S19 Gus on the platform edge, train and tunnel mouth behind
    .follow(T0(19), (t, u) => { const d = lerp(2.25, 2.12, clamp((t - T0(SN.follow)) / (END - T0(SN.follow)))), cy = GF.y + 0.78; const [dx, dz] = camDirF(t); return { pos: P(GF.x + dx * d, cy, GF.z + dz * d), look: P(GF.x, GF.y + 0.64, GF.z) }; }, { fov: 40 });
  function T3(x, y, z, lx, ly, lz) { return { pos: T(x, y, z), look: T(lx, ly, lz) }; }
  function P3(x, y, z, lx, ly, lz) { return { pos: P(x, y, z), look: P(lx, ly, lz) }; }

  dir.punch([wn.millions, wn.gridlock, wn.seventy, wn.buses, wn.six, wn.nine, wn.driver8, wn.fan, wn.downhill, wn.four, wn.n1927, T0(SN.reveal) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.gridlock + 0.75, type: 'thud' }, { t: wn.powers + 0.1, type: 'thud' }, { t: wn.dives + 0.5, type: 'thud' });
  sfx.push({ t: wn.seventy, type: 'ding' }, { t: wn.driver8, type: 'ding' }, { t: wn.fan, type: 'ding' }, { t: wn.four, type: 'ding' }, { t: T0(SN.reveal) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const inTrain = (tr, p, pad = 0.35) => tr.cars.some(c => { if (!c.visible) return false; const q = p.clone(); c.worldToLocal(q); return Math.abs(q.x) < 1.25 + pad && q.y > -0.2 && q.y < 1.1 + pad && Math.abs(q.z) < 0.45 + pad; });
  const blocked = (p, t) => {
    const M = mode(t);
    if (M === 'tun') {
      const q = p.clone().sub(TO); const r = Math.hypot(q.y, q.z);
      if (r > TR - 0.2) return 'tube'; if (q.y < BED + 0.2) return 'bed';
      if (inTrain(tunTrain, p) || visTrain.cars.some(c => c.visible && Math.abs(c.position.x + TO.x - p.x) < 1.6 && Math.abs(q.z - 0.6) < 0.8)) return 'train';
      if (worker.visible && Math.abs(q.x - worker.position.x) < 0.6 && Math.abs(q.z - worker.position.z) < 0.6) return 'worker';
      return null;
    }
    if (M === 'sta') {
      const q = p.clone().sub(SO2); const r = Math.hypot(q.y - VY, q.z);
      if (r > VR - 0.25 || Math.abs(q.x) > SL - 0.3) return 'vault';
      if (Math.abs(q.z) > PE - 0.1 && q.y < PH + 0.25) return 'platform'; if (q.y < 0.3) return 'bed';
      if ([staA, staB, staC].some(tr => inTrain(tr, p))) return 'train';
      const inBooth = q.x > BX0 && q.x < BX1 && q.z > BZ0 && q.z < BZ1;
      if (inBooth) { if (q.x < BX0 + 0.3 || q.x > BX1 - 0.3 || q.z < BZ0 + 0.3 || q.y > BTOP - 0.2) return 'booth wall'; if (Math.abs(q.x - operator.position.x) < 0.5 && Math.abs(q.z - 3.2) < 0.5) return 'operator'; }
      else if (q.x > BX0 - 0.3 && q.x < BX1 + 0.3 && q.z > BZ0 - 0.3 && q.y < BTOP + 0.4) return 'booth';
      if (Math.abs(q.x - 4.0) < 0.95 && Math.abs(q.z + 2.45) < 0.7 && q.y < PH + 1.5) return 'trolley';
      if (gus.visible && p.distanceTo(gus.position) < 0.45) return 'gus';
      return null;
    }
    if (M === 'cut') {
      if (p.z < ZC + 1.5) return 'face';
      for (const tr of [cutA, cutB, cutC]) if (inTrain(tr, p)) return 'train';
      for (const b of busStack) if (b.visible && Math.abs(p.x - b.position.x) < 5 && Math.abs(p.z - b.position.z) < 1.8 && p.y > b.position.y - 0.3 && p.y < b.position.y + 4.6) return 'bus';
      return null;
    }
    // street / map
    if (p.y < 0.5) return 'ground';
    if (p.z < -11 && p.y < 32) return 'terrace';
    if (south.visible && p.z > ZC + 3 && p.z < ZC + 15 && p.y < 19) return 'south terrace';
    for (const o of vehicles) { const x = vehX(o, t); if (Math.abs(p.x - x) < o.len / 2 + 0.5 && Math.abs(p.z - o.z) < 1.8 && p.y < 4.8) return 'vehicle'; }
    for (const o of extra) if (o.g.visible && Math.abs(p.x - o.g.position.x) < 3 && Math.abs(p.z - o.g.position.z) < 3 && p.y < 3) return 'van';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`london-mail-rail: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(2)).join(',')}`); }
  }
  console.error(`london-mail-rail: camera check done, ${nBlk} blocked samples`);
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
      console.error(`london-mail-rail: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

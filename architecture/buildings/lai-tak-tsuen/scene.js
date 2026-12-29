// Lai Tak Tsuen, Tai Hang, Hong Kong — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (1 unit = 1 m): the hillside rises toward -z; the flat city (Causeway Bay) lies at z 95..330, the harbour beyond.
// Round towers: outer radius R, atrium radius r, corridor ring out to RB. Pair A centres (-17, 0) and (17, 0); pair B at z = -30.
// Each tower stands on a round podium whose top (P) sits just above the natural slope inside the atrium.
import { instBoxes, instGeo, canvasTex, withFollow, placeHud, local, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f4f7a, 0x8a3b4a, 0xd9a441, 0x3f6e5a, 0xe8e2d4, 0x6a4f8a, 0xc06a3a, 0x30343a];
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- terrain ----------------
  const rawH = (x, z) => {
    const s = 90 - z;
    if (s <= 0) return 0;
    let h = 0.38 * s;
    if (z < -120) h += 0.25 * (-120 - z);
    h = Math.min(h, 330);
    const amp = sstep(0, 30, s);
    h += amp * (5 * Math.sin(x / 23 + 0.5) * Math.cos(z / 31) + 3 * Math.sin(x / 11.7 + z / 17) + 1.5 * Math.sin(x / 5.3 - z / 7.1));
    return h;
  };
  const R = 13, r = 5, RB = 6.6, FH = 2.8, NF = 27, H = NF * FH, PODR = R + 3;
  const padY = (cx, cz) => { let m = -1e9; for (let a = 0; a < 24; a++) for (const rr of [0, 3, RB + 0.8]) m = Math.max(m, rawH(cx + rr * Math.cos(a / 24 * 6.283), cz + rr * Math.sin(a / 24 * 6.283))); return m + 0.4; };
  const CA1 = [-17, 0], CA2 = [17, 0], CB1 = [75, -30], CB2 = [109, -30];
  const PA = Math.max(padY(...CA1), padY(...CA2)), PB = Math.max(padY(...CB1), padY(...CB2));
  // terrain = natural slope; inside podiums it is pushed below the podium top so it never pokes through courtyards
  const podia = [[...CA1, PA], [...CA2, PA], [...CB1, PB], [...CB2, PB]];
  const groundH = (x, z) => {
    let h = rawH(x, z);
    for (const [cx, cz, p] of podia) { const d = Math.hypot(x - cx, z - cz); if (d < PODR - 0.5) h = Math.min(h, p - 1); }
    return h;
  };
  {
    const N = 300, SZ = 1500;
    const g = new THREE.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -260);
    const pos = g.attributes.position, col = [];
    const cG = new THREE.Color(0x6f9a52), cG2 = new THREE.Color(0x587f45), cC = new THREE.Color(0xb9b2a6), cR = new THREE.Color(0x9b8a6c);
    const r0 = rng(77);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = groundH(x, z); pos.setY(i, h);
      const c = z > 92 ? cC.clone() : cG.clone().lerp(cG2, r0()).lerp(cR, 0.15 * r0());
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    m.receiveShadow = true; scene.add(m);
  }
  // harbour + far shore
  kit.water(scene, [2400, 1300], [0, -0.4, 1000]);
  { const g = new THREE.PlaneGeometry(2400, 300); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, kit.mat(0xb9b2a6)); m.position.set(0, 0.1, 830); scene.add(m); }
  kit.box(scene, [2400, 0.6, 2], 0, [0, 0, 341], { material: kit.mat(0x9a948a) });

  // ---------------- textures ----------------
  const facade = (base, band, glass, seed) => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const q = rng(seed);
    for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(0,0,0,${0.02 + q() * 0.05})`; g.fillRect(q() * w, q() * h, 2, 2); }
    g.fillStyle = band; g.fillRect(0, 0, w, 14);
    g.fillStyle = '#f7f1e2'; g.fillRect(26, 30, 76, 68);
    g.fillStyle = glass; g.fillRect(32, 36, 64, 56);
    g.fillStyle = '#9fbccb'; g.fillRect(35, 39, 27, 24); g.fillRect(66, 39, 27, 24);
    g.fillStyle = '#d8cdb4'; g.fillRect(22, 98, 84, 8);
    g.fillStyle = '#c9c6bf'; g.fillRect(84, 104, 18, 14);
  });
  const winMask = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(32, 36, 64, 56); });
  const outerTex = facade('#eadcb8', '#c9ad7f', '#4a6270', 3);
  const outerMat = () => new THREE.MeshStandardMaterial({ map: outerTex, roughness: 0.85, emissive: 0xffc070, emissiveMap: winMask, emissiveIntensity: 0 });
  const corrTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#3d4348'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, w, 10);
    g.fillStyle = '#4f8f8a'; g.fillRect(40, 30, 46, 98);
    g.fillStyle = '#2b2f33'; for (let x = 42; x < 86; x += 6) g.fillRect(x, 32, 2, 94);
    g.fillStyle = '#ffe9b0'; g.fillRect(96, 16, 14, 6);
    g.fillStyle = '#d9cfba'; g.fillRect(0, 10, 8, 118); g.fillRect(120, 10, 8, 118);
  });
  const parTex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#f1ead8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fb3a3'; g.fillRect(0, 36, w, 8);
    g.fillStyle = '#d6ccb6'; g.fillRect(0, 0, w, 6); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h - 8, w, 8);
  });
  const dartTex = canvasTex(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    for (let k = 8; k >= 1; k--) { g.fillStyle = k % 2 ? '#d8cbb0' : '#8d8475'; g.beginPath(); g.arc(cx, cy, k * 16, 0, 6.283); g.fill(); }
    g.strokeStyle = 'rgba(40,36,30,0.5)'; g.lineWidth = 2;
    for (let a = 0; a < 20; a++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 128 * Math.cos(a * 6.283 / 20), cy + 128 * Math.sin(a * 6.283 / 20)); g.stroke(); }
  });
  const stoneTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#a49c8e'; g.fillRect(0, 0, w, h); const q = rng(12);
    for (let row = 0; row < 8; row++) for (let c = -1; c < 5; c++) { const v = q(); g.fillStyle = `rgb(${150 + v * 30 | 0},${144 + v * 28 | 0},${130 + v * 24 | 0})`; g.fillRect(c * 32 + (row % 2) * 16 + 1, row * 16 + 1, 30, 14); }
  });
  stoneTex.repeat.set(30, 12);
  const podMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.95 });
  const roofM = kit.mat(0xbdb5a5), darkM = kit.mat(0x34373b);

  // ---------------- a round tower ----------------
  const cylUV = (geo, ru, rv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return geo; };
  const ringGeo = (a, b, seg = 48) => { const g = new THREE.RingGeometry(a, b, seg, 1); g.rotateX(-Math.PI / 2); return g; };
  const towers = [];
  function makeTower([cx, cz], P, { courtyard = false } = {}) {
    const grp = new THREE.Group(); grp.position.set(cx, P, cz); scene.add(grp);
    const body = new THREE.Group(); grp.add(body);
    const om = outerMat();
    const outer = new THREE.Mesh(cylUV(new THREE.CylinderGeometry(R, R, H, 64, 1, true), 36, NF), om); outer.position.y = H / 2; outer.castShadow = outer.receiveShadow = true; body.add(outer);
    const back = new THREE.Mesh(cylUV(new THREE.CylinderGeometry(RB, RB, H, 40, 1, true), 16, NF), new THREE.MeshStandardMaterial({ map: corrTex, roughness: 0.9, side: THREE.BackSide })); back.position.y = H / 2; back.receiveShadow = true; body.add(back);
    const slabs = [], pars = [];
    for (let f = 0; f <= NF; f++) slabs.push({ p: [0, f * FH, 0] });
    for (let f = 1; f < NF; f++) pars.push({ p: [0, f * FH + 0.55, 0] });
    instGeo(body, ringGeo(r - 0.15, RB + 0.05), new THREE.MeshStandardMaterial({ color: 0xd9d1bf, roughness: 0.9, side: THREE.DoubleSide }), slabs, false);
    const parG = cylUV(new THREE.CylinderGeometry(r, r, 1.1, 40, 1, true), 14, 1);
    instGeo(body, parG, new THREE.MeshStandardMaterial({ map: parTex, roughness: 0.9, side: THREE.DoubleSide }), pars, false);
    // roof: ring + parapet + tanks
    const roof = new THREE.Group(); roof.position.y = H; body.add(roof);
    const roofRing = new THREE.Mesh(ringGeo(RB, R), roofM); roofRing.receiveShadow = true; roof.add(roofRing);
    const rp = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.15, R + 0.15, 1.2, 64, 1, true), kit.mat(0xc9ad7f, { side: THREE.DoubleSide })); rp.material.side = THREE.DoubleSide; rp.position.y = 0.6; roof.add(rp);
    const ip = new THREE.Mesh(new THREE.CylinderGeometry(RB, RB, 1.2, 40, 1, true), kit.mat(0xe9e1cf)); ip.material.side = THREE.DoubleSide; ip.position.y = 0.6; roof.add(ip);
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.6; kit.box(roof, [3, 2.6, 2.2], 0xd9d4cb, [Math.cos(a) * 10, 0, Math.sin(a) * 10]); }
    // courtyard floor (dartboard paving) + planter
    const court = new THREE.Mesh(new THREE.CircleGeometry(RB + 0.1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: dartTex, roughness: 0.9 })); court.position.y = 0.03; court.receiveShadow = true; grp.add(court);
    const planter = new THREE.Group(); grp.add(planter);
    { const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.55, 24), kit.mat(0xe0d6c2)); pm.position.y = 0.28; pm.castShadow = true; planter.add(pm);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 24), kit.mat(0x6a4c34)); soil.position.y = 0.56; planter.add(soil);
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), kit.mat(0xe0574a)); fl.position.y = 0.6; planter.add(fl);
      for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), kit.mat(k % 2 ? 0x6faa55 : 0x5b9446)); b.position.set(0.58 * Math.cos(k * 0.9), 0.66, 0.58 * Math.sin(k * 0.9)); planter.add(b); } }
    // podium (round plinth reaching down into the slope) + plaza ring
    const pod = new THREE.Mesh(cylUV(new THREE.CylinderGeometry(PODR, PODR, 60, 64, 1, true), 1, 1), podMat); pod.position.y = -30; pod.receiveShadow = pod.castShadow = true; grp.add(pod);
    const plaza = new THREE.Mesh(ringGeo(R - 0.2, PODR, 64), kit.mat(0xcfc6b4)); plaza.position.y = 0.02; plaza.receiveShadow = true; grp.add(plaza);
    const t = { grp, body, om, roof, planter, cx, cz, P, rise: 1, vis: true };
    towers.push(t); return t;
  }
  const A1 = makeTower(CA1, PA), A2 = makeTower(CA2, PA), B1 = makeTower(CB1, PB), B2 = makeTower(CB2, PB);
  // lift lobby cores between each pair
  const liftTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#e4d9bf'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b7480'; g.fillRect(18, 20, 28, 90); g.fillStyle = '#c9ad7f'; g.fillRect(0, 0, w, 10); });
  liftTex.repeat.set(2, NF);
  const makeCore = (x, z, P) => {
    const g = new THREE.Group(); g.position.set(x, P, z); scene.add(g);
    const m = new THREE.Mesh(new THREE.BoxGeometry(9.8, H + 5, 9), new THREE.MeshStandardMaterial({ map: liftTex, roughness: 0.85 })); m.position.y = (H + 5) / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    const car = kit.box(g, [2.2, 2.6, 0.4], 0, [0, 0, 4.7], { material: kit.mat(0xffe08a, { emissive: 0xffc040, emissiveIntensity: 1.2 }) });
    return { g, car };
  };
  const coreA = makeCore(0, 0, PA), coreB = makeCore(92, -30, PB);

  // solid core plug for A1 (S3-S6: the tower before we hollow it)
  const plug = new THREE.Group(); A1.grp.add(plug);
  const plugTopM = kit.mat(0x2a2c30, { unique: true, emissive: 0x000000 });
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(RB + 0.05, RB + 0.05, H, 40), [new THREE.MeshStandardMaterial({ color: 0x55504a, roughness: 0.9 }), plugTopM, plugTopM]); m.position.y = H / 2; m.castShadow = true; plug.add(m); }

  // ---------------- naive slab (S1-S2) ----------------
  const SLX = 120, SLD = 14, SLH = 18 * FH;
  const slabP = PA - 2;
  const slab = new THREE.Group(); slab.position.set(0, slabP, 0); scene.add(slab);
  const slabTex = facade('#cfc8bb', '#a49c8e', '#3b4a55', 5); slabTex.repeat.set(SLX / 3, 18);
  const slabTexE = facade('#cfc8bb', '#a49c8e', '#3b4a55', 6); slabTexE.repeat.set(SLD / 3, 18);
  { const sm = new THREE.MeshStandardMaterial({ map: slabTex, roughness: 0.9 }), se = new THREE.MeshStandardMaterial({ map: slabTexE, roughness: 0.9 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(SLX, SLH, SLD), [se, se, roofM, roofM, sm, sm]); m.position.y = SLH / 2; m.castShadow = m.receiveShadow = true; slab.add(m);
    // dark corridor slot visible on the end faces
    for (const s of [-1, 1]) for (let f = 0; f < 18; f++) kit.box(slab, [0.2, 1.6, 2.2], 0x15181b, [s * (SLX / 2 + 0.05), f * FH + 0.6, 0]); }
  const shelfM = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(SLX + 10, 0.6, SLD + 10), shelfM); shelf.position.set(0, slabP, 0); scene.add(shelf);
  const gapPosts = []; { for (let x = -55; x <= 55; x += 5) { const gh = slabP - rawH(x, 7); if (gh > 0.5) { const m = kit.box(scene, [0.5, gh, 0.5], 0, [x, rawH(x, 7), 7], { material: kit.mat(0xff6a3a, { emissive: 0x802000 }) }); gapPosts.push(m); } } }

  // ---------------- long block (Tsuen Wing Lau, S12+) ----------------
  const LBXC = 85, LBZ = 20, LBX = 90, LBD = 13, LBF = 15, LBH = LBF * FH;
  let LBP = -1e9; for (let x = 40; x <= 130; x += 4) for (const z of [14, 20, 26]) LBP = Math.max(LBP, rawH(x, z)); LBP += 0.4;
  const lblock = new THREE.Group(); lblock.position.set(LBXC, LBP, LBZ); scene.add(lblock);
  const lbTex = facade('#eadcb8', '#c9ad7f', '#4a6270', 8); lbTex.repeat.set(LBX / 2.4, LBF);
  const lbTexE = facade('#eadcb8', '#c9ad7f', '#4a6270', 9); lbTexE.repeat.set(LBD / 2.4, LBF);
  const lbMat = new THREE.MeshStandardMaterial({ map: lbTex, roughness: 0.85, emissive: 0xffc070, emissiveMap: winMask, emissiveIntensity: 0 });
  { const se = new THREE.MeshStandardMaterial({ map: lbTexE, roughness: 0.85 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(LBX, LBH, LBD), [se, se, roofM, roofM, lbMat, lbMat]); m.position.y = LBH / 2; m.castShadow = m.receiveShadow = true; lblock.add(m);
    const pd = new THREE.Mesh(new THREE.BoxGeometry(LBX + 4, 40, LBD + 4), podMat); pd.position.y = -20; lblock.add(pd); }
  lbMat.map.repeat.set(LBX / 2.4, LBF);

  // ---------------- city, neighbours, trees ----------------
  const cityTex = facade('#d6d2c8', '#a9a397', '#41525e', 21); cityTex.repeat.set(4, 10);
  const cityM = new THREE.MeshStandardMaterial({ map: cityTex, roughness: 0.9 });
  const cityTex2 = facade('#c9cfd4', '#8d969e', '#3d4d59', 22); cityTex2.repeat.set(4, 12);
  const cityM2 = new THREE.MeshStandardMaterial({ map: cityTex2, roughness: 0.9 });
  const occ = [];
  { const q = rng(9), A = [], B = [], Cc = [];
    for (let x = -600; x < 600; x += 26) for (let z = 98; z < 330; z += 26) {
      if (x > -130 && x < -50) continue;                // the hook street gets its own blocks
      if (q() > 0.85) continue;
      const h = 20 + Math.pow(q(), 1.6) * 45, w = 14 + q() * 8;
      (q() > 0.5 ? A : B).push({ p: [x + 13, h / 2, z + 13], s: [w, h, 14 + q() * 8] }); Cc.push({ p: [x + 13, h + 0.4, z + 13], s: [w * 0.4, 1.6, 4] });
    }
    instBoxes(scene, cityM, A); instBoxes(scene, cityM2, B); instBoxes(scene, kit.mat(0x8f9398), Cc);
    // Kowloon skyline across the water
    const K = []; for (let x = -900; x < 900; x += 30) for (let z = 720; z < 960; z += 40) { if (q() > 0.7) continue; const h = 30 + Math.pow(q(), 2) * 160; K.push({ p: [x + q() * 10, h / 2, z], s: [18 + q() * 10, h, 18] }); }
    instBoxes(scene, cityM2, K, false);
    // hillside neighbours (residential towers on the slope)
    const N1 = [];
    for (let k = 0; k < 60; k++) {
      const x = -420 + q() * 840, z = -110 + q() * 190;
      if (x > -125 && x < 150) continue;
      const h = 40 + q() * 60, w = 16 + q() * 10, b = rawH(x, z) - 15;
      N1.push({ p: [x, b + h / 2, z], s: [w, h + 15, w * 0.9] });
    }
    instBoxes(scene, cityM, N1);
  }
  // trees on the slope
  { const q = rng(31), L = [], T = [];
    for (let k = 0; k < 1400; k++) {
      const x = -500 + q() * 1000, z = -420 + q() * 505;
      let bad = false;
      for (const [cx, cz] of [CA1, CA2, CB1, CB2]) if (Math.hypot(x - cx, z - cz) < PODR + 2) bad = true;
      if (Math.abs(x - 0) < 10 && Math.abs(z) < 12) bad = true;
      if (Math.abs(x - 92) < 10 && Math.abs(z + 30) < 12) bad = true;
      if (x > 36 && x < 134 && z > 10 && z < 30) bad = true;
      if (x > -70 && x < 70 && z > -15 && z < 32 && q() < 0.85) bad = true;
      if (bad) continue;
      const s = 1.2 + q() * 1.6, y = rawH(x, z);
      if (y < 3) continue;
      L.push({ p: [x, y + 2.2 * s, z], s: [s * 1.8, s * 2.0, s * 1.8], r: q() * 6 });
      T.push({ p: [x, y + 0.8 * s, z], s: [0.5 * s, 1.8 * s, 0.5 * s] });
    }
    instGeo(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0x5f9a4a), L); instBoxes(scene, kit.mat(0x7a5f45), T, false); }

  // ---------------- hook street (x = -90, running toward the hill) ----------------
  const SX = -90;
  const signC = [0xf2c14e, 0x3fa7a0, 0xff8a3a, 0x6a4f8a, 0x4f8fd6, 0xe8e2d4, 0x2f8f5a];
  { const q = rng(5);
    for (const side of [-1, 1]) {
      let z = 96;
      while (z < 330) {
        const d = 14 + q() * 10, h = 28 + q() * 45, w = 26;
        const xc = SX + side * (9 + w / 2);
        const tex = facade(['#d9cdb4', '#c8d0d4', '#e2d6bc', '#cbbfa8'][Math.floor(q() * 4)], '#9a9488', '#40505c', 40 + Math.floor(q() * 50)); tex.repeat.set(d / 3, h / 3);
        const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d - 0.6), [m, m, roofM, roofM, m, m]); b.position.set(xc, h / 2, z + d / 2); b.castShadow = b.receiveShadow = true; scene.add(b); occ.push(b);
        // shop signs sticking out over the street (plain colour panels)
        for (let k = 0; k < 3; k++) { const sy = 5 + k * 3.5 + q() * 2; kit.box(scene, [3.2 + q() * 2, 1.6 + q() * 1.5, 0.3], signC[Math.floor(q() * signC.length)], [SX + side * (7.2 - 1.2), sy, z + 2 + q() * (d - 4)], { material: kit.mat(signC[Math.floor(q() * signC.length)], { emissive: 0x222222 }) }); }
        kit.box(scene, [1.2, 0.3, d - 1], 0x8a7f70, [SX + side * 8.4, 3.6, z + d / 2]);   // canopy
        z += d;
      }
    }
    kit.box(scene, [14, 0.05, 240], 0x55575c, [SX, 0.02, 215]);
    const LM = []; for (let z = 98; z < 330; z += 6) LM.push({ p: [SX, 0.06, z], s: [0.2, 0.02, 3] }); instBoxes(scene, kit.mat(0xf0eee6), LM, false);
  }
  const boats = []; for (let k = 0; k < 9; k++) { const g = new THREE.Group(); kit.box(g, [18, 2.2, 5], [0x3f6e5a, 0xe8e2d4, 0x2f4f7a][k % 3], [0, -0.4, 0]); kit.box(g, [9, 2.4, 4], 0xf2f2ee, [-1, 1.8, 0]); scene.add(g); boats.push({ g, x0: -600 + k * 140, z: 380 + (k % 4) * 70, v: (k % 2 ? 1 : -1) * (6 + k % 3 * 3) }); }
  const buses = [], cars = [], walkers = [];
  const busC = [[0xe8e2d4, 0x3f6e5a], [0xf2c14e, 0x2d3640], [0xe8e2d4, 0x4f6f9a]];
  for (let k = 0; k < 6; k++) {
    const g = new THREE.Group(); const [c1, c2] = busC[k % 3];
    kit.box(g, [2.5, 4.3, 11.5], c1, [0, 0.4, 0]); kit.box(g, [2.55, 0.9, 11.2], 0x2a333b, [0, 1.5, 0]); kit.box(g, [2.55, 0.9, 11.2], 0x2a333b, [0, 3.2, 0]); kit.box(g, [2.56, 0.4, 11.55], c2, [0, 2.6, 0]);
    for (const z of [-4, 4]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(s * 1.2, 0.5, z); g.add(w); }
    scene.add(g); const dirn = k % 2 ? 1 : -1; buses.push({ g, x: SX + (dirn > 0 ? 3.2 : -3.2), z0: 100 + k * 40, v: dirn * 7 });
  }
  for (let k = 0; k < 10; k++) { const dirn = k % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], [0xd94a3a, 0xe8e2d4, 0x3a3f47, 0x2f8f5a, 0xf2c14e][k % 5], Math.PI / 2); cars.push({ c, x: SX + (dirn > 0 ? 1.2 : -1.2), z0: 100 + k * 23, v: dirn * 11 }); }
  { const q = rng(18); for (let k = 0; k < 60; k++) { const side = k % 2 ? 1 : -1; walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), x: SX + side * (5.6 + q() * 1.6), z0: 96 + q() * 234, v: (q() > 0.5 ? 1 : -1) * (1 + q()), ph: q() * 9 }); } }

  // ---------------- construction props (S14) ----------------
  const site = new THREE.Group(); scene.add(site);
  const cranes = [kit.crane(site, [-17, 22], 70, 40), kit.crane(site, [55, -12], 80, 45)];
  cranes.forEach((c, i) => c.group.position.y = i ? rawH(55, -12) - 1 : rawH(-17, 22) - 1);
  const diggers = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); site.add(g);
    kit.box(g, [3.2, 1.2, 2.2], 0x3a3f47, [0, 0, 0]); kit.box(g, [2.6, 1.4, 2.2], 0xf2b632, [0, 1.2, 0]); kit.box(g, [1.2, 1.2, 1.4], 0x2d3640, [-0.6, 2.6, 0.2]);
    const arm = new THREE.Group(); arm.position.set(1.2, 2.2, 0); g.add(arm);
    kit.box(arm, [4, 0.4, 0.4], 0xf2b632, [2, 0, 0], { center: true }); kit.box(arm, [0.9, 0.9, 1.0], 0x55504a, [4, -0.4, 0], { center: true });
    const x = [-30, -8, 20, 60][k], z = [24, 20, 26, 0][k];
    diggers.push({ g, arm, x, z, ph: k * 1.3 });
  }
  const dirt = []; { const q = rng(66); for (let k = 0; k < 14; k++) { const x = -45 + q() * 110, z = 12 + q() * 22; dirt.push({ p: [x, rawH(x, z) + 0.6, z], s: [5 + q() * 4, 2 + q() * 2, 4 + q() * 3], r: q() * 3 }); } }
  instGeo(site, new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0x9b7a52), dirt);

  // ---------------- explainers ----------------
  // S4: square vs circle of equal area, drawn over A1's roof
  const glowY = kit.mat(0xffd34a, { emissive: 0xc09000, emissiveIntensity: 1 }), glowO = kit.mat(0xff7a3a, { emissive: 0xa03000, emissiveIntensity: 1 });
  const shapes = new THREE.Group(); A1.grp.add(shapes); shapes.position.y = H + 2.5;
  const circ = new THREE.Mesh(new THREE.TorusGeometry(R, 0.35, 8, 64), glowY); circ.rotation.x = Math.PI / 2; shapes.add(circ);
  const sq = new THREE.Group(); shapes.add(sq); const SA = R * Math.sqrt(Math.PI) / 2;
  for (const [a, b] of [[[-SA, -SA], [SA, -SA]], [[SA, -SA], [SA, SA]], [[SA, SA], [-SA, SA]], [[-SA, SA], [-SA, -SA]]]) kit.rod(sq, [a[0], 0, a[1]], [b[0], 0, b[1]], 0.35, 0, { material: glowO });
  // S5: stale haze over the plug; S6: light shafts + breeze streaks in the atrium
  const hazeM = new THREE.MeshBasicMaterial({ color: 0x5a5e66, transparent: true, opacity: 0, depthWrite: false });
  const haze = []; for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), hazeM); A1.grp.add(m); haze.push(m); }
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const shafts = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4 + k * 0.3, 2.2 + k * 0.4, H, 12, 1, true), shaftM); m.position.set(Math.cos(k * 1.6) * 1.2, H / 2, Math.sin(k * 1.6) * 1.2); A1.grp.add(m); shafts.push(m); }
  const breezeM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const breeze = []; for (let k = 0; k < 22; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.08), breezeM); A1.grp.add(m); breeze.push({ m, a: k * 2.39, rr: 1 + (k % 4) * 0.9, ph: k * 0.137 }); }
  // S7: wedge flats on A1's top floor
  const NW = 17;
  const wedgeMs = [], wedges = new THREE.Group(); A1.grp.add(wedges); wedges.position.y = H + 0.08;
  for (let k = 0; k < NW; k++) {
    const m = new THREE.MeshStandardMaterial({ color: k % 2 ? 0xf0e2c0 : 0xe2cfa6, roughness: 0.8, emissive: 0xffc040, emissiveIntensity: 0 });
    const g = new THREE.RingGeometry(RB + 0.25, R - 0.3, 6, 1, k / NW * 6.283 + 0.03, 6.283 / NW - 0.06); g.rotateX(-Math.PI / 2);
    const w = new THREE.Mesh(g, m); wedges.add(w); wedgeMs.push(m);
    const a = (k + 0.5) / NW * 6.283;
    kit.box(wedges, [0.5, 0.6, 0.5], 0x4f8f8a, [Math.cos(a) * (RB + 0.6), 0, -Math.sin(a) * (RB + 0.6)]);       // door
    kit.box(wedges, [0.5, 0.4, 0.5], 0x7fb3d0, [Math.cos(a) * (R - 0.7), 0, -Math.sin(a) * (R - 0.7)]);        // window
  }
  // S9: neighbours walking the ring corridors of A1
  const corr = []; { const q = rng(4); for (let k = 0; k < 16; k++) { const p = local(kit, A1.grp, [0, 0, 0], CLOTH[k % 8], 1); corr.push({ p, f: 4 + Math.floor(q() * 14), a0: q() * 6.283, v: (q() > 0.5 ? 1 : -1) * (0.12 + q() * 0.1), wave: k < 3 }); } }
  const waveArms = corr.filter(c => c.wave).map(c => { const a = kit.box(c.p, [0.1, 0.7, 0.1], 0, [0.28, 1.25, 0], { material: kit.mat(0x161616), center: true }); return a; });
  // plaza people round the podiums (life in ending + wides)
  const plazaPeople = []; { const q = rng(8); for (let k = 0; k < 14; k++) { const t = [A1, A2][k % 2]; const p = local(kit, t.grp, [0, 0, 0], CLOTH[(k + 3) % 8], 1); plazaPeople.push({ p, a0: q() * 6.283, v: (q() > 0.5 ? 1 : -1) * 0.05, rr: R + 1.2 + q() * 1.4 }); } }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  // final perch: low parapet wall on A1's podium edge, downhill side
  const GSF = 0.59, GUSF = V3(-17 + 3.0, PA + 0.95, PODR - 0.6);
  kit.box(A1.grp, [9, 0.95, 0.5], 0xd9d1bf, [3.0, 0, PODR - 0.6]);
  kit.box(A1.grp, [9.2, 0.08, 0.6], 0xbdb5a5, [3.0, 0.95, PODR - 0.6]);

  // ---------------- overlays ----------------
  const hud = [];
  const Hd = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const YA = 1.08;
  const YEL = '#ffd34a', ORG = '#ff9a5c', BLU = '#8fd0ff', PUR = '#d9c2ff';
  const wn = {
    hill: wAt(/^hillside/i, 0), slab: wAt(/^slab/i, 1), corridor: wAt(/^corridor/i, 1),
    shelf: wAt(/^shelf/i, 2), none: wAt(/^none/i, 2), round3: wAt(/^round/i, 3), tower3: wAt(/^tower/i, 3),
    circle: wAt(/^circle/i, 4), shortest: wAt(/^shortest/i, 4),
    dark: wAt(/^dark/i, 5), stuffy: wAt(/^stuffy/i, 5),
    hollow: wAt(/^hollow/i, 6), day: wAt(/^daylight/i, 6),
    wedge: wAt(/^wedge/i, 7), wide7: wAt(/^wide/i, 7),
    harbour: wAt(/^harbo/i, 8), wide8: wAt(/^wide/i, 8),
    corr9: wAt(/^corridor/i, 9), wave: wAt(/^wave/i, 9),
    join: wAt(/^join/i, 10), lift: wAt(/^lift/i, 10),
    four: wAt(/^four/i, 11), n27: wAt(/^(27|twenty)/i, 11),
    long: wAt(/^long/i, 12), n2675: wAt(/^(two|2,?675)/i, 12), flats: wAt(/^flats/i, 12),
    dives: wAt(/^dives/i, 13), bull: wAt(/^bull/i, 13), dart: wAt(/^dartboard/i, 13),
    fights: wAt(/^fights/i, 14), years: wAt(/^years/i, 14),
    up15: wAt(/^up/i, 15), circle15: wAt(/^circle/i, 15),
    n1975: wAt(/^(1975|nineteen)/i, 16),
  };
  const tRise = (wn.round3 ?? T0(3) + 1.2) - 0.6;
  const tPlugOut = (wn.hollow ?? T0(6) + 0.8) - 0.2;
  const tWedge = (wn.wedge ?? T0(7) + 1) - 0.5;
  const tA2 = T0(10) + 0.2, tCoreA = (wn.lift ?? T0(10) + 2.4) - 0.9;
  const tB = T0(11) + 0.2;
  const tLB = (wn.long ?? T0(12) + 0.6) - 0.2, tWave = (wn.n2675 ?? T0(12) + 2.4) - 0.3;
  const tDive = (wn.dives ?? T0(13) + 3) - 0.1, tHit = (wn.bull ?? T0(13) + 4.6) - 0.15;
  Hd(lbl('STEEP HILL', { color: YEL }), wn.hill ?? 3.5, T0(1), 0, YA, 0.134);
  Hd(lbl('SLAB BLOCK'), wn.slab ?? T0(1) + 1.3, T0(2), 0, YA, 0.122);
  Hd(lbl('NO FLAT LAND', { color: ORG }), wn.shelf ?? T0(2) + 2.2, T0(3), 0, YA, 0.116);
  Hd(lbl('ROUND TOWER', { color: YEL }), wn.round3 ?? T0(3) + 1.2, T0(4), 0, YA, 0.116);
  Hd(lbl('SHORTEST WALL', { color: YEL }), wn.shortest ?? T0(4) + 2, T0(5), 0, YA, 0.110);
  Hd(lbl('DARK MIDDLE', { color: ORG }), wn.dark ?? T0(5) + 2, T0(6), 0, YA, 0.122);
  Hd(lbl('LIGHT + AIR', { color: YEL }), wn.day ?? T0(6) + 2, T0(7), 0, YA, 0.122);
  Hd(lbl('WEDGE FLATS', { color: YEL }), wn.wedge ?? T0(7) + 1, T0(8), 0, YA, 0.122);
  Hd(lbl('HARBOUR VIEW', { color: BLU }), wn.harbour ?? T0(8) + 2.6, T0(9), 0, YA, 0.116);
  Hd(lbl('RING CORRIDOR', { color: YEL }), wn.corr9 ?? T0(9) + 1.2, T0(10), 0, YA, 0.110);
  Hd(lbl('SHARED LIFTS', { color: BLU }), wn.lift ?? T0(10) + 2.4, T0(11), 0, YA, 0.116);
  Hd(lbl('27 STOREYS', { color: YEL }), wn.n27 ?? T0(11) + 2.4, T0(12), 0, YA, 0.134);
  Hd(lbl('2,675 FLATS', { color: YEL }), wn.n2675 ?? T0(12) + 2.4, T0(13), 0, YA, 0.134);
  Hd(lbl('BULLSEYE!', { color: YEL }), tHit + 0.15, T0(14), 0, YA, 0.134);
  Hd(lbl('SLOW GOING', { color: ORG }), wn.fights ?? T0(14) + 1.2, T0(15), 0, YA, 0.122);
  Hd(lbl('CIRCLE OF SKY', { color: YEL }), wn.circle15 ?? T0(15) + 3, T0(16), 0, YA, 0.110);
  Hd(lbl('LAI TAK TSUEN'), T0(16) + 0.3, T0(18), 0, 1.3, 0.09);
  Hd(lbl('Hong Kong  ·  1975', { color: '#ffe9c2' }), (wn.n1975 ?? T0(16) + 2.4) - 0.1, T0(18), 0, 0.98, 0.065);
  Hd(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.5, END + 1, 0.5, -0.42, 0.085);

  // ---------------- per-frame ----------------
  const setTower = (tw, k, vis = true) => { tw.grp.visible = vis && k > 0.001; tw.body.position.y = -H * (1 - k) - 2 * (1 - k); };
  on(t => {
    const gold = t < T0(16) ? 0 : lerp(0, 1, prog(t, T0(16), 1.5));
    setGolden(gold);
    camera.near = 0.1; camera.far = 3000;
    // street life
    buses.forEach(o => { const z = ((o.z0 + t * o.v - 96) % 234 + 234) % 234 + 96; o.g.position.set(o.x, 0, z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; });
    cars.forEach(o => { const z = ((o.z0 + t * o.v - 96) % 234 + 234) % 234 + 96; o.c.position.set(o.x, 0, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    boats.forEach(o => { const x = ((o.x0 + t * o.v + 700) % 1400 + 1400) % 1400 - 700; o.g.position.set(x, 0, o.z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; });
    walkers.forEach(o => { const z = ((o.z0 + t * o.v - 96) % 234 + 234) % 234 + 96; o.p.position.set(o.x, Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; });

    const constr = t >= T0(14) && t < T0(15);
    site.visible = constr;
    // slab
    const slabOn = t >= T0(1) && t < T0(3);
    slab.visible = slabOn; gapPosts.forEach(m => m.visible = slabOn && t >= T0(2));
    if (slabOn) {
      const k = prog(t, T0(1) - 0.05, 0.9, ease.out); slab.position.y = slabP - 30 * (1 - k);
      const wob = t >= T0(2) ? 0.012 * Math.sin(t * 5) * prog(t, T0(2) + 1.0, 0.6) : 0; slab.rotation.x = wob; slab.rotation.z = wob * 0.6;
    }
    shelf.visible = t >= T0(2) && t < T0(3); shelfM.opacity = 0.45 * prog(t, (wn.shelf ?? T0(2) + 2) - 0.4, 0.4) * (0.8 + 0.2 * Math.sin(t * 8));
    // towers
    const a1k = t < T0(3) ? 0 : prog(t, tRise, 2.0, ease.out);
    setTower(A1, constr ? 0.45 : a1k);
    setTower(A2, constr ? 0.3 : (t < T0(10) ? 0 : prog(t, tA2, 1.8, ease.out)));
    const bk = t < T0(11) ? 0 : prog(t, tB, 2.0, ease.out);
    setTower(B1, constr ? 0.55 : bk); setTower(B2, constr ? 0.2 : prog(t, tB + 0.35, 2.0, ease.out) * (t >= T0(11)));
    if (constr) { [A1, A2, B1, B2].forEach(tw => tw.grp.visible = true); }
    const ck = t < T0(10) ? 0 : prog(t, tCoreA, 0.6, ease.in);
    coreA.g.visible = (ck > 0.001) && !constr; coreA.g.position.y = PA + 60 * (1 - ck);
    const cbk = t < T0(11) ? 0 : prog(t, tB + 1.0, 0.6, ease.in);
    coreB.g.visible = cbk > 0.001 && !constr; coreB.g.position.y = PB + 60 * (1 - cbk);
    coreA.car.position.y = ((t * 6) % (H - 3)); coreB.car.position.y = ((t * 5 + 20) % (H - 3));
    const lbk = t < T0(12) ? 0 : prog(t, tLB, 1.2, ease.out);
    lblock.visible = lbk > 0.001 && !constr; lblock.position.x = LBXC + 160 * (1 - lbk);
    A1.roof.visible = !(t >= T0(7) && t < T0(8));
    // plug: solid core until it lifts out in S6
    const out = t < T0(6) ? 0 : prog(t, tPlugOut, 1.3, ease.in);
    plug.visible = t >= T0(3) && t < T0(7) && out < 0.999 && !constr;
    plug.position.y = out * (H + 30) + A1.body.position.y;
    plugTopM.color.setHex(t >= T0(5) && t < T0(6) ? 0x1d1f23 : 0xbdb5a5);
    // shapes (S4)
    shapes.visible = t >= T0(4) && t < T0(5);
    if (shapes.visible) { const k = prog(t, T0(4) + 0.1, 0.5, ease.back); shapes.scale.setScalar(Math.max(0.01, k)); const sk = prog(t, (wn.shortest ?? T0(4) + 2) - 0.2, 0.6); sq.scale.setScalar(Math.max(0.01, 1 - 0.05 * sk)); sq.visible = sk < 0.98; glowO.opacity = 1; glowY.emissiveIntensity = 1 + 1.5 * sk * (0.7 + 0.3 * Math.sin(t * 9)); shapes.rotation.y = 0.15 * t; }
    // haze (S5)
    hazeM.opacity = t >= T0(5) && t < T0(6) ? 0.55 * prog(t, (wn.dark ?? T0(5) + 1) - 0.6, 0.6) : 0;
    haze.forEach((m, k) => { m.visible = hazeM.opacity > 0.01; const a = k * 0.7 + t * 0.3; m.position.set(Math.cos(a) * 2.5, H + 1.2 + 0.4 * Math.sin(t * 2 + k), Math.sin(a) * 2.5); m.scale.setScalar(1 + 0.2 * Math.sin(t * 3 + k)); });
    // light + breeze (S6, S15)
    const lightOn = (t >= T0(6) && t < T0(7)) || (t >= T0(15) && t < T0(16));
    const lk = t >= T0(15) ? 0.7 : prog(t, tPlugOut + 1.0, 0.8);
    shaftM.opacity = lightOn ? 0.12 * lk * (0.8 + 0.2 * Math.sin(t * 2.3)) : 0;
    shafts.forEach((m, k) => { m.visible = shaftM.opacity > 0.005; m.rotation.y = t * 0.2 + k; });
    breezeM.opacity = lightOn && t < T0(7) ? 0.75 * lk : 0;
    breeze.forEach(b => { b.m.visible = breezeM.opacity > 0.01; const u = (t * 0.45 + b.ph) % 1; const a = b.a + u * 4; b.m.position.set(Math.cos(a) * b.rr, H + 4 - u * (H + 2), Math.sin(a) * b.rr); });
    // wedges (S7)
    wedges.visible = t >= T0(7) && t < T0(8);
    wedgeMs.forEach((m, k) => { const kk = prog(t, tWedge + k * 0.09, 0.25); m.emissiveIntensity = 0.5 * kk * (k === 4 ? 1.6 : 0.6); m.color.setHex(k === 4 && t > (wn.wide7 ?? T0(7) + 2) - 0.4 ? 0xffd34a : (k % 2 ? 0xf0e2c0 : 0xe2cfa6)); });
    // corridor people (S9)
    const corrOn = t >= T0(9) && t < T0(10);
    corr.forEach((c, i) => { c.p.visible = corrOn; if (!corrOn) return; const a = c.a0 + c.v * t; const rr = (r + RB) / 2 + 0.1; c.p.position.set(Math.cos(a) * rr, c.f * FH + 0.02 + A1.body.position.y + Math.abs(Math.sin(t * 6 + i)) * 0.05, Math.sin(a) * rr); c.p.rotation.y = -a + (c.v > 0 ? 0 : Math.PI); });
    waveArms.forEach((m, i) => { m.rotation.z = 0.5 * Math.sin(t * 9 + i); });
    corr.filter(c => c.wave).forEach((c, i) => { if (!corrOn) return; const a = c.a0 + c.v * T0(9); c.p.position.x = Math.cos(a) * ((r + RB) / 2 - 0.3); c.p.position.z = Math.sin(a) * ((r + RB) / 2 - 0.3); c.p.lookAt(A1.grp.position.x, c.p.position.y + A1.grp.position.y, A1.grp.position.z); });
    plazaPeople.forEach(o => { const a = o.a0 + o.v * t; o.p.position.set(Math.cos(a) * o.rr, Math.abs(Math.sin(t * 6 + o.a0)) * 0.06, Math.sin(a) * o.rr); o.p.rotation.y = -a; o.p.visible = !constr && t < T0(18); });
    // window wave (S12 on), dusk glow at the end
    const wave = t < T0(12) ? 0 : 1;
    [A1, A2, B1, B2].forEach((tw, i) => { const k = wave * prog(t, tWave + i * 0.25, 0.4); tw.om.emissiveIntensity = t >= T0(16) ? 0.35 + 0.1 * gold : (t < T0(13) ? 1.1 * k * (1 - 0.6 * prog(t, tWave + i * 0.25 + 0.6, 0.8)) : 0); });
    lbMat.emissiveIntensity = t >= T0(16) ? 0.4 : (t >= T0(12) && t < T0(13) ? 1.1 * prog(t, tWave + 1.0, 0.4) * (1 - 0.6 * prog(t, tWave + 1.6, 0.8)) : 0);
    // construction
    if (constr) {
      diggers.forEach(d => { const x = d.x + 3 * Math.sin(t * 0.8 + d.ph); d.g.position.set(x, rawH(x, d.z), d.z); d.g.rotation.y = 0.5 * Math.sin(t * 0.5 + d.ph); d.arm.rotation.z = -0.3 + 0.4 * Math.sin(t * 2.5 + d.ph); });
      cranes[0].aim(-17 + 20 * Math.cos(t * 0.6), PA + 30 + 6 * Math.sin(t), 22 + 20 * Math.sin(t * 0.6));
      cranes[1].aim(55 + 25 * Math.cos(t * 0.5 + 1), PB + 40, -12 + 25 * Math.sin(t * 0.5 + 1));
    }

    // Gus
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; const s = 0.9; gus.scale.setScalar(s);
      const C = A1.grp.position;
      if (t < tDive) {          // circling high above the roof, then hovering over the hole
        const k = prog(t, T0(13), tDive - T0(13), ease.out);
        gus.position.set(C.x + lerp(8, 0, k), C.y + H + lerp(13, 9, k) + 0.4 * Math.sin(t * 4), C.z + lerp(10, 0, k));
        gus.rotation.y = Math.atan2(10, -13); gus.userData.flap(t, true);
        if (k > 0.85) head.rotation.z = -0.6;
      } else if (t < tHit) {    // beak-first dive down the core
        const k = prog(t, tDive, tHit - tDive, ease.in);
        gus.position.set(C.x, C.y + lerp(H + 9, 1.9, k), C.z);
        gus.rotation.z = -Math.PI / 2; gus.rotation.y = 0.0; fold();
      } else {                  // stuck in the planter like a dart, tail wobbling
        const d = t - tHit;
        gus.position.set(C.x, C.y + 1.6, C.z);
        gus.rotation.z = -Math.PI / 2 + 0.22 * Math.sin(d * 22) * Math.exp(-d * 2.2);
        gus.rotation.x = 0.12 * Math.sin(d * 19 + 1) * Math.exp(-d * 2.2);
        fold();
      }
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(-1.2 * (1 - land), 2.2 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 1.15;
      head.rotation.y = -0.45 + 0.12 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(1.7, 1.15, clamp((t - T0(18)) / (END - T0(18))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const C1 = V3(-17, PA, 0);
  const hookP = new THREE.CatmullRomCurve3([V3(SX + 1.5, 2.2, 300), V3(SX + 1.0, 2.6, 245), V3(SX + 0.5, 4, 185), V3(SX - 1, 9, 135), V3(SX + 1, 26, 100), V3(SX + 14, 50, 80), V3(SX + 34, 60, 72)]);
  const hookL = new THREE.CatmullRomCurve3([V3(SX, 3.5, 240), V3(SX, 5, 180), V3(SX, 9, 120), V3(SX + 10, 24, 70), V3(-40, 50, 20), V3(-10, 90, -140)]);

  const dir = withFollow(new anim.Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { cam.rotateY(0.006 * Math.sin(t * 4.7) + 0.0035 * Math.sin(t * 11.3)); cam.rotateX(0.005 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  // S15: roll slowly while looking straight up the atrium
  dir.post.push((t, cam) => { if (t >= T0(15) && t < T0(16)) { cam.rotateZ(0.35 * (t - T0(15))); cam.updateMatrixWorld(); } });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const P = v => [v.x, v.y, v.z];
  const rel = (dx, dy, dz) => [C1.x + dx, C1.y + dy, C1.z + dz];
  const orbitA1 = (a, rad, y) => rel(Math.sin(a) * rad, y, Math.cos(a) * rad);
  dir
    // S0 hook: low and fast up the street, then lift toward the bare hillside
    .follow(0, (t, u) => { const k = clamp(0.62 * u + 0.38 * ease.inOut(u)); return { pos: P(hookP.getPoint(k)), look: P(hookL.getPoint(Math.min(1, k + 0.05))) }; }, { fov: 66 })
    // S1 the slab slides up; fly along its long facade
    .follow(T0(1), (t, u) => ({ pos: [lerp(-75, -20, u), PA + lerp(14, 26, u), lerp(30, 24, u)], look: [lerp(-35, 20, u), PA + lerp(20, 22, u), 0] }), { fov: 62 })
    // S2 low along the slope under the slab: gaps, posts, the orange shelf
    .follow(T0(2), (t, u) => ({ pos: [lerp(45, 5, u), lerp(PA - 3, PA + 2, u), lerp(24, 22, u)], look: [lerp(10, -30, u), PA - 2, 4] }), { fov: 66 })
    // S3 the round tower rises: camera rises with it
    .follow(T0(3), (t, u) => ({ pos: orbitA1(lerp(0.9, 0.5, u), lerp(46, 40, u), lerp(8, 70, ease.inOut(u))), look: rel(0, lerp(14, 58, ease.inOut(u)), 0) }), { fov: 62 })
    // S4 above the roof: circle vs square
    .follow(T0(4), (t, u) => ({ pos: rel(lerp(-5, 3, u), H + lerp(33, 28, u), lerp(16, 12, u)), look: rel(0, H, 0) }), { fov: 62 })
    // S5 low over the roof: the dark plug
    .follow(T0(5), (t, u) => ({ pos: orbitA1(lerp(2.2, 1.4, u), lerp(20, 16, u), H + lerp(12, 9, u)), look: rel(0, H, 0) }), { fov: 64 })
    // S6 the plug lifts out; camera pulls up alongside and peers down the hole
    .follow(T0(6), (t, u) => ({ pos: orbitA1(lerp(0.4, 1.4, u), lerp(24, 12, u), H + lerp(14, 26, u)), look: rel(0, H + lerp(22, -10, ease.inOut(u)), 0) }), { fov: 64 })
    // S7 top-down on the wedge flats
    .follow(T0(7), (t, u) => ({ pos: rel(lerp(3, -1.5, u), H + lerp(27, 22, u), lerp(8, 5, u)), look: rel(0, H, 0) }), { fov: 62, drift: 0.6 })
    // S8 skim the outer facade, harbour beyond
    .follow(T0(8), (t, u) => { const a = lerp(-2.0, -1.35, u); const p = orbitA1(a, R + 3.4, lerp(64, 58, u)); return { pos: p, look: [p[0] + Math.sin(a + 1.95) * 60, p[1] - 12, p[2] + Math.cos(a + 1.95) * 60] }; }, { fov: 68, push: 0, drift: 0 })
    // S9 inside the atrium among the ring corridors
    .follow(T0(9), (t, u) => { const a = 0.4 * u; return { pos: rel(Math.sin(a) * 1.2, lerp(22, 32, u), Math.cos(a) * 1.2), look: rel(Math.sin(a + 3.14) * 5, lerp(26, 33, u), Math.cos(a + 3.14) * 5) }; }, { fov: 74, push: 0, drift: 0 })
    // S10 the second ring + lift lobby
    .follow(T0(10), (t, u) => ({ pos: [lerp(30, 10, u), PA + lerp(30, 46, u), lerp(70, 58, u)], look: [lerp(10, 0, u), PA + lerp(30, 45, u), 0] }), { fov: 62 })
    // S11 pair two rises up the slope
    .follow(T0(11), (t, u) => ({ pos: [lerp(40, 70, u), PB + lerp(20, 50, u), lerp(60, 48, u)], look: [lerp(80, 92, u), PB + lerp(30, 50, u), -30] }), { fov: 64 })
    // S12 wide: the long block slides in, windows light up
    .follow(T0(12), (t, u) => ({ pos: [lerp(175, 140, u), lerp(PA + 45, PA + 58, u), lerp(125, 112, u)], look: [lerp(50, 40, u), PA + 28, -12] }), { fov: 60 })
    // S13 Gus: above the roof, then down the core behind him
    .follow(T0(13), (t, u) => {
      const C = A1.grp.position;
      if (t < tDive) { const k = clamp((t - T0(13)) / (tDive - T0(13))); return { pos: [C.x + lerp(15, 3, k), C.y + H + lerp(17, 19, k), C.z + lerp(12, 3, k)], look: [C.x, C.y + H + lerp(6, 2, k), C.z] }; }
      const k = clamp((t - tDive) / (tHit - tDive + 0.6)), e = ease.inOut(k);
      return { pos: [C.x + lerp(3, 2.0, e), C.y + lerp(H + 18, 4.2, e), C.z + lerp(3, 2.0, e)], look: [C.x, C.y + lerp(H - 10, 1.2, e), C.z] };
    }, { fov: 70, push: 0, drift: 0.3 })
    // S14 construction on the raw slope
    .follow(T0(14), (t, u) => ({ pos: [lerp(-60, -30, u), lerp(PA - 4, PA + 4, u), lerp(50, 40, u)], look: [lerp(-10, 20, u), PA + 12, 0] }), { fov: 66 })
    // S15 courtyard: look straight up and rise
    .follow(T0(15), (t, u) => ({ pos: rel(0.3, lerp(1.7, 30, ease.inOut(u)), 0.3), look: rel(0.05, H + 40, 0.12) }), { fov: 84, push: 0, drift: 0 })
    // S16 golden hour: rise past the towers from downhill
    .follow(T0(16), (t, u) => ({ pos: [lerp(-30, 10, u), PA + lerp(30, 66, u), lerp(85, 110, u)], look: [lerp(10, 30, u), PA + lerp(40, 45, u), -15] }), { fov: 60 })
    // S17 golden orbit around pair A
    .follow(T0(17), (t, u) => { const a = lerp(-0.7, 0.2, u); return { pos: [Math.sin(a) * 85, PA + lerp(55, 42, u), Math.cos(a) * 85], look: [0, PA + 38, 0] }; }, { fov: 60, push: 0, drift: 0 })
    // S18 Gus on the podium wall, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(4.9, 4.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.215 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.215 * d, GUSF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.hill, wn.slab, wn.shelf, wn.round3, wn.shortest, wn.dark, wn.hollow, wn.wedge, wn.harbour, wn.wave, wn.lift, wn.n27, wn.n2675, tHit, wn.fights, wn.circle15, wn.n1975]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tRise + 1.6, type: 'thud' }, { t: tPlugOut + 0.4, type: 'whoosh' }, { t: tCoreA + 0.6, type: 'thud' }, { t: tB + 1.6, type: 'thud' }, { t: tLB + 1.1, type: 'thud' },
    { t: tWave + 0.3, type: 'ding' }, { t: tHit, type: 'thud' }, { t: tHit + 0.1, type: 'ding' }, { t: T0(16) + 0.3, type: 'ding' });

  // ---------------- camera safety check (terrain, tower walls, podiums, boxes) ----------------
  scene.updateMatrixWorld(true);
  {
    const bad = [];
    for (let t = 0; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const p = camera.position;
      if (p.y < groundH(p.x, p.z) + 0.6) bad.push(`${t.toFixed(1)} ground`);
      for (const tw of towers) {
        if (!tw.grp.visible) continue;
        const d = Math.hypot(p.x - tw.cx, p.z - tw.cz), y0 = tw.P + tw.body.position.y, top = y0 + H + 1.5;
        if (d > r - 0.4 && d < R + 0.5 && p.y > y0 - 1 && p.y < top) bad.push(`${t.toFixed(1)} tower wall`);
        if (d < PODR + 0.3 && p.y < tw.P - 0.2) bad.push(`${t.toFixed(1)} podium`);
      }
      if (coreA.g.visible && Math.abs(p.x) < 5.5 && Math.abs(p.z) < 5 && p.y < coreA.g.position.y + H + 6) bad.push(`${t.toFixed(1)} coreA`);
      if (slab.visible && Math.abs(p.x) < SLX / 2 + 0.5 && Math.abs(p.z) < SLD / 2 + 0.5 && p.y < slab.position.y + SLH + 0.5) bad.push(`${t.toFixed(1)} slab`);
      if (lblock.visible && Math.abs(p.x - lblock.position.x) < LBX / 2 + 0.5 && Math.abs(p.z - LBZ) < LBD / 2 + 0.5 && p.y < LBP + LBH + 0.5) bad.push(`${t.toFixed(1)} long block`);
      if (p.z > 95 && p.z < 330 && Math.abs(p.x - SX) > 7 && Math.abs(p.x - SX) < 40 && p.y < 75) bad.push(`${t.toFixed(1)} street blocks`);
    }
    if (bad.length) console.error('lai-tak-tsuen camera collisions: ' + bad.slice(0, 40).join(', '));
    updaters.forEach(f => f(0)); dir.apply(0);
  }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

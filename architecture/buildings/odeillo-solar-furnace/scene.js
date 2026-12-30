// Odeillo solar furnace — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Main site at the origin: the parabolic mirror faces +z (vertex (0, 20, 0), focal length 18,
// focus F = (0, 20, 18) on the focal tower's balcony). Heliostats stand on 8 terraces rising up the slope (z > 34).
// Side sets on the same meadow: SL lens (S1-S2) at x = -700, SD steerable dish diagram (S3-S4) at x = +700.
import { instBoxes, puffs, withFollow, placeHud, wgeo, wbox, aimRod, beamRod, facetTex, trussTex, grassTex, stoneTex, facadeTex, slateTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : END + 1);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 450; scene.fog.far = 3200;
  camera.far = 6000; camera.updateProjectionMatrix();

  // ---------------- word cues ----------------
  const wLava = wAt(/^lava/i, 0, 2.0);
  const wGlass = wAt(/^glass/i, 1, 2.4), wSky = wAt(/^sky/i, 1, 3.6);
  const wSags = wAt(/^sag/i, 2, 1.6), wMirror2 = wAt(/^mirror/i, 2, 3.6);
  const wSpot = wAt(/^(spot|burning)/i, 3, 2.2), wInward = wAt(/^inward/i, 3, 1.4);
  const wMoves = wAt(/^moves/i, 4, 1.0), wSwivel4 = wAt(/^swivel/i, 4, 2.6);
  const w54 = wAt(/^(fifty|54)/i, 5, 1.0), wEight = wAt(/^(eight|8)/i, 5, 2.0), wBig = wAt(/^big/i, 5, 3.0);
  const wStill = wAt(/^still/i, 6, 1.8), wBuilding = wAt(/^building/i, 6, 3.4);
  const w63 = wAt(/^(sixty|63)/i, 7, 1.8), wMotors = wAt(/^motors/i, 7, 3.0);
  const wTilts = wAt(/^tilts/i, 8, 0.6), wThrows = wAt(/^throws/i, 8, 1.8);
  const wTrack = wAt(/^track/i, 9, 0.8), wFocuses = wAt(/^focus/i, 9, 2.0), wTwo = wAt(/^two/i, 9, 2.8);
  const wThousands = wAt(/^thousands/i, 10, 2.0), wAimed = wAt(/^aimed/i, 10, 3.6);
  const w18 = wAt(/^(eighteen|18)/i, 11, 1.2), w80 = wAt(/^(eighty|80)/i, 11, 3.6);
  const wMega = wAt(/^(one|megawatt)/i, 12, 0.8), w3000 = wAt(/^(three|3)/i, 12, 2.6);
  const wPyr = wAt(/^(french|pyrenees)/i, 13, 2.2), w1500 = wAt(/^(fifteen|1)/i, 13, 3.2);
  const wDry = wAt(/^dry/i, 14, 0.8), w2500 = wAt(/^(two|2)/i, 14, 2.4);
  const _dummy = 0;
  const wKernel = wAt(/^kernel/i, 15, 1.4), wHot = wAt(/^(hot|spot)/i, 15, 2.4), wRolls = wAt(/^rolls/i, 15, 3.2), wCar = wAt(/^car/i, 15, 4.6);
  const wFam = Math.max(wHot + 0.9, wRolls + 0.2);
  const w1970 = wAt(/^(nineteen|1970)/i, 16, 1.6), wHeat = wAt(/^(extreme|heat)/i, 16, 3.6);

  // ---------------- materials ----------------
  const grassT = grassTex(3); grassT.repeat.set(220, 220);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneTex(3), roughness: 0.95 });
  const terrTopT = grassTex(8); const terrTopM = new THREE.MeshStandardMaterial({ map: terrTopT, roughness: 1 });
  const facadeM = new THREE.MeshStandardMaterial({ map: facadeTex(1, 3), roughness: 0.85 });
  const roofM = kit.mat(0xb9b2a6, { roughness: 0.9 });
  const steelM = new THREE.MeshStandardMaterial({ map: trussTex(), roughness: 0.6, metalness: 0.3 });
  const darkM = kit.mat(0x2e3338, { roughness: 0.7 });
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const rayM = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const hiM = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.9 });
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,180,0.9)'); gr.addColorStop(0.6, 'rgba(255,190,80,0.3)'); gr.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glow = (s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.scale.setScalar(s); sp.renderOrder = 5; scene.add(sp); return sp; };

  const solids = [];
  const solid = m => { solids.push(m); return m; };

  // ---------------- landscape: mountains, pines, clouds ----------------
  { const mr = rng(21), mm = new THREE.MeshStandardMaterial({ color: 0x7f8a74, flatShading: true, roughness: 1 }), mm2 = new THREE.MeshStandardMaterial({ color: 0x8c8478, flatShading: true, roughness: 1 }), snow = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, flatShading: true, roughness: 1 });
    for (let n = 0; n < 46; n++) { const a = n / 46 * Math.PI * 2 + mr() * 0.1; const d = 1300 + mr() * 900, h = 260 + mr() * 420, rr = h * (1.3 + mr() * 0.6), seg = 5 + Math.floor(mr() * 3);
      const m = new THREE.Mesh(new THREE.ConeGeometry(rr, h, seg), n % 3 ? mm : mm2); m.position.set(Math.cos(a) * d, h / 2 - 10, Math.sin(a) * d); m.rotation.y = mr() * 3; scene.add(m);
      if (h > 420) { const c = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.3, h * 0.3, seg), snow); c.position.set(m.position.x, h - 10 - h * 0.15 + 1, m.position.z); c.rotation.y = m.rotation.y; scene.add(c); } }
  }
  const clouds = [];
  { const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.3, fog: false }), cr = rng(9);
    for (let n = 0; n < 22; n++) { const a = cr() * 6.28, d = 500 + cr() * 900, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 230 + cr() * 200, Math.sin(a) * d); scene.add(g);
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(22 + cr() * 26, 0), cm); m.position.set((k - 1.5) * 30 + cr() * 10, cr() * 10, cr() * 20); m.scale.y = 0.45; g.add(m); }
      g.userData.p0 = g.position.clone(); clouds.push(g); } }

  // ---------------- terraces (hillside) ----------------
  const TZ = k => 34 + 12 * k, TY = k => 4.5 * k;
  const terrH = (x, z) => { if (z < 34 || Math.abs(x) > 160) return 0; return TY(Math.min(7, Math.floor((z - 34) / 12))); };
  for (let k = 1; k < 8; k++) { const depth = k === 7 ? 180 : 12;
    const m = new THREE.Mesh(wgeo(320, TY(k), depth, 4), [stoneM, stoneM, terrTopM, terrTopM, stoneM, stoneM]); m.position.set(0, TY(k) / 2, TZ(k) + depth / 2); m.castShadow = m.receiveShadow = true; scene.add(m); }
  terrTopT.repeat.set(1, 1);
  // pines on the slopes and around the village
  { const pr = rng(31), L = [], T = [];
    for (let n = 0; n < 1300; n++) { const x = (pr() - 0.5) * 900, z = -260 + pr() * 700; if (Math.abs(x) < 70 && z > -40 && z < 140) continue; if (Math.abs(x) < 40 && z > -60) continue;
      if (Math.abs(x - 700) < 60 && Math.abs(z) < 60) continue; if (Math.abs(x + 700) < 60 && Math.abs(z) < 60) continue;
      const s = 0.8 + pr() * 0.9, y = terrH(x, z); L.push({ p: [x, y + 5.5 * s, z], s: [2.6 * s, 9 * s, 2.6 * s], ry: pr() * 3, c: [0x2f5a38, 0x3a6a40, 0x284e30][n % 3] }); T.push({ p: [x, y + 0.8 * s, z], s: [0.5 * s, 1.6 * s, 0.5 * s], c: 0x6a4a30 }); }
    for (let n = 0; n < 500; n++) { const x = 600 + pr() * 200 * (pr() < 0.5 ? 1 : -1) * 0 + (pr() - 0.5) * 360, z = (pr() - 0.5) * 500; if (Math.abs(x - 700) < 60 && Math.abs(z) < 60) continue; const s = 0.8 + pr() * 0.8; L.push({ p: [x, 5.5 * s, z], s: [2.6 * s, 9 * s, 2.6 * s], ry: pr() * 3, c: 0x2f5a38 }); L.push({ p: [-x, 5.5 * s, z], s: [2.6 * s, 9 * s, 2.6 * s], ry: pr() * 3, c: 0x3a6a40 }); }
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1, flatShading: true }), L, true, new THREE.ConeGeometry(0.5, 1, 6)); instBoxes(scene, kit.mat(0xffffff), T, false, new THREE.CylinderGeometry(0.5, 0.5, 1, 5)); }
  // village: stone houses with slate roofs, left and right of the site
  const houseBoxes = [];
  { const hr = rng(55), WL = [], RL = [], wallM = new THREE.MeshStandardMaterial({ map: stoneTex(7, [190, 178, 160]), roughness: 0.95 }), slM = new THREE.MeshStandardMaterial({ map: slateTex(5), roughness: 0.8, flatShading: true });
    for (const [cx, cz, n] of [[-110, -10, 26], [-95, 70, 16], [115, -5, 24], [105, 75, 14], [-30, -110, 18], [40, -100, 14]]) {
      for (let k = 0; k < n; k++) { const x = cx + (hr() - 0.5) * 70, z = cz + (hr() - 0.5) * 50, w = 6 + hr() * 4, d = 5 + hr() * 3, h = 4 + hr() * 3;
        if (houseBoxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 2 && Math.abs(b[1] - z) < (b[3] + d) / 2 + 2)) continue;
        if (Math.abs(z + 45) < 7) continue;
        const y = terrH(x, z); if (Math.abs(x) < 165 && z > 30) continue;
        houseBoxes.push([x, z, w, d, h + 3.5]); WL.push({ p: [x, y + h / 2, z], s: [w, h, d], c: [0xffffff, 0xeeeae2, 0xdcd6cc][k % 3] }); RL.push({ p: [x, y + h + 1.6, z], s: [w * 0.78, 3.2, d * 0.78], ry: Math.PI / 4 }); } }
    instBoxes(scene, wallM, WL); instBoxes(scene, slM, RL, true, new THREE.ConeGeometry(0.71, 1, 4)); }
  // road behind the site with cars
  { const rd = new THREE.Mesh(new THREE.PlaneGeometry(1400, 8), kit.mat(0x6a6a6a, { roughness: 0.95 })); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.04, -45); rd.receiveShadow = true; scene.add(rd); }
  const roadCars = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[k % 7], 0); c.userData.v = (k % 2 ? 1 : -1) * (11 + k); c.userData.x0 = k * 90; c.userData.z = -45 + (k % 2 ? 2 : -2); return c; });

  // ================= MAIN SITE =================
  const FL = 18, VY = 20, F = V(0, VY, FL);
  const dishZ = (x, y) => (x * x + (y - VY) * (y - VY)) / (4 * FL);
  const site = new THREE.Group(); scene.add(site);
  // dish tiles: 36 x 27 facets of 1.5 m, each textured as 3 x 3 small mirrors
  const TS = 1.5, NXT = 36, NYT = 27, tiles = [];
  for (let j = 0; j < NYT; j++) for (let i = 0; i < NXT; i++) { const x = -27 + TS / 2 + i * TS, y = 2 + TS / 2 + j * TS; tiles.push({ x, y, z: dishZ(x, y), i, j, b: 0.82 + ((i * 7 + j * 13) % 11) / 11 * 0.22 }); }
  const tileMat = new THREE.MeshStandardMaterial({ map: facetTex(3, 3, 4), roughness: 0.25, metalness: 0.15, emissive: 0x9fb8cc, emissiveIntensity: 0.35 });
  const tileM = new THREE.InstancedMesh(new THREE.BoxGeometry(TS - 0.08, TS - 0.08, 0.12), tileMat, tiles.length); tileM.castShadow = false; tileM.receiveShadow = true; site.add(tileM);
  const backM = new THREE.InstancedMesh(wgeo(1, 1, 1, 1), steelM, tiles.length); backM.castShadow = true; backM.receiveShadow = true; site.add(backM);
  const O = new THREE.Object3D(), col = new THREE.Color();
  const tileMatrix = (tl, k) => { const n = V(-tl.x / (2 * FL), -(tl.y - VY) / (2 * FL), 1).normalize(); O.position.set(tl.x, tl.y - (1 - k) * 6, tl.z); O.scale.setScalar(Math.max(0.001, k)); O.lookAt(O.position.clone().add(n)); O.updateMatrix(); return O.matrix; };
  const backMatrix = (tl, k) => { O.rotation.set(0, 0, 0); const d = tl.z - 0.25 + 1; O.position.set(tl.x, tl.y - (1 - k) * 6, -1 + d / 2); O.scale.set(TS * Math.max(0.001, k), TS * Math.max(0.001, k), Math.max(0.01, d)); O.updateMatrix(); return O.matrix; };
  let tileK = -1;
  const setTiles = (fnK) => { tiles.forEach((tl, n) => { const k = fnK(tl); tileM.setMatrixAt(n, tileMatrix(tl, k)); backM.setMatrixAt(n, backMatrix(tl, k)); }); tileM.instanceMatrix.needsUpdate = true; backM.instanceMatrix.needsUpdate = true; };
  setTiles(() => 1);
  // the 8-storey building behind, with stepped side wings that wrap the dish
  const bldg = new THREE.Group(); site.add(bldg);
  const SH = 42 / 8;
  const facade8 = new THREE.MeshStandardMaterial({ map: facadeTex(8, 10), roughness: 0.85 });
  { const m = new THREE.Mesh(new THREE.BoxGeometry(64, 42, 24), [facade8, facade8, roofM, roofM, facade8, facade8]); m.position.set(0, 21, -13); m.castShadow = m.receiveShadow = true; bldg.add(m); solid(m); }
  for (let j = 0; j < 8; j++) { const y0 = j * SH, y1 = y0 + SH; const dy = Math.max((y0 - VY) ** 2, (y1 - VY) ** 2); const zmax = (27.8 * 27.8 + dy) / (4 * FL) + 0.4;
    for (const s of [-1, 1]) { const m = new THREE.Mesh(wgeo(4, SH, zmax + 1, 4), facadeM); m.position.set(s * 30, y0 + SH / 2, (zmax - 1) / 2); m.castShadow = m.receiveShadow = true; bldg.add(m); solid(m); } }
  kit.box(bldg, [64, 0.8, 26], 0xa9a398, [0, 42, -12]);
  for (const x of [-20, -6, 8, 22]) kit.box(bldg, [6, 2.5, 4], 0x8e959c, [x, 42.8, -16]);
  // focal tower with the balcony at the focus
  const tower = new THREE.Group(); site.add(tower);
  { const m = new THREE.Mesh(wgeo(14, 30, 9.5, 5.25), facadeM); m.position.set(0, 15, 24.25); m.castShadow = m.receiveShadow = true; tower.add(m); solid(m); }
  kit.box(tower, [14.6, 0.6, 10], 0x9a948a, [0, 30, 24.25]);
  const balc = wbox(tower, [14, 0.5, 7.5], new THREE.MeshStandardMaterial({ map: stoneTex(9, [205, 200, 190]), roughness: 0.9 }), [0, 18.05, 15.75], 2); solid(balc);
  for (const x of [-6.4, 6.4]) solid(kit.box(tower, [0.7, 18.3, 0.7], 0xb8b2a6, [x, 0, 12.6]));
  for (const x of [-6.9, 6.9]) kit.box(tower, [0.12, 1.1, 7.5], 0x5c636b, [x, 18.8, 15.75]);
  kit.box(tower, [14, 0.12, 0.12], 0x5c636b, [0, 19.85, 12.05]);
  for (let k = 0; k < 15; k++) kit.box(tower, [0.08, 1.05, 0.08], 0x5c636b, [-7 + k, 18.8, 12.05]);
  kit.box(tower, [6, 4.5, 0.3], 0, [0, 18.6, 19.45], { material: darkM });     // the dark opening of the lab
  const holder = kit.box(tower, [0.7, 0.75, 0.7], 0x6c737a, [0, 18.55, 18]);
  const sample = kit.box(tower, [0.5, 0.25, 0.5], 0, [0, 19.3, 18], { material: kit.mat(0x9aa0a6, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0 }) });
  const focusBall = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfffbe8, fog: false })); focusBall.position.copy(F); site.add(focusBall);
  const focusGlow = glow(6); focusGlow.position.copy(F);
  // light: heliostat beams, convergence cone, rays
  const beamsG = new THREE.Group(); site.add(beamsG);
  const fanG = new THREE.BufferGeometry();
  { const rim = []; const P = (x, y) => [x, y, dishZ(x, y)];
    for (let k = 0; k <= 16; k++) rim.push(P(-27 + 54 * k / 16, 2)); for (let k = 1; k <= 12; k++) rim.push(P(27, 2 + 40 * k / 12));
    for (let k = 1; k <= 16; k++) rim.push(P(27 - 54 * k / 16, 42)); for (let k = 1; k <= 12; k++) rim.push(P(-27, 42 - 40 * k / 12));
    const pos = []; for (let k = 0; k < rim.length - 1; k++) pos.push(...rim[k], ...rim[k + 1], F.x, F.y, F.z);
    fanG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); }
  const fanM = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const fan = new THREE.Mesh(fanG, fanM); fan.frustumCulled = false; site.add(fan);
  const convRays = []; { const rr = rng(77); for (let k = 0; k < 26; k++) { const x = (rr() - 0.5) * 50, y = 4 + rr() * 36; const r = beamRod(site, 0.07, rayM); r.userData.A = V(x, y, dishZ(x, y)); convRays.push(r); } }
  // heliostats: rows of 9,9,8,8,8,7,7,7 = 63
  const ROWS = [9, 9, 8, 8, 8, 7, 7, 7], helio = [];
  const helioBackM = steelM;
  ROWS.forEach((n, k) => { for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 9, z = TZ(k) + 6, y = TY(k);
    const g = new THREE.Group(); g.position.set(x, y, z); site.add(g);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 4.6, 8), kit.mat(0x8e959c)); post.position.y = 2.3; post.castShadow = true; g.add(post);
    kit.box(g, [1.6, 0.6, 1.6], 0xb8b2a6, [0, 0, 0]);
    const piv = new THREE.Group(); piv.position.y = 4.6; g.add(piv);
    kit.box(piv, [0.5, 0.5, 0.8], 0x5c636b, [0, -0.25, -0.2]);
    const fm = new THREE.MeshStandardMaterial({ map: facetTex(5, 4, 10 + k * 9 + i), roughness: 0.25, metalness: 0.1, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0.15 });
    const panel = new THREE.Mesh(wgeo(7, 6, 0.3, 7), [helioBackM, helioBackM, helioBackM, helioBackM, fm, helioBackM]); panel.position.z = 0.25; panel.castShadow = true; piv.add(panel);
    for (const s of [-1, 1]) kit.box(piv, [0.2, 6, 0.4], 0x4a5058, [s * 1.8, -3, -0.15]);
    const beam = beamRod(beamsG, 2.3, beamM);
    const H = { g, piv, panel, fm, beam, k, i, x, y, z, ph: (k * 9 + i) * 1.37, B: V(x, y + 4.6, z) };
    H.D = V(x, y + 4.6, dishZ(x, y + 4.6));
    helio.push(H); } });
  const helioPan = helio.map(h => h.panel);
  // people and parked cars in the courtyard (scale)
  const folk = [];
  for (let k = 0; k < 14; k++) { const p = kit.person(site, [0, 0, 0], 1); p.userData = { x0: -24 + (k * 37) % 48, z0: 30 + (k % 4) * 1.3, v: (k % 2 ? 1 : -1) * (1.1 + (k % 3) * 0.2), ph: k }; folk.push(p); }
  const parked = [[-16, 26, 0], [-21, 26, 0], [17, 25, Math.PI], [22, 26.5, Math.PI]].map(([x, z, r], k) => kit.car(site, [x, 0, z], style.PALETTE.cars[(k + 2) % 7], r));
  // scale people at the foot of the dish (S5)
  const footFolk = [0, 1, 2].map(k => kit.person(site, [-8 + k * 1.2, 0, 8 + k * 0.4], 1));

  // the sun, as seen at the main site
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff6d0, fog: false })); scene.add(sunBall);
  const sunGlow = glow(140);
  let toSun = V(0, 0.8, -0.6).normalize();
  const sunDir = (az, el, sz = -1) => V(Math.sin(az) * Math.cos(el), Math.sin(el), sz * Math.cos(az) * Math.cos(el));
  const aimHelio = (h, dir) => { const n = dir.clone().add(V(0, 0, -1)).normalize(); const wp = V(h.x, h.y + 4.6, h.z); h.piv.lookAt(wp.add(n)); };

  // ---------------- S9 diagram rods ----------------
  const HD = helio.find(h => h.k === 3 && h.i === 4);
  const dRay = [0, 1, 2].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.32, 0, { material: hiM }));
  // ---------------- Gus gag on the balcony (S15) ----------------
  const GB = V(-2.8, 18.55, 16.6);
  const gus = kit.pigeon(site, 1.0); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const tray = kit.box(site, [0.7, 0.08, 0.5], 0x8e959c, [0, 0, 0]);
  const kernel = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), kit.mat(0xf2b632)); kernel.scale.set(1, 0.8, 1.2); site.add(kernel);
  const popc = new THREE.Group(); site.add(popc);
  { const pr = rng(12), pm = kit.mat(0xfff4d6, { flatShading: true, roughness: 0.9 }), pm2 = kit.mat(0xf6dca0, { flatShading: true, roughness: 0.9 }), pm3 = kit.mat(0xe9b04a, { flatShading: true });
    for (let k = 0; k < 16; k++) { const a = pr() * 6.28, b = pr() * 3.14, r = 0.55 + pr() * 0.25; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + pr() * 0.25, 0), k % 3 ? pm : pm2); m.position.set(Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r); m.rotation.set(pr() * 3, pr() * 3, 0); m.castShadow = true; popc.add(m); }
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), pm); core.castShadow = true; popc.add(core);
    const hull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), pm3); hull.position.set(0.5, -0.6, 0.3); popc.add(hull); }
  const popFx = puffs(site, 36, 0xfff4d6, { geo: new THREE.IcosahedronGeometry(0.12, 0) });
  const bubFam = kit.bubble(scene, 'Family size.', [0, 0, 0], 0.62); bubFam.visible = false;
  // sparks at the focus (S12)
  const sparks = puffs(site, 40, 0xffd070, { geo: new THREE.IcosahedronGeometry(0.08, 0), emissive: 0xffa020 });
  // ---------------- ending Gus in the courtyard ----------------
  const EP = V(14, 0, 31.5);
  const gusF = kit.pigeon(site, 1.1); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.6); bubNext.visible = false;
  // a little gravel pad and planter beside the ending spot
  kit.box(site, [5, 0.12, 4], 0xcfc6b4, [EP.x, 0, EP.z]);
  for (const [dx, dz] of [[-2.8, -1.2], [2.6, 1.0]]) { kit.box(site, [1.2, 0.7, 1.2], 0xb8b2a6, [EP.x + dx, 0, EP.z + dz]); kit.tree(site, [EP.x + dx, 0.7, EP.z + dz], 0.45); }

  // =====================================================================
  // SET L: magnifying lens (S1-S2) at x = -700
  // =====================================================================
  const SL = V(-700, 0, 0);
  const setL = new THREE.Group(); setL.position.copy(SL); scene.add(setL);
  const woodM = kit.mat(0x8a6238);
  for (const s of [-1, 1]) { solid(kit.box(setL, [1, 17, 1], 0, [s * 11, 0, 0], { material: woodM })); kit.box(setL, [3, 0.6, 3], 0x9a948a, [s * 11, 0, 0]); }
  kit.box(setL, [23, 0.9, 0.9], 0, [0, 16.6, 0], { material: woodM });
  const lensGeo = new THREE.SphereGeometry(1, 48, 16); const lensBase = lensGeo.attributes.position.array.slice();
  const lens = new THREE.Mesh(lensGeo, new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.1, emissive: 0x5a8fb0, emissiveIntensity: 0.25 }));
  lens.scale.set(10, 1, 10); lens.position.y = 13; setL.add(lens);
  const lensRim = new THREE.Mesh(new THREE.TorusGeometry(10, 0.35, 8, 48), kit.mat(0x8a6238)); lensRim.rotation.x = Math.PI / 2; lensRim.position.y = 13; setL.add(lensRim);
  for (const s of [-1, 1]) kit.rod(setL, [s * 10, 13, 0], [s * 10.6, 16.3, 0], 0.15, 0x5c636b);
  const lensCone = new THREE.Mesh(new THREE.ConeGeometry(9.5, 12.6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  lensCone.rotation.x = Math.PI; lensCone.position.y = 6.5; setL.add(lensCone);
  const lensSpot = glow(3); const lensSmoke = puffs(setL, 30, 0xd8d4cc, { opacity: 0.6 });
  const lFolk = [0, 1, 2, 3].map(k => kit.person(setL, [-6 + k * 4, 0, 7 + (k % 2) * 2], 1));
  const lCar = kit.car(setL, [16, 0, 9], style.PALETTE.cars[1], 0.4);
  for (const [x, z] of [[-20, -8], [22, -10], [-24, 10], [26, 6], [-14, -16], [12, -18]]) kit.tree(setL, [x, 0, z], 2.2);

  // =====================================================================
  // SET D: steerable dish diagram (S3-S4) at x = +700
  // =====================================================================
  const SD = V(700, 0, 0), DF = 4.5;
  const setD = new THREE.Group(); setD.position.copy(SD); scene.add(setD);
  solid(kit.box(setD, [3, 1, 3], 0x9a948a, [0, 0, 0]));
  kit.box(setD, [1.2, 6, 1.2], 0x8e959c, [0, 1, 0]);
  const dPiv = new THREE.Group(); dPiv.position.set(0, 7.5, 0); setD.add(dPiv);
  for (const s of [-1, 1]) kit.box(dPiv, [0.4, 2.6, 0.4], 0x5c636b, [s * 1.4, -1.4, -0.5]);
  const dTiles = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = i * 0.95, y = j * 0.95; if (x * x + y * y > 36) continue; dTiles.push({ x, y, z: (x * x + y * y) / (4 * DF) }); }
  const dTileM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.88, 0.88, 0.1), tileMat, dTiles.length); dPiv.add(dTileM);
  const dBackM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.95, 0.2), kit.mat(0x6c737a), dTiles.length); dPiv.add(dBackM);
  dTiles.forEach((tl, n) => { const nn = V(-tl.x / (2 * DF), -tl.y / (2 * DF), 1).normalize(); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.position.set(tl.x, tl.y, tl.z); O.lookAt(O.position.clone().add(nn)); O.updateMatrix(); dTileM.setMatrixAt(n, O.matrix);
    O.position.addScaledVector(nn, -0.15); O.updateMatrix(); dBackM.setMatrixAt(n, O.matrix); });
  const dSamples = [[0, 0], [-4.5, 0], [4.5, 0], [0, -4.5], [0, 4.5], [-3, 3], [3, -3], [-3, -3], [3, 3], [-1.9, 1.9], [1.9, -1.9]].map(([x, y]) => ({ p: V(x, y, (x * x + y * y) / (4 * DF)), n: V(-x / (2 * DF), -y / (2 * DF), 1).normalize() }));
  dSamples.forEach(s => { s.len = s.p.distanceTo(V(0, 0, DF)); s.inR = beamRod(scene, 0.09, rayM); s.outR = beamRod(scene, 0.09, rayM); });
  const dFocus = glow(4);
  const dSun = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d0, fog: false })); scene.add(dSun);
  const dSunGlow = glow(40);
  const dFolk = [0, 1].map(k => kit.person(setD, [-4 + k * 8, 0, 5], 1));
  for (const [x, z] of [[-14, -6], [15, -9], [-16, 9], [17, 6]]) kit.tree(setD, [x, 0, z], 2.0);

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.085, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  const Y1 = 1.3, Y2 = 0.85;
  hud('HOTTER THAN LAVA', wLava - 0.1, T0(1), Y2, 0.08, { color: '#ffb44a' });
  hud('SAG!', wSags - 0.05, wMirror2 - 0.1, Y2, 0.13, { color: '#ff7a5c' });
  hud('FOCUS', wInward - 0.1, T0(4), Y2, 0.11, { color: '#ffd84a' });
  hud('SUN MOVES', wMoves - 0.1, T0(5), Y2, 0.1);
  hud('54 m WIDE', w54 - 0.1, T0(6), Y1, 0.085, { color: '#ffd84a' });
  hud('8 STOREYS', wEight - 0.1, T0(6), Y2, 0.085);
  hud('FIXED', wStill - 0.1, T0(7), Y2, 0.12, { color: '#ffd84a' });
  hud('63 HELIOSTATS', w63 - 0.1, T0(8), Y2, 0.085, { color: '#ffd84a' });
  hud('TRACK THE SUN', wTilts - 0.1, T0(9), Y2, 0.08);
  hud('FLAT = TRACK', wTrack - 0.1, T0(10), Y1, 0.075);
  hud('CURVED = FOCUS', wFocuses - 0.1, T0(10), Y2, 0.075, { color: '#ffd84a' });
  hud('THOUSANDS OF MIRRORS', wThousands - 0.1, T0(11), Y2, 0.065);
  hud('18 m', w18 - 0.1, w80 - 0.15, Y2, 0.13, { color: '#ffd84a' });
  hud('80 cm', w80 - 0.1, T0(12), Y2, 0.13, { color: '#ffd84a' });
  hud('1 MW', wMega - 0.1, T0(13), Y1, 0.1);
  hud('3,000 °C+', w3000 - 0.1, T0(13), Y2, 0.1, { color: '#ff9a4a' });
  hud('FRENCH PYRENEES', wPyr - 0.1, T0(14), Y1, 0.07);
  hud('1,500 m UP', w1500 - 0.1, T0(14), Y2, 0.09, { color: '#ffd84a' });
  hud('DRY, CLEAR AIR', wDry - 0.1, T0(15), Y1, 0.07);
  hud('2,500 SUNNY HOURS', w2500 - 0.1, T0(15), Y2, 0.07, { color: '#ffd84a' });
  hud('SINCE 1970', w1970 - 0.1, T0(17), Y2, 0.1, { color: '#ffd84a' });
  hud('ODEILLO', T0(17) + 0.2, T0(18), Y1, 0.12);
  hud('SOLAR FURNACE', T0(17) + 0.5, T0(18), Y2, 0.085, { color: '#ffd84a' });
  hud('French Pyrenees', T0(17) + 0.9, T0(18), 0.5, 0.05);

  // =====================================================================
  // animation
  // =====================================================================
  let dir = null;
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), M4 = new THREE.Matrix4();
  on(t => {
    if (dir) dir.apply(t);
    const showL = inS(t, 1, 2), showD = inS(t, 3, 4), showSite = !showL && !showD;
    setL.visible = showL; setD.visible = showD; site.visible = showSite;
    dSamples.forEach(s => { s.inR.visible = showD; s.outR.visible = showD; }); dFocus.visible = showD; dSun.visible = showD; dSunGlow.visible = showD;
    lensSpot.visible = showL;
    const gk = prog(t, T0(16) + 0.2, 2.5); setGolden(gk);
    const tgt = showL ? SL.clone().setY(6) : showD ? SD.clone().setY(6) : V(0, 12, 30);
    sun.target.position.copy(tgt); sun.position.set(tgt.x + 120 + 100 * gk, tgt.y + 200 - 110 * gk, tgt.z + 140);
    const ext = showSite ? 150 : 50;
    if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); }
    roadCars.forEach(c => { const span = 1200; const x = -600 + ((((c.userData.x0 + c.userData.v * t) % span) + span) % span); c.position.set(x, 0, c.userData.z); c.rotation.y = c.userData.v > 0 ? 0 : Math.PI; });
    clouds.forEach((g, k) => { const sp = inS(t, 14) ? 40 : 3; g.position.x = g.userData.p0.x + ((t * sp + k * 37) % 400) - 200; });

    // ---------- SET L ----------
    if (showL) {
      const sag = inS(t, 2) ? prog(t, wSags - 0.5, 1.0, ease.out) * 3.2 + 0.3 * Math.sin(t * 7) * prog(t, wSags, 0.5) : 0;
      const pa = lensGeo.attributes.position.array;
      for (let i = 0; i < pa.length; i += 3) { const x = lensBase[i], y = lensBase[i + 1], z = lensBase[i + 2]; pa[i + 1] = y * 1.0 - sag * (1 - (x * x + z * z)); }
      lensGeo.attributes.position.needsUpdate = true; lensGeo.computeVertexNormals();
      const vanish = inS(t, 2) ? prog(t, wMirror2 - 0.2, 0.5, ease.in) : 0;
      lens.scale.set(10 * (1 - vanish) + 0.001, 1, 10 * (1 - vanish) + 0.001); lensRim.scale.setScalar(Math.max(0.001, 1 - vanish));
      const focusOK = 1 - clamp(sag / 1.5);
      lensCone.visible = vanish < 0.5; lensCone.material.opacity = 0.16 * (1 - vanish);
      lensSpot.position.set(SL.x, 0.4, SL.z); lensSpot.scale.setScalar(Math.max(0.01, (2.5 + 6 * (1 - focusOK) + 0.5 * Math.sin(t * 20)) * (1 - vanish)));
      lensSmoke.userData.update(t, (i, tt) => { const u = (tt * 0.6 + i / 30) % 1; return [Math.sin(i * 2.1) * 0.4 + u * 1.5, 0.3 + u * 5, Math.cos(i * 1.3) * 0.4, (0.3 + u) * (1 - u) * 1.8 * focusOK * (1 - vanish)]; });
      lFolk.forEach((p, k) => { const a = t * 0.3 + k * 1.6; p.position.set(Math.cos(a) * (6 + k), 0, Math.sin(a) * (6 + k)); });
    }
    // ---------- SET D ----------
    if (showD) {
      let sAz, aimAz; const el = 0.62;
      if (inS(t, 3)) { sAz = -0.35; aimAz = sAz; }
      else { const u = clamp((t - T0(4)) / (T0(5) - T0(4))); sAz = lerp(-0.35, 1.0, ease.inOut(u)); const step = 0.9, tq = T0(4) + Math.floor((t - T0(4)) / step) * step; const uq = clamp((tq - T0(4)) / (T0(5) - T0(4))); const prevAz = lerp(-0.35, 1.0, ease.inOut(uq)); aimAz = lerp(prevAz, sAz, prog(t, tq + 0.55, 0.3)); }
      const ts = sunDir(sAz, el, 1), ta = sunDir(aimAz, el, 1);
      const dc = V(SD.x, 7.5, SD.z);
      dSun.position.copy(dc).addScaledVector(ts, 70); dSunGlow.position.copy(dSun.position);
      dPiv.lookAt(dc.clone().add(ta)); setD.updateMatrixWorld(true);
      const d = ts.clone().negate(); let miss = 0;
      dSamples.forEach((s, k) => {
        const P = s.p.clone().applyMatrix4(dPiv.matrixWorld), N = s.n.clone().transformDirection(dPiv.matrixWorld);
        const r = d.clone().sub(N.clone().multiplyScalar(2 * d.dot(N)));
        const kin = prog(t, T0(3) + k * 0.04, 0.5), kout = prog(t, T0(3) + 0.45 + k * 0.04, 0.5);
        aimRod(s.inR, P.clone().addScaledVector(ts, 40), P, inS(t, 3) ? kin : 1);
        aimRod(s.outR, P, P.clone().addScaledVector(r, s.len), inS(t, 3) ? kout : 1);
        const F2 = V(0, 0, DF).applyMatrix4(dPiv.matrixWorld); miss += P.clone().addScaledVector(r, s.len).distanceTo(F2);
      });
      const fF = V(0, 0, DF).applyMatrix4(dPiv.matrixWorld); dFocus.position.copy(fF);
      const align = clamp(1 - miss / dSamples.length / 1.2); dFocus.scale.setScalar(Math.max(0.01, (3 + 1.2 * Math.sin(t * 18)) * align * (inS(t, 3) ? prog(t, wInward - 0.2, 0.4) : 1)));
      dFolk.forEach((p, k) => { p.position.x = -4 + k * 8 + Math.sin(t * 0.8 + k) * 2; });
    }
    // ---------- MAIN SITE ----------
    if (showSite) {
      // sun direction for this moment
      let az = 0.12 * Math.sin(t * 0.07), el = 0.9;
      if (inS(t, 8)) { const u = clamp((t - T0(8)) / (T0(9) - T0(8))); az = lerp(-0.6, 0.35, u); }
      if (inS(t, 14)) { const u = clamp((t - T0(14)) / (T0(15) - T0(14))); az = lerp(-1.25, 1.25, u); el = 0.35 + 0.55 * Math.sin(Math.PI * (0.15 + 0.7 * u)); }
      toSun = sunDir(az, el);
      sunBall.visible = sunGlow.visible = true; sunBall.position.copy(toSun).multiplyScalar(900).add(V(0, 20, 0)); sunGlow.position.copy(sunBall.position);
      // dish tiles: rise in S5 (bottom rows first)
      const rise = tl => inS(t, 5) ? prog(t, T0(5) - 0.1 + tl.j * 0.07 + Math.abs(tl.i - 17.5) * 0.008, 0.45, ease.out) : 1;
      if (inS(t, 5) || tileK !== 1) { setTiles(rise); tileK = inS(t, 5) ? 0 : 1; }
      // tile glints
      const wave = inS(t, 10) ? lerp(-34, 34, clamp((t - T0(10)) / (T0(11) - T0(10)))) : 999;
      const warm = 1 + 0.25 * gk;
      tiles.forEach((tl, n) => { const sp = Math.pow(Math.max(0, Math.sin(t * 2.3 + tl.i * 1.7 + tl.j * 2.9)), 24) * 0.7; const wv = 1.4 * Math.exp(-(((tl.x + tl.y * 0.4 - wave) / 3.5) ** 2));
        const b = tl.b + sp + wv; tileM.setColorAt(n, col.setRGB(b * warm, b, b * (1.05 - 0.2 * gk))); });
      tileM.instanceColor.needsUpdate = true;
      // building + tower
      const bk = inS(t, 5) ? 0 : inS(t, 6) ? prog(t, T0(6) + 0.1, 1.6, ease.out) : 1;
      bldg.visible = bk > 0.01; bldg.scale.y = Math.max(0.01, bk);
      tower.visible = !inS(t, 5) && !(inS(t, 6) && t < T0(6) + 1.2);
      footFolk.forEach((p, k) => { p.visible = inS(t, 5); p.position.x = -8 + k * 1.2 + (t - T0(5)) * 0.5; });
      // heliostats
      const hShow = h => t < T0(1) ? 1 : (t < T0(7) ? 0 : (inS(t, 7) ? prog(t, T0(7) + 0.1 + h.k * 0.32 + h.i * 0.03, 0.4, ease.back) : 1));
      helio.forEach(h => { const k = hShow(h); h.g.visible = k > 0.01; h.g.scale.setScalar(Math.max(0.01, k)); h.g.position.y = h.y - (1 - Math.min(1, k)) * 3;
        aimHelio(h, toSun); h.fm.emissiveIntensity = 0.1 + 0.4 * (1 - 0.6 * gk) * Math.pow(Math.max(0, Math.sin(t * 3.1 + h.ph)), 16); });
      // beams from heliostats to the dish
      const beamK = h => t < T0(1) ? 0 : t < T0(8) ? 0 : inS(t, 8) ? prog(t, wThrows - 0.2 + (h.k * 7 + h.i) * 0.012, 0.35) : 1;
      const beamOn = !inS(t, 15);
      helio.forEach(h => { const k = beamOn ? beamK(h) : 0; if (k < 0.002 || !h.g.visible) { h.beam.visible = false; return; } aimRod(h.beam, h.B, h.D, k); });
      // converging light from the dish to the focus
      const fk = t < T0(1) ? 1 : t < T0(8) ? 0 : inS(t, 8) ? prog(t, wThrows + 0.6, 0.5) : 1;
      const conv = inS(t, 11) ? prog(t, T0(11) + 0.1, 1.2) : fk;
      fan.visible = fk > 0.01 && !inS(t, 15) && !inS(t, 18); fanM.opacity = 0.08 * conv * (inS(t, 12) ? 1.6 : 1);
      convRays.forEach((r, k) => { const kk = inS(t, 11) ? prog(t, T0(11) + 0.1 + k * 0.05, 0.6) : (inS(t, 10, 12) || t < T0(1)) ? fk : 0; if (kk < 0.01 || inS(t, 15)) { r.visible = false; return; } aimRod(r, r.userData.A, F, kk); });
      const flare = inS(t, 12) ? 1 + 0.6 * prog(t, wMega - 0.2, 0.5) + 0.4 * prog(t, w3000 - 0.2, 0.4) : 1;
      const fs = fk * (inS(t, 15) ? 0.55 : 1) * (inS(t, 11) ? prog(t, T0(11) + 1.0, 0.6) : 1) * flare;
      focusBall.visible = focusGlow.visible = fs > 0.02;
      focusBall.scale.setScalar(Math.max(0.01, fs * (1 + 0.08 * Math.sin(t * 30)))); focusGlow.scale.setScalar(Math.max(0.01, fs * (5 + 0.6 * Math.sin(t * 17))));
      sample.material.emissiveIntensity = (inS(t, 12) || inS(t, 16, 17)) ? 1.6 + 0.4 * Math.sin(t * 9) : 0.6 * fk;
      sparks.userData.update(t, (i, tt) => { if (!(inS(tt, 12) && tt > wMega - 0.2) && !inS(tt, 16)) return null; const u = (tt * 1.3 + i / 40) % 1; const a = i * 2.39; return [Math.cos(a) * u * 2.5, F.y - 0.2 + Math.sin(u * Math.PI) * 1.6 - u * 0.8, F.z + Math.sin(a) * u * 1.6 - 0.3, (1 - u) * 1.2]; });
      // people walking in the courtyard
      folk.forEach(p => { const u = p.userData; const span = 48; let x = -24 + ((((u.x0 + 24 + u.v * t) % span) + span) % span); if (Math.abs(x) < 8.5) x = x < 0 ? -8.5 : 8.5; p.position.set(x, 0, u.z0); p.visible = !inS(t, 18) || Math.abs(x - EP.x) > 4; });
      // diagram rods (S9)
      const s9 = inS(t, 9);
      dRay.forEach(r => (r.visible = false));
      if (s9) { const sunP = HD.B.clone().addScaledVector(toSun, 60), Dp = HD.D.clone();
        aimRod(dRay[0], sunP, HD.B, prog(t, T0(9) + 0.1, 0.7)); aimRod(dRay[1], HD.B, Dp, prog(t, wTrack + 0.1, 0.6)); aimRod(dRay[2], Dp, F, prog(t, wFocuses - 0.2, 0.6)); }

      // ---------- S15 Gus gag ----------
      const gOn = inS(t, 15);
      gus.visible = gOn; tray.visible = gOn; kernel.visible = false; popc.visible = false; bubFam.visible = false;
      if (gOn) {
        const g0 = T0(15);
        const push = prog(t, wKernel - 0.3, Math.max(0.8, wHot - wKernel + 0.2), ease.inOut);
        const tx = lerp(GB.x + 0.9, -0.05, push);
        tray.position.set(tx, 19.32, 18); tray.position.y = 19.45;
        const popT = wHot + 0.35;
        kernel.visible = t < popT; kernel.position.set(tx, 19.58, 18);
        const gx = lerp(GB.x - 0.2, GB.x + 0.5, push) - prog(t, popT, 0.25) * 0.9;
        gus.position.set(gx, 18.55 + (t > popT && t < popT + 0.5 ? Math.sin(prog(t, popT, 0.5) * Math.PI) * 0.6 : 0), 17.8);
        camera.updateMatrixWorld();
        const look = t < popT ? 0 : -0.2;
        gus.rotation.set(0, look, t < popT ? -0.12 * Math.max(0, Math.sin((t - g0) * 7)) : 0);
        gus.userData.flap(t, t > popT && t < popT + 0.5); if (!(t > popT && t < popT + 0.5)) gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); }); else gusWings.forEach(w => w.scale.set(1, 1, 1));
        if (t >= popT) {
          popc.visible = true; const g = prog(t, popT, 0.3, ease.back), R = 1.45 * Math.max(0.05, g);
          const roll = prog(t, Math.max(popT + 0.5, wRolls), Math.max(1.0, wCar - wRolls + 0.6), ease.out);
          const px = lerp(0, 1.7, roll);
          popc.scale.setScalar(R); popc.position.set(px, 18.55 + R + (1 - g) * 0.5, 17.2); popc.rotation.set(0, 0.3, -px / 1.45);
        }
        popFx.userData.update(t, (i, tt) => { const u = (tt - popT) / 0.9; if (u < 0 || u > 1) return null; const a = i * 2.39, b = (i % 7) / 7; return [Math.cos(a) * u * 3.5, 20 + Math.sin(u * Math.PI) * 2.2 * (0.5 + b) - u * 1.2, 17.6 + Math.sin(a) * u * 2.2, 1 - u * 0.5]; });
        if (t >= wFam) { camera.updateMatrixWorld(); const crt = V(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0); bubFam.position.copy(gus.position).addScaledVector(crt, -0.6).add(V(0, 2.65, 0)); pop(bubFam, t, wFam); }
      } else popFx.userData.update(t, () => null);

      // ---------- ending Gus ----------
      gusF.visible = t >= T0(18) - 0.05;
      if (gusF.visible) {
        const k = prog(t, T0(18) - 0.05, 0.45, ease.out);
        gusF.position.set(EP.x, 0.12 + lerp(1.4, 0, k), EP.z);
        const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
        gusF.rotation.set(0, face - 1.12, 0);
        if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
        else { gusF.userData.flap(t, false); wingsF.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
        { const b = Math.max(0, Math.sin(t * 7)) * 0.1; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
      }
    } else { sunBall.visible = sunGlow.visible = false; focusBall.visible = focusGlow.visible = false; gus.visible = gusF.visible = false; dRay.forEach(r => (r.visible = false)); }

    if (dir) dir.apply(t);
    bubNext.visible = false;
    if (t >= T0(18) + 0.35) { camera.updateMatrixWorld(); const crt = V(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(crt, 0.85).add(V(0, 1.2, 0)); kit.popScale(bubNext, prog(t, T0(18) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // =====================================================================
  // camera (16 shots)
  // =====================================================================
  dir = withFollow(new Director(camera));
  // S0 hook: fast low skim across the terrace between heliostat rows 1 and 2, the dish glowing ahead
  dir.follow(0, (t, u) => { const x = 44 - 78 * (0.5 * u + 0.5 * ease.out(u)), z = TZ(2) + 0.8 + 1.2 * Math.sin(u * 2.4), y = TY(2) + 3.2 + 1.5 * u;
    return { pos: [x, y, z], look: [x - 12, y - 0.2 - 1.5 * u, z - 9 - 4 * u] }; }, 55);
  // S1-S2 lens: low among the folk under the lens, craning up to the sagging lens
  dir.follow(T0(1), (t, u) => { const a = 0.9 - 1.4 * u, r = lerp(17, 23, u), k = ease.inOut(u);
    return { pos: [SL.x + Math.sin(a) * r, lerp(2.2, 13.5, k), SL.z + Math.cos(a) * r], look: [SL.x, lerp(3, 11, k), SL.z] }; });
  // S3-S4 steerable dish
  dir.follow(T0(3), (t, u) => { const a = 1.35 - 0.55 * u, r = lerp(18, 15, u);
    return { pos: [SD.x + Math.sin(a) * r, lerp(6, 9, u), SD.z + Math.cos(a) * r], look: [SD.x + 1, 9 + 3 * u, SD.z + 2] }; });
  // S5 the giant dish rises: from the folk at its foot, crane up the face
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-14, 10, u), lerp(1.8, 30, k), lerp(26, 44, k)], look: [lerp(-6, 0, u), lerp(4, 24, k), lerp(4, 0, u)] }; });
  // S6 building rises behind: orbit around the side
  dir.add({ t0: T0(6), orbit: { center: [0, 18, 0], radius: 70, radius2: 58, height: 14, height2: 22, a0: 1.1, a1: 0.45, lookY: 2 }, push: 0, drift: 0 });
  // S7 rows of heliostats pop up: sweep up the slope
  dir.follow(T0(7), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(58, 40, u), lerp(10, 40, k), lerp(40, 120, k)], look: [lerp(10, 0, u), lerp(6, 14, k), lerp(70, 50, k)] }; });
  // S8 close on one heliostat tilting, beam shooting to the dish
  const H8 = helio.find(h => h.k === 2 && h.i === 5);
  dir.follow(T0(8), (t, u) => { return { pos: [H8.x + 4.5 - 1.5 * u, H8.y + 7.5 + 1.5 * u, H8.z + 9 - 3 * u], look: [H8.x - 1 - 2 * u, H8.y + 4.6 - 0.8 * u, H8.z - 4 - 10 * u] }; });
  // S9 side diagram: sun -> heliostat -> dish -> focus
  dir.add({ t0: T0(9), from: { pos: [66, 40, 72], look: [0, 22, 32] }, to: { pos: [58, 32, 52], look: [0, 21, 26] }, push: 0.04, drift: 0.1 });
  // S10 push along the dish face, tiles glinting
  dir.follow(T0(10), (t, u) => { const x = lerp(-22, 20, u), y = lerp(30, 24, u); return { pos: [x, y, dishZ(x, y) + 5.5], look: [x + 9, y - 3, dishZ(x + 9, y - 3) - 0.5] }; });
  // S11 from the dish out along the converging light to the focus
  dir.follow(T0(11), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-14, -6, k), lerp(28, 23, k), lerp(8, 11, k)], look: [lerp(-2, 0, k), lerp(22, 20, k), lerp(14, 18, k)] }; });
  // S12 close orbit on the white-hot spot
  dir.add({ t0: T0(12), orbit: { center: [0, 19.6, 18], radius: 8, radius2: 6.2, height: 2.5, height2: 1.6, a0: -2.3, a1: -1.5, lookY: 0.3 }, push: 0, drift: 0 });
  // S13 crane up from the village to the mountain view
  dir.follow(T0(13), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-120, -150, u), lerp(4, 170, k), lerp(-40, 180, k)], look: [lerp(-90, 0, k), lerp(6, 10, k), lerp(-10, 30, k)] }; });
  // S14 time-lapse: low among the heliostats, sun sweeping, panels tracking
  dir.follow(T0(14), (t, u) => { const x = lerp(-14, 10, u); return { pos: [x, TY(3) + 11 + 2 * u, TZ(3) + 11], look: [x + 6, TY(3) + 14 + 4 * u, TZ(3) - 30] }; });
  // S15 Gus gag on the balcony, seen from the dish side
  dir.follow(T0(15), (t, u) => { const a = lerp(-0.35, 0.12, u), r = lerp(6.0, 5.4, u), cx = lerp(-1.8, -0.4, u); return { pos: [cx + Math.sin(a) * r, 20.9 - 0.1 * u, 17.6 - Math.cos(a) * r], look: [cx, 20.7, 17.6] }; }, 64);
  // S16-S17 golden: low past the glowing sample, then out into the hero orbit
  dir.follow(T0(16), (t, u) => { const k = ease.inOut(u); const a = lerp(-2.6, -0.25, Math.sqrt(k)), r = lerp(9, 125, k * k), h = lerp(21.5, 62, k);
    return { pos: [Math.sin(a) * r, h, 18 + Math.cos(a) * r], look: [0, lerp(19.6, 20, k), lerp(18, 26, k)] }; });
  // S18 ending: alongside Gus in the courtyard, heliostat terraces behind him
  dir.follow(T0(18), (t, u) => { const a = lerp(-0.35, 0.3, u), r = lerp(6.0, 5.6, u), fl = 0.12 * Math.sin((t - T0(18)) * 2);
    return { pos: [EP.x - Math.sin(a) * r, 2.0 + fl, EP.z - Math.cos(a) * r], look: [EP.x, 2.72 + fl, EP.z + 1.5] }; });
  dir.punch([wLava, wSags, wInward, w54, wEight, wStill, w63, wThrows, wTrack, wFocuses, wThousands, w18, w80, wMega, w3000, w1500, w2500, wHot + 0.35, wFam, w1970, T0(17) + 0.2].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: wSags, type: 'thud' }, { t: wHot + 0.35, type: 'thud' }, { t: wFam, type: 'pop' }, { t: T0(18) + 0.35, type: 'pop' }, { t: wMega, type: 'ding' }, { t: wInward, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity ----------------
  {
    const bad = [], box = new THREE.Box3();
    const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const hb = houseBoxes;
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); scene.updateMatrixWorld(true); const c = camera.position; let why = '';
      if (c.y < terrH(c.x, c.z) + 0.4) why = 'ground';
      if (site.visible && Math.abs(c.x) < 28.5 && c.y < 43 && c.z < dishZ(c.x, Math.min(42, Math.max(2, c.y))) + 0.4 && c.z > -26) why = 'dish';
      for (const m of solids) { if (!vis(m)) continue; box.setFromObject(m).expandByScalar(0.3); if (box.containsPoint(c)) { why = 'solid#' + solids.indexOf(m); break; } }
      if (site.visible) for (const p of helioPan) { if (!vis(p)) continue; box.setFromObject(p).expandByScalar(0.3); if (box.containsPoint(c)) { why = 'helio'; break; } }
      for (const b of hb) if (Math.abs(c.x - b[0]) < b[2] / 2 + 0.3 && Math.abs(c.z - b[1]) < b[3] / 2 + 0.3 && c.y < b[4]) why = 'house';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('odeillo: camera inside geometry at ' + bad.join(' '));
    // ending metrics for Gus
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(18) + 0.6, T0(18) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); dir.apply(t); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gusF.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const xs = pts.map(p => p.x);
      const feet = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      const cv = camera.position.clone().sub(gusF.position); const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gusF.quaternion); const turn = THREE.MathUtils.radToDeg(Math.acos(fwd.dot(cv.setY(0).normalize())));
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`odeillo ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...feet.map(p => p.y))) / 2 * 100).toFixed(1)}% turn=${turn.toFixed(0)}deg bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

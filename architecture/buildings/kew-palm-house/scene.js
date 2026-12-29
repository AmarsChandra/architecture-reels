// Kew Palm House — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): long axis of the Palm House along x, centred at the origin; the pond lies south (+z).
// Central pavilion: straight part x ∈ [-7, 7] + apses (radius 15), two-tier curved section, top ≈ 19.5 m.
// Wings: straight x ∈ ±[17, 47] + outer apse (radius 8), height 10.5 m. Total length 110 m.
// Detached sets: the naive winter garden (S0–S4) at x ≈ -900, the iron works / slipway (S5–S6) at x ≈ +900.
// Basement (boilers) under the south side of the pavilion; smoke tunnel runs NW to a separate chimney tower.
import { withFollow, hudPlace, aimAt, soldier, instBoxes, grassTexture, snowTexture, brickTexture, glassTexture, gratingTexture, gravelTexture, soilTexture, waterTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const LAST = S.length - 1, TITLE = S.length - 2;

  // ---------------- key word times ----------------
  const wJungle = wAt(/jungle/i, 0, 0.6), wLondon = wAt(/london/i, 0, 2.0), wWinter = wAt(/winter/i, 0, 2.4), wElec = wAt(/electric/i, 0, 3.4);
  const wBuild = wAt(/build/i, 1, 1.4), wBrick = wAt(/brick/i, 1, 1.7), wWindows = wAt(/windows/i, 1, 2.6);
  const wLight = wAt(/light/i, 2, 1.6), wSide = wAt(/side/i, 2, 2.3), wBlocks = wAt(/blocks/i, 2, 3.1);
  const wMake = wAt(/make/i, 3, 0.9), wGlass3 = wAt(/glass/i, 3, 2.6);
  const wBox = wAt(/box/i, 4, 1.4), wColumns = wAt(/columns/i, 4, 2.0), wCrowd = wAt(/crowd/i, 4, 3.0);
  const wTwist = wAt(/twist/i, 5, 0.3), wTurner = wAt(/turner/i, 5, 2.0), wShip = wAt(/shipbuilding/i, 5, 3.0), wDeck = wAt(/deck/i, 5, 4.4);
  const wWeld = wAt(/weld/i, 6, 0.1), wBend = wAt(/bend/i, 6, 0.6), wTemplate = wAt(/template/i, 6, 1.2), wStand = wAt(/stand/i, 6, 1.7), wHull = wAt(/hull/i, 6, 2.6), wUpside = wAt(/upside/i, 6, 2.9);
  const wBurton = wAt(/decimus|burton/i, 7, 0.8), wRibs = wAt(/ribs/i, 7, 2.2), wColumns7 = wAt(/columns/i, 7, 4.0);
  const wCurves = wAt(/curves/i, 8, 0.3), w16k = wAt(/16|sixteen/i, 8, 1.0), wPanes = wAt(/panes/i, 8, 2.4);
  const wScorch = wAt(/scorch/i, 9, 0.8), wBlind = wAt(/blind/i, 9, 2.4);
  const wGreen = wAt(/green/i, 10, 1.1), wTint = wAt(/tint/i, 10, 1.7), wHeat = wAt(/heat/i, 10, 3.0);
  const wHide = wAt(/hide/i, 11, 1.0), wBoilers = wAt(/boilers/i, 11, 1.8), wBasement = wAt(/basement/i, 11, 2.4), wPipe = wAt(/pipe/i, 11, 3.2), wGratings = wAt(/gratings/i, 11, 4.6);
  const wChimney12 = wAt(/chimney/i, 12, 0.8), wSoot = wAt(/soot/i, 12, 2.6);
  const wTunnel = wAt(/tunnel/i, 13, 0.4), w150 = wAt(/150|hundred/i, 13, 0.9), wTower = wAt(/chimney/i, 13, 3.6);
  const wReading = wAt(/reading/i, 14, 0.7), wCycad = wAt(/cycad/i, 14, 1.5), wPredicts = wAt(/predicts/i, 14, 2.5);
  const wRight = wAt(/right/i, 15, 0.2), wKew = wAt(/kew/i, 15, 2.1), w1775 = wAt(/1775|seventeen/i, 15, 2.4);
  const wGallery = wAt(/gallery/i, 16, 1.2), wRoof = wAt(/roof/i, 16, 2.6), wTops = wAt(/tops/i, 16, 3.8);
  const w1848 = wAt(/1848|eighteen/i, 17, 0.4), w110 = wAt(/110|hundred/i, 17, 1.8), wRestored = wAt(/restored/i, 17, 4.2), wTwice = wAt(/twice/i, 17, 4.6);

  // ---------------- materials ----------------
  const grassTex = grassTexture(); grassTex.repeat.set(1 / 6, 1 / 6);
  const groundMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 1 });
  const snowTex = snowTexture(); snowTex.repeat.set(1 / 5, 1 / 5);
  const snowMat = new THREE.MeshStandardMaterial({ map: snowTex, color: 0xffffff, roughness: 1 });
  const brickTex = brickTexture(); brickTex.repeat.set(1 / 2.5, 1 / 1.25);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, color: 0xffffff, roughness: 0.95 });
  const stockTex = brickTexture('#c9a46e'); stockTex.repeat.set(1 / 2.5, 1 / 1.25);
  const stockMat = new THREE.MeshStandardMaterial({ map: stockTex, color: 0xffffff, roughness: 0.95 });
  const brickBack = new THREE.MeshStandardMaterial({ map: brickTex, color: 0xffffff, roughness: 0.95, side: THREE.BackSide });
  const glassTex = glassTexture();
  const gravelTex = gravelTexture(); gravelTex.repeat.set(1 / 4, 1 / 4);
  const gravelMat = new THREE.MeshStandardMaterial({ map: gravelTex, color: 0xffffff, roughness: 1 });
  const soilTex = soilTexture(); soilTex.repeat.set(1 / 3, 1 / 3);
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, color: 0xffffff, roughness: 1 });
  const grTex = gratingTexture(); grTex.repeat.set(1 / 1.2, 1 / 1.2);
  const gratingMat = new THREE.MeshStandardMaterial({ map: grTex, color: 0xffffff, roughness: 0.6, metalness: 0.4 });
  const waterTex = waterTexture(); waterTex.repeat.set(1 / 8, 1 / 8);
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0xffffff, roughness: 0.3, metalness: 0.15 });
  const white = kit.mat(0xf4f3ee, { roughness: 0.5 });
  const iron = kit.mat(0x3a3d42, { roughness: 0.6, metalness: 0.4 });
  const wood = kit.mat(0x8a6040), stone = kit.mat(0xd8d0c0);
  const potMat = kit.mat(0xb8643c);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2f6e34, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 1, flatShading: true });

  // ---------------- palm parts ----------------
  // frond along +x, drooping: spine + leaflet triangles (unit length)
  const frondGeo = (() => {
    const pos = [], n = 9; const sp = x => -0.32 * x * x;
    for (let i = 0; i < n; i++) {
      const a = 0.08 + i / n * 0.88, b = a + 0.88 / n, la = 0.26 * Math.sin(Math.PI * (0.15 + 0.85 * a)) + 0.04;
      for (const s of [1, -1]) {
        pos.push(a, sp(a), 0, b, sp(b), 0, a + 0.12, sp(a + 0.12) - 0.1, s * la);
      }
    }
    pos.push(0, 0, -0.025, 1, sp(1), 0, 0, 0, 0.025);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  })();
  // individual palm (for animated sets): returns {g, fronds:[pivot], trunk}
  const makePalm = (parent, h, seed, { fronds = 9, L = null, mat = leafMat } = {}) => {
    const r = rng(seed), g = new THREE.Group(); parent.add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * Math.sqrt(h), 0.2 * Math.sqrt(h), h, 7, 4), trunkMat); tr.position.y = h / 2; tr.castShadow = true; g.add(tr);
    const crown = new THREE.Group(); crown.position.y = h; g.add(crown);
    const fl = L ?? h * 0.55 + 1;
    const out = [];
    for (let k = 0; k < fronds; k++) {
      const p = new THREE.Group(); p.rotation.order = 'YZX'; p.rotation.y = k / fronds * 6.283 + r() * 0.4; p.rotation.z = 0.35 + r() * 0.4;
      const m = new THREE.Mesh(frondGeo, k % 2 ? mat : leafMat2); m.scale.setScalar(fl * (0.85 + r() * 0.3)); m.castShadow = true; p.add(m);
      p.userData.z0 = p.rotation.z; crown.add(p); out.push(p);
    }
    return { g, fronds: out, trunk: tr, crown };
  };
  // instanced palms for the Palm House interior
  const palmList = [];
  const addPalm = (x, z, h, seed) => palmList.push({ x, z, h, seed });

  // ================= MAIN SITE: ground, pond, paths, trees =================
  const PIT = { x0: -8, x1: 8, z0: 4, z1: 22 };   // basement cutaway rectangle
  const CY = V3(-11, 0, 3);                         // the old cycad in its pot (Gus gag)
  // ground: four subdivided planes around the pit (big single triangles z-fight with the sets' floors)
  const ground = new THREE.Group(); scene.add(ground);
  const gPlane = (x0, x1, z0, z1) => { const w = x1 - x0, d = z1 - z0; const g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / 25)), Math.max(1, Math.round(d / 25)));
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + (x0 + x1) / 2, p.getY(i) - (z0 + z1) / 2);
    const m = new THREE.Mesh(g, groundMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; ground.add(m); };
  gPlane(-2500, PIT.x0, -2500, 2500); gPlane(PIT.x1, 2500, -2500, 2500); gPlane(PIT.x0, PIT.x1, -2500, PIT.z0); gPlane(PIT.x0, PIT.x1, PIT.z1, 2500);
  const lidG = new THREE.Group(); scene.add(lidG);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(PIT.x1 - PIT.x0, PIT.z1 - PIT.z0), groundMat); m.rotation.x = -Math.PI / 2; m.position.set((PIT.x0 + PIT.x1) / 2, 0.0, (PIT.z0 + PIT.z1) / 2); m.receiveShadow = true; lidG.add(m); }
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), kit.mat(0x5a4632, { unique: true })); under.rotation.x = -Math.PI / 2; under.position.y = -9; under.visible = false; scene.add(under);

  // pond south of the house
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(130, 46), waterMat); pond.rotation.x = -Math.PI / 2; pond.position.set(0, 0.05, 56); pond.receiveShadow = true; scene.add(pond);
  kit.box(scene, [132, 0.35, 1.2], 0, [0, 0, 32.6], { material: stone });
  // terrace (gravel) along the south side + paths
  const gp = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), gravelMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (z1 - z0)); m.receiveShadow = true; scene.add(m); return m; };
  gp(-75, 75, PIT.z1, 32); gp(-75, PIT.x0, 18, PIT.z1); gp(PIT.x1, 75, 18, PIT.z1);
  const terrLid = gp(PIT.x0, PIT.x1, 18, PIT.z1);
  const terrN = new THREE.Mesh(new THREE.PlaneGeometry(150, 10), gravelMat); terrN.rotation.x = -Math.PI / 2; terrN.position.set(0, 0.03, -21); terrN.receiveShadow = true; scene.add(terrN);
  for (const x of [-64, 64]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(10, 60), gravelMat); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.035, 2); p.receiveShadow = true; scene.add(p); }
  // trees and shrubs around
  { const rt = rng(5);
    for (let k = 0; k < 90; k++) { const a = rt() * 6.283, R = 90 + rt() * 140; const x = Math.cos(a) * R * 1.3, z = Math.sin(a) * R; if (z > 25 && z < 90 && Math.abs(x) < 80) continue; if (Math.hypot(x + 95, z + 110) < 14) continue; kit.tree(scene, [x, 0, z], 2.2 + rt() * 1.8); }
    for (let k = 0; k < 26; k++) { const x = -75 + k * 6 + rt() * 2, z = 86 + rt() * 6; kit.tree(scene, [x, 0, z], 2 + rt()); }
    const sh = []; for (let k = 0; k < 160; k++) { const x = (rt() - 0.5) * 150, z = rt() < 0.5 ? -27 - rt() * 6 : 34.5 + rt() * 0.1; if (z > 30) continue; const s = 0.8 + rt() * 1.4; sh.push({ p: [x, s * 0.4, z], s: [s * 1.6, s, s * 1.3], ry: rt() * 3, c: [0x4f8a3e, 0x6aa04c, 0x3e7034][k % 3] }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true, flatShading: true }), sh);
    // flower beds along the terrace
    const fl = []; for (let k = 0; k < 900; k++) { const x = (rt() - 0.5) * 140, z = 30 + rt() * 1.6; fl.push({ p: [x, 0.25, z], s: [0.3, 0.5, 0.3], ry: rt() * 3, c: [0xe8504a, 0xf2c14e, 0xffffff, 0xb06ae0, 0x5ac46a][k % 5] }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), fl, false);
  }
  // distant town ring (context)
  kit.city(scene, [-700, -620, 700, -380], { seed: 9, minH: 8, maxH: 34, cell: 26, fill: 0.55 });
  kit.city(scene, [-700, 320, 700, 520], { seed: 11, minH: 8, maxH: 30, cell: 26, fill: 0.5 });

  // ================= THE PALM HOUSE =================
  // half-profiles [r, y] from the base (outer) to the apex (r = 0)
  const quarter = (rc, rr, y0, hh, n, from = 0) => { const o = []; for (let i = from; i <= n; i++) { const th = i / n * Math.PI / 2; o.push([rc + rr * Math.cos(th), y0 + hh * Math.sin(th)]); } return o; };
  const RC = 15, RW = 8, LC = 7, WX0 = 17, WX1 = 47;
  const profC = [[RC, 0], ...quarter(9, 6, 1.2, 8.3, 10), [9, 12], ...quarter(0, 9, 12, 7.5, 12, 1)];
  const profW = [[RW, 0], ...quarter(0, RW, 1.0, 9.5, 14)];
  const arcS = prof => { const s = [0]; for (let i = 1; i < prof.length; i++) s.push(s[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])); return s; };
  const rAt = (prof, y) => { for (let i = 1; i < prof.length; i++) if (prof[i][1] >= y) { const a = prof[i - 1], b = prof[i]; const k = (y - a[1]) / Math.max(1e-6, b[1] - a[1]); return lerp(a[0], b[0], k); } return 0; };
  const GU = 1.4;      // metres per glazing texture repeat
  // straight bay surface between x0 and x1 (both sides of the arch)
  function sweepGeo(prof, x0, x1) {
    const s = arcS(prof), tot = s[s.length - 1];
    const full = [...prof.map((p, i) => [-p[0], p[1], s[i]]), ...prof.slice(0, -1).reverse().map((p, j) => [p[0], p[1], 2 * tot - s[prof.length - 2 - j]])];
    const pos = [], uv = [], idx = [];
    full.forEach(([z, y, v]) => { pos.push(x0, y, z, x1, y, z); uv.push(x0 / GU, v / GU, x1 / GU, v / GU); });
    for (let i = 0; i < full.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // apse surface: profile revolved about the vertical axis at x = cx, angles th0..th1 (direction (sin th, 0, cos th))
  function latheGeo(prof, cx, th0, th1, n = 4) {
    const s = arcS(prof), R = prof[0][0], pos = [], uv = [], idx = [];
    for (let j = 0; j <= n; j++) { const th = lerp(th0, th1, j / n); prof.forEach(([r, y], i) => { pos.push(cx + r * Math.sin(th), y, r * Math.cos(th)); uv.push(th * R / GU, s[i] / GU); }); }
    const m = prof.length;
    for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, b = (j + 1) * m + i; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const houseG = new THREE.Group(); scene.add(houseG);
  const bays = [];       // {mesh, mat, x (centre), order}
  const CLEAR = new THREE.Color(0xf4fbff), GREEN = new THREE.Color(0x9fe0b0), SOOT = new THREE.Color(0x3a3632);
  const addBay = (geo, cx, cz) => {
    const mat = new THREE.MeshStandardMaterial({ map: glassTex, color: CLEAR.clone(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.25, metalness: 0.1 });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; houseG.add(m); bays.push({ mesh: m, mat, x: cx, z: cz }); return m;
  };
  // ribs
  const ribGeo = prof => { const c = new THREE.CatmullRomCurve3(prof.map(([r, y]) => V3(0, y, r)), false, 'catmullrom', 0.1); return new THREE.TubeGeometry(c, 48, 0.14, 6); };
  const ribC = ribGeo(profC), ribW = ribGeo(profW);
  const ribs = [];
  const addRib = (geo, x, th) => { const m = new THREE.Mesh(geo, white); m.position.set(x, 0, 0); m.rotation.y = th; m.castShadow = true; houseG.add(m); ribs.push({ m, x: x + Math.sin(th) * 6, wing: geo === ribW }); };
  // central straight bays
  { const n = 4; for (let i = 0; i < n; i++) { const x0 = -LC + i * (2 * LC / n), x1 = x0 + 2 * LC / n; addBay(sweepGeo(profC, x0, x1), (x0 + x1) / 2, 0); } for (let i = 0; i <= n; i++) { const x = -LC + i * (2 * LC / n); addRib(ribC, x, 0); addRib(ribC, x, Math.PI); } }
  // central apses
  for (const sgn of [1, -1]) { const cx = sgn * LC, n = 7; const a0 = sgn > 0 ? 0 : Math.PI;
    for (let j = 0; j < n; j++) { const t0 = a0 + j * Math.PI / n, t1 = t0 + Math.PI / n; addBay(latheGeo(profC, cx, t0, t1), cx + Math.sin((t0 + t1) / 2) * 10, Math.cos((t0 + t1) / 2) * 10); }
    for (let j = 1; j < n; j++) addRib(ribC, cx, a0 + j * Math.PI / n); }
  // wings
  for (const sgn of [1, -1]) {
    const n = 10, L = (WX1 - WX0) / n;
    for (let i = 0; i < n; i++) { const x0 = sgn * (WX0 + i * L), x1 = sgn * (WX0 + (i + 1) * L); addBay(sweepGeo(profW, Math.min(x0, x1), Math.max(x0, x1)), (x0 + x1) / 2, 0); }
    for (let i = 0; i <= n; i++) { const x = sgn * (WX0 + i * L); addRib(ribW, x, 0); addRib(ribW, x, Math.PI); }
    const cx = sgn * WX1, na = 6, a0 = sgn > 0 ? 0 : Math.PI;
    for (let j = 0; j < na; j++) { const t0 = a0 + j * Math.PI / na, t1 = t0 + Math.PI / na; addBay(latheGeo(profW, cx, t0, t1), cx + Math.sin((t0 + t1) / 2) * 5, Math.cos((t0 + t1) / 2) * 5); }
    for (let j = 1; j < na; j++) addRib(ribW, cx, a0 + j * Math.PI / na);
  }
  // stone plinth around the base (low kerb), clerestory sill bands and a ridge lantern on the pavilion
  { const kerb = (prof, x0, x1) => { for (const s of [1, -1]) kit.box(houseG, [x1 - x0, 0.5, 0.5], 0, [(x0 + x1) / 2, 0, s * prof[0][0]], { material: stone }); };
    kerb(profC, -LC, LC); kerb(profW, WX0, WX1); kerb(profW, -WX1, -WX0);
    for (const sgn of [1, -1]) { for (const [cx, R, n] of [[sgn * LC, RC, 14], [sgn * WX1, RW, 10]]) for (let j = 0; j < n; j++) { const th = (sgn > 0 ? 0 : Math.PI) + (j + 0.5) * Math.PI / n; const b = kit.box(houseG, [2 * R * Math.sin(Math.PI / n / 2) + 0.1, 0.5, 0.5], 0, [cx + R * Math.sin(th), 0, R * Math.cos(th)], { material: stone }); b.rotation.y = th - Math.PI / 2 + Math.PI / 2; b.rotation.y = th + Math.PI / 2; } }
    const lan = kit.box(houseG, [2 * LC + 0.4, 0.5, 1.6], 0, [0, 19.3, 0], { material: white });
    for (let x = -LC; x <= LC; x += 1.75) kit.box(houseG, [0.12, 0.9, 1.4], 0, [x, 19.3, 0], { material: white });
  }
  const glassMeshes = bays.map(b => b.mesh);
  const ribMeshes = ribs.map(r => r.m);

  // interior floor (soil beds) with grating paths; the pit area is cut out of the pavilion floor
  { const fs = new THREE.Shape(); fs.moveTo(-LC, -RC); fs.lineTo(LC, -RC); fs.absarc(LC, 0, RC, -Math.PI / 2, Math.PI / 2, false); fs.lineTo(-LC, RC); fs.absarc(-LC, 0, RC, Math.PI / 2, Math.PI * 1.5, false);
    const h = new THREE.Path(); h.moveTo(PIT.x0, PIT.z0); h.lineTo(PIT.x1, PIT.z0); h.lineTo(PIT.x1, RC - 0.05); h.lineTo(PIT.x0, RC - 0.05); h.lineTo(PIT.x0, PIT.z0); fs.holes.push(h);
    const mk = (shape, y) => { const g = new THREE.ShapeGeometry(shape, 24); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); const m = new THREE.Mesh(g, soilMat); m.rotation.x = -Math.PI / 2; m.scale.set(1, -1, 1); m.position.y = y; m.receiveShadow = true; houseG.add(m); return m; };
    mk(fs, 0.04);
    for (const sgn of [1, -1]) { const ws = new THREE.Shape(); const xa = sgn * 14, xb = sgn * WX1; ws.moveTo(Math.min(xa, xb), -RW); ws.lineTo(Math.max(xa, xb), -RW); ws.lineTo(Math.max(xa, xb), RW); ws.lineTo(Math.min(xa, xb), RW); ws.lineTo(Math.min(xa, xb), -RW); mk(ws, 0.035);
      const cs = new THREE.Shape(); cs.absarc(0, 0, RW, 0, Math.PI * 2, false); const m = mk(cs, 0.037); m.position.x = sgn * WX1; }
  }
  const pitLid2 = new THREE.Mesh(new THREE.PlaneGeometry(PIT.x1 - PIT.x0, RC - PIT.z0), soilMat); pitLid2.rotation.x = -Math.PI / 2; pitLid2.position.set(0, 0.045, (PIT.z0 + RC) / 2); pitLid2.receiveShadow = true; lidG.add(pitLid2);
  // grating paths (alpha-cut so pipes show through in the cutaway)
  const grateMat2 = new THREE.MeshStandardMaterial({ map: grTex, color: 0xffffff, roughness: 0.6, metalness: 0.4, alphaMap: (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 5, 128); for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 6); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(grTex.repeat); return t; })(), alphaTest: 0.5, side: THREE.DoubleSide });
  const strip = (x0, x1, z0, z1, mat = gratingMat, y = 0.07) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (z1 - z0)); m.receiveShadow = true; houseG.add(m); return m; };
  strip(-WX1 - 4, WX1 + 4, -1.1, 1.1);                 // central spine path
  strip(-LC - 1, LC + 1, 11.2, 13.2, grateMat2, 0.08);   // south perimeter path over the hot pipes
  strip(-LC - 1, LC + 1, -13.2, -11.2);
  for (const x of [-13, 13]) strip(x - 1, x + 1, -12, 12);
  for (const sgn of [1, -1]) { strip(sgn * 18 - 1, sgn * 18 + 1, -6.5, 6.5); for (const z of [-5.6, 5.6]) strip(Math.min(sgn * WX0, sgn * WX1), Math.max(sgn * WX0, sgn * WX1), z - 0.7, z + 0.7); }
  for (const z of [-RC, RC]) { const d = kit.box(houseG, [3, 3.2, 0.3], 0, [0, 0, z * 1.0], { material: white }); d.visible = false; }

  // interior planting: palms (instanced), bushes, ground cover
  { const rp = rng(23);
    const okC = (x, z) => !(Math.abs(z) < 1.6) && !(x > PIT.x0 - 1 && x < PIT.x1 + 1 && z > PIT.z0 - 1) && !(Math.abs(z) > 10.6 && Math.abs(z) < 13.8 && Math.abs(x) < 9) && !(Math.hypot(x + 11, z - 3) < 2.4) && !(Math.hypot(x + 8.3, z - 3.6) < 3.6) && !(Math.abs(x + 4) < 2 && Math.abs(z + 6.6) < 2) && !(Math.abs(x - 4) < 2 && Math.abs(z + 6.6) < 2);
    let tries = 0;
    while (palmList.filter(p => p.big).length < 16 && tries++ < 3000) { const a = rp() * 6.283, r = Math.sqrt(rp()) * 12; const x = Math.cos(a) * r * 1.5, z = Math.sin(a) * r * 0.42; if (Math.abs(x) > LC + Math.sqrt(Math.max(0, 144 - z * z))) continue; if (!okC(x, z)) continue; if (palmList.some(p => Math.hypot(p.x - x, p.z - z) < 3.4)) continue; palmList.push({ x, z, h: 9 + rp() * 8, seed: tries, big: true }); }
    for (const sgn of [1, -1]) for (let k = 0; k < 18; k++) { const x = sgn * (WX0 + 1 + rp() * (WX1 - WX0 + 4)), z = (rp() < 0.5 ? -1 : 1) * (1.8 + rp() * 4.2); if (Math.abs(Math.abs(z) - 5.6) < 0.9) continue; if (Math.abs(Math.abs(x) - 18) < 1.2) continue; if (palmList.some(p => Math.hypot(p.x - x, p.z - z) < 2.6)) continue; if (Math.hypot(x + 30, z + 3.2) < 2.6 || Math.hypot(x + 25, z - 1) < 3.5) continue; palmList.push({ x, z, h: 3.5 + rp() * 4.5, seed: k * 7 + (sgn > 0 ? 1 : 2) }); }
    // trunks + fronds as instanced meshes
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 1, 7, 3); trunkGeo.translate(0, 0.5, 0);
    const tI = new THREE.InstancedMesh(trunkGeo, trunkMat, palmList.length); tI.castShadow = true;
    const fCount = palmList.length * 11, fI = new THREE.InstancedMesh(frondGeo, leafMat, fCount); fI.castShadow = true;
    const o = new THREE.Object3D(), col = new THREE.Color(); let fi = 0;
    palmList.forEach((p, i) => { const r = rng(p.seed + 99), lean = (r() - 0.5) * 0.12; const th = 0.8 + p.h * 0.03;
      o.position.set(p.x, 0, p.z); o.rotation.set(lean, 0, (r() - 0.5) * 0.12); o.scale.set(th, p.h, th); o.updateMatrix(); tI.setMatrixAt(i, o.matrix);
      const top = new THREE.Vector3(0, p.h, 0).applyEuler(new THREE.Euler(lean, 0, o.rotation.z)).add(V3(p.x, 0, p.z));
      const L = p.big ? 3.6 + r() * 2.2 : 1.8 + p.h * 0.3;
      for (let k = 0; k < 11; k++) { o.position.copy(top); o.rotation.set(0, k / 11 * 6.283 + r() * 0.5, 0.25 + r() * 0.55, 'YZX'); o.scale.setScalar(L * (0.8 + r() * 0.4)); o.updateMatrix(); fI.setMatrixAt(fi, o.matrix); fI.setColorAt(fi, col.set([0x4f9a44, 0x3a7f38, 0x5fae4a, 0x2f6e34][(k + i) % 4])); fi++; }
    });
    fI.count = fi; fI.instanceColor.needsUpdate = true; houseG.add(tI, fI);
    // bushes and big leaves
    const bushGeo = new THREE.IcosahedronGeometry(1, 0), bl = [];
    for (let k = 0; k < 2600 && bl.length < 520; k++) { const x = (rp() - 0.5) * 2 * (WX1 + 7), z = (rp() - 0.5) * 2 * RC; const inC = Math.abs(x) < LC + Math.sqrt(Math.max(0, 196 - z * z)); const inW = Math.abs(x) > 14 && Math.abs(x) < WX1 + Math.sqrt(Math.max(0, 49 - z * z)) && Math.abs(z) < 7; if (!(inC || inW)) continue; if (!okC(x, z) || Math.abs(z) < 1.5) continue; if (Math.hypot(x - (CY.x + 2.9), z - (CY.z + 0.6)) < 3.6) continue; if (Math.hypot(x + 30, z + 3.2) < 1.6 || Math.hypot(x + 25.5, z - 1.5) < 3.4) continue; if (inW && (Math.abs(Math.abs(z) - 5.6) < 0.9 || Math.abs(Math.abs(x) - 18) < 1.2)) continue; if (inC && (Math.abs(Math.abs(x) - 13) < 1.2 && Math.abs(z) < 12)) continue; const s = 0.4 + rp() * 1.1; bl.push({ x, z, s }); }
    const bI = new THREE.InstancedMesh(bushGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), bl.length);
    bl.forEach((b, i) => { o.position.set(b.x, b.s * 0.6, b.z); o.rotation.set(rp(), rp() * 3, rp()); o.scale.set(b.s, b.s * (0.8 + rp() * 0.6), b.s); o.updateMatrix(); bI.setMatrixAt(i, o.matrix); bI.setColorAt(i, col.set([0x3f8a3a, 0x5a9e3e, 0x2e6a2e, 0x7ab04a, 0x8a5a9a, 0xd0603a][i % 6 === 5 && rp() < 0.4 ? 5 : i % 5])); });
    bI.instanceColor.needsUpdate = true; bI.castShadow = true; houseG.add(bI);
    // banana-like broad leaves
    const leafGeo = new THREE.PlaneGeometry(0.8, 2.4); leafGeo.translate(0, 1.2, 0);
    const lI = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ color: 0x5aa846, roughness: 0.8, side: THREE.DoubleSide }), 360); let li = 0;
    for (let k = 0; k < 60; k++) { const b = bl[(k * 7) % bl.length]; for (let j = 0; j < 6; j++) { o.position.set(b.x, 0.2, b.z); o.rotation.set(0.5 + rp() * 0.5, j * 1.05 + rp(), 0, 'YXZ'); o.scale.setScalar(0.8 + rp() * 0.8); o.updateMatrix(); lI.setMatrixAt(li++, o.matrix); } }
    lI.count = li; houseG.add(lI);
  }

  // gallery walkway near the roof of the pavilion (y = 9.3) + two spiral stairs
  const GY = 9.3, GR = 8.35;
  const galleryG = new THREE.Group(); houseG.add(galleryG);
  { const deck = [], posts = [];
    for (const s of [1, -1]) { deck.push({ p: [0, GY, s * GR], s: [2 * LC, 0.16, 1.3] }); for (let x = -LC; x <= LC + 0.01; x += 1.0) posts.push({ p: [x, GY + 0.55, s * (GR - 0.6)], s: [0.06, 1.1, 0.06] }); }
    for (const sgn of [1, -1]) { const n = 22; for (let j = 0; j < n; j++) { const th = (sgn > 0 ? 0 : Math.PI) + (j + 0.5) * Math.PI / n; const L = 2 * GR * Math.sin(Math.PI / n / 2) + 0.06; deck.push({ p: [sgn * LC + GR * Math.sin(th), GY, GR * Math.cos(th)], s: [L, 0.16, 1.3], ry: th + Math.PI / 2 }); posts.push({ p: [sgn * LC + (GR - 0.6) * Math.sin(th), GY + 0.55, (GR - 0.6) * Math.cos(th)], s: [0.06, 1.1, 0.06] });
      const L2 = 2 * (GR - 0.6) * Math.sin(Math.PI / n / 2) + 0.05; posts.push({ p: [sgn * LC + (GR - 0.6) * Math.sin(th), GY + 1.1, (GR - 0.6) * Math.cos(th)], s: [L2, 0.07, 0.07], ry: th + Math.PI / 2 }); posts.push({ p: [sgn * LC + (GR - 0.6) * Math.sin(th), GY - 0.25, (GR - 0.6) * Math.cos(th)], s: [L2, 0.22, 0.08], ry: th + Math.PI / 2 }); } }
    for (const s of [1, -1]) { posts.push({ p: [0, GY + 1.1, s * (GR - 0.6)], s: [2 * LC, 0.07, 0.07] }); posts.push({ p: [0, GY - 0.25, s * (GR - 0.6)], s: [2 * LC, 0.22, 0.08] }); }
    instBoxes(galleryG, kit.mat(0xffffff, { unique: true, roughness: 0.5 }), deck.map(d => ({ ...d, c: 0xeeeeea })));
    instBoxes(galleryG, kit.mat(0xffffff, { unique: true, roughness: 0.5 }), posts.map(d => ({ ...d, c: 0xf6f6f2 })), false);
    // slim brackets under the deck
    const br = []; for (let x = -LC; x <= LC; x += 1.75) for (const s of [1, -1]) br.push({ p: [x, GY - 0.6, s * (GR + 0.3)], s: [0.08, 1.0, 0.08], rx: s * 0.6 });
    instBoxes(galleryG, white, br, false);
    for (const sx of [-4, 4]) { const cz = -6.6; const pole = kit.box(galleryG, [0.22, GY + 1.2, 0.22], 0, [sx, 0, cz], { material: white }); const st = [];
      for (let k = 0; k < 46; k++) { const a = k * 0.32 + (sx > 0 ? 0 : 1.6), y = (k + 1) * GY / 46; st.push({ p: [sx + Math.cos(a) * 0.65, y, cz + Math.sin(a) * 0.65], s: [1.2, 0.07, 0.42], ry: -a, c: 0xe8e8e2 }); }
      instBoxes(galleryG, kit.mat(0xffffff, { unique: true }), st);
      const rl = []; for (let k = 0; k < 46; k += 2) { const a = k * 0.32 + (sx > 0 ? 0 : 1.6), y = (k + 1) * GY / 46; rl.push({ p: [sx + Math.cos(a) * 1.22, y + 0.45, cz + Math.sin(a) * 1.22], s: [0.05, 0.9, 0.05] }); }
      instBoxes(galleryG, white, rl, false); }
  }

  // ---------------- people ----------------
  const COATS = [0x2f3f5a, 0x7a2e2e, 0x3d5a3a, 0x5a4a3a, 0x8a6a9a, 0xd0a050, 0x2a2a2a, 0x4a6a8a];
  const person = (parent, p, n, opts = {}) => soldier(kit, parent, p, COATS[n % COATS.length], n * 0.9, { hat: n % 3 === 0, pants: [0x2a2a2a, 0x3a3a4a, 0x5a4a3a][n % 3], ...opts });
  const galleryPeople = [0, 1, 2, 3].map(k => person(scene, [0, GY + 0.08, 0], k + 1));
  const floorPeople = [0, 1, 2, 3, 4].map(k => person(scene, [0, 0.07, 0], k + 3));
  const terracePeople = [0, 1, 2, 3, 4, 5, 6].map(k => person(scene, [0, 0.03, 0], k));

  // ---------------- basement: boilers + pipes (S11) ----------------
  const BD = 5.5;
  const pitG = new THREE.Group(); scene.add(pitG);
  { const w = PIT.x1 - PIT.x0, d = PIT.z1 - PIT.z0, cx = (PIT.x0 + PIT.x1) / 2, cz = (PIT.z0 + PIT.z1) / 2;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, BD, d), brickBack); box.geometry.groups.forEach(g => {}); box.position.set(cx, -BD / 2 + 0.001, cz); box.receiveShadow = true; pitG.add(box);
    { const uv = box.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 3); }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), kit.mat(0x5a5048)); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, -BD + 0.02, cz); pitG.add(fl);
    // brick edge kerb so the cut reads as masonry
    for (const s of [0, 1]) kit.box(pitG, [w + 0.6, 0.3, 0.3], 0, [cx, -0.15, s ? PIT.z1 + 0.15 : PIT.z0 - 0.15], { material: brickMat });
    for (const s of [0, 1]) kit.box(pitG, [0.3, 0.3, d], 0, [s ? PIT.x1 + 0.15 : PIT.x0 - 0.15, -0.15, cz], { material: brickMat });
  }
  const boilers = [], fireDoors = [];
  for (const bx of [-4, 1.5]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 4.2, 16), kit.mat(0x2e2a28, { roughness: 0.5, metalness: 0.5 })); b.rotation.x = Math.PI / 2; b.position.set(bx, -BD + 1.5, 17.5); b.castShadow = true; pitG.add(b); boilers.push(b);
    kit.box(pitG, [3.0, 0.4, 4.4], 0, [bx, -BD, 17.5], { material: brickMat });
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshStandardMaterial({ color: 0x331100, emissive: 0xff6a1a, emissiveIntensity: 1.6 })); door.position.set(bx, -BD + 1.4, 19.62); pitG.add(door); fireDoors.push(door);
    const stack = kit.box(pitG, [0.5, 2.4, 0.5], 0, [bx, -BD + 2.6, 16], { material: iron });
  }
  const coal = []; { const rc = rng(61); for (let k = 0; k < 120; k++) coal.push({ p: [5.0 + rc() * 2.4, -BD + rc() * 0.9, 17 + rc() * 4], s: [0.3, 0.25, 0.3], ry: rc() * 3, rx: rc(), c: 0x1e1e20 }); instBoxes(pitG, kit.mat(0xffffff, { unique: true, roughness: 0.4 }), coal); }
  const stoker = person(pitG, [4.2, -BD, 20.2], 6, { hat: true }); stoker.rotation.y = Math.PI * 0.9;
  const shovel = kit.box(stoker.userData.arms[0], [0.06, 1.0, 0.06], 0, [0, -1.2, 0], { material: wood });
  const fireLight = new THREE.PointLight(0xff7a2a, 0, 14); fireLight.position.set(-1, -BD + 2, 20.5); pitG.add(fireLight);
  // hot-water pipes: up from the boilers, then along under the gratings into the house
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x6a4a3a, roughness: 0.5, metalness: 0.5, emissive: 0xff3a10, emissiveIntensity: 0 });
  const pipes = [];
  const pipe = (a, b) => pipes.push(kit.rod(pitG, a, b, 0.16, 0, { material: pipeMat }));
  for (const bx of [-4, 1.5]) { pipe([bx, -BD + 2.7, 17.0], [bx, -0.3, 17.0]); pipe([bx, -0.3, 17.0], [bx, -0.3, 12.6]); }
  for (const z of [11.8, 12.6]) { pipe([-LC - 6, -0.3, z], [LC + 6, -0.3, z]); }
  for (const s of [-1, 1]) pipe([s * (LC + 6), -0.3, 11.8], [s * (LC + 6), -0.3, -11.8]);
  const shimmer = []; { const sm = new THREE.MeshStandardMaterial({ color: 0xffb070, emissive: 0xff8040, emissiveIntensity: 0.6, transparent: true, opacity: 0.35, depthWrite: false }); for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), sm); scene.add(m); shimmer.push({ m, x: -LC + (k % 10) * 1.6, z: 11.6 + (k % 3) * 0.6, ph: k * 0.7 }); } }

  // ---------------- S12: a chimney right next door + soot ----------------
  const nearChim = new THREE.Group(); nearChim.position.set(12, 0, 22); scene.add(nearChim);
  kit.box(nearChim, [2.2, 7, 2.2], 0, [0, 0, 0], { material: brickMat }); kit.box(nearChim, [2.6, 0.4, 2.6], 0, [0, 7, 0], { material: brickMat });
  const sootP = []; { const sm = kit.mat(0x2a2624, { unique: true, transparent: true, opacity: 0.85, flatShading: true }); const rs = rng(71); for (let k = 0; k < 36; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), sm); scene.add(m); sootP.push({ m, ph: k / 36, ox: (rs() - 0.5) * 2, oz: (rs() - 0.5) * 2, s: 0.6 + rs() * 0.8 }); } }

  // ---------------- smoke tunnel + chimney tower (S13) ----------------
  const TUN_A = V3(-6, -3, 6), TOWER = V3(-92, 0, -112), TUN_B = V3(TOWER.x, -3, TOWER.z);
  const tunLen = TUN_A.distanceTo(TUN_B);
  const tunnel = (() => { const g = new THREE.CylinderGeometry(1.5, 1.5, tunLen, 14, 1, true); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: brickTex.clone(), color: 0xffffff, emissive: 0x7a3a1a, emissiveIntensity: 0.5, side: THREE.DoubleSide })); m.material.map.repeat.set(10, 50); m.material.map.needsUpdate = true; m.position.copy(TUN_A).lerp(TUN_B, 0.5); m.lookAt(TUN_B); m.visible = false; scene.add(m); return m; })();
  const towerG = new THREE.Group(); towerG.position.copy(TOWER); scene.add(towerG);
  const TH = 32;
  { const s = 5.2; kit.box(towerG, [s, TH, s], 0, [0, 0, 0], { material: stockMat });
    for (const y of [8, 16, 24]) kit.box(towerG, [s + 0.4, 0.4, s + 0.4], 0, [0, y, 0], { material: stone });
    kit.box(towerG, [s + 0.8, 0.6, s + 0.8], 0, [0, TH, 0], { material: stone });
    const cap = new THREE.Mesh(new THREE.ConeGeometry(s * 0.72, 3.2, 4), kit.mat(0x6a6058)); cap.rotation.y = Math.PI / 4; cap.position.y = TH + 2.2; cap.castShadow = true; towerG.add(cap);
    const dark = kit.mat(0x2a2220);
    for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2; for (const dx of [-1.1, 1.1]) { const w = kit.box(towerG, [0.9, 3.2, 0.2], 0, [0, TH - 5, 0], { material: dark }); w.position.set(Math.sin(a) * (s / 2 + 0.02) + Math.cos(a) * dx, TH - 5, Math.cos(a) * (s / 2 + 0.02) - Math.sin(a) * dx); w.rotation.y = a; }
      const sl = kit.box(towerG, [0.5, 1.6, 0.2], 0, [0, 0, 0], { material: dark }); sl.position.set(Math.sin(a) * (s / 2 + 0.02), 14, Math.cos(a) * (s / 2 + 0.02)); sl.rotation.y = a; }
    const flue = kit.box(towerG, [1.2, 1.6, 1.2], 0, [0, TH + 0.4, 0], { material: brickMat }); flue.position.set(1.6, TH + 0.4, 1.6);
  }
  const towerSmoke = []; { const sm = kit.mat(0x6a6662, { unique: true, transparent: true, opacity: 0.8, flatShading: true }); const rs = rng(81); for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), sm); scene.add(m); towerSmoke.push({ m, ph: k / 30, ox: (rs() - 0.5) * 2, s: 0.8 + rs() }); } }
  const tunSmoke = []; { const sm = kit.mat(0x3a3634, { unique: true, flatShading: true }); for (let k = 0; k < 70; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), sm); m.visible = false; scene.add(m); tunSmoke.push({ m, ph: k / 70 }); } }
  // coal wagon on the tunnel railway (mouth near the tower)
  const wagon = new THREE.Group(); scene.add(wagon); kit.box(wagon, [2.2, 1.0, 1.3], 0x3a3d42, [0, 0.3, 0]); for (let k = 0; k < 8; k++) kit.box(wagon, [0.4, 0.3, 0.4], 0x18181a, [-0.7 + (k % 4) * 0.45, 1.3, k < 4 ? -0.3 : 0.3]); wagon.visible = false;

  // ---------------- cycad (Gus gag) ----------------
  const cycadG = new THREE.Group(); cycadG.position.copy(CY); scene.add(cycadG);
  { const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.8, 1.1, 18), potMat); pot.position.y = 0.55; pot.castShadow = true; cycadG.add(pot);
    kit.box(cycadG, [2.25, 0.12, 2.25], 0, [0, 1.05, 0], { material: soilMat }).visible = false;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.6, 10, 5), new THREE.MeshStandardMaterial({ color: 0x6a5a44, roughness: 1, flatShading: true })); tr.position.y = 1.9; tr.castShadow = true; cycadG.add(tr);
    const scales = []; const rs = rng(91); for (let k = 0; k < 70; k++) { const a = rs() * 6.283, y = 1.2 + rs() * 1.5; scales.push({ p: [Math.cos(a) * 0.5, y, Math.sin(a) * 0.5], s: [0.18, 0.12, 0.18], ry: a, c: [0x5a4a36, 0x7a6a50][k % 2] }); } instBoxes(cycadG, kit.mat(0xffffff, { unique: true, flatShading: true }), scales);
  }
  const cyFronds = [];
  { const stiff = new THREE.MeshStandardMaterial({ color: 0x2f6a3a, roughness: 0.7, side: THREE.DoubleSide, flatShading: true });
    for (let k = 0; k < 14; k++) { const p = new THREE.Group(); p.rotation.order = 'YZX'; p.position.y = 2.7; p.rotation.y = k / 14 * 6.283; p.rotation.z = 0.5 + (k % 2) * 0.3; const m = new THREE.Mesh(frondGeo, stiff); m.scale.set(2.3, 1.4, 1.2); m.castShadow = true; p.add(m); cycadG.add(p); cyFronds.push(p); } }
  // the frond Gus reads: points toward the path (+x/-z side, toward Gus)
  const readFrond = cyFronds[2];
  const gardener = person(scene, [CY.x - 3.2, 0.07, CY.z - 3.9], 2, { hat: true });
  const can = new THREE.Group(); gardener.userData.arms[1].add(can); kit.box(can, [0.4, 0.35, 0.25], 0x4a8a5a, [0.1, -0.75, 0]);

  // ---------------- S9–S10: scorching sun, the useless blind ----------------
  const LEAF0 = V3(-30, 0, -3.2);
  const scorchG = new THREE.Group(); scorchG.position.copy(LEAF0); scene.add(scorchG);
  const heroLeafMat = new THREE.MeshStandardMaterial({ color: 0x4caa40, roughness: 0.7, side: THREE.DoubleSide, flatShading: true });
  const LEAFG = new THREE.Group(); scorchG.add(LEAFG);
  { const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 3.4, 8), kit.mat(0x6a8a3a)); stem.position.y = 1.7; stem.castShadow = true; LEAFG.add(stem);
    const lg = new THREE.PlaneGeometry(1.3, 3.6, 1, 6); lg.translate(0, 1.8, 0); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -0.05 * y * y); } lg.computeVertexNormals(); }
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(lg, k === 0 ? heroLeafMat : kit.mat(0x5aa846, { unique: true, side: THREE.DoubleSide })); m.position.y = 3.2; m.rotation.order = 'YXZ'; m.rotation.y = k * 1.05 + 0.9; m.rotation.x = -0.75 - (k % 2) * 0.2; m.castShadow = true; LEAFG.add(m); } }
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffe070, transparent: true, opacity: 0.45, depthWrite: false });
  const rays = []; for (let k = 0; k < 6; k++) { const g = new THREE.CylinderGeometry(0.12, 0.35, 1, 8, 1, true); g.translate(0, -0.5, 0); const m = new THREE.Mesh(g, rayMat); scene.add(m); rays.push({ m, k }); }
  const burnP = []; { const bm = kit.mat(0x8a8580, { unique: true, transparent: true, opacity: 0.7 }); for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), bm); scene.add(m); burnP.push({ m, ph: k / 16 }); } }
  const blind = new THREE.Group(); blind.position.set(-26.5, 9.9, -2.2); scene.add(blind);
  { kit.box(blind, [2.6, 0.22, 0.22], 0, [0, -0.11, 0], { material: wood }); const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1), kit.mat(0xe8d8b0, { unique: true, side: THREE.DoubleSide })); cloth.geometry.translate(0, -0.5, 0); blind.add(cloth); blind.userData.cloth = cloth;
    const bar = kit.box(blind, [2.5, 0.08, 0.08], 0, [0, -1, 0], { material: wood }); blind.userData.bar = bar; }
  const LEAF = V3(LEAF0.x, 4.6, LEAF0.z);

  // ---------------- scaffolding (S17 restorations) ----------------
  const scaffG = new THREE.Group(); scene.add(scaffG); scaffG.visible = false;
  { const ps = [], col = 0xb8b0a0;
    const ring = (xs, R, h) => { for (const x of xs) for (const s of [1, -1]) ps.push({ p: [x, h / 2, s * (R + 1.2)], s: [0.14, h, 0.14], c: col }); };
    const xsC = []; for (let x = -22; x <= 22; x += 3) xsC.push(x); ring(xsC, RC, 21);
    for (let y = 2; y < 21; y += 2.5) for (const s of [1, -1]) ps.push({ p: [0, y, s * (RC + 1.2)], s: [44, 0.12, 0.12], c: col });
    const xsW = []; for (let x = 17; x <= 54; x += 3) xsW.push(x, -x); ring(xsW, RW, 11.5);
    for (let y = 2; y < 11.5; y += 2.5) for (const s of [1, -1]) for (const sg of [1, -1]) ps.push({ p: [sg * 35.5, y, s * (RW + 1.2)], s: [37, 0.12, 0.12], c: col });
    for (let x = -22; x <= 22; x += 3) ps.push({ p: [x, 20.8, 0], s: [0.12, 0.12, 2 * RC + 2.4], c: col });
    instBoxes(scaffG, kit.mat(0xffffff, { unique: true, metalness: 0.4, roughness: 0.5 }), ps, false);
    const boards = []; for (let y = 2; y < 21; y += 5) for (const s of [1, -1]) boards.push({ p: [0, y + 0.1, s * (RC + 1.6)], s: [44, 0.08, 0.9], c: 0xb08a5a }); instBoxes(scaffG, kit.mat(0xffffff, { unique: true }), boards, false);
  }

  // ================= WINTER SET (S0–S4) =================
  const WXc = -900;
  const winterG = new THREE.Group(); scene.add(winterG);
  { const sg = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), snowMat); sg.rotation.x = -Math.PI / 2; sg.position.set(WXc, 0.05, 0); sg.receiveShadow = true; winterG.add(sg);
    // terraced houses (London context) with snowy roofs and chimneys
    const hs = [], rf = [], ch = [], wn = []; const rh = rng(101);
    for (const [z0, f] of [[-42, 1], [62, -1]]) for (let k = 0; k < 26; k++) { const x = WXc - 104 + k * 8, h = 9 + (k % 3) * 1.2; hs.push({ p: [x, h / 2, z0], s: [7.8, h, 9], c: [0x9a5a42, 0xb87050, 0x8a4a38, 0xc8a070][k % 4] }); rf.push({ p: [x, h + 1.0, z0], s: [7.9, 2.1, 7], rx: 0, c: 0xf2f4f6 }); ch.push({ p: [x + 2.5, h + 2.6, z0], s: [1.0, 2, 1.4], c: 0x8a4a38 });
      for (const wy of [2.4, 6.0]) for (const wx of [-2, 1.6]) wn.push({ p: [x + wx, wy, z0 + f * 4.55], s: [1.2, 1.8, 0.12], c: rh() < 0.5 ? 0xffd890 : 0x2a3444 }); }
    instBoxes(winterG, kit.mat(0xffffff, { unique: true }), hs); instBoxes(winterG, kit.mat(0xffffff, { unique: true }), rf); instBoxes(winterG, kit.mat(0xffffff, { unique: true }), ch);
    instBoxes(winterG, kit.mat(0xffffff, { unique: true, emissive: 0x332200 }), wn, false);
    // bare trees, iron railings, gas lamps
    for (let k = 0; k < 24; k++) { const x = WXc - 90 + k * 8 + rh() * 3, z = (k % 2 ? 26 : -26) + rh() * 4; const t = new THREE.Group(); t.position.set(x, 0, z); winterG.add(t); kit.box(t, [0.35, 4.5, 0.35], 0, [0, 0, 0], { material: trunkMat }); for (let b = 0; b < 5; b++) { const br = kit.box(t, [0.14, 2.6, 0.14], 0, [0, 3 + b * 0.4, 0], { material: trunkMat }); br.rotation.set(rh() - 0.5, b * 1.3, (rh() < 0.5 ? 1 : -1) * (0.6 + rh() * 0.4)); } }
    const rl = []; for (let k = 0; k < 120; k++) for (const z of [-34, 52]) rl.push({ p: [WXc - 100 + k * 1.7, 0.6, z], s: [0.07, 1.2, 0.07], c: 0x1e1e22 });
    for (const z of [-34, 52]) rl.push({ p: [WXc - 100 + 100, 1.15, z], s: [204, 0.07, 0.07], c: 0x1e1e22 });
    instBoxes(winterG, kit.mat(0xffffff, { unique: true }), rl, false);
    for (let k = 0; k < 9; k++) { const x = WXc - 40 + k * 10; for (const z of [-20, 22]) { kit.box(winterG, [0.18, 3.6, 0.18], 0, [x, 0, z], { material: iron }); kit.box(winterG, [0.5, 0.6, 0.5], 0, [x, 3.6, z], { material: kit.mat(0xffe6a0, { emissive: 0xffc860, emissiveIntensity: 0.8 }) }); } }
    // gravel walk swept clear of snow
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(220, 5), gravelMat); walk.rotation.x = -Math.PI / 2; walk.position.set(WXc, 0.08, 14); walk.receiveShadow = true; winterG.add(walk);
  }
  // potted palms on the snow (the jungle to keep alive)
  const NP = [[-6, -2, 4.2], [-2, 2, 5], [2.5, -2.5, 4.4], [6, 1.5, 3.6], [0, -5, 3.2], [-4, 5.5, 3.8]];
  const nPalms = NP.map(([dx, dz, h], k) => { const g = new THREE.Group(); g.position.set(WXc + dx, 0, dz); winterG.add(g); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.9, 12), potMat); pot.position.y = 0.45; pot.castShadow = true; g.add(pot); const p = makePalm(g, h, 200 + k, { fronds: 8 }); p.g.position.y = 0.85; const snowCap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), kit.mat(0xffffff)); snowCap.scale.set(1, 0.35, 1); snowCap.position.y = h + 0.95; g.add(snowCap); return { g, p, h, snowCap }; });
  const heroPalm = nPalms[1];
  // brick hall around the palms (S1–S3)
  const HALL = { w: 22, d: 16, h: 7.5 };
  const hallG = new THREE.Group(); hallG.position.set(WXc, 0, 0); winterG.add(hallG);
  const hallWalls = new THREE.Group(); hallG.add(hallWalls);
  { const { w, d, h } = HALL, t = 0.6;
    const wall = (len, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; hallWalls.add(g); const n = Math.round(len / 4.4);
      for (let i = 0; i < n; i++) { const cx = -len / 2 + (i + 0.5) * len / n; const pw = len / n; kit.box(g, [pw * 0.42, h, t], 0, [cx - pw * 0.29, 0, 0], { material: brickMat }); kit.box(g, [pw * 0.42, h, t], 0, [cx + pw * 0.29, 0, 0], { material: brickMat }); kit.box(g, [pw * 0.18, 1.6, t], 0, [cx, 0, 0], { material: brickMat }); kit.box(g, [pw * 0.18, h - 5.6, t], 0, [cx, 5.6, 0], { material: brickMat }); const win = kit.box(g, [pw * 0.18, 4.0, 0.1], 0, [cx, 1.6, 0], { material: kit.mat(0x6a8aa8, { roughness: 0.2, metalness: 0.3 }) }); }
      return g; };
    wall(w, 0, -d / 2, 0); wall(w, 0, d / 2, 0); wall(d, -w / 2, 0, Math.PI / 2); wall(d, w / 2, 0, Math.PI / 2);
    const roof = new THREE.Group(); roof.position.y = h; hallG.add(roof); hallG.userData.roof = roof;
    for (const s of [1, -1]) { const r = kit.box(roof, [w + 1.2, 0.4, d / 2 / Math.cos(0.45) + 0.6], 0, [0, 0, 0], { material: kit.mat(0x5a5f66) }); r.position.set(0, d / 4 * Math.tan(0.45), s * d / 4); r.rotation.x = s * 0.45; const sn = kit.box(roof, [w + 1.2, 0.12, d / 2 / Math.cos(0.45) + 0.6], 0, [0, 0, 0], { material: kit.mat(0xf6f8fa) }); sn.position.set(0, d / 4 * Math.tan(0.45) + 0.24, s * d / 4); sn.rotation.x = s * 0.45; }
    for (const s of [1, -1]) { const gable = new THREE.Mesh(new THREE.CylinderGeometry(d / 2 / Math.cos(0.45) * 0.0 + d / 2 * 1.02, d / 2 * 1.02, 0.6, 3), brickMat); }
    kit.box(hallG, [w - 1, 0.1, d - 1], 0, [0, 0.03, 0], { material: kit.mat(0x8a7a66) });
  }
  // sunbeams through the windows (S2) and a few that stop at the brick
  const beams = []; { const bm = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.32, depthWrite: false }); for (let k = 0; k < 5; k++) { const g = new THREE.BoxGeometry(1.3, 7, 0.5); g.translate(0, -3.5, 0); const m = new THREE.Mesh(g, bm); m.position.set(WXc - 8.8 + k * 4.4, 5.4, -HALL.d / 2 + 0.4); m.rotation.x = -0.65; m.visible = false; scene.add(m); beams.push(m); } }
  // naive glass box (S3–S4) + columns
  const gboxG = new THREE.Group(); gboxG.position.set(WXc, 0, 0); winterG.add(gboxG); gboxG.visible = false;
  { const { w, d } = HALL, h = 9.5; const gt = glassTex.clone(); gt.needsUpdate = true; gt.repeat.set(w / GU, h / GU);
    const gm = new THREE.MeshStandardMaterial({ map: gt, color: 0xf4fbff, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.25 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gm); b.position.y = h / 2; b.renderOrder = 2; gboxG.add(b);
    const E = []; for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) E.push({ p: [x, h / 2, z], s: [0.3, h, 0.3] });
    for (const y of [0.15, h]) { for (const z of [-d / 2, d / 2]) E.push({ p: [0, y, z], s: [w, 0.3, 0.3] }); for (const x of [-w / 2, w / 2]) E.push({ p: [x, y, 0], s: [0.3, 0.3, d] }); }
    instBoxes(gboxG, white, E); gboxG.userData.h = h; }
  const colMat = kit.mat(0x4a5058, { roughness: 0.5, metalness: 0.3 }); const cols = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1, 10), colMat); c.geometry.translate(0, 0.5, 0); c.position.set(WXc - 8.25 + i * 5.5, 0, -5 + j * 5); c.castShadow = true; c.visible = false; scene.add(c); cols.push({ c, i, j }); }
  // snowfall around the hook camera
  const SNOW_N = 2600, snowI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), kit.mat(0xffffff, { unique: true, emissive: 0x999999 }), SNOW_N);
  const snowD = []; { const rs = rng(111); for (let k = 0; k < SNOW_N; k++) snowD.push([WXc - 40 + rs() * 80, rs() * 16, -16 + rs() * 56, rs() * 6]); } snowI.frustumCulled = false; scene.add(snowI);
  // people in coats + a horse carriage passing (context, animated)
  const winterPeople = [0, 1, 2, 3, 4, 5].map(k => person(scene, [0, 0.04, 0], k, { hat: true }));
  const carriage = new THREE.Group(); scene.add(carriage);
  { kit.box(carriage, [3.0, 1.6, 1.7], 0x2a2a30, [0, 0.9, 0]); kit.box(carriage, [3.2, 0.2, 1.9], 0xf2f4f6, [0, 2.5, 0]); const wh = []; for (const [dx, dz] of [[1.1, 0.95], [-1.1, 0.95], [1.1, -0.95], [-1.1, -0.95]]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 5, 12), kit.mat(0x6a3020)); w.position.set(dx, 0.6, dz); carriage.add(w); wh.push(w); } carriage.userData.wh = wh;
    const horse = new THREE.Group(); horse.position.set(3.4, 0, 0); carriage.add(horse); kit.box(horse, [2.0, 0.9, 0.7], 0x5a3a26, [0, 1.3, 0]); const nk = kit.box(horse, [0.4, 1.1, 0.4], 0x5a3a26, [0.9, 1.6, 0]); nk.rotation.z = -0.5; kit.box(horse, [0.7, 0.35, 0.35], 0x5a3a26, [1.35, 2.5, 0]);
    const legs = []; for (const [dx, dz] of [[0.75, 0.22], [-0.75, 0.22], [0.75, -0.22], [-0.75, -0.22]]) { const p = new THREE.Group(); p.position.set(dx, 1.3, dz); horse.add(p); kit.box(p, [0.16, 1.3, 0.16], 0x3a2618, [0, -1.3, 0]); legs.push(p); } carriage.userData.legs = legs; }

  // ================= IRON WORKS + SLIPWAY SET (S5–S6) =================
  const SXc = 900;
  const worksG = new THREE.Group(); worksG.position.set(SXc, 0, 0); scene.add(worksG);
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), gravelMat); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.06; fl.receiveShadow = true; worksG.add(fl);
    const wt = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), waterMat); wt.rotation.x = -Math.PI / 2; wt.position.set(0, 0.02, -95); worksG.add(wt);
    // slipway with a ship's hull frame under construction (U-shaped ribs on a keel)
    kit.box(worksG, [26, 0.3, 11], 0, [27, 0, -3], { material: kit.mat(0x8a7a66) });
    // workshop shed frame + roof
    // roller bed
    for (let k = 0; k < 18; k++) kit.box(worksG, [0.4, 0.9, 2.4], 0, [-16 + k * 2, 0, 3], { material: iron });
    // furnace with glowing mouth
    kit.box(worksG, [5, 5, 5], 0, [-22, 0, 3], { material: brickMat });
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshStandardMaterial({ color: 0x331100, emissive: 0xff7a20, emissiveIntensity: 2 })); mouth.position.set(-19.45, 1.6, 3); mouth.rotation.y = Math.PI / 2; worksG.add(mouth);
    kit.box(worksG, [1.4, 10, 1.4], 0, [-23, 5, 2], { material: brickMat });
    // stacks of iron bars + barrels
    const bars = []; for (let k = 0; k < 40; k++) bars.push({ p: [-10 + (k % 10) * 0.35, 0.2 + Math.floor(k / 10) * 0.3, 8.2], s: [0.25, 0.25, 4], c: 0x4a4d52 }); instBoxes(worksG, kit.mat(0xffffff, { unique: true, metalness: 0.4 }), bars);
    // the curved bending template (a wooden former lying on the floor)
    const tpl = []; for (let k = 0; k <= 30; k++) { const a = k / 30 * Math.PI * 0.62 - 0.3; tpl.push({ p: [6 + Math.sin(a) * 6, 0.25, 8.5 - Math.cos(a) * 6 + 6], s: [0.7, 0.5, 0.5], ry: -a, c: 0x9a7448 }); } instBoxes(worksG, kit.mat(0xffffff, { unique: true }), tpl);
  }
  const rollers = []; for (let k = 0; k < 18; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 10), kit.mat(0x8e959c, { metalness: 0.6, roughness: 0.4 })); r.rotation.x = Math.PI / 2; r.position.set(SXc - 16 + k * 2, 1.12, 3); worksG.parent.add(r); rollers.push(r); }
  // the glowing beam: a chain of segments so it can bend
  const BEAM_N = 24, BEAM_L = 14;
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x5a3020, emissive: 0xff5a10, emissiveIntensity: 1.6, roughness: 0.5 });
  const beamSegs = []; for (let k = 0; k < BEAM_N; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(BEAM_L / BEAM_N + 0.04, 0.42, 0.24), beamMat); m.castShadow = true; scene.add(m); beamSegs.push(m); }
  const sparks = []; { const sm = new THREE.MeshBasicMaterial({ color: 0xffd060 }); for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), sm); scene.add(m); sparks.push({ m, ph: k / 40, vx: Math.cos(k * 2.4) * 2, vz: Math.sin(k * 2.4) * 2 }); } }
  // ship hull frame on the slipway: U ribs on a keel; flips into an upside-down hull (S6)
  const hullG = new THREE.Group(); hullG.position.set(SXc + 27, 1.9, -3); scene.add(hullG);
  const hullRibGeo = (() => { const pts = []; for (let k = 0; k <= 20; k++) { const a = Math.PI * (k / 20); pts.push(V3(0, -Math.sin(a) * 4.2 + 4.6, Math.cos(a) * 4.6)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.14, 6); })();
  const hullRibs = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(hullRibGeo, kit.mat(0x6a5040)); m.position.x = -10.5 + k * 3; m.castShadow = true; hullG.add(m); hullRibs.push(m); }
  kit.box(hullG, [22, 0.3, 0.3], 0, [0, 4.6, 4.6], { material: kit.mat(0x6a5040) }); kit.box(hullG, [22, 0.3, 0.3], 0, [0, 4.6, -4.6], { material: kit.mat(0x6a5040) }); kit.box(hullG, [22, 0.4, 0.4], 0, [0, 0.2, 0], { material: kit.mat(0x5a4030) });
  // standing greenhouse ribs (S6): wing-profile arches rising one after another
  const standRibs = []; for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.position.set(SXc + 16 + k * 2.6, 0, 12); scene.add(g); const a = new THREE.Mesh(ribW, white); const b = new THREE.Mesh(ribW, white); b.rotation.y = Math.PI; a.castShadow = b.castShadow = true; g.add(a, b); g.scale.setScalar(0.7); standRibs.push(g); }
  const workers = [0, 1, 2, 3].map(k => person(scene, [SXc - 12 + k * 6, 0.06, -2.2], k + 2, { hat: true }));

  // ================= GUS =================
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const unfoldWings = () => gusWings.forEach(w => w.scale.set(1, 1, 1));
  // magnifying glass held out in front
  const mag = new THREE.Group(); mag.position.set(1.15, 1.25, 0.25); gus.add(mag);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 20), kit.mat(0xc8a040, { metalness: 0.6, roughness: 0.3 })); ring.rotation.y = Math.PI / 2; mag.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); lens.rotation.y = Math.PI / 2; mag.add(lens);
    const h = kit.box(mag, [0.06, 0.45, 0.06], 0, [0, -0.5, 0], { material: wood }); h.rotation.x = 0.3; }
  const bLong = kit.bubble(scene, 'LONG LIFE!', [0, 0, 0], 0.42), bTold = kit.bubble(scene, 'Told you.', [0, 0, 0], 0.4), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bLong, bTold, bNext].forEach(b => (b.visible = false));
  const GG = V3(CY.x + 1.9 * 0.66, 0.08, CY.z - 1.9 * 0.75);     // Gus beside the cycad pot, on the path side
  const GF = V3(15, 0.04, 27.2);                    // final spot: terrace by the pond

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.62, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' }, GRN = { color: '#b8f5c0' };
  const UP = 1.05, LO = 0.62;
  H('TROPICAL PALMS', wJungle - 0.1, T0(1), LO, 1.0, 0, GRN);
  H('LONDON WINTER', wLondon - 0.1, T0(1), UP, 0.95, 0, BLUE);
  H('BRICK HALL', wBrick - 0.1, T0(2), LO, 1.1);
  H('NEEDS LIGHT', wLight - 0.1, T0(3), LO, 1.1, 0, GOLD);
  H('ALL GLASS', wGlass3 - 0.5, T0(4), LO, 1.15, 0, BLUE);
  H('TOO MANY COLUMNS', wColumns - 0.1, T0(5), LO, 0.85, 0, RED);
  H('RICHARD TURNER', wTurner - 0.2, wDeck - 0.1, UP, 0.85);
  H('IRON FOUNDER', wTurner, wDeck - 0.1, 0.7, 0.55);
  H('WROUGHT IRON DECK BEAMS', wDeck - 0.6, T0(6), LO, 0.72, 0, GOLD);
  H('BENT ON A TEMPLATE', wBend - 0.1, wHull - 0.2, LO, 0.8);
  H('UPSIDE-DOWN HULL', wHull - 0.2, T0(7), LO, 0.9, 0, GOLD);
  H('DECIMUS BURTON', wBurton - 0.1, T0(8), UP, 0.85);
  H('ARCHITECT', wBurton, T0(8), 0.7, 0.55);
  H('HARDLY ANY COLUMNS', wColumns7 - 0.6, T0(8), LO, 0.8, 0, GOLD);
  H('≈16,000 PANES', w16k - 0.1, T0(9), LO, 1.05, 0, GOLD);
  H('HAND-BLOWN', wPanes - 0.6, T0(9), UP, 0.8);
  H('SCORCH', wScorch - 0.1, wBlind - 0.1, LO, 1.2, 0, RED);
  H('NO BLINDS FIT', wBlind - 0.1, T0(10), LO, 0.9, 0, RED);
  H('COPPER OXIDE TINT', wGreen - 0.1, T0(11), LO, 0.85, 0, GRN);
  H('BOILERS BELOW', wBoilers - 0.1, wPipe - 0.1, LO, 0.95, 0, GOLD);
  H('HOT WATER PIPES', wPipe - 0.1, T0(12), LO, 0.9, 0, RED);
  H('SOOT', wSoot - 0.3, T0(13), LO, 1.3, 0, RED);
  H('≈150 M TUNNEL', w150 - 0.1, T0(14), LO, 1.0, 0, GOLD);
  H('CHIMNEY TOWER', wTower - 0.2, T0(14), UP, 0.85);
  H('PALM READING', wReading - 0.2, T0(15), UP, 0.85, 0, GOLD);
  H('AT KEW SINCE 1775', w1775 - 0.3, T0(16), UP, 0.78, 0, GOLD);
  H('GALLERY WALKWAY', wGallery - 0.1, T0(17), UP, 0.85, 0, GOLD);
  H('FINISHED 1848', w1848 - 0.1, w110 - 0.1, UP, 0.9, 0, GOLD);
  H('110 M LONG', w110 - 0.1, T0(18), UP, 1.0, 0, GOLD);
  H('RESTORED 1950s + 1980s', wRestored - 0.2, T0(18), LO, 0.72);
  H('PALM HOUSE · KEW', T0(TITLE) + 0.4, T0(LAST), UP, 0.82);
  H('London · built 1844–1848', T0(TITLE) + 0.9, T0(LAST), 0.74, 0.55);

  // ---------------- timeline ----------------
  let curSi = 0;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  on(t => {
    const si = sidx(t); curSi = si;
    const gold = prog(t, T0(TITLE) - 0.3, 1.6);
    setGolden(gold);
    hemi.intensity = si === 2 ? 0.55 : 1.5 - 0.5 * gold;
    sun.intensity = si === 2 ? 1.4 : 2.6;

    // --- winter set ---
    const winterOn = si <= 4;
    winterG.visible = winterOn; snowI.visible = winterOn && si !== 2;
    if (snowI.visible) { for (let k = 0; k < SNOW_N; k++) { const d = snowD[k]; const y = ((d[1] - t * 1.6) % 16 + 16) % 16; _p.set(d[0] + Math.sin(t * 0.9 + d[3]) * 0.8 - t * 0.6, y, d[2] + Math.cos(t * 0.7 + d[3]) * 0.4); _m.compose(_p, _q, _s.set(1, 1, 1)); snowI.setMatrixAt(k, _m); } snowI.instanceMatrix.needsUpdate = true; }
    // palms shiver in the cold, droop in the dark hall
    nPalms.forEach((P, k) => { const shiver = si === 0 ? 0.06 : si === 1 ? 0.03 : 0.01; const droop = si === 2 ? prog(t, T0(2) + 0.3, 2.5) * 0.55 : si >= 3 ? 0.1 : 0.12;
      P.p.fronds.forEach((f, j) => { f.rotation.z = f.userData.z0 - droop + Math.sin(t * 31 + j + k) * shiver; });
      P.snowCap.visible = si <= 1; P.g.rotation.z = si === 0 ? Math.sin(t * 27 + k) * 0.012 : 0; });
    // tall palm grows into the glass roof (S4)
    { const g = prog(t, wCrowd - 0.6, 0.8, ease.out); const bump = si === 4 && g >= 1 ? Math.abs(Math.sin((t - wCrowd - 0.2) * 9)) * Math.exp(-(t - wCrowd - 0.2) * 2.5) * 0.04 : 0; const sc = si === 4 ? lerp(1, 8.6 / 5.85, g) - bump : 1; heroPalm.p.g.scale.set(1, sc, 1); heroPalm.p.crown.scale.set(1, 1 / sc, 1); }
    // brick hall rises (S1), dim inside (S2), sinks away (S3)
    { let k = 0, dy = 0; if (si === 1) k = prog(t, wBuild - 0.3, 1.2, ease.out); else if (si === 2) k = 1; else if (si === 3) { k = 1; dy = -9 * prog(t, T0(3) + 0.1, 0.9, ease.in); }
      hallG.visible = si >= 1 && si <= 3 && dy > -8.9; hallWalls.scale.set(1, Math.max(0.001, k), 1); hallG.position.y = dy;
      const rk = si === 1 ? prog(t, wWindows - 0.5, 0.5, ease.out) : 1; hallG.userData.roof.position.y = HALL.h * k + (1 - rk) * 12; hallG.userData.roof.visible = rk > 0.01; }
    beams.forEach((b, k) => { b.visible = si === 2; if (b.visible) b.scale.y = lerp(0.85, 1, 0.5 + 0.5 * Math.sin(t * 2 + k)); });
    { const k = si === 3 ? popK(t, wMake - 0.1, 0.5) : si === 4 ? 1 : 0; gboxG.visible = k > 0.001; gboxG.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k)); }
    cols.forEach(({ c, i, j }) => { const k = si === 4 ? prog(t, wColumns - 0.4 + (i + j * 4) * 0.06, 0.35, ease.out) : 0; c.visible = k > 0.001; c.scale.set(1, Math.max(0.001, k * 9.5), 1); });
    winterPeople.forEach((p, k) => { const x = WXc - 30 + ((t * 1.4 * (k % 2 ? 1 : -1) + k * 11) % 60 + 60) % 60; p.position.set(x, 0.04, 13 + (k % 3) * 1.2 - 1.2); p.rotation.y = k % 2 ? 0 : Math.PI; p.userData.walk(t, true, 6); });
    { const x = WXc + 40 - ((t * 6) % 80); carriage.position.set(x, 0.04, 19); carriage.rotation.y = Math.PI; carriage.userData.wh.forEach(w => (w.rotation.z = t * 6)); carriage.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 9 + i * 1.7 + (i % 2) * Math.PI) * 0.5)); }

    // --- iron works set ---
    const worksOn = si === 5 || si === 6;
    worksG.visible = hullG.visible = worksOn; rollers.forEach(r => { r.visible = worksOn; r.rotation.y = t * 8; });
    standRibs.forEach((g, k) => { g.visible = worksOn; const kk = si === 6 ? prog(t, wStand - 0.3 + k * 0.12, 0.45, ease.back) : 0; g.rotation.x = 0; g.rotation.z = -(1 - kk) * Math.PI / 2; g.visible = worksOn && (si === 6); });
    workers.forEach((w, k) => { w.visible = worksOn; w.userData.walk(t, k % 2 === 0, 6); w.position.x = SXc - 12 + k * 6 + (k % 2 === 0 ? Math.sin(t * 0.8 + k) * 2 : 0); w.rotation.y = k % 2 ? Math.PI / 2 : 0; if (k % 2) w.userData.arms.forEach((a, i) => (a.rotation.z = Math.sin(t * 7 + i * Math.PI) * 0.9)); });
    // beam: slides along rollers (S5), then bends over the template (S6)
    { const vis = worksOn; const cool = si === 6 ? prog(t, wStand, 1.2) : 0; beamMat.emissiveIntensity = lerp(1.6, 0.25, cool);
      const slide = si === 5 ? lerp(-26, 2, ease.out(clamp((t - T0(5)) / (T0(6) - T0(5))))) : 2;
      const bend = si === 6 ? prog(t, wBend - 0.1, 0.9, ease.inOut) : 0;
      beamSegs.forEach((m, k) => { m.visible = vis; if (!vis) return; const f = k / (BEAM_N - 1) - 0.5, s = f * BEAM_L;
        const straight = V3(SXc + slide + s, 1.55, 3);
        // bent: an arc lifted onto the template (radius 6) around (SXc+6, 8.5+6-6 ...)
        const a = f * Math.PI * 0.62 + 0.0, R = 6; const bent = V3(SXc + 6 + Math.sin(a) * R, 0.75, 8.5 - Math.cos(a) * R + 6 - 0.0);
        m.position.copy(straight).lerp(bent, bend); m.rotation.set(0, -a * bend, 0); });
      sparks.forEach((p, k) => { p.m.visible = vis && (si === 5 || bend < 0.99); if (!p.m.visible) return; const u = (t * 1.3 + p.ph) % 1; const base = si === 5 ? V3(SXc - 19, 1.8, 3) : V3(SXc + 6, 1.0, 8.5); p.m.position.set(base.x + p.vx * u, base.y + 2.4 * u - 4 * u * u, base.z + p.vz * u); }); }
    // hull flips to show the same shape upside down (S6 "upside down")
    { const f = si === 6 ? prog(t, wHull - 0.2, 0.9, ease.inOut) : 0; hullG.rotation.x = f * Math.PI; hullG.position.y = 0.3 + Math.sin(f * Math.PI) * 3 + f * 8.9; }

    // --- main site ---
    const mainOn = si >= 7;
    houseG.visible = mainOn; ground.visible = true;
    // ribs: always on from S7. Glass: off in S7, pops in waves in S8
    bays.forEach((b, k) => {
      let a = 1, dy = 0;
      if (si === 7) a = 0;
      else if (si === 8) { const d = Math.abs(b.x) / 55; const k2 = prog(t, wCurves - 0.3 + d * 2.0 + (b.z > 0 ? 0 : 0.15), 0.35, ease.out); a = k2; dy = (1 - k2) * 2.5; }
      b.mesh.visible = a > 0.01; b.mat.opacity = a; b.mesh.position.y = dy;
      // tint: clear until S10 (wave by x), soot in S12
      let tint = si < 10 ? 0 : si === 10 ? prog(t, wGreen - 0.4 + (b.x + 55) / 110 * 1.4, 0.4) : 1;
      b.mat.color.copy(CLEAR).lerp(GREEN, tint * (si >= 17 ? 0.6 : 1));
      if (si === 12) { const sk = prog(t, wChimney12 + 0.2 + Math.hypot(b.x - 12, b.z - 22) * 0.06, 1.0); b.mat.color.lerp(SOOT, sk * 0.85); }
    });
    // S9–S10: sun rays scorch the big leaf; the blind drops and dangles uselessly; the green tint calms it
    { const on9 = si === 9 || si === 10; scorchG.visible = on9 || mainOn;
      const burn = si === 9 ? prog(t, wScorch - 0.3, 0.9) : si === 10 ? 1 - 0.7 * prog(t, wTint - 0.2, 1.2) : 0;
      heroLeafMat.color.setHex(0x4caa40).lerp(new THREE.Color(0x8a5a2a), burn);
      const soft = si === 10 ? prog(t, wGreen - 0.3, 1.0) : 0;
      rays.forEach(({ m, k }) => { m.visible = on9; if (!on9) return; const top = V3(LEAF.x + 3 + k * 0.5, 13, LEAF.z - 1 + (k % 3) * 0.8), tgt = V3(LEAF.x - 0.6 + (k % 3) * 0.6, LEAF.y + 0.4 + (k % 2) * 0.6, LEAF.z + 0.5 - k * 0.25); m.position.copy(top); m.lookAt(tgt); m.rotateX(-Math.PI / 2); m.scale.set(1, top.distanceTo(tgt), 1); });
      rayMat.opacity = 0.5 * (1 - soft * 0.75) * (0.85 + 0.15 * Math.sin(t * 9)); rayMat.color.setHex(soft > 0.5 ? 0xd8f0a0 : 0xffd860);
      burnP.forEach(p => { p.m.visible = si === 9 && burn > 0.3; if (!p.m.visible) return; const u = (t * 0.8 + p.ph) % 1; p.m.position.set(LEAF.x - 0.6 + Math.sin(p.ph * 20) * 0.6 + u * 0.3, LEAF.y + 1 + u * 2.4, LEAF.z + 0.4 + Math.cos(p.ph * 20) * 0.4); p.m.scale.setScalar(0.6 + u * 1.4); });
      const drop = si === 9 ? prog(t, wBlind - 0.35, 0.45, ease.out) : si === 10 ? 1 : 0; blind.visible = on9 && drop > 0.01; blind.userData.cloth.scale.y = Math.max(0.01, drop * 4.2); blind.userData.bar.position.y = -drop * 4.2; blind.rotation.x = drop * (0.25 * Math.sin(t * 5.5) + 0.1); blind.rotation.z = drop * 0.12 * Math.sin(t * 3.7); }
    lidG.visible = si !== 11; terrLid.visible = si !== 11; pitG.visible = si === 11 || si === 13;
    fireDoors.forEach((d, k) => (d.material.emissiveIntensity = 1.4 + Math.sin(t * 13 + k * 2) * 0.4));
    fireLight.intensity = si === 11 ? 30 + Math.sin(t * 11) * 6 : 0;
    { const hot = si === 11 ? prog(t, wPipe - 0.3, 1.0) : 0; pipeMat.emissiveIntensity = hot * (1.2 + Math.sin(t * 6) * 0.2); shimmer.forEach(s => { s.m.visible = si === 11 && hot > 0.05; if (!s.m.visible) return; const u = (t * 0.7 + s.ph) % 1; s.m.position.set(s.x, 0.2 + u * 5, s.z); s.m.scale.set(1, 1 - u, 1); s.m.rotation.y = t + s.ph; }); }
    stoker.userData.arms.forEach((a, i) => (a.rotation.z = -0.9 + Math.sin(t * 5) * 0.8 * (i ? 0.5 : 1)));
    nearChim.visible = si === 12;
    sootP.forEach(p => { p.m.visible = si === 12; if (!p.m.visible) return; const u = (t * 0.45 + p.ph) % 1; p.m.position.set(12 + p.ox * (0.3 + u) - u * 7, 7.6 + u * 6, 22 + p.oz * (0.3 + u) - u * 9); p.m.scale.setScalar(p.s * (0.4 + u * 1.6)); p.m.rotation.set(t + p.ph * 6, t * 0.7, 0); });
    // x-ray ground for the tunnel (S13)
    { const xr = si === 13; if (groundMat.transparent !== xr) { groundMat.transparent = xr; gravelMat.transparent = xr; groundMat.needsUpdate = true; gravelMat.needsUpdate = true; } groundMat.opacity = xr ? 0.3 : 1; gravelMat.opacity = xr ? 0.3 : 1; groundMat.depthWrite = !xr; gravelMat.depthWrite = !xr;
      under.visible = xr; tunnel.visible = xr; lidG.visible = lidG.visible && !xr;
      tunSmoke.forEach(p => { p.m.visible = xr; if (!xr) return; const u = (t * 0.22 + p.ph) % 1; p.m.position.copy(TUN_A).lerp(TUN_B, u); p.m.position.y += Math.sin(p.ph * 40 + t * 3) * 0.5; p.m.scale.setScalar(0.8 + Math.sin(p.ph * 30) * 0.3); });
      wagon.visible = xr; if (xr) { const u = 0.92 - ((t - T0(13)) * 0.04); wagon.position.copy(TUN_A).lerp(TUN_B, u); wagon.position.y = -4.3; wagon.lookAt(TUN_B.x, -4.3, TUN_B.z); } }
    towerSmoke.forEach(p => { p.m.visible = si >= 13 && si <= 13; if (!p.m.visible) return; const u = (t * 0.35 + p.ph) % 1; p.m.position.set(TOWER.x + 1.6 + p.ox * u * 2 + u * 6, TH + 1.2 + u * 14, TOWER.z + 1.6 + u * 3); p.m.scale.setScalar(p.s * (0.5 + u * 2.2)); p.m.rotation.set(t + p.ph * 5, t, 0); });
    scaffG.visible = si === 17 && ((t > wRestored - 0.1 && t < wRestored + 0.45) || (t > wTwice - 0.05 && t < wTwice + 0.6));
    // people
    galleryPeople.forEach((p, k) => { p.visible = mainOn; const L = 2 * LC + 2; const s = (((t * 0.9 + k * 4.2) % L) + L) % L - L / 2; p.position.set(s * (k < 2 ? 1 : -1), GY + 0.08, (GR + (k % 2 ? 0.3 : -0.2))); p.rotation.y = k < 2 ? 0 : Math.PI; p.userData.walk(t, true, 6); });
    floorPeople.forEach((p, k) => { p.visible = mainOn; const L = 80; const s = (((t * 1.1 + k * 17) % L) + L) % L - L / 2; p.position.set(s * (k % 2 ? 1 : -1), 0.08, (k % 2 ? 0.5 : -0.5)); p.rotation.y = k % 2 ? 0 : Math.PI; p.userData.walk(t, true, 6); });
    terracePeople.forEach((p, k) => { p.visible = mainOn; const L = 130; const s = (((t * 1.2 + k * 19) % L) + L) % L - L / 2; p.position.set(s * (k % 2 ? 1 : -1), 0.03, 20.5 + (k % 3) * 1.6); p.rotation.y = k % 2 ? 0 : Math.PI; p.userData.walk(t, true, 6); });
    gardener.visible = mainOn; gardener.userData.walk(t, false); if (si === 15) { gardener.userData.arms[1].rotation.z = -0.9 + Math.sin(t * 2) * 0.1; }
    // cycad frond lowers toward Gus while he reads it
    { const k = si === 14 || si === 15 ? prog(t, T0(14), 0.8) : 0; readFrond.rotation.z = lerp(0.5, -0.4, k); }

    // --- Gus ---
    gus.visible = si === 14 || si === 15 || si === LAST;
    mag.visible = si === 14 || si === 15;
    if (si === 14 || si === 15) {
      foldWings();
      const hop = si === 14 ? prog(t, T0(14) - 0.05, 0.5, ease.out) : 1;
      gus.position.set(GG.x, GG.y + Math.sin(hop * Math.PI) * 0.4, GG.z);
      // face the frond (toward the cycad) and nod on "right"
      const nod = si === 15 && t > wRight - 0.1 && t < wRight + 1.0 ? Math.sin((t - wRight) * 14) * 0.12 : 0;
      const scan = si === 14 ? Math.sin(t * 3.2) * 0.25 : 0;
      gus.rotation.set(0, -1.45 + scan * 0.3, nod);
      mag.position.set(1.15, 1.25 + Math.sin(t * 2.6) * 0.06, 0.25 + scan * 0.4);
      gus.scale.setScalar(GS * (si === 15 ? 1 + 0.06 * prog(t, wRight, 0.3) : 1));
    } else if (si === LAST) {
      gus.scale.setScalar(GS);
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z - (1 - k) * 2.5);
      const aCam = lerp(-0.75, 0.75, clamp((t - T0(LAST)) / (END - T0(LAST))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.5 + Math.sin(t * 2.0) * 0.06, 0);
      unfoldWings(); gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bLong, curSi === 14 && t > wPredicts - 0.15 ? popK(t, wPredicts - 0.15, 0.25) : 0);
    bLong.position.copy(gus.position).addScaledVector(_u, 0.95).addScaledVector(_r, 0.25);
    kit.popScale(bTold, curSi === 15 && t > wKew - 0.3 ? popK(t, wKew - 0.3, 0.25) : 0);
    bTold.position.copy(gus.position).addScaledVector(_u, 0.95).addScaledVector(_r, 0.25);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.022 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A + Math.sin(t * 6.3) * A * 0.3, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6 + Math.sin(t * 7.1) * A * 0.2, r.pos[2] + Math.cos(t * 1.6) * A + Math.cos(t * 5.7) * A * 0.3], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const E = ease;
  // S0 hook: fast low sweep along the snowy walk, through the falling snow, ending close on the shivering palms
  dir.follow(0, (t, u) => ({ pos: seg([WXc + 34, 1.3, 15], [WXc + 3.5, 2.6, 7.5], E.out(u)), look: seg([WXc + 14, 2.0, 6], [WXc - 1.5, 3.8, 0], E.out(u)) }));
  // S1: outside, the brick hall walls rise around the palms
  dir.follow(T0(1), (t, u) => { const a = lerp(0.35, -0.25, u), R = lerp(30, 24, u); return { pos: [WXc + Math.sin(a) * R, lerp(5, 9, u), Math.cos(a) * R], look: [WXc, 3.2, 0] }; });
  // S2: inside the dim hall, past drooping fronds
  dir.follow(T0(2), (t, u) => ({ pos: seg([WXc + 8.5, 1.6, 5.5], [WXc + 2.5, 2.8, 4.2], E.linear(u)), look: seg([WXc - 2, 3.6, -3], [WXc - 3, 5.0, -6], E.linear(u)) }));
  // S3–S4: glass box pops up, columns sprout, a palm hits the roof
  dir.follow(T0(3), (t, u) => { const k = (t - T0(3)) / (T0(5) - T0(3)); const a = lerp(0.9, 0.15, k), R = lerp(26, 17, k); return { pos: [WXc + Math.sin(a) * R, lerp(4, 7.5, k), Math.cos(a) * R], look: [WXc, lerp(3.5, 6.5, k), 0] }; });
  // S5: low along the roller bed following the glowing beam, hull frame behind
  dir.follow(T0(5), (t, u) => ({ pos: seg([SXc - 21, 2.0, 6.2], [SXc + 1, 2.6, 7.0], E.out(u)), look: seg([SXc - 10, 1.4, 2.6], [SXc + 12, 1.8, 0], E.out(u)) }));
  // S6: the bend, then the ribs stand up and the hull flips
  dir.follow(T0(6), (t, u) => ({ pos: seg([SXc + 2, 6.5, 24], [SXc + 30, 9, 40], E.inOut(u)), look: seg([SXc + 6, 0.8, 11], [SXc + 25, 4.5, 4], E.inOut(u)) }));
  // S7: inside a wing under the bare arching ribs
  dir.follow(T0(7), (t, u) => ({ pos: seg([38, 1.8, -2.0], [21, 3.6, 1.5], E.linear(u)), look: seg([22, 6.5, 0], [6, 8.5, 0], E.linear(u)) }));
  // S8: outside along the south facade as panes pop on in waves
  dir.follow(T0(8), (t, u) => ({ pos: seg([52, 4, 26], [8, 8, 34], E.inOut(u)), look: seg([30, 5, 0], [-6, 8, 0], E.inOut(u)) }));
  // S9–S10: close on a leaf under the glass (scorch), then rising as the tint washes over
  dir.follow(T0(9), (t, u) => { const k = (t - T0(9)) / (T0(11) - T0(9)); return { pos: seg([LEAF.x + 3.2, 3.6, LEAF.z + 3.6], [LEAF.x + 9, 3.2, 3.2], E.inOut(k)), look: seg([LEAF.x, 5.0, LEAF.z], [LEAF.x - 6, 8.5, -2], E.inOut(k)) }; });
  // S11: cutaway down into the basement, rising as the pipes heat
  dir.follow(T0(11), (t, u) => ({ pos: seg([5, 15, 33], [-3, 12, 29], E.inOut(u)), look: seg([0, -5, 18.5], [-1, -1.5, 11], E.inOut(u)) }));
  // S12: next to the near chimney, smoke smearing the glass
  dir.follow(T0(12), (t, u) => ({ pos: seg([24, 3, 34], [20, 8, 29], E.inOut(u)), look: seg([10, 6, 16], [4, 9, 10], E.inOut(u)) }));
  // S13: x-ray flight along the smoke tunnel to the chimney tower
  dir.follow(T0(13), (t, u) => { const k = E.inOut(u); const p = V3(-8, 10, -6).lerp(V3(-72, 16, -86), k); const l = V3(-30, -3, -24).lerp(V3(TOWER.x, 14, TOWER.z), E.inOut(clamp(u * 1.2))); return { pos: [p.x + 8, p.y, p.z + 4], look: [l.x, l.y, l.z] }; });
  // S14–S15: Gus and the cycad, close
  dir.follow(T0(14), (t, u) => { const k = (t - T0(14)) / (T0(16) - T0(14)); const a = lerp(1.0, 0.5, k), R = lerp(3.4, 2.6, k); const c = V3(GG.x - 0.35, 0.75, GG.z + 0.4); return { pos: [c.x + Math.sin(a) * R, lerp(1.3, 1.0, k), c.z + Math.cos(a) * R], look: [c.x, lerp(1.1, 0.95, k), c.z] }; }, 0.6);
  // S16: along the gallery among the palm tops
  dir.follow(T0(16), (t, u) => ({ pos: seg([LC + 5, GY + 1.75, -GR - 0.1], [-LC + 1, GY + 1.75, -GR + 0.1], E.linear(u)), look: seg([-4, GY + 0.6, -5.5], [-LC - 8, GY + 0.2, -1.5], E.linear(u)) }));
  // S17: high orbit along the full length
  dir.follow(T0(17), (t, u) => { const a = lerp(0.95, 0.25, u), R = lerp(120, 104, u); return { pos: [Math.sin(a) * R, lerp(55, 42, u), Math.cos(a) * R], look: [0, 6, 0] }; });
  // TITLE: golden-hour hero across the pond
  dir.follow(T0(TITLE), (t, u) => ({ pos: seg([-36, 5, 52], [-6, 10, 44], E.inOut(u)), look: seg([0, 7, 0], [0, 9, 0], E.inOut(u)) }));
  // LAST: Gus on the terrace by the pond, camera gliding alongside at a constant distance
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = lerp(-0.75, 0.75, u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.66) };
  }, 0.75);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wJungle, wWinter, wBrick, wLight, wGlass3, wColumns, wTwist, wTurner, wDeck, wTemplate, wHull, wBurton, wRibs, w16k, wScorch, wGreen, wBoilers, wPipe, wSoot, w150, wTower, wPredicts, w1775, wGallery, w1848, w110, wTwice, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wBuild, type: 'thud' }, { t: wMake, type: 'pop' }, { t: wColumns, type: 'thud' }, { t: wCrowd, type: 'thud' }, { t: wBend, type: 'thud' }, { t: wHull, type: 'thud' }, { t: wPredicts, type: 'pop' }, { t: wKew, type: 'pop' }, { t: wRestored, type: 'thud' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });
  [0, 1, 2].forEach(i => sfx.push({ t: w16k + i * 0.35, type: 'pop' }));

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

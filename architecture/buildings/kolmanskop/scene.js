// Kolmanskop — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. The town sits at the origin: a main street along x (z = 0) with a
// tram line, pastel stone houses in rows either side, hospital (west end), ice factory + hall (east end).
// Railway along z = 60 (hook). Detached sets: tent camp x = -200, harbour + sea z = -700,
// two pastel rooms (butter, sand flood, Gus finale) x = 300, X-ray room x = -300, hall interior x = -300 z = 90.
import { withFollow, hudPlace, aimAt, soldier, instBoxes, sandTexture, stuccoTexture, wallpaperTexture, tinTexture, glintTexture, dinoTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110 }); sun.shadow.camera.updateProjectionMatrix();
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
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  const LAST = S.length - 1, TITLE = S.length - 2;

  // ---------------- key word times ----------------
  const wDiam = wAt(/diamond/i, 0, 2.6), wSand0 = wAt(/sand/i, 0, 3.8);
  const wYear = wAt(/1908|nineteen/i, 1, 0.3), wWorker = wAt(/worker/i, 1, 1.4), wStone = wAt(/stone/i, 1, 2.6), wTracks = wAt(/tracks/i, 1, 3.4);
  const wTents = wAt(/tents/i, 2, 1.2), wShacks = wAt(/shacks/i, 2, 2.0), wDunes2 = wAt(/dunes/i, 2, 3.0);
  const wWind = wAt(/wind/i, 3, 1.0), wBlast = wAt(/sandblast/i, 3, 1.5), wDunes3 = wAt(/dunes/i, 3, 3.0), wCrawl = wAt(/crawl/i, 3, 3.8);
  const wStone4 = wAt(/stone/i, 4, 1.2), wWalls = wAt(/walls/i, 4, 2.2), wVer = wAt(/veranda/i, 4, 3.2), wRows = wAt(/rows/i, 4, 4.2);
  const wDrop = wAt(/drop/i, 5, 1.6), wWater = wAt(/water/i, 5, 2.4);
  const wShip = wAt(/ship/i, 6, 0.4), wK = wAt(/1|thousand/i, 6, 1.4), wCape = wAt(/cape/i, 6, 2.6), wRail = wAt(/rail/i, 6, 4.2);
  const wHeat = wAt(/heat/i, 7, 0.9), wButter = wAt(/butter/i, 7, 1.4), wMilk = wAt(/milk/i, 7, 2.2), wLunch = wAt(/lunch/i, 7, 3.0);
  const wIce = wAt(/ice/i, 8, 1.0), wFree = wAt(/free/i, 8, 2.4), wDay = wAt(/day/i, 8, 3.2);
  const wTwist = wAt(/twist/i, 9, 0.5), wHosp = wAt(/hospital/i, 9, 2.2), wX = wAt(/x/i, 9, 3.6), wAfrica = wAt(/africa/i, 9, 4.8);
  const wGus = wAt(/gus/i, 10, 0.1), wGx = wAt(/x/i, 10, 1.2), wScreen = wAt(/screen/i, 10, 2.0), wDino = wAt(/dinosaur/i, 10, 3.0);
  const wHall = wAt(/hall|haul/i, 11, 1.6), wStage = wAt(/stage/i, 11, 2.2), wBallr = wAt(/ballroom/i, 11, 2.8), wBowl = wAt(/bowling/i, 11, 3.4);
  const wPeak = wAt(/peak/i, 12, 0.4), w1920 = wAt(/1920|nineteen/i, 12, 1.2), wThou = wAt(/1|thousand/i, 12, 2.2), wTram = wAt(/tram/i, 12, 4.4);
  const w1928 = wAt(/1928|nineteen/i, 13, 0.4), wBig = wAt(/bigger|diamond/i, 13, 1.4), w270 = wAt(/270|two/i, 13, 2.6), wSouth = wAt(/south/i, 13, 4.2);
  const wFam = wAt(/famil/i, 14, 0.2), wPack = wAt(/pack/i, 14, 0.8), w1956 = wAt(/1956|nineteen/i, 14, 2.4), wEmpty = wAt(/empty/i, 14, 3.4);
  const wWalk = wAt(/walks/i, 15, 1.4), wPour = wAt(/pours/i, 15, 2.4), wDoor = wAt(/doorway/i, 15, 3.2), wPastel = wAt(/pastel/i, 15, 4.2);

  // ---------------- materials ----------------
  const sandTex = sandTexture(); sandTex.repeat.set(1 / 2, 1 / 2);
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xfff2e0, roughness: 1 });
  const duneMat = kit.mat(0xe9c48e, { unique: true, roughness: 1, flatShading: true });
  const stTex = stuccoTexture(); stTex.repeat.set(0.35, 0.35);
  const stucco = c => new THREE.MeshStandardMaterial({ map: stTex, color: c, roughness: 0.95 });
  const PASTEL = [0xf6c9c4, 0xbfe3cf, 0xf6e6a4, 0xc3d9f0, 0xf7d3ac, 0xe8dff0];
  const houseMats = PASTEL.map(stucco);
  const roofMats = [kit.mat(0x8a5446), kit.mat(0x6b6f7a), kit.mat(0x9a6a4e)];
  const trim = kit.mat(0xf8f4ec), dark = kit.mat(0x2a2420, { roughness: 0.6 }), glassM = kit.mat(0x5a7f99, { roughness: 0.3, metalness: 0.2 });
  const wood = kit.mat(0x7a5634), woodDark = kit.mat(0x4e3524), steel = kit.mat(0x6a6e74, { metalness: 0.4, roughness: 0.5 });
  const tinTex = tinTexture(); const tinMat = new THREE.MeshStandardMaterial({ map: tinTex, color: 0xffffff, roughness: 0.6, metalness: 0.3 });
  const canvasM = kit.mat(0xf1e8d4, { roughness: 1 });
  const iceMat = kit.mat(0xcff2ff, { unique: true, roughness: 0.15, metalness: 0.05, emissive: 0x4a8aa0, emissiveIntensity: 0.25, transparent: true, opacity: 0.9 });
  const glintTex = glintTexture();
  const gableGeo = (w, d, h) => { const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.25, 0); s.lineTo(d / 2 + 0.25, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.5, bevelEnabled: false }); g.translate(0, 0, -(w + 0.5) / 2); g.rotateY(Math.PI / 2); return g; };

  // ---------------- ground + dunes ----------------
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), sandMat); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); }
  const duneGeo = new THREE.SphereGeometry(1, 16, 8, 0, 6.283, 0, Math.PI / 2);
  const dunes = [];
  { const rd = rng(29);
    const avoid = [[0, 0, 85], [-200, 0, 26], [300, 0, 16], [-300, 0, 14], [-300, 90, 22], [0, -700, 120], [0, 55, 30]];
    for (let k = 0; k < 340; k++) { const a = rd() * 6.283, r = 90 + Math.pow(rd(), 0.7) * 900; const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar + 20)) continue; if (z < -600) continue;
      dunes.push([x, z, 14 + rd() * 40, 4 + rd() * 12, rd() * 6]); }
    // a few dunes close around the sets so windows and backgrounds are never empty
    for (const [cx, cz] of [[300, 0], [-200, 0], [-300, 0]]) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + 0.3; dunes.push([cx + Math.cos(a) * (40 + k * 3), cz + Math.sin(a) * (40 + k * 3), 18 + (k % 3) * 6, 5 + (k % 4) * 2, k]); }
    const im = new THREE.InstancedMesh(duneGeo, duneMat, dunes.length), o = new THREE.Object3D();
    dunes.forEach(([x, z, s, h, ry], i) => { o.position.set(x, -0.5, z); o.scale.set(s, h, s * 0.55); o.rotation.y = ry; o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.receiveShadow = true; im.castShadow = false; scene.add(im); }
  // pebbles near the hook track (high-frequency detail for the low skim)
  { const pl = [], rp = rng(5);
    for (let k = 0; k < 11000; k++) { const near = k < 8000; const x = near ? -105 + rp() * 130 : -110 + rp() * 220, z = near ? 49 + rp() * 9.5 : 36 + rp() * 22; const s = 0.025 + rp() * rp() * (near ? 0.16 : 0.3); pl.push({ p: [x, s * 0.25, z], s: [s * 1.4, s * 0.7, s], ry: rp() * 6, c: [0x9a7048, 0x6a5040, 0xe8d0a8, 0xb08860][k % 4] }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true, flatShading: true }), pl, false); }

  // ---------------- railway (z = 60) + train ----------------
  const RZ = 60;
  { const sl = []; for (let x = -400; x <= 400; x += 1.1) sl.push({ p: [x, 0.08, RZ], s: [0.25, 0.14, 2.4], c: 0x6a4a32 });
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), sl, false);
    for (const s of [-0.72, 0.72]) kit.box(scene, [800, 0.12, 0.1], 0, [0, 0.16, RZ + s], { material: steel });
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(800, 3.6), kit.mat(0xa08a70)); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.03, RZ); bed.receiveShadow = true; scene.add(bed); }
  function makeTrain(nWag = 4, tank = false) {
    const g = new THREE.Group(); scene.add(g); const wheels = [];
    const wheel = (p, x, z, r = 0.45) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 12), kit.mat(0x8a2a22)); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); p.add(w); wheels.push(w); kit.box(w, [r * 1.6, 0.16, 0.08], 0x222222, [0, 0, 0], { center: true }); };
    // locomotive faces +x
    const loco = new THREE.Group(); g.add(loco);
    kit.box(loco, [6, 0.4, 2.2], 0x222222, [0, 0.7, 0]);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.8, 14), kit.mat(0x1d1f24, { metalness: 0.4, roughness: 0.4 })); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.9, 1.95, 0); boiler.castShadow = true; loco.add(boiler);
    kit.box(loco, [0.1, 0.5, 1.8], 0xb88a2a, [2.85, 1.7, 0]);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 1.1, 10), kit.mat(0x1d1f24)); stack.position.set(2.2, 3.2, 0); loco.add(stack);
    kit.box(loco, [1.9, 2.4, 2.2], 0x2c3a2e, [-1.9, 0.9, 0]); kit.box(loco, [2.1, 0.15, 2.4], 0x1a1a1a, [-1.9, 3.3, 0]);
    kit.box(loco, [0.05, 0.6, 0.9], 0xe8d9a0, [-0.92, 2.3, 0]);
    for (const x of [-2, -0.4, 1.2, 2.4]) for (const z of [-0.95, 0.95]) wheel(loco, x, z, x > 2 ? 0.35 : 0.5);
    for (let k = 0; k < nWag; k++) {
      const w = new THREE.Group(); w.position.x = -7.5 - k * 6.3; g.add(w);
      kit.box(w, [5.6, 0.3, 2.2], 0x2a2a2a, [0, 0.7, 0]);
      if (tank) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 5.2, 14), kit.mat(0x5c7d92, { metalness: 0.3 })); c.rotation.z = Math.PI / 2; c.position.y = 1.95; c.castShadow = true; w.add(c); kit.box(w, [0.4, 0.3, 0.4], 0x333333, [0, 3.0, 0]); }
      else { kit.box(w, [5.4, 1.6, 2.1], [0x7a4a32, 0x5e6a50, 0x6a5a48][k % 3], [0, 0.85, 0]); for (let s = -2; s <= 2; s++) kit.box(w, [0.1, 1.5, 2.15], 0x3a2a20, [s * 1.05, 0.9, 0]); }
      for (const x of [-1.9, 1.9]) for (const z of [-0.95, 0.95]) wheel(w, x, z, 0.4);
    }
    g.userData.wheels = wheels; g.userData.stack = stack;
    return g;
  }
  const train = makeTrain(10);
  const smoke = []; { const sm = kit.mat(0xe8e4dc, { unique: true, transparent: true, opacity: 0.8, flatShading: true }); for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), sm); scene.add(m); smoke.push(m); } }
  const puffs = (src, t, list, rise = 1) => { list.forEach((m, k) => { const ph = ((t * 0.9 + k / list.length) % 1); m.position.set(src.x - ph * 6 * (rise > 0 ? 1 : 0), src.y + ph * 5 * rise, src.z + Math.sin(k * 3) * ph); m.scale.setScalar(0.4 + ph * 2.2); m.rotation.set(k, t, 0); }); };

  // ---------------- people ----------------
  const CLOTH = [0x2e3440, 0xf4efe4, 0x5a4636, 0x3e5a7a, 0x8a3a34, 0x6a6a5a, 0xe6dcc6, 0x44506a];
  const SKIN = [0xe2b48e, 0x8a5a3a, 0xd9a77a, 0x5e3e2a, 0xc89a72];
  const person = (parent, p, n, opts = {}) => {
    const w = soldier(kit, parent, p, CLOTH[n % CLOTH.length], n * 0.9, { hat: false, pants: CLOTH[(n + 3) % CLOTH.length], skin: SKIN[n % SKIN.length], ...opts });
    const ud = w.userData;
    if (n % 3 === 0) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 10), kit.mat(0x2a2420)); h.position.y = 1.72; ud.body.add(h); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 12), kit.mat(0x2a2420)); b.position.y = 1.64; ud.body.add(b); }
    else if (n % 3 === 1) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 14), kit.mat(0xf2e6c8)); h.position.y = 1.68; ud.body.add(h); }
    return w;
  };
  const resetPose = ud => { ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.legs.forEach(l => l.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0); ud.body.position.y = 0; };
  const suitcase = (p) => { const s = kit.box(p.userData.arms[0], [0.5, 0.38, 0.16], 0x7a4a2a, [0, -0.85, 0]); return s; };

  // ---------------- diamonds on the sand (hook) ----------------
  const diamonds = [];
  { const dg = new THREE.OctahedronGeometry(0.09, 0), dm = kit.mat(0xeefaff, { unique: true, metalness: 0.6, roughness: 0.05, emissive: 0x9fdfff, emissiveIntensity: 0.9 }), rd = rng(77);
    for (let k = 0; k < 160; k++) { const m = new THREE.Mesh(dg, dm); m.position.set(-100 + rd() * 200, 0.07, 38 + rd() * 19); m.rotation.set(rd() * 3, rd() * 3, 0); scene.add(m);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, transparent: true, depthWrite: false, fog: false })); gl.position.copy(m.position).y += 0.1; scene.add(gl); diamonds.push({ m, gl, ph: rd() * 6.283, sp: 2 + rd() * 3 }); } }
  const XW = 18, worker = person(scene, [XW, 0, 55.6], 2); worker.rotation.y = Math.PI * 0.75;
  { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 10), kit.mat(0x3a4a6a)); cap.position.y = 1.7; worker.userData.body.add(cap); }
  const shovel = kit.box(worker.userData.arms[1], [0.06, 1.3, 0.06], 0, [0, -1.0, 0], { material: wood });
  const handStone = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), kit.mat(0xffffff, { unique: true, emissive: 0xbfefff, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.05 })); handStone.position.set(0, -0.62, 0); worker.userData.arms[0].add(handStone);
  const handGlint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, transparent: true, depthWrite: false, fog: false })); scene.add(handGlint);

  // ---------------- tent camp (x = -200) ----------------
  const CX = -200;
  const campG = new THREE.Group(); campG.position.set(CX, 0, 0); scene.add(campG);
  const tents = [], shacks = [], tarps = [];
  { const rc = rng(9);
    for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.position.set(-12 + (k % 3) * 9 + rc() * 3, 0, -9 + Math.floor(k / 3) * 8 + rc() * 2); g.rotation.y = rc() * 0.8 - 0.4; campG.add(g);
      const r = new THREE.Mesh(gableGeo(3.2, 2.6, 1.8), canvasM); r.castShadow = true; g.add(r); kit.box(g, [0.05, 1.3, 0.7], 0x3a2a20, [1.68, 0, 0]);
      kit.box(g, [3.6, 0.06, 0.06], 0x6a4a2c, [0, 1.62, 0]); tents.push({ g, k, ord: k * 0.11 }); }
    for (let k = 0; k < 5; k++) { const g = new THREE.Group(); g.position.set(-16 + k * 8, 0, 10 + rc() * 3); g.rotation.y = rc() * 0.5; campG.add(g);
      kit.box(g, [3.2, 2.2, 2.6], 0, [0, 0, 0], { material: tinMat }); const roof = kit.box(g, [3.6, 0.08, 3.0], 0, [0, 2.3, 0], { material: tinMat }); roof.rotation.z = 0.12;
      kit.box(g, [0.05, 1.6, 0.8], 0x3a2a20, [1.62, 0, 0.3]);
      const sheet = new THREE.Group(); sheet.position.set(0, 2.35, 0); g.add(sheet); kit.box(sheet, [1.6, 0.05, 1.4], 0, [0, 0, 0], { material: tinMat, center: true }); tarps.push({ sheet, g, k });
      shacks.push({ g, k, ord: 0.5 + k * 0.15 }); }
  }
  const crawlers = [0, 1, 2, 3].map(k => { const p = person(campG, [-6 + k * 4, 0, 4 + (k % 2) * 2], k + 3); p.rotation.y = k; return p; });
  const oxWagon = new THREE.Group(); campG.add(oxWagon); oxWagon.position.set(14, 0, -2); oxWagon.rotation.y = -0.4;
  { kit.box(oxWagon, [3.6, 0.8, 1.6], 0, [0, 0.8, 0], { material: wood }); for (const x of [-1.2, 1.2]) for (const z of [-0.9, 0.9]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.08, 6, 14), woodDark); w.position.set(x, 0.6, z); oxWagon.add(w); }
    const cov = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 3.4, 12, 1, true, 0, Math.PI), canvasM); cov.rotation.z = Math.PI / 2; cov.rotation.y = Math.PI / 2; cov.rotation.set(0, 0, Math.PI / 2); cov.position.y = 1.6; oxWagon.add(cov); }
  // the advancing dune (S3)
  const bigDune = new THREE.Mesh(duneGeo, kit.mat(0xd49a5a, { unique: true, roughness: 1, flatShading: true })); bigDune.scale.set(26, 9, 30); bigDune.castShadow = true; bigDune.receiveShadow = true; scene.add(bigDune);
  const streamers = []; { const sm = kit.mat(0xf0d6a6, { unique: true, transparent: true, opacity: 0.7 }), rs = rng(19); for (let k = 0; k < 260; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.05), sm); scene.add(m); streamers.push({ m, x: rs(), y: rs(), z: rs(), sp: 0.6 + rs() * 0.8, len: 0.6 + rs() * 1.6 }); } }

  // ---------------- the town ----------------
  const houses = [];
  function makeHouse(x, z, ry, n, { w = 7, d = 6, h = 3.8, big = false } = {}) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const wm = houseMats[n % houseMats.length];
    kit.box(body, [w, h, d], 0, [0, 0, 0], { material: wm });
    kit.box(body, [w + 0.1, 0.5, d + 0.1], 0, [0, 0, 0], { material: stucco(0xb8a48a) });
    const roof = new THREE.Mesh(gableGeo(w, d, big ? 2.6 : 2.0), roofMats[n % roofMats.length]); roof.position.y = h; roof.castShadow = true; body.add(roof);
    const ch = kit.box(body, [0.6, 1.6, 0.6], 0, [w * 0.25, h + 0.8, -d * 0.15], { material: wm });
    // front (+z): door, windows with white frames, veranda
    kit.box(body, [1.1, 2.2, 0.08], 0, [0, 0.0, d / 2 + 0.02], { material: woodDark });
    for (const sx of [-1, 1]) { const wx = sx * w * 0.3; kit.box(body, [1.2, 1.4, 0.08], 0, [wx, 1.1, d / 2 + 0.03], { material: trim }); kit.box(body, [0.95, 1.15, 0.1], 0, [wx, 1.22, d / 2 + 0.04], { material: glassM }); kit.box(body, [0.06, 1.15, 0.12], 0, [wx, 1.22, d / 2 + 0.05], { material: trim }); }
    for (const sz of [-1, 1]) { kit.box(body, [0.08, 1.3, 1.1], 0, [sz * (w / 2 + 0.03), 1.2, 0], { material: trim }); kit.box(body, [0.1, 1.05, 0.85], 0, [sz * (w / 2 + 0.04), 1.32, 0], { material: glassM }); }
    const ver = new THREE.Group(); ver.position.set(0, 0, d / 2); body.add(ver);
    kit.box(ver, [w, 0.14, 2.0], 0, [0, 2.75, 1.0], { material: trim });
    for (const px of [-w / 2 + 0.2, -w / 6, w / 6, w / 2 - 0.2]) kit.box(ver, [0.14, 2.75, 0.14], 0, [px, 0, 1.9], { material: trim });
    kit.box(ver, [w, 0.12, 2.0], 0, [0, 0, 1.0], { material: kit.mat(0xb89a78) });
    for (let k = 0; k < 9; k++) kit.box(ver, [0.05, 0.7, 0.05], 0, [-w / 2 + 0.4 + k * (w - 0.8) / 8, 0.12, 1.9], { material: trim });
    // the door leaf (swings when the town empties)
    const doorP = new THREE.Group(); doorP.position.set(-0.55, 0, d / 2 + 0.1); body.add(doorP); kit.box(doorP, [1.05, 2.15, 0.06], 0, [0.52, 0, 0], { material: kit.mat([0x6a8a6a, 0x8a5a4a, 0x5a6a8a][n % 3]) });
    // sand drifts (S14+): wedges against the walls
    const drifts = []; for (const [dx, dz, s] of [[-w / 2 - 0.5, 0.5, 4], [w / 2 + 0.6, -0.8, 4.5], [0.5, d / 2 + 2.4, 5], [-1.5, -d / 2 - 0.8, 4.2]]) { const m = new THREE.Mesh(duneGeo, duneMat); m.position.set(dx, 0, dz); m.userData.s = s; m.castShadow = false; m.receiveShadow = true; g.add(m); drifts.push(m); }
    const hs = { g, body, doorP, drifts, x, z, ry, n, ord: 0 };
    houses.push(hs); return hs;
  }
  const XS = [-36, -24, -12, 0, 12, 24, 36];
  XS.forEach((x, i) => { makeHouse(x, -11, 0, i).ord = i * 0.08; makeHouse(x + 2, 11, Math.PI, i + 3).ord = 0.04 + i * 0.08; });
  [-30, -18, -6, 6, 18, 30].forEach((x, i) => { makeHouse(x, -28, 0, i + 1, { w: 7.5, h: 4.2 }).ord = 0.6 + i * 0.08; makeHouse(x, 28, Math.PI, i + 4, { w: 7.5, h: 4.2 }).ord = 0.64 + i * 0.08; });
  // mansions up the slope (north)
  [-22, 0, 22].forEach((x, i) => { makeHouse(x, -46, 0.05 * (i - 1), i + 2, { w: 10, d: 8, h: 5.2, big: true }).ord = 1.1 + i * 0.1; });
  const townMeshes = []; houses.forEach(h => h.body.traverse(o => o.isMesh && townMeshes.push(o)));
  // street, tram rails
  { const st = new THREE.Mesh(new THREE.PlaneGeometry(130, 9), kit.mat(0xcdb58e)); st.rotation.x = -Math.PI / 2; st.position.set(0, 0.04, 0); st.receiveShadow = true; scene.add(st);
    for (const s of [-0.5, 0.5]) kit.box(scene, [130, 0.08, 0.08], 0, [0, 0.06, s], { material: steel });
    const sl = []; for (let x = -64; x <= 64; x += 0.9) sl.push({ p: [x, 0.05, 0], s: [0.16, 0.06, 1.4], c: 0x5a4030 }); instBoxes(scene, kit.mat(0xffffff, { unique: true }), sl, false); }
  // tram: little open wagon pulled by a mule
  const tram = new THREE.Group(); scene.add(tram);
  { kit.box(tram, [3.2, 0.3, 1.5], 0, [0, 0.45, 0], { material: woodDark }); kit.box(tram, [3.2, 0.6, 0.08], 0, [0, 0.75, 0.72], { material: wood }); kit.box(tram, [3.2, 0.6, 0.08], 0, [0, 0.75, -0.72], { material: wood });
    kit.box(tram, [0.1, 2.0, 0.1], 0, [1.5, 0.6, 0.7], { material: woodDark }); kit.box(tram, [0.1, 2.0, 0.1], 0, [1.5, 0.6, -0.7], { material: woodDark }); kit.box(tram, [0.1, 2.0, 0.1], 0, [-1.5, 0.6, 0.7], { material: woodDark }); kit.box(tram, [0.1, 2.0, 0.1], 0, [-1.5, 0.6, -0.7], { material: woodDark });
    kit.box(tram, [3.5, 0.1, 1.8], 0, [0, 2.6, 0], { material: kit.mat(0xe6d6b0) });
    for (let k = 0; k < 4; k++) { const ib = kit.box(tram, [0.6, 0.5, 0.6], 0, [-1.1 + k * 0.72, 0.75, k % 2 ? 0.3 : -0.3], { material: k % 2 ? iceMat : wood }); }
    tram.userData.wheels = []; for (const x of [-1, 1]) for (const z of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10), steel); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); tram.add(w); tram.userData.wheels.push(w); }
    const mule = new THREE.Group(); mule.position.set(3.4, 0, 0); tram.add(mule); kit.box(mule, [1.6, 0.7, 0.55], 0x6a5040, [0, 0.9, 0]); kit.box(mule, [0.5, 0.45, 0.35], 0x6a5040, [0.95, 1.45, 0]); kit.box(mule, [0.08, 0.35, 0.08], 0x4a3a2a, [0.9, 1.8, 0.1]); kit.box(mule, [0.08, 0.35, 0.08], 0x4a3a2a, [0.9, 1.8, -0.1]);
    const ml = []; for (const [dx, dz] of [[0.6, 0.2], [-0.6, 0.2], [0.6, -0.2], [-0.6, -0.2]]) { const p = new THREE.Group(); p.position.set(dx, 0.9, dz); mule.add(p); kit.box(p, [0.14, 0.9, 0.14], 0x4a3a2a, [0, -0.9, 0]); ml.push(p); } tram.userData.muleLegs = ml; }
  // hospital (west end): long, two wings, blue H sign (no cross)
  const HOSP = new THREE.Vector3(-58, 0, -12);
  const hospG = new THREE.Group(); hospG.position.copy(HOSP); hospG.rotation.y = 0.5; scene.add(hospG);
  const hospWin = [];
  { const wm = stucco(0xe4f0ec); kit.box(hospG, [18, 5, 7], 0, [0, 0, 0], { material: wm }); const r = new THREE.Mesh(gableGeo(18, 7, 2.2), roofMats[1]); r.position.y = 5; r.castShadow = true; hospG.add(r);
    kit.box(hospG, [5, 6, 2], 0, [0, 0, 4.2], { material: wm }); const r2 = new THREE.Mesh(gableGeo(5, 2, 1.6), roofMats[1]); r2.position.set(0, 6, 4.2); hospG.add(r2);
    kit.box(hospG, [1.6, 2.6, 0.1], 0, [0, 0, 5.25], { material: woodDark });
    for (let k = -3; k <= 3; k++) if (k !== 0) { const x = k * 2.4; kit.box(hospG, [1.3, 1.8, 0.1], 0, [x, 1.6, 3.53], { material: trim }); const gl = kit.box(hospG, [1.05, 1.55, 0.12], 0, [x, 1.72, 3.55], { material: kit.mat(0x5a7f99, { unique: true, emissive: 0x9feaff, emissiveIntensity: 0 }) }); hospWin.push({ gl, k }); }
    const sign = new THREE.Group(); sign.position.set(0, 4.6, 5.3); hospG.add(sign);
    kit.box(sign, [1.8, 1.8, 0.12], 0x2f6fb5, [0, 0, 0], { center: true });
    kit.box(sign, [0.28, 1.3, 0.14], 0xffffff, [-0.4, 0, 0.02], { center: true }); kit.box(sign, [0.28, 1.3, 0.14], 0xffffff, [0.4, 0, 0.02], { center: true }); kit.box(sign, [0.8, 0.26, 0.14], 0xffffff, [0, 0, 0.02], { center: true });
    hospG.userData.sign = sign; }
  // ice factory (east end) with chimney, conveyor and a delivery cart
  const ICE = new THREE.Vector3(56, 0, -13);
  const iceG = new THREE.Group(); iceG.position.copy(ICE); scene.add(iceG);
  { const wm = stucco(0xd8e8f0); kit.box(iceG, [12, 6, 8], 0, [0, 0, 0], { material: wm }); const r = new THREE.Mesh(gableGeo(12, 8, 1.6), roofMats[2]); r.position.y = 6; r.castShadow = true; iceG.add(r);
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 9, 12), stucco(0xb89a7a)); ch.position.set(4, 8, -2); ch.castShadow = true; iceG.add(ch);
    kit.box(iceG, [3, 3.2, 0.1], 0, [-2, 0, 4.02], { material: dark });
    kit.box(iceG, [1.6, 0.9, 7], 0, [-2, 0, 7.5], { material: steel }); for (let k = 0; k < 14; k++) { const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 8), kit.mat(0x9aa0a6)); rl.rotation.z = Math.PI / 2; rl.position.set(-2, 1.0, 4.5 + k * 0.48); iceG.add(rl); }
  }
  const iceBlocks = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), iceMat); m.castShadow = true; scene.add(m); iceBlocks.push(m); }
  const iceSmoke = []; { const sm = kit.mat(0xf4f4f4, { unique: true, transparent: true, opacity: 0.75, flatShading: true }); for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), sm); scene.add(m); iceSmoke.push(m); } }
  const cartG = new THREE.Group(); scene.add(cartG);
  { kit.box(cartG, [1.6, 0.2, 1.0], 0, [0, 0.6, 0], { material: wood }); for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 12), woodDark); w.position.set(0, 0.4, z); cartG.add(w); } for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), iceMat); b.position.set(-0.45 + k * 0.45, 0.88, 0); cartG.add(b); } }
  const iceBoy = person(scene, [0, 0, 0], 4);
  const iceHouseDoor = houses[6];   // x = 36, z = -11
  // hall (east, south side)
  const HALL = new THREE.Vector3(56, 0, 14);
  { const g = new THREE.Group(); g.position.copy(HALL); g.rotation.y = Math.PI; scene.add(g); const wm = stucco(0xf2e2c4); kit.box(g, [14, 7, 10], 0, [0, 0, 0], { material: wm }); const r = new THREE.Mesh(gableGeo(14, 10, 2.6), roofMats[0]); r.position.y = 7; r.castShadow = true; g.add(r);
    for (let k = -2; k <= 2; k++) { kit.box(g, [1.2, 3.2, 0.1], 0, [k * 2.6, 1.6, 5.02], { material: trim }); kit.box(g, [0.95, 2.9, 0.12], 0, [k * 2.6, 1.75, 5.04], { material: glassM }); } }
  // townspeople (S12 busy street)
  const walkers = [];
  { const rw = rng(55); for (let k = 0; k < 34; k++) { const p = person(scene, [0, 0, 0], k + 1); const lane = [-3.6, -2.6, 2.6, 3.6][k % 4]; walkers.push({ p, lane, x0: -60 + rw() * 120, v: (rw() < 0.5 ? -1 : 1) * (1.0 + rw() * 0.6), ph: rw() * 6 }); if (k % 5 === 0) suitcase(p); } }
  const leavers = walkers.slice(0, 16);
  // the far-south glint (S13)
  const southGlint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, transparent: true, depthWrite: false, fog: false, color: 0xfff6d0 })); southGlint.position.set(30, 14, 520); scene.add(southGlint);
  const arrowG = new THREE.Group(); scene.add(arrowG);
  { const am = kit.mat(0xffd24a, { unique: true, emissive: 0xffb020, emissiveIntensity: 0.8 }); kit.box(arrowG, [2, 0.3, 1], 0, [0, 0, 0.5], { material: am }); const tip = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 4), am); tip.rotation.x = Math.PI / 2; tip.position.z = 0; arrowG.add(tip); }
  const arrowBody = arrowG.children[0];

  // ---------------- harbour + sea (S6), z ≈ -700 ----------------
  const HZ = -700;
  { const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 700), kit.mat(0x3f8fb0, { roughness: 0.25, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.25, HZ - 380); scene.add(sea);
    const wl = [], rw = rng(61); for (let k = 0; k < 900; k++) wl.push({ p: [-160 + rw() * 320, 0.3, HZ - 30 - rw() * 220], s: [1 + rw() * 3, 0.04, 0.15], c: 0xd8f0f8 }); const waveM = instBoxes(scene, kit.mat(0xffffff, { unique: true }), wl, false); on(t => { waveM.position.x = (t * 3) % 10; waveM.position.z = Math.sin(t * 1.3) * 0.6; });
    // harbour town on the shore
    const hl = [], rh = rng(63); for (let k = 0; k < 40; k++) { const w = 5 + rh() * 5, h = 3 + rh() * 4; hl.push({ p: [-120 + rh() * 220, h / 2, HZ + 14 + rh() * 40], s: [w, h, 5 + rh() * 3], c: PASTEL[k % 6] }); } instBoxes(scene, kit.mat(0xffffff, { unique: true }), hl);
    // pier
    kit.box(scene, [5, 0.4, 40], 0, [40, 0.8, HZ - 14], { material: wood }); for (let k = 0; k < 10; k++) for (const s of [-2, 2]) kit.box(scene, [0.3, 1.2, 0.3], 0, [40 + s, 0, HZ - 32 + k * 4], { material: woodDark });
    // shore rail
    for (const s of [-0.72, 0.72]) kit.box(scene, [400, 0.12, 0.1], 0, [0, 0.16, HZ + 8 + s], { material: steel }); }
  const ship = new THREE.Group(); scene.add(ship);
  { const hull = new THREE.Mesh(new THREE.BoxGeometry(22, 3, 6), kit.mat(0x2a2e36)); hull.position.y = 1.2; hull.castShadow = true; ship.add(hull);
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 3, 3, 1), kit.mat(0x2a2e36)); bow.rotation.y = Math.PI / 2; bow.scale.set(1, 1, 1.4); bow.position.set(11, 1.2, 0); bow.rotation.set(0, 0, 0); ship.add(bow);
    kit.box(ship, [22.2, 0.5, 6.2], 0x9a2a22, [0, 0, 0]);
    kit.box(ship, [6, 2.4, 4.6], 0xf0ece2, [-4, 2.7, 0]); kit.box(ship, [3, 1.4, 3.6], 0xf0ece2, [-4, 5.1, 0]);
    const fun = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 4, 12), kit.mat(0xd8a03a)); fun.position.set(-1, 6, 0); ship.add(fun); kit.box(fun, [1.7, 0.6, 1.7], 0x1a1a1a, [0, 1.6, 0], { center: true });
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.4, 12), kit.mat(0x5c8fb0, { metalness: 0.3 })); c.position.set(3 + k * 2.4 - (k > 1 ? 0 : 0), 3.9, k % 2 ? 1.2 : -1.2); c.castShadow = true; ship.add(c); }
    kit.box(ship, [0.2, 9, 0.2], 0x3a2a20, [6, 2.7, 0]); }
  const shipSmoke = []; { const sm = kit.mat(0x9a9a9a, { unique: true, transparent: true, opacity: 0.7, flatShading: true }); for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), sm); scene.add(m); shipSmoke.push(m); } }
  const wake = []; { const wm = kit.mat(0xf4fbff, { unique: true, transparent: true, opacity: 0.85 }); for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.5), wm); scene.add(m); wake.push(m); } }
  const tankTrain = makeTrain(4, true);

  // ---------------- two pastel rooms (x = 300): butter, sand flood, finale ----------------
  const RX = 300, RT = 0.25, RH = 3.4;
  const roomG = new THREE.Group(); roomG.position.set(RX, 0, 0); scene.add(roomG);
  const wallGeo = (len, h, holes) => { const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.closePath();
    for (const [cx, y0, w, hh] of holes) { const p = new THREE.Path(); p.moveTo(cx - w / 2, y0); p.lineTo(cx + w / 2, y0); p.lineTo(cx + w / 2, y0 + hh); p.lineTo(cx - w / 2, y0 + hh); p.closePath(); s.holes.push(p); }
    const g = new THREE.ExtrudeGeometry(s, { depth: RT, bevelEnabled: false }); g.translate(0, 0, -RT / 2); return g; };
  const wpA = wallpaperTexture('#9cc6d8', 'rgba(255,255,255,0.45)', 3); wpA.repeat.set(0.5, 0.5);
  const wpB = wallpaperTexture('#efb7b0', 'rgba(255,255,255,0.4)', 7); wpB.repeat.set(0.5, 0.5);
  const wallA = new THREE.MeshStandardMaterial({ map: wpA, roughness: 0.95, side: THREE.DoubleSide }), wallB = new THREE.MeshStandardMaterial({ map: wpB, roughness: 0.95, side: THREE.DoubleSide });
  const addWall = (geo, m, x, z, ry) => { const w = new THREE.Mesh(geo, m); w.position.set(x, 0, z); w.rotation.y = ry; w.castShadow = true; w.receiveShadow = true; roomG.add(w); return w; };
  // room A: x ∈ [-6, 0], room B: x ∈ [0, 6], z ∈ [-2.5, 2.5]
  const roomWalls = [];
  roomWalls.push(addWall(wallGeo(6, RH, [[0, 1.0, 1.1, 1.2]]), wallA, -3, -2.5, 0));
  roomWalls.push(addWall(wallGeo(6, RH, [[0.6, 1.0, 1.1, 1.2]]), wallA, -3, 2.5, 0));
  roomWalls.push(addWall(wallGeo(6, RH, [[0, 1.0, 1.1, 1.2]]), wallB, 3, -2.5, 0));
  roomWalls.push(addWall(wallGeo(6, RH, [[0, 1.0, 1.1, 1.2]]), wallB, 3, 2.5, 0));
  roomWalls.push(addWall(wallGeo(5.25, RH, []), wallA, -6, 0, Math.PI / 2));
  roomWalls.push(addWall(wallGeo(5.25, RH, [[0, 0, 1.0, 2.2]]), wallB, 0, 0, Math.PI / 2));
  roomWalls.push(addWall(wallGeo(5.25, RH, [[0, 0, 1.0, 2.2]]), wallB, 6, 0, Math.PI / 2));
  // door frames + skirting, a ceiling beam, floorboards
  for (const x of [0, 6]) { kit.box(roomG, [0.4, 0.12, 1.3], 0, [x, 2.2, 0], { material: trim }); for (const s of [-1, 1]) kit.box(roomG, [0.4, 2.2, 0.12], 0, [x, 0, s * 0.56], { material: trim }); }
  { const fb = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), kit.mat(0x9a7450)); fb.rotation.x = -Math.PI / 2; fb.position.y = 0.02; fb.receiveShadow = true; roomG.add(fb);
    for (let k = 0; k < 12; k++) kit.box(roomG, [12, 0.02, 0.03], 0x6a4a30, [0, 0.03, -2.4 + k * 0.42]);
    for (const x of [-4, -1.5, 1.5, 4]) kit.box(roomG, [0.18, 0.22, 5.2], 0, [x, RH - 0.1, 0], { material: woodDark });
    for (const s of [-1, 1]) for (const x of [-3, 3]) kit.box(roomG, [5.8, 0.14, 0.05], 0, [x, 0, s * 2.35], { material: trim }); }
  // window frames
  for (const [x, z] of [[-3, -2.5], [-2.4, 2.5], [3, -2.5], [3, 2.5]]) { kit.box(roomG, [1.3, 0.1, 0.4], 0, [x, 0.95, z], { material: trim }); kit.box(roomG, [0.06, 1.2, 0.3], 0, [x, 1.0, z], { material: trim }); }
  // butter table (S7)
  const tableG = new THREE.Group(); tableG.position.set(-3, 0, -0.6); roomG.add(tableG);
  { kit.box(tableG, [1.8, 0.08, 1.1], 0, [0, 0.78, 0], { material: wood }); for (const [x, z] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) kit.box(tableG, [0.07, 0.78, 0.07], 0, [x, 0, z], { material: woodDark });
    kit.box(tableG, [1.9, 0.01, 1.2], 0, [0, 0.82, 0], { material: kit.mat(0xf4f0e8) });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.03, 16), kit.mat(0xffffff)); plate.position.set(-0.3, 0.85, 0.1); tableG.add(plate); }
  const butter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.12), kit.mat(0xf6dc6a, { roughness: 0.5 })); butter.geometry.translate(0, 0.06, 0); butter.position.set(-0.3, 0.865, 0.1); tableG.add(butter);
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.01, 16), kit.mat(0xf6dc6a, { roughness: 0.2 })); puddle.position.set(-0.3, 0.87, 0.1); tableG.add(puddle);
  const jug = new THREE.Group(); jug.position.set(0.4, 0.84, -0.1); tableG.add(jug);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.32, 14), kit.mat(0xf8f8f8)); b.position.y = 0.16; jug.add(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14), kit.mat(0xffffff)); m.position.y = 0.3; jug.add(m); jug.userData.milk = m; }
  const fumes = []; { const fm = kit.mat(0x9ad06a, { unique: true, transparent: true, opacity: 0.7 }); for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), fm); roomG.add(m); fumes.push(m); } }
  const heatW = []; { const hm = kit.mat(0xffa040, { unique: true, transparent: true, opacity: 0.35, emissive: 0xff7020 }); for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.05), hm); roomG.add(m); heatW.push({ m, x: -4.6 + (k % 8) * 0.4, z: k < 8 ? 0.6 : -1.9, ph: k * 0.7 }); } }
  const lady = person(roomG, [-1.8, 0, 0.3], 1); lady.rotation.y = Math.PI;
  const fan = kit.box(lady.userData.arms[0], [0.4, 0.3, 0.03], 0, [0, -0.7, 0.1], { material: kit.mat(0xe86a8a) });
  // sand fills (height fields) in both rooms + the dune outside room B
  const hA = (x, z) => 1.0 + 1.25 * Math.exp(-((x - 0) ** 2) / 3.5 - (z ** 2) / 1.6) - 0.25 * Math.exp(-((x + 5) ** 2) / 4);
  const hB = (x, z) => 1.05 + 1.5 * Math.exp(-((x - 6) ** 2) / 4 - (z ** 2) / 1.8) + 0.9 * Math.exp(-((x - 0) ** 2) / 2.5 - (z ** 2) / 1.4);
  const fieldMesh = (x0, x1, fn) => { const g = new THREE.PlaneGeometry(x1 - x0, 4.9, 36, 18); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, z = p.getZ(i); p.setY(i, fn(x, z)); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, sandMat); m.position.x = (x0 + x1) / 2; m.receiveShadow = true; m.castShadow = false; roomG.add(m); return m; };
  const roomSandTex = sandTex.clone(); roomSandTex.needsUpdate = true; roomSandTex.repeat.set(3, 2.5); const roomSand = new THREE.MeshStandardMaterial({ map: roomSandTex, color: 0xfff2e0, roughness: 1 });
  const sandA = fieldMesh(-5.9, -0.1, hA), sandB = fieldMesh(0.1, 5.9, hB); sandA.material = sandB.material = roomSand;
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.95), sandMat); tongue.geometry.translate(0, 0.5, 0); tongue.position.set(0, 0, 0); roomG.add(tongue);
  const tongue2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.95), sandMat); tongue2.geometry.translate(0, 0.5, 0); tongue2.position.set(6, 0, 0); roomG.add(tongue2);
  const outDune = new THREE.Mesh(duneGeo, duneMat); outDune.position.set(RX + 11, -0.4, 0); outDune.scale.set(7, 4.2, 9); scene.add(outDune);
  const grains = []; { const gm = kit.mat(0xf2d2a0, { unique: true }), rg = rng(91); for (let k = 0; k < 320; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035 + rg() * 0.03, 0), gm); roomG.add(m); grains.push({ m, o: rg(), z: (rg() - 0.5) * 0.8, j: rg() }); } }
  const roomMeshes = []; roomWalls.forEach(w => roomMeshes.push(w));

  // ---------------- X-ray room (x = -300) ----------------
  const XR = new THREE.Vector3(-300, 0, 0);
  const xrG = new THREE.Group(); xrG.position.copy(XR); scene.add(xrG);
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 16), kit.mat(0xd8d0c0)); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.02, 4.5); fl.receiveShadow = true; xrG.add(fl);
    { const tl = []; for (let i = -10; i < 10; i++) for (let j = -4; j < 26; j++) tl.push({ p: [i * 0.5 + 0.25, 0.025, j * 0.5 + 0.25 - 1], s: [0.5, 0.01, 0.5], c: (i + j + 100) % 2 === 0 ? 0x4f7f78 : 0xe8e4da });
      for (let i = 0; i < 64; i++) for (let j = 0; j < 6; j++) tl.push({ p: [-4.8 + i * 0.15, 0.1 + j * 0.15 + 0.07, -2.83], s: [0.14, 0.14, 0.02], c: (i + j) % 2 ? 0xffffff : 0x6aa8a0 });
      for (const sx of [-4.83, 4.83]) for (let i = 0; i < 48; i++) for (let j = 0; j < 6; j++) tl.push({ p: [sx, 0.1 + j * 0.15 + 0.07, -2.8 + i * 0.15], s: [0.02, 0.14, 0.14], c: (i + j) % 2 ? 0xffffff : 0x6aa8a0 });
      for (let k = 0; k < 3; k++) { tl.push({ p: [-3.8 + 0, 1.9 + k * 0.5, -2.6], s: [1.4, 0.05, 0.4], c: 0x8a6a4a }); for (let b = 0; b < 7; b++) tl.push({ p: [-4.4 + b * 0.2, 2.02 + k * 0.5, -2.6], s: [0.08, 0.22, 0.08], c: [0x8a4a2a, 0x3a7a5a, 0xd8d0c0, 0x2a4a8a][(b + k) % 4] }); }
      instBoxes(xrG, kit.mat(0xffffff, { unique: true }), tl, false); }
    const wm = stucco(0xcfe8e0); kit.box(xrG, [10, 4, 0.3], 0, [0, 0, -3], { material: wm }); kit.box(xrG, [0.3, 4, 8], 0, [-5, 0, 1], { material: wm }); kit.box(xrG, [0.3, 4, 8], 0, [5, 0, 1], { material: wm });
    kit.box(xrG, [10, 0.9, 0.32], 0, [0, 0, -2.98], { material: stucco(0x8ab0a6) });
    // cabinet, bed, lamp
    kit.box(xrG, [1.2, 1.8, 0.6], 0, [-3.8, 0, -2.5], { material: trim }); kit.box(xrG, [1.1, 0.05, 0.62], 0, [-3.8, 1.0, -2.5], { material: glassM });
    kit.box(xrG, [2.2, 0.6, 1.0], 0, [3.2, 0, -1.8], { material: trim }); kit.box(xrG, [2.2, 0.15, 1.0], 0, [3.2, 0.6, -1.8], { material: kit.mat(0xffffff) });
    kit.box(xrG, [0.06, 2.6, 0.06], 0, [-2.2, 0, -1.6], { material: steel }); const tube = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), kit.mat(0xf0e8d0, { emissive: 0xffe8a0, emissiveIntensity: 0.3 })); tube.position.set(-2.2, 2.7, -1.6); xrG.add(tube); }
  const xScreenTex = dinoTexture();
  const xFrame = new THREE.Group(); xFrame.position.set(0, 0, 0); xrG.add(xFrame);
  for (const s of [-1, 1]) { kit.box(xFrame, [0.1, 2.3, 0.1], 0, [s * 0.95, 0, 0], { material: steel }); kit.box(xFrame, [0.6, 0.06, 0.4], 0, [s * 0.95, 0, 0], { material: steel }); }
  kit.box(xFrame, [2.0, 0.1, 0.12], 0, [0, 2.25, 0], { material: steel }); kit.box(xFrame, [2.0, 0.1, 0.12], 0, [0, 0.45, 0], { material: steel });
  const xScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.75), new THREE.MeshStandardMaterial({ color: 0x223034, emissive: 0xffffff, emissiveMap: xScreenTex, emissiveIntensity: 0, roughness: 0.4 })); xScreen.position.set(0, 1.375, 0.07); xFrame.add(xScreen);
  const xLight = new THREE.PointLight(0x8ff6ff, 0, 7); xLight.position.set(0, 1.4, 1.2); xrG.add(xLight);
  const doctor = person(xrG, [1.9, 0, 0.6], 1, { pants: 0x2e3440 }); doctor.userData.body.children.forEach(o => { if (o.isMesh && o.material.color && o.material.color.getHex() === CLOTH[1]) o.material = kit.mat(0xffffff); });
  doctor.rotation.y = -Math.PI * 0.8;

  // ---------------- hall interior (x = -300, z = 90) ----------------
  const HI = new THREE.Vector3(-300, 0, 90);
  const hiG = new THREE.Group(); hiG.position.copy(HI); scene.add(hiG);
  const curtains = [], dancers = [], pins = [];
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), kit.mat(0xa8784a)); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.02; fl.receiveShadow = true; hiG.add(fl);
    for (let k = 0; k < 28; k++) kit.box(hiG, [22, 0.02, 0.03], 0x7a5432, [0, 0.03, -7 + k * 0.5]);
    const wm = stucco(0xf2e6cc); kit.box(hiG, [0.4, 8, 14], 0, [-11, 0, 0], { material: wm }); kit.box(hiG, [22, 8, 0.4], 0, [0, 0, -7], { material: wm }); kit.box(hiG, [22, 8, 0.4], 0, [0, 0, 7.2], { material: wm });
    for (let k = -4; k <= 4; k++) { kit.box(hiG, [1.2, 3.2, 0.1], 0, [k * 2.3, 2.6, -6.78], { material: trim }); kit.box(hiG, [0.95, 2.9, 0.12], 0, [k * 2.3, 2.75, -6.76], { material: kit.mat(0xbfe0f0, { emissive: 0xfff0c0, emissiveIntensity: 0.35 }) }); }
    // stage at +x end
    kit.box(hiG, [5, 1.0, 12], 0, [8.5, 0, 0], { material: woodDark }); kit.box(hiG, [0.4, 7, 13], 0, [11, 0, 0], { material: stucco(0xd8c4a0) });
    kit.box(hiG, [0.5, 1.0, 13.6], 0, [6.2, 6.5, 0], { material: kit.mat(0xb08a3a) });
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(6.4, 1.0, s * 3); hiG.add(c); for (let k = 0; k < 7; k++) kit.box(c, [0.25, 5.5, 0.9], 0, [((k % 2) * 0.12), 0, (k - 3) * 0.85], { material: kit.mat(0x7a2a3a) }); curtains.push({ c, s }); }
    for (let k = 0; k < 6; k++) { const a = person(hiG, [9 + (k % 3) * 0.6, 1.0, -2 + k * 0.8], k + 2); a.rotation.y = Math.PI; }
    // bowling lane along the z = +5.6 wall
    kit.box(hiG, [18, 0.12, 1.2], 0, [-1, 0, 5.6], { material: kit.mat(0xd9b07a, { roughness: 0.4 }) }); for (const s of [-1, 1]) kit.box(hiG, [18, 0.2, 0.15], 0, [-1, 0, 5.6 + s * 0.68], { material: woodDark });
    const pg = new THREE.CylinderGeometry(0.06, 0.09, 0.42, 10), pm = kit.mat(0xffffff);
    const tri = [[0, 0], [0.25, -0.15], [0.25, 0.15], [0.5, -0.3], [0.5, 0], [0.5, 0.3]];
    tri.forEach(([dx, dz], k) => { const m = new THREE.Mesh(pg, pm); m.position.set(7 + dx, 0.33, 5.6 + dz); m.castShadow = true; hiG.add(m); pins.push({ m, x: 7 + dx, z: 5.6 + dz, k }); kit.box(m, [0.13, 0.04, 0.13], 0xc83a3a, [0, 0.12, 0], { center: true }); });
    for (let k = 0; k < 4; k++) { const a = person(hiG, [-6 + k * 2.4, 0, -1.5 + (k % 2) * 3], k); const b = person(hiG, [-6 + k * 2.4 + 0.6, 0, -1.5 + (k % 2) * 3], k + 5); dancers.push({ a, b, cx: -5.7 + k * 2.4, cz: -1.5 + (k % 2) * 3, ph: k }); }
    for (let k = 0; k < 3; k++) { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(0xfff2c0, { emissive: 0xffe090, emissiveIntensity: 0.8 })); ch.position.set(-6 + k * 6, 6.6, 0); hiG.add(ch); kit.box(hiG, [0.04, 1.3, 0.04], 0x333333, [-6 + k * 6, 6.9, 0]); } }
  const bowlBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), kit.mat(0x1a1a22, { metalness: 0.4, roughness: 0.2 })); hiG.add(bowlBall);
  const bowler = person(hiG, [-9, 0, 5.6], 6); bowler.rotation.y = 0;

  // ---------------- Gus ----------------
  const GS = 0.42, GSF = 0.6;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.4, 1.5); o.position.y = 0.36; }
    else o.position.y += 0.22;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const unfoldWings = () => gusWings.forEach(w => w.scale.set(1, 1, 1));
  const bDino = kit.bubble(scene, 'Explains a lot.', [0, 0, 0], 0.48), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.26);
  [bDino, bNext].forEach(b => (b.visible = false));
  // finale spot: room A, on the sand, near the window side
  const GFx = -3.0, GFz = 0.8;
  const GF = new THREE.Vector3(RX + GFx, hA(GFx, GFz) + 0.01, GFz);

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.62, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  const UP = 1.05, LO = 0.62;
  H('NAMIB DESERT', 0.1, wDiam - 0.1, UP, 0.9);
  H('DIAMONDS', wDiam - 0.1, T0(1), LO, 1.2, 0, BLUE);
  H('1908', wYear - 0.1, T0(2), UP, 1.3, 0, GOLD);
  H('TENTS', wTents - 0.1, T0(3), UP, 1.1);
  H('TIN SHACKS', wShacks - 0.1, T0(3), LO, 1.0);
  H('SANDBLAST', wBlast - 0.1, wDunes3 - 0.1, LO, 1.1, 0, RED);
  H('DUNES MOVE', wDunes3 - 0.1, T0(4), LO, 1.1, 0, RED);
  H('STONE HOUSES', wStone4 - 0.1, T0(5), UP, 0.95, 0, GOLD);
  H('THICK WALLS', wWalls - 0.1, wVer - 0.1, LO, 0.95);
  H('SHADY VERANDAS', wVer - 0.1, T0(5), LO, 0.85);
  H('NO FRESH WATER', wDrop - 0.3, T0(6), UP, 0.9, 0, RED);
  H('BY SHIP', wShip - 0.1, wK - 0.1, UP, 1.0);
  H('1,000 KM', wK - 0.1, T0(7), LO, 1.2, 0, GOLD);
  H('FROM CAPE TOWN', wCape - 0.1, T0(7), UP, 0.85);
  H('HEAT', wHeat - 0.1, wButter - 0.1, LO, 1.2, 0, RED);
  H('BUTTER MELTS', wButter - 0.1, T0(8), LO, 0.95, 0, RED);
  H('MILK SOURS', wMilk - 0.1, T0(8), UP, 0.95, 0, RED);
  H('ICE FACTORY', wIce - 0.1, T0(9), UP, 0.95, 0, BLUE);
  H('FREE ICE DAILY', wFree - 0.1, T0(9), LO, 0.9, 0, BLUE);
  H('HOSPITAL', wHosp - 0.1, T0(10), UP, 1.0);
  H('X-RAY', wX - 0.1, T0(10), LO, 1.2, 0, BLUE);
  H('THEATRE STAGE', wStage - 0.15, wBallr - 0.1, UP, 0.9, 0, GOLD);
  H('BALLROOM', wBallr - 0.1, wBowl - 0.1, UP, 1.0, 0, GOLD);
  H('BOWLING ALLEY', wBowl - 0.1, T0(12), UP, 0.9, 0, GOLD);
  H('1920s', w1920 - 0.1, wThou - 0.1, UP, 1.1, 0, GOLD);
  H('1,000+ PEOPLE', wThou - 0.1, T0(13), UP, 0.95, 0, GOLD);
  H('LITTLE TRAM', wTram - 0.1, T0(13), LO, 0.95);
  H('1928', w1928 - 0.1, T0(14), UP, 1.2, 0, GOLD);
  H('270 KM SOUTH', w270 - 0.1, T0(14), LO, 0.95, 0, GOLD);
  H('1956', w1956 - 0.1, T0(15), UP, 1.2, 0, GOLD);
  H('EMPTY', wEmpty - 0.1, T0(15), LO, 1.1, 0, RED);
  H('SAND TO THE SILLS', wPastel - 0.2, T0(TITLE), UP, 0.8, 0, GOLD);
  H('KOLMANSKOP', T0(TITLE) + 0.4, T0(LAST), UP, 1.0);
  H('Lüderitz · Namibia', T0(TITLE) + 0.9, T0(LAST), 0.72, 0.6);

  // ---------------- sun follows the active set ----------------
  const setFocus = (fx, fz, k) => { setGolden(k); sun.position.set(120 + 120 * k + fx, 200 - 140 * k, 140 + fz); sun.target.position.set(fx, 0, fz); sun.target.updateMatrixWorld(); };

  // ---------------- timeline of the scene ----------------
  let curSi = 0;
  const STREAM = [[6.6, 2.0], [5.4, 1.75], [3.0, 1.35], [1.2, 1.8], [0.2, 1.95], [-0.6, 1.9], [-2.0, 1.25], [-3.5, 1.0]];
  on(t => {
    const si = sidx(t); curSi = si;
    const gk = prog(t, T0(TITLE) - 0.3, 1.6);
    const focus = si <= 1 ? [0, 50] : si <= 3 ? [CX, 0] : si === 6 ? [0, HZ] : (si === 7 || si >= 15 && si !== TITLE) ? [RX, 0] : si === 10 ? [XR.x, 0] : si === 11 ? [HI.x, HI.z] : [0, 0];
    setFocus(focus[0], focus[1], gk);

    // --- hook: diamonds glint, train passes, worker picks up a stone ---
    diamonds.forEach(d => { const v = si <= 1; d.m.visible = d.gl.visible = v; if (!v) return; d.m.rotation.y = t * d.sp; const s = Math.max(0, Math.sin(t * d.sp + d.ph)); d.gl.scale.setScalar(0.25 + s * s * 1.6); });
    train.visible = si <= 1; if (train.visible) { train.position.set(12 - 21 * t, 0, RZ); train.userData.wheels.forEach(w => (w.rotation.y = -t * 8)); }
    smoke.forEach(m => (m.visible = si <= 1)); if (si <= 1) puffs(new THREE.Vector3(train.position.x + 2.2, 3.6, RZ), t, smoke);
    worker.visible = si <= 1; handGlint.visible = false;
    if (worker.visible) { const ud = worker.userData; resetPose(ud);
      const bend = si === 1 ? Math.sin(Math.PI * clamp((t - (wStone - 1.0)) / 1.2)) : 0, lift = si === 1 ? prog(t, wStone - 0.1, 0.5, ease.out) : 0;
      ud.body.rotation.z = -0.8 * bend; ud.arms[0].rotation.z = -1.0 * bend - 2.6 * lift * (1 - bend); ud.arms[1].rotation.z = 0.3;
      handStone.visible = si === 1 && t > wStone - 0.5;
      if (handStone.visible) { const p = new THREE.Vector3(); handStone.getWorldPosition(p); handGlint.position.copy(p).y += 0.05; handGlint.visible = lift > 0.2; handGlint.scale.setScalar(0.4 + 0.5 * Math.abs(Math.sin(t * 6))); handStone.rotation.y = t * 4; }
      if (si === 0) { ud.arms[1].rotation.z = Math.sin(t * 5) * 0.5; ud.body.rotation.z = Math.sin(t * 5) * 0.08; }
    }

    // --- camp: tents pop (S2), sandstorm + dune (S3) ---
    campG.visible = si === 2 || si === 3; bigDune.visible = campG.visible;
    const storm = si === 3 ? prog(t, T0(3), 0.6) : 0, duneK = si === 3 ? prog(t, wDunes3 - 0.5, D(3) - (wDunes3 - 0.5 - T0(3)), ease.inOut) : 0;
    if (campG.visible) {
      tents.forEach(o => { const k = si === 2 ? popK(t, wTents - 0.5 + o.ord, 0.35) : 1; o.g.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k)); o.g.rotation.z = storm * Math.sin(t * 9 + o.k) * 0.06; const cov = clamp((CX - 30 + duneK * 26) - (CX + o.g.position.x) + 6, 0, 6) / 6; o.g.position.y = -cov * 2.2; });
      shacks.forEach(o => { const k = si === 2 ? popK(t, wShacks - 0.5 + o.ord * 0.5, 0.35) : 1; o.g.scale.setScalar(Math.max(0.001, k)); const cov = clamp((CX - 30 + duneK * 26) - (CX + o.g.position.x) + 6, 0, 6) / 6; o.g.position.y = -cov * 2.6; });
      tarps.forEach(o => { if (si === 3 && t > wBlast - 0.2 + o.k * 0.2) { const f = t - (wBlast - 0.2 + o.k * 0.2); o.sheet.position.set(f * 5, 2.35 + f * 2.2 + Math.sin(f * 6) * 0.3, f * 0.8); o.sheet.rotation.set(f * 3, f * 2, f * 5); } else { o.sheet.position.set(0, 2.35, 0); o.sheet.rotation.set(0, 0, 0.12); } });
      crawlers.forEach((p, k) => { const ud = p.userData; resetPose(ud); ud.body.rotation.z = -0.55 + Math.sin(t * 3 + k) * 0.12; ud.legs.forEach(l => (l.rotation.z = 0.5)); ud.arms.forEach((a, i) => (a.rotation.z = -0.9 + Math.sin(t * 6 + i * 3 + k) * 0.5)); p.position.x = -6 + k * 4 + Math.sin(t * 0.8 + k) * 0.8; p.visible = si === 2 || t < wBlast; });
      oxWagon.position.y = -0.8 * duneK; oxWagon.rotation.z = 0.08 * duneK;
      bigDune.position.set(CX - 38 + duneK * 24, -1, 0); bigDune.scale.set(26, 9 + duneK * 2, 30);
    }
    streamers.forEach(s => { const v = si === 3 && storm > 0.05; s.m.visible = v; if (!v) return; const ph = (t * s.sp * 0.6 + s.x) % 1; s.m.position.set(CX - 30 + ph * 60, 0.2 + s.y * 4, -16 + s.z * 32); s.m.scale.set(s.len * (1 + storm), 1, 1); });

    // --- town: houses rise in rows (S4), stand from S5; drifts from S14 ---
    const townOn = si >= 4;
    const drift = si === 14 ? prog(t, T0(14) + 1.0, D(14), ease.inOut) * 0.25 : si >= 15 ? (si === 15 ? 0.25 : 1) : 0;
    houses.forEach(h => {
      h.g.visible = townOn;
      let k = 1; if (si === 4) k = popK(t, T0(4) + 0.3 + h.ord * 2.6, 0.5);
      h.body.scale.set(1, Math.max(0.001, k), 1);
      h.doorP.rotation.y = si === 14 ? -(0.6 + 0.5 * Math.sin(t * 3 + h.n)) * prog(t, wPack, 0.6) : si >= 15 ? -0.9 : 0;
      h.drifts.forEach((m, j) => { const s = m.userData.s * drift; m.visible = s > 0.05; m.scale.set(Math.max(0.01, s * 0.9), Math.max(0.01, s * (j === 2 ? 0.55 : 0.6)), Math.max(0.01, s * 0.7)); });
    });

    // --- ice factory (S8) + tram (S12) ---
    iceBlocks.forEach((b, k) => { const v = si === 8 || si === 9; b.visible = v; if (!v) return; const ph = ((t * 0.32 + k / iceBlocks.length) % 1); b.position.set(ICE.x - 2, 1.55, ICE.z + 4.2 + ph * 7); b.rotation.y = 0; });
    puffs(new THREE.Vector3(ICE.x + 4, 12.5, ICE.z - 2), t * 0.6, iceSmoke);
    { const k = si === 8 ? prog(t, wFree - 0.6, D(8) - (wFree - 0.6 - T0(8)), ease.linear) : 0; cartG.visible = iceBoy.visible = si === 8;
      if (si === 8) { const x = lerp(ICE.x - 4, iceHouseDoor.x + 4, k), z = lerp(ICE.z + 11, 5.5, Math.min(1, k * 2)); cartG.position.set(x, 0, z); cartG.rotation.y = 0; cartG.children.forEach(c => { if (c.geometry && c.geometry.type === 'TorusGeometry') c.rotation.z = -x * 2.4; }); iceBoy.position.set(x + 1.3, 0, z); iceBoy.rotation.y = Math.PI; iceBoy.userData.walk(t, true, 8); iceBoy.userData.arms.forEach(a => (a.rotation.z = -1.2)); } }
    tram.visible = si >= 9 && si <= 13 || si === 8;
    { const x = si === 8 ? -10 + (t - T0(8)) * 1.6 : si <= 11 ? 10 : lerp(-34, 30, clamp((t - T0(12)) / (D(12) + D(13)))); tram.position.set(x, 0.08, 0); tram.userData.wheels.forEach(w => (w.rotation.y = -x * 3)); tram.userData.muleLegs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + i * 1.7 + (i % 2) * Math.PI) * 0.5)); }
    walkers.forEach((w, k) => {
      const v = (si >= 8 && si <= 13) || (si === 14 && k < 16 && t < T0(14) + 3.2); w.p.visible = v; if (!v) return;
      let x = w.x0 + w.v * (t - T0(8)), z = w.lane; x = ((x + 60) % 120 + 120) % 120 - 60;
      if (si >= 13 && k < 16) { const f = clamp((t - (w1928 + 0.6 + k * 0.12)) / 6); z = lerp(w.lane, w.lane + 40, f); if (f > 0) { w.p.rotation.y = -Math.PI / 2; } else w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }
      else w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
      w.p.position.set(x, 0, z); w.p.userData.walk(t, true, 7);
    });
    southGlint.visible = si === 13; if (si === 13) { const s = 30 + 26 * Math.abs(Math.sin(t * 4)); southGlint.scale.setScalar(s * prog(t, wBig - 0.3, 0.4)); }
    arrowG.visible = si === 13; if (si === 13) { const k = prog(t, w270 - 0.3, 1.0, ease.out); arrowG.position.set(10, 6, 30 + k * 26); arrowBody.scale.set(1, 1, Math.max(0.01, k * 28)); arrowBody.position.z = -k * 14; }

    // --- hospital window glow (S9) ---
    hospWin.forEach(o => { o.gl.material.emissiveIntensity = si === 9 && t > wX - 0.3 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 9 + o.k)) : 0; });
    hospG.userData.sign.rotation.y = 0;

    // --- harbour (S6) ---
    { const v = si === 6; ship.visible = tankTrain.visible = v; shipSmoke.forEach(m => (m.visible = v)); wake.forEach(m => (m.visible = v));
      if (v) { const k = (t - T0(6)) / D(6); const sx = lerp(-40, 18, k); ship.position.set(sx, Math.sin(t * 1.5) * 0.15, HZ - 30); ship.rotation.z = Math.sin(t * 1.2) * 0.02; ship.rotation.x = Math.sin(t * 0.9) * 0.02;
        puffs(new THREE.Vector3(sx - 1, 9, HZ - 30), t, shipSmoke); wake.forEach((m, j) => { const ph = (t * 0.8 + j / wake.length) % 1; m.position.set(sx - 11 - ph * 16, 0.32, HZ - 30 + (j % 2 ? 1 : -1) * (2.8 + ph * 3)); m.scale.set(1 + ph, 1, 1); m.rotation.y = (j % 2 ? 1 : -1) * 0.25; });
        const tk = prog(t, wRail - 0.8, 2.5, ease.in); tankTrain.position.set(lerp(30, 70, tk), 0, HZ + 8); tankTrain.userData.wheels.forEach(w => (w.rotation.y = -tk * 30)); } }

    // --- rooms: butter (S7), sand (S15–S17) ---
    roomG.visible = si === 7 || si >= 15; outDune.visible = roomG.visible;
    tableG.visible = lady.visible = si === 7; heatW.forEach(h => { h.m.visible = si === 7; h.m.position.set(h.x, 1.0 + ((t * 0.6 + h.ph) % 1) * 1.4, h.z); h.m.scale.y = 0.6 + 0.4 * Math.sin(t * 5 + h.ph); });
    if (si === 7) { const m = prog(t, wButter - 0.2, 1.4, ease.inOut); butter.scale.set(1 + m * 0.6, Math.max(0.05, 1 - m * 0.9), 1 + m * 0.5); puddle.scale.set(0.3 + m * 1.2, 1, 0.3 + m * 1.0);
      const sour = prog(t, wMilk, 0.6); jug.userData.milk.material.color.setRGB(1 - sour * 0.25, 1, 1 - sour * 0.5); jug.rotation.z = sour * Math.sin(t * 14) * 0.05;
      fumes.forEach((f, k) => { f.visible = sour > 0.1; const ph = (t * 0.7 + k / 8) % 1; f.position.set(-3 + 0.4 + Math.sin(k * 2 + t) * 0.15, 1.2 + ph * 0.9, -0.7 + Math.cos(k * 3) * 0.1); f.scale.setScalar(0.5 + ph * 1.6); });
      const ud = lady.userData; resetPose(ud); ud.arms[0].rotation.z = -1.9 + Math.sin(t * 14) * 0.35; ud.arms[0].rotation.x = 0.3; } else fumes.forEach(f => (f.visible = false));
    const fill = si === 15 ? prog(t, wWalk - 0.4, D(15) - (wWalk - 0.4 - T0(15)) + 0.2, ease.out) : si > 15 ? 1 : 0;
    sandA.visible = sandB.visible = fill > 0.01; sandA.scale.y = Math.max(0.01, clamp(fill * 1.4 - 0.4)); sandB.scale.y = Math.max(0.01, clamp(fill * 1.25));
    tongue.visible = fill > 0.05; tongue.scale.y = Math.max(0.01, 2.0 * clamp(fill * 1.3)); tongue2.visible = fill > 0.01; tongue2.scale.y = Math.max(0.01, 2.4 * clamp(fill * 1.6));
    outDune.scale.set(7, 2.2 + 2.6 * (si >= 15 ? Math.max(fill, 0.5) : 0.4), 9);
    grains.forEach(g => { const v = si === 15 && fill < 0.999; if (si === LAST) { const f = (g.o + t * 0.9) % 1; g.m.visible = true; g.m.position.set(-2.4 + (g.j - 0.5) * 0.7, lerp(2.0, hA(-2.4, 2.1) + 0.05, f * f), 2.45 - f * 0.6 + g.z * 0.2); return; } g.m.visible = v; if (!v) return; const f = (g.o + t * (si === LAST ? 0.18 : 0.45)) % 1; const n = STREAM.length - 1, i = Math.min(n - 1, Math.floor(f * n)), q = f * n - i; const a = STREAM[i], b = STREAM[i + 1];
      const x = lerp(a[0], b[0], q); let y = lerp(a[1], b[1], q); const surf = x > 0 ? hB(x, g.z) * sandB.scale.y : hA(x, g.z) * sandA.scale.y; y = Math.max(y * (0.4 + 0.6 * fill), surf + 0.04 + g.j * 0.08);
      if (si === LAST) y = (x > 0 ? hB(x, g.z) : hA(x, g.z)) + 0.03 + g.j * 0.05;
      g.m.position.set(x, y, g.z * (x > 5.5 || Math.abs(x) < 0.5 ? 0.6 : 1.6)); });

    // --- X-ray (S10) ---
    xrG.visible = si === 10;
    { const on = si === 10 ? prog(t, wScreen - 0.25, 0.3) : 0; xScreen.material.emissiveIntensity = on * (0.85 + 0.15 * Math.sin(t * 30)); xScreen.material.color.setHex(on > 0.5 ? 0x0a2226 : 0x223034); xLight.intensity = on * 3;
      const ud = doctor.userData; resetPose(ud); if (si === 10 && t > wDino - 0.3) { ud.arms.forEach(a => (a.rotation.z = -2.6)); ud.body.rotation.z = 0.15; } }

    // --- hall (S11) ---
    hiG.visible = si === 11;
    if (si === 11) { const o = prog(t, wStage - 0.4, 0.9, ease.inOut); curtains.forEach(c => (c.c.position.z = c.s * (3 + o * 2.6)));
      dancers.forEach(d => { const a = t * 2.2 + d.ph; for (const [p, s] of [[d.a, 0], [d.b, Math.PI]]) { p.position.set(d.cx + Math.cos(a + s) * 0.35, 0, d.cz + Math.sin(a + s) * 0.35); p.rotation.y = -a - s; p.userData.walk(t, true, 6); } });
      const bk = prog(t, wBowl - 0.6, 1.0, ease.in); bowlBall.position.set(lerp(-8.2, 7.2, bk), 0.32, 5.6); bowlBall.rotation.z = -bk * 40;
      const hit = t - (wBowl + 0.4); pins.forEach(p => { if (hit > 0) { const f = Math.min(hit, 1.2); p.m.position.set(p.x + f * (1.5 + p.k * 0.3), 0.33 + Math.max(0, Math.sin(f * 3) * 0.8), p.z + (p.k % 2 ? 1 : -1) * f * 0.4 * (p.k % 3)); p.m.rotation.set(f * 4 * (p.k % 2 ? 1 : -1), 0, f * 5); } else { p.m.position.set(p.x, 0.33, p.z); p.m.rotation.set(0, 0, 0); } });
      const ud = bowler.userData; resetPose(ud); ud.arms[0].rotation.z = -1.5 * Math.sin(Math.PI * clamp((t - (wBowl - 1.0)) / 0.8)); }

    // --- Gus ---
    gus.visible = si === 10 || si === LAST;
    if (si === 10) {
      // walks in from the right, hides behind the screen (feet showing), then pokes out and turns to camera
      const walkIn = prog(t, T0(10) + 0.2, 1.0, ease.linear), peek = prog(t, wScreen + 0.35, 0.4, ease.out);
      const x = lerp(2.4, 0.15, walkIn) - peek * 1.55, z = -0.55 + peek * 0.85;
      gus.scale.setScalar(GS); gus.position.set(XR.x + x, 0.0 + (walkIn < 1 ? Math.abs(Math.sin(t * 12)) * 0.05 : 0), z);
      gus.rotation.y = peek > 0 ? lerp(Math.PI, Math.PI * 1.38, peek) : Math.PI; foldWings();
      gus.rotation.z = peek > 0.9 ? Math.sin(t * 3) * 0.05 : 0;
    } else if (si === LAST) {
      gus.position.copy(GF); gus.scale.setScalar(GSF); foldWings();
      gus.rotation.z = 0;
      gus.children.forEach(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && Math.abs(o.position.x - 0.68) < 0.01) o.rotation.z = Math.sin(t * 2.2) * 0.12; });
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bDino, curSi === 10 && t > wDino - 0.3 ? popK(t, wDino - 0.3, 0.25) : 0);
    bDino.position.copy(gus.position).addScaledVector(_u, 0.75).addScaledVector(_r, 0.25);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      gus.rotation.y = Math.atan2(-(cam.position.z - GF.z), cam.position.x - GF.x) + 0.55;
      bNext.position.copy(gus.position).addScaledVector(_r, 0.42).addScaledVector(_u, 0.62);
      if (DEBUG_GUS) {
        gus.updateMatrixWorld(true); const R = 0.5625;
        const P = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(gus.matrixWorld).project(cam);
        const bc = P(0, 0.82, 0), hd = P(0.68, 1.69, 0), ft = P(0.05, 0, 0); const xs = [];
        for (let k = 0; k < 24; k++) { const q = k / 24 * 6.283; xs.push(P(Math.cos(q) * 0.675, 0.82, Math.sin(q) * 0.45).x); }
        console.error(`[gus] t=${t.toFixed(2)} bodyW=${((Math.max(...xs) - Math.min(...xs)) / 2 * R * 100).toFixed(1)}% bodyY=${((1 - bc.y * R) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y * R) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y * R) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.03 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A + Math.sin(t * 6.3) * A * 0.3, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6 + Math.sin(t * 7.1) * A * 0.2, r.pos[2] + Math.cos(t * 1.6) * A + Math.cos(t * 5.7) * A * 0.3], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  // S0–S1 hook: skimming low and fast over the glittering sand beside the line as a train thunders past, arriving at the worker
  dir.follow(0, (t, u) => {
    const k = clamp(t / T0(2)), e = ease.out(k), m = ease.inOut(clamp((k - 0.4) / 0.6));
    const x = lerp(-96, XW - 3.0, e), y = lerp(0.5, 1.6, m) + Math.sin(t * 6) * 0.06, z = lerp(56.0, 52.6, m);
    const look = [lerp(x + 4.5, XW, m), lerp(-1.0, 1.2, m), lerp(57.6, 55.5, m)];
    return { pos: [x, y, z], look };
  }, 1.1);
  // S2: camp pops up — orbit low around the tents
  dir.follow(T0(2), (t, u) => { const a = lerp(-0.35, 1.15, u), R = lerp(20, 16, u); return { pos: [CX + Math.sin(a) * R, lerp(5.5, 3.6, u), Math.cos(a) * R], look: [CX - 1, 1.0, 0] }; }, 1.2);
  // S3: storm — low, the dune pushes in from the left
  dir.follow(T0(3), (t, u) => ({ pos: seg([CX + 24, 2.2, 20], [CX + 18, 4.0, 14], ease.inOut(u)), look: seg([CX - 2, 1.5, 2], [CX - 10, 3.0, 0], ease.inOut(u)) }));
  // S4: town rises — high crane descending onto the main street
  dir.follow(T0(4), (t, u) => { const a = lerp(-0.9, 0.35, u), R = lerp(62, 30, ease.inOut(u)); return { pos: [Math.sin(a) * R, lerp(34, 9, ease.inOut(u)), Math.cos(a) * R], look: [0, lerp(0, 3, u), -8] }; });
  // S5: dry tap at a house veranda
  const TAP = new THREE.Vector3(3.2, 0, -3.6);
  const tapG = new THREE.Group(); tapG.position.copy(TAP); scene.add(tapG);
  { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 14), wood); bar.position.y = 0.75; bar.castShadow = true; tapG.add(bar); for (const y of [0.35, 1.15]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 4, 16), steel); r.rotation.x = Math.PI / 2; r.position.y = y; tapG.add(r); }
    kit.box(tapG, [0.8, 0.2, 0.8], 0, [0, 0, 0], { material: woodDark }); const sp = kit.box(tapG, [0.08, 0.08, 0.3], 0, [0, 0.42, 0.55], { material: steel }); }
  const tapDrop = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), kit.mat(0x9fd8ff, { emissive: 0x4aa0d0, emissiveIntensity: 0.5 })); scene.add(tapDrop);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 12, 1, true), kit.mat(0x8a8e94, { metalness: 0.5, side: THREE.DoubleSide })); scene.add(bucket);
  const thirsty = person(scene, [TAP.x + 0.9, 0, TAP.z + 0.9], 0); thirsty.rotation.y = Math.PI * 0.75;
  on(t => { const si = sidx(t); const v = si === 5; tapG.visible = tapDrop.visible = bucket.visible = thirsty.visible = v; if (!v) return;
    bucket.position.set(TAP.x, 0.18, TAP.z + 0.62); const f = ((t - wDrop + 0.2) % 1.4 + 1.4) % 1.4; tapDrop.position.set(TAP.x, Math.max(0.3, 0.38 - f * f * 1.5), TAP.z + 0.68); tapDrop.visible = t > wDrop - 0.2;
    const ud = thirsty.userData; resetPose(ud); ud.arms[0].rotation.z = -0.9 + Math.sin(t * 3) * 0.1; ud.body.rotation.z = -0.15; ud.arms[1].rotation.z = t > wWater ? -2.6 + Math.sin(t * 10) * 0.2 : 0; });
  dir.follow(T0(5), (t, u) => { const a = lerp(1.5, -0.3, u); return { pos: [TAP.x + Math.sin(a) * 3.0, lerp(0.9, 1.7, u), TAP.z + Math.cos(a) * 3.0 + 0.6], look: [TAP.x + 0.2, lerp(0.6, 1.0, u), TAP.z + 0.5] }; });
  // S6: harbour — track the ship, then swing onto the tanker train on the shore
  dir.follow(T0(6), (t, u) => { const k = (t - T0(6)) / D(6), sx = lerp(-40, 18, k); const sw = ease.inOut(clamp((k - 0.55) / 0.45)), a = lerp(-0.9, 0.5, clamp(k / 0.6));
    return { pos: [lerp(sx + Math.sin(a) * 24, 30, sw), lerp(6, 5, sw), lerp(HZ - 30 + Math.cos(a) * 24, HZ + 20, sw)], look: [lerp(sx + 2, 50, sw), lerp(3.0, 1.5, sw), lerp(HZ - 30, HZ + 8, sw)] }; });
  // S7: butter on the table
  dir.follow(T0(7), (t, u) => ({ pos: seg([RX - 1.6, 1.5, 1.3], [RX - 2.2, 1.3, 0.75], ease.inOut(u)), look: seg([RX - 3.2, 0.95, -0.4], [RX - 3.2, 0.95, -0.55], ease.inOut(u)) }));
  // S8: ice factory, conveyor, cart heading to the doors
  dir.follow(T0(8), (t, u) => ({ pos: seg([ICE.x + 9, 3.0, ICE.z + 16], [ICE.x - 6, 2.6, ICE.z + 17], ease.inOut(u)), look: seg([ICE.x - 2, 2.0, ICE.z + 5], [ICE.x - 10, 1.0, ICE.z + 12], ease.inOut(u)) }));
  // S9: hospital: push in on the sign, then slide along the glowing windows
  dir.follow(T0(9), (t, u) => { const c = HOSP, r = 0.5; const fwd = [Math.sin(r), Math.cos(r)], side = [Math.cos(r), -Math.sin(r)];
    const along = lerp(-6, 7, ease.inOut(u)), dist = lerp(18, 7, ease.inOut(u));
    return { pos: [c.x + fwd[0] * dist + side[0] * along, lerp(5, 2.8, u), c.z + fwd[1] * dist + side[1] * along], look: [c.x + side[0] * along * 0.7 + fwd[0] * 4, lerp(4.0, 2.2, u), c.z + side[1] * along * 0.7 + fwd[1] * 4] }; });
  // S10: X-ray gag
  dir.follow(T0(10), (t, u) => { const a = lerp(1.1, -0.7, ease.inOut(u)), R = lerp(4.6, 3.3, u); return { pos: [XR.x + Math.sin(a) * R, lerp(1.9, 1.15, u), Math.cos(a) * R], look: [XR.x + lerp(0.6, -0.6, u), 1.0, 0] }; }, 1.0);
  // S11: hall interior dolly
  dir.follow(T0(11), (t, u) => ({ pos: seg([HI.x - 10, 3.4, HI.z - 4.2], [HI.x - 4.5, 2.6, HI.z - 2.6], ease.inOut(u)), look: seg([HI.x + 6, 2.0, HI.z + 0.5], [HI.x + 7, 1.0, HI.z + 4.0], ease.inOut(u)) }));
  // S12–S13: busy street with the tram, then crane up and look south
  dir.follow(T0(12), (t, u) => { const k = clamp((t - T0(12)) / (D(12) + D(13))), tx = lerp(-34, 30, k); const up = ease.inOut(clamp((t - T0(13) + 0.3) / 2.6));
    return { pos: [tx - 7 + up * 2, lerp(1.8, 34, up), lerp(-3.8, -40, up)], look: [lerp(tx + 2, tx + 10, up), lerp(1.4, 6, up), lerp(0, 80, up)] }; });
  // S14: empty street, low glide
  dir.follow(T0(14), (t, u) => ({ pos: seg([-30, 1.3, 2.5], [6, 1.6, 2.2], ease.linear(u)), look: seg([-20, 1.4, -6], [16, 1.6, -7], ease.linear(u)) }));
  // S15: sand pours through the doorways (inside room A, looking into room B)
  dir.follow(T0(15), (t, u) => ({ pos: seg([RX - 5.5, 3.1, -1.9], [RX - 4.2, 3.3, -1.6], ease.inOut(u)), look: seg([RX + 1.5, 1.0, 0.2], [RX + 3.5, 1.2, 0.1], ease.inOut(u)) }));
  // TITLE: golden-hour hero over the buried town
  dir.follow(T0(TITLE), (t, u) => { const a = lerp(-0.9, -0.2, u), R = lerp(70, 54, u); return { pos: [Math.sin(a) * R, lerp(26, 18, u), Math.cos(a) * R], look: [0, 2, -10] }; });
  // LAST: Gus on the sand in room A, camera gliding alongside at a constant distance
  const gc = new THREE.Vector3(GF.x, GF.y + 0.82 * GSF, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = lerp(-0.6, 0.6, u), d = 2.95;
    const pos = [gc.x + Math.cos(a) * d * -0.2 + 1.2, gc.y + 0.25, gc.z - Math.cos(a) * d + Math.sin(a) * 0.6];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.69) };
  }, 0.5);

  // during the sand finale the house drift sizes apply in the title shot too
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wDiam, wYear, wTents, wBlast, wDunes3, wStone4, wDrop, wK, wButter, wIce, wFree, wX, wDino, wStage, wBowl, wThou, w1928, w270, w1956, wEmpty, wPour, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wStone, type: 'ding' }, { t: wDunes3, type: 'thud' }, { t: wScreen, type: 'pop' }, { t: wBowl + 0.4, type: 'thud' }, { t: wDino - 0.3, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

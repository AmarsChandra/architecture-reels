// Solar tower near Seville: a molten-salt power tower that keeps making power at midnight.
// Hook (blazing tower in a ring of mirrors, flash to night, lights still on), a tease (the secret is fertiliser),
// naive solar panels die at sunset, a battery mountain topples, the mirror ring pops up, the tower shoots up,
// scale jumps (40 storeys, 200+ pitches), the twist (light heats salt), the dive down the hot pipe, the thermos tank,
// Gus's game of statues with the mirrors, night falls, steam + turbine, frozen-salt danger, the cold tank loop,
// the round-the-clock time-lapse, golden reveal, Gus on a mirror at dusk. One block per sentence (T0(i)).
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, secret: 1, panels: 2, sunset: 3, batt: 4, ring: 5, tower: 6, scale: 7, twist: 8, salt: 9, tank: 10, gag1: 11, gag2: 12, night: 13, steam: 14, freeze: 15, cold: 16, finale: 17, reveal: 18, follow: 19 };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : END + 1);

  // ---------------- word times ----------------
  const wn = {
    solar0: wAt(/^solar/i, 0, 1.1), midnight: wAt(/^midnight/i, 0, 2.6),
    secret: wAt(/^secret/i, 1, T0(1) + 0.1), tank1: wAt(/^tank/i, 1, T0(1) + 1.1), farmers: wAt(/^farmer/i, 1, T0(1) + 1.7),
    panels2: wAt(/^panel/i, 2, T0(2) + 2.2),
    sunset: wAt(/^sunset/i, 3, T0(3) + 1.0), stop: wAt(/^stop/i, 3, T0(3) + 2.1), dark: wAt(/^dark/i, 3, T1(3) - 0.5),
    batteries: wAt(/^batter/i, 4, T0(4) + 0.9), pile: wAt(/^pile/i, 4, T0(4) + 2.1), mountain: wAt(/^mountain/i, 4, T1(4) - 0.6),
    ring: wAt(/^ring/i, 5, T0(5) + 1.1), n2650: wAt(/^(2|two)/i, 5, T0(5) + 1.6), flat: wAt(/^flat/i, 5, T1(5) - 1.6),
    tracks: wAt(/^track/i, 6, T0(6) + 0.2), aiming: wAt(/^aim/i, 6, T0(6) + 1.3), n140: wAt(/^(140|hundred|a)$/i, 6, T0(6) + 2.2),
    n40: wAt(/^(40|forty)/i, 7, T0(7) + 0.9), field7: wAt(/^field/i, 7, T0(7) + 2.6), n200: wAt(/^(200|two)/i, 7, T0(7) + 3.5),
    elec: wAt(/^electric/i, 8, T0(8) + 1.8), heats: wAt(/^heat/i, 8, T1(8) - 0.6),
    table: wAt(/^table/i, 9, T0(9) + 0.2), fert: wAt(/^fertili/i, 9, T0(9) + 1.4), n565: wAt(/^(565|five)/i, 9, T0(9) + 3.2),
    pours: wAt(/^pour/i, 10, T0(10) + 0.1), insulated: wAt(/^insulat/i, 10, T0(10) + 1.1), thermos: wAt(/^thermos/i, 10, T1(10) - 1.6),
    statues: wAt(/^statue/i, 11, T0(11) + 1.9),
    every: wAt(/^every/i, 12, T0(12) + 0.05), tilt: wAt(/^tilt/i, 12, T0(12) + 1.5), whips: wAt(/^whip/i, 12, T0(12) + 2.2), not12: wAt(/^not/i, 12, T1(12) - 0.9),
    sets: wAt(/^set/i, 13, T0(13) + 1.4), hot: wAt(/^hot/i, 13, T0(13) + 2.6), hours13: wAt(/^hour/i, 13, T1(13) - 0.5),
    steam: wAt(/^steam/i, 14, T0(14) + 0.9), turbine: wAt(/^turbine/i, 14, T0(14) + 2.1), n25k: wAt(/^(25|twenty)/i, 14, T0(14) + 3.3), homes: wAt(/^home/i, 14, T1(14) - 0.6),
    n220: wAt(/^(220|two)/i, 15, T0(15) + 1.5), freezes: wAt(/^freez/i, 15, T1(15) - 0.9),
    second: wAt(/^second/i, 16, T0(16) + 1.2), n290: wAt(/^(290|two)/i, 16, T0(16) + 2.1), climbs: wAt(/^climb/i, 16, T1(16) - 1.0),
    n15: wAt(/^(15|fifteen)/i, 17, T0(17) + 1.5), summer: wAt(/^summer/i, 17, T0(17) + 3.5), clock: wAt(/^clock/i, 17, T1(17) - 0.5),
  };
  const tFlash = wn.midnight - 0.18;

  // ---------------- layout ----------------
  const RCY = 131, RCH = 18, RCR = 6.5, SHAFT = 122;    // receiver centre / height / radius, shaft top
  const RECV = V3(0, RCY, 0);
  const HT = { x: 24, z: -16, r: 9, h: 13 }, CT = { x: 24, z: 16, r: 9, h: 11 };
  const HALL = { x: -30, z: -8, w: 18, h: 11, d: 12 };
  const SG = { x: -4, y: 3.5, z: -34, len: 14, r: 2.5 };
  const BLK = { x: -26, z: 24, w: 18, h: 140 };
  const TOWN = { x: -1060, z: -8, r: 150 };
  const HEAP = { x: -940, z: 200, r: 55, h: 62 };
  const PAN = { x0: -895, x1: -820, z0: -70, z1: 70 };
  const inLane = (x, z) => (z > 40 && Math.abs(x) < 16) || (x < -40 && Math.abs(z + 8) < 16);
  const RINGS = []; for (let i = 0; i < 26; i++) { const R = 60 + 18 * i + 0.45 * i * i, sp = 16 + 0.5 * i; RINGS.push({ R, n: Math.floor(2 * Math.PI * R / sp), off: (i % 2) * 0.5 }); }
  const HS = [], HMAP = RINGS.map(r => new Array(r.n).fill(-1));
  RINGS.forEach((r, ri) => { for (let k = 0; k < r.n; k++) { const a = (k + r.off) * 2 * Math.PI / r.n, x = Math.cos(a) * r.R, z = Math.sin(a) * r.R; if (inLane(x, z)) continue; HMAP[ri][k] = HS.length; HS.push({ x, z, a, ri, k }); } });
  const PH = 5.5;                                       // panel centre height

  const world = new THREE.Group(); scene.add(world);

  // ---------------- sky: 0 day, 1 golden, 2 dusk, 3 night ----------------
  const PAL = [
    { top: '#cfe4f6', hor: '#f2f6f9', sun: 0xfff6e8, si: 2.6, hi: 1.5, hs: 0xffffff, hg: 0xc9bca5, el: 1.0 },
    { top: '#f3b98a', hor: '#ffe2b8', sun: 0xffb46b, si: 2.4, hi: 1.05, hs: 0xffeedd, hg: 0xc9a985, el: 0.42 },
    { top: '#4d5492', hor: '#f3a06e', sun: 0xff8a50, si: 1.3, hi: 0.85, hs: 0xc4b4e0, hg: 0x8a6f60, el: 0.14 },
    { top: '#14224c', hor: '#3c5388', sun: 0xb4c4ff, si: 1.0, hi: 1.0, hs: 0xa8bbec, hg: 0x55566a, el: 0.9 },
  ];
  const skyCache = new Map(), _c1 = new THREE.Color(), _c2 = new THREE.Color();
  const lerpHex = (a, b, k) => _c1.set(a).lerp(_c2.set(b), k).getHexString();
  let sunEl = 1, todNow = 0;
  function setSky(tod) {
    tod = clamp(tod, 0, 3); todNow = tod;
    const q = Math.round(tod * 50) / 50, i = Math.min(2, Math.floor(q)), f = q - i, A = PAL[i], B = PAL[i + 1];
    if (!skyCache.has(q)) {
      const c = document.createElement('canvas'); c.width = 2; c.height = 512;
      const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
      gr.addColorStop(0, '#' + lerpHex(A.top, B.top, f)); gr.addColorStop(0.55, '#' + lerpHex(A.hor, B.hor, f)); gr.addColorStop(1, '#' + lerpHex(A.hor, B.hor, f));
      g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; skyCache.set(q, tx);
    }
    scene.background = skyCache.get(q);
    scene.fog.color.set('#' + lerpHex(A.hor, B.hor, f));
    sun.color.set(A.sun).lerp(_c2.set(B.sun), f); sun.intensity = lerp(A.si, B.si, f);
    hemi.intensity = lerp(A.hi, B.hi, f); hemi.color.set(A.hs).lerp(_c2.set(B.hs), f); hemi.groundColor.set(A.hg).lerp(_c2.set(B.hg), f);
    sunEl = lerp(A.el, B.el, f);
  }
  const night = () => clamp((todNow - 1.8) / 1.0);        // 0 by day, 1 at night
  const dayK = () => 1 - clamp((todNow - 1.2) / 1.2);    // sunlight strength for the receiver
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 150, y + 240 * sunEl + 15, z + 120); sun.target.updateMatrixWorld(); };

  // stars + moon (follow the camera)
  const sky = new THREE.Group(); scene.add(sky);
  {
    const r = rng(77), pos = [];
    for (let n = 0; n < 260; n++) { const a = r() * 6.283, e = 0.08 + r() * 1.3, R = 1400; pos.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sky.userData.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    sky.add(sky.userData.stars);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(34, 28), new THREE.MeshBasicMaterial({ color: 0xf4f1e2, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    moon.position.set(-700, 520, -950); sky.add(moon); sky.userData.moon = moon;
  }

  // ---------------- ground, farmland, field ----------------
  const dustDraw = base => (g, w, h) => { const r = rnd(3); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let n = 0; n < 140; n++) { const x = r() * w, y = r() * h, rx = 8 + r() * 26, ry = 5 + r() * 16; g.fillStyle = r() > 0.5 ? 'rgba(130,105,70,0.20)' : 'rgba(255,248,230,0.22)'; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, r() * 3, 0, 6.3); g.fill(); } } for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(120,95,60,0.18)' : 'rgba(255,250,235,0.2)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); } };
  const dustTex = canvasTex(256, 256, dustDraw('#d3c3a1'));
  dustTex.repeat.set(300, 300);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ map: dustTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
  {
    // farmland patches outside the field and the town
    const list = [], r = rng(8), cols = [0xd8c07a, 0xa9b56a, 0xc99b62, 0x8f9e5c, 0xe0cf92, 0xb8a46a];
    for (let x = -2600; x < 2600; x += 150) for (let z = -2600; z < 2600; z += 150) {
      const cx = x + 75 + (r() - 0.5) * 30, cz = z + 75 + (r() - 0.5) * 30;
      if (Math.hypot(cx, cz) < 880 || Math.hypot(cx - TOWN.x, cz - TOWN.z) < TOWN.r + 90 || (cx < -780 && cx > -1020 && cz > -120 && cz < 440)) continue;
      list.push({ p: [cx, 0.06, cz], s: [130 + r() * 15, 0.1, 130 + r() * 15], ry: (r() - 0.5) * 0.15, c: cols[Math.floor(r() * 6)] });
    }
    instBoxes(world, new THREE.MeshStandardMaterial({ roughness: 1 }), list, false);
  }
  const fdTex = canvasTex(256, 256, dustDraw('#e2d6bc')); fdTex.repeat.set(70, 70);
  const fieldDisc = new THREE.Mesh(new THREE.CircleGeometry(830, 64), new THREE.MeshStandardMaterial({ map: fdTex, roughness: 1 }));
  fieldDisc.rotation.x = -Math.PI / 2; fieldDisc.position.y = 0.04; fieldDisc.receiveShadow = true; world.add(fieldDisc);
  // lanes (gravel tracks)
  const laneMat = new THREE.MeshStandardMaterial({ color: 0xc9b48c, roughness: 1 });

  // ---------------- tower ----------------
  const towerG = new THREE.Group(); world.add(towerG);
  const conc = new THREE.MeshStandardMaterial({ map: canvasTex(128, 256, (g, w, h) => { const r = rnd(5); g.fillStyle = '#d9d3c8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(120,110,100,0.18)'; g.fillRect(0, y, w, 2); } for (let n = 0; n < 300; n++) { g.fillStyle = r() > 0.5 ? 'rgba(90,80,70,0.06)' : 'rgba(255,255,255,0.08)'; g.fillRect(r() * w, r() * h, 3, 3); } }), roughness: 0.9 });
  conc.map.repeat.set(4, 6);
  meshBox(towerG, new THREE.CylinderGeometry(6, 8, SHAFT, 24), conc, [0, SHAFT / 2, 0]);
  meshBox(towerG, new THREE.CylinderGeometry(8.8, 8.8, 1.4, 24), kit.mat(0x8f9399), [0, SHAFT + 0.7, 0]);
  const recvMat = new THREE.MeshStandardMaterial({ color: 0x4a4644, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0 });
  meshBox(towerG, new THREE.CylinderGeometry(RCR - 0.4, RCR - 0.4, RCH, 24), kit.mat(0x2f2c2a), [0, RCY, 0]);
  const tubes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.42, RCH, 6), recvMat, 64);
  { const d = new THREE.Object3D(); for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; d.position.set(Math.cos(a) * RCR, RCY, Math.sin(a) * RCR); d.updateMatrix(); tubes.setMatrixAt(i, d.matrix); } }
  towerG.add(tubes);
  meshBox(towerG, new THREE.CylinderGeometry(7.6, 7.6, 3, 24), kit.mat(0xa7abb0), [0, RCY + RCH / 2 + 1.5, 0]);
  meshBox(towerG, new THREE.CylinderGeometry(1.2, 1.2, 5, 8), kit.mat(0x8a8e93), [0, RCY + RCH / 2 + 5, 0]);
  const aviation = meshBox(towerG, new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3020 }), [0, RCY + RCH / 2 + 8, 0], false);
  const haloTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,240,190,0.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.position.copy(RECV); halo.renderOrder = 5; towerG.add(halo);
  // pipes up the tower (riser + downcomer) with flowing glow
  const flowTex = (hot) => canvasTex(16, 128, (g, w, h) => { g.fillStyle = hot ? '#ff8a2c' : '#c2553a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, hot ? '#ff8a2c' : '#c2553a'); gr.addColorStop(0.5, hot ? '#ffbf6a' : '#d97a58'); gr.addColorStop(1, hot ? '#ff8a2c' : '#c2553a'); g.fillStyle = gr; g.fillRect(0, y, w, 64); } });
  const pipes = [];
  const pipeGeo = new THREE.CylinderGeometry(0.8, 0.8, 1, 10, 1, false).translate(0, 0.5, 0);
  function pipe(parent, pts, hot) {
    const out = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const A = V3(...pts[i]), B = V3(...pts[i + 1]), len = A.distanceTo(B);
      const tx = flowTex(hot); tx.repeat.set(1, len / 9);
      const m = new THREE.Mesh(pipeGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: hot ? 0.85 : 0.55, roughness: 0.6 }));
      m.castShadow = true; parent.add(m); setRod(m, A, B); out.push({ m, tx, len, hot });
    }
    pipes.push(...out); return out;
  }
  const DOWN = [[9.2, SHAFT, -2.2], [9.2, 15, -2.2], [24, 15, -2.2], [24, 15, -16]];
  const RISE = [[24, 2, 7], [24, 2, 2.2], [9.2, 2, 2.2], [9.2, SHAFT, 2.2]];
  const HOTSG = [[24, 2, -25.2], [24, 2, -34], [3, 2, -34]];
  pipe(towerG, DOWN, true); pipe(towerG, RISE, false); pipe(world, HOTSG, true);
  const pathPt = (pts, u) => {   // point at fraction u along a polyline
    let L = 0; const seg = []; for (let i = 0; i + 1 < pts.length; i++) { const l = V3(...pts[i]).distanceTo(V3(...pts[i + 1])); seg.push(l); L += l; }
    let d = clamp(u) * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) return V3(...pts[i]).lerp(V3(...pts[i + 1]), clamp(d / seg[i])); d -= seg[i]; }
  };
  // hero blob that the camera follows (down the hot pipe, up the cold pipe)
  const blob = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffb060, emissive: 0xff7a1a, emissiveIntensity: 1.6 }));
  world.add(blob);

  // ---------------- tanks ----------------
  function tank(T, hot) {
    const g = new THREE.Group(); g.position.set(T.x, 0, T.z); world.add(g);
    const clad = new THREE.MeshStandardMaterial({ color: 0xd6dade, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
    const full = meshBox(g, new THREE.CylinderGeometry(T.r, T.r, T.h, 32), clad, [0, T.h / 2, 0]);
    const dome = meshBox(g, new THREE.SphereGeometry(T.r, 32, 8, 0, Math.PI * 2, 0, 0.42), kit.mat(0xc9ced3), [0, T.h - T.r * Math.cos(0.42), 0]);
    const ribs = []; for (let y = 2.5; y < T.h; y += 2.6) ribs.push(meshBox(g, new THREE.CylinderGeometry(T.r + 0.12, T.r + 0.12, 0.25, 32), kit.mat(0xa9aeb4), [0, y, 0], false));
    // cutaway version (opening rotated toward the camera every frame)
    const cut = new THREE.Group(); g.add(cut);
    const open = (r, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, T.h, 40, 1, true, 1.0, Math.PI * 2 - 2.0), mat); m.position.y = T.h / 2; m.castShadow = true; m.receiveShadow = true; cut.add(m); return m; };
    open(T.r, clad); open(T.r - 0.55, new THREE.MeshStandardMaterial({ color: 0xe8c45c, roughness: 1, side: THREE.DoubleSide })); open(T.r - 0.8, new THREE.MeshStandardMaterial({ color: 0x5a5f66, roughness: 0.7, side: THREE.DoubleSide }));
    // cut faces (rims) so the layers read
    for (const a of [1.0, Math.PI * 2 - 1.0]) { const m = meshBox(cut, new THREE.BoxGeometry(0.85, T.h, 0.12), kit.mat(0xe8c45c), [0, T.h / 2, 0], false); m.position.set(Math.sin(a) * (T.r - 0.42), T.h / 2, Math.cos(a) * (T.r - 0.42)); m.rotation.y = a + Math.PI / 2; }
    meshBox(cut, new THREE.CylinderGeometry(T.r - 0.8, T.r - 0.8, 0.4, 32), kit.mat(0x5a5f66), [0, 0.2, 0], false);
    const saltMat = hot ? new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff6a00, emissiveIntensity: 1.25, roughness: 0.4 }) : new THREE.MeshStandardMaterial({ color: 0xc8583a, emissive: 0x8a2a10, emissiveIntensity: 0.9, roughness: 0.4 });
    const salt = new THREE.Mesh(new THREE.CylinderGeometry(T.r - 0.9, T.r - 0.9, 1, 32).translate(0, 0.5, 0), saltMat); salt.position.y = 0.4; cut.add(salt);
    const surf = new THREE.Mesh(new THREE.CircleGeometry(T.r - 0.9, 32), new THREE.MeshBasicMaterial({ color: hot ? 0xffd48a : 0xe07a50 })); surf.rotation.x = -Math.PI / 2; cut.add(surf);
    return { g, full, dome, ribs, cut, salt, surf, T, setCut(on) { full.visible = dome.visible = !on; ribs.forEach(r => r.visible = !on); cut.visible = on; }, level(k) { const y = 0.4 + (T.h - 1.4) * clamp(k, 0.02, 1); salt.scale.y = y - 0.4; surf.position.y = y + 0.02; } };
  }
  const hotT = tank(HT, true), coldT = tank(CT, false);
  // pour stream into the hot tank (cutaway shots)
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1, 10).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffb04a })); stream.position.set(HT.x, 15, HT.z); world.add(stream);
  // thermos cap (gag-free visual joke for "thermos flask")
  const cap = new THREE.Group(); world.add(cap);
  meshBox(cap, new THREE.CylinderGeometry(HT.r + 0.5, HT.r + 0.5, 3.6, 32), kit.mat(0xd8432f, { roughness: 0.5 }), [0, 1.8, 0]);
  meshBox(cap, new THREE.CylinderGeometry(HT.r - 1.5, HT.r + 0.2, 3.2, 32), kit.mat(0xe85a40, { roughness: 0.5 }), [0, 5.2, 0]);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const m = meshBox(cap, new THREE.BoxGeometry(0.4, 3.0, 0.5), kit.mat(0xb8341f), [Math.cos(a) * (HT.r + 0.6), 0.3, Math.sin(a) * (HT.r + 0.6)], false); m.rotation.y = -a; }
  const band = meshBox(world, new THREE.CylinderGeometry(HT.r + 0.25, HT.r + 0.25, 2.2, 32, 1, true), kit.mat(0xd8432f, { roughness: 0.5 }), [HT.x, 4, HT.z], false);

  // ---------------- power block: steam generator, turbine hall, stack ----------------
  const hallG = new THREE.Group(); hallG.position.set(HALL.x, 0, HALL.z); world.add(hallG);
  const wallMat = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e9e4da'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(120,120,120,0.16)'; g.fillRect(x, 0, 2, h); } }), roughness: 0.85, side: THREE.DoubleSide });
  wallMat.map.repeat.set(3, 1);
  const hw = {};
  hw.back = meshBox(hallG, new THREE.BoxGeometry(HALL.w, HALL.h, 0.4), wallMat, [0, HALL.h / 2, -HALL.d / 2]);
  hw.front = meshBox(hallG, new THREE.BoxGeometry(HALL.w, HALL.h, 0.4), wallMat, [0, HALL.h / 2, HALL.d / 2]);
  hw.l = meshBox(hallG, new THREE.BoxGeometry(0.4, HALL.h, HALL.d), wallMat, [-HALL.w / 2, HALL.h / 2, 0]);
  hw.r = meshBox(hallG, new THREE.BoxGeometry(0.4, HALL.h, HALL.d), wallMat, [HALL.w / 2, HALL.h / 2, 0]);
  hw.roof = meshBox(hallG, new THREE.BoxGeometry(HALL.w + 0.8, 0.5, HALL.d + 0.8), kit.mat(0x7d8a96), [0, HALL.h + 0.25, 0]);
  meshBox(hallG, new THREE.BoxGeometry(HALL.w - 0.5, 0.2, HALL.d - 0.5), kit.mat(0x9aa0a6), [0, 0.1, 0], false);
  // turbine: casing halves, rotor with bladed discs, generator
  meshBox(hallG, new THREE.BoxGeometry(12, 1.2, 4.4), kit.mat(0x5d6670), [-1, 0.6, 0]);
  const casing = meshBox(hallG, new THREE.CylinderGeometry(2.3, 2.3, 10, 20, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3f7f9a, side: THREE.DoubleSide, roughness: 0.5 }), [-1.5, 3.4, 0]);
  casing.rotation.z = Math.PI / 2; casing.rotation.x = Math.PI;
  const rotor = new THREE.Group(); rotor.position.set(-1.5, 3.4, 0); hallG.add(rotor);
  meshBox(rotor, new THREE.CylinderGeometry(0.4, 0.4, 13, 10), kit.mat(0xb7bcc2, { metalness: 0.4, roughness: 0.4 }), [0, 0, 0]).rotation.z = Math.PI / 2;
  [-3.5, -1, 1.5, 3.8].forEach((x, j) => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, rr = 1.0 + j * 0.22; const m = meshBox(rotor, new THREE.BoxGeometry(0.18, rr, 0.55), kit.mat(j % 2 ? 0xd9b25a : 0xc9cfd5, { metalness: 0.3, roughness: 0.4 }), [x, Math.cos(a) * (0.35 + rr / 2), Math.sin(a) * (0.35 + rr / 2)], false); m.rotation.x = -a; m.rotation.y = 0.5; } });
  meshBox(hallG, new THREE.BoxGeometry(3.4, 3.6, 3.6), kit.mat(0x4f8a5a), [6, 1.8 + 0.4, 0]);
  const hallLight = new THREE.PointLight(0xffe6b0, 0, 40, 1.2); hallLight.position.set(0, 9, 2); hallG.add(hallLight);
  const stackTop = V3(HALL.x + 6, HALL.h + 9, HALL.z - 3);
  meshBox(world, new THREE.CylinderGeometry(1.1, 1.4, 9, 12), kit.mat(0xb2b6bb), [stackTop.x, HALL.h + 4.5, stackTop.z]);
  // steam generator drum + supports + steam pipe to the hall
  const sgM = meshBox(world, new THREE.CylinderGeometry(SG.r, SG.r, SG.len, 18), kit.mat(0xb0b5ba, { metalness: 0.2, roughness: 0.5 }), [SG.x, SG.y, SG.z]); sgM.rotation.z = Math.PI / 2;
  for (const dx of [-5, 5]) meshBox(world, new THREE.BoxGeometry(1, 1.4, 3), kit.mat(0x6c7076), [SG.x + dx, 0.7, SG.z]);
  for (const [A, B] of [[[SG.x - SG.len / 2, 4, SG.z], [-28, 4, SG.z]], [[-28, 4, SG.z], [-28, 4, HALL.z - HALL.d / 2]]]) { const m = new THREE.Mesh(pipeGeo, kit.mat(0xc8ccd0)); m.userData.r = 0.75; world.add(m); setRod(m, V3(...A), V3(...B)); }
  // steam puffs (stack + generator vent)
  const NP = 60, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.85 }), NP); puffs.frustumCulled = false; world.add(puffs);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  // floodlights around the power block (on at night)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
  for (const [x, z] of [[14, -30], [36, 0], [-14, 14], [-14, -26], [10, 30], [-40, 8]]) { meshBox(world, new THREE.BoxGeometry(0.3, 9, 0.3), kit.mat(0x666a70), [x, 4.5, z], false); meshBox(world, new THREE.BoxGeometry(1.4, 0.6, 1.4), lampMat, [x, 9.2, z], false); }
  // workers
  const workers = []; { const r = rng(21); for (let n = 0; n < 8; n++) { const p = kit.person(world, [0, 0, 0]); p.children[0].material = kit.mat([0xf2a33a, 0x3e6fb0, 0xf2f2f2][n % 3]); workers.push({ p, a: r() * 6.28, R: 14 + r() * 26, v: (r() - 0.5) * 0.3 }); } }

  // ---------------- 40-storey block (scale comparison) ----------------
  const winTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#9fb7c9'; g.fillRect(0, 0, w, h); g.fillStyle = '#dfe6ea'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 4); for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h); });
  winTex.repeat.set(4, 40);
  const blockG = new THREE.Group(); blockG.position.set(BLK.x, 0, BLK.z); world.add(blockG);
  meshBox(blockG, new THREE.BoxGeometry(BLK.w, BLK.h, BLK.w), new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.5 }), [0, BLK.h / 2, 0]);
  meshBox(blockG, new THREE.BoxGeometry(BLK.w + 0.6, 1.5, BLK.w + 0.6), kit.mat(0x6f7a84), [0, BLK.h + 0.75, 0]);

  // ---------------- heliostats (instanced) ----------------
  const NH = HS.length;
  const pedM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, PH, 6).translate(0, PH / 2, 0), kit.mat(0x9a9890), NH);
  const panM = new THREE.InstancedMesh(new THREE.BoxGeometry(11.5, 9.5, 0.22), new THREE.MeshStandardMaterial({ color: 0xa6c0d6, roughness: 0.32, metalness: 0.15, emissive: 0x8eaac4, emissiveIntensity: 0.22, flatShading: true }), NH);
  const backM = new THREE.InstancedMesh(new THREE.BoxGeometry(10.9, 8.9, 0.3), kit.mat(0xb3ada0), NH);
  for (const m of [pedM, panM, backM]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; world.add(m); }
  const sunDir = V3(0.45, 0.75, 0.48).normalize();
  const aimQ = [], flatQ = [];
  {
    const d = new THREE.Object3D();
    HS.forEach((h, i) => {
      const p = V3(h.x, PH, h.z), toR = RECV.clone().sub(p).normalize(), n = toR.add(sunDir).normalize();
      d.position.copy(p); d.lookAt(p.clone().add(n)); aimQ.push(d.quaternion.clone());
      const inw = V3(-h.x, 0, -h.z).normalize().multiplyScalar(0.25); d.lookAt(p.clone().add(V3(inw.x, 1, inw.z))); flatQ.push(d.quaternion.clone());
      d.quaternion.identity(); d.position.set(h.x, 0, h.z); d.scale.set(1, 1, 1); d.updateMatrix(); pedM.setMatrixAt(i, d.matrix);
    });
  }
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const backOff = new THREE.Matrix4().makeTranslation(0, 0, -0.28);
  const extra = new Map();          // instance -> {yaw, pitch} (gag)
  let ENDI = -1;                     // instance stowed flat for the ending
  function setHelio(i, pop, tilt, grow) {
    const h = HS[i];
    _q.copy(flatQ[i]).slerp(aimQ[i], tilt);
    if (i === ENDI) _q.identity().setFromEuler(_e.set(-Math.PI / 2, 0, 0));
    const ex = extra.get(i); if (ex) { _q2.setFromEuler(_e.set(ex.pitch, ex.yaw, 0)); _q.multiply(_q2); }
    _p.set(h.x, lerp(0.5, PH, grow), h.z); _s.setScalar(Math.max(0.001, pop));
    _m.compose(_p, _q, _s); panM.setMatrixAt(i, _m); _m2.multiplyMatrices(_m, backOff); backM.setMatrixAt(i, _m2);
    _m.compose(_p.set(h.x, 0, h.z), _q2.identity(), _s.set(Math.max(0.001, pop), Math.max(0.001, grow * pop), Math.max(0.001, pop))); pedM.setMatrixAt(i, _m);
  }
  const ringPop = (t, ri) => t < T0(SN.panels) ? 1 : t < T0(SN.ring) ? 0 : t >= T0(SN.tower) ? 1 : ease.back(clamp((t - T0(SN.ring) - 0.15 - ri * 0.1) / 0.45));
  const tiltK = t => t < T0(SN.panels) ? 1 : t < T0(SN.tower) ? 0 : prog(t, wn.tracks - 0.1, 1.5);
  const mirrorsOn = t => t < T0(SN.panels) || t >= T0(SN.ring);
  // beams (from a set of mirrors to the receiver)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const beams = [];
  { const r = rng(5); const geo = new THREE.CylinderGeometry(0.25, 1.1, 1, 6, 1, true).translate(0, 0.5, 0);
    for (let n = 0; n < 55; n++) { const i = Math.floor(r() * NH); const h = HS[i]; if (h.ri > 16) { n--; continue; } const m = new THREE.Mesh(geo, beamMat); world.add(m); const a = r() * 6.283; setRod(m, V3(h.x, PH, h.z), V3(Math.cos(a) * 3, RCY + (r() - 0.5) * 12, Math.sin(a) * 3)); beams.push(m); } }

  // ---------------- naive solar panels ----------------
  const panelTex = canvasTex(64, 32, (g, w, h) => { g.fillStyle = '#2d4f86'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(170,200,240,0.18)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h); g.fillRect(0, 16, w, 1); });
  const pvMat = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.35, metalness: 0.2, emissive: 0x2a4a80, emissiveIntensity: 0.25 });
  const PV = []; for (let x = PAN.x0; x <= PAN.x1; x += 7) for (let z = PAN.z0; z <= PAN.z1; z += 4.4) PV.push({ x, z, row: Math.round((x - PAN.x0) / 7) });
  const pvM = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.12, 4.2), pvMat, PV.length); pvM.castShadow = true; pvM.receiveShadow = true; pvM.frustumCulled = false; world.add(pvM);
  const pvLeg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 1.2, 0.15), kit.mat(0x8a8d90), PV.length); pvLeg.frustumCulled = false; world.add(pvLeg);
  const pvPop = (t, row) => t < T0(SN.panels) || t >= T0(SN.ring) ? 0 : ease.back(clamp((t - T0(SN.panels) - 0.1 - (11 - row) * 0.13) / 0.4));
  function setPV(t) {
    PV.forEach((p, i) => {
      const k = pvPop(t, p.row);
      _m.compose(_p.set(p.x, 1.4, p.z), _q.setFromEuler(_e.set(0, 0, 0.45)), _s.setScalar(Math.max(0.001, k))); pvM.setMatrixAt(i, _m);
      _m.compose(_p.set(p.x - 0.3, 0.6 * k, p.z), _q.identity(), _s.set(1, Math.max(0.001, k), 1)); pvLeg.setMatrixAt(i, _m);
    });
    pvM.instanceMatrix.needsUpdate = pvLeg.instanceMatrix.needsUpdate = true;
  }

  // ---------------- town (whitewashed houses, terracotta roofs, windows) ----------------
  const houses = [], wins = [];
  {
    const r = rng(14);
    for (let x = TOWN.x - TOWN.r; x <= TOWN.x + TOWN.r; x += 14) for (let z = TOWN.z - TOWN.r; z <= TOWN.z + TOWN.r; z += 14) {
      const gx = Math.round((x - TOWN.x) / 14), gz = Math.round((z - TOWN.z) / 14);
      if (gx % 4 === 0 || gz % 3 === 0) continue;             // streets
      if (Math.hypot(x - TOWN.x, z - TOWN.z) > TOWN.r * (0.85 + r() * 0.2)) continue;
      if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;   // plaza
      const w = 10 + r() * 3, d = 10 + r() * 3, h = 5.5 + Math.floor(r() * 3) * 3;
      houses.push({ p: [x, h / 2, z], s: [w, h, d], h, w, d, x, z });
      for (const [fx, fz, ry] of [[w / 2 + 0.05, 0, Math.PI / 2], [-w / 2 - 0.05, 0, -Math.PI / 2], [0, d / 2 + 0.05, 0], [0, -d / 2 - 0.05, Math.PI]]) for (let f = 0; f < h / 3 - 0.5; f++) for (const o of [-2.2, 2.2]) {
        const ox = ry === 0 || ry === Math.PI ? o : 0, oz = ry === 0 || ry === Math.PI ? 0 : o;
        wins.push({ p: [x + fx + ox, 1.9 + f * 3, z + fz + oz], ry, x, r: r() });
      }
    }
    instBoxes(world, kit.mat(0xf3efe6), houses.map(o => ({ p: o.p, s: o.s })));
    instBoxes(world, kit.mat(0xc2693f), houses.map(o => ({ p: [o.x, o.h + 0.35, o.z], s: [o.w + 0.8, 0.7, o.d + 0.8] })));
  }
  const winM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), wins.length); winM.frustumCulled = false; world.add(winM);
  wins.forEach((w, i) => { _m.compose(_p.set(...w.p), _q.setFromEuler(_e.set(0, w.ry, 0)), _s.set(1, 1, 1)); winM.setMatrixAt(i, _m); winM.setColorAt(i, _c1.set(0x55606c)); });
  const winOn = new THREE.Color(0xffcf73), winDay = new THREE.Color(0x5f6a76), winOff = new THREE.Color(0x1c2230);
  let winKey = '';
  function setWindows(lit, offWave) {        // lit 0..1 (night), offWave: -1 none, else x threshold (houses west of it are dark)
    const key = lit.toFixed(2) + '|' + offWave.toFixed(0); if (key === winKey) return; winKey = key;
    wins.forEach((w, i) => { const dark = offWave > -1e8 && w.x > offWave; const on = !dark && w.r < 0.8; winM.setColorAt(i, _c1.copy(winDay).lerp(dark ? winOff : on ? winOn : winOff, lit)); });
    winM.instanceColor.needsUpdate = true;
  }
  // street lamps glow (plaza) + cars
  const cars = []; { const r = rng(4); for (let n = 0; n < 12; n++) { const c = kit.car(world, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x3a3f47][n % 5]); cars.push({ c, row: TOWN.z + (Math.floor(r() * 7) - 3) * 42, ph: r() * 400, v: 9 + r() * 5, d: r() > 0.5 ? 1 : -1 }); } }
  const townPeople = kit.crowd(world, 16, [TOWN.x - 12, TOWN.z - 12, TOWN.x + 12, TOWN.z + 12], 0, 9);

  // ---------------- power line: pylons + wires + pulses ----------------
  const PYX = []; for (let x = -70; x > TOWN.x + TOWN.r; x -= 100) PYX.push(x);
  const WY = 24, wireZ = [HALL.z - 4, HALL.z + 4];
  for (const x of PYX) {
    meshBox(world, new THREE.CylinderGeometry(0.5, 1.6, 26, 4), kit.mat(0x8c9096), [x, 13, HALL.z]);
    meshBox(world, new THREE.BoxGeometry(0.6, 0.6, 11), kit.mat(0x8c9096), [x, 24.5, HALL.z]);
  }
  const wireY = x => { let i = 0; while (i + 1 < PYX.length && x < PYX[i + 1]) i++; const a = PYX[i], b = PYX[Math.min(i + 1, PYX.length - 1)]; if (a === b) return WY; const u = (x - a) / (b - a); return WY - 6 * 4 * u * (1 - u); };
  for (const z of wireZ) {
    const pts = []; for (let x = PYX[0]; x >= PYX[PYX.length - 1]; x -= 5) pts.push(V3(x, wireY(x), z));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.12, 4), kit.mat(0x30343a)); world.add(m);
  }
  const NPU = 24, pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }), NPU); pulses.frustumCulled = false; world.add(pulses);

  // ---------------- battery mountain ----------------
  const BAT = [];
  {
    const r = rng(33);
    for (let n = 0; n < 700; n++) {
      const hy = Math.pow(r(), 1.6) * HEAP.h * 0.95, rad = (1 - hy / HEAP.h) * HEAP.r * Math.sqrt(0.35 + 0.65 * r()), a = r() * 6.283;
      BAT.push({ x: HEAP.x + Math.cos(a) * rad, y: hy + 2, z: HEAP.z + Math.sin(a) * rad, rx: r() * 3, ry: r() * 6.28, rz: (r() - 0.5) * 3, td: hy / HEAP.h, a, vr: 6 + r() * 16, vy: 4 + r() * 10, spin: (r() - 0.5) * 8 });
    }
  }
  const batBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.1, 2.1, 7.5, 12), kit.mat(0x34363c, { roughness: 0.5 }), BAT.length);
  const batTop = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.14, 2.14, 2.6, 12).translate(0, 2.45, 0), kit.mat(0xf0a030, { roughness: 0.45 }), BAT.length);
  const batNub = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 0.75, 0.9, 10).translate(0, 4.2, 0), kit.mat(0xc8ccd0, { metalness: 0.5, roughness: 0.3 }), BAT.length);
  for (const m of [batBody, batTop, batNub]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; world.add(m); }
  const tTopple = wn.mountain + 0.15;
  function setBatteries(t) {
    BAT.forEach((b, i) => {
      const t0 = wn.batteries - 0.25 + b.td * (wn.mountain - wn.batteries + 0.1) + (i % 7) * 0.02;
      const k = clamp((t - t0) / 0.38);
      if (k <= 0) { batBody.setMatrixAt(i, ZERO); batTop.setMatrixAt(i, ZERO); batNub.setMatrixAt(i, ZERO); return; }
      let x = b.x, y = b.y + (1 - ease.in(k)) * 90, z = b.z, rx = b.rx, rz = b.rz;
      if (t > tTopple) {           // the heap slumps and spills
        const d = t - tTopple, lean = 0.6 + 0.4 * (b.y / HEAP.h);
        const dirx = Math.cos(b.a) * 0.5 + 0.1, dirz = Math.sin(b.a) * 0.5 + 0.9;
        x += dirx * b.vr * d * lean * 1.4; z += dirz * b.vr * d * lean * 1.4;
        y = Math.max(2.1, y + b.vy * d * 0.6 - 9.8 * d * d * 1.1 * lean);
        rx += b.spin * d; rz += b.spin * d * 0.7;
      }
      _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, b.ry, rz)), _s.set(1, 1, 1));
      batBody.setMatrixAt(i, _m); batTop.setMatrixAt(i, _m); batNub.setMatrixAt(i, _m);
    });
    for (const m of [batBody, batTop, batNub]) m.instanceMatrix.needsUpdate = true;
  }

  // ---------------- pitch overlay (scale) ----------------
  const pitches = [];
  for (let x = -840; x <= 840; x += 105) for (let z = -840; z <= 840; z += 68) if (Math.hypot(x, z) < 800) pitches.push({ x, z, d: Math.hypot(x, z), c: ((Math.round(x / 105) + Math.round(z / 68)) & 1) });
  const pitchM = new THREE.InstancedMesh(new THREE.BoxGeometry(102, 0.3, 65), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 }), pitches.length);
  pitches.forEach((p, i) => pitchM.setColorAt(i, _c1.set(p.c ? 0x5fae4a : 0x79c25c))); pitchM.frustumCulled = false; world.add(pitchM);
  function setPitches(t) {
    pitches.forEach((p, i) => { const k = ease.back(clamp((t - wn.field7 - 0.1 - p.d / 800 * 1.1) / 0.3)); _m.compose(_p.set(p.x, 13, p.z), _q.identity(), _s.set(Math.max(0.001, k), 1, Math.max(0.001, k))); pitchM.setMatrixAt(i, _m); });
    pitchM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- salt shaker + fertiliser sack (s9) ----------------
  const shaker = new THREE.Group(); world.add(shaker);
  meshBox(shaker, new THREE.CylinderGeometry(1.5, 1.7, 4.2, 18), new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.2, transparent: true, opacity: 0.92 }), [0, 2.1, 0]);
  meshBox(shaker, new THREE.SphereGeometry(1.55, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xc0c6cc, { metalness: 0.6, roughness: 0.3 }), [0, 4.2, 0]);
  meshBox(shaker, new THREE.CylinderGeometry(1.35, 1.55, 3.4, 18), kit.mat(0xffffff), [0, 1.8, 0]);
  const sack = new THREE.Group(); world.add(sack);
  const sackTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#dccb9e'; g.fillRect(0, 0, w, h); g.fillStyle = '#4f8a3a'; g.beginPath(); g.ellipse(64, 60, 22, 34, 0.6, 0, 6.3); g.fill(); g.strokeStyle = '#2f5a24'; g.lineWidth = 4; g.beginPath(); g.moveTo(48, 88); g.lineTo(80, 34); g.stroke(); });
  meshBox(sack, new THREE.BoxGeometry(3.4, 4.6, 1.8), new THREE.MeshStandardMaterial({ map: sackTex, roughness: 1 }), [0, 2.3, 0]);
  meshBox(sack, new THREE.BoxGeometry(2.6, 0.6, 1.2), kit.mat(0xcab88a), [0, 4.85, 0]);
  const pellets = instBoxes(sack, kit.mat(0xf6f2ea), Array.from({ length: 40 }, (_, n) => ({ p: [Math.cos(n) * (1 + (n % 5) * 0.35), 0.3 + (n % 3) * 0.25, 1.4 + Math.sin(n) * 0.8], s: [0.35, 0.35, 0.35] })), true, new THREE.SphereGeometry(0.5, 6, 5));

  // ---------------- freezing pipe crust (s15) ----------------
  const FRZ = { x0: 22.5, x1: 4, y: 2, z: -34 };
  const NCR = 26, crust = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.98, 0.98, 0.78, 10), new THREE.MeshStandardMaterial({ color: 0xd2ccc2, roughness: 1, flatShading: true }), NCR); crust.frustumCulled = false; world.add(crust);
  const crackM = meshBox(world, new THREE.BoxGeometry(0.15, 2.3, 2.3), new THREE.MeshBasicMaterial({ color: 0x1a1210 }), [0, FRZ.y, FRZ.z], false);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  // gag spot: between rings 8 and 9, in a gap of ring 8
  const RG = RINGS[8].R + 13.5, AG = (0.5 + RINGS[8].off) * 2 * Math.PI / RINGS[8].n;
  const GG = V3(Math.cos(AG) * RG, 0, Math.sin(AG) * RG), uOut = V3(Math.cos(AG), 0, Math.sin(AG)), uTan = V3(-Math.sin(AG), 0, Math.cos(AG));
  const faceOut = Math.atan2(-uOut.z, uOut.x), faceIn = faceOut + Math.PI;
  const gagIdx = []; HS.forEach((h, i) => { if ((h.ri === 9 || h.ri === 10 || h.ri === 8) && Math.abs(Math.atan2(Math.sin(h.a - AG), Math.cos(h.a - AG))) < (h.ri === 8 ? 0.2 : 0.16)) gagIdx.push(i); });
  const stragI = gagIdx.filter(i => HS[i].ri === 9).sort((a, b) => Math.abs(HS[a].a - AG - 0.03) - Math.abs(HS[b].a - AG - 0.03))[0];
  const tW1 = T0(SN.gag1) + 2.25, tW2 = wn.whips - 0.05;
  const backPhases = [[T0(SN.gag1) + 0.75, tW1 - 0.1], [wn.every + 0.35, tW2 - 0.1]];
  const creep = t => backPhases.reduce((s, [a, b]) => s + ease.inOut(clamp((t - a) / (b - a))), 0);
  const gusFace = t => {
    const T = T0(SN.gag1);
    if (t < T + 0.55) return faceOut;
    if (t < tW1) return lerp(faceOut, faceIn, ease.inOut(clamp((t - T - 0.55) / 0.3)));
    if (t < wn.every + 0.05) return lerp(faceIn, faceOut + Math.PI * 2, ease.out(clamp((t - tW1) / 0.14)));
    if (t < tW2) return lerp(faceOut + Math.PI * 2, faceIn + Math.PI * 2, ease.inOut(clamp((t - wn.every - 0.05) / 0.3)));
    return lerp(faceIn + Math.PI * 2, faceOut + Math.PI * 4, ease.out(clamp((t - tW2) / 0.14)));
  };
  // ending: Gus on a stowed mirror in ring 18, tower glowing behind him
  {
    let best = -1, bd = 1e9; HS.forEach((h, i) => { if (h.ri !== 18) return; const d = Math.abs(Math.atan2(Math.sin(h.a - (Math.PI / 2 + 0.16)), Math.cos(h.a - (Math.PI / 2 + 0.16)))); if (d < bd) { bd = d; best = i; } });
    ENDI = best;
  }
  const EH = HS[ENDI], eOut = V3(Math.cos(EH.a), 0, Math.sin(EH.a));
  const GF = { x: EH.x + eOut.x * 3.0, top: PH + 0.11, z: EH.z + eOut.z * 3.0 };
  const fA = t => lerp(0.4, 0.1, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = EH.a + fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2', RED = '#ff7a6a';
  Hh(lbl('SOLAR POWER', YEL), wn.solar0 - 0.1, tFlash, 0, YA, 0.12);
  Hh(lbl('AT MIDNIGHT?', BLU), tFlash + 0.12, T0(1), 0, YB, 0.12);
  Hh(lbl('THE SECRET?', WRM), wn.secret - 0.05, T0(2), 0, YA, 0.12);
  Hh(lbl('FARM STUFF?!', GRN), wn.farmers - 0.1, T0(2), 0, YB, 0.12);
  Hh(lbl('SOLAR PANELS', BLU), wn.panels2 - 0.15, T0(3), 0, YA, 0.12);
  Hh(lbl('SUNSET', ORG), wn.sunset - 0.1, T0(4), 0, YA, 0.12);
  Hh(lbl('NO SUN = NO POWER', RED), wn.dark - 0.1, T0(4), 0, YB, 0.1);
  Hh(lbl('BATTERIES?', GRN), wn.batteries - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('A MOUNTAIN!', ORG), wn.mountain - 0.1, T0(5), 0, YB, 0.12);
  Hh(lbl('2,650 MIRRORS', YEL), wn.n2650 - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('TRACK THE SUN', WRM), wn.tracks - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('140 M TOWER', YEL), wn.n140 - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('40 STOREYS', WRM), wn.n40 - 0.1, wn.field7 - 0.05, 0, YA, 0.12);
  Hh(lbl('200+ FOOTBALL PITCHES', GRN), wn.n200 - 0.1, T0(8), 0, YB, 0.09);
  Hh(lbl('NO ELECTRICITY...', WRM), wn.elec - 0.2, T0(9), 0, YA, 0.11);
  Hh(lbl('IT HEATS SALT!', ORG), wn.heats - 0.1, T0(9), 0, YB, 0.12);
  Hh(lbl('NOT TABLE SALT', RED), wn.table - 0.1, wn.n565 - 0.05, 0, YA, 0.12);
  Hh(lbl('FERTILISER MIX', GRN), wn.fert - 0.1, T0(10), 0, YB, 0.12);
  Hh(lbl('565 °C', ORG), wn.n565 - 0.1, T0(10), 0, YA, 0.14);
  Hh(lbl('INSULATED TANK', WRM), wn.insulated - 0.1, T0(11), 0, YA, 0.12);
  Hh(lbl('GIANT THERMOS', ORG), wn.thermos - 0.1, T0(11), 0, YB, 0.12);
  Hh(lbl('GAME OF STATUES', YEL), wn.statues - 0.15, T0(12), 0, YA, 0.11);
  Hh(kit.bubble(scene, 'I SAW that!', [0, 0, 0], 1), wn.not12 - 0.05, T0(13), -0.32, 0.6, 0.16);
  Hh(lbl('SUN GONE...', BLU), wn.sets - 0.1, T0(14), 0, YA, 0.12);
  Hh(lbl('SALT STILL HOT', ORG), wn.hot - 0.1, T0(14), 0, YB, 0.12);
  Hh(lbl('STEAM', WRM), wn.steam - 0.1, wn.n25k - 0.05, 0, YA, 0.12);
  Hh(lbl('TURBINE', BLU), wn.turbine - 0.1, T0(15), 0, YB, 0.12);
  Hh(lbl('25,000 HOMES', YEL), wn.n25k - 0.1, T0(15), 0, YA, 0.12);
  Hh(lbl('BELOW 220 °C', BLU), wn.n220 - 0.1, T0(16), 0, YA, 0.12);
  Hh(lbl('FREEZES SOLID!', RED), wn.freezes - 0.1, T0(16), 0, YB, 0.12);
  Hh(lbl('COLD TANK ~290 °C', ORG), wn.n290 - 0.1, T0(17), 0, YA, 0.1);
  Hh(lbl('BACK UP!', YEL), wn.climbs - 0.1, T0(17), 0, YB, 0.12);
  Hh(lbl('15 HOURS, NO SUN', YEL), wn.n15 - 0.1, T0(18), 0, YA, 0.1);
  Hh(lbl('24/7 IN SUMMER', GRN), wn.summer - 0.1, T0(18), 0, YB, 0.11);
  Hh(lbl('SOLAR TOWER'), T0(SN.reveal) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('near Seville, Spain', WRM), T0(SN.reveal) + 0.8, T0(SN.follow), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(SN.follow) + 0.6, END + 1, 0.5, -0.36, 0.1);

  // white flash plane (hook day -> night)
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(4, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  flash.renderOrder = 20; scene.add(flash);

  // ---------------- timeline ----------------
  const todAt = t => {
    if (t < T0(1)) return t < tFlash ? 0 : 3;
    if (t < T0(2)) return 3;
    if (t < T0(3)) return 0;
    if (t < T0(4)) return 3 * prog(t, wn.sunset - 0.4, wn.dark - wn.sunset + 0.2, ease.inOut);
    if (t < T0(5)) return 2.3;
    if (t < T0(13)) return 0;
    if (t < T0(14)) return 3 * prog(t, T0(13) + 0.3, wn.hot - T0(13) - 0.1, ease.inOut);
    if (t < T0(17)) return 3;
    if (t < T0(18)) { const u = clamp((t - T0(17)) / (T1(17) - T0(17))); return u < 0.25 ? 3 : u < 0.45 ? lerp(3, 2, (u - 0.25) / 0.2) : u < 0.6 ? lerp(2, 0, (u - 0.45) / 0.15) : u < 0.8 ? lerp(0, 2, (u - 0.6) / 0.2) : lerp(2, 3, (u - 0.8) / 0.2); }
    if (t < T0(19)) return 1;
    return 1.45;
  };
  const towerK = t => t < T0(SN.panels) ? 1 : t < T0(SN.tower) ? 0 : ease.back(clamp((t - T0(SN.tower) - 0.1) / 1.1));
  const cutHot = t => (t >= T0(1) + 0.9 && t < T0(2)) || inS(t, SN.tank) || inS(t, SN.night);
  const cutCold = t => inS(t, SN.cold);
  const hotLevel = t => inS(t, SN.tank) ? lerp(0.35, 0.85, prog(t, T0(SN.tank) + 0.2, 3.2)) : 0.85;

  on(t => {
    setSky(todAt(t));
    scene.fog.near = 700; scene.fog.far = 2600;
    const nk = night(), dk = dayK();
    sky.userData.stars.material.opacity = nk * 0.9; sky.userData.moon.material.opacity = nk;
    sky.userData.stars.rotation.y = inS(t, SN.finale) ? (t - T0(SN.finale)) * 0.25 : 0;

    // tower + receiver
    const tk = towerK(t); towerG.visible = tk > 0.001; towerG.scale.set(1, Math.max(0.001, tk), 1);
    const mOn = mirrorsOn(t), tilt = tiltK(t);
    const sunPow = mOn ? dk * tilt : 0;
    recvMat.emissive.setHex(0xfff2d0).lerp(_c2.set(0xff7a20), 1 - sunPow); recvMat.emissiveIntensity = 0.15 + 2.4 * sunPow + (inS(t, SN.twist) ? 0.6 * prog(t, wn.heats - 0.3, 0.6) : 0);
    halo.visible = sunPow > 0.02; halo.scale.setScalar(55 + 35 * sunPow + 6 * Math.sin(t * 9)); halo.material.opacity = 0.9 * sunPow;
    aviation.visible = nk > 0.5 && (t % 1.2) < 0.6;
    beamMat.opacity = (inS(t, SN.gag1, SN.gag2) ? 0 : t >= T0(SN.follow) ? 0.05 : 0.1) * sunPow * (inS(t, SN.tower) ? prog(t, wn.aiming - 0.1, 0.6) : 1);
    beams.forEach(b => b.visible = beamMat.opacity > 0.003);
    pipes.forEach(p => { p.tx.offset.y = (p.hot ? -1 : -0.7) * t * 0.9; });
    blockG.visible = inS(t, SN.scale); if (blockG.visible) blockG.scale.y = Math.max(0.001, ease.back(clamp((t - wn.n40 + 0.35) / 0.6)));

    // heliostats
    for (const m of [pedM, panM, backM]) m.visible = mOn;
    if (mOn) {
      extra.clear();
      const gag = inS(t, SN.gag1, SN.gag2);
      if (gag) {
        const c = creep(t);
        gagIdx.forEach((i, j) => {
          const s = (j % 2 ? 1 : -1) * (HS[i].ri === 8 ? 0.6 : 1);
          let yaw = 0.42 * c * s, pitch = -0.24 * c * (j % 3 ? 1 : -1);
          if (i === stragI && t > tW2) { const d = t - tW2; yaw += 0.28 * Math.sin(d * 17) * Math.exp(-d * 1.2); pitch += 0.12 * Math.sin(d * 13 + 1) * Math.exp(-d * 1.4); }
          extra.set(i, { yaw, pitch });
        });
      }
      const sway = inS(t, SN.finale) ? 0 : 0;
      for (let i = 0; i < NH; i++) { const p = ringPop(t, HS[i].ri); setHelio(i, p, tilt + sway, p); }
      pedM.instanceMatrix.needsUpdate = panM.instanceMatrix.needsUpdate = backM.instanceMatrix.needsUpdate = true;
    }
    if (ENDI >= 0) ENDI = ENDI; // stowed only matters in s19 (setHelio keeps it flat always; it is far from other shots)

    // naive panels
    const pvOn = t >= T0(SN.panels) && t < T0(SN.ring); pvM.visible = pvLeg.visible = pvOn; if (pvOn) setPV(t);
    pvMat.emissiveIntensity = 0.25 * (1 - nk);

    // windows / lights
    let wave = -1e9;
    if (inS(t, SN.sunset)) { const k = prog(t, wn.stop - 0.1, wn.dark - wn.stop + 0.4, ease.linear); wave = k > 0 ? lerp(TOWN.x + TOWN.r + 10, TOWN.x - TOWN.r - 10, k) : -1e9; }
    if (inS(t, SN.batt)) wave = TOWN.x - TOWN.r - 20;
    setWindows(nk, wave);
    lampMat.color.setHex(nk > 0.4 && !inS(t, SN.sunset, SN.batt) ? 0xfff0c0 : 0x333333);

    // tanks
    hotT.setCut(cutHot(t)); coldT.setCut(cutCold(t)); hotT.level(hotLevel(t)); coldT.level(0.55 + 0.1 * Math.sin(t * 0.7));
    stream.visible = inS(t, SN.tank); if (stream.visible) { stream.scale.y = 15 - (0.4 + (HT.h - 1.4) * hotLevel(t)); stream.scale.x = stream.scale.z = 1 + 0.12 * Math.sin(t * 23); }
    cap.visible = inS(t, SN.tank) && t > wn.thermos - 0.35;
    if (cap.visible) { const k = clamp((t - wn.thermos + 0.35) / 0.55); cap.position.set(HT.x, HT.h - 1.2 + (1 - ease.out(k)) * 34, HT.z); cap.rotation.y = (1 - k) * 6 + (t - wn.thermos) * 0.0; }
    band.visible = cap.visible && t > wn.thermos + 0.1; if (band.visible) band.scale.setScalar(ease.back(clamp((t - wn.thermos - 0.1) / 0.35)));

    // hall cutaway + rotor + steam
    const hallCut = inS(t, SN.steam); hw.front.visible = hw.roof.visible = !hallCut; hallLight.intensity = hallCut ? 260 : 0;
    rotor.rotation.x = t * (hallCut ? 14 : 3);
    for (let i = 0; i < NP; i++) {
      const fromStack = i < 36, per = fromStack ? 3.2 : 1.6, a = ((t + i * per / (fromStack ? 36 : 24)) % per) / per;
      const steamOn = nk < 2 && (hallCut || inS(t, SN.night) || inS(t, SN.finale) || t < T0(2) || inS(t, SN.freeze) || inS(t, SN.cold) || t >= T0(SN.reveal));
      if (!steamOn) { puffs.setMatrixAt(i, ZERO); continue; }
      const base = fromStack ? stackTop : V3(SG.x + 4, SG.y + SG.r, SG.z);
      _o.position.set(base.x + Math.sin(i * 7.1) * a * 4 + a * 6, base.y + a * (fromStack ? 26 : 9), base.z + Math.cos(i * 3.3) * a * 3);
      _o.scale.setScalar((fromStack ? 1.6 : 0.8) + a * (fromStack ? 5 : 2.2)); _o.rotation.set(i, t * 0.3, 0); _o.updateMatrix(); puffs.setMatrixAt(i, _o.matrix);
    }
    puffs.instanceMatrix.needsUpdate = true; puffs.material.opacity = 0.75 - 0.25 * nk;

    // pulses along the power line
    const pOn = inS(t, SN.steam) && t > wn.turbine - 0.2;
    for (let i = 0; i < NPU; i++) {
      if (!pOn) { pulses.setMatrixAt(i, ZERO); continue; }
      const x = PYX[0] - (((t - wn.turbine) * 240 + i * 45) % (PYX[0] - PYX[PYX.length - 1]));
      _m.compose(_p.set(x, wireY(x), wireZ[i % 2]), _q.identity(), _s.setScalar(1.3)); pulses.setMatrixAt(i, _m);
    }
    pulses.instanceMatrix.needsUpdate = true;

    // batteries
    const bOn = inS(t, SN.batt); batBody.visible = batTop.visible = batNub.visible = bOn; if (bOn) setBatteries(t);
    // pitches
    pitchM.visible = inS(t, SN.scale) && t > wn.field7 - 0.2; if (pitchM.visible) setPitches(t);

    // blob: down the hot pipe (s9) / up the cold pipe (s16)
    blob.visible = false;
    if (inS(t, SN.salt)) { blob.visible = true; blob.material.color.setHex(0xffb060); blob.material.emissive.setHex(0xff7a1a); blob.position.copy(pathPt(DOWN, blobU9(t))); }
    if (inS(t, SN.cold) && t > T0(SN.cold) + 1.2) { blob.visible = true; blob.material.color.setHex(0xd8603a); blob.material.emissive.setHex(0x9a3010); blob.position.copy(pathPt(RISE, blobU16(t))); }
    if (inS(t, SN.twist)) { blob.visible = true; blob.material.color.setHex(0xfff0d8); blob.material.emissive.setHex(0xffd0a0); blob.position.copy(pathPt(RISE, 0.93 + 0.07 * prog(t, T0(SN.twist), 1.8, ease.linear))); }
    // shaker + sack (s9), riding beside the blob
    shaker.visible = inS(t, SN.salt) && t > wn.table - 0.2 && t < wn.fert + 0.25;
    sack.visible = inS(t, SN.salt) && t > wn.fert - 0.1;
    if (shaker.visible || sack.visible) {
      const b = pathPt(DOWN, blobU9(t)), off = V3(4.6, -4.2, 3.2);
      if (shaker.visible) { const k = ease.back(clamp((t - wn.table + 0.2) / 0.35)) * (1 - clamp((t - wn.fert) / 0.25)); shaker.position.copy(b).add(off); shaker.scale.setScalar(Math.max(0.001, k)); shaker.rotation.set(0.3 * Math.sin(t * 9), t * 1.2, 0.35 * Math.sin(t * 7)); }
      if (sack.visible) { const k = ease.back(clamp((t - wn.fert + 0.1) / 0.35)) * (1 - 0.6 * clamp((t - wn.n565 + 0.2) / 0.4)); sack.position.copy(b).add(off).add(V3(0, 0.3, 0)); sack.scale.setScalar(Math.max(0.001, k)); sack.rotation.set(0, -0.6 + 0.2 * Math.sin(t * 3), 0.08 * Math.sin(t * 6)); }
    }

    // crust on the freezing pipe (s15)
    const frOn = inS(t, SN.freeze); crust.visible = frOn; crackM.visible = false;
    if (frOn) {
      const k = prog(t, wn.n220 - 0.3, wn.freezes - wn.n220 + 0.5, ease.inOut);
      for (let i = 0; i < NCR; i++) { const u = i / (NCR - 1), x = lerp(FRZ.x0 - 0.5, FRZ.x1 + 0.5, u), kk = clamp(k * 1.6 - u * 0.6); _m.compose(_p.set(x, FRZ.y, FRZ.z), _q.setFromEuler(_e.set(0, 0, Math.PI / 2)), _s.setScalar(kk > 0.02 ? 0.9 + 0.12 * kk : 0.001)); crust.setMatrixAt(i, _m); }
      crust.instanceMatrix.needsUpdate = true;
      const ck = t > wn.freezes + 0.2; crackM.visible = ck; crackM.position.set(lerp(FRZ.x0, FRZ.x1, 0.42), FRZ.y, FRZ.z); crackM.scale.set(1, ck ? 1 : 0.01, 0.08 + 0.92 * prog(t, wn.freezes + 0.2, 0.2));
    }

    // town traffic + people + workers
    cars.forEach((o, i) => { const span = 2 * TOWN.r; const s = (((o.ph + o.d * o.v * t) % span) + span) % span - TOWN.r; o.c.position.set(TOWN.x + s, 0, o.row + o.d * 2); o.c.rotation.y = o.d > 0 ? 0 : Math.PI; });
    townPeople.forEach((p, i) => { p.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.05; p.rotation.y = t * 0.3 + i; });
    workers.forEach(o => { const a = o.a + o.v * t; o.p.position.set(Math.cos(a) * o.R, Math.abs(Math.sin(t * 6 + o.a)) * 0.05, Math.sin(a) * o.R); o.p.rotation.y = -a; if (Math.hypot(o.p.position.x - HT.x, o.p.position.z - HT.z) < HT.r + 1 || Math.hypot(o.p.position.x - CT.x, o.p.position.z - CT.z) < CT.r + 1 || Math.hypot(o.p.position.x, o.p.position.z) < 9) o.p.position.y = -5; });

    // ---- Gus ----
    let gOn = false;
    if (inS(t, SN.gag1, SN.gag2)) {
      gOn = true; fold();
      const hopK = clamp((t - T0(SN.gag1)) / 0.5);
      gus.position.copy(GG).addScaledVector(uTan, -3 * (1 - ease.out(hopK)));
      gus.position.y = hopK < 1 ? Math.abs(Math.sin(hopK * Math.PI * 2)) * 0.35 : 0;
      if (hopK < 1) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
      gus.rotation.set(0, gusFace(t), 0);
      const spy = t >= tW2 && t < wn.not12 + 0.1;       // squint at the mirrors
      const toCam = t >= wn.not12 + 0.1;                 // turn head to camera for the punchline
      head.rotation.set(0, toCam ? 1.25 : spy ? 0.15 * Math.sin(t * 6) : 0.1 * Math.sin(t * 3), spy ? -0.15 : 0.05 * Math.sin(t * 4));
      // whistle-innocent bob while his back is turned
      const bt = backPhases.some(([a, b]) => t > a && t < b);
      if (bt) { gus.position.y += Math.abs(Math.sin(t * 7)) * 0.06; head.rotation.z = 0.25; head.rotation.y = 0.3 * Math.sin(t * 2.5); }
      if (toCam) { wings[0].rotation.x = 0.75 * wings[0].userData.side - 0.6; }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.set(GF.x, GF.top + 0.6 * Math.sin(landK * Math.PI), GF.z);
      gus.position.addScaledVector(eOut, -2.0 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.12, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;

    // shadows follow the action
    if (t < T0(2) || inS(t, SN.reveal)) focusSun(0, 0, 150);
    else if (inS(t, SN.panels, SN.batt)) focusSun(-900, 0, 80);
    else if (inS(t, SN.gag1, SN.gag2)) focusSun(GG.x, 0, GG.z);
    else if (t >= T0(SN.follow)) focusSun(GF.x, 0, GF.z - 60);
    else focusSun(0, 0, 0);
  });
  function blobU9(t) { return lerp(0.0, 0.82, prog(t, T0(SN.salt), T1(SN.salt) - T0(SN.salt) + 0.3, ease.cruise)); }
  function blobU16(t) { return lerp(0.0, 0.97, prog(t, T0(SN.cold) + 1.2, T1(SN.cold) - T0(SN.cold) - 0.8, ease.cruise)); }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => {
    const hk = t < T0(1) ? 4.4 : 1.9, end = t >= T0(SN.follow) ? 0.6 : 1;
    cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1)));
    if (t < T0(1)) cam.rotateZ(0.26 * Math.sin(t * 4.6));
    if (inS(t, SN.freeze) && t > wn.freezes + 0.2 && t < wn.freezes + 0.6) cam.rotateZ(0.04 * Math.sin(t * 70));
    if (inS(t, SN.batt) && t > tTopple && t < tTopple + 0.6) cam.rotateZ(0.03 * Math.sin(t * 60));
    cam.updateMatrixWorld();
  });
  const _cd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    sky.position.copy(cam.position);
    // aim the tank cutaways at the camera
    for (const T of [hotT, coldT]) if (T.cut.visible) { const a = Math.atan2(cam.position.x - T.T.x, cam.position.z - T.T.z); T.cut.rotation.y = a; }
    // flash
    const fk = t >= tFlash - 0.03 && t < tFlash + 0.15 ? (t < tFlash ? (t - tFlash + 0.03) / 0.03 : 1 - (t - tFlash) / 0.15) : 0;
    flash.visible = fk > 0.01; if (flash.visible) { cam.getWorldDirection(_cd); flash.position.copy(cam.position).addScaledVector(_cd, 1); flash.quaternion.copy(cam.quaternion); flash.material.opacity = fk; }
    hud.forEach(h => { const vis = t >= h.a && t < h.b; if (!vis) { h.s.visible = false; return; } placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35))); });
  });
  const ringAng = (cx, cz, R, a, y) => [cx + Math.cos(a) * R, y, cz + Math.sin(a) * R];
  dir
    // S0 hook: rush low up the south lane toward the blazing tower; flash; night, fast push from the east, town lights beyond
    .follow(T0(0), (t, u) => {
      if (t < tFlash) { const k = t / tFlash, z = lerp(430, 75, k); return { pos: [lerp(28, 20, k) + 1.5 * Math.sin(t * 2), 12.2 + 0.3 * Math.sin(t * 3), z], look: [0, lerp(16, 48, k), lerp(-20, -40, k)] }; }
      const k = clamp((t - tFlash) / (T0(1) - tFlash)); return { pos: [lerp(270, 110, k), lerp(13.5, 13, k), lerp(46, 30, k)], look: [lerp(-40, -90, k), lerp(32, 26, k), lerp(-4, -8, k)] };
    }, { fov: 66, push: 0, drift: 0 })
    // S1 night: dive toward the hot tank, its shell opens to show the glow
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(0.6, -0.9, k), R = lerp(85, 25, k); return { pos: [HT.x + Math.cos(a) * R, lerp(20, 14, k), HT.z + Math.sin(a) * R], look: [HT.x, lerp(8, 5, k), HT.z] }; }, { fov: 62, push: 0, drift: 0 })
    // S2-S3 panel field: skim low between rows as they pop up, then rise to see the town go dark
    .follow(T0(2), (t, u) => {
      const k1 = clamp((t - T0(2)) / (T0(3) - T0(2))), k2 = clamp((t - T0(3)) / (T0(4) - T0(3)));
      if (t < T0(3)) { const k = ease.cruise(k1); return { pos: [lerp(-814, -842.5, k), lerp(4.2, 3.4, k), lerp(-90, -30, k)], look: [lerp(-860, -900, k), 1.5, lerp(-20, 30, k)] }; }
      const k = ease.cruise(k2); return { pos: [lerp(-842.5, -800, k), lerp(3.4, 36, k), lerp(-30, 70, k)], look: [lerp(-900, -1020, k), lerp(2, 8, k), lerp(30, -8, k)] };
    }, { fov: 64, push: 0, drift: 0 })
    // S4 battery mountain beside the town, then it slumps
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-872, -884, k), lerp(8, 13, k), lerp(298, 312, k)], look: [lerp(-936, -930, k), lerp(34, 26, k), lerp(205, 222, k)] }; }, { fov: 66, push: 0, drift: 0 })
    // S5-S6 rings pop out, camera spirals up; tower shoots up, mirrors tilt, beams
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 2.7, k), R = lerp(170, 105, k); return { pos: [Math.cos(a) * R, lerp(16, 112, ease.inOut(u)), Math.sin(a) * R], look: [0, lerp(4, 115, ease.inOut(clamp(u * 1.3 - 0.15))), 0] }; }, { fov: 64, push: 0, drift: 0 })
    // S7 the 40-storey block next to the tower, then pull up high over the pitch-stamped field
    .follow(T0(7), (t, u) => {
      const s = clamp((t - wn.field7 + 0.3) / (T1(7) - wn.field7 + 0.3));
      if (s <= 0) { const k = clamp((t - T0(7)) / (wn.field7 - 0.3 - T0(7))); return { pos: [lerp(42, 30, k), lerp(125, 150, k), lerp(80, 72, k)], look: [lerp(-14, -12, k), lerp(118, 132, k), 12] }; }
      const k = ease.inOut(s); return { pos: [lerp(30, 380, k), lerp(150, 980, k), lerp(72, 900, k)], look: [lerp(-12, 0, k), lerp(132, 0, k), lerp(12, -40, k)] };
    }, { fov: 64, push: 0, drift: 0 })
    // S8 orbit the receiver close
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), a = lerp(0.6, -1.4, k), R = lerp(30, 18, k); return { pos: [Math.cos(a) * R, lerp(121, 137, k), Math.sin(a) * R], look: [0, RCY, 0] }; }, { fov: 60, push: 0, drift: 0 })
    // S9 dive down the hot pipe beside the glowing blob
    .follow(T0(9), (t, u) => { const b = pathPt(DOWN, blobU9(t)); return { pos: [b.x + 12.5, Math.max(28, b.y + 3.5), b.z + 9.5], look: [b.x + 1.5, b.y - 1.6, b.z + 1.0] }; }, { fov: 62, push: 0, drift: 0 })
    // S10 the hot tank in section: level rises, thermos cap drops on
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(0.1, -1.45, k), R = lerp(36, 26, k); return { pos: [HT.x + Math.cos(a) * R, lerp(13, 22, k), HT.z + Math.sin(a) * R], look: [HT.x, lerp(6, 9, k), HT.z] }; }, { fov: 62, push: 0, drift: 0 })
    // S11-S12 Gus vs the mirrors
    .follow(T0(11), (t, u) => {
      const k = ease.cruise(u), d = lerp(5.4, 3.9, k), ph = lerp(0.95, -0.85, k);
      const P = GG.clone().addScaledVector(uOut, -Math.cos(ph) * d).addScaledVector(uTan, Math.sin(ph) * d); P.y = lerp(1.2, 0.95, k);
      const L = GG.clone().addScaledVector(uOut, 1.8); L.y = lerp(2.1, 1.9, k);
      return { pos: P.toArray(), look: L.toArray() };
    }, { fov: 64, push: 0, drift: 0 })
    // S13 night falls: orbit the tanks, the hot tank keeps glowing
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), a = lerp(-0.95, 0.9, k), R = lerp(48, 38, k); return { pos: [24 + Math.cos(a) * R, lerp(26, 16, k), -16 + Math.sin(a) * R], look: [HT.x - 4, 6, HT.z + 2] }; }, { fov: 62, push: 0, drift: 0 })
    // S14 down into the turbine hall, then pull up and along the power line toward the town
    .follow(T0(14), (t, u) => {
      const s = clamp((t - wn.turbine - 0.4) / (T1(14) - wn.turbine - 0.4));
      if (s <= 0) { const k = clamp((t - T0(14)) / (wn.turbine + 0.4 - T0(14))); return { pos: [lerp(-22, -27, k), lerp(17, 10.5, k), lerp(4, 0.5, k)], look: [lerp(-29, -31, k), 3.4, HALL.z] }; }
      const k = ease.inOut(s); return { pos: [lerp(-27, -60, k), lerp(10.5, 52, k), lerp(0.5, 48, k)], look: [lerp(-31, -520, k), lerp(3.4, 6, k), lerp(HALL.z, -8, k)] };
    }, { fov: 64, push: 0, drift: 0 })
    // S15 dolly along the hot pipe as the salt crusts over and cracks
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(23, 5, k), lerp(3.4, 2.9, k), -31.0], look: [lerp(16, 0, k), 2, FRZ.z] }; }, { fov: 58, push: 0, drift: 0 })
    // S16 the cold tank in section, then ride the blob back up the tower
    .follow(T0(16), (t, u) => {
      const s = clamp((t - T0(16) - 1.2) / (T1(16) - T0(16) - 1.2));
      if (s <= 0) { const k = clamp((t - T0(16)) / 1.2); const a = lerp(0.55, 0.95, k); return { pos: [CT.x + Math.cos(a) * 30, lerp(17, 15, k), CT.z + Math.sin(a) * 30], look: [CT.x, 5, CT.z] }; }
      const b = pathPt(RISE, blobU16(t)), w = ease.inOut(clamp(s * 3));
      const P = V3(lerp(CT.x + Math.cos(0.95) * 30, 21.5, w), lerp(15, Math.max(17, b.y + 4), w), lerp(CT.z + Math.sin(0.95) * 30, 6, w));
      return { pos: P.toArray(), look: [lerp(CT.x, b.x, w), lerp(5, b.y + 1, w), lerp(CT.z, b.z, w)] };
    }, { fov: 62, push: 0, drift: 0 })
    // S17 the round-the-clock time-lapse: orbit the tower while day and night race past
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(1.9, 3.0, k), R = lerp(300, 250, k); return { pos: [Math.cos(a) * R, lerp(105, 85, k), Math.sin(a) * R], look: [0, lerp(85, 95, k), 0] }; }, { fov: 64, push: 0, drift: 0 })
    // S18 golden: sweep up the south lane toward the glowing tower (echoes the hook)
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2, 1.5, k), lerp(8, 22, k), lerp(370, 150, k)], look: [0, lerp(100, 118, k), 0] }; }, { fov: 62, push: 0, drift: 0 })
    // S19 Gus on a stowed mirror, camera gliding toward and alongside him
    .follow(T0(19), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(19)) / (END - T0(19)))), cy = GF.top + 2.15;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.midnight + 0.2, wn.mountain, wn.n2650, wn.n140, wn.n200, wn.heats, wn.n565, wn.thermos, wn.not12, wn.n25k, wn.freezes, wn.n15, T0(SN.reveal) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: tFlash - 0.1, type: 'whoosh' });
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tTopple + 0.1, type: 'thud' }, { t: T0(SN.tower) + 0.5, type: 'thud' }, { t: wn.thermos + 0.15, type: 'thud' }, { t: wn.freezes + 0.2, type: 'thud' });
  sfx.push({ t: wn.n2650, type: 'ding' }, { t: wn.n140, type: 'ding' }, { t: wn.n565, type: 'ding' }, { t: wn.not12, type: 'ding' }, { t: wn.n25k, type: 'ding' }, { t: wn.n15, type: 'ding' }, { t: T0(SN.reveal) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < 0.6) return 'ground';
    if (mirrorsOn(t)) {
      const r = Math.hypot(p.x, p.z), a = Math.atan2(p.z, p.x);
      for (let ri = 0; ri < RINGS.length; ri++) {
        const R = RINGS[ri]; if (Math.abs(R.R - r) > 7) continue;
        const kf = ((a / (2 * Math.PI)) * R.n - R.off), k0 = Math.round(kf);
        for (const k of [k0 - 1, k0, k0 + 1]) { const idx = HMAP[ri][((k % R.n) + R.n) % R.n]; if (idx < 0) continue; const h = HS[idx]; if (Math.hypot(p.x - h.x, p.z - h.z) < 6.9 && p.y < 11.2 * ringPop(t, ri)) return 'mirror'; }
      }
    }
    if (towerG.visible && Math.hypot(p.x, p.z) < 10 && p.y < 150 * towerK(t)) return 'tower';
    if (towerG.visible) for (const P of [DOWN, RISE]) for (let i = 0; i + 1 < P.length; i++) { const A = V3(...P[i]), B = V3(...P[i + 1]), d = B.clone().sub(A), l = d.length(); d.normalize(); const s = clamp(p.clone().sub(A).dot(d), 0, l); if (A.clone().addScaledVector(d, s).distanceTo(p) < 1.6) return 'pipe'; }
    for (const T of [HT, CT]) if (Math.hypot(p.x - T.x, p.z - T.z) < T.r + 1 && p.y < T.h + 5) return 'tank';
    if (p.x > HALL.x - HALL.w / 2 - 0.6 && p.x < HALL.x + HALL.w / 2 + 0.6 && p.z > HALL.z - HALL.d / 2 - 0.6 && p.z < HALL.z + HALL.d / 2 + 0.6 && p.y < (inS(t, SN.steam) ? 8 : HALL.h + 1)) return 'hall';
    if (Math.abs(p.x - SG.x) < SG.len / 2 + 1 && Math.abs(p.z - SG.z) < SG.r + 1 && p.y < SG.y + SG.r + 1) return 'sg';
    if (blockG.visible && Math.abs(p.x - BLK.x) < BLK.w / 2 + 1 && Math.abs(p.z - BLK.z) < BLK.w / 2 + 1 && p.y < BLK.h + 2) return 'block';
    if (Math.hypot(p.x - TOWN.x, p.z - TOWN.z) < TOWN.r + 10 && p.y < 14) return 'town';
    if (inS(t, SN.batt) && Math.hypot(p.x - HEAP.x, p.z - HEAP.z) < HEAP.r + 40 && p.y < HEAP.h + 6) return 'heap';
    if (pvM.visible && p.x > PAN.x0 - 2 && p.x < PAN.x1 + 2 && p.z > PAN.z0 - 3 && p.z < PAN.z1 + 3 && p.y < 2.6) return 'panels';
    if (gus.visible && p.distanceTo(gus.position) < 1.6) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`seville-solar-tower: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`seville-solar-tower: camera check done, ${nBlk} blocked samples`);
  // line of sight to Gus (gag + ending)
  {
    const occ = [panM, backM, pedM];
    for (const t of [T0(SN.gag1) + 1, wn.whips, wn.not12 + 0.3, T0(SN.follow) + 1, END - 0.1]) {
      updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
      console.error(`seville-solar-tower: Gus clear at t=${t.toFixed(2)}: ${kit.isClear(occ, camera.position.toArray(), gus.position.clone().add(V3(0, 0.9, 0)).toArray(), 0.8)}`);
    }
  }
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
      console.error(`seville-solar-tower: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }
  console.error(`seville-solar-tower: ${NH} heliostats, stragI=${stragI}, gag mirrors=${gagIdx.length}, ENDI ring=${HS[ENDI].ri}`);

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

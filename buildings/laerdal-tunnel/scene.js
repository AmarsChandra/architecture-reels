// Lærdal Tunnel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sets:
//  1. MOUNTAIN diorama. x runs west (Lærdal, -) to east (Aurland, +). Tunnel hole from x = XA to XB (≈ 12.9 units per km).
//     The mountain is cut along z = 0 (opaque rock face; camera stays at z > 0 or above the terrain). The tunnel axis lies ON
//     the cut plane, so its back half is an open channel in the face. Three cave domes bulge out of the channel (hidden by
//     plugs until S16). The old pass road runs over the mountain in a valley behind the face (z = ZP). Fjord + ferry east.
//  2. CON: construction heading (rock tube, drill jumbo, bolts, shotcrete) at z = CZ.
//  3. INT: finished road tunnel (lanes, wall lights, jet fans, cars) at z = IZ.
//  4. PLANT: air treatment cavern at z = PZ.
//  5. CAVE: blue cave with yellow edges at z = KZ.
import { withFollow, bandGuard, colorMesh, speckleTex, roadCar, jetFans, jumbo, dumpTruck, ferry } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && w.s < after + 8 && re.test(w.w)) || {}).s ?? fb;
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const _o = new THREE.Object3D(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1);
  const qY = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
  const CARC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xf4f4f0, 0x9b7fd1, 0x3a3f47, 0xd9823b];

  // =====================================================================================
  // 1. MOUNTAIN
  // =====================================================================================
  const XA = -157, XB = 157, KM = (XB - XA) / 24.5;
  const R = 4, TY = 2.9, FLOOR = 0.12, TTOP = TY + R, TBOT = -0.9, ZP = -62;
  const LE = -1.0, LW = -2.8;                       // lanes in the channel (eastbound / westbound)
  const CAVES = [6, 12, 18].map(k => XA + k * KM), CW = 11, CH = 11;
  const KP = [[-1600, 0], [-158.5, 0], [-157.6, 10], [-140, 22], [-118, 46], [-96, 70], [-72, 92], [-48, 82], [-24, 100], [4, 112], [30, 97],
    [56, 86], [82, 101], [106, 72], [128, 44], [146, 18], [157.6, 10], [158.5, 0], [1600, 0]];
  const prof = x => {
    if (x <= KP[0][0]) return 0;
    for (let i = 0; i < KP.length - 1; i++) if (x <= KP[i + 1][0]) { const [a, ya] = KP[i], [b, yb] = KP[i + 1]; return lerp(ya, yb, sm((x - a) / (b - a))); }
    return 0;
  };
  const passFloor = x => 62 * sm((175 - Math.abs(x)) / 140);
  function H(x, z) {
    const p0 = prof(x);
    const w = sm(-z / 40);
    let m = p0;
    if (w > 0) {
      const pv = prof(x + 14 * Math.sin(z / 53)) * (0.85 + 0.15 * Math.sin(z / 31 + x / 47)) + 8 * Math.sin(x / 9.3 + z / 12.1) * Math.sin(z / 17 + x / 23) * clamp(p0 / 30);
      m = lerp(p0, pv, w);
    }
    const bgk = sm((-z - 170) / 200);
    if (bgk > 0) m = Math.max(m, 120 * bgk * (0.55 + 0.45 * Math.sin(x / 61 + z / 83) * Math.sin(x / 37 - z / 71)));
    const vm = sm(1 - (Math.abs(z - ZP) - 8) / 22);
    if (vm > 0 && Math.abs(x) < 320) m = lerp(m, passFloor(x), vm);
    const fj = sm((x - 268) / 8) * sm((z + 260) / 60);           // fjord east of Aurland
    if (fj > 0) m = lerp(m, -3, fj);
    if (Math.abs(x) > 158.5 && z > -5) m = Math.min(m, fj > 0 ? m : 0);
    return m;
  }
  const xs = []; for (let x = -1500; x < -600; x += 20) xs.push(x); for (let x = -600; x < 600; x += 4) xs.push(x); for (let x = 600; x <= 1500; x += 20) xs.push(x);
  xs.push(-158.5, -157.6, 157.6, 158.5); xs.sort((a, b) => a - b);
  const zs = [0, -1.5, -3.5, -5.5]; for (let z = -8; z > -300; z -= 6) zs.push(z); for (let z = -300; z >= -1300; z -= 20) zs.push(z);
  {
    const pos = [], col = [], c = new THREE.Color();
    const hv = zs.map(z => xs.map(x => H(x, z)));
    const cGrass = new THREE.Color(0x8fc46e), cGrass2 = new THREE.Color(0x76ad5a), cRock = new THREE.Color(0x9a958c), cRock2 = new THREE.Color(0x837e76), cSnow = new THREE.Color(0xf6f8fb), cSand = new THREE.Color(0x8a9aa0);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const A = [xs[i], hv[j][i], zs[j]], B = [xs[i + 1], hv[j][i + 1], zs[j]], C = [xs[i], hv[j + 1][i], zs[j + 1]], Dd = [xs[i + 1], hv[j + 1][i + 1], zs[j + 1]];
      for (const tri of [[A, B, C], [B, Dd, C]]) {
        const y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const ux = tri[1][0] - tri[0][0], uy = tri[1][1] - tri[0][1], uz = tri[1][2] - tri[0][2], vx = tri[2][0] - tri[0][0], vy = tri[2][1] - tri[0][1], vz = tri[2][2] - tri[0][2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, steep = 1 - Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
        const hsh = Math.sin(tri[0][0] * 1.7 + tri[0][2] * 2.3) * 0.5 + 0.5;
        if (y < -0.5) c.copy(cSand);
        else if (y > 74 + 10 * hsh && steep < 0.75) c.copy(cSnow);
        else if (y > 30 || steep > 0.55) c.copy(hsh > 0.5 ? cRock : cRock2);
        else c.copy(hsh > 0.5 ? cGrass : cGrass2);
        for (const v of tri) { pos.push(...v); col.push(c.r, c.g, c.b); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }
  kit.water(scene, [2400, 1500], [1470, -0.6, 150]);
  // geology texture for the cut face: x in [-270, 270], y in [-200, 130]; tilted gneiss bands, foliation, speckle
  const texGeo = (() => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 2048; const g = c.getContext('2d');
    const X0 = -270, X1 = 270, Y0 = -200, Y1 = 130, sx = c.width / (X1 - X0), sy = c.height / (Y1 - Y0);
    const px = x => (x - X0) * sx, py = y => (Y1 - y) * sy;
    let sd = 9; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const zones = [[-1000, '#b7aea4'], [-120, '#a59c95'], [-60, '#c2b2a6'], [10, '#9d978f'], [80, '#bcae9c'], [1000, null]];
    const tilt = -0.45;
    for (let k = 0; k < zones.length - 1; k++) { const a = zones[k][0], b = zones[k + 1][0];
      g.fillStyle = zones[k][1]; g.beginPath(); g.moveTo(px(a + tilt * Y1), py(Y1)); g.lineTo(px(b + tilt * Y1), py(Y1)); g.lineTo(px(b + tilt * Y0), py(Y0)); g.lineTo(px(a + tilt * Y0), py(Y0)); g.fill(); }
    for (let k = 0; k < 600; k++) { const x = X0 - 120 + r() * (X1 - X0 + 240), w = 0.4 + r() * 3, dark = r() < 0.55;
      g.fillStyle = dark ? 'rgba(60,52,48,0.17)' : 'rgba(255,245,238,0.2)';
      g.beginPath(); g.moveTo(px(x + tilt * Y1), py(Y1)); g.lineTo(px(x + w + tilt * Y1), py(Y1)); g.lineTo(px(x + w + tilt * Y0), py(Y0)); g.lineTo(px(x + tilt * Y0), py(Y0)); g.fill(); }
    for (let k = 0; k < 300; k++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0); g.fillStyle = r() < 0.5 ? 'rgba(80,70,66,0.25)' : 'rgba(236,222,214,0.3)'; g.beginPath(); g.ellipse(px(x), py(y), (3 + r() * 9) * sx, (0.4 + r() * 1.2) * sy, 0.4 + r() * 0.2, 0, Math.PI * 2); g.fill(); }
    for (let k = 0; k < 26000; k++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0), rr = 0.12 + r() * 0.45, q = r();
      g.fillStyle = q < 0.45 ? 'rgba(70,62,58,0.55)' : q < 0.8 ? 'rgba(245,238,232,0.6)' : 'rgba(170,110,100,0.45)'; g.beginPath(); g.ellipse(px(x), py(y), rr * sx, rr * sy * (0.5 + r() * 0.5), r(), 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(50,44,40,0.5)'; g.lineWidth = 5;
    for (const fx of [-140, -90, -35, 25, 70, 120]) { g.beginPath(); let x = fx + tilt * Y1; g.moveTo(px(x), py(Y1)); for (let y = Y1; y > Y0; y -= 6) { x += tilt * -6 + (r() - 0.5) * 3; g.lineTo(px(x), py(y - 6)); } g.stroke(); }
    const gr = g.createLinearGradient(0, py(10), 0, py(Y0)); gr.addColorStop(0, 'rgba(30,26,22,0)'); gr.addColorStop(1, 'rgba(30,26,22,0.4)'); g.fillStyle = gr; g.fillRect(0, py(10), c.width, c.height - py(10));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1 / (X1 - X0), 1 / (Y1 - Y0)); t.offset.set(-X0 / (X1 - X0), -Y0 / (Y1 - Y0)); return t;
  })();
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texGeo, roughness: 0.92 });
  const capY = (x, cx) => FLOOR + CH * Math.sqrt(Math.max(0, 1 - ((x - cx) / CW) ** 2));
  // cut face with one hole: channel rectangle + three cave bumps on its top edge
  {
    const sh = new THREE.Shape();
    sh.moveTo(xs[0], -420); sh.lineTo(xs[xs.length - 1], -420);
    for (let i = xs.length - 1; i >= 0; i--) sh.lineTo(xs[i], H(xs[i], 0));
    const hole = new THREE.Path();
    hole.moveTo(XA, TBOT); hole.lineTo(XB, TBOT); hole.lineTo(XB, TTOP);
    for (const cx of [...CAVES].reverse()) {
      const x0 = cx + CW * Math.sqrt(1 - ((TTOP - FLOOR) / CH) ** 2);
      hole.lineTo(x0, TTOP);
      for (let k = 1; k < 24; k++) { const x = x0 - (2 * (x0 - cx)) * k / 24; hole.lineTo(x, capY(x, cx)); }
      hole.lineTo(2 * cx - x0, TTOP);
    }
    hole.lineTo(XA, TTOP); hole.lineTo(XA, TBOT);
    sh.holes.push(hole);
    const face = new THREE.Mesh(new THREE.ShapeGeometry(sh), faceMat); face.receiveShadow = true; scene.add(face);
  }
  // cave plugs (rock face over the bumps until S16)
  const cavePlugs = CAVES.map(cx => {
    const x0 = cx + CW * Math.sqrt(1 - ((TTOP - FLOOR) / CH) ** 2), s = new THREE.Shape();
    s.moveTo(2 * cx - x0, TTOP - 0.01); s.lineTo(x0, TTOP - 0.01);
    for (let k = 1; k < 24; k++) { const x = x0 - (2 * (x0 - cx)) * k / 24; s.lineTo(x, capY(x, cx)); }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), faceMat); m.position.z = 0.003; scene.add(m); return m;
  });
  // valley slabs in front of the cut, outside the mountain
  const texGrass = speckleTex({ base: '#9ccf7a', seed: 11, period: 18, specks: [{ color: '#7fb55e', n: 500, r0: 3, r1: 9 }, { color: '#b9e096', n: 300, r0: 2, r1: 6 }, { color: '#5f9a46', n: 120, r0: 2, r1: 5 }] });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texGrass, roughness: 0.95 });
  const worldUV = m => { const g = m.geometry, pa = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal; m.updateMatrixWorld(); const v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); const nn = new THREE.Vector3().fromBufferAttribute(n, i);
      if (Math.abs(nn.y) > 0.5) uv.setXY(i, v.x, -v.z); else if (Math.abs(nn.x) > 0.5) uv.setXY(i, v.z, v.y); else uv.setXY(i, v.x, v.y); } uv.needsUpdate = true; };
  for (const [x0, x1] of [[-1500, -158.5], [158.5, 270]]) {
    const cx = (x0 + x1) / 2;
    const top = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.6, 420), grassMat); top.position.set(cx, -0.3, 210); top.receiveShadow = true; scene.add(top); worldUV(top);
    const body = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 419.4, 420), faceMat); body.position.set(cx, -0.6 - 209.7, 210); scene.add(body); worldUV(body);
  }
  // channel lining (back half-cylinder), road deck, lane lines, lamps
  const liningMat = new THREE.MeshStandardMaterial({ color: 0xd6d2ca, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x3a352c, emissiveIntensity: 0.35 });
  const halfTubeX = (len, r) => { const g = new THREE.CylinderGeometry(r, r, len, 20, 1, true, Math.PI / 2, Math.PI); g.rotateZ(-Math.PI / 2); return g; };
  { const m = new THREE.Mesh(halfTubeX(XB - XA, R), liningMat); m.position.set(0, TY, 0); m.receiveShadow = true; scene.add(m); }
  kit.box(scene, [XB - XA, FLOOR - TBOT, R], 0x4a4d52, [0, TBOT, -R / 2]);
  { const n = Math.floor((XB - XA) / 3), dash = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.03, 0.12), new THREE.MeshBasicMaterial({ color: 0xf4f4f0 }), n);
    for (let i = 0; i < n; i++) dash.setMatrixAt(i, _m4.compose(_p.set(XA + 1.5 + i * 3, FLOOR + 0.02, -1.9), _q.identity(), _s1)); scene.add(dash);
    kit.box(scene, [XB - XA, 0.03, 0.1], 0xf2c14e, [0, FLOOR + 0.005, -0.2]); kit.box(scene, [XB - XA, 0.03, 0.1], 0xf2c14e, [0, FLOOR + 0.005, -3.6]);
    const nl = Math.floor((XB - XA) / 4), lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.15, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff1c8 }), nl);
    for (let i = 0; i < nl; i++) lamp.setMatrixAt(i, _m4.compose(_p.set(XA + 2 + i * 4, TY + 2.4, -2.9), _q.identity(), _s1)); scene.add(lamp); }
  // cave domes (back half-ellipsoids) + their floors, blue light + yellow edge strips
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x1a5cff, emissiveIntensity: 0 });
  const caveYellow = new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0 });
  const caveGlow = [];
  for (const cx of CAVES) {
    const g = new THREE.SphereGeometry(1, 28, 12, Math.PI, Math.PI, 0, Math.PI / 2);
    const m = new THREE.Mesh(g, domeMat); m.scale.set(CW, CH, 9); m.position.set(cx, FLOOR, 0); scene.add(m);
    kit.box(scene, [2 * CW, FLOOR - TBOT, 9], 0x4a4d52, [cx, TBOT, -4.5]);
    const y = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 40, Math.PI), caveYellow); y.rotation.x = Math.PI / 2; y.scale.set(CW - 0.3, 8.7, 1); y.position.set(cx, FLOOR + 0.15, 0); scene.add(y);
    const pl = new THREE.PointLight(0x3f7dff, 0, 26, 1.2); pl.position.set(cx, FLOOR + 4, -4); scene.add(pl); caveGlow.push(pl);
  }
  // portals (concrete facades facing out of the mountain)
  const portal = (x, dir) => colorMesh(scene, [{ s: [2.4, 2.6, 12], p: [x + dir * 1.2, TTOP + 1.1, -1.9], c: 0xd7d2c7 }, { s: [2.4, TTOP - 0.2, 2.2], p: [x + dir * 1.2, (TTOP - 0.2) / 2, -6.8], c: 0xd7d2c7 },
    { s: [2.4, TTOP - 0.2, 2.2], p: [x + dir * 1.2, (TTOP - 0.2) / 2, 3.0], c: 0xd7d2c7 }, { s: [2.8, 0.4, 12.5], p: [x + dir * 1.2, TTOP + 2.6, -1.9], c: 0xb8b1a3 }]);
  portal(XA, -1); portal(XB, 1);
  const PORT_TOP = TTOP + 2.8;
  // roads outside: valley road along the lane line, pass road over the top
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x55595e, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [x0, x1] of [[-1500, XA - 1], [XB + 1, 268]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.12, 4.6), roadMat); m.position.set((x0 + x1) / 2, 0.06, -1.9); scene.add(m); }
  { // pass road ribbon along z = ZP
    const pos = [], idx = [], xsP = []; for (let x = -320; x <= 320; x += 2) xsP.push(x);
    xsP.forEach(x => { const y = H(x, ZP) + 0.12; pos.push(x, y, ZP - 2, x, y, ZP + 2); });
    for (let i = 0; i < xsP.length - 1; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x55595e, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m);
    // snow poles along the pass
    const n = 80, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), kit.mat(0xe8402f), n);
    for (let i = 0; i < n; i++) { const x = -160 + i * 4, z = ZP + (i % 2 ? 2.6 : -2.6); pm.setMatrixAt(i, _m4.compose(_p.set(x, H(x, z) + 1.1, z), _q.identity(), _s1)); } scene.add(pm);
  }
  // snow layer on the pass road (grows in S2), drifts, barrier
  const snowRoad = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 5.2), kit.mat(0xffffff, { unique: true }));
  const snowPts = []; for (let x = -170; x <= 170; x += 2) snowPts.push(x);
  const snowLayer = new THREE.InstancedMesh(new THREE.BoxGeometry(2.05, 1, 5.4), kit.mat(0xf8fbff), snowPts.length); snowLayer.frustumCulled = false; scene.add(snowLayer);
  const drifts = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), kit.mat(0xf2f6fb), 120); drifts.frustumCulled = false; scene.add(drifts);
  const driftD = []; { const r = rng(31); for (let i = 0; i < 120; i++) driftD.push([-170 + r() * 300, (r() < 0.5 ? -1 : 1) * (2.8 + r() * 2), 0.7 + r() * 1.2, r()]); }
  const flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff }), 500); flakes.frustumCulled = false; scene.add(flakes);
  const flakeD = []; { const r = rng(33); for (let i = 0; i < 500; i++) flakeD.push([r(), r(), r(), r()]); }
  const barrier = new THREE.Group(); scene.add(barrier); barrier.position.set(-150, H(-150, ZP), ZP + 2.6);
  colorMesh(barrier, [{ s: [0.5, 1.4, 0.5], p: [0, 0.7, 0], c: 0x8e959c }]);
  const barArm = new THREE.Group(); barArm.position.y = 1.2; barrier.add(barArm);
  colorMesh(barArm, [{ s: [0.25, 0.25, 5.6], p: [0, 0, -2.8], c: 0xf4f4f0 }, { s: [0.27, 0.27, 0.8], p: [0, 0, -1], c: 0xe8402f }, { s: [0.27, 0.27, 0.8], p: [0, 0, -2.8], c: 0xe8402f }, { s: [0.27, 0.27, 0.8], p: [0, 0, -4.6], c: 0xe8402f }]);
  // towns, trees, fences
  kit.city(scene, [-430, -60, -250, -12], { seed: 21, minH: 2, maxH: 7, cell: 9, fill: 0.55 });
  kit.city(scene, [-430, 8, -250, 60], { seed: 22, minH: 2, maxH: 7, cell: 9, fill: 0.5 });
  kit.city(scene, [175, 40, 240, 100], { seed: 23, minH: 2, maxH: 6, cell: 8, fill: 0.5 });
  kit.city(scene, [175, -60, 262, -12], { seed: 24, minH: 2, maxH: 6, cell: 8, fill: 0.45 });
  {
    const rt = rng(9);
    for (let k = 0; k < 260; k++) {
      const x = -1100 + rt() * 900, z = -140 + rt() * 300;
      if (Math.abs(z + 1.9) < 8 || (x > -440 && x < -240 && z > -65 && z < 65) || x > -165) continue;
      kit.tree(scene, [x, H(x, Math.min(z, 0)), z], 1.6 + rt() * 1.4);
    }
    // hook trees + fence right beside the valley road
    for (let x = -1000; x < -460; x += 3 + rt() * 3) { kit.tree(scene, [x, 0, 4.4 + rt() * 3], 1.3 + rt() * 0.9); if (rt() < 0.7) kit.tree(scene, [x + rt() * 2, 0, -6.5 - rt() * 4], 1.4 + rt()); }
    const n = 300, fm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), kit.mat(0xf4f1ea), n);
    for (let i = 0; i < n; i++) fm.setMatrixAt(i, _m4.compose(_p.set(-1000 + i * 1.8, 0.5, 1.6), _q.identity(), _s1)); scene.add(fm);
    kit.box(scene, [540, 0.12, 0.1], 0xf4f1ea, [-730, 0.8, 1.6]);
    for (let k = 0; k < 90; k++) { const x = -150 + rt() * 300, z = -10 - rt() * 140, y = H(x, z); if (y < 28 && y > 0.5 && Math.abs(z - ZP) > 9) kit.tree(scene, [x, y, z], 1.3 + rt()); }
    for (let k = 0; k < 40; k++) { const x = 175 + rt() * 90, z = 75 + rt() * 120; kit.tree(scene, [x, 0, z], 1.4 + rt()); }
  }
  const crowdA = kit.crowd(scene, 14, [-200, 6, -170, 18], 0, 3), crowdB = kit.crowd(scene, 10, [262, 16, 268, 19], 0, 4);
  // quay + ferry
  kit.box(scene, [10, 1.2, 22], 0xc9c3b8, [271, -1.0, 8]);
  const ferryA = ferry(scene), ferryB = ferry(scene); ferryB.scale.setScalar(0.8);
  const ferryDeck = []; for (let k = 0; k < 8; k++) { const c = roadCar(ferryA, CARC[k % 8]); c.scale.setScalar(0.55); c.position.set(-10 + (k % 4) * 5, 1.8, k < 4 ? -1.6 : 1.6); }
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(40, 7), new THREE.MeshBasicMaterial({ color: 0xe8f4fa, transparent: true, opacity: 0.7 })); wake.rotation.x = -Math.PI / 2; scene.add(wake);
  const queue = []; for (let k = 0; k < 14; k++) { const c = roadCar(scene, CARC[(k * 3) % 8]); c.scale.setScalar(0.55); queue.push(c); }

  // diorama traffic
  const DS = 0.62;
  const valleyCars = []; for (let k = 0; k < 16; k++) { const c = roadCar(scene, CARC[k % 8]); c.scale.setScalar(k < 6 ? 0.55 : DS); c.visible = false; valleyCars.push(c); }
  const hero = roadCar(scene, 0xe86a5c); hero.scale.setScalar(0.55);
  const passCar = roadCar(scene, 0x4f8fd6); passCar.scale.setScalar(0.55);
  const chanCars = []; for (let k = 0; k < 14; k++) { const c = roadCar(scene, CARC[(k * 5) % 8]); c.scale.setScalar(DS); c.visible = false; chanCars.push(c); }
  const trucks = []; for (let k = 0; k < 6; k++) { const m = dumpTruck(scene); m.scale.setScalar(0.33); m.visible = false; trucks.push(m); }
  const spoil = new THREE.Mesh(new THREE.ConeGeometry(14, 8, 9), new THREE.MeshStandardMaterial({ color: 0x8a8378, flatShading: true })); spoil.position.set(-205, 0, -22); scene.add(spoil);
  // plugs over the undug channel (S4 growth, S8 blasting)
  const plugGeo = new THREE.PlaneGeometry(1, 1); plugGeo.translate(0.5, 0.5, 0);
  const plug = new THREE.Mesh(plugGeo, faceMat); plug.position.z = 0.002; scene.add(plug);
  const setPlug = x0 => { const x = Math.max(XA, x0); plug.visible = x < XB - 0.01; plug.position.set(x, TBOT, 0.002); plug.scale.set(Math.max(0.01, XB - x), TTOP - TBOT + 0.02, 1); plug.updateMatrixWorld();
    // keep world-UV: rebuild uv for the 4 verts
    const uv = plugGeo.attributes.uv, pa = plugGeo.attributes.position; for (let i = 0; i < 4; i++) uv.setXY(i, x + pa.getX(i) * (XB - x), TBOT + pa.getY(i) * (TTOP - TBOT)); uv.needsUpdate = true; };
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.75, depthWrite: false });
  const headGlow = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 10), glowM); headGlow.visible = false; scene.add(headGlow);
  const flashM = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.9, depthWrite: false });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(2.5, 12, 10), flashM); flash.visible = false; scene.add(flash);
  const dust = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.35, 0), kit.mat(0x9a8f80), 90); dust.frustumCulled = false; scene.add(dust);
  // diorama jet fans near the east portal (Gus gag) + gust streaks
  const dFans = [128, 142].map(x => { const f = jetFans(scene, 1.6, 0.6, 2.4); f.position.set(x, TTOP - 1.15, -1.9); return f; });
  const gust = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), 40); gust.frustumCulled = false; scene.add(gust);
  const feathers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.04, 0.16), kit.mat(0x8d95a3), 14); feathers.frustumCulled = false; scene.add(feathers);
  // infographics
  const dimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dimV = (x, y0, y1, z, w = 2.5, r = 0.5) => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [x, y0, z], [x, y1, z], r, 0, { material: dimMat }); kit.rod(g, [x - w, y0, z], [x + w, y0, z], r, 0, { material: dimMat }); kit.rod(g, [x - w, y1, z], [x + w, y1, z], r, 0, { material: dimMat }); g.visible = false; return g; };
  const dimH = (x1, x2, y, z, h = 5, r = 0.9) => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [x1, y, z], [x2, y, z], r, 0, { material: dimMat }); kit.rod(g, [x1, y - h, z], [x1, y + h, z], r, 0, { material: dimMat }); kit.rod(g, [x2, y - h, z], [x2, y + h, z], r, 0, { material: dimMat }); g.visible = false; return g; };
  const br245 = dimH(XA, XB, -14, 1.2, 5, 1.0);
  const XPK = 4, dim14 = dimV(XPK + 9, TTOP + 0.6, prof(XPK) + 1, 1.2, 5, 1.1);
  const arrows = []; { const am = new THREE.MeshBasicMaterial({ color: 0xffe14a }); for (let k = 0; k < 6; k++) { const a = new THREE.Mesh(new THREE.ConeGeometry(4, 8.5, 10), am); a.rotation.x = Math.PI; a.visible = false; scene.add(a); arrows.push(a); } }
  const ticks = CAVES.map(cx => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [cx, -2, 1.2], [cx, -9, 1.2], 0.5, 0, { material: dimMat }); g.visible = false; return g; });

  // =====================================================================================
  // shared interior textures
  // =====================================================================================
  const texRockDark = speckleTex({ base: '#6f6a64', seed: 5, period: 5, bands: [{ color: '#5e5953', n: 12, h: 16, alpha: 0.6 }, { color: '#857f77', n: 8, h: 10, alpha: 0.5 }],
    specks: [{ color: '#4a4540', n: 380, r0: 3, r1: 9, flat: 0.5 }, { color: '#9a948b', n: 300, r0: 2, r1: 6 }, { color: '#3a3632', n: 120, r0: 4, r1: 11, flat: 0.4 }] });
  texRockDark.repeat.set(1, 1);
  const texShot = speckleTex({ base: '#b9b6b0', seed: 7, period: 5, specks: [{ color: '#a29f99', n: 400, r0: 2, r1: 7 }, { color: '#cfccc6', n: 300, r0: 2, r1: 5 }, { color: '#8e8a84', n: 120, r0: 3, r1: 8 }] });
  const tubeX = (r, x0, x1, mat, seg = 32) => { const g = new THREE.CylinderGeometry(r, r, x1 - x0, seg, 1, true); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.x = (x0 + x1) / 2; return m; };
  const tubeUV = (m, r, len) => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * r / 5, uv.getY(i) * len / 5); uv.needsUpdate = true; };

  // =====================================================================================
  // 2. CON: construction heading, face at x = 0, tube along -x
  // =====================================================================================
  const CZ = 8000, CR = 5, CAY = 2.2;
  const con = new THREE.Group(); con.position.set(0, 0, CZ); scene.add(con);
  const conRock = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRockDark, roughness: 0.95, side: THREE.DoubleSide });
  { const m = tubeX(CR, -110, 0, conRock, 36); m.position.y = CAY; tubeUV(m, CR, 110); con.add(m); }
  const CFW = 2 * Math.sqrt(CR * CR - CAY * CAY);
  kit.box(con, [110, 0.3, CFW], 0x6b655d, [-55, -0.3, 0]);
  const faceTex = texRockDark.clone(); faceTex.needsUpdate = true; faceTex.repeat.set(0.25, 0.25);
  const conFace = new THREE.Mesh(new THREE.CircleGeometry(CR + 0.05, 36), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.95, color: 0xb0aaa2 }));
  conFace.rotation.y = -Math.PI / 2; conFace.position.set(0, CAY, 0); con.add(conFace);
  const holeN = 64, holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 8), new THREE.MeshBasicMaterial({ color: 0x15120f }), holeN); con.add(holes);
  const holeP = []; { const r = rng(14); for (let i = 0; i < holeN; i++) { let y, z; do { y = CAY + (r() * 2 - 1) * CR * 0.85; z = (r() * 2 - 1) * CR * 0.85; } while (Math.hypot(y - CAY, z) > CR * 0.85 || y < 0.4); holeP.push([y, z]); } }
  const jb = jumbo(con); jb.position.set(-10.2, 0, 0);
  const conLights = [[-4, 4.8, 0], [-22, 5.6, 0], [-50, 5.6, 0]].map(([x, y, z]) => { const l = new THREE.PointLight(0xfff0d8, 0, 45, 1.3); l.position.set(x, y, z); con.add(l); return l; });
  const conFlash = new THREE.Mesh(new THREE.CircleGeometry(CR * 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0, depthWrite: false })); conFlash.rotation.y = -Math.PI / 2; conFlash.position.set(-0.2, CAY, 0); con.add(conFlash);
  const chunks = []; { const rc = rng(21); for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + rc() * 0.4, 0), new THREE.MeshStandardMaterial({ map: faceTex, color: 0xb0aaa2, roughness: 0.95 })); const a = rc() * Math.PI * 2, rr = Math.sqrt(rc()) * CR * 0.85; m.userData = { y: CAY + Math.sin(a) * rr, z: Math.cos(a) * rr, v: 4 + rc() * 9, vy: rc() * 3, vz: (rc() - 0.5) * 4, s: rc() }; m.visible = false; con.add(m); chunks.push(m); } }
  // rock bursts on the walls (S9): plates eject from the wall around x in [-46, -30]
  const plates = []; { const r = rng(44); for (let n = 0; n < 26; n++) { const a = (r() < 0.5 ? 1 : -1) * (0.35 + r() * 1.0) + Math.PI / 2 * 0, ang = (r() < 0.5 ? 0.25 : 2.9) + (r() - 0.5) * 1.2; const x = -46 + r() * 16;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9 + r() * 0.9, 0.12, 0.6 + r() * 0.7), new THREE.MeshStandardMaterial({ map: faceTex, color: 0xc8c0b6, roughness: 0.9 })); con.add(m);
    const ny = Math.sin(ang), nz = Math.cos(ang); m.userData = { x, y: CAY + ny * (CR - 0.1), z: nz * (CR - 0.1), ny, nz, t0: r() * 0.85, s: r() }; m.visible = false; plates.push(m); } }
  const burstDust = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: 0xb8b0a4, transparent: true, opacity: 0.7 }), 120); burstDust.frustumCulled = false; con.add(burstDust);
  // bolts + shotcrete (S10)
  const boltX = []; for (let x = -60; x <= -24; x += 2) boltX.push(x);
  const boltA = [-0.3, 0.2, 0.75, 1.3, 1.85, 2.4, 2.95, 3.45];
  const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0xd9dde0, metalness: 0.6, roughness: 0.3 }), boltX.length * boltA.length); bolts.frustumCulled = false; con.add(bolts);
  const bplates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: 0xe86a5c }), boltX.length * boltA.length); bplates.frustumCulled = false; con.add(bplates);
  const shot = tubeX(CR - 0.06, -1, 0, new THREE.MeshStandardMaterial({ color: 0xffffff, map: texShot, roughness: 0.9, side: THREE.DoubleSide }), 36); shot.position.y = CAY; con.add(shot); shot.visible = false;
  const sprayer = new THREE.Group(); con.add(sprayer);
  colorMesh(sprayer, [{ s: [4.5, 1.4, 2.4], p: [0, 0.9, 0], c: 0x6cc3a0 }, { s: [1.8, 1.4, 2.2], p: [1.6, 2.3, 0], c: 0x6cc3a0 }, { s: [3.6, 0.3, 0.3], p: [2.4, 3.6, 0], c: 0x3a3f47 }]);
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd9d6cf }), 90); spray.frustumCulled = false; con.add(spray);
  const conWorkers = []; for (let k = 0; k < 4; k++) { const p = kit.person(con, [0, 0, 0], 1); kit.box(p, [0.5, 0.28, 0.5], 0xff8a2b, [0, 1.66, 0]); kit.box(p, [0.5, 0.25, 0.46], 0xf2c14e, [0, 0.95, 0]); conWorkers.push(p); }

  // =====================================================================================
  // 3. INT: finished road tunnel along x (floor y = 0), lanes at z = ±1.8
  // =====================================================================================
  const IZ = 6000, IR = 5.4, IAY = 1.9, IX0 = -420, IX1 = 420;
  const int = new THREE.Group(); int.position.set(0, 0, IZ); scene.add(int);
  const intWall = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texShot, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x1d1c1a, emissiveIntensity: 0.5 });
  { const m = tubeX(IR, IX0, IX1, intWall, 40); m.position.y = IAY; tubeUV(m, IR, IX1 - IX0); int.add(m); }
  const IW = 2 * Math.sqrt(IR * IR - IAY * IAY);
  kit.box(int, [IX1 - IX0, 0.4, IW], 0x3b3e43, [(IX0 + IX1) / 2, -0.4, 0]);
  const _lines = (grp, x0, x1) => {
    const n = Math.floor((x1 - x0) / 9), dash = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.02, 0.15), new THREE.MeshBasicMaterial({ color: 0xf4f4f0 }), n);
    for (let i = 0; i < n; i++) dash.setMatrixAt(i, _m4.compose(_p.set(x0 + 2 + i * 9, 0.01, 0), _q.identity(), _s1)); grp.add(dash);
    for (const z of [-3.7, 3.7]) kit.box(grp, [x1 - x0, 0.02, 0.16], 0xffc93a, [(x0 + x1) / 2, 0.0, z], { material: new THREE.MeshBasicMaterial({ color: 0xffc93a }) });
    // reflector posts + wall light strips
    const nl = Math.floor((x1 - x0) / 10), wl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.18, 0.12), new THREE.MeshBasicMaterial({ color: 0xfff5dc }), nl * 2);
    for (let i = 0; i < nl; i++) for (const [j, s] of [[0, 1], [1, -1]]) wl.setMatrixAt(2 * i + j, _m4.compose(_p.set(x0 + 4 + i * 10, 3.9, s * 4.6), _q.identity(), _s1)); grp.add(wl);
    const np = Math.floor((x1 - x0) / 5), rp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), new THREE.MeshBasicMaterial({ color: 0xf4f4f0 }), np * 2), rr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), new THREE.MeshBasicMaterial({ color: 0xff7a1a }), np * 2);
    for (let i = 0; i < np; i++) for (const [j, s] of [[0, 1], [1, -1]]) { rp.setMatrixAt(2 * i + j, _m4.compose(_p.set(x0 + 2.5 + i * 5, 0.45, s * 4.45), _q.identity(), _s1)); rr.setMatrixAt(2 * i + j, _m4.compose(_p.set(x0 + 2.5 + i * 5, 0.78, s * 4.45), _q.identity(), _s1)); }
    grp.add(rp, rr);
  };
  _lines(int, IX0, IX1);
  const intFans = []; for (let x = IX0 + 40; x < IX1; x += 70) { const f = jetFans(int, 3.0, 0.75, 3.6); f.position.set(x, IAY + IR - 1.45, 0); intFans.push(f); }
  const intLights = [-60, 0, 60].map(x => { const l = new THREE.PointLight(0xfff0d8, 0, 60, 1.2); l.position.set(x, 4.5, 0); int.add(l); return l; });
  const intCars = []; for (let k = 0; k < 16; k++) { const c = roadCar(int, CARC[(k * 3 + 1) % 8]); c.userData = { lane: k % 3 === 2 ? -1 : 1, x0: k * 47, v: 17 + (k % 4) * 1.5 }; intCars.push(c); }
  const fumeN = 220, fumes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6e6a64, transparent: true, opacity: 0.38, depthWrite: false }), fumeN); fumes.frustumCulled = false; int.add(fumes);
  const fumeD = []; { const r = rng(52); for (let i = 0; i < fumeN; i++) fumeD.push([r(), r(), r(), r()]); }

  // =====================================================================================
  // 4. PLANT: air treatment cavern along x, floor y = 0
  // =====================================================================================
  const PZ = 10000, plant = new THREE.Group(); plant.position.set(0, 0, PZ); scene.add(plant);
  const plantRock = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRockDark, roughness: 0.95, side: THREE.DoubleSide });
  { const m = tubeX(13, -45, 45, plantRock, 40); tubeUV(m, 13, 90); plant.add(m); }
  kit.box(plant, [90, 0.4, 26], 0x5a5650, [0, -0.4, 0]);
  { const d = new THREE.Mesh(new THREE.CircleGeometry(13, 24), plantRock); d.rotation.y = Math.PI / 2; d.position.x = -45; plant.add(d); const d2 = d.clone(); d2.rotation.y = -Math.PI / 2; d2.position.x = 45; plant.add(d2); }
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x3fb8ff, emissiveIntensity: 0.6 });
  const banks = [];
  for (const [x, c] of [[-6, 0xffb35a], [6, 0x7ee0ff]]) {
    const g = new THREE.Group(); g.position.x = x; plant.add(g);
    colorMesh(g, [{ s: [2.4, 8.4, 0.6], p: [0, 4.2, -9.4], c: 0x8e959c }, { s: [2.4, 8.4, 0.6], p: [0, 4.2, 9.4], c: 0x8e959c }, { s: [2.4, 0.6, 19.4], p: [0, 8.4, 0], c: 0x8e959c }]);
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 });
    for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.5, 2.9), m); p.position.set(0, 1.6 + (k % 2) * 3.4, -6.4 + Math.floor(k / 2) * 6.4); g.add(p);
      for (let j = 0; j < 5; j++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 2.9), kit.mat(0x3a3f47)); s.position.set(0, p.position.y - 1.0 + j * 0.5, p.position.z); g.add(s); } }
    banks.push(m);
  }
  const bigFan = new THREE.Group(); bigFan.position.set(-38, 5, 0); plant.add(bigFan);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.35, 8, 28), kit.mat(0xf2b632)); ring.rotation.y = Math.PI / 2; bigFan.add(ring);
    const bl = new THREE.Group(); bigFan.add(bl); bigFan.userData.bl = bl; for (let k = 0; k < 7; k++) { const p = new THREE.Group(); p.rotation.x = k * Math.PI * 2 / 7; const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 1.1), kit.mat(0x3a3f47)); b.position.y = 1.9; b.rotation.y = 0.5; p.add(b); bl.add(p); } }
  const airN = 360, airDirty = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 5), new THREE.MeshStandardMaterial({ color: 0x5c564e }), airN), airClean = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshBasicMaterial({ color: 0x9fe6ff }), airN);
  airDirty.frustumCulled = airClean.frustumCulled = false; plant.add(airDirty, airClean);
  const airD = []; { const r = rng(71); for (let i = 0; i < airN; i++) airD.push([r(), r() * 2 - 1, r(), r()]); }
  const plantLights = [[-20, 9, 0], [0, 10, 0], [20, 9, 0]].map(([x, y, z]) => { const l = new THREE.PointLight(0xe8f0ff, 0, 50, 1.2); l.position.set(x, y, z); plant.add(l); return l; });
  const plantWorkers = []; for (let k = 0; k < 3; k++) { const p = kit.person(plant, [0, 0, 0], 1); kit.box(p, [0.5, 0.28, 0.5], 0xff8a2b, [0, 1.66, 0]); plantWorkers.push(p); }

  // =====================================================================================
  // 5. CAVE: tunnel tubes x in [IX0, -20] and [20, IX1] + dome cavern at x = 0
  // =====================================================================================
  const KZ = 12000, cave = new THREE.Group(); cave.position.set(0, 0, KZ); scene.add(cave);
  { for (const [a, b] of [[-260, -17], [17, 260]]) { const m = tubeX(IR, a, b, intWall, 40); m.position.y = IAY; tubeUV(m, IR, b - a); cave.add(m); } }
  kit.box(cave, [520, 0.4, 30], 0x3b3e43, [0, -0.4, 0]);
  _lines(cave, -260, -17); _lines(cave, 17, 260);
  { const n = 5; for (let i = 0; i < n; i++) kit.box(cave, [3, 0.02, 0.15], 0, [-14 + i * 7, 0.01, 0], { material: new THREE.MeshBasicMaterial({ color: 0xf4f4f0 }) }); for (const z of [-3.7, 3.7]) kit.box(cave, [34, 0.02, 0.16], 0, [0, 0, z], { material: new THREE.MeshBasicMaterial({ color: 0xffc93a }) }); }
  const caveRock = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, map: texRockDark, roughness: 0.9, side: THREE.BackSide, emissive: 0x2050ff, emissiveIntensity: 0.4 });
  { const g = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2); const m = new THREE.Mesh(g, caveRock); m.scale.set(22, 11, 14); cave.add(m);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 4); uv.needsUpdate = true; }
  kit.box(cave, [44, 0.38, 28], 0x45484d, [0, -0.38, 0]);
  for (const x of [-17, 17]) { const pr = new THREE.Mesh(new THREE.TorusGeometry(IR, 0.45, 8, 32, Math.PI * 1.2), kit.mat(0xd7d2c7)); pr.rotation.set(0, Math.PI / 2, -Math.PI * 0.1); pr.position.set(x, IAY, 0); cave.add(pr); }
  const ringY = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 4, 80), new THREE.MeshBasicMaterial({ color: 0xffc23a })); ringY.rotation.x = Math.PI / 2; ringY.scale.set(21.6, 13.6, 1); ringY.position.y = 0.5; cave.add(ringY);
  const glowRing = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 60, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  glowRing.scale.set(21.4, 1.3, 13.4); glowRing.position.y = 0.65; cave.add(glowRing);
  const caveLights = [[0, 8, 0, 0x4f7dff, 60], [-12, 3, -8, 0x3f6dff, 40], [12, 3, 8, 0x3f6dff, 40], [0, 1, -11, 0xffb040, 26], [0, 1, 11, 0xffb040, 26]].map(([x, y, z, c, i]) => { const l = new THREE.PointLight(c, 0, 40, 1.1); l.position.set(x, y, z); l.userData.i = i; cave.add(l); return l; });
  const parked = [[-6, 7.5], [1, 7.6], [8, 7.3], [-3, -8]].map(([x, z], k) => { const c = roadCar(cave, CARC[(k * 2 + 3) % 8]); c.position.set(x, 0, z); c.rotation.y = k === 3 ? Math.PI : 0.05; return c; });
  const stretchers = []; for (let k = 0; k < 6; k++) { const p = kit.person(cave, [-7 + k * 2.7, 0, k % 2 ? 9.6 : 5.6], 1); stretchers.push(p); }
  const caveCars = []; for (let k = 0; k < 6; k++) { const c = roadCar(cave, CARC[(k * 3 + 2) % 8]); c.userData = { lane: k % 2 ? -1 : 1, x0: k * 70, v: 15 }; caveCars.push(c); }

  // =====================================================================================
  // Gus + labels
  // =====================================================================================
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const lbl1300 = kit.label(scene, 'PASS ≈ 1,300 m', [0, 0, 0], 1, { color: '#ffffff' });
  const lblClosed = kit.label(scene, 'CLOSED ALL WINTER', [0, 0, 0], 1, { color: '#ff5a3c', stroke: '#ffffff' });
  const lblSlow = kit.label(scene, 'SLOW + QUEUES', [0, 0, 0], 1, { color: '#ffe14a' });
  const lblL = kit.label(scene, 'LÆRDAL', [XA - 18, 22, 4], 7);
  const lblA = kit.label(scene, 'AURLAND', [XB + 22, 22, 4], 7);
  const lbl245 = kit.label(scene, '24.5 km · world record', [0, -30, 1.5], 16);
  const lbl1400 = kit.label(scene, '1,400 m of rock', [XPK + 46, 88, 1.5], 14);
  const lbl100 = kit.label(scene, '≈ 100 HOLES', [0, 0, 0], 1, { color: '#ffe14a' });
  const lbl25 = kit.label(scene, '2.5 million m³', [0, 0, 0], 1);
  const lblBurst = kit.label(scene, 'ROCK BURST!', [0, 0, 0], 1, { color: '#ff5a3c', stroke: '#ffffff' });
  const lbl200k = kit.label(scene, '200,000 BOLTS', [0, 0, 0], 1);
  const lblFumes = kit.label(scene, 'EXHAUST', [0, 0, 0], 1, { color: '#d8d2c8' });
  const lblFans = kit.label(scene, 'JET FANS', [0, 0, 0], 1, { color: '#ffe14a' });
  const lblDust = kit.label(scene, 'DUST', [0, 0, 0], 0.8, { color: '#ffcf8a' });
  const lblNO2 = kit.label(scene, 'NO₂', [0, 0, 0], 0.8, { color: '#bff0ff' });
  const lbl20 = kit.label(scene, '20 MIN OF THIS', [0, 0, 0], 1);
  const lblK = ['6 km', '12 km', '18 km'].map((s, k) => kit.label(scene, s, [CAVES[k], -15, 1.5], 6.5, { color: '#bfe0ff' }));
  const lblSun = kit.label(scene, 'BLUE + YELLOW = SUNRISE', [0, 0, 0], 1, { color: '#ffd27a' });
  const title = kit.label(scene, 'LÆRDAL TUNNEL', [0, 0, 0], 0.85);
  const sub = kit.label(scene, 'Lærdal – Aurland · Norway', [0, 0, 0], 0.46);
  const gusBubble = kit.bubble(scene, 'Rude!', [0, 0, 0], 2.2);
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6);
  const yawn = kit.bubble(int, 'So… long…', [0, 0, 0], 1.0);
  const allLabels = [lbl1300, lblClosed, lblSlow, lblL, lblA, lbl245, lbl1400, lbl100, lbl25, lblBurst, lbl200k, lblFumes, lblFans, lblDust, lblNO2, lbl20, ...lblK, lblSun, title, sub, gusBubble, nextBubble, yawn];
  allLabels.forEach(l => (l.visible = false));
  const hudLabels = [lblDust, lblNO2, lbl1300, lblClosed, lblSlow, lbl100, lbl25, lblBurst, lbl200k, lblFumes, lblFans, lbl20, lblSun, title, sub];

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); };
  const setOf = t => inS(t, 7) || inS(t, 9, 10) ? 'con' : inS(t, 11, 12) || inS(t, 15) ? 'int' : inS(t, 13) ? 'plant' : inS(t, 17, 18) ? 'cave' : 'out';
  const skyFog = { color: scene.fog.color.clone(), near: 700, far: 2400 };
  let skyBg = scene.background; const darkBg = new THREE.Color(0x0d1014);

  // timing anchors
  const t1300 = at(/^1/, T0(1) + 1.5, T0(1) + 3.0);
  const tSnow = at(/^snow/i, T0(2), T0(2) + 1.2);
  const tSlow = at(/^slow/i, T0(3), T0(3) + 1.4);
  const t245 = at(/^24/, T0(5), T0(5) + 0.4), tLongest = at(/^longest/i, T0(5), T0(5) + 2.0);
  const t1400 = at(/^1/, T0(6) + 0.6, T0(6) + 1.0);
  const t100 = at(/^100/, T0(7), T0(7) + 1.4), tBlast = at(/^blast/i, T0(7) + 1.5, T0(7) + D(7) - 0.5);
  const tMillion = at(/^million/i, T0(8), T0(8) + 2.6);
  const tBurst = at(/^burst/i, T0(9), T0(9) + 2.8);
  const t200k = at(/^200/, T0(10), T0(10) + 0.9), tSpray = at(/^spray/i, T0(10), T0(10) + 3.2);
  const tExh = at(/^exhaust/i, T0(11), T0(11) + 3.0);
  const tFans = at(/^fans/i, T0(12), T0(12) + 1.0);
  const tDust = at(/^dust/i, T0(13), T0(13) + 1.4), tNO2 = at(/^nitrogen/i, T0(13), T0(13) + 2.0);
  const tBlow = at(/^blow/i, T0(14), T0(14) + 2.4);
  const t20 = at(/^20/, T0(15), T0(15) + 1.2);
  const tCaves = at(/^caves/i, T0(16), T0(16) + 1.3);
  const tSunrise = at(/^sunrise/i, T0(17), T0(17) + 3.6);

  // traffic helpers (diorama)
  const poseChan = (c, x, lane, dir) => { c.visible = true; c.position.set(x, FLOOR, lane); c.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); };
  const heroX = t => -760 + 31 * t;
  const passX = t => lerp(-200, -40, prog(t, T0(1), D(1) + 0.4, ease.linear));
  const passX2 = t => lerp(-48, -40, prog(t, T0(2), D(2), ease.out));
  const digFront = t => {
    if (t < T0(4)) return XA;
    if (inS(t, 4)) return lerp(XA, XB, prog(t, T0(4) + 0.3, D(4) - 0.2, ease.inOut));
    if (inS(t, 8)) { const u = (t - T0(8)) / D(8), step = Math.floor(u * 6), f = u * 6 - step; return -60 + 16 * step + 16 * sm(f * 3); }
    return XB;
  };
  const gusFly = t => {                     // S14: in through the east portal, blown back out
    const tb = tBlow - 0.3, a = t - T0(14);
    if (t < tb) { const k = clamp(a / (tb - T0(14))); return { x: lerp(196, 146, ease.out(k)), y: lerp(6.5, TY + 0.2, ease.out(k)), z: lerp(4, -1.25, ease.out(k)), spin: 0, blown: 0 }; }
    const b = t - tb, k = 1 - Math.exp(-b * 1.6);
    const k2 = 1 - Math.exp(-b * 1.1); return { x: 146 + 30 * k2, y: TY + 0.2 + 5 * k2, z: -1.25 + 13 * k2, spin: b * 9 * (1 - k2 * 0.7), blown: 1 };
  };
  const intHeroX = t => inS(t, 15) ? -150 + 19 * (t - T0(15)) : -300 + 18 * (t - T0(11));
  const gusFinal = () => new THREE.Vector3(XB + 1.2, PORT_TOP, -0.6);

  // ---------------- timeline ----------------
  on(t => {
    const set = setOf(t);
    con.visible = set === 'con'; int.visible = set === 'int'; plant.visible = set === 'plant'; cave.visible = set === 'cave';
    if (set === 'out') { scene.background = skyBg; setGolden(prog(t, T0(19) - 0.2, 1.4)); skyBg = scene.background; scene.fog.color.copy(skyFog.color).lerp(new THREE.Color('#ffe2b8'), prog(t, T0(19) - 0.2, 1.4)); scene.fog.near = 700; scene.fog.far = 2400; sun.intensity = 2.6; }
    else {
      scene.background = darkBg; hemi.intensity = set === 'cave' ? 0.35 : 0.4; sun.intensity = 0.3;
      const haze = inS(t, 11, 12) ? prog(t, T0(11) + 0.5, 2.4) * (1 - 0.6 * prog(t, tFans + 0.6, 2.0)) : 0;
      scene.fog.color.set(set === 'cave' ? 0x101a33 : 0x121518).lerp(new THREE.Color(0x6a645a), haze);
      scene.fog.near = lerp(set === 'cave' ? 40 : 25, 4, haze); scene.fog.far = lerp(set === 'cave' ? 220 : 170, 55, haze);
    }
    focusSun(set === 'con' ? 0 : set === 'int' ? 0 : set === 'plant' ? 0 : set === 'cave' ? 0 : inS(t, 0) ? -600 : inS(t, 1, 2) ? -80 : inS(t, 3) ? 260 : 0, 0,
      set === 'con' ? CZ : set === 'int' ? IZ : set === 'plant' ? PZ : set === 'cave' ? KZ : inS(t, 1, 2) ? ZP : 0);
    conLights.forEach(l => (l.intensity = con.visible ? 26 : 0)); intLights.forEach(l => (l.intensity = int.visible ? 10 : 0));
    plantLights.forEach(l => (l.intensity = plant.visible ? 30 : 0)); caveLights.forEach(l => (l.intensity = cave.visible ? l.userData.i : 0));

    // --- diorama ---
    const df = digFront(t); setPlug(df);
    const caveOpen = CAVES.map((cx, k) => t >= (tCaves ?? T0(16) + 1) - 0.2 + k * 0.45 || t >= T0(17));
    cavePlugs.forEach((p, k) => (p.visible = !caveOpen[k] || (inS(t, 8))));
    const anyOpen = caveOpen.some(x => x) && !inS(t, 8);
    domeMat.emissiveIntensity = anyOpen ? 0.9 + 0.2 * Math.sin(t * 3) : 0; caveYellow.opacity = anyOpen ? 1 : 0;
    caveGlow.forEach((l, k) => (l.intensity = caveOpen[k] && set === 'out' && !inS(t, 8) ? 14 : 0));
    headGlow.visible = inS(t, 4) || inS(t, 8); if (headGlow.visible) { headGlow.position.set(df, TY, -0.8); headGlow.scale.setScalar(0.7 + 0.3 * Math.sin(t * 20)); }
    const blast8 = inS(t, 8) ? ((t - T0(8)) / D(8) * 6) % 1 : 1;
    flash.visible = inS(t, 8) && blast8 < 0.18; if (flash.visible) { flash.position.set(df + 0.6, TY, -0.6); flash.scale.setScalar(0.6 + 3 * blast8 / 0.18); flashM.opacity = 0.95 * (1 - blast8 / 0.18); }
    for (let n = 0; n < 90; n++) {
      const show = inS(t, 4) || inS(t, 8);
      if (!show) { _o.position.set(0, -999, 0); _o.scale.setScalar(0.001); }
      else { const ph = (t * 1.3 + n * 0.0831) % 1, a = n * 2.39; _o.position.set(df - (1 + ph * 6), TY + Math.sin(a) * 1.5 * ph + ph, -0.9 + Math.cos(a) * 0.8 + ph * 2.2); _o.scale.setScalar(1.1 * (1 - ph) + 0.1); }
      _o.rotation.set(n, t * 2 + n, 0); _o.updateMatrix(); dust.setMatrixAt(n, _o.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
    spoil.scale.set(1, Math.max(0.05, inS(t, 8) ? 0.3 + 0.7 * prog(t, T0(8), D(8), ease.linear) : t > T0(8) ? 1 : 0.05), 1);

    // valley traffic (hook + general), channel traffic once the tunnel is open
    hero.visible = inS(t, 0); if (hero.visible) { hero.position.set(heroX(t), 0.06, LE); hero.rotation.y = 0; }
    valleyCars.forEach((c, k) => {
      c.visible = set === 'out' && !inS(t, 1, 2);
      if (!c.visible) return;
      if (k < 6) { const x = -460 - wrap(k * 90 + t * 26, 0, 560); c.position.set(x, 0.06, LW); c.rotation.y = Math.PI; }
      else if (k < 11) { const x = -1000 + wrap((k - 6) * 120 + t * 20, 0, 840); c.position.set(x, 0.06, LE); c.rotation.y = 0; c.scale.setScalar(0.55); if (inS(t, 0) && Math.abs(x - heroX(t)) < 14) c.visible = false; }
      else { const x = XB + 1 + wrap((k - 11) * 22 + t * 9, 0, 105); c.position.set(x, 0.06, k % 2 ? LE : LW); c.rotation.y = k % 2 ? 0 : Math.PI; c.scale.setScalar(0.55); }
    });
    const chanOn = t >= T0(5) && set === 'out' && !inS(t, 8) && !inS(t, 14);
    chanCars.forEach((c, k) => {
      c.visible = false; if (!chanOn) return;
      if (inS(t, 5) && k === 0) { poseChan(c, lerp(XA + 6, XB + 30, prog(t, T0(5), D(5) + 0.2, ease.linear)), LE, 1); c.scale.setScalar(0.5); return; }
      if (inS(t, 5)) return;
      const dir = k % 2 ? -1 : 1, x = dir > 0 ? XA - 20 + wrap(k * 41 + t * 24, 0, 354) : XB + 20 - wrap(k * 37 + t * 24, 0, 354);
      poseChan(c, x, dir > 0 ? LE : LW, dir); c.scale.setScalar(DS);
    });
    // trucks hauling rock out of the west portal (S8)
    trucks.forEach((m, k) => { m.visible = inS(t, 8); if (!m.visible) return; const u = wrap((t - T0(8)) * 0.42 + k / 6, 0, 1), x = lerp(df - 4, -205, u);
      m.position.set(x, x < XA ? 0.06 : FLOOR, x < XA - 20 ? lerp(LW, -14, clamp((XA - 20 - x) / 30)) : LW); m.rotation.y = Math.PI; });
    // pass: car climbs (S1), snow (S2)
    passCar.visible = inS(t, 1, 2); if (passCar.visible) { const x = inS(t, 1) ? passX(t) : passX2(t), y = H(x, ZP + 1); const dx = 1.5, sl = Math.atan2(H(x + dx, ZP + 1) - H(x - dx, ZP + 1), 2 * dx);
      passCar.position.set(x, y + 0.12, ZP + 1); passCar.rotation.set(0, 0, sl); }
    const sn = inS(t, 2) ? prog(t, (tSnow ?? T0(2) + 0.5) - 0.3, 2.6) : t > T0(3) && t < T0(4) ? 1 : 0;
    snowPts.forEach((x, i) => { const y = H(x, ZP), h = Math.max(0.001, sn * (0.9 + 0.4 * Math.sin(x * 0.7))); snowLayer.setMatrixAt(i, _m4.compose(_p.set(x, y + h / 2, ZP), _q.identity(), new THREE.Vector3(1, h, 1))); });
    snowLayer.instanceMatrix.needsUpdate = true; snowLayer.visible = sn > 0.01;
    driftD.forEach((d, i) => { const k = clamp(sn * 1.4 - d[3] * 0.4), z = ZP + d[1]; _o.position.set(d[0], H(d[0], z) + 0.2, z); _o.scale.set(d[2] * 1.6 * k + 0.001, d[2] * 0.7 * k + 0.001, d[2] * k + 0.001); _o.rotation.set(0, i, 0); _o.updateMatrix(); drifts.setMatrixAt(i, _o.matrix); });
    drifts.instanceMatrix.needsUpdate = true; drifts.visible = sn > 0.01;
    flakes.visible = inS(t, 2);
    if (flakes.visible) { const cp = camera.position; flakeD.forEach((d, i) => { const fy = wrap(d[1] * 30 - t * 6 * (0.6 + d[3] * 0.5), -12, 18); _o.position.set(cp.x - 18 + wrap(d[0] * 50 + t * 3, 0, 50), cp.y + fy, cp.z - 25 + d[2] * 30); _o.rotation.set(t + i, i, 0); _o.scale.setScalar(1); _o.updateMatrix(); flakes.setMatrixAt(i, _o.matrix); }); flakes.instanceMatrix.needsUpdate = true; }
    barArm.rotation.x = inS(t, 2) ? -lerp(Math.PI / 2, 0, prog(t, T0(2) + 1.8, 0.8, ease.out)) : -Math.PI / 2;
    // ferry + queue
    ferryA.position.set(inS(t, 3) ? lerp(296, 312, prog(t, T0(3), D(3) + 0.2, ease.linear)) : 300, -0.2, 9); ferryA.rotation.y = 0;
    wake.position.set(ferryA.position.x - 32, -0.5, 9); wake.visible = inS(t, 3);
    ferryB.position.set(lerp(560, 520, prog(t, T0(3), D(3), ease.linear)), -0.2, 60); ferryB.rotation.y = Math.PI;
    queue.forEach((c, k) => { const x = 264 - k * 3.1 - (k > 6 ? 2 : 0) + (inS(t, 3) ? Math.max(0, Math.sin((t - T0(3)) * 2 - k * 0.5)) * 0.6 : 0); c.position.set(x, 0.06, 12.5); c.rotation.y = 0; });
    [...crowdA, ...crowdB].forEach((p, k) => { p.position.y = Math.abs(Math.sin(t * 3 + k)) * 0.2; p.rotation.y = Math.sin(t * 1.3 + k) * 0.8; });
    // diorama fans + gust (S14)
    dFans.forEach(f => f.userData.blades.forEach(b => (b.rotation.x = t * (inS(t, 14) ? 30 : 8))));
    const gOn = inS(t, 14) && t > tBlow - 0.5;
    gust.visible = gOn;
    if (gOn) { for (let n = 0; n < 40; n++) { const ph = (t * 2.2 + n * 0.137) % 1; _o.position.set(126 + ph * 70, TY - 1.2 + (n % 7) * 0.45 + ph * (n % 3) * 1.5, -2.3 + (n % 5) * 0.55 + ph * 5 * ((n % 4) / 4)); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); gust.setMatrixAt(n, _o.matrix); } gust.instanceMatrix.needsUpdate = true; }
    feathers.visible = gOn;
    if (gOn) { const b = t - (tBlow - 0.3); for (let n = 0; n < 14; n++) { const k = clamp(b / 3); _o.position.set(146 + b * (6 + n * 1.5), TY + 1 + Math.sin(n * 3 + t * 3) * 0.6 + b * (n % 4) * 0.5 - b * b * 0.2, -1 + (n % 5) * b * 0.8); _o.rotation.set(t * 3 + n, n, t * 2); _o.scale.setScalar(1 - 0.5 * k); _o.updateMatrix(); feathers.setMatrixAt(n, _o.matrix); } feathers.instanceMatrix.needsUpdate = true; }
    // infographics
    br245.visible = inS(t, 5) && t >= t245 - 0.1; showPop(lbl245, t, Math.max(t245, T0(5) + 1.8), T0(6));
    dim14.visible = inS(t, 6) && t >= T0(6) + 0.3; showPop(lbl1400, t, Math.min(t1400 - 0.1, T0(6) + 1.0), T0(7));
    arrows.forEach((a, k) => { a.visible = inS(t, 6) && t >= T0(6) + 0.3; if (a.visible) { const ph = ((t * 0.8) + k / 6) % 1, x = -60 + k * 24; a.position.set(x, lerp(prof(x) + 6, TTOP + 6, ph), 2); a.scale.setScalar(sm(ph * 4) * (1 - sm((ph - 0.8) * 5))); } });
    showPop(lblL, t, T0(4) + 0.3, T0(5)); showPop(lblA, t, T0(4) + 0.9, T0(5));
    ticks.forEach((g, k) => (g.visible = inS(t, 16) && caveOpen[k]));
    lblK.forEach((l, k) => showPop(l, t, inS(t, 16) && caveOpen[k] ? (tCaves ?? T0(16) + 1) - 0.2 + k * 0.45 : 1e9, T0(17)));

    // --- CON ---
    if (con.visible) {
      const drill = inS(t, 7), burst = inS(t, 9), bolt = inS(t, 10);
      jb.visible = drill; jb.userData.booms.forEach((b, k) => { const ph = t * 1.6 + k * 0.7; b.drill.position.x = 4.2 + 1.1 * (0.5 + 0.5 * Math.sin(ph * Math.PI)); b.arm.rotation.y = 0.18 * Math.sin(ph * 0.5 + k * 2); b.arm.rotation.z = 0.12 * Math.sin(ph * 0.37 + k); b.drill.rotation.x = t * 30; });
      const nh = drill ? Math.floor(holeN * prog(t, T0(7) + 0.2, (tBlast ?? T0(7) + 3) - T0(7) - 0.4, ease.linear)) : 0;
      holeP.forEach(([y, z], i) => { holes.setMatrixAt(i, _m4.compose(_p.set(-0.03, y, z), qY(-Math.PI / 2), i < nh ? _s1 : new THREE.Vector3(0.001, 0.001, 0.001))); }); holes.instanceMatrix.needsUpdate = true; holes.visible = drill;
      const tb = tBlast ?? T0(7) + 3, bl = drill && t >= tb;
      conFlash.material.opacity = bl ? 0.95 * (1 - prog(t, tb, 0.7)) : 0; conFace.visible = !bl || t > tb + 0.6;
      if (bl) jb.position.x = -10.2 - 2 * prog(t, tb, 0.4, ease.out); else jb.position.x = -10.2;
      chunks.forEach(m => { const u = m.userData, a = t - tb; m.visible = bl && a < 2.5; if (!m.visible) return; m.position.set(-u.v * a, Math.max(0.2, u.y + u.vy * a - 4.9 * a * a), u.z + u.vz * a); m.rotation.set(a * 5 * u.s, a * 3, 0); });
      const tbu = tBurst ?? T0(9) + 2;
      plates.forEach(m => { const u = m.userData, t0 = T0(9) + 0.3 + u.t0 * (D(9) - 0.6), a = t - t0; m.visible = burst || bolt && false;
        if (!burst) { m.visible = false; return; }
        const k = a < 0 ? 0 : a; const v = 4 + u.s * 4;
        m.position.set(u.x + k * u.s, Math.max(0.1, u.y - u.ny * v * k * 0.6 - 4.9 * k * k), u.z - u.nz * v * k); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, u.ny, u.nz)); if (k > 0) m.rotateX(k * 6 * (u.s + 0.3)); });
      for (let n = 0; n < 120; n++) { const p = plates[n % plates.length].userData, t0 = T0(9) + 0.3 + p.t0 * (D(9) - 0.6), a = t - t0;
        if (!burst || a < 0) _o.scale.setScalar(0.001); else { const ph = clamp(a / 1.6); _o.position.set(p.x + Math.sin(n) * 1.5 * ph, p.y - p.ny * ph * 2.5 + Math.cos(n * 2) * ph, p.z - p.nz * ph * 2.5 + Math.sin(n * 3) * ph); _o.scale.setScalar((0.4 + 2.2 * ph) * (1 - ph * 0.7)); }
        _o.rotation.set(n, n, 0); _o.updateMatrix(); burstDust.setMatrixAt(n, _o.matrix); }
      burstDust.instanceMatrix.needsUpdate = true; burstDust.visible = burst;
      const bk = bolt ? prog(t, T0(10) + 0.2, D(10) * 0.7, ease.linear) : 0;
      let bi = 0;
      boltX.forEach((x, ix) => boltA.forEach((a, ia) => {
        const ang = a, y = CAY + Math.sin(ang) * (CR - 0.25), z = Math.cos(ang) * (CR - 0.25);
        const on = bolt && (ix / boltX.length) < bk * 1.15 - (ia % 3) * 0.03;
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Math.sin(ang), Math.cos(ang)));
        const sc = on ? _s1 : new THREE.Vector3(0.001, 0.001, 0.001);
        bolts.setMatrixAt(bi, _m4.compose(_p.set(x, y, z), q, sc)); bplates.setMatrixAt(bi, _m4.compose(_p.set(x, CAY + Math.sin(ang) * (CR - 0.55), Math.cos(ang) * (CR - 0.55)), q, sc)); bi++;
      }));
      bolts.instanceMatrix.needsUpdate = true; bplates.instanceMatrix.needsUpdate = true; bolts.visible = bplates.visible = bolt;
      const sk = bolt ? prog(t, (tSpray ?? T0(10) + 2.5) - 0.6, T0(11) - (tSpray ?? T0(10) + 2.5) + 0.6, ease.linear) : 0;
      shot.visible = bolt && sk > 0.01; const sx1 = -64 + 34 * sk; shot.scale.x = Math.max(0.01, sx1 + 64); shot.position.x = -64 + (sx1 + 64) / 2 - 0.5 + 0.5;
      sprayer.visible = bolt; sprayer.position.set(Math.max(-62, sx1 - 5), 0, -1.6);
      spray.visible = bolt && sk > 0.01;
      if (spray.visible) { for (let n = 0; n < 90; n++) { const ph = (t * 3 + n * 0.111) % 1, a = n * 2.4; _o.position.set(sx1 - 5 + 4.2 + ph * 1.2, 3.6 + Math.sin(a) * ph * 2.5 + ph * 0.8, -1.6 + Math.cos(a) * ph * 4); _o.scale.setScalar(0.3 + 0.5 * ph); _o.updateMatrix(); spray.setMatrixAt(n, _o.matrix); } spray.instanceMatrix.needsUpdate = true; }
      conWorkers.forEach((p, k) => { p.visible = drill || bolt; p.position.set((drill ? -14 : -20) - k * 2.2 + Math.sin(t * 1.5 + k) * 0.6, 0, (k % 2 ? 1 : -1) * 2.8); p.rotation.y = Math.sin(t + k) * 0.6; });
    }
    // --- INT ---
    if (int.visible) {
      intFans.forEach(f => f.userData.blades.forEach(b => (b.rotation.x = t * 24)));
      const hx = intHeroX(t);
      intCars.forEach((c, k) => { const u = c.userData; let x = u.lane > 0 ? IX0 + wrap(u.x0 + u.v * t, 0, IX1 - IX0) : IX1 - wrap(u.x0 + u.v * t, 0, IX1 - IX0); if (k === 0) x = hx; c.position.set(x, 0, u.lane * 1.8); c.rotation.y = u.lane > 0 ? 0 : Math.PI;
        c.visible = k === 0 || (u.lane < 0) || (inS(t, 11, 12) && Math.abs(x - hx) > 16); });
      const fOn = inS(t, 11, 12);
      fumes.visible = fOn;
      if (fOn) { const push = inS(t, 12) ? prog(t, tFans - 0.2, 1.2) : 0;
        fumeD.forEach((d, i) => { const c = intCars[i % intCars.length], cp = c.position, ph = (t * (0.4 + d[0] * 0.5) + d[1]) % 1, dir = c.userData.lane;
          _o.position.set(cp.x - dir * (2.4 + ph * 9) + push * ph * 30, 0.5 + ph * 3.5 * d[2], cp.z + (d[3] - 0.5) * 2.5 * ph); _o.scale.setScalar(0.5 + 2.6 * ph); _o.updateMatrix(); fumes.setMatrixAt(i, _o.matrix); });
        fumes.instanceMatrix.needsUpdate = true; }
    }
    // --- PLANT ---
    if (plant.visible) {
      bigFan.userData.bl.rotation.x = t * 9;
      banks.forEach((m, k) => (m.emissiveIntensity = 0.5 + 0.5 * Math.max(0, Math.sin(t * 5 - k * 1.2))));
      airD.forEach((d, i) => { const ph = (t * (0.28 + d[0] * 0.12) + d[2]) % 1, x = -40 + ph * 82, y = 5 + d[1] * 3.6 + Math.sin(t * 2 + i) * 0.3, z = (d[3] * 2 - 1) * 8;
        _o.position.set(x, y, z); _o.rotation.set(0, 0, 0);
        _o.scale.setScalar(x < -6 ? 1 : 0.001); _o.updateMatrix(); airDirty.setMatrixAt(i, _o.matrix);
        _o.scale.setScalar(x > 6 ? 1 : 0.001); _o.updateMatrix(); airClean.setMatrixAt(i, _o.matrix); });
      airDirty.instanceMatrix.needsUpdate = true; airClean.instanceMatrix.needsUpdate = true;
      plantWorkers.forEach((p, k) => p.position.set(-24 + k * 18 + Math.sin(t + k) * 1.5, 0, 10.5 - k));
    }
    // --- CAVE ---
    if (cave.visible) {
      caveCars.forEach(c => { const u = c.userData, x = u.lane > 0 ? -250 + wrap(u.x0 + u.v * t, 0, 500) : 250 - wrap(u.x0 + u.v * t, 0, 500); c.position.set(x, 0, u.lane * 1.8); c.rotation.y = u.lane > 0 ? 0 : Math.PI; });
      stretchers.forEach((p, k) => { const s = Math.sin(t * 2.6 + k * 1.3); p.scale.set(1 - 0.06 * s, 1 + 0.12 * Math.max(0, s), 1 - 0.06 * s); p.rotation.y = t * 0.8 + k; p.position.y = 0; });
      glowRing.material.opacity = 0.55 + 0.1 * Math.sin(t * 2);
      caveRock.emissiveIntensity = lerp(0.22, 0.42, prog(t, T0(17) + 0.5, 1.5));
    }

    // --- Gus ---
    let gusOn = false;
    if (inS(t, 14)) { gusOn = true; const g = gusFly(t); gus.scale.setScalar(2.6); gus.position.set(g.x, g.y - 0.6, g.z); gus.rotation.set(g.spin, Math.PI, g.blown ? g.spin * 0.4 : 0.12 * Math.sin(t * 5)); gus.userData.flap(t * 1.3, true); }
    if (inS(t, 20)) { gusOn = true; const k = prog(t, T0(20) - 0.05, 0.7, ease.out), p = gusFinal(); gus.scale.setScalar(2.2); gus.position.set(p.x + lerp(9, 0, k), p.y + lerp(7, 0, k), p.z + lerp(6, 0, k)); gus.rotation.set(0, lerp(0.62, 0.42, clamp((t - T0(20)) / (timing.duration - T0(20)))) - 0.35 + Math.sin(t * 2.2) * 0.08 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98); }
    gus.visible = gusOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // A: hook — fast low chase beside the car on the valley road, trees and fence whipping past
  dir.follow(0, (t, u) => { const x = heroX(t); return { pos: [x - 7 + 9 * u, 1.35 + 0.5 * u, 2.9 - 0.4 * u], look: [x + 16, 1.4 + 1.5 * u, -2.5] }; });
  // B: the pass — follow the car up, then snow
  dir.follow(T0(1), (t, u) => {
    if (inS(t, 1)) { const x = passX(t), y = H(x, ZP + 1); return { pos: [x - 11, y + 4.5, ZP + 9], look: [x + 6, y + 1.5, ZP] }; }
    const k = sm((t - T0(2)) / D(2)), x = passX2(t), y = H(x, ZP + 1);
    return { pos: [x - 12 + 4 * k, y + 5 + 2 * k, ZP + 10 - 3 * k], look: [x + 4, y + 1, ZP - 1] };
  });
  // D: ferry and queue
  dir.add({ t0: T0(3), from: { pos: [238, 2.6, 22], look: [266, 1.2, 12] }, to: { pos: [254, 4.8, 27], look: [300, 1, 9] }, ease: ease.linear, push: 0, drift: 0 });
  // E: the twist + 24.5 km — drop down the face, follow the growth, then the car speeding through
  dir.follow(T0(4), (t, u) => {
    if (inS(t, 4)) { const k = ease.inOut(clamp((t - T0(4)) / 1.2)); if (t < T0(4) + 1.2) return { pos: [lerp(-60, -170, k), lerp(150, 14, k), lerp(260, 44, k)], look: [lerp(-60, -140, k), lerp(60, 3, k), 0] };
      const xg = digFront(t); return { pos: [xg - 30, 13 + 2 * Math.sin(t), 46], look: [xg + 12, 3, -1] }; }
    const cx = lerp(XA + 6, XB + 30, prog(t, T0(5), D(5) + 0.2, ease.linear)), e = sm((t - T0(5) - 0.6) / 2.2);
    const close = { pos: [cx - 5, FLOOR + 2.4, 6], look: [cx + 8, FLOOR + 0.8, LE] }, wide = { pos: [0, 26, 230], look: [0, 6, 0] };
    return { pos: close.pos.map((v, i) => lerp(v, wide.pos[i], e)), look: close.look.map((v, i) => lerp(v, wide.look[i], e)) };
  });
  // F: overburden
  dir.add({ t0: T0(6), from: { pos: [-85, 40, 135], look: [-5, 40, 0] }, to: { pos: [75, 48, 120], look: [15, 46, 0] }, ease: ease.linear, push: 0.08, drift: 0 });
  // G: CON drilling
  dir.add({ t0: T0(7), from: { pos: [-21, 4.4, CZ + 3.2], look: [-1, 2.4, CZ - 0.4] }, to: { pos: [-12, 4.0, CZ + 3.4], look: [0, 2.4, CZ - 1.0] }, ease: ease.linear, push: 0, drift: 0 });
  // H: blast by blast, trucks out to the spoil heap
  dir.follow(T0(8), (t, u) => ({ pos: [lerp(-110, -40, u), 9 - 2 * u, 30 - 6 * u], look: [lerp(-90, -25, u), 3.5, -2] }));
  // I: CON bursts, then bolts + shotcrete
  dir.follow(T0(9), (t, u) => {
    if (inS(t, 9)) { const k = (t - T0(9)) / D(9); return { pos: [-52 + 10 * k, 2.6, CZ + 2.2 - 0.4 * k], look: [-36 + 6 * k, 3.6, CZ - 1.5] }; }
    const k = (t - T0(10)) / D(10); return { pos: [-66 + 26 * k, 3.0 + 0.6 * k, CZ + 2.6], look: [-50 + 24 * k, 3.8, CZ - 1.2] };
  });
  // J: INT chase in the exhaust, then rise to the fans
  dir.follow(T0(11), (t, u) => {
    const c = intCars[0], cx = c.position.x;
    if (inS(t, 11)) return { pos: [cx - 9, 2.4, 1.5 + IZ], look: [cx + 14, 1.6, IZ + 0.6] };
    const k = sm((t - T0(12)) / (D(12) * 0.7)), fx = intFans.reduce((b, f) => (f.position.x > cx + 6 && (b === null || f.position.x < b) ? f.position.x : b), null) ?? cx + 30;
    return { pos: [cx - 9 - 2 * k, 2.4 + 1.0 * k, IZ + 1.5 - 0.6 * k], look: [lerp(cx + 14, fx, k), lerp(1.6, IAY + IR - 1.6, k), IZ + 0.4] };
  });
  // L: PLANT
  dir.add({ t0: T0(13), from: { pos: [-33, 6, PZ + 9], look: [0, 4, PZ - 2] }, to: { pos: [-17, 7, PZ + 10], look: [8, 4, PZ - 1] }, ease: ease.linear, push: 0, drift: 0 });
  // M: Gus vs the jet fans at the Aurland portal
  dir.follow(T0(14), (t, u) => { const g = gus.position; return { pos: [lerp(138, 152, u), 5 + 2 * u, 15 + 5 * u], look: [lerp(152, g.x, 0.85), lerp(3.2, g.y, 0.6), lerp(-1.5, g.z, 0.6)] }; });
  // N: INT monotone — follow a lone car, lights ticking by
  dir.follow(T0(15), (t, u) => { const c = intCars[0], cx = c.position.x; return { pos: [cx - 7, 2.0, IZ + 1.8 + 0.3 * Math.sin(t * 1.3)], look: [cx + 20, 1.7, IZ + 1.2] }; });
  // O: caves open along the channel, seen from outside
  dir.add({ t0: T0(16), from: { pos: [-105, 13, 62], look: [-62, 6, 0] }, to: { pos: [40, 17, 80], look: [40, 6, 0] }, ease: ease.linear, push: 0, drift: 0 });
  // P: drive into the blue cave, then orbit the parked cars
  dir.follow(T0(17), (t, u) => {
    if (inS(t, 17)) { const k = (t - T0(17)) / D(17), x = lerp(-60, -8, ease.out(k)); return { pos: [x, 2.3 + 1.5 * k, KZ + 1.8 + 2 * k], look: [x + 18, 2.2 + 1.5 * k, KZ + 1.5] }; }
    const k = (t - T0(18)) / D(18), a = lerp(-0.2, 0.9, k); return { pos: [Math.sin(a) * 15, 4.2, KZ + Math.cos(a) * 3 - 1], look: [0, 1.5, KZ + 7] };
  });
  // Q: golden reveal of the whole mountain
  dir.add({ t0: T0(19), from: { pos: [-130, 30, 140], look: [-55, 18, 0] }, to: { pos: [95, 30, 125], look: [40, 16, 0] }, ease: ease.linear, push: 0.04, drift: 0 });
  // R: Gus on the Aurland portal, camera moving in; Gus kept low in frame (64–80 % of height)
  dir.follow(T0(20), (t, u) => { const g = gusFinal(), d = lerp(24.5, 21, u), a = lerp(0.62, 0.42, u), lift = 0.205 * d;
    const pos = [g.x + Math.sin(a) * d, g.y + 2.2, g.z + Math.cos(a) * d]; return { pos, look: [g.x, g.y + 1.7 + lift, g.z] }; });

  // HUD labels: fixed in screen space (NDC y), outside the caption band
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const hud = (s, ndcY, dist = 10) => { const f = new THREE.Vector3(); camera.getWorldDirection(f); const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, ndcY * dist * tanH()); };
  const hudShow = (l, t, cond, t0, y) => { if (cond && t >= t0) { pop(l, t, t0); hud(l, y); } else l.visible = false; };
  dir.after(t => {
    hudShow(lbl1300, t, inS(t, 1), (t1300 ?? T0(1) + 2.5) - 0.2, 0.68);
    hudShow(lblClosed, t, inS(t, 2), T0(2) + 1.8, 0.68);
    hudShow(lblSlow, t, inS(t, 3), (tSlow ?? T0(3) + 1) - 0.1, 0.68);
    hudShow(lbl100, t, inS(t, 7), (t100 ?? T0(7) + 1) - 0.2, 0.68);
    hudShow(lbl25, t, inS(t, 8), (tMillion ?? T0(8) + 2.5) - 0.3, 0.68);
    hudShow(lblBurst, t, inS(t, 9), (tBurst ?? T0(9) + 2.5) - 0.3, 0.68);
    hudShow(lbl200k, t, inS(t, 10), (t200k ?? T0(10) + 0.8) - 0.1, 0.68);
    hudShow(lblFumes, t, inS(t, 11), (tExh ?? T0(11) + 2.6) - 0.2, -0.66);
    hudShow(lblFans, t, inS(t, 12), (tFans ?? T0(12) + 0.8) - 0.1, -0.66);
    hudShow(lblDust, t, inS(t, 13), (tDust ?? T0(13) + 0.8) - 0.1, 0.76);
    hudShow(lblNO2, t, inS(t, 13), (tNO2 ?? T0(13) + 1.5) - 0.1, 0.40);
    hudShow(lbl20, t, inS(t, 15), (t20 ?? T0(15) + 0.8) - 0.1, 0.68);
    hudShow(lblSun, t, inS(t, 17), (tSunrise ?? T0(17) + 3) - 0.4, 0.68);
    if (inS(t, 19) && t >= T0(19) + 0.4) { pop(title, t, T0(19) + 0.4); pop(sub, t, T0(19) + 0.9); hud(title, 0.74); hud(sub, 0.55); } else { title.visible = false; sub.visible = false; }
    if (inS(t, 14) && t >= tBlow + 0.6) { pop(gusBubble, t, tBlow + 0.6); gusBubble.position.copy(gus.position).add(new THREE.Vector3(0.6, 2.4, 0.4)); } else gusBubble.visible = false;
    if (inS(t, 20) && t >= T0(20) + 0.5) { pop(nextBubble, t, T0(20) + 0.5); const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); nextBubble.position.copy(gus.position).addScaledVector(r, 2.0).add(new THREE.Vector3(0, 0.9, 0)); } else nextBubble.visible = false;
    if (inS(t, 15) && t >= T0(15) + 2.6) { pop(yawn, t, T0(15) + 2.6); const c = intCars[0].position; yawn.position.set(c.x + 0.6, 2.4, c.z); } else yawn.visible = false;
  });
  dir.after(bandGuard(camera, allLabels.filter(l => !hudLabels.includes(l) && l !== nextBubble), 0.2));

  // ---------------- safety check: camera never inside rock ----------------
  function insideRock(p) {
    if (p.z > 3000) return false;
    if (p.z <= 0.3) return p.y < H(p.x, p.z) + 0.8 && !(p.x > XA && p.x < XB && p.z > -R && p.y > TBOT && p.y < TTOP);
    if (Math.abs(p.x) > 158.5 && p.x < 270 && p.z < 420) return p.y < 0.8;
    return false;
  }
  {
    const bad = [];
    for (let t = 0; t < timing.duration; t += 0.1) { updaters.forEach(f => f(t)); dir.apply(t); const p = camera.position; if (insideRock(p)) bad.push(t.toFixed(1)); }
    if (bad.length) console.error('laerdal: camera inside rock at t =', bad.join(','));
  }

  // punch-zooms on punchlines and numbers (none in the final shot)
  dir.punch([T0(2), T0(4), t1300, t245, tLongest, t1400, t100, tBlast, tMillion, tBurst, t200k, tFans, tBlow, t20, tCaves, tSunrise, T0(19) + 0.4]
    .filter(x => x != null && x < T0(20) - 0.9).map(t => ({ t, amount: 6 })));
  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t1300, T0(2) + 1.8, tSlow, t245, t1400, t100, tMillion, t200k, tExh, tFans, tDust, tNO2, t20, tCaves, tSunrise, T0(19) + 0.4, T0(20) + 0.5, tBlow + 0.6]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tBlast ?? T0(7) + 3, type: 'thud' }, { t: tBurst ?? T0(9) + 2, type: 'thud' }, { t: T0(4) + 0.3, type: 'ding' });
  [0, 1, 2, 3, 4, 5].forEach(k => sfx.push({ t: T0(8) + D(8) * k / 6, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

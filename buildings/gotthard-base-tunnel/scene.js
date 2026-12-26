// Gotthard Base Tunnel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sets:
//  1. ALPS diorama. x runs north (Erstfeld, -) to south (Bodio, +): base-tunnel portals at x = ±200 (≈ 7 units per km).
//     Vertical 1 unit ≈ 20 m. The mountain range is cut along the plane z = 0 (opaque rock face, camera always z > 0
//     or above the terrain). The base tunnel axis lies ON the cut plane, so its back half is an open channel in the face.
//     Undug parts of the channel / shaft / side tunnels are covered by "plugs" of the same rock face.
//     The old line runs in a pass valley behind the face (z = ZP), loops on a helix and climbs to a summit tunnel at y = 30.
//  2. INT: full-size tunnel interior (metres) far away at z = IZ (cooling, breakthrough).
//  3. TWIN: plan-view slice of the two tubes + cross-passages at z = TWZ (camera stays above the cut plane).
import { withFollow, bandGuard, colorMesh, vcMat, speckleTex, freightCar, tbm, coach, trackAlong } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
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
  scene.fog.near = 700; scene.fog.far = 2400;
  const _o = new THREE.Object3D(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1);

  // =====================================================================================
  // 1. ALPS
  // =====================================================================================
  const R = 3, TY = 2.1, FLOOR = TY - R * 0.6, LANE = -1.2, XN = -200, XS = 200, ZP = -60;
  const TTOP = TY + R, TBOT = TY - R;
  // cut-face skyline (z = 0): keypoints, smooth-stepped between
  const KP = [[-1600, 0], [-215, 0], [-201, 8.5], [-188, 16], [-178, 30], [-165, 24], [-150, 60], [-125, 100], [-100, 92], [-75, 104], [-55, 70], [-40, 47],
    [-25, 72], [0, 104], [22, 118], [45, 102], [70, 90], [95, 60], [110, 42], [125, 70], [145, 88], [165, 55], [185, 22], [201, 8.5], [215, 0], [1600, 0]];
  const prof = x => {
    if (x <= KP[0][0]) return 0;
    for (let i = 0; i < KP.length - 1; i++) if (x <= KP[i + 1][0]) { const [a, ya] = KP[i], [b, yb] = KP[i + 1]; return lerp(ya, yb, sm((x - a) / (b - a))); }
    return 0;
  };
  const XC = 240, RL = 10;                            // helix |x| and radius
  const ramp = ax => 6 + 24 * clamp((XC - ax) / (XC - 52));
  const passFloor = x => {
    const ax = Math.abs(x);
    if (ax <= 52) return 30 + 48 * sm((52 - ax) / 16);
    if (ax < 228) return ramp(ax);
    if (ax < 240) return lerp(ramp(228), 0, sm((ax - 228) / 12));
    return 0;
  };
  function H(x, z) {
    const p0 = prof(x);
    const w = sm(-z / 40);
    let m = p0;
    if (w > 0) {
      const pv = prof(x + 14 * Math.sin(z / 53)) * (0.82 + 0.18 * Math.sin(z / 31 + x / 47)) + 7 * Math.sin(x / 9.3 + z / 12.1) * Math.sin(z / 17 + x / 23) * clamp(p0 / 30);
      m = lerp(p0, pv, w);
    }
    const bgk = sm((-z - 180) / 220);
    if (bgk > 0) m = Math.max(m, 95 * bgk * (0.55 + 0.45 * Math.sin(x / 61 + z / 83) * Math.sin(x / 37 - z / 71)));
    // pass valley of the old line
    const vm = sm(1 - (Math.abs(z - ZP) - 8) / 22);
    if (vm > 0 && Math.abs(x) < 300) m = lerp(m, passFloor(x), vm);
    return Math.max(0, m);
  }
  // sample grids
  const xs = []; for (let x = -1500; x < -600; x += 20) xs.push(x); for (let x = -600; x < 600; x += 4) xs.push(x); for (let x = 600; x <= 1500; x += 20) xs.push(x);
  const zs = []; for (let z = 0; z > -300; z -= 6) zs.push(z); for (let z = -300; z >= -1300; z -= 20) zs.push(z);
  // terrain mesh (flat-shaded, vertex-coloured)
  {
    const pos = [], col = [], c = new THREE.Color();
    const hv = zs.map(z => xs.map(x => H(x, z)));
    const cGrass = new THREE.Color(0x8fc46e), cGrass2 = new THREE.Color(0x76ad5a), cRock = new THREE.Color(0x9a958c), cRock2 = new THREE.Color(0x837e76), cSnow = new THREE.Color(0xf6f8fb);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const A = [xs[i], hv[j][i], zs[j]], B = [xs[i + 1], hv[j][i + 1], zs[j]], C = [xs[i], hv[j + 1][i], zs[j + 1]], Dd = [xs[i + 1], hv[j + 1][i + 1], zs[j + 1]];
      for (const tri of [[A, B, C], [B, Dd, C]]) {
        const y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const ux = tri[1][0] - tri[0][0], uy = tri[1][1] - tri[0][1], uz = tri[1][2] - tri[0][2], vx = tri[2][0] - tri[0][0], vy = tri[2][1] - tri[0][1], vz = tri[2][2] - tri[0][2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, steep = 1 - Math.abs(ny) / Math.hypot(nx, ny, nz);
        const hsh = Math.sin(tri[0][0] * 1.7 + tri[0][2] * 2.3) * 0.5 + 0.5;
        if (y > 84 + 10 * hsh && steep < 0.75) c.copy(cSnow);
        else if (y > 26 || steep > 0.55) c.copy(hsh > 0.5 ? cRock : cRock2);
        else c.copy(hsh > 0.5 ? cGrass : cGrass2);
        for (const v of tri) { pos.push(...v); col.push(c.r, c.g, c.b); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }
  // rock textures for the cut face (world-UV: u = x, v = y)
  const texRock = speckleTex({ base: '#b9ab98', seed: 3, period: 34, bands: [{ color: '#a39480', n: 14, h: 14, alpha: 0.6 }, { color: '#cdc0ad', n: 10, h: 8, alpha: 0.6 }],
    specks: [{ color: '#7d7062', n: 320, r0: 2, r1: 7, flat: 0.5 }, { color: '#e2d8c8', n: 260, r0: 2, r1: 5 }, { color: '#5f554b', n: 90, r0: 4, r1: 10, flat: 0.4 }] });
  // big geology texture for the cut face: x in [-300, 300], y in [-200, 140]; steep bands of different rock (granite north,
  // dark squeezed zone near Sedrun, gneiss massifs further south), foliation stripes, fault lines and speckle
  const texGeo = (() => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 2048; const g = c.getContext('2d');
    const X0 = -300, X1 = 300, Y0 = -200, Y1 = 140, sx = c.width / (X1 - X0), sy = c.height / (Y1 - Y0);
    const px = x => (x - X0) * sx, py = y => (Y1 - y) * sy;
    let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const zones = [[-1000, '#cbb9a5'], [-150, '#b9ab98'], [-92, '#948a7e'], [-18, '#bdb4a6'], [60, '#cdbf9f'], [1000, null]];
    const tilt = 0.32;   // band boundaries lean: x_b + tilt * y
    for (let k = 0; k < zones.length - 1; k++) {
      const a = zones[k][0], b = zones[k + 1][0];
      g.fillStyle = zones[k][1]; g.beginPath(); g.moveTo(px(a + tilt * Y1), py(Y1)); g.lineTo(px(b + tilt * Y1), py(Y1)); g.lineTo(px(b + tilt * Y0), py(Y0)); g.lineTo(px(a + tilt * Y0), py(Y0)); g.fill();
    }
    // foliation stripes
    for (let k = 0; k < 520; k++) {
      const x = X0 - 80 + r() * (X1 - X0 + 160), w = 0.4 + r() * 3.2, dark = r() < 0.55;
      g.fillStyle = dark ? 'rgba(70,58,46,0.16)' : 'rgba(255,248,236,0.18)';
      g.beginPath(); g.moveTo(px(x + tilt * Y1), py(Y1)); g.lineTo(px(x + w + tilt * Y1), py(Y1)); g.lineTo(px(x + w + tilt * Y0), py(Y0)); g.lineTo(px(x + tilt * Y0), py(Y0)); g.fill();
    }
    // horizontal-ish lenses
    for (let k = 0; k < 260; k++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0); g.fillStyle = r() < 0.5 ? 'rgba(90,76,62,0.22)' : 'rgba(240,232,215,0.28)'; g.beginPath(); g.ellipse(px(x), py(y), (3 + r() * 9) * sx, (0.4 + r() * 1.2) * sy, -0.25 + r() * 0.2, 0, Math.PI * 2); g.fill(); }
    // speckle
    for (let k = 0; k < 26000; k++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0), rr = 0.12 + r() * 0.45; const q = r();
      g.fillStyle = q < 0.45 ? 'rgba(80,68,56,0.55)' : q < 0.8 ? 'rgba(245,238,226,0.6)' : 'rgba(120,98,80,0.5)'; g.beginPath(); g.ellipse(px(x), py(y), rr * sx, rr * sy * (0.5 + r() * 0.5), r(), 0, Math.PI * 2); g.fill(); }
    // fault lines
    g.strokeStyle = 'rgba(60,48,38,0.55)'; g.lineWidth = 5;
    for (const fx of [-170, -118, -66, -30, 30, 76, 132]) { g.beginPath(); let x = fx + tilt * Y1; g.moveTo(px(x), py(Y1)); for (let y = Y1; y > Y0; y -= 6) { x += tilt * -6 + (r() - 0.5) * 3; g.lineTo(px(x), py(y - 6)); } g.stroke(); }
    // darker with depth
    const gr = g.createLinearGradient(0, py(20), 0, py(Y0)); gr.addColorStop(0, 'rgba(40,30,22,0)'); gr.addColorStop(1, 'rgba(40,30,22,0.35)'); g.fillStyle = gr; g.fillRect(0, py(20), c.width, c.height - py(20));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1 / (X1 - X0), 1 / (Y1 - Y0)); t.offset.set(-X0 / (X1 - X0), -Y0 / (Y1 - Y0)); return t;
  })();
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texGeo, roughness: 0.92, emissive: 0xff5a1a, emissiveIntensity: 0 });
  // the cut face with one hole: main channel + side tunnels + shaft (union outline)
  const ADITS = [
    { name: 'amsteg', x0: -146, far: [-163, prof(-163) - 2.5], r: 1.2 },
    { name: 'sedrun', x0: -40, far: [-40, prof(-40) - 2.5], r: 1.4 },
    { name: 'faido', x0: 87, far: [108, prof(108) - 2.5], r: 1.2 },
  ].map(a => {
    const dx = a.far[0] - a.x0, dy = a.far[1] - TTOP, L = Math.hypot(dx, dy), d = new THREE.Vector2(dx / L, dy / L), h = a.r / Math.abs(d.y);
    return { ...a, L, d, h, Bl: new THREE.Vector2(a.x0 - h, TTOP), Br: new THREE.Vector2(a.x0 + h, TTOP) };
  });
  {
    const sh = new THREE.Shape();
    sh.moveTo(xs[0], -420); sh.lineTo(xs[xs.length - 1], -420);
    for (let i = xs.length - 1; i >= 0; i--) sh.lineTo(xs[i], H(xs[i], 0));
    const hole = new THREE.Path();
    hole.moveTo(XN, TBOT); hole.lineTo(XS, TBOT); hole.lineTo(XS, TTOP);
    for (const a of [...ADITS].sort((p, q) => q.x0 - p.x0)) {
      const Fr = a.Br.clone().addScaledVector(a.d, a.L), Fl = a.Bl.clone().addScaledVector(a.d, a.L);
      hole.lineTo(a.Br.x, a.Br.y); hole.lineTo(Fr.x, Fr.y); hole.lineTo(Fl.x, Fl.y); hole.lineTo(a.Bl.x, a.Bl.y);
    }
    hole.lineTo(XN, TTOP); hole.lineTo(XN, TBOT);
    sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh);
    const face = new THREE.Mesh(g, faceMat); face.receiveShadow = true; scene.add(face);
  }
  // front valley slabs (the ground in front of the cut outside the mountain)
  const texGrass = speckleTex({ base: '#9ccf7a', seed: 11, period: 18, specks: [{ color: '#7fb55e', n: 500, r0: 3, r1: 9 }, { color: '#b9e096', n: 300, r0: 2, r1: 6 }, { color: '#5f9a46', n: 120, r0: 2, r1: 5 }] });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texGrass, roughness: 0.95 });
  const worldUV = (m, axes) => { const g = m.geometry, pa = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal; m.updateMatrixWorld(); const v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); const nn = new THREE.Vector3().fromBufferAttribute(n, i);
      if (Math.abs(nn.y) > 0.5) uv.setXY(i, v.x, -v.z); else if (Math.abs(nn.x) > 0.5) uv.setXY(i, v.z, v.y); else uv.setXY(i, v.x, v.y); } uv.needsUpdate = true; };
  for (const sgn of [-1, 1]) {
    const x0 = 200, x1 = 1500, cx = sgn * (x0 + x1) / 2;
    const top = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.6, 420), grassMat); top.position.set(cx, -0.3, 210); top.receiveShadow = true; scene.add(top); worldUV(top);
    const body = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 419.4, 420), faceMat); body.position.set(cx, -0.6 - 209.7, 210); scene.add(body); worldUV(body);
  }
  // --- channel: lining (back half-cylinder), floor, ribs, lamps, track (full length, plugs hide undug parts) ---
  const liningMat = new THREE.MeshStandardMaterial({ color: 0xd9d4cb, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x3a352c, emissiveIntensity: 0.35 });
  const halfTubeX = (len, r) => { const g = new THREE.CylinderGeometry(r, r, len, 20, 1, true, Math.PI / 2, Math.PI); g.rotateZ(-Math.PI / 2); return g; };
  { const m = new THREE.Mesh(halfTubeX(XS - XN, R), liningMat); m.position.set(0, TY, 0); m.receiveShadow = true; scene.add(m); }
  kit.box(scene, [XS - XN, 0.3, R * 0.8], 0x7d776e, [0, FLOOR - 0.3, -R * 0.4]);
  const ribX = []; for (let x = XN + 1.5; x < XS; x += 3) ribX.push(x);
  { const rg = new THREE.TorusGeometry(R - 0.05, 0.1, 4, 16, Math.PI); rg.rotateY(Math.PI / 2); rg.rotateX(-Math.PI / 2);
    // torus arc in the yz plane, back half (z <= 0)
    const rib = new THREE.InstancedMesh(rg, kit.mat(0xa8a296), ribX.length);
    const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.18, 0.35), new THREE.MeshStandardMaterial({ color: 0xfff1b0, emissive: 0xffd36b, emissiveIntensity: 1.4 }), ribX.length);
    ribX.forEach((x, i) => { rib.setMatrixAt(i, _m4.compose(_p.set(x, TY, 0), _q.identity(), _s1)); lamp.setMatrixAt(i, _m4.compose(_p.set(x + 1.5, TY + R * 0.82, -R * 0.5), _q.identity(), _s1)); });
    scene.add(rib, lamp); }
  // base line track: valleys + tunnel, along z = LANE
  trackAlong(scene, new THREE.LineCurve3(new THREE.Vector3(-1500, FLOOR, LANE), new THREE.Vector3(1500, FLOOR, LANE)), { n: 8, scale: 0.6 });
  // portals of the base tunnel
  const portal = (x, dir) => { const g = new THREE.Group(); scene.add(g);
    colorMesh(g, [{ s: [1.4, 4.2, 9], p: [x, TTOP + 2.1, -3.5], c: 0xcfc9bd }, { s: [1.4, TTOP + 1, 2.2], p: [x, (TTOP - 1) / 2, -4.3], c: 0xcfc9bd },
      { s: [1.8, 0.6, 9.6], p: [x, TTOP + 4.4, -3.5], c: 0xb8b1a3 }, { s: [0.3, 1.1, 3.2], p: [x - dir * 0.8, TTOP + 2.5, -2.2], c: 0x2f5fa8 }]); return g; };
  portal(XN - 0.2, 1); portal(XS + 0.2, -1);
  // --- adit / shaft linings ---
  for (const a of ADITS) {
    const back = R * 0.9, len = a.L + back + 0.3;
    const g = new THREE.CylinderGeometry(a.r, a.r, len, 14, 1, true, Math.PI / 2, Math.PI);
    const m = new THREE.Mesh(g, liningMat); m.rotation.z = Math.atan2(-a.d.x, a.d.y);
    const mid = new THREE.Vector2(a.x0, TTOP).addScaledVector(a.d, (a.L + 0.3 - back) / 2);
    m.position.set(mid.x, mid.y, 0); scene.add(m);
  }
  // Sedrun shaft headframe + village huts on the surface, Amsteg/Faido portal huts
  { const sx = -40, gy = H(sx, -5);
    colorMesh(scene, [{ s: [1.2, 9, 1.2], p: [sx - 2, gy + 4.5, -5], c: 0xd84a3a }, { s: [1.2, 9, 1.2], p: [sx + 2, gy + 4.5, -5], c: 0xd84a3a }, { s: [6, 1.2, 1.6], p: [sx, gy + 9, -5], c: 0xd84a3a },
      { s: [8, 4, 6], p: [sx + 7, gy + 2, -9], c: 0xe8e4da }, { s: [8.4, 0.8, 6.4], p: [sx + 7, gy + 4.3, -9], c: 0x8a5a44 }]);
    for (const a of ADITS) if (a.name !== 'sedrun') { const fx = a.far[0], fy = H(fx, -4); colorMesh(scene, [{ s: [5, 3, 4], p: [fx, fy + 1.5, -5], c: 0xe8e4da }, { s: [5.4, 0.6, 4.4], p: [fx, fy + 3.2, -5], c: 0x8a5a44 }]); } }
  // --- plugs (rock face over undug parts) + excavation end caps ---
  const plugGeo = new THREE.BufferGeometry(); plugGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 6 * 24), 3)); plugGeo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(2 * 6 * 24), 2));
  plugGeo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(3 * 6 * 24).map((v, i) => (i % 3 === 2 ? 1 : 0)), 3));
  const plugs = new THREE.Mesh(plugGeo, faceMat); plugs.frustumCulled = false; plugs.receiveShadow = true; scene.add(plugs);
  function setPlugs(quads) {      // quads: [[x,y]*4] in order (bl, br, tr, tl)
    const P = plugGeo.attributes.position.array, U = plugGeo.attributes.uv.array; let n = 0;
    for (const q of quads.slice(0, 24)) for (const k of [0, 1, 2, 0, 2, 3]) { P[n * 3] = q[k][0]; P[n * 3 + 1] = q[k][1]; P[n * 3 + 2] = 0.002; U[n * 2] = q[k][0]; U[n * 2 + 1] = q[k][1]; n++; }
    plugGeo.setDrawRange(0, n); plugGeo.attributes.position.needsUpdate = true; plugGeo.attributes.uv.needsUpdate = true; plugGeo.computeBoundingSphere();
  }
  const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRock, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffb050, emissiveIntensity: 0 });
  const capGeo = new THREE.CircleGeometry(R, 18, -Math.PI / 2, Math.PI); capGeo.rotateY(Math.PI / 2);
  const caps = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(capGeo, capMat); m.visible = false; scene.add(m); caps.push(m); }
  // dig state
  const ACC = [{ x: -146, kind: 'tbm' }, { x: -40, kind: 'blast' }, { x: 87, kind: 'tbm' }];
  const merge = iv => { const a = iv.map(([p, q]) => [Math.max(XN, Math.min(p, q)), Math.min(XS, Math.max(p, q))]).filter(([p, q]) => q - p > 0.01).sort((p, q) => p[0] - q[0]); const out = [];
    for (const v of a) { if (out.length && v[0] <= out[out.length - 1][1] + 0.01) out[out.length - 1][1] = Math.max(out[out.length - 1][1], v[1]); else out.push([...v]); } return out; };
  const digPhase = t => {          // returns {iv: intervals, adit: 0..1, a, b}
    if (t < T0(5)) return { iv: [], adit: 0 };
    if (inS(t, 5)) return { iv: [[XN, lerp(XN, XS, prog(t, T0(5) + 0.15, D(5) * 0.85, ease.inOut))]], adit: 0, grow: true };
    if (t < T0(12)) return { iv: [[XN, XS]], adit: 0 };
    if (inS(t, 12)) { const a = lerp(4, 22, prog(t, T0(12), D(12) + 0.3, ease.linear)); return { iv: [[XN, XN + a], [XS - a, XS]], adit: 0, a, b: 0 }; }
    if (inS(t, 13)) { const a = lerp(22, 28, prog(t, T0(13), D(13), ease.linear)), b = lerp(0, 16, prog(t, T0(13) + D(13) * 0.4, D(13) * 0.6, ease.out)), ad = prog(t, T0(13) + 0.1, D(13) * 0.4, ease.inOut);
      return { iv: [[XN, XN + a], [XS - a, XS], ...(b > 0 ? ACC.map(c => [c.x - b, c.x + b]) : [])], adit: ad, a, b }; }
    if (inS(t, 14, 15)) { const k = prog(t, T0(14), T0(16) - T0(14), ease.linear), a = lerp(28, 46, k), b = lerp(16, 40, k);
      return { iv: [[XN, XN + a], [XS - a, XS], ...ACC.map(c => [c.x - b, c.x + b])], adit: 1, a, b }; }
    return { iv: [[XN, XS]], adit: 1 };
  };
  let curDig = null;
  function applyDig(t) {
    const ph = digPhase(t), iv = merge(ph.iv); curDig = { ...ph, iv };
    const quads = [];
    let x = XN; for (const [p, q] of iv) { if (p > x + 0.01) quads.push([[x, TBOT], [p, TBOT], [p, TTOP], [x, TTOP]]); x = Math.max(x, q); }
    if (x < XS - 0.01) quads.push([[x, TBOT], [XS, TBOT], [XS, TTOP], [x, TTOP]]);
    for (const a of ADITS) {
      const k = ph.adit, Bl = a.Bl, Br = a.Br, Tl = Bl.clone().addScaledVector(a.d, a.L * (1 - k)), Tr = Br.clone().addScaledVector(a.d, a.L * (1 - k));
      if (k < 0.999) quads.push([[Bl.x, Bl.y - 0.002], [Br.x, Br.y - 0.002], [Tr.x, Tr.y], [Tl.x, Tl.y]]);
    }
    setPlugs(quads);
    // end caps at interval ends inside (XN, XS)
    const ends = []; for (const [p, q] of iv) { if (p > XN + 0.01) ends.push({ x: p, dir: -1 }); if (q < XS - 0.01) ends.push({ x: q, dir: 1 }); }
    caps.forEach((c, k) => { const e = ends[k]; c.visible = !!e; if (e) c.position.set(e.x + e.dir * 0.02, TY, 0); });
    curDig.ends = ends;
  }
  // --- old line (pass valley): track path with a helix at each end ---
  const oldPts = [];
  for (let x = -1500; x < -XC; x += 30) oldPts.push(new THREE.Vector3(x, 0.3, ZP));
  for (let k = 0; k <= 40; k++) { const th = k / 40 * Math.PI * 2; oldPts.push(new THREE.Vector3(-XC + RL * Math.sin(th), 0.3 + 6 * k / 40, ZP - RL + RL * Math.cos(th))); }
  for (let x = -XC + 8; x < -52; x += 8) oldPts.push(new THREE.Vector3(x, ramp(-x) + 0.3, ZP));
  for (let x = -52; x <= 52; x += 13) oldPts.push(new THREE.Vector3(x, 30.3, ZP));
  for (let x = 60; x < XC; x += 8) oldPts.push(new THREE.Vector3(x, ramp(x) + 0.3, ZP));
  for (let k = 0; k <= 40; k++) { const th = k / 40 * Math.PI * 2; oldPts.push(new THREE.Vector3(XC + RL * Math.sin(th), 6.3 - 6 * k / 40, ZP - RL + RL * Math.cos(th))); }
  for (let x = XC + 30; x <= 1500; x += 30) oldPts.push(new THREE.Vector3(x, 0.3, ZP));
  const oldCurve = new THREE.CatmullRomCurve3(oldPts, false, 'centripetal');
  const OLDL = oldCurve.getLength();
  trackAlong(scene, oldCurve, { n: 1400, scale: 0.6 });
  const sOfX = x => { // arc length where the curve first reaches x (approx, monotone parts)
    let best = 0; for (let k = 0; k <= 3000; k++) { const p = oldCurve.getPointAt(k / 3000); if (p.x >= x) { best = k / 3000 * OLDL; break; } } return best; };
  const sLoop0 = sOfX(-XC - 0.5);       // start of the north helix
  // helix pillars
  { const list = []; for (let k = 0; k < 18; k++) { const u = (sLoop0 + k / 18 * (2 * Math.PI * RL + 12)) / OLDL, p = oldCurve.getPointAt(u); if (p.y > 1.2) list.push({ s: [0.5, p.y, 0.5], p: [p.x, p.y / 2, p.z], c: 0xcfc9bd }); }
    for (let x = -XC + 4; x < -200; x += 6) { const y = ramp(-x) + 0.3, g = H(x, ZP); if (y - g > 1) list.push({ s: [0.8, y - g, 0.8], p: [x, (y + g) / 2, ZP], c: 0xcfc9bd }); }
    colorMesh(scene, list); }
  // summit tunnel portals
  for (const sg of [-1, 1]) colorMesh(scene, [{ s: [1.4, 6, 8], p: [sg * 52.5, 33, ZP], c: 0xcfc9bd }, { s: [1.6, 3.4, 3.2], p: [sg * 51.8, 31.7, ZP], c: 0x1d2227 }, { s: [1.8, 0.6, 8.6], p: [sg * 52.5, 36.2, ZP], c: 0xb8b1a3 }]);
  // catenary poles along old line approach and base line valleys
  { const pl = []; for (let x = -1500; x < -XC - 12; x += 8) pl.push([x, ZP + 2.2]); for (let x = -1500; x < XN - 4; x += 9) pl.push([x, LANE - 2.4]); for (let x = XS + 4; x < 1500; x += 9) pl.push([x, LANE - 2.4]);
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 4.2, 0.22), kit.mat(0x8e959c), pl.length), am = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 1.8), kit.mat(0x8e959c), pl.length);
    pl.forEach(([x, z], i) => { const y = Math.abs(z - ZP) < 4 ? 0.3 : FLOOR; pm.setMatrixAt(i, _m4.compose(_p.set(x, y + 2.1, z), _q.identity(), _s1)); am.setMatrixAt(i, _m4.compose(_p.set(x, y + 3.9, z + (z > ZP + 1 && Math.abs(z - ZP) < 4 ? -0.9 : 0.9)), _q.identity(), _s1)); });
    pm.castShadow = true; scene.add(pm, am); }
  // towns, roads, cars, trees, people
  { const g = kit.city(scene, [-600, 24, -300, 170], { seed: 21, minH: 3, maxH: 14, cell: 14, fill: 0.55 }); }
  { const g = kit.city(scene, [300, 24, 600, 170], { seed: 23, minH: 3, maxH: 14, cell: 14, fill: 0.55 }); }
  { const g = kit.city(scene, [-760, -150, -420, -95], { seed: 25, minH: 3, maxH: 12, cell: 14, fill: 0.5 }); }
  for (const sg of [-1, 1]) kit.box(scene, [1300, 0.12, 5], 0x5f6368, [sg * 850, 0.06, 14]);
  const cars = []; { const rc = rng(5); for (let k = 0; k < 24; k++) { const sg = k < 12 ? -1 : 1, dir = k % 2 ? 1 : -1; const c = kit.car(scene, [0, 0.1, 14 + dir * 1.2], kit.mat ? undefined : undefined, dir > 0 ? 0 : Math.PI); c.userData = { sg, dir, x0: rc() * 1300, v: 14 + rc() * 10 }; cars.push(c); } }
  { const rt = rng(9);
    for (let k = 0; k < 230; k++) {
      const sg = rt() < 0.5 ? -1 : 1, x = sg * (215 + rt() * 600), z = -150 + rt() * 300;
      if (Math.abs(z - ZP) < 8 || Math.abs(z - LANE) < 6 || Math.abs(z - 14) < 5 || Math.abs(z - (ZP - RL)) < RL + 3 && Math.abs(Math.abs(x) - XC) < RL + 3) continue;
      if (z > 20 && z < 175 && Math.abs(x) > 295 && Math.abs(x) < 605) continue;
      if (z < -90 && z > -155 && x < -415 && x > -765) continue;
      kit.tree(scene, [x, z < 0 ? H(x, z) : 0, z], 1.6 + rt() * 1.4);
    }
    // hook trees right beside the old line approach
    for (let x = -1100; x < -260; x += 7 + rt() * 8) { for (const dz of [-7 - rt() * 9, 9 + rt() * 10]) kit.tree(scene, [x + rt() * 3, 0, ZP + dz], 1.5 + rt() * 1.3); }
    // trees on the lower mountain flanks behind the face
    for (let k = 0; k < 160; k++) { const x = -200 + rt() * 400, z = -8 - rt() * 140, y = H(x, z); if (y < 28 && y > 0.5 && Math.abs(z - ZP) > 9) kit.tree(scene, [x, y, z], 1.4 + rt()); }
  }
  const crowdN = kit.crowd(scene, 26, [-275, 40, -225, 58], 0, 3), crowdS = kit.crowd(scene, 26, [225, 40, 275, 58], 0, 4);

  // --- diorama trains ---
  const TSC = 0.45, CAR = 20.4 * TSC;
  const mkFreight = (n, seed) => { const cs = [freightCar(scene, { loco: true })]; for (let k = 1; k < n; k++) cs.push(freightCar(scene, { seed: seed + k * 7 })); cs.forEach(c => c.scale.setScalar(TSC)); return cs; };
  const oldTrain = mkFreight(8, 3), baseTrain = mkFreight(9, 11);
  const fwd = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), up2 = new THREE.Vector3();
  function poseOnCurve(cars, sHead) {
    cars.forEach((c, i) => { const s = sHead - (i + 0.5) * CAR; if (s < 0 || s > OLDL) { c.visible = false; return; }
      const u = s / OLDL, p = oldCurve.getPointAt(u); fwd.copy(oldCurve.getTangentAt(u)); side.crossVectors(fwd, upv).normalize(); up2.crossVectors(side, fwd);
      _m4.makeBasis(fwd, up2, side); c.quaternion.setFromRotationMatrix(_m4); c.position.copy(p).add(new THREE.Vector3(0, 0.2, 0)); c.visible = true; });
  }
  function poseBase(cars, xHead, dir = 1) { cars.forEach((c, i) => { const x = xHead - dir * (i + 0.5) * CAR; c.visible = true; c.position.set(x, FLOOR + 0.25, LANE); c.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); }); }
  const hide = cars => cars.forEach(c => (c.visible = false));
  // sparks at the old-line loco wheels
  const sparkM = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  const sparks = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), sparkM); m.visible = false; scene.add(m); sparks.push(m); }
  // growth head glow (S5) + face glows/flashes (S12-S15)
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.7, depthWrite: false });
  const headGlow = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), glowM); headGlow.visible = false; scene.add(headGlow);
  const faceGlows = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), glowM); m.visible = false; scene.add(m); faceGlows.push(m); }
  const flashM = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.9, depthWrite: false });
  const flashes = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(2.5, 12, 10), flashM); m.visible = false; scene.add(m); return m; });
  const dust = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.35, 0), kit.mat(0x9a8f80), 120); dust.frustumCulled = false; scene.add(dust);
  // TBMs at the faces
  const tbms = []; for (let k = 0; k < 8; k++) { const m = tbm(scene, R * 0.78, 13); m.visible = false; tbms.push(m); }
  // --- infographics ---
  const dimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dimV = (x, y0, y1, z, w = 2.5, r = 0.5) => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [x, y0, z], [x, y1, z], r, 0, { material: dimMat }); kit.rod(g, [x - w, y0, z], [x + w, y0, z], r, 0, { material: dimMat }); kit.rod(g, [x - w, y1, z], [x + w, y1, z], r, 0, { material: dimMat }); g.visible = false; return g; };
  const dimH = (x1, x2, y, z, h = 5, r = 0.9) => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [x1, y, z], [x2, y, z], r, 0, { material: dimMat }); kit.rod(g, [x1, y - h, z], [x1, y + h, z], r, 0, { material: dimMat }); kit.rod(g, [x2, y - h, z], [x2, y + h, z], r, 0, { material: dimMat }); g.visible = false; return g; };
  const oldLvl = new THREE.Group(); scene.add(oldLvl); oldLvl.visible = false;
  { const m = new THREE.MeshBasicMaterial({ color: 0xffe14a }); for (let x = -52; x < 52; x += 6) kit.rod(oldLvl, [x, 30, 0.8], [x + 3.6, 30, 0.8], 0.7, 0, { material: m }); }
  const dim600 = dimV(-60, TTOP, 30, 1.0, 2.5, 0.45);
  const baseHi = new THREE.Mesh(new THREE.BoxGeometry(XS - XN, 0.6, 0.4), new THREE.MeshBasicMaterial({ color: 0x7ee0ff, transparent: true, opacity: 0.9 })); baseHi.position.set(0, TBOT - 0.6, 0.6); baseHi.visible = false; scene.add(baseHi);
  const br57 = dimH(XN, XS, -16, 1.2, 6, 1.1);
  const dim23 = dimV(22, TTOP + 0.5, 118, 1.2, 6, 1.3);
  const arrows = []; { const am = new THREE.MeshBasicMaterial({ color: 0xffe14a }); for (let k = 0; k < 6; k++) { const a = new THREE.Mesh(new THREE.ConeGeometry(4.2, 9, 10), am); a.rotation.x = Math.PI; a.visible = false; scene.add(a); arrows.push(a); } }
  // heat halo on the face (glow overlay, rock stays opaque)
  const heatTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,120,30,0.95)'); gr.addColorStop(0.45, 'rgba(255,80,20,0.55)'); gr.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(150, 70), new THREE.MeshBasicMaterial({ map: heatTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); heat.position.set(22, 8, 0.15); scene.add(heat);
  const shimmer = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 2.2), new THREE.MeshBasicMaterial({ color: 0xffa04a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), 90); shimmer.frustumCulled = false; scene.add(shimmer);
  const rS = rng(41); const shimD = []; for (let n = 0; n < 90; n++) shimD.push([rS() * 90 - 45, rS(), rS() * 4 + 0.8, rS() * 6]);

  // =====================================================================================
  // 2. INT: full-size tunnel interior at z = IZ (tube along x, floor y = 0)
  // =====================================================================================
  const IZ = 6000, IR = 4.6, IAY = 2.4, IXA = -120, IXB = 70, FACE = 42;
  const int = new THREE.Group(); int.position.set(0, 0, IZ); scene.add(int);
  const texLin = speckleTex({ base: '#dcd6ca', seed: 17, period: 6, bands: [{ color: '#c9c2b4', n: 8, h: 14, alpha: 0.6 }], specks: [{ color: '#b3ab9c', n: 220, r0: 2, r1: 6 }, { color: '#efe9dd', n: 160, r0: 2, r1: 5 }] });
  texLin.repeat.set(30, 3);
  const linM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texLin, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x2a2620, emissiveIntensity: 0.5 });
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(IR, IR, IXB - IXA, 28, 1, true), linM); c.rotation.z = Math.PI / 2; c.position.set((IXA + IXB) / 2, IAY, 0); c.receiveShadow = true; int.add(c);
    const d = new THREE.Mesh(new THREE.CircleGeometry(IR, 28), kit.mat(0x6b6258)); d.rotation.y = Math.PI / 2; d.position.set(IXA, IAY, 0); int.add(d); }
  const IW = 2 * Math.sqrt(IR * IR - IAY * IAY);
  kit.box(int, [IXB - IXA, 0.4, IW], 0x9a9488, [(IXA + IXB) / 2, -0.4, 0]);
  { const xr = []; for (let x = IXA + 1; x < IXB; x += 2.5) xr.push(x);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(IR - 0.05, 0.12, 4, 28), kit.mat(0xb8b1a3), xr.length);
    xr.forEach((x, i) => ring.setMatrixAt(i, _m4.compose(_p.set(x, IAY, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), _s1))); int.add(ring);
    const xl = []; for (let x = IXA + 3; x < IXB; x += 6) xl.push(x);
    const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.18, 0.5), new THREE.MeshStandardMaterial({ color: 0xfff1b0, emissive: 0xffd36b, emissiveIntensity: 1.5 }), xl.length * 2);
    xl.forEach((x, i) => { lm.setMatrixAt(2 * i, _m4.compose(_p.set(x, IAY + 4.0, 2.0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.45), _s1)); lm.setMatrixAt(2 * i + 1, _m4.compose(_p.set(x, IAY + 4.0, -2.0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.45), _s1)); });
    int.add(lm); }
  const intLights = [[-20, 5.2, 0], [10, 5.2, 0], [34, 5.2, 0]].map(([x, y, z]) => { const l = new THREE.PointLight(0xfff0d8, 0, 40, 1.4); l.position.set(x, y, z); int.add(l); return l; });
  // rails + sleepers
  { kit.box(int, [IXB - IXA, 0.15, 0.1], 0x8e959c, [(IXA + IXB) / 2, 0.28, -0.72]); kit.box(int, [IXB - IXA, 0.15, 0.1], 0x8e959c, [(IXA + IXB) / 2, 0.28, 0.72]);
    const xq = []; for (let x = IXA + 0.5; x < IXB; x += 0.7) xq.push(x);
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.16, 2.4), kit.mat(0x7a6a58), xq.length); xq.forEach((x, i) => sl.setMatrixAt(i, _m4.compose(_p.set(x, 0.12, 0), _q.identity(), _s1))); int.add(sl); }
  // rock face disk at FACE + cracks
  const texFace = speckleTex({ base: '#a99d8c', seed: 19, period: 4, bands: [{ color: '#938676', n: 10, h: 18, alpha: 0.6 }], specks: [{ color: '#6d6152', n: 300, r0: 3, r1: 9 }, { color: '#d8cfc0', n: 200, r0: 2, r1: 6 }] });
  texFace.repeat.set(0.25, 0.25);
  const faceDisk = new THREE.Mesh(new THREE.CircleGeometry(IR + 0.05, 28), new THREE.MeshStandardMaterial({ map: texFace, roughness: 0.95 }));
  faceDisk.rotation.y = -Math.PI / 2; faceDisk.position.set(FACE, IAY, 0); int.add(faceDisk);
  const crM = new THREE.MeshStandardMaterial({ color: 0x40362c, emissive: 0xffd080, emissiveIntensity: 0 });
  const iCracks = []; { const rc = rng(12); for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2 + rc() * 2.6, 0.14), crM); const a = n / 12 * Math.PI * 2, rr = 0.6 + rc() * 2.6; m.position.set(FACE - 0.06, IAY + Math.sin(a) * rr, Math.cos(a) * rr); m.rotation.x = a + (rc() - 0.5); int.add(m); iCracks.push(m); } }
  // beyond the face: bright opening + the other TBM coming through
  const beyond = new THREE.Group(); int.add(beyond);
  { const l = new THREE.Mesh(new THREE.CircleGeometry(IR, 28), new THREE.MeshBasicMaterial({ color: 0xfff4d6 })); l.rotation.y = -Math.PI / 2; l.position.set(IXB - 0.5, IAY, 0); beyond.add(l); }
  const tbmI = tbm(beyond, IR * 0.92, 20); tbmI.rotation.y = Math.PI; tbmI.position.set(FACE + 3, IAY, 0);
  const chunks = []; { const rc = rng(21); for (let n = 0; n < 46; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + rc() * 0.45, 0), new THREE.MeshStandardMaterial({ map: texFace, roughness: 0.95 })); const a = rc() * Math.PI * 2, rr = Math.sqrt(rc()) * IR * 0.9; m.userData = { y: IAY + Math.sin(a) * rr, z: Math.cos(a) * rr, v: 3 + rc() * 7, vy: rc() * 3, vz: (rc() - 0.5) * 3, s: rc() }; int.add(m); chunks.push(m); } }
  const lightBurst = new THREE.Mesh(new THREE.CircleGeometry(IR * 0.9, 28), new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0, depthWrite: false })); lightBurst.rotation.y = -Math.PI / 2; lightBurst.position.set(FACE + 0.3, IAY, 0); int.add(lightBurst);
  // cooling kit: duct with flowing rings, coolers with fans, chilled water pipes, cold puffs, workers
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, FACE - 4 - IXA, 16), kit.mat(0xf2c14e)); duct.rotation.z = Math.PI / 2; duct.position.set((IXA + FACE - 4) / 2, 5.4, -2.2); int.add(duct);
  const ductRingN = 40, ductRings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.92, 0.09, 4, 16), new THREE.MeshStandardMaterial({ color: 0x7ee0ff, emissive: 0x3fb8ff, emissiveIntensity: 0.9 }), ductRingN); int.add(ductRings);
  const coolers = [], fans = [];
  for (const [x, z] of [[6, -2.9], [18, -2.9]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); int.add(g); coolers.push(g);
    colorMesh(g, [{ s: [5, 2.4, 1.6], p: [0, 1.2, 0], c: 0x4f8fd6 }, { s: [5.2, 0.2, 1.7], p: [0, 2.5, 0], c: 0x2a2d31 }, { s: [4.6, 1.6, 0.06], p: [0, 1.3, 0.82], c: 0x9fd8ff }]);
    for (const fx of [-1.2, 1.2]) { const f = new THREE.Group(); f.position.set(fx, 1.35, 0.9); g.add(f);
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 0.05), kit.mat(0x2a2d31)); b.rotation.z = k * Math.PI / 4; f.add(b); } fans.push(f); }
  }
  const texPipe = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d'); g.fillStyle = '#2f7fd0'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, 14, 8); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 40); return t; })();
  for (const [y, z] of [[1.0, 3.3], [1.6, 3.15]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, IXB - IXA, 10), new THREE.MeshStandardMaterial({ map: texPipe, emissive: 0x1d5fb0, emissiveIntensity: 0.4 })); p.rotation.z = Math.PI / 2; p.position.set((IXA + IXB) / 2, y, z); int.add(p); }
  const puffN = 140, puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdff6ff, emissive: 0x9fdcff, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, depthWrite: false }), puffN); puffs.frustumCulled = false; int.add(puffs);
  const rP = rng(61); const puffD = []; for (let n = 0; n < puffN; n++) puffD.push([rP(), rP(), rP(), rP()]);
  const workers = []; for (let k = 0; k < 7; k++) { const p = kit.person(int, [0, 0, 0], 1); kit.box(p, [0.5, 0.28, 0.5], 0xff8a2b, [0, 1.66, 0]); kit.box(p, [0.5, 0.25, 0.46], 0xf2c14e, [0, 0.95, 0]); workers.push(p); }
  const coolSet = [duct, ductRings, puffs, ...coolers];

  // =====================================================================================
  // 3. TWIN: plan-view slice of the two tubes and cross-passages (cut plane y = 0)
  // =====================================================================================
  const TWZ = 9000, TR = 3, TZA = 8, XP0 = -60, XPS = 30;
  const tw = new THREE.Group(); tw.position.set(0, 0, TWZ); scene.add(tw);
  const twRock = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRock, roughness: 0.92 });
  const twBox = (s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), twRock); m.position.set(...p); tw.add(m); m.receiveShadow = true; m.updateMatrixWorld(); worldUV(m); return m; };
  twBox([300, 10, 100], [0, -9, 0]);
  twBox([300, 14, 39], [0, -7, 30.5]); twBox([300, 14, 39], [0, -7, -30.5]);
  const passX = []; for (let k = -3; k <= 4; k++) passX.push(XP0 + k * XPS);
  { let x = -150; for (const px of passX) { twBox([px - 1.6 - x, 14, 10], [(x + px - 1.6) / 2, -7, 0]); x = px + 1.6; } twBox([150 - x, 14, 10], [(x + 150) / 2, -7, 0]); }
  const lowerHalf = (len, r) => { const g = new THREE.CylinderGeometry(r, r, len, 20, 1, true, 0, Math.PI); g.rotateZ(-Math.PI / 2); return g; };
  for (const zc of [TZA, -TZA]) { const m = new THREE.Mesh(lowerHalf(300, TR), linM.clone()); m.material.map = null; m.material.color.set(0xe4dfd5); m.position.set(0, 0, zc); tw.add(m);
    colorMesh(tw, [{ s: [300, 0.3, 4.4], p: [0, -1.95, zc], c: 0x8b8378 }, { s: [300, 0.1, 0.12], p: [0, -1.72, zc - 0.7], c: 0x5b5f63 }, { s: [300, 0.1, 0.12], p: [0, -1.72, zc + 0.7], c: 0x5b5f63 },
      { s: [300, 0.5, 0.9], p: [0, -1.55, zc + (zc > 0 ? -2.0 : 2.0)], c: 0xd9d4cb }]); }
  const passGeo = new THREE.CylinderGeometry(1.45, 1.45, 10.2, 12, 1, true, 0, Math.PI); passGeo.rotateX(Math.PI / 2); passGeo.rotateZ(-Math.PI / 2);
  for (const px of passX) { const m = new THREE.Mesh(passGeo, kit.mat(0xece8de, { unique: true })); m.material.side = THREE.DoubleSide; m.position.set(px, 0, 0); tw.add(m); kit.box(tw, [2.2, 0.2, 10.2], 0xbdb7ab, [px, -1.05, 0]); }
  const exitLights = passX.flatMap(px => [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 0.2), new THREE.MeshStandardMaterial({ color: 0x1fd16b, emissive: 0x1fd16b, emissiveIntensity: 1 })); m.position.set(px + 2.0, -0.6, s * 5.2); tw.add(m); return m; }));
  const twLamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.16, 0.3), new THREE.MeshStandardMaterial({ color: 0xfff1b0, emissive: 0xffd36b, emissiveIntensity: 1.2 }), 100);
  for (let k = 0; k < 50; k++) for (const [j, zc] of [[0, TZA], [1, -TZA]]) twLamps.setMatrixAt(2 * k + j, _m4.compose(_p.set(-147 + k * 6, -0.25, zc + (zc > 0 ? 2.75 : -2.75)), _q.identity(), _s1));
  tw.add(twLamps);
  const twTrainA = [0, 1, 2].map(k => { const c = coach(tw, { front: k === 0 }); c.scale.setScalar(0.5); c.position.set(XP0 + 14 - k * 10.3, -1.8, TZA); return c; });
  const twTrainB = [0, 1].map(k => { const c = coach(tw, { front: k === 0 }); c.scale.setScalar(0.5); return c; });
  const hazard = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); hazard.position.set(XP0 + 19.4, 0.4, TZA); tw.add(hazard);
  const evac = []; for (let k = 0; k < 10; k++) evac.push(kit.person(tw, [0, 0, 0], 0.62));
  const br325 = new THREE.Group(); tw.add(br325);
  { kit.rod(br325, [XP0, 1.2, -13], [XP0 + XPS, 1.2, -13], 0.35, 0, { material: dimMat }); kit.rod(br325, [XP0, 1.2, -15], [XP0, 1.2, -11], 0.35, 0, { material: dimMat }); kit.rod(br325, [XP0 + XPS, 1.2, -15], [XP0 + XPS, 1.2, -11], 0.35, 0, { material: dimMat }); }

  // =====================================================================================
  // Gus + labels
  // =====================================================================================
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const lblSlow = kit.label(scene, 'STEEP + SLOW', [0, 0, 0], 1, { color: '#ffe14a' });
  const lblOld = kit.label(scene, 'OLD TUNNEL · 600 m higher', [0, 40, 1.5], 7.5, { color: '#ffe14a' });
  const lbl550 = kit.label(scene, 'HIGHEST POINT 550 m', [0, -13, 1.5], 7.5, { color: '#bff0ff' });
  const lbl57 = kit.label(scene, '57 km · longest on Earth', [0, -32, 1.5], 18);
  const lbl23 = kit.label(scene, '2.3 km of rock', [56, 100, 1.5], 9);
  const lbl45 = kit.label(scene, '45 °C', [50, -16, 1.5], 10, { color: '#ffb35a' });
  const lblWater = kit.label(int, 'CHILLED WATER', [0, 0, 0], 0.55, { color: '#bfe6ff' });
  const lblAir = kit.label(int, 'FRESH AIR', [0, 0, 0], 0.55, { color: '#ffffff' });
  const lbl2f = kit.label(scene, 'ONLY 2 FACES', [0, 0, 0], 1, { color: '#ffe14a' });
  const lbl800 = kit.label(scene, '800 m shaft', [-40, 66, 1.5], 8);
  const lbl5 = kit.label(scene, '5 SECTIONS', [0, 0, 0], 1);
  const lbl80 = kit.label(scene, '80% by machine', [0, 0, 0], 1);
  const lbl8 = kit.label(scene, 'only 8 cm off', [0, 0, 0], 1, { color: '#ffe14a' });
  const lbl325 = kit.label(tw, 'every 325 m', [XP0 + XPS / 2, 2, -19], 3.4);
  const lblEsc = kit.label(tw, 'ESCAPE ROUTE', [XP0, 2, 15], 3.0, { color: '#7dffb0' });
  const lbl2016 = kit.label(scene, 'OPEN 2016', [0, 0, 0], 1);
  const title = kit.label(scene, 'GOTTHARD BASE TUNNEL', [0, 0, 0], 0.85);
  const sub = kit.label(scene, 'Erstfeld – Bodio · Switzerland', [0, 0, 0], 0.48);
  const gusBubble = kit.bubble(scene, 'Show-off!', [0, 0, 0], 3.6);
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6);
  const allLabels = [lblSlow, lblOld, lbl550, lbl57, lbl23, lbl45, lblWater, lblAir, lbl2f, lbl800, lbl5, lbl80, lbl8, lbl325, lblEsc, lbl2016, title, sub, gusBubble, nextBubble];
  allLabels.forEach(l => (l.visible = false));
  const hudLabels = [lblSlow, lbl2f, lbl5, lbl80, lbl8, lbl2016, title, sub];

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); };
  const intShot = t => inS(t, 10, 11) || inS(t, 16);
  const twinShot = t => inS(t, 18);

  // timing anchors
  const t550 = at(/^550/, T0(6), T0(6) + 1.6), t600 = at(/^600/, T0(6), T0(6) + 3.4);
  const t57 = at(/^57/, T0(7), T0(7) + 1.0), tLong = at(/^longest/i, T0(7), T0(7) + 2.6);
  const t23 = at(/^2/, T0(8) + 1.0, T0(8) + 1.6), t45 = at(/^45/, T0(9), T0(9) + 2.2);
  const tWater = at(/^chilled/i, T0(11), T0(11) + 0.6), tAir = at(/^air/i, T0(11), T0(11) + 2.2);
  const tTwoEnds = at(/^two$/i, T0(12), T0(12) + 1.4);
  const tFive = at(/^five$/i, T0(13), T0(13) + 1.4), t800 = at(/^800/, T0(13), T0(13) + 3.2);
  const t80 = at(/^80/, T0(15), T0(15) + 2.0), tBlast = at(/^blast/i, T0(15), T0(15) + 3.4);
  const t2010 = at(/^2010/, T0(16), T0(16) + 0.4), tBreak = at(/^breaks/i, T0(16), T0(16) + 1.6), t8 = at(/^8$/, T0(16), T0(16) + 2.6);
  const tLoses = at(/^loses/i, T0(17), T0(17) + 2.8);
  const t325 = at(/^325/, T0(18), T0(18) + 3.4), tEsc = at(/^escape/i, T0(18), T0(18) + 5.2);
  const t2016 = at(/^2016/, T0(19), T0(19) + 0.6);
  // train schedules
  const oldS = t => {
    if (inS(t, 0)) return sLoop0 - 330 + 92 * t;            // racing along the approach
    if (inS(t, 1)) return sLoop0 - 10 + 19 * (t - T0(1));     // through the helix
    if (inS(t, 2, 3)) return sOfXr(-185) + 3.2 * (t - T0(2));  // crawling up the ramp
    return null;
  };
  let _sr = null; function sOfXr(x) { if (_sr === null) { _sr = sLoop0 + 2 * Math.PI * RL + 5; for (let k = 0; k < 2000; k++) { const s = sLoop0 + 2 * Math.PI * RL + k * 0.25, p = oldCurve.getPointAt(Math.min(1, s / OLDL)); if (p.x >= x) { _sr = s; break; } } } return _sr; }
  const baseX7 = t => lerp(XN - 40, XS + 90, prog(t, T0(7) + 0.1, D(7) + 0.2, ease.linear));
  const gusRace = t => { const u = clamp((t - T0(17)) / 3.5); const x = lerp(-215, 238, ease.inOut(u)); const top = Math.max(H(x, -10), H(x + 6, -10), H(x - 6, -10));
    const land = sm((u - 0.82) / 0.18), y = lerp(top + 13 + Math.sin(t * 9) * 1.2, FLOOR + 0.25 + 4.0 * TSC * 1.0 + 0.1, land); return { x, y: Math.max(y, FLOOR + 2.1), z: lerp(-10, LANE, land), u, land }; };
  const baseX17 = t => Math.min(XS + 85, lerp(XN - 20, XS + 85, prog(t, T0(17), 2.2, ease.linear)));

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    // set visibility
    int.visible = intShot(t); tw.visible = twinShot(t);
    intLights.forEach(l => (l.intensity = intShot(t) ? 18 : 0));
    focusSun(intShot(t) ? 0 : twinShot(t) ? 0 : inS(t, 0) ? -500 : inS(t, 1, 3) ? -180 : 0, 0, intShot(t) ? IZ : twinShot(t) ? TWZ : inS(t, 0, 3) ? ZP : -20);

    applyDig(t);
    // cars & crowds
    cars.forEach(c => { const u = c.userData, x = u.sg * (210 + wrap(u.x0 + u.dir * u.v * t, 0, 1280)); c.position.x = x; });
    [...crowdN, ...crowdS].forEach((p, k) => { p.position.y = Math.abs(Math.sin(t * 3 + k)) * 0.25; p.rotation.y = Math.sin(t * 1.3 + k) * 0.8; });

    // --- old line train ---
    const so = oldS(t); hide(oldTrain);
    if (so !== null) poseOnCurve(oldTrain, so);
    const spk = inS(t, 2, 3) && so !== null;
    sparks.forEach((m, n) => { m.visible = spk; if (!spk) return; const p = oldTrain[0].position, ph = (t * 4 + n * 0.37) % 1; m.position.set(p.x - 2 + Math.sin(n * 7) * 2.5 - ph * 2, p.y + 0.2 + ph * 1.2 - ph * ph * 2, p.z + (n % 2 ? 1 : -1) * (0.7 + ph)); m.scale.setScalar(1 - ph); });
    // --- base line trains ---
    hide(baseTrain);
    if (inS(t, 7)) poseBase(baseTrain, baseX7(t));
    if (inS(t, 8, 9)) poseBase(baseTrain, lerp(-60, 120, prog(t, T0(8), T0(10) - T0(8), ease.linear)));
    if (inS(t, 17)) poseBase(baseTrain, baseX17(t));
    if (inS(t, 19)) poseBase(baseTrain, lerp(XS - 30, XS + 120, prog(t, T0(19), D(19) + 0.3, ease.linear)));
    if (inS(t, 20)) poseBase(baseTrain, lerp(-150, 130, prog(t, T0(20), D(20) + 0.3, ease.linear)));
    if (inS(t, 21)) poseBase(baseTrain, lerp(XN - 70, XN + 40, prog(t, T0(21), 2.4, ease.linear)));

    // --- dig visuals ---
    headGlow.visible = !!curDig.grow; if (curDig.grow) { const xg = curDig.iv.length ? curDig.iv[0][1] : XN; headGlow.position.set(xg, TY, -0.8); headGlow.scale.setScalar(0.8 + 0.3 * Math.sin(t * 20)); }
    const digging = t >= T0(12) && t < T0(16);
    const ends = curDig.ends || [];
    capMat.emissiveIntensity = digging ? 0.35 + 0.25 * Math.sin(t * 14) : 0;
    faceGlows.forEach((g, k) => { const e = ends[k]; g.visible = digging && !!e && !inS(t, 14, 15); if (g.visible) { g.position.set(e.x - e.dir * 1.2, TY, -0.8); g.scale.setScalar(0.8 + 0.35 * Math.sin(t * 17 + k)); } });
    // TBMs (not at the Sedrun drill-and-blast faces)
    let ti = 0;
    tbms.forEach(m => (m.visible = false));
    if (inS(t, 12, 15)) for (const e of ends) {
      const sed = Math.abs(e.x - (-40)) < (curDig.b || 0) + 0.5;
      if (sed || ti >= tbms.length) continue;
      const m = tbms[ti++]; m.visible = true; m.position.set(e.x, TY - 0.15, -0.5); m.rotation.set(0, e.dir > 0 ? 0 : Math.PI, 0); m.userData.head.rotation.x = t * 5 * e.dir;
    }
    // blasts at the Sedrun faces
    const blastOn = inS(t, 13, 15) && (curDig.b || 0) > 0.5;
    flashes.forEach((f, k) => { const ph = ((t - T0(13)) * 0.9 + k * 0.5) % 1; f.visible = blastOn && ph < 0.22; if (f.visible) { f.position.set(-40 + (k ? 1 : -1) * ((curDig.b || 0) - 0.6), TY, -0.6); f.scale.setScalar(0.5 + 3 * ph / 0.22); f.material.opacity = 0.95 * (1 - ph / 0.22); } });
    // dust from active faces
    for (let n = 0; n < 120; n++) {
      const e = ends[n % Math.max(1, ends.length)], show = curDig.grow || (digging && ends.length > 0);
      if (!show) { _o.position.set(0, -999, 0); _o.scale.setScalar(0.001); }
      else { const ex = curDig.grow ? (curDig.iv.length ? curDig.iv[0][1] : XN) : e.x, dir = curDig.grow ? 1 : e.dir, ph = (t * 1.3 + n * 0.0831) % 1, a = n * 2.39;
        _o.position.set(ex - dir * (1 + ph * 6), TY + Math.sin(a) * 1.6 * ph + ph * 1.2, -0.9 + Math.cos(a) * 0.8 + ph * 2.2); _o.scale.setScalar(1.2 * (1 - ph) + 0.1); }
      _o.rotation.set(n, t * 2 + n, 0); _o.updateMatrix(); dust.setMatrixAt(n, _o.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;

    // --- infographics ---
    oldLvl.visible = inS(t, 6); dim600.visible = inS(t, 6) && t >= t600 - 0.2; baseHi.visible = inS(t, 6) || inS(t, 5) && t > T0(5) + 0.2;
    if (baseHi.visible) { baseHi.material.opacity = 0.6 + 0.3 * Math.sin(t * 8); }
    showPop(lblOld, t, inS(t, 6) ? Math.min(t600 - 0.3, T0(6) + 0.6) : 1e9, T0(7)); showPop(lbl550, t, t550 - 0.1, T0(7));
    br57.visible = inS(t, 7) && t >= t57 - 0.1; showPop(lbl57, t, Math.max(t57, T0(7) + D(7) * 0.62), T0(8));
    dim23.visible = inS(t, 8) && t >= T0(8) + 0.3; showPop(lbl23, t, Math.min(t23 - 0.1, T0(8) + 0.8), T0(9));
    arrows.forEach((a, k) => { a.visible = inS(t, 8, 9) && t >= T0(8) + 0.3; if (a.visible) { const ph = ((t * 0.8) + k / 6) % 1, x = -70 + k * 28 + (k > 2 ? 10 : 0); a.position.set(x, lerp(H(x, 0) + 6, TTOP + 6, ph), 2); a.scale.setScalar(sm(ph * 4) * (1 - sm((ph - 0.8) * 5))); } });
    const hk = inS(t, 9) ? prog(t, T0(9) + 0.4, 1.2) : 0;
    heat.material.opacity = 0.55 * hk * (0.85 + 0.15 * Math.sin(t * 6)); faceMat.emissiveIntensity = 0;
    shimmer.visible = hk > 0.01;
    if (shimmer.visible) { shimD.forEach((d, n) => { const ph = (t * 0.6 * (0.6 + d[2] * 0.2) + d[1]) % 1; _o.position.set(22 + d[0], TTOP + 1 + ph * 22, 1.5 + d[3] * 0.4); _o.rotation.set(0, 0, Math.sin(t * 4 + n) * 0.3); _o.scale.setScalar(hk * (1 - ph) * (0.6 + d[2] * 0.25)); _o.updateMatrix(); shimmer.setMatrixAt(n, _o.matrix); }); shimmer.instanceMatrix.needsUpdate = true; }
    showPop(lbl45, t, t45 - 0.1, T0(10));
    showPop(lbl800, t, t800 - 0.1, T0(14));

    // --- INT ---
    if (int.visible) {
      const cool = inS(t, 10, 11), brk = inS(t, 16);
      coolSet.forEach(o => (o.visible = cool));
      fans.forEach((f, k) => (f.rotation.z = t * 14 + k));
      texPipe.offset.y = -t * 1.6;
      for (let n = 0; n < ductRingN; n++) { const x = IXA + wrap(n * ((FACE - 4 - IXA) / ductRingN) + t * 9, 0, FACE - 4 - IXA); ductRings.setMatrixAt(n, _m4.compose(_p.set(x, 5.4, -2.2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), _s1)); }
      ductRings.instanceMatrix.needsUpdate = true;
      for (let n = 0; n < puffN; n++) { const d = puffD[n], ph = (t * (0.5 + d[0] * 0.4) + d[1]) % 1;
        _o.position.set(FACE - 4 + ph * 3.5 * (0.5 + d[2]), 5.4 - ph * 3.2 * d[3], -2.2 + (d[2] - 0.5) * 4 * ph); _o.scale.setScalar(0.5 + 2.2 * ph); _o.rotation.set(0, 0, 0); _o.updateMatrix(); puffs.setMatrixAt(n, _o.matrix); }
      puffs.instanceMatrix.needsUpdate = true;
      workers.forEach((p, k) => { if (cool) { const x0 = 12 + k * 4.5; p.position.set(x0 + ((k % 2) ? 1 : -1) * wrap(t * 1.1 + k, 0, 3), 0, -0.4 - (k % 3) * 0.35); p.rotation.y = (k % 2) ? 0 : Math.PI; }
        else { const x0 = FACE - 4 - k * 1.6; p.position.set(x0, Math.max(0, t > tBreak ? Math.abs(Math.sin(t * 11 + k)) * 0.35 : 0), (k % 2 ? 1 : -1) * (2.9 + (k % 3) * 0.3)); p.rotation.y = -Math.PI / 2 * 0; } });
      // breakthrough
      const tb = tBreak;
      const broke = brk && t >= tb;
      crM.emissiveIntensity = brk ? (t < tb ? 0.4 + 1.6 * prog(t, T0(16), tb - T0(16)) * (0.8 + 0.2 * Math.sin(t * 30)) : 0) : 0;
      iCracks.forEach(c => (c.visible = brk && !broke));
      faceDisk.visible = !broke; beyond.visible = brk;
      faceDisk.position.x = FACE + (brk && !broke ? Math.sin(t * 60) * 0.03 : 0);
      tbmI.userData.head.rotation.x = -t * 4; tbmI.position.x = broke ? lerp(FACE + 4, FACE + 1.2, prog(t, tb, 1.5, ease.out)) : FACE + 4;
      lightBurst.material.opacity = broke ? 0.9 * (1 - prog(t, tb, 0.8)) : 0;
      chunks.forEach(m => { const u = m.userData, a = t - tb; m.visible = broke && a < 2.2; if (!m.visible) return; m.position.set(FACE - u.v * a, Math.max(0.25, u.y + u.vy * a - 4.9 * a * a), u.z + u.vz * a); m.rotation.set(a * 5 * u.s, a * 3, 0); });
    }
    // --- TWIN ---
    if (tw.visible) {
      const a = t - T0(18);
      exitLights.forEach((m, k) => (m.material.emissiveIntensity = Math.sin(t * 7 + k * 0.4) > 0 ? 1.6 : 0.3));
      hazard.visible = Math.sin(t * 10) > 0;
      twTrainB.forEach((c, k) => { const hx = lerp(XP0 + 70, XP0 + 14, prog(t, T0(18), D(18) * 0.7, ease.out)); c.position.set(hx - k * 10.3, -1.8, -TZA); c.rotation.y = 0; });
      evac.forEach((p, k) => { const s = a * 3.0 - k * 1.1;           // path: from train door along walkway -> passage -> tube B walkway
        const wA = TZA - 2.0, wB = -TZA + 2.0; let x, z;
        if (s < 0) { x = XP0 + 8 - k * 0.2; z = wA; }
        else if (s < 8) { x = XP0 + 8 - s; z = wA; }
        else if (s < 8 + (wA - wB)) { x = XP0; z = wA - (s - 8); }
        else { x = XP0 - (s - 8 - (wA - wB)); z = wB; }
        p.position.set(x, s >= 8 && s < 8 + (wA - wB) ? -0.95 : -1.3, z); p.rotation.y = s < 8 ? Math.PI : s < 8 + (wA - wB) ? Math.PI / 2 * -1 : Math.PI; });
      br325.visible = t >= t325 - 0.2;
    }
    showPop(lbl325, t, t325 - 0.1, T0(19)); showPop(lblEsc, t, tEsc - 0.2, T0(19));

    // --- Gus ---
    let gusOn = false;
    if (inS(t, 17)) { gusOn = true; const g = gusRace(t); gus.scale.setScalar(lerp(4.2, 2.2, g.land)); gus.position.set(g.x, g.y, g.z); gus.rotation.set(0, 0, (1 - g.land) * (0.15 + 0.1 * Math.sin(t * 7))); gus.userData.flap(t * 1.5, g.land < 0.97 || Math.sin(t * 5) > 0.6); }
    if (inS(t, 21)) { gusOn = true; const k = prog(t, T0(21) - 0.1, 0.8, ease.out); gus.scale.setScalar(2.4); gus.position.set(XN - 0.6 + lerp(-14, 0, k), TTOP + 4.7 + lerp(10, 0, k), -3.5 + lerp(8, 0, k)); gus.rotation.set(0, Math.PI * 0.15 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98); }
    gus.visible = gusOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const headPos = (cars) => cars[0].position;
  // A: hook — chase beside the freight train racing along the approach
  dir.follow(0, (t, u) => { const s = oldS(Math.min(t, T0(1) - 0.01)), p = oldCurve.getPointAt(clamp(s / OLDL));
    return { pos: [p.x - 21 + 6 * u, 2.4 + 1.2 * u, ZP + 6.2 - 0.8 * u], look: [p.x + 6, 1.6, ZP - 1] }; });
  // B: orbit the helix as the train spirals up
  dir.add({ t0: T0(1), orbit: { center: [-XC, 3.5, ZP - RL], radius: 30, radius2: 24, height: 13, height2: 9, a0: -0.2, a1: 1.3, lookY: 0.5 }, push: 0, drift: 0 });
  // C: alongside the loco crawling up the ramp in the pass valley
  dir.follow(T0(2), (t, u) => { const s = oldS(Math.max(t, T0(2))), p = oldCurve.getPointAt(clamp(s / OLDL)), k = sm(u * 2.2);
    return { pos: [p.x + lerp(9, -6, k) + 14 * u, p.y + lerp(2.4, 4.2, k), ZP + lerp(4.5, 7.5, k)], look: [p.x - 2 - 6 * k + 6 * u, p.y + 1.0, ZP] }; });
  // D: the twist — drop down the cut face, then follow the channel growing from portal to portal
  dir.follow(T0(4), (t, u) => {
    if (t < T0(5)) { const k = ease.inOut(clamp((t - T0(4)) / (T0(5) - T0(4)))); return { pos: [lerp(-120, -224, k), lerp(150, 12, k), lerp(230, 40, k)], look: [lerp(-120, -190, k), lerp(55, 3, k), 0] }; }
    const xg = curDig && curDig.iv.length ? curDig.iv[0][1] : XN;
    return { pos: [xg - 34, 15 + 2 * Math.sin(t), 56], look: [xg + 10, 4, -1] };
  });
  // E: old summit level vs base tunnel
  dir.add({ t0: T0(6), from: { pos: [-112, 34, 150], look: [-14, 16, 0] }, to: { pos: [86, 22, 132], look: [12, 15, 0] }, ease: ease.linear, push: 0.1, drift: 0 });
  // F: the full 57 km run — close chase, then pull back
  dir.follow(T0(7), (t, u) => { const hx = Math.min(baseX7(t), XS + 30), e = sm((u - 0.2) / 0.55);
    const close = { pos: [hx + 10, FLOOR + 3.5, 9], look: [hx - 6, FLOOR + 1, LANE] }, wide = { pos: [-10 + 25 * u, 84, 400], look: [0, 58, 0] };
    return { pos: close.pos.map((v, i) => lerp(v, wide.pos[i], e)), look: close.look.map((v, i) => lerp(v, wide.look[i], e)) }; });
  // G: overburden, then the heat close to the tunnel
  dir.follow(T0(8), (t, u) => { const k = clamp((t - T0(8)) / (T0(10) - T0(8))), a = sm(k * 1.15);
    return { pos: [lerp(150, 62, a) - 60 * Math.sin(k * 2.6), lerp(96, 34, a), lerp(215, 120, a)], look: [lerp(10, 22, a), lerp(66, 22, a), 0] }; });
  // H: INT cooling
  dir.add({ t0: T0(10), from: { pos: [-6, 2.0, IZ + 2.6], look: [12, 2.2, IZ - 1.6] }, to: { pos: [22, 2.6, IZ + 2.2], look: [40, 3.6, IZ - 1.2] }, ease: ease.linear, push: 0, drift: 0.12 });
  // I: two faces only — sweep across the range
  dir.add({ t0: T0(12), from: { pos: [-224, 10, 26], look: [-186, 4, 0] }, to: { pos: [-196, 15, 36], look: [-160, 5, 0] }, ease: ease.linear, push: 0, drift: 0 });
  // J: sections, side tunnels, shaft
  dir.add({ t0: T0(13), from: { pos: [-140, 44, 200], look: [-70, 32, 0] }, to: { pos: [40, 40, 205], look: [10, 30, 0] }, ease: ease.linear, push: 0.05, drift: 0 });
  // K: TBM close-up, then pull back along the channel
  dir.follow(T0(14), (t, u) => { const e = curDig && curDig.ends ? (curDig.ends.find(q => Math.abs(q.x - (-146 + (curDig.b || 0))) < 1) || curDig.ends[0]) : { x: -100, dir: 1 }; const k = sm((t - T0(15) + 0.3) / (D(15) * 0.9));
    const close = { pos: [e.x + 7, TY + 2.6, 8.5], look: [e.x - 2, TY, -0.5] }, wide = { pos: [-20, 44, 210], look: [-20, 32, 0] };
    return { pos: close.pos.map((v, i) => lerp(v, wide.pos[i], k)), look: close.look.map((v, i) => lerp(v, wide.look[i], k)) }; });
  // L: INT breakthrough
  dir.follow(T0(16), (t, u) => { const sh = t > tBreak && t < tBreak + 0.8 ? Math.sin(t * 47) * 0.08 : 0; return { pos: [FACE - 20 + 8 * u + sh, 2.2 + sh, IZ + 1.6 - 0.6 * u], look: [FACE, 2.6 + sh, IZ - 0.3] }; });
  // M: Gus races over the mountains, then the portal where the train already waits
  dir.follow(T0(17), (t, u) => { const g = gusRace(t), k = sm((g.u - 0.5) / 0.22);
    const fly = { pos: [g.x - 16, g.y + 5, 26], look: [g.x + 6, g.y - 1, -10] }, port = { pos: [XS + 16, 13, 38], look: [XS + 36, 4, -2] };
    return { pos: fly.pos.map((v, i) => lerp(v, port.pos[i], k)), look: fly.look.map((v, i) => lerp(v, port.look[i], k)) }; });
  // N: TWIN plan view
  dir.add({ t0: T0(18), from: { pos: [XP0 + 34, 16, TWZ + 30], look: [XP0 + 8, -1, TWZ + 2] }, to: { pos: [XP0 - 22, 13, TWZ + 24], look: [XP0 + 6, -1, TWZ - 1] }, ease: ease.linear, push: 0.05, drift: 0 });
  // O: freight bursts out of the south portal
  dir.add({ t0: T0(19), from: { pos: [XS + 30, 4.5, 20], look: [XS - 4, 4, -5] }, to: { pos: [XS + 82, 9, 34], look: [XS + 30, 3, -5] }, ease: ease.linear, push: 0, drift: 0 });
  // P: golden reveal of the whole range
  dir.add({ t0: T0(20), from: { pos: [-190, 66, 270], look: [-70, 50, 0] }, to: { pos: [150, 56, 255], look: [60, 46, 0] }, ease: ease.linear, push: 0.04, drift: 0 });
  // Q: Gus on the north portal as a train dives in
  dir.add({ t0: T0(21), orbit: { center: [XN - 0.6, TTOP + 4.7, -3.5], radius: 15, radius2: 11, height: 2.2, height2: 1.4, a0: -0.55, a1: -2.15, lookY: 5.6 }, push: 0, drift: 0 });

  // HUD labels: fixed in screen space (NDC y), outside the caption band
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const hud = (s, ndcY, dist = 10) => { const f = new THREE.Vector3(); camera.getWorldDirection(f); const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, ndcY * dist * tanH()); };
  dir.after(t => {
    if (inS(t, 2, 3) && t >= T0(3) + 0.2) { pop(lblSlow, t, T0(3) + 0.2); hud(lblSlow, 0.66); } else lblSlow.visible = false;
    if (inS(t, 12) && t >= tTwoEnds - 0.2) { pop(lbl2f, t, tTwoEnds - 0.2); hud(lbl2f, 0.68); } else lbl2f.visible = false;
    if (inS(t, 13) && t >= tFive - 0.2) { pop(lbl5, t, tFive - 0.2); hud(lbl5, 0.68); } else lbl5.visible = false;
    if (inS(t, 15) && t >= t80 - 0.2) { pop(lbl80, t, t80 - 0.2); hud(lbl80, 0.68); } else lbl80.visible = false;
    if (inS(t, 16) && t >= t8 - 0.2) { pop(lbl8, t, t8 - 0.2); hud(lbl8, 0.66); } else lbl8.visible = false;
    if (inS(t, 19) && t >= t2016 - 0.2) { pop(lbl2016, t, t2016 - 0.2); hud(lbl2016, 0.68); } else lbl2016.visible = false;
    if (inS(t, 20) && t >= T0(20) + 0.4) { pop(title, t, T0(20) + 0.4); pop(sub, t, T0(20) + 0.9); hud(title, 0.74); hud(sub, 0.52); } else { title.visible = false; sub.visible = false; }
    // INT cooling labels (world-anchored, near the duct and the pipes)
    if (inS(t, 11) && t >= tWater - 0.1) { pop(lblWater, t, tWater - 0.1); lblWater.position.set(camera.position.x + 6, 0.9, 2.6); } else lblWater.visible = false;
    if (inS(t, 11) && t >= tAir - 0.1) { pop(lblAir, t, tAir - 0.1); lblAir.position.set(camera.position.x + 6.5, 4.5, -1.6); } else lblAir.visible = false;
    if (inS(t, 17) && t >= tLoses) { pop(gusBubble, t, tLoses); gusBubble.position.copy(gus.position).add(new THREE.Vector3(-0.5, 3.0, 0.5)); } else gusBubble.visible = false;
    if (inS(t, 21) && t >= T0(21) + 0.5) { pop(nextBubble, t, T0(21) + 0.5); nextBubble.position.copy(gus.position).add(new THREE.Vector3(0, 3.6, 0.6)); } else nextBubble.visible = false;
  });
  dir.after(bandGuard(camera, allLabels.filter(l => !hudLabels.includes(l)), 0.2));

  // ---------------- safety checks (camera never inside rock) ----------------
  function insideRock(p) {
    if (p.z > 3000) return false;                                     // INT / TWIN sets
    if (p.z <= 0.3) return p.y < H(p.x, p.z) + 0.8 && !(Math.abs(p.x) < 200 && p.z > -R && p.y > TBOT && p.y < TTOP);
    if (Math.abs(p.x) > 199 && p.z < 420) return p.y < 0.8;
    return false;
  }
  {
    const bad = [];
    for (let t = 0; t < timing.duration; t += 0.1) { updaters.forEach(f => f(t)); dir.apply(t); const p = camera.position; if (insideRock(p)) bad.push(t.toFixed(1)); }
    if (bad.length) console.error('gotthard: camera inside rock at t =', bad.join(','));
    if (int.visible) { /* noop */ }
  }

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), t550, t600, t57, tLong, t23, t45, T0(10), tTwoEnds, t800, T0(14), t80, tBreak, t8, tLoses, t325, t2016, T0(20) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));
  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.2, t550, t600, t57, t23, t45, tWater, tAir, tTwoEnds, tFive, t800, t80, t8, tLoses, t325, tEsc, t2016, T0(20) + 0.4, T0(21) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tBreak, type: 'thud' }, { t: tBreak + 0.2, type: 'ding' }, { t: tBlast ?? T0(15) + 2.5, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Tokyo Tower helpers. withFollow / instBoxes adapted from eiffel-tower/lib.js; the lattice tower, plane,
// TV picture canvas and signal rings are written for this project.
import * as THREE from 'three';

export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, fov } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      if (fov && dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- lattice tower ----------
// profile(y) -> half-width of the square plan at height y. Bars: corner chords, X-braced faces, horizontal rings.
// pose({grow, m, w0}) re-poses: grow = visible height, m = 0 narrow pole-like .. 1 full spread (w0 = narrow half-width).
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Object3D(), _b = new THREE.Vector3();
const barGeo = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();
export function lattice(parent, kit, { profile, levels, chord = y => 1.4, brace = 0.45, color = 0xffffff, legTop = 0, archH = 0, opacity = 1 }) {
  const bars = [], add = (a, b, w) => bars.push({ a, b, w, y0: Math.min(a[3], b[3]), y1: Math.max(a[3], b[3]) });
  const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < levels.length - 1; i++) {
    const y0 = levels[i], y1 = levels[i + 1];
    for (let c = 0; c < 4; c++) {
      const n = (c + 1) % 4;
      add([c, 0, 0, y0], [c, 0, 0, y1], chord(y0));
      // face between corner c and n: two X panels side by side + mid vertical + top ring
      add([c, 0, 0, y0], [c, n, 0.5, y1], brace); add([c, n, 0.5, y0], [c, 0, 0, y1], brace);
      add([c, n, 0.5, y0], [n, 0, 0, y1], brace); add([n, 0, 0, y0], [c, n, 0.5, y1], brace);
      add([c, n, 0.5, y0], [c, n, 0.5, y1], brace * 0.8);
      add([c, 0, 0, y1], [n, 0, 0, y1], brace * 1.1);
    }
  }
  // arches between the legs (Tokyo Tower's legs are joined by an arch on each face)
  if (archH > 0) for (let c = 0; c < 4; c++) {
    const n = (c + 1) % 4, K = 10;
    for (let k = 0; k < K; k++) {
      const u0 = k / K, u1 = (k + 1) / K, h = u => archH * (0.55 + 0.45 * Math.sin(u * Math.PI));
      add([c, n, u0, h(u0)], [c, n, u1, h(u1)], chord(0) * 0.7);
    }
  }
  bars.sort((p, q) => p.y0 - q.y0);
  const material = kit.mat(0xffffff, { unique: true, roughness: 0.6, metalness: 0.15, transparent: opacity < 1, opacity });
  const mesh = new THREE.InstancedMesh(barGeo, material, bars.length);
  mesh.castShadow = opacity >= 1; mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  const col = new THREE.Color(color);
  bars.forEach((b, i) => mesh.setColorAt(i, col));
  // point on corner c, optionally interpolated toward corner n by u (in plan), at height y
  const P = (a, st, out) => {
    const [c, n, u, y] = a, w = st.w0 + (profile(y) - st.w0) * st.m;
    const [sx, sz] = C[c];
    if (!u) return out.set(sx * w, y, sz * w);
    const [nx, nz] = C[n];
    return out.set(w * (sx + (nx - sx) * u), y, w * (sz + (nz - sz) * u));
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  let key = '';
  function pose(st) {
    const k = [st.grow, st.m, st.w0].map(x => x.toFixed(3)).join(',');
    if (k === key) return; key = k;
    let n = 0;
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      if (b.y0 >= st.grow) break;
      P(b.a, st, A); P(b.b, st, B);
      // clip bars that cross the growth front
      if (b.y1 > st.grow) { const f = (st.grow - b.y0) / (b.y1 - b.y0); if (A.y > B.y) A.lerp(B, 1 - f); else B.lerp(A, 1 - f); }
      const len = Math.max(0.01, A.distanceTo(B));
      _d.position.copy(A); _d.quaternion.setFromUnitVectors(_up, _b.copy(B).sub(A).normalize());
      _d.scale.set(b.w, len, b.w); _d.updateMatrix(); mesh.setMatrixAt(i, _d.matrix); n = i + 1;
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
  }
  // colour every bar by fn(midY, bar) -> THREE.Color
  let ckey = '';
  function paint(fn, keyStr) {
    if (keyStr === ckey) return; ckey = keyStr;
    bars.forEach((b, i) => mesh.setColorAt(i, fn((b.y0 + b.y1) / 2, b)));
    mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, bars, material, pose, paint };
}

// ---------- small propeller plane ----------
export function plane(parent, kit, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  kit.box(body, [12, 2, 2], 0xf4f1ea, [0, -1, 0]);
  kit.box(body, [3, 1.4, 1.8], 0x6d8ea8, [3.6, 0.2, 0]);
  kit.box(body, [3.2, 0.35, 16], 0xf4f1ea, [0.5, -0.4, 0]);
  kit.box(body, [2, 0.3, 6], 0xf4f1ea, [-5.4, 0, 0]);
  kit.box(body, [2, 3, 0.3], 0x4f8fd6, [-5.4, 0, 0]);
  const prop = kit.box(body, [0.3, 5, 0.5], 0x333333, [6.2, -2.5, 0]);
  g.userData.prop = prop; g.userData.body = body;
  g.scale.setScalar(s); return g;
}

// ---------- TV picture canvases ----------
export function tvTexture(kind) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 240;
  const g = c.getContext('2d');
  if (kind === 'bars') {
    ['#ffffff', '#f2e24a', '#4ad9e8', '#55d86a', '#d65ad6', '#e8604a', '#3a52d6'].forEach((cl, i) => { g.fillStyle = cl; g.fillRect(i * 320 / 7, 0, 320 / 7 + 1, 240); });
  } else {
    // Gus close-up filling the screen
    const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#9fd0f2'); gr.addColorStop(1, '#e6f3fb');
    g.fillStyle = gr; g.fillRect(0, 0, 320, 240);
    g.fillStyle = '#8d95a3'; g.beginPath(); g.ellipse(150, 230, 120, 70, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5f8f88'; g.beginPath(); g.ellipse(165, 165, 62, 50, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7b8392'; g.beginPath(); g.arc(175, 105, 62, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f2b632'; g.beginPath(); g.moveTo(225, 95); g.lineTo(290, 112); g.lineTo(225, 128); g.closePath(); g.fill();
    g.fillStyle = '#ff8a2b'; g.beginPath(); g.arc(200, 90, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(204, 90, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < 240; y += 6) g.fillRect(0, y, 320, 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// flat expanding ring (signal wave)
export function ring(parent, color = 0x7fd4ff) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 72), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; parent.add(m); return m;
}

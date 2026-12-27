// Ithaa helpers: flat materials, follow shots, caption-band guard, particles, animated sea patch,
// geometry merge, reef life (coral, fish, rays, shark), divers, live labels, frame-pinned HUD labels.
// withFollow / bandGuard / particles / seaPatch / liveLabel adapted from the pharos-alexandria helpers.
import * as THREE from 'three';

const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ---------- follow shots: fn(t,u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// keep a world-anchored sprite out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

// ---------- deterministic particle bursts. gravity > 0 rises (bubbles), < 0 falls (sand)
export function particles(kit, parent, rngF, max = 900, color = 0xffffff, { gravity = -4.9, opacity = 1, geo = null } = {}) {
  const g = geo || new THREE.IcosahedronGeometry(0.35, 0);
  const mat = kit.mat(color, { unique: true, roughness: 0.6, transparent: opacity < 1, opacity }); mat.flatShading = true;
  const im = new THREE.InstancedMesh(g, mat, max); im.castShadow = false; im.count = 0; im.frustumCulled = false; parent.add(im);
  const bursts = [], d = new THREE.Object3D();
  im.userData.add = b => { const r = rngF(bursts.length * 31 + 7); b.parts = []; for (let i = 0; i < b.n; i++) b.parts.push({ dx: r() - 0.5, dy: r(), dz: r() - 0.5, s: 0.4 + r() * 0.9, dl: r() * (b.stagger ?? 0.25), sp: 0.6 + r() * 0.6 }); bursts.push(b); };
  im.userData.update = t => {
    let k = 0;
    for (const b of bursts) {
      const life = b.life ?? 1.6;
      if (t < b.t0 || t > b.t0 + life + (b.stagger ?? 0.25)) continue;
      for (const q of b.parts) {
        const dt = t - b.t0 - q.dl; if (dt < 0 || dt > life || k >= max) continue;
        const sp = b.speed * q.sp, sd = b.spread ?? 0.6, gr = b.gravity ?? gravity;
        const vx = b.dir[0] * sp + q.dx * sd * sp, vy = b.dir[1] * sp + q.dy * sd * sp * 0.6, vz = b.dir[2] * sp + q.dz * sd * sp;
        const y = b.p[1] + vy * dt + 0.5 * gr * dt * dt; if (y < (b.floor ?? -99) || y > (b.ceil ?? 99)) continue;
        const wob = b.wobble ? Math.sin(dt * 7 + q.dx * 20) * b.wobble : 0;
        d.position.set(b.p[0] + vx * dt + wob, y, b.p[2] + vz * dt + wob * 0.6);
        const s = (b.size ?? 1) * q.s * (b.grow ? (0.5 + 1.5 * dt / life) : (1 - 0.5 * dt / life)); d.scale.setScalar(Math.max(0.05, s)); d.rotation.set(dt * 3 + q.dx, dt * 2, 0); d.updateMatrix();
        im.setMatrixAt(k++, d.matrix);
      }
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.visible = k > 0;
  };
  return im;
}

// ---------- animated low-poly sea patch that follows the camera (translucent, so the reef shows through)
export const waveH = (x, z, t) => Math.sin(0.16 * x + 2.6 * t) * 0.5 + Math.sin(0.21 * z - 0.09 * x + 3.1 * t) * 0.42 + Math.sin(0.31 * (x + z) + 4.0 * t) * 0.3 + Math.sin(0.47 * x - 0.35 * z + 5.2 * t) * 0.16;
export function seaPatch(parent, size = 240, seg = 80, color = 0x27a9c4, opacity = 0.55) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const nonIdx = geo.toNonIndexed();
  const pos = nonIdx.attributes.position, n = pos.count;
  const col = new Float32Array(n * 3); nonIdx.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const base = Float32Array.from(pos.array);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.3, metalness: 0.05, flatShading: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(nonIdx, m); mesh.receiveShadow = false; mesh.renderOrder = 2; parent.add(mesh);
  const cDeep = new THREE.Color(color), cFoam = new THREE.Color(0xeefaff), cMid = new THREE.Color(color).lerp(new THREE.Color(0xa6f0ee), 0.45);
  const cell = size / seg;
  mesh.userData.update = (t, cx, cz, amp) => {
    const ox = Math.round(cx / cell) * cell, oz = Math.round(cz / cell) * cell;
    mesh.position.set(ox, 0, oz);
    const a = pos.array;
    for (let i = 0; i < n; i++) {
      const x = base[i * 3] + ox, z = base[i * 3 + 2] + oz;
      const h = waveH(x, z, t) * amp;
      a[i * 3 + 1] = h;
      const hn = h / Math.max(amp, 0.01), f = Math.min(1, Math.max(0, (hn - 0.8) * 1.8));
      let A = cDeep, B = cMid, k = Math.min(1, Math.max(0, hn * 0.8 + 0.3));
      if (f > 0) { A = cMid; B = cFoam; k = f; }
      col[i * 3] = A.r + (B.r - A.r) * k; col[i * 3 + 1] = A.g + (B.g - A.g) * k; col[i * 3 + 2] = A.b + (B.b - A.b) * k;
    }
    pos.needsUpdate = true; nonIdx.attributes.color.needsUpdate = true; nonIdx.computeVertexNormals();
  };
  return mesh;
}

// ---------- merge simple geometries (non-indexed position + normal)
export function mergeGeos(list) {
  const parts = list.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; parts.forEach(g => (n += g.attributes.position.count));
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  parts.forEach(g => { g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return out;
}

// low-poly fish pointing +x (length ~1)
export function fishGeo() {
  const body = new THREE.OctahedronGeometry(0.5, 0); body.scale(1, 0.55, 0.22);
  const tail = new THREE.ConeGeometry(0.28, 0.4, 4); tail.rotateZ(Math.PI / 2); tail.scale(1, 1, 0.25); tail.translate(-0.62, 0, 0);
  const fin = new THREE.ConeGeometry(0.12, 0.3, 3); fin.translate(-0.05, 0.3, 0); fin.scale(1, 1, 0.3);
  return mergeGeos([body, tail, fin]);
}

// ---------- manta-style ray (local forward +x) with flapping wings
export function ray(kit, parent, color = 0x3d4a5c) {
  const g = new THREE.Group(); parent.add(g);
  const m = fm(kit, color), belly = fm(kit, 0xe8eef2);
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), m); body.scale.set(1.1, 0.18, 0.7); g.add(body);
  const wings = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 0, 0.5 * s); g.add(piv);
    const w = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 3), m); w.rotation.x = s * Math.PI / 2; w.scale.set(1, 1, 0.12); w.position.z = 1.0 * s; piv.add(w);
    piv.userData.s = s; wings.push(piv);
  }
  const under = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), belly); under.scale.set(1, 0.1, 0.6); under.position.y = -0.05; g.add(under);
  kit.rod(g, [-0.9, 0, 0], [-3.4, 0.05, 0], 0.05, 0, { material: m });
  g.userData.flap = t => wings.forEach(w => (w.rotation.x = Math.sin(t * 2.6) * 0.45 * w.userData.s));
  return g;
}

// ---------- reef shark (local forward +x) with sweeping tail
export function shark(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const m = fm(kit, 0x7f8c99), w = fm(kit, 0xe9eef2), tip = fm(kit, 0x2a2f35);
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(1, 1), m); body.scale.set(1.7, 0.42, 0.42); g.add(body);
  const belly = new THREE.Mesh(new THREE.OctahedronGeometry(1, 1), w); belly.scale.set(1.5, 0.3, 0.36); belly.position.y = -0.1; g.add(belly);
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 3), tip); dorsal.position.set(0.1, 0.55, 0); dorsal.rotation.z = -0.35; dorsal.scale.z = 0.25; g.add(dorsal);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 3), m); p.position.set(0.4, -0.25, 0.45 * s); p.rotation.x = s * 1.2; p.scale.z = 0.25; g.add(p); }
  const tp = new THREE.Group(); tp.position.x = -1.5; g.add(tp);
  const tl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 3), tip); tl.rotation.z = Math.PI / 2 - 0.2; tl.position.set(-0.4, 0.15, 0); tl.scale.z = 0.2; tp.add(tl);
  const tl2 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 3), m); tl2.rotation.z = Math.PI / 2; tl2.position.set(-0.2, 0, 0); tl2.scale.z = 0.35; tp.add(tl2);
  g.userData.swim = t => { tp.rotation.y = Math.sin(t * 6) * 0.35; body.rotation.y = Math.sin(t * 6 + 1) * 0.06; };
  return g;
}

// ---------- scuba diver (local forward +x, lying horizontal) with kicking fins
export function diver(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const p = kit.person(g, [0, 0, 0], 1); p.rotation.z = -Math.PI / 2 + 0.15; p.position.set(-0.8, 0, 0);
  kit.box(g, [0.9, 0.35, 0.35], 0, [-0.1, 0.25, 0], { material: fm(kit, 0xf2b632) });
  const fins = [];
  for (const s of [1, -1]) { const f = kit.box(g, [0.6, 0.05, 0.28], 0, [-1.15, 0, 0.13 * s], { material: fm(kit, 0x2a6ad6) }); fins.push(f); }
  const mask = kit.box(g, [0.06, 0.12, 0.28], 0, [0.62, 0.05, 0], { material: fm(kit, 0x9fe8ff, { emissive: 0x2a7a90, emissiveIntensity: 0.5 }) });
  g.userData.kick = t => fins.forEach((f, i) => (f.rotation.z = Math.sin(t * 7 + i * Math.PI) * 0.5));
  return g;
}

// ---------- text sprite whose text can change (counters)
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// place a sprite at a fixed spot in the frame: fx, fy in NDC (-1..1), frac = height as a fraction of frame height
export function pinToFrame(cam, o, fx, fy, frac, k = 1) {
  const f = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3();
  cam.updateMatrixWorld(); cam.getWorldDirection(f); r.setFromMatrixColumn(cam.matrixWorld, 0); u.setFromMatrixColumn(cam.matrixWorld, 1);
  const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(f, d).addScaledVector(r, fx * half).addScaledVector(u, fy * half);
  const bs = o.userData.baseScale, want = frac * 2 * half * Math.max(0.001, k);
  o.scale.set(want * bs.x / bs.y, want, 1);
}

// re-point a rod made by kit.rod between two world-space points (parent must be the scene)
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
export function setRod(m, a, b) {
  _A.set(...a); _B.set(...b); const len = _A.distanceTo(_B);
  m.position.copy(_A); m.quaternion.setFromUnitVectors(_Y, _B.clone().sub(_A).normalize()); m.scale.set(1, Math.max(1e-3, len), 1);
}

// Khaju Bridge helpers: follow-camera shots, screen-space overlays (copied from tower-of-the-winds/lib.js),
// brick texture, arcade walls (extruded with pointed-arch holes), horse cart, music note.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y, v.z]; }

// Honey brick texture (1 repeat = 2 m x 1 m), with thin turquoise tile flecks
export function brickTexture(base = '#d9a066', mortar = '#ecd3a8', seed = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 128);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bh = 16, bw = 42;
  for (let y = 0; y < 128; y += bh) for (let x = -bw; x < 256 + bw; x += bw) {
    const off = ((y / bh) % 2) * bw / 2, sh = 0.82 + r() * 0.3;
    const col = new THREE.Color(base).multiplyScalar(sh);
    g.fillStyle = '#' + col.getHexString(); g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 1); t.anisotropy = 4;
  return t;
}

// Long wall along x (x0..x1), height H, extruded along z by depth from z0. Arches [{cx,w,ys,h}] are open at the
// bottom (one contour, no holes): sides rise to ys, then a slightly pointed arch of rise h.
export function arcadeWall(parent, { x0, x1, y, H, z0, depth, arches, material }) {
  const sh = new THREE.Shape(), n = 8, A = 0.8 * Math.PI / 2, S = Math.sin(A);
  sh.moveTo(x0, 0);
  for (const a of [...arches].sort((p, q) => p.cx - q.cx)) {
    const l = a.cx - a.w / 2, r = a.cx + a.w / 2;
    sh.lineTo(l, 0); sh.lineTo(l, a.ys);
    for (let i = 1; i <= n; i++) { const k = 1 - i / n; sh.lineTo(a.cx - (a.w / 2) * k, a.ys + a.h * Math.sin((1 - k) * A) / S); }
    for (let i = 1; i <= n; i++) { const k = i / n; sh.lineTo(a.cx + (a.w / 2) * k, a.ys + a.h * Math.sin((1 - k) * A) / S); }
    sh.lineTo(r, 0);
  }
  sh.lineTo(x1, 0); sh.lineTo(x1, H); sh.lineTo(x0, H); sh.lineTo(x0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 });
  const m = new THREE.Mesh(geo, material); m.position.set(0, y, z0); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Horse cart facing local +x
export function cart(kit, parent, color, horseCol = 0x7a5236) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 0.5, 1.5], color, [0, 0.6, 0]);
  kit.box(g, [2.4, 0.5, 0.08], 0x6d5236, [0, 1.1, 0.72]); kit.box(g, [2.4, 0.5, 0.08], 0x6d5236, [0, 1.1, -0.72]);
  for (let k = 0; k < 4; k++) kit.box(g, [0.45, 0.45, 0.45], [0xf2c14e, 0xe85a3c, 0x7fb24a, 0xe8e0c8][k], [-0.75 + k * 0.5, 1.1, (k % 2) * 0.3 - 0.15]);
  const wheels = [];
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 10), kit.mat(0x5a4330)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.6, 0.82 * s); w.castShadow = true; g.add(w); wheels.push(w);
    kit.box(w, [0.16, 0.14, 1.1], 0x2a2a2a, [0, -0.07, 0]);
  }
  for (const s of [1, -1]) kit.box(g, [1.9, 0.08, 0.08], 0x6d5236, [2.0, 0.8, 0.45 * s], { center: true });
  const d = new THREE.Group(); d.position.set(3.2, 0, 0); g.add(d);
  kit.box(d, [1.7, 0.8, 0.6], horseCol, [0, 0.95, 0]);
  const neck = kit.box(d, [0.35, 0.9, 0.35], horseCol, [0.85, 1.3, 0]); neck.rotation.z = -0.5;
  kit.box(d, [0.65, 0.3, 0.32], horseCol, [1.35, 2.05, 0]);
  kit.box(d, [0.5, 0.12, 0.12], 0x2a1e14, [-0.95, 1.4, 0]);
  const legs = [];
  for (const [lx, lz] of [[0.6, 0.2], [0.6, -0.2], [-0.6, 0.2], [-0.6, -0.2]]) { const l = new THREE.Group(); l.position.set(lx, 0.95, lz); d.add(l); kit.box(l, [0.14, 0.95, 0.14], 0x4a3322, [0, -0.95, 0]); legs.push(l); }
  return { g, wheels, legs };
}

// Little 3D music note (head + stem + flag), faces +z; billboard it with lookAt
export function note(parent, material) {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), material); h.scale.set(1.25, 0.9, 0.5); g.add(h);
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), material); s.position.set(0.24, 0.45, 0); g.add(s);
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.06), material); f.position.set(0.37, 0.82, 0); f.rotation.z = -0.6; g.add(f);
  parent.add(g); return g;
}

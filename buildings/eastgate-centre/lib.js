// Eastgate Centre helpers. withFollow / screenPlace / toScreen copied from tower-of-the-winds/lib.js.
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

// Particle streams along polylines (instanced spheres). paths: array of Vector3 arrays.
export function flow(parent, paths, { per = 6, r = 0.3, color = 0x66b8ff, speed = 0.4 } = {}) {
  const lens = paths.map(p => { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + p[i].distanceTo(p[i - 1])); return c; });
  const n = paths.length * per;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false });
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), mat, n);
  m.frustumCulled = false; parent.add(m);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const at = (pi, d) => { const p = paths[pi], c = lens[pi]; let i = 1; while (i < c.length - 1 && c[i] < d) i++; const k = (d - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]); return P.copy(p[i - 1]).lerp(p[i], Math.min(1, Math.max(0, k))); };
  m.userData.set = (t, k = 1, stretch = 1) => {
    m.visible = k > 0.01;
    if (!m.visible) return;
    let j = 0;
    paths.forEach((p, pi) => {
      const L = lens[pi][lens[pi].length - 1];
      for (let q = 0; q < per; q++, j++) {
        const u = ((t * speed + q / per + pi * 0.137) % 1 + 1) % 1;
        if (u > k * stretch) { M.makeScale(1e-4, 1e-4, 1e-4); m.setMatrixAt(j, M); continue; }
        at(pi, u * L);
        const s = Math.sin(Math.min(1, u * 8) * Math.PI / 2) * (u > 0.9 ? (1 - u) * 10 : 1);
        S.setScalar(Math.max(1e-3, s)); M.compose(P, Q, S); m.setMatrixAt(j, M);
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

export function skyTex(top, hor) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Delivery truck facing local +x.
export function truck(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 2.6, 2.4], color, [3.4, 0.6, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.72, 1.9, 0]);
  kit.box(g, [6.4, 0.5, 2.5], 0x555b61, [-1.2, 0.6, 0]);
  const wheels = [];
  for (const [dx, dz] of [[3.4, 1.15], [3.4, -1.15], [-2.6, 1.15], [-2.6, -1.15], [-0.6, 1.15], [-0.6, -1.15]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); w.castShadow = true; g.add(w); wheels.push(w);
  }
  return { g, wheels };
}

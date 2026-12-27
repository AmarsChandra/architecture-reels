// Guanajuato tunnels helpers: follow shots, screen-anchored overlays, instanced boxes, forest.
// 1 unit = 1 m. Ravine runs along X; river channel |z| < 5 (bed y = 0); bank streets 5 < |z| < 13 at y = 5;
// slopes rise on both sides beyond |z| = 13.
import * as THREE from 'three';

export const Hs = z => { const a = Math.abs(z); return a < 5 ? 0 : a <= 13 ? 5 : 5 + (a - 13) * 0.65; };

// Director extension: shots driven by a function (t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlays pinned to the frame: {sprite, fx, fy (visual centre, 0..1 from left/top), fh (fraction of frame height)}.
// Placed after the camera is set each frame, using the real (portrait) vertical field of view.
export function withScreenOverlays(dir, list) {
  const base = dir.apply.bind(dir), cam = dir.cam;
  const r = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    const i = base(t);
    cam.updateMatrixWorld(true);
    r.setFromMatrixColumn(cam.matrixWorld, 0); u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cam.aspect, d = 10;
    const halfH = d * tanV, halfW = halfH * cam.aspect;
    for (const o of list) {
      const s = o.sprite; if (!s.visible) continue;
      const k = s.userData.popK ?? 1;
      const h = o.fh * 2 * halfH * Math.max(0.001, k), w = h * s.userData.aspect;
      s.scale.set(w, h, 1);
      const cx = (o.fx - 0.5) * 2 * halfW, cy = (0.5 - o.fy) * 2 * halfH;
      const px = cx - (0.5 - s.center.x) * w, py = cy - (0.5 - s.center.y) * h;
      s.position.copy(cam.position).addScaledVector(f, d).addScaledVector(r, px).addScaledVector(u, py);
      s.updateMatrixWorld();
    }
    return i;
  };
  return dir;
}

// Instanced unit boxes: list of {x,y,z,w,h,d,c,ry?} (y = bottom). Returns mesh.
export function iboxes(parent, list, { cast = true, recv = true, material } = {}) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, material || new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), Math.max(1, list.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  list.forEach((b, k) => {
    E.set(0, b.ry || 0, 0); Q.setFromEuler(E); S.set(b.w, b.h, b.d); P.set(b.x, b.y, b.z);
    M.compose(P, Q, S); m.setMatrixAt(k, M); m.setColorAt(k, c.set(b.c ?? 0xffffff));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m;
}

// Instanced low-poly forest: list of [x,y,z,scale]
export function forest(parent, list) {
  const n = Math.max(1, list.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.4, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x6f9a48, 0x7faa55, 0x5e8740, 0x8bb35d, 0x9a9a52];
  list.forEach(([x, y, z, s], k) => {
    E.set(0, k * 2.399, 0); Q.setFromEuler(E); S.set(s, s, s); P.set(x, y - 0.2, z);
    M.compose(P, Q, S); trunk.setMatrixAt(k, M); crown.setMatrixAt(k, M); crown.setColorAt(k, c.setHex(TONES[k % TONES.length]));
  });
  trunk.count = crown.count = list.length;
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}

// Glowing "x-ray" tube along a curve, drawn on top of everything; grow(k) reveals it from start to end.
export function glowTube(parent, pts, radius, color, opacity = 0.9) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const geo = new THREE.TubeGeometry(curve, 160, radius, 8, false);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, fog: false });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 5; parent.add(m);
  const total = geo.index.count;
  m.userData.curve = curve;
  m.userData.grow = k => { const n = Math.floor(Math.max(0, Math.min(1, k)) * total / 6) * 6; geo.setDrawRange(0, n); m.visible = n > 0; };
  return m;
}

// Car on a slope: outer group yaw, inner pitch
export function slopeCar(kit, parent, color) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); parent.add(g);
  kit.car(inner, [0, 0, 0], color, 0);
  for (const s of [1, -1]) kit.box(inner, [0.25, 0.2, 0.18], 0x333333, [0.9, 1.0, s * 1.0]);   // side mirrors
  g.userData.inner = inner; return g;
}

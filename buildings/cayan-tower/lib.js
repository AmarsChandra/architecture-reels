// Cayan Tower helpers: follow-camera shots (copied from pinnacle-duxton/lib.js), instanced boxes,
// a "keep the target at a fixed screen spot" camera, a rounded floor-plate geometry and a perforated texture.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// Instanced boxes with per-instance colour: list of {p:[x,y,z] (centre), s:[w,h,d], c:hex, ry?}
const unit = new THREE.BoxGeometry(1, 1, 1);
export function instBoxes(parent, kit, list, opts = {}) {
  const m = new THREE.InstancedMesh(unit, kit.mat(0xffffff, { unique: true, roughness: opts.roughness ?? 0.88 }), list.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => {
    o.position.set(...b.p); o.rotation.set(0, b.ry || 0, 0); o.scale.set(...b.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(b.c));
  });
  m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}

// Camera that keeps world point `target` at screen spot (nx, ny) in NDC (-1..1, y up), looking along yaw/pitch.
export function rayCam(target, yaw, pitch, nx, ny, dist, fov = 50) {
  const f = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const u = new THREE.Vector3().crossVectors(r, f);
  const k = Math.tan(fov * Math.PI / 360);
  const d = f.clone().addScaledVector(r, nx * k).addScaledVector(u, ny * k).normalize();
  const T = new THREE.Vector3(...target), pos = T.clone().addScaledVector(d, -dist);
  return { pos: pos.toArray(), look: pos.clone().addScaledVector(f, 10).toArray() };
}

// Rounded-square floor plate (side w, corner radius r), centred, base at y=0, height h.
export function plateGeo(w, r, h) {
  const s = new THREE.Shape(), a = w / 2;
  s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a);
  s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  return g;
}

// Perforated-metal texture (white with round holes) for alphaTest screens.
export function perfTexture(n = 14) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'destination-out';
  const st = 256 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.beginPath(); g.arc((i + 0.5 + (j % 2) * 0.5) * st, (j + 0.5) * st, st * 0.3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

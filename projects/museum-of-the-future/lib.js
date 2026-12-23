// Museum of the Future helpers: follow-camera shots, merged rod geometry, torus points, calligraphy canvas.
import * as THREE from 'three';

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

// One BufferGeometry holding many thin rods [[A,B],...] (A,B = Vector3)
export function rodsGeo(list, radius) {
  const tpl = new THREE.CylinderGeometry(radius, radius, 1, 5, 1, true); tpl.translate(0, 0.5, 0);
  const tp = tpl.attributes.position, tn = tpl.attributes.normal, ti = tpl.index.array;
  const pos = [], nor = [], idx = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [A, B] of list) {
    const d = B.clone().sub(A), len = d.length();
    q.setFromUnitVectors(up, d.normalize());
    m.compose(A, q, new THREE.Vector3(1, len, 1)); nm.getNormalMatrix(m);
    const o = pos.length / 3;
    for (let i = 0; i < tp.count; i++) {
      v.fromBufferAttribute(tp, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(tn, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
    }
    for (const k of ti) idx.push(o + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

// point on a torus in the xy-plane (axis z), same convention as THREE.TorusGeometry
export const torusPt = (R, r, u, v, s = 1) => new THREE.Vector3((R + r * s * Math.cos(v)) * Math.cos(u), (R + r * s * Math.cos(v)) * Math.sin(u), r * s * Math.sin(v));

// Calligraphy-like stroke list for a W x H canvas (seeded)
export function strokes(rng, W, H) {
  const out = [];
  for (let row = 0; row < 3; row++) {
    const y0 = H * (0.22 + row * 0.28);
    let x = 20 + rng() * 40;
    while (x < W - 60) {
      const w = 60 + rng() * 140, kind = rng();
      out.push({ x, y: y0 + (rng() - 0.5) * 30, w, kind, a: rng(), b: rng() });
      x += w + 18 + rng() * 40;
    }
  }
  return out.sort((p, q) => p.x - q.x);
}
export function drawStrokes(g, list, n, W, H, bg, fg, lw) {
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = fg; g.fillStyle = fg; g.lineCap = 'round'; g.lineWidth = lw;
  for (let i = 0; i < n && i < list.length; i++) {
    const s = list[i], h = 46;
    g.beginPath();
    if (s.kind < 0.4) { g.moveTo(s.x, s.y + h * 0.4); g.bezierCurveTo(s.x + s.w * 0.3, s.y + h * (0.9 + s.a), s.x + s.w * 0.7, s.y - h * 0.2, s.x + s.w, s.y + h * 0.3); g.moveTo(s.x + s.w * 0.6, s.y - h * 0.9); g.lineTo(s.x + s.w * 0.62, s.y + h * 0.1); }
    else if (s.kind < 0.75) { g.moveTo(s.x, s.y); g.quadraticCurveTo(s.x + s.w * 0.5, s.y + h * (1 + s.b), s.x + s.w, s.y - h * 0.6); g.moveTo(s.x + s.w * 0.2, s.y - h); g.lineTo(s.x + s.w * 0.25, s.y + h * 0.2); }
    else { g.moveTo(s.x, s.y + h * 0.5); g.lineTo(s.x + s.w, s.y + h * 0.5); g.moveTo(s.x + s.w * 0.15, s.y + h * 0.5); g.lineTo(s.x + s.w * 0.1, s.y - h); g.moveTo(s.x + s.w * 0.55, s.y + h * 0.5); g.quadraticCurveTo(s.x + s.w * 0.75, s.y - h * 1.2, s.x + s.w * 0.9, s.y - h * 0.3); }
    g.stroke();
    if (s.a > 0.5) { g.beginPath(); g.arc(s.x + s.w * 0.4, s.y + h * 1.25, lw * 0.6, 0, Math.PI * 2); g.fill(); }
  }
}

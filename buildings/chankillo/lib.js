// Chankillo helpers: post-camera hook, screen-pinned overlays, instanced meshes, terrain, rocks, live labels.
// (inst / liveLabel adapted from stonehenge/lib.js; screen pinning is new.)
import * as THREE from 'three';

// Run fns(t, cam) right after the Director has placed the camera (before main.js keeps overlays in frame).
export function withPost(dir, fns) {
  const base = dir.apply.bind(dir);
  dir.apply = t => { const i = base(t); dir.cam.updateMatrixWorld(); fns.forEach(f => f(t, dir.cam, i)); return i; };
  return dir;
}

// Pin an overlay sprite to the screen. nx = horizontal centre in NDC (-1..1), ny = vertical centre in NDC,
// hFrac = sprite height as a fraction of frame height, k = pop scale. Depth d in front of the camera.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function pin(s, cam, nx, ny, hFrac, k = 1, d = 8) {
  if (!s.userData.aspect) s.userData.aspect = s.scale.x / s.scale.y;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const hW = hFrac * 2 * d * th * Math.max(0.001, k), wW = hW * s.userData.aspect;
  const hN = hW / (d * th), wN = wW / (d * th);
  const ax = nx + (s.center.x - 0.5) * wN, ay = ny + (s.center.y - 0.5) * hN;
  s.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, ax * d * th).addScaledVector(_u, ay * d * th);
  s.scale.set(wW, hW, 1); s.visible = k > 0.001;
  s.userData.baseScale = s.scale.clone();
  return { wN, hN };
}
// NDC x of a world point (clamped so a sprite of NDC width wN stays in frame)
const _p = new THREE.Vector3();
export function screenX(cam, p, wN = 0, lim = 0.86) {
  _p.set(...p).project(cam);
  const m = lim - wN / 2; return Math.max(-m, Math.min(m, _p.x));
}

// instanced meshes: list of {p:[x,y,z], s:[w,h,d], r?:rotY, c?:color}
export function inst(parent, material, list, geo, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c !== undefined) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// lumpy low-poly rock (unit size, base near y=0)
export function rockGeo(r) {
  const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, 0.75 + r() * 0.5);
    const f = seen.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.7, p.getZ(i) * f);
  }
  g.translate(0, 0.35, 0); g.computeVertexNormals(); return g;
}

// faceted heightfield terrain with per-face colours. H(x,z) height, C(x,z,y,slope) -> THREE.Color
export function terrain(parent, size, seg, H, C) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const q = ng.attributes.position, n = ng.attributes.normal, cols = new Float32Array(q.count * 3), c = new THREE.Color();
  for (let f = 0; f < q.count; f += 3) {
    const x = (q.getX(f) + q.getX(f + 1) + q.getX(f + 2)) / 3, z = (q.getZ(f) + q.getZ(f + 1) + q.getZ(f + 2)) / 3, y = (q.getY(f) + q.getY(f + 1) + q.getY(f + 2)) / 3;
    C(x, z, y, 1 - n.getY(f), c);
    for (let k = 0; k < 3; k++) { cols[(f + k) * 3] = c.r; cols[(f + k) * 3 + 1] = c.g; cols[(f + k) * 3 + 2] = c.b; }
  }
  ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; parent.add(m); return m;
}

// text sprite whose text can change (counters, dates)
export function liveLabel(parent, worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// soft radial glow texture (sun halo)
export function glowTex(inner = 'rgba(255,240,200,1)', outer = 'rgba(255,180,90,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.35, 'rgba(255,215,140,0.55)'); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

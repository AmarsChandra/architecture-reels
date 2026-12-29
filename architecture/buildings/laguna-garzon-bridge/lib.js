// Laguna Garzón Bridge helpers: follow shots, camera-locked HUD, aimAt, ring sectors, textures, small props
// (adapted from earlier project helpers; copied, not imported).
import * as THREE from 'three';

// ---- world constants (metres) ----
export const R = 51.5;          // ring centre-line radius (51.5 m -> 103 m across)
export const DH = 5.0;          // deck top above the water
export const RW = 3.4;          // half width of the carriageway (one lane + shoulders)
export const WK = 2.0;          // walkway width (inner and outer)
export const FORK = 0.42;       // angle off the x axis where the forks meet the ring
export const XE = R + 26;       // where the approach road splits (|x|)
export const SHORE = 150;       // |x| of the shorelines

const shadow = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], ry?, c?}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays).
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
    post(t, dir.cam, i);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame WIDTH (+oy = up)
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// look target so that `target` lands at square-NDC (ox, oy) when seen from `pos` (fov 50)
const tmpCam = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
export function aimAt(pos, target, ox, oy) {
  const T = new THREE.Vector3(...target), L = T.clone();
  for (let it = 0; it < 6; it++) {
    tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.updateProjectionMatrix();
    const p = T.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(25));
    const rgt = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 1);
    L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
  }
  return [L.x, L.y, L.z];
}

// annulus sector (angles a0..a1), y from yb to yt. Angle a -> (cos a * r, y, -sin a * r)
export function sector(r0, r1, a0, a1, yb, yt, material, n = 8) {
  const sh = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; if (i === 0) sh.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); else sh.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; sh.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: yt - yb, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, yb, 0);
  return shadow(new THREE.Mesh(geo, material));
}
export const ringPt = (r, a, y = 0) => new THREE.Vector3(Math.cos(a) * r, y, -Math.sin(a) * r);

// set a unit-height cylinder (made by lineRod) to run from A to B
export function lineRod(material, radius = 0.01) {
  const geo = new THREE.CylinderGeometry(radius, radius, 1, 5); geo.translate(0, 0.5, 0);
  return new THREE.Mesh(geo, material);
}
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setLine(m, A, B) {
  _d.copy(B).sub(A); const L = Math.max(1e-4, _d.length());
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / L)); m.scale.set(1, L, 1);
}

// position along a polyline of Vector3 at distance s (clamped); returns {p, ang}
export function polyAt(pts, lens, s) {
  let d = Math.max(0, s);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) { const k = lens[i] ? Math.min(1, d / lens[i]) : 0; const a = pts[i], b = pts[i + 1]; return { p: a.clone().lerp(b, k), ang: Math.atan2(-(b.z - a.z), b.x - a.x) }; }
    d -= lens[i];
  }
  return { p: pts[pts.length - 1].clone(), ang: 0 };
}
export const polyLens = pts => pts.slice(1).map((p, i) => p.distanceTo(pts[i]));

// ---- textures ----
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// lagoon water: blue with bright ripple dashes and darker troughs
export function waterTexture(seed = 3) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5ea9c9'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 700; k++) { g.fillStyle = r() < 0.5 ? 'rgba(45,115,155,0.28)' : 'rgba(150,210,232,0.32)'; const x = r() * w, y = r() * h; g.beginPath(); g.ellipse(x, y, 6 + r() * 14, 3 + r() * 5, 0, 0, 6.283); g.fill(); }
    for (let k = 0; k < 120; k++) { g.fillStyle = 'rgba(245,252,255,0.6)'; const x = r() * w, y = r() * h; g.fillRect(x, y, 5 + r() * 10, 2); }
  });
}
export function sandTexture(seed = 5) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e8d8b4'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(190,165,120,0.35)' : 'rgba(255,248,230,0.45)'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 3); }
  });
}
export function grassTexture(seed = 9) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9cbf6e'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) { g.fillStyle = r() < 0.5 ? 'rgba(70,120,50,0.45)' : 'rgba(200,220,130,0.45)'; g.fillRect(r() * w, r() * h, 2, 4 + r() * 6); }
  });
}
export function asphaltTexture() {
  return canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#4e545b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f1ea'; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 2, y, 4, 32);
    g.fillRect(2, 0, 3, h); g.fillRect(w - 5, 0, 3, h);
  });
}

// egret: white wading bird ~0.9 m tall, facing +x
export function egret(kit, parent) {
  const g = new THREE.Group(), white = kit.mat(0xf8f8f4), leg = kit.mat(0x2a2a2a), bill = kit.mat(0xf2b632);
  const b = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), white)); b.scale.set(1.5, 0.8, 0.8); b.position.y = 0.6; g.add(b);
  const n = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.4, 6), white)); n.position.set(0.22, 0.85, 0); n.rotation.z = -0.35; g.add(n);
  const h = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), white)); h.position.set(0.3, 1.05, 0); g.add(h);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.2, 6), bill); bk.rotation.z = -Math.PI / 2; bk.position.set(0.44, 1.04, 0); g.add(bk);
  for (const z of [0.05, -0.05]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), leg); l.position.set(0, 0.25, z); g.add(l); }
  parent.add(g); return g;
}

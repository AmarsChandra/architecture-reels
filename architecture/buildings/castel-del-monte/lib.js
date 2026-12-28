// Castel del Monte helpers: follow shots, camera-locked HUD, aimAt (adapted from melnikov-house),
// octagon geometry helpers and canvas textures (limestone ashlar, coral breccia, marble, fields, rock).
import * as THREE from 'three';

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
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// look target so that `target` lands at NDC (ox, oy) of a square fov-50 view from `pos`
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

// ---------- octagon helpers (world x/z; flat sides face +x, +z, ... ; vertices at 22.5° + 45°k) ----------
const C8 = Math.cos(Math.PI / 8);
export const octR = a => a / C8;                     // apothem -> vertex radius
// 8 plan points [x, z]; sq = 0 octagon, 1 square with the same apothem (pairs of vertices merge at the corners)
export function octPts(a, sq = 0) {
  const out = [];
  for (let i = 0; i < 8; i++) {
    const th = Math.PI / 8 + i * Math.PI / 4, R = a / C8;
    const ox = R * Math.cos(th), oz = R * Math.sin(th);
    const sx = a * Math.sign(Math.cos(th)), sz = a * Math.sign(Math.sin(th));
    out.push([ox + (sx - ox) * sq, oz + (sz - oz) * sq]);
  }
  return out;
}
const shapeOf = pts => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; };
// vertical prism ring from y0 to y0+h (outer pts, optional inner pts as hole). UVs in metres/uvS.
export function ringGeo(outer, inner, h, y0 = 0, uvS = 4) {
  const s = shapeOf(outer);
  if (inner) { const hp = new THREE.Path(); [...inner].reverse().forEach(([x, z], i) => (i ? hp.lineTo(x, -z) : hp.moveTo(x, -z))); hp.closePath(); s.holes.push(hp); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, steps: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  // planar-ish uv: walls get (horizontal run, y), caps get (x, z)
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = Math.abs(n.getY(i));
    if (ny > 0.5) uv.setXY(i, x / uvS, z / uvS);
    else { const nx = n.getX(i), nz = n.getZ(i); uv.setXY(i, (x * -nz + z * nx) / uvS, y / uvS); }
  }
  uv.needsUpdate = true;
  return g;
}
// flat polygon (y-up) from plan points
export function polyGeo(pts, y = 0) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
// octagonal prism (tower) aligned with the main plan; apothem a, height h, base y0
export function octPrism(a, h, y0 = 0, open = false) {
  const g = new THREE.CylinderGeometry(a / C8, a / C8, h, 8, 1, open, Math.PI / 8);
  g.translate(0, y0 + h / 2, 0); return g;
}

// ---------- textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const R0 = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);
// pale limestone ashlar: 8 courses per tile (tile = 4 m -> 0.5 m courses)
export function limestoneTexture(rx = 1, ry = 1, base = [226, 214, 188]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(11);
  g.fillStyle = `rgb(${base[0] - 40},${base[1] - 40},${base[2] - 40})`; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    let x = -R() * 40;
    while (x < 256) {
      const w = 40 + R() * 50, v = (R() - 0.5) * 22;
      g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.8 | 0})`; g.fillRect(x + 1.5, r * 32 + 1.5, w - 3, 29);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 1.5, r * 32 + 1.5, w - 3, 3);
      x += w;
    }
  }
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '150,130,100' : '255,250,235'},0.18)`; g.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 3); }
  return mkTex(c, rx, ry);
}
// coral breccia: pink-red ground with angular pale and dark clasts
export function brecciaTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(29);
  g.fillStyle = '#c9786a'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 260; k++) {
    const x = R() * 256, y = R() * 256, s = 3 + R() * 14, n = 3 + (R() * 3 | 0);
    const cols = ['#e7b3a3', '#a8524a', '#f0d2c2', '#8e3f3a', '#d99484'];
    g.fillStyle = cols[(R() * cols.length) | 0]; g.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R(); const rr = s * (0.6 + R() * 0.5); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }
  return mkTex(c, rx, ry);
}
// white marble with grey veins
export function marbleTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(37);
  g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 256, 256);
  g.lineCap = 'round';
  for (let k = 0; k < 14; k++) {
    g.strokeStyle = `rgba(120,120,130,${0.15 + R() * 0.3})`; g.lineWidth = 0.8 + R() * 2.2;
    let x = R() * 256, y = 0; g.beginPath(); g.moveTo(x, y);
    while (y < 256) { x += (R() - 0.5) * 30; y += 10 + R() * 20; g.lineTo(x, y); }
    g.stroke();
  }
  return mkTex(c, rx, ry);
}
// patchwork of fields with dry-stone wall lines
export function fieldTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'), R = R0(5);
  const cols = ['#a7b26a', '#c9b97a', '#8fa35e', '#b9a565', '#9aac70', '#d1c28a', '#7f9656'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = cols[(R() * cols.length) | 0]; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = 'rgba(235,228,210,0.85)'; g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
  for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '90,100,60' : '230,220,170'},0.25)`; g.fillRect(R() * 512, R() * 512, 2, 2); }
  return mkTex(c, rx, ry);
}
// dry grass/limestone scrub for the hill
export function scrubTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(17);
  g.fillStyle = '#b4ad7c'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 900; k++) { const v = R(); g.fillStyle = v < 0.3 ? 'rgba(120,130,80,0.5)' : v < 0.6 ? 'rgba(220,210,170,0.5)' : 'rgba(150,140,100,0.5)'; g.fillRect(R() * 256, R() * 256, 2 + R() * 5, 2 + R() * 4); }
  return mkTex(c, rx, ry);
}
// rough rock (cistern walls)
export function rockTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = R0(23);
  g.fillStyle = '#8a7b66'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 300; k++) { const v = 100 + R() * 70 | 0; g.fillStyle = `rgba(${v},${v - 10},${v - 25},0.6)`; g.fillRect(R() * 128, R() * 128, 3 + R() * 8, 2 + R() * 6); }
  return mkTex(c, rx, ry);
}

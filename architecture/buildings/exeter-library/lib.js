// Exeter Library helpers. instBoxes / instGeo / withFollow / placeHud / local / headPivot copied from
// stuttgart-city-library/lib.js (copied, not imported). Shape helpers below are new.
import * as THREE from 'three';

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?: rotY, q?: Quaternion} ----------
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); if (o.q) d.quaternion.copy(o.q); else d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced arbitrary geometry
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- follow shots + post-camera hooks ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// ---------- HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy in logical
// units where +-1.78 is the top/bottom edge of the 9:16 frame. frac = height as a fraction of frame width ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- people with coloured clothes ----------
export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  p.children[0].material = kit.mat(color);
  return p;
}
// ---------- the Gus head pivot (head, beak, eyes swing together) ----------
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}


// ---------- octagon (square with cut corners) outline, optional square hole; extruded as a horizontal slab ----------
export function octShape(h, c) {
  const s = new THREE.Shape();
  const P = [[h - c, h], [h, h - c], [h, -(h - c)], [h - c, -h], [-(h - c), -h], [-h, -(h - c)], [-h, h - c], [-(h - c), h]];
  s.moveTo(...P[0]); P.slice(1).forEach(p => s.lineTo(...p)); s.closePath(); return s;
}
export function sqShape(h) { const s = new THREE.Shape(); s.moveTo(-h, -h); s.lineTo(h, -h); s.lineTo(h, h); s.lineTo(-h, h); s.closePath(); return s; }
export function sqHole(h) { const p = new THREE.Path(); p.moveTo(-h, -h); p.lineTo(-h, h); p.lineTo(h, h); p.lineTo(h, -h); p.closePath(); return p; }
export function slab(parent, shape, y, th, material) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y; m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}
// canvas texture of coloured book spines on shelves (rows rows), tiles horizontally
export function spineTexture(cols, rows = 4, seed = 5) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e9e4da'; g.fillRect(0, 0, 512, 256);
  const rh = 256 / rows;
  for (let k = 0; k < rows; k++) {
    g.fillStyle = '#3b2a20'; g.fillRect(0, k * rh, 512, rh);
    for (let x = 2; x < 510;) { const w = 7 + r() * 12, h = rh * (0.62 + r() * 0.3);
      g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, (k + 1) * rh - 6 - h, w - 1.5, h);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 2, (k + 1) * rh - 6 - h * 0.7, w * 0.4, 2);
      x += w; }
    g.fillStyle = '#c9b89c'; g.fillRect(0, (k + 1) * rh - 6, 512, 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// box geometry whose uv.x is scaled so a texture tiles every `tile` metres along x
export function tiledBox(w, h, d, tile) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / tile);
  return g;
}

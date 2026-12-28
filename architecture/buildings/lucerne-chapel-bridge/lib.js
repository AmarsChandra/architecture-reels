// Chapel Bridge helpers. withFollow / placeHud / checkLabels / inst / setInst copied from glenfinnan-viaduct/lib.js.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look}; plus post-apply hooks (run after the camera is placed) ----------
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
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- HUD: keep an overlay sprite at a fixed screen spot. Units: sx = 1 at the right frame edge,
// sy in the same units (so the top edge of a 9:16 frame is sy = 16/9). frac = height as a fraction of frame WIDTH.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}
// world point -> the same screen units as placeHud (camera must be placed and its matrices updated)
const _p = new THREE.Vector3();
export function screenOf(w, cam) {
  _p.copy(w).applyMatrix4(cam.matrixWorldInverse);
  const d = -_p.z, th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  return { sx: _p.x / (d * th), sy: _p.y / (d * th), d };
}
export const SY = f => (1 - 2 * f) * 16 / 9;   // frame fraction from the top -> sy

// Debug: report overlay sprites that enter the caption band (42-58% of frame height) or overlap each other.
export function checkLabels(scene, camera, update, director, t0, t1, step = 0.2) {
  const issues = new Map(), add = (k, t) => { if (!issues.has(k)) issues.set(k, []); issues.get(k).push(Math.round(t * 10) / 10); };
  const v = new THREE.Vector3(), f = new THREE.Vector3(), sc = new THREE.Vector3();
  const ASP = 9 / 16;
  for (let t = t0; t < t1; t += step) {
    update(t); director.apply(t); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    camera.getWorldDirection(f);
    const boxes = [];
    const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      const name = o.name || '?';
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const q = screenOf(wp, camera); if (q.d <= camera.near) { add(`behind:${name}`, t); return; }
      sc.setFromMatrixScale(o.matrixWorld);
      const hN = sc.y / (q.d * th), wN = sc.x / (q.d * th);
      // convert to real NDC (x: /1, y: / (16/9))
      const b = (q.sy - o.center.y * hN) * ASP, tp = (q.sy + (1 - o.center.y) * hN) * ASP, l = q.sx - o.center.x * wN, rr = q.sx + (1 - o.center.x) * wN;
      if (rr < -1 || l > 1 || tp < -1 || b > 1) { add(`offscreen:${name}`, t); return; }
      if (tp > 1 || b < -1 || l < -1 || rr > 1) add(`edge:${name}`, t);
      if (b < 0.1 && tp > -0.1) add(`band:${name}`, t);
      boxes.push({ name, b, tp, l, rr, h: hN * ASP });
    });
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = boxes[i], B = boxes[j];
      const xo = A.l < B.rr && B.l < A.rr, gap = Math.max(A.b - B.tp, B.b - A.tp);
      if (xo && gap < Math.min(A.h, B.h)) add(`gap:${A.name}/${B.name}`, t);
    }
  }
  for (const [k, ts] of issues) console.error(`LABELCHECK ${k} at ${ts[0]}..${ts[ts.length - 1]} (${ts.length} samples)`);
  if (!issues.size) console.error('LABELCHECK ok');
}

// ---------- instanced meshes: list of {p, s, r?, rx?, rz?, c?} ----------
const _o = new THREE.Object3D();
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const c = new THREE.Color();
  list.forEach((o, i) => {
    _o.position.set(...o.p); _o.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    if (o.c != null) m.setColorAt(i, c.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function setInst(m, i, p, s, r = 0, rx = 0, rz = 0) {
  _o.position.set(p[0], p[1], p[2]); _o.rotation.set(rx, r, rz); _o.scale.set(s[0], s[1], s[2]); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
}

// ---------- canvas textures ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { c, g }; return t;
}
// stripes (planks / tile rows); horizontal = rows across v
export function stripeTex(base, line, n, horizontal = true, w = 128, h = 128) {
  const t = canvasTex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = line;
    for (let i = 0; i < n; i++) { const p = Math.floor(i * (horizontal ? h : w) / n); if (horizontal) g.fillRect(0, p, w, Math.max(2, h / n * 0.18)); else g.fillRect(p, 0, Math.max(2, w / n * 0.14), h); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// triangle geometry in the local YZ plane (faces +x), base from z=-hw..hw at y0, apex at y1; uv 0..1 over the bounding box
export function triGeo(hw, y0, y1) {
  const g = new THREE.BufferGeometry();
  const pos = [0, y0, hw, 0, y0, -hw, 0, y1, 0];
  const uv = [0, 0, 1, 0, 0.5, 1];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

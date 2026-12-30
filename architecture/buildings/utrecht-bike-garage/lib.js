// Utrecht bike garage helpers. canvasTex / rnd / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot
// follow the patterns of earlier project libs (copied, not imported). The bike geometry builder and merge are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function uvBox(w, h, d, tw = 2.4, th = 1.2) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
  return geo;
}
export function meshBox(parent, geo, material, [x, y, z], cast = true) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot (a shot may tilt it)
// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot (a shot may tilt it)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, up } = s.fn(t, u);
      if (up) dir.cam.up.set(...up);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy where +-1.78 is the top/bottom edge.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 3) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// the Gus head pivot (head, beak, eyes move together)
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


// merge simple geometries (non-indexed) into one, keeping position + normal
export function mergeGeos(list) {
  const pos = [], nrm = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return out;
}
const bx = (w, h, d, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
const tube = (ax, ay, bx2, by, r, z = 0) => { const L = Math.hypot(bx2 - ax, by - ay); const g = new THREE.BoxGeometry(L, r, r); g.rotateZ(Math.atan2(by - ay, bx2 - ax)); g.translate((ax + bx2) / 2, (ay + by) / 2, z); return g; };
// a generic bike, length along x (front wheel at +x), ground at y=0, ~1.75 m long, ~1.05 m tall
export const WR = 0.34, WX = 0.55;
export function wheelGeo(seg = 10) { const g = new THREE.TorusGeometry(WR, 0.045, 4, seg); return g; }
export function bikeWheelsGeo() {
  const a = wheelGeo(); a.translate(WX, WR, 0); const b = wheelGeo(); b.translate(-WX, WR, 0);
  // hubs/spokes hint
  const s1 = bx(0.04, WR * 2, 0.02, WX, WR, 0), s2 = bx(0.04, WR * 2, 0.02, -WX, WR, 0);
  return mergeGeos([a, b, s1, s2]);
}
export function bikeFrameGeo() {
  const BB = [0.0, 0.32], SEAT = [-0.18, 0.86], HEAD = [0.42, 0.84];
  const L = [
    tube(BB[0], BB[1], SEAT[0], SEAT[1], 0.05),           // seat tube
    tube(BB[0], BB[1], HEAD[0], HEAD[1] - 0.12, 0.055),   // down tube
    tube(SEAT[0], SEAT[1] - 0.06, HEAD[0], HEAD[1] - 0.04, 0.045), // top tube
    tube(BB[0], BB[1], -WX, WR, 0.035, 0.06), tube(BB[0], BB[1], -WX, WR, 0.035, -0.06), // chainstays
    tube(SEAT[0], SEAT[1] - 0.06, -WX, WR, 0.03, 0.06), tube(SEAT[0], SEAT[1] - 0.06, -WX, WR, 0.03, -0.06),
    tube(HEAD[0], HEAD[1], WX, WR, 0.04, 0.06), tube(HEAD[0], HEAD[1], WX, WR, 0.04, -0.06), // fork
    tube(HEAD[0], HEAD[1] - 0.05, HEAD[0] - 0.06, HEAD[1] + 0.2, 0.05),   // stem
    bx(0.07, 0.05, 0.62, HEAD[0] - 0.08, HEAD[1] + 0.21, 0),              // handlebar
    bx(0.28, 0.07, 0.15, SEAT[0] - 0.04, SEAT[1] + 0.05, 0),              // saddle
    bx(0.5, 0.03, 0.22, -0.5, 0.72, 0),                                  // rear carrier
    bx(0.6, 0.03, 0.12, -0.55, 0.62, 0), bx(0.5, 0.03, 0.12, 0.6, 0.6, 0), // mudguards
  ];
  return mergeGeos(L);
}

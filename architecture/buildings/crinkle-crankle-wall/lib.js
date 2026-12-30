// Crinkle crankle wall helpers. canvasTex / rnd / speckTex / instYXZ / withFollow / placeHud / headPivot / brickTex / boxUV
// copied from earlier project libs (not imported). makeRibbon is new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
// speckled surface (grass, sand, granite), low contrast
export function speckTex(seed, base, n = 1400, a = 0.1, size = 256) {
  const r = rnd(seed);
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
  });
}

// instanced boxes, Euler order YXZ (yaw first, then tilt): list of {p:[x,y,z], s:[w,h,d], ry?, rx?, c?}
export function instYXZ(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color(); d.rotation.order = 'YXZ';
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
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

// brick courses, low contrast (white-ish base, tinted by material colour)
export function brickTex(seed = 4, wash = 0.55) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(170,165,158)'; g.fillRect(0, 0, w, h);
    const bh = 16, bw = 42;
    for (let row = 0; row * bh < h; row++) {
      const off = (row % 2) * bw / 2;
      for (let x = -bw; x < w + bw; x += bw) {
        const v = 215 + Math.floor(r() * 40);
        g.fillStyle = `rgb(${v},${v - 6},${v - 12})`; g.fillRect(x + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
      }
    }
    g.fillStyle = `rgba(240,236,230,${wash})`; g.fillRect(0, 0, w, h);
  });
}
// world-ish box-projected UVs (tile = metres per texture repeat), off = where the mesh will sit
export function boxUV(geo, tile, off = [0, 0, 0]) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + off[0], y = p.getY(i) + off[1], z = p.getZ(i) + off[2], ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, z / tile, y / tile); else if (ay >= az) uv.setXY(i, x / tile, z / tile); else uv.setXY(i, x / tile, y / tile);
  }
  uv.needsUpdate = true; return geo;
}

// A wall ribbon along a path in plan. path(u) -> [x, z] for u in 0..1. N segments. Strips: front, back, top, two end caps.
// UVs are arc-length based (tile = metres per texture repeat) so brick courses stay even along curves.
export function makeRibbon(material, N, tile = 1.8) {
  const nv = (N + 1) * 6 + 8;
  const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (let s = 0; s < 3; s++) for (let i = 0; i < N; i++) {
    const a = s * 2 * (N + 1) + i * 2, b = a + 2;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const c0 = (N + 1) * 6;
  for (const c of [c0, c0 + 4]) idx.push(c, c + 1, c + 2, c, c + 2, c + 3);
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const P = [], Nn = [];
  for (let i = 0; i <= N; i++) { P.push([0, 0]); Nn.push([0, 0]); }
  // update(path, th, h, y0=0)
  mesh.userData.update = (path, th, h, y0 = 0) => {
    for (let i = 0; i <= N; i++) { const p = path(i / N); P[i][0] = p[0]; P[i][1] = p[1]; }
    let arc = 0;
    for (let i = 0; i <= N; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      Nn[i][0] = -tz; Nn[i][1] = tx;
      if (i > 0) arc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const fx = P[i][0] + Nn[i][0] * th / 2, fz = P[i][1] + Nn[i][1] * th / 2, bx = P[i][0] - Nn[i][0] * th / 2, bz = P[i][1] - Nn[i][1] * th / 2;
      const put = (k, x, y, z, u, v) => { pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = u; uv[k * 2 + 1] = v; };
      const f = i * 2, bk = 2 * (N + 1) + i * 2, tp = 4 * (N + 1) + i * 2, U = arc / tile;
      put(f, fx, y0, fz, U, y0 / tile); put(f + 1, fx, y0 + h, fz, U, (y0 + h) / tile);
      put(bk, bx, y0, bz, U, y0 / tile); put(bk + 1, bx, y0 + h, bz, U, (y0 + h) / tile);
      put(tp, fx, y0 + h, fz, U, 0); put(tp + 1, bx, y0 + h, bz, U, th / tile);
    }
    const cap = (c, i) => {
      const fx = P[i][0] + Nn[i][0] * th / 2, fz = P[i][1] + Nn[i][1] * th / 2, bx = P[i][0] - Nn[i][0] * th / 2, bz = P[i][1] - Nn[i][1] * th / 2;
      const q = [[fx, y0, fz, 0, y0 / tile], [fx, y0 + h, fz, 0, (y0 + h) / tile], [bx, y0 + h, bz, th / tile, (y0 + h) / tile], [bx, y0, bz, th / tile, y0 / tile]];
      q.forEach((v, k) => { pos[(c + k) * 3] = v[0]; pos[(c + k) * 3 + 1] = v[1]; pos[(c + k) * 3 + 2] = v[2]; uv[(c + k) * 2] = v[3]; uv[(c + k) * 2 + 1] = v[4]; });
    };
    cap(c0, 0); cap(c0 + 4, N);
    geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    return arc;
  };
  return mesh;
}

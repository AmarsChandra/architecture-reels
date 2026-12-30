// Pearl River Tower helpers. canvasTex / rnd / lakeTex / concreteTex / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot / setRod
// copied from earlier project libs (not imported). loftGeo (the curved tower pieces) is new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function lakeTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5b8fa6'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 130; n++) {
      const x = r() * w, y = r() * h, l = 18 + r() * 50;
      g.strokeStyle = r() > 0.45 ? `rgba(220,240,250,${0.3 + r() * 0.4})` : `rgba(30,70,95,${0.3 + r() * 0.3})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 5, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
// glulam: lamella stripes running along v (length), across u
// planks / logs (end grain darker)
// CLT panel: crossing layers visible as a board grid
// one storey of facade: vertical timber cladding boards + two windows per tile
export function concreteTex(seed = 4, base = 200) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base},${base - 2},${base - 6})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1600; n++) { const k = r(); g.fillStyle = k > 0.5 ? 'rgba(80,80,80,0.12)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
  });
}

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

// point a unit-height rod (geometry translated so base is at y=0) from A to B; keeps the rod's own x/z thickness
const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(m.userData.r ?? 1, len * k, m.userData.r2 ?? m.userData.r ?? 1);
}

// Lofted solid between x = xa..xb: front edge z = zf(x, y) (negative), back edge z = zb(x, y), from y0 to y1.
// Non-indexed (flat facets). Group 0 = sides (u = perimeter metres / uvW, v = y / uvH), group 1 = top/bottom caps.
export function loftGeo(xa, xb, y0, y1, ny, nx, zf, zb, uvW = 8, uvH = 4.2) {
  const pos = [], uv = [];
  const ring = y => { const p = []; for (let i = 0; i <= nx; i++) { const x = xa + (xb - xa) * i / nx; p.push([x, zf(x, y)]); } for (let i = nx; i >= 0; i--) { const x = xa + (xb - xa) * i / nx; p.push([x, zb(x, y)]); } return p; };
  const rings = []; for (let j = 0; j <= ny; j++) { const y = y0 + (y1 - y0) * j / ny; rings.push({ y, p: ring(y) }); }
  const n = rings[0].p.length;
  for (let j = 0; j < ny; j++) {
    const A = rings[j], B = rings[j + 1]; let u = 0;
    for (let i = 0; i < n; i++) {
      const i2 = (i + 1) % n, a0 = A.p[i], a1 = A.p[i2], b0 = B.p[i], b1 = B.p[i2];
      const du = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) / uvW;
      const q = [[a0[0], A.y, a0[1], u, A.y / uvH], [a1[0], A.y, a1[1], u + du, A.y / uvH], [b1[0], B.y, b1[1], u + du, B.y / uvH], [b0[0], B.y, b0[1], u, B.y / uvH]];
      for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k][0], q[k][1], q[k][2]); uv.push(q[k][3], q[k][4]); }
      u += du;
    }
  }
  const sideCount = pos.length / 3;
  for (const [R, up] of [[rings[0], false], [rings[ny], true]]) {
    let cx = 0, cz = 0; R.p.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const a = R.p[i], b = R.p[(i + 1) % n];
      const tri = up ? [[cx, cz], b, a] : [[cx, cz], a, b];
      for (const p of tri) { pos.push(p[0], R.y, p[1]); uv.push(p[0] / 6, p[1] / 6); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.addGroup(0, sideCount, 0); g.addGroup(sideCount, pos.length / 3 - sideCount, 1);
  g.computeVertexNormals(); return g;
}

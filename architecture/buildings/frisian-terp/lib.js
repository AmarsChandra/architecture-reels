// Frisian terp helpers. canvasTex / rnd / lakeTex / speckTex / instYXZ / withFollow / placeHud / headPivot / thatchTex / setRod
// copied from earlier project libs (not imported). moundGeo / ribbonGeo / sectionGeo are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function lakeTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4f8aa0'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 120; n++) {
      const x = r() * w, y = r() * h, l = 18 + r() * 50;
      g.strokeStyle = r() > 0.45 ? `rgba(220,240,250,${0.25 + r() * 0.35})` : `rgba(30,70,95,${0.25 + r() * 0.3})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 5, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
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

// thatch: fine straw streaks, low contrast (white base, tinted by material colour)
export function thatchTex(seed = 3) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 900; n++) {
      const x = r() * w, y = r() * h, l = 10 + r() * 26;
      g.strokeStyle = r() > 0.5 ? `rgba(90,70,40,${0.07 + r() * 0.08})` : `rgba(255,250,235,${0.08 + r() * 0.1})`; g.lineWidth = 1 + r() * 2;
      for (const dx of [-w, 0, w]) { g.beginPath(); g.moveTo(x + dx, y); g.lineTo(x + dx + (r() - 0.5) * 4, y + l); g.stroke(); }
    }
  });
}
// point a unit-height rod (geometry translated so base is at y=0) from A to B; keeps the rod's own x/z thickness
const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(m.userData.r ?? 1, len * k, m.userData.r2 ?? m.userData.r ?? 1);
}


// smooth dwelling-mound profile: flat crown (radius rt, height h), cosine flank down to rb
export const profile = (h, rt, rb) => r => r <= rt ? h : r >= rb ? 0 : h * 0.5 * (1 + Math.cos(Math.PI * (r - rt) / (rb - rt)));

// radial mound mesh whose profile can be changed per frame: mesh.userData.set(h, rt, rb)
export function moundMesh(material, NR = 40, NA = 72) {
  const n = (NR + 2) * (NA + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i < NR + 1; i++) for (let a = 0; a < NA; a++) { const p = i * (NA + 1) + a, q = p + NA + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, material); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  let key = '';
  m.userData.set = (h, rt, rb) => {
    const k = `${h.toFixed(3)},${rt.toFixed(3)},${rb.toFixed(3)}`; if (k === key) return; key = k;
    const f = profile(h, rt, rb);
    for (let i = 0; i < NR + 2; i++) {
      const r = i <= NR ? rb * Math.pow(i / NR, 0.85) : rb * 1.03, y = i <= NR ? f(r) + 0.03 : -0.06;
      for (let a = 0; a <= NA; a++) {
        const th = a / NA * Math.PI * 2, x = r * Math.cos(th), z = r * Math.sin(th), p = i * (NA + 1) + a;
        pos[p * 3] = x; pos[p * 3 + 1] = y; pos[p * 3 + 2] = z; uv[p * 2] = x / 9; uv[p * 2 + 1] = z / 9;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  m.userData.set(0.01, 1, 2);
  return m;
}

// flat ribbon (creek) along a centripetal curve through [x, z] points, at height y
export function ribbonGeo(pts, width, y = 0.03, seg = 120) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
  const pos = [], uv = [], idx = [];
  let acc = 0, prev = null;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = c.getPointAt(u), tg = c.getTangentAt(u), nx = -tg.z, nz = tg.x, w = width * (0.75 + 0.25 * Math.sin(u * 17));
    if (prev) acc += p.distanceTo(prev); prev = p;
    pos.push(p.x + nx * w / 2, y, p.z + nz * w / 2, p.x - nx * w / 2, y, p.z - nz * w / 2); uv.push(0, acc / 8, 1, acc / 8);
    if (i < seg) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// vertical section of a mound profile f (base radius rb) cut by a plane at distance d from the axis.
// returned geometry lies in the local XY plane (x = along the cut, y = up), facing +z.
export function sectionGeo(f, rb, d, n = 48) {
  const sm = Math.sqrt(Math.max(0, rb * rb - d * d));
  const sh = new THREE.Shape(); sh.moveTo(-sm, 0);
  for (let i = 0; i <= n; i++) { const s = -sm + 2 * sm * i / n; sh.lineTo(s, Math.max(0.001, f(Math.hypot(d, s)))); }
  sh.lineTo(sm, 0); sh.lineTo(-sm, 0);
  return new THREE.ShapeGeometry(sh, 1);
}

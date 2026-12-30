// Kyoto machiya helpers (canvasTex/uvBox/meshBox/instBoxes/withFollow/placeHud/headPivot/setRod/segDist copied from kurilpa-bridge/lib.js, not imported);
// roof-tile, plaster, earth, tatami and moss textures and the gable roof geometry are new.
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
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], ry?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// follow shots + post-camera hooks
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


// point a unit-height rod (CylinderGeometry translated so base is at y=0) from A to B
const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(1, len * k, 1);
}
// distance from point P to segment AB
export function segDist(P, A, B) {
  const abx = B.x - A.x, aby = B.y - A.y, abz = B.z - A.z, l2 = abx * abx + aby * aby + abz * abz;
  let k = l2 > 0 ? ((P.x - A.x) * abx + (P.y - A.y) * aby + (P.z - A.z) * abz) / l2 : 0; k = Math.max(0, Math.min(1, k));
  const x = A.x + abx * k - P.x, y = A.y + aby * k - P.y, z = A.z + abz * k - P.z; return Math.sqrt(x * x + y * y + z * z);
}

// dark grey kawara roof tiles: rows of rounded tiles running down the slope (u across, v down the slope)
export function roofTex(seed = 3) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#4a4e54'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { const v = 70 + r() * 25 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 10})`; g.fillRect(x + 2, 0, 9, h); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 3, 0, 2, h); }
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(20,22,26,0.35)'; g.fillRect(0, y, w, 3); }
  });
}
// cream earth plaster
export function plasterTex(seed = 5, base = '#e8dcc2') {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 500; n++) { g.fillStyle = `rgba(${120 + r() * 60 | 0},${100 + r() * 40 | 0},${70 + r() * 30 | 0},${0.06 + r() * 0.1})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  });
}
// dark stained wood boards
export function woodTex(seed = 6, base = '#4a3222') {
  const r = rnd(seed);
  return canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 50; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '20,12,6' : '120,85,55'},${0.15 + r() * 0.25})`; g.fillRect(r() * w, 0, 1 + r() * 2, h); }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, 2, h); g.fillRect(32, 0, 2, h);
  });
}
// packed earth floor
export function earthTex(seed = 7) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#9a8466'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 900; n++) { const v = r(); g.fillStyle = `rgba(${v > 0.5 ? '70,55,40' : '190,170,140'},${0.15 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  });
}
// tatami: straw weave with dark borders (one tile = one mat 1 x 2)
export function tatamiTex(seed = 8) {
  const r = rnd(seed);
  return canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#c9c08a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(110,105,60,${0.1 + r() * 0.15})`; g.fillRect(0, y, w, 1); }
    g.fillStyle = '#3c4a3a'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h);
  });
}
// moss with pebbles
export function mossTex(seed = 9) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#5f8a3e'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1400; n++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(40,80,25,${0.3 + r() * 0.4})` : `rgba(140,180,80,${0.3 + r() * 0.4})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
// asphalt-ish street with stone kerb stripe
export function streetTex(seed = 10) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8d8a84'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1200; n++) { const v = r(); g.fillStyle = `rgba(${v > 0.5 ? '60,58,55' : '170,166,158'},${0.2 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
// gable roof: ridge along x, width w (x), from z=zf (front, low eave) to z=zb (back, low eave), eave height e, ridge height top
export function gableGeo(w, zf, zb, e, top) {
  const zm = (zf + zb) / 2, hw = w / 2;
  const P = [
    [-hw, e, zf], [hw, e, zf], [hw, top, zm], [-hw, top, zm],   // front slope
    [-hw, top, zm], [hw, top, zm], [hw, e, zb], [-hw, e, zb],   // back slope
  ];
  const pos = [], uv = [], idx = [];
  const sl = Math.hypot(top - e, (zb - zf) / 2);
  P.forEach((p, i) => { pos.push(...p); const q = i % 4; uv.push((q === 1 || q === 2 ? w : 0) / 2, (q < 2 ? 0 : sl) / 2); });
  idx.push(0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7);
  // gable end triangles + underside
  const base = pos.length / 3;
  pos.push(-hw, e, zf, -hw, top, zm, -hw, e, zb, hw, e, zf, hw, top, zm, hw, e, zb);
  uv.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  idx.push(base, base + 2, base + 1, base + 3, base + 4, base + 5);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Mirador helpers: box merging (copied from the-interlace/lib.js) and window grids.
import * as THREE from 'three';

// Merge a list of boxes [{s:[w,h,d], p:[x,y,z]}] (p = centre) into one geometry.
export function mergeBoxes(list) {
  const pos = [], nor = [];
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed(); g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

export function mesh(parent, geo, material, cast = true) {
  const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Window boxes on a face. axis: 'x' (face normal along x, at coordinate c) or 'z' or 'y'.
// u-range / v-range: the two in-plane axes (for 'x': u = z, v = y; for 'z': u = x, v = y; for 'y': u = x, v = z).
// skip(u, v) -> true to leave a hole.
export function faceGrid(out, axis, c, [u0, u1], [v0, v1], du, dv, [ww, wh], depth = 0.16, skip = null) {
  const nu = Math.max(1, Math.floor((u1 - u0) / du)), nv = Math.max(1, Math.floor((v1 - v0) / dv));
  const su = (u1 - u0) / nu, sv = (v1 - v0) / nv;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u = u0 + su * (i + 0.5), v = v0 + sv * (j + 0.5);
    if (skip && skip(u, v)) continue;
    if (axis === 'x') out.push({ s: [depth, wh, ww], p: [c, v, u] });
    else if (axis === 'z') out.push({ s: [ww, wh, depth], p: [u, v, c] });
    else out.push({ s: [ww, depth, wh], p: [u, c, v] });
  }
  return out;
}

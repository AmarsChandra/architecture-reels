// Peterhof fountains helpers. instBoxes / withFollow / placeHud / headPivot follow the pattern of
// zytglogge-bern/lib.js (copied, not imported). Jets, arcs, forest and the wedge are new.
import * as THREE from 'three';

export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// low-poly trees, instanced: list of {p:[x,y,z], s}
export function forest(parent, kit, list, crownMat, trunkMat) {
  const tr = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tr.translate(0, 0.8, 0);
  const cr = new THREE.IcosahedronGeometry(1.3, 0); cr.translate(0, 2.4, 0);
  const L = list.map(o => ({ p: o.p, s: [o.s, o.s * (o.sy || 1), o.s], r: o.r || 0 }));
  return [instGeo(parent, tr, trunkMat, L), instGeo(parent, cr, crownMat, L)];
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

export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  p.children[0].material = kit.mat(color);
  return p;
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

// wedge (triangular prism) running along X: profile in (z,y) = (0,0) (0,h) (len,0); i.e. slope falls toward +z
export function wedgeGeo(width, h, len) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, h); s.lineTo(len, 0); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false });
  // shape x -> world z, shape y -> world y, extrude z -> world x
  g.rotateY(-Math.PI / 2); g.translate(width / 2, 0, 0);
  return g;
}

// Jet system: vertical columns + droplet crowns, all instanced. jets: {x,y,z,h,s,ph,k}
const _o = new THREE.Object3D();
export function jetSystem(parent, jets, drops = 8) {
  const colGeo = new THREE.CylinderGeometry(0.09, 0.16, 1, 7); colGeo.translate(0, 0.5, 0);
  const colMat = new THREE.MeshStandardMaterial({ color: 0xdff3ff, emissive: 0x7fb8d8, emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.85 });
  const dropMat = new THREE.MeshStandardMaterial({ color: 0xeaf7ff, emissive: 0x8cc4e0, emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.9 });
  const cols = new THREE.InstancedMesh(colGeo, colMat, jets.length);
  const dr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), dropMat, jets.length * drops);
  cols.frustumCulled = dr.frustumCulled = false;
  parent.add(cols, dr);
  return {
    jets, cols, dr, mats: [colMat, dropMat],
    update(t) {
      let n = 0;
      jets.forEach((j, i) => {
        const k = Math.max(0, j.k || 0), hh = j.h * k, w = j.s * (k > 0.001 ? 1 : 0.001);
        const wob = 1 + 0.06 * Math.sin(t * 13 + j.ph * 7);
        _o.position.set(j.x, j.y, j.z); _o.rotation.set(0, 0, 0); _o.scale.set(w, Math.max(0.001, hh * wob), w); _o.updateMatrix(); cols.setMatrixAt(i, _o.matrix);
        for (let d = 0; d < drops; d++) {
          const p = ((t * (j.rate || 0.9) + d / drops + j.ph) % 1 + 1) % 1, a = d * 2.399 + j.ph * 6;
          const r = (j.spread ?? 0.35 + j.h * 0.06) * p * k;
          _o.position.set(j.x + Math.cos(a) * r, j.y + hh * wob * (1 - p * p), j.z + Math.sin(a) * r);
          const ds = w * (0.7 + 0.6 * (1 - p)) * (j.ds || 1); _o.scale.set(ds, ds, ds); _o.updateMatrix(); dr.setMatrixAt(n++, _o.matrix);
        }
      });
      cols.instanceMatrix.needsUpdate = true; dr.instanceMatrix.needsUpdate = true;
    },
  };
}

// Arc system: droplets flying along parabolas from a to b. arcs: {a:[x,y,z], b:[x,y,z], h, k, ph, n}
export function arcSystem(parent, arcs, per = 7, size = 0.14) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xeaf7ff, emissive: 0x8cc4e0, emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.9 });
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 0), mat, arcs.length * per);
  m.frustumCulled = false; parent.add(m);
  return {
    arcs, mesh: m, mat,
    update(t) {
      let n = 0;
      arcs.forEach(c => {
        const k = Math.max(0, c.k || 0);
        for (let d = 0; d < per; d++) {
          const p = ((t * (c.rate || 1.1) + d / per + c.ph) % 1 + 1) % 1, q = p * Math.min(1, k * 1.2);
          _o.position.set(c.a[0] + (c.b[0] - c.a[0]) * q, c.a[1] + (c.b[1] - c.a[1]) * q + c.h * 4 * q * (1 - q), c.a[2] + (c.b[2] - c.a[2]) * q);
          const s = k > 0.02 ? (c.s || 1) : 0.001; _o.scale.set(s, s, s); _o.updateMatrix(); m.setMatrixAt(n++, _o.matrix);
        }
      });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

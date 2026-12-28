// Hoern Bridge helpers. withFollow / hud / bandGuard / setRod / sailboat / cruiser / camAudit copied from slauerhoff-bridge lib.js.
import * as THREE from 'three';

export const QY = 2.2;      // quay top above water
export const HW = 12.75;    // half width of the harbour end (bridge span 25.5 m)
export const SL = 8.5;      // section length (3 sections)
export const DW = 5.0;      // deck width
export const MH = 5.0;      // portal mast height

// ---------- follow shots: shot.fn(t,u) -> {pos, look} ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      // punches still apply in follow shots
      let fov = 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Keep a world-anchored sprite out of the caption band (NDC y in [lo, hi] of the half-height)
export function bandGuard(cam, s, lo = -0.22, hi = 0.22) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.02 * half, dyDn = bLo - top - 0.02 * half;
  const fitsUp = top + dyUp < 0.9 * half, fitsDn = bot + dyDn > -0.9 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}
// Place a sprite at a fixed screen spot: ndc (x, y), height = frac of frame height
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
}

// ---------- vessels (along +x, origin at waterline centre) ----------
export function sailboat(kit, parent, hull = 0xffffff, sail = 0xf4f1ea) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 1.1, 2.8], hull, [0, -0.5, 0]);
  const bow = kit.box(g, [2.0, 1.1, 2.0], hull, [4, -0.5, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [8.1, 0.15, 2.9], 0x2f63b8, [0, 0.45, 0]);
  kit.box(g, [3, 0.8, 2], 0xe9e2d4, [-0.6, 0.6, 0]);
  kit.box(g, [3.05, 0.3, 2.05], 0x2d3a46, [-0.6, 0.9, 0]);
  kit.rod(g, [0.8, 0.6, 0], [0.8, 6.9, 0], 0.08, 0xdddddd);              // mast top ~7 m above water
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 5.8); sh.lineTo(-3.4, 0); sh.lineTo(0, 0);
  const s = new THREE.Mesh(new THREE.ShapeGeometry(sh), kit.mat(sail)); s.material.side = THREE.DoubleSide; s.position.set(0.7, 1.0, 0); s.castShadow = true; g.add(s);
  const jib = new THREE.Shape(); jib.moveTo(0, 0); jib.lineTo(0, 5.2); jib.lineTo(2.6, 0); jib.lineTo(0, 0);
  const j = new THREE.Mesh(new THREE.ShapeGeometry(jib), kit.mat(0xe86a5c)); j.material.side = THREE.DoubleSide; j.position.set(0.9, 1.0, 0.02); g.add(j);
  kit.person(g, [-3, 0.4, 0.4], 0.9);
  const wake = kit.box(g, [10, 0.05, 2.2], 0xe8f4fa, [-9, -0.02, 0]); wake.castShadow = false;
  return g;
}
export function cruiser(kit, parent, hull = 0x24476b) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [10, 1.3, 3.3], hull, [0, -0.6, 0]);
  const bow = kit.box(g, [2.3, 1.3, 2.3], hull, [5, -0.6, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [10.1, 0.15, 3.4], 0xf4f1ea, [0, 0.65, 0]);
  kit.box(g, [4.5, 1.3, 2.7], 0xf4f1ea, [-0.8, 0.7, 0]);
  kit.box(g, [4.55, 0.55, 2.75], 0x2d3a46, [-0.8, 1.35, 0]);
  kit.box(g, [4.8, 0.15, 3.0], 0x24476b, [-0.8, 2.0, 0]);
  kit.box(g, [0.9, 0.6, 0.06], 0xe8402f, [-4.9, 1.4, 0]);
  kit.person(g, [-3.6, 0.7, 0.6], 0.9); kit.person(g, [2.6, 0.7, -0.5], 0.9);
  const wake = kit.box(g, [12, 0.05, 2.6], 0xe8f4fa, [-11, -0.02, 0]); wake.castShadow = false;
  return g;
}

// ---------- camera audit: logs moments where the camera sits inside / very close to geometry ----------
export function camAudit(THREE, scene, camera, director, update, dur, dynRoots, step = 0.1) {
  const statics = [], dyn = [];
  const isDyn = o => { for (let p = o; p; p = p.parent) if (dynRoots.includes(p)) return true; return false; };
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (!o.isMesh || o.isSprite) return; (isDyn(o) ? dyn : statics).push(o); });
  const sb = statics.map(o => ({ o, b: new THREE.Box3().setFromObject(o) }));
  const allMeshes = [...statics, ...dyn];
  const hits = [], ray = new THREE.Raycaster(), f = new THREE.Vector3();
  const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  for (let t = 0; t < dur; t += step) {
    update(t); director.apply(t); scene.updateMatrixWorld(true); camera.updateMatrixWorld();
    const c = camera.position;
    const inside = [];
    for (const { o, b } of sb) if (visible(o) && b.distanceToPoint(c) < 0.35 && !(o.geometry && o.geometry.type === 'PlaneGeometry' && b.max.x - b.min.x > 500)) inside.push(o.name || o.geometry.type);
    for (const o of dyn) { if (!visible(o)) continue; const b = new THREE.Box3().setFromObject(o); if (b.distanceToPoint(c) < 0.35) inside.push('dyn:' + (o.name || o.geometry.type)); }
    camera.getWorldDirection(f); ray.set(c, f); ray.far = 1.2; ray.near = 0;
    const near = ray.intersectObjects(allMeshes, false).filter(h => h.object.isMesh && visible(h.object));
    if (inside.length || near.length) hits.push(`${t.toFixed(1)}@${c.x.toFixed(0)},${c.y.toFixed(0)},${c.z.toFixed(0)}:${inside.slice(0, 3).join('/')}${near.length ? ' near:' + (near[0].object.name || near[0].object.geometry.type) : ''}`);
  }
  return hits;
}

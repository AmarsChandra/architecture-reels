// Millennium Bridge helpers: water, follow shots, merged geometry, QA band check.
// (adapted from the factory's bridge examples; 1 unit = 1 m)
import * as THREE from 'three';

let _rip = null;
export function rippleTexture() {
  if (_rip) return _rip;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e9eef0'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 160; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,1)' : 'rgba(70,90,80,0.8)'; g.lineWidth = 3 + r() * 4; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(140, 140); t.anisotropy = 4;
  _rip = t; return t;
}
export function sea(parent, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, map: rippleTexture() }));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.6; m.receiveShadow = true; parent.add(m); return m;
}
// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.9) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * 2.8 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(m.scale.x, Math.max(len, 1e-3), m.scale.z);
}

// merge many [geometry, matrix] pairs into one non-indexed geometry
export function mergeGeos(list) {
  const pos = [], nor = [];
  const nm = new THREE.Matrix3();
  for (const [geo0, mtx] of list) {
    const geo = geo0.index ? geo0.toNonIndexed() : geo0;
    const p = geo.attributes.position, n = geo.attributes.normal; nm.getNormalMatrix(mtx);
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mtx); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
const _cyl = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
export function rodMatrix(A, B, r) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(_up, d.normalize());
  return new THREE.Matrix4().compose(a, q, new THREE.Vector3(r, len, r));
}
export function mergedRods(rods, r, material) {
  const m = new THREE.Mesh(mergeGeos(rods.map(([A, B]) => [_cyl, rodMatrix(A, B, r)])), material);
  m.castShadow = true; return m;
}
const _box = new THREE.BoxGeometry(1, 1, 1);
export function boxMatrix([w, h, d], [x, y, z], rz = 0) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rz), new THREE.Vector3(w, h, d));
}
export function mergedBoxes(list, material) {
  const m = new THREE.Mesh(mergeGeos(list.map(([s, p, rz]) => [_box, boxMatrix(s, p, rz)])), material);
  m.castShadow = true; m.receiveShadow = true; return m;
}

// a tube following a function x -> [x, y, z]
export function curveTube(fnPts, radius, material, segs = 200) {
  const curve = new THREE.CatmullRomCurve3(fnPts.map(p => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 8, false), material);
  m.castShadow = true; return m;
}

// small low-poly car (~1.2 u) along +X
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.15, 0.34, 0.52], color, [0, 0.08, 0]);
  kit.box(g, [0.6, 0.26, 0.48], 0x2d3a46, [-0.08, 0.42, 0]);
  parent.add(g); return g;
}
// QA helper: logs (deduped) any overlay sprite that overlaps the caption band (42-58% of frame height)
export function bandCheck(THREE, scene, camera, tag = '') {
  const seen = new Set(), v = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), p0 = new THREE.Vector3();
  return t => {
    camera.updateMatrixWorld();
    r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld(); p0.setFromMatrixPosition(o.matrixWorld);
      const w = o.scale.x / 2, h = o.scale.y / 2, c = o.center; let minY = 9, maxY = -9, behind = false, minX = 9, maxX = -9;
      for (const [sx, sy] of [[-c.x * 2, -c.y * 2], [2 - c.x * 2, -c.y * 2], [-c.x * 2, 2 - c.y * 2], [2 - c.x * 2, 2 - c.y * 2]]) {
        v.copy(p0).addScaledVector(r, sx * w).addScaledVector(u, sy * h).project(camera); if (v.z > 1) behind = true;
        minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      if (behind || maxX < -1 || minX > 1) return;
      const top = (1 - maxY) / 2, bot = (1 - minY) / 2;
      if (bot > 0.43 && top < 0.57) { const k = (o.userData.name || '?') + '@' + Math.floor(t * 2) / 2; if (!seen.has(k)) { seen.add(k); console.error(`BAND ${tag} ${o.userData.name || '?'} t=${t.toFixed(1)} ${(top * 100).toFixed(0)}-${(bot * 100).toFixed(0)}%`); } }
    });
  };
}

// high-contrast speckle texture (rock, clay, magma) for studio surfaces
export function speckleTexture(base, dots, n = 260, seed = 3, rep = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let sd = seed; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < n; k++) { g.fillStyle = dots[k % dots.length]; const x = r() * 256, y = r() * 256, w = 6 + r() * 20, h = 4 + r() * 12; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, r() * 3, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}

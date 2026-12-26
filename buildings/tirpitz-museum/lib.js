// Tirpitz Museum helpers: follow shots + camera ground clamp + caption-band guard, polygon extrusion,
// wind-swayed instanced grass tufts (with a grow uniform), sand particles, excavator, ribbon meshes.
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export const clamp01 = x => Math.min(1, Math.max(0, x));
export const sstep = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const hash2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- director wrapper: follow shots fn(t,u)->{pos,look}; after the camera is set, run post hooks
export function withFollow(dir, post = []) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp01((t - s.t0) / (t1 - s.t0));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post.forEach(f => f(t, i));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// keep a world-anchored sprite out of the caption band (NDC y in [lo, hi]); moves it along camera-up
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.02 * half, dyDn = bLo - top - 0.02 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  const off = up.multiplyScalar(dy);
  if (s.parent && s.parent.parent) {
    const p = wp.add(off); s.parent.worldToLocal(p); s.position.copy(p);
  } else s.position.add(off);
}

// place a sprite at a fixed screen spot (NDC x,y) at distance D in front of the camera
export function hud(cam, s, nx, ny, D) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, D).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
}

// ---------- polygons in the ground plane: pts [[x,z],...] -> extruded solid from y0 to y1
export function extrudePoly(pts, y0, y1, mats) {
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0);
  const m = new THREE.Mesh(geo, mats); m.castShadow = true; m.receiveShadow = true; return m;
}
export function pointInPoly([x, z], pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// ---------- grass tuft geometry (a few thin blades) + wind/grow shader
let _tuftGeo = null;
export function tuftGeo() {
  if (_tuftGeo) return _tuftGeo;
  const parts = [];
  for (let k = 0; k < 5; k++) {
    const g = new THREE.ConeGeometry(0.09, 1.0 + (k % 3) * 0.25, 3); g.translate(0, 0.5, 0);
    g.rotateZ((k - 2) * 0.22); g.rotateY(k * 1.3); g.translate(Math.cos(k * 2.1) * 0.12, 0, Math.sin(k * 2.1) * 0.12);
    parts.push(g.toNonIndexed());
  }
  _tuftGeo = mergeGeometries(parts); _tuftGeo.computeVertexNormals(); return _tuftGeo;
}
export function windMat(color, uniforms) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = uniforms.uTime; sh.uniforms.uGrow = uniforms.uGrow;
    sh.vertexShader = 'uniform float uTime;\nuniform float uGrow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float hs = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);
      float gr = clamp(uGrow * 1.7 - hs * 0.7, 0.0, 1.0);
      transformed *= gr;
      transformed.x += sin(uTime * 2.7 + ip.x * 0.35 + ip.z * 0.21) * 0.16 * position.y * gr;
      transformed.z += cos(uTime * 2.2 + ip.z * 0.31 - ip.x * 0.1) * 0.08 * position.y * gr;`);
  };
  m.customProgramCacheKey = () => 'wind-tuft';
  return m;
}
// pts: [{x,y,z,s,c(hex)}]
export function tufts(parent, pts, uniforms, geo = null) {
  const m = new THREE.InstancedMesh(geo || tuftGeo(), windMat(0xffffff, uniforms), Math.max(1, pts.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  pts.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.r || 0, 0); d.scale.setScalar(p.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.setHex(p.c)); });
  m.count = pts.length; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// ---------- particles (sand puffs / streams). spawn(list) where list = [{p:[x,y,z], v:[vx,vy,vz], t0, life}]
export function particles(scene, n = 400, color = 0xe2c995, size = 0.6) {
  const pos = new Float32Array(n * 3).fill(-9999);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.9, depthWrite: false }));
  m.frustumCulled = false; scene.add(m);
  m.userData.update = (t, list) => {
    for (let i = 0; i < n; i++) {
      const q = list[i]; let x = -9999, y = -9999, z = -9999;
      if (q) { const a = t - q.t0; if (a >= 0 && a < q.life) { x = q.p[0] + q.v[0] * a; y = q.p[1] + q.v[1] * a - 4.9 * (q.g ?? 1) * a * a; z = q.p[2] + q.v[2] * a; if (q.floor != null && y < q.floor) y = q.floor; } }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return m;
}

// ---------- excavator (faces +x). returns {group, boom, stick, bucket}
export function excavator(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [6, 1.1, 1.2], 0x2b2b2b, [0, 0, 1.6]); kit.box(g, [6, 1.1, 1.2], 0x2b2b2b, [0, 0, -1.6]);
  const up = new THREE.Group(); up.position.y = 1.2; g.add(up);
  kit.box(up, [5, 1.6, 3.6], 0xf2b632, [-0.6, 0, 0]);
  kit.box(up, [2, 2, 2], 0xf2b632, [0.9, 1.6, 1.0]); kit.box(up, [2.05, 1.2, 1.6], 0x2d3a46, [1.0, 2.1, 1.0]);
  kit.box(up, [1.5, 1.6, 3.4], 0x3a3f47, [-2.8, 0.6, 0]);
  const boom = new THREE.Group(); boom.position.set(1.6, 1.2, -0.6); up.add(boom);
  kit.box(boom, [6.5, 0.8, 0.8], 0xf2b632, [3.25, -0.4, 0]);
  const stick = new THREE.Group(); stick.position.set(6.4, 0, 0); boom.add(stick);
  kit.box(stick, [0.7, 4.8, 0.7], 0xe0a52a, [0, -4.6, 0]);
  const bucket = new THREE.Group(); bucket.position.set(0, -4.6, 0); stick.add(bucket);
  kit.box(bucket, [1.6, 1.2, 1.6], 0x3a3f47, [0.4, -0.9, 0]);
  const load = kit.box(bucket, [1.3, 0.6, 1.3], 0xd9bf88, [0.4, -0.4, 0]);
  return { group: g, up, boom, stick, bucket, load };
}

// ribbon along a centre line: samples [{x,y,z}] with half-width w across direction n=[nx,nz]
export function ribbon(samples, w, n, mat) {
  const pos = [], idx = [];
  samples.forEach(p => { pos.push(p.x + n[0] * w, p.y, p.z + n[1] * w, p.x - n[0] * w, p.y, p.z - n[1] * w); });
  for (let i = 0; i < samples.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.material.side = THREE.DoubleSide; return m;
}

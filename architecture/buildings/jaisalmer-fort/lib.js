// Jaisalmer Fort helpers: follow shots, camera-locked overlays, textures, desert props (camel, jeep, locals).
import * as THREE from 'three';

// Follow shots (camera from a function) and a post-camera hook (overlays locked to the camera).
export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Place a sprite at a spot of the real 9:16 frame. nx, ny in NDC (-1..1, +y up), D metres in front of the camera.
// hFrac = sprite height as a fraction of the frame height (keeps size constant whatever the shot's fov).
const ASPECT = 9 / 16;
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(o, cam, nx, ny, hFrac = 0.06, D = 10) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const halfX = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), halfY = halfX / ASPECT;
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, nx * halfX).addScaledVector(_u, ny * halfY);
  const b = o.userData.hudBase || (o.userData.hudBase = o.scale.clone());
  const k = (o.userData.popK ?? 1) * hFrac * 2 * halfY / b.y;
  o.scale.copy(b).multiplyScalar(Math.max(0.001, k));
}
// screen y from "percent of frame height from the top" to NDC
export const fromTop = p => 1 - 2 * p;

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// lattice (jali) texture: white stone (tinted by material.color) with dark holes
export function jaliTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#3a2418';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const cx = x * 16 + 8, cy = y * 16 + 8;
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * 5.5, cy + Math.sin(a) * 5.5); } g.closePath(); g.fill();
  }
  g.strokeStyle = '#fff3dc'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// sandstone block coursing texture (white-based so the material colour tints it)
export function masonryTexture(rows = 8, cols = 4, seed = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bh = 256 / rows;
  for (let y = 0; y < rows; y++) {
    const off = (y % 2) * 0.5, bw = 256 / cols;
    for (let x = -1; x <= cols; x++) {
      const v = 225 + Math.floor(r() * 30); g.fillStyle = `rgb(${v},${v - 4},${v - 14})`;
      g.fillRect((x + off) * bw + 2, y * bh + 2, bw - 4, bh - 4);
    }
  }
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#9c8466'; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(color)); t.position.y = 1.56; t.scale.y = 0.8; p.add(t);
  return p;
}
// low-poly camel facing +x; returns group with .neck (pivot at shoulder) and .legs
export function camel(kit, parent, color = 0xc79a5e) {
  const g = new THREE.Group(); parent.add(g);
  const dark = new THREE.Color(color).multiplyScalar(0.8).getHex();
  kit.box(g, [2.6, 1.1, 1.0], color, [0, 1.9, 0]);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), kit.mat(color)); hump.scale.set(1.1, 0.8, 0.8); hump.position.set(-0.1, 2.9, 0); hump.castShadow = true; g.add(hump);
  const legs = [];
  for (const [dx, dz] of [[0.95, 0.32], [0.95, -0.32], [-0.95, 0.32], [-0.95, -0.32]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 1.9, dz); g.add(piv);
    kit.box(piv, [0.25, 1.9, 0.25], dark, [0, -1.9, 0]); legs.push(piv);
  }
  const neck = new THREE.Group(); neck.position.set(1.2, 2.2, 0); g.add(neck);
  const n = kit.box(neck, [0.4, 1.5, 0.4], color, [0.35, 0, 0]); n.rotation.z = -0.35;
  const head = new THREE.Group(); head.position.set(0.7, 1.35, 0); neck.add(head);
  kit.box(head, [0.85, 0.42, 0.42], color, [0.3, -0.2, 0]);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0x222222)); e.position.set(0.25, 0.12, 0.22 * s); head.add(e); }
  kit.box(g, [1.2, 0.15, 1.1], 0xc0392b, [-0.1, 2.45, 0]);           // saddle blanket
  g.userData.neck = neck; g.userData.head = head; g.userData.legs = legs;
  g.userData.walk = (t, on = true) => legs.forEach((l, i) => { l.rotation.z = on ? Math.sin(t * 5 + (i % 2 ? 0 : Math.PI) + (i > 1 ? Math.PI / 2 : 0)) * 0.35 : 0; });
  return g;
}
export function jeep(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.6, 1.0, 1.8], color, [0, 0.45, 0]);
  kit.box(g, [1.8, 0.9, 1.7], 0xf4efe4, [-0.6, 1.45, 0]);
  for (const [dx, dz] of [[1.2, 0.9], [1.2, -0.9], [-1.2, 0.9], [-1.2, -0.9]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.42, dz); g.add(w);
  }
  return g;
}
export function arrow(kit, parent, L, color, r = 0.25) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.35 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 0.7, 8), m); s.rotation.z = -Math.PI / 2; s.position.x = L * 0.35; g.add(s);
  const h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, L * 0.3, 10), m); h.rotation.z = -Math.PI / 2; h.position.x = L * 0.85; g.add(h);
  return g;
}

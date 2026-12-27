// Hawa Mahal helpers: follow shots, camera-locked overlays, instancing, Jaipur street props, jali texture.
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

// place an object at a screen spot: ox/oy as fractions of the half-frame (-1..1), D metres in front of the camera
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// instanced unit boxes / any geometry
export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// lattice (jali) texture: stone colour is white so material.color tints it; holes dark or transparent
export function jaliTexture(transparentHoles = false) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = transparentHoles ? '#000000' : '#3a2620';
  if (transparentHoles) g.globalCompositeOperation = 'destination-out';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const cx = x * 16 + 8 + (y % 2) * 4 - 2, cy = y * 16 + 8;
    g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 5, cy); g.lineTo(cx, cy + 6); g.lineTo(cx - 5, cy); g.closePath(); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = '#f7efe4'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- Jaipur street props ----------
export function house(kit, parent, [x, z], w, d, h, wallMat, trimMat, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], 0, [0, 0, 0], { material: wallMat });
  kit.box(g, [w + 0.4, 0.6, d + 0.4], 0, [0, h, 0], { material: trimMat });
  kit.box(g, [w + 0.2, 0.35, 0.5], 0, [0, h * 0.5, d / 2], { material: trimMat });
  const nW = Math.max(1, Math.floor(w / 3.2));
  for (let i = 0; i < nW; i++) {
    const wx = (i - (nW - 1) / 2) * 3.2;
    for (const fy of h > 9 ? [0.2, 0.62] : [0.55]) {
      kit.box(g, [1.3, 1.8, 0.25], 0, [wx, h * fy, d / 2], { material: trimMat });
      kit.box(g, [0.9, 1.4, 0.3], 0x5b3b2e, [wx, h * fy + 0.15, d / 2]);
    }
  }
  // shop awning at street level
  kit.box(g, [w * 0.8, 0.15, 1.6], [0xd9534f, 0x3f7fbf, 0xf2c14e, 0x4caf50][Math.abs(Math.round(x)) % 4], [0, 2.8, d / 2 + 0.8]);
  return g;
}
export function autoRickshaw(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 1.0, 1.4], 0x2e9e5b, [0, 0.35, 0]);
  kit.box(g, [2.2, 0.9, 1.45], 0xf2c14e, [-0.2, 1.3, 0]);
  kit.box(g, [2.4, 0.15, 1.5], 0x1d1d1d, [-0.2, 2.2, 0]);
  for (const [dx, dz] of [[1.0, 0], [-0.9, 0.6], [-0.9, -0.6]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w);
  }
  return g;
}
export function motorbike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.8, 0.5, 0.35], color, [0, 0.55, 0]);
  for (const dx of [0.75, -0.75]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.32, 0); g.add(w); }
  kit.person(g, [-0.1, 0.7, 0], 0.85);
  return g;
}
// person with a coloured turban / head cloth
export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(color)); t.position.y = 1.56; t.scale.y = 0.8; p.add(t);
  return p;
}
// low-poly festival elephant with a coloured blanket
export function elephant(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const grey = 0x8a8a92;
  kit.box(g, [3.6, 2.2, 2.0], grey, [0, 1.5, 0]);
  for (const [dx, dz] of [[1.2, 0.6], [1.2, -0.6], [-1.2, 0.6], [-1.2, -0.6]]) kit.box(g, [0.7, 1.6, 0.7], grey, [dx, 0, dz]);
  kit.box(g, [1.3, 1.4, 1.5], grey, [2.2, 2.2, 0]);
  const tr = kit.box(g, [0.4, 1.8, 0.4], grey, [2.9, 0.9, 0]); tr.rotation.z = 0.15;
  for (const s of [1, -1]) { const ear = kit.box(g, [0.2, 1.2, 1.0], 0x7b7b84, [2.0, 2.2, s * 1.0]); ear.rotation.x = s * 0.2; }
  kit.box(g, [2.6, 0.2, 2.3], 0xd23c6e, [-0.1, 2.6, 0]);
  kit.box(g, [2.7, 0.9, 0.1], 0xf2b632, [-0.1, 1.8, 1.16]); kit.box(g, [2.7, 0.9, 0.1], 0xf2b632, [-0.1, 1.8, -1.16]);
  kit.box(g, [1.6, 0.9, 1.6], 0xc0392b, [-0.3, 2.8, 0]);                                 // howdah
  kit.person(g, [1.7, 2.9, 0], 0.9);
  return g;
}
// arrow (shaft + cone) pointing along +x, total length L
export function arrow(kit, parent, L, color, r = 0.25) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.35 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 0.7, 8), m); s.rotation.z = -Math.PI / 2; s.position.x = L * 0.35; g.add(s);
  const h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, L * 0.3, 10), m); h.rotation.z = -Math.PI / 2; h.position.x = L * 0.85; g.add(h);
  return g;
}

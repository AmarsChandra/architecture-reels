// Dujiangyan helpers: wave water, follow shots, screen-anchored overlays (kept out of the caption band),
// woven-bamboo basket texture, low-poly mountains, houses, carts.
import * as THREE from 'three';

// ---------- wave water (vertex-displaced plane; mesh.position.y = water level) ----------
export function waveWater(parent, color, [x0, z0, x1, z1], [sx, sz], hfn, opts = {}) {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, sx, sz); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  m.userData.update = t => {
    if (!m.visible) return;
    const ox = m.position.x, oz = m.position.z;
    for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = hfn(base[i * 3] + ox, base[i * 3 + 2] + oz, t);
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}

// ---------- follow shots + screen-anchored overlays ----------
// dir.follow(t0, fn(t,u) -> {pos, look}) adds a free camera path shot.
// hud.add(sprite, x, y, frac): sprite is placed each frame at NDC (x, y) with height = frac of the frame.
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  const huds = [];
  const f = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3();
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const k = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, k);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    const cam = dir.cam; cam.updateMatrixWorld();
    cam.getWorldDirection(f); r.setFromMatrixColumn(cam.matrixWorld, 0); u.setFromMatrixColumn(cam.matrixWorld, 1);
    for (const h of huds) {
      const o = h.sprite; if (!o.visible) continue;
      const d = 12, half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const H = h.frac * 2 * half * (o.userData.k ?? 1);
      o.scale.set(H * o.userData.aspect, H, 1);
      // anchor: sprite centre at NDC (x,y); sprite.center may be offset (bubbles) -> correct for it
      const cx = (o.center.x - 0.5) * o.scale.x, cy = (o.center.y - 0.5) * o.scale.y;
      o.position.copy(cam.position).addScaledVector(f, d).addScaledVector(r, h.x * half + cx).addScaledVector(u, h.y * half + cy);
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  dir.hud = (sprite, x, y, frac) => {
    sprite.userData.aspect = sprite.scale.x / sprite.scale.y; sprite.material.depthTest = false; sprite.renderOrder = 10;
    huds.push({ sprite, x, y, frac }); return sprite;
  };
  return dir;
}

// ---------- woven bamboo basket full of river stones ----------
export function basketTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c9a463'; g.fillRect(0, 0, 256, 256);
  // stones showing through the weave
  let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) { g.fillStyle = ['#8f8c86', '#a7a39b', '#77736d'][i % 3]; g.beginPath(); g.arc(r() * 256, r() * 256, 10 + r() * 10, 0, 7); g.fill(); }
  g.lineWidth = 9;
  for (let k = -256; k < 512; k += 32) {
    g.strokeStyle = '#a57f3e'; g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke();
    g.strokeStyle = '#e0c283'; g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// ---------- low-poly mountain ----------
export function mountain(parent, [x, z], h, rad, color = 0x7f9a6a, seed = 1) {
  const geo = new THREE.ConeGeometry(rad, h, 7, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); if (y > h / 2 - 0.01 || y < -h / 2 + 0.01) continue;
    const a = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; const j = (a - Math.floor(a)) - 0.5;
    p.setX(i, p.getX(i) * (1 + j * 0.35)); p.setZ(i, p.getZ(i) * (1 - j * 0.3));
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95 }));
  m.position.set(x, h / 2 - 1, z); m.rotation.y = seed; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- house with hipped roof ----------
export function house(kit, parent, [x, y, z], w = 7, d = 6, h = 4, rot = 0, wallC = 0xf1e6cf, roofC = 0x4a4f57) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h, d], wallC, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.1, h * 0.6, 4), kit.mat(roofC));
  roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  roof.position.y = h + h * 0.3; roof.castShadow = true; g.add(roof);
  kit.box(g, [w * 0.2, h * 0.5, 0.1], 0x6b4a32, [0, 0, d / 2 + 0.02]);
  return g;
}

// ---------- ox cart ----------
export function oxcart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.2, 0.5, 2], 0x8a6a4a, [0, 0.9, 0]);
  kit.box(g, [3.2, 0.6, 0.15], 0x6b4a32, [0, 1.4, 0.95]); kit.box(g, [3.2, 0.6, 0.15], 0x6b4a32, [0, 1.4, -0.95]);
  const wheels = [];
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 10), kit.mat(0x5a3d28)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.75, s * 1.15); w.castShadow = true; g.add(w); wheels.push(w); }
  // ox
  kit.box(g, [2.4, 1.2, 1.1], 0x7a5a3e, [3.2, 0.7, 0]);
  kit.box(g, [0.8, 0.8, 0.8], 0x6a4a30, [4.6, 1.3, 0]);
  for (const [dx, dz] of [[2.3, 0.4], [2.3, -0.4], [4, 0.4], [4, -0.4]]) kit.box(g, [0.25, 0.75, 0.25], 0x5a3d28, [dx, 0, dz]);
  kit.box(g, [1.2, 0.15, 0.15], 0x6b4a32, [2.1, 1.2, 0]);
  g.userData.wheels = wheels; return g;
}

// ---------- bamboo raft ----------
export function raft(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 9, 6), kit.mat(0xb59a5a)); b.rotation.x = Math.PI / 2; b.position.set(-1.25 + i * 0.5, 0.1, 0); b.castShadow = true; g.add(b); }
  kit.person(g, [0, 0.3, -2.5]); kit.box(g, [0.1, 3.2, 0.1], 0x6b4a32, [0.6, 0.3, -2.3]);
  kit.box(g, [1.6, 0.9, 1.6], 0xa57f3e, [0, 0.35, 1.5]);
  return g;
}

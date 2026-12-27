// Gando Primary School helpers: follow-camera shots with a post hook, screen-space overlays,
// canvas textures (painted huts, pressed earth bricks), Sahel village props and an instanced crowd.
// (follow/screenPlace pattern copied from dymaxion-house/lib.js)
import * as THREE from 'three';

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

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// ---------- textures ----------
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
// Painted hut wall (geometric bands like Sahel village murals)
export function hutTexture(seed = 0) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  const base = ['#b9774a', '#a8683f', '#c48a5a', '#9e5f3a'][seed % 4];
  g.fillStyle = base; g.fillRect(0, 0, 256, 64);
  const ink = ['#2a1d16', '#f1e6d2', '#7b2f22'];
  if (seed % 3 !== 2) {
    g.fillStyle = ink[seed % 2]; g.fillRect(0, 22, 256, 4); g.fillRect(0, 44, 256, 4);
    for (let x = 0; x < 256; x += 16) { g.fillStyle = ink[(x / 16 + seed) % 3]; g.beginPath(); g.moveTo(x, 26); g.lineTo(x + 8, 44); g.lineTo(x + 16, 26); g.fill(); }
  } else {
    for (let x = 0; x < 256; x += 32) { g.fillStyle = ink[(x / 32) % 3]; g.fillRect(x + 4, 18, 10, 30); g.fillStyle = ink[(x / 32 + 1) % 3]; g.fillRect(x + 18, 26, 8, 14); }
  }
  g.fillStyle = 'rgba(60,30,15,0.35)'; g.fillRect(0, 56, 256, 8);
  return tex(c);
}
// Compressed earth brick course: two bricks per tile, mortar joints
export function brickTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#d8b48a'; g.fillRect(0, 0, 128, 32);
  const cols = ['#bf8758', '#c99363'];
  for (let k = 0; k < 2; k++) {
    g.fillStyle = cols[k]; g.fillRect(k * 64 + 3, 3, 58, 26);
    g.fillStyle = 'rgba(255,240,210,0.18)'; g.fillRect(k * 64 + 3, 3, 58, 5);
    g.fillStyle = 'rgba(90,50,20,0.18)'; g.fillRect(k * 64 + 3, 24, 58, 5);
  }
  return tex(c);
}
// Thatch for hut roofs
export function thatchTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c3a160'; g.fillRect(0, 0, 128, 128);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 380; n++) { const x = r() * 128, y = r() * 128; g.strokeStyle = ['#a8874a', '#d6b878', '#8f7038'][n % 3]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 14 + r() * 18); g.stroke(); }
  for (let y = 0; y < 128; y += 32) { g.fillStyle = 'rgba(70,45,20,0.35)'; g.fillRect(0, y + 29, 128, 3); }
  return tex(c);
}
// Woven straw fence (secco)
export function strawTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#d2b46e'; g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) { g.fillStyle = x % 8 ? '#b8964f' : '#e3c98a'; g.fillRect(x, 0, 2, 64); }
  g.fillStyle = '#7a5a2e'; g.fillRect(0, 20, 64, 3); g.fillRect(0, 44, 64, 3);
  return tex(c);
}

// Scale a box geometry's u coordinate (so a repeating texture tiles along its length) and shift it.
export function tileU(geo, rep, shift = 0) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep + shift); return geo; }

// ---------- village props ----------
export function hut(kit, parent, [x, z], r, wallMat, roofMat, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, 2.3, 14, 1), wallMat); w.position.y = 1.15; w.castShadow = w.receiveShadow = true; g.add(w);
  const c = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, 2.1, 14, 1), roofMat); c.position.y = 2.3 + 0.95; c.castShadow = true; g.add(c);
  const d = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.2), kit.mat(0x2b1d16)); d.position.set(0, 0.7, r - 0.02); g.add(d);
  return g;
}
export function granary(kit, parent, [x, z], roofMat) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  for (const [dx, dz] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) kit.box(g, [0.15, 0.6, 0.15], 0x6b4a2e, [dx, 0, dz]);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.7, 1.6, 10), kit.mat(0xa86a40)); b.position.y = 1.4; b.castShadow = true; g.add(b);
  const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 10), roofMat); c.position.y = 2.8; c.castShadow = true; g.add(c);
  return g;
}
export function baobab(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const bm = kit.mat(0x8f7b68);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 6, 9), bm); t.position.y = 3; t.castShadow = true; g.add(t);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05, b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 3.2, 6), bm);
    b.position.set(Math.cos(a) * 1.2, 7, Math.sin(a) * 1.2); b.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); b.castShadow = true; g.add(b);
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), kit.mat(0x7f9a4a)); l.position.set(Math.cos(a) * 2.4, 8.4, Math.sin(a) * 2.4); l.castShadow = true; g.add(l);
  }
  return g;
}
export function acacia(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 3.4, 6), kit.mat(0x6b5440)); t.position.y = 1.7; t.rotation.z = 0.12; t.castShadow = true; g.add(t);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.8, 0.9, 9), kit.mat(0x6f8f3e)); c.position.set(0.3, 3.6, 0); c.castShadow = true; g.add(c);
  return g;
}
// Donkey cart facing +x
export function donkeyCart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const dm = kit.mat(0x8a7d70);
  kit.box(g, [1.3, 0.6, 0.45], 0, [1.6, 0.7, 0], { material: dm });
  kit.box(g, [0.45, 0.4, 0.3], 0, [2.4, 1.05, 0], { material: dm });
  for (const [dx, dz] of [[1.1, 0.15], [1.1, -0.15], [2.0, 0.15], [2.0, -0.15]]) kit.box(g, [0.1, 0.7, 0.1], 0, [dx, 0, dz], { material: dm });
  kit.box(g, [1.8, 0.35, 1.2], 0x9a6b3e, [-0.3, 0.6, 0]);
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12), kit.mat(0x3b2e22)); w.rotation.x = Math.PI / 2; w.position.set(-0.3, 0.45, 0.68 * s); g.add(w); }
  kit.person(g, [-0.5, 0.75, 0], 0.85);
  return g;
}
export function bike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  for (const x of [0.55, -0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 14), kit.mat(0x222222)); w.position.set(x, 0.35, 0); g.add(w); }
  kit.box(g, [1.1, 0.08, 0.08], color, [0, 0.62, 0]);
  kit.person(g, [-0.1, 0.45, 0], 0.9);
  return g;
}

// Instanced crowd of faceless people (bodies + heads). set(i, x, y, z, s) then commit().
export function instCrowd(kit, parent, n, color = 0x161616) {
  const body = new THREE.CylinderGeometry(0.22, 0.3, 1.25, 8); body.translate(0, 0.63, 0);
  const head = new THREE.SphereGeometry(0.2, 10, 8); head.translate(0, 1.5, 0);
  const mb = inst(parent, body, kit.mat(color), n), mh = inst(parent, head, kit.mat(color), n);
  const d = new THREE.Object3D();
  return {
    n, mb, mh,
    set(i, x, y, z, s) { d.position.set(x, y, z); d.rotation.set(0, 0, 0); d.scale.setScalar(Math.max(1e-4, s)); d.updateMatrix(); mb.setMatrixAt(i, d.matrix); mh.setMatrixAt(i, d.matrix); },
    commit() { mb.instanceMatrix.needsUpdate = true; mh.instanceMatrix.needsUpdate = true; },
    set visible(v) { mb.visible = v; mh.visible = v; },
  };
}

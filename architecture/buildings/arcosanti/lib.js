// Arcosanti helpers. withFollow and fold/unfold are copied from niteroi-art-museum/lib.js;
// the shells, saguaro, tumbleweed and pattern texture are new.
import * as THREE from 'three';

// Follow shots fn(t, u) -> {pos, look}, with the Director's punch zoom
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

export function fold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); } }); }
export function unfold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) c.scale.set(1, 1, 1); }); }

// Earthy relief pattern, like the decorations cast into the silt mound
export function patternTexture(seed = 1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#b98a5e'; g.fillRect(0, 0, 512, 256);
  const cols = ['#d9b48a', '#8f5f3d', '#c96f4a', '#e6cfa6', '#7a8b6a'];
  for (let y = 0; y < 256; y += 32) {
    g.fillStyle = cols[(y / 32) % cols.length]; g.fillRect(0, y + 12, 512, 6);
    for (let x = 0; x < 512; x += 32) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      if (r() > 0.5) { g.beginPath(); g.arc(x + 16, y + 6, 5 + r() * 4, 0, Math.PI * 2); g.fill(); }
      else { g.beginPath(); g.moveTo(x + 4, y + 30); g.lineTo(x + 16, y + 20); g.lineTo(x + 28, y + 30); g.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Quarter-sphere apse opening toward +z, centre on the ground at the group origin
export function apse(kit, parent, R, opts = {}) {
  const g = new THREE.Group(); parent.add(g);
  const outer = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 12, Math.PI, Math.PI, 0, Math.PI / 2), kit.mat(opts.color ?? 0xcdbca2));
  outer.castShadow = outer.receiveShadow = true; g.add(outer);
  const innerMat = new THREE.MeshStandardMaterial({ map: opts.tex, color: 0xffffff, roughness: 0.95, side: THREE.BackSide });
  const inner = new THREE.Mesh(new THREE.SphereGeometry(R - 0.35, 28, 12, Math.PI, Math.PI, 0, Math.PI / 2), innerMat);
  inner.receiveShadow = true; inner.castShadow = true; g.add(inner);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.17, 0.22, 6, 28, Math.PI), kit.mat(opts.color ?? 0xcdbca2));
  rim.castShadow = true; g.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 0.3, 24, 0, Math.PI), kit.mat(0xb8a68a));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.06; floor.receiveShadow = true; g.add(floor);
  g.userData = { outer, inner, rim, R };
  return g;
}

// Quarter-cylinder vault; side=+1 opens toward +x, -1 toward -x. Axis along z at the group origin.
export function vault(kit, parent, R, L, side, tex) {
  const g = new THREE.Group(); parent.add(g);
  const [a0] = side > 0 ? [Math.PI] : [Math.PI / 2];
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 18, 1, true, a0, Math.PI / 2), kit.mat(0xcdbca2));
  outer.rotation.x = Math.PI / 2; outer.castShadow = outer.receiveShadow = true; g.add(outer);
  const innerMat = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.95, side: THREE.BackSide });
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.3, R - 0.3, L, 18, 1, true, a0, Math.PI / 2), innerMat);
  inner.rotation.x = Math.PI / 2; inner.receiveShadow = true; g.add(inner);
  return g;
}

const sagGeo = { t: new THREE.CylinderGeometry(0.32, 0.38, 1, 8), c: new THREE.SphereGeometry(0.32, 8, 6) };
export function saguaro(kit, parent, [x, y, z], h = 7, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const m = kit.mat(0x5f8a4a);
  const seg = (px, py, pz, len) => { const s = new THREE.Mesh(sagGeo.t, m); s.scale.set(1, len, 1); s.position.set(px, py + len / 2, pz); s.castShadow = true; g.add(s); const c = new THREE.Mesh(sagGeo.c, m); c.position.set(px, py + len, pz); g.add(c); };
  seg(0, 0, 0, h);
  const arms = 1 + (seed % 3);
  for (let k = 0; k < arms; k++) {
    const a = seed * 1.7 + k * 2.4, dx = Math.cos(a) * 1.0, dz = Math.sin(a) * 1.0, ay = h * (0.35 + ((seed + k) % 4) * 0.08);
    const arm = new THREE.Mesh(sagGeo.t, m); arm.scale.set(0.8, 1.0, 0.8); arm.rotation.z = Math.PI / 2; arm.rotation.y = -a; arm.position.set(dx / 2, ay, dz / 2); g.add(arm);
    seg(dx, ay, dz, h * 0.3 + (k % 2));
  }
  return g;
}

export function tumbleweed(kit, parent, r = 0.8) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color: 0x9b7a4f, wireframe: true });
  const a = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); g.add(a);
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.75, 1), m); b.rotation.set(0.5, 0.7, 0.2); g.add(b);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.45, 0), kit.mat(0x8a6a44)); core.castShadow = true; g.add(core);
  return g;
}

// Niterói museum helpers. withFollow is copied from lucky-knot-bridge/lib.js; palm and sailboat
// are adapted from abu-simbel-relocation/lib.js; the lathe shell and jittered rock are new.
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

// Surface of revolution from [[r, y], ...]
export function lathe(kit, parent, prof, color, opts = {}) {
  const geo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), opts.seg ?? 64);
  const m = new THREE.Mesh(geo, opts.material || kit.mat(color, { unique: true, ...opts }));
  m.material.side = THREE.DoubleSide; m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}

// Jittered low-poly rock drum (top at y=0 of its group)
export function rockDrum(kit, parent, [x, z], rTop, rBot, h, seed, color = 0x8b7b69) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, 22, 4);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const rr = Math.hypot(v.x, v.z);
    if (rr < 1e-3) continue;
    const top = v.y > h / 2 - 1e-3, k = top ? 1 + (r() - 0.5) * 0.04 : 1 + (r() - 0.5) * 0.22;
    v.x *= k; v.z *= k; if (!top) v.y += (r() - 0.5) * h * 0.12; p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo.toNonIndexed(), kit.mat(color, { roughness: 1 })); m.geometry.computeVertexNormals();
  m.position.set(x, -h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

export function palm(kit, parent, [x, y, z], s = 1, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = ((seed * 37) % 10 - 5) * 0.03;
  kit.rod(g, [0, 0, 0], [lean * 8, 7, lean * 4], 0.28, 0x8a6a4a, { shadow: true });
  const top = new THREE.Vector3(lean * 8, 7, lean * 4);
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2 + seed;
    const leaf = kit.box(g, [3.6, 0.12, 0.9], 0x5f9a45, [0, 0, 0], { center: true });
    leaf.position.set(top.x + Math.cos(a) * 1.6, top.y - 0.3, top.z + Math.sin(a) * 1.6);
    leaf.rotation.set(0, -a, -0.45);
  }
  return g;
}

// Sailboat, bow along +x. size = hull length
export function sailboat(kit, parent, size = 8, hull = 0xffffff, sail = 0xfbfaf4) {
  const g = new THREE.Group(); parent.add(g);
  const k = size / 8;
  kit.box(g, [8 * k, 1.2 * k, 2.6 * k], hull, [0, -0.6 * k, 0]);
  kit.box(g, [2.6 * k, 0.8 * k, 1.8 * k], 0xe9e2d4, [-1 * k, 0.6 * k, 0]);
  kit.rod(g, [0.6 * k, 0.6 * k, 0], [0.6 * k, 11 * k, 0], 0.12 * k, 0x6b6f75);
  for (const [w, x0] of [[-4.2, 0.4], [3.4, 0.8]]) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(w * k, 0); sh.lineTo(0, 10 * k); sh.lineTo(0, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), kit.mat(sail, { unique: true })); m.material.side = THREE.DoubleSide;
    m.position.set(x0 * k, 0.9 * k, 0); m.castShadow = true; g.add(m);
  }
  const wake = kit.box(g, [12 * k, 0.05, 2.2 * k], 0xe8f4fa, [-9 * k, -1.15 * k, 0]); wake.castShadow = false;
  return g;
}

export function fold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); } }); }
export function unfold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) c.scale.set(1, 1, 1); }); }

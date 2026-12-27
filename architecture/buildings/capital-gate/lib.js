// Turning Torso helpers: follow-camera shots for the Director and a pentagon floor geometry.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  // a follow shot needs a dummy orbit so the base Director can evaluate it
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Extruded floor plate from plan points [[x,z],...]; base at y=0, height h.
export function plateGeo(pts, h, s = 1) {
  const sh = new THREE.Shape();
  pts.forEach(([x, z], n) => (n ? sh.lineTo(x * s, -z * s) : sh.moveTo(x * s, -z * s)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

// rotate a local plan point (x, z) about Y by angle a (same convention as Object3D.rotation.y)
export const rotXZ = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];

// Low-poly palm tree
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = 0.08 * Math.sin(seed * 3.1);
  kit.rod(g, [0, 0, 0], [lean * 8, 7, 0], 0.28, 0x9a7a55, { shadow: true });
  const crown = new THREE.Group(); crown.position.set(lean * 8, 7, 0); g.add(crown);
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k * Math.PI * 2 / 7 + seed; crown.add(piv);
    const leaf = kit.box(piv, [3.6, 0.12, 0.9], 0x6f9e48, [1.8, 0, 0], { center: true }); leaf.rotation.z = -0.45;
  }
  g.userData.crown = crown; return g;
}

// Surface sheet with rows along u revealed by drawRange: fn(u,v) -> [x,y,z]
export function sheet(fn, NU, NV, colorA, colorB) {
  const pos = [], col = [], idx = [];
  const cA = new THREE.Color(colorA), cB = new THREE.Color(colorB);
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { pos.push(...fn(i / NU, j / NV * 2 - 1)); const c = (i + j) % 2 ? cA : cB; col.push(c.r, c.g, c.b); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); g.userData.rowTris = NV * 6; g.userData.NU = NU;
  return g;
}

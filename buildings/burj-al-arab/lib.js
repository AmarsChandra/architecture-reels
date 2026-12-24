// Burj Al Arab helpers: instancing, palms, dhows, sail geometry.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z], s:[sx,sy,sz], r:rotY}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// low-poly date palm
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 6, 6), kit.mat(0x9a7b55)); tr.position.y = 3; tr.rotation.z = 0.06 * Math.sin(seed); tr.castShadow = true; g.add(tr);
  const fr = new THREE.Group(); fr.position.y = 6; g.add(fr);
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 7 * Math.PI * 2 + seed; fr.add(piv);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.7), kit.mat(0x5f9e48)); leaf.position.x = 1.5; leaf.rotation.z = -0.45; leaf.castShadow = true; piv.add(leaf);
  }
  g.userData.fronds = fr;
  return g;
}

// triangle (lateen) sail mesh in the local XY plane
function triGeo(a, b, c) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
  g.computeVertexNormals(); return g;
}

// wooden dhow, bow toward +x. scale ~1 => 16 m long
export function dhow(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const wood = kit.mat(0x9b6a3c), dark = kit.mat(0x6e4a2a);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 4.2), wood); hull.position.y = 0.6; hull.castShadow = true; g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5, 4), wood); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.position.set(9.3, 1.1, 0); bow.castShadow = true; g.add(bow);
  kit.box(g, [3.5, 1.6, 4.4], 0x7d5532, [-6, 1.7, 0]);
  kit.box(g, [14.4, 0.3, 4.4], 0x5a3b20, [0, 1.6, 0]);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 12, 6), dark); mast.position.set(1.5, 7.5, 0); mast.castShadow = true; g.add(mast);
  const sm = kit.mat(0xf6efe0, { roughness: 0.9 }); sm.side = THREE.DoubleSide;
  const sail = new THREE.Mesh(triGeo([-6.5, 3.6, 0], [9, 15.5, 0], [3.5, 3.2, 0]), sm); sail.castShadow = true; sail.position.z = 0.3; g.add(sail);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 17.5, 6), dark);
  yard.position.set(1.25, 9.55, 0.3); yard.rotation.z = -Math.atan2(15.5 - 3.6, 9 + 6.5) + Math.PI / 2; g.add(yard);
  g.scale.setScalar(s);
  g.userData.sail = sail;
  return g;
}

// speed/jet boat, bow toward +x
export function boat(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 1.2, 2.6], color, [0, -0.4, 0]);
  kit.box(g, [2.4, 1.1, 2], 0xf4f1ea, [-0.6, 0.8, 0]);
  const wake = kit.box(g, [12, 0.05, 2.0], 0xe8f4fa, [-9.5, -0.5, 0]); wake.castShadow = false;
  return g;
}

// beach umbrella
export function umbrella(kit, parent, [x, z], color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [0.15, 2.4, 0.15], 0xffffff, [0, 0, 0]);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.8, 8), kit.mat(color)); top.position.y = 2.6; top.castShadow = true; g.add(top);
  kit.box(g, [0.8, 0.25, 1.9], 0xffffff, [1.2, 0.2, 0]);
  return g;
}

// quadratic bezier helper
export const qb = (a, c, b, u) => a.clone().multiplyScalar((1 - u) * (1 - u)).add(c.clone().multiplyScalar(2 * u * (1 - u))).add(b.clone().multiplyScalar(u * u));

// one horizontal strip of a doubly curved surface: rows A(u) at y0 and B(u) at y1 (functions u->Vector3)
export function stripGeo(A, B, seg = 14) {
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) { const u = i / seg; pos.push(...A(u).toArray(), ...B(u).toArray()); }
  for (let i = 0; i < seg; i++) { const a = 2 * i, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

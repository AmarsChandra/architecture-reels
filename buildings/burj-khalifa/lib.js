// Burj Khalifa helpers: follow shots, banded glass material, instanced boxes, palm tree, mixer truck, Y-tower tiers.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).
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
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

export function glassTexture(top = '#c4dcea', bot = '#8fb2c8', band = '#eef3f6') {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = band; g.fillRect(0, 54, 64, 10);
  g.fillStyle = 'rgba(200,210,220,0.9)'; g.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// Box geometry whose UVs are in world units / cell, so one texture tiles evenly on boxes of any size.
// y0 offsets v so floor bands line up between stacked boxes.
export function texBoxGeo(w, h, d, cu = 4, cv = 3.4, y0 = 0) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k, [U, Vv] = dims[f];
    uv.setXY(i, uv.getX(i) * U / cu, f === 2 || f === 3 ? uv.getY(i) * Vv / cu : (uv.getY(i) * Vv + y0) / cv);
  }
  return g;
}
export function texCylGeo(r, h, seg, cv = 3.4, y0 = 0, cu = 4) {
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1), uv = g.attributes.uv;
  const circ = 2 * Math.PI * r;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ / cu, (uv.getY(i) * h + y0) / cv);
  return g;
}

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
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

// mixer truck facing +x
export function mixer(kit, parent, color = 0xf2c14e) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 0.8, 2.3], 0x3a3f47, [0, 0.6, 0]);
  kit.box(g, [2, 2.2, 2.3], color, [2.6, 1.3, 0]);
  kit.box(g, [0.1, 0.9, 1.9], 0x2d3a46, [3.62, 2.3, 0]);
  const drum = new THREE.Group(); drum.position.set(-1.0, 2.6, 0); g.add(drum);
  const d = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 4.2, 10), kit.mat(0xe8e4dc)); d.rotation.z = Math.PI / 2 + 0.18; d.castShadow = true; drum.add(d);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.8, 2.8), kit.mat(0xe86a5c)); drum.add(stripe);
  for (const xx of [-2.6, -1.2, 2.6]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(xx, 0.5, s * 1.1); g.add(w); }
  g.userData.drum = drum;
  return g;
}

// Hexagonal prism (core)
export function hexPrism(r, h) { const g = new THREE.CylinderGeometry(r, r, h, 6, 1); g.translate(0, h / 2, 0); return g; }

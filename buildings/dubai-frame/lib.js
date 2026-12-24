// Dubai Frame helpers: follow shots, glass texture, instanced boxes, palms, dhows, old-town houses, metro train.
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
export function texBoxGeo(w, h, d, cu = 4, cv = 3.4) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k, [U, Vv] = dims[f];
    uv.setXY(i, uv.getX(i) * U / cu, f === 2 || f === 3 ? uv.getY(i) * Vv / cu : uv.getY(i) * Vv / cv);
  }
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

// wooden dhow facing +x
export function dhow(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [12, 1.6, 3.4], 0x8a5a34, [0, -0.4, 0]);
  kit.box(g, [3, 1.2, 2.4], 0x6e4526, [5.6, 0.6, 0]);
  kit.box(g, [3.5, 1.6, 2.8], 0xe8dcc2, [-3, 1.2, 0]);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 8, 6), kit.mat(0x6e4526)); mast.position.set(1, 5, 0); g.add(mast);
  const sail = kit.box(g, [5, 5.5, 0.1], 0xf6efe0, [2.2, 2.8, 0]); sail.rotation.z = -0.25;
  g.scale.setScalar(s); return g;
}

// old Dubai house: low sand block + optional wind tower (barjeel)
export function oldHouses(kit, parent, list) {
  const body = [], tower = [], roof = [];
  for (const h of list) {
    body.push({ p: [h.x, h.h / 2, h.z], s: [h.w, h.h, h.d], r: h.r });
    roof.push({ p: [h.x, h.h + 0.4, h.z], s: [h.w + 0.4, 0.8, h.d + 0.4], r: h.r });
    if (h.wt) tower.push({ p: [h.x + h.w * 0.25, h.h + 3, h.z], s: [2.6, 6, 2.6], r: h.r });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe3cfa6, { unique: true }), body);
  instBoxes(g, kit.mat(0xd2b98a, { unique: true }), roof);
  instBoxes(g, kit.mat(0xc9ad7b, { unique: true }), tower);
  return g;
}

// metro train facing +x
export function train(kit, parent, cars = 5) {
  const g = new THREE.Group(); parent.add(g);
  for (let k = 0; k < cars; k++) {
    kit.box(g, [16, 3.4, 3], 0xf2f4f6, [-k * 16.6, 0, 0]);
    kit.box(g, [16.1, 1.0, 3.05], 0x2b5f8a, [-k * 16.6, 1.6, 0]);
    kit.box(g, [16.1, 0.35, 3.05], 0xd23c3c, [-k * 16.6, 0.4, 0]);
  }
  return g;
}

// short-lived wind streak (thin white bar)
export function streak(kit, parent, len = 18) {
  const m = kit.box(parent, [len, 1.1, 1.1], 0x5fb8ea, [0, 0, 0], { unique: true, transparent: true, opacity: 0.85, center: true });
  m.castShadow = false; return m;
}

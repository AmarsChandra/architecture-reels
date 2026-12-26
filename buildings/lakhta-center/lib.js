// Lakhta Center helpers: follow shots, twisting five-lobed tower skin, plates, glass texture,
// instanced boxes, mixer truck, boom pump, drilling rig, sailboat.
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

// ---- the tower form ----
export const TWIST = Math.PI / 2;
// plan radius (unit) at angle a: k = 0 square box, k = 1 five-lobed star
export function planR(a, k) {
  const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const rs = 0.86 / Math.max(c, s);
  const rt = 0.9 + 0.14 * Math.cos(5 * a);
  return rs + (rt - rs) * k;
}
export const scF = (f, taper) => 1 - taper * 0.74 * Math.pow(f, 1.35);
// form = {star, taper, twist}; [x, z] of the skin at plan angle a and height fraction f
export function skinPt(a, f, form, R0) {
  const sc = scF(f, form.taper), rot = form.twist * TWIST * f;
  const r = planR(a, form.star) * R0 * sc, b = a + rot;
  return [Math.cos(b) * r, -Math.sin(b) * r];
}
export function towerSkin(material, H, R0, L = 60, M = 100) {
  const N = (L + 1) * M, pos = new Float32Array((N + 1) * 3), uv = new Float32Array((N + 1) * 2), idx = [];
  for (let i = 0; i <= L; i++) for (let j = 0; j < M; j++) {
    const v = i * M + j; uv[v * 2] = j / M * 20; uv[v * 2 + 1] = i / L * 40;
    if (i < L) { const a = v, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  }
  for (let j = 0; j < M; j++) idx.push(L * M + j, L * M + (j + 1) % M, N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true;
  let last = '';
  mesh.userData.set = form => {
    const key = [form.star, form.taper, form.twist].map(x => x.toFixed(3)).join();
    if (key === last) return; last = key;
    for (let i = 0; i <= L; i++) {
      const f = i / L;
      for (let j = 0; j < M; j++) {
        const a = j / M * Math.PI * 2, [x, z] = skinPt(a, f, form, R0), v = (i * M + j) * 3;
        pos[v] = x; pos[v + 1] = f * H; pos[v + 2] = z;
      }
    }
    pos[N * 3] = 0; pos[N * 3 + 1] = H; pos[N * 3 + 2] = 0;
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  return mesh;
}
// flat extruded floor plate of plan k, radius R, thickness h (base at y = 0)
export function plateGeo(k, R, h, M = 60) {
  const sh = new THREE.Shape();
  for (let j = 0; j <= M; j++) { const a = j / M * Math.PI * 2, r = planR(a, k) * R; j ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  return g;
}

export function glassTexture(top = '#a9cfe6', bot = '#6f9fc0', band = '#e9f1f6', rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = band; g.fillRect(0, 54, 64, 10);
  g.fillStyle = 'rgba(40,60,80,0.45)'; g.fillRect(0, 0, 3, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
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
// truck-mounted boom pump; .userData.boom is a pivot group rotating in its local xy plane, arm along +x
export function boomPump(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 1, 2.5], 0x3a3f47, [0, 0.6, 0]);
  kit.box(g, [2.2, 2.4, 2.5], color, [3.6, 1.4, 0]);
  kit.box(g, [5, 1.2, 2.2], color, [-1, 1.6, 0]);
  const piv = new THREE.Group(); piv.position.set(-1.5, 2.8, 0); g.add(piv);
  const arm = kit.box(piv, [34, 0.9, 0.9], color, [17, -0.45, 0]); arm.castShadow = true;
  const tip = new THREE.Group(); tip.position.set(34, 0, 0); piv.add(tip);
  const hose = kit.box(tip, [0.5, 22, 0.5], 0x2a2f35, [0, -22, 0]);
  g.userData.boom = piv; g.userData.tip = tip; g.userData.hose = hose;
  return g;
}
// crawler drilling rig with a tall mast; .userData.kelly spins
export function drillRig(kit, parent, color = 0xe8a23a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [6, 1.2, 1.4], 0x2a2f35, [0, 0, -1.6]); kit.box(g, [6, 1.2, 1.4], 0x2a2f35, [0, 0, 1.6]);
  kit.box(g, [5, 2.2, 3.6], color, [-0.6, 1.2, 0]);
  kit.box(g, [1.8, 1.8, 1.8], 0x2d3a46, [1.6, 2.2, 0]);
  kit.box(g, [1.0, 22, 1.0], color, [2.6, 1.2, 0]);
  const kelly = new THREE.Group(); kelly.position.set(3.4, 0, 0); g.add(kelly);
  kit.box(kelly, [0.5, 20, 0.5], 0x8e959c, [0, 2, 0]);
  const aug = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 8), kit.mat(0x555b61)); aug.position.y = 1.6; kelly.add(aug);
  for (let k = 0; k < 4; k++) kit.box(kelly, [2.2, 0.18, 0.3], 0x3a3f47, [0, 0.7 + k * 0.6, 0]).rotation.y = k * 0.8;
  g.userData.kelly = kelly;
  return g;
}
export function sailboat(kit, parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 1.4, 2.6], color, [0, -0.4, 0]);
  kit.box(g, [3, 1, 2], 0xf4f1ea, [-1, 1, 0]);
  kit.rod(g, [0.8, 0.8, 0], [0.8, 11, 0], 0.12, 0x555555);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 9.5); sh.lineTo(-5, 0); sh.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), kit.mat(0xfdfbf5, { unique: true })); sail.material.side = THREE.DoubleSide; sail.position.set(0.7, 1.3, 0); sail.castShadow = true; g.add(sail);
  const sh2 = new THREE.Shape(); sh2.moveTo(0, 0); sh2.lineTo(0, 8); sh2.lineTo(3.4, 0); sh2.closePath();
  const jib = new THREE.Mesh(new THREE.ShapeGeometry(sh2), kit.mat(0xff6b3d, { unique: true })); jib.material.side = THREE.DoubleSide; jib.position.set(0.9, 1.3, 0.05); g.add(jib);
  return g;
}

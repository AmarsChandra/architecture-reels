// Taipei 101 helpers: follow-camera shots, notched + flared tower segments, stripe glass texture,
// instanced boxes, and props (scooter, palm, ruyi, coin, elevator car).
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
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Square plan of half-width 1 with double-step notched corners; k = notch amount 0..1 (step depth 0.125 at k = 1).
export function notchPlan(k) {
  const d = Math.max(0.004, 0.125 * k), h = 1;
  const P = [[h, h - 2 * d], [h - d, h - 2 * d], [h - d, h - d], [h - 2 * d, h - d], [h - 2 * d, h]];
  const out = [];
  for (let r = 0; r < 4; r++) for (const [x, z] of P) {
    let a = x, b = z; for (let q = 0; q < r; q++) [a, b] = [-b, a];
    out.push([a, b]);
  }
  return out;
}
// Extruded notched segment from y0 to y1, half-width hb at the bottom and ht at the top.
export function segGeo(hb, ht, y0, y1, k) {
  const sh = new THREE.Shape();
  notchPlan(k).forEach(([x, z], n) => (n ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
  sh.closePath();
  const H = y1 - y0;
  const g = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), s = hb + (ht - hb) * (y / H); p.setXYZ(i, p.getX(i) * s, y + y0, p.getZ(i) * s); }
  p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

// Glass curtain wall: horizontal floor bands every 4 m + vertical mullions.
export function glassTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#7fbcb6'); gr.addColorStop(1, '#4f8f8f');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#d9e6df'; g.fillRect(0, 50, 64, 14);
  g.fillStyle = 'rgba(30,60,60,0.55)'; g.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 0.25); t.anisotropy = 4;
  return t;
}

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Scooter with rider, facing +x
export function scooter(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.7, 0.45, 0.5], color, [0, 0.35, 0]);
  kit.box(g, [0.25, 0.9, 0.25], 0x333333, [0.7, 0.6, 0]);
  kit.box(g, [0.15, 0.1, 0.8], 0x222222, [0.72, 1.45, 0]);
  for (const x of [-0.65, 0.7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 8), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, 0); g.add(w); }
  const p = kit.person(g, [-0.2, 0.55, 0], 0.85);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat([0xf2c14e, 0xe86a5c, 0xffffff, 0x4f8fd6][Math.floor(Math.abs(color) % 4)]));
  helm.position.y = 1.58; p.add(helm);
  return g;
}

// Palm tree; returns {g, crown} so the crown can sway
export function palm(kit, parent, [x, z], h = 9) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, h, 6), kit.mat(0x9a7b58)); tr.position.y = h / 2; tr.castShadow = true; g.add(tr);
  const crown = new THREE.Group(); crown.position.y = h; g.add(crown);
  const leafGeo = new THREE.BoxGeometry(3.6, 0.12, 0.9); leafGeo.translate(1.8, 0, 0);
  for (let j = 0; j < 6; j++) { const l = new THREE.Mesh(leafGeo, kit.mat(0x5f9e47)); l.rotation.set(0, j / 6 * Math.PI * 2, -0.35 - (j % 2) * 0.25, 'YZX'); l.castShadow = true; crown.add(l); }
  return { g, crown };
}

// Ruyi (cloud-headed sceptre) relief, facing +z, about 9 m tall
export function ruyi(kit, parent, material) {
  const g = new THREE.Group(); parent.add(g);
  const sph = (r, x, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), material); m.scale.z = 0.35; m.position.set(x, y, 0); g.add(m); };
  sph(2.1, 0, 2.6); sph(1.5, -1.9, 1.6); sph(1.5, 1.9, 1.6); sph(1.1, 0, 4.4);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.5, 0.6), material); stem.position.set(0.9, -1.8, 0); stem.rotation.z = 0.35; g.add(stem);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), material); tip.scale.z = 0.4; tip.position.set(2.0, -4.7, 0); g.add(tip);
  return g;
}
// Ancient coin disc with square hole, facing +z
export function coin(kit, parent, material, r = 4) {
  const g = new THREE.Group(); parent.add(g);
  const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 24), material); d.rotation.x = Math.PI / 2; g.add(d);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.18, 6, 24), kit.mat(0x8a6414)); rim.position.z = 0.32; g.add(rim);
  const hole = new THREE.Mesh(new THREE.BoxGeometry(r * 0.45, r * 0.45, 0.7), kit.mat(0x2a3036)); g.add(hole);
  return g;
}

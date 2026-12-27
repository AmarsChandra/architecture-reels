// Citicorp Center helpers (copied from morpheus-hotel/lib.js and seagram-building/lib.js):
// follow-camera shots, instanced boxes, a yellow cab, a 2-colour sky texture.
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Yellow cab (kit.car + roof sign)
export function cab(kit, parent, color = 0xf5c518) {
  const g = kit.car(parent, [0, 0, 0], color);
  kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 1.62, 0]);
  if (color === 0xf5c518) kit.box(g, [4.22, 0.18, 1.82], 0x222222, [0, 0.7, 0]);
  return g;
}

// vertical gradient sky texture
export function skyTex(top, horizon) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.55, horizon); gr.addColorStop(1, horizon);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Grand Coulee Dam helpers: valley constants, instanced boxes, excavator, HUD placement.
import * as THREE from 'three';

// 1 unit ≈ 2 m. The Columbia runs along +X (downstream). East bank is +Z (the mud hill), west bank -Z.
export const H = 60;                        // dam height (scaled)
export const RIM = 74;                      // plateau height (= top of the last 6-unit terrace layer)
export const hw = y => 100 + 1.1 * y;       // valley half-width at height y
export const thick = y => 7 + 38 * Math.pow(Math.max(0, 1 - y / H), 1.3);  // gravity profile, upstream face at x = 0
export const PIT = { x0: -20, x1: 60, z0: 52, z1: 100, floor: -14 };
export const ARCH = { cx: 20, cz: 46, r: 58, a: 0.75 };   // frozen arch, convex toward the hill (+Z)
export const archPt = (u, r = ARCH.r) => { const a = (u * 2 - 1) * ARCH.a; return [ARCH.cx + Math.sin(a) * r, ARCH.cz + Math.cos(a) * r, a]; };

// instanced boxes with per-instance colour: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:hex}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    m.setColorAt(i, col.set(o.c ?? 0xffffff));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// low-poly excavator; returns group with .anim(t, phase, dig)
export function excavator(parent, kit, [x, y, z], rotY = 0, color = 0xf2b632) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [6.4, 1.4, 4.6], 0x2f3236, [0, 0, 0]);
  const top = new THREE.Group(); top.position.y = 1.4; g.add(top);
  kit.box(top, [5, 2.4, 4], color, [-0.6, 0, 0]);
  kit.box(top, [2.2, 2.2, 2], color, [0.9, 2.4, -0.9]);
  kit.box(top, [1.6, 1.4, 1.9], 0x2d3a46, [1.3, 2.8, -0.9]);
  const boom = new THREE.Group(); boom.position.set(1.6, 2.2, 0.6); top.add(boom);
  kit.box(boom, [7, 1, 1], color, [3.5, -0.5, 0]);
  const stick = new THREE.Group(); stick.position.set(7, 0, 0); boom.add(stick);
  kit.box(stick, [5, 0.8, 0.8], color, [2.5, -0.4, 0]);
  const bucket = new THREE.Group(); bucket.position.set(5, 0, 0); stick.add(bucket);
  kit.box(bucket, [1.8, 1.6, 2], 0x3a3f47, [0.6, -0.8, 0]);
  g.userData.anim = (t, ph = 0, amp = 1) => {
    const s = Math.sin(t * 2.4 + ph);
    top.rotation.y = 0.5 * Math.sin(t * 1.2 + ph) * amp;
    boom.rotation.z = 0.15 + 0.35 * s * amp;
    stick.rotation.z = -1.0 - 0.45 * Math.sin(t * 2.4 + ph + 1.2) * amp;
    bucket.rotation.z = -0.8 + 0.6 * Math.sin(t * 2.4 + ph + 2.2) * amp;
  };
  g.userData.anim(0);
  return g;
}

// place a sprite at a fixed spot on screen (ndc x,y of its anchor), sized as a fraction of frame height
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(camera, s, nx, ny, frac, D = 30) {
  camera.updateMatrixWorld();
  camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const b = s.userData.baseScale, k = s.userData.pk ?? 1, h = frac * 2 * half;
  s.scale.set(h * b.x / b.y * k, h * k, 1);
  // anchor (sprite.center) sits at the given ndc point
  s.position.copy(camera.position).addScaledVector(_f, D).addScaledVector(_r, nx * half).addScaledVector(_u, ny * half);
  s.updateMatrixWorld();
}

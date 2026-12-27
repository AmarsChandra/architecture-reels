// Houston Astrodome helpers: follow shots + post-camera hooks, HUD overlays, dome geometry, instanced parts.
import * as THREE from 'three';

// Director wrapper: shots with fn(t,u)->{pos,look}, plus hooks that run after the camera is placed (HUD overlays).
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite pinned to a screen spot (NDC sx, sy; y up), height = frac of frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- dome: spherical cap, rim radius 98 m at y = 40, crown at y = 63 ----------
export const DOME = { rim: 98, yRim: 40, yTop: 63 };
DOME.R = (DOME.rim ** 2 + (DOME.yTop - DOME.yRim) ** 2) / (2 * (DOME.yTop - DOME.yRim));
DOME.yc = DOME.yTop - DOME.R;
DOME.thMax = Math.asin(DOME.rim / DOME.R);
export const domePt = (th, ph, off = 0) => new THREE.Vector3((DOME.R + off) * Math.sin(th) * Math.cos(ph), DOME.yc + (DOME.R + off) * Math.cos(th), (DOME.R + off) * Math.sin(th) * Math.sin(ph));
export const domeY = r => DOME.yc + Math.sqrt(Math.max(0, DOME.R ** 2 - r * r));

// ---------- seating bowl ----------
export const BOWL = { r0: 64, r1: 98, y0: 1.5, y1: 34.5, steps: 18 };
export const stepR = k => BOWL.r0 + (BOWL.r1 - BOWL.r0) * k / BOWL.steps;
export const stepY = k => BOWL.y0 + (BOWL.y1 - BOWL.y0) * k / BOWL.steps;

// Instanced unit-cylinder "members" between point pairs
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function memberMesh(parent, material, pairs, radius) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 5); geo.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, material, pairs.length);
  pairs.forEach(([A, B], i) => {
    _d.subVectors(B, A); const len = _d.length();
    _o.position.copy(A); _o.quaternion.setFromUnitVectors(_up, _d.normalize()); _o.scale.set(radius, len, radius); _o.updateMatrix();
    m.setMatrixAt(i, _o.matrix);
  });
  m.castShadow = false; m.receiveShadow = false; parent.add(m); return m;
}

// Canvas texture of the white exterior lattice facade
export function facadeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#fbfaf6'; g.lineWidth = 14;
  for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k * 128 + 256, 0); g.lineTo(k * 128, 256); g.stroke(); }
  g.fillStyle = '#8f9aa5'; g.fillRect(0, 200, 256, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 1); return t;
}
// striped artificial-turf texture
export function turfTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#2fae3f' : '#3cc24c'; g.fillRect(0, k * 32, 256, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
}
// soft radial glow (for glare / sun)
export function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,245,1)'); gr.addColorStop(0.25, 'rgba(255,250,215,0.85)'); gr.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// recolour a kit.person
export function tint(kit, p, body, head) {
  const ms = p.children.filter(o => o.isMesh);
  if (ms[0]) ms[0].material = kit.mat(body); if (ms[1] && head != null) ms[1].material = kit.mat(head);
  return p;
}

// low-poly chiller unit with a spinning fan; returns {g, fans}
export function chiller(kit, parent, [x, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [16, 6, 8], 0x9fb4c4, [0, 0, 0]);
  kit.box(g, [16.4, 0.5, 8.4], 0x6f8597, [0, 6, 0]);
  for (let k = 0; k < 6; k++) kit.box(g, [0.3, 4.5, 8.2], 0x7d93a5, [-7 + k * 2.8, 0.6, 0]);
  const fans = [];
  for (const fx of [-4, 4]) {
    kit.rod(g, [fx, 6.2, 0], [fx, 7.2, 0], 2.9, 0x4f5f6c);
    const f = new THREE.Group(); f.position.set(fx, 7.4, 0); g.add(f);
    for (let b = 0; b < 4; b++) { const bl = kit.box(f, [5.2, 0.15, 0.9], 0x2d3740, [0, 0, 0], { center: true }); bl.rotation.y = b * Math.PI / 4; bl.rotation.x = 0.35; }
    kit.box(f, [1, 0.5, 1], 0xdfe6ec, [0, 0, 0], { center: true });
    fans.push(f);
  }
  return { g, fans };
}

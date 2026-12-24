// Zeitz MOCAA helpers: instanced boxes, the corn-kernel carve test, a faceted "pillow" window geometry.
import * as THREE from 'three';

// silo grid: 7 x 6 = 42 tubes, 5.6 m pitch, rings of 1.5 m, 30 m tall
export const COLS = 7, ROWS = 6, PITCH = 5.6, R = 2.7, RH = 1.5, NR = 20, H = NR * RH;
export const tubes = [];
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) tubes.push({ i, j, x: (i - (COLS - 1) / 2) * PITCH, z: (j - (ROWS - 1) / 2) * PITCH });

// the atrium: one grain of corn, scaled up (wider at the top, narrow at the bottom)
export const KER = { cy: 15, rx: 13, ry: 17, rz: 10.5 };
export const kernelW = v => Math.sqrt(Math.max(0, 1 - v * v)) * (0.9 + 0.15 * v);
export function inKernel(x, y, z) {
  const v = (y - KER.cy) / KER.ry; if (Math.abs(v) >= 1) return false;
  const w = kernelW(v); return (x / KER.rx) ** 2 + (z / KER.rz) ** 2 < w * w;
}
export function kernelGeo() {
  const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position;
  for (let n = 0; n < p.count; n++) { const v = p.getY(n), f = 0.9 + 0.15 * v; p.setX(n, p.getX(n) * f); p.setZ(n, p.getZ(n) * f); }
  g.computeVertexNormals(); return g;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// faceted pillow: low-poly sphere, flat-shaded (scaled per window)
export const pillowGeo = () => new THREE.SphereGeometry(0.5, 6, 4);

// updatable text sprite
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

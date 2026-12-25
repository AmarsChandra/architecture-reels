// Bank of China Tower helpers: instanced boxes, triangular shaft prisms, wedges, glass texture,
// screen-anchored overlays and a caption-band guard for labels.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Triangular shaft: plan triangle p1, p2 (outer edge) and centre o, from y=0 to h at the outer edge,
// h + rise at the centre (sloped glass roof). UVs in metres / tile so a repeating glass texture lines up.
export function shaftGeo(p1, p2, o, h, rise, tileW = 12, tileH = 16) {
  const pos = [], uv = [];
  const quad = (a, b, ya0, ya1, yb0, yb1, u0) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u1 = u0 + len / tileW;
    const A0 = [a[0], ya0, a[1]], B0 = [b[0], yb0, b[1]], B1 = [b[0], yb1, b[1]], A1 = [a[0], ya1, a[1]];
    pos.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1);
    uv.push(u0, ya0 / tileH, u1, yb0 / tileH, u1, yb1 / tileH, u0, ya0 / tileH, u1, yb1 / tileH, u0, ya1 / tileH);
  };
  quad(p1, p2, 0, h, 0, h, 0);                 // outer face
  quad(p2, o, 0, h, 0, h + rise, 0);           // inner faces
  quad(o, p1, 0, h + rise, 0, h, 0);
  pos.push(p1[0], h, p1[1], p2[0], h, p2[1], o[0], h + rise, o[1]);   // sloped roof
  uv.push(0, 0, 3, 0, 1.5, 2);
  pos.push(p1[0], 0, p1[1], o[0], 0, o[1], p2[0], 0, p2[1]);
  uv.push(0, 0, 0, 0, 0, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

// box whose top slopes along z: height h0 at z = -d/2, h1 at z = +d/2 (base at y = 0)
export function wedgeGeo(w, d, h0, h1) {
  const g = new THREE.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setY(i, p.getZ(i) < 0 ? h0 : h1);
  g.computeVertexNormals(); return g;
}

// blue-grey curtain wall with white mullions: one tile = 12 m wide x 4 floors
export function glassTexture(THREE_, seed = 1) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 256;
  const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) {
    const l = 92 + Math.floor(r() * 34);
    g.fillStyle = `rgb(${l - 30},${l + 8},${l + 40})`; g.fillRect(k * 48, f * 64, 48, 64);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(k * 48 + 4, f * 64 + 6, 14, 52);
  }
  g.fillStyle = '#dfe6ec';
  for (let f = 0; f <= 4; f++) g.fillRect(0, f * 64 - 4, 192, 8);
  for (let k = 0; k <= 4; k++) g.fillRect(k * 48 - 2, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// arrow along +z (shaft rod + cone head) of length L
export function arrow(parent, L, r, material) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 0.75, 10), material); s.rotation.x = Math.PI / 2; s.position.z = L * 0.375;
  const h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, L * 0.3, 12), material); h.rotation.x = Math.PI / 2; h.position.z = L * 0.85;
  g.add(s, h); parent.add(g); return g;
}

// Place a sprite at a fixed spot on screen (fx, fy: 0..1 from left / top; fh: height as a fraction of frame), scaled by k.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(cam, s, fx, fy, fh, k = 1, d = 40) {
  cam.updateMatrixWorld();
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const b = s.userData.baseScale || (s.userData.baseScale = s.scale.clone());
  const asp = b.x / b.y, H = fh * 2 * half * Math.max(0.001, k);
  s.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, (fx - 0.5) * 2 * half).addScaledVector(_u, (0.5 - fy) * 2 * half);
  s.scale.set(H * asp, H, 1); s.visible = k > 0.001;
}

// Keep a world-anchored sprite out of the caption band (fraction 0..1 from the top). Moves it along camera-up.
export function avoidBand(cam, s, b0 = 0.39, b1 = 0.61) {
  if (!s.visible) return;
  cam.updateMatrixWorld();
  cam.getWorldDirection(_f); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const v = s.position.clone(); if (s.parent && s.parent !== null) s.parent.localToWorld(v);
  const d = v.clone().sub(cam.position).dot(_f); if (d <= 0.5) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const p = v.clone().project(cam); const cy = (1 - p.y) / 2;           // centre-anchor y as fraction from top
  const hFrac = s.scale.y / (2 * half);
  const top = cy - (1 - s.center.y) * hFrac, bot = cy + s.center.y * hFrac;
  if (bot < b0 || top > b1) return;
  const mid = (top + bot) / 2;
  const dy = mid < 0.5 ? b0 - bot : b1 - top;                            // + = move down the screen
  const wv = _u.clone().multiplyScalar(-dy * 2 * half);
  if (s.parent) { const w = v.add(wv); s.position.copy(s.parent.worldToLocal(w)); } else s.position.add(wv);
}

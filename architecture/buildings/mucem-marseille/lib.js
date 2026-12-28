// MuCEM helpers. sm / stdMat / instanced / reinstance / makeDirector / hudP / liveLabel / canvasTex / streakTex / hipRoofGeo
// adapted from the yerebatan-cistern project lib. New: tileable Voronoi "concrete lace" texture, lace-tan texture,
// stone and glass-mullion textures.
import * as THREE from 'three';

export const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export function stdMat(color = 0xffffff, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.9, metalness: o.metalness ?? 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1, map: o.map || null, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, depthWrite: o.depthWrite ?? true, alphaTest: o.alphaTest ?? 0 });
}

export function instanced(parent, geo, material, items, { cast = true, recv = true } = {}) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length)); m.castShadow = cast; m.receiveShadow = recv;
  const d = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, c.set(o.c)); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true; m.count = items.length; parent.add(m); m.userData.items = items; m.frustumCulled = false; return m;
}
export function reinstance(m, fn) {
  const d = new THREE.Object3D();
  m.userData.items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); fn(o, i, d); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.instanceMatrix.needsUpdate = true;
}

export function makeDirector(anim, camera, post = () => {}) {
  class Dir2 extends anim.Director {
    add(shot) { if (shot.path && !shot.from) { shot.from = shot.to = { pos: [0, 0, 1], look: [0, 0, 0] }; } return super.add(shot); }
    apply(t) {
      const i = super.apply(t), s = this.shots[i];
      if (s.path) {
        const t1 = this.shots[i + 1] ? this.shots[i + 1].t0 : s.t0 + 6, u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
        const { pos, look, roll } = s.path(u, t); this.cam.position.set(...pos); this.cam.lookAt(...look); if (roll) this.cam.rotateZ(roll);
      }
      this.cam.updateMatrixWorld(); post(t, this.cam, i); return i;
    }
  }
  return new Dir2(camera, { push: 0, drift: 0 });
}

export function hudP(sprite, cam, sx, sy, frac, k = 1, dist = 6) {
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const halfH = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), halfV = halfH / cam.aspect;
  sprite.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, sx * halfH).addScaledVector(u, sy * halfV);
  const b = sprite.userData.baseScale; let h = frac * 2 * halfV;
  const maxW = 2 * halfH * 0.86; if (h * b.x / b.y > maxW) h = maxW * b.y / b.x;
  h *= Math.max(1e-3, k);
  sprite.scale.set(h * b.x / b.y, h, 1); sprite.visible = k > 0.001;
}

export function liveLabel(parent, { color = '#ffffff', stroke = 'rgba(0,0,0,0.6)', maxChars = 14 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.scale.set(c.width / c.height, 1, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

export function canvasTex(draw, seed = 1, w = 256, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  draw(g, r, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function streakTex(seed = 1, { base = '#3f93c4', streak = 'rgba(235,248,255,0.75)', dark = 'rgba(20,70,110,0.45)', n = 70, w = 128, h = 256, len = 40 } = {}) {
  return canvasTex((g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, h, w);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, l = len * (0.4 + r()), th = 1.5 + r() * 3.5;
      g.fillStyle = i % 3 ? streak : dark;
      g.fillRect(y, x, l, th); if (y + l > h) g.fillRect(y - h, x, l, th);
    }
  }, seed, h, w);
}
export const stoneTex = () => canvasTex((g, r, S) => {
  g.fillStyle = '#e2d6bf'; g.fillRect(0, 0, S, S);
  const bh = 20;
  for (let y = 0, row = 0; y < S; y += bh, row++) for (let x = -(row % 2) * 24; x < S; x += 48) { const v = 0.82 + r() * 0.18; g.fillStyle = `rgb(${Math.floor(226 * v)},${Math.floor(208 * v)},${Math.floor(176 * v)})`; g.fillRect(x + 2, y + 2, 44, bh - 4); }
  for (let i = 0; i < 1500; i++) { const v = Math.floor(120 + r() * 100); g.fillStyle = `rgba(${v},${v - 10},${v - 25},0.5)`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
}, 13);
export const paveTex = () => canvasTex((g, r, S) => {
  g.fillStyle = '#cfc8bb'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 64) { const v = Math.floor(185 + r() * 50); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x + 1.5, y + 1.5, 61, 29); }
  for (let i = 0; i < 1600; i++) { const v = Math.floor(130 + r() * 100); g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(r() * S, r() * S, 1.5, 1.5); }
}, 9);
export const mullionTex = () => canvasTex((g, r, W, H) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#3a4650'; for (let x = 0; x <= W; x += 32) g.fillRect(x - 2, 0, 4, H); for (let y = 0; y <= H; y += 64) g.fillRect(0, y - 3, W, 6);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(r() * W, r() * H, 2, 18); }
}, 21, 128, 128);

// Tileable Voronoi lace mask: returns Float32 rib mask (1 = concrete, 0 = hole) of size w x h.
function laceMask(w, h, seed = 7, nSeeds = 18, th = 0.085) {
  let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const pts = Array.from({ length: nSeeds }, () => [r(), r(), 0.6 + r() * 0.8]);
  const m = new Float32Array(w * h), asp = w / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h; let d1 = 9, d2 = 9;
    for (const [px, py, k] of pts) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const dx = (u - px - ox) * asp, dy = v - py - oy, d = Math.sqrt(dx * dx + dy * dy) * k;
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const thick = th * (0.7 + 0.6 * Math.sin(u * 19 + v * 7) ** 2);
    m[y * w + x] = (d2 - d1 < thick) ? 1 : 0;
  }
  return m;
}
const _laceCache = {};
function getMask(w, h, seed) { const k = `${w}x${h}x${seed}`; return _laceCache[k] || (_laceCache[k] = laceMask(w, h, seed)); }
// concrete lace texture for a 2:1 panel (alpha = holes)
export function laceTex(seed = 7, w = 256, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const img = g.createImageData(w, h), m = getMask(w, h, seed);
  let sd = 3; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < w * h; i++) { const v = 200 + Math.floor(r() * 40); img.data[i * 4] = v; img.data[i * 4 + 1] = v - 3; img.data[i * 4 + 2] = v - 8; img.data[i * 4 + 3] = m[i] ? 255 : 0; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// tan texture for Gus: pale where the lace shaded him, tanned in the holes
export function tanTex(seed = 7, w = 256, h = 128, base = [141, 149, 163], tan = [176, 112, 62]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const img = g.createImageData(w, h), m = getMask(w, h, seed);
  for (let i = 0; i < w * h; i++) { const col = m[i] ? base : tan; img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}

export function hipRoofGeo() { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; }

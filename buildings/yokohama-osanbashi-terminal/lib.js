// Osanbashi helpers: follow-camera shots, screen-space overlays, rods, facade textures, textured blocks,
// instanced meshes (withFollow/screenPlace/setRod/facadeTex pattern copied from kyoto-station/lib.js),
// plus deck/ship textures and an updatable heightfield surface for the folding roof.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
// world point -> screen (-1..1, y up)
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, a, b) {
  _d.copy(b).sub(a); const len = Math.max(1e-3, _d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}
export function unitRod(parent, r, material, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = true; parent.add(m); return m;
}

export function facadeTex({ bays = 4, floors = 4, wall = '#d6dde3', glass = '#5f7f9c', glass2 = '#7f9db6', seed = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bw = 256 / bays, fh = 256 / floors;
  for (let i = 0; i < bays; i++) for (let j = 0; j < floors; j++) {
    const v = r();
    g.fillStyle = v < 0.15 ? '#3d566e' : v < 0.3 ? glass2 : glass;
    g.fillRect(i * bw + bw * 0.08, j * fh + fh * 0.18, bw * 0.84, fh * 0.66);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(i * bw + bw * 0.08, j * fh + fh * 0.18, bw * 0.3, fh * 0.66);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
export function texMat(tex, rx, ry, opts = {}) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  return new THREE.MeshStandardMaterial({ map: t, roughness: opts.roughness ?? 0.55, metalness: opts.metalness ?? 0.1 });
}
// Box with facade texture on the four sides (bay = metres per texture tile) and a plain roof.
export function block(parent, kit, [w, h, d], [x, y, z], tex, { bay = 14, story = 16, roof = 0xbfc3c4 } = {}) {
  const side = texMat(tex, Math.max(1, w / bay), Math.max(1, h / story)), end = texMat(tex, Math.max(1, d / bay), Math.max(1, h / story));
  const top = kit.mat(roof);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [end, end, top, top, side, side]);
  m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// Label sprite whose text can change each frame (same look as kit.label).
export function counterLabel(parent, sample, worldH = 4) {
  const px = 160, c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `800 ${px}px "Poppins"`; c.width = Math.ceil(g.measureText(sample).width) + 120; c.height = px * 1.5;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; parent.add(s);
  let cur = null;
  s.userData.setText = txt => {
    if (txt === cur) return; cur = txt;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(txt, c.width / 2, c.height / 2);
    g.fillStyle = '#ffffff'; g.fillText(txt, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  s.userData.setText(sample);
  return s;
}

// Wooden deck planks (long boards along u), tiles with RepeatWrapping.
export function plankTex(seed = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = 12, ph = 256 / n;
  for (let j = 0; j < n; j++) {
    let x = -r() * 120;
    while (x < 256) {
      const L = 70 + r() * 110, v = r();
      g.fillStyle = v < 0.33 ? '#a0703f' : v < 0.66 ? '#b5824c' : '#8f6237';
      g.fillRect(x, j * ph, L, ph); g.fillStyle = 'rgba(40,22,10,0.85)'; g.fillRect(x, j * ph, 2, ph);
      x += L;
    }
    g.fillStyle = 'rgba(40,22,10,0.9)'; g.fillRect(0, j * ph + ph - 2, 256, 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// Cruise-ship skins: rows of balconies / portholes, high contrast. kind: 'balcony' | 'hull'
export function shipTex(kind = 'balcony', seed = 5) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, 512, 256);
  if (kind === 'balcony') {
    const rows = 8, rh = 256 / rows, cw = 512 / 24;
    for (let j = 0; j < rows; j++) for (let i = 0; i < 24; i++) {
      g.fillStyle = r() < 0.2 ? '#4a6b86' : '#24384c'; g.fillRect(i * cw + 2, j * rh + 4, cw - 4, rh * 0.62);
      g.fillStyle = 'rgba(160,200,230,0.55)'; g.fillRect(i * cw + 2, j * rh + rh * 0.5, cw - 4, rh * 0.2);
      g.fillStyle = '#d9dde0'; g.fillRect(i * cw, j * rh, 2, rh);
    }
  } else {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 40; i++) {
      g.fillStyle = '#26323d'; g.beginPath(); g.arc(i * 12.8 + 6, 50 + j * 60, 4.2, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#1f3a5c'; g.fillRect(0, 226, 512, 30);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// Faceted (flat-shaded) surface over a grid of xs * zs. surf.update(fy) sets y = fy(x, z); uv = world x,z / tile.
export function heightSurf(xs, zs, material, tile = 4, tint = false) {
  const tris = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const a = [xs[i], zs[j]], b = [xs[i + 1], zs[j]], c = [xs[i + 1], zs[j + 1]], d = [xs[i], zs[j + 1]];
    if ((i + j) % 2) tris.push(a, d, b, b, d, c); else tris.push(a, d, c, a, c, b);
  }
  const pos = new Float32Array(tris.length * 3), uv = new Float32Array(tris.length * 2);
  tris.forEach(([x, z], k) => { pos[k * 3] = x; pos[k * 3 + 2] = z; uv[k * 2] = x / tile; uv[k * 2 + 1] = z / tile; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (tint) {   // alternate face tones so the folds read like origami
    const col = new Float32Array(tris.length * 3);
    for (let k = 0; k < tris.length; k++) { const f = Math.floor(k / 3), v = [1, 0.8, 0.92, 0.72][f % 4]; col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = v; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  let last = null;
  m.userData.update = (fy, key) => {
    if (key !== undefined && key === last) return; last = key;
    const p = geo.attributes.position.array;
    for (let k = 0; k < p.length; k += 3) p[k + 1] = fy(p[k], p[k + 2]);
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// Lawn: mowing stripes + speckle so grass never reads as a flat fill.
export function grassTex(seed = 2) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < 4; j++) { g.fillStyle = j % 2 ? '#7fbc62' : '#94cc74'; g.fillRect(0, j * 32, 128, 32); }
  for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(60,110,40,0.55)' : 'rgba(190,230,150,0.5)'; g.fillRect(r() * 128, r() * 128, 2, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

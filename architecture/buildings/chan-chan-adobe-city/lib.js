// Chan Chan helpers: tapered adobe walls, textures, instanced meshes, HUD labels, follow shots.
// (hud / withFollow adapted from shushtar-water-mills/lib.js; inst / rockGeo / liveLabel from chankillo/lib.js)
import * as THREE from 'three';

// ---------- canvas textures ----------
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4;
  return t;
}
// mud-brick courses (one texture tile = 3 m x 3 m)
export function brickTex(seed = 1) {
  let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9a274'; g.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * 32;
      for (let x = -64; x < w + 64; x += 64) {
        const v = 0.82 + r() * 0.34; g.fillStyle = `rgb(${Math.round(205 * v)},${Math.round(166 * v)},${Math.round(120 * v)})`;
        g.fillRect(x + off + 2, y * rh + 2, 60, rh - 4);
      }
      g.fillStyle = 'rgba(105,70,40,0.8)'; g.fillRect(0, y * rh, w, 3);
    }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,60,35,${0.1 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  });
}
// sand speckle (one tile = 6 m)
export function sandTex(seed = 3) {
  let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e2c99c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const d = r(); g.fillStyle = d < 0.5 ? `rgba(130,95,55,${0.3 + r() * 0.4})` : `rgba(255,248,228,${0.35 + r() * 0.4})`;
      const z = 1 + r() * 4; g.fillRect(r() * w, r() * h, z, z);
    }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(160,120,75,0.38)'; g.lineWidth = 4; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 14, w * 0.6, y - 14, w, y + r() * 6); g.stroke(); }
  }, [1 / 6, 1 / 6]);
}
// parchment map with nine identical rectangles
export function mapTex() {
  return canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#f1e1b8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7a5530'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#d9b27a'; g.lineWidth = 7;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = 46 + i * 150, y = 40 + j * 110; g.fillRect(x, y, 120, 86); g.strokeRect(x, y, 120, 86); }
    g.fillStyle = '#2f6fd0'; g.beginPath(); g.arc(256, 260, 12, 0, Math.PI * 2); g.fill();
  });
}
// corrugated roof sheet
export function roofTex() {
  return canvasTex(64, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#9aa3a8'); gr.addColorStop(0.5, '#d9dee0'); gr.addColorStop(1, '#9aa3a8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, [30, 1]);
}

// ---------- tapered (triangular-section) wall: length L along local x, height h, base b0, top b1 ----------
export function taperGeo(L, h, b0, b1, segL = 1, uvScale = 3) {
  const g = new THREE.BoxGeometry(L, h, b0, segL, 1, 1); g.translate(0, h / 2, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2) p.setZ(i, p.getZ(i) * b1 / b0);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / uvScale, uv.getY(i) * h / uvScale);
  g.computeVertexNormals(); return g;
}
export function wallBetween(parent, material, x0, z0, x1, z1, h, b0, b1) {
  const L = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(taperGeo(L + b0 * 0.5, h, b0, b1), material);
  m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- instanced meshes: list of {p:[x,y,z], s:[w,h,d], r?:rotY, c?:color} ----------
export function inst(parent, material, list, geo, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c !== undefined) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// lumpy low-poly rock (unit size, base near y=0)
export function rockGeo(r) {
  const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, 0.75 + r() * 0.5);
    const f = seen.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.7, p.getZ(i) * f);
  }
  g.translate(0, 0.35, 0); g.computeVertexNormals(); return g;
}
// text sprite whose text can change (counters)
export function liveLabel(parent, worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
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

// ---------- HUD: sprites in screen space. nx, ny in -1..1 of the logical (width-based) square; hFrac = height as a fraction of frame width.
// Real portrait NDC y = ny * 9/16, so the caption band (real |y| < 0.1) is |ny| < 0.18; labels belong at ny 0.55..1.35.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(cam, s, nx, ny, hFrac, k = 1, d = 12) {
  cam.updateMatrixWorld();
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(_f);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, nx * half).addScaledVector(_u, ny * half);
  const b = s.userData.hudBase || (s.userData.hudBase = s.scale.clone());
  const hh = hFrac * 2 * half * Math.max(0.001, k);
  s.scale.set(b.x / b.y * hh, hh, 1);
  s.visible = k > 0.001;
}
// hud coords (nx, ny as used by hud()) of a world point, valid while cam.fov holds the logical (horizontal) fov
const _p = new THREE.Vector3();
export function toScreen(cam, p) { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); _p.set(...p).project(cam); return [_p.x * cam.aspect, _p.y, _p.z]; }

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t1 ?? s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn, fov, t1) => dir.add({ t0, t1, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

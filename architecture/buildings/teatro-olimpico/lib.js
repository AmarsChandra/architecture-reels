// Teatro Olimpico helpers. withFollow / screenPlace / inst / speckTex / paveTex adapted from persepolis/lib.js;
// new: stucco facade texture, ashlar texture, plank texture, plan-drawing texture.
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

// Overlay sprite in camera space: ox in -1..1 (fraction of half width), oy in -1.78..1.78, frac = height / frame width.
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

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

const rnd = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const canvasTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const shade = (hex, v) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, v); return '#' + c.getHexString(); };

export function speckTex(base, cols, { n = 600, rmin = 4, rmax = 16, seed = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < n; k++) {
    const x = r() * 256, y = r() * 256, rad = rmin + r() * (rmax - rmin); g.fillStyle = cols[k % cols.length];
    for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rad, rad * 0.7, r() * 3, 0, 6.3); g.fill(); }
  }
  return canvasTex(c);
}

export function paveTex(base, seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#7d6f5c'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < 256; x += 32) {
    const v = (r() - 0.5) * 34; g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`;
    g.fillRect(x + 2, y + 2, 28, 28); if (x < 0) g.fillRect(x + 256 + 2, y + 2, 28, 28);
  }
  return canvasTex(c);
}

// Renaissance stucco house front: windows with pediments, a door, string courses, cornice. Facade fills the canvas.
export function facadeTex(base, seed = 1, { cols = 3, rows = 3 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,250,235' : '90,70,50'},${0.05 + r() * 0.06})`; g.fillRect(r() * 256, r() * 512, 2 + r() * 6, 2 + r() * 6); }
  // rusticated ground floor
  g.fillStyle = shade(base, -0.08); g.fillRect(0, 380, 256, 132);
  g.strokeStyle = shade(base, -0.2); g.lineWidth = 3;
  for (let y = 392; y < 512; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  // cornice + string courses
  g.fillStyle = '#f2ead8'; g.fillRect(0, 0, 256, 26); g.fillStyle = 'rgba(60,40,20,0.35)'; g.fillRect(0, 26, 256, 8);
  g.fillStyle = '#efe6d2'; g.fillRect(0, 372, 256, 10); g.fillRect(0, 200, 256, 8);
  // windows
  const ww = 256 / cols;
  for (let row = 0; row < rows - 1; row++) for (let k = 0; k < cols; k++) {
    const cx = ww * (k + 0.5), y0 = 60 + row * 170, w = ww * 0.42, h = 96;
    g.fillStyle = '#efe6d2'; g.fillRect(cx - w / 2 - 7, y0 - 7, w + 14, h + 14);
    g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(cx - w / 2 - 12, y0 - 8); g.lineTo(cx, y0 - 30); g.lineTo(cx + w / 2 + 12, y0 - 8); g.fill();
    g.fillStyle = '#3a2f2a'; g.fillRect(cx - w / 2, y0, w, h);
    g.fillStyle = '#5a4a40'; g.fillRect(cx - 2, y0, 4, h); g.fillRect(cx - w / 2, y0 + h * 0.45, w, 4);
    g.fillStyle = '#e9dfc9'; g.fillRect(cx - w / 2 - 10, y0 + h + 4, w + 20, 8);
  }
  // door with arch
  g.fillStyle = '#efe6d2'; g.beginPath(); g.arc(128, 440, 40, Math.PI, 0); g.lineTo(168, 512); g.lineTo(88, 512); g.fill();
  g.fillStyle = '#4a3324'; g.beginPath(); g.arc(128, 444, 30, Math.PI, 0); g.lineTo(158, 512); g.lineTo(98, 512); g.fill();
  return canvasTex(c);
}

// Cut-stone ashlar blocks
export function ashlarTex(base = '#e6dcc6', seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#b4a68c'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) {
    g.fillStyle = shade(base, (r() - 0.5) * 0.06); g.fillRect(x + 2, y + 2, 60, 28); if (x < 0) g.fillRect(x + 258, y + 2, 60, 28);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 4, y + 3, 56, 3);
  }
  return canvasTex(c);
}

// Wooden planks (stage floor, seating, raw frame)
export function plankTex(base = '#a8743f', seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  for (let y = 0; y < 256; y += 21) {
    g.fillStyle = shade(base, (r() - 0.5) * 0.08); g.fillRect(0, y, 256, 20);
    g.fillStyle = 'rgba(50,30,15,0.5)'; g.fillRect(0, y + 20, 256, 1.5);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(60,35,15,${0.1 + r() * 0.12})`; g.fillRect(r() * 256, y + 3 + r() * 14, 20 + r() * 50, 1.5); }
    const j = r() * 256; g.fillStyle = 'rgba(50,30,15,0.5)'; g.fillRect(j, y, 1.5, 20);
  }
  return canvasTex(c);
}

// Architect's plan on paper: half-oval seating, stage, fanning streets
export function planTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d');
  g.fillStyle = '#f1e6c8'; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = '#5a3d22'; g.lineWidth = 3;
  for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(256, 230, 90 + k * 14, 60 + k * 10, 0, 0, Math.PI); g.stroke(); }
  g.strokeRect(96, 196, 320, 34); g.lineWidth = 6; g.beginPath(); g.moveTo(96, 196); g.lineTo(416, 196); g.stroke();
  g.lineWidth = 2.5;
  for (const [x, a] of [[256, 0], [240, -0.6], [272, 0.6], [180, -0.15], [332, 0.15], [120, -0.3], [392, 0.3]]) {
    g.beginPath(); g.moveTo(x, 196); g.lineTo(x + Math.sin(a) * 120, 196 - Math.cos(a) * 120); g.stroke();
  }
  g.fillStyle = '#5a3d22'; g.font = 'bold 26px serif'; g.fillText('THEATRVM', 190, 40);
  return canvasTex(c);
}

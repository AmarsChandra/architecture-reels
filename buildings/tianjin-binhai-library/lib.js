// Tianjin Binhai Library helpers: follow-camera shots (pattern from copenhill/lib.js), eye profile, book textures.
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

// Building box (metres): x = length, y = up, z = depth (front facade at +z).
export const B = { W2: 55, D2: 28, H: 32, h: 1.6, NL: 20 };
// The eye: elliptical void through the building in the x-y plane. Returns the half-width of the void at height y.
export const EYE = { A: 42, yc: 12, b: 21 };
export const eyeHalf = y => EYE.A * Math.sqrt(Math.max(0, 1 - ((y - EYE.yc) / EYE.b) ** 2));

// Book-spine texture (canvas). tint < 1 desaturates for the printed aluminium panels.
export function bookTexture(seed = 1, { printed = false } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = printed ? '#cfd3d6' : '#f6f3ee'; g.fillRect(0, 0, 256, 64);
  const cols = ['#c0392b', '#2e6da4', '#e1a730', '#3b8c5a', '#7d4fa0', '#e46a3b', '#1f3b57', '#b8a58a', '#5aa3c8', '#9c2f47'];
  let x = 2;
  while (x < 254) {
    const w = 4 + Math.floor(r() * 7), hgt = 40 + Math.floor(r() * 20);
    g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, 64 - hgt - 2, w, hgt);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1, 64 - hgt + 6, w - 2, 2);
    x += w + (r() < 0.15 ? 5 : 1);
  }
  if (printed) { // perforated metal look: dot grid
    g.fillStyle = 'rgba(40,40,40,0.25)';
    for (let i = 2; i < 256; i += 5) for (let j = 2; j < 64; j += 5) g.fillRect(i, j, 1.4, 1.4);
  }
  g.fillStyle = printed ? '#b9bec2' : '#ffffff'; g.fillRect(0, 60, 256, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// A single hardback book (for the falling-books props)
export function book(kit, parent, color, s = 1) {
  const g = new THREE.Group();
  kit.box(g, [1.6 * s, 0.45 * s, 2.2 * s], color, [0, 0, 0]);
  kit.box(g, [1.45 * s, 0.38 * s, 2.24 * s], 0xf8f4ea, [0.1 * s, 0.035 * s, 0]);
  parent.add(g); return g;
}

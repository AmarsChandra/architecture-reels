// CopenHill helpers: follow-camera shots (copied from turning-torso/lib.js), garbage truck, wind turbine,
// skier, steam ring and an animated furnace-fire canvas.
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

// Building profile (metres). Long axis = x. High end (west, x = -80) is 85 m, low end (east) 14 m.
export const B = { L: 160, W: 56, HB: 48, top: 85, low: 14 };
export const slopeY = x => B.top - (x + B.L / 2) / B.L * (B.top - B.low);
export const ANG = Math.atan2(B.top - B.low, B.L);
export const SL = Math.hypot(B.L, B.top - B.low);
// roof-local (u along slope from the summit, h normal to slope, v across) -> world
export const R = (u, h = 0, v = 0) => new THREE.Vector3(-B.L / 2 + u * Math.cos(ANG) + h * Math.sin(ANG), B.top - u * Math.sin(ANG) + h * Math.cos(ANG), v);
export const Ra = (u, h, v) => R(u, h, v).toArray();

// Garbage truck (~9 m), faces +x
export function truck(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [9, 0.5, 2.4], 0x2b2f33, [0, 0.7, 0]);
  kit.box(g, [2.2, 2.4, 2.4], 0xf4f2ec, [3.6, 1.0, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.72, 2.2, 0]);
  kit.box(g, [6.2, 3.0, 2.5], 0x3f9a5c, [-1.2, 1.1, 0]);
  kit.box(g, [6.25, 0.35, 2.55], 0xf2c14e, [-1.2, 2.3, 0]);
  kit.box(g, [0.8, 2.6, 2.3], 0x2f7a48, [-4.6, 1.2, 0]);
  for (const x of [3.3, -1.5, -3.2]) for (const z of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); w.castShadow = true; g.add(w);
  }
  parent.add(g); return g;
}

// Offshore wind turbine; returns {group, rotor}
export function turbine(kit, parent, [x, z], h = 64) {
  const g = new THREE.Group(); g.position.set(x, -0.8, z); parent.add(g);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.9, h, 10), kit.mat(0xf4f4f2)); tw.position.y = h / 2; tw.castShadow = true; g.add(tw);
  kit.box(g, [3, 1.2, 3], 0xffd84a, [0, -0.6, 0]);
  kit.box(g, [6, 2.6, 2.6], 0xf4f4f2, [0, h, -0.6]);
  const rotor = new THREE.Group(); rotor.position.set(0, h + 1.3, 1.2); g.add(rotor);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), kit.mat(0xf4f4f2)); rotor.add(hub);
  for (let k = 0; k < 3; k++) {
    const arm = new THREE.Group(); arm.rotation.z = k * Math.PI * 2 / 3; rotor.add(arm);
    kit.box(arm, [1.6, 30, 0.4], 0xf4f4f2, [0, 1, 0]);
  }
  return { group: g, rotor };
}

// Skier: mannequin + skis + poles, faces +x
export function skier(kit, parent, color) {
  const g = new THREE.Group();
  const p = kit.person(g, [0, 0.12, 0], 1.25); p.rotation.z = -0.18;
  kit.box(g, [2.4, 0.08, 0.16], color, [0.1, 0, 0.22]);
  kit.box(g, [2.4, 0.08, 0.16], color, [0.1, 0, -0.22]);
  kit.box(g, [0.5, 0.5, 0.62], color, [0.12, 1.15, 0]);           // jacket band
  parent.add(g); return g;
}

// White steam ring (torus lying flat)
export function steamRing(kit, parent) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.32, 10, 32), kit.mat(0xffffff, { unique: true, transparent: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 }));
  m.rotation.x = Math.PI / 2; m.castShadow = false; parent.add(m); return m;
}

// Animated fire on a canvas texture (for windows into the furnace)
export function fireTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  tex.paint = t => {
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#3a0d05'); gr.addColorStop(1, '#ff6a1a');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    for (let n = 0; n < 26; n++) {
      const x = hash(n) * 64, ph = (t * (0.8 + hash(n + 3)) + hash(n + 7)) % 1, y = 128 - ph * 128, r = 6 + 10 * (1 - ph);
      g.fillStyle = ph < 0.5 ? '#ffd35a' : '#ff8a2b'; g.globalAlpha = 1 - ph * 0.8;
      g.beginPath(); g.arc(x + Math.sin(t * 5 + n) * 4, y, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1; tex.needsUpdate = true;
  };
  tex.paint(0); return tex;
}

// Neveplast-style bristle mat: green grid in five shades (repeating)
export function matTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const shades = ['#5fae4e', '#6dbb57', '#7cc761', '#4f9d45', '#8ad06b'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = shades[(i * 3 + j * 7) % 5]; g.fillRect(i * 16, j * 16, 16, 16); }
  g.strokeStyle = 'rgba(30,70,30,0.55)'; g.lineWidth = 2;
  for (let k = 0; k <= 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 128); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(128, k); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// Ryugyong Hotel helpers: follow shots (copied from burj-khalifa/lib.js), coloured instanced boxes,
// bus, street lamp, bed, night sky and the animated LED-wall canvas.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY, c:color}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// city bus / trolleybus (~12 m), faces +x
export function bus(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [12, 2.6, 2.6], color, [0, 0.5, 0]);
  kit.box(g, [12.05, 0.9, 2.65], 0x2d3a46, [0, 1.75, 0]);
  kit.box(g, [12.1, 0.3, 2.7], 0xf4f1ea, [0, 0.9, 0]);
  for (const x of [4, -4]) for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, s * 1.2); g.add(w);
  }
  for (const s of [-0.5, 0.5]) kit.box(g, [0.08, 2.2, 0.08], 0x333333, [-3, 3.1, s]);   // trolley poles
  return g;
}

export function lamp(kit, parent, [x, z], side = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [0.3, 8, 0.3], 0x5d646b, [0, 0, 0]);
  kit.box(g, [0.3, 0.3, 2.4], 0x5d646b, [0, 7.8, side * 1.1]);
  kit.box(g, [0.7, 0.35, 1.0], 0xfff2c8, [0, 7.5, side * 2.1]);
  return g;
}

// bed (~3 m long), for the "nobody can sleep on a point" gag
export function bed(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.2, 0.5, 2.0], 0x8a5a3a, [0, 0, 0]);
  kit.box(g, [3.0, 0.5, 1.9], 0xf4f1ea, [0, 0.5, 0]);
  kit.box(g, [2.0, 0.18, 1.95], 0x4f8fd6, [-0.4, 1.0, 0]);
  kit.box(g, [0.7, 0.35, 1.3], 0xffffff, [1.1, 1.0, 0]);
  kit.box(g, [0.25, 1.6, 2.0], 0x8a5a3a, [1.6, 0, 0]);
  return g;
}

export function gradTex(stops) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([k, col]) => gr.addColorStop(k, col)); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// banded window texture (repeat set by the caller)
export function bandTex(base = '#9aa0a6', band = '#3b4148') {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 16, 16); g.fillStyle = band; g.fillRect(0, 9, 16, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// LED wall: abstract light show (waves, rising bars, fireworks). draw(t) repaints the canvas.
export function ledWall() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (t, k = 1) => {
    g.globalAlpha = 1; g.fillStyle = '#05070f'; g.fillRect(0, 0, 256, 512);
    g.globalAlpha = k;
    const scene = Math.floor(t / 2.2) % 3;
    for (let y = 0; y < 512; y += 8) for (let x = 0; x < 256; x += 8) {
      let h, l;
      if (scene === 0) { h = (y * 0.6 - t * 160 + Math.sin(x * 0.04 + t * 2) * 40) % 360; l = 45 + 15 * Math.sin(y * 0.05 - t * 6); }
      else if (scene === 1) { const bar = Math.floor(x / 32); const top = 512 - (0.5 + 0.5 * Math.sin(t * 4 + bar * 1.3)) * 460; h = 190 + bar * 20; l = y > top ? 55 : 8; }
      else { const cx = 128 + 70 * Math.sin(t * 1.3), cy = 200 + 90 * Math.cos(t * 0.9), r = ((t * 140) % 220); const d = Math.hypot(x - cx, y - cy); h = (d * 1.5 + t * 90) % 360; l = Math.abs(d - r) < 14 ? 65 : 10 + 6 * Math.sin(d * 0.2); }
      g.fillStyle = `hsl(${(h + 360) % 360},90%,${l}%)`; g.fillRect(x + 1, y + 1, 6, 6);
    }
    tex.needsUpdate = true;
  };
  draw(0, 0);
  return { tex, draw };
}

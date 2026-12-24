// 56 Leonard helpers: follow-camera shots, instanced boxes, cab, textures (glass mullions, fake mirror env).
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Yellow cab (kit.car + roof sign + checker stripe)
export function cab(kit, parent, color = 0xf5c518) {
  const g = kit.car(parent, [0, 0, 0], color);
  kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 1.62, 0]);
  if (color === 0xf5c518) kit.box(g, [4.22, 0.18, 1.82], 0x222222, [0, 0.7, 0]);
  return g;
}

// glass curtain-wall texture: blue gradient + white mullions (repeats horizontally)
export function glassTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#a9cbe3'); gr.addColorStop(1, '#6f97b8');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(8, 0, 22, 64); g.fillRect(72, 0, 10, 64);
  g.fillStyle = '#eef1f2'; g.fillRect(0, 0, 4, 64); g.fillRect(62, 0, 4, 64); g.fillRect(124, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(5, 1);
  return t;
}

// loft facade texture: brick/cast-iron with a grid of windows
export function loftTexture(base = '#c9b9a3') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#3d4955';
  for (let y = 8; y < 128; y += 32) for (let x = 6; x < 128; x += 21) g.fillRect(x, y, 11, 18);
  g.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = 4; y < 128; y += 32) g.fillRect(0, y, 128, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// fake environment for the mirror bean: sky above, skyline band, street below (equirect)
export function mirrorEnv() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#9cc8ef'); gr.addColorStop(0.45, '#e8f1f8'); gr.addColorStop(0.5, '#8d9298'); gr.addColorStop(1, '#4a4d52');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let x = 0; x < 512;) { const w = 10 + r() * 26, h = 20 + r() * 70; g.fillStyle = ['#b9a58e', '#8f9aa6', '#c7c2b8', '#6d7c8c'][Math.floor(r() * 4)]; g.fillRect(x, 128 - h, w - 2, h); g.fillStyle = 'rgba(40,50,60,0.5)'; for (let y = 128 - h + 4; y < 124; y += 8) g.fillRect(x + 2, y, w - 6, 3); x += w; }
  g.fillStyle = '#f5c518'; for (let x = 20; x < 512; x += 70) g.fillRect(x, 150, 18, 7);
  g.fillStyle = '#ffffff'; for (let x = 0; x < 512; x += 24) g.fillRect(x, 175, 12, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

// a cone arrow pointing along +x, origin at its tip
export function arrow(kit, parent, color = 0xe8402f, len = 5) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.4 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, len, 8), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = -len / 2 - 1.2;
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.4, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = -1.2;
  g.add(shaft, head); return g;
}

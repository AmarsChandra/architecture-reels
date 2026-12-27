// Kowloon Walled City helpers: follow-camera shots and jet (copied from kansai-airport/lib.js),
// facade textures, TV-static texture, rooftop antenna.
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

// Jet airliner (~36 m long at s = 1), nose toward +x. Returns group.
export function jet(kit, parent, s = 1, tail = 0x2f6fd0) {
  const g = new THREE.Group();
  const white = kit.mat(0xf6f7f9);
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 30, 12), white); fus.rotation.z = Math.PI / 2; fus.castShadow = true; g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), white); nose.scale.set(2.2, 1, 1); nose.position.x = 15; nose.castShadow = true; g.add(nose);
  const tl = new THREE.Mesh(new THREE.ConeGeometry(2, 7, 12), white); tl.rotation.z = Math.PI / 2; tl.position.x = -18.4; tl.castShadow = true; g.add(tl);
  kit.box(g, [0.3, 0.9, 4.1], 0x2d3a46, [17, 0.2, 0], { center: true });
  kit.box(g, [22, 0.35, 0.3], 0x2d3a46, [0, 0.9, 2.0], { center: true });
  kit.box(g, [22, 0.35, 0.3], 0x2d3a46, [0, 0.9, -2.0], { center: true });
  for (const sgn of [1, -1]) {
    const wing = kit.box(g, [5, 0.45, 15], 0xe3e6ea, [-1.5, -0.6, sgn * 9], { center: true }); wing.rotation.y = sgn * 0.35;
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4, 10), kit.mat(0xb9bfc6)); eng.rotation.z = Math.PI / 2; eng.position.set(3, -1.9, sgn * 6.5); eng.castShadow = true; g.add(eng);
  }
  kit.box(g, [5, 0.35, 12], 0xe3e6ea, [-17, 0.8, 0], { center: true });
  const fin = kit.box(g, [5.5, 7, 0.4], tail, [-17.5, 4.2, 0], { center: true }); fin.rotation.z = -0.35;
  kit.box(g, [12, 0.8, 4.05], tail, [-6, -1.1, 0], { center: true });
  // landing gear down (it's on approach)
  for (const [x, z] of [[11, 0], [-2, 2.2], [-2, -2.2]]) kit.box(g, [0.5, 2.2, 0.5], 0x555b61, [x, -3.1, z], { center: true });
  g.scale.setScalar(s); parent.add(g); return g;
}

// One storey of facade (tinted by instance colour). variant 0: three caged windows + AC units; 1: two wide windows + shutters
export function facadeTexture(variant, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  let s = seed; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,80,60,${0.04 + r() * 0.08})`; g.fillRect(r() * 128, r() * 128, 4 + r() * 20, 6 + r() * 30); }   // stains
  g.fillStyle = '#d8d2c6'; g.fillRect(0, 112, 128, 16);                                                                                         // slab band
  const wins = variant === 0 ? [[8, 34], [48, 34], [88, 34]] : [[10, 50], [68, 50]];
  for (const [x, w] of wins) {
    g.fillStyle = '#2f3a44'; g.fillRect(x, 26, w, 66);
    g.fillStyle = 'rgba(160,200,225,0.55)'; g.fillRect(x + 3, 29, w * 0.4, 28);
    g.strokeStyle = '#8a8f93'; g.lineWidth = 3;                                                                                                 // window cage / grille
    for (let k = x + 6; k < x + w; k += 8) { g.beginPath(); g.moveTo(k, 22); g.lineTo(k, 96); g.stroke(); }
    g.beginPath(); g.moveTo(x - 3, 22); g.lineTo(x + w + 3, 22); g.lineTo(x + w + 3, 96); g.lineTo(x - 3, 96); g.closePath(); g.stroke();
    if (variant === 1) { g.fillStyle = ['#c9573f', '#3f7fb5', '#d9a637'][Math.floor(r() * 3)]; g.fillRect(x, 26, w, 14); }
  }
  if (variant === 0) { g.fillStyle = '#e8e8e4'; g.fillRect(52, 96, 24, 14); g.fillStyle = '#9aa0a4'; g.fillRect(55, 99, 18, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Animated TV static; call tex.paint(t)
export function staticTexture() {
  const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
  const img = g.createImageData(48, 36);
  tex.paint = (t, on) => {
    let s = Math.floor(t * 30) * 7919 + 13;
    for (let k = 0; k < 48 * 36; k++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff; const v = on ? 40 + (s >> 8) % 215 : 0;
      img.data[k * 4] = on ? v : 60; img.data[k * 4 + 1] = on ? v : 140; img.data[k * 4 + 2] = on ? v : 200; img.data[k * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0); tex.needsUpdate = true;
  };
  tex.paint(0, false); return tex;
}

// Rooftop TV antenna (pivot at base) ~h m tall
export function antenna(kit, parent, h = 5) {
  const g = new THREE.Group();
  kit.rod(g, [0, 0, 0], [0, h, 0], 0.08, 0x6b7075);
  for (const [y, w] of [[h - 0.2, 2.6], [h - 0.9, 2.0], [h - 1.6, 1.4]]) kit.box(g, [0.08, 0.08, w], 0x6b7075, [0, y, 0], { center: true });
  parent.add(g); return g;
}

// Most SNP (UFO Bridge) helpers. 1 unit = 1 m. Bridge runs along X: old town (north bank) at -X,
// Petržalka (south bank, pylon) at +X. The Danube flows along +Z. Water surface y = 0.
import * as THREE from 'three';

export const GY = 5;               // bank / quay level
export const RIVER = 146;          // river channel |x| < RIVER
export const DY = 16;              // road surface
export const PX = 154;             // pylon base x (south bank)
export const XM0 = PX - 303;       // north end of the 303 m main span
export const XN = XM0 - 75;        // north end of the deck (75 m side span)
export const XS = PX + 46;         // south end of the deck
export const AX = 212;             // backstay anchor pit x
export const PHL = 84;             // pylon leg length (≈ 84.6 m pylon)
export const LEAN = -0.2;          // final backward lean (rad, rotation about z)
export const LEGZ = 15;            // pylon leg spread at base

// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.6) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * 3.0 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// unit cylinder rod (along +y, base at origin) stretched between two points each frame
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 8); rodGeo.translate(0, 0.5, 0);
export function rodMesh(parent, radius, material) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = true; m.userData.r = radius; m.scale.set(radius, 1, radius); parent.add(m); return m;
}
export function setRod(m, A, B, k = 1) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length() * k;
  m.quaternion.setFromUnitVectors(_up, _d.normalize());
  m.scale.set(m.userData.r ?? m.scale.x, Math.max(len, 1e-3), m.userData.r ?? m.scale.z);
  m.visible = k > 0.002;
}

// rectangular beam between two points (local to parent)
export function beam(parent, A, B, w, d, material) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), len = a.distanceTo(b);
  const geo = new THREE.BoxGeometry(w, len, d); geo.translate(0, len / 2, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true;
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, b.clone().sub(a).normalize()); parent.add(m); return m;
}

// Danube push-barge convoy along +Z (bow at +z)
export function barge(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [10, 2.4, 56], 0x3b4652, [0, -1.4, 0]);
  kit.box(g, [10.1, 0.5, 56.1], 0xb0413e, [0, -1.5, 0]);
  for (let i = 0; i < 4; i++) kit.box(g, [7.6, 2.2 + (i % 2) * 0.8, 9], [0xc9a46b, 0x8d6e4f, 0xb7b1a4, 0xa58e74][i], [0, 0.9, 20 - i * 11]);
  kit.box(g, [9, 2.6, 12], 0xf4f1ea, [0, -0.4, -33]);
  kit.box(g, [6, 3, 5], 0xf4f1ea, [0, 2.2, -35]);
  kit.box(g, [6.1, 0.9, 5.1], 0x2d3a46, [0, 4.0, -35]);
  kit.box(g, [1, 2.4, 1], 0x2b2b2b, [0, 5.2, -37]);
  parent.add(g); return g;
}
// river cruise boat along +Z
export function cruiser(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [9, 2, 44], 0xf4f1ea, [0, -1.2, 0]);
  kit.box(g, [9.1, 0.5, 44.1], 0x2f6bb0, [0, -1.0, 0]);
  kit.box(g, [8, 2.2, 36], 0xf4f1ea, [0, 0.8, -2]);
  kit.box(g, [8.1, 0.8, 36.1], 0x3a4f63, [0, 1.6, -2]);
  kit.box(g, [4, 1.8, 5], 0xf4f1ea, [0, 3.0, 12]);
  parent.add(g); return g;
}

// person on a bike (facing +x)
export function cyclist(kit, parent) {
  const g = new THREE.Group();
  for (const x of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 14), kit.mat(0x222222)); w.position.set(x, 0.36, 0); g.add(w); }
  kit.box(g, [1.1, 0.08, 0.08], 0xe8402f, [0, 0.62, 0]);
  const p = kit.person(g, [0, 0.35, 0], 0.9); p.rotation.z = -0.25;
  parent.add(g); return g;
}

// placed overlay at fixed screen spot: sprite child of the camera at distance 10
export function hudLabel(kit, camera, text, h, y, opts) { const s = kit.label(camera, text, [0, y, -10], h, opts); s.visible = false; return s; }

// white ripple strokes on pale water: gives the river texture so camera moves read as motion
export function rippleTexture(repeat = 60) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#eef3f6'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 150; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(150,175,190,0.55)'; g.lineWidth = 2 + r() * 3; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
  return t;
}
// seagull with flapping wings
export function gull(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.0, 0.3, 0.32], 0xffffff, [0, 0, 0], { center: true });
  kit.box(g, [0.28, 0.1, 0.16], 0xf2b632, [0.58, 0, 0], { center: true });
  g.userData.wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.15; g.add(pv); kit.box(pv, [0.42, 0.05, 1.15], 0xe9edf0, [0, 0, s * 0.58], { center: true }); pv.userData.s = s; return pv; });
  return g;
}

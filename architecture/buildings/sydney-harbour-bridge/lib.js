// Sydney Harbour Bridge helpers: arch geometry, steel members, water chop, follow shots, props.
// 1 unit = 2.5 m. The bridge runs along X: the city (Dawes Point, south) at -X, the North Shore (Milsons Point) at +X.
// The harbour runs along Z: upstream at -Z, the heads / Opera House side at +Z.
import * as THREE from 'three';

export const XB = 100;            // bearings at x = ±XB  (503 m span ≈ 201 u)
export const BY = 4;              // bearing pin height (top of the abutments)
export const TOP_END = 27, TOP_CROWN = 53.6;   // top chord: 134 m above water at the crown
export const BOT_CROWN = 46.4;    // bottom chord at the crown (truss 18 m deep there)
export const DY = 22;             // road surface (≈ 49 m clearance under the deck)
export const TZ = 6;              // arch trusses at z = ±6 (30 m apart)
export const DW = 10.5;           // deck half width (≈ 49 m wide deck)
export const NP = 28;             // panels per truss
export const nodeX = k => -XB + (k * 2 * XB) / NP;
export const topY = x => TOP_END + (TOP_CROWN - TOP_END) * (1 - (x / XB) ** 2);
export const botY = x => BY + (BOT_CROWN - BY) * (1 - (x / XB) ** 2);

// shared unit box along +Y: a steel member between two points
const unitBox = new THREE.BoxGeometry(1, 1, 1); unitBox.translate(0, 0.5, 0);
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function seg(parent, A, B, w, material) {
  const m = new THREE.Mesh(unitBox, material); m.castShadow = true; m.receiveShadow = true;
  const a = A.isVector3 ? A.clone() : new THREE.Vector3(...A), b = B.isVector3 ? B.clone() : new THREE.Vector3(...B);
  m.position.copy(a); _d.copy(b).sub(a); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(w, len, w); m.userData.len = len; m.userData.w = w; parent.add(m); return m;
}
export const growSeg = (m, k) => { m.visible = k > 0.001; m.scale.y = Math.max(1e-3, m.userData.len * Math.min(1, k)); };

// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 260, segs = 64) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.8) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 20);
      a[i + 1] = e * amp * (Math.sin(x * 0.23 + t * 2.3) * 0.55 + Math.sin(z * 0.31 - t * 2.9 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: dir.follow(t0, (t, u) => ({pos, look}), fov)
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

export function roadTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  // v runs across the deck (z), u along it (x). Canvas y = across.
  g.fillStyle = '#5b6066'; g.fillRect(0, 0, 256, 512);
  const Z = z => (z + 10.5) / 21 * 512;                       // deck z -> canvas y
  g.fillStyle = '#d8d2c4'; g.fillRect(0, Z(-10.5), 256, Z(-9.6) - Z(-10.5)); g.fillRect(0, Z(9.6), 256, Z(10.5) - Z(9.6));   // footways
  g.fillStyle = '#7a6a58'; g.fillRect(0, Z(-9.4), 256, Z(-6.4) - Z(-9.4)); g.fillRect(0, Z(6.4), 256, Z(9.4) - Z(6.4));   // ballast for rail/tram
  g.fillStyle = '#3d3a37';
  for (const zc of [-8.6, -7.2, 7.2, 8.6]) for (const o of [-0.4, 0.4]) g.fillRect(0, Z(zc + o) - 2, 256, 4);            // rails
  g.fillStyle = '#c8c0b0'; g.fillRect(0, Z(-6.4), 256, 6); g.fillRect(0, Z(6.4) - 6, 256, 6);                              // kerbs
  g.fillStyle = '#f2c14e'; g.fillRect(0, Z(0) - 3, 256, 6);
  g.fillStyle = '#f4f4f0';
  for (const z of [-3.6, -1.8, 1.8, 3.6]) for (let x = 0; x < 256; x += 64) g.fillRect(x, Z(z) - 2, 34, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t;
}

export function graniteTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  let seed = 5; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#cfc4ad'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 32 : 0;
    for (let col = -1; col < 4; col++) {
      const v = 190 + Math.floor(r() * 30); g.fillStyle = `rgb(${v},${v - 10},${v - 30})`;
      g.fillRect(off + col * 64 + 2, row * 32 + 2, 60, 28);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// Sydney ferry (green hull, cream cabin, yellow trim), along +X
export function ferry(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [12, 1.4, 4], 0x2f6b3c, [0, -0.9, 0]);
  kit.box(g, [9, 1.4, 3.6], 0xf1e6c8, [0, 0.5, 0]);
  kit.box(g, [9.2, 0.35, 3.7], 0xf2c14e, [0, 1.9, 0]);
  kit.box(g, [3.6, 1.1, 2.6], 0xf1e6c8, [0.5, 2.25, 0]);
  kit.box(g, [9.3, 0.5, 3.75], 0x355f7a, [0, 1.05, 0]);
  const wake = kit.box(g, [16, 0.05, 3], 0xe8f4fa, [-13, -0.55, 0]); wake.castShadow = false;
  return g;
}
const sailGeo = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 6, 0, -3, 0, 0], 3)); g.computeVertexNormals(); return g; })();
export function sailboat(kit, parent, hull = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.2, 0.8, 1.4], hull, [0, -0.6, 0]);
  kit.rod(g, [0.4, 0.2, 0], [0.4, 6.8, 0], 0.07, 0x6b6b6b);
  const sm = kit.mat(0xfbfaf5, { unique: true }); sm.side = THREE.DoubleSide;
  const sail = new THREE.Mesh(sailGeo, sm); sail.position.set(0.3, 0.6, 0); sail.castShadow = true; g.add(sail);
  const jib = new THREE.Mesh(sailGeo, sm); jib.scale.set(-0.5, 0.85, 1); jib.position.set(0.6, 0.6, 0); g.add(jib);
  return g;
}
// 1930s ocean liner along +X (bow at +X), about 70 u long, 17 u tall
export function liner(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [62, 6, 10], 0x1f2a36, [0, -3.5, 0]);
  const bow = kit.box(g, [8, 6, 7.07], 0x1f2a36, [31, -3.5, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [62.2, 1, 10.2], 0xc0392b, [0, -3.6, 0]);
  kit.box(g, [50, 3, 9], 0xf4f1ea, [-3, 2.5, 0]);
  kit.box(g, [40, 2.6, 8], 0xf4f1ea, [-5, 5.5, 0]);
  kit.box(g, [14, 2.4, 6], 0xf4f1ea, [6, 8.1, 0]);
  for (let x = -26; x < 20; x += 2.2) for (const z of [-4.55, 4.55]) kit.box(g, [1, 0.5, 0.1], 0x2d3a46, [x, 3.6, z]);
  for (const x of [-14, -2]) { kit.box(g, [4, 7, 3.6], 0xe8a33d, [x, 8.1, 0]); kit.box(g, [4.1, 1.5, 3.7], 0x1b1b1b, [x, 13.6, 0]); }
  kit.rod(g, [20, 2.5, 0], [20, 17, 0], 0.18, 0x5b5b5b);
  const wake = kit.box(g, [60, 0.05, 9], 0xe8f4fa, [-62, -0.55, 0]); wake.castShadow = false;
  return g;
}
// steam locomotive + tender along +X (≈ 11 u)
export function loco(kit, parent, steel = 0x24262a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [10.6, 0.7, 2.2], 0x3a3a3a, [0, 0.5, 0]);
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 5.6, 10), kit.mat(steel)); boiler.rotation.z = Math.PI / 2; boiler.position.set(1.6, 2.2, 0); boiler.castShadow = true; g.add(boiler);
  kit.box(g, [2.2, 2.6, 2.4], steel, [-2.2, 1.2, 0]);
  kit.box(g, [2.4, 0.3, 2.6], 0x8b1e1e, [-2.2, 3.8, 0]);
  kit.box(g, [0.6, 1.3, 0.6], steel, [3.6, 3.0, 0]);
  kit.box(g, [0.3, 1.2, 2.5], 0xb03a2e, [4.5, 0.6, 0]);
  kit.box(g, [3.2, 2.1, 2.3], 0x2c2f33, [-4.7, 1.0, 0]);
  for (const x of [-4.6, -1.2, 0.6, 2.4]) for (const z of [-1.0, 1.0]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 10), kit.mat(0x8b1e1e)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w);
  }
  return g;
}
// suburban electric train car along +X (≈ 12 u)
export function trainCar(kit, parent, color = 0x8b2c22) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [11.6, 2.4, 2.4], color, [0, 0.5, 0]);
  kit.box(g, [11.7, 0.6, 2.45], 0x2d3a46, [0, 1.6, 0]);
  kit.box(g, [11.4, 0.3, 2.2], 0x6b6b6b, [0, 2.9, 0]);
  return g;
}
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.8, 0.55, 0.85], color, [0, 0.12, 0]);
  kit.box(g, [0.95, 0.42, 0.78], 0x2d3a46, [-0.12, 0.66, 0]);
  parent.add(g); return g;
}
// small low-poly Sydney Opera House (shells as tilted half-spheres) facing +X
export function operaHouse(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [60, 5, 34], 0xc98d6a, [0, 0, 0]);
  const shellMat = kit.mat(0xf7f3ea, { unique: true, roughness: 0.5 }); shellMat.side = THREE.DoubleSide;
  const geo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI, 0, Math.PI / 2);
  for (const [zz, w] of [[-8, 1], [8, 0.85]]) {
    [[-18, 18], [-5, 22], [8, 16], [18, 10]].forEach(([xx, h], n) => {
      const m = new THREE.Mesh(geo, shellMat); m.castShadow = true;
      m.scale.set(h * 0.7 * w, h * w, 6.5 * w); m.rotation.set(0, -Math.PI / 2, n % 2 ? -0.35 : -0.25);
      m.position.set(xx * w, 5, zz); g.add(m);
    });
  }
  return g;
}

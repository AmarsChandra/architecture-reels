// Maeslantkering helpers: movable rods, ships, wave water, rain, follow-camera shots
// (withFollow copied from the-interlace/lib.js), port props.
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

// A rod (unit cylinder along +Y, base at origin) whose endpoints can be moved every frame.
const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6); rodGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function movRod(parent, material, radius) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = true; m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _a.set(...a); _b.set(...b); const d = _b.sub(_a), len = d.length() * k;
  m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r); m.visible = len > 0.01;
}

// Container ship pointing along +x. len ~ 110 m. Returns group (origin at waterline centre).
export function ship(kit, parent, len, hullColor, seed, rng) {
  const g = new THREE.Group(), r = rng(seed), W = len * 0.16;
  kit.box(g, [len, 7, W], hullColor, [0, -4, 0]);
  kit.box(g, [len * 0.18, 5, W * 0.7], hullColor, [len * 0.5, -3, 0]);          // bow
  kit.box(g, [len + 0.4, 1.2, W + 0.4], 0xf4f1ea, [0, 2.6, 0]);                    // deck stripe
  const cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xd9823b];
  const bays = Math.floor(len * 0.62 / 6.4), rows = 4;
  for (let b = 0; b < bays; b++) {
    const h = 1 + Math.floor(r() * 4);
    for (let row = 0; row < rows; row++) for (let l = 0; l < h; l++) {
      if (r() < 0.08) continue;
      kit.box(g, [6, 2.6, W / rows - 0.3], cols[Math.floor(r() * cols.length)], [-len * 0.28 + b * 6.4, 3.2 + l * 2.6, (row - (rows - 1) / 2) * (W / rows)]);
    }
  }
  kit.box(g, [9, 13, W * 0.9], 0xf4f1ea, [-len * 0.4, 3.2, 0]);                    // bridge
  kit.box(g, [9.4, 1.4, W * 0.95], 0x2d3a46, [-len * 0.4, 14, 0]);                 // bridge windows
  kit.box(g, [3, 6, 3], 0x3a3f47, [-len * 0.46, 16.2, 0]);                          // funnel
  parent.add(g); g.userData.bridge = new THREE.Vector3(-len * 0.4, 18, 0); return g;
}
export function tug(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [16, 4, 6], color, [0, -2.5, 0]);
  kit.box(g, [6, 4, 4.4], 0xf4f1ea, [1, 1.5, 0]);
  kit.box(g, [6.2, 1, 4.6], 0x2d3a46, [1, 4.3, 0]);
  parent.add(g); return g;
}

// Low-poly wave plane. h(x, z, t) gives the height; update(t) moves the vertices.
export function waveWater(parent, color, [w, d], [sx, sz], hfn) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true, transparent: true, opacity: 1 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; parent.add(m);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  m.userData.update = t => {
    for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = hfn(base[i * 3], base[i * 3 + 2], t);
    p.needsUpdate = true;
  };
  return m;
}

// Rain streaks around the camera (instanced). update(t, camPos, k) k=0..1 intensity.
export function rain(parent, n, rng) {
  const geo = new THREE.BoxGeometry(0.06, 3.2, 0.06);
  const mat = new THREE.MeshBasicMaterial({ color: 0xdde6ee, transparent: true, opacity: 0.55, fog: false });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; parent.add(im);
  const r = rng(99), seeds = Array.from({ length: n }, () => [r() * 2 - 1, r(), r() * 2 - 1, 30 + r() * 20]);
  const o = new THREE.Object3D();
  im.userData.update = (t, c, k) => {
    im.visible = k > 0.02; if (!im.visible) return;
    seeds.forEach(([sx, sy, sz, v], i) => {
      const y = 30 - ((sy * 60 + t * v) % 60);
      o.position.set(c.x + sx * 45, c.y + y, c.z + sz * 45); o.rotation.set(0.25, 0, 0.12);
      o.scale.setScalar(i < n * k ? 1 : 0.0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// Annular sector in the XZ plane: angles phi (radians, from +x toward -z after rotation), radii r0..r1.
export function sector(parent, r0, r1, phi0, dphi, material, y) {
  const geo = new THREE.RingGeometry(r0, r1, 48, 1, phi0, dphi); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material); m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
}

// Wind turbine with spinning rotor
export function turbine(kit, parent, [x, z], h = 80) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.rod(g, [0, 0, 0], [0, h, 0], 1.6, 0xf4f4f2, { shadow: true });
  kit.box(g, [8, 3.5, 3.5], 0xf4f4f2, [0, h - 1.5, 0]);
  const rotor = new THREE.Group(); rotor.position.set(4.5, h, 0); g.add(rotor);
  for (let k = 0; k < 3; k++) { const b = kit.box(rotor, [0.6, 34, 2.2], 0xf4f4f2, [0, 0, 0]); b.geometry.translate(0, 0, 0); const p = new THREE.Group(); p.rotation.x = k * Math.PI * 2 / 3; p.add(b); rotor.add(p); }
  return rotor;
}

// Ship-to-shore container crane (gantry) facing the river along -z or +z. Returns trolley mesh.
export function quayCrane(kit, parent, [x, z], face = -1) {
  const g = new THREE.Group(); g.position.set(x, 5, z); parent.add(g);
  const c = 0x4f8fd6;
  for (const dx of [-8, 8]) for (const dz of [-12, 12]) kit.box(g, [2, 48, 2], c, [dx, 0, dz]);
  kit.box(g, [18, 3, 3], c, [0, 46, 0]);
  kit.box(g, [4, 3, 90], c, [0, 52, face * 22]);
  kit.box(g, [12, 6, 10], 0xf4f1ea, [0, 46, 14 * -face]);
  const trolley = kit.box(g, [5, 3, 5], 0xf2c14e, [0, 49.5, 0]);
  return trolley;
}

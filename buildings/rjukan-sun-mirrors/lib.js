// Rjukan sun mirrors helpers: valley terrain, houses, heliostat, cable car, light beams, follow shots,
// caption-band guard for overlays.
import * as THREE from 'three';

// ---------- valley terrain (axis along x; north = -z, south = +z) ----------
export const MIR = { x: 20, y: 200, z: -198 };          // mirror ledge (centre heliostat)
const nz = (x, z) => Math.sin(x * 0.031 + z * 0.017) * 0.5 + Math.sin(x * 0.067 - z * 0.051) * 0.3 + Math.sin(x * 0.13 + z * 0.11) * 0.2;
export function H(x, z) {
  let h = 0;
  if (z < -58) {
    const top = 280 + 25 * Math.sin(x * 0.011);
    h = Math.min(top, (-58 - z) * 1.45) + nz(x, z) * Math.min(14, (-58 - z) * 0.25);
  } else if (z > 58) {
    const top = 205 + 20 * Math.sin(x * 0.013 + 1);
    h = Math.min(top, (z - 58) * 1.35) + nz(x, z) * Math.min(12, (z - 58) * 0.25);
  }
  // mirror ledge
  const dx = Math.abs(x - MIR.x), dz = z - MIR.z;
  if (dx < 26 && dz > -14 && dz < 12) h = MIR.y - 0.4;
  return Math.max(0, h);
}

export function terrain(THREE_, kit, parent) {
  const W = 1000, D = 760, nx = 200, nzs = 152;
  const geo = new THREE.PlaneGeometry(W, D, nx, nzs).toNonIndexed();
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i) - 40; pos.setZ(i, z); pos.setY(i, H(x, z)); }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let t = 0; t < pos.count; t += 3) {
    const y = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3, ny = nrm.getY(t);
    const r = Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 1;
    if (y < 0.5) c.set(0xe3e4e0);                                   // snowy valley floor
    else if (y > 240 + r * 25) c.set(r < 0.5 ? 0xf2f4f6 : 0xe4e8ee); // snowy tops
    else if (ny < 0.55) c.set(r < 0.5 ? 0x6a6864 : 0x77746f);        // steep rock
    else c.set(r < 0.5 ? 0x4c6a48 : 0x587a50);                      // forest floor
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (t + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, shadowSide: THREE.DoubleSide }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// instanced conifers on the slopes
export function forest(kit, parent, rng, n = 1400) {
  const geo = new THREE.ConeGeometry(2.4, 9, 6); geo.translate(0, 4.5, 0);
  const im = new THREE.InstancedMesh(geo, kit.mat(0x2f5a3a), n); im.castShadow = true; im.receiveShadow = true;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let k = 0, tries = 0;
  while (k < n && tries < n * 20) {
    tries++;
    const x = -480 + rng() * 960, z = -300 + rng() * 600, y = H(x, z);
    if (y < 3 || y > 185) continue;
    if (Math.abs(x - MIR.x) < 40 && Math.abs(z - MIR.z) < 30) continue;
    if (Math.abs(x + 170) < 12 && z < -55 && z > -190) continue;      // cable-car corridor
    const sc = 0.7 + rng() * 0.8;
    M.compose(p.set(x, y - 0.5, z), q, s.set(sc, sc * (0.9 + rng() * 0.5), sc)); im.setMatrixAt(k++, M);
  }
  im.count = k; parent.add(im); return im;
}

// pitched-roof house
const roofGeoCache = new Map();
export function house(kit, parent, [x, z], [w, d, h], color, roofColor = 0x5a4038, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], color, [0, 0, 0]);
  const key = w + ',' + d;
  let rg = roofGeoCache.get(key);
  if (!rg) {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.5, 0); sh.lineTo(w / 2 + 0.5, 0); sh.lineTo(0, w * 0.38); sh.lineTo(-w / 2 - 0.5, 0);
    rg = new THREE.ExtrudeGeometry(sh, { depth: d + 1, bevelEnabled: false }); rg.translate(0, 0, -(d + 1) / 2); roofGeoCache.set(key, rg);
  }
  const roof = new THREE.Mesh(rg, kit.mat(roofColor)); roof.position.y = h; roof.castShadow = roof.receiveShadow = true; g.add(roof);
  // window strips
  for (let y = 1.6; y < h - 1; y += 3) kit.box(g, [w * 0.8, 1.0, d + 0.12], 0x3c4c5c, [0, y, 0]);
  return g;
}

// heliostat: pedestal + slewing ring + yoke (yaw) + panel (pitch). aim(normal) points the mirror face.
export function heliostat(kit, parent, [x, y, z], size = 4.2) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.box(g, [2.4, 0.8, 2.4], 0x9a9a96, [0, 0, 0]);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 4.2, 10), kit.mat(0x6c7176)); col.position.y = 2.9; col.castShadow = true; g.add(col);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.35, 16), kit.mat(0xe0a030)); ring.position.y = 5.0; g.add(ring);
  const yaw = new THREE.Group(); yaw.position.y = 5.2; g.add(yaw);
  kit.box(yaw, [0.5, 0.9, 0.5], 0x5a5f64, [0, 0, 0]);
  const motor = kit.box(yaw, [0.7, 0.6, 0.9], 0x2d6fb0, [0.75, 0.1, 0]);
  const pitch = new THREE.Group(); pitch.position.y = 1.1; yaw.add(pitch);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, size + 0.6, 8), kit.mat(0x5a5f64)); axle.rotation.z = Math.PI / 2; pitch.add(axle);
  const frame = kit.box(pitch, [size + 0.3, size + 0.3, 0.22], 0x8d949b, [0, 0, -0.18], { center: true });
  const glassMat = kit.mat(0xcfe6f7, { unique: true, roughness: 0.08, metalness: 0.6, emissive: 0xbfe2ff, emissiveIntensity: 0.25 });
  const glass = kit.box(pitch, [size, size, 0.08], 0, [0, 0, 0], { center: true, material: glassMat });
  const snow = kit.box(pitch, [size, size * 0.5, 0.35], 0xffffff, [0, -size * 0.25, 0.2], { center: true }); snow.visible = false;
  const nrm = new THREE.Vector3(0, 0, 1);
  return {
    group: g, yaw, pitch, glass, glassMat, snow, motor, normal: nrm,
    center: () => new THREE.Vector3(x, y + 6.3, z),
    aim(n) { nrm.copy(n).normalize(); yaw.rotation.y = Math.atan2(nrm.x, nrm.z); pitch.rotation.x = -Math.asin(Math.max(-1, Math.min(1, nrm.y))); },
  };
}

// reflection helpers
export const bisector = (sunDir, from, to) => to.clone().sub(from).normalize().add(sunDir).normalize();
export function reflectHit(sunDir, n, from, groundY = 0) {
  const d = sunDir.clone().negate(), r = d.clone().sub(n.clone().multiplyScalar(2 * d.dot(n)));
  if (r.y > -1e-3) return from.clone().add(r.multiplyScalar(400));
  const k = (groundY - from.y) / r.y; return from.clone().add(r.multiplyScalar(k));
}

// light beam (truncated cone) from a to b; set(a, b, opacity)
export function beam(parent, rA = 2.2, rB = 11) {
  const geo = new THREE.CylinderGeometry(rA, rB, 1, 20, 1, true); geo.translate(0, -0.5, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 5; parent.add(m);
  const up = new THREE.Vector3(0, 1, 0);
  m.userData.set = (a, b, op) => {
    const d = a.clone().sub(b), len = d.length();
    m.position.copy(a); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.set(1, len, 1);
    m.material.opacity = op; m.visible = op > 0.003;
  };
  return m;
}

// glowing ellipse lying on the ground (the lit patch)
export function patch(parent, rx = 16, rz = 11) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(255,246,200,1)'); gr.addColorStop(0.7, 'rgba(255,230,160,0.85)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; parent.add(m); return m;
}

// cable-car cabin hanging under a carriage
export function cabin(kit, parent, color = 0xd8432f) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.6, 0.6, 1.0], 0x333333, [0, -0.3, 0], { center: true });
  const hang = kit.box(g, [0.18, 3.2, 0.18], 0x444444, [0, -3.5, 0]);
  const body = new THREE.Group(); body.position.y = -6.4; g.add(body);
  kit.box(body, [4.2, 3.0, 3.0], color, [0, -1.5, 0]);
  kit.box(body, [4.25, 1.1, 3.05], 0x9fc6e0, [0, -0.2 - 1.5 + 0.3, 0]);
  kit.box(body, [4.4, 0.3, 3.2], 0xffffff, [0, 0, 0], { center: true });
  for (let i = 0; i < 3; i++) kit.person(body, [-1.1 + i * 1.1, -2.9, 0.4], 0.75);
  return g;
}

// helicopter with spinning rotor
export function helicopter(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10), kit.mat(color)); b.scale.set(1.6, 1, 1); b.castShadow = true; g.add(b);
  kit.box(g, [6, 0.6, 0.6], color, [-4.6, 0.3, 0], { center: true });
  kit.box(g, [0.3, 1.6, 1.2], color, [-7.5, 0.9, 0], { center: true });
  kit.box(g, [1.8, 0.8, 2.6], 0x2d3a46, [1.2, 0.4, 0], { center: true });
  for (const s of [1, -1]) kit.box(g, [4.6, 0.15, 0.15], 0x333333, [0, -1.9, 1.1 * s], { center: true });
  const rotor = new THREE.Group(); rotor.position.y = 2.1; g.add(rotor);
  kit.box(rotor, [15, 0.12, 0.6], 0x222222, [0, 0, 0], { center: true });
  kit.box(rotor, [0.6, 0.12, 15], 0x222222, [0, 0, 0], { center: true });
  const tail = new THREE.Group(); tail.position.set(-7.6, 1.0, 0.4); g.add(tail);
  kit.box(tail, [0.12, 3, 0.3], 0x222222, [0, 0, 0], { center: true });
  return { group: g, spin: t => { rotor.rotation.y = t * 30; tail.rotation.z = t * 40; } };
}

// small wind turbine
export function turbine(kit, parent, [x, y, z], h = 9) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, h, 8), kit.mat(0xf2f2f0)); tw.position.y = h / 2; tw.castShadow = true; g.add(tw);
  kit.box(g, [1.2, 0.6, 0.6], 0xf2f2f0, [0, h, 0]);
  const rotor = new THREE.Group(); rotor.position.set(0, h + 0.3, 0.5); g.add(rotor);
  for (let k = 0; k < 3; k++) { const a = new THREE.Group(); a.rotation.z = k * Math.PI * 2 / 3; rotor.add(a); kit.box(a, [0.35, 3.4, 0.08], 0xffffff, [0, 0, 0]); }
  return { group: g, rotor };
}

// follow-camera shots: fn(t,u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Moves visible overlay sprites out of the caption band (NDC y in [-band, band]) after the camera is set.
// Positions are restored by the caller each frame (sprite.userData.home).
export function bandGuard(camera, sprites, band = 0.2) {
  const up = new THREE.Vector3(), v = new THREE.Vector3(), f = new THREE.Vector3();
  return () => {
    camera.updateMatrixWorld(); up.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(f);
    for (const s of sprites) {
      if (!s.visible) continue;
      s.updateMatrixWorld();
      const p = new THREE.Vector3().setFromMatrixPosition(s.matrixWorld);
      const d = v.copy(p).sub(camera.position).dot(f); if (d <= camera.near) continue;
      const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const h = s.scale.y, cy = s.center.y;
      const yc = v.copy(p).sub(camera.position).dot(up) / half;          // NDC y of anchor
      const top = yc + (1 - cy) * h / half, bot = yc - cy * h / half;
      if (bot > band || top < -band) continue;
      const dUp = band + 0.02 - bot, dDn = -band - 0.02 - top;
      const pr = s.userData.prefer; const dy = pr ? (pr > 0 ? dUp : dDn) : ((top + bot) / 2 >= -0.05 || Math.abs(dUp) < Math.abs(dDn) ? dUp : dDn);
      s.position.addScaledVector(up, dy * half);
      s.updateMatrixWorld();
    }
  };
}

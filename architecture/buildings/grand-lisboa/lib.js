// Grand Lisboa helpers: follow-camera shots, instancing, the lotus tower profile, faceted dome, small props.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
// (copied from morpheus-hotel/lib.js)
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

// ---------------- tower ----------------
// x = across the lotus (flaring) faces, z = depth (front faces +z), y = up. Metres.
export const TZ = -14, TW = 44, TD = 26, FH = 4.8, NF = 48, ROOF = NF * FH, CROWN = 258;
export const F0 = 22;                                   // first flared floor
// lotus profile: shaft stays 44 m wide, then flares to 84 m (20 m overhang each side) at the top floor
export const wLotus = f => f < F0 ? TW : TW + 40 * Math.pow((f - F0) / (NF - 1 - F0), 1.5);

// ---------------- dome (the "golden egg") ----------------
export const DZ = 14, RX = 52, RY = 40, RZ = 40;
// faceted half-ellipsoid, non-indexed so every triangle is its own flat "panel"
export function domeGeo(scale = 1) {
  const g = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
  g.scale(RX * scale, RY * scale, RZ * scale); g.computeVertexNormals();
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return g;
}
// point on the dome surface in direction (polar angle th from the top, azimuth ph from +z toward +x)
export function domePt(th, ph, off = 0) {
  const s = Math.sin(th);
  const n = new THREE.Vector3(Math.sin(ph) * s / RX, Math.cos(th) / RY, Math.cos(ph) * s / RZ).normalize();
  return new THREE.Vector3(Math.sin(ph) * s * RX, Math.cos(th) * RY, DZ + Math.cos(ph) * s * RZ).addScaledVector(n, off);
}
// a rib along the dome surface as a tube; returns mesh (grow with setDrawRange)
export function ribTube(points, r, material) {
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), Math.max(8, points.length * 2), r, 5, false);
  const m = new THREE.Mesh(geo, material); m.castShadow = true; m.userData.n = geo.index.count; return m;
}
export const growTube = (m, k) => { m.geometry.setDrawRange(0, Math.floor(m.userData.n * k / 6) * 6); m.visible = k > 0.01; };

// mullion texture for the curtain wall
export function mullionTex(cols = 8) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#8a8f96'; for (let i = 0; i < cols; i++) g.fillRect(i * 128 / cols, 0, 3, 64);
  g.fillStyle = '#c8ccd1'; g.fillRect(0, 50, 128, 14);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// city bus, 12 m long along x
export function bus(parent, kit, color) {
  const g = new THREE.Group();
  kit.box(g, [12, 2.6, 2.55], color, [0, 0.5, 0]);
  kit.box(g, [11.2, 0.9, 2.6], 0x2d3a46, [0.2, 1.8, 0]);
  kit.box(g, [0.15, 1.6, 2.2], 0x2d3a46, [6, 1.0, 0]);
  for (const [dx, dz] of [[4, 1.2], [-4, 1.2], [4, -1.2], [-4, -1.2]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222));
    w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w);
  }
  parent.add(g); return g;
}

// lotus flower prop: returns {group, set(bloom 0..1)}
export function lotus(parent, kit) {
  const g = new THREE.Group(); parent.add(g);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 0.8, 18), kit.mat(0x5f9e47)); pad.position.y = -1.5; g.add(pad);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.2, 2.4, 10), kit.mat(0xf2c14e)); pod.position.y = 1.4; g.add(pod);
  const geo = new THREE.SphereGeometry(1, 10, 8);
  const rings = [];
  for (const [n, len, wid, col, off, open] of [[8, 10, 4.2, 0xf29bb6, 0, 1.25], [7, 8.5, 3.6, 0xf7bfd0, 0.4, 0.85], [5, 6.5, 2.8, 0xfde3ea, 0.9, 0.45]]) {
    for (let j = 0; j < n; j++) {
      const piv = new THREE.Group(); piv.rotation.order = 'YXZ'; piv.rotation.y = off + j / n * Math.PI * 2;
      const m = new THREE.Mesh(geo, kit.mat(col)); m.scale.set(wid, len, 1.1); m.position.y = len * 0.95; m.castShadow = true;
      piv.add(m); g.add(piv); rings.push({ piv, open });
    }
  }
  return { group: g, set(k) { rings.forEach(r => (r.piv.rotation.x = 0.08 + r.open * k)); } };
}

// Raffles City Chongqing helpers: confluence terrain, instanced hill city, sail towers, crystal segments.
import * as THREE from 'three';

// ---------- geography (1 unit = 2.5 m) ----------
// Peninsula points +X; Jialing on the -Z side, Yangtze on the +Z side, merged river east of the tip.
export const NORTH_EDGE = -235, SOUTH_EDGE = 275, TIP_X = 160;
export const penHalf = x => (x < 40 ? 150 : 150 * (TIP_X - x) / 120);
// signed distance-ish to the nearest shore (positive = land)
export function landD(x, z) {
  const dp = Math.min(penHalf(x) - Math.abs(z), (TIP_X - x) * 0.8);
  const dn = NORTH_EDGE - z, ds = z - SOUTH_EDGE;
  return Math.max(dp, dn, ds);
}
export const onPeninsula = (x, z) => penHalf(x) - Math.abs(z) > 0 && x < TIP_X;
export function groundH(x, z) {
  const d = landD(x, z);
  if (d <= 0) return -5;
  const n = 4 * Math.sin(x * 0.021) * Math.cos(z * 0.027) + 3 * Math.sin(x * 0.047 + z * 0.031);
  let h;
  if (onPeninsula(x, z)) {
    if (x > -95 && Math.abs(z) < 125) return 0.6;                 // the site: flat
    h = Math.min(48, Math.max(0, -80 - x) * 0.14) + n + 3;
  } else h = Math.min(60, d * 0.13) + n + 4;
  return Math.max(0.6, h * Math.min(1, d / 22) + 0.6);
}

export function terrain(scene, colors) {
  const geo = new THREE.PlaneGeometry(2600, 2600, 200, 200); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const cA = new THREE.Color(colors.ground), cB = new THREE.Color(colors.grass), cS = new THREE.Color(0xcdbf9f), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = groundH(x, z);
    pos.setY(i, h);
    const d = landD(x, z);
    if (d < 10) c.copy(cS); else c.copy(cA).lerp(cB, Math.min(1, Math.max(0, (h - 6) / 40)) * 0.7);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; scene.add(m); return m;
}

// Dense hilly city: instanced blocks + window bands. Skips water, the site and `skip(x,z)` areas.
export function hillCity(scene, { rng, colors, radius = 650, cell = 15, skip = () => false }) {
  const pts = [];
  for (let x = -radius; x < radius; x += cell) for (let z = -radius; z < radius; z += cell) {
    if (x * x + z * z > radius * radius) continue;
    const r = rng(); if (r > 0.82) continue;
    const w = cell * (0.45 + rng() * 0.35), d = cell * (0.45 + rng() * 0.35);
    const cx = x + cell / 2 + (rng() - 0.5) * 3, cz = z + cell / 2 + (rng() - 0.5) * 3;
    if ([[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([a, b]) => landD(cx + a * w / 2, cz + b * d / 2) < 6)) continue;
    if (onPeninsula(cx, cz) && cx > -105 && Math.abs(cz) < 135) continue;
    if (skip(cx, cz)) continue;
    const near = Math.hypot(cx, cz) < 260;
    const h = 10 + Math.pow(rng(), 2.0) * (near ? 45 : 60) + (rng() < 0.06 ? 50 : 0);
    const base = groundH(cx, cz) - 3;
    pts.push({ cx, cz, w, d, h, base, alt: rng() });
  }
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  const body = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.85 }), pts.length);
  const band = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0x5d7f9b, roughness: 0.35 }), pts.length * 2);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color();
  const palette = [colors.building, colors.buildingAlt, 0xd8d2c6, 0xcab9a5, 0xe3e0da];
  let nb = 0;
  pts.forEach((p, i) => {
    M.compose(P.set(p.cx, p.base, p.cz), q, S.set(p.w, p.h + 3, p.d)); body.setMatrixAt(i, M);
    body.setColorAt(i, c.set(palette[Math.floor(p.alt * palette.length)]));
    for (const f of [0.45, 0.75]) {
      M.compose(P.set(p.cx, p.base + 3 + p.h * f, p.cz), q, S.set(p.w + 0.3, Math.min(2.2, p.h * 0.08), p.d + 0.3)); band.setMatrixAt(nb++, M);
    }
  });
  band.count = nb;
  body.castShadow = body.receiveShadow = true; band.receiveShadow = true;
  scene.add(body, band); return { body, band, count: pts.length };
}

// ---------- sail tower ----------
// A stack of floor slices that can rise, lean forward (+X) like a sail, and sway along Z.
export function sailTower(scene, kit, { x, z, H, dx, dz, curve, N = 20, glass = 0x8fb8d6 }) {
  const g = new THREE.Group(); scene.add(g);
  const h = H / N, slices = [], sails = [];
  const bodyM = kit.mat(glass, { roughness: 0.3, metalness: 0.15 }), bandM = kit.mat(0xf1eee8), sailM = kit.mat(0xf6f4ef, { roughness: 0.6 });
  const bodyG = new THREE.BoxGeometry(dx - 0.8, h - 0.6, dz - 0.8), bandG = new THREE.BoxGeometry(dx, 0.6, dz);
  for (let i = 0; i < N; i++) {
    const s = new THREE.Group();
    const b = new THREE.Mesh(bodyG, bodyM); b.position.y = h / 2 + 0.3; b.castShadow = b.receiveShadow = true;
    const f = new THREE.Mesh(bandG, bandM); f.position.y = 0.3; f.castShadow = f.receiveShadow = true;
    s.add(b, f); g.add(s); slices.push({ s, y: i * h });
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(dx, 0.8, dz), bandM); cap.castShadow = cap.receiveShadow = true; g.add(cap);
  const NS = N + 2, sailG = new THREE.BoxGeometry(1.0, h + 0.05, dz * 0.82);
  for (let i = 0; i < NS; i++) { const m = new THREE.Mesh(sailG, sailM); m.castShadow = true; g.add(m); sails.push({ m, y: i * h }); }
  const T = { g, H, x, z, dx, dz, curve, slices, sails, cap, top: new THREE.Vector3(x, H, z) };
  // grow 0..1, k = lean amount 0..1, sway = z offset at the roof, sail 0..1
  T.pose = (grow, k, sway, sail) => {
    const shown = grow * N;
    slices.forEach(({ s, y }, i) => {
      const u = (y + h / 2) / H, vis = shown > i;
      s.visible = vis; if (!vis) return;
      s.scale.y = Math.min(1, shown - i);
      s.position.set(x + k * curve * u * u, y, z + sway * u * u);
      s.rotation.z = -k * curve * 2 * u / H * 0.9;
    });
    cap.visible = grow >= 1; cap.position.set(x + k * curve, H + 0.4, z + sway);
    sails.forEach(({ m, y }, i) => {
      const u = (y + h / 2) / H, vis = sail * NS > i && grow >= 1;
      m.visible = vis; if (!vis) return;
      m.scale.y = Math.min(1, sail * NS - i);
      m.position.set(x + dx / 2 + 0.9 + k * curve * 1.12 * u * u, y + h / 2, z + sway * u * u);
      m.rotation.z = -k * curve * 2.2 * u / H;
    });
    T.top.set(x + k * curve, H, z + sway);
  };
  return T;
}

// ---------- the Crystal ----------
export function crystalProfile(s = 1) {
  const p = [[-5.5, 0], [5.5, 0], [6.5, 3], [6.5, 7.4], [4.4, 10.6], [-4.4, 10.6], [-6.5, 7.4], [-6.5, 3]];
  const sh = new THREE.Shape(); p.forEach(([a, b], i) => (i ? sh.lineTo(a * s, b * s) : sh.moveTo(a * s, b * s))); sh.closePath();
  return { sh, p };
}
export function crystalSegment(parent, kit, len, { glassMat, ribMat, floorColor = 0xe9e4da }) {
  const g = new THREE.Group(); parent.add(g);
  const { sh, p } = crystalProfile(1);
  const shellG = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
  const shell = new THREE.Mesh(shellG, glassMat); shell.renderOrder = 2; g.add(shell);
  // rib frame: profile ring
  const ring = new THREE.Shape(); p.forEach(([a, b], i) => (i ? ring.lineTo(a * 1.04, b * 1.03) : ring.moveTo(a * 1.04, b * 1.03))); ring.closePath();
  const hole = new THREE.Path(); p.forEach(([a, b], i) => (i ? hole.lineTo(a * 0.93, b * 0.93 + 0.35) : hole.moveTo(a * 0.93, b * 0.93 + 0.35))); hole.closePath();
  ring.holes.push(hole);
  const ribG = new THREE.ExtrudeGeometry(ring, { depth: 0.35, bevelEnabled: false });
  const ribs = [];
  for (let zz = 0; zz <= len - 0.3; zz += 2.6) { const r = new THREE.Mesh(ribG, ribMat); r.position.z = zz; r.castShadow = true; g.add(r); ribs.push(r); }
  const lastRib = new THREE.Mesh(ribG, ribMat); lastRib.position.z = len - 0.35; g.add(lastRib);
  // roof spine + floor
  kit.box(g, [9, 0.35, len], 0xdfe6ea, [0, 10.55, len / 2], { material: ribMat });
  kit.box(g, [11, 0.5, len], floorColor, [0, 0, len / 2]);
  g.userData = { shell, len };
  return g;
}

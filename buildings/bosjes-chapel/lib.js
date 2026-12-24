// Bosjes Chapel helpers: follow shots (copied from copenhill/lib.js), the roof height field and its thin-shell
// geometry, glass panels that follow the roof, jagged mountains, a Cape Dutch farmhouse, tractor, instanced boxes.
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

// ---------- roof (metres). Long axis x, roof spans x in [-LX, LX], z in [-LZ, LZ]. ----------
export const LX = 16, LZ = 9, TH = 0.38, FLAT = 6.0;        // half-length, half-width, shell thickness, naive slab underside
export const WX = 14, WZ = 7;                                // glass line / naive walls
export const BUT = [[-8, -LZ], [8, -LZ], [-8, LZ], [8, LZ]]; // the four buttresses under the four low points
const p = u => 0.5 + 0.5 * Math.cos(2 * Math.PI * u);       // 1 at u = 0, ±1; 0 at u = ±0.5
// underside height at (x, z). morph 0 = flat slab, 1 = wave. lift = extra corner rise (m)
export function roofY(x, z, morph = 1, lift = 0) {
  const u = Math.max(-1, Math.min(1, x / LX)), v = Math.max(-1, Math.min(1, z / LZ)), v2 = v * v;
  const wave = 0.9 + v2 * p(u) * 9.1 + (1 - v2) * (4.2 + 3.2 * p(u)) + lift * Math.pow(u * u * v2, 2.5);
  return FLAT + (wave - FLAT) * morph;
}

// Closed thin shell over the height field. Returns mesh; call geo.userData.update(morph, lift)
export function shellGeo(NU = 56, NV = 30) {
  const g = new THREE.BufferGeometry();
  const ring = [];                                           // perimeter (i, j) in order
  for (let i = 0; i < NU; i++) ring.push([i, 0]);
  for (let j = 0; j < NV; j++) ring.push([NU, j]);
  for (let i = NU; i > 0; i--) ring.push([i, NV]);
  for (let j = NV; j > 0; j--) ring.push([0, j]);
  const nTop = (NU + 1) * (NV + 1), nV = nTop * 2;
  const pos = new Float32Array(nV * 3), idx = [];
  const T = (i, j) => j * (NU + 1) + i, B = (i, j) => nTop + T(i, j);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    idx.push(T(i, j), T(i, j + 1), T(i + 1, j), T(i + 1, j), T(i, j + 1), T(i + 1, j + 1));
    idx.push(B(i, j), B(i + 1, j), B(i, j + 1), B(i + 1, j), B(i + 1, j + 1), B(i, j + 1));
  }
  for (let k = 0; k < ring.length; k++) {
    const [a, b] = ring[k], [c, d] = ring[(k + 1) % ring.length];
    idx.push(T(a, b), B(a, b), T(c, d), T(c, d), B(a, b), B(c, d));
  }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  let last = '';
  g.userData.update = (morph, lift = 0) => {
    const key = morph.toFixed(4) + ',' + lift.toFixed(4); if (key === last) return; last = key;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const x = -LX + 2 * LX * i / NU, z = -LZ + 2 * LZ * j / NV, y = roofY(x, z, morph, lift);
      pos.set([x, y + TH, z], T(i, j) * 3); pos.set([x, y, z], B(i, j) * 3);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  g.userData.update(0, 0);
  return g;
}

// glass panel list around the WX x WZ rectangle, panels ~2 m wide; each {a:[x,z], b:[x,z]}
export function panelList(step = 2) {
  const out = [], seg = (x0, z0, x1, z1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let k = 0; k < n; k++) out.push({ a: [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n], b: [x0 + (x1 - x0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n] });
  };
  seg(-WX, WZ, WX, WZ); seg(WX, WZ, WX, -WZ); seg(WX, -WZ, -WX, -WZ); seg(-WX, -WZ, -WX, WZ);
  return out;
}
// quad geometry for one panel: bottom y0, top follows the roof (4 sub-columns so it hugs the curve)
export function panelGeo(pn, y0 = 0.3) {
  const g = new THREE.BufferGeometry(), S = 4, pos = new Float32Array((S + 1) * 2 * 3), idx = [];
  for (let k = 0; k < S; k++) { const a = k * 2, b = a + 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.userData.update = (morph, lift) => {
    for (let k = 0; k <= S; k++) {
      const x = pn.a[0] + (pn.b[0] - pn.a[0]) * k / S, z = pn.a[1] + (pn.b[1] - pn.a[1]) * k / S;
      pos.set([x, y0, z, x, roofY(x, z, morph, lift) - 0.02, z], k * 6);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  g.userData.update(1, 0); return g;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// jagged low-poly mountain (cone with jittered vertices). Returns mesh; geometry exposed for mirroring.
export function mountain(kit, parent, [x, z], r, h, color, seed) {
  let s = seed; const R = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const g = new THREE.ConeGeometry(r, h, 7, 3); g.translate(0, h / 2, 0);
  const P = g.attributes.position, map = new Map();
  for (let i = 0; i < P.count; i++) {
    const r2 = v => Math.round(v * 100) || 0, k = `${r2(P.getX(i))},${r2(P.getY(i))},${r2(P.getZ(i))}`;
    if (!map.has(k)) map.set(k, [(R() - 0.5) * r * 0.35, (R() - 0.5) * h * 0.22, (R() - 0.5) * r * 0.35]);
    const j = map.get(k), top = P.getY(i) > h - 0.01, bot = P.getY(i) < 0.01;
    P.setXYZ(i, P.getX(i) + (top ? j[0] * 0.3 : j[0]), P.getY(i) + (bot || top ? 0 : j[1]), P.getZ(i) + (top ? j[2] * 0.3 : j[2]));
  }
  g.computeVertexNormals();
  const mt = kit.mat(color, { roughness: 1, unique: true }); mt.side = THREE.DoubleSide; mt.flatShading = true;
  const m = new THREE.Mesh(g, mt); m.position.set(x, -0.5, z); m.castShadow = false; m.receiveShadow = true;
  parent.add(m); return m;
}

// Cape Dutch farmhouse: white walls, dark thatch, curvy central gable. Faces +z. ~24 m long.
export function capeDutch(kit, parent, [x, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  const white = 0xf6f3ec;
  kit.box(g, [24, 3.6, 8], white, [0, 0, 0]);
  const roofShape = new THREE.Shape(); roofShape.moveTo(-4.6, 0); roofShape.lineTo(0, 4.2); roofShape.lineTo(4.6, 0); roofShape.lineTo(-4.6, 0);
  const rg = new THREE.ExtrudeGeometry(roofShape, { depth: 24.4, bevelEnabled: false }); rg.translate(0, 0, -12.2); rg.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rg, kit.mat(0x6b5a45)); roof.position.y = 3.6; roof.castShadow = roof.receiveShadow = true; g.add(roof);
  // curvy (holbol) gable on the front centre
  const s = new THREE.Shape(), W = 3.2;
  s.moveTo(-W, 0); s.lineTo(-W, 3.2);
  s.bezierCurveTo(-W - 0.8, 4.4, -W + 0.6, 5.2, -1.6, 5.6); s.bezierCurveTo(-1.8, 6.6, -0.8, 7.6, 0, 7.8);
  s.bezierCurveTo(0.8, 7.6, 1.8, 6.6, 1.6, 5.6); s.bezierCurveTo(W - 0.6, 5.2, W + 0.8, 4.4, W, 3.2); s.lineTo(W, 0); s.lineTo(-W, 0);
  const gg = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 8 });
  const gable = new THREE.Mesh(gg, kit.mat(white)); gable.position.set(0, 0, 4.0); gable.castShadow = true; g.add(gable);
  // end gables
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(gg, kit.mat(white)); e.rotation.y = Math.PI / 2; e.scale.set(1.25, 0.95, 1); e.position.set(sx * 12.3 - 0.3, 0, 0); e.castShadow = true; g.add(e); }
  // door + green shutters
  kit.box(g, [1.4, 2.3, 0.2], 0x5a3d26, [0, 0, 4.65]);
  for (const wx of [-9, -6, 6, 9]) { kit.box(g, [1.2, 1.5, 0.15], 0x2f4a3a, [wx, 1.2, 4.05]); kit.box(g, [0.7, 1.3, 0.16], 0x3a6b52, [wx - 0.95, 1.3, 4.05]); kit.box(g, [0.7, 1.3, 0.16], 0x3a6b52, [wx + 0.95, 1.3, 4.05]); }
  return g;
}

// Tractor (faces +x), ~4 m
export function tractor(kit, parent, color = 0x3f8f4f) {
  const g = new THREE.Group();
  kit.box(g, [3.2, 1.0, 1.4], color, [0.3, 0.8, 0]);
  kit.box(g, [1.4, 1.5, 1.4], color, [-0.6, 1.8, 0]);
  kit.box(g, [1.3, 1.1, 1.3], 0x2d3a46, [-0.6, 2.0, 0]);
  kit.box(g, [0.15, 1.0, 0.15], 0x333333, [1.3, 1.8, 0.4]);
  for (const [x, r] of [[-1.0, 0.85], [1.4, 0.5]]) for (const z of [0.85, -0.85]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.45, 12), kit.mat(0x1d1d1d)); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); w.castShadow = true; g.add(w);
  }
  parent.add(g); return g;
}

// Set a unit rod (CylinderGeometry translated to y in [0,1]) between A and B with radius r
const _up = new THREE.Vector3(0, 1, 0);
export function setRod(m, A, B, r) {
  const d = B.clone().sub(A), len = d.length();
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, d.normalize()); m.scale.set(r, Math.max(1e-3, len), r);
}
export function unitRod(material) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 8); geo.translate(0, 0.5, 0);
  return new THREE.Mesh(geo, material);
}

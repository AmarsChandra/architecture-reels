// Iron Bridge helpers: gorge terrain, iron arch geometry, Severn trows, water chop, overlay guards.
// 1 unit = 1 m. The river (Severn) flows along Z; the bridge spans X, banks at x = ±SPAN/2.
import * as THREE from 'three';

export const HALF = 15.3;          // half of the 30.6 m clear span
export const SPRING = 0.8;         // arch centre height (springing) above normal water
export const DECK = 17.8;          // road surface height
export const RIB_Z = [-3.2, -1.6, 0, 1.6, 3.2];   // five ribs
export const ARC_R = [15.3, 15.9, 16.5];          // inner, middle, outer ring of each rib

// bank cross-section (u = distance from river centre, y): towpath, steep slope, town bench, upper slope
export const BANK = [[15.3, -6], [16, 0.6], [21, 0.6], [28, 8], [34, DECK], [64, DECK], [95, 36], [180, 75], [180, -7], [15.3, -7]];
export function bankGeo(side, len = 900) {
  const s = new THREE.Shape();
  BANK.forEach(([u, y], i) => (i ? s.lineTo(side * u, y) : s.moveTo(side * u, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2); g.computeVertexNormals(); return g;
}
export function bankY(u) {           // ground height at distance u from the centre line
  for (let i = 1; i < 8; i++) { const [a, ya] = BANK[i], [b, yb] = BANK[i + 1]; if (u >= a && u <= b) return ya + (yb - ya) * (u - a) / (b - a); }
  return u < 16 ? 0 : 75;
}

// quarter-circle arc (torus segment) in the XY plane, centre (0, SPRING), side +1 = right half, -1 = left half
export function halfArc(r, tube, side) {
  const g = new THREE.TorusGeometry(r, tube, 5, 22, Math.PI / 2);
  if (side < 0) g.rotateZ(Math.PI / 2);
  g.translate(0, SPRING, 0); return g;
}
export const arcPoint = (r, a) => [Math.cos(a) * r, SPRING + Math.sin(a) * r];

// half-width naive stone viaduct (right half; left half mirrored), with arch holes
export function stoneHalfGeo(side) {
  const S = v => side * v;
  const s = new THREE.Shape();
  s.moveTo(0, -7); s.lineTo(S(31), -7); s.lineTo(S(31), 12); s.lineTo(0, 12); s.lineTo(0, -7);
  for (const [c, hw] of [[4, 2.8], [12.25, 3.05]]) {
    const h = new THREE.Path(); h.moveTo(S(c - hw), -6); h.lineTo(S(c + hw), -6); h.lineTo(S(c + hw), 4);
    for (let k = 1; k <= 12; k++) { const a = Math.PI * k / 12; h.lineTo(S(c + Math.cos(a) * hw), 4 + Math.sin(a) * hw); }
    h.lineTo(S(c - hw), -6); s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -4); g.computeVertexNormals(); return g;
}

// Severn trow: single-masted river barge sailing along local +x, mast ~12 m
export function trow(kit, parent, sail = 0xc9a77a, hull = 0x5a3d2b) {
  const g = new THREE.Group();
  kit.box(g, [17, 1.8, 4.2], hull, [0, -1.2, 0]);
  kit.box(g, [17.2, 0.3, 4.4], 0x3b2a1e, [0, 0.55, 0]);
  const bow = kit.box(g, [3, 1.8, 2.97], hull, [8.5, -1.2, 0]); bow.rotation.y = Math.PI / 4;
  for (let n = 0; n < 4; n++) kit.box(g, [1.6, 0.9, 1.6], [0x7a5a40, 0x3a3a3a, 0x8a6a4a, 0x3a3a3a][n], [-5 + n * 2.2, 0.6, 0]);   // cargo: coal, iron
  kit.box(g, [2.4, 1.4, 3.2], 0x7a5a40, [-7, 0.6, 0]);
  const mast = new THREE.Group(); mast.position.set(2, 0.6, 0); g.add(mast);
  kit.rod(mast, [0, 0, 0], [0, 12, 0], 0.16, 0x3b2a1e, { shadow: true });
  const sm = kit.mat(sail, { roughness: 0.95 });
  kit.box(mast, [0.15, 5.2, 5.6], 0, [0.3, 3, 0], { material: sm });
  kit.box(mast, [0.15, 2.6, 3.8], 0, [0.3, 8.6, 0], { material: sm });
  kit.rod(mast, [0.2, 8.3, -3], [0.2, 8.3, 3], 0.08, 0x3b2a1e);
  kit.rod(mast, [0.2, 11.3, -2], [0.2, 11.3, 2], 0.07, 0x3b2a1e);
  kit.rod(g, [2, 12.4, 0], [8.4, 0.6, 0], 0.03, 0x333333);
  kit.rod(g, [2, 12.4, 0], [-8, 0.6, 0], 0.03, 0x333333);
  const crew = [kit.person(g, [-7, 1.3, 0.6], 0.9), kit.person(g, [6, 0.7, -0.9], 0.9)];
  g.userData = { mast, crew };
  parent.add(g); return g;
}

// rectangular animated chop patch (centre at parent origin)
export function chopRect(parent, color, w, d, sx = 40, sz = 60) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.5, flow = 3) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], z = base[i + 2] - t * flow;
      a[i + 1] = amp * (Math.sin(x * 0.45 + t * 2.1) * 0.45 + Math.sin(z * 0.33 + x * 0.1) * 0.6 + Math.sin((x - z) * 0.7 + t * 3.3) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// gabled cottage (Ironbridge town)
export function cottage(kit, parent, [x, y, z], w, d, h, wall, roof, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], wall, [0, 0, 0]);
  const rg = new THREE.CylinderGeometry(0.01, d * 0.62, w, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(Math.PI / 6);
  const r = new THREE.Mesh(rg, kit.mat(roof)); r.position.set(0, h + d * 0.28, 0); r.scale.set(1.04, 0.9, 1); r.castShadow = true; g.add(r);
  kit.box(g, [0.8, 1.8, 0.8], 0x6a4a3a, [w * 0.3, h + d * 0.2, 0]);
  for (const sx of [-0.25, 0.25]) kit.box(g, [w * 0.16, h * 0.22, d + 0.06], 0x3f4f5f, [sx * w, h * 0.5, 0]);
  return g;
}

// Push an overlay sprite vertically out of the caption band (NDC y in [lo, hi]).
// Caption band = 42-58 % of frame height => NDC -0.16..0.16; keep a margin.
export function bandGuard(cam, s, lo = -0.22, hi = 0.22) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.02 * half, dyDn = bLo - top - 0.02 * half;
  const fitsUp = top + dyUp < 0.9 * half, fitsDn = bot + dyDn > -0.9 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}
// Place a sprite at a fixed screen spot: ndc (x, y), height = frac of frame height
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}

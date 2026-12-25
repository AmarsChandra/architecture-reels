// Cologne Cathedral helpers: instanced boxes/segments with height reveal, gable prisms, parchment texture.
import * as THREE from 'three';

// layout (metres). Axis along x: west front (towers) at -x, apse at +x. Rhine east of the apse.
export const WX = -70;                 // west facade plane
export const TWX = -61, TWZ = 17;      // tower centres (south tower at +z, north tower at -z)
export const TW = 18;                  // tower footprint
export const NX0 = -52, NX1 = -5;      // nave
export const TRX0 = -5, TRX1 = 25, TRZ = 43;  // transept
export const CX0 = 25, CX1 = 62;       // choir straight part, apse centre at CX1
export const HV = 43, RIDGE = 61, HA = 19;    // central vessel wall top, roof ridge, aisle wall top
export const CZ = 7.5, AZ = 22;        // central vessel half width, aisle outer wall
export const STUMP = 56;               // medieval south tower stump height
export const SHAFT = 96, OCT = 112, TOP = 157;
export const RIVER_X = 170, RIVER_W = 380;

// instanced boxes. list items {p:[x,y,z] centre, s:[w,h,d], r?:rotY, y0?:reveal height}
// returns mesh with .reveal(h): show only items whose y0 < h (list sorted by y0)
export function instBoxes(parent, material, list, cast = true, geo = null) {
  list = list.slice().sort((a, b) => (a.y0 ?? a.p[1]) - (b.y0 ?? b.p[1]));
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  const col = new THREE.Color();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, col.set(o.c)); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m);
  m.computeBoundingSphere();   // cache the full extent so partial reveals are never culled
  const ys = list.map(o => o.y0 ?? o.p[1]);
  m.userData.reveal = h => { let n = 0; while (n < ys.length && ys[n] < h) n++; m.count = n; m.visible = n > 0; };
  return m;
}

// instanced segments: list of {a:V3, b:V3, w, h}; sorted by lower end, .reveal(h) like instBoxes
export function instSegs(parent, material, list, cast = true) {
  const key = s => s.k ?? Math.max(s.a.y, s.b.y);
  list = list.slice().sort((p, q) => key(p) - key(q));
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), Z = new THREE.Vector3(0, 0, 1);
  list.forEach((s, i) => {
    const dir = s.b.clone().sub(s.a), len = dir.length();
    d.position.copy(s.a).add(s.b).multiplyScalar(0.5);
    d.quaternion.setFromUnitVectors(Z, dir.normalize()); d.scale.set(s.w, s.h ?? s.w, len + (s.ext ?? 0.1)); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m);
  m.computeBoundingSphere();
  const ys = list.map(key);
  m.userData.reveal = h => { let n = 0; while (n < ys.length && ys[n] <= h + 0.01) n++; m.count = n; m.visible = n > 0; };
  return m;
}

// unit gable prism: base 1x1 at y 0, ridge along x at y 1
export function gableGeo(top = 0.03) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setZ(i, p.getZ(i) * top);
  g.computeVertexNormals(); return g;
}
// unit lean-to: base 1x1 at y 0, high side at +z
export function leanGeo() {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5 && p.getZ(i) < 0) p.setY(i, 0.05);
  g.computeVertexNormals(); return g;
}

// position along a polyline at fraction f
export function alongPath(pts, f) {
  const seg = []; let total = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = Math.min(1, Math.max(0, f)) * total;
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return pts[i].clone().lerp(pts[i + 1], x / (seg[i] || 1)); x -= seg[i]; }
  return pts[pts.length - 1].clone();
}

// The medieval facade drawing ("Plan F"): ink twin-spire elevation on parchment. Returns a CanvasTexture.
export function planTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 600;
  const g = c.getContext('2d');
  g.fillStyle = '#efe0b8'; g.fillRect(0, 0, 256, 600);
  g.fillStyle = 'rgba(160,120,60,0.18)'; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % 256, (i * 97) % 600, 30, 18);
  g.strokeStyle = '#4a3220'; g.lineWidth = 3;
  const tower = (cx) => {
    g.strokeRect(cx - 38, 250, 76, 330);
    for (let y = 270; y < 560; y += 46) { g.beginPath(); g.moveTo(cx - 14, y + 34); g.lineTo(cx - 14, y + 8); g.quadraticCurveTo(cx, y - 6, cx + 14, y + 8); g.lineTo(cx + 14, y + 34); g.stroke(); }
    g.strokeRect(cx - 28, 200, 56, 50);
    g.beginPath(); g.moveTo(cx - 28, 200); g.lineTo(cx, 30); g.lineTo(cx + 28, 200); g.stroke();
    for (let y = 60; y < 200; y += 18) { const w = (y - 30) / 170 * 28; g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx + w, y); g.stroke(); }
    g.beginPath(); g.moveTo(cx, 30); g.lineTo(cx, 14); g.stroke();
  };
  tower(62); tower(194);
  g.strokeRect(100, 330, 56, 250);
  g.beginPath(); g.moveTo(100, 330); g.lineTo(128, 290); g.lineTo(156, 330); g.stroke();
  g.beginPath(); g.moveTo(112, 580); g.lineTo(112, 470); g.quadraticCurveTo(128, 440, 144, 470); g.lineTo(144, 580); g.stroke();
  g.beginPath(); g.arc(128, 395, 18, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// one half (side -1 left / +1 right) of the plan as a mesh, w x h, pivot at its inner bottom edge
export function planHalf(tex, side, w, h) {
  const geo = new THREE.PlaneGeometry(w / 2, h);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, side < 0 ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5);
  geo.translate(side * w / 4, h / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }));
  m.castShadow = true; return m;
}

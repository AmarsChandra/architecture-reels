// LEGO House helpers: tiled-wall texture + per-face UV scaling, gabled town houses, stepped stairs,
// polyline walkers and a follow-shot extension for the Director (pattern from copenhill/lib.js).
import * as THREE from 'three';

// White glazed tiles in running bond, each tile 2:1 like a 2x4 brick seen from the side.
// The texture covers 2 tiles across x 4 rows; TILE_W / TILE_H are the world size of one tile.
export const TILE_W = 1.6, TILE_H = 0.8;
export function tileTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, 256, 256);              // grout
  const tw = 128, th = 64, gap = 5;
  for (let r = 0; r < 4; r++) {
    const off = r % 2 ? tw / 2 : 0;
    for (let k = -1; k < 3; k++) {
      const x = k * tw + off, y = r * th;
      const v = 246 - ((r * 3 + k * 5 + 8) % 4) * 3;
      const gr = g.createLinearGradient(0, y, 0, y + th);
      gr.addColorStop(0, `rgb(${v},${v},${v - 2})`); gr.addColorStop(1, `rgb(${v - 14},${v - 14},${v - 16})`);
      g.fillStyle = gr; g.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap);
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x + gap / 2 + 6, y + gap / 2 + 4, tw - gap - 12, 5);   // glaze highlight
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// BoxGeometry whose UVs are in "texture repeats" so one shared texture tiles at a fixed world size.
export function tiledBoxGeo(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const sx = 2 * TILE_W, sy = 4 * TILE_H;
  // face order: +x, -x, +y, -y, +z, -z (4 verts each)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / sx, uv.getY(i) * dims[f][1] / sy);
  }
  uv.needsUpdate = true; return geo;
}

// Small Danish town house: brick body + gabled roof. Faces +z.
const roofGeoCache = new Map();
function gableGeo(w, d, rh) {
  const k = `${w},${d},${rh}`; if (roofGeoCache.has(k)) return roofGeoCache.get(k);
  const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.4, 0); s.lineTo(d / 2 + 0.4, 0); s.lineTo(0, rh); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.6, bevelEnabled: false }); g.translate(0, 0, -(w + 0.6) / 2); g.rotateY(Math.PI / 2);
  roofGeoCache.set(k, g); return g;
}
export function house(kit, parent, [x, z], { w = 12, d = 8, h = 4.5, rot = 0, wall = 0xb5533c, roof = 0x3d4047 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h, d], wall, [0, 0, 0]);
  const r = new THREE.Mesh(gableGeo(w, d, d * 0.45), kit.mat(roof)); r.position.y = h; r.castShadow = r.receiveShadow = true; g.add(r);
  for (let k = -1; k <= 1; k++) kit.box(g, [1.4, 1.3, 0.15], 0x3a4b5c, [k * w / 3.3, h * 0.42, d / 2 + 0.02]);
  kit.box(g, [1.1, 2.1, 0.15], 0xf3efe6, [w * 0.38, 0, d / 2 + 0.02]);
  return g;
}

// Straight flight of giant steps from (a) at y0 to (b) at y1 along one axis; steps are solid boxes.
// axis 'z' or 'x'; returns array of step meshes in climbing order.
export function stairs(kit, parent, material, { axis = 'z', from, to, y0, y1, width, center, n }) {
  const out = [], rise = (y1 - y0) / n, run = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const h = rise * (i + 1), mid = from + run * (i + 0.5), len = Math.abs(run);
    const dims = axis === 'z' ? [width, h, len] : [len, h, width];
    const pos = axis === 'z' ? [center, y0, mid] : [mid, y0, center];
    out.push(kit.box(parent, dims, 0, pos, { material }));
  }
  return out;
}

// Walker along a polyline (3D points). mode 'loop' wraps, 'ping' goes back and forth.
export function pathPoint(pts, s, mode = 'ping') {
  const seg = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]); seg.push(l); L += l; }
  let d = mode === 'loop' ? ((s % L) + L) % L : (() => { const m = ((s % (2 * L)) + 2 * L) % (2 * L); return m > L ? 2 * L - m : m; })();
  let dir = 1; if (mode === 'ping') { const m = ((s % (2 * L)) + 2 * L) % (2 * L); dir = m > L ? -1 : 1; }
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const k = Math.min(1, d / seg[i]), a = pts[i], b = pts[i + 1];
      return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], yaw: Math.atan2((b[0] - a[0]) * dir, (b[2] - a[2]) * dir) };
    }
    d -= seg[i];
  }
  return { p: pts[0], yaw: 0 };
}

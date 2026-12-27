// Sacsayhuamán helpers: hill + valley heightfield, zig-zag wall plan, polygonal (many-sided) block tessellation,
// pillow-faced block geometry, merged geometry, instanced boxes, screen-anchored labels, Director with path shots + shake.
// World: esplanade (flat, y = 0) at z > 0. Three zig-zag terrace walls step up toward -z (tops at 6, 12, 18 m).
// Summit behind them, then the slope drops south (-z) to Cusco in the valley at y = -110.
import * as THREE from 'three';

export const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const WH = 6;                    // wall height (m)
export const LEG = 18, AMP = 8;         // zig-zag: 18 m along x per leg, 8 m in/out
export const WALLS = [0, 1, 2].map(k => ({ k, zBase: -14 * k, y0: WH * k, x0: -198, x1: 198 }));
export const LEAN = 0.09;              // ~5 degrees back into the hill
export const VALLEY_Y = -110;

// zig-zag plan line of wall k at x (salient = closest to the esplanade at x = 0, ±36, ...)
export function zigZ(k, x) {
  const f = x / LEG, i = Math.floor(f), t = f - i;
  const zi = n => (Math.abs(n) % 2 ? -AMP : 0);
  return WALLS[k].zBase + zi(i) + (zi(i + 1) - zi(i)) * t;
}
export function zigPts(k, x0 = WALLS[k].x0, x1 = WALLS[k].x1) {
  const out = [];
  for (let x = x0; x <= x1 + 1e-6; x += LEG) out.push([x, zigZ(k, x)]);
  return out;
}

const noise = (x, z) => 1.6 * Math.sin(x * 0.037 + z * 0.023) + 1.1 * Math.sin(x * 0.091 - z * 0.071 + 1.3) + 0.5 * Math.sin(z * 0.17 + x * 0.05);
// ground height (terraces themselves are separate solids)
export function H(x, z) {
  let h = 0;
  if (z > 150) h += (z - 150) * 0.32 + noise(x, z) * sm((z - 150) / 40) * 2;          // hills beyond the esplanade
  if (z < -44) {                                                                       // summit, then down to the city
    const s = 18 + noise(x, z) * 0.4 * sm((-50 - z) / 20);
    h = z > -80 ? s : s + (VALLEY_Y - 18) * sm((-80 - z) / 190);
    if (z < -270) h = VALLEY_Y;
  }
  const ax = Math.abs(x);
  if (ax > 186) {                                                                     // rocky shoulders at the wall ends
    let m = 27 * sm((ax - 190) / 15) * sm((z + 95) / 14) * sm((18 - z) / 12);
    if (ax > 260) m -= (ax - 260) * 0.15;
    h = Math.max(h, m + noise(x, z) * sm((ax - 200) / 20));
  }
  return h;
}

// ---------- polygonal tessellation of a wall face (u along, v up) ----------
// returns [{pts:[[u,v],...], i0, j0, w, h, giant}]
export function tessellate(L, Hh, r, { cw = 1.8, rows = 3, giant = null } = {}) {
  const nu = Math.max(1, Math.round(L / cw)), nv = rows;
  const vs = [0]; let acc = 0; const wts = []; for (let j = 0; j < nv; j++) wts.push(0.8 + r() * 0.45 + (j === 0 ? 0.25 : 0));
  const tot = wts.reduce((a, b) => a + b, 0); for (let j = 0; j < nv; j++) { acc += wts[j] / tot * Hh; vs.push(acc); }
  const du = L / nu, jit = (a) => (r() - 0.5) * 2 * a;
  const N = [], Mh = [], Mv = [];
  for (let i = 0; i <= nu; i++) { N.push([]); for (let j = 0; j <= nv; j++) N[i].push([i * du + (i > 0 && i < nu ? jit(du * 0.2) : 0), vs[j] + (j > 0 && j < nv ? jit(0.22) : 0)]); }
  for (let i = 0; i < nu; i++) { Mh.push([]); for (let j = 0; j <= nv; j++) { const a = N[i][j], b = N[i + 1][j]; Mh[i].push([(a[0] + b[0]) / 2 + jit(du * 0.12), (a[1] + b[1]) / 2 + (j > 0 && j < nv ? jit(0.2) : 0)]); } }
  for (let i = 0; i <= nu; i++) { Mv.push([]); for (let j = 0; j < nv; j++) { const a = N[i][j], b = N[i][j + 1]; Mv[i].push([(a[0] + b[0]) / 2 + (i > 0 && i < nu ? jit(du * 0.16) : 0), (a[1] + b[1]) / 2 + jit(0.12)]); } }
  const occ = Array.from({ length: nu }, () => new Array(nv).fill(false)), blocks = [];
  const take = (i0, j0, w, h, giant = false) => {
    for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + h; j++) occ[i][j] = true;
    const i1 = i0 + w, j1 = j0 + h, pts = [];
    for (let i = i0; i < i1; i++) pts.push(N[i][j0], Mh[i][j0]);
    for (let j = j0; j < j1; j++) pts.push(N[i1][j], Mv[i1][j]);
    for (let i = i1 - 1; i >= i0; i--) pts.push(N[i + 1][j1], Mh[i][j1]);
    for (let j = j1 - 1; j >= j0; j--) pts.push(N[i0][j + 1], Mv[i0][j]);
    blocks.push({ pts: pts.map(p => [p[0], p[1]]), i0, j0, w, h, giant });
  };
  if (giant) take(giant.i0, 0, Math.min(giant.w, nu - giant.i0), nv, true);
  const fits = (i0, j0, w, h) => { if (i0 + w > nu || j0 + h > nv) return false; for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + h; j++) if (occ[i][j]) return false; return true; };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (occ[i][j]) continue;
    let w = 1 + (r() < 0.5 ? 1 : 0) + (j === 0 && r() < 0.3 ? 1 : 0), h = j < nv - 1 && r() < (j === 0 ? 0.45 : 0.25) ? 2 : 1;
    while (!fits(i, j, w, h)) { if (w > 1) w--; else h--; }
    take(i, j, w, h);
  }
  return { blocks, nu, du, N };
}

// pillow-faced block: shape in (u,v), front cap facing +z at z = 0, body back to z = -thick
export function blockGeo(pts, thick = 1.4, bev = 0.17) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -(thick - 2 * bev) - bev);
  return g;
}
export const centroid = pts => { let x = 0, y = 0; pts.forEach(p => { x += p[0]; y += p[1]; }); return [x / pts.length, y / pts.length]; };

// merge non-indexed geometries (each with an optional colour and matrix) into one vertex-coloured geometry
export function mergeColored(list) {
  let n = 0; const parts = list.map(({ geo, color, matrix }) => { const g = geo.index ? geo.toNonIndexed() : geo; if (matrix) g.applyMatrix4(matrix); n += g.attributes.position.count; return { g, color }; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0; const c = new THREE.Color();
  for (const { g, color } of parts) {
    const p = g.attributes.position, nn = g.attributes.normal, uu = g.attributes.uv; c.set(color ?? 0xffffff);
    for (let i = 0; i < p.count; i++, o++) { pos.set([p.getX(i), p.getY(i), p.getZ(i)], o * 3); nor.set([nn.getX(i), nn.getY(i), nn.getZ(i)], o * 3); col.set([c.r, c.g, c.b], o * 3); if (uu) uv.set([uu.getX(i), uu.getY(i)], o * 2); }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}

export function stdMat(color = 0xffffff, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.9, metalness: o.metalness ?? 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1, vertexColors: !!o.vertexColors, map: o.map || null, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1 });
}

// ---------- instanced boxes / prisms with per-instance colour ----------
export function instanced(parent, geo, material, items, { cast = true, recv = true } = {}) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length)); m.castShadow = cast; m.receiveShadow = recv;
  const d = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, c.set(o.c)); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true; m.count = items.length; parent.add(m); return m;
}
export const unitBox = () => new THREE.BoxGeometry(1, 1, 1);
export function prismGeo() { // gable roof: base 1x1 centred, from y -0.5 to ridge at 0.5, ridge along z
  const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(0, 0.5); s.lineTo(-0.5, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.computeVertexNormals(); return g;
}

// ---------- terrain mesh ----------
export function terrainMesh(parent, x0, x1, z0, z1, step, colorAt) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y); colorAt(x, z, y, c); col.set([c.r, c.g, c.b], i * 3); }
  const uvA = g.attributes.uv; for (let i = 0; i < p.count; i++) uvA.setXY(i, p.getX(i) / 7, p.getZ(i) / 7);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, stdMat(0xffffff, { vertexColors: true, flat: true, map: groundTex() })); m.receiveShadow = true; parent.add(m); return m;
}

// ---------- screen-anchored label: keep it at NDC (sx, sy), height = frac of frame ----------
export function hud(sprite, cam, sx, sy, frac, k = 1, dist = 6) {
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  sprite.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, sx * half).addScaledVector(u, sy * half);
  const b = sprite.userData.baseScale, h = frac * 2 * half * Math.max(1e-3, k);
  sprite.scale.set(h * b.x / b.y, h, 1); sprite.visible = k > 0.001;
}

// Director with path shots (shot.path(u, t) -> {pos, look}) and a camera shake function shake(t) -> amplitude (m)
export function makeDirector(anim, camera, shake = () => 0) {
  class Dir2 extends anim.Director {
    add(shot) { if (shot.path && !shot.from) { shot.from = shot.to = { pos: [0, 0, 1], look: [0, 0, 0] }; } return super.add(shot); }
    apply(t) {
      const i = super.apply(t), s = this.shots[i];
      if (s.path) {
        const t1 = this.shots[i + 1] ? this.shots[i + 1].t0 : s.t0 + 6, u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
        const { pos, look } = s.path(u, t); this.cam.position.set(...pos); this.cam.lookAt(...look);
      }
      const a = shake(t);
      if (a > 0) {
        this.cam.position.x += a * (Math.sin(t * 61) * 0.6 + Math.sin(t * 37 + 1) * 0.4);
        this.cam.position.y += a * (Math.sin(t * 53 + 2) * 0.6 + Math.sin(t * 29) * 0.4);
        this.cam.rotation.z += a * 0.02 * Math.sin(t * 47);
      }
      this.cam.updateMatrixWorld(); return i;
    }
  }
  return new Dir2(camera);
}

// ---------- speckle textures (give the motion metric something to bite on) ----------
function speckle(size, base, specks, seed, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  g.fillStyle = base; g.fillRect(0, 0, size, size); draw(g, r, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let _gt = null, _st = null;
export function groundTex() {
  return _gt || (_gt = speckle(256, '#c8c8c8', 0, 7, (g, r, S) => {
    for (let i = 0; i < 2600; i++) { const v = Math.floor(150 + r() * 95); g.fillStyle = `rgb(${v},${v},${v})`; const x = r() * S, y = r() * S; g.fillRect(x, y, 2 + r() * 3, 4 + r() * 7); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(110,110,110,0.25)'; g.beginPath(); g.arc(r() * S, r() * S, 6 + r() * 14, 0, 7); g.fill(); }
  }));
}
export function stoneTex() {
  return _st || (_st = speckle(256, '#d8d8d8', 0, 11, (g, r, S) => {
    for (let i = 0; i < 60; i++) { const v = Math.floor(150 + r() * 70); g.fillStyle = `rgba(${v},${v},${v},0.55)`; g.beginPath(); g.ellipse(r() * S, r() * S, 8 + r() * 26, 5 + r() * 16, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 3200; i++) { const v = Math.floor(125 + r() * 120); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * S, r() * S, 1 + r() * 2.5, 1 + r() * 2.5); }
    for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(70,70,70,0.45)'; g.lineWidth = 1; g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
  }));
}

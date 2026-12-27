// Ollantaytambo helpers: valley heightfield, instanced parts, llama, speckle textures, screen-anchored labels,
// Director with path shots. (hud / makeDirector / speckle textures adapted from the sacsayhuaman project.)
// World: town grid centred on the origin (x -84..84, z -30..30) on the valley floor (y = 0).
// Temple hill = west wall: slope 0.75 from x = -92 up to a flat top at y = 55 (x < -165), terraces on its east face (|z| < 45).
// Pinkuylluna (storehouse cliff) = east wall rising from x = 100. Urubamba river along x at z ~ 140 on a floodplain (y = -4.5).
// Quarry mountain south of the river.
import * as THREE from 'three';

export const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const TOP = 55, SLOPE = 0.75, WX0 = -92, EX0 = 100, RIVER_Z = 140, FLOOD_Y = -4.5;

function noise(x, z) {
  return Math.sin(x * 0.031 + z * 0.017) * 0.5 + Math.sin(x * 0.013 - z * 0.041 + 1.3) * 0.35 + Math.sin(x * 0.071 + z * 0.063 + 2.1) * 0.15;
}
export function H(x, z) {
  let h = 0;
  // valley floor drops gently from the town to the floodplain
  if (z > 40) h += FLOOD_Y * sm((z - 40) / 62);
  const northFade = sm((112 - z) / 26);                     // walls stop at the floodplain
  // temple hill (west)
  const w = WX0 - x;
  if (w > 0) h += Math.min(TOP, w * SLOPE) * northFade + 130 * sm((-205 - x) / 170) * sm((150 - z) / 60);
  // Pinkuylluna (east) — steep cliff
  if (x > EX0) h += (165 * sm((x - EX0) / 62)) * northFade + 60 * sm((x - 170) / 120);
  // northern mountains behind the town
  h += 170 * sm((-80 - z) / 150);
  // southern mountains across the river (quarry side)
  h += 200 * sm((z - 182) / 170);
  // rugged noise only on the high slopes (keeps terraces / town / ledges smooth)
  const rough = sm((h - 62) / 40) + sm((z - 190) / 40) * 0.6;
  h += noise(x, z) * 14 * rough;
  return h;
}

export function stdMat(color = 0xffffff, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.9, metalness: 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1, vertexColors: !!o.vertexColors, map: o.map || null, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1, depthWrite: o.depthWrite ?? true });
}

// instanced boxes / any geometry: list of {p:[x,y,z], s:[w,h,d], r?:rotY, c?:color}
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); m.userData.list = list; return m;
}
const _d = new THREE.Object3D();
export function reinst(m, f) {
  m.userData.list.forEach((o, i) => {
    _d.position.set(...o.p); _d.rotation.set(0, o.r || 0, 0); _d.scale.set(...o.s);
    if (f(o, i, _d) === false) _d.scale.set(0, 0, 0);
    _d.updateMatrix(); m.setMatrixAt(i, _d.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
}
// gable roof prism: unit footprint (ridge along x), height 1, base at y = 0
export function gableGeo() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2);
  g.computeVertexNormals(); return g;
}
export function llama(parent, color = 0xf2ebdd) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true });
  const add = (geo, p, r = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.z = r; o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.3, 0.6, 0.55), [0, 1.05, 0]);
  add(new THREE.BoxGeometry(0.28, 0.9, 0.28), [0.55, 1.65, 0], -0.12);
  add(new THREE.BoxGeometry(0.45, 0.26, 0.26), [0.72, 2.1, 0]);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.22, 0.06), [0.58, 2.32, 0.08 * s]);
  for (const [dx, dz] of [[0.5, 0.2], [0.5, -0.2], [-0.5, 0.2], [-0.5, -0.2]]) add(new THREE.BoxGeometry(0.14, 0.8, 0.14), [dx, 0.4, dz]);
  return g;
}

export function terrainMesh(parent, x0, x1, z0, z1, step, colorAt) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y); colorAt(x, z, y, c); col.set([c.r, c.g, c.b], i * 3); }
  const uvA = g.attributes.uv; for (let i = 0; i < p.count; i++) uvA.setXY(i, p.getX(i) / 9, p.getZ(i) / 9);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, stdMat(0xffffff, { vertexColors: true, flat: true, map: groundTex() })); m.receiveShadow = true; parent.add(m); return m;
}

// screen-anchored label: keep it at NDC (sx, sy), height = frac of frame height
export function hud(sprite, cam, sx, sy, frac, k = 1, dist = 6) {
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  sprite.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, sx * half).addScaledVector(u, sy * half);
  const b = sprite.userData.baseScale, h = frac * 2 * half * Math.max(1e-3, k);
  sprite.scale.set(h * b.x / b.y, h, 1); sprite.visible = k > 0.001;
}

// Director with path shots (shot.path(u, t) -> {pos, look})
export function makeDirector(anim, camera) {
  class Dir2 extends anim.Director {
    add(shot) { if (shot.path && !shot.from) { shot.from = shot.to = { pos: [0, 0, 1], look: [0, 0, 0] }; } return super.add(shot); }
    apply(t) {
      const i = super.apply(t), s = this.shots[i];
      if (s.path) {
        const t1 = this.shots[i + 1] ? this.shots[i + 1].t0 : s.t0 + 6, u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
        const { pos, look } = s.path(u, t); this.cam.position.set(...pos); this.cam.lookAt(...look);
      }
      this.cam.updateMatrixWorld(); return i;
    }
  }
  return new Dir2(camera);
}

function speckle(size, base, seed, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  g.fillStyle = base; g.fillRect(0, 0, size, size); draw(g, r, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let _gt = null, _st = null;
export function groundTex() {
  return _gt || (_gt = speckle(256, '#c8c8c8', 7, (g, r, S) => {
    for (let i = 0; i < 2600; i++) { const v = Math.floor(150 + r() * 95); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * S, r() * S, 2 + r() * 3, 4 + r() * 7); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(110,110,110,0.25)'; g.beginPath(); g.arc(r() * S, r() * S, 6 + r() * 14, 0, 7); g.fill(); }
  }));
}
export function stoneTex() {
  return _st || (_st = speckle(256, '#d8d8d8', 11, (g, r, S) => {
    for (let i = 0; i < 70; i++) { const v = Math.floor(150 + r() * 70); g.fillStyle = `rgba(${v},${v},${v},0.6)`; g.beginPath(); g.ellipse(r() * S, r() * S, 8 + r() * 22, 5 + r() * 14, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 3000; i++) { const v = Math.floor(125 + r() * 120); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * S, r() * S, 1 + r() * 2.5, 1 + r() * 2.5); }
    g.strokeStyle = 'rgba(80,80,80,0.5)'; g.lineWidth = 2;
    for (let y = 0; y < S; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 24; x < S; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  }));
}
export function waterTex() {
  return speckle(128, '#5ea9cf', 5, (g, r, S) => {
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.fillRect(r() * S, r() * S, 10 + r() * 26, 2 + r() * 2); }
  });
}

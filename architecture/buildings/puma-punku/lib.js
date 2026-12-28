// Puma Punku helpers (geometry + director/texture helpers adapted from the sacsayhuaman project lib).
import * as THREE from 'three';

export const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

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

// Director with path shots (shot.path(u, t) -> {pos, look}) and a camera shake function shake(t) -> amplitude (m)
export function makeDirector(anim, camera, shake = () => 0) {
  class Dir2 extends anim.Director {
    add(shot) { if (shot.path && !shot.from) { shot.from = shot.to = { pos: [0, 0, 1], look: [0, 0, 0] }; } return super.add(shot); }
    apply(t) {
      const i = super.apply(t), s = this.shots[i];
      if (s.path) {
        const t1 = this.shots[i + 1] ? this.shots[i + 1].t0 : s.t0 + 6, u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
        const { pos, look, roll } = s.path(u, t); this.cam.position.set(...pos); this.cam.lookAt(...look); if (roll) this.cam.rotateZ(roll);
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

// ---------- Puma Punku specific ----------
const boxAt = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

// H-block (andesite): w x h x d, base at y = 0, front (the H relief) facing +z, centred on x/z.
export function hBlockGeo(w = 1, h = 1, d = 0.6) {
  const L = [];
  const zb = -d / 2 + d * 0.2;                      // back plate
  L.push(boxAt(w, h, d * 0.4, 0, h / 2, zb));
  const zf = -d / 2 + d * 0.4 + d * 0.3;            // relief layer (front at +d/2)
  for (const s of [1, -1]) {
    L.push(boxAt(w * 0.28, h, d * 0.6, s * (w / 2 - w * 0.14), h / 2, zf));                 // posts
    L.push(boxAt(w * 0.06, h * 0.9, d * 0.3, s * (w / 2 - w * 0.31), h / 2, -d / 2 + d * 0.4 + d * 0.15)); // inner step
  }
  L.push(boxAt(w * 0.32, h * 0.26, d * 0.6, 0, h / 2, zf));                                  // crossbar
  L.push(boxAt(w * 0.2, h * 0.12, d * 0.3, 0, h / 2, -d / 2 + d * 0.4 + d * 0.15 + 0.001));  // crossbar step
  return mergeColored(L.map(geo => ({ geo, color: 0xffffff })));
}

// I-shaped cramp: long axis along z (length len), flanges at both ends, thickness t (y), centred.
export function iClampGeo(len = 1, wid = 0.5, t = 0.12) {
  const s = new THREE.Shape(), a = len / 2, f = wid / 2, b = wid * 0.18, fl = len * 0.2;
  s.moveTo(-f, -a); s.lineTo(f, -a); s.lineTo(f, -a + fl); s.lineTo(b, -a + fl); s.lineTo(b, a - fl); s.lineTo(f, a - fl); s.lineTo(f, a);
  s.lineTo(-f, a); s.lineTo(-f, a - fl); s.lineTo(-b, a - fl); s.lineTo(-b, -a + fl); s.lineTo(-f, -a + fl); s.lineTo(-f, -a);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, t, 0); // lies flat, from y=0 to t
  g.computeVertexNormals(); return g;
}

// profile (x,y) extruded along z by depth d, centred on z
export function profileGeo(pts, d = 1) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g;
}

// Llama facing +x, ~1.8 m tall at the head
export function llama(kit, parent, color = 0xf1ebe0) {
  const g = new THREE.Group(), m = kit.mat(color), dk = kit.mat(0x3a302a);
  const add = (geo, mm, x, y, z) => { const o = new THREE.Mesh(geo, mm); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.3, 0.6, 0.55), m, 0, 1.05, 0);
  add(new THREE.BoxGeometry(0.28, 0.85, 0.28), m, 0.6, 1.6, 0);
  add(new THREE.BoxGeometry(0.42, 0.26, 0.26), m, 0.72, 2.05, 0);
  add(new THREE.BoxGeometry(0.06, 0.2, 0.06), m, 0.6, 2.25, 0.08); add(new THREE.BoxGeometry(0.06, 0.2, 0.06), m, 0.6, 2.25, -0.08);
  add(new THREE.BoxGeometry(0.04, 0.05, 0.3), dk, 0.85, 2.1, 0);
  const legs = [];
  for (const [x, z] of [[0.5, 0.18], [0.5, -0.18], [-0.5, 0.18], [-0.5, -0.18]]) { const lg = new THREE.Group(); lg.position.set(x, 0.8, z); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.8, 0.13), m); leg.position.y = -0.4; leg.castShadow = true; lg.add(leg); g.add(lg); legs.push(lg); }
  add(new THREE.BoxGeometry(0.2, 0.25, 0.2), m, -0.7, 1.2, 0);
  g.userData.walk = (t, on = true) => legs.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 7 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.35 : 0));
  parent.add(g); return g;
}

// Worker in a coloured tunic (faces +x when pulling)
export function worker(kit, parent, tunic = 0xa8452e) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 1.15, 8), kit.mat(tunic)); b.position.y = 0.72; b.castShadow = true;
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.4, 6), kit.mat(0x3b2f28)); legs.position.y = 0.18;
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), kit.mat(0x8a5a3c)); h.position.y = 1.5; h.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x1d1714)); hair.position.y = 1.53;
  g.add(b, legs, h, hair); parent.add(g); return g;
}

// screen-anchored overlay for a portrait frame. sx = horizontal NDC, sy = vertical NDC (+1 top), frac = height as a fraction of frame height
export function hudP(sprite, cam, sx, sy, frac, k = 1, dist = 6) {
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const halfH = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), halfV = halfH / cam.aspect;
  sprite.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, sx * halfH).addScaledVector(u, sy * halfV);
  const b = sprite.userData.baseScale; let h = frac * 2 * halfV;
  const maxW = 2 * halfH * 0.86; if (h * b.x / b.y > maxW) h = maxW * b.y / b.x;
  h *= Math.max(1e-3, k);
  sprite.scale.set(h * b.x / b.y, h, 1); sprite.visible = k > 0.001;
}

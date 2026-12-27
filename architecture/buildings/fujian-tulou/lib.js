// Fujian tulou helpers: valley terrain, instanced boxes, round / square tulou builders,
// screen-anchored labels (hud) and a Director that also takes path shots.
import * as THREE from 'three';

// ---------- the round tulou (metres). Ring centred on the origin, gate facing +z (phi = 0).
export const R0 = 28, R1 = 27.2, I0 = 26, I1 = 26.3;   // outer / inner wall radius at base and top
export const WH = 13.6, NC = 24, CH = WH / NC, ST = 3.2; // wall height, courses, course height, storey
export const GATE_H = 6 * CH, GATE_HALF = 0.05;           // gate opening (first 6 courses)
export const WEDGE = [0.72, 1.02];                         // cut-out section for the "twist" beat
export const Ro = y => R0 + (R1 - R0) * y / WH, Ri = y => I0 + (I1 - I0) * y / WH;

const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function noise(x, z) {
  return Math.sin(x * 0.021 + z * 0.013) * 1.0 + Math.sin(x * 0.009 - z * 0.027 + 1.3) * 1.2 + Math.sin(x * 0.07 + z * 0.055) * 0.3;
}
// smooth hill height; valley stretched along +x
export function Gs(x, z) {
  const d = Math.hypot(x > 0 ? x * 0.42 : x * 0.85, z);
  const rise = sstep(115, 420, d);
  return rise * (95 + 30 * Math.sin(x * 0.006 + 1.1) + 22 * noise(x * 0.6, z * 0.6)) + 0.6 * rise * noise(x * 3, z * 3);
}
// terraced height (rice terraces on the lower slopes)
export const TER = 2.6;
export function G(x, z) {
  const h = Gs(x, z);
  if (h < 0.4) return 0;
  if (h < 70) return Math.floor(h / TER) * TER + 0.15 * (h % TER);
  return h;
}

export function stdMat(color = 0xffffff, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.9, metalness: 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1, vertexColors: !!o.vertexColors, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1 });
}

export function terrain(parent, size, seg, box = null, yoff = 0) {
  const g = box ? new THREE.PlaneGeometry(box[1] - box[0], box[3] - box[2], Math.round((box[1] - box[0]) / seg), Math.round((box[3] - box[2]) / seg)) : new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2); if (box) g.translate((box[0] + box[1]) / 2, 0, (box[2] + box[3]) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const greens = [0x8fcf5e, 0x7cbf4e, 0xa4d86a, 0x6fb049], paddy = [0x9bd36a, 0x7bbd52, 0xb6de7c, 0x9ccfb4, 0xd2d98a, 0x6faf4c];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = G(x, z), s = Gs(x, z); p.setY(i, h + yoff - (!box && x > 160 && x < 410 && z > 150 && z < 252 ? 3 : 0));
    if (s < 0.4) { const k = (Math.floor(x / 14) * 7 + Math.floor(z / 11) * 3) & 0xffff; c.set(paddy[k % paddy.length]); if (Math.hypot(x, z) < 31) c.set(0xcdb48c); }
    else if (s < 70) { const st = Math.floor(h / TER); c.set(greens[st % greens.length]); if (box && (h % TER) > TER * 0.55) c.set(0x5f9a3c); if (box && st % 3 === 1) c.lerp(new THREE.Color(0x9fd6c8), 0.35); }
    else c.set(s > 112 ? 0x557f45 : 0x4f8a3e);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, stdMat(0xffffff, { vertexColors: true, flat: true })); m.receiveShadow = true; parent.add(m); return m;
}

// ---------- instanced boxes: items {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:hex}
const _box = new THREE.BoxGeometry(1, 1, 1);
export class Inst {
  constructor(parent, items, material, { cast = true, recv = true, geo = _box } = {}) {
    this.items = items; this.mesh = new THREE.InstancedMesh(geo, material, Math.max(1, items.length));
    this.mesh.castShadow = cast; this.mesh.receiveShadow = recv; parent.add(this.mesh);
    this.d = new THREE.Object3D(); this.d.rotation.order = 'YXZ'; const col = new THREE.Color();
    items.forEach((o, i) => { if (o.c != null) this.mesh.setColorAt(i, col.set(o.c)); });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.apply(() => 1);
  }
  // k(item,i) 0..1 scales each instance (0 hides); grows from the bottom
  apply(k) {
    const d = this.d;
    this.items.forEach((o, i) => {
      const v = Math.max(0, Math.min(1, k(o, i))), h = o.s[1] * Math.max(1e-3, v);
      d.position.set(o.p[0], o.p[1] - o.s[1] / 2 + h / 2 + (o.dy || 0), o.p[2]); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0);
      d.scale.set(v > 0 ? o.s[0] : 1e-4, v > 0 ? h : 1e-4, v > 0 ? o.s[2] : 1e-4); d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.computeBoundingSphere();
  }
  setColor(i, hex) { this.mesh.setColorAt(i, new THREE.Color(hex)); this.mesh.instanceColor.needsUpdate = true; }
}

// lathe segment of a closed (r,y) profile
export function lathe(profile, phi0, phiLen, seg) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, Math.max(2, seg), phi0, phiLen);
}
// angular segments [a,b] of the ring with the given gaps removed (gaps as [a,b] in 0..2pi)
export function arcs(gaps) {
  const g = gaps.slice().sort((a, b) => a[0] - b[0]), out = [];
  let cur = 0; for (const [a, b] of g) { if (a > cur) out.push([cur, a]); cur = Math.max(cur, b); }
  if (cur < Math.PI * 2) out.push([cur, Math.PI * 2]);
  return out;
}

// simple square tulou: 4 rammed-earth walls + hipped ring roof + courtyard + gate
export function squareTulou(parent, [cx, cz], S, H, rotY = 0, colors = {}) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; parent.add(g);
  const wall = stdMat(colors.wall ?? 0xc99d6c, { flat: true }), roof = stdMat(0x5a4a42, { flat: true }), wood = stdMat(0x8a5a3a);
  const T = 1.6, D = 6;
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(S, H, T), wall, 0, H / 2, s * (S / 2 - T / 2));
    add(new THREE.BoxGeometry(T, H, S - 2 * T), wall, s * (S / 2 - T / 2), H / 2, 0);
    add(new THREE.BoxGeometry(S - 2 * T, H - 0.5, 0.3), wood, 0, (H - 0.5) / 2, s * (S / 2 - D));
    add(new THREE.BoxGeometry(0.3, H - 0.5, S - 2 * D), wood, s * (S / 2 - D), (H - 0.5) / 2, 0);
  }
  // hipped ring roof: four sloped slabs outward + inward
  const rp = (len, w, x, z, ry, tilt, y) => { const o = add(new THREE.BoxGeometry(len, 0.35, w), roof, x, y, z); o.rotation.set(0, ry, 0); o.rotateX(tilt); return o; };
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, sx = Math.sin(a), sz = Math.cos(a);
    rp(S + 2.6, 4.6, sx * (S / 2 - 0.9), sz * (S / 2 - 0.9), a, 0.42, H + 1.25);
    rp(S - 2 * D + 1.5, 4.2, sx * (S / 2 - D + 1.4), sz * (S / 2 - D + 1.4), a, -0.42, H + 1.25);
  }
  add(new THREE.BoxGeometry(3, 3.4, 0.4), stdMat(0x3b3836), 0, 1.7, S / 2 + 0.05);
  const windows = [];
  for (let k = 0; k < 4; k++) for (let a = -S / 2 + 4; a <= S / 2 - 4; a += 3.6) for (const y of [H - 2.4, H - 5.4]) windows.push({ k, a, y });
  const wm = new THREE.InstancedMesh(_box, stdMat(0x2b2420), windows.length), d = new THREE.Object3D();
  windows.forEach((w, i) => { const ang = w.k * Math.PI / 2; d.position.set(Math.sin(ang) * (S / 2 + 0.03) + Math.cos(ang) * w.a, w.y, Math.cos(ang) * (S / 2 + 0.03) - Math.sin(ang) * w.a); d.rotation.set(0, ang, 0); d.scale.set(0.7, 1.0, 0.1); d.updateMatrix(); wm.setMatrixAt(i, d.matrix); });
  g.add(wm);
  return g;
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

// Director with path shots: shot.path(u, t) -> {pos:[..], look:[..]} (punch zooms still apply)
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
  return new Dir2(camera, { push: 0.1, drift: 0.12 });
}

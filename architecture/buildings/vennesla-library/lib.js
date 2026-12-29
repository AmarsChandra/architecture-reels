// Vennesla Library helpers. instBoxes / withFollow / liveLabel / placeHud / headPivot copied from
// ulugh-beg-observatory/lib.js (copied, not imported). Rib geometry, houses and pines are new.
import * as THREE from 'three';

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?: rotY, q?: Quaternion} ----------
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); if (o.q) d.quaternion.copy(o.q); else d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced arbitrary geometry
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- follow shots + post-camera hooks ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// ---------- text sprite whose text can change (counters); text must fit maxChars ----------
export function liveLabel(parent, worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    if (text.length > maxChars) console.error(`liveLabel overflow: "${text}" > ${maxChars}`);
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy in logical
// units where +-1.78 is the top/bottom edge of the 9:16 frame. frac = height as a fraction of frame width ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- people with coloured clothes ----------
export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  p.children[0].material = kit.mat(color);
  return p;
}
// skull cap / hat
export function hat(kit, p, color) {
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 8), kit.mat(color)); h.position.y = 1.66; p.add(h); return h;
}

// ---------- the Gus head pivot (head, beak, eyes swing together) ----------
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}

// ---------- Samarkand props ----------

// ---------- hall geometry (metres). Hall runs along x; ribs are arches in yz planes ----------
export const NR = 27, SP = 1.8;                 // ribs and spacing
export const HL = (NR - 1) * SP / 2 + 1.2;      // half length of the hall (to the glass ends)
export const HW = 10, HH = 6.6;                 // half width, inner height under the roof
export const ribX = i => (i - (NR - 1) / 2) * SP;
// per-rib inner curve params: a = inner half-span at floor, b = inner apex height, sk = skew, p = squareness
export function ribParams(i, wonky = 1) {
  const s = Math.sin(i * 1.7 + 0.4), c = Math.cos(i * 0.9 + 1.1);
  return { a: HW - 1.6 - wonky * (0.5 + 0.45 * s), b: HH - 1.0 - wonky * (0.55 + 0.4 * c), sk: wonky * 0.9 * Math.sin(i * 0.55), p: 0.62 + wonky * 0.12 * c };
}
// rib geometry: region between the outer rectangle (walls + flat roof) and an inner curve. Shape in (z, y), extruded along x.
export function ribGeo({ a, b, sk, p }, thick = 0.42) {
  const sh = new THREE.Shape();
  sh.moveTo(-HW, 0); sh.lineTo(-HW, HH); sh.lineTo(HW, HH); sh.lineTo(HW, 0);
  const n = 28;
  for (let k = 0; k <= n; k++) {
    const th = (k / n) * Math.PI;                         // 0 at +z foot, PI at -z foot
    const cx = Math.cos(th), sy = Math.sin(th);
    const z = a * Math.sign(cx) * Math.pow(Math.abs(cx), p) + sk * sy;
    const y = b * Math.pow(sy, p);
    sh.lineTo(z, y);
  }
  sh.lineTo(-HW, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -thick / 2);
  g.rotateY(Math.PI / 2);                                 // shape x -> world -z ... extrude -> world x
  return g;
}
// point on the inner curve of a rib (world z, y) at angle th (0 = +z foot)
export function ribInner({ a, b, sk, p }, th) {
  const cx = Math.cos(th), sy = Math.sin(th);
  return [-(a * Math.sign(cx) * Math.pow(Math.abs(cx), p) + sk * sy), b * Math.pow(sy, p)];
}

// ---------- Norwegian wooden houses ----------
export const HOUSE = [0xb8402f, 0xf3efe6, 0xe9c46a, 0xd7d2c4, 0x9c3b2c, 0xf6f1e3, 0x5f7f96];
export function house(kit, parent, x, z, rotY, color, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
  kit.box(g, [8, 5, 6], color, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.6, 3, 4, 1), kit.mat(0x3b3f45));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.95); roof.position.y = 6.5; roof.castShadow = true; g.add(roof);
  for (const sx of [-2.4, 0, 2.4]) kit.box(g, [1.1, 1.3, 0.1], 0x2e3e4e, [sx, 2.6, 3.02]);
  kit.box(g, [1.1, 2.1, 0.1], 0xf3efe6, [3.2, 0, 3.02]);
  return g;
}
export function pine(kit, parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [0.5, 1.6, 0.5], 0x6b4f36, [0, 0, 0]);
  for (let k = 0; k < 3; k++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - k * 0.55, 2.6, 7), kit.mat(0x3f6f4a)); c.position.y = 2.6 + k * 1.5; c.castShadow = true; g.add(c);
  }
  return g;
}

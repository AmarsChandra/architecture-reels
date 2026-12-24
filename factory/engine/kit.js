// Parametric low-poly kit. Every builder returns a THREE.Object3D added to `parent`.
import * as THREE from 'three';
import { PALETTE } from './style.js';
import { rng } from './anim.js';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.88, metalness: opts.metalness ?? 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 1 });
  if (!opts.unique) matCache.set(key, m);
  return m;
}
const shadow = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };

export function box(parent, [w, h, d], color, [x, y, z] = [0, 0, 0], opts = {}) {
  const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), opts.material || mat(color, opts)));
  m.position.set(x, y + (opts.center ? 0 : h / 2), z);
  parent.add(m); return m;
}

export function plane(parent, [w, d], color, [x, y, z] = [0, 0, 0]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
}

export function water(parent, [w, d], [x, y, z] = [0, -0.6, 0]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(PALETTE.water, { roughness: 0.35, metalness: 0.1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
}

// Faceless mannequin person (~1.75 m)
const personGeo = { body: new THREE.CylinderGeometry(0.22, 0.3, 1.25, 8), head: new THREE.SphereGeometry(0.2, 12, 8) };
export function person(parent, [x, y, z] = [0, 0, 0], scale = 1) {
  const g = new THREE.Group();
  const b = shadow(new THREE.Mesh(personGeo.body, mat(PALETTE.person)), true, false); b.position.y = 0.63;
  const h = shadow(new THREE.Mesh(personGeo.head, mat(PALETTE.person)), true, false); h.position.y = 1.5;
  g.add(b, h); g.position.set(x, y, z); g.scale.setScalar(scale); parent.add(g); return g;
}
export function crowd(parent, n, [x0, z0, x1, z1], y = 0, seed = 7) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) out.push(person(parent, [x0 + r() * (x1 - x0), y, z0 + r() * (z1 - z0)]));
  return out;
}

export function car(parent, [x, y, z] = [0, 0, 0], color = PALETTE.cars[0], rotY = 0) {
  const g = new THREE.Group();
  box(g, [4.2, 0.9, 1.8], color, [0, 0.35, 0]);
  box(g, [2.3, 0.75, 1.6], color, [-0.2, 1.25, 0]);
  box(g, [2.35, 0.5, 1.62], 0x2d3a46, [-0.2, 1.35, 0]);
  for (const [dx, dz] of [[1.3, 0.85], [-1.3, 0.85], [1.3, -0.85], [-1.3, -0.85]]) {
    const w = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10), mat(0x222222)));
    w.rotation.x = Math.PI / 2; w.position.set(dx, 0.38, dz); g.add(w);
  }
  g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g); return g;
}

export function tree(parent, [x, y, z] = [0, 0, 0], s = 1) {
  const g = new THREE.Group();
  const tr = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6), mat(PALETTE.trunk))); tr.position.y = 0.8;
  const cr = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), mat(PALETTE.tree))); cr.position.y = 2.4;
  g.add(tr, cr); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g;
}

// Filler city of plain blocks inside a rectangle
export function city(parent, [x0, z0, x1, z1], { seed = 3, minH = 8, maxH = 60, cell = 18, fill = 0.8 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    if (r() > fill) continue;
    const w = cell * (0.5 + r() * 0.35), d = cell * (0.5 + r() * 0.35), h = minH + Math.pow(r(), 2.2) * (maxH - minH);
    box(g, [w, h, d], r() > 0.5 ? PALETTE.building : PALETTE.buildingAlt, [x + cell / 2, 0, z + cell / 2]);
  }
  parent.add(g); return g;
}

// Thin cylinder between two points (cables, struts, dimension lines)
export function rod(parent, a, b, radius, color, opts = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const geo = new THREE.CylinderGeometry(radius, radius, 1, 8); geo.translate(0, 0.5, 0);
  const m = shadow(new THREE.Mesh(geo, opts.material || mat(color, opts)), !!opts.shadow, false);
  m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.userData.len = len; m.scale.set(1, len, 1); parent.add(m); return m;
}
export const growRod = (m, k) => { m.scale.y = Math.max(1e-3, m.userData.len * k); m.visible = k > 0.001; };

// Tower crane. Returns {group, hook(worldPos) -> set hook & cable to a point}
export function crane(parent, [x, z], height = 60, jib = 50) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const c = PALETTE.crane;
  box(g, [2.2, height, 2.2], c, [0, 0, 0]);
  const top = new THREE.Group(); top.position.y = height; g.add(top);
  box(top, [jib + 14, 1.6, 1.6], c, [jib / 2 - 7, 0, 0]);
  box(top, [5, 3, 3], 0x555b61, [-9, 0, 0]);
  box(top, [3, 3, 3], 0xf6f2e8, [1.5, 0.2, 0]);
  const cable = rod(g, [0, 0, 0], [0, -1, 0], 0.08, 0x333333);
  const hookM = box(g, [0.8, 0.8, 0.8], 0x333333, [0, 0, 0], { center: true });
  return {
    group: g, top,
    // point the jib at a world XZ and drop hook to world Y
    aim(wx, wy, wz) {
      const lx = wx - x, lz = wz - z; const ang = Math.atan2(-lz, lx); top.rotation.y = ang;
      const r = Math.hypot(lx, lz); const tip = new THREE.Vector3(Math.cos(ang) * r, height - 0.8, -Math.sin(ang) * r);
      cable.position.copy(tip); cable.scale.y = Math.max(0.01, height - 0.8 - wy); cable.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
      hookM.position.set(tip.x, wy, tip.z);
    },
  };
}

// The mascot: Gus the pigeon. Returns group with .flap(t) and .wings
export function pigeon(parent, scale = 1) {
  const g = new THREE.Group();
  const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), mat(0x8d95a3))); body.scale.set(1.35, 0.9, 0.9); body.position.y = 0.6;
  const neck = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), mat(0x5f8f88))); neck.position.set(0.5, 0.95, 0);
  const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), mat(0x7b8392))); head.position.set(0.68, 1.2, 0);
  const beak = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 8), mat(0xf2b632))); beak.rotation.z = -Math.PI / 2; beak.position.set(0.98, 1.17, 0);
  const eyeM = mat(0xff8a2b);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeM); e.position.set(0.82, 1.27, 0.2 * s); g.add(e); }
  const tail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.45), mat(0x5d6470))); tail.position.set(-0.75, 0.62, 0); tail.rotation.z = 0.25;
  const legM = mat(0xe0705a);
  for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), legM); l.position.set(0.05, 0.15, 0.15 * s); g.add(l); }
  const wings = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0.05, 0.85, 0.32 * s);
    const w = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.9), mat(0x6f7785))); w.position.z = 0.42 * s; piv.add(w);
    piv.userData.side = s; wings.push(piv); g.add(piv);
  }
  g.add(body, neck, head, beak, tail);
  g.scale.setScalar(scale); parent.add(g);
  g.userData.flap = (t, on = true) => { for (const w of wings) w.rotation.x = on ? Math.sin(t * 22) * 0.9 * w.userData.side : 0.15 * w.userData.side; };
  return g;
}

// ---------- 2D overlays drawn as camera-facing sprites in 3D ----------
const FONT = '"Poppins"';
function spriteFromCanvas(c, worldH) {
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  return s;
}
// Floating label, e.g. "≈ 90 t" or "354"
export function label(parent, text, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', weight = 800, depthTest = true } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 160;
  g.font = `${weight} ${px}px ${FONT}`; const w = Math.ceil(g.measureText(text).width) + 80;
  c.width = w; c.height = px * 1.5; g.font = `${weight} ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, w / 2, c.height / 2);
  g.fillStyle = color; g.fillText(text, w / 2, c.height / 2);
  const s = spriteFromCanvas(c, worldH); s.material.depthTest = depthTest; s.position.set(x, y, z); parent.add(s); return s;
}
// Comic speech bubble
export function bubble(parent, text, [x, y, z], worldH = 3) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 120;
  g.font = `800 ${px}px ${FONT}`; const tw = g.measureText(text).width;
  const W = Math.ceil(tw + 140), H = 300; c.width = W; c.height = H;
  g.font = `800 ${px}px ${FONT}`;
  const r = 70, bh = 210;
  g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 12;
  g.beginPath(); g.roundRect(8, 8, W - 16, bh - 16, r); g.moveTo(W * 0.3, bh - 10); g.lineTo(W * 0.22, H - 10); g.lineTo(W * 0.45, bh - 10);
  g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(W * 0.3 + 6, bh - 22, W * 0.15 - 12, 16);
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, bh / 2 + 4);
  const s = spriteFromCanvas(c, worldH); s.center.set(0.25, 0); s.position.set(x, y, z); parent.add(s); return s;
}
// pop-in scale for sprites/meshes: k in 0..1
export function popScale(o, k) {
  const b = o.userData.baseScale || (o.userData.baseScale = o.scale.clone());
  o.visible = k > 0.001; o.scale.copy(b).multiplyScalar(Math.max(0.001, k));
}

export async function loadFonts(base) {
  for (const [w, f] of [[700, 'Poppins-Bold.ttf'], [800, 'Poppins-ExtraBold.ttf']]) {
    const ff = new FontFace('Poppins', `url(${base}/assets/fonts/${f})`, { weight: String(w) });
    document.fonts.add(await ff.load());
  }
}

// True if nothing in `meshes` blocks the line from camera position `from` to `to` (both [x,y,z]).
const _ray = new THREE.Raycaster();
export function isClear(meshes, from, to, margin = 1.5) {
  const A = new THREE.Vector3(...from), B = new THREE.Vector3(...to), d = B.clone().sub(A), len = d.length();
  _ray.set(A, d.normalize()); _ray.far = len - margin;
  return _ray.intersectObjects(meshes, false).length === 0;
}

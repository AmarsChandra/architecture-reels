// Helix Bridge helpers: helix geometry, bendable meshes, people with arms, follow shots, otter, text cards.
// 1 unit = 1 m. The bridge runs along x from X0 to X1 at z = 0; water at y = 0; deck top at DECK_Y.
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export { mergeGeometries };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const DECK_Y = 10, X0 = -140, X1 = 140, HW = 3;            // deck top, ends, deck half width
export const SPANS = [44, 64, 64, 64, 44];                        // five spans, 280 m in all
export const PIER_X = []; { let x = X0; for (let i = 0; i < 4; i++) { x += SPANS[i]; PIER_X.push(x); } }
export const AX_Y = DECK_Y + 2.2;                                 // helix axis height
export const RA = 5.4, RB = 4.7, PITCH = 12;                      // major / minor helix radius, pitch (visual)

// point on a helix at x: dir = +1 major, -1 minor (opposite hand)
export function helixPt(x, r, dir, phase = 0) {
  const a = dir * 2 * Math.PI * x / PITCH + phase;
  return new THREE.Vector3(x, AX_Y + r * Math.sin(a), r * Math.cos(a));
}
class HelixCurve extends THREE.Curve {
  constructor(r, dir, phase, xa = X0, xb = X1) { super(); Object.assign(this, { r, dir, phase, xa, xb }); }
  getPoint(u, out = new THREE.Vector3()) { return out.copy(helixPt(this.xa + (this.xb - this.xa) * u, this.r, this.dir, this.phase)); }
}
// one tube along a helix (TubeGeometry index runs along the path, so drawRange can "grow" it)
export function helixTube(r, dir, phase, radius, xa = X0, xb = X1, segPerM = 4.5, radial = 6) {
  const len = Math.abs(xb - xa);
  return new THREE.TubeGeometry(new HelixCurve(r, dir, phase, xa, xb), Math.round(len * segPerM), radius, radial, false);
}

// geometry whose vertices can be displaced every frame from a stored base: apply(fn(x,y,z,out))
export function bendable(geo) {
  const pos = geo.attributes.position, base = pos.array.slice();
  const out = new THREE.Vector3();
  let dirty = false;
  return {
    geo,
    apply(fn) {
      const a = pos.array;
      for (let i = 0; i < a.length; i += 3) { fn(base[i], base[i + 1], base[i + 2], out); a[i] = out.x; a[i + 1] = out.y; a[i + 2] = out.z; }
      pos.needsUpdate = true; dirty = true;
    },
    reset() { if (!dirty) return; pos.array.set(base); pos.needsUpdate = true; dirty = false; },
  };
}

// sag profile across the five spans (0 at piers/abutments, 1 mid-span)
export function spanSag(x) {
  let s = X0;
  for (const L of SPANS) { if (x <= s + L) return Math.sin(Math.PI * clamp((x - s) / L)); s += L; }
  return 0;
}

// Person with arms (faces +x). userData.pose(up 0..1, sit 0..1, shade 0..1 = one hand at brow)
const SHIRTS = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xf08a4b, 0x3a3f47];
export function personArms(kit, parent, seed = 0) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const shirt = SHIRTS[seed % SHIRTS.length];
  kit.box(inner, [0.32, 0.8, 0.26], 0x2d3a46, [0, 0, 0]);
  kit.box(inner, [0.42, 0.62, 0.3], shirt, [0, 0.8, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat([0xc99a72, 0x8d5f3f, 0xe8c09a][seed % 3])); head.position.y = 1.6; head.castShadow = true; inner.add(head);
  const arms = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 1.36, 0.27 * s); inner.add(piv);
    kit.box(piv, [0.12, 0.6, 0.12], shirt, [0, -0.6, 0]); arms.push({ piv, s });
  }
  g.userData.pose = (up = 0, sit = 0, shade = 0) => {
    inner.position.y = -0.42 * sit; inner.children[0].scale.y = 1 - 0.45 * sit;
    for (const a of arms) { a.piv.rotation.x = -a.s * up * 2.7; a.piv.rotation.z = 0; }
    if (shade > 0) { const a = arms[0]; a.piv.rotation.x = 0; a.piv.rotation.z = shade * 2.5; a.piv.rotation.y = 0; }
  };
  g.userData.pose(0, 0);
  parent.add(g); return g;
}

// Follow shots: fn(t, u) -> {pos, look}; plus post-camera hooks
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp((t - s.t0) / (t1 - s.t0));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    dir.cam.updateMatrixWorld(); dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

export function merged(kit, parent, geos, color, opts = {}) {
  const m = new THREE.Mesh(mergeGeometries(geos), opts.material || kit.mat(color, opts)); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}
export const boxGeo = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

// skyline filler with its own material (so windows can glow at night)
export function skyline(parent, rects, material, seed = 3) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const geos = [];
  for (const [x0, z0, x1, z1, cell, minH, maxH, fill] of rects) {
    for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
      if (r() > fill) continue;
      const w = cell * (0.5 + r() * 0.35), d = cell * (0.5 + r() * 0.35), h = minH + Math.pow(r(), 2) * (maxH - minH);
      geos.push(boxGeo(w, h, d, x + cell / 2, 0, z + cell / 2));
      if (h > 70 && r() > 0.5) geos.push(boxGeo(w * 0.6, h * 0.12, d * 0.6, x + cell / 2, h, z + cell / 2));
    }
  }
  const m = new THREE.Mesh(mergeGeometries(geos), material); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// low-poly otter, sitting upright, facing +x. userData.arm = pivot that holds things
export function otter(kit, parent) {
  const g = new THREE.Group();
  const brown = kit.mat(0x5e3d24), belly = kit.mat(0xcdb08a), dark = kit.mat(0x1a120c);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 4, 10), brown); body.position.set(-0.05, 0.55, 0); body.rotation.z = 0.12; body.castShadow = true;
  const bel = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), belly); bel.scale.set(0.55, 2.0, 0.9); bel.position.set(0.09, 0.72, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), brown); head.scale.set(1.35, 0.85, 1.0); head.position.set(0.04, 1.2, 0); head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), belly); snout.scale.set(1.2, 0.75, 1.1); snout.position.set(0.22, 1.16, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), dark); nose.position.set(0.33, 1.19, 0);
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), dark); e.position.set(0.16, 1.26, 0.085 * s); g.add(e);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), brown); ear.scale.set(0.6, 1, 1); ear.position.set(-0.04, 1.29, 0.13 * s); g.add(ear);
    for (const k of [-1, 1]) kit.rod(g, [0.27, 1.14, 0.06 * s], [0.34, 1.13 + 0.03 * k, 0.24 * s], 0.006, 0xeeeeee);
  }
  const tailGeo = new THREE.ConeGeometry(0.13, 1.0, 8); tailGeo.rotateZ(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, brown); tail.position.set(-0.62, 0.12, 0); tail.castShadow = true;
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), brown); f.scale.set(1.6, 0.5, 1); f.position.set(0.12, 0.05, 0.12 * s); g.add(f); }
  const arm = new THREE.Group(); arm.position.set(0.12, 0.88, 0.1); g.add(arm);
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 3, 6), brown); fore.position.set(0, 0.17, 0); arm.add(fore);
  const tip = new THREE.Object3D(); tip.position.set(0, 0.42, 0); arm.add(tip);
  g.add(body, bel, head, snout, nose, tail);
  g.userData.arm = arm; g.userData.tip = tip; parent.add(g); return g;
}

// flat card with text drawn on it (a mesh, not an overlay sprite)
export function textCard(parent, text, w, h, { bg = '#ffffff', fg = '#111111' } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w);
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#222'; g.lineWidth = 10; g.strokeRect(5, 5, c.width - 10, c.height - 10);
  g.fillStyle = fg; g.font = `800 ${Math.round(c.height * 0.62)}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 6);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  parent.add(m); return m;
}

// Shukhov Tower helpers: follow-camera shots (copied from copenhill/lib.js), instanced hyperboloid
// sections built from straight bars, segment placement, a heavy "Eiffel-style" tower, trams and winches.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Tower layout (metres): six 25 m sections, ring radii from the base up, mast to 160 m at the tip.
export const SEC_H = 25;
export const RADII = [20, 15.5, 12, 9.4, 7.4, 5.8, 4.6, 3.7, 3.0, 2.4];
export const TWIST = 0.8;
export const N_BARS = 28;

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Object3D(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
// unit bar spanning y 0..1
export const barGeo = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();

// set instance i of an instanced bar mesh to span A -> B (k = grown fraction), w = thickness
export function setBar(mesh, i, A, B, w, k = 1, off = null) {
  _a.copy(A); _b.copy(B); if (off) { _a.add(off); _b.add(off); }
  const len = _a.distanceTo(_b);
  _d.position.copy(_a);
  _d.quaternion.setFromUnitVectors(_up, _b.clone().sub(_a).normalize());
  _d.scale.set(w, Math.max(1e-3, len * k), w);
  _d.updateMatrix(); mesh.setMatrixAt(i, _d.matrix);
}
// simple mesh (unit bar) spanning A -> B
export function setSeg(m, A, B, w) {
  const len = A.distanceTo(B);
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, B.clone().sub(A).normalize()); m.scale.set(w, Math.max(1e-3, len), w);
}

// radius of a twisted section at fraction s of its height
export function radiusAt(rb, rt, phi, s) {
  const x = rb * (1 - s) + rt * Math.cos(phi) * s, z = rt * Math.sin(phi) * s;
  return Math.hypot(x, z);
}

// One hyperboloid section: two families of straight bars + horizontal rings.
// update(phi, kA, kB) re-poses the bars (phi = twist of the top ring, kA/kB = grown fraction per family).
export function makeSection(parent, { rb, rt, h = SEC_H, n = N_BARS, phi = TWIST, w = 0.42, mat, ringMat, rings = [0, 0.25, 0.5, 0.75, 1] }) {
  const g = new THREE.Group(); parent.add(g);
  const A = new THREE.InstancedMesh(barGeo, mat, n), B = new THREE.InstancedMesh(barGeo, mat, n);
  for (const m of [A, B]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  const steel = new THREE.Color(0x7d858d);
  for (let i = 0; i < n; i++) { A.setColorAt(i, steel); B.setColorAt(i, steel); }
  const ringObjs = rings.map(s => {
    const r = radiusAt(rb, rt, phi, s);
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, s === 0 || s === 1 ? 0.55 : 0.32, 5, 48), ringMat);
    m.rotation.x = Math.PI / 2; m.position.y = s * h; m.castShadow = true; g.add(m); m.userData.s = s; return m;
  });
  const S = { group: g, A, B, rings: ringObjs, n, rb, rt, h, w, offA: [], offB: [] };
  S.update = (ph = phi, kA = 1, kB = 1) => {
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const p0 = new THREE.Vector3(rb * Math.cos(th), 0, rb * Math.sin(th));
      const pa = new THREE.Vector3(rt * Math.cos(th + ph), h, rt * Math.sin(th + ph));
      const pb = new THREE.Vector3(rt * Math.cos(th - ph), h, rt * Math.sin(th - ph));
      setBar(A, i, p0, pa, w, kA, S.offA[i]); setBar(B, i, p0, pb, w, kB, S.offB[i]);
    }
    A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true;
    A.visible = kA > 0.002; B.visible = kB > 0.002;
  };
  S.update();
  return S;
}

// Heavy four-legged "copy the Eiffel Tower" iron tower. Returns group.
export function heavyTower(parent, kit, color = 0x6e4d3c) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { unique: true });
  const leg = (a, b, w) => { const x = new THREE.Mesh(barGeo, m); x.castShadow = true; setSeg(x, a, b, w); g.add(x); return x; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const prof = [[0, 34], [30, 22], [62, 12], [96, 6], [118, 3.2]];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    for (let k = 0; k < prof.length - 1; k++) {
      const [y0, r0] = prof[k], [y1, r1] = prof[k + 1];
      leg(V(sx * r0, y0, sz * r0), V(sx * r1, y1, sz * r1), 3.4 - k * 0.6);
    }
  }
  // X bracing on each face between profile levels
  for (let k = 0; k < prof.length - 1; k++) {
    const [y0, r0] = prof[k], [y1, r1] = prof[k + 1];
    for (const f of [0, 1, 2, 3]) {
      const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], [ax, az] = c[f], [bx, bz] = c[(f + 1) % 4];
      leg(V(ax * r0, y0, az * r0), V(bx * r1, y1, bz * r1), 1.2);
      leg(V(bx * r0, y0, bz * r0), V(ax * r1, y1, az * r1), 1.2);
    }
  }
  for (const [y, r] of [[30, 24], [62, 14], [96, 8]]) kit.box(g, [r * 2, 2.2, r * 2], color, [0, y - 1.1, 0]);
  const sp = new THREE.Mesh(barGeo, m); setSeg(sp, V(0, 118, 0), V(0, 138, 0), 1.2); g.add(sp);
  return g;
}

// Moscow tram (~15 m), faces +x
export function tram(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [15, 2.6, 2.6], 0xd8473c, [0, 0.5, 0]);
  kit.box(g, [15.1, 1.0, 2.65], 0xf4efe4, [0, 2.0, 0]);
  kit.box(g, [14.4, 0.9, 2.7], 0x30414f, [0, 2.1, 0]);
  kit.box(g, [14, 0.4, 2.2], 0x9a9ea3, [0, 3.1, 0]);
  kit.box(g, [0.15, 1.4, 0.15], 0x333333, [0, 3.5, 0]);
  parent.add(g); return g;
}

// Wooden winch: base frame + drum (drum.rotation.z spins). Returns group with .drum
export function winch(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [2.6, 0.4, 1.8], 0x8a5a34, [0, 0, 0]);
  for (const z of [-0.8, 0.8]) kit.box(g, [0.35, 1.6, 0.3], 0x7a4c2a, [0, 0.4, z]);
  const drum = new THREE.Group(); drum.position.y = 1.6; g.add(drum);
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 10), kit.mat(0xa8743f)); d.rotation.x = Math.PI / 2; d.castShadow = true; drum.add(d);
  for (const a of [0, Math.PI / 2]) { const sp = kit.box(drum, [1.9, 0.18, 0.18], 0x5c3a1e, [0, 0, 0.85], { center: true }); sp.rotation.z = a; }
  for (const s of [1, -1]) { const h = kit.box(drum, [0.15, 1.3, 0.15], 0x5c3a1e, [0, 0, s * 1.05], { center: true }); h.position.y = 0.5; }
  g.userData.drum = drum; parent.add(g); return g;
}

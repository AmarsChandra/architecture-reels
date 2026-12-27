// Rundetaarn helpers: follow-camera shots, screen-space overlays, rods (follow/screen helpers adapted from
// tower-of-the-winds/lib.js), plus a helical ramp builder, brick textures, gabled houses, a horse and a cart.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y, v.z]; }

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, a, b) {
  _d.copy(b).sub(a); const len = Math.max(1e-3, _d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}
export function unitRod(parent, r, material, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = true; parent.add(m); return m;
}

// Brick canvas texture. mode 'edge' = long thin bricks (bricks set on edge, staggered), 'wall' = courses.
export function brickTexture(mode, colors, mortar = '#d9cbb4', seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const bw = mode === 'edge' ? 64 : 42, bh = mode === 'edge' ? 16 : 16, gap = 3;
  for (let row = 0; row < 256 / bh; row++) {
    const off = (row % 2) * bw / 2;
    for (let x = -bw; x < 256 + bw; x += bw) {
      g.fillStyle = colors[Math.floor(r() * colors.length)];
      g.fillRect(x + off + gap / 2, row * bh + gap / 2, bw - gap, bh - gap);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// Helical ramp slab between radii r0..r1, from angle 0 to turns*2pi, rising `pitch` per turn from y0.
// Built segment by segment (24 indices each) so setDrawRange can grow it from the bottom.
export function helixRamp(r0, r1, y0, pitch, turns, thick, segPerTurn = 96) {
  const n = Math.round(turns * segPerTurn), pos = [], uv = [], idx = [];
  const P = (r, a, y) => [Math.cos(a) * r, y, -Math.sin(a) * r];
  let v = 0;
  for (let i = 0; i < n; i++) {
    const a0 = (i / segPerTurn) * Math.PI * 2, a1 = ((i + 1) / segPerTurn) * Math.PI * 2;
    const y0a = y0 + pitch * i / segPerTurn, y1a = y0 + pitch * (i + 1) / segPerTurn;
    const L0 = a0 * (r0 + r1) / 2 / 1.6, L1 = a1 * (r0 + r1) / 2 / 1.6;   // texture repeats every 1.6 m
    const w = (r1 - r0) / 1.6;
    // 8 vertices: top inner/outer at a0,a1 ; bottom inner/outer at a0,a1
    const q = [P(r0, a0, y0a), P(r1, a0, y0a), P(r0, a1, y1a), P(r1, a1, y1a),
      P(r0, a0, y0a - thick), P(r1, a0, y0a - thick), P(r0, a1, y1a - thick), P(r1, a1, y1a - thick)];
    q.forEach(p => pos.push(...p));
    uv.push(L0, 0, L0, w, L1, 0, L1, w, L0, 0, L0, w, L1, 0, L1, w);
    const b = v; v += 8;
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2,          // top
      b + 4, b + 6, b + 5, b + 5, b + 6, b + 7,              // bottom
      b, b + 2, b + 4, b + 2, b + 6, b + 4,                  // inner edge
      b + 1, b + 5, b + 3, b + 3, b + 5, b + 7);             // outer edge
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  geo.userData.segs = n;
  return geo;
}

// Gabled town house facing local +z (street side). Windows are collected into `win` for one InstancedMesh.
export function house(kit, parent, [x, z], rotY, w, d, h, color, roofColor, win) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], color, [0, 0, 0]);
  const roofH = Math.min(w, d) * 0.55;
  const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.2, 0); sh.lineTo(d / 2 + 0.2, 0); sh.lineTo(0, roofH); sh.closePath();
  const pg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.2, bevelEnabled: false }); pg.translate(0, 0, -(w + 0.2) / 2);
  const pr = new THREE.Mesh(pg, kit.mat(roofColor)); pr.rotation.y = Math.PI / 2; pr.position.y = h; pr.castShadow = true; g.add(pr);
  const floors = Math.max(1, Math.floor((h - 1) / 2.8)), cols = Math.max(1, Math.floor(w / 1.9));
  g.updateMatrixWorld(true);
  const m = new THREE.Matrix4(), mm = new THREE.Matrix4();
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const lx = -w / 2 + (c + 0.5) * w / cols, ly = 1.9 + f * 2.8;
    if (f === 0 && c === Math.floor(cols / 2)) { kit.box(g, [1.0, 2.1, 0.12], 0x5a3a2a, [lx, 0, d / 2]); continue; }
    m.compose(new THREE.Vector3(lx, ly, d / 2 + 0.04), new THREE.Quaternion(), new THREE.Vector3(0.8, 1.3, 0.1));
    mm.multiplyMatrices(g.matrixWorld, m); win.push(mm.clone());
  }
  return g;
}

// Horse facing local +x. Returns {g, legs, head, tail, body}.
export function horse(kit, parent, color = 0x7a4e2d, scale = 1) {
  const g = new THREE.Group(); parent.add(g);
  const mt = kit.mat(color), dark = kit.mat(0x2b1d14);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 0.6), mt); body.position.y = 1.35; body.castShadow = true; g.add(body);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, 0.36), mt); neck.position.set(0.85, 1.85, 0); neck.rotation.z = -0.55; neck.castShadow = true; g.add(neck);
  const head = new THREE.Group(); head.position.set(1.15, 2.25, 0); g.add(head);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.3, 0.32), mt); hm.position.set(0.25, -0.05, 0); hm.rotation.z = -0.5; hm.castShadow = true; head.add(hm);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), mt); e.position.set(-0.02, 0.18, 0.1 * s); head.add(e); }
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), dark); mane.position.set(0.72, 1.98, 0); mane.rotation.z = -0.55; g.add(mane);
  const tail = new THREE.Group(); tail.position.set(-0.85, 1.55, 0); g.add(tail);
  const tm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.14), dark); tm.position.y = -0.35; tail.add(tm); tail.rotation.z = -0.4;
  const legs = [];
  for (const [lx, lz] of [[0.65, 0.2], [0.65, -0.2], [-0.65, 0.2], [-0.65, -0.2]]) {
    const l = new THREE.Group(); l.position.set(lx, 1.1, lz); g.add(l);
    const lm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), mt); lm.position.y = -0.5; lm.castShadow = true; l.add(lm);
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.2), dark); hoof.position.y = -1.04; l.add(hoof);
    legs.push(l);
  }
  g.scale.setScalar(scale);
  return { g, legs, head, tail, body };
}
export function gallop(h, t, speed = 9, amp = 0.55) {
  h.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * speed + [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][k]) * amp));
  h.head.rotation.z = Math.sin(t * speed * 0.5) * 0.1; h.tail.rotation.x = Math.sin(t * speed * 0.7) * 0.3;
  h.body.position.y = 1.35 + Math.abs(Math.sin(t * speed)) * 0.05;
}

// Two-wheel cart facing local +x (shafts toward +x) with crates; returns {g, wheels, load}.
export function cart(kit, parent, color = 0x9a6a3e) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.2, 0.15, 1.4], color, [0, 0.75, 0]);
  kit.box(g, [2.2, 0.45, 0.08], 0x6d5236, [0, 0.9, 0.68]); kit.box(g, [2.2, 0.45, 0.08], 0x6d5236, [0, 0.9, -0.68]);
  const load = new THREE.Group(); load.position.y = 0.9; g.add(load);
  const wheels = [];
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 12), kit.mat(0x5a4330)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.6, 0.8 * s); w.castShadow = true; g.add(w); wheels.push(w);
    kit.box(g, [1.1, 0.06, 0.13], 0x3a2a1c, [0, 0.6, 0.81 * s], { center: true });
  }
  for (const s of [1, -1]) kit.box(g, [1.9, 0.08, 0.08], 0x6d5236, [1.95, 0.95, 0.42 * s], { center: true });
  return { g, wheels, load };
}

// Brass astronomical quadrant (a big quarter-circle frame) in local XY.
export function quadrant(kit, parent, R = 1.6, material) {
  const g = new THREE.Group(); parent.add(g);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 6, 20, Math.PI / 2), material); arc.castShadow = true; g.add(arc);
  const a = unitRod(g, 0.06, material); setRod(a, new THREE.Vector3(0, 0, 0), new THREE.Vector3(R, 0, 0));
  const b = unitRod(g, 0.06, material); setRod(b, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, R, 0));
  const c = unitRod(g, 0.05, material); setRod(c, new THREE.Vector3(0, 0, 0), new THREE.Vector3(R * 0.72, R * 0.72, 0));
  const tube = unitRod(g, 0.07, material); setRod(tube, new THREE.Vector3(0, 0, 0), new THREE.Vector3(R * 0.5, R * 0.87, 0));
  return g;
}

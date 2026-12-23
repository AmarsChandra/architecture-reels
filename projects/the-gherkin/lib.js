// The Gherkin helpers: follow shots, the morphing faceted skin (box -> cylinder -> bulging cigar),
// diagrid ribbons, notched floor plates, wind streak paths, London bus.
import * as THREE from 'three';

export const HT = 180;          // tower height (m)
export const FH = 4.15;         // floor-to-floor (m)
export const NF = 40;           // floor plates drawn
export const DEG = Math.PI / 180;
export const rotAt = y => (y / FH) * 5 * DEG;     // each floor turns 5 degrees

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).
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
// piecewise path through keyframes [[pos, look], ...] at u in 0..1 (smooth between keys, never stops)
export function path(keys, u) {
  const n = keys.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), k0 = x - i;
  const k = 0.3 * k0 + 0.7 * (k0 * k0 * (3 - 2 * k0));
  const L = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return { pos: L(keys[i][0], keys[i + 1][0]), look: L(keys[i][1], keys[i + 1][1]) };
}

// Gherkin profile radius at height fraction f (0..1): 24.5 m base, bulges to ~28 m, closes at the top
export function prof(f) {
  if (f < 0.3) return 24.5 + 3.8 * Math.sin(f / 0.3 * Math.PI / 2);
  return Math.max(0.01, 28.3 * Math.pow(Math.max(0, Math.cos((f - 0.3) / 0.7 * Math.PI / 2)), 0.6));
}
// radius of the skin at plan angle a, height fraction f for form {round, bulge}
export function radiusAt(a, f, form) {
  const rBox = 22 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
  const base = rBox + (24 - rBox) * form.round;
  return base * (1 + (prof(f) / 24 - 1) * form.bulge);
}
export const ptAt = (a, f, form, out = 0) => { const r = radiusAt(a, f, form) + out; return [Math.cos(a) * r, f * HT, -Math.sin(a) * r]; };

// is a skin facet at (a, y) on one of the six spiralling light-well bands?
export function stripeK(a, y) {
  const s = Math.PI / 3; let ph = ((a - rotAt(y)) % s + s) % s / s;
  return ph < 0.17 || ph > 0.83 ? 1 : 0;
}

// Faceted skin with fixed topology (alternating rings -> triangle/diamond facets). Two material groups:
// 0 = body, 1 = crown (top part, can be made see-through for the bar).
export function gherkinSkin(materials, L = 44, M = 48, crownF = 0.84) {
  const ring = (i, j) => ({ i, j: ((j % M) + M) % M });
  const tris = [];
  for (let i = 0; i < L; i++) for (let j = 0; j < M; j++) {
    if (i % 2 === 0) { tris.push([ring(i, j), ring(i, j + 1), ring(i + 1, j)], [ring(i, j + 1), ring(i + 1, j + 1), ring(i + 1, j)]); }
    else { tris.push([ring(i, j), ring(i, j + 1), ring(i + 1, j + 1)], [ring(i, j), ring(i + 1, j + 1), ring(i + 1, j)]); }
  }
  const nBody = tris.findIndex(tr => tr[0].i >= Math.ceil(crownF * L));
  for (let j = 0; j < M; j++) tris.push([ring(L, j), ring(L, j + 1), { cap: true }]);
  const N = tris.length * 3, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.addGroup(0, nBody * 3, 0); g.addGroup(nBody * 3, N - nBody * 3, 1);
  const mesh = new THREE.Mesh(g, materials); mesh.castShadow = mesh.receiveShadow = true;
  const angle = v => (v.j + 0.5 * (v.i % 2)) * 2 * Math.PI / M;
  // per-triangle centre (angle, y) for colouring
  const centres = tris.map(tr => {
    const vs = tr.filter(v => !v.cap); let sx = 0, sz = 0, sy = 0;
    vs.forEach(v => { sx += Math.cos(angle(v)); sz += Math.sin(angle(v)); sy += v.i / L; });
    return { a: Math.atan2(sz, sx), y: sy / vs.length * HT };
  });
  let lastForm = '', lastStripe = -1;
  const base = new THREE.Color(0x7fa6c4), dark = new THREE.Color(0x24394a), alt = new THREE.Color(0x92b6d0), tmp = new THREE.Color();
  mesh.userData.set = (form, stripe) => {
    const key = form.round.toFixed(3) + ',' + form.bulge.toFixed(3);
    if (key !== lastForm) {
      lastForm = key;
      tris.forEach((tr, n) => tr.forEach((v, q) => {
        const o = (n * 3 + q) * 3;
        if (v.cap) { pos[o] = 0; pos[o + 1] = HT; pos[o + 2] = 0; return; }
        const p = ptAt(angle(v), v.i / L, form); pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = p[2];
      }));
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    }
    if (Math.abs(stripe - lastStripe) > 1e-3) {
      lastStripe = stripe;
      centres.forEach((c, n) => {
        tmp.copy((n % 2) ? base : alt).lerp(dark, stripeK(c.a, c.y) * stripe);
        for (let q = 0; q < 3; q++) { const o = (n * 3 + q) * 3; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; }
      });
      g.attributes.color.needsUpdate = true;
    }
  };
  return mesh;
}

// Diagrid: flat ribbons hugging the final form, sorted bottom-up so drawRange can "grow" it.
export function diagrid(material, { rows = 22, cols = 18, width = 1.0, out = 0.55 } = {}) {
  const form = { round: 1, bulge: 1 }, segs = [];
  const node = (r, c) => { const f = Math.min(0.955, r / rows * 0.955); return [(c + 0.5 * (r % 2)) * 2 * Math.PI / cols, f]; };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [a0, f0] = node(r, c);
    for (const dc of [0, 1]) {
      const [a1, f1] = node(r + 1, c + dc - (r % 2 === 0 ? 1 : 0) + (r % 2 === 0 ? 0 : 0));
      segs.push([a0, f0, a1, f1]);
    }
  }
  // horizontal hoops every other row
  for (let r = 0; r <= rows; r += 2) for (let c = 0; c < cols * 2; c++) {
    const f = Math.min(0.955, r / rows * 0.955); if (f > 0.9) continue;
    segs.push([c * Math.PI / cols, f, (c + 1) * Math.PI / cols, f, true]);
  }
  segs.sort((A, B) => Math.min(A[1], A[3]) - Math.min(B[1], B[3]));
  const pos = new Float32Array(segs.length * 18);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3();
  segs.forEach(([a0, f0, a1, f1, hoop], k) => {
    A.set(...ptAt(a0, f0, form, out)); B.set(...ptAt(a1, f1, form, out));
    d.subVectors(B, A); n.set(A.x + B.x, 0, A.z + B.z).normalize();
    s.crossVectors(d, n).normalize().multiplyScalar((hoop ? 0.6 : width) / 2);
    const q = [A.clone().sub(s), A.clone().add(s), B.clone().add(s), B.clone().sub(s)];
    [0, 1, 2, 0, 2, 3].forEach((qi, m) => { pos[k * 18 + m * 3] = q[qi].x; pos[k * 18 + m * 3 + 1] = q[qi].y; pos[k * 18 + m * 3 + 2] = q[qi].z; });
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.castShadow = true;
  mesh.userData.grow = k => g.setDrawRange(0, Math.floor(segs.length * Math.max(0, Math.min(1, k))) * 6);
  return mesh;
}

// floor plate with six triangular notches (the light wells), XZ plane, thickness th
export function notchedFloor(r, th, w = 13 * DEG, depth = 0.5) {
  const sh = new THREE.Shape(), s = Math.PI / 3;
  for (let k = 0; k < 6; k++) {
    const c = k * s;
    for (let q = 0; q <= 6; q++) {
      const a = c + w + (s - 2 * w) * q / 6, x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (k === 0 && q === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    }
    const an = c + s; sh.lineTo(Math.cos(an) * r * depth, Math.sin(an) * r * depth);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); return g;
}

// streamline around a cylinder of radius R (potential flow): find z at x for the streamline starting at z0
export function streamZ(x, z0, R) {
  let y = z0 + Math.sign(z0) * R * 0.5;
  for (let it = 0; it < 12; it++) {
    const r2 = x * x + y * y, f = y - R * R * y / r2 - z0;
    const df = 1 - R * R * (r2 - 2 * y * y) / (r2 * r2);
    y -= f / (Math.abs(df) < 0.05 ? 0.05 * Math.sign(df || 1) : df);
  }
  if (Math.abs(y) < R) y = Math.sign(z0) * (R + 0.5);
  return y;
}

// London double-decker bus, facing +x
export function bus(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [11, 2.0, 2.55], 0xd2322b, [0, 0.35, 0]);
  kit.box(g, [11, 1.9, 2.55], 0xd2322b, [0, 2.35, 0]);
  kit.box(g, [11.05, 0.75, 2.6], 0x26313b, [0, 1.25, 0]);
  kit.box(g, [11.05, 0.75, 2.6], 0x26313b, [0, 3.2, 0]);
  kit.box(g, [11, 0.15, 2.55], 0xf4f1ea, [0, 4.25, 0]);
  for (const x of [-3.8, 3.5]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, s * 1.2); g.add(w); }
  return g;
}

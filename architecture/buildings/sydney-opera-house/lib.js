// Sydney Opera House helpers: spherical shells, ribs, tiles texture, boats, bridge, live labels.
import * as THREE from 'three';

export const R_SPHERE = 75;            // every shell is cut from a sphere of this radius (m)
export const PT = 12;                  // podium top height
const V = (...a) => new THREE.Vector3(...a);

// Centre of the sphere of radius R through A, B, C; `pick(c1, c2)` chooses one of the two solutions.
export function fitSphere(A, B, C, R, pick) {
  const a = A.clone().sub(C), b = B.clone().sub(C), axb = a.clone().cross(b);
  const num = b.clone().multiplyScalar(a.lengthSq()).sub(a.clone().multiplyScalar(b.lengthSq())).cross(axb);
  const cc = C.clone().add(num.multiplyScalar(1 / (2 * axb.lengthSq())));
  const r = A.distanceTo(cc), d = Math.sqrt(Math.max(0, R * R - r * r)), n = axb.normalize();
  return pick(cc.clone().addScaledVector(n, d), cc.clone().addScaledVector(n, -d));
}

// One shell: spherical triangle BL, BR, T on a sphere of radius R. dir = -1 faces north (-z), +1 faces south.
export function makeShell({ x, zb, w, h, dir, lean = 0.42 }) {
  const BL = V(x - w / 2, PT, zb), BR = V(x + w / 2, PT, zb), T = V(x, PT + h, zb + dir * lean * h);
  const mid = V(x, PT + h * 0.4, zb);
  // the convex side faces backwards (away from the open mouth): centre sits on the mouth side
  const c = fitSphere(BL, BR, T, R_SPHERE, (c1, c2) => ((c1.z - mid.z) * dir > (c2.z - mid.z) * dir ? c1 : c2));
  return { x, zb, w, h, dir, BL, BR, T, c, a: BL.clone().sub(c).normalize(), b: BR.clone().sub(c).normalize(), t: T.clone().sub(c).normalize() };
}
export const shellPoint = (s, wl, wr, wt, off = 0) =>
  s.a.clone().multiplyScalar(wl).addScaledVector(s.b, wr).addScaledVector(s.t, wt).normalize().multiplyScalar(R_SPHERE + off).add(s.c);
export const shellNormal = (s, p) => p.clone().sub(s.c).normalize();

// Non-indexed patch geometry, triangles sorted bottom-up so setDrawRange reveals from the base.
export function shellGeometry(s, N = 18, off = 0) {
  const P = (i, j) => shellPoint(s, (N - i - j) / N, j / N, i / N, off);
  const e1 = s.BR.clone().sub(s.BL).normalize(), base = s.BL.clone().lerp(s.BR, 0.5);
  const e2 = s.T.clone().sub(base); e2.addScaledVector(e1, -e2.dot(e1)).normalize();
  const tris = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
    tris.push([P(i, j), P(i, j + 1), P(i + 1, j)]);
    if (j < N - i - 1) tris.push([P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)]);
  }
  tris.forEach(t => (t.y = (t[0].y + t[1].y + t[2].y) / 3));
  tris.sort((p, q) => p.y - q.y);
  const pos = [], nor = [], uv = [], ys = [];
  for (const t of tris) {
    ys.push(t.y);
    for (const p of t) {
      pos.push(p.x, p.y, p.z); const n = p.clone().sub(s.c).normalize(); nor.push(n.x, n.y, n.z);
      const d = p.clone().sub(base); uv.push(d.dot(e1) / 9, d.dot(e2) / 9);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.userData.ys = ys;
  return g;
}
// reveal triangles below height y
export function revealBelow(geo, y) {
  const ys = geo.userData.ys; let lo = 0, hi = ys.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] < y) lo = m + 1; else hi = m; }
  geo.setDrawRange(0, lo * 3);
}
// outline of the spherical triangle (sketch look)
export function shellOutline(s, off = 0.3, n = 24) {
  const pts = [];
  const edge = (w0, w1) => { for (let k = 0; k <= n; k++) { const u = k / n; pts.push(shellPoint(s, w0[0] * (1 - u) + w1[0] * u, w0[1] * (1 - u) + w1[1] * u, w0[2] * (1 - u) + w1[2] * u, off)); } };
  edge([1, 0, 0], [0, 1, 0]); edge([0, 1, 0], [0, 0, 1]); edge([0, 0, 1], [1, 0, 0]);
  return new THREE.BufferGeometry().setFromPoints(pts);
}

// Rib segments: ribs from points along the base arc up to the tip. Returns [{m: Matrix4, y}]
export function ribSegments(s, K = 9, M = 9, off = 0.45) {
  const out = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), S = new THREE.Vector3();
  for (let k = 0; k <= K; k++) {
    const f = k / K;
    for (let m = 0; m < M; m++) {
      const u0 = m / M, u1 = (m + 1) / M;
      const p0 = shellPoint(s, (1 - f) * (1 - u0), f * (1 - u0), u0, off), p1 = shellPoint(s, (1 - f) * (1 - u1), f * (1 - u1), u1, off);
      const c = p0.clone().lerp(p1, 0.5), len = p0.distanceTo(p1) * 0.93;
      Y.copy(p1).sub(p0).normalize(); Z.copy(c).sub(s.c).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
      const width = 1.7 * (1 - u0 * 0.75);
      const mtx = new THREE.Matrix4().makeBasis(X, Y, Z).scale(S.set(width, len, 1.1)); mtx.setPosition(c);
      out.push({ m: mtx, y: c.y, p: c });
    }
  }
  return out;
}

// Chevron tile texture: glossy white + matte cream stripes in a V pattern, with grout lines.
export function tileTextures() {
  const W = 512, c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d'), img = g.createImageData(W, W);
  const r = document.createElement('canvas'); r.width = r.height = W;
  const gr = r.getContext('2d'), rimg = gr.createImageData(W, W);
  const s = 32;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const ax = Math.abs(x - W / 2), q = y + ax, band = Math.floor(q / s) % 2;
    const grout = (q % s) < 2 || (x % s) < 2;
    const col = grout ? [196, 190, 176] : band ? [246, 244, 238] : [226, 214, 188];
    const i = (y * W + x) * 4;
    img.data.set([...col, 255], i);
    const rough = grout ? 230 : band ? 40 : 190;
    rimg.data.set([rough, rough, rough, 255], i);
  }
  g.putImageData(img, 0, 0); gr.putImageData(rimg, 0, 0);
  const map = new THREE.CanvasTexture(c), rmap = new THREE.CanvasTexture(r);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, rmap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { map, rmap };
}

// Live-updating label (copied pattern from other projects, local to this one)
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(worldH * c.width / c.height, worldH, 1); sp.renderOrder = 10; sp.userData.baseScale = sp.scale.clone();
  sp.position.set(x, y, z); parent.add(sp);
  let last = null;
  sp.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return sp;
}

// Sydney ferry (green hull, cream cabin, yellow trim)
export function ferry(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [22, 2.2, 7], 0x2f6b3c, [0, -1.2, 0]);
  kit.box(g, [16, 2.4, 6.2], 0xf1e6c8, [0, 1.0, 0]);
  kit.box(g, [16.2, 0.6, 6.4], 0xf2c14e, [0, 3.4, 0]);
  kit.box(g, [6, 1.8, 4.5], 0xf1e6c8, [1, 4.0, 0]);
  kit.box(g, [16.4, 0.8, 6.5], 0x355f7a, [0, 1.9, 0]);
  const wake = kit.box(g, [26, 0.05, 5], 0xe8f4fa, [-22, -0.72, 0]); wake.castShadow = false;
  return g;
}
const sailGeo = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 11, 0, -5.5, 0, 0], 3)); g.computeVertexNormals(); return g; })();
export function sailboat(kit, parent, hull = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 1.4, 2.6], hull, [0, -0.9, 0]);
  kit.rod(g, [0.8, 0.5, 0], [0.8, 12.5, 0], 0.12, 0x6b6b6b);
  const sm = kit.mat(0xfbfaf5, { unique: true }); sm.side = THREE.DoubleSide;
  const sail = new THREE.Mesh(sailGeo, sm); sail.position.set(0.6, 1.2, 0); sail.castShadow = true; g.add(sail);
  const jib = new THREE.Mesh(sailGeo, sm); jib.scale.set(-0.55, 0.85, 1); jib.position.set(1.1, 1.2, 0); g.add(jib);
  return g;
}

// Sydney Harbour Bridge along z at x = bx. Returns { deckY, group }
export function harbourBridge(kit, scene, bx, zS, zN) {
  const g = new THREE.Group(); scene.add(g);
  const deckY = 50, span = zS - zN, zc = (zS + zN) / 2, steel = 0x7d8790;
  kit.box(g, [32, 3, span + 260], 0x6f7780, [bx, deckY - 3, zc]);
  for (const z of [zS, zN]) for (const s of [-1, 1]) kit.box(g, [14, 92, 22], 0xd8ccb0, [bx + s * 16, -1, z + (z === zS ? 12 : -12)]);
  for (let z = zN - 120; z <= zS + 120; z += 30) if (z < zN - 20 || z > zS + 20) kit.box(g, [24, deckY - 3, 5], 0xbfb39a, [bx, -1, z]);
  const top = 134, bot = 120;
  const archY = (z, peak, end) => end + (peak - end) * (1 - Math.pow((z - zc) / (span / 2), 2));
  for (const s of [-1, 1]) {
    const x = bx + s * 12; let prevT = null, prevB = null;
    for (let k = 0; k <= 20; k++) {
      const z = zN + (span * k) / 20, pt = [x, archY(z, top, 58), z], pb = [x, archY(z, bot, 8), z];
      if (prevT) { kit.rod(g, prevT, pt, 1.3, steel, { shadow: true }); kit.rod(g, prevB, pb, 1.3, steel, { shadow: true }); }
      kit.rod(g, pb, pt, 0.5, steel); if (prevT && k % 2) kit.rod(g, prevB, pt, 0.4, steel);
      if (pb[1] > deckY + 1) kit.rod(g, [x, deckY, z], pb, 0.35, steel); else if (k > 0 && k < 20) kit.rod(g, pb, [x, deckY - 3, z], 0.5, steel);
      if (k % 2 === 0) kit.rod(g, [bx - 12, pt[1], z], [bx + 12, pt[1], z], 0.4, steel);
      prevT = pt; prevB = pb;
    }
  }
  return { group: g, deckY };
}

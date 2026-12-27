// Teshima Art Museum helpers: terraced hillside, droplet shell geometry, site machines.
// World: 1 unit = 1 m. Museum centred at the origin on a flat terrace (y = 0).
// The hill falls toward +z (the sea) and rises toward -z (forest). Contours bow toward the sea: z = Z - C*x^2.
import * as THREE from 'three';

// ---------- follow-camera shots (copied from copenhill/lib.js) ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// Keep overlay sprites (labels, bubbles) out of the caption band (42-58 % of the frame height).
// Moves are undone by restoreBand() at the start of the next update.
const _moved = [];
export function restoreBand() { for (const [o, p] of _moved) o.position.copy(p); _moved.length = 0; }
export function avoidBand(dir, scene, lo = 0.19) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), cam = dir.cam;
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), f = new THREE.Vector3(); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10 || o.userData.noBand) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), d = wp.clone().sub(cam.position).dot(f);
      if (d <= 0.5) return;
      const h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y, cy = o.center.y;
      const yc = wp.clone().sub(cam.position).dot(u) / (d * tanH);            // NDC of the anchor
      const top = yc + (1 - cy) * h / (d * tanH), bot = yc - cy * h / (d * tanH);
      if (bot >= lo || top <= -lo) return;
      const dy = (top + bot) / 2 >= 0 ? lo + 0.01 - bot : -lo - 0.01 - top;
      _moved.push([o, o.position.clone()]);
      const off = u.clone().multiplyScalar(dy * d * tanH);
      if (o.parent) { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); o.position.copy(wp.add(off).applyMatrix4(pinv)); }
      else o.position.add(off);
    });
    return i;
  };
  return dir;
}

// ---------- text sprite whose text can change (copied from louvre-pyramid/lib.js) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- terrain ----------
export const CURV = 0.0006;
export const SEA_Y = -23.5;
// bands in zz = z + CURV*x^2 space: [zA, zB, y, kind]
export const BANDS = (() => {
  const b = [];
  b.push([-900, -45 - 11 * 13, 1.8 * 14, 'forest']);
  for (let k = 12; k >= 0; k--) b.push([-45 - 11 * (k + 1), -45 - 11 * k, 1.8 * (k + 1), 'terrace']);
  b.push([-45, 45, 0, 'plateau']);
  for (let k = 0; k < 12; k++) b.push([45 + 11 * k, 45 + 11 * (k + 1), -1.6 * (k + 1), 'terrace']);
  b.push([177, 200, -21.6, 'shore']);
  return b;
})();
export function groundY(x, z) {
  const zz = z + CURV * x * x;
  for (const [a, b, y] of BANDS) if (zz >= a && zz < b) return y;
  return SEA_Y;
}
const hash = (a, b) => { const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return h - Math.floor(h); };
export const isFlooded = (bandIdx, cell) => hash(bandIdx * 3.1, cell * 1.7) < 0.32;
export const cellOf = x => Math.floor((x + 1000) / 14);
const COL = {
  rice: [0x93c45e, 0x7fb24f, 0xa6cc6a, 0x86ba55].map(c => new THREE.Color(c)), flood: new THREE.Color(0x86bfc6),
  plateau: new THREE.Color(0x9fca72), forest: new THREE.Color(0x4f8540), forest2: new THREE.Color(0x5d9147),
  shore: new THREE.Color(0xe2d3a8), wall: new THREE.Color(0x8c8577), wall2: new THREE.Color(0x77705f), grassWall: new THREE.Color(0x6f9b4c),
};
export function buildTerrain(parent) {
  const pos = [], col = [];
  const quad = (a, b, c, d, color) => { for (const p of [a, b, c, a, c, d]) { pos.push(...p); col.push(color.r, color.g, color.b); } };
  const XW = 460, c = new THREE.Color();
  const xsFor = (kind) => { const a = []; for (let x = -XW; x < XW; x += (Math.abs(x) < 200 ? 7 : 20)) a.push(x); a.push(XW); return a; };
  BANDS.forEach(([zA, zB, y, kind], bi) => {
    const xs = xsFor(kind);
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1], xm = (x0 + x1) / 2, ax = Math.abs(xm);
      const za0 = zA - CURV * x0 * x0, za1 = zA - CURV * x1 * x1, zb0 = zB - CURV * x0 * x0, zb1 = zB - CURV * x1 * x1;
      const edgeFor = ax > 170 + 40 * hash(bi, 1);
      if (kind === 'forest' || (kind === 'terrace' && edgeFor)) c.copy(hash(bi, i) > 0.5 ? COL.forest : COL.forest2);
      else if (kind === 'plateau') c.copy(COL.plateau).multiplyScalar(0.96 + 0.06 * hash(i, 3));
      else if (kind === 'shore') c.copy(COL.shore);
      else { const cell = cellOf(xm); c.copy(isFlooded(bi, cell) ? COL.flood : COL.rice[Math.floor(hash(bi, cell) * 4)]); c.multiplyScalar(0.95 + 0.08 * hash(bi * 7, i)); }
      // split long bands into two rows (front/back) for paddy texture
      if (kind === 'terrace' && !edgeFor && (zB - zA) > 8) {
        const zm = (zA + zB) / 2, zm0 = zm - CURV * x0 * x0, zm1 = zm - CURV * x1 * x1;
        const c2 = c.clone().multiplyScalar(hash(bi + 9, cellOf(xm + 7)) > 0.5 ? 1.06 : 0.93);
        quad([x0, y, zm0], [x1, y, zm1], [x1, y, za1], [x0, y, za0], c);
        quad([x0, y, zb0], [x1, y, zb1], [x1, y, zm1], [x0, y, zm0], c2);
      } else if (kind === 'forest') {
        // the forest band rises into a hill
        const n = 6; for (let s = 0; s < n; s++) {
          const zz0 = zB - (s / n) * 260, zz1 = zB - ((s + 1) / n) * 260;
          const y0 = y + Math.pow(s / n, 1.3) * 70, y1 = y + Math.pow((s + 1) / n, 1.3) * 70;
          const cc = c.clone().multiplyScalar(0.92 + 0.1 * hash(i, s));
          quad([x0, y1, zz1 - CURV * x0 * x0], [x1, y1, zz1 - CURV * x1 * x1], [x1, y0, zz0 - CURV * x1 * x1], [x0, y0, zz0 - CURV * x0 * x0], cc);
        }
      } else quad([x0, y, zb0], [x1, y, zb1], [x1, y, za1], [x0, y, za0], c);
    }
    // riser on the downhill (zB) edge, down to the next band
    const next = BANDS[bi + 1]; const yLow = next ? next[2] : SEA_Y - 2;
    if (yLow < y) for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1], z0 = zB - CURV * x0 * x0, z1 = zB - CURV * x1 * x1;
      const ax = Math.abs((x0 + x1) / 2);
      c.copy(ax > 190 ? COL.grassWall : hash(bi, i * 3) > 0.5 ? COL.wall : COL.wall2);
      quad([x0, y, z0], [x1, y, z1], [x1, yLow, z1], [x0, yLow, z0], c);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m);
  return m;
}

// instanced helper: list of {p:[x,y,z], s:[sx,sy,sz], r?:ry}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const o = new THREE.Object3D();
  list.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(0, it.r || 0, 0); o.scale.set(...(it.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- the droplet shell ----------
export const H = 4.5, T = 0.25;
export const RA = 30, RB = 20;
export const Rth = th => (1 / Math.sqrt(Math.pow(Math.cos(th) / RA, 2) + Math.pow(Math.sin(th) / RB, 2))) * (1 + 0.05 * Math.cos(th));
export const hRho = rho => (rho >= 1 ? 0 : H * Math.pow(1 - rho * rho, 0.8));
export function rhoAt(x, z) { const th = Math.atan2(z, x); return Math.hypot(x, z) / Rth(th); }
export const shellY = (x, z) => hRho(rhoAt(x, z));
export const HOLES = [[-9, -6, 7.5, 4.2], [13, 6.5, 4.5, 2.6], [31.5, 0, 4.2, 1.8]];   // [cx, cz, rx, rz]; the last one is the entrance notch
export const inHole = (x, z, k) => { const [cx, cz, rx, rz] = HOLES[k]; return Math.pow((x - cx) / rx, 2) + Math.pow((z - cz) / rz, 2) < 1; };

// polar-grid surface at height h(rho) + off; jitter for soil
export function domeGeo(off = 0, { NR = 34, NS = 128, jitter = 0 } = {}) {
  const pos = [], idx = [];
  for (let i = 0; i <= NR; i++) {
    const rho = Math.pow(i / NR, 0.8);
    for (let j = 0; j < NS; j++) {
      const th = (j / NS) * Math.PI * 2, r = rho * Rth(th);
      const x = r * Math.cos(th), z = r * Math.sin(th);
      let y = Math.max(0, hRho(rho) + off);
      if (jitter && i < NR) y -= jitter * hash(i * 1.3, j * 0.7) * Math.min(1, (1 - rho) * 6);
      pos.push(x, Math.max(0, y), z);
    }
  }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) {
    const a = i * NS + j, b = i * NS + (j + 1) % NS, c = (i + 1) * NS + j, d = (i + 1) * NS + (j + 1) % NS;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function footprintShape(scale = 1) {
  const s = new THREE.Shape();
  for (let j = 0; j <= 160; j++) { const th = (j / 160) * Math.PI * 2, r = Rth(th) * scale; const x = r * Math.cos(th), y = -r * Math.sin(th); j ? s.lineTo(x, y) : s.moveTo(x, y); }
  return s;   // in XY; rotate -PI/2 about x to lie on the ground (y -> -z)
}
// profile at plane z = zc: list of [x, h]
export function profileAt(zc, step = 0.3) {
  const pts = [];
  for (let x = -34; x <= 34; x += step) { const r = rhoAt(x, zc); if (r < 1) pts.push([x, hRho(r)]); }
  return pts;
}
// thin ribbon (section cap) between y = h and y = h - t, at z = zc, facing +z
export function ribbonGeo(pts, zc, t, skip = () => false) {
  const pos = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, h0] = pts[i], [x1, h1] = pts[i + 1];
    if (skip(x0) || skip(x1)) continue;
    const a = [x0, h0, zc], b = [x1, h1, zc], c = [x1, Math.max(0, h1 - t), zc], d = [x0, Math.max(0, h0 - t), zc];
    pos.push(...a, ...d, ...c, ...a, ...c, ...b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// filled section of the soil mound under the shell at z = zc
export function moundCapGeo(pts, zc, t) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], 0);
  for (const [x, h] of pts) s.lineTo(x, Math.max(0, h - t));
  s.lineTo(pts[pts.length - 1][0], 0); s.lineTo(pts[0][0], 0);
  const g = new THREE.ShapeGeometry(s); g.translate(0, 0, zc); return g;
}
// vertical band around a hole edge (shows the shell thickness at the openings)
export function holeRimGeo(k, t = T) {
  const [cx, cz, rx, rz] = HOLES[k], pos = [], N = 72;
  for (let i = 0; i < N; i++) {
    const p = a => { const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz; return [x, shellY(x, z), z]; };
    const A = p((i / N) * Math.PI * 2), B = p(((i + 1) / N) * Math.PI * 2);
    pos.push(A[0], A[1] + 0.01, A[2], A[0], A[1] - t, A[2], B[0], B[1] - t, B[2], A[0], A[1] + 0.01, A[2], B[0], B[1] - t, B[2], B[0], B[1] + 0.01, B[2]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// patch a material so fragments inside the roof openings are discarded (uHoles: vec4 cx, cz, rx, rz)
export function holeify(material, uni) {
  material.onBeforeCompile = sh => {
    sh.uniforms.uHoles = uni;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nuniform vec4 uHoles[3];')
      .replace('void main() {', 'void main() {\nfor (int i = 0; i < 3; i++) { vec2 d = (vWP.xz - uHoles[i].xy) / max(uHoles[i].zw, vec2(1e-3)); if (dot(d, d) < 1.0) discard; }');
  };
  material.customProgramCacheKey = () => 'teshima-holes';
  return material;
}

// set an existing kit.rod mesh between two points
export function setRod(m, A, B) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), len = Math.max(1e-3, d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, len, 1); m.userData.len = len;
}

// ---------- machines ----------
const wheel = (kit, g, x, z, r = 0.5) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 10), kit.mat(0x1d1d1d)); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); w.castShadow = true; g.add(w); return w; };
// Excavator (~7 m reach), faces +x. set(swing, boom, arm, bucket) angles in radians
export function excavator(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.4, 0.9, 0.8], 0x2b2b2b, [0, 0, 1.1]); kit.box(g, [4.4, 0.9, 0.8], 0x2b2b2b, [0, 0, -1.1]);
  kit.box(g, [2.2, 0.4, 2.0], 0x3a3a3a, [0, 0.9, 0]);
  const cab = new THREE.Group(); cab.position.y = 1.3; g.add(cab);
  kit.box(cab, [3.2, 1.2, 2.4], color, [-0.4, 0, 0]);
  kit.box(cab, [1.3, 1.4, 1.1], color, [0.6, 1.2, 0.6]);
  kit.box(cab, [1.32, 0.8, 1.12], 0x2d3a46, [0.6, 1.6, 0.6]);
  kit.box(cab, [1.0, 0.9, 2.3], 0x555555, [-1.9, 0.2, 0]);
  const boom = new THREE.Group(); boom.position.set(0.8, 1.0, -0.4); cab.add(boom);
  kit.box(boom, [4.4, 0.55, 0.5], color, [2.2, 0, 0], { center: true });
  const arm = new THREE.Group(); arm.position.set(4.3, 0, 0); boom.add(arm);
  kit.box(arm, [3.2, 0.4, 0.4], color, [1.6, 0, 0], { center: true });
  const bucket = new THREE.Group(); bucket.position.set(3.2, 0, 0); arm.add(bucket);
  kit.box(bucket, [0.9, 0.9, 1.1], 0x3b3b3b, [0.3, -0.3, 0], { center: true });
  const load = kit.box(bucket, [0.7, 0.5, 0.9], 0x8a6a48, [0.35, 0.1, 0], { center: true });
  g.userData.set = (sw, b, a, bk, full = false) => { cab.rotation.y = sw; boom.rotation.z = b; arm.rotation.z = a; bucket.rotation.z = bk; load.visible = full; };
  g.userData.set(0, 0.5, -1.2, -0.6);
  return g;
}
// Dump truck (~8 m), faces +x; .userData.tip(k) raises the bed
export function dumpTruck(kit, parent, color = 0xe8743b) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 0.5, 2.4], 0x2b2f33, [0, 0.7, 0]);
  kit.box(g, [2.0, 2.3, 2.4], color, [3.0, 1.0, 0]);
  kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [4.02, 2.2, 0]);
  const piv = new THREE.Group(); piv.position.set(-3.6, 1.3, 0); g.add(piv);
  kit.box(piv, [5.6, 1.6, 2.5], 0x9aa0a6, [2.8, 0, 0]);
  const soil = kit.box(piv, [5.2, 0.7, 2.2], 0x8a6a48, [2.8, 1.4, 0]);
  for (const x of [2.9, -1.5, -2.9]) for (const z of [1.15, -1.15]) wheel(kit, g, x, z, 0.55);
  g.userData.tip = (k, full = true) => { piv.rotation.z = -k * 0.9; soil.visible = full && k < 0.6; };
  return g;
}
// Concrete mixer truck, faces +x; .userData.spin(t)
export function mixerTruck(kit, parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8.4, 0.5, 2.4], 0x2b2f33, [0, 0.7, 0]);
  kit.box(g, [2.0, 2.3, 2.4], 0x4f8fd6, [3.2, 1.0, 0]);
  kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [4.22, 2.2, 0]);
  const drum = new THREE.Group(); drum.position.set(-1.0, 2.6, 0); drum.rotation.z = 0.18; g.add(drum);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 5.2, 12), kit.mat(color)); body.rotation.z = Math.PI / 2; body.castShadow = true; drum.add(body);
  for (let k = 0; k < 3; k++) { const s = kit.box(drum, [0.5, 0.3, 2.9], 0xe8402f, [-1.6 + k * 1.6, 1.15, 0], { center: true }); s.userData.k = k; }
  for (const x of [3.1, -1.6, -3.0]) for (const z of [1.15, -1.15]) wheel(kit, g, x, z, 0.55);
  g.userData.spin = t => { drum.rotation.x = t * 3; };
  return g;
}
// worker in a hard hat
export function worker(kit, parent, [x, y, z] = [0, 0, 0], vest = 0xff8a2b) {
  const p = kit.person(parent, [x, y, z]);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 0.55, 8), kit.mat(vest)); v.position.y = 0.85; p.add(v);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xffd23f)); hat.position.y = 1.6; p.add(hat);
  return p;
}
// simple island house with a dark gable roof, faces +z
export function house(kit, parent, [x, y, z], rotY = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
  kit.box(g, [8, 3.2, 6], [0xf1ece1, 0xd9c7a8, 0xe8e2d6][Math.floor(Math.abs(x * 7 + z) % 3)], [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.6, 2.4, 4, 1), kit.mat(0x4a4f57));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.95); roof.position.y = 4.4; roof.castShadow = true; g.add(roof);
  return g;
}

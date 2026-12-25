// Casa da Música helpers: follow shots, the morphing faceted "rock" (lofted rings), corrugated glass,
// gold wood-grain texture, buses, simple instanced audience.
import * as THREE from 'three';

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

// ---------- the rock: 4 rings of 10 points, lofted. Segments listed in `skip` ({ring, seg}) are left open.
// Returns a flat Float32Array of triangle positions; winding is fixed so normals point away from `centre`.
export function loftPositions(rings, skip, centre, flips) {
  const out = [], n = rings[0].length;
  const tri = (a, b, c, idx) => {
    if (flips[idx]) out.push(...a, ...c, ...b); else out.push(...a, ...b, ...c);
  };
  let k = 0;
  const cen = r => { const s = [0, 0, 0]; r.forEach(p => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return s.map(v => v / r.length); };
  const b0 = cen(rings[0]), tN = cen(rings[rings.length - 1]);
  for (let i = 0; i < n; i++) tri(b0, rings[0][(i + 1) % n], rings[0][i], k++);
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = rings[r][i], B = rings[r][j], C = rings[r + 1][j], D = rings[r + 1][i];
    if (skip.some(s => s.ring === r && s.seg === i)) { k += 2; continue; }
    tri(A, B, C, k++); tri(A, C, D, k++);
  }
  for (let i = 0; i < n; i++) tri(tN, rings[rings.length - 1][i], rings[rings.length - 1][(i + 1) % n], k++);
  return new Float32Array(out);
}
// work out which triangles need flipping so normals face outward (from the reference state)
export function loftFlips(rings, skip, centre) {
  const flips = [], n = rings[0].length, C = new THREE.Vector3(...centre);
  const chk = (a, b, c) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), Cc = new THREE.Vector3(...c);
    const nrm = B.clone().sub(A).cross(Cc.clone().sub(A)); const mid = A.clone().add(B).add(Cc).multiplyScalar(1 / 3);
    flips.push(nrm.dot(mid.sub(C)) < 0);
  };
  const cen = r => { const s = [0, 0, 0]; r.forEach(p => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return s.map(v => v / r.length); };
  const b0 = cen(rings[0]), tN = cen(rings[rings.length - 1]);
  for (let i = 0; i < n; i++) chk(b0, rings[0][(i + 1) % n], rings[0][i]);
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = rings[r][i], B = rings[r][j], Cc = rings[r + 1][j], D = rings[r + 1][i];
    if (skip.some(s => s.ring === r && s.seg === i)) { flips.push(false, false); continue; }
    chk(A, B, Cc); chk(A, Cc, D);
  }
  for (let i = 0; i < n; i++) chk(tN, rings[rings.length - 1][i], rings[rings.length - 1][(i + 1) % n]);
  return flips;
}

// corrugated glass pane in the y-z plane (normal along x), centred at origin. setAmp(a) sets the wave depth.
export function corrugated(material, w, h, wave = 1.6) {
  const g = new THREE.PlaneGeometry(w, h, Math.round(w / wave * 8), 1);
  g.rotateY(Math.PI / 2);
  const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, material);
  m.userData.setAmp = a => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, base[i * 3] + a * Math.sin(base[i * 3 + 2] / wave * Math.PI * 2));
    p.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// plywood with a giant wood grain in gold leaf
export function grainTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#c9a274'; g.fillRect(0, 0, c.width, c.height);
  for (let n = 0; n < 34; n++) {
    const y0 = n * 16 - 20, ph = n * 0.7;
    g.strokeStyle = n % 3 === 0 ? '#ffe08a' : '#e3b54a'; g.lineWidth = n % 3 === 0 ? 7 : 4;
    g.beginPath();
    for (let x = 0; x <= c.width; x += 16) {
      const knot = Math.exp(-Math.pow((x - 700) / 160, 2)) * 60 * Math.sin(n * 0.5) + Math.exp(-Math.pow((x - 1500) / 120, 2)) * 45 * Math.cos(n * 0.4);
      const y = y0 + Math.sin(x / 260 + ph) * 22 + Math.sin(x / 90 + n) * 4 + knot;
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// shipping label for the "parcel" beat
export function parcelTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 308);
  g.fillStyle = '#111'; g.font = '800 64px "Poppins"'; g.fillText('FRAGILE', 30, 82);
  g.font = '700 34px "Poppins"'; g.fillText('THIS SIDE UP ↑', 30, 136);
  for (let i = 0; i < 40; i++) { const w = (i * 7) % 3 + 2; g.fillRect(30 + i * 11, 180, w * 2, 100); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// city bus (~12 m), faces +x
export function bus(kit, parent, color = 0xf2c14e) {
  const g = new THREE.Group();
  kit.box(g, [12, 2.6, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [10.5, 0.9, 2.55], 0x2d3a46, [-0.4, 1.9, 0]);
  kit.box(g, [0.1, 1.4, 2.2], 0x2d3a46, [6.0, 1.6, 0]);
  for (const [dx, dz] of [[4, 1.1], [-4, 1.1], [4, -1.1], [-4, -1.1]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222));
    w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w);
  }
  parent.add(g); return g;
}

// instanced mesh helper: returns {mesh, set(i, x,y,z, rotY, s)}
export function inst(parent, geo, material, count, shadow = true) {
  const m = new THREE.InstancedMesh(geo, material, count); m.castShadow = shadow; m.receiveShadow = true; parent.add(m);
  const d = new THREE.Object3D();
  return {
    mesh: m,
    set(i, x, y, z, ry = 0, s = 1) { d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.setScalar(s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); },
    done() { m.instanceMatrix.needsUpdate = true; },
  };
}

// travertine paving: slabs with joints and slight colour variation. One tile = `metres` square.
export function pavingTexture(seed = 1, base = [233, 220, 192], slab = 64, joint = '#b9ab8f') {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 512; y += slab / 2) for (let x = 0; x < 512; x += slab) {
    const off = (y / (slab / 2)) % 2 ? slab / 2 : 0, v = 0.9 + r() * 0.14;
    g.fillStyle = `rgb(${base.map(b => Math.min(255, Math.round(b * v))).join(',')})`; g.fillRect(x + off - slab, y, slab, slab / 2); g.fillRect(x + off, y, slab, slab / 2);
  }
  g.strokeStyle = joint; g.lineWidth = 3;
  for (let y = 0; y <= 512; y += slab / 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let y = 0; y < 512; y += slab / 2) for (let x = 0; x <= 512; x += slab) { const off = (y / (slab / 2)) % 2 ? slab / 2 : 0; g.beginPath(); g.moveTo(x + off, y); g.lineTo(x + off, y + slab / 2); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// white concrete with panel joints and tie holes
export function concreteTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(150,140,125,${0.03 + r() * 0.05})`; g.beginPath(); g.arc(r() * 512, r() * 512, 6 + r() * 40, 0, 7); g.fill(); }
  g.strokeStyle = '#b8b2a7'; g.lineWidth = 4;
  for (const p of [0, 256]) { g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke(); }
  g.fillStyle = '#a7a196';
  for (let y = 64; y < 512; y += 128) for (let x = 64; x < 512; x += 128) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// planar UVs per triangle from the dominant normal axis (metres / tile)
export function planarUVs(pos, tile) {
  const uv = new Float32Array(pos.length / 3 * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 9) {
    a.fromArray(pos, i); b.fromArray(pos, i + 3); c.fromArray(pos, i + 6);
    n.copy(b).sub(a).cross(c.clone().sub(a)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const x = pos[i + k * 3], y = pos[i + k * 3 + 1], z = pos[i + k * 3 + 2], j = (i / 3 + k) * 2;
      if (ay > ax && ay > az) { uv[j] = x / tile; uv[j + 1] = z / tile; } else if (ax > az) { uv[j] = z / tile; uv[j + 1] = y / tile; } else { uv[j] = x / tile; uv[j + 1] = y / tile; }
    }
  }
  return uv;
}

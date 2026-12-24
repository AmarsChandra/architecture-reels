// Shanghai Tower helpers: follow shots, lofted twisting tower skin, glass texture, instanced boxes,
// neighbour towers (Jin Mao, SWFC, Oriental Pearl), mixer truck.
import * as THREE from 'three';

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

// ---- the tower form ----
// plan radius (unit) at angle a for roundness k: 0 = square box, 1 = rounded triangle with a notch at a = 0
export function planR(a, k) {
  const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const rs = 0.86 / Math.max(c, s);
  let d = Math.atan2(Math.sin(a), Math.cos(a));
  const rt = 1 + 0.13 * Math.cos(3 * a) - 0.13 * Math.max(0, 1 - Math.abs(d) / 0.11);
  return rs + (rt - rs) * k;
}
export const TWIST = Math.PI * 2 / 3;
// form = {round, taper, twist}; returns [x, z] of the skin at angle a and height fraction f
export function skinPt(a, f, form, R0) {
  const sc = 1 - form.taper * 0.4 * f, rot = form.twist * TWIST * f;
  const r = planR(a, form.round) * R0 * sc, b = a + rot;
  return [Math.cos(b) * r, -Math.sin(b) * r];
}
// Lofted skin with fixed topology; call .userData.set(form) to reshape.
export function towerSkin(material, H, R0, L = 64, M = 120) {
  const N = (L + 1) * M, pos = new Float32Array((N + 1) * 3), uv = new Float32Array((N + 1) * 2), idx = [];
  for (let i = 0; i <= L; i++) for (let j = 0; j < M; j++) {
    const v = i * M + j; uv[v * 2] = j / M * 24; uv[v * 2 + 1] = i / L * 32;
    if (i < L) { const a = v, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  }
  for (let j = 0; j < M; j++) idx.push(L * M + j, L * M + (j + 1) % M, N);
  uv[N * 2] = 0; uv[N * 2 + 1] = 0;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true;
  let last = '';
  mesh.userData.set = form => {
    const key = [form.round, form.taper, form.twist].map(x => x.toFixed(3)).join();
    if (key === last) return; last = key;
    for (let i = 0; i <= L; i++) {
      const f = i / L;
      for (let j = 0; j < M; j++) {
        const a = j / M * Math.PI * 2, [x, z] = skinPt(a, f, form, R0), v = (i * M + j) * 3;
        pos[v] = x; pos[v + 1] = f * H; pos[v + 2] = z;
      }
    }
    pos[N * 3] = 0; pos[N * 3 + 1] = H; pos[N * 3 + 2] = 0;
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  return mesh;
}

export function glassTexture(top = '#a9cfe6', bot = '#6f9fc0', band = '#e9f1f6', rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = band; g.fillRect(0, 52, 64, 12);
  g.fillStyle = 'rgba(40,60,80,0.45)'; g.fillRect(0, 0, 3, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Jin Mao: stacked tapering octagonal tiers + spire (height ~ H)
export function jinMao(kit, parent, [x, z], H) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const tex = glassTexture('#b9b7a6', '#8f8e82', '#d8d4c4', 8, 30);
  const m = kit.mat(0xffffff, { unique: true, roughness: 0.5, metalness: 0.2 }); m.map = tex;
  let y = 0, r = 15; const shaftH = H * 0.8;
  const tiers = 13;
  for (let i = 0; i < tiers; i++) {
    const h = (shaftH / tiers) * (1.25 - i * 0.04);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 8), m); c.rotation.y = Math.PI / 8; c.position.y = y + h / 2; c.castShadow = c.receiveShadow = true; g.add(c);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.9, 8), kit.mat(0x6f6a5c)); lip.rotation.y = Math.PI / 8; lip.position.y = y + h - 0.45; g.add(lip);
    y += h; r *= 0.955;
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r, H * 0.1, 8), m); crown.position.y = y + H * 0.05; crown.castShadow = true; g.add(crown);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.2, H * 0.12, 8), kit.mat(0xd8dde2, { metalness: 0.5, roughness: 0.3 })); sp.position.y = y + H * 0.1 + H * 0.06; g.add(sp);
  return g;
}
// SWFC: square base that sweeps to a thin blade, with the trapezoid opening at the top
export function swfc(kit, parent, [x, z], H) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const tex = glassTexture('#9fc2d8', '#5f8aa8', '#dce8f0', 8, 40);
  const m = kit.mat(0xffffff, { unique: true, roughness: 0.3, metalness: 0.25 }); m.map = tex;
  const loft = (y0, y1, f0, f1) => {
    const geo = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const yy = p.getY(i) + 0.5, f = f0 + (f1 - f0) * yy, hx = 19, hz = 19 * (1 - f) + 3 * f;
      p.setXYZ(i, p.getX(i) * 2 * hx * (1 - 0.15 * f), y0 + yy * (y1 - y0), p.getZ(i) * 2 * hz);
    }
    geo.computeVertexNormals(); const mm = new THREE.Mesh(geo, m); mm.castShadow = mm.receiveShadow = true; g.add(mm); return mm;
  };
  loft(0, H * 0.86, 0, 0.86);
  // top: two legs and a bridge around the opening
  const yT = H * 0.86, w = 19 * (1 - 0.15 * 0.86);
  const legM = m;
  const leg = s => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, H * 0.14, 3.4), legM); b.position.set(s * w * 0.75, yT + H * 0.07, 0); b.castShadow = true; g.add(b); };
  leg(-1); leg(1);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w * 2, H * 0.03, 3.4), legM); top.position.set(0, H - H * 0.015, 0); g.add(top);
  return g;
}
// Oriental Pearl: three legs, two big spheres, a small one, a spire
export function pearl(kit, parent, [x, z], H) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const col = kit.mat(0xd9d4cb), pink = kit.mat(0xd8578a, { roughness: 0.35, metalness: 0.3 });
  for (let k = 0; k < 3; k++) { const a = k * 2.094; kit.rod(g, [Math.cos(a) * 10, 0, Math.sin(a) * 10], [Math.cos(a) * 2, H * 0.3, Math.sin(a) * 2], 1.0, 0x0, { material: col, shadow: true }); }
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 1; kit.rod(g, [Math.cos(a) * 3, 0, Math.sin(a) * 3], [Math.cos(a) * 3, H * 0.62, Math.sin(a) * 3], 1.4, 0x0, { material: col, shadow: true }); }
  const sph = (r, y) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), pink); s.position.y = y; s.castShadow = true; g.add(s); };
  sph(H * 0.1, H * 0.2); sph(H * 0.075, H * 0.62); sph(H * 0.035, H * 0.8);
  kit.rod(g, [0, H * 0.62, 0], [0, H, 0], 0.7, 0xd9d4cb);
  return g;
}
// mixer truck facing +x
export function mixer(kit, parent, color = 0xf2c14e) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 0.8, 2.3], 0x3a3f47, [0, 0.6, 0]);
  kit.box(g, [2, 2.2, 2.3], color, [2.6, 1.3, 0]);
  kit.box(g, [0.1, 0.9, 1.9], 0x2d3a46, [3.62, 2.3, 0]);
  const drum = new THREE.Group(); drum.position.set(-1.0, 2.6, 0); g.add(drum);
  const d = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 4.2, 10), kit.mat(0xe8e4dc)); d.rotation.z = Math.PI / 2 + 0.18; d.castShadow = true; drum.add(d);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.8, 2.8), kit.mat(0xe86a5c)); drum.add(stripe);
  for (const xx of [-2.6, -1.2, 2.6]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(xx, 0.5, s * 1.1); g.add(w); }
  g.userData.drum = drum;
  return g;
}

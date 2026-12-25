// Farnsworth House helpers: scrolling water, travertine texture, season trees, cottage, instanced particles.
import * as THREE from 'three';

// Water texture with soft streaks running along u (horizontal) so a plane lying along x can flow along x.
export function streakTexture(seed = 1, { base = '#5fa6c4', streak = 'rgba(235,248,255,', n = 150, len = [14, 70], w = [2, 5] } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const x = r() * 256, y = r() * 256, l = len[0] + r() * (len[1] - len[0]), ww = w[0] + r() * (w[1] - w[0]);
    g.fillStyle = streak + (0.2 + r() * 0.6).toFixed(2) + ')';
    for (const dx of [0, -256, 256]) for (const dy of [0, -256, 256]) g.fillRect(x + dx, y + dy, l, ww);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Flat water plane (in XZ) whose texture flows toward +x.
export function flowPlane(parent, [w, d], [x, y, z], { tex, repeat = [1, 1], speed = 0.1, color = 0xffffff, opacity = 1 } = {}) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(...repeat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: t, color, roughness: 0.25, metalness: 0.08, transparent: opacity < 1, opacity }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m);
  m.userData.tick = time => { t.offset.x = -time * speed; };
  return m;
}

// Travertine pavers: warm cream with faint joints and veins
export function travertineTexture(cells = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const step = 256 / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    const v = 228 + Math.floor(r() * 14); g.fillStyle = `rgb(${v},${v - 8},${v - 26})`; g.fillRect(i * step, j * step, step, step);
    g.strokeStyle = 'rgba(170,150,110,0.35)'; g.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) { const y = j * step + r() * step; g.beginPath(); g.moveTo(i * step, y); g.lineTo(i * step + step, y + (r() - 0.5) * 6); g.stroke(); }
  }
  g.strokeStyle = 'rgba(120,105,80,0.7)'; g.lineWidth = 3;
  for (let k = 0; k <= cells; k++) { g.beginPath(); g.moveTo(k * step, 0); g.lineTo(k * step, 256); g.stroke(); g.beginPath(); g.moveTo(0, k * step); g.lineTo(256, k * step); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// Deciduous tree with a shared (season-tinted) crown material. Returns group; sways via userData.phase.
const icoGeo = new THREE.IcosahedronGeometry(1, 0);
const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 1, 6); trunkGeo.translate(0, 0.5, 0);
export function leafyTree(parent, [x, y, z], s, crownMat, trunkMat, seed = 1) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(trunkGeo, trunkMat); tr.scale.set(1, 3.2, 1); tr.castShadow = true; g.add(tr);
  let q = seed * 9301 + 49297; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
  const n = 2 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const c = new THREE.Mesh(icoGeo, crownMat);
    const k = 1.5 + r() * 0.9; c.scale.set(k * 1.1, k, k * 1.1);
    c.position.set((r() - 0.5) * 1.6, 3.4 + i * 1.0 + r() * 0.5, (r() - 0.5) * 1.6); c.rotation.set(r(), r(), r());
    c.castShadow = true; g.add(c);
  }
  g.position.set(x, y, z); g.scale.setScalar(s); g.userData.phase = r() * 6.28; parent.add(g); return g;
}

// Small brick cottage with hip roof, chimney, door, windows. Faces +z.
export function cottage(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 3, 5], 0xf1e4cc, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), kit.mat(0xb8473a));
  roof.rotation.y = Math.PI / 4; roof.scale.set(5.6, 2.4, 4.1); roof.position.y = 3 + 1.2; roof.castShadow = true; g.add(roof);
  kit.box(g, [0.7, 2.2, 0.7], 0x8c5a44, [2, 3.2, -0.8]);
  kit.box(g, [1.1, 2.0, 0.1], 0x6b4a33, [0, 0, 2.52]);
  for (const x of [-2.3, 2.3]) { kit.box(g, [1.3, 1.1, 0.1], 0x7fa6c2, [x, 1.2, 2.52]); kit.box(g, [1.5, 0.12, 0.18], 0xffffff, [x, 1.15, 2.56]); }
  kit.box(g, [8, 0.15, 0.1], 0xffffff, [0, 0, 2.7]);
  return g;
}

// Instanced cloud of tiny boxes (leaves, snow, sparks, drips). set(i, x, y, z, rot, scale)
export function particles(parent, n, size, color, opts = {}) {
  const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 1 });
  const im = new THREE.InstancedMesh(geo, m, n); im.frustumCulled = false; parent.add(im);
  const o = new THREE.Object3D();
  im.userData.set = (i, x, y, z, rot = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rot, rot * 1.3, rot * 0.7); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); };
  im.userData.done = () => { im.instanceMatrix.needsUpdate = true; };
  return im;
}

// Instanced scatter of a geometry over a rectangle (grass tufts, flowers, reeds)
export function scatter(parent, geo, material, n, [x0, z0, x1, z1], r, { y = 0, sMin = 0.7, sMax = 1.3, skip = null } = {}) {
  const im = new THREE.InstancedMesh(geo, material, n); const o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
    if (skip && skip(x, z)) continue;
    o.position.set(x, y, z); o.rotation.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3); o.scale.setScalar(sMin + r() * (sMax - sMin)); o.updateMatrix();
    im.setMatrixAt(k++, o.matrix);
  }
  im.count = k; im.receiveShadow = true; parent.add(im); return im;
}

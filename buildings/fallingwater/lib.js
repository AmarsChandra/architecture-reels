// Fallingwater helpers: scrolling water textures, boulders, conifers, glass rooms, layered sandstone.
import * as THREE from 'three';

// Canvas texture with soft streaks; `along` = streak direction in texture space ('v' = vertical streaks).
export function streakTexture(seed = 1, { base = '#5fa6c4', streak = 'rgba(235,248,255,', n = 140, len = [10, 60], w = [2, 6] } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const x = r() * 256, y = r() * 256, l = len[0] + r() * (len[1] - len[0]), ww = w[0] + r() * (w[1] - w[0]);
    g.fillStyle = streak + (0.25 + r() * 0.6).toFixed(2) + ')';
    for (const dy of [0, -256, 256]) g.fillRect(x, y + dy, ww, l);           // wrap vertically
    for (const dx of [-256, 256]) g.fillRect(x + dx, y, ww, l);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Flowing-water plane. dir: 'flat' (lies in XZ, flows toward +z) or 'fall' (vertical, faces +z, flows down).
export function flowWater(parent, [w, l], [x, y, z], { tex, repeat = [1, 1], speed = 0.3, opacity = 1, color = 0xffffff, kind = 'flat' } = {}) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(...repeat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l),
    new THREE.MeshStandardMaterial({ map: t, color, roughness: 0.25, metalness: 0.05, transparent: opacity < 1, opacity }));
  if (kind === 'flat') m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z); m.receiveShadow = true; parent.add(m);
  m.userData.tick = time => { t.offset.y = time * speed; };
  return m;
}

// Low-poly boulder
const bGeo = new THREE.IcosahedronGeometry(1, 0);
export function boulder(parent, [x, y, z], [sx, sy, sz], color = 0x9a8b74, rot = 0) {
  const m = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true }));
  m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rot * 0.7, rot, rot * 0.3);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Conifer (hemlock) ~ 6 * s metres
export function conifer(parent, [x, y, z], s = 1, color = 0x3f7a4a) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x6b4e36, roughness: 0.9 }));
  tr.position.y = 0.7; g.add(tr);
  const cm = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
  [[1.4, 2.2, 2.0], [1.1, 1.9, 3.2], [0.75, 1.6, 4.3]].forEach(([r, h, yy]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), cm); c.position.y = yy; c.castShadow = true; g.add(c);
  });
  g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g;
}

// Room of thin glass panels with red steel mullions. sides: which of 'n','s','e','w' to build; skip = {side:[a,b]} gap span.
export function glassRoom(kit, parent, [x0, x1], [z0, z1], y0, h, { glassMat, frameMat, sides = 'nsew', step = 1.6 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const T = 0.08;
  const run = (ax, a0, a1, fixed) => {
    const len = a1 - a0, mid = (a0 + a1) / 2;
    const p = ax === 'x' ? kit.box(g, [len, h, T], 0, [mid, y0, fixed], { material: glassMat }) : kit.box(g, [T, h, len], 0, [fixed, y0, mid], { material: glassMat });
    p.castShadow = false;
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= n; i++) {
      const a = a0 + (len * i) / n;
      if (ax === 'x') kit.box(g, [0.12, h, 0.14], 0, [a, y0, fixed], { material: frameMat });
      else kit.box(g, [0.14, h, 0.12], 0, [fixed, y0, a], { material: frameMat });
    }
    // transom bar
    if (ax === 'x') kit.box(g, [len, 0.1, 0.14], 0, [mid, y0 + h * 0.72, fixed], { material: frameMat });
    else kit.box(g, [0.14, 0.1, len], 0, [fixed, y0 + h * 0.72, mid], { material: frameMat });
  };
  if (sides.includes('s')) run('x', x0, x1, z1);
  if (sides.includes('n')) run('x', x0, x1, z0);
  if (sides.includes('e')) run('z', z0, z1, x1);
  if (sides.includes('w')) run('z', z0, z1, x0);
  return g;
}

// Rough-coursed sandstone mass built from thin jittered layers. Returns {group, layers}
export function stoneMass(kit, parent, [cx, cz], [w, d], y0, y1, seed = 1, colors = [0xa88f6a, 0xb9a27c, 0x9c8462]) {
  const g = new THREE.Group(); parent.add(g); const layers = [];
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let y = y0; y < y1 - 0.05;) {
    const h = Math.min(y1 - y, 0.3 + r() * 0.3);
    const m = kit.box(g, [w + (r() - 0.5) * 0.35, h, d + (r() - 0.5) * 0.35], colors[Math.floor(r() * colors.length)], [cx + (r() - 0.5) * 0.18, y, cz + (r() - 0.5) * 0.18]);
    layers.push(m); y += h;
  }
  return { group: g, layers };
}

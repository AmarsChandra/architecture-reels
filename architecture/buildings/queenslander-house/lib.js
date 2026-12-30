// Villa La Rotonda helpers. instBoxes / puffs / folk / withFollow / placeHud / wgeo / wbox copied from caral-peru/lib.js;
// stucco, grass, field, terracotta and mat textures are new.
import * as THREE from 'three';

export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), opacity = 1 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const m = new THREE.InstancedMesh(geo, mt, n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
  const o = new THREE.Object3D();
  m.userData.update = (t, fn) => {
    let k = 0;
    for (let i = 0; i < n; i++) {
      const r = fn(i, t); if (!r) continue;
      o.position.set(r[0], r[1], r[2]); o.rotation.set(i * 1.7 + t * 0.6, i * 0.9 + t * 0.4, 0); o.scale.setScalar(Math.max(0.001, r[3])); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

export function folk(kit, parent, tunic = 0x8a6a48, seed = 0, { skin = 0xa8704a, hair = 0x1e1610, legsC = 0x6a5038 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.74, 0.17], skin, [0, -0.76, 0]); kit.box(piv, [0.24, 0.1, 0.18], 0x4a3626, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.78, 0.48], tunic, [0, 0.62, 0]);
  kit.box(body, [0.46, 0.08, 0.52], 0x5a3e26, [0, 0.82, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(hair)); hairM.position.set(-0.02, 0.02, 0); hairM.rotation.z = 0.35; headG.add(hairM);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.145, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.6, 0.14], tunic, [0, -0.3, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  return g;
}

// Follow shots: fn(t, u) -> {pos, look}; fov + punches honoured (from catalhoyuk/lib.js)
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
    dir.cam.updateMatrixWorld();
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}

// ---------- Queenslander textures + geometry (new) ----------
const mkTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const R0 = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// horizontal weatherboards (1 tile = 2 m x 2 m, 10 boards)
export function boardTex(base = '#f4efe2', seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 10; k++) { const y = k * 25.6; const gr = g.createLinearGradient(0, y, 0, y + 25.6); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.85, 'rgba(0,0,0,0.0)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)'); g.fillStyle = gr; g.fillRect(0, y, 256, 25.6); }
  for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(90,70,40,${0.03 + r() * 0.05})`; g.fillRect(r() * 256, r() * 256, 6 + r() * 20, 1); }
  return mkTex(c);
}
// vertical V-jointed boards (interior single skin): 1 tile = 1 m, 8 boards
export function vjTex(base = '#e9d3ac', seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 8; k++) { const x = k * 16; g.fillStyle = `rgba(${150 + r() * 40},${110 + r() * 30},${60 + r() * 20},0.18)`; g.fillRect(x, 0, 16, 128); g.fillStyle = 'rgba(80,50,20,0.55)'; g.fillRect(x, 0, 1.5, 128); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 1.5, 0, 1, 128); }
  return mkTex(c);
}
// corrugated iron: stripes run along v (down the slope); 1 tile = 1 m, 13 corrugations
export function corrTex(base = [196, 202, 206], seed = 9) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R0(seed);
  for (let x = 0; x < 128; x++) { const s = 0.5 + 0.5 * Math.sin(x / 128 * Math.PI * 2 * 13); const v = 0.72 + 0.34 * s; g.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`; g.fillRect(x, 0, 1, 128); }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(120,90,60,${r() * 0.08})`; g.fillRect(r() * 128, r() * 128, 2, 6 + r() * 20); }
  return mkTex(c);
}
// lacy timber fretwork (alpha cut-outs)
export function fretTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c98f52'; g.fillRect(0, 0, 512, 128);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 8; i++) { const cx = 32 + i * 64;
    g.beginPath(); g.arc(cx, 64, 22, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#c98f52'; g.beginPath(); g.arc(cx, 64, 9, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; g.save(); g.translate(cx + Math.cos(a) * 15, 64 + Math.sin(a) * 15); g.rotate(a); g.fillRect(-2, -10, 4, 20); g.restore(); }
    g.globalCompositeOperation = 'destination-out';
    for (const dy of [-46, 46]) { g.beginPath(); g.ellipse(cx, 64 + dy, 20, 8, 0, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(cx + 32, 20); g.lineTo(cx + 40, 64); g.lineTo(cx + 32, 108); g.lineTo(cx + 24, 64); g.fill(); }
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#a8703a'; g.lineWidth = 10; g.strokeRect(0, 0, 512, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// sign board with text
export function signTex(text, { bg = '#fff6e0', fg = '#b22a1a', border = '#3a2a1a', w = 512, h = 220, size = 84 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = border; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.font = `800 ${size}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = text.split('\n'); lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05 + 4));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// grass / lawn
export function grassTex(seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#8dbb5c'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2600; k++) { const d = r(); g.fillStyle = d < 0.5 ? `rgba(60,100,30,${0.3 + r() * 0.4})` : d < 0.98 ? `rgba(170,210,110,${0.3 + r() * 0.4})` : '#f2e08a'; g.fillRect(r() * 256, r() * 256, 2, 2 + r() * 3); }
  return mkTex(c);
}
// asphalt with speckle
export function roadTex(seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#6b6d70'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 3000; k++) { const v = 80 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  return mkTex(c);
}
// Hip roof over a w x d rectangle, height h, base at y = 0, overhang included in w/d. Non-indexed, UVs in metres (u along the eave, v down the slope).
export function hipRoofGeo(w, d, h) {
  const hw = w / 2, hd = d / 2, rl = Math.max(0, hw - hd);
  const A = [-hw, 0, hd], B = [hw, 0, hd], C = [hw, 0, -hd], D = [-hw, 0, -hd], R1 = [-rl, h, 0], R2 = [rl, h, 0];
  const faces = [[A, B, R2, R1], [B, C, R2], [C, D, R1, R2], [D, A, R1]];
  const pos = [], uv = [];
  for (const f of faces) {
    const e0 = new THREE.Vector3(...f[0]), e1 = new THREE.Vector3(...f[1]); const ed = e1.clone().sub(e0).normalize();
    const mid = e0.clone().add(e1).multiplyScalar(0.5); const top = new THREE.Vector3(...f[2]); const sd = top.clone().sub(mid); sd.sub(ed.clone().multiplyScalar(sd.dot(ed))).normalize();
    const U = p => { const v = new THREE.Vector3(...p).sub(e0); return [v.dot(ed), v.dot(sd)]; };
    const tri = f.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]];
    for (const t of tri) for (const k of t) { pos.push(...f[k]); uv.push(...U(f[k])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
// Box with UVs in world metres / tile (so one shared repeating texture never stretches)
const _bcache = new Map();
export function wgeo(w, h, d, tile = 4) {
  const key = [w, h, d, tile].map(v => v.toFixed(3)).join();
  if (_bcache.has(key)) return _bcache.get(key);
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile);
  }
  _bcache.set(key, g); return g;
}
export function wbox(parent, [w, h, d], material, [x, y, z] = [0, 0, 0], tile = 4) {
  const m = new THREE.Mesh(wgeo(w, h, d, tile), material); m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

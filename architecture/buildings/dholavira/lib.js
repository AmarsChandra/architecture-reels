// Dholavira helpers (patterns copied from the harbin-ice-city / chand-baori libs, not imported):
// textures, UV-scaled boxes, instanced boxes, follow shots + HUD, Gus head pivot, villagers, ox cart, rain, clouds.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// dressed sandstone courses: one tile = 2.4 m wide x 1.2 m tall (two courses)
export function stoneTex(base = [214, 190, 150], seed = 5) {
  const r = rnd(seed);
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#6f5a42'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 2; row++) {
      let x = row ? -40 : 0;
      while (x < w) {
        const bw = 50 + r() * 50, k = 0.82 + r() * 0.3;
        const c = base.map(v => Math.min(255, Math.round(v * k)));
        g.fillStyle = `rgb(${c})`;
        const y0 = row * 64 + 4, x0 = x + 4, ww = bw - 8, hh = 56;
        for (const dx of [0, w]) { g.fillRect(x0 - dx, y0, ww, hh); g.fillRect(x0 + dx - w, y0, ww, hh); }
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0, y0, ww, 6);
        g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x0, y0 + hh - 8, ww, 8);
        x += bw;
      }
    }
  });
}
export function sandTex(seed = 9) {
  const r = rnd(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d6b98a'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 5000; n++) { const k = r(); g.fillStyle = k > 0.5 ? `rgba(120,90,55,${0.08 + r() * 0.18})` : `rgba(255,240,210,${0.08 + r() * 0.2})`; const s = 2 + r() * 7; g.fillRect(r() * w, r() * h, s, s * (0.5 + r())); }
    for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(110,85,60,${0.25 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 5, 0, 7); g.fill(); }
  });
}
// cracked salt crust: jittered hexagon cells with grey seams
export function saltTex(seed = 4) {
  const r = rnd(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#857b6c'; g.fillRect(0, 0, w, h);
    const S = 512 / 12, RH = 512 / 14, pts = [];
    for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++) pts.push([i * S + (j % 2 ? S / 2 : 0) + (r() - 0.5) * 10, j * RH + (r() - 0.5) * 10]);
    const cell = (x, y) => { const sh = 0.86 + r() * 0.14; const c = Math.round(240 * sh); g.fillStyle = `rgb(${c},${c},${Math.round(c * 0.985)})`; g.beginPath(); for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3 + Math.PI / 6, rr = S / 1.732 - 4 + (r() - 0.5) * 3; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); g.fill(); };
    for (const [x, y] of pts) for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -S && x + dx < w + S && y + dy > -S && y + dy < h + S) cell(x + dx, y + dy);
    for (let n = 0; n < 300; n++) { g.fillStyle = `rgba(150,140,125,${0.15 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  });
}
export function waterTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4f9cc4'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 90; n++) {
      const x = r() * w, y = r() * h, l = 20 + r() * 60;
      g.strokeStyle = r() > 0.4 ? `rgba(220,245,255,${0.3 + r() * 0.4})` : `rgba(30,80,120,${0.3 + r() * 0.3})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 6, x + dx + l, y + dy); g.stroke(); }
    }
  });
}

// box with UVs scaled so a texture tile of (tw x th) metres stays the same size on every face
export function uvBox(w, h, d, tw = 2.4, th = 1.2) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
  return geo;
}
export function meshBox(parent, geo, material, [x, y, z], cast = true) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], ry?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.ry || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// follow shots + post-camera hooks
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy where +-1.78 is the top/bottom edge.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 3) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// the Gus head pivot (head, beak, eyes move together)
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}

// person in a simple robe: faces +X. userData.walk(t, on); optional pot on the head
export function villager(kit, parent, [x, y, z] = [0, 0, 0], robe = 0xe9e0cc, seed = 0, { pot = false, scale = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.1 * s); body.add(piv); kit.box(piv, [0.16, 0.78, 0.16], 0x7a4f32, [0, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.44, 0.75, 0.5], robe, [0, 0.55, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0x8a5a3a)); head.position.y = 1.52; head.castShadow = true; body.add(head);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.176, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), kit.mat(0x1d1a18)); hr.position.copy(head.position); body.add(hr);
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.25, 0.28 * s); body.add(piv); kit.box(piv, [0.13, 0.55, 0.13], 0x8a5a3a, [0, -0.55, 0]); arms.push(piv); }
  if (pot) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), kit.mat(0xb5562d)); p.position.y = 1.86; p.castShadow = true; body.add(p); g.userData.pot = p; arms[0].rotation.x = -2.7; }
  Object.assign(g.userData, { body, arms, legs, head });
  g.userData.walk = (t, on = true) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + seed + i * Math.PI) * 0.5));
    if (!pot) arms.forEach((a, i) => (a.rotation.z = k * Math.sin(t * 7 + seed + i * Math.PI + Math.PI) * 0.45));
    else arms[1].rotation.z = k * Math.sin(t * 7 + seed) * 0.4;
    body.position.y = k * Math.abs(Math.sin(t * 7 + seed)) * 0.05;
  };
  return g;
}

// bullock cart with solid wheels (faces +X). userData.walk(t)
export function oxCart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const C = 0xd8cfc0, legs = [];
  kit.box(g, [2.2, 1.0, 0.95], C, [2.3, 0.9, 0]);
  kit.box(g, [0.7, 0.6, 0.55], C, [3.6, 1.3, 0]);
  for (const s of [1, -1]) { const h = kit.box(g, [0.08, 0.5, 0.08], 0xf0e6d0, [3.6, 1.55, 0.25 * s]); h.rotation.x = 0.4 * s; }
  kit.box(g, [0.5, 0.4, 0.6], 0xc8bba8, [3.0, 1.85, 0]);                     // hump
  for (const [dx, dz] of [[3.1, 0.3], [3.1, -0.3], [1.5, 0.3], [1.5, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 0.9, dz); g.add(piv); kit.box(piv, [0.2, 0.9, 0.2], C, [0, -0.9, 0]); legs.push(piv);
  }
  kit.box(g, [2.6, 0.12, 0.12], 0x6a4a30, [1.0, 1.05, 0]);                     // shaft
  kit.box(g, [2.0, 0.25, 1.6], 0x8a6a4a, [-0.8, 0.95, 0]);
  kit.box(g, [2.0, 0.5, 0.1], 0x7a5a3a, [-0.8, 1.3, 0.78]); kit.box(g, [2.0, 0.5, 0.1], 0x7a5a3a, [-0.8, 1.3, -0.78]);
  for (const dz of [0.95, -0.95]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 14), kit.mat(0x5a3a28)); w.rotation.x = Math.PI / 2; w.position.set(-0.8, 0.62, dz); w.castShadow = true; g.add(w); }
  for (let i = 0; i < 3; i++) { const pot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), kit.mat(0xb5562d)); pot.position.set(-1.4 + i * 0.6, 1.35, (i % 2 - 0.5) * 0.5); g.add(pot); }
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.5 : 0)) * 0.35));
  return g;
}

// rain: instanced streaks in a box region, falling deterministically with t
export function rain(parent, n = 600) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.8, 0.07), new THREE.MeshBasicMaterial({ color: 0xdfeefa, transparent: true, opacity: 0.7, fog: false }), n);
  m.frustumCulled = false; parent.add(m);
  const R = rnd(12345), seeds = [];
  for (let i = 0; i < n; i++) seeds.push([R(), R(), R(), 0.8 + R() * 0.4]);
  const d = new THREE.Object3D();
  m.userData.set = (t, [cx, cz], [Rx, Rz], y0, y1, on = 1, sc = 1) => {
    m.visible = on > 0.01; if (!m.visible) return;
    const cnt = Math.round(n * on);
    for (let i = 0; i < cnt; i++) {
      const [a, b, c, sp] = seeds[i], H = y1 - y0;
      d.position.set(cx + (a - 0.5) * 2 * Rx, y1 - (((c * H) + t * 26 * sp) % H), cz + (b - 0.5) * 2 * Rz);
      d.rotation.set(0, 0, 0.1); d.scale.set(sc, sc, sc); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.count = cnt; m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// puffy low-poly cloud
export function cloud(kit, parent, seed = 3, size = 1, color = 0xa7adb5) {
  const g = new THREE.Group(); parent.add(g); const r = rnd(seed * 31 + 7);
  const m = kit.mat(color, { roughness: 1 });
  for (let n = 0; n < 9; n++) { const s = (2.2 + r() * 2.2) * size; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), m); b.position.set((r() - 0.5) * 9 * size, (r() - 0.3) * 2.2 * size, (r() - 0.5) * 5 * size); b.castShadow = true; g.add(b); }
  return g;
}

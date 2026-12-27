// Sagrada Família helpers. withFollow / liveLabel / instBoxes / texBoxGeo copied from other projects' lib.js;
// Eixample blocks, spindle towers, finials, branching columns, chain model, vintage tram are new.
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

// text sprite whose text can change (counters)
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

const _o = new THREE.Object3D();
// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY, c:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const col = new THREE.Color();
  list.forEach((o, i) => {
    _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Box geometry whose UVs are in world units / cell, so one texture tiles evenly on boxes of any size.
export function texBoxGeo(w, h, d, cu = 4, cv = 3.4) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k, [U, Vv] = dims[f];
    uv.setXY(i, uv.getX(i) * U / cu, f === 2 || f === 3 ? uv.getY(i) * Vv / cu : uv.getY(i) * Vv / cv);
  }
  g.translate(0, h / 2, 0);
  return g;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// Barcelona facade cell: render colour, tall balcony window, shutters (one cell = 4 m x 3.4 m)
export function eixampleTexture() {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#3b4652'; g.fillRect(20, 10, 24, 40);
    g.fillStyle = '#5d8a6a'; g.fillRect(12, 10, 7, 40); g.fillRect(45, 10, 7, 40);
    g.fillStyle = '#8a8a8a'; g.fillRect(10, 48, 44, 5);
  });
}
// Stone with slender lancet windows (one cell = 6 m x 8 m)
export function stoneWallTexture(base = '#d8c6a2') {
  return canvasTex(64, 128, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 64, 128);
    g.fillStyle = 'rgba(120,95,60,0.25)'; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 64, 2);
    g.fillStyle = '#4b5560'; g.beginPath(); g.moveTo(22, 110); g.lineTo(22, 40); g.quadraticCurveTo(32, 14, 42, 40); g.lineTo(42, 110); g.fill();
    g.fillStyle = 'rgba(255,190,90,0.55)'; g.fillRect(26, 70, 12, 6);
    g.fillStyle = 'rgba(90,70,40,0.5)'; g.fillRect(0, 0, 4, 128); g.fillRect(60, 0, 4, 128);
  });
}
// Tower skin: rows of dark louvre slots (u around, v up)
export function towerTexture(base = '#d9c39b') {
  return canvasTex(256, 512, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 26; r++) for (let c = 0; c < 10; c++) {
      const x = c * W / 10 + 6, y = r * H / 26 + 4;
      g.fillStyle = r % 6 === 0 ? 'rgba(120,90,55,0.5)' : '#3d4550';
      g.fillRect(x, y, W / 10 - 14, H / 26 - 10);
    }
    g.fillStyle = 'rgba(140,105,60,0.35)'; for (let c = 0; c < 10; c++) g.fillRect(c * W / 10, 0, 4, H);
  });
}

// Eixample perimeter block (113 m with 45-degree chamfered corners, inner courtyard). Pushes boxes into list.
export function eixampleBlock(list, [cx, cz], r, { size = 113, cham = 20, depth = 18 } = {}) {
  const half = size / 2, cols = [0xf0e2c8, 0xe9d3b0, 0xf3e9d8, 0xe2c6a4, 0xdcc9b4, 0xf1dccb, 0xe6d8c3];
  const run = size - 2 * cham, n = 5, w = run / n;
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < n; i++) {
      const lx = -run / 2 + w * (i + 0.5), lz = half - depth / 2;
      const h = 17 + Math.floor(r() * 4) * 3.4;
      list.push({ p: [cx + lx * ca + lz * sa, 0, cz - lx * sa + lz * ca], s: [w - 0.4, h, depth], r: a, c: cols[Math.floor(r() * cols.length)] });
    }
    // chamfer building
    const ac = a + Math.PI / 4, cl = cham * Math.SQRT2 + 4, dd = half - cham / 2 - depth * 0.35;
    const h = 20 + Math.floor(r() * 3) * 3.4;
    list.push({ p: [cx + dd * Math.sin(ac) , 0, cz + dd * Math.cos(ac)], s: [cl, h, depth], r: ac, c: cols[Math.floor(r() * cols.length)] });
  }
}

// Spindle (bell) tower: straight drum then paraboloid. Base at y=0, height h, base radius r.
export function spindleGeo(h, r, seg = 12) {
  const pts = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const k = i / N, y = h * k;
    const rr = k < 0.3 ? r * (1 - 0.08 * k / 0.3) : r * 0.92 * Math.pow(Math.max(0, 1 - (k - 0.3) / 0.7), 0.62);
    pts.push(new THREE.Vector2(Math.max(0.05, rr), y));
  }
  return new THREE.LatheGeometry(pts, seg);
}
// Mosaic "bishop" finial (colourful ball cluster + cross), base at y=0
export function finial(kit, parent, s = 1, colors = [0xd8352a, 0xf2c14e, 0xffffff]) {
  const g = new THREE.Group(); parent.add(g);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 4, 8), kit.mat(colors[1])); stem.position.y = 2; g.add(stem);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 0), kit.mat(colors[0], { roughness: 0.5 })); ball.position.y = 5.2; ball.castShadow = true; g.add(ball);
  for (let k = 0; k < 6; k++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), kit.mat(colors[2])); const a = k * Math.PI / 3;
    b.position.set(Math.cos(a) * 1.9, 5.2 + (k % 2 ? 0.8 : -0.6), Math.sin(a) * 1.9); g.add(b);
  }
  kit.box(g, [0.5, 3.2, 0.5], colors[1], [0, 6.6, 0]); kit.box(g, [2.0, 0.5, 0.5], colors[1], [0, 7.9, 0]);
  g.scale.setScalar(s); return g;
}

// Branching "tree" column: trunk to a knot, then branches that fan out to the vault. Returns {group, parts:[{mesh,len}]}
export function treeColumn(kit, parent, [x, z], H, material, { seed = 0, trunkR = 0.9, spread = 6 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const parts = [];
  const knot = [0, H * 0.55, 0];
  const t = kit.rod(g, [0, 0, 0], knot, trunkR, 0, { material, shadow: true }); parts.push({ m: t, k0: 0, k1: 0.55 });
  const kb = new THREE.Mesh(new THREE.IcosahedronGeometry(trunkR * 1.6, 0), material); kb.position.set(...knot); g.add(kb); parts.push({ m: kb, k0: 0.5, k1: 0.6, knot: true });
  for (let b = 0; b < 4; b++) {
    const a = b * Math.PI / 2 + Math.PI / 4 + seed;
    const mid = [Math.cos(a) * spread * 0.45, H * 0.8, Math.sin(a) * spread * 0.45];
    const r1 = kit.rod(g, knot, mid, trunkR * 0.55, 0, { material, shadow: true }); parts.push({ m: r1, k0: 0.55, k1: 0.8 });
    for (const s of [-0.5, 0.5]) {
      const top = [Math.cos(a + s) * spread, H, Math.sin(a + s) * spread];
      const r2 = kit.rod(g, mid, top, trunkR * 0.35, 0, { material, shadow: false }); parts.push({ m: r2, k0: 0.8, k1: 1 });
    }
  }
  g.userData.grow = k => parts.forEach(p => {
    const u = Math.min(1, Math.max(0, (k - p.k0) / (p.k1 - p.k0)));
    if (p.knot) { p.m.visible = u > 0.01; p.m.scale.setScalar(Math.max(0.01, u)); }
    else kit.growRod(p.m, u);
  });
  return g;
}

// 1920s Barcelona tram (green/cream), ~11 m, faces +x
export function vintageTram(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.4, 2.4], 0x2f6b4f, [0, 0.5, 0]);
  kit.box(g, [11.05, 1.1, 2.45], 0xf1e6c8, [0, 2.0, 0]);
  for (let x = -4.5; x <= 4.5; x += 1.5) kit.box(g, [1.1, 0.8, 2.5], 0x2d3a46, [x, 2.15, 0]);
  kit.box(g, [11.4, 0.35, 2.7], 0x7a3b2a, [0, 3.1, 0]);
  kit.box(g, [3, 0.6, 1.4], 0x4a4f55, [0, 3.45, 0]);
  kit.rod(g, [0, 4, 0], [-3.5, 6.4, 0], 0.06, 0x333333);
  parent.add(g); return g;
}

// Hanging-chain model: n chains, each a list of points (catenary) between anchors on a board at y=0.
export function catenaryPts(a, b, sag, n = 14) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k;
    const c = 2.2, u = (k - 0.5) * 2;
    const y = -sag * (Math.cosh(c) - Math.cosh(c * u)) / (Math.cosh(c) - 1);
    out.push(new THREE.Vector3(x, y, z));
  }
  return out;
}

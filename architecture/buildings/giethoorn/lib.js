// Giethoorn helpers. withFollow / liveLabel / placeHud / colorGeo / colorMesh / vcMat copied from
// ganvie-stilt-village/lib.js; thatch roofs, farmhouses, arched footbridges, punters, cows, horse cart and the clog are new.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look}; plus post-apply hooks (run after the camera is placed) ----------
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
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- text sprite whose text can change ----------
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

// ---------- HUD: keep an overlay sprite at a fixed screen spot (NDC sx, sy), height = frac of frame height ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- merged, vertex-coloured geometry: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, rx?, ry?, rz?, geo?}] ----------
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    let g = b.geo ? b.geo.clone() : new THREE.BoxGeometry(...b.s);
    if (g.index) g = g.toNonIndexed();
    if (b.geo && b.s) g.scale(...b.s);
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0, b.order || 'XYZ'); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
    g.translate(...b.p);
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    cc.set(b.c); for (let i = 0; i < g.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export const vcMat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: 0, flatShading: !!opts.flat, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
export function colorMesh(parent, list, material) {
  const m = new THREE.Mesh(colorGeo(list), material || vcMat()); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

const R = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

// ---------- thatch: horizontal layered bands with straw fibres ----------
export function thatchTexture(seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = '#8a7348'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2200; k++) {
    const x = r() * 256, y = r() * 256, l = 8 + r() * 18, v = r();
    g.strokeStyle = v < 0.4 ? 'rgba(70,55,32,0.55)' : v < 0.8 ? 'rgba(176,150,98,0.55)' : 'rgba(205,182,128,0.6)';
    g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + l); g.stroke();
  }
  for (let y = 0; y < 256; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,30,15,0.45)'); g.fillStyle = gr; g.fillRect(0, y, 256, 32); }
  return tex(c);
}
// ripple texture for canal water
export function rippleTexture(seed = 7, base = '#4f8a86') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 90; k++) {
    const x = r() * 256, y = r() * 256, w = 14 + r() * 36, h = 1.5 + r() * 2.5, lite = r() < 0.6;
    g.fillStyle = lite ? `rgba(180,220,210,${0.3 + r() * 0.3})` : `rgba(25,70,70,${0.3 + r() * 0.3})`;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, h, 0, 0, Math.PI * 2); g.fill(); }
  }
  return tex(c);
}

// ---------- hipped roof with eaves at y = 0, ridge along z; UV v = height (horizontal thatch bands) ----------
export function hipRoofGeo(w, d, h, ridge) {
  const a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [w / 2, 0, d / 2], e = [-w / 2, 0, d / 2], p = [0, h, -ridge / 2], q = [0, h, ridge / 2];
  const tris = [[e, c, q], [e, q, p], [e, p, a], [c, b, p], [c, p, q], [a, p, b], [e, a, a], [a, b, c], [a, c, e]];
  const pos = [], uv = [];
  for (const t of tris.slice(0, 6).concat(tris.slice(7))) for (const v of t) { pos.push(...v); uv.push((v[0] + v[2]) * 0.25, v[1] * 0.45); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

// ---------- Giethoorn farmhouse: brick front house + tall barn under one big steep thatched hipped roof ----------
// local +z = front (faces the water); returns {g, walls, roof, loft}
const BRICK = [0x8a3f2c, 0x7a3a2a, 0x96533a], FRAME = 0xf4f1ea, GREEN = 0x2f6b4f;
export function farmhouse(parent, thatchMat, { w = 7, d = 13, wallH = 2.6, roofH = 6.5, variant = 0 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const walls = new THREE.Group(); g.add(walls);
  const L = [], br = BRICK[variant % 3];
  L.push({ s: [w, wallH, d], p: [0, wallH / 2, 0], c: br });
  L.push({ s: [w + 0.1, 0.25, d + 0.1], p: [0, 0.12, 0], c: 0x3d2f28 });
  // front: door + windows with white frames, green shutters
  L.push({ s: [1.0, 2.0, 0.1], p: [-w * 0.22, 1.0, d / 2 + 0.03], c: GREEN });
  L.push({ s: [1.2, 0.12, 0.12], p: [-w * 0.22, 2.06, d / 2 + 0.05], c: FRAME });
  for (const x of [w * 0.12, w * 0.32]) {
    L.push({ s: [0.95, 1.1, 0.1], p: [x, 1.45, d / 2 + 0.03], c: FRAME });
    L.push({ s: [0.75, 0.9, 0.12], p: [x, 1.45, d / 2 + 0.05], c: 0x3c5566 });
    L.push({ s: [0.3, 1.1, 0.08], p: [x - 0.65, 1.45, d / 2 + 0.06], c: GREEN });
  }
  // side windows along the house part, big barn doors along the back part
  for (const s of [-1, 1]) {
    for (const z of [d * 0.32, d * 0.12]) { L.push({ s: [0.1, 0.95, 0.9], p: [s * (w / 2 + 0.03), 1.45, z], c: FRAME }); L.push({ s: [0.12, 0.75, 0.7], p: [s * (w / 2 + 0.05), 1.45, z], c: 0x3c5566 }); }
    L.push({ s: [0.1, 2.2, 2.4], p: [s * (w / 2 + 0.03), 1.1, -d * 0.25], c: GREEN });
    L.push({ s: [0.12, 0.1, 2.5], p: [s * (w / 2 + 0.06), 2.25, -d * 0.25], c: FRAME });
  }
  const wm = colorMesh(walls, L);
  // roof: big overhang, ridge cap, chimney
  const ov = 0.9;
  const roof = new THREE.Group(); roof.position.y = wallH; g.add(roof);
  const rm = new THREE.Mesh(hipRoofGeo(w + ov * 2, d + ov * 2, roofH, d * 0.42), thatchMat); rm.castShadow = rm.receiveShadow = true; roof.add(rm);
  colorMesh(roof, [
    { s: [0.5, 0.3, d * 0.42 + 0.4], p: [0, roofH + 0.05, 0], c: 0x5c6b3a },
    { s: [0.7, 1.6, 0.7], p: [0.6, roofH - 0.3, d * 0.12], c: 0x7a3a2a },
    { s: [0.85, 0.15, 0.85], p: [0.6, roofH + 0.5, d * 0.12], c: 0x3a2a22 },
    // dormer-like hay door in the front slope
    { s: [1.4, 1.2, 0.25], p: [0, roofH * 0.28, d / 2 + ov - roofH * 0.28 / roofH * (d * 0.29 + ov) - 0.1], c: 0x5a3b26 },
  ]);
  g.userData = { walls, roof, wm };
  return g;
}

// ---------- arched wooden footbridge spanning local z from -span/2..span/2, deck rises `rise`; y = 0 at bank top ----------
export function bridgeGeo(span = 11, rise = 1.6, width = 1.4, wood = 0x8a6440, rail = 0xf1ece0) {
  const L = [], N = 14, yAt = z => rise * Math.cos((z / span) * Math.PI) ;
  for (let i = 0; i < N; i++) {
    const z0 = -span / 2 + (i / N) * span, z1 = -span / 2 + ((i + 1) / N) * span, y0 = yAt(z0) - rise * 0.0, y1 = yAt(z1);
    const yy0 = Math.max(0, y0), yy1 = Math.max(0, y1);
    const len = Math.hypot(z1 - z0, yy1 - yy0), ang = Math.atan2(yy1 - yy0, z1 - z0);
    L.push({ s: [width, 0.16, len + 0.04], p: [0, (yy0 + yy1) / 2, (z0 + z1) / 2], rx: -ang, c: wood });
    // railing posts + rails
    for (const s of [-1, 1]) {
      L.push({ s: [0.09, 0.95, 0.09], p: [s * (width / 2 - 0.05), yy0 + 0.5, z0], c: rail });
      L.push({ s: [0.07, 0.07, len + 0.06], p: [s * (width / 2 - 0.05), (yy0 + yy1) / 2 + 0.95, (z0 + z1) / 2], rx: -ang, c: rail });
      L.push({ s: [0.05, 0.05, len + 0.06], p: [s * (width / 2 - 0.05), (yy0 + yy1) / 2 + 0.5, (z0 + z1) / 2], rx: -ang, c: rail });
    }
  }
  for (const s of [-1, 1]) L.push({ s: [0.09, 0.95, 0.09], p: [s * (width / 2 - 0.05), 0.5, span / 2], c: rail });
  // under-arch beams
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const z0 = -span / 2 + (i / N) * span, z1 = -span / 2 + ((i + 1) / N) * span, y0 = Math.max(0, yAt(z0)) - 0.25, y1 = Math.max(0, yAt(z1)) - 0.25;
    L.push({ s: [0.14, 0.22, Math.hypot(z1 - z0, y1 - y0) + 0.04], p: [s * (width / 2 - 0.1), (y0 + y1) / 2, (z0 + z1) / 2], rx: -Math.atan2(y1 - y0, z1 - z0), c: 0x5a3b26 });
  }
  return colorGeo(L);
}
export const bridgeY = (z, span = 11, rise = 1.6) => Math.max(0, rise * Math.cos((z / span) * Math.PI));

// ---------- punter: long flat-bottomed boat along local x ----------
function lens(L, w) { const s = new THREE.Shape(); s.moveTo(-L / 2, 0); s.bezierCurveTo(-L * 0.3, w, L * 0.3, w, L / 2, 0); s.bezierCurveTo(L * 0.3, -w, -L * 0.3, -w, -L / 2, 0); return s; }
export function punterGeo(L = 7, w = 0.85, h = 0.5, hull = 0x3f5a3a, inside = 0x6e5236) {
  const g = new THREE.ExtrudeGeometry(lens(L, w), { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, -0.15, 0);
  const inner = new THREE.ShapeGeometry(lens(L * 0.92, w * 0.84), 10); inner.rotateX(-Math.PI / 2); inner.translate(0, h - 0.18, 0);
  const L2 = [{ geo: g, p: [0, 0, 0], c: hull }, { geo: inner, p: [0, 0, 0], c: inside }];
  for (const x of [-L * 0.28, 0, L * 0.28]) L2.push({ s: [0.14, 0.07, w * 1.5], p: [x, h - 0.15, 0], c: 0x8a6a4a });
  L2.push({ s: [L * 0.96, 0.08, 0.08], p: [0, h - 0.12, w * 0.92], c: 0x2a3a26 }, { s: [L * 0.96, 0.08, 0.08], p: [0, h - 0.12, -w * 0.92], c: 0x2a3a26 });
  return colorGeo(L2);
}
// white electric "whisper boat" with seats
export function whisperGeo(L = 5.5, w = 1.0) {
  const g = new THREE.ExtrudeGeometry(lens(L, w), { depth: 0.6, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, -0.2, 0);
  const inner = new THREE.ShapeGeometry(lens(L * 0.9, w * 0.82), 10); inner.rotateX(-Math.PI / 2); inner.translate(0, 0.36, 0);
  const L2 = [{ geo: g, p: [0, 0, 0], c: 0xf3f1ea }, { geo: inner, p: [0, 0, 0], c: 0x9a7a52 }, { s: [L * 0.9, 0.1, 0.1], p: [0, 0.38, w * 0.92], c: 0x2f6b8f }, { s: [L * 0.9, 0.1, 0.1], p: [0, 0.38, -w * 0.92], c: 0x2f6b8f }];
  for (const x of [-L * 0.2, L * 0.1]) L2.push({ s: [0.4, 0.3, w * 1.5], p: [x, 0.5, 0], c: 0x2f6b8f });
  L2.push({ s: [0.35, 0.35, 0.35], p: [-L * 0.47, 0.2, 0], c: 0x333333 });
  return colorGeo(L2);
}

// ---------- cow (Holstein), along local +x; legs swing via userData.legs ----------
export function cow(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const L = [{ s: [1.9, 0.95, 0.85], p: [0, 1.15, 0], c: 0xf4f1ea },
    { s: [0.7, 0.6, 0.88], p: [-0.3, 1.25, 0], c: 0x1e1e1e }, { s: [0.5, 0.5, 0.88], p: [0.55, 1.05, 0], c: 0x1e1e1e },
    { s: [0.55, 0.5, 0.5], p: [1.15, 1.4, 0], c: 0xf4f1ea }, { s: [0.3, 0.3, 0.52], p: [1.35, 1.28, 0], c: 0xe8a7a0 },
    { s: [0.25, 0.3, 0.52], p: [1.0, 1.55, 0], c: 0x1e1e1e },
    { s: [0.08, 0.22, 0.08], p: [1.05, 1.75, 0.2], c: 0xe8e0c8 }, { s: [0.08, 0.22, 0.08], p: [1.05, 1.75, -0.2], c: 0xe8e0c8 },
    { s: [0.12, 0.08, 0.22], p: [1.05, 1.55, 0.35], c: 0x1e1e1e }, { s: [0.12, 0.08, 0.22], p: [1.05, 1.55, -0.35], c: 0x1e1e1e },
    { s: [0.06, 0.6, 0.06], p: [-0.98, 1.0, 0], rz: 0.15, c: 0x1e1e1e }, { s: [0.3, 0.12, 0.3], p: [-0.1, 0.65, 0], c: 0xe8a7a0 }];
  colorMesh(g, L);
  const legs = [];
  for (const [x, z] of [[0.7, 0.3], [0.7, -0.3], [-0.7, 0.3], [-0.7, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.75, z); g.add(piv);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.18), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.85 })); m.position.y = -0.37; m.castShadow = true; piv.add(m);
    legs.push(piv);
  }
  g.userData.legs = legs; g.scale.setScalar(s); return g;
}

// ---------- horse (along +x) ----------
export function horse(parent) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [2.0, 0.9, 0.75], p: [0, 1.55, 0], c: 0x6b4428 }, { s: [0.5, 1.0, 0.45], p: [1.05, 2.1, 0], rz: -0.5, c: 0x6b4428 },
    { s: [0.8, 0.38, 0.38], p: [1.45, 2.55, 0], rz: -0.25, c: 0x6b4428 }, { s: [0.15, 0.7, 0.2], p: [0.95, 2.35, 0], rz: -0.5, c: 0x2a1a10 },
    { s: [0.1, 0.8, 0.12], p: [-1.05, 1.35, 0], rz: 0.25, c: 0x2a1a10 }, { s: [0.08, 0.16, 0.08], p: [1.3, 2.85, 0.12], c: 0x6b4428 }, { s: [0.08, 0.16, 0.08], p: [1.3, 2.85, -0.12], c: 0x6b4428 }]);
  const legs = [];
  for (const [x, z] of [[0.75, 0.25], [0.75, -0.25], [-0.75, 0.25], [-0.75, -0.25]]) {
    const piv = new THREE.Group(); piv.position.set(x, 1.2, z); g.add(piv);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 0.18), new THREE.MeshStandardMaterial({ color: 0x5a3820, roughness: 0.85 })); m.position.y = -0.6; m.castShadow = true; piv.add(m);
    legs.push(piv);
  }
  g.userData.legs = legs; return g;
}
// two-wheeled farm cart (along +x); wheels in userData.wheels
export function cart(parent) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [2.6, 0.15, 1.6], p: [0, 0.95, 0], c: 0x8a6440 }, { s: [2.6, 0.5, 0.1], p: [0, 1.25, 0.78], c: 0x9c7440 }, { s: [2.6, 0.5, 0.1], p: [0, 1.25, -0.78], c: 0x9c7440 },
    { s: [0.1, 0.5, 1.6], p: [-1.28, 1.25, 0], c: 0x9c7440 }, { s: [2.2, 0.08, 0.08], p: [2.3, 0.95, 0.5], c: 0x6e5138 }, { s: [2.2, 0.08, 0.08], p: [2.3, 0.95, -0.5], c: 0x6e5138 },
    { geo: new THREE.IcosahedronGeometry(0.8, 0), s: [1.3, 0.55, 0.85], p: [-0.1, 1.5, 0], c: 0xd9b86a }]);
  const wheels = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(0, 0.8, s * 0.95); g.add(w);
    colorMesh(w, [{ geo: new THREE.TorusGeometry(0.72, 0.07, 6, 16), p: [0, 0, 0], c: 0x4a3322 }, { s: [1.4, 0.08, 0.06], p: [0, 0, 0], c: 0x6e5138 }, { s: [0.08, 1.4, 0.06], p: [0, 0, 0], c: 0x6e5138 }, { s: [1.4, 0.08, 0.06], p: [0, 0, 0], rz: 0.785, c: 0x6e5138 }, { s: [1.4, 0.08, 0.06], p: [0, 0, 0], rz: -0.785, c: 0x6e5138 }, { geo: new THREE.CylinderGeometry(0.15, 0.15, 0.2, 8), p: [0, 0, 0], rx: Math.PI / 2, c: 0x3a2a1a }]);
    wheels.push(w);
  }
  g.userData.wheels = wheels; return g;
}
// wooden clog (toe along +x), open at the top
export function clogGeo() {
  const toe = new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  return colorGeo([
    { s: [1.6, 0.55, 0.85], p: [-0.25, 0.27, 0], c: 0xe8c068 },
    { geo: new THREE.SphereGeometry(0.5, 12, 8), s: [1.1, 0.62, 0.86], p: [0.55, 0.3, 0], c: 0xe8c068 },
    { geo: toe, s: [0.5, 0.5, 0.75], p: [0.95, 0.3, 0], rz: -Math.PI / 2, c: 0xe8c068 },
    { s: [1.15, 0.06, 0.62], p: [-0.45, 0.56, 0], c: 0x6e4e22 },
    { s: [0.08, 0.08, 0.9], p: [0.15, 0.4, 0], c: 0xc0392b },
  ]);
}

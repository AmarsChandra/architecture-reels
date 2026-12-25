// Thames Tunnel helpers. placeHud adapted from afsluitdijk/lib.js, bandGuard and colorMesh adapted from
// channel-tunnel/lib.js; textures, particle emitter, shield, ships and trains are new.
import * as THREE from 'three';

export function hash(i, j = 0) {
  let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- screen-pinned overlay (sx, sy in NDC, frac = share of frame height) ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.updateMatrixWorld();
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- keep world-placed sprites out of the caption band (NDC y in [-band, band]) ----------
export function bandGuard(camera, sprites, band = 0.2) {
  const f = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3(), wp = new THREE.Vector3();
  return () => {
    camera.updateMatrixWorld();
    camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    for (const s of sprites) {
      if (!s.visible) continue;
      s.updateMatrixWorld(); wp.setFromMatrixPosition(s.matrixWorld);
      v.copy(wp).sub(camera.position); const d = v.dot(f); if (d <= 0.5) continue;
      const half = d * tanH;
      const ws = new THREE.Vector3().setFromMatrixScale(s.matrixWorld);
      const y = v.dot(up) / half, cy = s.center.y, h = ws.y / half;
      const lo = y - cy * h, hi = y + (1 - cy) * h;
      if (hi < -band || lo > band) continue;
      const mid = (lo + hi) / 2;
      const dy = mid >= 0 ? (band + 0.02 - lo) : (-band - 0.02 - hi);
      s.position.add(up.clone().multiplyScalar(dy * half));
    }
  };
}

// ---------- merged, vertex-coloured boxes ----------
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    const g = (b.geo ? b.geo.clone() : new THREE.BoxGeometry(...b.s)).toNonIndexed();
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
    g.translate(...b.p);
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
export const vcMat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: 0, emissive: opts.emissive ?? 0, emissiveIntensity: opts.emissiveIntensity ?? 1, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
export function colorMesh(parent, list, material, shadow = true) {
  const m = new THREE.Mesh(colorGeo(list), material || vcMat()); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- canvas textures ----------
export function brickTex({ base = '#a85b3e', mortar = '#d9cbb4', rows = 8, cols = 4, seed = 3 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  const bh = 256 / rows, bw = 256 / cols;
  for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
    const x = k * bw + (r % 2) * bw / 2, h = hash(r * 31 + k, seed);
    const l = 0.8 + 0.4 * h; const col = new THREE.Color(base); col.multiplyScalar(l);
    g.fillStyle = '#' + col.getHexString(); g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
export function speckleTex({ base, specks = [], bands = [], seed = 1, size = 256 }) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (const b of bands) for (let k = 0; k < b.n; k++) { const y = r() * size; g.fillStyle = b.color; g.globalAlpha = b.alpha ?? 0.5; g.fillRect(0, y, size, b.h * (0.5 + r())); }
  g.globalAlpha = 1;
  for (const sp of specks) for (let k = 0; k < sp.n; k++) {
    const x = r() * size, y = r() * size, rx = sp.r0 + r() * (sp.r1 - sp.r0);
    g.fillStyle = sp.color; g.globalAlpha = sp.alpha ?? 1; g.beginPath(); g.ellipse(x, y, rx, rx * (sp.flat ?? 0.7), 0, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// box whose UVs are in world units / period on every face (so textures don't stretch)
export function worldBox(parent, [x0, y0, z0], [x1, y1, z1], material, period = 8) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const geo = new THREE.BoxGeometry(w, h, d);
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i) + (x0 + x1) / 2, Y = p.getY(i) + (y0 + y1) / 2, Z = p.getZ(i) + (z0 + z1) / 2;
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    if (ax > 0.5) uv.setXY(i, Z / period, Y / period); else if (ay > 0.5) uv.setXY(i, X / period, Z / period); else uv.setXY(i, X / period, Y / period);
  }
  const m = new THREE.Mesh(geo, material); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.receiveShadow = true; parent.add(m); return m;
}

// ---------- deterministic particle emitter (instanced boxes) ----------
// spawn(k) -> {p:[x,y,z], v:[vx,vy,vz]} for particle k; active on [t0,t1]; rate per second; life seconds; g gravity
export function emitter(parent, { n = 200, size = 0.25, color = 0x6b5038, opacity = 1, emissive = 0, geo } = {}) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.8, transparent: opacity < 1, opacity, emissive, emissiveIntensity: emissive ? 1 : 0 });
  const im = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(size, size, size), material, n);
  im.frustumCulled = false; im.castShadow = false; parent.add(im);
  const o = new THREE.Object3D();
  const bursts = [];
  im.userData.add = b => bursts.push(b);    // {t0,t1,rate,life,g,spawn}
  im.userData.update = t => {
    let c = 0;
    for (const b of bursts) {
      if (t < b.t0 || t > b.t1 + b.life) continue;
      const k0 = Math.max(0, Math.floor((t - b.life - b.t0) * b.rate)), k1 = Math.floor((Math.min(t, b.t1) - b.t0) * b.rate);
      for (let k = k0; k <= k1 && c < n; k++) {
        const ts = b.t0 + k / b.rate, age = t - ts; if (age < 0 || age > b.life) continue;
        const s = b.spawn(k), g = b.g ?? -9.8;
        let y = s.p[1] + s.v[1] * age + 0.5 * g * age * age;
        if (b.floor != null) y = Math.max(b.floor, y);
        o.position.set(s.p[0] + s.v[0] * age, y, s.p[2] + s.v[2] * age);
        o.rotation.set(age * 3 + k, age * 2, 0);
        const sc = (s.s ?? 1) * (b.shrink ? Math.max(0.05, 1 - age / b.life) : 1);
        o.scale.set(sc * (s.sx ?? 1), sc * (s.sy ?? 1), sc * (s.sz ?? 1)); o.updateMatrix(); im.setMatrixAt(c++, o.matrix);
      }
    }
    im.count = c; im.instanceMatrix.needsUpdate = true; im.visible = c > 0;
  };
  return im;
}

// ---------- props ----------
// tall ship along local +x (bow at +x). waterline y=0
export function sailShip(parent, { L = 22, hull = 0x4a3426, sail = 0xf3ead6, stripe = 0xd9b45a, masts = 3 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const list = [];
  list.push({ s: [L, 2.2, 5], p: [0, -0.5, 0], c: hull });
  list.push({ s: [L * 0.85, 1.6, 4.6], p: [-L * 0.04, 1.3, 0], c: hull });
  list.push({ s: [L * 0.85 + 0.05, 0.35, 4.65], p: [-L * 0.04, 1.4, 0], c: stripe });
  list.push({ s: [3.2, 2.6, 3.2], p: [L / 2 - 0.4, 0.2, 0], c: hull, ry: Math.PI / 4 });
  list.push({ s: [4, 1.4, 4.4], p: [-L / 2 + 2.4, 2.6, 0], c: 0x5b4030 });
  list.push({ s: [7, 0.25, 0.25], p: [L / 2 + 3, 2.6, 0], c: 0x3b2b20, rz: 0.25 });
  for (let k = 0; k < masts; k++) {
    const x = (k - (masts - 1) / 2) * L * 0.27, H = k === 1 || masts === 1 ? 17 : 14;
    list.push({ s: [0.35, H, 0.35], p: [x, 2 + H / 2, 0], c: 0x3b2b20 });
    for (let j = 0; j < 3; j++) {
      const y = 5 + j * (H - 5) / 3.1, w = 5.2 - j * 1.1;
      list.push({ s: [0.15, (H - 5) / 3.4, w], p: [x + 0.25, y + (H - 5) / 6.5, 0], c: sail });
      list.push({ s: [0.2, 0.2, w + 0.6], p: [x + 0.3, y + (H - 5) / 3.3, 0], c: 0x3b2b20 });
    }
  }
  colorMesh(g, list);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.6, 5.5), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.7, depthWrite: false }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-L * 0.6, 0.06, 0); g.add(wake);
  return g;
}
export function rowBoat(parent, color = 0x7a5236) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [5, 0.9, 1.8], p: [0, 0.1, 0], c: color }, { s: [1.2, 0.9, 1.2], p: [2.5, 0.1, 0], c: color, ry: Math.PI / 4 }, { s: [4.2, 0.2, 1.4], p: [0, 0.5, 0], c: 0xb08a62 }]);
  return g;
}

// Steam locomotive + carriages along +x, rails at y=0. Returns group, userData.funnel = world point of chimney
export function steamTrain(parent, cars = 4) {
  const g = new THREE.Group(); parent.add(g);
  const list = [];
  list.push({ s: [8, 0.8, 2.2], p: [0, 0.8, 0], c: 0x2a2a2a });
  list.push({ geo: new THREE.CylinderGeometry(1.0, 1.0, 5.4, 12), p: [0.9, 2.1, 0], c: 0x1f3a2c, rz: Math.PI / 2 });
  list.push({ s: [2.4, 2.6, 2.4], p: [-2.6, 2.4, 0], c: 0x1f3a2c });
  list.push({ s: [2.6, 0.3, 2.6], p: [-2.6, 3.8, 0], c: 0x222222 });
  list.push({ geo: new THREE.CylinderGeometry(0.35, 0.45, 1.6, 8), p: [2.9, 3.4, 0], c: 0x222222 });
  list.push({ s: [0.3, 0.6, 2.4], p: [4.1, 0.9, 0], c: 0xb8322a });
  for (const x of [-2.4, 0, 2.4]) for (const z of [-1.15, 1.15]) list.push({ geo: new THREE.CylinderGeometry(0.75, 0.75, 0.2, 12), p: [x, 0.75, z], c: 0xb8322a, rx: Math.PI / 2 });
  for (let k = 0; k < cars; k++) {
    const x = -9.5 - k * 9.2;
    list.push({ s: [8.6, 2.6, 2.6], p: [x, 2.0, 0], c: 0x7a2e26 });
    list.push({ s: [8.7, 0.7, 2.65], p: [x, 2.4, 0], c: 0xe8d9a8 });
    list.push({ s: [8.8, 0.3, 2.8], p: [x, 3.45, 0], c: 0x333333 });
    list.push({ s: [8.2, 0.5, 2.2], p: [x, 0.5, 0], c: 0x2a2a2a });
  }
  colorMesh(g, list);
  g.userData.funnel = new THREE.Vector3(2.9, 4.3, 0);
  return g;
}
export function modernTrain(parent, cars = 4) {
  const g = new THREE.Group(); parent.add(g);
  const list = [];
  for (let k = 0; k < cars; k++) {
    const x = -k * 10.4;
    list.push({ s: [10, 2.8, 2.7], p: [x, 2.1, 0], c: 0xf2f2ee });
    list.push({ s: [10.05, 0.7, 2.75], p: [x, 2.55, 0], c: 0x2a3138 });
    list.push({ s: [10.05, 0.35, 2.75], p: [x, 1.2, 0], c: 0xee7623 });
    list.push({ s: [9.4, 0.5, 2.2], p: [x, 0.5, 0], c: 0x333333 });
    for (const dx of [-2.6, 2.6]) list.push({ s: [1.2, 1.9, 2.76], p: [x + dx, 1.95, 0], c: 0xee7623 });
  }
  list.push({ s: [1.4, 2.4, 2.6], p: [5.6, 1.9, 0], c: 0xee7623 });
  list.push({ s: [0.6, 0.9, 2.3], p: [6.1, 2.6, 0], c: 0x1d2227 });
  colorMesh(g, list, vcMat({ roughness: 0.5 }));
  return g;
}

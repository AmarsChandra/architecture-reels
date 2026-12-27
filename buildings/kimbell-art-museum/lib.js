// Kimbell Art Museum helpers: cycloid shell geometry, walls, reflectors, frames, camera wrappers.
// World: 1 unit = 1 m. Vaults run along z; vaults sit side by side along x.
import * as THREE from 'three';

// ---------- follow-camera shots (copied from teshima-art-museum/lib.js) ----------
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
      const yc = wp.clone().sub(cam.position).dot(u) / (d * tanH);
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

// set an existing kit.rod mesh between two points
export function setRod(m, A, B) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), len = Math.max(1e-3, d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, len, 1); m.userData.len = len;
}

// instanced helper: list of {p:[x,y,z], s:[sx,sy,sz], r?:ry}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const o = new THREE.Object3D();
  list.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(0, it.r || 0, 0); o.scale.set(...(it.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- vault geometry ----------
export const W = 6.6;                 // shell span between edge beams
export const CH = 0.7;                // channel between vaults
export const PITCH = W + CH;
export const YS = 3.9;                // springing line (top of the edge beams)
export const RC = W / (2 * Math.PI);  // rolling-circle radius of the cycloid (rise = 2 RC = 2.1 m)
export const L = 30;                  // vault length
export const TH = 0.2;                // shell thickness
export const SLIT = 0.45;             // half-width of the crown slit
export const cyc = t => [RC * (t - Math.sin(t)) - W / 2, YS + RC * (1 - Math.cos(t))];
// parameter t where the cycloid reaches local x (x in [-W/2, 0])
export function tAt(x) { let lo = 0, hi = Math.PI; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (cyc(m)[0] < x) lo = m; else hi = m; } return (lo + hi) / 2; }
export const T_SLIT = tAt(-SLIT);
// crown y of the outer surface at local x
export const yAt = x => cyc(tAt(-Math.abs(x)))[1];

// band shape between t0 and t1 (outer = cycloid, inner = offset by thickness along the normal)
export function bandShape(t0, t1, th = TH, n = 22, inset = 0) {
  const pts = [], inn = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * i / n, [x, y] = cyc(t);
    const dx = RC * (1 - Math.cos(t)), dy = RC * Math.sin(t), len = Math.hypot(dx, dy) || 1;
    const nx = dy / len, ny = -dx / len;                // inward normal (points down/in)
    pts.push([x + nx * inset, y + ny * inset]); inn.push([x + nx * (inset + th), y + ny * (inset + th)]);
  }
  // at the springing the tangent is vertical: keep the base flat
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p);
  for (const p of inn.reverse()) s.lineTo(...p); s.closePath(); return s;
}
export function extrude(shapes, depth) { const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -depth / 2); g.computeVertexNormals(); return g; }
// two shell halves (with the slit), the crown cap (closes the slit), inner glow skin
export const halvesGeo = (len = L) => extrude([bandShape(0, T_SLIT), bandShape(2 * Math.PI - T_SLIT, 2 * Math.PI)], len);
export const capGeo = len => extrude([bandShape(T_SLIT - 0.02, 2 * Math.PI - T_SLIT + 0.02, TH, 8)], len);
export const skinGeo = (len = L) => extrude([bandShape(0.02, T_SLIT, 0.01, 22, TH + 0.005), bandShape(2 * Math.PI - T_SLIT, 2 * Math.PI - 0.02, 0.01, 22, TH + 0.005)], len);
// semicircle band of the same span (ghost comparison)
export function semiShape(th = 0.25) {
  const s = new THREE.Shape(), R = W / 2, n = 32;
  for (let i = 0; i <= n; i++) { const a = Math.PI - Math.PI * i / n; const p = [Math.cos(a) * R, YS + Math.sin(a) * R]; i ? s.lineTo(...p) : s.moveTo(...p); }
  for (let i = n; i >= 0; i--) { const a = Math.PI - Math.PI * i / n; s.lineTo(Math.cos(a) * (R - th), YS + Math.sin(a) * (R - th)); }
  s.closePath(); return s;
}
// cycloid end wall: fills the vault end from the floor up to `gap` under the soffit
export function endWallShape(gap = 0.45, wx = W / 2 + CH / 2) {
  const s = new THREE.Shape(); s.moveTo(-wx, 0); s.lineTo(wx, 0); s.lineTo(wx, YS - 0.45 - 0.25);
  s.lineTo(W / 2, YS - 0.45 - 0.25);
  const n = 40; for (let i = n; i >= 0; i--) { const t = 2 * Math.PI * i / n, [x, y] = cyc(t); s.lineTo(x * 0.985, Math.max(YS - 0.7, y - TH - gap)); }
  s.lineTo(-wx, YS - 0.45 - 0.25); s.closePath(); return s;
}
// glass lunette strip: between end-wall top and the soffit
export function lunetteShape(gap = 0.45) {
  const s = new THREE.Shape(), n = 40, pts = [];
  for (let i = 0; i <= n; i++) { const t = 2 * Math.PI * i / n, [x, y] = cyc(t); pts.push([x * 0.985, Math.max(YS - 0.7, y - TH - gap), y - TH]); }
  s.moveTo(pts[0][0], pts[0][1]); for (const p of pts) s.lineTo(p[0], p[1]);
  for (const p of pts.reverse()) s.lineTo(p[0], Math.max(p[1], p[2] - 0.02)); s.closePath(); return s;
}
// curved reflector: centre rises into the slit, wings droop outward
export const REF_Y = 5.72;
export function reflectorGeo(len) {
  const s = new THREE.Shape(), n = 24, hw = 1.55, pts = [];
  for (let i = 0; i <= n; i++) { const x = -hw + 2 * hw * i / n, k = Math.abs(x) / hw; pts.push([x, REF_Y - 0.55 * Math.pow(k, 1.6)]); }
  s.moveTo(...pts[0]); for (const p of pts) s.lineTo(...p); for (const p of pts.reverse()) s.lineTo(p[0], p[1] - 0.04); s.closePath();
  const g = extrude([s], len);
  // planar UVs (u across, v along) for the dot texture
  const p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) uv.push((p.getX(i) + hw) / (2 * hw), p.getZ(i) / len + 0.5);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
export function dotsTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e6eaee'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#9aa3ab';
  for (let y = 4; y < 256; y += 9) for (let x = 4; x < 256; x += 9) { const u = x / 256; if (Math.abs(u - 0.5) < 0.12) continue; g.beginPath(); g.arc(x + ((y / 9) % 2) * 4, y, 2.2, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8); return t;
}

// ---------- art (abstract only) ----------
const ART = [[0xd9483b, 0xf2c14e, 0x2f5d8a], [0x2f8a6a, 0xe9e2d4, 0x1d2b3a], [0xf08a4b, 0x6c4f9e, 0xf3e6c8], [0x3a6fb0, 0xd94f6a, 0xf2d06b], [0x9bc46b, 0x274060, 0xe8b04a]];
// framed abstract panel facing +z, centred at its middle. returns {g, mats}
export function artwork(kit, parent, w, h, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [w + 0.2, h + 0.2, 0.08], 0xb08d4f, [0, -(h + 0.2) / 2, 0]);
  const pal = ART[seed % ART.length], mats = [];
  const bg = new THREE.MeshStandardMaterial({ color: pal[2], roughness: 0.9 }); mats.push(bg);
  const m0 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bg); m0.position.z = 0.045; g.add(m0);
  const shapes = seed % 2 ? [[-0.2, 0.1, 0.45, 0.55], [0.22, -0.18, 0.4, 0.3]] : [[0, 0.15, 0.7, 0.25], [-0.15, -0.2, 0.3, 0.35]];
  shapes.forEach(([x, y, sw, sh], k) => {
    const m = new THREE.MeshStandardMaterial({ color: pal[k], roughness: 0.9 }); mats.push(m);
    const q = new THREE.Mesh(seed % 3 === 2 && k === 0 ? new THREE.CircleGeometry(Math.min(sw * w, sh * h) / 2, 20) : new THREE.PlaneGeometry(sw * w, sh * h), m);
    q.position.set(x * w, y * h, 0.05 + k * 0.003); g.add(q);
  });
  mats.forEach(m => (m.userData.c0 = m.color.clone()));
  return { g, mats };
}
// wooden easel with a canvas
export function easel(kit, parent, [x, z], rotY, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  const wood = 0x8a6a4a;
  for (const s of [-1, 1]) { const r = kit.rod(g, [s * 0.55, 0, 0.25], [s * 0.12, 2.3, 0], 0.04, wood); r.castShadow = true; }
  kit.rod(g, [0, 0, -0.6], [0, 2.2, -0.05], 0.04, wood);
  kit.box(g, [1.3, 0.06, 0.12], wood, [0, 0.95, 0.12]);
  const a = artwork(kit, g, 1.1, 1.3, seed); a.g.position.set(0, 1.7, 0.12); a.g.rotation.x = -0.1;
  return { g, mats: a.mats };
}

// soft round sun disc (not an overlay)
export function sunSprite(size = 60) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.28, 'rgba(255,244,190,1)'); gr.addColorStop(0.42, 'rgba(255,214,120,0.55)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); return s;
}
// additive light shaft material
export const beamMat = (color = 0xfff0a0, opacity = 0.25) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });

// ---------- procedural textures (fine detail so camera moves register as motion) ----------
const _h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// speckle noise; repeat = [u, v]
export function speckTex(base, dark, light, repeat = [1, 1], n = 900, size = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) { g.fillStyle = _h(i, 1) > 0.5 ? dark : light; const s = 1 + _h(i, 2) * size; g.fillRect(_h(i, 3) * 256, _h(i, 4) * 256, s, s); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4; return t;
}
// panel grid: lines every tile (u) and every tile (v), light noise; repeat = [u, v]
export function gridTex(base, line, repeat = [1, 1], { lw = 6, speck = 0.0, holes = false, planks = false } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (planks) for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(0,0,0,${0.03 + 0.07 * _h(k, 9)})`; g.fillRect(0, k * 32, 256, 32); g.fillStyle = line; g.fillRect(0, k * 32, 256, 2); g.fillRect(((k * 97) % 256), k * 32, 2, 32); }
  else { g.fillStyle = line; g.fillRect(0, 0, lw, 256); g.fillRect(0, 0, 256, lw); }
  if (holes) { g.fillStyle = line; for (const x of [64, 192]) for (const y of [64, 192]) { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); } }
  for (let i = 0; i < 1400 * speck; i++) { g.fillStyle = _h(i, 5) > 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.12)'; g.fillRect(_h(i, 6) * 256, _h(i, 7) * 256, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4; return t;
}

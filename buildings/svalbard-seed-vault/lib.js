// Svalbard Global Seed Vault helpers: follow shots, HUD labels, caption-band guard, instanced boxes,
// the extruded permafrost mountain (two halves so it can be cut open), houses, a plane, falling snow.
import * as THREE from 'three';

export const clamp01 = x => Math.min(1, Math.max(0, x));
export const smooth = k => k * k * (3 - 2 * k);

// ---------- follow shots: fn(t,u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp01((t - s.t0) / (t1 - s.t0));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- text sprite whose text can change (counters)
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

// keep a world-anchored sprite (bubble) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.9 * half, fitsDn = bot + dyDn > -0.9 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

export function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// ---------- the mountain: a profile (world z, y) extruded along x from x0 to x1.
// disp(x, y, z) -> new y (noise / end taper). Cap at x1 faces +x (the cut face when the other half is removed).
export function mountainHalf(profile, x0, x1, steps, capMat, sideMat, disp) {
  const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(-z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, steps, bevelEnabled: false, curveSegments: 1 });
  geo.rotateY(Math.PI / 2);                      // (sx, sy, d) -> (d, sy, -sx) = (x, y, z)
  geo.translate(x0, 0, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, disp(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, [capMat, sideMat]); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// colourful Longyearbyen-style house with a pitched roof
const roofGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 3); g.rotateZ(Math.PI / 2); return g; })();
export function house(kit, parent, [x, z], w, d, h, wallC, roofC, rotY = 0, y0 = 0.5) {
  const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], wallC, [0, 0, 0]);
  const sz = d * 0.3, r = new THREE.Mesh(roofGeo, kit.mat(roofC)); r.scale.set(w + 0.6, (d / 2 + 0.3) / 0.866, sz);
  r.rotation.x = -Math.PI / 2; r.position.y = h + 0.5 * sz; r.castShadow = true; g.add(r);
  for (let k = -1; k <= 1; k += 2) kit.box(g, [1.0, 1.1, 0.1], 0x3a4b5c, [k * w * 0.25, h * 0.45, d / 2 + 0.03]);
  return g;
}

// small passenger plane (nose toward +x)
export function airplane(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.2, 22, 10), kit.mat(0xf4f4f4)); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), kit.mat(0xf4f4f4)); nose.position.x = 11; nose.scale.set(1.6, 1, 1); g.add(nose);
  kit.box(g, [4, 0.3, 24], 0xd8dde3, [0, -0.3, 0], { center: true });
  kit.box(g, [3, 4, 0.3], 0xe0453a, [-10, 1.5, 0], { center: true });
  kit.box(g, [2.5, 0.3, 8], 0xd8dde3, [-10, 0.6, 0], { center: true });
  kit.box(g, [22, 0.5, 2.9], 0x2f69b3, [0, 0.2, 0], { center: true });
  g.scale.setScalar(s); return g;
}

// falling snow around a point (Points); call .update(t, camPos)
export function snowfall(scene, n = 1800, R = 46, size = 0.32) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  let r = 9; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { seed[i * 4] = rnd(); seed[i * 4 + 1] = rnd(); seed[i * 4 + 2] = rnd(); seed[i * 4 + 3] = 0.6 + rnd() * 0.8; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size, transparent: true, opacity: 0.95, depthWrite: false }));
  m.frustumCulled = false; scene.add(m);
  const W = 2 * R, wrap = (v, c) => c - R + ((((v - (c - R)) % W) + W) % W);
  m.userData.update = (t, c, wind = 3) => {
    for (let i = 0; i < n; i++) {
      const sp = seed[i * 4 + 3];
      pos[i * 3] = wrap(seed[i * 4] * W + t * wind * sp + Math.sin(t * 1.3 + i) * 0.6, c.x);
      pos[i * 3 + 1] = wrap(seed[i * 4 + 1] * W - t * 4.5 * sp, c.y);
      pos[i * 3 + 2] = wrap(seed[i * 4 + 2] * W + Math.cos(t * 1.1 + i) * 0.6, c.z);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return m;
}

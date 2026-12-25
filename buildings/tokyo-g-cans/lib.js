// G-Cans helpers: instanced boxes, follow shots + camera-locked HUD overlays, live text sprite
// (pattern copied from derinkuyu/lib.js), flowing-water textures, half-pipes, suburb house, rain.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d]}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays locked to the camera).
export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam, i);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame (+oy = up)
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// text sprite whose text can change per frame
export function liveLabel(parent, worldH = 1, { color = '#ffffff', stroke = 'rgba(0,0,0,0.6)', maxChars = 12 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// scrolling streak texture for flowing water
export function streakTex(seed = 1, { base = '#3f93c4', streak = 'rgba(235,248,255,0.75)', n = 70, w = 128, h = 256, len = 40, horiz = false } = {}) {
  const c = document.createElement('canvas'); c.width = horiz ? h : w; c.height = horiz ? w : h;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, l = len * (0.4 + r()), th = 1.5 + r() * 3.5;
    g.fillStyle = i % 3 ? streak : 'rgba(20,70,110,0.45)';
    if (horiz) { g.fillRect(y, x, l, th); if (y + l > h) g.fillRect(y - h, x, l, th); }
    else { g.fillRect(x, y, th, l); if (y + l > h) g.fillRect(x, y - h, th, l); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function waterMat(tex, opts = {}) {
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.05, transparent: !!opts.opacity, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide, emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.ei ?? 1, emissiveMap: opts.emissive ? tex : null });
}

// half cylinder (the back half, z < 0 of its own centre). axis 'y' (silo) or 'x' (tunnel)
export function halfPipe(parent, r, len, material, axis = 'y', front = false) {
  const geo = new THREE.CylinderGeometry(r, r, len, 40, 1, true, front ? -Math.PI / 2 : Math.PI / 2, Math.PI);
  const m = new THREE.Mesh(geo, material); m.receiveShadow = true; m.castShadow = false;
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  parent.add(m); return m;
}

// Japanese suburb house: box + gable roof prism
const roofGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI / 6); return g; })();
export function house(kit, parent, [x, z], w, d, h, wallC, roofC, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], wallC, [0, 0, 0]);
  const r = new THREE.Mesh(roofGeo, kit.mat(roofC)); r.scale.set(w + 0.6, d * 0.62, d * 0.62); r.position.y = h + d * 0.28; r.castShadow = r.receiveShadow = true; g.add(r);
  kit.box(g, [0.9, 1.8, 0.1], 0x5a4636, [w * 0.25, 0, d / 2 + 0.03]);
  kit.box(g, [1.2, 0.9, 0.1], 0x3d5266, [-w * 0.2, h * 0.5, d / 2 + 0.03]);
  return g;
}

// person with umbrella
export function umbrellaPerson(kit, parent, [x, y, z], color) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.person(g, [0, 0, 0], 1);
  const u = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.35, 8), kit.mat(color)); u.position.y = 2.15; u.castShadow = true; g.add(u);
  kit.box(g, [0.04, 0.6, 0.04], 0x222222, [0.0, 1.6, 0]);
  return g;
}

// rain: instanced streaks wrapped in a volume around the camera (world-fixed, so they parallax)
export function rain(parent, n = 1400, seed = 9) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.8, 0.05), new THREE.MeshBasicMaterial({ color: 0xdde8f2, transparent: true, opacity: 0.55, fog: false }), n);
  m.frustumCulled = false; parent.add(m);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const base = []; for (let i = 0; i < n; i++) base.push([r(), r(), r(), 0.8 + r() * 0.4]);
  const d = new THREE.Object3D(), W = 70, H = 40;
  const wrap = (v, c, w) => c - w / 2 + ((((v - c + w / 2) % w) + w) % w);
  m.userData.update = (t, cam) => {
    for (let i = 0; i < n; i++) {
      const b = base[i];
      const x = wrap(b[0] * 997 + t * 4, cam.position.x, W), z = wrap(b[2] * 991, cam.position.z, W), y = wrap(b[1] * 1000 - t * 38 * b[3], cam.position.y, H);
      d.position.set(x, y, z); d.rotation.set(0, 0, 0.1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

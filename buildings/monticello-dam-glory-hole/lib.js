// Monticello Dam glory hole helpers. withFollow, instBoxes, truckTrailer, crowdInst, liveLabel and overlayGuard copied from earlier project helpers.
import * as THREE from 'three';

// ---------- follow shots (copied pattern from copenhill/lib.js) + post-camera hooks ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.after = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.after.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color} ----------
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, new THREE.Color(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}


// ---------- truck + lowbed trailer (front along +x). Trailer deck top at y≈1.3, deck centre at x=-9 ----------
export function truckTrailer(kit, color = 0x2f6fb3) {
  const g = new THREE.Group();
  kit.box(g, [3.2, 3.2, 2.6], color, [3.2, 0.9, 0]);
  kit.box(g, [0.2, 1.2, 2.2], 0x2d3a46, [4.85, 2.6, 0]);
  kit.box(g, [6, 0.8, 2.4], 0x333333, [1.5, 0.6, 0]);
  kit.box(g, [16, 0.5, 3.0], 0x555b61, [-9, 0.8, 0]);
  const geo = new THREE.CylinderGeometry(0.55, 0.55, 0.5, 10); geo.rotateX(Math.PI / 2);
  const w = [];
  for (const x of [3.6, 0.6, -0.6, -13, -14.2, -15.4]) for (const z of [1.2, -1.2]) w.push({ p: [x, 0.55, z], s: [1, 1, 1] });
  instBoxes(g, kit.mat(0x1d1d1f), w, true, geo);
  kit.box(g, [0.5, 0.5, 2.8], 0xffc94a, [4.85, 0.6, 0], { emissive: 0xffa400, emissiveIntensity: 0.6 });
  return g;
}

// ---------- instanced crowd: people you can move each frame ----------
export function crowdInst(parent, kit, n, color = 0x161616) {
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 1.25, 7), kit.mat(color), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), kit.mat(color), n);
  body.castShadow = head.castShadow = true; parent.add(body, head);
  const d = new THREE.Object3D();
  return {
    body, head, n,
    set(i, x, y, z, s = 1) {
      if (s <= 0) { d.scale.setScalar(0); d.position.set(0, -50, 0); d.updateMatrix(); body.setMatrixAt(i, d.matrix); head.setMatrixAt(i, d.matrix); return; }
      d.rotation.set(0, 0, 0); d.scale.setScalar(s); d.position.set(x, y + 0.63 * s, z); d.updateMatrix(); body.setMatrixAt(i, d.matrix);
      d.position.set(x, y + 1.5 * s, z); d.updateMatrix(); head.setMatrixAt(i, d.matrix);
    },
    done() { body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true; },
  };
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

// ---------- overlay guard: keep labels/bubbles out of the caption band (42–58% of height) and off each other ----------
// Each guarded sprite has userData.anchor (world Vector3). HUD sprites have userData.hud = [ndcX, ndcY, dist].
export function overlayGuard(camera, sprites, { band = 0.16, margin = 0.035 } = {}) {
  const r = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3(), v = new THREE.Vector3();
  return () => {
    r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const placed = [];
    for (const s of sprites) {
      if (!s.visible) continue;
      if (s.userData.hud) {
        const [nx, ny, D] = s.userData.hud, half = D * tanH;
        s.position.copy(camera.position).addScaledVector(f, D).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
        const hh = s.scale.y / half, ww = s.scale.x / half;
        placed.push({ x0: nx - ww / 2, x1: nx + ww / 2, y0: ny - hh / 2, y1: ny + hh / 2 });
        continue;
      }
      const a = s.userData.anchor; if (!a) continue;
      s.position.copy(a);
      if (s.parent) s.parent.updateMatrixWorld();
      const wp = s.getWorldPosition(new THREE.Vector3());
      v.copy(wp).sub(camera.position); const d = v.dot(f); if (d <= camera.near) continue;
      const half = d * tanH, k = 1 / half;
      const xc = v.dot(r) * k, yc = v.dot(u) * k, w = s.scale.x * k, h = s.scale.y * k, cx = s.center.x, cy = s.center.y;
      let x0 = xc - cx * w, x1 = xc + (1 - cx) * w, y0 = yc - cy * h, y1 = yc + (1 - cy) * h;
      let dy = 0;
      const hits = (a0, a1) => a1 > -band - margin && a0 < band + margin;
      if (hits(y0 + dy, y1 + dy)) {
        const up = band + margin - y0, dn = -band - margin - y1;
        dy = (yc >= 0 && y1 + up < 0.95) || y0 + dn < -0.95 ? up : dn;
      }
      // avoid earlier overlays (push in the same direction, or up by default)
      for (let it = 0; it < 4; it++) {
        const o = placed.find(p => x1 > p.x0 && x0 < p.x1 && y1 + dy > p.y0 - 0.02 && y0 + dy < p.y1 + 0.02);
        if (!o) break;
        const goUp = (y0 + y1) / 2 + dy >= (o.y0 + o.y1) / 2;
        dy = goUp ? o.y1 + 0.03 - y0 : o.y0 - 0.03 - y1;
        if (hits(y0 + dy, y1 + dy)) dy = goUp ? band + margin - y0 : -band - margin - y1;
      }
      if (dy) { const off = u.clone().multiplyScalar(dy * half); const w2 = wp.add(off); if (s.parent) s.parent.worldToLocal(w2); s.position.copy(w2); }
      placed.push({ x0, x1, y0: y0 + dy, y1: y1 + dy });
    }
  };
}


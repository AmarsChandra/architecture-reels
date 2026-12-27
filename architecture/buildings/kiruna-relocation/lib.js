// Kiruna relocation helpers: instancing, gable roofs, wooden houses, the church, SPMT trains, trucks,
// instanced crowds, snow, follow shots, a live text label, and a caption-band guard for overlays.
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

// unit gable prism: length 1 along x, base width 1 along z at y=0, ridge at y=1
export function gableGeo() {
  const A = [-0.5, 0, -0.5], B = [-0.5, 0, 0.5], C = [-0.5, 1, 0], D = [0.5, 0, -0.5], E = [0.5, 0, 0.5], F = [0.5, 1, 0];
  const tri = (...v) => v.flat();
  const pos = [
    ...tri(A, B, C), ...tri(D, F, E),               // gable ends
    ...tri(B, E, F), ...tri(B, F, C),               // +z slope
    ...tri(A, C, F), ...tri(A, F, D),               // -z slope
    ...tri(A, D, E), ...tri(A, E, B),               // bottom
  ];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export const GABLE = gableGeo();

// ---------- a wooden house as a Group (for houses that move/tilt) ----------
export function woodenHouse(kit, { w = 12, d = 8, h = 6, wall = 0xb2412f, roof = 0x3d3f45, trim = 0xf6f1e6, chimney = true } = {}) {
  const g = new THREE.Group();
  kit.box(g, [w, h, d], wall, [0, 0, 0]);
  kit.box(g, [w + 0.3, 0.4, d + 0.3], trim, [0, h - 0.2, 0]);
  kit.box(g, [w + 0.2, 0.5, d + 0.2], 0x8a8f96, [0, 0, 0]);       // plinth
  const gw = new THREE.Mesh(GABLE, kit.mat(wall)); gw.scale.set(w, h * 0.6, d); gw.position.y = h; gw.castShadow = gw.receiveShadow = true; g.add(gw);
  const pitch = Math.atan2(h * 0.6, d / 2), sl = Math.hypot(h * 0.6, d / 2) + 0.6;
  for (const s of [1, -1]) {
    const r = kit.box(g, [w + 1.2, 0.35, sl], roof, [0, 0, 0], { center: true });
    r.rotation.x = s * pitch; r.position.set(0, h + h * 0.3 + 0.15, s * d / 4 + s * 0.05);
  }
  // windows with white frames on both long faces
  const nw = Math.max(2, Math.round(w / 3.2));
  for (const s of [1, -1]) for (let k = 0; k < nw; k++) for (const y of h > 5 ? [1.4, h * 0.62] : [1.4]) {
    const x = -w / 2 + (k + 0.5) * w / nw;
    kit.box(g, [1.6, 1.9, 0.12], trim, [x, y, s * (d / 2 + 0.04)]);
    kit.box(g, [1.1, 1.4, 0.16], 0x33475a, [x, y + 0.25, s * (d / 2 + 0.06)], { roughness: 0.3 });
  }
  kit.box(g, [0.35, h, 0.35], trim, [w / 2 - 0.1, 0, d / 2 - 0.1]); kit.box(g, [0.35, h, 0.35], trim, [-w / 2 + 0.1, 0, d / 2 - 0.1]);
  kit.box(g, [1.6, 2.6, 0.2], 0x5a3a28, [0, 0.4, d / 2 + 0.05]);
  if (chimney) { const c = kit.box(g, [1.0, 2.6, 1.0], 0x7c5a48, [w * 0.25, h + h * 0.3, -d * 0.12]); g.userData.chimneyTop = new THREE.Vector3(w * 0.25, h + h * 0.3 + 2.6, -d * 0.12); g.userData.chimney = c; }
  g.userData.roofTop = h + h * 0.6;
  return g;
}

// ---------- the church: cross plan, two steep crossing gables, lantern + spire. ~40 x 40 x 37 m ----------
export function church(kit) {
  const g = new THREE.Group();
  const WALL = 0x9c3526, ROOF = 0x5b2a22, TRIM = 0xf4ecdc, L = 40, W = 22, HW = 5, HR = 25;
  const pitch = Math.atan2(HR, W / 2), sl = Math.hypot(HR, W / 2) + 1.2;
  for (const ry of [0, Math.PI / 2]) {
    const wing = new THREE.Group(); wing.rotation.y = ry; g.add(wing);
    kit.box(wing, [L, HW, W], WALL, [0, 0, 0]);
    kit.box(wing, [L + 0.4, 0.6, W + 0.4], 0x6d6a66, [0, 0, 0]);
    const gw = new THREE.Mesh(GABLE, kit.mat(WALL)); gw.scale.set(L, HR, W); gw.position.y = HW; gw.castShadow = gw.receiveShadow = true; wing.add(gw);
    for (const s of [1, -1]) {
      const r = kit.box(wing, [L + 2, 0.6, sl], ROOF, [0, 0, 0], { center: true });
      r.rotation.x = s * pitch; r.position.set(0, HW + HR / 2 + 0.3, s * (W / 4 + 0.1));
      // shingle battens: thin strips along the slope for texture
      for (let k = 1; k < 7; k++) {
        const f = k / 7, y = HW + HR * (1 - f) + 0.55, z = s * (W / 2) * f;
        const b = kit.box(wing, [L + 2, 0.25, 0.35], 0x46201a, [0, y, z + s * 0.25], { center: true }); b.rotation.x = s * pitch;
      }
      // windows on the low walls
      for (let k = 0; k < 7; k++) { const x = -L / 2 + 3 + k * (L - 6) / 6; if (Math.abs(x) < W / 2 + 1) continue;
        kit.box(wing, [1.6, 2.6, 0.15], TRIM, [x, 1.2, s * (W / 2 + 0.05)]); kit.box(wing, [1.1, 2.1, 0.2], 0x2f3e4e, [x, 1.45, s * (W / 2 + 0.08)]); }
    }
    // gable end decoration: tall window + trim lines
    for (const e of [1, -1]) {
      kit.box(wing, [0.2, 9, 3], TRIM, [e * (L / 2 + 0.05), HW + 2, 0]);
      kit.box(wing, [0.25, 8, 2.2], 0x2f3e4e, [e * (L / 2 + 0.08), HW + 2.4, 0]);
      for (let k = 0; k < 6; k++) for (const sz of [-1, 1]) { const z = sz * (W / 2 - 2 - k * 1.6); if (Math.abs(z) < 2) continue;
        kit.box(wing, [0.15, HR * (1 - Math.abs(z) / (W / 2)) * 0.92, 0.25], 0x7e2b1f, [e * (L / 2 + 0.04), HW, z]); }
    }
  }
  // porch
  kit.box(g, [6, 5, 5], WALL, [0, 0, 22]); const pr = new THREE.Mesh(GABLE, kit.mat(ROOF)); pr.rotation.y = Math.PI / 2; pr.scale.set(6, 3.5, 7); pr.position.set(0, 5, 22); pr.castShadow = true; g.add(pr);
  kit.box(g, [2.4, 3.6, 0.3], 0x4a2c1e, [0, 0, 24.6]);
  // lantern + spire
  kit.box(g, [7, 8, 7], WALL, [0, 24, 0]);
  for (const [x, z] of [[3.55, 0], [-3.55, 0], [0, 3.55], [0, -3.55]]) kit.box(g, [x ? 0.2 : 4, 4, x ? 4 : 0.2], 0x2f3e4e, [x, 26.5, z]);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(5.6, 8, 4), kit.mat(ROOF)); sp.rotation.y = Math.PI / 4; sp.position.y = 36; sp.castShadow = true; g.add(sp);
  kit.box(g, [0.3, 3, 0.3], 0xd9b04a, [0, 40, 0]);
  g.userData.top = 41.5;
  return g;
}

// ---------- SPMT train: 28 axle lines under a long deck (along x) ----------
export function spmt(kit, len = 36) {
  const g = new THREE.Group();
  kit.box(g, [len, 1.1, 3.2], 0xf08a24, [0, 1.0, 0]);
  kit.box(g, [len + 0.2, 0.25, 3.3], 0x2b2b2b, [0, 0.95, 0]);
  const wheels = [];
  for (let k = 0; k < 28; k++) { const x = -len / 2 + 0.65 + k * (len - 1.3) / 27; for (const z of [1.15, -1.15]) wheels.push({ p: [x, 0.5, z], s: [0.95, 0.95, 0.7] }); }
  const geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8); geo.rotateX(Math.PI / 2);
  instBoxes(g, kit.mat(0x1d1d1f), wheels, true, geo);
  for (let k = 0; k < 28; k += 1) kit.box(g, [0.35, 0.5, 3.0], 0x555555, [-len / 2 + 0.65 + k * (len - 1.3) / 27, 0.75, 0]);
  kit.box(g, [1.2, 1.4, 1.6], 0xf6f2e8, [len / 2 - 1, 1.5, 0]);   // power pack
  return g;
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

// ---------- snow: points kept in a box around the camera ----------
export function snow(scene, n = 1400, size = 70, seed = 9) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const base = new Float32Array(n * 3), pos = new Float32Array(n * 3), sp = new Float32Array(n);
  for (let i = 0; i < n; i++) { base[i * 3] = r() * size; base[i * 3 + 1] = r() * size; base[i * 3 + 2] = r() * size; sp[i] = 0.6 + r() * 0.8; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }));
  m.frustumCulled = false; scene.add(m);
  const mod = (a, b) => ((a % b) + b) % b;
  return {
    mesh: m,
    update(t, cam, scale = 1) {
      const c = cam.position, S = size * scale;
      for (let i = 0; i < n; i++) {
        const x = base[i * 3] * scale + t * 1.6 + Math.sin(t * 0.8 + i) * 0.6, y = base[i * 3 + 1] * scale - t * 2.2 * sp[i] * scale, z = base[i * 3 + 2] * scale + t * 0.7;
        pos[i * 3] = c.x - S / 2 + mod(x - c.x, S); pos[i * 3 + 1] = c.y - S / 2 + mod(y - c.y, S); pos[i * 3 + 2] = c.z - S / 2 + mod(z - c.z, S);
      }
      m.material.size = 0.22 * scale;
      geo.attributes.position.needsUpdate = true;
    },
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

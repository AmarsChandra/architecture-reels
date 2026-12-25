// Magdeburg Water Bridge helpers. withFollow adapted from canal-du-midi/lib.js; barge, boats, band guard are new.
import * as THREE from 'three';

// ---------- follow shots: shot.fn(t,u) -> {pos, look} ----------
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

// ---------- keep overlay sprites out of the caption band (42-58% of frame height) ----------
// Call restore() at the start of each update, guard() after the camera has been placed.
export function bandGuard(scene, camera, lo = 0.40, hi = 0.60) {
  const moved = [];
  const yTop = 1 - 2 * lo, yBot = 1 - 2 * hi;            // NDC: band is [yBot, yTop]
  const v = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  return {
    restore() { for (const [o, p] of moved) o.position.copy(p); moved.length = 0; },
    guard() {
      camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      up.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(f);
      scene.traverseVisible(o => {
        if (!o.isSprite || o.renderOrder !== 10) return;
        o.updateMatrixWorld();
        const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
        const d = v.copy(wp).sub(camera.position).dot(f); if (d <= camera.near) return;
        const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
        const cy = v.copy(wp).sub(camera.position).dot(up) / half;              // NDC y of anchor
        const h = ws.y / half, b = cy - o.center.y * h, tp = b + h;            // NDC extent
        if (tp < yBot || b > yTop) return;
        let dy = (b + tp) / 2 >= 0 ? (yTop + 0.02 - b) : (yBot - 0.02 - tp);   // push fully above or below
        if (tp + dy > 0.9) dy = yBot - 0.02 - tp;                               // no room above: go below
        if (b + dy < -0.9) dy = yTop + 0.02 - b;
        moved.push([o, o.position.clone()]);
        const off = up.clone().multiplyScalar(dy * half);
        if (o.parent && o.parent !== scene) {
          const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert();
          o.position.copy(wp.clone().add(off).applyMatrix4(pinv));
        } else o.position.add(off);
        o.updateMatrixWorld();
      });
    },
  };
}

// ---------- vessels ----------
// corrugated container material (vertical ribs) — cached per colour
const _rib = new Map();
function ribbed(color) {
  if (_rib.has(color)) return _rib.get(color);
  const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d');
  const col = new THREE.Color(color), dark = col.clone().multiplyScalar(0.62);
  for (let i = 0; i < 8; i++) { g.fillStyle = '#' + (i % 2 ? dark : col).getHexString(); g.fillRect(i * 8, 0, 8, 8); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 1);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }); _rib.set(color, m); return m;
}
// Motor cargo barge along +x, origin at waterline centre.
export function barge(kit, parent, { len = 60, W = 9, hull = 0x2f4a6b, cargo = 0xc96f3a, containers = true } = {}) {
  const g = new THREE.Group();
  kit.box(g, [len, 3.2, W], hull, [0, -2.2, 0]);
  const bow = kit.box(g, [W * 0.72, 3.2, W * 0.72], hull, [len / 2, -2.2, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [len + 0.2, 0.4, W + 0.2], 0xf4f1ea, [0, 0.9, 0]);               // gunwale stripe
  kit.box(g, [len * 0.66, 1.1, W * 0.86], 0x3a3f47, [len * 0.05, 0.9, 0]);      // hatch coaming
  const cols = [0xc96f3a, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xe86a5c, 0x9b7fd1];
  const boxes = [];
  if (containers) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const c = kit.box(g, [6, 2.6, 3.6], 0, [-len * 0.25 + i * 6.6, 2.0, (j - 0.5) * 3.9], { material: ribbed(cols[(i * 2 + j * 3) % cols.length]) });
      boxes.push(c);
    }
  } else {
    for (let i = 0; i < 4; i++) boxes.push(kit.box(g, [8, 2.2, W * 0.7], cargo, [-len * 0.22 + i * 8.8, 2.0, 0]));
  }
  // wheelhouse at the stern
  const S = -len * 0.42;
  kit.box(g, [6, 3.0, W * 0.8], 0xf4f1ea, [S, 0.9, 0]);
  kit.box(g, [4, 2.4, W * 0.7], 0xf4f1ea, [S, 3.9, 0]);
  kit.box(g, [4.1, 0.9, W * 0.72], 0x2d3a46, [S, 5.0, 0]);
  kit.box(g, [4.6, 0.3, W * 0.8], 0xd9823b, [S, 6.3, 0]);
  kit.box(g, [0.3, 3, 0.3], 0x3a3f47, [S + 1, 6.5, 0]);
  const flag = kit.box(g, [1.6, 1.0, 0.08], 0xe8402f, [S - 0.4, 8.4, 0]);
  // railings
  for (const s of [1, -1]) kit.box(g, [len * 0.95, 0.12, 0.12], 0xf4f1ea, [0, 2.1, s * W * 0.48]);
  parent.add(g); g.userData = { flag, boxes, len, W, deckY: 1.1, cabinTop: 6.45, stern: S };
  return g;
}
// small leisure/excursion boat along +x
export function boat(kit, parent, color = 0xffffff, len = 16) {
  const g = new THREE.Group();
  kit.box(g, [len, 2, 4.4], color, [0, -1.1, 0]);
  const bow = kit.box(g, [3.1, 2, 3.1], color, [len / 2, -1.1, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [len * 0.55, 2, 3.6], 0xf4f1ea, [-len * 0.08, 0.9, 0]);
  kit.box(g, [len * 0.56, 0.8, 3.65], 0x2d3a46, [-len * 0.08, 1.7, 0]);
  kit.box(g, [len * 0.6, 0.3, 4.0], 0xe86a5c, [-len * 0.08, 2.9, 0]);
  const wake = kit.box(g, [len * 1.2, 0.05, 3.2], 0xe8f4fa, [-len * 1.0, -0.05, 0]); wake.castShadow = false;
  parent.add(g); return g;
}

// ---------- wave water (adapted from canal-du-midi/lib.js) ----------
// Flat-shaded plane whose vertices bob; origin = centre of the plane, y = mean level.
export function waveWater(parent, color, [w, d], [sx, sz], amp = 0.35, opts = {}) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  let last = -1;
  m.userData.update = t => {
    if (!m.visible || t === last) return; last = t;
    const ox = m.position.x, oz = m.position.z, sx2 = m.scale.x;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3] * sx2 + ox, z = base[i * 3 + 2] + oz;
      p.array[i * 3 + 1] = amp * (Math.sin(x * 0.19 + t * 2.3) * 0.5 + Math.sin(z * 0.23 - t * 1.9) * 0.35 + Math.sin((x - z) * 0.41 + t * 3.1) * 0.3);
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}

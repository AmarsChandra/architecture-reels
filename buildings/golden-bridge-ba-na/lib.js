// Golden Bridge helpers: follow shots (pattern copied from the-interlace/lib.js), a caption-band guard
// for overlays, a camera ground guard, soft cloud sprites and a tapered rod.
import * as THREE from 'three';

// Adds shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// Keeps the camera above the terrain (+clear) and pushes overlay sprites (renderOrder 10) out of the
// caption band (fractions lo..hi of the frame height, 0 = top) and away from each other.
export function withGuards(dir, scene, ground, { clear = 6, lo = 0.40, hi = 0.60 } = {}) {
  const base = dir.apply.bind(dir), cam = dir.cam, moved = [];
  const v = new THREE.Vector3(), up = new THREE.Vector3(), rt = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    for (const [o, p] of moved) o.position.copy(p);
    moved.length = 0;
    const i = base(t);
    const gy = ground(cam.position.x, cam.position.z) + clear;
    if (cam.position.y < gy) cam.position.y = gy;
    cam.updateMatrixWorld();
    up.setFromMatrixColumn(cam.matrixWorld, 1); rt.setFromMatrixColumn(cam.matrixWorld, 0); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const list = [];
    scene.traverseVisible(o => { if (o.isSprite && o.renderOrder === 10) list.push(o); });
    const info = list.map(o => {
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(cam.position); const d = v.dot(f);
      if (d <= cam.near) return null;
      const half = d * tanH, sc = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
      const y = v.dot(up), x = v.dot(rt);
      const bot = y - o.center.y * sc.y, top = bot + sc.y, l = x - o.center.x * sc.x, r = l + sc.x;
      const F = yy => (1 - yy / half) / 2, X = xx => (1 + xx / half) / 2;
      return { o, wp, half, fTop: F(top), fBot: F(bot), x0: X(l), x1: X(r) };
    }).filter(Boolean).sort((a, b) => a.fTop - b.fTop);
    const placed = [];
    for (const s of info) {
      const hgt = s.fBot - s.fTop;
      let top = s.fTop;
      const inBand = tp => tp + hgt > lo && tp < hi;
      const choose = tp => ((tp + hgt / 2) < 0.5 ? lo - hgt - 0.01 : hi + 0.01);
      if (inBand(top)) top = choose(top);
      for (let it = 0; it < 4; it++) {
        const p = placed.find(q => s.x1 > q.x0 && s.x0 < q.x1 && top + hgt > q.fTop - 0.015 && top < q.fBot + 0.015);
        if (!p) break;
        top = (top + hgt / 2) < (p.fTop + p.fBot) / 2 ? p.fTop - hgt - 0.02 : p.fBot + 0.02;
        if (inBand(top)) top = top < 0.5 ? lo - hgt - 0.01 : hi + 0.01;
      }
      placed.push({ x0: s.x0, x1: s.x1, fTop: top, fBot: top + hgt });
      const dyF = top - s.fTop;
      if (Math.abs(dyF) < 1e-4) continue;
      moved.push([s.o, s.o.position.clone()]);
      const off = up.clone().multiplyScalar(-dyF * 2 * s.half);
      const w2 = s.wp.clone().add(off);
      if (s.o.parent && s.o.parent !== scene) s.o.parent.worldToLocal(w2);
      s.o.position.copy(w2); s.o.updateMatrixWorld();
    }
    return i;
  };
  return dir;
}

// Soft round cloud sprite texture
export function cloudTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Tapered cylinder between two points
export function taper(parent, a, b, r0, r1, material, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const geo = new THREE.CylinderGeometry(r1, r0, len, seg); geo.translate(0, len / 2, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true;
  m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  parent.add(m); return m;
}

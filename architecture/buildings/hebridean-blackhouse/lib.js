// Hebridean blackhouse helpers. canvasTex / rnd / lakeTex / speckTex / instYXZ / withFollow / placeHud / headPivot copied
// from earlier project libs (not imported). thatchTex / stoneTex / roofShell are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function lakeTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4f8aa0'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 120; n++) {
      const x = r() * w, y = r() * h, l = 18 + r() * 50;
      g.strokeStyle = r() > 0.45 ? `rgba(220,240,250,${0.25 + r() * 0.35})` : `rgba(30,70,95,${0.25 + r() * 0.3})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 5, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
// speckled surface (grass, sand, granite), low contrast
export function speckTex(seed, base, n = 1400, a = 0.1, size = 256) {
  const r = rnd(seed);
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
  });
}

// instanced boxes, Euler order YXZ (yaw first, then tilt): list of {p:[x,y,z], s:[w,h,d], ry?, rx?, c?}
export function instYXZ(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color(); d.rotation.order = 'YXZ';
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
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
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy where +-1.78 is the top/bottom edge.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 3) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// the Gus head pivot (head, beak, eyes move together)
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}

// thatch: fine straw streaks, low contrast (white base, tinted by material colour)
export function thatchTex(seed = 3) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 900; n++) {
      const x = r() * w, y = r() * h, l = 10 + r() * 26;
      g.strokeStyle = r() > 0.5 ? `rgba(90,70,40,${0.07 + r() * 0.08})` : `rgba(255,250,235,${0.08 + r() * 0.1})`; g.lineWidth = 1 + r() * 2;
      for (const dx of [-w, 0, w]) { g.beginPath(); g.moveTo(x + dx, y); g.lineTo(x + dx + (r() - 0.5) * 4, y + l); g.stroke(); }
    }
  });
}
// dry-stone: rounded blocks in courses, soft joints (white base, tinted by material colour)
export function stoneTex(seed = 4, wash = 0.45) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgba(60,58,52,1)`; g.fillRect(0, 0, w, h);
    let y = 0;
    while (y < h) {
      const ch = 22 + Math.floor(r() * 16); let x = -r() * 30;
      while (x < w) {
        const cw = 28 + r() * 40, v = 200 + Math.floor(r() * 45);
        g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        g.beginPath(); g.roundRect(x + 2, y + 2, cw - 4, ch - 4, 8); g.fill();
        x += cw;
      }
      y += ch;
    }
    g.fillStyle = `rgba(235,232,225,${wash})`; g.fillRect(0, 0, w, h);   // wash out for low contrast
  });
}
// a rounded, hipped roof shell: half-cylinder along x (half-length ls) + quarter-sphere ends, radius r; y-up, base at y=0
export function roofShell(THREE, r, ls, mat, seg = 28) {
  const g = new THREE.Group();
  const cyl = new THREE.CylinderGeometry(r, r, 2 * ls, seg, 1, true, 0, Math.PI); cyl.rotateZ(Math.PI / 2);
  const m0 = new THREE.Mesh(cyl, mat); g.add(m0);
  for (const s of [1, -1]) {
    const sp = new THREE.SphereGeometry(r, seg, Math.ceil(seg / 2), s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI / 2);
    const m = new THREE.Mesh(sp, mat); m.position.x = s * ls; g.add(m);
  }
  g.children.forEach(m => { m.castShadow = true; m.receiveShadow = true; });
  return g;
}
// world-ish box-projected UVs (tile = metres per texture repeat), off = where the mesh will sit
export function boxUV(geo, tile, off = [0, 0, 0]) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + off[0], y = p.getY(i) + off[1], z = p.getZ(i) + off[2], ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, z / tile, y / tile); else if (ay >= az) uv.setXY(i, x / tile, z / tile); else uv.setXY(i, x / tile, y / tile);
  }
  uv.needsUpdate = true; return geo;
}

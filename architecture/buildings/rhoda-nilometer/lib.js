// Rhoda Nilometer helpers. canvasTex / rnd / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot
// copied from earlier project libs (not imported). waterTex / stoneTex / palms are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function uvBox(w, h, d, tw = 2.4, th = 1.2) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
  return geo;
}
export function meshBox(parent, geo, material, [x, y, z], cast = true) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot (a shot may tilt it)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, up } = s.fn(t, u);
      if (up) dir.cam.up.set(...up);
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


// calm, low-contrast water
export function waterTex(seed = 2, base = '#5f97a6', hi = 'rgba(215,236,240,0.22)', lo = 'rgba(40,80,95,0.18)') {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 110; n++) {
      const x = r() * w, y = r() * h, l = 16 + r() * 40;
      g.strokeStyle = r() > 0.5 ? hi : lo; g.lineWidth = 2 + r() * 2;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 4, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
// ashlar stone courses (warm limestone)
export function stoneTex(seed = 5, base = [196, 176, 140]) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    const rows = 4, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      let x = -(j % 2) * 40;
      while (x < w) {
        const bw = 60 + r() * 50, v = (r() - 0.5) * 22;
        g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`; g.fillRect(x, j * rh, bw, rh);
        for (let n = 0; n < 14; n++) { g.fillStyle = r() > 0.5 ? 'rgba(90,70,50,0.12)' : 'rgba(255,250,235,0.14)'; g.fillRect(x + r() * bw, j * rh + r() * rh, 2 + r() * 4, 2 + r() * 3); }
        g.fillStyle = 'rgba(85,68,48,0.55)'; g.fillRect(x, j * rh, 3, rh);
        x += bw;
      }
      g.fillStyle = 'rgba(85,68,48,0.55)'; g.fillRect(0, j * rh, w, 3);
    }
  });
}
// box with a material per face: order +x,-x,+y,-y,+z,-z ; uv in metres / (tw, th)
export function faceBox(parent, [x0, y0, z0, x1, y1, z1], mats, tw = 2.4, th = 1.2) {
  const m = new THREE.Mesh(uvBox(x1 - x0, y1 - y0, z1 - z0, tw, th), mats);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// instanced date palms: list of {x,y,z,h,lean,ry}
export function palms(parent, list, trunkMat, frondMat) {
  const nF = 9;
  const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 1, 6).translate(0, 0.5, 0), trunkMat, list.length);
  const fr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.06, 3.4).translate(0, 0, 1.7), frondMat, list.length * nF);
  const d = new THREE.Object3D(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach((o, i) => {
    d.position.set(o.x, o.y, o.z); d.rotation.set(o.lean || 0, o.ry || 0, 0, 'YXZ'); d.scale.set(1, o.h, 1); d.updateMatrix(); tr.setMatrixAt(i, d.matrix);
    const top = new THREE.Vector3(0, o.h, 0).applyEuler(new THREE.Euler(o.lean || 0, o.ry || 0, 0, 'YXZ')).add(new THREE.Vector3(o.x, o.y, o.z));
    for (let k = 0; k < nF; k++) {
      d.position.copy(top); d.rotation.set(0.35 + (k % 2) * 0.25, k * 2 * Math.PI / nF + i, 0, 'YXZ'); d.scale.set(1, 1, 0.85 + (k % 3) * 0.12); d.updateMatrix(); fr.setMatrixAt(i * nF + k, d.matrix);
    }
  });
  [tr, fr].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); });
  return { tr, fr };
}

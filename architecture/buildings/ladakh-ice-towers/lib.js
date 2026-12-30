// Ladakh ice towers helpers. canvasTex / rnd / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot
// follow the patterns of earlier project libs (copied, not imported). Ground, ice, water textures and the cone builder are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// soft, low-contrast dusty ground (keeps preview motion honest)
export function groundTex(seed = 3, base = [196, 172, 136], amp = 18, nDots = 0) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < nDots; n++) { const v = r() > 0.5 ? 60 : 255; g.fillStyle = `rgba(${v},${v * 0.92},${v * 0.8},0.35)`; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, 7); g.fill(); }
    for (let n = 0; n < 220; n++) {
      const v = (r() - 0.5) * amp, x = r() * w, y = r() * h, s = 6 + r() * 26;
      g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v * 0.8},0.35)`;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, s, s * 0.6, r() * 3, 0, 7); g.fill(); }
    }
  });
}
// ploughed furrows (rows along v)
export function furrowTex(seed = 4) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ece4d6'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(120,100,80,0.45)'; g.fillRect(x, 0, 6, h); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 8, 0, 3, h); }
    for (let n = 0; n < 300; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '90,75,60' : '255,250,240'},0.3)`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  });
}
// gentle ice: pale with faint streaks
export function iceTex(seed = 5) {
  const r = rnd(seed);
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#e3f1f8'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '170,205,225' : '255,255,255'},${0.15 + r() * 0.2})`; g.fillRect(r() * w, 0, 2 + r() * 6, h); }
    for (let n = 0; n < 30; n++) { g.fillStyle = 'rgba(190,220,236,0.25)'; g.fillRect(0, r() * h, w, 1 + r() * 3); }
  });
}
export function waterTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#5f9fbf'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 70; n++) {
      const x = r() * w, y = r() * h, l = 10 + r() * 26;
      g.strokeStyle = r() > 0.4 ? `rgba(225,242,250,${0.25 + r() * 0.3})` : `rgba(40,90,120,${0.25 + r() * 0.2})`; g.lineWidth = 1.5 + r() * 2;
      for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x, y + dy); g.quadraticCurveTo(x + 4, y + dy + l / 2, x, y + dy + l); g.stroke(); }
    }
  });
}
export function wallTex(seed = 7) {          // whitewashed mud-brick wall
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 60; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '200,190,170' : '255,255,250'},0.3)`; g.fillRect(r() * w, r() * h, 4 + r() * 14, 3 + r() * 8); }
  });
}

// irregular low-poly ice cone, base at y=0, unit height (scale it); vertices nudged so it reads as frozen spray
export function coneGeo(seed = 1, rFrac = 0.45, seg = 18, hseg = 9) {
  const geo = new THREE.ConeGeometry(rFrac, 1, seg, hseg, true); geo.translate(0, 0.5, 0);
  const p = geo.attributes.position, r = rnd(seed), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); if (v.y > 0.995) continue;
    const a = Math.atan2(v.z, v.x), k = 1 + 0.07 * Math.sin(a * 5 + v.y * 9 + seed) + 0.05 * Math.sin(a * 11 - v.y * 17) ;
    // slightly bulging, dome-ish profile near the base
    const bul = 1 + 0.18 * Math.sin(Math.PI * Math.min(1, v.y * 1.1)) * (1 - v.y);
    p.setXYZ(i, v.x * k * bul, v.y + (v.y > 0.01 && v.y < 0.99 ? 0.012 * Math.sin(a * 7 + seed) : 0), v.z * k * bul);
  }
  const out = geo.toNonIndexed(); out.computeVertexNormals();
  return out;
}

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

// follow shots + post-camera hooks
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

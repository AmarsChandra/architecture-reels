// Speicherstadt helpers. canvasTex / rnd / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot / setRod
// copied from earlier project libs (not imported). brickTex / mudSectionTex / paveTex / waterTex / prismGeo are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function concreteTex(seed = 4, base = 200) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base},${base - 2},${base - 6})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1600; n++) { const k = r(); g.fillStyle = k > 0.5 ? 'rgba(80,80,80,0.12)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
  });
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

// point a unit-height rod (geometry translated so base is at y=0) from A to B; keeps the rod's own x/z thickness
const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(m.userData.r ?? 1, len * k, m.userData.r2 ?? m.userData.r ?? 1);
}

// red brick facade, one tile = 4 m wide x 3.2 m (one storey) with a pointed-arch window. Low contrast.
export function brickTex(seed = 3, win = true) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a4d38'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = ((y / 8) % 2) * 9; x < w; x += 18) { const k = 0.93 + r() * 0.12; g.fillStyle = `rgb(${154 * k | 0},${77 * k | 0},${56 * k | 0})`; g.fillRect(x, y, 17, 7); }
    g.fillStyle = 'rgba(205,170,150,0.22)'; for (let y = 7; y < h; y += 8) g.fillRect(0, y, w, 1);
    // storey band (darker glazed brick)
    g.fillStyle = 'rgba(70,40,34,0.35)'; g.fillRect(0, 0, w, 6);
    if (win) {
      const x0 = 92, x1 = 164, yb = 210, yt = 70;
      g.fillStyle = '#d8c3a5'; g.fillRect(x0 - 6, yb, x1 - x0 + 12, 10);
      g.fillStyle = '#4a3631'; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, yt + 30); g.quadraticCurveTo(x0, yt, (x0 + x1) / 2, yt - 8); g.quadraticCurveTo(x1, yt, x1, yt + 30); g.lineTo(x1, yb); g.closePath(); g.fill();
      g.fillStyle = 'rgba(150,170,180,0.35)'; g.fillRect(x0 + 6, yt + 30, 26, yb - yt - 36); g.fillRect(x0 + 40, yt + 30, 26, yb - yt - 36);
    }
  });
}
// mud cross-section: soft brown strata
export function mudSectionTex(seed = 7) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a7a66'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 420; n++) { const x = r() * w, y = r() * h; g.fillStyle = r() > 0.5 ? 'rgba(70,60,50,0.16)' : 'rgba(190,175,150,0.16)'; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, 6 + r() * 14, 3 + r() * 6, 0, 0, 6.3); g.fill(); } }
  });
}
// mud flat surface (top)
export function mudTex(seed = 9) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7b6650'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 260; n++) { const x = r() * w, y = r() * h; g.fillStyle = r() > 0.5 ? 'rgba(60,46,34,0.18)' : 'rgba(150,132,108,0.16)'; g.beginPath(); g.ellipse(x, y, 4 + r() * 14, 2 + r() * 6, r() * 3, 0, 6.3); g.fill(); }
  });
}
// cobbles / paving, low contrast
export function paveTex(seed = 11) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#a79d90'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = ((y / 16) % 2) * 8; x < w + 16; x += 16) { const v = 160 + r() * 18; g.fillStyle = `rgb(${v},${v - 7},${v - 16})`; g.fillRect(x, y, 15, 15); }
  });
}
// canal water: soft ripples, low contrast
export function waterTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4d7d86'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 130; n++) {
      const x = r() * w, y = r() * h, l = 14 + r() * 40;
      g.strokeStyle = r() > 0.5 ? `rgba(190,220,222,${0.1 + r() * 0.12})` : `rgba(30,60,70,${0.1 + r() * 0.12})`; g.lineWidth = 2 + r() * 2;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 3, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
// planks along u
export function plankTex(seed = 5, base = [150, 112, 76]) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 32) { const k = 0.88 + r() * 0.2; g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; g.fillRect(0, y, w, 32); g.fillStyle = 'rgba(40,26,14,0.4)'; g.fillRect(0, y, w, 2); }
    for (let n = 0; n < 160; n++) { g.fillStyle = `rgba(60,40,20,${0.08 + r() * 0.1})`; g.fillRect(r() * w, r() * h, 20 + r() * 50, 1 + r() * 2); }
  });
}
// triangular prism: triangle (width w, height h) in the x/y plane, extruded depth d along z, base at y=0, centred
export function prismGeo(w, h, d) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  // ExtrudeGeometry uv are in shape units; scale down for brick tiles
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 3.2);
  return g;
}

// Mail railway helpers. canvasTex / rnd / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot / setRod
// copied from earlier project libs (not imported). strataTex / ringTex / tileTex / facadeTex / settTex / letterTex are new.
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
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 0.6) {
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

// point a unit-height rod (geometry translated so base is at y=0) from A to B
const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(m.userData.r ?? 1, len * k, m.userData.r2 ?? m.userData.r ?? 1);
}

// ground section (front face of the cutaway): v=1 is street level, v=0 is 90 m down. u tiles every 40 m.
export function strataTex(seed = 3) {
  const r = rnd(seed);
  const t = canvasTex(512, 1024, (g, w, h) => {
    const Y = m => m / 90 * h;   // metres down -> px
    const band = (a, b, col) => { g.fillStyle = col; g.fillRect(0, Y(a), w, Y(b) - Y(a)); };
    band(0, 0.5, '#6d6a66');           // road base
    band(0.5, 2.2, '#8a6a4c');         // made ground
    band(2.2, 6.5, '#c49a62');         // gravel
    band(6.5, 90, '#7f7a6e');          // clay
    // soft clay layering
    for (let k = 0; k < 22; k++) { const y0 = 6.5 + k * 3.8; g.fillStyle = ['#8a8274', '#6f695e', '#7d7566', '#948a78'][k % 4]; g.beginPath(); g.moveTo(0, Y(y0)); for (let x = 0; x <= w; x += 32) g.lineTo(x, Y(y0 + 0.5 * Math.sin(x / w * 6.283 * 2 + k))); g.lineTo(w, Y(y0 + 4.2)); for (let x = w; x >= 0; x -= 32) g.lineTo(x, Y(y0 + 4.2 + 0.5 * Math.sin(x / w * 6.283 * 2 + k + 1))); g.closePath(); g.fill(); }
    for (let n = 0; n < 160; n++) { const y = 8 + r() * 80, x = r() * w; g.fillStyle = r() > 0.5 ? 'rgba(40,36,32,0.55)' : 'rgba(235,228,210,0.6)'; g.beginPath(); g.ellipse(x, Y(y), 3 + r() * 7, 2 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
    // pebbles in the gravel, specks in the clay
    for (let n = 0; n < 900; n++) { const y = 2.3 + r() * 4.1; g.fillStyle = r() > 0.5 ? 'rgba(120,90,50,0.45)' : 'rgba(235,205,160,0.45)'; g.beginPath(); g.ellipse(r() * w, Y(y), 2 + r() * 4, 1.5 + r() * 3, 0, 0, 6.3); g.fill(); }
    for (let n = 0; n < 1400; n++) { const y = 7 + r() * 82; g.fillStyle = r() > 0.5 ? 'rgba(60,56,50,0.18)' : 'rgba(190,180,160,0.16)'; g.fillRect(r() * w, Y(y), 2 + r() * 5, 2 + r() * 3); }
    // old pipes and a cellar near the top
    for (const [x, y, rr, c] of [[60, 1.4, 9, '#3f3a36'], [200, 1.8, 14, '#5a4436'], [330, 1.2, 7, '#3f3a36'], [440, 2.6, 18, '#4a4440']]) { g.fillStyle = '#d8d0c2'; g.beginPath(); g.arc(x, Y(y), rr + 4, 0, 6.3); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, Y(y), rr, 0, 6.3); g.fill(); }
    g.fillStyle = '#4e3b2e'; g.fillRect(250, Y(0.5), 90, Y(2.4)); g.fillStyle = '#6e5644'; g.fillRect(256, Y(0.7), 78, Y(2.0));
  });
  t.repeat.set(1 / 40, 1 / 90); t.offset.set(0, 1);
  return t;
}
// tunnel lining: one ring per tile along v, bolted flanges, segment joints along u
export function ringTex(seed = 5, base = [196, 188, 172]) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(80,70,60,0.10)' : 'rgba(255,250,240,0.12)'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4); }
    g.fillStyle = 'rgba(70,62,52,0.55)'; g.fillRect(0, 0, w, 9);            // ring flange
    g.fillStyle = 'rgba(255,248,235,0.35)'; g.fillRect(0, 9, w, 3);
    g.fillStyle = 'rgba(70,62,52,0.45)'; g.fillRect(0, 0, 6, h);            // segment joint
    g.fillStyle = 'rgba(50,44,38,0.7)'; for (let x = 16; x < w; x += 24) { g.beginPath(); g.arc(x, 4.5, 2.6, 0, 6.3); g.fill(); }
  });
}
// glazed station tiles with a green band
export function tileTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#efe4cc'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 32) { g.fillStyle = (x + y) % 64 ? '#f3e9d3' : '#ebdfc5'; g.fillRect(x + 1, y + 1, 30, 14); }
    g.fillStyle = '#3d7a63'; g.fillRect(0, 176, w, 26); g.fillStyle = '#e9c46a'; g.fillRect(0, 172, w, 4); g.fillRect(0, 202, w, 4);
  });
}
// terraced house facade: one tile = 4 m x 3.5 m (one storey, one window)
export function facadeTex(seed, base, trim = '#efe7d6') {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 300; n++) { g.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)'; g.fillRect(r() * w, r() * h, 3 + r() * 6, 2 + r() * 3); }
    g.fillStyle = trim; g.fillRect(36, 22, 56, 78);
    g.fillStyle = '#34414a'; g.fillRect(42, 28, 44, 66);
    g.fillStyle = trim; g.fillRect(42, 58, 44, 4); g.fillRect(62, 28, 4, 66);
    g.fillStyle = 'rgba(190,215,230,0.35)'; g.fillRect(45, 31, 15, 25);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 120, w, 8);
  });
}
// granite setts
export function settTex(seed = 11) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#76726c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) for (let x = ((y / 12) % 2) * 9; x < w + 18; x += 18) { const v = 118 + r() * 22; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x, y, 16, 10); }
  });
}
// an envelope (no stamp, no marks)
export function letterTex() {
  return canvasTex(64, 40, (g, w, h) => {
    g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,110,90,0.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, 1); g.lineTo(w / 2, h * 0.55); g.lineTo(w - 1, 1); g.stroke();
    g.fillStyle = 'rgba(60,70,90,0.6)'; g.fillRect(20, 26, 26, 2); g.fillRect(20, 31, 18, 2);
    g.strokeStyle = 'rgba(120,110,90,0.5)'; g.strokeRect(1, 1, w - 2, h - 2);
  });
}
// plain sack cloth
export function sackTex(seed = 4) {
  const r = rnd(seed);
  return canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#b89d74'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 200; n++) { g.fillStyle = r() > 0.5 ? 'rgba(90,70,40,0.15)' : 'rgba(240,225,190,0.15)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  });
}

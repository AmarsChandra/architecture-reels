// Roman insula helpers. canvasTex / rnd / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot follow the
// patterns of earlier project libs (copied, not imported). Brick, plaster, basalt paving, roof tile, facade and
// instanced crowd helpers are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// low-contrast Ostian brick (one tile = 2 m x 2 m): long thin bricks, soft mortar
export function brickTex(seed = 3, base = [204, 140, 88]) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base[0] + 14},${base[1] + 16},${base[2] + 16})`; g.fillRect(0, 0, w, h);
    const bh = 8, bw = 36;
    for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = (row % 2) * -bw / 2; x < w; x += bw) {
      const v = (r() - 0.5) * 18;
      g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  });
}
export function plasterTex(seed = 4, base = [236, 226, 204]) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(90,70,50,0.05)' : 'rgba(255,255,255,0.07)'; g.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 6); }
  });
}
export function woodTex(seed = 6, base = [150, 105, 65]) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { const v = (r() - 0.5) * 24; g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`; g.fillRect(x, 0, 15, h); g.fillStyle = 'rgba(60,40,20,0.35)'; g.fillRect(x + 15, 0, 1, h); }
    for (let n = 0; n < 40; n++) { g.fillStyle = 'rgba(90,60,30,0.15)'; g.fillRect(r() * w, 0, 1, h); }
  });
}
// basalt paving (selce): irregular dark polygons, low contrast
export function paveTex(seed = 7) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5d5a56'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 90; n++) {
      const cx = r() * w, cy = r() * h, rad = 14 + r() * 12, v = 100 + r() * 26;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.beginPath();
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + r() * 0.4; g.lineTo(cx + dx + Math.cos(a) * rad, cy + dy + Math.sin(a) * rad); }
        g.fill();
      }
    }
  });
}
export function groundTex(seed = 8) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a7a271'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1400; n++) { const v = r(); g.fillStyle = v > 0.5 ? 'rgba(120,140,70,0.25)' : 'rgba(190,170,120,0.25)'; g.fillRect(r() * w, r() * h, 3 + r() * 7, 3 + r() * 7); }
  });
}
// terracotta roof tiles: ridges along v
export function tileTex(seed = 9) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b8603e'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { const v = (r() - 0.5) * 20; g.fillStyle = `rgb(${196 + v},${110 + v * 0.6},${74 + v * 0.4})`; g.fillRect(x + 2, 0, 9, h); g.fillStyle = 'rgba(80,35,20,0.35)'; g.fillRect(x + 14, 0, 2, h); }
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(80,35,20,0.25)'; g.fillRect(0, y, w, 2); }
  });
}
// facade tile for the background blocks: brick with one window (tile = 3 m x storey)
export function facadeTex(seed = 10, base = [200, 138, 90]) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = `rgb(${base[0] + 12},${base[1] + 14},${base[2] + 14})`; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 6, row++) for (let x = (row % 2) * -9; x < w; x += 18) { const v = (r() - 0.5) * 16; g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`; g.fillRect(x + 1, y + 1, 16, 4); }
    g.fillStyle = 'rgb(222,170,120)'; g.fillRect(40, 24, 48, 8);                // flat brick arch
    g.fillStyle = '#4a3a30'; g.fillRect(44, 32, 40, 62);                         // window
    g.fillStyle = '#7a5434'; g.fillRect(30, 32, 13, 62); g.fillRect(85, 32, 13, 62); // open shutters
    g.fillStyle = 'rgb(215,200,180)'; g.fillRect(40, 94, 48, 5);                 // sill
  });
}

export function uvBox(w, h, d, tw = 2, th = 2) {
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

// instanced crowd: n mannequins (body + head) with tunic colours; set(i, x, y, z, ry, s) then commit()
const _cb = new THREE.CylinderGeometry(0.22, 0.3, 1.25, 7); _cb.translate(0, 0.63, 0);
const _ch = new THREE.SphereGeometry(0.2, 8, 6); _ch.translate(0, 1.5, 0);
export function crowd(parent, n, colors, seed = 5) {
  const r = rnd(seed);
  const body = new THREE.InstancedMesh(_cb, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
  const head = new THREE.InstancedMesh(_ch, new THREE.MeshStandardMaterial({ color: 0x8a6448, roughness: 0.8 }), n);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) body.setColorAt(i, c.set(colors[Math.floor(r() * colors.length)]));
  body.instanceColor.needsUpdate = true;
  [body, head].forEach(m => { m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; parent.add(m); });
  const d = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return {
    body, head, n,
    set(i, x, y, z, ry = 0, s = 1) {
      if (s <= 0.001) { body.setMatrixAt(i, Z); head.setMatrixAt(i, Z); return; }
      d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.setScalar(s); d.updateMatrix(); body.setMatrixAt(i, d.matrix); head.setMatrixAt(i, d.matrix);
    },
    commit() { body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true; },
    visible(v) { body.visible = head.visible = v; },
  };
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

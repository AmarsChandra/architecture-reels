// Dubrovnik walls helpers (patterns copied from earlier projects, not imported):
// canvas textures, UV-scaled boxes, instanced boxes, follow shots + HUD, Gus head pivot, stone/roof textures, boats, arrows.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function waterTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4f8fae'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 110; n++) {
      const x = r() * w, y = r() * h, l = 20 + r() * 60;
      g.strokeStyle = r() > 0.45 ? `rgba(215,240,255,${0.3 + r() * 0.4})` : `rgba(25,70,105,${0.3 + r() * 0.3})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 6, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
// window grid: one tile = 2 x 2 windows
export function windowTex(base = [196, 186, 172], seed = 3) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const k = r(); g.fillStyle = k > 0.75 ? '#e9e2c8' : k > 0.4 ? '#5d7790' : '#3f556b';
      g.fillRect(i * 64 + 12, j * 64 + 14, 40, 38);
    }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 60, w, 4);
  });
}
// concrete with board marks
export function concreteTex(seed = 4, base = 214) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base},${base - 4},${base - 10})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1600; n++) { const k = r(); g.fillStyle = k > 0.5 ? 'rgba(90,85,80,0.10)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(80,75,70,0.18)'; g.fillRect(0, y, w, 2); }
  });
}
export function woodTex(seed = 6) {
  const r = rnd(seed);
  return canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#5a4532'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '30,22,15' : '120,100,75'},${0.2 + r() * 0.3})`; g.fillRect(r() * w, 0, 1 + r() * 3, h); }
    for (let n = 0; n < 10; n++) { g.fillStyle = 'rgba(70,90,60,0.35)'; g.fillRect(0, h - 30 - r() * 40, w, 6 + r() * 10); }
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
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], ry?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// follow shots + post-camera hooks
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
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


// pale limestone blocks
export function stoneTex(seed = 11, base = [222, 212, 190]) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    const rowH = 32;
    for (let y = 0; y < h; y += rowH) {
      let x = -((y / rowH) % 2) * 24;
      while (x < w) {
        const bw = 40 + r() * 36, k = (r() - 0.5) * 26;
        g.fillStyle = `rgb(${base[0] + k},${base[1] + k},${base[2] + k - 4})`; g.fillRect(x + 2, y + 2, bw - 4, rowH - 4);
        x += bw;
      }
      g.fillStyle = 'rgba(90,80,64,0.35)'; g.fillRect(0, y, w, 2);
    }
    for (let n = 0; n < 900; n++) { g.fillStyle = r() > 0.5 ? 'rgba(80,70,55,0.10)' : 'rgba(255,255,255,0.12)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  });
}
// terracotta roof tiles
export function roofTex(seed = 5) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c8613a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(90,30,15,0.35)'; g.fillRect(0, y, w, 2); for (let x = (y / 10 % 2) * 6; x < w; x += 12) { g.fillStyle = `rgba(${r() > 0.5 ? '240,150,100' : '120,40,20'},${0.15 + r() * 0.2})`; g.fillRect(x, y + 2, 10, 8); } }
  });
}
// plaster walls with shuttered windows
export function facadeTex(seed = 3, base = [232, 222, 200]) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 300; n++) { g.fillStyle = 'rgba(120,100,80,0.08)'; g.fillRect(r() * w, r() * h, 3, 3); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const sh = r() > 0.5 ? '#4f7a5a' : '#6b4a32';
      g.fillStyle = sh; g.fillRect(i * 64 + 18, j * 64 + 14, 28, 36);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(i * 64 + 31, j * 64 + 14, 2, 36);
    }
  });
}

// simple boat facing +X
export function boat(kit, parent, len = 10, hull = 0xffffff, cabin = 0xf4f1ea, stripe = 0x2f6fb0, sail = false) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [len, 1.4, len * 0.34], hull, [0, -0.7, 0]);
  kit.box(g, [len * 1.01, 0.35, len * 0.35], stripe, [0, 0.45, 0]);
  if (sail) {
    kit.box(g, [0.18, len * 0.9, 0.18], 0x6b5a48, [0, 0.6, 0]);
    const s = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.1, 1.2, 0), new THREE.Vector3(0.1, len * 0.95, 0), new THREE.Vector3(len * 0.45, 1.2, 0)]), kit.mat(0xf6efe0, { unique: true }));
    s.geometry.computeVertexNormals(); s.material.side = THREE.DoubleSide; s.castShadow = true; g.add(s);
  } else kit.box(g, [len * 0.4, 1.3, len * 0.26], cabin, [-len * 0.1, 0.6, 0]);
  return g;
}
// flat arrow (on XZ plane, pointing +X), length L
export function arrow(parent, L, color, w = 1.2) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(L - w * 1.6, w * 0.45, w * 0.45), m); shaft.position.x = (L - w * 1.6) / 2; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(w * 0.8, w * 1.6, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = L - w * 0.8; g.add(head);
  g.renderOrder = 5; g.traverse(o => (o.renderOrder = 5));
  return g;
}

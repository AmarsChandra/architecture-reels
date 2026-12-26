// Louvre Abu Dhabi helpers: dome geometry (shallow cap with planar UVs), star-lattice textures,
// instanced parts, palms, umbrellas, a generic lattice tower, HUD labels and QA checks.
import * as THREE from 'three';

// ---------- dome dimensions (metres). Dome centre at the origin. ----------
export const R = 90;                 // dome radius (180 m across)
export const APEX = 34;              // top of the steel frame at the centre
export const RS = 343.5;             // sphere radius of the shallow cap (12 m rise over the 90 m radius)
export const FRAME = 2.5;            // steel frame depth
export const OUT = [0.45, 0.9, 1.35, 1.8];      // outer cladding layers above the frame top
export const INN = [0.45, 0.9, 1.35, 1.8];      // inner cladding layers below the frame bottom
export const PIT = 13.75;            // building grid pitch; piers at (±4, ±4) cells = 110 m apart
export const SEA = -1.2;             // sea level (platform top is y = 0)
export const surf = r => APEX - (RS - Math.sqrt(RS * RS - r * r));              // frame top at radius r
export const underside = (r, E = 1) => surf(r) - FRAME - INN[3] * E;            // lowest inner layer
export const topside = (r, E = 1) => surf(r) + OUT[3] * E;                     // highest outer layer

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced thin bars between point pairs [[A,B],...] (Vector3)
export function instRods(parent, material, segs, w = 0.35) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, segs.length));
  const d = new THREE.Object3D(), Z = new THREE.Vector3(0, 0, 1);
  segs.forEach(([A, B], i) => {
    const len = A.distanceTo(B); d.position.copy(A).add(B).multiplyScalar(0.5);
    d.quaternion.setFromUnitVectors(Z, B.clone().sub(A).normalize()); d.scale.set(w, w, len + 0.05); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// star lattice (8-point stars joined by bars), white on transparent, seamless tile
export function latticeTexture(lineW = 0.035, variant = 0) {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = lineW * N; g.lineJoin = 'miter';
  const star = (cx, cy, r) => {
    for (const rot of [0, Math.PI / 4]) {
      g.beginPath();
      for (let k = 0; k < 4; k++) { const a = rot + k * Math.PI / 2; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      g.closePath(); g.stroke();
    }
  };
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) star((x + dx) * N, (y + dy) * N, N * (variant ? 0.3 : 0.25));
  g.beginPath();                                                           // bars between the stars
  for (const k of [0, 1]) { g.moveTo(0, k * N); g.lineTo(N, k * N); g.moveTo(k * N, 0); g.lineTo(k * N, N); }
  g.moveTo(0, 0); g.lineTo(N, N); g.moveTo(N, 0); g.lineTo(0, N);
  if (variant) { g.moveTo(0, N / 2); g.lineTo(N, N / 2); g.moveTo(N / 2, 0); g.lineTo(N / 2, N); }
  g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// shallow cap / annulus between radii r0..r1 and angles a0..a1 (x = r cos a, z = r sin a), y = yf(r); UV = world xz (metres)
export function capGeo(r0, r1, a0, a1, yf, nr = 22, na = 96) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) {
    const r = r0 + (r1 - r0) * Math.pow(i / nr, 0.8), a = a0 + (a1 - a0) * j / na, x = r * Math.cos(a), z = r * Math.sin(a);
    pos.push(x, yf(r), z); uv.push(x, z);
  }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const A = i * (na + 1) + j, B = A + 1, C = A + na + 1, D = C + 1; idx.push(A, C, B, B, C, D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// vertical band at radius r between y0..y1 over angles a0..a1
export function ringGeo(r, y0, y1, a0, a1, na = 128) {
  const pos = [], idx = [];
  for (let j = 0; j <= na; j++) { const a = a0 + (a1 - a0) * j / na; pos.push(r * Math.cos(a), y0, r * Math.sin(a), r * Math.cos(a), y1, r * Math.sin(a)); }
  for (let j = 0; j < na; j++) { const A = j * 2; idx.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function palm(kit, parent, [x, y, z], s = 1, lean = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 7, 7), kit.mat(0x9a7a55)); trunk.position.y = 3.5; trunk.castShadow = true; g.add(trunk);
  const crown = new THREE.Group(); crown.position.y = 7; g.add(crown);
  const fm = kit.mat(0x5f9a45);
  for (let k = 0; k < 8; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k * Math.PI / 4; crown.add(piv);
    const f = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.9), fm); f.position.x = 1.7; f.rotation.z = -0.45; f.castShadow = true; piv.add(f);
  }
  g.rotation.z = lean; g.userData.crown = crown; return g;
}
export function umbrella(kit, parent, [x, y, z], color) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.rod(g, [0, 0, 0], [0, 2.6, 0], 0.06, 0xeeeeee);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.8, 8), kit.mat(color)); top.position.y = 2.7; top.castShadow = true; g.add(top);
  return g;
}
// generic 4-legged lattice tower (height h)
export function latticeTower(kit, parent, h, color = 0x8a6a4f) {
  const g = new THREE.Group(); parent.add(g); const segs = [];
  const half = y => 0.3 * h * Math.pow(1 - y / h, 1.6) + 0.02 * h;
  const lv = 9;
  for (let k = 0; k < lv; k++) {
    const y0 = h * k / lv, y1 = h * (k + 1) / lv, a = half(y0), b = half(y1);
    const c0 = [[a, a], [-a, a], [-a, -a], [a, -a]].map(([x, z]) => new THREE.Vector3(x, y0, z));
    const c1 = [[b, b], [-b, b], [-b, -b], [b, -b]].map(([x, z]) => new THREE.Vector3(x, y1, z));
    for (let q = 0; q < 4; q++) { segs.push([c0[q], c1[q]], [c1[q], c1[(q + 1) % 4]], [c0[q], c1[(q + 1) % 4]]); }
  }
  instRods(g, kit.mat(color), segs, h * 0.012);
  return g;
}

// camera-facing sun disc with rays (not an overlay label)
export function sunSprite() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.translate(N / 2, N / 2);
  g.fillStyle = 'rgba(255,214,90,0.85)';
  for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-10, 52); g.lineTo(0, 124); g.lineTo(10, 52); g.fill(); }
  const gr = g.createRadialGradient(0, 0, 10, 0, 0, 56); gr.addColorStop(0, '#fffbe6'); gr.addColorStop(0.7, '#ffe066'); gr.addColorStop(1, 'rgba(255,200,60,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.renderOrder = 5;
  return s;
}

// screen-space HUD labels. add(sprite, t0, t1, yTop (0 = top of frame), frac = height share, x = -1..1)
export function hud(camera) {
  const items = [];
  const f = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();
  return {
    add(spr, t0, t1, yTop, frac = 0.08, x = 0) { spr.visible = false; const it = { spr, t0, t1, yTop, frac, x }; items.push(it); return it; },
    items,
    place(t, pop) {
      camera.updateMatrixWorld(); camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1); right.setFromMatrixColumn(camera.matrixWorld, 0);
      const dist = 8, half = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      for (const h of items) {
        const on = t >= h.t0 && t < h.t1; h.spr.visible = on; if (!on) continue;
        const s = h.spr, ar = s.userData.baseScale.x / s.userData.baseScale.y;
        const hh = 2 * half * h.frac * pop(t, h.t0);
        s.scale.set(hh * ar, hh, 1);
        s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, (1 - 2 * (h.yTop + h.frac / 2)) * half).addScaledVector(right, h.x * half);
        s.visible = hh > 1e-3;
      }
    },
  };
}

// QA: warn about overlays in the caption band (42-58% of height) and the camera inside geometry
export function qaCheck(scene, camera, inside) {
  const last = {}, v = new THREE.Vector3();
  const warn = (k, t, msg) => { if (last[k] === undefined || t - last[k] > 0.5) { last[k] = t; console.error(`QA ${msg} @${t.toFixed(2)}`); } };
  return t => {
    const p = camera.position;
    if (p.y < SEA + 0.8) warn('water', t, `camera near water y=${p.y.toFixed(2)}`);
    const why = inside(p, t); if (why) warn('inside', t, `camera inside ${why} ${p.toArray().map(a => a.toFixed(1))}`);
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const p0 = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld), c = o.center;
      let minY = 9, maxY = -9, minX = 9, maxX = -9;
      for (const [sx, sy] of [[-c.x, -c.y], [1 - c.x, -c.y], [-c.x, 1 - c.y], [1 - c.x, 1 - c.y]]) {
        v.copy(p0).addScaledVector(right, sx * ws.x).addScaledVector(up, sy * ws.y).project(camera);
        if (v.z > 1) return; minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      if (maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return;
      const top = (1 - maxY) / 2, bot = (1 - minY) / 2;
      if (bot > 0.42 && top < 0.58) warn('band' + o.id, t, `label in caption band "${o.userData.txt || o.id}" ${top.toFixed(2)}-${bot.toFixed(2)}`);
    });
  };
}

// Bonneville fish ladder helpers. canvasTex / rnd / speckTex / instYXZ / withFollow / placeHud / headPivot copied from earlier
// project libs (not imported). softWaterTex / streakTex / fishGeometry / cardTex are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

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

// brick courses, low contrast (white-ish base, tinted by material colour)
// low-contrast water ripples (light base, tinted by material colour)
export function softWaterTex(seed = 2, a = 0.12) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(236,242,244)'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 190; n++) {
      const x = r() * w, y = r() * h, l = 20 + r() * 50;
      g.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${a * (1 + r())})` : `rgba(90,120,130,${a * (0.6 + r() * 0.6)})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 4, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
// streaks for falling / rushing water (streaks run along v)
export function streakTex(seed = 3, a = 0.22) {
  const r = rnd(seed);
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = 'rgb(240,247,249)'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 70; n++) {
      const x = r() * w, y = r() * h, l = 30 + r() * 90;
      g.fillStyle = r() > 0.4 ? `rgba(150,190,200,${a * (0.5 + r())})` : `rgba(255,255,255,${a * 2})`;
      for (const dy of [-h, 0, h]) g.fillRect(x, y + dy, 2 + r() * 4, l);
    }
  });
}
// a low-poly salmon, nose at +x, ~1 m long, dark back / pale belly via vertex colours, dark eyes
export function fishGeometry(mergeGeometries) {
  const body = new THREE.SphereGeometry(0.5, 12, 8); body.scale(1.0, 0.3, 0.2);
  const tail = new THREE.ConeGeometry(0.17, 0.3, 4); tail.rotateZ(Math.PI / 2); tail.scale(1, 1, 0.25); tail.translate(-0.56, 0, 0);
  const dors = new THREE.ConeGeometry(0.07, 0.16, 4); dors.scale(1.4, 1, 0.3); dors.translate(0.02, 0.17, 0);
  const eyes = [1, -1].map(s => { const e = new THREE.SphereGeometry(0.035, 6, 4); e.translate(0.36, 0.035, 0.068 * s); return e; });
  const parts = [body, tail, dors, ...eyes].map((g, gi) => {
    const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv');
    const p = n.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      if (gi >= 3) c.setRGB(0.05, 0.05, 0.06);
      else { const k = Math.min(1, Math.max(0, (p.getY(i) + 0.08) / 0.2)); c.setRGB(0.86, 0.84, 0.82).lerp(new THREE.Color(0.2, 0.26, 0.32), k); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    n.setAttribute('color', new THREE.BufferAttribute(col, 3)); return n;
  });
  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  return geo;
}
// a hand-written arrivals card
export function cardTex(text) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#1c2a4a'; g.font = '800 92px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6);
  });
}
// digital tally display
export function counterTex() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 128; const g = c.getContext('2d');
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  let last = null;
  tx.userData.set = v => {
    if (v === last) return; last = v;
    g.fillStyle = '#10181c'; g.fillRect(0, 0, 384, 128);
    g.fillStyle = '#7dffb0'; g.font = '800 86px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(v).padStart(6, '0').replace(/(\d{3})$/, ',$1'), 192, 70); tx.needsUpdate = true;
  };
  return tx;
}
// board-formed concrete: panel seams, lift lines, tie holes, faint stains (low-moderate contrast)
export function formworkTex(seed = 21) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(236,234,230)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,115,105' : '255,255,255'},${0.05 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 50, 12 + r() * 40, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.08)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
    g.fillStyle = 'rgba(70,66,60,0.28)';
    for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3);
    for (let row = 0; row < 4; row++) for (let x = (row % 2) * 64; x < w; x += 128) g.fillRect(x, row * 64, 3, 64);
    g.fillStyle = 'rgba(60,56,50,0.35)';
    for (let row = 0; row < 4; row++) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x + (row % 2) * 16, row * 64 + 32, 2.2, 0, 7); g.fill(); }
  });
}
// wooden floor planks
export function plankTex(seed = 22) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 32) { const v = 190 + Math.floor(r() * 40); g.fillStyle = `rgb(${v},${v - 40},${v - 85})`; g.fillRect(0, y, w, 32); g.fillStyle = 'rgba(60,40,20,0.35)'; g.fillRect(0, y, w, 2); const xo = r() * w; g.fillRect(xo, y, 2, 32); }
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(80,50,30,0.08)'; g.fillRect(r() * w, r() * h, 20 + r() * 40, 1.5); }
  });
}
// world-space (box-projected) texturing for a MeshStandardMaterial; works with instancing. tile = metres per repeat
export function worldMat(map, tile, params = {}) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, ...params });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTile = { value: 1 / tile };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vec4 wp4 = vec4(transformed, 1.0); vec3 wn0 = objectNormal;
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4; wn0 = mat3(instanceMatrix) * wn0;
      #endif
      wp4 = modelMatrix * wp4; vWP = wp4.xyz; vWN = normalize(mat3(modelMatrix) * wn0);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uTile;')
      .replace('#include <map_fragment>', `vec3 an = abs(vWN); vec2 tuv = (an.x > an.y && an.x > an.z) ? vWP.zy : ((an.y > an.z) ? vWP.xz : vWP.xy);
      diffuseColor *= texture2D(map, tuv * uTile);`);
  };
  m.customProgramCacheKey = () => 'worldMat';
  return m;
}

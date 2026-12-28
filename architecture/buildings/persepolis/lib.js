// Persepolis helpers. withFollow / screenPlace / inst / stoneTex / speckTex adapted from golconda-fort/lib.js;
// new: polygonal masonry texture, fluted column texture, relief texture, horse, double-bull capital.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox in -1..1 (fraction of half width), oy in -1.78..1.78, frac = height / frame width.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

const rnd = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const canvasTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

export function speckTex(base, cols, { n = 600, rmin = 4, rmax = 16, seed = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < n; k++) {
    const x = r() * 256, y = r() * 256, rad = rmin + r() * (rmax - rmin); g.fillStyle = cols[k % cols.length];
    for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rad, rad * 0.7, r() * 3, 0, 6.3); g.fill(); }
  }
  return canvasTex(c);
}

// Big fitted polygonal blocks with dark hairline joints (the terrace retaining wall).
export function polyTex(base, seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#3c3026'; g.fillRect(0, 0, 512, 512);
  const rows = 4, rh = 512 / rows;
  for (let row = 0; row < rows; row++) {
    let x = -r() * 60;
    const y0 = row * rh, y1 = y0 + rh;
    while (x < 512) {
      const w = 70 + r() * 110, sk1 = (r() - 0.5) * 40, sk2 = (r() - 0.5) * 40, v = (r() - 0.5) * 46;
      const tl = [x + sk1 + 3, y0 + 3], tr = [x + w + sk2 - 3, y0 + 3], br = [x + w - sk2 - 3, y1 - 3], bl = [x - sk1 + 3, y1 - 3];
      g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.9 | 0})`;
      for (const dx of [0, 512, -512]) {
        g.beginPath(); g.moveTo(tl[0] + dx, tl[1]); g.lineTo(tr[0] + dx, tr[1]); g.lineTo(tr[0] + dx + 6, (y0 + y1) / 2 - 10); g.lineTo(br[0] + dx, br[1]); g.lineTo(bl[0] + dx, bl[1]); g.lineTo(bl[0] + dx - 5, (y0 + y1) / 2 + 8); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,245,225,0.18)'; g.fillRect(tl[0] + dx + 4, tl[1] + 2, w - 14, 5);
        g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.9 | 0})`;
      }
      for (let s = 0; s < 6; s++) { g.fillStyle = `rgba(70,60,50,${0.12 + r() * 0.15})`; g.fillRect(x + 10 + r() * (w - 30), y0 + 10 + r() * (rh - 30), 3 + r() * 10, 2 + r() * 6); }
      x += w;
    }
  }
  return canvasTex(c);
}

// Paving slabs for the terrace top
export function paveTex(base, seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#8f7f68'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) for (let x = (y / 64) % 2 ? -32 : 0; x < 256; x += 64) {
    const v = (r() - 0.5) * 30; g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`;
    g.fillRect(x + 2, y + 2, 60, 60); if (x < 0) g.fillRect(x + 256 + 2, y + 2, 60, 60);
  }
  return canvasTex(c);
}

// Vertical flutes for column shafts
export function fluteTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  for (let k = 0; k < 16; k++) {
    const gr = g.createLinearGradient(k * 16, 0, k * 16 + 16, 0);
    gr.addColorStop(0, '#9c8c76'); gr.addColorStop(0.45, '#e4d6bd'); gr.addColorStop(1, '#a89780');
    g.fillStyle = gr; g.fillRect(k * 16, 0, 16, 64);
  }
  return canvasTex(c);
}

// Relief panel: registers of marching figures carrying gifts, separated by cypress trees
export function reliefTex(seed = 9) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#cdb994'; g.fillRect(0, 0, 1024, 256);
  const regH = 256 / 3;
  for (let reg = 0; reg < 3; reg++) {
    const y0 = reg * regH;
    g.fillStyle = '#a38e6c'; g.fillRect(0, y0 + regH - 6, 1024, 6);
    let x = 10 + reg * 22;
    while (x < 1010) {
      if (r() < 0.16) { // cypress
        g.fillStyle = '#7d6a4f'; g.beginPath(); g.moveTo(x, y0 + regH - 8); g.quadraticCurveTo(x - 9, y0 + 30, x, y0 + 6); g.quadraticCurveTo(x + 9, y0 + 30, x, y0 + regH - 8); g.fill(); x += 26; continue;
      }
      const sh = '#7a6548', hi = '#e6d6b6';
      g.fillStyle = sh; g.fillRect(x - 6, y0 + 30, 12, regH - 40); // robe
      g.beginPath(); g.arc(x, y0 + 22, 7, 0, 6.3); g.fill(); // head
      g.fillStyle = hi; g.fillRect(x - 5, y0 + 31, 3, regH - 44);
      g.fillStyle = sh; const gift = r();
      if (gift < 0.33) { g.fillRect(x + 7, y0 + 36, 10, 10); } // box
      else if (gift < 0.66) { g.beginPath(); g.ellipse(x + 12, y0 + 40, 6, 9, 0, 0, 6.3); g.fill(); } // vessel
      else { g.fillRect(x + 8, y0 + regH - 26, 22, 10); g.fillRect(x + 26, y0 + regH - 34, 5, 10); } // animal
      x += 34 + r() * 8;
    }
  }
  return canvasTex(c);
}

// Horse facing +x, ~2.4 m tall with rider. userData.walk(t, on)
export function horse(kit, parent, coat = 0x8a5a3a, riderOn = true) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(coat), dark = kit.mat(0x3a2a20);
  const body = kit.box(g, [2.0, 0.8, 0.7], 0, [0, 1.15, 0], { material: m });
  const neck = new THREE.Group(); neck.position.set(0.85, 1.75, 0); g.add(neck);
  const nk = kit.box(neck, [0.35, 1.0, 0.4], 0, [0.15, -0.1, 0], { material: m }); nk.rotation.z = -0.5;
  const head = kit.box(neck, [0.8, 0.35, 0.34], 0, [0.6, 0.35, 0], { material: m }); head.rotation.z = -0.35;
  kit.box(neck, [0.5, 0.6, 0.08], 0, [0.05, 0.0, 0], { material: dark }).rotation.z = -0.5;
  const tail = kit.box(g, [0.15, 0.8, 0.15], 0, [-1.05, 1.0, 0], { material: dark }); tail.rotation.z = -0.4;
  const legs = [];
  for (const [x, z] of [[0.75, 0.22], [0.75, -0.22], [-0.75, 0.22], [-0.75, -0.22]]) {
    const l = new THREE.Group(); l.position.set(x, 1.0, z); g.add(l);
    kit.box(l, [0.16, 1.0, 0.16], 0, [0, -1.0, 0], { material: m });
    legs.push(l);
  }
  let rider = null;
  if (riderOn) { rider = kit.person(g, [-0.1, 1.45, 0], 0.95); kit.box(g, [0.9, 0.12, 0.8], 0xa0302a, [-0.1, 1.5, 0]); }
  g.userData = {
    legs, neck, rider,
    walk(t, on = true, sp = 7) {
      legs.forEach((l, k) => (l.rotation.z = on ? Math.sin(t * sp + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.45 : 0));
      neck.rotation.z = on ? Math.sin(t * sp * 2) * 0.06 : 0;
    },
  };
  return g;
}

// Double-bull capital: two bull foreparts back to back along x, a saddle on top for a beam running along z.
export function bullCapital(kit, mats) {
  const g = new THREE.Group();
  const { bull, dark, horn } = mats;
  kit.box(g, [1.6, 0.5, 1.6], 0, [0, 0, 0], { material: dark }); // abacus/impost
  for (const s of [1, -1]) {
    const b = new THREE.Group(); b.position.set(1.1 * s, 0.5, 0); b.scale.x = s; g.add(b);
    kit.box(b, [1.5, 1.1, 1.1], 0, [0.15, 0, 0], { material: bull }); // chest
    kit.box(b, [0.8, 0.75, 0.75], 0, [1.15, 0.55, 0], { material: bull }); // head
    kit.box(b, [0.4, 0.45, 0.6], 0, [1.55, 0.5, 0], { material: dark }); // muzzle
    for (const z of [0.4, -0.4]) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 6), horn); h.position.set(1.0, 1.05, z); h.rotation.set(z > 0 ? 0.5 : -0.5, 0, 0.3); b.add(h);
      kit.box(b, [0.3, 0.75, 0.3], 0, [0.75, -0.75, z * 0.8], { material: bull }); // folded front legs
    }
  }
  kit.box(g, [1.3, 0.18, 1.6], 0, [0, 1.1, 0], { material: dark }); // saddle between the heads
  return g;
}

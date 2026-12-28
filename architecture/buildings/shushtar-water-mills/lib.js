// Shushtar helpers: palms, waterfalls, HUD labels, follow shots.
import * as THREE from 'three';

// ---------- layout (metres). Cliff face along z = 0 facing +z (south); plateau (town) at y = CLIFF_H for z < 0.
export const CLIFF_H = 30;
export const RIVER = { z0: 0, z1: 110 };              // the Karun at the foot of the cliff, flowing toward +x
export const WEIR_X = -170;                           // Band-e Kaisar across the river
export const CANAL = { z0: -20, z1: -8, x1: 108 };   // Gargar canal on the clifftop, blocked at x1
export const MILL = { x0: 20, x1: 100, y0: 14, y1: 21, depth: 11, xs: [30, 45, 60, 75, 90], w: 9 };

// date palm (~8-11 m); userData.sway(t)
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const trunkM = kit.mat(0x8a6a48), frondM = kit.mat(0x5d8f3c), frond2 = kit.mat(0x4c7c32);
  const lean = 0.06 + 0.06 * Math.sin(seed * 3.1), dir = seed * 2.4;
  for (let k = 0; k < 3; k++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.26 - k * 0.03, 0.34 - k * 0.03, 3.1, 6), trunkM);
    seg.position.set(Math.cos(dir) * lean * 3.1 * (k + 0.5), 3.1 * (k + 0.5), Math.sin(dir) * lean * 3.1 * (k + 0.5));
    seg.rotation.z = -Math.cos(dir) * lean; seg.rotation.x = Math.sin(dir) * lean; seg.castShadow = true; g.add(seg);
  }
  const crown = new THREE.Group(); crown.position.set(Math.cos(dir) * lean * 9.3, 9.2, Math.sin(dir) * lean * 9.3); g.add(crown);
  for (let k = 0; k < 9; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 9 * Math.PI * 2 + seed; crown.add(piv);
    const arm = new THREE.Group(); arm.rotation.z = -0.35 - (k % 3) * 0.18; piv.add(arm);
    const f = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.07, 0.8), k % 2 ? frondM : frond2); f.position.x = 1.8; f.castShadow = true; arm.add(f);
  }
  g.userData.sway = t => { crown.rotation.z = Math.sin(t * 1.3 + seed) * 0.05; crown.rotation.x = Math.cos(t * 1.1 + seed) * 0.04; };
  return g;
}

// Falling water: translucent sheet + tumbling foam blocks. userData.update(t, k) with k = flow 0..1
const fallSheetM = new THREE.MeshStandardMaterial({ color: 0x8fd0ea, transparent: true, opacity: 0.78, roughness: 0.3, emissive: 0x2a6f8f, emissiveIntensity: 0.25 });
const foamM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xbfe6f5, emissiveIntensity: 0.25 });
const foamGeo = new THREE.BoxGeometry(1, 1, 1), splashGeo = new THREE.IcosahedronGeometry(1, 0);
export function fall(parent, [x, yTop, z], yBot, w = 2.2, seed = 1, outward = 1.2) {
  const g = new THREE.Group(); parent.add(g);
  const H = yTop - yBot;
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, 1, 0.35), fallSheetM); g.add(sheet);
  const drops = [];
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const n = Math.max(8, Math.round(H * 1.3));
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(foamGeo, foamM); const s = 0.35 + rnd() * 0.45; m.scale.set(s, s * 1.6, s);
    m.userData = { ph: rnd(), dx: (rnd() - 0.5) * w * 0.9, sp: 0.8 + rnd() * 0.5 }; g.add(m); drops.push(m);
  }
  const splash = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(splashGeo, foamM); m.userData.ph = i / 5; g.add(m); splash.push(m); }
  g.userData.update = (t, k) => {
    g.visible = k > 0.01; if (!g.visible) return;
    const len = H * k;                                   // water front descends as flow starts
    sheet.scale.y = Math.max(0.01, len); sheet.position.set(x, yTop - len / 2, z + outward * 0.5);
    drops.forEach(m => {
      const u = (m.userData.ph + t * m.userData.sp * 14 / H) % 1;
      const d = u * H; m.visible = d < len;
      m.position.set(x + m.userData.dx, yTop - d, z + outward * Math.sqrt(u) + 0.3);
      m.rotation.set(t * 3 + m.userData.ph * 6, 0, t * 2);
    });
    splash.forEach((m, i) => {
      const u = (m.userData.ph + t * 1.4) % 1, s = (0.4 + 0.7 * u) * Math.min(0.8, w / 3) * (k > 0.98 ? 1 : 0);
      m.visible = s > 0.01; m.scale.setScalar(Math.max(0.01, s * (1 - u * 0.6)));
      m.position.set(x + Math.sin(i * 2.4) * w * 0.5, yBot + 0.2 + u * 1.2, z + outward + 0.5 + Math.cos(i * 2.4) * 0.8);
    });
  };
  return g;
}

// ---------- HUD labels: sprites placed in screen space (nx, ny in -1..1 of the logical square), height as a fraction of frame width ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(cam, s, nx, ny, hFrac, k = 1, d = 12) {
  cam.updateMatrixWorld();
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(_f);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, nx * half).addScaledVector(_u, ny * half);
  const b = s.userData.hudBase || (s.userData.hudBase = s.scale.clone());
  const hh = hFrac * 2 * half * Math.max(0.001, k);
  s.scale.set(b.x / b.y * hh, hh, 1);
  s.visible = k > 0.001;
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

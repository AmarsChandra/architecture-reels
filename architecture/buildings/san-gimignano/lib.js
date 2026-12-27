// San Gimignano helpers: flat-shaded materials, canvas textures, cypress, cart + mule, parchment scroll.
import * as THREE from 'three';

const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ashlar stone (rows x cols blocks per tile), high contrast so camera moves read as motion
export function stoneTex(rng, base, mortar, seed = 3, rows = 6, cols = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed), bh = 256 / rows, bw = 256 / cols;
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < rows; row++) for (let b = -1; b <= cols; b++) {
    const x = b * bw + (row % 2 ? bw / 2 : 0) + (r() - 0.5) * 8, y = row * bh, v = (r() - 0.5) * 60;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.8 | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    for (let s = 0; s < 4; s++) { g.fillStyle = `rgba(60,45,30,${0.08 + r() * 0.14})`; g.fillRect(x + 6 + r() * (bw - 20), y + 5 + r() * (bh - 14), 4 + r() * 12, 2 + r() * 5); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// terracotta roof tiles (stripes)
export function roofTex(rng, seed = 9) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#b5552f'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) { const v = (r() - 0.5) * 40; g.fillStyle = `rgb(${190 + v | 0},${96 + v * 0.6 | 0},${58 + v * 0.4 | 0})`; g.fillRect(x + 1, 0, 6, 128); }
  for (let y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(80,30,15,0.35)'; g.fillRect(0, y, 128, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function grassTex(rng, seed = 5, base = '#93c472') {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(98,150,72,0.55)' : v < 0.85 ? 'rgba(190,200,120,0.55)' : 'rgba(150,130,100,0.5)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 22, 4 + r() * 12, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,120,50,0.7)' : 'rgba(210,230,170,0.7)'; g.fillRect(r() * 256, r() * 256, 2, 5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// cobbles for streets / piazza
export function cobbleTex(rng, seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#8f8172'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < 256; x += 16) { const v = (r() - 0.5) * 50; g.fillStyle = `rgb(${196 + v | 0},${180 + v | 0},${158 + v | 0})`; g.beginPath(); g.roundRect(x + 2, y + 2, 12, 12, 4); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const texRep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

export function cypress(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 5), fm(kit, 0x6b5038)); tr.position.y = 0.6; g.add(tr);
  const cr = new THREE.Mesh(new THREE.ConeGeometry(1.1, 8, 7), fm(kit, 0x2f5a35)); cr.position.y = 5; cr.castShadow = true; g.add(cr);
  g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g;
}

// mule (faces +x), userData.step(t)
export function mule(kit, parent) {
  const g = new THREE.Group(); parent.add(g); const c = 0x6e5a48;
  kit.box(g, [1.9, 0.9, 0.75], c, [0, 0.95, 0]);
  const neck = kit.box(g, [0.5, 0.9, 0.45], c, [1.05, 1.35, 0]); neck.rotation.z = -0.5;
  kit.box(g, [0.75, 0.4, 0.4], c, [1.45, 1.75, 0]);
  for (const s of [1, -1]) kit.box(g, [0.1, 0.35, 0.12], c, [1.2, 2.05, 0.12 * s]);
  const legs = [];
  for (const [x, z] of [[0.7, 0.25], [0.7, -0.25], [-0.7, 0.25], [-0.7, -0.25]]) legs.push(kit.box(g, [0.18, 0.95, 0.18], 0x4e3e30, [x, 0, z]));
  g.userData.step = t => legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 7 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.35; });
  return g;
}
// two-wheel cart pulled by a mule, loaded with stone blocks (faces +x). userData.step(t)
export function cart(kit, parent, load = 0xd9c9a8) {
  const g = new THREE.Group(); parent.add(g);
  const m = mule(kit, g); m.position.x = 3.2;
  kit.box(g, [3, 0.25, 1.8], 0x8a6038, [0, 0.9, 0]);
  for (const s of [1, -1]) kit.box(g, [3, 0.5, 0.12], 0x7a5434, [0, 1.15, 0.9 * s]);
  for (const s of [1, -1]) kit.rod(g, [1.4, 1.0, 0.6 * s], [2.6, 1.1, 0.35 * s], 0.06, 0x6b4a2e);
  const wheels = [];
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.15, 8), fm(kit, 0x5a3d22)); w.rotation.x = Math.PI / 2; w.position.set(-0.2, 0.65, 1.0 * s); w.castShadow = true; g.add(w); wheels.push(w); }
  for (let i = 0; i < 3; i++) kit.box(g, [0.8, 0.6, 0.7], load, [-0.9 + i * 0.9, 1.05, (i % 2 - 0.5) * 0.6]);
  kit.person(g, [4.2, 0, 0.9], 1);
  g.userData.step = t => { m.userData.step(t); wheels.forEach(w => (w.rotation.y = -t * 3)); };
  return g;
}

// parchment scroll with text, unrolls by scaling Y (mesh origin at top edge)
export function scroll(parent, lines, w = 30, h = 20) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f1e2bd'; g.fillRect(0, 0, 768, 512);
  g.strokeStyle = '#a8874f'; g.lineWidth = 14; g.strokeRect(20, 20, 728, 472);
  g.fillStyle = '#5b3a1c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { g.font = `${i === 0 ? 800 : 700} ${i === 0 ? 100 : 78}px "Poppins"`; g.fillText(l, 384, 130 + i * 130); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, -h / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, fog: false }));
  const rodM = new THREE.MeshBasicMaterial({ color: 0x7a5434, fog: false });
  const rr = h * 0.06;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, w * 1.1, 10), rodM); top.rotation.z = Math.PI / 2;
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, w * 1.1, 10), rodM); bot.rotation.z = Math.PI / 2;
  const grp = new THREE.Group(); grp.add(m, top, bot); parent.add(grp);
  grp.userData.unroll = k => { m.scale.y = Math.max(0.001, k); bot.position.y = -h * k; };
  return grp;
}

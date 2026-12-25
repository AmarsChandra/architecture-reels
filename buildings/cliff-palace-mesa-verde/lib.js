// Cliff Palace helpers: canyon + cliff with a domed alcove, rooms, kivas, ladders, toe holds.
// World: cliff face along x at z ~ 0, facing +z (south, towards the sun). Canyon floor y = 0, z 0..175.
// Mesa top y = TOP for z < 0. Alcove floor y = F, half-width AW, max depth AD, front ceiling height AH.
import * as THREE from 'three';

export const F = 30, TOP = 60, AW = 48, AD = 27, AH = 23, CW = 3, X0 = -66, X1 = 66, BACK = -600;
export const D = x => AD * Math.sqrt(Math.max(0, 1 - (x / AW) ** 2));          // alcove depth at x
export const Hc = x => AH * Math.sqrt(Math.max(0, 1 - (x / (AW + 2)) ** 2));   // ceiling height at the front
const colOf = x => X0 + (Math.floor((x - X0) / CW) + 0.5) * CW;                 // column centre for an x
const bandH = (xc, k) => Hc(xc) * (1 - 0.6 * ((k + 0.5) / 4) ** 2);
export const ROCK = [0xe2b07a, 0xc98a52, 0xd89c62, 0xb97a47, 0xe8c08c];
export const SHALE = 0x8f8676;

// ceiling height (absolute y) above the alcove floor point (x, z); TOP when outside the alcove
export function ceilY(x, z) {
  const xc = colOf(x), d = D(xc);
  if (d < 1 || Math.abs(xc) >= AW || z < -d) return F;
  const f = Math.min(0.999, Math.max(0, -z / d)), k = Math.floor(f * 4);
  return F + bandH(xc, k);
}

export function buildRock(kit, scene, rand) {
  const rockL = new THREE.Group(), rockR = new THREE.Group(); scene.add(rockL, rockR);
  const meshes = [], faceZ = new Map();
  const add = (g, size, color, pos) => { const m = kit.box(g, size, color, pos); meshes.push(m); return m; };
  const col = () => ROCK[Math.floor(rand() * ROCK.length)];
  for (let xc = X0 + CW / 2; xc < X1; xc += CW) {
    const g = xc < 0 ? rockL : rockR;
    const fz = Math.abs(xc) > AW - 2 && Math.abs(xc) < 64 && xc > 0 ? 0 : (rand() - 0.5) * 1.2; // flat face where the toe-hold trail runs
    faceZ.set(Math.round(xc * 10), fz);
    const dep = fz - BACK;
    add(g, [CW, F - 3, dep], col(), [xc, 0, (fz + BACK) / 2]);
    add(g, [CW, 3, dep + 0.3], SHALE, [xc, F - 3, (fz + 0.3 + BACK) / 2]);
    const d = D(xc);
    if (Math.abs(xc) < AW && d > 1) {
      add(g, [CW, TOP - F, -d - BACK], col(), [xc, F, (-d + BACK) / 2]);                     // back wall
      kit.box(g, [CW, 0.15, d + fz], 0xcfae80, [xc, F, (fz - d) / 2]);                         // dusty floor
      for (let k = 0; k < 4; k++) {                                                            // domed ceiling in 4 bands
        const zb = -d * (k + 1) / 4, zf = k === 0 ? fz + 2.6 : -d * k / 4, y0 = F + bandH(xc, k);
        add(g, [CW, TOP - y0, zf - zb], col(), [xc, y0, (zf + zb) / 2]);
      }
    } else add(g, [CW, TOP - F, dep], col(), [xc, F, (fz + BACK) / 2]);
    // desert-varnish streaks + bedding lines on the face (detail for the eye and for motion)
    const zf = fz + 0.06;
    for (const y of [7 + rand() * 2, 14 + rand() * 2, 21 + rand() * 2]) kit.box(g, [CW + 0.02, 0.35, 0.2], 0x8a5a36, [xc, y, zf]);
    if (rand() < 0.75) { const h = 5 + rand() * 14; kit.box(g, [0.5 + rand() * 0.8, h, 0.2], rand() < 0.5 ? 0x5e4030 : 0x7a5238, [xc + (rand() - 0.5) * 1.6, F - 3 - h, zf]); }
    const top0 = Math.abs(xc) < AW && d > 1 ? F + bandH(xc, 0) : F;
    if (rand() < 0.8) { const h = Math.min(TOP - top0 - 0.5, 4 + rand() * 12); if (h > 1) kit.box(g, [0.5 + rand() * 0.9, h, 0.2], 0x5e4030, [xc + (rand() - 0.5) * 1.6, TOP - h, Math.abs(xc) < AW && d > 1 ? fz + 2.66 : zf]); }
    for (const y of [TOP - 4 - rand() * 2]) kit.box(g, [CW + 0.02, 0.3, 0.2], 0x8a5a36, [xc, y, Math.abs(xc) < AW && d > 1 ? fz + 2.66 : zf]);
  }
  // big side masses + shale stripe
  for (const [x0, x1, g] of [[-420, X0, rockL], [X1, 420, rockR]]) {
    add(g, [x1 - x0, F - 3, -BACK], ROCK[1], [(x0 + x1) / 2, 0, BACK / 2]);
    add(g, [x1 - x0, 3, -BACK + 0.3], SHALE, [(x0 + x1) / 2, F - 3, (BACK + 0.3) / 2]);
    add(g, [x1 - x0, TOP - F, -BACK], ROCK[0], [(x0 + x1) / 2, F, BACK / 2]);
    for (let x = x0 + 9; x < x1 - 6; x += 17) add(g, [8 + rand() * 6, 10 + rand() * 40, 1.4], col(), [x, rand() * 8, 0.4]);  // face relief
    for (let x = x0 + 2; x < x1 - 2; x += 2.5 + rand() * 4) { const h = 6 + rand() * 22; kit.box(g, [0.6 + rand() * 1.2, h, 0.3], rand() < 0.5 ? 0x5e4030 : 0x7a5238, [x, rand() < 0.5 ? TOP - h : F - 3 - h, 1.5]); }
    for (const y of [8, 15, 22, 40, 52]) kit.box(g, [x1 - x0, 0.4, 0.3], 0x8a5a36, [(x0 + x1) / 2, y + rand(), 1.45]);
  }
  return { rockL, rockR, meshes, faceZ: x => faceZ.get(Math.round(colOf(x) * 10)) ?? 0 };
}

// one storey of a room block: plastered box, T-door or window on the front, vigas on top storeys
export function roomStorey(kit, mats, [x, y, z], rand, top) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const w = 3.15 + rand() * 0.2, d = 3.2;
  const m = mats[Math.floor(rand() * mats.length)];
  const body = kit.box(g, [w, 2.4, d], 0, [0, 0, 0], { material: m });
  const dark = 0x3a2618;
  if (rand() < 0.5) { kit.box(g, [0.7, 1.1, 0.12], dark, [(rand() - 0.5) * 1.2, 0.25, d / 2]); kit.box(g, [1.2, 0.45, 0.12], dark, [0, 1.25, d / 2]).position.x = g.children[1].position.x; }
  else kit.box(g, [0.55, 0.45, 0.12], dark, [(rand() - 0.5) * 1.6, 1.3, d / 2]);
  if (top) for (let k = -1; k <= 1; k++) kit.box(g, [0.18, 0.18, 0.7], 0x7a5a3c, [k * 1.0, 2.05, d / 2 + 0.25]);
  g.userData.body = body; return g;
}

// wooden ladder from (x, y0, z) up h metres, leaning slightly back (toward -z)
export function ladder(kit, parent, [x, y0, z], h, lean = 0.25) {
  const g = new THREE.Group(); g.position.set(x, y0, z); parent.add(g);
  for (const s of [-0.32, 0.32]) kit.rod(g, [s, 0, 0], [s, h, -h * lean], 0.06, 0x8a6a4a, { shadow: true });
  for (let y = 0.35; y < h; y += 0.4) kit.rod(g, [-0.32, y, -y * lean], [0.32, y, -y * lean], 0.04, 0x8a6a4a);
  return g;
}

// night sky texture with a few stars
export function nightSky() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#0b1430'); gr.addColorStop(0.6, '#1d2d55'); gr.addColorStop(1, '#2b3b66');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) g.fillRect(r() * 256, r() * 300, 1.2, 1.2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Ningbo History Museum helpers: instanced boxes, gable roofs, world-space UVs, wapan + bamboo-concrete
// canvas textures, sloped "mountain" masses, village house, bulldozer, dump truck, follow shots.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, rz?:rotZ, c?:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// unit gable roof: base 1x1 at y=0, ridge along x at height 1
export function gableGeo() {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setZ(i, 0);
  g.computeVertexNormals(); return g;
}

// planar world-ish UVs (metres / scale) so textures tile at a constant size on any box
export function worldUV(geo, scale = 8, offset = [0, 0, 0]) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + offset[0], y = p.getY(i) + offset[1], z = p.getZ(i) + offset[2];
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.push(x / scale, z / scale);
    else if (ax >= az) uv.push(z / scale, y / scale);
    else uv.push(x / scale, y / scale);
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return geo;
}

const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

// wapan: horizontal bands of mixed brick courses and slanted tile courses
export const WAPAN_COLS = ['#8d8a86', '#6f6c69', '#a39a8f', '#7d6a5e', '#94705e', '#5e5a57', '#b3aba0', '#84786b'];
export function wapanTexture(rng, size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const r = rng(808);
  g.fillStyle = '#4c4844'; g.fillRect(0, 0, size, size);
  let y = 0;
  while (y < size) {
    const kind = r(), bh = 34 + Math.floor(r() * 50);
    const base = WAPAN_COLS[Math.floor(r() * WAPAN_COLS.length)];
    if (kind < 0.45) {                          // brick courses
      const ch = 9 + Math.floor(r() * 5);
      for (let yy = y; yy < Math.min(size, y + bh); yy += ch) {
        let x = -Math.floor(r() * 30);
        while (x < size) {
          const w = 16 + Math.floor(r() * 30);
          g.fillStyle = r() < 0.75 ? base : WAPAN_COLS[Math.floor(r() * WAPAN_COLS.length)];
          g.globalAlpha = 0.75 + r() * 0.25; g.fillRect(x + 1, yy + 1, w - 2, ch - 2); x += w;
        }
      }
    } else {                                    // tile courses, slanted (herringbone-ish)
      const dir = r() < 0.5 ? 1 : -1, step = 6 + Math.floor(r() * 4);
      g.save(); g.beginPath(); g.rect(0, y, size, bh); g.clip();
      for (let x = -bh; x < size + bh; x += step) {
        g.strokeStyle = r() < 0.8 ? base : '#3d3a37'; g.globalAlpha = 0.85; g.lineWidth = step - 2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + dir * bh * 0.6, y + bh); g.stroke();
      }
      g.restore();
    }
    g.globalAlpha = 1; g.fillStyle = '#3a3734'; g.fillRect(0, y + bh - 2, size, 3);
    y += bh;
  }
  return tex(c);
}

// concrete poured against split bamboo: fine vertical ribs
export function bambooTexture(rng, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const r = rng(77); g.fillStyle = '#a9a49b'; g.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 8) {
    const v = 140 + Math.floor(r() * 50); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x, 0, 6, size);
    g.fillStyle = 'rgba(40,35,30,0.45)'; g.fillRect(x + 6, 0, 2, size);
    for (let y = Math.floor(r() * 60); y < size; y += 50 + Math.floor(r() * 40)) { g.fillStyle = 'rgba(60,55,45,0.5)'; g.fillRect(x, y, 6, 3); }
  }
  return tex(c);
}

// sloped mass: walls over [x0,x1]x[z0,z1] from y0, top corner heights h = [x0z0, x1z0, x1z1, x0z1];
// lean = [north, south] inset of the top edge (walls lean inward like a ridge). Group 0 = top, group 1 = walls.
export function massGeo(x0, x1, z0, z1, y0, h, lean = [0, 0]) {
  const B = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
  const T = [[x0, h[0], z0 + lean[0]], [x1, h[1], z0 + lean[0]], [x1, h[2], z1 - lean[1]], [x0, h[3], z1 - lean[1]]];
  const pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(T[0], T[3], T[2], T[1]);                  // top
  quad(B[0], B[1], B[2], B[3]);                  // bottom
  quad(B[3], B[2], T[2], T[3]);                  // +z (south)
  quad(B[1], B[0], T[0], T[1]);                  // -z
  quad(B[2], B[1], T[1], T[2]);                  // +x
  quad(B[0], B[3], T[3], T[0]);                  // -x
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.addGroup(0, 6, 0); g.addGroup(6, pos.length / 3 - 6, 1);
  return g;
}
const clampU = x => Math.min(1, Math.max(0, x));
// height of a mass's sloped top at local (x,z)
export function massTop(m, x, z) {
  const u = (x - m.x0) / (m.x1 - m.x0), v = (z - m.z0) / (m.z1 - m.z0);
  const zt0 = m.z0 + (m.lean ? m.lean[0] : 0), zt1 = m.z1 - (m.lean ? m.lean[1] : 0); const v2 = clampU((z - zt0) / (zt1 - zt0));
  return (1 - v2) * ((1 - u) * m.h[0] + u * m.h[1]) + v2 * ((1 - u) * m.h[3] + u * m.h[2]);
}

// whitewashed village house with dark tile gable roof; returns {g, body, roof}
export function house(kit, parent, roofGeo, [x, z], w, d, h, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  const body = kit.box(g, [w, h, d], 0xf1ede4, [0, 0, 0]);
  kit.box(g, [w * 0.18, h * 0.45, 0.1], 0x3b3f45, [w * 0.2, 0, d / 2 + 0.02]);
  kit.box(g, [w * 0.14, h * 0.2, 0.1], 0x3b3f45, [-w * 0.25, h * 0.5, d / 2 + 0.02]);
  const roof = new THREE.Mesh(roofGeo, kit.mat(0x4a4f57)); roof.scale.set(w + 0.8, h * 0.55, d + 0.8); roof.position.y = h; roof.castShadow = roof.receiveShadow = true; g.add(roof);
  kit.box(g, [0.6, h * 0.5, d + 0.9], 0xf1ede4, [w / 2 + 0.1, h - 0.2, 0]);   // horse-head gable walls
  kit.box(g, [0.6, h * 0.5, d + 0.9], 0xf1ede4, [-w / 2 - 0.1, h - 0.2, 0]);
  return { g, body, roof };
}

// yellow bulldozer facing +x; returns group with .blade
export function bulldozer(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [5, 1.0, 3.2], 0x2b2b2b, [0, 0, 0]);
  kit.box(g, [3.6, 1.4, 2.6], 0xf2b632, [-0.3, 1.0, 0]);
  kit.box(g, [1.8, 1.6, 2.2], 0xf2b632, [-0.9, 2.4, 0]);
  kit.box(g, [1.82, 0.8, 2.22], 0x2d3a46, [-0.9, 2.9, 0]);
  const blade = kit.box(g, [0.4, 1.8, 3.8], 0xd99a1e, [3.0, 0, 0]);
  g.userData.blade = blade; return g;
}

// dump truck facing +x; returns group with .bed (pivot)
export function dumpTruck(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 0.5, 2.4], 0x2b2f33, [0, 0.7, 0]);
  kit.box(g, [2.0, 2.2, 2.4], color, [3.0, 1.0, 0]);
  kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [4.02, 2.1, 0]);
  const bed = new THREE.Group(); bed.position.set(-3.8, 1.3, 0); g.add(bed);
  kit.box(bed, [5.6, 1.8, 2.5], 0x7d848b, [2.8, 0, 0]);
  kit.box(bed, [5.0, 0.6, 2.1], 0x8a6a55, [2.8, 1.5, 0]);
  for (const x of [3.0, -1.5, -3.0]) for (const z of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); w.castShadow = true; g.add(w);
  }
  g.userData.bed = bed; return g;
}

// shots with fn(t,u) -> {pos, look}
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
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

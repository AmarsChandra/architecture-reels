// Battersea Power Station helpers: follow-camera shots (pattern from zollverein-shaft-xii/lib.js),
// brick / Art Deco canvas textures, world-UV boxes (so stacked layers tile seamlessly), fluted chimney
// geometry, music-note meshes and a simple low-poly collier ship.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

const canvasTex = (draw, size = 256) => {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
};

function bricks(g, S, base, mortar) {
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  g.fillStyle = mortar;
  for (let y = 0, row = 0; y < S; y += 8, row++) {
    g.fillRect(0, y, S, 2);
    for (let x = (row % 2) * 8; x < S; x += 16) g.fillRect(x, y, 2, 8);
  }
}
// Plain brickwork.
export const brickTex = () => canvasTex((g, S) => bricks(g, S, '#a0583a', '#7f4129'));
// Art Deco brickwork: vertical ribbed piers with tall slit windows between.
export const decoTex = (lit = false) => canvasTex((g, S) => {
  bricks(g, S, '#a65d3d', '#86472e');
  for (let x = 0; x < S; x += 64) {
    g.fillStyle = '#c47a55'; g.fillRect(x, 0, 14, S);              // pier face
    g.fillStyle = '#6f3824'; g.fillRect(x + 14, 0, 4, S);          // pier shadow
    g.fillStyle = lit ? '#ffd27a' : '#2f3a44'; g.fillRect(x + 30, 20, 18, 200);   // slit window
    g.fillStyle = '#c47a55'; for (let y = 60; y < 220; y += 50) g.fillRect(x + 30, y, 18, 4);
  }
});

// Box (bottom at y=0 locally) whose UVs come from world position, so stacked layers line up.
export function worldBox(w, h, d, y0 = 0, tile = 14) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + y0, z = p.getZ(i);
    if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z / tile, y / tile);
    else if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, x / tile, y / tile);
    else uv.setXY(i, x / tile, z / tile);
  }
  uv.needsUpdate = true; return g;
}

// Fluted column: cylinder with `flutes` concave grooves, base at y=0.
export function flutedGeo(r0, r1, h, flutes = 20) {
  const g = new THREE.CylinderGeometry(r1, r0, h, flutes * 4, 1, false); g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 1e-3) continue;
    const a = Math.atan2(z, x), k = 1 - 0.07 * Math.max(0, Math.cos(a * flutes));
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals(); return g;
}

// Music note (quaver) in the XY plane.
export function noteMesh(material, s = 1) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5 * s, 12, 8), material); head.scale.set(1.3, 0.9, 0.6); g.add(head);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 2.2 * s, 0.16 * s), material); stem.position.set(0.55 * s, 1.1 * s, 0); g.add(stem);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.8 * s, 0.22 * s, 0.16 * s), material); flag.position.set(0.9 * s, 1.95 * s, 0); flag.rotation.z = -0.6; g.add(flag);
  return g;
}

// Low-poly collier: black hull, white bridge at the stern, coal heaps in the holds. Bow points +x.
export function collier(kit, parent, coalMat) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [30, 3.2, 7], 0x26282c, [0, -1.2, 0]);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 3.2, 3), kit.mat(0x26282c)); bow.position.set(15, 0.4, 0); bow.scale.set(1.2, 1, 1); g.add(bow);
  kit.box(g, [30.2, 0.5, 7.1], 0x9e3a2c, [0, -1.4, 0]);
  kit.box(g, [6, 4, 6], 0xf2efe8, [-11, 2, 0]);
  kit.box(g, [6.4, 0.6, 6.4], 0x3a3d42, [-11, 6, 0]);
  kit.box(g, [1.6, 3, 1.6], 0x2a2a2f, [-12, 6.4, 0]);
  for (const x of [-3, 5]) {
    kit.box(g, [6.5, 1.0, 5.6], 0x3a3d42, [x, 2, 0]);
    const heap = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), coalMat); heap.scale.set(3, 1.3, 2.5); heap.position.set(x, 3.0, 0); heap.castShadow = true; g.add(heap);
  }
  return g;
}

// Red double-deck bus (generic), length along x.
export function bus(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [10.5, 4.0, 2.5], 0xd8322a, [0, 0.5, 0]);
  for (const y of [1.6, 3.5]) kit.box(g, [10.0, 0.9, 2.56], 0x26303a, [0, y, 0]);
  kit.box(g, [10.6, 0.25, 2.6], 0xf2efe8, [0, 2.75, 0]);
  for (const x of [-3.5, 3.5]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 10), kit.mat(0x1d1d1f)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); }
  return g;
}

// Emissive map for lit windows (matches decoTex layout): black with warm slits.
export const winTex = () => canvasTex((g, S) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 64) { g.fillStyle = '#ffd27a'; g.fillRect(x + 30, 20, 18, 200); g.fillStyle = '#000'; for (let y = 60; y < 220; y += 50) g.fillRect(x + 30, y, 18, 4); }
});
// Corrugated grey cladding for the naive shed.
export const shedTex = () => canvasTex((g, S) => {
  g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 16) { g.fillStyle = '#7d848b'; g.fillRect(x, 0, 6, S); g.fillStyle = '#b3b8bd'; g.fillRect(x + 8, 0, 3, S); }
});
// Glass + mullion texture for the new blocks around the station.
export const glassTex = () => canvasTex((g, S) => {
  g.fillStyle = '#9fb7c8'; g.fillRect(0, 0, S, S);
  g.fillStyle = '#e8e4dc'; for (let k = 0; k < S; k += 32) { g.fillRect(0, k, S, 6); g.fillRect(k, 0, 4, S); }
});

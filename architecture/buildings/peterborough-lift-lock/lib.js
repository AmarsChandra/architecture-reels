// Peterborough Lift Lock helpers: layout constants, water texture, boats, ducks, HUD placement, follow shots, beams.
// 1 unit = 1 m. Canal runs along +X. Lower canal water y = 0 (x < -23), upper canal water y = 19.8 (x > 23).
// The two tubs (caissons) sit side by side at z = -TZ (tub A) and z = +TZ (tub B), between x = -21.6 and 21.6.
import * as THREE from 'three';

export const LOW = 0, UP = 19.8, LG = 1.5, HG = 21.3, CLX = 23;
export const TL = 43, HL = 21.5, TW = 10, TZ = 8.7, CH = 17;     // tub length / half, width, centre z, channel half-width
export const PITF = -5, RAMR = 1.15, CYLR = 1.6, RL = 22, PIPEY = -27, CYLB = -28.5;
export const TOP = UP - 0.3;                                       // tub water level when parked at the top (30 cm below the canal)
export const BX = 23, BZ = 48, BBOT = -34;                         // cutaway soil block: |x| < BX, |z| < BZ

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export function waterTex(rng, seed, base, rep) {
  const wc = document.createElement('canvas'); wc.width = wc.height = 512; const gx = wc.getContext('2d'), wr = rng(seed);
  gx.fillStyle = base; gx.fillRect(0, 0, 512, 512);
  for (let n = 0; n < 900; n++) { const x = wr() * 512, y = wr() * 512, l = 14 + wr() * 46, h = 3 + wr() * 4, light = wr() > 0.45; gx.fillStyle = light ? 'rgba(200,232,242,0.45)' : 'rgba(30,80,110,0.38)';
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) gx.fillRect(x + ox, y + oy, l, h); }
  const tx = new THREE.CanvasTexture(wc); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}

// Pleasure boat; length ~ 7*s along local X, bow at +X; waterline at local y = 0
export function boat(kit, parent, color = 0xffffff, kind = 0, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const hullM = kit.mat(color);
  kit.box(g, [5.6, 1.1, 2.4], 0, [-0.3, -0.75, 0], { material: hullM });
  const bow = kit.box(g, [1.7, 1.1, 1.7], 0, [2.4, -0.75, 0], { material: hullM }); bow.rotation.y = Math.PI / 4;
  kit.box(g, [6.0, 0.16, 2.5], 0x2d3a46, [-0.2, 0.33, 0]);
  if (kind === 0) { kit.box(g, [2.4, 1.2, 1.9], 0xf4f4f0, [-0.6, 0.45, 0]); kit.box(g, [2.45, 0.4, 1.95], 0x3b5266, [-0.6, 1.05, 0]); }
  else if (kind === 1) { const w = kit.box(g, [0.15, 0.7, 2.0], 0x9fc7de, [0.7, 0.45, 0]); w.rotation.z = -0.4; kit.box(g, [1.0, 0.5, 0.9], 0xeeeeee, [-1.4, 0.45, 0.4]); }
  else { kit.box(g, [3.2, 1.3, 2.0], 0xf4f4f0, [-0.8, 0.45, 0]); kit.box(g, [3.25, 0.45, 2.05], 0x3b5266, [-0.8, 1.1, 0]); kit.box(g, [1.8, 0.9, 1.7], 0xf4f4f0, [-1.2, 1.75, 0]); kit.box(g, [0.1, 1.2, 0.1], 0xdddddd, [-1.6, 2.6, 0]); }
  g.scale.setScalar(s); return g;
}

// Duck: body along +X, waterline at y = 0
export function duck(kit, parent, body, head, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), kit.mat(body)); b.scale.set(1.3, 0.75, 0.9); b.position.y = 0.15; b.castShadow = true; g.add(b);
  const t = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 6), kit.mat(body)); t.rotation.z = Math.PI / 2 + 0.6; t.position.set(-0.62, 0.35, 0); g.add(t);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), kit.mat(head)); h.position.set(0.45, 0.65, 0); h.castShadow = true; g.add(h);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.2), kit.mat(0xf08a24)); bk.position.set(0.78, 0.6, 0); g.add(bk);
  for (const sd of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0x111111)); e.position.set(0.66, 0.74, sd * 0.17); g.add(e); }
  g.scale.setScalar(s); return g;
}

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`; hFrac = height / frame width
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}

// Instanced beams: list of [A,B,w,h]
const _UP = new THREE.Vector3(0, 1, 0), BEAM = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export function beams(parent, list, material) {
  const im = new THREE.InstancedMesh(BEAM, material, Math.max(1, list.length)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  list.forEach(([A, B, w, h], i) => { const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), Ln = d.length(); Q.setFromUnitVectors(_UP, d.normalize()); S.set(w, Ln, h ?? w); M.compose(a, Q, S); im.setMatrixAt(i, M); });
  im.count = list.length; im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
// Instanced boxes: list of [cx,cy,cz,w,h,d]
export function boxes(parent, list, material, shadow = true) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length)), M = new THREE.Matrix4();
  list.forEach(([x, y, z, w, h, d], i) => { M.makeScale(w, h, d); M.setPosition(x, y, z); im.setMatrixAt(i, M); });
  im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im;
}
// Instanced round trees: [x,y,z,s]
export function trees(parent, list) {
  const n = Math.max(1, list.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 5).translate(0, 1.3, 0), new THREE.MeshStandardMaterial({ color: 0x6e5038, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.3, 0).translate(0, 4.0, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const crown2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0).translate(0.9, 5.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5f9a45, 0x6faa55, 0x4f8a3d, 0x7fb860, 0x588f42];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % 6.28, 0); Q.setFromEuler(E); S.set(s, s * (0.9 + (i % 4) * 0.1), s); P.set(x, y - 0.2, z);
    M.compose(P, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown2.setMatrixAt(i, M);
    c.setHex(TONES[i % 5]); crown.setColorAt(i, c); crown2.setColorAt(i, c.offsetHSL(0, 0, 0.04));
  });
  trunk.count = crown.count = crown2.count = list.length;
  [trunk, crown, crown2].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return [trunk, crown, crown2];
}
export const TREE_TOP = 7, TREE_R = 2.4;

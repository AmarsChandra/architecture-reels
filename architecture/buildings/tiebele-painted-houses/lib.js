// Tiébélé helpers: follow-camera shots with a post hook, screen-space overlays, Sahel props,
// Kassena painted-wall textures and house builders. (follow/screenPlace/props copied from gando-primary-school/lib.js)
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

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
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
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// Scale a box geometry's u coordinate (so a repeating texture tiles along its length) and shift it.
export function tileU(geo, rep, shift = 0) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep + shift); return geo; }

// ---------- village props ----------
export function baobab(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const bm = kit.mat(0x8f7b68);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 6, 9), bm); t.position.y = 3; t.castShadow = true; g.add(t);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05, b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 3.2, 6), bm);
    b.position.set(Math.cos(a) * 1.2, 7, Math.sin(a) * 1.2); b.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); b.castShadow = true; g.add(b);
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), kit.mat(0x7f9a4a)); l.position.set(Math.cos(a) * 2.4, 8.4, Math.sin(a) * 2.4); l.castShadow = true; g.add(l);
  }
  return g;
}
export function acacia(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 3.4, 6), kit.mat(0x6b5440)); t.position.y = 1.7; t.rotation.z = 0.12; t.castShadow = true; g.add(t);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.8, 0.9, 9), kit.mat(0x6f8f3e)); c.position.set(0.3, 3.6, 0); c.castShadow = true; g.add(c);
  return g;
}
// Donkey cart facing +x
export function donkeyCart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const dm = kit.mat(0x8a7d70);
  kit.box(g, [1.3, 0.6, 0.45], 0, [1.6, 0.7, 0], { material: dm });
  kit.box(g, [0.45, 0.4, 0.3], 0, [2.4, 1.05, 0], { material: dm });
  for (const [dx, dz] of [[1.1, 0.15], [1.1, -0.15], [2.0, 0.15], [2.0, -0.15]]) kit.box(g, [0.1, 0.7, 0.1], 0, [dx, 0, dz], { material: dm });
  kit.box(g, [1.8, 0.35, 1.2], 0x9a6b3e, [-0.3, 0.6, 0]);
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12), kit.mat(0x3b2e22)); w.rotation.x = Math.PI / 2; w.position.set(-0.3, 0.45, 0.68 * s); g.add(w); }
  kit.person(g, [-0.5, 0.75, 0], 0.85);
  return g;
}
export function bike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  for (const x of [0.55, -0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 14), kit.mat(0x222222)); w.position.set(x, 0.35, 0); g.add(w); }
  kit.box(g, [1.1, 0.08, 0.08], color, [0, 0.62, 0]);
  kit.person(g, [-0.1, 0.45, 0], 0.9);
  return g;
}

// Instanced crowd of faceless people (bodies + heads). set(i, x, y, z, s) then commit().
export function instCrowd(kit, parent, n, color = 0x161616) {
  const body = new THREE.CylinderGeometry(0.22, 0.3, 1.25, 8); body.translate(0, 0.63, 0);
  const head = new THREE.SphereGeometry(0.2, 10, 8); head.translate(0, 1.5, 0);
  const mb = inst(parent, body, kit.mat(color), n), mh = inst(parent, head, kit.mat(color), n);
  const d = new THREE.Object3D();
  return {
    n, mb, mh,
    set(i, x, y, z, s) { d.position.set(x, y, z); d.rotation.set(0, 0, 0); d.scale.setScalar(Math.max(1e-4, s)); d.updateMatrix(); mb.setMatrixAt(i, d.matrix); mh.setMatrixAt(i, d.matrix); },
    commit() { mb.instanceMatrix.needsUpdate = true; mh.instanceMatrix.needsUpdate = true; },
    set visible(v) { mb.visible = v; mh.visible = v; },
  };
}

// ---------- Kassena painted walls ----------
const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
// One tile = about 3 m of wall, full wall height. Red earth, black and white geometric bands.
export function paintTexture(seed = 0) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 384; const g = c.getContext('2d');
  const RED = '#a5452c', DRK = '#2a1a14', WHT = '#efe6d6', OCH = '#b8764a';
  g.fillStyle = OCH; g.fillRect(0, 0, 384, 384);
  // plinth: dark red band with white zigzag
  g.fillStyle = RED; g.fillRect(0, 300, 384, 84);
  g.strokeStyle = WHT; g.lineWidth = 7; g.beginPath();
  for (let x = 0; x <= 384; x += 32) g.lineTo(x, x % 64 ? 318 : 360); g.stroke();
  const v = seed % 4;
  // middle field
  if (v === 0) { // black and white triangles
    for (let x = 0; x < 384; x += 48) for (let r = 0; r < 2; r++) { g.fillStyle = (x / 48 + r) % 2 ? DRK : WHT; g.beginPath(); g.moveTo(x, 110 + r * 90); g.lineTo(x + 24, 200 + r * 90 - 90 * r * 0); g.lineTo(x + 48, 110 + r * 90); g.fill(); }
    g.fillStyle = RED; g.fillRect(0, 200, 384, 16);
  } else if (v === 1) { // checker / woven mat
    for (let x = 0; x < 384; x += 32) for (let y = 100; y < 290; y += 32) { g.fillStyle = ((x + y) / 32) % 2 ? DRK : WHT; g.fillRect(x, y, 32, 32); }
  } else if (v === 2) { // diamonds
    g.fillStyle = WHT; g.fillRect(0, 110, 384, 170);
    for (let x = 0; x < 384; x += 64) { g.fillStyle = DRK; g.beginPath(); g.moveTo(x + 32, 115); g.lineTo(x + 62, 195); g.lineTo(x + 32, 275); g.lineTo(x + 2, 195); g.fill(); g.fillStyle = RED; g.beginPath(); g.moveTo(x + 32, 150); g.lineTo(x + 48, 195); g.lineTo(x + 32, 240); g.lineTo(x + 16, 195); g.fill(); }
  } else { // vertical stripes with chevrons
    for (let x = 0; x < 384; x += 24) { g.fillStyle = (x / 24) % 3 === 0 ? DRK : (x / 24) % 3 === 1 ? WHT : RED; g.fillRect(x, 105, 24, 180); }
    g.strokeStyle = DRK; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= 384; x += 48) g.lineTo(x, x % 96 ? 60 : 90); g.stroke();
  }
  // top border: black and white teeth
  for (let x = 0; x < 384; x += 24) { g.fillStyle = (x / 24) % 2 ? DRK : WHT; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 34); g.lineTo(x + 24, 0); g.fill(); }
  g.fillStyle = DRK; g.fillRect(0, 96, 384, 8); g.fillRect(0, 288, 384, 10);
  return texOf(c);
}
// Bare earth wall (straw flecks)
export function earthTexture(base = '#a8683f') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 160; n++) { g.fillStyle = n % 3 ? 'rgba(70,40,20,0.18)' : 'rgba(230,200,120,0.45)'; const x = r() * 128, y = r() * 128; if (n % 3) g.fillRect(x, y, 3, 3); else { g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillRect(0, 0, 7, 1.2); g.restore(); } }
  return texOf(c);
}
export function thatchTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c3a160'; g.fillRect(0, 0, 128, 128);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 380; n++) { const x = r() * 128, y = r() * 128; g.strokeStyle = ['#a8874a', '#d6b878', '#8f7038'][n % 3]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 14 + r() * 18); g.stroke(); }
  return texOf(c);
}

// Wall piece: bare earth box + slightly larger painted skin (same footprint). Box is centred on x/z, base at y.
export function wallPiece(parent, [w, h, d], [x, y, z], bareMat, paintMat) {
  const gb = new THREE.BoxGeometry(w, h, d); tileU(gb, Math.max(w, d) / 3);
  const b = new THREE.Mesh(gb, bareMat); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; parent.add(b);
  let p = null;
  if (paintMat) { const gp = new THREE.BoxGeometry(w + 0.03, h, d + 0.03); tileU(gp, Math.max(w, d) / 3); p = new THREE.Mesh(gp, paintMat); p.position.set(x, y + h / 2, z); p.receiveShadow = true; parent.add(p); }
  return { b, p };
}
// Round wall: open cylinder + painted skin
export function roundWall(parent, r, h, [x, z], bareMat, paintMat, seg = 20) {
  const circ = 2 * Math.PI * r;
  const gb = new THREE.CylinderGeometry(r, r * 1.03, h, seg, 1, false); tileU(gb, circ / 3);
  const b = new THREE.Mesh(gb, bareMat); b.position.set(x, h / 2, z); b.castShadow = b.receiveShadow = true; parent.add(b);
  let p = null;
  if (paintMat) { const gp = new THREE.CylinderGeometry(r + 0.025, r * 1.03 + 0.025, h, seg, 1, true); tileU(gp, Math.round(circ / 3)); p = new THREE.Mesh(gp, paintMat); p.position.set(x, h / 2, z); p.receiveShadow = true; parent.add(p); }
  return { b, p };
}
// Laterite ground: blotchy red earth, darker patches and light sand (one tile = ~9 m)
export function groundTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c28657'; g.fillRect(0, 0, 256, 256);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 90; n++) { const x = r() * 256, y = r() * 256, rr = 6 + r() * 26; g.fillStyle = ['rgba(150,90,55,0.35)', 'rgba(220,170,120,0.35)', 'rgba(120,70,40,0.25)'][n % 3]; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); } }
  for (let n = 0; n < 500; n++) { g.fillStyle = n % 2 ? 'rgba(90,55,30,0.45)' : 'rgba(240,210,170,0.5)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
  return texOf(c);
}

// Very Large Array helpers. canvasTex / rnd / concreteTex / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot / setRod
// copied from earlier project libs (not imported). desertTex / makeAntenna are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// glulam: lamella stripes running along v (length), across u
// planks / logs (end grain darker)
// CLT panel: crossing layers visible as a board grid
// one storey of facade: vertical timber cladding boards + two windows per tile
export function concreteTex(seed = 4, base = 200) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base},${base - 2},${base - 6})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1600; n++) { const k = r(); g.fillStyle = k > 0.5 ? 'rgba(80,80,80,0.12)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
  });
}

export function uvBox(w, h, d, tw = 2.4, th = 1.2) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
  return geo;
}
export function meshBox(parent, geo, material, [x, y, z], cast = true) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot (a shot may tilt it)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, up } = s.fn(t, u);
      if (up) dir.cam.up.set(...up);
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

// point a unit-height rod (geometry translated so base is at y=0) from A to B; keeps the rod's own x/z thickness
const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(m.userData.r ?? 1, len * k, m.userData.r2 ?? m.userData.r ?? 1);
}


// desert floor: low-contrast sandy speckle, soft blotches
export function desertTex(seed = 3) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#cdb894'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 60; n++) { const x = r() * w, y = r() * h, rr = 10 + r() * 30; g.fillStyle = r() > 0.5 ? 'rgba(160,140,100,0.10)' : 'rgba(225,210,180,0.10)'; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.arc(x + dx, y + dy, rr, 0, 7); g.fill(); } }
    for (let n = 0; n < 1500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(120,100,70,0.10)' : 'rgba(240,228,200,0.12)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  });
}

// One antenna, 1 unit = 1 m. 25 m paraboloid (f = 10 m, depth 3.9 m), elevation axis 16 m above the base.
// root (on the pad) > az (yaw) > el (tilt; dish points along el's +Y). point(dir) aims the dish along a world direction.
export function makeAntenna(THREE, M, scale = 1) {
  const root = new THREE.Group(), az = new THREE.Group(), el = new THREE.Group();
  root.add(az); el.position.y = 16; az.add(el);
  const add = (p, geo, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; p.add(m); return m; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(root, M.leg, M.grey, sx * 4.2, 1.6, sz * 4.2);
  add(root, M.deck, M.grey, 0, 3.7, 0);
  const col = add(root, M.col, M.white, 0, 7.6, 0); col.rotation.y = Math.PI / 4;
  add(az, M.turn, M.grey, 0, 11.4, 0);
  for (const sx of [-1, 1]) add(az, M.yoke, M.white, sx * 3.0, 13.9, 0);
  add(az, M.axle, M.grey, 0, 16, 0).rotation.z = Math.PI / 2;
  const bowl = add(el, M.bowl, M.dish, 0, 2, 0);
  add(el, M.back, M.grey, 0, 1.4, 0);
  add(el, M.rim, M.white, 0, 5.9, 0).rotation.x = Math.PI / 2;
  add(el, M.feed, M.white, 0, 4.6, 0);
  add(el, M.sub, M.white, 0, 11.6, 0);
  const legs = [];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, A = new THREE.Vector3(Math.cos(a) * 11, 5.4, Math.sin(a) * 11), B = new THREE.Vector3(0, 11.6, 0); const m = add(el, M.strut, M.white, 0, 0, 0, false); setRod(m, A, B); legs.push(m); }
  root.scale.setScalar(scale);
  const _d = new THREE.Vector3();
  root.userData = {
    az, el, bowl,
    // aim along world direction (x,y,z), y > 0
    point(x, y, z) { _d.set(x, y, z).normalize(); az.rotation.y = Math.atan2(_d.x, _d.z) - root.rotation.y; el.rotation.x = Math.acos(Math.min(1, Math.max(-1, _d.y))); },
  };
  return root;
}
export function antennaMats(THREE) {
  const pts = []; for (let i = 0; i <= 12; i++) { const r = 12.5 * i / 12; pts.push(new THREE.Vector2(r, r * r / 40)); }
  const g = (geo) => geo;
  return {
    leg: new THREE.BoxGeometry(1.2, 3.2, 1.2), deck: new THREE.BoxGeometry(10, 1, 10),
    col: new THREE.CylinderGeometry(3.4, 4.8, 7.0, 4), turn: new THREE.CylinderGeometry(4, 4, 0.9, 16),
    yoke: new THREE.BoxGeometry(1.6, 5.2, 3.2), axle: new THREE.CylinderGeometry(0.7, 0.7, 7.6, 10),
    bowl: new THREE.LatheGeometry(pts, 28), back: g(new THREE.CylinderGeometry(5.6, 1.5, 3.0, 16, 1, true)),
    rim: new THREE.TorusGeometry(12.5, 0.22, 5, 32), feed: new THREE.CylinderGeometry(0.5, 1.6, 6.5, 10),
    sub: new THREE.CylinderGeometry(1.5, 0.6, 0.7, 12), strut: new THREE.CylinderGeometry(0.13, 0.13, 1, 5).translate(0, 0.5, 0),
    white: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6 }),
    dish: new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.45, side: THREE.DoubleSide }),
    grey: new THREE.MeshStandardMaterial({ color: 0x9a9fa6, roughness: 0.8, side: THREE.DoubleSide }),
  };
}

// Silk Road caravanserai helpers. canvasTex / rnd / instBoxes / withFollow / placeHud / headPivot copied from earlier
// project libs (not imported). bayGeo (pointed-arch bay), camel and miniSerai are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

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

// One arcade bay: a wall panel b wide and H tall with a pointed arch opening w wide (spring hs, apex ht), extruded d deep (along +z).
export function bayGeo(b, H, w, hs, ht, d) {
  const s = new THREE.Shape();
  s.moveTo(-b / 2, 0); s.lineTo(-w / 2, 0); s.lineTo(-w / 2, hs);
  s.quadraticCurveTo(-w / 2, hs + (ht - hs) * 0.62, 0, ht);
  s.quadraticCurveTo(w / 2, hs + (ht - hs) * 0.62, w / 2, hs);
  s.lineTo(w / 2, 0); s.lineTo(b / 2, 0); s.lineTo(b / 2, H); s.lineTo(-b / 2, H); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -d / 2); return g;
}

// low-poly camel with saddle bales. Faces +x. userData.walk(t, on), userData.kneel(k)
export function camel(kit, parent, color = 0xc99c64, load = 0x9a5a3a) {
  const g = new THREE.Group(); parent.add(g);
  const dark = new THREE.Color(color).multiplyScalar(0.82).getHex();
  const body = new THREE.Group(); g.add(body);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), kit.mat(color)); torso.scale.set(1.7, 0.85, 0.75); torso.position.set(0, 1.95, 0); torso.castShadow = true; body.add(torso);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), kit.mat(color)); hump.scale.set(1.15, 0.85, 0.85); hump.position.set(-0.1, 2.55, 0); hump.castShadow = true; body.add(hump);
  const neck = new THREE.Group(); neck.position.set(1.05, 2.05, 0); body.add(neck);
  const n = kit.box(neck, [0.36, 1.25, 0.34], color, [0.32, -0.1, 0]); n.rotation.z = -0.55;
  const head = new THREE.Group(); head.position.set(0.72, 0.95, 0); neck.add(head);
  kit.box(head, [0.72, 0.36, 0.34], color, [0.22, -0.18, 0]);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), kit.mat(0x2a2420)); e.position.set(0.18, 0.08, 0.18 * s); head.add(e); kit.box(head, [0.08, 0.16, 0.06], dark, [-0.05, 0.1, 0.12 * s]); }
  // saddle and bales
  kit.box(body, [1.0, 0.14, 1.05], 0x7a3e2c, [-0.1, 2.78, 0]);
  kit.box(body, [1.25, 0.5, 1.14], [0x9a2a2a, 0x2a4a8a, 0x2a6a4a, 0xb07a1a][Math.abs(Math.round(color)) % 4], [-0.1, 2.2, 0]);
  for (const s of [1, -1]) kit.box(body, [0.95, 0.75, 0.45], load, [-0.1, 1.95, 0.72 * s]);
  kit.box(body, [0.9, 0.35, 0.7], 0xd9c7a0, [-0.1, 2.9, 0]);
  const tail = kit.box(body, [0.1, 0.55, 0.1], dark, [-1.3, 1.6, 0]); tail.rotation.z = 0.3;
  const legs = [];
  for (const [dx, dz] of [[0.75, 0.26], [0.75, -0.26], [-0.75, 0.26], [-0.75, -0.26]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 1.75, dz); body.add(piv);
    kit.box(piv, [0.2, 0.9, 0.2], dark, [0, -0.9, 0]);
    const knee = new THREE.Group(); knee.position.set(0, -0.9, 0); piv.add(knee);
    kit.box(knee, [0.17, 0.85, 0.17], dark, [0, -0.85, 0]);
    legs.push({ piv, knee });
  }
  g.userData.walk = (t, on = true) => legs.forEach((l, i) => { const a = on ? Math.sin(t * 4.2 + (i % 2 ? 0 : Math.PI) + (i > 1 ? Math.PI / 2 : 0)) : 0; l.piv.rotation.z = 0.32 * a; l.knee.rotation.z = on ? Math.max(0, -0.5 * a) : 0; });
  g.userData.kneel = k => { body.position.y = -1.15 * k; legs.forEach(l => { l.piv.rotation.z = 1.45 * k * (l.piv.position.x > 0 ? 1 : 1); l.knee.rotation.z = -2.9 * k; }); };
  g.userData.head = head; g.userData.neck = neck;
  return g;
}

// a small stand-in caravanserai for the chain along the road (square, gate on +z)
export function miniSerai(kit, parent, mat, hw = 20, wh = 7.5) {
  const g = new THREE.Group(); parent.add(g);
  const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  box(2 * hw, wh, 1.6, 0, 0, -hw + 0.8); box(1.6, wh, 2 * hw, -hw + 0.8, 0, 0); box(1.6, wh, 2 * hw, hw - 0.8, 0, 0);
  box(hw - 5.5, wh, 1.6, -(hw + 5.5) / 2, 0, hw - 0.8); box(hw - 5.5, wh, 1.6, (hw + 5.5) / 2, 0, hw - 0.8);
  box(11, 11, 4, 0, 0, hw + 0.4);
  const dk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 7, 0.4), kit.mat(0x5a3e28)); dk.position.set(0, 3.5, hw + 2.45); g.add(dk);
  for (const [x, z] of [[-hw, -hw], [hw, -hw], [-hw, hw], [hw, hw]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, wh + 1.2, 8), mat); c.position.set(x, (wh + 1.2) / 2, z); c.castShadow = true; g.add(c); }
  // inner ring roof
  box(2 * hw - 3.2, 0.5, 5, 0, 4.8, -hw + 4.1); box(2 * hw - 3.2, 0.5, 5, 0, 4.8, hw - 4.1); box(5, 0.5, 2 * hw - 13, -hw + 4.1, 4.8, 0); box(5, 0.5, 2 * hw - 13, hw - 4.1, 4.8, 0);
  return g;
}

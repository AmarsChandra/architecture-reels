// Qinghai-Tibet Railway helpers: follow shots, caption-band guard, HUD labels, instancing (patterns from earlier projects),
// plus embankment prisms, train cars and Tibetan antelope.
import * as THREE from 'three';

// ---------- follow shots + post-camera hooks (pattern from rjukan-sun-mirrors/lib.js) ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// keep world-space sprites out of the caption band (|ndc y| < band)
export function bandGuard(camera, sprites, band = 0.2) {
  const up = new THREE.Vector3(), v = new THREE.Vector3(), f = new THREE.Vector3();
  return () => {
    camera.updateMatrixWorld(); up.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(f);
    for (const s of sprites) {
      if (!s.visible) continue;
      s.updateMatrixWorld();
      const p = new THREE.Vector3().setFromMatrixPosition(s.matrixWorld);
      const d = v.copy(p).sub(camera.position).dot(f); if (d <= camera.near) continue;
      const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const h = s.scale.y, cy = s.center.y;
      const yc = v.copy(p).sub(camera.position).dot(up) / half;
      const top = yc + (1 - cy) * h / half, bot = yc - cy * h / half;
      if (bot > band || top < -band) continue;
      const dUp = band + 0.02 - bot, dDn = -band - 0.02 - top;
      const pr = s.userData.prefer; const dy = pr ? (pr > 0 ? dUp : dDn) : ((top + bot) / 2 >= -0.05 || Math.abs(dUp) < Math.abs(dDn) ? dUp : dDn);
      s.position.addScaledVector(up, dy * half);
      s.updateMatrixWorld();
    }
  };
}

// screen-fixed label riding on the camera: ndcY in -1..1, hN = height in ndc units
export function hud(kit, camera, text, ndcY, hN, opts = {}, ndcX = 0, dist = 10) {
  const half = dist * Math.tan(THREE.MathUtils.degToRad(50 / 2));
  const s = kit.label(camera, text, [ndcX * half, ndcY * half, -dist], hN * half, { depthTest: false, ...opts });
  s.userData.baseScale = s.scale.clone(); s.visible = false; return s;
}

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color} ----------
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, new THREE.Color(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- railway parts ----------
// trapezoid embankment prism running along x from x0 to x1: top width tw, bottom width bw, height h (base at y=0)
export function embankGeo(x0, x1, tw, bw, h) {
  const s = new THREE.Shape();
  s.moveTo(-bw / 2, 0); s.lineTo(bw / 2, 0); s.lineTo(tw / 2, h); s.lineTo(-tw / 2, h); s.lineTo(-bw / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);   // shape's x -> world -z ... extrude along +x
  return g;
}

// passenger car / locomotive, facing +x, wheels at y=0. Returns group, userData.shell (materials list) for x-ray
export function railCar(kit, { len = 24, loco = false, body = 0xf2f0ea, stripe = 0x2f7f6f, roof = 0x9aa3ab } = {}) {
  const g = new THREE.Group(), shellM = [];
  const bm = kit.mat(body, { unique: true }), sm = kit.mat(stripe, { unique: true }), rm = kit.mat(roof, { unique: true });
  shellM.push(bm, sm, rm);
  kit.box(g, [len, 3.4, 3.1], 0, [0, 0.9, 0], { material: bm });
  kit.box(g, [len + 0.02, 0.45, 3.14], 0, [0, 1.6, 0], { material: sm });
  kit.box(g, [len - 0.4, 0.35, 2.8], 0, [0, 4.3, 0], { material: rm });
  if (loco) {
    kit.box(g, [3.2, 1.5, 3.12], 0x2b3640, [len / 2 - 2.2, 3.0, 0], { roughness: 0.3 });   // cab window band
    kit.box(g, [1.2, 2.6, 2.9], stripe, [len / 2 + 0.4, 0.9, 0]);
  } else {
    const wins = []; for (let x = -len / 2 + 2; x < len / 2 - 1.5; x += 2.2) for (const z of [1.57, -1.57]) wins.push({ p: [x, 3.0, z], s: [1.4, 0.9, 0.05] });
    instBoxes(g, kit.mat(0x2b3640, { roughness: 0.3 }), wins, false);
  }
  for (const x of [-len / 2 + 3, len / 2 - 3]) kit.box(g, [3.2, 0.9, 2.6], 0x34383d, [x, 0, 0]);   // bogies
  g.userData.shell = shellM; g.userData.len = len;
  return g;
}

// Tibetan antelope (~1.3 m long), faces +x. userData.run(t, k)
export function antelope(kit, rnd = Math.random) {
  const g = new THREE.Group(), fur = 0xc9a172, belly = 0xf4ece0;
  kit.box(g, [1.25, 0.6, 0.5], fur, [0, 0.72, 0]);
  kit.box(g, [1.0, 0.16, 0.38], belly, [0, 0.66, 0]);
  const neck = kit.box(g, [0.26, 0.6, 0.26], fur, [0.62, 1.3, 0], { center: true }); neck.rotation.z = -0.45;
  kit.box(g, [0.42, 0.26, 0.26], 0x3d3328, [0.86, 1.58, 0], { center: true });                   // dark face
  if (rnd() < 0.5) for (const s of [1, -1]) { const h = kit.box(g, [0.05, 0.75, 0.05], 0x1f1a15, [0.8, 2.05, 0.08 * s], { center: true }); h.rotation.z = -0.15; }
  const legs = [];
  for (const [x, z] of [[0.45, 0.13], [0.45, -0.13], [-0.45, 0.13], [-0.45, -0.13]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.72, z); g.add(piv);
    kit.box(piv, [0.08, 0.72, 0.08], 0xd8c2a0, [0, -0.72, 0]); legs.push(piv);
  }
  g.userData.run = (t, k = 1) => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 16 + (i % 2 ? 0 : Math.PI) + (i > 1 ? 1.3 : 0)) * 0.7 * k));
  return g;
}

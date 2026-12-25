// Raising of Chicago helpers: follow shots, caption-band guard, HUD labels, instancing,
// 1850s brick blocks and wooden houses, horses + wagons, screw jacks.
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

// unit gable prism: length 1 along x, base width 1 along z at y=0, ridge at y=1
function gableGeo() {
  const A = [-0.5, 0, -0.5], B = [-0.5, 0, 0.5], C = [-0.5, 1, 0], D = [0.5, 0, -0.5], E = [0.5, 0, 0.5], F = [0.5, 1, 0];
  const pos = [A, B, C, D, F, E, B, E, F, B, F, C, A, C, F, A, F, D, A, D, E, A, E, B].flat();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export const GABLE = gableGeo();

const FH = 3.6;   // storey height
// Brick commercial block. Local frame: facade faces +z at z = d/2, footprint centred on origin, floor at y=0.
// Returns group with userData {h, doors:[x...]}
export function brickBlock(kit, { w = 14, d = 16, floors = 4, color = 0xa0503a, trim = 0xe9dfc8, shop = true, awning = 0x3f6f8a, winC = 0x2c3640 } = {}) {
  const g = new THREE.Group();
  const H = floors * FH;
  kit.box(g, [w, H, d], color, [0, 0, 0]);
  kit.box(g, [w + 0.6, 0.7, d + 0.6], trim, [0, H, 0]);                 // cornice
  kit.box(g, [w + 0.2, 0.9, d + 0.2], color, [0, H + 0.7, 0]);          // parapet
  for (let f = 1; f < floors; f++) kit.box(g, [w + 0.1, 0.25, 0.3], trim, [0, f * FH - 0.1, d / 2]); // string courses
  const wins = [], sills = [];
  const nw = Math.max(2, Math.floor(w / 2.6));
  for (let f = shop ? 1 : 0; f < floors; f++) for (let k = 0; k < nw; k++) {
    const x = -w / 2 + (k + 0.5) * w / nw;
    wins.push({ p: [x, f * FH + 1.6, d / 2 + 0.03], s: [1.1, 1.9, 0.12] });
    sills.push({ p: [x, f * FH + 2.65, d / 2 + 0.08], s: [1.5, 0.28, 0.22] });
  }
  instBoxes(g, kit.mat(winC, { roughness: 0.3 }), wins, false);
  instBoxes(g, kit.mat(trim), sills, false);
  const doors = [];
  if (shop) {
    kit.box(g, [w - 1.2, 2.6, 0.15], 0x26323b, [0, 0.3, d / 2 + 0.04], { roughness: 0.25 });   // shop glass
    for (let x = -w / 2 + 0.3; x <= w / 2; x += w / Math.max(2, Math.round(w / 5))) kit.box(g, [0.35, 3.0, 0.3], trim, [x, 0, d / 2 + 0.1]);
    const aw = kit.box(g, [w - 0.8, 0.15, 2.0], awning, [0, 3.15, d / 2 + 0.9], { center: true }); aw.rotation.x = 0.28;
    kit.box(g, [w * 0.6, 0.8, 0.15], 0xf1e7cf, [0, 3.45, d / 2 + 0.05]);   // sign board
    for (let x = -w / 2 + 3; x < w / 2 - 1; x += 7) { kit.box(g, [1.3, 2.4, 0.2], 0x4b3222, [x, 0.3, d / 2 + 0.12]); doors.push(x); }
  } else {
    kit.box(g, [1.6, 2.6, 0.2], 0x4b3222, [0, 0.3, d / 2 + 0.1]); doors.push(0);
  }
  g.userData = { h: H + 1.6, doors, w, d };
  return g;
}

// Wooden frame house/shop, facade (gable end) faces +z
export function woodHouse(kit, { w = 9, d = 12, floors = 2, wall = 0xc4ae86, roof = 0x4a4440, trim = 0xf2ead8 } = {}) {
  const g = new THREE.Group();
  const h = floors * 3.2;
  kit.box(g, [w, h, d], wall, [0, 0, 0]);
  const gw = new THREE.Mesh(GABLE, kit.mat(wall)); gw.rotation.y = Math.PI / 2; gw.scale.set(d, w * 0.45, w); gw.position.y = h; gw.castShadow = gw.receiveShadow = true; g.add(gw);
  const pitch = Math.atan2(w * 0.45, w / 2), sl = Math.hypot(w * 0.45, w / 2) + 0.5;
  for (const s of [1, -1]) { const r = kit.box(g, [sl, 0.3, d + 0.8], roof, [0, 0, 0], { center: true }); r.rotation.z = -s * pitch; r.position.set(s * w / 4, h + w * 0.225 + 0.15, 0); }
  // clapboard lines on the facade
  const lines = []; for (let y = 0.5; y < h; y += 0.55) lines.push({ p: [0, y, d / 2 + 0.03], s: [w, 0.08, 0.06] });
  instBoxes(g, kit.mat(0x000000, { opacity: 0.18, transparent: true }), lines, false);
  for (let f = 0; f < floors; f++) for (const x of f === 0 ? [-w * 0.3, w * 0.3] : [-w * 0.25, 0, w * 0.25]) {
    kit.box(g, [1.4, 1.9, 0.12], trim, [x, f * 3.2 + 1.0, d / 2 + 0.05]); kit.box(g, [1.0, 1.5, 0.16], 0x33475a, [x, f * 3.2 + 1.2, d / 2 + 0.07], { roughness: 0.3 });
  }
  kit.box(g, [1.5, 2.4, 0.2], 0x5a3a28, [0, 0.2, d / 2 + 0.08]);
  kit.box(g, [w * 0.7, 0.9, 0.15], 0xe7d9b8, [0, 2.75, d / 2 + 0.1]);   // shop sign
  g.userData = { h: h + w * 0.45, doors: [0], w, d };
  return g;
}

// Horse (~2.4 m long), faces +x. userData.walk(t, speed)
export function horse(kit, color = 0x6b4630) {
  const g = new THREE.Group();
  kit.box(g, [2.0, 0.9, 0.7], color, [0, 1.15, 0]);
  const neck = kit.box(g, [0.45, 1.0, 0.4], color, [0.95, 1.6, 0], { center: true }); neck.rotation.z = -0.6;
  kit.box(g, [0.75, 0.38, 0.36], color, [1.35, 2.0, 0], { center: true });
  kit.box(g, [0.1, 0.6, 0.12], 0x2a1d14, [0.95, 1.95, 0], { center: true });
  const tail = kit.box(g, [0.12, 0.7, 0.12], 0x2a1d14, [-1.05, 1.1, 0], { center: true }); tail.rotation.z = -0.4;
  const legs = [];
  for (const [x, z] of [[0.75, 0.22], [0.75, -0.22], [-0.75, 0.22], [-0.75, -0.22]]) {
    const piv = new THREE.Group(); piv.position.set(x, 1.15, z); g.add(piv);
    kit.box(piv, [0.18, 1.15, 0.18], color, [0, -1.15, 0]); legs.push(piv);
  }
  g.userData.walk = (t, k = 1) => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + (i % 2 ? 0 : Math.PI) + (i > 1 ? Math.PI / 2 : 0)) * 0.45 * k));
  return g;
}

// Wagon (bed along x, faces +x) with 4 spoked wheels. userData.roll(dist)
export function wagon(kit, color = 0x8a6440, load = 0xc9b07a) {
  const g = new THREE.Group();
  kit.box(g, [3.6, 0.5, 1.7], color, [0, 0.9, 0]);
  kit.box(g, [3.6, 0.5, 0.1], color, [0, 1.4, 0.8]); kit.box(g, [3.6, 0.5, 0.1], color, [0, 1.4, -0.8]);
  if (load != null) for (let k = 0; k < 3; k++) kit.box(g, [0.9, 0.7, 1.2], load, [-1.1 + k * 1.1, 1.4, 0]);
  const pole = kit.box(g, [2.4, 0.12, 0.12], 0x5a3e26, [2.9, 0.95, 0], { center: true });
  const wheels = [];
  const wG = new THREE.CylinderGeometry(0.6, 0.6, 0.12, 10), sG = new THREE.BoxGeometry(1.1, 0.08, 0.06);
  for (const [x, z] of [[1.2, 0.95], [-1.2, 0.95], [1.2, -0.95], [-1.2, -0.95]]) {
    const w = new THREE.Group(); w.position.set(x, 0.6, z); g.add(w);
    const rim = new THREE.Mesh(wG, kit.mat(0x3a2a1c)); rim.rotation.x = Math.PI / 2; rim.castShadow = true; w.add(rim);
    for (let s = 0; s < 3; s++) { const sp = new THREE.Mesh(sG, kit.mat(0xd8b56a)); sp.rotation.z = s * Math.PI / 3; sp.position.z = 0.08 * Math.sign(z); w.add(sp); }
    wheels.push(w);
  }
  g.userData.roll = dist => wheels.forEach(w => (w.rotation.z = -dist / 0.6));
  g.userData.wheels = wheels;
  return g;
}

// Screw jack: base timber + screw + cap + capstan bar. userData.set(height, angle)
export function jack(kit) {
  const g = new THREE.Group();
  kit.box(g, [0.9, 0.3, 0.9], 0xa8875a, [0, 0, 0]);
  kit.box(g, [0.42, 0.35, 0.42], 0x3c3f44, [0, 0.3, 0]);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 8).translate(0, 0.5, 0), kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }));
  screw.position.y = 0.65; screw.castShadow = true; g.add(screw);
  const head = new THREE.Group(); g.add(head);
  kit.box(head, [0.36, 0.3, 0.36], 0x3c3f44, [0, -0.15, 0]);
  const bar = kit.box(head, [1.5, 0.07, 0.07], 0xd0b070, [0.55, -0.05, 0], { center: true });
  g.userData.set = (h, ang) => {
    const top = Math.max(0.75, h);
    screw.scale.y = Math.max(0.01, top - 0.65); head.position.y = Math.min(top, 0.65 + 0.35) ; head.rotation.y = ang;
  };
  g.userData.head = head; g.userData.barLen = 1.3;
  return g;
}

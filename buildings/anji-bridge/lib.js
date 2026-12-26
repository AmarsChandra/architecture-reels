// Anji Bridge helpers: arch geometry (instanced voussoirs, extruded spandrel bodies with holes),
// parapet rails, ox cart, horse, Chinese house, HUD labels and a camera safety check.
import * as THREE from 'three';

export const BANK = 2.2;          // river-bank top (m); water normally at -3
export const W = 9.6, NR = 28, NB = 43, THK = 1.03;
export const SPRING_Y = -2.5;

// arch params from span/rise
export function archFrom(span, rise) {
  const R = (span * span / 4 + rise * rise) / (2 * rise), cy = SPRING_Y + rise - R;
  const th0 = Math.asin((SPRING_Y - cy) / R);
  return { R, cy, th0, Ro: R + THK, span, rise };
}
export const extradosY = (A, x) => A.cy + Math.sqrt(Math.max(0, A.Ro * A.Ro - x * x));

// deck profile: crown yc, 4.0 at |x| = 25.5, ramp to BANK+0.1 at 34, road beyond
export function deckFn(yc) {
  const k = yc - 4.0;
  return x => {
    const a = Math.abs(x);
    if (a <= 25.5) return yc - k * (a / 25.5) ** 2;
    if (a <= 34) return 4.0 + (BANK + 0.1 - 4.0) * (a - 25.5) / 8.5;
    return BANK + 0.02;
  };
}

// spandrel body outline (deck on top, arch extrados below) with optional holes [{xc, s}]
export function bodyGeometry(A, yd, holes = []) {
  const sh = new THREE.Shape();
  const xin = A.R * Math.cos(A.th0), xo = A.Ro * Math.cos(A.th0), yo = A.cy + A.Ro * Math.sin(A.th0);
  sh.moveTo(-34, -3.5); sh.lineTo(-34, yd(-34));
  for (let x = -33; x <= 33.001; x += 1) sh.lineTo(x, yd(x));
  sh.lineTo(34, yd(34)); sh.lineTo(34, -3.5); sh.lineTo(xin - 0.5, -3.5); sh.lineTo(xin, SPRING_Y); sh.lineTo(xo, yo);
  const n = 64;
  for (let i = 1; i < n; i++) { const th = A.th0 + (Math.PI - 2 * A.th0) * i / n; sh.lineTo(A.Ro * Math.cos(th), A.cy + A.Ro * Math.sin(th)); }
  sh.lineTo(-xo, yo); sh.lineTo(-xin, SPRING_Y); sh.lineTo(-xin + 0.5, -3.5); sh.closePath();
  for (const h of holes) sh.holes.push(holePath(A, yd, h));
  const g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -W / 2); return g;
}
export function holeInfo(A, yd, { xc, s }) {
  const a = xc - s / 2, b = xc + s / 2, yb = x => extradosY(A, x) + 0.25;
  const ys = Math.max(yb(a), yb(b)) + 0.1;
  const ry = Math.min(s / 2, yd(xc) - 0.75 - ys);
  return { a, b, yb, ys, ry, top: ys + ry };
}
function holePath(A, yd, h) {
  const { a, b, yb, ys, ry } = holeInfo(A, yd, h), p = new THREE.Path(), r = (b - a) / 2, xc = (a + b) / 2;
  p.moveTo(a, yb(a)); p.lineTo(a, ys);
  for (let i = 1; i < 24; i++) { const th = Math.PI - Math.PI * i / 24; p.lineTo(xc + r * Math.cos(th), ys + ry * Math.sin(th)); }
  p.lineTo(b, ys); p.lineTo(b, yb(b));
  for (let i = 1; i < 8; i++) { const x = b - (b - a) * i / 8; p.lineTo(x, yb(x)); }
  p.closePath(); return p;
}
// solid annulus segment (monolithic arch)
export function monoGeometry(A) {
  const sh = new THREE.Shape(), n = 64;
  for (let i = 0; i <= n; i++) { const th = A.th0 + (Math.PI - 2 * A.th0) * i / n; const f = i ? 'lineTo' : 'moveTo'; sh[f](A.R * Math.cos(th), A.cy + A.R * Math.sin(th)); }
  for (let i = n; i >= 0; i--) { const th = A.th0 + (Math.PI - 2 * A.th0) * i / n; sh.lineTo(A.Ro * Math.cos(th), A.cy + A.Ro * Math.sin(th)); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2); return g;
}

// 28 rings x 43 voussoirs as one InstancedMesh. set(r, b, {dz, dy, s}) then commit()
export function voussoirs(kit, parent, A, tones = [0xdcd3c0, 0xc5bba6]) {
  const N = NR * NB, geo = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.InstancedMesh(geo, kit.mat(0xffffff, { unique: true }), N);
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const d = W / NR, dth = (Math.PI - 2 * A.th0) / NB, rm = A.R + THK / 2;
  const base = [], c = new THREE.Color(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < NR; r++) for (let b = 0; b < NB; b++) {
    const th = A.th0 + dth * (b + 0.5), i = r * NB + b;
    base.push({ th, x: rm * Math.cos(th), y: A.cy + rm * Math.sin(th), z: -W / 2 + d * (r + 0.5), q: new THREE.Quaternion().setFromAxisAngle(Z, th - Math.PI / 2), len: rm * dth - 0.045, dep: d - 0.028 });
    c.setHex(tones[(r + b) % 2]).multiplyScalar(0.94 + rnd() * 0.1); m.setColorAt(i, c);
  }
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const api = {
    mesh: m, base, A,
    set(r, b, o = {}) {
      const B = base[r * NB + b], s = o.s ?? 1;
      P.set(B.x, B.y + (o.dy || 0), B.z + (o.dz || 0)); S.set(B.len * s, THK * s, B.dep * s);
      M.compose(P, B.q, S); m.setMatrixAt(r * NB + b, M);
    },
    color(r, b, hex, k = 1) { c.setHex(hex).multiplyScalar(k); m.setColorAt(r * NB + b, c); m.instanceColor.needsUpdate = true; },
    commit() { m.instanceMatrix.needsUpdate = true; },
  };
  for (let r = 0; r < NR; r++) for (let b = 0; b < NB; b++) api.set(r, b); api.commit();
  return api;
}

// iron dovetail cramps lying on the extrados across ring joints
export function cramps(kit, parent, A, angles) {
  const sh = new THREE.Shape([[-0.3, -0.15], [0, -0.06], [0.3, -0.15], [0.3, 0.15], [0, 0.06], [-0.3, 0.15]].map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false });
  const list = [];
  for (let j = 1; j < NR; j++) for (const th of angles) list.push({ j, th });
  const m = new THREE.InstancedMesh(geo, kit.mat(0x2b2f35, { roughness: 0.5, metalness: 0.4 }), list.length);
  m.castShadow = true; m.frustumCulled = false; parent.add(m);
  const M = new THREE.Matrix4(), d = W / NR;
  list.forEach(L => {
    const ex = new THREE.Vector3(0, 0, 1), ez = new THREE.Vector3(Math.cos(L.th), Math.sin(L.th), 0), ey = new THREE.Vector3(Math.sin(L.th), -Math.cos(L.th), 0);
    L.basis = new THREE.Matrix4().makeBasis(ex, ey, ez);
    const th = L.th + (L.j % 2 ? 0.06 : 0); L.basis = new THREE.Matrix4().makeBasis(ex, new THREE.Vector3(Math.sin(th), -Math.cos(th), 0), new THREE.Vector3(Math.cos(th), Math.sin(th), 0));
    L.pos = new THREE.Vector3((A.Ro + 0.005) * Math.cos(th), A.cy + (A.Ro + 0.005) * Math.sin(th), -W / 2 + d * L.j);
  });
  const api = {
    mesh: m, list,
    set(i, s) { const L = list[i]; M.copy(L.basis).scale(new THREE.Vector3(s, s * 1.1, s * 1.2)).setPosition(L.pos); m.setMatrixAt(i, M); },
    commit() { m.instanceMatrix.needsUpdate = true; },
  };
  list.forEach((L, i) => api.set(i, 0)); api.commit();
  return api;
}

// stone parapet following the deck
export function rails(kit, parent, yd, color = 0xd6cdb9) {
  const g = new THREE.Group(); parent.add(g);
  for (const z of [-W / 2 + 0.2, W / 2 - 0.2]) {
    let px = -34, py = yd(px);
    for (let x = -34; x <= 34.01; x += 1.7) {
      const y = yd(x);
      kit.box(g, [0.32, 1.15, 0.32], 0xc9bfa9, [x, y, z]);
      kit.box(g, [0.42, 0.22, 0.42], 0xc9bfa9, [x, y + 1.15, z]);
      if (x > -34) {
        const len = Math.hypot(x - px, y - py), p = kit.box(g, [len, 0.62, 0.2], color, [(x + px) / 2, (y + py) / 2 + 0.2, z]);
        p.rotation.z = Math.atan2(y - py, x - px);
      }
      px = x; py = y;
    }
  }
  return g;
}

// ox cart (faces +x, ~5.5 m long)
export function oxCart(kit, parent, load = 0xd9b45a) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  kit.box(inner, [2.4, 0.18, 1.5], 0x8a5a3a, [-0.8, 0.95, 0]);
  kit.box(inner, [2.4, 0.4, 0.08], 0x7a4e32, [-0.8, 1.1, 0.72]); kit.box(inner, [2.4, 0.4, 0.08], 0x7a4e32, [-0.8, 1.1, -0.72]);
  kit.box(inner, [1.8, 0.6, 1.2], load, [-0.9, 1.12, 0]);
  const wheels = [];
  for (const z of [0.85, -0.85]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 12), kit.mat(0x5a3b25)); w.rotation.x = Math.PI / 2; w.position.set(-0.8, 0.62, z); w.castShadow = true; inner.add(w);
    const sp = kit.box(inner, [1.1, 0.1, 0.14], 0x3d2817, [-0.8, 0.62, z], { center: true }); wheels.push(sp);
  }
  kit.box(inner, [2.2, 0.08, 0.08], 0x7a4e32, [1.4, 0.9, 0.35]); kit.box(inner, [2.2, 0.08, 0.08], 0x7a4e32, [1.4, 0.9, -0.35]);
  const ox = new THREE.Group(); ox.position.set(2.5, 0, 0); inner.add(ox);
  kit.box(ox, [1.7, 0.85, 0.8], 0x6b5444, [0, 0.75, 0]);
  const head = kit.box(ox, [0.5, 0.45, 0.45], 0x5a4536, [1.0, 1.15, 0]);
  kit.box(ox, [0.08, 0.08, 0.7], 0xe8e0d0, [1.0, 1.45, 0]);
  const legs = [];
  for (const [x, z] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) legs.push(kit.box(ox, [0.16, 0.75, 0.16], 0x4f3c2f, [x, 0, z]));
  const driver = kit.person(inner, [0.2, 0.25, 0.5], 0.95);
  parent.add(g);
  g.userData.anim = (t, speed = 1) => {
    legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 6 * speed + (k % 2) * Math.PI) * 0.35 * Math.min(1, speed)));
    head.position.y = 1.15 + Math.sin(t * 6 * speed) * 0.05;
    wheels.forEach(w => (w.rotation.z = -t * 2.5 * speed));
  };
  g.userData.inner = inner;
  return g;
}
// horse with rider (faces +x)
export function horse(kit, parent, color = 0x8b5e3c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.8, 0.8, 0.6], color, [0, 1.0, 0]);
  const neck = kit.box(g, [0.5, 0.9, 0.4], color, [0.95, 1.4, 0]); neck.rotation.z = -0.5;
  kit.box(g, [0.6, 0.35, 0.35], color, [1.3, 2.0, 0]);
  const legs = [];
  for (const [x, z] of [[0.7, 0.2], [0.7, -0.2], [-0.7, 0.2], [-0.7, -0.2]]) legs.push(kit.box(g, [0.14, 1.0, 0.14], 0x3a2a20, [x, 0, z]));
  kit.person(g, [0, 1.35, 0], 0.85);
  g.userData.anim = t => legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 9 + (k % 2) * Math.PI + (k > 1 ? 1 : 0)) * 0.45));
  return g;
}
// Chinese house: walls + hip roof
export function house(kit, parent, [x, z], w, d, h, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, BANK, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], 0xe9dcc2, [0, 0, 0]);
  kit.box(g, [w * 0.18, h * 0.55, 0.1], 0x8a3b2e, [0, 0, d / 2 + 0.02]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), kit.mat(0x4d535c));
  roof.rotation.y = Math.PI / 4; roof.scale.set(w * 1.25, h * 0.7, d * 1.35); roof.position.y = h + h * 0.35; roof.castShadow = true; g.add(roof);
  return g;
}

// screen-space HUD label manager. add(sprite, t0, t1, yTop (0 = top of frame), frac = height share)
export function hud(camera) {
  const items = [];
  const f = new THREE.Vector3(), up = new THREE.Vector3();
  return {
    add(spr, t0, t1, yTop, frac = 0.08, x = 0) { spr.visible = false; items.push({ spr, t0, t1, yTop, frac, x }); return spr; },
    items,
    place(t, pop) {
      camera.updateMatrixWorld(); camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const dist = 8, half = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      for (const h of items) {
        const on = t >= h.t0 && t < h.t1; h.spr.visible = on; if (!on) continue;
        const s = h.spr, ar = s.userData.baseScale.x / s.userData.baseScale.y;
        const hh = 2 * half * h.frac * pop(t, h.t0);
        s.scale.set(hh * ar, hh, 1);
        s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, (1 - 2 * h.yTop) * half).addScaledVector(right, h.x * half);
        s.visible = hh > 1e-3;
      }
    },
  };
}

// QA helper: warns about overlays in the caption band (42-58% of height) and camera inside water/bridge
export function qaCheck(scene, camera, waterY, inside) {
  const last = {}, v = new THREE.Vector3();
  const warn = (k, t, msg) => { if (last[k] === undefined || t - last[k] > 0.5) { last[k] = t; console.error(`QA ${msg} @${t.toFixed(2)}`); } };
  return t => {
    const p = camera.position;
    if (p.y < waterY(t) + 0.8) warn('water', t, `camera near water y=${p.y.toFixed(2)}`);
    if (inside(p)) warn('inside', t, `camera inside geometry ${p.toArray().map(a => a.toFixed(1))}`);
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const p0 = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld), c = o.center;
      let minY = 9, maxY = -9, minX = 9, maxX = -9;
      for (const [sx, sy] of [[-c.x, -c.y], [1 - c.x, -c.y], [-c.x, 1 - c.y], [1 - c.x, 1 - c.y]]) {
        v.copy(p0).addScaledVector(right, sx * ws.x).addScaledVector(up, sy * ws.y).project(camera);
        if (v.z > 1) return; minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      if (maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return;
      const top = (1 - maxY) / 2, bot = (1 - minY) / 2;   // fraction from top
      if (bot > 0.42 && top < 0.58) warn('band' + o.id, t, `label in caption band "${o.userData.txt || o.id}" ${top.toFixed(2)}-${bot.toFixed(2)}`);
    });
  };
}

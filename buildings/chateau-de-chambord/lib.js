// Chateau de Chambord helpers: follow shots (copied from birds-nest/lib.js), instanced boxes, live label,
// a mansard/hip roof geometry, horses, hounds, a deer, a cart and the double-helix staircase.
import * as THREE from 'three';

// ---------- follow shots: fn(t, u) -> {pos, look} ----------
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

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// unit hip roof: base 1 x 1 at y=0, ridge narrowed, height 1
export function hipGeo(topX = 0.5, topZ = 0.15) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setX(i, p.getX(i) * topX); p.setZ(i, p.getZ(i) * topZ); }
  g.computeVertexNormals(); return g;
}

// text sprite whose text can change per frame
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// person with a coloured body (kit.person is black)
export function colorPerson(kit, parent, pos, scale, color) {
  const p = kit.person(parent, pos, scale);
  const m = kit.mat(color, { unique: true });
  p.children[0].material = m;
  return p;
}

// ---------- animals and vehicles (all face +x) ----------
function legs(kit, g, color, xs, zs, h, w = 0.22) {
  const out = [];
  for (const x of xs) for (const z of zs) {
    const piv = new THREE.Group(); piv.position.set(x, h, z); g.add(piv);
    kit.box(piv, [w, h, w], color, [0, -h, 0]); out.push(piv);
  }
  return out;
}
export function horse(kit, parent, color = 0x7a5538, rider = null) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.3, 0.95, 0.8], color, [0, 1.25, 0]);
  const neck = kit.box(g, [0.5, 1.2, 0.45], color, [1.05, 1.6, 0]); neck.rotation.z = -0.6;
  kit.box(g, [0.85, 0.4, 0.4], color, [1.6, 2.25, 0]);
  kit.box(g, [0.25, 0.9, 0.12], 0x2b2018, [-1.2, 1.3, 0]).rotation.z = 0.5;
  const L = legs(kit, g, color, [0.85, -0.85], [0.25, -0.25], 1.3, 0.2);
  let r = null;
  if (rider != null) { r = rider; r.position.set(-0.1, 1.55, 0); r.scale.setScalar(0.85); g.add(r); }
  g.userData.run = (t, sp = 11) => { L.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + (i % 2 ? 0 : Math.PI) + (i > 1 ? 0.8 : 0)) * 0.6)); g.children[0].position.y = 1.25 + Math.abs(Math.sin(t * sp)) * 0.12; };
  return g;
}
export function hound(kit, parent, color = 0xd9c7a8) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.1, 0.4, 0.35], color, [0, 0.5, 0]);
  kit.box(g, [0.4, 0.35, 0.3], color, [0.65, 0.75, 0]);
  kit.box(g, [0.3, 0.08, 0.08], color, [-0.65, 0.85, 0]).rotation.z = 0.6;
  const L = legs(kit, g, 0x6d5a45, [0.4, -0.4], [0.12, -0.12], 0.5, 0.1);
  g.userData.run = (t, sp = 16) => L.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + (i % 2 ? 0 : Math.PI)) * 0.8));
  return g;
}
export function deer(kit, parent) {
  const g = new THREE.Group(), c = 0x9a6a3f; parent.add(g);
  kit.box(g, [1.6, 0.7, 0.55], c, [0, 1.1, 0]);
  kit.box(g, [0.35, 0.8, 0.3], c, [0.75, 1.55, 0]).rotation.z = -0.4;
  kit.box(g, [0.55, 0.3, 0.3], c, [1.05, 1.95, 0]);
  for (const s of [1, -1]) { kit.box(g, [0.08, 0.8, 0.08], 0xeadcc0, [0.9, 2.1, s * 0.2]).rotation.x = s * 0.4; kit.box(g, [0.45, 0.07, 0.07], 0xeadcc0, [0.95, 2.55, s * 0.35]); }
  const L = legs(kit, g, c, [0.6, -0.6], [0.18, -0.18], 1.0, 0.13);
  g.userData.run = (t, sp = 12) => { L.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + (i < 2 ? 0 : Math.PI)) * 0.7)); g.position.y = Math.abs(Math.sin(t * sp / 2)) * 0.5; };
  return g;
}
export function cart(kit, parent, color = 0x8a6a4a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.2, 0.9, 1.8], color, [-2.6, 0.8, 0]);
  kit.box(g, [3.0, 0.6, 1.6], 0xd8c27a, [-2.6, 1.7, 0]);          // hay
  const wheels = [];
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 10), kit.mat(0x4a3a2a)); w.rotation.x = Math.PI / 2; w.position.set(-2.6, 0.7, s * 1.0); g.add(w); wheels.push(w); }
  const h = horse(kit, g, 0x5b4030); h.position.x = 0.6;
  g.userData.run = t => { h.userData.run(t, 6); wheels.forEach(w => (w.rotation.y = -t * 2)); };
  return g;
}
export function house(kit, parent, [x, z], w, d, h, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], 0xf1ead9, [0, 0, 0]);
  const roof = new THREE.Mesh(hipGeo(0.6, 0.05), kit.mat(0x5d6878)); roof.scale.set(w + 0.6, h * 0.8, d + 0.6); roof.position.y = h; roof.castShadow = true; g.add(roof);
  kit.box(g, [0.8, 1.6, 0.8], 0xb98463, [w * 0.25, h + h * 0.4, 0]);
  for (let k = -1; k <= 1; k += 2) kit.box(g, [1, 1.2, 0.1], 0x4a5a6a, [k * w * 0.25, h * 0.5, d / 2 + 0.05]);
  return g;
}

// ---------- the double-helix staircase ----------
// Two interleaved flights around the same open core. Flight b is flight a rotated by PI and raised by half a pitch.
// Returns { group, a, b, setReveal(ka, kb), pos(flight, theta, r) }
export function doubleHelix(kit, parent, { rIn = 1.4, rOut = 4.3, pitch = 7, turns = 4, perTurn = 22, colA, colB }) {
  const g = new THREE.Group(); parent.add(g);
  const n = Math.round(turns * perTurn), rise = pitch / perTurn;
  const len = rOut - rIn, mid = (rOut + rIn) / 2, wOut = 2 * Math.PI * rOut / perTurn * 1.05;
  // wedge-ish step: box narrower on the inside
  const geo = new THREE.BoxGeometry(len, 0.32, 1); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = (x + len / 2) / len; p.setZ(i, p.getZ(i) * (0.35 + 0.65 * k) * wOut); }
  geo.computeVertexNormals();
  const mk = (color, phase, yOff) => {
    const m = new THREE.InstancedMesh(geo, kit.mat(color, { unique: true }), n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const th = phase + i / perTurn * Math.PI * 2;
      d.position.set(Math.cos(th) * mid, yOff + i * rise + 0.16, -Math.sin(th) * mid); d.rotation.set(0, th, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  const a = mk(colA, 0, 0), b = mk(colB, Math.PI, pitch / 2);
  // open core: thin posts; outer cage: pillars + floor rings
  const H = turns * pitch + pitch / 2;
  const postM = kit.mat(0xf3ecdc, { unique: true });
  for (let k = 0; k < 6; k++) { const th = k / 6 * Math.PI * 2; kit.box(g, [0.25, H, 0.25], 0, [Math.cos(th) * (rIn - 0.15), 0, Math.sin(th) * (rIn - 0.15)], { material: postM }); }
  const cage = new THREE.Group(); g.add(cage);
  for (let k = 0; k < 8; k++) { const th = (k + 0.5) / 8 * Math.PI * 2; kit.box(cage, [0.45, H, 0.45], 0, [Math.cos(th) * (rOut + 0.4), 0, Math.sin(th) * (rOut + 0.4)], { material: postM }); }
  for (let y = pitch; y < H; y += pitch) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rOut + 0.4, 0.22, 6, 24), postM); ring.rotation.x = Math.PI / 2; ring.position.y = y; ring.castShadow = true; cage.add(ring);
  }
  return {
    group: g, a, b, n, H, cage,
    setReveal(ka, kb) { a.count = Math.round(n * ka); b.count = Math.round(n * kb); a.visible = a.count > 0; b.visible = b.count > 0; },
    // point on flight f (0/1) at climb angle theta (radians from the bottom), radius r: local coords
    pos(f, theta, r = mid) {
      const th = (f ? Math.PI : 0) + theta, y = (f ? pitch / 2 : 0) + theta / (Math.PI * 2) * pitch + 0.32;
      return new THREE.Vector3(Math.cos(th) * r, y, -Math.sin(th) * r);
    },
    pitch, mid,
  };
}

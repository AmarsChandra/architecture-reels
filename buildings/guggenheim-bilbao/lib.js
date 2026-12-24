// Guggenheim Bilbao helpers: parametric titanium "blobs", instanced steel frame + panels, live label,
// barcode sprite, airliner, fighter jet, robotic arm, dock crane.
import * as THREE from 'three';

// Instanced mesh from a list of {p:[x,y,z], s:[sx,sy,sz], r:rotY, c:color}  (pattern from dancing-house/lib.js)
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export const unitBox = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();
export const roofGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); return g;
})();

// ---------- parametric titanium forms ----------
// Returns fn(u, v) -> THREE.Vector3 in local coords (u around 0..1, v up 0..1). Top closes to a point.
export function blobFn({ W, H, D, lean = 0, leanZ = 0, twist = 0, ph = 0, ph2 = 0, lobe = 0.18, pow = 2.4, fat = 0.35, tilt = 0, sq = 1 }) {
  return (u, v) => {
    const th = u * Math.PI * 2 + twist * v;
    const prof = Math.pow(Math.max(0, 1 - Math.pow(v, pow)), fat) * (0.86 + 0.22 * Math.sin(Math.PI * v * 0.95 + ph));
    const R = prof * (1 + lobe * Math.sin(2 * th + ph2 + 2.2 * v) + lobe * 0.5 * Math.sin(3 * th - ph + 1.4 * v));
    const cs = Math.cos(th), sn = Math.sin(th), x = Math.sign(cs) * Math.pow(Math.abs(cs), sq) * R * W / 2, z = Math.sign(sn) * Math.pow(Math.abs(sn), sq) * R * D / 2;
    return new THREE.Vector3(x + lean * W * v * v, v * H * (1 + tilt * x / W), z + leanZ * D * v * v);
  };
}
// Indexed grid surface from fn(u,v); nu around, nv up.
export function surfaceGeo(fn, nu, nv) {
  const pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); pos.push(p.x, p.y, p.z); }
  const row = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Steel frame: rings every `ringStep` rows and meridians every `merStep` columns, as one instanced cylinder mesh
// sorted bottom-up so `mesh.count` can grow it. offset = world position of the form's origin.
const rodGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 5); g.translate(0, 0.5, 0); return g; })();
export function frameSegs(fn, nu, nv, offset, { ringStep = 1, merStep = 1 } = {}) {
  const segs = [];
  const P = (i, j) => fn(i / nu, j / nv).add(offset);
  for (let j = 1; j < nv; j += ringStep) for (let i = 0; i < nu; i++) segs.push([P(i, j), P(i + 1, j)]);
  for (let i = 0; i < nu; i += merStep) for (let j = 0; j < nv; j++) segs.push([P(i, j), P(i, j + 1)]);
  return segs;
}
export function rodsMesh(parent, segs, radius, material) {
  segs = segs.slice().sort((a, b) => (a[0].y + a[1].y) - (b[0].y + b[1].y));
  const m = new THREE.InstancedMesh(rodGeo, material, Math.max(1, segs.length));
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), s = new THREE.Vector3();
  segs.forEach(([A, B], i) => {
    const d = B.clone().sub(A), len = Math.max(1e-3, d.length());
    q.setFromUnitVectors(up, d.normalize()); s.set(radius, len, radius); M.compose(A, q, s); m.setMatrixAt(i, M);
  });
  m.userData.total = segs.length; m.userData.segs = segs; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
  parent.add(m); return m;
}
// Panel placements (position, basis, size) on every grid cell, slightly outside the surface.
export function panelCells(fn, nu, nv, offset, out = 0.12) {
  const cells = [];
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu; i++) {
    const u = (i + 0.5) / nu, v = (j + 0.5) / nv, du = 0.5 / nu, dv = 0.5 / nv;
    const c = fn(u, v), tu = fn(u + du, v).sub(fn(u - du, v)), tv = fn(u, v + dv).sub(fn(u, v - dv));
    const w = tu.length(), h = tv.length(); if (w < 0.3 || h < 0.3) continue;
    const X = tu.clone().normalize(), Z = tv.clone().cross(tu).normalize(), Y = Z.clone().cross(X);
    cells.push({ p: c.add(offset).addScaledVector(Z, out), X, Y, Z, w, h, u, v });
  }
  return cells;
}
const panelGeo = new THREE.BoxGeometry(1, 1, 0.12);
export function panelsMesh(parent, cells, material, colors) {
  const m = new THREE.InstancedMesh(panelGeo, material, Math.max(1, cells.length));
  const col = new THREE.Color();
  cells.forEach((c, i) => m.setColorAt(i, col.set(colors[i % colors.length])));
  m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const M = new THREE.Matrix4(), S = new THREE.Matrix4();
  m.userData.place = (i, k) => { // k = pop scale 0..1
    const c = cells[i]; M.makeBasis(c.X, c.Y, c.Z); S.makeScale(Math.max(1e-3, c.w * 0.9 * k), Math.max(1e-3, c.h * 0.9 * k), 1);
    M.multiply(S); M.setPosition(c.p); m.setMatrixAt(i, M);
  };
  return m;
}

// ---------- overlays ----------
// text sprite whose text can change per frame (pattern from dancing-house/lib.js)
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 6 } = {}) {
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
// barcode sticker sprite (white card, black bars)
export function barcode(parent, [x, y, z], worldH = 1.6, seed = 1) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, 308, 188, 22); g.fill(); g.stroke();
  let s = seed * 9301 + 49297, xx = 34; g.fillStyle = '#111';
  while (xx < 286) { s = (s * 9301 + 49297) % 233280; const w = 4 + Math.floor((s / 233280) * 4) * 4; g.fillRect(xx, 30, w, 140); xx += w + 6 + ((s >> 3) % 3) * 4; }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(worldH * 1.6, worldH, 1); sp.renderOrder = 10; sp.userData.baseScale = sp.scale.clone(); sp.position.set(x, y, z); parent.add(sp);
  return sp;
}

// ---------- vehicles + machines ----------
// airliner ~36 m, nose +x
export function airliner(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(2, 30, 6, 12), kit.mat(0xf6f6f2)); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
  kit.box(g, [8, 0.5, 34], 0xdfe3e8, [1, -0.8, 0], { center: true });
  kit.box(g, [4, 0.4, 12], 0xdfe3e8, [-15, 0.5, 0], { center: true });
  kit.box(g, [5, 6, 0.4], 0x2f5d8a, [-15, 3.5, 0], { center: true });
  for (const z of [-7, 7]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4, 10), kit.mat(0x9aa1a8)); e.rotation.z = Math.PI / 2; e.position.set(2, -2, z); g.add(e); }
  kit.box(g, [30, 0.6, 4.05], 0x2f5d8a, [0, 0.4, 0], { center: true });
  return g;
}
// fighter jet ~16 m, nose +x
export function fighter(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 12, 10), kit.mat(0x7d8790)); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 10), kit.mat(0x6c757d)); nose.rotation.z = -Math.PI / 2; nose.position.x = 8; g.add(nose);
  const can = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), kit.mat(0x2b3440, { roughness: 0.2 })); can.scale.set(2, 0.8, 0.8); can.position.set(4, 0.8, 0); g.add(can);
  const wing = new THREE.Shape(); wing.moveTo(3, 0); wing.lineTo(-3, 6); wing.lineTo(-4.5, 6); wing.lineTo(-4, 0); wing.closePath();
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wing, { depth: 0.2, bevelEnabled: false }), kit.mat(0x6c757d)); w.rotation.x = s > 0 ? Math.PI / 2 : -Math.PI / 2; w.castShadow = true; g.add(w);
  }
  kit.box(g, [2.4, 3, 0.25], 0x6c757d, [-5, 0.6, 0]);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 8), kit.mat(0xffa83a, { emissive: 0xff7a1a, emissiveIntensity: 1.2 })); fl.rotation.z = Math.PI / 2; fl.position.x = -7.4; g.add(fl);
  return g;
}
// two-link robotic arm. aim(target world Vector3) poses it.
export function robotArm(kit, parent, base, L1 = 5.5, L2 = 5.5) {
  const g = new THREE.Group(); parent.add(g);
  const yel = kit.mat(0xf2b632), dark = kit.mat(0x3a3f47);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 2.4, 14), dark); ped.position.copy(base).add(new THREE.Vector3(0, 1.2, 0)); ped.castShadow = true; g.add(ped);
  const sh = base.clone().add(new THREE.Vector3(0, 2.6, 0));
  const ball = r => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), dark); m.castShadow = true; g.add(m); return m; };
  const j0 = ball(0.8), j1 = ball(0.65), tip = ball(0.3); j0.position.copy(sh);
  const a1 = kit.rod(g, [0, 0, 0], [0, 1, 0], 0.45, 0, { material: yel, shadow: true });
  const a2 = kit.rod(g, [0, 0, 0], [0, 1, 0], 0.35, 0, { material: yel, shadow: true });
  const probe = kit.rod(g, [0, 0, 0], [0, 1, 0], 0.1, 0x222222);
  const up = new THREE.Vector3(0, 1, 0);
  const setRod = (m, A, B) => { const d = B.clone().sub(A); m.position.copy(A); m.quaternion.setFromUnitVectors(up, d.clone().normalize()); m.scale.set(1, Math.max(1e-3, d.length()), 1); };
  return {
    group: g,
    aim(T) {
      const top = T.clone().add(new THREE.Vector3(0, 1.0, 0));
      const v = top.clone().sub(sh); let d = v.length(); const dir = v.clone().normalize(); d = Math.min(d, L1 + L2 - 0.05);
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      const side = dir.clone().cross(up).normalize(), perp = side.clone().cross(dir).normalize();
      const E = sh.clone().addScaledVector(dir, a).addScaledVector(perp, h), W = sh.clone().addScaledVector(dir, d);
      setRod(a1, sh, E); setRod(a2, E, W); setRod(probe, W, T); j1.position.copy(E); tip.position.copy(T);
    },
  };
}
// gantry-style dock crane: returns {group, jib} ; jib rotates around y
export function dockCrane(kit, parent, [x, z], color = 0xc8553d) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) kit.box(g, [1, 18, 1], color, [dx, 0, dz]);
  kit.box(g, [10, 1.4, 10], color, [0, 18, 0]);
  const jib = new THREE.Group(); jib.position.y = 19.4; g.add(jib);
  kit.box(jib, [5, 4, 5], 0x3a3f47, [0, 0, 0]);
  kit.box(jib, [30, 1.2, 1.4], color, [10, 2.5, 0]);
  kit.rod(jib, [0, 4, 0], [24, 3.1, 0], 0.15, 0x333333);
  kit.rod(jib, [22, 2, 0], [22, -6, 0], 0.08, 0x333333);
  const cont = kit.box(jib, [6, 2.6, 2.6], [0x2f6f9e, 0xd9534f, 0x6cc3a0][Math.abs(Math.round(x)) % 3], [22, -9, 0]);
  return { group: g, jib, cont };
}
